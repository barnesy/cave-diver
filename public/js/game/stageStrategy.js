/**
 * Strategic Tank Refill & Pressurized Reserve System (v330).
 *
 * Replaces mindless one-click instant refills with real cave-diving gas strategy:
 * - Finite pressurized reservoirs: each cave cylinder holds a persistent bar pool (e.g. 95-155b).
 *   Taking only what you need leaves the remaining pressure clipped for your exit or co-op buddy.
 * - Live equalization: coupling with [E] transfers pressure smoothly (~42 bar/sec, 1.6x with buddy
 *   nearby). Swimming away or pressing [E] uncouples cleanly at any point with zero wasted gas.
 * - Strategic station archetypes:
 *     * 'bailout'       (Main-Line Bailout): reliable mid-route reserve — best saved for the exit.
 *     * 'deep-manifold' (Off-Path Deep Reserve): tucked in side/deep alcoves; costs air to reach
 *                       but offers a large pool, O2 Purge (deco/HR relief), and +15b Overpressure.
 * - Controlled Equalize payoff: completing an uninterrupted draw (>= 22b or full seal) locks
 *   Steady Lungs (-22% air burn for 18s).
 */

import { receiveGasIntoState } from '../physics/diveModel.js';
import { recordMechanicalEvent } from './mechanicalFx.js';

function spawnExhaustBubble(bubbles, x, y, vx, vy, { primary = true, depthM = 10 } = {}) {
  if (!Array.isArray(bubbles)) return;
  if (bubbles.length >= 260) bubbles.shift();
  const baseR = primary ? 0.068 + Math.random() * 0.05 : 0.028 + Math.random() * 0.028;
  const maxLife = primary ? 4.0 + Math.random() * 1.6 : 2.8 + Math.random() * 1.4;
  bubbles.push({
    x, y, vx, vy,
    targetVy: primary ? -(1.45 + Math.random() * 0.45) : -(0.7 + Math.random() * 0.5),
    baseR, r: baseR, maxR: Math.min(0.24, baseR * 1.9),
    spawnDepth: Math.max(0.5, depthM),
    wobbleFreq: 4.2 + Math.random() * 3.0, wobbleAmp: 0.25 + Math.random() * 0.25, wobblePhase: Math.random() * Math.PI * 2,
    age: 0, maxLife, life: maxLife, trapped: false, primary,
  });
}

export const STAGE_INTERACT_RADIUS_M = 3.65;
export const STAGE_EQUALIZE_MAX_RADIUS_M = 3.95;
export const STAGE_BASE_EQUALIZE_BAR_PER_SEC = 42;
export const STAGE_COOP_EQUALIZE_MULT = 1.6;
export const STAGE_OVERPRESSURE_BONUS_BAR = 15;
export const STAGE_STEADY_LUNGS_DURATION_SEC = 18;
export const STAGE_STEADY_LUNGS_BURN_MULT = 0.78;
export const STAGE_STEADY_LUNGS_MIN_DRAW_BAR = 22;
export const STAGE_SAVE_FOR_EXIT_PCT = 0.85;

/**
 * Determine the max capacity (bar) of a cave stage cylinder.
 */
export function getStageCapacityBar(cache) {
  if (!cache) return 0;
  if (Number.isFinite(cache.capacityBar) && cache.capacityBar > 0) return cache.capacityBar;
  const base = Number(cache.barBonus) || 65;
  return cache.stationType === 'deep-manifold' ? Math.max(130, Math.round(base * 1.9)) : Math.max(95, Math.round(base * 1.5));
}

/**
 * Initialize per-session pressurized bar pools for all level stage caches.
 */
export function initStageReserves(level) {
  const reserves = {};
  if (Array.isArray(level?.stageCaches)) {
    for (let i = 0; i < level.stageCaches.length; i++) {
      const c = level.stageCaches[i];
      if (!c || !c.id) continue;
      reserves[c.id] = getStageCapacityBar(c);
    }
  }
  return reserves;
}

/**
 * Get remaining pressurized bar inside a specific stage cylinder.
 */
export function getStageRemainingBar(session, cache) {
  if (!cache || !cache.id) return 0;
  if (session?.claimedStageIds?.has(cache.id)) return 0;
  const map = session?.stageReserveBar;
  if (map && Number.isFinite(map[cache.id])) {
    return Math.max(0, Math.round(map[cache.id] * 10) / 10);
  }
  return getStageCapacityBar(cache);
}

