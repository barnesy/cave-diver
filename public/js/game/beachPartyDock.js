/**
 * Interactive Beach Party Dock, Boombox Vibes & Live Reactive Diver Expressions (v319)
 *
 * Pure ES module (zero DOM deps, zero hot-path allocations) powering:
 *  - 4 Party Boombox Vibes (Tropical House · Sunset Synth · Chill Lo-Fi · Reef Techno)
 *    with beat-synced BPM pulse & neon color profiles for speakers + overhead string lights.
 *  - Live 2D Beach Ball Volley physics arcing between your avatar & dock buddies (interactive bump/spike!).
 *  - Squad High-Five synchronized dock celebration burst.
 *  - Live Reactive Diver Expression resolver (drives both underwater clear-mask faces & topside moods!).
 */

import { AVATAR_EXPRESSIONS } from './playerAvatar.js';

export const BOOMBOX_STORAGE_KEY = 'cave-diver-boombox-vibe-v1';

export const BOOMBOX_VIBES = Object.freeze([
  Object.freeze({
    id: 'tropical',
    icon: '🌴',
    label: 'Tropical House',
    shortLabel: 'Tropical',
    bpm: 116,
    radioTrackId: 'tropical-house',
    ledColor: '#38bdf8',
    ledRgba: '56, 189, 248',
    noteColor: '#fde047',
    bulbPalette: Object.freeze(['#fb7185', '#facc15', '#38bdf8', '#4ade80', '#fb923c', '#e879f9']),
  }),
  Object.freeze({
    id: 'sunset',
    icon: '🌅',
    label: 'Sunset Synth',
    shortLabel: 'Synth',
    bpm: 104,
    radioTrackId: 'sunset-synth',
    ledColor: '#fb7185',
    ledRgba: '251, 113, 133',
    noteColor: '#fdba74',
    bulbPalette: Object.freeze(['#fb7185', '#fb923c', '#facc15', '#f472b6', '#c084fc', '#fde047']),
  }),
  Object.freeze({
    id: 'lofi',
    icon: '🎧',
    label: 'Chill Lo-Fi',
    shortLabel: 'Lo-Fi',
    bpm: 84,
    radioTrackId: 'chill-lofi',
    ledColor: '#a78bfa',
    ledRgba: '167, 139, 250',
    noteColor: '#6ee7b7',
    bulbPalette: Object.freeze(['#a78bfa', '#6ee7b7', '#7dd3fc', '#fde68a', '#f9a8d4', '#93c5fd']),
  }),
  Object.freeze({
    id: 'techno',
    icon: '⚡',
    label: 'Reef Techno',
    shortLabel: 'Techno',
    bpm: 128,
    radioTrackId: 'reef-techno',
    ledColor: '#e879f9',
    ledRgba: '232, 121, 249',
    noteColor: '#22d3ee',
    bulbPalette: Object.freeze(['#22d3ee', '#e879f9', '#facc15', '#38bdf8', '#f43f5e', '#a3e635']),
  }),
]);

const VIBE_BY_ID = new Map(BOOMBOX_VIBES.map((v) => [v.id, v]));
const VALID_EXPRESSION_IDS = new Set(AVATAR_EXPRESSIONS.map((e) => e.id));

let _cachedVibeId = null;

function _nowSec() {
  return (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
}

export function getBoomboxVibeId() {
  if (_cachedVibeId) return _cachedVibeId;
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(BOOMBOX_STORAGE_KEY);
      if (saved && VIBE_BY_ID.has(saved)) {
        _cachedVibeId = saved;
        return saved;
      }
    }
  } catch (_) {}
  _cachedVibeId = 'tropical';
  return 'tropical';
}

export function getBoomboxVibe(id = getBoomboxVibeId()) {
  return VIBE_BY_ID.get(id) || BOOMBOX_VIBES[0];
}

export function setBoomboxVibe(id) {
  const vibe = VIBE_BY_ID.get(id) || BOOMBOX_VIBES[0];
  _cachedVibeId = vibe.id;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(BOOMBOX_STORAGE_KEY, vibe.id);
    }
  } catch (_) {}
  return vibe;
}

export function cycleBoomboxVibe() {
  const cur = getBoomboxVibeId();
  const idx = BOOMBOX_VIBES.findIndex((v) => v.id === cur);
  const next = BOOMBOX_VIBES[(idx + 1) % BOOMBOX_VIBES.length];
  return setBoomboxVibe(next.id);
}

// Reusable zero-allocation beat readout
const _beatOut = { beat: 0, barBeat: 0, bpm: 116, vibe: BOOMBOX_VIBES[0] };

