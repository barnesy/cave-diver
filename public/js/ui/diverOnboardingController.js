/**
 * First-Time Diver Onboarding Modal Controller (v344).
 *
 * Greets new divers without a saved callsign (or anyone clicking Dive without one)
 * with a clean, single-screen Callsign + Live Animated Avatar picker so players can
 * jump straight into Level 1 in seconds without hunting inside the ☰ Menu.
 */

import {
  AVATAR_SKIN_PRESETS,
  AVATAR_HAIR_PRESETS,
  AVATAR_FEMALE_HAIRSTYLES,
  AVATAR_MALE_HAIRSTYLES,
  normalizePlayerAvatar,
  loadPlayerAvatar,
  savePlayerAvatar,
  randomizePlayerAvatar,
  buildTopsideSpecFromAvatar,
} from '../game/playerAvatar.js';
import { drawTopsidePerson } from '../game/renderers/topsidePeopleRenderer.js';
import { escapeHtml } from '../util/common.js';

const CALLSIGN_KEY = 'caveDiverCallsign';
const ONBOARDED_KEY = 'caveDiverOnboarded_v1';

const FUN_CALLSIGNS = Object.freeze([
  'ReefHawk',
  'BlueFin',
  'CoralFox',
  'MantaRay',
  'TideRunner',
  'CenoteKid',
  'DeepScout',
  'KelpDrifter',
  'Nautilus7',
  'SumpDiver',
  'Pelagic',
  'Barracuda',
  'Halocline',
  'LagoonAce',
]);

const SWIM_SWATCHES = Object.freeze([
  { id: 'cyan', label: 'Lagoon Cyan', hex: '#0ea5e9', accent: '#f0f9ff' },
  { id: 'coral', label: 'Reef Coral', hex: '#f43f5e', accent: '#fde047' },
  { id: 'emerald', label: 'Cenote Jade', hex: '#10b981', accent: '#fef08a' },
  { id: 'amber', label: 'Zissou Gold', hex: '#f59e0b', accent: '#0f172a' },
  { id: 'violet', label: 'Abyss Violet', hex: '#8b5cf6', accent: '#38bdf8' },
  { id: 'noir', label: 'Stealth Slate', hex: '#1e293b', accent: '#22d3ee' },
]);

export function pickRandomDiverCallsign(rng = Math.random) {
  const idx = Math.floor(rng() * FUN_CALLSIGNS.length) % FUN_CALLSIGNS.length;
  return FUN_CALLSIGNS[idx];
}

export function needsDiverOnboarding(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  try {
    const savedCallsign = String(storage.getItem(CALLSIGN_KEY) || '').trim();
    return savedCallsign.length === 0;
  } catch {
    return false;
  }
}

