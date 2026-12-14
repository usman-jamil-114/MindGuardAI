// File 2 — lib/db/index.ts
// What it does: creates the one shared database connection used by the whole app.
// Your code → PrismaClient → PrismaPg adapter → pg driver → Neon (PostgreSQL)
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  const adapter = new PrismaPg({
    connectionString,
    connectionTimeoutMillis: 15_000,
    enableChannelBinding: !!connectionString?.includes("channel_binding=require"),
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;