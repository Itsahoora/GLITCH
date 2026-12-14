import { REWIND_LEVELS } from "./levels.ts";
import type {
  DoorDef,
  MovingPath,
  PlayerPose,
  PlatformDef,
  Rect,
  RewindInput,
  RewindLevel,
  RewindMode,
  RewindPlayerState,
  RewindState,
} from "./types.ts";

export const REWIND_WORLD = { width: 960, height: 540 };
export const REWIND_TICK_MS = 1000 / 60;
export const REWIND_BUFFER_TICKS = 480;
export const ECHO_CHALLENGE_BUDGET = 3;

const PLAYER_WIDTH = 26;
const PLAYER_HEIGHT = 36;
const MOVE_SPEED = 240;
const GRAVITY = 1100;
const JUMP_SPEED = 510;
const MAX_ECHO_FRAMES = 240;
const MIN_ECHO_FRAMES = 18;

interface EchoPath {
  id: number;
  frames: PlayerPose[];
}

function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function cloneState(state: RewindState): RewindState {
  return {
    ...state,
    player: { ...state.player },
    checkpoint: { ...state.checkpoint },
    collectedFragments: [...state.collectedFragments],
    latchedDoors: [...state.latchedDoors],
  };
}

function positionOnPath(platform: PlatformDef, path: MovingPath, tick: number): Rect {
  const phase = ((tick + (path.offsetTicks ?? 0)) / path.periodTicks) * Math.PI * 2;
  const offset = Math.sin(phase) * path.distance;
  return {
    x: platform.x + (path.axis === "x" ? offset : 0),
    y: platform.y + (path.axis === "y" ? offset : 0),
    w: platform.w,
    h: platform.h,
  };
}

export class RewindEngine {
  readonly level: RewindLevel;
  readonly mode: RewindMode;
  private state: RewindState;
  private history: RewindState[] = [];
  private readonly echoPaths = new Map<number, EchoPath>();
  private nextEchoId = 1;
  private elapsedTicks = 0;
  private message = "";

  constructor(level: RewindLevel, mode: RewindMode) {
    this.level = level;
    this.mode = mode;
    this.state = this.initialState();
  }

  private initialState(): RewindState {
    return {
      tick: 0,
      player: {
        x: this.level.spawn.x,
        y: this.level.spawn.y,
        w: PLAYER_WIDTH,
        h: PLAYER_HEIGHT,
        vx: 0,
        vy: 0,
        grounded: false,
        groundedPlatformId: null,
      },
      checkpoint: { ...this.level.spawn },
      collectedFragments: [],
      latchedDoors: [],
      echoPathId: null,
      echoIndex: 0,
      echoesUsed: 0,
      deaths: 0,
      complete: false,
    };
  }

  getState(): RewindState {
    return cloneState(this.state);
  }

  getEchoPose(): PlayerPose | null {
    const echoId = this.state.echoPathId;
    if (echoId === null) return null;
    const path = this.echoPaths.get(echoId);
    if (!path || path.frames.length === 0) return null;
    return { ...path.frames[Math.min(this.state.echoIndex, path.frames.length - 1)] };
  }

  getElapsedMs(): number {
    return this.elapsedTicks * REWIND_TICK_MS;
  }

  getRemainingEchoes(): number | null {
    return this.mode === "echo-challenge"
      ? Math.max(0, ECHO_CHALLENGE_BUDGET - this.state.echoesUsed)
      : null;
  }

  getMessage(): string {
    return this.message;
  }

  getTotalFragments(): number {
    return this.level.fragments.length;
  }

  getDoorOpen(door: DoorDef): boolean {
    if (!this.state.latchedDoors.includes(door.id)) return false;
    if (!door.timed) return true;
    const phase = (this.state.tick + (door.timed.offsetTicks ?? 0)) % door.timed.periodTicks;
    return phase < door.timed.openTicks;
  }

  getSwitchPressed(switchId: string): boolean {
    const plate = this.level.switches.find((item) => item.id === switchId);
    if (!plate) return false;
    const echo = this.getEchoPose();
    return intersects(this.state.player, plate) || Boolean(echo && intersects(echo, plate));
  }

