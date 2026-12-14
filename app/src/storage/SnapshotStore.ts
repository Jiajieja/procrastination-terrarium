import { initialFacts, validateSnapshot, type FactSnapshot } from "../domain";

export const SNAPSHOT_KEY = "procrastination-terrarium:snapshot";
export const SNAPSHOT_VERSION = 1;

export type SnapshotRead =
  | { status: "ready"; facts: FactSnapshot; token: string | null }
  | { status: "corrupt" | "incompatible"; token: string }
  | { status: "unavailable" };

export type SnapshotFailure = "storage-changed" | "storage-failed";
export interface SnapshotStore {
  read(): SnapshotRead;
  /** Call while holding the application write lock. */
  commit(snapshot: FactSnapshot, expectedToken: string | null): { token: string } | { error: SnapshotFailure };
}

export function createSnapshotStore(getStorage: () => Pick<Storage, "getItem" | "setItem">): SnapshotStore {
  return {
    read() {
      let token: string | null;
      try { token = getStorage().getItem(SNAPSHOT_KEY); }
      catch { return { status: "unavailable" }; }
      if (token === null) return { status: "ready", token, facts: initialFacts() };
      let payload: unknown;
      try { payload = JSON.parse(token); }
      catch { return { status: "corrupt", token }; }
      if (!payload || typeof payload !== "object" || !("version" in payload)) return { status: "corrupt", token };
      if (payload.version !== SNAPSHOT_VERSION) return { status: "incompatible", token };
      const check = validateSnapshot("facts" in payload ? payload.facts : null);
      return check.ok ? { status: "ready", token, facts: check.facts } : { status: "corrupt", token };
    },
    commit(snapshot, expectedToken) {
      if (!validateSnapshot(snapshot).ok) return { error: "storage-failed" };
      try {
        const storage = getStorage();
        if (storage.getItem(SNAPSHOT_KEY) !== expectedToken) return { error: "storage-changed" };
        const token = JSON.stringify({ version: SNAPSHOT_VERSION, facts: snapshot });
        storage.setItem(SNAPSHOT_KEY, token);
        return { token };
      } catch {
        return { error: "storage-failed" };
      }
    },
  };
}

