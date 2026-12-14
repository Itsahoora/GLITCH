import { create } from "zustand";
import { z } from "zod";
import { evaluateAchievements } from "@/lib/achievements";
import type { GameId } from "@/types/game";
import type { PlayerData, ShiftChamberResult } from "@/types/player";
import type { GameMode, Difficulty } from "@/types/gameModes";
import type { ModeProgress } from "@/games/shift/types/gameModes";
import { audio } from "@/services/audio";
import { isPlainObject, loadPersisted, savePersisted } from "./persist";
import { useToastStore } from "./toastStore";

export interface PlayerStore extends PlayerData {
  setDisplayName: (name: string) => void;
  registerLaunch: (gameId: GameId) => void;
  recordGravityShift: () => void;
  recordDeath: () => void;
  completeShiftChamber: (result: ShiftChamberResult) => void;
  resetProfile: () => void;
  /** Get mode-specific progress */
  getModeProgress: (mode: GameMode) => ModeProgress;
  /** Get best time for a level at a specific difficulty */
  getDifficultyBestTime: (difficulty: Difficulty, levelId: string) => number | undefined;
  recordSpeedrunBest: (timeMs: number) => void;
}

const PLAYER_KEY = "glitch.player.v1";
const PLAYER_VERSION = 5;
export const PLAYER_STORAGE_KEY = PLAYER_KEY;
const MAX_NAME_LENGTH = 18;
const MAX_RECENT = 4;

export const defaultDisplayName = "PLAYER_01";

