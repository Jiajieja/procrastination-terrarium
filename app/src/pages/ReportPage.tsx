import { PageIntro } from "../components/common/Layout";
import { Status } from "../components/common/Controls";
import { PlantHistory } from "../components/plants/PlantHistory";
import { PlantRenderer, speciesNames } from "../components/plants/PlantRenderer";
import { fullDate } from "../components/terrarium/terrariumCopy";
import { reportForTask } from "../domain";
import { taskHash } from "../state/navigation";
import { useSession } from "../state/SessionProvider";

type Report = NonNullable<ReturnType<typeof reportForTask>>;
const resultLabel = (report: Report) => report.completion?.label ?? (report.outcome === "overdue" ? "逾期 · 枯萎" : "进行中");
const days = (value: number | null) => value === null ? "不适用" : `${value} 个日历日`;

function ReportDetail({ report, archivedOn, example }: { report: Report; archivedOn: string | null; example: boolean }) {
  const { counts, appearance } = report;
  const dates = [
    ["创建日期", fullDate(report.observation.from)], ["原始截止日期", fullDate(report.originalDeadline)],
    ["有效截止日期", fullDate(report.effectiveDeadline)], ["原始截止窗口", days(report.originalWindowDays)],
    ["有效截止窗口", days(report.effectiveWindowDays)], ["当前剩余日历日", days(report.remainingDays)],
    ["明天剩余日历日", days(report.tomorrowRemainingDays)],
  ];
  if (report.completion && report.endedOn) dates.push(["完成日期", fullDate(report.endedOn)]);
  return <article className="paper log" data-task-detail>
    <div className="section-head"><h2 tabIndex={-1}>{report.title}</h2><Status>{resultLabel(report)}</Status></div>
    <div className="portrait detail-portrait"><PlantRenderer {...appearance} /></div>
    <p>{speciesNames[appearance.species]}{example && " · 示例数据"}{report.completion?.detail && ` · ${report.completion.detail}`}</p>
    {report.endedOn && <p>结束日期 {fullDate(report.endedOn)} · {archivedOn ? `已归档（${archivedOn}）` : "待归档"}</p>}
    {report.outcome === "overdue" && <p className="small">当前任务未收录图鉴。</p>}
    <dl className="dates">{dates.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p className="small">行为观察期 {fullDate(report.observation.from)} 至 {fullDate(report.observation.through)}。截止窗口以日历日计，含截止当天。</p>
    <h3>行为统计</h3>
    <p>推进类日 {counts.advancedOrCompleted} · 主动推迟日 {counts.postponed}</p>
    <p>暂停或受阻日 {counts.paused} · 未记录日 {counts.unrecorded} · 恢复日 {counts.recovered}</p>
    {(counts.tentativePostponed > 0 || counts.tentativePaused > 0) && <p className="small">今天暂记{counts.tentativePostponed ? "主动推迟" : "休息或受阻"}，换日后计入历史。</p>}
    <p className="small">首次实际推进日期 {report.firstAdvanceOn ? fullDate(report.firstAdvanceOn) : "未单独记录"}</p>
    <h3>行为与植物历程</h3>
    <PlantHistory {...report} showBehavior />
    <h3>截止日期变更</h3>
    {report.changes.length > 0 && <ol className="deadline-history">{report.changes.map(change => <li key={change.changeOrder}>
      <time dateTime={change.changedOn}>{fullDate(change.changedOn)}</time> · {fullDate(change.fromDeadline)} → {fullDate(change.toDeadline)}
      <span> · {change.deltaDays > 0 ? "延期" : "提前"} {Math.abs(change.deltaDays)} 天</span>
    </li>)}</ol>}
    <p className="small">改期 {report.changeCount} 次 · 累计延期 {report.postponedDeadlineDays} 天 · 累计提前 {report.advancedDeadlineDays} 天 · 净变更 {report.netDeadlineDays} 天</p>
    <div className="row">
      {report.completion && <a className="btn secondary" href={taskHash("collection", report.taskId)}>查看植物图鉴</a>}
      <a className="btn ghost" href="#report">返回任务历史</a>
      <a className="btn ghost" href="#terrarium">返回生态缸</a>
    </div>
  </article>;
}

export function ReportPage({ taskId }: { taskId: string | null }) {
  const { facts } = useSession();
  const selected = taskId ? reportForTask(facts, taskId) : null;
  const archiveDates = new Map(facts.results.map(result => [result.taskId, result.archivedOn]));
  return <>
    <PageIntro title="拖延成本报告" subtitle="回看任务的行为记录、植物变化与截止窗口。" />
    <div className="report-layout">
      <section className="paper history" aria-label="任务历史"><h2>任务历史</h2>
        {!facts.tasks.length ? <p>还没有任务记录。</p> : <ul className="history-list">{facts.tasks.map(task => {
          const report = reportForTask(facts, task.taskId)!;
          return <li key={task.taskId}>
            <div className="history-thumb"><PlantRenderer {...report.appearance} /></div>
            <div className="history-task-info"><strong>{task.title}</strong>{task.taskId === facts.exampleTaskId && <span className="small"> · 示例数据</span>}
              <p className="small">{speciesNames[report.appearance.species]} · {resultLabel(report)}{archiveDates.get(task.taskId) && " · 已归档"}</p>
              <p className="small">创建 {fullDate(task.createdOn)} · 截止 {fullDate(report.effectiveDeadline)}</p>
            </div>
            <a className="btn secondary report-entry" href={taskHash("report", task.taskId)}
              aria-current={taskId === task.taskId ? "true" : undefined} aria-label={`查看报告：${task.title}`}>
              查看报告 <span aria-hidden="true">→</span>
            </a>
          </li>;
        })}</ul>}
        {!selected && <a className="btn ghost" href="#terrarium">返回生态缸</a>}
      </section>
      {selected ? <ReportDetail example={selected.taskId === facts.exampleTaskId} report={selected} archivedOn={archiveDates.get(selected.taskId) ?? null} />
        : taskId && <section className="paper log"><p>当前会话中找不到这项任务。</p><a href="#report">返回任务历史</a></section>}
    </div>
  </>;
}

