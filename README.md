# PS Aura

PS Aura is a restaurant website and QR-based ordering system. Implementation follows [PROJECT_WORKFLOW.md](./PROJECT_WORKFLOW.md).

## Requirements

- Node.js 22 or later
- npm
- PostgreSQL 15 or later

## Local development

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## PostgreSQL workflow

Prisma loads `DATABASE_URL` from `.env.local` (or `.env`) for CLI commands. Keep connection strings and session secrets in those ignored local files or a deployment secret store; never commit them.

```powershell
npm run db:validate
npm run db:migrate
npm run db:status
npm run db:generate
```

`db:migrate` is for development: it creates a migration when needed and applies pending migrations. Review generated SQL before applying it to any database with existing data. For staging/production, apply committed migrations with `npm run db:migrate:deploy`; do not use `migrate dev` there.

Seed data is limited to development and requires an explicit opt-in:

```powershell
$env:SEED_DEVELOPMENT_DATA = "true"
npm run db:seed
Remove-Item Env:\SEED_DEVELOPMENT_DATA
```

The seed script refuses to run when `NODE_ENV=production`, upserts the configured development restaurant, and creates or updates the local demo owner credential and membership. Keep `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`, and all database credentials in `.env.local`; never commit or share their values.

The tenant-integrity check inserts deliberately mismatched tenant references inside a transaction, confirms PostgreSQL rejects them, then rolls the transaction back:

```powershell
$env:TEST_DATABASE_INTEGRITY = "true"
npm run db:test-integrity
Remove-Item Env:\TEST_DATABASE_INTEGRITY
```

Run this only against a development/test database, never production.

## Admin portal and authentication

The restaurant admin is available at [http://localhost:3000/staff/login](http://localhost:3000/staff/login); authenticated owners and administrators land at [http://localhost:3000/staff](http://localhost:3000/staff). Configure `STAFF_RESTAURANT_SLUG` to select the tenant. For the local demo, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`, and `DEMO_ADMIN_PASSWORD_ONLY=true` are stored in `.env.local`; password-only access is enabled only with `NODE_ENV=development` and only for the configured demo email. The development seed synchronizes that email/password to the credential account.

The protected admin navigation includes Dashboard, Orders, Tables, QR Codes, Menu, Categories, Customers, Reservations, Offers/Coupons, Blog, Website CMS, and Reports. Operational data is restaurant-scoped. Order status transitions are validated and recorded with an audit event. Each active table can have one active QR code; the admin QR generator stores only a SHA-256 token hash and reveals the generated link/QR once. QR tokens resolve to their exact table. Replacing or revoking a table's QR is blocked while it has an upcoming/seated reservation, an active diner session, or an active order. Offer redemption, public blog rendering, and public CMS rendering are not yet connected.

The staff Better Auth handler is mounted at `/api/staff/auth`. It reuses `SESSION_SECRET` from local/deployment environment configuration (at least 32 characters), enables email/password with sign-up disabled, supports TOTP MFA, and stores rate-limit counters in PostgreSQL. Staff access checks require an active restaurant membership and enabled MFA.

Set `BETTER_AUTH_URL` to the application origin in deployed environments. Production staff access continues to require TOTP; the password-only demo exception is local-only. Configure Better Auth's client-IP detection for the actual trusted reverse proxy before deployment; forwarded headers must not be trusted from arbitrary clients.

Staff sessions currently use Better Auth's default seven-day rolling lifetime; review the production policy before launch. Production account provisioning and the TOTP challenge/enrollment UI remain to be implemented; local demo sign-in is password-only. Diner access currently uses manual codes because no SMS provider is configured: owners and administrators issue a fresh code for each phone-number registration/sign-in and share it with the customer. Codes are HMAC-hashed, single-use, expire after 10 minutes, and allow at most five attempts; issuing a new code invalidates prior codes for that phone and restaurant. Ten-digit Indian numbers are normalized to `+91`; other numbers must include a country code. Customer-only accounts use a reserved `.invalid` email alias internally because the shared user table requires an email; the customer UI does not expose that alias. Diner sessions last eight hours, and a diner can have only one active session per restaurant.

## Transaction and integrity boundaries

- Tenant ownership is represented in composite foreign keys, including table/session/order and category/menu-item relationships. Query protected records with both their ID and `restaurantId`.
- Diner access-code verification atomically consumes the latest challenge only when it is unused, unexpired, and below its attempt limit; only the request that consumes it may issue or renew a diner session.
- Order placement re-reads the session, table, restaurant ordering state, item availability, and current prices inside one transaction. It creates the order, immutable item snapshots, initial status event, and stock decrements together. Serializable isolation, bounded retries for serialization conflicts, and the unique `(restaurantId, idempotencyKey)` constraint prevent partial or duplicate orders.
- A status transition must validate the allowed transition and update the order plus insert its status event in the same transaction. Status-event rows are append-only by application convention.
- Monetary values use integer minor units. The configured service charge is included in totals; tax remains zero until the restaurant's tax rules are configured. Orders are pay-at-table and remain pending until staff records payment.

## Backups and restore

Create a custom-format backup before production migrations and store it outside the repository:

```powershell
pg_dump --format=custom --file=restaurant.backup "$env:DATABASE_URL"
```

Restore into a separately provisioned, empty recovery database, then verify the restored application data before changing application traffic:

```powershell
pg_restore --no-owner --no-acl --dbname="$env:RESTORE_DATABASE_URL" .\restaurant.backup
```

Do not restore over a live database as a routine deployment step. Managed PostgreSQL snapshots and point-in-time recovery should also be configured and restore-tested before launch.

## Checks

```powershell
npm run lint
npm run typecheck
npm run build
npm audit
```

## Current status

- Phase 1 is complete: responsive public, diner, and staff shells plus loading, empty, validation, not-found, and generic service-error states. The public homepage has a reference-led visual draft.
- Phase 2 is complete for the local development database: initial and admin-module migrations are applied, the guarded development seed provisions the local demo owner, and cross-tenant foreign-key checks are available.
- Phase 3 is in progress: local staff sign-in, protected admin routes, logout, TOTP support, and database-backed rate limiting are configured. Diner QR resolution, admin-issued one-time access codes, and table sessions are implemented; SMS delivery is not configured.
- Phase 7 admin foundation is implemented: database-backed dashboard, orders/status actions, tables, one-active-QR-per-table issuance/revocation, menu, categories, customers, manual diner access codes, reservations, offers, blog records, website content records, and reports. Checkout redemption and public blog/CMS rendering remain separate follow-up work.
- QR diner ordering is implemented: customers scan a table QR, register/sign in with a fresh admin-shared code, browse the live menu, place an idempotent order, and track kitchen status and the bill. Tax configuration, online payment, and SMS delivery remain unconfigured.
- Phase 4 homepage sections are drafted with original CSS/SVG artwork. Licensed photography, confirmed restaurant/menu/review details, and newsletter delivery remain pending.
- Restaurant tax/service-charge policy and production business details remain unconfigured.

The public page remains informational only. Customer table reservation booking, online payment, and automated SMS delivery are not implemented.
