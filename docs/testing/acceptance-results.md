# Acceptance Test Results

**Project:** Campus Lost and Found Portal (Team 24)
**Type:** Acceptance test through the web pages, from a clean clone, application running in Docker
**Run by:** Claude (AI assistant), at the request of Tuğba Kezban Çay (`@tugbacay21`). No team member ran or repeated these checks by hand.
**Acceptance criteria:** `initial_product_backlog.md`, section 5
**Related documents:** `docs/testing/test-plan.md`, `docs/testing/final-test-report.md`

## 1. Test run

| Item | Value |
|---|---|
| Tester | Claude (AI assistant), not a team member |
| Method | A script opened the real pages in Chromium, filled in the forms and clicked the buttons. Each result comes from the text shown on the page, unless the note says otherwise |
| Date and time | 27 December 2026, S1 and S2 at 18:16-18:19, all other checks at 18:19-18:20, Turkey time |
| Branch and commit | `develop`, `a1abc28`, Sun Dec 27 17:31:28 2026 +0300 |
| Computer and operating system | Cloud Linux container, Ubuntu 24.04.5 LTS, x86_64. Not a Mac or Windows computer |
| Docker version | Docker 29.10.2, Docker Compose v5.8.1 |
| Browser and version | Chromium 159.0.8154.112, without a visible window |

### Change made to the Docker build

The unmodified `docker compose up --build` did not give a working application in this container (check S2). Internet access here goes through a proxy with its own certificate, which the build does not know.

For checks S3 to 30 the image was built from a temporary copy of the `Dockerfile`, kept outside the repository. Only the install step was different:

- Repository: `RUN cd backend && npm ci --omit=dev`
- Temporary copy: the same `npm ci --omit=dev`, with the proxy address and its certificate file added, followed by a check that `node_modules/express` exists

That image was built with `docker build --network host` and started with `docker compose up -d --no-build`. The application code, `docker-compose.yml` and the other `Dockerfile` steps were unchanged.

### Separate evidence for the unmodified command

GitHub Actions ran the unmodified `docker compose up -d --build` on the same commit, and both jobs passed on 27 December 2026. These are CI results, not part of this run:

