import type { Metadata } from "next";
import Link from "next/link";
import { getPublicSiteData } from "@/lib/public/public-site";
import { PublicShell } from "@/components/layouts/public-shell";
import { getRichTextPlainText } from "@/lib/public/rich-text";
import { prisma } from "@/lib/prisma";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublicSiteData();
  return {
    title: `Journal | ${content.siteTitle}`,
    description: "Stories and notes from the PS Aura kitchen.",
  };
}

export default async function PublicBlogPage() {
  const { restaurant, content, navigationItems } = await getPublicSiteData();
  const posts = await prisma.blogPost.findMany({
    where: { restaurantId: restaurant.id, isPublished: true },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 100,
    select: {
      title: true,
      slug: true,
      excerpt: true,
      body: true,
      imageUrl: true,
      publishedAt: true,
      updatedAt: true,
    },
  });

  return (
    <PublicShell content={content} navigationItems={navigationItems}>
      <main className="public-home">
        <header className="public-interior-heading">
          <p className="public-eyebrow">FROM THE PS AURA KITCHEN</p>
          <h1>The Journal</h1>
          <p>Stories, ideas, and notes from around the fire.</p>
        </header>
        {posts.length ? (
          <section aria-label="Published stories" className="public-blog-list">
            {posts.map((post) => {
              const date = post.publishedAt ?? post.updatedAt;
              const excerpt =
                post.excerpt ||
                `${getRichTextPlainText(post.body).replace(/\s+/g, " ").trim().slice(0, 220)}…`;
              return (
                <article className="public-blog-card" key={post.slug}>
                  {post.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt="" className="public-blog-card-image" src={post.imageUrl} />
                  ) : null}
                  <p className="public-eyebrow">
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "long",
                      timeZone: restaurant.timezone,
                    }).format(date)}
                  </p>
                  <h2><Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}</Link></h2>
                  <p>{excerpt}</p>
                  <Link className="public-text-link" href={`/blog/${encodeURIComponent(post.slug)}`}>
                    Read story <span aria-hidden="true">↗</span>
                  </Link>
                </article>
              );
            })}
          </section>
        ) : (
          <p className="public-blog-empty">No stories have been published yet. Please check back soon.</p>
        )}
      </main>
    </PublicShell>
  );
}
