- Reservation conflicts use half-open date/time intervals while maintenance blocks cover whole days. Why: allow sequential stays without weakening overlap protection.
- Financial dashboards reuse tenant-scoped cashflow movements and compare matching elapsed days for the current month. Why: avoid duplicate totals and misleading partial-month comparisons.- Restaurant margins use rest_sale_costs snapshots only and never treat missing costs as zero. Why: preserve historical CMV and avoid inflated margins.

- Reservation rate/discount are owner/manager-only via the hosp_reservation_price_guard trigger (others get the room rate derived in the database); hosp_guest_link_info is service-role only, called through guest-link.functions.ts. Why: clients must not set prices or call definer lookups directly.

- Comparatives, history charts and goals read the shared cashflow movements plus per-service events (closed orders / reservations) through business-trends.ts and goals.ts; months before the first record are "no history", never zero, and a running month/year compares equal elapsed periods. Why: one source for dashboards, goals and reports.
- Pricing treats margin as a share of the sale price and markup as an increase over cost (pricing.ts); suggestions never write prices without an explicit confirmation. Why: the owner decides every menu price.

- Per-member permissions (org_member_permissions, read through org_can) only narrow the member's role: restrictive RLS on each area's tables plus perm_guard triggers on tables written by RPCs; changes go through set_member_permissions / set_member_profile, which audit. Why: default-allow keeps existing members unchanged and no client can widen access.
- Guest documents live in the private hosp-documents bucket under <org>/<reservation>/; pre-check-in uploads go through guest-link.functions.ts, which re-checks the token and per-link limit in the database. Why: identity documents must never be public or reachable across companies.
