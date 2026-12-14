import { executeCommand, initialFacts, type CommandResult, type CreationDependencies, type DomainCommand, type FactSnapshot } from "../domain";
import type { SnapshotFailure, SnapshotStore } from "../storage/SnapshotStore";

export type SessionResult = CommandResult | { status: "rejected"; facts: FactSnapshot; error: SnapshotFailure };

export function createSession(deps: CreationDependencies, persistence?: {
  store: SnapshotStore; facts: FactSnapshot; token: string | null;
}) {
  let facts = persistence?.facts ?? initialFacts();
  let token = persistence?.token ?? null;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => facts,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch(command: DomainCommand): SessionResult {
      const result = executeCommand(facts, command, deps);
      if (result.status === "applied") {
        if (persistence) {
          const saved = persistence.store.commit(result.facts, token);
          if ("error" in saved) return { status: "rejected", facts, error: saved.error };
          token = saved.token;
        }
        facts = result.facts;
        for (const listener of listeners) listener();
      }
      return result;
    },
  };
}

