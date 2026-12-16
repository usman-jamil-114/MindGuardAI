// The one small type shared by all three AI agents: a single turn of the conversation.

export type ChatTurn = { role: "user" | "assistant"; content: string };
