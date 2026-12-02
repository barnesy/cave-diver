/**
 * Purposeful Field Interactives & Crafted World Pickups (v341).
 *
 * Replaces pointless score-only collectables with genuinely impactful tactical dive rewards
 * and high-craft diegetic visuals:
 *   1. Emergency Supply Beacon: +30b reserve Air (overpressures up to 215b), +35% DPV battery,
 *      +25% Hydro-Shield, and a live 30m acoustic scan revealing nearby chests & cave predators.
 *   2. Abyssal Intel Core (Lost Hydro-Probe / Voyage Black Box): activates Target-Lock Intel
 *      for the rest of the dive (+20% Harpoon damage, +25% Sonar range, reveals all unopened
 *      site chests/caches & sealed Secret Boss Veil on Sonar), plus +20 HP / +30% Shield recovery.
 *   3. Emergency Hull Power Relays: tungsten floodlight flash stuns & repels hostile cave
 *      predators within 18m for 5.5s while recharging +40% DPV battery & +25% Hydro-Shield.
 *
 * Pure ES module with zero DOM dependencies.
 */

export const INTEL_HARPOON_DAMAGE_MULT = 1.20;
export const INTEL_SONAR_RANGE_MULT = 1.25;
export const SUPPLY_BEACON_AIR_BAR = 30;
export const SUPPLY_BEACON_MAX_BAR = 215;
export const SUPPLY_BEACON_DPV_PCT = 35;
export const POWER_RELAY_STUN_SEC = 5.5;
export const POWER_RELAY_STUN_RADIUS_M = 18.0;

import { placeNonOverlappingLabel } from './renderers/hudPolishOverlay.js';

/**
 * Grant real tactical rewards when claiming an Emergency Supply / Survey Beacon.
 */
export function applySurveyBeaconRewards(
  session,
  bc,
  { receiveGasFn = null, mirrorUnifiedAirFn = null, triggerSonarFn = null, callbacks = {} } = {}
) {
  if (!session || !bc) {
    return { addedBar: 0, dpvAddedPct: 0, shieldAdded: 0, revealedChests: 0, stunned: 0 };
  }
  const ds = session.diveState;
  const diver = session.diver;

  // 1. Always-useful +30 bar emergency pony boost (caps up to 215b so it's never wasted!)
  let addedBar = 0;
  const activeGas = ds?.activeGasId;
  const tank = activeGas ? ds?.tanks?.[activeGas] : null;
  if (tank) {
    const before = Number(tank.bar) || 0;
    const target = Math.min(SUPPLY_BEACON_MAX_BAR, before + SUPPLY_BEACON_AIR_BAR);
    if (target > before + 0.1) {
      if (typeof receiveGasFn === 'function' && target <= (tank.maxBar || 200)) {
        addedBar = receiveGasFn(ds, activeGas, SUPPLY_BEACON_AIR_BAR);
      } else {
        addedBar = target - before;
        tank.bar = target;
        const vol = tank.volumeL || ds?.mixes?.[activeGas]?.tankVolumeL || 18;
        tank.litersRemaining = tank.bar * vol;
      }
      if (typeof mirrorUnifiedAirFn === 'function') {
        mirrorUnifiedAirFn(session, activeGas);
      }
    }
  }

  // 2. Recharge DPV battery (+35%) & Hydro-Shield (+25%)
  let dpvAddedPct = 0;
  if (session.dpv && Number.isFinite(session.dpv.batteryPct)) {
    const prev = session.dpv.batteryPct;
    session.dpv.batteryPct = Math.min(100, prev + SUPPLY_BEACON_DPV_PCT);
    dpvAddedPct = Math.round(session.dpv.batteryPct - prev);
  }
  let shieldAdded = 0;
  if (diver && (diver.maxShield || 0) > 0) {
    const prevS = Number(diver.shield) || 0;
    diver.shield = Math.min(diver.maxShield, prevS + diver.maxShield * 0.25);
    shieldAdded = Math.round(diver.shield - prevS);
  }

  // 3. Reveal nearby unopened chests/caches within 34m on Sonar & fire live acoustic ping
  let revealedChests = 0;
  const markNear = (list) => {
    if (!Array.isArray(list)) return;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || item.opened) continue;
      if (Math.hypot(item.x - bc.x, item.y - bc.y) <= 34) {
        item.beaconRevealed = true;
        revealedChests++;
      }
    }
  };
  markNear(session.treasureChests);
  markNear(session.worldGearCaches);

  // Trigger a free live sonar wave immediately so the player sees the 30m scan expand!
  if (typeof triggerSonarFn === 'function') {
    const prevCd = session.sonar?.cooldownSec || 0;
    if (session.sonar) session.sonar.cooldownSec = 0;
    triggerSonarFn(session, { ...callbacks, passive: true, rangeBoostM: 10 });
    if (session.sonar && prevCd > 0) session.sonar.cooldownSec = prevCd;
  }

  return {
    addedBar: Math.round(addedBar),
    dpvAddedPct,
    shieldAdded,
    revealedChests,
  };
}

