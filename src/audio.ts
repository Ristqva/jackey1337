export class Sfx {
  private ctx: AudioContext | null = null;

  unlock(): void {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
    } catch {
      this.ctx = null;
    }
  }

  swing(): void {
    this.tone(180, 0.08, "sawtooth", 0.05, 90);
  }

  hit(): void {
    this.tone(420, 0.07, "square", 0.07, 180);
    this.noise(0.05, 0.04);
  }

  kill(): void {
    this.tone(660, 0.12, "triangle", 0.08, 990);
    this.tone(220, 0.16, "sawtooth", 0.05, 80);
  }

  dash(): void {
    this.tone(140, 0.1, "sine", 0.05, 420);
  }

  hurt(): void {
    this.tone(90, 0.14, "sawtooth", 0.08, 50);
  }

  boss(): void {
    this.tone(70, 0.4, "sawtooth", 0.1, 40);
    this.tone(180, 0.35, "square", 0.05, 90);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    endFreq: number,
  ): void {
    if (!this.ctx) return;
    try {
      this.playTone(freq, dur, type, gain, endFreq);
    } catch {
      this.ctx = null;
    }
  }

  private playTone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    endFreq: number,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number): void {
    if (!this.ctx) return;
    try {
      this.playNoise(dur, gain);
    } catch {
      this.ctx = null;
    }
  }

  private playNoise(dur: number, gain: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
  }
}
