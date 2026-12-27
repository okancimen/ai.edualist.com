import type Anthropic from "@anthropic-ai/sdk";
import { AUTHORITIES, CURRICULA, EMIRATES, RATINGS, type School } from "@/lib/school-types";
import { hidePlacementDetails } from "@/lib/placements";
import { listSchools } from "@/lib/schools";
import { withoutTurkishSentences } from "@/lib/turkish";

const MAX_MATCHES = 8;
const MAX_POSSIBLE = 40;

const NEEDS_TURKISH_SUPPORT = {
  type: "boolean",
  description: "True if Turkish lessons, staff or a Turkish community matter to the family",
};

/** Edua's school search. Turkish support is part of it only when Turkish topics belong in the chat. */
export const findSchoolsTool = (turkish: boolean): Anthropic.Tool => ({
  name: "find_schools",
  description:
    "Searches Edualist's list of private schools in Dubai and Abu Dhabi. Use it before recommending or comparing schools, or answering about a named school's rating, area, curriculum or fees. All filters are optional.",
  input_schema: {
    type: "object",
    properties: {
      emirate: {
        type: "string",
        enum: [...EMIRATES],
        description: "Set it whenever the family's emirate is known. Al Ain and Al Dhafra are in Abu Dhabi.",
      },
      name: { type: "string", description: "All or part of a school's name" },
      area: { type: "string", description: "Area or city, for example Al Barsha or Al Ain" },
      curriculum: { type: "string", enum: [...CURRICULA] },
      min_rating: { type: "string", enum: ["outstanding", "very-good", "good", "acceptable"] },
      ...(turkish && { needs_turkish_support: NEEDS_TURKISH_SUPPORT }),
      needs_special_needs_support: {
        type: "boolean",
        description: "True if the family asks for learning support or special educational needs provision",
      },
      max_fee_aed: { type: "number", description: "Highest yearly tuition fee the family can pay, in AED" },
    },
  },
});

