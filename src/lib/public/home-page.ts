import "server-only";
import { HOME_PAGE_SLUG, defaultHomePageContent, parseHomePageContent } from "@/lib/public/home-page-content";
import { prisma } from "@/lib/prisma";

export async function getPublishedHomePageContent(restaurantId: string) {
  const homepage = await prisma.websitePage.findUnique({
    where: { restaurantId_slug: { restaurantId, slug: HOME_PAGE_SLUG } },
    select: { content: true, isPublished: true },
  });

  if (!homepage || !homepage.isPublished) return defaultHomePageContent;
  return parseHomePageContent(homepage.content);
}
