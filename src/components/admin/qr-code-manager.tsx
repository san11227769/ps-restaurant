"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { revokeTableQrAction, createTableQrAction } from "@/app/(admin)/staff/qr-actions";

type TableQrStatus = {
  id: string;
  label: string;
  activeQr: { id: string; createdAt: string } | null;
  hasActiveOrderOrSession: boolean;
};

export function QrCodeManager({
  tables,
}: {
  tables: TableQrStatus[];
}) {
  const [generated, setGenerated] = useState<{
    tableLabel: string;
    url: string;
    qrDataUrl: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await createTableQrAction(new FormData(event.currentTarget));
      setGenerated(result);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "QR generation failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="admin-module-grid">
      <section className="admin-panel admin-list-panel">
        <div className="admin-panel-heading">
          <h3>QR codes by table</h3>
          <span>{tables.filter((table) => table.activeQr).length} active</span>
        </div>
        {tables.length ? (
          <div className="admin-record-list">
            {tables.map((table) => (
              <article className="admin-record" key={table.id}>
                <div>
                  <strong>{table.label}</strong>
                  <p>
                    {table.activeQr
                      ? `Generated ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(table.activeQr.createdAt))}`
                      : "No QR code generated"}
                  </p>
                </div>
                <span className={`admin-badge ${table.activeQr ? "is-success" : "is-muted"}`}>
                  {table.activeQr ? "Active" : "Not generated"}
                </span>
                <form onSubmit={handleGenerate}>
                  <input name="tableId" type="hidden" value={table.id} />
                  <input name="replaceExisting" type="hidden" value={String(Boolean(table.activeQr))} />
                  <button
                    className="admin-secondary-button"
                    disabled={isSubmitting || (Boolean(table.activeQr) && table.hasActiveOrderOrSession)}
                    type="submit"
                  >
                    {table.activeQr ? "Replace QR" : "Generate QR"}
                  </button>
                </form>
                {table.activeQr ? (
                  <form action={revokeTableQrAction}>
                    <input name="id" type="hidden" value={table.activeQr.id} />
                    <button
                      className="admin-secondary-button"
                      disabled={table.hasActiveOrderOrSession}
                      type="submit"
                    >
                      Revoke
                    </button>
                  </form>
                ) : null}
                {table.activeQr && table.hasActiveOrderOrSession ? (
                  <span className="admin-muted">In use</span>
                ) : null}
              </article>
            ))}
          </div>
        ) : <p className="admin-empty-state">Add and activate a table before generating its QR code.</p>}
      </section>

      <section className="admin-panel admin-form-panel">
        <div className="admin-panel-heading"><h3>Table QR preview</h3></div>
        <p className="admin-empty-state">Choose Generate QR or Replace QR beside a table. Each code opens a secured link for that exact table.</p>
        {isSubmitting ? <p className="admin-muted" role="status">Generating QR code...</p> : null}
        {error ? <p className="admin-form-error" role="alert">{error}</p> : null}
        {generated ? (
          <div className="admin-generated-qr">
            <h4>{generated.tableLabel} QR code</h4>
            <Image
              alt={`QR code for ${generated.tableLabel}`}
              height={280}
              src={generated.qrDataUrl}
              unoptimized
              width={280}
            />
            <label>Table link<input aria-label="Generated table link" readOnly value={generated.url} /></label>
            <p>Print this code for this table. The token is stored as a hash and cannot be recovered after leaving this page.</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
