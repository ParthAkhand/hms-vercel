import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PillarPage } from "@/components/services/PillarPage";
import { PILLAR_BY_SLUG, PILLAR_PAGES } from "@/content/pillars";

type Props = { params: Promise<{ pillar: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => PILLAR_PAGES.map((p) => ({ pillar: p.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = PILLAR_BY_SLUG[(await params).pillar];
  return p ? { title: `${p.title} | Services | Human Matrix Group`, description: p.description } : {};
}

export default async function Page({ params }: Props) {
  const p = PILLAR_BY_SLUG[(await params).pillar];
  if (!p) notFound();
  return <PillarPage page={p} />;
}
