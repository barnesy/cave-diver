/**
 * Static Combat Tuning Constants, Weapon Upgrades & 12-Guardian Secret Lair Specs (v264).
 * Extracted from secretLairs.js so boss data tables live separately from combat/AI simulation.
 */

export const SPEARGUN_AUTOFIRE_SEC = 0.25;
export const SPEARGUN_TAP_COOLDOWN_SEC = 0.16;
export const SPEARGUN_RELOAD_SEC = SPEARGUN_AUTOFIRE_SEC;
export const SPEARGUN_MAX_CHARGE_SEC = 1.05;
export const SPEARGUN_BASE_DAMAGE = 20;
export const SPEARGUN_HYPER_MULT = 1.60;
export const SPEARGUN_MAX_CHARGE_MULT = 2.45;
export const SPEARGUN_WEAKPOINT_MULT = 1.55;
export const COMBAT_MAX_HP = 100;
export const RESONANCE_MAX_CHARGE = 3;
export const RESONANCE_COOLDOWN_SEC = 16.5;
export const BOSS_BATTERY_RECHARGE_PCT = 45;
export const WEAPON_UPGRADE_MAX_LEVEL = 2;
export const SCOOTER_DASH_COST_PCT = 12;
export const SCOOTER_DASH_COOLDOWN_SEC = 0.85;
export const SCOOTER_DASH_DURATION_SEC = 0.26;
export const SCOOTER_DASH_IFRAMES_SEC = 0.34;
export const SCOOTER_DASH_SPEED = 16.5;
export const STALACTITE_MAX_HP = 2;
export const STALACTITE_CRUSH_DAMAGE = 260;
export const STALACTITE_RESPAWN_SEC = 24.0;

export const BOSS_WEAPON_UPGRADE_ORDER = Object.freeze(['twin', 'rapid', 'overcharge', 'homing']);

export const BOSS_WEAPON_UPGRADES = Object.freeze({
  twin: Object.freeze({
    id: 'twin',
    name: 'Split Barrel',
    shortLabel: 'SPLIT',
    lv1Label: 'TWIN SPLIT',
    lv2Label: 'TRI-FAN',
    icon: '🔱',
    color: '#38bdf8',
    maxLevel: WEAPON_UPGRADE_MAX_LEVEL,
  }),
  rapid: Object.freeze({
    id: 'rapid',
    name: 'Turbo Pneumatic',
    shortLabel: 'RAPID',
    lv1Label: 'RAPID FIRE',
    lv2Label: 'HYPER CYCLER',
    icon: '⚡',
    color: '#fbbf24',
    maxLevel: WEAPON_UPGRADE_MAX_LEVEL,
  }),
  overcharge: Object.freeze({
    id: 'overcharge',
    name: 'Plasma Core',
    shortLabel: 'PLASMA',
    lv1Label: 'OVERCHARGE',
    lv2Label: 'PLASMA MAX',
    icon: '🔥',
    color: '#fb7185',
    maxLevel: WEAPON_UPGRADE_MAX_LEVEL,
  }),
  homing: Object.freeze({
    id: 'homing',
    name: 'Seeker Sonar',
    shortLabel: 'SEEKER',
    lv1Label: 'SEEKER LOCK',
    lv2Label: 'OMNI SEEKER',
    icon: '🎯',
    color: '#c084fc',
    maxLevel: WEAPON_UPGRADE_MAX_LEVEL,
  }),
});

