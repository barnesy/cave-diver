/**
 * World-Label De-Overlap, Active Dive Buffs Micro-Strip & Tactile Harpoon Redirect Trails (v342).
 *
 * Pure ES module with zero DOM dependencies so every layout & buff helper is cleanly unit-testable.
 */

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh, pad = 4) {
  return !(
    ax + aw + pad <= bx ||
    bx + bw + pad <= ax ||
    ay + ah + pad <= by ||
    by + bh + pad <= ay
  );
}

/**
 * Place a centered screen-space floating label pill without overlapping any previously placed
 * world labels (checkpoints, beacons, intel cores, ascent cues).
 *
 * @param {Array<{x:number,y:number,w:number,h:number}>} occupiedRects - Mutated with placed rect
 * @param {object} spec
 * @param {number} spec.cx - Desired center X
 * @param {number} spec.cy - Desired center Y
 * @param {number} spec.w - Pill width
 * @param {number} spec.h - Pill height
 * @param {number} [spec.pad=5] - Minimum separation padding (px)
 * @param {number} [spec.minY=24] - Upper screen margin
 * @param {number} [spec.maxY=2000] - Lower screen margin
 * @param {number} [spec.preferDir=-1] - -1 nudges upward first (default), +1 nudges downward first
 * @returns {{ x: number, y: number, nudged: boolean }}
 */
export function placeNonOverlappingLabel(
  occupiedRects,
  { cx, cy, w, h, pad = 5, minY = 24, maxY = 2000, preferDir = -1 } = {}
) {
  const list = Array.isArray(occupiedRects) ? occupiedRects : null;
  const rx = cx - w * 0.5;
  const clampedCy = Math.max(minY + h * 0.5, Math.min(maxY - h * 0.5, cy));

  const fitsAt = (testCy) => {
    if (testCy - h * 0.5 < minY || testCy + h * 0.5 > maxY) return false;
    if (!list || list.length === 0) return true;
    const ry = testCy - h * 0.5;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (rectsOverlap(rx, ry, w, h, o.x, o.y, o.w, o.h, pad)) return false;
    }
    return true;
  };

  let resolvedY = clampedCy;
  let nudged = false;
  if (!fitsAt(resolvedY)) {
    const step = h + pad + 2;
    const firstDir = preferDir >= 0 ? 1 : -1;
    let found = false;
    for (let ring = 1; ring <= 6; ring++) {
      const candA = clampedCy + firstDir * ring * step;
      if (fitsAt(candA)) {
        resolvedY = candA;
        nudged = true;
        found = true;
        break;
      }
      const candB = clampedCy - firstDir * ring * step;
      if (fitsAt(candB)) {
        resolvedY = candB;
        nudged = true;
        found = true;
        break;
      }
    }
    if (!found) {
      resolvedY = Math.max(minY + h * 0.5, clampedCy + firstDir * step);
      nudged = Math.abs(resolvedY - clampedCy) > 1;
    }
  }

  if (list) {
    list.push({ x: rx, y: resolvedY - h * 0.5, w, h });
  }
  return { x: cx, y: resolvedY, nudged };
}

/**
 * Collect currently active quiet dive buffs to surface in the top-center micro-strip.
 * Returns an empty array when no buffs are active (zero idle HUD noise).
 */
export function collectActiveDiveBuffs({ hazards = null, duoSynergy = null, secretLair = null } = {}) {
  const buffs = [];
  const ab = hazards?.activeBuffs || null;

  if (ab?.intelBuffActive) {
    buffs.push({
      id: 'intel',
      label: '📡 INTEL · +20% HARPOON',
      fg: '#e0f2fe',
      border: 'rgba(56, 189, 248, 0.72)',
      bg: 'rgba(8, 28, 48, 0.80)',
    });
  }
  if (ab?.shadowGlideActive) {
    buffs.push({
      id: 'shadow-glide',
      label: '🕶️ SHADOW GLIDE',
      fg: '#ede9fe',
      border: 'rgba(167, 139, 250, 0.72)',
      bg: 'rgba(24, 14, 48, 0.80)',
    });
  }
  if ((ab?.steadyLungsSec || 0) > 0.5) {
    buffs.push({
      id: 'steady-lungs',
      label: `💨 STEADY LUNGS ${Math.ceil(ab.steadyLungsSec)}s`,
      fg: '#d1fae5',
      border: 'rgba(52, 211, 153, 0.72)',
      bg: 'rgba(6, 36, 28, 0.80)',
    });
  }
  if (duoSynergy?.synced) {
    buffs.push({
      id: 'duo-sync',
      label: duoSynergy.focusActive ? '✨ DUO FOCUS +20%' : '✨ DUO SYNC',
      fg: '#fef9c3',
      border: 'rgba(250, 204, 21, 0.76)',
      bg: 'rgba(42, 28, 6, 0.80)',
    });
  }
  const hasRedirectedSpear = Boolean(
    ab?.wireGuideActive ||
    (Array.isArray(secretLair?.spears) && secretLair.spears.some((s) => s && s.stickRedirected && !s.isWingman))
  );
  if (hasRedirectedSpear) {
    buffs.push({
      id: 'wire-guide',
      label: '⚡ WIRE-GUIDE STEER',
      fg: '#cffafe',
      border: 'rgba(34, 211, 238, 0.78)',
      bg: 'rgba(6, 32, 46, 0.82)',
    });
  }
  return buffs;
}

/**
 * Draw a compact, quiet row of active dive-buff micro-chips along upper-center
 * (clear of top HUD bar, diver center, and bottom touch sticks).
 */
