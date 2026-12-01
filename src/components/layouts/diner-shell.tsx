import type { ReactNode } from "react";

export function DinerShell({ children }: { children: ReactNode }) {
  return (
    <div className="portal-shell diner-shell">
      <main className="portal-main">{children}</main>
      <footer className="portal-footer">
        Fresh one-time access codes are required for every sign-in.
      </footer>
    </div>
  );
}
