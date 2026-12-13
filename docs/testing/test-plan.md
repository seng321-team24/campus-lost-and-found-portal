# Test Plan – Sprint 3

**Project:** Campus Lost and Found Portal (Team 24)
**Owner:** Ceren Torun (@ccerentrn), QA Engineer
**Status:** Sprint 3 draft
**Source of truth:** `api/openapi.yaml` and the contract decisions in the Sprint 3 task plan
**Related documents:** `docs/srs/00-main.md` (verification column), `docs/nfr/00-main.md`, `docs/testing/sprint-3-test-report.md` (written at the end of the sprint)

---

## 1. Objectives
1. Prove that the MVP core journey works: register → create listing → search → claim → decision → handover.
2. Prove the Sprint 3 mandatory items: GitHub Actions CI is green and unit test coverage is at least 50% (statements, lines, functions).
3. Prove the role rules: every protected endpoint rejects missing tokens (401) and wrong roles (403).
4. Keep defects visible: every defect becomes a GitHub issue with the `bug` label.

## 2. Scope
| In scope | Out of scope (Final sprint) |
|---|---|
| All backend endpoints listed in section 6 | PostgreSQL, Docker-based tests |
| Frontend pages: manual smoke test only | Automated browser (UI) tests |
| Role and permission rules | Load and performance tests (planned in NFR documents) |
| Error body format `{ code, message, details? }` | Real SMTP delivery (a fake transport is used) |

## 3. Test levels and tools
| Level | What | Tool | Where |
|---|---|---|---|
| Unit | Pure functions: `can()`, mappers, validation, decision and claim rules | Jest | `backend/tests/*.test.js` |
| API integration | Endpoint + database together (fresh in-memory SQLite per test) | Jest + Supertest | `backend/tests/*.test.js` |
| Manual end-to-end | Core journey in the browser with the demo accounts | Browser | Section 8 |
| Contract check | `api/openapi.yaml` is valid and matches the code | Spectral | `docs/nfr/openapi-lint-report.md` |
| Continuous integration | Every push and pull request runs `npm test` | GitHub Actions | `.github/workflows/ci.yml` |

## 4. Test environment and data
- Node.js 20 LTS, `cd backend && npm install && npm test`.
- Each test creates its own database with `createDb()` (in memory), so tests do not influence each other.
- Users are created with `makeUser(db, role)` from `backend/tests/helpers.js`; it returns `{ user, token }`.
- Listings and claims are inserted directly with SQL when the endpoint under test is not the one that creates them.
- Demo accounts for manual tests (password `Passw0rd!`): `moderator@campus.edu`, `staff@campus.edu`, `ayse@campus.edu`, `mehmet@campus.edu`.
- Default categories (Electronics, Documents, Clothing, Keys, Other) are created by `createDb()`.

