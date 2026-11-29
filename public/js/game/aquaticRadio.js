/**
 * Chill MIDI-based Procedural Aquatic Radio.
 * Converts MIDI note tracks into warm underwater pads, sub-bass, and marimba/kalimba plucks
 * scheduled with zero allocations using the shared Web Audio API context.
 */

export const RADIO_TRACKS = [
  {
    id: 'off',
    name: 'Off',
    bpm: 0,
    stepsPerBeat: 2,
    padChords: [],
    melodyNotes: [],
    bassNotes: [],
  },
  {
    id: 'cenote-drift',
    name: 'Cenote Drift',
    bpm: 72,
    stepsPerBeat: 2, // 8th-note steps (16-step bar cycle)
    padChords: [
      [53, 60, 64, 67, 72], // Fmaj9
      [50, 57, 60, 64, 69], // Dm9
      [48, 55, 59, 62, 67], // Cmaj9
      [46, 53, 57, 60, 65], // Bbmaj9
    ],
    bassNotes: [41, null, 41, null, 38, null, 38, null, 36, null, 36, null, 34, null, 36, null],
    melodyNotes: [69, null, 72, 76, null, 74, 72, null, 67, null, 72, 74, null, 79, 76, null],
  },
  {
    id: 'halocline-haze',
    name: 'Halocline Haze',
    bpm: 66,
    stepsPerBeat: 2,
    padChords: [
      [48, 55, 59, 66, 71], // Cmaj7#11 (Lydian)
      [50, 57, 62, 66, 69], // D6/9
      [45, 52, 59, 64, 67], // Am9
      [43, 50, 57, 62, 66], // Gmaj9
    ],
    bassNotes: [36, null, null, 36, 38, null, null, 38, 33, null, null, 33, 31, null, null, 35],
    melodyNotes: [71, null, 74, null, 78, 76, null, 74, 71, null, 67, 71, null, 74, 78, null],
  },
  {
    id: 'abyssal-pulse',
    name: 'Abyssal Pulse',
    bpm: 78,
    stepsPerBeat: 2,
    padChords: [
      [50, 57, 60, 65, 69], // Dm7
      [48, 55, 60, 62, 67], // Csus2
      [46, 53, 58, 62, 65], // Bbmaj7
      [45, 52, 57, 60, 64], // Am7
    ],
    bassNotes: [38, null, 38, 45, 36, null, 36, 43, 34, null, 34, 41, 33, null, 33, 40],
    melodyNotes: [62, 65, 69, null, 72, null, 69, 67, 65, null, 62, 65, 69, null, 67, null],
  },
  {
    id: 'kelp-glow',
    name: 'Kelp Glow',
    bpm: 82,
    stepsPerBeat: 2,
    padChords: [
      [55, 62, 66, 69, 71], // Gmaj9
      [52, 59, 62, 66, 71], // Em9
      [48, 55, 59, 64, 67], // Cmaj7
      [50, 57, 62, 66, 69], // D6/9
    ],
    bassNotes: [43, null, 43, null, 40, null, 40, null, 36, null, 36, null, 38, null, 38, 42],
    melodyNotes: [74, null, 71, 74, 78, null, 74, 71, 67, null, 71, 74, 76, null, 74, null],
  },
];

