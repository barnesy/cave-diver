import { getAscentConfig } from '../levels/index.js';
import { triggerAvatarDiveLaunch, cancelAvatarDiveLaunch, getAvatarDiveLaunchState } from './playerAvatar.js';
import { createDiveState, stepDivePhysiology, receiveGasIntoState, computeTissueCompartmentStatus, getRecommendedGas, switchGas } from '../physics/diveModel.js';
import { resolveDiverCollision, resolveDiverPeerCollisions, evaluateCaveSDF, evaluateCaveNormal } from './collision.js';
import { createDynamicHazards, stepDynamicHazards, computeTidalCurrent, evaluateDiverHydrology } from './dynamicHazards.js';
import { createDiverBody, stepDiverBody, computeTargetSwimAngle } from './diverBody.js';
import { stirFloorSilt, spawnSiltPlume, stepSiltPhysics } from './silt.js';
import { buildExploreCells, markExploredAround, computeDiverScoreSummary, MAX_PHOTO_BONUS, MAX_ENCOUNTER_BONUS, MAX_DRILL_BONUS } from './scoring.js';
import { getFieldGuideEntry } from './logbookModel.js';
import { castLightRay } from './lighting.js';
import { getScubaSignalById, computeTorchSignalGesture } from './diveSignals.js';
import { stepSyncedSonarPings } from './sonarPings.js';
import { resolveGearWakeProfile } from './rigLivery.js';
import {
  CHEST_GEAR_DROPS,
  computeRigPerformanceProfile,
  createWorldGearCachesForLevel,
  createTreasureChestsForLevel,
  rollTreasureChestLoot,
} from './gearStats.js';
import {
  createTreasureMapsForLevel,
  claimTreasureMap,
  resolveTreasureBeaconOnChestOpen,
} from './treasureMaps.js';
import { resolveEffectiveWeather, computeWeatherSwellForce } from './weather.js';
import {
  createSalvageState,
  isHatchPressurized,
  computeSalvageBuoyancy,
  toggleLiftBag,
  stepSalvageBuoyancy,
} from './salvagePhysics.js';
import {
  createMechanicalFxState,
  recordMechanicalEvent,
  stepMechanicalFx,
} from './mechanicalFx.js';
import {
  createSubmergedStories,
  stepSubmergedStories,
  getTopsideRadioChatter,
} from './submergedStories.js';
import {
  getCrewRole,
  rollDiveContracts,
  evaluateDiveContracts,
  sanitizeExpeditionModifiers,
} from './expeditionContracts.js';
import {
  createSecretLairState,
  revealSecretLairVeil,
  handleSecretLairInteract,
  getSecretLairActionPrompt,
  stepSecretLairEncounter,
} from './secretLairs.js';
import { steerHeldHarpoons, recordHarpoonTrails } from './harpoonAim.js';
import {
  applySurveyBeaconRewards,
  applyBlackBoxIntelRewards,
  applyPowerRelaySurge,
} from './tacticalPickups.js';

function createOpenWaterHarpoonState() {
  return { isOpenWaterHarpoon: true, harpoonAlwaysReady: true, harpoonArmed: false, weaponEquipped: false, combatMode: false, bossDefeated: false, veilBreached: true, veilRevealed: false, veilRevealPulse: 0, arenaEntered: false, boss: null, minions: [], stalactites: [], stages: [], pillarCrystals: [], spears: [], enemyProjectiles: [], healOrbs: [], batteryCells: [], weaponUpgrades: [], sparks: [], hitSparks: [], shockwaves: [], dashTrail: [], weaponMods: {}, reloadSec: 0, tapCooldownSec: 0, recoilSec: 0, muzzleFlashSec: 0, charging: false, chargeSec: 0, shotCounter: 0, _spearSeq: 0, spec: null };
}
import { decayCameraKick, stepUnderwaterJuice } from './renderers/underwaterJuiceRenderer.js';
import {
  WATER_DANCE_CATALOG,
  getWaterDanceMeta,
  stepWaterJigglePhysics,
} from './renderers/waterAvatarRenderer.js';
import { spawnHardcoreCaveEnemies, stepHardcoreCaveEnemies } from './hardcoreEnemies.js';
import { createDuoSynergyState, stepDuoSynergy } from './duoSynergy.js';
import { stepBuddyWhipShare } from './buddyAirShare.js';
import { classifyPlaystyleBuild } from './playstyleBuilds.js';
import {
  initStageReserves,
  startOrToggleStageEqualize,
  stepStageEqualize,
  applyRemoteStageDraw,
  findNearbyStageCache,
  getStageActionPrompt,
  mirrorUnifiedAirTanks,
  STAGE_STEADY_LUNGS_BURN_MULT,
} from './stageStrategy.js';
import {
  computeDiverRankProfile,
  computeWingmanDraftBonus,
  computeBossVeilBreadcrumb,
  getCoopBossMusterPrompt,
  executeCoopBossMuster,
} from './progressionSkills.js';
import { computeSiteGearPowerRecommendation } from './levelProgression.js';

export { WATER_DANCE_CATALOG };

export function toggleHarpoonMode(session, forceState = null) {
  const lair = session?.secretLair;
  if (!lair || session?.diveState?.alive === false) return { ok: false, armed: false };
  // v352: Harpoon is Battle-Mode-only (grabbed at Boss Armory) unless alwaysHarpoon is explicitly enabled
  if (!session.alwaysHarpoon && !lair.harpoonAlwaysReady) {
    return { ok: false, armed: Boolean(lair.combatMode && lair.weaponEquipped && !lair.bossDefeated) };
  }
  const next = typeof forceState === 'boolean' ? forceState : !Boolean(lair.harpoonArmed);
  lair.harpoonArmed = next;
  lair.weaponEquipped = next || Boolean(lair.combatMode && !lair.bossDefeated);
  if (!next) {
    lair.charging = false;
    lair.chargeSec = 0;
  }
  return { ok: true, armed: Boolean(lair.weaponEquipped) };
}

export function triggerWaterDance(session, moveId = null) {
  if (!session || !session.diver || session.diveState?.alive === false) return { ok: false };
  const wd = session.waterDance || (session.waterDance = { active: false, move: 'aqua-twirl', startedAt: 0, elapsedSec: 0, yawRad: 0 });
  if (moveId === 'stop') {
    wd.active = false;
    session.diver.waterDance = wd;
    return { ok: true, active: false, move: wd.move };
  }
  if (moveId) {
    wd.move = getWaterDanceMeta(moveId).id;
    wd.active = true;
    wd.elapsedSec = 0;
  } else if (!wd.active) {
    if (session.duoSynergy?.nearbyDancingPeer?.move) {
      wd.move = getWaterDanceMeta(session.duoSynergy.nearbyDancingPeer.move).id;
    }
    wd.active = true;
    wd.elapsedSec = 0;
  } else {
    const idx = WATER_DANCE_CATALOG.findIndex((d) => d.id === wd.move);
    const next = WATER_DANCE_CATALOG[(idx + 1) % WATER_DANCE_CATALOG.length];
    wd.move = next.id;
    wd.elapsedSec = 0;
  }
  wd.startedAt = session.simTimeSec || 0;
  session.diver.waterDance = wd;
  return { ok: true, active: wd.active, meta: getWaterDanceMeta(wd.move) };
}

export { toggleLiftBag, isHatchPressurized, computeSalvageBuoyancy };

const MAX_BUBBLES = 240;
const _bubbleNormalScratch = { nx: 0, ny: -1 };

/**
 * Compute realistic scuba breathing cadence & intensity from heart rate, panic, stress, and exertion.
 * Calm divers breathe slowly (~10.5 breaths/min with a relaxed pause); elevated HR or panic accelerates
 * into rapid, high-volume gasps (~28-40 breaths/min) with minimal rest between breaths.
 */
export function computeBreathProfile(diveState, exertion = 0) {
  const hrBpm = diveState?.heartRateBpm ?? 68;
  const panicLevel = diveState?.panicLevel ?? 0;
  const hypoxiaStress = diveState?.hypoxiaStress ?? 0;
  const dcsStress = diveState?.dcsStress ?? 0;
  const cardiacStress = diveState?.cardiacStress ?? 0;

  const hrNorm = Math.max(0, Math.min(1, (hrBpm - 65) / 115));
  const panicStress = Math.max(
    0,
    Math.min(1, Math.max(panicLevel, hypoxiaStress / 75, dcsStress / 115, cardiacStress / 90))
  );
  const exNorm = Math.max(0, Math.min(1.2, exertion));
  const drive = Math.max(0, Math.min(1.35, hrNorm * 0.62 + panicStress * 0.56 + exNorm * 0.24));
  const clampedDrive = Math.min(1, drive);

  // Calm: ~10.5 BPM (5.7s cycle) -> Hard finning: ~18 BPM -> Elevated HR/panic: 26-39 BPM (1.5-2.3s cycle)
  const breathsPerMin = 10.5 + drive * 21.5;
  const cycleSec = 60 / breathsPerMin;

  // Phase boundaries over [0, 1): inhale -> brief hold -> exhale -> end-expiratory rest
  const inhaleEnd = 0.27 + clampedDrive * 0.08;
  const holdDur = 0.08 - clampedDrive * 0.06;
  const holdEnd = inhaleEnd + holdDur;
  const exhaleDur = 0.42 + clampedDrive * 0.12;
  const exhaleEnd = Math.min(0.95, holdEnd + exhaleDur);

  const intensity = Math.max(0.32, Math.min(1.4, 0.35 + drive * 0.78));

  return {
    breathsPerMin,
    cycleSec,
    inhaleEnd,
    holdEnd,
    exhaleEnd,
    inhaleSec: cycleSec * inhaleEnd,
    exhaleSec: cycleSec * (exhaleEnd - holdEnd),
    intensity,
    drive,
    panic: panicStress,
    hrBpm,
  };
}

/**
 * Create a self-contained dive simulation session for any registered level.
 */
export const MAX_LINE_COOKIES = 6;
export const BLACK_BOX_BONUS_PTS = 350;
export const POWER_RELAY_BONUS_PTS = 220;
export const SMB_DEPLOY_BONUS_PTS = 120;
export const WILDLIFE_HARMONY_BONUS_PTS = 150;

/**
 * Deterministically place 2 Emergency Hull Power Relays inside dark shipwreck compartments
 * or industrial flooded mine shafts (v162). Activating a relay permanently illuminates a 17m chamber!
 */
export function createPowerRelays(level) {
  if (!level) return [];
  const isMine = /mine|ojamo/i.test(`${level.id || ''} ${level.name || ''}`);
  if (!level.isWreck && !isMine) return [];
  const segs = Array.isArray(level.segments) ? level.segments : [];
  if (segs.length === 0) return [];
  const deckY = level.wreckDeckY ?? 14;
  const relayNames = level.isWreck
    ? ['Engine Room Aux Relay', 'Promenade Floodlight Bus', 'Bridge Battery Breaker']
    : ['Main Shaft Floodlight Bus', 'Pump Station Aux Relay'];

  const relays = [];
  for (let i = 0; i < segs.length && relays.length < 2; i++) {
    const s = segs[i];
    if (s.secretLair) continue;
    const mx = (s.ax + s.bx) * 0.5;
    const my = (s.ay + s.by) * 0.5;
    if (my < deckY + 2) continue;
    if (evaluateCaveSDF(level, mx, my) >= -1.2) continue;
    if (relays.some((r) => Math.hypot(r.x - mx, r.y - my) < 18)) continue;
    relays.push({
      id: `relay_${relays.length}_${level.id || 'w'}`,
      x: Math.round(mx * 10) / 10,
      y: Math.round(my * 10) / 10,
      label: relayNames[relays.length % relayNames.length],
      radius: 17.5,
      active: false,
      points: POWER_RELAY_BONUS_PTS,
      flickerPhase: relays.length * 2.1 + 0.5,
    });
  }
  return relays;
}

/**
 * Flip a submerged Emergency Hull Power Relay to restore warm tungsten-amber chamber floodlights (v162).
 */
export function activatePowerRelay(session, relayId = null, callbacks = {}) {
  if (!session || !Array.isArray(session.powerRelays) || session.diveState?.alive === false) {
    return { ok: false };
  }
  const { diver } = session;
  let target = null;
  if (relayId) {
    target = session.powerRelays.find((r) => r && r.id === relayId && !r.active) || null;
  } else {
    for (let i = 0; i < session.powerRelays.length; i++) {
      const r = session.powerRelays[i];
      if (!r || r.active) continue;
      if (Math.hypot(diver.x - r.x, diver.y - r.y) <= 4.0) {
        target = r;
        break;
      }
    }
  }
  if (!target) return { ok: false };
  target.active = true;
  const pts = target.points || POWER_RELAY_BONUS_PTS;
  session.relayBonusScore = (session.relayBonusScore || 0) + pts;
  const newlyMapped = markExploredAround(
    session.exploreCells,
    session.exploredCells,
    target.x,
    target.y,
    18.0,
    session.exploredGrid
  );
  if (newlyMapped > 0 && session.exploreCells?.length > 0) {
    session.exploredPct = Math.round((session.exploredCells.size / session.exploreCells.length) * 100);
  }
  if (Array.isArray(session.collectBursts)) {
    session.collectBursts.push({
      x: target.x,
      y: target.y,
      points: pts,
      kind: 'relay',
      age: 0,
      duration: 1.8,
    });
  }
  recordDiveHighlight(session, {
    kind: 'moment',
    icon: '⚡',
    label: `${target.label} Lit`,
    depthM: target.y,
  });
  const surge = applyPowerRelaySurge(session, target);
  callbacks.onPowerRelay?.(target, pts);
  callbacks.onWreckSync?.('relay', target.id);
  const stunTxt = surge.stunnedEnemies > 0 ? ` · ⚡ ${surge.stunnedEnemies} predator${surge.stunnedEnemies > 1 ? 's' : ''} stunned` : '';
  const dpvTxt = surge.dpvAddedPct > 0 ? ` · +${surge.dpvAddedPct}% DPV` : '';
  callbacks.onToast?.(`⚡ ${target.label} restored! 17m floodlights${stunTxt}${dpvTxt}`, 3.6);
  return { ok: true, relay: target, points: pts, ...surge };
}

/**
 * Shoot a Delayed Surface Marker Buoy (dSMB) to the surface during open-water ascent / deco (v162).
 * Checks overhead SDF clearance first; dampens lateral drift by 65% & signals Topside boat overhead!
 */
export function deploySurfaceMarkerBuoy(session, callbacks = {}) {
  if (!session || !session.diver || !session.level || session.diveState?.alive === false) {
    return { ok: false, reason: 'inactive' };
  }
  if (session.smb?.active) {
    callbacks.onToast?.('🎈 Orange dSMB is already flying overhead on the surface!', 2.2);
    return { ok: false, reason: 'already-deployed' };
  }
  const { diver, level } = session;
  if (diver.y < 1.8) {
    callbacks.onToast?.('🎈 Already at the surface — no SMB needed!', 2.0);
    return { ok: false, reason: 'too-shallow' };
  }
  // Authentic technical safety check: fine 0.30m ray-march verifies clear open water straight up to the surface (catches thin steel wreck decks too!)
  for (let probeY = diver.y - 0.6; probeY >= 0.45; probeY -= 0.3) {
    if (evaluateCaveSDF(level, diver.x, probeY) >= -0.25) {
      callbacks.onToast?.('⛔ Solid overhead ceiling above you — swim to open water / shot line before shooting SMB!', 3.2);
      return { ok: false, reason: 'overhead-blocked' };
    }
  }

  const smb = {
    active: true,
    x: diver.x,
    y: diver.y - 0.5,
    targetY: 0.28,
    anchorX: diver.x,
    anchorY: diver.y,
    surfaced: false,
    riseSec: 0,
    driftDampen: 0.65,
    topsideAckSent: false,
  };
  session.smb = smb;
  const pts = SMB_DEPLOY_BONUS_PTS;
  session.smbBonusScore = (session.smbBonusScore || 0) + pts;
  if (Array.isArray(session.bubbles)) {
    for (let k = 0; k < 14; k++) {
      spawnExhaustBubble(
        session.bubbles,
        diver.x + (Math.random() - 0.5) * 0.4,
        diver.y - 0.4,
        (Math.random() - 0.5) * 0.6,
        -1.8 - Math.random() * 1.4,
        { primary: k < 8, intensity: 1.0, depthM: diver.y }
      );
    }
  }
  recordDiveHighlight(session, {
    kind: 'moment',
    icon: '🎈',
    label: `dSMB Shot (${Math.round(diver.y)}m)`,
    depthM: diver.y,
  });
  callbacks.onSmbDeploy?.(smb, pts);
  callbacks.onToast?.(`🎈 Orange dSMB shot from ${Math.round(diver.y)}m! Drift stabilized -65% · Topside alerted (+${pts} pts)`, 3.6);
  return { ok: true, smb, points: pts };
}

/**
 * Bookmark a notable dive highlight for the Debrief Black-Box Highlight Reel (v160).
 * Keeps up to 6 chronological key moments (deepest depth, closest brush, black box, lore, rescue, extraction).
 */
export function recordDiveHighlight(session, { kind = 'moment', icon = '🎬', label = '', tSec = null, depthM = null } = {}) {
  if (!session) return null;
  if (!Array.isArray(session.highlights)) session.highlights = [];
  const t = Number.isFinite(tSec) ? Math.max(0, Math.round(tSec * 10) / 10) : Math.max(0, Math.round((session.simTimeSec || 0) * 10) / 10);
  const d = Number.isFinite(depthM) ? Math.max(0, Math.round(depthM * 10) / 10) : Math.max(0, Math.round((session.diver?.y || 0) * 10) / 10);
  const entry = { kind, icon, label: String(label || kind).slice(0, 42), tSec: t, depthM: d };

  if (kind === 'deepest' || kind === 'close-call' || kind === 'blackbox' || kind === 'extract') {
    const idx = session.highlights.findIndex((h) => h.kind === kind);
    if (idx >= 0) {
      session.highlights[idx] = entry;
      session.highlights.sort((a, b) => a.tSec - b.tSec);
      return entry;
    }
  } else if (session.highlights.some((h) => h.kind === kind && Math.abs(h.tSec - t) < 4)) {
    return null;
  }

  if (session.highlights.length >= 6) {
    // Preserve deepest, close-call, blackbox, rescue & extract first
    const dropIdx = session.highlights.findIndex((h) => h.kind === 'lore' || h.kind === 'moment');
    if (dropIdx >= 0) session.highlights.splice(dropIdx, 1);
    else return null;
  }
  session.highlights.push(entry);
  session.highlights.sort((a, b) => a.tSec - b.tSec);
  return entry;
}

/**
 * Deterministically place an optional hidden Acoustic Black Box (shipwrecks) or Lost Hydro-Probe
 * (caves) in a deep open-water alcove for directional hydrophone / sonar hunting (v159).
 */
export function createBlackBoxTarget(level) {
  if (!level) return null;
  const segs = Array.isArray(level.segments) ? level.segments : [];
  if (segs.length === 0) return null;
  const spawnX = level.spawn?.x || 0;
  const spawnY = level.spawn?.y || 1;
  const maxD = Math.max(18, Number(level.maxDepthM) || 35);
  const minTargetDepth = Math.max(8, maxD * 0.42);
  let h = 2166136261;
  const idStr = String(level.id || level.name || 'site');
  for (let i = 0; i < idStr.length; i++) {
    h ^= idStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  let best = null;
  let bestScore = -1;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.secretLair) continue; // Keep secret boss lair separate from procedural fog/beacon spawns
    const mx = (s.ax + s.bx) * 0.5;
    const my = (s.ay + s.by) * 0.5;
    if (my < minTargetDepth) continue;
    const distSpawn = Math.hypot(mx - spawnX, my - spawnY);
    if (distSpawn < 14) continue;
    const sdf = evaluateCaveSDF(level, mx, my);
    if (sdf >= -1.1) continue;
    // Prefer an alcove slightly off the main checkpoints
    let minCpDist = 999;
    for (const cp of level.checkpoints || []) {
      const d = Math.hypot(mx - cp.x, my - cp.y);
      if (d < minCpDist) minCpDist = d;
    }
    const jitter = (((h ^ (i * 2654435761)) >>> 0) % 100) / 100;
    const score = my * 0.5 + Math.min(18, minCpDist) * 1.4 + jitter * 6;
    if (score > bestScore) {
      bestScore = score;
      best = { x: Math.round(mx * 10) / 10, y: Math.round(my * 10) / 10 };
    }
  }
  if (!best) return null;
  const isWreck = Boolean(level.isWreck);
  return {
    id: `blackbox_${level.id || 'site'}`,
    x: best.x,
    y: best.y,
    isWreck,
    label: isWreck ? 'Voyage Black Box' : 'Lost Hydro-Probe',
    points: BLACK_BOX_BONUS_PTS,
    recovered: false,
    pingTimer: 1.8,
    pingIntervalSec: 3.4,
    pingPulse: 0, // [0..1] expanding acoustic ring animation
  };
}

/**
 * Recover the site's acoustic pinging Black Box / Lost Hydro-Probe (+350 pts + 18m sonar sweep) (v159).
 */
export function recoverBlackBox(session, callbacks = {}) {
  const bb = session?.blackBox;
  if (!bb || bb.recovered) return { ok: false };
  bb.recovered = true;
  bb.pingPulse = 1;
  const pts = bb.points || BLACK_BOX_BONUS_PTS;
  session.blackBoxBonusScore = (session.blackBoxBonusScore || 0) + pts;
  const newlyMapped = markExploredAround(
    session.exploreCells,
    session.exploredCells,
    bb.x,
    bb.y,
    18.0,
    session.exploredGrid
  );
  if (newlyMapped > 0 && session.exploreCells?.length > 0) {
    session.exploredPct = Math.round((session.exploredCells.size / session.exploreCells.length) * 100);
  }
  if (Array.isArray(session.collectBursts)) {
    session.collectBursts.push({
      x: bb.x,
      y: bb.y,
      points: pts,
      kind: 'blackbox',
      age: 0,
      duration: 1.8,
    });
  }
  if (session.mechFx) {
    recordMechanicalEvent(session.mechFx, 'claim-beacon', { x: bb.x, y: bb.y, targetId: bb.id });
  }
  const intel = applyBlackBoxIntelRewards(session, bb, { revealVeilFn: revealSecretLairVeil, callbacks });
  callbacks.onBlackBoxRecovered?.(bb, pts);
  recordDiveHighlight(session, {
    kind: 'blackbox',
    icon: '📟',
    label: bb.isWreck ? 'Black Box Intel Unlocked' : 'Hydro-Probe Intel Unlocked',
    depthM: bb.y,
  });
  callbacks.onWreckSync?.('blackbox', bb.id);
  const chestTxt = intel.revealedChests > 0 ? ` · ${intel.revealedChests} chests mapped` : '';
  const veilTxt = intel.veilMarked ? ' · Secret Veil located' : '';
  callbacks.onToast?.(`📟 ${bb.label} synced! +20% Harpoon · +25% Sonar${chestTxt}${veilTxt}`, 4.0);
  return { ok: true, blackBox: bb, points: pts, ...intel };
}

/**
 * Drop a glowing personal directional Line Cookie pointing back toward the exit / shot line (v159).
 */
export function dropLineCookie(session, callbacks = {}) {
  if (!session || !session.diver || !session.level || session.diveState?.alive === false) {
    return { ok: false, reason: 'inactive' };
  }
  if (!Array.isArray(session.lineCookies)) session.lineCookies = [];
  const maxCookies = session.maxLineCookies || MAX_LINE_COOKIES;
  if (session.lineCookies.length >= maxCookies) {
    callbacks.onToast?.(`🟠 All ${maxCookies} Line Cookies placed!`, 2.2);
    return { ok: false, reason: 'empty' };
  }
  const { diver, level } = session;
  const exitPt = level.exitZone || level.spawn || { x: 0, y: 1 };
  // Point toward the nearest preceding guideline node heading homeward, or straight toward exit/spawn
  let aimX = exitPt.x;
  let aimY = exitPt.y;
  const gl = Array.isArray(level.guideline) ? level.guideline : [];
  if (gl.length >= 2) {
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < gl.length; i++) {
      const d = Math.hypot(gl[i].x - diver.x, gl[i].y - diver.y);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const homeIdx = Math.max(0, bestIdx - 1);
    if (bestD <= 14 && gl[homeIdx]) {
      aimX = gl[homeIdx].x;
      aimY = gl[homeIdx].y;
    }
  }
  const distToExitM = Math.round(Math.hypot(exitPt.x - diver.x, exitPt.y - diver.y));
  const cookie = {
    id: `cookie_${session.lineCookies.length + 1}`,
    index: session.lineCookies.length + 1,
    x: Math.round(diver.x * 100) / 100,
    y: Math.round(diver.y * 100) / 100,
    exitAngle: Math.atan2(aimY - diver.y, aimX - diver.x),
    distToExitM,
    placedAt: session.simTimeSec || 0,
  };
  session.lineCookies.push(cookie);
  const remaining = maxCookies - session.lineCookies.length;
  callbacks.onLineCookiePlaced?.(cookie, remaining);
  callbacks.onToast?.(`🟠 Line Cookie #${cookie.index} clipped (Exit ${distToExitM}m · ${remaining} left)`, 2.3);
  return { ok: true, cookie, remaining };
}

