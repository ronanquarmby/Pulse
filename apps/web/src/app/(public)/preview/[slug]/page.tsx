import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicPage } from "@/components/public-page";
import { previews, type PreviewSlug } from "@/content/public-pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(previews).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isPreview(slug)) return {};
  return { title: previews[slug].title, description: previews[slug].lede };
}

export default async function PreviewRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isPreview(slug)) notFound();
  const preview = previews[slug];

  return (
    <PublicPage eyebrow="Product preview" lede={preview.lede} title={preview.title}>
      <ul className="pub-points">
        {preview.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </PublicPage>
  );
}

function isPreview(slug: string): slug is PreviewSlug {
  return Object.prototype.hasOwnProperty.call(previews, slug);
}
