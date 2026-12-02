/**
 * Unified-Air HUD Formatters, Stealth 2.0 Status Labels & Modular Gear Dock Sync (v334).
 *
 * Keeps all player-facing telemetry cohesive under auto-regulated Unified Air
 * (zero legacy EAN32 / 3-Gas Trimix leaks), surfaces Stealth 2.0 Shadow Glide
 * & quick-access Torch/Stealth toggles across desktop & mobile, and keeps main.js slim.
 */

export function formatUnifiedAirSubtitle(subtitle = '', level = null) {
  const raw = String(subtitle || '').trim();
  if (!raw) return '';
  let clean = raw
    .replace(/3-Gas\s+Trimix\s+Traverse/gi, 'Cave Traverse')
    .replace(/3-Gas\s+Trimix/gi, 'Deep Cave')
    .replace(/\b(?:Hypoxic|Normoxic)\s+Trimix\b/gi, 'Abyssal Expedition')
    .replace(/\bTrimix\b/gi, 'Deep')
    .replace(/\bEAN\d+\b/gi, 'Air')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!clean && level?.maxDepthM) {
    clean = `Max Depth ${Math.round(level.maxDepthM)}m · ${level.isWreck ? 'Wreck Expedition' : 'Cave Traverse'}`;
  }
  return clean;
}

export function formatUnifiedAlertLabel({
  autoRegulateGas = true,
  stealthStatus = null,
  mixName = 'AIR',
} = {}) {
  if (stealthStatus?.anyAlerted) {
    return { text: '⚠ FAUNA ALERTED · ARM HARPOON [F]', cls: 'dc-alerts danger' };
  }
  if ((stealthStatus?.highestSuspicion || 0) >= 0.25) {
    return { text: '👁 FAUNA SUSPICIOUS · CUT LIGHT [L]', cls: 'dc-alerts warn' };
  }
  if (stealthStatus?.shadowGlide) {
    return { text: '🕶️ SHADOW GLIDE · UNDETECTED', cls: 'dc-alerts ok stealth' };
  }
  const label = autoRegulateGas ? 'AIR' : (mixName || 'EAN32');
  return { text: `✓ ${label} · NOMINAL`, cls: 'dc-alerts ok nominal' };
}

export function formatBuddyGasReadout(bar, mateMixName = 'EAN32', autoRegulateGas = true) {
  const cleanBar = Math.max(0, Math.round(Number(bar) || 0));
  return autoRegulateGas ? `AIR ${cleanBar}b` : `${mateMixName || 'EAN32'} ${cleanBar}b`;
}

/**
 * Modular Dive Gear & Action Dock synchronization (extracted from main.js in v334).
 * Returns the updated cache key string so main.js can skip redundant DOM writes.
 */
