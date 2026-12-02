/**
 * Tiered Cave Enemies, Loot-Progression Scaling & Stealth Avoidance (v329 / v333).
 *
 * Distributes patrolling lesser cave enemies across ALL campaign levels (Guided,
 * Standard, and Hardcore), scaling density, archetype tier, HP, and strike damage
 * alongside the site's Loot / Gear Power progression (Tier I -> Tier V).
 *
 * Stealth Avoidance:
 * - Light-sensitive & ambush enemies (Abyssal Moray, Phantom Jelly, Hadal Angler)
 *   can be bypassed cleanly by cutting your torch ([L]), swimming calmly (< 1.35 m/s),
 *   and wearing Stealth gear (up to -65% detection radius).
 * - Slipping quietly past a patrolling threat awards a +75 STEALTH EVADE bonus;
 *   arming your Harpoon ([F]) and defeating them awards points + breathable Air!
 */

import { evaluateCaveSDF } from './collision.js';
import { computeSiteGearPowerRecommendation, resolveLevelMaxDepthM } from './levelProgression.js';
import { mirrorUnifiedAirTanks } from './stageStrategy.js';
import { getSecretLairForLevel } from './secretLairs.js';

export const HARDCORE_ENEMY_TYPES = Object.freeze({
  'cave-moray': Object.freeze({
    id: 'cave-moray',
    name: 'Abyssal Moray',
    icon: '🐍',
    minSiteIndex: 0,
    tier: 1,
    stealthAvoidable: true,
    lightSensitivity: 1.48,
    maxHp: 42,
    radius: 0.95,
    detectRange: 13.0,
    speed: 2.95,
    lungeSpeed: 6.1,
    damage: 13,
    airDropBar: 16,
    score: 150,
    bodyColor: '#1e3a5f',
    finColor: '#22d3ee',
    eyeColor: '#fde047',
  }),
  'venom-jelly': Object.freeze({
    id: 'venom-jelly',
    name: 'Phantom Jelly',
    icon: '🪼',
    minSiteIndex: 0,
    tier: 1,
    stealthAvoidable: true,
    lightSensitivity: 1.38,
    maxHp: 30,
    radius: 0.88,
    detectRange: 11.2,
    speed: 1.75,
    lungeSpeed: 3.2,
    damage: 10,
    airDropBar: 14,
    score: 130,
    bodyColor: '#6d28d9',
    finColor: '#e879f9',
    eyeColor: '#f5d0fe',
  }),
  'reef-stalker': Object.freeze({
    id: 'reef-stalker',
    name: 'Shadow Stalker',
    icon: '🦈',
    minSiteIndex: 0,
    tier: 2,
    stealthAvoidable: false,
    lightSensitivity: 1.15,
    maxHp: 54,
    radius: 1.04,
    detectRange: 14.5,
    speed: 3.45,
    lungeSpeed: 6.9,
    damage: 16,
    airDropBar: 20,
    score: 185,
    bodyColor: '#334155',
    finColor: '#38bdf8',
    eyeColor: '#fb7185',
  }),
  'abyssal-barracuda': Object.freeze({
    id: 'abyssal-barracuda',
    name: 'Abyssal Lancer',
    icon: '🗡️',
    minSiteIndex: 6,
    tier: 3,
    stealthAvoidable: false,
    lightSensitivity: 1.18,
    maxHp: 74,
    radius: 1.08,
    detectRange: 15.5,
    speed: 4.1,
    lungeSpeed: 8.2,
    damage: 20,
    airDropBar: 24,
    score: 240,
    bodyColor: '#1e1b4b',
    finColor: '#a78bfa',
    eyeColor: '#38bdf8',
  }),
  'hadal-angler': Object.freeze({
    id: 'hadal-angler',
    name: 'Hadal Angler',
    icon: '🏮',
    minSiteIndex: 15,
    tier: 4,
    stealthAvoidable: true,
    lightSensitivity: 1.55,
    maxHp: 96,
    radius: 1.22,
    detectRange: 14.0,
    speed: 2.75,
    lungeSpeed: 6.8,
    damage: 24,
    airDropBar: 28,
    score: 310,
    bodyColor: '#3b0764',
    finColor: '#f472b6',
    eyeColor: '#fde047',
  }),
});

function _hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

/**
 * Compute live stealth-adjusted detection radius for an enemy toward a diver.
 * Cutting torch ([L]), swimming calmly (< 1.35 m/s), and equipping Stealth gear
 * shrink detection radius by up to -65% on stealth-avoidable predators!
 */
