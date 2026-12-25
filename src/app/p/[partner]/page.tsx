import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatPage } from "@/components/ChatPage";
import { getPartner, publicPartner } from "@/lib/partners";

type Props = {
  params: Promise<{ partner: string }>;
  searchParams: Promise<{ agent?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const partner = await getPartner((await params).partner);
  return {
    title: partner && `Edua by ${partner.name}`,
    robots: { index: false, follow: false },
  };
}

export default async function PartnerPage({ params, searchParams }: Props) {
  const partner = await getPartner((await params).partner);
  if (!partner) notFound();
  return <ChatPage partner={publicPartner(partner, (await searchParams).agent)} />;
}
