<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Cashflow reads original rows. Why: avoid duplicated movements.
- Restaurant tables use `rest_*` with tenant RLS and composite foreign keys; order writes only use authenticated role-checking RPCs that snapshot menu prices and lock orders. Why: prevent cross-company links, forged prices and concurrent status changes without modifying existing records.
- Public business choices navigate to `/empresas` with the validated optional `tipo` search field; finance navigates to `/app`. Why: preserve the chosen business type through the existing sign-in redirect without changing data.
- Room batches insert unused numbers; edits omit photos. Why: preserve contractor inventory.
- The finance app itself is the static page `public/financas/app.html` (ported from the user's original HTML), embedded in an iframe by `src/routes/_authenticated/app.tsx`. Why: keeps every original feature intact while the React shell owns auth, data and AI.
- Finance bridge maps db/user postMessages to households and user_data under signed-in RLS. Why: scoped data access.
- Edit the finance app's HTML directly in `public/financas/app.html`; keep its local cache key per user (`ctv_<uid>`). Why: shared browsers must not leak one account's data into another.
- Partners join a household only through the `join_household` database function (invite code). Why: owner/partner columns are not client-writable.
- Plan, price and trial rules live in `src/lib/plans.ts` (tested in `plans.test.ts`). Why: one source for the landing page, pricing and the trial banner.
- App access is decided by the `my_access(check_env)` database function (paid / trial / expired; a Casal subscription covers the housemate); subscriptions are written only by the payment webhook at `src/routes/api/public/payments/webhook.ts`. Why: one server-side source of truth that clients cannot fake.
- Service access uses product matching, owner-funded entitlements, restrictive finance/business RLS, guarded totals RPCs and screen kind checks. Why: subscriptions cannot cross services; independent trials and existing data remain preserved.
- Financial import uses shared browser-safe ContivaIO/Papa Parse and lazy vendored PDF.js; test shipped parsing/category rules. Why: no financial files leave the browser.
- Legacy aiJson refuses requests without model calls. Why: prevent residual execution.
- New checkout metadata is signed server-side with a domain-separated HMAC and verified against the webhook catalog and environment. Why: client-supplied user IDs must not assign subscriptions.
- Financial JSON writes compare the accepted persisted document revision atomically and preserve dirty local data on conflict; keep the iframe bridge revision contract. Why: clocks and read-before-write alone cannot prevent lost updates.
- Validate all subscription event catalogs and immutable account/environment bindings; creation replay never overwrites existing subscription state. Why: signed provider events still need domain validation; persistent event ordering remains a separate database requirement.
- Financial rows (user_data, households read/update) require `has_access()` in RLS; payment webhooks record each event in `payment_events` and skip duplicates or events older than one already processed. Why: entitlement and event order must hold outside the app UI.
- Business modules are scoped by `organizations` + `organization_members` (role enum); membership/role changes go only through security-definer functions that also write `audit_log`. Why: tenant isolation and auditable permissions.
- Hospitality uses tenant-scoped `hosp_*`, DB overlap guards and role-checked RPCs; payment corrections atomically append reversal/replacement with an immutable mapping, excluded from operational totals. Why: preserve audit, concurrency and accurate fees.
- CompanyLedger embeds tenant-scoped `biz_*` accounts/contacts in each business service; authenticated RPCs create/settle entries. Why: prevent forged status and cross-company links.
- Financial views derive expenses from settled payables and show pending bills separately; never copy entries. Why: avoid duplicate costs and false cash outflows.
- Team invitations store only SHA-256 token hashes and are single-use; membership changes lock the organization and preserve its last owner. Why: prevent invitation replay and role escalation.
- Guest pre-check-in stores a separate single-use submission without overwriting the guest or marking arrival; public RPCs expose only reservation dates and company name. Why: minimize public data and keep arrival under staff control.
- Room blocks and reservations lock the same room before overlap validation. Why: concurrent maintenance and reservations must not both succeed.
- Shared browser exports use escaped CSV and cent-based bill splitting; account exports paginate under the caller's RLS. Why: avoid formula injection, lost cents and silently truncated downloads.
- Phone home-screen support is manifest-only with no app-shell service worker; theme uses one browser preference shared with the finance iframe. Why: prevent stale previews while keeping consistent appearance.
- Business plan pages are public siblings of the finance pricing route and link to typed company selection; no business checkout exists without an approved catalog. Why: keep financial subscriptions distinct from company offerings.
- All eight checkout prices use payment-catalog validation, signed bindings and webhook product matching; success polls persisted subscriptions. Why: only confirmed payments unlock their service.
- Public service pages precede typed login; shared LegalLinks exposes documents before signup/payment. Why: selection grants no access and buyers can read conditions.
- Entitlements use service_entitlements, not profile trial dates. Why: independent clocks.
- manage_company audits owner archive and owner/manager rename; archive preserves rows and revokes operation. Why: safe removal.
- Inventory RPCs lock organizations; rest_sync_item_stock deducts on confirmation from a stock_basis snapshot by net deltas; closing costs those moves. Why: idempotent, history-safe.


- Shared personal identity uses profiles RLS; /auth selects solutions after login. Why: one private identity, no implicit service grants.

- Barbearia uses tenant-scoped bs_* tables and role-checked RPCs for appointments, blocks, receipts and club membership; completion snapshots prices and commissions, cancellation retains history. Why: isolated service access and accurate historical results.

- Public barbershop bookings use narrow bs_public_* RPCs, which lock the organization before inserting and expose only catalog/professional summaries and available start times; staff control publication through bs_booking_link. Why: public booking must share staff conflict protection without exposing clients or weakening tenant RLS.
