import { INITIAL_DATE, isCalendarDate, nextDay } from "./date";
import { behaviorBlock, hasPendingFeedback, initialFacts, readTask } from "./facts";
import { previewDeadlineChange } from "./deadlines";
import type { DailyRecord, FactSnapshot, SimulationClock, TaskId, TaskResult } from "./model";
import { SPECIES, validateSnapshot } from "./validation";

type Operation =
  | { type: "create" | "load-example"; title: string; deadline: string }
  | { type: "advance"; taskId: TaskId; note: string }
  | { type: "postpone"; taskId: TaskId; confirmed: boolean }
  | { type: "pause"; taskId: TaskId }
  | { type: "change-deadline"; taskId: TaskId; deadline: string }
  | { type: "complete"; taskId: TaskId; confirmed: boolean }
  | { type: "next-day" }
  | { type: "archive-feedback"; batchId: number }
  | { type: "reset"; confirmed: boolean };

export type DomainCommand = Operation & { expected: Readonly<SimulationClock> };
export interface CreationDependencies { nextId(): TaskId; random(): number }

export type DomainError =
  | "invalid-snapshot" | "stale-command" | "revision-exhausted" | "task-not-found"
  | "invalid-title" | "invalid-date" | "past-deadline" | "invalid-id" | "invalid-random"
  | "creation-dependencies-required" | "example-unavailable" | "confirmation-required"
  | "invalid-note" | "already-advanced" | "task-ended" | "feedback-pending"
  | "deadline-passed" | "date-exhausted" | "feedback-not-found";

export type CommandResult =
  | { status: "applied"; facts: FactSnapshot; taskId?: TaskId }
  | { status: "unchanged"; facts: FactSnapshot; reason: "duplicate" | "same-deadline" }
  | { status: "rejected"; facts: FactSnapshot; error: DomainError; issues?: readonly string[] };

