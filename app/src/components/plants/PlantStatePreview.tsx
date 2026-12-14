import type { PlantAppearance } from "../../domain/model";
import { PlantRenderer, growthLabels, healthLabels } from "./PlantRenderer";

export type PrevisualizedPlant = Pick<PlantAppearance, "species" | "stage"> & {
  currentDamage: PlantAppearance["damage"];
  expectedDamage: PlantAppearance["damage"];
  frame: string;
};

export function PlantStatePreview({ species, stage, currentDamage, expectedDamage, frame }: PrevisualizedPlant) {
  return <div className="compare consequence-compare">
    <figure>
      <figcaption><b>当前状态</b>{growthLabels[stage]} · {healthLabels[currentDamage]}</figcaption>
      <PlantRenderer species={species} stage={stage} damage={currentDamage} frame={frame} />
    </figure>
    <figure className="predicted">
      <figcaption><b>预计状态</b>{growthLabels[stage]} · {healthLabels[expectedDamage]}</figcaption>
      <PlantRenderer species={species} stage={stage} damage={expectedDamage} frame={frame} />
    </figure>
  </div>;
}