function normalise(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** True if every word of the search appears in the text. */
function contains(text: string | null, search: string): boolean {
  const words = normalise(text ?? "");
  return normalise(search)
    .split(" ")
    .every((word) => words.includes(word));
}

/** Lets families use short names: "JESS" for Jumeirah English Speaking School. */
function initials(name: string): string {
  return normalise(name)
    .split(" ")
    .map((word) => word[0] ?? "")
    .join("");
}

/** Whether a school offers some kind of support: null means not confirmed or not verified. */
function offers(support: string | null): boolean | null {
  return support && !/^unverified\b/i.test(support.trim()) ? !/^(none|no|yok|hayır)(?![\p{L}\p{N}])/iu.test(support.trim()) : null;
}

function rank(rating: string | null): number {
  const i = (RATINGS as readonly string[]).indexOf(rating ?? "");
  return i < 0 ? RATINGS.length : i;
}

/** A pin if the location is known, otherwise a search for the school. */
function mapLink(s: School): string {
  const query =
    s.latitude !== null && s.longitude !== null
      ? `${s.latitude},${s.longitude}`
      : [s.name, s.area, s.emirate].filter(Boolean).join(", ");
  // URLSearchParams also encodes brackets, which would break a Markdown link
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query })}`;
}

function basics(s: School) {
  return {
    name: s.name,
    emirate: s.emirate,
    area: s.area,
    rating: s.rating,
    rated_by: AUTHORITIES[s.emirate],
    // rating_year is left out on purpose: only admins see it
    curricula: s.curricula.length ? s.curricula : "not confirmed",
    google_maps: mapLink(s),
  };
}

/** Used only when its origin is on record. Edua gets no link, so she can't give it. */
function outsideReview(s: School) {
  if (!s.review_source || !s.review_link || !s.review_date) return undefined;
  // The texts sometimes name their source, which Edua must not repeat
  const unnamed = (text: string | null) =>
    text
      ?.replaceAll(s.review_source!, "the review")
      .replaceAll("the the review", "the review")
      .replace(/(^|[.!?]\s+)the review/g, "$1The review");
  return {
    source_only_if_asked: s.review_source,
    date: s.review_date,
    summary: unnamed(s.review_summary),
    reviewer_rating: s.review_rating ?? undefined,
    parents_say: unnamed(s.parent_views),
  };
}

/** Worked out here because Edua misreads it: the lowest fee is not always the first one. */
function feeRange(s: School) {
  if (!s.fees.length) return undefined;
  const amounts = s.fees.map((f) => f.aed);
  return { lowest: Math.min(...amounts), highest: Math.max(...amounts) };
}

function describe(s: School, turkish: boolean) {
  // Notes may mention Turkish families, which Edua gets only when the topic is relevant
  const shareable = (text: string | null) => {
    const safe = text ? hidePlacementDetails(text) : null;
    return turkish ? (safe ?? undefined) : withoutTurkishSentences(safe);
  };
  return {
    ...basics(s),
    grades: s.grades ?? "not confirmed",
    yearly_fees_aed: s.fees.length ? s.fees : "not confirmed",
    fee_range_aed: feeRange(s),
    fees_year: s.fees.length ? (s.fees_year ?? "not known") : undefined,
    ...(turkish && { turkish_support: s.turkish_support ?? "not confirmed" }),
    special_needs_support: s.special_needs_support ?? "not confirmed",
    website: s.website ?? undefined,
    edualist_experience: shareable(s.edualist_experience),
    notes: shareable(s.notes),
    outside_review: outsideReview(s),
    details_checked_by_edualist: s.checked_at ?? "no",
  };
}

export function searchSchools(allSchools: School[], input: unknown, turkish: boolean) {
  const q = (typeof input === "object" && input ? input : {}) as Record<string, unknown>;
  const schools = q.emirate ? allSchools.filter((s) => s.emirate === q.emirate) : allSchools;
  const name = typeof q.name === "string" ? q.name : "";
  const area = typeof q.area === "string" ? q.area : "";
  const curriculum = typeof q.curriculum === "string" ? q.curriculum : "";
  const minRating = typeof q.min_rating === "string" ? rank(q.min_rating) : null;
  const needsTurkish = turkish && q.needs_turkish_support === true;
  const maxFee = typeof q.max_fee_aed === "number" ? q.max_fee_aed : null;

  const base = schools
    .filter(
      (s) =>
        // Families often add the area or emirate to the name
        (!name || contains(`${s.name} ${initials(s.name)} ${s.area ?? ""} ${s.emirate}`, name)) &&
        (!area || contains(s.area, area)) &&
        (minRating === null || rank(s.rating) <= minRating)
    )
    .sort((a, b) => Number(!!b.checked_at) - Number(!!a.checked_at) ||
        rank(a.rating) - rank(b.rating) ||
        Number(!!b.edualist_experience) - Number(!!a.edualist_experience));

  // A missing detail is not a mismatch: those schools are listed separately.
  const matches: School[] = [];
  const possible: School[] = [];
  for (const s of base) {
    if (curriculum && s.curricula.length && !s.curricula.includes(curriculum)) continue;
    if (maxFee !== null && s.fees.length && s.fees.every((f) => f.aed > maxFee)) continue;
    const support = [
      ...(needsTurkish ? [offers(s.turkish_support)] : []),
      ...(q.needs_special_needs_support === true ? [offers(s.special_needs_support)] : []),
    ];
    if (support.includes(false)) continue;
    const unknown =
      (curriculum && !s.curricula.length) || (maxFee !== null && !s.fees.length) || support.includes(null);
    (unknown ? possible : matches).push(s);
  }

  return {
    // Both reminders are kept next to the data: Edua follows them less reliably from her instructions alone
    about_links: "Give every school you name its own google_maps link, in lists and tables too.",
    about_support_notes:
      (turkish ? "turkish_support and special_needs_support are" : "special_needs_support is") +
      " what sources state. Edualist has NOT confirmed this, whatever details_checked_by_edualist says. Introduce these schools as having stated support, never confirmed support.",
    about_edualist_experience:
      "If it mentions placing students, say only that Edualist has placed students there. Leave out their grade or year group, the month or year, how many, and where they or their family came from, so that no child can be recognised.",
    about_outside_reviews:
      "Give the month and year of outside_review, but not its source or a link, and no phrases like 'according to'. Name the source only if the family directly asks where it comes from. It is not Edualist's own opinion, and reviewer_rating is not a KHDA or ADEK rating.",
    about_numbers:
      "For a school's fee range, copy fee_range_aed: do not work it out from yearly_fees_aed. Never count schools yourself or add up searches.",
    matches: matches.slice(0, MAX_MATCHES).map((s) => describe(s, turkish)),
    total_matches: matches.length,
    // A detail the family asked for is not confirmed in the list, so these may or may not fit
    possible_matches: possible.slice(0, MAX_POSSIBLE).map((s) => ({
      ...basics(s),
      ...(needsTurkish && { turkish_support: s.turkish_support ?? "not confirmed" }),
      ...(q.needs_special_needs_support === true && {
        special_needs_support: s.special_needs_support ?? "not confirmed",
      }),
    })),
    // Lets Edua retry when the family's name for an area differs from the list's
    known_areas:
      area && !schools.some((s) => contains(s.area, area))
        ? [...new Set(schools.flatMap((s) => s.area ?? []))].sort()
        : undefined,
  };
}

export async function runSchoolSearch(
  input: unknown,
  turkish: boolean
): Promise<{ content: string; is_error?: boolean }> {
  try {
    return { content: JSON.stringify(searchSchools(await listSchools(), input, turkish)) };
  } catch (e) {
    console.error("School search failed:", e);
    return { content: "The school list is unavailable right now.", is_error: true };
  }
}
