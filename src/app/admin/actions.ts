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

/** Permanently deletes these leads, chats included. */
export async function deleteLeads(ids: unknown): Promise<DeleteResult> {
  // Server actions can be called directly, so the page's own check is not enough
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) {
    return { ok: false, error: "Your session has expired. Please log in again." };
  }
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 100 ||
    !ids.every((id) => /^[\w-]{1,40}$/.test(String(id)))
  ) {
    return { ok: false, error: "Choose between 1 and 100 leads." };
  }

  const { error } = await getSupabase().from("sessions").delete().in("id", ids).not("user_email", "is", null);
  if (error) {
    console.error("Lead delete failed:", error.code, error.message);
    return { ok: false, error: "Could not delete. Please try again." };
  }
  revalidatePath("/admin");
  return { ok: true };
}
