"use server";

import { createHash, randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

const activeOrderStatuses = [
  "PLACED",
  "RECEIVED",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "SERVED",
] as const;

async function assertTableQrCanBeChanged(
  transaction: Prisma.TransactionClient,
  restaurantId: string,
  tableId: string,
) {
  const now = new Date();
  const [dinerSession, order] = await Promise.all([
    transaction.dinerSession.findFirst({
      where: {
        restaurantId,
        tableId,
        status: "ACTIVE",
        revokedAt: null,
        expiresAt: { gt: now },
      },
      select: { id: true },
    }),
    transaction.order.findFirst({
      where: { restaurantId, tableId, status: { in: [...activeOrderStatuses] } },
      select: { id: true },
    }),
  ]);

  if (dinerSession || order) {
    throw new Error("This table has an active diner session or order. Its QR code cannot be changed yet.");
  }
}

export async function createTableQrAction(formData: FormData) {
  const workspace = await requireAdminWorkspace();
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    throw new Error("Only restaurant owners and administrators can generate QR codes.");
  }

  const tableId = formData.get("tableId");
  if (typeof tableId !== "string" || !tableId.trim()) {
    throw new Error("Choose a table before generating its QR code.");
  }
  const replaceExisting = formData.get("replaceExisting") === "true";

  const originValue = process.env.BETTER_AUTH_URL;
  if (!originValue) throw new Error("BETTER_AUTH_URL must be configured to generate QR links.");
  const configuredUrl = new URL(originValue);
  if (
    (configuredUrl.protocol !== "http:" && configuredUrl.protocol !== "https:") ||
    configuredUrl.username ||
    configuredUrl.password ||
    (process.env.NODE_ENV === "production" && configuredUrl.protocol !== "https:")
  ) {
    throw new Error("BETTER_AUTH_URL must be a valid application origin.");
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const url = new URL("/diner", configuredUrl.origin);
  url.searchParams.set("token", token);
  const qrDataUrl = await QRCode.toDataURL(url.toString(), {
    width: 280,
    margin: 2,
    color: { dark: "#111111", light: "#ffffff" },
  });

  const table = await prisma.$transaction(
    async (transaction) => {
      const selectedTable = await transaction.diningTable.findFirst({
        where: {
          id: tableId,
          restaurantId: workspace.restaurant.id,
          isActive: true,
        },
        select: { id: true, label: true },
      });
      if (!selectedTable) throw new Error("Choose an active table.");

      const activeToken = await transaction.tableQrToken.findFirst({
        where: {
          restaurantId: workspace.restaurant.id,
          tableId: selectedTable.id,
          revokedAt: null,
        },
        select: { id: true },
      });

      if (activeToken && !replaceExisting) {
        throw new Error("This table already has an active QR code. Choose replace to create a new one.");
      }
      if (!activeToken && replaceExisting) {
        throw new Error("This table no longer has an active QR code. Generate a new one instead.");
      }

      if (activeToken) {
        await assertTableQrCanBeChanged(transaction, workspace.restaurant.id, selectedTable.id);
        await transaction.tableQrToken.update({
          where: { id: activeToken.id },
          data: { revokedAt: new Date() },
        });
      }

      await transaction.tableQrToken.create({
        data: {
          restaurantId: workspace.restaurant.id,
          tableId: selectedTable.id,
          tokenHash,
        },
      });

      return selectedTable;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  revalidatePath("/staff/qr-codes");
  return { tableLabel: table.label, url: url.toString(), qrDataUrl };
}

export async function revokeTableQrAction(formData: FormData) {
  const workspace = await requireAdminWorkspace();
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    throw new Error("Only restaurant owners and administrators can revoke QR codes.");
  }

  const id = formData.get("id");
  if (typeof id !== "string" || !id.trim()) {
    throw new Error("Choose a QR code to revoke.");
  }
  await prisma.$transaction(
    async (transaction) => {
      const token = await transaction.tableQrToken.findFirst({
        where: { id, restaurantId: workspace.restaurant.id, revokedAt: null },
        select: { id: true, tableId: true },
      });
      if (!token) throw new Error("The active QR code was not found.");

      await assertTableQrCanBeChanged(transaction, workspace.restaurant.id, token.tableId);
      await transaction.tableQrToken.update({
        where: { id: token.id },
        data: { revokedAt: new Date() },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  revalidatePath("/staff/qr-codes");
}
