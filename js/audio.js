/* ==========================================================================
   js/audio.js — "Starlight Over 2027" Cinematic Piano & Strings Soundtrack
   Lightweight lookahead scheduler (~12–20 active voices at a time) so playback
   never crackles, drifts, or cuts out — even alongside fireworks on mobile.
   Features real stereo ConvolverNode hall reverb, warm felt piano, silky
   detuned strings, deep bass warmth, and delicate starlight celesta.
   Starts automatically on "OPEN MY NEW YEAR SURPRISE" & loops seamlessly.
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

  const BPM = 76;
  const BEAT = 60 / BPM; // ~0.789s per beat
  const LOOP_BEATS = 32; // 8 bars * 4 beats (~25.26s seamless loop)
  const LOOKAHEAD_SEC = 1.6;
  const TICK_MS = 220;

  // Clean, consonant, deeply uplifting 8-bar E major progression
  // [beat, dur, bass, padChord, arpNotes]
  const BARS = [
    [0,  4, "E2",  ["B3", "Ds4", "Gs4"],       ["E3", "B3", "Ds4", "Gs4", "B4", "Gs4", "Ds4", "B3"]],
    [4,  4, "Ds3", ["B3", "Fs4", "B4"],        ["Ds3", "B3", "Fs4", "B4", "Cs5", "B4", "Fs4", "B3"]],
    [8,  4, "Cs3", ["Gs3", "B3", "E4"],        ["Cs3", "Gs3", "B3", "E4", "Gs4", "E4", "B3", "Gs3"]],
    [12, 4, "A2",  ["E3", "B3", "Cs4"],        ["A2", "E3", "B3", "Cs4", "E4", "B3", "Cs4", "E4"]],
    [16, 4, "E2",  ["B3", "E4", "Gs4"],        ["E3", "B3", "E4", "Gs4", "B4", "E5", "B4", "Gs4"]],
    [20, 4, "Gs2", ["Ds3", "Fs3", "B3"],       ["Gs2", "Ds3", "Fs3", "B3", "Ds4", "B3", "Fs3", "Ds3"]],
    [24, 4, "Fs2", ["Cs3", "E3", "A3"],        ["Fs2", "Cs3", "E3", "A3", "Cs4", "E4", "Cs4", "A3"]],
    [28, 4, "B2",  ["Fs3", "B3", "Ds4"],       ["B2", "Fs3", "B3", "Ds4", "Fs4", "Ds4", "B3", "Fs3"]]
  ];

  // Expressive, singable top-line melody resolving cleanly back to Bar 1
  // [note, beatOffset, durBeats, velocity]
  const MELODY = [
    // Bars 1–2
    ["Gs4", 0.0,  1.2, 0.72], ["B4",  1.0,  0.95, 0.76], ["Ds5", 2.0,  1.8,  0.86],
    ["Cs5", 4.0,  1.45, 0.80], ["B4",  5.5,  1.15, 0.70], ["Fs4", 6.7,  1.25, 0.66],

    // Bars 3–4
    ["Gs4", 8.0,  0.95, 0.72], ["B4",  9.0,  0.95, 0.78], ["E5",  10.0, 1.5,  0.88], ["Ds5", 11.5, 0.75, 0.70],
    ["Cs5", 12.0, 1.85, 0.80], ["B4",  14.0, 1.85, 0.72],

    // Bars 5–6 (soaring emotional lift)
    ["Gs4", 16.0, 0.85, 0.74], ["B4",  16.9, 0.8,  0.80], ["E5",  17.7, 1.3,  0.90], ["Gs5", 19.0, 1.45, 0.92],
    ["Fs5", 20.5, 1.35, 0.82], ["Ds5", 21.9, 1.1,  0.75], ["B4",  23.0, 1.15, 0.70],

    // Bars 7–8 (smooth, complete, harmonious resolution leading home to E)
    ["Cs5", 24.0, 1.35, 0.80], ["E5",  25.35, 1.15, 0.84], ["Ds5", 26.5, 1.35, 0.76],
    ["Cs5", 28.0, 1.0,  0.76], ["B4",  29.0,  1.1,  0.74], ["A4",  30.1, 0.9,  0.68], ["Fs4", 31.0, 0.95, 0.72]
  ];

  // Delicate starlight celesta notes
  const CELESTA = [
    ["E6", 2.0], ["B5", 6.0], ["Gs5", 10.0], ["E6", 14.0],
    ["Gs5", 19.2], ["Ds6", 22.0], ["E6", 25.4], ["B5", 29.0]
  ];

  class CelebrationAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.dryBus = null;
      this.reverbNode = null;
      this.isPlaying = false;
      this.schedulerTimer = null;
      this.events = [];
      this.nextEventIndex = 0;
      this.loopStartTime = 0;
    }

    buildEventTimeline() {
      const list = [];

      BARS.forEach(([beat, dur, bassNote, padNotes, arpNotes]) => {
        list.push({ beat, type: "bass", note: bassNote, dur });
        list.push({ beat, type: "pad", notes: padNotes, dur });

        const step = dur / arpNotes.length;
        arpNotes.forEach((name, idx) => {
          list.push({
            beat: beat + idx * step,
            type: "arp",
            note: name,
            dur: step * 2.1,
            vel: idx === 0 ? 0.44 : (idx === 4 ? 0.38 : 0.30),
            pan: -0.3 + (idx / arpNotes.length) * 0.6
          });
        });
      });

      MELODY.forEach(([name, beat, dur, vel], idx) => {
        list.push({
          beat,
          type: "melody",
          note: name,
          dur,
          vel,
          pan: 0.06 + Math.sin(idx * 0.7) * 0.12
        });
      });

      CELESTA.forEach(([name, beat], idx) => {
        list.push({
          beat,
          type: "celesta",
          note: name,
          pan: idx % 2 === 0 ? -0.4 : 0.4
        });
      });

      list.sort((a, b) => a.beat - b.beat);
      return list;
    }

    ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 2.8;
      comp.attack.value = 0.025;
      comp.release.value = 0.25;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      const masterShelf = this.ctx.createBiquadFilter();
      masterShelf.type = "highshelf";
      masterShelf.frequency.value = 4200;
      masterShelf.gain.value = -3.0;

      // Lush yet CPU-friendly stereo concert-hall impulse response (2.2s)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createHallImpulse(2.2, 2.5);

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = "lowpass";
      reverbFilter.frequency.value = 3000;

      const reverbGain = this.ctx.createGain();
      reverbGain.gain.value = 0.42;

      this.reverbNode.connect(reverbFilter);
      reverbFilter.connect(reverbGain);
      reverbGain.connect(masterShelf);

      masterShelf.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.dryBus = masterShelf;
      this.events = this.buildEventTimeline();
      return this.ctx;
    }

    createHallImpulse(durationSec, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * durationSec);
      const impulse = this.ctx.createBuffer(2, length, rate);

      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const env = Math.min(1, i / (rate * 0.015)) * Math.pow(1 - t, decay);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.56 + white * 0.44;
          data[i] = lp * env;
        }
      }
      return impulse;
    }

    connectStereo(node, panValue, dryLevel, wetLevel) {
      let target = node;
      if (this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = panValue;
        node.connect(panner);
        target = panner;
      }
      const d = this.ctx.createGain();
      d.gain.value = dryLevel;
      const w = this.ctx.createGain();
      w.gain.value = wetLevel;
      target.connect(d);
      target.connect(w);
      d.connect(this.dryBus);
      w.connect(this.reverbNode);
    }

    // Warm, silky 2-voice felt piano (light CPU, rich tone)
    playPiano(freq, startTime, duration, velocity = 0.75, pan = 0) {
      if (!this.ctx || !this.dryBus) return;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(3400, freq * (2.4 + velocity * 2.6)), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.5), startTime + duration + 0.75);
      filter.Q.value = 0.55;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      const env = this.ctx.createGain();

      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, startTime);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      osc2.detune.value = 1.2;
      g2.gain.setValueAtTime(0.26, startTime);
      g2.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(duration * 0.9, 1.35));

      const rel = duration + 0.95;
      const peak = velocity * 0.24;
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + 0.015);
      env.gain.exponentialRampToValueAtTime(peak * 0.44, startTime + 0.24);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + rel);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(env);

      this.connectStereo(env, pan, 0.85, 0.58);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + rel + 0.06);
      osc2.stop(startTime + rel + 0.06);
    }

    // Lush 2-voice detuned string ensemble pad per chord
    playStringPad(noteNames, startTime, duration) {
      if (!this.ctx || !this.dryBus) return;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(780, startTime);
      filter.frequency.linearRampToValueAtTime(1320, startTime + duration * 0.48);
      filter.frequency.linearRampToValueAtTime(800, startTime + duration + 0.85);
      filter.Q.value = 0.5;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.11, startTime + 0.7);
      env.gain.setValueAtTime(0.10, startTime + Math.max(0.85, duration - 0.5));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.95);

      noteNames.forEach((name, idx) => {
        const freq = NOTES[name];
        if (!freq) return;

        [-5.5, 5.5].forEach((cents) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, startTime);
          osc.detune.value = cents + (idx % 2 === 0 ? 1 : -1);
          g.gain.value = 0.28;

          osc.connect(g);
          g.connect(filter);
          osc.start(startTime);
          osc.stop(startTime + duration + 1.05);
        });
      });

      filter.connect(env);
      this.connectStereo(env, 0, 0.54, 0.82);
    }

    playBass(freq, startTime, duration) {
      if (!this.ctx || !this.dryBus) return;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = "lowpass";
      filter.frequency.value = 300;

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.24, startTime + 0.08);
      env.gain.exponentialRampToValueAtTime(0.12, startTime + duration * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.55);

      osc.connect(filter);
      filter.connect(env);
      this.connectStereo(env, 0, 0.92, 0.20);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.62);
    }

    playCelesta(freq, startTime, pan = 0) {
      if (!this.ctx || !this.dryBus) return;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.072, startTime + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.9);

      osc.connect(env);
      this.connectStereo(env, pan, 0.48, 0.88);

      osc.start(startTime);
      osc.stop(startTime + 2.0);
    }

    dispatchEvent(ev, when) {
      if (ev.type === "bass" && NOTES[ev.note]) {
        this.playBass(NOTES[ev.note], when, ev.dur * BEAT);
      } else if (ev.type === "pad") {
        this.playStringPad(ev.notes, when, ev.dur * BEAT);
      } else if ((ev.type === "arp" || ev.type === "melody") && NOTES[ev.note]) {
        this.playPiano(NOTES[ev.note], when, ev.dur * BEAT, ev.vel, ev.pan);
      } else if (ev.type === "celesta" && NOTES[ev.note]) {
        this.playCelesta(NOTES[ev.note], when, ev.pan);
      }
    }

    // Rock-solid lookahead tick: only schedules notes inside the next 1.6s window
    schedulerTick() {
      if (!this.isPlaying || !this.ctx) return;

      const now = this.ctx.currentTime;
      const horizon = now + LOOKAHEAD_SEC;

      // Guard against browser throttling after long tab sleep
      const currentEventTime = this.loopStartTime + this.events[this.nextEventIndex].beat * BEAT;
      if (currentEventTime < now - 0.5) {
        this.loopStartTime = now + 0.06;
        this.nextEventIndex = 0;
      }

      while (true) {
        const ev = this.events[this.nextEventIndex];
        const evTime = this.loopStartTime + ev.beat * BEAT;
        if (evTime > horizon) break;

        if (evTime >= now - 0.05) {
          this.dispatchEvent(ev, Math.max(evTime, now + 0.01));
        }

        this.nextEventIndex += 1;
        if (this.nextEventIndex >= this.events.length) {
          this.nextEventIndex = 0;
          this.loopStartTime += LOOP_BEATS * BEAT;
        }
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
      this.masterGain.gain.linearRampToValueAtTime(0.88, now + 0.55);

      this.loopStartTime = now + 0.08;
      this.nextEventIndex = 0;

      this.schedulerTick();
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = setInterval(() => this.schedulerTick(), TICK_MS);
    }

    stop() {
      this.isPlaying = false;
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
      if (!this.ctx || !this.masterGain) return;

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    }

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
