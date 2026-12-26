"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  isAdminPassword,
  isValidAdminSession,
} from "@/lib/admin-session";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSupabase } from "@/lib/supabase";

export async function login(formData: FormData) {
  // Every attempt counts, and a broken counter blocks login instead of allowing unlimited guesses.
  if (await checkRateLimit(await headers(), "login", { onFailure: "block" })) {
    redirect("/admin?error=limit");
  }

  const session = isAdminPassword(formData.get("password")) ? createAdminSession() : null;
  if (!session) redirect("/admin?error=1");

  const cookieStore = await cookies();
  cookieStore.delete({ name: "admin_auth", path: "/admin" }); // old cookie that held the password
  cookieStore.set(ADMIN_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ADMIN_SESSION_SECONDS,
    path: "/admin",
  });
  redirect("/admin");
}

export async function logout() {
  // The path must match the one the cookie was set with, or the browser keeps it.
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
  redirect("/admin");
}

export type DeleteResult = { ok: true } | { ok: false; error: string };

export type Message = { role: "user" | "assistant"; content: string };
export type ChatResult = { ok: true; messages: Message[] } | { ok: false; error: string };

const EXPIRED = "Your session has expired. Please log in again.";
const ID = /^[\w-]{1,40}$/;

/** The conversation of one chat. Loaded only when it is opened, so the list stays quick. */
export async function loadChat(id: unknown): Promise<ChatResult> {
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) return { ok: false, error: EXPIRED };
  if (!ID.test(String(id))) return { ok: false, error: "Chat not found." };

  const { data, error } = await getSupabase()
    .from("sessions")
    .select("messages")
    .eq("id", id)
    .maybeSingle<{ messages: Message[] | null }>();
  if (error) {
    console.error("Chat load failed:", error.code, error.message);
    return { ok: false, error: "Could not load this chat. Please try again." };
  }
  return data ? { ok: true, messages: data.messages ?? [] } : { ok: false, error: "Chat not found." };
}

/** Permanently deletes these chats, with the name and email if there is one. */
export async function deleteChats(ids: unknown): Promise<DeleteResult> {
  // Server actions can be called directly, so the page's own check is not enough
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) {
    return { ok: false, error: EXPIRED };
  }
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 100 ||
    !ids.every((id) => ID.test(String(id)))
  ) {
    return { ok: false, error: "You can delete up to 100 chats at a time." };
  }

  const { error } = await getSupabase().from("sessions").delete().in("id", ids);
  if (error) {
    console.error("Chat delete failed:", error.code, error.message);
    return { ok: false, error: "Could not delete. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}
