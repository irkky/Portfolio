import { createHash } from "node:crypto";

const windows = new Map<string, { count: number; expires: number }>();
export const chatKey = (value: string) => createHash("sha256").update(value).digest("hex");

// Check all counters and increment them atomically when a shared Redis is configured.
const quotaScript = `for i,key in ipairs(KEYS) do
  if tonumber(redis.call('GET',key) or '0') >= tonumber(ARGV[2*i-1]) then return 0 end
end
for i,key in ipairs(KEYS) do
  if redis.call('INCR',key) == 1 then redis.call('EXPIRE',key,tonumber(ARGV[2*i])) end
end
return 1`;

export async function reserveChatSlot(ip: string, signal: AbortSignal, tier: "request" | "model" = "model") {
  const now = Date.now();
  const minute = Math.floor(now / 60_000);
  const day = Math.floor(now / 86_400_000);
  const limits = tier === "request" ? [
    { key: `rishabh-chat:requests:visitor:${chatKey(ip)}:${minute}`, max: 30, seconds: 60 },
    { key: `rishabh-chat:requests:${minute}`, max: 180, seconds: 60 },
  ] : [
    { key: `rishabh-chat:visitor:${chatKey(ip)}:${minute}`, max: 5, seconds: 60 },
    { key: `rishabh-chat:minute:${minute}`, max: 12, seconds: 60 },
    { key: `rishabh-chat:day:${day}`, max: 160, seconds: 86_400 },
  ];
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url || token) {
    if (!url || !token || new URL(url).protocol !== "https:") return false;
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", quotaScript, limits.length, ...limits.map(limit => limit.key),
        ...limits.flatMap(limit => [limit.max, limit.seconds])]),
      signal: AbortSignal.any([signal, AbortSignal.timeout(1750)]),
    });
    return response.ok && (await response.json()).result === 1;
  }

  windows.forEach((entry, key) => { if (entry.expires <= now) windows.delete(key); });
  if (limits.some(({ key, max }) => (windows.get(key)?.count ?? 0) >= max)) return false;
  for (const { key, seconds } of limits) {
    const entry = windows.get(key);
    windows.set(key, { count: (entry?.count ?? 0) + 1, expires: entry?.expires ?? now + seconds * 1000 });
  }
  return true;
}
