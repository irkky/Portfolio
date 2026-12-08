export const CHAT_MAX_QUESTION = 600;
export const CHAT_MAX_HISTORY = 4;

export type ChatSource = "live" | "cached" | "portfolio" | "faq" | "conversation";
export type ChatEvent =
  | { type: "delta"; text: string }
  | { type: "done"; source: ChatSource };

// Both endpoints use data-only SSE. Buffer complete records across network chunks.
export async function* readEventData(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let ended = false;
  try {
    while (!ended) {
      const chunk = await reader.read();
      ended = chunk.done;
      pending += ended ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
      if (pending.length > 65_536) throw new Error("The response exceeded the stream limit.");
      const records = pending.split(/\r?\n\r?\n/);
      pending = records.pop() ?? "";
      if (ended && pending) records.push(pending);
      for (const record of records) {
        const value = record.split(/\r?\n/).filter(line => line.startsWith("data:"))
          .map(line => line.slice(5).trimStart()).join("\n");
        if (value) yield value;
      }
    }
  } finally {
    if (!ended) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
