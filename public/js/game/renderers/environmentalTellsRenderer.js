/**
 * Subtle Environmental Storytelling & Deep-Zone Thermocline Atmosphere (v339).
 *
 * Quiet, non-noisy diegetic world tells that reward attentive divers:
 *   1. Ancient explorer chalk chevrons & piton scratches etched onto limestone walls near
 *      hidden off-path alcoves, treasure chests, and sunken gear caches (revealed by torchlight).
 *   2. Eerie triple-claw gouges & faint pulsing bioluminescent spore seepage around sealed
 *      Secret Boss Veils (intensifying subtly within ~20m, fading once breached).
 *   3. Sparse weathered depth-tally chisel carvings along deep cavern walls (>= 20m).
 *   4. Crisp Thermocline refractive horizon & Deep-Zone optical clarity shift when crossing
 *      into the DEEP CAVERN ZONE — ultra-clear cold abyssal tint + serene deep plankton motes.
 *
 * Pure ES module with zero DOM dependencies so layout & thermocline math are unit-testable.
 */

import { evaluateCaveSDF } from '../collision.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function seededUnit(seed, salt = 0) {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function normalizeAngleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Find the closest point on a polyline (e.g., level.guideline) to (px, py).
 */
function closestPointOnPolyline(pts, px, py) {
  if (!Array.isArray(pts) || pts.length === 0) return null;
  if (pts.length === 1) {
    return { x: pts[0].x, y: pts[0].y, dist: Math.hypot(px - pts[0].x, py - pts[0].y) };
  }
  let best = null;
  let bestD2 = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const l2 = vx * vx + vy * vy;
    const t = l2 > 1e-6 ? clamp(((px - a.x) * vx + (py - a.y) * vy) / l2, 0, 1) : 0;
    const cx = a.x + vx * t;
    const cy = a.y + vy * t;
    const dx = px - cx;
    const dy = py - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = { x: cx, y: cy, dist: Math.sqrt(d2) };
    }
  }
  return best;
}

/**
 * Sample cave SDF gradient (points from open water toward solid rock).
 */
function sampleWallGradient(level, x, y) {
  const eps = 0.25;
  const gx = (evaluateCaveSDF(level, x + eps, y) - evaluateCaveSDF(level, x - eps, y)) / (2 * eps);
  const gy = (evaluateCaveSDF(level, x, y + eps) - evaluateCaveSDF(level, x, y - eps)) / (2 * eps);
  const len = Math.hypot(gx, gy);
  if (len < 1e-4) return { gx: 0, gy: -1, len: 0 };
  return { gx: gx / len, gy: gy / len, len };
}

/**
 * March from an open-water point toward the nearest solid cave rock wall edge so markings
 * sit authentically ON the stone lip (sdf ~= +0.26m into rock) rather than floating in water.
 */
function snapToCaveWall(level, startX, startY, preferredDirX = 0, preferredDirY = 0, maxSteps = 12, targetSdf = 0.18) {
  if (!level || !Array.isArray(level.segments) || level.segments.length === 0) return null;
  let x = startX;
  let y = startY;

  // Optional initial nudge along preferred direction to pick ceiling/side wall
  if (Math.hypot(preferredDirX, preferredDirY) > 0.1) {
    const len = Math.hypot(preferredDirX, preferredDirY);
    const nx = preferredDirX / len;
    const ny = preferredDirY / len;
    for (let k = 0; k < 5; k++) {
      const s = evaluateCaveSDF(level, x, y);
      if (s >= targetSdf - 0.15) break;
      x += nx * Math.min(0.9, Math.max(0.25, -s * 0.65));
      y += ny * Math.min(0.9, Math.max(0.25, -s * 0.65));
    }
  }

  for (let i = 0; i < maxSteps; i++) {
    const s = evaluateCaveSDF(level, x, y);
    const err = targetSdf - s;
    if (Math.abs(err) <= 0.18) {
      const grad = sampleWallGradient(level, x, y);
      if (grad.len < 1e-3) return null;
      return {
        x,
        y,
        // Normal pointing OUT of rock into open water
        normalX: -grad.gx,
        normalY: -grad.gy,
        wallTangentAngle: Math.atan2(grad.gx, -grad.gy),
      };
    }
    const grad = sampleWallGradient(level, x, y);
    if (grad.len < 1e-3) return null;
    const step = clamp(err * 0.72, -1.1, 1.1);
    x += grad.gx * step;
    y += grad.gy * step;
  }

  const finalSdf = evaluateCaveSDF(level, x, y);
  if (finalSdf >= -0.15 && finalSdf <= 0.85) {
    const grad = sampleWallGradient(level, x, y);
    if (grad.len >= 1e-3) {
      return {
        x,
        y,
        normalX: -grad.gx,
        normalY: -grad.gy,
        wallTangentAngle: Math.atan2(grad.gx, -grad.gy),
      };
    }
  }
  return null;
}