export function computeEnemyDetectionRadius(enemy, diver, rigPerf = null, difficulty = 'standard', localSiltDensity = 0) {
  const spec = HARDCORE_ENEMY_TYPES[enemy?.kind] || HARDCORE_ENEMY_TYPES['cave-moray'];
  const torchOff = diver?.torchOn === false;
  const speed = Math.hypot(diver?.vx || 0, diver?.vy || 0);
  const calmTrim = speed < 1.35 && !diver?.dpvThrusting;
  const deadStill = speed < 0.12 && !diver?.dpvThrusting;
  const gearStealth = Math.min(0.4, Math.max(0, Number(rigPerf?.stealth || rigPerf?.stealthFactor || 0)));

  let mult = 1.0;
  if (torchOff) {
    mult *= spec.stealthAvoidable ? 0.54 : 0.72;
  }
  if (deadStill) {
    mult *= spec.stealthAvoidable ? 0.55 : 0.74;
  } else if (calmTrim) {
    mult *= spec.stealthAvoidable ? 0.76 : 0.88;
  } else if (speed > 3.2 || diver?.dpvThrusting) {
    mult *= 1.15;
  }
  // Dense floor silt clouds act as tactical stealth smoke-cover (up to -35% predator detection!)
  const siltCover = Math.min(0.35, Math.max(0, Number(localSiltDensity) || 0) * 0.45);
  mult *= 1 - siltCover;
  mult *= 1 - gearStealth;
  if (difficulty === 'guided') mult *= 0.82;
  else if (difficulty === 'hardcore') mult *= 1.12;

  const minFloor = spec.stealthAvoidable ? 0.22 : 0.44;
  return Math.max(1.9, spec.detectRange * Math.max(minFloor, Math.min(1.28, mult)));
}

/**
 * Spawn patrolling lesser cave enemies across ALL campaign levels, scaled smoothly
 * by site progression (Loot Tier I -> V) and chosen difficulty (Guided / Standard / Hardcore).
 */
