import { AdminPage, AdminPageBoundary } from "@/components/layouts/admin-page";
import {
  markOrderPaymentReceivedAction,
  updateOrderStatusAction,
} from "@/app/(admin)/staff/actions";
import { orderTransitions } from "@/lib/admin/order-transitions";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

export default function OrdersPage() {
  return (
    <AdminPageBoundary>
      <OrdersPageContent />
    </AdminPageBoundary>
  );
}

async function OrdersPageContent() {
  const workspace = await requireAdminWorkspace();
  const restaurant = workspace.restaurant;
  const orders = await prisma.order.findMany({
    where: { restaurantId: restaurant.id },
    orderBy: { placedAt: "desc" },
    take: 100,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      totalMinor: true,
      placedAt: true,
      table: { select: { label: true } },
      diner: { select: { displayName: true, name: true, email: true } },
      items: { select: { itemNameSnapshot: true, quantity: true } },
    },
  });

  return (
    <AdminPage title="Orders" description="Review recent orders and advance each order through its valid service stages.">
      <section className="admin-panel admin-list-panel">
        {orders.length ? (
          <div className="admin-orders-scroll">
            <table>
              <thead><tr><th>Order</th><th>Table</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Update</th></tr></thead>
              <tbody>
                {orders.map((order) => {
                  const transitions = orderTransitions[order.status];
                  const customer = order.diner.displayName || order.diner.name || order.diner.email;
                  return (
                    <tr key={order.id}>
                      <td className="admin-order-id">#{order.orderNumber}</td>
                      <td>{order.table.label}</td>
                      <td>{customer}</td>
                      <td className="admin-order-items">{order.items.map((item) => `${item.itemNameSnapshot} ×${item.quantity}`).join(", ")}</td>
                      <td className="admin-order-amount">{formatMoney(order.totalMinor, restaurant.currency)}</td>
                      <td>
                        <span className={`admin-payment is-${order.paymentStatus.toLowerCase().replaceAll("_", "-")}`}>
                          {order.paymentStatus.replaceAll("_", " ")}
                        </span>
                        {order.paymentStatus === "PENDING" ? (
                          <form action={markOrderPaymentReceivedAction} className="admin-inline-form">
                            <input name="orderId" type="hidden" value={order.id} />
                            <button
                              aria-label={`Mark payment as paid for order ${order.orderNumber}`}
                              type="submit"
                            >
                              Mark paid
                            </button>
                          </form>
                        ) : null}
                      </td>
                      <td><span className={`admin-order-status is-${order.status.toLowerCase()}`}>{order.status}</span></td>
                      <td>
                        {transitions.length ? (
                          <form action={updateOrderStatusAction} className="admin-inline-form">
                            <input name="orderId" type="hidden" value={order.id} />
                            <select aria-label={`Next status for order ${order.orderNumber}`} name="status" required defaultValue="">
                              <option disabled value="">Choose</option>
                              {transitions.map((status) => <option key={status} value={status}>{status}</option>)}
                            </select>
                            <button type="submit">Update</button>
                          </form>
                        ) : <span className="admin-muted">Final</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="admin-empty-state">No orders have been placed yet.</p>}
      </section>
    </AdminPage>
  );
}
