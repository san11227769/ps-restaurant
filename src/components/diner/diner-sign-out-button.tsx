"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOutDinerAction } from "@/app/(diner)/diner/actions";

export function DinerSignOutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignOut() {
    setIsSubmitting(true);
    try {
      await signOutDinerAction();
      router.replace("/diner");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <button className="diner-text-button" disabled={isSubmitting} onClick={handleSignOut} type="button">
      {isSubmitting ? "Signing out..." : "Sign out"}
    </button>
  );
}
