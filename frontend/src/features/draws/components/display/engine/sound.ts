// The display's sounds, synthesised with WebAudio (no files). The browser starts audio only after a click or a key on the
// page; until then every sound is skipped.

export type SoundName =
  | "pop" | "clack" | "tick" | "nail" | "hit" | "thunk" | "stamp" | "scratch" | "whoosh" | "lock" | "crack" | "boom" | "fanfare";

// One note per card index for the hit, climbing a scale.
const HIT_NOTES = [523, 587, 659, 784, 880, 988, 1047, 1175, 1319, 1568];
const FANFARE_NOTES = [523, 659, 784, 1047];

export class DrawSound {
  enabled = true;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private audio(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === "suspended") void this.context.resume();
      return this.context;
    } catch {
      return null;
    }
  }

  // Called on a click or key: lets the browser start audio.
  unlock() {
    this.audio();
  }

  private tone(type: OscillatorType, f0: number, f1: number, duration: number, volume: number, delay = 0) {
    const ac = this.audio();
    if (!ac || !this.master) return;
    const t0 = ac.currentTime + delay;
    const oscillator = ac.createOscillator();
    const gain = ac.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(f0, t0);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(t0);
    oscillator.stop(t0 + duration + 0.05);
  }

  private noise(duration: number, volume: number, filterType: BiquadFilterType, f0: number, f1: number, delay = 0) {
    const ac = this.audio();
    if (!ac || !this.master) return;
    if (!this.noiseBuffer) {
      const length = Math.floor(ac.sampleRate);
      this.noiseBuffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t0 = ac.currentTime + delay;
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(f0, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
    source.stop(t0 + duration + 0.05);
  }

  play(name: SoundName, index = 0) {
    if (!this.enabled) return;
    switch (name) {
      case "pop":
        return this.tone("sine", 520, 900, 0.09, 0.06);
      case "clack":
        this.tone("square", 900, 420, 0.06, 0.05);
        this.noise(0.07, 0.12, "highpass", 3000, 3000);
        return this.tone("sine", 160, 70, 0.1, 0.1);
      case "tick":
        return this.tone("square", 1700, 1250, 0.03, 0.02);
      case "nail":
        this.noise(0.06, 0.2, "bandpass", 2600, 900);
        this.tone("square", 240, 70, 0.05, 0.05);
        return this.tone("sine", 120, 50, 0.07, 0.12);
      case "hit": {
        const note = HIT_NOTES[index % HIT_NOTES.length];
        this.tone("triangle", note, note, 0.12, 0.045);
        return this.noise(0.03, 0.05, "bandpass", 2400, 1800);
      }
      case "thunk":
        this.tone("sine", 140, 42, 0.22, 0.3);
        this.noise(0.12, 0.2, "lowpass", 1800, 300);
        return this.noise(0.04, 0.12, "highpass", 4000, 2500);
      case "stamp":
        this.tone("sine", 190, 60, 0.09, 0.14);
        return this.noise(0.05, 0.08, "highpass", 3500, 2000);
      case "scratch":
        this.noise(0.34, 0.13, "bandpass", 1300, 4600);
        return this.noise(0.16, 0.06, "highpass", 5200, 3000, 0.14);
      case "whoosh":
        this.noise(0.55, 0.1, "bandpass", 600, 3000);
        return this.tone("sawtooth", 90, 220, 0.5, 0.02);
      case "lock":
        this.tone("triangle", 1319, 1319, 0.18, 0.05);
        return this.tone("triangle", 1976, 1976, 0.22, 0.035, 0.06);
      case "crack":
        this.tone("sine", 220, 70, 0.16, 0.08);
        return this.noise(0.35, 0.05, "highpass", 5200, 2600, 0.05);
      case "boom":
        this.tone("sine", 110, 38, 0.55, 0.22);
        this.noise(0.7, 0.14, "lowpass", 1400, 120);
        return this.noise(0.9, 0.03, "highpass", 5000, 3000, 0.12);
      case "fanfare":
        FANFARE_NOTES.forEach((note, i) => this.tone("square", note, note, 0.16, 0.04, i * 0.11));
        this.tone("square", 1047, 1047, 0.6, 0.035, 0.44);
        return this.tone("square", 784, 784, 0.6, 0.03, 0.44);
    }
  }

  dispose() {
    void this.context?.close();
    this.context = null;
  }
}
