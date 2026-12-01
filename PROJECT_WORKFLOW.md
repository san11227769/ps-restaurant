# PS Aura 
 Ordering and Management System

## Purpose

This document records the product direction, reference-screen review, implementation workflow, and security baseline for the restaurant website and QR-based ordering system. Use it as the working source of truth when implementation starts and update it when product decisions change.

## Product concept

Build a public restaurant landing page and a responsive restaurant ordering experience. A guest scans the QR code assigned to their table, confirms the table/session, signs in with an email address or phone number, browses the menu, adds available items to a cart, and submits an order. Restaurant staff and owners use an authenticated management area to view and update orders, tables, and menu availability.

The supplied dashboard design also depicts revenue analytics, customers, reservations, offers, blog/CMS, reports, and quick actions. These are potential follow-on modules, not prerequisites for a reliable QR-ordering MVP.

## Reference screen review

The supplied PNGs are design references; no assets have been copied into the project.

1. **Public Home Redesign** (`PS Aura – Public Home Redesign.png`)
   - Premium, dark editorial restaurant brand with strong photography, serif display typography, orange accents, and long-form sections.
   - Includes restaurant story, food pillars, signature dishes, chefs, venue/gallery, reviews, hours, location, newsletter, and footer.
   - Build as a responsive public marketing page; keep its content separate from the operational ordering flow.
2. **QR Scan Table Landing** (`PS Aura – QR Scan Table Landing.png`)
   - Mobile-first welcome screen identifies a table, shows its availability/capacity/area, and offers a clear continue action.
   - Communicates that ordering is dine-in, login is secure, and the table session expires after inactivity.
3. **Customer Digital Menu** (`PS Aura – Customer Digital Menu (1).png`)
   - Personalized greeting and table indicator; search; dietary/popularity filters; category navigation; featured dishes; item cards with price, stock/availability, and add actions.
   - Includes a persistent cart summary. Menu and item availability must come from the server, not just client-side state.
4. **Customer Cart** (`PS Aura – Customer Cart.png`)
   - Shows signed-in customer and table/session, selected dishes, modifiers/instructions, editable quantities, item removal, a cost breakdown, and a persistent place-order action.
   - The displayed taxes and service charge are examples only; rates and rounding policy require restaurant configuration.
5. **Order Confirmation** (`PS Aura – Order Confirmation.png`)
   - Confirms the order number, customer, table, ordered items, totals, estimated preparation time, and pending/pay-at-table payment state.
   - Provides links to tracking and back to the menu.
6. **Order Tracking** (`PS Aura – Order Tracking.png`)
   - Shows an order-level status timeline and per-item statuses, estimated ready time, table, total, and payment reminder.
   - Status updates should be authorized, persisted, and refreshed in near real time (polling is an acceptable first release).
7. **Customer QR Table Identification** (`PS Aura – Customer QR Table Identification.png`)
   - Covers a valid QR/table welcome state as well as invalid QR, inactive table, expired session, and restaurant-closed states.
   - These are expected user-facing states, not generic errors. Provide a retry, rescan, or contact-staff path as appropriate.
8. **Owner Admin Dashboard** (`PS Aura – Owner Admin Dashboard (4).png`)
   - Desktop operations dashboard with navigation, business KPIs, table occupancy/floor plan, revenue analytics, order channels, popular dishes, quick actions, and recent orders.
   - The visible navigation suggests further modules: orders, tables, QR codes, menu, categories, customers, reservations, offers/coupons, blog, website CMS, and reports.

## Product decisions and assumptions to confirm

