import { useId, type CSSProperties } from "react";
import type { PlantAppearance, PlantSpecies } from "../../domain/model";

export const ROOT_POINT = { x: 80, y: 155 };
const ART_HEIGHT = 174;
export const ROOT_OFFSET = ROOT_POINT.y / ART_HEIGHT * 100;

export const speciesNames: Record<PlantSpecies, string> = {
  cosmos: "波斯菊", sunflower: "向日葵", lavender: "薰衣草", tulip: "郁金香",
};
export const growthLabels = { seed: "种子", sprout: "幼苗", growing: "成长", mature: "成熟" };
export const healthLabels = ["健康", "轻度衰败", "重度衰败"] as const;

const geometry = {
  cosmos: { leaf: "#718d58", vein: "#4e6f45", size: 1, bud: "#c7808d", outline: "M0 0Q-14-12-29-12L-24-5-40-8-34 0-45 4-32 8-25 6-29 13Q-12 14 0 0Z" },
  sunflower: { leaf: "#789754", vein: "#536d3f", size: 1.06, bud: "#c59849", outline: "M0 0Q-13-25-40-18-53-11-54-5-39 20-18 14-7 11 0 0Z" },
  lavender: { leaf: "#7a9772", vein: "#57766a", size: .92, bud: "#8877a3", outline: "M0 0Q-19-14-42-6-30 5-10 3Z" },
  tulip: { leaf: "#6c9567", vein: "#486e4c", size: .94, bud: "#b66c6c", outline: "M0 0Q-5-23-40-36-41-9-23 5-10 7 0 0Z" },
};

function Petals({ count, shape }: { count: number; shape: string }) {
  return Array.from({ length: count }, (_, index) =>
    <path key={index} d={shape} transform={`rotate(${index * 360 / count})`} />);
}

function Flower({ species, open, dry }: { species: PlantSpecies; open: boolean; dry: boolean }) {
  if (dry) return <g fill="#9e7d59" stroke="#705b44" strokeWidth="1.4">
    <path d="M0 6Q-13-14-17-4-19 9-5 13L0 6Z M0 6Q5-11 15 1l-4 10Z M-2 6l12 12-4 5-9-10Z" />
  </g>;
  if (!open && species !== "lavender") return <>
    <path d="M-9 9Q-13-5-5-13 0-18 4-11 13-4 9 8 0 15-9 9Z" fill={geometry[species].bud} stroke="#6d7453" strokeWidth="1.3" />
    <path d="M-9 7 0 13 9 7" fill="none" stroke="#67834f" strokeWidth="2" />
  </>;
  if (species === "cosmos") return <>
    <g fill="#cd889e" stroke="#99586f" strokeWidth=".9">
      <Petals count={8} shape="M-4 1Q-17-13-13-24-7-29 2-26 14-27 13-18 12-10 4 1Z" />
    </g>
    <circle r="8" fill="#dfb85f" stroke="#9b734c" /><circle r="4" fill="#977347" />
  </>;
  if (species === "sunflower") return <>
    <g fill="#deb458" stroke="#ad8239"><Petals count={13} shape="M-3 4Q-15-14-8-32-5-39 0-38 9-30 9-19 9-7 4 4Z" /></g>
    <circle r="17" fill="#805c43" stroke="#654a37" strokeWidth="2" /><circle r="13" fill="#9b7650" />
    <g fill="#e0bd75">{[[-6,-2],[3,-7],[7,3],[-3,6],[0,0]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="1.3" />)}</g>
  </>;
  if (species === "lavender") return <g fill={open ? "#aa96bc" : "#8e7ca6"}
    transform={open ? "scale(1.22 1.12)" : "scale(.75 .87)"} stroke="#6f5e89" strokeWidth=".9">
    {[-22,-14,-6,2,10,18].map((y, index) => <g key={y} transform={`translate(0 ${y})`}>
      <ellipse cx="-4" cy="1" rx={4 + index * .52} ry="3.7" transform="rotate(27)" />
      <ellipse cx="4" rx={4 + index * .52} ry="3.5" transform="rotate(-29)" />
    </g>)}
  </g>;
  return <g stroke="#9b6558" strokeWidth="1.1">
    <path d="M0 17Q-25 10-23-19-10-13-3-24 6-32 16-14l7-7Q28 11 0 17Z" fill="#dc908a" />
    <path d="M0 17Q-14 4-13-18-4-23 0-8 5-23 18-19 17 9 0 17Z" fill="#eab09c" />
    <path d="M1 12q10-14 9-25" fill="none" opacity=".6" />
  </g>;
}

