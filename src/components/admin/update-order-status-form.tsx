"use client";

import { useActionState } from "react";
import { updateOrderStatusAction } from "@/app/(admin)/staff/actions";
import type { OrderStatus as OrderStatusValue } from "@/generated/prisma/enums";

export function UpdateOrderStatusForm({
  orderId,
  orderNumber,
  transitions,
}: {
  orderId: string;
  orderNumber: string;
  transitions: readonly OrderStatusValue[];
}) {
  const [state, formAction, pending] = useActionState(
    updateOrderStatusAction,
    { error: "" },
  );

  return (
    <form action={formAction} className="admin-order-status-action">
      <input name="orderId" type="hidden" value={orderId} />
      <div className="admin-inline-form">
        <select
          aria-label={`Next status for order ${orderNumber}`}
          disabled={pending}
          name="status"
          required
          defaultValue=""
        >
          <option disabled value="">Choose</option>
          {transitions.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <button disabled={pending} type="submit">
          {pending ? "Updating…" : "Update"}
        </button>
      </div>
      {state.error ? (
        <p className="admin-form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
