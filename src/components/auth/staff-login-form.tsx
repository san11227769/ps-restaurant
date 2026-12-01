"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { staffAuthClient } from "@/lib/auth/staff-client";

export function StaffLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await staffAuthClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: "/staff",
      });

      if (result.error) {
        setError("Sign-in failed. Check your email and password.");
        setIsSubmitting(false);
        return;
      }

      if (
        result.data &&
        "twoFactorRedirect" in result.data &&
        result.data.twoFactorRedirect === true
      ) {
        setError("This account requires two-step verification, which is not configured in this portal yet.");
        setIsSubmitting(false);
        return;
      }

      router.replace("/staff");
      router.refresh();
    } catch {
      setError("Sign-in could not be completed. Check your connection and try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <form className="staff-login-form" onSubmit={handleSubmit}>
      <label>
        <span>Email address</span>
        <input
          autoComplete="username"
          autoCapitalize="none"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
      </label>
      <label>
        <span>Password</span>
        <input
          autoComplete="current-password"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
      </label>
      {error ? (
        <p aria-live="polite" className="staff-login-error" role="alert">
          {error}
        </p>
      ) : null}
      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? "Signing in..." : "Sign in to your restaurant"}
      </button>
      <p className="staff-login-footnote">
        Staff access only. Ask your restaurant owner for an account.
      </p>
    </form>
  );
}
