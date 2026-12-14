import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Gauge,
  HardDrive,
  Play,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePlayerStore } from "@/store/playerStore";
import { audio } from "@/services/audio";
import {
  DAILY_TARGET,
  DISTANCE_TARGET,
  GlitchRunEngine,
  RUNNER_TICK_MS,
  createRunnerConfig,
  type RunnerInput,
} from "./engine.ts";
import { drawRunnerFrame } from "./render.ts";
import { getDailyRunKey, hashRunnerSeed } from "./generator.ts";
import type { GlitchRunMode } from "./types.ts";
import "./glitch-run.css";

type GamePhase = "mode-select" | "playing" | "paused" | "result";

interface RunnerHud {
  distance: number;
  score: number;
  fragments: number;
  speed: number;
  mode: GlitchRunMode;
}

interface RunOutcome extends RunnerHud {
  completed: boolean;
  reason: string;
  dayKey?: string;
}

const MODES: Array<{
  id: GlitchRunMode;
  title: string;
  icon: typeof Gauge;
  description: string;
  objective: string;
  rules: string;
}> = [
  {
    id: "endless",
    title: "ENDLESS",
    icon: Gauge,
    description: "Run as far as the collapsing grid allows. Speed and obstacle density climb continuously.",
    objective: "Survive and set a new distance record.",
    rules: "One impact ends the run. Collect fragments to raise your score.",
  },
  {
    id: "distance-challenge",
    title: "DISTANCE CHALLENGE",
    icon: ArrowRight,
    description: "Push through a fixed 1,200-metre route with a clear finish line.",
    objective: `Reach ${DISTANCE_TARGET.toLocaleString()} metres alive.`,
    rules: "Start a new run for a fresh seed; retry keeps the current seed.",
  },
  {
    id: "daily-run",
    title: "DAILY RUN",
    icon: CalendarDays,
    description: "Everyone gets the same 900-metre track for the current UTC day.",
    objective: `Finish today's ${DAILY_TARGET}-metre seed.`,
    rules: "The seed changes at 00:00 UTC; today's best is stored separately.",
  },
  {
    id: "hardcore",
    title: "HARDCORE",
    icon: ShieldAlert,
    description: "A faster start and sharper speed ramp leave less time to read each obstacle.",
    objective: "Outlast the standard runner under severe conditions.",
    rules: "The track is 38% faster than Endless and every collision is final.",
  },
];

const INITIAL_HUD: RunnerHud = {
  distance: 0,
  score: 0,
  fragments: 0,
  speed: 0,
  mode: "endless",
};

const EMPTY_INPUT: RunnerInput = { laneDelta: 0, jump: false, slide: false };

function getModeTitle(mode: GlitchRunMode): string {
  return MODES.find((item) => item.id === mode)?.title ?? "ENDLESS";
}

function randomSeed(): number {
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  }
  return Date.now() >>> 0;
}