/**
 * Resolve which tank key in diveState should receive gas from a cave stage.
 * Under v327 Unified Air (`autoRegulateGas`), all cave stages feed the active unified Air tank.
 */
export function resolveStageTargetGasId(session, cache) {
  const diveState = session?.diveState;
  if (!diveState?.tanks) return 'EAN32';
  if (session.autoRegulateGas) {
    return diveState.activeGasId || 'EAN32';
  }
  if (cache?.gasId && diveState.tanks[cache.gasId]) return cache.gasId;
  return diveState.activeGasId || 'EAN32';
}

/**
 * Compute target ceiling bar on the diver's rig for a given station archetype.
 */
export function getRigTargetMaxBar(session, cache, gasId) {
  const mix = session?.diveState?.mixes?.[gasId];
  const baseMax = mix?.startBar || 200;
  const overBonus =
    (session?.rankProfile?.perks?.overpressureBonusBar || STAGE_OVERPRESSURE_BONUS_BAR) +
    (session?.playstyleBuild?.perks?.overpressureBonusBar || 0);
  return cache?.stationType === 'deep-manifold' ? baseMax + overBonus : baseMax;
}

/**
 * Sync unified Air pressure across internal tanks when autoRegulateGas is active
 * so switching depths immediately after a refill never overwrites newly added air.
 */
export function mirrorUnifiedAirTanks(session, sourceGasId) {
  if (!session?.autoRegulateGas || !session?.diveState?.tanks) return;
  const { tanks, mixes } = session.diveState;
  const srcTank = tanks[sourceGasId];
  const srcMix = mixes?.[sourceGasId];
  if (!srcTank || !srcMix) return;
  const srcStart = srcMix.startBar || 200;
  const frac = Math.max(0, srcTank.bar / Math.max(1, srcStart));
  for (const id of Object.keys(tanks)) {
    if (id === sourceGasId) continue;
    const t = tanks[id];
    const m = mixes?.[id];
    if (!t || !m) continue;
    const st = m.startBar || 200;
    t.bar = Math.round(frac * st * 10) / 10;
    if (Number.isFinite(t.maxLiters) && t.maxLiters > 0) {
      t.litersRemaining = (t.bar / st) * t.maxLiters;
    }
  }
}

/**
 * Find the closest non-depleted cave stage cylinder within range of the diver.
 */
