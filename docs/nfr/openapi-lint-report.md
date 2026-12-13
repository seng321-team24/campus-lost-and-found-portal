# OpenAPI Specification Lint Report

**Project:** Campus Lost and Found Portal (Team 24)
**Target file:** `api/openapi.yaml` (OpenAPI 3.0.3, spec version 0.2.0, 21 operations)
**Verified by:** Ceren Torun (`@ccerentrn`), QA Engineer (output reviewed and checked by QA)
**Date:** 13 December 2026
**Source:** `develop` branch snapshot (zip export, 13 Dec 2026). No `.git` metadata in the snapshot, so the commit hash is not recorded.
**Tool / ruleset:** Spectral CLI (`@stoplight/spectral-cli`, via `npx`), ruleset `spectral:oas`
**Command:** `npx @stoplight/spectral-cli lint api/openapi.yaml`

## 1. Summary

| Severity | Count |
|---|---|
| Error | 0 |
| Warning | 1 |
| Info | 0 |
| Hint | 0 |

**Result:** 0 errors, 1 warning. The spec passes the `spectral:oas` ruleset with one non-blocking warning.

## 2. Raw output

```text
api/openapi.yaml
 2:6  warning  info-contact  Info object must have "contact" object.  info

✖ 1 problem (0 errors, 1 warning, 0 infos, 0 hints)
```

## 3. Findings

| Line | Rule | Severity | Message | Action |
|---|---|---|---|---|
| 2 | `info-contact` | Warning | `info` has no `contact` object | Add a `contact` block (team name + repo URL) under `info`. Non-blocking. |

## 4. Changes since the previous report (24 Nov 2026, spec v0.1.0)

- The previous report listed 3 warnings. The two `trailing-whitespace` warnings (lines 739 and 896) no longer appear in this run. Note: `trailing-whitespace` is not a rule in the built-in `spectral:oas` ruleset, so those two findings should not be expected from the command above.
- The spec grew from v0.1.0 to v0.2.0 and now covers handover, category management, admin users and audit logs (21 operations in total).

## 5. Scope and limitations

- Spectral checks the structure and style of the spec only. It does not check that the running code matches the spec.
- Run on the Node 20 toolchain used by the project.
