import type { reportForTask } from "../../domain";
import { fullDate } from "../terrarium/terrariumCopy";
import { PlantRenderer, growthLabels, healthLabels } from "./PlantRenderer";

type Report = NonNullable<ReturnType<typeof reportForTask>>;
const effects = { sprouted: "发芽", grew: "继续成长", recovered: "恢复一级", worsened: "受损", unchanged: "" };
const actions = { advance: "实际推进", postpone: "主动推迟", pause: "休息或受阻", completion: "完成", unrecorded: "未记录" };

export function PlantHistory({ initialAppearance, history, appearance, endedOn, showBehavior = false }: {
  initialAppearance: Report["initialAppearance"]; history: Report["history"]; appearance: Report["appearance"];
  endedOn?: Report["endedOn"]; showBehavior?: boolean;
}) {
  return <ol className="timeline history-events" aria-label={showBehavior ? "每日行为时间线" : "植物成长历程"}>
    <li><span>创建</span><div className="history-event"><PlantRenderer {...initialAppearance} /><span>种子 · 健康</span></div></li>
    {history.map(entry => {
      if (entry.kind === "unrecorded-span") {
        return showBehavior ? <li key={entry.from}><time>{fullDate(entry.from)}{entry.from !== entry.through && <> 至 {fullDate(entry.through)}</>}</time>
          <span>未记录 · {entry.days} 天</span></li> : null;
      }
      const changed = entry.effect !== "unchanged" || entry.completed;
      if (!showBehavior && !changed) return null;
      return <li key={entry.date}><time dateTime={entry.date}>{fullDate(entry.date)}</time>
        <div className="history-event">
          {changed && <PlantRenderer {...entry.appearance} />}
          <div>
            {showBehavior && <div>{entry.status === "open" ? "今天尚未记录" : actions[entry.classification]}
              {entry.status === "tentative" && " · 当日暂记"}{entry.completed && entry.classification === "advance" && " · 同日完成"}</div>}
            {changed && <div>{effects[entry.effect] && <>{effects[entry.effect]} · </>}
              {entry.completed ? "盛开" : <>{growthLabels[entry.appearance.stage]} · {healthLabels[entry.appearance.damage]}</>}</div>}
            {entry.note && <p className="small">{entry.note}</p>}
          </div>
        </div>
      </li>;
    })}
    {appearance.outcome === "overdue" && endedOn && <li><time dateTime={endedOn}>{fullDate(endedOn)}</time>
      <div className="history-event"><PlantRenderer {...appearance} /><span>逾期 · 枯萎</span></div></li>}
  </ol>;
}