// v319 Party Boombox Vibe tracks (separate from core 5-slot underwater RADIO_TRACKS cycle!)
export const BOOMBOX_RADIO_TRACKS = [
  {
    id: 'tropical-house',
    name: 'Tropical House',
    bpm: 116,
    stepsPerBeat: 2,
    padChords: [
      [53, 60, 65, 69, 72], // Fmaj7
      [55, 62, 67, 71, 74], // G6
      [57, 64, 67, 72, 76], // Am7
      [52, 59, 64, 67, 71], // Em7
    ],
    bassNotes: [41, null, 41, 45, 43, null, 43, 47, 45, null, 45, 48, 40, null, 43, null],
    melodyNotes: [76, null, 72, 74, 76, null, 79, null, 81, null, 79, 76, 74, null, 72, null],
  },
  {
    id: 'sunset-synth',
    name: 'Sunset Synth',
    bpm: 104,
    stepsPerBeat: 2,
    padChords: [
      [48, 55, 60, 64, 71], // Cmaj7
      [45, 52, 57, 64, 67], // Am7
      [41, 48, 53, 60, 64], // Fmaj7
      [43, 50, 55, 59, 62], // G
    ],
    bassNotes: [36, 36, null, 36, 33, 33, null, 33, 29, 29, null, 29, 31, 31, null, 35],
    melodyNotes: [72, null, 76, null, 79, 76, 74, null, 72, null, 69, 72, 74, null, 76, null],
  },
  {
    id: 'chill-lofi',
    name: 'Chill Lo-Fi',
    bpm: 84,
    stepsPerBeat: 2,
    padChords: [
      [50, 57, 60, 64, 69], // Dm9
      [43, 50, 53, 59, 64], // G13
      [48, 55, 59, 62, 67], // Cmaj9
      [45, 52, 55, 59, 64], // Am9
    ],
    bassNotes: [38, null, null, 38, 31, null, null, 31, 36, null, null, 36, 33, null, 36, null],
    melodyNotes: [69, null, 72, null, 71, 67, null, 64, 67, null, 71, 74, null, 72, null, null],
  },
  {
    id: 'reef-techno',
    name: 'Reef Techno',
    bpm: 128,
    stepsPerBeat: 2,
    padChords: [
      [45, 52, 57, 60, 64], // Am
      [45, 52, 57, 60, 67], // Am7
      [41, 48, 53, 57, 60], // F
      [43, 50, 55, 59, 62], // G
    ],
    bassNotes: [33, 45, 33, 45, 33, 45, 36, 45, 29, 41, 29, 41, 31, 43, 31, 43],
    melodyNotes: [69, 72, null, 76, 72, null, 79, 76, 65, 69, null, 72, 74, null, 76, 79],
  },
];

