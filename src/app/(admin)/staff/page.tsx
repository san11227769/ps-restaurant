import Link from "next/link";
import { Prisma } from "@/generated/prisma/client";
import { AdminPageBoundary } from "@/components/layouts/admin-page";
import { requireAdminWorkspace } from "@/lib/admin/workspace";
import { prisma } from "@/lib/prisma";
import { connection } from "next/server";
const activeOrderStatuses = [
  "PLACED",
  "RECEIVED",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "SERVED",
] as const;

const statusGroups = [
  {
    label: "In progress",
    color: "#f15a24",
    statuses: new Set(["PLACED", "RECEIVED", "ACCEPTED", "PREPARING", "READY"]),
  },
  {
    label: "Completed",
    color: "#d7432c",
    statuses: new Set(["SERVED", "COMPLETED"]),
  },
  {
    label: "Cancelled",
    color: "#b79b78",
    statuses: new Set(["REJECTED", "CANCELLED"]),
  },
] as const;

const quickActions = [
  { label: "Add table", href: "/staff/tables", icon: "+" },
  { label: "Generate QR", href: "/staff/qr-codes", icon: "⌗" },
  { label: "Add food item", href: "/staff/menu", icon: "✦" },
] as const;

const revenuePeriods = ["day", "month", "year"] as const;
type RevenuePeriod = (typeof revenuePeriods)[number];

function isRevenuePeriod(value: string | string[] | undefined): value is RevenuePeriod {
  return typeof value === "string" && revenuePeriods.some((period) => period === value);
}

function getLocalDateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
    second: value("second"),
  };
}

function getUtcTimeForLocalMidnight(
  year: number,
  month: number,
  day: number,
  timeZone: string,
) {
  const targetTime = Date.UTC(year, month - 1, day);
  let timestamp = targetTime;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const localParts = getLocalDateParts(new Date(timestamp), timeZone);
    const representedTime = Date.UTC(
      localParts.year,
      localParts.month - 1,
      localParts.day,
      localParts.hour,
      localParts.minute,
      localParts.second,
    );
    const correction = targetTime - representedTime;
    timestamp += correction;
    if (!correction) break;
  }

  return new Date(timestamp);
}

function getLocalPeriodBounds(
  timeZone: string,
  period: RevenuePeriod,
  referenceDate = new Date(),
) {
  const localDate = getLocalDateParts(referenceDate, timeZone);
  const startMonth = period === "year" ? 1 : localDate.month;
  const startDay = period === "day" ? localDate.day : 1;
  const startCalendarDate = new Date(
    Date.UTC(localDate.year, startMonth - 1, startDay),
  );
  const endCalendarDate =
    period === "day"
      ? new Date(Date.UTC(localDate.year, localDate.month - 1, localDate.day + 1))
      : period === "month"
        ? new Date(Date.UTC(localDate.year, localDate.month, 1))
        : new Date(Date.UTC(localDate.year + 1, 0, 1));

  return {
    start: getUtcTimeForLocalMidnight(
      startCalendarDate.getUTCFullYear(),
      startCalendarDate.getUTCMonth() + 1,
      startCalendarDate.getUTCDate(),
      timeZone,
    ),
    end: getUtcTimeForLocalMidnight(
      endCalendarDate.getUTCFullYear(),
      endCalendarDate.getUTCMonth() + 1,
      endCalendarDate.getUTCDate(),
      timeZone,
    ),
    bucketCount:
      period === "day"
        ? 24
        : period === "month"
          ? new Date(Date.UTC(localDate.year, localDate.month, 0)).getUTCDate()
          : 12,
  };
}

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(valueMinor / 100);
}

function formatCompactMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 0,
  }).format(valueMinor / 100);
}

