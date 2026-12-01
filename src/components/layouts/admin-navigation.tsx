"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const sections = [
  { label: "Dashboard", href: "/staff", icon: "dashboard" },
  { label: "Orders", href: "/staff/orders", icon: "orders" },
  { label: "Tables", href: "/staff/tables", icon: "tables" },
  { label: "QR Codes", href: "/staff/qr-codes", icon: "qr" },
  { label: "Menu", href: "/staff/menu", icon: "menu" },
  { label: "Categories", href: "/staff/categories", icon: "categories" },
  { label: "Customers", href: "/staff/customers", icon: "customers" },
  { label: "Blog", href: "/staff/blog", icon: "blog" },
  { label: "Website", href: "/staff/website", icon: "website" },
  { label: "Reports", href: "/staff/reports", icon: "reports" },
] as const;

type AdminIconName = (typeof sections)[number]["icon"];

function AdminIcon({ name }: { name: AdminIconName }) {
  let shape;

  switch (name) {
    case "dashboard":
      shape = (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
        </>
      );
      break;
    case "orders":
      shape = (
        <>
          <path d="M6 3.5h12v17l-6-3-6 3v-17Z" />
          <path d="M9 8h6M9 12h6" />
        </>
      );
      break;
    case "tables":
      shape = (
        <>
          <rect x="3" y="4.5" width="18" height="6" rx="1" />
          <path d="M5 10.5v9M19 10.5v9M12 10.5v9M3 15h18" />
        </>
      );
      break;
    case "qr":
      shape = (
        <>
          <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
          <path d="M15 14h2v2h-2zM19 14v2M14 19h2M18 18h2v2h-2z" />
        </>
      );
      break;
    case "menu":
      shape = <path d="M4 6h16M4 12h16M4 18h16" />;
      break;
    case "categories":
      shape = <path d="M3.5 6.5h7l2 2h8v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-11Z" />;
      break;
    case "customers":
      shape = (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 20v-1a5.5 5.5 0 0 1 11 0v1M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8V20" />
        </>
      );
      break;
    case "blog":
      shape = (
        <>
          <path d="M4 20h4l11.5-11.5a2.1 2.1 0 0 0-4-1.5L4 18v2Z" />
          <path d="m13.5 8.5 3 3" />
        </>
      );
      break;
    case "website":
      shape = (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 9v11M12 13h5M12 16h5" />
        </>
      );
      break;
    case "reports":
      shape = (
        <>
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </>
      );
      break;
  }

  return (
    <svg
      aria-hidden="true"
      className="admin-icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      {shape}
    </svg>
  );
}

export function AdminNavigation() {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (!isMobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMobileOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen]);

  return (
    <>
      <button
        aria-controls="admin-primary-navigation"
        aria-expanded={isMobileOpen}
        aria-label={isMobileOpen ? "Close navigation menu" : "Open navigation menu"}
        className="admin-nav-toggle"
        onClick={() => setIsMobileOpen((open) => !open)}
        type="button"
      >
        <span aria-hidden="true" className={`admin-menu-glyph${isMobileOpen ? " is-open" : ""}`}>
          <i />
          <i />
          <i />
        </span>
        <span>{isMobileOpen ? "Close" : "Menu"}</span>
      </button>
      {isMobileOpen ? (
        <button
          aria-label="Close navigation menu"
          className="admin-nav-backdrop"
          onClick={() => setIsMobileOpen(false)}
          tabIndex={-1}
          type="button"
        />
      ) : null}
      <nav
        aria-label="Restaurant management"
        className={`staff-nav admin-nav${isMobileOpen ? " is-mobile-open" : ""}`}
        id="admin-primary-navigation"
        onKeyDown={(event) => {
          if (event.key === "Escape") setIsMobileOpen(false);
        }}
      >
        {sections.map((section) => {
          const isCurrent =
            section.href === "/staff"
              ? pathname === section.href
              : pathname === section.href || pathname.startsWith(`${section.href}/`);

          return (
            <Link
              aria-current={isCurrent ? "page" : undefined}
              className={`staff-nav-item admin-nav-item${isCurrent ? " is-active" : ""}`}
              href={section.href}
              key={section.href}
              onClick={() => setIsMobileOpen(false)}
            >
              <AdminIcon name={section.icon} />
              <span>{section.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
