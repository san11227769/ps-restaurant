"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { staffAuthClient } from "@/lib/auth/staff-client";

export function StaffLogoutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setError("");
    setIsSubmitting(true);

    try {
      const result = await staffAuthClient.signOut();

      if (result.error) {
        setError("Sign out failed. Please try again.");
        setIsSubmitting(false);
        return;
      }

      router.replace("/staff/login");
      router.refresh();
    } catch {
      setError("Sign out failed. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <span className="admin-logout-wrap">
      <button
        className="admin-logout-button"
        disabled={isSubmitting}
        onClick={handleSignOut}
        type="button"
      >
        {isSubmitting ? "Signing out..." : "Sign out"}
      </button>
      {error ? <span role="alert">{error}</span> : null}
    </span>
  );
}
