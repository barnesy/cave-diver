/**
 * Progressive Site Unlocking & Expedition Power Curve (v327).
 *
 * Level 1 (`cenote-el-abismo`) starts unlocked. Clearing site `i` unlocks site `i + 1`.
 * Returning players who have already cleared deeper sites keep everything up through
 * `highestClearedIndex + 1` unlocked seamlessly.
 */

export const GEAR_POWER_TIERS = Object.freeze([
  Object.freeze({ tier: 1, label: 'Tier I · Cenote', minPower: 0, color: '#38bdf8', icon: '🤿' }),
  Object.freeze({ tier: 2, label: 'Tier II · Reef & Cavern', minPower: 22, color: '#34d399', icon: '🧭' }),
  Object.freeze({ tier: 3, label: 'Tier III · Deep Sump', minPower: 46, color: '#a78bfa', icon: '🔱' }),
  Object.freeze({ tier: 4, label: 'Tier IV · Abyssal Vanguard', minPower: 72, color: '#fbbf24', icon: '⚡' }),
  Object.freeze({ tier: 5, label: 'Tier V · Hadal Apex', minPower: 96, color: '#f472b6', icon: '👑' }),
]);

/**
 * Determine which campaign levels are unlocked based on the player's Career Logbook.
 */
export function computeUnlockedLevelIds(logbook = null, levels = []) {
  const list = Array.isArray(levels) ? levels : [];
  const unlockedIds = new Set();
  const completedIds = new Set();

  if (list.length === 0) {
    return { unlockedIds, completedIds, highestUnlockedIdx: 0, nextUnlockLevel: null, progressPct: 100 };
  }

  // Gather all cleared site IDs from Career Logbook (cleared, siteBest, completedSites, or runs)
  const clearedMap = logbook?.cleared && typeof logbook.cleared === 'object' ? logbook.cleared : {};
  for (const [id, rec] of Object.entries(clearedMap)) {
    if (rec && (rec.score > 0 || rec.clears > 0 || rec.grade || rec.completed || rec === true)) {
      completedIds.add(id);
    }
  }
  const siteBest = logbook?.siteBest && typeof logbook.siteBest === 'object' ? logbook.siteBest : {};
  for (const [id, rec] of Object.entries(siteBest)) {
    if (rec && (rec.bestScore > 0 || rec.clears > 0 || rec.completed)) {
      completedIds.add(id);
    }
  }
  if (Array.isArray(logbook?.completedSites)) {
    for (const id of logbook.completedSites) {
      if (typeof id === 'string' && id) completedIds.add(id);
    }
  }
  if (Array.isArray(logbook?.runs)) {
    for (const r of logbook.runs) {
      if (r && r.success && typeof r.levelId === 'string' && r.levelId) {
        completedIds.add(r.levelId);
      }
    }
  }

  // Site 1 is always unlocked!
  unlockedIds.add(list[0].id);
  let frontierIdx = 0;

  // Walk contiguous campaign frontier: clearing site i unlocks site i + 1
  for (let i = 0; i < list.length; i++) {
    const lvl = list[i];
    if (!lvl?.id) continue;
    if (completedIds.has(lvl.id) && i <= frontierIdx) {
      unlockedIds.add(lvl.id);
      if (i + 1 < list.length && list[i + 1]?.id) {
        unlockedIds.add(list[i + 1].id);
        frontierIdx = Math.max(frontierIdx, i + 1);
      }
    }
  }

  // Co-op Wingman Credit (v332): clearing a higher-tier site with a friend keeps that site
  // unlocked & marked complete AND advances your personal frontier by +1 (without skipping 10 unplayed sites!)
  let coopAheadClears = 0;
  for (let i = 0; i < list.length; i++) {
    const lvl = list[i];
    if (!lvl?.id || !completedIds.has(lvl.id)) continue;
    unlockedIds.add(lvl.id);
    if (i > frontierIdx) coopAheadClears++;
  }
  if (coopAheadClears > 0) {
    const bonusSteps = Math.min(coopAheadClears, list.length - 1 - frontierIdx);
    for (let s = 1; s <= bonusSteps; s++) {
      const idx = frontierIdx + s;
      if (list[idx]?.id) unlockedIds.add(list[idx].id);
    }
    frontierIdx = Math.min(list.length - 1, frontierIdx + bonusSteps);
  }

  const highestUnlockedIdx = frontierIdx;
  const nextUnlockIdx = Math.min(list.length - 1, highestUnlockedIdx + 1);
  const nextUnlockLevel = highestUnlockedIdx + 1 < list.length ? list[nextUnlockIdx] : null;
  const progressPct = Math.round((completedIds.size / Math.max(1, list.length)) * 100);

  return {
    unlockedIds,
    completedIds,
    highestUnlockedIdx,
    nextUnlockLevel,
    progressPct,
    coopAheadClears,
  };
}

export function isLevelUnlocked(levelId, logbook = null, levels = []) {
  if (!levelId) return false;
  const list = Array.isArray(levels) ? levels : [];
  const idx = list.findIndex((l) => l && l.id === levelId);
  if (idx <= 0) return true; // Site 1 or non-campaign special levels (Proving Grounds / Sandbox / Trench)
  const { unlockedIds } = computeUnlockedLevelIds(logbook, list);
  return unlockedIds.has(levelId);
}

