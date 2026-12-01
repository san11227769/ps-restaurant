import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import { DinerAccessCodeManager } from "@/components/admin/diner-access-code-manager";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

export default function CustomersPage() {
  return (
    <AdminPageBoundary>
      <CustomersPageContent />
    </AdminPageBoundary>
  );
}

async function CustomersPageContent() {
  const workspace = await requireAdminWorkspace();
  const restaurant = workspace.restaurant;
  const customers = await prisma.user.findMany({
    where: {
      disabledAt: null,
      orders: { some: { restaurantId: restaurant.id } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      displayName: true,
      email: true,
      phone: true,
      createdAt: true,
      orders: {
        where: { restaurantId: restaurant.id },
        orderBy: { placedAt: "desc" },
        take: 1,
        select: { placedAt: true },
      },
      _count: { select: { orders: { where: { restaurantId: restaurant.id } } } },
    },
  });

  return (
    <AdminPage title="Customers" description="Review restaurant customers and issue manual one-time sign-in codes.">
      <div className="admin-module-grid">
        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading"><h3>Restaurant customers</h3><span>{customers.length} shown</span></div>
          {customers.length ? (
            <div className="admin-orders-scroll">
              <table>
                <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Orders</th><th>Last order</th></tr></thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id}>
                      <td>{customer.displayName || customer.name || "Guest"}</td>
                      <td>{customer.email.endsWith("@diner.psaura.invalid") ? "—" : customer.email}</td>
                      <td>{customer.phone || "—"}</td>
                      <td>{customer._count.orders}</td>
                      <td>{customer.orders[0] ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: restaurant.timezone }).format(customer.orders[0].placedAt) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="admin-empty-state">Customer records will appear here after the first order.</p>}
        </section>
        {workspace.principal.role === "OWNER" || workspace.principal.role === "ADMIN"
          ? <DinerAccessCodeManager />
          : null}
      </div>
    </AdminPage>
  );
}
