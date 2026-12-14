export type GameMode =
  | "campaign"
  | "time-attack"
  | "precision"
  | "chaos"
  | "survival"
  | "speedrun"
  | "one-life"
  | "mirror"
  | "exploration";

export type Difficulty = "easy" | "normal" | "hard" | "nightmare";

export const GAME_MODE_IDS: readonly GameMode[] = [
  "campaign",
  "time-attack",
  "precision",
  "chaos",
  "survival",
  "speedrun",
  "one-life",
  "mirror",
  "exploration",
];

export const DIFFICULTY_IDS: readonly Difficulty[] = [
  "easy",
  "normal",
  "hard",
  "nightmare",
];

export interface SharedGameRunConfig {
  gameId: "shift" | "rewind" | "glitch-run";
  mode: GameMode;
  difficulty: Difficulty;
  levelId: string;
  levelIndex: number;
  isContinuation: boolean;
}