- **Initial tenancy:** design the data model so each restaurant's records are isolated (`restaurant_id`), even if the first deployment serves only one restaurant.
- **Login:** use one-time verification codes (OTP) delivered to either email or phone; do not use passwords for diner sign-in in the initial flow. Select and configure email/SMS providers before production. Staff/admin accounts use a separate credential-based sign-in with MFA preferred.
- **Confirmed auth choices:** diner sign-in uses email OTP, with the delivery provider deferred; staff use email/password with MFA through Better Auth. Diner session duration is still unconfirmed; 60 minutes remains a proposal, not an accepted setting.
- **Table session:** a QR code identifies a restaurant and table but is not, by itself, proof of identity or authorization. A verified diner session is short-lived and tied to the table/restaurant; rescan/re-authenticate after expiry.
- **Payments:** match the reference's pay-at-table/pending state in the MVP. Do not collect card data directly. Payment-gateway integration is a separate phase after provider, refunds, and reconciliation requirements are decided.
- **Availability:** prevent ordering inactive/out-of-stock items and revalidate availability during order creation. Decide whether low-stock quantities are tracked precisely or represented as available/unavailable.
- **Pricing:** server calculates subtotal, discounts, taxes, service charges, and final amount from restaurant configuration. Confirm local tax rules, inclusive/exclusive pricing, and rounding before launch.
- **Order status:** initial lifecycle: `placed -> received -> accepted -> preparing -> ready -> served -> completed`, with `rejected` and `cancelled` terminal/exception paths. Record who changed each status and when.
- **Dashboard scope:** deliver order/table/menu operations before analytics and content-management modules.

## Proposed technical baseline

- **Web application:** Next.js App Router, TypeScript, responsive server-rendered public pages, and client components only where interaction needs them.
- **Database:** PostgreSQL with Prisma ORM and versioned migrations. Use database constraints and transactions for integrity-sensitive order placement.
- **Authentication:** use a maintained authentication library/provider rather than hand-rolling cryptography. Diner OTP verification creates a signed session; store it in a `Secure`, `HttpOnly`, appropriately `SameSite` cookie. Prefer short-lived access sessions and server-side revocation/session tracking. Staff roles and permissions are distinct from diner access.
- **Validation:** validate all request bodies, URL parameters, and environment configuration at server boundaries. Keep secrets server-only.
- **Media:** store menu/gallery images in object storage or a managed image service; persist metadata/URLs in PostgreSQL.
- **Order updates:** begin with authenticated polling; add SSE/WebSockets only if operational latency or scale requires it.
- **Deployment:** managed Next.js hosting plus managed PostgreSQL, TLS everywhere, separate development/staging/production secrets, automated backups, and tested restore procedures.

These are recommendations, not installed dependencies or implemented choices. Confirm exact library/provider versions against the repository and current maintenance/security status when development begins.

## Core roles and authorization

- **Guest:** can open the public website and a QR landing page; cannot place an order before verifying contact details.
- **Diner:** can see the menu for the current restaurant/table, create orders for that session, and view only their own eligible orders.
- **Staff:** can view operational orders and update permitted statuses; access is scoped to their restaurant.
- **Owner/admin:** can manage restaurant settings, staff, tables/QRs, menu, availability, and reporting according to assigned permissions.

Enforce authorization on the server for every protected read/write. Hiding controls in the UI is not authorization. Prevent cross-restaurant access even when identifiers are guessed or modified.

## Initial domain model

Use UUID or similarly unguessable primary identifiers where appropriate, foreign keys, timestamps, and indexes. Store money as integer minor units (for example paise) plus currency, not floating-point values.

- `Restaurant`: name, slug, timezone, currency, operating hours, service/tax configuration, ordering state.
- `User`: normalized email/phone and verification state; diner profile fields only as needed.
- `StaffMembership`: user, restaurant, role/permissions, status.
- `Table`: restaurant, label/number, seating capacity, area, active/ordering state.
- `TableQrToken`: table, random opaque token/hash, rotation/revocation metadata. QR tokens must be revocable and must not expose internal database credentials or grant admin access.
- `DinerSession`: diner, restaurant, table, created/expiry/revocation timestamps, session status.
- `OtpChallenge`: normalized destination, purpose, hashed code, expiry, attempt count, resend/rate-limit metadata; never persist a usable plaintext OTP.
- `Category` and `MenuItem`: restaurant, name/description, price, image, dietary labels, category, active/availability/stock fields, sort order.
- `ModifierGroup` and `ModifierOption`: optional configurable additions/removals with server-validated prices.
- `Order` and `OrderItem`: restaurant, table, diner/session, stable order number, status, immutable item/price/option snapshots, notes, subtotal/tax/discount/total, payment status, timestamps.
- `OrderStatusEvent`: order, prior/new status, actor, timestamp, optional note.
- `AuditEvent`: actor, restaurant, action, target, timestamp, and safe metadata for sensitive admin actions.

