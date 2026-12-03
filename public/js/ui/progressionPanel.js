/**
 * Visible Diver Rank, Progressive Skill & Site Gear-Power Readiness UI (v333).
 *
 * Surfaces the v332 Progression & Flow systems clearly without adding HUD clutter:
 *  - Home Screen: Compact Diver Rank badge, progress bar to Next Skill, and Rig Gear Power vs. Site Recommendation.
 *  - Debrief Screen: Rank-Up celebration banner (when earned), progress bar, and post-Site-2 Dockside Boss Rumor!
 */

import { escapeHtml } from '../util/common.js';
import { computeRigPerformanceProfile } from '../game/gearStats.js';
import { DEFAULT_RIG_LIVERY } from '../game/rigLivery.js';
import {
  computeSiteGearPowerRecommendation,
  computeRigGearPower,
} from '../game/levelProgression.js';
import {
  computeDiverRankProfile,
  getNextDocksideBossRumor,
} from '../game/progressionSkills.js';
import { classifyPlaystyleBuild } from '../game/playstyleBuilds.js';

const LIVERY_KEY = 'caveDiverLivery_v1';
const RANK_RING_CIRCUMFERENCE = 150.8; // 2 * PI * 24 (matches viewBox 52x52, r=24)
const RANK_RING_COLORS = [
  '#38bdf8', // Rank 1: Open Water
  '#22d3ee', // Rank 2: Reef Specialist
  '#34d399', // Rank 3: Cavern Explorer
  '#a78bfa', // Rank 4: Trimix Tech
  '#fb923c', // Rank 5: Abyssal Pioneer
  '#facc15', // Rank 6: Hadal Master
];

export function syncHomeAvatarRankRing(rank = null) {
  if (typeof document === 'undefined' || !rank) return;
  const rankNum = Math.max(1, Math.min(6, Number(rank.rank) || 1));
  const pct = Math.max(0, Math.min(100, Number(rank.progressPct) || 0));
  const ringColor = RANK_RING_COLORS[rankNum - 1] || RANK_RING_COLORS[0];
  const arcEl = document.getElementById('home-avatar-rank-arc');
  if (arcEl) {
    // Show a subtle minimum arc sliver (4%) when pct is 0 so the ring accent is still readable
    const visualFrac = rank.nextRank ? Math.max(0.04, pct / 100) : 1;
    const offset = Math.round(RANK_RING_CIRCUMFERENCE * (1 - visualFrac) * 100) / 100;
    arcEl.setAttribute('stroke-dashoffset', String(offset));
    arcEl.style.stroke = ringColor;
  }
  const badgeEl = document.getElementById('home-avatar-rank-badge');
  if (badgeEl) {
    badgeEl.textContent = `R${rankNum}`;
    badgeEl.style.borderColor = ringColor;
    badgeEl.style.color = ringColor;
  }
  const menuBtn = document.getElementById('btn-home-menu');
  if (menuBtn) {
    const progTxt = rank.nextRank
      ? `${rank.progressPct}% to Rank ${rank.nextRank.rank}`
      : 'Max Rank';
    const summary = `Rank ${rankNum} · ${rank.title} (${progTxt}) — Open Menu`;
    menuBtn.title = summary;
    menuBtn.setAttribute('aria-label', summary);
  }
}

function _getActiveCallsignLabel() {
  try {
    if (typeof document !== 'undefined') {
      const inp = document.getElementById('input-player-name');
      const v = String(inp?.value || '').trim();
      if (v) return v;
    }
    if (typeof localStorage !== 'undefined') {
      const s = String(localStorage.getItem('caveDiverName') || '').trim();
      if (s) return s;
    }
  } catch {}
  return '';
}

function _loadSavedLiveryFallback() {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_RIG_LIVERY };
    const raw = localStorage.getItem(LIVERY_KEY);
    if (!raw) return { ...DEFAULT_RIG_LIVERY };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_RIG_LIVERY, ...parsed } : { ...DEFAULT_RIG_LIVERY };
  } catch {
    return { ...DEFAULT_RIG_LIVERY };
  }
}

