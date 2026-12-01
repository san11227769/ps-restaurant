import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { QrCodeManager } from "@/components/admin/qr-code-manager";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

export default function QrCodesPage() {
  return (
    <AdminPageBoundary>
      <QrCodesPageContent />
    </AdminPageBoundary>
  );
}

async function QrCodesPageContent() {
  const workspace = await requireAdminWorkspace();
  const now = new Date();
  const [tables, tokens, sessions, orders] = await Promise.all([
    prisma.diningTable.findMany({
      where: { restaurantId: workspace.restaurant.id, isActive: true },
      orderBy: { label: "asc" },
      select: { id: true, label: true },
    }),
    prisma.tableQrToken.findMany({
      where: { restaurantId: workspace.restaurant.id, revokedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tableId: true,
        createdAt: true,
        table: { select: { label: true } },
      },
    }),
    prisma.dinerSession.findMany({
      where: {
        restaurantId: workspace.restaurant.id,
        status: "ACTIVE",
        revokedAt: null,
        expiresAt: { gt: now },
      },
      select: { tableId: true },
    }),
    prisma.order.findMany({
      where: {
        restaurantId: workspace.restaurant.id,
        status: { in: ["PLACED", "RECEIVED", "ACCEPTED", "PREPARING", "READY", "SERVED"] },
      },
      select: { tableId: true },
    }),
  ]);
  const canManage = workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN";
  const tokensByTableId = new Map(tokens.map((token) => [token.tableId, token]));
  const activeTableIds = new Set([
    ...sessions.map((session) => session.tableId),
    ...orders.map((order) => order.tableId),
  ]);

  return (
    <AdminPage title="QR Codes" description="Each active table has one QR code. Replace or revoke it only when the table has no active diner session or order.">
      {canManage ? (
        <QrCodeManager
          tables={tables.map((table) => {
            const token = tokensByTableId.get(table.id);
            return {
              id: table.id,
              label: table.label,
              activeQr: token ? { id: token.id, createdAt: token.createdAt.toISOString() } : null,
              hasActiveOrderOrSession: activeTableIds.has(table.id),
            };
          })}
        />
      ) : <p className="admin-empty-state">QR management requires an owner or administrator role.</p>}
    </AdminPage>
  );
}
