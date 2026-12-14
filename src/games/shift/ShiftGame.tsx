import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ShiftChamberResult } from "@/types/player";
import type { GameMode, Difficulty, ModeRunConfig, ModeRunResult } from "./types/gameModes";
import { audio } from "@/services/audio";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePlayerStore } from "@/store/playerStore";
import { useSettingsStore } from "@/store/settingsStore";
import { SHIFT_LEVELS } from "./levels/levels";
import { ShiftHUD } from "./components/ShiftHUD";
import { BriefingScreen } from "./components/BriefingScreen";
import { PauseMenu } from "./components/PauseMenu";
import { ResultScreen } from "./components/ResultScreen";
import { TouchControls } from "./components/TouchControls";
import { ModeSelectScreen } from "./components/ModeSelectScreen";
import { DifficultySelectScreen } from "./components/DifficultySelectScreen";
import { requestGravityShift } from "./systems/gravity";
import { queueJump, resetInput, setMove, type MoveDirection } from "./systems/input";
import { resetShiftRuntime, useShiftRuntime } from "./store/shiftRuntime";
import { selectChaosModifiers } from "./types/gameModes";
import { telemetry } from "./systems/telemetry";
import "./styles/shift.css";

const ShiftCanvas = lazy(() =>
  import("./components/ShiftCanvas").then(({ ShiftCanvas: Canvas }) => ({ default: Canvas })),
);

type Phase = "mode-select" | "difficulty-select" | "briefing" | "playing" | "paused" | "result";

interface Outcome {
  result: ModeRunResult;
  previousBest: number | undefined;
  isBest: boolean;
  isNewScoreBest: boolean;
  medal: "gold" | "silver" | "bronze" | "none";
}

const KEY_DIRECTIONS: Record<string, MoveDirection> = {
  w: "forward",
  arrowup: "forward",
  s: "back",
  arrowdown: "back",
  a: "left",
  arrowleft: "left",
  d: "right",
  arrowright: "right",
};