Keep historical order item names/prices and tax calculations as snapshots so later menu edits do not rewrite past receipts. Decide data-retention and diner-account deletion policies before production.

## Implementation workflow

### Current implementation status

- Phase 1 is complete: responsive public, diner, and staff shells are in place, with explicit loading, empty, validation, not-found, and service-error states. The diner route remains a placeholder; `/staff` now uses restaurant-scoped dashboard aggregates and protected admin pages.
- Phase 2 is complete for local development: the Prisma/PostgreSQL schema and migrations are applied, including tenant-scoped reservations, offers, blog posts, and website content. The guarded development seed provisions a local demo owner; rollback-based tests confirm the core tenant-scoped foreign keys reject cross-restaurant references.
- Phase 3 is in progress: Better Auth 1.7.29 staff credentials, TOTP support, staff-session lookup, database-backed rate limiting, local demo sign-in, protected admin routes, and logout are implemented. Production TOTP enrollment/challenge UI, diner OTP delivery, QR token resolution, and table-session issuance/revocation remain.
- Phase 7 admin foundation is implemented: all reference navigation sections have database-backed pages. Order transitions are transactional and audited; tables, menu, categories, QR issuance/revocation, customers, reservations, offers, blog records, website content records, and reports are restaurant-scoped. Offer redemption and public blog/CMS rendering remain follow-up work.
- Phase 4 has a visual draft of the reference-led public homepage, including story, pillars, signature creations, team, gallery, reviews, hours, location, and newsletter sections. The current artwork is original CSS/SVG illustration; licensed photography, verified restaurant/menu/review details, and newsletter delivery are still pending. The public page remains informational and has no ordering or booking actions.
- The email OTP provider is deferred by choice. Diner session duration remains unconfirmed; do not treat the suggested 60-minute default as approved.

### Phase 0 — Confirm foundations

1. Inspect the repository, existing Next.js setup, package manager, lint/type-check/test commands, and any existing product conventions.
2. Confirm initial restaurant scope, OTP providers, staff authentication, table-session expiry, tax/fees, order status transitions, payment-at-table policy, and whether reservations are in MVP.
3. Select maintained auth, validation, ORM, and UI dependencies compatible with the existing project. Keep credentials and provider secrets out of source control.
4. Convert this workflow into implementation tasks and record approved decisions here.

**Exit:** agreed MVP scope, architecture, development environment, and acceptance criteria.

### Phase 1 — App foundation and visual system

1. Establish Next.js App Router structure, TypeScript strictness, formatting/linting, environment validation, and error handling.
2. Create reusable design tokens/components based on the references: near-black surfaces, warm orange primary actions, muted bronze details, accessible contrast, serif display headings, readable sans-serif body, cards, badges, and responsive navigation.
3. Build shared page shells and responsive layouts for public, diner, and staff/admin experiences.
4. Add loading, empty, not-found, validation, and service-error states.

**Exit:** application runs locally, checks pass, and layouts work on narrow mobile and desktop widths.

### Phase 2 — PostgreSQL schema and data integrity

1. Implement the initial schema, migrations, indexes, foreign keys, unique constraints, and tenant scoping.
2. Add development-only seed data for one restaurant, tables, categories, sample menu items, and staff; never seed production credentials.
3. Define transaction boundaries for OTP consumption, order creation, inventory/availability checks, and status changes.
4. Document migration and backup/restore commands.

**Exit:** clean database setup/migration/seed works; integrity constraints prevent invalid or cross-restaurant relationships.

### Phase 3 — Authentication and QR/table entry

1. Implement staff sign-in, role checks, diner email/phone OTP challenge, verification, session issuance, expiry, revocation, and logout.
2. Generate/revoke table QR URLs using random opaque identifiers; resolve them server-side to an active restaurant/table.
3. Build the QR welcome screen and explicit invalid, inactive, expired, closed, and unavailable states.
4. Apply rate limits to OTP send/verify and QR/session endpoints; avoid leaking whether an account/contact exists.

