/**
 * Signature Co-op Duo Synergy Mechanics (v333):
 *  1. Synced Mid-Dive Underwater Water Dances: when two friends trigger [J] within 12m,
 *     their choreography locks on-beat for a bioluminescent DUO SYNC aura (+150 pts & calm HR).
 *  2. Cross-Beam Focus: sweeping two divers' torch beams onto a hidden off-path chest,
 *     patrolling cave enemy, or boss weakpoint sparks a golden Focus Lock (+20% focus damage
 *     & immediate chest illumination).
 */

function _pointInTorchCone(ox, oy, angle, tx, ty, maxRangeM = 17.5, halfConeRad = 0.44) {
  const dx = tx - ox;
  const dy = ty - oy;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.6 || dist > maxRangeM) return false;
  let diff = Math.atan2(dy, dx) - (Number(angle) || 0);
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= halfConeRad;
}

export function createDuoSynergyState() {
  return {
    syncActive: false,
    syncPartnerName: '',
    syncPartnerX: 0,
    syncPartnerY: 0,
    syncMove: '',
    syncBonusAwarded: false,
    nearbyDancingPeer: null,
    focusActive: false,
    focusKind: '', // 'chest' | 'enemy' | 'boss'
    focusTargetId: '',
    focusX: 0,
    focusY: 0,
    focusPartnerX: 0,
    focusPartnerY: 0,
    duoBonusScore: 0,
  };
}

/**
 * Step live Co-op Duo Synergy (Synced Water Dances + Cross-Beam Focus) each simulation tick.
 */
export function stepDuoSynergy(session, dt, peers = [], callbacks = {}) {
  if (!session) return null;
  if (!session.duoSynergy) session.duoSynergy = createDuoSynergyState();
  const ds = session.duoSynergy;
  const diver = session.diver;
  const livePeers = (Array.isArray(peers) ? peers : []).filter(
    (p) => p && p.alive !== false && !p.surfaced && !p.down && Number.isFinite(p.x) && Number.isFinite(p.y)
  );

  ds.syncActive = false;
  ds.nearbyDancingPeer = null;
  ds.focusActive = false;
  ds.focusKind = '';
  ds.focusTargetId = '';

  if (!diver || livePeers.length === 0) return ds;

  // 1. Synced Mid-Dive Underwater Water Dance detection & on-beat lock
  for (let i = 0; i < livePeers.length; i++) {
    const p = livePeers[i];
    const dist = Math.hypot(p.x - diver.x, p.y - diver.y);
    if (dist > 12.5) continue;
    const peerDancing = Boolean(p.waterDance?.active || p.waterDanceActive);
    const peerMove = p.waterDance?.move || p.waterDanceMove || 'aqua-twirl';
    if (peerDancing) {
      ds.nearbyDancingPeer = { name: p.name || 'Buddy', move: peerMove, x: p.x, y: p.y, dist };
      if (session.waterDance?.active) {
        ds.syncActive = true;
        ds.syncPartnerName = p.name || 'Buddy';
        ds.syncPartnerX = p.x;
        ds.syncPartnerY = p.y;
        ds.syncMove = peerMove;
        // Lock move & calm heart rate gently while dancing in sync!
        session.waterDance.move = peerMove;
        if (session.diveState) {
          session.diveState.heartRateBpm = Math.max(60, (session.diveState.heartRateBpm || 75) - dt * 6);
        }
        if (!ds.syncBonusAwarded) {
          ds.syncBonusAwarded = true;
          ds.duoBonusScore = (ds.duoBonusScore || 0) + 150;
          if (session.runStats) session.runStats.duoSyncs = (session.runStats.duoSyncs || 0) + 1;
          callbacks.onDuoSynergy?.('sync');
          callbacks.onToast?.(`💃 DUO WATER DANCE SYNC with ${ds.syncPartnerName}! (+150 pts)`, 2.8);
        }
        break;
      }
    }
  }
  if (!session.waterDance?.active) {
    ds.syncBonusAwarded = false;
  }

  // 2. Cross-Beam Torch Focus onto hidden chests, patrolling cave enemies, or bosses!
  if (diver.torchOn === false) return ds;
  const myAng = Number.isFinite(diver.torchAngle) ? diver.torchAngle : (diver.angle || 0);
  const myRange = 17.5 * (session.rigPerf?.torchReachMult || session.rigPerf?.torchRangeMult || 1.0);

  const prevFocusId = ds._prevFocusTargetId || '';
  const checkTarget = (tx, ty, kind, id, onReveal = null) => {
    if (!_pointInTorchCone(diver.x, diver.y, myAng, tx, ty, myRange)) return false;
    for (let i = 0; i < livePeers.length; i++) {
      const p = livePeers[i];
      if (p.torchOn === false) continue;
      const pAng = Number.isFinite(p.torchAngle) ? p.torchAngle : (p.angle || 0);
      if (_pointInTorchCone(p.x, p.y, pAng, tx, ty, 18.0)) {
        ds.focusActive = true;
        ds.focusKind = kind;
        ds.focusTargetId = id;
        ds.focusX = tx;
        ds.focusY = ty;
        ds.focusPartnerX = p.x;
        ds.focusPartnerY = p.y;
        if (prevFocusId !== id) {
          callbacks.onDuoSynergy?.('focus', { kind, id });
        }
        ds._prevFocusTargetId = id;
        onReveal?.();
        return true;
      }
    }
    return false;
  };

  // Priority A: Secret Lair Boss
  const boss = session.secretLair?.boss;
  if (boss && session.secretLair?.arenaEntered && !boss.defeated) {
    if (checkTarget(boss.x, boss.y, 'boss', boss.id || 'boss')) return ds;
  }

  // Priority B: Patrolling Lesser Cave Enemies (+20% Focus Harpoon Damage!)
  for (const en of session.hardcoreEnemies || []) {
    if (!en || !en.alive) continue;
    if (checkTarget(en.x, en.y, 'enemy', en.id)) return ds;
  }

  // Priority C: Hidden Off-Path Treasure Chests (instant cross-beam illumination!)
  for (const tc of session.treasureChests || []) {
    if (!tc || tc.opened) continue;
    if (
      checkTarget(tc.x, tc.y, 'chest', tc.id, () => {
        if (!tc.beaconRevealed) {
          tc.beaconRevealed = true;
          ds.duoBonusScore = (ds.duoBonusScore || 0) + 50;
          if (session.runStats) session.runStats.focusReveals = (session.runStats.focusReveals || 0) + 1;
          callbacks.onToast?.('🔦 Cross-Beam Focus illuminated a hidden Treasure Chest! (+50)', 2.4);
        }
      })
    ) {
      return ds;
    }
  }

  return ds;
}

