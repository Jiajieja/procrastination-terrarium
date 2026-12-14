import { expect } from "vitest";
import { executeCommand, pendingFeedback, validateSnapshot, type DomainCommand, type FactSnapshot } from "../src/domain";

type WithoutExpected<T> = T extends DomainCommand ? Omit<T, "expected"> : never;
export type Input = WithoutExpected<DomainCommand>;

export function invoke(facts: FactSnapshot, input: Input, id = "a", draw = 0) {
  return executeCommand(facts, { ...input, expected: facts.clock }, { nextId: () => id, random: () => draw });
}

export function apply(facts: FactSnapshot, input: Input, id?: string, draw?: number) {
  const result = invoke(facts, input, id, draw);
  expect(result.status, JSON.stringify(result)).toBe("applied");
  expect(validateSnapshot(result.facts).ok).toBe(true);
  return result.facts;
}

export const add = (facts: FactSnapshot, deadline = "2026-12-10", id = "a", draw = 0) =>
  apply(facts, { type: "create", title: " 课程报告 ", deadline }, id, draw);
export const next = (facts: FactSnapshot) => apply(facts, { type: "next-day" });
export const advance = (facts: FactSnapshot, taskId = "a", note = "写出标题") => apply(facts, { type: "advance", taskId, note });
export const postpone = (facts: FactSnapshot, taskId = "a") => apply(facts, { type: "postpone", taskId, confirmed: true });
export const pause = (facts: FactSnapshot, taskId = "a") => apply(facts, { type: "pause", taskId });
export const finish = (facts: FactSnapshot, taskId = "a") => apply(facts, { type: "complete", taskId, confirmed: true });
export const archive = (facts: FactSnapshot) => apply(facts, { type: "archive-feedback", batchId: pendingFeedback(facts)!.batchId });
export const change = (facts: FactSnapshot, deadline: string, taskId = "a") => apply(facts, { type: "change-deadline", taskId, deadline });

export function move(facts: FactSnapshot, date: string) {
  let current = facts;
  while (current.clock.simulatedDate < date) current = next(current);
  expect(current.clock.simulatedDate).toBe(date);
  return current;
}

export function frozen<T>(data: T): T {
  if (typeof data === "object" && data !== null) {
    for (const value of Object.values(data)) frozen(value);
    Object.freeze(data);
  }
  return data;
}
