import { Suspense, type ReactNode } from "react";

export function AdminPageBoundary({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="admin-page" role="status">Loading admin page...</div>}>
      {children}
    </Suspense>
  );
}

export function AdminPage({
  title,
  description,
  eyebrow = "RESTAURANT OPERATIONS",
  children,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-page-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="admin-page-description">{description}</p>
        </div>
      </header>
      {children}
    </div>
  );
}
