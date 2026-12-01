"use client";

import { useState, type FormEvent } from "react";
import { createDinerAccessCodeAction } from "@/app/(admin)/staff/diner-access-actions";

export function DinerAccessCodeManager() {
  const [result, setResult] = useState<{
    phone: string;
    code: string;
    expiresAt: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setResult(null);
    setIsSubmitting(true);

    try {
      const response = await createDinerAccessCodeAction(new FormData(form));
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setResult(response);
      form.reset();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The access code could not be created.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="admin-panel admin-form-panel">
      <div className="admin-panel-heading"><h3>Issue a diner login code</h3></div>
      <p className="admin-empty-state">
        Generate a fresh one-use code for each registration or sign-in, then share it with the customer.
        It expires after 10 minutes.
      </p>
      <form className="admin-form" onSubmit={handleSubmit}>
        <label>
          Customer mobile number
          <input
            autoComplete="tel"
            inputMode="tel"
            maxLength={24}
            name="phone"
            placeholder="+91 98765 43210"
            required
            type="tel"
          />
        </label>
        <button className="admin-primary-button" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating code..." : "Create one-time code"}
        </button>
        {error ? <p className="admin-form-error" role="alert">{error}</p> : null}
      </form>
      {result ? (
        <div className="admin-diner-code" role="status">
          <span>Share this code with {result.phone}</span>
          <strong>{result.code}</strong>
          <p>Expires {new Intl.DateTimeFormat("en", { timeStyle: "short" }).format(new Date(result.expiresAt))}. It is shown only once.</p>
        </div>
      ) : null}
    </section>
  );
}
