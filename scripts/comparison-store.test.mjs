// Comparison selection store checks. Imported directly by Node with a fake
// localStorage, so storage behaviour (including denied storage) is exercised.
// Each storage case imports a fresh module instance: the store caches its snapshot
// on purpose, so reusing one instance across cases would leak state between them.
import test from "node:test";
import assert from "node:assert/strict";

const IDS = {
  a: "64b00000000000000000aaa1",
  b: "64b00000000000000000bbb2",
  c: "64b00000000000000000ccc3",
  d: "64b00000000000000000ddd4",
};

class MemoryStorage {
  constructor() {
    this.map = new Map();
    this.throwOnGet = false;
    this.throwOnSet = false;
  }
  getItem(key) {
    if (this.throwOnGet) throw new Error("storage blocked");
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    if (this.throwOnSet) throw new Error("storage blocked");
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}

const useStorage = (storage) => {
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true, writable: true });
};

let imports = 0;
const freshStore = async () => {
  imports += 1;
  return import(`../src/lib/comparisonStore.mjs?case=${imports}`);
};

// Pure helpers: one instance is enough, they hold no state.
const pure = await freshStore();
const { EMPTY_IDS, MAX_IDS, STORAGE_KEY, parseComparisonIds, toggleComparisonId } = pure;

test("the module imports with no window/localStorage at all", () => {
  assert.equal(typeof globalThis.localStorage, "undefined");
  assert.equal(pure.getComparisonServerSnapshot(), EMPTY_IDS);
  assert.equal(pure.getComparisonServerSnapshot(), pure.getComparisonServerSnapshot());
  assert.deepEqual(pure.getComparisonSnapshot(), EMPTY_IDS);
});

test("missing or corrupt input yields the shared empty array", () => {
  assert.equal(parseComparisonIds(null), EMPTY_IDS);
  assert.equal(parseComparisonIds(undefined), EMPTY_IDS);
  assert.equal(parseComparisonIds(""), EMPTY_IDS);
  assert.equal(parseComparisonIds("not json"), EMPTY_IDS);
  assert.equal(parseComparisonIds('{"a":1}'), EMPTY_IDS);
  assert.equal(parseComparisonIds("[]"), EMPTY_IDS);
  assert.equal(parseComparisonIds("[1,2,3]"), EMPTY_IDS);
});

test("duplicates, mixed values and four valid ids reduce to the first three", () => {
  const raw = JSON.stringify([IDS.a.toUpperCase(), IDS.a, 42, null, IDS.b, "not-an-id", IDS.c, IDS.d]);
  assert.deepEqual(parseComparisonIds(raw), [IDS.a, IDS.b, IDS.c]);
  assert.deepEqual(parseComparisonIds(JSON.stringify([IDS.a, IDS.a])), [IDS.a]);
  assert.equal(MAX_IDS, 3);
});

test("toggle adds, removes and keeps order", () => {
  let result = toggleComparisonId(EMPTY_IDS, IDS.a);
  assert.deepEqual(result.ids, [IDS.a]);
  result = toggleComparisonId(result.ids, IDS.b);
  assert.deepEqual(result.ids, [IDS.a, IDS.b]);
  assert.equal(result.outcome, "added");

  result = toggleComparisonId(result.ids, IDS.a);
  assert.deepEqual(result.ids, [IDS.b]);
  assert.equal(result.outcome, "removed");
});

test("a full list rejects a fourth id but still removes an existing one", () => {
  const full = [IDS.a, IDS.b, IDS.c];
  const fullResult = toggleComparisonId(full, IDS.d);
  assert.equal(fullResult.outcome, "full");
  assert.equal(fullResult.ids, full);

  const removed = toggleComparisonId(full, IDS.b);
  assert.equal(removed.outcome, "removed");
  assert.deepEqual(removed.ids, [IDS.a, IDS.c]);
});

test("invalid ids leave the array untouched and are reported", () => {
  const ids = [IDS.a];
  for (const bad of ["", "xyz", null, 42, IDS.b.slice(0, 23), `${IDS.b}0`]) {
    const result = toggleComparisonId(ids, bad);
    assert.equal(result.outcome, "invalid");
    assert.equal(result.ids, ids);
  }
});

test("storage round-trip, stable snapshots and subscriber notification", async () => {
  const storage = new MemoryStorage();
  useStorage(storage);
  const store = await freshStore();

  assert.equal(store.getComparisonSnapshot(), store.EMPTY_IDS);
  const first = store.getComparisonSnapshot();
  assert.equal(store.getComparisonSnapshot(), first);

  const seen = [];
  const unsubscribe = store.subscribeComparison((ids) => seen.push(ids));

  assert.equal(store.changeComparison(IDS.a), "added");
  assert.equal(store.changeComparison(IDS.b.toUpperCase()), "added");
  assert.deepEqual(JSON.parse(storage.getItem(store.STORAGE_KEY)), [IDS.a, IDS.b]);
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.a, IDS.b]);
  assert.equal(seen.length, 2);

  // stable by reference once the stored string stops changing
  const snapshot = store.getComparisonSnapshot();
  assert.equal(store.getComparisonSnapshot(), snapshot);

  assert.equal(store.changeComparison(IDS.a), "removed");
  assert.deepEqual(JSON.parse(storage.getItem(store.STORAGE_KEY)), [IDS.b]);

  // fill to three, then prove a fourth is refused without writing
  assert.equal(store.changeComparison(IDS.c), "added");
  assert.equal(store.changeComparison(IDS.d), "added");
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.b, IDS.c, IDS.d]);

  const notified = seen.length;
  const storedBefore = storage.getItem(store.STORAGE_KEY);
  assert.equal(store.changeComparison(IDS.a), "full");
  assert.equal(store.changeComparison("nope"), "invalid");
  assert.equal(seen.length, notified);
  assert.equal(storage.getItem(store.STORAGE_KEY), storedBefore);
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.b, IDS.c, IDS.d]);

  unsubscribe();
  store.changeComparison(IDS.b);
  assert.equal(seen.length, notified);
  assert.deepEqual(JSON.parse(storage.getItem(store.STORAGE_KEY)), [IDS.c, IDS.d]);
});

test("an existing stored selection is read back on load", async () => {
  const storage = new MemoryStorage();
  storage.setItem("compare-other-key", "[]");
  storage.setItem("resell-compare-ids", JSON.stringify([IDS.c, IDS.a]));
  useStorage(storage);
  const store = await freshStore();

  assert.deepEqual(store.getComparisonSnapshot(), [IDS.c, IDS.a]);
  assert.deepEqual(store.getComparisonSnapshot(), store.getComparisonSnapshot());
});

test("denied storage keeps working for the session only", async () => {
  const storage = new MemoryStorage();
  storage.throwOnSet = true;
  useStorage(storage);
  const store = await freshStore();

  assert.equal(store.changeComparison(IDS.a), "added");
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.a]);
  assert.equal(store.changeComparison(IDS.b), "added");
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.a, IDS.b]);
  // nothing persisted, which is expected in this session-only mode
  assert.equal(storage.getItem(store.STORAGE_KEY), null);
  assert.equal(store.changeComparison(IDS.a), "removed");
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.b]);
});

test("a throwing getItem also falls back to session memory", async () => {
  const storage = new MemoryStorage();
  storage.throwOnGet = true;
  useStorage(storage);
  const store = await freshStore();

  assert.deepEqual(store.getComparisonSnapshot(), store.EMPTY_IDS);
  assert.equal(store.changeComparison(IDS.c), "added");
  assert.deepEqual(store.getComparisonSnapshot(), [IDS.c]);
});