/**
 * Grant persistent Abyssal Intel Core rewards when recovering a Lost Hydro-Probe or Voyage Black Box.
 */
export function applyBlackBoxIntelRewards(session, bb, { revealVeilFn = null, callbacks = {} } = {}) {
  if (!session || !bb) {
    return { intelUnlocked: false, revealedChests: 0, veilMarked: false, healthAdded: 0, shieldAdded: 0 };
  }
  session.intelBuffActive = true;
  session.intelHarpoonMult = INTEL_HARPOON_DAMAGE_MULT;
  session.intelSonarMult = INTEL_SONAR_RANGE_MULT;

  // Reveal all unopened site chests & gear caches for high-value loot hunting
  let revealedChests = 0;
  for (const list of [session.treasureChests, session.worldGearCaches]) {
    if (!Array.isArray(list)) continue;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || item.opened) continue;
      item.beaconRevealed = true;
      revealedChests++;
    }
  }

  // Also reveal the site's sealed Secret Boss Veil if present!
  let veilMarked = false;
  if (session.secretLair?.spec?.veil && !session.secretLair.veilBreached) {
    if (typeof revealVeilFn === 'function') {
      const v = session.secretLair.spec.veil;
      veilMarked = Boolean(revealVeilFn(session, v.x, v.y, 999, callbacks));
    } else {
      session.secretLair.veilRevealed = true;
      session.secretLair.veilRevealPulse = 1.0;
      veilMarked = true;
    }
  }

  // Stabilize diver health, shield & panic via topside telemetry lock
  let healthAdded = 0;
  if (session.diveState && Number.isFinite(session.diveState.health)) {
    const prevH = session.diveState.health;
    session.diveState.health = Math.min(100, prevH + 20);
    healthAdded = Math.round(session.diveState.health - prevH);
  }
  if (session.diveState && Number.isFinite(session.diveState.panicLevel)) {
    session.diveState.panicLevel = Math.max(0, session.diveState.panicLevel - 0.25);
  }
  let shieldAdded = 0;
  if (session.diver && (session.diver.maxShield || 0) > 0) {
    const prevS = Number(session.diver.shield) || 0;
    session.diver.shield = Math.min(session.diver.maxShield, prevS + session.diver.maxShield * 0.30);
    shieldAdded = Math.round(session.diver.shield - prevS);
  }

  return {
    intelUnlocked: true,
    revealedChests,
    veilMarked,
    healthAdded,
    shieldAdded,
  };
}

/**
 * Trigger a blinding tungsten floodlight predator-deterrence surge + aux bus recharge
 * when flipping an Emergency Hull Power Relay.
 */
