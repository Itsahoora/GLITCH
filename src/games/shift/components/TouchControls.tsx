import type { PointerEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Orbit, Pause, ChevronsUp } from "lucide-react";
import { setMove, queueJump, type MoveDirection } from "../systems/input";
import { requestGravityShift } from "../systems/gravity";

function press(direction: MoveDirection, pressed: boolean) {
  return (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setMove(direction, pressed);
  };
}

interface TouchControlsProps {
  onPause: () => void;
}

export function TouchControls({ onPause }: TouchControlsProps) {
  return (
    <div className="shift-touch" aria-label="Touch controls">
      <div className="shift-touch__pad">
        <button
          type="button"
          className="shift-touch__btn shift-touch__btn--up"
          onPointerDown={press("forward", true)}
          onPointerUp={press("forward", false)}
          onPointerLeave={press("forward", false)}
          onPointerCancel={press("forward", false)}
          aria-label="Move forward"
        >
          <ArrowUp aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shift-touch__btn shift-touch__btn--left"
          onPointerDown={press("left", true)}
          onPointerUp={press("left", false)}
          onPointerLeave={press("left", false)}
          onPointerCancel={press("left", false)}
          aria-label="Move left"
        >
          <ArrowLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shift-touch__btn shift-touch__btn--down"
          onPointerDown={press("back", true)}
          onPointerUp={press("back", false)}
          onPointerLeave={press("back", false)}
          onPointerCancel={press("back", false)}
          aria-label="Move backward"
        >
          <ArrowDown aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shift-touch__btn shift-touch__btn--right"
          onPointerDown={press("right", true)}
          onPointerUp={press("right", false)}
          onPointerLeave={press("right", false)}
          onPointerCancel={press("right", false)}
          aria-label="Move right"
        >
          <ArrowRight aria-hidden="true" />
        </button>
      </div>

      <div className="shift-touch__actions">
        <button
          type="button"
          className="shift-touch__action shift-touch__action--jump"
          onPointerDown={(event) => {
            event.preventDefault();
            queueJump();
          }}
          aria-label="Jump"
        >
          <ChevronsUp aria-hidden="true" />
          <span>Jump</span>
        </button>
        <button
          type="button"
          className="shift-touch__action shift-touch__action--shift"
          onPointerDown={(event) => {
            event.preventDefault();
            requestGravityShift();
          }}
          aria-label="Shift gravity"
        >
          <Orbit aria-hidden="true" />
          <span>Shift</span>
        </button>
        <button type="button" className="shift-touch__action" onClick={onPause} aria-label="Pause">
          <Pause aria-hidden="true" />
          <span>Pause</span>
        </button>
      </div>
    </div>
  );
}
