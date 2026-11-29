/**
 * Custom Player Topside Avatar Model, Persistence & Site Jump-In State (v296)
 *
 * Lets players create their own diver persona (Male/Female, body shape, skin tone, hair,
 * and bathing suit style & colors) on first visit or anytime, renders that exact avatar
 * across topside docks/boats, co-op staging, and the victory dance stage, and orchestrates
 * the run-out-and-jump-into-the-water animation whenever a dive site is picked.
 */

export const AVATAR_STORAGE_KEY = 'cave-diver-player-avatar-v1';
export const AVATAR_OUTFITS_STORAGE_KEY = 'cave-diver-player-avatar-outfits-v1';
export const TOPSIDE_LIGHTING_STORAGE_KEY = 'cave-diver-topside-lighting-v1';

export const AVATAR_FACIAL_HAIR = Object.freeze([
  { id: 'none', label: 'Clean' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'full', label: 'Full Beard' },
  { id: 'goatee', label: 'Goatee' },
  { id: 'mustache', label: 'Mustache' },
]);

export const AVATAR_EYE_COLORS = Object.freeze([
  { id: 'espresso', label: 'Espresso', color: '#1c120d' },
  { id: 'hazel', label: 'Hazel', color: '#855827' },
  { id: 'emerald', label: 'Emerald', color: '#15803d' },
  { id: 'ocean', label: 'Ocean Blue', color: '#0284c7' },
  { id: 'amber', label: 'Amber Gold', color: '#b45309' },
  { id: 'violet', label: 'Reef Violet', color: '#7c3aed' },
]);

export const AVATAR_LIP_TINTS = Object.freeze([
  { id: 'natural', label: 'Natural', color: 'rgba(190, 62, 72, 0.72)', swatch: '#be3e48' },
  { id: 'coral', label: 'Coral', color: 'rgba(244, 96, 84, 0.84)', swatch: '#f46054' },
  { id: 'rose', label: 'Soft Rose', color: 'rgba(219, 86, 128, 0.80)', swatch: '#db5680' },
  { id: 'berry', label: 'Berry', color: 'rgba(159, 24, 92, 0.86)', swatch: '#9f185c' },
  { id: 'ruby', label: 'Ruby Red', color: 'rgba(190, 18, 60, 0.90)', swatch: '#be123c' },
  { id: 'nude', label: 'Warm Nude', color: 'rgba(176, 110, 92, 0.74)', swatch: '#b06e5c' },
]);

export const TOPSIDE_TIME_PRESETS = Object.freeze([
  { id: 'midday', icon: '☀️', label: 'Midday Sun' },
  { id: 'sunset', icon: '🌅', label: 'Golden Sunset' },
  { id: 'night', icon: '🌙', label: 'Starlight Party' },
]);

export const AVATAR_SKIN_PRESETS = Object.freeze([
  { id: 'fair', label: 'Sunlit Fair', skin: '#f4cca4', shade: '#d4a373' },
  { id: 'warm', label: 'Golden Tan', skin: '#e0a878', shade: '#bd7f50' },
  { id: 'bronze', label: 'Deep Bronze', skin: '#c58250', shade: '#9c5d33' },
  { id: 'ebony', label: 'Rich Espresso', skin: '#8b5228', shade: '#653516' },
  { id: 'ivory', label: 'Porcelain Glow', skin: '#fae0c8', shade: '#ddb592' },
  { id: 'caramel', label: 'Warm Caramel', skin: '#b87242', shade: '#8d5128' },
  { id: 'rosy', label: 'Rosy Peach', skin: '#f8d5c2', shade: '#d7a48c' },
  { id: 'olive', label: 'Mediterranean Olive', skin: '#d9b082', shade: '#b18757' },
  { id: 'mahogany', label: 'Deep Mahogany', skin: '#6b3b22', shade: '#492311' },
  { id: 'obsidian', label: 'Deep Ebony', skin: '#4b2818', shade: '#2f160b' },
]);

export const AVATAR_HAIR_PRESETS = Object.freeze([
  { id: 'espresso', label: 'Espresso', color: '#1b110d' },
  { id: 'chestnut', label: 'Chestnut', color: '#3b2414' },
  { id: 'auburn', label: 'Auburn', color: '#6b381a' },
  { id: 'honey', label: 'Honey Blonde', color: '#b47c2b' },
  { id: 'sunlit', label: 'Sunlit Gold', color: '#d4a23b' },
  { id: 'coral', label: 'Coral Wave', color: '#be185d' },
  { id: 'platinum', label: 'Platinum', color: '#e2e8f0' },
  { id: 'ocean', label: 'Reef Teal', color: '#0891b2' },
  { id: 'jet', label: 'Jet Black', color: '#0d0b0c' },
  { id: 'ginger', label: 'Copper Ginger', color: '#c2410c' },
  { id: 'silver', label: 'Silver Mist', color: '#94a3b8' },
  { id: 'violet', label: 'Reef Violet', color: '#a855f7' },
]);

