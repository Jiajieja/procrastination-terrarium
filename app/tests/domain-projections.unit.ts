import { expect, it } from "vitest";
import {
  collectionEntries, getPlantView, initialFacts, pendingFeedback, previewPostpone, reportForTask, terrariumPlants, validateSnapshot,
  type FactSnapshot,
} from "../src/domain";
import { add, advance, archive, change, finish, frozen, invoke, move, next, pause, postpone } from "./domain-fixtures";

it("RULE-009/016/019 AC-021/022 completes on the cutoff and ends only the unfinished task the next day", () => {
  let facts = add(add(initialFacts(), "2026-12-01"), "2026-12-01", "b");
  facts = archive(finish(facts));
  facts = next(facts);
  expect(getPlantView(facts, "a")?.outcome).toBe("completed-on-time");
  expect(getPlantView(facts, "b")).toMatchObject({ outcome: "overdue", stage: "seed", damage: 0 });
  expect(reportForTask(facts, "b")).toMatchObject({
    observation: { from: "2026-12-01", through: "2026-12-01" }, endedOn: "2026-12-02",
    counts: { unrecorded: 1, postponed: 0 },
  });
  expect(invoke(facts, { type: "complete", taskId: "b", confirmed: true })).toMatchObject({ error: "task-ended" });
});

it("RULE-010/016/018/021/024 AC-017/054 directly completes and immediately derives a single flowering entry", () => {
  const start = add(initialFacts());
  expect(invoke(start, { type: "complete", taskId: "a", confirmed: false })).toMatchObject({ error: "confirmation-required" });
  const facts = finish(start);
  const report = reportForTask(facts, "a")!;
  expect(report).toMatchObject({
    outcome: "completed-on-time", counts: { advancedOrCompleted: 1, recovered: 0 }, firstAdvanceOn: null,
    remainingDays: null, tomorrowRemainingDays: null, appearance: { stage: "seed", damage: 0, outcome: "completed-on-time" },
  });
  expect(report.history).toMatchObject([{ classification: "completion", completed: true, status: "settled" }]);
  expect(collectionEntries(facts)).toMatchObject([{
    taskId: "a", createdOn: "2026-12-01", completedOn: "2026-12-01", completion: { label: "原计划内完成" },
    initialAppearance: { stage: "seed", damage: 0 }, outcome: "completed-on-time",
  }]);
  expect(pendingFeedback(facts)?.plants[0]).toMatchObject(report.appearance);
  expect(previewPostpone(facts, "a")).toMatchObject({ canPostpone: false, hint: "task-ended" });
});

it("RULE-004/013/016 AC-018 removes only temporary actions on completion and preserves same-day actual recovery", () => {
  const start = next(postpone(next(advance(add(initialFacts())))));
  const fromPostpone = finish(postpone(start));
  const fromPause = finish(pause(start));
  const fromAdvance = finish(advance(start));
  for (const facts of [fromPostpone, fromPause]) {
    expect(facts.dailyRecords).toEqual(start.dailyRecords);
    expect(reportForTask(facts, "a")).toMatchObject({ counts: { advancedOrCompleted: 2, postponed: 1, recovered: 0 }, appearance: { damage: 1 } });
  }
  expect(reportForTask(fromAdvance, "a")).toMatchObject({
    counts: { advancedOrCompleted: 2, postponed: 1, recovered: 1 }, appearance: { damage: 0 },
  });
  expect(reportForTask(fromAdvance, "a")?.history.at(-1)).toMatchObject({ classification: "advance", completed: true, effect: "recovered" });
});

it("RULE-017/018/019 AC-024/029/031 uses the shortened cutoff and keeps the early-change label", () => {
  const shortened = change(move(add(initialFacts()), "2026-12-05"), "2026-12-05");
  expect(reportForTask(finish(shortened), "a")?.completion).toEqual({ label: "原计划内完成", detail: "提前改期后按时完成" });
  const expired = next(shortened);
  expect(reportForTask(expired, "a")).toMatchObject({ outcome: "overdue", observation: { through: "2026-12-05" } });
  expect(invoke(expired, { type: "change-deadline", taskId: "a", deadline: "2026-12-10" }))
    .toMatchObject({ error: "task-ended" });
  expect(collectionEntries(expired)).toEqual([]);
});

