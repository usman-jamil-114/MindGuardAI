// File 2 — lib/db/index.ts
// What it does: creates the one shared database connection used by the whole app, tuned for Neon + Vercel: idle
// connections are dropped before Neon closes them, a query that fails because the connection was lost is tried again, and transactions get more time.
// Your code → PrismaClient → PrismaPg adapter → pg driver → Neon (PostgreSQL)
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

/** Errors that mean "the connection failed", not "the query is wrong". */
const CONNECTION_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);
const CONNECTION_TEXT = /connection terminated|connection closed|ECONNRESET|ETIMEDOUT|ConnectionClosed|timeout exceeded when trying to connect/i;
/** Reads are safe to repeat. Writes are repeated only when the error says the query never reached the database. */
const READS = new Set(["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy", "$queryRaw", "$queryRawUnsafe"]);
const NEVER_REACHED = new Set(["P1001", "P1002", "P2024"]);

/** True when the error is a lost or failed connection. */
function isConnectionError(e: unknown): boolean {
  const code = (e as { code?: string })?.code;
  return (code !== undefined && CONNECTION_CODES.has(code)) || CONNECTION_TEXT.test(String((e as Error)?.message ?? e));
}

/** True when it is safe to run the same operation again after this error. */
function safeToRetry(operation: string, e: unknown): boolean {
  if (!isConnectionError(e)) return false;
  if (READS.has(operation)) return true;
  const code = (e as { code?: string })?.code;
  return code !== undefined && NEVER_REACHED.has(code);
}

/** Builds the client. Up to 4 tries per query, waiting 1, 2 then 4 seconds, when the connection to Neon drops or Neon is waking up. */
function createClient() {
  const connectionString = process.env.DATABASE_URL;
  const adapter = new PrismaPg({
    connectionString,
    connectionTimeoutMillis: 15_000,
    idleTimeoutMillis: 10_000, // drop idle connections before Neon closes them, so a stale one is not reused
    max: 5,
    keepAlive: true,
    enableChannelBinding: !!connectionString?.includes("channel_binding=require"),
  });
  return new PrismaClient({ adapter, transactionOptions: { maxWait: 10_000, timeout: 20_000 } }).$extends({
    query: {
      /** Runs every query; repeats it when the connection was lost. */
      async $allOperations({ operation, args, query }) {
        for (let attempt = 1; ; attempt++) {
          try {
            return await query(args);
          } catch (e) {
            if (attempt >= 4 || !safeToRetry(operation, e)) throw e;
            console.warn(`[db] ${operation} lost its connection, trying again (${attempt}/3)`);
            await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
          }
        }
      },
    },
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
