import "server-only";
import { cache } from "react";
import { getConfiguredRestaurant } from "@/lib/admin/workspace";
import { getPublishedHomePageContent } from "@/lib/public/home-page";
import { RESERVED_PUBLIC_PAGE_SLUGS } from "@/lib/public/public-routes";
import { prisma } from "@/lib/prisma";

export type PublicNavigationItem = {
  label: string;
  href: string;
};

async function getPublicNavigationItems(restaurantId: string): Promise<PublicNavigationItem[]> {
  const [pages, publishedBlogCount] = await Promise.all([
    prisma.websitePage.findMany({
      where: {
        restaurantId,
        isPublished: true,
        slug: { notIn: [...RESERVED_PUBLIC_PAGE_SLUGS] },
      },
      orderBy: { title: "asc" },
      select: { title: true, slug: true },
    }),
    prisma.blogPost.count({ where: { restaurantId, isPublished: true } }),
  ]);

  return [
    ...(publishedBlogCount > 0 ? [{ label: "Blog", href: "/blog" }] : []),
    ...pages
      .filter(({ slug }) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
      .map(({ title, slug }) => ({ label: title, href: `/${slug}` })),
  ];
}

export const getPublicSiteData = cache(async () => {
  const restaurant = await getConfiguredRestaurant();
  const [content, navigationItems] = await Promise.all([
    getPublishedHomePageContent(restaurant.id),
    getPublicNavigationItems(restaurant.id),
  ]);

  return { restaurant, content, navigationItems };
});
