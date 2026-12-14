import { PageIntro } from "../components/common/Layout";
import { Status } from "../components/common/Controls";
import { Drawer } from "../components/common/Panels";
import { PlantHistory } from "../components/plants/PlantHistory";
import { PlantRenderer, speciesNames } from "../components/plants/PlantRenderer";
import { fullDate } from "../components/terrarium/terrariumCopy";
import { collectionEntries } from "../domain";
import { taskHash } from "../state/navigation";
import { useSession } from "../state/SessionProvider";

export function CollectionPage({ taskId }: { taskId: string | null }) {
  const { facts } = useSession();
  const entries = collectionEntries(facts);
  const selected = entries.find(entry => entry.taskId === taskId);
  const archived = selected && facts.results.find(result => result.taskId === selected.taskId)?.archivedOn;
  return <>
    <PageIntro title="植物图鉴" subtitle="每株植物都保留着一项按时完成的任务。" />
    {taskId && !selected && <p className="paper history">当前会话中找不到这条植物记录。 <a href="#collection">返回图鉴列表</a></p>}
    {!entries.length ? <section className="paper history">
      <h2>图鉴里还没有植物</h2><p>按时完成的任务会在这里留下成长记录。</p>
      <a className="btn primary" href="#terrarium">返回生态缸</a>
    </section> : <div className="journal-layout">
      <section className="journal-grid" aria-label="已收录植物">
        {entries.map(entry => <article className="entry" key={entry.taskId}>
          <div className="portrait"><PlantRenderer {...entry} /></div>
          <p className="species-name">{speciesNames[entry.species]} · {fullDate(entry.completedOn)}完成</p>
          <h3 className="entry-title">{entry.title}</h3>
          {entry.taskId === facts.exampleTaskId && <span className="small">示例数据</span>}
          <Status tone="flower">{entry.completion.label}</Status>
          <div className="row">
            <a href={taskHash("collection", entry.taskId)} aria-current={entry.taskId === taskId ? "true" : undefined}>查看成长历程</a>
            <a href={taskHash("report", entry.taskId)} aria-label={`打开「${entry.title}」的报告`}>查看行为报告</a>
          </div>
        </article>)}
      </section>
      {selected && <div data-task-detail><Drawer title={selected.title} subtitle={speciesNames[selected.species]}>
        <div className="portrait detail-portrait" role="img" aria-label={`${speciesNames[selected.species]} · 盛开`}><PlantRenderer {...selected} /></div>
        <Status tone="flower">{selected.completion.label}</Status>
        {selected.taskId === facts.exampleTaskId && <p className="small">示例数据</p>}
        {selected.completion.detail && <p className="small">{selected.completion.detail}</p>}
        <p className="small">已具备图鉴收录资格。</p>
        {archived && <p className="small">结束日期 {fullDate(selected.completedOn)} · 已归档</p>}
        <dl className="detail-data">
          <div><dt>创建日期</dt><dd>{fullDate(selected.createdOn)}</dd></div>
          <div><dt>完成日期</dt><dd>{fullDate(selected.completedOn)}</dd></div>
        </dl>
        <p className="small">原始截止日期 {fullDate(selected.originalDeadline)} · 有效截止日期 {fullDate(selected.effectiveDeadline)}</p>
        <h3>成长历程</h3>
        <PlantHistory initialAppearance={selected.initialAppearance} history={selected.history} appearance={selected} />
        <div className="row">
          <a className="btn secondary" href={taskHash("report", selected.taskId)}>查看行为报告</a>
          <a className="btn ghost" href="#collection">返回图鉴列表</a>
        </div>
      </Drawer></div>}
    </div>}
  </>;
}

