/** ISO YYYY-MM-DD calendar date in Asia/Shanghai. Runtime validation belongs at the domain boundary. */
export type CalendarDate = `${number}-${number}-${number}`;
export type TaskId = string;
export type PlantSpecies = "cosmos" | "sunflower" | "lavender" | "tulip";
export type GrowthStage = "seed" | "sprout" | "growing" | "mature";
export type PlantDamage = 0 | 1 | 2;
export type TaskOutcome = "completed-on-time" | "overdue";

export interface Task {
  taskId: TaskId;
  title: string;
  createdOn: CalendarDate;
  originalDeadline: CalendarDate;
}

export interface Plant {
  taskId: TaskId;
  species: PlantSpecies;
  slot: number;
}

interface DayKey {
  taskId: TaskId;
  date: CalendarDate;
}

export type DailyRecord = DayKey & (
  | { action: "advance"; advanceNote: string }
  | { action: "postpone" | "pause"; advanceNote: null }
);

export interface DeadlineChange {
  taskId: TaskId;
  changedOn: CalendarDate;
  changeOrder: number;
  fromDeadline: CalendarDate;
  toDeadline: CalendarDate;
}

export interface SimulationClock {
  simulatedDate: CalendarDate;
  revision: number;
}

export interface TaskResult {
  taskId: TaskId;
  outcome: TaskOutcome;
  endedOn: CalendarDate;
  endedOrder: number;
  archivedOn: CalendarDate | null;
}

export interface FactSnapshot {
  clock: SimulationClock;
  tasks: readonly Task[];
  plants: readonly Plant[];
  dailyRecords: readonly DailyRecord[];
  deadlineChanges: readonly DeadlineChange[];
  results: readonly TaskResult[];
  exampleTaskId: TaskId | null;
}

/** Read-only projection input for a plant renderer. Never serialized as a fact. */
export interface PlantAppearance {
  species: PlantSpecies;
  stage: GrowthStage;
  damage: PlantDamage;
  outcome?: TaskOutcome;
}
