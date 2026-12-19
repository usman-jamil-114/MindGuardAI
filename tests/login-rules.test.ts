// Tests for sign-up, login and access rules.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { passwordProblem } from "@/lib/auth/password-rule";
import { parseStudentEmail } from "@/lib/auth/student-email";
import { emailDomain } from "@/lib/auth/email-domain";
import { can, authorize, ForbiddenError } from "@/lib/auth/authorize";

describe("Password rule", () => {
  test("TC-01 Password: 8 characters with letter and number is accepted", () => assert.equal(passwordProblem("abcdefg1"), null));
  test("TC-02 Password: 7 characters is rejected", () => assert.equal(passwordProblem("abc1234"), "Use at least 8 characters"));
  test("TC-03 Password: 129 characters is rejected", () => assert.equal(passwordProblem("a1" + "x".repeat(127)), "Use at most 128 characters"));
  test("TC-04 Password: without a letter is rejected", () => assert.equal(passwordProblem("12345678"), "Include a letter"));
  test("TC-05 Password: without a number is rejected", () => assert.equal(passwordProblem("abcdefgh"), "Include a number"));
});

describe("Student email", () => {
  test("TC-06 Email: student email is read correctly", () => {
    assert.deepEqual(parseStudentEmail("fa23-bse-044@cuilahore.edu.pk"), { term: "FA", year: 2023, program: "BSE", rollNo: "044" });
  });
  test("TC-07 Email: teacher email is not a student email", () => assert.equal(parseStudentEmail("teacher@cuilahore.edu.pk"), null));
  test("TC-08 Email: roll number that is too short is rejected", () => assert.equal(parseStudentEmail("fa23-bse-04@cuilahore.edu.pk"), null));
  test("TC-09 Email: domain is changed to small letters", () => assert.equal(emailDomain("Ali@CUILahore.EDU.pk"), "cuilahore.edu.pk"));
});

describe("Who can do what", () => {
  test("TC-10 Access: active counselor can update a case", () => assert.equal(can({ role: "COUNSELOR", status: "ACTIVE" }, "case:update"), true));
  test("TC-11 Access: student cannot update a case", () => assert.equal(can({ role: "STUDENT", status: "ACTIVE" }, "case:update"), false));
  test("TC-12 Access: counselor waiting for approval is blocked", () => assert.equal(can({ role: "COUNSELOR", status: "PENDING_APPROVAL" }, "case:update"), false));
  test("TC-13 Access: blocked user gets a ForbiddenError", () => {
    assert.throws(() => authorize({ role: "STUDENT", status: "ACTIVE" }, "content:manage"), ForbiddenError);
  });
});
