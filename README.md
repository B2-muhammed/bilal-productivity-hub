# Bilal Productivity Hub

**Version 1.2 — corrected Stage 4: Advanced Study Planner**

A lightweight, offline-first productivity dashboard built with plain HTML, CSS and JavaScript. It has no build step, external dependencies or server. Data stays in the browser's `localStorage`.

## Features

- **Dashboard:** task totals, active projects and completed actual study hours.
- **Task Management:** create, edit, complete, reopen and delete tasks; search and filter by status, priority and task category.
- **Study Planner:** plan, edit, complete and delete sessions; record actual duration separately from planned duration.
- **Approved study categories:** `MSc AI`, `BAIRA`, `Green Digital Ethiopia`, and `Portfolio`.
- **Study Analytics:** completed and planned totals, Monday–Sunday weekly progress, 10-hour minimum and 15-hour upper target, category breakdown including `Unclassified` historical time.
- **Project Tracker:** four starter projects.
- **Safe migration:** genuine Version 1.1 data is migrated once. The old key remains read-only; see `docs/STORAGE_AND_MIGRATION.md`.

## Installation

1. Extract the ZIP archive.
2. Open `index.html` in a modern browser, or serve the folder with a static server.
3. No installation, build process or internet connection is required.

## Folder structure

```text
bilal-productivity-hub-v1.2/
├── index.html
├── README.md
├── CHANGELOG.md
├── css/styles.css
├── js/        app.js, storage.js, study-planner.js, study-analytics.js, migration.js
├── assets/    README.md
├── tests/     Node.js tests and browser regression checklist
└── docs/      user guide, data model, migration notes, test report
```

## Run automated tests

Requires Node.js 18 or later:

```bash
node --check js/storage.js
node --check js/study-analytics.js
node --check js/study-planner.js
node --check js/migration.js
node --check js/app.js
node tests/study-analytics-tests.js
node tests/study-planner-tests.js
node tests/migration-tests.js
```

See `docs/TEST_REPORT.md` and complete `tests/regression-checklist.md` in a real browser before relying on the release.

## Storage limitations

Data is local to the browser profile and origin. It is not synced between devices. Clearing site data can delete records. Opening via `file://` and a local HTTP server uses separate storage areas. Export important data before browser maintenance or migration testing.
