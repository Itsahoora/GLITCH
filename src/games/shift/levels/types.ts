import type { GravityIndex } from "../systems/gravity";

export type Vec3 = [number, number, number];

export type SurfaceKind = "floor" | "wall" | "ceiling" | "ledge";

export interface SurfaceDef {
  id: string;
  position: Vec3;
  size: Vec3;
  kind: SurfaceKind;
  accent?: "violet" | "cyan" | "lime";
  /** Collider exists but the mesh is not rendered (used for camera-side safety walls). */
  invisible?: boolean;
}

export interface HazardDef {
  id: string;
  position: Vec3;
  size: Vec3;
  label?: string;
}

export interface CheckpointDef {
  id: string;
  name: string;
  /** Player capsule center when standing at the checkpoint. */
  position: Vec3;
  gravity: GravityIndex;
}

export interface FragmentDef {
  id: string;
  position: Vec3;
}

export interface PortalDef {
  position: Vec3;
  /** Direction the portal faces, pointing into the chamber. */
  normal: Vec3;
}

export interface LevelBounds {
  center: Vec3;
  size: Vec3;
}

export interface ShiftLevel {
  id: string;
  index: number;
  name: string;
  codename: string;
  brief: string;
  hint: string;
  spawn: {
    position: Vec3;
    gravity: GravityIndex;
  };
  bounds: LevelBounds;
  surfaces: SurfaceDef[];
  hazards: HazardDef[];
  fragments: FragmentDef[];
  checkpoints: CheckpointDef[];
  portal: PortalDef;
  accent: string;
}
