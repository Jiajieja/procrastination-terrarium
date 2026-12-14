import { INITIAL_DATE, isCalendarDate, nextDay } from "./date";
import type { FactSnapshot, PlantSpecies, TaskResult } from "./model";

export const SPECIES: readonly PlantSpecies[] = ["cosmos", "sunflower", "lavender", "tulip"];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isId = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isPositiveInteger = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const isRevision = (value: unknown): value is number => value === 0 || isPositiveInteger(value);
const factList = (value: unknown): value is Record<string, unknown>[] => Array.isArray(value) && Array.from(value).every(isObject);

/** Checks JSON shape and relationships before facts can enter the engine. */
export function validateSnapshot(input: unknown): { ok: true; facts: FactSnapshot } | { ok: false; issues: string[] } {
  if (!isObject(input)) return { ok: false, issues: ["snapshot:shape"] };
  const { clock, tasks, plants, dailyRecords, deadlineChanges, results, exampleTaskId } = input;
  if (!isObject(clock) || !isCalendarDate(clock.simulatedDate) || clock.simulatedDate < INITIAL_DATE
    || !isRevision(clock.revision)) return { ok: false, issues: ["clock:invalid"] };
  if (!factList(tasks) || !factList(plants) || !factList(dailyRecords) || !factList(deadlineChanges)
    || !factList(results)) return { ok: false, issues: ["facts:shape"] };
  const today = clock.simulatedDate;
  const revision = clock.revision;
  if (revision === 0 && (today !== INITIAL_DATE || exampleTaskId !== null
    || [tasks, plants, dailyRecords, deadlineChanges, results].some(list => list.length > 0))) {
    return { ok: false, issues: ["clock:initial"] };
  }
  const issues: string[] = [];
  if (tasks.some(task => !isId(task.taskId) || !isId(task.title) || task.title !== task.title.trim()
    || !isCalendarDate(task.createdOn) || task.createdOn < INITIAL_DATE || task.createdOn > today
    || !isCalendarDate(task.originalDeadline) || task.originalDeadline < task.createdOn)) issues.push("tasks:invalid");
  if (plants.some(plant => !isId(plant.taskId) || !SPECIES.some(species => species === plant.species)
    || !isPositiveInteger(plant.slot))) issues.push("plants:invalid");
  if (dailyRecords.some(day => !isId(day.taskId) || !isCalendarDate(day.date)
    || (day.action === "advance" ? !isId(day.advanceNote)
      : (day.action !== "postpone" && day.action !== "pause") || day.advanceNote !== null))) issues.push("behavior:invalid");
  if (deadlineChanges.some(change => !isId(change.taskId) || !isCalendarDate(change.changedOn)
    || !isCalendarDate(change.fromDeadline) || !isCalendarDate(change.toDeadline)
    || !isPositiveInteger(change.changeOrder) || change.changeOrder > revision)) issues.push("deadlines:invalid");
  if (results.some(result => !isId(result.taskId) || !isCalendarDate(result.endedOn)
    || !isPositiveInteger(result.endedOrder) || result.endedOrder > revision
    || (result.outcome !== "completed-on-time" && result.outcome !== "overdue")
    || (result.archivedOn !== null && !isCalendarDate(result.archivedOn)))) issues.push("results:invalid");
  if (issues.length) return { ok: false, issues };
  const facts = input as unknown as FactSnapshot;
  const tasksById = new Map(facts.tasks.map(task => [task.taskId, task]));
  const plantsById = new Map(facts.plants.map(plant => [plant.taskId, plant]));
  const resultsById = new Map(facts.results.map(result => [result.taskId, result]));
  if (tasksById.size !== facts.tasks.length) issues.push("tasks:duplicate");
  if (plantsById.size !== facts.plants.length || plantsById.size !== tasksById.size
    || facts.plants.some(plant => !tasksById.has(plant.taskId))) issues.push("plants:association");
  if (resultsById.size !== facts.results.length) issues.push("results:duplicate");
  if (exampleTaskId !== null && (!isId(exampleTaskId) || !tasksById.has(exampleTaskId))) issues.push("example:reference");

  const visibleSlots = new Set<number>();
  for (const plant of facts.plants) {
    if (resultsById.get(plant.taskId)?.archivedOn) continue;
    if (visibleSlots.has(plant.slot)) issues.push("plants:slot");
    visibleSlots.add(plant.slot);
  }

  const occupiedOrders = new Map<number, string>();
  const batches = new Map<number, TaskResult>();
  const expiryOrders = new Map<string, number>();
  const pendingOrders = new Set<number>();
  const changes = [...facts.deadlineChanges].sort((left, right) => left.changeOrder - right.changeOrder);
  const deadlines = new Map(facts.tasks.map(task => [task.taskId, task.originalDeadline]));
  const lastChangeDate = new Map<string, string>();
  for (const change of changes) {
    const task = tasksById.get(change.taskId);
    const end = resultsById.get(change.taskId);
    if (!task || change.changedOn < task.createdOn || change.changedOn > today
      || change.changedOn < (lastChangeDate.get(change.taskId) ?? task.createdOn)
      || change.fromDeadline !== deadlines.get(change.taskId) || change.changedOn > change.fromDeadline
      || change.toDeadline < change.changedOn || change.toDeadline === change.fromDeadline
      || (end && (change.changeOrder >= end.endedOrder || change.changedOn > end.endedOn))) issues.push("deadlines:chain");
    if (occupiedOrders.has(change.changeOrder)) issues.push("deadlines:order");
    occupiedOrders.set(change.changeOrder, change.changedOn);
    deadlines.set(change.taskId, change.toDeadline);
    lastChangeDate.set(change.taskId, change.changedOn);
  }

  for (const result of facts.results) {
    const task = tasksById.get(result.taskId);
    const deadline = deadlines.get(result.taskId);
    if (!task || !deadline || result.endedOn < task.createdOn || result.endedOn > today
      || (result.outcome === "overdue" ? nextDay(deadline) !== result.endedOn : result.endedOn > deadline)
      || (result.archivedOn === null ? result.endedOn !== today
        : result.archivedOn !== result.endedOn || result.endedOrder === revision)) issues.push("results:boundary");
    const batch = batches.get(result.endedOrder);
    if (batch && (result.outcome !== "overdue" || batch.outcome !== "overdue"
      || batch.endedOn !== result.endedOn || batch.archivedOn !== result.archivedOn)) issues.push("results:batch");
    if (!batch && occupiedOrders.has(result.endedOrder)) issues.push("results:order");
    if (result.outcome === "overdue") {
      const previous = expiryOrders.get(result.endedOn);
      if (previous !== undefined && previous !== result.endedOrder) issues.push("results:batch");
      expiryOrders.set(result.endedOn, result.endedOrder);
    }
    occupiedOrders.set(result.endedOrder, result.endedOn);
    batches.set(result.endedOrder, result);
    if (result.archivedOn === null) pendingOrders.add(result.endedOrder);
  }
  const orderedDates = [...occupiedOrders].sort(([left], [right]) => left - right).map(([, date]) => date);
  if (orderedDates.some((date, index) => index > 0 && date < orderedDates[index - 1])) issues.push("facts:order");
  if (pendingOrders.size > 1 || [...pendingOrders].some(order => order !== revision)) issues.push("results:pending");

  for (const task of facts.tasks) {
    if (!resultsById.has(task.taskId) && deadlines.get(task.taskId)! < today) issues.push("tasks:unsettled");
  }

  const behaviorDates = new Map<string, Set<string>>();
  for (const day of facts.dailyRecords) {
    const task = tasksById.get(day.taskId);
    const result = resultsById.get(day.taskId);
    const lastDay = result?.outcome === "completed-on-time" ? result.endedOn : deadlines.get(day.taskId);
    if (!task || !lastDay || day.date < task.createdOn || day.date > today || day.date > lastDay
      || (result?.outcome === "completed-on-time" && day.date === result.endedOn && day.action !== "advance")) issues.push("behavior:boundary");
    const seen = behaviorDates.get(day.taskId) ?? new Set<string>();
    if (seen.has(day.date)) issues.push("behavior:duplicate");
    seen.add(day.date);
    behaviorDates.set(day.taskId, seen);
  }
  return issues.length ? { ok: false, issues: [...new Set(issues)] } : { ok: true, facts };
}
