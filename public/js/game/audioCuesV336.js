/**
 * Atmospheric Procedural Audio & Tactile Cues (v336):
 *  - Stealth 2.0: ? Suspicion hydro-tick, ! Alert snap, +75 Stealth Evade chime
 *  - Duo Synergy: Synced Underwater Water Dance harmonic triad & Cross-Beam Focus lock
 *  - Strategic Stage Equalization & Live Whip-Hose Buddy Air-Share: valve latch, pressure hiss & Lifesaver chord
 *  - Diegetic Boss Veil Thrum: subtle low-frequency oceanic hum swelling within 16m of a sealed Boss Lair
 */

export const AUDIO_CUE_SPECS_V336 = Object.freeze({
  stealthSuspicion: { minIntervalMs: 420, baseHz: 250, spanHz: 170 },
  stealthAlert: { snapHz: 560, subHz: 108 },
  stealthEvade: { notes: [587.33, 880.0] },
  duoSync: { notes: [523.25, 659.25, 783.99, 1046.5] },
  duoFocus: { notes: [659.25, 987.77] },
  stageEqualize: { tickIntervalMs: 360 },
  bossVeilThrum: { baseHz: 58, fifthHz: 87, maxGain: 0.042 },
});

export function installAudioCuesV336(DiveAudioClass) {
  if (!DiveAudioClass?.prototype) return;
  const proto = DiveAudioClass.prototype;

  proto.playStealthSuspicionTick = function playStealthSuspicionTick(level = 0.5) {
    this.unlock?.();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (now - (this._lastStealthTickMs || 0) < AUDIO_CUE_SPECS_V336.stealthSuspicion.minIntervalMs) return false;
    this._lastStealthTickMs = now;
    const clamped = Math.max(0, Math.min(1, Number(level) || 0.5));
    const freq = AUDIO_CUE_SPECS_V336.stealthSuspicion.baseHz + clamped * AUDIO_CUE_SPECS_V336.stealthSuspicion.spanHz;
    this.playTone(freq, 0.075, 'triangle', 0.032 + clamped * 0.018, 0, { bus: 'sfx' });
    this.vibrate?.([8]);
    return true;
  };

  proto.playStealthAlertSnap = function playStealthAlertSnap() {
    this.unlock?.();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (now - (this._lastStealthAlertMs || 0) < 600) return false;
    this._lastStealthAlertMs = now;
    this.playTone(AUDIO_CUE_SPECS_V336.stealthAlert.snapHz, 0.11, 'sawtooth', 0.044, 0, { bus: 'sfx' });
    this.playTone(AUDIO_CUE_SPECS_V336.stealthAlert.subHz, 0.22, 'sine', 0.06, 0.02, { bus: 'sfx' });
    this.vibrate?.([26, 16, 22]);
    return true;
  };

  proto.playStealthEvadeChime = function playStealthEvadeChime() {
    this.unlock?.();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    AUDIO_CUE_SPECS_V336.stealthEvade.notes.forEach((f, idx) => {
      this.playTone(f, 0.22, 'sine', 0.038, idx * 0.07, { bus: 'sfx' });
    });
    this.vibrate?.([10, 12, 14]);
    return true;
  };

  proto.playDuoSynergyChord = function playDuoSynergyChord(kind = 'sync') {
    this.unlock?.();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (kind === 'focus') {
      if (now - (this._lastFocusChordMs || 0) < 900) return false;
      this._lastFocusChordMs = now;
      AUDIO_CUE_SPECS_V336.duoFocus.notes.forEach((f, idx) => {
        this.playTone(f, 0.22, 'triangle', 0.036, idx * 0.055, { bus: 'sfx' });
      });
      this.vibrate?.([12, 10, 16]);
      return true;
    }
    if (now - (this._lastSyncChordMs || 0) < 1200) return false;
    this._lastSyncChordMs = now;
    AUDIO_CUE_SPECS_V336.duoSync.notes.forEach((f, idx) => {
      this.playTone(f, 0.34, idx % 2 === 0 ? 'sine' : 'triangle', 0.042, idx * 0.062, { bus: 'sfx' });
    });
    this.vibrate?.([12, 14, 18, 14, 24]);
    return true;
  };

  proto.playStageEqualizeCue = function playStageEqualizeCue(phase = 'start', { overpressured = false } = {}) {
    this.unlock?.();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (phase === 'tick') {
      if (now - (this._lastStageTickMs || 0) < AUDIO_CUE_SPECS_V336.stageEqualize.tickIntervalMs) return false;
      this._lastStageTickMs = now;
      this.playTone(340, 0.07, 'sine', 0.018, 0, { bus: 'sfx' });
      this.playTone(510, 0.06, 'triangle', 0.014, 0.025, { bus: 'sfx' });
      return true;
    }
    if (phase === 'complete') {
      const notes = overpressured ? [587.33, 880.0, 1174.66] : [523.25, 783.99];
      notes.forEach((f, idx) => {
        this.playTone(f, 0.26, 'sine', 0.04, idx * 0.065, { bus: 'sfx' });
      });
      this.vibrate?.(overpressured ? [16, 14, 26] : [14, 16]);
      return true;
    }
    // 'start': brass coupler latch click
    this.playTone(420, 0.06, 'triangle', 0.036, 0, { bus: 'sfx' });
    this.playTone(720, 0.09, 'sine', 0.028, 0.035, { bus: 'sfx' });
    this.vibrate?.([14]);
    return true;
  };

  proto.playLifesaverAirShare = function playLifesaverAirShare(isLifesaver = false) {
    this.unlock?.();
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const notes = isLifesaver ? [440.0, 554.37, 659.25, 880.0] : [392.0, 523.25];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.28, 'sine', 0.044, idx * 0.065, { bus: 'sfx' });
    });
    this.vibrate?.(isLifesaver ? [18, 16, 22, 16, 34] : [16, 14]);
    return true;
  };

  /**
   * Subtle deep-oceanic harmonic thrum swelling gently as diver swims within 16m of a sealed Boss Veil.
   */
  proto.stepBossVeilThrum = function stepBossVeilThrum(dt, intensity = 0) {
    const cleanInt = Math.max(0, Math.min(1, Number(intensity) || 0));
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      if (this._veilGainNode && this.ctx) {
        try {
          this._veilGainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
        } catch {}
      }
      return 0;
    }
    const targetGain = cleanInt > 0.04 ? Math.pow(cleanInt, 1.35) * AUDIO_CUE_SPECS_V336.bossVeilThrum.maxGain : 0;
    if (targetGain <= 0.0005 && !this._veilGainNode) return 0;
    try {
      if (!this._veilGainNode) {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.value = AUDIO_CUE_SPECS_V336.bossVeilThrum.baseHz;
        osc2.type = 'triangle';
        osc2.frequency.value = AUDIO_CUE_SPECS_V336.bossVeilThrum.fifthHz;
        filt.type = 'lowpass';
        filt.frequency.value = 185;
        gain.gain.value = 0;
        osc1.connect(filt);
        osc2.connect(filt);
        filt.connect(gain);
        gain.connect(this.ambientBus || this.masterGain || this.ctx.destination);
        osc1.start();
        osc2.start();
        this._veilOsc1 = osc1;
        this._veilOsc2 = osc2;
        this._veilGainNode = gain;
      }
      const pulse = 0.85 + 0.15 * Math.sin(this.ctx.currentTime * 2.2);
      this._veilGainNode.gain.setTargetAtTime(targetGain * pulse, this.ctx.currentTime, 0.18);
    } catch {}
    return targetGain;
  };
}