/**
 * Resolve the crisp DEEP CAVERN ZONE thermocline depth (m) for any level.
 * Aligns directly with the level's DEEP CAVERN ZONE depthMarker when present,
 * falling back to ascentConfig.switchDepthM or haloclineY.
 */
export function resolveDeepZoneThermoclineDepthM(level, ascentConfig = null) {
  if (!level) return NaN;
  const maxDepthM = Math.max(
    Number(level.bounds?.yMax) || 0,
    ...(Array.isArray(level.segments) ? level.segments.map((s) => Math.max(s.ay || 0, s.by || 0)) : [0])
  );
  if (maxDepthM < 16) return NaN;

  if (Array.isArray(level.depthMarkers)) {
    for (const dm of level.depthMarkers) {
      if (Number.isFinite(dm?.y) && dm.y >= 10 && dm.y <= maxDepthM - 4) {
        return dm.y;
      }
    }
  }
  if (Number.isFinite(ascentConfig?.switchDepthM) && ascentConfig.switchDepthM >= 10 && ascentConfig.switchDepthM <= maxDepthM - 4) {
    return ascentConfig.switchDepthM;
  }
  if (Number.isFinite(level.ascentSwitchDepthM) && level.ascentSwitchDepthM >= 10 && level.ascentSwitchDepthM <= maxDepthM - 4) {
    return level.ascentSwitchDepthM;
  }
  if (Number.isFinite(level.haloclineY) && level.haloclineY >= 10 && level.haloclineY <= maxDepthM - 4) {
    return level.haloclineY;
  }
  return clamp(Math.round(maxDepthM * 0.48), 16, 36);
}

/**
 * Compute crisp thermocline transition metrics for the current diver depth.
 * Transitions sharply across a 3.2m refractive boundary into ultra-clear cold deep water.
 *
 * @param {object} level
 * @param {number} diverY
 * @param {object|null} [ascentConfig]
 */
export function computeThermoclineState(level, diverY, ascentConfig = null) {
  const thermoclineDepthM = resolveDeepZoneThermoclineDepthM(level, ascentConfig);
  if (!Number.isFinite(thermoclineDepthM)) {
    return {
      enabled: false,
      thermoclineDepthM: NaN,
      clarityFactor: 0,
      bandProximity: 0,
      deepZoneEntered: false,
      waterTempC: 22,
      overlapsHalocline: false,
    };
  }
  const y = Number.isFinite(diverY) ? diverY : 0;
  const delta = y - thermoclineDepthM;
  // Crisp optical shift across +/-1.6m of the thermocline plane
  const clarityFactor = smoothstep(-1.6, 1.6, delta);
  // Sharp refractive shimmer peak right as the diver crosses the membrane
  const bandProximity = clamp(1 - Math.abs(delta) / 2.8, 0, 1);
  const deepZoneEntered = delta >= 0;

  const isColdBiome = /ice|glacier|arctic|fjord|polar|scoresby|ojamo|mine|basalt/i.test(
    `${level.id || ''} ${level.theme?.surfaceStyle || ''} ${level.name || ''}`
  );
  const shallowTemp = isColdBiome ? 9.5 : 23.5;
  const deepTemp = isColdBiome ? 3.5 : 17.5;
  const waterTempC = Math.round((shallowTemp + (deepTemp - shallowTemp) * clarityFactor) * 10) / 10;

  const overlapsHalocline =
    Number.isFinite(level.haloclineY) && Math.abs(level.haloclineY - thermoclineDepthM) < 2.6;

  return {
    enabled: true,
    thermoclineDepthM,
    clarityFactor,
    bandProximity,
    deepZoneEntered,
    waterTempC,
    overlapsHalocline,
  };
}

/**
 * Deterministically build quiet environmental storytelling tells for a level:
 *   - explorerMarks: weathered chalk chevrons near unopened off-path chests / gear caches / relics
 *   - veilScars: triple-claw wall gouges + central bioluminescent fissure near sealed Boss Veils
 *   - depthCarvings: sparse weathered depth-tally chisel notches on deep rock walls (>= 20m)
 */
