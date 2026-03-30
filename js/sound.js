// sound.js — Procedural Web Audio API sound effects with per-theme character

import { getSfxVolume } from './settings.js';

// Wave type per stage (1-indexed, index 0 unused)
const STAGE_WAVE = [
  null,
  'square',    // Stage 1: Classic beep
  'sine',      // Stage 2: Sine with vibrato
  'triangle',  // Stage 3: Soft triangle
  'sawtooth',  // Stage 4: Harsh sawtooth
  'sine',      // Stage 5: Clean, spacey sine
  'square',    // Stage 6: Distorted square (bit-crush applied separately)
];

export class Sound {
  constructor() {
    this.ctx = null; // Created on first user gesture to satisfy browser policy
    this.masterGain = null;
  }

  // Must be called from a user interaction event (click/touch)
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    this.setVolume(getSfxVolume());
  }

  // Set master volume (0-100)
  setVolume(val) {
    if (!this.masterGain) return;
    this.masterGain.gain.value = Math.max(0, Math.min(1, val / 100));
  }

  // Get wave type for current stage
  _waveForStage(stage) {
    return STAGE_WAVE[stage] || 'square';
  }

  // Helper: play a tone at given frequency for given duration
  _tone(freq, duration, type = 'square', volume = 0.15) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + duration);
  }

  // Stage 2 vibrato: sine with frequency modulation
  _toneWithVibrato(freq, duration, volume = 0.15) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const lfo = this.ctx.createOscillator(); // Low-frequency oscillator for vibrato
    const lfoGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    lfo.type = 'sine';
    lfo.frequency.value = 6; // 6Hz vibrato rate
    lfoGain.gain.value = 15; // ±15Hz frequency wobble

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(this.masterGain);

    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + duration);
    lfo.stop(t + duration);
  }

  // Stage 6 bit-crush: alternate rapidly between two nearby frequencies
  _toneBitCrush(freq, duration, volume = 0.12) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const STEP_COUNT = 8;
    const stepDur = duration / STEP_COUNT;

    for (let i = 0; i < STEP_COUNT; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      // Alternate between freq and freq+30 for crushed sound
      osc.frequency.value = i % 2 === 0 ? freq : freq + 30;
      const start = t + i * stepDur;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + stepDur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + stepDur);
    }
  }

  // Play a themed tone — routes to the right synth for the stage
  _themedTone(freq, duration, stage, volume = 0.15) {
    if (stage === 2) {
      this._toneWithVibrato(freq, duration, volume);
    } else if (stage === 6) {
      this._toneBitCrush(freq, duration, volume);
    } else {
      this._tone(freq, duration, this._waveForStage(stage), volume);
    }
  }

  // Short high beep — ball hits top/bottom wall
  wallBounce(stage = 1) {
    this._themedTone(600, 0.08, stage, 0.1);
  }

  // Slightly lower beep — ball hits a paddle
  paddleBounce(stage = 1) {
    this._themedTone(400, 0.1, stage, 0.12);
  }

  // Ascending flourish — player scores a point
  playerScore(stage = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const wave = this._waveForStage(stage);
    [523, 659, 784].forEach((freq, i) => {
      if (stage === 6) {
        // Bit-crush variant for each note
        setTimeout(() => this._toneBitCrush(freq, 0.15, 0.12), i * 100);
      } else if (stage === 2) {
        setTimeout(() => this._toneWithVibrato(freq, 0.2, 0.12), i * 100);
      } else {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.15, t + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.2);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t + i * 0.1);
        osc.stop(t + i * 0.1 + 0.2);
      }
    });
  }

  // Descending tone — opponent scores
  opponentScore(stage = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const wave = this._waveForStage(stage);
    [400, 300, 200].forEach((freq, i) => {
      if (stage === 6) {
        setTimeout(() => this._toneBitCrush(freq, 0.15, 0.08), i * 120);
      } else if (stage === 2) {
        setTimeout(() => this._toneWithVibrato(freq, 0.2, 0.08), i * 120);
      } else {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, t + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.2);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t + i * 0.12);
        osc.stop(t + i * 0.12 + 0.2);
      }
    });
  }

  // Triumphant multi-note fanfare — player wins the game
  win() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = t + i * 0.12;
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  // Losing sound — sadder version
  lose() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [400, 350, 300, 200];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const start = t + i * 0.15;
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  // Paddle bounce with combo pitch ramp
  paddleBounceCombo(stage = 1, rallyCount = 0) {
    const pitchMult = Math.min(1 + rallyCount * 0.04, 2.0);
    this._themedTone(400 * pitchMult, 0.1, stage, 0.12);
  }

  // Triumphant 8-note ascending fanfare — player wins a stage
  stageFanfare() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [523, 587, 659, 698, 784, 880, 988, 1047];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = t + i * 0.1;
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  // Grand 12-note ascending fanfare — player wins the whole game
  grandFinale() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = [392, 440, 494, 523, 587, 659, 698, 784, 880, 988, 1047, 1175];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = t + i * 0.1;
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  // Whoosh sound for theme transition
  themeTransition() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    // Sweep frequency from low to high for a "whoosh" effect
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.3);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }
}
