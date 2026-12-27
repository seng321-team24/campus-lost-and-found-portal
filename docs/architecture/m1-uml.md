# Module 1 (M1) — Architecture & UML Specifications

**Module Owner:** İrem Köse (K1 — Product Owner)

**Scope:** Sequence Diagram, Class Diagram, and C4 Level 3 Component Diagram for Authentication & User Management.

## 1. Sequence Diagram: User Authentication (Login Flow)

```mermaid
sequenceDiagram
    autonumber
    actor User as Campus User
    participant FE as Frontend App (Web Client)
    participant AuthAPI as Auth Controller (REST API)
    participant DB as SQLite Database
    
    User->>FE: Enter Email & Password, click "Log In"
    FE->>AuthAPI: POST /auth/login { email, password }
    
    AuthAPI->>DB: SELECT * FROM users WHERE email = ?
    DB-->>AuthAPI: User Record (id, email, password_hash, role)
    
    alt User Not Found or Password Mismatch
        AuthAPI-->>FE: HTTP 401 Unauthorized { message: "Invalid credentials" }
        FE-->>User: Display Error Banner
    else Password Match Verified (bcrypt)
        AuthAPI->>AuthAPI: Generate JWT Token (payload: userId, role, exp)
        AuthAPI-->>FE: HTTP 200 OK { token: "eyJhbG...", user: { id, name, role } }
        FE->>FE: Store JWT in LocalStorage / Cookie
        FE-->>User: Redirect to User Profile / Dashboard
    end
```

## 2. Class Diagram: User and Role Domain Model

```mermaid
classDiagram
    class User {
        +UUID id
        +String fullName
        +String email
        +String passwordHash
        +UserRole role
        +Boolean kvkkConsent
        +DateTime createdAt
        +register()
        +login()
        +getProfile()
    }

    class UserRole {
        <<enumeration>>
        STUDENT
        STAFF
        ADMINISTRATOR
    }

    class AuthTokenPayload {
        +UUID userId
        +String email
        +UserRole role
        +Long exp
    }

    User "1" -- "1" UserRole : assigned
    User ..> AuthTokenPayload : generates
```

## 3. C4 Level 3 Component Diagram: Auth & Identity Component

```mermaid
C4Component
    title Component Diagram for M1 - Auth & Identity Architecture

    Container(web_app, "Single Page Web App", "React / HTML5", "Provides UI for registration, login, profile")
    
    Container_Boundary(api_app, "API Backend Application") {
        Component(auth_ctrl, "Auth Controller", "REST Controller", "Handles /auth/register and /auth/login HTTP endpoints")
        Component(user_ctrl, "User Controller", "REST Controller", "Handles /users/me HTTP endpoints")
        Component(auth_service, "Authentication Service", "Service Layer", "Encapsulates password verification & JWT creation")
        Component(user_service, "User Service", "Service Layer", "Manages user persistence & profile lookups")
        Component(security_filter, "JWT Security Filter", "Middleware", "Validates incoming HTTP Bearer tokens")
    }

    ContainerDb(database, "Database", "SQLite", "Stores user accounts, credentials, and roles")

    Rel(web_app, auth_ctrl, "Submits credentials / reg data", "JSON/HTTPS")
    Rel(web_app, user_ctrl, "Requests profile with Bearer Token", "JSON/HTTPS")
    Rel(user_ctrl, security_filter, "Validates token")
    Rel(auth_ctrl, auth_service, "Delegates auth logic")
    Rel(user_ctrl, user_service, "Delegates profile logic")
    Rel(auth_service, user_service, "Fetches user entity")
    Rel(user_service, database, "Reads/Writes user records", "SQL")
```

## Database ER Diagram (M1)
 
```mermaid
erDiagram
    USERS {
        string id PK
        string full_name
        string email UK
        string phone_number
        string password_hash
        string role
        boolean kvkk_accepted
        string kvkk_accepted_at
        string created_at
        string updated_at
    }
 
    USER_SESSIONS {
        string session_id PK
        string user_id FK
        string token_jti UK
        string expires_at
        string revoked_at
        string created_at
    }
 
    USERS ||--o{ USER_SESSIONS : "has active or past sessions"
 ```

## 4. Mapping to the Sprint 3 code

The diagrams above describe the logical design from Sprint 2. In the code the module uses plain Express routers and functions instead of one class per box. This section records where each part lives and where the code differs from the diagrams.

| Logical component | Code |
|---|---|
| Auth Controller (`/auth/register`, `/auth/login`) | `backend/src/auth/index.js`: input validation (e-mail format, password of at least 8 characters, `kvkkConsent` must be `true`), duplicate e-mail check (409), response through `toUser` in `mappers.js` |
| User Controller (`/users/me`) | `backend/src/auth/index.js` (`GET /users/me`), protected by the `authenticate` middleware |
| Authentication Service (password check, JWT) | `bcryptjs` in `backend/src/auth/index.js`; `signToken` and `authenticate` in `backend/src/auth/middleware.js` (`jsonwebtoken`, expiry 1 hour) |
| User management (M5, US-26) | `backend/src/auth/admin-users.js`: `GET /admin/users` and `PATCH /admin/users/{userId}`, rule `manageUsers` from `permissions.js`, audit records `ROLE_CHANGE` and `USER_SUSPEND` through `audit.js` |
| User table | SQLite table `users` in `backend/src/db.js` |
| Web client | plain HTML and JavaScript pages in `frontend/` (`register.html`, `login.html`, `profile.html`, `shared.js`), served by Express |

Differences from the diagrams above:

- The database is SQLite (ADR-005) and stays SQLite in the Final release (ADR-006). The Sprint 2 diagrams showed PostgreSQL; the diagrams above now show SQLite.
- Identifiers are integers (`INTEGER PRIMARY KEY AUTOINCREMENT`), not UUIDs.
- The roles are `STUDENT`, `STAFF` and `MODERATOR`. The diagram's `ADMINISTRATOR` is `MODERATOR` in the code and in `api/openapi.yaml`.
- The token payload contains `id` and `role` only (no e-mail). The login response is `{ accessToken, tokenType: "Bearer", expiresIn: 3600 }`.
- The `users` table also has a `suspended` flag. A suspended user cannot log in (403).
- The client is not a React single page application. It is a set of plain HTML pages that call the API with `fetch`.
- Known limitation: a role change or suspension applies to new logins at once, but an already issued token stays valid until it expires (1 hour).
