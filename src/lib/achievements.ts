import type { PlayerData } from "@/types/player";

export type AchievementIconKey =
  | "target"
  | "orbit"
  | "sparkles"
  | "database"
  | "timer"
  | "layers"
  | "gauge"
  | "zap";

export type AchievementRarity = "standard" | "rare" | "legendary";

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  hint: string;
  icon: AchievementIconKey;
  rarity: AchievementRarity;
  evaluate: (data: PlayerData) => boolean;
}

const SHIFT_CHAMBER_COUNT = 4;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "FIRST_CONTACT",
    name: "First Contact",
    description: "Clear your first SHIFT chamber.",
    hint: "Reach an exit portal.",
    icon: "target",
    rarity: "standard",
    evaluate: (data) => data.stats.chambersCleared >= 1,
  },
  {
    id: "GRAVITY_BREAKER",
    name: "Gravity Breaker",
    description: "Shift gravity for the first time.",
    hint: "Press Q inside SHIFT.",
    icon: "orbit",
    rarity: "standard",
    evaluate: (data) => data.stats.gravityShifts >= 1,
  },
  {
    id: "CLEAN_SIGNAL",
    name: "Clean Signal",
    description: "Clear a chamber without a single reset.",
    hint: "Finish any chamber at zero deaths.",
    icon: "sparkles",
    rarity: "rare",
    evaluate: (data) => data.shift.cleanClears >= 1,
  },
  {
    id: "SUB_SIXTY",
    name: "Sub-60",
    description: "Clear any chamber in under 60 seconds.",
    hint: "Move fast. The rooms are short.",
    icon: "zap",
    rarity: "rare",
    evaluate: (data) => Object.values(data.shift.bestTimes).some((time) => time > 0 && time < 60_000),
  },
  {
    id: "DATA_HUNTER",
    name: "Data Hunter",
    description: "Recover 100 data fragments.",
    hint: "Lime fragments hide in every chamber.",
    icon: "database",
    rarity: "rare",
    evaluate: (data) => data.stats.fragments >= 100,
  },
  {
    id: "PARALLAX",
    name: "Parallax",
    description: "Clear all four SHIFT chambers.",
    hint: "The full inversion protocol.",
    icon: "layers",
    rarity: "legendary",
    evaluate: (data) => data.shift.completedLevels.length >= SHIFT_CHAMBER_COUNT,
  },
  {
    id: "TIME_TRAVELER",
    name: "Time Traveler",
    description: "Complete a REWIND level.",
    hint: "Requires REWIND — in development.",
    icon: "timer",
    rarity: "legendary",
    evaluate: (data) => data.rewind.completedLevels.length >= 1,
  },
  {
    id: "UNSTOPPABLE",
    name: "Unstoppable",
    description: "Set a GLITCH RUN distance record.",
    hint: "Requires GLITCH RUN — in development.",
    icon: "gauge",
    rarity: "legendary",
    evaluate: (data) => data.glitchRun.bestDistance >= 1,
  },
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]));

export function evaluateAchievements(data: PlayerData): {
  data: PlayerData;
  unlocked: AchievementDef[];
} {
  const unlocked = ACHIEVEMENTS.filter(
    (achievement) => !data.achievements[achievement.id] && achievement.evaluate(data),
  );

  if (unlocked.length === 0) {
    return { data, unlocked };
  }

  const now = Date.now();
  const achievements = { ...data.achievements };
  for (const achievement of unlocked) {
    achievements[achievement.id] = now;
  }

  return { data: { ...data, achievements }, unlocked };
}
