import { pendingFeedback, reportForTask, type FactSnapshot, type TaskId } from "../../domain";
import { taskHash } from "../../state/navigation";
import { Button } from "../common/Controls";
import { PlantRenderer } from "../plants/PlantRenderer";

export type Guide = { taskId: TaskId | null };
type Action = "create" | "advance" | "postpone" | "next-day" | "complete" | "review";

export function Welcome({ onStart, onCreate }: { onStart: () => void; onCreate: () => void }) {
  return <section className="paper welcome" aria-labelledby="welcome-title">
    <div>
      <h2 id="welcome-title">你对任务的每一次选择，都会改变一株植物。</h2>
      <p>将任务种进生态缸。行动让它成长，推迟让它衰败，重新行动让它恢复。</p>
      <div className="row">
        <Button tone="primary" onClick={onStart}>开始快速体验</Button>
        <Button onClick={onCreate}>创建自己的任务</Button>
      </div>
    </div>
    <ol className="welcome-plants" aria-label="任务如何改变植物">
      <li><PlantRenderer species="cosmos" stage="seed" damage={0} /><span>创建任务</span></li>
      <li><PlantRenderer species="cosmos" stage="sprout" damage={0} /><span>实际行动</span></li>
      <li><PlantRenderer species="cosmos" stage="sprout" damage={1} /><span>主动推迟</span></li>
      <li><PlantRenderer species="cosmos" stage="sprout" damage={0} /><span>重新行动</span></li>
    </ol>
  </section>;
}

export function QuickExperience({ facts, guide, busy, onAction, onClose }: {
  facts: FactSnapshot; guide: Guide; busy: boolean;
  onAction: (action: Action, taskId: TaskId | null) => void; onClose: () => void;
}) {
  const task = guide.taskId ? reportForTask(facts, guide.taskId) : null;
  const first = task?.firstAdvanceOn;
  const postponedOn = first && task?.history.find(entry =>
    entry.kind === "day" && entry.date > first && entry.classification === "postpone");
  const recovery = !!(postponedOn && postponedOn.kind === "day" && task?.history.some(entry =>
    entry.kind === "day" && entry.date > postponedOn.date && entry.effect === "recovered"));
  const finished = task?.outcome === "completed-on-time";
  const expired = task?.outcome === "overdue";
  const done = [!!task, !!first, !!postponedOn, recovery, !!finished];
  const current = done.indexOf(false);
  const steps = ["种下任务", "让植物发芽", "体验主动推迟", "跨日恢复", "完成并回顾"];
  const today = facts.dailyRecords.find(record =>
    record.taskId === guide.taskId && record.date === facts.clock.simulatedDate);
  const batch = pendingFeedback(facts);

  let action: Action = "create";
  let hint = "创建一项任务。建议把截止日期设为模拟今天至少三天以后，留出体验成长和恢复的时间。";
  let label = "种下体验任务";
  if (task && current === 1) {
    action = "advance"; label = "记录第一步"; hint = "写一句刚刚实际做过的事，让种子发芽。";
  } else if (task && current === 2) {
    if (today?.action === "advance") {
      action = "next-day"; label = "模拟进入下一天"; hint = "今天已记录推进。模拟进入下一天，看看主动推迟会怎样改变植物。";
    } else {
      action = "postpone"; label = "打开推迟预演"; hint = "先比较现在和预计状态，再决定是否确认推迟。";
    }
  } else if (task && current === 3) {
    if (today?.action === "postpone" || today?.action === "advance") {
      action = "next-day"; label = "模拟进入下一天"; hint = "模拟进入下一天，再记录实际推进，观察受损植物的恢复。";
    } else {
      action = "advance"; label = "记录推进并观察恢复"; hint = "记录今天已做的一步，看看植物如何恢复。";
    }
  } else if (task) {
    action = "complete"; label = "打开完成确认"; hint = "确认现实任务已经完成后，查看盛开的植物、图鉴和报告。";
  }

  if (action === "next-day" && task?.remainingDays === 1) {
    action = "review"; label = "查看任务详情";
    hint = "今天是有效截止日，换日后未完成的任务会逾期。可继续今天的操作，或在详情中改期后再体验跨日变化。";
  }

  return <section className="paper quick-guide" aria-labelledby="quick-title">
    <div className="quick-heading">
      <h2 id="quick-title" tabIndex={-1}>快速体验</h2>
      <Button tone="ghost" onClick={onClose}>关闭引导</Button>
    </div>
    {task && <p className="small">体验任务：{task.title}</p>}
    <ol className="quick-steps">
      {steps.map((step, index) => <li key={step} aria-current={!finished && !expired && index === current ? "step" : undefined}>
        {step}{done[index] && <span> · 已完成</span>}
      </li>)}
    </ol>
    <p aria-live="polite">{finished ? (batch ? "任务已完成。请在盛开反馈中打开图鉴或报告。" : "任务已完成。可以回顾植物和行为记录。")
      : expired ? "这个任务已逾期。你可以查看它的报告，或关闭引导后换一个任务体验。"
      : batch ? "请先处理当前结束反馈，再继续体验。"
      : `第 ${current + 1} 步，共 5 步。 ${hint}`}</p>
    {!batch && (finished || expired) && task && <div className="row">
      {finished && <a className="btn secondary" href={taskHash("collection", task.taskId)}>回顾体验植物</a>}
      <a className="btn secondary" href={taskHash("report", task.taskId)}>回顾体验报告</a>
    </div>}
    {!batch && !finished && !expired &&
      <Button tone="primary" disabled={busy} onClick={() => onAction(action, guide.taskId)}>{label}</Button>}
  </section>;
}
