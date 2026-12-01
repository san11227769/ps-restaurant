import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { getStaffPrincipal } from "@/lib/auth/staff-session";
import { prisma } from "@/lib/prisma";

async function getAdminRestaurantBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");

  return prisma.restaurant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      currency: true,
      timezone: true,
      isActive: true,
    },
  });
}

const getAdminWorkspaceForRequest = cache(async () => {
  const slug = process.env.STAFF_RESTAURANT_SLUG?.trim();

  if (!slug) {
    throw new Error("STAFF_RESTAURANT_SLUG must be configured for the admin portal.");
  }

  const restaurant = await getAdminRestaurantBySlug(slug);

  if (!restaurant || !restaurant.isActive) {
    return null;
  }

  const principal = await getStaffPrincipal(restaurant.id);

  if (!principal) {
    return null;
  }

  return { restaurant, principal };
});

export function getAdminWorkspace() {
  return getAdminWorkspaceForRequest();
}

export async function getConfiguredRestaurant() {
  const slug = process.env.STAFF_RESTAURANT_SLUG?.trim();

  if (!slug) {
    throw new Error("STAFF_RESTAURANT_SLUG must be configured for the admin portal.");
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      currency: true,
      timezone: true,
      isActive: true,
    },
  });

  if (!restaurant || !restaurant.isActive) {
    throw new Error(`The configured admin restaurant "${slug}" is missing or inactive.`);
  }

  return restaurant;
}

export async function requireAdminWorkspace() {
  const workspace = await getAdminWorkspace();
  if (!workspace) redirect("/staff/login");
  return workspace;
}