export function createDiveSession(
  level,
  {
    diverName = 'Diver 1',
    spawnOffsetX = 0,
    spawnOffsetY = 0,
    difficulty = 'standard',
    gear = null,
    mutatorId = '',
    dailyDateKey = '',
    customMixOverrides = null,
    drillsEnabled = false,
    weatherId = 'clear-day',
    livery = null,
    crewRoleId = 'balanced',
    modifiers = [],
    foundGear = null,
    treasureMapLeads = null,
    isRescueDrill = false,
    isFirstDive = false,
    gearOnlyLoot = false,
    autoRegulateGas = false,
    alwaysHarpoon = false,
    enableTunnelEnemies = false,
    careerLogbook = null,
    siteIndex = null,
  } = {}
) {
  const cleanModifiers = sanitizeExpeditionModifiers(modifiers);
  const spawnX = level.spawn.x + spawnOffsetX;
  const spawnY = level.spawn.y + spawnOffsetY;
  // Trigger cinematic topside suit-up -> gear pop-on -> jump-in -> diver handoff on browser dive launch (v300)
  if (typeof window !== 'undefined' && !level?.isProvingGrounds && !isRescueDrill) {
    triggerAvatarDiveLaunch(level?.id || '', livery || null);
  }
  const exploreCells = buildExploreCells(level);
  const exploredCells = new Set();
  const exploredGrid = new Set();
  markExploredAround(exploreCells, exploredCells, spawnX, spawnY, 5.2, exploredGrid);
  const exploredPct = Math.round((exploredCells.size / Math.max(1, exploreCells.length)) * 100);
  const cleanDiff = difficulty === 'guided' || difficulty === 'hardcore' ? difficulty : 'standard';
  const cleanMutator = typeof mutatorId === 'string' ? mutatorId.trim() : '';
  const cleanDailyKey = typeof dailyDateKey === 'string' ? dailyDateKey.trim() : '';
  const isPurist = cleanMutator === 'purist';
  const hasEquippedScooterGear = Boolean(livery?.scooterId && livery.scooterId !== 'none');
  const cleanGear = isPurist
    ? { sonar: false, dpv: false, ccr: false }
    : {
        sonar: Boolean(gear?.sonar),
        dpv: Boolean(gear?.dpv || hasEquippedScooterGear),
        ccr: Boolean(gear?.ccr),
      };
  const mergedMixOverrides =
    customMixOverrides && typeof customMixOverrides === 'object'
      ? { ...(level.gasOverrides || {}), ...customMixOverrides }
      : level.gasOverrides;
  const resolvedWeather = resolveEffectiveWeather(weatherId, { level });
  const rigTuningCtx = {
    difficulty: cleanDiff,
    mutatorId: cleanMutator,
    isDaily: Boolean(cleanDailyKey),
    isTrench: Boolean(level?.isTrench),
    trenchChamber: Number(level?.trenchChamber) || 0,
    isRescueDrill: Boolean(isRescueDrill || level?.isRescueDrill),
    modifiers: cleanModifiers,
  };
  const isProvingGrounds = Boolean(level?.isProvingGrounds);
  const rigPerf = computeRigPerformanceProfile(livery, rigTuningCtx);
  const worldGearCaches = isProvingGrounds ? [] : createWorldGearCachesForLevel(level, foundGear);
  const treasureChests = isProvingGrounds ? [] : createTreasureChestsForLevel(level, { excludePoints: worldGearCaches });
  const treasureMaps = isProvingGrounds
    ? []
    : createTreasureMapsForLevel(level, {
        chests: treasureChests,
        chestPool: CHEST_GEAR_DROPS,
        foundGearMap: foundGear,
        excludePoints: [...worldGearCaches, ...treasureChests],
      });
  const activeTreasureBeacons = [];
  // v231: If diver holds an active Expedition Treasure Map Lead for THIS site, lock its Sonar Beacon immediately on splashdown!
  if (!isProvingGrounds && Array.isArray(treasureMapLeads) && treasureMapLeads.length > 0) {
    for (const lead of treasureMapLeads) {
      if (!lead || lead.levelId !== level.id) continue;
      if (lead.kind === 'world-cache') {
        const wc = worldGearCaches.find((c) => !c.opened && (!lead.targetGearKey || c.gearKey === lead.targetGearKey));
        if (wc) {
          wc.beaconRevealed = true;
          wc.leadMeta = lead;
          activeTreasureBeacons.push({
            id: `beacon-${lead.id}`,
            leadId: lead.id,
            cacheId: wc.id,
            chestId: '',
            chestName: lead.hintTitle || wc.itemName || 'Sunken Gear Cache',
            skillId: lead.skillId,
            skillLabel: lead.skillLabel,
            skillShort: lead.skillShort,
            skillIcon: lead.skillIcon,
            skillVerb: lead.skillVerb,
            color: lead.color || '#facc15',
            rgb: lead.rgb || '250, 204, 21',
            x: wc.x,
            y: wc.y,
            claimedAt: 0,
            completed: false,
          });
        }
      } else {
        const tc =
          treasureChests.find((c) => !c.opened && !c.beaconRevealed && c.isMapVault) ||
          treasureChests.find((c) => !c.opened && !c.beaconRevealed);
        if (tc) {
          tc.isMapVault = true;
          tc.chestTier = 'vault';
          tc.skillFocus = lead.skillId;
          tc.beaconRevealed = true;
          tc.leadId = lead.id;
          tc.name = `${lead.skillShort || 'VAULT'} Vault Chest`;
          tc.beamColor = lead.color || '#facc15';
          activeTreasureBeacons.push({
            id: `beacon-${lead.id}`,
            leadId: lead.id,
            chestId: tc.id,
            chestName: tc.name,
            skillId: lead.skillId,
            skillLabel: lead.skillLabel,
            skillShort: lead.skillShort,
            skillIcon: lead.skillIcon,
            skillVerb: lead.skillVerb,
            color: lead.color || '#facc15',
            rgb: lead.rgb || '250, 204, 21',
            x: tc.x,
            y: tc.y,
            claimedAt: 0,
            completed: false,
          });
        }
      }
    }
  }
  const hazards = createDynamicHazards(level);
  hazards.worldGearCaches = worldGearCaches;
  hazards.treasureChests = treasureChests;
  hazards.treasureMaps = treasureMaps;
  hazards.activeTreasureBeacons = activeTreasureBeacons;
  hazards.rigPerf = rigPerf;

  return {
    level,
    isProvingGrounds,
    rigPerf,
    rigTuningCtx,
    worldGearCaches,
    treasureChests,
    treasureMaps,
    activeTreasureBeacons,
    foundGearMap: foundGear && typeof foundGear === 'object' ? { ...foundGear } : {},
    isFirstDive: !isProvingGrounds && Boolean(isFirstDive),
    _firstChestAwarded: false,
    _firstDiveTipShown: false,
    chestBonusScore: 0,
    chestDryStreak: 0,
    difficulty: cleanDiff,
    mutatorId: cleanMutator,
    modifiers: cleanModifiers,
    dailyDateKey: cleanDailyKey,
    weather: resolvedWeather,
    weatherBonusScore: resolvedWeather?.scoreBonus || 0,
    forceHideCompass: isPurist,
    gear: cleanGear,
    dpv: {
      equipped: cleanGear.dpv,
      active: false,
      batteryPct: 100,
      thrusting: false,
      humAccum: 0,
    },
    sonar: {
      equipped: cleanGear.sonar,
      cooldownSec: 0,
      maxCooldownSec: 9.0,
      activePulse: null,
      passiveTimerSec: 0.8,
    },
    camera: {
      cooldownSec: 0,
      maxCooldownSec: 1.25,
      activeFlash: null,
      photoCount: 0,
      photoBonusScore: 0,
      photographedIds: new Set(),
      photos: [],
    },
    encounters: createDynamicEncounters(level),
    hazards,
    blackBox: createBlackBoxTarget(level),
    blackBoxBonusScore: 0,
    powerRelays: createPowerRelays(level),
    relayBonusScore: 0,
    smb: null,
    smbBonusScore: 0,
    decoMastery: {
      targetStopM: 0,
      inStopZone: false,
      steadySec: 0,
      masteryActive: false,
      totalSteadySec: 0,
      bonusScore: 0,
      stopsCleared: 0,
      hadCeiling: false,
      idealGas: false,
    },
    milestones: { mapped100: false, depth50: false, depth100: false },
    hydrology: {
      flowVx: 0,
      flowVy: 0,
      flowSpeed: 0,
      mode: 'calm',
      wallShelter: 0,
      effectiveDragMult: 1.0,
      gasBurnMult: 1.0,
      wallNormalX: 0,
      wallNormalY: 0,
      slipstreamSec: 0,
      pullGlideSec: 0,
      headwindSec: 0,
      bonusScore: 0,
      headwindHintShown: false,
    },
    wildlifeHarmonyScore: 0,
    lineCookies: [],
    maxLineCookies: MAX_LINE_COOKIES,
    squadAssistActive: false,
    highlights: [],
    _peakHighlightDepthM: 0,
    _closeCallSeverity: 0,
    bioWake: [],
    _bioWakeAccum: 0,
    surfaceRipples: [],
    _rippleAccum: 0,
    buddyPing: null,
    airShareBeams: [],
    peerProfiles: new Map(),
    _lastPeerProfileSampleAt: -99,
    ascentConfig: getAscentConfig(level),
    diver: {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      angle: 0.15,
      angVel: 0,
      torchAngle: 0.15,
      shield: rigPerf?.shieldMax || 0,
      maxShield: rigPerf?.shieldMax || 0,
      shieldRegenDelay: 0,
      shieldHitFlash: 0,
      torchManualAim: false,
      torchOn: true,
      torchReachMult: rigPerf.torchReachMult || 1.0,
      siltPierce: rigPerf.siltPierce || 0,
      stealth: rigPerf.stealth || 0,
      strobeMod: 1.0,
      hasCcr: cleanGear.ccr,
      hasDpv: cleanGear.dpv,
      dpvActive: false,
      dpvThrusting: false,
      livery: livery ? { ...livery } : null,
      name: diverName,
      body: createDiverBody(spawnX, spawnY),
    },
    diveState: createDiveState({
      mixOverrides: mergedMixOverrides,
      ccrEnabled: cleanGear.ccr,
      bonusStartBar: rigPerf.bonusStartBar || 0,
    }),
    droppedStages: [],
    spareStageDropped: false,
    drills: {
      enabled: Boolean(drillsEnabled),
      active: null, // { kind: 'mask-flood' | 'torch-fail' | 'free-flow', elapsedSec, severity, hissAccum }
      cooldownSec: 22,
      completedCount: 0,
      bonusScore: 0,
      history: [],
      backupTorchActive: false,
    },
    diveProfile: [{ t: 0, d: Math.max(0, Number(spawnY.toFixed(1))), gas: 'EAN32', deco: 0 }],
    _lastProfileSampleAt: 0,
    _lastProfileGas: 'EAN32',
    ghostTrack: [[0, Math.round(spawnX * 10), Math.round(spawnY * 10), 2]],
    _lastGhostSampleAt: 0,
    checkpointsHit: new Set(),
    collectedIds: new Set(),
    collectBursts: [],
    bodyRecovered: false,
    carryingBody: false,
    rescueTargetId: '',
    rescuedBy: '',
    rescued: false,
    recoveryWarnCooldown: 0,
    exploreCells,
    exploredCells,
    exploredGrid,
    exploredPct,
    surfaced: false,
    siltClouds: [],
    siltStirTimer: { accum: 0, warnCooldown: 0 },
    hrWarnCooldown: 0,
    restrictWarnCooldown: 0,
    snagWarnCooldown: 0,
    surgeWarnCooldown: 0,
    caveFlowWarnCooldown: 0,
    rustPercolateCooldown: 0,
    hullGroanTimer: 8.5 + Math.random() * 9.0,
    clippedToShotLine: false,
    cutSnagIds: new Set(),
    claimedStageIds: new Set(),
    stageReserveBar: initStageReserves(level),
    stageEqualize: null,
    steadyLungsTimer: 0,
    gasStrategyDraws: 0,
    gasStrategyBonusScore: 0,
    placedMarkerIds: new Set(),
    activeSnagIndex: -1,
    buddySnagIndex: -1,
    buddySnagName: '',
    openedHatchIds: new Set(),
    equalizedHatchIds: new Set(),
    crankingHatchId: null,
    crankingHatchProgress: 0,
    crankTickAccum: 0,
    hatchBonusScore: 0,
    salvage: createSalvageState(),
    mechFx: createMechanicalFxState(),
    stories: createSubmergedStories(level),
    secretLair: (() => {
      const lair = createSecretLairState(level);
      if (lair?.boss && siteIndex !== null && siteIndex !== undefined && Number.isFinite(Number(siteIndex))) {
        const siteRec = computeSiteGearPowerRecommendation(level, Number(siteIndex));
        lair.siteBossScale = siteRec.bossScale;
        lair.boss.maxHp = Math.max(200, Math.round(lair.boss.maxHp * siteRec.bossScale));
        lair.boss.hp = lair.boss.maxHp;
      }
      if (alwaysHarpoon) {
        if (lair) {
          lair.harpoonAlwaysReady = true;
          lair.harpoonArmed = false;
          lair.weaponEquipped = false;
          return lair;
        }
        return createOpenWaterHarpoonState();
      }
      return lair;
    })(),
    rankProfile: computeDiverRankProfile(careerLogbook),
    playstyleBuild: classifyPlaystyleBuild(rigPerf),
    runStats: { duoSyncs: 0, focusHits: 0, focusReveals: 0, lifesaverShares: 0, stealthAlerts: 0, stageSeals: 0 },
    siteIndex: siteIndex !== null && siteIndex !== undefined && Number.isFinite(Number(siteIndex)) ? Number(siteIndex) : null,
    bossVeilBreadcrumb: { active: false, intensity: 0, distM: Infinity, x: 0, y: 0 },
    wingmanDraftActive: false,
    hardcoreEnemies: enableTunnelEnemies
      ? spawnHardcoreCaveEnemies(level, { difficulty: cleanDiff, siteIndex: siteIndex ?? 0 })
      : [],
    hardcoreKills: 0,
    hardcoreKillScore: 0,
    stealthEvades: 0,
    duoSynergy: createDuoSynergyState(),
    buddyWhipShare: null,
    nearbyHostile: false,
    _hcHitIframesSec: 0,
    gearOnlyLoot: Boolean(gearOnlyLoot),
    autoRegulateGas: Boolean(autoRegulateGas),
    alwaysHarpoon: Boolean(alwaysHarpoon),
    waterDance: { active: false, move: 'aqua-twirl', startedAt: 0, elapsedSec: 0, yawRad: 0 },
    waterJiggle: { bustL: 0, bustLv: 0, bustR: 0, bustRv: 0, gluteL: 0, gluteLv: 0, gluteR: 0, gluteRv: 0, hairSway: 0, hairSwayV: 0, prevVx: 0, prevVy: 0, prevAngle: 0 },
    cameraShake: 0,
    cameraKickX: 0,
    cameraKickY: 0,
    biolumWake: [],
    dashSlipstreams: [],
    worldBeacons: [],
    photoCompositionBonus: 0,
    hitstopSec: 0,
    timeScale: 1.0,
    crewRole: getCrewRole(crewRoleId || 'balanced'),
    contracts: rollDiveContracts(level, `${diverName || 'diver'}:${cleanDailyKey || level.id}`),
    contractBonusScore: 0,
    aiLeadBonusScore: 0,
    aiIssuesResolved: 0,
    aiBuddiesRescued: 0,
    _contractEvalTimer: 0,
    _hadDecoCeiling: false,
    spaceClearanceM: 4.0,
    inTightSqueeze: false,
    handOnLine: false,
    handOnLinePt: null,
    squeezeDust: [],
    _tankScrapeCooldown: 0,
    spottedArtifacts: new Set(), // v169 torch-illuminated relics plotted on Wetnotes Survey Slate
    surveyPins: [], // v170 player-placed Wetnotes field survey pins ({ id, x, y, depthM, tag })
    trimStats: {
      frogSec: 0,
      flutterSec: 0,
      blowouts: 0,
      disciplinePct: 100,
      zeroSiltMaster: true,
    },
    runMilestones: {
      usedLiftBagWithHeavySalvage: false,
      floatUpIncident: false,
      heavySiltEvents: 0,
    },
    wreckActionPrompt: null,
    thirdWarned: false,
    stuckDuration: 0,
    reelMaxMeters: level.reelMetersPerDiver || 0,
    reelRemainingM: level.reelMetersPerDiver || 0,
    reelingActive: false,
    guidelineChains: [],
    localSiltDensity: 0,
    bubbles: [],
    bubbleTimer: 0,
    breath: {
      phase: 0.34, // starts near end of first inhale/hold so diver exhales soon after submerging
      state: 'hold', // 'inhale' | 'hold' | 'exhale' | 'rest'
      breathsPerMin: 10.5,
      intensity: 0.35,
      lungFill: 0.85,
      emitAccum: 0,
      exhaleCount: 0,
      inhaleCount: 0,
    },
    simTimeSec: 0,
    _wasSubmerged: (level.spawn?.y ?? 2) > 0.75,
  };
}

/**
 * Deterministic hull-breach surge wave (-1..+1) shared between physics and renderer.
 * Returns 0 during the calm lull window (|raw| <= 0.35) so divers can time clean crossings.
 */
export function computeSurgeWave(zone, timeSec = 0) {
  const period = Math.max(2.5, zone?.periodSec || 7.5);
  const phase = zone?.phase || 0;
  const raw = Math.sin((timeSec * Math.PI * 2) / period + phase);
  if (Math.abs(raw) <= 0.35) return 0;
  const sign = raw >= 0 ? 1 : -1;
  return sign * ((Math.abs(raw) - 0.35) / 0.65);
}

/**
 * Toggle equipped DPV underwater scooter cruise propulsion on/off.
 */
export function toggleDpvScooter(session) {
  if (!session?.dpv?.equipped || !session.diveState?.alive || session.surfaced) {
    return { ok: false, active: false, reason: 'unavailable' };
  }
  if (!session.dpv.active && (session.dpv.batteryPct || 0) <= 0.5) {
    return { ok: false, active: false, reason: 'empty' };
  }
  session.dpv.active = !session.dpv.active;
  if (!session.dpv.active) session.dpv.thrusting = false;
  if (session.diver) {
    session.diver.dpvActive = session.dpv.active;
    session.diver.dpvThrusting = session.dpv.thrusting;
  }
  return { ok: true, active: session.dpv.active, batteryPct: session.dpv.batteryPct };
}

/**
 * Emit a 360-degree Cave Sonar hydrophone pulse (28m range, 9s cooldown).
 * Maps rock-wall echo contours & highlights nearby relics, hatches, stage caches, markers & targets through darkness/silt.
 */
export function triggerSonarPing(session, callbacks = {}, { passive = false, rangeBoostM = 0 } = {}) {
  if (!session?.sonar || !session.diveState?.alive || session.surfaced) {
    return { ok: false, reason: 'unavailable' };
  }
  if (!passive && (session.sonar.cooldownSec || 0) > 0.05) {
    return { ok: false, reason: 'cooldown', remainingSec: session.sonar.cooldownSec };
  }

  const { level, diver } = session;
  const hasPassiveVisor = Boolean(session.rigPerf?.passiveSonar);
  const hasIntelCore = Boolean(session.intelBuffActive);
  const isUpgradedSonar = Boolean(session.sonar.equipped || hasPassiveVisor || hasIntelCore);
  const baseRadiusM = (isUpgradedSonar ? 28.0 : 16.0) + (Number(rangeBoostM) || 0);
  const maxRadiusM =
    baseRadiusM *
    (session.crewRole?.sonarRangeMult || 1.0) *
    (session.rigPerf?.sonarRangeMult || 1.0) *
    (session.rankProfile?.perks?.sonarRangeMult || 1.0) *
    (hasIntelCore ? (session.intelSonarMult || 1.25) : 1.0);
  const rayCount = passive ? 36 : (isUpgradedSonar ? 48 : 32);
  const wallHits = [];
  for (let i = 0; i < rayCount; i++) {
    const ang = (i / rayCount) * Math.PI * 2;
    const hit = castLightRay(level, diver.x, diver.y, ang, maxRadiusM, []);
    if (hit && hit.hitWall && hit.dist > 0.6 && hit.dist <= maxRadiusM) {
      wallHits.push({ x: hit.x, y: hit.y, dist: hit.dist });
    }
  }

  const contacts = [];
  const addContact = (x, y, kind, icon, label, extra = null) => {
    const dist = Math.hypot(x - diver.x, y - diver.y);
    if (dist <= maxRadiusM && dist >= 0.4) {
      contacts.push(extra ? { x, y, dist, kind, icon, label, ...extra } : { x, y, dist, kind, icon, label });
    }
  };
  // Built-in short-range ping & upgraded Cave Sonar both detect Sonar-Hidden Secret Lair Veils!
  if (revealSecretLairVeil(session, diver.x, diver.y, maxRadiusM, callbacks)) {
    const v = session.secretLair.spec.veil;
    const vDist = Math.hypot(v.x - diver.x, v.y - diver.y);
    contacts.push({ x: v.x, y: v.y, dist: vDist, kind: 'secret-veil', icon: '📡', label: v.label });
  }
  // Treasure Maps ping cleanly on upgraded sonar or Map-Tracking gear
  if (isUpgradedSonar || session.rigPerf?.mapSonarTrack) {
    for (const tm of session.treasureMaps || []) {
      if (!tm.claimed) {
        addContact(tm.x, tm.y, 'treasure-map', '🗺️', `MAP · ${tm.skillShort}`, {
          color: tm.color,
          skillIcon: tm.skillIcon,
        });
      }
    }
  }
  // Omniscanner / Predator-tracking sonar highlights live hostile predators & bosses!
  if (session.rigPerf?.sonarTrackPredators && session.secretLair) {
    for (const m of session.secretLair.minions || []) {
      if (m && m.alive) {
        addContact(m.x, m.y, 'predator', '⚠️', m.name || 'Predator', { color: '#fb7185' });
      }
    }
    const boss = session.secretLair.boss;
    if (boss && !boss.defeated) {
      addContact(boss.x, boss.y, 'predator', '💀', boss.name || 'Apex Boss', { color: '#ef4444' });
    }
  }
  if (isUpgradedSonar) {
    for (const c of level.collectibles || []) {
      if (!session.collectedIds?.has(c.id)) addContact(c.x, c.y, 'collectible', '💎', c.name);
    }
    for (const h of level.watertightHatches || []) {
      if (!session.openedHatchIds?.has(h.id)) addContact(h.x, h.y, 'hatch', '⚙️', h.label);
    }
    for (const st of level.stageCaches || []) {
      if (!session.claimedStageIds?.has(st.id)) addContact(st.x, st.y, 'stage', '⛽', st.label);
    }
    for (const a of level.lineAnchors || []) {
      if (!session.placedMarkerIds?.has(a.id)) addContact(a.x, a.y, 'marker', '📍', a.label);
    }
    if (level.recoveryTarget && !session.bodyRecovered) {
      addContact(level.recoveryTarget.x, level.recoveryTarget.y, 'recovery', '🎯', level.recoveryTarget.name);
    }
    if (session.encounters?.beacon && !session.encounters.beacon.claimed) {
      const bc = session.encounters.beacon;
      addContact(bc.x, bc.y, 'beacon', '📡', bc.label);
    }
    for (const gc of session.worldGearCaches || []) {
      if (!gc.opened) addContact(gc.x, gc.y, 'gear-cache', gc.icon || '📦', `GEAR CACHE · ${gc.itemName || gc.itemId}`);
    }
    for (const tc of session.treasureChests || []) {
      if (!tc.opened) {
        addContact(tc.x, tc.y, 'gear-cache', tc.isMapVault ? '👑' : '🧰', tc.name || 'SUNKEN TREASURE CHEST', {
          color: tc.beamColor || '#facc15',
        });
      }
    }
    // v142 Acoustic Hazard Echoes: tag shifting surge hatches, fragile percolation ceilings & thermoclines through silt
    if (session.hazards) {
      for (const sh of session.hazards.shiftingHatches || []) {
        addContact(sh.x, sh.y, 'shifting-hatch', '🚪', sh.label, { hatchRef: sh, radius: sh.radius });
      }
      for (const pz of session.hazards.percolationZones || []) {
        addContact(pz.x, pz.ceilY + 0.4, 'percolation', '🌫️', 'Fragile Ceiling', {
          ceilY: pz.ceilY,
          halfWidth: pz.halfWidth,
        });
      }
      for (const th of session.hazards.thermoclines || []) {
        addContact(th.x, th.y, 'thermocline', '❄️', `-${th.tempDropC}°C Thermocline`, {
          tempDropC: th.tempDropC,
          rx: th.rx,
          ry: th.ry,
        });
      }
    }
  }

  // Wide sonar sweep also charts nearby unexplored cells cleanly
  const newlyMapped = markExploredAround(
    session.exploreCells,
    session.exploredCells,
    diver.x,
    diver.y,
    isUpgradedSonar ? 12.0 : 6.0,
    session.exploredGrid
  );
  if (newlyMapped > 0 && session.exploreCells?.length > 0) {
    session.exploredPct = Math.round((session.exploredCells.size / session.exploreCells.length) * 100);
  }

  const pulse = {
    x: diver.x,
    y: diver.y,
    ageSec: 0,
    durationSec: passive ? 3.1 : (isUpgradedSonar ? 3.8 : 2.6),
    maxRadiusM,
    upgraded: isUpgradedSonar,
    passive: Boolean(passive),
    wallHits,
    contacts,
    summary: {
      collectibles: contacts.filter((c) => c.kind === 'collectible').length,
      hatches: contacts.filter((c) => c.kind === 'shifting-hatch' || c.kind === 'hatch').length,
      percolation: contacts.filter((c) => c.kind === 'percolation').length,
      thermoclines: contacts.filter((c) => c.kind === 'thermocline').length,
      secretVeil: contacts.some((c) => c.kind === 'secret-veil'),
    },
  };
  session.sonar.activePulse = pulse;
  if (!passive) {
    const baseCd = isUpgradedSonar ? (session.sonar.maxCooldownSec || 9.0) : 5.5;
    session.sonar.cooldownSec = baseCd * (session.sonar.cooldownMult || 1.0);
    callbacks.onSonarPing?.(pulse);
  }
  return { ok: true, pulse };
}

const RARITY_WEIGHT = { epic: 4, rare: 3, uncommon: 2, common: 1 };

/**
 * Trigger the underwater twin-strobe camera along the diver's torch/heading vector,
 * capturing visible wildlife, cave formations, or geothermal landmarks for the Field Guide.
 */
export function captureCameraPhoto(session, ecosystem = null, { knownIds = null } = {}, callbacks = {}) {
  if (!session?.camera || !session.diveState?.alive || session.surfaced) {
    return { ok: false, reason: 'unavailable' };
  }
  if ((session.camera.cooldownSec || 0) > 0.05) {
    return { ok: false, reason: 'cooldown', remainingSec: session.camera.cooldownSec };
  }

  const { level, diver } = session;
  const aimAng = Number.isFinite(diver.torchAngle) ? diver.torchAngle : (diver.angle || 0);
  const maxRangeM = 12.5;
  const halfConeRad = 0.86;
  const silt = session.localSiltDensity || 0;
  const candidates = [];

  const consider = (entryId, tx, ty, bonusStars = 0) => {
    const entry = getFieldGuideEntry(entryId);
    if (!entry) return;
    const dx = tx - diver.x;
    const dy = ty - diver.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.35 || dist > maxRangeM) return;
    const angTo = Math.atan2(dy, dx);
    let angDiff = Math.abs(angTo - aimAng);
    while (angDiff > Math.PI) angDiff = Math.abs(angDiff - Math.PI * 2);
    if (angDiff > halfConeRad) return;
    const ray = castLightRay(level, diver.x, diver.y, angTo, dist, []);
    if (ray && ray.hitWall && ray.dist < dist - 0.85) return;

    let q = 0;
    q += angDiff <= 0.34 ? 1.0 : angDiff <= 0.62 ? 0.6 : 0.2;
    q += dist >= 1.2 && dist <= 8.5 ? 1.0 : dist <= 11.0 ? 0.6 : 0.3;
    q += silt < 0.22 ? 1.0 : silt < 0.48 ? 0.5 : 0.15;
    const stars = Math.max(1, Math.min(3, Math.round(q) + (bonusStars || 0)));

    const isNewInGuide = knownIds instanceof Set ? !knownIds.has(entry.id) : false;
    const isNewThisDive = !session.camera.photographedIds.has(entry.id);
    const rarityW = RARITY_WEIGHT[entry.rarity] || 1;
    const priority =
      (isNewInGuide ? 1000 : 0) +
      (isNewThisDive ? 400 : 0) +
      rarityW * 80 +
      stars * 25 -
      dist * 3 -
      angDiff * 15;

    candidates.push({ entry, tx, ty, dist, stars, isNewInGuide, isNewThisDive, priority });
  };

  if (ecosystem) {
    for (const m of ecosystem.megafauna || []) {
      const fid = m.kind === 'manta' ? 'mantaray' : m.kind === 'beluga' ? 'whaleshark' : m.kind;
      consider(fid, m.x, m.y, m.behavior === 'escort' ? 1 : 0);
    }
    for (const d of ecosystem.denizens || []) {
      if ((d.emergence || 0) >= 0.4) {
        consider('grouper', d.x, d.y, d.state === 'curious' && d.emergence >= 0.72 ? 2 : 0);
      }
    }
    for (const t of ecosystem.turtles || []) consider('slider', t.x, t.y);
    for (const j of ecosystem.jellies || []) consider('jellyfish', j.x, j.y);
    for (const f of ecosystem.fish || []) {
      const id = f.kind === 'molly' ? 'cichlid' : f.kind;
      consider(id, f.x, f.y);
    }
    for (const r of ecosystem.remipedes || []) consider(r.kind, r.x, r.y);
    for (const a of ecosystem.anchored || []) {
      if (a.kind === 'seafan' || a.kind === 'rusticle' || a.kind === 'sodastraw' || a.kind === 'crystal') {
        consider(a.kind, a.x, a.y);
      }
    }
  }
  for (const v of level.geothermalVents || []) {
    consider('hydrovent', v.x, v.y - Math.min(3.5, (v.height || 10) * 0.3));
  }
  for (const c of level.collectibles || []) {
    if (c.kind === 'crystal' && !session.collectedIds?.has(c.id)) {
      consider('crystal', c.x, c.y);
    }
  }
  // Dynamic Pelagic & Rare Abyssal Visitors (Whale Sharks, Manta Rays, Oarfish, Coelacanth, Bioluminescent Blooms)
  if (Array.isArray(session.encounters?.visitors)) {
    for (const v of session.encounters.visitors) {
      const entryId =
        v.kind === 'whaleshark' || v.kind === 'mantaray' || v.kind === 'oarfish' || v.kind === 'coelacanth'
          ? v.kind
          : v.kind === 'biolum-swarm'
            ? 'biolume-bloom'
            : 'jellyfish';
      const entry = getFieldGuideEntry(entryId);
      if (!entry) continue;
      const dx = v.x - diver.x;
      const dy = v.y - diver.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.5 || dist > 19.5) continue;
      const angTo = Math.atan2(dy, dx);
      let angDiff = Math.abs(angTo - aimAng);
      while (angDiff > Math.PI) angDiff = Math.abs(angDiff - Math.PI * 2);
      if (angDiff > halfConeRad + 0.14) continue;
      const ray = castLightRay(level, diver.x, diver.y, angTo, dist, []);
      if (ray && ray.hitWall && ray.dist < dist - 1.2) continue;
      let q = 0;
      q += angDiff <= 0.38 ? 1.0 : angDiff <= 0.68 ? 0.65 : 0.25;
      q += dist <= 13.0 ? 1.0 : 0.6;
      q += silt < 0.25 ? 1.0 : 0.5;
      const stars = Math.max(1, Math.min(3, Math.round(q)));
      const isNewInGuide = knownIds instanceof Set ? !knownIds.has(entry.id) : false;
      const isNewThisDive = !session.camera.photographedIds.has(entry.id);
      const priority = (isNewInGuide ? 1200 : 0) + (isNewThisDive ? 500 : 0) + (RARITY_WEIGHT[entry.rarity] || 3) * 100 + stars * 25;
      candidates.push({ entry, tx: v.x, ty: v.y, dist, stars, isNewInGuide, isNewThisDive, priority });
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  const best = candidates[0] || null;

  let points = 0;
  let subject = null;
  let stars = 0;
  let isNewInGuide = false;
  let isNewThisDive = false;
  let depthM = Math.max(0, diver.y);

  if (best) {
    subject = best.entry;
    stars = best.stars;
    isNewInGuide = best.isNewInGuide;
    isNewThisDive = best.isNewThisDive;
    depthM = Math.max(0, best.ty);
    if (isNewThisDive) {
      session.camera.photographedIds.add(subject.id);
      const starMult = stars === 3 ? 1.0 : stars === 2 ? 0.8 : 0.6;
      const room = Math.max(0, MAX_PHOTO_BONUS - (session.camera.photoBonusScore || 0));
      points = Math.min(room, Math.round((subject.points || 60) * starMult));
      session.camera.photoBonusScore = (session.camera.photoBonusScore || 0) + points;
      callbacks.onWreckSync?.('photo', `${subject.id}:${stars}`);
    }
    session.camera.photoCount += 1;
    session.camera.photos.push({
      entryId: subject.id,
      name: subject.name,
      icon: subject.icon,
      stars,
      points,
      isNewInGuide,
      depthM: Math.round(depthM * 10) / 10,
    });
    if (points > 0 && Array.isArray(session.collectBursts)) {
      session.collectBursts.push({
        x: best.tx,
        y: best.ty,
        points,
        kind: 'photo',
        age: 0,
        duration: 1.4,
      });
    }
  }

  const flash = {
    x: diver.x,
    y: diver.y,
    angle: aimAng,
    targetX: best ? best.tx : null,
    targetY: best ? best.ty : null,
    subject,
    stars,
    isNewInGuide,
    points,
    ageSec: 0,
    durationSec: 0.72,
  };
  session.camera.activeFlash = flash;
  session.camera.cooldownSec = session.camera.maxCooldownSec || 1.25;
  const result = { ok: true, flash, subject, stars, isNewInGuide, isNewThisDive, points, depthM };
  callbacks.onCameraSnap?.(result);
  return result;
}

/**
 * Create dynamic underwater encounters for a dive session:
 * - Shifting thermocline / halocline visibility banks
 * - An optional open-water Survey / Distress Beacon mini-objective (+180 pts, +18 bar pony reserve & 15m sonar sweep)
 * - Periodic rare pelagic visitors (Whale Sharks & Manta Rays on ocean wrecks; Bioluminescent Swarms in deep caves)
 */
export function createDynamicEncounters(level) {
  const segs = Array.isArray(level?.segments) ? level.segments : [];
  const spawnX = level?.spawn?.x ?? 0;
  const spawnY = level?.spawn?.y ?? 2;
  const exitX = level?.exitZone?.x ?? spawnX;
  const exitY = level?.exitZone?.y ?? 2;

  // Deterministic pseudo-random helper keyed by level id
  let seed = 2166136261;
  const idStr = String(level?.id || 'dive');
  for (let i = 0; i < idStr.length; i++) {
    seed ^= idStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. Shifting Visibility / Thermocline Haze Banks (2-3 spaced wide chambers)
  const candidates = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.secretLair) continue; // Keep secret boss lair separate from procedural fog/beacon spawns
    const mx = (s.ax + s.bx) * 0.5;
    const my = (s.ay + s.by) * 0.5;
    const minR = Math.min(s.ra || 2, s.rb || 2);
    if (my >= 10 && minR >= 2.5 && evaluateCaveSDF(level, mx, my) < -1.5) {
      candidates.push({ x: mx, y: my, r: minR });
    }
  }
  const fogBanks = [];
  const wantBanks = Math.min(3, Math.max(1, Math.floor(candidates.length / 4)));
  for (let i = 0; i < candidates.length && fogBanks.length < wantBanks; i++) {
    const pickIdx = Math.floor(((i + 0.5) / Math.max(1, wantBanks)) * candidates.length);
    const c = candidates[Math.min(candidates.length - 1, pickIdx)];
    if (!c) continue;
    if (fogBanks.some((f) => Math.hypot(f.baseX - c.x, f.baseY - c.y) < 18)) continue;
    fogBanks.push({
      id: `fog_${fogBanks.length + 1}`,
      baseX: c.x,
      baseY: c.y,
      x: c.x,
      y: c.y,
      radiusX: Math.min(9.5, Math.max(4.8, c.r * 1.9)),
      radiusY: Math.min(4.8, Math.max(2.6, c.r * 0.95)),
      driftAmpX: 2.2 + nextRand() * 2.4,
      driftAmpY: 0.7 + nextRand() * 0.9,
      driftSpeed: 0.16 + nextRand() * 0.14,
      phase: nextRand() * Math.PI * 2,
      density: 0.32 + nextRand() * 0.14,
      tint: level?.isWreck ? 'ocean' : 'halocline',
    });
  }

  // 2. Optional Mid-Dive Survey / Emergency Distress Beacon in open water away from spawn/exit
  let beacon = null;
  let bestBeaconScore = -Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const dSpawn = Math.hypot(c.x - spawnX, c.y - spawnY);
    const dExit = Math.hypot(c.x - exitX, c.y - exitY);
    if (dSpawn < 18 || dExit < 16 || c.y < 14) continue;
    const score = Math.min(dSpawn, dExit) + c.r * 2.5 + nextRand() * 14;
    if (score > bestBeaconScore) {
      bestBeaconScore = score;
      beacon = {
        id: 'survey_beacon',
        x: c.x,
        y: c.y,
        label: level?.isWreck ? 'Distress Transponder' : 'Lost Survey Beacon',
        points: MAX_ENCOUNTER_BONUS,
        claimed: false,
        pingPhase: nextRand() * Math.PI * 2,
      };
    }
  }

  const isOceanWreck = Boolean(level?.isWreck && level?.theme?.id !== 'superior-memorial-wreck');
  return {
    fogBanks,
    beacon,
    visitors: [],
    isOceanWreck,
    nextVisitorInSec: isOceanWreck ? 12 + nextRand() * 8 : 16 + nextRand() * 10,
    visitorCount: 0,
    inFogBank: false,
    fogDensity: 0,
    fogWarnCooldown: 0,
    encounterBonusScore: 0,
  };
}

/**
 * Claim the optional Survey / Distress Beacon (+180 bonus pts, +18 bar reserve pony & 15m sonar map burst).
 */