export function spawnHardcoreCaveEnemies(level, { difficulty = 'standard', siteIndex = 0, seed = null } = {}) {
  if (!level || level.isProvingGrounds || level.isRescueDrill) return [];
  const segs = Array.isArray(level.segments) ? level.segments : [];
  if (segs.length < 2) return [];

  const cleanIdx = Math.max(0, Number.isFinite(Number(siteIndex)) ? Number(siteIndex) : 0);
  const rec = computeSiteGearPowerRecommendation(level, cleanIdx);
  const maxDepth = resolveLevelMaxDepthM(level);
  const diff = difficulty === 'hardcore' ? 'hardcore' : difficulty === 'guided' ? 'guided' : 'standard';

  const spawnX = level.spawn?.x ?? 10;
  const spawnY = level.spawn?.y ?? 2;
  const exitX = level.exitZone?.x ?? spawnX;
  const exitY = level.exitZone?.y ?? spawnY;

  let s = (Number.isFinite(seed) ? seed : _hashSeed(`en:${level.id || 'site'}:${diff}`)) >>> 0;
  const rng = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Scale enemy density gently from Site 1 -> Endgame, and across Guided / Standard / Hardcore
  const baseCount = Math.max(2, Math.min(7, Math.round(1.8 + rec.tier * 0.95 + segs.length * 0.14)));
  const desiredCount =
    diff === 'hardcore'
      ? Math.max(3, Math.min(10, Math.round(baseCount * 1.42)))
      : diff === 'guided'
        ? Math.max(1, Math.min(4, Math.round(baseCount * 0.58)))
        : baseCount;

  // Build progression-matched enemy pool (always includes stealth-avoidable sentinels!)
  const pool = ['venom-jelly', 'cave-moray'];
  if (cleanIdx >= 1 || diff === 'hardcore' || level.isWreck) pool.push('reef-stalker');
  if (cleanIdx >= 6 || maxDepth >= 65) pool.push('abyssal-barracuda');
  if (cleanIdx >= 15 || maxDepth >= 115) pool.push('hadal-angler');

  const spawnClearM = cleanIdx === 0 && diff !== 'hardcore' ? 36.5 : 15.0;
  const lairSpec = getSecretLairForLevel(level.id);
  const veilPt = lairSpec?.veil || null;
  const candidates = [];
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (!seg || seg.secretLair) continue;
    const ax = seg.x1 ?? seg.ax ?? 0;
    const ay = seg.y1 ?? seg.ay ?? 10;
    const bx = seg.x2 ?? seg.bx ?? ax;
    const by = seg.y2 ?? seg.by ?? ay;
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    if (my < 7.0) continue;
    if (Math.hypot(mx - spawnX, my - spawnY) < spawnClearM) continue;
    if (Math.hypot(mx - exitX, my - exitY) < 12.0) continue;
    if (veilPt && Math.hypot(mx - veilPt.x, my - veilPt.y) < 14.5) continue;
    if (Array.isArray(level.caveCurrents) && level.caveCurrents.some((c) => Math.hypot(mx - c.x, my - c.y) < (c.radius || 5) + 4.5)) continue;
    if (Array.isArray(level.snagZones) && level.snagZones.some((z) => Math.hypot(mx - z.x, my - z.y) < (z.radius || 4) + 5.0)) continue;
    if (evaluateCaveSDF(level, mx, my) < -0.95) {
      candidates.push({ x: mx, y: my, segIdx: i, sort: rng() });
    }
  }
  candidates.sort((a, b) => a.sort - b.sort);

  // Loot-progression HP & damage scaling tuned cleanly to Tier I -> Tier V gear power!
  const diffHpMult = diff === 'hardcore' ? 1.32 : diff === 'guided' ? 0.68 : 1.0;
  const diffDmgMult = diff === 'hardcore' ? 1.24 : diff === 'guided' ? 0.65 : 1.0;
  const tierHpScale = (0.84 + (rec.tier - 1) * 0.26 + Math.min(0.45, cleanIdx * 0.012)) * diffHpMult;
  const tierDmgScale = (0.86 + (rec.tier - 1) * 0.16) * diffDmgMult;
  const minSpacing = diff === 'hardcore' ? 11.5 : 13.5;

  const enemies = [];
  for (const c of candidates) {
    if (enemies.length >= desiredCount) break;
    if (enemies.some((e) => Math.hypot(e.x - c.x, e.y - c.y) < minSpacing)) continue;
    const kind = pool[enemies.length % pool.length];
    const spec = HARDCORE_ENEMY_TYPES[kind];
    const maxHp = Math.max(18, Math.round(spec.maxHp * tierHpScale));
    const scaledDamage = Math.max(6, Math.round(spec.damage * tierDmgScale));
    enemies.push({
      id: `hc_en_${enemies.length + 1}`,
      kind,
      name: spec.name,
      icon: spec.icon,
      tier: rec.tier,
      stealthAvoidable: Boolean(spec.stealthAvoidable),
      x: Math.round(c.x * 100) / 100,
      y: Math.round(c.y * 100) / 100,
      homeX: c.x,
      homeY: c.y,
      vx: 0,
      vy: 0,
      angle: rng() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      damage: scaledDamage,
      radius: spec.radius,
      alive: true,
      alerted: false,
      state: 'patrol', // 'patrol' | 'telegraph' | 'lunge' | 'recover'
      stateTimer: 0.6 + rng() * 1.2,
      hitFlashSec: 0,
      phase: rng() * Math.PI * 2,
      lastDetectR: spec.detectRange,
      suspicion: 0,
      stealthPassedClose: false,
      stealthEvaded: false,
      stealthHinted: false,
    });
  }
  return enemies;
}

/**
 * Step all patrolling cave enemies: stealth detection, patrol/telegraph/lunge AI,
 * harpoon bolt collision (enemy-only + Duo Cross-Beam focus bonus), stealth bypass
 * rewards, and diver contact damage.
 */
