# Sprint 3 Test Report

**Project:** Campus Lost and Found Portal (Team 24)
**Author:** Ceren Torun (`@ccerentrn`), QA Engineer
**Date:** 13 December 2026
**Related documents:** `docs/testing/test-plan.md`, `docs/nfr/openapi-lint-report.md`
**Build tested:** `develop` branch snapshot of 13 December 2026, Node v20.20.2

## 1. Automated tests

Command: `cd backend && npm test` (Jest + Supertest, `--coverage`).

| Item | Result |
|---|---|
| Test suites | 16 passed, 0 failed |
| Tests | 237 passed, 0 failed |
| Statements | 93.33% |
| Branches | 86.63% |
| Functions | 97.27% |
| Lines | 93.72% |
| Required threshold | 50% (statements, lines, functions) → **met** |

Lowest modules (for the Final sprint): `src/mail/index.js` (75% statements), `src/auth/admin-users.js` (79.5%), `src/moderation/index.js` (81.9%).

- CI run link: `<PASTE THE GITHUB ACTIONS RUN LINK HERE>`
- Coverage screenshot: `docs/testing/coverage.png` (`<ADD THE SCREENSHOT FROM THE ACTIONS LOG>`)

## 2. Manual end-to-end test (test plan section 8)

**Method:** The backend was started with `npm start` on a fresh SQLite database with the demo seed. The scenario was executed with `curl` against `http://localhost:8080/api/v1`. This run was executed with AI assistance (Claude); the results below were taken from the actual server responses. The browser pages were NOT clicked through in this run (see section 3).

| # | Plan step | Check | Expected | Actual | Result |
|---|---|---|---|---|---|
| 1 | 1 | Register without kvkkConsent | 400 | 400 | Pass |
| 2 | 1 | Register valid student | 201, role STUDENT | 201, STUDENT | Pass |
| 3 | 1 | Register same e-mail again | 409 | 409 | Pass |
| 4 | 1 | Login with wrong password | 401 | 401 | Pass |
| 5 | 1 | GET /users/me without token / with token | 401 / 200 without hash | 401 / 200 without hash | Pass |
| 6 | 2 | Create FOUND listing with handoverPoint | 201 | 201 | Pass |
| 7 | 2 | Create FOUND listing without handoverPoint | 400 | 400 | Pass |
| 8 | 3 | Search `?q=keychain` (lower case) | finds "Silver Keychain" | 1 result | Pass |
| 9 | 3 | Filter `?categoryId=4` | only that category | 1 result | Pass |
| 10 | 3 | `dateFrom` later than `dateTo` | 400 | 400 | Pass |
| 11 | 4 | Claim without token | 401 | 401 | Pass |
| 12 | 4 | Claim with empty message | 400 | 400 | Pass |
| 13 | 4 | Claim on own listing | 403 | 403 | Pass |
| 14 | 4 | Claim on missing listing | 404 | 404 | Pass |
| 15 | 4 | Claim on LOST listing | 409 | 409 | Pass |
| 16 | 4 | Valid claim with message and proof | 201, PENDING | 201, PENDING | Pass |
| 17 | 4 | Listing status after claim | CLAIM_PENDING | CLAIM_PENDING | Pass |
| 18 | 4 | Second claim by same user | 409 | 409 | Pass |
| 19 | 4 | Claim by another user on CLAIM_PENDING listing | 409 | 409 | Pass |
| 20 | 5 | Owner reads incoming claims (message and proof visible) | 200 | 200 | Pass |
| 21 | 5 | Staff reads claims | 200 | 200 | Pass |
| 22 | 9 | Unrelated student reads claims | 403 | 403 | Pass |
| 23 | 6 | Student tries to decide a claim | 403 | 403 | Pass |
| 24 | 6 | Staff rejects without note | 400 | 400 | Pass |
| 25 | 6 | Staff approves | 200, APPROVED | 200, APPROVED | Pass |
| 26 | 6 | Listing status after approval | CLAIMED | CLAIMED | Pass |
| 27 | 6 | Second decision on same claim | 409 | 409 | Pass |
| 28 | 7 | Handover without receiverName | 400 | 400 | Pass |
| 29 | 7 | Handover on approved claim | 201 | 201 | Pass |
| 30 | 7 | Second handover | 409 | 409 | Pass |
| 31 | 7 | Listing status after handover | RETURNED | RETURNED | Pass |
| 32 | 8 | Audit log as student | 403 | 403 | Pass |
| 33 | 8 | Audit log as moderator | 200, ITEM_STATUS, CLAIM_DECISION, HANDOVER entries | 200, 3 entries | Pass |
| 34 | 8 | DELETE on audit log | 404 | 404 | Pass |
| 35 | – | Owner closes OPEN listing | 200, CLOSED | 200, CLOSED | Pass |
| 36 | – | Update another user's listing | 403 | 403 | Pass |

**Totals:** 36 checks, 36 Pass, 0 Fail.

## 3. Browser check of the frontend pages

All nine pages (`index`, `login`, `claim-form`, `my-claims`, `incoming-claims`, `staff-claims`, `handover`, `audit-log`, `admin`) are served by the backend and returned HTTP 200. Opening them in a browser was not part of the run above.

| Page | Opened in browser | Result |
|---|---|---|
| login.html | `<yes/no>` | `<Pass/Fail>` |
| claim-form.html | `<yes/no>` | `<Pass/Fail>` |
| my-claims.html | `<yes/no>` | `<Pass/Fail>` |

<!-- Ceren: fill this table after you try the pages yourself. Delete the whole section 3 table if you do not test them, and keep the HTTP 200 sentence above. -->

## 4. OpenAPI lint

Spectral (`spectral:oas`) on `api/openapi.yaml` v0.2.0: 0 errors, 1 warning (`info-contact`). Details: `docs/nfr/openapi-lint-report.md`.

## 5. Not tested

- Photo upload (415 / 413) and moderator item removal through the API or UI.
- Category and user management through the UI.
- Real e-mail delivery (unit tests use a fake transport).
- Docker.

## 6. Known defects

None found in this run. No `bug` issue was opened.

## 7. Known limitation

Role changes and suspensions take effect for existing tokens only after the token (1 hour) expires.
