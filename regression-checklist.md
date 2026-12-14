# Browser Regression Checklist — Version 1.2 corrected baseline

Tester: ____________  Date: ____________  Browser and version: ____________

Mark an item only after performing it in a real browser.

## Application and existing modules
- [ ] Dashboard loads without console errors.
- [ ] Navigation between all four modules works.
- [ ] Project Tracker displays the four existing projects.
- [ ] Task create, edit, complete, reopen, delete, search and filters work.
- [ ] Task categories remain independent from Study Planner categories.

## Fresh Study Planner
- [ ] Fresh profile shows no pre-populated historical study sessions.
- [ ] New session requires topic, one of the four approved categories, date and planned minutes.
- [ ] Create, edit, complete and delete actions work.
- [ ] Actual duration is entered separately and is not assumed to equal planned duration.
- [ ] Invalid actual minutes are rejected.
- [ ] Search, category, status and date filters work.

## Analytics
- [ ] Planned sessions do not increase completed study time.
- [ ] Completing a session updates Dashboard completed hours.
- [ ] Week range runs Monday through Sunday.
- [ ] Weekly targets display 10 hours and 15 hours.
- [ ] Category breakdown reflects the four approved categories.
- [ ] Unclassified historical minutes appear in an Unclassified row.
- [ ] Undated historical sessions do not contribute to weekly totals.

## Controlled migration test (use a disposable browser profile)
- [ ] Set up the controlled Version 1.1 data from `docs/STORAGE_AND_MIGRATION.md`.
- [ ] Reload and confirm 240 historical minutes total.
- [ ] Confirm 150 minutes map to MSc AI and 90 minutes appear as Unclassified.
- [ ] Confirm historical planned duration and date are blank/null.
- [ ] Confirm the Version 1.1 key is unchanged.
- [ ] Confirm the `bilal_productivity_hub_backup_pre_v1_2` key contains the raw original JSON.
- [ ] Reload again and confirm records are not duplicated.

## Layout and persistence
- [ ] Refresh preserves saved changes.
- [ ] Layout works at phone width (approximately 375px).
- [ ] Forms are usable by keyboard and focus remains visible.
