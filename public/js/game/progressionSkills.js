/**
 * Progressive Diver Skill Tree, Co-op Wingman Parity & Organic Boss Discovery (v332).
 *
 * Grounded in Flow Channel, Zone of Proximal Development (ZPD), Saw-Tooth Difficulty,
 * and Kishōtenketsu 4-beat pacing:
 *  - Phase 1: Frictionless Co-op Wingman Credit (keeps all loot/trophies + advances personal
 *             unlock frontier by +1 without auto-skipping 10 unplayed sites) + Wingman Draft.
 *  - Phase 2: Site-Tier loot cap helper (`getMaxChestTierForSite`).
 *  - Phase 3: 6-Rank Progressive Diver Skill Ladder (unlocks tangible new perks/techniques
 *             one beat at a time; returning players inherit all earned ranks automatically).
 *  - Phase 4: Diegetic Boss Veil Breadcrumbs (within 16m: violet seam shimmer + low oceanic
 *             thrum), post-Site-2 Dockside Boss Rumor hook, and Co-op Armory Muster!
 */

import { BOSS_BOUNTIES } from './bossBounties.js';

export const DIVER_RANK_SKILLS = Object.freeze([
  Object.freeze({
    rank: 1,
    id: 'open-water',
    title: 'Open Water',
    icon: '🤿',
    reqClears: 0,
    reqBosses: 0,
    skillName: 'Buoyancy & Bailout Trim',
    skillDesc: 'Core swim, torch sweep & Rule-of-Thirds stage equalization.',
    perks: Object.freeze({
      sonarRangeMult: 1.0,
      equalizeSpeedMult: 1.0,
      slipstreamSpeedMult: 1.0,
      overpressureBonusBar: 15,
      threatSenseRangeM: 12,
      gasBurnMult: 1.0,
      spearDamageMult: 1.0,
      scoreBonusMult: 1.0,
    }),
  }),
  Object.freeze({
    rank: 2,
    id: 'cavern-diver',
    title: 'Cavern Diver',
    icon: '📡',
    reqClears: 1,
    reqBosses: 0,
    skillName: 'Active Sonar Echo ([Q])',
    skillDesc: '+18% Sonar sweep reach & echoes hidden off-path chests + hollow seams.',
    perks: Object.freeze({
      sonarRangeMult: 1.18,
      equalizeSpeedMult: 1.05,
      slipstreamSpeedMult: 1.0,
      overpressureBonusBar: 15,
      threatSenseRangeM: 13,
      gasBurnMult: 0.98,
      spearDamageMult: 1.0,
      scoreBonusMult: 1.0,
    }),
  }),
  Object.freeze({
    rank: 3,
    id: 'wreck-tech',
    title: 'Wreck & Tech',
    icon: '⛽',
    reqClears: 3,
    reqBosses: 0,
    skillName: 'Quick-Coupler & Stage Drop ([T])',
    skillDesc: '+25% faster stage tank equalization & streamlined self-staging.',
    perks: Object.freeze({
      sonarRangeMult: 1.22,
      equalizeSpeedMult: 1.25,
      slipstreamSpeedMult: 1.04,
      overpressureBonusBar: 18,
      threatSenseRangeM: 14,
      gasBurnMult: 0.96,
      spearDamageMult: 1.04,
      scoreBonusMult: 1.04,
    }),
  }),
  Object.freeze({
    rank: 4,
    id: 'full-cave',
    title: 'Full Cave',
    icon: '🔱',
    reqClears: 6,
    reqBosses: 1,
    skillName: 'Slipstream & Harpoon Overcharge',
    skillDesc: '+12% wall/current glide speed & +8% Harpoon impact for boss hunts.',
    perks: Object.freeze({
      sonarRangeMult: 1.26,
      equalizeSpeedMult: 1.30,
      slipstreamSpeedMult: 1.12,
      overpressureBonusBar: 20,
      threatSenseRangeM: 16,
      gasBurnMult: 0.94,
      spearDamageMult: 1.08,
      scoreBonusMult: 1.07,
    }),
  }),
  Object.freeze({
    rank: 5,
    id: 'abyssal-specialist',
    title: 'Abyssal Specialist',
    icon: '⚡',
    reqClears: 12,
    reqBosses: 3,
    skillName: 'Deep O₂ Purge & Threat Sense',
    skillDesc: 'Deep Manifolds overpressurize +25b & wider Hardcore threat alert.',
    perks: Object.freeze({
      sonarRangeMult: 1.32,
      equalizeSpeedMult: 1.35,
      slipstreamSpeedMult: 1.15,
      overpressureBonusBar: 25,
      threatSenseRangeM: 20,
      gasBurnMult: 0.92,
      spearDamageMult: 1.12,
      scoreBonusMult: 1.10,
    }),
  }),
  Object.freeze({
    rank: 6,
    id: 'hadal-master',
    title: 'Hadal Master',
    icon: '👑',
    reqClears: 20,
    reqBosses: 6,
    skillName: 'Apex Trim & Dual-Resonance',
    skillDesc: '-10% Air burn, +15% Harpoon power & +15% Expedition score mastery.',
    perks: Object.freeze({
      sonarRangeMult: 1.38,
      equalizeSpeedMult: 1.40,
      slipstreamSpeedMult: 1.18,
      overpressureBonusBar: 28,
      threatSenseRangeM: 22,
      gasBurnMult: 0.90,
      spearDamageMult: 1.15,
      scoreBonusMult: 1.15,
    }),
  }),
]);

