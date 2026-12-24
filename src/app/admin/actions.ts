"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  isAdminPassword,
} from "@/lib/admin-session";
import { checkRateLimit } from "@/lib/rate-limit";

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
