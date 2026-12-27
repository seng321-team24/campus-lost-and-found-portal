# Final Test Report

**Project:** Campus Lost and Found Portal (Team 24)
**Author:** Ceren Torun (`@ccerentrn`), QA Engineer
**Date:** 27 December 2026
**Build tested:** `develop` branch, CI run linked in section 1
**Related documents:** `docs/testing/test-plan.md`, `docs/testing/sprint-3-test-report.md`, `docs/nfr/openapi-lint-report.md`, `e2e/README.md`

---

## 1. Summary

| Item | Result |
|---|---|
| Jest test suites | 18 passed, 18 total |
| Jest tests | 246 passed, 246 total (26 unit, 220 integration) |
| End-to-end tests | 17 passed, 17 total (`e2e/e2e.test.js`) |
| All automated tests | 263 (246 Jest + 17 E2E) |
| Coverage, all files (CI, Jest) | Statements 93.3%, Branches 86.63%, Functions 97.27%, Lines 93.69% |
| Required threshold | 50% statements, lines and functions: **met** |
| OpenAPI lint (Spectral, `spectral:oas`) | 0 errors, 0 warnings |

CI evidence:
- CI run (Jest and coverage): https://github.com/seng321-team24/campus-lost-and-found-portal/actions/runs/52090471912/job/161067830195
- E2E: run manually against Docker Compose (section 4); it is not part of the CI workflow at the time of writing.

## 2. Test inventory

| Level | Files | Tests | What they check |
|---|---|---|---|
| Unit | `units.test.js`, `permissions.test.js`, `mail.test.js`, `decide.test.js` | 26 | mappers, errors, audit helper, role rules `can()`, mail outbox with a fake transport, claim decision logic |
| Integration (API + database) | 14 files, listed below | 220 | endpoints through HTTP with Supertest and a fresh in-memory SQLite database per test |
| End-to-end | `e2e/e2e.test.js` | 17 | full journey and error paths against a running application |

Integration tests per module:

| Module | File | Tests |
|---|---|---|
| M1 Identity | `auth.test.js`, `admin-users.test.js` | 8 + 4 |
| M2 Listings | `item-create.test.js`, `item-update.test.js`, `item-photo-mine.test.js`, `item-extra.test.js`, `integration/m2-listings.integration.test.js` | 14 + 16 + 23 + 82 + 4 |
| M3 Discovery | `discovery.test.js`, `categories.test.js` | 16 + 15 |
| M4 Claims | `claims-create.test.js`, `claims-lists.test.js`, `claims-flow.test.js` | 12 + 10 + 5 |
| M5 Decision and audit | `moderation.test.js` | 9 |
| Shared | `health.test.js` | 2 |

Every module has at least 3 integration tests. The classification into levels is the QA classification: tests that call endpoints through HTTP are counted as integration tests, tests that call functions directly are counted as unit tests.

## 3. Coverage per module (Jest, CI)

Values are `% Statements | % Branches | % Functions | % Lines`.

| Module | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| **All files** | 93.3 | 86.63 | 97.27 | 93.69 |
| `src` (app, audit, db, errors, mappers, permissions, seed) | 98.98 | 93.02 | 100 | 100 |
| `src/auth` (M1) | 87.03 | 82.71 | 90 | 86.91 |
| `src/claims` (M4) | 91.13 | 80.95 | 100 | 96.87 |
| `src/discovery` (M3) | 97.75 | 96.42 | 100 | 97.5 |
| `src/items` (M2) | 98.51 | 97.91 | 100 | 98.78 |
| `src/mail` (M1) | 75 | 46.66 | 50 | 75 |
| `src/moderation` (M5) | 84.55 | 71.77 | 100 | 85.38 |

The numbers are copied from the log of the CI run linked in section 1 (step "Run unit tests with coverage").

Lowest values: `src/mail` (functions 50%, branches 46.66%), because real SMTP delivery is replaced by a fake transport in tests. This is accepted and documented.

## 4. End-to-end test

**Scenario (file `e2e/e2e.test.js`, configured with `BASE_URL`):**

| # | Test | Result |
|---|---|---|
| 1 | Application is healthy | Passed |
| 2 | Finder and claimant register with KVKK consent and log in | Passed |
| 3 | Staff and moderator demo accounts log in | Passed |
| 4 | Finder creates a FOUND listing (status OPEN) | Passed |
| 5 | Listing is found by keyword, no personal data exposed | Passed |
| 6 | Claimant submits a claim: PENDING, listing CLAIM_PENDING | Passed |
| 7 | Claimant sees the claim in "my claims" | Passed |
| 8 | Listing owner sees the incoming claim and its message | Passed |
| 9 | Staff approves: claim APPROVED, listing CLAIMED | Passed |
| 10 | Staff records the hand-over: listing RETURNED | Passed |
| 11 | Moderator finds CLAIM_DECISION and HANDOVER in the audit log | Passed |
| 12 | Setup of the error-path users and listing | Passed |
| 13 | Claim on own listing returns 403 | Passed |
| 14 | Second claim by the same user returns 409 | Passed |
| 15 | Student cannot decide (403), no token gets 401 | Passed |
| 16 | Reject without note returns 400, claim stays PENDING | Passed |
| 17 | Student cannot read the audit log (403) | Passed |

**Run:**

| Environment | Command | Result |
|---|---|---|
| Docker Compose on the QA machine (Windows, Docker Desktop); the application also opened in the browser at http://localhost:8080 | `docker compose up --build -d`, then `set "BASE_URL=http://localhost:8080" && node --test --test-reporter=spec e2e/e2e.test.js`, then `docker compose down` | 17 passed, 0 failed, 0 skipped (27 Dec 2026) |

## 5. API contract

`api/openapi.yaml` (v0.2.0, 21 operations) was checked with Spectral 6.17.1 and the `spectral:oas` ruleset: 0 errors, 0 warnings. Details: `docs/nfr/openapi-lint-report.md`.

## 6. Defects found and fixed

| # | Found by | Defect | Fix |
|---|---|---|---|
| 1 | Code review (Aslıhan) | Claim-list test file was placed in `backend/src/claims/backend/tests/`; Jest could not load it and CI failed on PR #148 | File moved to `backend/tests/`; CI green, PR merged |
| 2 | QA (Ceren) | `incoming-claims.html` was created in `frontend/frontend/` instead of `frontend/` | File moved before the PR was merged (PR #153) |
| 3 | QA (Ceren) | M4 SRS and diagrams used field names and status values that differ from the implemented API | M4 documents aligned with the code and OpenAPI (PR #163) |
| 4 | Spectral (QA) | `info-contact` warning in `api/openapi.yaml` | `info.contact` added; Spectral reports no findings |
| 5 | QA review | E2E test failed with an invalid URL when `BASE_URL` had a trailing space, which happens with the Windows cmd form `set BASE_URL=... && ...` | `BASE_URL` is trimmed in `e2e/e2e.test.js` and the README example uses quotes (follow-up pull request `fix: trim BASE_URL in E2E test`) |

Add here every issue that carries the `bug` label on GitHub (title, issue link, fixing PR). Open defects at the time of writing: see the GitHub issues with the `bug` label that are still open.

## 7. Limitations

- Frontend pages have no automated browser tests. They are covered indirectly by the E2E test through the same API calls. A Playwright suite is future work.
- The E2E test relies on the demo accounts created by `DEMO_SEED=1`.
- Performance and load tests described in the NFR documents were not executed.
- Role and suspension changes take effect when the current token (1 hour) expires (known design limitation).
