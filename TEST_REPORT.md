# Test Report — Version 1.2 corrected baseline

**Date:** 14 December 2026  
**Node.js:** v22.16.0  
**Verification scope:** source-level JavaScript syntax checks, automated Node.js unit tests and static HTML ID-reference checks. No real-browser test is claimed by this report.

## Syntax checks and static markup checks

The following commands were run successfully with `node --check`:

- `js/storage.js`
- `js/study-analytics.js`
- `js/study-planner.js`
- `js/migration.js`
- `js/app.js`

## Automated tests

| Test script | Result |
|---|---:|
| `tests/study-analytics-tests.js` | 7 passed |
| `tests/study-planner-tests.js` | 10 passed |
| `tests/migration-tests.js` | 10 passed |
| **Total** | **27 passed** |

Coverage includes date validation and week boundaries, completed versus planned time, unclassified historical analytics, the four approved categories, immutable planner operations, actual-duration validation, historical editing, migration mapping, original-key preservation, backup preservation, fresh-profile behaviour and migration idempotence. Static HTML checks found 65 IDs, no duplicate IDs, and no missing static `getElementById` references in `app.js`.

## Not yet verified

- Real browser rendering, responsive layout, accessibility and keyboard interaction.
- Actual browser localStorage behaviour across refresh, private browsing and quota limits.
- Migration using the owner's real Version 1.1 browser data.

Complete `tests/regression-checklist.md` in a test browser profile before using the corrected ZIP with important personal data. Do not test migration against the only copy of real data.