export function stepHardcoreCaveEnemies(session, dt, callbacks = {}) {
  const list = session?.hardcoreEnemies;
  if (!Array.isArray(list) || list.length === 0 || dt <= 0) {
    return { nearbyHostile: false, aliveCount: 0, defeatedDelta: 0, stealthEvadedDelta: 0 };
  }
  const { level, diver, diveState } = session;
  const lair = session.secretLair;
  const spears = Array.isArray(lair?.spears) ? lair.spears : [];
  if (session._hcHitIframesSec > 0) session._hcHitIframesSec = Math.max(0, session._hcHitIframesSec - dt);

  let nearbyHostile = false;
  let aliveCount = 0;
  let defeatedDelta = 0;
  let stealthEvadedDelta = 0;
  let highestSuspicion = 0;
  let anyAlerted = false;
  let nearbyThreat = false;
  const threatSenseR = session.rankProfile?.perks?.threatSenseRangeM || 12;
  const buildPerks = session.playstyleBuild?.perks || {};
  const rankSpearMult = (session.rankProfile?.perks?.spearDamageMult || 1.0) * (buildPerks.spearBonusMult || 1.0);
  const boltRadiusBonus = buildPerks.boltHitRadiusBonus || 0;
  const enemyAirDropMult = buildPerks.enemyAirDropMult || 1.0;
  const stealthRadiusMult = buildPerks.stealthRadiusMult || 1.0;
  const suspDecayMult = buildPerks.suspicionDecayMult || 1.0;
  const stealthEvadePts = buildPerks.stealthEvadePts || 75;
  const diverTorchOff = diver?.torchOn === false;
  const diverSpeed = Math.hypot(diver?.vx || 0, diver?.vy || 0);
  const diverCalmTrim = diverSpeed < 1.35 && !diver?.dpvThrusting;

  for (let i = 0; i < list.length; i++) {
    const en = list[i];
    if (!en || !en.alive) continue;
    aliveCount++;
    const spec = HARDCORE_ENEMY_TYPES[en.kind] || HARDCORE_ENEMY_TYPES['cave-moray'];
    en.phase += dt * (en.kind === 'venom-jelly' ? 2.4 : 4.2);
    if (en.hitFlashSec > 0) en.hitFlashSec = Math.max(0, en.hitFlashSec - dt);

    // 1. Check Harpoon bolt collisions against this enemy
    const isFocusTarget = session.duoSynergy?.focusTargetId === en.id;
    for (let sIdx = spears.length - 1; sIdx >= 0; sIdx--) {
      const sp = spears[sIdx];
      if (!sp) continue;
      const dist = Math.hypot(sp.x - en.x, sp.y - en.y);
      if (dist <= en.radius + 0.55 + boltRadiusBonus) {
        const focusMult = isFocusTarget ? 1.2 : 1.0;
        const intelMult = session.intelBuffActive ? (session.intelHarpoonMult || 1.2) : 1.0;
        if (isFocusTarget && session.runStats) session.runStats.focusHits = (session.runStats.focusHits || 0) + 1;
        const dmg = Math.max(12, Math.round((sp.damage || 22) * rankSpearMult * focusMult * intelMult));
        en.hp = Math.max(0, en.hp - dmg);
        en.hitFlashSec = 0.22;
        en.alerted = true;
        en.vx += Math.cos(sp.angle || 0) * 2.2;
        en.vy += Math.sin(sp.angle || 0) * 2.2;
        if (Array.isArray(lair?.hitSparks)) {
          const hitTag = isFocusTarget ? `⚡-${dmg}` : intelMult > 1 ? `📡-${dmg}` : `-${dmg}`;
          lair.hitSparks.push({
            x: en.x,
            y: en.y,
            color: isFocusTarget ? '#fbbf24' : sp.piercing ? '#fde047' : intelMult > 1 ? '#67e8f9' : '#38bdf8',
            size: sp.piercing || isFocusTarget ? 0.24 : 0.16,
            life: 0.55,
            maxLife: 0.55,
            text: hitTag,
            crit: Boolean(sp.piercing || isFocusTarget),
          });
        }
        if (!sp.piercing) spears.splice(sIdx, 1);

        if (en.hp <= 0) {
          en.alive = false;
          aliveCount--;
          defeatedDelta++;
          session.hardcoreKills = (session.hardcoreKills || 0) + 1;
          session.hardcoreKillScore = (session.hardcoreKillScore || 0) + spec.score;
          // Refill active air tank cleanly & mirror unified Air
          const actId = diveState?.activeGasId;
          const tank = actId ? diveState?.tanks?.[actId] : null;
          const mix = actId ? diveState?.mixes?.[actId] : null;
          const fullnessScale = tank && tank.bar >= 150 ? 0.5 : 1.0;
          const airDropBar = Math.max(4, Math.round(spec.airDropBar * enemyAirDropMult * fullnessScale));
          if (tank && mix) {
            tank.bar = Math.min(mix.startBar || 200, tank.bar + airDropBar);
            tank.litersRemaining = tank.bar * (mix.tankVolumeL || 18);
            mirrorUnifiedAirTanks(session, actId);
          }
          if (Array.isArray(session.collectBursts)) {
            session.collectBursts.push({
              x: en.x,
              y: en.y,
              points: spec.score,
              kind: 'enemy-defeat',
              age: 0,
              duration: 1.4,
            });
          }
          callbacks.onToast?.(`${spec.icon} ${spec.name} defeated! +${spec.score} pts · +${airDropBar}b Air`, 2.4);
          break;
        }
      }
    }
    if (!en.alive) continue;
    // Tungsten Power-Relay flash stun: predator recoils harmlessly until stun expires (v341)
    if ((en.stunTimer || 0) > 0) {
      en.stunTimer = Math.max(0, en.stunTimer - dt);
      en.alerted = false;
      en.suspicion = 0;
      en.vx = (en.vx || 0) * Math.exp(-3.4 * dt);
      en.vy = (en.vy || 0) * Math.exp(-3.4 * dt);
      en.x += en.vx * dt;
      en.y += en.vy * dt;
      continue;
    }

    // 2. Stealth 2.0: 2-Stage Awareness (? Suspicious -> ! Alerted) & Patrol / Telegraph / Lunge AI
    const dx = diver.x - en.x;
    const dy = diver.y - en.y;
    const distToDiver = Math.hypot(dx, dy);
    const aggroR =
      computeEnemyDetectionRadius(
        en,
        diver,
        session.rigPerf,
        session.difficulty || 'standard',
        session.localSiltDensity || 0
      ) * stealthRadiusMult;
    en.lastDetectR = aggroR;
    if (!Number.isFinite(en.suspicion)) en.suspicion = en.alerted ? 1 : 0;

    const submergedAlive = diver.y > 1.8 && diveState?.alive !== false;
    if (submergedAlive && distToDiver <= Math.max(threatSenseR, aggroR + 4.5)) {
      nearbyThreat = true;
      if (en.alerted || distToDiver <= aggroR + 2.2) nearbyHostile = true;
    }

    const wasAlerted = Boolean(en.alerted);
    const prevSusp = Number(en.suspicion) || 0;
    const inShadowGlide = diverTorchOff && diverCalmTrim;
    const contactAggroR =
      inShadowGlide && en.stealthAvoidable
        ? Math.max(1.15, en.radius + 0.35)
        : Math.max(2.6, en.radius + 1.55);
    if (submergedAlive && distToDiver <= contactAggroR) {
      en.suspicion = 1;
      en.alerted = true;
      nearbyHostile = true;
    } else if (submergedAlive && distToDiver <= aggroR) {
      const fillRate = inShadowGlide ? (en.stealthAvoidable ? 0.22 : 0.55) : 1.55;
      en.suspicion = Math.min(1, en.suspicion + dt * fillRate);
      if (en.suspicion >= 1) {
        en.alerted = true;
      }
      nearbyHostile = true;
    } else if (submergedAlive && !diverTorchOff && distToDiver <= aggroR * 1.28) {
      // Outer torch-beam curiosity envelope: builds ? suspicion gently up to 0.78 as a clear warning!
      en.suspicion = Math.min(0.78, en.suspicion + dt * 0.48);
    } else {
      const coolRate = (inShadowGlide ? 1.05 : 0.48) * suspDecayMult;
      en.suspicion = Math.max(0, en.suspicion - dt * coolRate);
      const dropLeash = inShadowGlide ? 1.22 : 1.45;
      if (distToDiver > aggroR * dropLeash && en.suspicion <= 0.15) {
        en.alerted = false;
        en.state = 'patrol';
      }
    }
    if (!wasAlerted && en.alerted) {
      if (session.runStats) session.runStats.stealthAlerts = (session.runStats.stealthAlerts || 0) + 1;
      callbacks.onStealthAlert?.(en);
    } else if (!en.alerted && en.suspicion > prevSusp && ((prevSusp < 0.35 && en.suspicion >= 0.35) || (prevSusp < 0.7 && en.suspicion >= 0.7))) {
      callbacks.onStealthSuspicion?.(en.suspicion, en);
    }
    if (en.alerted) anyAlerted = true;
    if (en.suspicion > highestSuspicion) highestSuspicion = en.suspicion;

    // Stealth Evade tracking: pass calmly near a stealth-avoidable enemy without alerting it -> +75 pts!
    if (!en.alerted && !en.stealthEvaded && diver.y > 2.0 && diveState?.alive !== false) {
      if (distToDiver <= Math.max(aggroR + 3.2, 8.2)) {
        en.stealthPassedClose = true;
      } else if (en.stealthPassedClose && distToDiver >= Math.max(aggroR + 5.0, 10.5)) {
        en.stealthEvaded = true;
        stealthEvadedDelta++;
        session.stealthEvades = (session.stealthEvades || 0) + 1;
        session.hardcoreKillScore = (session.hardcoreKillScore || 0) + stealthEvadePts;
        callbacks.onStealthEvade?.(en);
        const evadeLabel = stealthEvadePts >= 100 ? `+${stealthEvadePts} Ghost Evade` : `+${stealthEvadePts} Stealth`;
        callbacks.onToast?.(`🥷 Slipped past ${spec.name} undetected! (${evadeLabel})`, 2.2);
      }
    }

    en.stateTimer -= dt;
    if (!en.alerted || en.state === 'patrol') {
      const patrolX = en.homeX + Math.cos(en.phase * 0.45) * 3.2;
      const patrolY = en.homeY + Math.sin(en.phase * 0.65) * 1.7;
      const px = patrolX - en.x;
      const py = patrolY - en.y;
      const pd = Math.max(0.01, Math.hypot(px, py));
      en.vx += ((px / pd) * spec.speed * 0.52 - en.vx) * Math.min(1, dt * 3.0);
      en.vy += ((py / pd) * spec.speed * 0.52 - en.vy) * Math.min(1, dt * 3.0);
      if (en.alerted) {
        en.state = distToDiver < 6.5 ? 'telegraph' : 'chase';
        en.stateTimer = 0.55;
      }
    } else if (en.state === 'chase') {
      const ux = dx / Math.max(0.01, distToDiver);
      const uy = dy / Math.max(0.01, distToDiver);
      en.vx += (ux * spec.speed - en.vx) * Math.min(1, dt * 3.8);
      en.vy += (uy * spec.speed - en.vy) * Math.min(1, dt * 3.8);
      if (distToDiver < 5.6 && en.stateTimer <= 0) {
        en.state = 'telegraph';
        en.stateTimer = 0.52;
      }
    } else if (en.state === 'telegraph') {
      en.vx *= Math.max(0, 1 - dt * 5.5);
      en.vy *= Math.max(0, 1 - dt * 5.5);
      en.angle = Math.atan2(dy, dx);
      if (en.stateTimer <= 0) {
        const ux = dx / Math.max(0.01, distToDiver);
        const uy = dy / Math.max(0.01, distToDiver);
        en.vx = ux * spec.lungeSpeed;
        en.vy = uy * spec.lungeSpeed;
        en.state = 'lunge';
        en.stateTimer = 0.55;
      }
    } else if (en.state === 'lunge') {
      en.vx *= Math.max(0, 1 - dt * 1.4);
      en.vy *= Math.max(0, 1 - dt * 1.4);
      if (en.stateTimer <= 0) {
        en.state = 'recover';
        en.stateTimer = 0.9;
      }
    } else {
      en.vx *= Math.max(0, 1 - dt * 3.5);
      en.vy *= Math.max(0, 1 - dt * 3.5);
      if (en.stateTimer <= 0) {
        en.state = 'chase';
        en.stateTimer = 0.6;
      }
    }

    const nextX = en.x + en.vx * dt;
    const nextY = Math.max(2.2, en.y + en.vy * dt);
    if (evaluateCaveSDF(level, nextX, nextY) < -0.55) {
      en.x = nextX;
      en.y = nextY;
    } else {
      en.vx *= -0.5;
      en.vy *= -0.5;
    }
    if (Math.hypot(en.vx, en.vy) > 0.25 && en.state !== 'telegraph') {
      en.angle = Math.atan2(en.vy, en.vx);
    }

    // 3. Contact hit against diver (respects Armor DR, Energy Shield & fair i-frames!)
    if (distToDiver <= en.radius + 0.68 && (session._hcHitIframesSec || 0) <= 0 && diveState?.alive !== false) {
      session._hcHitIframesSec = 1.15;
      const armorDR = Math.min(0.6, session.rigPerf?.armorDR || 0);
      const baseDmg = Number.isFinite(en.damage) ? en.damage : spec.damage;
      let dmg = Math.max(4, Math.round(baseDmg * (1 - armorDR)));
      if (diver.maxShield > 0 && (diver.shield || 0) > 0) {
        const absorbed = Math.min(diver.shield, dmg);
        diver.shield -= absorbed;
        diver.shieldRegenDelay = 3.5;
        diver.shieldHitFlash = 0.45;
        dmg -= absorbed;
      }
      if (dmg > 0 && diveState) {
        diveState.health = Math.max(0, (diveState.health ?? 100) - dmg);
        diveState.heartRateBpm = Math.min(185, (diveState.heartRateBpm || 85) + 18);
        if (diveState.health <= 0) {
          diveState.alive = false;
          diveState.causeOfDeath = `Ambush by ${spec.name}`;
          diveState.causeOfFailure = `AMBUSHED BY ${spec.name.toUpperCase()}`;
          diveState.failureDetail = `Overwhelmed by a patrolling ${spec.name} (${Math.round(diver.y || 0)}m). Cut your torch [L] for stealth or fight back with your Harpoon [F].`;
        }
      }
      const pushU = Math.max(0.01, distToDiver);
      diver.vx += (dx / pushU) * 3.8;
      diver.vy += (dy / pushU) * 3.2;
      if (session.cameraShake !== undefined) session.cameraShake = Math.max(session.cameraShake || 0, 0.32);
      en.state = 'recover';
      en.stateTimer = 1.15;
      callbacks.onToast?.(
        en.stealthAvoidable
          ? `${spec.icon} ${spec.name} strike! Cut Torch [L] for stealth or arm Harpoon [F]!`
          : `${spec.icon} ${spec.name} strike! Arm Harpoon [F] to fight back!`,
        2.3,
        { critical: true }
      );
    }
  }

  session.stealthStatus = {
    shadowGlide: Boolean(diverTorchOff && diverCalmTrim && nearbyThreat && !anyAlerted && (diver?.y || 0) > 2.0),
    highestSuspicion: Math.round(highestSuspicion * 100) / 100,
    anyAlerted,
    nearbyThreat,
  };
  return { nearbyHostile, aliveCount, defeatedDelta, stealthEvadedDelta, stealthStatus: session.stealthStatus };
}

