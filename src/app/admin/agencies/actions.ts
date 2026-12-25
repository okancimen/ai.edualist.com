"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import {
  AGENCY_KINDS,
  type Agent,
  isSlug,
  MAX_DAILY_MESSAGES,
  MAX_LOGO_CHARS,
  slugify,
} from "@/lib/agency-types";
import { isEmail } from "@/lib/summary";
import { getSupabase } from "@/lib/supabase";

export type SaveResult = { ok: true } | { ok: false; error: string };

const LOGO = /^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*|\/partners\/[\w-]+\.(svg|png))$/;

/** One agent per line, "Ayşe Yılmaz, ayse@example.com". Returns the line that can't be used if there is one. */
function parseAgents(text: string): { agents: Record<string, Agent> } | { bad: string } {
  const agents = new Map<string, Agent>();
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [name, email, ...rest] = line.split(",").map((part) => part.trim());
    const id = slugify(name);
    if (!id || name.length > 60 || !email || rest.length || !isEmail(email) || agents.has(id)) return { bad: line };
    agents.set(id, { name, email });
  }
  return { agents: Object.fromEntries(agents) };
}

/** Adds an agency when currentSlug is null, otherwise updates that one. */
export async function saveAgency(currentSlug: string | null, form: FormData): Promise<SaveResult> {
  // Server actions can be called directly, so the page's own check is not enough
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) {
    return { ok: false, error: "Your session has expired. Please log in again." };
  }

  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const name = text("name").replace(/\s+/g, " ");
  if (!name || name.length > 60) return { ok: false, error: "Enter the agency name (60 characters at most)." };

  const slug = currentSlug ?? text("slug");
  if (!isSlug(slug)) return { ok: false, error: "Use only lowercase letters, numbers and hyphens in the link name." };

  const kind = text("kind");
  if (!(AGENCY_KINDS as readonly string[]).includes(kind)) return { ok: false, error: "Choose the company type." };

  const signed = text("signed") === "yes";
  const email = text("email");
  if (email && !isEmail(email)) return { ok: false, error: "Enter a valid email address." };
  if (signed && !email) return { ok: false, error: "Enter the email that receives summaries for a signed agency." };

  const parsed = parseAgents(text("agents"));
  if ("bad" in parsed) {
    return {
      ok: false,
      error: `Please correct this agent line: "${parsed.bad.slice(0, 80)}". Example: Sara Ali, sara@agency.com. Each name must be different.`,
    };
  }

  const dailyMessages = Number(text("daily_messages"));
  if (!Number.isInteger(dailyMessages) || dailyMessages < 1 || dailyMessages > MAX_DAILY_MESSAGES) {
    return { ok: false, error: `The daily message limit must be between 1 and ${MAX_DAILY_MESSAGES}.` };
  }

  const color = text("color").toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(color)) return { ok: false, error: "Choose a valid colour." };

  const logo = text("logo");
  if (logo && (logo.length > MAX_LOGO_CHARS || !LOGO.test(logo))) {
    return { ok: false, error: "This logo can't be used. Please try another image." };
  }

  const trialEnds = text("trial_ends");
  if (trialEnds && (!/^\d{4}-\d{2}-\d{2}$/.test(trialEnds) || Number.isNaN(Date.parse(trialEnds)))) {
    return { ok: false, error: "Choose a valid trial end date." };
  }

  const row = {
    slug,
    name,
    kind,
    signed,
    email: email || null,
    agents: parsed.agents,
    daily_messages: dailyMessages,
    color,
    logo: logo || null,
    trial_ends: trialEnds || null,
    active: text("active") === "yes",
    updated_at: new Date().toISOString(),
  };

  const table = getSupabase().from("agencies");
  const { data, error } = await (currentSlug === null
    ? table.insert(row)
    : table.update(row).eq("slug", currentSlug)
  ).select("slug");
  if (error) {
    console.error("Agency save failed:", error.code, error.message);
    return {
      ok: false,
      error: error.code === "23505" ? "This link name is already in use." : "Could not save. Please try again.",
    };
  }
  if (!data?.length) return { ok: false, error: "Agency not found." };

  revalidatePath("/admin/agencies");
  return { ok: true };
}
