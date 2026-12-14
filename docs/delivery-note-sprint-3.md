# Sprint 3 Delivery Note – Team 24

| | |
|---|---|
| **Course / team** | SENG 321 – Team 24 |
| **Project** | Campus Lost and Found Portal |
| **Sprint** | Sprint 3 – first working MVP (deadline 14 December 2026) |
| **Repository** | https://github.com/seng321-team24/campus-lost-and-found-portal |
| **Release** | **Pending:** `sprint-3` tag on `main` (to be created by Berra) |
| **Delivered commit** | **Pending:** the commit the `sprint-3` tag will point to. |
| **ZIP source** | **Pending:** `main` at the `sprint-3` tag (team Git-Flow policy). |
| **Submitted by** | **Pending:** Berra Bayındır (K5, DevOps Engineer) on Microsoft Teams |
| **Working system** | Runs locally with Node.js 20 (`cd backend && npm install && npm start`, then `http://localhost:8080/index.html`) or with the root `Dockerfile`; see [README](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/README.md). No hosted deployment in Sprint 3. |

## Team and roles
| ID | Name | GitHub | Role | Sprint 3 module |
|---|---|---|---|---|
| K1 | İrem Köse | irem-ks | Product Owner | M1 Identity: register / login (JWT), mail service, user management, auth pages |
| K2 | Tuğba Kezban Çay | tugbacay21 | Scrum Master | M2 Listing management and pages; board, stand-ups, retrospective, CONTRIBUTIONS |
| K3 | Aslıhan Kaçmaz | Aslhnnkcmaaz | Architect | Backend skeleton; M3 Discovery and categories; OpenAPI, ADR, C4 sync |
| K4 | Ceren Torun | ccerentrn | QA Engineer | M4 Claims and pages; test plan and test report |
| K5 | Berra Bayındır | BerraB1 | DevOps Engineer | CI, permissions; M5 decision, handover, audit log and pages; Dockerfile; release |

Issue, PR, commit and review links per member: see [CONTRIBUTIONS.md](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/CONTRIBUTIONS.md) (Sprint 3 section). Roles and RACI: [team-roles-raci.md](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/team-roles-raci.md) (Sprint 3 update).

## MVP scope

| Module | Delivered functionality | Frontend pages |
|---|---|---|
| M1 Identity | Register, login (JWT), profile, user management (admin), mail / notification service | `register.html`, `login.html`, `profile.html`, `admin.html` |
| M2 Listings | Create lost / found listings, edit, close, delete, photo upload (JPEG/PNG, max 5 MB), my listings, moderator removal | `create-item.html`, `edit-item.html`, `my-items.html` |
| M3 Discovery | List, search, filter, listing detail; category management | `index.html`, `item.html` |
| M4 Claims | Create claim with rules, my claims, incoming claims | `claim-form.html`, `my-claims.html`, `incoming-claims.html` |
| M5 Approval and admin | Claim decision, handover (`RETURNED`), audit log | `staff-claims.html`, `handover.html`, `audit-log.html` |

## Quality evidence

| Item | Evidence |
|---|---|
| CI pipeline | GitHub Actions workflow [`.github/workflows/ci.yml`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/.github/workflows/ci.yml) (added in [PR #100](https://github.com/seng321-team24/campus-lost-and-found-portal/pull/100)); runs on pull requests to and pushes to `develop` and `main`. Results: [Actions](https://github.com/seng321-team24/campus-lost-and-found-portal/actions) |
| Unit tests and coverage | Jest + Supertest, 237 tests in 16 suites; 93.3 % statement coverage (requirement: at least 50 %). Command: `cd backend && npm test` |
| Test plan | [`docs/testing/test-plan.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/testing/test-plan.md) |
| Test report | [`docs/testing/sprint-3-test-report.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/testing/sprint-3-test-report.md) |
| OpenAPI lint report | [`docs/nfr/openapi-lint-report.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/nfr/openapi-lint-report.md) |

## Contents (status at ZIP creation)

Status is checked on the archived commit when the ZIP is created. *Pending* = the file or its PR is not merged.

| Path | Content | Status |
|---|---|---|
| [`backend/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/backend) | Express + SQLite API, tests | Included |
| [`frontend/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/frontend) | HTML/JS pages served by the backend | Included |
| [`api/openapi.yaml`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/api/openapi.yaml) | API contract | Included |
| [`Dockerfile`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/Dockerfile), [`README.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/README.md) | Container image, setup and demo instructions | Included |
| [`docs/architecture/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/docs/architecture) | ADR-005, C4, module UML, database schema | Included |
| [`docs/srs/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/docs/srs), [`docs/nfr/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/docs/nfr) | Requirements aligned with the code | Included |
| [`docs/testing/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/docs/testing) | Test plan, Sprint 3 test report | Included |
| [`docs/process/`](https://github.com/seng321-team24/campus-lost-and-found-portal/tree/develop/docs/process) | Stand-up notes, retrospective | Pending (to be checked at ZIP creation) |
| [`CONTRIBUTIONS.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/CONTRIBUTIONS.md), [`docs/team-roles-raci.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/team-roles-raci.md) | Contributions and roles | Pending (to be checked at ZIP creation) |

**ZIP file name (planned):** `Team24_Sprint3_campus-lost-and-found-portal.zip`  
**Archived from (planned):** `main` at tag `sprint-3`

## Project management
- Project board: https://github.com/orgs/seng321-team24/projects/1/views/1
- Stand-up notes: [`docs/process/standup-sprint3.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/process/standup-sprint3.md)
- Retrospective: [`docs/process/retro-sprint3.md`](https://github.com/seng321-team24/campus-lost-and-found-portal/blob/develop/docs/process/retro-sprint3.md)

## Known limitations and open items
- No hosted deployment; the MVP runs locally or in Docker. Container orchestration and PostgreSQL are planned for the Final release.
- An already issued JWT stays valid until it expires (1 hour) after a role change or suspension.
- Open issues carried over to the Final sprint are listed on the [issues page](https://github.com/seng321-team24/campus-lost-and-found-portal/issues).
