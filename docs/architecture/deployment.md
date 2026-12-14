# Deployment Diagram

**Owner:** Berra Bayındır (DevOps Engineer)  
**Status:** **Status:** Sprint 3 provides a containerized single-service deployment using the root `Dockerfile` (`node:20-bookworm-slim`), serving both the Express REST API (`/api/v1`) and static frontend assets on port `8080` backed by an embedded **SQLite** database.

---

## 1. Deployment Diagram (Mermaid)

```mermaid
flowchart TB
    subgraph Client["Client device"]
        BROWSER["Web browser<br/>(student, staff, moderator)"]
    end

    subgraph Host["Application host (container based, one environment for the course)"]
        PROXY["Reverse proxy / web server<br/>HTTPS"]
        FRONT["Frontend static files"]
        API["REST API container<br/>contract: api/openapi.yaml<br/>port 8080, base path /api/v1"]
        DB[("SQLite<br/>users, listings, claims, audit")]
        FILES[("Photo storage<br/>volume")]
    end

    subgraph External["External services"]
        SMTP["E-mail (SMTP) provider"]
    end

    subgraph GitHub["GitHub"]
        REPO["Repository<br/>main and develop (protected)"]
        REL["Release and tag<br/>sprint-N"]
    end

    BROWSER -->|"HTTPS"| PROXY
    PROXY --> FRONT
    PROXY -->|"HTTP /api/v1"| API
    API -->|"SQL"| DB
    API -->|"read / write photos"| FILES
    API -->|"SMTP"| SMTP
    REPO -->|"main + tag sprint-N"| REL
    REL -.->|"release package deployed to the host"| Host
```

---

## 2. Nodes

| Node | Responsibility | Notes |
|---|---|---|
| Web browser | Runs the user interface | Chrome, Edge, Firefox and mobile browsers (see NFR-M3-03) |
| Reverse proxy / web server | Terminates HTTPS, serves frontend, forwards `/api/v1` to the API | Only public entry point |
| Frontend static files | UI screens designed in Figma | Built from the repository |
| REST API container | Implements `api/openapi.yaml` | Base URL: `http://localhost:8080/api/v1` (local development / Docker) |
| SQLite database | Stores users, listings, claims, handover and audit records | Embedded database inside the host, not reachable externally |
| Photo storage | Stores listing photos (JPG/PNG, size limit from FR-M2) | Volume mounted into the API container |
| E-mail provider | Sends notifications | External dependency, replaced by a stub in tests |

## 3. Environments

| Environment | Purpose | Source |
|---|---|---|
| Local development | Each developer runs API and SQLite database on their own computer (or via Docker) | `develop` branch |
| Release | Version that is assessed | `main` branch, tag `sprint-N` (for this sprint: `sprint-3`) |

## 4. Release Flow

1. Work is done on `feature/<issue-no>-<name>` branches and merged into `develop` through reviewed pull requests.
2. At the end of a sprint `develop` is merged into `main` through a pull request.
3. The merge commit on `main` is tagged `sprint-N` and a GitHub Release is created from the tag.
4. `main` and `develop` are protected: no direct push, at least one approving review.
