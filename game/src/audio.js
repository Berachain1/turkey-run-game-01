// All sound in Gobble Dash is synthesized live with WebAudio: no audio files,
// no network, just oscillators and gain envelopes. Every call is guarded so
// a browser without audio still plays the game silently.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(f0, f1, dur, type, vol, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    try {
      const t0 = ctx.currentTime + delay;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(1, f0), t0);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    } catch {
      // Silence is fine: the game never depends on sound.
    }
  }

  gobble() {
    this._tone(520, 380, 0.09, 'square', 0.1);
    this._tone(470, 330, 0.09, 'square', 0.1, 0.1);
    this._tone(430, 300, 0.13, 'square', 0.1, 0.2);
  }

  dash() {
    this._tone(280, 920, 0.18, 'sawtooth', 0.08);
  }

  pickup() {
    this._tone(660, 990, 0.12, 'sine', 0.12);
  }

  hit() {
    this._tone(170, 55, 0.22, 'sine', 0.22);
  }

  spotted() {
    this._tone(880, 880, 0.09, 'square', 0.1);
    this._tone(1174, 1174, 0.12, 'square', 0.1, 0.11);
  }

  stageClear() {
    this._tone(523, 523, 0.1, 'triangle', 0.12);
    this._tone(659, 659, 0.1, 'triangle', 0.12, 0.1);
    this._tone(784, 784, 0.16, 'triangle', 0.12, 0.2);
  }

  caught() {
    this._tone(392, 392, 0.16, 'sawtooth', 0.1);
    this._tone(330, 330, 0.16, 'sawtooth', 0.1, 0.17);
    this._tone(262, 262, 0.16, 'sawtooth', 0.1, 0.34);
    this._tone(196, 160, 0.4, 'sawtooth', 0.1, 0.51);
  }

  escaped() {
    this._tone(523, 523, 0.12, 'triangle', 0.12);
    this._tone(659, 659, 0.12, 'triangle', 0.12, 0.12);
    this._tone(784, 784, 0.12, 'triangle', 0.12, 0.24);
    this._tone(1046, 1046, 0.3, 'triangle', 0.12, 0.36);
  }

  click() {
    this._tone(740, 740, 0.05, 'sine', 0.08);
  }
}
