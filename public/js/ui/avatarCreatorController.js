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
  AVATAR_EXPRESSIONS,
  AVATAR_EYE_SHAPES,
  AVATAR_NOSE_STYLES,
  AVATAR_MOUTH_STYLES,
  AVATAR_SKIN_DETAILS,
  AVATAR_BEACH_PROPS,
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
  encodeAvatarShareCode,
  decodeAvatarShareCode,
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
  drawPartyGearProps,
  drawDockBeachBallVolley,
  drawSquadHighFiveFx,
} from '../game/renderers/topsidePeopleRenderer.js';
import {
  BOOMBOX_VIBES,
  getBoomboxVibeId,
  setBoomboxVibe,
  isBeachBallVolleyActive,
  startBeachBallVolley,
  stopBeachBallVolley,
  spikeBeachBall,
  triggerSquadHighFive,
  getSquadHighFiveState,
} from '../game/beachPartyDock.js';

export function createAvatarCreatorController({
  setHomeMenuOpen = null,
  showToast = null,
  getActiveLevelId = () => '',
  onAvatarSaved = null,
  onPlayJumpSfx = null,
  onDanceChanged = null,
  onLaunchCannonball = null,
  onBoomboxVibeChanged = null,
  onTriggerMaskMood = null,
} = {}) {
  const modalEl = document.getElementById('avatar-creator-modal');
  const closeBtn = document.getElementById('btn-avatar-creator-close');
  const saveBtn = document.getElementById('btn-avatar-creator-save');
  const jumpTestBtn = document.getElementById('btn-avatar-test-jump');
  const cannonTestBtn = document.getElementById('btn-avatar-test-cannonball');
  const dockCannonBtn = document.getElementById('btn-avatar-dock-cannonball');
  const lightingBtn = document.getElementById('btn-avatar-lighting');
  const faceZoomBtn = document.getElementById('btn-avatar-face-zoom');
  const previewCanvas = document.getElementById('avatar-creator-canvas');
  const viewBtns = Array.from(document.querySelectorAll('[data-avatar-view]'));
  const tabBtns = Array.from(document.querySelectorAll('[data-av-tab]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-av-panel]'));
  const tabScrollEl = modalEl?.querySelector?.('.av-tab-scroll') || null;
  const genderBtns = Array.from(document.querySelectorAll('[data-avatar-gender]'));
  const bodyHost = document.getElementById('avatar-body-pills');
  const skinHost = document.getElementById('avatar-skin-swatches');
  const skinPicker = document.getElementById('avatar-skin-picker');
  const skinSlider = document.getElementById('avatar-skin-slider');
  const skinUndertoneHost = document.getElementById('avatar-skin-undertones');
  const hairHost = document.getElementById('avatar-hair-swatches');
  const hairPicker = document.getElementById('avatar-hair-picker');
  const hairStyleHost = document.getElementById('avatar-hairstyle-pills');
  const detailHost = document.getElementById('avatar-detail-pills');
  const expressionHost = document.getElementById('avatar-expression-pills');
  const eyeShapeHost = document.getElementById('avatar-eyeshape-pills');
  const noseHost = document.getElementById('avatar-nose-pills');
  const mouthHost = document.getElementById('avatar-mouth-pills');
  const facialSection = document.getElementById('avatar-facial-section');
  const facialHost = document.getElementById('avatar-facial-pills');
  const eyeHost = document.getElementById('avatar-eye-swatches');
  const lipSection = document.getElementById('avatar-lip-section');
  const lipHost = document.getElementById('avatar-lip-swatches');
  const outfitSlotsHost = document.getElementById('avatar-outfit-slots');
  const randomizeBtn = document.getElementById('btn-avatar-randomize');
  const accessoryHost = document.getElementById('avatar-accessory-pills');
  const propHost = document.getElementById('avatar-prop-pills');
  const topSection = document.getElementById('avatar-top-section');
  const topHost = document.getElementById('avatar-top-pills');
  const swimLabelEl = document.getElementById('avatar-swim-label');
  const swimPrimaryPicker = document.getElementById('avatar-swim-primary-picker');
  const swimAccentPicker = document.getElementById('avatar-swim-accent-picker');
  const swimHost = document.getElementById('avatar-swim-swatches');
  const patternHost = document.getElementById('avatar-pattern-pills');
  const lightingHost = document.getElementById('avatar-lighting-pills');
  const danceHost = document.getElementById('avatar-dance-pills');
  const boomboxHost = document.getElementById('avatar-boombox-pills');
  const volleyBtn = document.getElementById('btn-avatar-beach-volley');
  const highFiveBtn = document.getElementById('btn-avatar-high-five');
  const signalMoodsHost = document.getElementById('signal-wheel-moods');
  const exportCardBtn = document.getElementById('btn-avatar-export-card');
  const copyCodeBtn = document.getElementById('btn-avatar-copy-code');
  const importInput = document.getElementById('avatar-import-input');
  const importCodeBtn = document.getElementById('btn-avatar-import-code');

  const firstPlayStrip = null;
  const firstPlayMiniCanvas = null;
  const homeMenuAvatarCanvas = document.getElementById('home-menu-avatar-canvas');
  const menuOpenBtn = document.getElementById('btn-home-open-avatar');

  let draft = loadPlayerAvatar();
  let skinUndertone = 'neutral';
  let previewView = 'front';
  let turntableYawRad = null;
  let turntableDragging = false;
  let turntableDragMoved = false;
  let turntableStartX = 0;
  let turntableStartYaw = 0;
  let activeTab = 'body';
  let faceZoom = false;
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

  function renderHomeMenuAvatarPortrait(avOverride = null) {
    if (!homeMenuAvatarCanvas) return;
    const ctx = homeMenuAvatarCanvas.getContext?.('2d');
    if (!ctx) return;
    const w = homeMenuAvatarCanvas.width || 96;
    const h = homeMenuAvatarCanvas.height || 96;
    ctx.clearRect(0, 0, w, h);
    const av = avOverride || loadPlayerAvatar();
    // Soft deep-sea backlit bokeh inside the circular portrait frame
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.34, w * 0.08, w * 0.5, h * 0.52, w * 0.56);
    bg.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
    bg.addColorStop(0.65, 'rgba(12, 34, 62, 0.92)');
    bg.addColorStop(1, 'rgba(4, 13, 28, 0.98)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Tight headshot framing matching the Avatar Studio Face-Zoom calibration
    const zoomScale = Math.round(h * 1.18);
    const headLift = av.gender === 'male' ? 1.62 : 1.56;
    const pyZoom = Math.round(h * 0.56 + headLift * zoomScale);
    const spec = buildTopsideSpecFromAvatar(av, {
      id: 888099,
      role: 'portrait',
      view: 'front',
      seed: 11,
      facing: 1,
      hypeEnergy: 0,
    });
    drawTopsidePerson(ctx, Math.round(w * 0.5), pyZoom, zoomScale, 0.25, spec);
  }

  function syncFirstPlayStrip() {
    const saved = loadPlayerAvatar();
    renderHomeMenuAvatarPortrait(saved);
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
    if (faceZoomBtn) {
      faceZoomBtn.classList.toggle('active', faceZoom);
      faceZoomBtn.setAttribute('aria-pressed', faceZoom ? 'true' : 'false');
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
      // Sync slider thumb to perceived luminance of active skin hex (fair=0 -> deep=100) so presets & slider always agree!
      if (/^#[0-9a-f]{6}$/i.test(activeSkinCol)) {
        const r = parseInt(activeSkinCol.slice(1, 3), 16);
        const g = parseInt(activeSkinCol.slice(3, 5), 16);
        const b = parseInt(activeSkinCol.slice(5, 7), 16);
        const luma = 0.299 * r + 0.587 * g + 0.114 * b; // ~235 fair -> ~42 deep
        const pct = Math.max(0, Math.min(100, Math.round(((236 - luma) / 192) * 100)));
        if (document.activeElement !== skinSlider) skinSlider.value = String(pct);
      }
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

    // Freckles, Blush & Tattoos pills (v318)
    if (detailHost) {
      detailHost.innerHTML = AVATAR_SKIN_DETAILS
        .map((dt) => `<button type="button" class="av-pill${(draft.skinDetail || 'none') === dt.id ? ' active' : ''}" data-av-detail="${dt.id}">${dt.label}</button>`)
        .join('');
    }

    // 10 Facial Expressions & Moods pills (v318)
    if (expressionHost) {
      expressionHost.innerHTML = AVATAR_EXPRESSIONS
        .map((ex) => `<button type="button" class="av-pill${(draft.expression || 'smile') === ex.id ? ' active' : ''}" data-av-expr="${ex.id}">${ex.icon} ${ex.label}</button>`)
        .join('');
    }

    // Eye Shape pills (v318)
    if (eyeShapeHost) {
      eyeShapeHost.innerHTML = AVATAR_EYE_SHAPES
        .map((es) => `<button type="button" class="av-pill${(draft.eyeShape || 'round') === es.id ? ' active' : ''}" data-av-eyeshape="${es.id}">${es.label}</button>`)
        .join('');
    }

    // Nose Style pills (v318)
    if (noseHost) {
      noseHost.innerHTML = AVATAR_NOSE_STYLES
        .map((ns) => `<button type="button" class="av-pill${(draft.noseStyle || 'button') === ns.id ? ' active' : ''}" data-av-nose="${ns.id}">${ns.label}</button>`)
        .join('');
    }

    // Mouth Style pills (v318)
    if (mouthHost) {
      mouthHost.innerHTML = AVATAR_MOUTH_STYLES
        .map((ms) => `<button type="button" class="av-pill${(draft.mouthStyle || 'classic') === ms.id ? ' active' : ''}" data-av-mouth="${ms.id}">${ms.label}</button>`)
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

    // Beach Hand & Dock Props pills (v318)
    if (propHost) {
      propHost.innerHTML = AVATAR_BEACH_PROPS
        .map((pr) => `<button type="button" class="av-pill${(draft.beachProp || 'none') === pr.id ? ' active' : ''}" data-av-prop="${pr.id}">${pr.label}</button>`)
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

    // Party Boombox Vibe selector & Beach Volley toggle state (v319)
    const activeVibeId = getBoomboxVibeId();
    if (boomboxHost) {
      boomboxHost.innerHTML = BOOMBOX_VIBES
        .map((vb) => `<button type="button" class="av-pill${activeVibeId === vb.id ? ' active' : ''}" data-av-vibe="${vb.id}">${vb.icon} ${vb.label} (${vb.bpm})</button>`)
        .join('');
    }
    if (volleyBtn) {
      const activeVolley = isBeachBallVolleyActive();
      volleyBtn.textContent = activeVolley ? '🏐 Stop Volley' : '🏐 Volley Beach Ball';
      volleyBtn.title = activeVolley
        ? 'Stop Beach Ball Volley (or tap the preview canvas to spike the ball!)'
        : 'Toss a live Beach Ball Volley! Tap preview to spike!';
      volleyBtn.classList.toggle('active', activeVolley);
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

      // Hyper-real beach umbrella + beat-synced Party Boombox stay planted on the dock during Jump-In & Cannonball!
      drawBeachUmbrella(ctx, 56, dockY - 5, 58, 0, -0.08);
      if (!faceZoom) {
        drawPartyGearProps(ctx, 28, dockY - 5, 42, t, 'party');
      }

      // Play Squad Cannonball flip, OR Jump-In choreography, OR Face Portrait Zoom, OR live dancing avatar!
      const cannonElapsed = t - previewCannonStartedAt;
      const jumpElapsed = t - previewJumpStartedAt;
      if (cannonElapsed >= 0 && cannonElapsed < 4.2) {
        drawSquadCannonballEvent(ctx, 84, dockEndX - 6, dockY - 6, waterY + 4, 1, 56, t, {
          forcedElapsed: cannonElapsed,
          avatar: draft,
          squad: [
            { id: 'preview-kai', name: 'Kai' },
            { id: 'preview-maya', name: 'Maya' },
          ],
        });
      } else if (jumpElapsed >= 0 && jumpElapsed < 4.0) {
        drawPlayerAvatarSiteJump(ctx, 82, dockEndX - 8, dockY - 6, waterY + 4, 1, 62, t, {
          forcedElapsed: jumpElapsed,
          avatar: draft,
        });
      } else if (faceZoom) {
        // Native high-resolution Head & Shoulders Portrait Zoom (v318)
        // Soft sunlit bokeh vignette behind portrait so facial features pop crisply
        const bokeh = ctx.createRadialGradient(w * 0.5, h * 0.44, h * 0.08, w * 0.5, h * 0.48, h * 0.68);
        bokeh.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
        bokeh.addColorStop(1, 'rgba(2, 6, 23, 0.28)');
        ctx.fillStyle = bokeh;
        ctx.fillRect(0, 0, w, h);

        const zoomScale = Math.round(h * 1.12);
        const headLift = draft.gender === 'male' ? 1.62 : 1.56;
        const pyZoom = Math.round(h * 0.50 + headLift * zoomScale);
        const spec = buildTopsideSpecFromAvatar(draft, {
          id: 888099,
          role: 'portrait',
          view: previewView,
          seed: 11,
          facing: 1,
          hypeEnergy: 0,
        });
        drawTopsidePerson(ctx, Math.round(w * 0.5), pyZoom, zoomScale, t * 0.45, spec);

        // Clean frosted Face Zoom pill caption at bottom-left
        const expObj = AVATAR_EXPRESSIONS.find((ex) => ex.id === (draft.expression || 'smile')) || AVATAR_EXPRESSIONS[0];
        const badgeText = `🔍 ${expObj.icon} ${expObj.label} · ${previewView.toUpperCase()}`;
        ctx.save();
        ctx.font = '700 12px system-ui, -apple-system, sans-serif';
        const tw = ctx.measureText(badgeText).width;
        const bx = 12;
        const by = h - 34;
        const bw = tw + 18;
        const bh = 24;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 12);
        else ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, bx + 9, by + bh * 0.52);
        ctx.restore();
      } else {
        const px = Math.round(dockEndX * 0.58);
        const py = dockY - 6;
        const danceMove = getHomeDockAvatarDance();
        const hfActive = getSquadHighFiveState(t).active;
        const spec = buildTopsideSpecFromAvatar(draft, {
          id: 888099,
          role: 'party-dance',
          danceMove,
          view: previewView,
          seed: 11,
          facing: 1,
          hypeEnergy: hfActive ? 0.92 : 0.35,
          allow25DSpin: previewView === 'front',
          ...(Number.isFinite(turntableYawRad) ? { yawRad: turntableYawRad } : null),
          ...(hfActive ? { expression: 'hyped' } : null),
        });
        drawTopsidePerson(ctx, px, py, Math.round(h * 0.275), t, spec);
        drawDockBeachBallVolley(ctx, Math.round(w * 0.68), dockY - 6, Math.round(w * 0.44), 78, t);
        if (hfActive) {
          drawSquadHighFiveFx(ctx, px, dockY - 6, Math.round(h * 0.275), t);
        }
        // Subtle 360° Drag-to-Orbit Turntable badge at bottom-right of Avatar Studio preview (v324)
        const deg = Number.isFinite(turntableYawRad)
          ? Math.round((((turntableYawRad * 180) / Math.PI) % 360 + 360) % 360)
          : null;
        const orbTxt = deg !== null ? `🔄 360° · ${deg}°` : '🔄 Drag to Orbit 360°';
        ctx.save();
        ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
        const otw = ctx.measureText?.(orbTxt)?.width || orbTxt.length * 6;
        const obw = otw + 14;
        const obx = w - obw - 10;
        const oby = h - 28;
        ctx.fillStyle = deg !== null ? 'rgba(14, 116, 144, 0.84)' : 'rgba(15, 23, 42, 0.64)';
        ctx.strokeStyle = deg !== null ? 'rgba(103, 232, 249, 0.72)' : 'rgba(148, 163, 184, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(obx, oby, obw, 20, 10);
        else ctx.rect(obx, oby, obw, 20);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = deg !== null ? '#ecfeff' : '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(orbTxt, obx + obw * 0.5, oby + 10.5);
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(renderPreviewFrame);
  }

  function exportAvatarPolaroidCard() {
    if (typeof document === 'undefined') return null;
    const cardW = 520;
    const cardH = 620;
    const pad = 26;
    const photoW = cardW - pad * 2;
    const photoH = 472;
    const canvas = document.createElement('canvas');
    canvas.width = cardW;
    canvas.height = cardH;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return null;

    // Crisp Polaroid frame background
    const frameGrad = ctx.createLinearGradient(0, 0, 0, cardH);
    frameGrad.addColorStop(0, '#f8fafc');
    frameGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = frameGrad;
    ctx.fillRect(0, 0, cardW, cardH);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, cardW - 2, cardH - 2);

    // Inner beach studio photo viewport
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, photoW, photoH);
    ctx.clip?.();
    ctx.translate(pad, pad);

    const waterY = Math.round(photoH * 0.77);
    const dockY = Math.round(photoH * 0.73);
    const lightProf = getTopsideLightingProfile();
    const sky = ctx.createLinearGradient(0, 0, 0, waterY);
    if (lightProf.skyStops) {
      sky.addColorStop(0, lightProf.skyStops[0]);
      sky.addColorStop(0.45, lightProf.skyStops[1]);
      sky.addColorStop(0.82, lightProf.skyStops[2]);
      sky.addColorStop(1, lightProf.skyStops[3]);
    } else {
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(1, '#bae6fd');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, photoW, waterY);

    if (lightProf.starAlpha > 0.05) {
      ctx.fillStyle = '#f8fafc';
      for (let si = 0; si < 24; si++) {
        ctx.globalAlpha = lightProf.starAlpha * 0.75;
        ctx.beginPath();
        ctx.arc((si * 73 + 21) % photoW, (si * 41 + 15) % Math.round(waterY * 0.65), (si % 3 === 0) ? 1.8 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const celX = photoW * 0.82;
    const celY = photoH * 0.18;
    const celR = 28;
    ctx.fillStyle = lightProf.sunGlow;
    ctx.beginPath();
    ctx.arc(celX, celY, celR * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lightProf.sunColor;
    ctx.beginPath();
    if (lightProf.id === 'night') {
      ctx.arc(celX, celY, celR, 0.45 * Math.PI, 1.55 * Math.PI, false);
      ctx.arc(celX + celR * 0.42, celY, celR * 0.86, 1.42 * Math.PI, 0.58 * Math.PI, true);
      ctx.closePath();
    } else {
      ctx.arc(celX, celY, celR, 0, Math.PI * 2);
    }
    ctx.fill();

    drawFestiveStringLights(ctx, 10, photoH * 0.08, photoW - 10, photoH * 0.11, 34, 1.2, 0.35);

    const sea = ctx.createLinearGradient(0, waterY, 0, photoH);
    sea.addColorStop(0, '#06b6d4');
    sea.addColorStop(1, '#0e7490');
    ctx.fillStyle = sea;
    ctx.fillRect(0, waterY, photoW, photoH - waterY);
    if (lightProf.waterTint) {
      ctx.fillStyle = lightProf.waterTint;
      ctx.fillRect(0, waterY, photoW, photoH - waterY);
    }

    // Wooden dock + umbrella + centered full diver avatar
    ctx.fillStyle = '#5c2d0c';
    ctx.fillRect(36, dockY, 14, photoH - dockY);
    ctx.fillRect(photoW - 60, dockY, 14, photoH - dockY);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, dockY - 8, photoW, 14);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, dockY - 8, photoW, 4);

    drawBeachUmbrella(ctx, 72, dockY - 5, 62, 0, -0.07);
    drawPartyGearProps(ctx, 32, dockY - 5, 44, 0.72, 'party');

    const spec = buildTopsideSpecFromAvatar(draft, {
      id: 888123,
      role: 'party-dance',
      danceMove: getHomeDockAvatarDance(),
      view: previewView === 'back' ? 'front' : previewView,
      seed: 11,
      facing: 1,
      hypeEnergy: 0.35,
    });
    drawTopsidePerson(ctx, Math.round(photoW * 0.54), dockY - 7, Math.round(photoH * 0.295), 0.72, spec);
    ctx.restore();

    // Inner photo border
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, pad, photoW, photoH);

    // Polaroid footer caption & mood badge
    const expObj = AVATAR_EXPRESSIONS.find((ex) => ex.id === (draft.expression || 'smile')) || AVATAR_EXPRESSIONS[0];
    const danceObj = HOME_DOCK_DANCES.find((dm) => dm.id === getHomeDockAvatarDance()) || HOME_DOCK_DANCES[0];
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TECHNO DIVE · BEACH CREW', pad + 4, pad + photoH + 38);

    ctx.fillStyle = '#475569';
    ctx.font = '700 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${expObj.icon} ${expObj.label}  ·  ${lightProf.icon} ${lightProf.label}  ·  ${danceObj.label}`, pad + 4, pad + photoH + 68);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `techno-dive-avatar-${draft.gender}-${draft.expression || 'smile'}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  function openAvatarCreator() {
    if (!modalEl) return;
    setHomeMenuOpen?.(false);
    draft = loadPlayerAvatar();
    activeTab = 'body';
    faceZoom = false;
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
    turntableYawRad = null;
      previewJumpStartedAt = -99;
      previewCannonStartedAt = -99;
      renderControls();
    });
  }

  faceZoomBtn?.addEventListener('click', () => {
    faceZoom = !faceZoom;
    if (faceZoom && previewView === 'back') previewView = 'front';
    previewJumpStartedAt = -99;
    previewCannonStartedAt = -99;
    renderControls();
  });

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

  detailHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-detail]');
    if (!b) return;
    const nextDetail = b.getAttribute('data-av-detail') || 'none';
    draft = normalizePlayerAvatar({ ...draft, skinDetail: nextDetail });
    if (nextDetail === 'freckles' || nextDetail === 'blush') {
      if (previewView === 'back') previewView = 'front';
    }
    renderControls();
  });

  expressionHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-expr]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, expression: b.getAttribute('data-av-expr') });
    if (previewView === 'back') previewView = 'front';
    renderControls();
  });

  eyeShapeHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-eyeshape]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, eyeShape: b.getAttribute('data-av-eyeshape') });
    if (previewView === 'back') previewView = 'front';
    renderControls();
  });

  noseHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-nose]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, noseStyle: b.getAttribute('data-av-nose') });
    if (previewView === 'back') previewView = 'front';
    renderControls();
  });

  mouthHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-mouth]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, mouthStyle: b.getAttribute('data-av-mouth') });
    if (previewView === 'back') previewView = 'front';
    renderControls();
  });

  accessoryHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-acc]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, accessory: b.getAttribute('data-av-acc') });
    renderControls();
  });

  propHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-prop]');
    if (!b) return;
    draft = normalizePlayerAvatar({ ...draft, beachProp: b.getAttribute('data-av-prop') });
    faceZoom = false;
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
      activeTab = tb.getAttribute('data-av-tab') || 'body';
      if (tabScrollEl) tabScrollEl.scrollTop = 0;
      if (activeTab === 'face') {
        faceZoom = true;
        if (previewView === 'back') previewView = 'front';
      } else {
        faceZoom = false;
      }
      renderControls();
    });
  }

  exportCardBtn?.addEventListener('click', () => {
    const url = exportAvatarPolaroidCard();
    if (url) {
      showToast?.('📸 Saved Diver Polaroid Card PNG!', 2.0);
    }
  });

  copyCodeBtn?.addEventListener('click', async () => {
    const code = encodeAvatarShareCode(draft);
    if (importInput) importInput.value = code;
    let copied = false;
    if (navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(code);
        copied = true;
      } catch {}
    }
    if (!copied && importInput) {
      try {
        importInput.focus();
        importInput.select();
        importInput.setSelectionRange?.(0, code.length);
        copied = Boolean(document.execCommand?.('copy'));
      } catch {}
    }
    if (copied) {
      showToast?.('🔗 Copied Avatar Share Code to clipboard!', 2.0);
    } else {
      showToast?.('🔗 Share Code generated in box below — copy & share!', 2.2);
    }
  });

  importCodeBtn?.addEventListener('click', () => {
    const raw = importInput?.value?.trim() || '';
    const decoded = decodeAvatarShareCode(raw);
    if (!decoded) {
      showToast?.('⚠️ Invalid share code — paste a DIVE-... code first.', 2.0);
      return;
    }
    draft = normalizePlayerAvatar(decoded);
    renderControls();
    showToast?.('📥 Imported Diver Avatar look!', 1.9);
  });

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

  boomboxHost?.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-av-vibe]');
    if (!b) return;
    const vibe = setBoomboxVibe(b.getAttribute('data-av-vibe'));
    onBoomboxVibeChanged?.(vibe);
    renderControls();
    showToast?.(`${vibe.icon} Boombox Vibe: ${vibe.label} (${vibe.bpm} BPM)`, 1.9);
  });

  volleyBtn?.addEventListener('click', () => {
    faceZoom = false;
    previewJumpStartedAt = -99;
    previewCannonStartedAt = -99;
    if (isBeachBallVolleyActive()) {
      stopBeachBallVolley();
      showToast?.('🏐 Beach Ball Volley paused.', 1.4);
    } else {
      startBeachBallVolley();
      showToast?.('🏐 Beach Ball Volley live! Tap preview to spike!', 2.0);
    }
    renderControls();
  });

  highFiveBtn?.addEventListener('click', () => {
    faceZoom = false;
    previewJumpStartedAt = -99;
    previewCannonStartedAt = -99;
    triggerSquadHighFive();
    onPlayJumpSfx?.();
    renderControls();
    showToast?.('🙌 Squad High-Five! Crew hyped up on the dock!', 1.9);
  });

  // Interactive 360° Drag-to-Orbit Turntable directly on the Avatar Studio preview canvas (v324)!
  if (previewCanvas) {
    previewCanvas.style.cursor = 'grab';
    previewCanvas.addEventListener('pointerdown', (e) => {
      if (faceZoom) return;
      turntableDragging = true;
      turntableDragMoved = false;
      turntableStartX = e.clientX;
      turntableStartYaw = Number.isFinite(turntableYawRad)
        ? turntableYawRad
        : (previewView === 'back' ? Math.PI : previewView === 'side' ? Math.PI * 0.5 : 0);
      previewCanvas.style.cursor = 'grabbing';
      try { previewCanvas.setPointerCapture?.(e.pointerId); } catch {}
    });
    previewCanvas.addEventListener('pointermove', (e) => {
      if (!turntableDragging || faceZoom) return;
      const dx = e.clientX - turntableStartX;
      if (Math.abs(dx) > 5) turntableDragMoved = true;
      if (turntableDragMoved) {
        turntableYawRad = turntableStartYaw + dx * 0.018;
      }
    });
    const endOrbit = () => {
      if (!turntableDragging) return;
      turntableDragging = false;
      previewCanvas.style.cursor = 'grab';
    };
    previewCanvas.addEventListener('pointerup', endOrbit);
    previewCanvas.addEventListener('pointercancel', endOrbit);
  }

  previewCanvas?.addEventListener('click', (e) => {
    if (turntableDragMoved) {
      turntableDragMoved = false;
      return;
    }
    if (faceZoom || !isBeachBallVolleyActive()) return;
    const rect = previewCanvas.getBoundingClientRect();
    const relX = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) - 0.5 : 0;
    const st = spikeBeachBall(relX >= 0 ? -1 : 1);
    showToast?.(`🏐 Spike! Volley ×${st.count}`, 1.2);
    renderControls();
  });

  // Wire Underwater Signal Wheel 10-Mood Quick Mask Expression Bar (v319)
  if (signalMoodsHost) {
    signalMoodsHost.innerHTML = AVATAR_EXPRESSIONS
      .map((ex) => `<button type="button" class="signal-mood-btn" data-mask-mood="${ex.id}" title="${ex.label} mask expression" aria-label="${ex.label}">${ex.icon}</button>`)
      .join('');
    signalMoodsHost.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-mask-mood]');
      if (!btn) return;
      const moodId = btn.getAttribute('data-mask-mood');
      const exObj = AVATAR_EXPRESSIONS.find((x) => x.id === moodId);
      onTriggerMaskMood?.(moodId);
      if (exObj) showToast?.(`🎭 Mask Mood: ${exObj.icon} ${exObj.label}`, 1.8);
    });
  }

  jumpTestBtn?.addEventListener('click', () => {
    faceZoom = false;
    previewCannonStartedAt = -99;
    previewJumpStartedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    renderControls();
    onPlayJumpSfx?.();
  });

  cannonTestBtn?.addEventListener('click', () => {
    faceZoom = false;
    previewJumpStartedAt = -99;
    previewCannonStartedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    renderControls();
    onPlayJumpSfx?.();
  });

  dockCannonBtn?.addEventListener('click', () => {
    faceZoom = false;
    previewJumpStartedAt = -99;
    previewCannonStartedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
    renderControls();
    onPlayJumpSfx?.();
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
