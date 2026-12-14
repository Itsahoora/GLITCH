import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Crown,
  DoorOpen,
  Footprints,
  Layers3,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Rewind,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { formatClock } from "@/lib/format";
import { usePlayerStore } from "@/store/playerStore";
import { audio } from "@/services/audio";
import { REWIND_LEVELS } from "./levels.ts";
import { REWIND_TICK_MS, RewindEngine } from "./engine.ts";
import { drawRewindFrame } from "./render.ts";
import type { RewindInput, RewindMode } from "./types.ts";
import "./rewind.css";

type ScreenPhase = "mode-select" | "level-select" | "briefing" | "playing" | "paused" | "result";

interface HudState {
  elapsedMs: number;
  collected: number;
  totalFragments: number;
  deaths: number;
  echoesUsed: number;
  remainingEchoes: number | null;
  message: string;
  rewinding: boolean;
}

interface RunOutcome extends HudState {
  completed: boolean;
  score: number;
  levelIndex: number;
}

const REWIND_MODES: Array<{
  id: RewindMode;
  name: string;
  icon: typeof Rewind;
  description: string;
  objective: string;
  rule: string;
}> = [
  {
    id: "campaign",
    name: "CAMPAIGN",
    icon: Layers3,
    description: "Restore eight corrupted rooms, learning each temporal system as the route unfolds.",
    objective: "Clear rooms in order and unlock the full archive.",
    rule: "Checkpoints persist inside a room; your best clear time is saved.",
  },
  {
    id: "time-trial",
    name: "TIME TRIAL",
    icon: Clock3,
    description: "Solve any unlocked room against a live clock. Rewinding restores the room, not your time.",
    objective: "Reach the portal with the fastest clean route.",
    rule: "The timer runs during rewind and pauses with the game.",
  },
  {
    id: "echo-challenge",
    name: "ECHO CHALLENGE",
    icon: Sparkles,
    description: "Solve rooms with a strict reserve of temporal echoes.",
    objective: "Complete the room with no more than three echoes.",
    rule: "Every deployed echo spends one charge; a restart restores the reserve.",
  },
];

const EMPTY_INPUT: RewindInput = {
  left: false,
  right: false,
  jump: false,
  rewind: false,
  createEcho: false,
};

function getModeLabel(mode: RewindMode): string {
  return REWIND_MODES.find((entry) => entry.id === mode)?.name ?? "CAMPAIGN";
}

function getScore(mode: RewindMode, elapsedMs: number, deaths: number, fragments: number, echoesUsed: number): number {
  const base = mode === "time-trial" ? 30_000 : mode === "echo-challenge" ? 24_000 : 20_000;
  return Math.max(0, Math.round(base + fragments * 1_200 - elapsedMs / 8 - deaths * 1_000 - echoesUsed * 650));
}

