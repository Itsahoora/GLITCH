import { create } from "zustand";
import type { GravityIndex } from "../systems/gravity";
import type { ShiftLevel } from "../levels/types";

interface ShiftRuntimeState {
  levelId: string;
  levelName: string;
  levelIndex: number;
  elapsedMs: number;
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
  reset: (level: ShiftLevel) => void;
  setElapsed: (elapsedMs: number) => void;
  addDeath: () => void;
  collectFragment: (id: string) => void;
  setGravity: (gravity: GravityIndex) => void;
  setAlive: (alive: boolean) => void;
  setCheckpoint: (checkpoint: string) => void;
  addShake: (power: number) => void;
  pulseRespawn: () => void;
}

const INITIAL = {
  levelId: "",
  levelName: "",
  levelIndex: 0,
  elapsedMs: 0,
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
}));

export function resetShiftRuntime(): void {
  useShiftRuntime.setState({ ...INITIAL, collected: [] });
}
