// Web Audio API 16-bit JRPG sound synthesizer (Octopath-inspired tactile chimes & breaks)

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(680, 0.06, 'triangle', 0.05, 0, 880);
  }

  playPlace() {
    this.playTone(392, 0.09, 'triangle', 0.08, 0);
    this.playTone(587.33, 0.14, 'triangle', 0.07, 0.05);
  }

  playSword() {
    this.playTone(260, 0.08, 'sawtooth', 0.035, 0, 95);
  }

  playArrow() {
    this.playTone(920, 0.06, 'triangle', 0.03, 0, 460);
  }

  playMagic() {
    this.playTone(520, 0.11, 'sine', 0.04, 0, 780);
  }

  playShieldCrack() {
    this.playTone(1046, 0.07, 'square', 0.04, 0, 1480);
  }

  playBreak() {
    // Iconic crystalline shatter + heroic fifth chime
    this.playTone(1318.5, 0.12, 'square', 0.06, 0, 659);
    this.playTone(1567.98, 0.18, 'triangle', 0.08, 0.04);
    this.playTone(2093, 0.28, 'sine', 0.07, 0.09);
    this.playTone(523.25, 0.32, 'triangle', 0.07, 0.06);
  }

  playBoost(level: number) {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    const count = Math.min(notes.length, level + 2);
    for (let i = 0; i < count; i++) {
      this.playTone(notes[i], 0.16, 'triangle', 0.07, i * 0.055);
    }
  }

  playUpgrade() {
    this.playTone(440, 0.1, 'triangle', 0.07, 0);
    this.playTone(554.37, 0.1, 'triangle', 0.07, 0.07);
    this.playTone(659.25, 0.14, 'triangle', 0.08, 0.14);
    this.playTone(880, 0.24, 'sine', 0.08, 0.22);
  }

  playSummon(rarity: 'R' | 'SR' | 'SSR') {
    if (rarity === 'SSR') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      fanfare.forEach((n, idx) => {
        this.playTone(n, 0.26, 'triangle', 0.08, idx * 0.08);
      });
    } else if (rarity === 'SR') {
      [440, 554.37, 659.25, 880].forEach((n, idx) => {
        this.playTone(n, 0.18, 'triangle', 0.07, idx * 0.07);
      });
    } else {
      this.playTone(392, 0.12, 'triangle', 0.06, 0);
      this.playTone(523.25, 0.18, 'triangle', 0.06, 0.08);
    }
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const delays = [0, 0.12, 0.24, 0.36, 0.48];
    notes.forEach((n, i) => this.playTone(n, 0.26, 'triangle', 0.08, delays[i]));
  }

  playLevelUpCelebration(stars: number) {
    // Classic 16-bit JRPG ascending Level-Up fanfare + sparkling star-stamp chimes
    const fanfare =
      stars >= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0]
        : [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      this.playTone(n, 0.3, i >= 4 ? 'sine' : 'triangle', 0.075, i * 0.095);
    });
    // Staggered star-stamp sparkle pings synchronized with visual star bursts
    const starNotes = stars >= 3 ? [1046.5, 1318.5, 1567.98] : [1046.5, 1318.5];
    starNotes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'sine', 0.06, 0.24 + idx * 0.21, n * 1.12);
    });
  }

  playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => this.playTone(n, 0.28, 'sawtooth', 0.045, i * 0.16));
  }
}

export const sound = new RetroSoundEngine();
