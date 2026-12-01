"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";

const activityMessages: Record<string, (subject: string) => string> = {
  "table-created": (subject) => `Table "${subject}" added successfully.`,
  "table-activated": (subject) => `Table "${subject}" is active.`,
  "table-deactivated": (subject) => `Table "${subject}" is inactive.`,
  "category-created": (subject) => `Category "${subject}" added successfully.`,
  "category-activated": (subject) => `Category "${subject}" is visible in the menu.`,
  "category-hidden": (subject) => `Category "${subject}" is hidden from the menu.`,
  "menu-item-created": (subject) => `Menu item "${subject}" added successfully.`,
  "menu-item-available": (subject) => `Menu item "${subject}" is available for ordering.`,
  "menu-item-unavailable": (subject) => `Menu item "${subject}" is marked unavailable.`,
};

const noticeStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  margin: 0,
  padding: "11px 14px",
  border: "1px solid #294c36",
  borderRadius: 8,
  background: "#122018",
  color: "#a0e3b2",
  fontSize: 11,
  lineHeight: 1.5,
};

const iconStyle: CSSProperties = {
  display: "grid",
  width: 20,
  height: 20,
  flex: "0 0 20px",
  placeItems: "center",
  borderRadius: "50%",
  background: "#1d3928",
  color: "#62d48b",
  fontSize: 12,
  fontWeight: 700,
};

export function AdminActivityNotice({
  notice,
  subject,
}: {
  notice?: string | string[];
  subject?: string | string[];
}) {
  const noticeCode = Array.isArray(notice) ? notice[0] : notice;
  const subjectName = Array.isArray(subject) ? subject[0] : subject;
  const message =
    noticeCode && subjectName ? activityMessages[noticeCode]?.(subjectName) : undefined;
  const [dismissedMessage, setDismissedMessage] = useState<string | null>(null);
  const isVisible = Boolean(message) && dismissedMessage !== message;

  useEffect(() => {
    if (!message || !isVisible) return;
    const timeout = window.setTimeout(() => {
      setDismissedMessage(message);
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete("notice");
      currentUrl.searchParams.delete("subject");
      window.history.replaceState(
        null,
        "",
        `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`,
      );
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, [isVisible, message]);

  if (!message || !isVisible) return null;
  return (
    <p aria-live="polite" className="admin-activity-notice" role="status" style={noticeStyle}>
      <span aria-hidden="true" style={iconStyle}>✓</span>
      {message}
    </p>
  );
}
