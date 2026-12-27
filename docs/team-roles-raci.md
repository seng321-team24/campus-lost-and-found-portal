 # Team Roles and RACI

Project: Campus Lost and Found Portal
Status: Maintained by the Scrum Master (K2) and updated every sprint (latest update: Final / Sprint 4, 24 December 2026). The Sprint 1 roles and RACI are below; the Sprint 2, Sprint 3 and Final (Sprint 4) updates are at the end of this file.

## Team
| ID | Name | GitHub | Role |
|---|---|---|---|
| K1 | İrem Köse | irem-ks | Product Owner |
| K2 | Tuğba Kezban Çay | tugbacay21 | Scrum Master |
| K3 | Aslıhan Kaçmaz | Aslhnnkcmaaz | Architect |
| K4 | Ceren Torun | ccerentrn | QA Engineer |
| K5 | Berra Bayındır | BerraB1 | DevOps Engineer |

## Responsibilities

- **K1 — Product Owner:** Own the initial product backlog (epics, features, stories, acceptance criteria, estimates, dependencies and owners). Prepare the proposal problem statement, supporting survey evidence, stakeholder analysis and expected outcomes. Coordinate the proposal as a whole. Use real evidence; do not invent survey results.
- **K2 — Scrum Master:** Prepare team roles, the RACI matrix and CONTRIBUTIONS.md. Write the proposal assumptions, risks and MIT license rationale. Collect contribution evidence, coordinate the delivery package, prepare the ZIP and submit through Teams with the repository link.
- **K3 — Architect:** Own the OpenAPI YAML draft, request/response schemas and success/error responses. Prepare the system context diagram and external interactions for the vision document.
- **K4 — QA Engineer:** Own System Vision and Boundary: purpose, users, core functions, scope, constraints and assumptions. Validate the OpenAPI draft, review example responses and backlog acceptance criteria. Prepare proposal feasibility and initial release scope.
- **K5 — DevOps Engineer:** Manage repository access, branches, protection rules, issue/PR templates and folders. Merge the reviewed develop branch into main for delivery and create the sprint-1 tag. Perform the final ZIP check.

These are Sprint 1 responsibilities. Implementation tasks for later sprints will be allocated separately; this table does not exempt any member from later development work.

## RACI Matrix

R = Responsible (performs the work); A = Accountable (owns completion); C = Consulted; I = Informed. Each activity has exactly one A; A/R combines ownership and execution.

| Activity | K1 İrem | K2 Tuğba | K3 Aslıhan | K4 Ceren | K5 Berra |
|---|---|---|---|---|---|
| Project Proposal | A/R | R | C | R | C |
| System Vision and Boundary | C | I | R | A/R | I |
| OpenAPI Draft | C | I | A/R | R | I |
| Team Roles and RACI | C | A/R | I | I | I |
| Repository and Git-Flow | I | C | C | C | A/R |
| Initial Product Backlog | A/R | C | C | R | I |
| CONTRIBUTIONS.md | C | A/R | C | C | C |
| ZIP and Teams submission | I | A/R | C | R | R |

> **Note (Sprint 1 actual delivery):** By later team agreement, the Sprint 1 ZIP was prepared and submitted on Teams by Berra (K5), as recorded in `CONTRIBUTIONS.md`. The row above shows the original allocation.

For CONTRIBUTIONS.md, all members provide their actual work and evidence links to K2. This makes explicit the information collection needed by the original allocation.

## Contribution and Review Workflow

1. Each member opens an issue and assigns it to themselves.
2. Work on a branch from `develop` named `feature/<issue-number>-<short-name>`.
3. Commit using your own account and open a pull request targeting develop.
4. Review assignments: K1 reviews K2; K2 reviews K3; K3 reviews K4; K4 reviews K5; K5 reviews K1.
5. Record actual issue, PR and commit links in CONTRIBUTIONS.md. Review unresolved questions with the author; do not approve work without understanding the changes.
6. K2 collects the reviewed documents; K5 prepares the final merge/tag and checks the archive; K2 submits the agreed package and repository link.

---

## Sprint 2 Update

Status: Sprint 2 (24 November 2026). Roles are unchanged. Each member owns one module (M1–M5) with its SRS, NFR, user flow, Figma screens and UML.

| ID | Sprint 2 module |
|---|---|
| K1 İrem | M1 Identity, auth and profile; main SRS and traceability |
| K2 Tuğba | M2 Listing management |
| K3 Aslıhan | M3 Search and discovery; C4 L1–L2; OpenAPI updates |
| K4 Ceren | M4 Claims; main NFR document |
| K5 Berra | M5 Approval and admin; Figma main file and style guide |

