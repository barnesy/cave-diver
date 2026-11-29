/**
 * Post-Dive Topside Victory Stage Renderer & Expedition Polaroid Generator (v322).
 *
 * Delivers full graphical parity with the live topside world (`surfaceRenderer.js`,
 * `topsidePropsRenderer.js`, `topsidePeopleRenderer.js`, `hyperRealSprites.js`) and
 * connects every visual detail directly to the dive you just completed:
 *  - Photorealistic mirror-tiled site `skyBackdropImg` panorama + 23 real site sky palettes
 *  - Dynamic Midday / Golden Sunset / Starlight Party lighting, Polar Aurora curtains & post-storm rainbow
 *  - Biome-matched distant headlands, sparkling sun-path lagoon, floating dive SMB buoy & party raft
 *  - Shipwreck teak/fiberglass Charter Dive Boat stern deck OR weathered timber expedition pier
 *  - Hyper-real open treasure chest (`chest-vault-open` / `chest-brass-open` / `chest-grotto-open` /
 *    `gearcache-open`) showcasing your actual recovered Boss Trophy / named Relics / Recovery / Hatches
 *  - Beat-synced Boombox + Cooler, Scuba Gear Rack with equipped Tech Gear badges, & overhead string lights
 *  - Your custom Player Avatar (with live Victory Mood expression) + Co-op/AI Squad + Crowd choreography,
 *    interactive Squad High-Five burst & live Beach Ball Volley
 *  - Stamped Expedition Polaroid PNG generator (`renderVictoryPolaroidCard`)
 */

import {
  drawTopsidePerson,
  drawFestiveStringLights,
  drawBeachUmbrella,
  drawPartyGearProps,
  drawDockBeachBallVolley,
  drawSquadHighFiveFx,
  POPULAR_DANCE_MOVES,
  DANCE_CATALOG,
} from './topsidePeopleRenderer.js';
import {
  classifyTopsideBiome,
  drawBiomeSurfaceHangout,
  drawPartyDiveBoatEnhancements,
} from './topsidePropsRenderer.js';
import { resolveDiverLiveryPalette } from '../rigLivery.js';
import { getHyperRealSprite } from '../hyperRealSprites.js';
import {
  buildTopsideSpecFromAvatar,
  buildSquadMemberAvatar,
  getTopsideLightingProfile,
} from '../playerAvatar.js';
import { getBoomboxBeat } from '../beachPartyDock.js';

// Mirrors the 23 authentic site sky palettes from `surfaceRenderer.js` so every dive site feels unmistakably itself
const SITE_SKY_PALETTES = Object.freeze({
  'florida-cypress': ['#7095b3', '#d5cdb8', '#e6c999', '#115e6e'],
  'nordic-fjord': ['#4e7699', '#aec7d9', '#d8e6ee', '#0e4d64'],
  'provence-gorge': ['#5a82b0', '#d8c7b6', '#f4d9b5', '#0f5c6e'],
  'kalahari-crater': ['#2e5b9e', '#d6975c', '#f5cb86', '#165b6b'],
  'ural-birch': ['#4f7da8', '#bfd5e6', '#eef4f8', '#155068'],
  'bahamas-abaco': ['#0284c7', '#38bdf8', '#fef08a', '#0694a2'],
  'budapest-bathhouse': ['#507294', '#c5d4df', '#efe2c7', '#135a6c'],
  'sinai-coast': ['#0369a1', '#38bdf8', '#fde68a', '#0369a1'],
  'quercy-ressel': ['#52799e', '#c8dce6', '#ece7da', '#0e5a6a'],
  'lazio-travertine': ['#3b75b2', '#9bc5e8', '#f5e4c3', '#0e6678'],
  'moravia-rift': ['#475569', '#94a3b8', '#cbd5e1', '#164e63'],
  'oxbelha-twilight': ['#172554', '#475569', '#f59e0b', '#0f4c5c'],
  'aurora-basalt': ['#030816', '#0f2847', '#2dd4bf', '#0b3b49'],
  'strytan-fjord': ['#0b2242', '#24527a', '#cbd5e1', '#0c4a6e'],
  'kverkfjoll-glacier': ['#163859', '#4f8eb8', '#e0f2fe', '#0e7490'],
  'grjotagja-rift': ['#0f172a', '#312e81', '#fb923c', '#134e4a'],
  'atlantida-lava': ['#0c4a6e', '#38bdf8', '#fed7aa', '#115e59'],
  'lagoa-cerrado': ['#1d6fa3', '#67b7dc', '#fef08a', '#0d9488'],
  'boybulok-steppe': ['#14233c', '#3c5a80', '#cbd5e1', '#0f4c5c'],
  'nordic-mine': ['#1e354d', '#526f8a', '#cbd5e1', '#0f4c5c'],
  'greenland-iceberg': ['#0f2c4d', '#3b82b8', '#e0f2fe', '#0c5b78'],
  'bermuda-sargasso': ['#0369a1', '#38bdf8', '#fef08a', '#0891b2'],
  yucatan: ['#0ea5e9', '#67e8f9', '#e6eed8', '#0891b2'],
});

const BIOME_FALLBACK_SKY = Object.freeze({
  cenote: ['#0ea5e9', '#38bdf8', '#fde68a', '#0891b2'],
  wreck: ['#0369a1', '#0ea5e9', '#bae6fd', '#0c4a6e'],
  polar: ['#0f172a', '#1e3a5f', '#67e8f9', '#0e7490'],
  volcanic: ['#1e1b4b', '#7c2d12', '#fb923c', '#134e4a'],
  quarry: ['#1e293b', '#334155', '#93c5fd', '#0f4c5c'],
});

const CONFETTI_COLS = Object.freeze(['#f43f5e', '#facc15', '#38bdf8', '#4ade80', '#c084fc', '#fb923c', '#f472b6']);

const DANCE_META_BY_ID = new Map(DANCE_CATALOG.map((d) => [d.id, d]));
const FREESTYLE_COMBO_POOL = Object.freeze([
  'gangnam', 'vogue', 'renegade', 'thriller', 'charleston', 'griddy',
  'kpop-hip-sway', 'kpop-point', 'salsa', 'disco', 'moonwalk', 'macarena',
]);
const SOLO_CREW_BUDDIES = Object.freeze([
  { name: 'Maya', seed: 4 },
  { name: 'Leo', seed: 5 },
]);

/**
 * Initialize or return the live interactive Victory Dance Cypher state (`state.cypher`, v324):
 * lets players physically strut around the stage, chain dance combos, trigger 360° spin stunts,
 * and pass the golden spotlight to teammates!
 */
export function ensureVictoryCypherState(state) {
  if (!state) return null;
  if (state.cypher && Array.isArray(state.cypher.roster) && state.cypher.roster.length > 0) {
    return state.cypher;
  }
  const rawSquad = Array.isArray(state.squad) && state.squad.length > 0
    ? state.squad.slice(0, 3)
    : SOLO_CREW_BUDDIES;
  const startMove = POPULAR_DANCE_MOVES.includes(state.danceMove) ? state.danceMove : 'gangnam';
  const count = 1 + rawSquad.length;
  const slots = count === 2 ? [0.43, 0.59] : count === 3 ? [0.36, 0.51, 0.65] : [0.32, 0.44, 0.56, 0.68];
  const roster = [
    {
      name: state.diverName || 'You',
      livery: state.livery || null,
      avatar: state.avatar || null,
      isHero: true,
      seed: 0,
      xNorm: slots[0] ?? 0.44,
      zNorm: 0.25,
      targetX: slots[0] ?? 0.44,
      targetZ: 0.25,
      homeX: slots[0] ?? 0.44,
      vx: 0,
      danceMove: startMove,
      spinStartedAt: -99,
      lastX: slots[0] ?? 0.44,
    },
    ...rawSquad.map((s, idx) => ({
      name: s?.name || `Buddy ${idx + 1}`,
      livery: s?.livery || null,
      avatar: s?.avatar || null,
      isHero: false,
      seed: s?.seed ?? (idx + 4),
      xNorm: slots[idx + 1] ?? 0.62,
      zNorm: -0.15,
      targetX: slots[idx + 1] ?? 0.62,
      targetZ: -0.15,
      homeX: slots[idx + 1] ?? 0.62,
      vx: 0,
      danceMove: startMove,
      spinStartedAt: -99,
      lastX: slots[idx + 1] ?? 0.62,
    })),
  ];
  state.cypher = {
    roster,
    spotlightIdx: 0,
    comboCount: 0,
    comboBest: 0,
    comboExpiresAt: -99,
    comboChain: [],
    lastMoveId: startMove,
    callout: '',
    calloutAt: -99,
    passFromX: roster[0].xNorm,
    passToX: roster[0].xNorm,
    passStartedAt: -99,
    passCount: 0,
  };
  return state.cypher;
}

export function moveVictorySpotlightTarget(state, xNorm, zNorm = 0.2) {
  const cy = ensureVictoryCypherState(state);
  if (!cy) return null;
  const act = cy.roster[cy.spotlightIdx] || cy.roster[0];
  act.targetX = Math.max(0.22, Math.min(0.77, Number(xNorm) || 0.5));
  act.targetZ = Math.max(-1, Math.min(1, Number(zNorm) || 0));
  return act;
}

