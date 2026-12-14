import type {
  RunnerCollectible,
  RunnerLane,
  RunnerModifierKind,
  RunnerObstacle,
  RunnerObstacleKind,
  RunnerSection,
} from "./types.ts";

export const RUNNER_SECTION_LENGTH = 180;
export const RUNNER_LANES: RunnerLane[] = [-1, 0, 1];

type ObstacleRow = { offset: number; blocked: RunnerLane[] };

const PATTERNS: ObstacleRow[][] = [
  [
    { offset: 28, blocked: [0] },
    { offset: 52, blocked: [-1] },
    { offset: 78, blocked: [1] },
  ],
  [
    { offset: 30, blocked: [-1, 0] },
    { offset: 62, blocked: [0, 1] },
    { offset: 94, blocked: [-1, 1] },
  ],
  [
    { offset: 26, blocked: [0] },
    { offset: 50, blocked: [1] },
    { offset: 76, blocked: [-1, 0] },
    { offset: 104, blocked: [1] },
  ],
  [
    { offset: 28, blocked: [-1, 1] },
    { offset: 58, blocked: [-1, 0] },
    { offset: 88, blocked: [0, 1] },
    { offset: 112, blocked: [0] },
  ],
];

const OBSTACLE_KINDS: RunnerObstacleKind[] = ["block", "beam", "wall", "gate"];
const MODIFIERS: RunnerModifierKind[] = ["visual-corruption", "lane-surge", "low-gravity", "high-speed"];

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function lanesOpenAt(rows: ObstacleRow[], offset: number): RunnerLane[] {
  const blocked = new Set(rows.filter((row) => row.offset === offset).flatMap((row) => row.blocked));
  return RUNNER_LANES.filter((lane) => !blocked.has(lane));
}

export function validateRunnerSection(section: RunnerSection): boolean {
  const distances = new Set(section.obstacles.map((obstacle) => obstacle.distance));
  for (const distance of distances) {
    const row = section.obstacles.filter((obstacle) => obstacle.distance === distance);
    const blocked = new Set(row.map((obstacle) => obstacle.lane));
    if (blocked.size >= RUNNER_LANES.length) return false;
  }

  const orderedRows = [...distances].sort((a, b) => a - b);
  for (let index = 1; index < orderedRows.length; index += 1) {
    if (orderedRows[index] - orderedRows[index - 1] < 18) return false;
  }

  return section.collectibles.every((collectible) =>
    !section.obstacles.some(
      (obstacle) => obstacle.lane === collectible.lane && Math.abs(obstacle.distance - collectible.distance) < 5,
    ),
  );
}

export function generateRunnerSection(seed: number, sectionIndex: number): RunnerSection {
  const sectionSeed = (seed ^ Math.imul(sectionIndex + 1, 0x9e3779b1)) >>> 0;
  const random = createRandom(sectionSeed);
  const startDistance = sectionIndex * RUNNER_SECTION_LENGTH;
  const tier = Math.min(3, Math.floor(sectionIndex / 3));
  const firstTemplate = Math.max(0, tier - 1);
  const templateCount = Math.min(tier === 0 ? 2 : 3, PATTERNS.length - firstTemplate);
  const templateIndex = firstTemplate + Math.floor(random() * templateCount);
  const rows = PATTERNS[templateIndex];

  const obstacles: RunnerObstacle[] = rows.flatMap((row) =>
    row.blocked.map((lane) => ({
      id: `section-${sectionIndex}-obstacle-${row.offset}-${lane}`,
      lane,
      distance: startDistance + row.offset,
      kind: pick(OBSTACLE_KINDS, random),
    })),
  );

  const modifier = sectionIndex === 0 || sectionIndex % 3 === 1 ? null : pick(MODIFIERS, random);
  const modifierLane: RunnerLane | null = modifier === "lane-surge" ? pick(RUNNER_LANES, random) : null;
  const modifierStartsAt = modifier ? startDistance + 132 : null;
  const modifierEndsAt = modifier ? startDistance + 158 : null;
  const collectibleOffsets = [40, 84, 122, 164];
  const collectibles: RunnerCollectible[] = collectibleOffsets.map((offset, index) => {
    const open = lanesOpenAt(rows, offset).filter((lane) =>
      rows.every((row) => Math.abs(row.offset - offset) >= 5 || !row.blocked.includes(lane)),
    );
    const safeLanes = modifier === "lane-surge" && offset >= 112 && modifierLane !== null
      ? open.filter((lane) => lane !== modifierLane)
      : open;
    const lane = pick(safeLanes.length > 0 ? safeLanes : open, random);
    return {
      id: `section-${sectionIndex}-fragment-${index}`,
      lane,
      distance: startDistance + offset,
      value: 1,
    };
  });

  const section: RunnerSection = {
    index: sectionIndex,
    startDistance,
    endDistance: startDistance + RUNNER_SECTION_LENGTH,
    obstacles,
    collectibles,
    modifier,
    modifierLane,
    modifierStartsAt,
    modifierEndsAt,
  };

  if (!validateRunnerSection(section)) {
    throw new Error(`Generated an unsafe runner section for seed ${seed} at index ${sectionIndex}.`);
  }
  return section;
}

export function hashRunnerSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getDailyRunKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
