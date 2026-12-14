import { expect, it, vi } from "vitest";
import { initialFacts } from "../src/domain";
import { createSnapshotStore, SNAPSHOT_KEY, SNAPSHOT_VERSION } from "../src/storage/SnapshotStore";
import { createSession } from "../src/state/session";
import { add } from "./domain-fixtures";

function memory(raw: string | null = null) {
  const storage = { getItem: vi.fn(() => raw), setItem: vi.fn((_, value: string) => { raw = value; }) };
  return { storage, store: createSnapshotStore(() => storage) };
}

it("RULE-023 AC-053 reads a missing snapshot without writing and round-trips valid facts", () => {
  const { store, storage } = memory();
  expect(store.read()).toEqual({ status: "ready", token: null, facts: initialFacts() });
  expect(storage.setItem).not.toHaveBeenCalled();
  const facts = add(initialFacts());
  expect(store.commit(facts, null)).toHaveProperty("token");
  expect(storage.setItem).toHaveBeenCalledWith(SNAPSHOT_KEY, JSON.stringify({ version: SNAPSHOT_VERSION, facts }));
  expect(store.read()).toMatchObject({ status: "ready", facts });
});

it.each([
  ["non-JSON", "{", "corrupt"],
  ["missing model", JSON.stringify({ version: 1 }), "corrupt"],
  ["version mismatch", JSON.stringify({ version: 20, facts: initialFacts() }), "incompatible"],
  ["illegal date", JSON.stringify({ version: 1, facts: { ...initialFacts(), clock: { simulatedDate: "2026-12-33", revision: 1 } } }), "corrupt"],
  ["missing plant", JSON.stringify({ version: 1, facts: { ...add(initialFacts()), plants: [] } }), "corrupt"],
  ["duplicate task", JSON.stringify({ version: 1, facts: { ...add(initialFacts()), tasks: [...add(initialFacts()).tasks, ...add(initialFacts()).tasks] } }), "corrupt"],
])("AC-053 preserves raw bytes for %s", (_name, raw, status) => {
  const { store, storage } = memory(raw);
  expect(store.read()).toEqual({ status, token: raw });
  expect(store.commit(initialFacts(1), null)).toEqual({ error: "storage-changed" });
  expect(storage.setItem).not.toHaveBeenCalled();
});

it("AC-053 reports denied storage without replacing any snapshot", () => {
  const store = createSnapshotStore(() => { throw new Error("denied"); });
  expect(store.read()).toEqual({ status: "unavailable" });
  expect(store.commit(initialFacts(1), null)).toEqual({ error: "storage-failed" });
});

it("RULE-019/023 AC-040 retains the full prior snapshot after failed writes and commits both expirations on retry", () => {
  const facts = add(add(initialFacts(), "2026-12-01"), "2026-12-01", "b");
  const raw = JSON.stringify({ version: 1, facts });
  const { store, storage } = memory(raw);
  const session = createSession({ nextId: () => "c", random: () => 0 }, { store, facts, token: raw });
  const notify = vi.fn();
  session.subscribe(notify);
  storage.setItem.mockImplementationOnce(() => { throw new Error("quota exceeded"); });
  const next = { type: "next-day", expected: facts.clock } as const;
  expect(session.dispatch(next)).toEqual({ status: "rejected", error: "storage-failed", facts });
  expect(session.getSnapshot()).toBe(facts);
  expect(store.read()).toMatchObject({ token: raw });
  expect(notify).not.toHaveBeenCalled();
  expect(session.dispatch(next).status).toBe("applied");
  expect(session.getSnapshot().results.map(result => result.taskId)).toEqual(["a", "b"]);
  expect(session.dispatch(next)).toMatchObject({ error: "stale-command" });
  expect(notify).toHaveBeenCalledTimes(1);
});

it("RULE-023 stale session cannot overwrite a newer write or reset", () => {
  const { store } = memory();
  const facts = initialFacts();
  const deps = { nextId: () => "a", random: () => 0 };
  const active = createSession(deps, { store, facts, token: null });
  const stale = createSession(deps, { store, facts, token: null });
  expect(active.dispatch({ type: "load-example", title: "示例", deadline: "2026-12-03", expected: facts.clock }).status).toBe("applied");
  expect(active.dispatch({ type: "reset", confirmed: true, expected: active.getSnapshot().clock }).status).toBe("applied");
  expect(stale.dispatch({ type: "next-day", expected: facts.clock })).toMatchObject({ error: "storage-changed" });
  expect(store.read()).toMatchObject({ facts: initialFacts(2) });
});

