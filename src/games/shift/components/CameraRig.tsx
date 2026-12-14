import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type PerspectiveCamera } from "three";
import type { ShiftLevel } from "../levels/types";
import { telemetry } from "../systems/telemetry";
import { useShiftRuntime } from "../store/shiftRuntime";
import { useSettingsStore } from "@/store/settingsStore";
import type { ModeRunConfig } from "../types/gameModes";

const FOV = 50;
const FOLLOW = 0.14;

interface CameraRigProps {
  level: ShiftLevel;
  runConfig: ModeRunConfig | null;
}

export function CameraRig({ level, runConfig }: CameraRigProps) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const screenShake = useSettingsStore((state) => state.screenShake);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  const focus = useRef(new Vector3());
  const basePosition = useRef(new Vector3());
  const desired = useRef(new Vector3());
  const initialized = useRef(false);
  const levelRef = useRef("");
  const trauma = useRef(0);
  const lastShake = useRef(0);

  const fit = useMemo(() => {
    const aspect = Math.max(0.5, size.width / Math.max(1, size.height));
    const tan = Math.tan((FOV * Math.PI) / 360);
    const halfHeight = level.bounds.size[1] / 2 + 1.1;
    const halfWidth = level.bounds.size[0] / 2 + 1.1;
    const distHeight = halfHeight / tan;
    const distWidth = halfWidth / (tan * aspect);
    const extra = Math.max(distHeight, distWidth);
    return {
      center: new Vector3(...level.bounds.center),
      position: new Vector3(
        level.bounds.center[0],
        level.bounds.center[1] + 0.6,
        level.bounds.center[2] + level.bounds.size[2] / 2 + extra,
      ),
    };
  }, [level, size.width, size.height]);

  useEffect(() => {
    const lowVisibility = runConfig?.chaosModifiers?.some((modifier) => modifier.type === "low-visibility");
    camera.fov = lowVisibility ? 38 : FOV;
    camera.near = 0.1;
    camera.far = 140;
    camera.up.set(0, 1, 0);
    camera.updateProjectionMatrix();
  }, [camera, runConfig]);

  useFrame((state, delta) => {
    if (levelRef.current !== level.id) {
      levelRef.current = level.id;
      initialized.current = false;
      trauma.current = 0;
    }

    const runtime = useShiftRuntime.getState();
    if (runtime.shakeTick !== lastShake.current) {
      lastShake.current = runtime.shakeTick;
      trauma.current = Math.min(1, runtime.shakePower);
    }

    const centeredX = Math.max(-3.4, Math.min(3.4, telemetry.x - fit.center.x));
    const centeredY = Math.max(-4.2, Math.min(4.2, telemetry.y - fit.center.y));

    basePosition.current.copy(fit.position);
    basePosition.current.x += centeredX * FOLLOW;
    basePosition.current.y += centeredY * FOLLOW;

    desired.current.copy(fit.center);
    desired.current.x += centeredX * 0.42;
    desired.current.y += centeredY * 0.42;

    const smoothing = 1 - Math.exp(-3.4 * Math.min(0.1, delta));

    if (!initialized.current) {
      camera.position.copy(basePosition.current);
      focus.current.copy(desired.current);
      initialized.current = true;
    } else {
      camera.position.lerp(basePosition.current, smoothing);
      focus.current.lerp(desired.current, smoothing);
    }

    if (!reducedMotion && screenShake && trauma.current > 0.001) {
      trauma.current = Math.max(0, trauma.current - delta * 1.9);
      const amount = trauma.current * trauma.current * 0.42;
      camera.position.x += Math.sin(state.clock.elapsedTime * 61) * amount;
      camera.position.y += Math.cos(state.clock.elapsedTime * 47) * amount;
      camera.position.z += Math.sin(state.clock.elapsedTime * 37) * amount * 0.4;
    } else {
      trauma.current = 0;
    }

    camera.lookAt(focus.current);
  });

  return null;
}
