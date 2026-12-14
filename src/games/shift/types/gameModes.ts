// SHIFT-specific mode and result types. Shared base types live outside the game folder.
import type { Difficulty, GameMode } from "@/types/gameModes";
import type { SharedGameRunConfig } from "@/types/gameModes";

export type { Difficulty, GameMode } from "@/types/gameModes";

export interface GameModeDef {
  id: GameMode;
  name: string;
  description: string;
  category: "Progression" | "Challenge" | "Precision" | "Unstable";
  objective: string;
  rule: string;
  icon: string;
  accent: "violet" | "cyan" | "lime" | "danger";
  difficultyLocked: Difficulty[];
}

export interface DifficultyDef {
  id: Difficulty;
  name: string;
  description: string;
  icon: string;
  accent: "violet" | "cyan" | "lime" | "danger";
  modifier: DifficultyModifier;
}

export interface DifficultyModifier {
  /** More checkpoints, wider platforms, longer grace windows */
  extraCheckpoints: number;
  /** Hazard size multiplier */
  hazardScale: number;
  /** Platform size multiplier */
  platformScale: number;
  /** Time bonus multiplier for time attack */
  timeBonusMultiplier: number;
  /** Death penalty multiplier for precision */
  deathPenaltyMultiplier: number;
  /** Gravity shift cooldown multiplier */
  gravityShiftCooldown: number;
  /** Whether moving platforms are enabled */
  movingPlatforms: boolean;
  /** Whether timed hazards are enabled */
  timedHazards: boolean;
  /** Maximum simultaneous chaos modifiers */
  maxChaosModifiers: number;
}

export interface ModeRunConfig extends SharedGameRunConfig {
  /** Total levels in this mode run */
  totalLevels: number;
  /** Campaign: true if continuing from previous level */
  isContinuation: boolean;
  /** Time attack: target time in ms for bonus */
  parTimeMs?: number;
  /** Precision: max deaths for gold/silver/bronze */
  medalThresholds?: { gold: number; silver: number; bronze: number };
  survivalTargetMs?: number;
  /** Chaos: active modifiers for this run */
  chaosModifiers?: ChaosModifier[];
}

export type ChaosModifierType =
  | "gravity-lock"
  | "reverse-controls"
  | "low-visibility"
  | "moving-platforms"
  | "timed-hazards"
  | "fragment-hunt"
  | "speed-boost"
  | "heavy-gravity";

export interface ChaosModifier {
  type: ChaosModifierType;
  name: string;
  description: string;
  intensity: number;
}

