# Database Schema (Final)

**Owner:** Aslıhan Kaçmaz (K3, Architect) | **Sprint:** Final | **Status:** Synchronised with the code (Final release)

This document merges the data models of all modules into one schema. It describes the real tables created by `createDb()` in `backend/src/db.js` (SQLite, ADR-005). The module diagrams (`m1-uml.md` to `m5-uml.md`) show the logical design; where they differ, this file and the code are correct.

## 1. ER diagram

```mermaid
erDiagram
    USERS ||--o{ ITEMS : "owns (owner_id)"
    CATEGORIES ||--o{ ITEMS : "classifies (category_id)"
    ITEMS ||--o{ CLAIMS : "receives (item_id)"
    USERS ||--o{ CLAIMS : "submits (claimant_id)"
    CLAIMS ||--o| HANDOVERS : "is closed by (claim_id)"
    USERS ||--o{ HANDOVERS : "records (recorded_by)"

    USERS {
        int id PK
        text email UK
        text password_hash
        text full_name
        text role "STUDENT, STAFF or MODERATOR"
        int suspended "0 or 1"
        int kvkk_consent "0 or 1"
        text created_at
    }
    CATEGORIES {
        int id PK
        text name UK
        int active "0 or 1"
    }
    ITEMS {
        int id PK
        text type "LOST or FOUND"
        text title
        text description
        int category_id FK
        text location
        text handover_point "required for FOUND"
        text event_date "optional, YYYY-MM-DD"
        text photo_url
        text status "OPEN, CLAIM_PENDING, CLAIMED, RETURNED, CLOSED"
        int owner_id FK
        text created_at
    }
    CLAIMS {
        int id PK
        int item_id FK
        int claimant_id FK
        text message "required, max 500"
        text proof "optional, max 500"
        text status "PENDING, APPROVED, REJECTED"
        text decision_note
        text decided_at
        text created_at
    }
    HANDOVERS {
        int id PK
        int claim_id FK "unique"
        int recorded_by FK
        text receiver_name
        text handed_over_at
    }
    EMAIL_OUTBOX {
        int id PK
        text to_email
        text subject
        text body
        text status "PENDING, SENT or FAILED"
        int attempts
        text last_error
        text created_at
    }
    AUDIT_LOGS {
        int id PK
        int actor_id
        text action
        text target_type
        int target_id
        text before_value "JSON text"
        text after_value "JSON text"
        text created_at
    }
```

## 2. Tables by module

| Table | Module | Written by | Notes |
|---|---|---|---|
| `users` | M1 | `auth/index.js`, `auth/admin-users.js` | `email` is stored in lower case; the password is a `bcryptjs` hash |
| `categories` | M3 | `db.js` (default rows), `discovery/categories.js` | Default rows: Electronics, Documents, Clothing, Keys, Other. A category is deactivated (`active = 0`), never deleted |
| `items` | M2 | `items/index.js`, `claims/service.js`, `moderation/` | The status is changed by M2 (edit, close), M4 (a claim sets `CLAIM_PENDING`) and M5 (decision and handover) |
| `claims` | M4 | `claims/service.js`, `moderation/` | The decision (`status`, `decision_note`, `decided_at`) is written by M5 |
| `handovers` | M5 | `moderation/index.js` | One row per claim |
| `email_outbox` | M3 | `mail/index.js` | Messages are queued in the same request and sent by `processOutbox`; after 3 failed attempts the row becomes `FAILED` |
| `audit_logs` | M5 | `audit.js` | Written by every module through `writeAudit` |

## 3. Constraints

| Rule | Where |
|---|---|
| One account per e-mail address | `users.email` is `UNIQUE` |
| Category names are unique | `categories.name` is `UNIQUE` |
| A user cannot claim the same listing twice (US-14, NFR-M4-02) | `UNIQUE (item_id, claimant_id)` on `claims` |
| A claim has at most one handover | `handovers.claim_id` is `UNIQUE` |
| Listings, claims and handovers point to real rows | foreign keys (`PRAGMA foreign_keys = ON`) |
| Audit records are immutable (US-27) | `audit_logs` has no foreign keys, so a record survives a change in other tables; the API has no route that updates or deletes it (`DELETE /admin/audit-logs` returns 404) |

## 4. Status values

| Table.column | Values |
|---|---|
| `users.role` | `STUDENT`, `STAFF`, `MODERATOR` |
| `items.type` | `LOST`, `FOUND` |
| `items.status` | `OPEN`, `CLAIM_PENDING`, `CLAIMED`, `RETURNED`, `CLOSED` |
| `claims.status` | `PENDING`, `APPROVED`, `REJECTED` |
| `email_outbox.status` | `PENDING`, `SENT`, `FAILED` |
| `audit_logs.action` | `ITEM_STATUS`, `ITEM_REMOVED`, `CLAIM_DECISION`, `HANDOVER`, `CATEGORY_CHANGE`, `ROLE_CHANGE`, `USER_SUSPEND` |
| `audit_logs.target_type` | `ITEM`, `CLAIM`, `CATEGORY`, `USER` |

## 5. Differences from the Sprint 2 module diagrams

- Identifiers are integers (`INTEGER PRIMARY KEY AUTOINCREMENT`), not UUIDs.
- There is no `CLAIM_VERIFICATION_DETAILS` table and no `DECISIONS` table. The verification text is in `claims.message` and `claims.proof`; the decision is in `claims.status`, `claims.decision_note` and `claims.decided_at`.
- The database engine is SQLite and it stays SQLite in the Final release. The application runs as one container and the database file is kept in a Docker volume (ADR-005, ADR-006, `docs/architecture/deployment.md`). PostgreSQL is not part of this release.