export function ShiftGame() {
  useDocumentTitle("SHIFT — GLITCH");

  const navigate = useNavigate();
  const quality = useSettingsStore((state) => state.graphicsQuality);
  const [phase, setPhase] = useState<Phase>("mode-select");
  const [mode, setMode] = useState<GameMode>("campaign");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [levelIndex, setLevelIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [runConfig, setRunConfig] = useState<ModeRunConfig | null>(null);

  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;

  const level = SHIFT_LEVELS[levelIndex];
  const paused = phase !== "playing";

  useEffect(() => {
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__shiftDebug = { runtime: useShiftRuntime, telemetry };
    }
  }, []);

  useEffect(() => {
    if (phase === "playing" && runConfig) {
      const runtime = useShiftRuntime.getState();
      runtime.reset(level);
      if (mode === "speedrun" && levelIndex === 0) {
        runtime.resetRunClock();
      }
      useShiftRuntime.getState().setChaosModifiers(runConfig.chaosModifiers ?? []);
      useShiftRuntime.getState().setMirrorMode(mode === "mirror");
      useShiftRuntime.getState().setOneLifeMode(mode === "one-life");
      resetInput();
    }
  }, [level, levelIndex, runKey, phase, runConfig, mode]);

  useEffect(() => {
    return () => {
      resetInput();
      resetShiftRuntime();
    };
  }, []);

  const exitToLibrary = useCallback(() => {
    resetInput();
    navigate("/library");
  }, [navigate]);

  const goToModeSelect = useCallback(() => {
    resetInput();
    setOutcome(null);
    setRunConfig(null);
    setPhase("mode-select");
  }, []);

  const goToDifficultySelect = useCallback((selectedMode: GameMode) => {
    resetInput();
    setMode(selectedMode);
    setOutcome(null);
    const available = usePlayerStore.getState().shift.modes[selectedMode]?.furthestUnlocked ?? 0;
    setLevelIndex(selectedMode === "speedrun" ? 0 : Math.min(available, SHIFT_LEVELS.length - 1));
    setPhase("difficulty-select");
    audio.sfx("click");
  }, []);

  const startLevel = useCallback((index: number) => {
    const safeIndex = Math.min(SHIFT_LEVELS.length - 1, Math.max(0, index));
    resetInput();
    setOutcome(null);
    setLevelIndex(safeIndex);
    if (mode === "speedrun" && safeIndex === 0) {
      useShiftRuntime.getState().resetRunClock();
    }
    setRunKey((key) => key + 1);
    setPhase("playing");
    audio.sfx("click");
  }, []);

  const restartLevel = useCallback(() => {
    startLevel(level.index);
  }, [level.index, startLevel]);

  const goToBriefing = useCallback((index: number) => {
    resetInput();
    setOutcome(null);
    setLevelIndex(Math.min(SHIFT_LEVELS.length - 1, Math.max(0, index)));
    setPhase("briefing");
  }, []);

  const togglePause = useCallback(() => {
    resetInput();
    setPhase((current) => (current === "playing" ? "paused" : current === "paused" ? "playing" : current));
  }, []);

  const handleComplete = useCallback((result: ShiftChamberResult) => {
    const state = usePlayerStore.getState();
    const modeProgress = state.shift.modes[mode];
    const previousBest = modeProgress?.bestTimes[result.levelId] ?? state.shift.bestTimes[result.levelId];
    const previousScore = modeProgress?.bestScores[result.levelId];

    // Create mode-aware result
    const modeResult: ModeRunResult = {
      ...result,
      chamberCount: result.chamberCount,
      totalFragments: result.totalFragments ?? level.fragments.length,
      mode,
      difficulty,
      isBest: !previousBest || previousBest <= 0 || result.timeMs < previousBest,
      previousBest,
      completed: true,
    };

    state.completeShiftChamber(modeResult);
    if (mode === "speedrun" && result.levelIndex === SHIFT_LEVELS.length - 1) {
      state.recordSpeedrunBest(
        Math.round(useShiftRuntime.getState().totalElapsedMs),
      );
    }

    const updatedState = usePlayerStore.getState();
    const updatedModeProgress = updatedState.shift.modes[mode];
    const isNewScoreBest = !previousScore || (updatedModeProgress.bestScores[result.levelId] ?? 0) > previousScore;
    const medal = updatedModeProgress.medals[result.levelId] ?? "none";
    const stars = updatedModeProgress.stars?.[result.levelId] ?? 1;
    const finalResult: ModeRunResult = {
      ...modeResult,
      medal,
      stars,
      score: updatedModeProgress.bestScores[result.levelId] ?? modeResult.score,
    };

    resetInput();
    setOutcome({
      result: finalResult,
      previousBest,
      isBest: modeResult.isBest,
      isNewScoreBest,
      medal,
    });
    setPhase("result");
  }, [mode, difficulty]);

  const handleFailure = useCallback((result: ShiftChamberResult) => {
    resetInput();
    const runtime = useShiftRuntime.getState();
    const failedResult: ModeRunResult = {
      ...result,
      chamberCount: result.chamberCount,
      totalFragments: result.totalFragments ?? level.fragments.length,
      mode,
      difficulty,
      isBest: false,
      previousBest: undefined,
      completed: false,
      medal: "none",
    };
    runtime.setAlive(false);
    setOutcome({
      result: failedResult,
      previousBest: undefined,
      isBest: false,
      isNewScoreBest: false,
      medal: "none",
    });
    setPhase("result");
  }, [mode, difficulty, level.fragments.length]);

  // Build run config when starting a level
  const buildRunConfig = useCallback((index: number, selectedDifficulty: Difficulty = difficulty): ModeRunConfig => {
    return {
      gameId: "shift",
      mode,
      difficulty: selectedDifficulty,
      levelId: SHIFT_LEVELS[index].id,
      levelIndex: index,
      totalLevels: SHIFT_LEVELS.length,
      isContinuation: false,
      parTimeMs: 60_000, // 60 seconds par time
      medalThresholds: { gold: 0, silver: 2, bronze: 5 },
      survivalTargetMs:
        mode === "survival"
          ? selectedDifficulty === "easy" ? 60_000 : selectedDifficulty === "normal" ? 90_000 : 120_000
          : undefined,
      chaosModifiers:
        mode === "chaos"
          ? selectChaosModifiers(selectedDifficulty, Date.now() ^ ((index + 1) * 2654435761))
          : undefined,
    };
  }, [mode, difficulty]);

  useEffect(() => {
    if (phase === "playing" && !runConfig) {
      const config = buildRunConfig(levelIndex);
      setRunConfig(config);
    }
  }, [phase, levelIndex, buildRunConfig]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }

      const key = event.key.toLowerCase();
      const currentPhase = phaseRef.current;

      if (currentPhase === "mode-select") {
        if (target?.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
        if (key === "escape") {
          event.preventDefault();
          exitToLibrary();
        }
        return;
      }

      if (currentPhase === "difficulty-select") {
        if (target?.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
        if (key === "escape") {
          event.preventDefault();
          goToModeSelect();
        }
        return;
      }

      if (currentPhase === "briefing") {
        if (target?.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
        if (key === "enter") {
          event.preventDefault();
          startLevel(level.index);
        } else if (key === "escape") {
          event.preventDefault();
          goToDifficultySelect(mode);
        }
        return;
      }

      if (currentPhase === "result") {
        if (target?.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
        if (key === "enter") {
          event.preventDefault();
          if (outcome?.result.completed === false) {
            if (mode === "one-life") {
              startLevel(0);
            } else {
              restartLevel();
            }
            return;
          }
          if (level.index + 1 < SHIFT_LEVELS.length) {
            // Check if next level is unlocked for this mode
            const modeProgress = usePlayerStore.getState().shift.modes[mode];
            const furthestModeUnlocked = modeProgress?.furthestUnlocked ?? 0;
            if (level.index + 1 <= furthestModeUnlocked) {
              startLevel(level.index + 1);
            } else {
              // Level locked, stay on result
            }
          } else {
            restartLevel();
          }
        } else if (key === "r") {
          event.preventDefault();
          if (outcome?.result.completed === false && mode === "one-life") {
            startLevel(0);
          } else {
            restartLevel();
          }
        } else if (key === "escape") {
          event.preventDefault();
          exitToLibrary();
        }
        return;
      }

      if (key === "escape") {
        event.preventDefault();
        if (!event.repeat) togglePause();
        return;
      }

      if (currentPhase === "paused") return;

      if (key === "r") {
        event.preventDefault();
        if (!event.repeat) restartLevel();
        return;
      }

      if (key === "q") {
        event.preventDefault();
        if (!event.repeat) requestGravityShift();
        return;
      }

      if (key === " " || event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) queueJump();
        return;
      }

      const direction = KEY_DIRECTIONS[key];
      if (direction) {
        event.preventDefault();
        setMove(direction, true);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const direction = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (direction) {
        setMove(direction, false);
      }
    };

    const onBlur = () => {
      resetInput();
      if (phaseRef.current === "playing") {
        setPhase("paused");
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden" && phaseRef.current === "playing") {
        resetInput();
        setPhase("paused");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [exitToLibrary, level.index, restartLevel, startLevel, togglePause, mode, outcome, goToModeSelect, goToDifficultySelect]);

  useEffect(() => {
    return () => {
      resetInput();
    };
  }, [phase]);

  const hasNext = level.index + 1 < SHIFT_LEVELS.length;
  const campaignComplete = level.index === SHIFT_LEVELS.length - 1;

  // Check if next level is unlocked for current mode
  const modeProgress = usePlayerStore((state) => state.shift.modes[mode]);
  const furthestModeUnlocked = modeProgress?.furthestUnlocked ?? 0;
  const nextLevelUnlocked = hasNext && level.index + 1 <= furthestModeUnlocked;

  return (
    <div className={`shift ${phase === "playing" ? "is-playing" : ""}`}>
      {phase === "playing" || phase === "paused" || phase === "result" ? (
        <Suspense fallback={<div className="shift-canvas-loading" role="status">Loading chamber...</div>}>
          <ShiftCanvas
            level={level}
            runId={runKey}
            chamberCount={SHIFT_LEVELS.length}
            paused={paused}
            quality={quality}
            mode={mode}
            difficulty={difficulty}
            runConfig={runConfig}
            onComplete={handleComplete}
            onFailure={handleFailure}
          />
        </Suspense>
      ) : null}

      {phase !== "briefing" && phase !== "result" && phase !== "mode-select" && phase !== "difficulty-select" ? (
        <ShiftHUD level={level} mode={mode} difficulty={difficulty} runConfig={runConfig} onPause={togglePause} onQuit={exitToLibrary} />
      ) : null}

      {phase === "playing" ? <TouchControls onPause={togglePause} /> : null}

      {phase === "mode-select" ? (
        <ModeSelectScreen
          onSelect={goToDifficultySelect}
          onExit={exitToLibrary}
        />
      ) : null}

      {phase === "difficulty-select" ? (
        <DifficultySelectScreen
          mode={mode}
          onSelect={(diff) => {
            setDifficulty(diff);
            setRunConfig(buildRunConfig(levelIndex, diff));
            startLevel(levelIndex);
          }}
          onBack={goToModeSelect}
          onExit={exitToLibrary}
        />
      ) : null}

      {phase === "briefing" ? (
        <BriefingScreen
          level={level}
          mode={mode}
          difficulty={difficulty}
          onSelect={goToBriefing}
          onStart={() => {
            setRunConfig(buildRunConfig(level.index));
            startLevel(level.index);
          }}
          onExit={() => goToDifficultySelect(mode)}
        />
      ) : null}

      {phase === "paused" ? (
        <PauseMenu
          level={level}
          mode={mode}
          difficulty={difficulty}
          onResume={togglePause}
          onRestart={restartLevel}
          onSelect={goToBriefing}
          onExit={exitToLibrary}
        />
      ) : null}

      {phase === "result" && outcome ? (
        <ResultScreen
          level={level}
          result={outcome.result}
          isBest={outcome.isBest}
          previousBest={outcome.previousBest}
          hasNext={nextLevelUnlocked}
          campaignComplete={campaignComplete}
          onNext={() => startLevel(level.index + 1)}
          onRetry={() => {
            if (outcome.result.completed === false && mode === "one-life") {
              startLevel(0);
            } else {
              restartLevel();
            }
          }}
          onExit={exitToLibrary}
        />
      ) : null}
    </div>
  );
}