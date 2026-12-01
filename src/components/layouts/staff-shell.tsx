import type { ReactNode } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { StaffLogoutButton } from "@/components/auth/staff-logout-button";
import { AdminDateStamp } from "@/components/layouts/admin-date-stamp";
import { AdminNavigation } from "@/components/layouts/admin-navigation";

export function StaffShell({
  children,
  adminName,
  restaurantName,
  restaurantTimeZone,
  isRestaurantOpen,
  role,
}: {
  children: ReactNode;
  adminName: string;
  restaurantName: string;
  restaurantTimeZone: string;
  isRestaurantOpen: boolean;
  role: string;
}) {
  const initials = adminName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const formattedRole = role.toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
  const localHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: restaurantTimeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date()),
  );
  const greeting =
    localHour < 12 ? "Good morning" : localHour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="staff-shell admin-shell">
      <aside className="staff-sidebar admin-sidebar" aria-label="Admin navigation">
        <Link className="admin-wordmark" href="/" aria-label="PS Aura home">
          PS <span>AURA</span>
        </Link>
        <AdminNavigation />
        <div className="admin-profile">
          <span aria-hidden="true" className="admin-avatar">
            {initials}
          </span>
          <span className="admin-profile-copy">
            <strong>{adminName}</strong>
            <small>{formattedRole} · {restaurantName}</small>
          </span>
          <StaffLogoutButton />
        </div>
      </aside>

      <div className="staff-workspace admin-workspace">
        <header className="staff-topbar admin-topbar">
          <div className="admin-greeting">
            <h1>{greeting}, {adminName.split(/\s+/)[0]}</h1>
            <Suspense fallback={<p>TODAY</p>}>
              <AdminDateStamp timeZone={restaurantTimeZone} />
            </Suspense>
          </div>
          <div className="admin-top-actions">
            <Link aria-label="View orders and customers" className="admin-search" href="/staff/orders">
              <svg aria-hidden="true" className="admin-icon" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.3" />
                <path d="m15.5 15.5 4.2 4.2" />
              </svg>
              <span>View orders and customers</span>
            </Link>
            <span
              aria-label={`${restaurantName}: restaurant ${isRestaurantOpen ? "open" : "closed"}`}
              className={`admin-live${isRestaurantOpen ? "" : " is-closed"}`}
            >
              <span aria-hidden="true" />
              {isRestaurantOpen ? "Restaurant open" : "Restaurant closed"}
            </span>
            <Link
              className="admin-new-order"
              href="/staff/orders"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                lineHeight: 1,
              }}
            >
              View orders
            </Link>
            <div className="admin-header-logout">
              <StaffLogoutButton />
            </div>
          </div>
        </header>
        <main className="staff-main admin-content">{children}</main>
      </div>
    </div>
  );
}