export function RewindGame() {
  useDocumentTitle("REWIND — GLITCH");
  const navigate = useNavigate();
  const progress = usePlayerStore((state) => state.rewind);
  const recordRun = usePlayerStore((state) => state.recordRewindRun);
  const [phase, setPhase] = useState<ScreenPhase>("mode-select");
  const [mode, setMode] = useState<RewindMode>("campaign");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [hud, setHud] = useState<HudState>({
    elapsedMs: 0,
    collected: 0,
    totalFragments: 0,
    deaths: 0,
    echoesUsed: 0,
    remainingEchoes: null,
    message: "",
    rewinding: false,
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<RewindEngine | null>(null);
  const inputRef = useRef<RewindInput>({ ...EMPTY_INPUT });
  const finishGuard = useRef(false);
  const modeDef = REWIND_MODES.find((item) => item.id === mode) ?? REWIND_MODES[0];
  const level = REWIND_LEVELS[selectedIndex] ?? REWIND_LEVELS[0];
  const furthestUnlocked = Math.min(progress.furthestUnlocked, REWIND_LEVELS.length - 1);
  const currentBest = progress.bestTimes[`${mode}:${level.id}`];

  const leaveGame = useCallback(() => {
    inputRef.current = { ...EMPTY_INPUT };
    navigate("/library");
  }, [navigate]);

  const startLevel = useCallback((index: number) => {
    const safeIndex = Math.max(0, Math.min(REWIND_LEVELS.length - 1, index));
    const selectedLevel = REWIND_LEVELS[safeIndex];
    engineRef.current = new RewindEngine(selectedLevel, mode);
    inputRef.current = { ...EMPTY_INPUT };
    finishGuard.current = false;
    setSelectedIndex(safeIndex);
    setOutcome(null);
    setHud({
      elapsedMs: 0,
      collected: 0,
      totalFragments: selectedLevel.fragments.length,
      deaths: 0,
      echoesUsed: 0,
      remainingEchoes: mode === "echo-challenge" ? 3 : null,
      message: "",
      rewinding: false,
    });
    setPhase("playing");
    audio.sfx("click");
  }, [mode]);

  const completeRun = useCallback((engine: RewindEngine) => {
    if (finishGuard.current) return;
    finishGuard.current = true;
    const state = engine.getState();
    const elapsedMs = engine.getElapsedMs();
    const score = getScore(mode, elapsedMs, state.deaths, state.collectedFragments.length, state.echoesUsed);
    const result = {
      mode,
      levelId: level.id,
      levelIndex: selectedIndex,
      timeMs: Math.round(elapsedMs),
      score,
      deaths: state.deaths,
      fragments: state.collectedFragments.length,
      completed: true,
    };
    recordRun(result);
    setOutcome({
      elapsedMs,
      collected: state.collectedFragments.length,
      totalFragments: level.fragments.length,
      deaths: state.deaths,
      echoesUsed: state.echoesUsed,
      remainingEchoes: engine.getRemainingEchoes(),
      message: "",
      rewinding: false,
      completed: true,
      score,
      levelIndex: selectedIndex,
    });
    setPhase("result");
    audio.sfx("win");
  }, [level, mode, recordRun, selectedIndex]);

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
    let previousDeaths = engine.getState().deaths;
    let previousEchoes = engine.getState().echoesUsed;
    let rewindSoundPlayed = false;

    const draw = () => {
      const state = engine.getState();
      drawRewindFrame(
        context,
        level,
        state,
        engine.getEchoPose(),
        engine.getMessage(),
        Boolean(inputRef.current.rewind),
      );
      if (hudTicks >= 6) {
        setHud({
          elapsedMs: engine.getElapsedMs(),
          collected: state.collectedFragments.length,
          totalFragments: level.fragments.length,
          deaths: state.deaths,
          echoesUsed: state.echoesUsed,
          remainingEchoes: engine.getRemainingEchoes(),
          message: engine.getMessage(),
          rewinding: Boolean(inputRef.current.rewind),
        });
        hudTicks = 0;
      }
    };

    const loop = (now: number) => {
      accumulator += Math.min(120, now - lastTime);
      lastTime = now;
      while (accumulator >= REWIND_TICK_MS) {
        const input = { ...inputRef.current };
        inputRef.current.jump = false;
        inputRef.current.createEcho = false;
        engine.step(input);
        accumulator -= REWIND_TICK_MS;
        hudTicks += 1;
        if (input.rewind && !rewindSoundPlayed) {
          audio.sfx("rewind");
          rewindSoundPlayed = true;
        } else if (!input.rewind) {
          rewindSoundPlayed = false;
        }
        const state = engine.getState();
        if (state.deaths > previousDeaths) {
          audio.sfx("death");
          previousDeaths = state.deaths;
        }
        if (state.echoesUsed > previousEchoes) {
          audio.sfx("echo");
          previousEchoes = state.echoesUsed;
        }
        if (state.complete) {
          completeRun(engine);
          break;
        }
      }
      draw();
      if (!engine.getState().complete) frameId = requestAnimationFrame(loop);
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
        inputRef.current.left = true;
      } else if (key === "d" || key === "arrowright") {
        event.preventDefault();
        inputRef.current.right = true;
      } else if (key === " " || key === "w" || key === "arrowup") {
        event.preventDefault();
        if (!event.repeat) inputRef.current.jump = true;
      } else if (key === "r") {
        event.preventDefault();
        inputRef.current.rewind = true;
      } else if (key === "e") {
        event.preventDefault();
        if (!event.repeat) inputRef.current.createEcho = true;
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "a" || key === "arrowleft") inputRef.current.left = false;
      if (key === "d" || key === "arrowright") inputRef.current.right = false;
      if (key === "r") inputRef.current.rewind = false;
    };
    const suspend = () => {
      inputRef.current = { ...EMPTY_INPUT };
      setPhase("paused");
    };
    const visibilityChange = () => {
      if (document.visibilityState === "hidden") suspend();
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", suspend);
    document.addEventListener("visibilitychange", visibilityChange);
    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", suspend);
      document.removeEventListener("visibilitychange", visibilityChange);
    };
  }, [completeRun, level, phase]);

  const setTouchInput = (key: "left" | "right" | "rewind", pressed: boolean) => {
    inputRef.current[key] = pressed;
  };

  const handleTouchStart = (event: PointerEvent<HTMLButtonElement>, action: "left" | "right" | "jump" | "rewind" | "echo") => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (action === "jump") inputRef.current.jump = true;
    else if (action === "echo") inputRef.current.createEcho = true;
    else setTouchInput(action, true);
  };

  const handleTouchEnd = (event: PointerEvent<HTMLButtonElement>, action: "left" | "right" | "rewind" | "jump" | "echo") => {
    event.preventDefault();
    if (action === "left" || action === "right" || action === "rewind") setTouchInput(action, false);
  };

  const chooseLevel = (index: number) => {
    setSelectedIndex(index);
    setPhase("briefing");
  };

  const selectNextLevel = () => {
    const next = outcome ? outcome.levelIndex + 1 : selectedIndex + 1;
    if (next < REWIND_LEVELS.length && (mode !== "campaign" || next <= furthestUnlocked)) {
      chooseLevel(next);
    } else {
      setPhase("level-select");
    }
  };

  return (
    <main className="rewind-game" style={{ "--rw-accent": "var(--secondary)" } as CSSProperties}>
      <header className="rewind-topbar">
        <button type="button" className="rewind-brand" onClick={leaveGame} aria-label="Return to library">
          <span className="rewind-brand__mark"><Rewind aria-hidden="true" /></span>
          <span><strong>REWIND</strong><small>GLITCH / EXPERIMENT 002</small></span>
        </button>
        <span className="rewind-topbar__signal"><i /> CAUSALITY BUFFER ONLINE</span>
        {phase === "playing" ? (
          <Button variant="ghost" size="sm" onClick={() => {
            inputRef.current = { ...EMPTY_INPUT };
            setPhase("paused");
          }}>
            <Pause aria-hidden="true" /> Pause
          </Button>
        ) : phase === "mode-select" || phase === "level-select" ? (
          <Button variant="quiet" size="sm" onClick={leaveGame}><X aria-hidden="true" /> Exit</Button>
        ) : null}
      </header>

      <div className={`rewind-stage ${phase === "playing" ? "is-playing" : ""}`}>
        <canvas
          ref={canvasRef}
          className="rewind-canvas"
          width={960}
          height={540}
          aria-label="REWIND puzzle platform game"
        />
        {phase === "playing" ? (
          <>
            <section className="rewind-hud" aria-label="Run status">
              <div><span>ROOM</span><strong>{String(selectedIndex + 1).padStart(2, "0")} / 08</strong></div>
              <div><span>MODE</span><strong>{getModeLabel(mode)}</strong></div>
              <div><span>TIME</span><strong>{formatClock(hud.elapsedMs)}</strong></div>
              <div><span>FRAGMENTS</span><strong>{hud.collected} / {hud.totalFragments}</strong></div>
              <div><span>RESETS</span><strong>{hud.deaths}</strong></div>
              <div><span>ECHOES</span><strong>{hud.remainingEchoes === null ? hud.echoesUsed : `${hud.remainingEchoes} LEFT`}</strong></div>
            </section>
            <div className="rewind-controls-hint">
              <span><kbd>A</kbd><kbd>D</kbd> move</span>
              <span><kbd>SPACE</kbd> jump</span>
              <span><kbd>R</kbd> rewind</span>
              <span><kbd>E</kbd> echo</span>
            </div>
            <div className="rewind-touch-controls" aria-label="Touch controls">
              <button type="button" aria-label="Move left" onPointerDown={(event) => handleTouchStart(event, "left")} onPointerUp={(event) => handleTouchEnd(event, "left")} onPointerCancel={(event) => handleTouchEnd(event, "left")}><ArrowLeft aria-hidden="true" /></button>
              <button type="button" aria-label="Move right" onPointerDown={(event) => handleTouchStart(event, "right")} onPointerUp={(event) => handleTouchEnd(event, "right")} onPointerCancel={(event) => handleTouchEnd(event, "right")}><ArrowRight aria-hidden="true" /></button>
              <button type="button" aria-label="Jump" onPointerDown={(event) => handleTouchStart(event, "jump")} onPointerUp={(event) => handleTouchEnd(event, "jump")}><Footprints aria-hidden="true" /></button>
              <button type="button" aria-label="Rewind time" onPointerDown={(event) => handleTouchStart(event, "rewind")} onPointerUp={(event) => handleTouchEnd(event, "rewind")} onPointerCancel={(event) => handleTouchEnd(event, "rewind")}><Rewind aria-hidden="true" /></button>
              <button type="button" aria-label="Create temporal echo" onPointerDown={(event) => handleTouchStart(event, "echo")} onPointerUp={(event) => handleTouchEnd(event, "echo")}><Sparkles aria-hidden="true" /></button>
            </div>
          </>
        ) : null}
      </div>

      {phase !== "playing" ? (
        <div className="rewind-overlay">
          <section className={`rewind-panel ${phase === "mode-select" ? "rewind-panel--wide" : ""}`} role="dialog" aria-modal="true">
            {phase === "mode-select" ? (
              <>
                <div className="rewind-panel__eyebrow">Experiment 002 / causal anomaly</div>
                <h1>TIME IS YOUR TOOL.</h1>
                <p className="rewind-panel__intro">Record a route, pull time backward, and leave an echo to hold the world in place.</p>
                <div className="rewind-mode-grid">
                  {REWIND_MODES.map((entry) => {
                    const Icon = entry.icon;
                    const selected = mode === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        className={`rewind-mode-card ${selected ? "is-selected" : ""}`}
                        onClick={() => setMode(entry.id)}
                        aria-pressed={selected}
                      >
                        <Icon aria-hidden="true" />
                        <strong>{entry.name}</strong>
                        <span>{entry.description}</span>
                      </button>
                    );
                  })}
                </div>
                <aside className="rewind-brief">
                  <div className="rewind-brief__copy">
                    <span>OBJECTIVE</span><p>{modeDef.objective}</p>
                  </div>
                  <div className="rewind-brief__copy">
                    <span>RULE</span><p>{modeDef.rule}</p>
                  </div>
                  <div className="rewind-brief__copy">
                    <span>RECORD</span>
                    <p>{progress.bestTimes[`${mode}:${level.id}`] ? formatClock(progress.bestTimes[`${mode}:${level.id}`]) : "No clear recorded"}</p>
                  </div>
                </aside>
                <div className="rewind-panel__actions">
                  <Button variant="primary" size="lg" onClick={() => {
                    setSelectedIndex(mode === "campaign" ? Math.min(progress.furthestUnlocked, REWIND_LEVELS.length - 1) : 0);
                    setPhase("level-select");
                    audio.sfx("click");
                  }}>
                    Choose a room <ArrowRight aria-hidden="true" />
                  </Button>
                  <Button variant="quiet" onClick={leaveGame}><ArrowLeft aria-hidden="true" /> Library</Button>
                </div>
              </>
            ) : null}

            {phase === "level-select" ? (
              <>
                <div className="rewind-panel__topline">
                  <button type="button" className="rewind-text-button" onClick={() => setPhase("mode-select")}><ArrowLeft aria-hidden="true" /> Protocols</button>
                  <span>{getModeLabel(mode)}</span>
                </div>
                <h2>ROOM SELECT</h2>
                <p className="rewind-panel__intro">
                  {mode === "campaign"
                    ? `${progress.campaignCompletedLevels.length} rooms restored. Clear the current room to unlock the next.`
                    : "Choose any room. Each attempt starts with a clean timeline."}
                </p>
                <div className="rewind-level-grid">
                  {REWIND_LEVELS.map((entry, index) => {
                    const locked = mode === "campaign" && index > furthestUnlocked;
                    const cleared = mode === "campaign"
                      ? progress.campaignCompletedLevels.includes(entry.id)
                      : Boolean(progress.bestTimes[`${mode}:${entry.id}`]);
                    const best = progress.bestTimes[`${mode}:${entry.id}`];
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        className={`rewind-level-card ${index === selectedIndex ? "is-selected" : ""}`}
                        disabled={locked}
                        onClick={() => chooseLevel(index)}
                      >
                        <span className="rewind-level-card__index">{String(index + 1).padStart(2, "0")}</span>
                        {locked ? <Lock aria-hidden="true" /> : cleared ? <Check aria-hidden="true" /> : <DoorOpen aria-hidden="true" />}
                        <strong>{entry.name}</strong>
                        <small>{best ? `BEST ${formatClock(best)}` : locked ? "LOCKED" : "NOT CLEARED"}</small>
                      </button>
                    );
                  })}
                </div>
                <div className="rewind-panel__actions">
                  <Button variant="primary" size="lg" onClick={() => chooseLevel(selectedIndex)}>
                    Brief this room <ArrowRight aria-hidden="true" />
                  </Button>
                  <Button variant="quiet" onClick={leaveGame}><ArrowLeft aria-hidden="true" /> Library</Button>
                </div>
              </>
            ) : null}

            {phase === "briefing" ? (
              <>
                <div className="rewind-panel__topline">
                  <button type="button" className="rewind-text-button" onClick={() => setPhase("level-select")}><ArrowLeft aria-hidden="true" /> Room select</button>
                  <span>ROOM {String(selectedIndex + 1).padStart(2, "0")} / 08</span>
                </div>
                <div className="rewind-briefing">
                  <div className="rewind-briefing__icon"><Rewind aria-hidden="true" /></div>
                  <div><span>{getModeLabel(mode)}</span><h2>{level.name}</h2><p>{level.briefing}</p></div>
                </div>
                <div className="rewind-brief rewind-brief--single">
                  <div className="rewind-brief__copy"><span>OBJECTIVE</span><p>{modeDef.objective}</p></div>
                  <div className="rewind-brief__copy"><span>ROOM RULE</span><p>{modeDef.rule}</p></div>
                  <div className="rewind-brief__copy"><span>CONTROLS</span><p>A/D move · SPACE jump · hold R rewind · E deploy echo</p></div>
                </div>
                {currentBest ? <p className="rewind-record-line"><Crown aria-hidden="true" /> Personal best {formatClock(currentBest)}</p> : null}
                <div className="rewind-panel__actions">
                  <Button variant="primary" size="lg" onClick={() => startLevel(selectedIndex)}><Play aria-hidden="true" /> Start room</Button>
                  <Button variant="quiet" onClick={() => setPhase("level-select")}><ArrowLeft aria-hidden="true" /> Back</Button>
                </div>
              </>
            ) : null}

            {phase === "paused" ? (
              <>
                <div className="rewind-panel__eyebrow">Timeline suspended / {getModeLabel(mode)}</div>
                <h2>PAUSED</h2>
                <p className="rewind-panel__intro">Room {String(selectedIndex + 1).padStart(2, "0")} · {level.name}. The simulation is frozen.</p>
                <div className="rewind-readouts">
                  <div><span>TIME</span><strong>{formatClock(hud.elapsedMs)}</strong></div>
                  <div><span>FRAGMENTS</span><strong>{hud.collected}/{hud.totalFragments}</strong></div>
                  <div><span>RESETS</span><strong>{hud.deaths}</strong></div>
                  <div><span>ECHOES</span><strong>{hud.echoesUsed}</strong></div>
                </div>
                <div className="rewind-panel__actions">
                  <Button variant="primary" size="lg" onClick={() => setPhase("playing")}><Play aria-hidden="true" /> Resume</Button>
                  <Button variant="ghost" onClick={() => startLevel(selectedIndex)}><RotateCcw aria-hidden="true" /> Restart room</Button>
                  <Button variant="quiet" onClick={leaveGame}><ArrowLeft aria-hidden="true" /> Exit</Button>
                </div>
              </>
            ) : null}

            {phase === "result" && outcome ? (
              <>
                <div className="rewind-panel__eyebrow">{outcome.completed ? "Timeline restored" : "Signal lost"}</div>
                <h2>{outcome.completed ? "ROOM CLEARED" : "RUN ENDED"}</h2>
                <p className="rewind-panel__intro">{level.name} · {getModeLabel(mode)}</p>
                <div className="rewind-results">
                  <div><span>TIME</span><strong>{formatClock(outcome.elapsedMs)}</strong></div>
                  <div><span>SCORE</span><strong>{outcome.score.toLocaleString()}</strong></div>
                  <div><span>FRAGMENTS</span><strong>{outcome.collected}/{outcome.totalFragments}</strong></div>
                  <div><span>RESETS</span><strong>{outcome.deaths}</strong></div>
                  <div><span>ECHOES USED</span><strong>{outcome.echoesUsed}</strong></div>
                </div>
                <div className="rewind-panel__actions">
                  {mode === "campaign" && selectedIndex < REWIND_LEVELS.length - 1 && selectedIndex + 1 <= furthestUnlocked ? (
                    <Button variant="primary" size="lg" onClick={selectNextLevel}>Next room <ArrowRight aria-hidden="true" /></Button>
                  ) : null}
                  <Button variant="primary" size="lg" onClick={() => startLevel(selectedIndex)}><RotateCcw aria-hidden="true" /> Retry</Button>
                  <Button variant="ghost" onClick={() => setPhase("level-select")}><Layers3 aria-hidden="true" /> Room select</Button>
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
