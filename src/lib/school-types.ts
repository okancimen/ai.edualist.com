/** Each emirate has its own inspection authority. Al Ain and Al Dhafra are in Abu Dhabi. */
export const AUTHORITIES = { Dubai: "KHDA", "Abu Dhabi": "ADEK" } as const;
export type Emirate = keyof typeof AUTHORITIES;
export const EMIRATES = Object.keys(AUTHORITIES) as Emirate[];

/** Best first. KHDA and ADEK use the same names. */
export const RATINGS = [
  "outstanding",
  "very-good",
  "good",
  "acceptable",
  "weak",
  "very-weak",
  "not-inspected-yet",
] as const;

export const CURRICULA = [
  "British",
  "American",
  "IB",
  "Canadian",
  "Indian",
  "French",
  "German",
  "UAE National",
  "SABIS",
  "Other",
] as const;

export type Fee = { grade: string; aed: number };

export type School = {
  id: number;
  khda_id: string | null;
  name: string;
  emirate: Emirate;
  area: string | null;
  rating: string | null;
  rating_year: string | null;
  curricula: string[];
  grades: string | null;
  fees: Fee[];
  fees_year: string | null;
  latitude: number | null;
  longitude: number | null;
  website: string | null;
  /**
   * Null means not confirmed. Starts with "None" if the school offers nothing,
   * or "Unverified:" if the note is too weak to count as offering support.
   */
  turkish_support: string | null;
  special_needs_support: string | null;
  /** Edualist worked with, visited or placed a student at this school. Null means nothing recorded. */
  edualist_experience: string | null;
  notes: string | null;
  checked_at: string | null;
  source: string | null;
};
