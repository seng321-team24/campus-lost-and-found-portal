# SonarQube Static Analysis and Technical Debt Report

**Project:** Campus Lost and Found Portal (Team 24)  
**Report owner:** Tuğba Kezban Çay (K2) · **Scans run by:** Aslıhan Kaçmaz (K3)  
**Date:** 27 December 2026  
**Related files:** [`sonar-project.properties`](../../sonar-project.properties) and [`docker-compose.sonarqube.yml`](../../docker-compose.sonarqube.yml) (both added in PR #199), [`final-test-report.md`](final-test-report.md) (PR #212)

## 1. Setup

| Item | Value |
|---|---|
| SonarQube version / edition | SonarQube Community Build v26.12 (baseline scan: v26.12.0.136340) |
| How it was run | Locally with Docker: `docker compose -f docker-compose.sonarqube.yml up -d` (SonarQube + PostgreSQL), then a scanner run from the repository root using `sonar-project.properties`. The exact scanner command was not recorded. |
| Analysed sources | `backend/src`, `frontend` (`sonar.sources`) |
| Excluded | `**/node_modules/**`, `uploads/**`, `**/coverage/**` (`sonar.exclusions`) |
| Tests | `backend/tests` (`sonar.tests`) |
| Coverage input | `backend/coverage/lcov.info` (`sonar.javascript.lcov.reportPaths`), produced by `cd backend && npm test` |
| Quality gate | The project's default quality gate; its name was not recorded. Both scans show **Passed**. |
| Baseline scan | 27 December 2026, 15:20 (Istanbul time), commit `ffb227b` on `develop` (after PR #190), before any fixes |
| Final scan | 27 December 2026, 17:24 (Istanbul time), commit `fb4e51c` on `develop` (after PR #206), after the fixes in PRs #205 and #206 |

Changes merged into `develop` after the final scan (PRs #208, #212, #214 and later) were not scanned. #208 only changes the label in `frontend/admin.html` (see section 4); #212 and #214 change documentation and the CI workflow, which are outside `sonar.sources`.

Both dashboards show the notice "The last analysis has warnings". Its content was not recorded.

## 2. Results: baseline vs final

All values are taken from the SonarQube dashboards (screenshots in section 6). Ratings: A (best) – E.

| Metric | Baseline (`ffb227b`) | Final (`fb4e51c`) | Change |
|---|---|---|---|
| Quality gate | **Passed** | **Passed** | – |
| Security (vulnerabilities) | **A**, 0 open issues | **A**, 0 open issues | – |
| Reliability (bugs) | **C**, 5 open issues (all Medium) | **A**, 0 open issues | C → A, 5 → 0 |
| Maintainability (code smells) | **A**, 0 open issues | **A**, 0 open issues | – |
| Security hotspots | 0 (A) | 0 (A) | – |
| Accepted issues | 0 | 0 | – |
| Open issues in total | 5 (40 min remediation effort) | 0 ("No Issues") | −5 |
| Technical debt ratio | 0.0 % ¹ | 0.0 % ¹ | – |
| Coverage (overall) | 83.5 % on 854 lines to cover | 83.9 % on 854 lines to cover | +0.4 pt |
| – `backend` | 89.9 % (58 uncovered lines, 75 uncovered conditions) | 90.3 % (58 uncovered lines, 70 uncovered conditions) | +0.4 pt |
| – `frontend` | 0.0 % (100 uncovered lines) | 0.0 % (100 uncovered lines) | – |
| Duplications | 7.5 % on 3.8k lines | 7.5 % on 3.8k lines | – |
| Jest tests used for coverage | 18 suites, 246 tests | 20 suites, 255 tests (re-checked on `fb4e51c`: all pass, 93.43 % statements) | +9 tests |

¹ The technical debt ratio is not shown on the screenshots. It is calculated only from maintainability issues (code smells); both scans have 0 of them, so the ratio is 0.0 %, as Aslıhan read on the Measures page at the baseline. The 40 min effort of the baseline belonged to the 5 reliability issues.

### Why Sonar's backend coverage differs from Jest

Both numbers come from the same Jest run, but they are calculated differently. Checked by re-running `npx jest --coverage` on `ffb227b` (246 tests: 93.3 % statements, 93.69 % lines, 86.63 % branches) and reading `backend/coverage/lcov.info`:

- Jest reports lines, statements and branches **separately**. SonarQube combines them into **one** figure: (covered lines + covered conditions) / (lines to cover + conditions). At the baseline 75 of 561 conditions were uncovered, the same number SonarQube shows, and these pull the combined value down.
- SonarQube counts executable lines with its own parser (754 lines to cover in `backend`, against 730 in the Jest report) and also counts files that Jest leaves out of coverage, such as `backend/src/server.js` (excluded with `!src/server.js` in `backend/package.json`). These extra lines count as uncovered.
- Baseline: (696 covered lines + 486 covered conditions) / (754 + 561) = 89.9 %.

The overall value (83.9 % at the final scan) is lower again because the 100 lines of browser JavaScript in `frontend/` have no unit tests. The team reports this figure as it is and did not exclude `frontend/` from the calculation. The course requirement (≥ 50 % unit-test coverage) is met by both measurements.

### Limitation of the Community edition

SonarQube Community Build does not scan for injection vulnerabilities such as SQL injection or cross-site scripting (XSS); both dashboards show this as "Limited security analysis". **Security A / 0 issues therefore does not mean the application is free of these vulnerabilities.** In this project all SQL goes through `better-sqlite3` prepared statements with `?` parameters; the search and audit-log filters build their `WHERE` part only from fixed strings and bind the user values as parameters (`backend/src/discovery/index.js`, `backend/src/moderation/index.js`).

## 3. Baseline findings

| # | Rule / issue | Type / severity | File and line | Effort | Fixed in |
|---|---|---|---|---|---|
| 1 | Simplify this regular expression to reduce its runtime (super-linear backtracking) | Reliability, Medium | `backend/src/auth/index.js` L7 (e-mail regex `EMAIL_RE`) | 20 min | PR #205 |
| 2 | Associate a valid label to this input field (WCAG 2 A) | Reliability, Medium | `frontend/admin.html` L20 | 5 min | PR #205 (then improved in PR #208) |
| 3 | A form label must be associated with a control and have accessible text ("Listing type") | Reliability, Medium | `frontend/create-item.html` L16 | 5 min | PR #206 |
| 4 | Associate a valid label to this input field (hidden `category-id` input) | Reliability, Medium | `frontend/create-item.html` L33 | 5 min | PR #206 |
| 5 | Associate a valid label to this input field (hidden `category-id` input) | Reliability, Medium | `frontend/edit-item.html` L31 | 5 min | PR #206 |

No findings in M3 (discovery / categories), in M5 (`backend/src/permissions.js`, `backend/src/moderation/`, `staff-claims.html`, `handover.html`, `audit-log.html`) or in the core files `app.js`, `db.js`, `errors.js`, `mappers.js`, `audit.js`.

## 4. Fixed issues

All fixes belong to issue #204 (SonarQube baseline findings); the follow-up in `admin.html` belongs to issue #207. The final scan (`fb4e51c`) shows 0 open issues, so all five findings are closed.

| # | Finding (section 3) | What was changed | Fixed by | PR |
|---|---|---|---|---|
| 1 | E-mail regex, `backend/src/auth/index.js` L7 | `EMAIL_RE` rewritten as `/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/`: the domain parts exclude the dot, so the dot is the only separator and the pattern cannot backtrack | Aslıhan Kaçmaz | #205 |
| 2 | Missing label, `frontend/admin.html` L20 | `aria-label="New category name"` added to the input (#205, included in the final scan). Afterwards #208 replaced it with a visible `<label for="cat-name">New category name</label>`; this later change was not scanned | Aslıhan Kaçmaz; Berra Bayındır | #205, #208 |
| 3 | "Listing type" label not linked to a control, `frontend/create-item.html` L16 | The free `<label>` became a `<span id="type-label">`, and the radio-button group got `role="radiogroup"` and `aria-labelledby="type-label"` (with a small style rule in `items.css`) | Tuğba Kezban Çay | #206 |
| 4 | Hidden `category-id` input without label, `frontend/create-item.html` L33 | `aria-label="Category ID"` added | Tuğba Kezban Çay | #206 |
| 5 | Hidden `category-id` input without label, `frontend/edit-item.html` L31 | `aria-label="Category ID"` added | Tuğba Kezban Çay | #206 |

PR #206 also translated one Turkish hint text in `create-item.html` to English.

## 5. Accepted technical debt

SonarQube shows no open or accepted issues after the final scan. The team accepted the following measured items for `v1.0.0`:

| # | Item | Where | Reason for accepting | Possible next step |
|---|---|---|---|---|
| 1 | Duplications 7.5 % (unchanged) | Whole code base (3.8k lines) | The fixes were not related to duplicated code, and removing the duplication would mean refactoring pages and modules close to the deadline | Move repeated frontend and validation code into shared helpers |
| 2 | Frontend coverage 0.0 % (100 lines) | `frontend/*.js` | The browser scripts have no unit tests; the user journey is covered by the 17 end-to-end tests (`e2e/e2e.test.js`) and the backend by Jest | Add browser-side unit tests or UI E2E tests (e.g. Playwright) |

Other notes from a read-only code review (23 Dec 2026) that SonarQube does not report: `npm audit --omit=dev` reported 1 high-severity advisory in a dependency (multer 1.x, fixed in 2.x); `backend/src/auth/middleware.js` falls back to a built-in `JWT_SECRET` when the variable is not set (Docker Compose sets a demo value, a real deployment must set its own secret); the shared demo password in `backend/src/seed.js` is intentional for the demo.

## 6. Screenshots

| Scan | Overview | Coverage | Issues |
|---|---|---|---|
| Baseline (`ffb227b`, 15:20) | ![Baseline overview](sonar/baseline-overview.jpeg) | ![Baseline coverage](sonar/baseline-coverage.jpeg) | ![Baseline issues](sonar/baseline-issues.jpeg) |
| Final (`fb4e51c`, 17:24) | ![Final overview](sonar/final-overview.jpeg) | ![Final coverage](sonar/final-coverage.jpeg) | ![Final issues](sonar/final-issues.jpeg) |

## 7. Summary

The quality gate passed in both scans. At the baseline the only open issues were five Medium reliability findings (one regular expression in the auth module and four missing form labels in the frontend, about 40 minutes of work in total). PRs #205 and #206 fixed all of them, so the final scan has **0 open issues** and an **A rating for security, reliability and maintainability**, with a technical debt ratio of 0.0 %. Coverage rose from 83.5 % to 83.9 % overall (backend 89.9 % → 90.3 %, frontend still 0.0 %), and duplications stayed at 7.5 %, which the team accepted together with the missing frontend unit tests. Because the Community edition does not check for injection vulnerabilities, these results are not a security guarantee.