export function claimSurveyBeacon(session, callbacks = {}) {
  const bc = session?.encounters?.beacon;
  if (!bc || bc.claimed) return { ok: false };
  bc.claimed = true;
  const pts = Math.min(MAX_ENCOUNTER_BONUS, bc.points || MAX_ENCOUNTER_BONUS);
  session.encounters.encounterBonusScore = Math.min(
    MAX_ENCOUNTER_BONUS,
    (session.encounters.encounterBonusScore || 0) + pts
  );
  // Purposeful Supply Beacon rewards: +30b Air (up to 215b), +35% DPV, +25% Shield & live 30m scan (v341)
  const reward = applySurveyBeaconRewards(session, bc, {
    receiveGasFn: receiveGasIntoState,
    mirrorUnifiedAirFn: mirrorUnifiedAirTanks,
    triggerSonarFn: (s, cb) => triggerSonarPing(s, cb, { passive: true, rangeBoostM: 10 }),
    callbacks,
  });
  const addedBar = reward.addedBar;
  // Wide 18m acoustic telemetry sweep reveals surrounding passages on the Sonar Minimap
  const newlyMapped = markExploredAround(
    session.exploreCells,
    session.exploredCells,
    bc.x,
    bc.y,
    18.0,
    session.exploredGrid
  );
  if (newlyMapped > 0 && session.exploreCells?.length > 0) {
    session.exploredPct = Math.round((session.exploredCells.size / session.exploreCells.length) * 100);
  }
  if (Array.isArray(session.collectBursts)) {
    session.collectBursts.push({
      x: bc.x,
      y: bc.y,
      points: pts,
      kind: 'beacon',
      age: 0,
      duration: 1.6,
    });
  }
  callbacks.onBeaconClaimed?.(bc, addedBar);
  if (session.mechFx) recordMechanicalEvent(session.mechFx, 'claim-beacon', { x: bc.x, y: bc.y, targetId: bc.id });
  callbacks.onWreckSync?.('beacon', bc.id || 'beacon');
  const gasTxt = addedBar >= 1 ? `+${addedBar}b Air` : 'Air Full';
  const dpvTxt = reward.dpvAddedPct > 0 ? ` · +${reward.dpvAddedPct}% DPV` : '';
  const scanTxt = reward.revealedChests > 0 ? ` · ${reward.revealedChests} chest${reward.revealedChests > 1 ? 's' : ''} pinged` : ' · 30m Sonar Scan';
  callbacks.onToast?.(`📡 Supply Beacon claimed! ${gasTxt}${dpvTxt}${scanTxt}`, 3.6);
  return { ok: true, beacon: bc, points: pts, ...reward };
}

/**
 * Spawn a passing Whale Shark, Manta Ray, or Bioluminescent Swarm near the diver cleanly in open water.
 */
export function spawnDynamicVisitor(session, kindOverride = null, callbacks = {}) {
  const enc = session?.encounters;
  const { level, diver } = session || {};
  if (!enc || !level || !diver) return null;

  const isOcean = enc.isOceanWreck;
  const isDeep = (diver.y || 0) >= 20;
  let autoKind;
  if (isOcean) {
    const oceanCycle = ['mantaray', 'whaleshark', 'oarfish'];
    autoKind = oceanCycle[enc.visitorCount % oceanCycle.length];
  } else if (isDeep) {
    const deepCycle = ['coelacanth', 'biolum-swarm', 'oarfish'];
    autoKind = deepCycle[enc.visitorCount % deepCycle.length];
  } else {
    autoKind = 'biolum-swarm';
  }
  const kind = kindOverride || autoKind;
  const dir = enc.visitorCount % 2 === 0 ? 1 : -1;

  let startX = diver.x - dir * (kind === 'biolum-swarm' || kind === 'coelacanth' ? 11 : 20);
  let startY = isOcean
    ? Math.max(7.5, Math.min((level.wreckDeckY || 42) - 4, diver.y - 2.5))
    : Math.max(12, diver.y - 0.8);

  // For cave visitors, verify an open-water spot near the diver
  if (!isOcean) {
    if (evaluateCaveSDF(level, diver.x + dir * 6, diver.y) < -1.0) {
      startX = diver.x + dir * 6;
      startY = diver.y;
    } else if (evaluateCaveSDF(level, diver.x, diver.y) < -1.0) {
      startX = diver.x - dir * 3;
      startY = diver.y;
    } else {
      return null;
    }
  }

  const speed =
    kind === 'whaleshark' ? 1.45 :
    kind === 'mantaray' ? 1.85 :
    kind === 'oarfish' ? 1.15 :
    kind === 'coelacanth' ? 0.58 : 0.65;
  const visitor = {
    id: `vis_${enc.visitorCount + 1}`,
    kind,
    x: startX,
    y: startY,
    vx: dir * speed,
    vy: 0,
    dir,
    size:
      kind === 'whaleshark' ? 5.8 :
      kind === 'oarfish' ? 4.4 :
      kind === 'mantaray' ? 2.6 :
      kind === 'coelacanth' ? 1.65 : 1.9,
    phase: enc.visitorCount * 1.9,
    ageSec: 0,
    durationSec: kind === 'biolum-swarm' ? 22 : 26,
  };
  enc.visitors.push(visitor);
  enc.visitorCount += 1;
  callbacks.onEncounterSpawn?.(visitor);
  if (kind === 'whaleshark') {
    callbacks.onToast?.('🐋 Rare sighting! A Whale Shark is gliding nearby — snap it with [C]!', 3.6);
  } else if (kind === 'mantaray') {
    callbacks.onToast?.('🦅 Oceanic Manta Ray sweeping past the wreck — press [C] to photograph!', 3.4);
  } else if (kind === 'oarfish') {
    callbacks.onToast?.('🐉 Rare Abyssal Sighting! Giant Oarfish ribboning through the deep — photograph [C]!', 4.0);
  } else if (kind === 'coelacanth') {
    callbacks.onToast?.('🐟 Living Fossil Sighting! Abyssal Coelacanth hovering nearby — press [C] to log!', 4.0);
  } else {
    callbacks.onToast?.('✨ Bioluminescent comb-jelly bloom pulsing through the cavern — snap it with [C]!', 3.2);
  }
  return visitor;
}

function stepDynamicEncounters(session, dt, callbacks = {}) {
  const enc = session?.encounters;
  if (!enc) return;
  const { diver, simTimeSec } = session;

  // 1. Drift shifting visibility / thermocline haze banks & sample local density
  if (enc.fogWarnCooldown > 0) enc.fogWarnCooldown -= dt;
  let fogDensity = 0;
  for (let i = 0; i < enc.fogBanks.length; i++) {
    const fb = enc.fogBanks[i];
    fb.x = fb.baseX + Math.sin(simTimeSec * fb.driftSpeed + fb.phase) * fb.driftAmpX;
    fb.y = fb.baseY + Math.cos(simTimeSec * fb.driftSpeed * 0.72 + fb.phase) * fb.driftAmpY;
    const nx = (diver.x - fb.x) / fb.radiusX;
    const ny = (diver.y - fb.y) / fb.radiusY;
    const d2 = nx * nx + ny * ny;
    if (d2 < 1) {
      const local = (1 - Math.sqrt(d2)) * fb.density;
      if (local > fogDensity) fogDensity = local;
    }
  }
  const wasInFog = enc.inFogBank;
  enc.fogDensity = fogDensity;
  enc.inFogBank = fogDensity >= 0.08;
  if (enc.inFogBank && !wasInFog && enc.fogWarnCooldown <= 0) {
    enc.fogWarnCooldown = 28;
    callbacks.onToast?.('🌫️ Drifting thermocline haze — watch trim & sonar map!', 2.6);
  }

  // 2. Advance & spawn rare passing visitors (Whale Sharks, Manta Rays, Bioluminescent Swarms) with SDF rock avoidance
  const level = session.level;
  for (let i = enc.visitors.length - 1; i >= 0; i--) {
    const v = enc.visitors[i];
    v.ageSec += dt;
    const nextX = v.x + v.vx * dt;
    const nextY = Math.max(2.5, v.y + Math.sin(simTimeSec * (v.kind === 'mantaray' ? 1.6 : 0.9) + v.phase) * 0.22 * dt);
    const clearance = v.kind === 'biolum-swarm' ? -0.6 : -1.4;
    const lookX = nextX + Math.sign(v.vx || v.dir || 1) * (v.kind === 'biolum-swarm' ? 1.0 : 2.2);
    if (!level || (evaluateCaveSDF(level, nextX, nextY) < clearance && evaluateCaveSDF(level, lookX, nextY) < clearance * 0.6)) {
      v.x = nextX;
      v.y = nextY;
    } else if (level && evaluateCaveSDF(level, nextX, Math.max(2.5, nextY - 1.5)) < clearance) {
      // Gently rise over reef/superstructure obstacle
      v.x = nextX;
      v.y = Math.max(2.5, v.y - 1.2 * dt);
    } else {
      // Turn gracefully away from rock wall & fade out cleanly instead of ever clipping through rock!
      v.vx = -v.vx;
      v.dir = Math.sign(v.vx) || 1;
      v.ageSec = Math.max(v.ageSec, v.durationSec - 2.2);
    }
    if (v.ageSec >= v.durationSec) {
      enc.visitors.splice(i, 1);
    }
  }
  if (diver.y >= 6.0 && enc.visitors.length === 0) {
    enc.nextVisitorInSec -= dt;
    if (enc.nextVisitorInSec <= 0) {
      const spawned = spawnDynamicVisitor(session, null, callbacks);
      enc.nextVisitorInSec = spawned ? (enc.isOceanWreck ? 36 : 40) : 10;
    }
  }

  // 3. Survey / Distress Beacon pulse & close-range auto-salvage
  const bc = enc.beacon;
  if (bc && !bc.claimed) {
    bc.pingPhase = (bc.pingPhase + dt * 2.2) % (Math.PI * 2);
    if (Math.hypot(diver.x - bc.x, diver.y - bc.y) <= 1.65) {
      claimSurveyBeacon(session, callbacks);
    }
  }
}

const MAX_BIO_WAKE = 88;

/**
 * Stir shimmering bioluminescent plankton / dinoflagellate fin-wake particles behind moving divers
 * in deep caves, shipwrecks, and glacial caverns (v119).
 */
function stepBioWake(session, dt, peers = null) {
  if (!session || !Array.isArray(session.bioWake)) return;
  const wake = session.bioWake;
  const drag = Math.pow(0.28, dt);
  for (let i = wake.length - 1; i >= 0; i--) {
    const p = wake[i];
    p.age += dt;
    if (p.age >= p.life) {
      wake.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= drag;
    p.vy = p.vy * drag - (p.rising ? 0.32 : 0.04) * dt;
  }

  const level = session.level;
  const weather = session.weather;
  const isBiolumSite = Boolean(level?.theme?.bioluminescent || weather?.forceBiolum);
  const defaultMinDepth = weather?.forceBiolum ? 1.4 : isBiolumSite ? 4.5 : level?.isWreck ? 15.0 : 11.5;
  const hueBase = weather?.forceBiolum ? 186 : isBiolumSite ? 172 : level?.isWreck ? 192 : 184;
  const tNow = session.simTimeSec || 0;

  const emitFromDiver = (d, rateMult = 1.0) => {
    if (!d) return;
    const gearWake = d.livery ? resolveGearWakeProfile(d.livery) : null;
    const effMinDepth = gearWake?.active ? Math.min(defaultMinDepth, gearWake.minDepth) : defaultMinDepth;
    if (d.y < effMinDepth) return;
    const spd = Math.hypot(d.vx || 0, d.vy || 0);
    if (spd < (gearWake?.isSetAura ? 0.32 : 0.48)) return;
    const ang = Number.isFinite(d.angle) ? d.angle : 0;
    const finX = d.x - Math.cos(ang) * 0.85;
    const finY = d.y - Math.sin(ang) * 0.85;
    const count = spd > 2.6 || d.dpvThrusting || gearWake?.isSetAura ? 2 : 1;
    for (let k = 0; k < count; k++) {
      if (wake.length >= MAX_BIO_WAKE) wake.shift();
      const spread = (Math.random() - 0.5) * 0.45;
      const jitter = (Math.random() - 0.5) * 0.6;
      let pHue = hueBase + (Math.random() - 0.5) * 34;
      if (gearWake?.active) {
        pHue = gearWake.prism
          ? ((tNow * 130 + k * 75 + Math.random() * 45) % 360)
          : (Math.random() < 0.55 ? gearWake.hueA : gearWake.hueB) + (Math.random() - 0.5) * 18;
      }
      wake.push({
        x: finX + (Math.random() - 0.5) * 0.36,
        y: finY + (Math.random() - 0.5) * 0.36,
        vx: -Math.cos(ang + spread) * (0.45 + spd * 0.18) * rateMult + jitter * 0.25,
        vy: -Math.sin(ang + spread) * (0.45 + spd * 0.18) * rateMult + jitter * 0.25 - (gearWake?.rising ? 0.24 : 0),
        age: 0,
        life: (gearWake?.isSetAura ? 1.35 : 1.15) + Math.random() * 1.05,
        size: (gearWake?.isSetAura ? 0.056 : 0.045) + Math.random() * 0.055,
        hue: pHue,
        rising: Boolean(gearWake?.rising),
        phase: Math.random() * Math.PI * 2,
      });
    }
  };

  session._bioWakeAccum = (session._bioWakeAccum || 0) + dt;
  const interval = weather?.forceBiolum ? 0.042 : isBiolumSite ? 0.055 : 0.095;
  if (session._bioWakeAccum >= interval) {
    session._bioWakeAccum = 0;
    emitFromDiver(session.diver, 1.0);
    if (Array.isArray(peers)) {
      for (let i = 0; i < peers.length; i++) {
        const peer = peers[i];
        if (peer && peer.alive !== false && !peer.surfaced) {
          emitFromDiver(peer, 0.85);
        }
      }
    }
  }
}

/**
 * Advance & spawn expanding surface meniscus fin-kick & splash ripple rings (v124).
 */
export function stepSurfaceRipples(session, dt, peers = null) {
  if (!session || !Array.isArray(session.surfaceRipples)) return;
  const ripples = session.surfaceRipples;

  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.age += dt;
    const t = r.age / Math.max(0.2, r.life);
    if (t >= 1) {
      ripples.splice(i, 1);
      continue;
    }
    r.radius = r.startR + (r.maxR - r.startR) * (1 - Math.pow(1 - t, 2.1));
  }

  const spawnNearSurface = (d, scale = 1.0) => {
    if (!d || ripples.length >= 24) return;
    if (d.y < -0.4 || d.y > 3.6) return;
    const spd = Math.hypot(d.vx || 0, d.vy || 0);
    const nearTop = d.y < 1.15;
    if (spd < 0.35 && !nearTop) return;
    const depthAtten = Math.max(0.25, 1 - Math.max(0, d.y) / 3.8);
    const tailOffset = d.y > 0.7 ? -Math.cos(d.angle || 0) * 0.75 : 0;
    ripples.push({
      x: d.x + tailOffset + (Math.random() - 0.5) * 0.35,
      startR: 0.25,
      radius: 0.25,
      maxR: (1.8 + Math.min(2.4, spd * 0.65)) * depthAtten * scale,
      age: 0,
      life: 1.35 + depthAtten * 0.85,
      intensity: Math.min(1, (0.45 + spd * 0.22) * depthAtten * scale),
    });
  };

  session._rippleAccum = (session._rippleAccum || 0) + dt;
  if (session._rippleAccum >= 0.26) {
    session._rippleAccum = 0;
    spawnNearSurface(session.diver, 1.0);
    if (Array.isArray(peers)) {
      for (let i = 0; i < peers.length; i++) {
        const p = peers[i];
        if (p && p.alive !== false && !p.surfaced) spawnNearSurface(p, 0.85);
      }
    }
    // Storm raindrop impact ripples on open water surface (v137)
    if (session.weather?.precip === 'rain' && ripples.length < 24 && session.diver && session.diver.y < 14) {
      const basins = session.level?.openBasins || [];
      if (basins.length > 0) {
        const b = basins[Math.floor(Math.random() * basins.length)];
        const rx = b.xMin + Math.random() * Math.max(2, b.xMax - b.xMin);
        ripples.push({
          x: rx,
          startR: 0.14,
          radius: 0.14,
          maxR: 0.95 + Math.random() * 0.9,
          age: 0,
          life: 0.85 + Math.random() * 0.45,
          intensity: 0.55,
        });
      }
    }
  }
}

/**
 * Smoothly interpolates a compact PB ghost track [[t10, x10, y10, a10], ...] at timeSec.
 * Returns null if track is empty or finished.
 */
export function sampleGhostPose(track, timeSec) {
  if (!Array.isArray(track) || track.length < 2) return null;
  const t10 = Math.max(0, timeSec * 10);
  const last = track[track.length - 1];
  if (t10 >= last[0]) {
    if (t10 > last[0] + 60) return null; // Fade out 6s after PB surfaced
    return { x: last[1] / 10, y: last[2] / 10, angle: last[3] / 10, finished: true };
  }
  // Binary search for bracketing frames
  let lo = 0;
  let hi = track.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (track[mid][0] <= t10) lo = mid;
    else hi = mid;
  }
  const a = track[lo];
  const b = track[hi];
  const span = Math.max(1, b[0] - a[0]);
  const f = Math.min(1, Math.max(0, (t10 - a[0]) / span));
  const angA = a[3] / 10;
  const angB = b[3] / 10;
  let dAng = angB - angA;
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  return {
    x: (a[1] + (b[1] - a[1]) * f) / 10,
    y: (a[2] + (b[2] - a[2]) * f) / 10,
    angle: angA + dAng * f,
    finished: false,
  };
}

/**
 * Synthesizes a smooth par-time reference pacer ghost track along a level's guideline or
 * checkpoint route so players with Ghost Mode enabled always have a live pacer to race
 * until they record their own Personal Best run on that site.
 */
export function buildParGhostTrack(level) {
  if (!level || !level.spawn) return null;
  const rawPts = [];
  const pushPt = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (rawPts.length > 0) {
      const prev = rawPts[rawPts.length - 1];
      if (Math.hypot(x - prev.x, y - prev.y) < 0.6) return;
    }
    rawPts.push({ x, y });
  };

  pushPt(level.spawn.x, level.spawn.y);
  if (Array.isArray(level.guideline) && level.guideline.length >= 2) {
    for (const pt of level.guideline) {
      if (Array.isArray(pt)) pushPt(pt[0], pt[1]);
      else if (pt) pushPt(pt.x, pt.y);
    }
  } else if (Array.isArray(level.checkpoints) && level.checkpoints.length > 0) {
    for (const cp of level.checkpoints) {
      pushPt(cp.x, cp.y);
    }
    if (level.recoveryTarget) {
      pushPt(level.recoveryTarget.x, level.recoveryTarget.y);
    }
  }
  if (level.exitZone) {
    pushPt(level.exitZone.x, level.exitZone.y);
  }
  if (rawPts.length < 2) return null;

  let totalDist = 0;
  const cumDist = [0];
  for (let i = 1; i < rawPts.length; i++) {
    totalDist += Math.hypot(rawPts[i].x - rawPts[i - 1].x, rawPts[i].y - rawPts[i - 1].y);
    cumDist.push(totalDist);
  }
  if (totalDist < 1) return null;

  const parSec = Math.max(45, Number(level.parTimeSec) || Math.round(totalDist / 1.35));
  const track = [];
  for (let i = 0; i < rawPts.length; i++) {
    const p = rawPts[i];
    const next = rawPts[Math.min(rawPts.length - 1, i + 1)];
    const prev = rawPts[Math.max(0, i - 1)];
    const ang = Math.atan2(next.y - prev.y, next.x - prev.x);
    const tSec = (cumDist[i] / totalDist) * parSec;
    track.push([
      Math.round(tSec * 10),
      Math.round(p.x * 10),
      Math.round(p.y * 10),
      Math.round(ang * 10),
    ]);
  }
  return track;
}

/**
 * Pulse an emissive acoustic locator beam & minimap reticle toward a co-op teammate.
 */
export function triggerBuddyLocatePing(session, peer, callbacks = {}) {
  if (!session || !peer) return { ok: false };
  const ping = {
    targetId: peer.id || '',
    targetName: peer.name || 'Buddy',
    x: Number(peer.x) || 0,
    y: Number(peer.y) || 0,
    timer: 4.6,
    duration: 4.6,
  };
  session.buddyPing = ping;
  callbacks.onBuddyPing?.(ping);
  callbacks.onWreckSync?.('buddy-ping', ping.targetId || ping.targetName);
  const distM = Math.round(Math.hypot(ping.x - (session.diver?.x || 0), ping.y - (session.diver?.y || 0)));
  callbacks.onToast?.(`📡 Pinging ${ping.targetName} (${distM}m · ${Math.max(0, Math.round(ping.y))}m depth)`, 2.4);
  return { ok: true, ping };
}

/**
 * Push a temporary glowing octo-hose transfer stream between donor & recipient divers.
 */
export function pushAirShareBeam(
  session,
  { peerId = '', peerName = 'Buddy', fromSelf = true, gasId = 'EAN32', amountBar = 25 } = {}
) {
  if (!session) return null;
  if (!Array.isArray(session.airShareBeams)) session.airShareBeams = [];
  const beam = {
    peerId,
    peerName,
    fromSelf: Boolean(fromSelf),
    gasId,
    amountBar: Math.round(Number(amountBar) || 25),
    timer: 2.6,
    duration: 2.6,
  };
  session.airShareBeams.push(beam);
  if (session.airShareBeams.length > 6) session.airShareBeams.shift();
  return beam;
}

/**
 * Passively sample co-op buddy depth profiles every ~2.5s for side-by-side debrief comparison.
 */
export function recordPeerDepthProfiles(session, peers, simTimeSec = 0) {
  if (!session || !Array.isArray(peers) || peers.length === 0) return;
  if (!(session.peerProfiles instanceof Map)) session.peerProfiles = new Map();
  const t = Math.max(0, Number(simTimeSec) || 0);
  const lastAt = Number.isFinite(session._lastPeerProfileSampleAt) ? session._lastPeerProfileSampleAt : -99;
  const due = t - lastAt >= 2.5;
  let sampledAny = false;
  for (let i = 0; i < peers.length; i++) {
    const p = peers[i];
    if (!p) continue;
    const pid = p.id || p.name || `peer_${i}`;
    let rec = session.peerProfiles.get(pid);
    if (!rec) {
      rec = { id: pid, name: p.name || 'Buddy', points: [] };
      session.peerProfiles.set(pid, rec);
    } else if (p.name) {
      rec.name = p.name;
    }
    if (!due && rec.points.length > 0) continue;
    if (rec.points.length >= 300) continue;
    const d = Math.max(0, Number((p.depthM ?? p.y ?? 0).toFixed(1)));
    rec.points.push({
      t: Number(t.toFixed(1)),
      d,
      gas: p.gasId || 'EAN32',
    });
    sampledAny = true;
  }
  if (sampledAny && due) {
    session._lastPeerProfileSampleAt = t;
  }
}

/**
 * Applies a remote co-op buddy's action (hatch, snag, marker, shared beacon, shared wildlife photo, buddy ping) to local state.
 */
export function applyPeerWreckAction(session, msg, callbacks = {}) {
  if (!session || !msg || !msg.actionKind || !msg.targetId) return false;
  const by = msg.by || 'Buddy';
  if (msg.actionKind === 'chest') {
    const chest = Array.isArray(session.treasureChests) ? session.treasureChests.find((c) => c && c.id === msg.targetId) : null;
    if (!chest || chest.opened) return false;
    chest.opened = true;
    chest.openedAt = session.simTimeSec || 0;
    callbacks.onToast?.(`🧰 ${by} opened ${chest.name || 'Sunken Chest'}!`, 2.4, { critical: true });
    return true;
  }
  if (msg.actionKind === 'cache') {
    const gc = Array.isArray(session.worldGearCaches) ? session.worldGearCaches.find((c) => c && c.id === msg.targetId) : null;
    if (!gc || gc.opened) return false;
    gc.opened = true;
    gc.openedAt = session.simTimeSec || 0;
    callbacks.onToast?.(`📦 ${by} unlocked ${gc.itemName || 'Gear Cache'}!`, 2.4, { critical: true });
    return true;
  }
  if (msg.actionKind === 'relay') {
    const relay = Array.isArray(session.powerRelays) ? session.powerRelays.find((r) => r && r.id === msg.targetId) : null;
    if (!relay || relay.active) return false;
    relay.active = true;
    session.relayBonusScore = (session.relayBonusScore || 0) + (relay.points || POWER_RELAY_BONUS_PTS);
    callbacks.onPowerRelay?.(relay, relay.points || POWER_RELAY_BONUS_PTS);
    callbacks.onToast?.(`⚡ ${by} restored ${relay.label}! Emergency floodlights online!`, 2.8);
    return true;
  }
  if (msg.actionKind === 'valve') {
    if (!session.equalizedHatchIds) session.equalizedHatchIds = new Set();
    if (session.equalizedHatchIds.has(msg.targetId)) return false;
    session.equalizedHatchIds.add(msg.targetId);
    const hatch = session.level?.watertightHatches?.find((h) => h.id === msg.targetId);
    if (session.mechFx && hatch) {
      recordMechanicalEvent(session.mechFx, 'valve-equalize', {
        x: hatch.x + (hatch.radius || 1.9) * 0.62,
        y: hatch.y - (hatch.radius || 1.9) * 0.62,
        targetId: hatch.id,
      });
    }
    callbacks.onValveEqualize?.(hatch);
    callbacks.onToast?.(`🔧 ${by} equalized pressure on ${hatch?.label || 'Bulkhead'}!`, 2.4);
    return true;
  }
  if (msg.actionKind === 'hatch') {
    if (session.openedHatchIds.has(msg.targetId)) return false;
    session.openedHatchIds.add(msg.targetId);
    session.equalizedHatchIds?.add(msg.targetId);
    if (session.crankingHatchId === msg.targetId) {
      session.crankingHatchId = null;
      session.crankingHatchProgress = 0;
    }
    const hatch = session.level?.watertightHatches?.find((h) => h.id === msg.targetId);
    if (session.mechFx && hatch) {
      recordMechanicalEvent(session.mechFx, 'hatch-open', {
        x: hatch.x,
        y: hatch.y,
        radius: hatch.radius || 1.9,
        targetId: hatch.id,
      });
    }
    session.hatchBonusScore = (session.hatchBonusScore || 0) + (hatch?.bonusPoints || 150);
    callbacks.onHatchOpen?.(hatch);
    callbacks.onToast?.(`🔓 ${by} unsealed ${hatch?.label || 'Watertight Hatch'}!`, 2.6);
    return true;
  }
  if (msg.actionKind === 'snag') {
    if (session.cutSnagIds.has(msg.targetId)) return false;
    session.cutSnagIds.add(msg.targetId);
    const snIdx = session.level?.snagZones?.findIndex((s, i) => (s.id || `snag_${i}`) === msg.targetId);
    if (snIdx === session.activeSnagIndex) {
      session.activeSnagIndex = -1;
      session.diveState.panicLevel = Math.max(0, (session.diveState.panicLevel || 0) - 0.25);
    }
    const snag = snIdx >= 0 ? session.level.snagZones[snIdx] : null;
    callbacks.onLineCut?.(snag);
    callbacks.onToast?.(`✂️ ${by} cut ${snag?.label || 'line snag'} clear!`, 2.6);
    return true;
  }
  if (msg.actionKind === 'marker') {
    if (session.placedMarkerIds?.has(msg.targetId)) return false;
    if (!session.placedMarkerIds) session.placedMarkerIds = new Set();
    session.placedMarkerIds.add(msg.targetId);
    const anchor = session.level?.lineAnchors?.find((a) => a.id === msg.targetId);
    const bonusM = anchor?.reelBonusM || 0;
    if (bonusM > 0 && session.reelMaxMeters > 0) {
      session.reelMaxMeters += bonusM;
      session.reelRemainingM += bonusM;
    }
    callbacks.onMarkerPlaced?.(anchor);
    const bonusTxt = bonusM > 0 && session.reelMaxMeters > 0 ? ` (+${bonusM}m team spool!)` : '';
    callbacks.onToast?.(`🪢 ${by} tagged ${anchor?.label || 'cave junction marker'}${bonusTxt}`, 2.6);
    return true;
  }
  if (msg.actionKind === 'beacon') {
    const bc = session.encounters?.beacon;
    if (!bc || bc.claimed) return false;
    bc.claimed = true;
    const pts = Math.min(MAX_ENCOUNTER_BONUS, bc.points || MAX_ENCOUNTER_BONUS);
    session.encounters.encounterBonusScore = Math.min(
      MAX_ENCOUNTER_BONUS,
      (session.encounters.encounterBonusScore || 0) + pts
    );
    let addedBar = 0;
    const activeGas = session.diveState?.activeGasId;
    if (activeGas && session.diveState?.tanks?.[activeGas]?.bar < 185) {
      addedBar = receiveGasIntoState(session.diveState, activeGas, 18);
    }
    const newlyMapped = markExploredAround(
      session.exploreCells,
      session.exploredCells,
      bc.x,
      bc.y,
      15.0,
      session.exploredGrid
    );
    if (newlyMapped > 0 && session.exploreCells?.length > 0) {
      session.exploredPct = Math.round((session.exploredCells.size / session.exploreCells.length) * 100);
    }
    callbacks.onBeaconClaimed?.(bc, addedBar);
    const gasTxt = addedBar >= 1 ? ` · +${Math.round(addedBar)}b reserve` : '';
    callbacks.onToast?.(`📡 ${by} salvaged the Survey Beacon! (+${pts} crew pts${gasTxt})`, 3.4);
    return true;
  }
  if (msg.actionKind === 'photo') {
    const [entryId, starsRaw] = String(msg.targetId).split(':');
    const entry = getFieldGuideEntry(entryId);
    if (!entry || !session.camera) return false;
    if (session.camera.photographedIds.has(entry.id)) return false;
    session.camera.photographedIds.add(entry.id);
    const stars = Math.max(1, Math.min(3, Number(starsRaw) || 2));
    const starMult = stars === 3 ? 1.0 : stars === 2 ? 0.8 : 0.6;
    const room = Math.max(0, MAX_PHOTO_BONUS - (session.camera.photoBonusScore || 0));
    const crewPts = Math.min(room, Math.round((entry.points || 60) * starMult * 0.5));
    session.camera.photoBonusScore = (session.camera.photoBonusScore || 0) + crewPts;
    const starStr = '★'.repeat(stars);
    callbacks.onToast?.(
      `📷 ${by} photographed ${entry.icon} ${entry.name} ${starStr}${crewPts > 0 ? ` (+${crewPts} crew bonus!)` : ''}`,
      3.0
    );
    return true;
  }
  if (msg.actionKind === 'buddy-ping') {
    callbacks.onBuddyPing?.({ targetId: msg.playerId || '', targetName: by, incoming: true });
    callbacks.onToast?.(`📡 ${by} pinged your locator!`, 2.2);
    return true;
  }
  if (msg.actionKind === 'stage-drop') {
    const parts = String(msg.targetId || '').split('|');
    const [stageId, gasId, xStr, yStr, barStr] = parts;
    if (!stageId || !gasId) return false;
    if (!Array.isArray(session.droppedStages)) session.droppedStages = [];
    if (session.droppedStages.some((s) => s.id === stageId)) return false;
    const sx = Number(xStr);
    const sy = Number(yStr);
    const bar = Math.max(10, Math.min(120, Math.round(Number(barStr) || 45)));
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) return false;
    const mix = session.diveState?.mixes?.[gasId];
    session.droppedStages.push({
      id: stageId,
      x: sx,
      y: sy,
      gasId,
      gasName: mix?.name || gasId,
      shortLabel: mix?.shortLabel || gasId,
      color: mix?.color || '#38bdf8',
      bar,
      ownerName: by,
      isLocal: false,
    });
    callbacks.onToast?.(`🛢 ${by} clipped a ${bar}b ${mix?.name || gasId} stage bottle at ${Math.max(0, Math.round(sy))}m!`, 2.8);
    return true;
  }
  if (msg.actionKind === 'stage-draw') {
    return applyRemoteStageDraw(session, msg.targetId, by, callbacks);
  }
  if (msg.actionKind === 'stage-pick') {
    if (!Array.isArray(session.droppedStages)) return false;
    const idx = session.droppedStages.findIndex((s) => s.id === msg.targetId);
    if (idx < 0) return false;
    const [removed] = session.droppedStages.splice(idx, 1);
    if (removed?.isLocal) session.spareStageDropped = false;
    callbacks.onToast?.(`🛢 ${by} picked up ${removed?.gasName || 'stage'} bottle.`, 2.2);
    return true;
  }
  return false;
}

const STAGE_DROP_BAR = 45;
const STAGE_MIN_RESERVE_BAR = 75;
const STAGE_EFFICIENCY_BONUS_BAR = 5;

/**
 * Physically clip an AL80 stage bottle at the diver's current coordinates for exit bailout.
 * Transfers 45 bar from the active cylinder (requires >= 75 bar) and reduces swim drag (+6% speed).
 */