function Seed({ damage, dry, grounded }: Pick<PlantAppearance, "damage"> & { dry: boolean; grounded: boolean }) {
  return dry ? <g fill="#9a785b" stroke="#6c5541" strokeWidth="1.7">
    <path d="M58 154q4-11 14-13l8 5-6 9-12 3Zm22 2 7-11 14 7 3 5-12 2Z" />
  </g> : <g transform={`translate(80 ${grounded ? 153 : 152}) rotate(-18)`}>
    <path d="M-19 2Q-21-12-7-15 9-17 19-2 23 11 7 12-9 14-19 2Z" fill={damage ? "#9e7b5b" : "#b88e60"} stroke="#725c45" strokeWidth="2" />
    <path d="M-12-1Q-2-10 12 1" fill="none" stroke="#f3dbad" strokeWidth="1.5" opacity=".75" />
    {damage > 0 && <path d="m-9 4 4-6 5 4 5-5 5 5m-13 3 3 2 4-5" fill="none" stroke="#614a37" strokeWidth={damage} />}
  </g>;
}

export function PlantRenderer({ species, stage, damage, outcome, grounded = false, frame = `0 0 160 ${ART_HEIGHT}` }: PlantAppearance & {
  grounded?: boolean;
  frame?: string;
}) {
  const id = useId();
  const item = geometry[species];
  const dry = outcome === "overdue";
  const open = outcome === "completed-on-time";
  const tier = open ? 3 : { seed: 0, sprout: 1, growing: 2, mature: 3 }[stage];
  const height = [0, 44, 80, 102][tier] * item.size;
  const bend = dry ? 37 : [0, 8, 21][damage];
  const topX = ROOT_POINT.x + bend;
  const topY = 152 - height + (dry ? 22 : damage * 4);
  const fill = dry ? "#a48058" : damage === 2 ? "#a1815b" : damage === 1 ? "#9b955e" : item.leaf;
  const stem = dry ? "#796147" : damage === 2 ? "#846e50" : item.vein;
  const leafCount = tier * 2;

  return <svg className="plant" viewBox={frame} aria-hidden="true" focusable="false"
    style={grounded ? { "--root-y": `${ROOT_OFFSET}%` } as CSSProperties : undefined}>
    {grounded ? <defs><clipPath id={id}>
      <path d="M0 0H160V155Q138 154 119 156T82 155Q68 153 51 155T0 156Z" />
    </clipPath></defs> : <ellipse cx="80" cy="160" rx="37" ry="6" fill="#4d5335" opacity=".16" />}
    <g clipPath={grounded ? `url(#${id})` : undefined}>
      {tier <= 1 && <Seed damage={damage} dry={dry} grounded={grounded} />}
      {tier > 0 && <>
        <path d={`M${ROOT_POINT.x} ${ROOT_POINT.y} Q${79 + bend * .03} ${148 - height * .45} ${topX} ${topY}`}
          fill="none" stroke={stem} strokeWidth={tier === 1 ? 3 : 4} strokeLinecap="round" />
        {species === "lavender" && tier === 3 && !dry && [-1, 1].map((side, index) => <g key={side}>
          <path d={`M80 146q${side * 12}-47 ${side * 25}-73`} fill="none" stroke={stem} strokeWidth="2.5" />
          <g transform={`translate(${80 + side * 25} ${73 + index * 8}) scale(.58)`}><Flower species={species} open={open} dry={false} /></g>
        </g>)}
        {Array.from({ length: leafCount }, (_, index) => {
          const x = 80 + bend * (index / leafCount) * .7;
          const y = 146 - height * (index + 1) / (leafCount + 1);
          const angle = (dry ? -72 : [17, -22, -50][damage]) + index % 3 * 6;
          const scale = [.5, .67, .73][tier - 1] - index * .035;
          return <g key={index} transform={`translate(${x} ${y}) scale(${index % 2 === 0 ? 1 : -1} 1) rotate(${angle}) scale(${scale})`}>
            <path d={item.outline} fill={fill} stroke={stem} strokeWidth="1.5" />
            <path d="M-1 1Q-14-3-33-8" fill="none" stroke={stem} opacity=".75" strokeWidth="1.4" />
            {(damage === 2 || dry) && <path d="M-18 1l-4-5-4 3m5 4-5-2" stroke={stem} strokeWidth="1.3" fill="none" />}
          </g>;
        })}
        {tier >= 2 ? <g transform={`translate(${topX} ${topY}) rotate(${dry ? 43 : damage * 13}) scale(${open ? .97 : tier === 2 ? .55 : .78})`}>
          <Flower species={species} open={open} dry={dry} />
        </g> : <path d={`M${topX} ${topY}q-8-10-15-4 3 11 15 4 7-12 17-8-1 9-17 8Z`} fill={fill} stroke={stem} strokeWidth="1.2" />}
      </>}
    </g>
  </svg>;
}
