// Agencies that offer Edua to their clients at /p/<slug>?agent=<agent id>.
// Server only: this file holds email addresses. Send the browser publicPartner() instead.
import "server-only";

type Agent = { name: string; email: string };

export type Partner = {
  slug: string;
  name: string;
  /** Path under /public, for example "/partners/demo.svg". */
  logo?: string;
  /** Receives summaries when the link names no agent, or an unknown one. */
  email: string;
  /** Edua messages allowed per day across all of this agency's clients. */
  dailyMessages: number;
  /** Set for a preview made for a publisher that has not signed up. Edua speaks to its readers, never claims a partnership, and summaries go to Edualist. */
  readerDemo?: boolean;
  agents: Record<string, Agent>;
};

/** What the chat page may know about an agency. */
export type PublicPartner = {
  slug: string;
  name: string;
  logo?: string;
  readerDemo?: boolean;
  agentId?: string;
};

const PARTNERS: Partner[] = [
  {
    // Made-up agency for testing and sales demos. Its summaries go to Edualist.
    slug: "demo",
    name: "Demo Homes",
    logo: "/partners/demo.svg",
    email: "ceo@edualist.com",
    dailyMessages: 100,
    agents: {
      ayse: { name: "Ayşe", email: "ceo@edualist.com" },
      omar: { name: "Omar", email: "ceo@edualist.com" },
    },
  },
  {
    // Preview for a possible partner. Its summaries go to Edualist until they sign up.
    slug: "dubai-desk",
    name: "The Dubai Desk",
    email: "ceo@edualist.com",
    dailyMessages: 100,
    readerDemo: true,
    agents: {},
  },
];

export function getPartner(slug: unknown): Partner | undefined {
  return PARTNERS.find((p) => p.slug === slug);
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
    readerDemo: partner.readerDemo,
    agentId: knownAgentId(partner, agent),
  };
}
