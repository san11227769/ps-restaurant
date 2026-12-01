"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseDinerCart, serializeDinerCart, type DinerCart } from "@/components/diner/cart-store";

const cartUpdatedEvent = "ps-aura-cart-updated";

export function useDinerCart(storageKey: string) {
  const subscribe = useCallback((onStoreChange: () => void) => {
    function handleStorageChange(event: Event) {
      if (event instanceof StorageEvent && event.key !== storageKey && event.key !== null) return;
      onStoreChange();
    }

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(cartUpdatedEvent, handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(cartUpdatedEvent, handleStorageChange);
    };
  }, [storageKey]);
  const getSnapshot = useCallback(
    () => window.localStorage.getItem(storageKey) ?? "[]",
    [storageKey],
  );
  const serializedCart = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const cart = useMemo(() => parseDinerCart(serializedCart), [serializedCart]);

  const updateCart = useCallback((update: (current: DinerCart) => DinerCart) => {
    const current = parseDinerCart(window.localStorage.getItem(storageKey) ?? "[]");
    window.localStorage.setItem(storageKey, serializeDinerCart(update(current)));
    window.dispatchEvent(new Event(cartUpdatedEvent));
  }, [storageKey]);

  return [cart, updateCart] as const;
}
