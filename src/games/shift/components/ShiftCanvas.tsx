import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, type Points } from "three";
import type { ShiftLevel } from "../levels/types";
import type { ShiftChamberResult } from "@/types/player";
import type { GraphicsQuality } from "@/store/settingsStore";
import type { Difficulty, GameMode, ModeRunConfig } from "../types/gameModes";
import { applyShiftLevelDifficulty } from "../levels/levels";
import { useSettingsStore } from "@/store/settingsStore";
import { Chamber } from "./Chamber";
import { Player } from "./Player";
import { CameraRig } from "./CameraRig";

interface ShiftCanvasProps {
  level: ShiftLevel;
  runId: number;
  chamberCount: number;
  paused: boolean;
  quality: GraphicsQuality;
  mode: GameMode;
  difficulty: Difficulty;
  runConfig: ModeRunConfig | null;
  onComplete: (result: ShiftChamberResult) => void;
  onFailure: (result: ShiftChamberResult) => void;
}

function DustField({ quality }: { quality: GraphicsQuality }) {
  const pointsRef = useRef<Points>(null);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const count = quality === "low" ? 40 : quality === "high" ? 240 : 160;

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new Color("#a855f7"), new Color("#38d9ff"), new Color("#c7ff4a")];

    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 46;
      positions[index * 3 + 1] = Math.random() * 26 - 6;
      positions[index * 3 + 2] = (Math.random() - 0.5) * 34;
      const color = palette[Math.floor(Math.random() * palette.length)];
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }

    const buffer = new BufferGeometry();
    buffer.setAttribute("position", new Float32BufferAttribute(positions, 3));
    buffer.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return buffer;
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    pointsRef.current.rotation.y += delta * 0.014;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.12) * 0.8;
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        size={0.09}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.65}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

export function ShiftCanvas({ level, runId, chamberCount, paused, quality, mode, difficulty, runConfig, onComplete, onFailure }: ShiftCanvasProps) {
  const adjustedLevel = useMemo(
    () => applyShiftLevelDifficulty(level, difficulty),
    [level, difficulty],
  );
  const high = quality === "high";
  const low = quality === "low";
  const dpr: number | [number, number] = low ? 0.8 : high ? [1, 2] : [1, 1.5];
  const [webglReady] = useState(() => {
    try {
      const probe = document.createElement("canvas");
      return Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl"));
    } catch {
      return false;
    }
  });

  if (!webglReady) {
    return (
      <div className="shift-canvas-fallback">
        <h2>WEBGL UNAVAILABLE</h2>
        <p>
          SHIFT needs WebGL 2 to render its 3D chambers. Enable hardware acceleration in your browser and reload the
          page.
        </p>
      </div>
    );
  }

  return (
    <Canvas
      className="shift-canvas"
      shadows={!low}
      dpr={dpr}
      gl={{ antialias: !low, powerPreference: "high-performance", alpha: false }}
      camera={{ fov: 50, near: 0.1, far: 140, position: [0, 6, 34] }}
      onCreated={({ gl }) => {
        gl.setClearColor("#06070b");
      }}
    >
      <color attach="background" args={["#06070b"]} />
      <hemisphereLight args={["#8fb4ff", "#0a0a12", 0.5]} />
      <ambientLight intensity={0.35} color="#8f93aa" />
      <directionalLight
        position={[9, 17, 13]}
        intensity={1.5}
        color="#e6ecff"
        castShadow={!low}
        shadow-mapSize-width={high ? 2048 : 1024}
        shadow-mapSize-height={high ? 2048 : 1024}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={55}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-9, 10, 9]} intensity={48} distance={34} decay={2} color="#a855f7" />
      <pointLight position={[10, -1, 7]} intensity={34} distance={30} decay={2} color="#38d9ff" />
      <pointLight position={[0, 8, -7]} intensity={22} distance={26} decay={2} color="#c7ff4a" />

      <DustField quality={quality} />

      <Physics gravity={[0, 0, 0]} paused={paused} timeStep={1 / 60} interpolate>
        <Chamber level={adjustedLevel} />
        <Player
          level={adjustedLevel}
          runId={runId}
          chamberCount={chamberCount}
          paused={paused}
          mode={mode}
          difficulty={difficulty}
          runConfig={runConfig}
          onComplete={onComplete}
          onFailure={onFailure}
        />
      </Physics>

      <CameraRig level={adjustedLevel} runConfig={runConfig} />

    </Canvas>
  );
}
