import { INITIAL_DATE } from "./date";
import { deadlineHistory, effectiveDeadline } from "./deadlines";
import type { FactSnapshot, TaskId } from "./model";

export function initialFacts(revision = 0): FactSnapshot {
  return {
    clock: { simulatedDate: INITIAL_DATE, revision },
    tasks: [], plants: [], dailyRecords: [], deadlineChanges: [], results: [], exampleTaskId: null,
  };
}

export function readTask(facts: FactSnapshot, taskId: TaskId) {
  const task = facts.tasks.find(item => item.taskId === taskId);
  const plant = facts.plants.find(item => item.taskId === taskId);
  if (!task || !plant) return null;
  const result = facts.results.find(item => item.taskId === taskId);
  const changes = deadlineHistory(facts, taskId);
  const deadline = effectiveDeadline(task, changes);
  const day = facts.clock.simulatedDate;
  const records = facts.dailyRecords.filter(item => item.taskId === taskId);
  return { task, plant, result, changes, deadline, day, records, todayRecord: records.find(item => item.date === day) };
}

export type TaskFacts = NonNullable<ReturnType<typeof readTask>>;

export function hasPendingFeedback(facts: FactSnapshot): boolean {
  return facts.results.some(result => result.archivedOn === null);
}

export function behaviorBlock(facts: FactSnapshot, task: TaskFacts, action: "advance" | "postpone" | "pause") {
  if (task.result) return "task-ended";
  if (hasPendingFeedback(facts)) return "feedback-pending";
  if (task.todayRecord?.action === "advance" && action !== "advance") return "already-advanced";
  return null;
}

export function observationEnd(task: TaskFacts) {
  if (task.result?.outcome === "completed-on-time") return task.result.endedOn;
  return task.result ? task.deadline : task.day;
}