/**
 * Render patrolling cave enemies with stealth detection rings, glowing angler lures,
 * telegraph lunge warning aura, hit-flash, and compact health bar when damaged.
 */
export function drawHardcoreCaveEnemies(ctx, enemies, visX0, visX1, visY0, visY1, toScreenX, toScreenY, scale, timeSec) {
  if (!Array.isArray(enemies) || enemies.length === 0) return;
  ctx.save();
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (!en || !en.alive) continue;
    if (en.x + 4 < visX0 || en.x - 4 > visX1 || en.y + 4 < visY0 || en.y - 4 > visY1) continue;
    const spec = HARDCORE_ENEMY_TYPES[en.kind] || HARDCORE_ENEMY_TYPES['cave-moray'];
    const sx = toScreenX(en.x);
    const sy = toScreenY(en.y);
    const r = en.radius * scale;
    const isHit = (en.hitFlashSec || 0) > 0;
    const isTelegraph = en.state === 'telegraph';

    // Subtle diegetic stealth awareness ring for unalerted stealth-avoidable sentinels!
    if (!en.alerted && en.stealthAvoidable && Number.isFinite(en.lastDetectR)) {
      const dr = en.lastDetectR * scale;
      ctx.save();
      ctx.strokeStyle = en.lastDetectR < spec.detectRange * 0.72
        ? 'rgba(45, 212, 191, 0.22)' // Teal: you're slipping silently in stealth!
        : 'rgba(251, 191, 36, 0.16)'; // Soft amber: torch/speed makes you visible here
      ctx.lineWidth = Math.max(1.0, scale * 0.036);
      ctx.setLineDash?.([6, 8]);
      ctx.beginPath();
      ctx.arc(sx, sy, dr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash?.([]);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sx, sy);

    // Telegraph lunge ring
    if (isTelegraph) {
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 24);
      ctx.strokeStyle = `rgba(251, 113, 133, ${(0.55 + pulse * 0.4).toFixed(2)})`;
      ctx.lineWidth = Math.max(2, scale * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.28 + pulse * 0.16), 0, Math.PI * 2);
      ctx.stroke();
    }

    if (en.kind === 'venom-jelly') {
      const pulse = Math.sin(en.phase) * 0.12;
      ctx.strokeStyle = isHit ? '#ffffff' : spec.finColor;
      ctx.lineWidth = Math.max(1.5, r * 0.11);
      ctx.lineCap = 'round';
      for (let t = -2; t <= 2; t++) {
        const tx = t * r * 0.28;
        const sway = Math.sin(en.phase * 1.4 + t) * r * 0.34;
        ctx.beginPath();
        ctx.moveTo(tx, r * 0.15);
        ctx.quadraticCurveTo(tx + sway, r * 0.85, tx - sway * 0.6, r * 1.45);
        ctx.stroke();
      }
      ctx.fillStyle = isHit ? '#ffffff' : spec.bodyColor;
      ctx.strokeStyle = spec.finColor;
      ctx.lineWidth = Math.max(1.5, r * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.86 + pulse), Math.PI, 0, false);
      ctx.quadraticCurveTo(0, r * 0.35, -r * (0.86 + pulse), 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.eyeColor;
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.18, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 0.26, -r * 0.18, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const facingLeft = Math.cos(en.angle) < 0;
      ctx.rotate(en.angle);
      if (facingLeft) ctx.scale(1, -1);

      const wag = Math.sin(en.phase * 1.6) * r * 0.32;
      const isAngler = en.kind === 'hadal-angler';
      const isLancer = en.kind === 'abyssal-barracuda';
      const bodyLen = en.kind === 'cave-moray' ? r * 1.85 : isLancer ? r * 2.05 : isAngler ? r * 1.25 : r * 1.45;
      ctx.strokeStyle = isHit ? '#ffffff' : spec.bodyColor;
      ctx.lineWidth = Math.max(4, r * (isAngler ? 0.92 : isLancer ? 0.48 : en.kind === 'cave-moray' ? 0.62 : 0.72));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r * 0.55, 0);
      ctx.quadraticCurveTo(-bodyLen * 0.35, wag * 0.6, -bodyLen, -wag);
      ctx.stroke();

      // Bioluminescent dorsal crest / fin
      ctx.strokeStyle = isHit ? '#fde047' : spec.finColor;
      ctx.lineWidth = Math.max(2, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(r * 0.35, -r * 0.36);
      ctx.quadraticCurveTo(-bodyLen * 0.3, -r * 0.55 + wag * 0.4, -bodyLen * 0.85, -r * 0.12 - wag * 0.7);
      ctx.stroke();

      // Head & glowing predator eye + angler bioluminescent lure stalk!
      ctx.fillStyle = isHit ? '#ffffff' : spec.bodyColor;
      ctx.beginPath();
      ctx.ellipse(r * 0.52, 0, r * (isAngler ? 0.68 : isLancer ? 0.66 : 0.54), r * (isAngler ? 0.56 : 0.38), 0, 0, Math.PI * 2);
      ctx.fill();
      if (isAngler) {
        const lureBob = Math.sin(timeSec * 4.5 + en.phase) * r * 0.12;
        ctx.strokeStyle = spec.finColor;
        ctx.lineWidth = Math.max(1.4, r * 0.08);
        ctx.beginPath();
        ctx.moveTo(r * 0.45, -r * 0.42);
        ctx.quadraticCurveTo(r * 1.05, -r * 0.82, r * 1.32, -r * 0.18 + lureBob);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(r * 1.32, -r * 0.18 + lureBob, Math.max(2.6, r * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
      if (isTelegraph || en.state === 'lunge') {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.moveTo(r * 0.65, 0);
        ctx.lineTo(r * 1.15, -r * 0.22);
        ctx.lineTo(r * 1.15, r * 0.22);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = isTelegraph ? '#fb7185' : spec.eyeColor;
      ctx.beginPath();
      ctx.arc(r * 0.66, -r * 0.14, Math.max(2, r * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (en.hp < en.maxHp) {
      const bw = Math.max(28, r * 1.8);
      const bh = 4;
      const bx = sx - bw * 0.5;
      const by = sy - r * 1.25 - 6;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(bx, by, bw * Math.max(0, en.hp / Math.max(1, en.maxHp)), bh);
    }

    // Stealth 2.0: 2-stage floating awareness badge (? suspicious fill -> ! alerted)
    const susp = Number(en.suspicion) || 0;
    if (en.alerted || susp > 0.12) {
      const badgeY = sy - r * 1.35 - (en.hp < en.maxHp ? 18 : 10);
      const br = Math.max(9, Math.min(13, scale * 0.34));
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.beginPath();
      ctx.arc(sx, badgeY, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = en.alerted ? '#fb7185' : '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sx, badgeY, br, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (en.alerted ? 1 : Math.min(1, susp)));
      ctx.stroke();
      ctx.fillStyle = en.alerted ? '#fecdd3' : '#fde68a';
      ctx.font = `900 ${Math.round(br * 1.25)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(en.alerted ? '!' : '?', sx, badgeY + 0.5);
      ctx.restore();
    }
  }
  ctx.restore();
}
