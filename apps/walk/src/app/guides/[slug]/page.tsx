import type { Metadata } from "next";
import { getGuideBySlug, TRAVEL_GUIDES } from "../../../content/guides";
import { GuidePage } from "../../../views/GuidePage";

export function generateStaticParams() {
  return TRAVEL_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    return { title: "Travel Guide Not Found — Nepal Invites Walks" };
  }
  return {
    title: `${guide.title} — Nepal Invites Walks`,
    description: guide.summary
  };
}

export default async function GuideDetailPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <GuidePage slug={slug} />;
}
