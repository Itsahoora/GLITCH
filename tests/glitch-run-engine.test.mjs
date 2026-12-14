import assert from "node:assert/strict";
import test from "node:test";
import {
  GlitchRunEngine,
  createRunnerConfig,
  getRunnerSpeed,
} from "../src/games/glitch-run/engine.ts";
import {
  generateRunnerSection,
  getDailyRunKey,
  hashRunnerSeed,
  validateRunnerSection,
} from "../src/games/glitch-run/generator.ts";

function advanceRunnerSafely(engine, targetDistance) {
  const lanes = [-1, 0, 1];
  for (let tick = 0; tick < 10_000 && engine.getState().alive && engine.getState().distance < targetDistance; tick += 1) {
    const state = engine.getState();
    let safeLane;
    const laneSurge = engine.getUpcomingModifier();
    if (
      laneSurge?.modifier === "lane-surge" &&
      laneSurge.modifierLane === state.lane &&
      laneSurge.modifierStartsAt !== null &&
      laneSurge.modifierStartsAt - state.distance <= 30
    ) {
      safeLane = lanes.find((lane) => lane !== laneSurge.modifierLane);
    } else {
      const obstacles = engine.getVisibleSections().flatMap((section) => section.obstacles);
      const nextRow = obstacles
        .filter((obstacle) => obstacle.distance >= state.distance && obstacle.distance - state.distance <= 20)
        .reduce((nearest, obstacle) => Math.min(nearest, obstacle.distance), Number.POSITIVE_INFINITY);
      if (Number.isFinite(nextRow)) {
        const blocked = new Set(obstacles
          .filter((obstacle) => obstacle.distance === nextRow)
          .map((obstacle) => obstacle.lane));
        if (blocked.has(state.lane)) safeLane = lanes.find((lane) => !blocked.has(lane));
      }
    }

    const laneDelta = safeLane === undefined || safeLane === state.lane
      ? 0
      : Math.sign(safeLane - state.lane);
    engine.step({ laneDelta });
  }
}

test("runner sections are deterministic and remain playable across difficulty tiers", () => {
  for (const seed of [0, 1, 0xdecafbad, 0xffffffff]) {
    for (let index = 0; index < 36; index += 1) {
      const section = generateRunnerSection(seed, index);
      assert.deepEqual(section, generateRunnerSection(seed, index));
      assert.equal(validateRunnerSection(section), true);

      const rows = [...new Set(section.obstacles.map((obstacle) => obstacle.distance))].sort((a, b) => a - b);
      for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
        assert.ok(rows[rowIndex] - rows[rowIndex - 1] >= 18);
      }
      for (const collectible of section.collectibles) {
        assert.ok(section.obstacles.every((obstacle) =>
          obstacle.lane !== collectible.lane || Math.abs(obstacle.distance - collectible.distance) >= 5,
        ));
      }
    }
  }
});

test("daily seeds are stable for a UTC date and differ on the next date", () => {
  assert.equal(getDailyRunKey(new Date("2026-04-04T23:59:59Z")), "2026-04-04");
  assert.equal(getDailyRunKey(new Date("2026-04-05T00:00:00Z")), "2026-04-05");
  assert.equal(hashRunnerSeed("glitch-run:2026-04-04"), hashRunnerSeed("glitch-run:2026-04-04"));
  assert.notEqual(hashRunnerSeed("glitch-run:2026-04-04"), hashRunnerSeed("glitch-run:2026-04-05"));
});

test("runner speed ramps up and hardcore starts faster", () => {
  assert.ok(getRunnerSpeed(600, "endless") > getRunnerSpeed(0, "endless"));
  assert.ok(getRunnerSpeed(0, "hardcore") > getRunnerSpeed(0, "endless"));
});

