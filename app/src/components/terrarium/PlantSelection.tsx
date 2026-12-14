import type { previewPostpone, reportForTask } from "../../domain";
import { Button, Status } from "../common/Controls";
import { Drawer } from "../common/Panels";
import { PlantRenderer, growthLabels, healthLabels, speciesNames } from "../plants/PlantRenderer";
import { PlantStatePreview } from "../plants/PlantStatePreview";
import { formatDay, fullDate } from "./terrariumCopy";
import { taskHash } from "../../state/navigation";

type Preview = NonNullable<ReturnType<typeof previewPostpone>>;
type Report = NonNullable<ReturnType<typeof reportForTask>>;

const bandDate = (date: Preview["simulatedDate"]) => date.split("-").slice(1).map(Number).join("/");

const frame = {
  seed: "25 114 110 60", sprout: "24 87 112 81", growing: "15 48 130 121", mature: "4 25 153 145",
};

export function PlantSelection({ report, preview, onClose, onAdvance, onPreview, onPause, onDeadline, onComplete }: {
  report: Report; preview: Preview; onClose: () => void; onAdvance: () => void; onPreview: () => void; onPause: () => void;
  onDeadline: () => void; onComplete: () => void;
}) {
  const plant = report.appearance;
  const today = report.history.at(-1);
  const action = today?.kind === "day" ? today.classification : "unrecorded";
  const description = action === "advance" && today?.kind === "day" ? `今天的推进已记录：${today.note}`
    : action === "postpone" ? "今天暂记为推迟。"
    : action === "pause" ? "今天已暂记为暂停。" : "今天尚未记录";
  return <Drawer title={report.title} subtitle={speciesNames[plant.species]} onClose={onClose}>
    <div className="portrait detail-portrait"><PlantRenderer {...plant} /></div>
    <Status tone={plant.damage ? "warm" : ""}>{growthLabels[plant.stage]} · {healthLabels[plant.damage]}</Status>
    <dl className="detail-data">
      <div><dt>当前截止日期</dt><dd>{fullDate(report.effectiveDeadline)}</dd></div>
      <div><dt>当前剩余</dt><dd>{report.remainingDays} 个日历日</dd></div>
    </dl>
    {report.changeCount > 0 && <p className="small">原始截止日期 {fullDate(report.originalDeadline)} · 已改期 {report.changeCount} 次</p>}
    <p className="subnote">{description}</p>
    <Button tone="primary" className="full" onClick={onAdvance} disabled={preview.hint === "feedback-pending"}>今天做一点</Button>
    <div className="row">
      <Button onClick={onPreview} disabled={!preview.canPostpone}>今天先推迟</Button>
      <Button onClick={onPause} disabled={!preview.canPostpone}>休息或暂时受阻</Button>
    </div>
    <div className="row">
      <Button tone="ghost" onClick={onClose}>返回生态缸</Button>
    </div>
    <div className="links" aria-label="任务操作">
      <Button tone="ghost" onClick={onComplete}>标记完成</Button>
      <Button tone="ghost" onClick={onDeadline}>修改截止日期</Button>
      <a className="btn ghost" href={taskHash("report", report.taskId)}>查看行为报告</a>
    </div>
  </Drawer>;
}

export function ConsequencePanel({ taskTitle, preview, onClose, onAdvance, onConfirm }: {
  taskTitle: string; preview: Preview; onClose: () => void; onAdvance: () => void; onConfirm: () => void;
}) {
  const { current, expected, remainingDays, tomorrowRemainingDays } = preview;
  const explanation = preview.hint === "already-postponed" ? "今天已暂记为推迟，重复确认不会叠加受损。"
    : preview.atDamageCap ? "植物会保持重度衰败。"
    : `预计植物：${growthLabels[expected.stage]} · ${healthLabels[expected.damage]}。`;
  const cells = [`${bandDate(preview.simulatedDate)}${remainingDays === 1 ? " 截止" : ""}`];
  if (remainingDays !== null && remainingDays > 2) cells.push(`中间 ${remainingDays - 2} 天`);
  if (remainingDays !== null && remainingDays > 1) cells.push(`${bandDate(preview.effectiveDeadline)} 截止`);
  const gridTemplateColumns = `5.2rem repeat(${cells.length}, minmax(0, 1fr))`;

  return <Drawer title="今天先推迟" subtitle={taskTitle} onClose={onClose}>
    <PlantStatePreview species={current.species} stage={current.stage} frame={frame[current.stage]}
      currentDamage={current.damage} expectedDamage={expected.damage} />
    <div className="preview-explanation">
      <p>{explanation}</p><p className="small">预计变化尚未发生。</p>
    </div>
    <section className="consequence-window" aria-label="剩余日历日预览">
      <div className="window-dates" style={{ gridTemplateColumns }}><span />
        {cells.map((cell, index) => <span key={index}>{cell}</span>)}
      </div>
      <div className="window-row" style={{ gridTemplateColumns }}><strong>今天剩 {remainingDays} 天</strong>
        {cells.map((_, index) => <span key={index} className="window-day" />)}
      </div>
      <div className="window-row" style={{ gridTemplateColumns }}><strong>明天剩 {tomorrowRemainingDays} 天</strong>
        {cells.map((_, index) => <span key={index} className={index === 0 ? "window-day passed" : "window-day"}
          aria-hidden="true">{index === 0 ? "届时已过" : null}</span>)}
      </div>
      <p className="small">日历日含截止当天。剩余窗口随日期缩短，确认推迟后仍是 {formatDay(preview.simulatedDate)}。</p>
    </section>
    <p className="small">现在有可做的一步，你想把它留到之后吗？</p>
    <Button tone="primary" className="full" onClick={onAdvance}>记录今天做的一点</Button>
    <div className="row">
      <Button onClick={onConfirm} disabled={!preview.canPostpone}>确认今天先推迟</Button>
      <Button tone="ghost" onClick={onClose}>取消</Button>
    </div>
  </Drawer>;
}