export function findNearbyStageCache(session, maxDistM = STAGE_INTERACT_RADIUS_M) {
  const caches = session?.level?.stageCaches;
  const diver = session?.diver;
  if (!Array.isArray(caches) || !diver) return null;
  let best = null;
  let bestDist = maxDistM;
  for (let i = 0; i < caches.length; i++) {
    const c = caches[i];
    if (!c) continue;
    const rem = getStageRemainingBar(session, c);
    if (rem <= 0.5) continue;
    const d = Math.hypot(diver.x - c.x, diver.y - c.y);
    if (d <= bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

function _applyControlledEqualizeReward(session, eq, cache, callbacks = {}) {
  const { diveState } = session;
  if (!eq || !diveState) return;
  const drew = eq.drawnBar || 0;
  const reachedSeal = eq.completedSeal;
  if (drew < STAGE_STEADY_LUNGS_MIN_DRAW_BAR && !reachedSeal) return;

  session.steadyLungsTimer = Math.max(session.steadyLungsTimer || 0, STAGE_STEADY_LUNGS_DURATION_SEC);
  if (session.runStats) session.runStats.stageSeals = (session.runStats.stageSeals || 0) + 1;
  diveState.heartRateBpm = Math.max(58, (diveState.heartRateBpm || 75) - 16);
  diveState.panicLevel = Math.max(0, (diveState.panicLevel || 0) - 24);

  let extraMsg = 'Steady Lungs (-22% air burn · 18s)';
  if (cache?.stationType === 'deep-manifold') {
    // Deep Manifold O2 Purge relieves accumulated decompression stress & ZH-L16C tissue compartments
    diveState.dcsStress = Math.max(0, (diveState.dcsStress || 0) * 0.72);
    if (Array.isArray(diveState.compartments)) {
      for (let i = 0; i < diveState.compartments.length; i++) {
        const comp = diveState.compartments[i];
        if (!comp) continue;
        if (Number.isFinite(comp.pN2)) comp.pN2 = Math.max(0.74, comp.pN2 * 0.91);
        if (Number.isFinite(comp.pHe)) comp.pHe = Math.max(0, comp.pHe * 0.88);
      }
    }
    extraMsg = 'O₂ Purge + Steady Lungs (-22% air burn)';
  }

  // Reward disciplined turnaround timing (drawing when actually below 72% bar)
  if (eq.startTankPct <= 0.72) {
    session.gasStrategyDraws = (session.gasStrategyDraws || 0) + 1;
    session.gasStrategyBonusScore = Math.min(350, (session.gasStrategyBonusScore || 0) + (cache?.stationType === 'deep-manifold' ? 140 : 90));
  }
  callbacks.onSteadyLungs?.(cache, extraMsg);
}

/**
 * Uncouple active stage equalization cleanly, preserving any remaining pressure in the cylinder
 * and syncing the updated cylinder pressure to co-op peers.
 */
export function finishStageEqualize(session, reason = 'uncoupled', callbacks = {}) {
  const eq = session?.stageEqualize;
  if (!eq) return null;
  const cache = session.level?.stageCaches?.find((c) => c.id === eq.cacheId) || null;
  const rem = cache ? getStageRemainingBar(session, cache) : 0;
  const drew = Math.round((eq.drawnBar || 0) * 10) / 10;

  if (cache && rem <= 0.5) {
    if (!session.claimedStageIds) session.claimedStageIds = new Set();
    session.claimedStageIds.add(cache.id);
    if (session.stageReserveBar) session.stageReserveBar[cache.id] = 0;
  }

  if (drew >= 1) {
    _applyControlledEqualizeReward(session, eq, cache, callbacks);
    callbacks.onStageEqualize?.('complete', { overpressured: Boolean(eq.overpressured), drawnBar: drew });
    callbacks.onStageRefill?.(cache, drew);
    if (cache) {
      callbacks.onWreckSync?.('stage-draw', `${cache.id}|${Math.round(rem)}`);
    }
    const leftNote = rem > 1 ? ` · ${Math.round(rem)}b saved for exit` : ' · cylinder empty';
    const buffNote =
      drew >= STAGE_STEADY_LUNGS_MIN_DRAW_BAR || eq.completedSeal
        ? cache?.stationType === 'deep-manifold'
          ? ' · ✨ O₂ Purge + Steady Lungs!'
          : ' · ✨ Steady Lungs!'
        : '';
    if (reason === 'full') {
      const overNote = eq.overpressured ? ' (Overpressure +15b!)' : '';
      callbacks.onToast?.(`⛽ Sealed +${Math.round(drew)}b${overNote}${leftNote}${buffNote}`, 3.1);
    } else if (reason === 'depleted') {
      callbacks.onToast?.(`⛽ Equalized +${Math.round(drew)}b (station drained)${buffNote}`, 2.9);
    } else if (reason === 'disturbed') {
      callbacks.onToast?.(`⚠️ Seal broken (+${Math.round(drew)}b kept${leftNote})`, 2.4);
    } else {
      callbacks.onToast?.(`⛽ Uncoupled +${Math.round(drew)}b${leftNote}${buffNote}`, 2.6);
    }
  }

  session.stageEqualize = null;
  return { drawnBar: drew, remainingBar: rem, reason };
}

/**
 * Handle [E] interaction with a nearby cave stage cylinder:
 * - If already equalizing on this station: cleanly uncouple early (partial sip, save rest for exit).
 * - If rig is already at max pressure: advise saving the cylinder for exit.
 * - Otherwise: couple the high-pressure whip, crack the valve for an immediate tactile pulse,
 *   and smoothly equalize while holding position!
 */
export function startOrToggleStageEqualize(session, callbacks = {}) {
  if (!session?.diveState?.alive || !session.diver) return { handled: false };
  const { diveState, diver, bubbles } = session;

  // Clicking [E] while actively equalizing uncouples cleanly to save the remaining bar!
  if (session.stageEqualize) {
    const res = finishStageEqualize(session, 'uncoupled', callbacks);
    return {
      handled: true,
      kind: 'stage-uncouple',
      targetId: res?.cacheId || null,
      addedBar: res?.drawnBar || 0,
      remainingBar: res?.remainingBar ?? 0,
    };
  }

  const cache = findNearbyStageCache(session, STAGE_INTERACT_RADIUS_M);
  if (!cache) return { handled: false };

  if (!session.stageReserveBar) session.stageReserveBar = initStageReserves(session.level);
  const rem = getStageRemainingBar(session, cache);
  if (rem <= 0.5) return { handled: false };

  const gasId = resolveStageTargetGasId(session, cache);
  const tank = diveState.tanks?.[gasId];
  const mix = diveState.mixes?.[gasId];
  const baseMax = mix?.startBar || 200;
  const maxBar = getRigTargetMaxBar(session, cache, gasId);
  const curBar = tank?.bar ?? baseMax;
  const headroom = Math.max(0, maxBar - curBar);

  if (baseMax - curBar < 0.8) {
    const gasLabel = session.autoRegulateGas ? 'Air' : mix?.shortName || gasId;
    callbacks.onToast?.(`⛽ ${gasLabel} rig full (${Math.round(curBar)}b) — ${Math.round(rem)}b saved for exit!`, 2.4);
    return { handled: true, kind: 'stage-full', targetId: cache.id, addedBar: 0, remainingBar: rem };
  }

  // Initial valve-crack pulse (~10b or remaining headroom) so coupling feels immediate & physical
  const crackWanted = Math.min(10, headroom, rem);
  const crackAdded = receiveGasIntoState(diveState, gasId, crackWanted, maxBar);
  mirrorUnifiedAirTanks(session, gasId);
  const nextRem = Math.max(0, Math.round((rem - crackAdded) * 10) / 10);
  session.stageReserveBar[cache.id] = nextRem;

  if (session.mechFx) {
    recordMechanicalEvent(session.mechFx, 'refill-stage', { x: cache.x, y: cache.y, targetId: cache.id });
  }
  if (Array.isArray(bubbles)) {
    for (let k = 0; k < 6; k++) {
      spawnExhaustBubble(
        bubbles,
        cache.x + (Math.random() - 0.5) * 0.45,
        cache.y + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.7,
        -0.6 - Math.random() * 0.65,
        { primary: k < 3, intensity: 0.8, depthM: cache.y }
      );
    }
  }

  const eq = {
    cacheId: cache.id,
    gasId,
    stationType: cache.stationType || 'bailout',
    maxBar,
    baseMax,
    startTankBar: curBar,
    startTankPct: curBar / Math.max(1, baseMax),
    drawnBar: crackAdded,
    targetDrawBar: Math.min(headroom, rem),
    elapsedSec: 0,
    bubbleAccum: 0,
    completedSeal: false,
    overpressured: (tank?.bar ?? curBar) > baseMax + 1,
  };
  session.stageEqualize = eq;

  // If that small crack already topped the rig or drained the final few bar, seal immediately
  const postBar = tank?.bar ?? curBar;
  if (maxBar - postBar < 0.8) {
    eq.completedSeal = true;
    eq.overpressured = postBar > baseMax + 1;
    const fin = finishStageEqualize(session, 'full', callbacks);
    return { handled: true, kind: 'refill-stage', targetId: cache.id, gasId, addedBar: fin.drawnBar, remainingBar: fin.remainingBar };
  }
  if (nextRem <= 0.5) {
    eq.completedSeal = true;
    const fin = finishStageEqualize(session, 'depleted', callbacks);
    return { handled: true, kind: 'refill-stage', targetId: cache.id, gasId, addedBar: fin.drawnBar, remainingBar: fin.remainingBar };
  }

  callbacks.onStageEqualize?.('start', { stationType: cache.stationType || 'bailout' });
  callbacks.onToast?.(`⛽ Equalizing ${cache.stationType === 'deep-manifold' ? 'Deep Manifold' : 'Bailout Stage'}... hold steady or swim away to sip!`, 2.2);
  return {
    handled: true,
    kind: 'refill-stage',
    targetId: cache.id,
    gasId,
    addedBar: crackAdded,
    remainingBar: nextRem,
    equalizing: true,
  };
}

/**
 * Step active pressure equalization each simulation tick.
 * Smoothly transfers bar from the cave stage cylinder into the diver's rig while within range.
 */
export function stepStageEqualize(session, dt, callbacks = {}, { headBumpImpulse = 0, boostActive = false, hasNearbyPeer = false } = {}) {
  // Decay active Steady Lungs efficiency buff
  if ((session?.steadyLungsTimer || 0) > 0) {
    session.steadyLungsTimer = Math.max(0, session.steadyLungsTimer - dt);
  }

  const eq = session?.stageEqualize;
  if (!eq || !session?.diveState?.alive || !session.diver) return;

  const cache = session.level?.stageCaches?.find((c) => c.id === eq.cacheId);
  if (!cache) {
    session.stageEqualize = null;
    return;
  }

  const { diver, diveState, bubbles } = session;
  const dist = Math.hypot(diver.x - cache.x, diver.y - cache.y);
  if (dist > STAGE_EQUALIZE_MAX_RADIUS_M) {
    finishStageEqualize(session, 'uncoupled', callbacks);
    return;
  }
  if (headBumpImpulse > 0.65 || (boostActive && Math.hypot(diver.vx || 0, diver.vy || 0) > 3.6)) {
    finishStageEqualize(session, 'disturbed', callbacks);
    return;
  }

  const rem = getStageRemainingBar(session, cache);
  const gasId = session.autoRegulateGas ? (diveState.activeGasId || eq.gasId) : eq.gasId;
  eq.gasId = gasId;
  const tank = diveState.tanks?.[gasId];
  const curBar = tank?.bar ?? eq.baseMax;
  const headroom = Math.max(0, eq.maxBar - curBar);

  if (headroom < 0.5) {
    eq.completedSeal = true;
    eq.overpressured = curBar > eq.baseMax + 1;
    finishStageEqualize(session, 'full', callbacks);
    return;
  }
  if (rem <= 0.5) {
    eq.completedSeal = true;
    finishStageEqualize(session, 'depleted', callbacks);
    return;
  }

  const speedMps = Math.hypot(diver.vx || 0, diver.vy || 0);
  const calmMult = speedMps < 0.75 ? 1.15 : 0.92;
  const coopMult = hasNearbyPeer ? STAGE_COOP_EQUALIZE_MULT : 1.0;
  const crankMult = session.rigPerf?.crankSpeedMult || session.rigPerf?.hatchCrankMult || 0;
  const rigMult = crankMult ? Math.min(1.3, 0.85 + crankMult * 0.15) : 1.0;
  const rankEqMult = (session.rankProfile?.perks?.equalizeSpeedMult || 1.0) * (session.playstyleBuild?.perks?.equalizeSpeedMult || 1.0);
  const rate = STAGE_BASE_EQUALIZE_BAR_PER_SEC * calmMult * coopMult * rigMult * rankEqMult;
  const stepWanted = Math.min(rate * dt, headroom, rem);

  const added = receiveGasIntoState(diveState, gasId, stepWanted, eq.maxBar);
  mirrorUnifiedAirTanks(session, gasId);
  const nextRem = Math.max(0, Math.round((rem - added) * 10) / 10);
  session.stageReserveBar[cache.id] = nextRem;
  eq.drawnBar = (eq.drawnBar || 0) + added;
  eq.elapsedSec = (eq.elapsedSec || 0) + dt;
  eq.progress = eq.targetDrawBar > 0.5 ? Math.min(1, eq.drawnBar / eq.targetDrawBar) : 1;
  callbacks.onStageEqualize?.('tick', { progress: eq.progress });

  // Periodic vent bubbles along the manifold whip
  eq.bubbleAccum = (eq.bubbleAccum || 0) + dt;
  if (eq.bubbleAccum >= 0.14 && Array.isArray(bubbles)) {
    eq.bubbleAccum = 0;
    const mx = (cache.x + diver.x) * 0.5 + (Math.random() - 0.5) * 0.35;
    const my = (cache.y + diver.y) * 0.5 + (Math.random() - 0.5) * 0.3;
    spawnExhaustBubble(bubbles, mx, my, (Math.random() - 0.5) * 0.45, -0.55 - Math.random() * 0.45, {
      primary: false,
      intensity: 0.6,
      depthM: my,
    });
  }

  const postBar = tank?.bar ?? curBar;
  if (eq.maxBar - postBar < 0.5) {
    eq.completedSeal = true;
    eq.overpressured = postBar > eq.baseMax + 1;
    finishStageEqualize(session, 'full', callbacks);
  } else if (nextRem <= 0.5) {
    eq.completedSeal = true;
    finishStageEqualize(session, 'depleted', callbacks);
  }
}

/**
 * Apply remote co-op teammate pressure draw (`stage-draw` payload: `cacheId|remainingBar`).
 */
export function applyRemoteStageDraw(session, targetId, by = 'Buddy', callbacks = {}) {
  if (!session || typeof targetId !== 'string') return false;
  const [cacheId, remStr] = targetId.split('|');
  const remBar = Number(remStr);
  if (!cacheId || !Number.isFinite(remBar)) return false;
  if (!session.stageReserveBar) session.stageReserveBar = initStageReserves(session.level);
  const prev = session.stageReserveBar[cacheId];
  const clamped = Math.max(0, Math.round(remBar * 10) / 10);
  session.stageReserveBar[cacheId] = Number.isFinite(prev) ? Math.min(prev, clamped) : clamped;
  if (session.stageReserveBar[cacheId] <= 0.5) {
    session.claimedStageIds?.add(cacheId);
  }
  callbacks.onToast?.(`⛽ ${by} equalized cave stage (${Math.round(session.stageReserveBar[cacheId])}b left).`, 2.2);
  return true;
}

/**
 * Build smart, non-noisy tactical prompt when near (or equalizing at) a cave stage cylinder.
 */
export function getStageActionPrompt(session, nearbyStage) {
  if (!session?.diveState) return null;
  const { diveState } = session;

  // 1. Active equalization progress bar & live transfer readout
  if (session.stageEqualize) {
    const eq = session.stageEqualize;
    const cache = session.level?.stageCaches?.find((c) => c.id === eq.cacheId);
    const rem = cache ? Math.round(getStageRemainingBar(session, cache)) : 0;
    const curBar = Math.round(diveState.tanks?.[eq.gasId]?.bar ?? 0);
    const pct = Math.max(0, Math.min(1, eq.progress || 0));
    const isDeep = eq.stationType === 'deep-manifold';
    return {
      kind: 'refill-stage',
      label: `⛽ EQUALIZING ${curBar}b → ${Math.round(eq.maxBar)}b [E STOP]`,
      detail: `${rem}b left in ${isDeep ? 'Deep Manifold (+O₂ Purge)' : 'Bailout Stage'} · Move away to sip`,
      progress: pct,
    };
  }

  if (!nearbyStage) return null;
  const rem = Math.round(getStageRemainingBar(session, nearbyStage));
  if (rem <= 0) return null;

  const gasId = resolveStageTargetGasId(session, nearbyStage);
  const tank = diveState.tanks?.[gasId];
  const mix = diveState.mixes?.[gasId];
  const baseMax = mix?.startBar || 200;
  const maxBar = getRigTargetMaxBar(session, nearbyStage, gasId);
  const curBar = Math.round(tank?.bar ?? baseMax);
  const pct = curBar / Math.max(1, baseMax);
  const isDeep = nearbyStage.stationType === 'deep-manifold';
  const willTransfer = Math.min(rem, Math.max(0, maxBar - curBar));
  const willLeave = Math.max(0, rem - willTransfer);
  const gasShort = session.autoRegulateGas ? 'AIR' : (mix?.shortName || gasId);

  if (baseMax - curBar < 0.8) {
    return {
      kind: 'refill-stage',
      label: `⛽ SAVE FOR EXIT (${rem}b)`,
      detail: `${nearbyStage.label} · Rig full — clip for return leg`,
      progress: 0,
    };
  }

  if (pct >= STAGE_SAVE_FOR_EXIT_PCT && !isDeep) {
    return {
      kind: 'refill-stage',
      label: `⛽ SAVE FOR EXIT · [E] SIP (+${willTransfer}b)`,
      detail: `${rem}b in bottle · Leaves ${willLeave}b for exit`,
      progress: 0,
    };
  }

  const perk = isDeep ? ' · +O₂ Purge & Overpressure' : willLeave > 8 ? ` · Leaves ${willLeave}b` : ' · Full Seal';
  return {
    kind: 'refill-stage',
    label: `⛽ EQUALIZE ${gasShort} [E] (+${willTransfer}b)`,
    detail: `${curBar}b → ${Math.min(maxBar, curBar + willTransfer)}b${perk}`,
    progress: 0,
  };
}
