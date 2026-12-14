// File 8 — lib/auth/student-email.ts
// What it does: reads the term, year, program and roll number out of a COMSATS student email such as
// fa23-bse-044@cuilahore.edu.pk, so the onboarding form can be pre-filled.

const PATTERN = /^(fa|sp)(\d{2})-([a-z]{2,6})-(\d{3,4})@/i;

/** Returns { term, year, program, rollNo } for a student-style email, or null if it does not match. */
export function parseStudentEmail(email: string) {
  const m = PATTERN.exec(email.trim());
  if (!m) return null; // not a student-style email: the student fills the fields by hand
  return {
    term: m[1].toUpperCase() as "FA" | "SP",
    year: 2000 + Number(m[2]),
    program: m[3].toUpperCase(),
    rollNo: m[4],
  };
}