export function applyPowerRelaySurge(session, relay) {
  if (!session || !relay) return { stunnedEnemies: 0, dpvAddedPct: 0, shieldAdded: 0 };
  let stunnedEnemies = 0;
  const enemies = Array.isArray(session.hardcoreEnemies) ? session.hardcoreEnemies : [];
  for (let i = 0; i < enemies.length; i++) {
    const en = enemies[i];
    if (!en || !en.alive) continue;
    const dx = en.x - relay.x;
    const dy = en.y - relay.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= POWER_RELAY_STUN_RADIUS_M) {
      en.stunTimer = Math.max(en.stunTimer || 0, POWER_RELAY_STUN_SEC);
      en.alerted = false;
      en.suspicion = 0;
      en.state = 'patrol';
      en.hitFlashSec = 0.35;
      const ux = dist > 0.1 ? dx / dist : 1;
      const uy = dist > 0.1 ? dy / dist : 0;
      en.vx = (en.vx || 0) + ux * 3.8;
      en.vy = (en.vy || 0) + uy * 3.8;
      stunnedEnemies++;
    }
  }

  let dpvAddedPct = 0;
  if (session.dpv && Number.isFinite(session.dpv.batteryPct)) {
    const prev = session.dpv.batteryPct;
    session.dpv.batteryPct = Math.min(100, prev + 40);
    dpvAddedPct = Math.round(session.dpv.batteryPct - prev);
  }
  let shieldAdded = 0;
  if (session.diver && (session.diver.maxShield || 0) > 0) {
    const prevS = Number(session.diver.shield) || 0;
    session.diver.shield = Math.min(session.diver.maxShield, prevS + session.diver.maxShield * 0.25);
    shieldAdded = Math.round(session.diver.shield - prevS);
  }
  return { stunnedEnemies, dpvAddedPct, shieldAdded };
}

/**
 * Draw a sculpted, high-craft Emergency Supply & Sonar Beacon (tethered titanium/safety-orange
 * hydro-supply buoy + pressurized mini pony tank + soft amber-cyan acoustic ring).
 */
