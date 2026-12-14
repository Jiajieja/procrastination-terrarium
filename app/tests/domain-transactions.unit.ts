import { expect, it, vi } from "vitest";
import {
  executeCommand, getPlantView, initialFacts, pendingFeedback, reportForTask, terrariumPlants, validateSnapshot,
  type FactSnapshot,
} from "../src/domain";
import { daysBetween, inclusiveDays, isCalendarDate, nextDay } from "../src/domain/date";
import { add, advance, apply, archive, change, finish, frozen, invoke, move, next, pause, postpone } from "./domain-fixtures";

it.each([
  ["2026-12-31", "2027-01-01"], ["2028-02-28", "2028-02-29"], ["2028-02-29", "2028-03-01"],
  ["2027-02-28", "2027-03-01"], ["2026-04-30", "2026-05-01"], ["0099-12-31", "0100-01-01"],
] as const)("RULE-019 AC-039 advances %s to %s using civil dates", (from, to) => {
  expect(nextDay(from)).toBe(to);
  expect(daysBetween(from, to)).toBe(1);
  expect(inclusiveDays(from, to)).toBe(2);
});

it("RULE-019 AC-039 applies leap-year rollover through the whole transaction", () => {
  const snapshot: FactSnapshot = { ...initialFacts(), clock: { simulatedDate: "2028-02-28", revision: 10 } };
  const leap = next(snapshot);
  const march = next(leap);
  expect([leap.clock.simulatedDate, march.clock.simulatedDate, next(march).clock.simulatedDate])
    .toEqual(["2028-02-29", "2028-03-01", "2028-03-02"]);
  expect(leap.clock.revision).toBe(11);
});

it.each(["", "2026-02-30", "2026-2-03", "2026-12-01T00:00:00Z", "0000-01-01", "2025-02-29"])(
  "RULE-011/017 AC-002 rejects invalid date %j before consuming dependencies", date => {
    const facts = frozen(initialFacts());
    const random = vi.fn(() => 0);
    const result = executeCommand(facts, { type: "create", title: "任务", deadline: date, expected: facts.clock },
      { nextId: () => "a", random });
    expect(isCalendarDate(date)).toBe(false);
    expect(result).toMatchObject({ status: "rejected", error: "invalid-date" });
    expect(result.facts).toBe(facts);
    expect(random).not.toHaveBeenCalled();
  },
);

it("RULE-001/011/019 AC-001/002 creates a trimmed title, one stable plant and a valid same-day window", () => {
  const start = initialFacts();
  expect(terrariumPlants(start)).toEqual([]);
  expect(start.clock).toEqual({ simulatedDate: "2026-12-01", revision: 0 });
  expect(invoke(start, { type: "create", title: "　 ", deadline: "2026-12-01" })).toMatchObject({ error: "invalid-title" });
  expect(invoke(start, { type: "create", title: "任务", deadline: "2026-11-30" })).toMatchObject({ error: "past-deadline" });
  const facts = add(start, "2026-12-01");
  expect(facts.tasks).toEqual([{ taskId: "a", title: "课程报告", createdOn: "2026-12-01", originalDeadline: "2026-12-01" }]);
  expect(facts.plants).toEqual([{ taskId: "a", species: "cosmos", slot: 1 }]);
  expect(terrariumPlants(facts)).toEqual([{ id: "a", title: "课程报告", slot: 1, species: "cosmos", stage: "seed", damage: 0 }]);
  expect(reportForTask(facts, "a")).toMatchObject({ originalWindowDays: 1, outcome: "in-progress" });
});

it.each([
  [0, "cosmos"], [.25 - Number.EPSILON, "cosmos"], [.25, "sunflower"], [.50 - Number.EPSILON, "sunflower"],
  [.50, "lavender"], [.75 - Number.EPSILON, "lavender"], [.75, "tulip"], [1 - Number.EPSILON, "tulip"],
])("RULE-005/012 AC-004/048 maps draw %s to %s and replays without drawing again", (draw, species) => {
  let facts = add(initialFacts(), "2026-12-10", "a", draw as number);
  facts = add(facts, "2026-12-10", "b", draw as number);
  const outputs = [facts, advance(facts), change(facts, "2026-12-11")];
  expect(outputs.map(item => item.plants.map(plant => plant.species))).toEqual([[species, species], [species, species], [species, species]]);
});

