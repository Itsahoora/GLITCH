import { create } from "zustand";
import { z } from "zod";
import { loadPersisted, savePersisted } from "./persist";

export type GraphicsQuality = "low" | "medium" | "high";

export interface SettingsValues {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  screenShake: boolean;
  reducedMotion: boolean;
}

export interface SettingsStore extends SettingsValues {
  setVolume: (channel: "master" | "music" | "sfx", value: number) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setScreenShake: (enabled: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
  resetSettings: () => void;
}

const SETTINGS_KEY = "glitch.settings.v1";
const SETTINGS_VERSION = 1;
export const SETTINGS_STORAGE_KEY = SETTINGS_KEY;

const settingsSchema = z.object({
  masterVolume: z.number().min(0).max(1).catch(0.8),
  musicVolume: z.number().min(0).max(1).catch(0.5),
  sfxVolume: z.number().min(0).max(1).catch(0.8),
  graphicsQuality: z.enum(["low", "medium", "high"]).catch("medium"),
  screenShake: z.boolean().catch(true),
  reducedMotion: z.boolean().catch(false),
});

function systemPrefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const defaultSettings: SettingsValues = {
  masterVolume: 0.8,
  musicVolume: 0.5,
  sfxVolume: 0.8,
  graphicsQuality: "medium",
  screenShake: true,
  reducedMotion: systemPrefersReducedMotion(),
};

const loadedSettings = loadPersisted<SettingsValues>({
  key: SETTINGS_KEY,
  version: SETTINGS_VERSION,
  schema: settingsSchema,
});

const initialSettings: SettingsValues = loadedSettings ?? defaultSettings;

function selectSettings(state: SettingsStore): SettingsValues {
  return {
    masterVolume: state.masterVolume,
    musicVolume: state.musicVolume,
    sfxVolume: state.sfxVolume,
    graphicsQuality: state.graphicsQuality,
    screenShake: state.screenShake,
    reducedMotion: state.reducedMotion,
  };
}

let lastSerializedSettings = JSON.stringify(initialSettings);

export const useSettingsStore = create<SettingsStore>((set) => ({
  ...initialSettings,
  setVolume: (channel, value) => {
    const safe = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
    if (channel === "master") set({ masterVolume: safe });
    if (channel === "music") set({ musicVolume: safe });
    if (channel === "sfx") set({ sfxVolume: safe });
  },
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setScreenShake: (screenShake) => set({ screenShake }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  resetSettings: () => set({ ...defaultSettings }),
}));

useSettingsStore.subscribe((state) => {
  const values = selectSettings(state);
  const serialized = JSON.stringify(values);
  if (serialized === lastSerializedSettings) return;
  lastSerializedSettings = serialized;
  savePersisted({ key: SETTINGS_KEY, version: SETTINGS_VERSION }, values);
});
