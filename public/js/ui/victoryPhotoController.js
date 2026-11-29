/**
 * Post-Dive Topside Victory Photo Booth & Interactive Dance Cypher Controller (v324).
 *
 * Delegates rendering & cypher physics to `victoryStageRenderer.js` for true graphical parity
 * with the live topside world + an interactive Victory Dance Floor where players can:
 *  - Strut/glide their dancer live across the pier (Tap/Drag on canvas OR WASD/Arrow keys!)
 *  - Chain move combos (click dance pills, keys 1-6, or ⚡ Freestyle Combo) for escalating streaks
 *  - Fire instant 🌀 360° 2.5D Pirouette Spin Stunts (Space)
 *  - 🎤 Pass the Golden Spotlight to teammates (button, P key, or tap a teammate on stage!)
 *  - Download a stamped Expedition Polaroid PNG & save to Career Logbook
 */

import { POPULAR_DANCE_MOVES, DANCE_CATALOG } from '../game/renderers/topsidePeopleRenderer.js';
import {
  renderVictoryPhotoFrame,
  renderVictoryPolaroidCard,
  buildVictoryDiveHighlights,
  resolveVictoryChestSpriteKey,
  ensureVictoryCypherState,
  stepVictoryCypher,
  moveVictorySpotlightTarget,
  pickVictoryStageTargetAt,
  triggerVictoryComboMove,
  triggerVictorySpinStunt,
  triggerVictoryFreestyleCombo,
  passVictorySpotlight,
} from '../game/renderers/victoryStageRenderer.js';
import {
  getTopsideLightingProfile,
  cycleTopsideTimeOfDay,
  getHomeDockAvatarDance,
  getActivePlayerAvatar,
} from '../game/playerAvatar.js';
import {
  getBoomboxVibe,
  cycleBoomboxVibe,
  triggerSquadHighFive,
  isBeachBallVolleyActive,
  startBeachBallVolley,
  stopBeachBallVolley,
  spikeBeachBall,
} from '../game/beachPartyDock.js';

export {
  renderVictoryPhotoFrame,
  renderVictoryPolaroidCard,
  buildVictoryDiveHighlights,
  resolveVictoryChestSpriteKey,
  ensureVictoryCypherState,
  stepVictoryCypher,
  moveVictorySpotlightTarget,
  pickVictoryStageTargetAt,
  triggerVictoryComboMove,
  triggerVictorySpinStunt,
  triggerVictoryFreestyleCombo,
  passVictorySpotlight,
};

export const VICTORY_DANCE_MOVES = DANCE_CATALOG;

const QUICK_HOTKEY_MOVES = Object.freeze(['gangnam', 'thriller', 'vogue', 'renegade', 'charleston', 'griddy']);

export const VICTORY_MOOD_CYCLE = Object.freeze([
  { id: 'hyped', icon: '🤩', label: 'Hyped' },
  { id: 'bliss', icon: '🥰', label: 'Bliss' },
  { id: 'smile', icon: '😊', label: 'Smile' },
  { id: 'smirk', icon: '😎', label: 'Smirk' },
  { id: 'wink', icon: '😉', label: 'Wink' },
  { id: 'surprised', icon: '😮', label: 'Whoa' },
]);

