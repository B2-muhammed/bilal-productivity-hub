"use strict";

/** Safe Version 1.2 storage. The Version 1.1 key is read-only. */
(function (root) {
  const STORAGE_KEY = "bilal_productivity_hub_v1_2";
  const LEGACY_STORAGE_KEY = "bilal_productivity_hub_v1_1";
  const BACKUP_STORAGE_KEY = "bilal_productivity_hub_backup_pre_v1_2";
  const SCHEMA_VERSION = 2;

  function cloneData(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function isValidStateShape(candidate) {
    return !!candidate && typeof candidate === "object" &&
      Array.isArray(candidate.tasks) && Array.isArray(candidate.studySessions) &&
      Array.isArray(candidate.projects);
  }

  function isCurrentSchema(candidate) {
    return isValidStateShape(candidate) && candidate.schemaVersion === SCHEMA_VERSION;
  }

  function getStorage(storageProvider) {
    if (storageProvider) return storageProvider;
    try { return typeof window !== "undefined" ? window.localStorage : null; }
    catch (_) { return null; }
  }

  function loadState(fallbackState, storageProvider) {
    const storage = getStorage(storageProvider);
    const safeFallback = cloneData(fallbackState);
    if (!storage) return { state: safeFallback, error: "Browser storage is unavailable. Changes will not persist after refresh." };
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return { state: safeFallback, error: null };
      const parsed = JSON.parse(raw);
      if (!isCurrentSchema(parsed)) return { state: safeFallback, error: "Saved data had an unexpected format. Your stored data was not changed; defaults are shown." };
      return { state: parsed, error: null };
    } catch (err) {
      return { state: safeFallback, error: `Could not load saved data (${err.message}). Your stored data was not changed.` };
    }
  }

  function saveState(state, storageProvider) {
    const storage = getStorage(storageProvider);
    if (!storage) return { ok: false, error: "Browser storage is unavailable. Changes cannot be saved." };
    if (!isCurrentSchema(state)) return { ok: false, error: "Refusing to save data with an invalid Version 1.2 schema." };
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: `Could not save changes to browser storage (${err.message}).` };
    }
  }

  const api = { STORAGE_KEY, LEGACY_STORAGE_KEY, BACKUP_STORAGE_KEY, SCHEMA_VERSION,
    cloneData, getStorage, loadState, saveState, isValidStateShape, isCurrentSchema };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BilalStorage = api;
})(typeof window !== "undefined" ? window : globalThis);
