/* ==========================================================================
   js/audio.js — "Golden Starlight 2027" Seamless AudioBuffer Soundtrack
   Renders the entire 22.86-second stereo track into ONE single PCM AudioBuffer
   (circularly wrapped hall reverb, zero clipping, mathematically seamless loop)
   using fast phasor synthesis, pre-baked silently on load so clicking
   "OPEN MY NEW YEAR SURPRISE" starts INSTANTLY with zero dropouts or lag!
   ========================================================================== */

(function () {
  "use strict";

  const MIDI_TO_HZ = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Classic, joyful, deeply uplifting 8-bar C-major progression (84 BPM -> ~22.86s loop)
  const BPM = 84;
  const BEAT_SEC = 60 / BPM;
  const TOTAL_BEATS = 32;
  const DURATION_SEC = TOTAL_BEATS * BEAT_SEC;
  const RENDER_SAMPLE_RATE = 22050; // Nyquist 11kHz: crystal warm & ultra-fast

  // [startBeat, durBeats, bassMidi, padMidis, arpMidis]
  const CHORDS = [
    [0,  4, 48, [60, 64, 67, 71], [60, 64, 67, 72, 67, 64, 67, 72]], // Cmaj7
    [4,  4, 47, [59, 62, 67, 71], [59, 62, 67, 71, 67, 62, 67, 71]], // G/B
    [8,  4, 45, [57, 60, 64, 67], [57, 60, 64, 69, 64, 60, 64, 67]], // Am7
    [12, 4, 41, [57, 60, 64, 65], [53, 57, 60, 64, 65, 64, 60, 57]], // Fmaj7
    [16, 4, 48, [60, 64, 67, 72], [60, 64, 67, 72, 76, 72, 67, 64]], // C
    [20, 4, 40, [59, 62, 64, 67], [55, 59, 62, 67, 71, 67, 62, 59]], // Em7
    [24, 4, 50, [57, 60, 62, 65], [57, 60, 62, 65, 69, 65, 62, 60]], // Dm7
    [28, 4, 43, [59, 62, 65, 67], [55, 59, 62, 67, 69, 67, 62, 59]]  // G7sus/G
  ];

  // Expressive, warm, singable piano melody [midi, beat, durBeats, velocity]
  const MELODY = [
    [76, 0.0,  1.2, 0.85], [79, 1.0,  1.0, 0.90], [76, 2.0,  1.8, 0.80],
    [74, 4.0,  1.2, 0.82], [79, 5.2,  1.0, 0.86], [71, 6.3,  1.5, 0.76],

    [72, 8.0,  1.1, 0.80], [76, 9.1,  1.0, 0.86], [79, 10.2, 1.6, 0.90],
    [77, 12.0, 1.2, 0.84], [76, 13.2, 1.1, 0.80], [72, 14.3, 1.6, 0.78],

    [76, 16.0, 0.9, 0.86], [79, 16.9, 0.9, 0.92], [84, 17.8, 1.9, 0.96],
    [83, 20.0, 1.1, 0.86], [79, 21.1, 1.1, 0.84], [76, 22.2, 1.6, 0.80],

    [77, 24.0, 1.1, 0.84], [76, 25.1, 1.0, 0.82], [74, 26.1, 1.7, 0.80],
    [74, 28.0, 1.0, 0.80], [76, 29.0, 1.0, 0.82], [74, 30.0, 0.9, 0.78], [71, 30.9, 1.0, 0.74]
  ];

  // Soft twinkling music-box sparkle accents [midi, beat]
  const SPARKLES = [
    [84, 2.0], [79, 6.0], [88, 10.2], [84, 14.0],
    [88, 18.0], [83, 21.5], [84, 25.5], [86, 29.5]
  ];

  function addPianoNote(L, R, sampleRate, totalSamples, startSec, durSec, freq, amp, pan) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor((durSec + 1.35) * sampleRate);
    const panAngle = (pan + 1) * (Math.PI / 4);
    const gL = Math.cos(panAngle) * amp;
    const gR = Math.sin(panAngle) * amp;

    const w1 = (2 * Math.PI * freq) / sampleRate;
    const w2 = (2 * Math.PI * freq * 2.001) / sampleRate;
    const w3 = (2 * Math.PI * freq * 3.002) / sampleRate;
    const c1 = Math.cos(w1), s1 = Math.sin(w1);
    const c2 = Math.cos(w2), s2 = Math.sin(w2);
    const c3 = Math.cos(w3), s3 = Math.sin(w3);

    const attackSamples = Math.max(1, Math.floor(0.012 * sampleRate));
    const e1Mul = Math.exp(-(2.1 / (durSec + 0.65)) / sampleRate);
    const e2Mul = Math.exp(-(3.8 / (durSec + 0.45)) / sampleRate);
    const e3Mul = Math.exp(-(6.5 / (durSec + 0.35)) / sampleRate);

    let x1 = 1, y1 = 0, x2 = 1, y2 = 0, x3 = 1, y3 = 0;
    let e1 = 0.66, e2 = 0.24, e3 = 0.09;

    for (let i = 0; i < len; i++) {
      const idx = (startIdx + i) % totalSamples;
      const att = i < attackSamples ? i / attackSamples : 1;
      const body = (y1 * e1 + y2 * e2 + y3 * e3) * att;
      L[idx] += body * gL;
      R[idx] += body * gR;

      let t = x1 * c1 - y1 * s1; y1 = x1 * s1 + y1 * c1; x1 = t;
      t = x2 * c2 - y2 * s2; y2 = x2 * s2 + y2 * c2; x2 = t;
      t = x3 * c3 - y3 * s3; y3 = x3 * s3 + y3 * c3; x3 = t;
      e1 *= e1Mul; e2 *= e2Mul; e3 *= e3Mul;
    }
  }

  function addStringPad(L, R, sampleRate, totalSamples, startSec, durSec, midis, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const relSec = 1.4;
    const durSamples = Math.floor(durSec * sampleRate);
    const relSamples = Math.floor(relSec * sampleRate);
    const attSamples = Math.floor(0.72 * sampleRate);
    const len = durSamples + relSamples;
    const perVoiceAmp = amp / (midis.length * 2);

    midis.forEach((m, vIdx) => {
      const baseHz = MIDI_TO_HZ(m);
      const detune = vIdx % 2 === 0 ? 1.003 : 0.997;
      const wL = (2 * Math.PI * baseHz * 0.9985) / sampleRate;
      const wR = (2 * Math.PI * baseHz * 1.0015 * detune) / sampleRate;
      const cL = Math.cos(wL), sL = Math.sin(wL);
      const cR = Math.cos(wR), sR = Math.sin(wR);
      const cL2 = Math.cos(wL * 2), sL2 = Math.sin(wL * 2);
      const cR2 = Math.cos(wR * 2), sR2 = Math.sin(wR * 2);

      let xL = Math.cos(vIdx * 0.7), yL = Math.sin(vIdx * 0.7);
      let xR = xL, yR = yL;
      let xL2 = xL, yL2 = yL, xR2 = xL, yR2 = yL;

      for (let i = 0; i < len; i++) {
        let env = 1;
        if (i < attSamples) env = i / attSamples;
        else if (i > durSamples) env = 1 - (i - durSamples) / relSamples;

        const scale = env * env * (3 - 2 * env) * perVoiceAmp; // smoothstep envelope
        const idx = (startIdx + i) % totalSamples;
        L[idx] += (yL + 0.16 * yL2) * scale;
        R[idx] += (yR + 0.16 * yR2) * scale;

        let t = xL * cL - yL * sL; yL = xL * sL + yL * cL; xL = t;
        t = xR * cR - yR * sR; yR = xR * sR + yR * cR; xR = t;
        t = xL2 * cL2 - yL2 * sL2; yL2 = xL2 * sL2 + yL2 * cL2; xL2 = t;
        t = xR2 * cR2 - yR2 * sR2; yR2 = xR2 * sR2 + yR2 * cR2; xR2 = t;
      }
    });
  }

  function addBassNote(L, R, sampleRate, totalSamples, startSec, durSec, freq, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const durSamples = Math.floor(durSec * sampleRate);
    const relSamples = Math.floor(0.65 * sampleRate);
    const attSamples = Math.floor(0.06 * sampleRate);
    const len = durSamples + relSamples;

    const w1 = (2 * Math.PI * freq) / sampleRate;
    const w2 = w1 * 2;
    const c1 = Math.cos(w1), s1 = Math.sin(w1);
    const c2 = Math.cos(w2), s2 = Math.sin(w2);
    const eMul = Math.exp(-0.42 / sampleRate);

    let x1 = 1, y1 = 0, x2 = 1, y2 = 0, dec = 1;
    for (let i = 0; i < len; i++) {
      let env = dec;
      if (i < attSamples) env *= i / attSamples;
      else if (i > durSamples) env *= 1 - (i - durSamples) / relSamples;

      const s = (0.85 * y1 + 0.15 * y2) * env * amp;
      const idx = (startIdx + i) % totalSamples;
      L[idx] += s;
      R[idx] += s;

      let t = x1 * c1 - y1 * s1; y1 = x1 * s1 + y1 * c1; x1 = t;
      t = x2 * c2 - y2 * s2; y2 = x2 * s2 + y2 * c2; x2 = t;
      dec *= eMul;
    }
  }

  function addSparkle(L, R, sampleRate, totalSamples, startSec, freq, amp, pan) {
    const startIdx = Math.floor(startSec * sampleRate);
    const len = Math.floor(1.8 * sampleRate);
    const w1 = (2 * Math.PI * freq) / sampleRate;
    const w2 = w1 * 2;
    const c1 = Math.cos(w1), s1 = Math.sin(w1);
    const c2 = Math.cos(w2), s2 = Math.sin(w2);
    const e1Mul = Math.exp(-2.8 / sampleRate);
    const e2Mul = Math.exp(-5.0 / sampleRate);
    const panAngle = (pan + 1) * (Math.PI / 4);
    const gL = Math.cos(panAngle) * amp;
    const gR = Math.sin(panAngle) * amp;

    let x1 = 1, y1 = 0, x2 = 1, y2 = 0, e1 = 0.78, e2 = 0.22;
    for (let i = 0; i < len; i++) {
      const att = i < 120 ? i / 120 : 1;
      const s = (y1 * e1 + y2 * e2) * att;
      const idx = (startIdx + i) % totalSamples;
      L[idx] += s * gL;
      R[idx] += s * gR;

      let t = x1 * c1 - y1 * s1; y1 = x1 * s1 + y1 * c1; x1 = t;
      t = x2 * c2 - y2 * s2; y2 = x2 * s2 + y2 * c2; x2 = t;
      e1 *= e1Mul; e2 *= e2Mul;
    }
  }

  // Circular stereo reverb so the tail wraps seamlessly into sample 0!
  function applyCircularReverb(L, R, sampleRate) {
    const n = L.length;
    const outL = new Float32Array(n);
    const outR = new Float32Array(n);

    const dL1 = Math.floor(0.11 * sampleRate), dL2 = Math.floor(0.27 * sampleRate), dL3 = Math.floor(0.46 * sampleRate), dL4 = Math.floor(0.71 * sampleRate);
    const dR1 = Math.floor(0.14 * sampleRate), dR2 = Math.floor(0.32 * sampleRate), dR3 = Math.floor(0.53 * sampleRate), dR4 = Math.floor(0.79 * sampleRate);

    for (let i = 0; i < n; i++) {
      const iL1 = (i - dL1 + n) % n, iL2 = (i - dL2 + n) % n, iL3 = (i - dL3 + n) % n, iL4 = (i - dL4 + n) % n;
      const iR1 = (i - dR1 + n) % n, iR2 = (i - dR2 + n) % n, iR3 = (i - dR3 + n) % n, iR4 = (i - dR4 + n) % n;

      const wetL =
        0.22 * (L[iL1] + 0.35 * R[iL1]) +
        0.18 * (L[iL2] + 0.35 * R[iL2]) +
        0.13 * (L[iL3] + 0.35 * R[iL3]) +
        0.08 * (L[iL4] + 0.35 * R[iL4]);

      const wetR =
        0.22 * (R[iR1] + 0.35 * L[iR1]) +
        0.17 * (R[iR2] + 0.35 * L[iR2]) +
        0.12 * (R[iR3] + 0.35 * L[iR3]) +
        0.08 * (R[iR4] + 0.35 * L[iR4]);

      outL[i] = Math.tanh((L[i] * 0.78 + wetL * 0.55) * 1.15);
      outR[i] = Math.tanh((R[i] * 0.78 + wetR * 0.55) * 1.15);
    }

    let peak = 0;
    for (let i = 0; i < n; i++) {
      const aL = outL[i] < 0 ? -outL[i] : outL[i];
      const aR = outR[i] < 0 ? -outR[i] : outR[i];
      if (aL > peak) peak = aL;
      if (aR > peak) peak = aR;
    }

    const norm = peak > 0.001 ? 0.82 / peak : 1;
    for (let i = 0; i < n; i++) {
      L[i] = outL[i] * norm;
      R[i] = outR[i] * norm;
    }
  }

  function renderTrackChannels(sampleRate = RENDER_SAMPLE_RATE) {
    const totalSamples = Math.floor(DURATION_SEC * sampleRate);
    const L = new Float32Array(totalSamples);
    const R = new Float32Array(totalSamples);

    CHORDS.forEach(([beat, dur, bassMidi, padMidis, arpMidis]) => {
      const startSec = beat * BEAT_SEC;
      const durSec = dur * BEAT_SEC;

      addBassNote(L, R, sampleRate, totalSamples, startSec, durSec, MIDI_TO_HZ(bassMidi), 0.25);
      addStringPad(L, R, sampleRate, totalSamples, startSec, durSec, padMidis, 0.22);

      const stepSec = durSec / arpMidis.length;
      arpMidis.forEach((m, idx) => {
        const pan = -0.38 + (idx / arpMidis.length) * 0.76;
        const amp = idx === 0 ? 0.14 : (idx === 4 ? 0.12 : 0.095);
        addPianoNote(L, R, sampleRate, totalSamples, startSec + idx * stepSec, stepSec * 1.8, MIDI_TO_HZ(m), amp, pan);
      });
    });

    MELODY.forEach(([midi, beat, dur, vel], idx) => {
      const pan = 0.06 + Math.sin(idx * 0.75) * 0.14;
      addPianoNote(L, R, sampleRate, totalSamples, beat * BEAT_SEC, dur * BEAT_SEC, MIDI_TO_HZ(midi), vel * 0.24, pan);
    });

    SPARKLES.forEach(([midi, beat], idx) => {
      addSparkle(L, R, sampleRate, totalSamples, beat * BEAT_SEC, MIDI_TO_HZ(midi), 0.065, idx % 2 === 0 ? -0.45 : 0.45);
    });

    applyCircularReverb(L, R, sampleRate);
    return { L, R, sampleRate, totalSamples };
  }

  class CelebrationAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.preRendered = null;
      this.audioBuffer = null;
      this.source = null;
      this.isPlaying = false;
    }

    preBake() {
      if (!this.preRendered) {
        this.preRendered = renderTrackChannels(RENDER_SAMPLE_RATE);
      }
      return this.preRendered;
    }

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      return this.ctx;
    }

    ensureBuffer() {
      if (this.audioBuffer || !this.ctx) return this.audioBuffer;
      const rendered = this.preBake();
      const buf = this.ctx.createBuffer(2, rendered.totalSamples, rendered.sampleRate);
      buf.getChannelData(0).set(rendered.L);
      buf.getChannelData(1).set(rendered.R);
      this.audioBuffer = buf;
      return buf;
    }

    async start() {
      if (this.isPlaying) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch (e) {
          return;
        }
      }

      const buffer = this.ensureBuffer();
      if (!buffer) return;

      if (this.source) {
        try { this.source.stop(); } catch (e) {}
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = buffer.duration;
      src.connect(this.masterGain);

      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0.0001, now);
      this.masterGain.gain.linearRampToValueAtTime(0.9, now + 0.3);

      src.start(now);
      this.source = src;
      this.isPlaying = true;
    }

    stop() {
      this.isPlaying = false;
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      if (this.source) {
        const old = this.source;
        this.source = null;
        setTimeout(() => {
          try { old.stop(); } catch (e) {}
        }, 360);
      }
    }

    async toggle() {
      if (this.isPlaying) {
        this.stop();
        return false;
      }
      await this.start();
      return this.isPlaying;
    }

    playChime() {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [72, 76, 79, 84].forEach((midi, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(MIDI_TO_HZ(midi), now + i * 0.065);
        g.gain.setValueAtTime(0.0001, now + i * 0.065);
        g.gain.linearRampToValueAtTime(0.07, now + i * 0.065 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + 0.85);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.9);
      });
    }
  }

  const instance = new CelebrationAudio();
  window.CelebrationAudio = instance;
  window.__renderTrackChannels = renderTrackChannels;

  // Pre-bake silently while visitor views the Welcome screen so playback starts in 0ms!
  if (typeof window.setTimeout === "function") {
    window.setTimeout(() => {
      try { instance.preBake(); } catch (e) {}
    }, 120);
  }
})();