### Sprint 2 RACI (delivery activities)

| Activity | K1 İrem | K2 Tuğba | K3 Aslıhan | K4 Ceren | K5 Berra |
|---|---|---|---|---|---|
| M1 module documents | A/R | I | C | C | I |
| M2 module documents | C | A/R | C | C | I |
| M3 module documents | C | I | A/R | C | I |
| M4 module documents | C | I | C | A/R | C |
| M5 module documents | C | I | C | C | A/R |
| Product backlog refinement | A/R | C | C | C | C |
| OpenAPI updates | C | C | A/R | C | I |
| Figma main file and style guide | I | C | C | C | A/R |
| CONTRIBUTIONS.md (Sprint 2) | C | A/R | C | C | C |
| Merge to main, `sprint-2` tag and release | I | C | I | I | A/R |
| ZIP and Teams submission | I | A/R | I | I | C |

The ZIP and Teams submission owner is **Tuğba (K2)** in Sprint 2; this matches CONTRIBUTIONS.md. Berra (K5) creates the tag and performs the final archive check (C).

---

## Sprint 3 Update

Status: Sprint 3 (5–14 December 2026). Roles are unchanged. Sprint 3 delivers the first working MVP; each member owns the backend endpoints, tests and frontend pages of one module, plus their role tasks, as set out in the team's Sprint 3 task distribution document.

| ID | Sprint 3 module and role tasks |
|---|---|
| K1 İrem | M1 identity: register / login (JWT), mail service, user management; register, login, profile and admin pages, `shared.js`; backlog and document alignment |
| K2 Tuğba | M2 listing management: CRUD, photo upload, moderator removal; create-item, edit-item and my-items pages; project board, stand-ups, retrospective, CONTRIBUTIONS.md |
| K3 Aslıhan | Backend skeleton; M3 discovery (list / search / filter) and category management; index and item pages; OpenAPI, ADR and C4 sync |
| K4 Ceren | M4 claims; claim-form, my-claims and incoming-claims pages; test plan, coverage evidence and test report |
| K5 Berra | CI (GitHub Actions), `permissions.js`; M5 claim decision, handover and audit log; staff-claims, handover and audit-log pages; Dockerfile; `sprint-3` release and delivery package |

### Sprint 3 RACI (MVP and delivery activities)

| Activity | K1 İrem | K2 Tuğba | K3 Aslıhan | K4 Ceren | K5 Berra |
|---|---|---|---|---|---|
| Backend skeleton and ADR-005 | I | C | A/R | I | C |
| CI pipeline (GitHub Actions) and `permissions.js` | I | C | C | C | A/R |
| M1 auth, mail service and pages | A/R | C | C | I | C |
| M2 listing management and pages | C | A/R | C | C | I |
| M3 discovery, categories and pages | I | C | A/R | C | I |
| M4 claims and pages | I | C | C | A/R | C |
| M5 decision, handover, audit log and pages | I | I | C | C | A/R |
| OpenAPI, C4 and UML sync with the code | C | C | A/R | C | C |
| Test plan, coverage evidence and test report | C | C | C | A/R | C |
| Product backlog and SRS alignment | A/R | C | C | C | C |
| Project board, stand-ups and retrospective | C | A/R | C | C | C |
| CONTRIBUTIONS.md (Sprint 3) | C | A/R | C | C | C |
| Dockerfile and README setup instructions | I | I | C | I | A/R |
| Merge to main, `sprint-3` tag and release | I | C | I | C | A/R |
| ZIP and Teams submission | I | C | I | I | A/R |

The ZIP and Teams submission owner is **Berra (K5)** in Sprint 3, as set in the task distribution document. Cross-review pairs are unchanged: K1 reviews K2, K2 reviews K3, K3 reviews K4, K4 reviews K5, K5 reviews K1.

---

## Final (Sprint 4) Update

Status: Final sprint (23 December 2026 – 27 December 2026). Roles and module ownership are unchanged. The Final sprint makes the MVP launchable with one Docker Compose command, adds automated integration and end-to-end tests with reports, adds SonarQube static analysis and a technical debt report, syncs the architecture documents with the code, and prepares the `v1.0.0` release, the Teams submission and the live demo and architecture defense, as set out in the team's Final / Sprint 4 task distribution document. PostgreSQL migration, a hosted deployment and new features are out of scope by team decision.

