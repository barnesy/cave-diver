/**
 * Interactive Diver Avatar Creator Controller (v296)
 *
 * Allows first-time & returning divers to customize their topside avatar
 * (Male/Female, body shape, skin tone, hair color, bathing suit style & colors),
 * spin Front / Side / Back, preview their live dock jump-in animation, and save
 * so their exact avatar appears across topside docks, boats, site jump-ins & victory dances.
 */

import {
  AVATAR_SKIN_PRESETS,
  AVATAR_SKIN_UNDERTONES,
  AVATAR_HAIR_PRESETS,
  AVATAR_ACCESSORIES,
  AVATAR_SWIM_PATTERNS,
  AVATAR_FACIAL_HAIR,
  AVATAR_EYE_COLORS,
  AVATAR_LIP_TINTS,
  AVATAR_FEMALE_HAIRSTYLES,
  AVATAR_MALE_HAIRSTYLES,
  AVATAR_FEMALE_BODIES,
  AVATAR_MALE_BODIES,
  AVATAR_FEMALE_TOP_STYLES,
  AVATAR_FEMALE_SWIMS,
  AVATAR_MALE_SWIMS,
  HOME_DOCK_DANCES,
  TOPSIDE_TIME_PRESETS,
  loadPlayerAvatar,
  savePlayerAvatar,
  loadSavedAvatarOutfits,
  saveAvatarOutfitSlot,
  randomizePlayerAvatar,
  normalizePlayerAvatar,
  resolveAvatarSkinColors,
  resolveAvatarHairColor,
  resolveAvatarSwimColors,
  sampleSkinToneSpectrum,
  buildTopsideSpecFromAvatar,
  triggerAvatarSiteJump,
  getHomeDockAvatarDance,
  cycleHomeDockAvatarDance,
  getTopsideTimeOfDay,
  setTopsideTimeOfDay,
  cycleTopsideTimeOfDay,
  getTopsideLightingProfile,
} from '../game/playerAvatar.js';
import {
  drawTopsidePerson,
  drawPlayerAvatarSiteJump,
  drawSquadCannonballEvent,
  drawFestiveStringLights,
  drawBeachUmbrella,
} from '../game/renderers/topsidePeopleRenderer.js';

