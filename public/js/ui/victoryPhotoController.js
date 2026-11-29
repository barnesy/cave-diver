/**
 * Post-Dive Topside Victory Photo Booth & Emote Dance Floor Controller (v322).
 *
 * Delegates rendering to `victoryStageRenderer.js` for true graphical parity with the
 * live topside world (`skyBackdropImg`, biome hangouts/boats, hyper-real open treasure
 * chests, beat-synced Boombox & string lights, Scuba Gear Rack, SMB buoy, party raft,
 * custom Player Avatar with live Mood expression, Squad & Crowd choreography) and wires
 * the interactive Victory Photo Booth controls + stamped Expedition Polaroid PNG export.
 */

import { POPULAR_DANCE_MOVES } from '../game/renderers/topsidePeopleRenderer.js';
import {
  renderVictoryPhotoFrame,
  renderVictoryPolaroidCard,
  buildVictoryDiveHighlights,
  resolveVictoryChestSpriteKey,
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
};

export const VICTORY_DANCE_MOVES = Object.freeze([
  { id: 'kpop-hip-sway', icon: '✨', label: 'K-Pop Sway' },
  { id: 'kpop-point', icon: '💜', label: 'K-Pop Point' },
  { id: 'tiktok-wave', icon: '🌊', label: 'TikTok Wave' },
  { id: 'tiktok-hip-dip', icon: '🔥', label: 'Hip Dip' },
  { id: 'twerk', icon: '🍑', label: 'Twerk' },
  { id: 'floss', icon: '⚡', label: 'Floss' },
  { id: 'disco', icon: '🕺', label: 'Disco' },
  { id: 'salsa', icon: '💃', label: 'Salsa' },
  { id: 'dab', icon: '😎', label: 'Dab' },
  { id: 'running-man', icon: '👟', label: 'Run Man' },
  { id: 'body-roll', icon: '🌀', label: 'Body Roll' },
  { id: 'ymca', icon: '🙌', label: 'YMCA' },
  { id: 'moonwalk', icon: '🌙', label: 'Moonwalk' },
  { id: 'shuffle', icon: '⚡', label: 'Shuffle' },
  { id: 'robot', icon: '🤖', label: 'Robot' },
  { id: 'hula', icon: '🌺', label: 'Hula' },
  { id: 'macarena', icon: '🎵', label: 'Macarena' },
  { id: 'air-guitar', icon: '🎸', label: 'Air Guitar' },
]);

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
 * Interactive DOM controller for the Post-Dive Topside Victory Photo Booth (v322).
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
  const ctx = canvasEl?.getContext?.('2d') || null;

  let rafId = 0;
  let startMs = 0;
  let activeState = null;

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
      return `<button type="button" class="victory-dance-pill${act}" data-victory-dance="${m.id}" aria-pressed="${act ? 'true' : 'false'}">${m.icon} ${m.label}</button>`;
    }).join('');
    if (syncBtnEl) {
      const synced = activeState.syncCrowd !== false;
      syncBtnEl.classList.toggle('active', synced);
      syncBtnEl.setAttribute('aria-pressed', synced ? 'true' : 'false');
    }
  }

  dancesEl?.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('[data-victory-dance]');
    if (!btn || !activeState) return;
    const move = btn.getAttribute('data-victory-dance');
    if (!move || !POPULAR_DANCE_MOVES.includes(move)) return;
    activeState.danceMove = move;
    activeState.burstAt = (performance.now() - startMs) * 0.001;
    renderDanceButtons();
    onPlayCheerSfx?.(0.45);
  });

  syncBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    activeState.syncCrowd = !(activeState.syncCrowd !== false);
    activeState.burstAt = (performance.now() - startMs) * 0.001;
    renderDanceButtons();
    onPlayCheerSfx?.(0.6);
    showToast?.(activeState.syncCrowd ? '🔥 Crowd synced to your dance move!' : '💃 Crowd freestyling!', 1.8);
  });

  cheerBtnEl?.addEventListener('click', () => {
    if (!activeState) return;
    activeState.burstAt = (performance.now() - startMs) * 0.001;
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
    const t = (performance.now() - startMs) * 0.001;
    triggerSquadHighFive(t);
    activeState.burstAt = t;
    onPlayCheerSfx?.(0.85);
    showToast?.('🙌 Squad High-Five!', 1.6);
  });

  volleyBtnEl?.addEventListener('click', () => {
    const t = (performance.now() - startMs) * 0.001;
    if (isBeachBallVolleyActive()) {
      stopBeachBallVolley();
      showToast?.('🏐 Beach Ball Volley paused', 1.4);
    } else {
      startBeachBallVolley(t);
      showToast?.('🏐 Beach Ball Volley ON — tap photo to spike!', 2.0);
    }
    syncToolbarButtons();
  });

  // Tap victory canvas to spike the beach ball when volley is live (or cheer burst otherwise!)
  canvasEl?.addEventListener('click', (e) => {
    if (!activeState) return;
    const t = (performance.now() - startMs) * 0.001;
    if (isBeachBallVolleyActive()) {
      const rect = canvasEl.getBoundingClientRect();
      const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
      spikeBeachBall(relX < 0.5 ? 1 : -1, t);
      onPlayCheerSfx?.(0.35);
    } else {
      activeState.burstAt = t;
      onPlayCheerSfx?.(0.5);
    }
  });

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
    const t = (nowMs - startMs) * 0.001;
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
    const defaultMove = opts.danceMove || getHomeDockAvatarDance() || 'kpop-hip-sway';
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
      danceMove: POPULAR_DANCE_MOVES.includes(defaultMove) ? defaultMove : 'kpop-hip-sway',
      mood: opts.mood || 'hyped',
      syncCrowd: true,
      burstAt: 0,
    };
    wrapEl.hidden = false;
    startMs = performance.now();
    syncToolbarButtons();
    renderDiveStoryStrip();
    renderDanceButtons();
    renderVictoryPhotoFrame(ctx, canvasEl.width, canvasEl.height, activeState, 0.05);
    rafId = requestAnimationFrame(tick);
  }

  return { showVictoryPhoto, stopVictoryPhoto };
}
