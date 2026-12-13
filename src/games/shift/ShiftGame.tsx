import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ShiftChamberResult } from "@/types/player";
import { audio } from "@/services/audio";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePlayerStore } from "@/store/playerStore";
import { useSettingsStore } from "@/store/settingsStore";
import { SHIFT_LEVELS } from "./levels/levels";
import { ShiftCanvas } from "./components/ShiftCanvas";
import { ShiftHUD } from "./components/ShiftHUD";
import { BriefingScreen } from "./components/BriefingScreen";
import { PauseMenu } from "./components/PauseMenu";
import { ResultScreen } from "./components/ResultScreen";
import { TouchControls } from "./components/TouchControls";
import { requestGravityShift } from "./systems/gravity";
import { queueJump, resetInput, setMove, type MoveDirection } from "./systems/input";
import { resetShiftRuntime, useShiftRuntime } from "./store/shiftRuntime";
import { telemetry } from "./systems/telemetry";
import "./styles/shift.css";

type Phase = "briefing" | "playing" | "paused" | "result";

interface Outcome {
  result: ShiftChamberResult;
  previousBest: number | undefined;
  isBest: boolean;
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

  const [phase, setPhase] = useState<Phase>("briefing");
  const [levelIndex, setLevelIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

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
    useShiftRuntime.getState().reset(level);
    resetInput();
  }, [level, runKey]);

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

  const startLevel = useCallback((index: number) => {
    const safeIndex = Math.min(SHIFT_LEVELS.length - 1, Math.max(0, index));
    resetInput();
    setOutcome(null);
    setLevelIndex(safeIndex);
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
    const previousBest = state.shift.bestTimes[result.levelId];
    state.completeShiftChamber(result);
    resetInput();
    setOutcome({
      result,
      previousBest,
      isBest: !previousBest || previousBest <= 0 || result.timeMs < previousBest,
    });
    setPhase("result");
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }

      const key = event.key.toLowerCase();
      const currentPhase = phaseRef.current;

      if (currentPhase === "briefing") {
        if (target?.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
        if (key === "enter") {
          event.preventDefault();
          startLevel(level.index);
        } else if (key === "escape") {
          event.preventDefault();
          exitToLibrary();
        }
        return;
      }

      if (currentPhase === "result") {
        if (target?.tagName === "BUTTON" && (key === "enter" || key === " ")) return;
        if (key === "enter") {
          event.preventDefault();
          if (level.index + 1 < SHIFT_LEVELS.length) {
            startLevel(level.index + 1);
          } else {
            restartLevel();
          }
        } else if (key === "r") {
          event.preventDefault();
          restartLevel();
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
  }, [exitToLibrary, level.index, restartLevel, startLevel, togglePause]);

  useEffect(() => {
    return () => {
      resetInput();
    };
  }, [phase]);

  const hasNext = level.index + 1 < SHIFT_LEVELS.length;
  const campaignComplete = level.index === SHIFT_LEVELS.length - 1;

  return (
    <div className={`shift ${phase === "playing" ? "is-playing" : ""}`}>
      <ShiftCanvas
        level={level}
        runId={runKey}
        chamberCount={SHIFT_LEVELS.length}
        paused={paused}
        quality={quality}
        onComplete={handleComplete}
      />

      {phase !== "briefing" && phase !== "result" ? (
        <ShiftHUD level={level} onPause={togglePause} onQuit={exitToLibrary} />
      ) : null}

      {phase === "playing" ? <TouchControls onPause={togglePause} /> : null}

      {phase === "briefing" ? (
        <BriefingScreen
          level={level}
          onSelect={goToBriefing}
          onStart={() => startLevel(level.index)}
          onExit={exitToLibrary}
        />
      ) : null}

      {phase === "paused" ? (
        <PauseMenu
          level={level}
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
          hasNext={hasNext}
          campaignComplete={campaignComplete}
          onNext={() => startLevel(level.index + 1)}
          onRetry={restartLevel}
          onExit={exitToLibrary}
        />
      ) : null}
    </div>
  );
}
