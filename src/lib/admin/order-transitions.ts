import { OrderStatus, type OrderStatus as OrderStatusValue } from "@/generated/prisma/enums";

export const orderTransitions: Record<OrderStatusValue, readonly OrderStatusValue[]> = {
  [OrderStatus.PLACED]: [OrderStatus.RECEIVED, OrderStatus.CANCELLED],
  [OrderStatus.RECEIVED]: [
    OrderStatus.ACCEPTED,
    OrderStatus.REJECTED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.ACCEPTED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY],
  [OrderStatus.READY]: [OrderStatus.SERVED],
  [OrderStatus.SERVED]: [OrderStatus.COMPLETED],
  [OrderStatus.COMPLETED]: [],
  [OrderStatus.REJECTED]: [],
  [OrderStatus.CANCELLED]: [],
};

export function parseOrderStatus(value: string): OrderStatusValue | null {
  return Object.values(OrderStatus).find((status) => status === value) ?? null;
}
