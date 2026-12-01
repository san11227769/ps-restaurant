import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "PS Aura | Where fire meets flavour",
  description:
    "Discover PS Aura: a fire-led restaurant experience built around thoughtful cooking, warm hospitality, and good company.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
