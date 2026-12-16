// The single web address (/api/auth/...) that receives every login, sign-up and code request from the browser and hands it to the Better Auth server.

import { auth } from "@/lib/auth/server";
import { toNextJsHandler } from "better-auth/next-js";

export const { GET, POST } = toNextJsHandler(auth);