test("a jump clears a block and restarting resets the run state", () => {
  let seed = 0;
  let firstBlock;
  while (!firstBlock) {
    const section = generateRunnerSection(seed, 0);
    const firstCenterObstacle = section.obstacles
      .filter((obstacle) => obstacle.lane === 0)
      .sort((a, b) => a.distance - b.distance)[0];
    if (firstCenterObstacle?.kind === "block") firstBlock = firstCenterObstacle;
    if (!firstBlock) seed += 1;
  }

  const engine = new GlitchRunEngine(createRunnerConfig("endless", seed));
  while (engine.getState().alive && engine.getState().distance < firstBlock.distance - 4) engine.step();
  assert.equal(engine.getState().alive, true);
  engine.step({ jump: true });
  while (engine.getState().distance < firstBlock.distance + 1 && engine.getState().alive) engine.step();
  assert.equal(engine.getState().alive, true);
  assert.ok(engine.getState().passedObstacles.includes(firstBlock.id));

  engine.restart();
  const restarted = engine.getState();
  assert.equal(restarted.distance, 0);
  assert.equal(restarted.score, 0);
  assert.equal(restarted.fragments, 0);
  assert.equal(restarted.lane, 0);
  assert.equal(restarted.alive, true);
});

test("each obstacle type is avoidable with its intended action or a lane change", () => {
  for (const kind of ["block", "beam", "wall", "gate"]) {
    let seed = 0;
    let obstacle;
    while (!obstacle && seed < 10_000) {
      const section = generateRunnerSection(seed, 0);
      obstacle = section.obstacles
        .filter((entry) => entry.lane === 0)
        .sort((a, b) => a.distance - b.distance)
        .find((entry) => entry.kind === kind);
      if (!obstacle) seed += 1;
    }
    assert.ok(obstacle, `a deterministic seed should produce a center-lane ${kind}`);

    const engine = new GlitchRunEngine(createRunnerConfig("endless", seed));
    advanceRunnerSafely(engine, obstacle.distance - 4);
    assert.equal(engine.getState().alive, true, `the setup route for ${kind} should remain safe`);

    if (kind === "block") engine.step({ jump: true });
    else if (kind === "beam") engine.step({ slide: true });
    else {
      const row = generateRunnerSection(seed, 0).obstacles
        .filter((entry) => entry.distance === obstacle.distance);
      const blockedLanes = new Set(row.map((entry) => entry.lane));
      const safeLane = [-1, 0, 1].find((lane) => !blockedLanes.has(lane));
      assert.notEqual(safeLane, undefined);
      while (engine.getState().lane !== safeLane) {
        engine.step({ laneDelta: Math.sign(safeLane - engine.getState().lane) });
      }
    }

    while (engine.getState().distance < obstacle.distance + 1 && engine.getState().alive) engine.step();
    assert.equal(engine.getState().alive, true, `${kind} should be clearable`);
    assert.ok(engine.getState().passedObstacles.includes(obstacle.id), `${kind} should be registered as passed`);
  }
});

test("daily and distance challenges finish exactly at their target", () => {
  const engine = new GlitchRunEngine(createRunnerConfig("daily-run", 123, 1));
  while (!engine.getState().complete) engine.step();
  assert.equal(engine.getState().complete, true);
  assert.equal(engine.getState().distance, 1);
});

test("all runner modes play safely and target modes reach their finish distances", () => {
  const modes = [
    { mode: "endless", targetDistance: 0, expectedDistance: 600 },
    { mode: "distance-challenge", targetDistance: 1200, expectedDistance: 1200 },
    { mode: "daily-run", targetDistance: 900, expectedDistance: 900 },
    { mode: "hardcore", targetDistance: 0, expectedDistance: 600 },
  ];

  for (const { mode, targetDistance, expectedDistance } of modes) {
    const engine = new GlitchRunEngine(createRunnerConfig(mode, 0xdecafbad, targetDistance));
    advanceRunnerSafely(engine, expectedDistance);
    const state = engine.getState();

    assert.equal(state.alive, true, `${mode} should remain survivable`);
    assert.ok(state.distance >= expectedDistance, `${mode} should reach its expected distance`);
    assert.equal(state.complete, targetDistance > 0, `${mode} should finish only when it has a target`);
    if (targetDistance > 0) assert.equal(state.distance, targetDistance);
  }
});