it("RULE-001/023 AC-041 rejects duplicate IDs, invalid random draws and stale creation without partial records", () => {
  const start = frozen(initialFacts());
  const badDraw = invoke(start, { type: "create", title: "任务", deadline: "2026-12-02" }, "a", 1);
  expect(badDraw).toMatchObject({ error: "invalid-random" });
  expect(badDraw.facts).toBe(start);
  for (const draw of [NaN, -0.1, Infinity]) {
    expect(invoke(start, { type: "create", title: "任务", deadline: "2026-12-02" }, "a", draw).facts).toBe(start);
  }
  const command = { type: "create", title: "任务", deadline: "2026-12-02", expected: start.clock } as const;
  const facts = add(start);
  const nextId = vi.fn(() => "b");
  expect(executeCommand(facts, command, { nextId, random: () => 0 })).toMatchObject({ error: "stale-command", facts });
  expect(nextId).not.toHaveBeenCalled();
  expect(invoke(facts, { ...command }, "a")).toMatchObject({ error: "invalid-id" });
  expect(add(facts, "2026-12-02", "b").plants).toHaveLength(2);
});

it("RULE-001/011/020 AC-003/005 keeps the other plant fixed and reuses a slot only after archiving", () => {
  let facts = add(add(initialFacts()), "2026-12-10", "b");
  facts = advance(facts, "b");
  expect(getPlantView(facts, "a")?.stage).toBe("seed");
  facts = finish(facts);
  expect(terrariumPlants(facts).map(plant => plant.slot)).toEqual([1, 2]);
  expect(invoke(facts, { type: "create", title: "新任务", deadline: "2026-12-10" }, "c"))
    .toMatchObject({ error: "feedback-pending" });
  facts = add(archive(facts), "2026-12-10", "c");
  expect(terrariumPlants(facts).map(plant => [plant.id, plant.slot])).toEqual([["c", 1], ["b", 2]]);
  expect(getPlantView(facts, "a")?.slot).toBe(1);
});

it("RULE-008/017/022 AC-023/025/026 appends 10→13→11→10 and leaves damage and records intact", () => {
  const facts = frozen(next(postpone(next(advance(add(initialFacts()))))));
  const from = getPlantView(facts, "a");
  const shifted = change(facts, "2026-12-13");
  expect(reportForTask(shifted, "a")).toMatchObject({ originalWindowDays: 10, effectiveWindowDays: 13, counts: { postponed: 1 } });
  const returned = change(change(shifted, "2026-12-11"), "2026-12-10");
  const report = reportForTask(returned, "a")!;
  expect(report).toMatchObject({ changeCount: 3, postponedDeadlineDays: 3, advancedDeadlineDays: 3, netDeadlineDays: 0 });
  expect(report.changes.map(item => item.deltaDays)).toEqual([3, -2, -1]);
  expect(report.changes.map(item => item.changedOn)).toEqual(["2026-12-03", "2026-12-03", "2026-12-03"]);
  expect(report.changes.map(item => item.changeOrder)).toEqual([facts.clock.revision + 1, facts.clock.revision + 2, facts.clock.revision + 3]);
  expect(returned.dailyRecords).toBe(facts.dailyRecords);
  expect(getPlantView(returned, "a")).toEqual(from);
  for (const [deadline, error] of [["2026-12-32", "invalid-date"], ["2026-12-02", "past-deadline"]]) {
    const result = invoke(returned, { type: "change-deadline", deadline, taskId: "a" });
    expect(result).toMatchObject({ error });
    expect(result.facts).toBe(returned);
  }
  expect(invoke(returned, { type: "change-deadline", deadline: "2026-12-10", taskId: "a" }))
    .toMatchObject({ status: "unchanged", reason: "same-deadline", facts: returned });
});

it("RULE-008/017/019 AC-027 accepts an edit on the original deadline and another after it", () => {
  const originalDay = move(add(initialFacts(), "2026-12-05"), "2026-12-05");
  const extended = change(originalDay, "2026-12-08");
  const again = change(move(extended, "2026-12-07"), "2026-12-09");
  expect(reportForTask(again, "a")).toMatchObject({ originalDeadline: "2026-12-05", effectiveDeadline: "2026-12-09", outcome: "in-progress" });
});

