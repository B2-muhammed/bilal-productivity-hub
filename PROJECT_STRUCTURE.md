# Project Structure

## Files

| Path | Purpose |
|---|---|
| `index.html` | Page markup for all four modules; loads scripts in dependency order |
| `css/styles.css` | Responsive styles (sidebar layout, forms, badges, progress bars) |
| `js/storage.js` | Storage keys, schema version, safe `loadState` / `saveState` |
| `js/migration.js` | Version 1.1 to 1.2 migration and `loadWithMigration` |
| `js/study-analytics.js` | Pure analytics: week ranges, totals, targets, category breakdown |
| `js/study-planner.js` | Pure session logic: validation, create, edit, complete, delete, filter, sort |
| `js/app.js` | Initial data, task logic, DOM rendering and event wiring |
| `tests/` | Node.js test scripts and the browser regression checklist |
| `docs/` | This documentation |

## Script load order

```text
storage.js -> migration.js -> study-analytics.js -> study-planner.js -> app.js
```

`migration.js` needs `storage.js`; `study-planner.js` needs `study-analytics.js`; `app.js` needs all of them.

## Architecture

- **Pure logic, thin UI.** Planner, analytics and migration modules contain no DOM code and never mutate their inputs, so Node.js can test them directly.
- **Dual-environment modules.** Each module is an IIFE that sets `module.exports` under Node.js or a `window.Bilal...` global in the browser.
- **Single state object.** `app.js` keeps one `appState` (`tasks`, `studySessions`, `projects`, `schemaVersion`). Every change replaces the state, saves it and re-renders.
- **Safe rendering.** User text is written with `textContent`, never `innerHTML`.
- **Load flow.** `initApp` calls `BilalMigration.loadWithMigration`, which returns saved v1.2 data, migrated v1.1 data, or the defaults.

## Globals

`BilalStorage`, `BilalMigration`, `BilalStudyAnalytics`, `BilalStudyPlanner`.
