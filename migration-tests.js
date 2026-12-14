"use strict";
const assert = require("assert");
const Storage = require("../js/storage");
const Migration = require("../js/migration");
let passed = 0;
function test(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }
function memoryStorage(seed = {}) {
  const data = { ...seed };
  return { data, getItem(k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem(k, v) { data[k] = String(v); }, removeItem(k) { delete data[k]; } };
}
const fallback = { schemaVersion: 2, tasks: [], studySessions: [], projects: [] };
const legacy = { tasks: [{ id: 1, title: "Keep task" }], projects: [{ id: "p1", name: "Keep project" }],
  studySessions: [
    { id: 1, topic: "Machine Learning Foundations", type: "Coursework", hours: 2.5 },
    { id: 2, topic: "Agentic AI Literature Review", type: "Research", hours: 1.5 },
  ] };
test("uses approved independent storage and backup keys", () => {
  assert.strictEqual(Storage.STORAGE_KEY, "bilal_productivity_hub_v1_2");
  assert.strictEqual(Storage.LEGACY_STORAGE_KEY, "bilal_productivity_hub_v1_1");
  assert.strictEqual(Storage.BACKUP_STORAGE_KEY, "bilal_productivity_hub_backup_pre_v1_2");
});
test("maps only known Coursework to MSc AI and leaves Research unclassified", () => {
  const r = Migration.migrateLegacySessions(legacy.studySessions, []);
  assert.strictEqual(r.sessions.length, 2);
  assert.strictEqual(r.sessions[0].category, "MSc AI");
  assert.strictEqual(r.sessions[1].category, null);
  assert.strictEqual(r.sessions[1].legacyMetadata.originalType, "Research");
  assert.strictEqual(r.sessions[0].actualDurationMinutes, 150);
  assert.strictEqual(r.sessions[0].plannedDurationMinutes, null);
  assert.strictEqual(r.sessions[0].date, null);
});
test("preserves unknown legacy classifications rather than defaulting", () => {
  const r = Migration.migrateLegacySessions([{ id: 3, topic: "Other", type: "Unclear", hours: 1 }], []);
  assert.strictEqual(r.sessions[0].category, null);
  assert.strictEqual(r.sessions[0].legacyMetadata.originalType, "Unclear");
});
test("copies tasks and projects and produces exactly four historical hours", () => {
  const r = Migration.buildMigratedState(legacy);
  assert.deepStrictEqual(r.state.tasks, legacy.tasks);
  assert.deepStrictEqual(r.state.projects, legacy.projects);
  assert.strictEqual(r.state.studySessions.reduce((n, s) => n + s.actualDurationMinutes, 0), 240);
});
test("migrates only when v1.2 key is absent and preserves raw v1.1", () => {
  const raw = JSON.stringify(legacy); const store = memoryStorage({ [Storage.LEGACY_STORAGE_KEY]: raw });
  const r = Migration.loadWithMigration(fallback, store);
  assert.strictEqual(r.migrated, true);
  assert.strictEqual(store.getItem(Storage.LEGACY_STORAGE_KEY), raw);
  assert.strictEqual(store.getItem(Storage.BACKUP_STORAGE_KEY), raw);
  assert.strictEqual(JSON.parse(store.getItem(Storage.STORAGE_KEY)).studySessions.length, 2);
});
test("does not overwrite an existing backup", () => {
  const raw = JSON.stringify(legacy); const store = memoryStorage({ [Storage.LEGACY_STORAGE_KEY]: raw, [Storage.BACKUP_STORAGE_KEY]: "older-backup" });
  Migration.loadWithMigration(fallback, store);
  assert.strictEqual(store.getItem(Storage.BACKUP_STORAGE_KEY), "older-backup");
});
test("does not rerun migration when v1.2 data already exists", () => {
  const state = { ...fallback, marker: true }; const store = memoryStorage({
    [Storage.LEGACY_STORAGE_KEY]: JSON.stringify(legacy), [Storage.STORAGE_KEY]: JSON.stringify(state) });
  const r = Migration.loadWithMigration(fallback, store);
  assert.strictEqual(r.migrated, false); assert.strictEqual(r.state.marker, true);
});
test("fresh profile stays empty and does not create historical sessions", () => {
  const store = memoryStorage(); const r = Migration.loadWithMigration(fallback, store);
  assert.strictEqual(r.migrated, false); assert.deepStrictEqual(r.state.studySessions, []);
});
test("rejects malformed legacy data without changing its key", () => {
  const raw = "not-json"; const store = memoryStorage({ [Storage.LEGACY_STORAGE_KEY]: raw });
  const r = Migration.loadWithMigration(fallback, store);
  assert.strictEqual(r.migrated, false); assert.strictEqual(store.getItem(Storage.LEGACY_STORAGE_KEY), raw);
  assert.strictEqual(store.getItem(Storage.STORAGE_KEY), null);
});
test("deduplicates IDs and skips invalid records", () => {
  const rows = [{ id: 1, topic: "A", type: "Coursework", hours: 1 }, { id: 1, topic: "A", type: "Coursework", hours: 1 }, { id: 2, hours: 0 }];
  const r = Migration.migrateLegacySessions(rows, []);
  assert.strictEqual(r.sessions.length, 1); assert.strictEqual(r.skipped, 1);
});
console.log(`\nMigration tests: ${passed} passed`);
