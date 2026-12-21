/**
 * Procedural sound. No files, no network: every voice is synthesised with the
 * Web Audio API. The context is only created after a user gesture (see unlock).
 */
export type SoundBus = "music" | "sfx" | "ui" | "ambience";
export type Theme = "menu" | "explore" | "combat" | "boss";
export type Foley =
  | "attack"
  | "heavy"
  | "hit"
  | "hurt"
  | "parry"
  | "block"
  | "dash"
  | "gather"
  | "craft"
  | "build"
  | "step"
  | "elixir"
  | "portal"
  | "ui"
  | "death"
  | "boss";

const BUSES: SoundBus[] = ["music", "sfx", "ui", "ambience"];
const PATTERNS: Record<Theme, { notes: number[]; beat: number; voice: OscillatorType; level: number }> = {
  menu: { notes: [220, 277.18, 329.63, 415.3, 329.63, 277.18], beat: 0.5, voice: "sine", level: 0.075 },
  explore: { notes: [164.81, 196, 246.94, 196, 220, 261.63, 220, 196], beat: 0.34, voice: "triangle", level: 0.07 },
  combat: { notes: [110, 110, 164.81, 110, 146.83, 110, 196, 146.83], beat: 0.19, voice: "triangle", level: 0.085 },
  boss: { notes: [82.41, 123.47, 82.41, 138.59, 82.41, 110, 164.81, 110], beat: 0.17, voice: "sawtooth", level: 0.05 },
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes = {} as Record<SoundBus, GainNode>;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private nextNote = 0;
  private beatIndex = 0;
  private theme: Theme = "menu";
  private muted = false;
  private volumes: Record<SoundBus, number> = {
    music: 0.42,
    sfx: 0.7,
    ui: 0.5,
    ambience: 0.35,
  };

  /** Safe to call on every gesture: idempotent, never throws. */
  unlock() {
    if (typeof window === "undefined") return;
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) return;
        const ctx = new Ctor();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;
        this.master.connect(ctx.destination);
        for (const bus of BUSES) {
          const gain = ctx.createGain();
          gain.gain.value = this.volumes[bus];
          gain.connect(this.master);
          this.nodes[bus] = gain;
        }
        const frames = Math.floor(ctx.sampleRate * 0.5);
        const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
        this.noise = buffer;
        this.nextNote = ctx.currentTime + 0.12;
        this.timer = window.setInterval(() => this.schedule(), 110);
      }
      if (this.ctx.state === "suspended")
        void this.ctx.resume().catch(() => undefined);
    } catch {
      // Sound is optional: a blocked or missing device must never break play.
    }
  }

  getVolume(bus: SoundBus) {
    return this.volumes[bus];
  }
  setVolume(bus: SoundBus, value: number) {
    this.volumes[bus] = clamp(value, 0, 1);
    try {
      this.nodes[bus]?.gain.setTargetAtTime(
        this.volumes[bus],
        this.ctx?.currentTime ?? 0,
        0.05,
      );
    } catch {
      /* ignore */
    }
  }
  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      this.master?.gain.setTargetAtTime(muted ? 0 : 1, this.ctx?.currentTime ?? 0, 0.05);
    } catch {
      /* ignore */
    }
  }
  isMuted() {
    return this.muted;
  }

  setTheme(theme: Theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.beatIndex = 0;
    try {
      const ctx = this.ctx;
      const gain = this.nodes.music;
      if (ctx && gain) {
        // Short dip instead of a hard cut: the new theme fades in naturally.
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(this.volumes.music * 0.12, now + 0.12);
        gain.gain.linearRampToValueAtTime(this.volumes.music, now + 0.7);
      }
    } catch {
      /* ignore */
    }
  }

  private out(bus: SoundBus, pan: number) {
    const gain = this.nodes[bus];
    const ctx = this.ctx;
    if (!gain || !ctx) return null;
    if (!pan || !ctx.createStereoPanner) return gain;
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    panner.connect(gain);
    return panner;
  }

  private tone(
    bus: SoundBus,
    when: number,
    from: number,
    to: number,
    dur: number,
    level: number,
    voice: OscillatorType,
    pan = 0,
  ) {
    const ctx = this.ctx;
    const dest = this.out(bus, pan);
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = voice;
    osc.frequency.setValueAtTime(from, when);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + dur);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain).connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.02);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      if (dest !== this.nodes[bus]) dest.disconnect();
    };
  }

  private burst(bus: SoundBus, when: number, dur: number, level: number, freq: number, pan = 0, highpass = false) {
    const ctx = this.ctx;
    const dest = this.out(bus, pan);
    if (!ctx || !dest || !this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = highpass ? "highpass" : "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = highpass ? 0.7 : 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, level), when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter).connect(gain).connect(dest);
    src.start(when);
    src.stop(when + dur + 0.02);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
      if (dest !== this.nodes[bus]) dest.disconnect();
    };
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const pattern = PATTERNS[this.theme];
    try {
      while (this.nextNote < ctx.currentTime + 0.4) {
        const i = this.beatIndex % pattern.notes.length;
        const at = this.nextNote;
        const note = pattern.notes[i];
        this.tone("music", at, note, note, pattern.beat * 1.6, pattern.level, pattern.voice);
        if (this.theme === "menu" && i === 0)
          this.tone("music", at, 110, 110, 1.9, 0.045, "sine");
        if (this.theme === "explore" && i % 4 === 0)
          this.tone("music", at, 82.41, 82.41, 0.9, 0.035, "sine");
        if (this.theme === "combat" && i % 2 === 0) {
          this.tone("music", at, 110, 52, 0.13, 0.11, "sine");
          this.burst("music", at, 0.07, 0.05, 320);
        }
        if (this.theme === "boss" && i % 4 === 0) {
          this.tone("music", at, 55, 48, 0.85, 0.075, "sawtooth");
          this.burst("ambience", at, 0.4, 0.05, 220);
        }
        if (this.theme === "explore" && i === 2)
          this.burst("ambience", at, 0.9, 0.018, 1300, 0, true);
        this.beatIndex++;
        this.nextNote += pattern.beat;
      }
    } catch {
      /* ignore */
    }
  }

  play(name: Foley, pan = 0) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const at = ctx.currentTime + 0.005;
    const v = 0.9 + Math.random() * 0.2;
    try {
      switch (name) {
        case "attack":
          this.burst("sfx", at, 0.11, 0.22 * v, 2100, pan);
          this.tone("sfx", at, 430 * v, 170, 0.15, 0.16, "triangle", pan);
          break;
        case "heavy":
          this.burst("sfx", at, 0.26, 0.32 * v, 900, pan);
          this.tone("sfx", at, 200, 62, 0.34, 0.3, "sawtooth", pan);
          break;
        case "hit":
          this.burst("sfx", at, 0.08, 0.3 * v, 2700, pan);
          this.tone("sfx", at, 260 * v, 110, 0.12, 0.2, "square", pan);
          break;
        case "hurt":
          this.tone("sfx", at, 190, 88, 0.26, 0.26, "sawtooth", pan);
          this.burst("sfx", at, 0.14, 0.16, 700, pan);
          break;
        case "parry":
          this.tone("ui", at, 880 * v, 1420, 0.22, 0.22, "sine", pan);
          this.tone("ui", at + 0.02, 1320, 940, 0.3, 0.13, "triangle", pan);
          break;
        case "block":
          this.tone("sfx", at, 320, 190, 0.16, 0.18, "triangle", pan);
          this.burst("sfx", at, 0.1, 0.12, 1100, pan);
          break;
        case "dash":
          this.burst("sfx", at, 0.2, 0.18, 1500, pan, true);
          this.tone("sfx", at, 210, 620, 0.16, 0.1, "sine", pan);
          break;
        case "gather":
          this.tone("sfx", at, 520 * v, 790, 0.12, 0.12, "triangle", pan);
          break;
        case "craft":
          this.tone("ui", at, 440, 660, 0.11, 0.13, "triangle", pan);
          this.tone("ui", at + 0.09, 660, 880, 0.16, 0.11, "sine", pan);
          break;
        case "build":
          this.burst("sfx", at, 0.16, 0.2, 540, pan);
          this.tone("sfx", at, 160, 90, 0.19, 0.16, "triangle", pan);
          break;
        case "step":
          this.burst("sfx", at, 0.055, 0.055 * v, 620, pan);
          break;
        case "elixir":
          [440, 554.37, 659.25].forEach((f, i) =>
            this.tone("sfx", at + i * 0.07, f, f * 1.02, 0.22, 0.1, "sine", pan),
          );
          break;
        case "portal":
          this.tone("ui", at, 180, 760, 0.5, 0.14, "sine", pan);
          this.burst("ambience", at, 0.6, 0.07, 1800, pan, true);
          break;
        case "ui":
          this.tone("ui", at, 640, 820, 0.07, 0.1, "sine", pan);
          break;
        case "death":
          this.tone("sfx", at, 320, 58, 0.65, 0.28, "sawtooth", pan);
          this.burst("ambience", at, 0.7, 0.09, 240, pan);
          break;
        case "boss":
          this.tone("ambience", at, 74, 46, 0.9, 0.2, "sawtooth", pan);
          this.burst("ambience", at, 0.8, 0.09, 320, pan);
          break;
      }
    } catch {
      /* ignore */
    }
  }

  dispose() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    try {
      void this.ctx?.close().catch(() => undefined);
    } catch {
      /* ignore */
    }
    this.ctx = null;
    this.master = null;
    this.nodes = {} as Record<SoundBus, GainNode>;
  }
}

export const sound = new AudioEngine();
