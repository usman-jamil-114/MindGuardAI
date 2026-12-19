// Tests for privacy: encryption, deleting a conversation, and the reply safety filter.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { encrypt, decrypt } from "@/lib/chat/crypto";
import { decideDeletion, IN_FLIGHT_WINDOW_MS, type DeletionFacts } from "@/lib/chat/deletion";
import { sanitizeReply, safeReply } from "@/lib/ai/reply";

describe("Message encryption", () => {
  test("TC-24 Encryption: text comes back the same after decrypt", () => assert.equal(decrypt(encrypt("I feel sad today")), "I feel sad today"));
  test("TC-25 Encryption: the stored text hides the real message", () => assert.ok(!encrypt("secret message").includes("secret")));
  test("TC-26 Encryption: same message gives a different result each time", () => assert.notEqual(encrypt("hello"), encrypt("hello")));
  test("TC-27 Encryption: a changed (tampered) message is rejected", () => {
    const parts = encrypt("hello").split(":");
    parts[3] = Buffer.from("tampered!!").toString("base64");
    assert.throws(() => decrypt(parts.join(":")));
  });
});

const calm: DeletionFacts = {
  messageCount: 4, riskFlagged: false, currentRisk: "NONE", hasElevatedMessage: false, hasCase: false,
  readByCounselor: false, hasUnassessedStudentMessage: false, lastStudentMessageAt: new Date("2026-01-01T10:00:00Z"),
};
const later = new Date("2026-01-01T12:00:00Z");

describe("Deleting a conversation", () => {
  test("TC-28 Delete: a calm old conversation is erased", () => assert.equal(decideDeletion(calm, later), "hard"));
  test("TC-29 Delete: a risk-flagged conversation is only hidden", () => assert.equal(decideDeletion({ ...calm, riskFlagged: true }, later), "soft"));
  test("TC-30 Delete: a conversation with a case is only hidden", () => assert.equal(decideDeletion({ ...calm, hasCase: true }, later), "soft"));
  test("TC-31 Delete: exactly 2 minutes after the last message it is erased", () => {
    const now = new Date(calm.lastStudentMessageAt!.getTime() + IN_FLIGHT_WINDOW_MS);
    assert.equal(decideDeletion(calm, now), "hard");
  });
});

describe("Reply safety filter", () => {
  test("TC-32 Reply filter: an invented phone number is removed", () => {
    assert.ok(!sanitizeReply("Please call 0300 1234567 now.").includes("1234567"));
  });
  test("TC-33 Reply filter: a verified helpline number is kept", () => {
    assert.ok(sanitizeReply("Call 0300 1234567 now.", ["03001234567"]).includes("0300 1234567"));
  });
  test("TC-34 Reply filter: a diagnosis sentence is removed", () => {
    const out = sanitizeReply("I am here for you. You have depression. Tell me more.");
    assert.ok(!/depression/i.test(out));
  });
  test("TC-35 Reply filter: safe backup reply exists in English and Roman Urdu", () => {
    assert.notEqual(safeReply("EN" as never, true), safeReply("ROMAN_UR" as never, true));
  });
  test("TC-36 Reply filter: a date is kept (known issue, see Assignment 3 finding 2)", { todo: true }, () => {
  assert.ok(sanitizeReply("Your exam is on 12 05 2026.").includes("12 05 2026"));
});
});
