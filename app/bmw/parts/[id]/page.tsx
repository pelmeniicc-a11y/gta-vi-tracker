import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSeedPart, seedParts, vehicleProfile } from "@/lib/bmw/seed";
import { BmwWorkspace } from "../../BmwWorkspace";

export function generateStaticParams() { return seedParts.map((part) => ({ id: part.id })); }

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const part = getSeedPart((await params).id);
  if (!part) return { title: "BMW component · Pelmeniicc Wiki", openGraph: { images: [] }, twitter: { images: [] } };
  const description = `${part.system} · ${part.compatibility}. ${part.description}`;
  return { title: `${part.name} · BMW E91`, description, openGraph: { title: `${part.name} · BMW E91`, description, images: [] }, twitter: { title: `${part.name} · BMW E91`, description, images: [] } };
}

export default async function PartPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!getSeedPart(id)) notFound();
  return <BmwWorkspace initialParts={seedParts} vehicle={vehicleProfile} initialPartId={id} initialTab="parts" />;
}

