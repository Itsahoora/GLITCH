import assert from "node:assert/strict";
import test from "node:test";
import { REWIND_BUFFER_TICKS, RewindEngine } from "../src/games/rewind/engine.ts";
import { REWIND_LEVELS } from "../src/games/rewind/levels.ts";

test("movement is fixed-step and the player remains grounded", () => {
  const engine = new RewindEngine(REWIND_LEVELS[0], "campaign");

  for (let frame = 0; frame < 60; frame += 1) engine.step({ right: true });

  const state = engine.getState();
  assert.equal(state.player.x, 296);
  assert.equal(state.player.grounded, true);
  assert.equal(Math.round(engine.getElapsedMs()), 1000);
});

test("rewinding restores gameplay state but never subtracts the run clock", () => {
  const engine = new RewindEngine(REWIND_LEVELS[0], "campaign");

  for (let frame = 0; frame < 60; frame += 1) engine.step({ right: true });
  const forwardX = engine.getState().player.x;
  const forwardTime = engine.getElapsedMs();
  for (let frame = 0; frame < 20; frame += 1) engine.step({ rewind: true });

  assert.ok(engine.getState().player.x < forwardX);
  assert.ok(engine.getElapsedMs() > forwardTime);
  assert.equal(engine.getState().tick, 40);
});

test("rewind history is bounded to eight seconds and reports an empty buffer", () => {
  const engine = new RewindEngine(REWIND_LEVELS[0], "campaign");

  for (let frame = 0; frame < REWIND_BUFFER_TICKS + 20; frame += 1) engine.step({ right: true });
  for (let frame = 0; frame < REWIND_BUFFER_TICKS; frame += 1) engine.step({ rewind: true });

  assert.equal(engine.getState().tick, 20);
  engine.step({ rewind: true });
  assert.equal(engine.getState().tick, 20);
  assert.equal(engine.getMessage(), "BUFFER EMPTY");
});

test("a pressure switch opens its linked door", () => {
  const engine = new RewindEngine(REWIND_LEVELS[0], "campaign");

  for (let frame = 0; frame < 50; frame += 1) engine.step({ right: true });

  assert.equal(engine.getSwitchPressed("plate-a"), true);
  assert.equal(engine.getDoorOpen(REWIND_LEVELS[0].doors[0]), true);
});

test("an echo replays recorded positions onto a second pressure plate", () => {
  const engine = new RewindEngine(REWIND_LEVELS[2], "campaign");

  for (let frame = 0; frame < 50; frame += 1) engine.step({ right: true });
  for (let frame = 0; frame < 60; frame += 1) engine.step();
  engine.step({ createEcho: true });
  for (let frame = 0; frame < 51; frame += 1) engine.step({ right: true });

  assert.equal(engine.getSwitchPressed("plate-a"), true);
  assert.equal(engine.getState().echoesUsed, 1);
});

test("doors latch after every required plate is pressed, letting the player leave the last plate", () => {
  const level = REWIND_LEVELS[2];
  const engine = new RewindEngine(level, "campaign");

  for (let frame = 0; frame < 50; frame += 1) engine.step({ right: true });
  for (let frame = 0; frame < 60; frame += 1) engine.step();
  engine.step({ createEcho: true });
  for (let frame = 0; frame < 85; frame += 1) engine.step({ right: true });

  assert.equal(engine.getSwitchPressed("plate-a"), true);
  assert.equal(engine.getSwitchPressed("plate-b"), true);
  assert.equal(engine.getDoorOpen(level.doors[0]), true);
  for (let frame = 0; frame < 50; frame += 1) engine.step({ right: true });
  assert.equal(engine.getDoorOpen(level.doors[0]), true);
  assert.ok(engine.getState().player.x > level.doors[0].x);
});

test("timed doors stay activated after leaving their switch and follow their cycle", () => {
  const level = REWIND_LEVELS[4];
  const engine = new RewindEngine(level, "campaign");
  for (let frame = 0; frame < 63; frame += 1) engine.step({ right: true });

  assert.equal(engine.getDoorOpen(level.doors[0]), true);
  assert.ok(engine.getState().latchedDoors.includes(level.doors[0].id));
  for (let frame = 0; frame < 180; frame += 1) engine.step({ right: true });
  assert.ok(engine.getState().player.x > level.doors[0].x + level.doors[0].w);
});

test("the player is carried by a moving platform", () => {
  const level = { ...REWIND_LEVELS[3], spawn: { x: 350, y: 389.5 } };
  const engine = new RewindEngine(level, "campaign");

  engine.step();
  const platformTopAfterOneStep = engine.getState().player.y;
  assert.equal(engine.getState().player.groundedPlatformId, "memory-lift");

  engine.step();
  assert.ok(engine.getState().player.y > platformTopAfterOneStep);
  assert.equal(engine.getState().player.groundedPlatformId, "memory-lift");
});

test("the first room is completable using a replayed plate and a collected fragment", () => {
  const engine = new RewindEngine(REWIND_LEVELS[0], "campaign");
  const run = (frames, input = {}) => {
    for (let frame = 0; frame < frames; frame += 1) engine.step(input);
  };

  run(50, { right: true });
  run(45);
  engine.step({ createEcho: true });
  run(36, { right: true });
  engine.step({ right: true, jump: true });
  run(15, { right: true });
  run(110, { right: true });

  assert.equal(engine.getState().collectedFragments.length, 1);
  assert.equal(engine.getState().complete, true);
});