export function dropStageTank(session, callbacks = {}) {
  if (!session || !session.diveState?.alive || session.surfaced) {
    return { ok: false, reason: 'inactive' };
  }
  if (session.spareStageDropped) {
    callbacks.onToast?.('🛢 Stage bottle already clipped on the line — swim back & press [E] to retrieve it!', 2.4);
    return { ok: false, reason: 'already-dropped' };
  }
  const { diveState, diver } = session;
  const gasId = diveState.activeGasId || 'EAN32';
  const tank = diveState.tanks?.[gasId];
  const mix = diveState.mixes?.[gasId];
  if (!tank || tank.bar < STAGE_MIN_RESERVE_BAR) {
    const have = Math.round(tank?.bar || 0);
    callbacks.onToast?.(
      `⚠️ Need at least ${STAGE_MIN_RESERVE_BAR} bar in ${mix?.name || gasId} to stage a bottle (currently ${have}b).`,
      2.6
    );
    return { ok: false, reason: 'low-gas', bar: have };
  }
  if ((diver.y || 0) < 1.2) {
    callbacks.onToast?.('🛢 Submerge below 1.5m before clipping a stage cylinder.', 2.0);
    return { ok: false, reason: 'surface' };
  }

  const startBar = mix?.startBar || 200;
  tank.bar = Math.max(0, Math.round((tank.bar - STAGE_DROP_BAR) * 10) / 10);
  if (Number.isFinite(tank.maxLiters) && tank.maxLiters > 0) {
    tank.litersRemaining = Math.max(0, (tank.bar / startBar) * tank.maxLiters);
  }
  mirrorUnifiedAirTanks(session, gasId);
  const stageId = `stg_${Math.round((session.simTimeSec || 0) * 10)}_${Math.floor(Math.random() * 9000 + 1000)}`;
  const stage = {
    id: stageId,
    x: Math.round(diver.x * 100) / 100,
    y: Math.round(diver.y * 100) / 100,
    gasId,
    gasName: mix?.name || gasId,
    shortLabel: mix?.shortLabel || gasId,
    color: mix?.color || '#38bdf8',
    bar: STAGE_DROP_BAR,
    ownerName: diver.name || 'Diver',
    isLocal: true,
  };
  if (!Array.isArray(session.droppedStages)) session.droppedStages = [];
  session.droppedStages.push(stage);
  session.spareStageDropped = true;

  if (Array.isArray(session.bubbles)) {
    for (let k = 0; k < 7; k++) {
      spawnExhaustBubble(
        session.bubbles,
        stage.x + (Math.random() - 0.5) * 0.45,
        stage.y + (Math.random() - 0.5) * 0.35,
        (Math.random() - 0.5) * 0.7,
        -0.55 - Math.random() * 0.6,
        { primary: k < 3, intensity: 0.65, depthM: stage.y }
      );
    }
  }

  const encoded = `${stage.id}|${stage.gasId}|${stage.x.toFixed(1)}|${stage.y.toFixed(1)}|${stage.bar}`;
  if (session.mechFx) recordMechanicalEvent(session.mechFx, 'drop-stage', { x: stage.x, y: stage.y, targetId: stage.id });
  callbacks.onWreckSync?.('stage-drop', encoded);
  callbacks.onStageDrop?.(stage);
  callbacks.onToast?.(
    `🛢 Staged ${stage.bar}b ${stage.gasName} bottle at ${Math.max(0, Math.round(stage.y))}m (+6% streamlined speed)!`,
    3.0
  );
  return { ok: true, stage };
}

/**
 * Retrieve a previously clipped physical stage bottle (own or buddy's) within 2.8m.
 */
export function retrieveStageTank(session, stageId = null, callbacks = {}) {
  if (!session || !session.diveState?.alive || !Array.isArray(session.droppedStages) || session.droppedStages.length === 0) {
    return { ok: false, reason: 'none' };
  }
  const { diver, diveState } = session;
  let idx = -1;
  if (stageId) {
    idx = session.droppedStages.findIndex((s) => s.id === stageId);
  } else {
    let bestD = 2.85;
    for (let i = 0; i < session.droppedStages.length; i++) {
      const s = session.droppedStages[i];
      const d = Math.hypot(diver.x - s.x, diver.y - s.y);
      if (d <= bestD) {
        bestD = d;
        idx = i;
      }
    }
  }
  if (idx < 0) return { ok: false, reason: 'out-of-range' };
  const stage = session.droppedStages[idx];
  if (Math.hypot(diver.x - stage.x, diver.y - stage.y) > 3.1) {
    return { ok: false, reason: 'out-of-range' };
  }
  const totalFill = (stage.bar || STAGE_DROP_BAR) + STAGE_EFFICIENCY_BONUS_BAR;
  const targetGasId = session.autoRegulateGas ? (diveState.activeGasId || 'EAN32') : stage.gasId;
  const added = receiveGasIntoState(diveState, targetGasId, totalFill);
  mirrorUnifiedAirTanks(session, targetGasId);
  session.droppedStages.splice(idx, 1);
  if (stage.isLocal) session.spareStageDropped = false;
  if (session.mechFx) recordMechanicalEvent(session.mechFx, 'retrieve-stage', { x: stage.x, y: stage.y, targetId: stage.id });

  if (Array.isArray(session.bubbles)) {
    for (let k = 0; k < 8; k++) {
      spawnExhaustBubble(
        session.bubbles,
        stage.x + (Math.random() - 0.5) * 0.5,
        stage.y + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.8,
        -0.65 - Math.random() * 0.7,
        { primary: k < 4, intensity: 0.75, depthM: stage.y }
      );
    }
  }
  callbacks.onWreckSync?.('stage-pick', stage.id);
  callbacks.onStageRefill?.(stage, added);
  callbacks.onToast?.(
    `🛢 Retrieved ${stage.gasName} stage bottle (+${Math.round(added)} bar recovered)!`,
    2.8
  );
  return { ok: true, stage, addedBar: added };
}

export const EMERGENCY_DRILL_KINDS = ['mask-flood', 'torch-fail', 'free-flow'];
const DRILL_POINTS_EACH = 200;

/**
 * Trigger an authentic mid-dive technical emergency drill (`mask-flood`, `torch-fail`, or `free-flow`).
 */
export function triggerEmergencyDrill(session, requestedKind = null, callbacks = {}) {
  if (!session?.drills || !session.diveState?.alive || session.surfaced) {
    return { ok: false, reason: 'inactive' };
  }
  if (session.drills.active) {
    return { ok: false, reason: 'already-active', active: session.drills.active };
  }
  let kind = EMERGENCY_DRILL_KINDS.includes(requestedKind) ? requestedKind : null;
  if (!kind) {
    const unseen = EMERGENCY_DRILL_KINDS.filter((k) => {
      if (k === 'torch-fail' && session.drills.backupTorchActive) return false;
      return !session.drills.history.includes(k);
    });
    const pool = unseen.length > 0
      ? unseen
      : EMERGENCY_DRILL_KINDS.filter((k) => !(k === 'torch-fail' && session.drills.backupTorchActive));
    kind = pool[Math.floor(Math.random() * pool.length)] || 'mask-flood';
  }
  const drill = {
    kind,
    elapsedSec: 0,
    severity: kind === 'mask-flood' ? 0.3 : 1.0,
    hissAccum: 0,
  };
  session.drills.active = drill;
  session.drills.history.push(kind);
  callbacks.onDrillStart?.(drill);
  callbacks.onAlarm?.('warn');
  if (kind === 'mask-flood') {
    callbacks.onToast?.('🫧 MASK FLOODING! Stay calm — press [E] / Clear Mask to purge water!', 3.6);
  } else if (kind === 'torch-fail') {
    callbacks.onToast?.('🔦 PRIMARY LIGHT FAILING! Press [L] or [E] to deploy your Backup Torch!', 3.6);
  } else if (kind === 'free-flow') {
    callbacks.onToast?.('🔧 REGULATOR FREE-FLOW (3× gas burn)! Press [E] to feather valve or switch gas [1/2/3]!', 3.8);
  }
  return { ok: true, drill };
}

/**
 * Resolve an active emergency failure drill and award +200 Emergency Mastery points (up to MAX_DRILL_BONUS).
 */
export function resolveEmergencyDrill(session, expectedKind = null, callbacks = {}) {
  const active = session?.drills?.active;
  if (!active || !session.diveState?.alive) {
    return { ok: false, reason: 'none' };
  }
  if (expectedKind && active.kind !== expectedKind) {
    return { ok: false, reason: 'mismatch' };
  }
  const resolvedKind = active.kind;
  session.drills.active = null;
  session.drills.cooldownSec = 32 + Math.random() * 18;
  session.drills.completedCount = (session.drills.completedCount || 0) + 1;
  const room = Math.max(0, MAX_DRILL_BONUS - (session.drills.bonusScore || 0));
  const points = Math.min(room, DRILL_POINTS_EACH);
  session.drills.bonusScore = (session.drills.bonusScore || 0) + points;

  const { diver, diveState, bubbles } = session;
  diveState.panicLevel = Math.max(0, (diveState.panicLevel || 0) - 0.2);
  diveState.heartRateBpm = Math.max(70, (diveState.heartRateBpm || 84) - 10);

  if (resolvedKind === 'mask-flood') {
    if (Array.isArray(bubbles)) {
      for (let k = 0; k < 14; k++) {
        spawnExhaustBubble(
          bubbles,
          diver.x + Math.cos(diver.angle) * 0.45 + (Math.random() - 0.5) * 0.3,
          diver.y + Math.sin(diver.angle) * 0.35,
          (Math.random() - 0.5) * 1.1,
          -0.9 - Math.random() * 1.1,
          { primary: k < 7, intensity: 1.0, depthM: diver.y }
        );
      }
    }
    callbacks.onMaskPurge?.();
    callbacks.onToast?.(`🫧 Mask purged crystal clear! (+${points} Emergency Mastery)`, 3.0);
  } else if (resolvedKind === 'torch-fail') {
    session.drills.backupTorchActive = true;
    diver.torchOn = true;
    diver.backupTorchActive = true;
    callbacks.onDrillClear?.(resolvedKind, points);
    callbacks.onToast?.(`🔦 Backup halogen torch deployed! (+${points} Emergency Mastery)`, 3.0);
  } else if (resolvedKind === 'free-flow') {
    callbacks.onDrillClear?.(resolvedKind, points);
    callbacks.onToast?.(`🔧 Regulator free-flow isolated! (+${points} Emergency Mastery)`, 3.0);
  }
  if (session.mechFx) {
    const fxKind =
      resolvedKind === 'mask-flood'
        ? 'mask-purge'
        : resolvedKind === 'free-flow'
          ? 'free-flow-shutoff'
          : 'drill-clear';
    recordMechanicalEvent(session.mechFx, fxKind, {
      x: diver.x,
      y: diver.y,
      angle: diver.angle || 0,
    });
  }
  return { ok: true, kind: resolvedKind, points, totalBonus: session.drills.bonusScore };
}

/**
 * Trigger tactile working-arm + 2nd-stage regulator purge bubble FX when switching breathing gas (v151).
 */
export function recordGasSwitchFx(session, gasId = 'EAN32') {
  if (!session?.mechFx || !session?.diver) return;
  recordMechanicalEvent(session.mechFx, 'gas-switch', {
    x: session.diver.x,
    y: session.diver.y,
    angle: session.diver.angle || 0,
    gasId,
  });
}

/**
 * Advance active emergency failure drills & trigger cooldowns during stepDiveSession.
 */
export function stepEmergencyDrills(session, dt, callbacks = {}) {
  const drills = session?.drills;
  if (!drills || !session.diveState?.alive || session.surfaced) return;
  const { diver, diveState, bubbles } = session;
  diver.backupTorchActive = Boolean(drills.backupTorchActive);

  if (drills.active) {
    const active = drills.active;
    active.elapsedSec += dt;
    if (active.kind === 'mask-flood') {
      active.severity = Math.min(1, 0.3 + active.elapsedSec / 3.2);
      diveState.heartRateBpm = Math.min(175, (diveState.heartRateBpm || 74) + dt * 4.2);
      diveState.panicLevel = Math.min(1, (diveState.panicLevel || 0) + dt * 0.045);
    } else if (active.kind === 'torch-fail') {
      diveState.heartRateBpm = Math.min(175, (diveState.heartRateBpm || 74) + dt * 3.8);
      diveState.panicLevel = Math.min(1, (diveState.panicLevel || 0) + dt * 0.04);
    } else if (active.kind === 'free-flow') {
      diveState.heartRateBpm = Math.min(180, (diveState.heartRateBpm || 76) + dt * 5.2);
      diveState.panicLevel = Math.min(1, (diveState.panicLevel || 0) + dt * 0.055);
      active.hissAccum = (active.hissAccum || 0) + dt;
      if (active.hissAccum >= 0.42) {
        active.hissAccum = 0;
        callbacks.onFreeFlowHiss?.();
      }
      if (Array.isArray(bubbles) && Math.random() < dt * 24) {
        spawnExhaustBubble(
          bubbles,
          diver.x + Math.cos(diver.angle) * 0.42,
          diver.y + Math.sin(diver.angle) * 0.32,
          (Math.random() - 0.5) * 1.2,
          -1.1 - Math.random() * 1.2,
          { primary: true, intensity: 1.15, depthM: diver.y }
        );
      }
    }
    return;
  }

  if (!drills.enabled) return;
  if ((drills.completedCount || 0) >= 3) return;
  if ((diver.y || 0) < 7.0 || session.activeSnagIndex >= 0 || (diveState.panicLevel || 0) > 0.65) return;

  drills.cooldownSec = Math.max(0, (drills.cooldownSec ?? 22) - dt);
  if (drills.cooldownSec <= 0) {
    triggerEmergencyDrill(session, null, callbacks);
  }
}

/**
 * Triggers the active contextual cave or shipwreck action:
 * 1) Slice free from a tangled fishing net / abandoned cave line trap (self or co-op buddy!)
 * 2) Crank open a sealed watertight bulkhead hatch (shipwrecks)
 * 3) Top up gas from a clipped staged bailout / deco cylinder cache (caves)
 * 4) Clip a glowing directional cave arrow & recover jump-spool line at an unlined junction (caves)
 * 5) Clip onto or unclip from the open-water shot line (shipwrecks)
 */
/**
 * Crack open a discoverable Sunken Treasure Chest and award rolled loot (v220).
 * Supports rare/very-rare RNG Chase Gear drops as well as instant gas, DPV & gold salvage jackpots.
 */
export function openTreasureChest(session, chest, callbacks = {}, { rng = Math.random } = {}) {
  if (!session || !chest || chest.opened) return null;
  chest.opened = true;
  chest.openedAt = session.simTimeSec || 0;
  const isFirstChestEver = Boolean(session.isFirstDive && !session._firstChestAwarded);
  const drop = rollTreasureChestLoot({
    foundGearMap: session.foundGearMap,
    tuningCtx: session.rigTuningCtx,
    rigPerf: session.rigPerf,
    dryStreak: session.chestDryStreak || 0,
    hasDpv: Boolean(session.dpv?.equipped),
    isFirstChestEver,
    skillFocus: chest.skillFocus || null,
    chestTier: chest.chestTier || 'brass',
    isMapVault: Boolean(chest.isMapVault),
    siteIndex: session.siteIndex,
    rng,
  });
  if (isFirstChestEver) session._firstChestAwarded = true;
  chest.drop = drop;
  chest.beamColor = drop.beamColor || '#facc15';
  resolveTreasureBeaconOnChestOpen(session, chest.id);
  if (drop.kind === 'gear') {
    session.chestDryStreak = 0;
    if (session.foundGearMap && drop.gearKey) {
      session.foundGearMap[drop.gearKey] = { foundAt: Date.now(), siteId: session.level?.id || '' };
    }
  } else {
    session.chestDryStreak = (session.chestDryStreak || 0) + 1;
  }

  const pts = drop.points || 300;
  session.chestBonusScore = (session.chestBonusScore || 0) + pts;
  if (drop.gasBonusBar > 0 && session.diveState?.tanks) {
    const activeGas = session.diveState.activeGasId || 'EAN32';
    receiveGasIntoState(session.diveState, activeGas, drop.gasBonusBar);
  }
  if (drop.dpvBatteryBonus > 0 && session.dpv?.equipped) {
    session.dpv.batteryPct = Math.min(100, (session.dpv.batteryPct || 0) + drop.dpvBatteryBonus);
  }
  if (drop.calmHr && session.diveState) {
    session.diveState.panicLevel = Math.max(0, (session.diveState.panicLevel || 0) - 0.35);
    session.diveState.heartRateBpm = Math.max(66, (session.diveState.heartRateBpm || 80) - 24);
  }
  // v230 Big Chest Opening Moment: camera punch & scaled pressurized bubble/glint eruption!
  const tierShake = drop.tier === 'legendary' ? 0.55 : drop.tier === 'mythic' ? 0.36 : drop.tier === 'epic' ? 0.22 : 0.12;
  if (session.cameraShake !== undefined) {
    session.cameraShake = Math.max(session.cameraShake || 0, tierShake);
  }
  if (Array.isArray(session.collectBursts)) {
    session.collectBursts.push({
      x: chest.x,
      y: chest.y,
      points: pts,
      kind: 'treasure-chest',
      tier: drop.tier || 'rare',
      age: 0,
      duration: drop.tier === 'legendary' ? 3.2 : drop.tier === 'mythic' ? 2.6 : 2.1,
    });
  }
  if (Array.isArray(session.bubbles)) {
    const bubbleCount = drop.tier === 'legendary' ? 32 : drop.tier === 'mythic' ? 24 : 16;
    for (let k = 0; k < bubbleCount; k++) {
      spawnExhaustBubble(
        session.bubbles,
        chest.x + (Math.random() - 0.5) * 1.1,
        chest.y - 0.1,
        (Math.random() - 0.5) * 2.2,
        -1.0 - Math.random() * 1.6,
        { primary: k < Math.floor(bubbleCount * 0.6), intensity: 1.0, depthM: chest.y }
      );
    }
  }
  recordDiveHighlight(session, {
    kind: 'moment',
    icon: drop.icon || '🧰',
    label: drop.kind === 'gear' ? `Chest Relic: ${drop.name}` : `Treasure: ${drop.name}`,
    depthM: Math.max(0, chest.y),
  });
  callbacks.onTreasureChestOpened?.(chest, drop);
  return drop;
}

/**
 * Claim a discovered Waterproof Treasure Map mid-dive, activating an unmistakable
 * Skill-Targeted Sonar Beacon pointing straight to its linked Vault Chest (v230).
 */
export function collectTreasureMap(session, map, callbacks = {}) {
  if (!session || !map || map.claimed) return null;
  const beacon = claimTreasureMap(session, map);
  if (!beacon) return null;
  session.chestBonusScore = (session.chestBonusScore || 0) + 150;
  if (Array.isArray(session.collectBursts)) {
    session.collectBursts.push({
      x: map.x,
      y: map.y,
      points: 150,
      kind: 'treasure-map',
      age: 0,
      duration: 2.0,
    });
  }
  const distM = Math.round(Math.hypot(beacon.x - session.diver.x, beacon.y - session.diver.y));
  recordDiveHighlight(session, {
    kind: 'moment',
    icon: '🗺️',
    label: `Treasure Map: ${beacon.skillIcon} ${beacon.skillLabel}`,
    depthM: Math.max(0, map.y),
  });
  callbacks.onToast?.(
    `🗺️ TREASURE MAP FOUND · ${beacon.skillIcon} ${beacon.skillLabel} — Sonar Beacon locked (${distM}m away)!`,
    5.2
  );
  callbacks.onTreasureMapFound?.(map, beacon);
  return beacon;
}

