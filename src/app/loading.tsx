export default function Loading() {
  return (
    <main className="loading-state" role="status" aria-live="polite">
      <span className="loading-indicator" aria-hidden="true" />
      <p>Preparing your experience…</p>
    </main>
  );
}