/**
 * Count unique cleared sites and claimed boss trophies from a Career Logbook.
 */
export function countCareerProgress(logbook = null) {
  const clearedSet = new Set();
  if (logbook?.cleared && typeof logbook.cleared === 'object') {
    for (const [id, rec] of Object.entries(logbook.cleared)) {
      if (rec && (rec.score > 0 || rec.clears > 0 || rec.grade || rec.completed || rec === true)) {
        clearedSet.add(id);
      }
    }
  }
  if (Array.isArray(logbook?.completedSites)) {
    for (const id of logbook.completedSites) if (id) clearedSet.add(id);
  }
  const bossTrophyIds = new Set(BOSS_BOUNTIES.map((b) => b.trophyRelicId));
  let bossesClaimed = 0;
  if (logbook?.artifacts && typeof logbook.artifacts === 'object') {
    for (const aid of Object.keys(logbook.artifacts)) {
      if (bossTrophyIds.has(aid)) bossesClaimed++;
    }
  }
  return { clearedCount: clearedSet.size, bossesClaimed, clearedSet };
}

/**
 * Compute current Diver Rank (1..6), unlocked skill perks, and next rank target.
 */
export function computeDiverRankProfile(logbook = null) {
  const { clearedCount, bossesClaimed } = countCareerProgress(logbook);
  let current = DIVER_RANK_SKILLS[0];
  for (let i = DIVER_RANK_SKILLS.length - 1; i >= 0; i--) {
    const tier = DIVER_RANK_SKILLS[i];
    const meetsClears = clearedCount >= tier.reqClears;
    const meetsBoss = tier.reqBosses > 0 && bossesClaimed >= tier.reqBosses;
    if (meetsClears || meetsBoss) {
      current = tier;
      break;
    }
  }
  const next = DIVER_RANK_SKILLS.find((r) => r.rank === current.rank + 1) || null;
  const unlockedSkills = DIVER_RANK_SKILLS.filter((r) => r.rank <= current.rank);
  let progressPct = 100;
  let clearProgressPct = 100;
  let bossProgressPct = 100;
  if (next) {
    const clearSpan = Math.max(1, next.reqClears - (current.reqClears || 0));
    const clearFrac = Math.max(0, Math.min(1, (clearedCount - (current.reqClears || 0)) / clearSpan));
    clearProgressPct = Math.round(clearFrac * 100);
    let bossFrac = 0;
    if (next.reqBosses > 0) {
      const bossSpan = Math.max(1, next.reqBosses - (current.reqBosses || 0));
      bossFrac = Math.max(0, Math.min(1, (bossesClaimed - (current.reqBosses || 0)) / bossSpan));
    }
    bossProgressPct = Math.round(bossFrac * 100);
    progressPct = Math.max(0, Math.min(100, Math.round(Math.max(clearFrac, bossFrac) * 100)));
  }
  return {
    rank: current.rank,
    id: current.id,
    title: current.title,
    icon: current.icon,
    skillName: current.skillName,
    skillDesc: current.skillDesc,
    perks: current.perks,
    unlockedSkills,
    nextRank: next,
    progressPct,
    clearProgressPct,
    bossProgressPct,
    clearedCount,
    bossesClaimed,
  };
}

/**
 * Site-tier loot cap for balanced progressive chest drops (Phase 2):
 * Sites 1-6 -> Rare (Tier II), 7-15 -> Epic (Tier III), 16-27 -> Mythic (Tier IV), 28-37 or Hardcore -> Legendary (Tier V).
 */
export function getMaxChestTierForSite(siteIndex = null, difficulty = 'standard') {
  if (siteIndex === null || siteIndex === undefined || !Number.isFinite(Number(siteIndex))) {
    return 'legendary'; // Uncapped when caller does not specify a campaign site index
  }
  const idx = Math.max(0, Number(siteIndex));
  if (difficulty === 'hardcore') {
    if (idx <= 3) return 'epic';
    if (idx <= 11) return 'mythic';
    return 'legendary';
  }
  if (idx <= 5) return 'rare';
  if (idx <= 14) return 'epic';
  if (idx <= 26) return 'mythic';
  return 'legendary';
}

/**
 * Co-op Wingman Draft (Phase 1):
 * On early expeditions (Sites 1-5), swimming within 7.5m of a co-op buddy grants a gentle
 * +8% hydrodynamic draft boost so newcomers keep pace effortlessly with veteran friends!
 */
