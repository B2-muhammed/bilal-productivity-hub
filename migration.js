"use strict";

/** Safe, one-time Version 1.1 -> 1.2 migration. */
(function (root) {
  const Storage = typeof module !== "undefined" && module.exports
    ? require("./storage") : root.BilalStorage;

  function migrateLegacySessions(legacySessions, existingSessions) {
    const existingIds = new Set((existingSessions || []).map((s) => String(s.id)));
    const sessions = [];
    let skipped = 0;
    (Array.isArray(legacySessions) ? legacySessions : []).forEach((legacy) => {
      const hours = legacy ? Number(legacy.hours) : NaN;
      if (!legacy || legacy.id === undefined || !Number.isFinite(hours) || hours <= 0) { skipped += 1; return; }
      const id = `hist-${legacy.id}`;
      if (existingIds.has(id)) return;
      const actualDurationMinutes = Math.round(hours * 60);
      if (actualDurationMinutes < 1) { skipped += 1; return; }
      existingIds.add(id);
      const originalType = typeof legacy.type === "string" ? legacy.type : "Unknown";
      // Only the known Coursework label has a defensible mapping. Research is ambiguous.
      const category = originalType === "Coursework" ? "MSc AI" : null;
      sessions.push({ id,
        topic: typeof legacy.topic === "string" && legacy.topic.trim() ? legacy.topic.trim() : "Untitled session",
        category, date: null, plannedDurationMinutes: null, actualDurationMinutes,
        status: "completed", notes: "Migrated from Version 1.1", createdAt: null,
        legacyMetadata: { originalType, originalHours: hours, sourceVersion: "1.1" } });
    });
    return { sessions, skipped };
  }

  function buildMigratedState(legacyState) {
    const result = migrateLegacySessions(legacyState.studySessions, []);
    return { state: { schemaVersion: Storage.SCHEMA_VERSION,
      tasks: Storage.cloneData(legacyState.tasks),
      projects: Storage.cloneData(legacyState.projects),
      studySessions: result.sessions }, skipped: result.skipped };
  }

  function loadWithMigration(fallbackState, storageProvider) {
    const storage = Storage.getStorage(storageProvider);
    const fallback = Storage.cloneData(fallbackState);
    if (!storage) return { state: fallback,
      error: "Browser storage is unavailable. Changes will not persist after refresh.", migrated: false, skipped: 0 };

    let currentRaw;
    let legacyRaw;
    try {
      currentRaw = storage.getItem(Storage.STORAGE_KEY);
      legacyRaw = currentRaw ? null : storage.getItem(Storage.LEGACY_STORAGE_KEY);
    } catch (err) {
      return { state: fallback, error: `Could not read saved data (${err.message}).`, migrated: false, skipped: 0 };
    }

    if (currentRaw) {
      const loaded = Storage.loadState(fallbackState, storage);
      return { state: loaded.state, error: loaded.error, migrated: false, skipped: 0 };
    }
    if (!legacyRaw) return { state: fallback, error: null, migrated: false, skipped: 0 };

    let legacy;
    try { legacy = JSON.parse(legacyRaw); }
    catch (_) { return { state: fallback,
      error: "Version 1.1 data is invalid JSON. The original data was left untouched.", migrated: false, skipped: 0 }; }
    if (!Storage.isValidStateShape(legacy)) return { state: fallback,
      error: "Version 1.1 data has an unexpected format. The original data was left untouched.", migrated: false, skipped: 0 };

    const { state, skipped } = buildMigratedState(legacy);
    const skipNote = skipped ? `${skipped} invalid Version 1.1 study record(s) were skipped.` : null;
    try {
      if (!storage.getItem(Storage.BACKUP_STORAGE_KEY)) storage.setItem(Storage.BACKUP_STORAGE_KEY, legacyRaw);
      storage.setItem(Storage.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      return { state: fallback,
        error: `Migration could not be saved (${err.message}). The Version 1.1 data remains untouched.`, migrated: false, skipped };
    }
    return { state, error: skipNote, migrated: true, skipped };
  }

  const api = { migrateLegacySessions, buildMigratedState, loadWithMigration };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BilalMigration = api;
})(typeof window !== "undefined" ? window : globalThis);
