# Storage and Migration

## Storage keys

| Key | Purpose |
|---|---|
| `bilal_productivity_hub_v1_2` | Version 1.2 state (`schemaVersion: 2`) |
| `bilal_productivity_hub_v1_1` | Original Version 1.1 state; read-only to this app |
| `bilal_productivity_hub_backup_pre_v1_2` | One-time raw backup of Version 1.1 data; existing backup is never overwritten |

The earlier key `bilal_productivity_hub_v1_1_backup`, if present from a prior build, is left untouched.

## Startup behaviour

1. If a Version 1.2 value exists, load it; do not migrate again.
2. Otherwise, if genuine Version 1.1 data exists, validate and migrate it.
3. If neither key contains data, start with an empty Study Planner. Starter tasks and projects remain available.

## Migration rules

- Copy tasks and projects unchanged.
- Migrate valid legacy study records as completed, undated historical sessions with stable `hist-<oldId>` identifiers.
- Convert legacy hours to `actualDurationMinutes` only. Historical `plannedDurationMinutes` is null.
- Map `Coursework` to `MSc AI`. Preserve `Research` and unknown classifications in `legacyMetadata.originalType` and set `category` to null rather than guessing.
- Write the original raw Version 1.1 JSON to `bilal_productivity_hub_backup_pre_v1_2` only when that backup key is empty.
- Never write to or remove the Version 1.1 key.

## Backup and recovery

Inspect current data in the browser console:

```js
JSON.parse(localStorage.getItem("bilal_productivity_hub_v1_2"));
```

Export the returned JSON before restoring or re-running migration. To re-run migration from the untouched Version 1.1 key, remove the Version 1.2 key and reload:

```js
localStorage.removeItem("bilal_productivity_hub_v1_2");
location.reload();
```

This discards Version 1.2 changes made after migration. Export them first. The original Version 1.1 key is not changed.

## Controlled migration test data

Use a test browser profile or clear test origin, not your real profile:

```js
localStorage.setItem("bilal_productivity_hub_v1_1", JSON.stringify({
  tasks: [],
  studySessions: [
    { id: 1, topic: "Machine Learning Foundations", type: "Coursework", hours: 2.5 },
    { id: 2, topic: "Agentic AI Literature Review", type: "Research", hours: 1.5 }
  ],
  projects: []
}));
localStorage.removeItem("bilal_productivity_hub_v1_2");
location.reload();
```

Expected result: 150 minutes classified as `MSc AI`, 90 minutes classified as `Unclassified`, 240 minutes total, and zero historical minutes included in the current week. The original Version 1.1 JSON remains unchanged.