export function drawCraftedSupplyBeacon(ctx, bc, bx, by, scale, timeSec, diver = null, labelRects = null) {
  if (!ctx || !bc || bc.claimed) return;
  const r = Math.max(6.5, 0.32 * scale);
  const ringT = (timeSec * 0.65) % 1;
  const sway = Math.sin(timeSec * 1.9 + (bc.pingPhase || 0)) * 0.08;

  ctx.save();
  // Soft expanding acoustic transponder ring
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(56, 189, 248, ${((1 - ringT) * 0.45).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, 0.055 * scale);
  ctx.beginPath();
  ctx.arc(bx, by, (0.55 + ringT * 2.5) * scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalCompositeOperation = 'source-over';
  ctx.translate(bx, by);
  ctx.rotate(sway);

  // Subtle trailing tether line below buoy
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.lineWidth = Math.max(1.0, 0.04 * scale);
  ctx.beginPath();
  ctx.moveTo(0, r * 1.05);
  ctx.quadraticCurveTo(Math.sin(timeSec * 2.1) * r * 0.4, r * 2.0, 0, r * 2.7);
  ctx.stroke();

  // Stainless hydrophone antenna + strobe lens cap
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(1.4, 0.055 * scale);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.95);
  ctx.lineTo(0, -r * 2.15);
  ctx.stroke();

  // Attached pressurized side pony bottle (visual cue for +30b Air!)
  ctx.fillStyle = '#0ea5e9';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.1, 0.048 * scale);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(r * 0.56, -r * 0.68, r * 0.62, r * 1.48, r * 0.28);
  } else {
    ctx.rect(r * 0.56, -r * 0.68, r * 0.62, r * 1.48);
  }
  ctx.fill();
  ctx.stroke();
  // Brass pony valve crown
  ctx.fillStyle = '#facc15';
  ctx.fillRect(r * 0.72, -r * 0.88, r * 0.3, r * 0.24);

  // Main beveled titanium & safety-orange beacon housing
  const bodyGrad = typeof ctx.createLinearGradient === 'function'
    ? ctx.createLinearGradient(-r * 0.9, 0, r * 0.7, 0)
    : null;
  if (bodyGrad) {
    bodyGrad.addColorStop(0, '#c2410c');
    bodyGrad.addColorStop(0.35, '#f97316');
    bodyGrad.addColorStop(0.75, '#fb923c');
    bodyGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = bodyGrad;
  } else {
    ctx.fillStyle = '#f97316';
  }
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.3, 0.055 * scale);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(-r * 0.82, -r * 0.98, r * 1.42, r * 1.98, r * 0.34);
  } else {
    ctx.rect(-r * 0.82, -r * 0.98, r * 1.42, r * 1.98);
  }
  ctx.fill();
  ctx.stroke();

  // Dark titanium collar bands + cyan telemetry window
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-r * 0.82, -r * 0.45, r * 1.42, r * 0.3);
  ctx.fillRect(-r * 0.82, r * 0.35, r * 1.42, r * 0.26);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-r * 0.46, -r * 0.38, r * 0.7, r * 0.16);

  // Strobe dome glow at antenna tip
  const blink = 0.55 + 0.45 * Math.sin(timeSec * 6.0);
  if (typeof ctx.createRadialGradient === 'function') {
    const sg = ctx.createRadialGradient(0, -r * 2.18, 0.5, 0, -r * 2.18, r * 1.25);
    sg.addColorStop(0, `rgba(186, 230, 253, ${(0.85 * blink).toFixed(3)})`);
    sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, -r * 2.18, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = blink > 0.72 ? '#e0f2fe' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, -r * 2.18, Math.max(2.4, r * 0.34), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Quiet glass proximity caption only within 8m (de-overlapped cleanly against checkpoints & other pills)
  const distM = diver ? Math.hypot(diver.x - bc.x, diver.y - bc.y) : 99;
  if (distM <= 8.0) {
    const label = '📡 SUPPLY BEACON · +AIR & SCAN';
    ctx.save();
    ctx.font = `700 ${Math.max(8.5, Math.round(scale * 0.31))}px ui-monospace, monospace`;
    const tw = (ctx.measureText?.(label)?.width || label.length * 6) + 12;
    const rawLy = by - r * 2.85;
    const placed = placeNonOverlappingLabel(labelRects, { cx: bx, cy: rawLy, w: tw, h: 16, pad: 5 });
    const ly = placed.y;
    if (placed.nudged) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, ly + 8);
      ctx.lineTo(bx, rawLy + 4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(8, 15, 30, 0.82)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(bx - tw * 0.5, ly - 8, tw, 16, 7);
    else ctx.rect(bx - tw * 0.5, ly - 8, tw, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, ly);
    ctx.restore();
  }
}

/**
 * Draw a crafted Abyssal Intel Core (beveled titanium Flight Recorder Black Box / Lost Hydro-Probe)
 * with protective bumpers, glowing cyan-amber telemetry strip, and clean proximity caption.
 */
