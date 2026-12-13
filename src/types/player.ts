import type { GameId } from "./game";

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
}

export interface RewindProgress {
  completedLevels: string[];
}

export interface GlitchRunProgress {
  bestDistance: number;
  bestScore: number;
  totalFragments: number;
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
}
