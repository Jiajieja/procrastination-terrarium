import { inclusiveDays } from "./date";
import { behaviorBlock, observationEnd, readTask, type TaskFacts } from "./facts";
import { applyDailyAction, plantAppearance, replayLifecycle } from "./lifecycle";
import type { FactSnapshot, TaskId } from "./model";
import { reportForTask } from "./reports";

function currentAppearance(task: TaskFacts) {
  const end = observationEnd(task);
  const { health } = replayLifecycle(task.records.filter(record => record.date <= end));
  return plantAppearance(task.plant.species, health, task.result?.outcome);
}

export function getPlantView(facts: FactSnapshot, taskId: TaskId) {
  const task = readTask(facts, taskId);
  if (!task) return null;
  return { id: taskId, title: task.task.title, slot: task.plant.slot, ...currentAppearance(task) };
}

export function terrariumPlants(facts: FactSnapshot) {
  const archived = new Set(facts.results.filter(result => result.archivedOn !== null).map(result => result.taskId));
  return facts.plants.filter(plant => !archived.has(plant.taskId))
    .map(plant => getPlantView(facts, plant.taskId)!)
    .sort((left, right) => left.slot - right.slot);
}

export function pendingFeedback(facts: FactSnapshot) {
  const pending = facts.results.filter(result => result.archivedOn === null);
  if (!pending.length) return null;
  return {
    batchId: pending[0].endedOrder, endedOn: pending[0].endedOn,
    plants: pending.map(result => getPlantView(facts, result.taskId)!)
      .sort((left, right) => left.slot - right.slot),
  };
}

export function previewPostpone(facts: FactSnapshot, taskId: TaskId) {
  const task = readTask(facts, taskId);
  if (!task) return null;
  const blocked = behaviorBlock(facts, task, "postpone");
  const current = currentAppearance(task);
  const start = replayLifecycle(task.records.filter(record => record.date < task.day)).health;
  const expected = blocked ? current : plantAppearance(task.plant.species, applyDailyAction(start, "postpone").health);
  const remaining = task.result ? null : inclusiveDays(task.day, task.deadline);
  const hint = blocked ?? (task.todayRecord?.action === "postpone" ? "already-postponed"
    : current.damage === 2 ? "damage-cap" : "can-postpone");
  return {
    current, expected, simulatedDate: task.day, effectiveDeadline: task.deadline,
    remainingDays: remaining, tomorrowRemainingDays: remaining === null ? null : Math.max(0, remaining - 1),
    canPostpone: !blocked, atDamageCap: current.damage === 2, hint,
  };
}

export function collectionEntries(facts: FactSnapshot) {
  return facts.results.filter(result => result.outcome === "completed-on-time")
    .sort((left, right) => right.endedOrder - left.endedOrder)
    .map(result => {
      const report = reportForTask(facts, result.taskId)!;
      return {
        taskId: report.taskId, title: report.title, createdOn: report.observation.from, completedOn: result.endedOn,
        originalDeadline: report.originalDeadline, effectiveDeadline: report.effectiveDeadline,
        initialAppearance: report.initialAppearance,
        ...report.appearance, completion: report.completion!, history: report.history,
      };
    });
}
