# Final Sprint (Sprint 4) Retrospective – Team 24

| | |
|---|---|
| **Course / team** | SENG 321 – Team 24 |
| **Project** | Campus Lost and Found Portal |
| **Sprint** | Final / Sprint 4 (23 – 27 December 2026) |
| **Facilitator** | Tuğba Kezban Çay (K2, Scrum Master) |
| **Format** | Asynchronous written retrospective in the team WhatsApp group |
| **Team** | İrem Köse (K1), Tuğba Kezban Çay (K2), Aslıhan Kaçmaz (K3), Ceren Torun (K4), Berra Bayındır (K5) |
| **Written answers received from** | Tuğba Kezban Çay (K2), Aslıhan Kaçmaz (K3, first two questions), Ceren Torun (K4), Berra Bayındır (K5) |
| **Project board** | [GitHub Projects – Team 24 board](https://github.com/orgs/seng321-team24/projects/1/views/1) |
| **Last updated** | 27 December 2026 |

The figures below are taken from GitHub and from a local test run, checked on 27 December 2026, 20:40 (Istanbul time), `develop` @ `fbaa572`. The SonarQube scans (final: `fb4e51c`) and the acceptance test (`a1abc28`) were made on the commits named in their reports, both before the shared stylesheet of PR #217 was merged.

## Final sprint in numbers

| Item | Value | Source |
|---|---|---|
| Commits on `develop` (23–27 Dec, merge commits excluded) | 31 (Berra 11, Aslıhan 8, Tuğba 8, Ceren 4) | `git log origin/develop --no-merges --date=short`, author date from 23 Dec |
| Pull requests opened (#179 – #218) | 23: 22 merged, 1 open (#210). One of them (#195) only merged `develop` into a feature branch | GitHub pull requests |
| Issues opened (#177 – #216) | 19: 17 closed, 2 open (#204, #209). #184 was a duplicate of #178 | GitHub issues |
| Reviews | Every merged PR had an approving review from a teammate; 16 of 22 reviewed PRs were approved within 24 hours | PR review history |
| Unit + integration tests | 255 passed in 20 suites (final test report: 246 Jest tests, 26 unit + 220 integration, on an earlier commit) | `cd backend && npm ci && npx jest --coverage` |
| Statement coverage | 93.43 % (goal ≥ 50 %) | same run |
| E2E test | 17 of 17 passed in `e2e/e2e.test.js` against Docker Compose (PRs #190, #212); runs in CI as the "E2E (Docker Compose)" job since PR #214 | `e2e/README.md`, `docs/testing/final-test-report.md` |
| Docker | `docker compose up --build` (PR #179); the CI "Docker Compose smoke test" (PR #181) and "E2E (Docker Compose)" (PR #214) jobs are green on `develop`. Acceptance test through the web pages: 33 of 34 checks passed in an automated, scripted browser run in a cloud container; the unmodified `docker compose up --build` (S2) did not pass there because of the container's network proxy, and passed in GitHub CI on the same commit | `.github/workflows/ci.yml`, `docs/testing/acceptance-results.md` |
| SonarQube (baseline → final) | Baseline: quality gate Passed, Reliability C (5 Medium issues), Security A, Maintainability A, debt ratio 0.0 %, duplications 7.5 %; fixes in PRs #205, #206, #208; final: quality gate Passed, Security/Reliability/Maintainability A, 0 open issues, debt ratio 0.0 %, duplications 7.5 % | `docs/testing/sonarqube-report.md` |
| Release | Planned: `develop` → `main` merge without squash, `v1.0.0` tag and GitHub Release by Berra Bayındır (K5) after the last PRs are merged; not created yet at the time of this check | GitHub Releases |

Commits per day (author date, merge commits excluded): 23 Dec 7 · 24 Dec 3 · 25 Dec 1 · 26 Dec 0 · 27 Dec 20.

## Follow-up of the Sprint 3 action items

| # | Sprint 3 action | Done? | Evidence |
|---|---|---|---|
| 1 | First PR in the first half of the sprint, small PRs | Done | First PRs (#179, #181, #183) opened on day 1 (23 Dec) |
| 2 | Review assigned PRs within 24 hours | Partly | 16 of 22 reviewed PRs approved within 24 hours; #183 waited about 3.5 days, #185–#187 about 2 days |
| 3 | Feature freeze in the last 3 days | Mostly | No new application features in this sprint by plan (tests, Docker, CI and documentation); one style change, the shared UI stylesheet (#217), was opened and merged on the delivery day |
| 4 | `feature/<issue-no>-<short-name>` branches, clear commit messages, `Closes #…` | Partly | Most branches follow the rule; exceptions: `feature/<193-lint-report`, `eature/211-final-report`, `fix/207-admin-label`, `docs/readme-final`, `feature/m2-integration-tests` |
| 5 | Test report, release tag and CONTRIBUTIONS 2 days before delivery | Not done | CONTRIBUTIONS Final section merged 1 day before delivery (PR #187, 26 Dec); final test report merged on the delivery day (PR #212, 27 Dec); the `v1.0.0` tag was not created yet at the time of this check |
| 6 | Stand-ups at least 3 times a week, recorded the same day | Not recorded | No Final sprint stand-up notes in `docs/process/` |
| 7 | Close issues through PRs (`Closes #…`) | Mostly | 18 of 22 Final sprint PRs contain `Closes #…` (without it: #186, #188, #205, #206; #195 was only a branch sync) |

## What went well

Written answers were received from Tuğba Kezban Çay, Aslıhan Kaçmaz, Ceren Torun and Berra Bayındır (Aslıhan answered the first two questions only); İrem Köse had not provided answers by the time of submission. All four answers name automated checks or reviews: Tuğba says that splitting the modules at the start let everyone move forward on their own part and that CI and the tests caught errors early; Berra names small, focused PRs with cross-reviews and the CI, Docker and E2E checks; Aslıhan says that cross-reviews caught problems before merge and that the documents now match the code. Aslıhan and Berra both name the SonarQube result: the 5 baseline findings were closed the same day and the final scan passed with A ratings and 0 issues. Ceren says that the product works end to end, that coverage is far above the 50 % goal, that reviews caught real problems, and that writing the OpenAPI contract first and keeping the role rules in one place kept the five modules compatible.

## What did not go well

From the answers of Tuğba, Aslıhan, Ceren and Berra: in all four answers work and checks piled up close to the deadline. Tuğba adds that in Sprint 3 the contribution texts were collected late, so the submission could only be uploaded at the last minute. Aslıhan names the late start of the SonarQube, UI and acceptance work, a demo that had to be recorded again, and the missing unit tests for the frontend JavaScript (0 % coverage). Berra names dependent PRs opened out of sequence (#181 before #179 was merged), which caused avoidable CI failures and an extra branch-sync PR (#195), and verification that relied on GitHub Actions because Docker was not run locally. Ceren names reviews that waited several days, Windows setup problems (Docker and a trailing space in `BASE_URL`), wrong branch and folder names, and issues that stayed open because the PR did not use `Closes #…`.

## What we would do differently

From the answers of Tuğba, Ceren and Berra (Aslıhan did not answer this question): all three would start earlier so that less is left to the end. Tuğba would set a shared finish date a few days before delivery, set up SonarQube at the start of the semester, open smaller PRs earlier and set a deadline for contribution texts two days before delivery. Berra would set up Docker Compose and the full CI/E2E pipeline earlier and sequence dependent PRs more strictly, leaving time for testing, SonarQube clean-up and rehearsals. Ceren would open the first small PR in the first days, review within 24 hours, check the setup on every machine and on both Windows and Linux, add the E2E test to CI as soon as the first full journey works, collect evidence during the sprint, and use one short checklist for branch names, commit messages and `Closes #…`.

## Member answers (written by each member)

| Member | What went well | What did not go well | What I would do differently |
|---|---|---|---|
| İrem Köse (K1) | Not provided by the time of submission. | Not provided by the time of submission. | Not provided by the time of submission. |
| Tuğba Kezban Çay (K2) | Because we split the modules at the start, everyone could move forward on their own part, and thanks to CI and the tests we caught errors early when we merged the parts. | In Sprint 3 the contribution texts were collected late, so I could upload the submission only at the last minute. In the Final sprint, too, most reviews and results were left to the last days. | I would set a shared finish date a few days before delivery, set up the SonarQube scan at the start of the semester and open smaller PRs earlier. I would also set a deadline for the contribution texts at least two days before delivery. |
| Aslıhan Kaçmaz (K3) | The baseline scan found 5 Reliability findings and we closed all of them the same day, so the final scan is Passed with A in Security, Reliability and Maintainability and 0 issues. Cross-reviews also caught problems before merge, and the documents now match the code. | We started SonarQube and the UI and acceptance work late, so a lot was squeezed into the last days and the demo had to be recorded again. The frontend JavaScript still has no unit tests (0% coverage, backend 90.3%). | Not provided by the time of submission. |
| Ceren Torun (K4) | The product works end to end: register, post a listing, search, claim, staff decision, hand-over and audit log. Coverage is far above the 50% goal, and every number in our reports comes from real CI or Docker output, so it can be checked.<br>Cross-review worked. Reviews caught real problems, for example a test file in the wrong folder that broke CI and documents that did not match the code.<br>Writing the OpenAPI contract first and keeping one place for role rules (`permissions.js`) kept the five modules compatible. | Work piled up near the deadlines. In Sprint 3 most commits and merges happened on the last two days, and some reviews waited several days, so the 24-hour review rule was not kept.<br>Setup and naming mistakes cost time. Docker needed a Windows feature that had to be enabled with administrator rights, and a trailing space in `BASE_URL` broke the E2E test on Windows. Some of my own branches and files had wrong names or folders (for example a branch name with `< >` and a page created in `frontend/frontend/`) and had to be fixed afterwards.<br>Some issues stayed open after their work was merged because the pull request did not use `Closes #...`. | Open the first small pull request in the first days of the sprint, review within 24 hours, and respect the feature freeze, so nothing waits for the last day.<br>Check the setup on every machine at the beginning (Node 20, Docker with WSL 2) and test the commands on Windows and Linux.<br>Add the E2E test to CI as soon as the first full journey works, and collect evidence (test counts, coverage, lint output) during the sprint instead of at the end.<br>Use one short checklist for branch names, commit messages and `Closes #...` in every pull request. |
| Berra Bayındır (K5) | Using small, focused PRs with cross-reviews kept the repository well organized, and automated CI, Docker and E2E checks caught integration issues early. We finished with a passing SonarQube Quality Gate (0 Security, 0 Maintainability and 0 Security Hotspots) and 90.3 % backend coverage (83.9 % overall). | Working on dependent PRs out of sequence (for example, opening PR #181 before PR #179 was merged) caused avoidable CI issues and required an extra branch-sync PR (#195). Because I did not run Docker locally, verification relied on GitHub Actions runs, and several PRs and final checks piled up close to the deadline. | I would set up Docker Compose and the full CI/E2E pipeline earlier instead of leaving them to the final sprint, and sequence dependent PRs more strictly so we have more buffer time for testing, SonarQube cleanup and presentation rehearsals. |

Ceren Torun (K4) also summarised what the team did in the Final sprint: "We turned the MVP into something that anyone can start with one command (`docker compose up --build`) and that is checked at three levels: 246 Jest tests (unit and API integration) with 93.3% statement coverage, a 17-test end-to-end journey that runs against the running app (also in Docker Compose), and an OpenAPI file that passes lint with no warnings. We also added Docker Compose and CI jobs, integration tests for every module, and finished the final documents, reports and presentation." The 246 tests and 93.3% are the values of the final test report; the later run is in the table "Final sprint in numbers".