export const SECRET_LAIRS = Object.freeze({
  'cenote-el-abismo': Object.freeze({
    id: 'cenote-sunken-sanctum',
    levelId: 'cenote-el-abismo',
    name: 'The Sunken Sanctum',
    veil: Object.freeze({
      id: 'l1-sanctum-veil',
      x: 136.2,
      y: 50.1,
      radius: 2.2,
      sealWallX: 134.8,
      sealMinY: 46.2,
      sealMaxY: 54.4,
      failsafeX: 141.5,
      label: 'Narrow Abyssal Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'l1-speargun-rack',
      x: 151.5,
      y: 48.8,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      // Quiet Armory Anteroom: salvaged 1980s expedition crate & flickering dive strobe
      Object.freeze({ kind: 'expedition-crate', x: 148.2, y: 50.9 }),
      Object.freeze({ kind: 'dive-strobe', x: 154.0, y: 46.8 }),
      // Chamber 1: Moray Trench (jagged vents & sea-whips)
      Object.freeze({ kind: 'thermal-vent', x: 162.0, y: 50.8 }),
      Object.freeze({ kind: 'sea-whips', x: 170.5, y: 49.8 }),
      // Chamber 2: Bioluminescent Brine Grotto
      Object.freeze({ kind: 'brine-pool', x: 185.5, y: 48.2, width: 7.5 }),
      Object.freeze({ kind: 'bio-coral', x: 192.5, y: 40.6 }),
      // Chamber 3: Sunken Ossuary Bend (whale-scale ribs, cracked helmet, Mayan glyphs)
      Object.freeze({ kind: 'rib-arch', x: 201.5, y: 44.5, scale: 1.0 }),
      Object.freeze({ kind: 'vintage-helmet', x: 206.8, y: 48.1 }),
      Object.freeze({ kind: 'rib-arch', x: 211.5, y: 45.8, scale: 1.15 }),
      Object.freeze({ kind: 'mayan-glyphs', x: 215.5, y: 43.2 }),
      // Chamber 4: The Guardian Gate (carved temple columns & deep Kraken claw gouges)
      Object.freeze({ kind: 'temple-column', x: 223.0, y: 45.8 }),
      Object.freeze({ kind: 'claw-scars', x: 230.5, y: 42.4 }),
      Object.freeze({ kind: 'temple-column', x: 236.5, y: 44.0 }),
      // Grand Sanctum Archway: Twin Serpent/Kraken Monoliths
      Object.freeze({ kind: 'monolith', x: 247.5, y: 36.2, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 247.5, y: 45.4, side: 'bottom' }),
    ]),
    foreshadowX: 199.5,
    arena: Object.freeze({
      cx: 278.0,
      cy: 40.5,
      triggerX: 252.0,
      rx: 28.0,
      ry: 14.0,
      respawnX: 245.5,
      respawnY: 42.2,
      pillars: Object.freeze([
        Object.freeze({ id: 'p-west', x: 262.0, y: 44.2, radius: 2.1 }),
        Object.freeze({ id: 'p-north', x: 277.0, y: 32.8, radius: 2.0 }),
        Object.freeze({ id: 'p-east', x: 292.5, y: 44.5, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 256.5, y: 34.0, color: '#38bdf8', radius: 13.5 }),
        Object.freeze({ x: 266.0, y: 50.5, color: '#2dd4bf', radius: 14.5 }),
        Object.freeze({ x: 271.0, y: 29.5, color: '#22d3ee', radius: 15.0 }),
        Object.freeze({ x: 289.0, y: 29.8, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 289.5, y: 50.2, color: '#2dd4bf', radius: 14.5 }),
        Object.freeze({ x: 300.5, y: 37.5, color: '#38bdf8', radius: 13.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 286.0, y: 40.5 }),
        Object.freeze({ x: 271.0, y: 39.2 }),
        Object.freeze({ x: 291.0, y: 37.5 }),
        Object.freeze({ x: 277.5, y: 45.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'l1-arena-stage-1', x: 257.0, y: 38.0, label: 'Sanctum Rim Stage (West)' }),
        Object.freeze({ id: 'l1-arena-stage-2', x: 276.0, y: 50.0, label: 'Sanctum Rim Stage (South)' }),
        Object.freeze({ id: 'l1-arena-stage-3', x: 298.0, y: 41.0, label: 'Sanctum Rim Stage (East)' }),
        Object.freeze({ id: 'l1-arena-stage-4', x: 281.0, y: 30.5, label: 'Sanctum Rim Stage (North)' }),
      ]),
      midStage: Object.freeze({
        id: 'l1-corridor-stage',
        x: 196.0,
        y: 43.2,
        label: 'Salvaged Expedition Bailout Stage',
      }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'pad-west', x: 257.5, y: 38.2 }),
        Object.freeze({ id: 'pad-north-west', x: 268.0, y: 34.0 }),
        Object.freeze({ id: 'pad-south', x: 277.0, y: 49.4 }),
        Object.freeze({ id: 'pad-north-east', x: 288.0, y: 33.8 }),
        Object.freeze({ id: 'pad-east', x: 298.0, y: 41.0 }),
        Object.freeze({ id: 'pad-south-east', x: 290.5, y: 49.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 196.0, y: 43.2 }),
      corridorUpgrade: Object.freeze({ x: 213.5, y: 44.6, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-l1-w', x: 267.5, y: 29.0, floorY: 51.5, style: 'limestone' }),
        Object.freeze({ id: 'stal-l1-c', x: 279.5, y: 28.4, floorY: 52.0, style: 'limestone' }),
        Object.freeze({ id: 'stal-l1-e', x: 290.5, y: 29.2, floorY: 51.5, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 278.0,
        y: 32.0,
        radius: 3.6,
        destX: 138.0,
        destY: 7.4,
        label: 'Bioluminescent Thermal Updraft → 6m Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      // Chamber 1: Moray Trench (well past Armory so player always gets weapon first!)
      Object.freeze({ id: 'm-moray-1', kind: 'moray', name: 'Abyssal Cave Moray', x: 165.5, y: 47.6, hp: 92, radius: 1.18, dropOrb: true }),
      Object.freeze({ id: 'm-moray-2', kind: 'moray', name: 'Abyssal Cave Moray', x: 173.5, y: 47.2, hp: 98, radius: 1.18, dropOrb: false }),
      // Chamber 2: Bioluminescent Brine Grotto
      Object.freeze({ id: 'm-swarmer-1', kind: 'swarmer', name: 'Brine Spitter Swarmer', x: 183.0, y: 45.2, hp: 74, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'm-swarmer-2', kind: 'swarmer', name: 'Brine Spitter Swarmer', x: 189.5, y: 43.6, hp: 74, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'm-swarmer-3', kind: 'swarmer', name: 'Brine Spitter Swarmer', x: 194.5, y: 44.2, hp: 78, radius: 1.0, dropOrb: false }),
      // Chamber 3: Sunken Ossuary Bend
      Object.freeze({ id: 'm-moray-3', kind: 'moray', name: 'Abyssal Cave Moray', x: 204.5, y: 44.8, hp: 104, radius: 1.2, dropOrb: false }),
      Object.freeze({ id: 'm-swarmer-4', kind: 'swarmer', name: 'Brine Spitter Swarmer', x: 210.0, y: 45.6, hp: 82, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'm-moray-4', kind: 'moray', name: 'Abyssal Cave Moray', x: 215.5, y: 46.5, hp: 104, radius: 1.2, dropOrb: false }),
      // Chamber 4: The Guardian Gate (Armored Cenote Stalkers — flank or use 5th-shot Hyper-Tip!)
      Object.freeze({ id: 'm-stalker-1', kind: 'stalker', name: 'Armored Cenote Stalker', x: 225.5, y: 45.6, hp: 185, radius: 1.52, dropOrb: true }),
      Object.freeze({ id: 'm-stalker-2', kind: 'stalker', name: 'Armored Cenote Stalker', x: 235.0, y: 43.8, hp: 198, radius: 1.52, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-xibalba-kraken',
      kind: 'cave-kraken',
      musicTheme: 'kraken',
      icon: '🐙',
      name: "XIBALBA'S MAW",
      title: 'Ancient Bioluminescent Cave Kraken',
      x: 285.0,
      y: 40.5,
      radius: 4.4,
      baseHp: 3800,
      trophyRelicId: 'l1-kraken-crown',
      trophyName: 'Abyssal Kraken Crown',
      bonusPoints: 2500,
    }),
  }),

  // === BOSS 2 (Shipwreck Secret Lair): SS Thistlegorm WWII Wreck -> IRON LEVIATHAN MK-IV ===
  'ss-thistlegorm-wreck': Object.freeze({
    id: 'thistlegorm-engine-vault',
    levelId: 'ss-thistlegorm-wreck',
    name: 'The Sunken Engine Vault',
    veil: Object.freeze({
      id: 'thi-vault-veil',
      x: 92.2,
      y: 41.1,
      radius: 2.2,
      sealWallX: 91.0,
      sealMinY: 37.5,
      sealMaxY: 45.5,
      failsafeX: 97.5,
      label: 'Buckled Boiler Bulkhead Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'thi-speargun-rack',
      x: 108.5,
      y: 41.8,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 105.5, y: 43.5 }),
      Object.freeze({ kind: 'dive-strobe', x: 111.5, y: 39.8 }),
      Object.freeze({ kind: 'thermal-vent', x: 126.0, y: 44.5 }),
      Object.freeze({ kind: 'vintage-helmet', x: 150.0, y: 43.0 }),
      Object.freeze({ kind: 'temple-column', x: 172.0, y: 42.0 }),
      Object.freeze({ kind: 'claw-scars', x: 186.0, y: 41.0 }),
      Object.freeze({ kind: 'monolith', x: 201.5, y: 36.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 201.5, y: 45.5, side: 'bottom' }),
    ]),
    foreshadowX: 152.0,
    arena: Object.freeze({
      cx: 232.0,
      cy: 41.0,
      triggerX: 206.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 199.5,
      respawnY: 41.5,
      pillars: Object.freeze([
        Object.freeze({ id: 'thi-p-west', x: 216.5, y: 44.5, radius: 2.1 }),
        Object.freeze({ id: 'thi-p-north', x: 231.5, y: 33.4, radius: 2.0 }),
        Object.freeze({ id: 'thi-p-east', x: 246.5, y: 44.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 211.0, y: 34.5, color: '#f59e0b', radius: 13.5 }),
        Object.freeze({ x: 221.0, y: 50.5, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 226.0, y: 30.2, color: '#fbbf24', radius: 15.0 }),
        Object.freeze({ x: 242.5, y: 30.5, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 243.5, y: 50.2, color: '#f59e0b', radius: 14.5 }),
        Object.freeze({ x: 254.0, y: 38.0, color: '#fbbf24', radius: 13.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 240.0, y: 41.0 }),
        Object.freeze({ x: 225.5, y: 39.8 }),
        Object.freeze({ x: 244.5, y: 38.0 }),
        Object.freeze({ x: 232.0, y: 45.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'thi-stage-1', x: 211.5, y: 38.5, label: 'Engine Vault Rim Stage (West)' }),
        Object.freeze({ id: 'thi-stage-2', x: 231.0, y: 50.0, label: 'Engine Vault Rim Stage (South)' }),
        Object.freeze({ id: 'thi-stage-3', x: 252.0, y: 41.5, label: 'Engine Vault Rim Stage (East)' }),
        Object.freeze({ id: 'thi-stage-4', x: 235.0, y: 31.2, label: 'Engine Vault Rim Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'thi-corridor-stage', x: 152.0, y: 41.0, label: 'Boiler Room Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'thi-pad-w', x: 212.0, y: 38.6 }),
        Object.freeze({ id: 'thi-pad-nw', x: 222.5, y: 34.4 }),
        Object.freeze({ id: 'thi-pad-s', x: 231.5, y: 49.4 }),
        Object.freeze({ id: 'thi-pad-ne', x: 242.0, y: 34.2 }),
        Object.freeze({ id: 'thi-pad-e', x: 251.5, y: 41.2 }),
        Object.freeze({ id: 'thi-pad-se', x: 244.0, y: 49.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 150.0, y: 41.2 }),
      corridorUpgrade: Object.freeze({ x: 168.0, y: 41.2, kind: 'rapid' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-thi-w', x: 222.0, y: 29.8, floorY: 51.8, style: 'steel' }),
        Object.freeze({ id: 'stal-thi-c', x: 233.5, y: 29.2, floorY: 52.0, style: 'steel' }),
        Object.freeze({ id: 'stal-thi-e', x: 244.5, y: 29.8, floorY: 51.6, style: 'steel' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 232.0,
        y: 33.0,
        radius: 3.6,
        destX: 10.0,
        destY: 6.5,
        label: 'Pressurized Steam Updraft → 6m O2 Trapeze Bar',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'thi-m1', kind: 'moray', name: 'Hull-Breach Moray', x: 124.0, y: 42.2, hp: 105, radius: 1.2, dropOrb: true }),
      Object.freeze({ id: 'thi-m2', kind: 'swarmer', name: 'Bilge Spitter', x: 138.0, y: 41.8, hp: 82, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'thi-m3', kind: 'swarmer', name: 'Bilge Spitter', x: 147.0, y: 40.8, hp: 84, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'thi-m4', kind: 'moray', name: 'Turbine Moray', x: 162.0, y: 41.2, hp: 112, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'thi-m5', kind: 'stalker', name: 'Riveted Hull Stalker', x: 178.0, y: 41.8, hp: 205, radius: 1.54, dropOrb: true }),
      Object.freeze({ id: 'thi-m6', kind: 'stalker', name: 'Riveted Hull Stalker', x: 190.0, y: 41.5, hp: 215, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-iron-leviathan',
      kind: 'iron-leviathan',
      musicTheme: 'iron',
      icon: '⚙️',
      name: 'IRON LEVIATHAN MK-IV',
      title: 'Submerged WWII Angler-Mech Engine Sentinel',
      x: 239.0,
      y: 41.0,
      radius: 4.5,
      baseHp: 4200,
      trophyRelicId: 'thistlegorm-engine-core',
      trophyName: 'Sunken Engine Core',
      bonusPoints: 2800,
    }),
  }),

  // === BOSS 3 (Arctic Iceberg Secret Lair): Scoresby Sund -> BOREALIS WYRM ===
  'scoresby-sund-iceberg': Object.freeze({
    id: 'scoresby-frost-cathedral',
    levelId: 'scoresby-sund-iceberg',
    name: 'The Borealis Frost Vault',
    veil: Object.freeze({
      id: 'sco-vault-veil',
      x: 252.2,
      y: 83.8,
      radius: 2.2,
      sealWallX: 251.0,
      sealMinY: 79.5,
      sealMaxY: 88.0,
      failsafeX: 257.5,
      label: 'Glacial Sapphire Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'sco-speargun-rack',
      x: 268.0,
      y: 82.2,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 265.0, y: 83.8 }),
      Object.freeze({ kind: 'dive-strobe', x: 271.0, y: 80.2 }),
      Object.freeze({ kind: 'bio-coral', x: 288.0, y: 80.5 }),
      Object.freeze({ kind: 'rib-arch', x: 312.0, y: 76.5, scale: 1.1 }),
      Object.freeze({ kind: 'mayan-glyphs', x: 334.0, y: 74.2 }),
      Object.freeze({ kind: 'monolith', x: 361.5, y: 67.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 361.5, y: 76.5, side: 'bottom' }),
    ]),
    foreshadowX: 312.0,
    arena: Object.freeze({
      cx: 392.0,
      cy: 72.0,
      triggerX: 366.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 359.5,
      respawnY: 72.5,
      pillars: Object.freeze([
        Object.freeze({ id: 'sco-p-west', x: 376.5, y: 75.5, radius: 2.1 }),
        Object.freeze({ id: 'sco-p-north', x: 391.5, y: 64.4, radius: 2.0 }),
        Object.freeze({ id: 'sco-p-east', x: 406.5, y: 75.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 371.0, y: 65.5, color: '#67e8f9', radius: 14.0 }),
        Object.freeze({ x: 381.0, y: 81.5, color: '#a5f3fc', radius: 14.5 }),
        Object.freeze({ x: 386.0, y: 61.2, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 402.5, y: 61.5, color: '#67e8f9', radius: 15.0 }),
        Object.freeze({ x: 403.5, y: 81.2, color: '#a5f3fc', radius: 14.5 }),
        Object.freeze({ x: 414.0, y: 69.0, color: '#38bdf8', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 400.0, y: 72.0 }),
        Object.freeze({ x: 385.5, y: 70.8 }),
        Object.freeze({ x: 404.5, y: 69.0 }),
        Object.freeze({ x: 392.0, y: 76.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'sco-stage-1', x: 371.5, y: 69.5, label: 'Glacial Rim Stage (West)' }),
        Object.freeze({ id: 'sco-stage-2', x: 391.0, y: 81.0, label: 'Glacial Rim Stage (South)' }),
        Object.freeze({ id: 'sco-stage-3', x: 412.0, y: 72.5, label: 'Glacial Rim Stage (East)' }),
        Object.freeze({ id: 'sco-stage-4', x: 395.0, y: 62.2, label: 'Glacial Rim Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'sco-corridor-stage', x: 312.0, y: 76.0, label: 'Ice-Vault Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'sco-pad-w', x: 372.0, y: 69.6 }),
        Object.freeze({ id: 'sco-pad-nw', x: 382.5, y: 65.4 }),
        Object.freeze({ id: 'sco-pad-s', x: 391.5, y: 80.4 }),
        Object.freeze({ id: 'sco-pad-ne', x: 402.0, y: 65.2 }),
        Object.freeze({ id: 'sco-pad-e', x: 411.5, y: 72.2 }),
        Object.freeze({ id: 'sco-pad-se', x: 404.0, y: 80.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 310.0, y: 76.5 }),
      corridorUpgrade: Object.freeze({ x: 328.0, y: 74.5, kind: 'homing' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-sco-w', x: 382.0, y: 60.8, floorY: 82.8, style: 'icicle' }),
        Object.freeze({ id: 'stal-sco-c', x: 393.5, y: 60.2, floorY: 83.0, style: 'icicle' }),
        Object.freeze({ id: 'stal-sco-e', x: 404.5, y: 60.8, floorY: 82.6, style: 'icicle' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 392.0,
        y: 64.0,
        radius: 3.6,
        destX: 290.0,
        destY: 6.5,
        label: 'Aurora Meltwater Updraft → 6m Glacial Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'sco-m1', kind: 'moray', name: 'Glacial Ice Eel', x: 284.0, y: 80.2, hp: 112, radius: 1.2, dropOrb: true }),
      Object.freeze({ id: 'sco-m2', kind: 'swarmer', name: 'Cryo Spitter Jelly', x: 299.0, y: 78.2, hp: 88, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'sco-m3', kind: 'swarmer', name: 'Cryo Spitter Jelly', x: 309.0, y: 76.8, hp: 90, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'sco-m4', kind: 'moray', name: 'Glacial Ice Eel', x: 324.0, y: 74.8, hp: 118, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'sco-m5', kind: 'stalker', name: 'Frost-Carapace Stalker', x: 340.0, y: 73.5, hp: 220, radius: 1.54, dropOrb: true }),
      Object.freeze({ id: 'sco-m6', kind: 'stalker', name: 'Frost-Carapace Stalker', x: 352.0, y: 72.8, hp: 230, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-borealis-crab',
      kind: 'frost-crab',
      musicTheme: 'frost',
      icon: '🦀',
      name: 'BOREALIS KING CRAB',
      title: 'Colossal Glacial Arctic King Crab',
      x: 399.0,
      y: 72.0,
      radius: 4.6,
      baseHp: 4600,
      trophyRelicId: 'scoresby-frost-heart',
      trophyName: 'Heart of Borealis',
      bonusPoints: 3200,
    }),
  }),

  // === BOSS 4 (Deep Abyssal Finale Secret Lair): Krubera-Voronya -> ABYSSAL EMPRESS ===
  'krubera-voronya-sump': Object.freeze({
    id: 'krubera-empress-throne',
    levelId: 'krubera-voronya-sump',
    name: 'Throne of the Abyssal Empress',
    veil: Object.freeze({
      id: 'kru-vault-veil',
      x: 217.2,
      y: 197.6,
      radius: 2.3,
      sealWallX: 216.0,
      sealMinY: 193.5,
      sealMaxY: 202.0,
      failsafeX: 222.5,
      label: 'Everest Abyssal Rift Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'kru-speargun-rack',
      x: 233.0,
      y: 196.4,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 230.0, y: 198.0 }),
      Object.freeze({ kind: 'dive-strobe', x: 236.0, y: 194.2 }),
      Object.freeze({ kind: 'thermal-vent', x: 254.0, y: 195.8 }),
      Object.freeze({ kind: 'rib-arch', x: 278.0, y: 190.5, scale: 1.15 }),
      Object.freeze({ kind: 'mayan-glyphs', x: 300.0, y: 187.0 }),
      Object.freeze({ kind: 'claw-scars', x: 314.0, y: 185.5 }),
      Object.freeze({ kind: 'monolith', x: 327.5, y: 179.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 327.5, y: 188.5, side: 'bottom' }),
    ]),
    foreshadowX: 278.0,
    arena: Object.freeze({
      cx: 358.0,
      cy: 184.0,
      triggerX: 332.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 325.5,
      respawnY: 184.5,
      pillars: Object.freeze([
        Object.freeze({ id: 'kru-p-west', x: 342.5, y: 187.5, radius: 2.1 }),
        Object.freeze({ id: 'kru-p-north', x: 357.5, y: 176.4, radius: 2.0 }),
        Object.freeze({ id: 'kru-p-east', x: 372.5, y: 187.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 337.0, y: 177.5, color: '#c084fc', radius: 14.0 }),
        Object.freeze({ x: 347.0, y: 193.5, color: '#fbbf24', radius: 14.5 }),
        Object.freeze({ x: 352.0, y: 173.2, color: '#a855f7', radius: 15.0 }),
        Object.freeze({ x: 368.5, y: 173.5, color: '#fbbf24', radius: 15.0 }),
        Object.freeze({ x: 369.5, y: 193.2, color: '#c084fc', radius: 14.5 }),
        Object.freeze({ x: 380.0, y: 181.0, color: '#a855f7', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 366.0, y: 184.0 }),
        Object.freeze({ x: 351.5, y: 182.8 }),
        Object.freeze({ x: 370.5, y: 181.0 }),
        Object.freeze({ x: 358.0, y: 188.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'kru-stage-1', x: 337.5, y: 181.5, label: 'Abyssal Rim Stage (West)' }),
        Object.freeze({ id: 'kru-stage-3', x: 378.0, y: 184.5, label: 'Abyssal Rim Stage (East)' }),
      ]),
      midStage: Object.freeze({ id: 'kru-corridor-stage', x: 278.0, y: 190.5, label: 'Abyssal Rift Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'kru-pad-w', x: 338.0, y: 181.6 }),
        Object.freeze({ id: 'kru-pad-nw', x: 348.5, y: 177.4 }),
        Object.freeze({ id: 'kru-pad-s', x: 357.5, y: 192.4 }),
        Object.freeze({ id: 'kru-pad-ne', x: 368.0, y: 177.2 }),
        Object.freeze({ id: 'kru-pad-e', x: 377.5, y: 184.2 }),
        Object.freeze({ id: 'kru-pad-se', x: 370.0, y: 192.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 276.0, y: 190.8 }),
      corridorUpgrade: Object.freeze({ x: 294.0, y: 188.0, kind: 'overcharge' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-kru-w', x: 348.0, y: 172.8, floorY: 194.8, style: 'onyx' }),
        Object.freeze({ id: 'stal-kru-c', x: 359.5, y: 172.2, floorY: 195.0, style: 'onyx' }),
        Object.freeze({ id: 'stal-kru-e', x: 370.5, y: 172.8, floorY: 194.6, style: 'onyx' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 358.0,
        y: 176.0,
        radius: 3.6,
        destX: 320.0,
        destY: 6.8,
        label: 'Abyssal Sovereign Updraft → 6m Alpine Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'kru-m1', kind: 'moray', name: 'Onyx Rift Moray', x: 249.0, y: 194.8, hp: 165, radius: 1.24, dropOrb: true }),
      Object.freeze({ id: 'kru-m2', kind: 'swarmer', name: 'Royal Void Spitter', x: 264.0, y: 192.8, hp: 128, radius: 1.02, dropOrb: false }),
      Object.freeze({ id: 'kru-m3', kind: 'swarmer', name: 'Royal Void Spitter', x: 274.0, y: 191.2, hp: 130, radius: 1.02, dropOrb: true }),
      Object.freeze({ id: 'kru-m4', kind: 'moray', name: 'Onyx Rift Moray', x: 290.0, y: 188.5, hp: 172, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'kru-m5', kind: 'stalker', name: 'Empress Royal Guard', x: 306.0, y: 186.2, hp: 330, radius: 1.56, dropOrb: true }),
      Object.freeze({ id: 'kru-m6', kind: 'stalker', name: 'Empress Royal Guard', x: 318.0, y: 185.0, hp: 345, radius: 1.56, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-abyssal-empress',
      kind: 'abyssal-empress',
      isFinalBoss: true,
      endgameTier: 3,
      maxPhases: 4,
      musicTheme: 'empress',
      icon: '👑',
      name: 'ABYSSAL EMPRESS',
      title: 'FINAL BOSS · Sovereign Hadal Manta-Hydra Queen',
      x: 365.0,
      y: 184.0,
      radius: 4.8,
      baseHp: 13600,
      trophyRelicId: 'krubera-empress-diadem',
      trophyName: 'Abyssal Empress Diadem',
      bonusPoints: 10000,
    }),
  }),

  // === BOSS 5 (Red Sea Reef Secret Lair): Blue Hole & The Arch -> SOLAR LEVIATHAN (v193) ===
  'blue-hole-dahab-arch': Object.freeze({
    id: 'bluehole-helios-grotto',
    levelId: 'blue-hole-dahab-arch',
    name: 'The Sunken Helios Grotto',
    veil: Object.freeze({
      id: 'bh-vault-veil',
      x: 292.2,
      y: 52.2,
      radius: 2.2,
      sealWallX: 291.0,
      sealMinY: 48.0,
      sealMaxY: 56.5,
      failsafeX: 297.5,
      label: 'Sunlit Coral Reef Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'bh-speargun-rack',
      x: 308.0,
      y: 53.8,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 305.0, y: 55.4 }),
      Object.freeze({ kind: 'dive-strobe', x: 311.0, y: 51.8 }),
      Object.freeze({ kind: 'bio-coral', x: 328.0, y: 55.5 }),
      Object.freeze({ kind: 'temple-column', x: 352.0, y: 58.5 }),
      Object.freeze({ kind: 'mayan-glyphs', x: 374.0, y: 60.2 }),
      Object.freeze({ kind: 'monolith', x: 401.5, y: 57.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 401.5, y: 66.5, side: 'bottom' }),
    ]),
    foreshadowX: 352.0,
    arena: Object.freeze({
      cx: 432.0,
      cy: 62.0,
      triggerX: 406.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 399.5,
      respawnY: 62.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'bh-p-west', x: 416.5, y: 65.5, radius: 2.1 }),
        Object.freeze({ id: 'bh-p-north', x: 431.5, y: 54.4, radius: 2.0 }),
        Object.freeze({ id: 'bh-p-east', x: 446.5, y: 65.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 411.0, y: 55.5, color: '#fde047', radius: 14.5 }),
        Object.freeze({ x: 421.0, y: 71.5, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 426.0, y: 51.2, color: '#facc15', radius: 15.5 }),
        Object.freeze({ x: 442.5, y: 51.5, color: '#fde047', radius: 15.5 }),
        Object.freeze({ x: 443.5, y: 71.2, color: '#2dd4bf', radius: 14.5 }),
        Object.freeze({ x: 454.0, y: 59.0, color: '#facc15', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 440.0, y: 62.0 }),
        Object.freeze({ x: 425.5, y: 60.8 }),
        Object.freeze({ x: 444.5, y: 59.0 }),
        Object.freeze({ x: 432.0, y: 66.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'bh-stage-1', x: 411.5, y: 59.5, label: 'Helios Rim Stage (West)' }),
        Object.freeze({ id: 'bh-stage-2', x: 431.0, y: 71.0, label: 'Helios Rim Stage (South)' }),
        Object.freeze({ id: 'bh-stage-3', x: 452.0, y: 62.5, label: 'Helios Rim Stage (East)' }),
        Object.freeze({ id: 'bh-stage-4', x: 435.0, y: 52.2, label: 'Helios Rim Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'bh-corridor-stage', x: 352.0, y: 58.2, label: 'Reef Grotto Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'bh-pad-w', x: 412.0, y: 59.6 }),
        Object.freeze({ id: 'bh-pad-nw', x: 422.5, y: 55.4 }),
        Object.freeze({ id: 'bh-pad-s', x: 431.5, y: 70.4 }),
        Object.freeze({ id: 'bh-pad-ne', x: 442.0, y: 55.2 }),
        Object.freeze({ id: 'bh-pad-e', x: 451.5, y: 62.2 }),
        Object.freeze({ id: 'bh-pad-se', x: 444.0, y: 70.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 350.0, y: 58.5 }),
      corridorUpgrade: Object.freeze({ x: 368.0, y: 60.0, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-bh-w', x: 422.0, y: 50.8, floorY: 72.8, style: 'coral' }),
        Object.freeze({ id: 'stal-bh-c', x: 433.5, y: 50.2, floorY: 73.0, style: 'coral' }),
        Object.freeze({ id: 'stal-bh-e', x: 444.5, y: 50.8, floorY: 72.6, style: 'coral' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 432.0,
        y: 54.0,
        radius: 3.6,
        destX: 304.5,
        destY: 6.0,
        label: 'Solar Caustic Updraft → Bells 6m Deco Chasm',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'bh-m1', kind: 'moray', name: 'Red Sea Sun Moray', x: 324.0, y: 55.5, hp: 108, radius: 1.2, dropOrb: true }),
      Object.freeze({ id: 'bh-m2', kind: 'swarmer', name: 'Caustic Reef Jelly', x: 339.0, y: 57.2, hp: 85, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'bh-m3', kind: 'swarmer', name: 'Caustic Reef Jelly', x: 349.0, y: 58.2, hp: 88, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'bh-m4', kind: 'moray', name: 'Red Sea Sun Moray', x: 364.0, y: 59.5, hp: 115, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'bh-m5', kind: 'stalker', name: 'Coral-Shell Stalker', x: 380.0, y: 60.8, hp: 215, radius: 1.54, dropOrb: true }),
      Object.freeze({ id: 'bh-m6', kind: 'stalker', name: 'Coral-Shell Stalker', x: 392.0, y: 61.5, hp: 225, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-solar-lobster',
      kind: 'solar-lobster',
      musicTheme: 'solar',
      icon: '🦞',
      name: 'SOLAR REEF LOBSTER',
      title: 'Colossal Radiant Red Sea Reef Lobster',
      x: 439.0,
      y: 62.0,
      radius: 4.6,
      baseHp: 4400,
      trophyRelicId: 'bluehole-solar-prism',
      trophyName: 'Solar Reef Prism',
      bonusPoints: 3000,
    }),
  }),

  // === BOSS 6 (Iceland Geothermal Secret Lair): Strýtan -> HYDROTHERMAL NAUTILUS (v193) ===
  'strytan-hydrothermal-chimneys': Object.freeze({
    id: 'strytan-caldron-vault',
    levelId: 'strytan-hydrothermal-chimneys',
    name: 'The Caldron Spire Vault',
    veil: Object.freeze({
      id: 'str-vault-veil',
      x: 276.2,
      y: 88.2,
      radius: 2.2,
      sealWallX: 275.0,
      sealMinY: 84.0,
      sealMaxY: 92.5,
      failsafeX: 281.5,
      label: 'Geothermal Basalt Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'str-speargun-rack',
      x: 292.0,
      y: 89.8,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 289.0, y: 91.4 }),
      Object.freeze({ kind: 'dive-strobe', x: 295.0, y: 87.8 }),
      Object.freeze({ kind: 'thermal-vent', x: 312.0, y: 92.2 }),
      Object.freeze({ kind: 'thermal-vent', x: 336.0, y: 95.0 }),
      Object.freeze({ kind: 'temple-column', x: 358.0, y: 96.2 }),
      Object.freeze({ kind: 'monolith', x: 385.5, y: 93.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 385.5, y: 102.5, side: 'bottom' }),
    ]),
    foreshadowX: 336.0,
    arena: Object.freeze({
      cx: 416.0,
      cy: 98.0,
      triggerX: 390.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 383.5,
      respawnY: 98.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'str-p-west', x: 400.5, y: 101.5, radius: 2.1 }),
        Object.freeze({ id: 'str-p-north', x: 415.5, y: 90.4, radius: 2.0 }),
        Object.freeze({ id: 'str-p-east', x: 430.5, y: 101.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 395.0, y: 91.5, color: '#fb923c', radius: 14.0 }),
        Object.freeze({ x: 405.0, y: 107.5, color: '#f97316', radius: 14.5 }),
        Object.freeze({ x: 410.0, y: 87.2, color: '#fbbf24', radius: 15.0 }),
        Object.freeze({ x: 426.5, y: 87.5, color: '#fb923c', radius: 15.0 }),
        Object.freeze({ x: 427.5, y: 107.2, color: '#ef4444', radius: 14.5 }),
        Object.freeze({ x: 438.0, y: 95.0, color: '#fbbf24', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 424.0, y: 98.0 }),
        Object.freeze({ x: 409.5, y: 96.8 }),
        Object.freeze({ x: 428.5, y: 95.0 }),
        Object.freeze({ x: 416.0, y: 102.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'str-stage-1', x: 395.5, y: 95.5, label: 'Caldron Rim Stage (West)' }),
        Object.freeze({ id: 'str-stage-2', x: 415.0, y: 107.0, label: 'Caldron Rim Stage (South)' }),
        Object.freeze({ id: 'str-stage-3', x: 436.0, y: 98.5, label: 'Caldron Rim Stage (East)' }),
        Object.freeze({ id: 'str-stage-4', x: 419.0, y: 88.2, label: 'Caldron Rim Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'str-corridor-stage', x: 336.0, y: 94.2, label: 'Smectite Rift Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'str-pad-w', x: 396.0, y: 95.6 }),
        Object.freeze({ id: 'str-pad-nw', x: 406.5, y: 91.4 }),
        Object.freeze({ id: 'str-pad-s', x: 415.5, y: 106.4 }),
        Object.freeze({ id: 'str-pad-ne', x: 426.0, y: 91.2 }),
        Object.freeze({ id: 'str-pad-e', x: 435.5, y: 98.2 }),
        Object.freeze({ id: 'str-pad-se', x: 428.0, y: 106.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 334.0, y: 94.5 }),
      corridorUpgrade: Object.freeze({ x: 352.0, y: 96.0, kind: 'overcharge' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-str-w', x: 406.0, y: 86.8, floorY: 108.8, style: 'basalt' }),
        Object.freeze({ id: 'stal-str-c', x: 417.5, y: 86.2, floorY: 109.0, style: 'basalt' }),
        Object.freeze({ id: 'stal-str-e', x: 428.5, y: 86.8, floorY: 108.6, style: 'basalt' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 416.0,
        y: 90.0,
        radius: 3.6,
        destX: 306.0,
        destY: 6.0,
        label: 'Geothermal Vent Updraft → Fjord 6m O2 Deco Crest',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'str-m1', kind: 'moray', name: 'Magma-Vein Moray', x: 308.0, y: 91.5, hp: 118, radius: 1.22, dropOrb: true }),
      Object.freeze({ id: 'str-m2', kind: 'swarmer', name: 'Thermal Vent Jelly', x: 323.0, y: 93.2, hp: 92, radius: 1.02, dropOrb: false }),
      Object.freeze({ id: 'str-m3', kind: 'swarmer', name: 'Thermal Vent Jelly', x: 333.0, y: 94.2, hp: 94, radius: 1.02, dropOrb: true }),
      Object.freeze({ id: 'str-m4', kind: 'moray', name: 'Magma-Vein Moray', x: 348.0, y: 95.5, hp: 124, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'str-m5', kind: 'stalker', name: 'Basalt-Armor Stalker', x: 364.0, y: 96.8, hp: 235, radius: 1.56, dropOrb: true }),
      Object.freeze({ id: 'str-m6', kind: 'stalker', name: 'Basalt-Armor Stalker', x: 376.0, y: 97.5, hp: 245, radius: 1.56, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-thermal-nautilus',
      kind: 'thermal-nautilus',
      musicTheme: 'volcanic',
      icon: '🌋',
      name: 'HYDROTHERMAL NAUTILUS',
      title: 'Armored Volcanic Smectite Spire Titan',
      endgameTier: 1,
      x: 423.0,
      y: 98.0,
      radius: 4.6,
      baseHp: 6200,
      trophyRelicId: 'strytan-magma-pearl',
      trophyName: 'Heart of the Thermal Spire',
      bonusPoints: 4600,
    }),
  }),

  // === BOSS 7 (Gypsum Crystal Maze Secret Lair): Orda Crystal Maze -> CRYSTAL BASILISK (v194) ===
  'orda-crystal-maze': Object.freeze({
    id: 'orda-selenite-vault',
    levelId: 'orda-crystal-maze',
    name: 'The Selenite Mirror Vault',
    veil: Object.freeze({
      id: 'ord-vault-veil',
      x: 186.2,
      y: 51.3,
      radius: 2.2,
      sealWallX: 185.0,
      sealMinY: 47.0,
      sealMaxY: 56.0,
      failsafeX: 191.5,
      label: 'Translucent Selenite Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'ord-speargun-rack',
      x: 202.0,
      y: 50.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 199.0, y: 51.6 }),
      Object.freeze({ kind: 'dive-strobe', x: 205.0, y: 48.0 }),
      Object.freeze({ kind: 'bio-coral', x: 222.0, y: 48.5 }),
      Object.freeze({ kind: 'temple-column', x: 246.0, y: 46.8 }),
      Object.freeze({ kind: 'mayan-glyphs', x: 268.0, y: 45.4 }),
      Object.freeze({ kind: 'monolith', x: 295.5, y: 39.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 295.5, y: 48.5, side: 'bottom' }),
    ]),
    foreshadowX: 246.0,
    arena: Object.freeze({
      cx: 326.0,
      cy: 44.0,
      triggerX: 300.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 293.5,
      respawnY: 44.2,
      pillars: Object.freeze([
        Object.freeze({ id: 'ord-p-west', x: 310.5, y: 47.5, radius: 2.1 }),
        Object.freeze({ id: 'ord-p-north', x: 325.5, y: 36.4, radius: 2.0 }),
        Object.freeze({ id: 'ord-p-east', x: 340.5, y: 47.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 305.0, y: 37.5, color: '#e879f9', radius: 14.5 }),
        Object.freeze({ x: 315.0, y: 53.5, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 320.0, y: 33.2, color: '#c084fc', radius: 15.5 }),
        Object.freeze({ x: 336.5, y: 33.5, color: '#e879f9', radius: 15.5 }),
        Object.freeze({ x: 337.5, y: 53.2, color: '#67e8f9', radius: 14.5 }),
        Object.freeze({ x: 348.0, y: 41.0, color: '#c084fc', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 334.0, y: 44.0 }),
        Object.freeze({ x: 319.5, y: 42.8 }),
        Object.freeze({ x: 338.5, y: 41.0 }),
        Object.freeze({ x: 326.0, y: 48.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'ord-stage-1', x: 305.5, y: 41.5, label: 'Selenite Rim Stage (West)' }),
        Object.freeze({ id: 'ord-stage-2', x: 325.0, y: 53.0, label: 'Selenite Rim Stage (South)' }),
        Object.freeze({ id: 'ord-stage-3', x: 346.0, y: 44.5, label: 'Selenite Rim Stage (East)' }),
        Object.freeze({ id: 'ord-stage-4', x: 329.0, y: 34.2, label: 'Selenite Rim Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'ord-corridor-stage', x: 246.0, y: 46.8, label: 'Gypsum Vault Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'ord-pad-w', x: 306.0, y: 41.6 }),
        Object.freeze({ id: 'ord-pad-nw', x: 316.5, y: 37.4 }),
        Object.freeze({ id: 'ord-pad-s', x: 325.5, y: 52.4 }),
        Object.freeze({ id: 'ord-pad-ne', x: 336.0, y: 37.2 }),
        Object.freeze({ id: 'ord-pad-e', x: 345.5, y: 44.2 }),
        Object.freeze({ id: 'ord-pad-se', x: 338.0, y: 52.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 244.0, y: 47.0 }),
      corridorUpgrade: Object.freeze({ x: 262.0, y: 45.8, kind: 'homing' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-ord-w', x: 316.0, y: 32.8, floorY: 54.8, style: 'gypsum' }),
        Object.freeze({ id: 'stal-ord-c', x: 327.5, y: 32.2, floorY: 55.0, style: 'gypsum' }),
        Object.freeze({ id: 'stal-ord-e', x: 338.5, y: 32.8, floorY: 54.6, style: 'gypsum' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 326.0,
        y: 36.0,
        radius: 3.6,
        destX: 192.0,
        destY: 6.2,
        label: 'Selenite Thermal Updraft → Orda 6m Deco Grotto',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'ord-m1', kind: 'moray', name: 'Gypsum Quartz Eel', x: 218.0, y: 48.8, hp: 102, radius: 1.2, dropOrb: true }),
      Object.freeze({ id: 'ord-m2', kind: 'swarmer', name: 'Selenite Shard Jelly', x: 233.0, y: 47.6, hp: 80, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'ord-m3', kind: 'swarmer', name: 'Selenite Shard Jelly', x: 243.0, y: 47.0, hp: 84, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ord-m4', kind: 'moray', name: 'Gypsum Quartz Eel', x: 258.0, y: 46.0, hp: 110, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'ord-m5', kind: 'stalker', name: 'Crystal-Carapace Stalker', x: 274.0, y: 45.2, hp: 205, radius: 1.54, dropOrb: true }),
      Object.freeze({ id: 'ord-m6', kind: 'stalker', name: 'Crystal-Carapace Stalker', x: 286.0, y: 44.6, hp: 215, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-crystal-basilisk',
      kind: 'crystal-basilisk',
      musicTheme: 'crystal',
      icon: '💎',
      name: 'CRYSTAL BASILISK',
      title: 'Iridescent Ural Selenite Mirror Wyrm',
      x: 333.0,
      y: 44.0,
      radius: 4.5,
      baseHp: 4100,
      trophyRelicId: 'orda-selenite-prism',
      trophyName: 'Crown of Selenite',
      bonusPoints: 2900,
    }),
  }),

  // === BOSS 8 (North Sea Submarine Wreck Secret Lair): U-1206 -> PHANTOM TORPEDO SENTINEL (v194) ===
  'u1206-north-sea-sub': Object.freeze({
    id: 'u1206-torpedo-crypt',
    levelId: 'u1206-north-sea-sub',
    name: 'The Sunken Torpedo Crypt',
    veil: Object.freeze({
      id: 'u12-vault-veil',
      x: 86.2,
      y: 73.6,
      radius: 2.2,
      sealWallX: 85.0,
      sealMinY: 69.5,
      sealMaxY: 78.0,
      failsafeX: 91.5,
      label: 'Torn Torpedo Bulkhead Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'u12-speargun-rack',
      x: 102.0,
      y: 74.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 99.0, y: 75.6 }),
      Object.freeze({ kind: 'dive-strobe', x: 105.0, y: 72.2 }),
      Object.freeze({ kind: 'thermal-vent', x: 122.0, y: 76.2 }),
      Object.freeze({ kind: 'vintage-helmet', x: 146.0, y: 76.0 }),
      Object.freeze({ kind: 'temple-column', x: 168.0, y: 75.6 }),
      Object.freeze({ kind: 'monolith', x: 195.5, y: 71.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 195.5, y: 80.5, side: 'bottom' }),
    ]),
    foreshadowX: 146.0,
    arena: Object.freeze({
      cx: 226.0,
      cy: 76.0,
      triggerX: 200.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 193.5,
      respawnY: 76.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'u12-p-west', x: 210.5, y: 79.5, radius: 2.1 }),
        Object.freeze({ id: 'u12-p-north', x: 225.5, y: 68.4, radius: 2.0 }),
        Object.freeze({ id: 'u12-p-east', x: 240.5, y: 79.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 205.0, y: 69.5, color: '#2dd4bf', radius: 14.5 }),
        Object.freeze({ x: 215.0, y: 85.5, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 220.0, y: 65.2, color: '#5eead4', radius: 15.5 }),
        Object.freeze({ x: 236.5, y: 65.5, color: '#2dd4bf', radius: 15.5 }),
        Object.freeze({ x: 237.5, y: 85.2, color: '#fbbf24', radius: 14.5 }),
        Object.freeze({ x: 248.0, y: 73.0, color: '#5eead4', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 234.0, y: 76.0 }),
        Object.freeze({ x: 219.5, y: 74.8 }),
        Object.freeze({ x: 238.5, y: 73.0 }),
        Object.freeze({ x: 226.0, y: 80.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'u12-stage-1', x: 205.5, y: 73.5, label: 'Torpedo Crypt Stage (West)' }),
        Object.freeze({ id: 'u12-stage-2', x: 225.0, y: 85.0, label: 'Torpedo Crypt Stage (South)' }),
        Object.freeze({ id: 'u12-stage-3', x: 246.0, y: 76.5, label: 'Torpedo Crypt Stage (East)' }),
        Object.freeze({ id: 'u12-stage-4', x: 229.0, y: 66.2, label: 'Torpedo Crypt Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'u12-corridor-stage', x: 146.0, y: 75.2, label: 'U-Boat Bilge Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'u12-pad-w', x: 206.0, y: 73.6 }),
        Object.freeze({ id: 'u12-pad-nw', x: 216.5, y: 69.4 }),
        Object.freeze({ id: 'u12-pad-s', x: 225.5, y: 84.4 }),
        Object.freeze({ id: 'u12-pad-ne', x: 236.0, y: 69.2 }),
        Object.freeze({ id: 'u12-pad-e', x: 245.5, y: 76.2 }),
        Object.freeze({ id: 'u12-pad-se', x: 238.0, y: 84.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 144.0, y: 75.4 }),
      corridorUpgrade: Object.freeze({ x: 162.0, y: 75.6, kind: 'rapid' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-u12-w', x: 216.0, y: 64.8, floorY: 86.8, style: 'steel' }),
        Object.freeze({ id: 'stal-u12-c', x: 227.5, y: 64.2, floorY: 87.0, style: 'steel' }),
        Object.freeze({ id: 'stal-u12-e', x: 238.5, y: 64.8, floorY: 86.6, style: 'steel' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 226.0,
        y: 68.0,
        radius: 3.6,
        destX: 34.0,
        destY: 6.2,
        label: 'Ballast Blow Updraft → U-1206 6m O2 Trapeze Bar',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'u12-m1', kind: 'moray', name: 'North Sea Hull Eel', x: 118.0, y: 74.6, hp: 112, radius: 1.22, dropOrb: true }),
      Object.freeze({ id: 'u12-m2', kind: 'swarmer', name: 'Sonar Jelly Drone', x: 133.0, y: 75.0, hp: 88, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'u12-m3', kind: 'swarmer', name: 'Sonar Jelly Drone', x: 143.0, y: 75.2, hp: 90, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'u12-m4', kind: 'moray', name: 'North Sea Hull Eel', x: 158.0, y: 75.4, hp: 118, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'u12-m5', kind: 'stalker', name: 'Torpedo-Tube Stalker', x: 174.0, y: 75.6, hp: 225, radius: 1.54, dropOrb: true }),
      Object.freeze({ id: 'u12-m6', kind: 'stalker', name: 'Torpedo-Tube Stalker', x: 186.0, y: 75.8, hp: 235, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-phantom-uboat',
      kind: 'phantom-uboat',
      musicTheme: 'uboat',
      icon: '⚓',
      name: 'PHANTOM TORPEDO SENTINEL',
      title: 'Haunted North Sea Type-VIIC U-Boat Leviathan',
      x: 233.0,
      y: 76.0,
      radius: 4.6,
      baseHp: 4650,
      trophyRelicId: 'u1206-phantom-compass',
      trophyName: 'Phantom U-Boat Gyrocompass',
      bonusPoints: 3400,
    }),
  }),

  // === BOSS 9 (Bimini Megalith Secret Lair): Bimini Road -> ORICHALCUM COLOSSUS (v195) ===
  'bimini-road-megalith': Object.freeze({
    id: 'bimini-orichalcum-sanctum',
    levelId: 'bimini-road-megalith',
    name: 'The Orichalcum Sanctum',
    veil: Object.freeze({
      id: 'bim-sanctum-veil',
      x: 149.8,
      y: 36.2,
      radius: 2.2,
      sealWallX: 148.6,
      sealMinY: 32.0,
      sealMaxY: 41.0,
      failsafeX: 155.0,
      label: 'Gilded Megalithic Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'bim-speargun-rack',
      x: 162.0,
      y: 36.5,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'temple-column', x: 159.0, y: 38.2 }),
      Object.freeze({ kind: 'dive-strobe', x: 165.0, y: 34.8 }),
      Object.freeze({ kind: 'expedition-crate', x: 184.0, y: 38.4 }),
      Object.freeze({ kind: 'temple-column', x: 208.0, y: 38.2 }),
      Object.freeze({ kind: 'vintage-helmet', x: 230.0, y: 38.0 }),
      Object.freeze({ kind: 'monolith', x: 255.5, y: 31.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 255.5, y: 40.5, side: 'bottom' }),
    ]),
    foreshadowX: 206.0,
    arena: Object.freeze({
      cx: 286.0,
      cy: 36.0,
      triggerX: 260.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 253.5,
      respawnY: 36.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'bim-p-west', x: 270.5, y: 39.5, radius: 2.1 }),
        Object.freeze({ id: 'bim-p-north', x: 285.5, y: 28.4, radius: 2.0 }),
        Object.freeze({ id: 'bim-p-east', x: 300.5, y: 39.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 265.0, y: 29.5, color: '#fbbf24', radius: 14.5 }),
        Object.freeze({ x: 275.0, y: 45.5, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 280.0, y: 25.2, color: '#fde047', radius: 15.5 }),
        Object.freeze({ x: 296.5, y: 25.5, color: '#f59e0b', radius: 15.5 }),
        Object.freeze({ x: 297.5, y: 45.2, color: '#22d3ee', radius: 14.5 }),
        Object.freeze({ x: 308.0, y: 33.0, color: '#fde047', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 294.0, y: 36.0 }),
        Object.freeze({ x: 279.5, y: 34.8 }),
        Object.freeze({ x: 298.5, y: 33.0 }),
        Object.freeze({ x: 286.0, y: 40.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'bim-stage-1', x: 265.5, y: 33.5, label: 'Orichalcum Sanctum Stage (West)' }),
        Object.freeze({ id: 'bim-stage-2', x: 285.0, y: 45.0, label: 'Orichalcum Sanctum Stage (South)' }),
        Object.freeze({ id: 'bim-stage-3', x: 306.0, y: 36.5, label: 'Orichalcum Sanctum Stage (East)' }),
        Object.freeze({ id: 'bim-stage-4', x: 289.0, y: 26.2, label: 'Orichalcum Sanctum Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'bim-corridor-stage', x: 206.0, y: 36.2, label: 'Megalith Vault Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'bim-pad-w', x: 266.0, y: 33.6 }),
        Object.freeze({ id: 'bim-pad-nw', x: 276.5, y: 29.4 }),
        Object.freeze({ id: 'bim-pad-s', x: 285.5, y: 44.4 }),
        Object.freeze({ id: 'bim-pad-ne', x: 296.0, y: 29.2 }),
        Object.freeze({ id: 'bim-pad-e', x: 305.5, y: 36.2 }),
        Object.freeze({ id: 'bim-pad-se', x: 298.0, y: 44.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 204.0, y: 36.4 }),
      corridorUpgrade: Object.freeze({ x: 222.0, y: 36.6, kind: 'overcharge' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-bim-w', x: 276.0, y: 24.8, floorY: 46.8, style: 'orichalcum' }),
        Object.freeze({ id: 'stal-bim-c', x: 287.5, y: 24.2, floorY: 47.0, style: 'orichalcum' }),
        Object.freeze({ id: 'stal-bim-e', x: 298.5, y: 24.8, floorY: 46.6, style: 'orichalcum' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 286.0,
        y: 28.0,
        radius: 3.6,
        destX: 165.0,
        destY: 6.5,
        label: 'Solar Current Updraft → Bimini 6m Turquoise Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'bim-m1', kind: 'moray', name: 'Gilded Reef Sentinel', x: 178.0, y: 36.2, hp: 100, radius: 1.2, dropOrb: true }),
      Object.freeze({ id: 'bim-m2', kind: 'swarmer', name: 'Orichalcum Scarab Drone', x: 193.0, y: 36.0, hp: 80, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'bim-m3', kind: 'swarmer', name: 'Orichalcum Scarab Drone', x: 203.0, y: 36.6, hp: 82, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'bim-m4', kind: 'moray', name: 'Gilded Reef Sentinel', x: 218.0, y: 36.4, hp: 108, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'bim-m5', kind: 'stalker', name: 'Atlantean Ward Stalker', x: 234.0, y: 36.4, hp: 205, radius: 1.52, dropOrb: true }),
      Object.freeze({ id: 'bim-m6', kind: 'stalker', name: 'Atlantean Ward Stalker', x: 246.0, y: 36.2, hp: 215, radius: 1.52, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-orichalcum-colossus',
      kind: 'orichalcum-colossus',
      musicTheme: 'atlantis',
      icon: '🏛️',
      name: 'ORICHALCUM COLOSSUS',
      title: 'Ancient Atlantean Astrolabe Guardian',
      x: 293.0,
      y: 36.0,
      radius: 4.6,
      baseHp: 4350,
      trophyRelicId: 'bimini-orichalcum-astrolabe',
      trophyName: 'Orichalcum Astrolabe',
      bonusPoints: 3100,
    }),
  }),

  // === BOSS 10 (Flooded Mine Secret Lair): Ojamo Iron Mine -> ABYSSAL DRILL-WYRM (v195) ===
  'ojamo-iron-mine': Object.freeze({
    id: 'ojamo-foundry-shaft',
    levelId: 'ojamo-iron-mine',
    name: 'The Flooded Foundry Shaft',
    veil: Object.freeze({
      id: 'oja-foundry-veil',
      x: 216.2,
      y: 68.0,
      radius: 2.2,
      sealWallX: 215.0,
      sealMinY: 64.0,
      sealMaxY: 72.5,
      failsafeX: 221.5,
      label: 'Collapsed Iron Ore Bulkhead',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'oja-speargun-rack',
      x: 232.0,
      y: 68.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 229.0, y: 69.8 }),
      Object.freeze({ kind: 'dive-strobe', x: 235.0, y: 66.2 }),
      Object.freeze({ kind: 'thermal-vent', x: 254.0, y: 70.0 }),
      Object.freeze({ kind: 'vintage-helmet', x: 278.0, y: 69.6 }),
      Object.freeze({ kind: 'expedition-crate', x: 300.0, y: 69.8 }),
      Object.freeze({ kind: 'monolith', x: 325.5, y: 63.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 325.5, y: 72.5, side: 'bottom' }),
    ]),
    foreshadowX: 276.0,
    arena: Object.freeze({
      cx: 356.0,
      cy: 68.0,
      triggerX: 330.0,
      rx: 28.0,
      ry: 13.5,
      respawnX: 323.5,
      respawnY: 68.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'oja-p-west', x: 340.5, y: 71.5, radius: 2.1 }),
        Object.freeze({ id: 'oja-p-north', x: 355.5, y: 60.4, radius: 2.0 }),
        Object.freeze({ id: 'oja-p-east', x: 370.5, y: 71.8, radius: 2.1 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 335.0, y: 61.5, color: '#f97316', radius: 14.5 }),
        Object.freeze({ x: 345.0, y: 77.5, color: '#fbbf24', radius: 14.5 }),
        Object.freeze({ x: 350.0, y: 57.2, color: '#fb923c', radius: 15.5 }),
        Object.freeze({ x: 366.5, y: 57.5, color: '#f97316', radius: 15.5 }),
        Object.freeze({ x: 367.5, y: 77.2, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 378.0, y: 65.0, color: '#fbbf24', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 364.0, y: 68.0 }),
        Object.freeze({ x: 349.5, y: 66.8 }),
        Object.freeze({ x: 368.5, y: 65.0 }),
        Object.freeze({ x: 356.0, y: 72.2 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'oja-stage-1', x: 335.5, y: 65.5, label: 'Foundry Shaft Stage (West)' }),
        Object.freeze({ id: 'oja-stage-2', x: 355.0, y: 77.0, label: 'Foundry Shaft Stage (South)' }),
        Object.freeze({ id: 'oja-stage-3', x: 376.0, y: 68.5, label: 'Foundry Shaft Stage (East)' }),
        Object.freeze({ id: 'oja-stage-4', x: 359.0, y: 58.2, label: 'Foundry Shaft Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'oja-corridor-stage', x: 276.0, y: 68.2, label: 'Iron Drift Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'oja-pad-w', x: 336.0, y: 65.6 }),
        Object.freeze({ id: 'oja-pad-nw', x: 346.5, y: 61.4 }),
        Object.freeze({ id: 'oja-pad-s', x: 355.5, y: 76.4 }),
        Object.freeze({ id: 'oja-pad-ne', x: 366.0, y: 61.2 }),
        Object.freeze({ id: 'oja-pad-e', x: 375.5, y: 68.2 }),
        Object.freeze({ id: 'oja-pad-se', x: 368.0, y: 76.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 274.0, y: 68.4 }),
      corridorUpgrade: Object.freeze({ x: 292.0, y: 68.6, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-oja-w', x: 346.0, y: 56.8, floorY: 78.8, style: 'iron' }),
        Object.freeze({ id: 'stal-oja-c', x: 357.5, y: 56.2, floorY: 79.0, style: 'iron' }),
        Object.freeze({ id: 'stal-oja-e', x: 368.5, y: 56.8, floorY: 78.6, style: 'iron' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 356.0,
        y: 60.0,
        radius: 3.6,
        destX: 233.0,
        destY: 6.2,
        label: 'Hoist-Shaft Updraft → Ojamo 6m O2 Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'oja-m1', kind: 'moray', name: 'Magnetite Bore Eel', x: 248.0, y: 68.0, hp: 112, radius: 1.22, dropOrb: true }),
      Object.freeze({ id: 'oja-m2', kind: 'swarmer', name: 'Slag Spark Drone', x: 263.0, y: 67.8, hp: 86, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'oja-m3', kind: 'swarmer', name: 'Slag Spark Drone', x: 273.0, y: 68.4, hp: 88, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'oja-m4', kind: 'moray', name: 'Magnetite Bore Eel', x: 288.0, y: 68.2, hp: 116, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'oja-m5', kind: 'stalker', name: 'Iron-Clad Shaft Stalker', x: 304.0, y: 68.2, hp: 225, radius: 1.54, dropOrb: true }),
      Object.freeze({ id: 'oja-m6', kind: 'stalker', name: 'Iron-Clad Shaft Stalker', x: 316.0, y: 68.0, hp: 235, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-drill-wyrm',
      kind: 'drill-wyrm',
      musicTheme: 'foundry',
      icon: '⚙️',
      name: 'ABYSSAL DRILL-WYRM',
      title: 'Armored Tungsten Tunneling Leviathan',
      x: 363.0,
      y: 68.0,
      radius: 4.6,
      baseHp: 4550,
      trophyRelicId: 'ojamo-tungsten-core',
      trophyName: 'Heart of the Iron Shaft',
      bonusPoints: 3300,
    }),
  }),

  // === BOSS 11 (Pacific Megalith Secret Lair): Yonaguni Monument -> RYŪJIN'S SERPENT (v201) ===
  'yonaguni-submerged-monument': Object.freeze({
    id: 'yonaguni-dragon-sanctum',
    levelId: 'yonaguni-submerged-monument',
    name: 'The Terraced Dragon Sanctum',
    veil: Object.freeze({
      id: 'yon-dragon-veil',
      x: 118.2,
      y: 52.0,
      radius: 2.3,
      sealWallX: 116.5,
      sealMinY: 47.5,
      sealMaxY: 56.5,
      failsafeX: 123.5,
      label: 'Hollow Megalith Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'yon-speargun-rack',
      x: 156.0,
      y: 52.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 153.0, y: 53.6 }),
      Object.freeze({ kind: 'dive-strobe', x: 159.0, y: 50.4 }),
      Object.freeze({ kind: 'temple-column', x: 184.0, y: 53.2 }),
      Object.freeze({ kind: 'vintage-helmet', x: 208.0, y: 53.4 }),
      Object.freeze({ kind: 'temple-column', x: 226.0, y: 53.0 }),
      Object.freeze({ kind: 'monolith', x: 242.5, y: 46.8, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 242.5, y: 55.2, side: 'bottom' }),
    ]),
    foreshadowX: 204.0,
    arena: Object.freeze({
      cx: 274.0,
      cy: 50.0,
      triggerX: 246.0,
      rx: 26.0,
      ry: 13.5,
      respawnX: 241.0,
      respawnY: 51.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-yon-w', x: 256.0, y: 50.2, radius: 2.0 }),
        Object.freeze({ id: 'pil-yon-nw', x: 269.0, y: 42.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-yon-sw', x: 269.0, y: 57.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-yon-e', x: 288.0, y: 50.0, radius: 2.0 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 255.0, y: 42.5, color: '#2dd4bf', radius: 14.5 }),
        Object.freeze({ x: 274.0, y: 39.2, color: '#f43f5e', radius: 15.5 }),
        Object.freeze({ x: 292.0, y: 43.0, color: '#2dd4bf', radius: 15.0 }),
        Object.freeze({ x: 256.0, y: 58.0, color: '#2dd4bf', radius: 14.5 }),
        Object.freeze({ x: 275.0, y: 60.5, color: '#f43f5e', radius: 15.0 }),
        Object.freeze({ x: 291.0, y: 57.5, color: '#fbbf24', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 281.0, y: 50.0 }),
        Object.freeze({ x: 266.0, y: 48.8 }),
        Object.freeze({ x: 285.0, y: 46.8 }),
        Object.freeze({ x: 274.0, y: 54.0 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'yon-stage-1', x: 251.0, y: 47.0, label: 'Megalith Sanctum Stage (West)' }),
        Object.freeze({ id: 'yon-stage-2', x: 272.0, y: 59.5, label: 'Megalith Sanctum Stage (South)' }),
        Object.freeze({ id: 'yon-stage-3', x: 292.0, y: 51.0, label: 'Megalith Sanctum Stage (East)' }),
        Object.freeze({ id: 'yon-stage-4', x: 275.0, y: 40.5, label: 'Megalith Sanctum Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'yon-corridor-stage', x: 196.0, y: 51.5, label: 'Terrace Corridor Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'yon-pad-w', x: 251.5, y: 47.5 }),
        Object.freeze({ id: 'yon-pad-s', x: 272.5, y: 59.0 }),
        Object.freeze({ id: 'yon-pad-n', x: 275.0, y: 41.0 }),
        Object.freeze({ id: 'yon-pad-e', x: 291.5, y: 51.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 198.0, y: 51.4 }),
      corridorUpgrade: Object.freeze({ x: 215.0, y: 51.3, kind: 'pierce' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-yon-w', x: 263.0, y: 39.2, floorY: 60.8, style: 'limestone' }),
        Object.freeze({ id: 'stal-yon-c', x: 275.0, y: 38.6, floorY: 61.0, style: 'limestone' }),
        Object.freeze({ id: 'stal-yon-e', x: 286.0, y: 39.2, floorY: 60.6, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 274.0,
        y: 42.0,
        radius: 3.6,
        destX: 112.0,
        destY: 6.2,
        label: 'Kuroshio Updraft → Yonaguni 6m O2 Deco Stop',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'yon-m1', kind: 'moray', name: 'Kuroshio Reef Moray', x: 176.0, y: 51.8, hp: 114, radius: 1.24, dropOrb: true }),
      Object.freeze({ id: 'yon-m2', kind: 'swarmer', name: 'Coral Dart Swarmer', x: 192.0, y: 51.4, hp: 86, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'yon-m3', kind: 'swarmer', name: 'Coral Dart Swarmer', x: 204.0, y: 51.6, hp: 88, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'yon-m4', kind: 'moray', name: 'Kuroshio Reef Moray', x: 218.0, y: 51.2, hp: 118, radius: 1.25, dropOrb: false }),
      Object.freeze({ id: 'yon-m5', kind: 'stalker', name: 'Megalith Jade Stalker', x: 232.0, y: 51.2, hp: 230, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-coral-dragon',
      kind: 'coral-dragon',
      musicTheme: 'solar',
      icon: '🐉',
      name: "RYŪJIN'S SERPENT",
      title: 'Pacific Coral Dragon Leviathan',
      x: 280.0,
      y: 50.0,
      radius: 4.6,
      baseHp: 4650,
      trophyRelicId: 'yonaguni-dragon-pearl',
      trophyName: 'Pearl of Ryūjin',
      bonusPoints: 3450,
    }),
  }),

  // === BOSS 12 (Scapa Flow Secret Lair): SMS Markgraf -> SCAPA DREADNOUGHT (v201) ===
  'sms-markgraf-scapa-flow': Object.freeze({
    id: 'markgraf-spectral-citadel',
    levelId: 'sms-markgraf-scapa-flow',
    name: 'The Spectral Armored Citadel',
    veil: Object.freeze({
      id: 'mkg-citadel-veil',
      x: 97.5,
      y: 46.5,
      radius: 2.3,
      sealWallX: 96.0,
      sealMinY: 42.0,
      sealMaxY: 51.0,
      failsafeX: 103.0,
      label: 'False Armor Plate Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'mkg-speargun-rack',
      x: 134.0,
      y: 46.5,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 131.0, y: 48.0 }),
      Object.freeze({ kind: 'dive-strobe', x: 137.0, y: 44.8 }),
      Object.freeze({ kind: 'vintage-helmet', x: 162.0, y: 47.8 }),
      Object.freeze({ kind: 'thermal-vent', x: 188.0, y: 47.6 }),
      Object.freeze({ kind: 'monolith', x: 219.5, y: 41.5, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 219.5, y: 50.5, side: 'bottom' }),
    ]),
    foreshadowX: 180.0,
    arena: Object.freeze({
      cx: 252.0,
      cy: 45.5,
      triggerX: 224.0,
      rx: 26.0,
      ry: 13.5,
      respawnX: 218.0,
      respawnY: 46.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-mkg-w', x: 234.0, y: 45.8, radius: 2.0 }),
        Object.freeze({ id: 'pil-mkg-nw', x: 247.0, y: 38.0, radius: 2.0 }),
        Object.freeze({ id: 'pil-mkg-sw', x: 247.0, y: 53.0, radius: 2.0 }),
        Object.freeze({ id: 'pil-mkg-e', x: 266.0, y: 45.5, radius: 2.0 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 233.0, y: 38.0, color: '#34d399', radius: 14.5 }),
        Object.freeze({ x: 252.0, y: 34.8, color: '#94a3b8', radius: 15.5 }),
        Object.freeze({ x: 270.0, y: 38.5, color: '#34d399', radius: 15.0 }),
        Object.freeze({ x: 234.0, y: 53.5, color: '#34d399', radius: 14.5 }),
        Object.freeze({ x: 253.0, y: 56.0, color: '#94a3b8', radius: 15.0 }),
        Object.freeze({ x: 269.0, y: 53.0, color: '#34d399', radius: 14.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 259.0, y: 45.5 }),
        Object.freeze({ x: 244.0, y: 44.4 }),
        Object.freeze({ x: 263.0, y: 42.5 }),
        Object.freeze({ x: 252.0, y: 49.5 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'mkg-stage-1', x: 229.0, y: 42.5, label: 'Citadel Stage (West)' }),
        Object.freeze({ id: 'mkg-stage-2', x: 250.0, y: 55.0, label: 'Citadel Stage (South)' }),
        Object.freeze({ id: 'mkg-stage-3', x: 270.0, y: 46.5, label: 'Citadel Stage (East)' }),
        Object.freeze({ id: 'mkg-stage-4', x: 253.0, y: 36.2, label: 'Citadel Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'mkg-corridor-stage', x: 174.0, y: 46.2, label: 'Casemate Corridor Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'mkg-pad-w', x: 229.5, y: 43.0 }),
        Object.freeze({ id: 'mkg-pad-s', x: 250.5, y: 54.5 }),
        Object.freeze({ id: 'mkg-pad-n', x: 253.0, y: 36.8 }),
        Object.freeze({ id: 'mkg-pad-e', x: 269.5, y: 47.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 176.0, y: 46.0 }),
      corridorUpgrade: Object.freeze({ x: 192.0, y: 46.0, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-mkg-w', x: 241.0, y: 34.8, floorY: 56.2, style: 'iron' }),
        Object.freeze({ id: 'stal-mkg-c', x: 253.0, y: 34.2, floorY: 56.5, style: 'iron' }),
        Object.freeze({ id: 'stal-mkg-e', x: 264.0, y: 34.8, floorY: 56.0, style: 'iron' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 252.0,
        y: 37.5,
        radius: 3.6,
        destX: 10.0,
        destY: 6.0,
        label: 'Citadel Updraft → Scapa Flow 6m O2 Stop',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'mkg-m1', kind: 'moray', name: 'Turret-Ring Moray', x: 154.0, y: 46.2, hp: 118, radius: 1.24, dropOrb: true }),
      Object.freeze({ id: 'mkg-m2', kind: 'swarmer', name: 'Spectral Signal Drone', x: 170.0, y: 46.0, hp: 88, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'mkg-m3', kind: 'swarmer', name: 'Spectral Signal Drone', x: 184.0, y: 46.2, hp: 90, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'mkg-m4', kind: 'moray', name: 'Turret-Ring Moray', x: 198.0, y: 46.0, hp: 120, radius: 1.26, dropOrb: false }),
      Object.freeze({ id: 'mkg-m5', kind: 'stalker', name: 'Dreadnought Hull Stalker', x: 210.0, y: 46.0, hp: 238, radius: 1.56, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-spectral-dreadnought',
      kind: 'spectral-dreadnought',
      musicTheme: 'uboat',
      icon: '⚓',
      name: 'SCAPA DREADNOUGHT',
      title: 'Spectral WWI Armored Battleship Leviathan',
      x: 258.0,
      y: 45.5,
      radius: 4.7,
      baseHp: 4900,
      trophyRelicId: 'markgraf-fleet-heart',
      trophyName: 'Heart of Scapa Flow',
      bonusPoints: 3650,
    }),
  }),

  // === BOSS 13 (Brazilian Sinkhole Secret Lair): Lagoa Misteriosa -> VOLTAIC EMPEROR EEL (v265) ===
  'lagoa-misteriosa-abyss': Object.freeze({
    id: 'lagoa-voltaic-sanctum',
    levelId: 'lagoa-misteriosa-abyss',
    name: 'The Voltaic Abyss Sanctum',
    veil: Object.freeze({
      id: 'lag-voltaic-veil',
      x: 243.5,
      y: 172.0,
      radius: 2.3,
      sealWallX: 242.0,
      sealMinY: 167.5,
      sealMaxY: 176.5,
      failsafeX: 249.0,
      label: 'False Dolomite Conduit Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'lag-speargun-rack',
      x: 280.0,
      y: 172.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 277.0, y: 173.4 }),
      Object.freeze({ kind: 'dive-strobe', x: 283.0, y: 170.5 }),
      Object.freeze({ kind: 'thermal-vent', x: 312.0, y: 173.2 }),
      Object.freeze({ kind: 'vintage-helmet', x: 338.0, y: 172.8 }),
      Object.freeze({ kind: 'monolith', x: 364.0, y: 166.0, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 364.0, y: 175.5, side: 'bottom' }),
    ]),
    foreshadowX: 332.0,
    arena: Object.freeze({
      cx: 398.0,
      cy: 170.0,
      triggerX: 370.0,
      rx: 26.0,
      ry: 13.5,
      respawnX: 365.0,
      respawnY: 171.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-lag-w', x: 380.0, y: 170.2, radius: 2.0 }),
        Object.freeze({ id: 'pil-lag-nw', x: 393.0, y: 162.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-lag-sw', x: 393.0, y: 177.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-lag-e', x: 412.0, y: 170.0, radius: 2.0 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 379.0, y: 162.5, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 398.0, y: 159.2, color: '#fde047', radius: 16.0 }),
        Object.freeze({ x: 416.0, y: 163.0, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 380.0, y: 178.0, color: '#22d3ee', radius: 14.5 }),
        Object.freeze({ x: 399.0, y: 180.5, color: '#fde047', radius: 15.0 }),
        Object.freeze({ x: 415.0, y: 177.5, color: '#38bdf8', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 406.0, y: 170.0 }),
        Object.freeze({ x: 390.0, y: 168.5 }),
        Object.freeze({ x: 410.0, y: 166.5 }),
        Object.freeze({ x: 398.0, y: 174.0 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'lag-stage-1', x: 375.0, y: 167.0, label: 'Voltaic Sanctum Stage (West)' }),
        Object.freeze({ id: 'lag-stage-2', x: 396.0, y: 179.5, label: 'Voltaic Sanctum Stage (South)' }),
        Object.freeze({ id: 'lag-stage-3', x: 416.0, y: 171.0, label: 'Voltaic Sanctum Stage (East)' }),
        Object.freeze({ id: 'lag-stage-4', x: 399.0, y: 160.5, label: 'Voltaic Sanctum Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'lag-corridor-stage', x: 320.0, y: 171.5, label: 'Voltaic Conduit Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'lag-pad-w', x: 375.5, y: 167.5 }),
        Object.freeze({ id: 'lag-pad-s', x: 396.5, y: 179.0 }),
        Object.freeze({ id: 'lag-pad-n', x: 399.0, y: 161.0 }),
        Object.freeze({ id: 'lag-pad-e', x: 415.5, y: 171.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 322.0, y: 171.4 }),
      corridorUpgrade: Object.freeze({ x: 339.0, y: 171.3, kind: 'rapid' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-lag-w', x: 387.0, y: 159.2, floorY: 180.8, style: 'limestone' }),
        Object.freeze({ id: 'stal-lag-c', x: 399.0, y: 158.6, floorY: 181.0, style: 'limestone' }),
        Object.freeze({ id: 'stal-lag-e', x: 410.0, y: 159.2, floorY: 180.6, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 398.0,
        y: 162.0,
        radius: 3.6,
        destX: 2.0,
        destY: 6.0,
        label: 'Cerrado Updraft → Lagoa 6m O2 Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'lag-m1', kind: 'moray', name: 'Arc-Fin Moray', x: 300.0, y: 171.8, hp: 116, radius: 1.24, dropOrb: true }),
      Object.freeze({ id: 'lag-m2', kind: 'swarmer', name: 'Spark Tetra Swarmer', x: 316.0, y: 171.4, hp: 86, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'lag-m3', kind: 'swarmer', name: 'Spark Tetra Swarmer', x: 328.0, y: 171.6, hp: 88, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'lag-m4', kind: 'moray', name: 'Arc-Fin Moray', x: 342.0, y: 171.2, hp: 120, radius: 1.25, dropOrb: false }),
      Object.freeze({ id: 'lag-m5', kind: 'stalker', name: 'Voltaic Sump Stalker', x: 356.0, y: 171.2, hp: 232, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-electric-eel',
      kind: 'electric-eel',
      musicTheme: 'kraken',
      icon: '⚡',
      name: 'VOLTAIC EMPEROR EEL',
      title: 'High-Voltage Brazilian Sinkhole Electric Eel',
      endgameTier: 2,
      x: 405.0,
      y: 170.0,
      radius: 4.5,
      baseHp: 7400,
      trophyRelicId: 'lagoa-voltaic-cell',
      trophyName: 'Voltaic Abyssal Organ',
      bonusPoints: 5500,
    }),
  }),

  // === BOSS 14 (Nordic Marble Secret Lair): Plura Marble Sump -> LOCH NESS LEVIATHAN (v265) ===
  'plura-marble-sump': Object.freeze({
    id: 'plura-highland-loch',
    levelId: 'plura-marble-sump',
    name: 'The Sunken Highland Loch',
    veil: Object.freeze({
      id: 'plu-loch-veil',
      x: 185.5,
      y: 68.5,
      radius: 2.3,
      sealWallX: 184.0,
      sealMinY: 64.0,
      sealMaxY: 73.5,
      failsafeX: 192.0,
      label: 'False Glacial Marble Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'plu-speargun-rack',
      x: 224.0,
      y: 73.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 221.0, y: 74.5 }),
      Object.freeze({ kind: 'dive-strobe', x: 227.0, y: 71.4 }),
      Object.freeze({ kind: 'vintage-helmet', x: 258.0, y: 74.8 }),
      Object.freeze({ kind: 'thermal-vent', x: 286.0, y: 74.8 }),
      Object.freeze({ kind: 'monolith', x: 315.0, y: 69.0, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 315.0, y: 78.5, side: 'bottom' }),
    ]),
    foreshadowX: 280.0,
    arena: Object.freeze({
      cx: 352.0,
      cy: 74.0,
      triggerX: 324.0,
      rx: 26.0,
      ry: 13.5,
      respawnX: 318.0,
      respawnY: 74.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-plu-w', x: 334.0, y: 74.2, radius: 2.0 }),
        Object.freeze({ id: 'pil-plu-nw', x: 347.0, y: 66.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-plu-sw', x: 347.0, y: 81.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-plu-e', x: 366.0, y: 74.0, radius: 2.0 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 333.0, y: 66.5, color: '#34d399', radius: 15.0 }),
        Object.freeze({ x: 352.0, y: 63.2, color: '#2dd4bf', radius: 16.0 }),
        Object.freeze({ x: 370.0, y: 67.0, color: '#34d399', radius: 15.0 }),
        Object.freeze({ x: 334.0, y: 82.0, color: '#38bdf8', radius: 14.5 }),
        Object.freeze({ x: 353.0, y: 84.5, color: '#34d399', radius: 15.0 }),
        Object.freeze({ x: 369.0, y: 81.5, color: '#2dd4bf', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 359.0, y: 74.0 }),
        Object.freeze({ x: 344.0, y: 72.5 }),
        Object.freeze({ x: 363.0, y: 70.5 }),
        Object.freeze({ x: 352.0, y: 78.0 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'plu-stage-1', x: 329.0, y: 71.0, label: 'Highland Loch Stage (West)' }),
        Object.freeze({ id: 'plu-stage-2', x: 350.0, y: 83.5, label: 'Highland Loch Stage (South)' }),
        Object.freeze({ id: 'plu-stage-3', x: 370.0, y: 75.0, label: 'Highland Loch Stage (East)' }),
        Object.freeze({ id: 'plu-stage-4', x: 353.0, y: 64.5, label: 'Highland Loch Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'plu-corridor-stage', x: 270.0, y: 73.8, label: 'Loch Mist Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'plu-pad-w', x: 329.5, y: 71.5 }),
        Object.freeze({ id: 'plu-pad-s', x: 350.5, y: 83.0 }),
        Object.freeze({ id: 'plu-pad-n', x: 353.0, y: 65.0 }),
        Object.freeze({ id: 'plu-pad-e', x: 369.5, y: 75.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 272.0, y: 73.8 }),
      corridorUpgrade: Object.freeze({ x: 290.0, y: 73.8, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-plu-w', x: 341.0, y: 63.2, floorY: 84.8, style: 'ice' }),
        Object.freeze({ id: 'stal-plu-c', x: 353.0, y: 62.6, floorY: 85.0, style: 'ice' }),
        Object.freeze({ id: 'stal-plu-e', x: 364.0, y: 63.2, floorY: 84.6, style: 'ice' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 352.0,
        y: 66.0,
        radius: 3.6,
        destX: 315.0,
        destY: 6.2,
        label: 'Highland Updraft → Plura 6m Fjord Deco Gallery',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'plu-m1', kind: 'moray', name: 'Peat-Kelp Eel', x: 248.0, y: 73.8, hp: 108, radius: 1.22, dropOrb: true }),
      Object.freeze({ id: 'plu-m2', kind: 'swarmer', name: 'Loch Mist Minnow', x: 264.0, y: 73.6, hp: 82, radius: 1.0, dropOrb: false }),
      Object.freeze({ id: 'plu-m3', kind: 'swarmer', name: 'Loch Mist Minnow', x: 278.0, y: 73.8, hp: 84, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'plu-m4', kind: 'moray', name: 'Peat-Kelp Eel', x: 294.0, y: 73.8, hp: 112, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'plu-m5', kind: 'stalker', name: 'Glacial Kelp Stalker', x: 308.0, y: 73.8, hp: 220, radius: 1.52, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-loch-ness',
      kind: 'loch-ness',
      musicTheme: 'frost',
      icon: '🦕',
      name: 'LOCH NESS LEVIATHAN',
      title: 'Ancient Highland Plesiosaur of the Deep',
      x: 359.0,
      y: 74.0,
      radius: 4.7,
      baseHp: 4550,
      trophyRelicId: 'plura-nessie-scale',
      trophyName: 'Highland Plesiosaur Crest',
      bonusPoints: 3150,
    }),
  }),

  // === BOSS 15 (Gulf Carrier Secret Lair): USS Oriskany -> GREAT WHITE SOVEREIGN (v267) ===
  'uss-oriskany-carrier': Object.freeze({
    id: 'oriskany-apex-trench',
    levelId: 'uss-oriskany-carrier',
    name: 'The Apex Carrier Trench',
    veil: Object.freeze({
      id: 'ori-shark-veil',
      x: 82.0,
      y: 61.0,
      radius: 2.3,
      sealWallX: 80.5,
      sealMinY: 57.0,
      sealMaxY: 65.5,
      failsafeX: 88.0,
      label: 'Buckled Stern Hull Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'ori-speargun-rack',
      x: 132.0,
      y: 61.5,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 129.0, y: 63.0 }),
      Object.freeze({ kind: 'dive-strobe', x: 135.0, y: 60.0 }),
      Object.freeze({ kind: 'vintage-helmet', x: 164.0, y: 62.6 }),
      Object.freeze({ kind: 'thermal-vent', x: 192.0, y: 62.8 }),
      Object.freeze({ kind: 'monolith', x: 215.0, y: 56.5, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 215.0, y: 65.5, side: 'bottom' }),
    ]),
    foreshadowX: 184.0,
    arena: Object.freeze({
      cx: 248.0,
      cy: 61.0,
      triggerX: 220.0,
      rx: 27.0,
      ry: 14.0,
      respawnX: 214.0,
      respawnY: 61.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-ori-w', x: 230.0, y: 61.0, radius: 2.0 }),
        Object.freeze({ id: 'pil-ori-nw', x: 244.0, y: 53.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-ori-sw', x: 244.0, y: 68.5, radius: 2.0 }),
        Object.freeze({ id: 'pil-ori-e', x: 263.0, y: 61.0, radius: 2.0 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 229.0, y: 53.5, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 248.0, y: 50.5, color: '#bae6fd', radius: 16.0 }),
        Object.freeze({ x: 267.0, y: 54.0, color: '#38bdf8', radius: 15.0 }),
        Object.freeze({ x: 230.0, y: 69.0, color: '#0ea5e9', radius: 14.5 }),
        Object.freeze({ x: 249.0, y: 71.5, color: '#7dd3fc', radius: 15.0 }),
        Object.freeze({ x: 266.0, y: 68.5, color: '#38bdf8', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 256.0, y: 61.0 }),
        Object.freeze({ x: 240.0, y: 59.5 }),
        Object.freeze({ x: 259.0, y: 57.5 }),
        Object.freeze({ x: 248.0, y: 65.0 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'ori-stage-1', x: 226.0, y: 58.0, label: 'Reef Trench Stage (West)' }),
        Object.freeze({ id: 'ori-stage-2', x: 246.0, y: 70.5, label: 'Reef Trench Stage (South)' }),
        Object.freeze({ id: 'ori-stage-3', x: 267.0, y: 62.0, label: 'Reef Trench Stage (East)' }),
        Object.freeze({ id: 'ori-stage-4', x: 249.0, y: 51.5, label: 'Reef Trench Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'ori-corridor-stage', x: 174.0, y: 61.2, label: 'Carrier Hull Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'ori-pad-w', x: 226.5, y: 58.5 }),
        Object.freeze({ id: 'ori-pad-s', x: 246.5, y: 70.0 }),
        Object.freeze({ id: 'ori-pad-n', x: 249.0, y: 52.0 }),
        Object.freeze({ id: 'ori-pad-e', x: 266.5, y: 62.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 176.0, y: 61.2 }),
      corridorUpgrade: Object.freeze({ x: 196.0, y: 61.2, kind: 'rapid' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-ori-w', x: 237.0, y: 50.2, floorY: 71.8, style: 'iron' }),
        Object.freeze({ id: 'stal-ori-c', x: 249.0, y: 49.8, floorY: 72.0, style: 'iron' }),
        Object.freeze({ id: 'stal-ori-e', x: 260.0, y: 50.2, floorY: 71.6, style: 'iron' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 248.0,
        y: 53.0,
        radius: 3.6,
        destX: 10.0,
        destY: 6.0,
        label: 'Gulf Updraft → Oriskany 6m Charter Deco Bar',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'ori-m1', kind: 'swarmer', name: 'Remora Dart', x: 156.0, y: 61.2, hp: 82, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ori-m2', kind: 'moray', name: 'Bulkhead Conger', x: 172.0, y: 61.0, hp: 108, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'ori-m3', kind: 'swarmer', name: 'Remora Dart', x: 186.0, y: 61.2, hp: 84, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ori-m4', kind: 'stalker', name: 'Blacktip Reef Hunter', x: 204.0, y: 61.2, hp: 215, radius: 1.5, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-great-white',
      kind: 'great-white',
      musicTheme: 'iron',
      icon: '🦈',
      name: 'GREAT WHITE SOVEREIGN',
      title: 'Apex Gulf Carrier-Reef Great White Shark',
      x: 256.0,
      y: 61.0,
      radius: 4.8,
      baseHp: 4650,
      trophyRelicId: 'oriskany-apex-tooth',
      trophyName: 'Fossil Megalodon Apex Fang',
      bonusPoints: 3250,
    }),
  }),

  // === BOSS 16 (Icelandic Aurora Secret Lair): Silfra & Katla -> AURORA ORCA MATRIARCH (v267) ===
  'silfra-katla-aurora-abyss': Object.freeze({
    id: 'silfra-orca-sanctuary',
    levelId: 'silfra-katla-aurora-abyss',
    name: 'The Aurora Pod Cathedral',
    veil: Object.freeze({
      id: 'sil-orca-veil',
      x: 208.0,
      y: 127.0,
      radius: 2.4,
      sealWallX: 206.5,
      sealMinY: 123.0,
      sealMaxY: 131.5,
      failsafeX: 215.0,
      label: 'False Aurora Basalt Arch',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'sil-speargun-rack',
      x: 262.0,
      y: 125.5,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 259.0, y: 127.0 }),
      Object.freeze({ kind: 'dive-strobe', x: 265.0, y: 124.0 }),
      Object.freeze({ kind: 'vintage-helmet', x: 294.0, y: 126.2 }),
      Object.freeze({ kind: 'thermal-vent', x: 322.0, y: 126.4 }),
      Object.freeze({ kind: 'monolith', x: 345.0, y: 119.5, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 345.0, y: 128.5, side: 'bottom' }),
    ]),
    foreshadowX: 314.0,
    arena: Object.freeze({
      cx: 378.0,
      cy: 124.0,
      triggerX: 350.0,
      rx: 28.0,
      ry: 14.5,
      respawnX: 344.0,
      respawnY: 124.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-sil-w', x: 360.0, y: 124.0, radius: 2.0 }),
        Object.freeze({ id: 'pil-sil-nw', x: 374.0, y: 116.0, radius: 2.0 }),
        Object.freeze({ id: 'pil-sil-sw', x: 374.0, y: 132.0, radius: 2.0 }),
        Object.freeze({ id: 'pil-sil-e', x: 393.0, y: 124.0, radius: 2.0 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 359.0, y: 116.0, color: '#38bdf8', radius: 15.5 }),
        Object.freeze({ x: 378.0, y: 113.0, color: '#34d399', radius: 16.5 }),
        Object.freeze({ x: 397.0, y: 116.5, color: '#a78bfa', radius: 15.5 }),
        Object.freeze({ x: 360.0, y: 132.5, color: '#67e8f9', radius: 15.0 }),
        Object.freeze({ x: 379.0, y: 135.0, color: '#34d399', radius: 15.5 }),
        Object.freeze({ x: 396.0, y: 132.0, color: '#38bdf8', radius: 15.0 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 386.0, y: 124.0 }),
        Object.freeze({ x: 370.0, y: 122.0 }),
        Object.freeze({ x: 390.0, y: 120.0 }),
        Object.freeze({ x: 378.0, y: 128.5 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'sil-stage-1', x: 356.0, y: 121.0, label: 'Aurora Rift Stage (West)' }),
        Object.freeze({ id: 'sil-stage-2', x: 376.0, y: 134.0, label: 'Aurora Rift Stage (South)' }),
        Object.freeze({ id: 'sil-stage-3', x: 397.0, y: 125.0, label: 'Aurora Rift Stage (East)' }),
        Object.freeze({ id: 'sil-stage-4', x: 379.0, y: 114.0, label: 'Aurora Rift Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'sil-corridor-stage', x: 304.0, y: 124.6, label: 'Subglacial Pod Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'sil-pad-w', x: 356.5, y: 121.5 }),
        Object.freeze({ id: 'sil-pad-s', x: 376.5, y: 133.5 }),
        Object.freeze({ id: 'sil-pad-n', x: 379.0, y: 114.5 }),
        Object.freeze({ id: 'sil-pad-e', x: 396.5, y: 125.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 306.0, y: 124.6 }),
      corridorUpgrade: Object.freeze({ x: 326.0, y: 124.4, kind: 'pierce' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-sil-w', x: 367.0, y: 112.8, floorY: 135.2, style: 'ice' }),
        Object.freeze({ id: 'stal-sil-c', x: 379.0, y: 112.2, floorY: 135.5, style: 'ice' }),
        Object.freeze({ id: 'stal-sil-e', x: 390.0, y: 112.8, floorY: 135.0, style: 'ice' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 378.0,
        y: 116.0,
        radius: 3.6,
        destX: -6.0,
        destY: 6.0,
        label: 'Aurora Updraft → Silfra 6m O2 Deco Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'sil-m1', kind: 'swarmer', name: 'Glacial Herring Dart', x: 286.0, y: 124.8, hp: 90, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'sil-m2', kind: 'moray', name: 'Rift Wolffish', x: 302.0, y: 124.6, hp: 118, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'sil-m3', kind: 'swarmer', name: 'Glacial Herring Dart', x: 318.0, y: 124.4, hp: 92, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'sil-m4', kind: 'stalker', name: 'Arctic Echo Scout', x: 334.0, y: 124.2, hp: 235, radius: 1.54, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-orca-whale',
      kind: 'orca-whale',
      musicTheme: 'frost',
      icon: '🐋',
      name: 'AURORA ORCA MATRIARCH',
      title: 'Sovereign Subglacial Killer Whale of the Rift',
      endgameTier: 1,
      x: 386.0,
      y: 124.0,
      radius: 4.9,
      baseHp: 5400,
      trophyRelicId: 'silfra-orca-fluke',
      trophyName: 'Aurora Orca Fluke Charm',
      bonusPoints: 4200,
    }),
  }),

  // === BOSS 17 (Micronesian Lagoon Secret Lair): Fujikawa Maru -> TRIDACNA PEARL EMPEROR (v267) ===
  'fujikawa-maru-chuuk': Object.freeze({
    id: 'chuuk-pearl-grotto',
    levelId: 'fujikawa-maru-chuuk',
    name: 'The Iridescent Pearl Grotto',
    veil: Object.freeze({
      id: 'fuj-clam-veil',
      x: 90.0,
      y: 32.5,
      radius: 2.3,
      sealWallX: 89.0,
      sealMinY: 29.0,
      sealMaxY: 36.5,
      failsafeX: 96.0,
      label: 'Coral-Encrusted Aft Bulkhead Seam',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'fuj-speargun-rack',
      x: 136.0,
      y: 37.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 133.0, y: 38.5 }),
      Object.freeze({ kind: 'dive-strobe', x: 139.0, y: 35.6 }),
      Object.freeze({ kind: 'vintage-helmet', x: 168.0, y: 39.2 }),
      Object.freeze({ kind: 'thermal-vent', x: 194.0, y: 39.4 }),
      Object.freeze({ kind: 'monolith', x: 215.0, y: 33.5, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 215.0, y: 42.5, side: 'bottom' }),
    ]),
    foreshadowX: 186.0,
    arena: Object.freeze({
      cx: 248.0,
      cy: 38.5,
      triggerX: 220.0,
      rx: 26.0,
      ry: 13.0,
      respawnX: 214.0,
      respawnY: 38.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-fuj-w', x: 230.0, y: 38.5, radius: 1.9 }),
        Object.freeze({ id: 'pil-fuj-nw', x: 244.0, y: 31.5, radius: 1.9 }),
        Object.freeze({ id: 'pil-fuj-sw', x: 244.0, y: 45.5, radius: 1.9 }),
        Object.freeze({ id: 'pil-fuj-e', x: 263.0, y: 38.5, radius: 1.9 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 229.0, y: 31.5, color: '#f472b6', radius: 15.0 }),
        Object.freeze({ x: 248.0, y: 28.5, color: '#2dd4bf', radius: 16.0 }),
        Object.freeze({ x: 267.0, y: 32.0, color: '#f472b6', radius: 15.0 }),
        Object.freeze({ x: 230.0, y: 46.0, color: '#fde047', radius: 14.5 }),
        Object.freeze({ x: 249.0, y: 48.0, color: '#5eead4', radius: 15.0 }),
        Object.freeze({ x: 266.0, y: 45.5, color: '#f472b6', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 256.0, y: 39.5 }),
        Object.freeze({ x: 241.0, y: 38.0 }),
        Object.freeze({ x: 259.0, y: 36.0 }),
        Object.freeze({ x: 248.0, y: 42.0 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'fuj-stage-1', x: 226.0, y: 35.5, label: 'Pearl Lagoon Stage (West)' }),
        Object.freeze({ id: 'fuj-stage-2', x: 246.0, y: 47.2, label: 'Pearl Lagoon Stage (South)' }),
        Object.freeze({ id: 'fuj-stage-3', x: 267.0, y: 39.5, label: 'Pearl Lagoon Stage (East)' }),
        Object.freeze({ id: 'fuj-stage-4', x: 249.0, y: 29.5, label: 'Pearl Lagoon Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'fuj-corridor-stage', x: 176.0, y: 37.8, label: 'Atoll Coral Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'fuj-pad-w', x: 226.5, y: 36.0 }),
        Object.freeze({ id: 'fuj-pad-s', x: 246.5, y: 46.8 }),
        Object.freeze({ id: 'fuj-pad-n', x: 249.0, y: 30.0 }),
        Object.freeze({ id: 'fuj-pad-e', x: 266.5, y: 40.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 178.0, y: 37.8 }),
      corridorUpgrade: Object.freeze({ x: 196.0, y: 38.0, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-fuj-w', x: 237.0, y: 28.5, floorY: 48.2, style: 'limestone' }),
        Object.freeze({ id: 'stal-fuj-c', x: 249.0, y: 28.0, floorY: 48.6, style: 'limestone' }),
        Object.freeze({ id: 'stal-fuj-e', x: 260.0, y: 28.5, floorY: 48.2, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 248.0,
        y: 31.0,
        radius: 3.6,
        destX: 10.0,
        destY: 6.0,
        label: 'Lagoon Updraft → Fujikawa 6m Masthead O2 Stop',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'fuj-m1', kind: 'swarmer', name: 'Nacre Damsel', x: 158.0, y: 37.6, hp: 78, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'fuj-m2', kind: 'moray', name: 'Atoll Coral Moray', x: 174.0, y: 37.8, hp: 102, radius: 1.2, dropOrb: false }),
      Object.freeze({ id: 'fuj-m3', kind: 'swarmer', name: 'Nacre Damsel', x: 188.0, y: 37.8, hp: 80, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'fuj-m4', kind: 'stalker', name: 'Crown-of-Thorns Sentinel', x: 204.0, y: 38.0, hp: 210, radius: 1.48, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-giant-clam',
      kind: 'giant-clam',
      musicTheme: 'kraken',
      icon: '🦪',
      name: 'TRIDACNA PEARL EMPEROR',
      title: 'Iridescent Giant Clam Monarch of Chuuk Lagoon',
      x: 256.0,
      y: 39.5,
      radius: 4.8,
      baseHp: 4500,
      trophyRelicId: 'chuuk-imperial-pearl',
      trophyName: 'Imperial Tridacna Moon-Pearl',
      bonusPoints: 3200,
    }),
  }),

  // === BOSS 18 (Jungle H2S Cenote Secret Lair): Cenote Angelita -> CRIMSON PIRANHA TRIO (v268) ===
  'cenote-angelita-river': Object.freeze({
    id: 'angelita-piranha-grotto',
    levelId: 'cenote-angelita-river',
    name: 'The Sunken Root Frenzy Grotto',
    veil: Object.freeze({
      id: 'ang-piranha-veil',
      x: 97.0,
      y: 48.0,
      radius: 2.4,
      sealWallX: 95.5,
      sealMinY: 44.0,
      sealMaxY: 52.0,
      failsafeX: 105.0,
      label: 'False Sunken-Root Limestone Veil',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'ang-speargun-rack',
      x: 164.0,
      y: 50.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 160.0, y: 51.8 }),
      Object.freeze({ kind: 'dive-strobe', x: 168.0, y: 48.2 }),
      Object.freeze({ kind: 'vintage-helmet', x: 186.0, y: 52.0 }),
      Object.freeze({ kind: 'thermal-vent', x: 204.0, y: 52.2 }),
      Object.freeze({ kind: 'monolith', x: 220.0, y: 45.5, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 220.0, y: 54.5, side: 'bottom' }),
    ]),
    foreshadowX: 196.0,
    arena: Object.freeze({
      cx: 250.0,
      cy: 50.0,
      triggerX: 224.0,
      rx: 27.0,
      ry: 13.0,
      respawnX: 218.0,
      respawnY: 50.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-ang-w', x: 233.0, y: 50.0, radius: 1.9 }),
        Object.freeze({ id: 'pil-ang-nw', x: 247.0, y: 43.0, radius: 1.9 }),
        Object.freeze({ id: 'pil-ang-sw', x: 247.0, y: 57.0, radius: 1.9 }),
        Object.freeze({ id: 'pil-ang-e', x: 265.0, y: 50.0, radius: 1.9 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 232.0, y: 43.0, color: '#fb7185', radius: 15.0 }),
        Object.freeze({ x: 250.0, y: 40.5, color: '#fde047', radius: 16.0 }),
        Object.freeze({ x: 268.0, y: 43.5, color: '#2dd4bf', radius: 15.0 }),
        Object.freeze({ x: 233.0, y: 57.5, color: '#f43f5e', radius: 14.5 }),
        Object.freeze({ x: 251.0, y: 59.5, color: '#a3e635', radius: 15.0 }),
        Object.freeze({ x: 267.0, y: 57.0, color: '#fb7185', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 258.0, y: 50.0 }),
        Object.freeze({ x: 242.0, y: 48.0 }),
        Object.freeze({ x: 261.0, y: 46.0 }),
        Object.freeze({ x: 250.0, y: 53.5 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'ang-stage-1', x: 230.0, y: 47.0, label: 'Cenote Grotto Stage (West)' }),
        Object.freeze({ id: 'ang-stage-2', x: 248.0, y: 58.5, label: 'Cenote Grotto Stage (South)' }),
        Object.freeze({ id: 'ang-stage-3', x: 268.0, y: 51.0, label: 'Cenote Grotto Stage (East)' }),
        Object.freeze({ id: 'ang-stage-4', x: 251.0, y: 41.5, label: 'Cenote Grotto Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'ang-corridor-stage', x: 194.0, y: 50.0, label: 'Sunken-Root Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'ang-pad-w', x: 230.5, y: 47.5 }),
        Object.freeze({ id: 'ang-pad-s', x: 248.5, y: 58.0 }),
        Object.freeze({ id: 'ang-pad-n', x: 251.0, y: 42.0 }),
        Object.freeze({ id: 'ang-pad-e', x: 267.5, y: 51.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 196.0, y: 50.0 }),
      corridorUpgrade: Object.freeze({ x: 208.0, y: 50.0, kind: 'rapid' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-ang-w', x: 239.0, y: 39.8, floorY: 59.5, style: 'limestone' }),
        Object.freeze({ id: 'stal-ang-c', x: 251.0, y: 39.2, floorY: 59.8, style: 'limestone' }),
        Object.freeze({ id: 'stal-ang-e', x: 262.0, y: 39.8, floorY: 59.5, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 250.0,
        y: 42.5,
        radius: 3.6,
        destX: 102.0,
        destY: 6.2,
        label: 'Cenote Updraft → Angelita 6m Jungle Skylight O2 Stop',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'ang-m1', kind: 'swarmer', name: 'Spotted Tetra Nipper', x: 178.0, y: 50.0, hp: 78, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ang-m2', kind: 'moray', name: 'Sunken-Root Gar', x: 190.0, y: 50.0, hp: 108, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'ang-m3', kind: 'swarmer', name: 'Spotted Tetra Nipper', x: 202.0, y: 50.0, hp: 82, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ang-m4', kind: 'stalker', name: 'Crimson Cichlid Scout', x: 212.0, y: 50.0, hp: 215, radius: 1.48, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-piranha-trio',
      kind: 'piranha-trio',
      musicTheme: 'kraken',
      icon: '🐟',
      name: 'CRIMSON PIRANHA TRIO',
      title: 'Synchronized Triple-Fang Jungle Cenote Pack',
      x: 258.0,
      y: 50.0,
      radius: 4.8,
      baseHp: 4600,
      trophyRelicId: 'angelita-piranha-crest',
      trophyName: 'Tri-Fang Piranha Crest',
      bonusPoints: 3300,
    }),
  }),

  // === BOSS 19 (Sargasso Sea-Wall Secret Lair): Bermuda Crystal Arch -> OLD IRONBROW TURTLE (v269) ===
  'bermuda-devils-wall': Object.freeze({
    id: 'bermuda-turtle-sanctuary',
    levelId: 'bermuda-devils-wall',
    name: 'The Grumpy Shell Terrace',
    veil: Object.freeze({
      id: 'ber-turtle-veil',
      x: 245.5,
      y: 102.0,
      radius: 2.4,
      sealWallX: 244.0,
      sealMinY: 98.0,
      sealMaxY: 106.0,
      failsafeX: 253.0,
      label: 'False Sargasso Aragonite Veil',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'ber-speargun-rack',
      x: 316.0,
      y: 100.0,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 312.0, y: 101.8 }),
      Object.freeze({ kind: 'dive-strobe', x: 320.0, y: 98.2 }),
      Object.freeze({ kind: 'vintage-helmet', x: 338.0, y: 101.8 }),
      Object.freeze({ kind: 'thermal-vent', x: 356.0, y: 102.0 }),
      Object.freeze({ kind: 'monolith', x: 371.0, y: 95.5, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 371.0, y: 104.5, side: 'bottom' }),
    ]),
    foreshadowX: 348.0,
    arena: Object.freeze({
      cx: 400.0,
      cy: 100.0,
      triggerX: 374.0,
      rx: 27.0,
      ry: 13.0,
      respawnX: 368.0,
      respawnY: 100.0,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-ber-w', x: 383.0, y: 100.0, radius: 1.9 }),
        Object.freeze({ id: 'pil-ber-nw', x: 397.0, y: 93.0, radius: 1.9 }),
        Object.freeze({ id: 'pil-ber-sw', x: 397.0, y: 107.0, radius: 1.9 }),
        Object.freeze({ id: 'pil-ber-e', x: 415.0, y: 100.0, radius: 1.9 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 382.0, y: 93.0, color: '#34d399', radius: 15.0 }),
        Object.freeze({ x: 400.0, y: 90.5, color: '#fbbf24', radius: 16.0 }),
        Object.freeze({ x: 418.0, y: 93.5, color: '#2dd4bf', radius: 15.0 }),
        Object.freeze({ x: 383.0, y: 107.5, color: '#10b981', radius: 14.5 }),
        Object.freeze({ x: 401.0, y: 109.5, color: '#fde047', radius: 15.0 }),
        Object.freeze({ x: 417.0, y: 107.0, color: '#34d399', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 408.0, y: 100.0 }),
        Object.freeze({ x: 392.0, y: 98.0 }),
        Object.freeze({ x: 411.0, y: 96.0 }),
        Object.freeze({ x: 400.0, y: 103.5 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'ber-stage-1', x: 380.0, y: 97.0, label: 'Sargasso Terrace Stage (West)' }),
        Object.freeze({ id: 'ber-stage-2', x: 398.0, y: 108.5, label: 'Sargasso Terrace Stage (South)' }),
        Object.freeze({ id: 'ber-stage-3', x: 418.0, y: 101.0, label: 'Sargasso Terrace Stage (East)' }),
        Object.freeze({ id: 'ber-stage-4', x: 401.0, y: 91.5, label: 'Sargasso Terrace Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'ber-corridor-stage', x: 344.0, y: 100.0, label: 'Aragonite Arch Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'ber-pad-w', x: 380.5, y: 97.5 }),
        Object.freeze({ id: 'ber-pad-s', x: 398.5, y: 108.0 }),
        Object.freeze({ id: 'ber-pad-n', x: 401.0, y: 92.0 }),
        Object.freeze({ id: 'ber-pad-e', x: 417.5, y: 101.5 }),
      ]),
      corridorBattery: Object.freeze({ x: 346.0, y: 100.0 }),
      corridorUpgrade: Object.freeze({ x: 358.0, y: 100.0, kind: 'pierce' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-ber-w', x: 389.0, y: 89.8, floorY: 109.5, style: 'limestone' }),
        Object.freeze({ id: 'stal-ber-c', x: 401.0, y: 89.2, floorY: 109.8, style: 'limestone' }),
        Object.freeze({ id: 'stal-ber-e', x: 412.0, y: 89.8, floorY: 109.5, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 400.0,
        y: 92.5,
        radius: 3.6,
        destX: 312.0,
        destY: 6.0,
        label: 'Sargasso Updraft → East Coral Lagoon 6m O2 Shelf',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'ber-m1', kind: 'swarmer', name: 'Sargasso Triggerfish', x: 328.0, y: 100.0, hp: 88, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ber-m2', kind: 'moray', name: 'Reef Green Moray', x: 340.0, y: 100.0, hp: 118, radius: 1.24, dropOrb: false }),
      Object.freeze({ id: 'ber-m3', kind: 'swarmer', name: 'Sargasso Triggerfish', x: 352.0, y: 100.0, hp: 90, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'ber-m4', kind: 'stalker', name: 'Grotto Snapper Guard', x: 362.0, y: 100.0, hp: 230, radius: 1.5, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-grumpy-turtle',
      kind: 'grumpy-turtle',
      musicTheme: 'kraken',
      icon: '🐢',
      name: 'OLD IRONBROW TURTLE',
      title: 'Cantankerous Ancient Sargasso Sea Turtle Sovereign',
      x: 408.0,
      y: 100.0,
      radius: 4.9,
      baseHp: 4950,
      trophyRelicId: 'bermuda-ironbrow-scute',
      trophyName: 'Ancient Ironbrow Scute Crest',
      bonusPoints: 3500,
    }),
  }),

  // === BOSS 20 (Mediterranean Ferry Secret Lair): MS Zenobia -> SCARLET LIONFISH QUEEN (v269) ===
  'ms-zenobia-ferry': Object.freeze({
    id: 'zenobia-lionfish-ballroom',
    levelId: 'ms-zenobia-ferry',
    name: 'The Sunken Plume Ballroom',
    veil: Object.freeze({
      id: 'zen-lionfish-veil',
      x: 105.0,
      y: 45.0,
      radius: 2.4,
      sealWallX: 103.5,
      sealMinY: 41.0,
      sealMaxY: 49.0,
      failsafeX: 112.0,
      label: 'False Aft Cargo Steel Bulkhead',
      silent: true,
    }),
    armory: Object.freeze({
      id: 'zen-speargun-rack',
      x: 172.0,
      y: 46.5,
      radius: 3.1,
      weaponName: 'Pneumatic Titanium Speargun',
      hint: '',
    }),
    landmarks: Object.freeze([
      Object.freeze({ kind: 'expedition-crate', x: 168.0, y: 48.2 }),
      Object.freeze({ kind: 'dive-strobe', x: 176.0, y: 44.8 }),
      Object.freeze({ kind: 'vintage-helmet', x: 194.0, y: 48.4 }),
      Object.freeze({ kind: 'thermal-vent', x: 210.0, y: 48.6 }),
      Object.freeze({ kind: 'monolith', x: 225.0, y: 42.0, side: 'top' }),
      Object.freeze({ kind: 'monolith', x: 225.0, y: 51.0, side: 'bottom' }),
    ]),
    foreshadowX: 202.0,
    arena: Object.freeze({
      cx: 254.0,
      cy: 46.5,
      triggerX: 228.0,
      rx: 27.0,
      ry: 13.0,
      respawnX: 222.0,
      respawnY: 46.5,
      pillars: Object.freeze([
        Object.freeze({ id: 'pil-zen-w', x: 237.0, y: 46.5, radius: 1.9 }),
        Object.freeze({ id: 'pil-zen-nw', x: 251.0, y: 39.5, radius: 1.9 }),
        Object.freeze({ id: 'pil-zen-sw', x: 251.0, y: 53.5, radius: 1.9 }),
        Object.freeze({ id: 'pil-zen-e', x: 269.0, y: 46.5, radius: 1.9 }),
      ]),
      lightSconces: Object.freeze([
        Object.freeze({ x: 236.0, y: 39.5, color: '#fb7185', radius: 15.0 }),
        Object.freeze({ x: 254.0, y: 37.0, color: '#f472b6', radius: 16.0 }),
        Object.freeze({ x: 272.0, y: 40.0, color: '#fde047', radius: 15.0 }),
        Object.freeze({ x: 237.0, y: 54.0, color: '#e11d48', radius: 14.5 }),
        Object.freeze({ x: 255.0, y: 56.0, color: '#c084fc', radius: 15.0 }),
        Object.freeze({ x: 271.0, y: 53.5, color: '#fb7185', radius: 14.5 }),
      ]),
      bossAnchors: Object.freeze([
        Object.freeze({ x: 262.0, y: 46.5 }),
        Object.freeze({ x: 246.0, y: 44.5 }),
        Object.freeze({ x: 265.0, y: 42.5 }),
        Object.freeze({ x: 254.0, y: 50.0 }),
      ]),
      gasCaches: Object.freeze([
        Object.freeze({ id: 'zen-stage-1', x: 234.0, y: 43.5, label: 'Ballroom Hold Stage (West)' }),
        Object.freeze({ id: 'zen-stage-2', x: 252.0, y: 55.0, label: 'Ballroom Hold Stage (South)' }),
        Object.freeze({ id: 'zen-stage-3', x: 272.0, y: 47.5, label: 'Ballroom Hold Stage (East)' }),
        Object.freeze({ id: 'zen-stage-4', x: 255.0, y: 38.0, label: 'Ballroom Hold Stage (North)' }),
      ]),
      midStage: Object.freeze({ id: 'zen-corridor-stage', x: 198.0, y: 46.5, label: 'Aft Lorry Deck Bailout Stage' }),
      pickupPads: Object.freeze([
        Object.freeze({ id: 'zen-pad-w', x: 234.5, y: 44.0 }),
        Object.freeze({ id: 'zen-pad-s', x: 252.5, y: 54.5 }),
        Object.freeze({ id: 'zen-pad-n', x: 255.0, y: 38.5 }),
        Object.freeze({ id: 'zen-pad-e', x: 271.5, y: 48.0 }),
      ]),
      corridorBattery: Object.freeze({ x: 200.0, y: 46.5 }),
      corridorUpgrade: Object.freeze({ x: 212.0, y: 46.5, kind: 'twin' }),
      stalactites: Object.freeze([
        Object.freeze({ id: 'stal-zen-w', x: 243.0, y: 36.3, floorY: 56.0, style: 'limestone' }),
        Object.freeze({ id: 'stal-zen-c', x: 255.0, y: 35.7, floorY: 56.3, style: 'limestone' }),
        Object.freeze({ id: 'stal-zen-e', x: 266.0, y: 36.3, floorY: 56.0, style: 'limestone' }),
      ]),
      exitUpdraft: Object.freeze({
        x: 254.0,
        y: 39.0,
        radius: 3.6,
        destX: 12.0,
        destY: 6.0,
        label: 'Cyprus Updraft → Zenobia 6m Mediterranean O2 Bar',
      }),
    }),
    minions: Object.freeze([
      Object.freeze({ id: 'zen-m1', kind: 'swarmer', name: 'Crimson Spine Dart', x: 184.0, y: 46.5, hp: 78, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'zen-m2', kind: 'moray', name: 'Larnaca Wreck Moray', x: 196.0, y: 46.5, hp: 104, radius: 1.22, dropOrb: false }),
      Object.freeze({ id: 'zen-m3', kind: 'swarmer', name: 'Crimson Spine Dart', x: 206.0, y: 46.5, hp: 80, radius: 1.0, dropOrb: true }),
      Object.freeze({ id: 'zen-m4', kind: 'stalker', name: 'Scorpionfish Sentinel', x: 216.0, y: 46.5, hp: 212, radius: 1.48, dropOrb: true }),
    ]),
    boss: Object.freeze({
      id: 'boss-venom-lionfish',
      kind: 'venom-lionfish',
      musicTheme: 'kraken',
      icon: '🐠',
      name: 'SCARLET LIONFISH QUEEN',
      title: 'Plumed Crimson-Zebra Venom Lionfish Sovereign',
      x: 262.0,
      y: 46.5,
      radius: 4.8,
      baseHp: 4650,
      trophyRelicId: 'zenobia-lionfish-plume',
      trophyName: 'Scarlet Lionfish Venom Plume',
      bonusPoints: 3350,
    }),
  }),
});

export function getSecretLairForLevel(levelId) {
  return (levelId && SECRET_LAIRS[levelId]) || null;
}

export function isPointInArena(arena, x, y, padM = 0) {
  if (!arena || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const rx = Math.max(4, (arena.rx || 24) + padM);
  const ry = Math.max(4, (arena.ry || 12) + padM);
  const dx = (x - arena.cx) / rx;
  const dy = (y - arena.cy) / ry;
  return dx * dx + dy * dy <= 1.0;
}

/**
 * Minimum distance from point (px, py) to segment (ax, ay) -> (bx, by).
 */
export function distPointToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

/**
 * Exact ray-circle intersection for checking whether a cover pillar shelters a diver from
 * Vortex suction or the Sweeping Bioluminescent Beam.
 */
export function isShelteredByPillar(diverX, diverY, bossX, bossY, pillars, padRadius = 0.65) {
  if (!Array.isArray(pillars) || pillars.length === 0) return null;
  const dx = bossX - diverX;
  const dy = bossY - diverY;
  const totalLen = Math.hypot(dx, dy);
  if (totalLen <= 0.5) return null;
  const ux = dx / totalLen;
  const uy = dy / totalLen;
  for (let i = 0; i < pillars.length; i++) {
    const p = pillars[i];
    const px = p.x - diverX;
    const py = p.y - diverY;
    const proj = px * ux + py * uy;
    if (proj <= 0.1 || proj >= totalLen - 0.5) continue;
    const perpSq = Math.max(0, px * px + py * py - proj * proj);
    const effR = (p.radius || 2.0) + padRadius;
    if (perpSq <= effR * effR) return p;
  }
  return null;
}

/**
 * Compute where a Sweeping Abyssal Beam terminates against the 3 cover pillars or maxRange.
 */
export function computeBeamEndPoint(originX, originY, angle, maxRange, pillars, padRadius = 0.2) {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  let bestT = maxRange;
  let hitPillar = null;
  if (Array.isArray(pillars)) {
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      const fx = originX - p.x;
      const fy = originY - p.y;
      const r = (p.radius || 2.0) + padRadius;
      const b = 2 * (fx * ux + fy * uy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) continue;
      const sqrtD = Math.sqrt(disc);
      const t = (-b - sqrtD) * 0.5;
      if (t > 0.5 && t < bestT) {
        bestT = t;
        hitPillar = p;
      }
    }
  }
  return { x: originX + ux * bestT, y: originY + uy * bestT, dist: bestT, hitPillar };
}

/**
 * Tune boss HP, recovery cadence, reinforcements & arena bailout stages to active diver count (1–4).
 */
export function computeBossDifficultyScale(humanDivers = 1, aiWingmen = 0) {
  const humans = Math.max(1, Math.min(4, Math.round(Number(humanDivers) || 1)));
  const ai = Math.max(0, Math.min(3, Math.round(Number(aiWingmen) || 0)));
  const totalDivers = Math.max(1, Math.min(4, humans + ai));
  const effWeight = Math.max(1, Math.min(4, humans + ai * 0.28));
  const hpMult = Math.round((1 + (effWeight - 1) * 0.80) * 100) / 100;
  const attackRateMult = Math.round((1 + (effWeight - 1) * 0.12) * 100) / 100;
  const damageMult = Math.round((1 + (effWeight - 1) * 0.06) * 100) / 100;
  const phase2Adds = effWeight >= 2.8 ? 3 : effWeight >= 1.65 ? 2 : 1;
  const activeStageCount = effWeight >= 3.0 ? 4 : effWeight >= 1.7 ? 3 : 2;
  return {
    humans, ai, totalDivers, effWeight, hpMult, attackRateMult, damageMult,
    phase2Adds, activeStageCount, label: `${totalDivers}-DIVER · ${hpMult.toFixed(2)}×`,
  };
}

/**
 * Endgame & Final Boss difficulty multipliers (v348).
 * Tier V bosses escalate steadily (L28/L29 -> L35 -> L37 Final Boss), culminating in
 * the 4-phase nightmare Abyssal Empress at 198m Krubera-Voronya.
 */
export function computeEndgameBossModifiers(bossSpec = null) {
  const isFinal = Boolean(bossSpec?.isFinalBoss);
  const tier = isFinal ? 3 : Math.max(0, Math.min(3, Math.round(Number(bossSpec?.endgameTier) || 0)));
  if (isFinal || tier >= 3) {
    return {
      isFinalBoss: true, endgameTier: 3, maxPhases: 4,
      damageMult: 1.62, attackRateMult: 1.55, windupMult: 0.72, stunMult: 0.58,
      lungeSpeed: 31.0, projSpeedBonus: 3.8, beamSpeedBonus: 0.36, maxStarOrbs: 4, noPhaseHealOrbs: true,
    };
  }
  if (tier === 2) {
    return {
      isFinalBoss: false, endgameTier: 2, maxPhases: 3,
      damageMult: 1.30, attackRateMult: 1.28, windupMult: 0.86, stunMult: 0.82,
      lungeSpeed: 26.5, projSpeedBonus: 2.2, beamSpeedBonus: 0.16, maxStarOrbs: 3, noPhaseHealOrbs: false,
    };
  }
  if (tier === 1) {
    return {
      isFinalBoss: false, endgameTier: 1, maxPhases: 3,
      damageMult: 1.16, attackRateMult: 1.15, windupMult: 0.92, stunMult: 0.90,
      lungeSpeed: 24.8, projSpeedBonus: 1.2, beamSpeedBonus: 0.08, maxStarOrbs: 3, noPhaseHealOrbs: false,
    };
  }
  return {
    isFinalBoss: false, endgameTier: 0, maxPhases: 3,
    damageMult: 1.0, attackRateMult: 1.0, windupMult: 1.0, stunMult: 1.0,
    lungeSpeed: 23.0, projSpeedBonus: 0, beamSpeedBonus: 0, maxStarOrbs: 3, noPhaseHealOrbs: false,
  };
}

export function makeMinionInstance(spec, hpMult = 1) {
  const scaledHp = Math.round((spec.hp || 80) * (1.0 + (hpMult - 1) * 0.36));
  return {
    id: spec.id, kind: spec.kind, name: spec.name,
    homeX: spec.x, homeY: spec.y, x: spec.x, y: spec.y, vx: 0, vy: 0, angle: Math.PI,
    radius: spec.radius || 1.1, hp: scaledHp, maxHp: scaledHp, alive: true, aggro: false,
    state: 'idle', stateTimer: 0, cooldown: spec.kind === 'swarmer' ? 0.38 : 0.55,
    hitFlash: 0, wigglePhase: Math.random() * Math.PI * 2, lungeDirX: -1, lungeDirY: 0,
    dropOrb: spec.dropOrb !== undefined ? Boolean(spec.dropOrb) : true, isBossAdd: Boolean(spec.isBossAdd),
  };
}

export function makePillarCrystals(pillars = []) {
  return pillars.map((p) => ({
    id: p.id, x: p.x, y: p.y, radius: p.radius, charge: 0, maxCharge: RESONANCE_MAX_CHARGE,
    cooldownSec: 0, dischargeAnimSec: 0, flashSec: 0, arcTargetX: 0, arcTargetY: 0,
  }));
}

export function makeStalactites(specs = []) {
  return specs.map((st) => ({
    id: st.id, x: st.x, homeY: st.y, y: st.y, floorY: st.floorY || st.y + 22, vy: 0,
    style: st.style || 'limestone', hp: STALACTITE_MAX_HP, maxHp: STALACTITE_MAX_HP,
    state: 'hanging', respawnSec: 0, flashSec: 0,
  }));
}

/**
 * Gentle Touch & Gamepad Right-Stick Aim Magnetism (~8.5°–11° soft lock cone onto nearest boss weakpoint,
 * Resonance Crystal pillar, minion, mine, orb, or stalactite, with smooth charged-shot pull) (v192 / v264).
 */
export function computeTouchAimMagnetAngle(session, rawAngle, maxConeRad = 0.15, { chargeFactor = 0 } = {}) {
  const lair = session?.secretLair;
  const diver = session?.diver;
  if (!lair?.combatMode || !diver || !Number.isFinite(rawAngle)) return rawAngle;
  const ox = diver.x;
  const oy = diver.y;
  const effCone = maxConeRad + Math.max(0, Math.min(1, chargeFactor)) * 0.045;
  const candidates = [];
  if (lair.boss?.active && !lair.boss.defeated) {
    const b = lair.boss;
    candidates.push({ x: b.x + Math.cos(b.weakAngle) * (b.radius * 1.05), y: b.y + Math.sin(b.weakAngle) * (b.radius * 1.05), prio: 1.05 });
    candidates.push({ x: b.x, y: b.y, prio: 0.9 });
  }
  for (const p of lair.pillars || []) {
    if ((p.cooldownSec || 0) <= 0.05) candidates.push({ x: p.x, y: p.y, prio: 0.92 });
  }
  for (const m of lair.minions || []) {
    if (m.alive) candidates.push({ x: m.x, y: m.y, prio: 0.85 });
  }
  for (const hz of lair.bossHazards || []) {
    if (hz.kind === 'naval-mine' || hz.kind === 'star-orb' || hz.kind === 'vent-geyser' || hz.kind === 'sun-lance' || hz.kind === 'crystal-prism' || hz.kind === 'homing-torpedo' || hz.kind === 'sun-obelisk' || (hz.kind === 'ore-gate' && !hz.dropping)) {
      candidates.push({ x: hz.x, y: hz.y, prio: 0.95 });
    }
  }
  for (const st of lair.stalactites || []) {
    if (st.state === 'hanging') candidates.push({ x: st.x, y: st.y + 1.1, prio: 0.82 });
  }
  let bestAng = rawAngle;
  let bestScore = Infinity;
  let found = false;
  for (const c of candidates) {
    const d = Math.hypot(c.x - ox, c.y - oy);
    if (d < 1.2 || d > 28) continue;
    const ang = Math.atan2(c.y - oy, c.x - ox);
    const diff = Math.abs(Math.atan2(Math.sin(ang - rawAngle), Math.cos(ang - rawAngle)));
    if (diff <= effCone) {
      const score = diff / (c.prio || 1);
      if (score < bestScore) { bestScore = score; bestAng = ang; found = true; }
    }
  }
  if (!found) return rawAngle;
  const pull = chargeFactor > 0.35 ? 0.95 : 0.86;
  const delta = Math.atan2(Math.sin(bestAng - rawAngle), Math.cos(bestAng - rawAngle));
  return rawAngle + delta * pull;
}