- [Docker Compose smoke test](https://github.com/seng321-team24/campus-lost-and-found-portal/actions/runs/52123224296/job/161172686091)
- [E2E (Docker Compose)](https://github.com/seng321-team24/campus-lost-and-found-portal/actions/runs/52123224296/job/161172685766)

## 2. Start from a clean clone

Result values: **Pass**, **Fail** or **Not run**.

| # | Check | Expected | Result | Notes |
|---|---|---|---|---|
| S1 | `git clone` into an empty folder | Repository is downloaded | Pass | |
| S2 | `docker compose up --build`, without creating a `.env` file | Build finishes and the application starts | Fail | Unmodified `Dockerfile`, no `.env` file, run as `docker compose build --no-cache` and `docker compose up -d`. The image was built, but `npm ci` had stopped with "Exit handler never called!" and the container kept restarting with "Cannot find module 'express'". See sections 1 and 5 |
| S3 | Open `http://localhost:8080/api/v1/health` | `{"status":"ok"}` | Pass | With the changed build from section 1 |
| S4 | Open `http://localhost:8080` | Home page shows the 3 demo listings | Pass | Student card, Blue backpack, Black wallet |

## 3. Acceptance criteria

| # | Story | Check | Expected | Result | Notes |
|---|---|---|---|---|---|
| 1 | US-01 | Register without the KVKK checkbox | Form is not sent | Pass | The browser asked to check the box, no request was sent |
| 2 | US-01 | Register with an e-mail that is already used | "Email already registered" | Pass | Used `ayse@campus.edu` |
| 3 | US-01 | Register a new student | "Registration successful!" and the login page opens | Pass | |
| 4 | US-02 | Log in with a wrong password | "Invalid email or password" | Pass | |
| 5 | US-02, US-50 | Log in with the correct password | Profile shows name, e-mail and role STUDENT, no password data | Pass | The API response was also checked: no password field |
| 6 | US-04 | Submit an empty found-item form | Error for every required field, nothing is posted | Pass | 5 error messages, no request was sent |
| 7 | US-04, US-09 | Post a found item with a photo | Listing is saved as Open and the photo is visible | Pass | 300 x 300 PNG. Photos of other sizes or types were not tried |
| 8 | US-03 | Post a lost item | Listing is saved as Open | Pass | |
| 9 | US-10 | Open My Items | Both new listings are shown | Pass | |
| 10 | US-13 | Claim your own listing | "You cannot claim your own listing." | Pass | API answered 403 |
| 11 | US-05, US-06 | Without login, search by keyword | Only the matching listing is shown | Pass | |
| 12 | US-07 | Filter by category | Only listings of that category are shown | Pass | Category Documents: 2 listings |
| 13 | US-08 | Open the listing | Details are shown, without the owner's name or e-mail | Pass | |
| 14 | US-12 | As another student, send a claim with an empty message | Form is not sent | Pass | The browser asked to fill in the field, no request was sent |
| 15 | US-11, US-12 | Send a claim with a message and proof | "Your claim was sent and is waiting for review." | Pass | |
| 16 | US-15, US-16 | Open My claims | The claim is shown as PENDING | Pass | |
| 17 | US-14 | Try to claim the same listing again | Listing is CLAIM PENDING and cannot be claimed | Pass | The claim button is no longer shown. A second claim was not sent to the API in this run |
| 18 | US-17 | As the listing owner, open Incoming claims | Message and proof of the claim are visible | Pass | |
| 19 | US-17 | As an unrelated student, open the same claims page | "Only the listing owner and campus staff can see these claims." | Pass | The claim text was not shown |
| 20 | US-20, US-29 | As a student, open the staff page | "Access denied: STAFF or MODERATOR role is required." | Pass | |
| 21 | US-21 | As staff, reject the claim without a note | "A decision note is required when rejecting a claim." | Pass | Stopped by the page, no request was sent. The API rule was not tried in this run |
| 22 | US-20, US-21 | As staff, approve the claim with a note | "Claim #... has been APPROVED." | Pass | Claim #1 |
| 23 | US-22 | Record the hand-over without a receiver name | "Receiver full name is required." | Pass | Stopped by the page |
| 24 | US-22, US-23 | Record the hand-over with a receiver name | Hand-over is recorded and the listing becomes RETURNED | Pass | Receiver: Mehmet Demo |
| 25 | US-27, US-29 | As staff, open the audit log | "Access denied: MODERATOR role is required." | Pass | |
| 26 | US-27 | As moderator, open the audit log | CLAIM_DECISION and HANDOVER records of this claim are shown | Pass | Both records are for claim #1 |

### Additional checks

| # | Story | Check | Expected | Result | Notes |
|---|---|---|---|---|---|
| 27 | US-25 | As moderator, add a category | Category appears in the list | Pass | Added "Books" |
| 28 | US-24 | As moderator, remove a listing with a reason | Listing disappears and ITEM_REMOVED is in the audit log | Pass | Removed "Grey scarf" with the reason "Test reason" |
| 29 | US-41 | Read the application log | `[MAIL DEMO]` lines exist for the claim, the approval and the hand-over (demo output, no real e-mail) | Pass | Read from `docker compose logs`, not in the browser |
| 30 | - | Stop and start the application again without `-v` | Listings are still there | Pass | Used `docker compose stop` and `docker compose up -d --no-build`, then checked the home page |

## 4. Not covered by this run

US-18, US-26, US-28, US-30, US-31, US-32, US-40 and US-42 were not checked in this run.

Also not checked: macOS, Windows, other browsers and phone screens.

## 5. Problems found

| # | What happened | Issue link |
|---|---|---|
| 1 | In the container of this run, `npm ci` stopped without installing the packages, but the Docker build still finished as successful. The application then could not start (S2). The network of this environment is the likely cause, because the build with proxy settings worked. The build does not report such a failed install | No issue opened |

## 6. Conclusion

| Item | Value |
|---|---|
| Passed / failed / not run | 33 / 1 / 0 (34 checks) |
| Accepted (yes / no) | Not decided here. This is for the Product Owner and the team |
| Comment of the tester | All 30 numbered checks and S1, S3 and S4 gave the expected result. S2 failed in this environment, while the same command passed in GitHub Actions |
