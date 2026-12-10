# Sprint 3 — Engineering Contracts and Status

> Version 1.1 — status and remaining-work plan added for Deliverable 2 (release candidate `v0.3.0-rc1`). Version 1.0: contracts for **all remaining baseline features**, written and reviewed before Sprint 3 implementation (Issues #57–#60).
> Sprint goal: pickup times, sales summary and dashboard, order search, accessibility and performance checks, regression and defect fixes, final release by 13 December 2026.
> Baseline: Sprint 2 release `v0.2.0` on `main`.

| Contract | Feature | Requirements | AC | Issue | Plan at Deliverable 2 |
|---|---|---|---|---|---|
| [F-11-pickup-time.md](F-11-pickup-time.md) | F-11 Pickup time | FR-15, BR-14 | AC-100–AC-105 | #57 | implement and test **before 29/11** |
| [F-13-order-search.md](F-13-order-search.md) | F-13 Order history search and filter | FR-17 | AC-120–AC-124 | #59 | implement and test **before 29/11** |
| [F-12-sales-dashboard.md](F-12-sales-dashboard.md) | F-12 Sales summary and operator dashboard | FR-16, FR-19, BR-16 | AC-110–AC-115 | #58 | implement and test **before 29/11** |
| [F-14-accessibility-performance.md](F-14-accessibility-performance.md) | F-14 Accessibility and performance | NFR-08, NFR-10 | AC-130–AC-132 | #60 | contract now, checks after 29/11 |
| [sts.md](sts.md) | Software Test Specification for all Sprint 3 AC | — | AC-100–AC-132 | — | |

## Status at Deliverable 2 (29/11/2026)

| Feature / item | Planned | In progress | Implemented | Tested (CI) | Accepted (release on `main`) |
|---|---|---|---|---|---|
| F-11 Pickup time (AC-100–105) | ✓ | ✓ | ✓ | ✓ RED `ed49bf4` → GREEN `ab60692` | ✓ `v0.3.0-rc1` (release candidate) |
| F-13 Order search (AC-120–124) | ✓ | ✓ | ✓ | ✓ RED `919765e` → GREEN `5d02f0f` | ✓ `v0.3.0-rc1` |
| F-12 Sales and dashboard (AC-110–115) | ✓ | ✓ | ✓ | ✓ RED `6d00afc` → GREEN `97b2df3` (+ test fix `a9058db`) | ✓ `v0.3.0-rc1` |
| F-14 Accessibility (AC-130, AC-131) | ✓ | — | partly (labels, roles, keyboard-usable controls since Sprint 1) | ✗ no axe run yet | ✗ |
| F-14 Performance (AC-132) | ✓ | — | — | ✗ | ✗ |
| UAT re-test of Sprint 2–3 journeys | ✓ | — | — | — | ✗ |
| Final video and final release `v1.0.0` | ✓ | — | — | — | ✗ |

## Final status (06/12/2026)

| Feature / item | Planned | Implemented | Tested (CI) | Accepted |
|---|---|---|---|---|
| F-11 Pickup time | ✓ | ✓ | ✓ | ✓ UAT-F03 PASS (v1.0.0-rc1) |
| F-12 Sales and dashboard | ✓ | ✓ | ✓ | ✓ UAT-F10 PASS |
| F-13 Order search | ✓ | ✓ | ✓ | ✓ UAT-F09 PASS |
| F-14 Accessibility (AC-130, AC-131) | ✓ | ✓ (one finding fixed) | ✓ E2E-A01 RED → GREEN, E2E-A02 (PR #81) | ✓ in v1.0.0-rc1/rc2 |
| F-14 Performance (AC-132) | ✓ | ✓ | ✓ TEST-PERF01, CI p95 8.8 ms (PR #79) | ✓ |
| TD-1 order limits from the server | ✓ | ✓ | ✓ TEST-M02, UI-T01 RED → GREEN (PR #78) | ✓ UAT-F02 PASS |
| DEF-F01, DEF-F02 | — | fixed | ✓ RED → GREEN (PR #80, PR #84) | ✓ DEF-F02 re-tested PASS by the UAT team |
| Final UAT by EN-036 | ✓ | — | — | ✓ 12/12 PASS on v1.0.0-rc1 + re-test PASS on v1.0.0-rc2 |
| Final video and `v1.0.0` | ✓ | in progress | — | after this documentation |

## Remaining-work plan to 13 December 2026 (as planned at Deliverable 2, with results)

The final examination period is 1–11 December, so the product workflows are finished before 29/11; what remains is bounded verification work, mostly scheduled before or between exams.

| Feature or defect | Current status | Remaining action | Owner and target |
|---|---|---|---|
| F-14 / NFR-10 (AC-132) | **done 03/12** (Issue #75, PR #79): TEST-PERF01 Pass, p95 23.0 ms locally and 8.8 ms in CI (target < 500 ms) | — | FAHS Rémy · 30/11/2026 |
| F-14 / NFR-08 (AC-130, AC-131) | **done 03/12** (Issue #76, PR #81): E2E-A01 and E2E-A02 Pass; 1 serious finding (dashboard cards, WCAG 2.5.3) fixed with a failing test first | — | DARWICHE Maxime · 03/12/2026 |
| TD-1 (Lab 7): `MAX_QTY` defined in server and client | **done 03/12** (Issue #74, PR #78): `GET /api/menu` returns `limits`, the cart reads them; TEST-M02 + UI-T01 added, TEST-O05/UI-02 still Pass | — | FAHS Rémy · 30/11/2026 |
| UAT re-test with EN-036 (YQueFue) | **done**: final UAT on v1.0.0-rc1 (04–05/12) 12/12 PASS, 1 finding outside the pack (DEF-F02); re-test of DEF-F02 on v1.0.0-rc2 PASS (05/12) | — | FAHS Rémy + DARWICHE Maxime · invite 30/11, results by 06/12/2026 |
| Defects found by UAT or the checks above | DEF-F01 (Order queue showed the rows of the previous filter, found by E2E-SS01): **fixed 03/12** with UI-D01/UI-D02 written first (Issue #77, PR #80). DEF-F02 (UAT finding by EN-036 on v1.0.0-rc1: Order queue limited to the first 10 orders, Issue #83): **fixed 05/12** with UI-D03, UI-D04 and E2E-D02 written first (PR #84), re-tested PASS by EN-036 on v1.0.0-rc2 | triage within 24 h; fix with a failing test first; re-test | both · until 10/12/2026 |
| Final video (≤ 4 min, confirmed by the instructor) | not started | script from the E2E journeys; record customer + operator flows on the live URL | DARWICHE Maxime · 11/12/2026 |
| Final release `v1.0.0` | `v1.0.0-rc2` deployed (4f49625) and accepted by UAT; release notes in [release-final.md](release-final.md) | release PR with this documentation (Closes #60), tag `v1.0.0`, deploy, live checks, final report | FAHS Rémy · 12/12/2026 |

## Baseline revisions recorded with these contracts

| ID | Revision | Rationale | Approved |
|---|---|---|---|
| D-09 (SRS v1.2) | Pickup time is optional: "As soon as possible" (default) or a chosen time; BR-14 applies to a chosen time. | Ordering must keep working outside opening hours as in Sprints 1–2 (and the existing tests); FR-15 is about letting the customer choose, not forcing a time. | Team review of this PR |
| AC-30 (F-06 v1.2) | Queue order "oldest first" becomes "earliest pickup first (ASAP orders by submission time)". | FR-15 asks for orders sorted by pickup time; for ASAP orders the result is unchanged. | Team review of this PR |

## Sprint 3 Definition of Done

Same as the Sprint 2 DoD ([../sprint-2/README.md](../sprint-2/README.md)), plus:
- time-dependent rules are tested with a fixed clock (unit) and with a clock-independent API test;
- the release candidate is deployed on GCP, its revision matched to the tag, commit and CI run, and checked on the live URL.

## Version history

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-11-26 | Contracts and STS for F-11, F-12, F-13, F-14 (a11y/perf); D-09 and AC-30 revisions | Rémy |
| 1.1 | 2026-11-27 | Status table and remaining-work plan for Deliverable 2 | Rémy |
| 1.2 | 2026-12-06 | Final status: F-14, TD-1, DEF-F01/F02 done, final UAT accepted; release notes for v1.0.0 | Rémy |
