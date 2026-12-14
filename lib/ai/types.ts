// File 17 — lib/ai/types.ts
// What it does: the one small type shared by all three AI agents: a single turn of the conversation.

/** One message in the conversation, in the shape the AI expects. */
export type ChatTurn = { role: "user" | "assistant"; content: string };