const GAME_MODES: GameMode[] = [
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
const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard", "nightmare"];

function createDefaultModeProgress(): ModeProgress {
  return {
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
}

function createDefaultShiftProgress() {
  const modes: Record<GameMode, ModeProgress> = {} as Record<GameMode, ModeProgress>;
  for (const mode of GAME_MODES) {
    modes[mode] = createDefaultModeProgress();
  }

  const difficultyBestTimes: Record<Difficulty, Record<string, number>> = {} as Record<Difficulty, Record<string, number>>;
  for (const diff of DIFFICULTIES) {
    difficultyBestTimes[diff] = {};
  }

  return {
    completedLevels: [],
    bestTimes: {},
    furthestUnlocked: 0,
    cleanClears: 0,
    modes,
    difficultyBestTimes,
    speedrunBestTime: 0,
  };
}

export function createDefaultPlayerData(): PlayerData {
  return {
    displayName: defaultDisplayName,
    createdAt: Date.now(),
    stats: {
      launches: 0,
      chambersCleared: 0,
      deaths: 0,
      fragments: 0,
      gravityShifts: 0,
    },
    shift: createDefaultShiftProgress(),
    rewind: {
      completedLevels: [],
    },
    glitchRun: {
      bestDistance: 0,
      bestScore: 0,
      totalFragments: 0,
    },
    achievements: {},
    recent: [],
  };
}

const playerSchema = z.object({
  displayName: z.string().min(1).max(24),
  createdAt: z.number().int().nonnegative(),
  stats: z.object({
    launches: z.number().int().min(0),
    chambersCleared: z.number().int().min(0),
    deaths: z.number().int().min(0),
    fragments: z.number().int().min(0),
    gravityShifts: z.number().int().min(0),
  }),
  shift: z.object({
    completedLevels: z.array(z.string()),
    bestTimes: z.record(z.string(), z.number()),
    furthestUnlocked: z.number().int().min(0),
    cleanClears: z.number().int().min(0),
    speedrunBestTime: z.number().nonnegative().catch(0),
    modes: z.record(
      z.enum([
        "campaign",
        "time-attack",
        "precision",
        "chaos",
        "survival",
        "speedrun",
        "one-life",
        "mirror",
        "exploration",
      ]),
      z.object({
        completedLevels: z.array(z.string()),
        bestTimes: z.record(z.string(), z.number()),
        bestScores: z.record(z.string(), z.number()),
        stars: z.record(z.string(), z.union([z.literal(1), z.literal(2), z.literal(3)])),
        medals: z.record(z.string(), z.enum(["gold", "silver", "bronze", "none"])),
        furthestUnlocked: z.number().int().min(0),
        totalDeaths: z.number().int().min(0),
        totalFragments: z.number().int().min(0),
        cleanClears: z.number().int().min(0),
      })
    ),
    difficultyBestTimes: z.record(
      z.enum(["easy", "normal", "hard", "nightmare"]),
      z.record(z.string(), z.number()),
    ),
  }),
  rewind: z.object({
    completedLevels: z.array(z.string()),
  }),
  glitchRun: z.object({
    bestDistance: z.number().min(0),
    bestScore: z.number().min(0),
    totalFragments: z.number().int().min(0),
  }),
  achievements: z.record(z.string(), z.number()),
  recent: z
    .array(
      z.object({
        gameId: z.enum(["shift", "rewind", "glitch-run"]),
        at: z.number(),
      })
    )
    .max(8),
});

/**
 * Migrates older saves forward.
 * Version 1: pre-April prototype shape (lacked gravity-shift tracking and clean-clear tracking)
 * Version 2: added gravityShifts and cleanClears
 * Version 3: added mode-specific progress tracking
 */
function migratePlayer(data: unknown, fromVersion: number): unknown {
  if (!isPlainObject(data)) return data;

  let migrated = { ...data };

  if (fromVersion < 2) {
    const stats = isPlainObject(migrated.stats) ? migrated.stats : {};
    const shift = isPlainObject(migrated.shift) ? migrated.shift : {};
    migrated = {
      ...migrated,
      stats: { gravityShifts: 0, ...stats },
      shift: { cleanClears: 0, ...shift },
    };
  }

  if (fromVersion < 3) {
    const shift = isPlainObject(migrated.shift) ? migrated.shift : {};
    const modes: Record<GameMode, ModeProgress> = {} as Record<GameMode, ModeProgress>;
    for (const mode of GAME_MODES) {
      modes[mode] = createDefaultModeProgress();
    }
    const difficultyBestTimes: Record<Difficulty, Record<string, number>> = {} as Record<Difficulty, Record<string, number>>;
    for (const diff of DIFFICULTIES) {
      difficultyBestTimes[diff] = {};
    }
    migrated = {
      ...migrated,
      shift: {
        ...shift,
        modes,
        difficultyBestTimes,
      },
    };
  }

  if (fromVersion < 4) {
    const shift = isPlainObject(migrated.shift) ? migrated.shift : {};
    const modes = isPlainObject(shift.modes) ? { ...shift.modes } : {};
    for (const mode of GAME_MODES) {
      const modeProgress = isPlainObject(modes[mode])
        ? modes[mode] as Record<string, unknown>
        : {};
      modes[mode] = { ...createDefaultModeProgress(), ...modeProgress, stars: isPlainObject(modeProgress.stars) ? modeProgress.stars : {} };
    }
    migrated = {
      ...migrated,
      shift: { ...shift, modes, speedrunBestTime: typeof shift.speedrunBestTime === "number" ? shift.speedrunBestTime : 0 },
    };
  }

  if (fromVersion < 5) {
    const shift = isPlainObject(migrated.shift) ? migrated.shift : {};
    const existingModes = isPlainObject(shift.modes) ? { ...shift.modes } : {};
    for (const mode of GAME_MODES) {
      existingModes[mode] =
        isPlainObject(existingModes[mode])
          ? existingModes[mode]
          : createDefaultModeProgress();
    }
    migrated = {
      ...migrated,
      shift: {
        ...shift,
        modes: existingModes,
        speedrunBestTime: typeof shift.speedrunBestTime === "number" ? shift.speedrunBestTime : 0,
      },
    };
  }

  return migrated;
}

function selectPlayerData(state: PlayerStore): PlayerData {
  return {
    displayName: state.displayName,
    createdAt: state.createdAt,
    stats: state.stats,
    shift: state.shift,
    rewind: state.rewind,
    glitchRun: state.glitchRun,
    achievements: state.achievements,
    recent: state.recent,
  };
}

const loadedPlayer = loadPersisted<PlayerData>({
  key: PLAYER_KEY,
  version: PLAYER_VERSION,
  schema: playerSchema,
  migrate: migratePlayer,
});

const initialPlayer = loadedPlayer ?? createDefaultPlayerData();

// Normalize migrated data and defaults to the current save envelope immediately,
// rather than waiting for the first profile mutation.
savePersisted({ key: PLAYER_KEY, version: PLAYER_VERSION }, initialPlayer);

function sanitizeName(value: string): string {
  return value
    .replace(/[^\p{L}\p{N} _.\-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}

function getMedalForResult(result: ShiftChamberResult, mode: GameMode): "gold" | "silver" | "bronze" | "none" {
  if (mode === "precision") {
    const deaths = result.deaths;
    if (deaths === 0) return "gold";
    if (deaths <= 2) return "silver";
    if (deaths <= 5) return "bronze";
    return "none";
  }

  if (mode === "time-attack") {
    // Time-based medals would need par times - for now use deaths as proxy
    const deaths = result.deaths;
    if (deaths === 0) return "gold";
    if (deaths <= 1) return "silver";
    if (deaths <= 3) return "bronze";
    return "none";
  }

  if (mode === "chaos") {
    const deaths = result.deaths;
    if (deaths === 0) return "gold";
    if (deaths <= 2) return "silver";
    if (deaths <= 5) return "bronze";
    return "none";
  }

  // Campaign: gold for clean, silver for 1-2 deaths, bronze for completion
  if (result.deaths === 0) return "gold";
  if (result.deaths <= 2) return "silver";
  return "bronze";
}

function calculateScore(result: ShiftChamberResult, mode: GameMode, difficulty: Difficulty): number {
  const baseScore = 10000;
  const timeBonus = Math.max(0, 5000 - result.timeMs / 10);
  const deathPenalty = result.deaths * 500;
  const fragmentBonus = result.fragments * 200;
  const cleanBonus = result.deaths === 0 ? 2000 : 0;
  const difficultyMultiplier = ["easy", "normal", "hard", "nightmare"].indexOf(difficulty) + 1;

  let score = (baseScore + timeBonus + fragmentBonus + cleanBonus - deathPenalty) * difficultyMultiplier;

  if (mode === "time-attack") {
    score = (baseScore * 2 + timeBonus * 3 - deathPenalty * 2) * difficultyMultiplier;
  } else if (mode === "precision") {
    score = (baseScore + fragmentBonus * 2 + cleanBonus * 3 - deathPenalty * 5) * difficultyMultiplier;
  } else if (mode === "chaos") {
    score = (baseScore + fragmentBonus + cleanBonus * 2 - deathPenalty * 3) * difficultyMultiplier;
  } else if (mode === "survival") {
    score = (baseScore * 2 + cleanBonus * 4 + fragmentBonus - deathPenalty * 4) * difficultyMultiplier;
  } else if (mode === "speedrun") {
    score = (baseScore * 2 + timeBonus * 4 - deathPenalty * 2) * difficultyMultiplier;
  } else if (mode === "one-life") {
    score = (baseScore * 3 + fragmentBonus * 2 + cleanBonus * 5 - result.deaths * 10000) * difficultyMultiplier;
  } else if (mode === "mirror") {
    score = (baseScore + timeBonus + fragmentBonus * 2 + cleanBonus * 3 - deathPenalty * 2) * difficultyMultiplier;
  } else if (mode === "exploration") {
    score = (baseScore + fragmentBonus * 4 + cleanBonus * 3 - deathPenalty) * difficultyMultiplier;
  }

  return Math.max(0, Math.round(score));
}

function calculateStars(result: ShiftChamberResult): 1 | 2 | 3 {
  const totalFragments = result.totalFragments ?? result.fragments;
  const fullFragments = totalFragments > 0 && result.fragments >= totalFragments;
  if (result.deaths === 0 && fullFragments && result.timeMs < 60_000) return 3;
  if (result.deaths <= 2 && (fullFragments || result.fragments >= Math.ceil(totalFragments / 2))) return 2;
  return 1;
}

export const usePlayerStore = create<PlayerStore>((set, get) => {
  const commit = (next: PlayerData): void => {
    const result = evaluateAchievements(next);
    set(result.data);

    for (const achievement of result.unlocked) {
      useToastStore.getState().push({
        kind: "achievement",
        title: "Achievement unlocked",
        message: `${achievement.name.toUpperCase()} — ${achievement.description}`,
        achievementId: achievement.id,
      });
      audio.sfx("achievement");
    }
  };

  const update = (fn: (current: PlayerData) => PlayerData): void => {
    commit(fn(selectPlayerData(get())));
  };

  return {
    ...initialPlayer,

    setDisplayName: (name) => {
      const sanitized = sanitizeName(name);
      if (!sanitized) return;
      update((current) => ({ ...current, displayName: sanitized }));
    },

    registerLaunch: (gameId) => {
      update((current) => {
        const now = Date.now();
        return {
          ...current,
          stats: { ...current.stats, launches: current.stats.launches + 1 },
          recent: [
            { gameId, at: now },
            ...current.recent.filter((entry) => entry.gameId !== gameId),
          ].slice(0, MAX_RECENT),
        };
      });
    },

    recordGravityShift: () => {
      update((current) => ({
        ...current,
        stats: { ...current.stats, gravityShifts: current.stats.gravityShifts + 1 },
      }));
    },

    recordDeath: () => {
      update((current) => ({
        ...current,
        stats: { ...current.stats, deaths: current.stats.deaths + 1 },
      }));
    },

    completeShiftChamber: (result) => {
      update((current) => {
        const mode = result.mode ?? "campaign";
        const difficulty = result.difficulty ?? "normal";
        const modeProgress = current.shift.modes[mode] ?? createDefaultModeProgress();
        const difficultyBestTimes = current.shift.difficultyBestTimes[difficulty] ?? {};

        const completedLevels = current.shift.completedLevels.includes(result.levelId)
          ? current.shift.completedLevels
          : [...current.shift.completedLevels, result.levelId];

        const previousBest = current.shift.bestTimes[result.levelId];
        const bestTimes = {
          ...current.shift.bestTimes,
          [result.levelId]:
            previousBest && previousBest > 0 ? Math.min(previousBest, result.timeMs) : result.timeMs,
        };

        // Update difficulty-specific best time
        const diffPreviousBest = difficultyBestTimes[result.levelId];
        const difficultyBestTimesUpdated = {
          ...difficultyBestTimes,
          [result.levelId]:
            diffPreviousBest && diffPreviousBest > 0 ? Math.min(diffPreviousBest, result.timeMs) : result.timeMs,
        };

        // Calculate score and medal
        const score = result.score ?? calculateScore(result, mode, difficulty);
        const medal = result.medal && result.medal !== "none"
          ? result.medal
          : getMedalForResult(result, mode);
        const isNewScoreBest = !modeProgress.bestScores[result.levelId] || score > modeProgress.bestScores[result.levelId];
        // Update mode progress
        const modeCompletedLevels = modeProgress.completedLevels.includes(result.levelId)
          ? modeProgress.completedLevels
          : [...modeProgress.completedLevels, result.levelId];

        const modePreviousBest = modeProgress.bestTimes[result.levelId];
        const modeIsNewBest = !modePreviousBest || modePreviousBest <= 0 || result.timeMs < modePreviousBest;
        const modeBestTimes = {
          ...modeProgress.bestTimes,
          [result.levelId]: modeIsNewBest ? result.timeMs : modeProgress.bestTimes[result.levelId],
        };

        const modeBestScores = {
          ...modeProgress.bestScores,
          [result.levelId]: isNewScoreBest ? score : modeProgress.bestScores[result.levelId],
        };

        const modeMedals = {
          ...modeProgress.medals,
          [result.levelId]: medal,
        };

        const stars = calculateStars(result);
        const previousStars = modeProgress.stars?.[result.levelId] ?? 0;
        const modeStars = {
          ...(modeProgress.stars ?? {}),
          [result.levelId]: Math.max(previousStars, stars) as 1 | 2 | 3,
        };

        const updatedModeProgress = {
          ...modeProgress,
          completedLevels: modeCompletedLevels,
          bestTimes: modeBestTimes,
          bestScores: modeBestScores,
          stars: modeStars,
          medals: modeMedals,
          furthestUnlocked: Math.max(
            modeProgress.furthestUnlocked,
            Math.min(result.levelIndex + 1, Math.max(0, result.chamberCount - 1)),
          ),
          totalDeaths: modeProgress.totalDeaths + result.deaths,
          totalFragments: modeProgress.totalFragments + result.fragments,
          cleanClears: modeProgress.cleanClears + (result.deaths === 0 ? 1 : 0),
        };

        const updatedModes = {
          ...current.shift.modes,
          [mode]: updatedModeProgress,
        };

        const updatedDifficultyBestTimes = {
          ...current.shift.difficultyBestTimes,
          [difficulty]: difficultyBestTimesUpdated,
        };

        return {
          ...current,
          stats: {
            ...current.stats,
            chambersCleared: current.stats.chambersCleared + 1,
            fragments: current.stats.fragments + result.fragments,
          },
          shift: {
            ...current.shift,
            completedLevels,
            bestTimes,
            cleanClears: current.shift.cleanClears + (result.deaths === 0 ? 1 : 0),
            furthestUnlocked: Math.max(
              current.shift.furthestUnlocked,
              Math.min(result.levelIndex + 1, Math.max(0, result.chamberCount - 1)),
            ),
            modes: updatedModes,
            difficultyBestTimes: updatedDifficultyBestTimes,
          },
        };
      });
    },

    getModeProgress: (mode) => {
      return get().shift.modes[mode] ?? createDefaultModeProgress();
    },

    getDifficultyBestTime: (difficulty, levelId) => {
      return get().shift.difficultyBestTimes[difficulty]?.[levelId];
    },

    recordSpeedrunBest: (timeMs) => {
      update((current) => ({
        ...current,
        shift: {
          ...current.shift,
          speedrunBestTime:
            current.shift.speedrunBestTime > 0
              ? Math.min(current.shift.speedrunBestTime, timeMs)
              : timeMs,
        },
      }));
    },

    resetProfile: () => {
      set({ ...createDefaultPlayerData() });
    },
  };
});

let lastSerializedPlayer = JSON.stringify(initialPlayer);

usePlayerStore.subscribe((state) => {
  const data = selectPlayerData(state);
  const serialized = JSON.stringify(data);
  if (serialized === lastSerializedPlayer) return;
  lastSerializedPlayer = serialized;
  savePersisted({ key: PLAYER_KEY, version: PLAYER_VERSION }, data);
});