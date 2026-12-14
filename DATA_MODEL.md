# Data Model — Version 1.2 corrected baseline

All application data is stored in one JSON object under `bilal_productivity_hub_v1_2` (`schemaVersion: 2`). Version 1.1 data is retained under its original key and is never modified by this application.

```json
{ "schemaVersion": 2, "tasks": [], "studySessions": [], "projects": [] }
```

## Task (unchanged)

Tasks retain the Version 1.1 fields and behaviour: `id`, `title`, `description`, `priority`, `deadline`, `category`, and `completed`. Task categories are independent of Study Planner categories.

## New study session

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique `s-<n>` identifier |
| `topic` | string | 2–120 characters |
| `category` | string | `MSc AI`, `BAIRA`, `Green Digital Ethiopia`, or `Portfolio` |
| `date` | string | Valid `YYYY-MM-DD` date |
| `plannedDurationMinutes` | integer | 1–1440 |
| `actualDurationMinutes` | integer or null | Null while planned; 1–1440 when completed |
| `status` | string | `planned` or `completed` |
| `notes` | string | Up to 500 characters |
| `createdAt` | string | ISO 8601 timestamp |

Example:

```json
{
  "id": "s-1",
  "topic": "Machine Learning Foundations",
  "category": "MSc AI",
  "date": "2026-12-15",
  "plannedDurationMinutes": 120,
  "actualDurationMinutes": null,
  "status": "planned",
  "notes": "",
  "createdAt": "2026-12-15T10:00:00.000Z"
}
```

## Historical migrated session

Historical records are undated and have no planned duration. Their original legacy classification is preserved rather than guessed.

```json
{
  "id": "hist-2",
  "topic": "Agentic AI Literature Review",
  "category": null,
  "date": null,
  "plannedDurationMinutes": null,
  "actualDurationMinutes": 90,
  "status": "completed",
  "notes": "Migrated from Version 1.1",
  "createdAt": null,
  "legacyMetadata": {
    "originalType": "Research",
    "originalHours": 1.5,
    "sourceVersion": "1.1"
  }
}
```

## Analytics rules

- Only completed sessions with a positive integer `actualDurationMinutes` count toward completed study time.
- Planned sessions contribute only to planned-time totals.
- Weekly totals use valid dates and Monday–Sunday weeks. Undated historical records are excluded.
- Historical sessions count toward all-time totals and appear under `Unclassified` when their category is null.
- Weekly targets are 600 minutes (10 hours) and 900 minutes (15 hours).

## Legacy Version 1.1 input

`Coursework` is mapped to `MSc AI`, the only approved category with a defensible mapping from the legacy label. `Research` and all unknown labels are retained in `legacyMetadata.originalType` and mapped to `category: null`. Legacy hours become `actualDurationMinutes` only; `plannedDurationMinutes` remains null.

## Project

Projects retain the existing `id`, `name`, `category`, `status`, and `progress` fields.