export function executeCommand(facts: FactSnapshot, command: DomainCommand, deps?: CreationDependencies): CommandResult {
  const reject = (error: DomainError): CommandResult => ({ status: "rejected", facts, error });
  const unchanged = (reason: "duplicate" | "same-deadline" = "duplicate"): CommandResult =>
    ({ status: "unchanged", facts, reason });
  const check = validateSnapshot(facts);
  if (!check.ok) return { status: "rejected", facts, error: "invalid-snapshot", issues: check.issues };
  const { simulatedDate: day, revision } = facts.clock;
  if (command.expected.simulatedDate !== day || command.expected.revision !== revision) return reject("stale-command");
  const order = revision + 1;
  const apply = (patch: Partial<FactSnapshot>, taskId?: TaskId): CommandResult => {
    if (!Number.isSafeInteger(order)) return reject("revision-exhausted");
    return {
      status: "applied", facts: { ...facts, clock: { simulatedDate: day, revision: order }, ...patch },
      ...(taskId === undefined ? {} : { taskId }),
    };
  };

  if (command.type === "archive-feedback") {
    const batch = facts.results.filter(result => result.endedOrder === command.batchId);
    if (!batch.length) return reject("feedback-not-found");
    if (batch[0].archivedOn !== null) return unchanged();
    return apply({ results: facts.results.map(result => result.endedOrder === command.batchId
      ? { ...result, archivedOn: day } : result) });
  }

  if (command.type === "reset") {
    return command.confirmed ? apply(initialFacts(order)) : reject("confirmation-required");
  }

  if (command.type === "create" || command.type === "load-example") {
    if (hasPendingFeedback(facts)) return reject("feedback-pending");
    if (command.type === "load-example" && (day !== INITIAL_DATE || facts.tasks.length > 0)) {
      return reject("example-unavailable");
    }
    const title = command.title.trim();
    const deadline = command.deadline;
    if (!title) return reject("invalid-title");
    if (!isCalendarDate(deadline)) return reject("invalid-date");
    if (deadline < day) return reject("past-deadline");
    if (!deps) return reject("creation-dependencies-required");
    if (!Number.isSafeInteger(order)) return reject("revision-exhausted");
    const taskId = deps.nextId();
    if (!taskId.trim() || facts.tasks.some(task => task.taskId === taskId)) return reject("invalid-id");
    const draw = deps.random();
    if (!(draw >= 0 && draw < 1)) return reject("invalid-random");
    const species = SPECIES[Math.floor(draw * SPECIES.length)];
    const released = new Set(facts.results.filter(result => result.archivedOn !== null).map(result => result.taskId));
    const occupied = new Set(facts.plants.filter(plant => !released.has(plant.taskId)).map(plant => plant.slot));
    let slot = 1;
    while (occupied.has(slot)) slot++;
    return apply({
      tasks: [...facts.tasks, { taskId, title, createdOn: day, originalDeadline: deadline }],
      plants: [...facts.plants, { taskId, species, slot }],
      exampleTaskId: command.type === "load-example" ? taskId : facts.exampleTaskId,
    }, taskId);
  }

  if (command.type === "next-day") {
    if (hasPendingFeedback(facts)) return reject("feedback-pending");
    const tomorrow = nextDay(day);
    if (!tomorrow) return reject("date-exhausted");
    const ended = new Set(facts.results.map(result => result.taskId));
    const expired: TaskResult[] = [];
    for (const task of facts.tasks) {
      if (ended.has(task.taskId)) continue;
      const current = readTask(facts, task.taskId)!;
      if (current.deadline < tomorrow) {
        expired.push({ taskId: task.taskId, outcome: "overdue", endedOn: tomorrow, endedOrder: order, archivedOn: null });
      }
    }
    if (expired.length > 1) {
      const slots = new Map(facts.plants.map(plant => [plant.taskId, plant.slot]));
      expired.sort((left, right) => slots.get(left.taskId)! - slots.get(right.taskId)!);
    }
    return apply({
      clock: { simulatedDate: tomorrow, revision: order },
      results: expired.length ? [...facts.results, ...expired] : facts.results,
    });
  }

  if (!("taskId" in command)) return reject("task-not-found");
  const task = readTask(facts, command.taskId);
  if (!task) return reject("task-not-found");

  if (command.type === "complete") {
    if (task.result?.outcome === "completed-on-time") return unchanged();
    if (task.result) return reject("task-ended");
    if (hasPendingFeedback(facts)) return reject("feedback-pending");
    if (!command.confirmed) return reject("confirmation-required");
    if (day > task.deadline) return reject("deadline-passed");
    const result: TaskResult = { taskId: command.taskId, outcome: "completed-on-time", endedOn: day, endedOrder: order, archivedOn: null };
    return apply({
      results: [...facts.results, result],
      dailyRecords: task.todayRecord && task.todayRecord.action !== "advance"
        ? facts.dailyRecords.filter(record => record !== task.todayRecord) : facts.dailyRecords,
    });
  }

  if (command.type === "change-deadline") {
    if (task.result) return reject("task-ended");
    if (hasPendingFeedback(facts)) return reject("feedback-pending");
    const change = previewDeadlineChange(day, task.deadline, command.deadline);
    if (change.status === "rejected") return reject(change.error);
    if (change.status === "unchanged") return unchanged("same-deadline");
    return apply({ deadlineChanges: [...facts.deadlineChanges, {
      taskId: command.taskId, changedOn: day, changeOrder: order, fromDeadline: task.deadline, toDeadline: change.deadline,
    }] });
  }

  const blocked = behaviorBlock(facts, task, command.type);
  if (blocked) return reject(blocked);
  if (command.type === "postpone" && !command.confirmed) return reject("confirmation-required");
  if (task.todayRecord?.action === command.type) return unchanged();
  const key = { taskId: command.taskId, date: day };
  let record: DailyRecord;
  if (command.type === "advance") {
    const note = command.note.trim();
    if (!note) return reject("invalid-note");
    record = { ...key, action: command.type, advanceNote: note };
  } else {
    record = { ...key, action: command.type, advanceNote: null };
  }
  return apply({ dailyRecords: [...facts.dailyRecords.filter(item => item !== task.todayRecord), record] });
}
