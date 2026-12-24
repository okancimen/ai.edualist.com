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
} satisfies Record<string, Limit[]>;

// Keyed hash, so raw IP addresses are never stored.
function hashIp(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "")
    .update(ip)
    .digest("hex")
    .slice(0, 32);
}

/** Returns the name of the exceeded limit, or null if the request is allowed. */
export async function checkRateLimit(
  req: Request,
  action: keyof typeof LIMITS
): Promise<string | null> {
  const limits: Limit[] = LIMITS[action];
  try {
    const ip = hashIp(req);
    const { data, error } = await getSupabase()
      .rpc("hit_rate_limits", {
        p_keys: limits.map((l) => `${action}:${l.name}:${l.scope === "ip" ? ip : "all"}`),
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
    // Keep Ela available if the counter is down; the Anthropic spend limit is the backstop.
    console.error("Rate limit check failed, allowing request:", e);
    return null;
  }
}