function _escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function _fmtTime(sec) {
  const total = Math.max(0, Math.round(Number(sec) || 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Interactive DOM controller for the Post-Dive Topside Victory Photo Booth & Dance Cypher (v324).
 */
export function createVictoryPhotoController({
  showToast,
  onSaveToLogbook = null,
  onPlayCheerSfx = null,
  onBoomboxVibeChanged = null,
} = {}) {
  const wrapEl = document.getElementById('debrief-victory-wrap');
  const canvasEl = document.getElementById('debrief-victory-canvas');
  const storyEl = document.getElementById('debrief-victory-story');
  const dancesEl = document.getElementById('debrief-victory-dances');
  const snapBtnEl = document.getElementById('btn-debrief-victory-snap');
  const syncBtnEl = document.getElementById('btn-debrief-victory-sync');
  const cheerBtnEl = document.getElementById('btn-debrief-victory-cheer');
  const lightingBtnEl = document.getElementById('btn-debrief-victory-lighting');
  const vibeBtnEl = document.getElementById('btn-debrief-victory-vibe');
  const moodBtnEl = document.getElementById('btn-debrief-victory-mood');
  const highFiveBtnEl = document.getElementById('btn-debrief-victory-highfive');
  const volleyBtnEl = document.getElementById('btn-debrief-victory-volley');
  const spinBtnEl = document.getElementById('btn-debrief-victory-spin');
  const comboBtnEl = document.getElementById('btn-debrief-victory-combo');
  const passBtnEl = document.getElementById('btn-debrief-victory-pass');
  const cypherStatusEl = document.getElementById('debrief-victory-cypher-status');
  const ctx = canvasEl?.getContext?.('2d') || null;

  let rafId = 0;
  let startMs = 0;
  let lastTickMs = 0;
  let activeState = null;
  let draggingStage = false;
  const heldKeys = new Set();

  function nowStageSec() {
    return (performance.now() - startMs) * 0.001;
  }

  function syncCypherUi() {
    if (!activeState) return;
    const cy = ensureVictoryCypherState(activeState);
    if (passBtnEl && cy && cy.roster.length >= 2) {
      const nextBuddy = cy.roster[(cy.spotlightIdx + 1) % cy.roster.length];
      passBtnEl.textContent = `🎤 Pass to ${String(nextBuddy?.name || 'Buddy').slice(0, 10)}`;
    }
    if (cypherStatusEl && cy) {
      const star = cy.roster[cy.spotlightIdx]?.name || 'You';
      if (cy.comboCount >= 2) {
        const bestStr = cy.comboBest > cy.comboCount ? ` · Best ×${cy.comboBest}` : '';
        cypherStatusEl.textContent = `🎤 ${star} · 🔥 ×${cy.comboCount} COMBO${bestStr}`;
      } else {
        cypherStatusEl.textContent = `🎤 ${star} on Stage · Tap/Drag or WASD to move · 1-6 Combos · Space Spin`;
      }
    }
  }

  function syncToolbarButtons() {
    if (lightingBtnEl) {
      const lp = getTopsideLightingProfile();
      lightingBtnEl.textContent = `${lp.icon} ${lp.label.split(' ')[0]}`;
    }
    if (vibeBtnEl) {
      const vb = getBoomboxVibe();
      vibeBtnEl.textContent = `${vb.icon} ${vb.shortLabel}`;
    }
    if (moodBtnEl && activeState) {
      const cur = VICTORY_MOOD_CYCLE.find((m) => m.id === activeState.mood) || VICTORY_MOOD_CYCLE[0];
      moodBtnEl.textContent = `${cur.icon} ${cur.label}`;
    }
    if (volleyBtnEl) {
      const on = isBeachBallVolleyActive();
      volleyBtnEl.classList.toggle('active', on);
      volleyBtnEl.setAttribute('aria-pressed', on ? 'true' : 'false');
      volleyBtnEl.textContent = on ? '🏐 Volley ON' : '🏐 Volley';
    }
    syncCypherUi();
  }

  function renderDiveStoryStrip() {
    if (!storyEl || !activeState) return;
    const pills = [];
    const depth = Math.round(Number(activeState.maxDepthM) || 0);
    const dur = Number(activeState.diveTimeSec) || 0;
    const mapPct = Math.round(Number(activeState.exploredPct) || 0);
    if (depth > 0) pills.push(`<span class="victory-story-chip chip-meta">📏 ${depth}m Max</span>`);
    if (dur > 0) pills.push(`<span class="victory-story-chip chip-meta">⏱ ${_fmtTime(dur)}</span>`);
    if (mapPct > 0) pills.push(`<span class="victory-story-chip chip-meta">🗺️ ${mapPct}% Explored</span>`);
    const highlights = buildVictoryDiveHighlights(activeState);
    for (let i = 0; i < highlights.length; i++) {
      const h = highlights[i];
      pills.push(`<span class="victory-story-chip chip-${h.accent || 'cyan'}">${h.icon} ${_escapeHtml(h.label)}</span>`);
    }
    const items = Array.isArray(activeState.collectedItems) ? activeState.collectedItems : [];
    if (items.length > 1) {
      const extras = items.slice(1, 3).map((it) => it?.name).filter(Boolean);
      for (let i = 0; i < extras.length; i++) {
        pills.push(`<span class="victory-story-chip chip-relic">✨ ${_escapeHtml(extras[i])}</span>`);
      }
    }
    storyEl.innerHTML = pills.join('');
    storyEl.hidden = pills.length === 0;
  }

  function renderDanceButtons() {
    if (!dancesEl || !activeState) return;
    dancesEl.innerHTML = VICTORY_DANCE_MOVES.map((m) => {
      const act = activeState.danceMove === m.id ? ' active' : '';
      const seq = m.category === 'sequence' ? ' is-sequence' : '';
      return `<button type="button" class="victory-dance-pill${seq}${act}" data-victory-dance="${m.id}" aria-pressed="${act ? 'true' : 'false'}" title="${m.label} (${m.beats || 8}-count routine)">${m.icon} ${m.label}</button>`;
    }).join('');
    if (syncBtnEl) {
      const synced = activeState.syncCrowd !== false;
      syncBtnEl.classList.toggle('active', synced);
      syncBtnEl.setAttribute('aria-pressed', synced ? 'true' : 'false');
    }
  }

  function applyMoveCombo(move) {
    if (!activeState || !POPULAR_DANCE_MOVES.includes(move)) return;
    const t = nowStageSec();
    const cy = triggerVictoryComboMove(activeState, move, t);
    renderDanceButtons();
    syncCypherUi();
    onPlayCheerSfx?.(cy && cy.comboCount >= 3 ? 0.72 : 0.45);
  }

  dancesEl?.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('[data-victory-dance]');
    if (!btn || !activeState) return;
    const move = btn.getAttribute('data-victory-dance');
    if (move) applyMoveCombo(move);
  });

  spinBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    const cy = triggerVictorySpinStunt(activeState, nowStageSec());
    syncCypherUi();
    onPlayCheerSfx?.(0.68);
    if (cy?.callout) showToast?.(cy.callout, 1.4);
  });

  comboBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    const res = triggerVictoryFreestyleCombo(activeState, nowStageSec());
    renderDanceButtons();
    syncCypherUi();
    onPlayCheerSfx?.(0.74);
    if (res?.cypher?.callout) showToast?.(res.cypher.callout, 1.5);
  });

  passBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    const cy = passVictorySpotlight(activeState, nowStageSec());
    renderDanceButtons();
    syncCypherUi();
    onPlayCheerSfx?.(0.82);
    if (cy?.callout) showToast?.(cy.callout, 1.7);
  });

  syncBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    activeState.syncCrowd = !(activeState.syncCrowd !== false);
    activeState.burstAt = nowStageSec();
    renderDanceButtons();
    onPlayCheerSfx?.(0.6);
    showToast?.(activeState.syncCrowd ? '🔥 Crowd synced to your dance move!' : '💃 Crowd freestyling!', 1.8);
  });

  cheerBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    activeState.burstAt = nowStageSec();
    onPlayCheerSfx?.(0.85);
    showToast?.('🎉 Crowd erupts in celebration!', 1.6);
  });

  lightingBtnEl?.addEventListener('click', () => {
    const next = cycleTopsideTimeOfDay();
    syncToolbarButtons();
    showToast?.(`${next.icon} Stage Lighting: ${next.label}`, 1.7);
  });

  vibeBtnEl?.addEventListener('click', () => {
    const next = cycleBoomboxVibe();
    syncToolbarButtons();
    onBoomboxVibeChanged?.(next);
    showToast?.(`${next.icon} Boombox Vibe: ${next.label} (${next.bpm} BPM)`, 1.9);
  });

  moodBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    const idx = VICTORY_MOOD_CYCLE.findIndex((m) => m.id === activeState.mood);
    const next = VICTORY_MOOD_CYCLE[(idx + 1) % VICTORY_MOOD_CYCLE.length];
    activeState.mood = next.id;
    syncToolbarButtons();
    showToast?.(`${next.icon} Victory Expression: ${next.label}`, 1.5);
  });

  highFiveBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    const t = nowStageSec();
    triggerSquadHighFive(t);
    activeState.burstAt = t;
    onPlayCheerSfx?.(0.85);
    showToast?.('🙌 Squad High-Five!', 1.6);
  });

  volleyBtnEl?.addEventListener('click', () => {
    const t = nowStageSec();
    if (isBeachBallVolleyActive()) {
      stopBeachBallVolley();
      showToast?.('🏐 Beach Ball Volley paused', 1.4);
    } else {
      startBeachBallVolley(t);
      showToast?.('🏐 Beach Ball Volley ON — tap sky to spike!', 2.0);
    }
    syncToolbarButtons();
  });

  // Pointer tap/drag on the Victory Stage:
  //  - Tap a teammate -> instant 🎤 Pass Spotlight to that teammate!
  //  - Tap/drag anywhere on the pier -> strut/glide your spotlight dancer live across stage!
  //  - If Volley ON & tapping upper sky -> spike the beach ball!
  function pointerToStage(e) {
    const rect = canvasEl.getBoundingClientRect();
    const xNorm = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const yNorm = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.78;
    const zNorm = Math.max(-1, Math.min(1, ((yNorm - 0.74) / 0.14)));
    return { xNorm, yNorm, zNorm };
  }

  canvasEl?.addEventListener('pointerdown', (e) => {
    if (!activeState) return;
    const { xNorm, yNorm, zNorm } = pointerToStage(e);
    const t = nowStageSec();
    if (isBeachBallVolleyActive() && yNorm < 0.56) {
      spikeBeachBall(xNorm < 0.5 ? 1 : -1, t);
      onPlayCheerSfx?.(0.35);
      return;
    }
    const tappedBuddyIdx = pickVictoryStageTargetAt(activeState, xNorm);
    if (tappedBuddyIdx >= 0 && yNorm >= 0.48) {
      const cy = passVictorySpotlight(activeState, t, tappedBuddyIdx);
      renderDanceButtons();
      syncCypherUi();
      onPlayCheerSfx?.(0.8);
      if (cy?.callout) showToast?.(cy.callout, 1.6);
      return;
    }
    draggingStage = true;
    try { canvasEl.setPointerCapture?.(e.pointerId); } catch {}
    moveVictorySpotlightTarget(activeState, xNorm, zNorm);
  });

  canvasEl?.addEventListener('pointermove', (e) => {
    if (!draggingStage || !activeState) return;
    const { xNorm, zNorm } = pointerToStage(e);
    moveVictorySpotlightTarget(activeState, xNorm, zNorm);
  });

  const endStageDrag = () => { draggingStage = false; };
  canvasEl?.addEventListener('pointerup', endStageDrag);
  canvasEl?.addEventListener('pointercancel', endStageDrag);

  // Keyboard Arcade Cypher Controls (WASD/Arrows move · Space 360° Spin · P Pass · C Combo · 1-6 Moves!)
  function onKeyDown(e) {
    if (!activeState || !wrapEl || wrapEl.hidden) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'a' || k === 'd' || k === 'w' || k === 's' || k === 'A' || k === 'D' || k === 'W' || k === 'S') {
      heldKeys.add(k.toLowerCase());
      e.preventDefault();
      return;
    }
    if (k === ' ') {
      e.preventDefault();
      triggerVictorySpinStunt(activeState, nowStageSec());
      syncCypherUi();
      onPlayCheerSfx?.(0.68);
      return;
    }
    if (k === 'p' || k === 'P') {
      e.preventDefault();
      passVictorySpotlight(activeState, nowStageSec());
      renderDanceButtons();
      syncCypherUi();
      onPlayCheerSfx?.(0.82);
      return;
    }
    if (k === 'c' || k === 'C') {
      e.preventDefault();
      triggerVictoryFreestyleCombo(activeState, nowStageSec());
      renderDanceButtons();
      syncCypherUi();
      onPlayCheerSfx?.(0.72);
      return;
    }
    if (k >= '1' && k <= '6') {
      const mv = QUICK_HOTKEY_MOVES[Number(k) - 1];
      if (mv) {
        e.preventDefault();
        applyMoveCombo(mv);
      }
    }
  }

  function onKeyUp(e) {
    heldKeys.delete(String(e.key || '').toLowerCase());
  }

  snapBtnEl?.addEventListener('click', () => {
    if (!canvasEl || !activeState) return;
    try {
      const polaroid = renderVictoryPolaroidCard(canvasEl, activeState);
      const exportCanvas = polaroid || canvasEl;
      const pngUrl = exportCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      const slug = String(activeState.level?.id || 'expedition').replace(/[^a-z0-9-_]/gi, '-');
      link.download = `techno-dive-victory-${slug}.png`;
      link.href = pngUrl;
      link.click();
      // Save lightweight JPEG thumbnail directly into Career Logbook Victory Album!
      if (typeof onSaveToLogbook === 'function') {
        let thumbUrl = '';
        try {
          const tc = document.createElement('canvas');
          tc.width = 320;
          tc.height = 138;
          tc.getContext?.('2d')?.drawImage(canvasEl, 0, 0, 320, 138);
          thumbUrl = tc.toDataURL('image/jpeg', 0.74);
        } catch {
          thumbUrl = '';
        }
        onSaveToLogbook({
          id: `vp-${Date.now()}`,
          siteId: activeState.level?.id || 'expedition',
          siteName: activeState.level?.name || 'Expedition Site',
          grade: activeState.grade || 'S',
          score: Math.round(Number(activeState.score) || 0),
          danceMove: activeState.danceMove || 'kpop-hip-sway',
          takenAt: new Date().toISOString().slice(0, 10),
          dataUrl: thumbUrl,
        });
      }
      showToast?.('📸 Expedition Polaroid downloaded & saved to Logbook!', 2.4);
    } catch {
      showToast?.('📸 Victory snapshot ready!', 1.8);
    }
  });

  function tick(nowMs) {
    if (!activeState || !wrapEl || wrapEl.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.004, (nowMs - (lastTickMs || nowMs)) * 0.001));
    lastTickMs = nowMs;
    const t = (nowMs - startMs) * 0.001;
    let mx = 0;
    let my = 0;
    if (heldKeys.has('arrowleft') || heldKeys.has('a')) mx -= 1;
    if (heldKeys.has('arrowright') || heldKeys.has('d')) mx += 1;
    if (heldKeys.has('arrowup') || heldKeys.has('w')) my -= 1;
    if (heldKeys.has('arrowdown') || heldKeys.has('s')) my += 1;
    stepVictoryCypher(activeState, dt, t, (mx || my) ? { x: mx, y: my } : null);
    if (ctx && canvasEl) {
      renderVictoryPhotoFrame(ctx, canvasEl.width, canvasEl.height, activeState, t);
    }
    rafId = requestAnimationFrame(tick);
  }

  function stopVictoryPhoto() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    heldKeys.clear();
    draggingStage = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    }
    activeState = null;
    if (wrapEl) wrapEl.hidden = true;
  }

  function showVictoryPhoto(opts = {}) {
    if (!wrapEl || !canvasEl || !ctx) return;
    if (!opts.success) {
      stopVictoryPhoto();
      return;
    }
    stopVictoryPhoto();
    const defaultMove = opts.danceMove || getHomeDockAvatarDance() || 'gangnam';
    activeState = {
      level: opts.level || null,
      score: opts.score || 0,
      grade: opts.grade || 'S',
      diverName: opts.diverName || 'You',
      livery: opts.livery || null,
      avatar: opts.avatar || getActivePlayerAvatar(),
      squad: Array.isArray(opts.squad) ? opts.squad : [],
      boss: opts.boss || null,
      lootCount: opts.lootCount || 0,
      totalCollectibles: opts.totalCollectibles || opts.level?.collectibles?.length || 0,
      collectedItems: Array.isArray(opts.collectedItems) ? opts.collectedItems : [],
      maxDepthM: opts.maxDepthM || 0,
      diveTimeSec: opts.diveTimeSec || 0,
      exploredPct: opts.exploredPct || 0,
      bodyRecovered: Boolean(opts.bodyRecovered),
      blackBoxRecovered: Boolean(opts.blackBoxRecovered),
      hatchesOpened: opts.hatchesOpened || 0,
      photosTaken: opts.photosTaken || 0,
      techGear: opts.techGear || null,
      smbDeployed: Boolean(opts.smbDeployed),
      weatherId: opts.weatherId || '',
      skyBackdropImg: opts.skyBackdropImg || null,
      danceMove: POPULAR_DANCE_MOVES.includes(defaultMove) ? defaultMove : 'gangnam',
      mood: opts.mood || 'hyped',
      syncCrowd: true,
      burstAt: 0,
    };
    ensureVictoryCypherState(activeState);
    wrapEl.hidden = false;
    startMs = performance.now();
    lastTickMs = startMs;
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
    }
    syncToolbarButtons();
    renderDiveStoryStrip();
    renderDanceButtons();
    renderVictoryPhotoFrame(ctx, canvasEl.width, canvasEl.height, activeState, 0.05);
    rafId = requestAnimationFrame(tick);
  }

  return { showVictoryPhoto, stopVictoryPhoto };
}