export function getUnlockRequirementForLevel(levelId, levels = []) {
  const list = Array.isArray(levels) ? levels : [];
  const idx = list.findIndex((l) => l && l.id === levelId);
  if (idx <= 0) return null;
  const prev = list[idx - 1];
  return prev ? { prevLevelId: prev.id, prevLevelName: prev.name || `Site ${idx}`, prevIndex: idx } : null;
}

/**
 * Derive true maximum dive depth (meters) from explicit metadata or cave segments (v332 fix).
 */
export function resolveLevelMaxDepthM(level) {
  if (!level) return 28;
  const explicit = Number(level.maxDepthM ?? level.maxDepth ?? level.targetDepthM);
  if (Number.isFinite(explicit) && explicit > 5) return Math.round(explicit);
  if (Array.isArray(level.segments) && level.segments.length > 0) {
    let maxY = 18;
    for (let i = 0; i < level.segments.length; i++) {
      const s = level.segments[i];
      if (!s) continue;
      if (s.ay > maxY) maxY = s.ay;
      if (s.by > maxY) maxY = s.by;
    }
    return Math.round(maxY);
  }
  return 28;
}

/**
 * Compute recommended Gear Power & Tier for a dive site + its boss encounter.
 */
export function computeSiteGearPowerRecommendation(level, levelIndex = 0) {
  const idx = Math.max(0, Number(levelIndex) || 0);
  const depthM = Math.max(10, resolveLevelMaxDepthM(level));
  const isWreck = Boolean(level?.isWreck);
  const isUnlined = Array.isArray(level?.guideline) ? level.guideline.length === 0 : Boolean(level?.reelMetersPerDiver > 0);
  const hasBoss = Boolean(level?.hasSecretLair || level?.bossId || idx >= 0);

  // Smooth progressive power curve anchored to true difficulty (depth + unlined + wreck + gentle campaign progression)
  // so shallow lined Tier I-II sites never get inflated to Tier IV-V!
  const depthPower = Math.max(0, (depthM - 24) * 0.42);
  const idxPower = Math.min(40, idx * 1.12);
  const unlinedBonus = isUnlined ? 14 : 0;
  const wreckBonus = isWreck ? 5 : 0;
  const recommendedPower = Math.max(6, Math.round(depthPower + idxPower + unlinedBonus + wreckBonus));

  let tierMeta = GEAR_POWER_TIERS[0];
  for (let i = GEAR_POWER_TIERS.length - 1; i >= 0; i--) {
    if (recommendedPower >= GEAR_POWER_TIERS[i].minPower) {
      tierMeta = GEAR_POWER_TIERS[i];
      break;
    }
  }

  // Boss HP & aggression multiplier scaled cleanly to true depth + campaign progression (0.82x early -> ~1.72x endgame)
  const bossScale = Math.round((0.80 + Math.min(0.45, idx * 0.013) + Math.max(0, (depthM - 30) * 0.0028) + (isUnlined ? 0.06 : 0)) * 100) / 100;

  return {
    recommendedPower,
    maxDepthM: depthM,
    tier: tierMeta.tier,
    tierLabel: tierMeta.label,
    tierColor: tierMeta.color,
    tierIcon: tierMeta.icon,
    bossScale,
    hasBoss,
  };
}

/**
 * Compute player's current Gear Power Rating from their computed rigPerf profile.
 */
export function computeRigGearPower(rigPerf = null) {
  if (!rigPerf || typeof rigPerf !== 'object') return 10;
  const airScore =
    Math.max(0, (rigPerf.bonusStartBar || 0) * 0.55) +
    Math.max(0, (1 - (rigPerf.gasBurnMult || 1)) * 90);
  const harpoonScore =
    Math.max(0, ((rigPerf.spearDamageMult || 1) - 1) * 95) +
    Math.max(0, (1 - (rigPerf.spearFireRateMult || 1)) * 65);
  const defenseScore =
    Math.max(0, (rigPerf.combatMaxHpBonus || 0) * 0.65) +
    Math.max(0, (rigPerf.armorDR || 0) * 85) +
    Math.max(0, (rigPerf.energyShieldMax || 0) * 0.5);
  const mobilityScore =
    Math.max(0, ((rigPerf.swimSpeedMult || 1) - 1) * 85) +
    Math.max(0, ((rigPerf.torchRangeMult || 1) - 1) * 35);
  const setScore = Array.isArray(rigPerf.activeSets) ? rigPerf.activeSets.length * 10 : 0;

  const total = Math.round(10 + airScore + harpoonScore + defenseScore + mobilityScore + setScore);
  let tierMeta = GEAR_POWER_TIERS[0];
  for (let i = GEAR_POWER_TIERS.length - 1; i >= 0; i--) {
    if (total >= GEAR_POWER_TIERS[i].minPower) {
      tierMeta = GEAR_POWER_TIERS[i];
      break;
    }
  }

  return {
    power: total,
    tier: tierMeta.tier,
    tierLabel: tierMeta.label,
    tierColor: tierMeta.color,
    tierIcon: tierMeta.icon,
    airScore: Math.round(airScore),
    harpoonScore: Math.round(harpoonScore),
    defenseScore: Math.round(defenseScore),
    mobilityScore: Math.round(mobilityScore),
  };
}