  step(input: RewindInput = {}): void {
    this.message = "";
    if (this.state.complete) return;
    this.elapsedTicks += 1;

    if (input.rewind) {
      const previous = this.history.pop();
      if (previous) {
        const echoesUsed = this.state.echoesUsed;
        this.state = cloneState(previous);
        this.state.echoesUsed = Math.max(this.state.echoesUsed, echoesUsed);
        this.pruneEchoPaths();
      } else {
        this.message = "BUFFER EMPTY";
      }
      return;
    }

    this.history.push(cloneState(this.state));
    if (this.history.length > REWIND_BUFFER_TICKS) this.history.shift();
    this.state.tick += 1;

    if (input.createEcho) this.createEcho();

    const player = this.state.player;
    const previousTick = this.state.tick - 1;
    this.carryMovingPlatform(previousTick);

    player.vx = (Number(Boolean(input.right)) - Number(Boolean(input.left))) * MOVE_SPEED;
    if (input.jump && player.grounded) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.groundedPlatformId = null;
    }

    player.x += player.vx / 60;
    this.resolveHorizontal(player);

    player.vy = Math.min(780, player.vy + GRAVITY / 60);
    const oldY = player.y;
    player.y += player.vy / 60;
    this.resolveVertical(player, oldY);
    player.x = Math.max(0, Math.min(REWIND_WORLD.width - player.w, player.x));

    this.collectFragments();
    this.activateCheckpoints();

    if (player.y > REWIND_WORLD.height || this.level.hazards.some((hazard) => intersects(player, hazard))) {
      this.respawn();
      return;
    }

    this.updateDoorLatches();
    if (intersects(player, this.level.exit) && this.state.collectedFragments.length === this.level.fragments.length) {
      const doorsOpen = this.level.doors.every((door) => this.getDoorOpen(door));
      if (doorsOpen) this.state.complete = true;
    }

