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
  stealthEvades = 0,
  duoBonusScore = 0,
  accolades = [],
  success = false,
  onDiveNextSite = null,
} = {}) {
  const snap = computeProgressionSnapshot({ logbook, level, levels, rigPerf, livery });
  const { rank, build, siteRec, rigPower, readinessLabel, readinessTone, bossRumor, nextSite } = snap;

  if (hostEl) {
    const nextText = rank.nextRank
      ? `Next: ${rank.nextRank.icon} ${escapeHtml(rank.nextRank.skillName)} (${rank.clearedCount}/${rank.nextRank.reqClears} clears)`
      : `👑 Max Rank · ${escapeHtml(rank.skillName)}`;
    hostEl.innerHTML =
      `<div class="rrs-col rrs-rank">` +
        `<div class="rrs-top">` +
          `<span class="rrs-rank-badge">${rank.icon} Rank ${rank.rank} · ${escapeHtml(rank.title)}</span>` +
          `<span class="rrs-skill-active" title="${escapeHtml(rank.skillDesc)}">${escapeHtml(rank.skillName)}</span>` +
        `</div>` +
        `<div class="rrs-bar-row">` +
          `<div class="rrs-bar-track"><div class="rrs-bar-fill" style="width:${rank.progressPct}%"></div></div>` +
          `<span class="rrs-next-label">${nextText}</span>` +
        `</div>` +
      `</div>` +
      `<div class="rrs-col rrs-power">` +
        `<div class="rrs-power-row">` +
          `<span class="rrs-build-pill" style="--bld-col:${escapeHtml(build.color)}" title="${escapeHtml(build.tagline)}">${build.icon} ${escapeHtml(build.name)}</span>` +
          `<span class="rrs-power-val">⚡ Rig <strong>${rigPower.power}</strong> <small>vs ${escapeHtml(siteRec.tierLabel.split('·')[0].trim())} · ${siteRec.recommendedPower}</small></span>` +
          `<span class="rrs-readiness-pill tone-${readinessTone}">${readinessLabel}</span>` +
        `</div>` +
        `<div class="rrs-stealth-tip">${escapeHtml(build.tagline)}</div>` +
      `</div>`;
    hostEl.hidden = false;
  }

  if (debriefEl) {
    const rankedUp = Number.isFinite(Number(prevRank)) && rank.rank > Number(prevRank);
    const nextText = rank.nextRank
      ? `Next Rank: ${rank.nextRank.icon} ${escapeHtml(rank.nextRank.title)} — ${escapeHtml(rank.nextRank.skillName)} (${rank.clearedCount}/${rank.nextRank.reqClears} sites)`
      : `👑 Hadal Master Achieved — All Diver Skills Unlocked`;
    const highlightChips = [];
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
    const rumorHtml = bossRumor
      ? `<div class="rrs-rumor">${escapeHtml(bossRumor.hint)}</div>`
      : '';
    const nextSiteHtml =
      success && nextSite
        ? `<div class="rrs-next-site-card">` +
            `<div class="rrs-next-site-info">` +
              `<strong>🔓 Next Expedition Ready · L${nextSite.levelNum}: ${escapeHtml(nextSite.name)}</strong>` +
              `<small>${nextSite.tierIcon} ${escapeHtml(nextSite.tierLabel)} · ${nextSite.maxDepthM}m · Rec PWR ${nextSite.recommendedPower}</small>` +
            `</div>` +
            `<button type="button" id="btn-rrs-next-site" class="rrs-next-site-btn">🤿 Dive L${nextSite.levelNum} →</button>` +
          `</div>`
        : '';
    debriefEl.innerHTML =
      `<div class="rrs-debrief-head ${rankedUp ? 'ranked-up' : ''}">` +
        `<span class="rrs-rank-badge">${rank.icon} ${rankedUp ? 'RANK UP! ' : ''}Rank ${rank.rank} · ${escapeHtml(rank.title)}</span>` +
        `<span class="rrs-build-pill" style="--bld-col:${escapeHtml(build.color)}">${build.icon} ${escapeHtml(build.name)}</span>` +
        (highlightChips.length > 0 ? `<span class="rrs-chips">${highlightChips.join('')}</span>` : '') +
      `</div>` +
      `<div class="rrs-bar-row">` +
        `<div class="rrs-bar-track"><div class="rrs-bar-fill" style="width:${rank.progressPct}%"></div></div>` +
        `<span class="rrs-next-label">${nextText}</span>` +
      `</div>` +
      accoladesHtml +
      nextSiteHtml +
      rumorHtml;
    if (success && nextSite && typeof onDiveNextSite === 'function') {
      debriefEl.querySelector('#btn-rrs-next-site')?.addEventListener('click', () => onDiveNextSite(nextSite));
    }
    debriefEl.hidden = false;
  }

  return snap;
}
