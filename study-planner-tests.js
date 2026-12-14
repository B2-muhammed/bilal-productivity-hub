"use strict";
const assert = require("assert");
const P = require("../js/study-planner");
const { initialState } = require("../js/app");
let passed = 0;
function test(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }
const valid = { topic: "Gradient descent", category: "MSc AI", date: "2026-12-15", plannedDurationMinutes: "90", notes: "Chapter 4" };
function baseState() { return JSON.parse(JSON.stringify(initialState)); }
test("new profile starts with no seeded study history", () => assert.deepStrictEqual(baseState().studySessions, []));
test("creates a planned session with unique ID and creation timestamp", () => {
  const r = P.createSession(baseState(), valid); assert.ok(r.ok); assert.strictEqual(r.session.id, "s-1");
  assert.strictEqual(r.session.status, "planned"); assert.strictEqual(r.session.actualDurationMinutes, null);
  assert.strictEqual(r.session.plannedDurationMinutes, 90); assert.ok(r.session.createdAt);
});
test("does not mutate original state and generates unique incrementing IDs", () => {
  const state = baseState(); const snapshot = JSON.stringify(state);
  let next = P.createSession(state, valid).state; assert.strictEqual(JSON.stringify(state), snapshot);
  next = P.createSession(next, valid).state;
  assert.deepStrictEqual(next.studySessions.map((s) => s.id), ["s-2", "s-1"]);
});
test("accepts only the four approved categories and valid input", () => {
  assert.deepStrictEqual(P.CATEGORIES, ["MSc AI", "BAIRA", "Green Digital Ethiopia", "Portfolio"]);
  assert.ok(P.createSession(baseState(), valid).ok);
  ["Coursework", "Research", "Other", ""].forEach((category) => assert.ok(!P.createSession(baseState(), { ...valid, category }).ok));
  assert.ok(!P.createSession(baseState(), { ...valid, date: "2026-02-30" }).ok);
  assert.ok(!P.createSession(baseState(), { ...valid, plannedDurationMinutes: "1.5" }).ok);
});
test("updates a session immutably", () => {
  const created = P.createSession(baseState(), valid); const id = created.session.id;
  const result = P.updateSession(created.state, id, { ...valid, topic: "Backpropagation", plannedDurationMinutes: "45" });
  assert.ok(result.ok); assert.strictEqual(result.state.studySessions[0].topic, "Backpropagation");
  assert.strictEqual(result.state.studySessions[0].plannedDurationMinutes, 45);
});
test("completes only with a valid actual duration", () => {
  const created = P.createSession(baseState(), valid);
  const done = P.completeSession(created.state, created.session.id, "75");
  assert.ok(done.ok); assert.strictEqual(done.state.studySessions[0].actualDurationMinutes, 75);
  assert.strictEqual(done.state.studySessions[0].plannedDurationMinutes, 90);
  ["0", "-1", "1.5", "1441", "abc", ""].forEach((v) => assert.ok(!P.completeSession(created.state, created.session.id, v).ok));
});
test("rejects repeat completion and unknown IDs", () => {
  const c = P.createSession(baseState(), valid); const d = P.completeSession(c.state, c.session.id, 70);
  assert.ok(!P.completeSession(d.state, c.session.id, 60).ok);
  assert.ok(!P.updateSession(c.state, "missing", valid).ok);
});
test("preserves historical unclassified metadata and permits undated edits", () => {
  const state = baseState();
  const historical = { id: "hist-2", topic: "Literature review", category: null, date: null,
    plannedDurationMinutes: null, actualDurationMinutes: 90, status: "completed", notes: "Migrated",
    createdAt: null, legacyMetadata: { originalType: "Research", originalHours: 1.5, sourceVersion: "1.1" } };
  state.studySessions = [historical];
  const result = P.updateSession(state, "hist-2", { topic: "Updated literature review", category: "", date: "",
    plannedDurationMinutes: "", notes: "Edited", actualDurationMinutes: "90" });
  assert.ok(result.ok, result.errors && result.errors.join(" "));
  const updated = result.state.studySessions[0];
  assert.strictEqual(updated.category, null); assert.strictEqual(updated.date, null);
  assert.strictEqual(updated.plannedDurationMinutes, null); assert.strictEqual(updated.legacyMetadata.originalType, "Research");
});
test("filters by category, status, date and search; sorts newest first", () => {
  const rows = [
    { id: "a", topic: "Linear algebra", category: "MSc AI", status: "planned", date: "2026-12-14", notes: "Eigenvectors" },
    { id: "b", topic: "Transformer survey", category: "BAIRA", status: "completed", date: "2026-12-16", notes: "Attention papers" },
    { id: "c", topic: "Old record", category: null, status: "completed", date: null, notes: "Migrated" },
  ];
  assert.deepStrictEqual(P.filterSessions(rows, { search: "ATTENTION" }).map((s) => s.id), ["b"]);
  assert.deepStrictEqual(P.filterSessions(rows, { category: "unclassified" }).map((s) => s.id), ["c"]);
  assert.deepStrictEqual(P.filterSessions(rows, { dateFrom: "2026-12-15" }).map((s) => s.id), ["b"]);
  assert.deepStrictEqual(P.sortSessions(rows).map((s) => s.id), ["b", "a", "c"]);
});
test("deletes sessions without mutating prior state", () => {
  const c = P.createSession(baseState(), valid); const r = P.deleteSession(c.state, c.session.id);
  assert.ok(r.ok); assert.strictEqual(r.state.studySessions.length, 0); assert.strictEqual(c.state.studySessions.length, 1);
});
console.log(`\nPlanner tests: ${passed} passed`);
