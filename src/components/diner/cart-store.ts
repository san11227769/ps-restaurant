export type DinerCart = Record<string, number>;

export function parseDinerCart(raw: string): DinerCart {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return {};

    return parsed.reduce<DinerCart>((cart, item) => {
      if (
        item &&
        typeof item === "object" &&
        "menuItemId" in item &&
        "quantity" in item &&
        typeof item.menuItemId === "string" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        item.quantity <= 20
      ) {
        cart[item.menuItemId] = item.quantity;
      }
      return cart;
    }, {});
  } catch {
    return {};
  }
}

export function serializeDinerCart(cart: DinerCart) {
  const lines = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0)
    .map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
  return JSON.stringify(lines);
}
