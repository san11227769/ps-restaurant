import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashTableQrToken } from "@/lib/diner/security";

export const dinerCookieName = "ps-aura-diner-session";
export const dinerSessionLifetimeMs = 8 * 60 * 60 * 1000;

export async function resolveDinerQrToken(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

  await connection();
  const now = new Date();

  return prisma.tableQrToken.findFirst({
    where: {
      tokenHash: hashTableQrToken(token),
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      table: { isActive: true },
      restaurant: { isActive: true },
    },
    select: {
      id: true,
      restaurantId: true,
      tableId: true,
      table: {
        select: {
          label: true,
          capacity: true,
          area: true,
          orderingEnabled: true,
        },
      },
      restaurant: {
        select: {
          name: true,
          currency: true,
        },
      },
    },
  });
}

export async function getDinerSession() {
  const id = (await cookies()).get(dinerCookieName)?.value;
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }

  await connection();
  const now = new Date();

  return prisma.dinerSession.findFirst({
    where: {
      id,
      status: "ACTIVE",
      revokedAt: null,
      expiresAt: { gt: now },
      user: { disabledAt: null },
      restaurant: { isActive: true },
    },
    select: {
      id: true,
      userId: true,
      restaurantId: true,
      tableId: true,
      expiresAt: true,
      user: { select: { name: true, displayName: true, phone: true } },
      table: { select: { label: true, isActive: true, orderingEnabled: true } },
      restaurant: {
        select: {
          name: true,
          currency: true,
          timezone: true,
          serviceChargeBasisPoints: true,
        },
      },
    },
  });
}
