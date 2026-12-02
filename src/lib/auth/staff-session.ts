import { headers } from "next/headers";
import { connection } from "next/server";
import { staffAuth } from "@/lib/auth/staff";
import { prisma } from "@/lib/prisma";

export async function getStaffPrincipal(restaurantId: string) {
  await connection();
  const session = await staffAuth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return null;
  }

  const user = await prisma.user.findFirst({
    where: {
      id: session.user.id,
      disabledAt: null,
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
