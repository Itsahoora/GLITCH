import { generateRunnerSection, RUNNER_SECTION_LENGTH } from "./generator.ts";
import type {
  GlitchRunMode,
  RunnerLane,
  RunnerModifierKind,
  RunnerRunConfig,
  RunnerSection,
  RunnerState,
} from "./types.ts";

export const RUNNER_TICK_MS = 1000 / 60;
export const DISTANCE_TARGET = 1200;
export const DAILY_TARGET = 900;

const JUMP_TICKS = 44;
const SLIDE_TICKS = 36;

function clampLane(lane: number): RunnerLane {
  return Math.max(-1, Math.min(1, lane)) as RunnerLane;
}

export function getRunnerSpeed(distance: number, mode: GlitchRunMode): number {
  const ramp = 8.5 + Math.min(distance / 180, 15.5);
  return ramp * (mode === "hardcore" ? 1.38 : 1);
}

export function createRunnerConfig(mode: GlitchRunMode, seed: number, targetDistance = 0): RunnerRunConfig {
  return {
    mode,
    seed: seed >>> 0,
    targetDistance,
    speedMultiplier: mode === "hardcore" ? 1.38 : 1,
  };
}

export interface RunnerInput {
  laneDelta?: -1 | 0 | 1;
  jump?: boolean;
  slide?: boolean;
}

export class GlitchRunEngine {
  readonly config: RunnerRunConfig;
  private state: RunnerState;
  private readonly sections = new Map<number, RunnerSection>();

  constructor(config: RunnerRunConfig) {
    this.config = config;
    this.state = {
      distance: 0,
      score: 0,
      fragments: 0,
      lane: 0,
      action: "none",
      actionTicks: 0,
      actionDuration: 0,
      alive: true,
      complete: false,
      crashReason: "",
      elapsedTicks: 0,
      consumedCollectibles: [],
      passedObstacles: [],
      nextSectionIndex: 0,
    };
    this.ensureSections(2);
  }

  getState(): RunnerState {
    return {
      ...this.state,
      consumedCollectibles: [...this.state.consumedCollectibles],
      passedObstacles: [...this.state.passedObstacles],
    };
  }

  getSpeed(): number {
    const base = getRunnerSpeed(this.state.distance, this.config.mode);
    return this.getCurrentModifier() === "high-speed" ? base * 1.22 : base;
  }

  getCurrentModifier(): RunnerModifierKind | null {
    const section = this.sections.get(Math.floor(this.state.distance / RUNNER_SECTION_LENGTH));
    if (!section?.modifier || section.modifierStartsAt === null || section.modifierEndsAt === null) return null;
    return this.state.distance >= section.modifierStartsAt && this.state.distance <= section.modifierEndsAt
      ? section.modifier
      : null;
  }

  getUpcomingModifier(): RunnerSection | null {
    const visible = [...this.sections.values()]
      .filter((section) => section.modifierStartsAt !== null)
      .sort((a, b) => a.modifierStartsAt! - b.modifierStartsAt!);
    return visible.find((section) => {
      const warningAt = (section.modifierStartsAt ?? 0) - 30;
      return this.state.distance >= warningAt && this.state.distance <= (section.modifierEndsAt ?? 0);
    }) ?? null;
  }

  getVisibleSections(): RunnerSection[] {
    const minDistance = Math.max(0, this.state.distance - 8);
    const maxDistance = this.state.distance + 104;
    return [...this.sections.values()].filter(
      (section) => section.startDistance <= maxDistance && section.endDistance >= minDistance,
    );
  }