export function GlitchRunGame() {
  useDocumentTitle("GLITCH RUN — GLITCH");
  const navigate = useNavigate();
  const progress = usePlayerStore((state) => state.glitchRun);
  const recordRun = usePlayerStore((state) => state.recordGlitchRun);
  const [phase, setPhase] = useState<GamePhase>("mode-select");
  const [mode, setMode] = useState<GlitchRunMode>("endless");
  const [hud, setHud] = useState<RunnerHud>(INITIAL_HUD);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GlitchRunEngine | null>(null);
  const inputRef = useRef<RunnerInput>({ ...EMPTY_INPUT });
  const finishGuard = useRef(false);
  const runDayKeyRef = useRef<string | undefined>(undefined);
  const modeDef = MODES.find((entry) => entry.id === mode) ?? MODES[0];
  const dailyKey = mode === "daily-run" ? getDailyRunKey() : undefined;
  const modeBest = progress.modeBestRecords[mode];
  const dailyBest = dailyKey ? progress.dailyRecords[dailyKey] : undefined;

  const leaveGame = useCallback(() => {
    inputRef.current = { ...EMPTY_INPUT };
    navigate("/library");
  }, [navigate]);

  const startRun = useCallback((runMode: GlitchRunMode, seedOverride?: number) => {
    const runDay = runMode === "daily-run"
      ? seedOverride !== undefined
        ? runDayKeyRef.current ?? getDailyRunKey()
        : getDailyRunKey()
      : undefined;
    runDayKeyRef.current = runDay;
    const seed = runMode === "daily-run"
      ? seedOverride ?? hashRunnerSeed(`glitch-run:${runDay}`)
      : seedOverride ?? randomSeed();
    const target = runMode === "distance-challenge"
      ? DISTANCE_TARGET
      : runMode === "daily-run"
        ? DAILY_TARGET
        : 0;
    const engine = new GlitchRunEngine(createRunnerConfig(runMode, seed, target));
    engineRef.current = engine;
    inputRef.current = { ...EMPTY_INPUT };
    finishGuard.current = false;
    setOutcome(null);
    setHud({ ...INITIAL_HUD, mode: runMode, speed: engine.getSpeed() });
    setPhase("playing");
    audio.sfx("click");
  }, []);

  const finishRun = useCallback((engine: GlitchRunEngine, completed: boolean) => {
    if (finishGuard.current) return;
    finishGuard.current = true;
    const state = engine.getState();
    const resultDayKey = runDayKeyRef.current;
    const result = {
      mode,
      distance: Math.floor(state.distance),
      score: state.score,
      fragments: state.fragments,
      ...(resultDayKey ? { dayKey: resultDayKey } : {}),
    };
    recordRun(result);
    setOutcome({
      distance: state.distance,
      score: state.score,
      fragments: state.fragments,
      speed: engine.getSpeed(),
      mode,
      completed,
      reason: state.crashReason,
      ...(resultDayKey ? { dayKey: resultDayKey } : {}),
    });
    inputRef.current = { ...EMPTY_INPUT };
    setPhase("result");
    audio.sfx(completed ? "win" : "crash");
  }, [mode, recordRun]);

  useEffect(() => {
    if (phase !== "playing") return;
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !engine) return;

    let frameId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudTicks = 0;
    let previousFragments = engine.getState().fragments;

    const draw = () => {
      const state = engine.getState();
      drawRunnerFrame(
        context,
        state,
        engine.getVisibleSections(),
        engine.getCurrentModifier(),
        engine.getUpcomingModifier(),
        mode,
      );
      if (hudTicks >= 6) {
        setHud({
          distance: state.distance,
          score: state.score,
          fragments: state.fragments,
          speed: engine.getSpeed(),
          mode,
        });
        hudTicks = 0;
      }
    };

    const loop = (now: number) => {
      accumulator += Math.min(120, now - lastTime);
      lastTime = now;
      while (accumulator >= RUNNER_TICK_MS) {
        const input = { ...inputRef.current };
        inputRef.current.jump = false;
        inputRef.current.slide = false;
        inputRef.current.laneDelta = 0;
        engine.step(input);
        accumulator -= RUNNER_TICK_MS;
        hudTicks += 1;
        if (input.laneDelta !== 0) audio.sfx("lane");
        if (input.jump) audio.sfx("jump");
        if (input.slide) audio.sfx("slide");
        const state = engine.getState();
        if (state.fragments > previousFragments) {
          audio.sfx("fragment");
          previousFragments = state.fragments;
        }
        if (!state.alive || state.complete) {
          finishRun(engine, state.complete);
          break;
        }
      }
      draw();
      if (engine.getState().alive && !engine.getState().complete) frameId = requestAnimationFrame(loop);
    };

    const keyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "escape") {
        event.preventDefault();
        inputRef.current = { ...EMPTY_INPUT };
        setPhase("paused");
        return;
      }
      if (key === "a" || key === "arrowleft") {
        event.preventDefault();
        if (!event.repeat) inputRef.current.laneDelta = -1;
      } else if (key === "d" || key === "arrowright") {
        event.preventDefault();
        if (!event.repeat) inputRef.current.laneDelta = 1;
      } else if (key === "w" || key === "arrowup" || key === " ") {
        event.preventDefault();
        if (!event.repeat) inputRef.current.jump = true;
      } else if (key === "s" || key === "arrowdown") {
        event.preventDefault();
        if (!event.repeat) inputRef.current.slide = true;
      }
    };
    const suspend = () => {
      inputRef.current = { ...EMPTY_INPUT };
      setPhase("paused");
    };
    const visibilityChange = () => {
      if (document.visibilityState === "hidden") suspend();
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("blur", suspend);
    document.addEventListener("visibilitychange", visibilityChange);
    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("blur", suspend);
      document.removeEventListener("visibilitychange", visibilityChange);
    };
  }, [finishRun, mode, phase]);

  const startTouchAction = (
    event: PointerEvent<HTMLButtonElement>,
    action: "left" | "right" | "jump" | "slide",
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (action === "left") inputRef.current.laneDelta = -1;
    else if (action === "right") inputRef.current.laneDelta = 1;
    else if (action === "jump") inputRef.current.jump = true;
    else inputRef.current.slide = true;
  };

  const selectedRecord = mode === "daily-run" ? dailyBest : modeBest;

  return (
    <main className="glitch-run-game" style={{ "--run-accent": "var(--accent)" } as CSSProperties}>
      <header className="glitch-run-topbar">
        <button type="button" className="glitch-run-brand" onClick={leaveGame} aria-label="Return to library">
          <span className="glitch-run-brand__mark"><Gauge aria-hidden="true" /></span>
          <span><strong>GLITCH RUN</strong><small>GLITCH / EXPERIMENT 003</small></span>
        </button>
        <span className="glitch-run-topbar__signal"><i /> REALITY INSTABILITY RISING</span>
        {phase === "playing" ? (
          <Button variant="ghost" size="sm" onClick={() => {
            inputRef.current = { ...EMPTY_INPUT };
            setPhase("paused");
          }}>Pause</Button>
        ) : phase === "mode-select" ? (
          <Button variant="quiet" size="sm" onClick={leaveGame}><X aria-hidden="true" /> Exit</Button>
        ) : null}
      </header>

      <section className={`glitch-run-stage ${phase === "playing" ? "is-playing" : ""}`}>
        <canvas
          ref={canvasRef}
          className="glitch-run-canvas"
          width={960}
          height={540}
          aria-label="GLITCH RUN three-lane endless runner"
        />
        {phase === "playing" ? (
          <>
            <section className="glitch-run-hud" aria-label="Run status">
              <div><span>DISTANCE</span><strong>{Math.floor(hud.distance).toLocaleString()} M</strong></div>
              <div><span>SCORE</span><strong>{hud.score.toLocaleString()}</strong></div>
              <div><span>FRAGMENTS</span><strong>{hud.fragments}</strong></div>
              <div><span>SPEED</span><strong>{hud.speed.toFixed(1)} M/S</strong></div>
              <div><span>PROTOCOL</span><strong>{getModeTitle(hud.mode)}</strong></div>
            </section>
            <div className="glitch-run-key-hint">
              <span><kbd>A</kbd><kbd>D</kbd> lanes</span>
              <span><kbd>SPACE</kbd> jump</span>
              <span><kbd>S</kbd> slide</span>
            </div>
            <div className="glitch-run-touch-controls" aria-label="Touch controls">
              <button type="button" aria-label="Move to left lane" onPointerDown={(event) => startTouchAction(event, "left")}><ArrowLeft aria-hidden="true" /></button>
              <button type="button" aria-label="Jump" onPointerDown={(event) => startTouchAction(event, "jump")}><ArrowUp aria-hidden="true" /></button>
              <button type="button" aria-label="Slide" onPointerDown={(event) => startTouchAction(event, "slide")}><ArrowDown aria-hidden="true" /></button>
              <button type="button" aria-label="Move to right lane" onPointerDown={(event) => startTouchAction(event, "right")}><ArrowRight aria-hidden="true" /></button>
            </div>
          </>
        ) : null}
      </section>

      {phase !== "playing" ? (
        <div className="glitch-run-overlay">
          <section className="glitch-run-panel" role="dialog" aria-modal="true">
            {phase === "mode-select" ? (
              <>
                <div className="glitch-run-panel__eyebrow">Experiment 003 / unstable terrain</div>
                <h1>REALITY DOESN'T WAIT.</h1>
                <p className="glitch-run-panel__intro">Read the lane. Read the warning. Keep moving when the world changes its mind.</p>
                <div className="glitch-run-mode-grid">
                  {MODES.map((entry) => {
                    const Icon = entry.icon;
                    const selected = mode === entry.id;
                    const best = entry.id === "daily-run" && dailyKey
                      ? progress.dailyRecords[dailyKey]
                      : progress.modeBestRecords[entry.id];
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        className={`glitch-run-mode-card ${selected ? "is-selected" : ""}`}
                        onClick={() => setMode(entry.id)}
                        aria-pressed={selected}
                      >
                        <Icon aria-hidden="true" />
                        <strong>{entry.title}</strong>
                        <span>{entry.description}</span>
                        <small>{best?.distance ? `BEST ${Math.floor(best.distance).toLocaleString()} M` : "NO RECORD"}</small>
                      </button>
                    );
                  })}
                </div>
                <aside className="glitch-run-brief">
                  <div><span>OBJECTIVE</span><p>{modeDef.objective}</p></div>
                  <div><span>RULES</span><p>{modeDef.rules}</p></div>
                  <div><span>RECORD</span><p>{selectedRecord?.distance ? `${Math.floor(selectedRecord.distance).toLocaleString()} M · ${selectedRecord.score.toLocaleString()} PTS` : "No run recorded"}</p></div>
                </aside>
                <div className="glitch-run-instructions">
                  <span><kbd>A</kbd><kbd>D</kbd> change lanes</span>
                  <span><kbd>W</kbd> / <kbd>SPACE</kbd> jump</span>
                  <span><kbd>S</kbd> slide</span>
                </div>
                {mode === "daily-run" ? <p className="glitch-run-daily-note"><CalendarDays aria-hidden="true" /> DAILY SEED {dailyKey} · SHARED UNTIL 00:00 UTC</p> : null}
                <div className="glitch-run-panel__actions">
                  <Button variant="accent" size="lg" onClick={() => startRun(mode)}>
                    <Play aria-hidden="true" /> Start {modeDef.title}
                  </Button>
                  <Button variant="quiet" onClick={leaveGame}><ArrowLeft aria-hidden="true" /> Library</Button>
                </div>
              </>
            ) : null}

            {phase === "paused" ? (
              <>
                <div className="glitch-run-panel__eyebrow">Track frozen / {getModeTitle(mode)}</div>
                <h2>PAUSED</h2>
                <p className="glitch-run-panel__intro">The runner is safe while the simulation is suspended.</p>
                <div className="glitch-run-readouts">
                  <div><span>DISTANCE</span><strong>{Math.floor(hud.distance).toLocaleString()} M</strong></div>
                  <div><span>SCORE</span><strong>{hud.score.toLocaleString()}</strong></div>
                  <div><span>FRAGMENTS</span><strong>{hud.fragments}</strong></div>
                </div>
                <div className="glitch-run-panel__actions">
                  <Button variant="accent" size="lg" onClick={() => setPhase("playing")}><Play aria-hidden="true" /> Resume</Button>
                  <Button variant="ghost" onClick={() => startRun(mode, engineRef.current?.config.seed)}><RotateCcw aria-hidden="true" /> Restart track</Button>
                  <Button variant="quiet" onClick={leaveGame}><ArrowLeft aria-hidden="true" /> Exit</Button>
                </div>
              </>
            ) : null}

            {phase === "result" && outcome ? (
              <>
                <div className="glitch-run-panel__eyebrow">{outcome.completed ? "Target reached" : "Run terminated"} / {getModeTitle(mode)}</div>
                <h2>{outcome.completed ? "ROUTE CLEARED" : "SIGNAL LOST"}</h2>
                <p className="glitch-run-panel__intro">{outcome.completed ? `${modeDef.objective}` : outcome.reason}</p>
                <div className="glitch-run-results">
                  <div><span>DISTANCE</span><strong>{Math.floor(outcome.distance).toLocaleString()} M</strong></div>
                  <div><span>SCORE</span><strong>{outcome.score.toLocaleString()}</strong></div>
                  <div><span>FRAGMENTS</span><strong>{outcome.fragments}</strong></div>
                  <div><span>BEST</span><strong>{Math.floor(progress.modeBestRecords[mode].distance).toLocaleString()} M</strong></div>
                </div>
                {outcome.dayKey ? <p className="glitch-run-daily-note"><CalendarDays aria-hidden="true" /> DAILY SEED {outcome.dayKey}</p> : null}
                <div className="glitch-run-panel__actions">
                  <Button variant="accent" size="lg" onClick={() => startRun(mode, engineRef.current?.config.seed)}><RotateCcw aria-hidden="true" /> Retry same seed</Button>
                  <Button variant="ghost" onClick={() => setPhase("mode-select")}><HardDrive aria-hidden="true" /> Change mode</Button>
                  <Button variant="quiet" onClick={leaveGame}><ArrowLeft aria-hidden="true" /> Library</Button>
                </div>
              </>
            ) : null}
          </section>
        </div>
      ) : null}
    </main>
  );
}
