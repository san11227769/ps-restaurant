"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="status-page">
          <section className="service-error" role="alert">
            <p className="eyebrow">A TEMPORARY INTERRUPTION</p>
            <h1>PS Aura is having trouble loading.</h1>
            <p>Please try again in a moment.</p>
            <button
              className="text-link error-retry"
              onClick={reset}
              type="button"
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
