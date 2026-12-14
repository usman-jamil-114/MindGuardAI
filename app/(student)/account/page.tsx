// File 106 — app/(student)/account/page.tsx
// What it does: the student's Account page (/account): email, campus and registration (read only), name, reply language,
// phone, emergency contact, consents and change password.

import { getTranslations } from "@/lib/messages";
import { prisma } from "@/lib/db";
import { EmergencyContactForm } from "@/components/account/emergency-contact-form";
import { ReplyLanguageForm } from "@/components/account/reply-language-form";
import { NameForm } from "@/components/account/name-form";
import { PhoneForm } from "@/components/account/phone-form";
import { safeDecrypt } from "@/lib/chat/queries";
import { parseEmergencyContact } from "@/lib/auth/emergency-contact";
import { ConsentSection } from "@/components/account/consent-section";
import { currentConsents } from "@/lib/auth/account";
import { PasswordSection } from "@/components/account/password-section";
import { PageHeader, Panel } from "@/components/ui/page-header";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Account" };
export const dynamic = "force-dynamic";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr] sm:items-center sm:gap-6">
      <dt className="text-secondary font-semibold text-ink-soft">{label}</dt>
      <dd className="text-body text-ink">{children}</dd>
    </div>
  );
}

/** The student's account details (read-only) and change password . */
export default async function AccountPage() {
  const user = await requireRole(["STUDENT"]);
  const t = await getTranslations("account");
  const [consents, profile, campus] = await Promise.all([
    currentConsents(user.id),
    prisma.studentProfile.findUnique({ where: { userId: user.id } }),
    user.campusId ? prisma.campus.findUnique({ where: { id: user.campusId } }) : null,
  ]);
  const emergency = parseEmergencyContact(profile?.emergencyContact);
  const reg = profile?.term && profile.year ? `${profile.term}${String(profile.year).slice(2)}-${profile.program ?? ""}-${profile.rollNo ?? ""}` : "—";

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 md:px-8 md:py-10">
      <PageHeader title={t("title")} description={t("lead")} />

      <Panel flush>
        <dl className="divide-y divide-line">
          <Row label={t("email")}>{user.email}</Row>
          <Row label={t("campus")}>{campus?.name ?? "—"}</Row>
          <Row label={t("registration")}>
            <span className="tabular-nums">{reg}</span>
            {profile?.program && <span className="ms-2 text-secondary text-ink-soft">{t("programYear", { program: profile.program, year: profile.year ?? "" })}</span>}
          </Row>
        </dl>
      </Panel>

      <section className="mt-10">
        <h2 className="mb-1 text-body font-bold text-ink">Your name</h2>
        <p className="mb-3 text-secondary text-ink-soft">MindGuard uses the first word of it to greet you. A counselor sees your full name only while a case is open for you.</p>
        <Panel>
          <NameForm initial={user.name} />
        </Panel>
      </section>

      <section className="mt-10">
        <h2 className="mb-1 text-body font-bold text-ink">Reply language</h2>
        <p className="mb-3 text-secondary text-ink-soft">The language MindGuard replies to you in, even if you type in another one. The app itself stays in English.</p>
        <Panel>
          <ReplyLanguageForm initial={profile?.language === "ROMAN_UR" ? "ROMAN_UR" : "EN"} />
        </Panel>
      </section>

      <section className="mt-10">
        <h2 className="mb-1 text-body font-bold text-ink">Your phone number</h2>
        <p className="mb-3 text-secondary text-ink-soft">Optional. A counselor sees it only while a case is open for you, so they can contact you.</p>
        <Panel>
          <PhoneForm initial={profile?.phone ? safeDecrypt(profile.phone) : ""} />
        </Panel>
      </section>

      <section className="mt-10">
        <h2 className="mb-1 text-body font-bold text-ink">Emergency contact</h2>
        <p className="mb-3 text-secondary text-ink-soft">Optional. One person MindGuard may contact if you are in danger. A counselor sees it only while a case is open for you.</p>
        <Panel>
          <EmergencyContactForm initial={emergency} />
        </Panel>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-body font-bold text-ink">{t("consentsTitle")}</h2>
        <Panel>
          <ConsentSection initial={consents} />
        </Panel>
      </section>

      <PasswordSection userId={user.id} />
    </div>
  );
}