export function createDiverOnboardingController({
  sanitizeCallsign,
  onProfileSaved,
  onComplete,
  onConnectGitHub,
  isGitHubAuthenticated,
  onOpenFullStudio,
  showToast,
} = {}) {
  const modal = document.getElementById('modal-diver-onboarding');
  const kickerEl = document.getElementById('onboard-kicker');
  const titleEl = document.getElementById('onboard-title');
  const canvas = document.getElementById('onboard-avatar-canvas');
  const ctx = canvas?.getContext?.('2d') || null;
  const previewActionsEl = document.getElementById('onboard-preview-actions');
  const callsignBadgeEl = document.getElementById('onboard-callsign-badge');
  const stepAvatarEl = document.getElementById('onboard-step-avatar');
  const stepGithubEl = document.getElementById('onboard-step-github');
  const footerStep1El = document.getElementById('onboard-footer-step1');
  const footerStep2El = document.getElementById('onboard-footer-step2');
  const inputEl = document.getElementById('onboard-callsign-input');
  const btnRandName = document.getElementById('btn-onboard-rand-name');
  const btnGenderF = document.getElementById('btn-onboard-gender-f');
  const btnGenderM = document.getElementById('btn-onboard-gender-m');
  const skinRow = document.getElementById('onboard-skin-row');
  const hairRow = document.getElementById('onboard-hair-row');
  const swimRow = document.getElementById('onboard-swim-row');
  const btnCycleHair = document.getElementById('btn-onboard-cycle-hair');
  const btnRandAvatar = document.getElementById('btn-onboard-rand-avatar');
  const btnBack = document.getElementById('btn-onboard-back');
  const btnFullStudio = document.getElementById('btn-onboard-full-studio');
  const btnSubmit = document.getElementById('btn-onboard-submit');
  const btnConnectGh = document.getElementById('btn-onboard-github');
  const btnSkipGh = document.getElementById('btn-onboard-skip-gh');

  let draftAvatar = normalizePlayerAvatar(loadPlayerAvatar());
  let rafId = 0;
  let pendingCallback = null;
  let isOpen = false;
  let currentStep = 1;
  let savedCallsignCache = '';
  let savedAvatarCache = null;

  function setStep(step) {
    currentStep = step === 2 ? 2 : 1;
    const isStep2 = currentStep === 2;
    const alreadyGh = Boolean(typeof isGitHubAuthenticated === 'function' && isGitHubAuthenticated());
    if (kickerEl) {
      kickerEl.textContent = isStep2
        ? 'Step 2 of 2 · Global Leaderboards & Cloud Save'
        : alreadyGh
          ? 'Welcome to Techno Dive'
          : 'Step 1 of 2 · Welcome to Techno Dive';
    }
    if (titleEl) {
      titleEl.textContent = isStep2 ? 'Connect GitHub Account' : 'Create Your Diver';
    }
    if (stepAvatarEl) stepAvatarEl.hidden = isStep2;
    if (stepGithubEl) stepGithubEl.hidden = !isStep2;
    if (footerStep1El) footerStep1El.hidden = isStep2;
    if (footerStep2El) footerStep2El.hidden = !isStep2;
    if (previewActionsEl) previewActionsEl.hidden = isStep2;
    if (callsignBadgeEl) {
      callsignBadgeEl.hidden = !isStep2;
      if (isStep2 && savedCallsignCache) callsignBadgeEl.textContent = `🤿 ${savedCallsignCache}`;
    }
    if (btnBack) btnBack.hidden = !isStep2;
    if (btnFullStudio) btnFullStudio.hidden = isStep2;
    if (btnSubmit) {
      btnSubmit.textContent = alreadyGh ? '🤿 Start Diving →' : 'Next: Leaderboards & GitHub →';
    }
  }

  const cleanName = (raw) =>
    typeof sanitizeCallsign === 'function'
      ? sanitizeCallsign(raw)
      : String(raw || '').replace(/[^\w\- ]+/g, '').trim().slice(0, 16);

  function renderSwatches() {
    if (btnGenderF) btnGenderF.classList.toggle('active', draftAvatar.gender !== 'male');
    if (btnGenderM) btnGenderM.classList.toggle('active', draftAvatar.gender === 'male');

    const activeSkin = (
      draftAvatar.skinHex ||
      AVATAR_SKIN_PRESETS[draftAvatar.skinIdx]?.skin ||
      ''
    ).toLowerCase();
    const activeHair = (
      draftAvatar.hairHex ||
      AVATAR_HAIR_PRESETS[draftAvatar.hairIdx]?.color ||
      ''
    ).toLowerCase();
    const activeSwim = (draftAvatar.swimPrimaryHex || '').toLowerCase();

    if (skinRow) {
      const picks = AVATAR_SKIN_PRESETS.slice(0, 6);
      skinRow.innerHTML = picks
        .map((s) => {
          const hex = s.skin || '';
          const act = activeSkin === hex.toLowerCase();
          return `<button type="button" class="onb-swatch${act ? ' active' : ''}" data-skin="${s.id}" style="background:${hex}" title="${escapeHtml(s.label)}" aria-label="${escapeHtml(s.label)}"></button>`;
        })
        .join('');
    }
    if (hairRow) {
      const picks = AVATAR_HAIR_PRESETS.slice(0, 6);
      hairRow.innerHTML = picks
        .map((h) => {
          const hex = h.color || h.hex || '#3b2414';
          const act = activeHair === hex.toLowerCase();
          return `<button type="button" class="onb-swatch${act ? ' active' : ''}" data-hair="${h.id}" style="background:${hex}" title="${escapeHtml(h.label)}" aria-label="${escapeHtml(h.label)}"></button>`;
        })
        .join('');
    }
    if (swimRow) {
      swimRow.innerHTML = SWIM_SWATCHES
        .map((sw) => {
          const act = activeSwim === (sw.hex || '').toLowerCase();
          return `<button type="button" class="onb-swatch${act ? ' active' : ''}" data-swim="${sw.id}" style="background:${sw.hex}" title="${escapeHtml(sw.label)}" aria-label="${escapeHtml(sw.label)}"></button>`;
        })
        .join('');
    }
  }

  function renderAvatarFrame(ts) {
    if (!isOpen || !ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const t = ts * 0.001;
    ctx.clearRect(0, 0, w, h);

    // Sunlit tropical dock backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#0ea5e9');
    sky.addColorStop(0.65, '#38bdf8');
    sky.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.72);

    const water = ctx.createLinearGradient(0, h * 0.72, 0, h);
    water.addColorStop(0, '#0284c7');
    water.addColorStop(1, '#082f49');
    ctx.fillStyle = water;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Dock plank deck
    ctx.fillStyle = '#78350f';
    ctx.fillRect(18, h - 22, w - 36, 12);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(18, h - 22, w - 36, 4);

    const spec = buildTopsideSpecFromAvatar(draftAvatar, {
      dance: 'wave-hello',
      expression: 'happy',
      mood: 'hyped',
    });
    drawTopsidePerson(ctx, Math.round(w * 0.5), h - 20, Math.round(h * 0.42), t, spec);

    rafId = requestAnimationFrame(renderAvatarFrame);
  }

  function startAnim() {
    if (typeof requestAnimationFrame !== 'function' || !ctx || !canvas) return;
    if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(renderAvatarFrame);
  }

  function stopAnim() {
    if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function open({ onDone = null, initialCallsign = '' } = {}) {
    if (!modal) return false;
    pendingCallback = typeof onDone === 'function' ? onDone : null;
    draftAvatar = normalizePlayerAvatar(loadPlayerAvatar());
    if (inputEl) {
      const existing = cleanName(initialCallsign || localStorage.getItem(CALLSIGN_KEY) || '');
      inputEl.value = existing || '';
      inputEl.classList.remove('invalid');
    }
    renderSwatches();
    setStep(1);
    modal.hidden = false;
    isOpen = true;
    startAnim();
    setTimeout(() => inputEl?.focus(), 60);
    return true;
  }

  function close() {
    if (!modal) return;
    isOpen = false;
    stopAnim();
    modal.hidden = true;
  }

  function finishAndDive({ autoLaunch = true } = {}) {
    const callsign = savedCallsignCache || cleanName(inputEl?.value || '') || pickRandomDiverCallsign();
    const avatar = savedAvatarCache || savePlayerAvatar({ ...draftAvatar, configured: true });
    close();
    const cb = pendingCallback;
    pendingCallback = null;
    onComplete?.({ callsign, avatar, autoLaunch });
    showToast?.(`🤿 Welcome, ${callsign}!`, 2.4);
    cb?.(callsign, avatar);
  }

  function submit() {
    let callsign = cleanName(inputEl?.value || '');
    if (!callsign) {
      callsign = pickRandomDiverCallsign();
      if (inputEl) inputEl.value = callsign;
    }
    const savedAvatar = savePlayerAvatar({ ...draftAvatar, configured: true });
    savedCallsignCache = callsign;
    savedAvatarCache = savedAvatar;
    try {
      localStorage.setItem(CALLSIGN_KEY, callsign);
      localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {}
    onProfileSaved?.({ callsign, avatar: savedAvatar });

    const alreadyGh = Boolean(typeof isGitHubAuthenticated === 'function' && isGitHubAuthenticated());
    if (alreadyGh || !stepGithubEl) {
      finishAndDive({ autoLaunch: true });
      return;
    }
    setStep(2);
  }

  btnRandName?.addEventListener('click', () => {
    if (inputEl) {
      inputEl.value = pickRandomDiverCallsign();
      inputEl.focus();
    }
  });

  btnGenderF?.addEventListener('click', () => {
    draftAvatar = normalizePlayerAvatar({ ...draftAvatar, gender: 'female', hairStyle: AVATAR_FEMALE_HAIRSTYLES[0].id });
    renderSwatches();
  });
  btnGenderM?.addEventListener('click', () => {
    draftAvatar = normalizePlayerAvatar({ ...draftAvatar, gender: 'male', hairStyle: AVATAR_MALE_HAIRSTYLES[0].id });
    renderSwatches();
  });

  skinRow?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-skin]');
    if (!b) return;
    const idx = AVATAR_SKIN_PRESETS.findIndex((s) => s.id === b.dataset.skin);
    if (idx < 0) return;
    const preset = AVATAR_SKIN_PRESETS[idx];
    draftAvatar = normalizePlayerAvatar({ ...draftAvatar, skinIdx: idx, skinHex: preset.skin });
    renderSwatches();
  });

  hairRow?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hair]');
    if (!b) return;
    const idx = AVATAR_HAIR_PRESETS.findIndex((h) => h.id === b.dataset.hair);
    if (idx < 0) return;
    const preset = AVATAR_HAIR_PRESETS[idx];
    draftAvatar = normalizePlayerAvatar({ ...draftAvatar, hairIdx: idx, hairHex: preset.color });
    renderSwatches();
  });

  swimRow?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-swim]');
    if (!b) return;
    const sw = SWIM_SWATCHES.find((s) => s.id === b.dataset.swim);
    if (!sw) return;
    draftAvatar = normalizePlayerAvatar({ ...draftAvatar, swimPrimaryHex: sw.hex, swimAccentHex: sw.accent });
    renderSwatches();
  });

  btnCycleHair?.addEventListener('click', () => {
    const list = draftAvatar.gender === 'male' ? AVATAR_MALE_HAIRSTYLES : AVATAR_FEMALE_HAIRSTYLES;
    const curIdx = list.findIndex((h) => h.id === draftAvatar.hairStyle);
    const next = list[(curIdx + 1) % list.length];
    draftAvatar = normalizePlayerAvatar({ ...draftAvatar, hairStyle: next.id });
    renderSwatches();
  });

  btnRandAvatar?.addEventListener('click', () => {
    draftAvatar = normalizePlayerAvatar(randomizePlayerAvatar(draftAvatar.gender));
    renderSwatches();
  });

  btnFullStudio?.addEventListener('click', () => {
    const callsign = cleanName(inputEl?.value || '') || pickRandomDiverCallsign();
    const savedAvatar = savePlayerAvatar({ ...draftAvatar, configured: true });
    try {
      localStorage.setItem(CALLSIGN_KEY, callsign);
      localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {}
    close();
    pendingCallback = null;
    onComplete?.({ callsign, avatar: savedAvatar });
    onOpenFullStudio?.();
  });

  btnBack?.addEventListener('click', () => setStep(1));
  btnSkipGh?.addEventListener('click', () => finishAndDive({ autoLaunch: true }));
  btnConnectGh?.addEventListener('click', () => {
    try {
      sessionStorage.setItem('caveDiverAutoLaunchPostGh', '1');
    } catch {}
    const started = typeof onConnectGitHub === 'function' ? onConnectGitHub() : false;
    if (started === false) {
      // Local/unconfigured OAuth fallback: don't block the player, dive right in!
      finishAndDive({ autoLaunch: true });
    }
  });
  btnSubmit?.addEventListener('click', submit);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });

  return {
    open,
    close,
    submit,
    setStep,
    getStep: () => currentStep,
    isOpen: () => isOpen,
  };
}
