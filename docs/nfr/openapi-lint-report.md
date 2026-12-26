# OpenAPI Specification Lint Report

**Project:** Campus Lost and Found Portal (Team 24)
**Target file:** `api/openapi.yaml` (OpenAPI 3.0.3, spec version 0.2.0, 21 operations)
**Prepared by:** Ceren Torun (`@ccerentrn`), QA Engineer
**Date:** 26 December 2026
**Source:** `develop` branch snapshot (zip export, 26 Dec 2026). The snapshot has no `.git` metadata, so the commit hash is not recorded; the file fingerprint (SHA-256, first 16 characters) is `a028049bc66e115f`.
**Tool / ruleset:** Spectral CLI 6.17.1 (`@stoplight/spectral-cli`, run with `npx`), ruleset `spectral:oas`
**Command:** `npx @stoplight/spectral-cli lint api/openapi.yaml`

## 1. Summary

| Severity | Count |
|---|---|
| Error | 0 |
| Warning | 0 |
| Info | 0 |
| Hint | 0 |

**Result:** 0 findings. The spec passes the `spectral:oas` ruleset without errors or warnings.

## 2. Raw output

```text
No results with a severity of 'error' found!
```

The same run with `--format json` returned an empty list (`[]`), which confirms that no warning, info or hint was hidden by the default output.

## 3. Changes since the previous report (13 Dec 2026, spec v0.2.0)

- The previous report listed one warning, `info-contact` (line 2). It is resolved: `info.contact` (team name and repository URL) and `info.license` (MIT) are now present in the file.
- The spec version is still 0.2.0 and still has 21 operations.

## 4. Scope and limitations

- Spectral checks the structure and style of the spec only. It does not check that the running code matches the spec.
- This run was executed on Node 22 in the QA environment. The result does not depend on the Node version; the same command with `npx` on Node 20 is expected to give the same output.
- If `api/openapi.yaml` changes again before submission (for example during the final architecture alignment), run the command again and update the date, the fingerprint and the results in this report.