/**
 * Render subtle bioluminescent Duo Sync Dance ribbon & Cross-Beam Focus reticle.
 */
export function drawDuoSynergyOverlay(ctx, duoSynergy, diver, toScreenX, toScreenY, scale, timeSec) {
  if (!ctx || !duoSynergy || !diver) return;
  ctx.save();
  if (duoSynergy.syncActive) {
    const x1 = toScreenX(diver.x);
    const y1 = toScreenY(diver.y);
    const x2 = toScreenX(duoSynergy.syncPartnerX);
    const y2 = toScreenY(duoSynergy.syncPartnerY);
    const midX = (x1 + x2) * 0.5;
    const midY = (y1 + y2) * 0.5 - Math.sin(timeSec * 4.5) * scale * 0.45;
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6.0);
    ctx.strokeStyle = `rgba(103, 232, 249, ${(0.42 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = Math.max(2, scale * 0.08);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = `800 ${Math.max(10, Math.round(scale * 0.28))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✨ DUO SYNC', midX, midY - scale * 0.32);
  }
  if (duoSynergy.focusActive) {
    const fx = toScreenX(duoSynergy.focusX);
    const fy = toScreenY(duoSynergy.focusY);
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8.0);
    const r = (1.1 + pulse * 0.16) * scale;
    ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 + pulse * 0.35).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.8, scale * 0.065);
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = `800 ${Math.max(9, Math.round(scale * 0.25))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(duoSynergy.focusKind === 'chest' ? '🔦 FOCUS REVEAL' : '⚡ +20% FOCUS', fx, fy - r - 6);
  }
  ctx.restore();
}
