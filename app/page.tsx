// File 51 — app/page.tsx
// What it does: the landing page (/): what MindGuard is, how it works, privacy, and sign-up buttons. Signed-in people
// see a way back into the app.

import Link from "next/link";
import { Figtree } from "next/font/google";
import { ArrowRight, Eye, EyeOff, LifeBuoy, Lock } from "lucide-react";
import { getTranslations } from "@/lib/messages";
import { ROLE_HOME } from "@/lib/auth/roles";
import { LogoMark } from "@/components/brand/logo";
import { SiteHeader } from "@/components/shell/site-header";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

// Headlines.
const displayFont = Figtree({ subsets: ["latin"], display: "swap", variable: "--font-display", weight: ["500", "600", "700", "800"] });

const SOFT = "shadow-[0_24px_40px_-24px_rgb(79_52_34/0.45),0_2px_6px_rgb(79_52_34/0.08)]";

function PillLink({ href, tone, dot, children }: { href: string; tone: string; dot: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "mg-pill inline-flex h-14 items-center gap-4 rounded-full ps-7 pe-2 text-body font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold",
        tone,
      )}
    >
      {children}
      <span className={cn("mg-pill-dot grid h-10 w-10 place-items-center rounded-full", dot)}>
        <ArrowRight size={18} aria-hidden />
      </span>
    </Link>
  );
}

