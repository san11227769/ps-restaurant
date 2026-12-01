"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="status-page">
      <section className="service-error" role="alert">
        <p className="eyebrow">A TEMPORARY INTERRUPTION</p>
        <h1>We couldn’t load this page.</h1>
        <p>Please try again. If the problem continues, contact the restaurant.</p>
        <button className="text-link error-retry" onClick={reset} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