export function syncTechGearHudView(sess, els, state = {}) {
  const {
    hudGearDockEl,
    hudDrillPill,
    hudTrimPill,
    btnHudSpear,
    btnHudTorch,
    btnHudSonar,
    hudSonarRangeEl,
    btnSonarOverlayPingEl,
    btnKitSonar,
    btnHudDpv,
    btnKitDpv,
    btnKitTorch,
    hudCcrPill,
    btnHudGearMoreEl,
    screenHud,
  } = els || {};
  if (!hudGearDockEl) return state.lastGearHudKey || '';
  if (!sess) {
    if (state.lastGearHudKey !== 'none') {
      hudGearDockEl.hidden = true;
    }
    return 'none';
  }

  const hasSonar = Boolean(sess.sonar?.equipped);
  const hasDpv = Boolean(sess.dpv?.equipped);
  const hasCcr = Boolean(sess.gear?.ccr);
  const drillsOn = Boolean(sess.drills?.enabled || sess.drills?.active);
  const activeDrillKind = sess.drills?.active?.kind || '';
  const drillsDone = sess.drills?.completedCount || 0;
  const staged = Boolean(sess.spareStageDropped);
  const activeGasBar = Math.round(sess.diveState?.tanks?.[sess.diveState?.activeGasId]?.bar ?? 0);
  const canStage = !staged && activeGasBar >= 75 && (sess.diver?.y || 0) >= 1.2;
  const cdSec = Math.ceil(sess.sonar?.cooldownSec || 0);
  const dpvPct = Math.round(sess.dpv?.batteryPct ?? 100);
  const dpvOn = Boolean(sess.dpv?.active);
  const ccrPct = Math.round(sess.diveState?.ccrScrubberPct ?? 100);
  const lbActive = Boolean(sess.salvage?.liftBagActive);
  const trimStatus = sess.salvage?.status || 'neutral';
  const trimLabel = sess.salvage?.label || '';
  const payloadKg = Math.round(sess.salvage?.payloadKg || 0);
  const torchOn = sess.diver?.torchOn !== false;
  const shadowGlide = Boolean(sess.stealthStatus?.shadowGlide);
  const nearSiltyFloor = Boolean(sess.diver?.nearSiltyFloor);
  const kickStyle = sess.diver?.finTechnique || sess.diver?.kickStyle || 'glide';
  const hasSpear = Boolean(
    sess.alwaysHarpoon ||
      (sess.secretLair?.combatMode && sess.secretLair?.weaponEquipped && !sess.secretLair?.bossDefeated)
  );
  const spearArmed = Boolean(
    sess.secretLair?.weaponEquipped &&
      (sess.secretLair?.harpoonArmed || (sess.secretLair?.combatMode && !sess.secretLair?.bossDefeated))
  );
  const hostileNear = Boolean(sess.nearbyHostile && !spearArmed);
  const spearCharging = Boolean(sess.secretLair?.charging);
  const spearCool = (sess.secretLair?.reloadSec || 0) > 0.05;
  const key = `drl:${drillsOn}:${activeDrillKind}:${drillsDone}|stg:${staged}:${canStage}|lb:${lbActive}:${trimStatus}:${payloadKg}|${hasSonar}:${cdSec}|${hasDpv}:${dpvOn}:${dpvPct}|${hasCcr}:${ccrPct}|t:${torchOn}:${shadowGlide}|fk:${nearSiltyFloor ? kickStyle : ''}|sp:${hasSpear}:${spearArmed}:${hostileNear}:${spearCharging}:${spearCool}`;
  if (key === state.lastGearHudKey) return key;

  hudGearDockEl.hidden = false;

  if (hudDrillPill) {
    hudDrillPill.hidden = !drillsOn;
    if (drillsOn) {
      if (activeDrillKind === 'mask-flood') {
        hudDrillPill.textContent = '🫧 MASK FLOOD [E]';
        hudDrillPill.className = 'gear-hud-pill drill status-strip-pill alert';
      } else if (activeDrillKind === 'torch-fail') {
        hudDrillPill.textContent = '🔦 LIGHT FAIL [L]';
        hudDrillPill.className = 'gear-hud-pill drill status-strip-pill alert';
      } else if (activeDrillKind === 'free-flow') {
        hudDrillPill.textContent = '🔧 FREE-FLOW [E]';
        hudDrillPill.className = 'gear-hud-pill drill status-strip-pill alert';
      } else {
        hudDrillPill.textContent = drillsDone > 0 ? `⚡ DRILLS · ${drillsDone}✓` : '⚡ DRILLS';
        hudDrillPill.className = 'gear-hud-pill drill status-strip-pill';
      }
    }
  }
  if (hudTrimPill) {
    if (trimLabel) {
      hudTrimPill.hidden = false;
      hudTrimPill.textContent = trimLabel;
      const trimCls = lbActive && trimStatus === 'neutral' ? 'liftbag-ok' : trimStatus;
      hudTrimPill.className = `gear-hud-pill trim status-strip-pill ${trimCls}`;
    } else if (nearSiltyFloor && kickStyle === 'flutter') {
      hudTrimPill.hidden = false;
      hudTrimPill.textContent = '⚠️ FLOOR WASH · HOLD SHIFT (FROG-KICK)';
      hudTrimPill.className = 'gear-hud-pill trim status-strip-pill heavy';
    } else if (nearSiltyFloor && kickStyle === 'frog') {
      hudTrimPill.hidden = false;
      hudTrimPill.textContent = '🐸 FROG-KICK TRIM · CLEAN';
      hudTrimPill.className = 'gear-hud-pill trim status-strip-pill liftbag-ok';
    } else {
      hudTrimPill.hidden = true;
    }
  }
  if (btnHudSpear) {
    btnHudSpear.hidden = !hasSpear;
    screenHud?.classList.toggle('harpoon-armed', spearArmed);
    if (hasSpear) {
      btnHudSpear.innerHTML = spearCharging
        ? '🔱 CHARGING...'
        : spearArmed
          ? '🔱 ARMED <span class="kbd-hint">[F]</span>'
          : '🔱 HARPOON <span class="kbd-hint">[F]</span>';
      btnHudSpear.className = `gear-hud-btn spear${spearArmed ? ' armed' : ''}${hostileNear ? ' enemy-alert' : ''}${spearCharging ? ' charging' : spearCool ? ' cooling' : ''}`;
    }
  }
  if (btnHudTorch) {
    btnHudTorch.innerHTML = torchOn
      ? '🔦 LIGHT <span class="kbd-hint">[L]</span>'
      : shadowGlide
        ? '🕶️ STEALTH <span class="kbd-hint">[L]</span>'
        : '🕶️ DARK <span class="kbd-hint">[L]</span>';
    btnHudTorch.className = `gear-hud-btn torch-stealth${!torchOn ? ' dark-active' : ''}${shadowGlide ? ' shadow-glide' : ''}`;
    btnHudTorch.setAttribute('aria-pressed', String(!torchOn));
  }
  if (btnHudSonar) {
    btnHudSonar.hidden = false;
    btnHudSonar.innerHTML = cdSec > 0 ? `📡 ${cdSec}s` : '📡 SONAR <span class="kbd-hint">[Q]</span>';
    btnHudSonar.className = `gear-hud-btn sonar ${cdSec > 0 ? 'cooling' : 'ready'}`;
  }
  if (hudSonarRangeEl) {
    const baseR = hasSonar || sess?.rigPerf?.passiveSonar ? 28 : 16;
    const effR = Math.round(baseR * (sess?.crewRole?.sonarRangeMult || 1) * (sess?.rigPerf?.sonarRangeMult || 1));
    hudSonarRangeEl.textContent = sess?.rigPerf?.passiveSonar ? `AUTO ${effR}M` : `${effR}M`;
  }
  if (btnSonarOverlayPingEl) {
    btnSonarOverlayPingEl.textContent = cdSec > 0 ? `${cdSec}s` : 'PING';
    btnSonarOverlayPingEl.classList.toggle('cooling', cdSec > 0);
  }
  if (btnKitSonar) {
    btnKitSonar.hidden = false;
    btnKitSonar.innerHTML = `<span class="kit-item-label">${cdSec > 0 ? `📡 Sonar (${cdSec}s)` : '📡 Sonar'}</span><span class="kbd-hint kit-kbd">Q</span>`;
    btnKitSonar.className = `kit-item sonar${cdSec > 0 ? ' low' : ''}`;
  }
  if (btnHudDpv) {
    btnHudDpv.hidden = !hasDpv;
    if (hasDpv) {
      btnHudDpv.textContent = dpvPct <= 0 ? '🔋 SCOOTER 0%' : dpvOn ? `🛴 SCOOTER ON · ${dpvPct}%` : `🛴 SCOOTER ${dpvPct}%`;
      btnHudDpv.className = `gear-hud-btn dpv ${dpvPct <= 0 ? 'empty' : dpvOn ? 'active' : ''}`;
    }
  }
  if (btnKitDpv) {
    btnKitDpv.hidden = !hasDpv;
    if (hasDpv) {
      btnKitDpv.innerHTML = `<span class="kit-item-label">${dpvPct <= 0 ? '🔋 Scooter 0%' : dpvOn ? `🛴 Scooter ON · ${dpvPct}%` : `🛴 Scooter ${dpvPct}%`}</span><span class="kbd-hint kit-kbd">V</span>`;
      btnKitDpv.className = `kit-item dpv${dpvPct <= 0 ? ' low' : dpvOn ? ' active' : ''}`;
    }
  }
  if (btnKitTorch) {
    btnKitTorch.innerHTML = `<span class="kit-item-label">${torchOn ? '🔦 Torch: On' : '🕶️ Torch: Off (Stealth)'}</span><span class="kbd-hint kit-kbd">L</span>`;
    btnKitTorch.className = `kit-item torch${torchOn ? ' active' : ''}`;
  }
  if (hudCcrPill) {
    hudCcrPill.hidden = !hasCcr;
    if (hasCcr) {
      hudCcrPill.textContent = ccrPct <= 0 ? '🫁 CCR BAILOUT' : `🫁 CCR ${ccrPct}%`;
      hudCcrPill.className = `gear-hud-pill ccr status-strip-pill ${ccrPct < 20 ? 'low' : ''}`;
    }
  }
  if (btnHudGearMoreEl) {
    btnHudGearMoreEl.classList.toggle(
      'has-active',
      Boolean(staged || lbActive || dpvOn || state.shearwaterOpen || state.signalWheelOpen)
    );
  }
  return key;
}
