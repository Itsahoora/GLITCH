import { REWIND_WORLD } from "./engine.ts";
import type { PlayerPose, RewindLevel, RewindState, Rect } from "./types.ts";

function drawRect(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  fill: string,
  stroke?: string,
  radius = 4,
): void {
  const r = Math.min(radius, rect.w / 2, rect.h / 2);
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawPose(ctx: CanvasRenderingContext2D, pose: PlayerPose, echo: boolean): void {
  ctx.save();
  ctx.globalAlpha = echo ? 0.46 : 1;
  ctx.shadowColor = echo ? "#38d9ff" : "#b975ff";
  ctx.shadowBlur = 18;
  drawRect(ctx, pose, echo ? "rgba(56, 217, 255, 0.24)" : "#a855f7", echo ? "#75e7ff" : "#e4c4ff", 7);
  ctx.shadowBlur = 0;
  drawRect(ctx, { x: pose.x + 5, y: pose.y + 7, w: 4, h: 4 }, "#f4f2fa", undefined, 2);
  drawRect(ctx, { x: pose.x + pose.w - 9, y: pose.y + 7, w: 4, h: 4 }, "#f4f2fa", undefined, 2);
  ctx.restore();
}

export function drawRewindFrame(
  ctx: CanvasRenderingContext2D,
  level: RewindLevel,
  state: RewindState,
  echo: PlayerPose | null,
  message: string,
  rewinding: boolean,
): void {
  const { width, height } = REWIND_WORLD;
  ctx.clearRect(0, 0, width, height);

  const backdrop = ctx.createLinearGradient(0, 0, width, height);
  backdrop.addColorStop(0, "#09121b");
  backdrop.addColorStop(0.55, "#111026");
  backdrop.addColorStop(1, "#08090d");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, width, height);

  const bloom = ctx.createRadialGradient(width * 0.58, height * 0.1, 0, width * 0.58, height * 0.1, 500);
  bloom.addColorStop(0, "rgba(56, 217, 255, 0.15)");
  bloom.addColorStop(1, "rgba(56, 217, 255, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(91, 174, 215, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  for (const platform of level.platforms) {
    let rect: Rect = platform;
    if (platform.path) {
      const phase = ((state.tick + (platform.path.offsetTicks ?? 0)) / platform.path.periodTicks) * Math.PI * 2;
      const offset = Math.sin(phase) * platform.path.distance;
      rect = {
        ...platform,
        x: platform.x + (platform.path.axis === "x" ? offset : 0),
        y: platform.y + (platform.path.axis === "y" ? offset : 0),
      };
    }
    drawRect(ctx, rect, "rgba(20, 33, 48, 0.96)", "#355a79", 3);
    ctx.fillStyle = "rgba(56, 217, 255, 0.7)";
    ctx.fillRect(rect.x + 6, rect.y, Math.max(12, rect.w - 12), 2);
  }

  for (const hazard of level.hazards) {
    ctx.save();
    ctx.shadowColor = "#ff526b";
    ctx.shadowBlur = 12;
    drawRect(ctx, hazard, "rgba(255, 82, 107, 0.28)", "rgba(255, 111, 130, 0.9)", 2);
    ctx.restore();
    for (let x = hazard.x + 4; x < hazard.x + hazard.w; x += 14) {
      ctx.fillStyle = "rgba(255, 111, 130, 0.78)";
      ctx.beginPath();
      ctx.moveTo(x, hazard.y + 2);
      ctx.lineTo(x + 6, hazard.y + 2);
      ctx.lineTo(x + 3, hazard.y + Math.min(9, hazard.h - 1));
      ctx.closePath();
      ctx.fill();
    }
  }

  for (const plate of level.switches) {
    const active = Boolean(
      (state.player.x < plate.x + plate.w &&
        state.player.x + state.player.w > plate.x &&
        state.player.y < plate.y + plate.h &&
        state.player.y + state.player.h > plate.y) ||
      (echo && echo.x < plate.x + plate.w &&
        echo.x + echo.w > plate.x &&
        echo.y < plate.y + plate.h &&
        echo.y + echo.h > plate.y),
    );
    drawRect(ctx, plate, active ? "rgba(199, 255, 74, 0.32)" : "rgba(56, 217, 255, 0.14)", active ? "#c7ff4a" : "#38d9ff", 4);
    ctx.fillStyle = active ? "#c7ff4a" : "#38d9ff";
    ctx.fillRect(plate.x + 5, plate.y + 4, plate.w - 10, 3);
  }

  for (const door of level.doors) {
    const allSwitchesHeld = door.requiresSwitches.every((id) => {
      const plate = level.switches.find((item) => item.id === id);
      if (!plate) return false;
      const hits = (pose: PlayerPose | null) =>
        Boolean(pose && pose.x < plate.x + plate.w && pose.x + pose.w > plate.x && pose.y < plate.y + plate.h && pose.y + pose.h > plate.y);
      return hits(state.player) || hits(echo);
    });
    const timedOpen = !door.timed || ((state.tick + (door.timed.offsetTicks ?? 0)) % door.timed.periodTicks) < door.timed.openTicks;
    const activated = state.latchedDoors.includes(door.id) || allSwitchesHeld;
    const open = activated && timedOpen;
    if (open) {
      ctx.strokeStyle = "rgba(199, 255, 74, 0.42)";
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(door.x, door.y, door.w, door.h);
      ctx.setLineDash([]);
    } else {
      drawRect(ctx, door, "rgba(168, 85, 247, 0.4)", "#b975ff", 3);
      ctx.fillStyle = "rgba(244, 242, 250, 0.72)";
      ctx.fillRect(door.x + 7, door.y + 9, 3, door.h - 18);
    }
  }

  for (const checkpoint of level.checkpoints) {
    const active = state.checkpoint.x === checkpoint.spawnX && state.checkpoint.y === checkpoint.spawnY;
    ctx.strokeStyle = active ? "#c7ff4a" : "#38d9ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(checkpoint.x + checkpoint.w / 2, checkpoint.y + checkpoint.h);
    ctx.lineTo(checkpoint.x + checkpoint.w / 2, checkpoint.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(checkpoint.x + checkpoint.w / 2, checkpoint.y + 8, 7, 0, Math.PI * 2);
    ctx.fillStyle = active ? "rgba(199, 255, 74, 0.8)" : "rgba(56, 217, 255, 0.56)";
    ctx.fill();
  }

  for (const fragment of level.fragments) {
    if (state.collectedFragments.includes(fragment.id)) continue;
    ctx.save();
    ctx.shadowColor = "#c7ff4a";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(fragment.x, fragment.y, fragment.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#c7ff4a";
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(8, 9, 13, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fragment.x - 4, fragment.y);
    ctx.lineTo(fragment.x + 4, fragment.y);
    ctx.moveTo(fragment.x, fragment.y - 4);
    ctx.lineTo(fragment.x, fragment.y + 4);
    ctx.stroke();
  }

  const exitPulse = 0.65 + Math.sin(state.tick / 14) * 0.12;
  ctx.save();
  ctx.globalAlpha = exitPulse;
  ctx.shadowColor = "#38d9ff";
  ctx.shadowBlur = 20;
  drawRect(ctx, level.exit, "rgba(56, 217, 255, 0.16)", "#38d9ff", 18);
  ctx.restore();
  ctx.fillStyle = "rgba(56, 217, 255, 0.8)";
  ctx.font = "600 10px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.fillText("EXIT", level.exit.x + level.exit.w / 2, level.exit.y + level.exit.h / 2 + 4);

  if (echo) {
    ctx.strokeStyle = "rgba(56, 217, 255, 0.34)";
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(echo.x + echo.w / 2, echo.y + echo.h / 2);
    ctx.lineTo(state.player.x + state.player.w / 2, state.player.y + state.player.h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawPose(ctx, echo, true);
  }

  drawPose(ctx, state.player, false);

  if (rewinding) {
    ctx.fillStyle = "rgba(56, 217, 255, 0.08)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#75e7ff";
    ctx.font = "700 14px 'JetBrains Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText("TIME REVERSAL", 28, 38);
  }
  if (message) {
    ctx.fillStyle = "rgba(8, 9, 13, 0.82)";
    ctx.fillRect(width / 2 - 108, 24, 216, 32);
    ctx.fillStyle = "#75e7ff";
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(message, width / 2, 44);
  }
}
