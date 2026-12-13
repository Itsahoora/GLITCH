interface Telemetry {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  speed: number;
  gravity: number;
}

/**
 * Per-frame mutable telemetry shared between the Rapier player controller and
 * the camera/HUD without pushing React state updates at 60 fps.
 */
export const telemetry: Telemetry = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: false,
  speed: 0,
  gravity: 0,
};

export function writeTelemetry(position: { x: number; y: number; z: number }, speed: number, grounded: boolean): void {
  telemetry.x = position.x;
  telemetry.y = position.y;
  telemetry.z = position.z;
  telemetry.speed = speed;
  telemetry.grounded = grounded;
}

export function resetTelemetry(x: number, y: number, z: number): void {
  telemetry.x = x;
  telemetry.y = y;
  telemetry.z = z;
  telemetry.vx = 0;
  telemetry.vy = 0;
  telemetry.vz = 0;
  telemetry.speed = 0;
  telemetry.grounded = false;
}
