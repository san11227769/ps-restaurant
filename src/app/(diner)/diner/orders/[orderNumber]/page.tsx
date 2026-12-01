import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DinerOrderRefresh } from "@/components/diner/diner-order-refresh";
import { DinerShell } from "@/components/layouts/diner-shell";
import { getDinerSession } from "@/lib/diner/session";
import { prisma } from "@/lib/prisma";

const orderJourney = ["PLACED", "RECEIVED", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"] as const;

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

function formatTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(date);
}

export default async function DinerOrderTrackingPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const [session, { orderNumber }] = await Promise.all([getDinerSession(), params]);
  if (!session) redirect("/diner");

  const order = await prisma.order.findFirst({
    where: {
      orderNumber,
      restaurantId: session.restaurantId,
      dinerUserId: session.userId,
    },
    select: {
      orderNumber: true,
      status: true,
      paymentStatus: true,
      currency: true,
      subtotalMinor: true,
      taxMinor: true,
      serviceChargeMinor: true,
      totalMinor: true,
      customerNote: true,
      placedAt: true,
      table: { select: { label: true } },
      items: {
        orderBy: { createdAt: "asc" },
        select: { itemNameSnapshot: true, quantity: true, unitPriceMinor: true, lineTotalMinor: true },
      },
      statusEvents: {
        orderBy: { createdAt: "asc" },
        select: { toStatus: true, createdAt: true, note: true },
      },
    },
  });
  if (!order) notFound();

  const isFinal = ["COMPLETED", "REJECTED", "CANCELLED"].includes(order.status);
  const currentStep = orderJourney.findIndex((status) => status === order.status);

  return (
    <DinerShell>
      <div className="diner-content diner-tracking-page">
        <header className="diner-topline">
          <Link aria-label="Back to menu" className="diner-back-link" href="/diner/menu">←</Link>
          <h1>Order tracking</h1>
          <span className="diner-table-badge">TABLE {order.table.label}</span>
        </header>
        <DinerOrderRefresh isComplete={isFinal} />
        <section className="diner-status-card">
          <p className="diner-eyebrow">CURRENT STATUS</p>
          <h2>{order.status === "COMPLETED" ? "Completed" : order.status === "REJECTED" ? "Not accepted" : order.status === "CANCELLED" ? "Cancelled" : order.status.replaceAll("_", " ")}</h2>
          <p>
            {order.status === "COMPLETED"
              ? "Thank you for dining with us. Your final bill is below."
              : ["REJECTED", "CANCELLED"].includes(order.status)
                ? "Please contact the restaurant team for assistance."
                : "Your order is being handled by the kitchen. This page refreshes automatically."}
          </p>
          <div className="diner-status-card-footer"><span>#{order.orderNumber} · Table {order.table.label}</span><strong>{order.status}</strong></div>
        </section>
        <section className="diner-journey-card">
          <h2>Order journey</h2>
          <ol className="diner-journey">
            {orderJourney.map((status, index) => {
              const event = order.statusEvents.find((entry) => entry.toStatus === status);
              const isCurrent = status === order.status;
              const isReached = index <= currentStep;
              return (
                <li className={`${isCurrent ? "is-current" : ""}${isReached ? " is-reached" : ""}`} key={status}>
                  <span className="diner-journey-dot" aria-hidden="true">{isReached ? "✓" : ""}</span>
                  <div><strong>{status.replaceAll("_", " ")}</strong>{isCurrent ? <span>IN PROGRESS</span> : null}</div>
                  <time>{event ? formatTime(event.createdAt, session.restaurant.timezone) : "—"}</time>
                </li>
              );
            })}
          </ol>
          {order.statusEvents.some((event) => event.note) ? (
            <p className="diner-order-note">{order.statusEvents.find((event) => event.note)?.note}</p>
          ) : null}
        </section>
        <section className="diner-journey-card">
          <h2>Items in this order</h2>
          <ul className="diner-receipt-items">
            {order.items.map((item, index) => (
              <li key={`${item.itemNameSnapshot}-${index}`}>
                <span>{item.itemNameSnapshot} <small>×{item.quantity}</small></span>
                <strong>{formatMoney(item.lineTotalMinor, order.currency)}</strong>
              </li>
            ))}
          </ul>
          {order.customerNote ? <p className="diner-order-note">Note: {order.customerNote}</p> : null}
        </section>
        <div className="diner-payment-note">
          {order.paymentStatus === "PAID" ? "Payment received" : "Payment pending · Pay at the table"}
        </div>
        <section className="diner-receipt-card">
          <div className="diner-receipt-head">
            <div><span>ORDER NUMBER</span><strong>#{order.orderNumber}</strong><small>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: session.restaurant.timezone }).format(order.placedAt)}</small></div>
            <div><span>TABLE</span><strong>{order.table.label}</strong></div>
          </div>
          <div className="diner-receipt-lines">
            {order.items.map((item, index) => (
              <div key={`${item.itemNameSnapshot}-${index}`}>
                <span>{item.itemNameSnapshot} ×{item.quantity}</span>
                <strong>{formatMoney(item.lineTotalMinor, order.currency)}</strong>
              </div>
            ))}
          </div>
          <div className="diner-receipt-total"><span>Subtotal</span><strong>{formatMoney(order.subtotalMinor, order.currency)}</strong></div>
          {order.taxMinor > 0 ? <div className="diner-receipt-total"><span>Tax</span><strong>{formatMoney(order.taxMinor, order.currency)}</strong></div> : null}
          {order.serviceChargeMinor > 0 ? <div className="diner-receipt-total"><span>Service charge</span><strong>{formatMoney(order.serviceChargeMinor, order.currency)}</strong></div> : null}
          <div className="diner-receipt-grand-total"><span>{order.status === "COMPLETED" ? "FINAL BILL" : "TOTAL AMOUNT"}</span><strong>{formatMoney(order.totalMinor, order.currency)}</strong></div>
        </section>
        <div className="diner-tracking-actions">
          <Link className="diner-primary-button" href="/diner/orders">View all orders</Link>
          <Link className="diner-outline-button" href="/diner/menu">Back to menu</Link>
        </div>
        <p className="diner-footer-note">Need help? Please call a team member to your table.</p>
      </div>
    </DinerShell>
  );
}
