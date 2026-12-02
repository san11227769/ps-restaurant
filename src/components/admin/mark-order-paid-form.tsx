"use client";

import { useActionState } from "react";
import { markOrderPaymentReceivedAction } from "@/app/(admin)/staff/actions";

export function MarkOrderPaidForm({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: string;
}) {
  const [state, formAction, pending] = useActionState(
    markOrderPaymentReceivedAction,
    { error: "" },
  );

  return (
    <form action={formAction} className="admin-inline-form admin-payment-action">
      <input name="orderId" type="hidden" value={orderId} />
      <button
        aria-label={`Mark payment as paid for order ${orderNumber}`}
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving…" : "Mark paid"}
      </button>
      {state.error ? (
        <p className="admin-form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
