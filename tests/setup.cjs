// Lets plain Node load files that import "server-only" (Next.js blocks that import outside the server).
const Module = require("node:module");
const orig = Module._load;
Module._load = function (request, ...rest) {
  if (request === "server-only") return {};
  return orig.call(this, request, ...rest);
};
// Dummy values so modules that read env vars can load. No real secrets.
process.env.FIELD_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
process.env.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
