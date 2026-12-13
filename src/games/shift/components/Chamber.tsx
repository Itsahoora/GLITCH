import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import {
  BoxGeometry,
  DoubleSide,
  EdgesGeometry,
  Quaternion,
  Vector3,
  type Group,
  type MeshStandardMaterial,
} from "three";
import type { CheckpointDef, FragmentDef, HazardDef, ShiftLevel, SurfaceDef } from "../levels/types";
import { GRAVITY_DEFS } from "../systems/gravity";
import { useShiftRuntime } from "../store/shiftRuntime";
import { useSettingsStore } from "@/store/settingsStore";

const ACCENT: Record<NonNullable<SurfaceDef["accent"]>, string> = {
  violet: "#a855f7",
  cyan: "#38d9ff",
  lime: "#c7ff4a",
};

const SURFACE_COLOR: Record<SurfaceDef["kind"], string> = {
  floor: "#0a0c14",
  wall: "#0c0e18",
  ceiling: "#090b12",
  ledge: "#11131f",
};

const Z_AXIS = new Vector3(0, 0, 1);
const Y_AXIS = new Vector3(0, 1, 0);

function Panel({ surface }: { surface: SurfaceDef }) {
  const geometry = useMemo(
    () => new BoxGeometry(surface.size[0], surface.size[1], surface.size[2]),
    [surface.size],
  );
  const edges = useMemo(() => new EdgesGeometry(geometry), [geometry]);
  const accent = ACCENT[surface.accent ?? "cyan"];

  useEffect(() => {
    return () => {
      geometry.dispose();
      edges.dispose();
    };
  }, [geometry, edges]);

  return (
    <group position={surface.position}>
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial
          color={SURFACE_COLOR[surface.kind]}
          metalness={0.55}
          roughness={0.55}
          emissive={accent}
          emissiveIntensity={0.02}
        />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={accent} transparent opacity={0.3} />
      </lineSegments>
      {surface.kind === "ledge" ? (
        <mesh position={[0, surface.size[1] / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[surface.size[0] * 0.86, surface.size[2] * 0.86]} />
          <meshBasicMaterial color={accent} transparent opacity={0.07} side={DoubleSide} />
        </mesh>
      ) : null}
    </group>
  );
}

function Hazard({ hazard }: { hazard: HazardDef }) {
  const materialRef = useRef<MeshStandardMaterial>(null);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const geometry = useMemo(
    () => new BoxGeometry(hazard.size[0], hazard.size[1], hazard.size[2]),
    [hazard.size],
  );
  const edges = useMemo(() => new EdgesGeometry(geometry), [geometry]);
  const seed = useMemo(() => hazard.id.length * 1.7, [hazard.id]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      edges.dispose();
    };
  }, [geometry, edges]);

  useFrame((state) => {
    if (!materialRef.current || reducedMotion) return;
    materialRef.current.emissiveIntensity = 0.5 + Math.sin(state.clock.elapsedTime * 2.6 + seed) * 0.22;
  });

  return (
    <group position={hazard.position}>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          ref={materialRef}
          color="#2a0c14"
          emissive="#ff526b"
          emissiveIntensity={0.55}
          metalness={0.3}
          roughness={0.5}
          transparent
          opacity={0.92}
        />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color="#ff526b" transparent opacity={0.85} />
      </lineSegments>
      <mesh position={[0, hazard.size[1] / 2 + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[hazard.size[0] * 0.7, hazard.size[2] * 0.7]} />
        <meshBasicMaterial color="#ff526b" transparent opacity={0.22} side={DoubleSide} />
      </mesh>
    </group>
  );
}

function Fragment({ fragment }: { fragment: FragmentDef }) {
  const collected = useShiftRuntime((state) => state.collected.includes(fragment.id));
  const groupRef = useRef<Group>(null);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const seed = useMemo(() => fragment.id.charCodeAt(fragment.id.length - 1) * 0.9, [fragment.id]);

  useFrame((state, delta) => {
    if (!groupRef.current || reducedMotion) return;
    groupRef.current.rotation.y += delta * 1.4;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.8 + seed) * 0.3;
    groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.6 + seed) * 0.12;
  });

  if (collected) return null;

  return (
    <group position={fragment.position}>
      <group ref={groupRef}>
        <mesh castShadow>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial
            color="#c7ff4a"
            emissive="#c7ff4a"
            emissiveIntensity={1.9}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.48, 0.014, 6, 28]} />
          <meshBasicMaterial color="#c7ff4a" transparent opacity={0.45} />
        </mesh>
      </group>
      <pointLight color="#c7ff4a" intensity={1.4} distance={3.2} decay={2} />
    </group>
  );
}

