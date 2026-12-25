// Agencies that offer Edua to their clients at /p/<slug>?agent=<agent id>.
// They are edited at /admin/agencies and stored in the "agencies" table.
// Server only: partners include email addresses. Send the browser publicPartner() instead.
import "server-only";
import { cache } from "react";
import { type Agency, type AgencyKind, type Agent, isSlug } from "@/lib/agency-types";
import { getSupabase } from "@/lib/supabase";

const EDUALIST_EMAIL = "ceo@edualist.com";

export type Partner = {
  slug: string;
  name: string;
  kind: AgencyKind;
  logo?: string;
  color?: string;
  /** Receives summaries when the link names no agent, or an unknown one. */
  email: string;
  /** Edua messages allowed per day across all of this agency's clients. */
  dailyMessages: number;
  /** Set for a preview made for a company that has not signed up. Edua speaks to its clients, never claims a partnership, and summaries go to Edualist. */
  readerDemo?: boolean;
  agents: Record<string, Agent>;
};

/** What the chat page may know about an agency. */
export type PublicPartner = {
  slug: string;
  name: string;
  logo?: string;
  color?: string;
  readerDemo?: boolean;
  agentId?: string;
};

// Used only when the table can't be read, so links that were already sent out keep working.
const FALLBACK: Agency[] = [
  {
    // Made-up agency for testing and sales demos. Its summaries go to Edualist.
    slug: "demo",
    name: "Demo Homes",
    kind: "agency",
    signed: true,
    email: EDUALIST_EMAIL,
    agents: {
      ayse: { name: "Ayşe", email: EDUALIST_EMAIL },
      omar: { name: "Omar", email: EDUALIST_EMAIL },
    },
    daily_messages: 100,
    color: null,
    logo: "/partners/demo.svg",
    trial_ends: null,
    active: true,
  },
  {
    slug: "dubai-desk",
    name: "The Dubai Desk",
    kind: "publication",
    signed: false,
    email: null,
    agents: {},
    daily_messages: 100,
    color: null,
    logo: null,
    trial_ends: null,
    active: true,
  },
];

const COLUMNS = "slug, name, kind, signed, email, agents, daily_messages, color, logo, trial_ends, active";
const NO_TABLE = ["42P01", "PGRST205"];

function toPartner(agency: Agency): Partner {
  // Until a company signs up, families' details must only reach Edualist
  const signed = agency.signed && !!agency.email;
  return {
    slug: agency.slug,
    name: agency.name,
    kind: agency.kind,
    logo: agency.logo ?? undefined,
    color: agency.color ?? undefined,
    email: signed ? agency.email! : EDUALIST_EMAIL,
    dailyMessages: agency.daily_messages,
    readerDemo: !signed,
    agents: signed ? agency.agents : {},
  };
}

/** The agency with this link name, or undefined if there is none or it is paused. */
export const getPartner = cache(async (slug: unknown): Promise<Partner | undefined> => {
  if (!isSlug(slug)) return undefined;
  const { data, error } = await getSupabase()
    .from("agencies")
    .select(COLUMNS)
    .eq("slug", slug)
    .abortSignal(AbortSignal.timeout(3000))
    .maybeSingle<Agency>();
  if (error) {
    console.error("Agency lookup failed:", error.code, error.message);
    const known = FALLBACK.find((a) => a.slug === slug);
    if (known) return toPartner(known);
    if (NO_TABLE.includes(error.code)) return undefined;
    throw new Error("Agency lookup failed");
  }
  return data?.active ? toPartner(data) : undefined;
});

/** Every agency, paused ones included. For the admin pages only. */
export async function listAgencies(): Promise<Agency[]> {
  const { data, error } = await getSupabase()
    .from("agencies")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .returns<Agency[]>();
  if (error) throw new Error(`${error.code} ${error.message}`);
  return data;
}

/** The id if this agency has such an agent, otherwise undefined. */
export function knownAgentId(partner: Partner, id: unknown): string | undefined {
  return typeof id === "string" && Object.hasOwn(partner.agents, id) ? id : undefined;
}

export function publicPartner(partner: Partner, agent: unknown): PublicPartner {
  return {
    slug: partner.slug,
    name: partner.name,
    logo: partner.logo,
    color: partner.color,
    readerDemo: partner.readerDemo,
    agentId: knownAgentId(partner, agent),
  };
}
