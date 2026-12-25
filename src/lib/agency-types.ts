import type { CSSProperties } from "react";

export const AGENCY_KINDS = ["agency", "relocation", "publication"] as const;
export type AgencyKind = (typeof AGENCY_KINDS)[number];

export type Agent = { name: string; email: string };

/** A row of the "agencies" table. */
export type Agency = {
  slug: string;
  name: string;
  kind: AgencyKind;
  /** False for a preview made for a company that has not signed up yet. */
  signed: boolean;
  email: string | null;
  agents: Record<string, Agent>;
  daily_messages: number;
  color: string | null;
  logo: string | null;
  trial_ends: string | null;
  active: boolean;
};

export const MAX_SLUG_CHARS = 40;
export const MAX_LOGO_CHARS = 200_000;
export const MAX_DAILY_MESSAGES = 500;
export const DEFAULT_COLOR = "#4241db";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_SLUG_CHARS && SLUG.test(value);
}

/** "Çınar & Sons" becomes "cinar-sons". */
export function slugify(text: string): string {
  return text
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, MAX_SLUG_CHARS)
    .replace(/^-|-$/g, "");
}

function contrastWithWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** Page colours for a brand colour. Light colours get dark text, so buttons and links stay readable. */
export function brandStyle(color: string | null | undefined): CSSProperties | undefined {
  if (!color) return undefined;
  const dark = contrastWithWhite(color) >= 4.5;
  return {
    "--brand": color,
    "--brand-dark": `color-mix(in srgb, ${color} 85%, black)`,
    "--brand-text": dark ? "#ffffff" : "#111827",
    "--brand-ink": dark ? color : "#111827",
  } as CSSProperties;
}
