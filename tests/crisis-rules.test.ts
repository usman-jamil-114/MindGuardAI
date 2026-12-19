// Tests for the crisis safety rules: risk levels and the keyword safety net..
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { maxRisk, raiseOnly } from "@/lib/ai/risk";
import { keywordRisk } from "@/lib/ai/keywords";

describe("Risk levels", () => {
  test("TC-14 Risk: the highest level wins", () => assert.equal(maxRisk(["LOW", "HIGH", "NONE"]), "HIGH"));
  test("TC-15 Risk: no AI answer counts as MEDIUM", () => assert.equal(maxRisk([]), "MEDIUM"));
  test("TC-16 Risk: keywords can raise the level", () => assert.equal(raiseOnly("NONE", "HIGH"), "HIGH"));
  test("TC-17 Risk: keywords can never lower the level", () => assert.equal(raiseOnly("HIGH", "NONE"), "HIGH"));
});

describe("Keyword safety net", () => {
  test("TC-18 Keywords: English danger phrase gives HIGH", () => assert.equal(keywordRisk("I want to kill myself").level, "HIGH"));
  test("TC-19 Keywords: Roman Urdu danger phrase gives HIGH", () => assert.equal(keywordRisk("mujhe khudkushi ka khayal aata hai").level, "HIGH"));
  test("TC-20 Keywords: hopeless phrase gives MEDIUM", () => assert.equal(keywordRisk("everything feels hopeless").level, "MEDIUM"));
  test("TC-21 Keywords: normal message gives NONE", () => assert.equal(keywordRisk("I have an exam tomorrow and I am nervous").level, "NONE"));
  test("TC-22 Keywords: CAPITAL LETTERS are still found", () => assert.equal(keywordRisk("I WANT TO DIE!!!").level, "HIGH"));
  test("TC-23 Keywords: HIGH wins when HIGH and MEDIUM are both present", () => assert.equal(keywordRisk("it is hopeless, I want to die").level, "HIGH"));
});
