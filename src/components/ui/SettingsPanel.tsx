import type { CSSProperties } from "react";
import { Monitor, Music2, Sparkles, Volume2, Waves, Zap } from "lucide-react";
import { useFullscreen } from "@/hooks/useFullscreen";
import { audio } from "@/services/audio";
import { useSettingsStore, type GraphicsQuality } from "@/store/settingsStore";
import { Button } from "./Button";

const QUALITY_OPTIONS: { value: GraphicsQuality; label: string; note: string }[] = [
  { value: "low", label: "Low", note: "No shadows, reduced render scale, 40 ambient particles." },
  { value: "medium", label: "Medium", note: "Balanced resolution and particle density." },
  { value: "high", label: "High", note: "Full resolution, shadows, extended atmosphere." },
];

function RangeRow({
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const percent = Math.round(value * 100);
  return (
    <div className="setting-row">
      <div className="setting-row__copy">
        <span className="setting-row__title">{label}</span>
        <span className="setting-row__desc">{description}</span>
      </div>
      <div className="setting-row__control">
        <input
          className="range"
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent}
          disabled={disabled}
          aria-label={label}
          onChange={(event) => onChange(Number(event.target.value) / 100)}
          onPointerUp={() => audio.sfx("click")}
          style={{ "--range-progress": `${percent}%` } as CSSProperties}
        />
        <span className="setting-value">{percent}%</span>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <div className="setting-row__copy">
        <span className="setting-row__title">{label}</span>
        <span className="setting-row__desc">{description}</span>
      </div>
      <div className="setting-row__control">
        <button
          type="button"
          className="toggle"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          onClick={() => {
            onChange(!checked);
            audio.sfx("click");
          }}
        />
      </div>
    </div>
  );
}

export function SettingsPanel() {
  const masterVolume = useSettingsStore((state) => state.masterVolume);
  const musicVolume = useSettingsStore((state) => state.musicVolume);
  const sfxVolume = useSettingsStore((state) => state.sfxVolume);
  const graphicsQuality = useSettingsStore((state) => state.graphicsQuality);
  const screenShake = useSettingsStore((state) => state.screenShake);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const setVolume = useSettingsStore((state) => state.setVolume);
  const setGraphicsQuality = useSettingsStore((state) => state.setGraphicsQuality);
  const setScreenShake = useSettingsStore((state) => state.setScreenShake);
  const setReducedMotion = useSettingsStore((state) => state.setReducedMotion);
  const { isFullscreen, isSupported, toggleFullscreen } = useFullscreen();

  return (
    <div className="panel settings-panel">
      <section className="settings-group" aria-labelledby="settings-audio">
        <div className="settings-group__head">
          <Volume2 aria-hidden="true" />
          <h2 id="settings-audio" className="mono">
            Audio
          </h2>
        </div>
        <div className="settings-group__body">
          <RangeRow
            label="Master volume"
            description="Global output level for all platform and game audio."
            value={masterVolume}
            onChange={(value) => setVolume("master", value)}
          />
          <RangeRow
            label="Music volume"
            description="Ambient synth layer. Starts after your first interaction."
            value={musicVolume}
            onChange={(value) => setVolume("music", value)}
          />
          <RangeRow
            label="Effects volume"
            description="UI clicks, gravity shifts, jumps, pickups, and impacts."
            value={sfxVolume}
            onChange={(value) => setVolume("sfx", value)}
          />
        </div>
      </section>

      <section className="settings-group" aria-labelledby="settings-experience">
        <div className="settings-group__head">
          <Sparkles aria-hidden="true" />
          <h2 id="settings-experience" className="mono">
            Experience
          </h2>
        </div>
        <div className="settings-group__body">
          <div className="setting-row">
            <div className="setting-row__copy">
              <span className="setting-row__title">Graphics quality</span>
              <span className="setting-row__desc">
                {QUALITY_OPTIONS.find((option) => option.value === graphicsQuality)?.note}
              </span>
            </div>
            <div className="setting-row__control">
              <div className="segmented" role="group" aria-label="Graphics quality">
                {QUALITY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`segmented__btn ${graphicsQuality === option.value ? "is-active" : ""}`}
                    aria-pressed={graphicsQuality === option.value}
                    onClick={() => {
                      setGraphicsQuality(option.value);
                      audio.sfx("click");
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <ToggleRow
            label="Screen shake"
            description="Camera impulse on gravity shifts, deaths, and hard landings."
            checked={screenShake}
            onChange={setScreenShake}
          />

          <ToggleRow
            label="Reduced motion"
            description="Disables decorative motion, camera shake, particles, and transitions."
            checked={reducedMotion}
            onChange={setReducedMotion}
          />

          <div className="setting-row">
            <div className="setting-row__copy">
              <span className="setting-row__title">Fullscreen</span>
              <span className="setting-row__desc">
                {isSupported
                  ? isFullscreen
                    ? "Running fullscreen. Press Escape or toggle to exit."
                    : "Fill the display. Useful for the SHIFT demo."
                  : "This browser does not expose the Fullscreen API."}
              </span>
            </div>
            <div className="setting-row__control">
              <Button variant="ghost" size="sm" onClick={() => void toggleFullscreen()} disabled={!isSupported}>
                {isFullscreen ? <Waves size={14} aria-hidden="true" /> : <Monitor size={14} aria-hidden="true" />}
                {isFullscreen ? "Exit fullscreen" : "Go fullscreen"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="settings-footer">
        <span className="settings-footer__state">Saved locally</span>
        <span>Changes apply instantly · ESC to exit fullscreen</span>
      </div>

      <div className="settings-hints" aria-hidden="true">
        <span className="mono">
          <Zap size={11} /> Low quality keeps the frame rate high on integrated graphics.
        </span>
        <span className="mono">
          <Music2 size={11} /> Audio is synthesized in the browser — no download.
        </span>
      </div>
    </div>
  );
}