export function drawActiveDiveBuffsStrip(ctx, buffs, cw, ch, timeSec = 0) {
  if (!ctx || !Array.isArray(buffs) || buffs.length === 0 || !cw || !ch) return;

  ctx.save();
  const isCompact = cw < 560;
  const fontPx = isCompact ? 9 : 10;
  ctx.font = `700 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const gap = isCompact ? 5 : 7;
  const chipH = isCompact ? 17 : 19;
  const padX = isCompact ? 10 : 14;
  const measured = buffs.map((b) => {
    const tw = ctx.measureText?.(b.label)?.width || b.label.length * 6.2;
    return { ...b, w: tw + padX };
  });
  const totalW = measured.reduce((sum, m) => sum + m.w, 0) + gap * (measured.length - 1);
  let curX = Math.max(10, (cw - totalW) * 0.5);
  const cy = Math.max(64, Math.min(88, ch * 0.095));

  for (let i = 0; i < measured.length; i++) {
    const m = measured[i];
    const pulse = m.id === 'wire-guide' || m.id === 'duo-sync' ? 0.86 + 0.14 * Math.sin(timeSec * 6.0) : 1;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = m.bg;
    ctx.strokeStyle = m.border;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(curX, cy - chipH * 0.5, m.w, chipH, 999);
    } else {
      ctx.rect(curX, cy - chipH * 0.5, m.w, chipH);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = m.fg;
    ctx.fillText(m.label, curX + m.w * 0.5, cy + 0.5);
    curX += m.w + gap;
  }

  ctx.restore();
}

/**
 * Draw tactile hydrodynamic cavitation rings, bubble wakes, and luminous curved wire-guide arcs
 * for active harpoons in flight (especially dramatic when redirecting with the stick!).
 */
export function drawHarpoonRedirectTrails(ctx, secretLair, toScreenX, toScreenY, scale, timeSec = 0) {
  const spears = secretLair?.spears;
  if (!ctx || !Array.isArray(spears) || spears.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < spears.length; i++) {
    const sp = spears[i];
    if (!sp) continue;

    // 1. Crisp underwater pneumatic cavitation launch shock-ring (first 0.24s)
    const muzzleAge = Number(sp._muzzleAge);
    if (Number.isFinite(muzzleAge) && muzzleAge >= 0 && muzzleAge < 0.24 && Number.isFinite(sp.originX) && Number.isFinite(sp.originY)) {
      const u = muzzleAge / 0.24;
      const ox = toScreenX(sp.originX);
      const oy = toScreenY(sp.originY);
      const ang = Number.isFinite(sp._launchAngle) ? sp._launchAngle : (sp.angle || 0);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang);
      ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - u) * 0.62).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, (0.065 * (1 - u * 0.5)) * scale);
      ctx.beginPath();
      ctx.ellipse(0.18 * scale * u, 0, Math.max(2, (0.09 + u * 0.22) * scale), Math.max(4, (0.22 + u * 0.55) * scale), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const trail = sp._trail;
    if (!Array.isArray(trail) || trail.length < 2) continue;
    const isRedirected = Boolean(sp.stickRedirected);

    // 2. Curved hydrodynamic slipstream / wire-guide arc along the spear's actual path
    if (isRedirected) {
      // Luminous cyan-gold wire-guide glow outer arc
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.lineWidth = Math.max(4.5, 0.20 * scale);
      ctx.beginPath();
      for (let k = 0; k < trail.length; k++) {
        const px = toScreenX(trail[k].x);
        const py = toScreenY(trail[k].y);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(toScreenX(sp.x), toScreenY(sp.y));
      ctx.stroke();

      // Razor-crisp bright gold-white wire-guide core
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.94)';
      ctx.lineWidth = Math.max(1.8, 0.072 * scale);
      ctx.beginPath();
      for (let k = 0; k < trail.length; k++) {
        const px = toScreenX(trail[k].x);
        const py = toScreenY(trail[k].y);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(toScreenX(sp.x), toScreenY(sp.y));
      ctx.stroke();

      // Crisp steering reticle arc framing the redirected harpoon head
      const sx = toScreenX(sp.x);
      const sy = toScreenY(sp.y);
      const pulse = 0.76 + 0.24 * Math.sin(timeSec * 16 + i);
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.88 * pulse).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.6, 0.062 * scale);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(8, 0.34 * scale), (sp.angle || 0) - 0.95, (sp.angle || 0) + 0.95);
      ctx.stroke();
    } else {
      // Subtle translucent cavitation slipstream behind straight-fired harpoons
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.28)';
      ctx.lineWidth = Math.max(1.4, 0.06 * scale);
      ctx.beginPath();
      for (let k = 0; k < trail.length; k++) {
        const px = toScreenX(trail[k].x);
        const py = toScreenY(trail[k].y);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(toScreenX(sp.x), toScreenY(sp.y));
      ctx.stroke();
    }

    // 3. Delicate trailing cavitation micro-bubbles along the harpoon wake
    for (let k = 0; k < trail.length; k += 2) {
      const pt = trail[k];
      const frac = (k + 1) / trail.length;
      const bx = toScreenX(pt.x) + Math.sin(timeSec * 7 + k * 2.1 + i) * 1.4;
      const by = toScreenY(pt.y) - (1 - frac) * 2.8;
      const br = Math.max(1.1, (0.032 + frac * 0.035) * scale);
      ctx.fillStyle = isRedirected
        ? `rgba(165, 243, 252, ${(frac * 0.65).toFixed(3)})`
        : `rgba(224, 242, 254, ${(frac * 0.44).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