export function triggerWreckAction(session, callbacks = {}) {
  if (!session || !session.level || session.diveState?.alive === false) {
    return { handled: false, kind: null };
  }
  const { level, diver, diveState, siltClouds, bubbles } = session;

  // 1. Priority 1: Slice free from active fishing-net / abandoned cave-line snag (self or tangled co-op buddy!)
  const snagIdx = session.activeSnagIndex >= 0 ? session.activeSnagIndex : session.buddySnagIndex;
  if (snagIdx >= 0 && Array.isArray(level.snagZones)) {
    const isBuddyRescue = session.activeSnagIndex < 0 && session.buddySnagIndex >= 0;
    const snag = level.snagZones[snagIdx];
    if (snag) {
      const snagKey = snag.id || `snag_${snagIdx}`;
      session.cutSnagIds.add(snagKey);
      session.activeSnagIndex = -1;
      session.buddySnagIndex = -1;
      diveState.panicLevel = Math.max(0, (diveState.panicLevel || 0) - 0.28);
      diveState.heartRateBpm = Math.max(72, (diveState.heartRateBpm || 80) - 14);
      if (session.mechFx) {
        recordMechanicalEvent(session.mechFx, 'cut-net', {
          x: snag.x,
          y: snag.y,
          targetId: snagKey,
          angle: Math.atan2(snag.y - diver.y, snag.x - diver.x),
          isLineTrap: snag.kind === 'linetrap',
        });
      }
      callbacks.onLineCut?.(snag);
      callbacks.onWreckSync?.('snag', snagKey);
      const snagTitle = snag.label || (snag.kind === 'linetrap' ? 'tangled cave line' : 'net snag');
      callbacks.onToast?.(
        isBuddyRescue
          ? `✂️ Cut ${session.buddySnagName || 'your buddy'} free from ${snagTitle}!`
          : `✂️ Cut free from ${snagTitle}! Path cleared.`,
        2.6
      );
      return { handled: true, kind: 'cut-net', targetId: snagKey, buddyRescue: isBuddyRescue };
    }
  }

  // 1a. Priority 1a: Hidden Sonar Secret Lair interactions & Co-op Armory Muster (v332)
  if (session.secretLair) {
    if (getCoopBossMusterPrompt(session, callbacks?.peers)) {
      return executeCoopBossMuster(session, callbacks);
    }
    const lairAct = handleSecretLairInteract(session, callbacks);
    if (lairAct.handled) return { ...lairAct, ok: true };
  }

  // 1b. Priority 1b: Resolve active technical emergency drill (Mask Flood / Primary Torch Fail / Regulator Free-Flow)
  if (session.drills?.active) {
    const res = resolveEmergencyDrill(session, null, callbacks);
    if (res.ok) {
      return { handled: true, kind: `drill-${res.kind}`, drillKind: res.kind, points: res.points };
    }
  }

  // 1c. Priority 1c: Hardcore AI Squad Leadership, Rescue Tow, Snag Cut & Emergency Gas Share (v157)
  if (Array.isArray(session.aiSquad) && session.aiSquad.length > 0) {
    let bestBuddy = null;
    let bestMode = '';
    let bestDist = 4.6;
    for (let i = 0; i < session.aiSquad.length; i++) {
      const b = session.aiSquad[i];
      if (!b || b.surfaced) continue;
      const d = Math.hypot(diver.x - b.x, diver.y - b.y);
      if (b.alive === false && !b.rescued && !b.rescuedBy && !session.rescueTargetId && d <= 3.6) {
        bestBuddy = b;
        bestMode = 'tow';
        bestDist = d;
        break;
      }
      if (b.alive !== false && b.issue) {
        const reach = b.issue.kind === 'snagged' || b.issue.kind === 'low-gas' ? 3.8 : 4.6;
        if (d <= reach && d < bestDist) {
          bestBuddy = b;
          bestMode = b.issue.kind === 'low-gas' ? 'share-gas' : 'assist';
          bestDist = d;
        }
      }
    }
    if (bestBuddy) {
      if (bestMode === 'tow' && callbacks.onAttachBuddyTow) {
        const ok = callbacks.onAttachBuddyTow(bestBuddy);
        if (ok) return { handled: true, kind: 'ai-tow', targetId: bestBuddy.id };
      } else if (bestMode === 'share-gas' && callbacks.onShareGasWithBuddy) {
        const ok = callbacks.onShareGasWithBuddy(bestBuddy);
        if (ok) return { handled: true, kind: 'ai-share-gas', targetId: bestBuddy.id };
      } else if (bestMode === 'assist' && callbacks.onAssistAiBuddy) {
        const ok = callbacks.onAssistAiBuddy(bestBuddy);
        if (ok) return { handled: true, kind: `ai-assist-${bestBuddy.issue?.kind || 'lead'}`, targetId: bestBuddy.id };
      }
    }
  }

  // 2. Priority 2: Crank open a nearby sealed watertight bulkhead hatch (shipwrecks)
  if (Array.isArray(level.watertightHatches)) {
    for (let i = 0; i < level.watertightHatches.length; i++) {
      const hatch = level.watertightHatches[i];
      if (!hatch || session.openedHatchIds.has(hatch.id)) continue;
      const dist = Math.hypot(diver.x - hatch.x, diver.y - hatch.y);
      const reach = (hatch.radius || 2.0) + 2.5;
      if (dist <= reach) {
        if (!session.equalizedHatchIds) session.equalizedHatchIds = new Set();
        // Step 1 on deep pressurized shipwreck bulkheads (>=62m): bleed ΔP pressure valve before cranking!
        if (isHatchPressurized(level, hatch) && !session.equalizedHatchIds.has(hatch.id)) {
          session.equalizedHatchIds.add(hatch.id);
          if (Array.isArray(bubbles)) {
            for (let k = 0; k < 14; k++) {
              spawnExhaustBubble(
                bubbles,
                hatch.x + (Math.random() - 0.5) * 0.6,
                hatch.y + (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 1.4,
                -1.0 - Math.random() * 1.1,
                0.08 + Math.random() * 0.08
              );
            }
          }
          if (session.mechFx) {
            const hr = hatch.radius || 1.9;
            recordMechanicalEvent(session.mechFx, 'valve-equalize', {
              x: hatch.x + hr * 0.62,
              y: hatch.y - hr * 0.62,
              targetId: hatch.id,
              angle: -Math.PI * 0.25,
            });
          }
          callbacks.onValveEqualize?.(hatch);
          callbacks.onWreckSync?.('valve', hatch.id);
          callbacks.onToast?.(`🔧 Pressure equalized on ${hatch.label || 'Bulkhead'} — press [E] again to crank open!`, 2.6);
          return { handled: true, kind: 'equalize-valve', targetId: hatch.id };
        }
        if (session.crankingHatchId !== hatch.id) {
          session.crankingHatchId = hatch.id;
          session.crankingHatchProgress = Math.max(0.18, session.crankingHatchProgress || 0);
          session.crankTickAccum = 0;
          callbacks.onHatchCrank?.(session.crankingHatchProgress, hatch);
          callbacks.onToast?.(`⚙️ Cranking ${hatch.label || 'Watertight Hatch'}... hold steady!`, 2.0);
        } else {
          // Repeated taps boost cranking speed!
          session.crankingHatchProgress = Math.min(1, session.crankingHatchProgress + 0.24);
          callbacks.onHatchCrank?.(session.crankingHatchProgress, hatch);
        }
        if (session.crankingHatchProgress >= 1) {
          _completeHatchOpen(session, hatch, callbacks, siltClouds, bubbles);
        }
        return { handled: true, kind: 'open-hatch', targetId: hatch.id };
      }
    }
  }

  // 3. Priority 3: Strategic Pressurized Stage Equalization (partial sip, save remaining bar for exit)
  const stageAct = startOrToggleStageEqualize(session, callbacks);
  if (stageAct.handled) {
    return stageAct;
  }

  // 3b. Priority 3b: Retrieve a player-clipped physical stage bottle (own or co-op buddy's)
  if (Array.isArray(session.droppedStages) && session.droppedStages.length > 0) {
    const res = retrieveStageTank(session, null, callbacks);
    if (res.ok) {
      return {
        handled: true,
        kind: 'retrieve-stage',
        targetId: res.stage.id,
        gasId: res.stage.gasId,
        addedBar: res.addedBar,
      };
    }
  }

  // 4. Priority 4: Clip a glowing directional cave arrow & collect jump-spool line at an unlined junction
  if (Array.isArray(level.lineAnchors)) {
    if (!session.placedMarkerIds) session.placedMarkerIds = new Set();
    for (let i = 0; i < level.lineAnchors.length; i++) {
      const anchor = level.lineAnchors[i];
      if (!anchor || session.placedMarkerIds.has(anchor.id)) continue;
      const dist = Math.hypot(diver.x - anchor.x, diver.y - anchor.y);
      if (dist <= 3.6) {
        session.placedMarkerIds.add(anchor.id);
        const bonusM = anchor.reelBonusM || 40;
        session.reelRemainingM = (session.reelRemainingM || 0) + bonusM;
        session.reelMaxMeters = (session.reelMaxMeters || 0) + bonusM;
        callbacks.onMarkerPlaced?.(anchor, bonusM);
        if (session.mechFx) {
          recordMechanicalEvent(session.mechFx, 'place-marker', { x: anchor.x, y: anchor.y, targetId: anchor.id });
        }
        callbacks.onWreckSync?.('marker', anchor.id);
        callbacks.onToast?.(`🪢 Tagged ${anchor.label} & clipped +${bonusM}m jump spool!`, 3.0);
        return { handled: true, kind: 'place-marker', targetId: anchor.id, reelBonusM: bonusM };
      }
    }
  }

  // 4b. Priority 4b: Salvage optional mid-dive Survey / Distress Beacon
  if (session.encounters?.beacon && !session.encounters.beacon.claimed) {
    const bc = session.encounters.beacon;
    if (Math.hypot(diver.x - bc.x, diver.y - bc.y) <= 4.0) {
      const res = claimSurveyBeacon(session, callbacks);
      if (res.ok) {
        return { handled: true, kind: 'claim-beacon', targetId: bc.id, points: res.points, addedBar: res.addedBar };
      }
    }
  }

  // 5a. Priority 5a: Restore Emergency Hull Power Relay (Living Shipwrecks / Flooded Mines, v162)
  if (Array.isArray(session.powerRelays) && session.powerRelays.length > 0) {
    const relayRes = activatePowerRelay(session, null, callbacks);
    if (relayRes.ok) {
      return { handled: true, kind: 'power-relay', targetId: relayRes.relay.id, points: relayRes.points };
    }
  }

  // 5b. Priority 5b: Recover Acoustic Black Box / Lost Hydro-Probe (v159)
  if (session.blackBox && !session.blackBox.recovered) {
    const bbDist = Math.hypot(diver.x - session.blackBox.x, diver.y - session.blackBox.y);
    if (bbDist <= 3.8) {
      const bbRes = recoverBlackBox(session, callbacks);
      if (bbRes.ok) {
        return { handled: true, kind: 'recover-blackbox', targetId: bbRes.blackBox.id, points: bbRes.points };
      }
    }
  }

  // 5b.5. Claim a nearby Waterproof Treasure Map ([E] or mobile interact button) (v230)
  if (Array.isArray(session.treasureMaps) && session.treasureMaps.length > 0) {
    for (let i = 0; i < session.treasureMaps.length; i++) {
      const tm = session.treasureMaps[i];
      if (!tm || tm.claimed) continue;
      if (Math.hypot(diver.x - tm.x, diver.y - tm.y) <= 3.6) {
        const beacon = collectTreasureMap(session, tm, callbacks);
        return { handled: true, kind: 'treasure-map', targetId: tm.id, beacon };
      }
    }
  }

  // 5c. Priority 5c: Open a nearby discoverable Sunken Treasure Chest ([E] or mobile interact button)
  if (Array.isArray(session.treasureChests) && session.treasureChests.length > 0) {
    for (let i = 0; i < session.treasureChests.length; i++) {
      const tc = session.treasureChests[i];
      if (!tc || tc.opened) continue;
      if (Math.hypot(diver.x - tc.x, diver.y - tc.y) <= 3.8) {
        const drop = openTreasureChest(session, tc, callbacks);
        return { handled: true, kind: 'treasure-chest', targetId: tc.id, drop };
      }
    }
  }

  // 5d. Priority 5d: Clip onto / unclip from the open-water shot line (shipwrecks)
  if (level.shotLine) {
    if (session.clippedToShotLine) {
      session.clippedToShotLine = false;
      if (session.mechFx) recordMechanicalEvent(session.mechFx, 'unclip-line', { x: diver.x, y: diver.y });
      callbacks.onClipLine?.(false);
      callbacks.onToast?.('🔓 Unclipped from shot line — free swimming.', 1.8);
      return { handled: true, kind: 'unclip-line' };
    }
    const shotX = level.shotLine.x ?? level.spawn?.x ?? 0;
    const shotBottom = level.shotLine.bottomY ?? level.wreckDeckY ?? 40;
    if (Math.abs(diver.x - shotX) <= 5.0 && diver.y >= 1.8 && diver.y <= shotBottom - 0.8) {
      session.clippedToShotLine = true;
      if (session.mechFx) recordMechanicalEvent(session.mechFx, 'clip-line', { x: shotX, y: diver.y });
      callbacks.onClipLine?.(true);
      callbacks.onToast?.('⚓ Clipped to shot line! Hold Down to zip-descend or Up for steady ascent.', 2.8);
      return { handled: true, kind: 'clip-line' };
    }
  }

  // 6. Priority 6: Deploy commercial Lift Bag when weighed down by heavy salvage (>=10kg uncompensated)
  if (!session.salvage?.liftBagActive && (session.salvage?.netTrimKg || 0) >= 10 && diver.y > 4) {
    const lbRes = toggleLiftBag(session, callbacks);
    if (lbRes.ok) {
      return { handled: true, kind: 'inflate-liftbag', buoyancy: lbRes.buoyancy };
    }
  }

  // 7. Priority 7: Shoot orange Delayed Surface Marker Buoy (dSMB) during open-water deco stop (<=14m) (v162)
  if (!session.smb?.active && (diveState.stopDepthM || 0) >= 3 && diver.y >= 2.5 && diver.y <= 14.5) {
    const smbRes = deploySurfaceMarkerBuoy(session, callbacks);
    if (smbRes.ok) {
      return { handled: true, kind: 'deploy-smb', points: smbRes.points };
    }
  }

  return { handled: false, kind: null };
}

function _completeHatchOpen(session, hatch, callbacks, siltClouds, bubbles) {
  session.openedHatchIds.add(hatch.id);
  session.crankingHatchId = null;
  session.crankingHatchProgress = 0;
  session.crankTickAccum = 0;
  session.hatchBonusScore = (session.hatchBonusScore || 0) + (hatch.bonusPoints || 150);
  if (session.mechFx) {
    recordMechanicalEvent(session.mechFx, 'hatch-open', {
      x: hatch.x,
      y: hatch.y,
      radius: hatch.radius || 1.9,
      targetId: hatch.id,
    });
  }
  callbacks.onHatchOpen?.(hatch);
  callbacks.onWreckSync?.('hatch', hatch.id);
  callbacks.onToast?.(`🔓 ${hatch.label || 'Watertight Hatch'} unsealed! (+${hatch.bonusPoints || 150} pts)`, 3.0);

  // Dramatic burst of trapped pressurized bubbles & rust silt when the seal breaks
  if (Array.isArray(bubbles)) {
    for (let k = 0; k < 14; k++) {
      spawnExhaustBubble(
        bubbles,
        hatch.x + (Math.random() - 0.5) * 1.1,
        hatch.y + (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.5) * 1.4,
        -0.8 - Math.random() * 1.1,
        { primary: k < 8, intensity: 0.9, depthM: hatch.y, portSign: k % 2 === 0 ? 1 : -1 }
      );
    }
  }
  if (Array.isArray(siltClouds) && siltClouds.length < 135) {
    for (let k = 0; k < 3; k++) {
      const cloud = spawnSiltPlume(siltClouds, {
        x: hatch.x + (Math.random() - 0.5) * 0.9,
        y: hatch.y + (Math.random() - 0.5) * 0.7,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 0.15 + Math.random() * 0.25,
        radius: 0.75,
        maxRadius: 2.9,
        life: 16,
        peakAlpha: 0.65,
        isRust: true,
      });
      if (cloud) callbacks.onSiltSpawn?.(cloud);
    }
  }
}

/**
 * Compute remaining reel meters minus any currently paid-out live tension wire.
 */
export function getEffectiveReelRemainingM(session) {
  if (!session || session.reelMaxMeters <= 0) return 0;
  let liveLen = 0;
  if (session.reelingActive && session.guidelineChains.length > 0) {
    const chain = session.guidelineChains[session.guidelineChains.length - 1];
    const last = chain[chain.length - 1];
    if (last) {
      liveLen = Math.hypot(session.diver.x - last.x, session.diver.y - last.y);
    }
  }
  return Math.max(0, session.reelRemainingM - liveLen);
}

/**
 * Start laying a deployable cave guideline from the diver's position, or tie off and stop reeling.
 */
export function toggleGuidelineReel(session) {
  if (!session || session.reelMaxMeters <= 0 || !session.diveState?.alive) {
    return { action: 'none' };
  }
  const { diver } = session;
  if (session.reelingActive) {
    session.reelingActive = false;
    const chain = session.guidelineChains[session.guidelineChains.length - 1];
    if (chain && chain.length > 0) {
      const last = chain[chain.length - 1];
      const dx = diver.x - last.x;
      const dy = diver.y - last.y;
      const segLen = Math.hypot(dx, dy);
      if (segLen >= 0.4) {
        const used = Math.min(segLen, session.reelRemainingM);
        const ratio = segLen > 0 ? used / segLen : 0;
        chain.push({ x: last.x + dx * ratio, y: last.y + dy * ratio });
        session.reelRemainingM = Math.max(0, session.reelRemainingM - used);
      } else if (chain.length < 2) {
        session.guidelineChains.pop();
      }
    }
    return { action: 'tie_off', chains: session.guidelineChains };
  }

  if (session.reelRemainingM < 1.2) {
    return { action: 'empty' };
  }
  session.guidelineChains.push([{ x: diver.x, y: diver.y }]);
  session.reelingActive = true;
  return { action: 'start_reel', chains: session.guidelineChains };
}

/**
 * Rewind the active wire or most recent laid guideline segment to recover reel meters.
 */
export function rewindGuidelineSegment(session) {
  if (!session || session.reelMaxMeters <= 0) return { action: 'none' };
  if (session.guidelineChains.length === 0) return { action: 'empty' };

  let targetIdx = session.guidelineChains.length - 1;
  let chain = session.guidelineChains[targetIdx];
  if (session.reelingActive) {
    session.reelingActive = false;
    if (chain.length <= 1) {
      session.guidelineChains.pop();
    }
    return { action: 'rewound', recoveredM: 0, chains: session.guidelineChains };
  }

  // Pick whichever chain tail is nearest to the diver so multi-branch lines rewind intuitively
  let distToTail = Infinity;
  for (let i = session.guidelineChains.length - 1; i >= 0; i--) {
    const ch = session.guidelineChains[i];
    const t = ch && ch[ch.length - 1];
    if (!t) continue;
    const d = Math.hypot(session.diver.x - t.x, session.diver.y - t.y);
    if (d < distToTail) {
      distToTail = d;
      targetIdx = i;
      chain = ch;
    }
  }
  if (distToTail > 14.0) {
    return { action: 'too_far', dist: distToTail };
  }

  let recoveredM = 0;
  if (chain.length >= 2) {
    const popped = chain.pop();
    const prev = chain[chain.length - 1];
    recoveredM = Math.hypot(popped.x - prev.x, popped.y - prev.y);
    session.reelRemainingM = Math.min(session.reelMaxMeters, session.reelRemainingM + recoveredM);
  }
  if (chain.length <= 1) {
    session.guidelineChains.splice(targetIdx, 1);
  }
  return { action: 'rewound', recoveredM, chains: session.guidelineChains };
}

/**
 * Emit wall-impact silt plumes along the rebound normal and return newly created clouds.
 */
export function emitImpactSilt(siltClouds, x, y, nx, ny, impactSpeed, difficulty = 'standard') {
  const isHard = difficulty === 'hardcore';
  const isGuided = difficulty === 'guided';
  const count = isHard
    ? (impactSpeed > 2.4 ? 8 : 5)
    : isGuided
      ? (impactSpeed > 2.4 ? 3 : 2)
      : (impactSpeed > 2.4 ? 6 : 3);
  const radScale = isHard ? 1.18 : isGuided ? 0.78 : 1.0;
  const peakAlpha = isHard ? 0.94 : isGuided ? 0.6 : 0.85;
  const spawned = [];
  for (let i = 0; i < count; i++) {
    const opts = {
      x: x + nx * 0.45 + (Math.random() - 0.5) * 0.9,
      y: y + ny * 0.45 + (Math.random() - 0.5) * 0.9,
      vx: -nx * (0.4 + Math.random() * 0.65) + (Math.random() - 0.5) * 0.5,
      vy: -ny * (0.4 + Math.random() * 0.6) - 0.25,
      radius: (0.95 + Math.random() * 0.75) * radScale,
      maxRadius: (3.4 + Math.random() * 1.2) * radScale,
      life: (24.0 + Math.random() * 6.0) * (isGuided ? 0.78 : isHard ? 1.15 : 1.0),
      peakAlpha,
    };
    const cloud = spawnSiltPlume(siltClouds, opts);
    if (cloud) spawned.push(cloud);
  }
  return spawned;
}

function spawnExhaustBubble(bubbles, x, y, vx, vy, { primary = true, panic = 0, intensity = 0.5, depthM = 10, portSign = 1 } = {}) {
  if (bubbles.length >= MAX_BUBBLES) {
    // Drop oldest bubble cleanly to keep particle count bounded during frantic panic bursts
    bubbles.shift();
  }
  const baseR = primary
    ? 0.068 + Math.random() * (0.056 + panic * 0.028)
    : 0.024 + Math.random() * 0.032;
  const targetVy = primary
    ? -(1.45 + (baseR - 0.06) * 8.5 + Math.random() * 0.45)
    : -(0.62 + Math.random() * 0.58);
  const spread = (primary ? 0.42 : 0.68) * (1 + panic * 0.65);
  bubbles.push({
    x: x + (Math.random() - 0.5) * 0.08,
    y: y + (Math.random() - 0.5) * 0.07,
    vx: vx + portSign * (0.28 + Math.random() * 0.38) * (0.75 + intensity * 0.45) + (Math.random() - 0.5) * spread,
    vy: vy - (0.35 + Math.random() * 0.55) * (0.8 + intensity * 0.35),
    targetVy,
    baseR,
    r: baseR,
    maxR: Math.min(0.24, baseR * 1.95),
    spawnDepth: Math.max(0.5, depthM),
    wobbleFreq: primary ? 5.2 + Math.random() * 3.8 : 3.2 + Math.random() * 2.5,
    wobbleAmp: primary ? 0.34 + Math.random() * 0.36 : 0.16 + Math.random() * 0.18,
    wobblePhase: Math.random() * Math.PI * 2,
    age: 0,
    maxLife: primary ? 4.4 + Math.random() * 2.0 : 3.0 + Math.random() * 1.8,
    life: primary ? 4.4 + Math.random() * 2.0 : 3.0 + Math.random() * 1.8,
    trapped: false,
    primary,
  });
}

function getDiverMouthPos(diver) {
  const angle = diver.angle || 0;
  const faceSign = diver.body?.facingSign ?? (Math.cos(angle) >= 0 ? 1 : -1);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const mouthX = diver.x + cosA * 0.52 + sinA * faceSign * 0.06;
  const mouthY = diver.y + sinA * 0.52 - cosA * faceSign * 0.06;
  // Perpendicular axis for twin-port regulator exhaust tee
  const perpX = -sinA;
  const perpY = cosA;
  return { mouthX, mouthY, perpX, perpY };
}

function stepBubbles(session, dt, callbacks = {}, exertion = 0) {
  const { diver, diveState, bubbles, level } = session;
  if (!session.breath) {
    session.breath = {
      phase: 0.34,
      state: 'hold',
      breathsPerMin: 10.5,
      intensity: 0.35,
      lungFill: 0.85,
      emitAccum: 0,
      exhaleCount: 0,
      inhaleCount: 0,
    };
  }
  const breath = session.breath;
  const profile = computeBreathProfile(diveState, exertion);
  breath.breathsPerMin = profile.breathsPerMin;
  breath.intensity = profile.intensity;

  const activeTank = diveState?.tanks?.[diveState?.activeGasId];
  const hasGas = !activeTank || activeTank.bar > 0.05;
  const canBreathe = diveState?.alive !== false && diver.y > 0.55 && hasGas;

  if (canBreathe) {
    const prevState = breath.state;
    const prevPhase = breath.phase;
    breath.phase = (breath.phase + dt / profile.cycleSec) % 1.0;

    let nextState = 'rest';
    if (breath.phase < profile.inhaleEnd) {
      nextState = 'inhale';
      const u = breath.phase / Math.max(0.05, profile.inhaleEnd);
      breath.lungFill = 0.15 + 0.85 * Math.sin(u * Math.PI * 0.5);
    } else if (breath.phase < profile.holdEnd) {
      nextState = 'hold';
      breath.lungFill = 1.0;
    } else if (breath.phase < profile.exhaleEnd) {
      nextState = 'exhale';
      const u = (breath.phase - profile.holdEnd) / Math.max(0.05, profile.exhaleEnd - profile.holdEnd);
      breath.lungFill = 0.15 + 0.85 * Math.cos(u * Math.PI * 0.5);
    } else {
      nextState = 'rest';
      breath.lungFill = 0.15;
    }
    breath.state = nextState;

    const audioPayload = {
      intensity: profile.intensity,
      panic: profile.panic,
      hrBpm: profile.hrBpm,
      depthM: Math.max(0, diver.y),
      exertion,
    };

    // Detect clean cycle transition into inhale (including wrap-around)
    if (nextState === 'inhale' && (prevState !== 'inhale' || breath.phase < prevPhase)) {
      breath.inhaleCount += 1;
      callbacks.onInhale?.({ ...audioPayload, durationSec: profile.inhaleSec });
    }

    // Detect transition into exhale -> trigger regulator exhaust sound & initial twin-port burst
    // CCR Closed-Circuit Rebreather scrubs CO2 silently (~92% fewer bubbles & no rust percolation!)
    const ccrSilent = Boolean(diveState?.ccrEnabled) && (diveState?.ccrScrubberPct ?? 0) > 0.1;
    if (nextState === 'exhale' && prevState !== 'exhale') {
      breath.exhaleCount += 1;
      breath.emitAccum = 0;
      callbacks.onExhale?.({ ...audioPayload, durationSec: profile.exhaleSec, isCcr: ccrSilent });

      const { mouthX, mouthY, perpX, perpY } = getDiverMouthPos(diver);
      if (ccrSilent) {
        // Only emit an occasional whisper-quiet loop-purge micro-bubble on ascent or every 3rd breath
        if ((diver.vy || 0) < -0.5 || breath.exhaleCount % 3 === 0) {
          spawnExhaustBubble(bubbles, mouthX, mouthY, (diver.vx || 0) * 0.25, (diver.vy || 0) * 0.15, {
            primary: false,
            panic: 0,
            intensity: 0.2,
            depthM: diver.y,
            portSign: 1,
          });
        }
      } else {
        const initCount = Math.round(2 + profile.drive * 2.6);
        for (let i = 0; i < initCount; i++) {
          const portSign = i % 2 === 0 ? 1 : -1;
          spawnExhaustBubble(
            bubbles,
            mouthX + perpX * portSign * 0.06,
            mouthY + perpY * portSign * 0.06,
            (diver.vx || 0) * 0.34,
            (diver.vy || 0) * 0.18,
            {
              primary: i < Math.ceil(initCount * 0.65),
              panic: profile.panic,
              intensity: profile.intensity,
              depthM: diver.y,
              portSign,
            }
          );
        }
      }
    }

    // Continuous shaped bubble plume during exhale phase (bell-curve flow envelope; suppressed on CCR)
    if (nextState === 'exhale' && !ccrSilent) {
      const exhaleProgress = Math.max(
        0,
        Math.min(1, (breath.phase - profile.holdEnd) / Math.max(0.05, profile.exhaleEnd - profile.holdEnd))
      );
      const flowEnvelope = Math.pow(Math.sin(Math.PI * exhaleProgress), 0.72) * (1.18 - 0.32 * exhaleProgress);
      // Calm exhale: ~9-12 bubbles/sec peak (~13-16/breath); Panic/high HR: up to ~34 bubbles/sec dense frothy blast
      const emitRate = (8.5 + profile.drive * 22.0) * flowEnvelope;
      breath.emitAccum += emitRate * (session.playstyleBuild?.perks?.bubbleDensityMult ?? 1.0) * dt;

      if (breath.emitAccum >= 1) {
        const { mouthX, mouthY, perpX, perpY } = getDiverMouthPos(diver);
        while (breath.emitAccum >= 1) {
          breath.emitAccum -= 1;
          const portSign = Math.random() < 0.5 ? 1 : -1;
          // Early-to-mid exhale produces larger primary lens bubbles; tail end produces trailing micro-bubbles
          const primaryChance = (0.58 - exhaleProgress * 0.32) + profile.panic * 0.14;
          spawnExhaustBubble(
            bubbles,
            mouthX + perpX * portSign * (0.05 + Math.random() * 0.04),
            mouthY + perpY * portSign * (0.05 + Math.random() * 0.04),
            (diver.vx || 0) * 0.32,
            (diver.vy || 0) * 0.18,
            {
              primary: Math.random() < primaryChance,
              panic: profile.panic,
              intensity: profile.intensity,
              depthM: diver.y,
              portSign,
            }
          );
        }
      }
    } else if (nextState === 'inhale' && profile.panic > 0.35 && Math.random() < dt * (1.2 + profile.panic * 2.5)) {
      // Occasional tiny mask-skirt/valve micro-bubble leak under panicked breathing
      const { mouthX, mouthY } = getDiverMouthPos(diver);
      spawnExhaustBubble(bubbles, mouthX, mouthY, (diver.vx || 0) * 0.25, (diver.vy || 0) * 0.15, {
        primary: false,
        panic: profile.panic,
        intensity: 0.4,
        depthM: diver.y,
        portSign: Math.random() < 0.5 ? 1 : -1,
      });
    }
  } else {
    breath.state = 'rest';
    breath.lungFill += (0.2 - breath.lungFill) * Math.min(1, dt * 3);
  }

  // Advance bubble buoyancy, sinusoidal vortex wobble, Boyle's law expansion, and cave ceiling trapping
  const vents = Array.isArray(level?.geothermalVents) ? level.geothermalVents : null;
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.age = (b.age || 0) + dt;

    if (!b.trapped) {
      // Water drag damps horizontal jet velocity; buoyancy accelerates toward terminal rise speed
      b.vx *= Math.exp(-3.4 * dt);
      const tVy = b.targetVy ?? -1.6;
      b.vy += (tVy - b.vy) * Math.min(1, dt * 4.5);

      // Geothermal vent updraft acceleration
      if (vents) {
        for (let v = 0; v < vents.length; v++) {
          const vent = vents[v];
          const hw = vent.halfWidth || 2.8;
          const vh = vent.height || 14;
          if (Math.abs(b.x - vent.x) <= hw && b.y <= vent.y && b.y >= vent.y - vh) {
            b.vy -= 1.8 * dt;
            break;
          }
        }
      }

      const wobbleVx = b.wobbleFreq
        ? Math.sin(b.age * b.wobbleFreq + (b.wobblePhase || 0)) * (b.wobbleAmp || 0.2)
        : 0;
      b.x += (b.vx + wobbleVx) * dt;
      const prevBx = b.x;
      const prevBy = b.y;
      b.y += b.vy * dt;

      // Boyle's law expansion as ambient hydrostatic pressure drops during ascent
      if (b.baseR && b.spawnDepth) {
        const pressureRatio = (b.spawnDepth + 10) / (Math.max(0.1, b.y) + 10);
        b.r = Math.min(b.maxR || b.baseR * 1.9, b.baseR * Math.cbrt(Math.max(0.5, pressureRatio)));
      }

      // Pop exhaust bubbles cleanly at the water-air meniscus inside trapped air domes (v171)
      let poppedAtDome = false;
      const storyList = session.stories?.setPieces;
      if (storyList) {
        for (let di = 0; di < storyList.length; di++) {
          const sp = storyList[di];
          if (sp?.kind !== 'air-dome') continue;
          const lx = Number.isFinite(sp.leftX) ? sp.leftX : sp.x - (sp.halfWidth || 2.0);
          const rx = Number.isFinite(sp.rightX) ? sp.rightX : sp.x + (sp.halfWidth || 2.0);
          if (b.x >= lx && b.x <= rx && b.y <= sp.y && b.y >= (sp.topY ?? sp.y - 1.4)) {
            poppedAtDome = true;
            break;
          }
        }
      }
      if (poppedAtDome) {
        b.life = 0;
      } else if (level && b.y > 0.45) {
        // Lipschitz SDF clearance budget skips redundant full-level SDF queries in open water (v171)
        const moveD = Math.hypot(b.x - prevBx, b.y - prevBy);
        const clearRem = (b._sdfClear ?? 0) - moveD;
        let bubbleSdf = -1;
        if (clearRem > 0) {
          b._sdfClear = clearRem;
        } else {
          bubbleSdf = evaluateCaveSDF(level, b.x, b.y);
          b._sdfClear = bubbleSdf < -0.08 ? Math.max(0, (-bubbleSdf - 0.08) * 0.55) : 0;
        }
        // Ceiling rock trap: flatten & percolate sideways along overhead cave limestone instead of clipping through rock
        if (bubbleSdf > -0.08) {
          const norm = evaluateCaveNormal(level, b.x, b.y, _bubbleNormalScratch);
          // Push gently back into open water below ceiling
          b.x -= norm.nx * 0.08;
          b.y -= norm.ny * 0.08;
          b.trapped = true;
          // Slide along ceiling slope toward shallower pocket
          const tx = -norm.ny;
          const ty = norm.nx;
          const slopeDir = ty <= 0 ? 1 : -1;
          b.vx = tx * slopeDir * (0.28 + Math.random() * 0.25) + (Math.random() - 0.5) * 0.14;
          b.vy = ty * slopeDir * 0.14;
          b.life = Math.min(b.life, 0.9 + Math.random() * 0.85);

          // Shipwreck "Percolation": exhaust bubbles striking overhead rusted steel plates dislodge
          // sinking orange-brown rust-snow plumes that cloud visibility behind panicked divers!
          if (
            level.isWreck &&
            b.y > (level.wreckDeckY ?? 30) - 2.0 &&
            session.siltClouds &&
            session.siltClouds.length < 132 &&
            (session.rustPercolateCooldown || 0) <= 0
          ) {
            const diffMult = session.difficulty === 'hardcore' ? 1.38 : session.difficulty === 'guided' ? 0.55 : 1.0;
            const panicBoost = diveState?.panicLevel || 0;
            const intensity = profile.intensity || 0.3;
            // Calm breathing rarely dislodges rust; heavy/panicked exhaust drops steady curtains
            if (Math.random() < (0.18 + panicBoost * 0.45 + intensity * 0.22) * diffMult) {
              session.rustPercolateCooldown = Math.max(0.32, (1.55 - panicBoost * 0.95 - intensity * 0.35) / diffMult);
              const rustCloud = spawnSiltPlume(session.siltClouds, {
                x: b.x + (Math.random() - 0.5) * 0.35,
                y: b.y + 0.18,
                vx: (Math.random() - 0.5) * 0.22,
                vy: 0.28 + Math.random() * 0.24,
                radius: 0.55 + panicBoost * 0.35,
                maxRadius: 2.3 + panicBoost * 1.4,
                life: 16 + Math.random() * 8,
                peakAlpha: 0.48 + panicBoost * 0.28,
                isRust: true,
              });
              if (rustCloud) callbacks.onSiltSpawn?.(rustCloud);
            }
          }
        }
      }
    } else {
      // Silver ceiling-trapped percolation slide
      b.vx *= Math.exp(-1.5 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (level && evaluateCaveSDF(level, b.x, b.y) > -0.02) {
        b.vx *= -0.35;
        b.vy = 0;
      }
    }

    b.life -= dt;
    if (b.life <= 0 || b.y <= 0.1) {
      const last = bubbles.length - 1;
      if (i !== last) bubbles[i] = bubbles[last];
      bubbles.pop();
    }
  }
}

/**
 * Emit realistic breathing-pattern bubbles for remote co-op peers driven by their synced heart rate.
 */
export function stepPeerBubbles(bubbles, peers, dt) {
  if (!Array.isArray(bubbles) || !Array.isArray(peers) || peers.length === 0 || dt <= 0) return;
  for (let i = 0; i < peers.length; i++) {
    const p = peers[i];
    if (!p || p.alive === false || p.surfaced || (p.y ?? 0) <= 0.6 || p.hasCcr) continue;
    const hrBpm = p.heartRateBpm ?? 78;
    const hrNorm = Math.max(0, Math.min(1, (hrBpm - 65) / 115));
    const isCalmCond = !p.condition || p.condition === 'NOMINAL' || p.condition.startsWith('DECO ');
    const panic = !isCalmCond ? 0.55 : hrNorm * 0.6;
    const drive = Math.max(0, Math.min(1.2, hrNorm * 0.72 + panic * 0.45));
    const cycleSec = 60 / (10.5 + drive * 20);
    if (!Number.isFinite(p._breathPhase)) p._breathPhase = (i * 0.37) % 1;
    p._breathPhase = (p._breathPhase + dt / cycleSec) % 1.0;

    const holdEnd = 0.34;
    const exhaleEnd = 0.78 + Math.min(0.14, drive * 0.12);
    if (p._breathPhase >= holdEnd && p._breathPhase < exhaleEnd) {
      const exU = (p._breathPhase - holdEnd) / Math.max(0.05, exhaleEnd - holdEnd);
      const env = Math.sin(Math.PI * exU);
      const rate = (5.5 + drive * 14) * env;
      p._bubbleAccum = (p._bubbleAccum || 0) + rate * dt;
      if (p._bubbleAccum >= 1) {
        const ang = p.angle || 0;
        const mx = p.x + Math.cos(ang) * 0.5;
        const my = p.y + Math.sin(ang) * 0.5;
        while (p._bubbleAccum >= 1) {
          p._bubbleAccum -= 1;
          spawnExhaustBubble(bubbles, mx, my, (p.vx || 0) * 0.25, (p.vy || 0) * 0.15, {
            primary: Math.random() < 0.48,
            panic,
            intensity: 0.35 + drive * 0.65,
            depthM: p.y,
            portSign: Math.random() < 0.5 ? 1 : -1,
          });
        }
      }
    }
  }
}

/**
 * Advance diver propulsion, collisions, silt clouds, physiology, checkpoints, and exit state by dt seconds.
 */
/**
 * Phase 1 of stepDiveSession: drills, DPV propulsion, timers, salvage buoyancy,
 * geothermal vents, ocean drift, karst spring currents & hull-breach surges.
 */
function stepPropulsionAndCurrents(session, thrust, dt, callbacks, ctx) {
  const { level, ascentConfig, diver, diveState, checkpointsHit, siltClouds, siltStirTimer } = session;
  session.simTimeSec += dt;
  const mutatorId = session.mutatorId || '';
  if (!session.secretLair?.combatMode) {
    stepEmergencyDrills(session, dt, callbacks);
  }
  let torchMod = 1.0;
  if (mutatorId === 'strobe') {
    const phase = session.simTimeSec % 1.7;
    torchMod = phase < 0.36 ? 1.0 : phase < 0.55 ? 1.0 - ((phase - 0.36) / 0.19) * 0.78 : 0.22;
  }
  if (session.drills?.active?.kind === 'torch-fail') {
    const el = session.drills.active.elapsedSec || 0;
    const sputter = el < 1.3 ? (Math.sin(el * 42) > 0.15 ? 0.75 : 0.08) : 0.06;
    torchMod = Math.min(torchMod, sputter);
  } else if (session.drills?.backupTorchActive) {
    torchMod = Math.min(torchMod, 0.78);
  }
  diver.strobeMod = torchMod;
  const imp = diveState.impairment || { swimMultiplier: 1, sacMultiplier: 1, tremor: 0 };
  const exertion = Math.min(1.4, Math.hypot(thrust.x, thrust.y) * 0.65 * imp.sacMultiplier);

  // Progressive narcosis sluggishness & O2 tox / stress tremor before acute failure
  let ctrlX = thrust.x;
  let ctrlY = thrust.y;
  if (diveState.narcosisLevel > 0.15) {
    const sway = Math.sin(session.simTimeSec * 2.4) * diveState.narcosisLevel * 0.28;
    ctrlX += sway;
    ctrlY -= sway * 0.55;
  }
  if (imp.tremor > 0.12) {
    ctrlX += (Math.random() - 0.5) * imp.tremor * 0.45;
    ctrlY += (Math.random() - 0.5) * imp.tremor * 0.45;
  }

  const thrustMag = Math.min(1, Math.hypot(ctrlX, ctrlY));

  // DPV Underwater Scooter motorized propulsion (1.82x thrust, lower physical exertion, battery drain & propwash!)
  const inCombat = Boolean(session.secretLair?.combatMode);
  const dpv = session.dpv;
  let dpvThrusting = false;
  if (dpv?.equipped && dpv.active && !session.clippedToShotLine && diveState.alive) {
    if (dpv.batteryPct <= 0.05) {
      dpv.active = false;
      dpv.batteryPct = 0;
      callbacks.onToast?.('🔋 DPV scooter battery depleted — switching to fins!', 2.6);
    } else if (thrustMag > 0.08) {
      dpvThrusting = true;
      // In Boss Combat Mode, scooter draws higher combat thrust power (~3.15%/s) so grabbing arena Battery Cells matters!
      const drainRate = (inCombat ? 3.15 : 1.45) * (session.rigPerf?.dpvDrainMult || 1.0);
      dpv.batteryPct = Math.max(0, dpv.batteryPct - dt * (drainRate * thrustMag));
      dpv.humAccum = (dpv.humAccum || 0) + dt;
      if (dpv.humAccum >= 0.28) {
        dpv.humAccum = 0;
        callbacks.onDpvHum?.(thrustMag);
      }
      if (diver.y > 0.6 && Math.random() < dt * 14) {
        const bx = diver.x + Math.cos(diver.angle) * 0.42;
        const by = diver.y + Math.sin(diver.angle) * 0.42;
        spawnExhaustBubble(session.bubbles, bx, by, -Math.cos(diver.angle) * 2.4, -Math.sin(diver.angle) * 1.4, {
          primary: false,
          panic: 0,
          intensity: 0.35,
          depthM: diver.y,
          portSign: Math.random() < 0.5 ? 1 : -1,
        });
      }
      if (dpv.batteryPct <= 0.05) {
        dpv.active = false;
        dpvThrusting = false;
        dpv.batteryPct = 0;
        callbacks.onToast?.('🔋 DPV scooter battery depleted — switching to fins!', 2.6);
      }
    }
  }
  if (dpv) dpv.thrusting = dpvThrusting;
  diver.dpvActive = Boolean(dpv?.active);
  diver.dpvThrusting = dpvThrusting;

  // Advance Cave Sonar Ping & Strobe Camera cooldown/flash timers
  if (session.sonar) {
    if (session.sonar.cooldownSec > 0) {
      session.sonar.cooldownSec = Math.max(0, session.sonar.cooldownSec - dt);
    }
    if (session.sonar.activePulse) {
      session.sonar.activePulse.ageSec += dt;
      if (session.sonar.activePulse.ageSec >= session.sonar.activePulse.durationSec) {
        session.sonar.activePulse = null;
      }
    }
    // v230 Always-On Wide Tracking Sonar: continuous passive radar sweeps without blocking manual pings!
    if (session.rigPerf?.passiveSonar && session.diveState?.alive && !session.surfaced) {
      session.sonar.passiveTimerSec = Math.max(0, (session.sonar.passiveTimerSec ?? 0.6) - dt);
      if (session.sonar.passiveTimerSec <= 0 && !session.sonar.activePulse) {
        triggerSonarPing(session, callbacks, { passive: true });
        session.sonar.passiveTimerSec = session.rigPerf?.sonarTrackPredators ? 3.2 : 3.9;
      }
    }
  }
  // v230 Rechargeable Hydro-Shield sync & regeneration (works in both standard cave dives & boss lairs!)
  const desiredMaxShield = Math.max(0, Math.round(session.rigPerf?.shieldMax || 0));
  if (diver.maxShield !== desiredMaxShield) {
    const prevMax = diver.maxShield || 0;
    diver.maxShield = desiredMaxShield;
    if (desiredMaxShield > prevMax) {
      diver.shield = Math.min(desiredMaxShield, (diver.shield || 0) + (desiredMaxShield - prevMax));
    } else {
      diver.shield = Math.min(desiredMaxShield, diver.shield || 0);
    }
  }
  if (diver.shieldHitFlash > 0) {
    diver.shieldHitFlash = Math.max(0, diver.shieldHitFlash - dt * 1.6);
  }
  if (diver.maxShield > 0) {
    if ((diver.shieldRegenDelay || 0) > 0) {
      diver.shieldRegenDelay = Math.max(0, diver.shieldRegenDelay - dt);
    } else if ((diver.shield || 0) < diver.maxShield) {
      diver.shield = Math.min(diver.maxShield, (diver.shield || 0) + 9.0 * dt);
    }
  }
  if (session.camera) {
    if (session.camera.cooldownSec > 0) {
      session.camera.cooldownSec = Math.max(0, session.camera.cooldownSec - dt);
    }
    if (session.camera.activeFlash) {
      session.camera.activeFlash.ageSec += dt;
      if (session.camera.activeFlash.ageSec >= session.camera.activeFlash.durationSec) {
        session.camera.activeFlash = null;
      }
    }
  }

  const salvageBuo = session.gearOnlyLoot
    ? { payloadKg: 0, swimDragMult: 1.0, status: 'nominal' }
    : stepSalvageBuoyancy(session, dt, callbacks);
  if (session.runMilestones && salvageBuo) {
    if (session.salvage?.liftBagActive && (salvageBuo.payloadKg || 0) >= 8) {
      session.runMilestones.usedLiftBagWithHeavySalvage = true;
    }
    if (salvageBuo.status === 'float-warn') {
      session.runMilestones.floatUpIncident = true;
    }
  }
  stepMechanicalFx(session.mechFx, dt);
  const effectiveExertion = dpvThrusting ? exertion * 0.52 : exertion;
  const kickPulse = dpvThrusting ? 1.0 : (thrustMag > 0.1 && diver.body ? 0.68 + 0.72 * diver.body.kickSurge : 1.0);
  const towDrag = session.carryingBody || session.rescueTargetId ? 0.9 : 1.0;
  const stageTrimMult = session.spareStageDropped ? 1.06 : 1.0;
  const rawSalvageDrag = salvageBuo?.swimDragMult ?? 1.0;
  const salvageDragRelief = (session.crewRole?.salvageDragBonus || 0) + (session.rigPerf?.salvageDragCut || 0) * (1 - rawSalvageDrag);
  const salvageDragMult =
    rawSalvageDrag < 1.0 && salvageDragRelief > 0
      ? Math.min(1.0, rawSalvageDrag + salvageDragRelief)
      : rawSalvageDrag;
  const swimMult = (imp.swimMultiplier ?? 1) * towDrag * stageTrimMult * salvageDragMult * (session.rigPerf?.swimSpeedMult || 1.0);
  const rigDpvBoost = 1 + (session.rigPerf?.dpvSpeedBonus || 0);
  const dpvHorizMult = dpvThrusting ? 1.82 * rigDpvBoost : 1.0;
  const dpvVertMult = dpvThrusting ? (ctrlY < 0 ? 1.38 : 1.68) * rigDpvBoost : 1.0;
  const mutHorizMult = mutatorId === 'turbo-par' ? 1.22 : 1.0;
  const mutVertMult = mutatorId === 'turbo-par' ? 1.16 : 1.0;
  const combatHorizMult = inCombat ? (dpvThrusting ? 1.04 : 1.28) : 1.0;
  const combatVertMult = inCombat ? (dpvThrusting ? 1.10 : 1.38) : 1.0;
  const horizAccel = 6.2 * kickPulse * swimMult * dpvHorizMult * mutHorizMult * combatHorizMult;
  const vertAccel = (ctrlY < 0 ? 4.1 : 5.3) * kickPulse * swimMult * dpvVertMult * mutVertMult * combatVertMult;
  diver.vx += ctrlX * horizAccel * dt;
  diver.vy += ctrlY * vertAccel * dt;

  // Subtle lung-volume neutral buoyancy oscillation (rises slightly on inhale, settles on exhale)
  const lungFill = session.breath?.lungFill ?? 0.5;
  diver.vy -= (lungFill - 0.5) * 0.28 * dt;
  const clearanceM = -evaluateCaveSDF(level, diver.x, diver.y);
  if (diver.y > 10.5 && clearanceM > 0.5 && clearanceM < 2.2) {
    const squeezeRatio = 1 - Math.max(0, clearanceM - 0.5) / 1.7;
    const flowPhase = Math.sin(diver.x * 0.14 + session.simTimeSec * 0.85);
    diver.vx += flowPhase * 0.26 * squeezeRatio * dt;
    diver.vy += Math.cos(diver.x * 0.1 + session.simTimeSec * 0.6) * 0.12 * squeezeRatio * dt;
  }

  // Geothermal hydrothermal vent updraft columns (buoyant warm thermal chimneys)
  if (Array.isArray(level.geothermalVents)) {
    for (let v = 0; v < level.geothermalVents.length; v++) {
      const vent = level.geothermalVents[v];
      const hw = vent.halfWidth || 2.8;
      const vh = vent.height || 14;
      const dx = Math.abs(diver.x - vent.x);
      if (dx <= hw && diver.y <= vent.y && diver.y >= vent.y - vh) {
        const horizFalloff = 1 - dx / hw;
        const vertFalloff = 1 - (vent.y - diver.y) / (vh * 1.15);
        const lift = (vent.strength ?? vent.updraft ?? 2.8) * Math.max(0.18, horizFalloff * vertFalloff);
        diver.vy -= lift * dt;
        diver.vx += Math.sin(session.simTimeSec * 2.2 + v + diver.y * 0.3) * 0.24 * horizFalloff * dt;
      }
    }
  }

  // Rust percolation throttle & eerie periodic sunken-hull metallic groans
  if (session.rustPercolateCooldown > 0) session.rustPercolateCooldown -= dt;
  if (level.isWreck && diver.y > 12) {
    session.hullGroanTimer = (session.hullGroanTimer ?? 12) - dt;
    if (session.hullGroanTimer <= 0) {
      session.hullGroanTimer = 15 + Math.random() * 14;
      const depthRatio = Math.min(1, diver.y / Math.max(40, level.wreckSeabedY || 90));
      callbacks.onHullGroan?.(depthRatio);
    }
  }

  // Layered open-ocean drift currents on shipwreck dives (sheltered inside steel hull or when clipped to shot line)
  const hasSurgeMod = Array.isArray(session.modifiers) && session.modifiers.includes('surge-tide');
  const mutCurrentMult = (mutatorId === 'surge' ? 1.75 : 1.0) * (hasSurgeMod ? 1.65 : 1.0);
  const diffCurrentMult = (session.difficulty === 'hardcore' ? 1.28 : session.difficulty === 'guided' ? 0.7 : 1.0) * mutCurrentMult;
  let rawFlowVx = 0;
  let rawFlowVy = 0;
  if (Array.isArray(level.driftCurrents) && !session.clippedToShotLine) {
    for (let c = 0; c < level.driftCurrents.length; c++) {
      const cur = level.driftCurrents[c];
      if (diver.y >= cur.yMin && diver.y <= cur.yMax) {
        const pulse = 0.82 + 0.18 * Math.sin(session.simTimeSec * 0.65 + c * 1.9);
        rawFlowVx += (cur.vx || 0) * pulse * diffCurrentMult;
        rawFlowVy += (cur.vy || 0) * pulse * diffCurrentMult;
      }
    }
  }

  // Steady underground karst spring / resurgence currents inside cave conduits (including v218 Archetype Hydro Chutes)
  if (session.caveFlowWarnCooldown > 0) session.caveFlowWarnCooldown -= dt;
  const allCaveCurrents = [
    ...(Array.isArray(level.caveCurrents) ? level.caveCurrents : []),
    ...(Array.isArray(session.hazards?.hydroChutes) ? session.hazards.hydroChutes : []),
  ];
  if (allCaveCurrents.length > 0) {
    for (let c = 0; c < allCaveCurrents.length; c++) {
      const cur = allCaveCurrents[c];
      const cr = cur.radius || 4.0;
      const dist = Math.hypot(diver.x - cur.x, diver.y - cur.y);
      if (dist <= cr) {
        const falloff = 0.48 + 0.52 * (1 - dist / cr);
        const pulse = 0.88 + 0.12 * Math.sin(session.simTimeSec * 1.15 + c * 2.3);
        rawFlowVx += (cur.vx || 0) * falloff * pulse * diffCurrentMult;
        rawFlowVy += (cur.vy || 0) * falloff * pulse * diffCurrentMult;
        if (session.caveFlowWarnCooldown <= 0) {
          session.caveFlowWarnCooldown = 9.0;
          callbacks.onToast?.(`💧 ${cur.label || 'Karst spring current'} — hug the wall to Pull-and-Glide or ride the slipstream!`, 2.6);
        }
      }
    }
  }

  // Timed hull-breach surge currents (rhythmic ocean swell pulsing through torn hatches — time the calm lull!)
  if (session.surgeWarnCooldown > 0) session.surgeWarnCooldown -= dt;
  if (Array.isArray(level.surgeZones)) {
    for (let z = 0; z < level.surgeZones.length; z++) {
      const zone = level.surgeZones[z];
      const zr = zone.radius || 4.0;
      const dist = Math.hypot(diver.x - zone.x, diver.y - zone.y);
      if (dist <= zr) {
        const wave = computeSurgeWave(zone, session.simTimeSec);
        if (wave !== 0) {
          const falloff = 0.45 + 0.55 * (1 - dist / zr);
          rawFlowVx += (zone.vx || 0) * wave * falloff * diffCurrentMult;
          rawFlowVy += (zone.vy || 0) * wave * falloff * diffCurrentMult;
          if (Math.abs(wave) > 0.65 && session.surgeWarnCooldown <= 0) {
            session.surgeWarnCooldown = 6.0;
            callbacks.onToast?.(`🌊 ${zone.label || 'Hull-breach surge'} — hug the hull to Pull-and-Glide or ride the flow!`, 2.6);
          }
        }
      }
    }
  }
  if (mutatorId === 'surge' && diver.y > 4.0 && !session.clippedToShotLine) {
    rawFlowVx += Math.sin(session.simTimeSec * 0.95) * 0.72;
  }
  const tidalNow = computeTidalCurrent(level, session.simTimeSec);
  if (tidalNow.enabled && diver.y >= 3.5 && !session.clippedToShotLine) {
    const tideDiffScale = session.difficulty === 'guided' ? 0.55 : session.difficulty === 'hardcore' ? 1.15 : 0.85;
    rawFlowVx += tidalNow.vx * 0.52 * tideDiffScale;
    rawFlowVy += tidalNow.vy * 0.35 * tideDiffScale;
  }

  // Living Cavern Hydrology: Unified Slipstream Riding & Wall Boundary-Layer "Pull-and-Glide" (v215)
  const swimRefX = thrustMag > 0.08 ? ctrlX : diver.vx;
  const swimRefY = thrustMag > 0.08 ? ctrlY : diver.vy;
  const hydro = evaluateDiverHydrology({
    flowVx: rawFlowVx,
    flowVy: rawFlowVy,
    swimX: swimRefX,
    swimY: swimRefY,
    clearanceM,
    clippedToShotLine: Boolean(session.clippedToShotLine),
    hydroEfficiency: session.rigPerf?.hydroEfficiency || 0,
    hydroGhost: Boolean(session.rigPerf?.hydroGhost),
  });
  if (!session.clippedToShotLine && hydro.flowSpeed > 0.01) {
    diver.vx += hydro.flowVx * hydro.effectiveDragMult * dt;
    diver.vy += hydro.flowVy * hydro.effectiveDragMult * dt;
    if (hydro.slipstreamAssist > 0) {
      const invSpd = 1 / hydro.flowSpeed;
      diver.vx += hydro.flowVx * invSpd * hydro.slipstreamAssist * dt;
      diver.vy += hydro.flowVy * invSpd * hydro.slipstreamAssist * dt;
    }
  }
  if (session.hydrology) {
    const h = session.hydrology;
    h.flowVx = hydro.flowVx;
    h.flowVy = hydro.flowVy;
    h.flowSpeed = hydro.flowSpeed;
    h.mode = hydro.mode;
    h.wallShelter = hydro.wallShelter;
    h.effectiveDragMult = hydro.effectiveDragMult;
    h.gasBurnMult = hydro.gasBurnMult;
    if (hydro.wallShelter > 0.1) {
      const wn = evaluateCaveNormal(level, diver.x, diver.y);
      h.wallNormalX = wn.nx || 0;
      h.wallNormalY = wn.ny || 0;
    } else {
      h.wallNormalX = 0;
      h.wallNormalY = 0;
    }
    if (hydro.mode === 'slipstream') {
      h.slipstreamSec += dt;
      h.headwindSec = 0;
      if (h.bonusScore < 150) h.bonusScore = Math.min(150, h.bonusScore + dt * 11);
    } else if (hydro.mode === 'pull-and-glide') {
      h.pullGlideSec += dt;
      h.headwindSec = 0;
      if (h.bonusScore < 150) h.bonusScore = Math.min(150, h.bonusScore + dt * 13);
    } else if (hydro.mode === 'headwind') {
      h.headwindSec += dt;
      if (!h.headwindHintShown && h.headwindSec >= 1.5) {
        h.headwindHintShown = true;
        callbacks.onToast?.('🪨 Strong head-on flow! Tuck close to the cave wall to Pull-and-Glide (-68% drag).', 3.4);
      }
    } else {
      h.headwindSec = Math.max(0, h.headwindSec - dt * 2);
    }
    if (session.hazards) session.hazards.hydrology = h;
  }

  ctx.mutatorId = mutatorId;
  ctx.exertion = exertion;
  ctx.effectiveExertion = effectiveExertion;
  ctx.ctrlX = ctrlX;
  ctx.ctrlY = ctrlY;
  ctx.thrustMag = thrustMag;
  ctx.dpvThrusting = dpvThrusting;
  ctx.clearanceM = clearanceM;
}

/**
 * Phase 2 of stepDiveSession: entanglement snags, watertight hatches, shot-line zip,
 * cave stage/junction stations, Hardcore AI buddy assists & contextual action prompt.
 */
function stepWreckAndCaveInteractives(session, dt, callbacks, ctx) {
  const { level, diver, diveState, siltClouds } = session;
  const { ctrlX, ctrlY } = ctx;
  // Shipwreck fishing-net & dangling cable entanglement hazards (cuttable with shears [E] — self or co-op buddy!)
  if (session.snagWarnCooldown > 0) session.snagWarnCooldown -= dt;
  session.activeSnagIndex = -1;
  session.buddySnagIndex = -1;
  session.buddySnagName = '';
  const peerList = Array.isArray(callbacks.peers) ? callbacks.peers : null;
  if (Array.isArray(level.snagZones)) {
    for (let s = 0; s < level.snagZones.length; s++) {
      const snag = level.snagZones[s];
      const snagKey = snag.id || `snag_${s}`;
      if (session.cutSnagIds?.has(snagKey)) continue;
      const sr = snag.radius || 2.4;
      const dist = Math.hypot(diver.x - snag.x, diver.y - snag.y);
      if (dist <= sr) {
        session.activeSnagIndex = s;
        const grip = 1 - dist / sr;
        const drag = Math.exp(-(2.6 + grip * 2.5) * dt);
        diver.vx *= drag;
        diver.vy *= drag;
        const panicScale = session.difficulty === 'hardcore' ? 1.25 : session.difficulty === 'guided' ? 0.65 : 1.0;
        diveState.panicLevel = Math.min(1, (diveState.panicLevel || 0) + dt * (0.22 + grip * 0.25) * panicScale);
        diveState.heartRateBpm = Math.min(192, (diveState.heartRateBpm || 68) + dt * (11 + grip * 12) * panicScale);
        if (session.snagWarnCooldown <= 0) {
          session.snagWarnCooldown = 5.5;
          const isLineTrap = snag.kind === 'linetrap';
          callbacks.onToast?.(
            isLineTrap
              ? `🪢 Snagged in ${snag.label || 'abandoned cave line'} — press [E] / Cut Free!`
              : `🕸️ Tangled in ${snag.label || 'fishing net'} — press [E] / Cut Net!`,
            2.8
          );
        }
        break;
      }
      // Buddy Net Rescue: check if a co-op buddy is tangled inside this snag and we're close enough to slice them free!
      if (peerList && session.buddySnagIndex < 0 && dist <= sr + 3.4) {
        for (let pIdx = 0; pIdx < peerList.length; pIdx++) {
          const peer = peerList[pIdx];
          if (!peer || peer.alive === false) continue;
          if (Math.hypot(peer.x - snag.x, peer.y - snag.y) <= sr + 0.3) {
            session.buddySnagIndex = s;
            session.buddySnagName = peer.name || 'Buddy';
            break;
          }
        }
      }
    }
  }

  // Interactive Watertight Bulkhead Hatches (physical barrier until cranked open + smooth progress)
  let nearbyHatch = null;
  if (Array.isArray(level.watertightHatches)) {
    for (let h = 0; h < level.watertightHatches.length; h++) {
      const hatch = level.watertightHatches[h];
      if (!hatch || session.openedHatchIds?.has(hatch.id)) continue;
      const hr = hatch.radius || 2.0;
      const dx = diver.x - hatch.x;
      const dy = diver.y - hatch.y;
      const dist = Math.hypot(dx, dy);
      if (dist < hr + 0.45 && dist > 0.001) {
        // Push diver cleanly back from the sealed steel door
        const push = hr + 0.45 - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        diver.x += nx * push;
        diver.y += ny * push;
        const vn = diver.vx * nx + diver.vy * ny;
        if (vn < 0) {
          diver.vx -= nx * vn * 1.1;
          diver.vy -= ny * vn * 1.1;
        }
      }
      if (dist <= hr + 2.5 && !nearbyHatch) {
        nearbyHatch = hatch;
      }
    }
  }

  if (session.crankingHatchId) {
    const activeHatch = Array.isArray(level.watertightHatches)
      ? level.watertightHatches.find((h) => h.id === session.crankingHatchId)
      : null;
    if (!activeHatch || session.openedHatchIds?.has(activeHatch.id)) {
      session.crankingHatchId = null;
      session.crankingHatchProgress = 0;
    } else {
      const dist = Math.hypot(diver.x - activeHatch.x, diver.y - activeHatch.y);
      if (dist > (activeHatch.radius || 2.0) + 3.2) {
        // Swam away before unsealing
        session.crankingHatchId = null;
        session.crankingHatchProgress = 0;
        session.squadAssistActive = false;
      } else {
        // Squad-Assisted Bulkhead Equalization/Cranking: nearby AI or Co-op buddy doubles speed (v159)
        let hasSquadHelper = false;
        const helpers = [
          ...(Array.isArray(session.aiSquad) ? session.aiSquad : []),
          ...(Array.isArray(callbacks.peers) ? callbacks.peers : []),
        ];
        for (let hi = 0; hi < helpers.length; hi++) {
          const hp = helpers[hi];
          if (!hp || hp.alive === false || hp.surfaced || hp.issue) continue;
          if (Math.hypot((hp.x || 0) - activeHatch.x, (hp.y || 0) - activeHatch.y) <= 5.8) {
            hasSquadHelper = true;
            break;
          }
        }
        session.squadAssistActive = hasSquadHelper;
        const roleCrankMult = session.crewRole?.crankSpeedMult || 1.0;
        const rigCrankMult = session.rigPerf?.crankSpeedMult || 1.0;
        const crankMult = (hasSquadHelper ? 2.0 : 1.0) * roleCrankMult * rigCrankMult;
        session.crankingHatchProgress = Math.min(1, (session.crankingHatchProgress || 0) + (dt / 1.35) * crankMult);
        session.crankTickAccum = (session.crankTickAccum || 0) + dt;
        if (session.crankTickAccum >= 0.28) {
          session.crankTickAccum = 0;
          callbacks.onHatchCrank?.(session.crankingHatchProgress, activeHatch);
        }
        if (session.crankingHatchProgress >= 1) {
          session.squadAssistActive = false;
          _completeHatchOpen(session, activeHatch, callbacks, siltClouds, session.bubbles);
        }
      }
    }
  }

  // Open-Water Shot-Line Clip & Fast Controlled Zip-Descent / Safe-Rate Ascent
  let nearShotLine = false;
  if (level.isWreck && level.shotLine) {
    const shotX = level.shotLine.x ?? level.spawn?.x ?? 0;
    const shotBottom = level.shotLine.bottomY ?? level.wreckDeckY ?? 40;
    const dxLine = Math.abs(diver.x - shotX);
    const inDepthSpan = diver.y >= 1.8 && diver.y <= shotBottom - 0.8;
    nearShotLine = dxLine <= 5.0 && inDepthSpan;

    if (session.clippedToShotLine) {
      // Unclip automatically if steering hard laterally or reaching deck / surface
      if (Math.abs(ctrlX) > 0.62 || diver.y < 1.5 || diver.y >= shotBottom - 0.7) {
        session.clippedToShotLine = false;
        callbacks.onClipLine?.(false);
      } else {
        // Lock cleanly onto shot line X (immune to drift current!)
        diver.x += (shotX - diver.x) * Math.min(1, dt * 8.0);
        diver.vx *= Math.exp(-9.0 * dt);

        if (ctrlY > 0.15) {
          // Fast zip-descent (up to 7.2 m/s), auto-braking gently at gas switch buoy if still on EAN32
          const switchDepth = level.ascentSwitchDepthM ?? 22.0;
          const needTmxBrake = diveState.activeGasId === 'EAN32' && diver.y >= switchDepth - 1.5 && diver.y <= switchDepth + 3.5;
          const targetVy = needTmxBrake ? 0.25 : Math.min(7.2, 2.2 + ctrlY * 5.2);
          diver.vy += (targetVy - diver.vy) * Math.min(1, dt * 7.5);
        } else if (ctrlY < -0.15) {
          // Controlled safe-rate ascent (~9.6 m/min = 2.0 m/s), auto-holding at any active deco ceiling!
          const decoFloor = diveState.stopDepthM > 0 ? (diveState.stopDepthM <= 6 ? 5.3 : diveState.stopDepthM - 0.2) : 0;
          if (decoFloor > 0 && diver.y <= decoFloor + 0.5) {
            diver.vy += (decoFloor - diver.y) * 2.4 * dt;
            diver.vy *= Math.exp(-5.0 * dt);
          } else {
            const targetVy = Math.max(-2.05, ctrlY * 2.05);
            diver.vy += (targetVy - diver.vy) * Math.min(1, dt * 6.5);
          }
        } else {
          // Clipped hover hold against current
          diver.vy *= Math.exp(-6.5 * dt);
        }
      }
    }
  }

  // v332 Diegetic Boss Veil Breadcrumbs + Co-op Armory Muster + Wingman Draft
  session.bossVeilBreadcrumb = computeBossVeilBreadcrumb(session);
  if (session.bossVeilBreadcrumb.active && session.bossVeilBreadcrumb.distM <= 14.5 && Array.isArray(session.bubbles)) {
    session._veilBubbleAccum = (session._veilBubbleAccum || 0) + dt;
    if (session._veilBubbleAccum >= 0.48) {
      session._veilBubbleAccum = 0;
      spawnExhaustBubble(
        session.bubbles,
        session.bossVeilBreadcrumb.x + (Math.random() - 0.5) * 0.45,
        session.bossVeilBreadcrumb.y + (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.25,
        -0.55 - Math.random() * 0.35,
        { primary: false, intensity: 0.45, depthM: session.bossVeilBreadcrumb.y }
      );
    }
  }
  const wingmanMult = computeWingmanDraftBonus(diver, callbacks?.peers || [], session.siteIndex ?? 0);
  session.wingmanDraftActive = wingmanMult > 1.01;
  if (session.wingmanDraftActive) {
    diver.vx *= 1 + (wingmanMult - 1) * Math.min(1, dt * 4);
    diver.vy *= 1 + (wingmanMult - 1) * Math.min(1, dt * 4);
  }
  const coopMusterPrompt = getCoopBossMusterPrompt(session, callbacks?.peers || []);

  // Step active cave stage pressure equalization (v330: live pressurized hose transfer + Steady Lungs)
  const stageHelpers = [
    ...(Array.isArray(session.aiSquad) ? session.aiSquad : []),
    ...(Array.isArray(callbacks?.peers) ? callbacks.peers : []),
  ];
  const hasNearbyCoopForStage = stageHelpers.some(
    (p) => p && p.alive !== false && !p.surfaced && !p.down && Math.hypot((p.x || 0) - diver.x, (p.y || 0) - diver.y) <= 6.5
  );
  stepStageEqualize(session, dt, callbacks, {
    headBumpImpulse: ctx.headBumpImpulse || 0,
    boostActive: Boolean(ctx.dpvThrusting || (ctx.thrustMag || 0) > 1.05),
    hasNearbyPeer: hasNearbyCoopForStage,
  });

  // Check nearby cave stage bailout cylinder & unlined junction line-marker stations
  const nearbyStage = findNearbyStageCache(session);
  let nearbyDroppedStage = null;
  if (Array.isArray(session.droppedStages) && session.droppedStages.length > 0) {
    let bestD = 2.85;
    for (let i = 0; i < session.droppedStages.length; i++) {
      const st = session.droppedStages[i];
      const d = Math.hypot(diver.x - st.x, diver.y - st.y);
      if (d <= bestD) {
        bestD = d;
        nearbyDroppedStage = st;
      }
    }
  }

  let nearbyAnchor = null;
  if (Array.isArray(level.lineAnchors)) {
    for (let i = 0; i < level.lineAnchors.length; i++) {
      const anchor = level.lineAnchors[i];
      if (!anchor || session.placedMarkerIds?.has(anchor.id)) continue;
      if (Math.hypot(diver.x - anchor.x, diver.y - anchor.y) <= 3.6) {
        nearbyAnchor = anchor;
        break;
      }
    }
  }

  const bc = session.encounters?.beacon;
  const nearBeacon = Boolean(bc && !bc.claimed && Math.hypot(diver.x - bc.x, diver.y - bc.y) <= 4.0);

  // Check for nearby Hardcore AI buddy needing rescue, snag-cut, gas-share, or leadership assist (v157)
  let aiHelpPrompt = null;
  if (Array.isArray(session.aiSquad) && session.aiSquad.length > 0) {
    for (let i = 0; i < session.aiSquad.length; i++) {
      const b = session.aiSquad[i];
      if (!b || b.surfaced) continue;
      const d = Math.hypot(diver.x - b.x, diver.y - b.y);
      const shortName = (b.name || 'BUDDY').replace(/^🤖\s*/, '');
      if (b.alive === false && !b.rescued && !b.rescuedBy && !session.rescueTargetId && d <= 3.6) {
        aiHelpPrompt = {
          kind: 'ai-tow',
          label: `🛟 TOW ${shortName} TO EXIT [E]`,
          detail: 'Downed wingman — clip rescue line & haul to surface (+450)',
          progress: 0,
        };
        break;
      }
      if (b.alive !== false && b.issue) {
        const ik = b.issue.kind;
        if (ik === 'snagged' && d <= 3.8) {
          aiHelpPrompt = {
            kind: 'cut-net',
            label: `✂️ CUT ${shortName} FREE [E]`,
            detail: `${b.issue.title} (+175 Leadership)`,
            progress: 0,
          };
          break;
        } else if (ik === 'low-gas' && d <= 3.8) {
          aiHelpPrompt = {
            kind: 'ai-gas',
            label: `🎁 SHARE GAS W/ ${shortName} [E]`,
            detail: `${Math.round(b.activeBar || 0)} bar left — feed long hose (+175)`,
            progress: 0,
          };
          break;
        } else if ((ik === 'torch-fail' || ik === 'narcosis' || ik === 'panic') && d <= 4.6) {
          aiHelpPrompt = {
            kind: 'ai-lead',
            label: `${b.issue.icon} LEAD & CALM ${shortName} [E]`,
            detail: `${b.issue.title} · ${Math.round((b.issue.progress || 0) * 100)}% (+175)`,
            progress: b.issue.progress || 0,
          };
          break;
        }
      }
    }
  }

  // Publish contextual cave / shipwreck action prompt for HUD button
  const lairPrompt = session.secretLair ? getSecretLairActionPrompt(session) : null;
  if (lairPrompt && lairPrompt.kind === 'lair-unpin') {
    session.wreckActionPrompt = lairPrompt;
  } else if (session.activeSnagIndex >= 0) {
    const sn = level.snagZones?.[session.activeSnagIndex];
    session.wreckActionPrompt = {
      kind: 'cut-net',
      label: sn?.kind === 'linetrap' ? `✂️ CUT LINE [E]` : `✂️ CUT FREE [E]`,
      detail: sn?.label || (sn?.kind === 'linetrap' ? 'Abandoned Cave Line' : 'Tangled Net'),
      progress: 0,
    };
  } else if (session.buddySnagIndex >= 0) {
    const sn = level.snagZones?.[session.buddySnagIndex];
    session.wreckActionPrompt = {
      kind: 'cut-net',
      label: `✂️ CUT ${session.buddySnagName || 'BUDDY'} FREE [E]`,
      detail: sn?.label || 'Buddy Entangled',
      progress: 0,
    };
  } else if (session.drills?.active) {
    const ak = session.drills.active.kind;
    if (ak === 'mask-flood') {
      session.wreckActionPrompt = {
        kind: 'drill-mask',
        label: '🫧 CLEAR MASK [E]',
        detail: 'Exhale through nose to purge flood (+200)',
        progress: 0,
      };
    } else if (ak === 'torch-fail') {
      session.wreckActionPrompt = {
        kind: 'drill-torch',
        label: '🔦 BACKUP TORCH [L / E]',
        detail: 'Primary light failed — deploy backup (+200)',
        progress: 0,
      };
    } else {
      session.wreckActionPrompt = {
        kind: 'drill-freeflow',
        label: '🔧 ISOLATE VALVE [E]',
        detail: 'Free-flow 3× gas burn — feather or switch gas (+200)',
        progress: 0,
      };
    }
  } else if (coopMusterPrompt) {
    session.wreckActionPrompt = coopMusterPrompt;
  } else if (aiHelpPrompt) {
    session.wreckActionPrompt = aiHelpPrompt;
  } else if (lairPrompt) {
    session.wreckActionPrompt = lairPrompt;
  } else if (nearbyHatch) {
    const needsValve = isHatchPressurized(level, nearbyHatch) && !session.equalizedHatchIds?.has(nearbyHatch.id);
    const isCranking = session.crankingHatchId === nearbyHatch.id;
    if (needsValve) {
      session.wreckActionPrompt = {
        kind: 'equalize-valve',
        label: '🔧 EQUALIZE VALVE [E]',
        detail: `Bleed hull ΔP pressure · ${nearbyHatch.label || 'Pressurized Bulkhead'}`,
        progress: 0,
      };
    } else {
      session.wreckActionPrompt = {
        kind: 'open-hatch',
        label: isCranking ? `⚙️ CRANKING ${Math.round((session.crankingHatchProgress || 0) * 100)}%` : `⚙️ OPEN HATCH [E]`,
        detail: session.squadAssistActive
          ? `🤝 Squad Assisting Bulkhead (2×) · ${nearbyHatch.label || 'Watertight Hatch'}`
          : nearbyHatch.label || 'Watertight Hatch',
        progress: isCranking ? session.crankingHatchProgress : 0,
      };
    }
  } else if (session.stageEqualize || nearbyStage) {
    session.wreckActionPrompt = getStageActionPrompt(session, nearbyStage);
  } else if (nearbyDroppedStage) {
    session.wreckActionPrompt = {
      kind: 'retrieve-stage',
      label: `🛢 RETRIEVE ${nearbyDroppedStage.shortLabel || nearbyDroppedStage.gasId} [E]`,
      detail: `+${(nearbyDroppedStage.bar || 45) + 5} bar · ${nearbyDroppedStage.isLocal ? 'Your Staged Bottle' : `${nearbyDroppedStage.ownerName}'s Stage`}`,
      progress: 0,
    };
  } else if (nearbyAnchor) {
    session.wreckActionPrompt = {
      kind: 'place-marker',
      label: `🪢 TAG MARKER [E]`,
      detail: `+${nearbyAnchor.reelBonusM || 40}m Spool · ${nearbyAnchor.label}`,
      progress: 0,
    };
  } else if (Array.isArray(session.powerRelays) && session.powerRelays.some((r) => r && !r.active && Math.hypot(diver.x - r.x, diver.y - r.y) <= 4.0)) {
    const nearRelay = session.powerRelays.find((r) => r && !r.active && Math.hypot(diver.x - r.x, diver.y - r.y) <= 4.0);
    session.wreckActionPrompt = {
      kind: 'power-relay',
      label: '⚡ RESTORE AUX POWER [E]',
      detail: `${nearRelay.label} · 17m Floodlights · +40% DPV`,
      progress: 0,
    };
  } else if (session.blackBox && !session.blackBox.recovered && Math.hypot(diver.x - session.blackBox.x, diver.y - session.blackBox.y) <= 3.8) {
    session.wreckActionPrompt = {
      kind: 'recover-blackbox',
      label: `📟 RECOVER ${session.blackBox.isWreck ? 'BLACK BOX' : 'HYDRO-PROBE'} [E]`,
      detail: '+20% Harpoon · +25% Sonar · Reveals Site Chests & Veil',
      progress: 0,
    };
  } else if (Array.isArray(session.treasureMaps) && session.treasureMaps.some((tm) => tm && !tm.claimed && Math.hypot(diver.x - tm.x, diver.y - tm.y) <= 3.6)) {
    const nearMap = session.treasureMaps.find((tm) => tm && !tm.claimed && Math.hypot(diver.x - tm.x, diver.y - tm.y) <= 3.6);
    session.wreckActionPrompt = {
      kind: 'treasure-map',
      label: `🗺️ CLAIM TREASURE MAP [E]`,
      detail: `${nearMap.skillIcon} ${nearMap.skillLabel} · Locks Gear Beacon on Sonar`,
      progress: 0,
    };
  } else if (Array.isArray(session.treasureChests) && session.treasureChests.some((tc) => tc && !tc.opened && Math.hypot(diver.x - tc.x, diver.y - tc.y) <= 3.8)) {
    const nearChest = session.treasureChests.find((tc) => tc && !tc.opened && Math.hypot(diver.x - tc.x, diver.y - tc.y) <= 3.8);
    session.wreckActionPrompt = {
      kind: 'treasure-chest',
      label: '🧰 OPEN TREASURE CHEST [E]',
      detail: nearChest?.name || 'Sunken Brass Chest · Rare Gear or Salvage Drop',
      progress: 0,
    };
  } else if (nearBeacon) {
    session.wreckActionPrompt = {
      kind: 'claim-beacon',
      label: '📡 SUPPLY BEACON [E]',
      detail: '+30b Air · +35% DPV · 30m Loot & Threat Scan',
      progress: 0,
    };
  } else if (session.clippedToShotLine) {
    session.wreckActionPrompt = {
      kind: 'unclip-line',
      label: '🔓 UNCLIP LINE [E]',
      detail: 'Shot Line Zip Active',
      progress: 0,
    };
  } else if (nearShotLine) {
    session.wreckActionPrompt = {
      kind: 'clip-line',
      label: '⚓ CLIP SHOT LINE [E]',
      detail: 'Fast Zip Descent / Deco Hold',
      progress: 0,
    };
  } else if (!session.salvage?.liftBagActive && (session.salvage?.netTrimKg || 0) >= 12 && diver.y > 4) {
    session.wreckActionPrompt = {
      kind: 'inflate-liftbag',
      label: '🎈 DEPLOY LIFT BAG [E / Y]',
      detail: `Neutralize ${Math.round(session.salvage.payloadKg)}kg heavy salvage trim`,
      progress: 0,
    };
  } else if (!session.smb?.active && (diveState.stopDepthM || 0) >= 3 && diver.y >= 2.5 && diver.y <= 14.5) {
    session.wreckActionPrompt = {
      kind: 'deploy-smb',
      label: '🎈 SHOOT ORANGE SMB [E / U]',
      detail: 'Signal Topside boat & stabilize deco drift -65% (+120)',
      progress: 0,
    };
  } else {
    session.wreckActionPrompt = null;
  }

  ctx.peerList = peerList;
}

/**
 * Phase 3 of stepDiveSession: lateral nudges, restriction wash, deco hover, hydrodynamic drag,
 * wall & Hardcore peer collisions, Frog-Kick trim, floor/impact silt, hazards & submerged stories.
 */
function stepHydrodynamicsAndSilt(session, thrust, dt, callbacks, ctx) {
  const { level, diver, diveState, siltClouds, siltStirTimer } = session;
  const { mutatorId, ctrlX, ctrlY, thrustMag, dpvThrusting, clearanceM, peerList } = ctx;
  // Soft open-ocean lateral boundary nudge on shipwrecks so divers stay near the boat & wreck site
  if (level.isWreck && level.bounds) {
    const padX = 5.5;
    if (diver.x < level.bounds.xMin + padX) {
      diver.vx += (level.bounds.xMin + padX - diver.x) * 2.4 * dt;
    } else if (diver.x > level.bounds.xMax - padX) {
      diver.vx -= (diver.x - (level.bounds.xMax - padX)) * 2.4 * dt;
    }
  }

  // Tight cave restriction wash penalty if thrusting aggressively in narrow squeezes
  if (session.restrictWarnCooldown > 0) session.restrictWarnCooldown -= dt;
  if (clearanceM > 0 && clearanceM < 1.5 && diver.y > 6 && thrustMag > 0.72 && siltClouds.length < 130) {
    if (Math.random() < dt * 2.2) {
      const cloud = spawnSiltPlume(siltClouds, {
        x: diver.x - Math.cos(diver.angle) * 0.45,
        y: diver.y - Math.sin(diver.angle) * 0.45,
        vx: -diver.vx * 0.35 + (Math.random() - 0.5) * 0.4,
        vy: -0.25,
        radius: 0.75,
        maxRadius: 2.8,
        life: 16,
        peakAlpha: 0.62,
      });
      if (cloud) callbacks.onSiltSpawn?.(cloud);
    }
    if (session.restrictWarnCooldown <= 0) {
      session.restrictWarnCooldown = 7.0;
      callbacks.onToast?.('Tight restriction — fin gently to keep tunnel clear!', 2.4);
    }
  }

  // Gentle auto-buoyancy hover assist at ANY active deco stop depth (5.4m for 6m O2 stops for safe PPO2 1.54)
  if (diveState.stopDepthM > 0 && thrustMag < 0.15) {
    const hoverTargetY = diveState.stopDepthM <= 6 ? 5.4 : diveState.stopDepthM - 0.35;
    if (Math.abs(diver.y - hoverTargetY) < 1.5) {
      diver.vy += (hoverTargetY - diver.y) * 1.85 * dt;
      diver.vy *= Math.exp(-3.2 * dt);
    }
  }

  // Hydrodynamic anisotropic drag (glides smoothly along body axis, resists sideways drift)
  const fx = Math.cos(diver.angle);
  const fy = Math.sin(diver.angle);
  const vForward = diver.vx * fx + diver.vy * fy;
  const vSide = -diver.vx * fy + diver.vy * fx;
  const forwardDrag = Math.exp(-1.9 * dt);
  const sideDrag = Math.exp(-3.8 * dt);
  const newForward = vForward * forwardDrag;
  const newSide = vSide * sideDrag;
  diver.vx = fx * newForward - fy * newSide;
  diver.vy = fy * newForward + fx * newSide;

  const prevX = diver.x;
  const prevDepthM = Math.max(0, diver.y);
  diver.x += diver.vx * dt;
  diver.y += diver.vy * dt;

  // Spring-damped rotational inertia toward swim direction / horizontal trim
  const targetAng = computeTargetSwimAngle(diver, ctrlX, ctrlY);
  let diff = targetAng - diver.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turnStiffness = thrustMag > 0.1 ? 18 : 5;
  diver.angVel = (diver.angVel + diff * turnStiffness * dt) * Math.exp(-6.5 * dt);
  diver.angle += diver.angVel * dt;

  // Flashlight / Mounted-Speargun aim direction: smooth, weighted underwater damping (no twitchy snapping)
  const torchAim = callbacks.torchAim;
  const armedOrCombat = Boolean(session.secretLair?.weaponEquipped || session.secretLair?.combatMode);
  const curTorchAng = Number.isFinite(diver.torchAngle) ? diver.torchAngle : diver.angle;
  if (torchAim?.active && Number.isFinite(torchAim.angle)) {
    let tDiff = torchAim.angle - curTorchAng;
    while (tDiff > Math.PI) tDiff -= Math.PI * 2;
    while (tDiff < -Math.PI) tDiff += Math.PI * 2;
    const stiffness = armedOrCombat ? 7.6 : 4.8;
    const maxRate = armedOrCombat ? 6.2 : 3.4;
    const step = tDiff * (1 - Math.exp(-stiffness * dt));
    const maxStep = maxRate * dt;
    diver.torchAngle = curTorchAng + Math.max(-maxStep, Math.min(maxStep, step));
    diver.torchManualAim = true;
  } else {
    let targetAng = diver.angle;
    const nowSigMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (diver.signalText && diver.signalExpiresAt > nowSigMs && Number.isFinite(diver.signalStartedAt)) {
      const sigSpec = getScubaSignalById(diver.signalId || diver.signalText);
      const gest = computeTorchSignalGesture(sigSpec, (nowSigMs - diver.signalStartedAt) / 1000);
      if (gest) {
        targetAng = diver.angle + gest.angleOffsetRad;
        diver.strobeMod = Math.min(diver.strobeMod ?? 1, gest.strobeMod);
      }
    }
    let tDiff = targetAng - curTorchAng;
    while (tDiff > Math.PI) tDiff -= Math.PI * 2;
    while (tDiff < -Math.PI) tDiff += Math.PI * 2;
    const retStep = tDiff * (1 - Math.exp(-4.5 * dt));
    const maxRet = 3.8 * dt;
    diver.torchAngle = curTorchAng + Math.max(-maxRet, Math.min(maxRet, retStep));
    diver.torchManualAim = false;
  }

  // Cave Wall Collision & Hardcore Diver-to-Diver Physical Collision (v140)
  const hit = resolveDiverCollision(level, diver, 0.52);
  if ((session._peerBumpSoundCooldown || 0) > 0) session._peerBumpSoundCooldown = Math.max(0, session._peerBumpSoundCooldown - dt);
  if ((session._peerBumpToastCooldown || 0) > 0) session._peerBumpToastCooldown = Math.max(0, session._peerBumpToastCooldown - dt);
  let peerHit = { collided: false, impactSpeed: 0, hitPeer: null, nx: 0, ny: 0, pushCount: 0 };
  if (
    session.difficulty === 'hardcore' &&
    peerList &&
    peerList.length > 0 &&
    !diver.surfaced &&
    diveState.alive &&
    (session.simTimeSec >= 2.0 || diver.y > 2.2)
  ) {
    peerHit = resolveDiverPeerCollisions(level, diver, peerList, {
      excludePeerId: session.rescueTargetId || '',
    });
  }
  // v169/v171 Frog-Kick vs. Flutter-Kick Trim Physics: level controlled swimming = frog-kick, boosted/steep/panicked = flutter-kick
  const pitchSin = Math.abs(Math.sin(diver.angle));
  const isBoosting = Boolean(thrust?.boost || dpvThrusting);
  if (thrustMag < 0.14) {
    diver.finTechnique = 'glide';
  } else if (!isBoosting && pitchSin < 0.55 && (diveState.panicLevel || 0) < 0.45) {
    diver.finTechnique = 'frog';
  } else {
    diver.finTechnique = 'flutter';
  }
  const nearSiltyFloor = diver.y > 4.0 && evaluateCaveSDF(level, diver.x, diver.y + 2.1) >= 0;
  diver.nearSiltyFloor = nearSiltyFloor;
  if (session.trimStats && diver.y > 4.0 && diveState.alive) {
    if (diver.finTechnique === 'frog') session.trimStats.frogSec += dt;
    else if (diver.finTechnique === 'flutter' && (nearSiltyFloor || (diveState.panicLevel || 0) >= 0.45)) {
      // Only penalize flutter trim when washing a silty floor or panicking (vertical shaft climbs stay fair!)
      session.trimStats.flutterSec += dt;
    }
  }
  stepDiverBody(diver, dt, {
    thrustMag,
    level,
    lungFill: session.breath?.lungFill,
    finTechnique: diver.finTechnique,
  });
  // v327 Hydrodynamic Avatar Jiggle Physics + Mid-Dive Water Dance Choreography
  if (session.waterDance?.active) {
    session.waterDance.elapsedSec = (session.waterDance.elapsedSec || 0) + dt;
    // Gently float & emit celebratory underwater bubble stream while water-dancing
    if (session.bubbles.length < MAX_BUBBLES && Math.random() < dt * 7.5) {
      session.bubbles.push({
        x: diver.x + (Math.random() - 0.5) * 0.75,
        y: diver.y + (Math.random() - 0.5) * 0.45,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.75 - Math.random() * 0.65,
        r: 0.055 + Math.random() * 0.075,
        life: 1.6 + Math.random() * 1.1,
      });
    }
    // High-speed boost or firing harpoon smoothly transitions out of Water Dance
    if (session.secretLair?.recoilSec > 0.05 || session.waterDance.elapsedSec > 18) {
      session.waterDance.active = false;
    }
  }
  if (session.waterJiggle) {
    stepWaterJigglePhysics(session.waterJiggle, diver, dt, session.simTimeSec || 0, {
      waterDance: session.waterDance,
      recoilImpulse: session.secretLair?.recoilSec > 0.04 ? 1.0 : 0,
    });
  }
  diver.waterDance = session.waterDance || null;
  diver.waterJiggle = session.waterJiggle || null;

  const netSpeed = dt > 0 ? Math.hypot(diver.x - prevX, diver.y - prevDepthM) / dt : 0;
  const pushingAgainstRock = hit.collided && thrustMag > 0.2 && netSpeed < 1.25 * thrustMag;
  if (pushingAgainstRock) {
    session.stuckDuration = Math.min(6, (session.stuckDuration || 0) + dt);
  } else {
    session.stuckDuration = Math.max(0, (session.stuckDuration || 0) - dt * 2.5);
  }
  const isStuck = pushingAgainstRock || (session.stuckDuration > 0.25 && thrustMag > 0.15);

  let headBumpImpulse = 0;
  if (hit.collided && hit.impactSpeed > 0.85) {
    // Ceiling/overhead rock bump spikes adrenaline extra hard
    headBumpImpulse = hit.impactSpeed * (hit.ny < -0.25 ? 1.4 : 1.0);
  }
  if (peerHit.collided && peerHit.impactSpeed > 0.75) {
    headBumpImpulse = Math.max(headBumpImpulse, peerHit.impactSpeed * 0.75);
    if ((session._peerBumpSoundCooldown || 0) <= 0) {
      session._peerBumpSoundCooldown = 0.45;
      callbacks.onImpactSound?.(Math.min(2.8, peerHit.impactSpeed * 0.9));
    }
    if (peerHit.impactSpeed > 1.15 && diver.y > 4.0) {
      const puff = emitImpactSilt(siltClouds, diver.x, diver.y, -peerHit.nx, -peerHit.ny, peerHit.impactSpeed * 0.75, 'hardcore');
      if (puff.length > 0) callbacks.onSiltSpawn?.(puff[0]);
    }
    if (peerHit.impactSpeed > 1.35 && (session._peerBumpToastCooldown || 0) <= 0) {
      session._peerBumpToastCooldown = 5.5;
      callbacks.onToast?.(
        `⚠️ Tank bump with ${peerHit.hitPeer?.name || 'Buddy'}! Hold single-file spacing in Hardcore.`,
        2.4
      );
    }
  }

  if (siltStirTimer.warnCooldown > 0) siltStirTimer.warnCooldown -= dt;
  const isSiltStorm = mutatorId === 'silt-storm';
  const curSwimSpeed = Math.hypot(diver.vx || 0, diver.vy || 0);
  const siltGhostSuppressed = Boolean(session.rigPerf?.siltGhost) && !dpvThrusting && curSwimSpeed < 1.8;
  const heavyWash = siltGhostSuppressed
    ? false
    : stirFloorSilt(level, diver, siltClouds, {
        dt,
        thrustMag,
        timerState: siltStirTimer,
        onSpawn: callbacks.onSiltSpawn,
        difficulty: session.difficulty || 'standard',
        dpvBoost: dpvThrusting,
        mutatorMult: (isSiltStorm ? 1.75 : 1.0) * (session.rigPerf?.siltStirMult || 1.0),
        finTechnique: diver.finTechnique || 'frog',
      });
  if (isSiltStorm && diver.y > 5.0 && thrustMag > 0.18 && siltClouds.length < 135 && Math.random() < dt * 0.85) {
    const wisp = spawnSiltPlume(siltClouds, {
      x: diver.x - Math.cos(diver.angle) * 0.65 + (Math.random() - 0.5) * 0.7,
      y: diver.y - Math.sin(diver.angle) * 0.45 + 0.35,
      vx: -diver.vx * 0.3 + (Math.random() - 0.5) * 0.35,
      vy: -0.22 - Math.random() * 0.25,
      radius: 0.72,
      maxRadius: 2.9,
      life: 18,
      peakAlpha: 0.58,
    });
    if (wisp) callbacks.onSiltSpawn?.(wisp);
  }
  if (heavyWash && siltStirTimer.warnCooldown <= 0) {
    siltStirTimer.warnCooldown = 5.5;
    if (session.runMilestones) session.runMilestones.heavySiltEvents += 1;
    if (session.trimStats) {
      session.trimStats.blowouts += 1;
      session.trimStats.zeroSiltMaster = false;
    }
    callbacks.onToast?.(
      dpvThrusting
        ? 'DPV propwash stirring heavy silt! Lift off bottom or toggle DPV off [V].'
        : diver.finTechnique === 'flutter'
          ? 'Flutter-kick silt blowout! Level trim & ease thrust for clean frog-kick.'
          : 'Fin wash stirring floor silt! Lift off the bottom for visibility.',
      2.2
    );
  }
  if (session.trimStats) {
    const activeSec = session.trimStats.frogSec + session.trimStats.flutterSec;
    const frogRatio = activeSec > 1.5 ? session.trimStats.frogSec / activeSec : 1;
    const blowoutPen = session.trimStats.blowouts * 18;
    session.trimStats.disciplinePct = Math.max(0, Math.min(100, Math.round(frogRatio * 100 - blowoutPen)));
    session.trimStats.zeroSiltMaster = session.trimStats.blowouts === 0 && session.trimStats.disciplinePct >= 75;
  }

  // v169 Wetnotes Survey Slate: spot uncollected relics illuminated by primary torch or proximity
  if (session.spottedArtifacts && level.collectibles?.length) {
    const tang = Number.isFinite(diver.torchAngle) ? diver.torchAngle : diver.angle;
    const tfx = Math.cos(tang);
    const tfy = Math.sin(tang);
    const torchActive = diver.torchOn !== false;
    for (let ci = 0; ci < level.collectibles.length; ci++) {
      const item = level.collectibles[ci];
      if (session.collectedIds?.has(item.id) || session.spottedArtifacts.has(item.id)) continue;
      const cdx = item.x - diver.x;
      const cdy = item.y - diver.y;
      const cdist = Math.hypot(cdx, cdy);
      const relicBonusM = session.rigPerf?.relicGlowBonusM || 0;
      if (cdist <= 5.2 + relicBonusM * 0.4 || (torchActive && cdist <= 13.5 + relicBonusM && (cdx * tfx + cdy * tfy) / Math.max(0.01, cdist) > 0.72)) {
        session.spottedArtifacts.add(item.id);
      }
    }
  }

  if (hit.collided && hit.impactSpeed > 1.1) {
    callbacks.onImpactSound?.(hit.impactSpeed);
    const spawned = emitImpactSilt(
      siltClouds,
      diver.x,
      diver.y,
      hit.nx,
      hit.ny,
      hit.impactSpeed,
      isSiltStorm ? 'hardcore' : (session.difficulty || 'standard')
    );
    if (spawned.length > 0) {
      callbacks.onSiltSpawn?.(spawned[0]);
    }
    if (hit.impactSpeed > 2.4 && siltStirTimer.warnCooldown <= 0) {
      siltStirTimer.warnCooldown = 4.5;
      if (session.runMilestones) session.runMilestones.heavySiltEvents += 1;
      callbacks.onToast?.('Cave impact! Dense silt cloud reducing visibility.', 2.4);
    }
  }

  // Reactive Cave & Wreck Hazards: Cold Thermoclines, Overhead Bubble Percolation & Shifting Surge Hatches (v141)
  const hazRes = stepDynamicHazards(session, dt, callbacks);
  // Submerged Storytelling Set-Pieces: Torch-lit lore discovery, Air Dome calm & Topside Radio Chatter (v155/v156)
  session.spaceClearanceM = Math.max(0.5, -evaluateCaveSDF(level, diver.x, diver.y));
  // Tactile Tight-Squeeze Restriction Dust & Cylinder Scrape Foley (v168)
  session.inTightSqueeze = session.spaceClearanceM < 0.88 && diver.y > 5.0;
  if (session._tankScrapeCooldown > 0) session._tankScrapeCooldown = Math.max(0, session._tankScrapeCooldown - dt);
  const diverSpeed = Math.hypot(diver.vx || 0, diver.vy || 0);
  if (session.inTightSqueeze && (diverSpeed > 0.72 || hit.collided)) {
    if (session._tankScrapeCooldown <= 0 && (hit.collided || diverSpeed > 1.15)) {
      session._tankScrapeCooldown = 1.65;
      callbacks.onTankScrape?.(Math.min(1, 0.45 + diverSpeed * 0.25));
    }
    if (Array.isArray(session.squeezeDust) && session.squeezeDust.length < 36 && Math.random() < dt * 16) {
      session.squeezeDust.push({
        x: diver.x + (Math.random() - 0.5) * 0.55,
        y: diver.y - 0.28 + (Math.random() - 0.5) * 0.25,
        vx: -diver.vx * 0.22 + (Math.random() - 0.5) * 0.35,
        vy: 0.12 + Math.random() * 0.28,
        r: 0.04 + Math.random() * 0.06,
        life: 0.9 + Math.random() * 0.8,
        maxLife: 1.7,
        isRust: Boolean(level.isWreck),
      });
    }
  }
  if (Array.isArray(session.squeezeDust) && session.squeezeDust.length > 0) {
    for (let i = session.squeezeDust.length - 1; i >= 0; i--) {
      const p = session.squeezeDust[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-2.2 * dt);
      p.life -= dt;
      if (p.life <= 0) session.squeezeDust.splice(i, 1);
    }
  }
  if (session.stories) {
    stepSubmergedStories(session.stories, diver, session.simTimeSec, callbacks, diveState, dt);
    const ch = session.stories.chatterSent;
    if (ch) {
      if (!ch.plunge && session.simTimeSec > 2.6 && diver.y > 2.4) {
        ch.plunge = true;
        callbacks.onTopsideChatter?.(getTopsideRadioChatter('plunge', level), 'plunge');
      }
      if ((diveState.stopDepthM || 0) > 0) session._hadDecoCeiling = true;
      if (!ch.decoClear && session._hadDecoCeiling && (diveState.stopDepthM || 0) === 0 && diver.y <= 8.0 && diver.y > 0.8) {
        ch.decoClear = true;
        callbacks.onTopsideChatter?.(getTopsideRadioChatter('decoClear', level), 'decoClear');
      }
      if (!ch.recovery && (session.carryingBody || (session.salvage?.payloadKg || 0) >= 12) && diver.vy < -0.35) {
        ch.recovery = true;
        callbacks.onTopsideChatter?.(getTopsideRadioChatter('recovery', level), 'recovery');
      }
    }
  }
  ctx.prevDepthM = prevDepthM;
  ctx.isStuck = isStuck;
  ctx.headBumpImpulse = headBumpImpulse;
  ctx.hazRes = hazRes;
}

/**
 * Phase 4 of stepDiveSession: crew role offgassing, contracts, physiology, gas-switch coaching,
 * checkpoints, recovery, exploration grid, collectibles, reel, swell, dSMB, black box & bubbles.
 */
function stepPhysiologyAndObjectives(session, dt, callbacks, ctx) {
  const { level, ascentConfig, diver, diveState, checkpointsHit, siltClouds } = session;
  const { mutatorId, exertion, effectiveExertion, thrustMag, prevDepthM, isStuck, headBumpImpulse, hazRes } = ctx;
  // Apply Crew Specialty Role subtle perks & evaluate Dynamic Expedition Contracts (v156 / v171 real compartment offgassing)
  const role = session.crewRole;
  if (role && role.id === 'safety' && diveState.stopDepthM > 0 && Math.abs(diver.y - diveState.stopDepthM) <= 1.8 && Array.isArray(diveState.compartments)) {
    // Gas & Deco Safety role accelerates inert-gas offgassing smoothly (~14% faster at stop depth)
    const ambBar = 1 + Math.max(0, diver.y) / 10;
    const activeMix = diveState.mixes?.[diveState.activeGasId];
    const inspN2 = Math.max(0, (ambBar - 0.0627) * (activeMix?.fN2 ?? 0));
    const inspHe = Math.max(0, (ambBar - 0.0627) * (activeMix?.fHe ?? 0));
    for (let ci = 0; ci < diveState.compartments.length; ci++) {
      const c = diveState.compartments[ci];
      if (c.pN2 > inspN2) c.pN2 = Math.max(inspN2, c.pN2 - (c.pN2 - inspN2) * dt * 0.018);
      if (c.pHe > inspHe) c.pHe = Math.max(inspHe, c.pHe - (c.pHe - inspHe) * dt * 0.025);
    }
  }
  session._contractEvalTimer = (session._contractEvalTimer || 0) + dt;
  if (session._contractEvalTimer >= 0.45) {
    session._contractEvalTimer = 0;
    evaluateDiveContracts(session, callbacks);
  }

  // Step physiology & dive computer — FROZEN cleanly during Secret Lair Combat Mode so the fight is pure swim + dodge + shoot!
  if (session.secretLair?.combatMode) {
    diveState.depthM = Math.max(0, diver.y);
    diveState.diveTimeSec = (diveState.diveTimeSec || 0) + dt;
    diveState.narcosisLevel = 0;
    diveState.panicLevel = 0;
  } else {
    // v327 Unified Auto-Regulated Air Supply: automatically maintains optimal breathing blend for depth
    // and mirrors ONE unified air tank pressure so players never manually switch EAN32/TMX/O2 mid-dive!
    if (session.autoRegulateGas && diveState?.tanks) {
      const curDepth = Math.max(0, diver.y);
      const ascendingAuto = Boolean(session.checkpointsHit?.size >= (level?.checkpoints?.length || 1));
      const optimalId = getRecommendedGas({ ...diveState, depthM: curDepth }, { ascending: ascendingAuto });
      if (optimalId && optimalId !== diveState.activeGasId && diveState.tanks[optimalId]) {
        // Transfer unified tank bar ratio seamlessly so switching internal blend never adds or loses air
        const curTank = diveState.tanks[diveState.activeGasId];
        const curMix = (diveState.mixes || {})[diveState.activeGasId];
        const nextTank = diveState.tanks[optimalId];
        const nextMix = (diveState.mixes || {})[optimalId];
        if (curTank && curMix && nextTank && nextMix) {
          const frac = Math.max(0, Math.min(1.5, curTank.bar / Math.max(1, curMix.startBar || 200)));
          nextTank.bar = frac * (nextMix.startBar || 200);
          nextTank.litersRemaining = nextTank.bar * (nextMix.tankVolumeL || 18);
        }
        switchGas(diveState, optimalId);
      }
      // Keep PPO2 safely clamped in nominal band during rapid depth transitions
      diveState.cnsPercent = Math.min(diveState.cnsPercent || 0, 12);
      diveState.hypoxiaStress = 0;
    }
    const safePrevDepthM = Number.isFinite(session._updraftSafeDepthM) ? session._updraftSafeDepthM : prevDepthM;
    session._updraftSafeDepthM = undefined;
    stepDivePhysiology(diveState, {
      depthM: Math.max(0, diver.y),
      prevDepthM: safePrevDepthM,
      dt,
      exertion: effectiveExertion,
      headBumpImpulse,
      isStuck,
      thrustMag,
      gasBurnMultiplier:
        (mutatorId === 'iron-lungs' ? 1.35 : 1.0) *
        (Array.isArray(session.modifiers) && session.modifiers.includes('iron-lung') ? 1.28 : 1.0) *
        (session.drills?.active?.kind === 'free-flow' ? 3.0 : 1.0) *
        (hazRes.gasRateMult || 1.0) *
        (session.hydrology?.gasBurnMult || 1.0) *
        (role?.gasBurnMult || 1.0) *
        (session.rigPerf?.gasBurnMult || 1.0) *
        ((session.steadyLungsTimer || 0) > 0 ? STAGE_STEADY_LUNGS_BURN_MULT : 1.0) *
        (session.spareStageDropped ? 0.9 : 1.0) *
        (session.rankProfile?.perks?.gasBurnMult || 1.0) *
        (diver.y >= 22 ? (session.playstyleBuild?.perks?.deepAirBurnMult ?? 1.0) : 1.0),
      decoOffgasMult:
        (role?.decoClearMult || 1.0) *
        (session.rigPerf?.decoOffgasMult || 1.0) *
        (session.decoMastery?.masteryActive ? 1.22 : 1.0) *
        (session.autoRegulateGas ? 2.5 : 1.0),
      narcResist: session.rigPerf?.narcResist || 0,
      narcDepthBonusM: session.rigPerf?.narcDepthBonusM || 0,
      bumpArmor: session.rigPerf?.bumpArmor || 0,
      armorDR: session.rigPerf?.armorDR || 0,
      shieldActive: Boolean(diver.maxShield > 0 && (diver.shield || 0) > 1),
    });
    if (headBumpImpulse > 0.25 && diver.maxShield > 0 && (diver.shield || 0) > 0) {
      diver.shield = Math.max(0, diver.shield - Math.min(diver.shield, headBumpImpulse * 4.5));
      diver.shieldRegenDelay = Math.max(diver.shieldRegenDelay || 0, 3.2);
      diver.shieldHitFlash = Math.max(diver.shieldHitFlash || 0, 0.45);
    }

    // Steady-Trim Decompression Mastery & Clean Deco-Clear Milestone Tracking (v214)
    const dm = session.decoMastery;
    if (dm) {
      const stopM = diveState.stopDepthM || 0;
      const curD = Math.max(0, diver.y);
      const lockSec = session.rigPerf?.halcyonDecoFastLock ? 0.7 : 1.4;
      dm.targetStopM = stopM;
      if (stopM > 0 && diveState.ceilingM > 0.4) {
        dm.hadCeiling = true;
        const depthErr = Math.abs(curD - stopM);
        const calmTrim = Math.abs(diver.vy || 0) <= 0.55;
        dm.inStopZone = depthErr <= 1.35;
        dm.idealGas =
          Boolean(diveState.ccrEnabled) ||
          (stopM <= 6.5 ? diveState.activeGasId === 'O2' : diveState.activeGasId === 'EAN32' || diveState.activeGasId === 'O2');
        if (dm.inStopZone && calmTrim) {
          dm.steadySec = Math.min(30, dm.steadySec + dt);
          dm.totalSteadySec += dt;
          dm.masteryActive = dm.steadySec >= lockSec;
          if (dm.masteryActive && dm.bonusScore < 250) {
            dm.bonusScore = Math.min(250, dm.bonusScore + dt * (dm.idealGas ? 18 : 12));
          }
        } else {
          dm.steadySec = Math.max(0, dm.steadySec - dt * 1.6);
          dm.masteryActive = dm.steadySec >= lockSec;
        }
      } else {
        if (dm.hadCeiling && diveState.alive) {
          dm.stopsCleared += 1;
          dm.hadCeiling = false;
          const roundedBonus = Math.round(dm.bonusScore);
          recordDiveHighlight(session, {
            kind: 'moment',
            icon: '🫧',
            label: roundedBonus > 0 ? `Clean Deco (+${roundedBonus} Trim pts)` : 'Decompression Cleared',
            depthM: curD,
          });
          callbacks.onToast?.(
            roundedBonus > 0
              ? `✅ Deco Cleared! Steady-Trim Offgas Mastery (+${roundedBonus} pts)`
              : '✅ Decompression ceiling cleared — safe to surface!',
            3.4
          );
        }
        dm.inStopZone = false;
        dm.steadySec = 0;
        dm.masteryActive = false;
        dm.idealGas = false;
      }
    }
    if (session.milestones && session.exploreCells?.length > 8) {
      const pct = (session.exploredCells.size / session.exploreCells.length) * 100;
      if (!session.milestones.mapped100 && pct >= 99) {
        session.milestones.mapped100 = true;
        callbacks.onToast?.('🧭 100% Site Mapped! Complete Expedition Survey!', 3.2);
      }
    }

    if (session.hrWarnCooldown > 0) session.hrWarnCooldown -= dt;
    if (diveState.heartRateBpm >= 145 && session.hrWarnCooldown <= 0) {
      session.hrWarnCooldown = 6.5;
      callbacks.onToast?.('Heart rate spiking! Stop swimming & calm down to conserve gas.', 3.0);
    }
  }

  const curDepthM = Math.max(0, diver.y);
  const ascendingPhase = checkpointsHit.has(ascentConfig.turnaroundId);

  // Early descent gas-switch coaching (suppressed in Pure Combat Mode!)
  if (session.secretLair?.combatMode) {
    // No gas-switch warnings during Secret Lair combat
  } else if (curDepthM < 16.0) {
    session.tmxSwitchWarned = false;
    session.tmxDangerWarned = false;
  } else if (!ascendingPhase && diveState.activeGasId === 'EAN32' && diveState.tanks?.TMX1455?.bar > 1) {
    const deepMixName = diveState.mixes?.TMX1455?.name || 'TMX 14/55';
    if (!session.tmxSwitchWarned && curDepthM >= 22.0) {
      session.tmxSwitchWarned = true;
      callbacks.onToast?.(`22m · Switch to ${deepMixName} [2] for deeper descent.`, 2.8);
    } else if (!session.tmxDangerWarned && curDepthM >= 28.0) {
      session.tmxDangerWarned = true;
      callbacks.onAlarm?.('warn');
      callbacks.onToast?.(`${Math.round(curDepthM)}m on EAN32 · Switch to ${deepMixName} [2] now.`, 3.2);
    }
  }

  if (!session.thirdWarned && diver.y > 8 && !ascendingPhase) {
    const activeTank = diveState.tanks?.[diveState.activeGasId];
    if (activeTank && diveState.activeGasId !== 'O2' && activeTank.bar <= 133) {
      session.thirdWarned = true;
      callbacks.onToast?.(`Rule of Thirds (${Math.round(activeTank.bar)} bar on ${diveState.activeGasId}) — verify return reserve!`, 3.2);
    }
  }

  if (diveState.criticalAlarm) {
    callbacks.onAlarm?.('critical');
  } else if (diveState.warnings.length > 0) {
    callbacks.onAlarm?.('warn');
  }

  // Subtle refractive halocline crossing cue (v193)
  const haloY = Number.isFinite(level?.haloclineY)
    ? level.haloclineY
    : session.hazards?.halocline?.enabled
      ? session.hazards.halocline.depthM
      : NaN;
  if (Number.isFinite(haloY)) {
    const side = curDepthM >= haloY ? 1 : -1;
    if (session._lastHaloclineSide && session._lastHaloclineSide !== side) {
      callbacks.onHaloclineCross?.(side > 0);
    }
    session._lastHaloclineSide = side;
  }

  // Auto-bookmark Deepest Depth & Closest Brush with Death for the Debrief Black-Box Highlight Reel (v160)
  if (curDepthM >= 10 && curDepthM >= (session._peakHighlightDepthM || 0) + 3.5) {
    session._peakHighlightDepthM = curDepthM;
    recordDiveHighlight(session, {
      kind: 'deepest',
      icon: '⬇️',
      label: `Peak ${Math.round(curDepthM)}m`,
      depthM: curDepthM,
    });
  }
  const activeTankBar = diveState.tanks?.[diveState.activeGasId]?.bar ?? 200;
  const crisisScore = Math.max(
    diveState.criticalAlarm ? 0.9 : 0,
    (diveState.cnsPercent || 0) / 100,
    (diveState.hypoxiaStress || 0) / 100,
    (diveState.dcsStress || 0) / 100,
    activeTankBar <= 20 ? 0.78 : 0
  );
  if (crisisScore >= 0.58 && crisisScore > (session._closeCallSeverity || 0) + 0.08) {
    session._closeCallSeverity = crisisScore;
    recordDiveHighlight(session, {
      kind: 'close-call',
      icon: '⚡',
      label: activeTankBar <= 20 ? `Close Call (${Math.round(activeTankBar)}b)` : `Close Call (${Math.round(curDepthM)}m)`,
      depthM: curDepthM,
    });
  }

  // Checkpoints (on shipwrecks, gate post-turnaround ascent checkpoints so shot-line cp5/cp6 don't auto-fire during descent!)
  const turnaroundIdx = level.isWreck
    ? level.checkpoints.findIndex((c) => c.id === ascentConfig.turnaroundId)
    : -1;
  for (let i = 0; i < level.checkpoints.length; i++) {
    const cp = level.checkpoints[i];
    if (turnaroundIdx >= 0 && i > turnaroundIdx && !ascendingPhase) continue;
    if (!checkpointsHit.has(cp.id) && Math.hypot(diver.x - cp.x, diver.y - cp.y) <= cp.radius) {
      checkpointsHit.add(cp.id);
      callbacks.onCheckpoint?.(cp);
    }
  }

  // Optional Fallen Diver Recovery Mission Target (disabled in gear-only streamlined dives)
  const rt = session.gearOnlyLoot ? null : level.recoveryTarget;
  if (rt && !session.bodyRecovered && Math.hypot(diver.x - rt.x, diver.y - rt.y) <= (rt.radius || 3.8)) {
    session.bodyRecovered = true;
    session.carryingBody = true;
    session.collectBursts.push({
      x: rt.x,
      y: rt.y,
      points: rt.points || 1500,
      kind: 'recovery',
      age: 0,
      duration: 1.8,
    });
    callbacks.onBodyRecovered?.(rt);
  }

  // Cave exploration grid completeness (shared vision/light sweep, movement-gated to avoid 60Hz O(cells) scans)
  if (session.exploreCells && session.exploredCells) {
    const dxExp = diver.x - (session._lastExploreX ?? -9999);
    const dyExp = diver.y - (session._lastExploreY ?? -9999);
    if (dxExp * dxExp + dyExp * dyExp >= 1.0) {
      session._lastExploreX = diver.x;
      session._lastExploreY = diver.y;
      if (markExploredAround(session.exploreCells, session.exploredCells, diver.x, diver.y, 4.4, session.exploredGrid) > 0) {
        session.exploredPct = Math.round(
          (session.exploredCells.size / Math.max(1, session.exploreCells.length)) * 100
        );
      }
    }
  }

  // Cave collectibles pickup & burst popup particles (skipped in gear-only streamlined dives)
  const collectibles = session.gearOnlyLoot ? [] : (level.collectibles || []);
  for (const item of collectibles) {
    const pickupR = Number.isFinite(item.radius) ? item.radius : 1.35;
    if (!session.collectedIds.has(item.id) && Math.hypot(diver.x - item.x, diver.y - item.y) <= pickupR) {
      session.collectedIds.add(item.id);
      session.collectBursts.push({
        x: item.x,
        y: item.y,
        points: item.points || 200,
        kind: item.kind || 'crystal',
        age: 0,
        duration: 1.35,
      });
      callbacks.onCollect?.(item);
    }
  }
  // World-Found Sunken Gear Caches (v216 Zelda/Diablo world discovery loot crates!)
  if (Array.isArray(session.worldGearCaches) && session.worldGearCaches.length > 0) {
    for (let i = 0; i < session.worldGearCaches.length; i++) {
      const gc = session.worldGearCaches[i];
      if (!gc || gc.opened) continue;
      if (Math.hypot(diver.x - gc.x, diver.y - gc.y) <= (gc.radius || 1.9)) {
        gc.opened = true;
        gc.openedAt = session.simTimeSec || 0;
        session.gearCacheBonusScore = (session.gearCacheBonusScore || 0) + 300;
        session.collectBursts.push({
          x: gc.x,
          y: gc.y,
          points: 300,
          kind: 'gear-cache',
          age: 0,
          duration: 1.85,
        });
        recordDiveHighlight(session, {
          kind: 'moment',
          icon: gc.icon || '📦',
          label: `Found Gear: ${gc.itemName || gc.itemId}`,
          depthM: Math.max(0, gc.y),
        });
        callbacks.onToast?.(`📦 SUNKEN GEAR FOUND · ${gc.itemName || gc.itemId} (${gc.tier?.toUpperCase() || 'RARE'}) — Unlocked in Gear Workshop!`, 4.4);
        callbacks.onWorldGearFound?.(gc);
      }
    }
  }
  // First-Dive Explorer Whisper once diver descends past the quiet surface basin (v222)
  if (session.isFirstDive && !session._firstDiveTipShown && diver.y >= 6.5 && !session.isProvingGrounds) {
    session._firstDiveTipShown = true;
    callbacks.onToast?.('✨ Explorer Tip: Watch for glowing Gear Caches & Sunken Brass Chests along the cavern shelves!', 4.4);
  }
  // v230: Direct close-contact swim-through pickup for Waterproof Treasure Maps
  if (Array.isArray(session.treasureMaps) && session.treasureMaps.length > 0) {
    for (let i = 0; i < session.treasureMaps.length; i++) {
      const tm = session.treasureMaps[i];
      if (!tm || tm.claimed) continue;
      if (Math.hypot(diver.x - tm.x, diver.y - tm.y) <= 2.15) {
        collectTreasureMap(session, tm, callbacks);
      }
    }
  }
  // v220: Direct close-contact swim-through pickup for discoverable Sunken Treasure Chests
  if (Array.isArray(session.treasureChests) && session.treasureChests.length > 0) {
    for (let i = 0; i < session.treasureChests.length; i++) {
      const tc = session.treasureChests[i];
      if (!tc || tc.opened) continue;
      if (Math.hypot(diver.x - tc.x, diver.y - tc.y) <= 1.75) {
        openTreasureChest(session, tc, callbacks);
      }
    }
  }
  if (session.collectBursts && session.collectBursts.length > 0) {
    for (let i = session.collectBursts.length - 1; i >= 0; i--) {
      session.collectBursts[i].age += dt;
      if (session.collectBursts[i].age >= session.collectBursts[i].duration) {
        session.collectBursts.splice(i, 1);
      }
    }
  }

  // Auto-commit deployable guideline reel vertices every 4.2m while reeling
  if (session.reelingActive && session.guidelineChains.length > 0) {
    const chain = session.guidelineChains[session.guidelineChains.length - 1];
    const last = chain[chain.length - 1];
    if (last) {
      const dx = diver.x - last.x;
      const dy = diver.y - last.y;
      const segLen = Math.hypot(dx, dy);
      if (segLen >= session.reelRemainingM && session.reelRemainingM > 0) {
        const ratio = segLen > 0 ? session.reelRemainingM / segLen : 0;
        chain.push({ x: last.x + dx * ratio, y: last.y + dy * ratio });
        session.reelRemainingM = 0;
        session.reelingActive = false;
        callbacks.onToast?.('Guideline spool empty! End anchor set.', 2.8);
        callbacks.onGuidelineSync?.(session.guidelineChains);
      } else if (segLen >= 4.2 || (segLen >= 1.6 && evaluateCaveSDF(level, (last.x + diver.x) * 0.5, (last.y + diver.y) * 0.5) > -0.55)) {
        chain.push({ x: diver.x, y: diver.y });
        session.reelRemainingM = Math.max(0, session.reelRemainingM - segLen);
        callbacks.onGuidelineSync?.(session.guidelineChains);
      }
    }
  }

  stepBubbles(session, dt, callbacks, exertion);
  stepDynamicEncounters(session, dt, callbacks);
  // Shallow-water surface weather swell near open basins / shipwrecks (v137)
  if (session.weather?.swellStrength > 0 && diver.y < 9.5 && diveState.alive) {
    let nearOpenBasin = Boolean(level.isWreck);
    if (!nearOpenBasin && Array.isArray(level.openBasins)) {
      for (let i = 0; i < level.openBasins.length; i++) {
        const b = level.openBasins[i];
        if (diver.x >= b.xMin - 4 && diver.x <= b.xMax + 4) {
          nearOpenBasin = true;
          break;
        }
      }
    }
    if (nearOpenBasin) {
      const swell = computeWeatherSwellForce(session.weather, diver.y, session.simTimeSec, { nearOpenBasin });
      diver.vx += swell.ax * dt;
      diver.vy += swell.ay * dt;
    }
  }
  stepBioWake(session, dt, callbacks.peers);
  stepSurfaceRipples(session, dt, callbacks.peers);
  if (session.buddyPing) {
    session.buddyPing.timer = Math.max(0, session.buddyPing.timer - dt);
    if (Array.isArray(callbacks.peers) && session.buddyPing.targetId) {
      const livePeer = callbacks.peers.find((p) => p && p.id === session.buddyPing.targetId);
      if (livePeer) {
        session.buddyPing.x = livePeer.x;
        session.buddyPing.y = livePeer.y;
      }
    }
    if (session.buddyPing.timer <= 0) session.buddyPing = null;
  }
  if (Array.isArray(session.airShareBeams) && session.airShareBeams.length > 0) {
    for (let i = session.airShareBeams.length - 1; i >= 0; i--) {
      session.airShareBeams[i].timer -= dt;
      if (session.airShareBeams[i].timer <= 0) session.airShareBeams.splice(i, 1);
    }
  }
  // Step deployed Delayed Surface Marker Buoy (dSMB): rockets to surface, stabilizes drift -65% & summons Topside spotlight (v162)
  if (session.smb?.active) {
    const smb = session.smb;
    smb.riseSec = (smb.riseSec || 0) + dt;
    if (!smb.surfaced) {
      smb.y = Math.max(smb.targetY || 0.28, smb.y - dt * 5.6);
      if (Array.isArray(session.bubbles) && Math.random() < dt * 16) {
        spawnExhaustBubble(session.bubbles, smb.x, smb.y + 0.3, (Math.random() - 0.5) * 0.3, -1.2, {
          primary: false,
          intensity: 0.7,
          depthM: smb.y,
        });
      }
      if (smb.y <= (smb.targetY || 0.28) + 0.05) {
        smb.surfaced = true;
        if (!smb.topsideAckSent) {
          smb.topsideAckSent = true;
          callbacks.onTopsideChatter?.(
            '🚤 TOPSIDE: Visual on your orange dSMB! Holding boat spotlight overhead — complete your deco safely.',
            'smb'
          );
        }
      }
    }
    // Keep anchor reel following diver while within 6.8m horizontally & dampen tidal/swell drift by 65%!
    const horizDist = Math.abs(diver.x - smb.x);
    if (horizDist <= 6.8 && diver.y >= 1.2) {
      smb.anchorX = diver.x;
      smb.anchorY = diver.y;
      if (thrustMag < 0.15) {
        diver.vx *= Math.exp(-2.8 * dt);
      }
      // Subtle extra deco offgassing comfort when holding steady on SMB line (v171)
      if ((diveState.stopDepthM || 0) >= 3 && Math.abs(diver.y - diveState.stopDepthM) <= 1.8 && Array.isArray(diveState.compartments)) {
        const ambBar = 1 + Math.max(0, diver.y) / 10;
        const activeMix = diveState.mixes?.[diveState.activeGasId];
        const inspN2 = Math.max(0, (ambBar - 0.0627) * (activeMix?.fN2 ?? 0));
        const inspHe = Math.max(0, (ambBar - 0.0627) * (activeMix?.fHe ?? 0));
        for (let ci = 0; ci < diveState.compartments.length; ci++) {
          const c = diveState.compartments[ci];
          if (c.pN2 > inspN2) c.pN2 = Math.max(inspN2, c.pN2 - (c.pN2 - inspN2) * dt * 0.012);
          if (c.pHe > inspHe) c.pHe = Math.max(inspHe, c.pHe - (c.pHe - inspHe) * dt * 0.018);
        }
      }
    }
  }

  // Step periodic Acoustic Black-Box / Lost Hydro-Probe directional hydrophone ping (v159)
  if (session.blackBox && !session.blackBox.recovered) {
    const bb = session.blackBox;
    if (bb.pingPulse > 0) {
      bb.pingPulse = Math.max(0, bb.pingPulse - dt * 0.72);
    }
    bb.pingTimer = Math.max(0, (bb.pingTimer ?? 2.0) - dt);
    if (bb.pingTimer <= 0) {
      bb.pingTimer = bb.pingIntervalSec || 3.4;
      const dxBb = bb.x - diver.x;
      const dyBb = bb.y - diver.y;
      const distBb = Math.hypot(dxBb, dyBb);
      if (distBb <= 34 || session.sonar?.activePulse) {
        bb.pingPulse = 1.0;
        const pan = Math.max(-0.92, Math.min(0.92, dxBb / 22));
        callbacks.onBlackBoxPing?.(bb, distBb, pan);
      }
    }
  }

  const rawSilt = stepSiltPhysics(level, siltClouds, diver, dt, {
    currentVx: hazRes.tidalCurrent?.vx || 0,
  });
  session.localSiltDensity = Math.min(1, rawSilt + (session.encounters?.fogDensity || 0) * 0.65);

  // Tactile "Hand-on-the-Line" Silt-Out Guidance: locate nearest guideline point during low visibility (v168)
  session.handOnLine = false;
  session.handOnLinePt = null;
  if (session.localSiltDensity >= 0.34) {
    const lineLists = [];
    if (Array.isArray(level.guideline) && level.guideline.length >= 2) lineLists.push(level.guideline);
    if (Array.isArray(session.guidelineChains)) {
      for (let c = 0; c < session.guidelineChains.length; c++) {
        if (Array.isArray(session.guidelineChains[c]) && session.guidelineChains[c].length >= 2) {
          lineLists.push(session.guidelineChains[c]);
        }
      }
    }
    let bestD2 = 3.5 * 3.5;
    let bestPt = null;
    for (let li = 0; li < lineLists.length; li++) {
      const pts = lineLists[li];
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k];
        const b = pts[k + 1];
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const abLen2 = abx * abx + aby * aby || 1e-6;
        const t = Math.max(0, Math.min(1, ((diver.x - a.x) * abx + (diver.y - a.y) * aby) / abLen2));
        const px = a.x + abx * t;
        const py = a.y + aby * t;
        const d2 = (diver.x - px) ** 2 + (diver.y - py) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestPt = { x: px, y: py, prevX: a.x, prevY: a.y, nextX: b.x, nextY: b.y, distM: Math.sqrt(d2) };
        }
      }
    }
    if (bestPt) {
      session.handOnLine = true;
      session.handOnLinePt = bestPt;
      if (diveState) {
        diveState.panicLevel = Math.max(0, (diveState.panicLevel || 0) - dt * 0.06);
      }
    }
  }

}

