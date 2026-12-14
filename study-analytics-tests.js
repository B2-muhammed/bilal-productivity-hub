"use strict";
const assert = require("assert");
const A = require("../js/study-analytics");
let passed = 0;
function test(name, fn) { fn(); passed++; console.log(`PASS ${name}`); }
const completed = [
  { status: "completed", category: "MSc AI", date: "2026-12-14", actualDurationMinutes: 120 },
  { status: "completed", category: "BAIRA", date: "2026-12-16", actualDurationMinutes: 90 },
  { status: "completed", category: null, date: null, actualDurationMinutes: 30, legacyMetadata: { originalType: "Research" } },
  { status: "planned", category: "Portfolio", date: "2026-12-15", plannedDurationMinutes: 60, actualDurationMinutes: null },
];
test("validates calendar dates and rejects impossible dates", () => {
  assert.strictEqual(A.isValidDateString("2026-02-28"), true);
  assert.strictEqual(A.isValidDateString("2026-02-30"), false);
  assert.strictEqual(A.isValidDateString("26-02-28"), false);
});
test("returns Monday-Sunday UTC week range", () => {
  assert.deepStrictEqual(A.getWeekRange("2026-12-16"), { start: "2026-12-14", end: "2026-12-20" });
  assert.strictEqual(A.getWeekRange("bad"), null);
});
test("counts only completed actual duration", () => {
  assert.strictEqual(A.totalCompletedMinutes(completed), 240);
  assert.strictEqual(A.totalPlannedMinutes(completed), 60);
});
test("weekly totals exclude undated historical sessions", () => {
  assert.strictEqual(A.weeklyCompletedMinutes(completed, "2026-12-16"), 210);
});
test("category breakdown accounts for unclassified history", () => {
  const rows = A.categoryBreakdown(completed);
  assert.deepStrictEqual(rows.map((r) => r.category), ["MSc AI", "BAIRA", "Green Digital Ethiopia", "Portfolio", "Unclassified"]);
  assert.strictEqual(rows.reduce((sum, r) => sum + r.minutes, 0), 240);
  assert.strictEqual(rows.reduce((sum, r) => sum + r.percent, 0), 100);
});
test("weekly target boundaries are stable", () => {
  assert.strictEqual(A.weeklyProgress(599).status, "below-minimum");
  assert.strictEqual(A.weeklyProgress(600).status, "within-target");
  assert.strictEqual(A.weeklyProgress(900).status, "within-target");
  assert.strictEqual(A.weeklyProgress(901).status, "above-upper");
});
test("formats minutes and converts to hours", () => {
  assert.strictEqual(A.formatMinutes(0), "0m");
  assert.strictEqual(A.formatMinutes(60), "1h");
  assert.strictEqual(A.formatMinutes(95), "1h 35m");
  assert.strictEqual(A.minutesToHours(90), 1.5);
});
console.log(`\nAnalytics tests: ${passed} passed`);
