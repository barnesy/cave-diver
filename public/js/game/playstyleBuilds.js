/**
 * Distinct Diver Playstyle Builds & Co-op Duo Accolades (v338).
 *
 * Turns off-path Gear Chest upgrades into 3 unmistakable gameplay identities
 * (plus a Balanced Explorer baseline) and celebrates memorable solo & co-op
 * moments as crisp Victory Accolade badges on the Debrief screen.
 */

export const PLAYSTYLE_BUILDS = Object.freeze({
  'shadow-diver': Object.freeze({
    id: 'shadow-diver',
    name: 'Shadow Diver',
    icon: '🕶️',
    color: '#2dd4bf',
    tagline: 'Silent bubbles · +45% faster stealth decay · +100 Ghost Evade',
    perks: Object.freeze({
      stealthRadiusMult: 0.9,
      suspicionDecayMult: 1.45,
      bubbleDensityMult: 0.6,
      stealthEvadePts: 100,
      enemyAirDropMult: 1.0,
      chargeSpeedMult: 1.0,
      boltHitRadiusBonus: 0,
      spearBonusMult: 1.0,
      equalizeSpeedMult: 1.0,
      overpressureBonusBar: 0,
      deepAirBurnMult: 1.0,
    }),
  }),
  'apex-hunter': Object.freeze({
    id: 'apex-hunter',
    name: 'Apex Hunter',
    icon: '🔱',
    color: '#fbbf24',
    tagline: '+25% predator Air drops · Faster charge · Wider harpoon sweep',
    perks: Object.freeze({
      stealthRadiusMult: 1.0,
      suspicionDecayMult: 1.0,
      bubbleDensityMult: 1.0,
      stealthEvadePts: 75,
      enemyAirDropMult: 1.25,
      chargeSpeedMult: 1.25,
      boltHitRadiusBonus: 0.22,
      spearBonusMult: 1.08,
      equalizeSpeedMult: 1.0,
      overpressureBonusBar: 0,
      deepAirBurnMult: 1.0,
    }),
  }),
  'endurance-tech': Object.freeze({
    id: 'endurance-tech',
    name: 'Endurance Tech',
    icon: '⛽',
    color: '#38bdf8',
    tagline: '+25% Stage & Whip-Hose speed · +10b Overpressure · -8% deep Air burn',
    perks: Object.freeze({
      stealthRadiusMult: 1.0,
      suspicionDecayMult: 1.0,
      bubbleDensityMult: 1.0,
      stealthEvadePts: 75,
      enemyAirDropMult: 1.0,
      chargeSpeedMult: 1.0,
      boltHitRadiusBonus: 0,
      spearBonusMult: 1.0,
      equalizeSpeedMult: 1.25,
      overpressureBonusBar: 10,
      deepAirBurnMult: 0.92,
    }),
  }),
  'balanced-explorer': Object.freeze({
    id: 'balanced-explorer',
    name: 'Cavern Explorer',
    icon: '🧭',
    color: '#94a3b8',
    tagline: 'Balanced rig — loot Stealth, Harpoon, or Endurance gear to specialize',
    perks: Object.freeze({
      stealthRadiusMult: 1.0,
      suspicionDecayMult: 1.0,
      bubbleDensityMult: 1.0,
      stealthEvadePts: 75,
      enemyAirDropMult: 1.0,
      chargeSpeedMult: 1.0,
      boltHitRadiusBonus: 0,
      spearBonusMult: 1.0,
      equalizeSpeedMult: 1.0,
      overpressureBonusBar: 0,
      deepAirBurnMult: 1.0,
    }),
  }),
});

/**
 * Classify a player's computed `rigPerf` into their active Playstyle Build.
 */
