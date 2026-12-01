"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useDinerCart } from "@/components/diner/use-diner-cart";
import { DinerSignOutButton } from "@/components/diner/diner-sign-out-button";

export type DinerMenuItem = {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  imageUrl: string | null;
  dietaryLabels: string[];
  isFeatured: boolean;
  isActive: boolean;
  isAvailable: boolean;
  stockQuantity: number | null;
  category: { id: string; name: string };
};

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

export function DinerMenu({
  items,
  cartKey,
  currency,
  tableLabel,
  customerName,
  isTableAvailable,
}: {
  items: DinerMenuItem[];
  cartKey: string;
  currency: string;
  tableLabel: string;
  customerName: string;
  isTableAvailable: boolean;
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [dietFilter, setDietFilter] = useState("all");
  const storageKey = `ps-aura-cart:${cartKey}`;
  const [cart, updateCart] = useDinerCart(storageKey);
  const categories = useMemo(
    () => [...new Map(items.map((item) => [item.category.id, item.category])).values()],
    [items],
  );

  const visibleItems = items.filter((item) => {
    const matchesText = `${item.name} ${item.description ?? ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = categoryId === "all" || item.category.id === categoryId;
    const labels = item.dietaryLabels.map((label) => label.toLowerCase());
    const isVegetarian = labels.includes("vegetarian") || labels.includes("vegan") || labels.includes("veg");
    const matchesDiet = dietFilter === "all" || (dietFilter === "veg" ? isVegetarian : !isVegetarian);
    return matchesText && matchesCategory && matchesDiet;
  });
  const cartCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const cartTotal = items.reduce((total, item) => total + item.priceMinor * (cart[item.id] ?? 0), 0);

  function updateQuantity(itemId: string, difference: number) {
    updateCart((current) => {
      const next = { ...current };
      const quantity = (next[itemId] ?? 0) + difference;
      if (quantity <= 0) delete next[itemId];
      else {
        const menuItem = items.find((item) => item.id === itemId);
        const maximum = menuItem?.stockQuantity ?? 20;
        if (quantity <= Math.min(maximum, 20)) next[itemId] = quantity;
      }
      return next;
    });
  }

  return (
    <div className="diner-content">
      <header className="diner-topline">
        <Link className="diner-brand" href="/diner/menu">PS AURA</Link>
        <span className="diner-table-badge">TABLE {tableLabel}</span>
        <Link aria-label="View order history" className="diner-history-link" href="/diner/orders">Orders</Link>
        <DinerSignOutButton />
      </header>
      <section className="diner-welcome">
        <p className="diner-eyebrow">YOUR TABLE · {tableLabel}</p>
        <h1>Good to see you, <em>{customerName.split(" ")[0] || "guest"}</em></h1>
        <p>What would you like to fire up today?</p>
      </section>
      {!isTableAvailable ? (
        <div className="diner-alert" role="status">Ordering is unavailable for this table. You can browse the menu or ask a team member for assistance.</div>
      ) : null}
      <label className="diner-search">
        <span aria-hidden="true">⌕</span>
        <input onChange={(event) => setQuery(event.target.value)} placeholder="Search dishes and drinks" value={query} />
      </label>
      <div aria-label="Dietary filters" className="diner-filters">
        {[
          ["all", "All"],
          ["veg", "Veg"],
          ["non-veg", "Non-veg"],
        ].map(([value, label]) => (
          <button
            aria-pressed={dietFilter === value}
            className={dietFilter === value ? "is-selected" : ""}
            key={value}
            onClick={() => setDietFilter(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      <nav aria-label="Menu categories" className="diner-categories">
        <button className={categoryId === "all" ? "is-selected" : ""} onClick={() => setCategoryId("all")} type="button">All menu</button>
        {categories.map((category) => (
          <button
            className={categoryId === category.id ? "is-selected" : ""}
            key={category.id}
            onClick={() => setCategoryId(category.id)}
            type="button"
          >
            {category.name}
          </button>
        ))}
      </nav>
      {visibleItems.length ? (
        <section aria-label="Menu items" className="diner-menu-grid">
          {visibleItems.map((item) => {
            const available = item.isActive && item.isAvailable && (item.stockQuantity === null || item.stockQuantity > 0);
            return (
              <article className={`diner-menu-card${!available ? " is-unavailable" : ""}`} key={item.id}>
                <div className="diner-menu-image">
                  {item.imageUrl ? (
                    <Image alt={item.name} fill sizes="(max-width: 720px) 90vw, 360px" src={item.imageUrl} unoptimized />
                  ) : <span>PS AURA</span>}
                  {item.isFeatured ? <span className="diner-featured-tag">CHEF&apos;S SPECIAL</span> : null}
                </div>
                <div className="diner-menu-info">
                  <p className="diner-menu-meta">
                    {item.dietaryLabels.some((label) => ["vegetarian", "vegan", "veg"].includes(label.toLowerCase())) ? "VEG" : "NON-VEG"}
                    {" · "}{available ? "AVAILABLE" : "SOLD OUT"}
                  </p>
                  <h2>{item.name}</h2>
                  {item.description ? <p className="diner-menu-description">{item.description}</p> : null}
                  {item.stockQuantity !== null && item.stockQuantity > 0 && item.stockQuantity <= 5
                    ? <p className="diner-stock-note">Only {item.stockQuantity} left</p>
                    : null}
                  <div className="diner-menu-buy">
                    <strong>{formatMoney(item.priceMinor, currency)}</strong>
                    {available && isTableAvailable ? (
                      <div className="diner-quantity-control">
                        {cart[item.id] ? (
                          <>
                            <button aria-label={`Remove one ${item.name}`} onClick={() => updateQuantity(item.id, -1)} type="button">−</button>
                            <span>{cart[item.id]}</span>
                          </>
                        ) : null}
                        <button aria-label={`Add ${item.name}`} onClick={() => updateQuantity(item.id, 1)} type="button">+</button>
                      </div>
                    ) : <span className="diner-unavailable-label">{isTableAvailable ? "UNAVAILABLE" : "ORDERING OFF"}</span>}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : <p className="diner-empty">No dishes match your search.</p>}
      {cartCount ? (
        <div className="diner-cart-dock">
          <div><span>{cartCount} {cartCount === 1 ? "ITEM" : "ITEMS"} IN YOUR CART</span><strong>{formatMoney(cartTotal, currency)}</strong></div>
          <Link className="diner-primary-button" href="/diner/cart">View cart <span aria-hidden="true">→</span></Link>
        </div>
      ) : null}
    </div>
  );
}