**Exit:** valid table entry works on mobile; invalid/revoked/expired QR and OTP paths fail safely; access boundaries are tested.

### Phase 4 — Public restaurant landing page

1. Build the public home page from the reference sections: hero, story, food pillars, signature dishes, chefs, gallery/venue, reviews, opening hours, location/contact, newsletter, and footer.
2. Use optimized, licensed restaurant imagery; provide accessible alt text and responsive image sizes.
3. Keep navigation, hours, contact details, and calls to action consistent with the restaurant configuration.

**Exit:** public pages are responsive, accessible, and have appropriate metadata; no operational functionality depends on the marketing page.

### Public Website Restrictions

- The public website is informational and promotional only.
- Do not show Book Table, Reservation, Cart, Checkout, Buy Now, Add to Cart, or Order Now buttons.
- Do not allow purchases or food ordering from the public website.
- Menu items and signature dishes are displayed for information only.
- Display restaurant opening hours, closing hours, location, contact details, gallery, restaurant story, and other relevant information.
- Keep the QR-based customer ordering portal completely separate from the public marketing website.

### Phase 5 — Menu and diner cart

1. Implement restaurant-scoped menu/category reads with search, filters, dietary labels, featured items, and clear item availability.
2. Build item details/modifiers and cart quantity/removal/instructions UX; keep cart resilient to refresh where appropriate without treating client data as authoritative.
3. Re-fetch/validate current menu, prices, modifier selections, item availability, table session, and restaurant ordering state on the server before checkout.
4. Display a server-calculated cost breakdown and explain unavailable/changed items before submission.

**Exit:** diner can browse, add/edit/remove items, and see an accurate quote; tampered client prices or unavailable items cannot be ordered.

### Phase 6 — Order placement, confirmation, and tracking

1. Create orders atomically with immutable item/price/tax snapshots and a unique human-readable order number.
2. Make order submission idempotent so retries do not create duplicate orders; prevent replay of expired table/session authorization.
3. Implement confirmation, diner-owned order details, timeline, per-item status display, estimated preparation messaging, and payment-pending state.
4. Add staff-authorized status transitions and append-only status events; refresh diner views through polling initially.

**Exit:** a valid order is persisted once, visible to the correct diner and staff, and follows permitted status transitions.

### Phase 7 — Staff/admin operations

1. Build protected dashboard shell and live order queue with filters/search, order details, status actions, and clear new/pending indicators.
2. Add table management and QR generation/revocation; represent available, occupied, and reserved states accurately.
3. Add menu/category management, price changes, image metadata, active state, and quick availability toggles.
4. Add operational summary cards and recent orders based on database aggregates; label time zone and date range.
5. Add audit events for staff/admin actions and enforce restaurant/role scope in every API/server action.

**Exit:** authorized staff can operate tables, menu, and order queue without accessing another restaurant's or another diner's private data. Admin pages for all supplied navigation areas are implemented; customer-side ordering and public rendering remain separate follow-up phases.

### Phase 8 — QA, security, and launch readiness

1. Run unit tests for pricing, tax rounding, status transitions, expiry, and role policy; integration tests against PostgreSQL for migrations, order transactions, idempotency, and tenant isolation.
2. Add end-to-end coverage for QR -> OTP -> menu -> cart -> place order -> track order, plus invalid QR/OTP, closed restaurant, unavailable item, and staff update flows.
3. Check keyboard navigation, screen-reader labels, color contrast, mobile viewport behavior, and image performance.
4. Review dependency/security advisories, secret handling, access logs, rate limits, secure headers, CSRF exposure, session revocation, and error responses.
5. Configure TLS, production secrets, database backups, monitoring/alerts, migration procedure, and restore drill before public launch.

**Exit:** required checks pass, critical flows work in staging, restore and rollback procedures are understood, and production configuration has no development secrets.

### Phase 9 — Follow-on modules

