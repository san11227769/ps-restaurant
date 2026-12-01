"use server";

import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { normalizeDinerPhone } from "@/lib/diner/phone";
import { hashDinerAccessCode } from "@/lib/diner/security";
import { prisma } from "@/lib/prisma";

export async function createDinerAccessCodeAction(formData: FormData) {
  const workspace = await requireAdminWorkspace();
  if (workspace.principal.role !== "OWNER" && workspace.principal.role !== "ADMIN") {
    throw new Error("Only restaurant owners and administrators can issue diner access codes.");
  }

  const phoneValue = formData.get("phone");
  if (typeof phoneValue !== "string") {
    return { ok: false as const, error: "Enter the customer's mobile number." };
  }
  const phone = normalizeDinerPhone(phoneValue);
  if (!phone) {
    return { ok: false as const, error: "Enter a valid phone number, including its country code if it is not an Indian number." };
  }

  const code = randomInt(100000, 1000000).toString();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

  await prisma.$transaction(
    async (transaction) => {
      await transaction.otpChallenge.updateMany({
        where: {
          destinationNormalized: phone,
          purpose: "DINER_SIGN_IN",
          restaurantId: workspace.restaurant.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      const challenge = await transaction.otpChallenge.create({
        data: {
          destinationNormalized: phone,
          purpose: "DINER_SIGN_IN",
          codeHash: hashDinerAccessCode(code),
          restaurantId: workspace.restaurant.id,
          expiresAt,
          maxAttempts: 5,
        },
        select: { id: true },
      });

      await transaction.auditEvent.create({
        data: {
          restaurantId: workspace.restaurant.id,
          actorUserId: workspace.principal.userId,
          action: "diner.access_code_created",
          targetType: "OtpChallenge",
          targetId: challenge.id,
          metadata: { expiresAt: expiresAt.toISOString() },
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  revalidatePath("/staff/customers");
  return { ok: true as const, phone, code, expiresAt: expiresAt.toISOString() };
}