export function drawCraftedIntelCore(ctx, blackBox, bx, by, scale, timeSec, diver = null, sonarActive = false, labelRects = null) {
  if (!ctx || !blackBox || blackBox.recovered) return;
  const distM = diver ? Math.hypot(diver.x - blackBox.x, diver.y - blackBox.y) : 99;
  const pulse = Math.max(0, Math.min(1, blackBox.pingPulse || 0));

  ctx.save();
  // Acoustic ping wave ring (visible from afar on ping or Sonar)
  if (pulse > 0.02 && (distM <= 28 || sonarActive)) {
    const expand = 1 - pulse;
    const ringR = (0.85 + expand * 7.2) * scale;
    ctx.strokeStyle = blackBox.isWreck
      ? `rgba(251, 146, 60, ${(pulse * 0.62).toFixed(3)})`
      : `rgba(56, 189, 248, ${(pulse * 0.62).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.3, 0.068 * scale);
    ctx.beginPath();
    ctx.arc(bx, by, ringR, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (distM <= 18 || sonarActive) {
    const boxW = Math.max(14, 0.72 * scale);
    const boxH = Math.max(9, 0.46 * scale);
    const tilt = Math.sin(timeSec * 1.4) * 0.06;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);

    // Subtle telemetry aura
    if (typeof ctx.createRadialGradient === 'function') {
      const aura = ctx.createRadialGradient(0, 0, boxH * 0.2, 0, 0, boxW * 1.15);
      aura.addColorStop(0, blackBox.isWreck ? 'rgba(251, 146, 60, 0.34)' : 'rgba(56, 189, 248, 0.34)');
      aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, boxW * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Armored titanium chassis
    const bodyGrad = typeof ctx.createLinearGradient === 'function'
      ? ctx.createLinearGradient(0, -boxH * 0.5, 0, boxH * 0.5)
      : null;
    if (bodyGrad) {
      bodyGrad.addColorStop(0, blackBox.isWreck ? '#fb923c' : '#38bdf8');
      bodyGrad.addColorStop(0.5, blackBox.isWreck ? '#ea580c' : '#0284c7');
      bodyGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bodyGrad;
    } else {
      ctx.fillStyle = blackBox.isWreck ? '#f97316' : '#0ea5e9';
    }
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1.1, 0.05 * scale);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-boxW * 0.5, -boxH * 0.5, boxW, boxH, Math.max(2.5, 0.1 * scale));
    } else {
      ctx.rect(-boxW * 0.5, -boxH * 0.5, boxW, boxH);
    }
    ctx.fill();
    ctx.stroke();

    // Heavy armored bumper end-caps
    ctx.fillStyle = '#0f172a';
    const capW = boxW * 0.17;
    ctx.fillRect(-boxW * 0.5, -boxH * 0.52, capW, boxH * 1.04);
    ctx.fillRect(boxW * 0.5 - capW, -boxH * 0.52, capW, boxH * 1.04);

    // Glowing telemetry LED bar (pulsing status strip)
    const ledOn = Math.sin(timeSec * 5.8) > -0.2;
    ctx.fillStyle = ledOn ? '#67e8f9' : '#0284c7';
    ctx.fillRect(-boxW * 0.22, -boxH * 0.16, boxW * 0.44, boxH * 0.24);

    // Top acoustic dome nodule
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -boxH * 0.54, Math.max(2.0, 0.09 * scale), Math.PI, 0);
    ctx.fill();

    ctx.restore();

    if (distM <= 9.0) {
      const label = `📟 ${blackBox.isWreck ? 'BLACK BOX' : 'HYDRO-PROBE'} · +20% HARPOON`;
      ctx.font = `700 ${Math.max(8.5, Math.round(scale * 0.31))}px ui-monospace, monospace`;
      const tw = (ctx.measureText?.(label)?.width || label.length * 6) + 12;
      const rawLy = by - boxH - Math.max(8, 0.28 * scale);
      const placed = placeNonOverlappingLabel(labelRects, { cx: bx, cy: rawLy, w: tw, h: 16, pad: 5 });
      const ly = placed.y;
      if (placed.nudged) {
        ctx.strokeStyle = blackBox.isWreck ? 'rgba(251, 146, 60, 0.38)' : 'rgba(56, 189, 248, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx, ly + 8);
        ctx.lineTo(bx, rawLy + 4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(8, 15, 30, 0.84)';
      ctx.strokeStyle = blackBox.isWreck ? 'rgba(251, 146, 60, 0.62)' : 'rgba(56, 189, 248, 0.62)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bx - tw * 0.5, ly - 8, tw, 16, 7);
      else ctx.rect(bx - tw * 0.5, ly - 8, tw, 16);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = blackBox.isWreck ? '#fed7aa' : '#e0f2fe';
      ctx.fillText(label, bx, ly);
    }
  }

  ctx.restore();
}