function formatTime(value: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

function formatHour(hour: number) {
  const suffix = hour < 12 ? "AM" : "PM";
  return `${hour % 12 || 12}${suffix}`;
}

type StaffPortalPageProps = {
  searchParams: Promise<{ period?: string | string[] }>;
};

// export default function StaffPortalPage(props: StaffPortalPageProps) {
//   return (
//     <AdminPageBoundary>
//       <StaffPortalContent {...props} />
//     </AdminPageBoundary>
//   );
// }
export default async function StaffPortalPage(props: StaffPortalPageProps) {
  await connection();

  return (
    <AdminPageBoundary>
      <StaffPortalContent {...props} />
    </AdminPageBoundary>
  );
}
async function StaffPortalContent({
  searchParams,
}: StaffPortalPageProps) {
  const workspace = await requireAdminWorkspace();
  const restaurant = workspace.restaurant;
  const { period: requestedPeriod } = await searchParams;
  const revenuePeriod = isRevenuePeriod(requestedPeriod) ? requestedPeriod : "day";
  const referenceDate = new Date();
  const todayBounds = getLocalPeriodBounds(
    restaurant.timezone,
    "day",
    referenceDate,
  );
  const revenueBounds = getLocalPeriodBounds(
    restaurant.timezone,
    revenuePeriod,
    referenceDate,
  );
  const dayStart = todayBounds.start;
  const dayEnd = todayBounds.end;
  const orderWhere = {
    restaurantId: restaurant.id,
    placedAt: { gte: dayStart, lt: dayEnd },
  };
  const revenueBucket =
    revenuePeriod === "day"
      ? Prisma.sql`EXTRACT(HOUR FROM "placedAt" AT TIME ZONE ${restaurant.timezone})::int`
      : revenuePeriod === "month"
        ? Prisma.sql`(EXTRACT(DAY FROM "placedAt" AT TIME ZONE ${restaurant.timezone})::int - 1)`
        : Prisma.sql`(EXTRACT(MONTH FROM "placedAt" AT TIME ZONE ${restaurant.timezone})::int - 1)`;

  const [
    orderCount,
    paidRevenue,
    pendingOrderCount,
    customerCount,
    activeTableCount,
    occupiedTableCount,
    recentOrders,
    tables,
    statusCounts,
    popularItemQuantities,
    revenueByBucket,
  ] = await Promise.all([
    prisma.order.count({ where: orderWhere }),
    prisma.order.aggregate({
      where: { ...orderWhere, paymentStatus: "PAID" },
      _sum: { totalMinor: true },
    }),
    prisma.order.count({
      where: {
        ...orderWhere,
        status: { in: ["PLACED", "RECEIVED"] },
      },
    }),
    prisma.user.count({
      where: { orders: { some: { restaurantId: restaurant.id } } },
    }),
    prisma.diningTable.count({
      where: { restaurantId: restaurant.id, isActive: true },
    }),
    prisma.diningTable.count({
      where: {
        restaurantId: restaurant.id,
        isActive: true,
        orders: {
          some: {
            restaurantId: restaurant.id,
            status: { in: [...activeOrderStatuses] },
          },
        },
      },
    }),
    prisma.order.findMany({
      where: orderWhere,
      orderBy: { placedAt: "desc" },
      take: 8,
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
    }),
    prisma.diningTable.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
      orderBy: { label: "asc" },
      take: 12,
      select: {
        id: true,
        label: true,
        orders: {
          where: {
            restaurantId: restaurant.id,
            status: { in: [...activeOrderStatuses] },
          },
          select: { id: true },
          take: 1,
        },
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: orderWhere,
      _count: { _all: true },
    }),
    prisma.orderItem.groupBy({
      by: ["menuItemId"],
      where: {
        restaurantId: restaurant.id,
        order: {
          placedAt: { gte: dayStart, lt: dayEnd },
          status: { notIn: ["CANCELLED", "REJECTED"] },
        },
      },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 3,
    }),
    prisma.$queryRaw<{ bucket: number; revenue: number }[]>(Prisma.sql`
      SELECT
        ${revenueBucket} AS bucket,
        COALESCE(SUM("totalMinor"), 0)::double precision AS revenue
      FROM "Order"
      WHERE "restaurantId" = ${restaurant.id}
        AND "placedAt" >= ${revenueBounds.start}
        AND "placedAt" < ${revenueBounds.end}
        AND "paymentStatus" = 'PAID'
      GROUP BY bucket
      ORDER BY bucket
    `),
  ]);

  const popularMenuItems = popularItemQuantities.length
    ? await prisma.menuItem.findMany({
        where: {
          restaurantId: restaurant.id,
          id: { in: popularItemQuantities.map((item) => item.menuItemId) },
        },
        select: { id: true, name: true },
      })
    : [];
  const menuItemNames = new Map(popularMenuItems.map((item) => [item.id, item.name]));
  const popularItems = popularItemQuantities.flatMap((item) => {
    const name = menuItemNames.get(item.menuItemId);
    return name
      ? [{ id: item.menuItemId, name, quantity: item._sum.quantity ?? 0 }]
      : [];
  });

  const completedOrderCount = statusCounts.reduce(
    (total, item) =>
      total + (item.status === "SERVED" || item.status === "COMPLETED" ? item._count._all : 0),
    0,
  );
  const statusTotals = statusGroups.map((group) => ({
    ...group,
    count: statusCounts.reduce(
      (total, item) => total + (group.statuses.has(item.status) ? item._count._all : 0),
      0,
    ),
  }));
  const statusTotal = statusTotals.reduce((total, group) => total + group.count, 0);
  let statusPercentage = 0;
  const statusGradient = statusTotal
    ? statusTotals
        .map((group) => {
          const start = statusPercentage;
          statusPercentage += (group.count / statusTotal) * 100;
          return `${group.color} ${start}% ${statusPercentage}%`;
        })
        .join(", ")
    : "#303132 0% 100%";
  const revenueByBucketMap = new Map(
    revenueByBucket.map(({ bucket, revenue }) => [bucket, revenue]),
  );
  const periodRevenue = Array.from(
    { length: revenueBounds.bucketCount },
    (_, bucket) => revenueByBucketMap.get(bucket) ?? 0,
  );
  const revenueMaximum = Math.max(...periodRevenue);
  const chartPoints = periodRevenue.map((value, bucket) => ({
    x: 50 + (bucket / (periodRevenue.length - 1)) * 650,
    y: 174 - (value / (revenueMaximum || 1)) * 140,
  }));
  const revenueLine = chartPoints
    .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(" ");
  const revenueArea = `M ${chartPoints[0].x},174 L ${revenueLine} L ${chartPoints[chartPoints.length - 1].x},174 Z`;
  const revenueLabels =
    revenuePeriod === "day"
      ? [0, 4, 8, 12, 16, 20, 23].map((bucket) => ({
          bucket,
          label: formatHour(bucket),
        }))
      : revenuePeriod === "month"
        ? [0, 4, 9, 14, 19, 24, revenueBounds.bucketCount - 1]
            .filter((bucket) => bucket < revenueBounds.bucketCount)
            .map((bucket) => ({ bucket, label: String(bucket + 1) }))
        : [0, 2, 4, 6, 8, 10, 11].map((bucket) => ({
            bucket,
            label: new Intl.DateTimeFormat("en", {
              month: "short",
              timeZone: "UTC",
            }).format(new Date(Date.UTC(2020, bucket, 1))),
          }));
  const revenueDescription =
    revenuePeriod === "day"
      ? "Paid revenue throughout today"
      : revenuePeriod === "month"
        ? "Paid revenue by day this month"
        : "Paid revenue by month this year";
  const revenueEmptyMessage =
    revenuePeriod === "day"
      ? "No paid orders yet today"
      : revenuePeriod === "month"
        ? "No paid orders yet this month"
        : "No paid orders yet this year";
  const stats = [
    {
      label: "Today's revenue",
      value: formatMoney(paidRevenue._sum.totalMinor ?? 0, restaurant.currency),
      icon: "₹",
      note: "Paid orders",
      noteStyle: "is-positive",
    },
    {
      label: "Today's orders",
      value: String(orderCount),
      icon: "▤",
      note: "All channels",
      noteStyle: "is-positive",
    },
    {
      label: "Pending orders",
      value: String(pendingOrderCount),
      icon: "↻",
      note: pendingOrderCount ? "Action required" : "All caught up",
      noteStyle: pendingOrderCount ? "is-attention" : "is-neutral",
    },
    {
      label: "Total customers",
      value: String(customerCount),
      icon: "♙",
      note: "All time",
      noteStyle: "is-neutral",
    },
  ];

  return (
    <div className="admin-dashboard">
      <section aria-label="Today's key metrics" className="admin-stat-grid">
        {stats.map((stat) => (
          <article className="admin-stat-card" key={stat.label}>
            <div className="admin-stat-top">
              <span aria-hidden="true" className="admin-stat-icon">{stat.icon}</span>
              <span className={`admin-change ${stat.noteStyle}`}>{stat.note}</span>
            </div>
            <p>{stat.label}</p>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </section>

      <section aria-label="Table activity" className="admin-activity-strip">
        <div><span>Active tables</span><strong>{activeTableCount}</strong></div>
        <div><span className="admin-dot is-red" /><span>Occupied</span><strong>{occupiedTableCount}</strong></div>
        <div><span className="admin-dot is-green" /><span>Available</span><strong>{Math.max(0, activeTableCount - occupiedTableCount)}</strong></div>
        <div><span>Today&apos;s completed</span><strong className="admin-completed">{completedOrderCount}</strong></div>
      </section>

      <div className="admin-primary-grid">
        <section aria-labelledby="revenue-title" className="admin-panel admin-revenue-panel">
          <div className="admin-panel-heading">
            <div>
              <h2 id="revenue-title">Revenue analytics</h2>
              <p>{revenueDescription}</p>
            </div>
            <div aria-label="Chart period" className="admin-period-tabs">
              {revenuePeriods.map((period) => (
                <Link
                  aria-current={revenuePeriod === period ? "page" : undefined}
                  href={`/staff?period=${period}`}
                  key={period}
                >
                  {period}
                </Link>
              ))}
            </div>
          </div>
          <svg
            aria-labelledby="revenue-chart-title revenue-chart-description"
            className="revenue-chart"
            preserveAspectRatio="none"
            role="img"
            viewBox="0 0 720 205"
          >
            <title id="revenue-chart-title">{revenueDescription}</title>
            <desc id="revenue-chart-description">
              Revenue is grouped in the restaurant&apos;s local time zone.
            </desc>
            {[30, 75, 120, 165].map((y, index) => (
              <g key={y}>
                <line x1="44" x2="710" y1={y} y2={y} />
                <text x="0" y={y + 3}>{formatCompactMoney(revenueMaximum * (3 - index) / 3, restaurant.currency)}</text>
              </g>
            ))}
            {revenueLabels.map(({ bucket, label }) => (
              <text className="revenue-chart-hour" key={bucket} x={chartPoints[bucket].x} y="198">
                {label}
              </text>
            ))}
            {revenueMaximum ? (
              <>
                <path className="revenue-chart-area" d={revenueArea} />
                <polyline className="revenue-chart-line" points={revenueLine} />
              </>
            ) : (
              <text className="revenue-chart-empty" textAnchor="middle" x="380" y="106">
                {revenueEmptyMessage}
              </text>
            )}
          </svg>
        </section>

        <section aria-labelledby="floor-title" className="admin-panel admin-floor-panel">
          <div className="admin-panel-heading">
            <h2 id="floor-title">Floor plan</h2>
            <span>{tables[0]?.label ? "Dining room" : "No tables yet"}</span>
          </div>
          {tables.length ? (
            <div aria-label="Table availability" className="admin-floor-grid">
              {tables.map((table) => {
                const isOccupied = table.orders.length > 0;
                return (
                  <div
                    className={`admin-table-tile${isOccupied ? " is-occupied" : ""}`}
                    key={table.id}
                  >
                    <small>{table.label}</small>
                    <strong>{isOccupied ? "Occupied" : "Available"}</strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="admin-empty-state">
              Add your first table to see the floor plan. <Link href="/staff/tables">Manage tables</Link>
            </p>
          )}
          <div aria-label="Table status totals" className="admin-floor-legend">
            <span><i className="is-green" />Available<b>{Math.max(0, activeTableCount - occupiedTableCount)}</b></span>
            <span><i className="is-red" />Occupied<b>{occupiedTableCount}</b></span>
          </div>
        </section>
      </div>

      <div className="admin-secondary-grid">
        <section aria-labelledby="status-title" className="admin-panel admin-channel-panel">
          <div className="admin-panel-heading">
            <h2 id="status-title">Orders by status</h2>
          </div>
          <div
            aria-label={`${statusTotal} orders today`}
            className="admin-donut"
            role="img"
            style={{ background: `conic-gradient(${statusGradient})` }}
          >
            <div>
              <strong>{statusTotal}</strong>
              <span>Orders</span>
            </div>
          </div>
          <div className="admin-channel-legend">
            {statusTotals.map((group) => (
              <span key={group.label}>
                <i className={group.color === "#f15a24" ? "is-orange" : group.color === "#d7432c" ? "is-red" : "is-tan"} />
                {group.label}<b>{group.count}</b>
              </span>
            ))}
          </div>
        </section>

        <section aria-labelledby="popular-title" className="admin-panel admin-popular-panel">
          <div className="admin-panel-heading">
            <h2 id="popular-title">Popular food items</h2>
          </div>
          {popularItems.length ? (
            <div className="admin-popular-list">
              {popularItems.map((item, index) => (
                <article className="admin-popular-item" key={item.id}>
                  <span aria-hidden="true" className={`admin-food-thumb is-food-${index + 1}`}>
                    {item.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="admin-popular-info">
                    <div><strong>{item.name}</strong><span>{item.quantity} sold</span></div>
                    <div aria-label={`${item.quantity} items sold`} className="admin-progress">
                      <i style={{ width: `${Math.max(8, (item.quantity / popularItems[0].quantity) * 100)}%` }} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="admin-empty-state">
              Item sales will appear here once orders include menu items. <Link href="/staff/menu">Manage menu</Link>
            </p>
          )}
        </section>

        <section aria-labelledby="quick-actions-title" className="admin-panel admin-quick-panel">
          <div className="admin-panel-heading">
            <h2 id="quick-actions-title">Quick actions</h2>
          </div>
          <div className="admin-quick-actions">
            {quickActions.map((action) => (
              <Link href={action.href} key={action.href}>
                <span aria-hidden="true">{action.icon}</span>{action.label}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section aria-labelledby="recent-orders-title" className="admin-panel admin-orders-panel">
        <div className="admin-orders-heading">
          <div>
            <h2 id="recent-orders-title">Recent orders</h2>
            <p>Today · {restaurant.timezone}</p>
          </div>
          <Link className="admin-section-link" href="/staff/orders">View all orders</Link>
        </div>
        {recentOrders.length ? (
          <>
            <div className="admin-orders-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th><th>Table</th><th>Customer</th><th>Items</th>
                    <th>Amount</th><th>Payment</th><th>Status</th><th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => {
                    const customer =
                      order.diner.displayName || order.diner.name || order.diner.email;
                    const items = order.items
                      .map((item) => `${item.itemNameSnapshot} ×${item.quantity}`)
                      .join(", ");

                    return (
                      <tr key={order.id}>
                        <td className="admin-order-id">#{order.orderNumber}</td>
                        <td>{order.table.label}</td>
                        <td>{customer}</td>
                        <td className="admin-order-items">{items || "—"}</td>
                        <td className="admin-order-amount">
                          {formatMoney(order.totalMinor, restaurant.currency)}
                        </td>
                        <td><span className={`admin-payment is-${order.paymentStatus.toLowerCase().replaceAll("_", "-")}`}>{order.paymentStatus.replaceAll("_", " ")}</span></td>
                        <td><span className={`admin-order-status is-${order.status.toLowerCase().replaceAll("_", "-")}`}>{order.status.replaceAll("_", " ")}</span></td>
                        <td className="admin-order-time">{formatTime(order.placedAt, restaurant.timezone)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="admin-orders-mobile">
              {recentOrders.map((order) => {
                const customer =
                  order.diner.displayName || order.diner.name || order.diner.email;
                const items = order.items
                  .map((item) => `${item.itemNameSnapshot} ×${item.quantity}`)
                  .join(", ");

                return (
                  <article className="admin-order-card" key={order.id}>
                    <div className="admin-order-card-heading">
                      <strong>#{order.orderNumber}</strong>
                      <span className={`admin-order-status is-${order.status.toLowerCase().replaceAll("_", "-")}`}>{order.status.replaceAll("_", " ")}</span>
                    </div>
                    <p>{order.table.label} · {formatTime(order.placedAt, restaurant.timezone)}</p>
                    <p>{customer}</p>
                    <p className="admin-order-card-items">{items || "No item details"}</p>
                    <div className="admin-order-card-footer">
                      <span>{order.paymentStatus.replaceAll("_", " ")}</span>
                      <strong>{formatMoney(order.totalMinor, restaurant.currency)}</strong>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <p className="admin-empty-state">
            No orders have been placed today. <Link href="/staff/orders">Go to orders</Link>
          </p>
        )}
      </section>
    </div>
  );
}
