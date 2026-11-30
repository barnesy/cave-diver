/**
 * Living Topside & Background Crowds Renderer (v289)
 * Populates every dive site topside, charter boat, cenote rim, staging dock,
 * and menu/loading backdrop with lively animated co-ed crowds (women & men across
 * 8 varied body types) in resort swimwear and diving gear — busting out 14 popular
 * dances with natural beat-snapped groove, 2-bone IK grounded legs, contrapposto
 * shoulder tilt, and independent spring-mass secondary motion alongside divers
 * suiting up, toasting drinks, sunbathing, and floating in pool rings.
 *
 * Zero per-frame heap allocations & zero per-person gradients so the mobile 4x CPU
 * < 15.0 ms performance guard stays rock-solid.
 */
import {
  drawBiomeSurfaceHangout,
  drawPartyDiveBoatEnhancements,
  drawTopsideCannonballer,
  drawTopsideHypeOverlay,
  getTopsideHypeEnergy,
} from './topsidePropsRenderer.js';
import { getHyperRealSprite, HYPER_REAL_UMBRELLA_KEYS } from '../hyperRealSprites.js';
import {
  buildTopsideSpecFromAvatar,
  buildSquadMemberAvatar,
  getAvatarSiteJumpState,
  getAvatarDiveLaunchState,
  getSquadCannonballState,
  getHomeDockAvatarDance,
  getTopsideLightingProfile,
} from '../playerAvatar.js';
import {
  getBoomboxBeat,
  stepBeachBallVolley,
  getSquadHighFiveState,
} from '../beachPartyDock.js';
import { resolveDiverLiveryPalette } from '../rigLivery.js';
import {
  DANCE_CATALOG,
  POPULAR_DANCE_MOVES,
  computeSequenceDanceBody,
  computeSequenceDanceArms,
  assignClassicDanceHandStyle,
  applyFluidArmKinematics,
  drawExpressiveHand,
  resolveDance25DState,
  compute3DDepthProjection,
  draw25DFloorShadowsAndPuffs,
  drawArmTorsoCastShadow,
} from './danceChoreography.js';

export { DANCE_CATALOG, POPULAR_DANCE_MOVES };

const SKIN_TONES = Object.freeze([
  '#f4cca4',
  '#e0a878',
  '#c58250',
  '#8b5228',
  '#f0bf95',
  '#a96a40',
  '#f8d5c2',
  '#d9b082',
  '#6b3b22',
  '#4b2818',
]);

// Precomputed warm depth-shading & sunlit-highlight pairs for zero-allocation 3D anatomical shading
const SKIN_SHADES = Object.freeze([
  '#dca97e',
  '#c58859',
  '#a56336',
  '#6e3d1b',
  '#d49b6e',
  '#8c502a',
  '#d7a48c',
  '#b18757',
  '#492311',
  '#2f160b',
]);

const SKIN_HIGHLIGHTS = Object.freeze([
  '#fde3c8',
  '#f0c29a',
  '#da9d6f',
  '#a86c42',
  '#fad5b4',
  '#c4865c',
  '#ffe9dc',
  '#ecc79c',
  '#8b5438',
  '#6c3f2a',
]);

const HAIR_COLORS = Object.freeze([
  '#1e1b18',
  '#4a2e19',
  '#b45309',
  '#eab308',
  '#7c2d12',
  '#0f172a',
  '#c2410c',
  '#94a3b8',
  '#be185d',
  '#0891b2',
]);

const SWIM_PALETTES = Object.freeze([
  { primary: '#fb7185', accent: '#fef08a', style: 'bikini' },     // Coral-pink bikini
  { primary: '#ec4899', accent: '#ffffff', style: 'bikini' },     // Hot pink bikini
  { primary: '#facc15', accent: '#ec4899', style: 'onepiece' },   // Sunny yellow one-piece
  { primary: '#06b6d4', accent: '#f97316', style: 'bikini' },     // Turquoise bikini
  { primary: '#a855f7', accent: '#67e8f9', style: 'bikini' },     // Violet-cyan bikini
  { primary: '#10b981', accent: '#fde047', style: 'onepiece' },   // Emerald cutout one-piece
  { primary: '#f97316', accent: '#38bdf8', style: 'bikini' },     // Sunset orange bikini
  { primary: '#38bdf8', accent: '#f43f5e', style: 'onepiece' },   // Sky blue one-piece
]);

const MALE_SWIM_PALETTES = Object.freeze([
  { primary: '#0284c7', accent: '#fde047', style: 'boardshorts' },  // Ocean blue boardshorts
  { primary: '#ef4444', accent: '#ffffff', style: 'boardshorts' },  // Lifeguard red boardshorts
  { primary: '#10b981', accent: '#fef08a', style: 'resort-shirt' }, // Emerald open tropical shirt + shorts
  { primary: '#f97316', accent: '#0f172a', style: 'rashguard' },    // Sunset surf rashguard + trunks
  { primary: '#6366f1', accent: '#38bdf8', style: 'boardshorts' },  // Indigo striped boardshorts
  { primary: '#14b8a6', accent: '#fb7185', style: 'resort-shirt' }, // Teal resort shirt + coral trim
  { primary: '#0ea5e9', accent: '#facc15', style: 'rashguard' },    // Cyan dive rashguard
  { primary: '#ec4899', accent: '#fef08a', style: 'swim-briefs' },  // Retro neon lifeguard briefs
]);

const WETSUIT_PALETTES = Object.freeze([
  { suit: '#1e293b', trim: '#38bdf8', tank: '#eab308', fin: '#facc15' },
  { suit: '#18181b', trim: '#f97316', tank: '#cbd5e1', fin: '#fb923c' },
  { suit: '#0f2942', trim: '#2dd4bf', tank: '#e2e8f0', fin: '#22d3ee' },
  { suit: '#1f2937', trim: '#ec4899', tank: '#facc15', fin: '#f472b6' },
]);

const UMBRELLA_PALETTES = Object.freeze([
  ['#f43f5e', '#fef9c3'],
  ['#0ea5e9', '#ffffff'],
  ['#f97316', '#fde047'],
  ['#10b981', '#ecfeff'],
]);

const FLOAT_COLORS = Object.freeze([
  { ring: '#f472b6', stripe: '#fdf2f8' }, // Flamingo pink
  { ring: '#38bdf8', stripe: '#fef08a' }, // Tropical cyan-gold
  { ring: '#fb923c', stripe: '#ffffff' }, // Sunset tangerine
  { ring: '#a78bfa', stripe: '#67e8f9' }, // Electric violet
]);

/**
 * 4 distinct female body presets (petite -> athletic -> classic hourglass -> tall voluptuous).
 * All widths are half-widths in world-meter units (base height ~1.68m * hScale).
 */
export const FEMALE_BODY_PROFILES = Object.freeze([
  { id: 'petite',     gender: 'female', hScale: 0.91, sh: 0.188, bust: 0.194, waist: 0.112, hip: 0.238, thigh: 0.140, calf: 0.084, arm: 0.086, cupScale: 0.82, gluteScale: 0.88, belly: 0 },
  { id: 'athletic-f', gender: 'female', hScale: 1.00, sh: 0.218, bust: 0.210, waist: 0.132, hip: 0.252, thigh: 0.158, calf: 0.094, arm: 0.098, cupScale: 0.88, gluteScale: 0.94, belly: 0 },
  { id: 'hourglass',  gender: 'female', hScale: 0.98, sh: 0.208, bust: 0.226, waist: 0.118, hip: 0.284, thigh: 0.172, calf: 0.098, arm: 0.094, cupScale: 0.96, gluteScale: 1.06, belly: 0 },
  { id: 'voluptuous', gender: 'female', hScale: 1.04, sh: 0.224, bust: 0.242, waist: 0.148, hip: 0.308, thigh: 0.188, calf: 0.108, arm: 0.106, cupScale: 1.04, gluteScale: 1.14, belly: 0.02 },
]);

/**
 * 4 distinct male body presets (lean surfer -> athletic diver -> muscular lifeguard -> sturdy dad-bod captain).
 */
export const MALE_BODY_PROFILES = Object.freeze([
  { id: 'lean-surfer', gender: 'male', hScale: 1.05, sh: 0.242, bust: 0.202, waist: 0.154, hip: 0.182, thigh: 0.142, calf: 0.092, arm: 0.098, cupScale: 0, gluteScale: 0.78, belly: 0 },
  { id: 'athletic-m',  gender: 'male', hScale: 1.08, sh: 0.284, bust: 0.234, waist: 0.168, hip: 0.198, thigh: 0.162, calf: 0.102, arm: 0.116, cupScale: 0, gluteScale: 0.86, belly: 0 },
  { id: 'muscular',    gender: 'male', hScale: 1.12, sh: 0.324, bust: 0.268, waist: 0.182, hip: 0.212, thigh: 0.180, calf: 0.112, arm: 0.136, cupScale: 0, gluteScale: 0.94, belly: 0 },
  { id: 'dad-bod',     gender: 'male', hScale: 1.04, sh: 0.274, bust: 0.256, waist: 0.248, hip: 0.238, thigh: 0.172, calf: 0.108, arm: 0.122, cupScale: 0, gluteScale: 0.92, belly: 0.12 },
]);

const PROFILE_BY_ID = Object.freeze(
  Object.fromEntries([...FEMALE_BODY_PROFILES, ...MALE_BODY_PROFILES].map((p) => [p.id, p]))
);

/**
 * 6 distinct women's swim/resort top styles with genuinely varied necklines & cleavage!
 */
export const FEMALE_TOP_STYLES = Object.freeze([
  'triangle-halter', // Classic V-cleavage triangle bikini cups + halter straps & center tie
  'balconette',      // Push-up sweetheart balconette with generous upper cleavage & straps
  'bandeau',         // Chic strapless sweetheart bandeau showing clean bare collarbones
  'plunge-onepiece', // Glamorous deep-V plunge one-piece with sculpted center cleavage cutout
  'sporty-crop',     // Athletic high-scoop surf bikini crop-top with contrast underband
  'wrap-crisscross', // Criss-cross halter wrap top with chic teardrop keyhole cleavage window
]);

/**
 * 12 distinct selectable hairstyles (6 Female + 6 Male) rendered across Front, Side & Back (v302)!
 */
export const FEMALE_HAIR_STYLES = Object.freeze([
  'waves',
  'ponytail',
  'space-buns',
  'bob',
  'top-knot',
  'twin-braids',
]);

export const MALE_HAIR_STYLES = Object.freeze([
  'fade',
  'surfer',
  'curls',
  'man-bun',
  'buzz',
  'cap',
]);

/**
 * 5 varied bust-size scale tiers (petite -> slim -> medium -> full -> curvy).
 */
export const FEMALE_BUST_SIZES = Object.freeze([0.74, 0.85, 0.95, 1.05, 1.14]);

// `POPULAR_DANCE_MOVES` & `DANCE_CATALOG` (24 dances including 6 iconic multi-beat sequences)
// are imported & re-exported from `./danceChoreography.js` (v323).

// Zero-allocation scratch output for sequence-dance body kinematics & 2.5D yaw/depth projection (v324)
const _seqBodyOut = {
  bounceY: 0, hipShiftX: 0, chestShiftX: 0, squatDrop: 0, shTilt: 0,
  headTiltX: 0, headNodY: 0, lFootX: 0, rFootX: 0, lFootY: 0, rFootY: 0,
  useWideKnees: false,
};
const _yaw25D = {
  yawRad: 0, cosYaw: 1, sinYaw: 0, resolvedView: 'front', sideFlip: 1,
  bodyWidthScale: 1, faceYawSin: 0, isSpinning: false, hasActive25D: false,
};
const _footDepth25D = {
  lFootZ: 0, rFootZ: 0, lDropY: 0, rDropY: 0, rearIsRight: false,
};
const _faceOpts25D = {};

// Bounded per-character secondary-motion spring-damper state pool (zero GC churn, auto-pruned)
const _bouncePool = new Map();
const MAX_BOUNCE_STATES = 160;

// Reusable scratch coordinates for zero-allocation analytical 2-bone IK solver
let _ikX = 0;
let _ikY = 0;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Musical beat-snapped groove wave: quicker energetic accent into the beat + brief natural hang!
 */
function grooveWave(phase) {
  return (Math.sin(phase) + 0.18 * Math.sin(phase * 2 - 0.45)) * 0.91;
}

/**
 * Smoothstepped elastic beat bounce in [0, 1] (crisp downbeat + airy float at peak).
 */
function beatBounce(phase) {
  const u = Math.abs(Math.sin(phase));
  return u * u * (3 - 2 * u);
}

/**
 * Quantized mechanical robot step value with sharp snap + tiny damped overshoot!
 */
function robotPulse(timeSec, seed) {
  const beat = timeSec * 2.9 + seed * 0.7;
  const idx = Math.floor(beat);
  const f = beat - idx;
  const snap = f < 0.18 ? (f / 0.18) : (1 + Math.sin((f - 0.18) * 18) * 0.06 * Math.exp(-(f - 0.18) * 8));
  return { idx: idx & 3, snap: clamp(snap, 0, 1.08) };
}

/**
 * Zero-allocation analytical 2-bone IK solver for knees & elbows.
 * Writes joint position to module scratch `(_ikX, _ikY)`.
 * For a vertical downward limb (ux=0, uy=1): bendSign=+1 bends toward +x (forward in side view).
 */
function solveJoint2Bone(ax, ay, bx, by, len1, len2, bendSign) {
  const dx = bx - ax;
  const dy = by - ay;
  const distSq = dx * dx + dy * dy;
  const minD = Math.max(0.001, Math.abs(len1 - len2) + 0.001);
  const maxD = len1 + len2 - 0.001;
  const d = clamp(Math.sqrt(distSq), minD, maxD);
  const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const invD = 1 / (d || 1);
  const ux = dx * invD;
  const uy = dy * invD;
  const px = uy * bendSign;
  const py = -ux * bendSign;
  _ikX = ax + (ux * cosA + px * sinA) * len1;
  _ikY = ay + (uy * cosA + py * sinA) * len1;
}

/**
 * Resolve gender ('female' | 'male'), body profile, topStyle & bustScale for any topside character.
 * Provides an organic co-ed crowd (~40% men, ~60% women) with 8 body types, 6 female top styles,
 * and 5 varied bust sizes.
 */
export function resolveTopsidePersonProfile(spec = {}) {
  const seed = Math.abs(spec.seed || 0);
  const explicitProf = spec.bodyType ? PROFILE_BY_ID[spec.bodyType] : null;
  let gender;
  if (spec.gender === 'male' || spec.gender === 'female') {
    gender = spec.gender;
  } else if (explicitProf) {
    gender = explicitProf.gender;
  } else if (spec.danceMove === 'twerk') {
    gender = 'female';
  } else {
    gender = ((seed * 7 + 1) % 5) < 2 ? 'male' : 'female';
  }

  let prof;
  if (explicitProf && explicitProf.gender === gender) {
    prof = explicitProf;
  } else if (spec.bodyType === 'athletic') {
    prof = gender === 'male' ? MALE_BODY_PROFILES[1] : FEMALE_BODY_PROFILES[1];
  } else {
    const pool = gender === 'male' ? MALE_BODY_PROFILES : FEMALE_BODY_PROFILES;
    prof = pool[(seed + (seed >> 2)) % pool.length];
  }

  let topStyle = null;
  let bustScale = 0;
  if (gender === 'female') {
    if (spec.topStyle && FEMALE_TOP_STYLES.includes(spec.topStyle)) {
      topStyle = spec.topStyle;
    } else if (spec.customSwim?.style === 'onepiece') {
      topStyle = 'plunge-onepiece';
    } else {
      topStyle = FEMALE_TOP_STYLES[(seed * 5 + (seed >> 1)) % FEMALE_TOP_STYLES.length];
    }
    if (typeof spec.bustScale === 'number' && Number.isFinite(spec.bustScale)) {
      bustScale = clamp(spec.bustScale, 0.72, 1.48);
    } else {
      const tier = FEMALE_BUST_SIZES[(seed * 3 + 1) % FEMALE_BUST_SIZES.length];
      bustScale = clamp(prof.cupScale * 0.42 + tier * 0.58, 0.78, 1.40);
    }
  }
  return { gender, prof, topStyle, bustScale };
}

/**
 * Draw a tiny vector musical note (zero fillText cost) floating near dancers / boombox.
 */
function drawMusicNote(ctx, x, y, s, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, s * 0.16);
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.34, s * 0.24, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.26, y - s * 0.05);
  ctx.lineTo(x + s * 0.26, y - s * 1.15);
  ctx.lineTo(x + s * 0.85, y - s * 0.92);
  ctx.stroke();
  ctx.restore();
}

// Zero-allocation scratch containers for coupled L/R independent bust, male pec, glute & hair offsets (v307/v308)
const _bustIndep = { bLx: 0, bLy: 0, bRx: 0, bRy: 0 };
const _pecIndep = { bLx: 0, bLy: 0, bRx: 0, bRy: 0 };
const _gluteIndep = { gLx: 0, gLy: 0, gRx: 0, gRy: 0 };
const _hairPhys = { x: 0, y: 0 };

/**
 * Integrate one 2D underdamped spring-mass oscillator driven by anchor acceleration:
 *   x'' = -k * x - c * x' - gain * driveAccel
 * Uses semi-implicit Euler (with 2x sub-stepping for large dt) for rock-solid stability.
 */
export function stepBounceSpring(state, driveAx, driveAy, dt, omega, zeta, gainX, gainY, maxX, maxY) {
  const k = omega * omega;
  const c = 2 * zeta * omega;
  const steps = dt > 0.018 ? 2 : 1;
  const h = dt / steps;
  let x = state.x;
  let y = state.y;
  let vx = state.vx;
  let vy = state.vy;
  for (let i = 0; i < steps; i++) {
    const ax = -k * x - c * vx - gainX * driveAx;
    const ay = -k * y - c * vy - gainY * driveAy;
    vx += ax * h;
    vy += ay * h;
    x += vx * h;
    y += vy * h;
  }
  if (x > maxX) { x = maxX; if (vx > 0) vx *= -0.35; }
  else if (x < -maxX) { x = -maxX; if (vx < 0) vx *= -0.35; }
  if (y > maxY) { y = maxY; if (vy > 0) vy *= -0.35; }
  else if (y < -maxY) { y = -maxY; if (vy < 0) vy *= -0.35; }
  state.x = x;
  state.y = y;
  state.vx = vx;
  state.vy = vy;
  return state;
}

/**
 * Integrate a coupled left/right pair of 2D underdamped spring-mass oscillators (v307):
 * Both sides share the main body acceleration and soft inter-side fascia coupling (`coupleK`)
 * so they move ~80% in unison, while slight natural frequency detuning (`±detune`) and
 * asymmetric drive torque give them organic ~20% independent bounce, lag, and squash/stretch!
 * Zero allocations per call.
 */
function stepCoupledBouncePair(
  stL,
  stR,
  driveAxL,
  driveAyL,
  driveAxR,
  driveAyR,
  dt,
  omega,
  zeta,
  gainX,
  gainY,
  maxX,
  maxY,
  detune = 0.042,
  coupleK = 0.34
) {
  const omegaL = omega * (1 - detune);
  const omegaR = omega * (1 + detune);
  const kL = omegaL * omegaL;
  const cL = 2 * zeta * omegaL;
  const kR = omegaR * omegaR;
  const cR = 2 * zeta * omegaR;
  const kC = coupleK * omega * omega;
  const cC = 0.32 * coupleK * omega;
  const steps = dt > 0.018 ? 2 : 1;
  const h = dt / steps;

  let lx = stL.x;
  let ly = stL.y;
  let lvx = stL.vx;
  let lvy = stL.vy;
  let rx = stR.x;
  let ry = stR.y;
  let rvx = stR.vx;
  let rvy = stR.vy;

  for (let i = 0; i < steps; i++) {
    const cpx = kC * (rx - lx) + cC * (rvx - lvx);
    const cpy = kC * (ry - ly) + cC * (rvy - lvy);

    const lax = -kL * lx - cL * lvx - gainX * driveAxL + cpx;
    const lay = -kL * ly - cL * lvy - gainY * driveAyL + cpy;
    const rax = -kR * rx - cR * rvx - gainX * driveAxR - cpx;
    const ray = -kR * ry - cR * rvy - gainY * driveAyR - cpy;

    lvx += lax * h;
    lvy += lay * h;
    lx += lvx * h;
    ly += lvy * h;

    rvx += rax * h;
    rvy += ray * h;
    rx += rvx * h;
    ry += rvy * h;
  }

  if (lx > maxX) { lx = maxX; if (lvx > 0) lvx *= -0.35; }
  else if (lx < -maxX) { lx = -maxX; if (lvx < 0) lvx *= -0.35; }
  if (ly > maxY) { ly = maxY; if (lvy > 0) lvy *= -0.35; }
  else if (ly < -maxY) { ly = -maxY; if (lvy < 0) lvy *= -0.35; }

  if (rx > maxX) { rx = maxX; if (rvx > 0) rvx *= -0.35; }
  else if (rx < -maxX) { rx = -maxX; if (rvx < 0) rvx *= -0.35; }
  if (ry > maxY) { ry = maxY; if (rvy > 0) rvy *= -0.35; }
  else if (ry < -maxY) { ry = -maxY; if (rvy < 0) rvy *= -0.35; }

  stL.x = lx; stL.y = ly; stL.vx = lvx; stL.vy = lvy;
  stR.x = rx; stR.y = ry; stR.vx = rvx; stR.vy = rvy;
}

/**
 * Compute & integrate real-time coupled left/right damped spring physics for a character's
 * bust / pectorals (driven by chest/shoulder acceleration + shoulder tilt torque) and glutes
 * (driven by hip/pelvis acceleration + stride/sway differential), so left and right sides move
 * mostly in unison (~80%) while retaining subtle, organic independent lag & squash/stretch (~20%).
 * All coordinates are in world meters (scale-invariant) with zero per-frame allocations.
 */
export function computeCharacterBounceState(
  charKey,
  chestX,
  chestY,
  hipX,
  hipY,
  timeSec,
  seed = 0,
  extraPulse = 0,
  shTiltNorm = 0,
  strideNorm = 0
) {
  let st = _bouncePool.get(charKey);
  if (!st) {
    if (_bouncePool.size >= MAX_BOUNCE_STATES) {
      const oldest = _bouncePool.keys().next().value;
      if (oldest !== undefined) _bouncePool.delete(oldest);
    }
    st = {
      t: timeSec,
      pCx: chestX, pCy: chestY, pCvx: 0, pCvy: 0,
      pHx: hipX, pHy: hipY, pHvx: 0, pHvy: 0,
      pSh: shTiltNorm, pShV: 0,
      pSt: strideNorm, pStV: 0,
      bust: { x: 0, y: 0, vx: 0, vy: 0 },
      bustL: { x: 0, y: 0, vx: 0, vy: 0 },
      bustR: { x: 0, y: 0, vx: 0, vy: 0 },
      glute: { x: 0, y: 0, vx: 0, vy: 0 },
      gluteL: { x: 0, y: 0, vx: 0, vy: 0 },
      gluteR: { x: 0, y: 0, vx: 0, vy: 0 },
      hair: { x: 0, y: 0, vx: 0, vy: 0 },
      bTilt: 0, bTiltV: 0,
      gTilt: 0, gTiltV: 0,
    };
    _bouncePool.set(charKey, st);
    return st;
  }

  const rawDt = timeSec - st.t;
  if (rawDt <= 0.0001 || rawDt > 0.25) {
    st.t = timeSec;
    st.pCx = chestX; st.pCy = chestY; st.pCvx = 0; st.pCvy = 0;
    st.pHx = hipX; st.pHy = hipY; st.pHvx = 0; st.pHvy = 0;
    st.pSh = shTiltNorm; st.pShV = 0;
    st.pSt = strideNorm; st.pStV = 0;
    if (rawDt <= 0 || timeSec === 0) {
      st.bust.x = st.bust.y = st.bust.vx = st.bust.vy = 0;
      st.bustL.x = st.bustL.y = st.bustL.vx = st.bustL.vy = 0;
      st.bustR.x = st.bustR.y = st.bustR.vx = st.bustR.vy = 0;
      st.glute.x = st.glute.y = st.glute.vx = st.glute.vy = 0;
      st.gluteL.x = st.gluteL.y = st.gluteL.vx = st.gluteL.vy = 0;
      st.gluteR.x = st.gluteR.y = st.gluteR.vx = st.gluteR.vy = 0;
      st.hair.x = st.hair.y = st.hair.vx = st.hair.vy = 0;
      st.bTilt = st.bTiltV = st.gTilt = st.gTiltV = 0;
    }
    return st;
  }

  const dt = Math.min(0.045, rawDt);
  const cvx = (chestX - st.pCx) / dt;
  const cvy = (chestY - st.pCy) / dt;
  const cax = clamp((cvx - st.pCvx) / dt, -26, 26);
  const cay = clamp((cvy - st.pCvy) / dt, -30, 30);

  const hvx = (hipX - st.pHx) / dt;
  const hvy = (hipY - st.pHy) / dt;
  const hax = clamp((hvx - st.pHvx) / dt, -32, 32);
  const hay = clamp((hvy - st.pHvy) / dt, -36, 36);

  const shV = (shTiltNorm - st.pSh) / dt;
  const shA = clamp((shV - st.pShV) / dt, -22, 22);
  const stV = (strideNorm - st.pSt) / dt;
  const stA = clamp((stV - st.pStV) / dt, -26, 26);

  st.t = timeSec;
  st.pCx = chestX; st.pCy = chestY; st.pCvx = cvx; st.pCvy = cvy;
  st.pHx = hipX; st.pHy = hipY; st.pHvx = hvx; st.pHvy = hvy;
  st.pSh = shTiltNorm; st.pShV = shV;
  st.pSt = strideNorm; st.pStV = stV;

  const omegaBust = 16.2 - (seed % 3) * 1.05;
  const omegaGlute = 12.6 - (seed % 3) * 0.85;

  // Subtle asymmetric L/R torque from shoulder tilt, lateral chest sway & gentle phase-offset pulse
  const bustPulseL = extraPulse * 3.5 + extraPulse * 0.62 * Math.cos(timeSec * 4.4 + seed * 1.37);
  const bustPulseR = extraPulse * 3.5 - extraPulse * 0.62 * Math.cos(timeSec * 4.4 + seed * 1.37);
  const bustDiffAy = clamp(-shA * 0.62 + cax * 0.24, -8.5, 8.5);
  const bustDiffAx = clamp(cax * 0.11 + shA * 0.15, -5.0, 5.0);

  stepCoupledBouncePair(
    st.bustL, st.bustR,
    cax + bustDiffAx, cay + bustPulseL + bustDiffAy,
    cax - bustDiffAx, cay + bustPulseR - bustDiffAy,
    dt, omegaBust, 0.22, 0.56, 0.70, 0.086, 0.096, 0.044, 0.35
  );

  // Subtle asymmetric L/R torque from foot-stride lift, lateral hip sway & alternating cheek ripple
  const glutePulseL = extraPulse * 6.2 + extraPulse * 0.82 * Math.cos(timeSec * 4.8 + seed * 1.91);
  const glutePulseR = extraPulse * 6.2 - extraPulse * 0.82 * Math.cos(timeSec * 4.8 + seed * 1.91);
  const gluteDiffAy = clamp(stA * 0.58 + hax * 0.28, -10.5, 10.5);
  const gluteDiffAx = clamp(hax * 0.12 + stA * 0.16, -6.0, 6.0);

  stepCoupledBouncePair(
    st.gluteL, st.gluteR,
    hax + gluteDiffAx, hay + glutePulseL + gluteDiffAy,
    hax - gluteDiffAx, hay + glutePulseR - gluteDiffAy,
    dt, omegaGlute, 0.20, 0.72, 0.80, 0.108, 0.112, 0.048, 0.32
  );

  // Floaty underdamped secondary spring-damper for flowing hair & swimsuit tie ribbons (v308)!
  const omegaHair = 10.4 - (seed % 3) * 0.55;
  stepBounceSpring(
    st.hair,
    clamp(cax + shA * 0.45, -28, 28),
    clamp(cay + extraPulse * 4.2, -32, 32),
    dt,
    omegaHair,
    0.19,
    0.88,
    0.84,
    0.14,
    0.12
  );

  // Keep center-of-mass bust/glute & tilt fields continuously synchronized for Side view & legacy callers
  st.bust.x = (st.bustL.x + st.bustR.x) * 0.5;
  st.bust.y = (st.bustL.y + st.bustR.y) * 0.5;
  st.bust.vx = (st.bustL.vx + st.bustR.vx) * 0.5;
  st.bust.vy = (st.bustL.vy + st.bustR.vy) * 0.5;

  st.glute.x = (st.gluteL.x + st.gluteR.x) * 0.5;
  st.glute.y = (st.gluteL.y + st.gluteR.y) * 0.5;
  st.glute.vx = (st.gluteL.vx + st.gluteR.vx) * 0.5;
  st.glute.vy = (st.gluteL.vy + st.gluteR.vy) * 0.5;

  const bTiltA = -omegaBust * omegaBust * 0.85 * st.bTilt - 2 * 0.25 * omegaBust * st.bTiltV - cax * 0.15;
  st.bTiltV += bTiltA * dt;
  st.bTilt = clamp(st.bTilt + st.bTiltV * dt, -0.052, 0.052);

  const gTiltA = -omegaGlute * omegaGlute * 0.8 * st.gTilt - 2 * 0.23 * omegaGlute * st.gTiltV - hax * 0.20;
  st.gTiltV += gTiltA * dt;
  st.gTilt = clamp(st.gTilt + st.gTiltV * dt, -0.064, 0.064);

  return st;
}

/**
 * Trace a sculpted, anatomically accurate female torso path (v290):
 * Graceful sloping shoulders -> defined ribcage -> high cinched waist -> sweeping iliac hip curve
 * blending seamlessly into upper thighs (zero boxy shoulders or bulbous hip step!).
 */
function traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX = 0, hipX = 0, bbx = 0, bby = 0, gbx = 0, gby = 0, shTilt = 0) {
  const bStretch = clamp((bby / Math.max(1, s)) * 1.8, -0.12, 0.14);
  const gStretch = clamp((gby / Math.max(1, s)) * 2.0, -0.16, 0.18);
  const shW = prof.sh * s;
  const buW = prof.bust * (1 - bStretch * 0.18) * s;
  const waW = prof.waist * 0.94 * s;
  const hiW = prof.hip * (1 - gStretch * 0.24) * s;
  const buY = shoulderY + (waistY - shoulderY) * 0.42 + clamp(bby * 0.35, -0.024 * s, 0.026 * s);
  const lowHipY = hipY + 0.11 * s + gby * 0.55;
  const midWaistX = (chestX + hipX) * 0.5;
  // Lock upper ribcage center to spine interpolation + tiny subtle elastic follow (zero chest/bust drift!)
  const ribCx = chestX + (hipX - chestX) * 0.18;
  const bustCx = ribCx + clamp(bbx * 0.22, -0.020 * s, 0.020 * s);
  const hipCx = hipX + gbx * 0.58;

  ctx.beginPath();
  // Graceful sloping trapezius shoulder line into rounded deltoid caps
  ctx.moveTo(chestX - shW, shoulderY + 0.03 * s - shTilt);
  ctx.bezierCurveTo(
    chestX - shW * 0.52, shoulderY - 0.03 * s - shTilt * 0.5,
    chestX - 0.06 * s, shoulderY - 0.055 * s,
    chestX, shoulderY - 0.055 * s
  );
  ctx.bezierCurveTo(
    chestX + 0.06 * s, shoulderY - 0.055 * s,
    chestX + shW * 0.52, shoulderY - 0.03 * s + shTilt * 0.5,
    chestX + shW, shoulderY + 0.03 * s + shTilt
  );
  // Ribcage -> cinched waist -> sweeping iliac hip flare -> seamless upper thigh blend
  ctx.bezierCurveTo(
    bustCx + buW * 1.06, buY - 0.02 * s,
    midWaistX + waW * 1.04, waistY - 0.06 * s,
    midWaistX + waW, waistY
  );
  ctx.bezierCurveTo(
    hipCx + hiW * 0.96, waistY + (hipY - waistY) * 0.44 + gby * 0.28,
    hipCx + hiW * 0.94, hipY + 0.01 * s + gby * 0.5,
    hipCx + hiW * 0.56, lowHipY
  );
  ctx.quadraticCurveTo(hipCx, lowHipY + 0.048 * s, hipCx - hiW * 0.56, lowHipY);
  ctx.bezierCurveTo(
    hipCx - hiW * 0.94, hipY + 0.01 * s + gby * 0.5,
    hipCx - hiW * 0.96, waistY + (hipY - waistY) * 0.44 + gby * 0.28,
    midWaistX - waW, waistY
  );
  ctx.bezierCurveTo(
    midWaistX - waW * 1.04, waistY - 0.06 * s,
    bustCx - buW * 1.06, buY - 0.02 * s,
    chestX - shW, shoulderY + 0.03 * s - shTilt
  );
  ctx.closePath();
}

/**
 * Draw delicate warm anatomical landmarks on bare female torso (collarbones & subtle navel).
 */
function drawFemaleTorsoLandmarks(ctx, chestX, hipX, shoulderY, waistY, hipY, prof, s, shadeCol, showMidriff = true) {
  if (s < 22) return;
  const midX = (chestX + hipX) * 0.5;
  ctx.strokeStyle = shadeCol;
  ctx.lineWidth = Math.max(0.75, 0.016 * s);
  // Subtle collarbones framing the base of the neck
  ctx.beginPath();
  ctx.moveTo(chestX - prof.sh * 0.58 * s, shoulderY + 0.025 * s);
  ctx.quadraticCurveTo(chestX - prof.sh * 0.24 * s, shoulderY + 0.048 * s, chestX - 0.028 * s, shoulderY + 0.035 * s);
  ctx.moveTo(chestX + prof.sh * 0.58 * s, shoulderY + 0.025 * s);
  ctx.quadraticCurveTo(chestX + prof.sh * 0.24 * s, shoulderY + 0.048 * s, chestX + 0.028 * s, shoulderY + 0.035 * s);
  ctx.stroke();

  if (showMidriff) {
    // Delicate vertical navel indent & subtle waist shadow line
    ctx.fillStyle = shadeCol;
    ctx.beginPath();
    ctx.ellipse(midX + (hipX - midX) * 0.32, waistY + (hipY - waistY) * 0.34, 0.011 * s, 0.019 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Trace a masculine front/back torso (broad shoulders, athletic V-taper OR warm relaxed dad-bod!).
 */
function traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX = 0, hipX = 0, shTilt = 0, gbx = 0, gby = 0) {
  const gStretch = clamp((gby / Math.max(1, s)) * 1.8, -0.14, 0.16);
  const shW = prof.sh * s;
  const chW = prof.bust * s;
  const waW = prof.waist * s;
  const hiW = prof.hip * (1 - gStretch * 0.20) * s;
  const chY = shoulderY + (waistY - shoulderY) * 0.38;
  const lowHipY = hipY + 0.13 * s + gby * 0.45;
  const midX = (chestX + hipX) * 0.5;
  const hipCx = hipX + gbx * 0.48;
  const isDadBod = prof.belly > 0.05;

  ctx.beginPath();
  // Broad squared-rounded shoulders
  ctx.moveTo(chestX - shW, shoulderY + 0.02 * s - shTilt);
  ctx.quadraticCurveTo(chestX - shW * 0.45, shoulderY - 0.055 * s - shTilt * 0.5, chestX, shoulderY - 0.055 * s);
  ctx.quadraticCurveTo(chestX + shW * 0.45, shoulderY - 0.055 * s + shTilt * 0.5, chestX + shW, shoulderY + 0.02 * s + shTilt);
  // Right lats -> waist (tapered V or relaxed dad-bod curve) -> trim hip with live glute bounce
  ctx.bezierCurveTo(
    chestX + chW * 1.08, chY,
    midX + waW * (isDadBod ? 1.08 : 1.01), waistY - 0.04 * s,
    midX + waW, waistY
  );
  ctx.bezierCurveTo(
    hipCx + hiW * (isDadBod ? 1.06 : 1.0), waistY + (hipY - waistY) * 0.5 + gby * 0.22,
    hipCx + hiW * 0.96, hipY + 0.03 * s + gby * 0.42,
    hipCx + hiW * 0.72, lowHipY
  );
  ctx.quadraticCurveTo(hipCx, lowHipY + 0.045 * s, hipCx - hiW * 0.72, lowHipY);
  ctx.bezierCurveTo(
    hipCx - hiW * 0.96, hipY + 0.03 * s + gby * 0.42,
    hipCx - hiW * (isDadBod ? 1.06 : 1.0), waistY + (hipY - waistY) * 0.5 + gby * 0.22,
    midX - waW, waistY
  );
  ctx.bezierCurveTo(
    midX - waW * (isDadBod ? 1.08 : 1.01), waistY - 0.04 * s,
    chestX - chW * 1.08, chY,
    chestX - shW, shoulderY + 0.02 * s - shTilt
  );
  ctx.closePath();
}

/**
 * Unified vertical bust bounce & elastic stretch transfer shared identically across Front, Side, and Back views (v311)
 * so the up-and-down bounce amplitude, timing, and elasticity feel 100% consistent from every angle!
 */
function evalUnifiedBustBounceDy(rawY, s) {
  return clamp(rawY * 0.48, -0.032 * s, 0.034 * s);
}

function evalUnifiedBustStretch(dy, s) {
  return clamp((dy / Math.max(1, s)) * 2.6, -0.13, 0.16);
}

/**
 * Draw clean, ring-free, editorial-quality female bust & top styling across 6 distinct swim/resort
 * top styles (triangle-halter, balconette, bandeau, plunge-onepiece, sporty-crop, wrap-crisscross).
 * Every swimsuit cup clips/locks directly onto the exact breast silhouette and stretches elastically
 * with the moving ribcage (`chestX -> hipX`, `shTilt`) so fabric holds breasts in with ZERO independent drift!
 */
// Zero-allocation scratch result for exact neck silhouette edge evaluation matching `drawTopsideNeck` (v313)
const _neckEdge = { leftX: 0, rightX: 0, centerX: 0, y: 0 };

/**
 * Evaluate exact (leftX, rightX, centerX, y) along `drawTopsideNeck`'s quadratic Bezier silhouette
 * for t in [0..1] (0 = upper neck under jaw, 1 = lower trapezius base). Guarantees every halter,
 * wrap, and nape string attaches 100% flush to the exact OUTSIDE edge of the neck on every dance tilt!
 */
function evalNeckEdgesAtT(t, neckX, chestX, headY, shoulderY, s, isMale = false) {
  const tc = clamp(t, 0, 1);
  const mt = 1 - tc;
  const hRy = isMale ? 0.158 * s : 0.150 * s;
  const neckTopW = isMale ? 0.102 * s : 0.076 * s;
  const neckBaseW = isMale ? 0.152 * s : 0.118 * s;
  const ny0 = headY + hRy * 0.55;
  const ny1 = Math.max(ny0 + 0.06 * s, shoulderY + 0.058 * s);
  const midX = (neckX + chestX) * 0.5;
  const midY = (ny0 + ny1) * 0.54;
  const l0 = neckX - neckTopW * 0.5;
  const l1 = midX - neckTopW * 0.56;
  const l2 = chestX - neckBaseW * 0.68;
  const r0 = neckX + neckTopW * 0.5;
  const r1 = midX + neckTopW * 0.56;
  const r2 = chestX + neckBaseW * 0.68;
  _neckEdge.leftX = mt * mt * l0 + 2 * mt * tc * l1 + tc * tc * l2;
  _neckEdge.rightX = mt * mt * r0 + 2 * mt * tc * r1 + tc * tc * r2;
  _neckEdge.centerX = (_neckEdge.leftX + _neckEdge.rightX) * 0.5;
  _neckEdge.y = mt * mt * ny0 + 2 * mt * tc * midY + tc * tc * ny1;
  return _neckEdge;
}

/**
 * Zero-allocation clipped swimwear print / pattern overlay (v312).
 * Call ONLY while the Canvas2D clip region is already constrained to the swimsuit fabric silhouette!
 */
function drawSwimPatternOverlay(ctx, x, y, w, h, pattern, primary, accent, s) {
  if (!pattern || pattern === 'solid' || s < 14 || w <= 1 || h <= 1) return;
  ctx.save();
  if (pattern === 'stripes') {
    const step = Math.max(3.4, 0.056 * s);
    ctx.strokeStyle = accent || '#ffffff';
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = Math.max(1.1, 0.022 * s);
    ctx.beginPath();
    for (let sx = x - h; sx <= x + w + h; sx += step) {
      ctx.moveTo(sx, y - 2);
      ctx.lineTo(sx + h * 0.65, y + h + 2);
    }
    ctx.stroke();
  } else if (pattern === 'tropical') {
    const stepX = Math.max(6.5, 0.12 * s);
    const stepY = Math.max(6.0, 0.105 * s);
    const pr = Math.max(1.4, 0.026 * s);
    let row = 0;
    for (let py = y + stepY * 0.35; py <= y + h; py += stepY) {
      const offX = (row & 1) ? stepX * 0.5 : 0;
      for (let px = x + offX + stepX * 0.25; px <= x + w; px += stepX) {
        ctx.fillStyle = ((row + Math.round(px)) & 1) === 0 ? (accent || '#fef08a') : '#4ade80';
        ctx.globalAlpha = 0.56;
        ctx.beginPath();
        ctx.ellipse(px - pr * 0.6, py, pr * 1.1, pr * 0.45, -0.5, 0, Math.PI * 2);
        ctx.ellipse(px + pr * 0.6, py, pr * 1.1, pr * 0.45, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(px, py, pr * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      row += 1;
    }
  } else if (pattern === 'sunset') {
    if (typeof ctx.createLinearGradient === 'function') {
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, accent || '#fde047');
      g.addColorStop(0.55, primary || '#f97316');
      g.addColorStop(1, '#be185d');
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    } else {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = accent || '#fde047';
      ctx.fillRect(x, y, w, h * 0.45);
    }
  } else if (pattern === 'animal') {
    const stepX = Math.max(5.8, 0.105 * s);
    const stepY = Math.max(5.4, 0.095 * s);
    const sr = Math.max(1.2, 0.022 * s);
    let row = 0;
    for (let py = y + stepY * 0.35; py <= y + h; py += stepY) {
      const offX = (row & 1) ? stepX * 0.48 : 0;
      for (let px = x + offX + stepX * 0.25; px <= x + w; px += stepX) {
        ctx.fillStyle = 'rgba(28, 16, 8, 0.44)';
        ctx.beginPath();
        ctx.ellipse(px, py, sr * 1.15, sr * 0.88, (row & 1) ? 0.35 : -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent || '#fde68a';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(px, py, sr * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      row += 1;
    }
  } else if (pattern === 'metallic') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, y);
    ctx.lineTo(x + w * 0.38, y);
    ctx.lineTo(x + w * 0.18, y + h);
    ctx.lineTo(x - w * 0.08, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent || '#ffffff';
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.62, y);
    ctx.lineTo(x + w * 0.78, y);
    ctx.lineTo(x + w * 0.58, y + h);
    ctx.lineTo(x + w * 0.42, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.78;
    const gR = Math.max(1.0, 0.017 * s);
    ctx.beginPath();
    ctx.arc(x + w * 0.28, y + h * 0.32, gR, 0, Math.PI * 2);
    ctx.arc(x + w * 0.68, y + h * 0.54, gR * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBouncingBust(
  ctx,
  chestX,
  hipX,
  shoulderY,
  waistY,
  prof,
  s,
  bbx,
  bby,
  bTilt,
  fillCol,
  rimCol = null,
  skinCol = '#e0a878',
  topStyle = 'triangle-halter',
  bustScale = 1.0,
  isWetsuit = false,
  shTilt = 0,
  neckX = chestX,
  headY = shoulderY - 0.25 * s,
  indep = null,
  swimPattern = 'solid'
) {
  const cs = bustScale || prof.cupScale || 1.0;
  // Tightly contained coupled L/R elastic swimsuit bounce anchored onto exact spine/ribcage centerline (v307)!
  const baseTilt = clamp(bTilt * 0.55, -0.020 * s, 0.020 * s);
  const rawLy = indep ? indep.bLy : (bby + baseTilt);
  const rawRy = indep ? indep.bRy : (bby - baseTilt);
  const rawLx = indep ? indep.bLx : bbx;
  const rawRx = indep ? indep.bRx : bbx;

  const dyL = evalUnifiedBustBounceDy(rawLy, s);
  const dyR = evalUnifiedBustBounceDy(rawRy, s);
  const dxL = clamp(rawLx * 0.27, -0.021 * s, 0.021 * s);
  const dxR = clamp(rawRx * 0.27, -0.021 * s, 0.021 * s);

  const stretchL = evalUnifiedBustStretch(dyL, s);
  const stretchR = evalUnifiedBustStretch(dyR, s);
  const baseRx = prof.bust * 0.49 * Math.pow(cs, 0.70) * s;
  const baseRy = 0.098 * Math.pow(cs, 0.76) * s;
  const rxL = baseRx * (1 - stretchL * 0.18);
  const ryL = baseRy * (1 + stretchL);
  const rxR = baseRx * (1 - stretchR * 0.18);
  const ryR = baseRy * (1 + stretchR);
  const rx = (rxL + rxR) * 0.5;
  const ry = (ryL + ryR) * 0.5;

  const ribCx = chestX + (hipX - chestX) * 0.18;
  // Closer anatomical cup spacing so inner breast curves create natural cleavage!
  const sep = prof.bust * (0.37 + (cs - 1) * 0.048) * s;
  const lx = ribCx - sep + dxL;
  const ly = Math.min(waistY - ryL * 1.02, shoulderY + 0.172 * s + dyL - shTilt * 0.42);
  const rxPos = ribCx + sep + dxR;
  const ryPos = Math.min(waistY - ryR * 1.02, shoulderY + 0.172 * s + dyR + shTilt * 0.42);
  const cx = (lx + rxPos) * 0.5;
  const cy = (ly + ryPos) * 0.5;
  // Subtle organic per-breast tilt angle reacting to L/R differential without ever detaching fabric!
  const diffRot = clamp((dyL - dyR) / (Math.max(1, s) * 0.9), -0.048, 0.048);
  const rotL = -0.06 + diffRot;
  const rotR = 0.06 + diffRot;

  const traceTwinBreasts = (rX = rx, rY = ry) => {
    const scX = rx > 0 ? rX / rx : 1;
    const scY = ry > 0 ? rY / ry : 1;
    ctx.beginPath();
    ctx.ellipse(lx, ly, rxL * scX, ryL * scY, rotL, 0, Math.PI * 2);
    ctx.ellipse(rxPos, ryPos, rxR * scX, ryR * scY, rotR, 0, Math.PI * 2);
  };

  // Helper: razor-thin, delicate anatomical cleavage & upper-edge contour + soft upper-bust sheen (v304)!
  const drawCleavageContour = (yTop, yBot, showTopSheen = true) => {
    if (s < 15) return;
    ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
    ctx.lineWidth = Math.max(0.55, 0.0095 * s);
    ctx.beginPath();
    ctx.moveTo(cx - rxL * 0.24, yTop + (ly - cy) * 0.45);
    ctx.quadraticCurveTo(cx - 0.008 * s, (yTop + yBot) * 0.52, cx, yBot);
    ctx.moveTo(cx + rxR * 0.24, yTop + (ryPos - cy) * 0.45);
    ctx.quadraticCurveTo(cx + 0.008 * s, (yTop + yBot) * 0.52, cx, yBot);
    ctx.stroke();
    // Whisper-thin delicate lateral breast-edge body contour framing the outer upper domes
    if (s >= 20) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.16)';
      ctx.lineWidth = Math.max(0.5, 0.0085 * s);
      ctx.beginPath();
      ctx.ellipse(lx, ly, rxL * 0.99, ryL * 0.99, rotL, Math.PI * 0.72, Math.PI * 1.38);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rxPos, ryPos, rxR * 0.99, ryR * 0.99, rotR, -Math.PI * 0.38, Math.PI * 0.28);
      ctx.stroke();
    }
    if (showTopSheen && s >= 22) {
      ctx.fillStyle = 'rgba(255, 246, 236, 0.20)';
      ctx.beginPath();
      ctx.ellipse(lx - rxL * 0.1, ly - ryL * 0.42, rxL * 0.42, ryL * 0.22, -0.15, 0, Math.PI * 2);
      ctx.ellipse(rxPos + rxR * 0.1, ryPos - ryR * 0.42, rxR * 0.42, ryR * 0.22, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Helper: razor-thin, delicate lower underbust contour arc hugging strictly beneath each breast (v304)!
  const drawUnderbustArc = (col, alpha = 0.18, arcRx = rx) => {
    if (s < 15) return;
    const scX = rx > 0 ? arcRx / rx : 1;
    ctx.save();
    ctx.globalAlpha = alpha * 0.80;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(0.55, 0.010 * s);
    ctx.beginPath();
    ctx.ellipse(lx, ly, rxL * scX * 0.96, ryL * 0.96, rotL, 0.24, Math.PI * 0.80);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rxPos, ryPos, rxR * scX * 0.96, ryR * 0.96, rotR, Math.PI * 0.20, Math.PI * 0.76);
    ctx.stroke();
    ctx.restore();
  };

  // 1. Wetsuit / full dive suit: tight-fitting neoprene bust definition + diagonal trim
  if (isWetsuit) {
    ctx.fillStyle = fillCol;
    traceTwinBreasts(rx * 0.96, ry * 0.94);
    ctx.fill();
    drawUnderbustArc('#020617', 0.34, rx * 0.96);
    if (s >= 20) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.beginPath();
      ctx.ellipse(lx - rx * 0.08, ly - ry * 0.34, rx * 0.44, ry * 0.2, -0.12, 0, Math.PI * 2);
      ctx.ellipse(rxPos + rx * 0.08, ryPos - ry * 0.34, rx * 0.44, ry * 0.2, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (rimCol && s >= 16) {
      ctx.strokeStyle = rimCol;
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = Math.max(1, 0.026 * s);
      ctx.beginPath();
      ctx.moveTo(lx - rx * 0.75, ly - ry * 0.65);
      ctx.quadraticCurveTo(cx, cy - ry * 0.25, rxPos + rx * 0.75, ryPos - ry * 0.65);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    return;
  }

  // Soft warm underbust ribcage shadow tucked cleanly beneath 2-piece tops
  if (topStyle !== 'plunge-onepiece' && s >= 14) {
    ctx.fillStyle = 'rgba(82, 38, 18, 0.14)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + ry * 0.22, rx * 0.84, ry * 0.62, rotL, 0, Math.PI * 2);
    ctx.ellipse(rxPos, ryPos + ry * 0.22, rx * 0.84, ry * 0.62, rotR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helper: sleek satin contour highlight along upper-outer cup (replaces dot-like apex circles for a crisp editorial finish!)
  const drawFabricApex = (ax, ay) => {
    if (s < 20) return;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(ax, ay - 0.014 * s, rx * 0.28, ry * 0.11, ax < cx ? -0.22 : 0.22, 0, Math.PI * 2);
    ctx.fill();
  };
  // Exact outside edges of the bare neck at lower-mid halter height (matching `drawTopsideNeck` 1:1!)
  const neckEdge = evalNeckEdgesAtT(0.54, neckX, chestX, headY, shoulderY, s, false);
  const neckOutL = neckEdge.leftX - 0.002 * s;
  const neckOutR = neckEdge.rightX + 0.002 * s;
  const napeY = neckEdge.y;
  const napeX = neckEdge.centerX;

  if (topStyle === 'plunge-onepiece') {
    // Tight-fitting sculpted one-piece bust volume clamped cleanly inside the ribcage contour!
    const opRx = Math.min(rx * 0.98, prof.bust * 0.58 * s);
    ctx.fillStyle = fillCol;
    traceTwinBreasts(opRx, ry * 0.98);
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      traceTwinBreasts(opRx, ry * 0.98);
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, lx - opRx, cy - ry, (rxPos - lx) + opRx * 2, ry * 2.1, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawUnderbustArc('#0f172a', 0.22, opRx);
    if (s >= 20) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.ellipse(lx - opRx * 0.2, ly - ry * 0.34, opRx * 0.36, ry * 0.18, -0.18, 0, Math.PI * 2);
      ctx.ellipse(rxPos + opRx * 0.2, ryPos - ry * 0.34, opRx * 0.36, ry * 0.18, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bold sculpted deep-V skin plunge starting cleanly at the collarbone/neck base (zero stray purple strip under throat!)
    const vTopY = shoulderY + 0.002 * s;
    const vHalf = Math.max(0.062 * s, sep * 0.86);
    const vTipY = Math.min(waistY - 0.048 * s, cy + ry * 0.98);
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.moveTo(chestX - vHalf, vTopY - shTilt * 0.45);
    ctx.quadraticCurveTo(cx - vHalf * 0.42, cy + ry * 0.20, cx, vTipY);
    ctx.quadraticCurveTo(cx + vHalf * 0.42, cy + ry * 0.20, chestX + vHalf, vTopY + shTilt * 0.45);
    ctx.closePath();
    ctx.fill();
    drawCleavageContour(cy - ry * 0.38, cy + ry * 0.44, true);
    drawFabricApex(lx - opRx * 0.18, ly + ry * 0.08);
    drawFabricApex(rxPos + opRx * 0.18, ryPos + ry * 0.08);
    if (rimCol && s >= 14) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.95, 0.022 * s);
      ctx.beginPath();
      ctx.moveTo(chestX - vHalf, vTopY - shTilt * 0.45);
      ctx.quadraticCurveTo(cx - vHalf * 0.42, cy + ry * 0.20, cx, vTipY);
      ctx.quadraticCurveTo(cx + vHalf * 0.42, cy + ry * 0.20, chestX + vHalf, vTopY + shTilt * 0.45);
      ctx.stroke();
    }
  } else if (topStyle === 'balconette') {
    // Exact twin skin breast domes + cleavage FIRST, then cups, then straps ON TOP so straps NEVER tuck under boobs (v313)!
    ctx.fillStyle = skinCol;
    traceTwinBreasts(rx, ry);
    ctx.fill();
    drawCleavageContour(cy - ry * 0.56, cy + ry * 0.20, true);

    // Glove-tight sweetheart push-up half-cups CLIPPED strictly onto the twin breast silhouette!
    ctx.save();
    traceTwinBreasts(rx * 1.02, ry * 1.02);
    if (typeof ctx.clip === 'function') ctx.clip();
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(lx - rx * 1.15, ly - ry * 0.08);
    ctx.quadraticCurveTo(lx, ly - ry * 0.42, cx, cy + ry * 0.18);
    ctx.quadraticCurveTo(rxPos, ryPos - ry * 0.42, rxPos + rx * 1.15, ryPos - ry * 0.08);
    ctx.lineTo(rxPos + rx * 1.2, cy + ry * 1.35);
    ctx.lineTo(lx - rx * 1.2, cy + ry * 1.35);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, lx - rx * 1.1, cy - ry * 0.45, (rxPos - lx) + rx * 2.2, ry * 1.65, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    if (rimCol && s >= 14) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.9, 0.021 * s);
      ctx.beginPath();
      ctx.moveTo(lx - rx * 1.05, ly - ry * 0.06);
      ctx.quadraticCurveTo(lx, ly - ry * 0.40, cx, cy + ry * 0.18);
      ctx.quadraticCurveTo(rxPos, ryPos - ry * 0.40, rxPos + rx * 1.05, ryPos - ry * 0.06);
      ctx.stroke();
    }
    ctx.restore();

    // Taut elastic shoulder straps drawn OVER upper breast slope right onto the cup rim (never under the boob!)
    const shStrapL = chestX - prof.sh * 0.56 * s;
    const shStrapR = chestX + prof.sh * 0.56 * s;
    const shCrestYL = shoulderY + 0.010 * s - shTilt * 0.54;
    const shCrestYR = shoulderY + 0.010 * s + shTilt * 0.54;
    const cupRimLx = lx - rxL * 0.42;
    const cupRimLy = ly - ryL * 0.22;
    const cupRimRx = rxPos + rxR * 0.42;
    const cupRimRy = ryPos - ryR * 0.22;
    const drawBalcStraps = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shStrapL, shCrestYL);
      ctx.quadraticCurveTo((shStrapL + cupRimLx) * 0.5 - 0.005 * s, (shCrestYL + cupRimLy) * 0.5, cupRimLx, cupRimLy);
      ctx.moveTo(shStrapR, shCrestYR);
      ctx.quadraticCurveTo((shStrapR + cupRimRx) * 0.5 + 0.005 * s, (shCrestYR + cupRimRy) * 0.5, cupRimRx, cupRimRy);
      ctx.stroke();
    };
    if (s >= 18) drawBalcStraps('rgba(72, 28, 14, 0.20)', Math.max(1.25, 0.032 * s));
    drawBalcStraps(fillCol, Math.max(0.95, 0.023 * s));

    // Slim, tight-conforming contoured underwire hugging directly beneath BOTH balconette cups (v300/v307)!
    ctx.strokeStyle = rimCol || fillCol;
    ctx.lineWidth = Math.max(0.85, 0.017 * s);
    ctx.beginPath();
    ctx.moveTo(lx - rxL * 0.86, ly + ryL * 0.52);
    ctx.bezierCurveTo(lx - rxL * 0.42, ly + ryL * 0.99, lx + rxL * 0.40, ly + ryL * 0.98, cx, cy + ry * 0.58);
    ctx.bezierCurveTo(rxPos - rxR * 0.40, ryPos + ryR * 0.98, rxPos + rxR * 0.42, ryPos + ryR * 0.99, rxPos + rxR * 0.86, ryPos + ryR * 0.52);
    ctx.stroke();
    drawUnderbustArc('#0f172a', 0.18);
    drawFabricApex(lx - rxL * 0.08, ly + ryL * 0.22);
    drawFabricApex(rxPos + rxR * 0.08, ryPos + ryR * 0.22);
  } else if (topStyle === 'bandeau') {
    // Exact twin skin breast domes + upper cleavage
    ctx.fillStyle = skinCol;
    traceTwinBreasts(rx, ry);
    ctx.fill();
    drawCleavageContour(cy - ry * 0.56, cy - ry * 0.02, true);

    // Sleek strapless sweetheart bandeau CLIPPED strictly onto the twin breasts (zero skin escape!)
    ctx.save();
    traceTwinBreasts(rx * 1.02, ry * 1.02);
    if (typeof ctx.clip === 'function') ctx.clip();
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(lx - rxL * 1.15, ly - ryL * 0.28);
    ctx.quadraticCurveTo(lx, ly - ryL * 0.64, cx, cy - ry * 0.04);
    ctx.quadraticCurveTo(rxPos, ryPos - ryR * 0.64, rxPos + rxR * 1.15, ryPos - ryR * 0.28);
    ctx.lineTo(rxPos + rxR * 1.2, cy + ry * 1.35);
    ctx.lineTo(lx - rxL * 1.2, cy + ry * 1.35);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, lx - rxL * 1.1, cy - ry * 0.68, (rxPos - lx) + rx * 2.2, ry * 1.85, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    ctx.restore();

    // Taut contoured center bandeau bridge lifting smoothly into the sternum (zero flat boxy bottom!)
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(cx - sep * 0.56, cy - ry * 0.04);
    ctx.lineTo(cx + sep * 0.56, cy - ry * 0.04);
    ctx.lineTo(cx + sep * 0.56, ryPos + ryR * 0.72);
    ctx.quadraticCurveTo(cx, cy + ry * 0.52, cx - sep * 0.56, ly + ryL * 0.72);
    ctx.closePath();
    ctx.fill();
    drawUnderbustArc('#0f172a', 0.22);
    drawFabricApex(lx - rxL * 0.10, ly + ryL * 0.12);
    drawFabricApex(rxPos + rxR * 0.10, ryPos + ryR * 0.12);
    ctx.fillStyle = rimCol || '#fef08a';
    ctx.beginPath();
    ctx.roundRect(cx - 0.018 * s, cy - ry * 0.04, 0.036 * s, ry * 0.60, 0.014 * s);
    ctx.fill();
  } else if (topStyle === 'sporty-crop') {
    // Glove-tight fitted athletic crop with contoured double-scallop underbust hem & matching slim scoop trim!
    const topY = shoulderY + 0.082 * s;
    const shIn = prof.sh * 0.58 * s;
    const outL = lx - rxL * 0.88;
    const outR = rxPos + rxR * 0.88;
    const outerDropL = ly + ryL * 0.64;
    const outerDropR = ryPos + ryR * 0.64;
    const cupBotL = Math.min(waistY - 0.008 * s, ly + ryL * 0.98);
    const cupBotR = Math.min(waistY - 0.008 * s, ryPos + ryR * 0.98);
    const centerBridgeY = cy + ry * 0.66;
    const bandThick = 0.019 * s;

    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(chestX - shIn, shoulderY + 0.004 * s - shTilt);
    ctx.quadraticCurveTo(chestX, topY + 0.042 * s, chestX + shIn, shoulderY + 0.004 * s + shTilt);
    ctx.bezierCurveTo(rxPos + rxR * 1.04, ryPos - ryR * 0.14, rxPos + rxR * 1.02, ryPos + ryR * 0.36, outR, outerDropR);
    // Double-scallop contoured bottom hem hugging tightly under right breast -> lifting at sternum -> under left breast!
    ctx.bezierCurveTo(rxPos + rxR * 0.48, cupBotR + 0.014 * s, rxPos - rxR * 0.44, cupBotR + 0.012 * s, cx, centerBridgeY);
    ctx.bezierCurveTo(lx + rxL * 0.44, cupBotL + 0.012 * s, lx - rxL * 0.48, cupBotL + 0.014 * s, outL, outerDropL);
    ctx.bezierCurveTo(lx - rxL * 1.02, ly + ryL * 0.36, lx - rxL * 1.04, ly - ryL * 0.14, chestX - shIn, shoulderY + 0.004 * s - shTilt);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, outL, shoulderY, outR - outL, Math.max(cupBotL, cupBotR) - shoulderY + 0.02 * s, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawUnderbustArc('#0f172a', 0.24);
    drawFabricApex(lx - rxL * 0.08, ly + ryL * 0.08);
    drawFabricApex(rxPos + rxR * 0.08, ryPos + ryR * 0.08);
    if (s >= 16 && rimCol) {
      // Delicate matching scoop-neckline piping
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.75, 0.013 * s);
      ctx.beginPath();
      ctx.moveTo(chestX - shIn * 0.94, shoulderY + 0.008 * s - shTilt * 0.9);
      ctx.quadraticCurveTo(chestX, topY + 0.044 * s, chestX + shIn * 0.94, shoulderY + 0.008 * s + shTilt * 0.9);
      ctx.stroke();
    }
    if (s >= 18) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.lineWidth = Math.max(0.55, 0.0095 * s);
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry * 0.28);
      ctx.lineTo(cx, cy + ry * 0.36);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.ellipse(lx - rxL * 0.1, ly - ryL * 0.28, rxL * 0.42, ryL * 0.19, -0.14, 0, Math.PI * 2);
      ctx.ellipse(rxPos + rxR * 0.1, ryPos - ryR * 0.28, rxR * 0.42, ryR * 0.19, 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    // Contoured elastic underband hugging the exact twin rounded bottoms of both boobs (ZERO straight horizontal bar!)
    ctx.fillStyle = rimCol || '#ffffff';
    ctx.beginPath();
    ctx.moveTo(outL, outerDropL - bandThick * 0.72);
    ctx.bezierCurveTo(lx - rxL * 0.48, cupBotL - bandThick * 0.68, lx + rxL * 0.44, cupBotL - bandThick * 0.72, cx, centerBridgeY - bandThick * 0.72);
    ctx.bezierCurveTo(rxPos - rxR * 0.44, cupBotR - bandThick * 0.72, rxPos + rxR * 0.48, cupBotR - bandThick * 0.68, outR, outerDropR - bandThick * 0.72);
    ctx.lineTo(outR, outerDropR + bandThick * 0.28);
    ctx.bezierCurveTo(rxPos + rxR * 0.48, cupBotR + bandThick * 0.32, rxPos - rxR * 0.44, cupBotR + bandThick * 0.28, cx, centerBridgeY + bandThick * 0.28);
    ctx.bezierCurveTo(lx + rxL * 0.44, cupBotL + bandThick * 0.28, lx - rxL * 0.48, cupBotL + bandThick * 0.32, outL, outerDropL + bandThick * 0.28);
    ctx.closePath();
    ctx.fill();
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.18)';
      ctx.lineWidth = Math.max(0.55, 0.0095 * s);
      ctx.beginPath();
      ctx.moveTo(outL, outerDropL + bandThick * 0.34);
      ctx.bezierCurveTo(lx - rxL * 0.48, cupBotL + bandThick * 0.38, lx + rxL * 0.44, cupBotL + bandThick * 0.34, cx, centerBridgeY + bandThick * 0.34);
      ctx.bezierCurveTo(rxPos - rxR * 0.44, cupBotR + bandThick * 0.34, rxPos + rxR * 0.48, cupBotR + bandThick * 0.38, outR, outerDropR + bandThick * 0.34);
      ctx.stroke();
    }
  } else if (topStyle === 'wrap-crisscross') {
    // Exact twin skin breast domes + keyhole cleavage FIRST, then wrap cups, then crisscrossed straps ON TOP (v313)!
    ctx.fillStyle = skinCol;
    traceTwinBreasts(rx, ry);
    ctx.fill();
    drawCleavageContour(cy - ry * 0.42, cy + ry * 0.42, false);

    // Sculpted wrap cups CLIPPED strictly onto the twin breast silhouette (holds outer & lower curves tightly!)
    ctx.save();
    traceTwinBreasts(rx * 1.02, ry * 1.02);
    if (typeof ctx.clip === 'function') ctx.clip();
    ctx.fillStyle = fillCol;
    // Left wrap half leaving crisp center keyhole
    ctx.beginPath();
    ctx.moveTo(lx + rxL * 0.18, ly - ryL * 1.15);
    ctx.quadraticCurveTo(cx - rxL * 0.34, cy + ry * 0.06, cx + 0.015 * s, cy + ry * 0.62);
    ctx.lineTo(cx + 0.015 * s, cy + ry * 1.35);
    ctx.lineTo(lx - rxL * 1.25, cy + ry * 1.35);
    ctx.lineTo(lx - rxL * 1.25, ly - ryL * 1.15);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, lx - rxL * 1.1, ly - ryL, rxL * 2.1, ryL * 2.2, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    // Right wrap half leaving crisp center keyhole
    ctx.beginPath();
    ctx.moveTo(rxPos - rxR * 0.18, ryPos - ryR * 1.15);
    ctx.quadraticCurveTo(cx + rxR * 0.34, cy + ry * 0.06, cx - 0.015 * s, cy + ry * 0.62);
    ctx.lineTo(cx - 0.015 * s, cy + ry * 1.35);
    ctx.lineTo(rxPos + rxR * 1.25, cy + ry * 1.35);
    ctx.lineTo(rxPos + rxR * 1.25, ryPos - ryR * 1.15);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, rxPos - rxR, ryPos - ryR, rxR * 2.1, ryR * 2.2, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    ctx.restore();

    // Crisscrossed wrap straps drawn OVER cups -> crossing above sternum -> gripping EXACT outside neck edges!
    const cbMidX = chestX * 0.55 + napeX * 0.45;
    const drawWrapStraps = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx + rxL * 0.08, ly - ryL * 0.72);
      ctx.quadraticCurveTo(cbMidX + 0.008 * s, shoulderY + 0.022 * s + shTilt * 0.22, neckOutR, napeY);
      ctx.moveTo(rxPos - rxR * 0.08, ryPos - ryR * 0.72);
      ctx.quadraticCurveTo(cbMidX - 0.008 * s, shoulderY + 0.022 * s - shTilt * 0.22, neckOutL, napeY);
      ctx.stroke();
    };
    if (s >= 18) drawWrapStraps('rgba(72, 28, 14, 0.22)', Math.max(1.2, 0.028 * s));
    drawWrapStraps(fillCol, Math.max(1.0, 0.021 * s));

    drawUnderbustArc('#0f172a', 0.22);
    drawFabricApex(lx - rxL * 0.16, ly + ryL * 0.14);
    drawFabricApex(rxPos + rxR * 0.16, ryPos + ryR * 0.14);

    // Slim, tight-conforming contoured underwire band hugging the exact rounded bottom of BOTH wrap cups (v300/v307)!
    const outL = lx - rxL * 0.84;
    const outR = rxPos + rxR * 0.84;
    const dropL = ly + ryL * 0.56;
    const dropR = ryPos + ryR * 0.56;
    const cupBotL = Math.min(waistY - 0.008 * s, ly + ryL * 0.98);
    const cupBotR = Math.min(waistY - 0.008 * s, ryPos + ryR * 0.98);
    const midY = cy + ry * 0.64;
    const bandW = 0.016 * s;

    ctx.fillStyle = rimCol || fillCol;
    ctx.beginPath();
    ctx.moveTo(outL, dropL - bandW * 0.55);
    ctx.bezierCurveTo(lx - rxL * 0.44, cupBotL - bandW * 0.58, lx + rxL * 0.42, cupBotL - bandW * 0.60, cx, midY - bandW * 0.58);
    ctx.bezierCurveTo(rxPos - rxR * 0.42, cupBotR - bandW * 0.60, rxPos + rxR * 0.44, cupBotR - bandW * 0.58, outR, dropR - bandW * 0.55);
    ctx.lineTo(outR, dropR + bandW * 0.45);
    ctx.bezierCurveTo(rxPos + rxR * 0.44, cupBotR + bandW * 0.45, rxPos - rxR * 0.42, cupBotR + bandW * 0.42, cx, midY + bandW * 0.45);
    ctx.bezierCurveTo(lx + rxL * 0.42, cupBotL + bandW * 0.42, lx - rxL * 0.44, cupBotL + bandW * 0.45, outL, dropL + bandW * 0.45);
    ctx.closePath();
    ctx.fill();
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.18)';
      ctx.lineWidth = Math.max(0.55, 0.0095 * s);
      ctx.beginPath();
      ctx.moveTo(outL, dropL + bandW * 0.50);
      ctx.bezierCurveTo(lx - rxL * 0.44, cupBotL + bandW * 0.52, lx + rxL * 0.42, cupBotL + bandW * 0.48, cx, midY + bandW * 0.50);
      ctx.bezierCurveTo(rxPos - rxR * 0.42, cupBotR + bandW * 0.48, rxPos + rxR * 0.44, cupBotR + bandW * 0.52, outR, dropR + bandW * 0.50);
      ctx.stroke();
    }
  } else {
    // 'triangle-halter': Exact twin skin breast domes + lush V cleavage FIRST, then cups, then halter strings ON TOP (v313)!
    ctx.fillStyle = skinCol;
    traceTwinBreasts(rx, ry);
    ctx.fill();
    drawCleavageContour(cy - ry * 0.44, cy + ry * 0.54, true);

    // Clipped triangle halter cups holding 100% of outer & lower breast tightly with ZERO skin escape!
    ctx.save();
    traceTwinBreasts(rx * 1.02, ry * 1.02);
    if (typeof ctx.clip === 'function') ctx.clip();
    ctx.fillStyle = fillCol;
    // Left halter triangle
    ctx.beginPath();
    ctx.moveTo(lx + rxL * 0.04, ly - ryL * 1.08);
    ctx.quadraticCurveTo(lx + rxL * 0.48, ly - ryL * 0.02, cx - 0.018 * s, cy + ry * 0.72);
    ctx.lineTo(cx - 0.018 * s, cy + ry * 1.35);
    ctx.lineTo(lx - rxL * 1.25, cy + ry * 1.35);
    ctx.lineTo(lx - rxL * 1.25, ly - ryL * 0.12);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, lx - rxL * 1.1, ly - ryL, rxL * 2.1, ryL * 2.2, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    // Right halter triangle
    ctx.beginPath();
    ctx.moveTo(rxPos - rxR * 0.04, ryPos - ryR * 1.08);
    ctx.quadraticCurveTo(rxPos - rxR * 0.48, ryPos - ryR * 0.02, cx + 0.018 * s, cy + ry * 0.72);
    ctx.lineTo(cx + 0.018 * s, cy + ry * 1.35);
    ctx.lineTo(rxPos + rxR * 1.25, cy + ry * 1.35);
    ctx.lineTo(rxPos + rxR * 1.25, ryPos - ryR * 0.12);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, rxPos - rxR, ryPos - ryR, rxR * 2.1, ryR * 2.2, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    ctx.restore();

    // Curved halter strings drawn OVER triangle cup peaks -> symmetric sloping collarbone -> EXACT outside neck edges!
    const drawHalterStraps = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx + rxL * 0.04, ly - ryL * 0.88);
      ctx.quadraticCurveTo((lx + neckOutL) * 0.5 - 0.014 * s, shoulderY + 0.020 * s - shTilt * 0.36, neckOutL, napeY);
      ctx.moveTo(rxPos - rxR * 0.04, ryPos - ryR * 0.88);
      ctx.quadraticCurveTo((rxPos + neckOutR) * 0.5 + 0.014 * s, shoulderY + 0.020 * s + shTilt * 0.36, neckOutR, napeY);
      ctx.stroke();
    };
    if (s >= 18) drawHalterStraps('rgba(72, 28, 14, 0.20)', Math.max(1.15, 0.027 * s));
    drawHalterStraps(rimCol || fillCol, Math.max(0.9, 0.020 * s));

    drawUnderbustArc('#0f172a', 0.20);
    drawFabricApex(lx - rxL * 0.10, ly + ryL * 0.14);
    drawFabricApex(rxPos + rxR * 0.10, ryPos + ryR * 0.14);

    // Slim, tight-conforming contoured underwire/string hugging tightly beneath BOTH triangle cups!
    const outL = lx - rxL * 0.76;
    const outR = rxPos + rxR * 0.76;
    ctx.strokeStyle = rimCol || fillCol;
    ctx.lineWidth = Math.max(0.8, 0.016 * s);
    ctx.beginPath();
    ctx.moveTo(outL, ly + ryL * 0.60);
    ctx.bezierCurveTo(lx - rxL * 0.36, ly + ryL * 0.98, lx + rxL * 0.38, ly + ryL * 0.96, cx, cy + ry * 0.68);
    ctx.bezierCurveTo(rxPos - rxR * 0.38, ryPos + ryR * 0.96, rxPos + rxR * 0.36, ryPos + ryR * 0.98, outR, ryPos + ryR * 0.60);
    ctx.stroke();
    ctx.fillStyle = rimCol || fillCol;
    ctx.beginPath();
    ctx.arc(cx, cy + ry * 0.69, 0.014 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw subtle masculine chest / pectoral definition, natural male nipples & abs hint on bare male torso,
 * with taut coupled left/right pectoral micro-bounce & shoulder-tilt flex (v307)!
 */
function drawMaleChestDetails(ctx, chestX, shoulderY, waistY, prof, s, shTilt = 0, pecIndep = null) {
  if (s < 16) return;
  const pw = prof.bust * 0.44 * s;
  const py = shoulderY + 0.19 * s;
  const pLx = pecIndep ? clamp(pecIndep.bLx * 0.22, -0.014 * s, 0.014 * s) : 0;
  const pLy = (pecIndep ? clamp(pecIndep.bLy * 0.38, -0.022 * s, 0.024 * s) : 0) - shTilt * 0.38;
  const pRx = pecIndep ? clamp(pecIndep.bRx * 0.22, -0.014 * s, 0.014 * s) : 0;
  const pRy = (pecIndep ? clamp(pecIndep.bRy * 0.38, -0.022 * s, 0.024 * s) : 0) + shTilt * 0.38;
  const flexL = clamp(pLy * 0.26, -0.008 * s, 0.010 * s);
  const flexR = clamp(pRy * 0.26, -0.008 * s, 0.010 * s);

  // Soft upper-pectoral muscular sheen riding independently on each pec!
  if (s >= 21) {
    ctx.fillStyle = 'rgba(255, 246, 236, 0.13)';
    ctx.beginPath();
    ctx.ellipse(chestX - pw * 0.62 + pLx, py - 0.032 * s + pLy, pw * 0.44, 0.022 * s, -0.10, 0, Math.PI * 2);
    ctx.ellipse(chestX + pw * 0.62 + pRx, py - 0.032 * s + pRy, pw * 0.44, 0.022 * s, 0.10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(72, 38, 18, 0.23)';
  ctx.lineWidth = Math.max(0.65, 0.013 * s);
  if (prof.belly > 0.05) {
    ctx.beginPath();
    ctx.moveTo(chestX - pw * 1.18 + pLx, py + 0.01 * s + pLy);
    ctx.quadraticCurveTo(chestX - pw * 0.5 + pLx, py + 0.05 * s + pLy + flexL, chestX - 0.015 * s + pLx * 0.35, py + 0.02 * s + pLy * 0.65);
    ctx.moveTo(chestX + 0.015 * s + pRx * 0.35, py + 0.02 * s + pRy * 0.65);
    ctx.quadraticCurveTo(chestX + pw * 0.5 + pRx, py + 0.05 * s + pRy + flexR, chestX + pw * 1.18 + pRx, py + 0.01 * s + pRy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(chestX + (pLx + pRx) * 0.25, waistY - 0.03 * s + (pLy + pRy) * 0.20, prof.waist * 0.42 * s, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(chestX - pw * 1.24 + pLx, py - 0.01 * s + pLy);
    ctx.quadraticCurveTo(chestX - pw * 0.62 + pLx, py + 0.055 * s + pLy + flexL, chestX - 0.015 * s + pLx * 0.35, py + 0.015 * s + pLy * 0.65);
    ctx.moveTo(chestX + 0.015 * s + pRx * 0.35, py + 0.015 * s + pRy * 0.65);
    ctx.quadraticCurveTo(chestX + pw * 0.62 + pRx, py + 0.055 * s + pRy + flexR, chestX + pw * 1.24 + pRx, py - 0.01 * s + pRy);
    ctx.stroke();
  }
  // Natural anatomical male nipples tucked cleanly at lower-outer pectoral contour, moving with each pec
  if (s >= 18) {
    ctx.fillStyle = 'rgba(104, 48, 28, 0.48)';
    const nipR = Math.max(1.1, 0.014 * s);
    ctx.beginPath();
    ctx.arc(chestX - pw * 0.90 + pLx, py + 0.005 * s + pLy, nipR, 0, Math.PI * 2);
    ctx.arc(chestX + pw * 0.90 + pRx, py + 0.005 * s + pRy, nipR, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw sculpted, seamless bouncing back glutes nested cleanly inside the hip silhouette
 * with coupled left/right independent bounce & squash/stretch, hairline cleft & lower fold curves (v307)!
 */
function drawBouncingGlutes(ctx, hipX, hipY, prof, s, gbx, gby, gTilt, fillCol, shadeCol = null, isFabric = false, gIndep = null) {
  const gs = prof.gluteScale || 1.0;
  const rawLx = gIndep ? gIndep.gLx : gbx;
  const rawLy = gIndep ? gIndep.gLy : (gby + gTilt / 0.80);
  const rawRx = gIndep ? gIndep.gRx : gbx;
  const rawRy = gIndep ? gIndep.gRy : (gby - gTilt / 0.80);

  const stretchL = clamp((rawLy / Math.max(1, s)) * 2.5, -0.18, 0.21);
  const stretchR = clamp((rawRy / Math.max(1, s)) * 2.5, -0.18, 0.21);
  const baseRx = prof.hip * 0.44 * Math.min(1.05, 0.72 + gs * 0.28) * s;
  const baseRy = 0.126 * Math.min(1.08, 0.68 + gs * 0.32) * s;
  // Seamless hip-matched width so cheeks blend cleanly into outer hips & thighs with zero double-bump!
  const rxL = baseRx * (1 - stretchL * 0.24);
  const ryL = baseRy * (1 + stretchL);
  const rxR = baseRx * (1 - stretchR * 0.24);
  const ryR = baseRy * (1 + stretchR);
  const ryAvg = (ryL + ryR) * 0.5;

  const sep = prof.hip * 0.34 * s;
  const lx = hipX - sep + rawLx * 0.82;
  const ly = hipY + 0.024 * s + rawLy * 0.82;
  const rxPos = hipX + sep + rawRx * 0.82;
  const ryPos = hipY + 0.024 * s + rawRy * 0.82;
  const cx = (lx + rxPos) * 0.5;
  const cy = (ly + ryPos) * 0.5;
  const rotL = 0.12 + rawLx / (s * 2.2);
  const rotR = -0.12 + rawRx / (s * 2.2);

  ctx.fillStyle = fillCol;
  ctx.beginPath();
  ctx.ellipse(lx, ly, rxL, ryL, rotL, 0, Math.PI * 2);
  ctx.ellipse(rxPos, ryPos, rxR, ryR, rotR, 0, Math.PI * 2);
  ctx.fill();

  if (s >= 18) {
    ctx.fillStyle = isFabric ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 246, 236, 0.18)';
    ctx.beginPath();
    ctx.ellipse(lx - rxL * 0.12, ly - ryL * 0.24, rxL * 0.42, ryL * 0.26, -0.18, 0, Math.PI * 2);
    ctx.ellipse(rxPos + rxR * 0.12, ryPos - ryR * 0.24, rxR * 0.42, ryR * 0.26, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate hairline center gluteal cleft & lower cheek folds hugging each cheek independently!
  if (s >= 15) {
    ctx.strokeStyle = isFabric ? 'rgba(15, 23, 42, 0.20)' : 'rgba(72, 28, 14, 0.22)';
    ctx.lineWidth = Math.max(0.55, 0.010 * s);
    ctx.beginPath();
    ctx.moveTo(cx, cy - ryAvg * 0.52);
    ctx.quadraticCurveTo(cx + (rawLx - rawRx) * 0.14, cy + ryAvg * 0.14, cx, cy + ryAvg * 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly + ryL * 0.04, rxL * 0.82, 0.40, Math.PI * 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rxPos, ryPos + ryR * 0.04, rxR * 0.82, Math.PI * 0.18, Math.PI - 0.40);
    ctx.stroke();
  }
}

/**
 * Resolve natural anatomical viewing angle ('front' | 'back' | 'side') for any topside character.
 * Prevents front-facing people from showing back glutes (and vice versa) while organically varying
 * crowd orientation across front, back, and side profiles!
 */
export function resolveTopsidePersonView(spec = {}) {
  if (spec.view === 'front' || spec.view === 'back' || spec.view === 'side') {
    return spec.view;
  }
  const role = spec.role || 'party-dance';
  const move = spec.danceMove || '';
  const seed = Math.abs(spec.seed || 0);
  if (move === 'twerk') return seed % 3 === 0 ? 'side' : 'back';
  if (move === 'running-man' || move === 'body-roll' || move === 'moonwalk' || move === 'tiktok-wave') return seed % 3 === 0 ? 'front' : 'side';
  if (move === 'kpop-hip-sway' || move === 'tiktok-hip-dip') return seed % 3 === 0 ? 'back' : 'front';
  if (move === 'kpop-point') return seed % 3 === 0 ? 'side' : 'front';
  if (move === 'macarena' || move === 'vogue' || move === 'renegade' || move === 'charleston') return 'front';
  if (move === 'gangnam' || move === 'thriller' || move === 'griddy') return seed % 4 === 0 ? 'side' : 'front';
  if (move === 'air-guitar' || move === 'hula' || move === 'shuffle' || move === 'robot') {
    return seed % 3 === 0 ? 'side' : 'front';
  }
  if (role === 'gear-tank') return 'side';
  if (role === 'gear-zip') return seed % 2 === 0 ? 'back' : 'side';
  if (role === 'gear-ready') return seed % 2 === 0 ? 'front' : 'side';
  if (role === 'party-toast') return seed % 3 === 0 ? 'front' : 'side';
  const cycle = ['front', 'side', 'back', 'side', 'front'];
  return cycle[seed % cycle.length];
}

// Zero-allocation scratch result for exact side-torso ribcage cubic Bezier evaluation
const _sideRib = { frontX: 0, backX: 0, y: 0 };

/**
 * Evaluate exact (frontX, backX, y) on `traceSideCurvyTorso`'s upper ribcage cubic Beziers for t in [0..1]
 * (0 = shoulderY, 1 = waistY). Guarantees side breasts, back straps, bandeaus & crops track the
 * curved ribcage and spine in 100% lockstep across every side-to-side sway!
 */
function evalSideTorsoAtT(t, chestX, hipX, shoulderY, waistY, prof, s) {
  const tc = clamp(t, 0, 1);
  const mt = 1 - tc;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const tc2 = tc * tc;
  const tc3 = tc2 * tc;
  const midX = (chestX + hipX) * 0.5;
  const frontChest = prof.bust * 0.68 * s;
  const backSh = prof.sh * 0.52 * s;
  const frontWaist = prof.waist * 0.62 * s;
  const backWaist = prof.waist * 0.52 * s;
  const buY = shoulderY + (waistY - shoulderY) * 0.44;

  const f0 = chestX + frontChest * 0.72;
  const f1 = chestX + frontChest * 1.04;
  const f2 = midX + frontWaist * 1.02;
  const f3 = midX + frontWaist;
  _sideRib.frontX = mt3 * f0 + 3 * mt2 * tc * f1 + 3 * mt * tc2 * f2 + tc3 * f3;

  const b0 = chestX - backSh;
  const b1 = chestX - backSh * 1.04;
  const b2 = midX - backWaist * 0.96;
  const b3 = midX - backWaist;
  _sideRib.backX = mt3 * b0 + 3 * mt2 * tc * b1 + 3 * mt * tc2 * b2 + tc3 * b3;

  const y0 = shoulderY + 0.015 * s;
  const y1 = buY - 0.02 * s;
  const y2 = waistY - 0.05 * s;
  const y3 = waistY;
  _sideRib.y = mt3 * y0 + 3 * mt2 * tc * y1 + 3 * mt * tc2 * y2 + tc3 * y3;
  return _sideRib;
}

/**
 * Trace a true side-profile S-curve female torso (facing +x):
 * Ribcage tracks spine rigidly (matching `evalSideTorsoAtT` exactly!), waist tapers cleanly,
 * and glutes curve smoothly backward (-x).
 */
function traceSideCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX = 0, hipX = 0, bbx = 0, bby = 0, gbx = 0, gby = 0) {
  const gStretch = clamp((gby / Math.max(1, s)) * 2.0, -0.18, 0.2);
  const midX = (chestX + hipX) * 0.5;
  const frontChest = prof.bust * 0.68 * s;
  const backSh = prof.sh * 0.52 * s;
  const frontWaist = prof.waist * 0.62 * s;
  const backWaist = prof.waist * 0.52 * s;
  const frontHip = prof.hip * 0.52 * s;
  const backGlute = prof.hip * (0.76 - gStretch * 0.18) * (0.7 + (prof.gluteScale || 1) * 0.3) * s;
  const buY = shoulderY + (waistY - shoulderY) * 0.44;
  const lowHipY = hipY + 0.13 * s + gby * 0.65;

  ctx.beginPath();
  ctx.moveTo(chestX - backSh, shoulderY + 0.015 * s);
  ctx.quadraticCurveTo(chestX, shoulderY - 0.055 * s, chestX + frontChest * 0.72, shoulderY + 0.015 * s);
  ctx.bezierCurveTo(
    chestX + frontChest * 1.04, buY - 0.02 * s,
    midX + frontWaist * 1.02, waistY - 0.05 * s,
    midX + frontWaist, waistY
  );
  ctx.bezierCurveTo(
    hipX + frontHip * 1.02, waistY + (hipY - waistY) * 0.45,
    hipX + frontHip * 0.96, hipY + 0.03 * s,
    hipX + frontHip * 0.62, lowHipY
  );
  ctx.quadraticCurveTo(hipX - backGlute * 0.1 + gbx * 0.3, lowHipY + 0.055 * s, hipX - backGlute * 0.68 + gbx * 0.55, lowHipY - 0.01 * s);
  ctx.bezierCurveTo(
    hipX - backGlute * 1.14 + gbx * 0.68, hipY + 0.02 * s + gby * 0.6,
    hipX - backGlute * 0.96 + gbx * 0.45, waistY + (hipY - waistY) * 0.44 + gby * 0.25,
    midX - backWaist, waistY
  );
  ctx.bezierCurveTo(
    midX - backWaist * 0.96, waistY - 0.05 * s,
    chestX - backSh * 1.04, buY - 0.02 * s,
    chestX - backSh, shoulderY + 0.015 * s
  );
  ctx.closePath();
}

/**
 * Trace a true side-profile masculine torso (facing +x):
 * Broad upper chest (+x), optional warm dad-bod belly curve (+x), broad lats & compact glute (-x).
 */
function traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX = 0, hipX = 0, gbx = 0, gby = 0) {
  const gStretch = clamp((gby / Math.max(1, s)) * 2.0, -0.18, 0.20);
  const midX = (chestX + hipX) * 0.5;
  const frontChest = prof.bust * 0.76 * s;
  const backSh = prof.sh * 0.54 * s;
  const bellyOut = (prof.belly || 0) * s;
  const frontWaist = prof.waist * 0.64 * s + bellyOut;
  const backWaist = prof.waist * 0.52 * s;
  const frontHip = prof.hip * 0.58 * s + bellyOut * 0.45;
  const gs = prof.gluteScale || 0.85;
  const backGlute = prof.hip * (0.74 - gStretch * 0.18) * (0.72 + gs * 0.28) * s;
  const chY = shoulderY + (waistY - shoulderY) * 0.38;
  const lowHipY = hipY + 0.13 * s + gby * 0.62;

  ctx.beginPath();
  ctx.moveTo(chestX - backSh, shoulderY + 0.01 * s);
  ctx.quadraticCurveTo(chestX, shoulderY - 0.055 * s, chestX + frontChest * 0.75, shoulderY + 0.02 * s);
  // Broad flat/muscular chest -> flat tummy OR warm dad-bod belly -> front hip
  ctx.bezierCurveTo(
    chestX + frontChest * 1.14, chY,
    midX + frontWaist * 1.08, waistY - 0.04 * s,
    midX + frontWaist, waistY
  );
  ctx.bezierCurveTo(
    hipX + frontHip * 1.08, waistY + (hipY - waistY) * 0.46,
    hipX + frontHip * 0.96, hipY + 0.03 * s,
    hipX + frontHip * 0.68, lowHipY
  );
  ctx.quadraticCurveTo(hipX - backGlute * 0.10 + gbx * 0.32, lowHipY + 0.048 * s, hipX - backGlute * 0.68 + gbx * 0.55, lowHipY - 0.01 * s);
  ctx.bezierCurveTo(
    hipX - backGlute * 1.16 + gbx * 0.72, hipY + 0.02 * s + gby * 0.64,
    hipX - backGlute * 0.98 + gbx * 0.46, waistY + (hipY - waistY) * 0.44 + gby * 0.28,
    midX - backWaist, waistY
  );
  ctx.bezierCurveTo(
    midX - backWaist * 0.96, waistY - 0.08 * s,
    chestX - backSh * 1.12, chY,
    chestX - backSh, shoulderY + 0.01 * s
  );
  ctx.closePath();
}

/**
 * Draw an anatomical gravity-draped teardrop side-profile female breast (+x) welded directly onto
 * `traceSideCurvyTorso`'s exact curved ribcage contour (`evalSideTorsoAtT`).
 * - Back straps, bandeaus & sporty-crops track the EXACT curved back contour (0.0px poke-out on any sway!).
 * - Swimsuit cups clip directly onto the moving teardrop breast so fabric visibly holds breasts in and
 *   stretches elastically WITH them (zero independent drift during side-to-side movement!).
 */
function drawSideBouncingBust(
  ctx,
  chestX,
  hipX,
  shoulderY,
  waistY,
  prof,
  s,
  bbx,
  bby,
  fillCol,
  rimCol = null,
  skinCol = '#e0a878',
  topStyle = 'triangle-halter',
  bustScale = 1.0,
  isWetsuit = false,
  neckX = chestX,
  headY = shoulderY - 0.25 * s,
  swimPattern = 'solid'
) {
  const cs = bustScale || prof.cupScale || 1.0;
  // Unified vertical bust bounce matching Front View 1:1 across up/down travel & elastic stretch (v311)!
  const vBounce = evalUnifiedBustBounceDy(bby, s);
  const hLag = clamp(bbx * 0.14, -0.014 * s, 0.014 * s);
  const stretch = evalUnifiedBustStretch(vBounce, s);
  const torsoH = Math.max(0.18 * s, waistY - shoulderY);

  // Smooth anatomical upper chest-to-breast slope (tTop = 0.15 welds seamlessly into collarbone slope!)
  // Total vertical travel of apex (0.65 + 0.35 = 1.00 * vBounce) & base (0.72 + 0.28 = 1.00 * vBounce) matches Front 1:1!
  const tTop = 0.15;
  const dropFrac = clamp(0.56 * Math.pow(cs, 0.62) * (1 + stretch * 0.32), 0.44, 0.66);
  const tBase = clamp(tTop + dropFrac + (vBounce * 0.72) / torsoH, tTop + 0.36, 0.90);
  const tApex = clamp(tTop + (tBase - tTop) * 0.62 + (vBounce * 0.65) / torsoH, tTop + 0.20, tBase - 0.11);
  const tCut = clamp(tTop + (tBase - tTop) * (topStyle === 'bandeau' ? 0.36 : 0.44), tTop + 0.14, tApex - 0.05);

  const rTop = evalSideTorsoAtT(tTop, chestX, hipX, shoulderY, waistY, prof, s);
  const topFrontX = rTop.frontX;
  const topBackX = rTop.backX;
  const topY = rTop.y + vBounce * 0.15;

  const rCut = evalSideTorsoAtT(tCut, chestX, hipX, shoulderY, waistY, prof, s);
  const cutFrontX = rCut.frontX;
  const cutBackX = rCut.backX;
  const cutY = rCut.y + vBounce * 0.45;

  const rApex = evalSideTorsoAtT(tApex, chestX, hipX, shoulderY, waistY, prof, s);
  const midFrontX = rApex.frontX;
  const midBackX = rApex.backX;
  const apexY = rApex.y + vBounce * 0.35;

  const rBase = evalSideTorsoAtT(tBase, chestX, hipX, shoulderY, waistY, prof, s);
  const baseFrontX = rBase.frontX;
  const baseBackX = rBase.backX;
  const baseY = rBase.y + vBounce * 0.28;

  const dropH = Math.max(0.08 * s, baseY - topY);
  // Rigid-ribcage-stabilized forward breast projection so the teardrop keeps lush, rounded proportions
  // even at peak hips-forward K-pop sway where `baseFrontX > topFrontX` (v313)!
  const proj = prof.bust * (0.10 + 0.25 * Math.pow(cs, 1.08)) * (1 - stretch * 0.16) * s;
  const chestRefX = Math.max(midFrontX, baseFrontX + 0.012 * s);
  const apexX = chestRefX + proj + hLag;
  const cupSpan = Math.max(0.075 * s, apexX - chestRefX);
  const topX = Math.max(topFrontX - 0.018 * s, chestRefX - 0.048 * s);
  const baseX = Math.min(baseFrontX - 0.022 * s, apexX - cupSpan * 0.94);
  const backFarX = Math.min(baseBackX, cutBackX, topBackX) - 0.14 * s;
  const hipYEst = waistY + (waistY - shoulderY) * 0.92;

  // Upper teardrop slope control points (shared with `evalUpperSlope` so triangle/wrap cup peaks sit 100% ON the skin!)
  // Smooth rounded teardrop apex (zero flat vertical front wall even when hips push forward in K-pop sway, v313!)
  const uCp1x = topX + (apexX - topX) * 0.22;
  const uCp1y = topY + dropH * 0.28;
  const uCp2x = apexX - cupSpan * 0.14;
  const uCp2y = apexY - dropH * 0.22;
  const evalUpperSlopeX = (u) => {
    const m = 1 - u;
    return m * m * m * topX + 3 * m * m * u * uCp1x + 3 * m * u * u * uCp2x + u * u * u * apexX;
  };
  const evalUpperSlopeY = (u) => {
    const m = 1 - u;
    return m * m * m * topY + 3 * m * m * u * uCp1y + 3 * m * u * u * uCp2y + u * u * u * apexY;
  };

  // Trace C1-continuous anatomical teardrop breast welded smoothly into the sloping chest wall!
  const addTeardropSubpath = () => {
    ctx.moveTo(topX, topY);
    ctx.bezierCurveTo(
      uCp1x, uCp1y,
      uCp2x, uCp2y,
      apexX, apexY
    );
    ctx.bezierCurveTo(
      apexX - cupSpan * 0.03, apexY + dropH * 0.28,
      baseX + (apexX - baseX) * 0.50, baseY + 0.020 * s,
      baseX, baseY
    );
    ctx.quadraticCurveTo(Math.min(midFrontX, baseX) - 0.045 * s, (topY + baseY) * 0.5, topX, topY);
    ctx.closePath();
  };
  const traceTeardrop = () => {
    ctx.beginPath();
    addTeardropSubpath();
  };
  const clipSideBodyAndBust = () => {
    traceSideCurvyTorso(ctx, shoulderY, waistY, hipYEst, prof, s, chestX, hipX, bbx, bby, 0, 0);
    addTeardropSubpath();
    ctx.clip?.();
  };
  const drawSoftCupShading = () => {
    if (s < 18) return;
    // Delicate upper-slope satin sheen + soft lower-cup roundness shadow (zero bright polka-dots or pale blobs!)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(midFrontX + cupSpan * 0.44, apexY - dropH * 0.14, Math.max(1.2, cupSpan * 0.26), dropH * 0.08, 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.10)';
    ctx.beginPath();
    ctx.ellipse(baseFrontX + cupSpan * 0.34, baseY - 0.008 * s, Math.max(1.2, cupSpan * 0.36), dropH * 0.06, -0.10, 0, Math.PI * 2);
    ctx.fill();
  };

  // Soft warm underbust ribcage shadow tucked cleanly beneath the inframammary crease
  if (s >= 14) {
    ctx.fillStyle = isWetsuit ? 'rgba(2, 6, 23, 0.20)' : 'rgba(82, 38, 18, 0.16)';
    ctx.beginPath();
    ctx.ellipse(baseFrontX + cupSpan * 0.30, baseY + 0.011 * s, cupSpan * 0.44, Math.max(1.1, 0.017 * s), 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Always lay down the smooth anatomical skin breast welded seamlessly to the chest wall first!
  ctx.fillStyle = isWetsuit ? fillCol : skinCol;
  traceTeardrop();
  ctx.fill();

  if (isWetsuit) {
    if (rimCol && s >= 16) {
      ctx.save();
      traceTeardrop();
      ctx.clip?.();
      drawSoftCupShading();
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.9, 0.020 * s);
      ctx.beginPath();
      ctx.moveTo(topFrontX - 0.01 * s, topY + dropH * 0.16);
      ctx.quadraticCurveTo(midFrontX + cupSpan * 0.56, apexY - dropH * 0.06, baseFrontX + cupSpan * 0.40, baseY - 0.01 * s);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // 2. Render each of the 6 Side-View Bathing Suit Tops cleanly inside the UNIFIED `torso ∪ breast` silhouette
  //    (eliminating glued-on bubble seams while sculpting true anatomical armholes, curved necklines & cradles!)
  const sideNeckEdge = evalNeckEdgesAtT(0.32, neckX, chestX, headY, shoulderY, s, false);
  const sideNeckBackX = sideNeckEdge.leftX - 0.002 * s;
  const sideNeckFrontX = sideNeckEdge.rightX;
  const napeY = sideNeckEdge.y;
  const rSh = evalSideTorsoAtT(0.02, chestX, hipX, shoulderY, waistY, prof, s);

  if (topStyle === 'plunge-onepiece') {
    // UNIFIED sculpted open-side & low scooped-back monokini (matching Back view's open back, ZERO bubble seam!)
    ctx.save();
    clipSideBodyAndBust();
    const strapFrontX = rSh.frontX + 0.014 * s;
    const strapBackX = chestX + 0.004 * s;
    const armLowX = midFrontX - 0.032 * s;
    const armLowY = baseY - 0.028 * s;
    const scoopBackY = baseY + 0.008 * s;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    // Front shoulder strap sweeping cleanly down into curved side-bust armhole -> low scooped back!
    ctx.moveTo(strapBackX, shoulderY - 0.03 * s);
    ctx.lineTo(strapFrontX + 0.06 * s, shoulderY - 0.03 * s);
    ctx.lineTo(apexX + 0.24 * s, topY - 0.04 * s);
    ctx.lineTo(apexX + 0.24 * s, waistY + 0.14 * s);
    ctx.lineTo(backFarX, waistY + 0.14 * s);
    ctx.lineTo(backFarX, scoopBackY);
    // Low scooped open-back curves smoothly forward under the arm, rising gently to cradle the outer breast!
    ctx.quadraticCurveTo((baseBackX + armLowX) * 0.5, scoopBackY + 0.012 * s, armLowX, armLowY);
    ctx.bezierCurveTo(
      midFrontX + cupSpan * 0.12, apexY - dropH * 0.18,
      strapBackX + 0.032 * s, topY + dropH * 0.08,
      strapBackX, shoulderY - 0.03 * s
    );
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, backFarX, shoulderY, (apexX + 0.08 * s) - backFarX, (waistY - shoulderY) + 0.12 * s, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawSoftCupShading();
    // Crisp subtle fabric binding shadow along the sculpted open-side armhole & scooped back!
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.75, 0.015 * s);
      ctx.beginPath();
      ctx.moveTo(backFarX, scoopBackY);
      ctx.quadraticCurveTo((baseBackX + armLowX) * 0.5, scoopBackY + 0.012 * s, armLowX, armLowY);
      ctx.bezierCurveTo(
        midFrontX + cupSpan * 0.12, apexY - dropH * 0.18,
        strapBackX + 0.032 * s, topY + dropH * 0.08,
        strapBackX, shoulderY - 0.01 * s
      );
      ctx.stroke();
    }
    ctx.restore();
  } else if (topStyle === 'sporty-crop') {
    // UNIFIED athletic racerback surf crop-top: sleek tapered shoulder strap, curved armhole, ZERO bubble seam!
    ctx.save();
    clipSideBodyAndBust();
    const neckBackX = chestX - prof.sh * 0.26 * s;
    const armDipX = (cutBackX + cutFrontX) * 0.46;
    const armDipY = cutY + 0.035 * s;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(neckBackX, shoulderY - 0.03 * s);
    ctx.lineTo(rSh.frontX + 0.06 * s, shoulderY - 0.03 * s);
    ctx.lineTo(apexX + 0.24 * s, topY - 0.04 * s);
    ctx.lineTo(apexX + 0.24 * s, baseY + 0.026 * s);
    ctx.lineTo(baseFrontX + 0.006 * s, baseY + 0.022 * s);
    ctx.lineTo(baseX, baseY + 0.002 * s);
    ctx.lineTo(backFarX, baseY + 0.016 * s);
    // Clean curved racerback armhole tapering inward toward the upper back shoulder!
    ctx.lineTo(backFarX, cutY + 0.016 * s);
    ctx.quadraticCurveTo(armDipX, armDipY, neckBackX, shoulderY - 0.03 * s);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, backFarX, shoulderY, (apexX + 0.08 * s) - backFarX, (waistY - shoulderY) + 0.12 * s, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawSoftCupShading();
    // Slim 0.018*s contoured elastic underband hugging seamlessly from curved spine all the way under the breast!
    ctx.fillStyle = rimCol || '#ffffff';
    ctx.beginPath();
    ctx.moveTo(backFarX, baseY - 0.012 * s);
    ctx.quadraticCurveTo((baseBackX + baseFrontX) * 0.5, baseY - 0.008 * s, baseFrontX + cupSpan * 0.24, baseY - 0.009 * s);
    ctx.quadraticCurveTo(baseFrontX + cupSpan * 0.52, baseY - 0.006 * s, apexX + 0.06 * s, baseY - 0.026 * s);
    ctx.lineTo(apexX + 0.06 * s, baseY + 0.024 * s);
    ctx.lineTo(backFarX, baseY + 0.010 * s);
    ctx.closePath();
    ctx.fill();
    // Subtle underband skin-compression shadow tucked cleanly BELOW the bright contrast band
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.75, 0.014 * s);
      ctx.beginPath();
      ctx.moveTo(backFarX, baseY + 0.014 * s);
      ctx.quadraticCurveTo((baseBackX + baseFrontX) * 0.5, baseY + 0.016 * s, baseFrontX + cupSpan * 0.42, baseY + 0.018 * s);
      ctx.stroke();
    }
    ctx.restore();
  } else if (topStyle === 'bandeau') {
    // UNIFIED strapless sweetheart bandeau curving gracefully UP over the breast swell (ZERO flat ruler plank!)
    ctx.save();
    clipSideBodyAndBust();
    const ribMidX = (cutBackX + cutFrontX) * 0.52;
    const topBackY = cutY + 0.018 * s;
    const topSwellY = cutY - 0.016 * s;
    const topFrontY = apexY - dropH * 0.26;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(backFarX, topBackY);
    ctx.bezierCurveTo(ribMidX, topBackY + 0.004 * s, cutFrontX + cupSpan * 0.14, topSwellY, apexX + 0.24 * s, topFrontY);
    ctx.lineTo(apexX + 0.24 * s, baseY + 0.026 * s);
    ctx.lineTo(baseFrontX + 0.006 * s, baseY + 0.022 * s);
    ctx.lineTo(baseX, baseY + 0.001 * s);
    ctx.quadraticCurveTo((baseBackX + baseFrontX) * 0.5, baseY + 0.006 * s, backFarX, baseY - 0.002 * s);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, backFarX, shoulderY, (apexX + 0.08 * s) - backFarX, (waistY - shoulderY) + 0.12 * s, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawSoftCupShading();
    // Delicate slim curved top neckline piping + snug underbust seam!
    if (rimCol && s >= 15) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.75, 0.013 * s);
      ctx.beginPath();
      ctx.moveTo(backFarX, topBackY + 0.003 * s);
      ctx.bezierCurveTo(ribMidX, topBackY + 0.007 * s, cutFrontX + cupSpan * 0.14, topSwellY + 0.003 * s, apexX + 0.06 * s, topFrontY + 0.003 * s);
      ctx.stroke();
    }
    if (s >= 17) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.7, 0.014 * s);
      ctx.beginPath();
      ctx.moveTo(backFarX, topBackY - 0.005 * s);
      ctx.bezierCurveTo(ribMidX, topBackY - 0.001 * s, cutFrontX + cupSpan * 0.14, topSwellY - 0.005 * s, apexX + 0.04 * s, topFrontY - 0.004 * s);
      ctx.moveTo(backFarX, baseY + 0.003 * s);
      ctx.quadraticCurveTo((baseBackX + baseFrontX) * 0.5, baseY + 0.011 * s, baseFrontX + cupSpan * 0.42, baseY + 0.016 * s);
      ctx.stroke();
    }
    ctx.restore();
  } else if (topStyle === 'balconette') {
    // Structured push-up balconette demi-cup: lush bare upper swell + curved side wing + slim contoured underwire!
    const wingX = midFrontX - 0.016 * s;
    const strapAttachX = midFrontX + cupSpan * 0.10;
    const strapAttachY = cutY + 0.004 * s;
    const bandBackTop = baseY - 0.040 * s;
    const bandBackBot = baseY - 0.006 * s;
    const ribMidX = (baseBackX + wingX) * 0.5;

    ctx.save();
    clipSideBodyAndBust();
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(backFarX, bandBackTop);
    ctx.quadraticCurveTo(ribMidX, bandBackTop + 0.004 * s, wingX, strapAttachY + 0.012 * s);
    ctx.quadraticCurveTo(midFrontX + cupSpan * 0.44, cutY - 0.018 * s, apexX + 0.24 * s, apexY - dropH * 0.16);
    ctx.lineTo(apexX + 0.24 * s, baseY + 0.026 * s);
    ctx.lineTo(baseFrontX + 0.006 * s, baseY + 0.022 * s);
    ctx.lineTo(baseX, baseY + 0.001 * s);
    ctx.quadraticCurveTo(ribMidX, bandBackBot + 0.004 * s, backFarX, bandBackBot);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, backFarX, shoulderY, (apexX + 0.08 * s) - backFarX, (waistY - shoulderY) + 0.12 * s, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawSoftCupShading();
    // Delicate contrast top demi-cup edge + ultra-slim curved underwire cradling the entire lower breast curve!
    if (rimCol && s >= 15) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.75, 0.013 * s);
      ctx.beginPath();
      ctx.moveTo(wingX, strapAttachY + 0.012 * s);
      ctx.quadraticCurveTo(midFrontX + cupSpan * 0.44, cutY - 0.018 * s, apexX + 0.04 * s, apexY - dropH * 0.16);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.7, 0.012 * s);
      ctx.beginPath();
      ctx.moveTo(backFarX, bandBackBot - 0.002 * s);
      ctx.quadraticCurveTo(ribMidX, bandBackBot + 0.004 * s, baseFrontX + cupSpan * 0.34, baseY + 0.010 * s);
      ctx.quadraticCurveTo(apexX - cupSpan * 0.08, apexY + dropH * 0.30, apexX + 0.04 * s, apexY + dropH * 0.12);
      ctx.stroke();
    }
    ctx.restore();

    // Tailored nearly-vertical arched shoulder strap locked to exact upper shoulder contour (v312)!
    const shCrestX = chestX * 0.68 + topFrontX * 0.32;
    const drawSideBalc = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(strapAttachX, strapAttachY + 0.008 * s);
      ctx.quadraticCurveTo(strapAttachX * 0.55 + shCrestX * 0.45, (shoulderY + strapAttachY) * 0.5, shCrestX, shoulderY - 0.004 * s);
      ctx.stroke();
    };
    if (s >= 18) drawSideBalc('rgba(72, 28, 14, 0.20)', Math.max(1.1, 0.026 * s));
    drawSideBalc(fillCol, Math.max(0.85, 0.019 * s));

    // Tiny sleek back clasp on spine silhouette
    if (s >= 18) {
      ctx.fillStyle = rimCol || fillCol;
      ctx.beginPath();
      ctx.roundRect(baseBackX - 0.006 * s, (bandBackTop + bandBackBot) * 0.5 - 0.012 * s, 0.016 * s, 0.024 * s, 0.005 * s);
      ctx.fill();
    }
  } else {
    // 'triangle-halter' vs 'wrap-crisscross': cup peak sits 100% ON the exact upper breast teardrop curve (v313)!
    // Diagonal outer cup edge sweeps cleanly backward & downward from peak regardless of hips-forward/hips-back sway!
    const isWrap = topStyle === 'wrap-crisscross';
    const uPeak = isWrap ? 0.30 : 0.24;
    const peakX = evalUpperSlopeX(uPeak);
    const peakY = evalUpperSlopeY(uPeak);
    const bandBackTop = baseY - (isWrap ? 0.032 : 0.024) * s;
    const bandBackBot = baseY - 0.003 * s;
    const ribMidX = (baseBackX + baseFrontX) * 0.5;
    // Guarantee backward-sweeping diagonal wing even when hips push forward (`baseFrontX > topFrontX`)!
    const bandJoinX = Math.min(baseFrontX - (isWrap ? 0.036 : 0.018) * s, peakX - (isWrap ? 0.030 : 0.018) * s);
    const outerWingX = (peakX + bandJoinX) * 0.5 - (isWrap ? 0.016 : 0.004) * s;
    const outerWingY = (peakY + bandBackTop) * 0.56;
    const cupSweepMidX = (peakX + outerWingX) * 0.5 + (isWrap ? 0.004 : 0.010) * s;
    const cupSweepMidY = (peakY + outerWingY) * 0.52;

    ctx.save();
    clipSideBodyAndBust();
    // Single unbroken silhouette: taut back band sweeping up into the outer cup wing, then enclosing 100%
    // of the front & lower teardrop breast outside the clip path while returning strictly along the underbust
    // crease so ZERO bare boob pokes in front AND ZERO fabric bleeds onto the stomach (v315)!
    const frontFarX = apexX + 0.26 * s;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(backFarX, bandBackTop);
    ctx.quadraticCurveTo(ribMidX, bandBackTop + 0.004 * s, bandJoinX, bandBackTop - 0.004 * s);
    ctx.bezierCurveTo(
      outerWingX, outerWingY + 0.010 * s,
      cupSweepMidX, cupSweepMidY,
      peakX, peakY
    );
    ctx.lineTo(frontFarX, peakY);
    ctx.lineTo(frontFarX, baseY + 0.026 * s);
    ctx.lineTo(baseFrontX + 0.006 * s, baseY + 0.022 * s);
    ctx.lineTo(baseX, baseY + 0.001 * s);
    ctx.quadraticCurveTo(ribMidX, bandBackBot + 0.004 * s, backFarX, bandBackBot);
    ctx.closePath();
    ctx.fill();
    if (swimPattern && swimPattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, backFarX, peakY - 0.02 * s, (apexX + 0.08 * s) - backFarX, (baseY - peakY) + 0.06 * s, swimPattern, fillCol, rimCol, s);
      ctx.restore();
    }
    drawSoftCupShading();

    // Subtle bare upper-lateral side-boob contour shadow tucked right beside the diagonal cup edge!
    if (s >= 18) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.7, 0.014 * s);
      ctx.beginPath();
      ctx.moveTo(peakX - 0.005 * s, peakY + 0.005 * s);
      ctx.bezierCurveTo(
        cupSweepMidX - 0.007 * s, cupSweepMidY,
        outerWingX - 0.007 * s, outerWingY + 0.010 * s,
        bandJoinX - 0.005 * s, bandBackTop - 0.004 * s
      );
      ctx.stroke();
    }

    // Ultra-slim accent piping hugging the curved diagonal cup edge (halter) & continuous curved underbust band!
    if (rimCol && s >= 15) {
      ctx.strokeStyle = rimCol;
      if (!isWrap) {
        ctx.lineWidth = Math.max(0.7, 0.012 * s);
        ctx.beginPath();
        ctx.moveTo(peakX, peakY);
        ctx.bezierCurveTo(
          cupSweepMidX, cupSweepMidY,
          outerWingX, outerWingY + 0.010 * s,
          bandJoinX, bandBackTop - 0.004 * s
        );
        ctx.stroke();
      }
      ctx.lineWidth = Math.max(0.7, (isWrap ? 0.014 : 0.011) * s);
      ctx.beginPath();
      ctx.moveTo(backFarX, bandBackBot - 0.002 * s);
      ctx.quadraticCurveTo(ribMidX, bandBackBot + 0.003 * s, baseX + (apexX - baseX) * 0.44, baseY + 0.010 * s);
      ctx.quadraticCurveTo(apexX - cupSpan * 0.08, apexY + dropH * 0.30, apexX + 0.04 * s, apexY + dropH * 0.12);
      ctx.stroke();
    }
    ctx.restore();

    // Curved halter / crisscross neck strap hugging strictly inside chest/collarbone contour -> EXACT outside back edge of neck (v313)!
    const strapCol = isWrap ? fillCol : (rimCol || fillCol);
    const strapStartX = peakX - 0.012 * s;
    const strapStartY = peakY + 0.008 * s;
    const cp1x = Math.min(strapStartX, rSh.frontX - 0.010 * s);
    const cp1y = (strapStartY + shoulderY) * 0.50;
    const cp2x = sideNeckEdge.centerX + 0.006 * s;
    const cp2y = shoulderY - 0.004 * s;
    const drawSideHalter = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(strapStartX, strapStartY);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, sideNeckBackX, napeY);
      ctx.stroke();
    };
    if (s >= 18) drawSideHalter('rgba(72, 28, 14, 0.20)', Math.max(1.1, 0.025 * s));
    drawSideHalter(strapCol, Math.max(0.85, 0.018 * s));
    // Crisp tiny nape tie knot seated right ON the outside back edge of the neck!
    if (s >= 18) {
      ctx.fillStyle = strapCol;
      ctx.beginPath();
      ctx.arc(sideNeckBackX, napeY, Math.max(1.0, 0.015 * s), 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate back tie knot & curved dynamic trailing ribbons reacting live to bounce sway (v312)!
    if (s >= 18) {
      const knotX = baseBackX + 0.004 * s;
      const knotY = (bandBackTop + bandBackBot) * 0.5;
      const ribLagX = clamp(bbx * 0.85, -0.042 * s, 0.042 * s);
      const ribLagY = clamp(bby * 0.45, -0.020 * s, 0.028 * s);
      ctx.fillStyle = rimCol || fillCol;
      ctx.beginPath();
      ctx.arc(knotX, knotY, Math.max(1.1, 0.017 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rimCol || fillCol;
      ctx.lineWidth = Math.max(0.7, 0.013 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(knotX, knotY);
      ctx.quadraticCurveTo(knotX - 0.014 * s + ribLagX * 0.45, knotY + 0.028 * s, knotX - 0.024 * s + ribLagX, knotY + 0.056 * s + ribLagY);
      ctx.moveTo(knotX, knotY);
      ctx.quadraticCurveTo(knotX - 0.005 * s + ribLagX * 0.45, knotY + 0.032 * s, knotX - 0.010 * s + ribLagX * 0.85, knotY + 0.062 * s + ribLagY);
      ctx.stroke();
    }
  }

  // 3. Crisp anatomical underbust inframammary tuck crease hugging the exact lower breast curve
  if (s >= 16) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = Math.max(0.75, 0.016 * s);
    ctx.beginPath();
    ctx.moveTo(apexX - cupSpan * 0.02, apexY + dropH * 0.14);
    ctx.bezierCurveTo(
      apexX - cupSpan * 0.02, apexY + dropH * 0.36,
      baseFrontX + cupSpan * 0.44, baseY + 0.020 * s,
      baseX + 0.01 * s, baseY
    );
    ctx.stroke();
  }
}

/**
 * Draw sculpted tight-fit backward-projecting side-profile glutes (-x) blended cleanly into the hip S-curve!
 */
function drawSideBouncingGlutes(ctx, hipX, hipY, prof, s, gbx, gby, fillCol, shadeCol = null, isFabric = false) {
  const gs = prof.gluteScale || 1.0;
  const stretch = clamp((gby / Math.max(1, s)) * 2.4, -0.16, 0.18);
  const rx = prof.hip * 0.50 * (0.72 + gs * 0.28) * (1 - stretch * 0.22) * s;
  const ry = 0.130 * (0.72 + gs * 0.28) * (1 + stretch) * s;
  const cx = hipX - prof.hip * 0.24 * s + gbx * 0.68;
  const cy = hipY + 0.022 * s + gby * 0.68;

  ctx.fillStyle = fillCol;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, -0.14 + gbx / (s * 2.4), 0, Math.PI * 2);
  ctx.fill();
  if (s >= 18) {
    ctx.fillStyle = isFabric ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 246, 236, 0.13)';
    ctx.beginPath();
    ctx.ellipse(
      cx - rx * 0.16,
      isFabric ? cy - ry * 0.24 : cy + ry * 0.28,
      rx * 0.36,
      ry * 0.22,
      -0.22,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  if (s >= 16) {
    // Hairline infragluteal lower-butt tuck crease where round glute meets back of thigh!
    ctx.strokeStyle = isFabric ? 'rgba(15, 23, 42, 0.20)' : 'rgba(72, 28, 14, 0.22)';
    ctx.lineWidth = Math.max(0.55, 0.010 * s);
    ctx.beginPath();
    ctx.arc(cx, cy + ry * 0.04, rx * 0.88, Math.PI * 0.42, Math.PI * 0.96);
    ctx.stroke();
  }
}

const _backBoobGeom = {
  ribCx: 0, buY: 0, sideRx: 0, sideRy: 0,
  sideRxL: 0, sideRyL: 0, sideRxR: 0, sideRyR: 0,
  outOff: 0, lx: 0, ly: 0, rx: 0, ry: 0,
};

/**
 * Shared exact outer side-boob ellipse geometry for Female Back View so bare outer breast curves
 * AND body-hugging back swimwear straps/cradles lock together with 0.0px mismatch across every
 * coupled L/R bounce frame (v307)!
 */
function getBackSideBoobGeom(chestX, hipX, shoulderY, waistY, prof, s, bbx, bby, bTilt, bustScale = 1.0, indep = null, shTilt = 0) {
  const cs = Math.min(1.25, (prof.cupScale || 0.92) * (bustScale || 1.0));
  const baseTilt = clamp(bTilt * 0.55, -0.020 * s, 0.020 * s);
  const rawLx = indep ? indep.bLx : bbx;
  const rawLy = indep ? indep.bLy : (bby + baseTilt);
  const rawRx = indep ? indep.bRx : bbx;
  const rawRy = indep ? indep.bRy : (bby - baseTilt);
  // Unified vertical bust bounce & shoulder-tilt follow matching Front & Side views 1:1 (v311)!
  const vBounceL = evalUnifiedBustBounceDy(rawLy, s);
  const vBounceR = evalUnifiedBustBounceDy(rawRy, s);
  const hLagL = clamp(rawLx * 0.20, -0.014 * s, 0.014 * s);
  const hLagR = clamp(rawRx * 0.20, -0.014 * s, 0.014 * s);
  const torsoH = Math.max(0.18 * s, waistY - shoulderY);
  const baseRibCx = chestX + (hipX - chestX) * 0.22;
  const ribCx = baseRibCx + (hLagL + hLagR) * 0.5;
  // Natural anatomical lower-chest height matching Front View bust drop, pulled closer inward onto the ribcage (v310)!
  const buYBase = shoulderY + torsoH * 0.58;
  const baseSideRx = prof.bust * (0.245 + 0.072 * cs) * s;
  const baseSideRy = torsoH * (0.215 + 0.056 * cs);
  const stL = evalUnifiedBustStretch(vBounceL, s);
  const stR = evalUnifiedBustStretch(vBounceR, s);
  const sideRxL = baseSideRx * (1 - stL * 0.18);
  const sideRyL = baseSideRy * (1 + stL);
  const sideRxR = baseSideRx * (1 - stR * 0.18);
  const sideRyR = baseSideRy * (1 + stR);
  // Closer anatomical spacing so inner half sits firmly inside the upper torso while outer teardrop curve swells cleanly!
  const outOff = prof.bust * (0.55 + 0.046 * cs) * s;
  const ly = Math.min(waistY - sideRyL * 0.34, buYBase + vBounceL - shTilt * 0.42);
  const ry = Math.min(waistY - sideRyR * 0.34, buYBase + vBounceR + shTilt * 0.42);
  const buY = (ly + ry) * 0.5;
  _backBoobGeom.ribCx = ribCx;
  _backBoobGeom.buY = buY;
  _backBoobGeom.sideRx = (sideRxL + sideRxR) * 0.5;
  _backBoobGeom.sideRy = (sideRyL + sideRyR) * 0.5;
  _backBoobGeom.sideRxL = sideRxL;
  _backBoobGeom.sideRyL = sideRyL;
  _backBoobGeom.sideRxR = sideRxR;
  _backBoobGeom.sideRyR = sideRyR;
  _backBoobGeom.outOff = outOff;
  _backBoobGeom.lx = baseRibCx - outOff + hLagL;
  _backBoobGeom.ly = ly;
  _backBoobGeom.rx = baseRibCx + outOff + hLagR;
  _backBoobGeom.ry = ry;
  return _backBoobGeom;
}

/**
 * Draw natural lateral side-boob skin contours + lower-outer swimsuit cradle in Female Back View (v304/v307/v310/v311)!
 * Uses a smooth teardrop silhouette anchored directly into the upper torso/underarm so the breasts sit
 * closer together and blend continuously out of the upper torso with ZERO detached side-bump pinch!
 * Rendered BEFORE Pass-1 arms so ALL arms stay anatomically in front of the boobs when facing away.
 */
function drawBackViewSideBoob(ctx, chestX, hipX, shoulderY, waistY, prof, s, bbx, bby, bTilt, skin, skinShade, swim, topStyle, bustScale = 1.0, indep = null, shTilt = 0) {
  const g = getBackSideBoobGeom(chestX, hipX, shoulderY, waistY, prof, s, bbx, bby, bTilt, bustScale, indep, shTilt);
  const isBandeau = topStyle === 'bandeau';
  const isCrop = topStyle === 'sporty-crop';
  const isOnePiece = topStyle === 'plunge-onepiece';
  const torsoH = Math.max(0.18 * s, waistY - shoulderY);

  // Helper: trace a smooth C1-continuous teardrop outer-breast silhouette connected seamlessly to the upper torso!
  const traceConnectedSideBoob = (side, bx, by, sRx, sRy, pad = 1.0) => {
    const rX = sRx * pad;
    const rY = sRy * pad;
    const attachY = shoulderY + torsoH * 0.25 + side * shTilt * 0.35;
    const topAttachX = g.ribCx + side * prof.bust * 0.66 * s;
    const botAttachX = g.ribCx + side * prof.waist * 0.50 * s;
    const outerApexX = bx + side * rX * 1.02;
    const outerApexY = by + rY * 0.14;
    const botY = by + rY * 1.02;

    ctx.beginPath();
    ctx.moveTo(topAttachX, attachY);
    // Smooth slope downward & outward from upper torso/underarm into the fuller lower-outer breast curve
    ctx.bezierCurveTo(
      topAttachX + side * rX * 0.42, attachY + (outerApexY - attachY) * 0.36,
      outerApexX + side * rX * 0.08, outerApexY - rY * 0.48,
      outerApexX, outerApexY
    );
    // Full rounded lower-hanging breast bottom tucking cleanly back into the lower ribcage
    ctx.bezierCurveTo(
      outerApexX - side * rX * 0.04, botY + rY * 0.04,
      bx + side * rX * 0.20, botY + rY * 0.08,
      botAttachX, by + rY * 0.84
    );
    ctx.lineTo(g.ribCx + side * prof.waist * 0.28 * s, attachY);
    ctx.closePath();
  };

  for (const side of [-1, 1]) {
    const bx = side < 0 ? g.lx : g.rx;
    const by = side < 0 ? g.ly : g.ry;
    const sRx = side < 0 ? g.sideRxL : g.sideRxR;
    const sRy = side < 0 ? g.sideRyL : g.sideRyR;
    const attachY = shoulderY + torsoH * 0.25 + side * shTilt * 0.35;

    // 1. Bare upper-torso-connected side-boob skin swell
    ctx.fillStyle = skin;
    traceConnectedSideBoob(side, bx, by, sRx, sRy, 1.0);
    ctx.fill();

    // 2. Fitted lower-outer swimsuit cup cradle clipped strictly onto the connected side-boob silhouette!
    ctx.save();
    traceConnectedSideBoob(side, bx, by, sRx, sRy, 1.02);
    ctx.clip?.();
    const topFrac = isCrop ? -0.34 : isBandeau ? -0.26 : isOnePiece ? 0.06 : -0.04;
    const cradleTopY = by + sRy * topFrac;
    ctx.fillStyle = swim.primary;
    ctx.fillRect(bx - sRx * 1.65, cradleTopY, sRx * 3.3, sRy * 2.0);

    // Matching contrast underband / trim hugging the curved lower-outer cup bottom!
    const topAttachX = g.ribCx + side * prof.bust * 0.66 * s;
    const botAttachX = g.ribCx + side * prof.waist * 0.50 * s;
    const outerApexX = bx + side * sRx * 1.02;
    const outerApexY = by + sRy * 0.14;
    const botY = by + sRy * 1.02;

    if (!isOnePiece && swim.accent && s >= 15) {
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.75, 0.013 * s);
      ctx.beginPath();
      ctx.moveTo(outerApexX, outerApexY + sRy * 0.04);
      ctx.bezierCurveTo(
        outerApexX - side * sRx * 0.04, botY - sRy * 0.02,
        bx + side * sRx * 0.20, botY + sRy * 0.02,
        botAttachX, by + sRy * 0.80
      );
      ctx.stroke();
      if (isBandeau) {
        ctx.beginPath();
        ctx.moveTo(bx - sRx * 1.45, cradleTopY + 0.004 * s);
        ctx.lineTo(bx + sRx * 1.45, cradleTopY + 0.004 * s);
        ctx.stroke();
      }
    }
    // Delicate thin seam where the top fabric grips the bare upper-outer side-boob
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(bx - sRx * 1.45, cradleTopY);
      ctx.lineTo(bx + sRx * 1.45, cradleTopY);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Crisp hairline outer contour outline tracing BOTH the connected upper-slope skin curve AND lower cup curve!
    if (s >= 15) {
      const topAttachX = g.ribCx + side * prof.bust * 0.66 * s;
      const botAttachX = g.ribCx + side * prof.waist * 0.50 * s;
      const outerApexX = bx + side * sRx * 1.01;
      const outerApexY = by + sRy * 0.14;
      const botY = by + sRy * 1.01;

      // Delicate skin-edge contour sloping down from upper torso into the outer breast apex
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.55, 0.0095 * s);
      ctx.beginPath();
      ctx.moveTo(topAttachX, attachY);
      ctx.bezierCurveTo(
        topAttachX + side * sRx * 0.42, attachY + (outerApexY - attachY) * 0.36,
        outerApexX + side * sRx * 0.08, outerApexY - sRy * 0.48,
        outerApexX, outerApexY
      );
      ctx.stroke();

      // Crisp thin swimsuit-cup contour outline wrapping the lower-hanging breast silhouette into the ribcage
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(outerApexX, outerApexY);
      ctx.bezierCurveTo(
        outerApexX - side * sRx * 0.04, botY + sRy * 0.04,
        bx + side * sRx * 0.20, botY + sRy * 0.08,
        botAttachX, by + sRy * 0.84
      );
      ctx.stroke();
    }
  }
}

/**
 * Draw body-hugging Female Back View swimsuit top (v299/v307)!
 * Clips strictly to `traceCurvyTorso` so the contoured back band joins the outer side-boob cradles
 * seamlessly at the ribcage edge while NEVER painting over forward-reaching Pass-1 arms!
 */
function drawFittedFemaleBackTop(
  ctx,
  chestX,
  hipX,
  shoulderY,
  waistY,
  hipY,
  prof,
  s,
  bbx,
  bby,
  bTilt,
  gbx,
  gby,
  gTilt,
  shTilt,
  swim,
  skin,
  topStyle,
  bustScale = 1.0,
  isOnePiece = false,
  neckX = chestX,
  headY = shoulderY - 0.25 * s,
  indep = null
) {
  const g = getBackSideBoobGeom(chestX, hipX, shoulderY, waistY, prof, s, bbx, bby, bTilt, bustScale, indep, shTilt);
  const { ribCx, buY, sideRx, sideRy, sideRxL, sideRyL, sideRxR, sideRyR, lx, ly, rx, ry } = g;
  const outerL = lx - sideRxL - 0.06 * s;
  const outerR = rx + sideRxR + 0.06 * s;
  const cradleY_L = ly + sideRyL * 0.18;
  const cradleY_R = ry + sideRyR * 0.18;
  const bandCenterY = buY + sideRy * 0.24;

  // Clip strictly to the back torso so forward-reaching Pass-1 arms stay cleanly in front of the side-boobs!
  const clipBackBodyAndBust = () => {
    traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, 0, 0, gbx, gby, shTilt);
    ctx.clip?.();
  };

  if (isOnePiece) {
    // Tight scooped-back cheeky high-cut monokini hugging both the ribcage & outer lower breast cradles!
    // Shaped armhole edges curve inward over shoulder blades & sweep outward under both side-boobs
    // (exposing smooth upper-outer side-boob cleanly with ZERO polka-dot holes!).
    const bhx = hipX + gbx * 0.80;
    const bhy = hipY + gby * 0.80;
    const eCrest = evalFrontHipEdgeAtT(0.44, chestX, hipX, waistY, hipY, prof, s, gbx, gby);
    const strapOut = prof.sh * 0.72 * s;

    ctx.save();
    clipBackBodyAndBust();
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.moveTo(chestX - strapOut, shoulderY + 0.02 * s - shTilt);
    ctx.lineTo(chestX + strapOut, shoulderY + 0.02 * s + shTilt);
    // Right sculpted open armhole sweeping smoothly down & out to cradle the lower-outer right side-boob!
    ctx.quadraticCurveTo(chestX + prof.bust * 0.66 * s, ry - sideRy * 0.12, outerR, ry + sideRy * 0.14);
    ctx.lineTo(outerR, ry + sideRy * 1.18);
    ctx.lineTo(eCrest.rightX + 0.06 * s, eCrest.y);
    ctx.quadraticCurveTo(eCrest.rightX - eCrest.halfW * 0.42, bhy + 0.036 * s - gTilt * 0.4, bhx, hipY + 0.155 * s + gby * 0.6);
    ctx.quadraticCurveTo(eCrest.leftX + eCrest.halfW * 0.42, bhy + 0.036 * s + gTilt * 0.4, eCrest.leftX - 0.06 * s, eCrest.y);
    ctx.lineTo(outerL, ly + sideRy * 1.18);
    ctx.lineTo(outerL, ly + sideRy * 0.14);
    // Left sculpted open armhole sweeping smoothly up from the lower-outer left side-boob cradle to left shoulder!
    ctx.quadraticCurveTo(chestX - prof.bust * 0.66 * s, ly - sideRy * 0.12, chestX - strapOut, shoulderY + 0.02 * s - shTilt);
    ctx.closePath();
    ctx.fill();

    // Low-back oval scoop skin cutout
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(chestX, shoulderY + 0.17 * s, prof.bust * 0.48 * s, 0.15 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp elastic armhole & scoop-back edge shadows gripping the skin & boobs
    if (s >= 18) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.75, 0.015 * s);
      ctx.beginPath();
      ctx.ellipse(chestX, shoulderY + 0.17 * s, prof.bust * 0.48 * s, 0.15 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(chestX + strapOut, shoulderY + 0.02 * s + shTilt);
      ctx.quadraticCurveTo(chestX + prof.bust * 0.66 * s, ry - sideRy * 0.12, outerR, ry + sideRy * 0.14);
      ctx.moveTo(chestX - strapOut, shoulderY + 0.02 * s - shTilt);
      ctx.quadraticCurveTo(chestX - prof.bust * 0.66 * s, ly - sideRy * 0.12, outerL, ly + sideRy * 0.14);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.save();
  clipBackBodyAndBust();

  if (topStyle === 'sporty-crop') {
    // Sculpted racerback athletic crop hugging shoulders, ribcage & full outer side-boob cradles (zero cutout glitches!)
    const botY = Math.min(waistY - 0.012 * s, Math.max(buY + sideRy * 0.96, shoulderY + 0.29 * s));
    const neckHalf = prof.sh * 0.46 * s;
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.moveTo(chestX - neckHalf, shoulderY + 0.01 * s - shTilt * 0.4);
    ctx.lineTo(chestX + neckHalf, shoulderY + 0.01 * s + shTilt * 0.4);
    // Smooth contoured racerback armhole sweeping out into full right side-boob cradle!
    ctx.quadraticCurveTo(chestX + prof.bust * 0.52 * s, ry - sideRy * 0.20, outerR, ry - sideRy * 0.06);
    ctx.lineTo(outerR, botY);
    ctx.lineTo(outerL, botY);
    ctx.lineTo(outerL, ly - sideRy * 0.06);
    ctx.quadraticCurveTo(chestX - prof.bust * 0.52 * s, ly - sideRy * 0.20, chestX - neckHalf, shoulderY + 0.01 * s - shTilt * 0.4);
    ctx.closePath();
    ctx.fill();
    if (swim.pattern && swim.pattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, outerL, shoulderY, outerR - outerL, botY - shoulderY + 0.02 * s, swim.pattern, swim.primary, swim.accent, s);
      ctx.restore();
    }
    // Slim curved supportive contrast underband gripping ribcage (matching Front thin underband!)
    ctx.fillStyle = swim.accent;
    ctx.beginPath();
    ctx.moveTo(outerL, botY - 0.016 * s);
    ctx.quadraticCurveTo(ribCx, botY - 0.008 * s, outerR, botY - 0.016 * s);
    ctx.lineTo(outerR, botY + 0.003 * s);
    ctx.quadraticCurveTo(ribCx, botY + 0.010 * s, outerL, botY + 0.003 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    // Contoured supportive bikini back band: sweeps UP around lower-outer curve of BOTH side-boobs (holding them up!),
    // tapers sleekly inward around the ribcage, and dips gently into a cinched center-back clasp/tie!
    const isBandeau = topStyle === 'bandeau';
    const wingTopY_L = ly - sideRyL * (isBandeau ? 0.30 : 0.12);
    const wingTopY_R = ry - sideRyR * (isBandeau ? 0.30 : 0.12);
    const wingBotY_L = ly + sideRyL * 1.04;
    const wingBotY_R = ry + sideRyR * 1.04;
    const centerTopY = bandCenterY - (isBandeau ? 0.046 : 0.015) * s;
    const centerBotY = bandCenterY + (isBandeau ? 0.046 : 0.024) * s;

    // 1. Hairline warm skin-compression shadow directly above & below the taut band (matches Front/Back hairline contour weight!)
    if (s >= 18) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.20)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(outerL, wingTopY_L - 0.006 * s);
      ctx.quadraticCurveTo(ribCx, centerTopY - 0.006 * s, outerR, wingTopY_R - 0.006 * s);
      ctx.moveTo(outerL, wingBotY_L + 0.005 * s);
      ctx.quadraticCurveTo(ribCx, centerBotY + 0.006 * s, outerR, wingBotY_R + 0.005 * s);
      ctx.stroke();
    }

    // 2. Sculpted contoured back band + flared outer side-boob support cradles!
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.moveTo(outerL, wingTopY_L);
    ctx.bezierCurveTo(
      lx + sideRx * 0.65, cradleY_L - (isBandeau ? 0.025 : 0.004) * s,
      ribCx - prof.bust * 0.34 * s, centerTopY - 0.004 * s,
      ribCx, centerTopY
    );
    ctx.bezierCurveTo(
      ribCx + prof.bust * 0.34 * s, centerTopY - 0.004 * s,
      rx - sideRx * 0.65, cradleY_R - (isBandeau ? 0.025 : 0.004) * s,
      outerR, wingTopY_R
    );
    ctx.lineTo(outerR, wingBotY_R);
    ctx.bezierCurveTo(
      rx - sideRx * 0.55, ry + sideRy * 0.80,
      ribCx + prof.bust * 0.34 * s, centerBotY + 0.004 * s,
      ribCx, centerBotY
    );
    ctx.bezierCurveTo(
      ribCx - prof.bust * 0.34 * s, centerBotY + 0.004 * s,
      lx + sideRx * 0.55, ly + sideRy * 0.80,
      outerL, wingBotY_L
    );
    ctx.closePath();
    ctx.fill();
    if (swim.pattern && swim.pattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, outerL, Math.min(wingTopY_L, wingTopY_R) - 0.01 * s, outerR - outerL, Math.max(wingBotY_L, wingBotY_R) - Math.min(wingTopY_L, wingTopY_R) + 0.02 * s, swim.pattern, swim.primary, swim.accent, s);
      ctx.restore();
    }

    // 3. Subtle accent elastic binding + taut horizontal fabric tension creases pulling toward the center clasp!
    if (s >= 18) {
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.75, 0.015 * s);
      ctx.beginPath();
      ctx.moveTo(outerL, wingBotY_L - 0.006 * s);
      ctx.quadraticCurveTo(ribCx, centerBotY - 0.004 * s, outerR, wingBotY_R - 0.006 * s);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = Math.max(0.65, 0.012 * s);
      ctx.beginPath();
      ctx.moveTo(ribCx - prof.bust * 0.52 * s, bandCenterY - 0.004 * s);
      ctx.quadraticCurveTo(ribCx, bandCenterY + 0.004 * s, ribCx + prof.bust * 0.52 * s, bandCenterY - 0.004 * s);
      ctx.stroke();
    }

    // 4. Contoured lifting straps anchored flush inside BOTH shoulders & independently bouncing curved back band (v312)!
    if (topStyle === 'balconette') {
      const bandAttachYL = centerTopY + (cradleY_L - centerTopY) * 0.42 + 0.005 * s;
      const bandAttachYR = centerTopY + (cradleY_R - centerTopY) * 0.42 + 0.005 * s;
      const shTopYL = shoulderY + 0.008 * s - shTilt * 0.56;
      const shTopYR = shoulderY + 0.008 * s + shTilt * 0.56;
      const drawBackBalc = (col, lw) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(chestX - prof.sh * 0.56 * s, shTopYL);
        ctx.quadraticCurveTo(ribCx - prof.bust * 0.52 * s, (shTopYL + bandAttachYL) * 0.5, ribCx - prof.bust * 0.46 * s, bandAttachYL);
        ctx.moveTo(chestX + prof.sh * 0.56 * s, shTopYR);
        ctx.quadraticCurveTo(ribCx + prof.bust * 0.52 * s, (shTopYR + bandAttachYR) * 0.5, ribCx + prof.bust * 0.46 * s, bandAttachYR);
        ctx.stroke();
      };
      if (s >= 18) drawBackBalc('rgba(72, 28, 14, 0.20)', Math.max(1.2, 0.031 * s));
      drawBackBalc(swim.primary, Math.max(1.0, 0.023 * s));
    }

    // 5. Center-back tie knot & curved dynamic hanging ribbons reacting live to dance sway (v312)!
    ctx.fillStyle = swim.accent;
    ctx.beginPath();
    ctx.arc(ribCx, bandCenterY, Math.max(1.2, 0.023 * s), 0, Math.PI * 2);
    ctx.fill();
    if ((topStyle === 'triangle-halter' || topStyle === 'wrap-crisscross') && s >= 18) {
      const ribLagX = clamp(bbx * 0.85, -0.045 * s, 0.045 * s);
      const ribLagY = clamp(bby * 0.45, -0.020 * s, 0.028 * s);
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.8, 0.015 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ribCx, bandCenterY);
      ctx.quadraticCurveTo(ribCx - 0.014 * s + ribLagX * 0.45, bandCenterY + 0.034 * s, ribCx - 0.026 * s + ribLagX, bandCenterY + 0.068 * s + ribLagY);
      ctx.moveTo(ribCx, bandCenterY);
      ctx.quadraticCurveTo(ribCx + 0.014 * s + ribLagX * 0.45, bandCenterY + 0.034 * s, ribCx + 0.026 * s + ribLagX, bandCenterY + 0.068 * s + ribLagY);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Back-view Halter / Wrap neck straps & nape tie bow gripping EXACT outside edges of the neck (v313)!
  if (!isOnePiece && (topStyle === 'triangle-halter' || topStyle === 'wrap-crisscross')) {
    const strapCol = topStyle === 'wrap-crisscross' ? swim.primary : (swim.accent || swim.primary);
    const backNeck = evalNeckEdgesAtT(0.56, neckX, chestX, headY, shoulderY, s, false);
    const napeL = backNeck.leftX - 0.002 * s;
    const napeR = backNeck.rightX + 0.002 * s;
    const napeX = backNeck.centerX;
    const napeY = backNeck.y;
    const drawNapeLoop = (col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(napeL, napeY - 0.005 * s);
      ctx.quadraticCurveTo((napeL + napeX) * 0.5, napeY + 0.015 * s, napeX, napeY + 0.013 * s);
      ctx.quadraticCurveTo((napeR + napeX) * 0.5, napeY + 0.015 * s, napeR, napeY - 0.005 * s);
      ctx.stroke();
    };
    if (s >= 18) drawNapeLoop('rgba(72, 28, 14, 0.22)', Math.max(1.1, 0.026 * s));
    drawNapeLoop(strapCol, Math.max(0.85, 0.019 * s));
    // Crisp tiny nape tie knot + softly swaying twin trailing ends down the upper back!
    ctx.fillStyle = strapCol;
    ctx.beginPath();
    ctx.arc(napeX, napeY + 0.013 * s, Math.max(1.0, 0.016 * s), 0, Math.PI * 2);
    ctx.fill();
    if (s >= 18) {
      const nLagX = clamp(bbx * 0.70, -0.036 * s, 0.036 * s);
      const nLagY = clamp(bby * 0.35, -0.016 * s, 0.024 * s);
      ctx.strokeStyle = strapCol;
      ctx.lineWidth = Math.max(0.7, 0.013 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(napeX, napeY + 0.015 * s);
      ctx.quadraticCurveTo(napeX - 0.012 * s + nLagX * 0.45, napeY + 0.036 * s, napeX - 0.022 * s + nLagX, napeY + 0.058 * s + nLagY);
      ctx.moveTo(napeX, napeY + 0.015 * s);
      ctx.quadraticCurveTo(napeX + 0.012 * s + nLagX * 0.45, napeY + 0.036 * s, napeX + 0.022 * s + nLagX, napeY + 0.058 * s + nLagY);
      ctx.stroke();
    }
  }
}

const _hipEdge = { leftX: 0, rightX: 0, y: 0, cx: 0, halfW: 0 };
const _sideHipEdge = { frontX: 0, backX: 0, y: 0 };

/**
 * Evaluate exact left/right hip silhouette points along `traceCurvyTorso`'s lower cubic Bezier
 * from waistY (t=0) to lowHipY (t=1) so swimwear waistbands & hip ties lock 100% flush to skin!
 */
function evalFrontHipEdgeAtT(t, chestX, hipX, waistY, hipY, prof, s, gbx = 0, gby = 0) {
  const tc = clamp(t, 0, 1);
  const mt = 1 - tc;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const tc2 = tc * tc;
  const tc3 = tc2 * tc;
  const gStretch = clamp((gby / Math.max(1, s)) * 2.0, -0.16, 0.18);
  const waW = prof.waist * 0.94 * s;
  const hiW = prof.hip * (1 - gStretch * 0.24) * s;
  const midWaistX = (chestX + hipX) * 0.5;
  const hipCx = hipX + gbx * 0.58;
  const lowHipY = hipY + 0.11 * s + gby * 0.55;

  const rx0 = midWaistX + waW;
  const rx1 = hipCx + hiW * 0.96;
  const rx2 = hipCx + hiW * 0.94;
  const rx3 = hipCx + hiW * 0.56;
  _hipEdge.rightX = mt3 * rx0 + 3 * mt2 * tc * rx1 + 3 * mt * tc2 * rx2 + tc3 * rx3;

  const lx0 = midWaistX - waW;
  const lx1 = hipCx - hiW * 0.96;
  const lx2 = hipCx - hiW * 0.94;
  const lx3 = hipCx - hiW * 0.56;
  _hipEdge.leftX = mt3 * lx0 + 3 * mt2 * tc * lx1 + 3 * mt * tc2 * lx2 + tc3 * lx3;

  const y0 = waistY;
  const y1 = waistY + (hipY - waistY) * 0.44 + gby * 0.28;
  const y2 = hipY + 0.01 * s + gby * 0.5;
  const y3 = lowHipY;
  _hipEdge.y = mt3 * y0 + 3 * mt2 * tc * y1 + 3 * mt * tc2 * y2 + tc3 * y3;
  _hipEdge.cx = (_hipEdge.leftX + _hipEdge.rightX) * 0.5;
  _hipEdge.halfW = (_hipEdge.rightX - _hipEdge.leftX) * 0.5;
  return _hipEdge;
}

/**
 * Evaluate exact front (+x) and back (-x) hip/glute boundaries along `traceSideCurvyTorso`'s
 * lower cubic Beziers from waistY (t=0) to lowHipY (t=1) so side-view bottoms fit skin-tight!
 */
function evalSideHipEdgeAtT(t, chestX, hipX, waistY, hipY, prof, s, gbx = 0, gby = 0) {
  const tc = clamp(t, 0, 1);
  const mt = 1 - tc;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const tc2 = tc * tc;
  const tc3 = tc2 * tc;
  const gStretch = clamp((gby / Math.max(1, s)) * 2.0, -0.18, 0.2);
  const midX = (chestX + hipX) * 0.5;
  const frontWaist = prof.waist * 0.62 * s;
  const backWaist = prof.waist * 0.52 * s;
  const frontHip = prof.hip * 0.52 * s;
  const backGlute = prof.hip * (0.76 - gStretch * 0.18) * (0.7 + (prof.gluteScale || 1) * 0.3) * s;
  const lowHipY = hipY + 0.13 * s + gby * 0.65;

  const fx0 = midX + frontWaist;
  const fx1 = hipX + frontHip * 1.02;
  const fx2 = hipX + frontHip * 0.96;
  const fx3 = hipX + frontHip * 0.62;
  _sideHipEdge.frontX = mt3 * fx0 + 3 * mt2 * tc * fx1 + 3 * mt * tc2 * fx2 + tc3 * fx3;

  const bx0 = midX - backWaist;
  const bx1 = hipX - backGlute * 0.96 + gbx * 0.45;
  const bx2 = hipX - backGlute * 1.14 + gbx * 0.68;
  const bx3 = hipX - backGlute * 0.68 + gbx * 0.55;
  _sideHipEdge.backX = mt3 * bx0 + 3 * mt2 * tc * bx1 + 3 * mt * tc2 * bx2 + tc3 * bx3;

  const y0 = waistY;
  const y1 = waistY + (hipY - waistY) * 0.45;
  const y2 = hipY + 0.03 * s;
  const y3 = lowHipY;
  _sideHipEdge.y = mt3 * y0 + 3 * mt2 * tc * y1 + 3 * mt * tc2 * y2 + tc3 * y3;
  return _sideHipEdge;
}

/**
 * Draw body-locked, clip-fitted female swimwear bottoms (v295) across Front, Back, and Side views!
 * Clips fabric strictly to the exact anatomical body + glute silhouette so edges NEVER overhang,
 * while rendering authentic hip-crest elastic compression, leg-pivot contours & fabric tension lines.
 */
function drawFittedFemaleBottoms(
  ctx,
  view,
  chestX,
  hipX,
  shoulderY,
  waistY,
  hipY,
  lHipX,
  rHipX,
  lKneeX,
  rKneeX,
  prof,
  s,
  bbx,
  bby,
  gbx,
  gby,
  gTilt,
  shTilt,
  swim,
  skin,
  topStyle,
  isOnePiece = false,
  gIndep = null
) {
  const hasSideTies = !isOnePiece && (topStyle === 'triangle-halter' || topStyle === 'wrap-crisscross');

  if (view === 'side') {
    const gs = prof.gluteScale || 1.0;
    const stretch = clamp((gby / Math.max(1, s)) * 2.4, -0.16, 0.18);
    const glRx = prof.hip * 0.50 * (0.72 + gs * 0.28) * (1 - stretch * 0.22) * s;
    const glRy = 0.130 * (0.72 + gs * 0.28) * (1 + stretch) * s;
    const glCx = hipX - prof.hip * 0.24 * s + gbx * 0.68;
    const glCy = hipY + 0.025 * s + gby * 0.68;
    const glRot = -0.14 + gbx / (s * 2.4);

    const eTop = evalSideHipEdgeAtT(0.36, chestX, hipX, waistY, hipY, prof, s, gbx, gby);
    const topFrontX = eTop.frontX;
    const topBackX = eTop.backX;
    const topY = eTop.y;
    const eMid = evalSideHipEdgeAtT(0.64, chestX, hipX, waistY, hipY, prof, s, gbx, gby);
    const midFrontX = eMid.frontX;
    const midBackX = Math.min(eMid.backX, glCx - glRx * 0.96);
    const midY = eMid.y;

    // Leg-socket pivot flex + HIGH-HIP CINCH POINT right at the top side of the hip bone (v297)!
    const frontLegLift = clamp((rKneeX - rHipX) / Math.max(1, s), -0.35, 0.45);
    const cinchX = midFrontX * 0.48 + midBackX * 0.52;
    const cinchY = topY - 0.044 * s - frontLegLift * 0.025 * s;
    const cinchH = isOnePiece ? 0.044 * s : 0.022 * s;
    const cinchBotY = cinchY + cinchH;
    // Waistband sweeps UP into the high-hip cinch point from both lower back & front pelvis!
    const frontWaistY = topY + 0.068 * s;
    const backWaistY = topY + 0.016 * s;

    // Front groin anchor + Brazilian / almost-thong concave curve sweeping the OTHER way (scooping UP/IN
    // from the high-hip cinch across the upper butt cheek, exposing the full rounded side & lower cheek!).
    const frontPelvisX = midFrontX + 0.06 * s;
    const frontPelvisY = midY + 0.098 * s;
    const cheekEdgeX = Math.min(eMid.backX, glCx - glRx) - 0.02 * s;
    const cheekEdgeY = glCy + glRy * (isOnePiece ? 0.14 : 0.02);
    const farBackX = cheekEdgeX - 0.34 * s;
    const farFrontX = Math.max(topFrontX, frontPelvisX) + 0.24 * s;

    // 1. Clip fabric strictly inside the exact side torso + glute silhouette (ZERO overhang & ZERO rear chop-off!)
    ctx.save();
    traceSideCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, bbx, bby, gbx, gby);
    ctx.moveTo(glCx + glRx * Math.cos(glRot), glCy + glRx * Math.sin(glRot));
    ctx.ellipse(glCx, glCy, glRx, glRy, glRot, 0, Math.PI * 2);
    ctx.clip?.();

    const traceLegAndCheekOpening = () => {
      // High-cut front arch curving CONCAVE UPWARD into the narrow side cinch point...
      ctx.quadraticCurveTo(
        midFrontX - 0.015 * s, cinchBotY + (frontPelvisY - cinchBotY) * 0.24,
        cinchX, cinchBotY
      );
      // ...then sweeping the OTHER WAY (sleek concave upward/inward Brazilian / almost-thong arch!)
      // hugging the upper-back glute shelf so the entire sculpted rounded side & lower butt cheek shows!
      ctx.bezierCurveTo(
        cinchX - 0.060 * s, cinchBotY + (isOnePiece ? 0.004 : 0.012) * s,
        glCx - glRx * 0.48, glCy - glRy * (isOnePiece ? 0.52 : 0.64),
        cheekEdgeX, cheekEdgeY
      );
    };

    const traceSideGarmentPath = () => {
      ctx.beginPath();
      if (!isOnePiece) {
        ctx.moveTo(farBackX, backWaistY);
        ctx.lineTo(topBackX, backWaistY);
        // Back waistband rises into a sharp high-hip cinch peak, then slopes cleanly down to front belly!
        ctx.quadraticCurveTo(cinchX - 0.055 * s, cinchY + 0.008 * s, cinchX, cinchY);
        ctx.quadraticCurveTo(cinchX + 0.065 * s, cinchY + 0.016 * s, topFrontX + 0.16 * s, frontWaistY);
        ctx.lineTo(frontPelvisX, frontPelvisY);
      } else {
        // Side monokini lower bodice stops smoothly at waist so `drawSideBouncingBust` sculpts the open-side armhole & scooped back!
        ctx.moveTo(farBackX, waistY - 0.03 * s);
        ctx.lineTo(farFrontX, waistY - 0.03 * s);
        ctx.lineTo(farFrontX, frontPelvisY);
        ctx.lineTo(frontPelvisX, frontPelvisY);
      }
      traceLegAndCheekOpening();
      ctx.lineTo(farBackX, cheekEdgeY);
      ctx.closePath();
    };

    if (!isOnePiece) {
      // Hairline skin-compression shadow directly above the V-cinched elastic waistband
      if (s >= 18) {
        ctx.strokeStyle = 'rgba(72, 28, 14, 0.20)';
        ctx.lineWidth = Math.max(0.55, 0.010 * s);
        ctx.beginPath();
        ctx.moveTo(farBackX, backWaistY - 0.008 * s);
        ctx.lineTo(topBackX, backWaistY - 0.008 * s);
        ctx.quadraticCurveTo(cinchX - 0.055 * s, cinchY - 0.003 * s, cinchX, cinchY - 0.008 * s);
        ctx.quadraticCurveTo(cinchX + 0.065 * s, cinchY + 0.006 * s, topFrontX + 0.10 * s, frontWaistY - 0.008 * s);
        ctx.stroke();
      }
    }

    // Fill swimsuit fabric cleanly (Brazilian high-hip cinched bikini OR high-cut one-piece!)
    ctx.fillStyle = swim.primary;
    traceSideGarmentPath();
    ctx.fill();
    if (swim.pattern && swim.pattern !== 'solid') {
      ctx.save();
      traceSideGarmentPath();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, cheekEdgeX, Math.min(backWaistY, cinchY) - 0.02 * s, (frontPelvisX - cheekEdgeX) + 0.06 * s, (frontPelvisY - Math.min(backWaistY, cinchY)) + 0.06 * s, swim.pattern, swim.primary, swim.accent, s);
      ctx.restore();
    }

    // Clip fabric highlight & taut cinch tension lines strictly INSIDE the garment (ZERO bleed onto bare cheek!)
    if (s >= 18) {
      ctx.save();
      traceSideGarmentPath();
      ctx.clip?.();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.ellipse(glCx - glRx * 0.24, glCy - glRy * 0.50, glRx * 0.34, glRy * 0.16, -0.22, 0, Math.PI * 2);
      ctx.fill();

      if (s >= 20) {
        // Delicate hairline fabric gather lines radiating forward & backward FROM the side cinch point!
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.lineWidth = Math.max(0.5, 0.009 * s);
        ctx.beginPath();
        ctx.moveTo(cinchX, cinchY + cinchH * 0.45);
        ctx.quadraticCurveTo(glCx + glRx * 0.04, glCy - glRy * 0.62, glCx - glRx * 0.72, glCy - glRy * 0.36);
        ctx.moveTo(cinchX, cinchY + cinchH * 0.55);
        ctx.quadraticCurveTo(midFrontX * 0.68 + cinchX * 0.32, frontWaistY + 0.01 * s, frontPelvisX - 0.02 * s, frontPelvisY - 0.04 * s);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (!isOnePiece) {
      // Unified delicate elastic waistband contrast trim converging sharply into the high-hip cinch point
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.85, 0.017 * s);
      ctx.beginPath();
      ctx.moveTo(farBackX, backWaistY + 0.005 * s);
      ctx.lineTo(topBackX, backWaistY + 0.005 * s);
      ctx.quadraticCurveTo(cinchX - 0.055 * s, cinchY + 0.012 * s, cinchX, cinchY + 0.005 * s);
      ctx.quadraticCurveTo(cinchX + 0.065 * s, cinchY + 0.020 * s, topFrontX + 0.08 * s, frontWaistY + 0.005 * s);
      ctx.stroke();
    }

    // Hairline elastic leg-opening & Brazilian cheek-arch contour seam directly under edge!
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.22)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(frontPelvisX, frontPelvisY);
      traceLegAndCheekOpening();
      ctx.stroke();
    }
    ctx.restore();

    // Side-tie knot & slim ribbons seated right ON the high-hip cinch point with lively secondary flutter (v308)!
    if (hasSideTies && s >= 18) {
      const knotY = cinchY + cinchH * 0.48;
      const ribLagX = clamp(gbx * 0.95, -0.055 * s, 0.055 * s);
      const ribLagY = clamp(gby * 0.55, -0.025 * s, 0.032 * s);
      ctx.fillStyle = swim.accent;
      ctx.beginPath();
      ctx.arc(cinchX, knotY, Math.max(1.25, 0.023 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.8, 0.016 * s);
      ctx.beginPath();
      ctx.moveTo(cinchX, knotY);
      ctx.quadraticCurveTo(cinchX - 0.016 * s + ribLagX * 0.5, knotY + 0.038 * s, cinchX - 0.028 * s + ribLagX, knotY + 0.072 * s + ribLagY);
      ctx.moveTo(cinchX, knotY);
      ctx.quadraticCurveTo(cinchX + 0.015 * s + ribLagX * 0.5, knotY + 0.034 * s, cinchX + 0.026 * s + ribLagX, knotY + 0.066 * s + ribLagY);
      ctx.stroke();
    }
    return;
  }

  // FRONT & BACK VIEWS: evaluate exact hip-crest anchors on `traceCurvyTorso`!
  const eCrest = evalFrontHipEdgeAtT(0.44, chestX, hipX, waistY, hipY, prof, s, gbx, gby);
  const lxCrest = eCrest.leftX;
  const rxCrest = eCrest.rightX;
  const yCrest = eCrest.y;
  const cxCrest = eCrest.cx;
  const hwCrest = eCrest.halfW;
  const eLow = evalFrontHipEdgeAtT(0.95, chestX, hipX, waistY, hipY, prof, s, gbx, gby);
  const crotchY = eLow.y + 0.042 * s;
  const cxBot = eLow.cx;

  // Subtle leg-stride flex on left/right inguinal leg openings
  const lLegPull = clamp((lKneeX - lHipX) / Math.max(1, s), -0.35, 0.35) * 0.03 * s;
  const rLegPull = clamp((rKneeX - rHipX) / Math.max(1, s), -0.35, 0.35) * 0.03 * s;

  if (view === 'back') {
    const gs = prof.gluteScale || 1.0;
    const rawLx = gIndep ? gIndep.gLx : gbx;
    const rawLy = gIndep ? gIndep.gLy : (gby + gTilt / 0.80);
    const rawRx = gIndep ? gIndep.gRx : gbx;
    const rawRy = gIndep ? gIndep.gRy : (gby - gTilt / 0.80);
    const stretchL = clamp((rawLy / Math.max(1, s)) * 2.5, -0.18, 0.21);
    const stretchR = clamp((rawRy / Math.max(1, s)) * 2.5, -0.18, 0.21);
    const baseGlRx = prof.hip * 0.44 * Math.min(1.05, 0.72 + gs * 0.28) * s;
    const baseGlRy = 0.126 * Math.min(1.08, 0.68 + gs * 0.32) * s;
    const glRxL = baseGlRx * (1 - stretchL * 0.24);
    const glRyL = baseGlRy * (1 + stretchL);
    const glRxR = baseGlRx * (1 - stretchR * 0.24);
    const glRyR = baseGlRy * (1 + stretchR);
    const sep = prof.hip * 0.34 * s;
    const glLx = hipX - sep + rawLx * 0.82;
    const glLy = hipY + 0.024 * s + rawLy * 0.82;
    const glRxPos = hipX + sep + rawRx * 0.82;
    const glRyPos = hipY + 0.024 * s + rawRy * 0.82;
    const bhx = (glLx + glRxPos) * 0.5;
    const bhyL = hipY + rawLy * 0.82;
    const bhyR = hipY + rawRy * 0.82;

    // Clip strictly to exact torso + independently bouncing L/R glutes union so fabric hugs each cheek with ZERO overhang!
    ctx.save();
    traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, 0, 0, gbx, gby, shTilt);
    ctx.ellipse(glLx, glLy, glRxL, glRyL, 0.12 + rawLx / (s * 2.2), 0, Math.PI * 2);
    ctx.ellipse(glRxPos, glRyPos, glRxR, glRyR, -0.12 + rawRx / (s * 2.2), 0, Math.PI * 2);
    ctx.clip?.();

    if (!isOnePiece) {
      // Hairline skin-compression shadow directly above the high-hip elastic waistband
      if (s >= 18) {
        ctx.strokeStyle = 'rgba(72, 28, 14, 0.19)';
        ctx.lineWidth = Math.max(0.55, 0.010 * s);
        ctx.beginPath();
        ctx.moveTo(lxCrest - 0.04 * s, yCrest - 0.008 * s);
        ctx.quadraticCurveTo(bhx, yCrest + 0.098 * s, rxCrest + 0.04 * s, yCrest - 0.008 * s);
        ctx.stroke();
      }
      // Cheeky Brazilian scrunch-cut V-bottom locked directly to exact hip-crest & independent cheek anchors!
      ctx.fillStyle = swim.primary;
      ctx.beginPath();
      ctx.moveTo(lxCrest - 0.04 * s, yCrest);
      ctx.quadraticCurveTo(bhx, yCrest + 0.105 * s, rxCrest + 0.04 * s, yCrest);
      ctx.quadraticCurveTo(rxCrest - hwCrest * 0.42 + rLegPull, bhyR + 0.032 * s, bhx, crotchY);
      ctx.quadraticCurveTo(lxCrest + hwCrest * 0.42 + lLegPull, bhyL + 0.032 * s, lxCrest - 0.04 * s, yCrest);
      ctx.closePath();
      ctx.fill();
      if (swim.pattern && swim.pattern !== 'solid') {
        ctx.save();
        ctx.clip?.();
        drawSwimPatternOverlay(ctx, lxCrest - 0.04 * s, yCrest, (rxCrest - lxCrest) + 0.08 * s, crotchY - yCrest + 0.02 * s, swim.pattern, swim.primary, swim.accent, s);
        ctx.restore();
      }

      // Accent elastic waistband trim flush along the high-hip V curve
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.85, 0.019 * s);
      ctx.beginPath();
      ctx.moveTo(lxCrest - 0.02 * s, yCrest + 0.008 * s);
      ctx.quadraticCurveTo(bhx, yCrest + 0.112 * s, rxCrest + 0.02 * s, yCrest + 0.008 * s);
      ctx.stroke();
    }

    // Hairline cheek-cupping elastic leg seams + delicate center scrunch seam tracking each cheek!
    if (s >= 16) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(lxCrest, yCrest + 0.02 * s);
      ctx.quadraticCurveTo(lxCrest + hwCrest * 0.42 + lLegPull, bhyL + 0.036 * s, bhx, crotchY);
      ctx.moveTo(rxCrest, yCrest + 0.02 * s);
      ctx.quadraticCurveTo(rxCrest - hwCrest * 0.42 + rLegPull, bhyR + 0.036 * s, bhx, crotchY);
      ctx.stroke();

      // Center ruched scrunch-seam clamped strictly inside the bottom V fabric (hairline weight!)
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(bhx, yCrest + 0.112 * s);
      ctx.lineTo(bhx, crotchY - 0.030 * s);
      ctx.stroke();

      if (s >= 20) {
        // Soft curved hairline elastic tension gathers hugging the rounded cheeks outward from the center scrunch
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
        ctx.lineWidth = Math.max(0.5, 0.0085 * s);
        const lGatherDy = (rawLy - gby) * 0.45;
        const rGatherDy = (rawRy - gby) * 0.45;
        for (let g = 0; g < 2; g++) {
          const gy = yCrest + (0.115 + g * 0.044) * s;
          const span = hwCrest * (0.44 - g * 0.12);
          ctx.beginPath();
          ctx.moveTo(bhx - 0.01 * s, gy);
          ctx.quadraticCurveTo(bhx - span * 0.55, gy - 0.026 * s + lGatherDy, bhx - span, gy - 0.042 * s + lGatherDy);
          ctx.moveTo(bhx + 0.01 * s, gy);
          ctx.quadraticCurveTo(bhx + span * 0.55, gy - 0.026 * s + rGatherDy, bhx + span, gy - 0.042 * s + rGatherDy);
          ctx.stroke();
        }
        // Subtle taut upper-cheek sheen riding independently on each cheek
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.ellipse(glLx + sep * 0.28, bhyL - 0.03 * s, hwCrest * 0.24, 0.030 * s, -0.25, 0, Math.PI * 2);
        ctx.ellipse(glRxPos - sep * 0.28, bhyR - 0.03 * s, hwCrest * 0.24, 0.030 * s, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Side-tie knots seated cleanly at exact outer hip-crest anchors with secondary ribbon flutter (v308)
    if (hasSideTies && s >= 19) {
      const ribLagX = clamp(gbx * 0.95, -0.055 * s, 0.055 * s);
      const ribLagY = clamp(gby * 0.55, -0.024 * s, 0.032 * s);
      ctx.strokeStyle = swim.accent;
      ctx.lineWidth = Math.max(0.8, 0.018 * s);
      ctx.beginPath();
      ctx.moveTo(lxCrest, yCrest + 0.005 * s);
      ctx.quadraticCurveTo(lxCrest - 0.024 * s + ribLagX * 0.5, yCrest + 0.042 * s, lxCrest - 0.045 * s + ribLagX, yCrest + 0.075 * s + ribLagY);
      ctx.moveTo(rxCrest, yCrest + 0.005 * s);
      ctx.quadraticCurveTo(rxCrest + 0.024 * s + ribLagX * 0.5, yCrest + 0.042 * s, rxCrest + 0.045 * s + ribLagX, yCrest + 0.075 * s + ribLagY);
      ctx.stroke();
      ctx.fillStyle = swim.accent;
      ctx.beginPath();
      ctx.arc(lxCrest, yCrest + 0.005 * s, 0.020 * s, 0, Math.PI * 2);
      ctx.arc(rxCrest, yCrest + 0.005 * s, 0.020 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // FRONT VIEW: clip strictly to exact `traceCurvyTorso` boundary!
  ctx.save();
  traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, bbx, bby, gbx, gby, shTilt);
  ctx.clip?.();

  if (!isOnePiece) {
    // Hairline skin-compression indentation shadow right above the elastic waistband
    if (s >= 18) {
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.19)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(lxCrest - 0.04 * s, yCrest - 0.008 * s);
      ctx.quadraticCurveTo(cxCrest, yCrest + 0.091 * s, rxCrest + 0.04 * s, yCrest - 0.008 * s);
      ctx.stroke();
    }

    // Sleek high-cut French-leg V bikini bottom locked 100% flush to exact hip-crest anchors!
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.moveTo(lxCrest - 0.04 * s, yCrest);
    ctx.quadraticCurveTo(cxCrest, yCrest + 0.098 * s, rxCrest + 0.04 * s, yCrest);
    ctx.quadraticCurveTo(rxCrest - hwCrest * 0.44 + rLegPull, hipY + 0.048 * s + gby * 0.45, cxBot, crotchY);
    ctx.quadraticCurveTo(lxCrest + hwCrest * 0.44 + lLegPull, hipY + 0.048 * s + gby * 0.45, lxCrest - 0.04 * s, yCrest);
    ctx.closePath();
    ctx.fill();
    if (swim.pattern && swim.pattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, lxCrest - 0.04 * s, yCrest, (rxCrest - lxCrest) + 0.08 * s, crotchY - yCrest + 0.02 * s, swim.pattern, swim.primary, swim.accent, s);
      ctx.restore();
    }

    // Accent contrast elastic waistband hugging exact hip curve
    ctx.strokeStyle = swim.accent;
    ctx.lineWidth = Math.max(0.85, 0.019 * s);
    ctx.beginPath();
    ctx.moveTo(lxCrest - 0.02 * s, yCrest + 0.008 * s);
    ctx.quadraticCurveTo(cxCrest, yCrest + 0.105 * s, rxCrest + 0.02 * s, yCrest + 0.008 * s);
    ctx.stroke();
  }

  // Hairline high-cut leg opening contour shadows & subtle diagonal hip-strap tension creases!
  if (s >= 17) {
    ctx.strokeStyle = 'rgba(72, 28, 14, 0.20)';
    ctx.lineWidth = Math.max(0.55, 0.010 * s);
    ctx.beginPath();
    ctx.moveTo(lxCrest, yCrest + 0.024 * s);
    ctx.quadraticCurveTo(lxCrest + hwCrest * 0.44 + lLegPull, hipY + 0.052 * s + gby * 0.45, cxBot - 0.012 * s, crotchY);
    ctx.moveTo(rxCrest, yCrest + 0.024 * s);
    ctx.quadraticCurveTo(rxCrest - hwCrest * 0.44 + rLegPull, hipY + 0.052 * s + gby * 0.45, cxBot + 0.012 * s, crotchY);
    ctx.stroke();

    if (s >= 20) {
      // Delicate hairline tension pull creases fanning inward from both taut hip-crest anchor points!
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = Math.max(0.5, 0.009 * s);
      ctx.beginPath();
      ctx.moveTo(lxCrest + 0.015 * s, yCrest + 0.02 * s);
      ctx.quadraticCurveTo(cxCrest - hwCrest * 0.42, yCrest + 0.095 * s, cxCrest - hwCrest * 0.16, yCrest + 0.125 * s);
      ctx.moveTo(rxCrest - 0.015 * s, yCrest + 0.02 * s);
      ctx.quadraticCurveTo(cxCrest + hwCrest * 0.42, yCrest + 0.095 * s, cxCrest + hwCrest * 0.16, yCrest + 0.125 * s);
      ctx.stroke();

      // Soft subtle taut fabric sheen (smooth wide contour, zero bright dot look on light colors)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.beginPath();
      ctx.ellipse(cxCrest, yCrest + 0.125 * s, hwCrest * 0.34, 0.022 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Delicate side-tie bows/strings anchored cleanly at exact outer iliac hip-crest points with secondary flutter (v308)!
  if (hasSideTies && s >= 19) {
    const ribLagX = clamp(gbx * 0.95, -0.055 * s, 0.055 * s);
    const ribLagY = clamp(gby * 0.55, -0.024 * s, 0.032 * s);
    ctx.strokeStyle = swim.accent;
    ctx.lineWidth = Math.max(0.85, 0.019 * s);
    ctx.beginPath();
    ctx.moveTo(lxCrest, yCrest + 0.005 * s);
    ctx.quadraticCurveTo(lxCrest - 0.028 * s + ribLagX * 0.5, yCrest + 0.046 * s, lxCrest - 0.055 * s + ribLagX, yCrest + 0.088 * s + ribLagY);
    ctx.moveTo(rxCrest, yCrest + 0.005 * s);
    ctx.quadraticCurveTo(rxCrest + 0.028 * s + ribLagX * 0.5, yCrest + 0.046 * s, rxCrest + 0.055 * s + ribLagX, yCrest + 0.088 * s + ribLagY);
    ctx.stroke();
    ctx.fillStyle = swim.accent;
    ctx.beginPath();
    ctx.arc(lxCrest, yCrest + 0.005 * s, 0.021 * s, 0, Math.PI * 2);
    ctx.arc(rxCrest, yCrest + 0.005 * s, 0.021 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw one articulated boardshorts leg sleeve strictly aligned along the 2-bone IK thigh vector
 * (hx, hy) -> (kx, ky), with a curved tubular cuff hem, inner shadow, outer stripe & hip stride creases!
 */
function drawShortsLegSleeve(ctx, hx, hy, kx, ky, topHalfW, hemHalfW, lenFrac, fillCol, accentCol, sideStripeDir, s, isDarkRear = false, swimPattern = 'solid') {
  const dx = kx - hx;
  const dy = ky - hy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Rightward normal (+x when pointing straight down)
  const nx = uy;
  const ny = -ux;

  const startOff = -0.04 * s;
  const endOff = Math.max(0.18 * s, len * lenFrac);
  const sx0 = hx + ux * startOff;
  const sy0 = hy + uy * startOff;
  const ex = hx + ux * endOff;
  const ey = hy + uy * endOff;

  // Inner cuff opening shadow peeking slightly past the hem where bare thigh emerges
  ctx.fillStyle = 'rgba(10, 18, 32, 0.30)';
  ctx.beginPath();
  ctx.moveTo(ex - nx * (hemHalfW * 0.88), ey - ny * (hemHalfW * 0.88));
  ctx.quadraticCurveTo(ex + ux * 0.036 * s, ey + uy * 0.036 * s, ex + nx * (hemHalfW * 0.88), ey + ny * (hemHalfW * 0.88));
  ctx.quadraticCurveTo(ex - ux * 0.015 * s, ey - uy * 0.015 * s, ex - nx * (hemHalfW * 0.88), ey - ny * (hemHalfW * 0.88));
  ctx.closePath();
  ctx.fill();

  // Main pivoted shorts leg fabric polygon with natural curved hem
  ctx.fillStyle = fillCol;
  ctx.beginPath();
  ctx.moveTo(sx0 - nx * topHalfW, sy0 - ny * topHalfW);
  ctx.lineTo(sx0 + nx * topHalfW, sy0 + ny * topHalfW);
  ctx.lineTo(ex + nx * hemHalfW, ey + ny * hemHalfW);
  ctx.quadraticCurveTo(ex + ux * 0.022 * s, ey + uy * 0.022 * s, ex - nx * hemHalfW, ey - ny * hemHalfW);
  ctx.closePath();
  ctx.fill();
  if (swimPattern && swimPattern !== 'solid') {
    ctx.save();
    ctx.clip?.();
    const minX = Math.min(sx0, ex) - Math.max(topHalfW, hemHalfW);
    const minY = Math.min(sy0, ey) - 0.04 * s;
    drawSwimPatternOverlay(ctx, minX, minY, Math.abs(ex - sx0) + Math.max(topHalfW, hemHalfW) * 2.2, Math.abs(ey - sy0) + 0.08 * s, swimPattern, fillCol, accentCol, s);
    ctx.restore();
  }

  // Depth shading on rear/far leg in side view so scissoring legs read unmistakably in 3D!
  if (isDarkRear) {
    ctx.fillStyle = 'rgba(10, 18, 32, 0.24)';
    ctx.fill();
  }

  // Athletic contrast side stripe running strictly along the pivoted seam (lateral center when sideStripeDir === 2)!
  if (sideStripeDir !== 0 && !isDarkRear) {
    const sw = Math.max(1.2, 0.032 * s);
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = sw;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    if (sideStripeDir === 2) {
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(ex, ey);
    } else {
      const edgeSign = sideStripeDir > 0 ? 1 : -1;
      const tOut = topHalfW - sw * 0.55;
      const hOut = hemHalfW - sw * 0.55;
      ctx.moveTo(sx0 + nx * (tOut * edgeSign), sy0 + ny * (tOut * edgeSign));
      ctx.lineTo(ex + nx * (hOut * edgeSign), ey + ny * (hOut * edgeSign));
    }
    ctx.stroke();
  }

  // Subtle diagonal hip-flex tension crease when thigh pivots away from vertical!
  const swingAmt = Math.abs(ux);
  if (s >= 18 && swingAmt > 0.08 && !isDarkRear) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = Math.max(0.75, 0.016 * s);
    const midOff = endOff * 0.42;
    const mx = hx + ux * midOff;
    const my = hy + uy * midOff;
    ctx.beginPath();
    ctx.moveTo(mx - nx * (topHalfW * 0.55), my - ny * (topHalfW * 0.55));
    ctx.quadraticCurveTo(mx + ux * 0.025 * s, my + uy * 0.025 * s, mx + nx * (hemHalfW * 0.48), my + ny * (hemHalfW * 0.48));
    ctx.stroke();
  }

  // Crisp stitched hem seam near cuff
  if (s >= 18) {
    ctx.strokeStyle = isDarkRear ? 'rgba(15, 23, 42, 0.30)' : 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = Math.max(0.75, 0.015 * s);
    const hxOff = endOff - 0.022 * s;
    const cmx = hx + ux * hxOff;
    const cmy = hy + uy * hxOff;
    ctx.beginPath();
    ctx.moveTo(cmx - nx * (hemHalfW * 0.94), cmy - ny * (hemHalfW * 0.94));
    ctx.quadraticCurveTo(cmx + ux * 0.018 * s, cmy + uy * 0.018 * s, cmx + nx * (hemHalfW * 0.94), cmy + ny * (hemHalfW * 0.94));
    ctx.stroke();
  }
}

/**
 * Draw articulated, body-fitted men's boardshorts & swim trunks (v295) across Front, Back, and Side!
 * Pelvis yoke clips strictly to the exact male torso silhouette, while both boardshorts legs
 * pivot & scissor dynamically along the actual 2-bone IK thigh axes `(lHip -> lKnee)` and `(rHip -> rKnee)`.
 */
function drawArticulatedMaleShorts(
  ctx,
  view,
  chestX,
  hipX,
  shoulderY,
  waistY,
  hipY,
  lHipX,
  rHipX,
  legHipY,
  lKneeX,
  lKneeY,
  rKneeX,
  rKneeY,
  prof,
  s,
  shTilt,
  swim,
  gbx = 0,
  gby = 0,
  gTilt = 0,
  gIndep = null
) {
  const isBriefs = swim.style === 'swim-briefs';
  const topY = hipY - 0.115 * s;
  const gs = prof.gluteScale || 0.85;
  const gStretch = clamp((gby / Math.max(1, s)) * 2.4, -0.16, 0.18);

  if (view === 'side') {
    const glRx = prof.hip * 0.48 * (0.72 + gs * 0.28) * (1 - gStretch * 0.22) * s;
    const glRy = 0.122 * (0.72 + gs * 0.28) * (1 + gStretch) * s;
    const glCx = hipX - prof.hip * 0.28 * s + gbx * 0.82;
    const glCy = hipY + 0.025 * s + gby * 0.82;
    const glRot = -0.12 + gbx / (s * 2.2);

    if (isBriefs) {
      ctx.save();
      traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, gbx, gby);
      ctx.moveTo(glCx + glRx * Math.cos(glRot), glCy + glRx * Math.sin(glRot));
      ctx.ellipse(glCx, glCy, glRx, glRy, glRot, 0, Math.PI * 2);
      ctx.clip?.();
      ctx.fillStyle = swim.primary;
      ctx.fillRect(hipX - prof.hip * 1.5 * s, topY, prof.hip * 3.0 * s + (prof.belly || 0) * s, 0.30 * s);
      if (swim.pattern && swim.pattern !== 'solid') {
        drawSwimPatternOverlay(ctx, hipX - prof.hip * 1.2 * s, topY, prof.hip * 2.4 * s + (prof.belly || 0) * s, 0.28 * s, swim.pattern, swim.primary, swim.accent, s);
      }
      ctx.fillStyle = swim.accent;
      ctx.fillRect(hipX - prof.hip * 1.5 * s, topY, prof.hip * 3.0 * s + (prof.belly || 0) * s, 0.036 * s);
      if (s >= 18) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.ellipse(glCx - glRx * 0.20, glCy - glRy * 0.24, glRx * 0.36, glRy * 0.22, -0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.20)';
        ctx.lineWidth = Math.max(0.55, 0.010 * s);
        ctx.beginPath();
        ctx.arc(glCx, glCy + glRy * 0.06, glRx * 0.88, Math.PI * 0.42, Math.PI * 0.96);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const thighHalfW = prof.thigh * 0.72 * s;
    const hemHalfW = thighHalfW * 0.92;
    // 1. Rear/far shorts leg pivoting cleanly with back thigh (shaded for 3D depth)
    drawShortsLegSleeve(ctx, lHipX, legHipY, lKneeX, lKneeY, thighHalfW * 0.96, hemHalfW * 0.96, 0.56, swim.primary, swim.accent, 0, s, true, swim.pattern);

    // 2. Body-clipped pelvis yoke + jiggling side glute contour hugging exact waist/belly/glute!
    ctx.save();
    traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, gbx, gby);
    ctx.moveTo(glCx + glRx * Math.cos(glRot), glCy + glRx * Math.sin(glRot));
    ctx.ellipse(glCx, glCy, glRx, glRy, glRot, 0, Math.PI * 2);
    ctx.clip?.();
    ctx.fillStyle = swim.primary;
    ctx.fillRect(hipX - prof.hip * 1.55 * s, topY, prof.hip * 3.1 * s + (prof.belly || 0) * s, 0.34 * s);
    if (swim.pattern && swim.pattern !== 'solid') {
      drawSwimPatternOverlay(ctx, hipX - prof.hip * 1.25 * s, topY, prof.hip * 2.5 * s + (prof.belly || 0) * s, 0.32 * s, swim.pattern, swim.primary, swim.accent, s);
    }
    // Jiggling side-glute crest highlight & under-cheek seat crease!
    if (s >= 18) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.ellipse(glCx - glRx * 0.18, glCy - glRy * 0.22, glRx * 0.36, glRy * 0.22, -0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.arc(glCx, glCy + glRy * 0.06, glRx * 0.88, Math.PI * 0.44, Math.PI * 0.96);
      ctx.stroke();
    }
    // Contrast waistband flush along exact torso width
    ctx.fillStyle = swim.accent;
    ctx.fillRect(hipX - prof.hip * 1.55 * s, topY, prof.hip * 3.1 * s + (prof.belly || 0) * s, 0.040 * s);
    if (s >= 18) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.fillRect(hipX - prof.hip * 1.55 * s, topY + 0.040 * s, prof.hip * 3.1 * s + (prof.belly || 0) * s, 0.012 * s);
    }
    ctx.restore();

    // 3. Front/near shorts leg pivoting live along the forward thigh axis (with lateral center side stripe!)
    drawShortsLegSleeve(ctx, rHipX, legHipY, rKneeX, rKneeY, thighHalfW, hemHalfW, 0.57, swim.primary, swim.accent, 2, s, false, swim.pattern);
    return;
  }

  // FRONT & BACK VIEWS (coupled independent L/R glute cheek motion in Back View, v307!)
  const rawLx = gIndep ? gIndep.gLx : gbx;
  const rawLy = gIndep ? gIndep.gLy : (gby + gTilt / 0.82);
  const rawRx = gIndep ? gIndep.gRx : gbx;
  const rawRy = gIndep ? gIndep.gRy : (gby - gTilt / 0.82);
  const gStL = clamp((rawLy / Math.max(1, s)) * 2.5, -0.17, 0.19);
  const gStR = clamp((rawRy / Math.max(1, s)) * 2.5, -0.17, 0.19);
  const baseGlRx = prof.hip * 0.44 * (0.72 + gs * 0.28) * s;
  const baseGlRy = 0.118 * (0.72 + gs * 0.28) * s;
  const glRxL = baseGlRx * (1 - gStL * 0.22);
  const glRyL = baseGlRy * (1 + gStL);
  const glRxR = baseGlRx * (1 - gStR * 0.22);
  const glRyR = baseGlRy * (1 + gStR);
  const glRyAvg = (glRyL + glRyR) * 0.5;
  const glSep = prof.hip * 0.36 * s;
  const glLx = hipX - glSep + rawLx * 0.84;
  const glLy = hipY + 0.025 * s + rawLy * 0.84;
  const glRxPos = hipX + glSep + rawRx * 0.84;
  const glRyPos = hipY + 0.025 * s + rawRy * 0.84;
  const glCx = (glLx + glRxPos) * 0.5;
  const glCy = (glLy + glRyPos) * 0.5;
  const glRotL = 0.10 + rawLx / (s * 2.2);
  const glRotR = -0.10 + rawRx / (s * 2.2);

  if (isBriefs) {
    ctx.save();
    traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, shTilt, gbx, gby);
    if (view === 'back') {
      ctx.moveTo(glLx + glRxL * Math.cos(glRotL), glLy + glRxL * Math.sin(glRotL));
      ctx.ellipse(glLx, glLy, glRxL, glRyL, glRotL, 0, Math.PI * 2);
      ctx.moveTo(glRxPos + glRxR * Math.cos(glRotR), glRyPos + glRxR * Math.sin(glRotR));
      ctx.ellipse(glRxPos, glRyPos, glRxR, glRyR, glRotR, 0, Math.PI * 2);
    }
    ctx.clip?.();
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.moveTo(hipX - prof.hip * 1.18 * s, topY);
    ctx.quadraticCurveTo(hipX, topY + 0.045 * s, hipX + prof.hip * 1.18 * s, topY);
    ctx.quadraticCurveTo(hipX + prof.hip * 0.46 * s, hipY + 0.095 * s, glCx, hipY + 0.18 * s + gby * 0.45);
    ctx.quadraticCurveTo(hipX - prof.hip * 0.46 * s, hipY + 0.095 * s, hipX - prof.hip * 1.18 * s, topY);
    ctx.closePath();
    ctx.fill();
    if (swim.pattern && swim.pattern !== 'solid') {
      ctx.save();
      ctx.clip?.();
      drawSwimPatternOverlay(ctx, hipX - prof.hip * 1.1 * s, topY, prof.hip * 2.2 * s, 0.32 * s, swim.pattern, swim.primary, swim.accent, s);
      ctx.restore();
    }
    if (view === 'back' && s >= 16) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.ellipse(glLx - glRxL * 0.06, glLy - glRyL * 0.22, glRxL * 0.44, glRyL * 0.20, -0.18, 0, Math.PI * 2);
      ctx.ellipse(glRxPos + glRxR * 0.06, glRyPos - glRyR * 0.22, glRxR * 0.44, glRyR * 0.20, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.lineWidth = Math.max(0.55, 0.010 * s);
      ctx.beginPath();
      ctx.moveTo(glCx, glCy - glRyAvg * 0.45);
      ctx.quadraticCurveTo(glCx + (rawLx - rawRx) * 0.12, glCy + glRyAvg * 0.15, glCx, glCy + glRyAvg * 0.78);
      ctx.stroke();
    }
    ctx.fillStyle = swim.accent;
    ctx.fillRect(hipX - prof.hip * 1.18 * s, topY, prof.hip * 2.36 * s, 0.036 * s);
    ctx.restore();
    return;
  }

  const thighHalfW = prof.thigh * 0.70 * s;
  const hemHalfW = thighHalfW * 0.92;
  // 1. Both boardshorts legs pivot independently with the left & right 2-bone IK thighs!
  drawShortsLegSleeve(ctx, lHipX, legHipY, lKneeX, lKneeY, thighHalfW, hemHalfW, 0.56, swim.primary, swim.accent, -1, s, false, swim.pattern);
  drawShortsLegSleeve(ctx, rHipX, legHipY, rKneeX, rKneeY, thighHalfW, hemHalfW, 0.56, swim.primary, swim.accent, 1, s, false, swim.pattern);

  // 2. Body-clipped pelvis yoke bridging waistband cleanly into both pivoted legs (+ independent back cheeks!)
  ctx.save();
  traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestX, hipX, shTilt, gbx, gby);
  if (view === 'back') {
    ctx.moveTo(glLx + glRxL * Math.cos(glRotL), glLy + glRxL * Math.sin(glRotL));
    ctx.ellipse(glLx, glLy, glRxL, glRyL, glRotL, 0, Math.PI * 2);
    ctx.moveTo(glRxPos + glRxR * Math.cos(glRotR), glRyPos + glRxR * Math.sin(glRotR));
    ctx.ellipse(glRxPos, glRyPos, glRxR, glRyR, glRotR, 0, Math.PI * 2);
  }
  ctx.clip?.();
  ctx.fillStyle = swim.primary;
  ctx.fillRect(hipX - prof.hip * 1.35 * s, topY, prof.hip * 2.7 * s, 0.34 * s);
  if (swim.pattern && swim.pattern !== 'solid') {
    drawSwimPatternOverlay(ctx, hipX - prof.hip * 1.15 * s, topY, prof.hip * 2.3 * s, 0.32 * s, swim.pattern, swim.primary, swim.accent, s);
  }
  // Sculpted independently bouncing male glute cheek highlights & lower-cheek folds in Back View!
  if (view === 'back' && s >= 16) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.ellipse(glLx - glRxL * 0.08, glLy - glRyL * 0.24, glRxL * 0.38, glRyL * 0.24, -0.18, 0, Math.PI * 2);
    ctx.ellipse(glRxPos + glRxR * 0.08, glRyPos - glRyR * 0.24, glRxR * 0.38, glRyR * 0.24, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.19)';
    ctx.lineWidth = Math.max(0.55, 0.010 * s);
    ctx.beginPath();
    ctx.arc(glLx, glLy + glRyL * 0.06, glRxL * 0.80, 0.36, Math.PI * 0.84);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(glRxPos, glRyPos + glRyR * 0.06, glRxR * 0.80, Math.PI * 0.16, Math.PI - 0.36);
    ctx.stroke();
  }
  // Contrast fitted waistband flush with torso edges
  ctx.fillStyle = swim.accent;
  ctx.fillRect(hipX - prof.hip * 1.35 * s, topY, prof.hip * 2.7 * s, 0.038 * s);
  if (s >= 18) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(hipX - prof.hip * 1.35 * s, topY + 0.038 * s, prof.hip * 2.7 * s, 0.011 * s);
  }
  ctx.restore();

  // 3. Tailored fly stitch + drawstrings (Front) OR dynamic bouncing seat seam + pocket welt (Back)
  if (s >= 18) {
    const seamX = view === 'back' ? glCx : hipX;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.lineWidth = Math.max(0.8, 0.016 * s);
    ctx.beginPath();
    ctx.moveTo(seamX, topY + 0.042 * s);
    ctx.lineTo(seamX, hipY + 0.115 * s + (view === 'back' ? gby * 0.65 : 0));
    ctx.stroke();
    if (view === 'front' && s >= 20) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(0.9, 0.018 * s);
      ctx.beginPath();
      ctx.moveTo(hipX, topY + 0.02 * s);
      ctx.lineTo(hipX - 0.032 * s, topY + 0.105 * s);
      ctx.moveTo(hipX, topY + 0.02 * s);
      ctx.lineTo(hipX + 0.032 * s, topY + 0.105 * s);
      ctx.stroke();
    } else if (view === 'back' && s >= 20) {
      // Back right boardshort pocket welt riding live on the independently jiggling right cheek!
      ctx.fillStyle = swim.accent;
      ctx.fillRect(glRxPos - prof.hip * 0.16 * s, hipY - 0.03 * s + rawRy * 0.78, prof.hip * 0.44 * s, 0.026 * s);
    }
  }
}

/**
 * Draw a sculpted, anatomically full filled leg polygon (v297):
 * Thick upper-thigh root blending seamlessly into hip/glute -> defined quadriceps & hamstring sweep ->
 * smooth anatomical knee -> sculpted gastrocnemius calf curve -> slender ankle + arched foot!
 */
function drawArticulatedLeg(ctx, hx, hy, kx, ky, fx, fy, prof, s, color, drawBareFoot = true, footDir = 1, isSide = false) {
  const tdx = kx - hx;
  const tdy = ky - hy;
  const tLen = Math.hypot(tdx, tdy) || 1;
  // Rightward normal (+x for downward leg: in Side View facing +x, +normal is FRONT quad/shin, -normal is BACK hamstring/calf)
  const tnx = tdy / tLen;
  const tny = -tdx / tLen;

  const sdx = fx - kx;
  const sdy = fy - ky;
  const sLen = Math.hypot(sdx, sdy) || 1;
  const snx = sdy / sLen;
  const sny = -sdx / sLen;

  // Determine outer/back vs inner/front anatomical profile widths (seamless hip-socket root -> lush full thigh!)
  const outerSign = isSide ? -1 : (footDir >= 0 ? 1 : -1);
  const wHipOut = prof.thigh * (isSide ? 0.68 : 0.64) * s;
  const wHipIn = prof.thigh * (isSide ? 0.56 : 0.58) * s;
  const wThighOut = prof.thigh * (isSide ? 0.68 : 0.76) * s;
  const wThighIn = prof.thigh * (isSide ? 0.72 : 0.60) * s;
  const wKnee = prof.calf * 0.60 * s;
  const wCalfOut = prof.calf * (isSide ? 0.72 : 0.66) * s;
  const wCalfIn = prof.calf * (isSide ? 0.40 : 0.50) * s;
  const wAnkle = prof.calf * 0.29 * s;

  // Side A = +normal (Front in Side View, Outer-Right in Front View); Side B = -normal (Back in Side View)
  const aHip = outerSign > 0 ? wHipOut : wHipIn;
  const bHip = outerSign > 0 ? wHipIn : wHipOut;
  const aThigh = outerSign > 0 ? wThighOut : wThighIn;
  const bThigh = outerSign > 0 ? wThighIn : wThighOut;
  const aCalf = outerSign > 0 ? wCalfOut : wCalfIn;
  const bCalf = outerSign > 0 ? wCalfIn : wCalfOut;

  // Anatomical thigh belly peaks at ~33% (outer/quad) and ~30% (inner/hamstring) down thigh; calf peaks at ~32% down shin!
  const mThighAX = hx + tdx * (isSide ? 0.36 : 0.33);
  const mThighAY = hy + tdy * (isSide ? 0.36 : 0.33);
  const mThighBX = hx + tdx * (isSide ? 0.30 : 0.31);
  const mThighBY = hy + tdy * (isSide ? 0.30 : 0.31);

  // Normalized blended knee normal + smooth rounded knee wrap (zero sharp inner-knee pinch on deep bends!)
  let knx = tnx + snx;
  let kny = tny + sny;
  const kNorm = Math.hypot(knx, kny) || 1;
  knx /= kNorm;
  kny /= kNorm;

  const wKneeA = isSide ? wKnee * 1.02 : (outerSign > 0 ? wKnee * 1.04 : wKnee * 0.94);
  const wKneeB = isSide ? wKnee * 0.88 : (outerSign > 0 ? wKnee * 0.94 : wKnee * 1.04);
  const tKneeInX = hx + tdx * 0.78;
  const tKneeInY = hy + tdy * 0.78;
  const sKneeOutX = kx + sdx * 0.20;
  const sKneeOutY = ky + sdy * 0.20;
  const mCalfAX = kx + sdx * (isSide ? 0.38 : 0.35);
  const mCalfAY = ky + sdy * (isSide ? 0.38 : 0.35);
  const mCalfBX = kx + sdx * (isSide ? 0.32 : 0.35);
  const mCalfBY = ky + sdy * (isSide ? 0.32 : 0.35);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(hx + tnx * aHip, hy + tny * aHip);
  // Thigh Side A (sculpted quad/outer sweep) -> smooth rounded knee -> shapely calf -> slender ankle
  ctx.quadraticCurveTo(mThighAX + tnx * aThigh, mThighAY + tny * aThigh, tKneeInX + tnx * (aThigh * 0.30 + wKneeA * 0.70), tKneeInY + tny * (aThigh * 0.30 + wKneeA * 0.70));
  ctx.quadraticCurveTo(kx + knx * wKneeA, ky + kny * wKneeA, sKneeOutX + snx * (aCalf * 0.30 + wKneeA * 0.70), sKneeOutY + sny * (aCalf * 0.30 + wKneeA * 0.70));
  ctx.quadraticCurveTo(mCalfAX + snx * aCalf, mCalfAY + sny * aCalf, fx + snx * wAnkle, fy + sny * wAnkle);
  // Rounded ankle base across to Side B
  ctx.quadraticCurveTo(fx, fy + wAnkle * 0.92, fx - snx * wAnkle, fy - sny * wAnkle);
  // Ankle -> Calf Side B (pronounced gastrocnemius curve) -> smooth knee hollow -> Thigh Side B (hamstring/adductor) -> Hip
  ctx.quadraticCurveTo(mCalfBX - snx * bCalf, mCalfBY - sny * bCalf, sKneeOutX - snx * (bCalf * 0.30 + wKneeB * 0.70), sKneeOutY - sny * (bCalf * 0.30 + wKneeB * 0.70));
  ctx.quadraticCurveTo(kx - knx * wKneeB, ky - kny * wKneeB, tKneeInX - tnx * (bThigh * 0.30 + wKneeB * 0.70), tKneeInY - tny * (bThigh * 0.30 + wKneeB * 0.70));
  ctx.quadraticCurveTo(mThighBX - tnx * bThigh, mThighBY - tny * bThigh, hx - tnx * bHip, hy - tny * bHip);
  ctx.quadraticCurveTo(hx, hy - prof.thigh * 0.42 * s, hx + tnx * aHip, hy + tny * aHip);
  ctx.closePath();
  ctx.fill();

  // Sleek arched barefoot silhouette grounded cleanly on the deck
  if (drawBareFoot) {
    const dir = footDir >= 0 ? 1 : -1;
    const fLen = isSide ? 0.135 * s : 0.092 * s;
    ctx.beginPath();
    ctx.moveTo(fx - dir * 0.026 * s, fy - 0.006 * s);
    ctx.quadraticCurveTo(fx + dir * fLen * 0.52, fy - 0.016 * s, fx + dir * fLen, fy + 0.032 * s);
    ctx.quadraticCurveTo(fx + dir * fLen * 0.45, fy + 0.050 * s, fx - dir * 0.032 * s, fy + 0.040 * s);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Draw a thicker, anatomically sculpted 2-segment arm (v297):
 * Full rounded deltoid shoulder cap -> natural bicep/tricep upper-arm curve -> smooth rounded elbow ->
 * anatomical curved forearm muscle belly tapering to a refined wrist + proportioned hand!
 */
function drawArticulatedArm(
  ctx,
  sx,
  sy,
  ex,
  ey,
  hx,
  hy,
  armW,
  s,
  upperCol,
  forearmCol = upperCol,
  handCol = forearmCol,
  handGesture = 'graceful',
  wristFlex = 0,
  sideSign = 1,
  trailX = hx,
  trailY = hy,
  handSpeed = 0,
  handScale = 1
) {
  const hs = clamp(handScale || 1, 0.84, 1.26);
  const udx = ex - sx;
  const udy = ey - sy;
  const uLen = Math.hypot(udx, udy) || 1;
  const unx = udy / uLen;
  const uny = -udx / uLen;

  const fdx = hx - ex;
  const fdy = hy - ey;
  const fLen = Math.hypot(fdx, fdy) || 1;
  const fnx = fdy / fLen;
  const fny = -fdx / fLen;

  const rDeltoid = armW * 0.62 * s;
  const rBicep = armW * 0.56 * s;
  const rTricep = armW * 0.54 * s;
  const rElb = armW * 0.42 * s * (0.94 + hs * 0.06);
  const rForeBelly = armW * 0.46 * s * (0.92 + hs * 0.08);
  const rWri = armW * 0.27 * s * hs;

  const uMidX = sx + udx * 0.44;
  const uMidY = sy + udy * 0.44;
  const fBellyX = ex + fdx * 0.28;
  const fBellyY = ey + fdy * 0.28;

  // Sculpted anatomical upper arm (rounded deltoid cap -> curved bicep/tricep -> rounded elbow)
  ctx.fillStyle = upperCol;
  ctx.beginPath();
  ctx.moveTo(sx + unx * rDeltoid, sy + uny * rDeltoid);
  ctx.quadraticCurveTo(uMidX + unx * rBicep, uMidY + uny * rBicep, ex + unx * rElb, ey + uny * rElb);
  ctx.arc(ex, ey, rElb, Math.atan2(uny, unx), Math.atan2(-uny, -unx), false);
  ctx.quadraticCurveTo(uMidX - unx * rTricep, uMidY - uny * rTricep, sx - unx * rDeltoid, sy - uny * rDeltoid);
  ctx.arc(sx, sy, rDeltoid, Math.atan2(-uny, -unx), Math.atan2(uny, unx), false);
  ctx.closePath();
  ctx.fill();

  // Sculpted anatomical forearm (full brachioradialis/flexor curve tapering smoothly into slim wrist!)
  ctx.fillStyle = forearmCol;
  ctx.beginPath();
  ctx.moveTo(ex + fnx * rElb, ey + fny * rElb);
  ctx.quadraticCurveTo(fBellyX + fnx * rForeBelly, fBellyY + fny * rForeBelly, hx + fnx * rWri, hy + fny * rWri);
  ctx.arc(hx, hy, rWri, Math.atan2(fny, fnx), Math.atan2(-fny, -fnx), false);
  ctx.quadraticCurveTo(fBellyX - fnx * (rForeBelly * 0.94), fBellyY - fny * (rForeBelly * 0.94), ex - fnx * rElb, ey - fny * rElb);
  ctx.arc(ex, ey, rElb, Math.atan2(-fny, -fnx), Math.atan2(fny, fnx), false);
  ctx.closePath();
  ctx.fill();

  // Articulated wrist + expressive anatomical hand with gesture silhouettes & 3D perspective depth scale (v323/v324)!
  drawExpressiveHand(ctx, hx, hy, fdx, fdy, fLen, armW * hs, s, handCol, handGesture, wristFlex, sideSign, trailX, trailY, handSpeed);
}

/**
 * Draw festive overhead string lights / colorful beach pennants between two screen points.
 */
export function drawFestiveStringLights(ctx, x0, y0, x1, y1, scale, timeSec, sagM = 0.45) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const span = Math.hypot(dx, dy);
  if (span < 18) return;
  const sag = sagM * scale;
  const midX = (x0 + x1) * 0.5;
  const midY = (y0 + y1) * 0.5 + sag;

  ctx.save();
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
  ctx.lineWidth = Math.max(1, 0.032 * scale);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(midX, midY, x1, y1);
  ctx.stroke();

  const bbBeat = getBoomboxBeat(timeSec);
  const colors = bbBeat.vibe.bulbPalette;
  const count = Math.max(5, Math.min(11, Math.round(span / Math.max(10, 0.52 * scale))));
  const bulbR = Math.max(1.8, 0.075 * scale);
  const flagH = Math.max(3.2, 0.22 * scale);
  const flagW = Math.max(2.4, 0.14 * scale);
  const beatThump = bbBeat.beat;
  const barBeat = bbBeat.barBeat;
  const glowBoost = getTopsideLightingProfile().bulbGlowBoost || 1.0;

  for (let i = 1; i < count; i++) {
    const t = i / count;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * midX + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * midY + t * t * y1;
    const col = colors[i % colors.length];
    const flutter = Math.sin(timeSec * 3.8 + i * 1.1) * 0.04 * scale;

    if ((i & 1) === 0) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px - flagW * 0.5, py);
      ctx.lineTo(px + flagW * 0.5, py);
      ctx.lineTo(px + flutter, py + flagH);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = col;
      const onBeat = (((i >> 1) + barBeat) & 1) === 0;
      const pulse = onBeat ? (0.72 + 0.56 * beatThump) : (0.64 + 0.22 * (1 - beatThump));
      if (scale >= 18 || glowBoost > 1.2) {
        ctx.globalAlpha = Math.min(0.68, 0.26 * pulse * glowBoost);
        ctx.beginPath();
        ctx.arc(px, py + bulbR * 0.9, bulbR * ((1.9 + (onBeat ? beatThump * 0.65 : 0)) * Math.min(1.65, Math.sqrt(glowBoost))), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.min(1, 0.85 + (onBeat ? beatThump * 0.15 : 0));
      ctx.beginPath();
      ctx.arc(px, py + bulbR * 0.9, bulbR * (onBeat ? (1 + beatThump * 0.18) : 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw a hyper-real resort striped beach umbrella planted at (x, groundY) (v295).
 */
export function drawBeachUmbrella(ctx, x, groundY, scale, seed = 0, tilt = 0.09) {
  const umbKey = HYPER_REAL_UMBRELLA_KEYS[Math.abs(seed) % HYPER_REAL_UMBRELLA_KEYS.length];
  const umbImg = getHyperRealSprite(umbKey);

  ctx.save();
  ctx.translate(x, groundY);
  if (umbImg) {
    // Ground contact shadow beneath pole
    ctx.fillStyle = 'rgba(8, 18, 28, 0.30)';
    ctx.beginPath();
    ctx.ellipse(tilt * 0.45 * scale, 0.03 * scale, 0.72 * scale, 0.09 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(tilt);
    const uh = 2.48 * scale;
    const uw = uh * ((umbImg.naturalWidth || umbImg.width) / Math.max(1, umbImg.naturalHeight || umbImg.height));
    ctx.drawImage(umbImg, -uw * 0.5, -uh + 0.08 * scale, uw, uh);
    ctx.restore();
    return;
  }

  const pal = UMBRELLA_PALETTES[Math.abs(seed) % UMBRELLA_PALETTES.length];
  const poleH = 1.95 * scale;
  const canopyW = 1.15 * scale;
  const canopyH = 0.44 * scale;

  ctx.rotate(tilt);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(1.4, 0.065 * scale);
  ctx.beginPath();
  ctx.moveTo(0, 0.06 * scale);
  ctx.lineTo(0, -poleH);
  ctx.stroke();

  ctx.fillStyle = pal[0];
  ctx.beginPath();
  ctx.moveTo(-canopyW, -poleH + canopyH);
  ctx.quadraticCurveTo(0, -poleH - canopyH * 0.65, canopyW, -poleH + canopyH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.moveTo(-canopyW * 0.45, -poleH + canopyH);
  ctx.quadraticCurveTo(0, -poleH - canopyH * 0.52, canopyW * 0.45, -poleH + canopyH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, -poleH - canopyH * 0.08, Math.max(1.4, 0.06 * scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a dive-party cooler + pulsing boombox + spare scuba tank rack prop cluster.
 */
export function drawPartyGearProps(ctx, x, groundY, scale, timeSec, mode = 'party') {
  ctx.save();
  ctx.translate(x, groundY);
  if (mode === 'party') {
    const partyImg = getHyperRealSprite('party-cooler-boombox');
    ctx.fillStyle = 'rgba(8, 18, 28, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0.06 * scale, 0.02 * scale, 0.72 * scale, 0.1 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const bbBeat = getBoomboxBeat(timeSec);
    const beat = bbBeat.beat;
    const vibe = bbBeat.vibe;
    if (partyImg) {
      const pw = 1.48 * scale;
      const ph = pw * ((partyImg.naturalHeight || partyImg.height) / Math.max(1, partyImg.naturalWidth || partyImg.width));
      ctx.drawImage(partyImg, -pw * 0.48, -ph + 0.04 * scale, pw, ph);
      // Beat-synced speaker LED pulse colored by active Boombox Vibe (boosted at Sunset & Starlight Night!)
      const ledBoost = getTopsideLightingProfile().bulbGlowBoost || 1.0;
      if (beat > 0.24 || ledBoost > 1.3) {
        ctx.fillStyle = `rgba(${vibe.ledRgba}, ${Math.min(0.88, (0.28 + beat * 0.46) * Math.min(1.6, ledBoost)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pw * 0.16, -ph * 0.42, (0.065 + beat * 0.032) * scale * (ledBoost > 1.3 ? 1.25 : 1), 0, Math.PI * 2);
        ctx.arc(pw * 0.37, -ph * 0.42, (0.065 + beat * 0.032) * scale * (ledBoost > 1.3 ? 1.25 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      const notePhase = (timeSec * (vibe.bpm / 145)) % 1;
      const ny = -ph - 0.12 * scale - notePhase * 0.98 * scale;
      const nx = pw * 0.24 + Math.sin(timeSec * 3.5) * 0.18 * scale;
      const na = Math.sin(notePhase * Math.PI) * 0.92;
      drawMusicNote(ctx, nx, ny, Math.max(4.5, 0.26 * scale), vibe.noteColor, na);
      ctx.restore();
      return;
    }

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-0.52 * scale, -0.38 * scale, 0.56 * scale, 0.38 * scale);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-0.55 * scale, -0.45 * scale, 0.62 * scale, 0.1 * scale);

    const bx = 0.14 * scale;
    const by = -0.34 * scale;
    const bw = 0.54 * scale;
    const bh = 0.34 * scale;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1.1, 0.045 * scale);
    ctx.strokeRect(bx + bw * 0.18, by - 0.11 * scale, bw * 0.64, 0.11 * scale);
    const spR = (0.09 + beat * 0.028) * scale;
    ctx.fillStyle = vibe.ledColor;
    ctx.beginPath();
    ctx.arc(bx + bw * 0.26, by + bh * 0.55, spR, 0, Math.PI * 2);
    ctx.arc(bx + bw * 0.74, by + bh * 0.55, spR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(bx + bw * 0.26, by + bh * 0.55, spR * 0.45, 0, Math.PI * 2);
    ctx.arc(bx + bw * 0.74, by + bh * 0.55, spR * 0.45, 0, Math.PI * 2);
    ctx.fill();

    const notePhase = (timeSec * (vibe.bpm / 145)) % 1;
    const ny = by - 0.18 * scale - notePhase * 0.98 * scale;
    const nx = bx + bw * 0.5 + Math.sin(timeSec * 3.5) * 0.18 * scale;
    const na = Math.sin(notePhase * Math.PI) * 0.92;
    drawMusicNote(ctx, nx, ny, Math.max(4.5, 0.26 * scale), vibe.noteColor, na);
  } else {
    const rackImg = getHyperRealSprite('scuba-gear-rack');
    ctx.fillStyle = 'rgba(8, 18, 28, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0.08 * scale, 0.02 * scale, 0.72 * scale, 0.09 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rackImg) {
      const rw = 1.54 * scale;
      const rh = rw * ((rackImg.naturalHeight || rackImg.height) / Math.max(1, rackImg.naturalWidth || rackImg.width));
      ctx.drawImage(rackImg, -rw * 0.46, -rh + 0.05 * scale, rw, rh);
      ctx.restore();
      return;
    }

    const tankCols = ['#eab308', '#cbd5e1'];
    for (let i = 0; i < 2; i++) {
      const tx = (-0.34 + i * 0.26) * scale;
      ctx.fillStyle = tankCols[i];
      ctx.beginPath();
      ctx.roundRect(tx - 0.1 * scale, -0.78 * scale, 0.2 * scale, 0.78 * scale, 0.07 * scale);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(tx - 0.04 * scale, -0.88 * scale, 0.08 * scale, 0.11 * scale);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(tx - 0.1 * scale, -0.1 * scale, 0.2 * scale, 0.1 * scale);
    }
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0.12 * scale, -0.32 * scale, 0.48 * scale, 0.32 * scale);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0.1 * scale, -0.36 * scale, 0.52 * scale, 0.06 * scale);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0.68 * scale, -0.06 * scale, 0.22 * scale, 0.065 * scale, -0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Render the interactive spinning Beach Ball Volley arcing across the dock or studio preview (v319)!
 */
export function drawDockBeachBallVolley(ctx, centerX, groundY, spanW, scale, timeSec) {
  const st = stepBeachBallVolley(timeSec);
  if (!st.active) return false;
  const bx = centerX + st.x * (spanW * 0.5);
  const by = groundY - st.y * scale;
  const r = Math.max(8, 0.22 * scale);

  ctx.save();
  // Ground contact shadow shrinking smoothly with altitude
  const shScale = Math.max(0.28, 1 - st.y * 0.26);
  ctx.fillStyle = 'rgba(8, 18, 28, 0.26)';
  ctx.beginPath();
  ctx.ellipse(bx, groundY + 0.02 * scale, r * 1.05 * shScale, r * 0.24 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bounce impact sparkle ring
  if (st.sparkAlpha > 0.04) {
    const sx = centerX + st.sparkX * (spanW * 0.5);
    const sy = groundY - st.sparkY * scale;
    const spR = r * (1.2 + (1 - st.sparkAlpha) * 1.4);
    ctx.strokeStyle = `rgba(254, 240, 138, ${(st.sparkAlpha * 0.85).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.5, 0.04 * scale);
    ctx.beginPath();
    ctx.arc(sx, sy, spR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Spinning 6-panel beach ball with elastic squash-and-stretch on bounce
  ctx.translate(bx, by);
  const sxBall = 1 + st.squash * 0.34;
  const syBall = 1 - st.squash * 0.26;
  ctx.scale(sxBall, syBall);
  ctx.rotate(st.spin);

  const panels = ['#ef4444', '#ffffff', '#facc15', '#ffffff', '#0ea5e9', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = panels[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = Math.max(1.1, r * 0.11);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  // Specular sun sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(-r * 0.30, -r * 0.32, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp live volley streak pill above ball when >= 2 bounces
  if (st.count >= 2 && scale >= 24) {
    ctx.save();
    ctx.font = `800 ${Math.max(10, Math.round(0.24 * scale))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    const lbl = `🏐 ×${st.count}`;
    const bw = Math.max(38, ctx.measureText(lbl).width + 14);
    const bh = Math.max(18, Math.round(0.38 * scale));
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(bx - bw * 0.5, by - r - bh - 4, bw, bh, bh * 0.5);
    else ctx.rect(bx - bw * 0.5, by - r - bh - 4, bw, bh);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillText(lbl, bx, by - r - bh * 0.5 - 3);
    ctx.restore();
  }
  return true;
}

/**
 * Render synchronized Squad High-Five golden sunburst, sparkle ring & celebration banner (v319)!
 */
export function drawSquadHighFiveFx(ctx, centerX, anchorY, scale, timeSec) {
  const hf = getSquadHighFiveState(timeSec);
  if (!hf.active) return false;
  const p = hf.progress;
  const fade = p < 0.15 ? p / 0.15 : (p > 0.72 ? (1 - p) / 0.28 : 1);
  const burstR = (0.32 + p * 0.95) * scale;
  const cy = anchorY - 2.18 * scale - p * 0.22 * scale;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  // Golden radial clap sunburst rays
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = Math.max(1.8, 0.048 * scale);
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + p * 0.6;
    const r0 = burstR * 0.42;
    const r1 = burstR * 0.92;
    ctx.beginPath();
    ctx.moveTo(centerX + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(centerX + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }

  // Rising celebratory sparkles
  const sparkCols = ['#facc15', '#38bdf8', '#fb7185', '#4ade80'];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + timeSec * 2.8;
    const sx = centerX + Math.cos(a) * burstR * 0.85;
    const sy = cy + Math.sin(a) * burstR * 0.55 - p * 0.45 * scale;
    ctx.fillStyle = sparkCols[i % sparkCols.length];
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(2.2, 0.055 * scale), 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating HIGH-FIVE pill badge (cleanly capped & clamped inside canvas so it never clips!)
  const lbl = '🙌 SQUAD HIGH-FIVE!';
  const fontPx = Math.min(16, Math.max(11, Math.round(0.22 * scale)));
  ctx.font = `800 ${fontPx}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(lbl).width;
  const pw = tw + 18;
  const ph = Math.min(28, Math.max(20, Math.round(fontPx * 1.65)));
  const maxW = ctx.canvas?.width || 0;
  const pillX = maxW > pw + 20 ? Math.max(pw * 0.5 + 10, Math.min(maxW - pw * 0.5 - 10, centerX)) : centerX;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(pillX - pw * 0.5, cy - ph * 0.5, pw, ph, ph * 0.5);
  else ctx.rect(pillX - pw * 0.5, cy - ph * 0.5, pw, ph);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillText(lbl, pillX, cy + 0.5);
  ctx.restore();
  return true;
}

/**
 * Draw editorial-proportion view-aware head (tapered oval face, graceful neck-trapezius,
 * lush layered S-curved hair, chic cat-eye/aviator shades OR expressive eyes & soft lips,
 * and optional neat beard strictly for men only!).
 */
/**
 * Draw bare anatomical neck & trapezius base BEFORE torso/swimwear so halter/wrap/collar straps
 * wrap cleanly OVER the neck skin (while head & hair draw AFTER swimwear so hair drapes over straps!).
 * Anchors the neck base strictly to `baseX` (the torso spine centerline) and curves smoothly up to
 * `hx` (the tilting head center) with generous top/bottom overlap so the head NEVER disconnects on any dance (v306)!
 */
function drawTopsideNeck(ctx, hx, headY, shoulderY, s, isMale, isBackView, skin, skinShade, isGearReady, baseX = hx) {
  if (isGearReady) return;
  const hRy = isMale ? 0.158 * s : 0.150 * s;
  const neckTopW = isMale ? 0.102 * s : 0.076 * s;
  const neckBaseW = isMale ? 0.152 * s : 0.118 * s;
  const ny0 = headY + hRy * 0.55;
  const ny1 = Math.max(ny0 + 0.06 * s, shoulderY + 0.058 * s);
  const midX = (hx + baseX) * 0.5;
  const midY = (ny0 + ny1) * 0.54;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(hx - neckTopW * 0.5, ny0);
  ctx.lineTo(hx + neckTopW * 0.5, ny0);
  ctx.quadraticCurveTo(midX + neckTopW * 0.56, midY, baseX + neckBaseW * 0.68, ny1);
  ctx.lineTo(baseX - neckBaseW * 0.68, ny1);
  ctx.quadraticCurveTo(midX - neckTopW * 0.56, midY, hx - neckTopW * 0.5, ny0);
  ctx.closePath();
  ctx.fill();
  if (!isBackView && s >= 20) {
    ctx.fillStyle = skinShade;
    ctx.beginPath();
    ctx.ellipse(hx, headY + hRy * 0.94, neckTopW * 0.46, 0.022 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTopsideHead(ctx, hx, headY, shoulderY, s, timeSec, ph, seed, isMale, view, skin, skinShade, hair, swim, wet, isGearZip, isGearTank, isGearReady, isDance, skipNeck = false, explicitHairStyle = null, explicitAccessory = null, hairPhys = null, faceOpts = null) {
  const isFrontView = view === 'front';
  const isBackView = view === 'back';
  const baseHairBounce = isDance ? Math.sin(timeSec * 6.4 + ph - 0.9) * 0.036 * s : Math.sin(timeSec * 3.0 + ph) * 0.018 * s;
  const hairBounce = baseHairBounce + (hairPhys ? clamp(hairPhys.y * 0.62, -0.075 * s, 0.085 * s) : 0);
  const hairSway = hairPhys ? clamp(hairPhys.x * 0.78, -0.095 * s, 0.095 * s) : 0;

  const isUnderwaterDiver = Boolean(faceOpts?.underwaterMask);
  const hasExplicitAcc = typeof explicitAccessory === 'string' && explicitAccessory.length > 0;
  const acc = hasExplicitAcc ? explicitAccessory : null;
  const wearShades = !isUnderwaterDiver && (acc
    ? (acc === 'cat-eye' || acc === 'aviators' || acc === 'sport-wrap')
    : ((seed % 5) < 3));
  const shadeKind = acc === 'cat-eye' || acc === 'aviators' || acc === 'sport-wrap'
    ? acc
    : (!isMale ? 'cat-eye' : 'aviators');
  const wearForeheadMask = !isUnderwaterDiver && (isGearZip || isGearTank || acc === 'dive-mask' || acc === 'snorkel');
  const wearSnorkel = !isUnderwaterDiver && acc === 'snorkel' && !isGearReady;
  const wearVisorCap = !isUnderwaterDiver && acc === 'visor-cap' && !isGearReady;
  const hairPool = isMale ? MALE_HAIR_STYLES : FEMALE_HAIR_STYLES;
  const hairStyle = (typeof explicitHairStyle === 'string' && hairPool.includes(explicitHairStyle))
    ? explicitHairStyle
    : hairPool[seed % hairPool.length];
  const allowSunHat = !isUnderwaterDiver && (acc
    ? (acc === 'sun-hat' && !isGearReady)
    : (!explicitHairStyle && !isMale && (seed % 5) === 0 && hairStyle === 'waves' && !isGearZip && !isGearTank));
  const facialHairStyle = isMale && !isGearReady
    ? (typeof faceOpts?.facialHair === 'string' ? faceOpts.facialHair : ((seed % 3 === 2) ? 'full' : 'none'))
    : 'none';
  const hasMaleBeard = facialHairStyle === 'full' || facialHairStyle === 'goatee';
  const eyeCol = typeof faceOpts?.eyeColor === 'string' && faceOpts.eyeColor ? faceOpts.eyeColor : '#0f172a';
  const lipCol = typeof faceOpts?.lipColor === 'string' && faceOpts.lipColor ? faceOpts.lipColor : 'rgba(190, 62, 72, 0.72)';

  // Refined 7.5-head editorial oval dimensions (graceful heart-oval on women, crisp jaw on men)
  const hRx = isMale ? 0.136 * s : 0.126 * s;
  const hRy = isMale ? 0.158 * s : 0.150 * s;

  // Helper: draw one sculpted scalloped braid chain with live spring-damper sway & matching accent hair tie!
  const drawScallopedBraid = (x0, y0, dx, dy, segs, rad, tieCol) => {
    ctx.fillStyle = hair;
    for (let i = 0; i < segs; i++) {
      const f = i / Math.max(1, segs - 1);
      const bx = x0 + dx * f + hairSway * (f * f * 0.85) + Math.sin(i * 1.9) * rad * 0.18;
      const by = y0 + dy * f;
      const r = rad * (1 - f * 0.24);
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 0.96, r * 1.12, (i & 1) ? 0.22 : -0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    const tx = x0 + dx * 0.94 + hairSway * 0.80;
    const ty = y0 + dy * 0.94;
    ctx.strokeStyle = tieCol || swim.accent;
    ctx.lineWidth = Math.max(1.0, 0.022 * s);
    ctx.beginPath();
    ctx.moveTo(tx - rad * 0.85, ty);
    ctx.lineTo(tx + rad * 0.85, ty);
    ctx.stroke();
    // Tapered soft braid tassel tip
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(tx - rad * 0.55, ty + rad * 0.2);
    ctx.lineTo(tx + rad * 0.55, ty + rad * 0.2);
    ctx.lineTo(tx + dx * 0.10 + hairSway * 0.2, ty + rad * 1.65);
    ctx.closePath();
    ctx.fill();
  };

  // Front-view hair falling BEHIND cheeks/outer shoulders (chin & neck stay 100% clean skin!)
  if (isFrontView && !isGearReady) {
    ctx.fillStyle = hair;
    if (!isMale) {
      if (hairStyle === 'waves') {
        // Lush cascading beach waves sweeping past collarbones with spring-damper follow-through!
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.92, headY - hRy * 0.25);
        ctx.bezierCurveTo(hx - hRx * 1.65 + hairSway * 0.45, headY + 0.08 * s, hx - hRx * 1.25 + hairSway * 0.8, headY + 0.26 * s + hairBounce * 0.4, hx - hRx * 1.52 + hairSway, headY + 0.36 * s + hairBounce * 0.5);
        ctx.quadraticCurveTo(hx - hRx * 0.86 + hairSway * 0.7, headY + 0.32 * s + hairBounce * 0.4, hx - hRx * 0.72, headY + 0.14 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx + hRx * 0.92, headY - hRy * 0.25);
        ctx.bezierCurveTo(hx + hRx * 1.65 + hairSway * 0.45, headY + 0.08 * s, hx + hRx * 1.25 + hairSway * 0.8, headY + 0.26 * s + hairBounce * 0.4, hx + hRx * 1.52 + hairSway, headY + 0.36 * s + hairBounce * 0.5);
        ctx.quadraticCurveTo(hx + hRx * 0.86 + hairSway * 0.7, headY + 0.32 * s + hairBounce * 0.4, hx + hRx * 0.72, headY + 0.14 * s);
        ctx.closePath();
        ctx.fill();
      } else if (hairStyle === 'ponytail') {
        // High sleek tapered S-curved ponytail peeking gracefully above right shoulder with spring-damper whip!
        ctx.beginPath();
        ctx.moveTo(hx + hRx * 0.65, headY - hRy * 0.78);
        ctx.bezierCurveTo(hx + hRx * 1.98 + hairSway * 0.6, headY - hRy * 0.55 + hairBounce * 0.5, hx + hRx * 1.80 + hairSway * 0.95, headY + 0.12 * s + hairBounce * 0.8, hx + hRx * 1.36 + hairSway * 1.15, headY + 0.23 * s + hairBounce * 0.9);
        ctx.quadraticCurveTo(hx + hRx * 1.25 + hairSway * 0.55, headY - 0.02 * s + hairBounce * 0.5, hx + hRx * 0.55, headY - hRy * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (hairStyle === 'space-buns') {
        // Chic high twin puffs / beach space buns + tiny wispy cheek tendrils
        ctx.beginPath();
        ctx.arc(hx - hRx * 1.04 + hairSway * 0.22, headY - hRy * 0.82 + hairBounce * 0.28, 0.078 * s, 0, Math.PI * 2);
        ctx.arc(hx + hRx * 1.04 + hairSway * 0.22, headY - hRy * 0.82 + hairBounce * 0.28, 0.078 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (hairStyle === 'bob') {
        // Sleek chin-framing angled beach bob
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.95, headY - hRy * 0.3);
        ctx.quadraticCurveTo(hx - hRx * 1.48 + hairSway * 0.35, headY + 0.04 * s, hx - hRx * 1.02 + hairSway * 0.55, headY + 0.18 * s + hairBounce * 0.25);
        ctx.lineTo(hx - hRx * 0.75, headY + 0.08 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx + hRx * 0.95, headY - hRy * 0.3);
        ctx.quadraticCurveTo(hx + hRx * 1.48 + hairSway * 0.35, headY + 0.04 * s, hx + hRx * 1.02 + hairSway * 0.55, headY + 0.18 * s + hairBounce * 0.25);
        ctx.lineTo(hx + hRx * 0.75, headY + 0.08 * s);
        ctx.closePath();
        ctx.fill();
      } else if (hairStyle === 'top-knot') {
        // Sculpted high top-knot bun perched right on top of crown + matching accent scrunchie!
        ctx.beginPath();
        ctx.ellipse(hx + hairSway * 0.18, headY - hRy * 1.18 + hairBounce * 0.22, 0.086 * s, 0.072 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = swim.accent || swim.primary;
        ctx.lineWidth = Math.max(1.1, 0.026 * s);
        ctx.beginPath();
        ctx.moveTo(hx - 0.068 * s + hairSway * 0.12, headY - hRy * 0.92 + hairBounce * 0.18);
        ctx.quadraticCurveTo(hx + hairSway * 0.12, headY - hRy * 0.84 + hairBounce * 0.18, hx + 0.068 * s + hairSway * 0.12, headY - hRy * 0.92 + hairBounce * 0.18);
        ctx.stroke();
      } else if (hairStyle === 'twin-braids') {
        // Twin sculpted scalloped braids draping gracefully over both front shoulders!
        drawScallopedBraid(hx - hRx * 1.00, headY + 0.02 * s, -0.045 * s, 0.30 * s + hairBounce * 0.45, 5, 0.040 * s, swim.accent);
        drawScallopedBraid(hx + hRx * 1.00, headY + 0.02 * s, 0.045 * s, 0.30 * s + hairBounce * 0.45, 5, 0.040 * s, swim.accent);
      }
    } else if (hairStyle === 'surfer') {
      // Shaggy sun-kissed surfer hair locks flaring behind ears/jaw!
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 0.96, headY - hRy * 0.22);
      ctx.quadraticCurveTo(hx - hRx * 1.46 + hairSway * 0.4, headY + 0.05 * s, hx - hRx * 1.18 + hairSway * 0.65, headY + 0.18 * s + hairBounce * 0.25);
      ctx.lineTo(hx - hRx * 0.78, headY + 0.08 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx + hRx * 0.96, headY - hRy * 0.22);
      ctx.quadraticCurveTo(hx + hRx * 1.46 + hairSway * 0.4, headY + 0.05 * s, hx + hRx * 1.18 + hairSway * 0.65, headY + 0.18 * s + hairBounce * 0.25);
      ctx.lineTo(hx + hRx * 0.78, headY + 0.08 * s);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'man-bun') {
      // High sculpted top-knot peeking neatly above male crown!
      ctx.beginPath();
      ctx.ellipse(hx + hairSway * 0.16, headY - hRy * 1.16 + hairBounce * 0.18, 0.066 * s, 0.052 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Graceful tapered neck (drawn earlier before swimwear in drawTopsidePerson when skipNeck=true!)
  if (!skipNeck) {
    drawTopsideNeck(ctx, hx, headY, shoulderY, s, isMale, isBackView, skin, skinShade, isGearReady);
  }

  // Sculpted anatomical oval head with tapered chin/jawline
  ctx.fillStyle = skin;
  ctx.beginPath();
  if (isMale) {
    ctx.moveTo(hx, headY - hRy);
    ctx.bezierCurveTo(hx + hRx * 1.08, headY - hRy * 0.96, hx + hRx * 1.05, headY + hRy * 0.28, hx + hRx * 0.64, headY + hRy * 0.82);
    ctx.quadraticCurveTo(hx, headY + hRy * 1.08, hx - hRx * 0.64, headY + hRy * 0.82);
    ctx.bezierCurveTo(hx - hRx * 1.05, headY + hRy * 0.28, hx - hRx * 1.08, headY - hRy * 0.96, hx, headY - hRy);
  } else {
    ctx.moveTo(hx, headY - hRy);
    ctx.bezierCurveTo(hx + hRx * 1.08, headY - hRy * 0.95, hx + hRx * 1.02, headY + hRy * 0.22, hx + hRx * 0.54, headY + hRy * 0.80);
    ctx.quadraticCurveTo(hx, headY + hRy * 1.06, hx - hRx * 0.54, headY + hRy * 0.80);
    ctx.bezierCurveTo(hx - hRx * 1.02, headY + hRy * 0.22, hx - hRx * 1.08, headY - hRy * 0.95, hx, headY - hRy);
  }
  ctx.closePath();
  ctx.fill();

  if (isGearReady) {
    // Seamless hair continuity during gear-up & dive-in: let long hair trail cleanly out from under the dive hood (v308)!
    if (!isFrontView && (hairStyle === 'waves' || hairStyle === 'ponytail' || hairStyle === 'twin-braids' || hairStyle === 'surfer')) {
      ctx.fillStyle = hair;
      ctx.beginPath();
      if (isBackView) {
        ctx.moveTo(hx - hRx * 0.72, headY + 0.04 * s);
        ctx.quadraticCurveTo(hx + hairSway, headY + 0.34 * s + hairBounce * 0.5, hx + hRx * 0.72, headY + 0.04 * s);
      } else {
        ctx.moveTo(hx - hRx * 0.85, headY - 0.02 * s);
        ctx.bezierCurveTo(hx - hRx * 1.75 + hairSway * 0.5, headY + 0.05 * s + hairBounce * 0.5, hx - hRx * 1.85 + hairSway, headY + 0.22 * s + hairBounce * 0.7, hx - hRx * 1.25 + hairSway, headY + 0.28 * s + hairBounce * 0.8);
        ctx.quadraticCurveTo(hx - hRx * 1.05, headY + 0.12 * s, hx - hRx * 0.75, headY + 0.06 * s);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = wet.suit;
    ctx.beginPath();
    ctx.ellipse(hx, headY - 0.01 * s, hRx * 1.12, hRy * 1.06, 0, isBackView ? 0 : Math.PI * 0.85, isBackView ? Math.PI * 2 : Math.PI * 2.15);
    ctx.fill();
    if (!isBackView) {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1, 0.026 * s);
      ctx.beginPath();
      if (isFrontView) {
        ctx.roundRect(hx - hRx * 0.84, headY - 0.055 * s, hRx * 1.68, 0.085 * s, 0.028 * s);
      } else {
        ctx.roundRect(hx + 0.015 * s, headY - 0.055 * s, hRx * 1.05, 0.085 * s, 0.028 * s);
      }
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (isBackView) {
    ctx.fillStyle = hair;
    if (isMale) {
      if (hairStyle === 'buzz') {
        // Tight athletic low buzz cut showing crisp shaved lower nape!
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.036 * s, hRx * 1.02, hRy * 0.86, 0, Math.PI * 0.88, Math.PI * 2.12);
        ctx.fill();
      } else if (hairStyle === 'surfer') {
        // Full tousled surfer flow draping down the back of the neck!
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.018 * s, hRx * 1.16, hRy * 1.02, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 1.18, headY - 0.01 * s);
        ctx.quadraticCurveTo(hx - hRx * 1.26, headY + 0.16 * s, hx - hRx * 0.72, headY + 0.21 * s + hairBounce * 0.25);
        ctx.quadraticCurveTo(hx, headY + 0.26 * s + hairBounce * 0.3, hx + hRx * 0.72, headY + 0.21 * s + hairBounce * 0.25);
        ctx.quadraticCurveTo(hx + hRx * 1.26, headY + 0.16 * s, hx + hRx * 1.18, headY - 0.01 * s);
        ctx.closePath();
        ctx.fill();
      } else if (hairStyle === 'curls') {
        // Voluminous sculpted curly top fade with tapered nape!
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.03 * s, hRx * 1.04, hRy * 0.90, 0, Math.PI * 0.85, Math.PI * 2.15);
        ctx.fill();
        const puffs = [[-0.08, -0.96, 0.062], [0.0, -1.04, 0.070], [0.08, -0.96, 0.062], [-0.11, -0.70, 0.056], [0.11, -0.70, 0.056]];
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(hx + px * s, headY + hRy * py, pr * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hairStyle === 'man-bun') {
        // Pulled-back undercut + crisp high man-bun knot at upper back crown!
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.034 * s, hRx * 1.04, hRy * 0.88, 0, Math.PI * 0.86, Math.PI * 2.14);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx, headY - hRy * 0.92 + hairBounce * 0.18, 0.064 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = swim.accent || '#0f172a';
        ctx.lineWidth = Math.max(1.0, 0.020 * s);
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.72 + hairBounce * 0.15, 0.048 * s, 0.016 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (hairStyle === 'cap' && !isGearZip && !isGearTank) {
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.03 * s, hRx * 1.06, hRy * 0.94, 0, Math.PI * 0.82, Math.PI * 2.18);
        ctx.fill();
        ctx.fillStyle = swim.primary;
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.045 * s, hRx * 1.12, hRy * 0.85, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = swim.accent;
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.035 * s, hRx * 1.12, 0.044 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Classic Fade back view
        ctx.beginPath();
        ctx.ellipse(hx, headY - 0.03 * s, hRx * 1.08, hRy * 0.96, 0, Math.PI * 0.82, Math.PI * 2.18);
        ctx.fill();
        ctx.fillRect(hx - hRx * 0.86, headY - 0.04 * s, hRx * 1.72, 0.085 * s);
      }
    } else {
      ctx.beginPath();
      ctx.ellipse(hx, headY - 0.01 * s, hRx * 1.12, hRy * 1.04, 0, 0, Math.PI * 2);
      ctx.fill();
      if (hairStyle === 'waves') {
        // Lush cascading V-tapered beach waves down upper back with spring-damper follow-through!
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 1.14, headY);
        ctx.bezierCurveTo(hx - hRx * 1.42 + hairSway * 0.5, headY + 0.16 * s, hx - hRx * 1.05 + hairSway * 0.85, headY + 0.34 * s + hairBounce * 0.4, hx + hairSway, headY + 0.40 * s + hairBounce * 0.5);
        ctx.bezierCurveTo(hx + hRx * 1.05 + hairSway * 0.85, headY + 0.34 * s + hairBounce * 0.4, hx + hRx * 1.42 + hairSway * 0.5, headY + 0.16 * s, hx + hRx * 1.14, headY);
        ctx.closePath();
        ctx.fill();
      } else if (hairStyle === 'ponytail') {
        const sway = Math.sin(timeSec * 6.4 + ph - 0.9) * 0.042 * s + hairSway * 1.05;
        ctx.beginPath();
        ctx.moveTo(hx - 0.035 * s, headY - 0.02 * s);
        ctx.bezierCurveTo(hx - 0.11 * s + sway * 0.6, headY + 0.10 * s, hx - 0.08 * s + sway, headY + 0.24 * s + hairBounce, hx + sway * 1.15, headY + 0.31 * s + hairBounce);
        ctx.bezierCurveTo(hx + 0.08 * s + sway, headY + 0.24 * s + hairBounce, hx + 0.11 * s + sway * 0.6, headY + 0.10 * s, hx + 0.035 * s, headY - 0.02 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = swim.accent || swim.primary;
        ctx.lineWidth = Math.max(1.2, 0.032 * s);
        ctx.beginPath();
        ctx.moveTo(hx - 0.048 * s, headY - 0.02 * s);
        ctx.lineTo(hx + 0.048 * s, headY - 0.02 * s);
        ctx.stroke();
      } else if (hairStyle === 'space-buns') {
        ctx.beginPath();
        ctx.arc(hx - hRx * 1.0 + hairSway * 0.22, headY - hRy * 0.78 + hairBounce * 0.3, 0.086 * s, 0, Math.PI * 2);
        ctx.arc(hx + hRx * 1.0 + hairSway * 0.22, headY - hRy * 0.78 + hairBounce * 0.3, 0.086 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (hairStyle === 'top-knot') {
        // High top-knot bun leaving the full sleek nape & halter tie bow cleanly visible!
        ctx.beginPath();
        ctx.ellipse(hx + hairSway * 0.18, headY - hRy * 1.16 + hairBounce * 0.22, 0.088 * s, 0.072 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = swim.accent || swim.primary;
        ctx.lineWidth = Math.max(1.2, 0.028 * s);
        ctx.beginPath();
        ctx.moveTo(hx - 0.070 * s + hairSway * 0.12, headY - hRy * 0.90 + hairBounce * 0.18);
        ctx.quadraticCurveTo(hx + hairSway * 0.12, headY - hRy * 0.80 + hairBounce * 0.18, hx + 0.070 * s + hairSway * 0.12, headY - hRy * 0.90 + hairBounce * 0.18);
        ctx.stroke();
      } else if (hairStyle === 'twin-braids') {
        // Symmetrical twin scalloped braids streaming down upper back with matching ties!
        drawScallopedBraid(hx - hRx * 0.68, headY + 0.05 * s, -0.045 * s, 0.31 * s + hairBounce * 0.45, 5, 0.042 * s, swim.accent);
        drawScallopedBraid(hx + hRx * 0.68, headY + 0.05 * s, 0.045 * s, 0.31 * s + hairBounce * 0.45, 5, 0.042 * s, swim.accent);
      } else {
        // Chic Beach Bob back view
        ctx.beginPath();
        ctx.roundRect(hx - hRx * 1.18 + hairSway * 0.22, headY - 0.04 * s, hRx * 2.36, 0.20 * s, 0.07 * s);
        ctx.fill();
      }
    }
    // Back-view accessories: Dive Mask silicone strap, Snorkel tube, Visor Cap, OR Resort Sun Hat!
    if (wearForeheadMask || isUnderwaterDiver) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.4, 0.036 * s);
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 1.06, headY - 0.025 * s);
      ctx.quadraticCurveTo(hx, headY + 0.008 * s, hx + hRx * 1.06, headY - 0.025 * s);
      ctx.stroke();
    }
    if (wearSnorkel) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.6, 0.036 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + hRx * 0.96, headY + hRy * 0.36);
      ctx.quadraticCurveTo(hx + hRx * 1.24, headY + 0.01 * s, hx + hRx * 1.18, headY - hRy * 1.38);
      ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = Math.max(1.7, 0.038 * s);
      ctx.beginPath();
      ctx.moveTo(hx + hRx * 1.18, headY - hRy * 1.10);
      ctx.lineTo(hx + hRx * 1.18, headY - hRy * 1.44);
      ctx.stroke();
    }
    if (wearVisorCap) {
      ctx.fillStyle = swim.primary;
      ctx.beginPath();
      ctx.roundRect(hx - hRx * 1.08, headY - hRy * 0.72, hRx * 2.16, 0.048 * s, 0.018 * s);
      ctx.fill();
      ctx.fillStyle = swim.accent;
      ctx.fillRect(hx - hRx * 0.32, headY - hRy * 0.66, hRx * 0.64, 0.020 * s);
    }
    if (allowSunHat) {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(hx, headY - hRy * 0.80, 0.25 * s, 0.052 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, headY - hRy * 0.90, 0.115 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = swim.primary;
      ctx.fillRect(hx - 0.115 * s, headY - hRy * 1.0, 0.23 * s, 0.032 * s);
    }
    return;
  }

  if (isFrontView) {
    // Crown & parted bangs (clean forehead arch above eyebrows + seamless tapered outer temples!)
    ctx.fillStyle = hair;
    if (isMale) {
      const drawMaleTempleSides = (outScale = 1.04, dropFrac = 0.08) => {
        ctx.beginPath();
        ctx.moveTo(hx - hRx * outScale, headY - hRy * 0.50);
        ctx.quadraticCurveTo(hx - hRx * (outScale + 0.02), headY - hRy * 0.16, hx - hRx * 0.94, headY - hRy * dropFrac);
        ctx.quadraticCurveTo(hx - hRx * 0.88, headY - hRy * 0.44, hx - hRx * 0.56, headY - hRy * 0.54);
        ctx.quadraticCurveTo(hx, headY - hRy * 0.64, hx + hRx * 0.56, headY - hRy * 0.54);
        ctx.quadraticCurveTo(hx + hRx * 0.88, headY - hRy * 0.44, hx + hRx * 0.94, headY - hRy * dropFrac);
        ctx.quadraticCurveTo(hx + hRx * (outScale + 0.02), headY - hRy * 0.16, hx + hRx * outScale, headY - hRy * 0.50);
        ctx.closePath();
        ctx.fill();
      };
      if (hairStyle === 'buzz') {
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.54, hRx * 1.00, hRy * 0.52, 0, Math.PI * 1.00, Math.PI * 2.00);
        ctx.fill();
        drawMaleTempleSides(1.00, 0.22);
      } else if (hairStyle === 'surfer') {
        // Full tousled surfer crown seamlessly hugging outer temples while leaving forehead & brows open!
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.50, hRx * 1.12, hRy * 0.62, 0, Math.PI * 0.98, Math.PI * 2.02);
        ctx.fill();
        drawMaleTempleSides(1.08, 0.06);
      } else if (hairStyle === 'curls') {
        // Sculpted curly/coily high-top fade!
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.52, hRx * 1.02, hRy * 0.58, 0, Math.PI * 1.00, Math.PI * 2.00);
        ctx.fill();
        drawMaleTempleSides(1.02, 0.18);
        const puffs = [[-0.08, -0.96, 0.056], [0.0, -1.06, 0.064], [0.08, -0.96, 0.056], [-0.04, -0.82, 0.050], [0.04, -0.82, 0.050]];
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(hx + px * s, headY + hRy * py, pr * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hairStyle === 'man-bun') {
        // Sleek pulled-back undercut hairline (bun drawn behind crown above)
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.54, hRx * 1.02, hRy * 0.58, 0, Math.PI * 1.00, Math.PI * 2.00);
        ctx.fill();
        drawMaleTempleSides(1.02, 0.20);
      } else if (hairStyle === 'cap' && !isGearZip && !isGearTank) {
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.52, hRx * 1.06, hRy * 0.60, 0, Math.PI * 0.98, Math.PI * 2.02);
        ctx.fill();
        drawMaleTempleSides(1.02, 0.16);
        ctx.fillStyle = swim.primary;
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.50, hRx * 1.12, hRy * 0.64, 0, Math.PI * 1.02, Math.PI * 1.98);
        ctx.fill();
        ctx.fillStyle = swim.accent;
        ctx.fillRect(hx - 0.05 * s, headY - hRy * 0.72, 0.10 * s, 0.028 * s);
      } else {
        // Classic Fade front view with tapered outer temples & clean side-swept top wave
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.52, hRx * 1.04, hRy * 0.60, 0, Math.PI * 0.98, Math.PI * 2.02);
        ctx.fill();
        drawMaleTempleSides(1.03, 0.14);
        ctx.beginPath();
        ctx.ellipse(hx + 0.025 * s, headY - hRy * 0.98, 0.105 * s, 0.044 * s, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      if (facialHairStyle === 'full') {
        // Tailored sculpted full jawline beard + clean trimmed mouth opening so every expression reads naturally!
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.88, headY + hRy * 0.16);
        ctx.quadraticCurveTo(hx - hRx * 0.60, headY + hRy * 0.92, hx, headY + hRy * 1.06);
        ctx.quadraticCurveTo(hx + hRx * 0.60, headY + hRy * 0.92, hx + hRx * 0.88, headY + hRy * 0.16);
        ctx.quadraticCurveTo(hx + hRx * 0.44, headY + hRy * 0.46, hx, headY + hRy * 0.36);
        ctx.quadraticCurveTo(hx - hRx * 0.44, headY + hRy * 0.46, hx - hRx * 0.88, headY + hRy * 0.16);
        ctx.closePath();
        ctx.fill();
        // Clean trimmed skin cutout framing the mouth so expressions never turn into a glowing white line
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.ellipse(hx, headY + hRy * 0.57, hRx * 0.36, hRy * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (facialHairStyle === 'stubble') {
        // Subtle 5-o'clock designer stubble shadow along jaw & chin
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.82, headY + hRy * 0.28);
        ctx.quadraticCurveTo(hx - hRx * 0.54, headY + hRy * 0.86, hx, headY + hRy * 1.00);
        ctx.quadraticCurveTo(hx + hRx * 0.54, headY + hRy * 0.86, hx + hRx * 0.82, headY + hRy * 0.28);
        ctx.quadraticCurveTo(hx, headY + hRy * 0.64, hx - hRx * 0.82, headY + hRy * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (facialHairStyle === 'goatee') {
        // Neat chin goatee + upper lip mustache
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.ellipse(hx, headY + hRy * 0.72, hRx * 0.34, hRy * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(hx, headY + hRy * 0.26, hRx * 0.34, hRy * 0.09, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (facialHairStyle === 'mustache') {
        // Classic sculpted surfer mustache
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.42, headY + hRy * 0.32);
        ctx.quadraticCurveTo(hx - hRx * 0.16, headY + hRy * 0.16, hx, headY + hRy * 0.24);
        ctx.quadraticCurveTo(hx + hRx * 0.16, headY + hRy * 0.16, hx + hRx * 0.42, headY + hRy * 0.32);
        ctx.quadraticCurveTo(hx, headY + hRy * 0.34, hx - hRx * 0.42, headY + hRy * 0.32);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Soft side-parted feminine crown curving seamlessly into outer temples (open arched forehead over brows!)
      ctx.beginPath();
      ctx.ellipse(hx, headY - hRy * 0.50, hRx * 1.08, hRy * 0.62, 0, Math.PI * 0.98, Math.PI * 2.02);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 1.08, headY - hRy * 0.50);
      ctx.quadraticCurveTo(hx - hRx * 1.10, headY - hRy * 0.12, hx - hRx * 0.94, headY - hRy * 0.02);
      ctx.quadraticCurveTo(hx - hRx * 0.88, headY - hRy * 0.42, hx - hRx * 0.52, headY - hRy * 0.54);
      ctx.quadraticCurveTo(hx - hRx * 0.08, headY - hRy * 0.68, hx + hRx * 0.56, headY - hRy * 0.52);
      ctx.quadraticCurveTo(hx + hRx * 0.88, headY - hRy * 0.42, hx + hRx * 0.94, headY - hRy * 0.02);
      ctx.quadraticCurveTo(hx + hRx * 1.10, headY - hRy * 0.12, hx + hRx * 1.08, headY - hRy * 0.50);
      ctx.closePath();
      ctx.fill();
      if ((hairStyle === 'top-knot' || hairStyle === 'space-buns') && s >= 20) {
        // Soft wispy face-framing strands on high updos
        ctx.strokeStyle = hair;
        ctx.lineWidth = Math.max(0.9, 0.018 * s);
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.96, headY - hRy * 0.18);
        ctx.quadraticCurveTo(hx - hRx * 1.12, headY + 0.02 * s, hx - hRx * 0.88, headY + 0.09 * s);
        ctx.moveTo(hx + hRx * 0.96, headY - hRy * 0.18);
        ctx.quadraticCurveTo(hx + hRx * 1.12, headY + 0.02 * s, hx + hRx * 0.88, headY + 0.09 * s);
        ctx.stroke();
      }
      if (allowSunHat && !isMale) {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(hx, headY - hRy * 0.80, 0.25 * s, 0.052 * s, -0.04, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx, headY - hRy * 0.90, 0.115 * s, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = swim.primary;
        ctx.fillRect(hx - 0.115 * s, headY - hRy * 1.0, 0.23 * s, 0.032 * s);
      }
    }

    if (allowSunHat && isMale) {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(hx, headY - hRy * 0.80, 0.25 * s, 0.052 * s, -0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, headY - hRy * 0.90, 0.118 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = swim.primary;
      ctx.fillRect(hx - 0.118 * s, headY - hRy * 1.0, 0.236 * s, 0.032 * s);
    }

    if (wearForeheadMask) {
      ctx.fillStyle = '#67e8f9';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1, 0.024 * s);
      ctx.beginPath();
      ctx.roundRect(hx - hRx * 0.76, headY - hRy * 0.92, hRx * 1.52, 0.068 * s, 0.022 * s);
      ctx.fill();
      ctx.stroke();
    }
    if (wearSnorkel) {
      // Curved J-tube snorkel clipped to the left temple rising above crown with high-vis tip!
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.6, 0.036 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 0.35, headY + hRy * 0.44);
      ctx.quadraticCurveTo(hx - hRx * 1.24, headY + hRy * 0.42, hx - hRx * 1.18, headY - hRy * 1.38);
      ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = Math.max(1.7, 0.038 * s);
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 1.18, headY - hRy * 1.08);
      ctx.lineTo(hx - hRx * 1.18, headY - hRy * 1.44);
      ctx.stroke();
    }
    if (wearVisorCap) {
      // Open-crown sporty beach visor leaving hair & buns visible above the headband!
      ctx.fillStyle = swim.primary;
      ctx.beginPath();
      ctx.roundRect(hx - hRx * 1.08, headY - hRy * 0.74, hRx * 2.16, 0.048 * s, 0.018 * s);
      ctx.fill();
      ctx.fillStyle = swim.accent;
      ctx.beginPath();
      ctx.ellipse(hx, headY - hRy * 0.48, hRx * 1.18, 0.036 * s, 0, Math.PI, 0);
      ctx.fill();
    }

    // Selectable resort shades ('cat-eye' | 'aviators' | 'sport-wrap') OR refined expressive eyes & brows
    if (wearShades) {
      if (shadeKind === 'sport-wrap') {
        // Iridescent cyan-to-violet mirrored sport wraparound visor!
        ctx.fillStyle = '#0ea5e9';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(0.9, 0.018 * s);
        ctx.beginPath();
        ctx.roundRect(hx - hRx * 0.96, headY - 0.042 * s, hRx * 1.92, 0.054 * s, 0.022 * s);
        ctx.fill();
        ctx.stroke();
        if (s >= 20) {
          ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
          ctx.fillRect(hx - hRx * 0.74, headY - 0.030 * s, hRx * 0.62, 0.016 * s);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
          ctx.fillRect(hx + hRx * 0.14, headY - 0.030 * s, hRx * 0.48, 0.014 * s);
        }
      } else if (shadeKind === 'cat-eye') {
        // Sleek angled cat-eye resort sunglasses!
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.94, headY - 0.036 * s);
        ctx.lineTo(hx - 0.015 * s, headY - 0.022 * s);
        ctx.quadraticCurveTo(hx - hRx * 0.45, headY + 0.032 * s, hx - hRx * 0.86, headY + 0.008 * s);
        ctx.closePath();
        ctx.moveTo(hx + hRx * 0.94, headY - 0.036 * s);
        ctx.lineTo(hx + 0.015 * s, headY - 0.022 * s);
        ctx.quadraticCurveTo(hx + hRx * 0.45, headY + 0.032 * s, hx + hRx * 0.86, headY + 0.008 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(hx - 0.016 * s, headY - 0.024 * s, 0.032 * s, 0.012 * s);
      } else {
        // Sleek teardrop aviator sunglasses with thin metallic brow bar!
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(hx - hRx * 0.84, headY - 0.036 * s, hRx * 0.72, 0.048 * s, 0.02 * s);
        ctx.roundRect(hx + hRx * 0.12, headY - 0.036 * s, hRx * 0.72, 0.048 * s, 0.02 * s);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = Math.max(0.75, 0.013 * s);
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.80, headY - 0.036 * s);
        ctx.lineTo(hx + hRx * 0.80, headY - 0.036 * s);
        ctx.stroke();
      }
      if (shadeKind !== 'sport-wrap' && s >= 22) {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.5)';
        ctx.fillRect(hx - hRx * 0.68, headY - 0.026 * s, 0.028 * s, 0.012 * s);
        ctx.fillRect(hx + hRx * 0.28, headY - 0.026 * s, 0.028 * s, 0.012 * s);
      }
    } else if (s >= 16) {
      drawExpressiveTopsideFace(ctx, hx, headY, hRx, hRy, s, isMale, false, skin, skinShade, hair, eyeCol, lipCol, hasMaleBeard, false, faceOpts);
      if (isUnderwaterDiver) {
        drawUnderwaterClearMaskAndReg(ctx, hx, headY, hRx, hRy, s, false, wet);
      }
      return;
    }
    // Even with shades on, render selectable nose, freckles/blush & expressive mouth (v318)!
    if (s >= 16) {
      drawExpressiveTopsideFace(ctx, hx, headY, hRx, hRy, s, isMale, false, skin, skinShade, hair, eyeCol, lipCol, hasMaleBeard, true, faceOpts);
    }
    if (isUnderwaterDiver) {
      drawUnderwaterClearMaskAndReg(ctx, hx, headY, hRx, hRy, s, false, wet);
    }
    return;
  }

  // SIDE PROFILE HEAD (facing +x) — forehead & brow cleanly uncovered for expressive side profiles!
  ctx.fillStyle = hair;
  if (isMale) {
    if (hairStyle === 'buzz') {
      ctx.beginPath();
      ctx.ellipse(hx - 0.015 * s, headY - 0.048 * s, hRx * 1.02, hRy * 0.76, 0, Math.PI * 0.80, Math.PI * 1.92);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(hx - 0.018 * s, headY - 0.046 * s, hRx * 1.06, hRy * 0.80, 0, Math.PI * 0.74, Math.PI * 1.92);
      ctx.quadraticCurveTo(hx - 0.04 * s, headY - 0.03 * s, hx - hRx * 0.88, headY + 0.05 * s);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(hx - hRx * 0.82, headY + 0.008 * s, 0.046 * s, 0.074 * s, 0.18, 0, Math.PI * 2);
      ctx.fill();
      if (hairStyle === 'surfer') {
        // Shaggy surfer flow streaming slightly past nape & tousled brow wave!
        ctx.beginPath();
        ctx.ellipse(hx + 0.040 * s, headY - hRy * 0.92, 0.095 * s, 0.044 * s, -0.10, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.68, headY - 0.04 * s);
        ctx.quadraticCurveTo(hx - hRx * 1.48, headY + 0.08 * s, hx - hRx * 1.10, headY + 0.22 * s + hairBounce * 0.3);
        ctx.quadraticCurveTo(hx - hRx * 0.78, headY + 0.14 * s, hx - hRx * 0.72, headY + 0.02 * s);
        ctx.closePath();
        ctx.fill();
      } else if (hairStyle === 'curls') {
        const puffs = [[-0.06, -0.96, 0.058], [0.02, -1.04, 0.064], [0.09, -0.92, 0.052], [-0.11, -0.68, 0.054]];
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(hx + px * s, headY + hRy * py, pr * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hairStyle === 'man-bun') {
        // Sleek swept-back top-knot bun perched at upper-rear crown!
        ctx.beginPath();
        ctx.arc(hx - hRx * 0.86, headY - hRy * 0.86 + hairBounce * 0.18, 0.064 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = swim.accent || '#0f172a';
        ctx.lineWidth = Math.max(0.95, 0.020 * s);
        ctx.beginPath();
        ctx.moveTo(hx - hRx * 0.56, headY - hRy * 0.74);
        ctx.lineTo(hx - hRx * 0.78, headY - hRy * 0.54);
        ctx.stroke();
      } else if (hairStyle === 'cap' && !isGearZip && !isGearTank) {
        ctx.fillStyle = swim.primary;
        ctx.beginPath();
        ctx.ellipse(hx - 0.01 * s, headY - 0.04 * s, hRx * 1.12, hRy * 0.85, 0, Math.PI * 0.95, Math.PI * 2.05);
        ctx.fill();
        ctx.fillStyle = swim.accent;
        ctx.beginPath();
        ctx.roundRect(hx - hRx * 1.65, headY - 0.075 * s, 0.13 * s, 0.038 * s, 0.018 * s);
        ctx.fill();
      } else {
        // Classic Fade swept front quiff
        ctx.beginPath();
        ctx.ellipse(hx + 0.032 * s, headY - hRy * 0.98, 0.088 * s, 0.042 * s, -0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (facialHairStyle === 'full') {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(hx + 0.032 * s, headY + 0.025 * s, hRx * 0.76, 0.08, Math.PI * 0.72);
      ctx.closePath();
      ctx.fill();
    } else if (facialHairStyle === 'stubble') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(hx + 0.032 * s, headY + 0.028 * s, hRx * 0.72, 0.12, Math.PI * 0.70);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (facialHairStyle === 'goatee') {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(hx + hRx * 0.62, headY + hRy * 0.70, hRx * 0.28, hRy * 0.28, 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (facialHairStyle === 'mustache') {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(hx + hRx * 0.74, headY + hRy * 0.26, hRx * 0.24, hRy * 0.09, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(hx - 0.018 * s, headY - 0.050 * s, hRx * 1.08, hRy * 0.76, 0, Math.PI * 0.80, Math.PI * 1.94);
    ctx.quadraticCurveTo(hx - 0.02 * s, headY - 0.03 * s, hx - hRx * 0.88, headY + 0.04 * s);
    ctx.closePath();
    ctx.fill();
    if (hairStyle === 'waves') {
      // Sweeping S-curved beach waves flowing behind neck/shoulders with spring-damper lag!
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 0.55, headY - hRy * 0.65);
      ctx.bezierCurveTo(hx - hRx * 1.65 + hairSway * 0.5, headY + 0.02 * s, hx - hRx * 1.82 + hairSway * 0.85, headY + 0.24 * s + hairBounce * 0.5, hx - hRx * 1.18 + hairSway, headY + 0.36 * s + hairBounce * 0.6);
      ctx.quadraticCurveTo(hx - hRx * 0.82 + hairSway * 0.5, headY + 0.18 * s + hairBounce * 0.4, hx - hRx * 0.78, headY - 0.02 * s);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'ponytail') {
      // Sleek tapered high ponytail streaming back with spring-damper whip & contrast hair tie!
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 0.88, headY - hRy * 0.52);
      ctx.bezierCurveTo(hx - hRx * 2.08 + hairSway * 0.65, headY - hRy * 0.42 + hairBounce, hx - hRx * 2.18 + hairSway, headY + 0.08 * s + hairBounce * 1.1, hx - hRx * 1.62 + hairSway * 1.2, headY + 0.18 * s + hairBounce * 1.2);
      ctx.quadraticCurveTo(hx - hRx * 1.38 + hairSway * 0.6, headY - 0.04 * s + hairBounce * 0.6, hx - hRx * 0.86, headY - hRy * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = swim.accent || swim.primary;
      ctx.lineWidth = Math.max(1.1, 0.026 * s);
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 0.84, headY - hRy * 0.54);
      ctx.lineTo(hx - hRx * 0.98, headY - hRy * 0.26);
      ctx.stroke();
    } else if (hairStyle === 'space-buns') {
      ctx.beginPath();
      ctx.arc(hx - hRx * 0.96 + hairSway * 0.22, headY - hRy * 0.78 + hairBounce * 0.3, 0.082 * s, 0, Math.PI * 2);
      ctx.arc(hx + hRx * 0.56 + hairSway * 0.18, headY - hRy * 0.96 + hairBounce * 0.3, 0.072 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'top-knot') {
      // High sculptural top-knot bun perched cleanly at the upper-rear crown + accent scrunchie!
      ctx.beginPath();
      ctx.ellipse(hx - hRx * 0.32 + hairSway * 0.18, headY - hRy * 1.18 + hairBounce * 0.22, 0.084 * s, 0.070 * s, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = swim.accent || swim.primary;
      ctx.lineWidth = Math.max(1.1, 0.026 * s);
      ctx.beginPath();
      ctx.moveTo(hx - hRx * 0.72 + hairSway * 0.12, headY - hRy * 0.88 + hairBounce * 0.18);
      ctx.lineTo(hx + hRx * 0.12 + hairSway * 0.12, headY - hRy * 0.98 + hairBounce * 0.18);
      ctx.stroke();
    } else if (hairStyle === 'twin-braids') {
      // Sculpted scalloped braid draping smoothly down behind ear & shoulder!
      drawScallopedBraid(hx - hRx * 0.82, headY + 0.02 * s, -0.055 * s, 0.31 * s + hairBounce * 0.5, 5, 0.042 * s, swim.accent);
    } else {
      // Chic Beach Bob side profile
      ctx.beginPath();
      ctx.ellipse(hx - hRx * 0.82 + hairSway * 0.28, headY + 0.03 * s + hairBounce * 0.22, 0.078 * s, 0.125 * s, 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (wearForeheadMask) {
    ctx.fillStyle = '#67e8f9';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1, 0.024 * s);
    ctx.beginPath();
    ctx.roundRect(hx + 0.01 * s, headY - hRy * 0.92, hRx * 1.02, 0.068 * s, 0.022 * s);
    ctx.fill();
    ctx.stroke();
  } else if (allowSunHat) {
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(hx, headY - hRy * 0.80, 0.25 * s, 0.052 * s, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, headY - hRy * 0.90, 0.115 * s, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = swim.primary;
    ctx.fillRect(hx - 0.115 * s, headY - hRy * 1.0, 0.23 * s, 0.032 * s);
  }
  if (wearVisorCap) {
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.roundRect(hx - hRx * 0.96, headY - hRy * 0.74, hRx * 1.96, 0.048 * s, 0.018 * s);
    ctx.fill();
    ctx.fillStyle = swim.accent;
    ctx.beginPath();
    ctx.roundRect(hx + hRx * 0.42, headY - hRy * 0.62, hRx * 1.25, 0.036 * s, 0.016 * s);
    ctx.fill();
  }
  if (wearSnorkel) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.6, 0.036 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx + hRx * 0.72, headY + hRy * 0.44);
    ctx.quadraticCurveTo(hx + hRx * 0.12, headY + hRy * 0.44, hx + hRx * 0.02, headY - hRy * 1.38);
    ctx.stroke();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = Math.max(1.7, 0.038 * s);
    ctx.beginPath();
    ctx.moveTo(hx + hRx * 0.02, headY - hRy * 1.08);
    ctx.lineTo(hx + hRx * 0.02, headY - hRy * 1.44);
    ctx.stroke();
  }

  if (wearShades) {
    ctx.fillStyle = shadeKind === 'sport-wrap' ? '#0ea5e9' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(hx + 0.018 * s, headY - 0.036 * s, hRx * 0.86, 0.046 * s, 0.018 * s);
    ctx.fill();
    if (s >= 22) {
      ctx.fillStyle = shadeKind === 'sport-wrap' ? 'rgba(244, 114, 182, 0.55)' : 'rgba(224, 242, 254, 0.5)';
      ctx.fillRect(hx + 0.042 * s, headY - 0.028 * s, 0.034 * s, 0.012 * s);
    }
    if (s >= 16) {
      drawExpressiveTopsideFace(ctx, hx, headY, hRx, hRy, s, isMale, true, skin, skinShade, hair, eyeCol, lipCol, hasMaleBeard, true, faceOpts);
    }
  } else if (s >= 16) {
    drawExpressiveTopsideFace(ctx, hx, headY, hRx, hRy, s, isMale, true, skin, skinShade, hair, eyeCol, lipCol, hasMaleBeard, false, faceOpts);
  }
  if (isUnderwaterDiver) {
    drawUnderwaterClearMaskAndReg(ctx, hx, headY, hRx, hRy, s, true, wet);
  }
}

/**
 * Crystal-clear underwater scuba dive mask & 2nd-stage regulator overlay (v331):
 * Lets your avatar's real eyes, expression, skin, beard & hairstyle shine right through!
 */
function drawUnderwaterClearMaskAndReg(ctx, hx, headY, hRx, hRy, s, isSide, wet) {
  const trim = wet?.trim || '#38bdf8';
  ctx.save();
  // Silicone strap on side view
  if (isSide) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.3, 0.032 * s);
    ctx.beginPath();
    ctx.moveTo(hx - hRx * 0.96, headY - 0.015 * s);
    ctx.lineTo(hx + hRx * 0.25, headY - 0.018 * s);
    ctx.stroke();
  }
  // Crystal-clear scuba mask lens over eyes (translucent cyan tint so real avatar eyes show clearly!)
  const mx = isSide ? hx + 0.015 * s : hx - hRx * 0.88;
  const mw = isSide ? hRx * 0.98 : hRx * 1.76;
  const my = headY - 0.048 * s;
  const mh = 0.078 * s;
  ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.2, 0.026 * s);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(mx, my, mw, mh, 0.028 * s);
  else ctx.rect(mx, my, mw, mh);
  ctx.fill();
  ctx.stroke();
  // Thin livery-accent inner bezel & crisp glass glint
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(0.8, 0.014 * s);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.62)';
  ctx.lineWidth = Math.max(0.8, 0.012 * s);
  ctx.beginPath();
  ctx.moveTo(mx + mw * 0.16, my + mh * 0.24);
  ctx.lineTo(mx + mw * 0.34, my + mh * 0.72);
  ctx.stroke();
  // Compact 2nd-stage scuba regulator mouthpiece + breathing hose curving cleanly to shoulder
  const rx = isSide ? hx + hRx * 0.82 : hx;
  const ry = headY + hRy * 0.56;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(1.4, 0.030 * s);
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  if (isSide) {
    ctx.quadraticCurveTo(hx + hRx * 0.25, headY + hRy * 1.08, hx - hRx * 0.45, headY + hRy * 1.24);
  } else {
    ctx.quadraticCurveTo(hx + hRx * 0.72, headY + hRy * 0.96, hx + hRx * 1.05, headY + hRy * 1.18);
  }
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = Math.max(0.9, 0.016 * s);
  ctx.beginPath();
  ctx.arc(rx, ry, Math.max(2.0, 0.036 * s), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.arc(rx, ry, Math.max(1.0, 0.016 * s), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Full Expressive Face Studio Renderer (v318):
 * Renders 10 facial expressions (smile, wink, smirk, hyped, calm, bliss, angry, worried, sad, surprised),
 * 4 eye shapes (round, almond, wide, relaxed), 4 nose styles (button, classic, sculpted, soft),
 * 4 mouth styles (classic, full, grin, soft), plus freckles & sun-kissed blush in Front & Side views!
 */
function drawExpressiveTopsideFace(ctx, hx, headY, hRx, hRy, s, isMale, isSide, skin, skinShade, hair, eyeCol, lipCol, hasMaleBeard, wearShades, faceOpts) {
  const expr = typeof faceOpts?.expression === 'string' ? faceOpts.expression : 'smile';
  const eyeShape = typeof faceOpts?.eyeShape === 'string' ? faceOpts.eyeShape : 'round';
  const noseStyle = typeof faceOpts?.noseStyle === 'string' ? faceOpts.noseStyle : 'classic';
  const mouthStyle = typeof faceOpts?.mouthStyle === 'string' ? faceOpts.mouthStyle : 'classic';
  const skinDetail = typeof faceOpts?.skinDetail === 'string' ? faceOpts.skinDetail : 'none';
  const strokeDark = '#18181b';

  // Live2D-style cylindrical 2.5D face parallax during 3/4 turns & 360° spins (v324)!
  const yawSin = clamp(Number(faceOpts?.faceYawSin) || 0, -0.82, 0.82);
  const useParallax = !isSide && Math.abs(yawSin) > 0.02;
  if (useParallax) {
    ctx.save();
    ctx.translate(hx + yawSin * hRx * 0.42, headY);
    ctx.scale(Math.max(0.66, Math.cos(Math.asin(yawSin) * 0.82)), 1);
    ctx.translate(-hx, -headY);
  }

  // 1. Sun-kissed cheek blush & freckles (v318)
  if (s >= 24 && (skinDetail === 'blush' || expr === 'bliss')) {
    ctx.fillStyle = expr === 'bliss' ? 'rgba(244, 114, 140, 0.34)' : 'rgba(244, 114, 140, 0.25)';
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(hx + hRx * 0.42, headY + hRy * 0.22, 0.032 * s, 0.017 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(hx - hRx * 0.56, headY + hRy * 0.22, 0.030 * s, 0.016 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(hx + hRx * 0.56, headY + hRy * 0.22, 0.030 * s, 0.016 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (s >= 28 && skinDetail === 'freckles') {
    ctx.fillStyle = skinShade;
    const fr = Math.max(0.75, 0.0062 * s);
    if (isSide) {
      const pts = [[0.46, 0.16], [0.58, 0.22], [0.36, 0.24], [0.64, 0.16], [0.50, 0.28]];
      for (let i = 0; i < pts.length; i++) {
        ctx.beginPath();
        ctx.arc(hx + hRx * pts[i][0], headY + hRy * pts[i][1], fr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const pts = [[-0.58, 0.19], [-0.46, 0.24], [-0.34, 0.18], [-0.50, 0.15], [0.58, 0.19], [0.46, 0.24], [0.34, 0.18], [0.50, 0.15], [0, 0.17]];
      for (let i = 0; i < pts.length; i++) {
        ctx.beginPath();
        ctx.arc(hx + hRx * pts[i][0], headY + hRy * pts[i][1], fr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Expressive Eyes & Brows (when not wearing sunglasses)
  if (!wearShades) {
    const eyeY = headY + 0.004 * s;
    const baseR = (eyeShape === 'wide' || expr === 'surprised' ? 0.022 : eyeShape === 'almond' ? 0.0175 : 0.0185) * s;
    const drawSingleEye = (ex, sideIdx) => {
      const isWinkEye = expr === 'wink' && (isSide ? true : sideIdx === 1);
      if (expr === 'bliss' || isWinkEye) {
        // Happy upturned curved eye arc (^ ^ or cheeky wink!)
        ctx.strokeStyle = strokeDark;
        ctx.lineWidth = Math.max(1.2, 0.016 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY + baseR * 0.42, baseR * 1.15, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        return;
      }
      if (expr === 'calm') {
        // Serene relaxed closed-down peaceful curve
        ctx.strokeStyle = strokeDark;
        ctx.lineWidth = Math.max(1.1, 0.015 * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY - baseR * 0.22, baseR * 1.08, Math.PI * 0.16, Math.PI * 0.84);
        ctx.stroke();
        return;
      }

      // Sclera white (visible cleanly when s >= 26!)
      const scRx = eyeShape === 'almond' ? baseR * 1.48 : eyeShape === 'wide' || expr === 'surprised' ? baseR * 1.32 : baseR * 1.22;
      const scRy = eyeShape === 'almond' ? baseR * 0.88 : eyeShape === 'relaxed' ? baseR * 0.86 : eyeShape === 'wide' || expr === 'surprised' ? baseR * 1.24 : baseR * 1.02;
      if (s >= 26) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, isSide ? scRx * 0.84 : scRx, scRy, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Colored Iris
      const irisR = baseR * (expr === 'surprised' ? 0.78 : expr === 'angry' ? 0.84 : 0.94);
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.arc(ex + (isSide ? irisR * 0.16 : 0), eyeY, irisR, 0, Math.PI * 2);
      ctx.fill();
      if (s >= 26) {
        // Deep pupil
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.arc(ex + (isSide ? irisR * 0.20 : 0), eyeY, irisR * 0.50, 0, Math.PI * 2);
        ctx.fill();
        // Crisp white specular catchlight(s)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.arc(ex - irisR * 0.24, eyeY - irisR * 0.28, irisR * (expr === 'hyped' ? 0.34 : 0.26), 0, Math.PI * 2);
        ctx.fill();
        if (eyeShape === 'wide' || expr === 'hyped' || expr === 'worried') {
          ctx.beginPath();
          ctx.arc(ex + irisR * 0.28, eyeY + irisR * 0.24, irisR * 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Relaxed or Angry upper eyelid trim
      if (s >= 24 && (eyeShape === 'relaxed' || expr === 'angry' || expr === 'smirk')) {
        ctx.fillStyle = skin;
        ctx.beginPath();
        if (expr === 'angry') {
          const innerSign = isSide ? 1 : (sideIdx === 0 ? 1 : -1);
          ctx.moveTo(ex - scRx * 1.15, eyeY - scRy * 1.15);
          ctx.lineTo(ex + scRx * 1.15, eyeY - scRy * 1.15);
          ctx.lineTo(ex + scRx * 1.15, eyeY + (innerSign > 0 ? scRy * 0.18 : -scRy * 0.42));
          ctx.lineTo(ex - scRx * 1.15, eyeY + (innerSign < 0 ? scRy * 0.18 : -scRy * 0.42));
        } else {
          ctx.rect(ex - scRx * 1.1, eyeY - scRy * 1.15, scRx * 2.2, scRy * 0.85);
        }
        ctx.closePath();
        ctx.fill();
      }
      // Sleek upper lash / lid line (accentuated for almond & feminine eyes)
      if (s >= 26) {
        ctx.strokeStyle = strokeDark;
        ctx.lineWidth = Math.max(0.8, (eyeShape === 'almond' || !isMale ? 0.0115 : 0.0085) * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const lx0 = ex - (isSide ? scRx * 0.78 : scRx);
        const lx1 = ex + (isSide ? scRx * 0.82 : scRx);
        if (expr === 'angry') {
          const innerSign = isSide ? 1 : (sideIdx === 0 ? 1 : -1);
          ctx.moveTo(lx0, eyeY + (innerSign < 0 ? scRy * 0.08 : -scRy * 0.56));
          ctx.lineTo(lx1, eyeY + (innerSign > 0 ? scRy * 0.08 : -scRy * 0.56));
        } else {
          ctx.moveTo(lx0, eyeY - scRy * 0.25);
          ctx.quadraticCurveTo(ex, eyeY - scRy * 1.05, lx1, eyeY - scRy * 0.25);
        }
        ctx.stroke();
      }
      // Subtle glistening tear glint on Sad expression
      if (expr === 'sad' && s >= 28) {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.86)';
        ctx.beginPath();
        ctx.arc(ex + (isSide ? scRx * 0.35 : (sideIdx === 0 ? -scRx * 0.45 : scRx * 0.45)), eyeY + scRy * 0.92, Math.max(1.0, 0.009 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (isSide) {
      drawSingleEye(hx + hRx * 0.54, 0);
    } else {
      drawSingleEye(hx - hRx * 0.40, 0);
      drawSingleEye(hx + hRx * 0.40, 1);
    }

    // Expressive Eyebrows (Front & Side — clearly positioned on the open forehead!)
    if (s >= 22) {
      ctx.strokeStyle = hair;
      ctx.lineWidth = Math.max(0.95, (isMale ? 0.017 : 0.014) * s);
      ctx.lineCap = 'round';
      const byBase = headY - 0.034 * s;
      const drawBrow = (bx0, bx1, sideIdx) => {
        const midX = (bx0 + bx1) * 0.5;
        let y0 = byBase;
        let ym = byBase - 0.010 * s;
        let y1 = byBase;
        if (expr === 'angry') {
          if (isSide) { y0 = byBase - 0.008 * s; ym = byBase + 0.004 * s; y1 = byBase + 0.016 * s; }
          else if (sideIdx === 0) { y0 = byBase - 0.006 * s; ym = byBase + 0.006 * s; y1 = byBase + 0.018 * s; }
          else { y0 = byBase + 0.018 * s; ym = byBase + 0.006 * s; y1 = byBase - 0.006 * s; }
        } else if (expr === 'worried' || expr === 'sad') {
          if (isSide) { y0 = byBase + 0.012 * s; ym = byBase - 0.002 * s; y1 = byBase - 0.014 * s; }
          else if (sideIdx === 0) { y0 = byBase + 0.014 * s; ym = byBase - 0.002 * s; y1 = byBase - 0.014 * s; }
          else { y0 = byBase - 0.014 * s; ym = byBase - 0.002 * s; y1 = byBase + 0.014 * s; }
        } else if (expr === 'hyped' || expr === 'surprised') {
          y0 = byBase - 0.012 * s; ym = byBase - 0.026 * s; y1 = byBase - 0.012 * s;
        } else if (expr === 'smirk' && (isSide || sideIdx === 1)) {
          y0 = byBase - 0.006 * s; ym = byBase - 0.020 * s; y1 = byBase - 0.004 * s;
        } else if (expr === 'calm' || expr === 'bliss') {
          y0 = byBase - 0.004 * s; ym = byBase - 0.012 * s; y1 = byBase - 0.004 * s;
        }
        ctx.beginPath();
        ctx.moveTo(bx0, y0);
        ctx.quadraticCurveTo(midX, ym, bx1, y1);
        ctx.stroke();
      };
      if (isSide) {
        drawBrow(hx + hRx * 0.34, hx + hRx * 0.80, 0);
      } else {
        drawBrow(hx - hRx * 0.64, hx - hRx * 0.16, 0);
        drawBrow(hx + hRx * 0.16, hx + hRx * 0.64, 1);
      }
    }
  }

  // 3. Selectable Nose Styles (button | classic | sculpted | soft) in Front & Side views (v318)
  if (s >= 22) {
    const nyTop = headY + 0.008 * s;
    const nyTip = headY + hRy * 0.28;
    ctx.strokeStyle = skinShade;
    ctx.lineCap = 'round';
    if (isSide) {
      // Seamless side-profile nose blending into cheek skin (stroke ONLY outer contour, zero cheek cut-line!)
      const nxBase = hx + hRx * 0.86;
      const noseOut = noseStyle === 'sculpted' ? 0.036 * s : noseStyle === 'button' ? 0.025 * s : noseStyle === 'soft' ? 0.024 * s : 0.030 * s;
      const traceOuter = () => {
        ctx.moveTo(nxBase, nyTop);
        if (noseStyle === 'button') {
          ctx.quadraticCurveTo(nxBase + noseOut * 0.45, nyTip - 0.012 * s, nxBase + noseOut, nyTip - 0.005 * s);
          ctx.quadraticCurveTo(nxBase + noseOut * 0.52, nyTip + 0.012 * s, nxBase + 0.002 * s, nyTip + 0.010 * s);
        } else if (noseStyle === 'sculpted') {
          ctx.lineTo(nxBase + noseOut, nyTip + 0.001 * s);
          ctx.quadraticCurveTo(nxBase + noseOut * 0.42, nyTip + 0.011 * s, nxBase + 0.002 * s, nyTip + 0.010 * s);
        } else if (noseStyle === 'soft') {
          ctx.quadraticCurveTo(nxBase + noseOut * 0.55, (nyTop + nyTip) * 0.54, nxBase + noseOut * 0.86, nyTip + 0.002 * s);
          ctx.quadraticCurveTo(nxBase + noseOut * 0.50, nyTip + 0.015 * s, nxBase + 0.002 * s, nyTip + 0.011 * s);
        } else {
          ctx.quadraticCurveTo(nxBase + noseOut * 0.76, nyTip - 0.007 * s, nxBase + noseOut, nyTip + 0.003 * s);
          ctx.quadraticCurveTo(nxBase + noseOut * 0.36, nyTip + 0.012 * s, nxBase + 0.002 * s, nyTip + 0.010 * s);
        }
      };
      ctx.fillStyle = skin;
      ctx.beginPath();
      traceOuter();
      ctx.lineTo(nxBase - 0.016 * s, nyTip + 0.010 * s);
      ctx.lineTo(nxBase - 0.016 * s, nyTop);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = Math.max(0.85, 0.0105 * s);
      ctx.beginPath();
      traceOuter();
      ctx.stroke();
    } else {
      ctx.lineWidth = Math.max(0.85, 0.011 * s);
      if (noseStyle === 'button') {
        // Cute upturned small button curve + tiny sun-kissed tip highlight
        ctx.beginPath();
        ctx.arc(hx, nyTip - 0.004 * s, 0.014 * s, 0.22 * Math.PI, 0.78 * Math.PI);
        ctx.stroke();
        if (s >= 32) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.beginPath();
          ctx.arc(hx, nyTip - 0.003 * s, 0.0075 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (noseStyle === 'sculpted') {
        // Defined narrow bridge contour + crisp angled tip + specular ridge highlight
        ctx.beginPath();
        ctx.moveTo(hx - 0.008 * s, nyTop + 0.002 * s);
        ctx.lineTo(hx - 0.014 * s, nyTip + 0.002 * s);
        ctx.lineTo(hx, nyTip + 0.010 * s);
        ctx.lineTo(hx + 0.014 * s, nyTip + 0.002 * s);
        ctx.stroke();
        if (s >= 32) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = Math.max(0.7, 0.007 * s);
          ctx.beginPath();
          ctx.moveTo(hx, nyTop + 0.004 * s);
          ctx.lineTo(hx, nyTip);
          ctx.stroke();
        }
      } else if (noseStyle === 'soft') {
        // Broad gentle rounded tip shadow + subtle twin nostril dimples
        ctx.fillStyle = skinShade;
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(hx, nyTip + 0.004 * s, 0.022 * s, 0.0085 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(hx - 0.015 * s, nyTip + 0.006 * s, 0.0045 * s, 0, Math.PI * 2);
        ctx.arc(hx + 0.015 * s, nyTip + 0.006 * s, 0.0045 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Classic soft curved bridge & gentle rounded tip
        ctx.beginPath();
        ctx.moveTo(hx - 0.004 * s, nyTop + 0.004 * s);
        ctx.quadraticCurveTo(hx - 0.009 * s, nyTip - 0.001 * s, hx - 0.012 * s, nyTip + 0.004 * s);
        ctx.quadraticCurveTo(hx, nyTip + 0.012 * s, hx + 0.012 * s, nyTip + 0.004 * s);
        ctx.stroke();
      }
    }
  }

  // 4. Selectable Mouth Styles × All 10 Expressions (Front & Side, v318)
  if (s >= 18) {
    const mx = isSide ? hx + hRx * 0.72 : hx;
    const my = headY + hRy * 0.56;
    const mw = (isSide ? 0.025 : (mouthStyle === 'grin' ? 0.044 : mouthStyle === 'full' ? 0.036 : mouthStyle === 'soft' ? 0.025 : 0.034)) * s;
    const mh = (mouthStyle === 'full' ? 0.018 : mouthStyle === 'soft' ? 0.010 : 0.014) * s;
    const lineCol = !isMale ? lipCol : 'rgba(110, 48, 32, 0.82)';

    if (expr === 'surprised') {
      ctx.fillStyle = '#3b0a14';
      ctx.strokeStyle = !isMale ? lipCol : lineCol;
      ctx.lineWidth = Math.max(1.0, 0.014 * s);
      ctx.beginPath();
      ctx.ellipse(mx, my + 0.004 * s, mw * 0.42, mw * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'hyped' || (mouthStyle === 'grin' && (expr === 'smile' || expr === 'bliss' || expr === 'wink'))) {
      // Radiant open grin with crisp white teeth & tinted lip border!
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(mx - mw, my - 0.004 * s);
      ctx.quadraticCurveTo(mx, my + 0.002 * s, mx + mw, my - 0.004 * s);
      ctx.quadraticCurveTo(mx, my + mw * 0.92, mx - mw, my - 0.004 * s);
      ctx.closePath();
      ctx.fill();
      // Upper bright white teeth strip
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.84, my - 0.002 * s);
      ctx.quadraticCurveTo(mx, my + 0.002 * s, mx + mw * 0.84, my - 0.002 * s);
      ctx.quadraticCurveTo(mx, my + mw * 0.34, mx - mw * 0.84, my - 0.002 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = !isMale ? lipCol : lineCol;
      ctx.lineWidth = Math.max(0.9, 0.013 * s);
      ctx.beginPath();
      ctx.moveTo(mx - mw, my - 0.004 * s);
      ctx.quadraticCurveTo(mx, my + mw * 0.92, mx + mw, my - 0.004 * s);
      ctx.stroke();
    } else if (expr === 'angry') {
      if (mouthStyle === 'grin') {
        // Clenched grit teeth!
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = strokeDark;
        ctx.lineWidth = Math.max(0.85, 0.011 * s);
        ctx.beginPath();
        ctx.roundRect?.(mx - mw * 0.72, my - mh * 0.6, mw * 1.44, mh * 1.25, mh * 0.45) ?? ctx.rect(mx - mw * 0.72, my - mh * 0.6, mw * 1.44, mh * 1.25);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = !isMale ? lipCol : lineCol;
        ctx.lineWidth = Math.max(1.1, (mouthStyle === 'full' ? 0.020 : 0.016) * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx - mw * 0.85, my + mh * 0.55);
        ctx.quadraticCurveTo(mx, my - mh * 0.95, mx + mw * 0.85, my + mh * 0.55);
        ctx.stroke();
      }
    } else if (expr === 'sad') {
      ctx.strokeStyle = !isMale ? lipCol : lineCol;
      ctx.lineWidth = Math.max(1.0, (mouthStyle === 'full' ? 0.020 : 0.015) * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.82, my + mh * 0.75);
      ctx.quadraticCurveTo(mx, my - mh * 0.65, mx + mw * 0.82, my + mh * 0.75);
      ctx.stroke();
    } else if (expr === 'worried') {
      // Wavy nervous/worried mouth curve
      ctx.strokeStyle = !isMale ? lipCol : lineCol;
      ctx.lineWidth = Math.max(1.0, 0.015 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.82, my + mh * 0.42);
      ctx.bezierCurveTo(mx - mw * 0.28, my - mh * 0.55, mx + mw * 0.28, my + mh * 0.75, mx + mw * 0.82, my + mh * 0.15);
      ctx.stroke();
    } else if (expr === 'smirk') {
      ctx.strokeStyle = !isMale ? lipCol : lineCol;
      ctx.lineWidth = Math.max(1.0, (mouthStyle === 'full' ? 0.021 : 0.016) * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.72, my + mh * 0.22);
      ctx.quadraticCurveTo(mx + mw * 0.15, my + mh * 0.36, mx + mw * 0.88, my - mh * 0.62);
      ctx.stroke();
    } else if (expr === 'calm') {
      ctx.strokeStyle = !isMale ? lipCol : lineCol;
      ctx.lineWidth = Math.max(0.95, (mouthStyle === 'full' ? 0.018 : 0.014) * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.68, my);
      ctx.quadraticCurveTo(mx, my + mh * 0.52, mx + mw * 0.68, my);
      ctx.stroke();
    } else {
      // Smile / Wink / Bliss
      const tilt = expr === 'wink' ? -mh * 0.35 : 0;
      if (!isMale && mouthStyle !== 'soft') {
        // Sculpted tinted female lips (extra plush on 'full')
        ctx.fillStyle = lipCol;
        ctx.beginPath();
        ctx.moveTo(mx - mw, my);
        ctx.quadraticCurveTo(mx - mw * 0.35, my - mh * (mouthStyle === 'full' ? 0.92 : 0.68), mx, my - mh * 0.34);
        ctx.quadraticCurveTo(mx + mw * 0.35, my - mh * (mouthStyle === 'full' ? 0.92 : 0.68) + tilt, mx + mw, my + tilt);
        ctx.quadraticCurveTo(mx, my + mh * (mouthStyle === 'full' ? 1.48 : 1.12), mx - mw, my);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = Math.max(0.95, (mouthStyle === 'full' ? 0.020 : 0.016) * s);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx - mw * 0.86, my - mh * 0.15);
        ctx.quadraticCurveTo(mx, my + mh * (expr === 'bliss' ? 1.35 : 1.05), mx + mw * 0.86, my - mh * 0.15 + tilt);
        ctx.stroke();
      }
    }
  }
  if (useParallax) ctx.restore();
}

/**
 * Draw subtle beach tattoos (wave, dive compass, or Polynesian reef band) along the live upper arm (v318).
 */
function drawTopsideBodyTattoo(ctx, ax0, ay0, ax1, ay1, s, skinDetail) {
  if (!skinDetail || s < 22) return;
  if (skinDetail !== 'wave-tat' && skinDetail !== 'compass-tat' && skinDetail !== 'tribal-tat') return;
  const mx = ax0 + (ax1 - ax0) * 0.44;
  const my = ay0 + (ay1 - ay0) * 0.44;
  const ang = Math.atan2(ay1 - ay0, ax1 - ax0);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.lineWidth = Math.max(1.0, 0.018 * s);
  ctx.lineCap = 'round';
  if (skinDetail === 'tribal-tat') {
    // Sleek twin Polynesian reef armband stripes
    ctx.beginPath();
    ctx.moveTo(-0.018 * s, -0.044 * s);
    ctx.lineTo(-0.018 * s, 0.044 * s);
    ctx.moveTo(0.020 * s, -0.042 * s);
    ctx.lineTo(0.020 * s, 0.042 * s);
    ctx.stroke();
  } else if (skinDetail === 'wave-tat') {
    // Crisp curling ocean wave ink mark
    ctx.beginPath();
    ctx.moveTo(-0.045 * s, 0.014 * s);
    ctx.quadraticCurveTo(-0.010 * s, -0.036 * s, 0.022 * s, 0.008 * s);
    ctx.quadraticCurveTo(0.042 * s, -0.024 * s, 0.052 * s, 0.014 * s);
    ctx.stroke();
  } else if (skinDetail === 'compass-tat') {
    // Crisp 4-point diver compass rose
    const r = 0.036 * s;
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.28, -r * 0.28); ctx.lineTo(r, 0); ctx.lineTo(r * 0.28, r * 0.28);
    ctx.lineTo(0, r); ctx.lineTo(-r * 0.28, r * 0.28); ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.28, -r * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw selectable Beach Hand & Dock Props (Tropical Drink, Retro Surfboard, Beach Ball, v318)!
 */
function drawTopsideBeachProp(ctx, view, chestX, s, timeSec, beachProp, armPose, swim) {
  if (!beachProp || beachProp === 'none' || s < 16) return;
  ctx.save();
  if (beachProp === 'drink') {
    // Pick the outward-clear hand so the cocktail NEVER balances on top of the diver's head or sun hat!
    const rOut = Math.abs(armPose.rx2 - chestX);
    const lOut = Math.abs(armPose.lx2 - chestX);
    const useRight = !armPose.backR && (armPose.backL || rOut >= lOut * 0.85);
    let gx = useRight ? armPose.rx2 : armPose.lx2;
    let gy = useRight ? armPose.ry2 : armPose.ly2;
    if (view !== 'side' && Math.abs(gx - chestX) < 0.24 * s && gy < -1.35 * s) {
      gx = chestX + (gx >= chestX ? 0.28 : -0.28) * s;
      gy = Math.max(gy, -1.48 * s);
    }
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(gx - 0.075 * s, gy - 0.16 * s);
    ctx.lineTo(gx + 0.075 * s, gy - 0.16 * s);
    ctx.lineTo(gx + 0.038 * s, gy + 0.01 * s);
    ctx.lineTo(gx - 0.038 * s, gy + 0.01 * s);
    ctx.closePath();
    ctx.fill();
    // Tiny cocktail umbrella & straw
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.0, 0.018 * s);
    ctx.beginPath();
    ctx.moveTo(gx + 0.01 * s, gy - 0.14 * s);
    ctx.lineTo(gx + 0.065 * s, gy - 0.26 * s);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(gx + 0.068 * s, gy - 0.25 * s, 0.072 * s, Math.PI * 1.05, Math.PI * 2.05);
    ctx.fill();
  } else if (beachProp === 'surfboard') {
    const bx = chestX + (view === 'side' ? -0.34 : 0.44) * s;
    const bh = 1.48 * s;
    const bw = 0.20 * s;
    ctx.save();
    ctx.translate(bx, -bh * 0.48);
    ctx.rotate(view === 'side' ? -0.10 : 0.11);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.0, 0.022 * s);
    ctx.beginPath();
    ctx.ellipse(0, 0, bw, bh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Retro twin racing stripes matched to swimwear!
    ctx.fillStyle = swim.primary || '#0ea5e9';
    ctx.fillRect(-bw * 0.34, -bh * 0.44, bw * 0.32, bh * 0.88);
    ctx.fillStyle = swim.accent || '#facc15';
    ctx.fillRect(bw * 0.06, -bh * 0.42, bw * 0.24, bh * 0.84);
    ctx.restore();
  } else if (beachProp === 'beach-ball') {
    const bounce = Math.abs(Math.sin(timeSec * 3.8)) * 0.08 * s;
    const br = 0.17 * s;
    const bx = chestX + (view === 'side' ? 0.38 : -0.44) * s;
    const by = -br - bounce;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(timeSec * 2.2) * 0.35);
    const segs = ['#ef4444', '#ffffff', '#38bdf8', '#facc15'];
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = segs[k];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, br, k * Math.PI * 0.5, (k + 1) * Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, br * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = Math.max(0.9, 0.018 * s);
    ctx.beginPath();
    ctx.arc(0, 0, br, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

const LEI_PETAL_COLS = Object.freeze(['#fb7185', '#fef08a', '#f472b6', '#ffffff', '#fb923c', '#38bdf8']);

/**
 * Draw a vibrant tropical hibiscus/plumeria Flower Lei garland draped along the moving
 * collarbone & shoulder contour (v312), swaying subtly with live secondary bounce physics!
 */
function drawTopsideFlowerLei(ctx, view, chestX, neckX, shoulderY, shTilt, prof, s, bbx = 0, bby = 0) {
  if (s < 14) return;
  const isSide = view === 'side';
  const swayX = clamp(bbx * 0.35, -0.024 * s, 0.024 * s);
  const swayY = clamp(bby * 0.28, -0.018 * s, 0.022 * s);
  const r = Math.max(1.6, 0.032 * s);
  const napeX = chestX + (neckX - chestX) * 0.65;
  ctx.save();
  if (isSide) {
    const pts = 7;
    for (let i = 0; i < pts; i++) {
      const t = i / (pts - 1);
      const px = (napeX - 0.06 * s) + (0.20 * s) * t + swayX * t;
      const py = shoulderY + 0.012 * s + Math.sin(t * Math.PI * 0.85) * 0.13 * s + swayY * t;
      ctx.fillStyle = LEI_PETAL_COLS[i % LEI_PETAL_COLS.length];
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      if (s >= 22) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    const halfW = Math.min(prof.sh * 0.56, 0.16) * s;
    const dropY = view === 'back' ? 0.105 * s : 0.165 * s;
    const pts = 9;
    for (let i = 0; i < pts; i++) {
      const u = (i / (pts - 1)) * 2 - 1; // -1 .. +1
      const depth = 1 - u * u;
      const px = napeX + u * halfW + swayX * depth;
      const py = shoulderY + 0.016 * s + u * shTilt * 0.52 + depth * dropY + swayY * depth;
      ctx.fillStyle = LEI_PETAL_COLS[i % LEI_PETAL_COLS.length];
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      if (s >= 22) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Zero-allocation scratch pose for 2-pass depth-sorted arm layering (far/back arms -> torso -> near/front arms)
const _armPose = {
  lx0: 0, ly0: 0, lx1: 0, ly1: 0, lx2: 0, ly2: 0,
  rx0: 0, ry0: 0, rx1: 0, ry1: 0, rx2: 0, ry2: 0,
  backL: false, backR: false,
  toastX: 0, toastY: 0, hasToast: false,
  handL: 'relaxed', handR: 'relaxed',
  wristBendL: 0, wristBendR: 0,
  wristDragL: 0, wristDragR: 0,
  trailLx: 0, trailLy: 0, trailRx: 0, trailRy: 0,
  speedL: 0, speedR: 0,
};

function computePersonArmPose(
  view,
  role,
  danceMove,
  timeSec,
  ph,
  seed,
  s,
  prof,
  chestShiftX,
  hipShiftX,
  shoulderY,
  waistY,
  hipY,
  headY,
  shTilt,
  lKneeX,
  lKneeY,
  rKneeX,
  rKneeY,
  charKey = null
) {
  const isSideView = view === 'side';
  const isBackView = view === 'back';
  const isDance = role === 'party-dance';
  const isToast = role === 'party-toast';
  const isGearZip = role === 'gear-zip';
  const isGearTank = role === 'gear-tank';

  // Seamless deltoid-welded shoulder anchors (side view sets anatomical socket slightly below trapezius crest so straps stay crisp!)
  const shHalf = prof.sh * 0.87 * s;
  const shL = isSideView ? chestShiftX + prof.sh * 0.06 * s : chestShiftX - shHalf;
  const shR = isSideView ? chestShiftX - prof.sh * 0.14 * s : chestShiftX + shHalf;
  const shLY = shoulderY + (isSideView ? 0.064 : 0.044) * s - (isSideView ? 0 : shTilt);
  const shRY = shoulderY + (isSideView ? 0.064 : 0.044) * s + (isSideView ? 0 : shTilt);

  _armPose.lx0 = shL; _armPose.ly0 = shLY;
  _armPose.rx0 = shR; _armPose.ry0 = shRY;
  _armPose.backL = isSideView;
  _armPose.backR = false;
  _armPose.hasToast = false;
  _armPose.handL = 'relaxed';
  _armPose.handR = 'relaxed';
  _armPose.wristBendL = 0;
  _armPose.wristBendR = 0;

  if (isDance) {
    const handledSequence = computeSequenceDanceArms(
      danceMove, isSideView, isBackView, timeSec, ph, seed, s, prof,
      shL, shLY, shR, shRY, chestShiftX, hipShiftX, waistY, hipY, headY, _armPose
    );
    if (handledSequence) {
      // Handled with elbow-lead/wrist-lag keyframes & expressive hand gestures!
    } else if (danceMove === 'kpop-hip-sway') {
      // Silky K-Pop S-line choreo: one hand glides sensuously along hip curve while the other sweeps overhead hair-flip / frame!
      const sw = Math.sin(timeSec * 4.4 + ph);
      const sw2 = Math.cos(timeSec * 4.4 + ph);
      const wave = Math.sin(timeSec * 8.8 + ph - 0.4) * 0.06 * s;
      _armPose.lx1 = shL - (isSideView ? 0.14 : 0.24) * s + sw * 0.05 * s;
      _armPose.ly1 = waistY - 0.04 * s + sw2 * 0.04 * s;
      _armPose.lx2 = hipShiftX - (isSideView ? 0.04 : prof.hip * 0.94) * s + sw * 0.06 * s;
      _armPose.ly2 = hipY - 0.06 * s + wave;
      _armPose.rx1 = shR + (isSideView ? 0.12 : 0.28) * s + sw * 0.06 * s;
      _armPose.ry1 = headY - 0.04 * s - sw2 * 0.08 * s;
      _armPose.rx2 = chestShiftX + (isSideView ? 0.10 : 0.14) * s - sw * 0.10 * s;
      _armPose.ry2 = headY - 0.24 * s + wave;
    } else if (danceMove === 'kpop-point') {
      // Crisp K-Pop point-choreo: alternating diagonal finger-point & silky curved overhead wrist-roll!
      const cyc = Math.sin(timeSec * 4.8 + ph);
      const alt = cyc >= 0 ? 1 : -1;
      const snap = Math.sin(Math.min(1, Math.abs(cyc) * 1.4) * Math.PI * 0.5);
      const wrist = Math.cos(timeSec * 9.6 + ph) * 0.05 * s;
      if (alt > 0) {
        _armPose.lx1 = shL - 0.22 * s; _armPose.ly1 = waistY + 0.02 * s;
        _armPose.lx2 = hipShiftX - prof.hip * 0.92 * s; _armPose.ly2 = hipY - 0.04 * s;
        _armPose.rx1 = shR + (0.24 + snap * 0.14) * s; _armPose.ry1 = shRY - (0.10 + snap * 0.16) * s;
        _armPose.rx2 = shR + (0.40 + snap * 0.16) * s; _armPose.ry2 = shRY - (0.26 + snap * 0.22) * s + wrist;
      } else {
        _armPose.lx1 = shL - (0.24 + snap * 0.14) * s; _armPose.ly1 = shLY - (0.10 + snap * 0.16) * s;
        _armPose.lx2 = shL - (0.40 + snap * 0.16) * s; _armPose.ly2 = shLY - (0.26 + snap * 0.22) * s + wrist;
        _armPose.rx1 = shR + 0.22 * s; _armPose.ry1 = waistY + 0.02 * s;
        _armPose.rx2 = hipShiftX + prof.hip * 0.92 * s; _armPose.ry2 = hipY - 0.04 * s;
      }
    } else if (danceMove === 'tiktok-wave') {
      // Viral TikTok silky body-wave: fluid hands glide along collarbone -> waist -> outer hips in hypnotic ripple!
      const wA = Math.sin(timeSec * 4.2 + ph);
      const wB = Math.cos(timeSec * 4.2 + ph);
      const glide = 0.5 + 0.5 * wA;
      _armPose.lx1 = shL - (isSideView ? -0.10 : 0.26) * s - wB * 0.05 * s;
      _armPose.ly1 = shLY + (0.04 + glide * 0.18) * s;
      _armPose.lx2 = (isSideView ? chestShiftX + 0.16 * s : chestShiftX - prof.bust * 0.68 * s) + wB * 0.06 * s;
      _armPose.ly2 = shoulderY + (0.16 + glide * 0.34) * s;
      _armPose.rx1 = shR + (isSideView ? -0.14 : 0.26) * s + wB * 0.05 * s;
      _armPose.ry1 = shRY + (0.22 - glide * 0.18) * s;
      _armPose.rx2 = (isSideView ? hipShiftX - 0.06 * s : hipShiftX + prof.hip * 0.86 * s) - wB * 0.06 * s;
      _armPose.ry2 = waistY + (0.26 - glide * 0.32) * s;
    } else if (danceMove === 'tiktok-hip-dip') {
      // Viral TikTok Hip-Dip & Shoulder Shimmy: flowing crossed chest-sweep opening into wide silky overhead arcs!
      const open = 0.5 + 0.5 * Math.sin(timeSec * 4.6 + ph);
      const shim = Math.sin(timeSec * 13.8 + ph) * 0.045 * s;
      _armPose.lx1 = shL - (0.16 + open * 0.16) * s;
      _armPose.ly1 = shLY + (0.12 - open * 0.26) * s + shim;
      _armPose.lx2 = shL - (0.04 + open * 0.34) * s;
      _armPose.ly2 = shLY + (0.10 - open * 0.50) * s - shim;
      _armPose.rx1 = shR + (0.16 + open * 0.16) * s;
      _armPose.ry1 = shRY + (0.12 - open * 0.26) * s - shim;
      _armPose.rx2 = shR + (0.04 + open * 0.34) * s;
      _armPose.ry2 = shRY + (0.10 - open * 0.50) * s + shim;
    } else if (danceMove === 'floss') {
      const swing = -grooveWave(timeSec * 8.2 + ph) * 0.42 * s;
      _armPose.lx1 = shL + swing * 0.62; _armPose.ly1 = waistY + 0.05 * s;
      _armPose.lx2 = hipShiftX + swing * 1.12 - 0.06 * s; _armPose.ly2 = hipY + 0.12 * s;
      _armPose.rx1 = shR + swing * 0.62; _armPose.ry1 = waistY + 0.05 * s;
      _armPose.rx2 = hipShiftX + swing * 1.12 + 0.06 * s; _armPose.ry2 = hipY + 0.12 * s;
      if (!isSideView) {
        if (isBackView) {
          _armPose.backL = swing > 0;
          _armPose.backR = swing <= 0;
        } else {
          _armPose.backR = swing > 0;
          _armPose.backL = swing <= 0;
        }
      }
    } else if (danceMove === 'twerk') {
      // Anatomically proportioned hands resting naturally on UPPER OUTER THIGHS (never over-stretched down to knees!)
      const cheer = Math.sin(timeSec * 4.9 + ph);
      const lThighX = isSideView ? (hipShiftX + 0.08 * s) : (hipShiftX - prof.hip * 0.94 * s);
      const rThighX = isSideView ? (hipShiftX + 0.14 * s) : (hipShiftX + prof.hip * 0.94 * s);
      const thighY = hipY + 0.09 * s;
      _armPose.lx1 = shL - (isSideView ? 0.04 : 0.16) * s; _armPose.ly1 = waistY + 0.02 * s;
      _armPose.lx2 = lThighX; _armPose.ly2 = thighY;
      if (isSideView || (seed & 1) === 0) {
        _armPose.rx1 = shR + (isSideView ? -0.04 : 0.16) * s; _armPose.ry1 = waistY + 0.02 * s;
        _armPose.rx2 = rThighX; _armPose.ry2 = thighY;
      } else {
        _armPose.rx1 = shR + 0.19 * s; _armPose.ry1 = shRY - 0.10 * s;
        _armPose.rx2 = shR + 0.15 * s + cheer * 0.05 * s; _armPose.ry2 = shRY - 0.32 * s;
      }
    } else if (danceMove === 'dab') {
      const raw = Math.max(0, Math.sin(timeSec * 4.2 + ph));
      const d = raw * raw * (3 - 2 * raw);
      _armPose.lx1 = shL - 0.22 * s + d * 0.12 * s; _armPose.ly1 = shLY - 0.08 * s - d * 0.16 * s;
      _armPose.lx2 = chestShiftX + 0.06 * s; _armPose.ly2 = headY + 0.05 * s - d * 0.05 * s;
      _armPose.rx1 = shR + 0.28 * s + d * 0.22 * s; _armPose.ry1 = shRY - 0.14 * s - d * 0.22 * s;
      _armPose.rx2 = shR + 0.48 * s + d * 0.32 * s; _armPose.ry2 = shRY - 0.28 * s - d * 0.32 * s;
      if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
    } else if (danceMove === 'disco') {
      const up = 0.5 + 0.5 * grooveWave(timeSec * 5.6 + ph);
      _armPose.lx1 = shL - 0.20 * s; _armPose.ly1 = waistY - 0.02 * s;
      _armPose.lx2 = hipShiftX - prof.hip * 0.95 * s; _armPose.ly2 = hipY - 0.04 * s;
      _armPose.rx1 = shR + (0.04 + up * 0.24) * s; _armPose.ry1 = hipY - up * 0.62 * s;
      _armPose.rx2 = shR + (0.02 + up * 0.44) * s; _armPose.ry2 = hipY + 0.06 * s - up * 1.10 * s;
      if (isBackView) { _armPose.backR = up < 0.35; }
    } else if (danceMove === 'salsa') {
      const sway = grooveWave(timeSec * 5.6 + ph - 0.45);
      _armPose.lx1 = shL - 0.22 * s; _armPose.ly1 = shLY - 0.26 * s;
      _armPose.lx2 = chestShiftX - 0.05 * s + sway * 0.12 * s; _armPose.ly2 = headY - 0.28 * s;
      _armPose.rx1 = shR + 0.24 * s; _armPose.ry1 = waistY - 0.04 * s;
      _armPose.rx2 = shR + 0.12 * s - sway * 0.10 * s; _armPose.ry2 = waistY - 0.22 * s;
    } else if (danceMove === 'running-man') {
      const pump = Math.sin(timeSec * 7.4 + ph - 0.2) * 0.22 * s;
      _armPose.lx1 = shL - (isSideView ? 0.10 : 0.15) * s; _armPose.ly1 = waistY + 0.04 * s - pump * 0.5;
      _armPose.lx2 = shL + (isSideView ? 0.14 : 0.02) * s; _armPose.ly2 = shLY - 0.05 * s - pump;
      _armPose.rx1 = shR - (isSideView ? 0.16 : -0.15) * s; _armPose.ry1 = waistY + 0.04 * s + pump * 0.5;
      _armPose.rx2 = shR + (isSideView ? 0.04 : 0.06) * s; _armPose.ry2 = shRY - 0.05 * s + pump;
      if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
    } else if (danceMove === 'body-roll') {
      const w1 = Math.sin(timeSec * 5.0 + ph - 0.35) * 0.22 * s;
      const w2 = Math.cos(timeSec * 5.0 + ph - 0.35) * 0.22 * s;
      _armPose.lx1 = shL + (isSideView ? 0.18 : -0.24) * s; _armPose.ly1 = shLY - 0.12 * s + w1;
      _armPose.lx2 = shL + (isSideView ? 0.34 : -0.40) * s; _armPose.ly2 = shLY - 0.32 * s + w2;
      _armPose.rx1 = shR + (isSideView ? -0.18 : 0.24) * s; _armPose.ry1 = shRY - 0.12 * s - w1;
      _armPose.rx2 = shR + (isSideView ? -0.30 : 0.40) * s; _armPose.ry2 = shRY - 0.32 * s - w2;
    } else if (danceMove === 'moonwalk') {
      const sw = Math.sin(timeSec * 4.2 + ph) * 0.14 * s;
      _armPose.lx1 = shL + (isSideView ? 0.14 : -0.16) * s - sw * 0.5; _armPose.ly1 = waistY + 0.02 * s;
      _armPose.lx2 = shL + (isSideView ? 0.24 : -0.22) * s - sw; _armPose.ly2 = hipY + 0.06 * s;
      _armPose.rx1 = shR + (isSideView ? -0.14 : 0.22) * s; _armPose.ry1 = shRY - 0.16 * s;
      _armPose.rx2 = chestShiftX + 0.14 * s; _armPose.ry2 = headY - 0.08 * s;
    } else if (danceMove === 'shuffle') {
      const p = grooveWave(timeSec * 8.6 + ph) * 0.20 * s;
      _armPose.lx1 = shL - (isSideView ? 0.04 : 0.22) * s; _armPose.ly1 = waistY - 0.02 * s + p * 0.4;
      _armPose.lx2 = shL + (isSideView ? 0.18 : -0.06) * s; _armPose.ly2 = waistY - 0.16 * s + p;
      _armPose.rx1 = shR + (isSideView ? -0.18 : 0.22) * s; _armPose.ry1 = waistY - 0.02 * s - p * 0.4;
      _armPose.rx2 = shR + (isSideView ? 0.02 : 0.06) * s; _armPose.ry2 = waistY - 0.16 * s - p;
    } else if (danceMove === 'robot') {
      const rp = robotPulse(timeSec, seed);
      const k = rp.snap;
      if (rp.idx === 0) {
        _armPose.lx1 = shL - 0.26 * k * s; _armPose.ly1 = shLY;
        _armPose.lx2 = shL - 0.26 * k * s; _armPose.ly2 = shLY - 0.28 * k * s;
        _armPose.rx1 = shR + 0.26 * k * s; _armPose.ry1 = shRY;
        _armPose.rx2 = shR + 0.26 * k * s; _armPose.ry2 = shRY + 0.26 * k * s;
      } else if (rp.idx === 1) {
        _armPose.lx1 = shL - 0.26 * k * s; _armPose.ly1 = shLY;
        _armPose.lx2 = shL - 0.26 * k * s; _armPose.ly2 = shLY + 0.26 * k * s;
        _armPose.rx1 = shR + 0.26 * k * s; _armPose.ry1 = shRY;
        _armPose.rx2 = shR + 0.26 * k * s; _armPose.ry2 = shRY - 0.28 * k * s;
      } else if (rp.idx === 2) {
        _armPose.lx1 = shL - 0.18 * k * s; _armPose.ly1 = waistY;
        _armPose.lx2 = chestShiftX + 0.06 * k * s; _armPose.ly2 = waistY;
        _armPose.rx1 = shR + 0.28 * k * s; _armPose.ry1 = shRY - 0.04 * s;
        _armPose.rx2 = shR + 0.28 * k * s; _armPose.ry2 = shRY - 0.30 * k * s;
        if (isBackView) _armPose.backL = true;
      } else {
        _armPose.lx1 = shL - 0.28 * k * s; _armPose.ly1 = shRY - 0.04 * s;
        _armPose.lx2 = shL - 0.28 * k * s; _armPose.ly2 = shRY - 0.30 * k * s;
        _armPose.rx1 = shR + 0.18 * k * s; _armPose.ry1 = waistY;
        _armPose.rx2 = chestShiftX - 0.06 * k * s; _armPose.ry2 = waistY;
        if (isBackView) _armPose.backR = true;
      }
    } else if (danceMove === 'hula') {
      const sweep = Math.sin(timeSec * 3.8 + ph - 0.35);
      const rip1 = Math.sin(timeSec * 7.6 + ph) * 0.07 * s;
      const rip2 = Math.cos(timeSec * 7.6 + ph) * 0.08 * s;
      if (isSideView) {
        const fwd = 0.24 * s + sweep * 0.14 * s;
        _armPose.lx1 = chestShiftX + fwd * 0.65; _armPose.ly1 = shLY + 0.08 * s + rip1;
        _armPose.lx2 = chestShiftX + fwd + 0.18 * s; _armPose.ly2 = shLY + 0.02 * s + rip2;
        _armPose.rx1 = chestShiftX + fwd * 0.50; _armPose.ry1 = shRY + 0.12 * s - rip1;
        _armPose.rx2 = chestShiftX + fwd + 0.10 * s; _armPose.ry2 = shRY + 0.06 * s - rip2;
      } else {
        const sideX = sweep * 0.34 * s;
        _armPose.lx1 = chestShiftX + sideX * 0.65 - 0.16 * s; _armPose.ly1 = shLY + 0.08 * s + rip1;
        _armPose.lx2 = chestShiftX + sideX - 0.14 * s; _armPose.ly2 = shLY + 0.02 * s + rip2;
        _armPose.rx1 = chestShiftX + sideX * 0.65 + 0.16 * s; _armPose.ry1 = shRY + 0.12 * s - rip1;
        _armPose.rx2 = chestShiftX + sideX + 0.14 * s; _armPose.ry2 = shRY + 0.06 * s - rip2;
        if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
      }
    } else if (danceMove === 'macarena') {
      const step = Math.floor(timeSec * 2.5 + seed) % 6;
      if (step === 0) {
        _armPose.lx1 = shL - 0.22 * s; _armPose.ly1 = shLY + 0.12 * s;
        _armPose.lx2 = shL - 0.42 * s; _armPose.ly2 = shLY + 0.14 * s;
        _armPose.rx1 = shR + 0.16 * s; _armPose.ry1 = waistY + 0.04 * s;
        _armPose.rx2 = shR + 0.12 * s; _armPose.ry2 = hipY + 0.04 * s;
        if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
      } else if (step === 1) {
        _armPose.lx1 = shL - 0.22 * s; _armPose.ly1 = shLY + 0.10 * s;
        _armPose.lx2 = shL - 0.44 * s; _armPose.ly2 = shLY + 0.10 * s;
        _armPose.rx1 = shR + 0.22 * s; _armPose.ry1 = shRY + 0.10 * s;
        _armPose.rx2 = shR + 0.44 * s; _armPose.ry2 = shRY + 0.10 * s;
        if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
      } else if (step === 2) {
        _armPose.lx1 = shL - 0.10 * s; _armPose.ly1 = waistY - 0.06 * s;
        _armPose.lx2 = shR - 0.04 * s; _armPose.ly2 = shRY + 0.04 * s;
        _armPose.rx1 = shR + 0.10 * s; _armPose.ry1 = waistY - 0.06 * s;
        _armPose.rx2 = shL + 0.04 * s; _armPose.ry2 = shLY + 0.04 * s;
        if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
      } else if (step === 3) {
        _armPose.lx1 = shL - 0.26 * s; _armPose.ly1 = headY - 0.02 * s;
        _armPose.lx2 = chestShiftX - 0.09 * s; _armPose.ly2 = headY - 0.08 * s;
        _armPose.rx1 = shR + 0.26 * s; _armPose.ry1 = headY - 0.02 * s;
        _armPose.rx2 = chestShiftX + 0.09 * s; _armPose.ry2 = headY - 0.08 * s;
      } else {
        // Hands resting naturally on outer hips (never clipping inside swim briefs/boardshorts!)
        _armPose.lx1 = shL - 0.22 * s; _armPose.ly1 = waistY;
        _armPose.lx2 = hipShiftX - prof.hip * 0.96 * s; _armPose.ly2 = hipY - 0.04 * s;
        _armPose.rx1 = shR + 0.22 * s; _armPose.ry1 = waistY;
        _armPose.rx2 = hipShiftX + prof.hip * 0.96 * s; _armPose.ry2 = hipY - 0.04 * s;
      }
    } else if (danceMove === 'air-guitar') {
      const strum = Math.sin(timeSec * 14.5 + ph) * 0.12 * s;
      const fret = Math.sin(timeSec * 4.6 + ph) * 0.05 * s;
      _armPose.lx1 = shL - 0.24 * s; _armPose.ly1 = waistY - 0.04 * s;
      _armPose.lx2 = shL - 0.44 * s + fret; _armPose.ly2 = shLY + 0.04 * s - fret;
      _armPose.rx1 = shR + 0.18 * s; _armPose.ry1 = waistY - 0.02 * s;
      _armPose.rx2 = chestShiftX + 0.05 * s; _armPose.ry2 = waistY + 0.06 * s + strum;
      if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
    }
    if (!handledSequence) {
      assignClassicDanceHandStyle(danceMove, timeSec, ph, _armPose);
    }
  } else if (isToast) {
    const raise = Math.sin(timeSec * 3.4 + ph) * 0.11 * s;
    _armPose.lx1 = shL - 0.18 * s; _armPose.ly1 = waistY;
    _armPose.lx2 = hipShiftX - prof.hip * 0.94 * s; _armPose.ly2 = hipY - 0.02 * s;
    const gx = shR + (isSideView ? 0.34 : 0.28) * s;
    const gy = shRY - 0.34 * s - raise;
    _armPose.rx1 = shR + (isSideView ? 0.14 : 0.18) * s; _armPose.ry1 = shRY - 0.06 * s - raise * 0.4;
    _armPose.rx2 = gx; _armPose.ry2 = gy;
    _armPose.toastX = gx; _armPose.toastY = gy; _armPose.hasToast = true;
  } else if (isGearZip) {
    const pull = Math.sin(timeSec * 3.1 + ph) * 0.085 * s;
    _armPose.lx1 = shL - 0.15 * s; _armPose.ly1 = waistY - 0.02 * s;
    _armPose.lx2 = chestShiftX - 0.12 * s; _armPose.ly2 = waistY - 0.04 * s - pull;
    _armPose.rx1 = shR + 0.15 * s; _armPose.ry1 = waistY - 0.02 * s;
    _armPose.rx2 = chestShiftX + 0.12 * s; _armPose.ry2 = waistY - 0.04 * s - pull;
    if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
  } else if (isGearTank) {
    const adj = Math.sin(timeSec * 2.6 + ph) * 0.065 * s;
    _armPose.lx1 = shL - 0.16 * s; _armPose.ly1 = shLY - 0.12 * s + adj;
    _armPose.lx2 = chestShiftX - 0.14 * s; _armPose.ly2 = shLY - 0.10 * s + adj;
    _armPose.rx1 = shR + 0.16 * s; _armPose.ry1 = waistY - 0.02 * s;
    _armPose.rx2 = chestShiftX + 0.10 * s; _armPose.ry2 = waistY + 0.02 * s - adj;
    if (isBackView) { _armPose.backL = true; _armPose.backR = true; }
  } else if (role === 'cannonball-tuck') {
    // Authentic tucked cannonball pose: both arms wrap tightly forward clasping tucked shins/knees!
    _armPose.lx1 = shL + 0.14 * s; _armPose.ly1 = waistY + 0.08 * s;
    _armPose.lx2 = lKneeX + 0.05 * s; _armPose.ly2 = lKneeY + 0.07 * s;
    _armPose.rx1 = shR + 0.16 * s; _armPose.ry1 = waistY + 0.06 * s;
    _armPose.rx2 = rKneeX + 0.06 * s; _armPose.ry2 = rKneeY + 0.05 * s;
  } else if (role === 'portrait') {
    // Relaxed neutral portrait stance — arms rest smoothly down at sides so Front & Side profiles stay 100% clear!
    const sway = Math.sin(timeSec * 1.8 + ph) * 0.012 * s;
    _armPose.lx1 = shL - (isSideView ? 0.04 : 0.09) * s; _armPose.ly1 = waistY + 0.02 * s;
    _armPose.lx2 = shL - (isSideView ? 0.02 : 0.11) * s + sway; _armPose.ly2 = hipY + 0.06 * s;
    _armPose.rx1 = shR + (isSideView ? 0.04 : 0.09) * s; _armPose.ry1 = waistY + 0.02 * s;
    _armPose.rx2 = shR + (isSideView ? 0.02 : 0.11) * s - sway; _armPose.ry2 = hipY + 0.06 * s;
  } else {
    const wave = Math.sin(timeSec * 4.2 + ph) * 0.11 * s;
    _armPose.lx1 = shL - 0.14 * s; _armPose.ly1 = waistY + 0.04 * s;
    _armPose.lx2 = hipShiftX - prof.hip * 0.90 * s; _armPose.ly2 = hipY - 0.02 * s;
    _armPose.rx1 = shR + 0.16 * s; _armPose.ry1 = shRY - 0.14 * s;
    _armPose.rx2 = shR + 0.20 * s + wave; _armPose.ry2 = shRY - 0.36 * s;
  }

  // Global anatomical arm-length 2-bone IK guard (v300): ensures NO arm on ANY dance can ever over-stretch!
  const upperArmLen = 0.295 * s;
  const foreArmLen = 0.280 * s;
  const maxReach = (upperArmLen + foreArmLen) * 0.96;
  const clampArm = (sx, sy, ex, ey, hx, hy, defaultBend) => {
    const d1 = Math.hypot(ex - sx, ey - sy);
    const d2 = Math.hypot(hx - ex, hy - ey);
    const dist = Math.hypot(hx - sx, hy - sy);
    if (d1 <= upperArmLen * 1.12 && d2 <= foreArmLen * 1.12 && dist <= maxReach) {
      return null;
    }
    let tx = hx;
    let ty = hy;
    if (dist > maxReach && dist > 0.001) {
      const k = maxReach / dist;
      tx = sx + (hx - sx) * k;
      ty = sy + (hy - sy) * k;
    }
    const cross = (ex - sx) * (ty - sy) - (ey - sy) * (tx - sx);
    const bendDir = Math.abs(cross) > 0.001 ? (cross >= 0 ? 1 : -1) : defaultBend;
    solveJoint2Bone(sx, sy, tx, ty, upperArmLen, foreArmLen, bendDir);
    return { ex: _ikX, ey: _ikY, hx: tx, hy: ty };
  };
  const cL = clampArm(_armPose.lx0, _armPose.ly0, _armPose.lx1, _armPose.ly1, _armPose.lx2, _armPose.ly2, -1);
  if (cL) {
    _armPose.lx1 = cL.ex; _armPose.ly1 = cL.ey; _armPose.lx2 = cL.hx; _armPose.ly2 = cL.hy;
  }
  const cR = clampArm(_armPose.rx0, _armPose.ry0, _armPose.rx1, _armPose.ry1, _armPose.rx2, _armPose.ry2, 1);
  if (cR) {
    _armPose.rx1 = cR.ex; _armPose.ry1 = cR.ey; _armPose.rx2 = cR.hx; _armPose.ry2 = cR.hy;
  }

  // Real-time elbow-lead / wrist-lag inertia, wrist flexion drag & smooth cross-fade on dance/step switch (v323)!
  if (isDance && charKey) {
    applyFluidArmKinematics(charKey, _armPose, danceMove, timeSec, s);
    const sL = clampArm(_armPose.lx0, _armPose.ly0, _armPose.lx1, _armPose.ly1, _armPose.lx2, _armPose.ly2, -1);
    if (sL) { _armPose.lx1 = sL.ex; _armPose.ly1 = sL.ey; _armPose.lx2 = sL.hx; _armPose.ly2 = sL.hy; }
    const sR = clampArm(_armPose.rx0, _armPose.ry0, _armPose.rx1, _armPose.ry1, _armPose.rx2, _armPose.ry2, 1);
    if (sR) { _armPose.rx1 = sR.ex; _armPose.ry1 = sR.ey; _armPose.rx2 = sR.hx; _armPose.ry2 = sR.hy; }
  } else {
    _armPose.wristDragL = 0; _armPose.wristDragR = 0;
    _armPose.trailLx = _armPose.lx2; _armPose.trailLy = _armPose.ly2;
    _armPose.trailRx = _armPose.rx2; _armPose.trailRy = _armPose.ry2;
    _armPose.speedL = 0; _armPose.speedR = 0;
  }
}

/**
 * Draw a single lively topside person (female or male, across 8 varied body types!) anchored at `(x, y)`.
 *
 * Roles:
 * - 'party-dance'  : Bathing-suit/resort reveler busting out any of 14 popular dance moves!
 * - 'party-toast'  : Partygoer raising/clinking a tropical drink with relaxed hip sway & breathing
 * - 'party-lounge' : Sunbather reclining on a bright striped beach towel
 * - 'party-float'  : Swimmer bobbing in a bright inflatable pool ring
 * - 'gear-zip'     : Diver half-in wetsuit zipping up waist
 * - 'gear-fins'    : Seated diver on dock/transom pulling a colorful diving fin onto raised foot
 * - 'gear-tank'    : Diver strapping scuba tank / adjusting BCD straps beside gear
 * - 'gear-ready'   : Fully-suited scuba diver giving an enthusiastic pre-dive OK wave
 */
export function drawTopsidePerson(ctx, x, y, scale, timeSec, spec) {
  const s = Math.max(8, scale);
  const seed = Math.abs(spec.seed || 0);
  const facing = spec.facing === -1 ? -1 : 1;
  const role = spec.role || 'party-dance';
  const { gender, prof, topStyle, bustScale } = resolveTopsidePersonProfile(spec);
  const isMale = gender === 'male';
  const isOnePiece = !isMale && topStyle === 'plunge-onepiece';
  const skinIdx = seed % SKIN_TONES.length;
  const skin = spec.customSkin?.skin || spec.skin || SKIN_TONES[skinIdx];
  const skinShade = spec.customSkin?.shade || SKIN_SHADES[skinIdx];
  const skinHi = SKIN_HIGHLIGHTS[skinIdx];
  const hair = spec.customHair || spec.hair || HAIR_COLORS[(seed * 3 + 1) % HAIR_COLORS.length];
  const defaultSwimPool = isMale ? MALE_SWIM_PALETTES : SWIM_PALETTES;
  let swim = spec.customSwim || defaultSwimPool[seed % defaultSwimPool.length];
  if (isMale && spec.customSwim && (swim.style === 'bikini' || swim.style === 'onepiece')) {
    swim = { primary: swim.primary, accent: swim.accent, style: (seed & 1) === 0 ? 'boardshorts' : 'rashguard' };
  }
  const wet = spec.customWet || WETSUIT_PALETTES[seed % WETSUIT_PALETTES.length];
  const hypeEnergy = Math.max(0, Math.min(1, Number(spec.hypeEnergy) || 0));
  const ph = seed * 1.73;
  const hScale = prof.hScale * (0.97 + (seed % 3) * 0.022);
  const moveCode = spec.danceMove ? (spec.danceMove.charCodeAt(0) & 15) : 0;
  const charKey = spec.id || (((seed & 255) << 11) | ((isMale ? 1 : 0) << 10) | ((role.charCodeAt(0) & 15) << 6) | (moveCode << 2) | (facing > 0 ? 1 : 0));

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * hScale, hScale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Floating in a colorful pool ring on the water surface (co-ed!)
  if (role === 'party-float') {
    const fc = FLOAT_COLORS[seed % FLOAT_COLORS.length];
    const bobM = Math.sin(timeSec * 2.2 + ph) * 0.06;
    const bob = bobM * s;
    const waveArm = Math.sin(timeSec * 3.6 + ph) * 0.22;
    const fBounce = computeCharacterBounceState(charKey, 0, bobM, 0, bobM, timeSec, seed, 0);
    const fBbx = fBounce.bust.x * s;
    const fBby = fBounce.bust.y * s;
    const fBtilt = fBounce.bTilt * s;
    ctx.translate(0, bob);

    ctx.fillStyle = 'rgba(4, 24, 38, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 0.1 * s, 0.64 * s, 0.14 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = fc.ring;
    ctx.lineWidth = 0.22 * s;
    ctx.beginPath();
    ctx.ellipse(0, -0.02 * s, 0.5 * s, 0.16 * s, 0, Math.PI, Math.PI * 2);
    ctx.stroke();

    if (isMale) {
      ctx.fillStyle = swim.style === 'rashguard' ? swim.primary : skin;
      traceMaleTorso(ctx, -0.56 * s, -0.3 * s, -0.14 * s, prof, s * 0.92, 0, 0, 0);
      ctx.fill();
      if (swim.style === 'rashguard') {
        ctx.fillStyle = swim.accent;
        ctx.fillRect(-prof.bust * 0.85 * s, -0.44 * s, prof.bust * 1.7 * s, 0.065 * s);
      } else {
        drawMaleChestDetails(ctx, 0, -0.56 * s, -0.3 * s, prof, s * 0.92);
      }
    } else {
      ctx.fillStyle = skin;
      traceCurvyTorso(ctx, -0.54 * s, -0.3 * s, -0.14 * s, prof, s * 0.92, 0, 0, fBbx, fBby, 0, 0, 0);
      ctx.fill();
      if (isOnePiece) {
        ctx.fillStyle = swim.primary;
        traceCurvyTorso(ctx, -0.48 * s, -0.3 * s, -0.14 * s, prof, s * 0.92, 0, 0, fBbx, fBby, 0, 0, 0);
        ctx.fill();
      }
      drawBouncingBust(ctx, 0, 0, -0.56 * s, -0.3 * s, prof, s * 0.94, fBbx, fBby, fBtilt, swim.primary, swim.accent, skin, topStyle, bustScale, false, 0);
    }

    drawTopsideHead(ctx, 0, -0.71 * s, -0.54 * s, s * 0.96, timeSec, ph, seed, isMale, 'front', skin, skinShade, hair, swim, wet, false, false, false, false, false, spec.hairStyle || null);

    const armC = isMale && swim.style === 'rashguard' ? swim.primary : skin;
    drawArticulatedArm(ctx, -prof.sh * 0.85 * s, -0.46 * s, -0.34 * s, -0.3 * s, -0.44 * s, -0.14 * s, prof.arm, s, armC, skin, skin);
    const hx = 0.4 * s + waveArm * 0.16 * s;
    const hy = -0.76 * s;
    drawArticulatedArm(ctx, prof.sh * 0.85 * s, -0.46 * s, 0.34 * s, -0.56 * s, hx, hy, prof.arm, s, armC, skin, skin);

    ctx.fillStyle = '#fde047';
    ctx.fillRect(hx - 0.055 * s, hy - 0.14 * s, 0.11 * s, 0.14 * s);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(hx - 0.04 * s, hy - 0.18 * s, 0.08 * s, 0.04 * s);

    ctx.strokeStyle = fc.ring;
    ctx.lineWidth = 0.24 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0.01 * s, 0.52 * s, 0.17 * s, 0, 0, Math.PI);
    ctx.stroke();
    ctx.strokeStyle = fc.stripe;
    ctx.lineWidth = 0.065 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0.03 * s, 0.22 * s, 0.16 * s, 0, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 2. Sunbather lounging on a bright striped beach towel (co-ed!)
  if (role === 'party-lounge') {
    const kick = Math.sin(timeSec * 2.8 + ph) * 0.07 * s;
    ctx.fillStyle = swim.primary;
    ctx.beginPath();
    ctx.roundRect(-0.92 * s, -0.07 * s, 1.84 * s, 0.13 * s, 0.04 * s);
    ctx.fill();
    ctx.fillStyle = swim.accent;
    ctx.fillRect(-0.56 * s, -0.07 * s, 0.22 * s, 0.13 * s);
    ctx.fillRect(0.28 * s, -0.07 * s, 0.22 * s, 0.13 * s);

    drawArticulatedLeg(ctx, 0.06 * s, -0.18 * s, 0.44 * s, -0.26 * s, 0.78 * s, -0.15 * s + kick, prof, s, skin, true, 1);
    drawArticulatedLeg(ctx, 0.04 * s, -0.14 * s, 0.42 * s, -0.14 * s, 0.76 * s, -0.1 * s - kick * 0.55, prof, s, skin, true, 1);

    ctx.fillStyle = skin;
    ctx.beginPath();
    if (isMale) {
      // Broad masculine reclined torso (with subtle dad-bod curve if applicable)
      const bel = (prof.belly || 0) * 0.7 * s;
      ctx.moveTo(-0.48 * s, -0.46 * s);
      ctx.bezierCurveTo(-0.34 * s, -0.54 * s, -0.16 * s, -0.44 * s - bel, 0.14 * s, -0.28 * s);
      ctx.quadraticCurveTo(0.2 * s, -0.14 * s, 0.08 * s, -0.09 * s);
      ctx.quadraticCurveTo(-0.22 * s, -0.12 * s, -0.48 * s, -0.46 * s);
    } else {
      ctx.moveTo(-0.46 * s, -0.44 * s);
      ctx.bezierCurveTo(-0.34 * s, -0.55 * s, -0.22 * s, -0.34 * s, -0.12 * s, -0.29 * s);
      ctx.bezierCurveTo(-0.02 * s, -0.37 * s, 0.14 * s, -0.33 * s, 0.18 * s, -0.16 * s);
      ctx.quadraticCurveTo(0.05 * s, -0.06 * s, -0.18 * s, -0.14 * s);
      ctx.quadraticCurveTo(-0.38 * s, -0.2 * s, -0.46 * s, -0.44 * s);
    }
    ctx.closePath();
    ctx.fill();

    if (isMale) {
      // Boardshorts on reclined male lounger
      ctx.fillStyle = swim.primary;
      ctx.beginPath();
      ctx.roundRect(-0.08 * s, -0.31 * s, 0.34 * s, 0.22 * s, 0.06 * s);
      ctx.fill();
      ctx.fillStyle = swim.accent;
      ctx.fillRect(0.08 * s, -0.31 * s, 0.055 * s, 0.22 * s);
    } else {
      const cs = Math.pow(bustScale || prof.cupScale || 1.0, 0.8);
      ctx.fillStyle = swim.primary;
      ctx.beginPath();
      ctx.ellipse(0.02 * s, -0.22 * s, 0.175 * s, 0.12 * s, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-0.3 * s, -0.45 * s, 0.105 * cs * s, 0.095 * cs * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(82, 38, 18, 0.14)';
      ctx.beginPath();
      ctx.ellipse(-0.31 * s, -0.44 * s, 0.10 * cs * s, 0.09 * cs * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = swim.primary;
      ctx.beginPath();
      ctx.ellipse(-0.37 * s, -0.42 * s, 0.125 * cs * s, 0.108 * cs * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    drawArticulatedArm(ctx, -0.42 * s, -0.38 * s, -0.54 * s, -0.24 * s, -0.64 * s, -0.12 * s, prof.arm, s, skin);
    drawArticulatedArm(ctx, -0.34 * s, -0.36 * s, -0.2 * s, -0.42 * s, -0.08 * s, -0.52 * s, prof.arm, s, skin);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-0.12 * s, -0.64 * s, 0.09 * s, 0.13 * s);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1, 0.03 * s);
    ctx.beginPath();
    ctx.moveTo(-0.06 * s, -0.64 * s);
    ctx.lineTo(-0.02 * s, -0.73 * s);
    ctx.stroke();

    drawTopsideHead(ctx, -0.56 * s, -0.58 * s, -0.46 * s, s * 0.96, timeSec, ph, seed, isMale, 'side', skin, skinShade, hair, swim, wet, false, false, false, false, false, spec.hairStyle || null);
    ctx.restore();
    return;
  }

  // 3. Diver seated on dock edge / boat transom putting on diving fins (co-ed!)
  if (role === 'gear-fins') {
    const tug = Math.sin(timeSec * 3.4 + ph) * 0.075 * s;
    const isFullSuit = (seed & 1) === 0;
    const topCol = isFullSuit ? wet.suit : swim.primary;
    const legCol = isFullSuit ? wet.suit : skin;

    ctx.fillStyle = 'rgba(8, 18, 28, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-0.05 * s, 0.03 * s, 0.38 * s, 0.08 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(-0.24 * s, -0.58 * s);
    ctx.rotate(0.24);
    ctx.fillStyle = wet.tank;
    ctx.beginPath();
    ctx.roundRect(-0.11 * s, -0.34 * s, 0.22 * s, 0.64 * s, 0.08 * s);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-0.04 * s, -0.43 * s, 0.08 * s, 0.1 * s);
    ctx.restore();

    drawArticulatedLeg(ctx, 0.02 * s, -0.14 * s, 0.28 * s, 0.03 * s, 0.3 * s, 0.42 * s, prof, s, legCol, false, 1);
    ctx.fillStyle = wet.fin;
    ctx.beginPath();
    ctx.ellipse(0.44 * s, 0.46 * s, 0.22 * s, 0.065 * s, 0.22, 0, Math.PI * 2);
    ctx.fill();

    drawArticulatedLeg(ctx, 0.02 * s, -0.17 * s, 0.34 * s, -0.35 * s + tug * 0.4, 0.56 * s, -0.18 * s + tug, prof, s, legCol, false, 1);
    ctx.fillStyle = wet.fin;
    ctx.beginPath();
    ctx.ellipse(0.68 * s + tug * 0.5, -0.16 * s + tug, 0.22 * s, 0.07 * s, 0.1, 0, Math.PI * 2);
    ctx.fill();

    if (isMale) {
      ctx.fillStyle = isFullSuit ? topCol : (swim.style === 'rashguard' ? swim.primary : skin);
      traceSideMaleTorso(ctx, -0.79 * s, -0.42 * s, -0.22 * s, prof, s * 0.92, 0.02 * s, -0.04 * s);
      ctx.fill();
      if (isFullSuit) {
        ctx.fillStyle = wet.trim;
        ctx.fillRect(-0.02 * s, -0.68 * s, 0.16 * s, 0.085 * s);
      } else {
        ctx.fillStyle = swim.primary;
        ctx.beginPath();
        ctx.roundRect(-0.2 * s, -0.32 * s, 0.36 * s, 0.24 * s, 0.06 * s);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = isFullSuit ? topCol : skin;
      traceSideCurvyTorso(ctx, -0.78 * s, -0.42 * s, -0.22 * s, prof, s * 0.92, 0.02 * s, -0.04 * s);
      ctx.fill();
      if (isFullSuit) {
        drawSideBouncingBust(ctx, 0.02 * s, -0.04 * s, -0.78 * s, -0.42 * s, prof, s * 0.92, 0, 0, topCol, wet.trim, skin, topStyle, bustScale, true);
        ctx.fillStyle = wet.trim;
        ctx.fillRect(-0.02 * s, -0.68 * s, 0.16 * s, 0.085 * s);
      } else {
        ctx.fillStyle = swim.primary;
        ctx.beginPath();
        ctx.ellipse(-0.04 * s, -0.2 * s, 0.21 * s, 0.125 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSideBouncingBust(ctx, 0.02 * s, -0.04 * s, -0.78 * s, -0.42 * s, prof, s * 0.92, 0, 0, swim.primary, swim.accent, skin, topStyle, bustScale, false);
      }
    }

    const finArmCol = isFullSuit ? wet.suit : (isMale && swim.style === 'rashguard' ? swim.primary : skin);
    drawArticulatedArm(ctx, 0.08 * s, -0.66 * s, 0.35 * s, -0.44 * s + tug * 0.4, 0.56 * s + tug * 0.3, -0.22 * s + tug, prof.arm, s, finArmCol, isFullSuit ? wet.suit : skin, skin);

    drawTopsideHead(ctx, 0.05 * s, -0.95 * s, -0.78 * s, s * 0.96, timeSec, ph, seed, isMale, 'side', skin, skinShade, hair, swim, wet, true, false, false, false, false, spec.hairStyle || null);
    ctx.restore();
    return;
  }

  // 4. Standing / 14 Popular Dance Moves / Suiting-Up Articulated Co-Ed Figure
  const isDance = role === 'party-dance';
  const isToast = role === 'party-toast';
  const isGearZip = role === 'gear-zip';
  const isGearTank = role === 'gear-tank';
  const isGearReady = role === 'gear-ready';
  const isDiveSuit = isGearReady || Boolean(spec.wearWetsuit);
  const isGear = isGearZip || isGearTank || isDiveSuit;

  const danceMove = isDance
    ? (spec.danceMove || POPULAR_DANCE_MOVES[(seed + Math.floor(timeSec / 6.5)) % POPULAR_DANCE_MOVES.length])
    : null;
  const baseView = resolveTopsidePersonView({ role, danceMove, seed, view: spec.view });
  // Continuous 2.5D Yaw Engine (v324): bridges front <-> 3/4 <-> side <-> back-3/4 <-> back with mid-dance 360° spins!
  const allowDynamicViewSwitch = Number.isFinite(spec.yawRad) || Number.isFinite(spec.spinElapsedSec) || !spec.view || Boolean(spec.allow25DSpin);
  resolveDance25DState(danceMove, role, baseView, spec.yawRad, spec.spinElapsedSec, timeSec, ph, seed, _yaw25D);
  const view = allowDynamicViewSwitch ? _yaw25D.resolvedView : baseView;
  const isFrontView = view === 'front';
  const isBackView = view === 'back';
  const isSideView = view === 'side';
  // Apply smooth 2.5D cosine width foreshortening & directional side-flip during continuous turns!
  if (_yaw25D.hasActive25D && role !== 'cannonball-tuck' && role !== 'portrait') {
    const xFlip = (allowDynamicViewSwitch && isSideView) ? _yaw25D.sideFlip : 1;
    const wScale = isSideView ? 1.0 : _yaw25D.bodyWidthScale;
    if (xFlip !== 1 || Math.abs(wScale - 1) > 0.004) {
      ctx.scale(xFlip * wScale, 1);
    }
  }

  // Natural grounded dance & idle kinematics (with beat-snapped groove, contrapposto shoulder tilt & head lag!)
  let bounceY = 0;
  let hipShiftX = 0;
  let chestShiftX = 0;
  let squatDrop = 0;
  let shTilt = 0;
  let headTiltX = 0;
  let headNodY = 0;
  let lFootX = -0.19 * s;
  let rFootX = 0.19 * s;
  let lFootY = -0.04 * s;
  let rFootY = -0.04 * s;
  let useWideKnees = false;

  if (isDance) {
    const fast = grooveWave(timeSec * 8.2 + ph);
    const med = grooveWave(timeSec * 5.6 + ph);
    const medLag = grooveWave(timeSec * 5.6 + ph - 0.38);
    const medCos = Math.cos(timeSec * 5.6 + ph);
    const slow = grooveWave(timeSec * 3.3 + ph);

    _seqBodyOut.bounceY = 0; _seqBodyOut.hipShiftX = 0; _seqBodyOut.chestShiftX = 0;
    _seqBodyOut.squatDrop = 0; _seqBodyOut.shTilt = 0; _seqBodyOut.headTiltX = 0;
    _seqBodyOut.headNodY = 0; _seqBodyOut.lFootX = lFootX; _seqBodyOut.rFootX = rFootX;
    _seqBodyOut.lFootY = lFootY; _seqBodyOut.rFootY = rFootY; _seqBodyOut.useWideKnees = false;

    if (computeSequenceDanceBody(danceMove, timeSec, ph, seed, s, _seqBodyOut)) {
      bounceY = _seqBodyOut.bounceY; hipShiftX = _seqBodyOut.hipShiftX; chestShiftX = _seqBodyOut.chestShiftX;
      squatDrop = _seqBodyOut.squatDrop; shTilt = _seqBodyOut.shTilt; headTiltX = _seqBodyOut.headTiltX;
      headNodY = _seqBodyOut.headNodY; lFootX = _seqBodyOut.lFootX; rFootX = _seqBodyOut.rFootX;
      lFootY = _seqBodyOut.lFootY; rFootY = _seqBodyOut.rFootY; useWideKnees = _seqBodyOut.useWideKnees;
    } else if (danceMove === 'kpop-hip-sway') {
      // Silky K-Pop S-line figure-8 hip roll + opposite shoulder isolation + sultry knee dip & heel pop!
      const sw = Math.sin(timeSec * 4.4 + ph);
      const sw2 = Math.cos(timeSec * 4.4 + ph);
      const pop = beatBounce(timeSec * 4.4 + ph);
      hipShiftX = sw * 0.22 * s;
      chestShiftX = -Math.sin(timeSec * 4.4 + ph - 0.45) * 0.095 * s;
      shTilt = -sw * 0.068 * s;
      squatDrop = 0.075 * s + (0.5 - 0.5 * Math.cos(timeSec * 8.8 + ph)) * 0.055 * s;
      bounceY = -pop * 0.035 * s;
      headTiltX = Math.sin(timeSec * 4.4 + ph - 0.75) * 0.065 * s;
      headNodY = sw2 * 0.022 * s;
      const liftL = Math.max(0, sw);
      const liftR = Math.max(0, -sw);
      lFootX = -0.18 * s - liftL * 0.05 * s;
      rFootX = 0.18 * s + liftR * 0.05 * s;
      lFootY = -0.04 * s - liftL * liftL * 0.075 * s;
      rFootY = -0.04 * s - liftR * liftR * 0.075 * s;
    } else if (danceMove === 'kpop-point') {
      // Rhythmic K-Pop double hip-pop + fluid waist counter-sway + cheeky alternating heel-pop!
      const beat = Math.sin(timeSec * 4.8 + ph);
      const dbl = Math.sin(timeSec * 9.6 + ph);
      hipShiftX = (beat * 0.16 + dbl * 0.055) * s;
      chestShiftX = -beat * 0.075 * s;
      shTilt = -beat * 0.055 * s;
      squatDrop = 0.06 * s + Math.abs(dbl) * 0.045 * s;
      bounceY = -beatBounce(timeSec * 9.6 + ph) * 0.05 * s;
      headTiltX = beat * 0.055 * s;
      const pL = Math.max(0, beat);
      const pR = Math.max(0, -beat);
      lFootX = -0.20 * s;
      rFootX = 0.20 * s;
      lFootY = -0.04 * s - pL * 0.08 * s;
      rFootY = -0.04 * s - pR * 0.08 * s;
    } else if (danceMove === 'tiktok-wave') {
      // Viral TikTok hypnotic fluid full-body S-wave rippling smoothly head -> chest -> waist -> hips -> knees!
      const w = timeSec * 4.2 + ph;
      headTiltX = Math.sin(w + 0.85) * 0.095 * s;
      headNodY = Math.cos(w + 0.85) * 0.028 * s;
      chestShiftX = Math.sin(w + 0.15) * 0.155 * s;
      shTilt = Math.cos(w + 0.15) * 0.052 * s;
      hipShiftX = Math.sin(w - 0.95) * 0.21 * s;
      squatDrop = 0.065 * s + (0.5 + 0.5 * Math.cos(w - 0.55)) * 0.115 * s;
      lFootX = -0.20 * s;
      rFootX = 0.20 * s;
    } else if (danceMove === 'tiktok-hip-dip') {
      // Viral TikTok syncopated hip dip + quick shoulder shimmy + fluid low-knee groove!
      const cyc = Math.sin(timeSec * 4.6 + ph);
      const dip = Math.pow(Math.abs(cyc), 1.4);
      const shim = Math.sin(timeSec * 13.8 + ph);
      hipShiftX = cyc * 0.22 * s;
      chestShiftX = -cyc * 0.07 * s + shim * 0.025 * s;
      shTilt = -cyc * 0.055 * s + shim * 0.032 * s;
      squatDrop = 0.05 * s + dip * 0.15 * s;
      headTiltX = cyc * 0.05 * s;
      lFootX = -0.24 * s;
      rFootX = 0.24 * s;
      lFootY = -0.04 * s - Math.max(0, cyc) * 0.065 * s;
      rFootY = -0.04 * s - Math.max(0, -cyc) * 0.065 * s;
      useWideKnees = true;
    } else if (danceMove === 'floss') {
      hipShiftX = fast * 0.19 * s;
      chestShiftX = -fast * 0.045 * s;
      shTilt = -fast * 0.032 * s;
      bounceY = -beatBounce(timeSec * 8.2 + ph) * 0.045 * s;
      headNodY = beatBounce(timeSec * 8.2 + ph - 0.5) * 0.02 * s;
      lFootX = -0.21 * s;
      rFootX = 0.21 * s;
    } else if (danceMove === 'twerk') {
      const pop = grooveWave(timeSec * 9.8 + ph);
      squatDrop = 0.21 * s + pop * 0.075 * s;
      hipShiftX = Math.sin(timeSec * 4.9 + ph) * 0.13 * s;
      chestShiftX = -hipShiftX * 0.35;
      shTilt = -hipShiftX * 0.14;
      lFootX = -0.29 * s;
      rFootX = 0.29 * s;
      useWideKnees = true;
    } else if (danceMove === 'dab') {
      const raw = Math.max(0, Math.sin(timeSec * 4.2 + ph));
      const d = raw * raw * (3 - 2 * raw);
      squatDrop = d * 0.12 * s;
      hipShiftX = -d * 0.12 * s;
      chestShiftX = d * 0.09 * s;
      shTilt = -d * 0.045 * s;
      headTiltX = -d * 0.11 * s;
      headNodY = d * 0.03 * s;
      lFootX = -0.25 * s;
      rFootX = 0.25 * s;
      useWideKnees = true;
    } else if (danceMove === 'disco') {
      hipShiftX = med * 0.16 * s;
      chestShiftX = -medLag * 0.06 * s;
      shTilt = -med * 0.055 * s;
      bounceY = -beatBounce(timeSec * 5.6 + ph) * 0.065 * s;
      headNodY = beatBounce(timeSec * 5.6 + ph - 0.55) * 0.025 * s;
      lFootX = -0.22 * s;
      rFootX = 0.22 * s;
    } else if (danceMove === 'salsa') {
      // Natural weight transfer: pelvis glides over planted support foot while free heel lifts!
      hipShiftX = med * 0.18 * s;
      chestShiftX = medCos * 0.065 * s;
      shTilt = -medLag * 0.045 * s;
      bounceY = -beatBounce(timeSec * 5.6 + ph) * 0.05 * s;
      const stepL = Math.max(0, Math.sin(timeSec * 5.6 + ph));
      const stepR = Math.max(0, -Math.sin(timeSec * 5.6 + ph));
      lFootX = -0.17 * s - stepL * 0.06 * s;
      rFootX = 0.17 * s + stepR * 0.06 * s;
      lFootY = -0.04 * s - stepL * stepL * 0.095 * s;
      rFootY = -0.04 * s - stepR * stepR * 0.095 * s;
      headTiltX = medLag * 0.03 * s;
    } else if (danceMove === 'running-man') {
      // Authentic grounded back slide + crisp high-knee front stomp!
      const stride = Math.sin(timeSec * 7.4 + ph);
      const liftL = Math.max(0, stride);
      const liftR = Math.max(0, -stride);
      bounceY = -beatBounce(timeSec * 7.4 + ph) * 0.095 * s;
      hipShiftX = stride * 0.05 * s;
      chestShiftX = 0.04 * s;
      shTilt = stride * 0.035 * s;
      lFootX = -0.02 * s + stride * 0.24 * s;
      rFootX = -0.02 * s - stride * 0.24 * s;
      lFootY = -0.04 * s - liftL * liftL * 0.21 * s;
      rFootY = -0.04 * s - liftR * liftR * 0.21 * s;
    } else if (danceMove === 'body-roll') {
      // Smooth traveling wave from head -> chest -> hips -> knees!
      headTiltX = Math.sin(timeSec * 5.0 + ph + 0.55) * 0.08 * s;
      chestShiftX = Math.sin(timeSec * 5.0 + ph) * 0.13 * s;
      hipShiftX = Math.sin(timeSec * 5.0 + ph - 1.15) * 0.17 * s;
      squatDrop = (0.5 + 0.5 * Math.cos(timeSec * 5.0 + ph - 0.6)) * 0.11 * s;
      lFootX = -0.20 * s;
      rFootX = 0.20 * s;
    } else if (danceMove === 'moonwalk') {
      // Iconic smooth backward glide: front foot stays flat sliding back while back heel pops up!
      const cyc = (timeSec * 2.1 + ph * 0.35) % 2;
      const half = cyc < 1 ? cyc : cyc - 1;
      const smooth = half * half * (3 - 2 * half);
      const isLeftSlide = cyc < 1;
      const slideX = (0.24 - smooth * 0.48) * s;
      const popX = (-0.24 + smooth * 0.48) * s;
      const heelPopY = -Math.sin(smooth * Math.PI) * 0.085 * s;
      if (isLeftSlide) {
        lFootX = slideX; lFootY = -0.04 * s;
        rFootX = popX;   rFootY = -0.04 * s + heelPopY;
      } else {
        rFootX = slideX; rFootY = -0.04 * s;
        lFootX = popX;   lFootY = -0.04 * s + heelPopY;
      }
      chestShiftX = 0.075 * s; // Classic cool smooth forward lean!
      hipShiftX = -0.03 * s;
      squatDrop = 0.055 * s + Math.sin(smooth * Math.PI) * 0.025 * s;
      headTiltX = 0.05 * s + Math.sin(timeSec * 4.2 + ph) * 0.025 * s;
    } else if (danceMove === 'shuffle') {
      // Energetic Melbourne shuffle / cutting-shapes heel-toe scissor steps!
      const shuf = Math.sin(timeSec * 8.6 + ph);
      const hop = beatBounce(timeSec * 8.6 + ph);
      bounceY = -hop * 0.09 * s;
      hipShiftX = shuf * 0.085 * s;
      shTilt = -shuf * 0.04 * s;
      const scis = Math.abs(shuf);
      lFootX = (-0.09 - scis * 0.21) * s;
      rFootX = (0.09 + scis * 0.21) * s;
      lFootY = -0.04 * s - Math.max(0, shuf) * 0.09 * s;
      rFootY = -0.04 * s - Math.max(0, -shuf) * 0.09 * s;
    } else if (danceMove === 'robot') {
      // Crisp quantized pose-locks with tiny mechanical micro-overshoot!
      const rp = robotPulse(timeSec, seed);
      const dir = (rp.idx === 0 || rp.idx === 3) ? 1 : -1;
      chestShiftX = dir * 0.065 * rp.snap * s;
      hipShiftX = -dir * 0.03 * rp.snap * s;
      shTilt = dir * 0.045 * rp.snap * s;
      headTiltX = -dir * 0.055 * rp.snap * s;
      squatDrop = (rp.idx & 1) ? 0.06 * rp.snap * s : 0.015 * s;
      lFootX = -0.22 * s;
      rFootX = 0.22 * s;
    } else if (danceMove === 'hula') {
      // Lush slow tropical figure-8 hip sway with soft grounded knees!
      const sw = Math.sin(timeSec * 3.8 + ph);
      const sw2 = Math.cos(timeSec * 3.8 + ph);
      hipShiftX = sw * 0.19 * s;
      chestShiftX = sw2 * 0.04 * s;
      shTilt = -sw * 0.03 * s;
      squatDrop = 0.07 * s + (0.5 - 0.5 * Math.cos(timeSec * 7.6 + ph)) * 0.03 * s;
      headTiltX = -sw * 0.03 * s;
      lFootX = -0.20 * s;
      rFootX = 0.20 * s;
    } else if (danceMove === 'macarena') {
      // Classic 6-step beat cycle (0..4 arm steps, 5 hip wiggle + hop!)
      const step = Math.floor(timeSec * 2.5 + seed) % 6;
      const beatF = (timeSec * 2.5 + seed) % 1;
      if (step === 5) {
        hipShiftX = Math.sin(beatF * Math.PI * 4) * 0.16 * s;
        bounceY = -Math.sin(beatF * Math.PI) * 0.12 * s;
      } else {
        hipShiftX = Math.sin(timeSec * 5.0 + ph) * 0.06 * s;
        bounceY = -beatBounce(timeSec * 2.5 * Math.PI + ph) * 0.04 * s;
      }
      lFootX = -0.20 * s;
      rFootX = 0.20 * s;
    } else if (danceMove === 'air-guitar') {
      // Rock-star power stance + headbanging groove!
      const shred = Math.sin(timeSec * 9.2 + ph);
      const rock = Math.sin(timeSec * 4.6 + ph);
      squatDrop = 0.13 * s + Math.abs(rock) * 0.045 * s;
      hipShiftX = rock * 0.08 * s;
      chestShiftX = -rock * 0.06 * s;
      shTilt = -0.055 * s + rock * 0.03 * s;
      headNodY = (0.5 + 0.5 * shred) * 0.055 * s;
      headTiltX = rock * 0.05 * s;
      lFootX = -0.28 * s;
      rFootX = 0.28 * s;
      useWideKnees = true;
    } else {
      // 'ymca': Energetic festival hop cycling Y - M - C - A!
      const hop = beatBounce(timeSec * 6.2 + ph);
      bounceY = -hop * 0.13 * s;
      hipShiftX = slow * 0.12 * s;
      shTilt = -slow * 0.035 * s;
      lFootX = -0.23 * s;
      rFootX = 0.23 * s;
    }
  } else if (role === 'cannonball-tuck') {
    // Tight mid-air tucked cannonball ball: crouched torso + knees pulled snugly up toward chest!
    squatDrop = 0.28 * s;
    chestShiftX = 0.14 * s;
    hipShiftX = -0.06 * s;
    headNodY = 0.024 * s;
    lFootX = 0.08 * s;
    lFootY = -0.46 * s;
    rFootX = 0.15 * s;
    rFootY = -0.42 * s;
  } else if (isToast) {
    // Relaxed musical weight shift + subtle breathing & head nod
    const groove = grooveWave(timeSec * 3.4 + ph);
    hipShiftX = groove * 0.085 * s;
    chestShiftX = -groove * 0.025 * s;
    shTilt = -groove * 0.025 * s;
    bounceY = -Math.max(0, groove) * 0.03 * s;
    headNodY = Math.sin(timeSec * 6.8 + ph - 0.5) * 0.015 * s;
  } else {
    // Natural subtle breathing & relaxed weight shift for suiting-up divers!
    const breath = Math.sin(timeSec * 2.1 + ph);
    bounceY = breath * 0.012 * s;
    hipShiftX = Math.sin(timeSec * 1.4 + ph) * 0.025 * s;
  }

  // Slightly subtler, more poised dance amplitude scaling & gentle bounce energy (v300)!
  if (isDance) {
    hipShiftX *= 0.80;
    chestShiftX *= 0.80;
    shTilt *= 0.80;
    headTiltX *= 0.80;
    headNodY *= 0.82;
    bounceY *= 0.84;
    squatDrop *= 0.86;
  }

  // Live crowd hype jump-cheer overlay
  if (hypeEnergy > 0.04) {
    const cheerHop = beatBounce(timeSec * (11.0 + (seed % 3) * 1.0) + ph);
    bounceY -= cheerHop * (0.14 * hypeEnergy) * s;
    hipShiftX += Math.sin(timeSec * 7.6 + ph) * 0.04 * hypeEnergy * s;
  }

  // 3D Depth Projection for feet & dynamic 2.5D articulated floor-plane shadows + beat puffs (v324)!
  const lFootZPre = isDance ? (-0.18 * _yaw25D.sinYaw + Math.sin(timeSec * 4.4 + ph) * 0.22 * _yaw25D.cosYaw) : 0;
  const rFootZPre = isDance ? (0.18 * _yaw25D.sinYaw - Math.sin(timeSec * 4.4 + ph) * 0.22 * _yaw25D.cosYaw) : 0;
  if (!spec.noShadow) {
    draw25DFloorShadowsAndPuffs(
      ctx,
      isSideView ? lFootX * 0.72 - 0.03 * s : lFootX,
      lFootY,
      isSideView ? rFootX * 0.72 + 0.05 * s : rFootX,
      rFootY,
      lFootZPre,
      rFootZPre,
      bounceY,
      s,
      timeSec,
      isDance,
      _yaw25D.isSpinning
    );
  }

  // 7.5-head editorial beach proportions (long sculpted legs, defined high waist, spine-locked head & neck!)
  // Clamp headTiltX & lock headY directly to shoulderY so the head NEVER drifts or disconnects on any dance (v306)!
  headTiltX = clamp(headTiltX, -0.042 * s, 0.042 * s);
  headNodY = clamp(headNodY, -0.014 * s, 0.028 * s);
  const hipY = -0.82 * s + bounceY + squatDrop;
  const waistY = -1.10 * s + bounceY + squatDrop * 0.88;
  const shoulderY = -1.41 * s + bounceY + squatDrop * 0.78;
  const headY = shoulderY - 0.195 * s + headNodY;

  // Real-time independent damped spring-damper physics for female bust & co-ed glutes (v300 subtly refined!)
  const hypePulse = hypeEnergy > 0.04 ? Math.sin(timeSec * 12.0 + ph) * (1.85 * hypeEnergy) : 0;
  const extraPulse = ((isDance
    ? (danceMove === 'twerk' || danceMove === 'tiktok-hip-dip'
        ? Math.sin(timeSec * 9.8 + ph) * 1.65
        : danceMove === 'kpop-hip-sway' || danceMove === 'kpop-point' || danceMove === 'tiktok-wave'
          ? Math.sin(timeSec * 8.8 + ph) * 1.25
          : danceMove === 'ymca' || danceMove === 'running-man' || danceMove === 'shuffle' || danceMove === 'moonwalk'
            ? Math.sin(timeSec * 7.6 + ph) * 1.15
            : Math.sin(timeSec * 5.8 + ph) * 0.72)
    : isToast
      ? Math.sin(timeSec * 3.4 + ph) * 0.36
      : 0) + hypePulse);
  const bounceSt = computeCharacterBounceState(
    charKey,
    chestShiftX / s,
    shoulderY / s,
    hipShiftX / s,
    hipY / s,
    timeSec,
    seed,
    extraPulse,
    shTilt / s,
    (lFootY - rFootY) / s
  );
  const bbx = isMale ? 0 : bounceSt.bust.x * s;
  const bby = isMale ? 0 : bounceSt.bust.y * s;
  const bTilt = isMale ? 0 : bounceSt.bTilt * s;
  const gScaleX = isMale ? 0.94 : 1.0;
  const gScaleY = isMale ? 0.96 : 1.0;
  const gbx = bounceSt.glute.x * s * gScaleX;
  const gby = bounceSt.glute.y * s * gScaleY;
  const gTilt = bounceSt.gTilt * s * (isMale ? 0.92 : 1.0);

  // Coupled independent left/right bounce scratch objects (zero allocations per frame, v307!)
  _bustIndep.bLx = isMale ? 0 : bounceSt.bustL.x * s;
  _bustIndep.bLy = isMale ? 0 : bounceSt.bustL.y * s;
  _bustIndep.bRx = isMale ? 0 : bounceSt.bustR.x * s;
  _bustIndep.bRy = isMale ? 0 : bounceSt.bustR.y * s;

  const pecScale = (prof.belly > 0.05 ? 0.56 : 0.46) * s;
  _pecIndep.bLx = isMale ? bounceSt.bustL.x * pecScale : 0;
  _pecIndep.bLy = isMale ? bounceSt.bustL.y * pecScale : 0;
  _pecIndep.bRx = isMale ? bounceSt.bustR.x * pecScale : 0;
  _pecIndep.bRy = isMale ? bounceSt.bustR.y * pecScale : 0;

  _gluteIndep.gLx = bounceSt.gluteL.x * s * gScaleX;
  _gluteIndep.gLy = bounceSt.gluteL.y * s * gScaleY;
  _gluteIndep.gRx = bounceSt.gluteR.x * s * gScaleX;
  _gluteIndep.gRy = bounceSt.gluteR.y * s * gScaleY;

  _hairPhys.x = (bounceSt.hair?.x || 0) * s;
  _hairPhys.y = (bounceSt.hair?.y || 0) * s;

  // 4a. Grounded 2-Bone IK Sculpted Legs (3D floor-plane drop + dynamic Z-order & depth shading, v324!)
  const legColor = isGear ? wet.suit : skin;
  const rearLegColor = !isGear ? skinShade : legColor;
  const hipLegOff = isSideView ? prof.hip * 0.11 * s : prof.hip * 0.44 * s;
  const lHipX = hipShiftX + gbx * 0.25 - hipLegOff;
  const rHipX = hipShiftX + gbx * 0.25 + hipLegOff;
  const legHipY = hipY + 0.04 * s + gby * 0.25;
  const legLfx = isSideView ? lFootX * 0.72 - 0.03 * s : lFootX;
  const legRfx = isSideView ? rFootX * 0.72 + 0.05 * s : rFootX;
  const legLfy = lFootY + (isDance ? clamp(lFootZPre * 0.048 * s, -0.025 * s, 0.028 * s) : 0);
  const legRfy = rFootY + (isDance ? clamp(rFootZPre * 0.048 * s, -0.025 * s, 0.028 * s) : 0);
  const thighLen = 0.42 * s;
  const shinLen = 0.41 * s;
  const lBend = isSideView ? 1 : (useWideKnees ? -1 : -0.75);
  const rBend = isSideView ? 1 : (useWideKnees ? 1 : 0.75);

  solveJoint2Bone(lHipX, legHipY, legLfx, legLfy, thighLen, shinLen, lBend >= 0 ? 1 : -1);
  const lKneeX = isSideView ? _ikX : lHipX + (_ikX - lHipX) * (useWideKnees ? 0.78 : 0.56);
  const lKneeY = _ikY;

  solveJoint2Bone(rHipX, legHipY, legRfx, legRfy, thighLen, shinLen, rBend >= 0 ? 1 : -1);
  const rKneeX = isSideView ? _ikX : rHipX + (_ikX - rHipX) * (useWideKnees ? 0.78 : 0.56);
  const rKneeY = _ikY;

  const rBehindL = !isSideView && isDance && rFootZPre < lFootZPre - 0.08;
  const lColUse = (isSideView || (isDance && lFootZPre < rFootZPre - 0.14)) ? rearLegColor : legColor;
  const rColUse = rBehindL ? rearLegColor : legColor;
  if (rBehindL) {
    drawArticulatedLeg(ctx, rHipX, legHipY, rKneeX, rKneeY, legRfx, legRfy, prof, s, rColUse, !isGear, 0.65, false);
    drawArticulatedLeg(ctx, lHipX, legHipY, lKneeX, lKneeY, legLfx, legLfy, prof, s, lColUse, !isGear, -0.65, false);
  } else {
    drawArticulatedLeg(ctx, lHipX, legHipY, lKneeX, lKneeY, legLfx, legLfy, prof, s, lColUse, !isGear, isSideView ? 1 : -0.65, isSideView);
    drawArticulatedLeg(ctx, rHipX, legHipY, rKneeX, rKneeY, legRfx, legRfy, prof, s, rColUse, !isGear, isSideView ? 1 : 0.65, isSideView);
  }

  // Dive booties / fins for geared divers
  if (isDiveSuit) {
    ctx.fillStyle = wet.fin;
    ctx.beginPath();
    ctx.ellipse(legLfx + 0.08 * s, lFootY + 0.02 * s, 0.18 * s, 0.055 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(legRfx + 0.1 * s, rFootY + 0.02 * s, 0.18 * s, 0.055 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isGear) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(legLfx - 0.07 * s, lFootY - 0.03 * s, 0.15 * s, 0.085 * s);
    ctx.fillRect(legRfx - 0.07 * s, rFootY - 0.03 * s, 0.16 * s, 0.085 * s);
  }

  // In Female Back View, side-boobs sit on the FRONT of the chest (furthest from camera!), so draw them
  // BEFORE Pass-1 arms — guaranteeing ALL arms are ALWAYS in front of the boobs when facing away (v299)!
  if (!isMale && isBackView && !isGear) {
    drawBackViewSideBoob(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, bTilt, skin, skinShade, swim, topStyle, bustScale, _bustIndep, shTilt);
  }

  // Compute 2-pass depth-sorted arm pose BEFORE torso so far/back-layer arms tuck naturally behind torso!
  const hasSleeves = isDiveSuit || isGearTank;
  const hasShortSleeve = isMale && !isGear && (swim.style === 'rashguard' || swim.style === 'resort-shirt');
  const upperArmCol = hasSleeves ? wet.suit : (hasShortSleeve ? swim.primary : skin);
  const foreArmCol = hasSleeves ? wet.suit : skin;
  const backUpperCol = (isSideView && !hasSleeves && !hasShortSleeve) ? skinShade : upperArmCol;
  const backForeCol = (isSideView && !hasSleeves) ? skinShade : foreArmCol;
  const backHandCol = isSideView ? skinShade : skin;
  computePersonArmPose(
    view, role, danceMove, timeSec, ph, seed, s, prof,
    chestShiftX, hipShiftX, shoulderY, waistY, hipY, headY, shTilt,
    lKneeX, lKneeY, rKneeX, rKneeY, charKey
  );
  compute3DDepthProjection(danceMove, role, _yaw25D, timeSec, ph, s, _armPose, _footDepth25D);
  const wFlexL = (_armPose.wristBendL || 0) + (_armPose.wristDragL || 0);
  const wFlexR = (_armPose.wristBendR || 0) + (_armPose.wristDragR || 0);
  const lShade = _armPose.shadeL && !hasSleeves;
  const rShade = _armPose.shadeR && !hasSleeves;
  const lUpCol = lShade && !hasShortSleeve ? skinShade : upperArmCol;
  const lForeCol = lShade ? skinShade : foreArmCol;
  const lHandCol = lShade ? skinShade : skin;
  const rUpCol = rShade && !hasShortSleeve ? skinShade : upperArmCol;
  const rForeCol = rShade ? skinShade : foreArmCol;
  const rHandCol = rShade ? skinShade : skin;
  if (_armPose.backL) {
    drawArticulatedArm(ctx, _armPose.lx0, _armPose.ly0, _armPose.lx1, _armPose.ly1, _armPose.lx2, _armPose.ly2, prof.arm, s, backUpperCol, backForeCol, backHandCol, _armPose.handL, wFlexL, -1, _armPose.trailLx, _armPose.trailLy, _armPose.speedL, _armPose.scaleL);
  }
  if (_armPose.backR) {
    drawArticulatedArm(ctx, _armPose.rx0, _armPose.ry0, _armPose.rx1, _armPose.ry1, _armPose.rx2, _armPose.ry2, prof.arm, s, backUpperCol, backForeCol, backHandCol, _armPose.handR, wFlexR, 1, _armPose.trailRx, _armPose.trailRy, _armPose.speedR, _armPose.scaleR);
  }

  // Scuba cylinder strapped to back for gear-tank & gear-ready (behind torso in front/side views!)
  const tankLift = isGearTank ? Math.sin(timeSec * 2.6 + ph) * 0.055 * s : 0;
  if ((isDiveSuit || isGearTank) && !isBackView) {
    const tankX = isSideView ? chestShiftX - 0.34 * s : chestShiftX - 0.12 * s;
    const tankW = isSideView ? 0.22 * s : 0.24 * s;
    ctx.fillStyle = wet.tank;
    ctx.beginPath();
    ctx.roundRect(tankX, shoulderY + 0.02 * s + tankLift, tankW, 0.62 * s, 0.08 * s);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect?.(tankX + tankW * 0.32, shoulderY - 0.08 * s + tankLift, 0.08 * s, 0.11 * s);
  }

  // 4b-0. Draw bare neck skin anchored to spine centerline `chestShiftX` -> head `neckX` BEFORE torso & swimwear!
  const neckX = chestShiftX + headTiltX;
  drawTopsideNeck(ctx, neckX, headY, shoulderY, s, isMale, isBackView, skin, skinShade, isGearReady, chestShiftX);

  // 4b. Anatomically Accurate Co-Ed Torso & Swimwear/Gear by View ('front' | 'back' | 'side')
  if (isMale) {
    if (isSideView) {
      if (isDiveSuit || isGearTank) {
        ctx.fillStyle = wet.suit;
        traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, gbx, gby);
        ctx.fill();
        drawSideBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, wet.suit, 'rgba(15, 23, 42, 0.24)', true);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.2, 0.05 * s);
        ctx.beginPath();
        ctx.moveTo(chestShiftX + 0.04 * s, shoulderY + 0.03 * s);
        ctx.lineTo(hipShiftX - 0.04 * s, hipY + 0.02 * s);
        ctx.stroke();
      } else if (isGearZip) {
        ctx.fillStyle = swim.style === 'rashguard' ? swim.primary : skin;
        traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, gbx, gby);
        ctx.fill();
        if (swim.style !== 'rashguard' && s >= 18) {
          const pecMidY = clamp((_pecIndep.bLy + _pecIndep.bRy) * 0.18, -0.016 * s, 0.018 * s);
          ctx.fillStyle = 'rgba(104, 48, 28, 0.48)';
          ctx.beginPath();
          ctx.arc(chestShiftX + prof.bust * 0.60 * s, shoulderY + (waistY - shoulderY) * 0.44 + pecMidY, Math.max(1.0, 0.013 * s), 0, Math.PI * 2);
          ctx.fill();
        }
        const zipUp = 0.065 * s * (0.5 + 0.5 * Math.sin(timeSec * 3.1 + ph));
        ctx.fillStyle = wet.suit;
        ctx.beginPath();
        ctx.roundRect(hipShiftX - prof.hip * 0.78 * s, waistY - zipUp, prof.hip * 1.48 * s, hipY - waistY + 0.22 * s + zipUp, 0.08 * s);
        ctx.fill();
        drawSideBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, wet.suit, 'rgba(15, 23, 42, 0.24)', true);
        ctx.fillStyle = wet.trim;
        ctx.fillRect(hipShiftX - prof.hip * 0.72 * s, waistY - zipUp, prof.hip * 1.36 * s, 0.05 * s);
      } else {
        const isShirt = swim.style === 'resort-shirt';
        const isRash = swim.style === 'rashguard';
        ctx.fillStyle = isRash ? swim.primary : skin;
        traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, gbx, gby);
        ctx.fill();
        if (isShirt) {
          // Tailored torso-clipped open Hawaiian resort shirt draped cleanly over back & ribcage!
          ctx.save();
          traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, gbx, gby);
          ctx.clip?.();
          ctx.fillStyle = swim.primary;
          ctx.beginPath();
          ctx.moveTo(chestShiftX - prof.sh * 0.90 * s, shoulderY - 0.04 * s);
          ctx.lineTo(chestShiftX + prof.bust * 0.52 * s, shoulderY - 0.04 * s);
          ctx.quadraticCurveTo(chestShiftX + prof.bust * 0.44 * s, waistY, hipShiftX + prof.hip * 0.36 * s, hipY - 0.04 * s);
          ctx.lineTo(hipShiftX - prof.hip * 0.90 * s, hipY - 0.04 * s);
          ctx.closePath();
          ctx.fill();
          if (swim.pattern && swim.pattern !== 'solid') {
            ctx.save();
            ctx.clip?.();
            drawSwimPatternOverlay(ctx, chestShiftX - prof.sh * 0.90 * s, shoulderY, prof.sh * 1.6 * s, hipY - shoulderY, swim.pattern, swim.primary, swim.accent, s);
            ctx.restore();
          }
          ctx.fillStyle = swim.accent;
          ctx.fillRect(chestShiftX - prof.bust * 0.14 * s, shoulderY + 0.17 * s, prof.bust * 0.46 * s, 0.032 * s);
          ctx.restore();
          // Crisp camp-collar edge wrapping cleanly around the side of the neck
          ctx.fillStyle = swim.primary;
          ctx.beginPath();
          ctx.moveTo(neckX - 0.052 * s, shoulderY + 0.02 * s);
          ctx.lineTo(neckX - 0.042 * s, shoulderY - 0.032 * s);
          ctx.lineTo(neckX + 0.045 * s, shoulderY + 0.015 * s);
          ctx.closePath();
          ctx.fill();
        } else if (isRash) {
          // Torso-clipped chest stripe (zero side overhang!) + crisp surf crewneck collar over neck base
          ctx.save();
          traceSideMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, gbx, gby);
          ctx.clip?.();
          if (swim.pattern && swim.pattern !== 'solid') {
            drawSwimPatternOverlay(ctx, chestShiftX - prof.sh * 0.9 * s, shoulderY, prof.sh * 1.8 * s, hipY - shoulderY, swim.pattern, swim.primary, swim.accent, s);
          }
          ctx.fillStyle = swim.accent;
          ctx.fillRect(chestShiftX - prof.bust * 1.1 * s, shoulderY + 0.16 * s, prof.bust * 2.4 * s, 0.060 * s);
          ctx.restore();
          ctx.fillStyle = swim.primary;
          ctx.beginPath();
          ctx.ellipse(neckX, shoulderY + 0.008 * s, 0.068 * s, 0.026 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (s >= 18) {
          // Natural side-profile male nipple tucked cleanly on bare chest contour with subtle pec bounce
          const pecMidY = clamp((_pecIndep.bLy + _pecIndep.bRy) * 0.18, -0.016 * s, 0.018 * s);
          ctx.fillStyle = 'rgba(104, 48, 28, 0.48)';
          ctx.beginPath();
          ctx.arc(chestShiftX + prof.bust * 0.60 * s, shoulderY + (waistY - shoulderY) * 0.44 + pecMidY, Math.max(1.0, 0.013 * s), 0, Math.PI * 2);
          ctx.fill();
        }
        // Articulated leg-pivoting male boardshorts / trunks with live glute jiggle (v297)!
        drawArticulatedMaleShorts(
          ctx, 'side', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, legHipY, lKneeX, lKneeY, rKneeX, rKneeY,
          prof, s, shTilt, swim, gbx, gby, gTilt, _gluteIndep
        );
      }
    } else if (isBackView) {
      if (isDiveSuit || isGearTank) {
        ctx.fillStyle = wet.suit;
        traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
        ctx.fill();
        drawBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, gTilt, wet.suit, 'rgba(15, 23, 42, 0.28)', true, _gluteIndep);
        ctx.fillStyle = wet.tank;
        ctx.beginPath();
        ctx.roundRect(chestShiftX - 0.12 * s, shoulderY + 0.02 * s + tankLift, 0.24 * s, 0.58 * s, 0.08 * s);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(chestShiftX - 0.04 * s, shoulderY - 0.08 * s + tankLift, 0.08 * s, 0.1 * s);
      } else if (isGearZip) {
        ctx.fillStyle = swim.style === 'rashguard' ? swim.primary : skin;
        traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
        ctx.fill();
        const zipUp = 0.065 * s * (0.5 + 0.5 * Math.sin(timeSec * 3.1 + ph));
        ctx.fillStyle = wet.suit;
        ctx.beginPath();
        ctx.roundRect(hipShiftX - prof.hip * 1.04 * s, waistY - zipUp, prof.hip * 2.08 * s, hipY - waistY + 0.22 * s + zipUp, 0.08 * s);
        ctx.fill();
        drawBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, gTilt, wet.suit, 'rgba(15, 23, 42, 0.28)', true, _gluteIndep);
        ctx.strokeStyle = wet.trim;
        ctx.lineWidth = Math.max(1.1, 0.036 * s);
        ctx.beginPath();
        ctx.moveTo((chestShiftX + hipShiftX) * 0.5, waistY - zipUp);
        ctx.lineTo(hipShiftX, hipY + 0.04 * s);
        ctx.stroke();
      } else {
        const isShirt = swim.style === 'resort-shirt';
        const isRash = swim.style === 'rashguard';
        ctx.fillStyle = (isShirt || isRash) ? swim.primary : skin;
        traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
        ctx.fill();
        if (isShirt || isRash) {
          ctx.save();
          traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
          ctx.clip?.();
          if (swim.pattern && swim.pattern !== 'solid') {
            drawSwimPatternOverlay(ctx, chestShiftX - prof.sh * 1.1 * s, shoulderY, prof.sh * 2.2 * s, hipY - shoulderY, swim.pattern, swim.primary, swim.accent, s);
          }
          ctx.fillStyle = swim.accent;
          ctx.fillRect(chestShiftX - prof.bust * 1.2 * s, shoulderY + 0.16 * s, prof.bust * 2.4 * s, 0.058 * s);
          ctx.restore();
          // Clean back crewneck / shirt collar sitting neatly over the lower nape!
          ctx.fillStyle = swim.primary;
          ctx.beginPath();
          ctx.ellipse(neckX, shoulderY + 0.008 * s, 0.082 * s, 0.026 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Articulated leg-pivoting boardshorts / trunks back view with live independent L/R glute jiggle (v307)!
        drawArticulatedMaleShorts(
          ctx, 'back', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, legHipY, lKneeX, lKneeY, rKneeX, rKneeY,
          prof, s, shTilt, swim, gbx, gby, gTilt, _gluteIndep
        );
      }
    } else {
      // MALE FRONT VIEW
      if (isDiveSuit || isGearTank) {
        ctx.fillStyle = wet.suit;
        traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
        ctx.fill();
        ctx.fillStyle = wet.trim;
        ctx.fillRect(chestShiftX - prof.bust * 0.72 * s, shoulderY + 0.13 * s, prof.bust * 1.44 * s, 0.06 * s);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.2, 0.05 * s);
        ctx.beginPath();
        ctx.moveTo(chestShiftX - 0.11 * s, shoulderY + 0.02 * s);
        ctx.lineTo(hipShiftX - 0.11 * s, hipY + 0.02 * s);
        ctx.moveTo(chestShiftX + 0.11 * s, shoulderY + 0.02 * s);
        ctx.lineTo(hipShiftX + 0.11 * s, hipY + 0.02 * s);
        ctx.stroke();
      } else if (isGearZip) {
        ctx.fillStyle = swim.style === 'rashguard' ? swim.primary : skin;
        traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
        ctx.fill();
        if (swim.style !== 'rashguard') drawMaleChestDetails(ctx, chestShiftX, shoulderY, waistY, prof, s, shTilt, _pecIndep);
        const zipUp = 0.065 * s * (0.5 + 0.5 * Math.sin(timeSec * 3.1 + ph));
        ctx.fillStyle = wet.suit;
        ctx.beginPath();
        ctx.roundRect(hipShiftX - prof.hip * 1.02 * s, waistY - zipUp, prof.hip * 2.04 * s, hipY - waistY + 0.22 * s + zipUp, 0.08 * s);
        ctx.fill();
        ctx.fillStyle = wet.trim;
        ctx.fillRect(hipShiftX - prof.hip * 0.98 * s, waistY - zipUp, prof.hip * 1.96 * s, 0.055 * s);
      } else {
        const isShirt = swim.style === 'resort-shirt';
        const isRash = swim.style === 'rashguard';
        ctx.fillStyle = isRash ? swim.primary : skin;
        traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
        ctx.fill();
        if (isShirt) {
          // Tailored open unbuttoned Hawaiian resort shirt with crisp angled camp-collar lapels!
          const midX = (chestShiftX + hipShiftX) * 0.5;
          const gap = 0.052 * s;
          ctx.fillStyle = swim.primary;
          // Left shirt panel
          ctx.beginPath();
          ctx.moveTo(chestShiftX - prof.sh * 0.94 * s, shoulderY + 0.01 * s - shTilt);
          ctx.lineTo(neckX - 0.062 * s, shoulderY - 0.018 * s);
          ctx.lineTo(chestShiftX - gap * 1.05, shoulderY + 0.075 * s);
          ctx.lineTo(hipShiftX - gap, hipY - 0.04 * s);
          ctx.lineTo(hipShiftX - prof.hip * 0.96 * s, hipY - 0.04 * s);
          ctx.quadraticCurveTo(midX - prof.waist * 1.02 * s, waistY, chestShiftX - prof.sh * 0.94 * s, shoulderY + 0.01 * s - shTilt);
          ctx.closePath();
          ctx.fill();
          if (swim.pattern && swim.pattern !== 'solid') {
            ctx.save();
            ctx.clip?.();
            drawSwimPatternOverlay(ctx, chestShiftX - prof.sh * 1.05 * s, shoulderY, prof.sh * 1.1 * s, hipY - shoulderY, swim.pattern, swim.primary, swim.accent, s);
            ctx.restore();
          }
          // Right shirt panel
          ctx.beginPath();
          ctx.moveTo(chestShiftX + prof.sh * 0.94 * s, shoulderY + 0.01 * s + shTilt);
          ctx.lineTo(neckX + 0.062 * s, shoulderY - 0.018 * s);
          ctx.lineTo(chestShiftX + gap * 1.05, shoulderY + 0.075 * s);
          ctx.lineTo(hipShiftX + gap, hipY - 0.04 * s);
          ctx.lineTo(hipShiftX + prof.hip * 0.96 * s, hipY - 0.04 * s);
          ctx.quadraticCurveTo(midX + prof.waist * 1.02 * s, waistY, chestShiftX + prof.sh * 0.94 * s, shoulderY + 0.01 * s + shTilt);
          ctx.closePath();
          ctx.fill();
          if (swim.pattern && swim.pattern !== 'solid') {
            ctx.save();
            ctx.clip?.();
            drawSwimPatternOverlay(ctx, chestShiftX, shoulderY, prof.sh * 1.1 * s, hipY - shoulderY, swim.pattern, swim.primary, swim.accent, s);
            ctx.restore();
          }
          // Angled camp-collar lapel folds + subtle chest pocket accents
          if (s >= 18) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.beginPath();
            ctx.moveTo(neckX - 0.062 * s, shoulderY - 0.018 * s);
            ctx.lineTo(chestShiftX - gap * 1.05, shoulderY + 0.075 * s);
            ctx.lineTo(chestShiftX - gap * 2.15, shoulderY + 0.042 * s);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(neckX + 0.062 * s, shoulderY - 0.018 * s);
            ctx.lineTo(chestShiftX + gap * 1.05, shoulderY + 0.075 * s);
            ctx.lineTo(chestShiftX + gap * 2.15, shoulderY + 0.042 * s);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = swim.accent;
          ctx.fillRect(midX - prof.waist * 0.80 * s, waistY - 0.10 * s, prof.waist * 0.38 * s, 0.036 * s);
          ctx.fillRect(midX + prof.waist * 0.42 * s, waistY - 0.10 * s, prof.waist * 0.38 * s, 0.036 * s);
        } else if (isRash) {
          // Torso-clipped chest stripe + crisp surf crewneck collar sitting cleanly over the neck base!
          ctx.save();
          traceMaleTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, shTilt, gbx, gby);
          ctx.clip?.();
          if (swim.pattern && swim.pattern !== 'solid') {
            drawSwimPatternOverlay(ctx, chestShiftX - prof.sh * 1.1 * s, shoulderY, prof.sh * 2.2 * s, hipY - shoulderY, swim.pattern, swim.primary, swim.accent, s);
          }
          ctx.fillStyle = swim.accent;
          ctx.fillRect(chestShiftX - prof.bust * 1.2 * s, shoulderY + 0.16 * s, prof.bust * 2.4 * s, 0.060 * s);
          ctx.restore();
          ctx.fillStyle = swim.primary;
          ctx.beginPath();
          ctx.ellipse(neckX, shoulderY + 0.008 * s, 0.082 * s, 0.028 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = swim.accent;
          ctx.lineWidth = Math.max(0.8, 0.014 * s);
          ctx.beginPath();
          ctx.ellipse(neckX, shoulderY + 0.008 * s, 0.076 * s, 0.022 * s, 0, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        } else {
          drawMaleChestDetails(ctx, chestShiftX, shoulderY, waistY, prof, s, shTilt, _pecIndep);
        }

        // Articulated leg-pivoting mid-thigh boardshorts & swim briefs (v297 — follows both thigh pivots & bounce!)
        drawArticulatedMaleShorts(
          ctx, 'front', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, legHipY, lKneeX, lKneeY, rKneeX, rKneeY,
          prof, s, shTilt, swim, gbx, gby, gTilt, _gluteIndep
        );
      }
    }
  } else if (isSideView) {
    // FEMALE TRUE SIDE PROFILE (+x front bust, -x smoothly integrated glutes)
    if (isDiveSuit || isGearTank) {
      ctx.fillStyle = wet.suit;
      traceSideCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby);
      ctx.fill();
      drawSideBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, wet.suit, 'rgba(15, 23, 42, 0.24)');
      drawSideBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, wet.suit, wet.trim, skin, topStyle, bustScale, true, neckX, headY);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.2, 0.05 * s);
      ctx.beginPath();
      ctx.moveTo(chestShiftX + 0.04 * s, shoulderY + 0.03 * s);
      ctx.lineTo(hipShiftX - 0.04 * s, hipY + 0.02 * s);
      ctx.stroke();
    } else if (isGearZip) {
      ctx.fillStyle = skin;
      traceSideCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby);
      ctx.fill();
      drawSideBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, swim.primary, swim.accent, skin, topStyle === 'plunge-onepiece' ? 'triangle-halter' : topStyle, bustScale, false, neckX, headY);
      const zipUp = 0.065 * s * (0.5 + 0.5 * Math.sin(timeSec * 3.1 + ph));
      ctx.fillStyle = wet.suit;
      ctx.beginPath();
      ctx.roundRect(hipShiftX - prof.hip * 0.72 * s, waistY - zipUp, prof.hip * 1.32 * s, hipY - waistY + 0.2 * s + zipUp, 0.09 * s);
      ctx.fill();
      drawSideBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, wet.suit, 'rgba(15, 23, 42, 0.24)');
      ctx.fillStyle = wet.trim;
      ctx.fillRect(hipShiftX - prof.hip * 0.68 * s, waistY - zipUp, prof.hip * 1.24 * s, 0.05 * s);
    } else {
      ctx.fillStyle = skin;
      traceSideCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby);
      ctx.fill();
      if (!isOnePiece) {
        // Body-locked high-cut French-leg side bikini bottom with hip-crest elastic tension & glute wrap (v295)
        drawSideBouncingGlutes(ctx, hipShiftX, hipY + 0.005 * s, prof, s, gbx, gby, skin, skinShade);
        drawFittedFemaleBottoms(
          ctx, 'side', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, lKneeX, rKneeX, prof, s, bbx, bby, gbx, gby, gTilt, shTilt,
          swim, skin, topStyle, false
        );
        drawSideBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, swim.primary, swim.accent, skin, topStyle, bustScale, false, neckX, headY, swim.pattern);
      } else {
        // Side-profile designer high-cut monokini one-piece: torso-clipped waist seam (zero overhang!)
        const midX = (chestShiftX + hipShiftX) * 0.5;
        const frontWaist = prof.waist * 0.62 * s;
        const backWaist = prof.waist * 0.52 * s;
        drawSideBouncingGlutes(ctx, hipShiftX, hipY + 0.005 * s, prof, s, gbx, gby, skin, skinShade);
        drawFittedFemaleBottoms(
          ctx, 'side', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, lKneeX, rKneeX, prof, s, bbx, bby, gbx, gby, gTilt, shTilt,
          swim, skin, topStyle, true
        );
        drawSideBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, swim.primary, swim.accent, skin, topStyle, bustScale, false, neckX, headY, swim.pattern);
        ctx.save();
        traceSideCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby);
        ctx.clip?.();
        ctx.strokeStyle = swim.accent;
        ctx.lineWidth = Math.max(1.0, 0.026 * s);
        ctx.beginPath();
        ctx.moveTo(midX - backWaist - 0.06 * s, waistY);
        ctx.quadraticCurveTo(midX + 0.04 * s, waistY + 0.018 * s, midX + frontWaist + 0.06 * s, waistY);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (isBackView) {
    // FEMALE TRUE BACK VIEW
    if (isDiveSuit || isGearTank) {
      ctx.fillStyle = wet.suit;
      traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, 0, 0, gbx, gby, shTilt);
      ctx.fill();
      drawBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, gTilt, wet.suit, 'rgba(15, 23, 42, 0.28)', true, _gluteIndep);
      ctx.fillStyle = wet.tank;
      ctx.beginPath();
      ctx.roundRect(chestShiftX - 0.12 * s, shoulderY + 0.02 * s + tankLift, 0.24 * s, 0.58 * s, 0.08 * s);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(chestShiftX - 0.04 * s, shoulderY - 0.08 * s + tankLift, 0.08 * s, 0.1 * s);
    } else if (isGearZip) {
      ctx.fillStyle = skin;
      traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, 0, 0, gbx, gby, shTilt);
      ctx.fill();
      ctx.strokeStyle = swim.primary;
      ctx.lineWidth = Math.max(1.3, 0.044 * s);
      ctx.beginPath();
      ctx.moveTo(chestShiftX - prof.bust * 0.72 * s, shoulderY + 0.18 * s);
      ctx.lineTo(chestShiftX + prof.bust * 0.72 * s, shoulderY + 0.18 * s);
      ctx.stroke();
      const zipUp = 0.065 * s * (0.5 + 0.5 * Math.sin(timeSec * 3.1 + ph));
      ctx.fillStyle = wet.suit;
      ctx.beginPath();
      ctx.moveTo((chestShiftX + hipShiftX) * 0.5 - prof.waist * 1.04 * s, waistY - zipUp);
      ctx.lineTo((chestShiftX + hipShiftX) * 0.5 + prof.waist * 1.04 * s, waistY - zipUp);
      ctx.bezierCurveTo(hipShiftX + gbx * 0.7 + prof.hip * 1.02 * s, hipY - 0.06 * s + gby * 0.35, hipShiftX + gbx * 0.7 + prof.hip * 0.98 * s, hipY + 0.05 * s + gby * 0.65, hipShiftX + gbx * 0.7 + prof.hip * 0.64 * s, hipY + 0.14 * s + gby * 0.65);
      ctx.quadraticCurveTo(hipShiftX + gbx * 0.7, hipY + 0.19 * s + gby * 0.65, hipShiftX + gbx * 0.7 - prof.hip * 0.64 * s, hipY + 0.14 * s + gby * 0.65);
      ctx.bezierCurveTo(hipShiftX + gbx * 0.7 - prof.hip * 0.98 * s, hipY + 0.05 * s + gby * 0.65, hipShiftX + gbx * 0.7 - prof.hip * 1.02 * s, hipY - 0.06 * s + gby * 0.35, (chestShiftX + hipShiftX) * 0.5 - prof.waist * 1.04 * s, waistY - zipUp);
      ctx.closePath();
      ctx.fill();
      drawBouncingGlutes(ctx, hipShiftX, hipY, prof, s, gbx, gby, gTilt, wet.suit, 'rgba(15, 23, 42, 0.28)', true, _gluteIndep);
      ctx.strokeStyle = wet.trim;
      ctx.lineWidth = Math.max(1.1, 0.036 * s);
      ctx.beginPath();
      ctx.moveTo((chestShiftX + hipShiftX) * 0.5, waistY - zipUp);
      ctx.lineTo(hipShiftX + gbx * 0.4, hipY + 0.02 * s + gby * 0.4);
      ctx.stroke();
    } else {
      // Side-boobs already drawn behind Pass-1 arms above so all arms sit cleanly in front of boobs!
      ctx.fillStyle = skin;
      traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, 0, 0, gbx, gby, shTilt);
      ctx.fill();
      if (!isOnePiece) {
        // Body- & boob-hugging contoured back top clipping cleanly across torso + lower-outer side-boob cradles (v298/v307)!
        drawFittedFemaleBackTop(
          ctx, chestShiftX, hipShiftX, shoulderY, waistY, hipY, prof, s,
          bbx, bby, bTilt, gbx, gby, gTilt, shTilt, swim, skin, topStyle, bustScale, false, neckX, headY, _bustIndep
        );
        drawBouncingGlutes(ctx, hipShiftX, hipY + 0.015 * s, prof, s, gbx, gby, gTilt, skin, skinShade, false, _gluteIndep);
        drawFittedFemaleBottoms(
          ctx, 'back', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, lKneeX, rKneeX, prof, s, 0, 0, gbx, gby, gTilt, shTilt,
          swim, skin, topStyle, false, _gluteIndep
        );
      } else {
        // Tight scooped-back cheeky high-cut monokini with torso-clipped sleek waist seam!
        const midX = (chestShiftX + hipShiftX) * 0.5;
        const waW = prof.waist * 1.06 * s;
        drawBouncingGlutes(ctx, hipShiftX, hipY + 0.015 * s, prof, s, gbx, gby, gTilt, skin, skinShade, false, _gluteIndep);
        drawFittedFemaleBackTop(
          ctx, chestShiftX, hipShiftX, shoulderY, waistY, hipY, prof, s,
          bbx, bby, bTilt, gbx, gby, gTilt, shTilt, swim, skin, topStyle, bustScale, true, neckX, headY, _bustIndep
        );
        drawFittedFemaleBottoms(
          ctx, 'back', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, lKneeX, rKneeX, prof, s, 0, 0, gbx, gby, gTilt, shTilt,
          swim, skin, topStyle, true, _gluteIndep
        );
        ctx.save();
        traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, 0, 0, gbx, gby, shTilt);
        ctx.clip?.();
        ctx.strokeStyle = swim.accent;
        ctx.lineWidth = Math.max(1.0, 0.026 * s);
        ctx.beginPath();
        ctx.moveTo(midX - waW, waistY);
        ctx.quadraticCurveTo(midX, waistY + 0.022 * s, midX + waW, waistY);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else {
    // FEMALE TRUE FRONT VIEW
    if (isDiveSuit || isGearTank) {
      ctx.fillStyle = wet.suit;
      traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby, shTilt);
      ctx.fill();
      drawBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, bTilt, wet.suit, wet.trim, skin, topStyle, bustScale, true, shTilt, neckX, headY, _bustIndep);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.2, 0.048 * s);
      ctx.beginPath();
      ctx.moveTo(chestShiftX - 0.1 * s, shoulderY + 0.02 * s);
      ctx.lineTo(hipShiftX - 0.1 * s, hipY + 0.02 * s);
      ctx.moveTo(chestShiftX + 0.1 * s, shoulderY + 0.02 * s);
      ctx.lineTo(hipShiftX + 0.1 * s, hipY + 0.02 * s);
      ctx.stroke();
    } else if (isGearZip) {
      ctx.fillStyle = skin;
      traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby, shTilt);
      ctx.fill();
      drawBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, bTilt, swim.primary, swim.accent, skin, topStyle === 'plunge-onepiece' ? 'triangle-halter' : topStyle, bustScale, false, shTilt, neckX, headY, _bustIndep);
      const zipUp = 0.065 * s * (0.5 + 0.5 * Math.sin(timeSec * 3.1 + ph));
      const fhx = hipShiftX + gbx * 0.62;
      ctx.fillStyle = wet.suit;
      ctx.beginPath();
      ctx.moveTo((chestShiftX + hipShiftX) * 0.5 - prof.waist * 1.03 * s, waistY - zipUp);
      ctx.lineTo((chestShiftX + hipShiftX) * 0.5 + prof.waist * 1.03 * s, waistY - zipUp);
      ctx.bezierCurveTo(fhx + prof.hip * 0.99 * s, hipY - 0.05 * s, fhx + prof.hip * 0.95 * s, hipY + 0.04 * s, fhx + prof.hip * 0.64 * s, hipY + 0.14 * s);
      ctx.quadraticCurveTo(fhx, hipY + 0.18 * s, fhx - prof.hip * 0.64 * s, hipY + 0.14 * s);
      ctx.bezierCurveTo(fhx - prof.hip * 0.95 * s, hipY + 0.04 * s, fhx - prof.hip * 0.99 * s, hipY - 0.05 * s, (chestShiftX + hipShiftX) * 0.5 - prof.waist * 1.03 * s, waistY - zipUp);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = wet.trim;
      ctx.fillRect((chestShiftX + hipShiftX) * 0.5 - prof.waist * 1.01 * s, waistY - zipUp, prof.waist * 2.02 * s, 0.052 * s);
    } else {
      ctx.fillStyle = skin;
      traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby, shTilt);
      ctx.fill();

      if (!isOnePiece) {
        drawFemaleTorsoLandmarks(ctx, chestShiftX, hipShiftX, shoulderY, waistY, hipY, prof, s, skinShade, true);
        drawFittedFemaleBottoms(
          ctx, 'front', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, lKneeX, rKneeX, prof, s, bbx, bby, gbx, gby, gTilt, shTilt,
          swim, skin, topStyle, false
        );
        drawBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, bTilt, swim.primary, swim.accent, skin, topStyle, bustScale, false, shTilt, neckX, headY, _bustIndep, swim.pattern);
      } else {
        // Designer high-cut French-leg deep-V plunge monokini one-piece clipped strictly to exact torso!
        const fhx = hipShiftX + gbx * 0.58;
        const fhy = hipY + gby * 0.52;
        const midX = (chestShiftX + hipShiftX) * 0.5;
        const waW = prof.waist * 1.06 * s;
        ctx.save();
        traceCurvyTorso(ctx, shoulderY, waistY, hipY, prof, s, chestShiftX, hipShiftX, bbx, bby, gbx, gby, shTilt);
        ctx.clip?.();
        const eCrest = evalFrontHipEdgeAtT(0.44, chestShiftX, hipShiftX, waistY, hipY, prof, s, gbx, gby);
        ctx.fillStyle = swim.primary;
        ctx.beginPath();
        ctx.moveTo(chestShiftX - prof.sh * 1.05 * s, shoulderY + 0.004 * s - shTilt);
        ctx.lineTo(chestShiftX + prof.sh * 1.05 * s, shoulderY + 0.004 * s + shTilt);
        ctx.lineTo(eCrest.rightX + 0.06 * s, eCrest.y);
        ctx.quadraticCurveTo(eCrest.rightX - eCrest.halfW * 0.44, fhy + 0.048 * s, fhx, hipY + 0.155 * s + gby * 0.55);
        ctx.quadraticCurveTo(eCrest.leftX + eCrest.halfW * 0.44, fhy + 0.048 * s, eCrest.leftX - 0.06 * s, eCrest.y);
        ctx.closePath();
        ctx.fill();
        if (swim.pattern && swim.pattern !== 'solid') {
          ctx.save();
          ctx.clip?.();
          drawSwimPatternOverlay(ctx, chestShiftX - prof.hip * 1.15 * s, shoulderY, prof.hip * 2.3 * s, (hipY - shoulderY) + 0.18 * s, swim.pattern, swim.primary, swim.accent, s);
          ctx.restore();
        }
        // Sleek torso-clipped waist trim hugging exact waist curve (zero overhang!)
        ctx.strokeStyle = swim.accent;
        ctx.lineWidth = Math.max(1.0, 0.026 * s);
        ctx.beginPath();
        ctx.moveTo(midX - waW, waistY);
        ctx.quadraticCurveTo(midX, waistY + 0.024 * s, midX + waW, waistY);
        ctx.stroke();
        ctx.restore();
        drawFittedFemaleBottoms(
          ctx, 'front', chestShiftX, hipShiftX, shoulderY, waistY, hipY,
          lHipX, rHipX, lKneeX, rKneeX, prof, s, bbx, bby, gbx, gby, gTilt, shTilt,
          swim, skin, topStyle, true
        );
        drawFemaleTorsoLandmarks(ctx, chestShiftX, hipShiftX, shoulderY, waistY, hipY, prof, s, skinShade, false);
        drawBouncingBust(ctx, chestShiftX, hipShiftX, shoulderY, waistY, prof, s, bbx, bby, bTilt, swim.primary, swim.accent, skin, 'plunge-onepiece', bustScale, false, shTilt, neckX, headY, _bustIndep, swim.pattern);
      }
    }
  }

  // 4b-2. Tropical Flower Lei accessory draped around collarbone/shoulders (v312)!
  if (!isDiveSuit && spec.accessory === 'flower-lei') {
    drawTopsideFlowerLei(ctx, view, chestShiftX, neckX, shoulderY, shTilt, prof, s, bbx, bby);
  }

  // 4c. Pass 2: Front/Near-Layer Articulated Arms (with 3D torso cast shadows & perspective hand scaling, v324!)
  if (!_armPose.backL) {
    drawArmTorsoCastShadow(ctx, _armPose.lx0, _armPose.ly0, _armPose.lx1, _armPose.ly1, _armPose.lx2, _armPose.ly2, chestShiftX, shoulderY, hipY, prof, s, _armPose.zCamL || 0);
    drawArticulatedArm(ctx, _armPose.lx0, _armPose.ly0, _armPose.lx1, _armPose.ly1, _armPose.lx2, _armPose.ly2, prof.arm, s, lUpCol, lForeCol, lHandCol, _armPose.handL, wFlexL, -1, _armPose.trailLx, _armPose.trailLy, _armPose.speedL, _armPose.scaleL);
  }
  if (!_armPose.backR) {
    drawArmTorsoCastShadow(ctx, _armPose.rx0, _armPose.ry0, _armPose.rx1, _armPose.ry1, _armPose.rx2, _armPose.ry2, chestShiftX, shoulderY, hipY, prof, s, _armPose.zCamR || 0);
    drawArticulatedArm(ctx, _armPose.rx0, _armPose.ry0, _armPose.rx1, _armPose.ry1, _armPose.rx2, _armPose.ry2, prof.arm, s, rUpCol, rForeCol, rHandCol, _armPose.handR, wFlexR, 1, _armPose.trailRx, _armPose.trailRy, _armPose.speedR, _armPose.scaleR);
    if (!isDiveSuit && upperArmCol === skin && spec.skinDetail) {
      drawTopsideBodyTattoo(ctx, _armPose.rx0, _armPose.ry0, _armPose.rx1, _armPose.ry1, s, spec.skinDetail);
    }
  } else if (!_armPose.backL && !isDiveSuit && upperArmCol === skin && spec.skinDetail) {
    drawTopsideBodyTattoo(ctx, _armPose.lx0, _armPose.ly0, _armPose.lx1, _armPose.ly1, s, spec.skinDetail);
  }
  if (!isDiveSuit && role !== 'portrait' && role !== 'cannonball-tuck' && spec.beachProp && spec.beachProp !== 'none') {
    drawTopsideBeachProp(ctx, view, chestShiftX, s, timeSec, spec.beachProp, _armPose, swim);
  }

  if (isDance && !spec.noMusicNote && (seed % 2) === 0 && s >= 24) {
    const np = (timeSec * 0.72 + seed * 0.31) % 1;
    drawMusicNote(
      ctx,
      chestShiftX + 0.36 * s + Math.sin(timeSec * 3.4 + ph) * 0.12 * s,
      headY - 0.24 * s - np * 0.64 * s,
      Math.max(4, 0.22 * s),
      swim.accent,
      Math.sin(np * Math.PI) * 0.88
    );
  } else if (_armPose.hasToast) {
    const gx = _armPose.toastX;
    const gy = _armPose.toastY;
    ctx.fillStyle = seed % 2 === 0 ? '#fb7185' : '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(gx - 0.08 * s, gy - 0.17 * s);
    ctx.lineTo(gx + 0.08 * s, gy - 0.17 * s);
    ctx.lineTo(gx + 0.04 * s, gy);
    ctx.lineTo(gx - 0.04 * s, gy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(gx + 0.05 * s, gy - 0.2 * s, 0.08 * s, Math.PI, 0);
    ctx.fill();
  }

  // 4d. View-Aware Co-Ed Head, Hair/Cap/Hat, Accessories & Live2D Parallax Expressive Face!
  _faceOpts25D.expression = spec.expression;
  _faceOpts25D.eyeShape = spec.eyeShape;
  _faceOpts25D.noseStyle = spec.noseStyle;
  _faceOpts25D.mouthStyle = spec.mouthStyle;
  _faceOpts25D.skinDetail = spec.skinDetail;
  _faceOpts25D.facialHair = spec.facialHair;
  _faceOpts25D.eyeColor = spec.eyeColor;
  _faceOpts25D.lipColor = spec.lipColor;
  _faceOpts25D.faceYawSin = (isFrontView && !spec.noFaceParallax) ? _yaw25D.faceYawSin : 0;
  _faceOpts25D.underwaterMask = Boolean(spec.wearWetsuit);
  drawTopsideHead(
    ctx,
    neckX,
    headY,
    shoulderY,
    s,
    timeSec,
    ph,
    seed,
    isMale,
    view,
    skin,
    skinShade,
    hair,
    swim,
    wet,
    isGearZip,
    isGearTank,
    isGearReady,
    isDance,
    true,
    spec.hairStyle || null,
    spec.accessory || null,
    _hairPhys,
    _faceOpts25D
  );

  ctx.restore();
}

/**
 * Draw an open-ocean inflatable party raft / companion RIB tender packed with co-ed
 * dancers busting out popular moves & a diver pulling on fins!
 */
function drawCompanionPartyRaft(ctx, wx, toScreenX, toScreenY, scale, timeSec, seed = 0) {
  const bob = Math.sin(timeSec * 1.9 + seed * 1.7) * 0.11;
  const tilt = Math.sin(timeSec * 1.5 + seed * 2.1) * 0.032;
  const rx = toScreenX(wx);
  const ry = toScreenY(bob);

  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(tilt);

  ctx.fillStyle = 'rgba(4, 18, 34, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0.22 * scale, 2.45 * scale, 0.22 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const deckY = -0.34 * scale;
  drawBeachUmbrella(ctx, -1.45 * scale, deckY, scale * 0.88, seed + 1, -0.1);
  drawPartyGearProps(ctx, -0.05 * scale, deckY, scale * 0.82, timeSec, 'party');
  drawTopsidePerson(ctx, -0.95 * scale, deckY, scale * 0.92, timeSec, {
    role: 'party-dance',
    danceMove: seed % 2 === 0 ? 'shuffle' : 'hula',
    gender: seed % 2 === 0 ? 'male' : 'female',
    seed: seed + 1,
    facing: 1,
  });
  drawTopsidePerson(ctx, 0.45 * scale, deckY, scale * 0.92, timeSec, {
    role: 'party-dance',
    danceMove: seed % 2 === 0 ? 'salsa' : 'moonwalk',
    gender: seed % 2 === 0 ? 'female' : 'male',
    seed: seed + 4,
    facing: -1,
  });
  drawTopsidePerson(ctx, 1.05 * scale, deckY, scale * 0.9, timeSec, {
    role: 'party-dance',
    danceMove: seed % 2 === 0 ? 'air-guitar' : 'macarena',
    seed: seed + 5,
    facing: -1,
  });
  drawTopsidePerson(ctx, 1.62 * scale, deckY + 0.06 * scale, scale * 0.9, timeSec, {
    role: 'gear-fins',
    seed: seed + 7,
    facing: 1,
  });

  const raftImg = getHyperRealSprite('party-raft');
  if (raftImg) {
    const rw = 5.0 * scale;
    const rh = rw * ((raftImg.naturalHeight || raftImg.height) / Math.max(1, raftImg.naturalWidth || raftImg.width));
    ctx.drawImage(raftImg, -rw * 0.5, deckY - rh * 0.42, rw, rh);
  } else {
    ctx.fillStyle = seed % 2 === 0 ? '#facc15' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-2.3 * scale, -0.44 * scale, 4.6 * scale, 0.56 * scale, 0.28 * scale);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1.95 * scale, -0.22 * scale, 3.9 * scale, 0.09 * scale);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(-1.8 * scale, -0.4 * scale, 3.6 * scale, 0.08 * scale);
  }
  ctx.restore();
}

/**
 * Subtle golden floating "YOU" badge hovering cleanly above the player's custom topside avatar (v296).
 */
export function drawAvatarYouBadge(ctx, x, headTopY, scale, label = 'YOU') {
  if (!Number.isFinite(x) || !Number.isFinite(headTopY) || scale < 10) return;
  ctx.save();
  const fontPx = Math.max(8, Math.min(11, Math.round(scale * 0.30)));
  ctx.font = `800 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const tw = typeof ctx.measureText === 'function' ? ctx.measureText(label).width : label.length * fontPx * 0.62;
  const pw = tw + 10;
  const ph = fontPx + 6;
  const py = headTopY - ph * 0.5 - Math.max(4, scale * 0.14);
  ctx.fillStyle = 'rgba(10, 22, 38, 0.86)';
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x - pw * 0.5, py - ph * 0.5, pw, ph, ph * 0.5);
  } else {
    ctx.rect(x - pw * 0.5, py - ph * 0.5, pw, ph);
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText?.(label, x, py + 0.5);
  ctx.restore();
}

/**
 * Draw the player's custom avatar running out onto the dock/boat stern and performing a fluid,
 * butter-smooth 5-phase springboard dive into the water! (v299 — 4.00s):
 *   1. Quintic acceleration sprint along dock with forward lean (0.00 -> 0.72s)
 *   2. Coiled springboard anticipation dip & explosive upward push-off (0.72 -> 0.96s)
 *   3. Continuous ballistic swan-dive parabola with velocity-tangent pitch & sparkling flight ribbon (0.96 -> 1.92s)
 *   4. Waterline-clipped smooth entry submersion + multi-layered splash surge & ballistic gravity droplets (1.92 -> 2.70s)
 *   5. Damped-spring buoyant resurface, smiling wave with 2-segment articulated arm & gentle ripples (2.70 -> 4.00s)
 */
export function drawPlayerAvatarSiteJump(ctx, startX, edgeX, deckY, surfY, dir, scale, timeSec, opts = {}) {
  const totalDur = 4.0;
  const jump = opts.forcedElapsed !== undefined
    ? { active: opts.forcedElapsed >= 0 && opts.forcedElapsed < totalDur, elapsed: opts.forcedElapsed }
    : getAvatarSiteJumpState();
  if (!jump.active || !Number.isFinite(edgeX) || !Number.isFinite(surfY) || scale < 8) return false;

  const elapsed = jump.elapsed;
  const smoother = (u) => {
    const c = clamp(u, 0, 1);
    return c * c * c * (c * (c * 6 - 15) + 10);
  };
  const avSpec = buildTopsideSpecFromAvatar(opts.avatar || null, {
    id: 777001,
    seed: 11,
    facing: dir,
    hypeEnergy: 0.75,
    beachProp: 'none',
    noMusicNote: true,
  });
  const skinCol = avSpec.customSkin?.skin || '#e0a878';
  const skinShade = avSpec.customSkin?.shade || '#bd7f50';
  const hairCol = avSpec.customHair || '#3b2414';
  const suitCol = avSpec.customSwim?.primary || '#fb7185';
  const accentCol = avSpec.customSwim?.accent || '#fef08a';

  const tSprintEnd = 0.72;
  const tCoilEnd = 0.96;
  const tAirEnd = 1.92;
  const tSubmergeEnd = 2.18;
  const tSplashEnd = 2.74;
  const reachX = dir * scale * 2.55;
  const splashX = edgeX + reachX;
  const peakLift = scale * 1.56;

  // True smooth quadratic ballistic parabola helper for u in [0..1.25] (extends seamlessly below waterline!)
  const evalArcPos = (u) => ({
    x: edgeX + reachX * u,
    y: deckY * (1 - u) + surfY * u - 4 * peakLift * u * (1 - u),
  });
  const evalArcPitch = (u) => {
    // Continuous smooth swan-dive rotation: upward launch (-0.28) -> graceful peak arch (+0.52) -> streamlined entry (+2.28)
    const p = smoother(clamp(u, 0, 1.15) / 1.15);
    return dir * (-0.28 + p * 2.58);
  };

  ctx.save();
  if (elapsed < tSprintEnd) {
    // Phase 1: Silky quintic acceleration sprint along the dock toward the jump edge!
    const u = elapsed / tSprintEnd;
    const ease = smoother(u);
    const px = startX + (edgeX - dir * scale * 0.10 - startX) * ease;
    const lean = dir * (0.04 + 0.09 * Math.sin(u * Math.PI));
    ctx.save();
    ctx.translate(px, deckY);
    ctx.rotate(lean);
    drawTopsidePerson(ctx, 0, 0, scale * 0.98, elapsed * 1.65, {
      ...avSpec,
      role: 'party-dance',
      danceMove: 'running-man',
      view: 'side',
      facing: dir,
    });
    ctx.restore();
    drawAvatarYouBadge(ctx, px, deckY - scale * 1.94, scale, 'YOU');
  } else if (elapsed < tCoilEnd) {
    // Phase 2: Coiled springboard anticipation dip & explosive launch uncoil right on the dock edge!
    const u = (elapsed - tSprintEnd) / (tCoilEnd - tSprintEnd);
    const coil = Math.sin(u * Math.PI); // 0 -> 1 crouch peak -> 0 launch uncoil
    const launchLift = u > 0.65 ? smoother((u - 0.65) / 0.35) * scale * 0.22 : 0;
    const px = edgeX - dir * scale * 0.10 * (1 - smoother(u));
    const py = deckY - launchLift;
    const squashY = 1 - coil * 0.13 + (u > 0.65 ? (u - 0.65) * 0.22 : 0);
    const stretchX = 1 / Math.sqrt(Math.max(0.7, squashY));
    const tilt = dir * (0.14 * coil - 0.28 * smoother(Math.max(0, (u - 0.55) / 0.45)));

    // Subtle wooden dock flex ripple under planted feet
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt);
    ctx.scale(stretchX, squashY);
    drawTopsidePerson(ctx, 0, 0, scale * 0.98, 0.25 + u * 0.4, {
      ...avSpec,
      role: 'party-dance',
      danceMove: 'tiktok-wave',
      view: 'side',
      facing: dir,
      noShadow: launchLift > 2,
    });
    ctx.restore();
    drawAvatarYouBadge(ctx, px, py - scale * 1.90, scale, 'YOU');
  } else if (elapsed < tSubmergeEnd) {
    // Phase 3 & 4a: Continuous ballistic swan-dive parabola + smooth waterline-clipped entry submersion!
    const airDur = tAirEnd - tCoilEnd;
    const u = (elapsed - tCoilEnd) / airDur; // 0 at launch -> 1.0 at waterline touch -> ~1.27 fully submerged
    const pos = evalArcPos(u);
    const pitch = evalArcPitch(u);

    // Gliding shimmering reflection shadow directly on the water surface below the airborne diver
    if (u <= 1.04) {
      const hFrac = clamp((surfY - pos.y) / Math.max(1, peakLift + (surfY - deckY)), 0, 1);
      ctx.fillStyle = `rgba(6, 42, 68, ${(0.34 * (1 - hFrac * 0.65)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(pos.x, surfY + scale * 0.04, scale * (0.48 - hFrac * 0.16), scale * 0.085, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silky glowing flight-arc motion ribbon + trailing water-sparkle droplets behind the diver
    if (scale >= 12 && u > 0.06 && u < 1.12) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = Math.max(1.4, scale * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      const trailSteps = 8;
      for (let i = 0; i <= trailSteps; i++) {
        const tu = Math.max(0, u - 0.30 + (i / trailSteps) * 0.28);
        const tp = evalArcPos(tu);
        if (i === 0) ctx.moveTo(tp.x, tp.y - scale * 0.62);
        else ctx.lineTo(tp.x, tp.y - scale * 0.62);
      }
      ctx.stroke();

      for (let d = 1; d <= 5; d++) {
        const tu = Math.max(0, u - d * 0.065);
        const tp = evalArcPos(tu);
        const alpha = Math.max(0, (1 - d * 0.17) * (u > 1 ? Math.max(0, 1 - (u - 1) * 4) : 0.78));
        ctx.fillStyle = `rgba(240, 249, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y - scale * 0.62 + Math.sin(d * 2.1) * scale * 0.06, Math.max(1.3, scale * (0.075 - d * 0.01)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Clip strictly ABOVE the waterline during water entry so the diver smoothly slices INTO the water!
    ctx.save();
    if (u > 0.90) {
      ctx.beginPath();
      ctx.rect(pos.x - scale * 4, surfY - scale * 6, scale * 8, scale * 6 + scale * 0.06);
      ctx.clip?.();
    }
    ctx.translate(pos.x, pos.y - scale * 0.64);
    ctx.rotate(pitch);
    // Subtle aerodynamic stretch at peak glide -> sleek entry
    const aeroStretch = 1 + Math.sin(Math.min(1, u) * Math.PI) * 0.06;
    ctx.scale(1 / aeroStretch, aeroStretch);
    drawTopsidePerson(ctx, 0, scale * 0.78, scale * 0.94, 0.35 + u * 0.65, {
      ...avSpec,
      role: 'party-dance',
      danceMove: 'tiktok-wave',
      view: 'side',
      facing: dir,
      noShadow: true,
    });
    ctx.restore();

    if (u < 0.96) {
      drawAvatarYouBadge(ctx, pos.x, pos.y - scale * 1.78, scale, 'YOU');
    }
  }

  // Phase 4b: Multi-layered splash crown + ballistic gravity droplets + 3 staggered foam ripples!
  // Overlaps seamlessly with water entry (starts right at tAirEnd = 1.92s!) so splash erupts ON impact!
  if (elapsed >= tAirEnd && elapsed < tSplashEnd + 0.32) {
    const spDur = tSplashEnd - tAirEnd;
    const t = clamp((elapsed - tAirEnd) / spDur, 0, 1.38);
    const mainFade = clamp(1 - Math.max(0, t - 0.15) / 0.85, 0, 1);

    // 3 staggered concentric expanding surface foam rings
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rt = clamp((t - rIdx * 0.14) / 0.95, 0, 1);
      if (rt <= 0 || rt >= 1) continue;
      const rEase = 1 - Math.pow(1 - rt, 2.2);
      const rAlpha = (1 - rt) * (rIdx === 0 ? 0.92 : 0.68);
      ctx.strokeStyle = rIdx === 1
        ? `rgba(103, 232, 249, ${rAlpha.toFixed(3)})`
        : `rgba(240, 249, 255, ${rAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, scale * (0.085 - rIdx * 0.018) * (1 - rt * 0.5));
      ctx.beginPath();
      ctx.ellipse(splashX, surfY + scale * 0.05, scale * (0.34 + rEase * (1.72 - rIdx * 0.22)), scale * (0.10 + rEase * 0.12), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Translucent turquoise/white water surge crown sheets fanning smoothly outward
    if (t < 0.95) {
      const surgeH = Math.sin(clamp(t / 0.90, 0, 1) * Math.PI) * scale * 1.55;
      const surgeW = scale * (0.36 + smoother(Math.min(1, t)) * 0.95);
      ctx.fillStyle = `rgba(186, 230, 253, ${(mainFade * 0.58).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(splashX - surgeW, surfY + scale * 0.04);
      ctx.quadraticCurveTo(splashX - surgeW * 0.55, surfY - surgeH * 1.05, splashX - surgeW * 0.18, surfY - surgeH * 0.42);
      ctx.quadraticCurveTo(splashX, surfY - surgeH * 1.18, splashX + surgeW * 0.18, surfY - surgeH * 0.42);
      ctx.quadraticCurveTo(splashX + surgeW * 0.55, surfY - surgeH * 1.05, splashX + surgeW, surfY + scale * 0.04);
      ctx.closePath();
      ctx.fill();
    }

    // 12 ballistic parabolic water droplets arcing under real gravity!
    if (t < 1.05) {
      const dtSec = (elapsed - tAirEnd);
      const grav = scale * 7.8;
      for (let i = 0; i < 12; i++) {
        const frac = (i / 11) * 2 - 1; // -1 .. +1
        const vx = frac * scale * (1.85 + (i % 3) * 0.42);
        const vy0 = -scale * (3.15 + (1 - Math.abs(frac)) * 1.65 + (i % 2) * 0.45);
        const dx = splashX + vx * dtSec;
        const dy = surfY + vy0 * dtSec + 0.5 * grav * dtSec * dtSec;
        if (dy > surfY + scale * 0.12) continue;
        const dr = Math.max(1.5, scale * (0.125 - Math.abs(frac) * 0.04) * Math.max(0.2, mainFade));
        ctx.fillStyle = i % 2 === 0
          ? `rgba(240, 249, 255, ${(mainFade * 0.92).toFixed(3)})`
          : `rgba(125, 211, 252, ${(mainFade * 0.82).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating elastic "SPLASH! 💦" pill rising gently above the crown
    if (scale >= 12 && t < 0.92) {
      const badgeLift = smoother(Math.min(1, t * 1.4)) * scale * 1.42;
      drawAvatarYouBadge(ctx, splashX, surfY - badgeLift - scale * 0.42, scale, 'SPLASH! 💦');
    }
  }

  // Phase 5: Buoyant damped-spring resurface + smiling avatar with fluid 2-segment articulated waving arm!
  if (elapsed >= tSplashEnd - 0.18) {
    const waveDur = totalDur - (tSplashEnd - 0.18);
    const t = clamp((elapsed - (tSplashEnd - 0.18)) / waveDur, 0, 1);
    // Smooth buoyant damped spring pop-up with gentle overshoot + smooth fade-out settle
    const popSpring = t < 0.30
      ? 1 - Math.exp(-t * 14) * Math.cos(t * 22)
      : t > 0.82
        ? smoother((1 - t) / 0.18)
        : 1;
    const bob = Math.sin(timeSec * 5.2) * scale * 0.036 * popSpring;
    const sway = Math.sin(timeSec * 3.1) * scale * 0.03 * popSpring;
    const sx = splashX + sway;
    const by = surfY - popSpring * scale * 0.22 + bob;
    const r = scale * 0.165;

    ctx.save();
    // Clip cleanly right at the waterline so shoulders & swimsuit sit flush IN the water (zero gap!)
    ctx.beginPath();
    ctx.rect(sx - scale * 2.5, surfY - scale * 3.0, scale * 5.0, scale * 3.0 + scale * 0.06);
    ctx.clip?.();

    // Sculpted shoulders + custom bathing suit neckline emerging directly from the waterline
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.ellipse(sx, surfY + r * 0.20, r * 1.62, r * 1.15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = suitCol;
    ctx.beginPath();
    ctx.ellipse(sx, surfY + r * 0.28, r * 1.24, r * 0.78, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = Math.max(1.2, scale * 0.036);
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.86, surfY - r * 0.22);
    ctx.quadraticCurveTo(sx, surfY - r * 0.12, sx + r * 0.86, surfY - r * 0.22);
    ctx.stroke();

    // Fluid 2-segment articulated waving arm (upper arm -> elbow -> forearm -> hand with smooth phase lag!)
    const shX = sx + r * 1.18 * dir;
    const shY = by + r * 0.24;
    const elWave = Math.sin(timeSec * 10.5) * r * 0.24;
    const haWave = Math.sin(timeSec * 10.5 - 0.55) * r * 0.58;
    const elX = shX + dir * r * 0.92 + elWave * 0.4;
    const elY = shY - r * 0.72;
    const haX = elX + dir * r * 0.32 + haWave;
    const haY = elY - r * 1.16 + Math.cos(timeSec * 10.5) * r * 0.12;
    drawArticulatedArm(ctx, shX, shY, elX, elY, haX, haY, 0.088, scale * 0.95, skinCol, skinCol, skinCol);

    // Head, warm grin & wet-sheen hair matching player's custom avatar!
    ctx.fillStyle = skinShade;
    ctx.fillRect(sx - r * 0.24, by - r * 0.06, r * 0.48, r * 0.34);
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.arc(sx, by - r * 0.76, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(sx, by - r * 0.94, r * 0.98, Math.PI * 0.90, Math.PI * 2.10);
    ctx.fill();
    if (scale >= 16) {
      // Joyful eyes & bright smile!
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sx - r * 0.30, by - r * 0.76, Math.max(1.1, r * 0.11), 0, Math.PI * 2);
      ctx.arc(sx + r * 0.30, by - r * 0.76, Math.max(1.1, r * 0.11), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = Math.max(1.0, r * 0.12);
      ctx.beginPath();
      ctx.arc(sx, by - r * 0.62, r * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // Calm double expanding water ripple collar hugging the floating swimmer
    const rip1 = (timeSec * 0.85) % 1;
    const rip2 = (timeSec * 0.85 + 0.5) % 1;
    for (const rp of [rip1, rip2]) {
      ctx.strokeStyle = `rgba(224, 242, 254, ${((1 - rp) * 0.78 * popSpring).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.1, scale * 0.048 * (1 - rp * 0.4));
      ctx.beginPath();
      ctx.ellipse(sx, surfY + scale * 0.04, scale * (0.42 + rp * 0.92), scale * (0.09 + rp * 0.07), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (popSpring > 0.25) {
      drawAvatarYouBadge(ctx, sx, by - r * 2.15, scale, 'YOU');
    }
  }
  ctx.restore();
  return true;
}

/**
 * Level-start cinematic transition (v300):
 * Your custom avatar stands on the dock/boat stern, makes an energized ready motion (0.00-0.58s),
 * snaps into full livery-matched scuba gear with a bright equip burst (0.58-1.12s),
 * coils & dives smoothly into the water (1.12-2.04s), and splashes down into a seamless
 * underwater handoff to your playable diver avatar (2.04-2.65s)!
 */
export function drawPlayerAvatarDiveLaunch(ctx, startX, edgeX, deckY, surfY, dir, scale, timeSec, opts = {}) {
  const forced = opts.forcedElapsed !== undefined;
  const state = forced
    ? {
        active: opts.forcedElapsed >= 0 && opts.forcedElapsed < 2.65,
        elapsed: opts.forcedElapsed,
        duration: 2.65,
        livery: opts.livery || null,
      }
    : getAvatarDiveLaunchState();
  if (!state || !state.active || state.elapsed < 0) return false;

  const elapsed = state.elapsed;
  const totalDur = state.duration || 2.65;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smoother = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * c * (c * (c * 6 - 15) + 10);
  };

  const avSpec = buildTopsideSpecFromAvatar(opts.avatar || null, {
    id: opts.actorId || 777009,
    seed: opts.actorSeed || 11,
    beachProp: 'none',
    noMusicNote: true,
  });
  const badgePrefix = typeof opts.badgeName === 'string' && opts.badgeName ? opts.badgeName.slice(0, 10) : '';
  const pal = resolveDiverLiveryPalette(state.livery || opts.livery || null);
  const customWet = {
    suit: pal.suitMid || '#1e293b',
    trim: pal.trim || pal.accent || '#38bdf8',
    tank: pal.tankFinish?.mid || pal.tankFinish?.top || '#eab308',
    fin: pal.finTip || pal.finColor || '#38bdf8',
  };

  const standX = edgeX - dir * scale * 0.16;
  const rawTargetX = Number.isFinite(opts.targetSplashX) ? opts.targetSplashX : (edgeX + dir * scale * 2.35);
  const splashX = dir > 0
    ? clamp(rawTargetX, edgeX + scale * 1.15, edgeX + scale * 3.85)
    : clamp(rawTargetX, edgeX - scale * 3.85, edgeX - scale * 1.15);

  const tReadyEnd = 0.58;
  const tGearEnd = 1.12;
  const tCoilEnd = 1.32;
  const tAirEnd = 2.04;
  const tSubmergeEnd = 2.24;

  const peakLift = Math.max(scale * 1.32, Math.abs(surfY - deckY) * 0.55 + scale * 1.10);
  const arcX0 = edgeX;
  const arcY0 = deckY - scale * 0.16;
  const arcY1 = surfY + scale * 0.08;
  const evalArcPos = (u) => {
    const x = arcX0 + (splashX - arcX0) * u;
    if (u <= 1) {
      return {
        x,
        y: arcY0 * (1 - u) + arcY1 * u - 4 * peakLift * u * (1 - u),
      };
    }
    const slopeY = (arcY1 - arcY0) + 4 * peakLift;
    return {
      x,
      y: arcY1 + slopeY * (u - 1),
    };
  };
  const evalArcPitch = (u) => {
    const cu = clamp(u, 0, 1.3);
    if (cu < 0.25) {
      const k = smoother(cu / 0.25);
      return dir * (-0.24 + k * 0.18);
    }
    if (cu < 0.72) {
      const k = smoother((cu - 0.25) / 0.47);
      return dir * (-0.06 + k * 0.84);
    }
    const k = smoother((cu - 0.72) / 0.36);
    return dir * (0.78 + k * 0.66);
  };

  ctx.save();
  if (elapsed < tReadyEnd) {
    // Beat 1: Standing avatar in bathing suit makes a crisp energized ready-up motion!
    const u = clamp(elapsed / tReadyEnd, 0, 1);
    const hop = Math.sin(u * Math.PI) * scale * 0.06;
    const sway = Math.sin(u * Math.PI * 2) * scale * 0.03 * dir;
    ctx.save();
    ctx.translate(standX + sway, deckY - hop);
    drawTopsidePerson(ctx, 0, 0, scale * 0.98, 0.25 + u * 0.95, {
      ...avSpec,
      role: 'party-dance',
      danceMove: 'kpop-point',
      view: 'front',
      facing: dir,
    });
    ctx.restore();
    drawAvatarYouBadge(ctx, standX + sway, deckY - hop - scale * 1.96, scale, badgePrefix || 'READY!');
  } else if (elapsed < tGearEnd) {
    // Beat 2: Scuba gear pops on in a crisp cyan/gold flash + elastic equip bounce!
    const u = clamp((elapsed - tReadyEnd) / (tGearEnd - tReadyEnd), 0, 1);
    const popScale = u < 0.36
      ? 1 + Math.sin((u / 0.36) * Math.PI) * 0.14
      : 1 + Math.sin(((u - 0.36) / 0.64) * Math.PI) * 0.035;
    const gearX = standX + smoother(Math.max(0, (u - 0.35) / 0.65)) * dir * scale * 0.10;
    const centerY = deckY - scale * 0.92;

    // Back radial equip aura & expanding tech-lock ring
    if (u < 0.85) {
      const burstAlpha = (1 - u / 0.85) * 0.82;
      const ringR = scale * (0.28 + smoother(Math.min(1, u * 1.25)) * 1.18);
      if (typeof ctx.createRadialGradient === 'function') {
        const g = ctx.createRadialGradient(gearX, centerY, scale * 0.08, gearX, centerY, ringR * 1.15);
        g.addColorStop(0, `rgba(125, 211, 252, ${(burstAlpha * 0.68).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(250, 204, 21, ${(burstAlpha * 0.36).toFixed(3)})`);
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gearX, centerY, ringR * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(186, 230, 253, ${burstAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.4, scale * 0.065 * (1 - u * 0.65));
      ctx.beginPath();
      ctx.arc(gearX, centerY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fully geared avatar pops in with elastic squash/stretch!
    ctx.save();
    ctx.translate(gearX, deckY);
    ctx.scale(popScale, 1 / Math.sqrt(Math.max(0.85, popScale)) * (1 + (popScale - 1) * 0.85));
    drawTopsidePerson(ctx, 0, 0, scale * 0.98, 0.3 + u * 0.55, {
      ...avSpec,
      role: 'gear-ready',
      customWet,
      view: u < 0.48 ? 'front' : 'side',
      facing: dir,
    });
    ctx.restore();

    // 8 crisp cyan/gold snap-on gear sparkles orbiting outward
    if (u < 0.78) {
      const spT = u / 0.78;
      const spAlpha = (1 - spT) * 0.95;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + spT * 0.55;
        const dist = scale * (0.26 + smoother(spT) * (0.95 + (i % 2) * 0.25));
        const sx = gearX + Math.cos(ang) * dist;
        const sy = centerY + Math.sin(ang) * dist * 1.15;
        const sr = Math.max(1.5, scale * (0.085 - spT * 0.045));
        ctx.fillStyle = i % 2 === 0
          ? `rgba(254, 240, 138, ${spAlpha.toFixed(3)})`
          : `rgba(103, 232, 249, ${spAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawAvatarYouBadge(ctx, gearX, deckY - scale * 1.98, scale, badgePrefix || 'GEAR ON!');
  } else if (elapsed < tCoilEnd) {
    // Beat 3a: Coiled springboard anticipation dip right at the dock/boat edge in scuba gear!
    const u = clamp((elapsed - tGearEnd) / (tCoilEnd - tGearEnd), 0, 1);
    const coil = Math.sin(u * Math.PI);
    const launchLift = u > 0.62 ? smoother((u - 0.62) / 0.38) * scale * 0.20 : 0;
    const px = standX + (edgeX - standX) * smoother(u);
    const py = deckY - launchLift;
    const squashY = 1 - coil * 0.13 + (u > 0.62 ? (u - 0.62) * 0.20 : 0);
    const stretchX = 1 / Math.sqrt(Math.max(0.75, squashY));
    const tilt = dir * (0.14 * coil - 0.24 * smoother(Math.max(0, (u - 0.55) / 0.45)));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(tilt);
    ctx.scale(stretchX, squashY);
    drawTopsidePerson(ctx, 0, 0, scale * 0.98, 0.4 + u * 0.35, {
      ...avSpec,
      role: 'gear-ready',
      customWet,
      view: 'side',
      facing: dir,
      noShadow: launchLift > 2,
    });
    ctx.restore();
    drawAvatarYouBadge(ctx, px, py - scale * 1.94, scale, badgePrefix || 'DIVE IN!');
  } else if (elapsed < tSubmergeEnd) {
    // Beat 3b & 4a: Smooth ballistic scuba dive arc + waterline-clipped submersion!
    const airDur = tAirEnd - tCoilEnd;
    const u = (elapsed - tCoilEnd) / airDur;
    const pos = evalArcPos(u);
    const pitch = evalArcPitch(u);

    // Gliding shimmering reflection shadow directly on the water surface below
    if (u <= 1.04) {
      const hFrac = clamp((surfY - pos.y) / Math.max(1, peakLift + Math.abs(surfY - deckY)), 0, 1);
      ctx.fillStyle = `rgba(6, 42, 68, ${(0.34 * (1 - hFrac * 0.65)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(pos.x, surfY + scale * 0.04, scale * (0.48 - hFrac * 0.16), scale * 0.085, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Silky glowing flight-arc motion ribbon + trailing droplets
    if (scale >= 12 && u > 0.05 && u < 1.12) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.46)';
      ctx.lineWidth = Math.max(1.4, scale * 0.058);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const tu = Math.max(0, u - 0.30 + (i / 8) * 0.28);
        const tp = evalArcPos(tu);
        if (i === 0) ctx.moveTo(tp.x, tp.y - scale * 0.62);
        else ctx.lineTo(tp.x, tp.y - scale * 0.62);
      }
      ctx.stroke();

      for (let d = 1; d <= 5; d++) {
        const tu = Math.max(0, u - d * 0.065);
        const tp = evalArcPos(tu);
        const alpha = Math.max(0, (1 - d * 0.17) * (u > 1 ? Math.max(0, 1 - (u - 1) * 4) : 0.8));
        ctx.fillStyle = `rgba(240, 249, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y - scale * 0.62 + Math.sin(d * 2.1) * scale * 0.06, Math.max(1.3, scale * (0.075 - d * 0.01)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Clip cleanly above waterline during entry so avatar slices straight into the underwater diver!
    ctx.save();
    if (u > 0.88) {
      ctx.beginPath();
      ctx.rect(pos.x - scale * 4, surfY - scale * 6, scale * 8, scale * 6 + scale * 0.06);
      ctx.clip?.();
    }
    ctx.translate(pos.x, pos.y - scale * 0.64);
    ctx.rotate(pitch);
    const aeroStretch = 1 + Math.sin(Math.min(1, u) * Math.PI) * 0.06;
    ctx.scale(1 / aeroStretch, aeroStretch);
    drawTopsidePerson(ctx, 0, scale * 0.78, scale * 0.94, 0.35 + u * 0.55, {
      ...avSpec,
      role: 'gear-ready',
      customWet,
      view: 'side',
      facing: dir,
      noShadow: true,
    });
    ctx.restore();

    if (u < 0.95) {
      drawAvatarYouBadge(ctx, pos.x, pos.y - scale * 1.80, scale, 'DIVE IN!');
    }
  }

  // Beat 4b: Splashdown surge crown + ballistic water droplets + expanding foam rings!
  if (elapsed >= tAirEnd && elapsed <= totalDur) {
    const spDur = Math.max(0.25, totalDur - tAirEnd);
    const t = clamp((elapsed - tAirEnd) / spDur, 0, 1);
    const mainFade = clamp(1 - Math.max(0, t - 0.12) / 0.88, 0, 1);

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rt = clamp((t - rIdx * 0.14) / 0.88, 0, 1);
      if (rt <= 0 || rt >= 1) continue;
      const rEase = 1 - Math.pow(1 - rt, 2.2);
      const rAlpha = (1 - rt) * (rIdx === 0 ? 0.92 : 0.68);
      ctx.strokeStyle = rIdx === 1
        ? `rgba(103, 232, 249, ${rAlpha.toFixed(3)})`
        : `rgba(240, 249, 255, ${rAlpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, scale * (0.085 - rIdx * 0.018) * (1 - rt * 0.5));
      ctx.beginPath();
      ctx.ellipse(splashX, surfY + scale * 0.05, scale * (0.34 + rEase * (1.72 - rIdx * 0.22)), scale * (0.10 + rEase * 0.12), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (t < 0.95) {
      const surgeH = Math.sin(clamp(t / 0.92, 0, 1) * Math.PI) * scale * 1.48;
      const surgeW = scale * (0.36 + smoother(Math.min(1, t)) * 0.92);
      ctx.fillStyle = `rgba(186, 230, 253, ${(mainFade * 0.58).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(splashX - surgeW, surfY + scale * 0.04);
      ctx.quadraticCurveTo(splashX - surgeW * 0.55, surfY - surgeH * 1.05, splashX - surgeW * 0.18, surfY - surgeH * 0.42);
      ctx.quadraticCurveTo(splashX, surfY - surgeH * 1.18, splashX + surgeW * 0.18, surfY - surgeH * 0.42);
      ctx.quadraticCurveTo(splashX + surgeW * 0.55, surfY - surgeH * 1.05, splashX + surgeW, surfY + scale * 0.04);
      ctx.closePath();
      ctx.fill();
    }

    const dtSec = elapsed - tAirEnd;
    const grav = scale * 7.8;
    for (let i = 0; i < 12; i++) {
      const frac = (i / 11) * 2 - 1;
      const vx = frac * scale * (1.85 + (i % 3) * 0.40);
      const vy0 = -scale * (3.05 + (1 - Math.abs(frac)) * 1.55 + (i % 2) * 0.42);
      const dx = splashX + vx * dtSec;
      const dy = surfY + vy0 * dtSec + 0.5 * grav * dtSec * dtSec;
      if (dy > surfY + scale * 0.12) continue;
      const dr = Math.max(1.5, scale * (0.12 - Math.abs(frac) * 0.038) * Math.max(0.2, mainFade));
      ctx.fillStyle = i % 2 === 0
        ? `rgba(240, 249, 255, ${(mainFade * 0.92).toFixed(3)})`
        : `rgba(125, 211, 252, ${(mainFade * 0.82).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Synchronized staggered squad dive-in (v308): AI & Co-op buddies gear up & leap right behind you!
  if (!opts.isSquadMember) {
    const squadList = Array.isArray(opts.squad) && opts.squad.length > 0
      ? opts.squad
      : (Array.isArray(state.squad) ? state.squad : []);
    for (let i = 0; i < Math.min(3, squadList.length); i++) {
      const b = squadList[i];
      if (!b) continue;
      const stagger = (i + 1) * 0.22;
      const bElapsed = elapsed - stagger;
      if (bElapsed < 0 || bElapsed >= 2.65) continue;
      const shiftX = -dir * scale * (0.58 * (i + 1));
      drawPlayerAvatarDiveLaunch(
        ctx,
        startX + shiftX,
        edgeX + shiftX * 0.65,
        deckY,
        surfY,
        dir,
        scale * 0.94,
        timeSec,
        {
          forcedElapsed: bElapsed,
          isSquadMember: true,
          avatar: buildSquadMemberAvatar(b, i),
          livery: b.livery || state.livery || null,
          badgeName: b.name || `Buddy ${i + 1}`,
          actorId: 777020 + i,
          actorSeed: 14 + i * 3,
          targetSplashX: splashX - dir * scale * (0.55 * (i + 1)),
        }
      );
    }
  }
  return true;
}

/**
 * Synchronized Squad Cannonball Flip off the dock/boat stern with towering splash plumes,
 * authentic tucked knees-to-chest somersaults, smooth water plunge & cheering bob-up (v316/v321)!
 */
export function drawSquadCannonballEvent(ctx, startX, edgeX, deckY, surfY, dir, scale, timeSec, opts = {}) {
  const state = getSquadCannonballState();
  const elapsed = Number.isFinite(opts.forcedElapsed) ? opts.forcedElapsed : state.elapsed;
  const active = Number.isFinite(opts.forcedElapsed) ? (elapsed >= 0 && elapsed < 4.2) : state.active;
  if (!active || elapsed < 0) return false;

  const roster = [
    { name: 'YOU', avatar: opts.avatar || null, id: 778001, seed: 11, stagger: 0 },
    ...(Array.isArray(opts.squad) && opts.squad.length > 0 ? opts.squad : (state.squad || [])).slice(0, 2).map((m, idx) => ({
      name: m?.name ? String(m.name).slice(0, 10) : `Buddy ${idx + 1}`,
      avatar: buildSquadMemberAvatar(m, idx),
      id: 778010 + idx,
      seed: 14 + idx * 3,
      stagger: (idx + 1) * 0.34,
    })),
  ];

  const smoother = (u) => {
    const c = clamp(u, 0, 1);
    return c * c * c * (c * (c * 6 - 15) + 10);
  };
  const canvasW = ctx.canvas?.width || 0;

  // Draw waiting buddies FIRST (back-to-front) so the whole crew is visibly lined up on the dock from t=0!
  ctx.save();
  let bannerX = edgeX + dir * scale * 1.65;
  let bannerY = deckY - scale * 2.15;
  let showBanner = false;
  let bannerText = 'CANNONBALL!';

  for (let r = roster.length - 1; r >= 0; r--) {
    const mem = roster[r];
    const tMem = elapsed - mem.stagger;

    // Queue positions stay cleanly ON the wooden dock (clamped between startX and edgeX)
    const runSpan = Math.abs(edgeX - startX);
    const queueFrac = roster.length > 1 ? (r / Math.max(2, roster.length)) * 0.42 : 0;
    const sx0 = startX + dir * Math.min(runSpan * 0.45, scale * (0.48 * (roster.length - 1 - r))) - dir * runSpan * queueFrac * 0.15;
    // Everyone sprints ALL THE WAY to the actual dock launch edge `edgeX` before jumping!
    const launchX = edgeX;
    // Distinct non-overlapping water landing targets safely inside the visible open water!
    const rawSplashX = launchX + dir * scale * (2.15 + r * 0.62);
    const splashX = canvasW > 120
      ? (dir > 0 ? Math.min(canvasW - scale * 0.55, rawSplashX) : Math.max(scale * 0.55, rawSplashX))
      : rawSplashX;

    const tRunEnd = 0.54;
    const tAirEnd = 1.56;
    const tSubmergeEnd = 1.72;
    const tEnd = 3.45;

    if (tMem < 0) {
      // Waiting crewmate hyping & bouncing excitedly on the dock (zero teleport pop-in!)
      const hypeBounce = Math.abs(Math.sin(timeSec * 9.5 + r * 1.4)) * scale * 0.08;
      const avSpec = buildTopsideSpecFromAvatar(mem.avatar, {
        id: mem.id,
        role: 'idle',
        view: 'side',
        seed: mem.seed,
        facing: dir,
        expression: 'hyped',
        beachProp: 'none',
        noMusicNote: true,
        hypeEnergy: 0.9,
      });
      drawTopsidePerson(ctx, sx0, deckY - hypeBounce, scale * 0.92, timeSec, avSpec);
      continue;
    }

    if (tMem > tEnd) continue;

    if (tMem < tRunEnd) {
      // Phase 1: Sprint smoothly across the dock to the launch edge!
      const u = smoother(tMem / tRunEnd);
      const px = sx0 + (launchX - sx0) * u;
      const bounce = Math.abs(Math.sin(tMem * 15.5)) * scale * 0.11;
      const avSpec = buildTopsideSpecFromAvatar(mem.avatar, {
        id: mem.id,
        role: 'party-dance',
        danceMove: 'running-man',
        view: 'side',
        seed: mem.seed,
        facing: dir,
        expression: 'hyped',
        beachProp: 'none',
        noMusicNote: true,
        hypeEnergy: 0.9,
      });
      drawTopsidePerson(ctx, px, deckY - bounce, scale * 0.92, timeSec * 1.5, avSpec);
      if (r === 0) {
        bannerX = px;
        bannerY = deckY - scale * 2.05;
        bannerText = 'CANNONBALL!';
        showBanner = true;
      }
    } else if (tMem < tSubmergeEnd) {
      // Phase 2: Authentic tucked knees-to-chest cannonball flip -> smooth plunge clipped at water surface!
      const uRaw = (tMem - tRunEnd) / (tAirEnd - tRunEnd);
      const u = clamp(uRaw, 0, 1.15);
      const px = launchX + (splashX - launchX) * Math.min(1.06, u);
      const baseArc = Math.max(scale * 1.85, (surfY - deckY) * 0.72 + scale * 1.55);
      const arcH = baseArc * (1.04 - r * 0.08);
      const py = u <= 1
        ? (deckY + (surfY - deckY) * (u * u) - Math.sin(u * Math.PI) * arcH)
        : (surfY + (u - 1) * scale * 3.6);
      // Smooth 1.25 forward cannonball somersault around center-of-mass (hips/chest tuck!)
      const spinRot = dir * Math.min(1.05, u) * Math.PI * 2.5;
      ctx.save();
      // Clip cleanly at the water surface once entering the water so diver plunges IN instead of popping out!
      if (u > 0.84) {
        ctx.beginPath();
        ctx.rect(0, 0, canvasW || 4000, surfY + scale * 0.06);
        ctx.clip?.();
      }
      ctx.translate(px, py - scale * 0.72);
      ctx.rotate(spinRot);
      const avSpec = buildTopsideSpecFromAvatar(mem.avatar, {
        id: mem.id,
        role: 'cannonball-tuck',
        view: 'side',
        seed: mem.seed,
        facing: dir,
        expression: 'hyped',
        beachProp: 'none',
        noMusicNote: true,
        noShadow: true,
      });
      drawTopsidePerson(ctx, 0, scale * 0.92, scale * 0.90, timeSec, avSpec);
      ctx.restore();
      if (r === 0 && u < 0.92) {
        bannerX = px;
        bannerY = Math.min(bannerY, py - scale * 1.55);
        bannerText = '💦 CANNONBALL!';
        showBanner = true;
      }
    }

    if (tMem >= tAirEnd && tMem <= tEnd) {
      // Phase 3: Giant multi-ring shockwaves, towering whitewater geyser & happy bobbing head resurfacing!
      const spT = clamp((tMem - tAirEnd) / (tEnd - tAirEnd), 0, 1);
      const fade = clamp(1 - Math.max(0, spT - 0.18) / 0.82, 0, 1);

      // Resurfacing smiling head bobbing playfully in the water after splash peaks!
      if (spT > 0.30 && spT < 0.96) {
        const bobU = clamp((spT - 0.30) / 0.25, 0, 1);
        const exitU = clamp((spT - 0.78) / 0.18, 0, 1);
        const rise = smoother(bobU) * (1 - smoother(exitU));
        const bobWave = Math.sin(timeSec * 6.5 + r * 2.1) * scale * 0.05;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, canvasW || 4000, surfY + scale * 0.04);
        ctx.clip?.();
        const bobSpec = buildTopsideSpecFromAvatar(mem.avatar, {
          id: mem.id,
          role: 'portrait',
          view: 'front',
          seed: mem.seed,
          facing: dir,
          expression: r === 0 ? 'hyped' : 'bliss',
          beachProp: 'none',
          noMusicNote: true,
          noShadow: true,
        });
        drawTopsidePerson(ctx, splashX, surfY + scale * (1.76 - rise * 0.42) + bobWave, scale * 0.90, timeSec, bobSpec);
        ctx.restore();
      }

      // Giant multi-ring cannonball shockwaves
      for (let k = 0; k < 3; k++) {
        const rt = clamp((spT - k * 0.10) / 0.82, 0, 1);
        if (rt <= 0 || rt >= 1) continue;
        const ease = 1 - Math.pow(1 - rt, 2.2);
        ctx.strokeStyle = k === 1
          ? `rgba(103, 232, 249, ${((1 - rt) * 0.85).toFixed(3)})`
          : `rgba(240, 249, 255, ${((1 - rt) * 0.95).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, scale * (0.10 - k * 0.02) * (1 - rt * 0.45));
        ctx.beginPath();
        ctx.ellipse(splashX, surfY + scale * 0.05, scale * (0.42 + ease * (2.05 - k * 0.24)), scale * (0.11 + ease * 0.14), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Towering whitewater geyser plume!
      const surgeH = Math.sin(clamp(spT / 0.65, 0, 1) * Math.PI) * scale * 2.35;
      const surgeW = scale * (0.48 + smoother(Math.min(1, spT * 1.25)) * 1.02);
      if (surgeH > 2) {
        ctx.fillStyle = `rgba(224, 242, 254, ${(fade * 0.78).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(splashX - surgeW, surfY + scale * 0.05);
        ctx.quadraticCurveTo(splashX - surgeW * 0.52, surfY - surgeH * 1.05, splashX - surgeW * 0.16, surfY - surgeH * 0.46);
        ctx.quadraticCurveTo(splashX, surfY - surgeH * 1.24, splashX + surgeW * 0.16, surfY - surgeH * 0.46);
        ctx.quadraticCurveTo(splashX + surgeW * 0.52, surfY - surgeH * 1.05, splashX + surgeW, surfY + scale * 0.05);
        ctx.closePath();
        ctx.fill();
      }
      // Ballistic spray droplets
      const dtSec = tMem - tAirEnd;
      const grav = scale * 8.4;
      for (let d = 0; d < 12; d++) {
        const frac = (d / 11) * 2 - 1;
        const vx = frac * scale * (2.15 + (d % 3) * 0.44);
        const vy0 = -scale * (3.85 + (1 - Math.abs(frac)) * 1.65 + (d % 2) * 0.42);
        const dx = splashX + vx * dtSec;
        const dy = surfY + vy0 * dtSec + 0.5 * grav * dtSec * dtSec;
        if (dy > surfY + scale * 0.10) continue;
        ctx.fillStyle = d % 2 === 0
          ? `rgba(255, 255, 255, ${(fade * 0.94).toFixed(3)})`
          : `rgba(125, 211, 252, ${(fade * 0.86).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(1.8, scale * 0.12 * Math.max(0.25, fade)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Draw CANNONBALL! badge LAST (on top of all divers!) and clamped cleanly inside canvas!
  if (showBanner) {
    const safeX = canvasW > 140 ? clamp(bannerX, 74, canvasW - 74) : bannerX;
    const safeY = Math.max(26, bannerY);
    drawAvatarYouBadge(ctx, safeX, safeY, scale, bannerText);
  }
  ctx.restore();
  return true;
}

/**
 * Draw lively co-ed crew & popular-dance partygoers directly on the Shipwreck dive charter
 * boat deck (synchronized with swell bob & pitch!), plus flanking party RIB rafts & floaters!
 */
export function drawShipwreckTopsideCrowd(ctx, boatX, visX0, visX1, toScreenX, toScreenY, scale, timeSec, boatGeom = null, renderer = null) {
  const surfY = toScreenY(0);
  if (surfY < -140 || surfY > ctx.canvas.height + 160) return;

  const hypeEnergy = renderer ? getTopsideHypeEnergy(renderer, timeSec) : 0;

  if (boatX + 12 >= visX0 && boatX - 12 <= visX1) {
    const bobY = Math.sin(timeSec * 1.7) * 0.14;
    const pitch = Math.sin(timeSec * 1.35 + 0.6) * 0.022;
    const bx = toScreenX(boatX);
    const by = toScreenY(bobY);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(pitch);

    const bw = boatGeom?.bw || 12.2 * scale;
    const bh = boatGeom?.bh || 5.4 * scale;
    // Pixel-locked deck anchors for surf-dive-boat.webp (560x261, hullDraftY = 0.23 * bh)
    const aftDeckY = boatGeom ? -bh * 0.175 : -0.82 * scale;
    const roofY = boatGeom ? -bh * 0.47 : -2.36 * scale;
    const bowInnerY = boatGeom ? -bh * 0.275 : -0.92 * scale;
    const bowOuterY = boatGeom ? -bh * 0.245 : -0.88 * scale;
    const sternPlatY = boatGeom ? -bh * 0.025 : -0.12 * scale;

    drawPartyDiveBoatEnhancements(ctx, 0, 0, bw, bh, scale, timeSec, hypeEnergy, { isPhotoBoat: Boolean(boatGeom) });

    // Stern swim platform: Diver seated squarely on transom pulling on fins
    drawTopsidePerson(ctx, -bw * 0.455, sternPlatY, scale * 0.88, timeSec, {
      role: 'gear-fins',
      gender: 'female',
      seed: 1,
      facing: -1,
      hypeEnergy,
    });

    // Aft dive deck (feet planted right on white gunwale deck beside the silver tanks!)
    drawTopsidePerson(ctx, -bw * 0.36, aftDeckY, scale * 0.9, timeSec, {
      role: 'gear-zip',
      gender: 'female',
      view: 'back',
      seed: 2,
      facing: 1,
      hypeEnergy,
    });
    drawTopsidePerson(ctx, -bw * 0.25, aftDeckY, scale * 0.88, timeSec, {
      role: 'party-dance',
      danceMove: 'hula',
      gender: 'female',
      view: 'front',
      seed: 6,
      facing: 1,
      hypeEnergy,
    });
    drawTopsidePerson(ctx, -bw * 0.14, aftDeckY, scale * 0.9, timeSec, {
      role: 'gear-tank',
      gender: 'male',
      bodyType: 'dad-bod',
      view: 'side',
      seed: 4,
      facing: -1,
      hypeEnergy,
    });

    // Upper cabin sun-deck roof (feet planted strictly within flat roof span [-0.03*bw .. +0.15*bw]!)
    drawPartyGearProps(ctx, bw * 0.05, roofY, scale * 0.72, timeSec, 'party');
    drawTopsidePerson(ctx, -bw * 0.025, roofY, scale * 0.84, timeSec, {
      role: 'party-dance',
      danceMove: 'shuffle',
      gender: 'male',
      bodyType: 'athletic-m',
      view: 'front',
      seed: 0,
      facing: 1,
      hypeEnergy,
    });
    drawTopsidePerson(ctx, bw * 0.055, roofY, scale * 0.84, timeSec, {
      role: 'party-dance',
      danceMove: 'twerk',
      gender: 'female',
      bodyType: 'voluptuous',
      view: 'back',
      seed: 1,
      facing: 1,
      hypeEnergy,
    });
    drawTopsidePerson(ctx, bw * 0.125, roofY, scale * 0.84, timeSec, {
      role: 'party-dance',
      danceMove: 'disco',
      gender: 'female',
      bodyType: 'hourglass',
      view: 'side',
      seed: 3,
      facing: -1,
      hypeEnergy,
    });

    // Foredeck / Bow: Air-Guitar & Macarena dancers planted solidly on forward bow deck!
    drawTopsidePerson(ctx, bw * 0.285, bowInnerY, scale * 0.84, timeSec, {
      role: 'party-dance',
      danceMove: 'air-guitar',
      gender: 'male',
      bodyType: 'muscular',
      view: 'front',
      seed: 5,
      facing: 1,
      hypeEnergy,
    });
    drawTopsidePerson(ctx, bw * 0.37, bowOuterY, scale * 0.84, timeSec, {
      role: 'party-dance',
      danceMove: 'moonwalk',
      gender: 'female',
      bodyType: 'petite',
      view: 'side',
      seed: 2,
      facing: -1,
      hypeEnergy,
    });

    ctx.restore();

    // Level-start dive launch (v300/v308: player + squad ready motion -> gear pop-on -> dive into water!)
    const boatSquad = Array.isArray(renderer?._activeSquadPeers) ? renderer._activeSquadPeers : [];
    const boatDiveLaunch = drawPlayerAvatarDiveLaunch(
      ctx,
      bx - bw * 0.16,
      bx - bw * 0.44,
      by + sternPlatY - scale * 0.04,
      surfY,
      -1,
      scale,
      timeSec,
      { targetSplashX: renderer?._activeDiverScreenX, squad: boatSquad }
    );
    // Player custom avatar runs off the boat stern & leaps into the ocean when a wreck site is picked (v296)!
    const boatCannonball = drawSquadCannonballEvent(
      ctx,
      bx - bw * 0.16,
      bx - bw * 0.44,
      by + sternPlatY - scale * 0.04,
      surfY,
      -1,
      scale,
      timeSec,
      { squad: boatSquad }
    );
    const boatJumpPlayed = boatDiveLaunch || boatCannonball || drawPlayerAvatarSiteJump(
      ctx,
      bx - bw * 0.16,
      bx - bw * 0.44,
      by + sternPlatY - scale * 0.04,
      surfY,
      -1,
      scale,
      timeSec
    );
    if (!boatJumpPlayed) {
      // Otherwise show your custom avatar + active squad buddies hanging out at the stern swim platform!
      if (!renderer?._isInWaterDive) {
        const playerBoatX = bx - bw * 0.34;
        const playerBoatY = by + sternPlatY - scale * 0.04;
        const dockMove = getHomeDockAvatarDance();
        drawTopsidePerson(ctx, playerBoatX, playerBoatY, scale * 0.94, timeSec, buildTopsideSpecFromAvatar(null, {
          id: 777002,
          role: 'party-dance',
          danceMove: dockMove,
          view: 'front',
          seed: 11,
          facing: 1,
          hypeEnergy,
        }));
        drawAvatarYouBadge(ctx, playerBoatX, playerBoatY - scale * 1.92, scale, 'YOU');
        for (let si = 0; si < Math.min(2, boatSquad.length); si++) {
          const buddy = boatSquad[si];
          const bpx = playerBoatX + scale * (0.72 * (si + 1));
          const buddyMove = (typeof buddy?.dockDance === 'string' && POPULAR_DANCE_MOVES.includes(buddy.dockDance)) ? buddy.dockDance : dockMove;
          drawTopsidePerson(ctx, bpx, playerBoatY, scale * 0.90, timeSec, buildTopsideSpecFromAvatar(buildSquadMemberAvatar(buddy, si), {
            id: 777040 + si,
            role: 'party-dance',
            danceMove: buddyMove,
            view: 'front',
            seed: 14 + si * 3,
            facing: -1,
            hypeEnergy,
          }));
          if (buddy?.name) drawAvatarYouBadge(ctx, bpx, playerBoatY - scale * 1.84, scale * 0.92, String(buddy.name).slice(0, 10));
        }
      }
      drawTopsideCannonballer(ctx, bx - bw * 0.46, by + sternPlatY - scale * 0.12, surfY, -1, scale, timeSec, 7, hypeEnergy);
    }
  }

  const leftRaftX = boatX - 11.4;
  if (leftRaftX + 4 >= visX0 && leftRaftX - 4 <= visX1) {
    drawCompanionPartyRaft(ctx, leftRaftX, toScreenX, toScreenY, scale, timeSec, 0);
  }
  const rightRaftX = boatX + 11.8;
  if (rightRaftX + 4 >= visX0 && rightRaftX - 4 <= visX1) {
    drawCompanionPartyRaft(ctx, rightRaftX, toScreenX, toScreenY, scale, timeSec, 3);
  }

  const floaters = [
    { wx: boatX - 7.3, seed: 2, gender: 'male', facing: 1 },
    { wx: boatX + 7.6, seed: 5, gender: 'female', facing: -1 },
  ];
  for (let i = 0; i < floaters.length; i++) {
    const fl = floaters[i];
    if (fl.wx + 2 < visX0 || fl.wx - 2 > visX1) continue;
    drawTopsidePerson(ctx, toScreenX(fl.wx), surfY, scale * 0.92, timeSec, {
      role: 'party-float',
      gender: fl.gender,
      seed: fl.seed,
      facing: fl.facing,
      hypeEnergy,
    });
  }
  if (renderer) {
    drawTopsideHypeOverlay(renderer, ctx, toScreenX, toScreenY, scale, timeSec);
  }
}

/**
 * Draw lively co-ed partygoers dancing 14 popular moves & divers suiting up across ALL non-wreck
 * site topsides (Cenotes, Florida Springs, Caves, Polar Sites, Proving Grounds, etc.)!
 */
export function drawAllSiteTopsidePeople(renderer, ctx, visX0, visX1, toScreenX, toScreenY, scale, timeSec) {
  const level = renderer.level;
  if (!level) return;
  const surfY = toScreenY(0);
  if (surfY < -40 || surfY > ctx.canvas.height + 160) return;

  const style = level.theme?.surfaceStyle || '';
  if (level.isWreck || style === 'open-ocean-wreck') {
    return;
  }

  const dpr = renderer._cachedDpr || 1;
  const isCompactPerf = Boolean(renderer.isMobilePerf || (ctx.canvas.width / dpr) <= 540);
  const hypeEnergy = getTopsideHypeEnergy(renderer, timeSec);
  const inVis = (wx) => wx + 1.6 >= visX0 && wx - 1.6 <= visX1;
  const getGroundY = (wx) =>
    typeof renderer._getHorizonGroundY === 'function' ? renderer._getHorizonGroundY(level, wx) : -3.4;

  ctx.save();
  const basins = level.openBasins || [];
  for (let bIdx = 0; bIdx < basins.length; bIdx++) {
    const basin = basins[bIdx];
    if (basin.xMax + 18 < visX0 || basin.xMin - 18 > visX1) continue;

    const isEntry = basin.kind === 'entry';
    const hasEdgeCache = Boolean(renderer._basinEdgeCache && typeof renderer._findBasinCliffEdgeX === 'function');
    const waterLeft = hasEdgeCache
      ? renderer._findBasinCliffEdgeX(basin, -0.35, -1)
      : basin.xMin + 0.5;
    const waterRight = hasEdgeCache
      ? renderer._findBasinCliffEdgeX(basin, -0.35, 1)
      : basin.xMax - 0.5;
    const leftRimY = getGroundY(waterLeft - 2.6);
    const rightRimY = getGroundY(waterRight + 2.6);
    const topLeftX =
      (hasEdgeCache
        ? renderer._findBasinCliffEdgeX(basin, leftRimY, -1)
        : waterLeft - 1.0) - 1.2;
    const topRightX =
      (hasEdgeCache
        ? renderer._findBasinCliffEdgeX(basin, rightRimY, 1)
        : waterRight + 1.0) + 1.2;

    const baseSeed = bIdx * 11 + (level.id ? level.id.length : 3);

    // 1. WATERLINE STAGING DOCK: Player's custom avatar + active squad buddies (level-start gear-up launch OR site-pick jump-in!)
    const dockEdgeY = toScreenY(-0.52);
    if (isEntry) {
      const dockSquad = Array.isArray(renderer?._activeSquadPeers) ? renderer._activeSquadPeers : [];
      const dockDiveLaunch = drawPlayerAvatarDiveLaunch(
        ctx,
        toScreenX(waterLeft - 0.15),
        toScreenX(waterLeft + 1.82),
        dockEdgeY,
        surfY,
        1,
        scale,
        timeSec,
        { targetSplashX: renderer?._activeDiverScreenX, squad: dockSquad }
      );
      const dockCannonball = drawSquadCannonballEvent(
        ctx,
        toScreenX(waterLeft - 0.15),
        toScreenX(waterLeft + 1.82),
        dockEdgeY,
        surfY,
        1,
        scale,
        timeSec,
        { squad: dockSquad }
      );
      const dockJumpPlayed = dockDiveLaunch || dockCannonball || drawPlayerAvatarSiteJump(
        ctx,
        toScreenX(waterLeft - 0.15),
        toScreenX(waterLeft + 1.82),
        dockEdgeY,
        surfY,
        1,
        scale,
        timeSec
      );
      if (!dockJumpPlayed && !renderer?._isInWaterDive && inVis(waterLeft + 1.65)) {
        const px = toScreenX(waterLeft + 1.65);
        const dockMove = getHomeDockAvatarDance();
        const hfActive = getSquadHighFiveState(timeSec).active;
        drawTopsidePerson(ctx, px, dockEdgeY, scale * 0.96, timeSec, buildTopsideSpecFromAvatar(null, {
          id: 777003,
          role: 'party-dance',
          danceMove: dockMove,
          view: 'front',
          seed: 11,
          facing: 1,
          hypeEnergy: hfActive ? Math.max(0.85, hypeEnergy) : hypeEnergy,
          ...(hfActive ? { expression: 'hyped' } : null),
        }));
        drawAvatarYouBadge(ctx, px, dockEdgeY - scale * 1.92, scale, 'YOU');
        for (let si = 0; si < Math.min(2, dockSquad.length); si++) {
          const buddy = dockSquad[si];
          const bpx = px - scale * (0.68 * (si + 1));
          const buddyMove = (typeof buddy?.dockDance === 'string' && POPULAR_DANCE_MOVES.includes(buddy.dockDance)) ? buddy.dockDance : dockMove;
          drawTopsidePerson(ctx, bpx, dockEdgeY, scale * 0.92, timeSec, buildTopsideSpecFromAvatar(buildSquadMemberAvatar(buddy, si), {
            id: 777060 + si,
            role: 'party-dance',
            danceMove: buddyMove,
            view: 'front',
            seed: 14 + si * 3,
            facing: 1,
            hypeEnergy: hfActive ? Math.max(0.85, hypeEnergy) : hypeEnergy,
            ...(hfActive ? { expression: 'bliss' } : null),
          }));
          if (buddy?.name) drawAvatarYouBadge(ctx, bpx, dockEdgeY - scale * 1.86, scale * 0.92, String(buddy.name).slice(0, 10));
        }
        drawDockBeachBallVolley(ctx, px - scale * 0.45, dockEdgeY, scale * 1.9, scale, timeSec);
        if (hfActive) drawSquadHighFiveFx(ctx, px - scale * 0.30, dockEdgeY, scale, timeSec);
      }
      if (!isCompactPerf && dockSquad.length === 0 && inVis(waterLeft + 0.45)) {
        drawTopsidePerson(ctx, toScreenX(waterLeft + 0.45), dockEdgeY, scale * 0.96, timeSec, {
          role: 'gear-ready',
          gender: 'male',
          seed: baseSeed + 2,
          facing: 1,
        });
      }
    } else {
      if (inVis(waterRight - 1.75)) {
        drawTopsidePerson(ctx, toScreenX(waterRight - 1.75), dockEdgeY, scale * 0.94, timeSec, {
          role: 'gear-fins',
          gender: 'male',
          seed: baseSeed + 3,
          facing: -1,
        });
      }
      if (!isCompactPerf && inVis(waterRight - 0.72)) {
        drawTopsidePerson(ctx, toScreenX(waterRight - 0.72), dockEdgeY, scale * 0.96, timeSec, {
          role: 'party-dance',
          danceMove: 'hula',
          seed: baseSeed + 4,
          facing: -1,
        });
      }
    }

    // 2. LEFT CLIFF-TOP RIM: Biome-Specific Surface Hangout + Co-Ed Dance Floor + Dive Prep Hub!
    const l0 = topLeftX - 6.8;
    const l1 = topLeftX - 0.4;
    if (l1 + 2 >= visX0 && l0 - 2 <= visX1) {
      const hangoutX = topLeftX - 5.4;
      if (inVis(hangoutX)) {
        drawBiomeSurfaceHangout(ctx, level, toScreenX(hangoutX), toScreenY(getGroundY(hangoutX)), scale, timeSec, {
          compact: isCompactPerf,
          facing: 1,
        });
      }
      if (!isCompactPerf) {
        drawFestiveStringLights(
          ctx,
          toScreenX(topLeftX - 5.8),
          toScreenY(getGroundY(topLeftX - 5.8) - 2.4),
          toScreenX(topLeftX - 0.6),
          toScreenY(getGroundY(topLeftX - 0.6) - 2.3),
          scale,
          timeSec,
          0.48
        );
        const boomX = topLeftX - 3.65;
        drawPartyGearProps(ctx, toScreenX(boomX), toScreenY(getGroundY(boomX)), scale, timeSec, 'party');
        const rackX = topLeftX - 1.2;
        drawPartyGearProps(ctx, toScreenX(rackX), toScreenY(getGroundY(rackX)), scale, timeSec, 'gear');
      }

      const p1x = topLeftX - 4.75;
      if (!isCompactPerf && inVis(p1x)) {
        drawTopsidePerson(ctx, toScreenX(p1x), toScreenY(getGroundY(p1x) - 0.14), scale * 0.96, timeSec, {
          role: 'party-dance',
          danceMove: (baseSeed & 1) === 0 ? 'floss' : 'shuffle',
          gender: 'male',
          view: 'front',
          seed: baseSeed + 0,
          facing: 1,
          hypeEnergy,
        });
      }
      const p2x = topLeftX - 3.92;
      if (inVis(p2x)) {
        drawTopsidePerson(ctx, toScreenX(p2x), toScreenY(getGroundY(p2x) + 0.08), scale, timeSec, {
          role: 'party-dance',
          danceMove: 'twerk',
          gender: 'female',
          view: (baseSeed % 2) === 0 ? 'back' : 'side',
          seed: baseSeed + 1,
          facing: 1,
          hypeEnergy,
        });
      }
      if (!isCompactPerf) {
        const p3x = topLeftX - 2.95;
        if (inVis(p3x)) {
          drawTopsidePerson(ctx, toScreenX(p3x), toScreenY(getGroundY(p3x) - 0.18), scale * 0.94, timeSec, {
            role: 'party-dance',
            danceMove: (baseSeed & 1) === 0 ? 'salsa' : 'hula',
            gender: 'female',
            view: 'side',
            seed: baseSeed + 2,
            facing: -1,
            hypeEnergy,
          });
        }
        const p4x = topLeftX - 2.25;
        if (inVis(p4x)) {
          drawTopsidePerson(ctx, toScreenX(p4x), toScreenY(getGroundY(p4x) + 0.05), scale, timeSec, {
            role: 'party-toast',
            gender: 'male',
            view: 'front',
            seed: baseSeed + 3,
            facing: -1,
            hypeEnergy,
          });
        }
      }

      const d1x = topLeftX - 1.58;
      if (inVis(d1x)) {
        drawTopsidePerson(ctx, toScreenX(d1x), toScreenY(getGroundY(d1x) - 0.08), scale * 0.98, timeSec, {
          role: 'gear-zip',
          gender: 'female',
          view: 'back',
          seed: baseSeed + 5,
          facing: 1,
          hypeEnergy,
        });
      }
      if (!isCompactPerf) {
        const d2x = topLeftX - 0.55;
        if (inVis(d2x)) {
          drawTopsidePerson(ctx, toScreenX(d2x), toScreenY(getGroundY(d2x) + 0.06), scale, timeSec, {
            role: 'gear-tank',
            gender: 'male',
            view: 'side',
            seed: baseSeed + 6,
            facing: 1,
            hypeEnergy,
          });
        }
      }
    }

    // 3. RIGHT CLIFF-TOP RIM: Packed Co-Ed Popular-Dance Party Overlook
    const r0 = topRightX + 0.3;
    const r1 = topRightX + 6.8;
    if (r1 + 2 >= visX0 && r0 - 2 <= visX1) {
      if (!isCompactPerf) {
        drawFestiveStringLights(
          ctx,
          toScreenX(topRightX + 0.6),
          toScreenY(getGroundY(topRightX + 0.6) - 2.3),
          toScreenX(topRightX + 6.1),
          toScreenY(getGroundY(topRightX + 6.1) - 2.45),
          scale,
          timeSec,
          0.5
        );
        const rUmbX = topRightX + 5.1;
        if (inVis(rUmbX)) drawBeachUmbrella(ctx, toScreenX(rUmbX), toScreenY(getGroundY(rUmbX)), scale, baseSeed + 2, 0.1);
        const lngX = topRightX + 5.55;
        if (inVis(lngX)) {
          drawTopsidePerson(ctx, toScreenX(lngX), toScreenY(getGroundY(lngX)), scale * 0.96, timeSec, {
            role: 'party-lounge',
            seed: baseSeed + 4,
            facing: -1,
            hypeEnergy,
          });
        }
        const rd1 = topRightX + 0.8;
        if (inVis(rd1)) {
          drawTopsidePerson(ctx, toScreenX(rd1), toScreenY(getGroundY(rd1) + 0.06), scale, timeSec, {
            role: 'gear-zip',
            view: 'side',
            seed: baseSeed + 7,
            facing: -1,
            hypeEnergy,
          });
        }
      }

      const rp1 = topRightX + 1.75;
      if (inVis(rp1)) {
        drawTopsidePerson(ctx, toScreenX(rp1), toScreenY(getGroundY(rp1) - 0.12), scale * 0.97, timeSec, {
          role: 'party-dance',
          danceMove: (baseSeed & 1) === 0 ? 'air-guitar' : 'disco',
          gender: 'male',
          view: 'front',
          seed: baseSeed + 1,
          facing: 1,
          hypeEnergy,
        });
      }
      if (!isCompactPerf) {
        const rp2 = topRightX + 2.65;
        if (inVis(rp2)) {
          drawTopsidePerson(ctx, toScreenX(rp2), toScreenY(getGroundY(rp2) + 0.08), scale, timeSec, {
            role: 'party-dance',
            danceMove: (baseSeed & 1) === 0 ? 'macarena' : 'dab',
            gender: 'female',
            view: 'front',
            seed: baseSeed + 2,
            facing: -1,
            hypeEnergy,
          });
        }
        const rp3 = topRightX + 3.55;
        if (inVis(rp3)) {
          drawTopsidePerson(ctx, toScreenX(rp3), toScreenY(getGroundY(rp3) - 0.16), scale * 0.95, timeSec, {
            role: 'party-dance',
            danceMove: (baseSeed & 1) === 0 ? 'moonwalk' : 'running-man',
            gender: 'male',
            view: 'side',
            seed: baseSeed + 5,
            facing: 1,
            hypeEnergy,
          });
        }
        const rp4 = topRightX + 4.35;
        if (inVis(rp4)) {
          drawTopsidePerson(ctx, toScreenX(rp4), toScreenY(getGroundY(rp4) + 0.05), scale, timeSec, {
            role: 'party-dance',
            danceMove: (baseSeed & 1) === 0 ? 'robot' : 'ymca',
            gender: 'female',
            view: 'front',
            seed: baseSeed + 0,
            facing: -1,
            hypeEnergy,
          });
        }
        const rBoom = topRightX + 3.1;
        if (inVis(rBoom)) drawPartyGearProps(ctx, toScreenX(rBoom), toScreenY(getGroundY(rBoom)), scale * 0.9, timeSec, 'party');
      }
    }

    // 4. CALM WATER FLOATER + ANIMATED CANNONBALLER
    const basinSpan = waterRight - waterLeft;
    if (basinSpan >= 6.5) {
      const floatWx = isEntry ? waterRight - 2.35 : waterLeft + 2.35;
      if (floatWx + 2 >= visX0 && floatWx - 2 <= visX1) {
        drawTopsidePerson(ctx, toScreenX(floatWx), surfY, scale * 0.94, timeSec, {
          role: 'party-float',
          seed: baseSeed + 2,
          facing: isEntry ? -1 : 1,
          hypeEnergy,
        });
      }
      if (!isCompactPerf) {
        const launchWx = isEntry ? waterLeft + 1.8 : waterRight - 1.8;
        if (inVis(launchWx)) {
          drawTopsideCannonballer(
            ctx,
            toScreenX(launchWx),
            dockEdgeY - scale * 0.15,
            surfY,
            isEntry ? 1 : -1,
            scale,
            timeSec,
            baseSeed + 9,
            hypeEnergy
          );
        }
      }
    }
  }

  // 5. DISTANT SURFACE OVERLOOK DANCE DUOS along longer horizon spans (desktop)
  if (!isCompactPerf) {
    const spanStep = 22;
    const firstIdx = Math.floor((visX0 - 4) / spanStep);
    const lastIdx = Math.ceil((visX1 + 4) / spanStep);
    for (let idx = firstIdx; idx <= lastIdx; idx++) {
      const gx = idx * spanStep + 6.5;
      let nearBasin = false;
      for (let b = 0; b < basins.length; b++) {
        if (gx >= basins[b].xMin - 9 && gx <= basins[b].xMax + 9) {
          nearBasin = true;
          break;
        }
      }
      if (nearBasin) continue;
      const seed = Math.abs(idx * 17 + 5);
      const gy = toScreenY(getGroundY(gx));
      drawBeachUmbrella(ctx, toScreenX(gx - 0.85), toScreenY(getGroundY(gx - 0.85)), scale * 0.92, seed, -0.08);
      drawTopsidePerson(ctx, toScreenX(gx), gy, scale * 0.94, timeSec, {
        role: 'party-dance',
        danceMove: POPULAR_DANCE_MOVES[seed % POPULAR_DANCE_MOVES.length],
        seed,
        facing: 1,
      });
      drawTopsidePerson(ctx, toScreenX(gx + 1.15), toScreenY(getGroundY(gx + 1.15)), scale * 0.94, timeSec, {
        role: (seed % 3) === 0 ? 'gear-zip' : 'party-dance',
        danceMove: POPULAR_DANCE_MOVES[(seed + 5) % POPULAR_DANCE_MOVES.length],
        seed: seed + 3,
        facing: -1,
        hypeEnergy,
      });
    }
  }

  // 6. Live Crowd Hype Confetti & Comic Cheer Callouts
  drawTopsideHypeOverlay(renderer, ctx, toScreenX, toScreenY, scale, timeSec);

  ctx.restore();
}

/**
 * Draw lively co-ed dancers performing popular moves & divers suiting up directly onto the
 * default Home / Loading Screen Cenote Backdrop (`drawMenuBackdropDiorama`)!
 */
export function drawDefaultBackdropTopsidePeople(ctx, cw, ch, timeSec) {
  const waterY = Math.round(ch * 0.295);
  const cliffTopY = Math.round(ch * 0.095);
  const rimScale = Math.max(12, Math.min(26, ch * 0.025));
  const dockScale = Math.max(13, Math.min(28, ch * 0.027));

  ctx.save();

  // 1. LEFT CLIFF RIM
  drawFestiveStringLights(
    ctx,
    cw * 0.025,
    cliffTopY - rimScale * 2.1,
    cw * 0.228,
    cliffTopY - rimScale * 1.9,
    rimScale,
    timeSec,
    0.42
  );
  drawBeachUmbrella(ctx, cw * 0.045, cliffTopY + rimScale * 0.08, rimScale, 0, -0.09);
  drawPartyGearProps(ctx, cw * 0.132, cliffTopY + rimScale * 0.06, rimScale, timeSec, 'party');
  drawPartyGearProps(ctx, cw * 0.196, cliffTopY + rimScale * 0.08, rimScale, timeSec, 'gear');

  drawTopsidePerson(ctx, cw * 0.065, cliffTopY + rimScale * 0.08, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'shuffle',
    gender: 'male',
    seed: 0,
    facing: 1,
  });
  drawTopsidePerson(ctx, cw * 0.096, cliffTopY + rimScale * 0.07, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'twerk',
    gender: 'female',
    seed: 1,
    facing: 1,
  });
  drawTopsidePerson(ctx, cw * 0.122, cliffTopY + rimScale * 0.06, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'hula',
    gender: 'female',
    seed: 2,
    facing: -1,
  });
  drawTopsidePerson(ctx, cw * 0.168, cliffTopY + rimScale * 0.08, rimScale, timeSec, {
    role: 'gear-zip',
    gender: 'female',
    seed: 4,
    facing: 1,
  });
  drawTopsidePerson(ctx, cw * 0.214, cliffTopY + rimScale * 0.1, rimScale, timeSec, {
    role: 'gear-tank',
    gender: 'male',
    seed: 6,
    facing: 1,
  });

  // 2. WOODEN CENOTE ENTRY DOCK (waterline — showcases player's custom avatar & live jump-in!)
  const dockY = waterY - ch * 0.012 - 2;
  drawTopsidePerson(ctx, cw * 0.242, dockY, dockScale, timeSec, {
    role: 'gear-ready',
    gender: 'male',
    seed: 1,
    facing: 1,
  });
  const bgJumpPlayed = drawPlayerAvatarSiteJump(
    ctx,
    cw * 0.235,
    cw * 0.282,
    dockY + 2,
    waterY,
    1,
    dockScale,
    timeSec
  );
  if (!bgJumpPlayed) {
    drawTopsidePerson(ctx, cw * 0.275, dockY + 2, dockScale * 0.98, timeSec, buildTopsideSpecFromAvatar(null, {
      id: 777004,
      role: 'party-dance',
      danceMove: 'disco',
      view: 'front',
      seed: 11,
      facing: 1,
    }));
    drawAvatarYouBadge(ctx, cw * 0.275, dockY + 2 - dockScale * 1.94, dockScale, 'YOU');
  }

  // 3. RIGHT CLIFF RIM
  const rTopY = cliffTopY - ch * 0.004;
  drawFestiveStringLights(
    ctx,
    cw * 0.58,
    rTopY - rimScale * 2.0,
    cw * 0.95,
    rTopY - rimScale * 2.1,
    rimScale,
    timeSec,
    0.45
  );
  drawBeachUmbrella(ctx, cw * 0.855, rTopY + rimScale * 0.06, rimScale, 2, 0.1);
  drawPartyGearProps(ctx, cw * 0.725, rTopY + rimScale * 0.06, rimScale, timeSec, 'party');

  drawTopsidePerson(ctx, cw * 0.602, rTopY + rimScale * 0.08, rimScale, timeSec, {
    role: 'gear-zip',
    gender: 'male',
    seed: 5,
    facing: -1,
  });
  drawTopsidePerson(ctx, cw * 0.65, rTopY + rimScale * 0.06, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'air-guitar',
    gender: 'male',
    seed: 1,
    facing: 1,
  });
  drawTopsidePerson(ctx, cw * 0.692, rTopY + rimScale * 0.06, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'macarena',
    gender: 'female',
    seed: 4,
    facing: -1,
  });
  drawTopsidePerson(ctx, cw * 0.758, rTopY + rimScale * 0.06, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'moonwalk',
    gender: 'male',
    seed: 7,
    facing: 1,
  });
  drawTopsidePerson(ctx, cw * 0.802, rTopY + rimScale * 0.06, rimScale, timeSec, {
    role: 'party-dance',
    danceMove: 'robot',
    gender: 'female',
    seed: 0,
    facing: -1,
  });
  drawTopsidePerson(ctx, cw * 0.892, rTopY + rimScale * 0.08, rimScale * 0.98, timeSec, {
    role: 'party-lounge',
    gender: 'female',
    seed: 3,
    facing: -1,
  });

  // 4. SUNLIT CENOTE WATER SURFACE
  drawTopsidePerson(ctx, cw * 0.495, waterY, dockScale * 0.92, timeSec, {
    role: 'party-float',
    gender: 'male',
    seed: 0,
    facing: -1,
  });

  ctx.restore();
}

/**
 * Render one co-op squadmate in their custom topside beach avatar for the Co-op Staging Bay (v316).
 */
export function drawStagingBeachAvatar(ctx, x, deckY, scale, member, idx, timeSec) {
  const move = (typeof member?.dockDance === 'string' && POPULAR_DANCE_MOVES.includes(member.dockDance))
    ? member.dockDance
    : getHomeDockAvatarDance();
  const av = member?.avatar || buildSquadMemberAvatar(member, idx);
  drawTopsidePerson(ctx, x, deckY, scale, timeSec, buildTopsideSpecFromAvatar(av, {
    id: 779000 + idx,
    role: 'party-dance',
    danceMove: move,
    view: 'front',
    seed: 14 + idx * 3,
    facing: (idx % 2 === 0) ? 1 : -1,
    hypeEnergy: 0.55,
  }));
}
