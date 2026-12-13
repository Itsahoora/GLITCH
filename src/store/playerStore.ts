import { create } from "zustand";
import { z } from "zod";
import { evaluateAchievements } from "@/lib/achievements";
import type { GameId } from "@/types/game";
import type { PlayerData, ShiftChamberResult } from "@/types/player";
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
}

const PLAYER_KEY = "glitch.player.v1";
const PLAYER_VERSION = 2;
export const PLAYER_STORAGE_KEY = PLAYER_KEY;
const MAX_NAME_LENGTH = 18;
const MAX_RECENT = 4;

export const defaultDisplayName = "PLAYER_01";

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
    shift: {
      completedLevels: [],
      bestTimes: {},
      furthestUnlocked: 0,
      cleanClears: 0,
    },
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
      }),
    )
    .max(8),
});

/**
 * Migrates older saves forward. Version 1 was the pre-April prototype shape
 * which lacked gravity-shift tracking and clean-clear tracking.
 */
function migratePlayer(data: unknown, fromVersion: number): unknown {
  if (!isPlainObject(data)) return data;

  if (fromVersion < 2) {
    const stats = isPlainObject(data.stats) ? data.stats : {};
    const shift = isPlainObject(data.shift) ? data.shift : {};
    return {
      ...data,
      stats: { gravityShifts: 0, ...stats },
      shift: { cleanClears: 0, ...shift },
    };
  }

  return data;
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

function sanitizeName(value: string): string {
  return value
    .replace(/[^\p{L}\p{N} _.\-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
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
        const completedLevels = current.shift.completedLevels.includes(result.levelId)
          ? current.shift.completedLevels
          : [...current.shift.completedLevels, result.levelId];

        const previousBest = current.shift.bestTimes[result.levelId];
        const bestTimes = {
          ...current.shift.bestTimes,
          [result.levelId]:
            previousBest && previousBest > 0 ? Math.min(previousBest, result.timeMs) : result.timeMs,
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
          },
        };
      });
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
