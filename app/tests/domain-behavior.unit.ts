import { expect, it } from "vitest";
import { getPlantView, initialFacts, previewPostpone, reportForTask } from "../src/domain";
import { add, advance, frozen, invoke, move, next, pause, postpone } from "./domain-fixtures";

it("RULE-003/013/014 AC-006/007 advances once per calendar day and caps growth", () => {
  let facts = add(initialFacts());
  for (const [index, stage] of ["sprout", "growing", "mature", "mature"].entries()) {
    if (index) facts = next(facts);
    facts = advance(facts);
    expect(getPlantView(facts, "a")).toMatchObject({ stage, damage: 0 });
  }
  expect(reportForTask(facts, "a")?.counts).toMatchObject({ advancedOrCompleted: 4, recovered: 0 });
});

it("RULE-013 AC-010/012/020 rejects blank notes, preserves the first note and locks an advanced day", () => {
  const start = add(initialFacts());
  expect(invoke(start, { type: "advance", taskId: "a", note: "  " })).toMatchObject({ error: "invalid-note", facts: start });
  const facts = advance(pause(start), "a", "  写完首段  ");
  const duplicate = invoke(facts, { type: "advance", taskId: "a", note: "其他说明" });
  expect(duplicate).toMatchObject({ status: "unchanged" });
  expect(duplicate.facts).toBe(facts);
  expect(facts.dailyRecords).toMatchObject([{ action: "advance", advanceNote: "写完首段" }]);
  for (const input of [{ type: "pause" }, { type: "postpone", confirmed: true }] as const) {
    expect(invoke(facts, { ...input, taskId: "a" })).toMatchObject({ error: "already-advanced" });
  }
  expect(previewPostpone(facts, "a")).toMatchObject({ canPostpone: false, hint: "already-advanced" });
  expect(reportForTask(facts, "a")?.counts).toMatchObject({ advancedOrCompleted: 1, tentativePaused: 0 });
});

it("RULE-002/009/015 AC-008/010 requires confirmation and deduplicates same-day postponement", () => {
  const start = next(advance(add(initialFacts())));
  expect(invoke(start, { type: "postpone", taskId: "a", confirmed: false })).toMatchObject({ error: "confirmation-required" });
  const delayed = postpone(start);
  expect(delayed.clock.simulatedDate).toBe(start.clock.simulatedDate);
  expect(getPlantView(delayed, "a")).toMatchObject({ stage: "sprout", damage: 1 });
  expect(reportForTask(delayed, "a")?.counts).toMatchObject({ postponed: 0, tentativePostponed: 1 });
  const repeated = invoke(delayed, { type: "postpone", taskId: "a", confirmed: true });
  expect(repeated.status).toBe("unchanged");
  expect(repeated.facts).toBe(delayed);
  expect(previewPostpone(delayed, "a")).toMatchObject({ hint: "already-postponed", expected: { damage: 1 } });
});

it("RULE-006/015 AC-009 records further postponements at the cap without premature termination", () => {
  let facts = advance(add(initialFacts()));
  for (const damage of [1, 2, 2]) {
    facts = postpone(next(facts));
    expect(getPlantView(facts, "a")).toMatchObject({ stage: "sprout", damage });
    expect(getPlantView(facts, "a")?.outcome).toBeUndefined();
  }
  expect(reportForTask(next(facts), "a")?.counts.postponed).toBe(3);
});

it("RULE-004/013/015 AC-011 replaces postponement and pause in both directions before advancing", () => {
  const start = next(advance(add(initialFacts())));
  const first = postpone(start);
  const second = pause(first);
  expect(getPlantView(second, "a")?.damage).toBe(0);
  expect(reportForTask(second, "a")?.counts.tentativePaused).toBe(1);
  expect(invoke(second, { type: "pause", taskId: "a" }).facts).toBe(second);
  const third = postpone(second);
  expect(getPlantView(third, "a")?.damage).toBe(1);
  const end = next(pause(third));
  expect(reportForTask(end, "a")?.counts).toMatchObject({ paused: 1, postponed: 0, recovered: 0 });
});

