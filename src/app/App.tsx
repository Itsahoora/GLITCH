import { useEffect } from "react";
import { audio } from "@/services/audio";
import { useSettingsStore } from "@/store/settingsStore";
import { ToastHost } from "@/components/ui/ToastHost";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { AppRoutes } from "./router";

export function App() {
  const masterVolume = useSettingsStore((state) => state.masterVolume);
  const musicVolume = useSettingsStore((state) => state.musicVolume);
  const sfxVolume = useSettingsStore((state) => state.sfxVolume);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  useEffect(() => {
    audio.setVolumes({ master: masterVolume, music: musicVolume, sfx: sfxVolume });
  }, [masterVolume, musicVolume, sfxVolume]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? "true" : "false";
  }, [reducedMotion]);

  useEffect(() => {
    const unlock = () => {
      audio.unlock();
      const settings = useSettingsStore.getState();
      if (settings.masterVolume > 0 && settings.musicVolume > 0) {
        audio.startMusic();
      }
    };

    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("keydown", unlock, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  return (
    <>
      <AppErrorBoundary>
        <AppRoutes />
      </AppErrorBoundary>
      <ToastHost />
    </>
  );
}
