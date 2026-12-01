"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signInDinerAction } from "@/app/(diner)/diner/actions";

export function DinerSignInForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setIsSubmitting(true);

    try {
      const result = await signInDinerAction(new FormData(form));
      if (!result.ok) {
        setError(result.error ?? "Sign-in failed. Please try again.");
        return;
      }
      router.replace("/diner/menu");
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Sign-in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="diner-form" onSubmit={handleSubmit}>
      <input name="token" type="hidden" value={token} />
      <label>
        Mobile number
        <input autoComplete="tel" inputMode="tel" maxLength={24} name="phone" placeholder="+91 98765 43210" required type="tel" />
      </label>
      <label>
        One-time code
        <input autoComplete="one-time-code" inputMode="numeric" maxLength={6} minLength={6} name="code" pattern="[0-9]{6}" placeholder="6-digit code" required />
      </label>
      <label>
        Your name <span>(required for first-time registration)</span>
        <input autoComplete="name" maxLength={120} name="name" placeholder="Name on your order" />
      </label>
      <p className="diner-form-hint">Ask the restaurant admin for a fresh code every time you register or sign in. Each code works once and expires in 10 minutes.</p>
      {error ? <p className="diner-form-error" role="alert">{error}</p> : null}
      <button className="diner-primary-button" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Signing in..." : "Continue to menu"}
      </button>
    </form>
  );
}
