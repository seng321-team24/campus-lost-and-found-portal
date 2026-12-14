# Sprint 3 Retrospective – Team 24

| | |
|---|---|
| **Course / team** | SENG 321 – Team 24 |
| **Project** | Campus Lost and Found Portal |
| **Sprint** | Sprint 3 (5 – 14 December 2026) |
| **Facilitator** | Tuğba Kezban Çay (K2, Scrum Master) |
| **Format** | Asynchronous written retrospective in the team WhatsApp group |
| **Participants** | İrem Köse (K1), Tuğba Kezban Çay (K2), Aslıhan Kaçmaz (K3), Ceren Torun (K4), Berra Bayındır (K5) |
| **Project board** | [GitHub Projects – Team 24 board](https://github.com/orgs/seng321-team24/projects/1/views/1) |
| **Last updated** | 14 December 2026 |

The figures below are taken from GitHub (commits on `develop`, issues, pull requests, reviews, CI runs and releases) and from a local test run, checked on 14 December 2026.

## Sprint 3 in numbers

| Item | Value | Source |
|---|---|---|
| Commits on `develop` (author date 5–14 Dec, merge commits excluded) | 119 | `git log origin/develop --no-merges` |
| Pull requests opened (#100 – #171) | 42 (37 merged, 2 open: #170, #171, 3 closed without merge: #122, #137, #164) | GitHub pull requests |
| Issues opened (#99 – #169) | 31 (30 closed, 1 open: #169) | GitHub issues |
| Unit / integration tests | 237 passed in 16 suites | `cd backend && npx jest --coverage` |
| Statement coverage | 93.3 % (goal ≥ 50 %) | same run |
| Release | No `sprint-3` tag / GitHub Release yet (only `sprint-1` and `sprint-2` exist) | GitHub Releases, checked 14 Dec 2026, 20:40 UTC |
| CI | GitHub Actions `CI` workflow, latest `develop` run successful | `.github/workflows/ci.yml`, Actions tab |

Commits per day: 5 Dec 3 · 6 Dec 14 · 7 Dec 5 · 8 Dec 1 · 9 Dec 0 · 10 Dec 12 · 11 Dec 9 · 12 Dec 13 · **13 Dec 32** · **14 Dec 30**.

## What went well

- **Critical-path work came first.** As planned, the backend skeleton (PR #104), CI (PR #100) and the permissions module (PR #102) were merged on 6 December, the first full day of the sprint, so every later PR ran on CI.
- **Coverage far above the goal.** 237 tests and 93.3 % statement coverage, against the 50 % requirement. Tests were added in the same PRs as the code.
- **Every member worked from their own account** with issues, branches and PRs, so individual contributions are visible.
- **Reviews caught real problems.** Changes were requested on PRs #118, #120, #122, #124 (auth / mail), #148 (claim lists), #158 (test report) and #163 (M4 clean-up). The authors fixed them: #118, #120, #124, #148 and #158 were merged after the fixes, #163 was merged after the fixes, and #122 was closed and replaced by #139.
- **Documents were kept in sync with the code** (OpenAPI PR-B #150, docs sync #152 and #160, RETURNED status in M2 and M5 docs #142, #145).
- **Dockerfile and README setup instructions** (PR #136) make the MVP easy to run.

## What did not go well

- **Work piled up at the end.** 32 commits on 13 December and 30 on 14 December (delivery day). The plan said "feature freeze 3 days before delivery", but feature PRs (#110, #112, #125, #126, #132, #144, #148, #153) were merged on 13 December.
- **Slow reviews.** Tuğba's PR #125 was open from 8 to 13 December, Aslıhan's #110 from 5 to 13 December. The "review within 24 hours" rule was not kept.
- **Auth was a bottleneck.** K1's auth PRs got changes requested on 7 December and were merged on 12 December; K2, K4 and K5 tests depended on them.
- **No commits on 9 December**, and only one on 8 December.
- **Git-Flow naming slips.** Some branches contain `<` `>` (e.g. `feature/<143>-claim-create`), some PRs came from `*-patch-*` branches, PR #134 was opened in the wrong direction (`develop` → `feature/128-m5-moderation`) and merged, and several commits have generic messages such as "Update admin.html" or "Add files via upload".
- **Issues left open after the work was merged** (e.g. #141, #143, #147) because the PR description did not use `Closes #…`; they were closed by hand only on the delivery day.
- **Test report merged only on the delivery day** (PRs #155 / #158 were merged on the evening of 14 December), and the `sprint-3` tag / release had not been created when this file was last checked (14 December 2026, 20:40 UTC).

## Action items for the Final sprint

| # | Action | Owner | When |
|---|---|---|---|
| 1 | Open the first PR in the first half of the sprint, and split work into small PRs | Everyone | From day 1 |
| 2 | Review assigned PRs within 24 hours; Scrum Master reminds in the group when a PR waits more than 1 day | Everyone / K2 | Whole sprint |
| 3 | Respect the feature freeze: no feature merges in the last 3 days | Everyone, checked by K2 | 3 days before delivery |
| 4 | Use `feature/<issue-no>-<short-name>` branches (no `<` `>`), clear commit messages, and `Closes #…` in every PR | Everyone, checked by K5 | Whole sprint |
| 5 | Finish the test report, release tag and CONTRIBUTIONS at least 2 days before delivery | K4, K5, K2 | 2 days before delivery |
| 6 | Hold stand-ups at least 3 times a week and record them in this folder on the same day | K2 | Whole sprint |
| 7 | Close each issue through its PR (`Closes #…`) instead of by hand | Issue owners | Whole sprint |

## Team comments

| Member | Went well | To change |
|---|---|---|
| İrem (K1) | Doküman ve arayüz güncellemelerini PR ve review akışıyla `develop` üzerinden senkronize ilerletmek ekip içi tutarlılığı artırdı | Bir sonraki sprintte dokümantasyon ve dil güncellemelerini kod değişiklikleriyle aynı anda PR'a dahil etmek ekstra tur sayısını azaltır. |
| Tuğba (K2) | İlan yönetimini (oluşturma, düzenleme, kapatma, silme, fotoğraf yükleme ve ilanlarım) sayfalarıyla birlikte geliştirip Scrum Master olarak board, stand-up, retro ve CONTRIBUTIONS takibini yürütmek ekibin işini görünür kıldı, ancak #125 ve #126 PR'larımın review için beş gün beklemesi entegrasyonun sprintin son günlerine kalmasına neden oldu. | Bir sonraki sprintte 24 saatlik review kuralını board üzerinden günlük takip etmek bu gecikmeleri önler. |
| Aslıhan (K3) | İskeleti ve OpenAPI sözleşmesini erken hazırlamak herkesin modülünü paralel yazmasını sağladı, ancak develop'taki sık değişiklikler son gün dosyaları birkaç kez yeniden senkronlamayı gerektirdi. | Bir sonraki sprintte API değişikliklerini tek bir yerde duyurmak bunu çözer. |
| Ceren (K4) | Test planını kod yazılırken hazırlamak ve her PR'da test kontrolü yapmak coverage'ın baştan takip edilmesini sağladı (%93), talep modülü gerçek giriş ve ilan akışıyla uçtan uca doğrulandı. | Bir sonraki sprintte bağımlı modüller için erkenden sahte veriyle test yazmak süreci daha da hızlandırır. |
| Berra (K5) | GitHub Actions CI ve merkezi permissions.js yapısını erken devreye almamız modüllerin sorunsuz birleşmesini ve %50 üzeri test kapsamının korunmasını sağladı | Final sprintinde sözleşme ve uçtan uca entegrasyon kontrollerini daha erken tamamlamak süreci daha da rahatlatacaktır. |
