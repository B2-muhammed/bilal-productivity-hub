"use strict";

/** Pure study analytics. Completed actual time only; weeks are Monday-Sunday. */
(function (root) {
  const MIN_WEEKLY_MINUTES = 600;
  const UPPER_WEEKLY_MINUTES = 900;
  const CATEGORIES = ["MSc AI", "BAIRA", "Green Digital Ethiopia", "Portfolio"];

  function isValidDateString(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
  }

  function parseDateUTC(value) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  function formatDateUTC(date) {
    const y = String(date.getUTCFullYear()).padStart(4, "0");
    const m = String(date.getUTCMonth() + 1).padStart(2, "0");
    const d = String(date.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getWeekRange(dateStr) {
    if (!isValidDateString(dateStr)) return null;
    const date = parseDateUTC(dateStr);
    const offsetFromMonday = (date.getUTCDay() + 6) % 7;
    const start = new Date(date.getTime() - offsetFromMonday * 86400000);
    const end = new Date(start.getTime() + 6 * 86400000);
    return { start: formatDateUTC(start), end: formatDateUTC(end) };
  }

  function isCountable(session) {
    return !!session && session.status === "completed" &&
      Number.isFinite(session.actualDurationMinutes) && session.actualDurationMinutes > 0;
  }

  function totalCompletedMinutes(sessions) {
    return sessions.reduce((sum, s) => sum + (isCountable(s) ? s.actualDurationMinutes : 0), 0);
  }

  function totalPlannedMinutes(sessions) {
    return sessions.reduce((sum, s) => sum + (s && s.status === "planned" &&
      Number.isFinite(s.plannedDurationMinutes) ? s.plannedDurationMinutes : 0), 0);
  }

  function weeklyCompletedMinutes(sessions, anchorDate) {
    const range = getWeekRange(anchorDate);
    if (!range) return 0;
    return sessions.reduce((sum, s) => {
      if (!isCountable(s) || !isValidDateString(s.date)) return sum;
      return s.date >= range.start && s.date <= range.end ? sum + s.actualDurationMinutes : sum;
    }, 0);
  }

  function categoryBreakdown(sessions) {
    const total = totalCompletedMinutes(sessions);
    const rows = CATEGORIES.map((category) => {
      const minutes = sessions.reduce((sum, s) => sum +
        (isCountable(s) && s.category === category ? s.actualDurationMinutes : 0), 0);
      return { category, minutes, percent: total > 0 ? Math.round(minutes / total * 1000) / 10 : 0 };
    });
    const unclassifiedMinutes = sessions.reduce((sum, s) => sum +
      (isCountable(s) && !CATEGORIES.includes(s.category) ? s.actualDurationMinutes : 0), 0);
    if (unclassifiedMinutes > 0) rows.push({ category: "Unclassified", minutes: unclassifiedMinutes, percent: 0 });
    let remainingTenths = 1000;
    const positiveRows = rows.filter((row) => row.minutes > 0);
    positiveRows.forEach((row, index) => {
      row.percent = index === positiveRows.length - 1
        ? remainingTenths / 10
        : Math.round(row.minutes / total * 1000) / 10;
      remainingTenths -= Math.round(row.percent * 10);
    });
    return rows;
  }

  function weeklyProgress(minutes) {
    let status = "within-target";
    if (minutes < MIN_WEEKLY_MINUTES) status = "below-minimum";
    else if (minutes > UPPER_WEEKLY_MINUTES) status = "above-upper";
    return { minutes, minTarget: MIN_WEEKLY_MINUTES, upperTarget: UPPER_WEEKLY_MINUTES,
      status, percentOfUpper: Math.min(100, Math.round(minutes / UPPER_WEEKLY_MINUTES * 100)) };
  }

  function minutesToHours(minutes) { return Math.round(minutes / 60 * 100) / 100; }

  function formatMinutes(minutes) {
    if (!Number.isFinite(minutes)) return "—";
    const total = Math.max(0, Math.round(minutes));
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  }

  const api = { MIN_WEEKLY_MINUTES, UPPER_WEEKLY_MINUTES, CATEGORIES, isValidDateString,
    getWeekRange, totalCompletedMinutes, totalPlannedMinutes, weeklyCompletedMinutes,
    categoryBreakdown, weeklyProgress, minutesToHours, formatMinutes };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BilalStudyAnalytics = api;
})(typeof window !== "undefined" ? window : globalThis);
