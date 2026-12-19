# TypeScript used in MindGuard AI (learn it from your own code)

TypeScript is **JavaScript + types**. A *type* says what kind of value something is (text, number, a list, an object with certain fields). The editor and `npx tsc --noEmit` then catch mistakes **before** the app runs. Types are erased when the app runs: the browser and Node only ever see plain JavaScript.

Every example below is from your project. Open the file named above it and find it.

How to read this guide: go top to bottom, 20 minutes per part. At the end of each part there is a small exercise.

---

## Part 1. The basics

### 1.1 Basic types and `:`
`name: type` means "this has that type".

```ts
// lib/chat/crypto.ts
export function encrypt(plain: string): string { ... }
```
- `plain: string` : the input must be text.
- `): string` : the function gives back text.

The basic types you use: `string`, `number`, `boolean`, `null`, `undefined`.

If you write `encrypt(42)`, the editor draws a red line: *number is not assignable to string*. That is the whole point of TypeScript.

### 1.2 Arrays
```ts
// lib/ai/mood.ts
symptoms: string[]          // a list of text
emotions: { name: string; intensity: number }[]   // a list of objects
```
`string[]` = "an array of strings".

### 1.3 Objects and `type`
A `type` gives a name to a shape.

```ts
// lib/ai/types.ts
export type ChatTurn = { role: "user" | "assistant"; content: string };
```
Now `ChatTurn` can be used everywhere, instead of writing the shape again:
```ts
const history: ChatTurn[] = [{ role: "user", content: "hello" }];
```

### 1.4 `interface`
An `interface` is almost the same as `type` for objects.
```ts
// components/chat/chat-thread.tsx
export interface ChatMessage {
  id: string;
  sender: "STUDENT" | "ASSISTANT" | "SYSTEM" | "COUNSELOR";
  text: string;
  at: string;
  risk: string | null;
}
```
Simple rule for you: use `type` for most things, `interface` is also fine for object shapes. Both work.

### 1.5 Optional fields `?`
```ts
// lib/auth/register-actions.ts (input of registerAction)
term?: string;
```
`term?: string` means the field may be missing. Its type is then `string | undefined`.

**Exercise 1.** Open `lib/auth/student-details.ts`. Find `checkStudentDetails` and write down which fields of its input are optional.

---

## Part 2. Union types, the most useful idea

A **union** `A | B` means "either A or B".

### 2.1 Fixed choices (string literals)
```ts
role: "user" | "assistant"
```
Only those two exact words are allowed. `role: "admin"` is an error. This replaces many bugs from typos.

### 2.2 `| null` (a value that may be empty)
```ts
// components/chat/chat-thread.tsx
const [error, setError] = useState<string | null>(null);
```
`string | null` = text or nothing. TypeScript forces you to check before using it:
```ts
if (error) { error.length }      // inside the if, error is a string
```
This is called **narrowing**.

### 2.3 A result that is "ok" or "not ok"
```ts
// lib/auth/student-details.ts
): { ok: true; data: StudentDetails } | { ok: false; error: string }
```
Look at how it is used:
```ts
const checked = checkStudentDetails({ ... });
if (!checked.ok) return { ok: false, error: checked.error };   // here TS knows there IS an error
// below this line TS knows checked.data exists
```
`ok` is the **tag**. After you check it, TypeScript knows which of the two shapes you have. This pattern is called a *discriminated union*, and it is used instead of throwing errors.

**Exercise 2.** In `lib/auth/onboarding-actions.ts`, find where `checked.ok` is tested and explain in one sentence why `checked.data` can be used afterwards.

---

## Part 3. Constants as types: `as const`

```ts
// lib/ai/risk.ts
export const RISK_LEVELS = ["NONE", "LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];
```
Step by step:
1. `as const` freezes the list so TypeScript sees the exact words, not just "strings".
2. `typeof RISK_LEVELS` is the type of that list.
3. `[number]` means "any item of it". So `RiskLevel` becomes `"NONE" | "LOW" | "MEDIUM" | "HIGH"`.

Benefit: one list gives **both** the values to loop over **and** the type. If you add `"CRITICAL"` to the list, the type updates by itself.

Same idea in `lib/auth/consents.ts`:
```ts
export const CONSENT_TYPES = ["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];
```

### `Record<Key, Value>`
```ts
// lib/auth/consents.ts
export const CONSENTS: Record<ConsentType, { required: boolean }> = {
  TERMS: { required: true },
  ...
};
```
`Record<ConsentType, X>` = an object that **must** have one entry for every consent type. If you add a new consent type and forget to add it here, TypeScript tells you. It is a checklist enforced by the compiler.

