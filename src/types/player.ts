import type { GameId } from "./game";
import type { GameMode, Difficulty } from "@/types/gameModes";
import type { ModeProgress } from "@/games/shift/types/gameModes";
import type { RewindMode } from "@/games/rewind/types";
import type { GlitchRunMode } from "@/games/glitch-run/types";

export interface PlayerStats {
  launches: number;
  chambersCleared: number;
  deaths: number;
  fragments: number;
  gravityShifts: number;
}

export interface ShiftProgress {
  completedLevels: string[];
  bestTimes: Record<string, number>;
  furthestUnlocked: number;
  cleanClears: number;
  speedrunBestTime: number;
  /** Per-mode progress tracking */
  modes: Record<GameMode, ModeProgress>;
  /** Per-difficulty best times for campaign */
  difficultyBestTimes: Record<Difficulty, Record<string, number>>;
}

export interface RewindProgress {
  completedLevels: string[];
  campaignCompletedLevels: string[];
  bestTimes: Record<string, number>;
  bestScores: Record<string, number>;
  furthestUnlocked: number;
  totalRuns: number;
  totalDeaths: number;
  totalFragments: number;
  echoChallengeClears: number;
}

export interface GlitchRunRecord {
  distance: number;
  score: number;
}

export interface GlitchRunProgress {
  bestDistance: number;
  bestScore: number;
  totalFragments: number;
  totalRuns: number;
  totalDistance: number;
  modeBestRecords: Record<GlitchRunMode, GlitchRunRecord>;
  dailyRecords: Record<string, GlitchRunRecord>;
}

export interface RewindRunResult {
  mode: RewindMode;
  levelId: string;
  levelIndex: number;
  timeMs: number;
  score: number;
  deaths: number;
  fragments: number;
  completed: boolean;
}

export interface RecentEntry {
  gameId: GameId;
  at: number;
}

export interface PlayerData {
  displayName: string;
  createdAt: number;
  stats: PlayerStats;
  shift: ShiftProgress;
  rewind: RewindProgress;
  glitchRun: GlitchRunProgress;
  achievements: Record<string, number>;
  recent: RecentEntry[];
}

export interface ShiftChamberResult {
  levelId: string;
  levelIndex: number;
  chamberCount: number;
  timeMs: number;
  deaths: number;
  fragments: number;
  totalFragments?: number;
  /** Game mode this result was achieved in */
  mode: GameMode;
  /** Difficulty setting */
  difficulty: Difficulty;
  /** Score for time-attack/precision/chaos modes */
  score?: number;
  /** Medal earned (precision mode) */
  medal?: "gold" | "silver" | "bronze" | "none";
  completed?: boolean;
}
