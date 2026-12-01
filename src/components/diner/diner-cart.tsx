"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { placeDinerOrderAction } from "@/app/(diner)/diner/actions";
import { useDinerCart } from "@/components/diner/use-diner-cart";
import type { DinerMenuItem } from "@/components/diner/diner-menu";

function formatMoney(valueMinor: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(valueMinor / 100);
}

export function DinerCart({
  items,
  cartKey,
  currency,
  tableLabel,
  customerName,
  serviceChargeBasisPoints,
  isTableAvailable,
}: {
  items: DinerMenuItem[];
  cartKey: string;
  currency: string;
  tableLabel: string;
  customerName: string;
  serviceChargeBasisPoints: number;
  isTableAvailable: boolean;
}) {
  const router = useRouter();
  const storageKey = `ps-aura-cart:${cartKey}`;
  const idempotencyStorageKey = `${storageKey}:idempotency`;
  const itemsById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const [cart, updateCart] = useDinerCart(storageKey);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lines = Object.entries(cart)
    .map(([menuItemId, quantity]) => ({ menuItem: itemsById.get(menuItemId), menuItemId, quantity }))
    .filter((line) => line.quantity > 0);
  const subtotalMinor = lines.reduce(
    (total, line) => total + (line.menuItem?.priceMinor ?? 0) * line.quantity,
    0,
  );
  const serviceChargeMinor = Math.round((subtotalMinor * serviceChargeBasisPoints) / 10_000);
  const totalMinor = subtotalMinor + serviceChargeMinor;
  const hasUnavailableItem = lines.some(
    ({ menuItem, quantity }) =>
      !menuItem ||
      !menuItem.isActive ||
      !menuItem.isAvailable ||
      (menuItem.stockQuantity !== null && menuItem.stockQuantity < quantity),
  );

  function updateQuantity(itemId: string, difference: number) {
    updateCart((current) => {
      const next = { ...current };
      const quantity = (next[itemId] ?? 0) + difference;
      if (quantity <= 0) delete next[itemId];
      else {
        const menuItem = itemsById.get(itemId);
        const maximum = menuItem?.stockQuantity ?? 20;
        if (quantity <= Math.min(maximum, 20)) next[itemId] = quantity;
      }
      return next;
    });
    setError("");
  }

  async function placeOrder() {
    if (!isTableAvailable) {
      setError("Ordering is unavailable for this table.");
      return;
    }
    if (!lines.length || hasUnavailableItem) {
      setError("Remove unavailable dishes and add at least one available item before placing your order.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      let idempotencyKey = window.localStorage.getItem(idempotencyStorageKey);
      if (!idempotencyKey || !/^[0-9a-f-]{36}$/i.test(idempotencyKey)) {
        idempotencyKey = window.crypto.randomUUID();
        window.localStorage.setItem(idempotencyStorageKey, idempotencyKey);
      }

      const result = await placeDinerOrderAction({
        idempotencyKey,
        items: lines.map(({ menuItemId, quantity }) => ({ menuItemId, quantity })),
        customerNote: note,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }

      window.localStorage.removeItem(storageKey);
      window.localStorage.removeItem(idempotencyStorageKey);
      router.push(`/diner/orders/${encodeURIComponent(result.orderNumber)}`);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The order could not be placed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="diner-content diner-cart-page">
      <header className="diner-topline">
        <Link aria-label="Back to menu" className="diner-back-link" href="/diner/menu">←</Link>
        <h1>Your order</h1>
        <span className="diner-table-badge">TABLE {tableLabel}</span>
      </header>
      <div className="diner-customer-strip">
        <span className="diner-avatar">{customerName.slice(0, 1).toUpperCase()}</span>
        <div><strong>{customerName}</strong><span>Table {tableLabel} · Signed in</span></div>
      </div>
      <section className="diner-cart-section">
        <h2>Selected dishes ({lines.reduce((total, line) => total + line.quantity, 0)})</h2>
          {!lines.length ? (
          <div className="diner-empty-cart">
            <p>Your cart is empty.</p>
            <Link className="diner-outline-button" href="/diner/menu">Browse the menu</Link>
          </div>
        ) : null}
        <div className="diner-cart-lines">
          {lines.map(({ menuItem, menuItemId, quantity }) => (
            <article className="diner-cart-line" key={menuItemId}>
              <div className="diner-cart-thumb">
                {menuItem?.imageUrl ? <Image alt="" fill sizes="80px" src={menuItem.imageUrl} unoptimized /> : <span>PS</span>}
              </div>
              <div className="diner-cart-line-info">
                <strong>{menuItem?.name ?? "Dish no longer on the menu"}</strong>
                {menuItem ? <span>{formatMoney(menuItem.priceMinor, currency)} each</span> : null}
                {menuItem && (!menuItem.isActive || !menuItem.isAvailable || (menuItem.stockQuantity !== null && menuItem.stockQuantity < quantity))
                  ? <span className="diner-form-error">Currently unavailable</span>
                  : null}
                <strong className="diner-cart-line-total">
                  {formatMoney((menuItem?.priceMinor ?? 0) * quantity, currency)}
                </strong>
              </div>
              <div className="diner-quantity-control">
                <button aria-label={`Remove one ${menuItem?.name ?? "item"}`} onClick={() => updateQuantity(menuItemId, -1)} type="button">−</button>
                <span>{quantity}</span>
                <button aria-label={`Add one ${menuItem?.name ?? "item"}`} onClick={() => updateQuantity(menuItemId, 1)} type="button">+</button>
              </div>
            </article>
          ))}
        </div>
      </section>
      {lines.length ? (
        <>
          <label className="diner-note-field">
            Special instructions
            <textarea maxLength={1000} onChange={(event) => setNote(event.target.value)} placeholder="Allergies, spice level, cooking preferences..." rows={3} value={note} />
            <span>Kitchen requests depend on availability.</span>
          </label>
          <section aria-label="Order total" className="diner-total-card">
            <div><span>Subtotal</span><strong>{formatMoney(subtotalMinor, currency)}</strong></div>
            {serviceChargeMinor > 0 ? <div><span>Service charge</span><strong>{formatMoney(serviceChargeMinor, currency)}</strong></div> : null}
            <div className="diner-grand-total"><span>Total · pay at table</span><strong>{formatMoney(totalMinor, currency)}</strong></div>
            <p>Taxes are not configured for this restaurant. Payment is pending until you settle the bill with staff.</p>
          </section>
          {error ? <p className="diner-form-error" role="alert">{error}</p> : null}
          {!isTableAvailable ? <p className="diner-form-error" role="status">Ordering is unavailable for this table.</p> : null}
          <div className="diner-cart-actions">
            <Link className="diner-outline-button" href="/diner/menu">Continue browsing menu</Link>
            <button className="diner-primary-button" disabled={isSubmitting || hasUnavailableItem || !isTableAvailable} onClick={placeOrder} type="button">
              {isSubmitting ? "Placing order..." : "Place order"} <span aria-hidden="true">→</span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
