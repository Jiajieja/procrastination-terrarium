import { daysBetween, inclusiveDays } from "./date";
import type { CalendarDate, DeadlineChange, FactSnapshot, Task, TaskId, TaskResult } from "./model";
import { isCalendarDate } from "./date";

export function previewDeadlineChange(day: CalendarDate, current: CalendarDate, proposed: string) {
  if (!isCalendarDate(proposed)) return { status: "rejected", error: "invalid-date" } as const;
  if (proposed < day) return { status: "rejected", error: "past-deadline" } as const;
  if (proposed === current) return { status: "unchanged" } as const;
  return {
    status: "available", deadline: proposed,
    deltaDays: daysBetween(current, proposed), remainingDays: inclusiveDays(day, proposed),
  } as const;
}

export function deadlineHistory(facts: FactSnapshot, taskId: TaskId): DeadlineChange[] {
  return facts.deadlineChanges.filter(change => change.taskId === taskId)
    .sort((left, right) => left.changeOrder - right.changeOrder);
}

export function effectiveDeadline(task: Task, history: readonly DeadlineChange[]): CalendarDate {
  return history.at(-1)?.toDeadline ?? task.originalDeadline;
}

export function deadlineSummary(task: Task, history: readonly DeadlineChange[]) {
  const deadline = effectiveDeadline(task, history);
  const changes = history.map(change => ({
    ...change, deltaDays: daysBetween(change.fromDeadline, change.toDeadline),
  }));
  return {
    originalDeadline: task.originalDeadline,
    effectiveDeadline: deadline,
    originalWindowDays: inclusiveDays(task.createdOn, task.originalDeadline),
    effectiveWindowDays: inclusiveDays(task.createdOn, deadline),
    changeCount: changes.length,
    postponedDeadlineDays: changes.reduce((days, change) => days + Math.max(0, change.deltaDays), 0),
    advancedDeadlineDays: changes.reduce((days, change) => days + Math.max(0, -change.deltaDays), 0),
    netDeadlineDays: daysBetween(task.originalDeadline, deadline),
    changes,
  };
}

/** The published label compares the completion day to the original plan. */
export function completionLabel(task: Task, history: readonly DeadlineChange[], result: TaskResult | undefined) {
  if (result?.outcome !== "completed-on-time") return null;
  if (result.endedOn > task.originalDeadline) return { label: "延期后完成", detail: null } as const;
  if (effectiveDeadline(task, history) < task.originalDeadline) {
    return { label: "原计划内完成", detail: "提前改期后按时完成" } as const;
  }
  return { label: "原计划内完成", detail: history.length ? "曾改期" : null } as const;
}
