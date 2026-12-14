import { usePlayerStore } from "@/store/playerStore";
import { audio } from "@/services/audio";
import { useShiftRuntime } from "../store/shiftRuntime";

export type GravityIndex = 0 | 1 | 2 | 3;

export interface GravityDef {
  index: GravityIndex;
  name: string;
  axis: string;
  vector: readonly [number, number, number];
  up: readonly [number, number, number];
}

/**
 * Four predefined gravity directions in the X/Y plane.
 * 0 = DOWN (-Y), 1 = LEFT (-X), 2 = UP (+Y), 3 = RIGHT (+X).
 */
export const GRAVITY_DEFS: readonly GravityDef[] = [
  { index: 0, name: "DOWN", axis: "-Y", vector: [0, -1, 0], up: [0, 1, 0] },
  { index: 1, name: "LEFT", axis: "-X", vector: [-1, 0, 0], up: [1, 0, 0] },
  { index: 2, name: "UP", axis: "+Y", vector: [0, 1, 0], up: [0, -1, 0] },
  { index: 3, name: "RIGHT", axis: "+X", vector: [1, 0, 0], up: [-1, 0, 0] },
];

export function gravityOf(index: GravityIndex): GravityDef {
  return GRAVITY_DEFS[index];
}

export function nextGravity(index: GravityIndex): GravityIndex {
  return ((index + 1) % GRAVITY_DEFS.length) as GravityIndex;
}

export function requestGravityShift(): void {
  const runtime = useShiftRuntime.getState();
  if (!runtime.alive) return;

  const gravityLocked = runtime.chaosModifiers.some((modifier) => modifier.type === "gravity-lock");
  const cycle = runtime.elapsedMs % 60_000;
  if (gravityLocked && cycle < 30_000) {
    runtime.addShake(0.2);
    audio.sfx("denied");
    return;
  }

  const next = nextGravity(runtime.gravity);
  if (runtime.mirrorMode) {
    runtime.setGravity(((next + 2) % 4) as GravityIndex);
  } else {
    runtime.setGravity(next);
  }
  runtime.addShake(0.55);
  audio.sfx("flip");
  usePlayerStore.getState().recordGravityShift();
}
