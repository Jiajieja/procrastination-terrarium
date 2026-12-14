import wideGlass from "../../assets/glasshouse.svg";
import narrowGlass from "../../assets/glasshouse-mobile.svg";
import type { PlantAppearance, TaskId } from "../../domain/model";
import { PlantRenderer, growthLabels, healthLabels } from "../plants/PlantRenderer";

export interface TerrariumPlant extends PlantAppearance {
  id: TaskId;
  title: string;
  slot: number;
}

export interface PlantSlotProps {
  plant: TerrariumPlant;
  selected: boolean;
  locked: boolean;
  pulse?: number;
  example?: boolean;
  onSelect: (id: TaskId) => void;
}

export function PlantSlot({ plant, selected, locked, onSelect, pulse, example }: PlantSlotProps) {
  const label = plant.outcome === "completed-on-time" ? "盛开" : plant.outcome === "overdue" ? "枯萎"
    : growthLabels[plant.stage] + (plant.damage ? ` · ${healthLabels[plant.damage]}` : "");
  return <div className={`slot-position slot-position-${(plant.slot - 1) % 4 + 1}`} data-slot={plant.slot}>
    <button className="slot" id={`plant-${plant.id}`} type="button" disabled={locked || !!plant.outcome} aria-pressed={selected} aria-label={`${plant.title}，${label}`}
      onClick={() => onSelect(plant.id)}>
      <span className="root-shadow" aria-hidden="true" />
      <span key={pulse ?? "plant"} className={`slot-art${pulse === undefined ? "" : " plant-pulse"}`}><PlantRenderer {...plant} grounded /></span>
      <svg className="soil-contact" viewBox="0 0 66 15" aria-hidden="true">
        <path className="soil-lip" d="M2 10Q11 10 18 7T30 5q6 0 12 2t12 0q5 0 10 3-11 4-32 3T2 10Z" />
        <path className="soil-edge" d="M13 9q9-2 17-3t12 2 12 0" fill="none" strokeWidth=".8" strokeLinecap="round" />
        <path className="soil-grains" d="m22 9 2-.4m10 .4 1.4.1m9 1 1.2-.4" fill="none" strokeWidth="1" strokeLinecap="round" />
        <path className="soil-moss" d="M7 11Q10 8 13 9q2-2 5 0l3 2Z" />
      </svg>
      <span className="slot-labels"><span>{plant.title}{example && " · 示例数据"}</span><small>{label}</small></span>
    </button>
  </div>;
}

export function Terrarium({ plants, selectedId, onSelect, onCreate, pulse, locked, hasHistory, exampleTaskId }: {
  plants: readonly TerrariumPlant[];
  selectedId: TaskId | null;
  onSelect: PlantSlotProps["onSelect"];
  onCreate: () => void;
  pulse: { id: TaskId; revision: number } | null;
  locked: boolean;
  hasHistory: boolean;
  exampleTaskId: TaskId | null;
}) {
  const beds: TerrariumPlant[][] = [[]];
  for (const plant of plants) {
    const index = Math.floor((plant.slot - 1) / 4);
    (beds[index] ??= []).push(plant);
  }

  return <section className={`tank${beds.length > 1 ? " tank-expanded" : ""}`} aria-label="共享生态缸"
    tabIndex={beds.length > 1 ? 0 : undefined}>
    {Array.from({ length: beds.length }, (_, index) => <div key={index}
      className={index === 0 ? "tank-bed" : "tank-bed extension-bed"}>
      {index === 0 && <>
        <picture className="glass">
          <source media="(max-width:760px)" srcSet={narrowGlass} />
          <img src={wideGlass} alt="" />
        </picture>
        <span className="tank-label">共享生态缸</span>
      </>}
      <div className="slots">{beds[index]?.map(plant => <PlantSlot key={plant.id} plant={plant}
        selected={plant.id === selectedId} locked={locked} example={plant.id === exampleTaskId} onSelect={onSelect}
        pulse={pulse?.id === plant.id ? pulse.revision : undefined} />)}</div>
      {index === 0 && (plants.length > 0
        ? <p className="tank-foot"><span>{beds.length > 1 ? "缸内可向下滚动，点选植物查看任务" : "点选植物查看任务"}</span></p>
        : <div className="empty-note">
          <h2>{hasHistory ? "当前没有进行中的任务" : "缸里还没有植物"}</h2>
          <p>{hasHistory ? "种下新的任务，或回顾之前的成长记录。" : "放入一件有截止日期的任务，种下第一颗种子。"}</p>
          <button type="button" className="btn primary" onClick={onCreate}>放入任务</button>
          {hasHistory && <div className="empty-links"><a href="#collection">回顾植物图鉴</a> <a href="#report">查看任务历史</a></div>}
        </div>)}
    </div>)}
  </section>;
}

