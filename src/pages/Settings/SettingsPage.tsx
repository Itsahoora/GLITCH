import { useState } from "react";
import {
  AlertTriangle,
  Database,
  HardDrive,
  Info,
  Keyboard,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { SettingsPanel } from "@/components/ui/SettingsPanel";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { removePersisted } from "@/store/persist";
import {
  PLAYER_STORAGE_KEY,
  usePlayerStore,
} from "@/store/playerStore";
import { SETTINGS_STORAGE_KEY, useSettingsStore } from "@/store/settingsStore";
import { useToastStore } from "@/store/toastStore";
import { audio } from "@/services/audio";

export function SettingsPage() {
  useDocumentTitle("Settings — GLITCH");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const resetProfile = usePlayerStore((state) => state.resetProfile);
  const resetSettings = useSettingsStore((state) => state.resetSettings);
  const clearToasts = useToastStore((state) => state.clear);
  const achievements = usePlayerStore((state) => state.achievements);
  const launches = usePlayerStore((state) => state.stats.launches);
  const displayName = usePlayerStore((state) => state.displayName);

  const purge = () => {
    removePersisted(PLAYER_STORAGE_KEY);
    removePersisted(SETTINGS_STORAGE_KEY);
    resetProfile();
    resetSettings();
    clearToasts();
    setConfirmOpen(false);
    audio.sfx("click");
    useToastStore.getState().push({
      kind: "info",
      title: "Local data purged",
      message: "Profile, progress, achievements, and settings were reset to defaults.",
    });
  };

  return (
    <>
      <div className="page-head">
        <div className="page-head__copy">
          <span className="eyebrow">Control surface // local</span>
          <h1>Settings</h1>
          <p>
            Tune the signal. Audio, motion, rendering quality, and local data — all stored in this browser and
            applied instantly.
          </p>
        </div>
        <div className="page-head__aside">
          <span className="chip chip--playable">
            <span className="chip__dot" />
            Saving locally
          </span>
          <span className="chip">
            <ShieldCheck size={11} aria-hidden="true" />
            No telemetry
          </span>
        </div>
      </div>

      <div className="settings-layout">
        <SettingsPanel />

        <aside className="settings-aside">
          <section className="panel" aria-labelledby="data-heading">
            <div className="panel__heading">
              <h3 id="data-heading">Local data</h3>
              <span className="mono">Browser storage</span>
            </div>

            <div className="data-list">
              <div className="data-list__row">
                <span>Operator</span>
                <b>{displayName}</b>
              </div>
              <div className="data-list__row">
                <span>Sessions</span>
                <b>{launches}</b>
              </div>
              <div className="data-list__row">
                <span>Achievements</span>
                <b>{Object.keys(achievements).length}</b>
              </div>
              <div className="data-list__row">
                <span>Save format</span>
                <b>PLAYER v2 / SETTINGS v1</b>
              </div>
            </div>

            <p>
              Data is versioned and validated on load. Corrupted saves fall back to clean defaults instead of
              breaking the launcher.
            </p>

            <Button variant="danger" block onClick={() => setConfirmOpen(true)}>
              <Trash2 size={14} aria-hidden="true" />
              Reset local data
            </Button>
          </section>

          <section className="panel" aria-labelledby="controls-heading">
            <div className="panel__heading">
              <h3 id="controls-heading">SHIFT controls</h3>
              <Keyboard size={14} aria-hidden="true" style={{ color: "var(--muted)" }} />
            </div>
            <div className="control-legend">
              <div className="control-legend__row">
                <span>Move</span>
                <span className="control-legend__keys">
                  <kbd className="kbd">W</kbd>
                  <kbd className="kbd">A</kbd>
                  <kbd className="kbd">S</kbd>
                  <kbd className="kbd">D</kbd>
                </span>
              </div>
              <div className="control-legend__row">
                <span>Jump</span>
                <span className="control-legend__keys">
                  <kbd className="kbd">SPACE</kbd>
                </span>
              </div>
              <div className="control-legend__row">
                <span>Shift gravity</span>
                <span className="control-legend__keys">
                  <kbd className="kbd">Q</kbd>
                </span>
              </div>
              <div className="control-legend__row">
                <span>Pause</span>
                <span className="control-legend__keys">
                  <kbd className="kbd">ESC</kbd>
                </span>
              </div>
              <div className="control-legend__row">
                <span>Restart chamber</span>
                <span className="control-legend__keys">
                  <kbd className="kbd">R</kbd>
                </span>
              </div>
            </div>
            <p style={{ fontSize: 12, color: "var(--muted)" }}>
              Touch controls appear automatically inside SHIFT on phones and tablets. Pause the game if the tab
              loses focus.
            </p>
          </section>

          <section className="panel" aria-labelledby="about-heading">
            <div className="panel__heading">
              <h3 id="about-heading">About GLITCH</h3>
              <span className="mono">v0.1.0</span>
            </div>
            <div className="about-list">
              <div className="about-list__row">
                <Info aria-hidden="true" />
                <span>
                  GLITCH is an experimental browser arcade. Milestone 01 ships the launcher, a local profile, and
                  the playable SHIFT prototype.
                </span>
              </div>
              <div className="about-list__row">
                <HardDrive aria-hidden="true" />
                <span>React 19 · Three.js · React Three Fiber 9 · Rapier physics · Zustand · Zod.</span>
              </div>
              <div className="about-list__row">
                <Database aria-hidden="true" />
                <span>Personal bests and achievements are written to localStorage after every meaningful event.</span>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Purge local data?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={purge}>
              <Trash2 size={14} aria-hidden="true" />
              Purge everything
            </Button>
          </>
        }
      >
        <div className="purge-warning">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <p>
              This erases your call sign, all progress, personal bests, achievements, fragment count, and settings
              from this browser.
            </p>
            <p style={{ marginTop: 10, color: "var(--danger)" }}>
              There is no cloud backup. This action cannot be undone.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
