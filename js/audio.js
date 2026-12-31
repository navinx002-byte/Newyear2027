/* ==========================================================================
   js/audio.js — "Starlight Over 2027" Cinematic Piano & Strings Soundtrack
   Zero external files: real stereo ConvolverNode hall reverb, multi-voice
   detuned strings, felt grand piano with hammer warmth, deep bass body,
   and delicate starlight celesta in E major (74 BPM).
   Starts automatically on "OPEN MY NEW YEAR SURPRISE" & loops continuously.
   ========================================================================== */

(function () {
  "use strict";

  const NOTES = {
    E2: 82.41,  Fs2: 92.50, Gs2: 103.83, A2: 110.00, B2: 123.47, Cs3: 138.59, Ds3: 155.56,
    E3: 164.81, Fs3: 185.00, Gs3: 207.65, A3: 220.00, B3: 246.94,
    Cs4: 277.18, Ds4: 311.13, E4: 329.63, Fs4: 369.99, Gs4: 415.30, A4: 440.00, B4: 493.88,
    Cs5: 554.37, Ds5: 622.25, E5: 659.25, Fs5: 739.99, Gs5: 830.61, A5: 880.00, B5: 987.77,
    Cs6: 1108.73, Ds6: 1244.51, E6: 1318.51
  };

  // Warm unhurried cinematic tempo
  const BPM = 74;
  const BEAT = 60 / BPM; // ~0.81s per beat
  const LOOP_BEATS = 32; // 8 bars * 4 beats (~25.9s seamless loop)

  // Lush 8-bar E major cinematic progression
  // [startBeat, durBeats, bass, padChord, pianoBrokenChord]
  const BARS = [
    [0,  4, "E2",  ["B3", "Ds4", "Gs4"],        ["E3", "B3", "Ds4", "Gs4", "B4", "Gs4", "Ds4", "B3"]],
    [4,  4, "Ds3", ["B3", "Cs4", "Fs4"],        ["Ds3", "B3", "Fs4", "B4", "Cs5", "B4", "Fs4", "B3"]],
    [8,  4, "Cs3", ["Gs3", "B3", "Ds4", "E4"],  ["Cs3", "Gs3", "B3", "E4", "Gs4", "E4", "B3", "Gs3"]],
    [12, 4, "A2",  ["E3", "B3", "Cs4", "E4"],   ["A2", "E3", "B3", "Cs4", "E4", "B3", "Cs4", "E4"]],
    [16, 4, "E2",  ["B3", "E4", "Gs4"],         ["E3", "B3", "E4", "Gs4", "B4", "E5", "B4", "Gs4"]],
    [20, 4, "Gs2", ["Ds3", "Fs3", "B3", "Ds4"], ["Gs2", "Ds3", "Fs3", "B3", "Ds4", "B3", "Fs3", "Ds3"]],
    [24, 4, "Fs2", ["Cs3", "E3", "A3", "Cs4"],  ["Fs2", "Cs3", "E3", "A3", "Cs4", "E4", "Cs4", "A3"]],
    [28, 4, "B2",  ["Fs3", "A3", "B3", "Ds4"],  ["B2", "Fs3", "B3", "E4", "Fs4", "Ds4", "B3", "Fs3"]]
  ];

  // Expressive, emotional, singable top-line melody with human velocity
  // [note, beatOffset, durationBeats, velocity]
  const MELODY = [
    // Bar 1–2
    ["Gs4", 0.0,  1.2, 0.72], ["B4",  1.0, 0.9, 0.76], ["Ds5", 2.0, 1.8, 0.88],
    ["Cs5", 4.0,  1.5, 0.80], ["B4",  5.5, 1.2, 0.68], ["Fs4", 6.7, 1.3, 0.64],

    // Bar 3–4
    ["Gs4", 8.0,  1.0, 0.72], ["B4",  9.0, 1.0, 0.78], ["E5",  10.0, 1.7, 0.90], ["Ds5", 11.5, 0.9, 0.70],
    ["Cs5", 12.0, 2.0, 0.82], ["B4",  14.0, 1.9, 0.72],

    // Bar 5–6 (heartfelt soaring lift)
    ["Gs4", 16.0, 0.9, 0.74], ["B4",  16.9, 0.8, 0.80], ["E5",  17.7, 1.3, 0.92], ["Gs5", 19.0, 1.6, 0.95],
    ["Fs5", 20.5, 1.4, 0.84], ["Ds5", 21.9, 1.2, 0.76], ["B4",  23.0, 1.2, 0.70],

    // Bar 7–8 (tender hopeful resolution)
    ["Cs5", 24.0, 1.4, 0.82], ["E5",  25.4, 1.2, 0.84], ["Ds5", 26.6, 1.4, 0.76],
    ["Cs5", 28.0, 1.2, 0.78], ["B4",  29.2, 1.1, 0.72], ["Fs4", 30.2, 0.9, 0.66], ["Gs4", 31.0, 1.2, 0.76]
  ];

  // Subtle crystalline high starlight notes
  const CELESTA = [
    ["E6", 2.0], ["B5", 6.0], ["Gs5", 10.0], ["E6", 14.0],
    ["Gs5", 19.2], ["Fs6" in NOTES ? "Fs6" : "Ds6", 22.0], ["E6", 25.5], ["B5", 29.8]
  ];

  class CelebrationAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.hammerBuffer = null;
      this.isPlaying = false;
      this.loopTimer = null;
      this.nextLoopTime = 0;
    }

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      // Gentle master limiter/compressor so chords always stay silky & balanced
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 3;
      comp.attack.value = 0.025;
      comp.release.value = 0.25;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      // Warm overall tone sheen
      const masterShelf = this.ctx.createBiquadFilter();
      masterShelf.type = "highshelf";
      masterShelf.frequency.value = 4200;
      masterShelf.gain.value = -3.5;

      // Real stereo concert-hall impulse response reverb
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createHallImpulse(3.2, 2.6);

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = "lowpass";
      reverbFilter.frequency.value = 3200;

      const reverbGain = this.ctx.createGain();
      reverbGain.gain.value = 0.44;

      this.reverbNode.connect(reverbFilter);
      reverbFilter.connect(reverbGain);
      reverbGain.connect(masterShelf);

      masterShelf.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.dryBus = masterShelf;
      this.hammerBuffer = this.createHammerBuffer();
      return this.ctx;
    }

    // Generates a lush, natural stereo concert-hall impulse response
    createHallImpulse(durationSec, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * durationSec);
      const impulse = this.ctx.createBuffer(2, length, rate);

      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          // Early fade-in prevents harsh slapback
          const env = Math.min(1, i / (rate * 0.018)) * Math.pow(1 - t, decay);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.55 + white * 0.45;
          data[i] = lp * env;
        }
      }
      return impulse;
    }

    // Soft tiny felt-hammer noise transient for realistic piano touch
    createHammerBuffer() {
      const len = Math.floor(this.ctx.sampleRate * 0.045);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 3);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
      return buf;
    }

    connectStereo(node, panValue, dryLevel, wetLevel) {
      if (this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = panValue;
        node.connect(panner);
        node = panner;
      }
      const d = this.ctx.createGain();
      d.gain.value = dryLevel;
      const w = this.ctx.createGain();
      w.gain.value = wetLevel;
      node.connect(d);
      node.connect(w);
      d.connect(this.dryBus);
      w.connect(this.reverbNode);
    }

    // Multi-partial warm felt grand piano voice
    playPiano(freq, startTime, duration, velocity = 0.75, pan = 0) {
      if (!this.ctx || !this.masterGain) return;

      const sum = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      const bright = Math.min(3800, freq * (2.6 + velocity * 3.0));
      filter.frequency.setValueAtTime(bright, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.45), startTime + duration + 0.9);
      filter.Q.value = 0.6;

      // Fundamental + slight stereo detuned twin + warm 2nd & 3rd partials
      const partials = [
        [1, 0,    "triangle", 0.56, duration + 1.25],
        [1, 1.4,  "sine",     0.42, duration + 1.35],
        [2, -0.8, "sine",     0.22, Math.min(duration * 0.95, 1.65)],
        [3, 1.1,  "sine",     0.07, Math.min(duration * 0.6, 0.95)]
      ];

      partials.forEach(([mult, cents, type, amp, rel]) => {
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, startTime);
        osc.detune.value = cents;

        const peak = amp * velocity * 0.24;
        env.gain.setValueAtTime(0.0001, startTime);
        env.gain.linearRampToValueAtTime(peak, startTime + 0.014);
        env.gain.exponentialRampToValueAtTime(peak * 0.45, startTime + 0.24);
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + rel);

        osc.connect(env);
        env.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + rel + 0.08);
      });

      // Subtle felt hammer kiss on melody notes
      if (velocity > 0.65 && this.hammerBuffer) {
        const hSrc = this.ctx.createBufferSource();
        hSrc.buffer = this.hammerBuffer;
        const hFilter = this.ctx.createBiquadFilter();
        hFilter.type = "bandpass";
        hFilter.frequency.value = Math.min(2200, freq * 2.5);
        hFilter.Q.value = 1.1;
        const hGain = this.ctx.createGain();
        hGain.gain.value = velocity * 0.09;
        hSrc.connect(hFilter);
        hFilter.connect(hGain);
        hGain.connect(sum);
        hSrc.start(startTime);
      }

      filter.connect(sum);
      this.connectStereo(sum, pan, 0.85, 0.62);
    }

    // Lush 3-voice detuned cinematic string pad
    playStringPad(noteNames, startTime, duration) {
      if (!this.ctx || !this.masterGain) return;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(760, startTime);
      filter.frequency.linearRampToValueAtTime(1420, startTime + duration * 0.48);
      filter.frequency.linearRampToValueAtTime(840, startTime + duration + 0.9);
      filter.Q.value = 0.5;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.115, startTime + 0.85);
      env.gain.setValueAtTime(0.105, startTime + Math.max(1.0, duration - 0.55));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 1.1);

      noteNames.forEach((name, idx) => {
        const freq = NOTES[name];
        if (!freq) return;

        // 3 detuned voices per note create a wide silky ensemble
        [-7, 0, 7].forEach((cents) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = cents === 0 ? "sawtooth" : "triangle";
          osc.frequency.setValueAtTime(freq, startTime);
          osc.detune.value = cents + (idx % 2 === 0 ? 1.5 : -1.5);
          g.gain.value = cents === 0 ? 0.16 : 0.22;

          osc.connect(g);
          g.connect(filter);
          osc.start(startTime);
          osc.stop(startTime + duration + 1.2);
        });
      });

      filter.connect(env);
      this.connectStereo(env, 0, 0.52, 0.88);
    }

    // Deep, warm acoustic bass anchor
    playBass(freq, startTime, duration) {
      if (!this.ctx || !this.masterGain) return;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.16;

      filter.type = "lowpass";
      filter.frequency.value = 340;

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.22, startTime + 0.09);
      env.gain.exponentialRampToValueAtTime(0.11, startTime + duration * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.65);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(env);

      this.connectStereo(env, 0, 0.92, 0.24);
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.72);
      osc2.stop(startTime + duration + 0.72);
    }

    // Delicate crystalline starlight celesta accent
    playCelesta(freq, startTime, pan = 0) {
      if (!this.ctx || !this.masterGain) return;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 3, startTime);

      const over = this.ctx.createGain();
      over.gain.setValueAtTime(0.035, startTime);
      over.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.6);

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.075, startTime + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.1);

      osc1.connect(env);
      osc2.connect(over);
      over.connect(env);

      this.connectStereo(env, pan, 0.48, 0.92);
      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + 2.2);
      osc2.stop(startTime + 2.2);
    }

    scheduleLoop(startTime) {
      if (!this.isPlaying || !this.ctx) return;

      BARS.forEach(([beat, dur, bassNote, padNotes, arpNotes]) => {
        const barStart = startTime + beat * BEAT;
        const barDur = dur * BEAT;

        if (NOTES[bassNote]) {
          this.playBass(NOTES[bassNote], barStart, barDur);
        }

        this.playStringPad(padNotes, barStart, barDur);

        // Rolling expressive piano accompaniment across stereo image
        const step = barDur / arpNotes.length;
        arpNotes.forEach((name, idx) => {
          const freq = NOTES[name];
          if (!freq) return;
          const humanShift = (idx % 2 === 1 ? 0.012 : 0);
          const vel = idx === 0 ? 0.46 : (idx === 4 ? 0.40 : 0.31);
          const pan = -0.35 + (idx / arpNotes.length) * 0.7;
          this.playPiano(freq, barStart + idx * step + humanShift, step * 2.2, vel, pan);
        });
      });

      // Heartfelt soaring melody with gentle stereo center-right placement
      MELODY.forEach(([name, beat, dur, vel], idx) => {
        const freq = NOTES[name];
        if (!freq) return;
        const pan = 0.08 + Math.sin(idx * 0.7) * 0.14;
        this.playPiano(freq, startTime + beat * BEAT, dur * BEAT, vel, pan);
      });

      // Delicate starlight sparkle notes
      CELESTA.forEach(([name, beat], idx) => {
        const freq = NOTES[name];
        if (!freq) return;
        this.playCelesta(freq, startTime + beat * BEAT, idx % 2 === 0 ? -0.45 : 0.45);
      });

      const loopDurationMs = LOOP_BEATS * BEAT * 1000;
      this.nextLoopTime = startTime + LOOP_BEATS * BEAT;

      clearTimeout(this.loopTimer);
      this.loopTimer = setTimeout(() => {
        if (this.isPlaying) {
          this.scheduleLoop(Math.max(this.nextLoopTime, this.ctx.currentTime + 0.05));
        }
      }, Math.max(500, loopDurationMs - 300));
    }

    async toggle() {
      if (this.isPlaying) {
        this.stop();
        return false;
      }
      await this.start();
      return this.isPlaying;
    }

    async start() {
      if (this.isPlaying) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch (err) {
          return;
        }
      }

      this.isPlaying = true;
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.88, now + 0.65);

      this.scheduleLoop(now + 0.08);
    }

    stop() {
      this.isPlaying = false;
      clearTimeout(this.loopTimer);
      if (!this.ctx || !this.masterGain) return;

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }

    // Soft shimmering celesta flourish for opening the gift box or cheering
    playChime() {
      if (!this.isPlaying || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      [NOTES.B4, NOTES.Ds5, NOTES.Gs5, NOTES.B5].forEach((freq, i) => {
        this.playCelesta(freq, now + i * 0.08, -0.3 + i * 0.2);
      });
    }
  }

  window.CelebrationAudio = new CelebrationAudio();
})();