it("RULE-007/018/021 AC-028/030/047 distinguishes late completion from having edited a date", () => {
  let facts = add(initialFacts(), "2026-12-05");
  facts = move(next(postpone(change(facts, "2026-12-08"))), "2026-12-07");
  const delayed = finish(facts);
  expect(collectionEntries(delayed)).toMatchObject([{
    taskId: "a", originalDeadline: "2026-12-05", effectiveDeadline: "2026-12-08",
    completion: { label: "延期后完成", detail: null },
  }]);
  expect(reportForTask(delayed, "a")).toMatchObject({ originalDeadline: "2026-12-05", effectiveDeadline: "2026-12-08", counts: { postponed: 1 } });
  const original = add(initialFacts());
  const edited = change(change(original, "2026-12-12"), "2026-12-10");
  for (const candidate of [edited, change(original, "2026-12-13")]) {
    expect(collectionEntries(finish(move(candidate, "2026-12-10")))[0].completion)
      .toEqual({ label: "原计划内完成", detail: "曾改期" });
  }
});

it("RULE-010/016/019/020/023 AC-032/034/035/036/040/050 expires in one ordered batch and archives it once", () => {
  let facts = add(add(add(initialFacts(), "2026-12-01"), "2026-12-01", "b"), "2026-12-02", "c");
  facts = frozen({ ...facts, tasks: [...facts.tasks].reverse() });
  const before = JSON.stringify(facts);
  const expired = next(facts);
  expect(JSON.stringify(facts)).toBe(before);
  const batch = pendingFeedback(expired)!;
  expect(batch.endedOn).toBe("2026-12-02");
  expect(batch.plants.map(plant => plant.id)).toEqual(["a", "b"]);
  expect(expired.results.map(result => result.taskId)).toEqual(["a", "b"]);
  expect(expired.results.map(result => result.endedOrder)).toEqual([batch.batchId, batch.batchId]);
  expect(invoke(expired, { type: "next-day" })).toMatchObject({ error: "feedback-pending" });
  expect(invoke(expired, { type: "advance", taskId: "c", note: "写完标题" })).toMatchObject({ error: "feedback-pending" });
  expect(invoke(expired, { type: "pause", taskId: "a" })).toMatchObject({ error: "task-ended" });
  const restored = JSON.parse(JSON.stringify(expired)) as FactSnapshot;
  expect(validateSnapshot(restored).ok).toBe(true);
  expect(pendingFeedback(restored)).toEqual(batch);
  const archived = archive(restored);
  expect(archived.results).toEqual(restored.results.map(result => ({ ...result, archivedOn: "2026-12-02" })));
  expect(archived.dailyRecords).toBe(restored.dailyRecords);
  expect(reportForTask(archived, "a")).toEqual(reportForTask(restored, "a"));
  expect(pendingFeedback(archived)).toBeNull();
  expect(terrariumPlants(archived).map(plant => plant.id)).toEqual(["c"]);
  expect(invoke(archived, { type: "archive-feedback", batchId: batch.batchId }).facts).toBe(archived);
  expect(finish(archived, "c").results).toHaveLength(3);
});

it("RULE-010/020/023 AC-035/046 a repeated completion and archive do not change results or duplicate a collection entry", () => {
  let facts = postpone(add(add(initialFacts()), "2026-12-10", "b"));
  facts = next(facts);
  const first = finish(facts);
  expect(invoke(first, { type: "complete", taskId: "a", confirmed: true }).facts).toBe(first);
  const archived = archive(first);
  expect(invoke(archived, { type: "complete", taskId: "a", confirmed: true }).facts).toBe(archived);
  expect(invoke(archived, { type: "change-deadline", taskId: "a", deadline: "2026-12-12" })).toMatchObject({ error: "task-ended" });
  const both = archive(finish(archived, "b"));
  expect(collectionEntries(both).map(entry => [entry.taskId, entry.species])).toEqual([["b", "cosmos"], ["a", "cosmos"]]);
  expect(collectionEntries(both).find(entry => entry.taskId === "a")?.history).not.toEqual(collectionEntries(both)[0].history);
});

