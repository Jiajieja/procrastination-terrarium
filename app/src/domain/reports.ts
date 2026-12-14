import { daysBetween, inclusiveDays, nextDay, previousDay } from "./date";
import { completionLabel, deadlineSummary } from "./deadlines";
import { observationEnd, readTask, type TaskFacts } from "./facts";
import { plantAppearance, replayLifecycle, type PlantEffect } from "./lifecycle";
import type { CalendarDate, DailyRecord, DeadlineChange, FactSnapshot, PlantAppearance, TaskId } from "./model";

type DayClass = DailyRecord["action"] | "completion" | "unrecorded";
type HistoryEntry =
  | { kind: "unrecorded-span"; from: CalendarDate; through: CalendarDate; days: number; appearance: PlantAppearance }
  | {
    kind: "day"; date: CalendarDate; classification: DayClass; status: "settled" | "tentative" | "open";
    completed: boolean; note: string | null; effect: PlantEffect; appearance: PlantAppearance;
    deadlineChanges: readonly (DeadlineChange & { deltaDays: number })[];
  };

const isTentative = (task: TaskFacts, record: DailyRecord) =>
  !task.result && record.date === task.day && record.action !== "advance";

export function reportForTask(facts: FactSnapshot, taskId: TaskId) {
  const task = readTask(facts, taskId);
  return task ? buildReport(task) : null;
}

function buildReport(context: TaskFacts) {
  const { task, plant, day, result, deadline } = context;
  const through = observationEnd(context);
  const dates = deadlineSummary(task, context.changes);
  const replay = replayLifecycle(context.records.filter(record => record.date <= through));
  const steps = new Map(replay.steps.map(step => [step.record.date, step]));
  const completedOn = result?.outcome === "completed-on-time" ? result.endedOn : null;
  const changesByDate = new Map<CalendarDate, typeof dates.changes>();
  for (const change of dates.changes) {
    const dayChanges = changesByDate.get(change.changedOn) ?? [];
    dayChanges.push(change);
    changesByDate.set(change.changedOn, dayChanges);
  }
  const eventDates = new Set([...steps.keys(), ...changesByDate.keys(), through]);
  if (completedOn) eventDates.add(completedOn);

  const counts = { postponed: 0, tentativePostponed: 0, advancedOrCompleted: 0, paused: 0, tentativePaused: 0, unrecorded: 0, recovered: 0 };
  const history: HistoryEntry[] = [];
  let cursor: CalendarDate | null = task.createdOn;
  const initialAppearance = plantAppearance(plant.species, { stage: "seed", damage: 0 });
  let appearance = initialAppearance;
  let firstAdvanceOn: CalendarDate | null = null;
  for (const date of [...eventDates].sort()) {
    if (cursor && cursor < date) {
      // Derive intervals without allocating a report row for each empty calendar day.
      const days = daysBetween(cursor, date);
      history.push({ kind: "unrecorded-span", from: cursor, through: previousDay(date)!, days, appearance });
      counts.unrecorded += days;
    }
    const step = steps.get(date);
    const record = step?.record;
    const completed = date === completedOn;
    const tentative = record ? isTentative(context, record) : false;
    const open = !result && date === day && !record;
    const classification = record?.action ?? (completed ? "completion" : "unrecorded");
    if (record?.action === "advance") firstAdvanceOn ??= date;
    if (classification === "advance" || classification === "completion") counts.advancedOrCompleted++;
    if (classification === "postpone") counts[tentative ? "tentativePostponed" : "postponed"]++;
    if (classification === "pause") counts[tentative ? "tentativePaused" : "paused"]++;
    if (classification === "unrecorded" && !open) counts.unrecorded++;
    if (step?.effect === "recovered") counts.recovered++;
    if (step) appearance = plantAppearance(plant.species, step.health);
    history.push({
      kind: "day", date, classification, status: open ? "open" : tentative ? "tentative" : "settled",
      completed, note: record?.advanceNote ?? null, effect: step?.effect ?? "unchanged",
      appearance: completed ? { ...appearance, outcome: "completed-on-time" } : appearance,
      deadlineChanges: changesByDate.get(date) ?? [],
    });
    cursor = nextDay(date);
  }

  const remaining = result ? null : inclusiveDays(day, deadline);
  return {
    taskId: task.taskId, title: task.title, ...dates,
    observation: { from: task.createdOn, through },
    remainingDays: remaining, tomorrowRemainingDays: remaining === null ? null : Math.max(0, remaining - 1),
    counts, firstAdvanceOn, outcome: result?.outcome ?? "in-progress",
    endedOn: result?.endedOn ?? null,
    completion: completionLabel(task, context.changes, result),
    initialAppearance, appearance: plantAppearance(plant.species, replay.health, result?.outcome),
    history,
  };
}
