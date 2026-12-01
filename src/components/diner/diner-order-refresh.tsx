"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function DinerOrderRefresh({ isComplete }: { isComplete: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (isComplete) return;
    const intervalId = window.setInterval(() => router.refresh(), 8000);
    return () => window.clearInterval(intervalId);
  }, [isComplete, router]);

  return null;
}