/** A real screenshot of the app inside a phone frame. */
function Phone({ src, ratio = "aspect-[359/690]", className }: { src: string; ratio?: string; className?: string }) {
  return (
    <div className={cn("relative mx-auto w-[min(100%,290px)] rounded-[2.4rem] bg-brand p-[9px]", SOFT, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={359} height={777} loading="lazy" decoding="async" className={cn("w-full rounded-[1.8rem] bg-paper object-cover object-top", ratio)} />
    </div>
  );
}

/** Landing (FR05-04: says plainly what MindGuard is and is not). Signed-in users see a way back into the app instead of sign-up. */
export default async function Landing() {
  const user = await getCurrentUser();
  const appHome = user?.status === "ACTIVE" ? ROLE_HOME[user.role] : null;
  const t = await getTranslations("landing");
  const tc = await getTranslations("common");

  // "2 a.m." is set in orange when the English title ends with it; other languages render the title whole.
  const title = t("title");
  const marker = "2 a.m.";
  const cut = title.indexOf(marker);

  const privacy = [
    { icon: <Eye size={22} />, who: t("privacyYou"), what: t("privacyYouBody"), tile: "bg-white" },
    { icon: <Lock size={22} />, who: t("privacyCounselor"), what: t("privacyCounselorBody"), tile: "bg-marigold-soft" },
    { icon: <EyeOff size={22} />, who: t("privacyAdmin"), what: t("privacyAdminBody"), tile: "bg-green-soft" },
  ];

  return (
    <div className={cn("min-h-dvh overflow-x-clip", displayFont.variable)}>
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pb-28 lg:pt-16">
          <div>
            <h1 className="mg-display-font max-w-[13ch] text-balance text-[clamp(2.6rem,6.4vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink">
              {cut >= 0 ? (
                <>
                  {title.slice(0, cut)}
                  <span className="text-[color-mix(in_srgb,var(--marigold),var(--marigold-ink))]">{marker}</span>
                  {title.slice(cut + marker.length)}
                </>
              ) : (
                title
              )}
            </h1>
            <p className="mt-5 max-w-[50ch] text-lead leading-relaxed text-ink-soft">{t("lead")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {appHome ? (
                <PillLink href={appHome} tone="bg-brand text-brand-ink hover:bg-brand-hover" dot="bg-white text-brand">
                {t("openApp")}
              </PillLink>
              ) : (
                <>
                  <PillLink href="/register" tone="bg-brand text-brand-ink hover:bg-brand-hover" dot="bg-white text-brand">
                {t("start")}
              </PillLink>
                  <Link href="/login" className="inline-flex h-14 items-center rounded-full border-2 border-brand px-7 text-body font-semibold text-ink transition-colors hover:bg-white">
                {t("login")}
              </Link>
                </>
              )}
            </div>
            <p className="mt-6 max-w-[54ch] text-secondary leading-relaxed text-ink-soft">{tc("aiNotice")}</p>
          </div>

          {/* The real app in a phone, over sand-garden ripples */}
          <div className="relative mx-auto w-full max-w-md py-6">
            <div aria-hidden className="mg-ripples absolute -inset-10 rounded-full [mask-image:radial-gradient(circle,#000_30%,transparent_72%)]" />
            <div aria-hidden className="absolute start-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-green" />
            <Phone src="/shots/app-chat.png" ratio="aspect-[359/560]" className="mg-rise mg-delay-2 relative" />
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-5 py-12">
          <h2 className="mg-display-font max-w-[16ch] text-balance text-[clamp(2rem,4.4vw,3.25rem)] font-extrabold leading-[1.05] tracking-[-0.025em] text-ink">{t("howTitle")}</h2>

          <div className="mt-12 space-y-6">
            <article className="grid items-center gap-10 overflow-hidden rounded-[36px] bg-green-soft p-8 sm:p-12 md:grid-cols-2">
              <div>
                <h3 className="mg-display-font max-w-[16ch] text-balance text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.1] tracking-[-0.02em] text-ink">{t("step1Title")}</h3>
                <p className="mt-5 max-w-[42ch] text-lead leading-relaxed text-ink-soft">{t("step1Body")}</p>
              </div>
              <div className="relative mx-auto w-full max-w-sm pt-6">
                <div aria-hidden className="absolute inset-x-8 -bottom-12 top-0 rounded-full bg-green" />
                <Phone src="/shots/app-start.png" ratio="aspect-[359/430]" className="relative" />
              </div>
            </article>

            <article className="grid items-center gap-10 overflow-hidden rounded-[36px] bg-marigold-soft p-8 sm:p-12 md:grid-cols-2">
              <div className="relative order-2 mx-auto w-full max-w-sm pt-6 md:order-1">
                <div aria-hidden className="absolute inset-x-8 -bottom-12 top-0 rounded-full bg-marigold/30" />
                <Phone src="/shots/app-home.png" ratio="aspect-[359/560]" className="relative" />
              </div>
              <div className="order-1 md:order-2">
                <h3 className="mg-display-font max-w-[16ch] text-balance text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.1] tracking-[-0.02em] text-ink">{t("step2Title")}</h3>
                <p className="mt-5 max-w-[42ch] text-lead leading-relaxed text-ink-soft">{t("step2Body")}</p>
              </div>
            </article>

            <article className="grid items-center gap-10 overflow-hidden rounded-[36px] bg-brand p-8 text-[#e8ddd9] sm:p-12 md:grid-cols-2">
              <div>
                <h3 className="mg-display-font max-w-[16ch] text-balance text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.1] tracking-[-0.02em] text-white">{t("step3Title")}</h3>
                <p className="mt-5 max-w-[42ch] text-lead leading-relaxed">{t("step3Body")}</p>
                <Link
                  href="/help"
                  className="mg-pill mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-signal-soft ps-6 pe-2 text-secondary font-bold text-signal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold"
                >
                  <LifeBuoy size={16} aria-hidden />
                  {tc("getHelp")}
                  <span className="mg-pill-dot grid h-8 w-8 place-items-center rounded-full bg-signal text-white">
                    <ArrowRight size={15} aria-hidden />
                  </span>
                </Link>
              </div>
              <div className="relative mx-auto w-full max-w-sm pt-6">
                <div aria-hidden className="absolute inset-x-8 -bottom-12 top-0 rounded-full bg-[#86593f]" />
                <Phone src="/shots/app-help.png" ratio="aspect-[375/440]" className="relative bg-brand-soft" />
              </div>
            </article>
          </div>
        </section>

        {/* Call to action */}
        <section className="mx-auto max-w-6xl px-5 py-12">
          <div className="relative overflow-hidden rounded-[40px] bg-marigold px-8 py-14 text-brand sm:px-14 sm:py-20">
            <div aria-hidden className="mg-ripples pointer-events-none absolute -end-24 -top-24 h-[28rem] w-[28rem] rounded-full opacity-70" />
            <Phone src="/shots/app-start.png" ratio="aspect-[359/430]" className="absolute -bottom-10 end-10 hidden w-[250px] md:block" />
            <div className="relative max-w-xl">
              <h2 className="mg-display-font text-balance text-[clamp(2.1rem,5vw,3.75rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">{appHome ? t("openApp") : t("start")}</h2>
              <p className="mt-6 max-w-[46ch] text-lead leading-relaxed">{tc("aiNotice")}</p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                {appHome ? (
                <PillLink href={appHome} tone="bg-brand text-brand-ink hover:bg-brand-hover" dot="bg-white text-brand">
                  {t("openApp")}
                </PillLink>
              ) : (
                <>
                  <PillLink href="/register" tone="bg-brand text-brand-ink hover:bg-brand-hover" dot="bg-white text-brand">
                  {t("start")}
                </PillLink>
                  <Link href="/login" className="inline-flex h-14 items-center rounded-full border-2 border-brand px-7 text-body font-semibold transition-colors hover:bg-white/40">
                  {t("login")}
                </Link>
                </>
              )}
              </div>
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section className="mx-auto max-w-6xl px-5 pb-20 pt-12">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <h2 className="mg-display-font max-w-[14ch] text-balance text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.025em] text-ink">{t("privacyTitle")}</h2>
              {!appHome && (
              <p className="mt-6 max-w-[40ch] text-secondary leading-relaxed text-ink-soft">
                {t("forStaff")}{" "}
                <Link href="/register" className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4">
                  {t("start")}
                </Link>
              </p>
              )}
            </div>
            <dl className="grid gap-4 sm:grid-cols-3">
              {privacy.map((p) => (
                <div key={p.who} className={cn("rounded-[28px] border border-line p-6", p.tile)}>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand shadow-[0_8px_16px_-10px_rgb(79_52_34/0.4)]">{p.icon}</span>
                  <dt className="mg-display-font mt-6 text-lead font-bold text-ink">{p.who}</dt>
                  <dd className="mt-2 text-body leading-relaxed text-ink-soft">{p.what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-3 pb-5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-[32px] bg-brand px-7 py-8 text-caption text-[#e8ddd9]">
          <span className="flex items-center gap-3">
            <Link href="/" aria-label="MindGuard" className="shrink-0 rounded-md"><LogoMark size={30} /></Link>
            <span className="max-w-[62ch] leading-relaxed">{t("footer")}</span>
          </span>
          <Link href="/help" className="inline-flex h-10 items-center rounded-full bg-white/10 px-5 text-secondary font-semibold text-[#ffd2bf] transition-colors hover:bg-white/20">
            {tc("getHelp")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
