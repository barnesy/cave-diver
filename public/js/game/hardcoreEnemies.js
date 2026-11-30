/**
 * Hardcore Mode Lesser Cave Enemies & Enemy-Only Harpoon Combat (v329).
 *
 * Populates Hardcore Mode dives with 3 biome-appropriate lesser cave enemies
 * (Abyssal Cave Moray, Phantom Cave Jelly, Reef Shadow Stalker) patrolling
 * corridors away from spawn/exit. Defeating them with your toggleable Harpoon
 * awards points and releases a breathable Air Bubble Orb.
 */

import { evaluateCaveSDF } from './collision.js';

export const HARDCORE_ENEMY_TYPES = Object.freeze({
  'cave-moray': Object.freeze({
    id: 'cave-moray',
    name: 'Abyssal Moray',
    icon: '🐍',
    maxHp: 44,
    radius: 0.95,
    detectRange: 13.5,
    speed: 3.1,
    lungeSpeed: 6.4,
    damage: 14,
    airDropBar: 18,
    score: 160,
    bodyColor: '#1e3a5f',
    finColor: '#22d3ee',
    eyeColor: '#fde047',
  }),
  'venom-jelly': Object.freeze({
    id: 'venom-jelly',
    name: 'Phantom Jelly',
    icon: '🪼',
    maxHp: 32,
    radius: 0.88,
    detectRange: 12.0,
    speed: 1.85,
    lungeSpeed: 3.4,
    damage: 11,
    airDropBar: 14,
    score: 135,
    bodyColor: '#6d28d9',
    finColor: '#e879f9',
    eyeColor: '#f5d0fe',
  }),
  'reef-stalker': Object.freeze({
    id: 'reef-stalker',
    name: 'Shadow Stalker',
    icon: '🦈',
    maxHp: 56,
    radius: 1.05,
    detectRange: 15.0,
    speed: 3.6,
    lungeSpeed: 7.2,
    damage: 17,
    airDropBar: 22,
    score: 190,
    bodyColor: '#334155',
    finColor: '#38bdf8',
    eyeColor: '#fb7185',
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
 * Spawn patrolling lesser enemies throughout Hardcore Mode dives.
 * Returns [] outside Hardcore mode so Guided/Standard dives stay serene.
 */
export function spawnHardcoreCaveEnemies(level, { difficulty = 'standard', seed = null } = {}) {
  if (!level || level.isProvingGrounds || difficulty !== 'hardcore') return [];
  const segs = Array.isArray(level.segments) ? level.segments : [];
  if (segs.length < 2) return [];

  const spawnX = level.spawn?.x ?? 10;
  const spawnY = level.spawn?.y ?? 2;
  const exitX = level.exitZone?.x ?? spawnX;
  const exitY = level.exitZone?.y ?? spawnY;

  let s = (Number.isFinite(seed) ? seed : _hashSeed(`hc:${level.id || 'site'}`)) >>> 0;
  const rng = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const maxDepth = Math.max(25, Number(level.maxDepthM) || 40);
  const desiredCount = Math.max(3, Math.min(7, Math.round(segs.length * 0.45 + (maxDepth >= 70 ? 2 : 0))));
  const pool = level.isWreck
    ? ['reef-stalker', 'cave-moray', 'venom-jelly']
    : maxDepth >= 65
      ? ['cave-moray', 'venom-jelly', 'reef-stalker']
      : ['venom-jelly', 'cave-moray', 'reef-stalker'];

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
    if (my < 6.5) continue;
    if (Math.hypot(mx - spawnX, my - spawnY) < 13.5) continue;
    if (Math.hypot(mx - exitX, my - exitY) < 11.5) continue;
    if (evaluateCaveSDF(level, mx, my) < -0.95) {
      candidates.push({ x: mx, y: my, segIdx: i, sort: rng() });
    }
  }
  candidates.sort((a, b) => a.sort - b.sort);

  const enemies = [];
  const depthScale = 1 + Math.min(0.65, Math.max(0, (maxDepth - 35) / 140));
  for (const c of candidates) {
    if (enemies.length >= desiredCount) break;
    if (enemies.some((e) => Math.hypot(e.x - c.x, e.y - c.y) < 13.0)) continue;
    const kind = pool[enemies.length % pool.length];
    const spec = HARDCORE_ENEMY_TYPES[kind];
    const maxHp = Math.round(spec.maxHp * depthScale);
    enemies.push({
      id: `hc_en_${enemies.length + 1}`,
      kind,
      name: spec.name,
      icon: spec.icon,
      x: Math.round(c.x * 100) / 100,
      y: Math.round(c.y * 100) / 100,
      homeX: c.x,
      homeY: c.y,
      vx: 0,
      vy: 0,
      angle: rng() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      radius: spec.radius,
      alive: true,
      alerted: false,
      state: 'patrol', // 'patrol' | 'telegraph' | 'lunge' | 'recover'
      stateTimer: 0.6 + rng() * 1.2,
      hitFlashSec: 0,
      phase: rng() * Math.PI * 2,
    });
  }
  return enemies;
}

/**
 * Step all Hardcore lesser cave enemies: patrol AI, lunge telegraph,
 * harpoon bolt collision (enemy-only!), and diver contact damage.
 */
export function stepHardcoreCaveEnemies(session, dt, callbacks = {}) {
  const list = session?.hardcoreEnemies;
  if (!Array.isArray(list) || list.length === 0 || dt <= 0) {
    return { nearbyHostile: false, aliveCount: 0, defeatedDelta: 0 };
  }
  const { level, diver, diveState } = session;
  const lair = session.secretLair;
  const spears = Array.isArray(lair?.spears) ? lair.spears : [];
  if (session._hcHitIframesSec > 0) session._hcHitIframesSec = Math.max(0, session._hcHitIframesSec - dt);

  let nearbyHostile = false;
  let aliveCount = 0;
  let defeatedDelta = 0;

  for (let i = 0; i < list.length; i++) {
    const en = list[i];
    if (!en || !en.alive) continue;
    aliveCount++;
    const spec = HARDCORE_ENEMY_TYPES[en.kind] || HARDCORE_ENEMY_TYPES['cave-moray'];
    en.phase += dt * (en.kind === 'venom-jelly' ? 2.4 : 4.2);
    if (en.hitFlashSec > 0) en.hitFlashSec = Math.max(0, en.hitFlashSec - dt);

    // 1. Check Harpoon bolt collisions against this enemy
    for (let sIdx = spears.length - 1; sIdx >= 0; sIdx--) {
      const sp = spears[sIdx];
      if (!sp) continue;
      const dist = Math.hypot(sp.x - en.x, sp.y - en.y);
      if (dist <= en.radius + 0.55) {
        const dmg = Math.max(12, Math.round(sp.damage || 22));
        en.hp = Math.max(0, en.hp - dmg);
        en.hitFlashSec = 0.22;
        en.alerted = true;
        en.vx += Math.cos(sp.angle || 0) * 2.2;
        en.vy += Math.sin(sp.angle || 0) * 2.2;
        if (Array.isArray(lair?.hitSparks)) {
          lair.hitSparks.push({
            x: en.x,
            y: en.y,
            color: sp.piercing ? '#fde047' : '#38bdf8',
            size: sp.piercing ? 0.24 : 0.16,
            life: 0.55,
            maxLife: 0.55,
            text: `-${dmg}`,
            crit: Boolean(sp.piercing),
          });
        }
        if (!sp.piercing) spears.splice(sIdx, 1);

        if (en.hp <= 0) {
          en.alive = false;
          aliveCount--;
          defeatedDelta++;
          session.hardcoreKills = (session.hardcoreKills || 0) + 1;
          session.hardcoreKillScore = (session.hardcoreKillScore || 0) + spec.score;
          // Refill active air tank cleanly as combat reward
          const actId = diveState?.activeGasId;
          const tank = actId ? diveState?.tanks?.[actId] : null;
          const mix = actId ? diveState?.mixes?.[actId] : null;
          if (tank && mix) {
            tank.bar = Math.min(mix.startBar || 200, tank.bar + spec.airDropBar);
            tank.litersRemaining = tank.bar * (mix.tankVolumeL || 18);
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
          callbacks.onToast?.(`${spec.icon} ${spec.name} defeated! +${spec.score} pts · +${spec.airDropBar}b Air`, 2.4);
          break;
        }
      }
    }
    if (!en.alive) continue;

    // 2. Patrol / Telegraph / Lunge AI relative to diver
    const dx = diver.x - en.x;
    const dy = diver.y - en.y;
    const distToDiver = Math.hypot(dx, dy);
    const stealthMult = 1 - Math.min(0.35, session.rigPerf?.stealth || 0);
    const aggroR = spec.detectRange * stealthMult;

    if (distToDiver <= aggroR && diver.y > 1.8 && diveState?.alive !== false) {
      en.alerted = true;
      nearbyHostile = true;
    } else if (distToDiver > aggroR * 1.45) {
      en.alerted = false;
      en.state = 'patrol';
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
      let dmg = Math.max(4, Math.round(spec.damage * (1 - armorDR)));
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
          diveState.causeOfDeath = `Ambush by ${spec.name} (Hardcore Mode)`;
        }
      }
      const pushU = Math.max(0.01, distToDiver);
      diver.vx += (dx / pushU) * 3.8;
      diver.vy += (dy / pushU) * 3.2;
      if (session.cameraShake !== undefined) session.cameraShake = Math.max(session.cameraShake || 0, 0.32);
      en.state = 'recover';
      en.stateTimer = 1.15;
      callbacks.onToast?.(`${spec.icon} ${spec.name} strike! Arm Harpoon [F] to fight back!`, 2.2, { critical: true });
    }
  }

  return { nearbyHostile, aliveCount, defeatedDelta };
}

/**
 * Render patrolling Hardcore lesser enemies with glowing eyes, animated limbs/tentacles,
 * telegraph lunge warning aura, hit-flash, and compact health bar when damaged.
 */
export function drawHardcoreCaveEnemies(ctx, enemies, visX0, visX1, visY0, visY1, toScreenX, toScreenY, scale, timeSec) {
  if (!Array.isArray(enemies) || enemies.length === 0) return;
  ctx.save();
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (!en || !en.alive) continue;
    if (en.x + 3 < visX0 || en.x - 3 > visX1 || en.y + 3 < visY0 || en.y - 3 > visY1) continue;
    const spec = HARDCORE_ENEMY_TYPES[en.kind] || HARDCORE_ENEMY_TYPES['cave-moray'];
    const sx = toScreenX(en.x);
    const sy = toScreenY(en.y);
    const r = en.radius * scale;
    const isHit = (en.hitFlashSec || 0) > 0;
    const isTelegraph = en.state === 'telegraph';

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
      // Translucent pulsing bell + trailing bioluminescent tentacles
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
      // Oriented sinuous Cave Moray or sleek Reef Stalker
      const facingLeft = Math.cos(en.angle) < 0;
      ctx.rotate(en.angle);
      if (facingLeft) ctx.scale(1, -1);

      const wag = Math.sin(en.phase * 1.6) * r * 0.32;
      const bodyLen = en.kind === 'cave-moray' ? r * 1.85 : r * 1.45;
      // Tail & body
      ctx.strokeStyle = isHit ? '#ffffff' : spec.bodyColor;
      ctx.lineWidth = Math.max(4, r * (en.kind === 'cave-moray' ? 0.62 : 0.72));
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

      // Head & glowing predator eye + flared jaw on telegraph
      ctx.fillStyle = isHit ? '#ffffff' : spec.bodyColor;
      ctx.beginPath();
      ctx.ellipse(r * 0.52, 0, r * 0.54, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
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

    // Compact health bar above damaged enemies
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
  }
  ctx.restore();
}
