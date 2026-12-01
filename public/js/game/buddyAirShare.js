/**
 * Heroic Co-op Live Whip-Hose Buddy Air-Share (v336).
 *
 * Upgrades buddy gas sharing to match the tactile feel of Strategic Stage Equalization:
 *  - Streams pressurized Air bar-by-bar over a live glowing whip-hose between teammates.
 *  - Protects donor with a strict >= 55 bar safety floor; uncouples cleanly if you swim > 5.5m apart.
 *  - Lifesaver Bonus: equalizing a teammate below 45 bar grants BOTH divers 15s of
 *    Steady Lungs (-22% Air burn) + 200 Heroic Rescue bonus points!
 */

import { donateGasFromState, receiveGasIntoState } from '../physics/diveModel.js';
import { mirrorUnifiedAirTanks } from './stageStrategy.js';

export const BUDDY_WHIP_MIN_DONOR_RESERVE_BAR = 55;
export const BUDDY_WHIP_MAX_TRANSFER_BAR = 35;
export const BUDDY_WHIP_RATE_BAR_PER_SEC = 24;
export const BUDDY_WHIP_MAX_RANGE_M = 5.5;
export const BUDDY_LIFESAVER_THRESHOLD_BAR = 45;
export const BUDDY_LIFESAVER_STEADY_SEC = 15;
export const BUDDY_LIFESAVER_BONUS_PTS = 200;

/**
 * Start a live pressurized whip-hose Air-Share stream to a nearby teammate.
 */
export function startBuddyWhipShare(session, targetPeer, { preferredGasId = '', callbacks = {} } = {}) {
  if (!session?.diveState || !session.diver || !targetPeer || targetPeer.alive === false || targetPeer.surfaced) {
    return { ok: false, reason: 'invalid-target' };
  }
  const dist = Math.hypot((targetPeer.x || 0) - session.diver.x, (targetPeer.y || 0) - session.diver.y);
  if (dist > BUDDY_WHIP_MAX_RANGE_M) {
    return { ok: false, reason: 'too-far' };
  }
  const gasId = session.autoRegulateGas
    ? (session.diveState.activeGasId || 'EAN32')
    : (preferredGasId || targetPeer.gasId || session.diveState.activeGasId || 'EAN32');
  const tank = session.diveState.tanks?.[gasId];
  if (!tank) return { ok: false, reason: 'no-tank' };

  const available = Math.max(0, Math.floor((tank.bar || 0) - BUDDY_WHIP_MIN_DONOR_RESERVE_BAR));
  if (available < 8) {
    callbacks.onToast?.('⚠️ Air reserve too low to share safely (keeping 55b floor).', 2.2);
    return { ok: false, reason: 'low-reserve' };
  }

  const peerBar = Number.isFinite(targetPeer.activeBar) ? targetPeer.activeBar : 100;
  const peerNeed = Math.max(15, Math.min(BUDDY_WHIP_MAX_TRANSFER_BAR, Math.round(195 - peerBar)));
  const plannedBar = Math.min(available, peerNeed, BUDDY_WHIP_MAX_TRANSFER_BAR);
  const isLifesaver = peerBar <= BUDDY_LIFESAVER_THRESHOLD_BAR;

  session.buddyWhipShare = {
    active: true,
    peerId: targetPeer.id || '',
    peerName: targetPeer.name || 'Buddy',
    isAiBuddy: Boolean(targetPeer.isAiBuddy),
    gasId,
    plannedBar,
    transferredBar: 0,
    unsentNetBar: 0,
    isLifesaver,
    elapsedSec: 0,
    fromSelf: true,
    toX: targetPeer.x,
    toY: targetPeer.y,
  };

  callbacks.onStageEqualize?.('start', { isBuddy: true });
  callbacks.onToast?.(
    isLifesaver
      ? `🛟 LIFESAVER WHIP-HOSE connected to ${targetPeer.name || 'Buddy'} — streaming Air!`
      : `🫧 Pressurized whip-hose linked to ${targetPeer.name || 'Buddy'} — streaming Air...`,
    2.4
  );
  return { ok: true, plannedBar, isLifesaver, gasId };
}