export const GAME_MODES: GameModeDef[] = [
  {
    id: "campaign",
    name: "CAMPAIGN",
    description: "Structured progression through the inversion protocol. Clear chambers to unlock the next.",
    category: "Progression",
    objective: "Clear chambers in sequence and unlock the full 12-chamber route.",
    rule: "Checkpoints and standard gravity rules remain active.",
    icon: "layers",
    accent: "violet",
    difficultyLocked: [],
  },
  {
    id: "time-attack",
    name: "TIME ATTACK",
    description: "Race against the clock. Personal bests tracked per chamber. Efficiency is everything.",
    category: "Challenge",
    objective: "Set the fastest possible chamber time.",
    rule: "The clock runs continuously until completion and pauses with the simulation.",
    icon: "timer",
    accent: "cyan",
    difficultyLocked: ["nightmare"],
  },
  {
    id: "precision",
    name: "PRECISION",
    description: "Accuracy over speed. Deaths and mistakes penalized. Earn medals for clean execution.",
    category: "Precision",
    objective: "Finish with the fewest resets and earn a performance medal.",
    rule: "Deaths directly reduce medal quality and reward score.",
    icon: "target",
    accent: "lime",
    difficultyLocked: ["nightmare"],
  },
  {
    id: "chaos",
    name: "CHAOS",
    description: "Unstable conditions. Gravity locks, moving platforms, shifting hazards. Adapt or fail.",
    category: "Unstable",
    objective: "Survive randomized, visible environmental modifiers.",
    rule: "Modifier combinations are predictable and generated before the run.",
    icon: "zap",
    accent: "danger",
    difficultyLocked: ["easy", "normal"],
  },
  {
    id: "survival",
    name: "SURVIVAL",
    description: "Stay alive while hazards intensify. Reach the survival target before the chamber overwhelms you.",
    category: "Challenge",
    objective: "Stay alive until the mode's survival target is reached.",
    rule: "Hazard coverage grows over time, then the exit becomes reachable.",
    icon: "heart-pulse",
    accent: "danger",
    difficultyLocked: [],
  },
  {
    id: "speedrun",
    name: "SPEEDRUN",
    description: "Clear the full twelve-chamber sequence on one clock. No resets erase your complete-run record.",
    category: "Challenge",
    objective: "Complete all 12 chambers on one continuous run clock.",
    rule: "The full-run timer stops on pause and resets only when a new run begins.",
    icon: "timer",
    accent: "cyan",
    difficultyLocked: [],
  },
  {
    id: "one-life",
    name: "ONE LIFE",
    description: "No checkpoints. Any reset ends the run immediately. Reach the exit with a single clean attempt.",
    category: "Precision",
    objective: "Complete a chamber without triggering a reset.",
    rule: "Checkpoints are disabled and the first failure terminates the run.",
    icon: "heart",
    accent: "danger",
    difficultyLocked: ["easy"],
  },
  {
    id: "mirror",
    name: "MIRROR",
    description: "Movement and gravity are mirrored. Relearn every route until the reflection becomes instinct.",
    category: "Unstable",
    objective: "Adapt to mirrored movement and a reversed gravity cycle.",
    rule: "Left/right and forward/back inputs are reflected relative to the chamber.",
    icon: "flip-horizontal",
    accent: "violet",
    difficultyLocked: [],
  },
  {
    id: "exploration",
    name: "EXPLORATION",
    description: "The portal stays sealed until every fragment is found. Discover alternative routes and hidden safe lines.",
    category: "Precision",
    objective: "Collect every fragment before activating the portal.",
    rule: "The exit remains inactive until the current chamber's full fragment set is recovered.",
    icon: "compass",
    accent: "lime",
    difficultyLocked: [],
  },
];

export const DIFFICULTIES: DifficultyDef[] = [
  {
    id: "easy",
    name: "EASY",
    description: "Generous checkpoints, wider platforms, forgiving timing. Ideal for learning.",
    icon: "shield",
    accent: "lime",
    modifier: {
      extraCheckpoints: 2,
      hazardScale: 0.7,
      platformScale: 1.3,
      timeBonusMultiplier: 0.5,
      deathPenaltyMultiplier: 0.5,
      gravityShiftCooldown: 0.5,
      movingPlatforms: false,
      timedHazards: false,
      maxChaosModifiers: 0,
    },
  },
  {
    id: "normal",
    name: "NORMAL",
    description: "The intended experience. Balanced challenges, standard checkpoints.",
    icon: "minus",
    accent: "cyan",
    modifier: {
      extraCheckpoints: 0,
      hazardScale: 1.0,
      platformScale: 1.0,
      timeBonusMultiplier: 1.0,
      deathPenaltyMultiplier: 1.0,
      gravityShiftCooldown: 1.0,
      movingPlatforms: true,
      timedHazards: true,
      maxChaosModifiers: 1,
    },
  },
  {
    id: "hard",
    name: "HARD",
    description: "Complex obstacles, tighter timing, fewer checkpoints. Demands mastery.",
    icon: "alert-triangle",
    accent: "violet",
    modifier: {
      extraCheckpoints: -1,
      hazardScale: 1.25,
      platformScale: 0.85,
      timeBonusMultiplier: 1.5,
      deathPenaltyMultiplier: 1.5,
      gravityShiftCooldown: 1.5,
      movingPlatforms: true,
      timedHazards: true,
      maxChaosModifiers: 2,
    },
  },
  {
    id: "nightmare",
    name: "NIGHTMARE",
    description: "Minimal assistance, maximum precision. For those who have broken reality before.",
    icon: "skull",
    accent: "danger",
    modifier: {
      extraCheckpoints: -2,
      hazardScale: 1.5,
      platformScale: 0.7,
      timeBonusMultiplier: 2.0,
      deathPenaltyMultiplier: 2.0,
      gravityShiftCooldown: 2.0,
      movingPlatforms: true,
      timedHazards: true,
      maxChaosModifiers: 3,
    },
  },
];

