import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function EmptyState({
  title,
  description,
  children,
}: EmptyStateProps) {
  return (
    <section className="empty-state" aria-labelledby="empty-state-title">
      <span className="empty-state-mark" aria-hidden="true">
        —
      </span>
      <h1 id="empty-state-title">{title}</h1>
      <p>{description}</p>
      {children}
    </section>
  );
}
