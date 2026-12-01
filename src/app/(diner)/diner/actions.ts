"use server";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { Prisma } from "@/generated/prisma/client";
import { dinerCookieName, dinerSessionLifetimeMs } from "@/lib/diner/session";
import { normalizeDinerPhone } from "@/lib/diner/phone";
import { hashTableQrToken, verifyDinerAccessCode } from "@/lib/diner/security";
import { prisma } from "@/lib/prisma";

const activeOrderStatuses = [
  "PLACED",
  "RECEIVED",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "SERVED",
] as const;

export async function signInDinerAction(formData: FormData) {
  const tokenValue = formData.get("token");
  const phoneValue = formData.get("phone");
  const codeValue = formData.get("code");
  const nameValue = formData.get("name");

  if (
    typeof tokenValue !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(tokenValue) ||
    typeof phoneValue !== "string" ||
    typeof codeValue !== "string" ||
    !/^\d{6}$/.test(codeValue) ||
    typeof nameValue !== "string"
  ) {
    return { ok: false as const, error: "Scan a valid table QR code and enter your mobile number and six-digit code." };
  }

  const phone = normalizeDinerPhone(phoneValue);
  const name = nameValue.trim();
  if (!phone) {
    return { ok: false as const, error: "Enter the same valid mobile number the admin used to create your code." };
  }
  if (name.length > 120) {
    return { ok: false as const, error: "Your name must be 120 characters or fewer." };
  }

  const now = new Date();
  const qrTokenHash = hashTableQrToken(tokenValue);
  const result = await prisma.$transaction(
    async (transaction) => {
      const qrToken = await transaction.tableQrToken.findFirst({
        where: {
          tokenHash: qrTokenHash,
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          table: { isActive: true, orderingEnabled: true },
          restaurant: { isActive: true },
        },
        select: {
          restaurantId: true,
          tableId: true,
          table: { select: { label: true } },
        },
      });
      if (!qrToken) {
        return { error: "This table QR code is no longer active. Ask staff for help." } as const;
      }

      const challenge = await transaction.otpChallenge.findFirst({
        where: {
          destinationNormalized: phone,
          purpose: "DINER_SIGN_IN",
          restaurantId: qrToken.restaurantId,
          consumedAt: null,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: {
          id: true,
          codeHash: true,
          attemptCount: true,
          maxAttempts: true,
          expiresAt: true,
          consumedAt: true,
        },
      });
      if (
        !challenge ||
        challenge.consumedAt ||
        challenge.expiresAt <= now ||
        challenge.attemptCount >= challenge.maxAttempts
      ) {
        return { error: "No active code was found for this number. Ask the admin for a fresh code." } as const;
      }
      if (!verifyDinerAccessCode(codeValue, challenge.codeHash)) {
        await transaction.otpChallenge.updateMany({
          where: {
            id: challenge.id,
            consumedAt: null,
            expiresAt: { gt: now },
            attemptCount: { lt: challenge.maxAttempts },
          },
          data: { attemptCount: { increment: 1 } },
        });
        return { error: "That code is incorrect or expired. Check it or ask the admin for a new one." } as const;
      }

      let user = await transaction.user.findUnique({
        where: { phone },
        select: { id: true, name: true, displayName: true, disabledAt: true },
      });
      if (user?.disabledAt) {
        return { error: "This customer account is disabled. Please ask the restaurant team for help." } as const;
      }
      if (!user && !name) {
        return { error: "Enter your name to register your mobile number." } as const;
      }

      if (user) {
        const activeOrderAtAnotherTable = await transaction.order.findFirst({
          where: {
            dinerUserId: user.id,
            restaurantId: qrToken.restaurantId,
            tableId: { not: qrToken.tableId },
            status: { in: [...activeOrderStatuses] },
          },
          select: { id: true },
        });
        if (activeOrderAtAnotherTable) {
          return {
            error: "You have an active order at another table. Finish it or ask staff for help before switching tables.",
          } as const;
        }

        await transaction.dinerSession.updateMany({
          where: {
            userId: user.id,
            restaurantId: qrToken.restaurantId,
            status: "ACTIVE",
            revokedAt: null,
            expiresAt: { lte: now },
          },
          data: { status: "EXPIRED" },
        });
      }

      const activeSession = user
        ? await transaction.dinerSession.findFirst({
            where: {
              userId: user.id,
              restaurantId: qrToken.restaurantId,
              status: "ACTIVE",
              revokedAt: null,
              expiresAt: { gt: now },
            },
            select: { id: true, tableId: true },
          })
        : null;

      if (activeSession && activeSession.tableId !== qrToken.tableId) {
        await transaction.dinerSession.update({
          where: { id: activeSession.id },
          data: { status: "REVOKED", revokedAt: now },
        });
      }

      const consumed = await transaction.otpChallenge.updateMany({
        where: {
          id: challenge.id,
          consumedAt: null,
          expiresAt: { gt: now },
          attemptCount: { lt: challenge.maxAttempts },
        },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) {
        return { error: "That code has already been used. Ask the admin for a fresh code." } as const;
      }
      await transaction.otpChallenge.updateMany({
        where: {
          destinationNormalized: phone,
          purpose: "DINER_SIGN_IN",
          restaurantId: qrToken.restaurantId,
          consumedAt: null,
        },
        data: { consumedAt: now },
      });

      if (!user) {
        const emailAlias = `diner-${createHash("sha256").update(phone).digest("hex")}@diner.psaura.invalid`;
        user = await transaction.user.create({
          data: {
            name,
            displayName: name,
            email: emailAlias,
            phone,
          },
          select: { id: true, name: true, displayName: true, disabledAt: true },
        });
      }

      const expiresAt = new Date(now.getTime() + dinerSessionLifetimeMs);
      if (activeSession?.tableId === qrToken.tableId) {
        await transaction.dinerSession.update({
          where: { id: activeSession.id },
          data: { expiresAt },
        });
        return { sessionId: activeSession.id, expiresAt } as const;
      }

      const session = await transaction.dinerSession.create({
        data: {
          userId: user.id,
          restaurantId: qrToken.restaurantId,
          tableId: qrToken.tableId,
          expiresAt,
        },
        select: { id: true },
      });
      return { sessionId: session.id, expiresAt } as const;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  if ("error" in result) return { ok: false as const, error: result.error };

  const cookieStore = await cookies();
  cookieStore.set(dinerCookieName, result.sessionId, {
    expires: result.expiresAt,
    httpOnly: true,
    maxAge: Math.floor(dinerSessionLifetimeMs / 1000),
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return { ok: true as const };
}

export async function signOutDinerAction() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(dinerCookieName)?.value;
  if (sessionId && /^[0-9a-f-]{36}$/i.test(sessionId)) {
    await prisma.dinerSession.updateMany({
      where: { id: sessionId, status: "ACTIVE", revokedAt: null },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
  }
  cookieStore.delete(dinerCookieName);
}

type DinerOrderLineInput = { menuItemId: string; quantity: number };

export async function placeDinerOrderAction(input: {
  idempotencyKey: string;
  items: DinerOrderLineInput[];
  customerNote: string;
}) {
  const sessionId = (await cookies()).get(dinerCookieName)?.value;
  if (!sessionId || !/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return { ok: false as const, error: "Your table session has expired. Scan the QR code and sign in again." };
  }
  if (
    !input ||
    typeof input !== "object" ||
    !/^[0-9a-f-]{36}$/i.test(input.idempotencyKey) ||
    !Array.isArray(input.items) ||
    input.items.length < 1 ||
    input.items.length > 20 ||
    typeof input.customerNote !== "string" ||
    input.customerNote.length > 1000
  ) {
    return { ok: false as const, error: "Review your cart and try again." };
  }

  const lines: DinerOrderLineInput[] = [];
  const seenMenuItemIds = new Set<string>();
  for (const line of input.items) {
    if (
      !line ||
      typeof line !== "object" ||
      !/^[0-9a-f-]{36}$/i.test(line.menuItemId) ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 20 ||
      seenMenuItemIds.has(line.menuItemId)
    ) {
      return { ok: false as const, error: "Your cart contains an invalid item or quantity. Please review it." };
    }
    seenMenuItemIds.add(line.menuItemId);
    lines.push({ menuItemId: line.menuItemId, quantity: line.quantity });
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const orderNumber = await prisma.$transaction(
        async (transaction) => {
          const now = new Date();
          const session = await transaction.dinerSession.findFirst({
            where: {
              id: sessionId,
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
              table: { select: { isActive: true, orderingEnabled: true } },
              restaurant: { select: { currency: true, serviceChargeBasisPoints: true } },
            },
          });
          if (!session) throw new Error("Ordering is unavailable for this table session. Scan your table QR code or ask staff for help.");

          const existingOrder = await transaction.order.findFirst({
            where: {
              restaurantId: session.restaurantId,
              dinerUserId: session.userId,
              dinerSessionId: session.id,
              idempotencyKey: input.idempotencyKey,
            },
            select: { orderNumber: true },
          });
          if (existingOrder) return existingOrder.orderNumber;
          if (
            !session.table.isActive ||
            !session.table.orderingEnabled
          ) {
            throw new Error("Ordering is currently unavailable for this table. Please ask staff for help.");
          }

          const menuItems = await transaction.menuItem.findMany({
            where: {
              restaurantId: session.restaurantId,
              id: { in: lines.map((line) => line.menuItemId) },
              isActive: true,
              isAvailable: true,
              category: { isActive: true },
            },
            select: {
              id: true,
              name: true,
              priceMinor: true,
              stockQuantity: true,
            },
          });
          if (menuItems.length !== lines.length) {
            throw new Error("One or more dishes are no longer available. Update your cart and try again.");
          }

          const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));
          let subtotalMinor = 0;
          for (const line of lines) {
            const menuItem = menuItemsById.get(line.menuItemId);
            if (!menuItem) throw new Error("One or more dishes are no longer available.");
            if (menuItem.stockQuantity !== null && menuItem.stockQuantity < line.quantity) {
              throw new Error(`${menuItem.name} does not have enough portions available.`);
            }
            subtotalMinor += menuItem.priceMinor * line.quantity;
          }

          const maxAmount = 2_147_483_647;
          const serviceChargeBasisPoints = session.restaurant.serviceChargeBasisPoints;
          if (
            subtotalMinor < 1 ||
            subtotalMinor > maxAmount ||
            serviceChargeBasisPoints < 0 ||
            serviceChargeBasisPoints > 10_000
          ) {
            throw new Error("The order total or restaurant service-charge configuration is invalid.");
          }
          const serviceChargeMinor = Math.round((subtotalMinor * serviceChargeBasisPoints) / 10_000);
          const totalMinor = subtotalMinor + serviceChargeMinor;
          if (totalMinor > maxAmount) throw new Error("The order total is too large to process.");

          for (const line of lines) {
            const menuItem = menuItemsById.get(line.menuItemId);
            if (!menuItem || menuItem.stockQuantity === null) continue;
            const stockUpdate = await transaction.menuItem.updateMany({
              where: {
                id: menuItem.id,
                restaurantId: session.restaurantId,
                isActive: true,
                isAvailable: true,
                stockQuantity: { gte: line.quantity },
              },
              data: { stockQuantity: { decrement: line.quantity } },
            });
            if (stockUpdate.count !== 1) {
              throw new Error(`${menuItem.name} has just sold out. Update your cart and try again.`);
            }
          }

          const order = await transaction.order.create({
            data: {
              restaurantId: session.restaurantId,
              tableId: session.tableId,
              dinerUserId: session.userId,
              dinerSessionId: session.id,
              orderNumber: `PSA-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`,
              idempotencyKey: input.idempotencyKey,
              currency: session.restaurant.currency,
              subtotalMinor,
              discountMinor: 0,
              taxMinor: 0,
              serviceChargeMinor,
              totalMinor,
              customerNote: input.customerNote.trim() || null,
            },
            select: { id: true, orderNumber: true },
          });

          await transaction.orderItem.createMany({
            data: lines.map((line) => {
              const menuItem = menuItemsById.get(line.menuItemId);
              if (!menuItem) throw new Error("One or more dishes are no longer available.");
              return {
                restaurantId: session.restaurantId,
                orderId: order.id,
                menuItemId: menuItem.id,
                itemNameSnapshot: menuItem.name,
                quantity: line.quantity,
                unitPriceMinor: menuItem.priceMinor,
                lineTotalMinor: menuItem.priceMinor * line.quantity,
              };
            }),
          });
          await transaction.orderStatusEvent.create({
            data: {
              restaurantId: session.restaurantId,
              orderId: order.id,
              toStatus: "PLACED",
              actorType: "DINER",
            },
          });
          return order.orderNumber;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      return { ok: true as const, orderNumber };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034" && attempt < 2) {
        continue;
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const duplicateOrder = await prisma.order.findFirst({
          where: {
            idempotencyKey: input.idempotencyKey,
            dinerSessionId: sessionId,
          },
          select: { orderNumber: true },
        });
        if (duplicateOrder) return { ok: true as const, orderNumber: duplicateOrder.orderNumber };
      }
      throw error;
    }
  }

  return { ok: false as const, error: "Your order could not be placed yet. Please try again." };
}
