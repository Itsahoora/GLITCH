import type { ShiftLevel, SurfaceDef, Vec3 } from "./types";

/**
 * SHIFT chambers are built from axis-aligned boxes inside one shared shell.
 * The camera side (+Z) is an invisible collider so the view stays unobstructed
 * while the player cannot leave the chamber.
 *
 * Standing player capsule center is 0.98 above a surface along "up":
 *   floor top -4   -> center y -3.02
 *   ceiling 10     -> center y  9.02
 *   left wall -11  -> center x -10.02
 *   right wall 11  -> center x  10.02
 */

const ROOM_CENTER: Vec3 = [0, 3, 0];
const ROOM_SIZE: Vec3 = [22, 14, 16];

type ShellOptions = {
  floor?: boolean;
  ceiling?: boolean;
  left?: boolean;
  right?: boolean;
  back?: boolean;
  front?: boolean;
};

function shell(options: ShellOptions = {}): SurfaceDef[] {
  const { floor = true, ceiling = true, left = true, right = true, back = true, front = true } = options;

  const surfaces: SurfaceDef[] = [];

  if (floor) {
    surfaces.push({
      id: "shell-floor",
      kind: "floor",
      position: [0, -4.4, 0],
      size: [22, 0.8, 16],
      accent: "violet",
    });
  }

  if (ceiling) {
    surfaces.push({
      id: "shell-ceiling",
      kind: "ceiling",
      position: [0, 10.4, 0],
      size: [22, 0.8, 16],
      accent: "violet",
    });
  }

  if (left) {
    surfaces.push({
      id: "shell-left",
      kind: "wall",
      position: [-11.4, 3, 0],
      size: [0.8, 14, 16],
      accent: "cyan",
    });
  }

  if (right) {
    surfaces.push({
      id: "shell-right",
      kind: "wall",
      position: [11.4, 3, 0],
      size: [0.8, 14, 16],
      accent: "cyan",
    });
  }

  if (back) {
    surfaces.push({
      id: "shell-back",
      kind: "wall",
      position: [0, 3, -8.4],
      size: [22, 14, 0.8],
      accent: "violet",
    });
  }

  if (front) {
    surfaces.push({
      id: "shell-front",
      kind: "wall",
      position: [0, 3, 8.4],
      size: [22, 14, 0.8],
      invisible: true,
    });
  }

  return surfaces;
}

function block(
  id: string,
  position: Vec3,
  size: Vec3,
  kind: SurfaceDef["kind"] = "ledge",
  accent: SurfaceDef["accent"] = "cyan",
): SurfaceDef {
  return { id, position, size, kind, accent };
}

const bounds = { center: ROOM_CENTER, size: ROOM_SIZE };

