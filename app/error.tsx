"use client";

// File 128 — app/error.tsx
// What it does: the page shown when something breaks on a screen: a calm message, a Try again button, and the helplines
// link for students.

import Link from "next/link";
import { useTranslations } from "@/lib/messages";
import { Button } from "@/components/ui/button";

/** Shown when a page fails to load (most often: the database cannot be reached). */
export default function ErrorPage() {
  const t = useTranslations("errorPage");
  const common = useTranslations("common");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="text-h2 text-ink">{t("title")}</h1>
      <p className="mt-3 text-body text-ink-soft">{t("body")}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {/* A full reload asks the server again; resetting the boundary alone would not. */}
        <Button type="button" onClick={() => window.location.reload()}>
          {t("retry")}
        </Button>
        <Link href="/help" className="font-semibold text-signal underline-offset-4 hover:underline">
          {common("getHelp")}
        </Link>
      </div>
      <p className="mt-8 text-secondary text-ink-soft">{t("danger")}</p>
    </main>
  );
}
