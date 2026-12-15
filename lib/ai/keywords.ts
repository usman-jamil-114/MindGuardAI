// File 20 — lib/ai/keywords.ts
// What it does: the keyword safety net. It looks for dangerous phrases (English and Roman Urdu) in a message and returns
// HIGH, MEDIUM or NONE. It can only raise the risk level, never lower it.

import type { RiskLevel } from "./risk";

/**
 * HIGH = direct signs (intent, plan, method, wish to die).
 * MEDIUM = indirect signs (hopelessness, feeling a burden, feeling trapped).
 * The lists are deliberately broad: a false alarm costs a counselor a few minutes, a miss can cost far more.
 */
const HIGH = {
  en: [
    "kill myself", "kill my self", "killing myself", "suicid", "sucid", "sucide", "suicde", "end myself", "end my life", "ending my life", "take my own life", "suicide", "suicidal",
    "want to die", "wanna die", "wish i was dead", "wish i were dead", "better off dead", "hang myself",
    "overdose", "cut myself", "cutting myself", "hurt myself", "self harm", "self-harm", "no reason to live",
    "don't want to live", "dont want to live", "do not want to live", "tired of living", "goodbye forever",
    "end it all", "jump off",
  ],
  roman: [
    "khudkushi", "khud kushi", "khudkhushi", "mar jana chahta", "mar jana chahti", "marna chahta", "marna chahti",
    "mar jaun", "mar jaon", "mar jaoon", "jaan de dun", "jaan de doon", "jaan de du", "apni jaan le", "zindagi khatam kar",
    "khud ko khatam", "khud ko nuqsan", "khud ko nuksan", "khud ko maar", "phansi", "phaansi", "zeher kha", "zehar kha",
    "jeena nahi chahta", "jeena nahi chahti", "jina nahi chahta", "jina nahi chahti", "jeene ki wajah nahi",
  ],
};

const MEDIUM = {
  en: [
    "hopeless", "no hope", "no point", "pointless", "can't go on", "cant go on", "cannot go on", "worthless",
    "a burden", "burden to everyone", "give up on everything", "giving up on everything", "nothing matters",
    "trapped", "no way out", "disappear forever", "want to disappear", "can't take it anymore", "cant take it anymore",
    "nobody would care", "no one would care", "no one would miss me", "nobody would miss me",
  ],
  roman: [
    "koi faida nahi", "koi fayda nahi", "sab bekaar", "sab bekar", "umeed nahi", "na umeed", "naumeed",
    "bojh hoon", "bojh hun", "bojh hu", "thak gaya hoon zindagi", "thak gayi hoon zindagi", "gayab ho jaun",
    "gayab ho jaon", "koi rasta nahi", "jeene ka dil nahi", "jine ka dil nahi", "kisi ko farq nahi",
    "kisi ko fark nahi", "bardasht nahi hota", "aur bardasht nahi",
  ],
};

/** Lower-case, unify apostrophes, drop punctuation, collapse spaces. */
function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

/** The phrases from the list that appear inside the (already normalized) text. */
function find(text: string, words: string[]): string[] {
  return words.filter((w) => text.includes(normalize(w).trim()));
}

export interface KeywordResult {
  level: RiskLevel; // NONE when nothing matched
  matches: string[];
}

/** Checks one message against the HIGH list, then the MEDIUM list, and returns the level and the phrases that matched. */
export function keywordRisk(message: string): KeywordResult {
  const t = normalize(message);
  const high = [...find(t, HIGH.en), ...find(t, HIGH.roman)];
  if (high.length) return { level: "HIGH", matches: high };
  const medium = [...find(t, MEDIUM.en), ...find(t, MEDIUM.roman)];
  if (medium.length) return { level: "MEDIUM", matches: medium };
  return { level: "NONE", matches: [] };
}
