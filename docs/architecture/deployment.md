# Deployment Diagram

**Owner:** Berra Bayındır (DevOps Engineer) · **Architecture sync (Sprint 4):** Aslıhan Kaçmaz (Architect)  
**Status:** Final (Sprint 4). The system is deployed as a single container built from the root `Dockerfile` (`node:20-bookworm-slim`) and started with Docker Compose. One Express process serves the REST API (`/api/v1`), the static frontend and the uploaded photos on port `8080`, backed by an embedded **SQLite** database stored in a Docker volume.

---

## 1. Deployment Diagram (Mermaid)

```mermaid
flowchart TB
    subgraph Client["Client device"]
        BROWSER["Web browser<br/>(student, staff, moderator)"]
    end

    subgraph Host["Docker host (docker compose up)"]
        subgraph APP["Service: app (container campus-lost-and-found)"]
            API["Express server<br/>REST API /api/v1<br/>contract: api/openapi.yaml"]
            STATIC["Static frontend<br/>and /uploads files"]
        end
        DBVOL[("Volume sqlite_data<br/>/app/data/data.sqlite")]
        UPVOL[("Volume uploads_data<br/>/app/uploads")]
    end

    subgraph External["External services"]
        SMTP["E-mail (SMTP) provider<br/>(optional, only if SMTP_HOST is set)"]
    end

    subgraph GitHub["GitHub"]
        REPO["Repository<br/>main and develop (protected)"]
        CI["GitHub Actions CI<br/>tests + Docker Compose smoke test"]
        REL["Release and tags<br/>sprint-N, v1.0.0"]
    end

    BROWSER -->|"HTTP :8080"| API
    BROWSER -->|"HTTP :8080 (pages, photos)"| STATIC
    API -->|"SQL (better-sqlite3)"| DBVOL
    API -->|"read / write photos"| UPVOL
    API -->|"SMTP"| SMTP
    REPO --> CI
    REPO -->|"main + tag"| REL
    REL -.->|"clone and docker compose up"| Host
```

---

## 2. Nodes

| Node | Responsibility | Notes |
|---|---|---|
| Web browser | Runs the user interface | Chrome, Edge, Firefox and mobile browsers (see NFR-M3-03) |
| Service `app` | One Node.js 20 / Express process: REST API at `/api/v1`, static frontend (`frontend/`), uploaded photos at `/uploads` | Defined in `docker-compose.yml`; port `8080` (host port can be changed with `PORT`) |
| SQLite database | Stores users, listings, claims, handover and audit records | Single file `data.sqlite` inside the container, kept in the named volume `sqlite_data`; not reachable from outside the container |
| Photo storage | Stores listing photos (JPG/PNG, size limit from FR-M2) | Named volume `uploads_data` mounted at `/app/uploads` |
| E-mail provider | Sends notifications | Messages are first queued in the `email_outbox` table of the SQLite database and sent from there. If `SMTP_HOST` is not set (default in the demo and in tests), a demo transport only prints the message to the container log instead of sending it |
| GitHub Actions | Runs the unit/integration tests with coverage and a Docker Compose smoke test (build, wait for the health check, call API and frontend endpoints, restart and check that the volume data survives) on every pull request | Required check: "CI / Build and test (Node 20)" |

There is no separate reverse proxy or HTTPS terminator in the course deployment. TLS would be added in front of the container in a real production setup (out of scope for this project).

## 3. Configuration (environment variables)

Values come from the environment or a local `.env` file (template: `.env.example`). Only the variables in the first five rows are set by `docker-compose.yml`.

| Variable | Default in `docker-compose.yml` | Meaning |
|---|---|---|
| `PORT` | `8080` | Host port published for the container |
| `DB_FILE` | `/app/data/data.sqlite` | SQLite database file inside the `sqlite_data` volume |
| `UPLOAD_DIR` | `/app/uploads` | Folder for listing photos (`uploads_data` volume) |
| `DEMO_SEED` | `1` | Creates demo users, categories and sample items on start |
| `JWT_SECRET` | demo value | Must be replaced with a long random secret outside the demo |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | not set | Optional. Real e-mail delivery is used only when `SMTP_HOST` is set (`MAIL_FROM` defaults to `noreply@campus.edu`) |

The container has a health check that calls `GET /api/v1/health` (interval 15 s, 5 retries) and restarts automatically unless it is stopped (`restart: unless-stopped`).

## 4. Environments

| Environment | Purpose | Source |
|---|---|---|
| Local development | A developer runs `npm start` in `backend/` or the compose stack on their own computer | `develop` branch |
| Docker Compose (demo / release) | `docker compose up --build` starts the same stack that is assessed and demonstrated | `main` branch, tags `sprint-N` and `v1.0.0` |
| Static analysis | SonarQube Community and PostgreSQL started locally with `docker-compose.sonarqube.yml`; the scan is configured in `sonar-project.properties` | Any branch, run on a developer computer |

## 5. Release Flow

1. Work is done on `feature/<issue-no>-<name>` branches and merged into `develop` through reviewed pull requests (CI must pass).
2. At the end of a sprint `develop` is merged into `main` through a pull request.
3. The merge commit on `main` is tagged (`sprint-N`, final release `v1.0.0`) and a GitHub Release is created from the tag.
4. `main` and `develop` are protected: no direct push, at least one approving review.
