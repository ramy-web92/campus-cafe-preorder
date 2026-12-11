# Final release — v1.0.0

> Final product for the CPE 334 final delivery. Same code as `v1.0.0-rc2` (commit `4f49625`, release PR #85), accepted by the UAT team EN-036 "Y Que Fue". The `v1.0.0` release PR adds only this documentation and closes #60 (F-14). Tag **`v1.0.0`** on its merge commit, deployed by the "Deploy demo" run of that merge.

## Contents since v0.3.0-rc1 (Deliverable 2)

| Item | Issue | PR | Author | Reviewer | Release |
|---|---|---|---|---|---|
| TD-1: order limits published with `GET /api/menu`; the cart reads them | #74 | #78 | Rémy | Maxime | v1.0.0-rc1 |
| F-14 NFR-10: TEST-PERF01, 100 order submissions | #75 | #79 | Rémy | Maxime | v1.0.0-rc1 |
| DEF-F01: Order queue showed the rows of the previous filter | #77 | #80 | Rémy | Maxime | v1.0.0-rc1 |
| F-14 NFR-08: axe-core on 7 screens, keyboard-only journey, dashboard card names fixed | #76 | #81 | Maxime | Rémy | v1.0.0-rc1 |
| Release candidate 1 (staging → main) | — | #82 | Rémy | Maxime | tag `v1.0.0-rc1` (33d43c8) |
| DEF-F02 (UAT finding): Order queue pagination | #83 | #84 | Rémy | Maxime | v1.0.0-rc2 |
| Release candidate 2 (staging → main) | — | #85 | Rémy | Maxime | tag `v1.0.0-rc2` (4f49625) |
| Final documentation (this file, STS v1.6, traceability v2.1, Sprint 3 README v1.2) | #60 | this PR | Rémy | Maxime | tag `v1.0.0` |

Every code change was made test first: the RED commit was pushed alone and failed in CI, then the GREEN commit passed (NFR-10 is a measurement and has one commit).

## Build and test results (v1.0.0-rc2 code, CI of PR #85 and local)

| Suite | Command | Files | Passed | Failed |
|---|---|---|---|---|
| Server unit + API/DB integration + performance | `cd server && npm test` | 19 | 209 | 0 |
| Client UI components + production build | `cd client && npm test && npm run build` | 6 | 36 | 0 |
| End-to-end (browser → API → DB), including axe-core | `npm run test:e2e` | 6 | 18 | 0 |
| Production Docker image | CI step "Verify production Dockerfile build" | — | passed | — |

## Non-functional results

| NFR | Measure | Result |
|---|---|---|
| NFR-08 Accessibility | 0 serious/critical axe violations on Login, Menu with cart, My orders, Order detail, Order queue, Menu management, Sales; keyboard-only order journey with visible focus | Pass. First run found `label-content-name-mismatch` (serious, WCAG 2.5.3) on the 7 dashboard cards; fixed in PR #81 |
| NFR-10 Order submission | p95 < 500 ms over 100 sequential submissions | Pass: local p50 18.1 / p95 23.0 / max 39.6 ms; CI p50 7.1 / p95 8.8 / max 9.2 ms |
| NFR-09 Responsive (Sprint 2) | 360 / 768 / 1280 px without horizontal scroll | Pass (E2E-R01) |

## User acceptance testing (team EN-036)

| Session | Version | Pack | Result | Evidence |
|---|---|---|---|---|
| Final UAT | v1.0.0-rc1 / 33d43c8, 04–05/12/2026 | 12 cases UAT-F01–F12 (Sprints 1–3), 12 screenshots | **12/12 PASS**; 1 finding outside the pack (DEF-F02, Issue #83) | EN-036 report and screenshots (final report, appendix) |
| Re-test of #83 | v1.0.0-rc2 / 4f49625, 05/12/2026 23:56 | 4 steps: 11 orders, page through, accept the newest, filter resets to page 1 | **PASS** ("Page 1 of 2 · 17 orders" → "Page 2 of 2", ORD-20261205-0011 accepted, back on page 1) | EN-036 re-test report, screenshots R1–R3 |

Notes from the UAT team, accepted: their script cancelled three older Carol orders from the Lab 6 period (ORD-20261113-0001, ORD-20261118-0002, ORD-20261118-0003); they are not seed data and were not needed. They also advised changing the shared demo password, which was pasted in one of their chats; it will be rotated after grading (Secret Manager, then the migrate job), the data being synthetic.

## Defects found during final verification and UAT

| ID | Found by | Fix | Tests written first | Status |
|---|---|---|---|---|
| DEF-F01 | E2E-SS01 (local runs, then CI on PR #78) | only the latest request updates the queue; reloads use the current filter | UI-D01, UI-D02 | Fixed (PR #80) |
| DEF-F02 | UAT team EN-036 (Issue #83) | queue pagination with Previous / Next | UI-D03, UI-D04, E2E-D02 | Fixed (PR #84), re-tested PASS |

## Database changes since v0.3.0-rc1

None. No migration in this release.

## Known limitations

- Payment is simulated by design (no payment provider); "Paid" and "Refunded" are status flags.
- Pickup times are validated against the server clock; the cart shows the rule, and an invalid time is refused by the server with its message.
- The app does not display its version on screen; the deployed commit is the one in the latest "Deploy demo" run.
- No user-management screen: accounts come from the seed.

## Rollback

Run "Deploy demo" manually (workflow_dispatch) with `image_tag` = the full commit SHA of the previous image (`4f496252a5b4a4025151073aeaffc2d7d314cb49` for rc2, `33d43c8ff87f9f736e45433446fa607285aebe0e` for rc1), or move traffic to the previous revision in Cloud Run. No database change needs reverting.
