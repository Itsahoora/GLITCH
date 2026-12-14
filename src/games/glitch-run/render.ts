import type { GlitchRunMode, RunnerLane, RunnerModifierKind, RunnerSection, RunnerState } from "./types.ts";

const WIDTH = 960;
const HEIGHT = 540;
const HORIZON = 116;
const PLAYER_LINE = 412;
const VIEW_DISTANCE = 104;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function laneX(lane: RunnerLane, perspective: number): number {
  return WIDTH / 2 + lane * (38 + perspective * 124);
}

function perspective(distanceAhead: number): number {
  return 1 - clamp(distanceAhead / VIEW_DISTANCE, 0, 1);
}

function obstacleColor(kind: string): string {
  if (kind === "block") return "#ff526b";
  if (kind === "beam") return "#c7ff4a";
  return "#a855f7";
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  lane: RunnerLane,
  distanceAhead: number,
  kind: string,
): void {
  if (distanceAhead < -3 || distanceAhead > VIEW_DISTANCE) return;
  const depth = perspective(distanceAhead);
  const centerX = laneX(lane, depth);
  const y = HORIZON + depth * 292;
  const size = 10 + depth * 58;
  const color = obstacleColor(kind);

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 8 + depth * 14;
  if (kind === "beam") {
    ctx.fillStyle = "rgba(199, 255, 74, 0.88)";
    ctx.fillRect(centerX - size * 0.85, y - size * 0.72, size * 1.7, Math.max(5, size * 0.25));
    ctx.fillStyle = "rgba(199, 255, 74, 0.2)";
    ctx.fillRect(centerX - size * 0.76, y - size * 0.45, size * 1.52, size * 0.7);
  } else if (kind === "wall") {
    ctx.fillStyle = "rgba(168, 85, 247, 0.84)";
    ctx.fillRect(centerX - size * 0.54, y - size * 1.35, size * 1.08, size * 1.35);
    ctx.strokeStyle = "#d2a7ff";
    ctx.lineWidth = Math.max(1, depth * 2);
    ctx.strokeRect(centerX - size * 0.54, y - size * 1.35, size * 1.08, size * 1.35);
  } else if (kind === "gate") {
    ctx.fillStyle = "rgba(56, 217, 255, 0.88)";
    ctx.fillRect(centerX - size * 0.52, y - size * 1.1, size * 1.04, size * 1.1);
    ctx.clearRect(centerX - size * 0.23, y - size * 0.72, size * 0.46, size * 0.72);
    ctx.strokeStyle = "#a9f2ff";
    ctx.strokeRect(centerX - size * 0.52, y - size * 1.1, size * 1.04, size * 1.1);
  } else {
    ctx.fillStyle = "rgba(255, 82, 107, 0.9)";
    ctx.beginPath();
    ctx.moveTo(centerX - size * 0.55, y);
    ctx.lineTo(centerX - size * 0.42, y - size);
    ctx.lineTo(centerX + size * 0.5, y - size * 1.2);
    ctx.lineTo(centerX + size * 0.56, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffb0bb";
    ctx.stroke();
  }
  ctx.restore();
}

function drawCollectible(ctx: CanvasRenderingContext2D, lane: RunnerLane, distanceAhead: number, frame: number): void {
  if (distanceAhead < -2 || distanceAhead > VIEW_DISTANCE) return;
  const depth = perspective(distanceAhead);
  const x = laneX(lane, depth);
  const y = HORIZON + depth * 286 - 11 * depth;
  const radius = 3 + depth * 7;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4 + Math.sin(frame / 12) * 0.12);
  ctx.shadowColor = "#c7ff4a";
  ctx.shadowBlur = 8 + depth * 12;
  ctx.fillStyle = "#c7ff4a";
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: RunnerState, mode: GlitchRunMode): void {
  const x = laneX(state.lane, 1);
  const jumpProgress = state.action === "jump" && state.actionDuration > 0
    ? 1 - state.actionTicks / state.actionDuration
    : 0;
  const jumpOffset = state.action === "jump" ? Math.sin(jumpProgress * Math.PI) * 96 : 0;
  const sliding = state.action === "slide";
  const height = sliding ? 28 : 64;
  const y = PLAYER_LINE - jumpOffset;
  const color = mode === "hardcore" ? "#ff526b" : "#c7ff4a";

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = "rgba(8, 9, 13, 0.94)";
  ctx.beginPath();
  ctx.roundRect(x - 22, y - height, 44, height, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(x - 13, y - height + 12, 26, 5);
  ctx.fillStyle = "#f4f2fa";
  ctx.fillRect(x - 8, y - height + 25, 5, 4);
  ctx.fillRect(x + 3, y - height + 25, 5, 4);
  if (sliding) {
    ctx.fillStyle = "rgba(199, 255, 74, 0.6)";
    ctx.fillRect(x - 30, y - 10, 60, 2);
  }
  ctx.restore();
}

function drawModifierBanner(
  ctx: CanvasRenderingContext2D,
  modifier: RunnerModifierKind | null,
  upcoming: RunnerSection | null,
  distance: number,
): void {
  if (!modifier && !upcoming) return;
  const activeSection = upcoming && upcoming.modifierStartsAt !== null && distance >= upcoming.modifierStartsAt
    ? upcoming
    : null;
  const section = activeSection ?? upcoming;
  const currentModifier = modifier ?? section?.modifier;
  if (!currentModifier) return;
  const title = currentModifier.replaceAll("-", " ").toUpperCase();
  const distanceToStart = section?.modifierStartsAt === null || section?.modifierStartsAt === undefined
    ? 0
    : Math.max(0, Math.ceil(section.modifierStartsAt - distance));
  const warning = !modifier && distanceToStart > 0;
  ctx.fillStyle = warning ? "rgba(8, 9, 13, 0.76)" : "rgba(255, 82, 107, 0.18)";
  ctx.fillRect(WIDTH / 2 - 132, 28, 264, 42);
  ctx.strokeStyle = warning ? "rgba(56, 217, 255, 0.45)" : "rgba(255, 82, 107, 0.72)";
  ctx.strokeRect(WIDTH / 2 - 132, 28, 264, 42);
  ctx.textAlign = "center";
  ctx.fillStyle = warning ? "#75e7ff" : "#ff8c9c";
  ctx.font = "700 11px 'JetBrains Mono', monospace";
  ctx.fillText(warning ? `INCOMING: ${title}` : title, WIDTH / 2, 45);
  ctx.fillStyle = "rgba(244, 242, 250, 0.72)";
  ctx.font = "9px 'JetBrains Mono', monospace";
  ctx.fillText(warning ? `SHIFT LANES IN ${distanceToStart}M` : "REALITY MODIFIER ACTIVE", WIDTH / 2, 60);
}

export function drawRunnerFrame(
  ctx: CanvasRenderingContext2D,
  state: RunnerState,
  sections: RunnerSection[],
  modifier: RunnerModifierKind | null,
  upcoming: RunnerSection | null,
  mode: GlitchRunMode,
): void {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const background = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  background.addColorStop(0, "#11102a");
  background.addColorStop(0.52, "#15102c");
  background.addColorStop(1, "#08090d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(WIDTH / 2, HORIZON, 0, WIDTH / 2, HORIZON, 440);
  glow.addColorStop(0, "rgba(168, 85, 247, 0.22)");
  glow.addColorStop(1, "rgba(168, 85, 247, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let index = 0; index < 17; index += 1) {
    const x = ((index * 127 + 31) % WIDTH);
    const y = 24 + ((index * 59) % 158);
    const alpha = 0.18 + ((index + state.elapsedTicks / 14) % 4) * 0.05;
    ctx.fillStyle = `rgba(140, 215, 255, ${alpha})`;
    ctx.fillRect(x, y, index % 3 === 0 ? 3 : 2, 2);
  }

  const road = ctx.createLinearGradient(0, HORIZON, 0, HEIGHT);
  road.addColorStop(0, "rgba(30, 25, 60, 0.72)");
  road.addColorStop(1, "rgba(10, 15, 24, 0.97)");
  ctx.fillStyle = road;
  ctx.beginPath();
  ctx.moveTo(WIDTH / 2 - 40, HORIZON);
  ctx.lineTo(WIDTH / 2 + 40, HORIZON);
  ctx.lineTo(WIDTH - 58, HEIGHT);
  ctx.lineTo(58, HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(56, 217, 255, 0.44)";
  ctx.lineWidth = 2;
  for (const boundary of [-1, 1]) {
    const topX = WIDTH / 2 + boundary * 7;
    const bottomX = WIDTH / 2 + boundary * 62;
    ctx.beginPath();
    ctx.moveTo(topX, HORIZON);
    ctx.lineTo(bottomX, HEIGHT);
    ctx.stroke();
  }

  const roadProgress = (state.distance % 18) / 18;
  for (let index = 0; index < 8; index += 1) {
    const depth = ((index / 8 + roadProgress / 8) % 1);
    const y = HORIZON + depth * depth * (HEIGHT - HORIZON);
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.08 + depth * 0.22})`;
    ctx.lineWidth = 1 + depth * 1.5;
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 - (40 + depth * 124), y);
    ctx.lineTo(WIDTH / 2 + (40 + depth * 124), y);
    ctx.stroke();
  }

  const activeLane = modifier === "lane-surge" ? upcoming?.modifierLane : null;
  if (modifier === "lane-surge" || upcoming?.modifier === "lane-surge") {
    const section = upcoming;
    const lane = section?.modifierLane ?? activeLane;
    if (lane !== null && lane !== undefined) {
      const depth = modifier ? 0.72 : 0.45;
      const x = laneX(lane, depth);
      ctx.fillStyle = modifier ? "rgba(255, 82, 107, 0.22)" : "rgba(255, 82, 107, 0.1)";
      ctx.beginPath();
      ctx.moveTo(laneX(lane, 0.18) - 25, HORIZON + 90);
      ctx.lineTo(laneX(lane, 0.18) + 25, HORIZON + 90);
      ctx.lineTo(x + 62, PLAYER_LINE);
      ctx.lineTo(x - 62, PLAYER_LINE);
      ctx.closePath();
      ctx.fill();
    }
  }

  for (const section of sections) {
    for (const obstacle of section.obstacles) {
      drawObstacle(ctx, obstacle.lane, obstacle.distance - state.distance, obstacle.kind);
    }
    for (const collectible of section.collectibles) {
      if (state.consumedCollectibles.includes(collectible.id)) continue;
      drawCollectible(ctx, collectible.lane, collectible.distance - state.distance, state.elapsedTicks);
    }
  }

  const floorGlow = ctx.createLinearGradient(0, PLAYER_LINE, 0, HEIGHT);
  floorGlow.addColorStop(0, mode === "hardcore" ? "rgba(255, 82, 107, 0.12)" : "rgba(199, 255, 74, 0.08)");
  floorGlow.addColorStop(1, "rgba(8, 9, 13, 0)");
  ctx.fillStyle = floorGlow;
  ctx.fillRect(0, PLAYER_LINE - 14, WIDTH, HEIGHT - PLAYER_LINE + 14);

  drawPlayer(ctx, state, mode);

  if (modifier === "visual-corruption") {
    ctx.fillStyle = "rgba(56, 217, 255, 0.05)";
    for (let y = 0; y < HEIGHT; y += 5) ctx.fillRect(0, y, WIDTH, 1);
    const glitchY = 130 + (state.elapsedTicks * 23 % 310);
    ctx.fillStyle = "rgba(168, 85, 247, 0.1)";
    ctx.fillRect(0, glitchY, WIDTH, 7);
  }
  drawModifierBanner(ctx, modifier, upcoming, state.distance);

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(244, 242, 250, 0.54)";
  ctx.font = "9px 'JetBrains Mono', monospace";
  ctx.fillText(`LANE ${state.lane + 2}`, 24, HEIGHT - 18);
  ctx.textAlign = "right";
  ctx.fillText(`${Math.floor(state.distance).toLocaleString()} M`, WIDTH - 24, HEIGHT - 18);
}