/**
 * Phase 5 of stepDiveSession: depth profile & ghost sampling, score summary, failure outcome,
 * exit readiness, Hardcore AI extraction gate, deco block & dive completion outcome.
 */
function stepTelemetryAndExitOutcome(session, dt, callbacks) {
  const { level, diver, diveState, checkpointsHit } = session;
  // Record Dive Computer Depth Profile (every 1.5s or immediately on gas switch) & PB Ghost track (every 0.6s)
  const tDive = diveState.diveTimeSec || session.simTimeSec;
  if (session.diveProfile && session.diveProfile.length < 450) {
    const gasChanged = diveState.activeGasId !== session._lastProfileGas;
    if (gasChanged || tDive - (session._lastProfileSampleAt || 0) >= 1.5) {
      session._lastProfileSampleAt = tDive;
      session._lastProfileGas = diveState.activeGasId;
      const tissueSnap = computeTissueCompartmentStatus(diveState);
      session.diveProfile.push({
        t: Number(tDive.toFixed(1)),
        d: Number(Math.max(0, diver.y).toFixed(1)),
        gas: diveState.activeGasId,
        deco: diveState.stopDepthM || 0,
        ppo2: Number((diveState.ppo2 || 0).toFixed(2)),
        cns: Math.round(diveState.cnsPercent || 0),
        hr: Math.round(diveState.heartRateBpm || 68),
        bar: Math.round(diveState.tanks?.[diveState.activeGasId]?.bar || 0),
        gf99: tissueSnap.gf99Pct,
      });
    }
  }
  if (session.ghostTrack && session.ghostTrack.length < 1200 && session.simTimeSec - (session._lastGhostSampleAt || 0) >= 0.6) {
    session._lastGhostSampleAt = session.simTimeSec;
    session.ghostTrack.push([
      Math.round(session.simTimeSec * 10),
      Math.round(diver.x * 10),
      Math.round(diver.y * 10),
      Math.round(diver.angle * 10),
    ]);
  }

  const nextCheckpoint = level.checkpoints.find((cp) => !checkpointsHit.has(cp.id)) || null;
  const buildSummary = () =>
    computeDiverScoreSummary({
      name: diver.name,
      level,
      diveState,
      checkpointsHit,
      collectedIds: session.collectedIds,
      exploredCount: session.exploredCells?.size || 0,
      totalExploreCells: session.exploreCells?.length || 1,
      diveTimeSec: diveState.diveTimeSec,
      hatchBonusScore: session.hatchBonusScore || 0,
      expeditionBonusScore:
        (session.blackBoxBonusScore || 0) +
        (session.relayBonusScore || 0) +
        (session.smbBonusScore || 0) +
        Math.round(session.decoMastery?.bonusScore || 0) +
        Math.round(session.hydrology?.bonusScore || 0) +
        (session.wildlifeHarmonyScore || 0) +
        (session.contractBonusScore || 0) +
        (session.aiLeadBonusScore || 0) +
        (session.gearCacheBonusScore || 0) +
        (session.chestBonusScore || 0) +
        (session.gasStrategyBonusScore || 0) +
        (session.hardcoreKillScore || 0) +
        (session.duoSynergy?.duoBonusScore || 0) +
        Math.round(Math.max(0, (session.rigPerf?.scoreBonusMult || 1) - 1) * 1200),
      bossBonusScore: session.secretLair?.bonusScore || 0,
      rankScoreMult: session.rankProfile?.perks?.scoreBonusMult || 1.0,
      gearOnlyLoot: Boolean(session.gearOnlyLoot),
      photoBonusScore: session.camera?.photoBonusScore || 0,
      encounterBonusScore: session.encounters?.encounterBonusScore || 0,
      drillBonusScore: session.drills?.bonusScore || 0,
      weatherBonusScore: session.weatherBonusScore || 0,
      trimBonusScore:
        session.trimStats && session.trimStats.blowouts === 0
          ? Math.round(((session.trimStats.disciplinePct || 0) / 100) * 250)
          : Math.round(((session.trimStats?.disciplinePct || 0) / 100) * 100),
      mutatorId: session.mutatorId || '',
      expeditionModifiers: session.modifiers || [],
    });

  if (!diveState.alive) {
    return {
      nextCheckpoint,
      outcome: {
        success: false,
        title: diveState.causeOfFailure,
        detail: diveState.failureDetail,
        scoreSummary: buildSummary(),
      },
      blockedExitDecoDepthM: 0,
    };
  }

  if (session.recoveryWarnCooldown > 0) session.recoveryWarnCooldown -= dt;
  const allHit = checkpointsHit.size === level.checkpoints.length;
  const inExit = Math.hypot(diver.x - level.exitZone.x, diver.y - level.exitZone.y) <= level.exitZone.radius;
  const hasRecoveryReq = Boolean(!session.gearOnlyLoot && level.recoveryTarget);
  if (inExit && diver.y <= 1.2 && hasRecoveryReq && !session.bodyRecovered) {
    if (session.recoveryWarnCooldown <= 0) {
      session.recoveryWarnCooldown = 3.5;
      callbacks.onToast?.(`Mission incomplete! Recover ${level.recoveryTarget.name} at ${Math.round(level.recoveryTarget.y)}m first.`, 3.2);
    }
  } else if (inExit && diver.y <= 1.2 && !allHit) {
    if (session.recoveryWarnCooldown <= 0) {
      session.recoveryWarnCooldown = 3.5;
      const missedCp = level.checkpoints.find((c) => !checkpointsHit.has(c.id));
      const cpDetail = missedCp ? `${missedCp.name} (${Math.round(missedCp.y)}m)` : 'remaining checkpoint';
      callbacks.onToast?.(`Exit blocked (${checkpointsHit.size}/${level.checkpoints.length})! Tag ${cpDetail} first.`, 3.5);
    }
  }
  // Hardcore Mode "Leave No Diver Behind" AI Squad Extraction Gate (v157)
  let strandedAiBuddy = null;
  if (session.difficulty === 'hardcore' && Array.isArray(session.aiSquad) && session.aiSquad.length > 0) {
    for (let i = 0; i < session.aiSquad.length; i++) {
      const b = session.aiSquad[i];
      if (!b || b.surfaced || b.rescued) continue;
      if (b.alive === false) {
        if (session.rescueTargetId !== b.id) {
          strandedAiBuddy = { buddy: b, reason: 'down' };
          break;
        }
      } else if (b.issue || b.separated || Math.hypot(b.x - diver.x, b.y - diver.y) > 16) {
        strandedAiBuddy = { buddy: b, reason: b.issue ? b.issue.title : 'separated' };
        break;
      }
    }
  }
  const recoveryReady = !hasRecoveryReq || session.bodyRecovered;
  if (allHit && recoveryReady && inExit && diver.y <= 1.2 && strandedAiBuddy) {
    if (session.recoveryWarnCooldown <= 0) {
      session.recoveryWarnCooldown = 3.5;
      const b = strandedAiBuddy.buddy;
      const msg =
        strandedAiBuddy.reason === 'down'
          ? `🆘 Leave no diver behind! Swim back & tow ${b.name} (${Math.round(b.y)}m) to the exit!`
          : `🧭 Exit blocked! Return & lead ${b.name} (${strandedAiBuddy.reason}) safely to the exit!`;
      callbacks.onToast?.(msg, 3.8);
    }
  }
  if (allHit && recoveryReady && !strandedAiBuddy && inExit && diver.y <= 1.2) {
    if (diveState.ceilingM > 0.6) {
      return {
        nextCheckpoint,
        outcome: null,
        blockedExitDecoDepthM: diveState.stopDepthM,
      };
    }
    session.surfaced = true;
    return {
      nextCheckpoint,
      outcome: {
        success: true,
        title: level.recoveryTarget ? `${level.recoveryTarget.name} Recovered!` : `${level.name} Traversed!`,
        detail: level.recoveryTarget
          ? level.recoveryTarget.kind === 'probe'
            ? level.theme?.id === 'aurora-glacial' || (Array.isArray(level.geothermalVents) && level.geothermalVents.length > 0)
              ? `You reached ${Math.round(level.recoveryTarget.y)}m beneath the aurora, recovered ${level.recoveryTarget.name}, rode geothermal updrafts through Trimix & O2 deco, and surfaced safely.`
              : `You reached ${Math.round(level.recoveryTarget.y)}m, recovered ${level.recoveryTarget.name}, cleared Trimix & O2 decompression, and surfaced safely.`
            : `You reached ${Math.round(level.recoveryTarget.y)}m, secured ${level.recoveryTarget.name} on tow, completed deep trimix & oxygen decompression, and brought them home to the surface.`
          : 'You managed trimix bottom gas, avoided silt-outs, completed your oxygen decompression stop, and surfaced safely.',
        scoreSummary: buildSummary(),
      },
      blockedExitDecoDepthM: 0,
    };
  }

  return { nextCheckpoint, outcome: null, blockedExitDecoDepthM: 0 };
}

