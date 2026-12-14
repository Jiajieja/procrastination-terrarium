import { useState } from "react";
import { pendingFeedback, reportForTask, type FactSnapshot } from "../../domain";
import { taskHash } from "../../state/navigation";
import { Button, Status } from "../common/Controls";
import { Drawer } from "../common/Panels";
import { PlantRenderer, speciesNames } from "../plants/PlantRenderer";
import { fullDate } from "./terrariumCopy";

export function EndingFeedback({ facts, batch, onLeave, archiveError }: {
  facts: FactSnapshot; batch: NonNullable<ReturnType<typeof pendingFeedback>>;
  onLeave: (destination?: string) => Promise<boolean>; archiveError: boolean;
}) {
  const [index, select] = useState(0);
  const plant = batch.plants[index];
  const report = reportForTask(facts, plant.id)!;
  const completion = report.completion;
  const multi = batch.plants.length > 1;
  const title = completion ? completion.label : `${batch.plants.length} 株植物已结束`;

  return <section onKeyDown={event => {
    if (event.key === "Escape") {
      event.preventDefault();
      onLeave();
    }
  }}>
    <Drawer title={title} onClose={() => onLeave()}>
      {multi && <ol className="ended-tasks" aria-label="批次任务">
        {batch.plants.map((candidate, i) => <li key={candidate.id}>
          <Button tone="ghost" onClick={() => select(i)} aria-pressed={index === i}>
            {candidate.title} · 枯萎
          </Button>
        </li>)}
      </ol>}
      <div className="portrait detail-portrait" role="img"
        aria-label={`${speciesNames[plant.species]} · ${completion ? "盛开" : "枯萎"}`}>
        <PlantRenderer {...plant} />
      </div>
      <p><strong>{plant.title}</strong>{facts.exampleTaskId === plant.id && " · 示例数据"} · {fullDate(batch.endedOn)}</p>
      <Status tone={completion ? "flower" : "warm"}>{completion ? "盛开" : "逾期 · 枯萎"}</Status>
      {completion ? <>
        <p>{completion.label === "延期后完成" ? "你在调整后的截止日期内完成了任务，植物已收录图鉴。" : "按时完成。植物已开花并收录图鉴。"}</p>
        {completion.detail && <p className="small">{completion.detail}</p>}
      </> : <p>已过 {fullDate(report.effectiveDeadline)}。这株植物已枯萎，行为记录仍可查看。</p>}
      <p className="small">{multi ? "离开这个反馈时，本批任务会一并归档。" : "离开反馈时，本任务会归档。"}</p>
      {archiveError && <p role="alert" className="form-error">本批反馈仍保留。请重试归档。</p>}
      <div className="row">
        <Button tone="primary" onClick={() => onLeave()}>返回生态缸</Button>
        {completion && <Button onClick={() => onLeave(taskHash("collection", plant.id))}>查看植物图鉴</Button>}
        <Button onClick={() => onLeave(taskHash("report", plant.id))}>查看行为报告</Button>
      </div>
    </Drawer>
  </section>;
}

