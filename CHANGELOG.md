# Changelog

## Version 1.2 — corrected Stage 4 baseline

### Corrected
- Aligned Study Planner categories with the approved four categories: `MSc AI`, `BAIRA`, `Green Digital Ethiopia`, and `Portfolio`.
- Standardised the session fields to `plannedDurationMinutes` and `actualDurationMinutes`.
- Added `createdAt` for new sessions and `legacyMetadata` for migrated records.
- Fresh profiles now start with an empty Study Planner; historical records are created only from genuine Version 1.1 data.
- Historical sessions retain actual duration only, with null date, category when uncertain, and planned duration.
- `Research` and unknown legacy types are retained in metadata and counted under `Unclassified`, rather than guessed into an approved category.
- Corrected the one-time backup key to `bilal_productivity_hub_backup_pre_v1_2`.
- Corrected analytics, planner validation and immutable session operations; added regression coverage.

### Preserved
- Separate Version 1.2 storage key: `bilal_productivity_hub_v1_2`.
- Version 1.1 storage key remains read-only and is never deleted.
- Existing Task Management, Project Tracker, navigation and responsive styling remain part of the application.
- No external runtime dependencies or backend are required.

### Verification
- JavaScript syntax checks and Node.js automated tests are documented in `docs/TEST_REPORT.md`.
- Real-browser verification remains a manual step; see `tests/regression-checklist.md`.

## Version 1.1 — Stage 3: Task Management
- Task create, edit, complete, reopen and delete.
- Search and filters by status, priority and category.
- Input validation, safe DOM rendering and localStorage persistence.

## Version 1.0 — Stage 2: Foundation
- Dashboard, Task Management, Study Planner and Project Tracker navigation shell.
- Static starter data and responsive layout.
