import type { CalendarDate, DomainError, PlantAppearance } from "../../domain";
import type { SnapshotFailure } from "../../storage/SnapshotStore";
import { healthLabels } from "../plants/PlantRenderer";

export function formatDay(date: CalendarDate) {
  const [, month, day] = date.split("-");
  return `${Number(month)} 月 ${Number(day)} 日`;
}

export function fullDate(date: CalendarDate) {
  return date.slice(0, 4) + " 年 " + formatDay(date);
}

export const errors: Partial<Record<DomainError | SnapshotFailure, string>> = {
  "storage-failed": "这次操作未保存，之前保存的记录仍保留。请检查存储权限或空间后重试。",
  "storage-changed": "本地记录已更新，请重新加载后继续。",
  "invalid-title": "请填写任务名称。",
  "invalid-date": "请选择有效的截止日期。",
  "past-deadline": "请选择模拟今天或之后的日期。",
  "invalid-note": "请写一句已经完成的内容。",
  "stale-command": "模拟日期或任务记录已更新，请核对后再操作。",
  "already-advanced": "今天的推进已记录。",
  "feedback-pending": "已有任务结束，请查看待处理的结束反馈。",
  "task-ended": "任务已结束，目前仅可查看结束反馈。",
  "task-not-found": "找不到这项任务。请返回生态缸重新选择。",
  "invalid-snapshot": "暂时无法读取当前会话中的任务。",
  "date-exhausted": "模拟日期已达到可用上限。",
};

export const errorText = (error: DomainError | SnapshotFailure) => errors[error] ?? "这次操作未保存。请重试。";

export function actionFeedback(
  action: "advance" | "postpone" | "pause",
  plant: PlantAppearance,
  effect: string,
  withdrewPostponement: boolean,
) {
  if (action === "postpone") return effect === "worsened"
    ? `今天暂记为推迟。植物呈${healthLabels[plant.damage]}。今天仍可记录实际推进。`
    : "今天的推迟已暂记。植物保持重度衰败，实际推进可以帮助它恢复。";
  if (action === "pause") return "今天已暂记为暂停。截止日期照常计算。"
    + (withdrewPostponement ? "今天暂记的受损已撤回。" : "");

  let message = "这一步已记录。";
  if (effect === "sprouted") {
    message += "种子发芽了。";
    if (plant.damage) message += "叶芽还带着先前的受损，之后推进可以逐步恢复。";
  }
  if (effect === "grew") message += plant.stage === "mature" ? "植物已成熟。" : "植物又长了一点。";
  if (effect === "recovered") message += "植物恢复了一级。";
  if (effect === "unchanged" && plant.stage === "mature") message += "植物保持成熟。";
  return (withdrewPostponement ? "今天已改记为推进，暂记的受损已撤回。" : "") + message;
}

