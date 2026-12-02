/**
 * Modular Expedition Campaigns Modal & Debrief UI Helpers (extracted from main.js in v308).
 */

import { escapeHtml } from '../util/common.js';
import { getLevelById, LEVELS } from '../levels/index.js';
import { computeCertifications } from '../game/logbookModel.js';
import { computeUnlockedLevelIds } from '../game/levelProgression.js';
import {
  EXPEDITION_CAMPAIGNS,
  getExpeditionCampaignById,
  createCampaignRunState,
} from '../game/expeditionCampaigns.js';

export function loadGhostTrack(levelId) {
  if (!levelId) return null;
  try {
    const raw = localStorage.getItem(`caveDiverGhost_${levelId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length >= 2 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGhostTrack(levelId, track) {
  if (!levelId || !Array.isArray(track) || track.length < 2) return;
  try {
    localStorage.setItem(`caveDiverGhost_${levelId}`, JSON.stringify(track.slice(0, 1200)));
  } catch {}
}

export function formatRunClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatActionLabelHtml(rawLabel) {
  const safe = escapeHtml(String(rawLabel || ''));
  return safe.replace(/\s*(\[[A-Z0-9 /]+\])$/i, ' <span class="kbd-hint">$1</span>');
}

export function createCelebrationConfettiParticles() {
  const palette = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#fb923c', '#ffffff'];
  const out = [];
  for (let i = 0; i < 65; i++) {
    const isBubble = i % 3 === 0;
    out.push({
      x: 0.08 + Math.random() * 0.84,
      y: isBubble ? 0.92 + Math.random() * 0.18 : 0.15 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.22,
      vy: isBubble ? -(0.18 + Math.random() * 0.22) : -(0.28 + Math.random() * 0.34),
      gravity: isBubble ? -0.02 : 0.38,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 6,
      size: isBubble ? 4 + Math.random() * 6 : 6 + Math.random() * 6,
      color: palette[i % palette.length],
      shape: isBubble ? 'bubble' : 'confetti',
      life: 4.5 + Math.random() * 2.5,
      maxLife: 7.0,
    });
  }
  return out;
}

export function renderDebriefCertificationsView(el, logbook, levels) {
  if (!el) return;
  const info = computeCertifications(logbook, levels);
  if (info.earned.length === 0 && !info.next) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  let html = '';
  for (const c of info.earned) {
    html += `<span class="cert-pill" title="${escapeHtml(c.requirement)}">${c.icon} ${escapeHtml(c.title)}</span>`;
  }
  if (info.next) {
    const pTxt = info.next.progressText ? ` · ${info.next.progressText}` : '';
    html += `<span class="cert-pill locked" title="${escapeHtml(info.next.requirement)}">🔒 Next: ${escapeHtml(info.next.title)} (${escapeHtml(info.next.requirement)}${escapeHtml(pTxt)})</span>`;
  }
  el.innerHTML = html;
}

export function createCampaignsController({
  loadCareerLogbook,
  setHomeMenuOpen,
  selectAndLoadLevel,
  launchOpenCoopDive,
  showToast,
  onCampaignStarted,
} = {}) {
  const campaignsModal = document.getElementById('campaigns-modal');
  const btnOpenCampaigns = document.getElementById('btn-open-campaigns');
  const btnCampaignsClose = document.getElementById('btn-campaigns-close');
  const campaignsGridEl = document.getElementById('campaigns-grid');

  function renderCampaignsModal() {
    if (!campaignsGridEl) return;
    const book = loadCareerLogbook();
    const { unlockedIds } = computeUnlockedLevelIds(book, LEVELS);
    const clearedSet = new Set(Array.isArray(book.completedCampaigns) ? book.completedCampaigns : []);
    campaignsGridEl.innerHTML = '';
    for (const camp of EXPEDITION_CAMPAIGNS) {
      const isCleared = clearedSet.has(camp.id);
      const firstLegUnlocked = unlockedIds.has(camp.legs[0]);
      const card = document.createElement('div');
      card.className = `campaign-arc-card${isCleared ? ' cleared' : ''}${firstLegUnlocked ? '' : ' locked'}`;
      const legLines = camp.legs
        .map((lid, idx) => {
          const lv = getLevelById(lid);
          const lockMark = unlockedIds.has(lid) ? '' : ' 🔒';
          return `<div>Leg ${idx + 1}: ${lv ? `${lv.name} (${lv.maxDepthM || lv.targetDepthM || '?'}m)` : lid}${lockMark}</div>`;
        })
        .join('');
      const rewardHtml = camp.reward
        ? `<div class="campaign-reward-strip${isCleared ? ' unlocked' : ''}"><span>${isCleared ? '✓ Unlocked:' : '🎁 Reward:'} ${escapeHtml(camp.reward.label)}</span></div>`
        : '';
      const firstLv = getLevelById(camp.legs[0]);
      const btnLabel = !firstLegUnlocked
        ? `🔒 Unlock ${firstLv?.name || 'Leg 1'} first`
        : isCleared
          ? '↺ REPLAY EXPEDITION'
          : '🚀 START EXPEDITION';
      card.innerHTML = `
        <div class="campaign-arc-head">
          <span class="campaign-arc-title">${camp.icon} ${camp.name}</span>
          ${isCleared ? `<span class="campaign-patch-badge">🏅 ${camp.patchName}</span>` : `<span class="campaign-patch-badge" style="opacity:0.65">3 Dives</span>`}
        </div>
        <p class="campaign-arc-desc">${camp.desc}</p>
        ${rewardHtml}
        <div class="campaign-legs-list">${legLines}</div>
        <button class="btn primary tiny" type="button" data-start-campaign="${camp.id}" ${firstLegUnlocked ? '' : 'disabled'}>${escapeHtml(btnLabel)}</button>
      `;
      campaignsGridEl.appendChild(card);
    }
  }

  function openCampaignsModal() {
    if (!campaignsModal) return;
    if (typeof setHomeMenuOpen === 'function') setHomeMenuOpen(false);
    renderCampaignsModal();
    campaignsModal.hidden = false;
  }

  function closeCampaignsModal() {
    if (campaignsModal) campaignsModal.hidden = true;
  }

  async function startExpeditionCampaign(campaignId) {
    const run = createCampaignRunState(campaignId);
    const camp = getExpeditionCampaignById(campaignId);
    if (!run || !camp) return;
    const book = loadCareerLogbook();
    const { unlockedIds } = computeUnlockedLevelIds(book, LEVELS);
    const firstLegId = camp.legs[0];
    if (!unlockedIds.has(firstLegId)) {
      const lv = getLevelById(firstLegId);
      showToast?.(`🔒 Unlock ${lv?.name || 'Leg 1'} in the campaign before starting ${camp.name}.`, 3.4);
      return;
    }
    onCampaignStarted?.(run);
    closeCampaignsModal();
    await selectAndLoadLevel(firstLegId);
    launchOpenCoopDive();
    showToast?.(`${camp.icon} ${camp.name} — Leg 1/3 launched!`, 3.4);
  }

  btnOpenCampaigns?.addEventListener('click', openCampaignsModal);
  btnCampaignsClose?.addEventListener('click', closeCampaignsModal);
  campaignsModal?.addEventListener('click', (e) => {
    if (e.target === campaignsModal) closeCampaignsModal();
  });
  campaignsGridEl?.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('[data-start-campaign]');
    if (!btn) return;
    const cid = btn.getAttribute('data-start-campaign');
    if (cid) startExpeditionCampaign(cid);
  });

  return {
    campaignsModal,
    renderCampaignsModal,
    openCampaignsModal,
    closeCampaignsModal,
    startExpeditionCampaign,
  };
}