export function getBoomboxBeat(timeSec = _nowSec(), vibeId = null) {
  const vibe = vibeId ? getBoomboxVibe(vibeId) : getBoomboxVibe();
  const bps = vibe.bpm / 60;
  const phase = timeSec * bps * Math.PI * 2;
  _beatOut.beat = Math.pow(0.5 + 0.5 * Math.sin(phase), 4);
  _beatOut.barBeat = Math.floor(timeSec * bps);
  _beatOut.bpm = vibe.bpm;
  _beatOut.vibe = vibe;
  return _beatOut;
}

// ── Live Beach Ball Volley Physics (Normalized dock coordinates: x in [-1..1], y >= 0 above ground) ──
const _volley = {
  active: false,
  x: 0.15,
  y: 1.25,
  vx: -0.92,
  vy: 2.35,
  spin: 0,
  spinVel: -4.2,
  squash: 0,
  count: 0,
  lastStepSec: -1,
  sparkX: 0,
  sparkY: 0,
  sparkAlpha: 0,
};

export function isBeachBallVolleyActive() {
  return _volley.active;
}

export function getBeachBallVolleyState() {
  return _volley;
}

export function startBeachBallVolley(nowSec = _nowSec()) {
  _volley.active = true;
  _volley.x = 0.05;
  _volley.y = 1.45;
  _volley.vx = _volley.vx >= 0 ? -0.95 : 0.95;
  _volley.vy = 2.65;
  _volley.spinVel = -_volley.vx * 4.4;
  _volley.squash = 0.28;
  _volley.count = Math.max(1, _volley.count + 1);
  _volley.sparkX = _volley.x;
  _volley.sparkY = _volley.y;
  _volley.sparkAlpha = 1.0;
  _volley.lastStepSec = nowSec;
  return _volley;
}

export function stopBeachBallVolley() {
  _volley.active = false;
  _volley.count = 0;
  _volley.sparkAlpha = 0;
  return _volley;
}

export function spikeBeachBall(dirHint = 0, nowSec = _nowSec()) {
  if (!_volley.active) {
    return startBeachBallVolley(nowSec);
  }
  const dir = dirHint !== 0 ? Math.sign(dirHint) : (_volley.x >= 0 ? -1 : 1);
  _volley.vx = dir * (0.92 + ((_volley.count % 3) * 0.14));
  _volley.vy = 2.85 + ((_volley.count % 2) * 0.35);
  _volley.spinVel = -dir * 6.5;
  _volley.squash = 0.34;
  _volley.count += 1;
  _volley.sparkX = _volley.x;
  _volley.sparkY = _volley.y;
  _volley.sparkAlpha = 1.0;
  _volley.lastStepSec = nowSec;
  return _volley;
}

export function stepBeachBallVolley(nowSec = _nowSec()) {
  if (!_volley.active) return _volley;
  const prev = _volley.lastStepSec;
  _volley.lastStepSec = nowSec;
  if (prev < 0) return _volley;
  const dt = Math.min(0.06, Math.max(0, nowSec - prev));
  if (dt <= 0) return _volley;

  const gravity = 5.4;
  _volley.vy -= gravity * dt;
  _volley.x += _volley.vx * dt;
  _volley.y += _volley.vy * dt;
  _volley.spin += _volley.spinVel * dt;
  _volley.squash = Math.max(0, _volley.squash - dt * 2.6);
  _volley.sparkAlpha = Math.max(0, _volley.sparkAlpha - dt * 2.1);

  // Friendly volley bounce off either player's/buddy's raised hand height (~1.15m) or dock floor (0.22m)
  if (_volley.y <= 1.12 && _volley.vy < 0 && Math.abs(_volley.x) > 0.42) {
    const returnDir = _volley.x > 0 ? -1 : 1;
    _volley.y = 1.12;
    _volley.vx = returnDir * (0.86 + ((_volley.count % 3) * 0.12));
    _volley.vy = 2.55 + ((_volley.count % 2) * 0.25);
    _volley.spinVel = -returnDir * 5.2;
    _volley.squash = 0.30;
    _volley.count += 1;
    _volley.sparkX = _volley.x;
    _volley.sparkY = _volley.y;
    _volley.sparkAlpha = 1.0;
  } else if (_volley.y <= 0.22 && _volley.vy < 0) {
    _volley.y = 0.22;
    _volley.vy = 2.45;
    _volley.squash = 0.32;
    _volley.sparkX = _volley.x;
    _volley.sparkY = 0.22;
    _volley.sparkAlpha = 0.9;
  }

  // Keep ball comfortably within the dock volley corridor [-1.05, 1.05]
  if (_volley.x < -1.05) {
    _volley.x = -1.05;
    _volley.vx = Math.abs(_volley.vx);
    _volley.spinVel = -Math.abs(_volley.spinVel);
  } else if (_volley.x > 1.05) {
    _volley.x = 1.05;
    _volley.vx = -Math.abs(_volley.vx);
    _volley.spinVel = Math.abs(_volley.spinVel);
  }
  return _volley;
}

