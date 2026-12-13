import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock3, Hexagon, Pause, Skull } from "lucide-react";
import type { ShiftLevel } from "../levels/types";
import { GRAVITY_DEFS, nextGravity, type GravityIndex } from "../systems/gravity";
import { useShiftRuntime } from "../store/shiftRuntime";
import { formatClock } from "@/lib/format";
import { SHIFT_CHAMBER_COUNT } from "../levels/levels";

const GRAVITY_ARROWS: Record<GravityIndex, typeof ArrowDown> = {
  0: ArrowDown,
  1: ArrowLeft,
  2: ArrowUp,
  3: ArrowRight,
};

interface ShiftHUDProps {
  level: ShiftLevel;
  onPause: () => void;
  onQuit: () => void;
}

export function ShiftHUD({ level, onPause, onQuit }: ShiftHUDProps) {
  const elapsedMs = useShiftRuntime((state) => state.elapsedMs);
  const deaths = useShiftRuntime((state) => state.deaths);
  const fragments = useShiftRuntime((state) => state.fragments);
  const totalFragments = useShiftRuntime((state) => state.totalFragments);
  const gravity = useShiftRuntime((state) => state.gravity);
  const current = GRAVITY_DEFS[gravity];
  const next = GRAVITY_DEFS[nextGravity(gravity)];

  return (
    <div className="shift-hud">
      <div className="shift-hud__top">
        <button type="button" className="shift-icon-btn" onClick={onQuit} aria-label="Leave SHIFT and return to library">
          <ArrowLeft aria-hidden="true" />
        </button>

        <div className="shift-hud__title">
          <span className="mono">GLITCH // SHIFT // LIVE SIMULATION</span>
          <h1>
            <b>{String(level.index + 1).padStart(2, "0")}</b>
            {level.name}
            <em>{level.codename}</em>
          </h1>
        </div>

        <div className="shift-hud__top-actions">
          <span className="shift-hud__chamber-count mono">
            CHAMBER {String(level.index + 1).padStart(2, "0")} / {String(SHIFT_CHAMBER_COUNT).padStart(2, "0")}
          </span>
          <button type="button" className="shift-icon-btn" onClick={onPause} aria-label="Pause SHIFT">
            <Pause aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="shift-hud__side">
        <div className="shift-gravity" aria-live="polite">
          <span className="shift-gravity__label mono">Gravity vector</span>
          <div className="shift-gravity__dial">
            {GRAVITY_DEFS.map((definition) => {
              const Icon = GRAVITY_ARROWS[definition.index];
              const active = definition.index === gravity;
              return (
                <span
                  key={definition.index}
                  className={`shift-gravity__axis ${active ? "is-active" : ""}`}
                  title={`${definition.name} (${definition.axis})`}
                >
                  <Icon aria-hidden="true" />
                </span>
              );
            })}
          </div>
          <div className="shift-gravity__value" key={`${gravity}-${level.id}`}>
            <b>{current.name}</b>
            <span>{current.axis}</span>
          </div>
          <span className="shift-gravity__next mono">
            Q <span aria-hidden="true">→</span> {next.name}
          </span>
        </div>

        <div className="shift-hud__brief">
          <span className="mono">Chamber brief</span>
          <p>{level.hint}</p>
        </div>
      </div>

      <div className="shift-hud__stats">
        <div className="shift-stat">
          <Clock3 aria-hidden="true" />
          <div>
            <span className="shift-stat__value">{formatClock(elapsedMs)}</span>
            <span className="shift-stat__label">run time</span>
          </div>
        </div>
        <div className="shift-stat">
          <Skull aria-hidden="true" />
          <div>
            <span className="shift-stat__value">{String(deaths).padStart(2, "0")}</span>
            <span className="shift-stat__label">resets</span>
          </div>
        </div>
        <div className="shift-stat">
          <Hexagon aria-hidden="true" />
          <div>
            <span className="shift-stat__value">
              {fragments}
              <i>/{totalFragments}</i>
            </span>
            <span className="shift-stat__label">fragments</span>
          </div>
        </div>
      </div>

      <div className="shift-hud__controls">
        <span className="shift-hud__control">
          <kbd className="kbd">W</kbd>
          <kbd className="kbd">A</kbd>
          <kbd className="kbd">S</kbd>
          <kbd className="kbd">D</kbd>
          move
        </span>
        <span className="shift-hud__control">
          <kbd className="kbd">SPACE</kbd>
          jump
        </span>
        <span className="shift-hud__control">
          <kbd className="kbd">Q</kbd>
          shift gravity
        </span>
        <span className="shift-hud__control">
          <kbd className="kbd">R</kbd>
          restart
        </span>
        <span className="shift-hud__control">
          <kbd className="kbd">ESC</kbd>
          pause
        </span>
      </div>
    </div>
  );
}