export function computeProgressionSnapshot({
  logbook = null,
  level = null,
  levels = [],
  rigPerf = null,
  livery = null,
} = {}) {
  const rank = computeDiverRankProfile(logbook);
  const idx = Array.isArray(levels) && level?.id ? Math.max(0, levels.findIndex((l) => l && l.id === level.id)) : 0;
  const siteRec = computeSiteGearPowerRecommendation(level, idx);
  const effectivePerf = rigPerf || computeRigPerformanceProfile(livery || _loadSavedLiveryFallback());
  const rigPower = computeRigGearPower(effectivePerf);
  const powerDelta = (rigPower.power || 10) - (siteRec.recommendedPower || 0);

  let readiness = 'ready';
  let readinessLabel = '✓ READY';
  let readinessTone = 'ready';
  if (powerDelta >= 14) {
    readiness = 'overgeared';
    readinessLabel = '✓ STRONG RIG';
    readinessTone = 'ready';
  } else if (powerDelta >= -4) {
    readiness = 'ready';
    readinessLabel = '✓ READY';
    readinessTone = 'ready';
  } else if (powerDelta >= -16) {
    readiness = 'challenge';
    readinessLabel = '⚡ TOUGH · Loot Chests';
    readinessTone = 'warn';
  } else {
    readiness = 'undergeared';
    readinessLabel = '⚠ GEAR UP · Off-Path Chests';
    readinessTone = 'danger';
  }

  const bossRumor = getNextDocksideBossRumor(logbook, levels);
  let nextSite = null;
  if (Array.isArray(levels) && level?.id && idx >= 0 && idx + 1 < levels.length) {
    const nextLvl = levels[idx + 1];
    if (nextLvl?.id) {
      const nextRec = computeSiteGearPowerRecommendation(nextLvl, idx + 1);
      nextSite = {
        index: idx + 1,
        levelNum: idx + 2,
        id: nextLvl.id,
        name: nextLvl.name || `Level ${idx + 2}`,
        maxDepthM: nextRec.maxDepthM,
        tierLabel: nextRec.tierLabel,
        tierIcon: nextRec.tierIcon,
        recommendedPower: nextRec.recommendedPower,
      };
    }
  }

  const build = classifyPlaystyleBuild(effectivePerf);
  return {
    rank,
    build,
    siteIndex: idx,
    siteRec,
    rigPower,
    powerDelta,
    readiness,
    readinessLabel,
    readinessTone,
    bossRumor,
    nextSite,
  };
}