export function computeWingmanDraftBonus(diver, peers = [], siteIndex = 0) {
  if (!diver || !Array.isArray(peers) || peers.length === 0) return 1.0;
  if (siteIndex > 4) return 1.0;
  for (let i = 0; i < peers.length; i++) {
    const p = peers[i];
    if (!p || p.alive === false || p.surfaced || p.down) continue;
    const d = Math.hypot((p.x || 0) - diver.x, (p.y || 0) - diver.y);
    if (d <= 7.5) return 1.08;
  }
  return 1.0;
}

/**
 * Diegetic Boss Veil Breadcrumb State (Phase 4):
 * Computes subtle in-world curiosity cues near an undiscovered secret boss veil:
 *  - Within 16m: faint pulsing violet bioluminescent crack + rising micro-bubbles (no spoilers!)
 *  - Within 22m on Sonar Ping: hollow crystalline echo resonance cue!
 */
export function computeBossVeilBreadcrumb(session) {
  const lair = session?.secretLair;
  const diver = session?.diver;
  if (!lair?.spec?.veil || !diver || lair.veilBreached) {
    return { active: false, intensity: 0, distM: Infinity, x: 0, y: 0 };
  }
  const v = lair.spec.veil;
  const distM = Math.hypot(diver.x - v.x, diver.y - v.y);
  if (distM > 18) {
    return { active: false, intensity: 0, distM, x: v.x, y: v.y };
  }
  const intensity = Math.max(0, Math.min(1, 1 - distM / 18));
  return {
    active: true,
    intensity,
    distM,
    x: v.x,
    y: v.y,
    revealed: Boolean(lair.veilRevealed),
  };
}

/**
 * Check if a co-op teammate has breached the Secret Lair while the local diver is still outside
 * the seal wall — returns a one-click Muster prompt so both friends experience the Boss Awakening together!
 */
export function getCoopBossMusterPrompt(session, peers = []) {
  const lair = session?.secretLair;
  const diver = session?.diver;
  if (!lair?.spec?.veil || !lair?.spec?.armory || !diver || lair.bossDefeated) return null;
  if (!lair.veilBreached) return null;
  const sealX = lair.spec.veil.sealWallX ?? (lair.spec.veil.x - 1.4);
  if (diver.x >= sealX - 0.5) return null; // Already inside lair!
  const peerInside = (Array.isArray(peers) ? peers : []).some(
    (p) => p && p.alive !== false && !p.surfaced && Number(p.x) >= sealX - 1.0
  );
  if (!peerInside && !lair.arenaEntered) return null;
  return {
    kind: 'boss-muster',
    label: '⚡ JOIN BUDDY IN LAIR [E]',
    detail: `Warp to ${lair.spec.name || 'Secret Lair'} Armory & awaken the Guardian together`,
    progress: 0,
  };
}

/**
 * Warp local diver cleanly into the Secret Lair Armory anteroom beside their co-op squad.
 */
export function executeCoopBossMuster(session, callbacks = {}) {
  const lair = session?.secretLair;
  const diver = session?.diver;
  if (!lair?.spec?.armory || !diver) return { handled: false };
  const arm = lair.spec.armory;
  diver.x = arm.x - 2.2;
  diver.y = arm.y;
  diver.vx = 0;
  diver.vy = 0;
  lair.veilRevealed = true;
  lair.veilBreached = true;
  callbacks.onToast?.(`⚡ Joined squad in ${lair.spec.name || 'Secret Lair'} — grab the Speargun!`, 2.8, { critical: true });
  return { handled: true, kind: 'boss-muster', targetId: lair.spec.id };
}

/**
 * Post-Dive Dockside Boss Rumor Hook (Phase 4):
 * After clearing >= 2 sites, surfaces a spoiler-free rumor pointing players toward their
 * next unclaimed Boss Bounty on an already-unlocked site (starting with Cenote El Abismo!).
 */
export function getNextDocksideBossRumor(logbook = null, levels = []) {
  const { clearedCount, clearedSet } = countCareerProgress(logbook);
  if (clearedCount < 2) return null;
  const artifacts = logbook?.artifacts && typeof logbook.artifacts === 'object' ? logbook.artifacts : {};
  const levelMap = new Map((Array.isArray(levels) ? levels : []).map((l) => [l.id, l]));
  for (const bounty of BOSS_BOUNTIES) {
    if (!bounty || artifacts[bounty.trophyRelicId]) continue;
    // Prefer a site the player has already cleared or unlocked (always includes Cenote El Abismo once cleared!)
    if (clearedSet.has(bounty.levelId) || bounty.levelId === 'cenote-el-abismo') {
      const lvl = levelMap.get(bounty.levelId);
      return {
        bountyId: bounty.id,
        codename: bounty.codename,
        levelId: bounty.levelId,
        siteName: lvl?.name || bounty.watersRumor,
        hint: `🔍 Dockside Rumor (${lvl?.name || bounty.watersRumor}): ${bounty.tale}`,
      };
    }
  }
  return null;
}
