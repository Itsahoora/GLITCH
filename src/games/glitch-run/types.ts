export type GlitchRunMode = "endless" | "distance-challenge" | "daily-run" | "hardcore";

export type RunnerAction = "jump" | "slide" | "none";
export type RunnerLane = -1 | 0 | 1;
export type RunnerObstacleKind = "block" | "beam" | "wall" | "gate";
export type RunnerModifierKind = "visual-corruption" | "lane-surge" | "low-gravity" | "high-speed";

export interface RunnerObstacle {
  id: string;
  lane: RunnerLane;
  distance: number;
  kind: RunnerObstacleKind;
}

export interface RunnerCollectible {
  id: string;
  lane: RunnerLane;
  distance: number;
  value: number;
}

export interface RunnerSection {
  index: number;
  startDistance: number;
  endDistance: number;
  obstacles: RunnerObstacle[];
  collectibles: RunnerCollectible[];
  modifier: RunnerModifierKind | null;
  modifierLane?: RunnerLane | null;
  modifierStartsAt: number | null;
  modifierEndsAt: number | null;
}

export interface RunnerRunConfig {
  mode: GlitchRunMode;
  seed: number;
  targetDistance: number;
  speedMultiplier: number;
}

export interface RunnerRunResult {
  mode: GlitchRunMode;
  distance: number;
  score: number;
  fragments: number;
  dayKey?: string;
}

export interface RunnerState {
  distance: number;
  score: number;
  fragments: number;
  lane: RunnerLane;
  action: RunnerAction;
  actionTicks: number;
  actionDuration: number;
  alive: boolean;
  complete: boolean;
  crashReason: string;
  elapsedTicks: number;
  consumedCollectibles: string[];
  passedObstacles: string[];
  nextSectionIndex: number;
}