export function buildEnvironmentalTellsForLevel(
  level,
  { treasureChests = null, worldGearCaches = null, secretLair = null } = {}
) {
  const explorerMarks = [];
  const veilScars = [];
  const depthCarvings = [];
  if (!level) return { explorerMarks, veilScars, depthCarvings };

  const baseSeed = hashString(level.id || level.name || 'cavern');
  const guideline = Array.isArray(level.guideline) ? level.guideline : [];
  const veil = secretLair?.spec?.veil || null;

  // 1. Ancient Explorer Chalk Markings near hidden off-path alcoves, chests & gear caches
  const alcoveTargets = [];
  const pushTarget = (item, priority, targetKind) => {
    if (!item || !Number.isFinite(item.x) || !Number.isFinite(item.y)) return;
    if (item.y < 5.5) return; // keep open surface basin pristine
    alcoveTargets.push({
      id: String(item.id || `${targetKind}-${Math.round(item.x)}-${Math.round(item.y)}`),
      x: item.x,
      y: item.y,
      priority,
      targetKind,
    });
  };

  if (Array.isArray(worldGearCaches)) {
    for (const gc of worldGearCaches) pushTarget(gc, 3, 'gear-cache');
  }
  if (Array.isArray(treasureChests)) {
    for (const tc of treasureChests) pushTarget(tc, tc.isMapVault ? 3.5 : 2.5, 'treasure-chest');
  }
  if (Array.isArray(level.collectibles)) {
    for (const col of level.collectibles) {
      if (col.y < 10) continue;
      const gPt = closestPointOnPolyline(guideline, col.x, col.y);
      // Only mark collectibles that sit noticeably off the main guideline (>= 2.8m)
      if (!gPt || gPt.dist >= 2.8) {
        pushTarget(col, 1.5, 'relic-alcove');
      }
    }
  }

  alcoveTargets.sort((a, b) => b.priority - a.priority || a.y - b.y);

  for (let i = 0; i < alcoveTargets.length && explorerMarks.length < 10; i++) {
    const tgt = alcoveTargets[i];
    // Avoid overlapping markings near the secret veil (veil has its own eerie claw tells!)
    if (veil && Math.hypot(tgt.x - veil.x, tgt.y - veil.y) < 9.5) continue;

    // Position the explorer tell 3.4–6.5m back toward the main guideline/approach path
    const gPt = closestPointOnPolyline(guideline, tgt.x, tgt.y);
    let probeX = tgt.x;
    let probeY = tgt.y;
    if (gPt && gPt.dist > 1.8) {
      const pull = clamp(gPt.dist * 0.52, 2.6, 6.2);
      const ux = (gPt.x - tgt.x) / gPt.dist;
      const uy = (gPt.y - tgt.y) / gPt.dist;
      probeX = tgt.x + ux * pull;
      probeY = tgt.y + uy * pull;
    } else {
      const ang = seededUnit(baseSeed, i * 17 + 3) * Math.PI * 2;
      probeX = tgt.x + Math.cos(ang) * 3.4;
      probeY = tgt.y + Math.sin(ang) * 3.4;
    }

    // Keep comfortable spacing between marks so the cave stays quiet & uncluttered
    let tooClose = false;
    for (let j = 0; j < explorerMarks.length; j++) {
      if (Math.hypot(probeX - explorerMarks[j].x, probeY - explorerMarks[j].y) < 7.5) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const wall = snapToCaveWall(level, probeX, probeY, 0, -1, 12, 0.16);
    if (!wall || wall.y < 4.5) continue;

    // Arrow points gently from the wall marking toward the alcove target
    const pointAngle = Math.atan2(tgt.y - wall.y, tgt.x - wall.x);
    explorerMarks.push({
      id: `tell-alcove-${tgt.id}`,
      targetId: tgt.id,
      targetKind: tgt.targetKind,
      x: wall.x,
      y: wall.y,
      normalX: wall.normalX,
      normalY: wall.normalY,
      pointAngle,
      targetX: tgt.x,
      targetY: tgt.y,
      depthM: wall.y,
      style: seededUnit(baseSeed, i * 29 + 7) > 0.42 ? 'chalk-chevron' : 'piton-arrow',
      seed: hashString(tgt.id),
    });
  }

  // 2. Bioluminescent Claw Marks & Ancient Seepage near Sealed Secret Boss Veil
  if (veil && Number.isFinite(veil.x) && Number.isFinite(veil.y)) {
    // Approach direction (pointing from veil back toward the main cave sump)
    const gPt = closestPointOnPolyline(guideline, veil.x, veil.y);
    const appDx = gPt ? gPt.x - veil.x : -1;
    const appDy = gPt ? gPt.y - veil.y : 0;
    const appLen = Math.hypot(appDx, appDy) || 1;
    const ux = appDx / appLen;
    const uy = appDy / appLen;
    const px = -uy;
    const py = ux;

    // Central veil fissure seepage right on the sealed rock face
    const seamX = Number.isFinite(veil.sealWallX) ? veil.sealWallX : veil.x + ux * 1.1;
    veilScars.push({
      id: `veil-seam-${veil.id || 'boss'}`,
      kind: 'veil-seam',
      x: seamX,
      y: veil.y,
      angle: Math.atan2(uy, ux) + Math.PI * 0.5,
      scaleMul: 1.15,
      seed: baseSeed ^ 0x51a7,
    });

    // 3 weathered triple-claw scar clusters etched into adjacent ceiling/floor/side stone on the approach side
    const scarOffsets = [
      { along: 2.1, perp: -1.7, dirX: -px, dirY: -py },
      { along: 3.8, perp: 1.8, dirX: px, dirY: py },
      { along: 5.9, perp: -1.3, dirX: -px * 0.8, dirY: -py * 0.8 },
    ];
    for (let i = 0; i < scarOffsets.length; i++) {
      const off = scarOffsets[i];
      const wx = veil.x + ux * off.along + px * off.perp;
      const wy = veil.y + uy * off.along + py * off.perp;
      const snapped = snapToCaveWall(level, wx, wy, off.dirX, off.dirY, 12, 0.12);
      // Keep claw scars strictly on the main-cave approach side of the sealed veil
      const candX = snapped ? snapped.x : wx;
      const candY = snapped ? snapped.y : wy;
      const approachDot = (candX - veil.x) * ux + (candY - veil.y) * uy;
      const fx = approachDot >= 0.4 ? candX : wx;
      const fy = approachDot >= 0.4 ? candY : wy;
      // Claw gouges rake diagonally toward the sealed veil
      const rakeAngle = Math.atan2(veil.y - fy, veil.x - fx) + (i % 2 === 0 ? 0.28 : -0.26);
      veilScars.push({
        id: `veil-claw-${i}`,
        kind: 'claw-gouge',
        x: fx,
        y: fy,
        normalX: snapped ? snapped.normalX : ux,
        normalY: snapped ? snapped.normalY : uy,
        angle: rakeAngle,
        scaleMul: 1.04 - i * 0.1,
        seed: baseSeed ^ ((i + 1) * 0x3c6ef35f),
      });
    }
  }

  // 3. Sparse Ancient Depth-Tally Carvings along deep walls (>= 20m, non-secret segments)
  if (Array.isArray(level.segments) && level.segments.length > 0) {
    const deepSegs = level.segments.filter((s) => !s.secretLair && Math.max(s.ay || 0, s.by || 0) >= 20);
    for (let i = 0; i < deepSegs.length && depthCarvings.length < 5; i++) {
      const seg = deepSegs[i];
      const mx = (seg.ax + seg.bx) * 0.5;
      const my = (seg.ay + seg.by) * 0.5;
      if (my < 20) continue;
      if (veil && Math.hypot(mx - veil.x, my - veil.y) < 11) continue;
      let farEnough = true;
      for (const dc of depthCarvings) {
        if (Math.hypot(mx - dc.x, my - dc.y) < 20) {
          farEnough = false;
          break;
        }
      }
      if (!farEnough) continue;

      const preferUp = seededUnit(baseSeed, i * 41 + 11) > 0.35 ? -1 : 1;
      const wall = snapToCaveWall(level, mx, my, 0, preferUp);
      if (!wall) continue;

      // Avoid clashing with explorer alcove marks
      let overlapsMark = false;
      for (const em of explorerMarks) {
        if (Math.hypot(wall.x - em.x, wall.y - em.y) < 5.5) {
          overlapsMark = true;
          break;
        }
      }
      if (overlapsMark) continue;

      const notchCount = 3 + (hashString(`${level.id}-${i}`) % 3); // 3..5 tally marks
      const depthBucket = Math.round(wall.y / 5) * 5;
      depthCarvings.push({
        id: `depth-carving-${i}`,
        x: wall.x,
        y: wall.y,
        angle: clamp(wall.wallTangentAngle * 0.25, -0.32, 0.32),
        notchCount,
        depthLabel: `${depthBucket}m`,
        seed: baseSeed ^ ((i + 1) * 0x27d4eb2f),
      });
    }
  }

  return { explorerMarks, veilScars, depthCarvings };
}

/**
 * Helper to check if an alcove target has already been opened or collected.
 */
function isTargetResolved(targetId, { collectedIds, hazards } = {}) {
  if (!targetId) return false;
  if (collectedIds && typeof collectedIds.has === 'function' && collectedIds.has(targetId)) {
    return true;
  }
  if (Array.isArray(hazards?.treasureChests)) {
    for (let i = 0; i < hazards.treasureChests.length; i++) {
      const tc = hazards.treasureChests[i];
      if (tc.id === targetId && tc.opened) return true;
    }
  }
  if (Array.isArray(hazards?.worldGearCaches)) {
    for (let i = 0; i < hazards.worldGearCaches.length; i++) {
      const gc = hazards.worldGearCaches[i];
      if (gc.id === targetId && gc.opened) return true;
    }
  }
  return false;
}

/**
 * PASS 1 (Pre-Lighting, Right After Rock Chunks):
 * Renders rock-etched chalk explorer markings, weathered triple-claw wall scars, and ancient
 * depth-tally chisel carvings directly onto limestone faces so they are dynamically revealed
 * when the diver's flashlight cone sweeps across the wall!
 */
export function drawEnvironmentalRockTells(
  ctx,
  tells,
  viewBounds,
  toScreenX,
  toScreenY,
  scale,
  timeSec,
  { collectedIds = null, hazards = null, secretLair = null } = {}
) {
  if (!ctx || !tells || scale < 5) return;
  const { x0, x1, y0, y1 } = viewBounds || {};
  const pad = 4;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Weathered Ancient Explorer Chalk Chevrons & Piton Scratches (pointing toward off-path alcoves)
  const marks = tells.explorerMarks || [];
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    if (x0 !== undefined && (m.x < x0 - pad || m.x > x1 + pad || m.y < y0 - pad || m.y > y1 + pad)) continue;
    const resolved = isTargetResolved(m.targetId, { collectedIds, hazards });
    const sx = toScreenX(m.x);
    const sy = toScreenY(m.y);
    const r = Math.max(7.5, 0.46 * scale);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(m.pointAngle);
    ctx.globalAlpha = resolved ? 0.24 : 0.84;

    // Subtle dark etched groove behind chalk for crisp carved-stone relief
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.lineWidth = Math.max(2.6, 0.11 * scale);
    ctx.beginPath();
    ctx.moveTo(-r * 1.02, 0);
    ctx.lineTo(r * 0.78, 0);
    ctx.moveTo(r * 0.18, -r * 0.62);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(r * 0.18, r * 0.62);
    ctx.stroke();

    // Weathered limestone chalk / faded expedition ochre etching
    ctx.strokeStyle = m.style === 'piton-arrow' ? 'rgba(241, 224, 186, 0.94)' : 'rgba(236, 246, 255, 0.92)';
    ctx.lineWidth = Math.max(1.55, 0.064 * scale);
    ctx.beginPath();
    // Main chevron pointing toward alcove
    ctx.moveTo(-r * 0.96, -0.4);
    ctx.lineTo(r * 0.74, -0.4);
    ctx.moveTo(r * 0.18, -r * 0.58);
    ctx.lineTo(r * 0.86, 0);
    ctx.lineTo(r * 0.18, r * 0.58);
    // Second smaller trail chevron (classic cave-survey directional cookie motif)
    ctx.moveTo(-r * 0.46, -r * 0.38);
    ctx.lineTo(-r * 0.02, 0);
    ctx.lineTo(-r * 0.46, r * 0.38);
    ctx.stroke();

    // Tiny weathered piton ring / explorer knot tick at tail
    if (m.style === 'piton-arrow') {
      ctx.strokeStyle = 'rgba(234, 198, 128, 0.86)';
      ctx.lineWidth = Math.max(1.2, 0.048 * scale);
      ctx.beginPath();
      ctx.arc(-r * 1.22, 0, Math.max(2.2, r * 0.24), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Deep Triple-Claw Gouges on Rock Walls Approaching a Secret Boss Veil
  const scars = tells.veilScars || [];
  if (scars.length > 0) {
    for (let i = 0; i < scars.length; i++) {
      const sc = scars[i];
      if (sc.kind !== 'claw-gouge') continue;
      if (x0 !== undefined && (sc.x < x0 - pad || sc.x > x1 + pad || sc.y < y0 - pad || sc.y > y1 + pad)) continue;
      const sx = toScreenX(sc.x);
      const sy = toScreenY(sc.y);
      const len = Math.max(10, 0.88 * scale * (sc.scaleMul || 1));
      const spread = Math.max(3.2, 0.24 * scale * (sc.scaleMul || 1));

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sc.angle);

      // 3 jagged deep claw gouges raked into the limestone
      for (let g = -1; g <= 1; g++) {
        const yOff = g * spread;
        const gLen = len * (g === 0 ? 1.15 : 0.86);
        const curve = (g === 0 ? 0.14 : g * 0.18) * len;

        // Deep dark gouge trough
        ctx.strokeStyle = 'rgba(5, 10, 22, 0.88)';
        ctx.lineWidth = Math.max(2.2, 0.095 * scale);
        ctx.beginPath();
        ctx.moveTo(-gLen * 0.55, yOff - curve * 0.2);
        ctx.quadraticCurveTo(0, yOff + curve, gLen * 0.55, yOff + curve * 0.15);
        ctx.stroke();

        // Pale fractured limestone scrape rim
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.44)';
        ctx.lineWidth = Math.max(0.9, 0.036 * scale);
        ctx.beginPath();
        ctx.moveTo(-gLen * 0.5, yOff - curve * 0.2 - 1.1);
        ctx.quadraticCurveTo(0, yOff + curve - 1.1, gLen * 0.5, yOff + curve * 0.15 - 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 3. Sparse Ancient Depth-Tally Chisel Carvings along Deep Walls (>= 20m)
  const carvings = tells.depthCarvings || [];
  for (let i = 0; i < carvings.length; i++) {
    const c = carvings[i];
    if (x0 !== undefined && (c.x < x0 - pad || c.x > x1 + pad || c.y < y0 - pad || c.y > y1 + pad)) continue;
    const sx = toScreenX(c.x);
    const sy = toScreenY(c.y);
    const h = Math.max(6, 0.34 * scale);
    const step = Math.max(2.6, 0.12 * scale);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(c.angle || 0);
    ctx.globalAlpha = 0.52;

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.lineWidth = Math.max(1.0, 0.04 * scale);
    const n = c.notchCount || 4;
    const startX = -((n - 1) * step) * 0.5;
    for (let k = 0; k < n; k++) {
      const tx = startX + k * step;
      ctx.beginPath();
      ctx.moveTo(tx, -h * 0.45);
      ctx.lineTo(tx + (k % 2 === 0 ? -0.6 : 0.6), h * 0.45);
      ctx.stroke();
    }
    // Cross-slash for weathered explorer tally
    if (n >= 4) {
      ctx.beginPath();
      ctx.moveTo(startX - step * 0.35, h * 0.22);
      ctx.lineTo(startX + (n - 1) * step + step * 0.35, -h * 0.24);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * PASS 2 (Post-Lighting Atmospheric Pass):
 *   1. Subtle torch-illuminated calcite catchlight on unopened explorer chalk markings
 *   2. Quiet bioluminescent cyan-violet spore seepage along sealed Secret Boss Veil claw marks
 *   3. Crisp Thermocline refractive ribbon + suspended crystalline density motes
 *   4. Crisp Deep-Zone optical clarity shift + serene deep-water bioluminescent plankton motes
 */
export function drawEnvironmentalEmissiveAndThermocline(
  ctx,
  {
    tells = null,
    thermoState = null,
    level = null,
    diver = null,
    secretLair = null,
    collectedIds = null,
    hazards = null,
    sonarPulse = null,
    cw = 0,
    ch = 0,
    viewBounds = null,
    camX = 0,
    camY = 0,
    toScreenX,
    toScreenY,
    scale = 24,
    timeSec = 0,
  } = {}
) {
  if (!ctx || !cw || !ch) return;
  const { x0, x1, y0, y1 } = viewBounds || {};
  const pad = 5;

  ctx.save();

  // 1. Subtle Torch-Swept Catchlight on Unopened Explorer Alcove Chalk Markings
  if (tells?.explorerMarks?.length && diver) {
    const torchOn = diver.torchOn !== false;
    const torchAng = Number.isFinite(diver.torchAngle) ? diver.torchAngle : (diver.angle || 0);
    const sonarActive = Boolean(sonarPulse?.active);

    for (let i = 0; i < tells.explorerMarks.length; i++) {
      const m = tells.explorerMarks[i];
      if (x0 !== undefined && (m.x < x0 - pad || m.x > x1 + pad || m.y < y0 - pad || m.y > y1 + pad)) continue;
      if (isTargetResolved(m.targetId, { collectedIds, hazards })) continue;

      const dist = Math.hypot(m.x - diver.x, m.y - diver.y);
      if (dist > 14.5) continue;

      let reveal = 0;
      if (torchOn) {
        const angToMark = Math.atan2(m.y - diver.y, m.x - diver.x);
        const coneErr = Math.abs(normalizeAngleDiff(angToMark, torchAng));
        if (coneErr < 0.56) {
          reveal = Math.max(reveal, (1 - coneErr / 0.56) * (1 - dist / 14.5));
        }
      }
      if (sonarActive && dist < 14) {
        reveal = Math.max(reveal, 0.65 * (1 - dist / 14));
      }
      // Very quiet ambient proximity mineral glint within 6m even in peripheral beam
      if (dist < 6.0) {
        reveal = Math.max(reveal, (1 - dist / 6.0) * 0.28);
      }
      if (reveal <= 0.04) continue;

      const sx = toScreenX(m.x);
      const sy = toScreenY(m.y);
      const r = Math.max(7.5, 0.46 * scale);
      const glint = 0.84 + 0.16 * Math.sin(timeSec * 2.2 + i * 1.9);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(m.pointAngle);
      ctx.strokeStyle = `rgba(248, 250, 252, ${(reveal * 0.46 * glint).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, 0.06 * scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.94, 0);
      ctx.lineTo(r * 0.74, 0);
      ctx.moveTo(r * 0.18, -r * 0.58);
      ctx.lineTo(r * 0.86, 0);
      ctx.lineTo(r * 0.18, r * 0.58);
      ctx.moveTo(-r * 0.46, -r * 0.38);
      ctx.lineTo(-r * 0.02, 0);
      ctx.lineTo(-r * 0.46, r * 0.38);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 2. Bioluminescent Claw Scratch Seepage & Rising Spores near Sealed Secret Boss Veil
  if (tells?.veilScars?.length && secretLair?.spec?.veil && !secretLair.veilBreached) {
    const veil = secretLair.spec.veil;
    const diverDistToVeil = diver ? Math.hypot(diver.x - veil.x, diver.y - veil.y) : 12;
    const proximity = clamp(1 - diverDistToVeil / 24, 0.14, 1);

    for (let i = 0; i < tells.veilScars.length; i++) {
      const sc = tells.veilScars[i];
      if (x0 !== undefined && (sc.x < x0 - pad || sc.x > x1 + pad || sc.y < y0 - pad || sc.y > y1 + pad)) continue;

      const sx = toScreenX(sc.x);
      const sy = toScreenY(sc.y);
      const pulse = 0.62 + 0.38 * Math.sin(timeSec * 1.75 + i * 1.6);
      const alpha = (0.14 + proximity * 0.34) * pulse;

      if (sc.kind === 'veil-seam') {
        // Quiet cyan-violet bioluminescent hairline seepage along the sealed false-rock crack
        const seamH = Math.max(16, 1.55 * scale);
        ctx.save();
        ctx.translate(sx, sy);
        if (typeof ctx.createRadialGradient === 'function') {
          const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, seamH * 1.15);
          halo.addColorStop(0, `rgba(125, 211, 252, ${(alpha * 0.42).toFixed(3)})`);
          halo.addColorStop(0.55, `rgba(167, 139, 250, ${(alpha * 0.22).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(99, 102, 241, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, seamH * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = `rgba(165, 243, 252, ${(alpha * 0.78).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.1, 0.042 * scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -seamH * 0.65);
        ctx.quadraticCurveTo(3.5, -seamH * 0.15, -1.5, seamH * 0.25);
        ctx.quadraticCurveTo(-4, seamH * 0.5, 1.5, seamH * 0.72);
        ctx.stroke();

        // 7 tiny slow-rising bioluminescent micro-spores drifting out of the sealed crack
        for (let b = 0; b < 7; b++) {
          const u = ((timeSec * (0.24 + (b % 3) * 0.07) + b * 0.31) % 1);
          const bx = Math.sin(timeSec * 1.2 + b * 2.1) * (0.28 * scale) + (b - 3) * (0.09 * scale);
          const by = seamH * 0.55 - u * seamH * 1.65;
          const bAlpha = Math.sin(u * Math.PI) * alpha * 0.92;
          const bRad = Math.max(1.1, (0.045 + (b % 2) * 0.025) * scale);
          ctx.fillStyle = b % 2 === 0
            ? `rgba(165, 243, 252, ${bAlpha.toFixed(3)})`
            : `rgba(196, 181, 253, ${bAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(bx, by, bRad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Faint bioluminescent residue glowing quietly inside the triple-claw gouges
        const len = Math.max(10, 0.88 * scale * (sc.scaleMul || 1));
        const spread = Math.max(3.2, 0.24 * scale * (sc.scaleMul || 1));
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sc.angle);
        ctx.lineCap = 'round';
        for (let g = -1; g <= 1; g++) {
          const yOff = g * spread;
          const gLen = len * (g === 0 ? 1.15 : 0.86);
          const curve = (g === 0 ? 0.14 : g * 0.18) * len;

          // Soft violet outer seep
          ctx.strokeStyle = `rgba(167, 139, 250, ${(alpha * 0.52).toFixed(3)})`;
          ctx.lineWidth = Math.max(2.2, 0.095 * scale);
          ctx.beginPath();
          ctx.moveTo(-gLen * 0.5, yOff - curve * 0.2);
          ctx.quadraticCurveTo(0, yOff + curve, gLen * 0.5, yOff + curve * 0.15);
          ctx.stroke();

          // Crisp cyan inner bioluminescent vein
          ctx.strokeStyle = `rgba(165, 243, 252, ${(alpha * 0.85).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.95, 0.036 * scale);
          ctx.beginPath();
          ctx.moveTo(-gLen * 0.44, yOff - curve * 0.18);
          ctx.quadraticCurveTo(0, yOff + curve, gLen * 0.44, yOff + curve * 0.14);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // 3. Crisp Thermocline Boundary Ribbon & Deep-Zone Optical Clarity Shift
  if (thermoState?.enabled && Number.isFinite(thermoState.thermoclineDepthM)) {
    const thermoSy = toScreenY(thermoState.thermoclineDepthM);
    const clarity = thermoState.clarityFactor || 0;
    const prox = thermoState.bandProximity || 0;

    // 3a. World-space crisp undulating Thermocline refractive horizon line (visible when on screen)
    if (thermoSy >= -48 && thermoSy <= ch + 48) {
      const bandAlpha = (thermoState.overlapsHalocline ? 0.55 : 1.0) * (0.48 + prox * 0.52);
      const bandH = Math.max(10, 0.95 * scale);

      if (typeof ctx.createLinearGradient === 'function') {
        const tg = ctx.createLinearGradient(0, thermoSy - bandH, 0, thermoSy + bandH);
        tg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        tg.addColorStop(0.46, `rgba(186, 230, 253, ${(0.08 * bandAlpha).toFixed(3)})`);
        tg.addColorStop(0.54, `rgba(56, 189, 248, ${(0.11 * bandAlpha).toFixed(3)})`);
        tg.addColorStop(1, 'rgba(14, 116, 144, 0)');
        ctx.fillStyle = tg;
        ctx.fillRect(0, thermoSy - bandH, cw, bandH * 2);
      }

      // Two razor-crisp refractive wave hairlines defining the cold deep-water interface
      const stepPx = Math.max(18, Math.round(cw / 32));
      for (let r = 0; r < 2; r++) {
        ctx.strokeStyle =
          r === 0
            ? `rgba(224, 242, 254, ${(0.24 * bandAlpha).toFixed(3)})`
            : `rgba(56, 189, 248, ${(0.20 * bandAlpha).toFixed(3)})`;
        ctx.lineWidth = r === 0 ? Math.max(1.0, 0.036 * scale) : Math.max(0.85, 0.028 * scale);
        ctx.beginPath();
        const yOff = (r === 0 ? -0.14 : 0.18) * scale;
        const amp = (0.085 + prox * 0.055) * scale;
        for (let sx = 0; sx <= cw + stepPx; sx += stepPx) {
          const wy =
            thermoSy +
            yOff +
            Math.sin(sx * 0.015 + timeSec * (r === 0 ? 1.45 : -1.15) + r * 2.4) * amp +
            Math.cos(sx * 0.031 - timeSec * 0.85 + r) * amp * 0.35;
          if (sx === 0) ctx.moveTo(sx, wy);
          else ctx.lineTo(sx, wy);
        }
        ctx.stroke();
      }

      // 14 suspended crystalline thermal-interface motes hovering quietly along the plane
      for (let m = 0; m < 14; m++) {
        const u = ((m * 0.137 + timeSec * (0.008 + (m % 3) * 0.003)) % 1 + 1) % 1;
        const mx = u * cw;
        const my = thermoSy + Math.sin(m * 2.7 + timeSec * 1.1) * (0.36 * scale);
        const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.1 + m * 1.9);
        const mr = Math.max(1.1, (0.038 + (m % 2) * 0.02) * scale);
        ctx.fillStyle = `rgba(224, 242, 254, ${(0.26 * bandAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(mx, my, mr * 2.1, mr * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3b. Crisp Deep-Zone Optical Clarity Shift (smoothstepped across thermocline boundary)
    if (clarity > 0.02) {
      // Ultra-clean cold abyssal clarity edge vignette (frames deep water cleanly without darkening center!)
      if (typeof ctx.createRadialGradient === 'function') {
        const cx = cw * 0.5;
        const cy = ch * 0.5;
        const outerR = Math.hypot(cx, cy);
        const vg = ctx.createRadialGradient(cx, cy, outerR * 0.34, cx, cy, outerR);
        vg.addColorStop(0, `rgba(186, 230, 253, ${(clarity * 0.028).toFixed(3)})`);
        vg.addColorStop(0.68, `rgba(14, 116, 144, ${(clarity * 0.065).toFixed(3)})`);
        vg.addColorStop(1, `rgba(6, 24, 52, ${(clarity * 0.24).toFixed(3)})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, cw, ch);
      }

      // Serene deep-zone bioluminescent plankton motes (world-anchored parallax, open-water clipped!)
      const moteCount = 24;
      for (let i = 0; i < moteCount; i++) {
        const h1 = seededUnit(0x4b1d, i * 13 + 1);
        const h2 = seededUnit(0x4b1d, i * 13 + 7);
        const speed = 0.09 + (i % 4) * 0.04;
        const px = ((((h1 * 1200 - camX * scale * 0.58 + Math.sin(timeSec * 0.55 + i) * 18) % cw) + cw) % cw);
        const py = ((((h2 * 900 - camY * scale * 0.58 - timeSec * speed * scale) % ch) + ch) % ch);
        // Only show deep motes below the thermocline horizon on screen
        if (py < thermoSy + 6) continue;
        // Clip deep plankton motes strictly to open water (never over solid cave limestone!)
        if (level && Array.isArray(level.segments) && level.segments.length > 0) {
          const wx = camX + (px - cw * 0.5) / scale;
          const wy = camY + (py - ch * 0.5) / scale;
          if (evaluateCaveSDF(level, wx, wy) > -0.2) continue;
        }
        const blink = 0.35 + 0.65 * Math.sin(timeSec * (1.2 + (i % 3) * 0.5) + i * 2.3);
        const mAlpha = clarity * (0.16 + blink * 0.24);
        const mr = Math.max(1.0, (0.032 + (i % 3) * 0.015) * scale);
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(165, 243, 252, ${mAlpha.toFixed(3)})`
            : i % 3 === 1
              ? `rgba(125, 211, 252, ${mAlpha.toFixed(3)})`
              : `rgba(196, 181, 253, ${(mAlpha * 0.82).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, mr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3c. Gentle transient crossing optical shimmer ring when actively passing through the thermocline
    if (prox > 0.08 && diver) {
      const dsy = toScreenY(diver.y);
      const bandPx = Math.max(16, 1.3 * scale);
      if (typeof ctx.createLinearGradient === 'function') {
        const sg = ctx.createLinearGradient(0, dsy - bandPx, 0, dsy + bandPx);
        sg.addColorStop(0, 'rgba(186, 230, 253, 0)');
        sg.addColorStop(0.5, `rgba(186, 230, 253, ${(prox * 0.095).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, dsy - bandPx, cw, bandPx * 2);
      }
    }
  }

  ctx.restore();
}
