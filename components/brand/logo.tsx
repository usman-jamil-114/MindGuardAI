"use client";

// File 37 — components/brand/logo.tsx
// What it does: the MindGuard logo: the brain mark and the word mark.

// Client component on purpose: the logo is placed twice on staff pages (sidebar + mobile header).
// Each copy must run its own useId() so its gradient / clipPath ids are unique in the page.
import { useId } from "react";
import { cn } from "@/lib/utils";

// Left hemisphere, drawn for x < 60 and mirrored for the right one.
const LOBES: Array<[number, number, number]> = [
  [44, 34, 14],
  [33, 50, 14],
  [34, 68, 14],
  [45, 83, 13],
  [50, 58, 22],
  [50, 40, 16],
  [48, 76, 15],
];
const FOLDS: Array<[number, number, number, number, number, number, number, number]> = [
  [30, 48, 38, 43, 42, 51, 50, 46],
  [32, 66, 40, 61, 46, 69, 54, 63],
  [42, 82, 46, 76, 52, 80, 55, 74],
  [44, 28, 48, 34, 54, 31, 55, 38],
];

/**
 * The MindGuard brain: two hemispheres, mindful brown and empathy orange.
 * Default is the badge (rounded peach square). `bare` draws the brain alone, for use inside an existing container.
 */
export function LogoMark({ size = 24, animate = false, bare = false, className }: { size?: number; animate?: boolean; bare?: boolean; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [bg, left, right, clipL, clipR] = ["bg", "l", "r", "cl", "cr"].map((k) => `${k}${uid}`);
  const mirror = (x: number) => 120 - x;

  return (
    <svg width={size} height={size} viewBox={bare ? "12 14 96 96" : "0 0 120 120"} aria-hidden className={cn("shrink-0", animate && "mg-pulse", className)}>
      <defs>
        <clipPath id={clipL}>
          <rect x="0" y="0" width="58.4" height="120" />
        </clipPath>
        <clipPath id={clipR}>
          <rect x="61.6" y="0" width="60" height="120" />
        </clipPath>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffeee2" />
          <stop offset="1" stopColor="#f1dccf" />
        </linearGradient>
        <linearGradient id={left} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="98">
          <stop offset="0" stopColor="#7a5239" />
          <stop offset="1" stopColor="#3d2819" />
        </linearGradient>
        <linearGradient id={right} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="98">
          <stop offset="0" stopColor="#ffa878" />
          <stop offset="1" stopColor="#fe6f35" />
        </linearGradient>
      </defs>
      {!bare && <rect width="120" height="120" rx="30" fill={`url(#${bg})`} />}
      <g transform="translate(0 4)">
        <g clipPath={`url(#${clipL})`} fill={`url(#${left})`}>
          {LOBES.map(([x, y, r]) => (
            <circle key={`l${x}-${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
        <g clipPath={`url(#${clipR})`} fill={`url(#${right})`}>
          {LOBES.map(([x, y, r]) => (
            <circle key={`r${x}-${y}`} cx={mirror(x)} cy={y} r={r} />
          ))}
        </g>
        <g fill="none" strokeWidth="2.6" strokeLinecap="round">
          {FOLDS.map(([a, b, c, d, e, f, g, h], i) => (
            <g key={i}>
              <path d={`M${a} ${b} C${c} ${d} ${e} ${f} ${g} ${h}`} stroke="#d9bfae" />
              <path d={`M${mirror(a)} ${b} C${mirror(c)} ${d} ${mirror(e)} ${f} ${mirror(g)} ${h}`} stroke="#fff3dc" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Brain mark and wordmark: "Mind" in brown, "Guard" in orange. */
export function Logo({ label = "MindGuard", sub }: { label?: string; sub?: string }) {
  const split = label === "MindGuard";
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={32} />
      <span className="leading-none">
        <span className="block text-[20px] font-extrabold tracking-[-0.02em] text-ink">
          {split ? (
            <>
              Mind<span className="text-marigold">Guard</span>
            </>
          ) : (
            label
          )}
        </span>
        {sub && <span className="mt-1 block text-caption font-medium text-ink-soft">{sub}</span>}
      </span>
    </span>
  );
}
