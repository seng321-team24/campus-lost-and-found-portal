# Sprint 3 Test Report

**Project:** Campus Lost and Found Portal (Team 24)
**Author:** Ceren Torun (@ccerentrn), QA Engineer
**Date:** 13 December 2026
**Related documents:** `docs/testing/test-plan.md`, `api/openapi.yaml`, `docs/nfr/00-main.md`

---

## 1. Summary

| Item | Result |
|---|---|
| Test suites | 16 passed, 16 total |
| Tests | 237 passed, 237 total |
| Coverage, all files | Statements 93.33%, Branches 86.63%, Functions 97.27%, Lines 93.72% |
| Required threshold (Sprint 3) | 50% statements, lines and functions: **met** |
| CI pipeline | GitHub Actions, workflow `CI`, job "Build and test (Node 20)" |

The numbers come from the log of the CI step "Run unit tests with coverage" (Jest with `--coverage`). Screenshots of that log are stored in this folder (see section 6).

**CI page:** https://github.com/seng321-team24/campus-lost-and-found-portal/actions
**Run checked:** <https://github.com/seng321-team24/campus-lost-and-found-portal/actions/runs/49145370545/job/151179680098>

## 2. How the tests were run
- Node.js 20, `cd backend && npm ci && npm test` (Jest + Supertest).
- Every test uses a fresh in-memory SQLite database created with `createDb()`.
- Users and tokens are created with `makeUser(db, role)`; listings and claims are inserted with SQL when the endpoint under test does not create them.
- `package.json` fails the run if statements, lines or functions fall below 50%.

## 3. Coverage per module
Values are `% Statements | % Branches | % Functions | % Lines` from the CI log.

| Module | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| **All files** | 93.33 | 86.63 | 97.27 | 93.72 |
| `src` (app, audit, db, errors, mappers, permissions, seed) | 99.01 | 93.02 | 100 | 100 |
| `src/auth` (M1) | 87.03 | 82.71 | 90 | 86.91 |
| `src/claims` (M4) | 91.13 | 80.95 | 100 | 96.87 |
| `src/discovery` (M3) | 97.75 | 96.42 | 100 | 97.5 |
| `src/items` (M2) | 98.51 | 97.91 | 100 | 98.78 |
| `src/mail` (M1, notifications) | 75 | 46.66 | 50 | 75 |
| `src/moderation` (M5) | 84.55 | 71.77 | 100 | 85.38 |

Observations:
- Every module is above the 50% threshold for statements and lines. `src/mail` has the lowest values (functions exactly 50%, branches 46.66%); its uncovered lines are 4–17 of `index.js`. The module owner (İrem) should be informed.
- `src/claims/service.js` has uncovered lines 50–51. These are the defensive fallback that handles a duplicate insert caused by two requests at the same moment; the normal duplicate case (409) is covered by a test.

## 4. M4 (ownership claims) tests
Two suites cover the claim module. Each user story US-11 to US-18 has at least one test.

| Suite | Tests | Covers |
|---|---|---|
| `claims-create.test.js` | 12 | US-11 to US-14: create claim, item becomes CLAIM_PENDING, audit record, empty/too long message and proof (400), unknown listing (404), own listing (403), second claim (409), LOST listing (409), not-OPEN listing (409), no token (401) |
| `claims-lists.test.js` | 10 | US-15 to US-18: own claims only, empty list, owner / STAFF / MODERATOR see claims, unrelated user and other claimant get 403 without claim data, unknown listing (404), no token (401) |

The claim business rules (validation, own-listing check, duplicate check, status checks, transaction with rollback) were also checked outside the test suite with an SQLite harness before the first CI run (31 checks, all passed).

## 5. Manual end-to-end scenario
The scenario from section 8 of the test plan (register → listing → search → claim → decision → handover → audit log) is recorded here.

| Step | Result |
|---|---|
| 1–9 of the scenario | Not run |

Change this table only after the scenario was really executed in the browser, with the date and tester.

## 6. Evidence
- `docs/testing/coverage.png`: CI log of the coverage table (`All files` and per-module rows).
- `docs/testing/test-summary.png`: CI log lines `Test Suites: 16 passed, 16 total` and `Tests: 237 passed, 237 total`.

## 7. Defects and incidents
- Defects are tracked as GitHub issues with the `bug` label (list: Issues → label `bug`).
- During the sprint one CI failure was caused by a test file placed in the wrong folder (`backend/src/claims/backend/tests/`); Jest could not load it. It was found in code review, moved to `backend/tests/`, and CI turned green.

## 8. OpenAPI lint
The lint report is `docs/nfr/openapi-lint-report.md`. It is created only after Spectral has been run on the final `api/openapi.yaml`.

## 9. Known limitations
- Frontend pages are checked manually only; there are no automated browser tests (planned for the Final sprint).
- Role and suspension changes take effect when the current token (1 hour) expires (a known limitation of the Sprint 3 design).
- Performance and load tests from the NFR documents are not run in Sprint 3.
