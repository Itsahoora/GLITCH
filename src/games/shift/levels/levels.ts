import type { ShiftLevel, SurfaceDef, Vec3 } from "./types";
import type { Difficulty } from "@/types/gameModes";
import { getDifficultyModifier } from "../types/gameModes";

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
  {
    id: "chamber-05",
    index: 4,
    name: "SUSPENSION",
    codename: "THE NARROW ROAD",
    brief:
      "A fractured corridor hangs between floor and ceiling. The exits are marked by sparse anchors, but the ion rails leave no margin for a straight route.",
    hint: "Stay on the floor slabs, cross the center gap, then shift up and finish on the ceiling.",
    spawn: { position: [-7, -3.02, 5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("suspension-a", [-6, -3.8, 0], [7, 0.8, 3], "floor", "violet"),
      block("suspension-b", [5, -3.8, 0], [8, 0.8, 3], "floor", "cyan"),
      block("suspension-ceiling", [6, 9.8, -4], [7, 0.8, 3], "ceiling", "lime"),
    ],
    hazards: [
      { id: "hz-05-a", position: [-1, -3.55, 2], size: [2.4, 0.8, 5], label: "ION RAIL" },
      { id: "hz-05-b", position: [3, 9.55, 3], size: [4, 0.8, 3], label: "ION RAIL" },
    ],
    fragments: [
      { id: "f-05-a", position: [-8, -2.2, 1] },
      { id: "f-05-b", position: [1, -2.2, -2] },
      { id: "f-05-c", position: [6, 9.2, -4] },
    ],
    checkpoints: [
      { id: "cp-05-center", name: "CENTER ANCHOR", position: [3, -3.02, 0], gravity: 0 },
      { id: "cp-05-ceiling", name: "UPPER ANCHOR", position: [6, 9.02, -4], gravity: 2 },
    ],
    portal: { position: [8.5, 9.25, -4], normal: [0, -1, 0] },
    accent: "cyan",
  },
  {
    id: "chamber-06",
    index: 5,
    name: "SIDESTEP",
    codename: "SQUARE CURRENT",
    brief:
      "Four walls, four possible orientations, and a pit that closes every direct route. Anchor one side at a time.",
    hint: "Use LEFT and RIGHT gravity to cross the side walls around the central hazards.",
    spawn: { position: [-7, -3.02, 4], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("sidestep-center", [0, 3, 0], [3.5, 14, 3.5], "wall", "violet"),
      block("sidestep-west", [-7, 2.5, -5], [6, 0.8, 3], "ledge", "cyan"),
      block("sidestep-east", [7, 5.5, 4], [6, 0.8, 3], "ledge", "lime"),
    ],
    hazards: [
      { id: "hz-06-pit", position: [0, -5.2, 0], size: [22, 1.2, 16], label: "NULL PIT" },
      { id: "hz-06-west", position: [-10.55, 5.5, 1], size: [0.8, 3.5, 3], label: "ION FIELD" },
      { id: "hz-06-east", position: [10.55, 1, -3], size: [0.8, 3.5, 3], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-06-a", position: [-7, -2.2, 4] },
      { id: "f-06-b", position: [-10.1, 3, -5] },
      { id: "f-06-c", position: [7, 6.2, 4] },
      { id: "f-06-d", position: [10.1, 1, -3] },
    ],
    checkpoints: [
      { id: "cp-06-west", name: "WEST ANCHOR", position: [-10, 2.5, 4], gravity: 1 },
      { id: "cp-06-east", name: "EAST ANCHOR", position: [10, 5.5, 4], gravity: 3 },
    ],
    portal: { position: [10.25, 5.5, -5], normal: [-1, 0, 0] },
    accent: "lime",
  },
  {
    id: "chamber-07",
    index: 6,
    name: "PULSE",
    codename: "TIMED CURRENT",
    brief:
      "The chamber's fields cycle through visible safe intervals. In Chaos mode, these intervals become a run-wide rule.",
    hint: "Watch the hazard pulse. Cross during the dark interval and keep your momentum steady.",
    spawn: { position: [-7, -3.02, 5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("pulse-a", [-5, -3.8, 0], [6, 0.8, 5], "floor", "violet"),
      block("pulse-b", [5, -3.8, 0], [6, 0.8, 5], "floor", "lime"),
    ],
    hazards: [
      { id: "hz-07-a", position: [0, -2.8, -2], size: [4, 2.2, 3], label: "PULSE FIELD" },
      { id: "hz-07-b", position: [0, 5, 4], size: [4, 2, 3], label: "PULSE FIELD" },
    ],
    fragments: [
      { id: "f-07-a", position: [-7, -2.2, 2] },
      { id: "f-07-b", position: [0, 6.2, 4] },
      { id: "f-07-c", position: [7, -2.2, -2] },
    ],
    checkpoints: [
      { id: "cp-07-center", name: "MID ANCHOR", position: [0, 9.02, 4], gravity: 2 },
      { id: "cp-07-east", name: "EAST ANCHOR", position: [7, -3.02, 1], gravity: 0 },
    ],
    portal: { position: [8.5, -3.15, -5], normal: [-1, 0, 0] },
    accent: "cyan",
  },
  {
    id: "chamber-08",
    index: 7,
    name: "OVERPASS",
    codename: "INVERTED CORRIDOR",
    brief:
      "The upper corridor carries the route, but a center plate forces one reversal and side fields punish drift.",
    hint: "Reach the ceiling, cross over the center plate, then descend near the far wall.",
    spawn: { position: [-8, -3.02, 4], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("overpass-left", [-7, 9.8, 0], [7, 0.8, 14], "ceiling", "cyan"),
      block("overpass-right", [7, 9.8, 0], [7, 0.8, 14], "ceiling", "lime"),
      block("overpass-plate", [0, 3, 0], [3, 8, 3], "wall", "violet"),
    ],
    hazards: [
      { id: "hz-08-floor", position: [-4, -3.6, 4], size: [3, 0.8, 3], label: "ION FIELD" },
      { id: "hz-08-ceiling", position: [0, 9.55, 0], size: [3, 0.8, 4], label: "ION FIELD" },
      { id: "hz-08-east", position: [10.55, 3, -4], size: [0.8, 4, 3], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-08-a", position: [-8, -2.2, 3] },
      { id: "f-08-b", position: [-7, 9.2, 0] },
      { id: "f-08-c", position: [7, 9.2, 4] },
      { id: "f-08-d", position: [9, 2.2, -4] },
    ],
    checkpoints: [
      { id: "cp-08-upper", name: "UPPER ANCHOR", position: [-7, 9.02, 2], gravity: 2 },
      { id: "cp-08-east", name: "EAST ANCHOR", position: [8, 2.5, -4], gravity: 3 },
    ],
    portal: { position: [9.5, 2.5, -5], normal: [-1, 0, 0] },
    accent: "violet",
  },
  {
    id: "chamber-09",
    index: 8,
    name: "LATTICE",
    codename: "DIVISION GRID",
    brief:
      "A lattice splits the chamber into alternating safe lanes. Gravity changes are local decisions, not decorative movement.",
    hint: "Use the west and east ledges to bypass the center grid, then finish on the ceiling.",
    spawn: { position: [-8, -3.02, 5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("lattice-a", [-6, 2, -3], [7, 0.8, 3], "ledge", "cyan"),
      block("lattice-b", [6, 5, 2], [7, 0.8, 3], "ledge", "lime"),
      block("lattice-center", [0, 3, 0], [2.5, 14, 2.5], "wall", "violet"),
    ],
    hazards: [
      { id: "hz-09-a", position: [-3, 2.5, 4], size: [3, 5, 2], label: "GRID FIELD" },
      { id: "hz-09-b", position: [3, 7, -4], size: [3, 5, 2], label: "GRID FIELD" },
    ],
    fragments: [
      { id: "f-09-a", position: [-8, -2.2, 4] },
      { id: "f-09-b", position: [-6, 3.2, -3] },
      { id: "f-09-c", position: [6, 6.2, 2] },
      { id: "f-09-d", position: [0, 9.2, -5] },
    ],
    checkpoints: [
      { id: "cp-09-west", name: "WEST ANCHOR", position: [-6, 2.5, -3], gravity: 1 },
      { id: "cp-09-east", name: "EAST ANCHOR", position: [6, 6.2, 2], gravity: 3 },
      { id: "cp-09-ceiling", name: "UPPER ANCHOR", position: [0, 9.02, -5], gravity: 2 },
    ],
    portal: { position: [0, 9.25, -6], normal: [0, -1, 0] },
    accent: "lime",
  },
  {
    id: "chamber-10",
    index: 9,
    name: "PARADOX",
    codename: "CROSSED AXES",
    brief:
      "The chamber's central shaft rotates every gravity problem into the next. Choose one wall route, then commit.",
    hint: "Move down, left, up, and right in sequence. Each checkpoint is placed to preserve a safe recovery.",
    spawn: { position: [7, -3.02, 5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("paradox-core", [0, 3, 0], [4, 4, 14], "wall", "violet"),
      block("paradox-west", [-7, 9.8, 0], [7, 0.8, 5], "ceiling", "cyan"),
      block("paradox-east", [7, -3.8, 0], [7, 0.8, 5], "floor", "lime"),
    ],
    hazards: [
      { id: "hz-10-core-low", position: [-2.5, -2.5, 2], size: [3, 3, 4], label: "ION CORE" },
      { id: "hz-10-core-high", position: [2.5, 7.5, -2], size: [3, 3, 4], label: "ION CORE" },
      { id: "hz-10-west", position: [-10.55, 5, -4], size: [0.8, 4, 3], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-10-a", position: [7, -2.2, 4] },
      { id: "f-10-b", position: [-10.1, 2, 1] },
      { id: "f-10-c", position: [-7, 9.2, 0] },
      { id: "f-10-d", position: [0, 9.2, -5] },
    ],
    checkpoints: [
      { id: "cp-10-west", name: "WEST ANCHOR", position: [-10, 2, 2], gravity: 1 },
      { id: "cp-10-ceiling", name: "UPPER ANCHOR", position: [-7, 9.02, 0], gravity: 2 },
    ],
    portal: { position: [-7, 9.25, -5], normal: [0, -1, 0] },
    accent: "cyan",
  },
  {
    id: "chamber-11",
    index: 10,
    name: "CONVERGENCE",
    codename: "THE COMBINED TEST",
    brief:
      "Every earlier mechanic appears here in a tighter arrangement. Read the room, isolate one problem, then cross.",
    hint: "Recover the west anchor, ride the ceiling to the east field, and descend through the protected lane.",
    spawn: { position: [-8, -3.02, 5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("convergence-west", [-7, -3.8, 0], [7, 0.8, 12], "floor", "cyan"),
      block("convergence-center", [0, 3, 0], [3.5, 14, 3.5], "wall", "violet"),
      block("convergence-ceiling", [7, 9.8, -3], [7, 0.8, 8], "ceiling", "lime"),
    ],
    hazards: [
      { id: "hz-11-floor", position: [4, -3.6, 4], size: [4, 0.8, 4], label: "ION FIELD" },
      { id: "hz-11-west", position: [-10.55, 4, 0], size: [0.8, 5, 3], label: "ION FIELD" },
      { id: "hz-11-ceiling", position: [3, 9.55, -4], size: [4, 0.8, 3], label: "ION FIELD" },
      { id: "hz-11-east", position: [10.55, 1, 4], size: [0.8, 4, 3], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-11-a", position: [-8, -2.2, 4] },
      { id: "f-11-b", position: [-10.1, 4, -2] },
      { id: "f-11-c", position: [7, 9.2, -3] },
      { id: "f-11-d", position: [10.1, 4, 1] },
      { id: "f-11-e", position: [0, 9.2, -6] },
    ],
    checkpoints: [
      { id: "cp-11-west", name: "WEST ANCHOR", position: [-10, 2.5, 4], gravity: 1 },
      { id: "cp-11-ceiling", name: "UPPER ANCHOR", position: [7, 9.02, -3], gravity: 2 },
      { id: "cp-11-east", name: "EAST ANCHOR", position: [10, 1, 4], gravity: 3 },
    ],
    portal: { position: [0, 9.25, -6], normal: [0, -1, 0] },
    accent: "lime",
  },
  {
    id: "chamber-12",
    index: 11,
    name: "SINGULARITY",
    codename: "FINAL PROOF",
    brief:
      "The final chamber compresses all four axes around a central void. No route is obvious; every route remains fair.",
    hint: "Anchor west, climb the left wall, cross the ceiling, and use the east face as the final approach.",
    spawn: { position: [8, -3.02, -5], gravity: 0 },
    bounds,
    surfaces: [
      ...shell(),
      block("singularity-core", [0, 3, 0], [4, 12, 4], "wall", "violet"),
      block("singularity-west", [-7, 9.8, 0], [6, 0.8, 10], "ceiling", "cyan"),
      block("singularity-east", [7, -3.8, 0], [6, 0.8, 10], "floor", "lime"),
    ],
    hazards: [
      { id: "hz-12-pit", position: [0, -5.2, 0], size: [5, 1.2, 16], label: "NULL PIT" },
      { id: "hz-12-ceiling", position: [-5, 9.55, 0], size: [4, 0.8, 4], label: "ION FIELD" },
      { id: "hz-12-west", position: [-10.55, 5, 4], size: [0.8, 5, 3], label: "ION FIELD" },
      { id: "hz-12-east", position: [10.55, 1, -4], size: [0.8, 5, 3], label: "ION FIELD" },
    ],
    fragments: [
      { id: "f-12-a", position: [8, -2.2, -5] },
      { id: "f-12-b", position: [-10.1, 1, 4] },
      { id: "f-12-c", position: [-7, 9.2, 2] },
      { id: "f-12-d", position: [0, 9.2, -6] },
      { id: "f-12-e", position: [10.1, 4, -4] },
      { id: "f-12-f", position: [7, -2.2, 5] },
    ],
    checkpoints: [
      { id: "cp-12-west", name: "WEST ANCHOR", position: [-10, 2, 4], gravity: 1 },
      { id: "cp-12-ceiling", name: "UPPER ANCHOR", position: [-7, 9.02, 2], gravity: 2 },
      { id: "cp-12-east", name: "EAST ANCHOR", position: [10, 1, -4], gravity: 3 },
    ],
    portal: { position: [0, 9.25, -6], normal: [0, -1, 0] },
    accent: "violet",
  },
];

export const SHIFT_CHAMBER_COUNT = SHIFT_LEVELS.length;

export function getShiftLevel(index: number): ShiftLevel {
  return SHIFT_LEVELS[Math.min(SHIFT_LEVELS.length - 1, Math.max(0, index))];
}

export function applyShiftLevelDifficulty(level: ShiftLevel, difficulty: Difficulty): ShiftLevel {
  const modifier = getDifficultyModifier(difficulty);

  const surfaces = level.surfaces.map((surface) => ({
    ...surface,
    size: [
      surface.size[0] * modifier.platformScale,
      surface.size[1],
      surface.size[2] * modifier.platformScale,
    ] as Vec3,
  }));

  const hazards = level.hazards.map((hazard) => ({
    ...hazard,
    size: [
      hazard.size[0] * modifier.hazardScale,
      hazard.size[1] * modifier.hazardScale,
      hazard.size[2] * modifier.hazardScale,
    ] as Vec3,
  }));

  let checkpoints = level.checkpoints.map((checkpoint) => ({ ...checkpoint }));
  if (modifier.extraCheckpoints < 0) {
    const removeCount = Math.abs(modifier.extraCheckpoints);
    checkpoints =
      removeCount >= checkpoints.length
        ? []
        : checkpoints.slice(0, Math.max(1, checkpoints.length - removeCount));
  }

  return { ...level, surfaces, hazards, checkpoints };
}