function Checkpoint({ checkpoint }: { checkpoint: CheckpointDef }) {
  const active = useShiftRuntime((state) => state.checkpoint === checkpoint.id);
  const ringRef = useRef<Group>(null);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const gravity = GRAVITY_DEFS[checkpoint.gravity].vector;

  const orientation = useMemo(() => {
    const up = new Vector3(-gravity[0], -gravity[1], -gravity[2]);
    return {
      ring: new Quaternion().setFromUnitVectors(Z_AXIS, up),
      base: new Quaternion().setFromUnitVectors(Y_AXIS, up),
    };
  }, [gravity]);

  useFrame((_, delta) => {
    if (!ringRef.current || reducedMotion) return;
    ringRef.current.rotation.z += delta * (active ? 0.9 : 0.35);
  });

  return (
    <group position={checkpoint.position}>
      <group ref={ringRef} quaternion={orientation.ring}>
        <mesh>
          <torusGeometry args={[0.82, 0.028, 8, 44]} />
          <meshBasicMaterial
            color={active ? "#c7ff4a" : "#38d9ff"}
            transparent
            opacity={active ? 0.9 : 0.35}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.52, 0.012, 6, 32]} />
          <meshBasicMaterial color={active ? "#c7ff4a" : "#38d9ff"} transparent opacity={0.22} />
        </mesh>
      </group>

      <mesh position={[0, -0.85, 0]} quaternion={orientation.base}>
        <cylinderGeometry args={[0.5, 0.5, 0.02, 28]} />
        <meshBasicMaterial color={active ? "#c7ff4a" : "#38d9ff"} transparent opacity={active ? 0.2 : 0.06} />
      </mesh>

      {active ? <pointLight color="#c7ff4a" intensity={2.2} distance={3.5} decay={2} /> : null}
    </group>
  );
}

function ExitPortal({ level }: { level: ShiftLevel }) {
  const ringRef = useRef<Group>(null);
  const innerRef = useRef<Group>(null);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const allFragments = useShiftRuntime(
    (state) => state.levelId === level.id && state.fragments === state.totalFragments && state.totalFragments > 0,
  );

  const orientation = useMemo(() => {
    const normal = new Vector3(...level.portal.normal).normalize();
    return new Quaternion().setFromUnitVectors(Z_AXIS, normal);
  }, [level.portal.normal]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.5;
    if (innerRef.current) {
      innerRef.current.rotation.z -= delta * 0.9;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.6) * 0.05;
      innerRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={level.portal.position} quaternion={orientation}>
      <mesh>
        <circleGeometry args={[1.12, 48]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.16} side={DoubleSide} depthWrite={false} />
      </mesh>

      <group ref={ringRef}>
        <mesh>
          <torusGeometry args={[1.12, 0.085, 12, 64]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
      </group>

      <group ref={innerRef}>
        <mesh>
          <torusGeometry args={[0.78, 0.02, 8, 48]} />
          <meshBasicMaterial color="#38d9ff" transparent opacity={0.75} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.9, 0.013, 6, 48]} />
          <meshBasicMaterial color="#c7ff4a" transparent opacity={0.45} />
        </mesh>
      </group>

      <mesh>
        <circleGeometry args={[0.72, 40]} />
        <meshBasicMaterial
          color="#d9b7ff"
          transparent
          opacity={allFragments ? 0.5 : 0.28}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <pointLight color="#a855f7" intensity={7} distance={9} decay={2} />
      <pointLight color="#38d9ff" intensity={2.4} distance={4} decay={2} position={[0, 0, 1]} />
    </group>
  );
}

export function Chamber({ level }: { level: ShiftLevel }) {
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {level.surfaces.map((surface) => (
          <CuboidCollider
            key={surface.id}
            args={[surface.size[0] / 2, surface.size[1] / 2, surface.size[2] / 2]}
            position={surface.position}
            friction={0.4}
            restitution={0}
          />
        ))}
      </RigidBody>

      {level.surfaces.map((surface) =>
        surface.invisible ? null : <Panel key={surface.id} surface={surface} />,
      )}

      {level.hazards.map((hazard) => (
        <Hazard key={hazard.id} hazard={hazard} />
      ))}

      {level.fragments.map((fragment) => (
        <Fragment key={fragment.id} fragment={fragment} />
      ))}

      {level.checkpoints.map((checkpoint) => (
        <Checkpoint key={checkpoint.id} checkpoint={checkpoint} />
      ))}

      <ExitPortal level={level} />
    </>
  );
}