it("RULE-009/013/019/023 AC-019/033/038 seals all tasks, rejects stale actions and never consults the real clock", () => {
  const start = add(add(add(initialFacts()), "2026-12-10", "b"), "2026-12-10", "c");
  const facts = pause(postpone(start), "b");
  const command = { type: "next-day", expected: facts.clock } as const;
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2060-01-01T10:00:00Z"));
    const tomorrow = executeCommand(facts, command).facts;
    expect(tomorrow.clock.simulatedDate).toBe("2026-12-02");
    expect(tomorrow.dailyRecords).toBe(facts.dailyRecords);
    expect(reportForTask(tomorrow, "a")?.counts).toMatchObject({ postponed: 1, tentativePostponed: 0 });
    expect(reportForTask(tomorrow, "b")?.counts).toMatchObject({ paused: 1, tentativePaused: 0 });
    expect(reportForTask(tomorrow, "c")?.counts).toMatchObject({ unrecorded: 1, postponed: 0 });
    expect(executeCommand(tomorrow, command)).toMatchObject({ error: "stale-command", facts: tomorrow });
    expect(executeCommand(tomorrow, { type: "pause", taskId: "a", expected: facts.clock }))
      .toMatchObject({ error: "stale-command", facts: tomorrow });
  } finally { vi.useRealTimers(); }
});

it("RULE-009/019/023 AC-052 gates example loading and reset and preserves the monotonic revision", () => {
  const start = initialFacts();
  const example = apply(start, { type: "load-example", title: "阅读笔记", deadline: "2026-12-03" });
  expect(example.exampleTaskId).toBe("a");
  expect(invoke(example, { type: "load-example", title: "示例", deadline: "2026-12-03" })).toMatchObject({ error: "example-unavailable" });
  const advanced = next(start);
  expect(invoke(advanced, { type: "load-example", title: "示例", deadline: "2026-12-03" })).toMatchObject({ error: "example-unavailable" });
  expect(invoke(example, { type: "reset", confirmed: false }).facts).toBe(example);
  const reset = apply(next(example), { type: "reset", confirmed: true });
  expect(reset).toEqual(initialFacts(3));
  expect(executeCommand(reset, { type: "next-day", expected: start.clock })).toMatchObject({ error: "stale-command" });
});

it("RULE-019/023 AC-053 rejects malformed shapes, references, duplicated days and inconsistent historical chains", () => {
  const base = advance(add(initialFacts()));
  const cases = [
    [{ ...base, tasks: null }, "facts:shape"],
    [{ ...base, plants: [] }, "plants:association"],
    [{ ...base, plants: [{ ...base.plants[0], species: "unknown" }] }, "plants:invalid"],
    [{ ...base, dailyRecords: [...base.dailyRecords, ...base.dailyRecords] }, "behavior:duplicate"],
    [{ ...base, dailyRecords: [{ ...base.dailyRecords[0], date: "2026-12-02" }] }, "behavior:boundary"],
    [{ ...base, deadlineChanges: [{ taskId: "a", changedOn: "2026-12-01", fromDeadline: "2026-12-11", toDeadline: "2026-12-12", changeOrder: 2 }] }, "deadlines:chain"],
    [{ ...base, clock: { ...base.clock, simulatedDate: "2026-12-11" } }, "tasks:unsettled"],
  ] as const;
  for (const [bad, issue] of cases) expect(validateSnapshot(bad)).toMatchObject({ ok: false, issues: expect.arrayContaining([issue]) });
  const failed = { ...base, plants: [] };
  const result = invoke(failed, { type: "next-day" });
  expect(result).toMatchObject({ error: "invalid-snapshot" });
  expect(result.facts).toBe(failed);
});

it("RULE-019/023 returns the original snapshot on the final representable day", () => {
  const facts: FactSnapshot = { ...initialFacts(), clock: { simulatedDate: "9999-12-31", revision: 5 } };
  const result = invoke(facts, { type: "next-day" });
  expect(result).toMatchObject({ error: "date-exhausted" });
  expect(result.facts).toBe(facts);
});