export function midiToFreq(midiNote) {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

export class AquaticRadio {
  constructor(getAudioCtx, { isMutedFn = () => false } = {}) {
    this.getAudioCtx = getAudioCtx;
    this.isMutedFn = isMutedFn;
    this.trackIndex = 0; // 0 = Off
    this._customTrack = null;
    this.volume = 0.65; // 0..1 mixer fader (v133)
    this._timer = null;
    this._step = 0;
    this._nextStepTime = 0;
    this._busGain = null;
    this._lowpass = null;
    this._boundCtx = null;
  }

  getCurrentTrack() {
    return this._customTrack || RADIO_TRACKS[this.trackIndex] || RADIO_TRACKS[0];
  }

  getButtonLabel() {
    const tr = this.getCurrentTrack();
    return tr.id === 'off' ? '📻 Off' : `📻 ${tr.name}`;
  }

  setTrackIndex(idx) {
    this._customTrack = null;
    const clean = ((Math.round(Number(idx) || 0) % RADIO_TRACKS.length) + RADIO_TRACKS.length) % RADIO_TRACKS.length;
    this.trackIndex = clean;
    if (clean === 0) {
      this.stop();
    } else {
      this.start();
    }
    return this.getCurrentTrack();
  }

  cycleTrack() {
    return this.setTrackIndex(this.trackIndex + 1);
  }

  playTrackById(trackId) {
    const idx = RADIO_TRACKS.findIndex((t) => t.id === trackId);
    if (idx >= 0) return this.setTrackIndex(idx);
    const bb = BOOMBOX_RADIO_TRACKS.find((t) => t.id === trackId);
    if (!bb) return null;
    this._customTrack = bb;
    this.start();
    return bb;
  }

  _ensureBus(ctx) {
    if (!ctx) return null;
    if (this._boundCtx === ctx && this._busGain && this._lowpass) {
      return this._busGain;
    }
    this._boundCtx = ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1180, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const bus = ctx.createGain();
    const targetGain = this.isMutedFn() ? 0.0001 : Math.max(0.0001, 0.24 * this.volume);
    bus.gain.setValueAtTime(targetGain, ctx.currentTime);
    bus.connect(filter);
    filter.connect(ctx.destination);
    this._lowpass = filter;
    this._busGain = bus;
    return bus;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(Number(vol)) ? Number(vol) : 0.65));
    this.syncMuted(this.isMutedFn());
    return this.volume;
  }

  syncMuted(muted) {
    const ctx = this.getAudioCtx?.();
    if (!ctx || !this._busGain) return;
    const targetGain = muted ? 0.0001 : Math.max(0.0001, 0.24 * this.volume);
    this._busGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.06);
  }

  start() {
    const tr = this.getCurrentTrack();
    if (!tr || tr.id === 'off') {
      this.stop();
      return;
    }
    const ctx = this.getAudioCtx?.();
    if (!ctx) return;
    this._ensureBus(ctx);
    if (this._busGain && !this.isMutedFn()) {
      const targetGain = Math.max(0.0001, 0.24 * this.volume);
      this._busGain.gain.cancelScheduledValues?.(ctx.currentTime);
      this._busGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
    }
    this._step = 0;
    this._nextStepTime = Math.max(ctx.currentTime + 0.04, this._nextStepTime);
    if (!this._timer) {
      this._timer = setInterval(() => this._schedulerTick(), 110);
    }
    this._schedulerTick();
  }

  stop() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    const ctx = this.getAudioCtx?.();
    if (this._busGain && ctx) {
      this._busGain.gain.cancelScheduledValues?.(ctx.currentTime);
      this._busGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
    }
  }

  setDepthMuffle(depthM = 0, narcosisLevel = 0) {
    const ctx = this.getAudioCtx?.();
    if (!this._lowpass || !ctx || ctx.state !== 'running') return;
    const depthRatio = Math.max(0, Math.min(1, depthM / 120));
    const narcRatio = Math.max(0, Math.min(1, narcosisLevel || 0));
    const targetHz = Math.max(460, 1450 - depthRatio * 550 - narcRatio * 480);
    if (this._lastMuffleHz !== undefined && Math.abs(targetHz - this._lastMuffleHz) < 15) return;
    this._lastMuffleHz = targetHz;
    try {
      this._lowpass.frequency.setTargetAtTime(targetHz, ctx.currentTime, 0.25);
    } catch {}
  }

  _playVoice(ctx, bus, freq, when, duration, type, peakGain) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peakGain, when + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(g);
    g.connect(bus);
    osc.onended = () => {
      try { osc.disconnect(); } catch {}
      try { g.disconnect(); } catch {}
    };
    osc.start(when);
    osc.stop(when + duration + 0.03);
  }

  _schedulerTick() {
    const tr = this.getCurrentTrack();
    if (!tr || tr.id === 'off' || this.isMutedFn()) return;
    const ctx = this.getAudioCtx?.();
    if (!ctx || ctx.state !== 'running') return;
    const bus = this._ensureBus(ctx);
    if (!bus) return;

    const stepDur = 60 / (tr.bpm * (tr.stepsPerBeat || 2));
    if (this._nextStepTime < ctx.currentTime - 0.5) {
      this._nextStepTime = ctx.currentTime + 0.04;
    }

    while (this._nextStepTime < ctx.currentTime + 0.28) {
      const s = this._step % 16;
      const chordIdx = Math.floor(s / 4) % tr.padChords.length;

      // Soft warm underwater pad chord every 4 steps
      if (s % 4 === 0 && tr.padChords[chordIdx]) {
        const chord = tr.padChords[chordIdx];
        const padDur = stepDur * 3.85;
        for (let i = 0; i < chord.length; i++) {
          this._playVoice(ctx, bus, midiToFreq(chord[i]), this._nextStepTime, padDur, 'sine', 0.065);
        }
      }

      // Deep sub-bass anchor
      const bassMidi = tr.bassNotes[s];
      if (bassMidi != null) {
        this._playVoice(ctx, bus, midiToFreq(bassMidi), this._nextStepTime, stepDur * 1.85, 'triangle', 0.14);
      }

      // Gentle pentatonic marimba/kalimba droplet melody
      const melMidi = tr.melodyNotes[s];
      if (melMidi != null) {
        this._playVoice(ctx, bus, midiToFreq(melMidi), this._nextStepTime, stepDur * 1.45, 'sine', 0.11);
      }

      this._step += 1;
      this._nextStepTime += stepDur;
    }
  }
}
