export type ChatMessage = { role: "user" | "assistant"; content: string };

// Edua's own replies are sent back by the browser, so they need a ceiling too.
export const MAX_REPLY_CHARS = 12_000;
export const MAX_TOTAL_CHARS = 150_000;

/** Validates messages sent by the browser. Empty ones are dropped; null means invalid. */
export function parseMessages(raw: unknown): ChatMessage[] | null {
  if (!Array.isArray(raw)) return null;
  const messages: ChatMessage[] = [];
  for (const m of raw as Partial<ChatMessage>[]) {
    if ((m?.role !== "user" && m?.role !== "assistant") || typeof m.content !== "string") return null;
    if (m.content.trim()) messages.push({ role: m.role, content: m.content });
  }
  return messages;
}

export function totalChars(messages: ChatMessage[]): number {
  return messages.reduce((sum, m) => sum + m.content.length, 0);
}
