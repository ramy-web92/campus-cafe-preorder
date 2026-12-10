# Sprint 3 — Software Test Specification (STS)

> Version 1.6 (final, v1.0.0) — test design recorded **before** implementation (v1.0, Issues #57–#60). Results filled from the CI run of the release candidate `v0.3.0-rc1`. "Planned" = not written or not run yet (F-14 accessibility and performance), never counted as passed.
> Levels and test database as in Sprint 1 and 2. Every Sprint 1 and Sprint 2 test stays in the regression suite.
> Time-dependent rules (BR-14) are tested with a **fixed clock** at unit level; API tests compute a valid pickup time from the real clock so they pass at any hour.

## F-11 Pickup time

| Test | AC | Level | Precondition / input | Action | Expected result | File | Result |
|---|---|---|---|---|---|---|---|
| TEST-K01 | AC-100 | Unit | now = 2026-11-26 10:00 Bangkok; pickup 10:15, 18:00, 08:00 tomorrow | `validatePickupTime(raw, now)` | valid, `asap: false`, same instant returned | server/tests/unit/pickup-rules.test.ts | Pass |
| TEST-K02 | AC-101 | Unit | same now; pickup 10:14, 18:01 today, 07:59 tomorrow | validate | lead-time error; hours error; hours error | pickup-rules.test.ts | Pass |
| TEST-K03 | AC-102, AC-105 | Unit | `undefined`, `null`; "tomorrow", "2026-13-01T10:00", 42 | validate | ASAP for the first two; format error for the others | pickup-rules.test.ts | Pass |
| TEST-K04 | AC-101 | Unit | now = 17:50 Bangkok; pickup 18:00 (10 min later) | validate | lead-time error (hours pass, lead time fails) | pickup-rules.test.ts | Pass |
| TEST-PT01 | AC-100, AC-104 | API | alice; next valid slot computed from the clock | `POST /api/orders` with `pickupAt` | 201, `pickupAsap: false`, DB `pickupAt` equals the slot; detail and list return it | server/tests/api/pickup.api.test.ts | Pass |
| TEST-PT02 | AC-101, AC-105 | API | pickup 07:59 Bangkok tomorrow; 18:01 tomorrow; now + 5 min; "tomorrow" | submit each | 422 `fields.pickupAt` with the right message; order, line and history counts unchanged | pickup.api.test.ts | Pass |
| TEST-PT03 | AC-102, AC-104 | API | no `pickupAt` | submit | 201, `pickupAsap: true`, `pickupAt` = `createdAt`; seeded orders are ASAP | pickup.api.test.ts | Pass |
| TEST-PT04 | AC-103 | API | three Submitted orders inserted with pickup 11:00, ASAP 09:00, 10:00 on a future day | operator queue | the three appear in the order 09:00, 10:00, 11:00 | pickup.api.test.ts | Pass |
| UI-K01 | AC-100 | UI | Menu with cart (mocked) | choose "Choose a time", fill the date/time, place order | `ordersApi.create` called with an ISO `pickupAt`; ASAP sends none | client/tests/Menu.test.tsx | Pass |
| E2E-K01 | AC-100, AC-104 | E2E | alice | order with a chosen time in the browser; olivia opens the queue | the detail and the queue show the pickup time | e2e/sprint3.spec.ts | Pass |

## F-13 Order history search and filter

| Test | AC | Level | Precondition / input | Action | Expected result | File | Result |
|---|---|---|---|---|---|---|---|
| TEST-F01 | AC-121 | Unit | `from=2026-11-25`, `to=2026-11-25` | `parseOrderFilters` | `createdAt >= 2026-11-24T17:00Z` and `< 2026-11-25T17:00Z` | server/tests/unit/order-filters.test.ts | Pass |
| TEST-F02 | AC-123 | Unit | `status=DELIVERED`, `from=2026-02-30`, `to=25/11/2026`, from > to, empty values | parse | field errors; empty values = no filter | order-filters.test.ts | Pass |
| TEST-SF01 | AC-120 | API | alice with cancelled and other orders | `GET /api/orders?status=CANCELLED` | only CANCELLED, newest first, total = DB count for alice | server/tests/api/order-search.api.test.ts | Pass |
| TEST-SF02 | AC-121, AC-122 | API | alice orders with `createdAt` set to 24/11 12:00, 25/11 23:30 and 26/11 00:10 Bangkok | filter by 25/11; status + dates; from only; to only | exactly the expected orders each time | order-search.api.test.ts | Pass |
| TEST-SF03 | AC-123 | API | — | invalid status and dates | 422 with field messages | order-search.api.test.ts | Pass |
| TEST-SF04 | AC-124 | API | bob; olivia | filters that match alice's orders; operator call | bob never gets alice's orders; olivia 403 | order-search.api.test.ts | Pass |
| UI-F01 | AC-120, AC-123 | UI | My orders (mocked) | choose status Cancelled + Apply; Clear | `list` called with the filters, then without; empty state "No orders match these filters." | client/tests/MyOrders.test.tsx | Pass |

## F-12 Sales summary and dashboard

| Test | AC | Level | Precondition / input | Action | Expected result | File | Result |
|---|---|---|---|---|---|---|---|
| TEST-SS01 | AC-110 | API | 2 picked-up orders (6500, 11000), 1 cancelled paid, 1 Ready on one day | `GET /api/operator/sales?date=` | completedOrders 2, revenueSatang 17500 | server/tests/api/sales.api.test.ts | Pass |
| TEST-SS02 | AC-111 | API | price changed after pickup | summary | uses line snapshots | sales.api.test.ts | Pass |
| TEST-SS03 | AC-112 | API | 7 items sold | summary | top 5 by quantity, ties by name | sales.api.test.ts | Pass |
| TEST-SS04 | AC-113, AC-115 | API | empty day; `date=2026-02-30`; alice; no cookie | summary | zeros; 422; 403; 401 | sales.api.test.ts | Pass |
| TEST-SS05 | AC-114 | API | today's orders in several statuses | `GET /api/operator/dashboard` | 7 keys, counts = DB counts | sales.api.test.ts | Pass |
| UI-SS01 | AC-114 | UI | dashboard (mocked) | click the "2 Ready orders today" card *(name revised for NFR-08: it now starts with the visible text)* | queue filter set to READY | client/tests/OperatorQueue.test.tsx | Pass |
| E2E-SS01 | AC-110 | E2E | an order picked up in the browser | olivia opens Sales | completed orders and revenue include it | e2e/sprint3.spec.ts | Pass |

## F-14 Accessibility and performance

| Test | AC | Level | Precondition / input | Action | Expected result | File | Result |
|---|---|---|---|---|---|---|---|
| E2E-A01 | AC-130 | E2E | seeded data, orders in lists; reduced motion (final colours, no mid-transition frame) | `@axe-core/playwright`, tags WCAG 2.0/2.1 A and AA, on Login, Menu with cart, My orders, Order detail, Order queue, Menu management, Sales | 0 serious/critical violations; screenshots and `axe-summary.json` in `artifacts/sprint-3/accessibility/` | e2e/accessibility.spec.ts | Pass (after the fix below) |
| E2E-A02 | AC-131 | E2E | alice, olivia | Tab / Enter / Space only: log in, add two items, place the order, open it from My orders, log out; operator logs in and accepts it | journey completes with no mouse event; focused buttons show a visible focus ring | e2e/accessibility.spec.ts | Pass |
| TEST-PERF01 | AC-132 | API (perf) | seeded test DB; a dedicated customer created and removed by the test; 3 untimed warm-up orders | 100 sequential `POST /api/orders`, 3 lines each, timed with `performance.now()` | all 201 with 3 lines and stored; p95 < 500 ms (nearest-rank); p50/p95/max printed | server/tests/perf/order-submit.perf.test.ts | Pass — local: p50 18.1 ms, p95 23.0 ms, max 39.6 ms; CI (PR #79, 03/12): p50 7.1 ms, p95 8.8 ms, max 9.2 ms |

**Accessibility finding and fix (NFR-08).** First run of E2E-A01: 1 serious violation, `label-content-name-mismatch` (WCAG 2.5.3 Label in Name) on the 7 dashboard cards of the Order queue: the `aria-label` "Show Ready orders (2 today)" did not contain the visible text "2 Ready", so a speech-input user saying "click 2 Ready" could not activate it. Fix: the `aria-label` is removed and the name comes from the visible text plus a visually hidden " orders today" ("2 Ready orders today"). No other serious or critical violation on the 7 screens. E2E-A02 passed on the first run.

## Defects found during final verification

| ID | Found by | Severity | Behaviour | Test written first | Status |
|---|---|---|---|---|---|
| DEF-F01 | E2E-SS01 in local runs (slower machine than CI), then on CI in the first run of PR #78 (03/12/2026) | Medium — wrong list shown, no data loss; the next action on a hidden order gets 409 | Order queue: (1) a reply for the previous filter that arrives last replaces the rows of the new filter ("No ready orders" while 1 order is Ready); (2) an action that finishes after a filter change reloads the filter that was selected when it started | UI-D01, UI-D02 | Fixed 03/12 (Issue #77, PR #80): only the latest request updates the list, and reloads use the filter selected now; UI-D01, UI-D02 and E2E-SS01 Pass |
| DEF-F02 | UAT team EN-036 (Yanis Amrane, Simeon Audouit), final UAT on v1.0.0-rc1, 04/12/2026 — Issue #83 | High — with more than 10 orders in a status, the operator cannot see or act on orders 11 and later | Order queue: the API returns 10 orders per page with `pagination`, but the screen shows page 1 only and has no Previous/Next | UI-D03, UI-D04, E2E-D02 | Fixed 05/12 (Issue #83, PR #84): Previous / Next with "Page X of Y · N orders"; a filter change returns to page 1; an emptied page falls back to the last page. **Re-tested PASS by EN-036 on v1.0.0-rc2 (4f49625), 05/12/2026 23:56** |

| Test | AC | Level | Precondition / input | Action | Expected result | File | Result |
|---|---|---|---|---|---|---|---|
| UI-D01 | AC-30 (DEF-F01) | UI | `list("SUBMITTED")` and `list("READY")` mocked with promises the test resolves | switch the filter to Ready; resolve the READY reply, then the older SUBMITTED reply | the READY rows stay; the SUBMITTED order never appears | client/tests/OperatorQueue.test.tsx | Pass (failed before the fix) |
| UI-D02 | AC-31 (DEF-F01) | UI | Accept mocked with a promise the test resolves | click Accept, switch the filter to Ready, then let the accept finish | the success message appears, the reload asks for READY and the READY rows stay | client/tests/OperatorQueue.test.tsx | Pass (failed before the fix) |
| UI-D03 | AC-30 (DEF-F02) | UI | `list` mocked: page 1 has 10 orders, page 2 has 1 (11 in total) | open the queue, click Next page | "Page 1 of 2", Previous disabled; after Next: the 11th order with its Accept button, "Page 2 of 2", Next disabled; `list("SUBMITTED", 2)` called | client/tests/OperatorQueue.test.tsx | Pass (failed before the fix) |
| UI-D04 | DEF-F02 | UI | same mock | go to page 2, then change the status filter | the queue asks for the new status, page 1 | client/tests/OperatorQueue.test.tsx | Pass (failed before the fix) |
| E2E-D02 | AC-30 (DEF-F02) | E2E | carol places 11 ASAP orders through the API; olivia signs in | page with Next to the last page, accept the newest order | "Page 1 of N · M orders" matches the database; the newest order is on the last page and can be accepted | e2e/sprint3.spec.ts | Pass (failed before the fix) |

## TD-1 Order limits published by the server (debt from Lab 7)

Regression for BR-03 (CR-01): the client stops keeping its own copy of `MAX_QTY` and the note length; it reads them from `GET /api/menu`. TEST-O05 and UI-02 stay unchanged and must still pass.

| Test | AC | Level | Precondition / input | Action | Expected result | File | Result |
|---|---|---|---|---|---|---|---|
| TEST-M02 | AC-15 (BR-03) | API | alice, seeded menu | `GET /api/menu`, then an order with `limits.maxQty + 1` | `limits` = `{minQty: 1, maxQty: 5, maxLines: 20, noteMax: 200}`; the order over the published maximum gets 422 | server/tests/api/menu.api.test.ts | Pass |
| UI-T01 | AC-15 | UI | Menu (mocked) whose response says `maxQty: 3`, `noteMax: 50` | add Iced Latte, press + twice | stepper stops at 3, + and Add disabled, note input `maxLength` 50 | client/tests/Menu.test.tsx | Pass |

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-26 | Test design for F-11, F-12, F-13 and F-14 (accessibility, performance), before implementation |
| 1.1 | 2026-11-27 | Results: F-11, F-12, F-13 Pass on the release candidate; F-14 (a11y, performance) still Planned. |
| 1.2 | 2026-12-03 | TD-1 regression tests TEST-M02 and UI-T01 designed (written first, failing), then Pass with the fix; TEST-O05 and UI-02 still Pass. |
| 1.3 | 2026-12-03 | TEST-PERF01 written and run (NFR-10): Pass, p95 23.0 ms locally. DEF-F01 recorded with its failing tests UI-D01 and UI-D02, then fixed the same day; E2E-SS01 now waits for each step's own confirmation. |
| 1.4 | 2026-12-03 | E2E-A01 and E2E-A02 written (NFR-08). After the dashboard-card fix (WCAG 2.5.3), E2E-A01, E2E-A02 and UI-SS01 (card name revised) Pass. |
| 1.5 | 2026-12-05 | DEF-F02 (UAT finding, Issue #83) recorded with its failing tests UI-D03, UI-D04 and E2E-D02, then fixed: the three tests Pass. |
| 1.6 | 2026-12-06 | Final results for v1.0.0: TEST-PERF01 CI values, DEF-F01 merge date corrected to 03/12, DEF-F02 re-test PASS by the UAT team. |
