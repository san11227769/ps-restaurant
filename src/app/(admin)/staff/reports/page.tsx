import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

export default function ReportsPage() {
  return (
    <AdminPageBoundary>
      <ReportsPageContent />
    </AdminPageBoundary>
  );
}

async function ReportsPageContent() {
  const workspace = await requireAdminWorkspace();
  const restaurant = workspace.restaurant;
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const where = { restaurantId: restaurant.id, placedAt: { gte: since } };

  const [paidRevenue, paidOrderCount, orderCount, statusGroups, topItems] = await Promise.all([
    prisma.order.aggregate({
      where: { ...where, paymentStatus: "PAID" },
      _sum: { totalMinor: true },
    }),
    prisma.order.count({
      where: { ...where, paymentStatus: "PAID" },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({
      by: ["status"],
      where,
      _count: { id: true },
      orderBy: { status: "asc" },
    }),
    prisma.orderItem.groupBy({
      by: ["itemNameSnapshot"],
      where: { order: where },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 8,
    }),
  ]);

  return (
    <AdminPage title="Reports" description="Operational summary for the last 30 days. Revenue includes paid orders only.">
      <section aria-label="Thirty day summary" className="admin-stat-grid">
        <article className="admin-stat-card"><p>Paid revenue</p><strong>{formatMoney(paidRevenue._sum.totalMinor ?? 0, restaurant.currency)}</strong></article>
        <article className="admin-stat-card"><p>Total orders</p><strong>{orderCount}</strong></article>
        <article className="admin-stat-card"><p>Average paid order</p><strong>{formatMoney(paidOrderCount ? Math.round((paidRevenue._sum.totalMinor ?? 0) / paidOrderCount) : 0, restaurant.currency)}</strong></article>
        <article className="admin-stat-card"><p>Period</p><strong>30 days</strong></article>
      </section>
      <div className="admin-module-grid admin-report-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Orders by status</h3></div>
          <div className="admin-record-list">
            {statusGroups.map((group) => <article className="admin-record" key={group.status}><strong>{group.status.replaceAll("_", " ")}</strong><span>{group._count.id}</span></article>)}
            {!statusGroups.length ? <p className="admin-empty-state">No orders were placed in this period.</p> : null}
          </div>
        </section>
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Popular items</h3></div>
          <div className="admin-record-list">
            {topItems.map((item) => <article className="admin-record" key={item.itemNameSnapshot}><strong>{item.itemNameSnapshot}</strong><span>{item._sum.quantity ?? 0} sold</span></article>)}
            {!topItems.length ? <p className="admin-empty-state">Item sales will appear after the first order.</p> : null}
          </div>
        </section>
      </div>
    </AdminPage>
  );
}