/**
 * Step active Buddy Whip-Hose equalization each simulation tick.
 */
export function stepBuddyWhipShare(session, dt, peers = [], callbacks = {}) {
  const ws = session?.buddyWhipShare;
  if (!ws || !ws.active || dt <= 0) return null;
  if (!session.diveState?.alive || session.endedState) {
    ws.active = false;
    return null;
  }

  const peer = (Array.isArray(peers) ? peers : []).find((p) => p && p.id === ws.peerId);
  if (!peer || peer.alive === false || peer.surfaced) {
    return _finishBuddyWhipShare(session, 'lost-peer', callbacks);
  }
  ws.toX = peer.x;
  ws.toY = peer.y;
  const dist = Math.hypot(peer.x - session.diver.x, peer.y - session.diver.y);
  if (dist > BUDDY_WHIP_MAX_RANGE_M) {
    return _finishBuddyWhipShare(session, 'out-of-range', callbacks);
  }

  ws.elapsedSec += dt;
  const remaining = Math.max(0, ws.plannedBar - ws.transferredBar);
  if (remaining <= 0.25) {
    return _finishBuddyWhipShare(session, 'complete', callbacks);
  }

  const tank = session.diveState.tanks?.[ws.gasId];
  const donorAvail = Math.max(0, (tank?.bar || 0) - BUDDY_WHIP_MIN_DONOR_RESERVE_BAR);
  if (donorAvail <= 0.4) {
    return _finishBuddyWhipShare(session, 'reserve-floor', callbacks);
  }

  const buildEqMult = session.playstyleBuild?.perks?.equalizeSpeedMult || 1.0;
  const stepBar = Math.min(remaining, donorAvail, BUDDY_WHIP_RATE_BAR_PER_SEC * buildEqMult * dt);
  if (stepBar > 0.05) {
    // Donate fractional pressure smoothly from donor tank
    const mix = session.diveState.mixes?.[ws.gasId];
    const vol = mix?.tankVolumeL || 11.1;
    tank.bar = Math.max(BUDDY_WHIP_MIN_DONOR_RESERVE_BAR, (tank.bar || 0) - stepBar);
    tank.litersRemaining = Math.max(0, tank.bar * vol);
    mirrorUnifiedAirTanks(session, ws.gasId);

    ws.transferredBar += stepBar;
    ws.unsentNetBar += stepBar;
    callbacks.onStageEqualize?.('tick', { isBuddy: true });

    // Deliver discrete >= 8 bar packets smoothly over LAN / to AI buddy so remote gauge climbs live!
    if (ws.unsentNetBar >= 8 || ws.plannedBar - ws.transferredBar <= 0.25) {
      const chunk = Math.round(ws.unsentNetBar);
      if (chunk > 0) {
        ws.unsentNetBar -= chunk;
        callbacks.onBuddyAirChunk?.({
          peer,
          peerId: ws.peerId,
          gasId: ws.gasId,
          amountBar: chunk,
          isLifesaver: ws.isLifesaver,
        });
      }
    }
  }

  if (ws.plannedBar - ws.transferredBar <= 0.25) {
    return _finishBuddyWhipShare(session, 'complete', callbacks);
  }
  return ws;
}