// ── Squad High-Five / Wave Celebration (2.6s synchronized burst) ──
const _highFive = {
  triggeredAt: -99,
  duration: 2.6,
  seq: 0,
};
const _INACTIVE_HIGH_FIVE = Object.freeze({ active: false, elapsed: 0, duration: 2.6, progress: 0, seq: 0 });
const _activeHighFiveOut = { active: true, elapsed: 0, duration: 2.6, progress: 0, seq: 0 };

export function triggerSquadHighFive(nowSec = _nowSec()) {
  _highFive.triggeredAt = nowSec;
  _highFive.seq += 1;
  return _highFive.seq;
}

export function getSquadHighFiveState(nowSec = _nowSec()) {
  if (_highFive.triggeredAt < 0) return _INACTIVE_HIGH_FIVE;
  const elapsed = nowSec - _highFive.triggeredAt;
  if (elapsed < 0 || elapsed >= _highFive.duration) return _INACTIVE_HIGH_FIVE;
  _activeHighFiveOut.elapsed = elapsed;
  _activeHighFiveOut.progress = elapsed / _highFive.duration;
  _activeHighFiveOut.seq = _highFive.seq;
  return _activeHighFiveOut;
}

// ── Live Reactive Diver Expression Resolver (Underwater Clear-Mask & Topside Moods!) ──
export function triggerDiverMoodOverride(diver, expressionId, durationSec = 5.5, nowMs = Date.now()) {
  if (!diver || !VALID_EXPRESSION_IDS.has(expressionId)) return null;
  diver.moodOverride = expressionId;
  diver.moodOverrideExpiresAt = nowMs + Math.round(Math.max(1, durationSec) * 1000);
  return expressionId;
}

/**
 * Resolve the live facial expression shown inside the clear dive mask & on topside avatars.
 * Zero allocations — checks manual quick-mood override, active signals/emotes, emergency drills,
 * gas/deco/PPO2 warnings, and celebration euphoria before returning the diver's Studio default.
 */
export function resolveLiveDiverExpression(baseExpression = 'smile', ctx = null, nowMs = Date.now()) {
  const fallback = VALID_EXPRESSION_IDS.has(baseExpression) ? baseExpression : 'smile';
  if (!ctx) return fallback;

  // 1. Explicit Quick-Mood pick from Signal/Emote Wheel or peer relay
  if (ctx.moodOverride && VALID_EXPRESSION_IDS.has(ctx.moodOverride)) {
    if (!Number.isFinite(ctx.moodOverrideExpiresAt) || nowMs < ctx.moodOverrideExpiresAt) {
      return ctx.moodOverride;
    }
  }

  // 2. Active underwater Emote or Hand Signal
  if (ctx.signalId && (!Number.isFinite(ctx.signalExpiresAt) || nowMs < ctx.signalExpiresAt)) {
    if (ctx.signalId === 'shaka') return 'wink';
    if (ctx.signalId === 'peace') return 'bliss';
    if (ctx.signalId === 'spin') return 'hyped';
    if (ctx.signalId === 'share-air' || ctx.signalId === 'low-gas') return 'worried';
    if (ctx.signalId === 'attention') return 'surprised';
    if (ctx.signalId === 'ok') return 'smile';
  }

  // 3. Active Emergency Failure Drill (mask flood / valve bleed / entanglement)
  if (ctx.activeDrillKind) {
    return ctx.activeDrillKind === 'mask-flood' ? 'worried' : 'angry';
  }

  // 4. Critical physiological warnings (low gas < 25%, deco ceiling violation, PPO2 danger, low health)
  if (ctx.lowGas || ctx.decoWarning || ctx.ppo2Warning || ctx.lowHealth) {
    return ctx.lowHealth ? 'sad' : 'worried';
  }

  // 5. Recent discovery / treasure / surfacing euphoria
  if (ctx.celebrating) {
    return 'hyped';
  }
  if (ctx.surprisedEvent) {
    return 'surprised';
  }

  return fallback;
}