    this.advanceEcho();
    this.pruneEchoPaths();
  }

  restart(): void {
    this.state = this.initialState();
    this.history = [];
    this.echoPaths.clear();
    this.elapsedTicks = 0;
    this.message = "";
  }

  private createEcho(): void {
    const remaining = this.getRemainingEchoes();
    if (remaining === 0) {
      this.message = "ECHO RESERVE EMPTY";
      return;
    }

    const activePath = this.state.echoPathId === null ? undefined : this.echoPaths.get(this.state.echoPathId);
    if (activePath && this.state.echoIndex < activePath.frames.length - 1) {
      this.message = "ECHO PLAYBACK ACTIVE";
      return;
    }

    const recorded = this.history.map((frame) => ({
      x: frame.player.x,
      y: frame.player.y,
      w: frame.player.w,
      h: frame.player.h,
    }));
    recorded.push({
      x: this.state.player.x,
      y: this.state.player.y,
      w: this.state.player.w,
      h: this.state.player.h,
    });

    const frames = recorded.slice(-MAX_ECHO_FRAMES).filter((pose) =>
      Number.isFinite(pose.x) &&
      Number.isFinite(pose.y) &&
      pose.x >= 0 &&
      pose.y >= 0 &&
      pose.x + pose.w <= REWIND_WORLD.width &&
      pose.y + pose.h <= REWIND_WORLD.height,
    );
    if (frames.length < MIN_ECHO_FRAMES) {
      this.message = "RECORD MORE MOVEMENT";
      return;
    }

    const id = this.nextEchoId++;
    this.echoPaths.set(id, { id, frames });
    this.state.echoPathId = id;
    this.state.echoIndex = 0;
    this.state.echoesUsed += 1;
    this.message = "ECHO DEPLOYED";
  }

  private carryMovingPlatform(previousTick: number): void {
    const groundedId = this.state.player.groundedPlatformId;
    if (!groundedId) return;
    const platform = this.level.platforms.find((item) => item.id === groundedId);
    if (!platform?.path) return;
    const before = positionOnPath(platform, platform.path, previousTick);
    const after = positionOnPath(platform, platform.path, previousTick + 1);
    this.state.player.x += after.x - before.x;
    this.state.player.y += after.y - before.y;
  }

  private solids(): Array<Rect & { id: string }> {
    const platforms = this.level.platforms.map((platform) => ({
      ...platform,
      ...(platform.path ? positionOnPath(platform, platform.path, this.state.tick) : {}),
    }));
    const doors = this.level.doors
      .filter((door) => !this.getDoorOpen(door))
      .map((door) => ({ ...door }));
    return [...platforms, ...doors];
  }

  private resolveHorizontal(player: RewindPlayerState): void {
    for (const solid of this.solids()) {
      if (!intersects(player, solid)) continue;
      if (player.vx > 0) player.x = solid.x - player.w;
      else if (player.vx < 0) player.x = solid.x + solid.w;
      player.vx = 0;
    }
  }

  private resolveVertical(player: RewindPlayerState, oldY: number): void {
    player.grounded = false;
    player.groundedPlatformId = null;
    for (const solid of this.solids()) {
      if (!intersects(player, solid)) continue;
      if (player.vy >= 0 && oldY + player.h <= solid.y + 8) {
        player.y = solid.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.groundedPlatformId = solid.id;
      } else if (player.vy < 0 && oldY >= solid.y + solid.h - 4) {
        player.y = solid.y + solid.h;
        player.vy = 0;
      }
    }
  }

  private collectFragments(): void {
    const player = this.state.player;
    for (const fragment of this.level.fragments) {
      if (this.state.collectedFragments.includes(fragment.id)) continue;
      const centerX = player.x + player.w / 2;
      const centerY = player.y + player.h / 2;
      const dx = centerX - fragment.x;
      const dy = centerY - fragment.y;
      if (dx * dx + dy * dy <= (fragment.radius + Math.max(player.w, player.h) / 2) ** 2) {
        this.state.collectedFragments.push(fragment.id);
      }
    }
  }

  private activateCheckpoints(): void {
    for (const checkpoint of this.level.checkpoints) {
      if (!intersects(this.state.player, checkpoint)) continue;
      this.state.checkpoint = { x: checkpoint.spawnX, y: checkpoint.spawnY };
    }
  }

  private updateDoorLatches(): void {
    const echoPose = this.getEchoPose();
    for (const door of this.level.doors) {
      if (this.state.latchedDoors.includes(door.id)) continue;
      const allSwitchesHeld = door.requiresSwitches.every((switchId) => {
        const plate = this.level.switches.find((item) => item.id === switchId);
        return Boolean(plate && (intersects(this.state.player, plate) || (echoPose && intersects(echoPose, plate))));
      });
      if (allSwitchesHeld) this.state.latchedDoors.push(door.id);
    }
  }

  private respawn(): void {
    this.state.deaths += 1;
    this.state.player = {
      ...this.state.player,
      x: this.state.checkpoint.x,
      y: this.state.checkpoint.y,
      vx: 0,
      vy: 0,
      grounded: false,
      groundedPlatformId: null,
    };
    this.state.echoPathId = null;
    this.state.echoIndex = 0;
    this.state.tick = 0;
    this.history = [];
    this.echoPaths.clear();
    this.message = "SIGNAL RESTORED";
  }

  private advanceEcho(): void {
    const echoId = this.state.echoPathId;
    if (echoId === null) return;
    const path = this.echoPaths.get(echoId);
    if (!path || path.frames.length === 0) {
      this.state.echoPathId = null;
      this.state.echoIndex = 0;
      return;
    }
    this.state.echoIndex = Math.min(this.state.echoIndex + 1, path.frames.length - 1);
  }

  private pruneEchoPaths(): void {
    const referenced = new Set<number>();
    if (this.state.echoPathId !== null) referenced.add(this.state.echoPathId);
    for (const snapshot of this.history) {
      if (snapshot.echoPathId !== null) referenced.add(snapshot.echoPathId);
    }
    for (const id of this.echoPaths.keys()) {
      if (!referenced.has(id)) this.echoPaths.delete(id);
    }
  }
}

export function getRewindLevel(levelId: string): RewindLevel | undefined {
  return REWIND_LEVELS.find((level) => level.id === levelId);
}
