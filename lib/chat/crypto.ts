// File 24 — lib/chat/crypto.ts
// What it does: locks (encrypts) and unlocks (decrypts) message text with AES-256-GCM, using the secret key from .env
// (FIELD_ENCRYPTION_KEY). Messages are stored locked in the database.

import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Stored format: "v1:<iv>:<tag>:<ciphertext>", each part in base64.
const PREFIX = "v1";

/** Reads the 32-byte secret key from .env. Throws if it is missing or the wrong size. */
function key(): Buffer {
  const raw = process.env.FIELD_ENCRYPTION_KEY;
  if (!raw) throw new Error("FIELD_ENCRYPTION_KEY is not set");
  const k = Buffer.from(raw, "base64");
  if (k.length !== 32) throw new Error("FIELD_ENCRYPTION_KEY must be 32 bytes (base64)");
  return k;
}

/** Locks plain text. The same words give a different result every time, because of the random iv. */
export function encrypt(plain: string): string {
  const iv = randomBytes(12); // a new random value for every message
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag(); // proves the text was not changed
  return [PREFIX, iv.toString("base64"), tag.toString("base64"), data.toString("base64")].join(":");
}

/** Unlocks text made by encrypt(). Throws if the key is wrong or the stored text was changed. */
export function decrypt(stored: string): string {
  const parts = stored.split(":");
  if (parts.length !== 4 || parts[0] !== PREFIX) throw new Error("Not an encrypted value");
  const [, iv, tag, data] = parts as [string, string, string, string];
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}