Only after the ordering MVP is stable, consider reservations, customer CRM, discounts/coupons, payment gateway, analytics/reports, blog/CMS, multiple order channels, advanced inventory, and real-time push updates. Prioritize each against restaurant operations and compliance needs.

## Security baseline (required)

- Use HTTPS in every deployed environment. Keep signing keys, OTP-provider credentials, database URLs, and storage credentials in a secret manager/environment configuration, never client bundles or Git.
- Use a maintained authentication library and strong, rotated signing keys. Set session cookies `Secure`, `HttpOnly`, and an appropriate `SameSite` value; use short expiration, rotation/revocation, and invalidate sessions after logout or account/security changes.
- Keep diner and staff/admin auth contexts separate. Enforce least privilege and server-side role/restaurant ownership checks on every request.
- Treat QR contents as public bearer-like identifiers only for locating a table. Use high-entropy random tokens, store hashes where practical, support rotation/revocation, rate-limit resolution, and require verified diner auth before order placement.
- Generate cryptographically random OTPs; store only a one-way hash, bind each challenge to purpose and destination, set short expiry, limit attempts/resends, consume once, and rate-limit by destination and network/client signals. When enabling Better Auth email OTP, set `storeOTP: "hashed"` before exposing its endpoints. Do not reveal whether an email/phone is registered.
- Prevent brute force and abuse with layered rate limits, abuse monitoring, bounded request sizes, and safe retry behavior.
- Validate and normalize all input on the server. Use ORM parameterization; avoid raw SQL string concatenation. Escape/render user text safely and restrict uploaded file types, sizes, and storage paths.
- Recalculate prices, taxes, discounts, modifiers, and availability on the server. Use integer minor currency units, database transactions, inventory safeguards as needed, and idempotency keys for order creation.
- Protect state-changing endpoints from CSRF when cookie-authenticated; configure CORS narrowly. Add secure headers and an appropriate Content Security Policy.
- Never trust a client-supplied user, restaurant, table, order status, price, or role. Derive identity/scope from the verified server session and validate resource ownership.
- Avoid logging OTPs, cookies, tokens, full payment data, or unnecessary personal data. Redact logs, constrain access, define retention, and audit sensitive changes.
- Do not collect or store card details directly. Use a compliant payment provider if online payment is added.
- Provide generic production errors to clients while recording safe, actionable server-side diagnostics; never silently convert authorization or persistence failures into success.

## MVP acceptance checklist

- [ ] Public landing page reflects the supplied PS Aura visual direction and works on mobile and desktop.
- [ ] Each QR resolves only to the intended active restaurant/table and presents the designed error/closed states.
- [ ] Diner must verify email or phone before placing an order; expired sessions require re-authentication/rescan.
- [ ] Menu search/categories/availability are clear; client-side edits cannot manipulate final prices.
- [ ] Cart supports quantity, removal, notes, and a server-calculated total.
- [ ] Repeated checkout requests cannot accidentally create duplicate orders.
- [ ] Diner can see only their own order; staff can see and update only their restaurant's orders.
- [ ] Status changes follow allowed transitions and are timestamped/audited.
- [ ] Admin can manage tables/QRs and menu availability with role checks.
- [ ] Migrations, automated tests, lint/type-check, backups, and production secret configuration are documented and verified.

## Change log

- 2026-11-29: Completed the remaining Phase 1 shared shells and application states; verified public/diner/staff routes, 404 handling, mobile widths, lint, type-check, and production build.
- 2026-11-29: Completed Phase 2 on the empty local PostgreSQL database: added the tenant-scoped Prisma schema, initial migration and domain checks, guarded development seed, Prisma client setup, integrity test, migration/backup guidance, and patched a Prisma CLI transitive advisory.
- 2026-11-29: Started Phase 1 with a Next.js App Router/TypeScript foundation, design tokens, responsive informational homepage, and setup documentation. PostgreSQL and product-specific operational decisions remain pending.
- 2026-11-28: Created initial workflow from the eight supplied PS Aura reference screens and the requested Next.js/PostgreSQL QR ordering concept. No application code has been implemented.
