export type RewindMode = "campaign" | "time-trial" | "echo-challenge";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlayerPose {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MovingPath {
  axis: "x" | "y";
  distance: number;
  periodTicks: number;
  offsetTicks?: number;
}

export interface PlatformDef extends Rect {
  id: string;
  path?: MovingPath;
}

export interface PressureSwitchDef extends Rect {
  id: string;
}

export interface DoorDef extends Rect {
  id: string;
  requiresSwitches: string[];
  timed?: {
    periodTicks: number;
    openTicks: number;
    offsetTicks?: number;
  };
}

export interface FragmentDef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface CheckpointDef extends Rect {
  id: string;
  spawnX: number;
  spawnY: number;
}

export interface RewindLevel {
  id: string;
  name: string;
  briefing: string;
  spawn: { x: number; y: number };
  platforms: PlatformDef[];
  switches: PressureSwitchDef[];
  doors: DoorDef[];
  fragments: FragmentDef[];
  hazards: Rect[];
  checkpoints: CheckpointDef[];
  exit: Rect;
}

export interface RewindInput {
  left?: boolean;
  right?: boolean;
  jump?: boolean;
  rewind?: boolean;
  createEcho?: boolean;
}

export interface RewindPlayerState extends PlayerPose {
  vx: number;
  vy: number;
  grounded: boolean;
  groundedPlatformId: string | null;
}

export interface RewindState {
  tick: number;
  player: RewindPlayerState;
  checkpoint: { x: number; y: number };
  collectedFragments: string[];
  latchedDoors: string[];
  echoPathId: number | null;
  echoIndex: number;
  echoesUsed: number;
  deaths: number;
  complete: boolean;
}
