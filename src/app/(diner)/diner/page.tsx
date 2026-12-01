import Link from "next/link";
import { DinerShell } from "@/components/layouts/diner-shell";
import { DinerSignInForm } from "@/components/diner/diner-sign-in-form";
import { DinerSignOutButton } from "@/components/diner/diner-sign-out-button";
import { getDinerSession, resolveDinerQrToken } from "@/lib/diner/session";
import { redirect } from "next/navigation";

export default async function DinerPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const [{ token: tokenParam }, session] = await Promise.all([searchParams, getDinerSession()]);
  const token = typeof tokenParam === "string" ? tokenParam : null;
  const qr = token ? await resolveDinerQrToken(token) : null;

  if (session && qr?.tableId === session.tableId) redirect("/diner/menu");

  return (
    <DinerShell>
      <section className="diner-entry">
        <header className="diner-topline">
          <Link className="diner-brand" href="/">PS AURA</Link>
          {qr ? <span className="diner-table-badge">TABLE {qr.table.label}</span> : null}
        </header>
        <p className="diner-eyebrow">PS AURA · TABLE ORDERING</p>
        {qr ? (
          <>
            <h1>Welcome to <em>{qr.restaurant.name}</em></h1>
            <p className="diner-lede">
              You&apos;re seated at <strong>Table {qr.table.label}</strong>. Sign in or register with your mobile number to explore the menu and track your order.
            </p>
            <div className="diner-table-card">
              <span className={qr.table.orderingEnabled ? "diner-status-available" : "diner-status-unavailable"}>
                {qr.table.orderingEnabled ? "AVAILABLE FOR ORDERING" : "ORDERING CLOSED"}
              </span>
              <p>{qr.table.orderingEnabled ? "Your table is linked to this QR code." : "Please ask a team member for assistance."}</p>
              <div><span>POSITION</span><strong>Table {qr.table.label}</strong></div>
              <div><span>CAPACITY</span><strong>Seats {qr.table.capacity}</strong></div>
              {qr.table.area ? <div><span>AREA</span><strong>{qr.table.area}</strong></div> : null}
            </div>
            {session ? (
              <div className="diner-alert" role="status">
                You&apos;re already signed in at Table {session.table.label}. Sign out before switching tables.
                <DinerSignOutButton />
              </div>
            ) : qr.table.orderingEnabled && token ? <DinerSignInForm token={token} /> : null}
          </>
        ) : (
          <>
            <h1>Scan your table QR code</h1>
            <p className="diner-lede">
              Table ordering is available only through the unique QR code placed at your table. Please scan it to continue.
            </p>
            {token ? <p className="diner-form-error" role="alert">This QR code is invalid, expired, or has been replaced. Please ask staff for the current code.</p> : null}
          </>
        )}
        <p className="diner-secure-note">SECURED TABLE SESSION · POWERED BY PS AURA</p>
      </section>
    </DinerShell>
  );
}