  step(input: RunnerInput = {}): void {
    if (!this.state.alive || this.state.complete) return;
    const previousDistance = this.state.distance;
    const speed = this.getSpeed();
    this.state.distance += speed / 60;
    this.state.elapsedTicks += 1;
    this.state.lane = clampLane(this.state.lane + (input.laneDelta ?? 0));

    if (this.state.actionTicks > 0) {
      this.state.actionTicks -= 1;
      if (this.state.actionTicks === 0) {
        this.state.action = "none";
        this.state.actionDuration = 0;
      }
    }
    if (input.jump && this.state.action === "none") {
      this.state.action = "jump";
      this.state.actionTicks = this.getCurrentModifier() === "low-gravity" ? Math.round(JUMP_TICKS * 1.3) : JUMP_TICKS;
      this.state.actionDuration = this.state.actionTicks;
    } else if (input.slide && this.state.action === "none") {
      this.state.action = "slide";
      this.state.actionTicks = SLIDE_TICKS;
      this.state.actionDuration = SLIDE_TICKS;
    }

    const sectionIndex = Math.floor(this.state.distance / RUNNER_SECTION_LENGTH);
    this.ensureSections(sectionIndex + 2);
    this.pruneSections(sectionIndex);

    for (const section of this.sections.values()) {
      if (
        section.modifier === "lane-surge" &&
        section.modifierLane === this.state.lane &&
        section.modifierStartsAt !== null &&
        section.modifierEndsAt !== null &&
        this.state.distance >= section.modifierStartsAt &&
        this.state.distance <= section.modifierEndsAt
      ) {
        this.crash("Lane surge — move before the warning clears.");
        return;
      }

      for (const obstacle of section.obstacles) {
        if (obstacle.distance < previousDistance - 2 || obstacle.distance > this.state.distance + 2) continue;
        const passed = this.state.passedObstacles.includes(obstacle.id);
        if (passed) continue;
        this.state.passedObstacles.push(obstacle.id);
        if (obstacle.lane !== this.state.lane) continue;

        const cleared =
          (obstacle.kind === "block" && this.state.action === "jump") ||
          (obstacle.kind === "beam" && this.state.action === "slide");
        if (!cleared) {
          this.crash(obstacle.kind === "block" ? "Block impact — jump or switch lanes." :
            obstacle.kind === "beam" ? "Low beam — slide or switch lanes." :
              "Lane blocked — move to an open lane.");
          return;
        }
      }

      for (const collectible of section.collectibles) {
        if (
          this.state.consumedCollectibles.includes(collectible.id) ||
          collectible.distance < previousDistance - 1 ||
          collectible.distance > this.state.distance + 1
        ) continue;
        this.state.consumedCollectibles.push(collectible.id);
        if (collectible.lane === this.state.lane) {
          this.state.fragments += collectible.value;
          this.state.score += collectible.value * 250;
        }
      }
    }

    this.state.score = Math.floor(this.state.distance * 10) + this.state.fragments * 250;
    if (this.config.targetDistance > 0 && this.state.distance >= this.config.targetDistance) {
      this.state.distance = this.config.targetDistance;
      this.state.score = Math.floor(this.state.distance * 10) + this.state.fragments * 250;
      this.state.complete = true;
      return;
    }

    this.state.nextSectionIndex = sectionIndex + 1;
  }

  restart(): void {
    this.state = {
      distance: 0,
      score: 0,
      fragments: 0,
      lane: 0,
      action: "none",
      actionTicks: 0,
      actionDuration: 0,
      alive: true,
      complete: false,
      crashReason: "",
      elapsedTicks: 0,
      consumedCollectibles: [],
      passedObstacles: [],
      nextSectionIndex: 0,
    };
    this.sections.clear();
    this.ensureSections(2);
  }

  private ensureSections(lastIndex: number): void {
    for (let index = this.state.nextSectionIndex; index <= lastIndex; index += 1) {
      if (this.sections.has(index)) continue;
      const section = generateRunnerSection(this.config.seed, index);
      this.sections.set(index, section);
    }
  }

  private pruneSections(currentIndex: number): void {
    const oldestIndex = currentIndex - 1;
    for (const [index, section] of this.sections) {
      if (index >= oldestIndex) continue;
      this.sections.delete(index);
      const collectibleIds = new Set(section.collectibles.map((collectible) => collectible.id));
      const obstacleIds = new Set(section.obstacles.map((obstacle) => obstacle.id));
      this.state.consumedCollectibles = this.state.consumedCollectibles.filter((id) => !collectibleIds.has(id));
      this.state.passedObstacles = this.state.passedObstacles.filter((id) => !obstacleIds.has(id));
    }
  }

  private crash(reason: string): void {
    this.state.alive = false;
    this.state.crashReason = reason;
    this.state.score = Math.floor(this.state.distance * 10) + this.state.fragments * 250;
  }
}
