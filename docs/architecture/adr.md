# Architecture Decision Records (ADR)

**Project:** Campus Lost and Found Portal | **Team:** Team 24
**Owner:** Aslıhan Kaçmaz (K3, Architect) | **Sprint:** Final

Each record shows its own status. A record becomes **Accepted** when the pull request that adds or changes it is approved by a team member. Decisions that are still open are listed at the end.

---

## ADR-001 Architecture style: layered REST API with a relational database

**Status:** Accepted (pull request #79 was approved and merged)

**Context.** The team has five members and four sprints. The OpenAPI contract is a course deliverable and the first sprint already defined it. The data (users, listings, claims, audit log) is strongly related and needs consistent updates, for example when a claim decision changes both the claim and the listing status.

**Options considered**
1. Microservices per module (M1 to M5).
2. Server-rendered monolith without a separate API.
3. One REST API application with layers (controller, service, repository), a relational database and a separate responsive web application.

**Decision.** Option 3. The five modules are packages of one deployable application. Each module keeps its own controllers, services and repositories. The web application only talks to the REST API.

**Consequences**
- Simple deployment and testing for a small team; module boundaries are kept by packages.
- The web UI and the API can be developed in parallel against `api/openapi.yaml`.
- Microservices would add operational work that the project does not need; the module boundaries leave the option open later.
- Language and framework are not part of this decision (see open decisions).

---

## ADR-002 Authentication: stateless JWT bearer tokens

**Status:** Accepted (pull request #79 was approved and merged)

**Context.** The OpenAPI draft already declares `bearerAuth` (JWT) and a login response with `expiresIn: 3600`. The Sprint 2 plan requires strongly hashed passwords (FR-M1, NFR-M1-01) and role-based access to staff and admin operations (NFR-M5-01). University single sign-on is outside the first version (Proposal 6.2, backlog section 10).

**Options considered**
1. Server-side sessions with cookies.
2. Stateless JWT bearer tokens issued by `POST /auth/login`.
3. University single sign-on (SAML or OpenID Connect).

**Decision.** Option 2. Passwords are stored only as bcrypt hashes (`bcryptjs`). The token carries the user id and role (STUDENT, STAFF or MODERATOR) and expires after 1 hour. The API checks the role on every protected operation and returns 401 (no or invalid token) or 403 (role not allowed).

**Consequences**
- Matches the existing OpenAPI contract and keeps the API stateless.
- A token cannot be revoked before it expires. Logout (FR-M1-04) removes the token on the client; a server-side block list can be added later if the team requires it.
- Single sign-on can be added later behind the same login operation without changing other operations.

---

## ADR-003 Photo storage: files in a file store, only the URL in the database

**Status:** Accepted (pull request #79 was approved and merged)

**Context.** Photos help identify items (US-09). The OpenAPI draft stores only `photoUrl` in the listing and defines `413` and `415` responses for the upload. Photos may contain personal data, for example a face or location data in the file metadata (KVKK).

**Options considered**
1. Store image bytes in the database.
2. Store image files in a file store inside the system and keep only the URL in the database.
3. Use an external image hosting service.

**Decision.** Option 2. The API accepts JPEG and PNG up to 5 MB (the final limit is confirmed by the owner of module M2 and the Product Owner). The API renames files to random identifiers and removes metadata such as location data before saving. Only the listing owner can upload or replace the photo.

**Consequences**
- The database stays small and backups are simple; the file store needs its own backup.
- File storage is a container inside the system boundary (see C4 Level 2).
- An external hosting service would make privacy and availability depend on a third party, so it is rejected for the first version.

---

## ADR-004 E-mail notifications: asynchronous queue and SMTP provider

**Status:** Accepted (pull request #79 was approved and merged)

**Context.** Module M3 requires e-mails for claim results and listing status changes (FR-M3-07). An e-mail failure must not block the action that caused it (FR-M3-08, NFR-M3-04). E-mails must not contain personal data of other users (NFR-M3-02).

**Options considered**
1. Send the e-mail inside the request that triggers it.
2. Put a message into a queue (a database table) and send it in the background through an SMTP provider.
3. Notify only inside the portal, without e-mail.

**Decision.** Option 2. The triggering component calls `NotificationService.notify(event)`, which stores a message and returns at once. A background worker sends the message through the `EmailAdapter`, retries up to 3 times and logs failures. Messages go only to the registered address of the account and contain the listing title and the new status or claim result.

**Consequences**
- Claim decisions and listing updates stay fast and reliable when the provider is down.
- A queue table and a background worker must be implemented and tested (NFR-M3-04).
- The SMTP provider is configured through environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`). Without `SMTP_HOST` the demo transport writes the message to the console.
- In-portal notifications only (option 3) do not satisfy FR-M3-07.

---

## ADR-005 Technology stack for the Sprint 3 MVP

**Status:** Accepted (pull request #106 was approved and merged)

**Context.** Sprint 3 requires a working MVP, a GitHub Actions pipeline and at least 50% unit test coverage. Five members build five modules in parallel, so the team needs one runtime and one set of libraries that everyone can install and run the same way. ADR-001 (layered REST API with a relational database), ADR-002 (JWT bearer tokens), ADR-003 (photo files in a file store) and ADR-004 (asynchronous e-mail queue) already fix the architecture; this record fixes the technology that implements it.

**Options considered**
1. Node.js with Express, SQLite and a plain HTML and JavaScript frontend served by the same application.
2. Java with Spring Boot and a separate PostgreSQL server.
3. Python with Flask or Django and a separate PostgreSQL server.

**Decision.** Option 1. The stack is:
- Runtime: Node.js 20 LTS, pinned in `.nvmrc` and in `engines` of `package.json`.
- Backend: Express 4, all addresses under `/api/v1`, one router per module (`auth`, `items`, `discovery`, `claims`, `moderation`).
- Database: SQLite through `better-sqlite3` 9.x. The repository layer stays separate from the routers, so a later move to PostgreSQL stays possible. The Final release keeps SQLite (ADR-006).
- Passwords and tokens: `bcryptjs` for password hashes and `jsonwebtoken` for tokens that expire after 1 hour (ADR-002).
- Uploads and e-mail: `multer` for photos (ADR-003) and `nodemailer` for the e-mail adapter (ADR-004).
- Tests: Jest and Supertest with coverage reporting. `npm test` fails when statement, line or function coverage is below 50%.
- Frontend: plain HTML and JavaScript (`fetch`), served by the backend from the `frontend/` folder.
- Role rules live only in `permissions.js`; responses are built only through the mappers.

**Consequences**
- Only one process and no database server must be installed, so every member and the CI pipeline can run the whole system with `npm install` and `npm start`.
- The same language is used for the API, the tests and the frontend scripts.
- `better-sqlite3` is a native module. It installs without compilation on Node 20; other Node versions can fail to build, so every member must use Node 20.
- SQLite allows one writer at a time. This is enough for the MVP and the demo, and the separate repository layer keeps the move to PostgreSQL possible.
- The plain HTML frontend has no build step, but also no component framework, so shared code is kept in `frontend/shared.js`.

---

## ADR-006 Deployment: one Docker container started with Docker Compose

**Status:** Accepted when the pull request that adds it (issue #202) is approved and merged

**Context.** The Final release must start with one command on any machine, for the demo and for the course acceptance test. ADR-005 fixed the technology (Node.js 20, Express, SQLite) and `docs/architecture/deployment.md` describes the result. Live hosting and PostgreSQL are outside the Final scope.

**Options considered**
1. Start the application by hand with `npm install` and `npm start` on each machine.
2. Build one image from the root `Dockerfile` and start it with Docker Compose.
3. Split the system into several containers (web server, API, PostgreSQL) and orchestrate them.

**Decision.** Option 2. The service `app` in `docker-compose.yml` is built from the root `Dockerfile` (`node:20-bookworm-slim`) and serves the API and the frontend on port 8080. The SQLite file and the uploads folder are kept in the Docker volumes `sqlite_data` and `uploads_data`. Settings come from environment variables (`.env.example`). A health check calls `GET /api/v1/health`, and the CI job "Docker Compose smoke test" builds the image, waits until the service is healthy, calls the health, items and home endpoints, then restarts the service and checks that it becomes healthy again with the volumes attached.

**Consequences**
- The whole system starts with `docker compose up`, with no Node.js installation needed on the host.
- Data is kept in volumes; `docker compose down -v` deletes it.
- SQLite allows one writer at a time, so the service is not scaled to several containers. This is enough for the demo.
- Option 3 would add a database server and more operational work that the project does not need (ADR-005 keeps the move to PostgreSQL possible later).

---

## Decisions that were open (now closed)

| ID | Decision | Outcome |
|---|---|---|
| Open-1 | SMTP provider for e-mail notifications | Closed. The provider is configured through environment variables; the demo transport writes to the console when `SMTP_HOST` is not set (ADR-004, ADR-006). |
| Open-2 | Role names: OpenAPI draft (STUDENT, STAFF, MODERATOR) or Sprint 2 plan (user, staff, admin) | Closed. The code and `api/openapi.yaml` use STUDENT, STAFF and MODERATOR. |
| Open-3 | Whether logout must revoke the token on the server | Closed. There is no logout endpoint. Logout removes the token in the browser; the token expires after 1 hour (ADR-002). |
