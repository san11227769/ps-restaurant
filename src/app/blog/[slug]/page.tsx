import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/layouts/public-shell";
import { RichTextContent } from "@/components/layouts/rich-text-content";
import { getPublicSiteData } from "@/lib/public/public-site";
import { getRichTextPlainText } from "@/lib/public/rich-text";
import { prisma } from "@/lib/prisma";

export const instant = false;

const getPublishedPost = cache(async (restaurantId: string, slug: string) =>
  prisma.blogPost.findFirst({
    where: { restaurantId, slug, isPublished: true },
    select: {
      title: true,
      slug: true,
      excerpt: true,
      body: true,
      imageUrl: true,
      publishedAt: true,
      updatedAt: true,
    },
  }),
);

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const [{ slug }, { restaurant, content }] = await Promise.all([
    params,
    getPublicSiteData(),
  ]);
  const post = await getPublishedPost(restaurant.id, slug);
  if (!post) return { title: `Journal | ${content.siteTitle}` };

  return {
    title: `${post.title} | ${content.siteTitle}`,
    description:
      post.excerpt || getRichTextPlainText(post.body).replace(/\s+/g, " ").trim().slice(0, 160),
  };
}

export default async function PublicBlogPostPage({ params }: BlogPostPageProps) {
  const [{ slug }, { restaurant, content, navigationItems }] = await Promise.all([
    params,
    getPublicSiteData(),
  ]);
  const post = await getPublishedPost(restaurant.id, slug);
  if (!post) notFound();

  const publishedAt = post.publishedAt ?? post.updatedAt;

  return (
    <PublicShell content={content} navigationItems={navigationItems}>
      <main className="public-home">
        <article className="public-article">
          <header className="public-interior-heading">
            <p className="public-eyebrow">
              {new Intl.DateTimeFormat("en", {
                dateStyle: "long",
                timeZone: restaurant.timezone,
              }).format(publishedAt)}
            </p>
            <h1>{post.title}</h1>
            {post.excerpt ? <p>{post.excerpt}</p> : null}
          </header>
          {post.imageUrl ? (
            <figure className="public-article-featured-image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt={post.title} src={post.imageUrl} />
            </figure>
          ) : null}
          <div className="public-article-copy">
            <RichTextContent content={post.body} />
            <Link className="public-text-link" href="/blog">
              Back to the journal <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </article>
      </main>
    </PublicShell>
  );
}
