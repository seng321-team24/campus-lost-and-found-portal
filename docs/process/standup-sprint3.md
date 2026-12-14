# Sprint 3 Stand-up Notes – Team 24

| | |
|---|---|
| **Course / team** | SENG 321 – Team 24 |
| **Project** | Campus Lost and Found Portal |
| **Sprint** | Sprint 3 (5 – 14 December 2026, deadline 14 December 2026) |
| **Owner** | Tuğba Kezban Çay (K2, Scrum Master) |
| **Format** | Asynchronous written status updates: who did what, what is next, any blockers |
| **Channel** | WhatsApp group (asynchronous written communication) |
| **Participants** | All five team members took part in the process over the sprint: İrem Köse (K1), Tuğba Kezban Çay (K2), Aslıhan Kaçmaz (K3), Ceren Torun (K4), Berra Bayındır (K5) |
| **Project board** | [GitHub Projects – Team 24 board](https://github.com/orgs/seng321-team24/projects/1/views/1) |
| **Last updated** | 14 December 2026 |

The stand-up dates below are based on the progress recorded on GitHub; they do not mean that a separate live meeting was held on each date or that every member posted on every date. Each entry summarises the progress recorded on GitHub (commits on `develop`, issues, pull requests and reviews) up to that date. Issue, pull request and review dates are in UTC; commit dates are author dates.

Repository: https://github.com/seng321-team24/campus-lost-and-found-portal

---

## Stand-up 1 – 6 December 2026 (start of Sprint 3)

**Channel:** WhatsApp group (asynchronous written communication)

| Member | Done (GitHub evidence) | Next | Blockers |
|---|---|---|---|
| İrem (K1) | – (auth work starts after the skeleton is merged) | Register / login / JWT and mail service | Waiting for the backend skeleton |
| Tuğba (K2) | Reviewed and **approved** the skeleton [PR #104](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/104), ADR-005 [PR #106](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/106) and OpenAPI PR-A [PR #108](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/108) | Item creation `POST /items` | Item tests need tokens from K1's auth module |
| Aslıhan (K3) | Backend skeleton [#103](https://github.com/seng321-team24/campus-lost-and-found-portal/issues/103) → PR #104 **merged**; ADR-005 (#105 → PR #106) and OpenAPI PR-A (#107 → PR #108) **merged**; first commits for discovery (#109) and categories (#111) | Get discovery PR #110 (opened 5 Dec) and categories PR #112 (opened 6 Dec) reviewed | – |
| Ceren (K4) | Approved Berra's CI [PR #100](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/100), permissions [PR #102](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/102) and claim decision [PR #114](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/114) | Test plan | Claim code needs item creation (K2) |
| Berra (K5) | CI pipeline (#99 → PR #100), permissions module (#101 → PR #102), claim decision logic (#113 → PR #114), all **merged** | M5 endpoints and pages | – |

**Notes:** The CI pipeline (`.github/workflows/ci.yml`) and the skeleton were merged on 6 December, so all later PRs run on CI.

---

## Stand-up 2 – 8 December 2026

**Channel:** WhatsApp group (asynchronous written communication)

| Member | Done (GitHub evidence) | Next | Blockers |
|---|---|---|---|
| İrem (K1) | Opened auth [PR #118](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/118), mail [PR #120](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/120), tests [PR #122](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/122) and frontend auth pages [PR #124](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/124) (7 Dec) | Fix the review comments | Berra **requested changes** on PRs #118, #120, #122 and #124 (7 Dec) |
| Tuğba (K2) | Item creation (#115) – commit `7a63825`, [PR #125](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/125) opened; edit / close / delete (#116) – commit `73ea150`, [PR #126](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/126) opened | Photo upload and my listings | PRs wait for K1's auth PR (token helpers) and for review |
| Aslıhan (K3) | Discovery PR #110 and categories PR #112 open | – | Waiting for review |
| Ceren (K4) | – | Test plan | Claim code needs items and auth |
| Berra (K5) | Reviewed İrem's four PRs (changes requested) | M5 moderation endpoints | – |

**Blocker list:** Auth (K1) is on the critical path: K2, K4 and K5 tests need `authenticate` / `makeUser` from it.

---

## Stand-up 3 – 11 December 2026

**Channel:** WhatsApp group (asynchronous written communication)

| Member | Done (GitHub evidence) | Next | Blockers |
|---|---|---|---|
| İrem (K1) | Fixed review comments (10 Dec, auth / admin-users / mail tests); closed PR #122 without merge (10 Dec); Berra **approved** PRs #118, #120, #124 (11 Dec) | Merge auth, mail and frontend PRs | – |
| Tuğba (K2) | Moderator removal and validation fix `e8a6fb8` (#116); M2 pages `a9acd28`; photo upload and my listings `c9fe206` – [PR #132](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/132) opened | Get PRs #125, #126, #132 reviewed | PRs #125 / #126 still not reviewed |
| Aslıhan (K3) | – | Discovery / categories fixes | PRs #110 / #112 still open |
| Ceren (K4) | Opened test plan [PR #133](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/133) (commit `cd68c4a`) | Claim create / list / pages | – |
| Berra (K5) | M5 endpoints (#128 → [PR #129](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/129)), M5 pages (#130 → [PR #131](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/131)) | Dockerfile, README | – |

**Notes:** No commits were pushed on 9 December.

---

## Stand-up 4 – 12 December 2026 (feature freeze week)

**Channel:** WhatsApp group (asynchronous written communication)

| Member | Done (GitHub evidence) | Next | Blockers |
|---|---|---|---|
| İrem (K1) | PRs #118, #120, #124 **merged**; English UI [PR #138](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/138) and tests [PR #139](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/139) **merged** (PR #122 closed and replaced by #139) | SRS / backlog alignment | – |
| Tuğba (K2) | Opened issue [#140](https://github.com/seng321-team24/campus-lost-and-found-portal/issues/140) for photo upload and my listings (linked to PR #132) | Answer review on #125, #126, #132 | Waiting for review (İrem) |
| Aslıhan (K3) | – | OpenAPI PR-B, docs sync | PRs #110 / #112 not merged |
| Ceren (K4) | – | Claim PRs | Waiting for items (K2) to be merged |
| Berra (K5) | PRs #129, #131 **merged**; Dockerfile + README [PR #136](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/136) and RETURNED docs [PR #142](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/142) **merged**; [PR #134](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/134) was opened in the wrong direction (`develop` → `feature/128-m5-moderation`) and merged | Release | – |

---

## Stand-up 5 – 13 December 2026

**Channel:** WhatsApp group (asynchronous written communication)

| Member | Done (GitHub evidence) | Next | Blockers |
|---|---|---|---|
| İrem (K1) | Approved Tuğba's PRs #125, #126, #132; main SRS update [PR #157](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/157) **merged** | Backlog / traceability update | – |
| Tuğba (K2) | PRs #125, #126, #132 **merged**; M2 state diagram [PR #145](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/145) **merged**; approved #110, #112, #133, #150, #152 | Stand-up notes, retro, CONTRIBUTIONS | – |
| Aslıhan (K3) | Discovery PR #110 and categories PR #112 **merged**; OpenAPI PR-B [PR #150](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/150) and docs sync [PR #152](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/152) **merged**; reviewed Ceren's PRs | Architecture sync (#159) | – |
| Ceren (K4) | Test plan PR #133 **merged**; claim create [PR #144](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/144), claim lists [PR #148](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/148) (after changes requested) and claim pages [PR #153](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/153) **merged**; opened issues [#154](https://github.com/seng321-team24/campus-lost-and-found-portal/issues/154), [#156](https://github.com/seng321-team24/campus-lost-and-found-portal/issues/156) and test report PRs [#155](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/155), [#158](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/158) (evening); Aslıhan approved #155 and requested changes on #158 | Merge the test report | – |
| Berra (K5) | Approved Tuğba's PR #145 and İrem's PR #157 | `sprint-3` release | Release waits for the last PRs |

**Notes:** 32 commits (author date) were made on 13 December, the highest of the sprint (see Retrospective).

---

## Stand-up 6 – 14 December 2026 (delivery day)

**Channel:** WhatsApp group (asynchronous written communication)

| Member | Done (GitHub evidence) | Next | Blockers |
|---|---|---|---|
| İrem (K1) | SRS traceability + backlog [PR #161](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/161) and final SRS / backlog sync [PR #166](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/166) **merged** | – | – |
| Tuğba (K2) | Approved [PR #160](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/160) and [PR #167](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/167); prepared this file, the retrospective and the Sprint 3 CONTRIBUTIONS section; opened [PR #170](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/170) (RACI and M2 UML), approved by Berra | Merge #170 | – |
| Aslıhan (K3) | Architecture / API sync PR #160 **merged**; reviewed #158 (approved after changes requested), #163 (changes requested, then **approved** at 19:21 UTC); opened issue [#165](https://github.com/seng321-team24/campus-lost-and-found-portal/issues/165) and merged [PR #167](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/167) (OpenAPI text, ADR-001 to ADR-004 status) | – | – |
| Ceren (K4) | Test report PRs [#155](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/155), [#158](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/158) **merged** (evening); clean-up PR [#163](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/163) **merged**; [#164](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/164) **closed without merge**; issues #143, #147, #154, #162 closed; opened issue [#169](https://github.com/seng321-team24/campus-lost-and-found-portal/issues/169) and [PR #171](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/171) (docs review fixes) | Merge #171 | – |
| Berra (K5) | Approved İrem's [PR #161](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/161) and [PR #166](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/166); closed issue #141; deployment clean-up [PR #168](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/168) **merged**; approved Tuğba's PR #170 | `develop` → `main`, `sprint-3` tag / release, ZIP | `sprint-3` tag / release not created yet (checked 20:40 UTC) |

**CI / coverage check (14 Dec):** latest CI run on `develop` succeeded; locally `cd backend && npx jest --coverage` gives 16 suites, 237 tests passed, 93.3 % statement coverage.
