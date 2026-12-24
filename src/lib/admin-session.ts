import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7;

function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

// Signed with the password and a server-only key: changing the password logs
// everyone out, and the password can't be worked out from the cookie.
function sign(expires: string): string | null {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!password || !secret) return null;
  return createHmac("sha256", secret)
    .update(JSON.stringify(["admin-session", password, expires]))
    .digest("hex");
}

export function isAdminPassword(input: unknown): boolean {
  const password = process.env.ADMIN_PASSWORD;
  return !!password && typeof input === "string" && safeEqual(input, password);
}

export function createAdminSession(): string | null {
  const expires = String(Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS);
  const signature = sign(expires);
  return signature && `${expires}.${signature}`;
}

export function isValidAdminSession(token: string | undefined): boolean {
  const [expires, signature, ...rest] = token?.split(".") ?? [];
  if (!expires || !signature || rest.length || !/^\d+$/.test(expires)) return false;
  const expected = sign(expires);
  return !!expected && safeEqual(signature, expected) && Number(expires) * 1000 > Date.now();
}
