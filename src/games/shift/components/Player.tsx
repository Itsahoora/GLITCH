import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useBeforePhysicsStep, useRapier, type RapierRigidBody } from "@react-three/rapier";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import { Quaternion, Vector3, type Group } from "three";
import type { ShiftLevel } from "../levels/types";
import type { ShiftChamberResult } from "@/types/player";
import { audio } from "@/services/audio";
import { usePlayerStore } from "@/store/playerStore";
import { GRAVITY_DEFS } from "../systems/gravity";
import { consumeJump, inputState, resetInput } from "../systems/input";
import { writeTelemetry } from "../systems/telemetry";
import { useShiftRuntime } from "../store/shiftRuntime";
import type { Difficulty, GameMode, ModeRunConfig } from "../types/gameModes";

const PLAYER_RADIUS = 0.42;
const CAPSULE_HALF_HEIGHT = 0.55;
/** Distance from capsule center to the soles. */
export const PLAYER_STAND_OFFSET = CAPSULE_HALF_HEIGHT + PLAYER_RADIUS;
const GROUND_RAY = PLAYER_STAND_OFFSET + 0.18;
const GRAVITY_ACCEL = 32;
const MOVE_SPEED = 6.6;
const JUMP_SPEED = 10.2;
const TERMINAL_SPEED = 26;
const PORTAL_RADIUS = 2.2;
const FRAGMENT_RADIUS = 1.25;
const CHECKPOINT_RADIUS = 2.2;

const ZERO = { x: 0, y: 0, z: 0 };
const UP_AXIS = new Vector3(0, 1, 0);

type PlayerDebug = {
  frames: number;
  steps: number;
  hasBody: boolean;
  groundHit: boolean;
  error: string | null;
  pos: { x: number; y: number; z: number } | null;
  vel: { x: number; y: number; z: number } | null;
};

const debug: PlayerDebug | null = import.meta.env.DEV
  ? ((window as unknown as Record<string, unknown>).__shiftPlayerDebug = {
      frames: 0,
      steps: 0,
      hasBody: false,
      groundHit: false,
      error: null,
      pos: null,
      vel: null,
    } as PlayerDebug)
  : null;

interface PlayerProps {
  level: ShiftLevel;
  /** Increments whenever the chamber is restarted, so the run clock resets. */
  runId: number;
  chamberCount: number;
  paused: boolean;
  mode: GameMode;
  difficulty: Difficulty;
  runConfig: ModeRunConfig | null;
  onComplete: (result: ShiftChamberResult) => void;
  onFailure: (result: ShiftChamberResult) => void;
}

function overlapsHazard(
  position: { x: number; y: number; z: number },
  hazard: { position: [number, number, number]; size: [number, number, number] },
  scale = 1,
): boolean {
  // The Rapier capsule is always upright, so its half-extents never rotate.
  return (
    Math.abs(position.x - hazard.position[0]) < hazard.size[0] * scale / 2 + PLAYER_RADIUS &&
    Math.abs(position.y - hazard.position[1]) < hazard.size[1] * scale / 2 + PLAYER_STAND_OFFSET &&
    Math.abs(position.z - hazard.position[2]) < hazard.size[2] * scale / 2 + PLAYER_RADIUS
  );
}

function distanceSquared(position: { x: number; y: number; z: number }, target: [number, number, number]): number {
  const dx = position.x - target[0];
  const dy = position.y - target[1];
  const dz = position.z - target[2];
  return dx * dx + dy * dy + dz * dz;
}