export const AVATAR_SKIN_UNDERTONES = Object.freeze([
  { id: 'cool', label: 'Cool', stops: ['#fde4dc', '#f2c1b0', '#d5957b', '#a3654e', '#6c3a2b', '#411f19'] },
  { id: 'neutral', label: 'Neutral', stops: ['#fae0c8', '#ecc19c', '#cf9668', '#9f643c', '#6b3b22', '#432215'] },
  { id: 'warm', label: 'Warm', stops: ['#f9e2b8', '#e6b87c', '#c98e4d', '#9e5f2c', '#6f3d18', '#4a260f'] },
]);

export function sanitizeHexColor(raw) {
  if (typeof raw !== 'string') return '';
  const m = raw.trim().match(/^#([0-9a-f]{6})$/i);
  return m ? `#${m[1].toLowerCase()}` : '';
}

function _hexToRgb(hex) {
  const clean = sanitizeHexColor(hex);
  if (!clean) return [224, 168, 120];
  return [
    parseInt(clean.slice(1, 3), 16),
    parseInt(clean.slice(3, 5), 16),
    parseInt(clean.slice(5, 7), 16),
  ];
}

function _rgbToHex(r, g, b) {
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${ch(r)}${ch(g)}${ch(b)}`;
}

/**
 * Derive a natural, warm anatomical shadow hex from ANY custom skin tone hex (v314)
 * so limb depth, chin shadows, and contours stay realistic across every complexion.
 */
export function deriveSkinShadeHex(skinHex) {
  const [r, g, b] = _hexToRgb(skinHex);
  return _rgbToHex(r * 0.81, g * 0.75, b * 0.70);
}

/**
 * Sample a realistic human skin hex along a continuous 0..1 lightness-to-depth spectrum
 * for 'cool', 'neutral', or 'warm' undertones (v314).
 */
export function sampleSkinToneSpectrum(depth01 = 0.35, undertone = 'neutral') {
  const t = Math.max(0, Math.min(1, Number.isFinite(Number(depth01)) ? Number(depth01) : 0.35));
  const ut = AVATAR_SKIN_UNDERTONES.find((u) => u.id === undertone) || AVATAR_SKIN_UNDERTONES[1];
  const stops = ut.stops;
  const scaled = t * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = _hexToRgb(stops[idx]);
  const b = _hexToRgb(stops[idx + 1]);
  return _rgbToHex(
    a[0] + (b[0] - a[0]) * frac,
    a[1] + (b[1] - a[1]) * frac,
    a[2] + (b[2] - a[2]) * frac
  );
}

export const AVATAR_ACCESSORIES = Object.freeze([
  { id: 'none', label: 'Natural' },
  { id: 'cat-eye', label: 'Cat-Eye' },
  { id: 'aviators', label: 'Aviators' },
  { id: 'sport-wrap', label: 'Sport Visor' },
  { id: 'dive-mask', label: 'Dive Mask' },
  { id: 'sun-hat', label: 'Sun Hat' },
  { id: 'flower-lei', label: '🌺 Flower Lei' },
  { id: 'snorkel', label: '🤿 Snorkel' },
  { id: 'visor-cap', label: '🧢 Visor Cap' },
]);

export const AVATAR_SWIM_PATTERNS = Object.freeze([
  { id: 'solid', label: 'Solid' },
  { id: 'stripes', label: 'Stripes' },
  { id: 'tropical', label: 'Tropical' },
  { id: 'sunset', label: 'Sunset Fade' },
  { id: 'animal', label: 'Leopard' },
  { id: 'metallic', label: 'Shimmer' },
]);

export const HOME_DOCK_DANCES = Object.freeze([
  { id: 'kpop-hip-sway', label: '✨ K-Pop Sway' },
  { id: 'kpop-point', label: '💜 K-Pop Point' },
  { id: 'tiktok-wave', label: '🌊 TikTok Wave' },
  { id: 'tiktok-hip-dip', label: '🔥 Hip Dip' },
  { id: 'salsa', label: '💃 Salsa' },
  { id: 'disco', label: '🕺 Disco' },
  { id: 'twerk', label: '🍑 Twerk' },
  { id: 'hula', label: '🌺 Hula' },
]);

export const AVATAR_FEMALE_HAIRSTYLES = Object.freeze([
  { id: 'waves', label: 'Beach Waves' },
  { id: 'ponytail', label: 'High Pony' },
  { id: 'space-buns', label: 'Space Buns' },
  { id: 'bob', label: 'Beach Bob' },
  { id: 'top-knot', label: 'High Bun' },
  { id: 'twin-braids', label: 'Twin Braids' },
]);

export const AVATAR_MALE_HAIRSTYLES = Object.freeze([
  { id: 'fade', label: 'Classic Fade' },
  { id: 'surfer', label: 'Surfer Flow' },
  { id: 'curls', label: 'Textured Curls' },
  { id: 'man-bun', label: 'Top Knot' },
  { id: 'buzz', label: 'Buzz Cut' },
  { id: 'cap', label: 'Backwards Cap' },
]);

export const AVATAR_FEMALE_BODIES = Object.freeze([
  { id: 'petite', label: 'Petite' },
  { id: 'athletic-f', label: 'Athletic' },
  { id: 'hourglass', label: 'Hourglass' },
  { id: 'voluptuous', label: 'Curvy' },
]);

export const AVATAR_MALE_BODIES = Object.freeze([
  { id: 'lean-surfer', label: 'Surfer' },
  { id: 'athletic-m', label: 'Athletic' },
  { id: 'muscular', label: 'Muscular' },
  { id: 'dad-bod', label: 'Relaxed' },
]);

export const AVATAR_FEMALE_TOP_STYLES = Object.freeze([
  { id: 'triangle-halter', label: 'Triangle Bikini' },
  { id: 'balconette', label: 'Balconette' },
  { id: 'bandeau', label: 'Bandeau' },
  { id: 'plunge-onepiece', label: 'Plunge 1-Piece' },
  { id: 'sporty-crop', label: 'Sporty Crop' },
  { id: 'wrap-crisscross', label: 'Wrap Keyhole' },
]);

export const AVATAR_FEMALE_SWIMS = Object.freeze([
  { id: 'coral', label: 'Coral Sun', primary: '#fb7185', accent: '#fef08a', style: 'bikini' },
  { id: 'hotpink', label: 'Hot Pink', primary: '#ec4899', accent: '#ffffff', style: 'bikini' },
  { id: 'aqua', label: 'Lagoon Aqua', primary: '#06b6d4', accent: '#f97316', style: 'bikini' },
  { id: 'violet', label: 'Reef Violet', primary: '#a855f7', accent: '#67e8f9', style: 'bikini' },
  { id: 'gold', label: 'Solar Gold', primary: '#facc15', accent: '#ec4899', style: 'bikini' },
  { id: 'sunset', label: 'Sunset', primary: '#f97316', accent: '#38bdf8', style: 'bikini' },
  { id: 'emerald', label: 'Emerald Reef', primary: '#10b981', accent: '#fde047', style: 'bikini' },
  { id: 'midnight', label: 'Midnight Gold', primary: '#0f172a', accent: '#facc15', style: 'bikini' },
]);

export const AVATAR_MALE_SWIMS = Object.freeze([
  { id: 'ocean', label: 'Ocean Shorts', primary: '#0284c7', accent: '#fde047', style: 'boardshorts' },
  { id: 'lifeguard', label: 'Lifeguard Red', primary: '#ef4444', accent: '#ffffff', style: 'boardshorts' },
  { id: 'tropical', label: 'Resort Shirt', primary: '#10b981', accent: '#fef08a', style: 'resort-shirt' },
  { id: 'rashguard', label: 'Surf Rashguard', primary: '#f97316', accent: '#0f172a', style: 'rashguard' },
  { id: 'indigo', label: 'Indigo Shorts', primary: '#6366f1', accent: '#38bdf8', style: 'boardshorts' },
  { id: 'briefs', label: 'Swim Briefs', primary: '#0ea5e9', accent: '#fde047', style: 'swim-briefs' },
  { id: 'coral-trunks', label: 'Coral Trunks', primary: '#f43f5e', accent: '#fef08a', style: 'boardshorts' },
  { id: 'stealth-rash', label: 'Abyss Rash', primary: '#0f172a', accent: '#38bdf8', style: 'rashguard' },
]);

export const DEFAULT_PLAYER_AVATAR = Object.freeze({
  configured: false,
  gender: 'female',
  bodyType: 'hourglass',
  skinIdx: 1,
  skinHex: '',
  hairIdx: 1,
  hairHex: '',
  hairStyle: 'waves',
  topStyle: 'triangle-halter',
  swimIdx: 0,
  swimPrimaryHex: '',
  swimAccentHex: '',
  swimPattern: 'solid',
  accessory: 'none',
  facialHair: 'none',
  eyeColor: 'espresso',
  lipTint: 'natural',
});

let _cachedAvatar = null;
let _cachedDiverAppearance = null;
let _cachedTopsideBase = null;
let _homeDockDanceIdx = 0;

export function getHomeDockAvatarDance() {
  return HOME_DOCK_DANCES[_homeDockDanceIdx % HOME_DOCK_DANCES.length]?.id || 'kpop-hip-sway';
}

export function getHomeDockAvatarDanceMeta() {
  return HOME_DOCK_DANCES[_homeDockDanceIdx % HOME_DOCK_DANCES.length] || HOME_DOCK_DANCES[0];
}

export function cycleHomeDockAvatarDance(explicitId = null) {
  if (typeof explicitId === 'string' && explicitId) {
    const found = HOME_DOCK_DANCES.findIndex((d) => d.id === explicitId);
    if (found >= 0) {
      _homeDockDanceIdx = found;
      return HOME_DOCK_DANCES[_homeDockDanceIdx];
    }
  }
  _homeDockDanceIdx = (_homeDockDanceIdx + 1) % HOME_DOCK_DANCES.length;
  return HOME_DOCK_DANCES[_homeDockDanceIdx];
}

function _clampInt(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

export function normalizePlayerAvatar(raw = {}) {
  const gender = raw?.gender === 'male' ? 'male' : 'female';
  const validBodies = gender === 'male' ? AVATAR_MALE_BODIES : AVATAR_FEMALE_BODIES;
  const bodyType = validBodies.some((b) => b.id === raw?.bodyType)
    ? raw.bodyType
    : (gender === 'male' ? 'athletic-m' : 'hourglass');
  const validHairs = gender === 'male' ? AVATAR_MALE_HAIRSTYLES : AVATAR_FEMALE_HAIRSTYLES;
  const hairStyle = validHairs.some((h) => h.id === raw?.hairStyle)
    ? raw.hairStyle
    : (gender === 'male' ? 'fade' : 'waves');
  const topStyle = AVATAR_FEMALE_TOP_STYLES.some((t) => t.id === raw?.topStyle)
    ? raw.topStyle
    : 'triangle-halter';
  const accessory = AVATAR_ACCESSORIES.some((a) => a.id === raw?.accessory)
    ? raw.accessory
    : 'none';
  const swimPattern = AVATAR_SWIM_PATTERNS.some((p) => p.id === raw?.swimPattern)
    ? raw.swimPattern
    : 'solid';
  const facialHair = AVATAR_FACIAL_HAIR.some((f) => f.id === raw?.facialHair)
    ? raw.facialHair
    : 'none';
  const eyeColor = AVATAR_EYE_COLORS.some((e) => e.id === raw?.eyeColor)
    ? raw.eyeColor
    : 'espresso';
  const lipTint = AVATAR_LIP_TINTS.some((l) => l.id === raw?.lipTint)
    ? raw.lipTint
    : 'natural';
  const swimList = gender === 'male' ? AVATAR_MALE_SWIMS : AVATAR_FEMALE_SWIMS;
  return {
    configured: Boolean(raw?.configured),
    gender,
    bodyType,
    skinIdx: _clampInt(raw?.skinIdx, 0, AVATAR_SKIN_PRESETS.length - 1, DEFAULT_PLAYER_AVATAR.skinIdx),
    skinHex: sanitizeHexColor(raw?.skinHex),
    hairIdx: _clampInt(raw?.hairIdx, 0, AVATAR_HAIR_PRESETS.length - 1, DEFAULT_PLAYER_AVATAR.hairIdx),
    hairHex: sanitizeHexColor(raw?.hairHex),
    hairStyle,
    topStyle,
    swimIdx: _clampInt(raw?.swimIdx, 0, swimList.length - 1, 0),
    swimPrimaryHex: sanitizeHexColor(raw?.swimPrimaryHex),
    swimAccentHex: sanitizeHexColor(raw?.swimAccentHex),
    swimPattern,
    accessory,
    facialHair,
    eyeColor,
    lipTint,
  };
}

function _resolveSkinFromNorm(av) {
  if (av.skinHex) return { skin: av.skinHex, shade: deriveSkinShadeHex(av.skinHex) };
  const preset = AVATAR_SKIN_PRESETS[av.skinIdx] || AVATAR_SKIN_PRESETS[1];
  return { skin: preset.skin, shade: preset.shade };
}
function _resolveHairFromNorm(av) {
  if (av.hairHex) return av.hairHex;
  const preset = AVATAR_HAIR_PRESETS[av.hairIdx] || AVATAR_HAIR_PRESETS[1];
  return preset.color;
}
function _resolveSwimFromNorm(av) {
  const swimList = av.gender === 'male' ? AVATAR_MALE_SWIMS : AVATAR_FEMALE_SWIMS;
  const swimPreset = swimList[av.swimIdx] || swimList[0];
  const isOnePiece = av.gender === 'female' && av.topStyle === 'plunge-onepiece';
  return {
    primary: av.swimPrimaryHex || swimPreset.primary,
    accent: av.swimAccentHex || swimPreset.accent,
    style: isOnePiece ? 'onepiece' : swimPreset.style,
    pattern: av.swimPattern || 'solid',
  };
}
function _resolveEyeFromNorm(av) {
  const found = AVATAR_EYE_COLORS.find((e) => e.id === av.eyeColor);
  return found ? found.color : AVATAR_EYE_COLORS[0].color;
}
function _resolveLipFromNorm(av) {
  const found = AVATAR_LIP_TINTS.find((l) => l.id === av.lipTint);
  return found ? found.color : AVATAR_LIP_TINTS[0].color;
}

export function resolveAvatarSkinColors(avatar = null) {
  return _resolveSkinFromNorm(avatar ? normalizePlayerAvatar(avatar) : getActivePlayerAvatar());
}

export function resolveAvatarHairColor(avatar = null) {
  return _resolveHairFromNorm(avatar ? normalizePlayerAvatar(avatar) : getActivePlayerAvatar());
}

export function resolveAvatarSwimColors(avatar = null) {
  return _resolveSwimFromNorm(avatar ? normalizePlayerAvatar(avatar) : getActivePlayerAvatar());
}

export function resolveAvatarEyeColor(avatar = null) {
  return _resolveEyeFromNorm(avatar ? normalizePlayerAvatar(avatar) : getActivePlayerAvatar());
}

export function resolveAvatarLipColor(avatar = null) {
  return _resolveLipFromNorm(avatar ? normalizePlayerAvatar(avatar) : getActivePlayerAvatar());
}

/**
 * Load the 3 persisted custom avatar outfit slots from localStorage (v316).
 */
export function loadSavedAvatarOutfits() {
  const slots = [null, null, null];
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AVATAR_OUTFITS_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          for (let i = 0; i < 3; i++) {
            if (arr[i] && typeof arr[i] === 'object') {
              slots[i] = normalizePlayerAvatar({ ...arr[i], configured: true });
            }
          }
        }
      }
    }
  } catch (_) {}
  return slots;
}

/**
 * Persist an avatar preset into outfit slot 0, 1, or 2 (v316).
 */
export function saveAvatarOutfitSlot(slotIdx, avatar) {
  const idx = _clampInt(slotIdx, 0, 2, 0);
  const slots = loadSavedAvatarOutfits();
  slots[idx] = normalizePlayerAvatar({ ...(avatar || getActivePlayerAvatar()), configured: true });
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AVATAR_OUTFITS_STORAGE_KEY, JSON.stringify(slots));
    }
  } catch (_) {}
  return slots;
}

/**
 * Generate a stylish randomized diver avatar preserving optional gender lock (v316).
 */
export function randomizePlayerAvatar(gender = null, rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const g = gender === 'male' || gender === 'female' ? gender : (rng() < 0.5 ? 'female' : 'male');
  const bodies = g === 'male' ? AVATAR_MALE_BODIES : AVATAR_FEMALE_BODIES;
  const hairs = g === 'male' ? AVATAR_MALE_HAIRSTYLES : AVATAR_FEMALE_HAIRSTYLES;
  const swims = g === 'male' ? AVATAR_MALE_SWIMS : AVATAR_FEMALE_SWIMS;
  return normalizePlayerAvatar({
    configured: true,
    gender: g,
    bodyType: pick(bodies).id,
    skinIdx: Math.floor(rng() * AVATAR_SKIN_PRESETS.length),
    skinHex: '',
    hairIdx: Math.floor(rng() * AVATAR_HAIR_PRESETS.length),
    hairHex: '',
    hairStyle: pick(hairs).id,
    topStyle: pick(AVATAR_FEMALE_TOP_STYLES).id,
    swimIdx: Math.floor(rng() * swims.length),
    swimPrimaryHex: '',
    swimAccentHex: '',
    swimPattern: pick(AVATAR_SWIM_PATTERNS).id,
    accessory: pick(AVATAR_ACCESSORIES).id,
    facialHair: g === 'male' ? pick(AVATAR_FACIAL_HAIR).id : 'none',
    eyeColor: pick(AVATAR_EYE_COLORS).id,
    lipTint: g === 'female' ? pick(AVATAR_LIP_TINTS).id : 'natural',
  });
}

export function loadPlayerAvatar() {
  if (_cachedAvatar) return { ..._cachedAvatar };
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
      if (raw) {
        _cachedAvatar = normalizePlayerAvatar(JSON.parse(raw));
        return { ..._cachedAvatar };
      }
    }
  } catch (_) {}
  _cachedAvatar = { ...DEFAULT_PLAYER_AVATAR };
  return { ..._cachedAvatar };
}

export function getActivePlayerAvatar() {
  if (!_cachedAvatar) loadPlayerAvatar();
  return _cachedAvatar || DEFAULT_PLAYER_AVATAR;
}

export function savePlayerAvatar(next) {
  const clean = normalizePlayerAvatar(next);
  _cachedAvatar = clean;
  _cachedDiverAppearance = null;
  _cachedTopsideBase = null;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch (_) {}
  return { ...clean };
}

export function resetPlayerAvatarCache() {
  _cachedAvatar = null;
  _cachedDiverAppearance = null;
  _cachedTopsideBase = null;
}

/**
 * Convert a player avatar profile into a ready-to-render `drawTopsidePerson(...)` spec.
 */
export function buildTopsideSpecFromAvatar(avatar = null, overrides = {}) {
  if (!avatar) {
    if (!_cachedTopsideBase) {
      const av = getActivePlayerAvatar();
      const skinCols = _resolveSkinFromNorm(av);
      _cachedTopsideBase = {
        gender: av.gender,
        bodyType: av.bodyType,
        hairStyle: av.hairStyle,
        accessory: av.accessory || 'none',
        facialHair: av.gender === 'male' ? (av.facialHair || 'none') : 'none',
        eyeColor: _resolveEyeFromNorm(av),
        lipColor: _resolveLipFromNorm(av),
        topStyle: av.gender === 'female' ? av.topStyle : undefined,
        customSkin: { skin: skinCols.skin, shade: skinCols.shade },
        customHair: _resolveHairFromNorm(av),
        customSwim: _resolveSwimFromNorm(av),
      };
    }
    return { ..._cachedTopsideBase, ...overrides };
  }
  const av = normalizePlayerAvatar(avatar);
  const skinCols = _resolveSkinFromNorm(av);
  return {
    gender: av.gender,
    bodyType: av.bodyType,
    hairStyle: av.hairStyle,
    accessory: av.accessory || 'none',
    facialHair: av.gender === 'male' ? (av.facialHair || 'none') : 'none',
    eyeColor: _resolveEyeFromNorm(av),
    lipColor: _resolveLipFromNorm(av),
    topStyle: av.gender === 'female' ? av.topStyle : undefined,
    customSkin: { skin: skinCols.skin, shade: skinCols.shade },
    customHair: _resolveHairFromNorm(av),
    customSwim: _resolveSwimFromNorm(av),
    ...overrides,
  };
}

/**
 * Resolve skin tone, hair color & hairstyle for underwater diver rendering continuity (v308/v314).
 */
export function getDiverAvatarAppearance(avatar = null) {
  if (!avatar && _cachedDiverAppearance) return _cachedDiverAppearance;
  const av = avatar ? normalizePlayerAvatar(avatar) : getActivePlayerAvatar();
  const skinCols = _resolveSkinFromNorm(av);
  const res = {
    gender: av.gender,
    bodyType: av.bodyType,
    skin: skinCols.skin,
    skinShade: skinCols.shade,
    hair: _resolveHairFromNorm(av),
    hairStyle: av.hairStyle,
    accessory: av.accessory || 'none',
  };
  if (!avatar) _cachedDiverAppearance = res;
  return res;
}

/**
 * Deterministic customized topside & underwater avatar for any AI or Co-op squad buddy (v308).
 */
export function buildSquadMemberAvatar(member = null, idx = 0) {
  if (member?.avatar && typeof member.avatar === 'object') {
    return normalizePlayerAvatar(member.avatar);
  }
  const nameStr = String(member?.name || member?.id || `buddy-${idx}`);
  let h = idx * 31 + 7;
  for (let i = 0; i < nameStr.length; i++) {
    h = (h * 33 + nameStr.charCodeAt(i)) >>> 0;
  }
  const gender = (h % 2) === 0 ? 'female' : 'male';
  const bodies = gender === 'male' ? AVATAR_MALE_BODIES : AVATAR_FEMALE_BODIES;
  const hairs = gender === 'male' ? AVATAR_MALE_HAIRSTYLES : AVATAR_FEMALE_HAIRSTYLES;
  const swims = gender === 'male' ? AVATAR_MALE_SWIMS : AVATAR_FEMALE_SWIMS;
  return normalizePlayerAvatar({
    configured: true,
    gender,
    bodyType: bodies[(h >>> 1) % bodies.length].id,
    skinIdx: (h >>> 3) % AVATAR_SKIN_PRESETS.length,
    hairIdx: (h >>> 5) % AVATAR_HAIR_PRESETS.length,
    hairStyle: hairs[(h >>> 7) % hairs.length].id,
    topStyle: AVATAR_FEMALE_TOP_STYLES[(h >>> 9) % AVATAR_FEMALE_TOP_STYLES.length].id,
    swimIdx: (h >>> 11) % swims.length,
    swimPattern: AVATAR_SWIM_PATTERNS[(h >>> 15) % AVATAR_SWIM_PATTERNS.length].id,
    accessory: AVATAR_ACCESSORIES[(h >>> 13) % AVATAR_ACCESSORIES.length].id,
  });
}

// ── Reactive Topside Avatar Site Jump-In & Level-Start Dive Launch State (v296 / v300 / v308) ──
const _nowSec = () => (typeof performance !== 'undefined' && performance.now ? performance.now() * 0.001 : Date.now() * 0.001);

const _jumpState = {
  triggeredAt: -99,
  levelId: '',
  duration: 4.0,
  seq: 0,
};

const _launchState = {
  triggeredAt: -99,
  levelId: '',
  livery: null,
  squad: [],
  duration: 2.95,
  seq: 0,
};

/**
 * Trigger the player's custom avatar to run out onto the dock/boat stern and leap into the water!
 * Called whenever a dive site is picked on the Home Screen or when saving a new avatar.
 */
export function triggerAvatarSiteJump(levelId = '') {
  _launchState.triggeredAt = -99;
  _jumpState.triggeredAt = _nowSec();
  _jumpState.levelId = String(levelId || '');
  _jumpState.seq += 1;
  return _jumpState.seq;
}

/**
 * Inspect whether the player's avatar site-pick jump-in animation is currently active.
 */
const _INACTIVE_JUMP = Object.freeze({ active: false, elapsed: -1, duration: 4.0, levelId: '', seq: 0 });
const _INACTIVE_LAUNCH = Object.freeze({ active: false, elapsed: -1, duration: 2.95, levelId: '', livery: null, squad: Object.freeze([]), diverHidden: false, emergeAlpha: 1, camLiftM: 0, seq: 0 });
const _INACTIVE_CANNONBALL = Object.freeze({ active: false, elapsed: -1, duration: 3.9, levelId: '', squad: Object.freeze([]), seq: 0 });

export function getAvatarSiteJumpState(nowSec = _nowSec()) {
  if (_jumpState.triggeredAt < 0) return _INACTIVE_JUMP;
  const elapsed = nowSec - _jumpState.triggeredAt;
  const active = elapsed >= 0 && elapsed < _jumpState.duration;
  if (!active) return _INACTIVE_JUMP;
  return {
    active: true,
    elapsed,
    duration: _jumpState.duration,
    levelId: _jumpState.levelId,
    seq: _jumpState.seq,
  };
}

/**
 * Trigger the level-start transition (v300 / v308 squad sync):
 * Standing player + squad avatars make a ready motion -> scuba gear pops on -> jump cleanly
 * into the water in staggered formation -> seamlessly become your playable underwater divers!
 */
export function triggerAvatarDiveLaunch(levelId = '', livery = null, squad = []) {
  _jumpState.triggeredAt = -99;
  _launchState.triggeredAt = _nowSec();
  _launchState.levelId = String(levelId || '');
  _launchState.livery = livery || null;
  _launchState.squad = Array.isArray(squad)
    ? squad.slice(0, 3).map((m, idx) => ({
        id: m?.id || `sq-${idx}`,
        name: m?.name || `Buddy ${idx + 1}`,
        livery: m?.livery || null,
        avatar: buildSquadMemberAvatar(m, idx),
      }))
    : [];
  _launchState.duration = _launchState.squad.length > 0 ? 3.15 : 2.65;
  _launchState.seq += 1;
  return _launchState.seq;
}

/**
 * Cancel an in-progress level-start launch transition immediately (e.g. when player steers early).
 */
export function cancelAvatarDiveLaunch() {
  _launchState.triggeredAt = -99;
}

/**
 * Inspect live level-start dive launch transition timing & handoff blend values.
 *   0.00 -> 0.58s : Ready-up motion on dock/boat in bathing suit
 *   0.58 -> 1.12s : Scuba gear pop-on flash & lock-in
 *   1.12 -> 2.04s : Geared springboard dive leap into the entry water
 *   2.04 -> 2.65s : Splashdown plume & smooth underwater diver emerge handoff
 */
export function getAvatarDiveLaunchState(nowSec = _nowSec()) {
  if (_launchState.triggeredAt < 0) return _INACTIVE_LAUNCH;
  const elapsed = nowSec - _launchState.triggeredAt;
  const active = elapsed >= 0 && elapsed < _launchState.duration;
  if (!active) return _INACTIVE_LAUNCH;
  const diverHidden = elapsed < 2.04;
  const emergeAlpha = diverHidden ? 0 : Math.min(1, (elapsed - 2.04) / 0.42);
  let camLiftM = 0;
  if (elapsed < 0.25) {
    const u = elapsed / 0.25;
    camLiftM = 2.6 * (u * u * (3 - 2 * u));
  } else if (elapsed < 1.85) {
    camLiftM = 2.6;
  } else {
    const u = Math.min(1, (elapsed - 1.85) / 0.72);
    camLiftM = 2.6 * (1 - u * u * (3 - 2 * u));
  }
  return {
    active: true,
    elapsed,
    duration: _launchState.duration,
    levelId: _launchState.levelId,
    livery: _launchState.livery,
    squad: _launchState.squad,
    diverHidden,
    emergeAlpha,
    camLiftM,
    seq: _launchState.seq,
  };
}

// ── Squad Cannonball Flip Event (v316) ──
const _cannonballState = {
  triggeredAt: -99,
  levelId: '',
  squad: [],
  duration: 3.9,
  seq: 0,
};

/**
 * Launch your custom avatar + active squadmates into a synchronized tucked cannonball flip off
 * the dock or dive boat stern with a massive splash plume!
 */
export function triggerSquadCannonball(levelId = '', squad = []) {
  _jumpState.triggeredAt = -99;
  _launchState.triggeredAt = -99;
  _cannonballState.triggeredAt = _nowSec();
  _cannonballState.levelId = String(levelId || '');
  _cannonballState.squad = Array.isArray(squad)
    ? squad.slice(0, 3).map((m, idx) => ({
        id: m?.id || `cb-${idx}`,
        name: m?.name || `Buddy ${idx + 1}`,
        avatar: buildSquadMemberAvatar(m, idx),
      }))
    : [];
  _cannonballState.seq += 1;
  return _cannonballState.seq;
}

export function getSquadCannonballState(nowSec = _nowSec()) {
  if (_cannonballState.triggeredAt < 0) return _INACTIVE_CANNONBALL;
  const elapsed = nowSec - _cannonballState.triggeredAt;
  const active = elapsed >= 0 && elapsed < _cannonballState.duration;
  if (!active) return _INACTIVE_CANNONBALL;
  return {
    active: true,
    elapsed,
    duration: _cannonballState.duration,
    levelId: _cannonballState.levelId,
    squad: _cannonballState.squad,
    seq: _cannonballState.seq,
  };
}

// ── Dynamic Topside Time-of-Day Party Lighting (Midday Sun · Golden Sunset · Starlight Party, v316) ──
let _cachedTopsideTime = null;

export function getTopsideTimeOfDay() {
  if (_cachedTopsideTime) return _cachedTopsideTime;
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(TOPSIDE_LIGHTING_STORAGE_KEY);
      if (TOPSIDE_TIME_PRESETS.some((p) => p.id === saved)) {
        _cachedTopsideTime = saved;
        return saved;
      }
    }
  } catch (_) {}
  _cachedTopsideTime = 'midday';
  return 'midday';
}

export function setTopsideTimeOfDay(id) {
  const clean = TOPSIDE_TIME_PRESETS.some((p) => p.id === id) ? id : 'midday';
  _cachedTopsideTime = clean;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOPSIDE_LIGHTING_STORAGE_KEY, clean);
    }
  } catch (_) {}
  return TOPSIDE_TIME_PRESETS.find((p) => p.id === clean) || TOPSIDE_TIME_PRESETS[0];
}

export function cycleTopsideTimeOfDay() {
  const cur = getTopsideTimeOfDay();
  const idx = TOPSIDE_TIME_PRESETS.findIndex((p) => p.id === cur);
  const next = TOPSIDE_TIME_PRESETS[(idx + 1) % TOPSIDE_TIME_PRESETS.length];
  return setTopsideTimeOfDay(next.id);
}

const TOPSIDE_LIGHTING_PROFILES = Object.freeze({
  midday: Object.freeze({
    id: 'midday',
    icon: '☀️',
    label: 'Midday Sun',
    skyStops: null,
    waterTint: '',
    bulbGlowBoost: 1.0,
    starAlpha: 0,
    sunColor: '#fef08a',
    sunGlow: 'rgba(254, 240, 138, 0.22)',
  }),
  sunset: Object.freeze({
    id: 'sunset',
    icon: '🌅',
    label: 'Golden Sunset',
    skyStops: Object.freeze(['#312e81', '#db2777', '#fb923c', '#fde047']),
    waterTint: 'rgba(251, 146, 60, 0.24)',
    bulbGlowBoost: 1.55,
    starAlpha: 0.22,
    sunColor: '#fb923c',
    sunGlow: 'rgba(251, 146, 60, 0.42)',
  }),
  night: Object.freeze({
    id: 'night',
    icon: '🌙',
    label: 'Starlight Party',
    skyStops: Object.freeze(['#020617', '#0f172a', '#1e1b4b', '#312e81']),
    waterTint: 'rgba(15, 23, 42, 0.46)',
    bulbGlowBoost: 2.35,
    starAlpha: 0.94,
    sunColor: '#e2e8f0',
    sunGlow: 'rgba(186, 230, 253, 0.28)',
  }),
});

export function getTopsideLightingProfile(id = getTopsideTimeOfDay()) {
  return TOPSIDE_LIGHTING_PROFILES[id] || TOPSIDE_LIGHTING_PROFILES.midday;
}