export const CHAOS_MODIFIER_POOL: ChaosModifier[] = [
  {
    type: "gravity-lock",
    name: "GRAVITY LOCK",
    description: "Gravity cannot be shifted for 30-second intervals. Plan your route.",
    intensity: 1,
  },
  {
    type: "reverse-controls",
    name: "REVERSE CONTROLS",
    description: "Movement inputs are inverted every 20 seconds. Stay oriented.",
    intensity: 1,
  },
  {
    type: "low-visibility",
    name: "LOW VISIBILITY",
    description: "Fog limits view distance. Camera follows closer.",
    intensity: 1,
  },
  {
    type: "moving-platforms",
    name: "MOVING PLATFORMS",
    description: "Key platforms oscillate or rotate. Time your jumps.",
    intensity: 1,
  },
  {
    type: "timed-hazards",
    name: "TIMED HAZARDS",
    description: "Ion fields pulse on 3-second cycles. Pass during safe windows.",
    intensity: 1,
  },
  {
    type: "fragment-hunt",
    name: "FRAGMENT HUNT",
    description: "All fragments must be collected before the portal opens.",
    intensity: 1,
  },
  {
    type: "speed-boost",
    name: "SPEED BOOST",
    description: "Movement speed increased by 40%. Control is harder.",
    intensity: 1,
  },
  {
    type: "heavy-gravity",
    name: "HEAVY GRAVITY",
    description: "Gravity strength doubled. Jumps are shorter, falls faster.",
    intensity: 1,
  },
];

export function getGameModeDef(mode: GameMode): GameModeDef {
  return GAME_MODES.find((m) => m.id === mode) ?? GAME_MODES[0];
}

export function getDifficultyDef(difficulty: Difficulty): DifficultyDef {
  return DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1];
}

export function getDifficultyModifier(difficulty: Difficulty): DifficultyModifier {
  return getDifficultyDef(difficulty).modifier;
}

export function isDifficultyLockedForMode(difficulty: Difficulty, mode: GameMode): boolean {
  const modeDef = getGameModeDef(mode);
  return modeDef.difficultyLocked.includes(difficulty);
}

export function getAvailableDifficulties(mode: GameMode): Difficulty[] {
  return DIFFICULTIES.filter((d) => !isDifficultyLockedForMode(d.id, mode)).map((d) => d.id);
}

export function selectChaosModifiers(difficulty: Difficulty, seed: number): ChaosModifier[] {
  const maxModifiers = getDifficultyModifier(difficulty).maxChaosModifiers;
  if (maxModifiers <= 0) return [];

  const pool = [...CHAOS_MODIFIER_POOL];
  const selected: ChaosModifier[] = [];
  let rng = seed;

  for (let i = 0; i < maxModifiers && pool.length > 0; i++) {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    const idx = rng % pool.length;
    selected.push(pool.splice(idx, 1)[0]);
  }

  return selected;
}

export interface ModeProgress {
  completedLevels: string[];
  bestTimes: Record<string, number>;
  bestScores: Record<string, number>;
  stars: Record<string, 1 | 2 | 3>;
  medals: Record<string, "gold" | "silver" | "bronze" | "none">;
  furthestUnlocked: number;
  totalDeaths: number;
  totalFragments: number;
  cleanClears: number;
}

export const defaultModeProgress: ModeProgress = {
  completedLevels: [],
  bestTimes: {},
  bestScores: {},
  stars: {},
  medals: {},
  furthestUnlocked: 0,
  totalDeaths: 0,
  totalFragments: 0,
  cleanClears: 0,
};

export interface ModeRunResult {
  chamberCount: number;
  levelId: string;
  levelIndex: number;
  mode: GameMode;
  difficulty: Difficulty;
  timeMs: number;
  deaths: number;
  fragments: number;
  totalFragments: number;
  score?: number;
  medal?: "gold" | "silver" | "bronze" | "none";
  isBest: boolean;
  previousBest: number | undefined;
  completed: boolean;
  stars?: 1 | 2 | 3;
}