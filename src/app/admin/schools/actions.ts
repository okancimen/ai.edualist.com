"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { CURRICULA, EMIRATES, RATINGS, type Fee } from "@/lib/school-types";
import { getSupabase } from "@/lib/supabase";

export type SaveResult = { ok: true } | { ok: false; error: string };

function parseFees(text: string): Fee[] | null {
  const fees: Fee[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    // "Year 5: 62,000" or "Year 5: 62000 AED"
    const match = line.match(/^(.{1,60}):\s*(?:AED\s*)?(\d{1,3}(?:[.,\s]\d{3})+|\d+)\s*(?:AED)?$/i);
    const aed = match ? Number(match[2].replace(/\D/g, "")) : 0;
    if (!match || aed < 1000 || aed > 500_000) return null;
    fees.push({ grade: match[1].trim(), aed });
  }
  return fees;
}

function dubaiToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date());
}

function isPastDate(value: string): boolean {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  // The second check refuses days that don't exist, such as 31 February
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) && value <= dubaiToday();
}

export async function saveSchool(id: number | null, form: FormData): Promise<SaveResult> {
  // Server actions can be called directly, so the page's own check is not enough
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) {
    return { ok: false, error: "Your session has expired. Please log in again." };
  }

  const text = (key: string, max: number) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim().slice(0, max) || null : null;
  };

  const name = text("name", 200);
  if (!name) return { ok: false, error: "Enter the school name." };

  const emirate = text("emirate", 20);
  if (!(EMIRATES as (string | null)[]).includes(emirate)) return { ok: false, error: "Choose an emirate." };

  const rating = text("rating", 30);
  if (rating && !(RATINGS as readonly string[]).includes(rating)) return { ok: false, error: "Choose a valid rating." };

  const fees = parseFees(text("fees", 5000) ?? "");
  if (!fees) return { ok: false, error: "Write the fees with one year group per line. Example: Year 5: 62000" };
  const feesYear = text("fees_year", 20);
  if (fees.length && !feesYear) return { ok: false, error: "Enter the year the fees are for. Example: 2026-27" };

  const website = text("website", 300);
  if (website && !/^https?:\/\/[^\s]+$/i.test(website)) {
    return { ok: false, error: "The website must start with https://." };
  }

  // Google Maps copies coordinates as "25.1, 55.2"
  const location = text("location", 60);
  const point = location?.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  const [latitude, longitude] = point ? [Number(point[1]), Number(point[2])] : [null, null];
  // Roughly the UAE, which also catches swapped values
  if (location && !(latitude && longitude && latitude > 22 && latitude < 27 && longitude > 51 && longitude < 57)) {
    return { ok: false, error: "Write the location as latitude, longitude. Example: 25.1124, 55.2004" };
  }

  const review = {
    review_summary: text("review_summary", 600),
    review_rating: text("review_rating", 60),
    parent_views: text("parent_views", 400),
    review_source: text("review_source", 100),
    review_link: text("review_link", 500),
    review_date: text("review_date", 10),
  };
  if (Object.values(review).some(Boolean) && !(review.review_source && review.review_link && review.review_date)) {
    return { ok: false, error: "Enter the source, link and date of the review." };
  }
  // Brackets would break the link in the chat
  if (review.review_link && !/^https?:\/\/[^\s()<>[\]]+$/i.test(review.review_link)) {
    return { ok: false, error: "The review link must start with https:// and have no spaces or brackets." };
  }
  if (review.review_date && !isPastDate(review.review_date)) {
    return { ok: false, error: "Enter a valid review date that is not in the future." };
  }

  const approval = form.get("approval");
  const row = {
    name,
    emirate,
    area: text("area", 100),
    rating,
    rating_year: text("rating_year", 20),
    curricula: form.getAll("curricula").filter((c) => (CURRICULA as readonly unknown[]).includes(c)),
    grades: text("grades", 100),
    fees,
    fees_year: feesYear,
    latitude,
    longitude,
    website,
    turkish_support: text("turkish_support", 500),
    special_needs_support: text("special_needs_support", 500),
    edualist_experience: text("edualist_experience", 1000),
    notes: text("notes", 1000),
    ...review,
    source: text("source", 300),
    ...(approval !== "keep" && {
      checked_at:
        approval === "today" ? dubaiToday() : null,
    }),
    updated_at: new Date().toISOString(),
  };

  const table = getSupabase().from("schools");
  const { data, error } = await (id === null ? table.insert(row) : table.update(row).eq("id", id)).select("id");
  if (error) {
    console.error("School save failed:", error.code, error.message);
    return { ok: false, error: error.code === "23505" ? "A school with this name already exists." : "Could not save. Please try again." };
  }
  if (!data?.length) return { ok: false, error: "School not found." };

  revalidatePath("/admin/schools");
  return { ok: true };
}