## 5. Rules every module test must follow
1. Every user story has at least one test.
2. Every module has at least 8 unit/integration tests, all green.
3. Tests live in the same pull request as the code they test.
4. Error responses are checked for the status code and the `code` field (`UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `UNSUPPORTED_MEDIA_TYPE`, `PAYLOAD_TOO_LARGE`).
5. Roles are checked through `can()` / `requirePermission()` only; tests also cover the allowed and denied roles.

## 6. Role-based test matrix
Expected status per caller. "Owner" means the owner of the listing. A dash means the case is not applicable.

| Endpoint | No token | STUDENT | Owner | STAFF | MODERATOR |
|---|---|---|---|---|---|
| `POST /auth/register` | 201 / 400 / 409 | – | – | – | – |
| `POST /auth/login` | 200 / 401 / 403 (suspended) | – | – | – | – |
| `GET /users/me` | 401 | 200 | 200 | 200 | 200 |
| `GET /items`, `GET /items/{id}`, `GET /categories` | 200 | 200 | 200 | 200 | 200 |
| `POST /items` | 401 | 201 / 400 | 201 | 201 | 201 |
| `PUT /items/{id}` | 401 | 403 | 200 / 400 / 409 | 403 | 403 |
| `DELETE /items/{id}` | 401 | 403 | 204 (no reason) | 403 | 204 with `reason`, 400 without |
| `POST /items/{id}/photo` | 401 | 403 | 201 / 413 / 415 | 403 | 403 |
| `GET /users/me/items` | 401 | 200 | 200 | 200 | 200 |
| `POST /items/{id}/claims` | 401 | 201 / 400 / 409 | 403 (own listing) | 201 / 409 | 201 / 409 |
| `GET /users/me/claims` | 401 | 200 | 200 | 200 | 200 |
| `GET /items/{id}/claims` | 401 | 403 | 200 | 200 | 200 |
| `POST /claims/{id}/decision` | 401 | 403 | 403 | 200 / 400 / 409 | 200 / 400 / 409 |
| `POST /claims/{id}/handover` | 401 | 403 | 403 | 201 / 400 / 409 | 201 / 400 / 409 |
| `GET /admin/audit-logs` | 401 | 403 | 403 | 403 | 200 |
| `POST /categories`, `PATCH /categories/{id}` | 401 | 403 | 403 | 403 | 201 / 200 / 400 / 409 |
| `GET /admin/users`, `PATCH /admin/users/{id}` | 401 | 403 | 403 | 403 | 200 / 400 / 404 |

## 7. Test plan per module
| Module | Stories | Owner | Minimum tests | Key cases |
|---|---|---|---|---|
| M1 Identity | US-01, US-02, US-50 | İrem | 8 (+4 user admin) | Register ok, duplicate e-mail 409, missing `kvkkConsent` 400, bad e-mail 400, login ok, wrong password 401, `/users/me` 401 and 200 without password hash |
| M1 Mail | US-41, US-42 | İrem | 4 | Queue row, SENT, FAILED after 3 attempts, failing transport does not break the caller |
| M2 Listings | US-03, 04, 09, 10, 30, 31, 32, 24 | Tuğba | 10 | Create ok, empty title 400, FOUND without `handoverPoint` 400, not owner 403, missing 404, close only when OPEN (409 when CLAIM_PENDING), photo 415 / 413, moderator delete needs reason + audit |
| M3 Discovery | US-05, 06, 07, 08, 40, 25 | Aslıhan | 10 | Empty list, paging, case-insensitive `q`, category filter, combined filters, `dateFrom > dateTo` 400, detail 404, no personal data in detail, category 403 / 409 / audit |
| M4 Claims | US-11 … US-18 | Ceren | 12 (planned 22) | See section 7.1 |
| M5 Decision | US-20, 21, 22, 23, 27 | Berra | 12 | No token 401, student 403 and database unchanged, approve → CLAIMED, reject needs note, second decision 409, one audit row per action, handover rules, audit log filters |
| Shared | – | Berra / Aslıhan | 3 | `can()` for every rule, health route, unknown route 404 |

### 7.1 M4 claim tests (traceability)
| Story | Requirement | Test file | Case |
|---|---|---|---|
| US-11 | FR-M4-01 | `claims-create.test.js` | Creates PENDING claim, item becomes CLAIM_PENDING, one audit record |
| US-12 | FR-M4-02 | `claims-create.test.js` | Empty message 400, message > 500 400, proof > 500 400, proof optional |
| US-13 | FR-M4-03 | `claims-create.test.js` | Own listing 403 |
| US-14 | FR-M4-04 | `claims-create.test.js` | Second claim 409, LOST item 409, item not OPEN 409, other user on CLAIM_PENDING 409 |
| US-15 | FR-M4-05 | `claims-lists.test.js` | Status shown in my claims |
| US-16 | FR-M4-06 | `claims-lists.test.js` | Only own claims, empty list, 401 without token |
| US-17 | FR-M4-07 | `claims-lists.test.js` | Owner, STAFF and MODERATOR see claims, 404 for missing listing |
| US-18 | FR-M4-07 | `claims-lists.test.js` | Unrelated student and another claimant get 403 without claim data |

## 8. Manual end-to-end scenario (once per sprint, before the release)
1. Register a new student (with KVKK consent) and log in.
2. Create a FOUND listing with a hand-over point (second account: `ayse@campus.edu`).
3. Search the listing by keyword and by category.
4. Log in as `mehmet@campus.edu`, open the listing, submit a claim with message and proof.
5. As the listing owner, open "Incoming claims" and check message and proof are visible.
6. Log in as `staff@campus.edu`, approve the claim; check the listing is CLAIMED.
7. Record the hand-over; check the listing is RETURNED.
8. Log in as `moderator@campus.edu`, open the audit log and find the entries for steps 4–7.
9. Log in as an unrelated student and confirm the claims of the listing are not visible (403).
Record result (pass/fail), date, and tester in the test report.

## 9. Coverage and CI
- `package.json` fails `npm test` when statements, lines or functions are below 50%.
- Check on the latest `develop` run in the Actions tab: the coverage table row `All files` must show `% Stmts` and `% Lines` of at least 50.
- A red CI run blocks the merge. The author fixes it the same day.
- Low-coverage modules are reported to their owners. Easy wins: `permissions.js`, validation functions, 401/403/404 cases, `mappers.js`, `errors.js`.

## 10. Defect handling
1. Open a GitHub issue with the `bug` label: title in English, steps to reproduce, expected and actual result, screenshot or log.
2. Assign it to the module owner and add it to the board.
3. Severity: **Blocker** (core journey or CI broken), **Major** (feature wrong), **Minor** (cosmetic).
4. Blockers are fixed before the feature freeze; they are listed in the test report if still open.

## 11. Schedule (delivery on Monday, 14 December 2026)
| Date | Activity |
|---|---|
| Now – 9 Dec | Test plan merged; each PR reviewed for tests; claim endpoints and tests merged |
| 9 Dec (cut line) | Unmerged SHOULD/COULD stories move to Final |
| 11 Dec (feature freeze) | Bug fixing only |
| 12 Dec | Coverage check, OpenAPI lint report refresh, manual end-to-end run |
| 13 Dec | `sprint-3-test-report.md` and `coverage.png` merged |
| 14 Dec | Delivery |

## 12. Entry and exit criteria
- **Entry:** skeleton, CI, `authenticate`, `makeUser` and `permissions.js` are on `develop`.
- **Exit:** all MUST stories have passing tests, CI is green on `develop`, coverage is at least 50%, no open Blocker defects, the manual scenario passed.

## 13. Risks
| Risk | Mitigation |
|---|---|
| Dependencies (`better-sqlite3`) do not install | Use Node 20; compare with the CI log |
| Tests depend on another module that is not merged yet | Insert test data with SQL instead of calling that module |
| Coverage stays under 50% | Review PRs for missing tests every day |
| OpenAPI and code drift apart | Lint after PR-A and PR-B and compare field names with the mappers |