function _finishBuddyWhipShare(session, reason, callbacks = {}) {
  const ws = session?.buddyWhipShare;
  if (!ws) return null;
  ws.active = false;
  const total = Math.round(ws.transferredBar);
  // Flush any leftover sub-chunk bar cleanly
  const remChunk = Math.round(ws.unsentNetBar || 0);
  if (remChunk > 0) {
    ws.unsentNetBar = 0;
    callbacks.onBuddyAirChunk?.({
      peerId: ws.peerId,
      gasId: ws.gasId,
      amountBar: remChunk,
      isLifesaver: ws.isLifesaver,
    });
  }

  let lifesaverTriggered = false;
  if (ws.isLifesaver && total >= 12) {
    lifesaverTriggered = true;
    session.steadyLungsTimer = Math.max(session.steadyLungsTimer || 0, BUDDY_LIFESAVER_STEADY_SEC);
    if (session.duoSynergy) {
      session.duoSynergy.duoBonusScore = (session.duoSynergy.duoBonusScore || 0) + BUDDY_LIFESAVER_BONUS_PTS;
    }
    if (session.runStats) session.runStats.lifesaverShares = (session.runStats.lifesaverShares || 0) + 1;
    callbacks.onLifesaverAirShare?.(true);
    callbacks.onToast?.(
      `✨ LIFESAVER! Equalized +${total}b Air to ${ws.peerName} — Steady Lungs & +${BUDDY_LIFESAVER_BONUS_PTS} pts!`,
      3.4
    );
  } else if (total > 0) {
    callbacks.onLifesaverAirShare?.(false);
    callbacks.onToast?.(
      reason === 'out-of-range'
        ? `🫧 Whip-hose uncoupled cleanly (+${total}b Air shared with ${ws.peerName})`
        : `🫧 Equalized +${total}b Air with ${ws.peerName}!`,
      2.6
    );
  }
  return { finished: true, reason, totalBar: total, lifesaverTriggered };
}

/**
 * Apply incoming Air from a buddy (including Unified-Air tank mirroring + Lifesaver Steady Lungs!).
 */
export function applyIncomingBuddyAir(session, { gasId = 'EAN32', amountBar = 0, fromName = 'Buddy' } = {}, callbacks = {}) {
  if (!session?.diveState || amountBar <= 0) return { added: 0, isLifesaver: false };
  const targetGasId = session.autoRegulateGas ? (session.diveState.activeGasId || 'EAN32') : gasId;
  const prevBar = session.diveState.tanks?.[targetGasId]?.bar ?? 200;
  const isLifesaver = prevBar <= BUDDY_LIFESAVER_THRESHOLD_BAR;
  const added = receiveGasIntoState(session.diveState, targetGasId, amountBar);
  if (added > 0) {
    mirrorUnifiedAirTanks(session, targetGasId);
    if (isLifesaver) {
      session.steadyLungsTimer = Math.max(session.steadyLungsTimer || 0, BUDDY_LIFESAVER_STEADY_SEC);
    }
    callbacks.onLifesaverAirShare?.(isLifesaver);
  }
  return { added, isLifesaver, fromName, targetGasId };
}

/**
 * Render the live pressurized whip-hose stream between donor and buddy with flowing pressure beads.
 */
export function drawBuddyWhipShareOverlay(ctx, whipShare, diver, toScreenX, toScreenY, scale, timeSec) {
  if (!ctx || !whipShare?.active || !diver) return;
  const x1 = toScreenX(diver.x);
  const y1 = toScreenY(diver.y);
  const x2 = toScreenX(whipShare.toX);
  const y2 = toScreenY(whipShare.toY);
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5 + Math.max(10, scale * 0.65);

  ctx.save();
  // Outer pressurized hose sheath
  ctx.strokeStyle = whipShare.isLifesaver ? 'rgba(251, 191, 36, 0.85)' : 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = Math.max(2.6, scale * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  // Flowing high-pressure gas beads traveling from donor -> buddy
  for (let i = 0; i < 4; i++) {
    const t = ((timeSec * 1.45 + i * 0.25) % 1);
    const inv = 1 - t;
    const bx = inv * inv * x1 + 2 * inv * t * midX + t * t * x2;
    const by = inv * inv * y1 + 2 * inv * t * midY + t * t * y2;
    ctx.fillStyle = whipShare.isLifesaver ? '#fef08a' : '#e0f2fe';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(2.4, scale * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }

  // Clean floating equalization pill
  ctx.fillStyle = whipShare.isLifesaver ? '#fde047' : '#bae6fd';
  ctx.font = `800 ${Math.max(10, Math.round(scale * 0.28))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  const label = whipShare.isLifesaver
    ? `✨ LIFESAVER +${Math.round(whipShare.transferredBar)}b`
    : `🫧 AIR SHARE +${Math.round(whipShare.transferredBar)}b`;
  ctx.fillText(label, midX, midY - scale * 0.28);
  ctx.restore();
}