| ID | Final sprint module and role tasks |
|---|---|
| K1 İrem | M1 identity / mail / user management; final backlog status (Done / Deferred) and traceability table with a test-file column (FR → US → endpoint → test); Docker acceptance run from a clean clone (`docs/testing/acceptance-results.md`); one-page live demo script; at least 3 M1 integration tests; slides on problem, vision and scope |
| K2 Tuğba | M2 listing management / moderation; SonarQube report (`docs/testing/sonarqube-report.md`); final CONTRIBUTIONS.md, this RACI update, README final check, `v1.0.0` release notes; Teams submission text, upload and confirmation screenshot; board, final retrospective, peer assessment and rubric check; merges all slides into one 10–12 slide presentation and runs the rehearsals; at least 3 M2 integration tests |
| K3 Aslıhan | M3 discovery / categories; `docker-compose.sonarqube.yml` and `sonar-project.properties`, baseline and final SonarQube scans; architecture sync (C4 L2/L3, `deployment.md` with SQLite + Compose, `database-schema.md`, ADR update including the SQLite decision, `api/openapi.yaml` vs code); Sonar fixes in M3 and core files (`app.js`, `db.js`, `errors.js`, `mappers.js`, `audit.js`); at least 3 M3 integration tests; slides on architecture decisions, Sonar summary and M3 |
| K4 Ceren | M4 claims; `BASE_URL`-based E2E test of the full journey (register → listing → search → claim → decision → handover → audit) plus 1–2 error paths, running both locally and in Docker; final test report (`docs/testing/final-test-report.md`); OpenAPI lint report refresh; at least 3 M4 integration tests; slides on test strategy, coverage and E2E |
| K5 Berra | M5 decision / handover / audit; `docker-compose.yml` (app, persistent SQLite volume, uploads volume, `/api/v1/health` healthcheck), `.dockerignore`, `.env.example`, default `JWT_SECRET` in Compose; README "Run with Docker" section; CI job that starts Compose, runs the E2E test and uploads the report; `develop` → `main` merge (no squash), `v1.0.0` tag and GitHub Release; at least 3 M5 integration tests; slides on Docker Compose, CI and M5 |

### Final sprint RACI (delivery activities)

| Activity | K1 İrem | K2 Tuğba | K3 Aslıhan | K4 Ceren | K5 Berra |
|---|---|---|---|---|---|
| `docker-compose.yml`, `.dockerignore`, `.env.example`, healthcheck | C | I | C | C | A/R |
| README "Run with Docker" section | C | C | I | I | A/R |
| CI job: Compose + E2E + report artifact | I | I | C | R | A/R |
| E2E test (`BASE_URL`, full journey + error paths) | C | I | I | A/R | C |
| Final test report | C | C | C | A/R | C |
| OpenAPI lint report refresh | I | I | C | A/R | I |
| SonarQube setup, baseline and final scans | I | C | A/R | C | C |
| SonarQube and technical debt report | C | A/R | R | C | C |
| SonarQube fixes in own files | R | R | A/R (core files) | R | R |
| Architecture sync (C4, deployment, DB schema, ADR, OpenAPI) | C | C | A/R | C | C |
| Final backlog and traceability (with test files) | A/R | C | C | C | C |
| Docker acceptance run from a clean clone | A/R | I | I | C | C |
| Live demo script | A/R | C | C | C | C |
| At least 3 integration tests per module | R (M1) | R (M2) | R (M3) | A/R (M4, overall test owner) | R (M5) |
| Board, final retrospective, peer assessment, rubric check | C | A/R | C | C | C |
| CONTRIBUTIONS.md (Final) and RACI update | C | A/R | C | C | C |
| Merge to main (no squash), `v1.0.0` tag and GitHub Release | I | C (release notes) | I | C | A/R |
| Teams submission text, `v1.0.0` source ZIP upload and confirmation | I | A/R | I | I | C |
| Final presentation (10–12 slides) and rehearsals | R | A/R | R | R | R |
| Own module live demo (4–5 min) and defense | R (M1) | A/R (M2, overall) | R (M3) | R (M4) | R (M5) |

The Teams submission owner is **Tuğba (K2)** in the Final sprint, as set in the task distribution document; Berra (K5) creates the `v1.0.0` tag and release. Cross-review order is unchanged: irem-ks → tugbacay21 → Aslhnnkcmaaz → ccerentrn → BerraB1 → irem-ks. Every member reviews at least 2 PRs and adds their own line to CONTRIBUTIONS.md; no force push and no squash merges, so the repository history stays intact.
