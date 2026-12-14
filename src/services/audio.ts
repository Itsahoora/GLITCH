export type SfxName =
  | "hover"
  | "click"
  | "jump"
  | "land"
  | "flip"
  | "death"
  | "win"
  | "fragment"
  | "checkpoint"
  | "denied"
  | "achievement"
  | "rewind"
  | "echo"
  | "lane"
  | "slide"
  | "crash";

interface VolumeState {
  master: number;
  music: number;
  sfx: number;
}

const STORAGE_DEFAULT: VolumeState = { master: 0.8, music: 0.5, sfx: 0.8 };

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicNodes: OscillatorNode[] = [];
  private musicLfo: OscillatorNode | null = null;
  private musicPlaying = false;
  private volumes: VolumeState = STORAGE_DEFAULT;

  get isUnlocked(): boolean {
    return this.ctx !== null;
  }

  unlock(): void {
    if (typeof window === "undefined") return;

    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch (error) {
        console.warn("[GLITCH] Web Audio is unavailable.", error);
        return;
      }

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes(true);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  setVolumes(volumes: VolumeState): void {
    this.volumes = {
      master: Math.min(1, Math.max(0, volumes.master)),
      music: Math.min(1, Math.max(0, volumes.music)),
      sfx: Math.min(1, Math.max(0, volumes.sfx)),
    };
    this.applyVolumes(false);

    if (this.volumes.music === 0) {
      this.stopMusic();
    } else if (this.ctx && !this.musicPlaying) {
      this.startMusic();
    }
  }

  private applyVolumes(immediate: boolean): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = Math.pow(this.volumes.master, 1.35);
    const music = Math.pow(this.volumes.music, 1.5) * 0.4;
    const sfx = Math.pow(this.volumes.sfx, 1.2) * 0.6;
    const set = (param: AudioParam, value: number) => {
      if (immediate) {
        param.setValueAtTime(value, now);
      } else {
        param.setTargetAtTime(value, now, 0.08);
      }
    };
    set(this.masterGain.gain, master);
    set(this.musicGain.gain, music);
    set(this.sfxGain.gain, sfx);
  }

  startMusic(): void {
    if (!this.ctx || !this.musicGain || this.musicPlaying || this.volumes.music === 0) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(0.7, now);
    filter.connect(this.musicGain);

    const chord = [55, 82.41, 110, 164.81, 220];
    for (const [index, frequency] of chord.entries()) {
      const oscillator = ctx.createOscillator();
      oscillator.type = index % 2 === 0 ? "sine" : "triangle";
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.detune.setValueAtTime(index % 2 === 0 ? -4 : 5, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(index === 0 ? 0.16 : 0.06 / Math.sqrt(index), now + 3);

      oscillator.connect(gain);
      gain.connect(filter);
      oscillator.start(now);
      this.musicNodes.push(oscillator);
    }

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.045, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(180, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);
    this.musicLfo = lfo;

    this.musicPlaying = true;
  }

  stopMusic(): void {
    for (const node of this.musicNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // already stopped
      }
    }
    if (this.musicLfo) {
      try {
        this.musicLfo.stop();
        this.musicLfo.disconnect();
      } catch {
        // already stopped
      }
      this.musicLfo = null;
    }
    this.musicNodes = [];
    this.musicPlaying = false;
  }

  private tone(options: {
    frequency: number;
    endFrequency?: number;
    type?: OscillatorType;
    duration: number;
    gain: number;
    delay?: number;
  }): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + (options.delay ?? 0);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = options.type ?? "sine";
    oscillator.frequency.setValueAtTime(options.frequency, start);
    if (options.endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFrequency), start + options.duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(options.gain, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + options.duration);
    oscillator.connect(gain);
    gain.connect(this.sfxGain);
    oscillator.start(start);
    oscillator.stop(start + options.duration + 0.02);
  }

  private noise(options: { duration: number; gain: number; frequency: number }): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const frameCount = Math.floor(ctx.sampleRate * options.duration);
    const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      channel[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(options.frequency, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(options.gain, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + options.duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  sfx(name: SfxName): void {
    if (!this.ctx) return;
    if (this.volumes.sfx === 0 || this.volumes.master === 0) return;

    switch (name) {
      case "hover":
        this.tone({ frequency: 980, duration: 0.05, gain: 0.025, type: "sine" });
        break;
      case "click":
        this.tone({ frequency: 460, endFrequency: 720, duration: 0.09, gain: 0.06, type: "triangle" });
        break;
      case "jump":
        this.tone({ frequency: 280, endFrequency: 640, duration: 0.14, gain: 0.07, type: "sine" });
        break;
      case "land":
        this.noise({ duration: 0.12, gain: 0.08, frequency: 380 });
        this.tone({ frequency: 120, endFrequency: 70, duration: 0.12, gain: 0.05 });
        break;
      case "flip":
        this.tone({ frequency: 160, endFrequency: 880, duration: 0.28, gain: 0.09, type: "sawtooth" });
        this.noise({ duration: 0.2, gain: 0.05, frequency: 1800 });
        break;
      case "death":
        this.tone({ frequency: 340, endFrequency: 48, duration: 0.55, gain: 0.12, type: "sawtooth" });
        this.noise({ duration: 0.35, gain: 0.1, frequency: 900 });
        break;
      case "win":
        [440, 554.37, 659.25, 880].forEach((frequency, index) => {
          this.tone({
            frequency,
            duration: 0.5,
            gain: 0.075,
            type: "triangle",
            delay: index * 0.11,
          });
        });
        break;
      case "fragment":
        this.tone({ frequency: 1046, duration: 0.1, gain: 0.05, type: "sine" });
        this.tone({ frequency: 1568, duration: 0.16, gain: 0.04, type: "sine", delay: 0.07 });
        break;
      case "checkpoint":
        this.tone({ frequency: 523.25, duration: 0.3, gain: 0.05, type: "triangle" });
        this.tone({ frequency: 783.99, duration: 0.4, gain: 0.04, type: "triangle", delay: 0.08 });
        break;
      case "denied":
        this.tone({ frequency: 150, endFrequency: 110, duration: 0.16, gain: 0.07, type: "square" });
        break;
      case "achievement":
        [659.25, 830.61, 987.77, 1318.51].forEach((frequency, index) => {
          this.tone({
            frequency,
            duration: 0.3,
            gain: 0.05,
            type: "sine",
            delay: index * 0.075,
          });
        });
        break;
      case "rewind":
        this.tone({ frequency: 720, endFrequency: 120, duration: 0.26, gain: 0.065, type: "sawtooth" });
        this.noise({ duration: 0.2, gain: 0.035, frequency: 1400 });
        break;
      case "echo":
        this.tone({ frequency: 740, endFrequency: 1046, duration: 0.16, gain: 0.055, type: "triangle" });
        this.tone({ frequency: 1046, endFrequency: 1396, duration: 0.2, gain: 0.04, type: "sine", delay: 0.08 });
        break;
      case "lane":
        this.tone({ frequency: 360, endFrequency: 520, duration: 0.07, gain: 0.04, type: "triangle" });
        break;
      case "slide":
        this.noise({ duration: 0.14, gain: 0.035, frequency: 700 });
        break;
      case "crash":
        this.tone({ frequency: 210, endFrequency: 55, duration: 0.42, gain: 0.11, type: "sawtooth" });
        this.noise({ duration: 0.24, gain: 0.09, frequency: 650 });
        break;
    }
  }
}

export const audio = new AudioEngine();
