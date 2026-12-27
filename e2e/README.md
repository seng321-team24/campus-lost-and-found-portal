# End-to-end test

One test file (`e2e.test.js`) checks the core journey of the portal over HTTP:
register → create FOUND listing → search → claim → staff decision → hand-over → audit log,
plus error paths (own listing 403, duplicate claim 409, student cannot decide 403, no token 401,
reject without note 400, student cannot read the audit log 403). 17 tests in total.

The test talks to a **running** application. The address comes from the `BASE_URL` environment variable
(default `http://localhost:8080`), so the same file works locally and against Docker Compose.

## Requirements
- Node.js 18 or newer (built-in `fetch` and `node:test`). No `npm install` is needed.
- The application runs with the demo accounts (`DEMO_SEED=1`, the default). The test uses
  `staff@campus.edu` and `moderator@campus.edu` (password `Passw0rd!`).
- The test creates its own users and listings with a unique name, so it can be repeated on the same database.

## Run it locally (`npm start`)
Terminal 1:
```
cd backend
npm install
npm start
```
Terminal 2 (from the repository root):

- Windows PowerShell
  ```
  $env:BASE_URL = "http://localhost:8080"; node --test --test-reporter=spec e2e/e2e.test.js
  ```
- Windows cmd
  ```
  set "BASE_URL=http://localhost:8080" && node --test --test-reporter=spec e2e/e2e.test.js
  ```
- macOS / Linux
  ```
  BASE_URL=http://localhost:8080 node --test --test-reporter=spec e2e/e2e.test.js
  ```

## Run it against Docker Compose
```
docker compose up --build -d
```
Wait until `docker compose ps` shows the container as `healthy`, then run the same command as above.
When finished: `docker compose down` (add `-v` to delete the database volume).

## Result
At the end Node prints `ℹ pass 17` and `ℹ fail 0` when everything works. A non-zero exit code means a failure,
so CI can use the command directly.

## For CI (suggested steps, owner: DevOps)
```
- run: docker compose up -d --build
- run: |
    for i in $(seq 1 30); do curl -fs http://localhost:8080/api/v1/health && break; sleep 2; done
- run: BASE_URL=http://localhost:8080 node --test --test-reporter=spec e2e/e2e.test.js | tee e2e-report.txt
- uses: actions/upload-artifact@v4
  if: always()
  with: { name: e2e-report, path: e2e-report.txt }
- run: docker compose down -v
  if: always()
```
