import type { School } from "./school-types";
import { getSupabase } from "./supabase";

export async function listSchools(): Promise<School[]> {
  const { data, error } = await getSupabase()
    .from("schools")
    .select(
      "id, khda_id, name, emirate, area, rating, rating_year, curricula, grades, fees, fees_year, latitude, longitude, website, turkish_support, special_needs_support, edualist_experience, notes, review_summary, review_rating, parent_views, review_source, review_link, review_date, checked_at, source"
    )
    .order("name")
    .limit(1000)
    .abortSignal(AbortSignal.timeout(4000));
  if (error) throw new Error(error.message);
  return data as School[];
}
