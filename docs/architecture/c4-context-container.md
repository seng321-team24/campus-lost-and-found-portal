# C4 Model – Level 1 (System Context) and Level 2 (Containers)

**Project:** Campus Lost and Found Portal | **Team:** Team 24
**Owner:** Aslıhan Kaçmaz (K3, Architect) | **Sprint:** Final | **Status:** Synchronised with the code (Final release)
**Consistent with:** `docs/system-context-diagram.md` (updated in the same sprint), `docs/architecture/adr.md`, `docs/architecture/deployment.md`, `api/openapi.yaml`. Level 3 diagrams of each module are in `docs/architecture/mX-uml.md`.

Diagrams are Mermaid flowcharts that follow the C4 notation (person, software system, container, external system).

## 1. Level 1 – System Context

```mermaid
flowchart LR
    U["User<br/>[Person]<br/>Student or university staff member who<br/>publishes, searches and claims items"]
    ST["Staff officer<br/>[Person]<br/>Reviews claims and records handovers"]
    AD["Administrator<br/>[Person]<br/>Moderates listings, manages categories and users"]
    SYS["Campus Lost and Found Portal<br/>[Software system]"]
    MAIL["E-mail provider<br/>[External system]<br/>Delivers notification e-mails"]
    UNI["University information systems<br/>[External system]<br/>Not integrated in the first version"]
    U -->|"publishes, browses, searches, claims"| SYS
    ST -->|"approves or rejects claims, records handover"| SYS
    AD -->|"moderates, manages categories and users"| SYS
    SYS -->|"notification e-mails (SMTP)"| MAIL
    MAIL -->|"delivers e-mail"| U
    SYS -.->|"no integration planned"| UNI
```

| Element | Type | Description |
|---|---|---|
| User | Person | Registered student or university staff member. Browsing is public, publishing and claiming require login. |
| Staff officer | Person | Person with the staff role who reviews claims and records handovers (module M5). |
| Administrator | Person | Person with the admin role who moderates inappropriate listings, manages categories and users (module M5). |
| Campus Lost and Found Portal | Software system | The system described in this repository. |
| E-mail provider | External system | Sends e-mails for claim results and listing status changes (module M3). |
| University information systems | External system | Explicitly not integrated (Proposal 5.1 and 6.2). |

## 2. Level 2 – Containers

```mermaid
flowchart TB
    U["User<br/>[Person]"]
    ST["Staff officer<br/>[Person]"]
    AD["Administrator<br/>[Person]"]
    MAIL["E-mail provider<br/>[External system]"]
    subgraph SYS["Campus Lost and Found Portal [Software system]"]
        WEB["Web application<br/>[Container: plain HTML and JavaScript]<br/>Screens for all modules, served by the REST API"]
        API["REST API<br/>[Container: Node.js 20, Express 4]<br/>Modular monolith: auth, items, discovery,<br/>claims, moderation, mail"]
        DB[("Database<br/>[Container: SQLite file]<br/>Users, listings, categories,<br/>claims, audit log, e-mail outbox")]
        FS["File storage<br/>[Container: local uploads folder]<br/>Item photos"]
    end
    U -->|"uses (HTTPS)"| WEB
    ST -->|"uses (HTTPS)"| WEB
    AD -->|"uses (HTTPS)"| WEB
    WEB -->|"calls (HTTPS, JSON, bearer token)"| API
    API -->|"reads and writes (SQL)"| DB
    API -->|"stores and reads photos"| FS
    API -->|"sends notification e-mails (SMTP)"| MAIL
    MAIL -->|"delivers e-mail"| U
```

| Container | Responsibility | Technology | Decision |
|---|---|---|---|
| Web application | Screens for all modules (list, search, detail, claim, staff and admin screens) | Plain HTML and JavaScript (`fetch`) in the `frontend/` folder, shared code in `frontend/shared.js`; served as static files by the REST API | ADR-001, ADR-005 |
| REST API | Implements `api/openapi.yaml` under `/api/v1`, validates requests, checks roles, writes audit records, queues e-mails | Node.js 20, Express 4. One router per module: `auth` (with `admin-users`), `items`, `discovery`, `claims`, `moderation`, `mail`. Shared files: `app.js`, `db.js`, `errors.js`, `mappers.js`, `audit.js`, `permissions.js` | ADR-001, ADR-002, ADR-005 |
| Database | Stores users, listings, categories, claims, handovers, audit log and e-mail outbox | SQLite through `better-sqlite3` (one file, no database server) | ADR-001, ADR-005 |
| File storage | Stores item photos (JPEG or PNG, at most 5 MB); the database holds only `photoUrl` | Local `uploads/` folder written with `multer` and served at `/uploads` | ADR-003, ADR-005 |
| E-mail provider | Delivers e-mails sent by the API | SMTP through `nodemailer`; messages are first written to the `email_outbox` table and sent by `processOutbox` | ADR-004 |

### Deployment of the containers

In the Final release the containers above run as one Docker container: the service `app` in `docker-compose.yml` (image built from the root `Dockerfile`, Node.js 20). The REST API, the web application files and the uploads folder are inside this container. The SQLite file and the uploads folder are kept in the Docker volumes `sqlite_data` and `uploads_data`, so the data is kept when the container is stopped and started again. The e-mail provider stays outside the system and is optional (without `SMTP_HOST` the demo transport writes the message to the console). Details are in `docs/architecture/deployment.md` and ADR-006.

## 3. Differences from the Sprint 1 context diagram

The Sprint 1 diagram showed file storage as an external node and listed e-mail notifications as out of scope. Because of the Sprint 2 module plan (M3 notifications) and to match the Vision document, the updated `docs/system-context-diagram.md` now:

- shows the **e-mail provider** as an external system,
- treats **file storage as a container inside the system boundary** (Level 2), not as an external system,
- names the person roles **User, Staff officer and Administrator**,
- keeps university information systems as "not integrated".

## 4. Open points

- Role names: the code and the OpenAPI contract use STUDENT, STAFF and MODERATOR. In this document "User" is STUDENT, "Staff officer" is STAFF and "Administrator" is MODERATOR (the role with the `manageUsers`, `manageCategories`, `viewAuditLog` and `removeAnyItem` rules in `permissions.js`).
- SQLite stays in the Final release (ADR-005, ADR-006). PostgreSQL is not planned for this release; the database code is separate from the routers (`db.js`), so a later move remains possible.
- The claims module (`backend/src/claims`, module M4) is part of the architecture and is mounted in `app.js` like the other modules.