export function renderProgressionReadinessStrip({
  logbook = null,
  level = null,
  levels = [],
  rigPerf = null,
  livery = null,
  hostEl = null,
  debriefEl = null,
  prevRank = null,
  newlyUnlockedLevel = null,
  stealthEvades = 0,
  duoBonusScore = 0,
  doubloonsEarned = 0,
  accolades = [],
  success = false,
  onDiveNextSite = null,
} = {}) {
  const snap = computeProgressionSnapshot({ logbook, level, levels, rigPerf, livery });
  const { rank, siteRec, rigPower, readinessLabel, readinessTone, bossRumor } = snap;

  if (hostEl) {
    syncHomeAvatarRankRing(rank);
    const inMenu = Boolean(hostEl.classList?.contains?.('in-menu'));
    const ringColor = RANK_RING_COLORS[Math.max(0, Math.min(RANK_RING_COLORS.length - 1, (rank.rank || 1) - 1))];
    const bossAlt = rank.nextRank?.reqBosses > 0 ? ` or ${rank.bossesClaimed || 0}/${rank.nextRank.reqBosses} bosses` : '';
    const nextText = rank.nextRank
      ? `Next: ${rank.nextRank.icon} ${escapeHtml(rank.nextRank.skillName)} (${rank.clearedCount}/${rank.nextRank.reqClears} clears${bossAlt})`
      : `👑 Max Rank · ${escapeHtml(rank.skillName)}`;
    const callsign = inMenu ? _getActiveCallsignLabel() : '';
    const profileRowHtml =
      inMenu && callsign
        ? `<div class="rrs-profile-row"><strong class="rrs-profile-name">${escapeHtml(callsign)}</strong><span class="rrs-profile-pct" style="color:${ringColor}">${rank.nextRank ? `${rank.progressPct}%` : 'MAX'}</span></div>`
        : '';
    const skillDescHtml =
      inMenu && rank.skillDesc
        ? `<div class="rrs-skill-desc">${escapeHtml(rank.skillDesc)}</div>`
        : '';
    const fillStyle = inMenu
      ? `width:${Math.max(rank.nextRank ? 4 : 100, rank.progressPct)}%;background:${ringColor}`
      : `width:${rank.progressPct}%`;
    hostEl.innerHTML =
      `<div class="rrs-col rrs-rank">` +
        profileRowHtml +
        `<div class="rrs-top">` +
          `<span class="rrs-rank-badge" style="${inMenu ? `border-color:${ringColor};color:${ringColor}` : ''}">${rank.icon} Rank ${rank.rank} · ${escapeHtml(rank.title)}</span>` +
          `<span class="rrs-skill-active" title="${escapeHtml(rank.skillDesc)}">${escapeHtml(rank.skillName)}</span>` +
        `</div>` +
        skillDescHtml +
        `<div class="rrs-bar-row">` +
          `<div class="rrs-bar-track"><div class="rrs-bar-fill" style="${fillStyle}"></div></div>` +
          `<span class="rrs-next-label">${nextText}</span>` +
        `</div>` +
      `</div>` +
      `<div class="rrs-col rrs-power">` +
        `<div class="rrs-power-row">` +
          `<span class="rrs-power-val">⚡ Rig <strong>${rigPower.power}</strong> <small>vs ${escapeHtml(siteRec.tierLabel.split('·')[0].trim())} · ${siteRec.recommendedPower}</small></span>` +
          `<span class="rrs-readiness-pill tone-${readinessTone}">${readinessLabel}</span>` +
        `</div>` +
      `</div>`;
    hostEl.hidden = false;
  }

  if (debriefEl) {
    const rankedUp = Number.isFinite(Number(prevRank)) && rank.rank > Number(prevRank);
    const nextText = rank.nextRank
      ? `Next Rank: ${rank.nextRank.icon} ${escapeHtml(rank.nextRank.title)} — ${escapeHtml(rank.nextRank.skillName)} (${rank.clearedCount}/${rank.nextRank.reqClears} sites)`
      : `👑 Hadal Master Achieved — All Diver Skills Unlocked`;
    const highlightChips = [];
    if (doubloonsEarned > 0) highlightChips.push(`<span class="rrs-chip doubloons">🪙 +${Math.round(doubloonsEarned)} Doubloons</span>`);
    if (stealthEvades > 0) highlightChips.push(`<span class="rrs-chip stealth">🕶️ ${stealthEvades} Stealth Evade${stealthEvades > 1 ? 's' : ''}</span>`);
    if (duoBonusScore > 0) highlightChips.push(`<span class="rrs-chip duo">✨ +${duoBonusScore} Duo Synergy</span>`);
    const accoladesHtml =
      Array.isArray(accolades) && accolades.length > 0
        ? `<div class="rrs-accolades-row">` +
            accolades
              .map(
                (a) =>
                  `<div class="rrs-accolade-badge tone-${escapeHtml(a.tone || 'cyan')}" title="${escapeHtml(a.detail || '')}">` +
                    `<span class="rrs-acc-icon">${a.icon || '🏅'}</span>` +
                    `<span class="rrs-acc-copy"><strong>${escapeHtml(a.label || '')}</strong><small>${escapeHtml(a.detail || '')}</small></span>` +
                  `</div>`
              )
              .join('') +
          `</div>`
        : '';
    const unlockIdx = newlyUnlockedLevel
      ? Math.max(0, (Array.isArray(levels) ? levels : []).findIndex((l) => l.id === newlyUnlockedLevel.id))
      : -1;
    const unlockBannerHtml = newlyUnlockedLevel
      ? `<div class="rrs-unlock-banner">` +
          `<span class="rrs-unlock-tag">🔓 SITE UNLOCKED</span>` +
          `<strong class="rrs-unlock-name">L${unlockIdx + 1} · ${escapeHtml(newlyUnlockedLevel.name || newlyUnlockedLevel.id)}</strong>` +
        `</div>`
      : '';
    const rumorHtml = bossRumor
      ? `<div class="rrs-rumor">${escapeHtml(bossRumor.hint)}</div>`
      : '';
    debriefEl.innerHTML =
      unlockBannerHtml +
      `<div class="rrs-debrief-head ${rankedUp ? 'ranked-up' : ''}">` +
        `<span class="rrs-rank-badge">${rank.icon} ${rankedUp ? 'RANK UP! ' : ''}Rank ${rank.rank} · ${escapeHtml(rank.title)}</span>` +
        (highlightChips.length > 0 ? `<span class="rrs-chips">${highlightChips.join('')}</span>` : '') +
      `</div>` +
      `<div class="rrs-bar-row">` +
        `<div class="rrs-bar-track"><div class="rrs-bar-fill" style="width:${rank.progressPct}%"></div></div>` +
        `<span class="rrs-next-label">${nextText}</span>` +
      `</div>` +
      accoladesHtml +
      rumorHtml;
    debriefEl.hidden = false;
  }

  return snap;
}
