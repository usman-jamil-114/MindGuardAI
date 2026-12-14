// File 13 — app/api/auth/[...all]/route.ts
// What it does: the single web address (/api/auth/...) that receives every login, sign-up and code request from the
// browser and hands it to the Better Auth server (File 10).
import { auth } from "@/lib/auth/server";
import { toNextJsHandler } from "better-auth/next-js";

export const { GET, POST } = toNextJsHandler(auth);