it("RULE-007/021/022/024 AC-042 reproduces the 6–10 Dec scenario and shares history with the collection", () => {
  let facts = advance(add(move(initialFacts(), "2026-12-06")));
  facts = postpone(next(facts));
  facts = pause(next(facts));
  facts = finish(advance(next(next(facts))));
  const report = reportForTask(facts, "a")!;
  expect(report).toMatchObject({
    originalWindowDays: 5, effectiveWindowDays: 5, firstAdvanceOn: "2026-12-06",
    counts: { advancedOrCompleted: 2, postponed: 1, paused: 1, unrecorded: 1, recovered: 1 },
    appearance: { stage: "sprout", damage: 0 }, outcome: "completed-on-time",
  });
  expect(report.history).toContainEqual(expect.objectContaining({ kind: "unrecorded-span", from: "2026-12-09", through: "2026-12-09" }));
  expect(report.history.at(-1)).toMatchObject({ classification: "advance", completed: true, effect: "recovered" });
  expect(collectionEntries(facts)[0].history).toEqual(report.history);
  expect(reportForTask(next(archive(facts)), "a")).toEqual(report);
});

it("RULE-017/018/022 AC-044 keeps time windows, edit totals and behavior totals separate", () => {
  let facts = add(move(initialFacts(), "2026-12-06"));
  facts = change(change(facts, "2026-12-14"), "2026-12-12");
  const report = reportForTask(finish(move(facts, "2026-12-11")), "a");
  expect(report).toMatchObject({
    originalWindowDays: 5, effectiveWindowDays: 7, postponedDeadlineDays: 4, advancedDeadlineDays: 2,
    netDeadlineDays: 2, changeCount: 2, remainingDays: null, observation: { through: "2026-12-11" },
    counts: { postponed: 0, advancedOrCompleted: 1, unrecorded: 5 },
    completion: { label: "延期后完成" },
  });
});

it("RULE-015/016/022 AC-045 reports the frozen deadline observation after expiring and archiving", () => {
  let facts = postpone(add(move(initialFacts(), "2026-12-06"), "2026-12-08"));
  facts = archive(next(pause(next(next(facts)))));
  const report = reportForTask(facts, "a");
  expect(report).toMatchObject({
    counts: { postponed: 1, paused: 1, unrecorded: 1 }, outcome: "overdue", observation: { through: "2026-12-08" },
    appearance: { stage: "seed", damage: 1, outcome: "overdue" }, endedOn: "2026-12-09",
  });
  expect(collectionEntries(facts)).toEqual([]);
  expect(reportForTask(next(facts), "a")).toEqual(report);
});

it("RULE-003/005/017/022/023 AC-037 replays reordered, frozen, equivalent facts deterministically", () => {
  const facts = frozen(change(postpone(next(advance(add(initialFacts())))), "2026-12-12"));
  const reordered = frozen({ ...facts, dailyRecords: [...facts.dailyRecords].reverse() });
  expect(validateSnapshot(reordered).ok).toBe(true);
  expect(reportForTask(reordered, "a")).toEqual(reportForTask(facts, "a"));
  expect(getPlantView(reordered, "a")).toEqual(getPlantView(facts, "a"));
  expect(previewPostpone(reordered, "a")).toEqual(previewPostpone(facts, "a"));
  expect(reportForTask(facts, "missing")).toBeNull();
});

it("RULE-020/021 preserves all archived task facts and derivations on the Phase 5.5 handoff", () => {
  const before = frozen(finish(change(advance(add(initialFacts())), "2026-12-11")));
  const after = archive(before);
  expect(after.tasks).toEqual(before.tasks);
  expect(after.plants).toEqual(before.plants);
  expect(after.dailyRecords).toEqual(before.dailyRecords);
  expect(after.deadlineChanges).toEqual(before.deadlineChanges);
  expect(after.results).toEqual(before.results.map(result => ({ ...result, archivedOn: before.clock.simulatedDate })));
  expect(terrariumPlants(after)).toEqual([]);
  expect(collectionEntries(after)).toEqual(collectionEntries(before));
  expect(reportForTask(after, "a")).toEqual(reportForTask(before, "a"));
});
