import { ArrowRight, Check, FlaskConical, Lock, Play } from "lucide-react";
import type { GameMeta } from "@/types/game";
import { useLaunchGame } from "@/hooks/useLaunchGame";
import { usePlayerStore } from "@/store/playerStore";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { GameCover } from "./GameCover";

interface GameDetailsModalProps {
  game: GameMeta;
  open: boolean;
  onClose: () => void;
}

const ACCENT_COLORS: Record<GameMeta["accent"], string> = {
  violet: "var(--primary)",
  cyan: "var(--secondary)",
  lime: "var(--accent)",
};

export function GameDetailsModal({ game, open, onClose }: GameDetailsModalProps) {
  const launch = useLaunchGame();
  const shiftProgress = usePlayerStore((state) => state.shift);
  const chamberCount = game.chamberCount ?? 0;
  const completed = game.id === "shift" ? shiftProgress.completedLevels.length : 0;
  const isPlayable = game.status === "playable";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={game.title}
      wide
      actions={
        isPlayable ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                launch(game);
              }}
            >
              <Play size={15} aria-hidden="true" />
              {completed > 0 ? "Continue" : "Launch experiment"}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button variant="ghost" disabled>
              <Lock size={14} aria-hidden="true" />
              In development
            </Button>
          </>
        )
      }
    >
      <div className="game-details">
        <div className="game-details__cover">
          <GameCover gameId={game.id} />
          <span className="game-details__index mono">EXPERIMENT {game.index}</span>
        </div>

        <div className="game-details__copy">
          <p className="game-details__tagline mono" style={{ color: ACCENT_COLORS[game.accent] }}>
            {game.tagline}
          </p>
          <p>{game.description}</p>
          <div className="game-details__chips">
            <span className="chip">{game.genre}</span>
            <span className="chip">{game.engine}</span>
            <span className="chip">{game.content}</span>
            {game.experimental ? (
              <span className="chip chip--experimental">
                <FlaskConical aria-hidden="true" />
                Experimental
              </span>
            ) : null}
            <span className={`chip ${isPlayable ? "chip--playable" : "chip--upcoming"}`}>
              <span className="chip__dot" />
              {isPlayable ? "Playable now" : "Upcoming"}
            </span>
          </div>
        </div>

        <div className="game-details__grid">
          <div className="game-details__section">
            <h3 className="mono">Core systems</h3>
            <ul className="game-details__features">
              {game.features.map((feature) => (
                <li key={feature}>
                  <Check size={12} aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div className="game-details__section">
            <h3 className="mono">Controls</h3>
            <div className="control-legend">
              {game.controls.map((control) => (
                <div className="control-legend__row" key={control.action}>
                  <span>{control.action}</span>
                  <span className="control-legend__keys">
                    {control.keys.map((key) => (
                      <kbd className="kbd" key={key}>
                        {key}
                      </kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {game.id === "shift" && chamberCount > 0 ? (
          <div className="game-details__progress">
            <div className="game-progress__head">
              <span className="mono">Chamber progress</span>
              <span className="mono">
                {completed} / {chamberCount}
              </span>
            </div>
            <div className="progress progress--accent">
              <div
                className="progress__fill"
                style={{ width: `${Math.round((completed / chamberCount) * 100)}%` }}
              />
            </div>
            {completed > 0 ? (
              <p className="game-details__hint">
                Best completion:{" "}
                {(() => {
                  const times = Object.values(shiftProgress.bestTimes).filter((time) => time > 0);
                  return times.length > 0 ? `${(Math.min(...times) / 1000).toFixed(2)}s` : "—";
                })()}{" "}
                — <span className="text-accent">continue from chamber {String(shiftProgress.furthestUnlocked + 1).padStart(2, "0")}</span>
              </p>
            ) : (
              <p className="game-details__hint">
                Your first run starts at chamber 01. Press <span className="text-accent">Q</span> to break gravity.
              </p>
            )}
          </div>
        ) : null}

        {!isPlayable ? (
          <p className="game-details__locked-note">
            <Lock size={13} aria-hidden="true" />
            This experiment is not playable yet. No fake builds — it will ship when it is real.
            <ArrowRight size={13} aria-hidden="true" />
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
