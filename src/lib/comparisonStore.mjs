// Comparison selection store: ids only, at most three, shared between React and plain
// Node tests (no JSX, no alias, no React import, no window access at import time).
export const STORAGE_KEY = "resell-compare-ids";
export const MAX_IDS = 3;

const OBJECT_ID = /^[a-f0-9]{24}$/;

// One shared constant so "empty" keeps a stable identity in every snapshot.
export const EMPTY_IDS = Object.freeze([]);

const listeners = new Set();

// Session-only fallback, used once storage throws (private mode, blocked storage).
// While set, stale localStorage can never overwrite it again.
let storageDenied = false;
let cachedRaw = null;
let cachedIds = EMPTY_IDS;

const storageAvailable = () => {
  if (storageDenied) return false;
  try {
    return typeof globalThis.localStorage !== "undefined" && globalThis.localStorage !== null;
  } catch {
    storageDenied = true;
    return false;
  }
};

/** JSON array → canonical distinct lowercase ObjectIds in input order, max 3. */
export function parseComparisonIds(raw) {
  if (typeof raw !== "string" || !raw) return EMPTY_IDS;

  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return EMPTY_IDS;
  }
  if (!Array.isArray(value)) return EMPTY_IDS;

  const ids = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const id = entry.toLowerCase();
    if (!OBJECT_ID.test(id) || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length === MAX_IDS) break;
  }
  return ids.length ? ids : EMPTY_IDS;
}

/** Toggle one id. A present id always toggles off, even when the list is full. */
export function toggleComparisonId(ids, id) {
  const current = Array.isArray(ids) ? ids : EMPTY_IDS;
  const candidate = typeof id === "string" ? id.toLowerCase() : "";
  if (!OBJECT_ID.test(candidate)) return { ids: current, outcome: "invalid" };
  if (current.includes(candidate)) {
    return { ids: current.filter((existing) => existing !== candidate), outcome: "removed" };
  }
  if (current.length >= MAX_IDS) return { ids: current, outcome: "full" };
  return { ids: [...current, candidate], outcome: "added" };
}

function notify() {
  for (const listener of listeners) listener(cachedIds);
}

function readStoredIds() {
  if (!storageAvailable()) return cachedIds;
  let raw;
  try {
    raw = globalThis.localStorage.getItem(STORAGE_KEY);
  } catch {
    storageDenied = true;
    return cachedIds;
  }
  if (raw === cachedRaw) return cachedIds;
  cachedRaw = raw;
  cachedIds = parseComparisonIds(raw);
  return cachedIds;
}

function writeStoredIds(ids) {
  const raw = JSON.stringify(ids);
  if (!storageAvailable()) {
    // Session-only mode: memory already holds the truth.
    cachedIds = ids.length ? ids : EMPTY_IDS;
    cachedRaw = null;
    notify();
    return;
  }
  try {
    globalThis.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
  } catch {
    // Keep working in memory for the rest of the session rather than losing the picks.
    storageDenied = true;
    cachedRaw = null;
  }
  cachedIds = ids.length ? ids : EMPTY_IDS;
  notify();
}

export function subscribeComparison(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Current ids; stable by reference while the stored string is unchanged. */
export function getComparisonSnapshot() {
  return readStoredIds();
}

/** SSR/static snapshot: a constant, never touches window. */
export function getComparisonServerSnapshot() {
  return EMPTY_IDS;
}

/** Toggle using the latest snapshot; persists and notifies same-tab subscribers. */
export function changeComparison(id) {
  const result = toggleComparisonId(getComparisonSnapshot(), id);
  if (result.outcome === "added" || result.outcome === "removed") writeStoredIds(result.ids);
  return result.outcome;
}

// Cross-tab sync. Unrelated keys are ignored; a clear() (key === null) re-reads.
if (typeof globalThis.addEventListener === "function") {
  globalThis.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    if (storageDenied) return;
    cachedRaw = null;
    if (readStoredIds() !== null) notify();
  });
}