export function placeWorldBeacon(session, { x, y, author = 'DIVER', label = '', color = '#38bdf8', durationSec = 6.5 } = {}) {
  if (!session || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (!Array.isArray(session.worldBeacons)) session.worldBeacons = [];
  if (session.worldBeacons.length >= 4) session.worldBeacons.shift();
  const beacon = {
    id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    x,
    y,
    author: String(author || 'DIVER').slice(0, 14),
    label: String(label || `${String(author || 'DIVER').slice(0, 10)} · ${Math.round(y)}m`),
    color,
    life: durationSec,
    maxLife: durationSec,
  };
  session.worldBeacons.push(beacon);
  return beacon;
}

export function stepDiveSession(session, thrust, dt, callbacks = {}) {
  // Cancel cinematic level-start topside launch transition immediately if player actively steers (v300)
  if (thrust && Math.hypot(thrust.x ?? thrust.ax ?? 0, thrust.y ?? thrust.ay ?? 0) > 0.22 && getAvatarDiveLaunchState().active) {
    cancelAvatarDiveLaunch();
  }
  // Decay active synced tactical sonar pings in place (v207)
  stepSyncedSonarPings(session, dt);
  // Decay active acoustic world beacons in place (v197)
  if (Array.isArray(session.worldBeacons) && session.worldBeacons.length > 0) {
    let w = 0;
    for (let i = 0; i < session.worldBeacons.length; i++) {
      const b = session.worldBeacons[i];
      b.life -= dt;
      if (b.life > 0) session.worldBeacons[w++] = b;
    }
    session.worldBeacons.length = w;
  }
  // Exponentially decay camera shake, directional kick, hitstop freeze-frame, and dramatic killing-blow slow-mo (v182 / v195)
  if ((session.cameraShake || 0) > 0) {
    session.cameraShake = Math.max(0, session.cameraShake - dt * 2.4);
  }
  decayCameraKick(session, dt);
  if ((session.hitstopSec || 0) > 0) {
    session.hitstopSec = Math.max(0, session.hitstopSec - dt);
    return { nextCheckpoint: null, outcome: null, blockedExitDecoDepthM: 0 };
  }
  let simDt = dt;
  if ((session._slowMoTimer || 0) > 0) {
    session._slowMoTimer = Math.max(0, session._slowMoTimer - dt);
    const ts = Number.isFinite(session.timeScale) ? Math.max(0.15, Math.min(1, session.timeScale)) : 1.0;
    simDt = dt * ts;
    if (session._slowMoTimer <= 0) session.timeScale = 1.0;
  } else if (session.timeScale !== undefined && session.timeScale !== 1.0) {
    session.timeScale = 1.0;
  }

  const ctx = session._stepCtx || (session._stepCtx = {});
  stepPropulsionAndCurrents(session, thrust, simDt, callbacks, ctx);
  stepWreckAndCaveInteractives(session, simDt, callbacks, ctx);
  stepHydrodynamicsAndSilt(session, thrust, simDt, callbacks, ctx);
  stepUnderwaterJuice(session, simDt);
  const activePeers = callbacks.getPeers ? callbacks.getPeers() : [];
  stepDuoSynergy(session, simDt, activePeers, callbacks);
  stepBuddyWhipShare(session, simDt, activePeers, callbacks);
  if (session.secretLair) {
    if (callbacks.harpoonHoldRedirect && callbacks.torchAim?.active) {
      steerHeldHarpoons(session, simDt, callbacks.torchAim, true);
    }
    recordHarpoonTrails(session, simDt);
    const bossBefore = session.secretLair.boss && !session.secretLair.boss.defeated ? session.secretLair.boss.hp : null;
    stepSecretLairEncounter(
      session,
      simDt,
      {
        peers: activePeers,
        isAuthority: callbacks.isBossAuthority !== undefined ? callbacks.isBossAuthority : true,
      },
      callbacks
    );
    if (
      bossBefore !== null &&
      session.duoSynergy?.focusActive &&
      session.duoSynergy.focusKind === 'boss' &&
      session.secretLair.boss &&
      session.secretLair.boss.hp < bossBefore
    ) {
      const bonusDmg = Math.round((bossBefore - session.secretLair.boss.hp) * 0.2);
      if (bonusDmg > 0) session.secretLair.boss.hp = Math.max(1, session.secretLair.boss.hp - bonusDmg);
    }
  }
  const hcRes = stepHardcoreCaveEnemies(session, simDt, callbacks);
  session.nearbyHostile = Boolean(hcRes.nearbyHostile || (session.secretLair?.combatMode && !session.secretLair?.bossDefeated));
  if (session.hazards) {
    const ab = session.hazards.activeBuffs || (session.hazards.activeBuffs = {});
    ab.intelBuffActive = Boolean(session.intelBuffActive);
    ab.shadowGlideActive = Boolean(hcRes.stealthActive);
    ab.steadyLungsSec = Math.max(0, Number(session.steadyLungsTimer) || 0);
    ab.wireGuideActive = Boolean(callbacks.harpoonHoldRedirect && callbacks.torchAim?.active && session.secretLair?.spears?.length > 0);
  }
  stepPhysiologyAndObjectives(session, simDt, callbacks, ctx);
  if (session.diveState?.ccrEnabled && (session.diveState.ccrScrubberPct ?? 100) <= 15 && !session._ccrLowScrubberWarned) {
    session._ccrLowScrubberWarned = true;
    callbacks.onCcrLowScrubber?.({ scrubberPct: Math.round(session.diveState.ccrScrubberPct ?? 0) });
  }
  return stepTelemetryAndExitOutcome(session, simDt, callbacks);
}