export function pickVictoryStageTargetAt(state, xNorm) {
  const cy = ensureVictoryCypherState(state);
  if (!cy) return -1;
  let bestIdx = -1;
  let bestDist = 0.068;
  for (let i = 0; i < cy.roster.length; i++) {
    if (i === cy.spotlightIdx) continue;
    const d = Math.abs(cy.roster[i].xNorm - xNorm);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function triggerVictoryComboMove(state, danceMove, timeSec = 0, customCallout = '') {
  const cy = ensureVictoryCypherState(state);
  if (!cy || !POPULAR_DANCE_MOVES.includes(danceMove)) return cy;
  const act = cy.roster[cy.spotlightIdx] || cy.roster[0];
  const isNewMove = danceMove !== cy.lastMoveId;
  const withinWindow = timeSec <= cy.comboExpiresAt;
  act.danceMove = danceMove;
  state.danceMove = danceMove;
  if (state.syncCrowd !== false) {
    for (let i = 0; i < cy.roster.length; i++) {
      cy.roster[i].danceMove = danceMove;
    }
  }
  cy.comboCount = withinWindow ? cy.comboCount + (isNewMove ? 1 : 0) : 1;
  if (cy.comboCount < 1) cy.comboCount = 1;
  if (cy.comboCount > cy.comboBest) cy.comboBest = cy.comboCount;
  cy.comboExpiresAt = timeSec + 6.2;
  cy.lastMoveId = danceMove;
  const meta = DANCE_META_BY_ID.get(danceMove);
  const icon = meta?.icon || '✨';
  const label = meta?.label || danceMove;
  if (isNewMove || cy.comboChain.length === 0) {
    cy.comboChain.push({ id: danceMove, icon, label });
    if (cy.comboChain.length > 4) cy.comboChain.shift();
  }
  cy.callout = customCallout || (
    cy.comboCount >= 6 ? `👑 LEGENDARY ×${cy.comboCount}!` :
    cy.comboCount >= 4 ? `🔥 STUNTING ×${cy.comboCount}!` :
    cy.comboCount >= 2 ? `✨ ${label.toUpperCase()} ×${cy.comboCount}!` :
    `${icon} ${label.toUpperCase()}!`
  );
  cy.calloutAt = timeSec;
  state.burstAt = timeSec;
  return cy;
}

export function triggerVictorySpinStunt(state, timeSec = 0) {
  const cy = ensureVictoryCypherState(state);
  if (!cy) return null;
  const act = cy.roster[cy.spotlightIdx] || cy.roster[0];
  act.spinStartedAt = timeSec;
  const withinWindow = timeSec <= cy.comboExpiresAt;
  cy.comboCount = withinWindow ? cy.comboCount + 1 : 1;
  if (cy.comboCount > cy.comboBest) cy.comboBest = cy.comboCount;
  cy.comboExpiresAt = timeSec + 6.2;
  cy.callout = cy.comboCount >= 3 ? `🌀 360° SPIN ×${cy.comboCount}!` : '🌀 360° SPIN STUNT!';
  cy.calloutAt = timeSec;
  state.burstAt = timeSec;
  return cy;
}

export function triggerVictoryFreestyleCombo(state, timeSec = 0) {
  const cy = ensureVictoryCypherState(state);
  if (!cy) return null;
  const curIdx = FREESTYLE_COMBO_POOL.indexOf(cy.lastMoveId);
  const nextMove = FREESTYLE_COMBO_POOL[(curIdx + 1 + (cy.comboCount % 3)) % FREESTYLE_COMBO_POOL.length];
  triggerVictoryComboMove(state, nextMove, timeSec);
  const act = cy.roster[cy.spotlightIdx] || cy.roster[0];
  if (cy.comboCount % 2 === 0) act.spinStartedAt = timeSec;
  return { cypher: cy, move: nextMove };
}

export function passVictorySpotlight(state, timeSec = 0, explicitTargetIdx = -1) {
  const cy = ensureVictoryCypherState(state);
  if (!cy || cy.roster.length < 2) return cy;
  const prevIdx = cy.spotlightIdx;
  const prevAct = cy.roster[prevIdx];
  const nextIdx = (explicitTargetIdx >= 0 && explicitTargetIdx < cy.roster.length && explicitTargetIdx !== prevIdx)
    ? explicitTargetIdx
    : (prevIdx + 1) % cy.roster.length;
  const nextAct = cy.roster[nextIdx];

  cy.passFromX = prevAct.xNorm;
  cy.passToX = nextAct.xNorm;
  cy.passStartedAt = timeSec;
  cy.passCount += 1;
  cy.spotlightIdx = nextIdx;

  // Previous dancer relaxes slightly upstage while new spotlight star steps forward & fires a fresh stunt + 360° spin!
  prevAct.targetZ = -0.25;
  nextAct.targetZ = 0.55;
  nextAct.spinStartedAt = timeSec + 0.14;

  const curIdx = FREESTYLE_COMBO_POOL.indexOf(cy.lastMoveId);
  const freshMove = FREESTYLE_COMBO_POOL[(curIdx + 2 + cy.passCount) % FREESTYLE_COMBO_POOL.length];
  const withinWindow = timeSec <= cy.comboExpiresAt;
  cy.comboCount = withinWindow ? cy.comboCount + 2 : 2;
  if (cy.comboCount > cy.comboBest) cy.comboBest = cy.comboCount;
  cy.comboExpiresAt = timeSec + 6.8;
  cy.lastMoveId = freshMove;
  nextAct.danceMove = freshMove;
  state.danceMove = freshMove;
  const meta = DANCE_META_BY_ID.get(freshMove);
  cy.comboChain.push({ id: freshMove, icon: meta?.icon || '🎤', label: meta?.label || freshMove });
  if (cy.comboChain.length > 4) cy.comboChain.shift();
  cy.callout = `🎤 PASS TO ${String(nextAct.name).toUpperCase()}! ×${cy.comboCount}`;
  cy.calloutAt = timeSec;
  state.burstAt = timeSec;
  return cy;
}

export function stepVictoryCypher(state, dt, timeSec, moveInput = null) {
  const cy = ensureVictoryCypherState(state);
  if (!cy) return null;
  const clampedDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
  const active = cy.roster[cy.spotlightIdx] || cy.roster[0];

  // Live WASD / Arrow movement directly drives the spotlighted dancer around the stage!
  if (moveInput && (Math.abs(moveInput.x || 0) > 0.01 || Math.abs(moveInput.y || 0) > 0.01)) {
    active.targetX = Math.max(0.22, Math.min(0.77, active.targetX + (moveInput.x || 0) * 0.34 * clampedDt));
    active.targetZ = Math.max(-1, Math.min(1, active.targetZ + (moveInput.y || 0) * 1.9 * clampedDt));
  }

  // Smooth spring glide for every dancer on stage
  const k = 1 - Math.exp(-7.5 * clampedDt);
  for (let i = 0; i < cy.roster.length; i++) {
    const m = cy.roster[i];
    const prevX = m.xNorm;
    // Non-spotlighted crew members sway gently around their home slot
    if (i !== cy.spotlightIdx) {
      const sway = Math.sin(timeSec * 0.72 + i * 2.1) * 0.016;
      const goalX = Math.max(0.22, Math.min(0.77, m.homeX + sway));
      m.xNorm += (goalX - m.xNorm) * k;
      m.zNorm += (m.targetZ - m.zNorm) * k;
    } else {
      m.xNorm += (m.targetX - m.xNorm) * k;
      m.zNorm += (m.targetZ - m.zNorm) * k;
    }
    m.vx = (m.xNorm - prevX) / clampedDt;
    m.lastX = prevX;
  }

  // Expire combo streak cleanly after countdown finishes
  if (cy.comboCount > 0 && timeSec > cy.comboExpiresAt) {
    cy.comboCount = 0;
    cy.comboChain.length = 0;
  }
  return cy;
}

function _roundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function _formatDiveTime(sec) {
  const total = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function _liveryToTopsideSpec(livery, fallbackSeed = 0) {
  const pal = resolveDiverLiveryPalette(livery || null);
  return {
    role: 'party-dance',
    customSwim: {
      primary: pal.accent || '#fb7185',
      accent: pal.trim || '#fef08a',
      style: fallbackSeed % 2 === 0 ? 'bikini' : 'onepiece',
    },
    customWet: {
      suit: pal.suitMid || '#1e293b',
      trim: pal.trim || '#38bdf8',
      tank: pal.tankFinish?.mid || '#eab308',
      fin: pal.finColor || '#38bdf8',
    },
    seed: fallbackSeed,
  };
}

/**
 * Pick the exact hyper-real open chest sprite key matching the dive biome & haul tier.
 */
export function resolveVictoryChestSpriteKey(biome, state) {
  if (state?.boss?.name) return 'chest-vault-open';
  if (biome === 'wreck') return 'chest-brass-open';
  if (biome === 'quarry') return 'gearcache-open';
  const loot = Math.max(0, Number(state?.lootCount) || 0);
  const total = Math.max(0, Number(state?.totalCollectibles) || 0);
  if (total > 0 && loot >= total && loot >= 3) return 'chest-vault-open';
  return 'chest-grotto-open';
}

/**
 * Build structured, dive-connected highlight chips for the Victory Stage & Story Strip.
 */
export function buildVictoryDiveHighlights(state) {
  const chips = [];
  const boss = state?.boss;
  if (boss?.name) {
    chips.push({
      id: 'boss',
      icon: boss.icon || '🏆',
      label: boss.trophyName || `${boss.name} Slain`,
      accent: 'gold',
    });
  }
  const items = Array.isArray(state?.collectedItems) ? state.collectedItems : [];
  const lootCount = Math.max(items.length, Number(state?.lootCount) || 0);
  const totalCollect = Math.max(lootCount, Number(state?.totalCollectibles) || 0);
  if (lootCount > 0) {
    const firstName = items[0]?.name ? String(items[0].name).slice(0, 22) : '';
    chips.push({
      id: 'relics',
      icon: '💎',
      label: totalCollect > 0 ? `${lootCount}/${totalCollect} Relics${firstName ? ` · ${firstName}` : ''}` : `×${lootCount} Relics`,
      shortLabel: totalCollect > 0 ? `${lootCount}/${totalCollect} Relics` : `×${lootCount} Relics`,
      accent: 'cyan',
    });
  }
  if (state?.bodyRecovered) {
    chips.push({ id: 'recovery', icon: '🛟', label: 'Recovery Complete', shortLabel: 'Recovered', accent: 'emerald' });
  }
  if (state?.blackBoxRecovered) {
    chips.push({ id: 'blackbox', icon: '📦', label: 'Black Box Salvaged', shortLabel: 'Black Box', accent: 'amber' });
  }
  const hatches = Math.max(0, Number(state?.hatchesOpened) || 0);
  if (hatches > 0) {
    chips.push({ id: 'hatches', icon: '🚪', label: `${hatches} Hatch${hatches === 1 ? '' : 'es'} Breached`, shortLabel: `${hatches} Hatch${hatches === 1 ? '' : 'es'}`, accent: 'sky' });
  }
  const photos = Math.max(0, Number(state?.photosTaken) || 0);
  if (photos > 0) {
    chips.push({ id: 'photos', icon: '📷', label: `${photos} Wildlife Photo${photos === 1 ? '' : 's'}`, shortLabel: `${photos} Photo${photos === 1 ? '' : 's'}`, accent: 'pink' });
  }
  const gear = state?.techGear || {};
  if (gear.ccr) chips.push({ id: 'ccr', icon: '🫁', label: 'CCR Rebreather', shortLabel: 'CCR', accent: 'teal' });
  if (gear.dpv) chips.push({ id: 'dpv', icon: '⚡', label: 'DPV Scooter', shortLabel: 'DPV', accent: 'violet' });
  if (gear.sonar) chips.push({ id: 'sonar', icon: '📡', label: '3D Sonar', shortLabel: 'Sonar', accent: 'sky' });
  if (state?.smbDeployed) chips.push({ id: 'smb', icon: '🎈', label: 'SMB Deployed', shortLabel: 'SMB', accent: 'amber' });
  return chips;
}

function _drawAuroraCurtains(ctx, w, waterY, timeSec, alphaBoost = 1) {
  ctx.save();
  if (ctx.globalCompositeOperation !== undefined) ctx.globalCompositeOperation = 'screen';
  const bands = [
    { top: waterY * 0.08, amp: 14, freq: 0.014, spd: 0.55, colA: 'rgba(45, 212, 191, 0.34)', colB: 'rgba(56, 189, 248, 0.04)' },
    { top: waterY * 0.16, amp: 18, freq: 0.011, spd: -0.42, colA: 'rgba(168, 85, 247, 0.28)', colB: 'rgba(52, 211, 153, 0.03)' },
  ];
  const step = Math.max(12, Math.round(w / 44));
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    for (let x = 0; x < w; x += step) {
      const wave = 0.5 + 0.5 * Math.sin(x * band.freq + timeSec * band.spd + b * 2.1);
      if (wave < 0.2) continue;
      const y0 = band.top + Math.sin(x * 0.009 - timeSec * 0.35 + b) * band.amp;
      const colH = waterY * (0.34 + wave * 0.38);
      const grad = ctx.createLinearGradient?.(x, y0, x, y0 + colH);
      if (grad && typeof grad.addColorStop === 'function') {
        grad.addColorStop(0, 'rgba(45, 212, 191, 0)');
        grad.addColorStop(0.32, band.colA);
        grad.addColorStop(1, band.colB);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = band.colA;
      }
      ctx.globalAlpha = Math.min(1, (0.28 + wave * 0.65) * alphaBoost);
      ctx.fillRect(x, y0, step + 3, colH);
    }
  }
  ctx.restore();
}

function _drawDistantBiomeHorizon(ctx, w, waterY, biome, lightProf) {
  const isNight = lightProf.id === 'night';
  const isSunset = lightProf.id === 'sunset';
  ctx.save();
  if (biome === 'polar') {
    // Distant glacial fjord peaks & icebergs
    ctx.fillStyle = isNight ? 'rgba(15, 36, 62, 0.85)' : isSunset ? 'rgba(67, 56, 94, 0.68)' : 'rgba(51, 92, 129, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, waterY);
    ctx.lineTo(0, waterY - 38);
    ctx.lineTo(w * 0.11, waterY - 62);
    ctx.lineTo(w * 0.21, waterY - 26);
    ctx.lineTo(w * 0.30, waterY);
    ctx.closePath();
    ctx.fill();
    // Right jagged iceberg silhouette
    ctx.fillStyle = isNight ? 'rgba(30, 64, 96, 0.85)' : 'rgba(186, 230, 253, 0.72)';
    ctx.beginPath();
    ctx.moveTo(w * 0.72, waterY);
    ctx.lineTo(w * 0.79, waterY - 40);
    ctx.lineTo(w * 0.85, waterY - 24);
    ctx.lineTo(w * 0.92, waterY - 54);
    ctx.lineTo(w, waterY - 28);
    ctx.lineTo(w, waterY);
    ctx.closePath();
    ctx.fill();
  } else if (biome === 'volcanic') {
    // Basalt sea stacks & caldera ridge
    ctx.fillStyle = isNight ? 'rgba(12, 16, 28, 0.90)' : 'rgba(28, 25, 34, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, waterY);
    ctx.lineTo(0, waterY - 46);
    ctx.lineTo(w * 0.08, waterY - 58);
    ctx.lineTo(w * 0.17, waterY - 30);
    ctx.lineTo(w * 0.27, waterY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.74, waterY);
    ctx.lineTo(w * 0.81, waterY - 34);
    ctx.lineTo(w * 0.88, waterY - 52);
    ctx.lineTo(w * 0.95, waterY - 40);
    ctx.lineTo(w, waterY - 44);
    ctx.lineTo(w, waterY);
    ctx.closePath();
    ctx.fill();
  } else if (biome === 'quarry') {
    // Terraced alpine slate ridges & dark pines
    ctx.fillStyle = isNight ? 'rgba(15, 28, 42, 0.88)' : 'rgba(38, 56, 68, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, waterY);
    ctx.lineTo(0, waterY - 42);
    ctx.lineTo(w * 0.14, waterY - 46);
    ctx.lineTo(w * 0.24, waterY - 20);
    ctx.lineTo(w * 0.32, waterY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.73, waterY);
    ctx.lineTo(w * 0.83, waterY - 36);
    ctx.lineTo(w, waterY - 42);
    ctx.lineTo(w, waterY);
    ctx.closePath();
    ctx.fill();
  } else if (biome === 'wreck') {
    // Open ocean distant low tropical atoll silhouette
    ctx.fillStyle = isNight ? 'rgba(12, 28, 46, 0.82)' : isSunset ? 'rgba(56, 38, 66, 0.56)' : 'rgba(14, 74, 102, 0.42)';
    ctx.beginPath();
    ctx.moveTo(w * 0.72, waterY);
    ctx.quadraticCurveTo(w * 0.86, waterY - 16, w, waterY - 6);
    ctx.lineTo(w, waterY);
    ctx.closePath();
    ctx.fill();
  } else {
    // Cenote lush jungle karst rim flanking left & right
    ctx.fillStyle = isNight ? 'rgba(10, 32, 28, 0.88)' : isSunset ? 'rgba(34, 48, 38, 0.72)' : 'rgba(24, 72, 48, 0.60)';
    ctx.beginPath();
    ctx.moveTo(0, waterY);
    ctx.lineTo(0, waterY - 44);
    ctx.quadraticCurveTo(w * 0.08, waterY - 56, w * 0.16, waterY - 34);
    ctx.quadraticCurveTo(w * 0.23, waterY - 24, w * 0.29, waterY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.74, waterY);
    ctx.quadraticCurveTo(w * 0.82, waterY - 30, w * 0.90, waterY - 44);
    ctx.quadraticCurveTo(w * 0.96, waterY - 52, w, waterY - 38);
    ctx.lineTo(w, waterY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function _drawWaterPropsAndSmb(ctx, w, waterY, pierY, scale, timeSec, state) {
  const midWaterY = waterY + (pierY - waterY) * 0.44;
  // 1. Bobbing hyper-real Party Raft off to the left-center water
  const raftX = w * 0.36 + Math.sin(timeSec * 0.75) * 6;
  const raftY = midWaterY + Math.sin(timeSec * 2.1) * 2.2;
  const raftImg = getHyperRealSprite('party-raft');
  ctx.save();
  ctx.translate(raftX, raftY);
  ctx.rotate(Math.sin(timeSec * 1.4) * 0.035);
  if (raftImg) {
    const rw = scale * 1.65;
    const rh = rw * ((raftImg.naturalHeight || raftImg.height) / Math.max(1, raftImg.naturalWidth || raftImg.width));
    ctx.fillStyle = 'rgba(4, 24, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, rh * 0.12, rw * 0.46, Math.max(3, rh * 0.16), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(raftImg, -rw * 0.5, -rh * 0.76, rw, rh);
  } else {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, 0, scale * 0.52, scale * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Floating High-Vis Orange Surface Marker Buoy (SMB) marking the exact dive site entrance below!
  const smbX = w * 0.67 + Math.sin(timeSec * 1.15 + 1.2) * 3.5;
  const smbY = midWaterY + 3 + Math.sin(timeSec * 2.4 + 0.8) * 1.8;
  const smbBoost = state?.smbDeployed ? 1.18 : 1.0;
  ctx.save();
  ctx.translate(smbX, smbY);
  ctx.rotate(Math.sin(timeSec * 1.8) * 0.08);
  // Subtle tether line down into water
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(2, 16);
  ctx.stroke();
  // Water ripple ring
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 12 * smbBoost, 3.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  // High-vis neon orange cylindrical sausage SMB
  const bw = 7.5 * smbBoost;
  const bh = 25 * smbBoost;
  ctx.fillStyle = '#f97316';
  _roundedRectPath(ctx, -bw * 0.5, -bh, bw, bh, bw * 0.45);
  ctx.fill();
  // SOLAS reflective tape band near top
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-bw * 0.5, -bh + 4, bw, 3.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(-bw * 0.3, -bh + 2, bw * 0.22, bh - 4);
  ctx.restore();
}

function _drawVictoryStageDeck(ctx, w, h, waterY, pierY, biome) {
  ctx.save();
  if (biome === 'wreck') {
    // Charter Dive Boat Teak & White Marine Gelcoat Stern Swim Platform
    // Hull reflection shadow on water
    ctx.fillStyle = 'rgba(2, 16, 30, 0.46)';
    ctx.fillRect(0, pierY - 12, w, 14);
    // White fiberglass gunwale lip
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, pierY - 10, w, 6);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, pierY - 5, w, 3);
    // Rich inlaid teakwood swim deck
    const teakGrad = ctx.createLinearGradient?.(0, pierY - 2, 0, h);
    if (teakGrad && typeof teakGrad.addColorStop === 'function') {
      teakGrad.addColorStop(0, '#c07b3e');
      teakGrad.addColorStop(0.45, '#9a5b27');
      teakGrad.addColorStop(1, '#6c3b15');
      ctx.fillStyle = teakGrad;
    } else {
      ctx.fillStyle = '#9a5b27';
    }
    ctx.fillRect(0, pierY - 2, w, h - pierY + 2);
    // Crisp dark marine caulking seams across teak deck
    ctx.strokeStyle = 'rgba(24, 14, 8, 0.55)';
    ctx.lineWidth = 1.4;
    for (let px = 18; px < w; px += 34) {
      const tilt = ((px / w) - 0.5) * 26;
      ctx.beginPath();
      ctx.moveTo(px, pierY - 2);
      ctx.lineTo(px + tilt, h);
      ctx.stroke();
    }
    // Horizontal plank border strip
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, pierY - 2, w, 2);
    // Stainless boarding ladder dipping off far left stern edge
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(14, pierY - 20);
    ctx.lineTo(14, pierY + 6);
    ctx.moveTo(32, pierY - 20);
    ctx.lineTo(32, pierY + 6);
    for (let r = 0; r < 3; r++) {
      const ry = pierY - 14 + r * 8;
      ctx.moveTo(14, ry);
      ctx.lineTo(32, ry);
    }
    ctx.stroke();
  } else {
    // Weathered Expedition Timber Pier with underwater pilings & warm wood grain
    const pilingXs = [w * 0.07, w * 0.28, w * 0.50, w * 0.72, w * 0.93];
    for (let i = 0; i < pilingXs.length; i++) {
      const px = pilingXs[i];
      // Piling reflection in water
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.fillRect(px - 6, waterY + 2, 12, Math.max(4, pierY - waterY));
      // Timber piling post extending slightly above deck as low dock bollard on outer edges
      const topY = (i === 0 || i === pilingXs.length - 1) ? pierY - 16 : pierY - 8;
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(px - 7, topY, 14, Math.max(10, pierY - topY + 6));
      ctx.fillStyle = '#6c3a1d';
      ctx.fillRect(px - 5, topY, 5, Math.max(10, pierY - topY + 6));
      if (i === 0 || i === pilingXs.length - 1) {
        // Coiled hemp mooring rope around outer bollard
        ctx.strokeStyle = '#d6b483';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 7, pierY - 10);
        ctx.lineTo(px + 7, pierY - 9);
        ctx.moveTo(px - 7, pierY - 6);
        ctx.lineTo(px + 7, pierY - 5);
        ctx.stroke();
      }
    }

    // Pier deck wood planks with sunlit bevel
    const deckGrad = ctx.createLinearGradient?.(0, pierY - 8, 0, h);
    if (deckGrad && typeof deckGrad.addColorStop === 'function') {
      deckGrad.addColorStop(0, '#b96d2b');
      deckGrad.addColorStop(0.14, '#924c1b');
      deckGrad.addColorStop(0.62, '#6f3612');
      deckGrad.addColorStop(1, '#472109');
      ctx.fillStyle = deckGrad;
    } else {
      ctx.fillStyle = '#78350f';
    }
    ctx.fillRect(0, pierY - 8, w, h - pierY + 8);
    // Warm sunlit top edge highlight
    ctx.fillStyle = 'rgba(254, 215, 170, 0.36)';
    ctx.fillRect(0, pierY - 8, w, 2.5);
    // Perspective deck boards
    ctx.strokeStyle = 'rgba(30, 14, 5, 0.48)';
    ctx.lineWidth = 1.3;
    for (let px = 20; px < w; px += 34) {
      const tilt = ((px / w) - 0.5) * 28;
      ctx.beginPath();
      ctx.moveTo(px, pierY - 8);
      ctx.lineTo(px + tilt, h);
      ctx.stroke();
    }
    // Horizontal cross-beam seam
    ctx.strokeStyle = 'rgba(24, 10, 3, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, pierY + 14);
    ctx.lineTo(w, pierY + 14);
    ctx.stroke();
  }
  ctx.restore();
}

function _truncateWord(str, maxLen = 22) {
  const s = String(str || '').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return lastSpace >= Math.floor(maxLen * 0.55) ? cut.slice(0, lastSpace) : cut;
}

function _drawHyperRealTreasureShowcase(ctx, chestX, chestY, scale, timeSec, biome, state) {
  const chestKey = resolveVictoryChestSpriteKey(biome, state);
  const chestImg = getHyperRealSprite(chestKey);
  const hasBoss = Boolean(state?.boss?.name);
  const items = Array.isArray(state?.collectedItems) ? state.collectedItems : [];
  const lootCount = Math.max(items.length, Number(state?.lootCount) || 0);
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);

  ctx.save();
  // Grounded contact shadow beneath chest
  ctx.fillStyle = 'rgba(8, 16, 26, 0.42)';
  ctx.beginPath();
  ctx.ellipse(chestX, chestY + 2, scale * 0.78, Math.max(4, scale * 0.14), 0, 0, Math.PI * 2);
  ctx.fill();

  // Radiant treasure aura behind open chest
  const auraR = scale * (0.95 + pulse * 0.18);
  const auraGrad = ctx.createRadialGradient?.(chestX, chestY - scale * 0.55, 2, chestX, chestY - scale * 0.55, auraR);
  const glowInner = hasBoss ? 'rgba(250, 204, 21, 0.48)' : lootCount > 0 ? 'rgba(56, 189, 248, 0.38)' : 'rgba(253, 224, 71, 0.24)';
  if (auraGrad && typeof auraGrad.addColorStop === 'function') {
    auraGrad.addColorStop(0, glowInner);
    auraGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = auraGrad;
  } else {
    ctx.fillStyle = glowInner;
  }
  ctx.beginPath();
  ctx.arc(chestX, chestY - scale * 0.55, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Draw hyper-real open chest cutout (or clean stylized fallback in Node tests)
  let chestTopY = chestY - scale * 1.1;
  if (chestImg) {
    const cw = scale * 1.56;
    const ch = cw * ((chestImg.naturalHeight || chestImg.height) / Math.max(1, chestImg.naturalWidth || chestImg.width));
    ctx.drawImage(chestImg, chestX - cw * 0.5, chestY - ch + scale * 0.12, cw, ch);
    chestTopY = chestY - ch + scale * 0.12;
  } else {
    const cw = scale * 1.1;
    const ch = scale * 0.72;
    ctx.fillStyle = hasBoss ? '#ca8a04' : '#92400e';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    _roundedRectPath(ctx, chestX - cw * 0.5, chestY - ch, cw, ch, 6);
    ctx.fill();
    ctx.stroke();
    chestTopY = chestY - ch;
  }

  // Rising golden treasure sparkles drifting out of the open chest
  const sparkCols = hasBoss ? ['#fef08a', '#facc15', '#fb923c'] : ['#fef08a', '#38bdf8', '#6ee7b7'];
  for (let i = 0; i < 6; i++) {
    const ph = (timeSec * (0.55 + (i % 3) * 0.18) + i * 0.17) % 1;
    const sx = chestX + Math.sin(timeSec * 2.4 + i * 1.9) * scale * 0.36;
    const sy = chestTopY + scale * 0.16 - ph * scale * 0.82;
    ctx.fillStyle = sparkCols[i % sparkCols.length];
    ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.5, 2.4 * (1 - ph * 0.4)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crisp Dive Haul Callout Badge right above chest
  let haulLabel = '🤿 SITE CLEARED';
  if (hasBoss) {
    haulLabel = `${state.boss.icon || '🏆'} ${_truncateWord(state.boss.trophyName || state.boss.name, 22)}`;
  } else if (items.length > 0 && items[0]?.name) {
    const more = lootCount > 1 ? ` +${lootCount - 1}` : '';
    haulLabel = `💎 ${_truncateWord(items[0].name, 21)}${more}`;
  } else if (state?.bodyRecovered) {
    haulLabel = '🛟 RECOVERED';
  } else if ((state?.hatchesOpened || 0) > 0) {
    haulLabel = `🚪 ${state.hatchesOpened} HATCH${state.hatchesOpened === 1 ? '' : 'ES'}`;
  } else if (lootCount > 0) {
    haulLabel = `💎 ×${lootCount} RELICS`;
  }

  ctx.font = '800 9.5px ui-sans-serif, system-ui, sans-serif';
  const tw = ctx.measureText?.(haulLabel)?.width || haulLabel.length * 5.8;
  const pw = Math.min(182, tw + 16);
  const ph = 18;
  const px = Math.min(chestX - pw * 0.5, (ctx.canvas?.width || 720) - pw - 8);
  const py = Math.max(40, chestTopY - 22);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.strokeStyle = hasBoss ? 'rgba(250, 204, 21, 0.78)' : 'rgba(56, 189, 248, 0.62)';
  ctx.lineWidth = 1.1;
  _roundedRectPath(ctx, px, py, pw, ph, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hasBoss ? '#fef08a' : '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(haulLabel, px + pw * 0.5, py + ph * 0.5 + 0.5, pw - 10);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

/**
 * Pure 2D Canvas renderer for the live Topside Victory Photo scene (v322 Graphical Parity).
 */
export function renderVictoryPhotoFrame(ctx, w, h, state, timeSec = 0) {
  if (!ctx || !w || !h) return;
  const level = state?.level || null;
  const biome = classifyTopsideBiome(level);
  const style = level?.theme?.surfaceStyle || '';
  const sky = SITE_SKY_PALETTES[style] || BIOME_FALLBACK_SKY[biome] || BIOME_FALLBACK_SKY.cenote;
  const waterY = Math.round(h * 0.49);
  const pierY = Math.round(h * 0.81);
  // Generous hero-first scale so your avatar's face, 2.5D turns & fluid hand gestures shine clearly (v325!)
  const scale = Math.max(34, Math.min(76, h * 0.192));
  const propScale = Math.min(scale * 0.66, 48);
  const danceMove = POPULAR_DANCE_MOVES.includes(state?.danceMove) ? state.danceMove : 'kpop-hip-sway';
  const burstAge = Math.max(0, timeSec - (state?.burstAt || 0));
  const hypeEnergy = Math.max(0.42, Math.min(1, 0.48 + Math.max(0, 1 - burstAge / 3.2) * 0.52));
  const lightProf = getTopsideLightingProfile(state?.lightingId);
  const isNight = lightProf.id === 'night';
  const isSunset = lightProf.id === 'sunset';

  ctx.save();

  // ── 1. Site Sky Gradient + Photorealistic Mirror-Tiled `skyBackdropImg` Panorama ──
  const skyGrad = ctx.createLinearGradient?.(0, 0, 0, waterY);
  if (skyGrad && typeof skyGrad.addColorStop === 'function') {
    skyGrad.addColorStop(0, sky[0]);
    skyGrad.addColorStop(0.56, sky[1]);
    skyGrad.addColorStop(1, sky[2]);
    ctx.fillStyle = skyGrad;
  } else {
    ctx.fillStyle = sky[1];
  }
  ctx.fillRect(0, 0, w, waterY + 2);

  // Mirror-tiled site sky panorama (exact graphical parity with `surfaceRenderer.js`!)
  const skyImg = state?.skyBackdropImg;
  if (skyImg && (skyImg.naturalWidth || skyImg.width) > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, waterY + 2);
    ctx.clip?.();
    const iw = skyImg.naturalWidth || skyImg.width;
    const ih = skyImg.naturalHeight || skyImg.height;
    const drawH = Math.max(waterY + 28, h * 0.72);
    const tileW = drawH * (iw / Math.max(1, ih));
    const drawY = Math.min(0, waterY - drawH * 0.78);
    const scrollX = Math.sin(timeSec * 0.12) * 14;
    const firstTile = Math.floor(-scrollX / tileW) - 1;
    const lastTile = Math.ceil((w - scrollX) / tileW) + 1;
    for (let t = firstTile; t <= lastTile; t++) {
      const dx = scrollX + t * tileW;
      const mirrored = (Math.abs(t) & 1) === 1;
      ctx.save();
      if (mirrored) {
        ctx.translate(dx + tileW, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(skyImg, 0, 0, tileW + 1, drawH);
      } else {
        ctx.drawImage(skyImg, dx, drawY, tileW + 1, drawH);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Time-of-Day atmospheric glaze (Golden Sunset / Starlight Party)
  if (lightProf.skyStops) {
    const todGrad = ctx.createLinearGradient?.(0, 0, 0, waterY);
    if (todGrad && typeof todGrad.addColorStop === 'function') {
      todGrad.addColorStop(0, lightProf.skyStops[0]);
      todGrad.addColorStop(0.45, lightProf.skyStops[1]);
      todGrad.addColorStop(0.82, lightProf.skyStops[2]);
      todGrad.addColorStop(1, lightProf.skyStops[3]);
      ctx.save();
      ctx.globalAlpha = isNight ? 0.76 : 0.52;
      ctx.fillStyle = todGrad;
      ctx.fillRect(0, 0, w, waterY + 2);
      ctx.restore();
    }
  }

  // Shimmering Polar / Iceland Aurora Borealis curtains!
  const hasAurora = biome === 'polar' || style === 'aurora-basalt' || style === 'grjotagja-rift';
  if (hasAurora) {
    _drawAuroraCurtains(ctx, w, waterY, timeSec, isNight ? 1.15 : 0.85);
  }

  // Twinkling Starlight Field
  if (lightProf.starAlpha > 0.05) {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    const starCount = isNight ? 38 : 14;
    for (let si = 0; si < starCount; si++) {
      const sx = (si * 97 + 23) % w;
      const sy = (si * 31 + 11) % Math.max(18, Math.round(waterY * 0.72));
      const tw = 0.42 + 0.58 * Math.sin(timeSec * 2.5 + si * 1.7);
      ctx.globalAlpha = lightProf.starAlpha * tw;
      ctx.beginPath();
      ctx.arc(sx, sy, (si % 3 === 0) ? 1.85 : 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun / Sunset Glow + Volumetric Diagonal Sunbeams OR Pure Geometric Crescent Moon
  const sunX = w * 0.77;
  const sunY = isSunset ? waterY * 0.70 : waterY * 0.34;
  const sunR = Math.max(12, h * 0.068);
  if (!hasAurora || isNight || isSunset) {
    ctx.save();
    const haloGrad = ctx.createRadialGradient?.(sunX, sunY, 2, sunX, sunY, sunR * 3.1);
    if (haloGrad && typeof haloGrad.addColorStop === 'function') {
      haloGrad.addColorStop(0, lightProf.sunGlow || 'rgba(254, 240, 138, 0.35)');
      haloGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = haloGrad;
    } else {
      ctx.fillStyle = lightProf.sunGlow || 'rgba(254, 240, 138, 0.25)';
    }
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lightProf.sunColor || '#fef9c3';
    ctx.beginPath();
    if (isNight) {
      ctx.arc(sunX, sunY, sunR, 0.45 * Math.PI, 1.55 * Math.PI, false);
      ctx.arc(sunX + sunR * 0.42, sunY, sunR * 0.86, 1.42 * Math.PI, 0.58 * Math.PI, true);
      ctx.closePath();
    } else {
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    }
    ctx.fill();

    // Subtle volumetric sunbeams on Midday & Sunset
    if (!isNight) {
      const rayGrad = ctx.createLinearGradient?.(sunX, sunY, sunX - 40, waterY);
      if (rayGrad && typeof rayGrad.addColorStop === 'function') {
        rayGrad.addColorStop(0, isSunset ? 'rgba(254, 215, 170, 0.14)' : 'rgba(255, 249, 224, 0.10)');
        rayGrad.addColorStop(1, 'rgba(255, 249, 224, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        for (let r = -2; r <= 1; r++) {
          ctx.moveTo(sunX, sunY);
          ctx.lineTo(sunX + (r - 0.28) * 78 - 40, waterY);
          ctx.lineTo(sunX + (r + 0.28) * 78 + 16, waterY);
          ctx.closePath();
        }
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Post-Storm Victory Rainbow Arc if the player conquered a rainy/stormy dive!
  const wId = String(state?.weatherId || '').toLowerCase();
  if ((wId.includes('storm') || wId.includes('rain') || wId.includes('squall')) && !isNight) {
    ctx.save();
    const rbCols = ['rgba(244,63,94,0.20)', 'rgba(251,146,60,0.20)', 'rgba(250,204,21,0.20)', 'rgba(74,222,128,0.20)', 'rgba(56,189,248,0.20)'];
    for (let i = 0; i < rbCols.length; i++) {
      ctx.strokeStyle = rbCols[i];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.52, waterY + 26, w * 0.34 - i * 4, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Delicate gliding seabirds in distance (daytime / sunset)
  if (!isNight) {
    ctx.save();
    ctx.strokeStyle = isSunset ? 'rgba(67, 20, 7, 0.55)' : 'rgba(15, 38, 56, 0.45)';
    ctx.lineWidth = 1.4;
    for (let b = 0; b < 3; b++) {
      const bx = ((w * (0.28 + b * 0.16) + timeSec * (11 + b * 3)) % (w + 40)) - 20;
      const by = waterY * (0.26 + (b % 2) * 0.14) + Math.sin(timeSec * 2 + b * 2.1) * 4;
      const flap = Math.sin(timeSec * 5.2 + b * 1.9) * 3.5;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ── 2. Distant Biome Headlands + Sparkling Sun-Path Lagoon / Ocean Water ──
  _drawDistantBiomeHorizon(ctx, w, waterY, biome, lightProf);

  const watGrad = ctx.createLinearGradient?.(0, waterY, 0, h);
  if (watGrad && typeof watGrad.addColorStop === 'function') {
    watGrad.addColorStop(0, sky[3]);
    watGrad.addColorStop(0.55, '#063754');
    watGrad.addColorStop(1, '#021728');
    ctx.fillStyle = watGrad;
  } else {
    ctx.fillStyle = sky[3];
  }
  ctx.fillRect(0, waterY, w, h - waterY);
  if (lightProf.waterTint) {
    ctx.fillStyle = lightProf.waterTint;
    ctx.fillRect(0, waterY, w, h - waterY);
  }

  // Horizon specular shimmer path beneath sun / moon
  ctx.save();
  const pathCol = isSunset ? 'rgba(253, 186, 116, 0.44)' : isNight ? 'rgba(186, 230, 253, 0.34)' : 'rgba(254, 249, 195, 0.38)';
  ctx.fillStyle = pathCol;
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const wy = waterY + 3 + t * (pierY - waterY - 8);
    const rw = (18 + t * 44) * (0.82 + 0.18 * Math.sin(timeSec * 3 + i * 1.4));
    const ox = Math.sin(timeSec * 2.1 + i * 1.7) * 6;
    ctx.fillRect(sunX - rw * 0.5 + ox, wy, rw, 2.2);
  }
  // General lagoon water sparkle lines
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 7; i++) {
    const wy = waterY + 6 + i * ((pierY - waterY) * 0.14);
    const shift = Math.sin(timeSec * 1.6 + i * 1.3) * 16;
    ctx.beginPath();
    ctx.moveTo(w * (0.06 + i * 0.13) + shift, wy);
    ctx.lineTo(w * (0.19 + i * 0.13) + shift, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Floating Party Raft + High-Vis Orange Dive SMB Buoy marking the dive site below!
  _drawWaterPropsAndSmb(ctx, w, waterY, pierY, propScale, timeSec, state);

  // ── 3. Biome-Matched Hangout Setpiece OR Shipwreck Charter Dive Boat ──
  if (biome === 'wreck') {
    const boatImg = getHyperRealSprite('dive-boat');
    const boatBob = Math.sin(timeSec * 1.4) * 2.2;
    if (boatImg) {
      const bw = w * 0.62;
      const bh = bw * ((boatImg.naturalHeight || boatImg.height) / Math.max(1, boatImg.naturalWidth || boatImg.width));
      const bx = w * 0.48 - bw * 0.5;
      const by = waterY - bh * 0.66 + boatBob;
      ctx.drawImage(boatImg, bx, by, bw, bh);
      drawPartyDiveBoatEnhancements(ctx, w * 0.48, waterY + 12 + boatBob, bw, bh, propScale * 0.68, timeSec, hypeEnergy, { isPhotoBoat: true });
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(w * 0.12, waterY + 8);
      ctx.lineTo(w * 0.88, waterY + 8);
      ctx.lineTo(w * 0.82, waterY - h * 0.12);
      ctx.lineTo(w * 0.18, waterY - h * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(w * 0.18, waterY - h * 0.05, w * 0.64, h * 0.04);
      drawPartyDiveBoatEnhancements(ctx, w * 0.5, waterY + 6, w * 0.72, h * 0.28, propScale * 0.68, timeSec, hypeEnergy);
    }
  } else {
    drawBiomeSurfaceHangout(ctx, level, w * 0.16, waterY + 12, propScale * 0.92, timeSec, { facing: 1 });
  }

  // ── 4. Overhead Beat-Synced Festive Party String Lights (synced to Boombox Vibe!) ──
  drawFestiveStringLights(ctx, w * 0.02, h * 0.10, w * 0.98, h * 0.11, propScale * 0.70, timeSec, 0.40);

  // ── 5. Biome-Accurate Foreground Stage Deck (Teak Boat Stern vs Timber Expedition Pier) ──
  _drawVictoryStageDeck(ctx, w, h, waterY, pierY, biome);

  // ── 6. Left-Side Hyper-Real Beach Props (Umbrella, Pulsing Boombox+Cooler, Scuba Gear Rack) ──
  if (biome !== 'polar') {
    drawBeachUmbrella(ctx, w * 0.94, pierY + 2, propScale * 0.94, biome === 'wreck' ? 1 : 0, -0.10);
  }
  drawPartyGearProps(ctx, w * 0.075, pierY + 3, propScale * 0.98, timeSec, 'party');
  drawPartyGearProps(ctx, w * 0.17, pierY - 2, propScale * 0.88, timeSec, 'gear');

  // Subtle Boombox Vibe beat aura on the wooden boards at Sunset/Night
  if (isNight || isSunset) {
    const bb = getBoomboxBeat(timeSec);
    ctx.save();
    ctx.fillStyle = `rgba(${bb.vibe.ledRgba}, ${(0.08 + bb.beat * 0.12).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(w * 0.09, pierY + 6, scale * 1.25, scale * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ── 7. Interactive Victory Dance Cypher (Spotlight + Movable Hero + Teammate Passes + Crowd!) ──
  const cypher = ensureVictoryCypherState(state);
  const heroRoster = cypher.roster;
  const centerStageX = w * 0.50;
  const minStageX = w * 0.22;
  const maxStageX = w * 0.78;
  const stageActors = [];
  const spotMember = heroRoster[cypher.spotlightIdx] || heroRoster[0];
  const spotX = Math.max(minStageX, Math.min(maxStageX, spotMember.xNorm * w));
  const spotY = pierY + 2 + spotMember.zNorm * 9.5;

  // Volumetric Golden/Cyan Stage Spotlight Cone beaming onto the active spotlight dancer!
  ctx.save();
  const spotComboBoost = Math.min(1, cypher.comboCount * 0.16);
  const coneGrad = ctx.createLinearGradient?.(spotX, h * 0.08, spotX, spotY + 12);
  if (coneGrad && typeof coneGrad.addColorStop === 'function') {
    coneGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.22 + spotComboBoost * 0.16).toFixed(3)})`);
    coneGrad.addColorStop(0.75, `rgba(56, 189, 248, ${(0.10 + spotComboBoost * 0.08).toFixed(3)})`);
    coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0.03)');
    ctx.fillStyle = coneGrad;
  } else {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
  }
  ctx.beginPath();
  ctx.moveTo(spotX - 16, h * 0.08);
  ctx.lineTo(spotX + 16, h * 0.08);
  ctx.lineTo(spotX + scale * 1.45, spotY + 12);
  ctx.lineTo(spotX - scale * 1.45, spotY + 12);
  ctx.closePath();
  ctx.fill();
  // Glowing golden spotlight floor pool beneath spotlight dancer's feet
  ctx.fillStyle = `rgba(254, 240, 138, ${(0.18 + spotComboBoost * 0.18).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(spotX, spotY + 2, scale * 0.88, Math.max(5, scale * 0.19), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(253, 224, 71, ${(0.45 + spotComboBoost * 0.35).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(spotX, spotY + 2, scale * 0.72, Math.max(4, scale * 0.14), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Flanking cheering crowd dancers tucked slightly upstage & smaller so Hero + Buddy stay the unmistakable stars!
  const syncCrowd = state?.syncCrowd !== false;
  const crowdSlots = [
    { baseX: w * 0.235, roamX: w * 0.014, roamZ: 4.5, spdX: 0.68, spdZ: 0.52, ph: 0.5, move: danceMove, gender: 'female', seed: 2 },
    { baseX: w * 0.755, roamX: w * 0.014, roamZ: 4.5, spdX: 0.64, spdZ: 0.48, ph: 2.8, move: syncCrowd ? danceMove : 'hula', gender: 'male', seed: 5 },
  ];
  for (let i = 0; i < crowdSlots.length; i++) {
    const cs = crowdSlots[i];
    const tX = timeSec * cs.spdX + cs.ph;
    const tZ = timeSec * cs.spdZ + cs.ph * 1.4;
    const dx = Math.sin(tX) * cs.roamX;
    const vx = Math.cos(tX) * cs.spdX * cs.roamX;
    const dz = Math.sin(tZ);
    const xPos = Math.max(minStageX, Math.min(maxStageX, cs.baseX + dx));
    const yPos = pierY - 12 + dz * cs.roamZ;
    const depthScale = 0.64 + (dz + 1) * 0.035;
    const facing = Math.abs(vx) > 4 ? (vx >= 0 ? 1 : -1) : (xPos < centerStageX ? 1 : -1);
    stageActors.push({
      x: xPos,
      y: yPos,
      scale: scale * depthScale,
      name: '',
      isHero: false,
      isSpotlight: false,
      spec: {
        id: 9000 + i,
        role: 'party-dance',
        danceMove: cs.move,
        gender: cs.gender,
        seed: cs.seed,
        facing,
        hypeEnergy,
        expression: 'hyped',
        allow25DSpin: true,
      },
    });
  }

  // Hero Diver + Squad / Crew Teammates (movable spotlight dancer + 2.5D yaw & 360° spin stunts!)
  const heroMood = state?.mood || null;
  for (let i = 0; i < heroRoster.length; i++) {
    const member = heroRoster[i];
    const isSpotlight = i === cypher.spotlightIdx;
    const mx = Math.max(minStageX, Math.min(maxStageX, member.xNorm * w));
    const my = pierY + 2 + member.zNorm * 9.5;
    const depthMult = (isSpotlight ? 1.04 : 0.94) + (member.zNorm + 1) * 0.055;
    const moveId = POPULAR_DANCE_MOVES.includes(member.danceMove) ? member.danceMove : danceMove;
    const spinElapsed = timeSec - (member.spinStartedAt ?? -99);
    const hasSpin = spinElapsed >= 0 && spinElapsed < 0.78;
    const strideYaw = Math.abs(member.vx || 0) > 0.03 ? Math.max(-0.65, Math.min(0.65, member.vx * 1.4)) : null;
    const facing = Math.abs(member.vx || 0) > 0.04 ? (member.vx >= 0 ? 1 : -1) : (i % 2 === 0 ? 1 : -1);

    let spec;
    if (member.isHero) {
      const heroAv = state?.avatar
        ? (heroMood ? { ...state.avatar, expression: heroMood } : state.avatar)
        : null;
      spec = buildTopsideSpecFromAvatar(heroAv, {
        id: 9200 + i,
        role: 'party-dance',
        danceMove: moveId,
        seed: 11,
        facing,
        hypeEnergy: isSpotlight ? Math.max(hypeEnergy, 0.72) : hypeEnergy,
        allow25DSpin: true,
        ...(hasSpin ? { spinElapsedSec: spinElapsed } : {}),
        ...(strideYaw !== null ? { yawRad: strideYaw } : {}),
        ...(heroMood ? { expression: heroMood } : {}),
      });
    } else {
      const livSpec = _liveryToTopsideSpec(member.livery, member.seed);
      const buddyAv = buildSquadMemberAvatar(member, i);
      spec = buildTopsideSpecFromAvatar(buddyAv, {
        id: 9200 + i,
        role: 'party-dance',
        danceMove: moveId,
        seed: member.seed,
        facing,
        hypeEnergy: isSpotlight ? Math.max(hypeEnergy, 0.78) : hypeEnergy,
        expression: 'hyped',
        allow25DSpin: true,
        ...(hasSpin ? { spinElapsedSec: spinElapsed } : {}),
        ...(strideYaw !== null ? { yawRad: strideYaw } : {}),
        ...(member.avatar ? {} : { customSwim: livSpec.customSwim }),
        customWet: livSpec.customWet,
      });
    }

    stageActors.push({
      x: mx,
      y: my,
      scale: scale * (member.isHero ? 1.10 : 0.99) * depthMult,
      name: member.name,
      isHero: member.isHero,
      isSpotlight,
      spec,
    });
  }

  // True 3D Y-sorted painter's order (note: per-foot 2.5D shadows are drawn inside drawTopsidePerson!)
  stageActors.sort((a, b) => a.y - b.y);
  for (let i = 0; i < stageActors.length; i++) {
    const act = stageActors[i];
    drawTopsidePerson(ctx, act.x, act.y, act.scale, timeSec, act.spec);
    if (act.name) {
      const lbl = act.isSpotlight ? `🎤 ${String(act.name).slice(0, 11)}` : String(act.name).slice(0, 12);
      ctx.font = '800 9.5px ui-sans-serif, system-ui, sans-serif';
      const nw = (ctx.measureText?.(lbl)?.width || lbl.length * 5.8) + 12;
      const ny = Math.min(h - 28, act.y + 7);
      ctx.fillStyle = act.isSpotlight ? 'rgba(120, 53, 15, 0.88)' : act.isHero ? 'rgba(15, 23, 42, 0.78)' : 'rgba(15, 23, 42, 0.64)';
      _roundedRectPath(ctx, act.x - nw * 0.5, ny, nw, 15, 7.5);
      ctx.fill();
      if (act.isSpotlight) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = act.isSpotlight ? '#fef08a' : act.isHero ? '#fde68a' : '#e2e8f0';
      ctx.fillText(lbl, act.x, ny + 8);
      ctx.textBaseline = 'alphabetic';
    }
  }

  // Flying Golden Star-Comet Pass Arc when passing spotlight to a teammate!
  const passAge = timeSec - (cypher.passStartedAt ?? -99);
  if (passAge >= 0 && passAge < 0.52) {
    const u = passAge / 0.52;
    const x0 = cypher.passFromX * w;
    const x1 = cypher.passToX * w;
    const mxArc = (x0 + x1) * 0.5;
    const myArc = pierY - scale * 2.4;
    const mt = 1 - u;
    const px = mt * mt * x0 + 2 * mt * u * mxArc + u * u * x1;
    const py = mt * mt * (pierY - scale * 1.1) + 2 * mt * u * myArc + u * u * (pierY - scale * 1.1);
    ctx.save();
    ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - u) * 0.75})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, pierY - scale * 1.1);
    ctx.quadraticCurveTo(mxArc, myArc, px, py);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(px, py, 6.5 * (1 - u * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Live Stunt Callout right above the spotlight dancer!
  const callAge = timeSec - (cypher.calloutAt ?? -99);
  if (cypher.callout && callAge >= 0 && callAge < 1.85) {
    const cu = callAge / 1.85;
    const ca = cu < 0.14 ? cu / 0.14 : cu > 0.72 ? (1 - cu) / 0.28 : 1;
    const cyText = Math.max(62, spotY - scale * 2.24 - cu * 12);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ca));
    ctx.font = '900 11px ui-sans-serif, system-ui, sans-serif';
    const ctw = (ctx.measureText?.(cypher.callout)?.width || cypher.callout.length * 6.5) + 16;
    const cxBox = Math.max(12, Math.min(w - ctw - 12, spotX - ctw * 0.5));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
    ctx.lineWidth = 1.25;
    _roundedRectPath(ctx, cxBox, cyText - 10, ctw, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cypher.callout, cxBox + ctw * 0.5, cyText + 0.5);
    ctx.restore();
  }

  // Upper-Center Live Combo Streak & Move Chain Pill when comboCount >= 2!
  if (cypher.comboCount >= 2 && timeSec <= cypher.comboExpiresAt) {
    const remFrac = Math.max(0, Math.min(1, (cypher.comboExpiresAt - timeSec) / 6.2));
    const chainIcons = cypher.comboChain.map((c) => c.icon).join('→');
    const comboTxt = `🔥 ×${cypher.comboCount} COMBO · ${chainIcons}`;
    ctx.save();
    ctx.font = '900 10.5px ui-sans-serif, system-ui, sans-serif';
    const cw = Math.min(220, (ctx.measureText?.(comboTxt)?.width || comboTxt.length * 6.4) + 20);
    const cx = w * 0.5 - cw * 0.5;
    const cyPill = 35;
    ctx.fillStyle = 'rgba(88, 28, 135, 0.84)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
    ctx.lineWidth = 1.15;
    _roundedRectPath(ctx, cx, cyPill, cw, 22, 11);
    ctx.fill();
    ctx.stroke();
    // Glowing combo timer bar along bottom edge
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx + 10, cyPill + 18.5, Math.max(4, (cw - 20) * remFrac), 2);
    ctx.fillStyle = '#fef9c3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comboTxt, cx + cw * 0.5, cyPill + 10);
    ctx.restore();
  }

  // ── 8. Right-Foreground Hyper-Real Open Treasure Chest & Dive Haul Showcase! ──
  _drawHyperRealTreasureShowcase(ctx, w * 0.87, pierY + 5, propScale * 1.02, timeSec, biome, state);

  // ── 9. Interactive Squad High-Five Burst & Live Beach Ball Volley FX ──
  drawDockBeachBallVolley(ctx, centerStageX, pierY + 2, w * 0.44, propScale * 1.05, timeSec);
  drawSquadHighFiveFx(ctx, centerStageX, pierY - scale * 0.55, propScale * 1.02, timeSec);

  // ── 10. Light Festive Confetti Ribbons (subtle so faces stay crisp!) ──
  for (let i = 0; i < 20; i++) {
    const ph = (timeSec * (0.24 + (i % 5) * 0.055) + i * 0.143) % 1;
    const cx = ((i * 61 + Math.sin(timeSec * 2.0 + i) * 16) % w + w) % w;
    const cy = ph * (h * 0.88);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * (2.4 + (i % 4)) + i);
    ctx.fillStyle = CONFETTI_COLS[i % CONFETTI_COLS.length];
    ctx.globalAlpha = (ph > 0.82 ? (1 - ph) / 0.18 : 0.78);
    ctx.fillRect(-3.2, -1.6, 6.4, 3.2);
    ctx.restore();
  }

  // ── 11. Top Expedition Telemetry Ribbon (Site, Depth, Time, Explored% + Grade Seal) ──
  const siteTitle = String(level?.name || 'Expedition Site').slice(0, 26);
  const depthPart = (Number(state?.maxDepthM) || 0) > 0 ? ` · ${Math.round(state.maxDepthM)}m` : '';
  const timePart = (Number(state?.diveTimeSec) || 0) > 0 ? ` · ${_formatDiveTime(state.diveTimeSec)}` : '';
  const mapPart = (Number(state?.exploredPct) || 0) > 0 ? ` · ${Math.round(state.exploredPct)}% Map` : '';
  const leftStamp = `📍 ${siteTitle}${depthPart}${timePart}${mapPart}`;

  ctx.font = '800 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  const leftW = Math.min(w * 0.62, (ctx.measureText?.(leftStamp)?.width || leftStamp.length * 6.3) + 18);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
  ctx.lineWidth = 1;
  _roundedRectPath(ctx, 10, 9, leftW, 22, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(leftStamp, 19, 20.5, leftW - 18);

  // Top-right Grade + Score Seal Pill
  const gradeStr = String(state?.grade || 'S');
  const scoreStr = `${Math.round(Number(state?.score) || 0).toLocaleString()} PTS`;
  const rightStamp = `★ GRADE ${gradeStr} · ${scoreStr}`;
  const rightW = (ctx.measureText?.(rightStamp)?.width || rightStamp.length * 6.5) + 18;
  const isTopGrade = gradeStr.startsWith('S');
  ctx.fillStyle = isTopGrade ? 'rgba(120, 53, 15, 0.84)' : 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = isTopGrade ? 'rgba(250, 204, 21, 0.85)' : 'rgba(56, 189, 248, 0.58)';
  ctx.lineWidth = 1.15;
  _roundedRectPath(ctx, w - rightW - 10, 9, rightW, 22, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isTopGrade ? '#fef08a' : '#bae6fd';
  ctx.textAlign = 'right';
  ctx.fillText(rightStamp, w - 19, 20.5);

  // ── 12. Bottom-Left Compact Dive Accomplishment Chips along Deck Fascia ──
  const highlights = buildVictoryDiveHighlights(state).slice(0, 4);
  if (highlights.length > 0) {
    ctx.font = '800 9.5px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    let cxChip = 10;
    const cyChip = h - 22;
    for (let i = 0; i < highlights.length; i++) {
      const ch = highlights[i];
      const txt = `${ch.icon} ${ch.shortLabel || ch.label}`;
      const cwChip = (ctx.measureText?.(txt)?.width || txt.length * 5.8) + 14;
      if (cxChip + cwChip > w - 12) break;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.74)';
      ctx.strokeStyle = ch.accent === 'gold' ? 'rgba(250, 204, 21, 0.72)' : 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 0.95;
      _roundedRectPath(ctx, cxChip, cyChip, cwChip, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ch.accent === 'gold' ? '#fef08a' : '#e2e8f0';
      ctx.fillText(txt, cxChip + 7, cyChip + 8.5);
      cxChip += cwChip + 5;
    }
  }

  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

/**
 * Render a crisp, framed Expedition Polaroid PNG canvas (`780×448`) stamped with the
 * completed dive's site name, telemetry, crew roster, relics/trophy & certified seal (v322).
 */
export function renderVictoryPolaroidCard(sourceCanvas, state = {}) {
  const pw = 780;
  const ph = 538;
  const out = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!out) return null;
  out.width = pw;
  out.height = ph;
  const ctx = out.getContext?.('2d');
  if (!ctx) return null;

  // Warm archival cream Polaroid stock
  const bg = ctx.createLinearGradient?.(0, 0, 0, ph);
  if (bg && typeof bg.addColorStop === 'function') {
    bg.addColorStop(0, '#fcfbf8');
    bg.addColorStop(1, '#f1ede4');
    ctx.fillStyle = bg;
  } else {
    ctx.fillStyle = '#faf8f5';
  }
  ctx.fillRect(0, 0, pw, ph);

  // Subtle photo recess shadow & crisp photo frame matching taller 720x410 victory stage!
  const padX = 24;
  const padY = 22;
  const imgW = pw - padX * 2;
  const imgH = 408;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  _roundedRectPath(ctx, padX - 2, padY - 2, imgW + 4, imgH + 4, 8);
  ctx.fill();
  if (sourceCanvas) {
    ctx.save();
    _roundedRectPath(ctx, padX, padY, imgW, imgH, 6);
    ctx.clip?.();
    ctx.drawImage(sourceCanvas, padX, padY, imgW, imgH);
    ctx.restore();
  }

  // Bottom Polaroid Caption Area
  const siteName = String(state?.level?.name || 'Expedition Site');
  const region = state?.level?.region ? ` · ${state.level.region}` : '';
  const grade = String(state?.grade || 'S');
  const score = Math.round(Number(state?.score) || 0).toLocaleString();
  const depth = (Number(state?.maxDepthM) || 0) > 0 ? `${Math.round(state.maxDepthM)}m max` : '';
  const dur = (Number(state?.diveTimeSec) || 0) > 0 ? _formatDiveTime(state.diveTimeSec) : '';
  const explored = (Number(state?.exploredPct) || 0) > 0 ? `${Math.round(state.exploredPct)}% mapped` : '';
  const crewNames = [
    state?.diverName || 'You',
    ...(Array.isArray(state?.squad) ? state.squad.slice(0, 3).map((s) => s?.name).filter(Boolean) : []),
  ].join(', ');
  const dateStr = new Date().toISOString().slice(0, 10);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`${siteName}${region}`, padX + 4, padY + imgH + 34, imgW - 150);

  const metaBits = [depth, dur, explored, `Crew: ${crewNames}`, dateStr].filter(Boolean).join('  ·  ');
  ctx.fillStyle = '#475569';
  ctx.font = '700 12.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(metaBits, padX + 4, padY + imgH + 58, imgW - 150);

  const highlights = buildVictoryDiveHighlights(state).slice(0, 4).map((h) => `${h.icon} ${h.label}`).join('   ·   ');
  ctx.fillStyle = '#0369a1';
  ctx.font = '800 12.5px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(highlights || '🤿 Certified Safe Ascent · Techno Dive Expedition Log', padX + 4, padY + imgH + 84, imgW - 150);

  // Certified Expedition Stamp Seal on Bottom-Right
  const sx = pw - 86;
  const sy = padY + imgH + 56;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.14);
  ctx.strokeStyle = grade.startsWith('S') ? '#b45309' : '#0369a1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 33, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = grade.startsWith('S') ? '#92400e' : '#075985';
  ctx.font = '900 18px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(grade, 0, 2);
  ctx.font = '800 8px ui-monospace, monospace';
  ctx.fillText('TECHNO DIVE', 0, -16);
  ctx.fillText(`${score} PTS`, 0, 17);
  ctx.restore();

  return out;
}
