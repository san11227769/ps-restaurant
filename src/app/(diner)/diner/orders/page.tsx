import Link from "next/link";
import { redirect } from "next/navigation";
import { DinerShell } from "@/components/layouts/diner-shell";
import { getDinerSession } from "@/lib/diner/session";
import { prisma } from "@/lib/prisma";

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

export default async function DinerOrdersPage() {
  const session = await getDinerSession();
  if (!session) redirect("/diner");

  const orders = await prisma.order.findMany({
    where: {
      dinerUserId: session.userId,
      restaurantId: session.restaurantId,
    },
    orderBy: { placedAt: "desc" },
    take: 30,
    select: {
      orderNumber: true,
      status: true,
      totalMinor: true,
      placedAt: true,
      table: { select: { label: true } },
    },
  });

  return (
    <DinerShell>
      <div className="diner-content">
        <header className="diner-topline">
          <Link className="diner-brand" href="/diner/menu">PS AURA</Link>
          <span className="diner-table-badge">TABLE {session.table.label}</span>
          <Link className="diner-history-link" href="/diner/menu">Menu</Link>
        </header>
        <section className="diner-welcome">
          <p className="diner-eyebrow">YOUR TABLE · {session.table.label}</p>
          <h1>Order <em>history</em></h1>
          <p>Every order placed with your mobile number at this restaurant.</p>
        </section>
        <div className="diner-order-list">
          {orders.map((order) => (
            <Link className="diner-order-list-card" href={`/diner/orders/${encodeURIComponent(order.orderNumber)}`} key={order.orderNumber}>
              <div><span>#{order.orderNumber} · TABLE {order.table.label}</span><strong>{order.status.replaceAll("_", " ")}</strong></div>
              <div><span>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: session.restaurant.timezone }).format(order.placedAt)}</span><strong>{formatMoney(order.totalMinor, session.restaurant.currency)}</strong></div>
            </Link>
          ))}
          {!orders.length ? <p className="diner-empty">Your placed orders will appear here.</p> : null}
        </div>
      </div>
    </DinerShell>
  );
}
