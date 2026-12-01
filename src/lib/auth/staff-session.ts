import { headers } from "next/headers";
import { staffAuth } from "@/lib/auth/staff";
import { prisma } from "@/lib/prisma";

export async function getStaffPrincipal(restaurantId: string) {
  const session = await staffAuth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return null;
  }

  const passwordOnlyDemo =
    process.env.NODE_ENV === "development" &&
    process.env.DEMO_ADMIN_PASSWORD_ONLY === "true";
  const demoEmail = process.env.DEMO_ADMIN_EMAIL?.trim().toLowerCase();

  if (passwordOnlyDemo && !demoEmail) {
    throw new Error(
      "DEMO_ADMIN_EMAIL must be configured when password-only demo access is enabled.",
    );
  }

  const user = await prisma.user.findFirst({
    where: {
      id: session.user.id,
      disabledAt: null,
      ...(passwordOnlyDemo
        ? { email: demoEmail }
        : { twoFactorEnabled: true }),
      memberships: {
        some: {
          restaurantId,
          isActive: true,
          restaurant: { isActive: true },
        },
      },
    },
    select: {
      id: true,
      name: true,
      displayName: true,
      email: true,
      memberships: {
        where: {
          restaurantId,
          isActive: true,
        },
        select: {
          id: true,
          restaurantId: true,
          role: true,
          permissions: true,
        },
        take: 1,
      },
    },
  });

  const membership = user?.memberships[0];

  if (!user || !membership) {
    return null;
  }

  return {
    userId: user.id,
    name: user.displayName ?? user.name ?? user.email,
    email: user.email,
    membershipId: membership.id,
    restaurantId: membership.restaurantId,
    role: membership.role,
    permissions: membership.permissions,
  };
}
