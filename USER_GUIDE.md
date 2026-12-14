# User Guide

## Opening the app

Open `index.html` in a modern browser. Use the navigation to switch between Dashboard, Task Management, Study Planner and Project Tracker.

## Tasks

Create tasks with a title, priority and task category. Optional description and deadline fields are available. Tasks can be edited, completed, reopened, deleted, searched and filtered. Task categories are separate from Study Planner categories.

## Planning a study session

1. Open **Study Planner**.
2. Enter a topic and select one category: **MSc AI**, **BAIRA**, **Green Digital Ethiopia**, or **Portfolio**.
3. Select the session date and enter planned minutes (whole number, 1–1440).
4. Add optional notes and select **Plan Session**.

New profiles start with an empty Study Planner. Historical sessions appear only when genuine Version 1.1 data is migrated.

## Completing a session

Select **Complete** on a planned session, enter the actual minutes studied and save. Actual time is required; it is not automatically assumed to equal the planned time. Invalid values are rejected.

## Editing and deleting

Use **Edit** to change a session. Completed sessions also allow actual duration to be corrected. Historical migrated sessions remain undated and retain their original legacy classification metadata. **Delete** asks for confirmation.

## Searching and filtering

Search matches topic and notes. Filter by category, status and inclusive date range. The **Unclassified historical** filter finds legacy records whose original category cannot safely be mapped. Undated records are excluded whenever a date range is applied.

## Study Analytics

- **Completed Study Time:** all completed actual minutes, including historical records.
- **Planned:** minutes in sessions that are still planned; not included in completed time.
- **Completed This Week:** dated completed sessions in the selected Monday–Sunday week.
- **Weekly target:** 10-hour minimum and 15-hour upper target.
- **Time by Category:** approved categories plus an `Unclassified` row when historical or otherwise uncategorised completed time exists.

## Your data

Data is stored in this browser's localStorage. It is not synced between devices. Read `STORAGE_AND_MIGRATION.md` before testing migration or changing storage keys. Never remove your Version 1.1 key if you may need to recover the original data.
