import { redirect } from "next/navigation";
import { DinerMenu } from "@/components/diner/diner-menu";
import { DinerShell } from "@/components/layouts/diner-shell";
import { getDinerSession } from "@/lib/diner/session";
import { prisma } from "@/lib/prisma";

export default async function DinerMenuPage() {
  const session = await getDinerSession();
  if (!session) redirect("/diner");

  const items = await prisma.menuItem.findMany({
    where: {
      restaurantId: session.restaurantId,
      isActive: true,
      category: { isActive: true },
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      priceMinor: true,
      imageUrl: true,
      dietaryLabels: true,
      isFeatured: true,
      isActive: true,
      isAvailable: true,
      stockQuantity: true,
      category: { select: { id: true, name: true } },
    },
  });

  return (
    <DinerShell>
      <DinerMenu
        cartKey={session.id}
        currency={session.restaurant.currency}
        customerName={session.user.displayName || session.user.name || "Guest"}
        isTableAvailable={session.table.isActive && session.table.orderingEnabled}
        items={items}
        tableLabel={session.table.label}
      />
    </DinerShell>
  );
}
