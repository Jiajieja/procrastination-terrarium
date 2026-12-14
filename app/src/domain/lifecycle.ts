import type { DailyRecord, GrowthStage, PlantAppearance, PlantDamage } from "./model";

export interface PlantHealth {
  stage: GrowthStage;
  damage: PlantDamage;
}

export type PlantEffect = "unchanged" | "sprouted" | "grew" | "recovered" | "worsened";
const initial: Readonly<PlantHealth> = { stage: "seed", damage: 0 };

export function applyDailyAction(start: PlantHealth, action?: DailyRecord["action"]): {
  health: PlantHealth; effect: PlantEffect;
} {
  if (action === "postpone" && start.damage < 2) {
    return { health: { ...start, damage: start.damage === 0 ? 1 : 2 }, effect: "worsened" };
  }
  if (action === "advance") {
    if (start.stage === "seed") return { health: { ...start, stage: "sprout" }, effect: "sprouted" };
    if (start.damage > 0) return { health: { ...start, damage: start.damage === 2 ? 1 : 0 }, effect: "recovered" };
    if (start.stage !== "mature") {
      return { health: { ...start, stage: start.stage === "sprout" ? "growing" : "mature" }, effect: "grew" };
    }
  }
  return { health: start, effect: "unchanged" };
}

/** Dates come from validated facts. Exactly one final record exists per task and day. */
export function replayLifecycle(records: readonly DailyRecord[]) {
  let health = initial;
  const steps = [...records].sort((left, right) => left.date.localeCompare(right.date, "en"))
    .map(record => {
      const start = health;
      const step = applyDailyAction(start, record.action);
      health = step.health;
      return { record, start, ...step };
    });
  return { health, steps };
}

export function plantAppearance(
  species: PlantAppearance["species"], health: PlantHealth, outcome?: PlantAppearance["outcome"],
): PlantAppearance {
  return { species, ...health, ...(outcome ? { outcome } : {}) };
}