it("RULE-004/014/022 AC-013 treats withdrawal of today's temporary damage as growth, without a recovery day", () => {
  const facts = advance(postpone(next(advance(add(initialFacts())))));
  expect(getPlantView(facts, "a")).toMatchObject({ stage: "growing", damage: 0 });
  expect(reportForTask(facts, "a")?.counts).toMatchObject({ recovered: 0, postponed: 0, tentativePostponed: 0 });
});

it("RULE-006/013/014/022 AC-014 distinguishes actual recovery of earlier damage from same-day withdrawal", () => {
  let facts = next(advance(next(advance(add(initialFacts())))));
  facts = next(postpone(next(postpone(facts))));
  expect(getPlantView(facts, "a")).toMatchObject({ stage: "growing", damage: 2 });
  facts = advance(postpone(facts));
  expect(getPlantView(facts, "a")).toMatchObject({ stage: "growing", damage: 1 });
  expect(invoke(facts, { type: "advance", taskId: "a", note: "" }).facts).toBe(facts);
  facts = advance(next(facts));
  expect(getPlantView(facts, "a")).toMatchObject({ stage: "growing", damage: 0 });
  expect(reportForTask(facts, "a")?.counts).toMatchObject({ postponed: 2, tentativePostponed: 0, recovered: 2 });
});

it("RULE-003/014/015 AC-015 sprouts a damaged seed before later recovery", () => {
  const seed = next(postpone(next(postpone(add(initialFacts())))));
  expect(getPlantView(seed, "a")).toMatchObject({ stage: "seed", damage: 2 });
  const sprout = advance(seed);
  expect(getPlantView(sprout, "a")).toMatchObject({ stage: "sprout", damage: 2 });
  expect(reportForTask(sprout, "a")?.counts.recovered).toBe(0);
  expect(getPlantView(advance(next(sprout)), "a")).toMatchObject({ stage: "sprout", damage: 1 });
});

it("RULE-015/022 AC-016 leaves damage alone during pauses and unrecorded days", () => {
  const affected = next(postpone(next(advance(add(initialFacts())))));
  const facts = next(next(pause(affected)));
  expect(getPlantView(facts, "a")).toEqual(getPlantView(affected, "a"));
  expect(reportForTask(facts, "a")?.counts).toMatchObject({ paused: 1, unrecorded: 1, postponed: 1 });
});

it("RULE-002/009/013/022 AC-043/049 previews from the same starting point as confirmation and never writes", () => {
  const start = frozen(move(advance(add(initialFacts())), "2026-12-08"));
  const before = JSON.stringify(start);
  const preview = previewPostpone(start, "a");
  expect(preview).toMatchObject({
    remainingDays: 3, tomorrowRemainingDays: 2, atDamageCap: false, canPostpone: true,
    current: { stage: "sprout", damage: 0 }, expected: { stage: "sprout", damage: 1 },
  });
  expect(JSON.stringify(start)).toBe(before);
  const delayed = postpone(start);
  expect(getPlantView(delayed, "a")).toMatchObject(preview!.expected);
  expect(delayed.clock.simulatedDate).toBe(preview!.simulatedDate);
  const capped = next(postpone(next(delayed)));
  expect(previewPostpone(capped, "a")).toMatchObject({
    current: { damage: 2 }, expected: { damage: 2 }, atDamageCap: true, hint: "damage-cap",
  });
  const deadlineDay = move(pause(delayed), "2026-12-10");
  expect(previewPostpone(deadlineDay, "a")).toMatchObject({ remainingDays: 1, tomorrowRemainingDays: 0 });
  expect(reportForTask(deadlineDay, "a")?.history.at(-1)).toMatchObject({ status: "open", classification: "unrecorded" });
});
