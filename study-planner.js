"use strict";

/** Immutable study-session validation and state operations. */
(function (root) {
  const Analytics = typeof module !== "undefined" && module.exports
    ? require("./study-analytics") : root.BilalStudyAnalytics;
  const CATEGORIES = Analytics.CATEGORIES;
  const MIN_SESSION_MINUTES = 1;
  const MAX_SESSION_MINUTES = 1440;
  const MINUTES_ERROR = `must be a whole number of minutes between ${MIN_SESSION_MINUTES} and ${MAX_SESSION_MINUTES}.`;

  function parseMinutes(value) {
    let n;
    if (typeof value === "number") n = value;
    else if (typeof value === "string" && /^\d+$/.test(value.trim())) n = Number(value.trim());
    else return null;
    return Number.isInteger(n) && n >= MIN_SESSION_MINUTES && n <= MAX_SESSION_MINUTES ? n : null;
  }

  function validateSessionInput(input, options) {
    const data = input || {};
    const historical = !!(options && options.historical);
    const requireDate = !historical;
    const errors = [];
    const topic = typeof data.topic === "string" ? data.topic.trim() : "";
    const notes = typeof data.notes === "string" ? data.notes.trim() : "";
    const category = data.category === "" || data.category === undefined ? null : data.category;
    const date = typeof data.date === "string" ? data.date.trim() : "";
    const plannedDurationMinutes = historical && (data.plannedDurationMinutes === null || data.plannedDurationMinutes === "")
      ? null : parseMinutes(data.plannedDurationMinutes);

    if (!topic) errors.push("Session topic is required.");
    else if (topic.length < 2) errors.push("Session topic must be at least 2 characters.");
    else if (topic.length > 120) errors.push("Session topic must be 120 characters or fewer.");

    if (historical) {
      if (category !== null && !CATEGORIES.includes(category)) errors.push("Historical category must be an approved category or unclassified.");
    } else if (!CATEGORIES.includes(category)) {
      errors.push("Select one of the four approved study categories.");
    }

    if (!date) {
      if (requireDate) errors.push("A session date is required.");
    } else if (!Analytics.isValidDateString(date)) errors.push("Session date must be a valid date (YYYY-MM-DD).");

    if (!historical && plannedDurationMinutes === null) errors.push(`Planned minutes ${MINUTES_ERROR}`);
    if (historical && plannedDurationMinutes !== null) errors.push("Historical sessions must not have a planned duration.");
    if (notes.length > 500) errors.push("Notes must be 500 characters or fewer.");
    return { valid: errors.length === 0, errors,
      sanitized: { topic, category, date: date || null, plannedDurationMinutes, notes } };
  }

  function generateNextSessionId(sessions) {
    let max = 0;
    (sessions || []).forEach((s) => {
      const match = /^s-(\d+)$/.exec(String(s.id));
      if (match) max = Math.max(max, Number(match[1]));
    });
    return `s-${max + 1}`;
  }

  function createSession(state, rawInput) {
    const validation = validateSessionInput(rawInput);
    if (!validation.valid) return { ok: false, errors: validation.errors, state };
    const createdAt = new Date().toISOString();
    const session = { id: generateNextSessionId(state.studySessions), ...validation.sanitized,
      status: "planned", actualDurationMinutes: null, createdAt };
    return { ok: true, errors: [], session,
      state: { ...state, studySessions: [session, ...state.studySessions] } };
  }

  function updateSession(state, sessionId, rawInput) {
    const existing = state.studySessions.find((s) => s.id === sessionId);
    if (!existing) return { ok: false, errors: ["Session not found."], state };
    const historical = !!existing.legacyMetadata;
    const input = { ...rawInput };
    if (historical) {
      input.category = existing.category;
      input.date = "";
      input.plannedDurationMinutes = null;
    }
    const validation = validateSessionInput(input, { historical });
    const errors = [...validation.errors];
    let actualDurationMinutes = existing.actualDurationMinutes;
    if (existing.status === "completed" && rawInput.actualDurationMinutes !== undefined) {
      actualDurationMinutes = parseMinutes(rawInput.actualDurationMinutes);
      if (actualDurationMinutes === null) errors.push(`Actual minutes ${MINUTES_ERROR}`);
    }
    if (errors.length) return { ok: false, errors, state };
    const updated = { ...existing, ...validation.sanitized, actualDurationMinutes };
    return { ok: true, errors: [], state: { ...state,
      studySessions: state.studySessions.map((s) => s.id === sessionId ? updated : s) } };
  }

  function completeSession(state, sessionId, actualMinutesInput) {
    const existing = state.studySessions.find((s) => s.id === sessionId);
    if (!existing) return { ok: false, errors: ["Session not found."], state };
    if (existing.status !== "planned") return { ok: false, errors: ["Only planned sessions can be completed."], state };
    const actualDurationMinutes = parseMinutes(actualMinutesInput);
    if (actualDurationMinutes === null) return { ok: false,
      errors: [`Actual study minutes ${MINUTES_ERROR}`], state };
    return { ok: true, errors: [], state: { ...state,
      studySessions: state.studySessions.map((s) => s.id === sessionId
        ? { ...s, status: "completed", actualDurationMinutes } : s) } };
  }

  function deleteSession(state, sessionId) {
    if (!state.studySessions.some((s) => s.id === sessionId))
      return { ok: false, errors: ["Session not found."], state };
    return { ok: true, errors: [], state: { ...state,
      studySessions: state.studySessions.filter((s) => s.id !== sessionId) } };
  }

  function filterSessions(sessions, filters) {
    const f = filters || {};
    const query = (f.search || "").trim().toLowerCase();
    const hasDateFilter = Boolean(f.dateFrom || f.dateTo);
    return sessions.filter((s) => {
      if (f.category && f.category !== "all" && s.category !== (f.category === "unclassified" ? null : f.category)) return false;
      if (f.status && f.status !== "all" && s.status !== f.status) return false;
      if (hasDateFilter && (!s.date || (f.dateFrom && s.date < f.dateFrom) || (f.dateTo && s.date > f.dateTo))) return false;
      if (query && !(s.topic || "").toLowerCase().includes(query) && !(s.notes || "").toLowerCase().includes(query)) return false;
      return true;
    });
  }

  function sortSessions(sessions) {
    return [...sessions].sort((a, b) => {
      if (a.date && b.date) return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    });
  }

  const api = { CATEGORIES, MIN_SESSION_MINUTES, MAX_SESSION_MINUTES, parseMinutes,
    validateSessionInput, generateNextSessionId, createSession, updateSession,
    completeSession, deleteSession, filterSessions, sortSessions };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BilalStudyPlanner = api;
})(typeof window !== "undefined" ? window : globalThis);