export function Player({ level, runId, chamberCount, paused, mode, difficulty, runConfig, onComplete, onFailure }: PlayerProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<Group>(null);
  const { world, rapier } = useRapier();
  const respawnTick = useShiftRuntime((state) => state.respawnTick);

  const elapsedRef = useRef(0);
  const pushedElapsedRef = useRef(0);
  const lastRespawnRef = useRef(respawnTick);
  const deadUntilRef = useRef(0);
  const completedRef = useRef(false);
  const pausedRef = useRef(paused);
  const targetRotation = useRef(new Quaternion());
  const upVector = useRef(new Vector3());
  const lastGroundedRef = useRef(false);

  pausedRef.current = paused;

  useEffect(() => {
    const position = level.spawn.position;
    const runtime = useShiftRuntime.getState();
    runtime.setGravity(level.spawn.gravity);
    runtime.setAlive(true);
    bodyRef.current?.setTranslation({ x: position[0], y: position[1], z: position[2] }, true);
    bodyRef.current?.setLinvel(ZERO, true);
    bodyRef.current?.setAngvel(ZERO, true);
    writeTelemetry({ x: position[0], y: position[1], z: position[2] }, 0, false);
    elapsedRef.current = 0;
    pushedElapsedRef.current = 0;
    completedRef.current = false;
    deadUntilRef.current = 0;
    lastGroundedRef.current = false;
    lastRespawnRef.current = runtime.respawnTick;
    resetInput();
  }, [level.id, level.spawn.position, runId]);

  useEffect(() => {
    if (respawnTick === lastRespawnRef.current) return;
    lastRespawnRef.current = respawnTick;

    const body = bodyRef.current;
    if (!body) return;

    const runtime = useShiftRuntime.getState();
    const checkpoint = level.checkpoints.find((entry) => entry.id === runtime.checkpoint);
    const position = checkpoint?.position ?? level.spawn.position;
    const gravity = checkpoint?.gravity ?? level.spawn.gravity;

    runtime.setGravity(gravity);
    body.setTranslation({ x: position[0], y: position[1], z: position[2] }, true);
    body.setLinvel(ZERO, true);
    body.setAngvel(ZERO, true);
    writeTelemetry({ x: position[0], y: position[1], z: position[2] }, 0, false);
    resetInput();
    deadUntilRef.current = performance.now() + 480;
    lastGroundedRef.current = false;
    runtime.setAlive(true);
  }, [respawnTick, level]);

  useBeforePhysicsStep(() => {
    const body = bodyRef.current;
    if (debug) {
      debug.steps += 1;
      debug.hasBody = Boolean(body);
    }
    if (!body || completedRef.current) return;

    const runtime = useShiftRuntime.getState();
    const gravity = GRAVITY_DEFS[runtime.gravity].vector;
    const upX = -gravity[0];
    const upY = -gravity[1];
    const upZ = -gravity[2];
    const delta = world.timestep;

    const position = body.translation();

    const ray = new rapier.Ray(
      { x: position.x, y: position.y, z: position.z },
      { x: gravity[0], y: gravity[1], z: gravity[2] },
    );
    const groundHit = world.castRay(ray, GROUND_RAY, true, undefined, undefined, undefined, body);
    const grounded = groundHit !== null;
    const velocity = body.linvel();
    const modifiers = runConfig?.chaosModifiers ?? [];
    const elapsedMs = runtime.elapsedMs;
    const reverseControls = modifiers.some((modifier) => modifier.type === "reverse-controls");
    const speedBoost = modifiers.some((modifier) => modifier.type === "speed-boost");
    const heavyGravity = modifiers.some((modifier) => modifier.type === "heavy-gravity");
    if (debug) {
      debug.groundHit = grounded;
      debug.pos = { x: position.x, y: position.y, z: position.z };
      debug.vel = { x: velocity.x, y: velocity.y, z: velocity.z };
    }

    const alongUp = velocity.x * upX + velocity.y * upY + velocity.z * upZ;

    let planeX = velocity.x - upX * alongUp;
    let planeY = velocity.y - upY * alongUp;
    let planeZ = velocity.z - upZ * alongUp;

    // Fixed camera looks down -Z. On the floor/ceiling, W walks into the scene
    // and D walks screen-right. On the side walls, W climbs the wall and D
    // walks deeper into the scene.
    const wallGravity = Math.abs(upY) < 0.5;

    let forwardInput = (inputState.forward ? 1 : 0) - (inputState.back ? 1 : 0);
    let rightInput = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
    if (mode === "mirror") {
      forwardInput *= -1;
      rightInput *= -1;
    }
    if (reverseControls && Math.floor(elapsedMs / 20_000) % 2 === 1) {
      forwardInput *= -1;
      rightInput *= -1;
    }

    let wishX = wallGravity ? 0 : rightInput;
    let wishY = wallGravity ? forwardInput : 0;
    let wishZ = wallGravity ? -rightInput : -forwardInput;

    const moveSpeed = MOVE_SPEED * (speedBoost ? 1.4 : 1);
    const wishLength = Math.hypot(wishX, wishY, wishZ);
    if (wishLength > 0.0001) {
      wishX = (wishX / wishLength) * moveSpeed;
      wishY = (wishY / wishLength) * moveSpeed;
      wishZ = (wishZ / wishLength) * moveSpeed;
    } else {
      wishX = 0;
      wishY = 0;
      wishZ = 0;
    }

    const response = grounded ? 18 : 5.5;
    const blend = 1 - Math.exp(-response * delta);
    planeX += (wishX - planeX) * blend;
    planeY += (wishY - planeY) * blend;
    planeZ += (wishZ - planeZ) * blend;

    let alongUpAfter = alongUp - (heavyGravity ? GRAVITY_ACCEL * 2 : GRAVITY_ACCEL) * delta;
    if (alongUpAfter < -TERMINAL_SPEED) alongUpAfter = -TERMINAL_SPEED;

    const wantsJump = consumeJump();
    if (wantsJump && grounded) {
      alongUpAfter = JUMP_SPEED;
      audio.sfx("jump");
    }

    body.setLinvel(
      {
        x: planeX + upX * alongUpAfter,
        y: planeY + upY * alongUpAfter,
        z: planeZ + upZ * alongUpAfter,
      },
      true,
    );

    if (grounded && !lastGroundedRef.current && alongUp < -7) {
      audio.sfx("land");
    }
    lastGroundedRef.current = grounded;

    writeTelemetry(position, Math.hypot(velocity.x, velocity.y, velocity.z), grounded);
  });

  useFrame((_, rawDelta) => {
    if (debug) debug.frames += 1;
    const body = bodyRef.current;
    if (!body) return;

    const delta = Math.min(rawDelta, 0.1);
    const runtime = useShiftRuntime.getState();

    if (!pausedRef.current && !completedRef.current) {
      elapsedRef.current += delta * 1000;
      if (elapsedRef.current - pushedElapsedRef.current >= 80) {
        pushedElapsedRef.current = elapsedRef.current;
        runtime.setElapsed(Math.round(elapsedRef.current));
        runtime.setTotalElapsed(runtime.totalElapsedMs + Math.min(delta * 1000, 80));
      }
    }

    const position = body.translation();

    // Face the "head" along the current up direction.
    const gravity = GRAVITY_DEFS[runtime.gravity].vector;
    upVector.current.set(-gravity[0], -gravity[1], -gravity[2]);
    targetRotation.current.setFromUnitVectors(UP_AXIS, upVector.current);
    if (visualRef.current) {
      visualRef.current.quaternion.slerp(targetRotation.current, 1 - Math.exp(-12 * delta));
      visualRef.current.position.y = Math.sin(performance.now() * 0.004) * 0.03;
    }

    if (pausedRef.current || completedRef.current) return;
    if (performance.now() < deadUntilRef.current) return;

    const bounds = level.bounds;
    const outside =
      Math.abs(position.x - bounds.center[0]) > bounds.size[0] / 2 + 4 ||
      Math.abs(position.y - bounds.center[1]) > bounds.size[1] / 2 + 4 ||
      Math.abs(position.z - bounds.center[2]) > bounds.size[2] / 2 + 4;

    const timedHazards = runConfig?.chaosModifiers?.some((modifier) => modifier.type === "timed-hazards");
    const timedHazardSafe =
      timedHazards && runtime.elapsedMs % 3_000 >= 1_800;
    const survivalHazardScale =
      mode === "survival"
        ? Math.min(1.6, 1 + runtime.elapsedMs / 180_000)
        : 1;
    const hazardHit =
      !outside &&
      level.hazards.some((hazard) =>
        timedHazardSafe ? false : overlapsHazard(position, hazard, survivalHazardScale),
      );

    if (outside || hazardHit) {
      runtime.addDeath();
      runtime.addShake(1);
      usePlayerStore.getState().recordDeath();
      audio.sfx("death");
      if (runtime.oneLifeMode) {
        runtime.setAlive(false);
        onFailure({
          levelId: level.id,
          levelIndex: level.index,
          chamberCount,
          timeMs: Math.max(1, Math.round(elapsedRef.current)),
          deaths: runtime.deaths + 1,
          fragments: runtime.fragments,
          totalFragments: runtime.totalFragments,
          mode,
          difficulty,
          completed: false,
        });
        completedRef.current = true;
        return;
      }
      runtime.pulseRespawn();
      deadUntilRef.current = performance.now() + 520;
      return;
    }

    for (const checkpoint of runtime.oneLifeMode ? [] : level.checkpoints) {
      if (runtime.checkpoint === checkpoint.id) continue;
      if (distanceSquared(position, checkpoint.position) < CHECKPOINT_RADIUS * CHECKPOINT_RADIUS) {
        runtime.setCheckpoint(checkpoint.id);
        audio.sfx("checkpoint");
        runtime.addShake(0.18);
      }
    }

    for (const fragment of level.fragments) {
      if (runtime.collected.includes(fragment.id)) continue;
      if (distanceSquared(position, fragment.position) < FRAGMENT_RADIUS * FRAGMENT_RADIUS) {
        useShiftRuntime.getState().collectFragment(fragment.id);
        audio.sfx("fragment");
      }
    }

    const state = useShiftRuntime.getState();
    const fragmentHunt =
      mode === "exploration" ||
      runConfig?.chaosModifiers?.some((modifier) => modifier.type === "fragment-hunt");
    const fragmentsComplete = !fragmentHunt || state.fragments === state.totalFragments;
    const survivalReady =
      mode !== "survival" ||
      elapsedRef.current >= (runConfig?.survivalTargetMs ?? 90_000);
    if (
      fragmentsComplete &&
      survivalReady &&
      distanceSquared(position, level.portal.position) < PORTAL_RADIUS * PORTAL_RADIUS
    ) {
      completedRef.current = true;
      const timeMs = Math.max(1, Math.round(elapsedRef.current));
      state.setElapsed(timeMs);
      runtime.setAlive(false);
      audio.sfx("win");
      onComplete({
        levelId: level.id,
        levelIndex: level.index,
        chamberCount,
        timeMs,
        deaths: state.deaths,
        fragments: state.fragments,
        totalFragments: state.totalFragments,
        mode,
        difficulty,
      });
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      position={[level.spawn.position[0], level.spawn.position[1], level.spawn.position[2]]}
      ccd
      canSleep={false}
      lockRotations
      linearDamping={0}
      angularDamping={0}
    >
      <CapsuleCollider args={[CAPSULE_HALF_HEIGHT, PLAYER_RADIUS]} friction={0} restitution={0} />

      <group ref={visualRef}>
        <mesh castShadow>
          <capsuleGeometry args={[PLAYER_RADIUS, CAPSULE_HALF_HEIGHT * 2, 8, 16]} />
          <meshStandardMaterial
            color="#1a1e2b"
            metalness={0.65}
            roughness={0.3}
            emissive="#38d9ff"
            emissiveIntensity={0.08}
          />
        </mesh>

        <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.52, 0.055, 8, 28]} />
          <meshStandardMaterial color="#38d9ff" emissive="#38d9ff" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>

        <mesh position={[0, 0.56, 0]}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshStandardMaterial color="#c7ff4a" emissive="#c7ff4a" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>

        <mesh position={[0, 0.56, 0.09]}>
          <boxGeometry args={[0.1, 0.045, 0.06]} />
          <meshStandardMaterial color="#08090d" />
        </mesh>

        <mesh position={[0, -0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.025, 6, 22]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.2} toneMapped={false} />
        </mesh>

        <pointLight color="#38d9ff" intensity={2.6} distance={4.5} decay={2} />
      </group>
    </RigidBody>
  );
}