export function classifyPlaystyleBuild(rigPerf = null) {
  if (!rigPerf || typeof rigPerf !== 'object') {
    return PLAYSTYLE_BUILDS['balanced-explorer'];
  }
  const siltMult = Number(rigPerf.siltStirMult ?? rigPerf.siltControlMult ?? 1);
  const spearMult = Number(rigPerf.spearPowerMult ?? rigPerf.spearDamageMult ?? 1);
  const crankMult = Number(rigPerf.crankSpeedMult ?? rigPerf.hatchCrankMult ?? 1);
  const stealthScore =
    Math.max(0, Number(rigPerf.stealth || rigPerf.stealthFactor || 0) * 140) +
    Math.max(0, (1 - siltMult) * 75);
  const hunterScore =
    Math.max(0, (spearMult - 1) * 150) +
    Math.max(0, (1 - (Number(rigPerf.spearFireRateMult) || 1)) * 110) +
    Math.max(0, (Number(rigPerf.combatMaxHpBonus) || 0) * 0.8);
  const techScore =
    Math.max(0, (Number(rigPerf.bonusStartBar) || 0) * 1.05) +
    Math.max(0, (1 - (Number(rigPerf.gasBurnMult) || 1)) * 150) +
    Math.max(0, ((Number(rigPerf.sonarRangeMult) || 1) - 1) * 85) +
    Math.max(0, (crankMult - 1) * 60);

  const best = Math.max(stealthScore, hunterScore, techScore);
  if (best < 14) {
    return PLAYSTYLE_BUILDS['balanced-explorer'];
  }
  if (stealthScore >= hunterScore && stealthScore >= techScore) {
    return PLAYSTYLE_BUILDS['shadow-diver'];
  }
  if (hunterScore >= techScore) {
    return PLAYSTYLE_BUILDS['apex-hunter'];
  }
  return PLAYSTYLE_BUILDS['endurance-tech'];
}

/**
 * Compute celebratory Co-op Duo & Playstyle Victory Accolades for the Debrief screen.
 */
export function computeDiveAccolades(session = null) {
  if (!session) return [];
  const stats = session.runStats || {};
  const list = [];

  if ((stats.lifesaverShares || 0) >= 1) {
    list.push({
      id: 'lifesaver',
      icon: '🛟',
      label: 'Lifesaver',
      detail: 'Equalized a teammate out of Critical Air (< 45b)',
      tone: 'gold',
    });
  }
  if ((stats.duoSyncs || 0) >= 1) {
    list.push({
      id: 'sync-partners',
      icon: '💃',
      label: 'Sync Partners',
      detail: `${stats.duoSyncs} Synced Underwater Water Dance${stats.duoSyncs > 1 ? 's' : ''}`,
      tone: 'cyan',
    });
  }
  if ((stats.focusHits || 0) >= 1 || (stats.focusReveals || 0) >= 1) {
    list.push({
      id: 'cross-beam',
      icon: '⚡',
      label: 'Cross-Beam Focus',
      detail: 'Combined flashlights for +20% Focus or Chest Reveal',
      tone: 'gold',
    });
  }
  if ((session.stealthEvades || 0) >= 1 && (stats.stealthAlerts || 0) === 0) {
    list.push({
      id: 'shadow-ghost',
      icon: '🥷',
      label: 'Shadow Ghost',
      detail: `Slipped past ${session.stealthEvades} predator${session.stealthEvades > 1 ? 's' : ''} with zero alerts`,
      tone: 'teal',
    });
  } else if ((session.stealthEvades || 0) >= 2) {
    list.push({
      id: 'shadow-glide',
      icon: '🕶️',
      label: 'Shadow Glider',
      detail: `${session.stealthEvades} Stealth Evades completed`,
      tone: 'teal',
    });
  }
  if ((session.hardcoreKills || 0) >= 2) {
    list.push({
      id: 'apex-predator',
      icon: '🔱',
      label: 'Apex Hunter',
      detail: `Defeated ${session.hardcoreKills} cave predators with Harpoon`,
      tone: 'amber',
    });
  }
  if ((stats.stageSeals || 0) >= 1) {
    list.push({
      id: 'gas-strategist',
      icon: '⛽',
      label: 'Gas Strategist',
      detail: 'Locked Steady Lungs via controlled tank equalization',
      tone: 'cyan',
    });
  }
  return list.slice(0, 4);
}