export const SHIFT_LEVELS: ShiftLevel[] = [
  {
    id: "chamber-01",
    index: 0,
    name: "ORIGIN",
    codename: "FIRST INVERSION",
    brief:
      "The first chamber is a calibration room. The floor is real, the walls are real, and the exit is on the ceiling. Gravity is the only thing that is negotiable.",
    hint: "Q cycles gravity: DOWN → LEFT → UP → RIGHT. Press it twice to fall upward, then walk to the ceiling portal.",
    spawn: { position: [-7, -3.02, 3], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("step-a", [-7, -3.75, -2], [3.5, 0.7, 3], "ledge", "violet"),
      block("step-b", [-7, -3.2, -5.5], [3, 0.7, 2.6], "ledge", "lime"),
    ],
    hazards: [{ id: "hz-01-a", position: [8, -3.6, -5], size: [3, 0.8, 3], label: "ION FIELD" }],
    fragments: [
      { id: "f-01-a", position: [-7, -2.3, 0] },
      { id: "f-01-b", position: [-10.1, 0.5, 2] },
      { id: "f-01-c", position: [2, 9.2, -2] },
    ],
    checkpoints: [{ id: "cp-01-ceiling", name: "CEILING ANCHOR", position: [0, 9.02, 3], gravity: 2 }],
    portal: { position: [5, 9.25, 0], normal: [0, -1, 0] },
    accent: "violet",
  },
  {
    id: "chamber-02",
    index: 1,
    name: "CROSSWIND",
    codename: "BROKEN GROUND",
    brief:
      "The floor here was deemed unstable and removed. Two slabs remain, a red pit waits between them, and the exit is anchored to the far wall. Chain your inversions.",
    hint: "Shift onto the left wall, then the ceiling, then the right wall. The pit and the red plate will reset you.",
    spawn: { position: [-7, -3.02, 4], gravity: 0 },
    bounds,
    surfaces: [
      ...shell({ floor: false }),
      block("slab-left", [-7, -4.4, 0], [8, 0.8, 16], "floor", "violet"),
      block("slab-right", [7, -4.4, 0], [8, 0.8, 16], "floor", "violet"),
    ],
    hazards: [
      { id: "hz-02-pit", position: [0, -5.4, 0], size: [6, 1.6, 16], label: "NULL PIT" },
      { id: "hz-02-plate", position: [7, -3.3, -5], size: [4, 0.6, 2], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-02-a", position: [-7, -2.2, 0] },
      { id: "f-02-b", position: [-10.1, -1, -3] },
      { id: "f-02-c", position: [0, 9.2, 0] },
      { id: "f-02-d", position: [10.1, 7, 4] },
    ],
    checkpoints: [
      { id: "cp-02-left", name: "WEST ANCHOR", position: [-10, -3, 4], gravity: 1 },
      { id: "cp-02-ceiling", name: "CEILING ANCHOR", position: [0, 9.02, -4], gravity: 2 },
      { id: "cp-02-right", name: "EAST ANCHOR", position: [10, 8.5, 2], gravity: 3 },
    ],
    portal: { position: [10.25, 4, 2], normal: [-1, 0, 0] },
    accent: "cyan",
  },
  {
    id: "chamber-03",
    index: 2,
    name: "VERTIGO",
    codename: "THE CLIMB",
    brief:
      "A vertical maintenance shaft. The exit sits high on the west wall, but ion fields cut the direct climb. Find the safe corridor and walk the wall.",
    hint: "One shift puts you on the left wall. Sidestep away from the red field with A, then climb with W. A second field guards the upper shaft.",
    spawn: { position: [7, -3.02, 2], gravity: 0 },
    bounds,
    surfaces: [...shell()],
    hazards: [
      { id: "hz-03-low", position: [-10.55, 1.5, 2.2], size: [0.8, 4, 2.2], label: "ION FIELD" },
      { id: "hz-03-high", position: [-10.55, 6.5, 8.5], size: [0.8, 3, 2.2], label: "ION FIELD" },
      { id: "hz-03-floor", position: [-2, -3.6, 6], size: [3, 0.8, 2], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-03-a", position: [7, -2.2, 6] },
      { id: "f-03-b", position: [-10.1, 0.5, 4.6] },
      { id: "f-03-c", position: [0, 9.2, 0] },
      { id: "f-03-d", position: [-10.1, 9, 0] },
    ],
    checkpoints: [
      { id: "cp-03-left", name: "WEST ANCHOR", position: [-10, -3, 2], gravity: 1 },
      { id: "cp-03-corridor", name: "MID SHAFT", position: [-10, 6, 4.5], gravity: 1 },
      { id: "cp-03-ceiling", name: "CEILING ANCHOR", position: [0, 9.02, 0], gravity: 2 },
    ],
    portal: { position: [-10.2, 7.5, 5], normal: [1, 0, 0] },
    accent: "lime",
  },
  {
    id: "chamber-04",
    index: 3,
    name: "EVENT HORIZON",
    codename: "FINAL INVERSION",
    brief:
      "The last chamber stacks every variable. A central mass splits the room, ion fields guard the ceiling, and the exit waits beyond them. Nothing here wants you upright.",
    hint: "Fall to the ceiling, then route around the central mass and the ceiling hazard field to the far portal.",
    spawn: { position: [8, -3.02, -5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("central-mass", [0, 3, 0], [4, 14, 4], "wall", "violet"),
    ],
    hazards: [
      { id: "hz-04-ceiling", position: [0, 9.6, 0], size: [6, 0.8, 6], label: "ION FIELD" },
      { id: "hz-04-floor", position: [8, -3.6, 2], size: [4, 0.8, 3], label: "ION FIELD" },
      { id: "hz-04-west", position: [-10.55, 4, -2], size: [0.8, 5, 3], label: "ION FIELD" },
      { id: "hz-04-east", position: [10.55, 0, 4], size: [0.8, 4, 3], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-04-a", position: [8, -2.2, -2] },
      { id: "f-04-b", position: [0, -2.2, -6] },
      { id: "f-04-c", position: [0, 9.2, -6] },
      { id: "f-04-d", position: [-6, 9.2, 2] },
      { id: "f-04-e", position: [10.1, 5, 0] },
      { id: "f-04-f", position: [-10.1, 8, 0] },
    ],
    checkpoints: [
      { id: "cp-04-ceiling", name: "CEILING ANCHOR", position: [7, 9.02, -4], gravity: 2 },
      { id: "cp-04-west", name: "WEST ANCHOR", position: [-10, 2, 4], gravity: 1 },
      { id: "cp-04-east", name: "EAST ANCHOR", position: [10, 2, -4], gravity: 3 },
    ],
    portal: { position: [-6, 9.25, 5], normal: [0, -1, 0] },
    accent: "violet",
  },
];

export const SHIFT_CHAMBER_COUNT = SHIFT_LEVELS.length;

export function getShiftLevel(index: number): ShiftLevel {
  return SHIFT_LEVELS[Math.min(SHIFT_LEVELS.length - 1, Math.max(0, index))];
}