export function createAvatarCreatorController({
  setHomeMenuOpen = null,
  showToast = null,
  getActiveLevelId = () => '',
  onAvatarSaved = null,
  onPlayJumpSfx = null,
  onDanceChanged = null,
  onLaunchCannonball = null,
} = {}) {
  const modalEl = document.getElementById('avatar-creator-modal');
  const closeBtn = document.getElementById('btn-avatar-creator-close');
  const saveBtn = document.getElementById('btn-avatar-creator-save');
  const jumpTestBtn = document.getElementById('btn-avatar-test-jump');
  const cannonTestBtn = document.getElementById('btn-avatar-test-cannonball');
  const dockCannonBtn = document.getElementById('btn-avatar-dock-cannonball');
  const lightingBtn = document.getElementById('btn-avatar-lighting');
  const previewCanvas = document.getElementById('avatar-creator-canvas');
  const viewBtns = Array.from(document.querySelectorAll('[data-avatar-view]'));
  const tabBtns = Array.from(document.querySelectorAll('[data-av-tab]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-av-panel]'));
  const genderBtns = Array.from(document.querySelectorAll('[data-avatar-gender]'));
  const bodyHost = document.getElementById('avatar-body-pills');
  const skinHost = document.getElementById('avatar-skin-swatches');
  const skinPicker = document.getElementById('avatar-skin-picker');
  const skinSlider = document.getElementById('avatar-skin-slider');
  const skinUndertoneHost = document.getElementById('avatar-skin-undertones');
  const hairHost = document.getElementById('avatar-hair-swatches');
  const hairPicker = document.getElementById('avatar-hair-picker');
  const hairStyleHost = document.getElementById('avatar-hairstyle-pills');
  const facialSection = document.getElementById('avatar-facial-section');
  const facialHost = document.getElementById('avatar-facial-pills');
  const eyeHost = document.getElementById('avatar-eye-swatches');
  const lipSection = document.getElementById('avatar-lip-section');
  const lipHost = document.getElementById('avatar-lip-swatches');
  const outfitSlotsHost = document.getElementById('avatar-outfit-slots');
  const randomizeBtn = document.getElementById('btn-avatar-randomize');
  const accessoryHost = document.getElementById('avatar-accessory-pills');
  const topSection = document.getElementById('avatar-top-section');
  const topHost = document.getElementById('avatar-top-pills');
  const swimLabelEl = document.getElementById('avatar-swim-label');
  const swimPrimaryPicker = document.getElementById('avatar-swim-primary-picker');
  const swimAccentPicker = document.getElementById('avatar-swim-accent-picker');
  const swimHost = document.getElementById('avatar-swim-swatches');
  const patternHost = document.getElementById('avatar-pattern-pills');
  const lightingHost = document.getElementById('avatar-lighting-pills');
  const danceHost = document.getElementById('avatar-dance-pills');

  const firstPlayStrip = document.getElementById('first-play-avatar-strip');
  const firstPlayMiniCanvas = document.getElementById('first-play-avatar-mini');
  const menuOpenBtn = document.getElementById('btn-home-open-avatar');

  let draft = loadPlayerAvatar();
  let skinUndertone = 'neutral';
  let previewView = 'front';
  let activeTab = 'face';
  let previewJumpStartedAt = -99;
  let previewCannonStartedAt = -99;
  let rafId = 0;

  function renderMiniStripIcon() {
    if (!firstPlayMiniCanvas) return;
    const ctx = firstPlayMiniCanvas.getContext?.('2d');
    if (!ctx) return;
    const w = firstPlayMiniCanvas.width;
    const h = firstPlayMiniCanvas.height;
    ctx.clearRect(0, 0, w, h);
    const av = loadPlayerAvatar();
    const spec = buildTopsideSpecFromAvatar(av, {
      id: 888001,
      role: 'party-dance',
      danceMove: 'disco',
      view: 'front',
      seed: 11,
      facing: 1,
    });
    drawTopsidePerson(ctx, w * 0.5, h - 4, h * 0.44, 1.4, spec);
  }

  function syncFirstPlayStrip() {
    const saved = loadPlayerAvatar();
    if (firstPlayStrip) {
      firstPlayStrip.hidden = Boolean(saved.configured);
      if (!saved.configured) renderMiniStripIcon();
    }
  }

  function renderControls() {
    for (const btn of genderBtns) {
      const g = btn.getAttribute('data-avatar-gender');
      const active = draft.gender === g;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    for (const btn of viewBtns) {
      const v = btn.getAttribute('data-avatar-view');
      const active = previewView === v;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }

    // Body type pills
    if (bodyHost) {
      const bodies = draft.gender === 'male' ? AVATAR_MALE_BODIES : AVATAR_FEMALE_BODIES;
      bodyHost.innerHTML = bodies
        .map((b) => `<button type="button" class="av-pill${draft.bodyType === b.id ? ' active' : ''}" data-av-body="${b.id}">${b.label}</button>`)
        .join('');
    }

    // Skin swatches + custom picker + continuous undertone spectrum slider (v314)
    const activeSkinCol = resolveAvatarSkinColors(draft).skin;
    const isCustomSkin = Boolean(draft.skinHex);
    if (skinHost) {
      skinHost.innerHTML = AVATAR_SKIN_PRESETS
        .map((sk, idx) => `<button type="button" class="av-swatch${!isCustomSkin && draft.skinIdx === idx ? ' active' : ''}" data-av-skin="${idx}" title="${sk.label}" aria-label="${sk.label}" style="background:${sk.skin}"></button>`)
        .join('');
    }
    if (skinPicker) {
      skinPicker.value = activeSkinCol;
      skinPicker.closest?.('.av-color-picker-btn')?.classList.toggle('active', isCustomSkin);
    }
    if (skinUndertoneHost) {
      for (const btn of skinUndertoneHost.querySelectorAll('[data-av-undertone]')) {
        btn.classList.toggle('active', btn.getAttribute('data-av-undertone') === skinUndertone);
      }
    }
    if (skinSlider) {
      const ut = AVATAR_SKIN_UNDERTONES.find((u) => u.id === skinUndertone) || AVATAR_SKIN_UNDERTONES[1];
      skinSlider.style.background = `linear-gradient(90deg, ${ut.stops.join(', ')})`;
    }

    // Hair swatches + custom color picker (v314)
    const activeHairCol = resolveAvatarHairColor(draft);
    const isCustomHair = Boolean(draft.hairHex);
    if (hairHost) {
      hairHost.innerHTML = AVATAR_HAIR_PRESETS
        .map((hr, idx) => `<button type="button" class="av-swatch${!isCustomHair && draft.hairIdx === idx ? ' active' : ''}" data-av-hair="${idx}" title="${hr.label}" aria-label="${hr.label}" style="background:${hr.color}"></button>`)
        .join('');
    }
    if (hairPicker) {
      hairPicker.value = activeHairCol;
      hairPicker.closest?.('.av-color-picker-btn')?.classList.toggle('active', isCustomHair);
    }

    // Hairstyle pills (6 Female OR 6 Male styles!)
    if (hairStyleHost) {
      const styles = draft.gender === 'male' ? AVATAR_MALE_HAIRSTYLES : AVATAR_FEMALE_HAIRSTYLES;
      hairStyleHost.innerHTML = styles
        .map((hs) => `<button type="button" class="av-pill${draft.hairStyle === hs.id ? ' active' : ''}" data-av-hairstyle="${hs.id}">${hs.label}</button>`)
        .join('');
    }

    // Saved Outfit Slots (3 localStorage presets, v316)
    if (outfitSlotsHost) {
      const slots = loadSavedAvatarOutfits();
      outfitSlotsHost.innerHTML = slots
        .map((slot, idx) => {
          const sw = slot ? resolveAvatarSwimColors(slot) : null;
          const dotBg = sw
            ? `linear-gradient(135deg, ${sw.primary} 0%, ${sw.primary} 55%, ${sw.accent} 55%, ${sw.accent} 100%)`
            : 'rgba(148,163,184,0.25)';
          const lbl = slot ? `${slot.gender === 'male' ? '♂' : '♀'} Outfit ${idx + 1}` : `Slot ${idx + 1}`;
          return `<div class="av-outfit-slot${slot ? ' has-data' : ''}">` +
            `<button type="button" class="av-outfit-load" data-av-load-slot="${idx}" title="${slot ? `Load Outfit ${idx + 1}` : `Empty Slot ${idx + 1} — tap 💾 to save current look`}">` +
            `<span class="av-swim-dot" style="background:${dotBg}"></span><span>${lbl}</span></button>` +
            `<button type="button" class="av-outfit-save" data-av-save-slot="${idx}" title="Save current look to Slot ${idx + 1}" aria-label="Save to Slot ${idx + 1}">💾</button>` +
            `</div>`;
        })
        .join('');
    }

    // Male Facial Hair pills (v316)
    if (facialSection && facialHost) {
      const isMale = draft.gender === 'male';
      facialSection.hidden = !isMale;
      if (isMale) {
        facialHost.innerHTML = AVATAR_FACIAL_HAIR
          .map((fh) => `<button type="button" class="av-pill${(draft.facialHair || 'none') === fh.id ? ' active' : ''}" data-av-facial="${fh.id}">${fh.label}</button>`)
          .join('');
      }
    }

    // Eye Color swatches (v316)
    if (eyeHost) {
      eyeHost.innerHTML = AVATAR_EYE_COLORS
        .map((ey) => `<button type="button" class="av-swatch${(draft.eyeColor || 'espresso') === ey.id ? ' active' : ''}" data-av-eye="${ey.id}" title="${ey.label}" aria-label="${ey.label}" style="background:${ey.color}"></button>`)
        .join('');
    }

    // Female Lip Tint swatches (v316)
    if (lipSection && lipHost) {
      const isFemale = draft.gender === 'female';
      lipSection.hidden = !isFemale;
      if (isFemale) {
        lipHost.innerHTML = AVATAR_LIP_TINTS
          .map((lp) => `<button type="button" class="av-swatch${(draft.lipTint || 'natural') === lp.id ? ' active' : ''}" data-av-lip="${lp.id}" title="${lp.label}" aria-label="${lp.label}" style="background:${lp.swatch}"></button>`)
          .join('');
      }
    }

    // Accessories & shades pills
    if (accessoryHost) {
      accessoryHost.innerHTML = AVATAR_ACCESSORIES
        .map((acc) => `<button type="button" class="av-pill${(draft.accessory || 'none') === acc.id ? ' active' : ''}" data-av-acc="${acc.id}">${acc.label}</button>`)
        .join('');
    }

    // Female swimsuit cut / top styles
    if (topSection && topHost) {
      const showTop = draft.gender === 'female';
      topSection.hidden = !showTop;
      if (showTop) {
        topHost.innerHTML = AVATAR_FEMALE_TOP_STYLES
          .map((t) => `<button type="button" class="av-pill${draft.topStyle === t.id ? ' active' : ''}" data-av-top="${t.id}">${t.label}</button>`)
          .join('');
      }
    }

    // Swimsuit colors (female) OR boardshorts/rashguard/shirt styles (male) + custom Main/Trim pickers (v316)
    const activeSwimCols = resolveAvatarSwimColors(draft);
    const hasCustomSwim = Boolean(draft.swimPrimaryHex || draft.swimAccentHex);
    if (swimPrimaryPicker) {
      swimPrimaryPicker.value = activeSwimCols.primary;
      swimPrimaryPicker.closest?.('.av-color-picker-btn')?.classList.toggle('active', Boolean(draft.swimPrimaryHex));
    }
    if (swimAccentPicker) {
      swimAccentPicker.value = activeSwimCols.accent;
      swimAccentPicker.closest?.('.av-color-picker-btn')?.classList.toggle('active', Boolean(draft.swimAccentHex));
    }
    if (swimHost) {
      const isMale = draft.gender === 'male';
      if (swimLabelEl) swimLabelEl.textContent = isMale ? 'Swimwear & Colors' : 'Bathing Suit Color';
      const list = isMale ? AVATAR_MALE_SWIMS : AVATAR_FEMALE_SWIMS;
      swimHost.innerHTML = list
        .map((sw, idx) => {
          const bg = `linear-gradient(135deg, ${sw.primary} 0%, ${sw.primary} 62%, ${sw.accent} 62%, ${sw.accent} 100%)`;
          return `<button type="button" class="av-swim-chip${!hasCustomSwim && draft.swimIdx === idx ? ' active' : ''}" data-av-swim="${idx}" title="${sw.label}"><span class="av-swim-dot" style="background:${bg}"></span><span>${sw.label}</span></button>`;
        })
        .join('');
    }

    // Swimwear print / pattern pills (v312)
    if (patternHost) {
      patternHost.innerHTML = AVATAR_SWIM_PATTERNS
        .map((pat) => `<button type="button" class="av-pill${(draft.swimPattern || 'solid') === pat.id ? ' active' : ''}" data-av-pattern="${pat.id}">${pat.label}</button>`)
        .join('');
    }

    // Active tab switching (Face & Body · Swim & Style · Beach & Moves, v317)
    for (const tb of tabBtns) {
      const active = tb.getAttribute('data-av-tab') === activeTab;
      tb.classList.toggle('active', active);
      tb.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    for (const tp of tabPanels) {
      tp.hidden = tp.getAttribute('data-av-panel') !== activeTab;
    }

    // Topside & Victory Party Lighting controls inside Avatar Studio (v317)
    const activeLightId = getTopsideTimeOfDay();
    const activeLight = getTopsideLightingProfile(activeLightId);
    if (lightingBtn) {
      lightingBtn.textContent = `${activeLight.icon} ${activeLight.label.split(' ')[0]}`;
    }
    if (lightingHost) {
      lightingHost.innerHTML = TOPSIDE_TIME_PRESETS
        .map((lp) => `<button type="button" class="av-pill${activeLightId === lp.id ? ' active' : ''}" data-av-light="${lp.id}">${lp.icon} ${lp.label}</button>`)
        .join('');
    }

    // Active Dock & Co-op Dance selector inside Avatar Studio (v317)
    const activeDanceId = getHomeDockAvatarDance();
    if (danceHost) {
      danceHost.innerHTML = HOME_DOCK_DANCES
        .map((dm) => `<button type="button" class="av-pill${activeDanceId === dm.id ? ' active' : ''}" data-av-dance="${dm.id}">${dm.label}</button>`)
        .join('');
    }
  }

  function renderPreviewFrame(nowMs) {
    if (!modalEl || modalEl.hidden) {
      rafId = 0;
      return;
    }
    const ctx = previewCanvas?.getContext?.('2d');
    if (ctx && previewCanvas) {
      const w = previewCanvas.width;
      const h = previewCanvas.height;
      const t = nowMs * 0.001;
      const waterY = Math.round(h * 0.78);
      const dockY = Math.round(h * 0.74);

      // Dynamic topside lighting backdrop (Midday Sun · Golden Sunset · Starlight Party, v316)
      const lightProf = getTopsideLightingProfile();
      const sky = ctx.createLinearGradient(0, 0, 0, waterY);
      if (lightProf.skyStops) {
        sky.addColorStop(0, lightProf.skyStops[0]);
        sky.addColorStop(0.45, lightProf.skyStops[1]);
        sky.addColorStop(0.82, lightProf.skyStops[2]);
        sky.addColorStop(1, lightProf.skyStops[3]);
      } else {
        sky.addColorStop(0, '#0284c7');
        sky.addColorStop(0.62, '#38bdf8');
        sky.addColorStop(1, '#bae6fd');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, waterY);

      if (lightProf.starAlpha > 0.05) {
        ctx.fillStyle = '#f8fafc';
        for (let si = 0; si < 24; si++) {
          const sx = ((si * 67 + 19) % w);
          const sy = ((si * 37 + 11) % Math.max(20, Math.round(waterY * 0.65)));
          const tw = 0.45 + 0.55 * Math.sin(t * 2.6 + si * 1.7);
          ctx.globalAlpha = lightProf.starAlpha * tw;
          ctx.beginPath();
          ctx.arc(sx, sy, (si % 3 === 0) ? 1.8 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Warm golden sun halo OR true luminous crescent moon in upper right sky
      const celX = w * 0.82;
      const celY = h * 0.17;
      const celR = Math.min(w, h) * 0.068;
      ctx.fillStyle = lightProf.sunGlow;
      ctx.beginPath();
      ctx.arc(celX, celY, Math.min(w, h) * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lightProf.sunColor;
      ctx.beginPath();
      if (lightProf.id === 'night') {
        // Pure geometric crescent moon (zero dark cutout smudge over halo!)
        ctx.arc(celX, celY, celR, 0.45 * Math.PI, 1.55 * Math.PI, false);
        ctx.arc(celX + celR * 0.42, celY, celR * 0.86, 1.42 * Math.PI, 0.58 * Math.PI, true);
        ctx.closePath();
      } else {
        ctx.arc(celX, celY, celR, 0, Math.PI * 2);
      }
      ctx.fill();

      // Festive overhead beach party string lights (glow intensifies at Sunset & Starlight Night!)
      drawFestiveStringLights(ctx, 10, h * 0.08, w - 10, h * 0.11, 32, t, 0.35);

      const sea = ctx.createLinearGradient(0, waterY, 0, h);
      sea.addColorStop(0, '#06b6d4');
      sea.addColorStop(1, '#0e7490');
      ctx.fillStyle = sea;
      ctx.fillRect(0, waterY, w, h - waterY);
      if (lightProf.waterTint) {
        ctx.fillStyle = lightProf.waterTint;
        ctx.fillRect(0, waterY, w, h - waterY);
      }

      // Gentle sunlit water ripples
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.38)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const rx = ((i * 98 + Math.sin(t * 1.9 + i) * 16) % w + w) % w;
        const ry = waterY + 12 + i * 16;
        ctx.beginPath();
        ctx.moveTo(rx - 26, ry);
        ctx.lineTo(rx + 26, ry);
        ctx.stroke();
      }

      // Wooden sunlit launch dock on the left-center (plenty of clear water on the right for the fluid dive!)
      const dockEndX = Math.round(w * 0.56);
      ctx.fillStyle = '#5c2d0c';
      ctx.fillRect(36, dockY, 12, h - dockY);
      ctx.fillRect(dockEndX - 22, dockY, 12, h - dockY);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, dockY - 7, dockEndX, 13);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, dockY - 7, dockEndX, 4);

      // Hyper-real beach umbrella planted at far left of dock
      drawBeachUmbrella(ctx, 56, dockY - 5, 58, 0, -0.08);

      // Play Squad Cannonball flip, OR Jump-In choreography, OR live dancing avatar!
      const cannonElapsed = t - previewCannonStartedAt;
      const jumpElapsed = t - previewJumpStartedAt;
      if (cannonElapsed >= 0 && cannonElapsed < 3.6) {
        drawSquadCannonballEvent(ctx, 82, dockEndX - 8, dockY - 6, waterY + 4, 1, 56, t, {
          forcedElapsed: cannonElapsed,
          avatar: draft,
          squad: [{ id: 'preview-b1', name: 'Buddy' }],
        });
      } else if (jumpElapsed >= 0 && jumpElapsed < 4.0) {
        drawPlayerAvatarSiteJump(ctx, 82, dockEndX - 8, dockY - 6, waterY + 4, 1, 62, t, {
          forcedElapsed: jumpElapsed,
          avatar: draft,
        });
      } else {
        const px = Math.round(dockEndX * 0.58);
        const py = dockY - 6;
        const danceMove = getHomeDockAvatarDance();
        const spec = buildTopsideSpecFromAvatar(draft, {
          id: 888099,
          role: 'party-dance',
          danceMove,
          view: previewView,
          seed: 11,
          facing: 1,
          hypeEnergy: 0.35,
        });
        drawTopsidePerson(ctx, px, py, Math.round(h * 0.275), t, spec);
      }
    }
    rafId = requestAnimationFrame(renderPreviewFrame);
  }

  function openAvatarCreator() {
    if (!modalEl) return;
    setHomeMenuOpen?.(false);
    draft = loadPlayerAvatar();
    previewJumpStartedAt = -99;
    previewCannonStartedAt = -99;
    renderControls();
    modalEl.hidden = false;
    if (!rafId && typeof requestAnimationFrame !== 'undefined') {
      rafId = requestAnimationFrame(renderPreviewFrame);
    }
  }

  function closeAvatarCreator() {
    if (!modalEl) return;
    modalEl.hidden = true;
    if (rafId && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function isOpen() {
    return Boolean(modalEl && !modalEl.hidden);
  }

  // Wire UI event handlers
  firstPlayStrip?.addEventListener('click', openAvatarCreator);
  menuOpenBtn?.addEventListener('click', openAvatarCreator);
  closeBtn?.addEventListener('click', closeAvatarCreator);
  modalEl?.addEventListener('click', (e) => {
    if (e.target === modalEl) closeAvatarCreator();
  });

  for (const btn of genderBtns) {
    btn.addEventListener('click', () => {
      const g = btn.getAttribute('data-avatar-gender') === 'male' ? 'male' : 'female';
      if (draft.gender === g) return;
      draft = normalizePlayerAvatar({
        ...draft,
        gender: g,
        bodyType: g === 'male' ? 'athletic-m' : 'hourglass',
        swimIdx: 0,
      });
      renderControls();
    });
  }

  for (const btn of viewBtns) {
    btn.addEventListener('click', () => {
      previewView = btn.getAttribute('data-avatar-view') || 'front';
      previewJumpStartedAt = -99;
      renderControls();
    });
  }

  bodyHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-body]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, bodyType: b.getAttribute('data-av-body') });
    renderControls();
  });

  skinHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-skin]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, skinIdx: Number(b.getAttribute('data-av-skin')), skinHex: '' });
    renderControls();
  });

  skinPicker?.addEventListener('input', (e) => {
    const hex = e.target?.value || '';
    draft = normalizePlayerAvatar({ ...draft, skinHex: hex });
    renderControls();
  });

  skinSlider?.addEventListener('input', (e) => {
    const depth01 = Number(e.target?.value || 0) / 100;
    const hex = sampleSkinToneSpectrum(depth01, skinUndertone);
    draft = normalizePlayerAvatar({ ...draft, skinHex: hex });
    renderControls();
  });

  skinUndertoneHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-undertone]');
    if (!b) return;
    skinUndertone = b.getAttribute('data-av-undertone') || 'neutral';
    const depth01 = Number(skinSlider?.value || 35) / 100;
    const hex = sampleSkinToneSpectrum(depth01, skinUndertone);
    draft = normalizePlayerAvatar({ ...draft, skinHex: hex });
    renderControls();
  });

  hairHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-hair]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, hairIdx: Number(b.getAttribute('data-av-hair')), hairHex: '' });
    renderControls();
  });

  hairPicker?.addEventListener('input', (e) => {
    const hex = e.target?.value || '';
    draft = normalizePlayerAvatar({ ...draft, hairHex: hex });
    renderControls();
  });

  hairStyleHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-hairstyle]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, hairStyle: b.getAttribute('data-av-hairstyle') });
    renderControls();
  });

  accessoryHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-acc]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, accessory: b.getAttribute('data-av-acc') });
    renderControls();
  });

  topHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-top]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, topStyle: b.getAttribute('data-av-top') });
    renderControls();
  });

  swimHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-swim]');
    if (!b) return;
    draft = normalizePlayerAvatar({
      ...draft,
      swimIdx: Number(b.getAttribute('data-av-swim')),
      swimPrimaryHex: '',
      swimAccentHex: '',
    });
    renderControls();
  });

  swimPrimaryPicker?.addEventListener('input', (e) => {
    draft = normalizePlayerAvatar({ ...draft, swimPrimaryHex: e.target?.value || '' });
    renderControls();
  });

  swimAccentPicker?.addEventListener('input', (e) => {
    draft = normalizePlayerAvatar({ ...draft, swimAccentHex: e.target?.value || '' });
    renderControls();
  });

  facialHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-facial]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, facialHair: b.getAttribute('data-av-facial') });
    renderControls();
  });

  eyeHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-eye]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, eyeColor: b.getAttribute('data-av-eye') });
    renderControls();
  });

  lipHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-lip]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, lipTint: b.getAttribute('data-av-lip') });
    renderControls();
  });

  randomizeBtn?.addEventListener('click', () => {
    draft = randomizePlayerAvatar(draft.gender);
    renderControls();
  });

  outfitSlotsHost?.addEventListener('click', (e) => {
    const saveBtnEl = e.target?.closest?.('[data-av-save-slot]');
    if (saveBtnEl) {
      const idx = Number(saveBtnEl.getAttribute('data-av-save-slot'));
      saveAvatarOutfitSlot(idx, draft);
      renderControls();
      showToast?.(`💾 Saved look to Outfit Slot ${idx + 1}!`, 1.8);
      return;
    }
    const loadBtnEl = e.target?.closest?.('[data-av-load-slot]');
    if (loadBtnEl) {
      const idx = Number(loadBtnEl.getAttribute('data-av-load-slot'));
      const slots = loadSavedAvatarOutfits();
      if (slots[idx]) {
        draft = normalizePlayerAvatar(slots[idx]);
        renderControls();
        showToast?.(`✨ Loaded Outfit Slot ${idx + 1}!`, 1.6);
      } else {
        saveAvatarOutfitSlot(idx, draft);
        renderControls();
        showToast?.(`💾 Saved current look to Slot ${idx + 1}!`, 1.8);
      }
    }
  });

  patternHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-pattern]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, swimPattern: b.getAttribute('data-av-pattern') });
    renderControls();
  });

  for (const tb of tabBtns) {
    tb.addEventListener('click', () => {
      activeTab = tb.getAttribute('data-av-tab') || 'face';
      renderControls();
    });
  }

  lightingBtn?.addEventListener('click', () => {
    const next = cycleTopsideTimeOfDay();
    renderControls();
    showToast?.(`${next.icon} Topside Lighting: ${next.label}`, 1.7);
  });

  lightingHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-light]');
    if (!b) return;
    const next = setTopsideTimeOfDay(b.getAttribute('data-av-light'));
    renderControls();
    showToast?.(`${next.icon} Topside Lighting: ${next.label}`, 1.7);
  });

  danceHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-dance]');
    if (!b) return;
    previewJumpStartedAt = -99;
    previewCannonStartedAt = -99;
    const picked = cycleHomeDockAvatarDance(b.getAttribute('data-av-dance'));
    onDanceChanged?.(picked.id);
    renderControls();
    showToast?.(`💃 Active Dock Dance: ${picked.label}`, 1.6);
  });

  jumpTestBtn?.addEventListener('click', () => {
    previewCannonStartedAt = -99;
    previewJumpStartedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    onPlayJumpSfx?.();
  });

  cannonTestBtn?.addEventListener('click', () => {
    previewJumpStartedAt = -99;
    previewCannonStartedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    onPlayJumpSfx?.();
  });

  dockCannonBtn?.addEventListener('click', () => {
    const saved = savePlayerAvatar({ ...draft, configured: true });
    syncFirstPlayStrip();
    closeAvatarCreator();
    onAvatarSaved?.(saved);
    onLaunchCannonball?.();
  });

  saveBtn?.addEventListener('click', () => {
    const saved = savePlayerAvatar({ ...draft, configured: true });
    syncFirstPlayStrip();
    closeAvatarCreator();
    // Immediately let your newly created diver sprint out and jump into the live water!
    triggerAvatarSiteJump(getActiveLevelId?.() || '');
    onPlayJumpSfx?.();
    onAvatarSaved?.(saved);
    showToast?.('✨ Diver Avatar saved! Watch them jump in!', { critical: true });
  });

  syncFirstPlayStrip();

  return {
    openAvatarCreator,
    closeAvatarCreator,
    isOpen,
    syncFirstPlayStrip,
  };
}