test("echo challenge charges are limited and restart clears run statistics", () => {
  const engine = new RewindEngine(REWIND_LEVELS[0], "echo-challenge");

  for (let frame = 0; frame < 30; frame += 1) engine.step({ right: true });
  engine.step({ createEcho: true });
  assert.equal(engine.getRemainingEchoes(), 2);
  engine.step({ rewind: true });
  assert.equal(engine.getRemainingEchoes(), 2, "rewinding must not refund a spent echo");

  engine.restart();
  assert.equal(engine.getRemainingEchoes(), 3);
  assert.equal(engine.getState().echoesUsed, 0);
  assert.equal(engine.getElapsedMs(), 0);
});

test("time trial and echo challenge both complete with their mode-specific echo rules", () => {
  for (const [mode, expectedRemaining] of [["time-trial", null], ["echo-challenge", 2]]) {
    const engine = new RewindEngine(REWIND_LEVELS[0], mode);
    const run = (frames, input = {}) => {
      for (let frame = 0; frame < frames; frame += 1) engine.step(input);
    };

    run(50, { right: true });
    run(45);
    engine.step({ createEcho: true });
    run(36, { right: true });
    engine.step({ right: true, jump: true });
    run(15, { right: true });
    run(110, { right: true });

    assert.equal(engine.getState().complete, true, `${mode} should complete the room`);
    assert.equal(engine.getState().echoesUsed, 1);
    assert.equal(engine.getRemainingEchoes(), expectedRemaining);
    assert.ok(engine.getElapsedMs() > 0);
  }
});

test("hazards recover the player at the room spawn and count the reset", () => {
  const engine = new RewindEngine(REWIND_LEVELS[1], "campaign");

  for (let frame = 0; frame < 70; frame += 1) engine.step({ right: true });

  const state = engine.getState();
  assert.ok(state.deaths > 0);
  assert.ok(state.player.x < 150);
});

test("every remaining campaign room has a death-free completion route", () => {
  const run = (engine, frames, input = {}) => {
    for (let frame = 0; frame < frames; frame += 1) engine.step(input);
  };
  const land = (engine, input = { right: true }) => {
    for (let frame = 0; frame < 90 && !engine.getState().player.grounded; frame += 1) {
      engine.step(input);
    }
    assert.equal(engine.getState().player.grounded, true, "jump should land within 90 frames");
  };

  const brokenSteps = new RewindEngine(REWIND_LEVELS[1], "campaign");
  run(brokenSteps, 1);
  run(brokenSteps, 27, { right: true });
  brokenSteps.step({ right: true, jump: true });
  land(brokenSteps);
  brokenSteps.step({ right: true, jump: true });
  land(brokenSteps);
  run(brokenSteps, 24, { right: true });
  run(brokenSteps, 80, { right: true });

  const twoPlaces = new RewindEngine(REWIND_LEVELS[2], "campaign");
  run(twoPlaces, 1);
  run(twoPlaces, 52, { right: true });
  twoPlaces.step({ createEcho: true });
  run(twoPlaces, 35, { right: true });
  twoPlaces.step({ right: true, jump: true });
  run(twoPlaces, 154, { right: true });

  const movingMemory = new RewindEngine(REWIND_LEVELS[3], "campaign");
  run(movingMemory, 1);
  run(movingMemory, 33, { right: true });
  movingMemory.step({ right: true, jump: true });
  land(movingMemory);
  run(movingMemory, 7, { right: true });
  movingMemory.step({ right: true, jump: true });
  land(movingMemory);
  run(movingMemory, 80, { right: true });

  const openWindow = new RewindEngine(REWIND_LEVELS[4], "campaign");
  run(openWindow, 1);
  run(openWindow, 70, { right: true });
  openWindow.step({ right: true, jump: true });
  land(openWindow);
  run(openWindow, 220, { right: true });

  const safeReturn = new RewindEngine(REWIND_LEVELS[5], "campaign");
  run(safeReturn, 1);
  run(safeReturn, 112, { right: true });
  safeReturn.step({ right: true, jump: true });
  land(safeReturn);
  run(safeReturn, 80, { right: true });

  const threeSignals = new RewindEngine(REWIND_LEVELS[6], "campaign");
  run(threeSignals, 1);
  run(threeSignals, 53, { right: true });
  threeSignals.step({ createEcho: true });
  threeSignals.step({ right: true, jump: true });
  land(threeSignals);
  run(threeSignals, 26, { right: true });
  run(threeSignals, 45);
  threeSignals.step({ right: true, jump: true });
  land(threeSignals);
  run(threeSignals, 100, { right: true });

  const finalCorrection = new RewindEngine(REWIND_LEVELS[7], "campaign");
  run(finalCorrection, 1);
  run(finalCorrection, 51, { right: true });
  finalCorrection.step({ right: true, jump: true });
  land(finalCorrection);
  run(finalCorrection, 9, { left: true });
  finalCorrection.step({ right: true, jump: true });
  land(finalCorrection);
  run(finalCorrection, 13, { left: true });
  finalCorrection.step({ createEcho: true });
  run(finalCorrection, 62, { right: true });
  finalCorrection.step({ right: true });
  land(finalCorrection, {});
  run(finalCorrection, 180);
  run(finalCorrection, 8, { right: true });
  finalCorrection.step({ right: true, jump: true });
  run(finalCorrection, 70, { right: true });

  for (const [level, engine] of REWIND_LEVELS.slice(1).map((level, index) => [
    level,
    [brokenSteps, twoPlaces, movingMemory, openWindow, safeReturn, threeSignals, finalCorrection][index],
  ])) {
    const state = engine.getState();
    assert.equal(state.complete, true, `${level.name} should be completable`);
    assert.equal(state.deaths, 0, `${level.name} should not require a death`);
    assert.equal(state.collectedFragments.length, level.fragments.length, `${level.name} fragments should be reachable`);
  }
});
