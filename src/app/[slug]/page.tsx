import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/layouts/public-shell";
import { RichTextContent } from "@/components/layouts/rich-text-content";
import { getRichTextPlainText } from "@/lib/public/rich-text";
import { getPublicSiteData } from "@/lib/public/public-site";
import { RESERVED_PUBLIC_PAGE_SLUGS } from "@/lib/public/public-routes";
import { prisma } from "@/lib/prisma";

export const instant = false;

const getPublishedWebsitePage = cache(async (restaurantId: string, slug: string) => {
  if (RESERVED_PUBLIC_PAGE_SLUGS.has(slug)) return null;
  return prisma.websitePage.findFirst({
    where: { restaurantId, slug, isPublished: true },
    select: { title: true, content: true },
  });
});

type ContentPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ContentPageProps): Promise<Metadata> {
  const [{ slug }, { restaurant, content }] = await Promise.all([
    params,
    getPublicSiteData(),
  ]);
  const page = await getPublishedWebsitePage(restaurant.id, slug);
  if (!page) return { title: content.siteTitle };

  return {
    title: `${page.title} | ${content.siteTitle}`,
    description: getRichTextPlainText(page.content).replace(/\s+/g, " ").trim().slice(0, 160),
  };
}

export default async function PublicWebsitePage({ params }: ContentPageProps) {
  const [{ slug }, { restaurant, content, navigationItems }] = await Promise.all([
    params,
    getPublicSiteData(),
  ]);
  const page = await getPublishedWebsitePage(restaurant.id, slug);
  if (!page) notFound();

  return (
    <PublicShell content={content} navigationItems={navigationItems}>
      <main className="public-home">
        <header className="public-interior-heading">
          <p className="public-eyebrow">{content.logoText} {content.logoAccent}</p>
          <h1>{page.title}</h1>
        </header>
        <article className="public-article-copy public-page-copy">
          <RichTextContent content={page.content} />
        </article>
      </main>
    </PublicShell>
  );
}
