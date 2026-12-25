# campus-lost-and-found-portal

A web system where students and staff can post lost and found items, submit ownership claims, and track the outcome in one place. Developed by Team 24 for SENG 321 / BM321 Software Engineering.

> **Status: Final release (`v1.0.0`).** This repository includes the Node.js 20 + Express + SQLite REST API (`/api/v1`), web frontend (`frontend/`), automated unit and integration tests with >= 50% coverage, one-command start with Docker Compose, and the engineering documentation of all sprints.

## Problem

There is no shared place on campus for lost and found items. Announcements are scattered across WhatsApp groups and notice boards, so people who lose something do not know where to look.

## Solution

A web portal with a clear end-to-end flow: **register/login, publish a listing, submit an ownership claim, approve/reject, and record physical handover.**

* KVKK-compliant registration, JWT authentication (`Bearer` tokens), and role-based access control (`STUDENT`, `STAFF`, `MODERATOR`)
* Lost and found item listings with search, multi-criteria filtering, pagination, and photo upload
* Ownership claim submission, conflict prevention, and staff/moderator review
* Physical item handover tracking (`CLAIMED` -> `RETURNED`) and immutable audit logging
* Outbox-based email notifications with retry handling

## How to Run Locally

### Prerequisites
* **Node.js 20 LTS** (pinned in `.nvmrc` and `backend/package.json` `engines`; `better-sqlite3` prebuilt binaries target Node 20)
* **npm** (bundled with Node.js 20)

### 1. Install Dependencies & Start the Server
```bash
cd backend
npm install
npm start
```
The server starts on `http://localhost:8080` (override with `PORT` environment variable):
* **Frontend Web UI:** `http://localhost:8080/index.html`
* **REST API Base URL:** `http://localhost:8080/api/v1`
* **Health Check:** `http://localhost:8080/api/v1/health`

### 2. Run Automated Tests & Code Coverage
```bash
cd backend
npm test
```
Runs Jest + Supertest with code coverage enabled (`jest --coverage`), enforcing at least **50%** statement, line, and function coverage.

## Running with Docker Compose (Recommended)

There is no live deployed URL; the full application runs locally with a single command using Docker Compose:

```bash
docker compose up --build
```

- Web UI & API: http://localhost:8080
- Health check: http://localhost:8080/api/v1/health
- Persistent storage: SQLite database (`sqlite_data` volume at `/app/data/data.sqlite`) and uploaded photos (`uploads_data` volume at `/app/uploads`).
- Demo accounts are seeded automatically when the database is empty (`DEMO_SEED=1`). See the Demo Accounts section below for credentials.
- No `.env` file is required to run locally (defaults are provided in `docker-compose.yml`). To override settings, copy `.env.example` to `.env`.

Stop the container (keeping data):
```bash
docker compose down
```

Reset the database and uploaded files completely:
```bash
docker compose down -v && docker compose up --build
```

### Demo Accounts (Auto-Seeded on Empty Database)
When `DEMO_SEED` is not set to `0`, starting the server automatically seeds the following accounts (all share password **`Passw0rd!`**):

| Role | Email | Password |
|---|---|---|
| **MODERATOR** | `moderator@campus.edu` | `Passw0rd!` |
| **STAFF** | `staff@campus.edu` | `Passw0rd!` |
| **STUDENT** | `ayse@campus.edu` | `Passw0rd!` |
| **STUDENT** | `mehmet@campus.edu` | `Passw0rd!` |

### Known Limitations
* **JWT Role / Suspension Propagation:** Role changes (`PATCH /api/v1/admin/users/{userId}`) and account suspensions take effect on new logins immediately, while an already-issued JWT remains valid until its 1-hour (`expiresIn: 3600`) expiration.
* **Database:** The application uses SQLite. Migration to PostgreSQL is out of scope for this release.
* **Hosting:** There is no live server. The application runs locally with Docker Compose.

## Repository Structure

```text
.
├── .github/workflows/ci.yml # Automated GitHub Actions CI pipeline (Node 20)
├── api/                     # OpenAPI specification (api/openapi.yaml)
├── backend/
│   ├── src/                 # Express app, SQLite DB, RBAC permissions, mappers & modules
│   └── tests/               # Jest + Supertest unit and integration test suites
├── docs/
│   ├── architecture/        # C4 diagrams, ADRs (including ADR-005), and UML alignment
│   ├── nfr/                 # Non-functional requirements and OpenAPI lint report
│   ├── process/             # Stand-up notes and retrospectives
│   ├── srs/                 # Main SRS (00-main.md) and module specifications (M1–M5)
│   ├── testing/             # QA test plan, test reports, and coverage evidence
│   └── ux/                  # User flows, screen captures, and Figma links
├── frontend/                # HTML/JS client pages served statically by Express
├── uploads/                 # Uploaded item photos (ignored by Git except .gitkeep)
├── Dockerfile               # Node 20 container image definition
├── docker-compose.yml       # One-command local start with persistent volumes
├── .nvmrc                   # Node.js 20 version pin
├── CONTRIBUTIONS.md         # Individual team member contributions
├── LICENSE                  # MIT License
└── README.md
```

## Key Documents

* **Requirements & Architecture**
  * [Main SRS Document](docs/srs/00-main.md)
  * [Deployment Architecture](docs/architecture/deployment.md)
  * [System Context Diagram](docs/system-context-diagram.md)
  * [OpenAPI Specification](api/openapi.yaml)
* **UX & Prototyping**
  * [Figma Prototype & Screen Links](docs/ux/figma-links.md)
* **Governance & Process**
  * [Git-Flow Policy](docs/git-flow.md)
  * [Team Roles and RACI](docs/team-roles-raci.md)
  * [Contributions](CONTRIBUTIONS.md)

## Team

| Name | GitHub | Role |
|---|---|---|
| İrem Köse | [@irem-ks](https://github.com/irem-ks) | Product Owner |
| Tuğba Kezban Çay | [@tugbacay21](https://github.com/tugbacay21) | Scrum Master |
| Aslıhan Kaçmaz | [@Aslhnnkcmaaz](https://github.com/Aslhnnkcmaaz) | Architect |
| Ceren Torun | [@ccerentrn](https://github.com/ccerentrn) | QA Engineer |
| Berra Bayındır | [@BerraB1](https://github.com/BerraB1) | DevOps Engineer |

## Workflow

We follow a lightweight Git-Flow model (see [docs/git-flow.md](docs/git-flow.md)):

* `main`: released and tagged sprint milestones (`sprint-1`, `sprint-2`, `sprint-3`) and the final release (`v1.0.0`)
* `develop`: active integration branch protected by required CI status checks
* `feature/<issue-no>-<short-name>`: issue-scoped feature branches merged via peer-reviewed pull requests

## License

Released under the [MIT License](LICENSE).
