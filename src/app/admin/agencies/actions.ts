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
    return { ok: false, error: "Oturum süresi doldu. Lütfen tekrar giriş yapın." };
  }

  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const name = text("name").replace(/\s+/g, " ");
  if (!name || name.length > 60) return { ok: false, error: "Acente adını yazın (en fazla 60 karakter)." };

  const slug = currentSlug ?? text("slug");
  if (!isSlug(slug)) return { ok: false, error: "Bağlantı adında yalnızca küçük harf, rakam ve tire kullanın." };

  const kind = text("kind");
  if (!(AGENCY_KINDS as readonly string[]).includes(kind)) return { ok: false, error: "Şirket türünü seçin." };

  const signed = text("signed") === "yes";
  const email = text("email");
  if (email && !isEmail(email)) return { ok: false, error: "Geçerli bir e-posta adresi yazın." };
  if (signed && !email) return { ok: false, error: "Anlaşmalı acente için özetlerin gideceği e-postayı yazın." };

  const parsed = parseAgents(text("agents"));
  if ("bad" in parsed) {
    return {
      ok: false,
      error: `Bu danışman satırını düzeltin: "${parsed.bad.slice(0, 80)}". Örnek: Ayşe Yılmaz, ayse@acente.com. Her ad farklı olmalı.`,
    };
  }

  const dailyMessages = Number(text("daily_messages"));
  if (!Number.isInteger(dailyMessages) || dailyMessages < 1 || dailyMessages > MAX_DAILY_MESSAGES) {
    return { ok: false, error: `Günlük mesaj sınırı 1 ile ${MAX_DAILY_MESSAGES} arasında olmalı.` };
  }

  const color = text("color").toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(color)) return { ok: false, error: "Geçerli bir renk seçin." };

  const logo = text("logo");
  if (logo && (logo.length > MAX_LOGO_CHARS || !LOGO.test(logo))) {
    return { ok: false, error: "Logo kullanılamadı. Başka bir resim deneyin." };
  }

  const trialEnds = text("trial_ends");
  if (trialEnds && (!/^\d{4}-\d{2}-\d{2}$/.test(trialEnds) || Number.isNaN(Date.parse(trialEnds)))) {
    return { ok: false, error: "Geçerli bir deneme bitiş tarihi seçin." };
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
      error: error.code === "23505" ? "Bu bağlantı adı zaten kullanılıyor." : "Kaydedilemedi. Tekrar deneyin.",
    };
  }
  if (!data?.length) return { ok: false, error: "Acente bulunamadı." };

  revalidatePath("/admin/agencies");
  return { ok: true };
}
