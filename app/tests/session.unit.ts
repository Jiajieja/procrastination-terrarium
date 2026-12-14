import { expect, it, vi } from "vitest";
import { createSession } from "../src/state/session";

it("RULE-001/023 AC-001/041 publishes only legal commits and rejects double submission", () => {
  const session = createSession({ nextId: () => "new", random: () => .5 });
  const listener = vi.fn();
  const unsubscribe = session.subscribe(listener);
  const initial = session.getSnapshot();
  const command = { type: "create", title: "整理", deadline: "2026-12-01", expected: initial.clock } as const;
  expect(session.dispatch({ ...command, title: " " }).status).toBe("rejected");
  expect(session.getSnapshot()).toBe(initial);
  expect(session.dispatch(command).status).toBe("applied");
  expect(session.getSnapshot().plants[0].species).toBe("lavender");
  expect(session.dispatch(command)).toMatchObject({ status: "rejected", error: "stale-command" });
  expect(listener).toHaveBeenCalledTimes(1);
  unsubscribe();
  const facts = session.getSnapshot();
  session.dispatch({ type: "next-day", expected: facts.clock });
  expect(session.getSnapshot().results[0].outcome).toBe("overdue");
  expect(listener).toHaveBeenCalledTimes(1);
});
