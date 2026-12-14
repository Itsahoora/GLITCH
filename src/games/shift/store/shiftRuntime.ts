import { create } from "zustand";
import type { GravityIndex } from "../systems/gravity";
import type { ShiftLevel } from "../levels/types";
import type { ChaosModifier } from "../types/gameModes";

interface ShiftRuntimeState {
  levelId: string;
  levelName: string;
  levelIndex: number;
  elapsedMs: number;
  totalElapsedMs: number;
  deaths: number;
  fragments: number;
  totalFragments: number;
  collected: string[];
  gravity: GravityIndex;
  alive: boolean;
  checkpoint: string;
  shakeTick: number;
  shakePower: number;
  respawnTick: number;
  chaosModifiers: ChaosModifier[];
  mirrorMode: boolean;
  oneLifeMode: boolean;
  reset: (level: ShiftLevel) => void;
  setElapsed: (elapsedMs: number) => void;
  setTotalElapsed: (elapsedMs: number) => void;
  addDeath: () => void;
  collectFragment: (id: string) => void;
  setGravity: (gravity: GravityIndex) => void;
  setAlive: (alive: boolean) => void;
  setCheckpoint: (checkpoint: string) => void;
  addShake: (power: number) => void;
  pulseRespawn: () => void;
  setChaosModifiers: (modifiers: ChaosModifier[]) => void;
  setMirrorMode: (enabled: boolean) => void;
  setOneLifeMode: (enabled: boolean) => void;
  resetRunClock: () => void;
}

const INITIAL = {
  levelId: "",
  levelName: "",
  levelIndex: 0,
  elapsedMs: 0,
  totalElapsedMs: 0,
  deaths: 0,
  fragments: 0,
  totalFragments: 0,
  collected: [] as string[],
  gravity: 0 as GravityIndex,
  alive: true,
  checkpoint: "ENTRY",
  shakeTick: 0,
  shakePower: 0,
  respawnTick: 0,
  chaosModifiers: [] as ChaosModifier[],
  mirrorMode: false,
  oneLifeMode: false,
};

export const useShiftRuntime = create<ShiftRuntimeState>((set) => ({
  ...INITIAL,

  reset: (level) =>
    set((state) => ({
      levelId: level.id,
      levelName: level.name,
      levelIndex: level.index,
      elapsedMs: 0,
      deaths: 0,
      fragments: 0,
      totalFragments: level.fragments.length,
      collected: [],
      gravity: level.spawn.gravity,
      alive: true,
      checkpoint: "ENTRY",
      respawnTick: state.respawnTick + 1,
    })),

  setElapsed: (elapsedMs) => set({ elapsedMs }),
  setTotalElapsed: (totalElapsedMs) => set({ totalElapsedMs }),
  setMirrorMode: (mirrorMode) => set({ mirrorMode }),
  setOneLifeMode: (oneLifeMode) => set({ oneLifeMode }),
  resetRunClock: () => set({ elapsedMs: 0, totalElapsedMs: 0 }),
  addDeath: () => set((state) => ({ deaths: state.deaths + 1 })),
  collectFragment: (id) =>
    set((state) =>
      state.collected.includes(id)
        ? state
        : {
            collected: [...state.collected, id],
            fragments: state.fragments + 1,
          },
    ),
  setGravity: (gravity) => set({ gravity }),
  setAlive: (alive) => set({ alive }),
  setCheckpoint: (checkpoint) => set({ checkpoint }),
  addShake: (power) => set((state) => ({ shakeTick: state.shakeTick + 1, shakePower: power })),
  pulseRespawn: () => set((state) => ({ respawnTick: state.respawnTick + 1 })),
  setChaosModifiers: (chaosModifiers) => set({ chaosModifiers }),
}));

export function resetShiftRuntime(): void {
  useShiftRuntime.setState({ ...INITIAL, collected: [] });
}
