// File 4 — lib/mail.ts
// What it does: sends an email through the Brevo API. If no Brevo key is set, it prints the email in the terminal
// instead, so verification codes can be read during development.

type Mail = { to: string; subject: string; text: string };

/** Sends one plain-text email (or prints it in the terminal when Brevo is not configured). */
export async function sendEmail({ to, subject, text }: Mail) {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.BREVO_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    console.log(`\n[email:dev] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: fromEmail, name: process.env.BREVO_FROM_NAME || "MindGuard AI" },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
  });

  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
}