**Exercise 3.** Add a fake level `"CRITICAL"` to `RISK_LEVELS` in a scratch copy and run `npx tsc --noEmit`. Which files complain? (Undo after.)

---

## Part 4. Functions

### 4.1 Parameters, return types, default values
```ts
// lib/ai/reply.ts
export async function generateReply(
  history: ChatTurn[],
  risk: RiskLevel = "NONE",
  mood: MoodResult | null = null,
): Promise<string> { ... }
```
- `risk: RiskLevel = "NONE"` : default value, so the caller may skip it.
- `Promise<string>` : an `async` function always returns a Promise. `Promise<string>` = "later, a string".

### 4.2 `async` / `await`
```ts
const reply = await replyOrFallback(history, risk, mood);
```
`await` waits for the answer (the AI, the database) without freezing the server. You may only use `await` inside an `async` function.

### 4.3 Doing things at the same time: `Promise.all`
```ts
// lib/chat/actions.ts
const [{ risk }, mood] = await Promise.all([assessRisk(text, history), analyseMood(text, history)]);
```
Both agents start together. `Promise.all` waits for both and gives back an array with both results. TypeScript knows the first is the risk object and the second is `MoodResult | null`.

### 4.4 Arrow functions
```ts
const names = users.map((u) => u.name);
```
`(u) => u.name` is a short function. `.map` makes a new list from an old one; `.filter` keeps some items; `.find` finds one; `.every` / `.some` ask "do all / any items pass?". You see them everywhere (for example `REQUIRED_CONSENTS.every((c) => consents.includes(c))`).

**Exercise 4.** In `lib/chat/messages.ts` read `loadHistory`. Write what `.reverse()`, `.filter(...)` and `.map(...)` each do to the list, in that order.

---

## Part 5. Safe handling of "maybe nothing"

### 5.1 Optional chaining `?.`
```ts
res.choices[0]?.message?.content
```
If any part is missing, the result is `undefined` instead of a crash.

### 5.2 Default with `??`
```ts
const raw = res.choices[0]?.message?.content ?? "";
```
`a ?? b` means "use a, but if a is null or undefined use b".

### 5.3 The `!` (trust me) and why we avoid it
```ts
clientId: process.env.GOOGLE_CLIENT_ID!
```
The `!` tells TypeScript "this is not undefined, trust me". If you are wrong the app breaks at run time. Prefer a real check, as in `lib/ai/client.ts`:
```ts
if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
```

### 5.4 `as` (type assertion)
```ts
const data = JSON.parse(match[0]) as { riskLevel?: string; reason?: string };
```
`JSON.parse` returns an unknown shape, so we tell TypeScript what we expect. This is **not** a check: it only silences the compiler. That is why the code **checks the values afterwards** (`RISK_LEVELS.includes(...)`). Rule: data that comes from outside (AI, forms, the browser) must be checked, never just trusted with `as`.

**Exercise 5.** In `lib/ai/mood.ts`, `parseMood` checks every field of the AI answer. Count how many different `throw new Error(...)` there are and say what each one protects against.

---

## Part 6. Generics (types with a parameter)

```ts
useState<UiMessage[]>(...)
Promise<string>
Record<ConsentType, { required: boolean }>
```
The `<...>` part is a **generic**: it fills a blank in the type. `Promise<string>` = "a Promise of a string". `useState<string | null>` = "state that holds string or null".

Your own generic function:
```ts
// lib/auth/account.ts
type NewUser = { email: string } & Record<string, unknown>;
export async function prepareNewUser<T extends NewUser>(user: T) { ... return { data: { ...user, campusId, role, status } }; }
```
- `<T extends NewUser>` : "T is any object that at least has an `email`".
- The function returns the same kind of object it received, plus new fields. `A & B` (intersection) means "has everything from A and B".

You do not need to write generics often. You must be able to **read** them.

---

## Part 7. Modules: `import` and `export`

```ts
import { prisma } from "@/lib/db";
import type { RiskLevel } from "./risk";
export const FALLBACK_REPLY = "...";
```
- `@/` means "from the project root" (set in `tsconfig.json`, `paths`).
- `import type { ... }` imports only a type. It disappears at run time. Use it when you import something only for its type.
- `export` makes something visible to other files. A file with no `export` is private.
- `export default` is used by Next.js for pages (`export default async function Go()`).

