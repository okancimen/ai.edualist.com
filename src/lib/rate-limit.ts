import { createHmac } from "node:crypto";
import { getSupabase } from "./supabase";

const MINUTE = 60;
const DAY = 24 * 60 * 60;

type Limit = { name: string; scope: "ip" | "site"; windowSeconds: number; max: number };

// Checked in order. Site-wide limits come last so that blocked visitors don't use them up.
const LIMITS = {
  chat: [
    { name: "minute", scope: "ip", windowSeconds: MINUTE, max: 10 },
    { name: "day", scope: "ip", windowSeconds: DAY, max: 100 },
    { name: "site", scope: "site", windowSeconds: DAY, max: 500 },
  ],
  transcript: [
    { name: "day", scope: "ip", windowSeconds: DAY, max: 30 },
    { name: "site", scope: "site", windowSeconds: DAY, max: 200 },
  ],
  // Edua saves the chat after each reply, so these sit just above the chat limits.
  save: [
    { name: "minute", scope: "ip", windowSeconds: MINUTE, max: 15 },
    { name: "day", scope: "ip", windowSeconds: DAY, max: 120 },
    { name: "site", scope: "site", windowSeconds: DAY, max: 600 },
  ],
  // An agency's client asks for a draft summary, then sends it to their agent.
  summary: [
    { name: "day", scope: "ip", windowSeconds: DAY, max: 20 },
    { name: "site", scope: "site", windowSeconds: DAY, max: 100 },
  ],
  share: [
    { name: "day", scope: "ip", windowSeconds: DAY, max: 10 },
    { name: "site", scope: "site", windowSeconds: DAY, max: 50 },
  ],
  // No site-wide limit: it would let a stranger lock the owner out.
  login: [{ name: "quarter", scope: "ip", windowSeconds: 15 * MINUTE, max: 10 }],
} satisfies Record<string, Limit[]>;

// Keyed hash, so raw IP addresses are never stored.
function hashIp(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "")
    .update(ip)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Returns the name of the exceeded limit, or null if the request is allowed.
 * An agency has its own "site" counters, so it can't use up the main site's allowance.
 */
export async function checkRateLimit(
  headers: Headers,
  action: keyof typeof LIMITS,
  {
    onFailure = "allow",
    partner,
  }: { onFailure?: "allow" | "block"; partner?: { slug: string; dailyMessages: number } } = {}
): Promise<string | null> {
  const limits: Limit[] = LIMITS[action].map((l: Limit) => {
    if (!partner || l.scope !== "site") return l;
    if (action === "chat") return { ...l, max: partner.dailyMessages };
    if (action === "save") return { ...l, max: Math.ceil(partner.dailyMessages * 1.2) };
    return l;
  });
  const site = partner ? `partner-${partner.slug}` : "all";
  try {
    const ip = hashIp(headers);
    const { data, error } = await getSupabase()
      .rpc("hit_rate_limits", {
        p_keys: limits.map((l) => `${action}:${l.name}:${l.scope === "ip" ? ip : site}`),
        p_window_seconds: limits.map((l) => l.windowSeconds),
        p_limits: limits.map((l) => l.max),
      })
      .abortSignal(AbortSignal.timeout(2000));
    if (error) throw new Error(error.message);

    const exceeded = limits[Number(data) - 1];
    if (!exceeded) return null;
    console.warn(`Rate limit reached: ${action}/${exceeded.name}`);
    return exceeded.name;
  } catch (e) {
    // By default keep Edua available if the counter is down; the Anthropic spend limit is the backstop.
    console.error(`Rate limit check failed (${action}, ${onFailure}):`, e);
    return onFailure === "block" ? "unavailable" : null;
  }
}