---

## Part 8. TypeScript with React (components)

### 8.1 A component is a function that returns screen parts
```tsx
// components/ui/... style
export function ConversationList({ items }: { items: ConversationListItem[] }) { ... }
```
The part after the colon types the **props** (the inputs). `{ items }` is **destructuring**: take `items` out of the props object.

### 8.2 State: `useState`
```tsx
const [draft, setDraft] = useState("");
const [messages, setMessages] = useState<UiMessage[]>(() => props.initialMessages.map(...));
```
- The first item is the value, the second changes it.
- Calling `setDraft("x")` makes React draw the screen again with the new value.

### 8.3 Events
```tsx
function submit(e?: React.FormEvent) { e?.preventDefault(); ... }
onChange={(e) => setDraft(e.target.value)}
```
React gives you ready-made types for events (`React.FormEvent`, `React.ChangeEvent<HTMLInputElement>`).

### 8.4 `"use client"` and `"use server"`
- `"use client"` at the top: the component runs **in the browser** (it may use `useState`, clicks).
- `"use server"` at the top of an actions file: its functions run **on the server** but the browser may call them (like `sendMessage`). The browser is never trusted: that is why every action starts with `requireRole(...)`.
- No directive: a **server component** (reads the database directly, never sent to the browser). Examples: `app/admin/page.tsx`.

This split (server vs browser) matters more than any single TypeScript rule in Next.js.

**Exercise 8.** Open `components/chat/chat-thread.tsx` and find: one `useState`, one `useEffect`, one call to a server action. Write the line numbers.

---

## Part 9. Database types (Prisma)

You never write the database types by hand. File 1 `prisma/schema.prisma` describes the tables; `npx prisma generate` creates the TypeScript types in `lib/db/generated`.

```ts
const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
```
- TypeScript knows `prisma.user` has `findUnique`, and that `where` accepts `email`.
- Because of `select: { id: true }`, the result type is `{ id: string } | null`. Writing `user.name` is an error, since `name` was not selected. This stops many bugs.
- `findUnique` can return `null`, so you must check (`if (!user) ...`) before using it.

**Change the schema, then run:** `npx prisma db push` (update the database) and `npx prisma generate` (update the types).

---

## Part 10. Reading TypeScript errors

Typical errors from your project and what they mean:

| Message | Meaning | Fix |
|---|---|---|
| `Type 'string' is not assignable to type '"FA" \| "SP"'` | you gave general text where only two words are allowed | check the value first, or write `as "FA" \| "SP"` after checking |
| `Object is possibly 'null'` | the value may be empty | add `if (!x) return` or use `x?.` |
| `Property 'foo' does not exist on type ...` | typo, or the field was not selected/returned | check the spelling or add it to `select` |
| `Cannot find module '@/...'` | wrong path or deleted file | fix the import path |
| `Argument of type ... is not assignable to parameter ...` | wrong kind of input to a function | read the function's parameter types |

Habit that helps: read the **last** line of the error first. It usually says what is wrong in plain words. Run the checker at any time with:

```powershell
npx tsc --noEmit
```
No output means no type errors.

---

## Part 11. A 5-file reading path

Read in this order. Each one teaches one more idea:

1. `lib/ai/types.ts` : one `type`.
2. `lib/ai/risk.ts` : `as const`, union from a list, small typed functions.
3. `lib/auth/student-details.ts` : optional fields, a discriminated union result, and a function that returns database writes.
4. `lib/chat/actions.ts` : `async/await`, `Promise.all`, a result type (`SendResult`).
5. `components/chat/chat-thread.tsx` : React state, events, calling a server action, `useEffect`.

Then read the matching flow in `docs/flows/` to see how the pieces connect.

---

## Cheat sheet

| You see | Say it as |
|---|---|
| `x: string` | x is text |
| `x?: string` | x may be missing |
| `x: string \| null` | text, or nothing |
| `"a" \| "b"` | only these two words |
| `string[]` | a list of text |
| `Promise<T>` | a T that arrives later |
| `Record<K, V>` | an object with one V for each K |
| `A & B` | has everything of A and B |
| `T extends U` | T is at least a U |
| `x as Y` | "trust me, it is Y" (not a check) |
| `x!` | "trust me, not empty" (avoid) |
| `x?.y` | y of x, or undefined if x is empty |
| `a ?? b` | a, or b if a is empty |
| `import type` | import only for typing |
