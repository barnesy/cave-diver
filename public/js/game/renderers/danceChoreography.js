/**
 * Fluid Hand/Wrist Kinematics, Expressive Hand Gestures & Multi-Beat Dance Choreography (v323).
 *
 * Implements classical 2D animation principles with zero per-frame heap allocations:
 *  - Successive Breaking of Joints (Elbow-Lead -> Forearm -> Wrist-Lag -> Fingertip Follow-Through)
 *  - Dynamic per-character wrist velocity drag & smooth pose cross-fading on dance/step switches
 *  - 9 anatomical expressive hand gestures (`graceful`, `point`, `jazz`, `fist`, `rock`, `flat`, `claw`, `peace`, `relaxed`)
 *  - Subtle translucent silk motion-arc wisps on high-velocity hand flourishes
 *  - 24 total dances including 6 iconic multi-beat choreographed sequences:
 *      🐎 Gangnam Style (16-count), 🧟 Thriller (16-count), 💎 Vogue (16-count),
 *      👑 Renegade (16-count), 🎷 Charleston (12-count), 🕶️ The Griddy (12-count)
 *    plus smoothstep elbow-lead transitions upgrading Macarena, YMCA, K-Pop, TikTok, Salsa, Hula & more!
 */

export const DANCE_CATALOG = Object.freeze([
  // ── Featured Iconic Multi-Beat Sequences (v323) ──
  { id: 'gangnam', icon: '🐎', label: 'Gangnam', fullLabel: '🐎 Gangnam', category: 'sequence', beats: 16 },
  { id: 'thriller', icon: '🧟', label: 'Thriller', fullLabel: '🧟 Thriller', category: 'sequence', beats: 16 },
  { id: 'vogue', icon: '💎', label: 'Vogue', fullLabel: '💎 Vogue', category: 'sequence', beats: 16 },
  { id: 'renegade', icon: '👑', label: 'Renegade', fullLabel: '👑 Renegade', category: 'sequence', beats: 16 },
  { id: 'charleston', icon: '🎷', label: 'Charleston', fullLabel: '🎷 Charleston', category: 'sequence', beats: 12 },
  { id: 'griddy', icon: '🕶️', label: 'Griddy', fullLabel: '🕶️ Griddy', category: 'sequence', beats: 12 },
  // ── Viral K-Pop & TikTok Fluid Dances ──
  { id: 'kpop-hip-sway', icon: '✨', label: 'K-Pop Sway', fullLabel: '✨ K-Pop Sway', category: 'viral', beats: 8 },
  { id: 'kpop-point', icon: '💜', label: 'K-Pop Point', fullLabel: '💜 K-Pop Point', category: 'viral', beats: 8 },
  { id: 'tiktok-wave', icon: '🌊', label: 'TikTok Wave', fullLabel: '🌊 TikTok Wave', category: 'viral', beats: 8 },
  { id: 'tiktok-hip-dip', icon: '🔥', label: 'Hip Dip', fullLabel: '🔥 Hip Dip', category: 'viral', beats: 8 },
  // ── Classic Party & Groove Favorites ──
  { id: 'salsa', icon: '💃', label: 'Salsa', fullLabel: '💃 Salsa', category: 'classic', beats: 8 },
  { id: 'disco', icon: '🕺', label: 'Disco', fullLabel: '🕺 Disco', category: 'classic', beats: 8 },
  { id: 'macarena', icon: '🎵', label: 'Macarena', fullLabel: '🎵 Macarena', category: 'sequence', beats: 12 },
  { id: 'ymca', icon: '🙌', label: 'YMCA', fullLabel: '🙌 YMCA', category: 'sequence', beats: 8 },
  { id: 'moonwalk', icon: '🌙', label: 'Moonwalk', fullLabel: '🌙 Moonwalk', category: 'classic', beats: 8 },
  { id: 'shuffle', icon: '⚡', label: 'Shuffle', fullLabel: '⚡ Shuffle', category: 'classic', beats: 8 },
  { id: 'floss', icon: '⚡', label: 'Floss', fullLabel: '⚡ Floss', category: 'viral', beats: 4 },
  { id: 'twerk', icon: '🍑', label: 'Twerk', fullLabel: '🍑 Twerk', category: 'viral', beats: 8 },
  { id: 'dab', icon: '😎', label: 'Dab', fullLabel: '😎 Dab', category: 'viral', beats: 4 },
  { id: 'running-man', icon: '👟', label: 'Run Man', fullLabel: '👟 Run Man', category: 'classic', beats: 8 },
  { id: 'body-roll', icon: '🌀', label: 'Body Roll', fullLabel: '🌀 Body Roll', category: 'classic', beats: 8 },
  { id: 'robot', icon: '🤖', label: 'Robot', fullLabel: '🤖 Robot', category: 'classic', beats: 8 },
  { id: 'hula', icon: '🌺', label: 'Hula', fullLabel: '🌺 Hula', category: 'classic', beats: 8 },
  { id: 'air-guitar', icon: '🎸', label: 'Air Guitar', fullLabel: '🎸 Air Guitar', category: 'classic', beats: 8 },
]);

export const POPULAR_DANCE_MOVES = Object.freeze(DANCE_CATALOG.map((d) => d.id));

export const SEQUENCE_DANCE_IDS = Object.freeze([
  'gangnam',
  'thriller',
  'vogue',
  'renegade',
  'charleston',
  'griddy',
  'macarena',
  'ymca',
]);

export const HAND_GESTURE_IDS = Object.freeze([
  'graceful',
  'point',
  'jazz',
  'fist',
  'rock',
  'flat',
  'claw',
  'peace',
  'relaxed',
]);

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(u) {
  const t = clamp(u, 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Elastic ease-out with subtle dancer follow-through settle.
 */
function easeOutBackSoft(u) {
  const t = clamp(u, 0, 1);
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function beatBounce(phase) {
  const u = Math.abs(Math.sin(phase));
  return u * u * (3 - 2 * u);
}

// ── Per-Character Fluid Wrist/Arm Inertia & Cross-Fade State Pool (zero GC churn!) ──
const _armMotionPool = new Map();
const MAX_ARM_STATES = 160;

/**
 * Apply real-time elbow-lead / wrist-lag smoothing, dynamic tangential wrist drag,
 * and cross-fade blending when switching dances or sequence steps!
 * Mutates `armPose` in-place (zero per-frame heap allocations on steady state).
 */
export function applyFluidArmKinematics(charKey, armPose, danceMove, timeSec, s) {
  const key = charKey || 'anon';
  let st = _armMotionPool.get(key);
  const invS = 1 / Math.max(1, s);
  const nlx1 = (armPose.lx1 - armPose.lx0) * invS;
  const nly1 = (armPose.ly1 - armPose.ly0) * invS;
  const nlx2 = (armPose.lx2 - armPose.lx0) * invS;
  const nly2 = (armPose.ly2 - armPose.ly0) * invS;
  const nrx1 = (armPose.rx1 - armPose.rx0) * invS;
  const nry1 = (armPose.ry1 - armPose.ry0) * invS;
  const nrx2 = (armPose.rx2 - armPose.rx0) * invS;
  const nry2 = (armPose.ry2 - armPose.ry0) * invS;

  if (!st) {
    if (_armMotionPool.size >= MAX_ARM_STATES) {
      const oldest = _armMotionPool.keys().next().value;
      if (oldest !== undefined) _armMotionPool.delete(oldest);
    }
    st = {
      t: timeSec,
      move: danceMove || '',
      lx1: nlx1, ly1: nly1, lx2: nlx2, ly2: nly2,
      rx1: nrx1, ry1: nry1, rx2: nrx2, ry2: nry2,
      prevLx2: nlx2, prevLy2: nly2,
      prevRx2: nrx2, prevRy2: nry2,
      dragL: 0, dragR: 0,
      speedL: 0, speedR: 0,
    };
    _armMotionPool.set(key, st);
    armPose.wristDragL = 0;
    armPose.wristDragR = 0;
    armPose.trailLx = armPose.lx2;
    armPose.trailLy = armPose.ly2;
    armPose.trailRx = armPose.rx2;
    armPose.trailRy = armPose.ry2;
    armPose.speedL = 0;
    armPose.speedR = 0;
    return st;
  }

  const dt = timeSec - st.t;
  st.t = timeSec;

  // Hard reset on time jump or backwards scrub (e.g. unit test / non-monotonic render frames)
  if (!Number.isFinite(dt) || dt <= 0 || dt > 0.35) {
    st.lx1 = nlx1; st.ly1 = nly1; st.lx2 = nlx2; st.ly2 = nly2;
    st.rx1 = nrx1; st.ry1 = nry1; st.rx2 = nrx2; st.ry2 = nry2;
    st.prevLx2 = nlx2; st.prevLy2 = nly2;
    st.prevRx2 = nrx2; st.prevRy2 = nry2;
    st.dragL = 0; st.dragR = 0;
    st.speedL = 0; st.speedR = 0;
    st.move = danceMove || '';
    armPose.wristDragL = 0;
    armPose.wristDragR = 0;
    armPose.trailLx = armPose.lx2;
    armPose.trailLy = armPose.ly2;
    armPose.trailRx = armPose.rx2;
    armPose.trailRy = armPose.ry2;
    armPose.speedL = 0;
    armPose.speedR = 0;
    return st;
  }

  // Crisp mechanical/voguing moves track faster; fluid dances let wrist lag slightly behind elbow!
  const isSnappy = danceMove === 'robot' || danceMove === 'vogue';
  const kElb = isSnappy ? 28.0 : 18.5;
  const kWri = isSnappy ? 22.0 : 12.8;
  const aElb = 1 - Math.exp(-kElb * dt);
  const aWri = 1 - Math.exp(-kWri * dt);

  st.prevLx2 = st.lx2; st.prevLy2 = st.ly2;
  st.prevRx2 = st.rx2; st.prevRy2 = st.ry2;

  st.lx1 += (nlx1 - st.lx1) * aElb;
  st.ly1 += (nly1 - st.ly1) * aElb;
  st.lx2 += (nlx2 - st.lx2) * aWri;
  st.ly2 += (nly2 - st.ly2) * aWri;

  st.rx1 += (nrx1 - st.rx1) * aElb;
  st.ry1 += (nry1 - st.ry1) * aElb;
  st.rx2 += (nrx2 - st.rx2) * aWri;
  st.ry2 += (nry2 - st.ry2) * aWri;
  st.move = danceMove || '';

  // Compute tangential wrist velocity perpendicular to forearm -> natural wrist flexion lag!
  const invDt = 1 / Math.max(0.008, dt);
  const vlx = (st.lx2 - st.prevLx2) * invDt;
  const vly = (st.ly2 - st.prevLy2) * invDt;
  const vrx = (st.rx2 - st.prevRx2) * invDt;
  const vry = (st.ry2 - st.prevRy2) * invDt;

  const flx = st.lx2 - st.lx1;
  const fly = st.ly2 - st.ly1;
  const flLen = Math.hypot(flx, fly) || 1;
  const tangL = (vlx * (-fly) + vly * flx) / flLen;

  const frx = st.rx2 - st.rx1;
  const fry = st.ry2 - st.ry1;
  const frLen = Math.hypot(frx, fry) || 1;
  const tangR = (vrx * (-fry) + vry * frx) / frLen;

  const dragGain = isSnappy ? 0.08 : 0.20;
  const targetDragL = clamp(-tangL * dragGain, -0.52, 0.52);
  const targetDragR = clamp(-tangR * dragGain, -0.52, 0.52);
  const aDrag = 1 - Math.exp(-14.0 * dt);
  st.dragL += (targetDragL - st.dragL) * aDrag;
  st.dragR += (targetDragR - st.dragR) * aDrag;
  st.speedL = Math.hypot(vlx, vly);
  st.speedR = Math.hypot(vrx, vry);

  // Write smoothed world-scaled positions & trailing points back into `_armPose`
  armPose.trailLx = armPose.lx0 + st.prevLx2 * s;
  armPose.trailLy = armPose.ly0 + st.prevLy2 * s;
  armPose.trailRx = armPose.rx0 + st.prevRx2 * s;
  armPose.trailRy = armPose.ry0 + st.prevRy2 * s;

  armPose.lx1 = armPose.lx0 + st.lx1 * s;
  armPose.ly1 = armPose.ly0 + st.ly1 * s;
  armPose.lx2 = armPose.lx0 + st.lx2 * s;
  armPose.ly2 = armPose.ly0 + st.ly2 * s;

  armPose.rx1 = armPose.rx0 + st.rx1 * s;
  armPose.ry1 = armPose.ry0 + st.ry1 * s;
  armPose.rx2 = armPose.rx0 + st.rx2 * s;
  armPose.ry2 = armPose.ry0 + st.ry2 * s;

  armPose.wristDragL = st.dragL;
  armPose.wristDragR = st.dragR;
  armPose.speedL = st.speedL;
  armPose.speedR = st.speedR;
  return st;
}

// ── Sequence Keyframe Evaluator with Elbow-Lead / Wrist-Lag Overlap ──
// Each keyframe: [lx1, ly1, lx2, ly2, rx1, ry1, rx2, ry2, handL, handR, wristL, wristR]
// Coordinates are relative to (shL/shR, shLY/shRY) in body-scale `s` units!
function evalSmoothSequenceArm(frames, beatFloat, armPose, shL, shLY, shR, shRY, s, snapRatio = 0.55) {
  const n = frames.length;
  const wrapped = ((beatFloat % n) + n) % n;
  const idxA = Math.floor(wrapped);
  const idxB = (idxA + 1) % n;
  const frac = wrapped - idxA;

  // Elbow leads transition earlier; wrist/hand lags behind by ~0.16 beat -> silky overlapping action!
  const uElb = smoothstep(clamp(frac / Math.max(0.18, snapRatio), 0, 1));
  const uWri = easeOutBackSoft(clamp((frac - 0.11) / Math.max(0.22, snapRatio + 0.08), 0, 1));
  const fA = frames[idxA];
  const fB = frames[idxB];

  armPose.lx1 = shL + (fA[0] + (fB[0] - fA[0]) * uElb) * s;
  armPose.ly1 = shLY + (fA[1] + (fB[1] - fA[1]) * uElb) * s;
  armPose.lx2 = shL + (fA[2] + (fB[2] - fA[2]) * uWri) * s;
  armPose.ly2 = shLY + (fA[3] + (fB[3] - fA[3]) * uWri) * s;

  armPose.rx1 = shR + (fA[4] + (fB[4] - fA[4]) * uElb) * s;
  armPose.ry1 = shRY + (fA[5] + (fB[5] - fA[5]) * uElb) * s;
  armPose.rx2 = shR + (fA[6] + (fB[6] - fA[6]) * uWri) * s;
  armPose.ry2 = shRY + (fA[7] + (fB[7] - fA[7]) * uWri) * s;

  const activeF = frac >= 0.42 ? fB : fA;
  armPose.handL = activeF[8] || 'graceful';
  armPose.handR = activeF[9] || 'graceful';
  armPose.wristBendL = (fA[10] || 0) + ((fB[10] || 0) - (fA[10] || 0)) * uWri;
  armPose.wristBendR = (fA[11] || 0) + ((fB[11] || 0) - (fA[11] || 0)) * uWri;
  return { idx: idxA, frac, uElb, uWri };
}

// ── Smooth Keyframes for Upgraded Classic Multi-Step Dances (Macarena & YMCA) ──
const MACARENA_FRAMES = Object.freeze([
  // 0: Left arm out palm down, right resting
  [-0.22, 0.12, -0.44, 0.14,  0.16, 0.24,  0.14, 0.46, 'flat', 'relaxed', 0.12, 0.0],
  // 1: Both arms out forward/wide
  [-0.22, 0.10, -0.44, 0.10,  0.22, 0.10,  0.44, 0.10, 'flat', 'flat', 0.08, -0.08],
  // 2: Palms flip up!
  [-0.22, 0.08, -0.44, 0.06,  0.22, 0.08,  0.44, 0.06, 'graceful', 'graceful', -0.28, 0.28],
  // 3: Cross hands onto opposite shoulders
  [-0.10, 0.22,  0.26, 0.04,  0.10, 0.22, -0.26, 0.04, 'graceful', 'graceful', 0.18, -0.18],
  // 4: Hands behind head!
  [-0.26, -0.16, -0.04, -0.24,  0.26, -0.16,  0.04, -0.24, 'jazz', 'jazz', 0.24, -0.24],
  // 5: Hands on outer hips + hip wiggle & jump!
  [-0.22, 0.28, -0.08, 0.50,  0.22, 0.28,  0.08, 0.50, 'graceful', 'graceful', -0.22, 0.22],
]);

const YMCA_FRAMES = Object.freeze([
  // 0: Y — wide triumphant V skyward!
  [-0.26, -0.22, -0.44, -0.48,  0.26, -0.22,  0.44, -0.48, 'jazz', 'jazz', -0.15, 0.15],
  // 1: M — elbows wide, fingertips meeting over crown!
  [-0.28, -0.20, -0.04, -0.34,  0.28, -0.20,  0.04, -0.34, 'flat', 'flat', 0.42, -0.42],
  // 2: C — curved left-opening crescent!
  [-0.24,  0.12, -0.38,  0.04, -0.06, -0.42, -0.34, -0.38, 'graceful', 'graceful', -0.25, -0.30],
  // 3: A — crisp steeple peak overhead!
  [-0.18, -0.30,  0.10, -0.54,  0.18, -0.30, -0.10, -0.54, 'flat', 'flat', 0.22, -0.22],
]);

// ── 6 Brand-New Iconic Multi-Beat Sequence Dances (v323) ──

// 1. 💎 VOGUE (8 macro poses over 16 counts — sharp geometric face-framing, overhead port de bras, catwalk & runway dip!)
const VOGUE_FRAMES = Object.freeze([
  // 0: Top-and-bottom Face Frame ("The Box")
  [-0.24, -0.22,  0.08, -0.36,  0.24,  0.02, -0.06, -0.02, 'flat', 'flat', 0.35, -0.35],
  // 1: Twin Side Cheekbone Frame
  [-0.28, -0.08, -0.08, -0.24,  0.28, -0.08,  0.08, -0.24, 'flat', 'flat', -0.42, 0.42],
  // 2: Overhead Runway Crown Sweep
  [-0.24, -0.32,  0.04, -0.44,  0.26, -0.30, -0.02, -0.46, 'graceful', 'graceful', 0.38, -0.38],
  // 3: Diagonal Magazine-Cover Freeze (Left hip, Right sharp sky-point!)
  [-0.22,  0.26, -0.06,  0.46,  0.26, -0.22,  0.46, -0.44, 'graceful', 'point', -0.28, 0.26],
  // 4: Ballroom Criss-Cross Chest Blades
  [-0.14,  0.16,  0.24, -0.04,  0.14,  0.16, -0.24, -0.04, 'flat', 'flat', 0.25, -0.25],
  // 5: Asymmetric Elbow-Out Catwalk Strut
  [-0.30, -0.04, -0.12, -0.26,  0.30,  0.08,  0.10,  0.14, 'point', 'flat', -0.36, 0.32],
  // 6: High-Fashion Chin Frame & Sky Reach
  [-0.20,  0.04,  0.02, -0.12,  0.22, -0.28,  0.36, -0.52, 'flat', 'jazz', 0.30, -0.24],
  // 7: Dramatic Runway Dip-Pose Finale!
  [-0.34, -0.18, -0.50, -0.38,  0.20,  0.24,  0.04,  0.46, 'graceful', 'flat', -0.38, 0.28],
]);

// 2. 👑 RENEGADE (8 crisp viral TikTok hand-sequence beats over 16 counts!)
const RENEGADE_FRAMES = Object.freeze([
  // 0: Cross-Chest Hit!
  [-0.14,  0.20,  0.22,  0.08,  0.14,  0.20, -0.22,  0.08, 'flat', 'flat', 0.20, -0.20],
  // 1: High Sharp Clap!
  [-0.18, -0.08,  0.12, -0.18,  0.18, -0.08, -0.12, -0.18, 'flat', 'flat', -0.18, 0.18],
  // 2: THE WOAH! (Sharp angled forearm drop & freeze!)
  [-0.26,  0.14,  0.06,  0.14,  0.16,  0.12,  0.38,  0.10, 'fist', 'fist', 0.12, -0.12],
  // 3: Figure-8 Wrist Roll Right-High / Left-Low
  [-0.18,  0.24,  0.02,  0.16,  0.22, -0.06,  0.04, -0.14, 'graceful', 'graceful', 0.44, -0.44],
  // 4: Silky Arm Wave Ripple Across!
  [-0.28, -0.06, -0.46,  0.04,  0.28,  0.06,  0.46, -0.06, 'graceful', 'graceful', -0.40, 0.40],
  // 5: Crown Hair-Swipe!
  [-0.26, -0.22, -0.02, -0.34,  0.26, -0.22,  0.02, -0.34, 'jazz', 'jazz', 0.34, -0.34],
  // 6: Alternating Hip-Pop Point!
  [-0.22,  0.24, -0.06,  0.46,  0.26, -0.12,  0.46, -0.26, 'graceful', 'point', -0.20, 0.18],
  // 7: Signature Salute & Peace Sign Finale!
  [-0.20,  0.18, -0.32,  0.02,  0.24, -0.18,  0.06, -0.24, 'peace', 'peace', -0.15, 0.22],
]);

// 3. 🧟 THRILLER (8 iconic zombie choreography phases over 16 counts!)
const THRILLER_FRAMES = Object.freeze([
  // 0: Staggered Left-High Zombie Claws!
  [-0.22, -0.16, -0.34, -0.28,  0.16,  0.04,  0.26, -0.12, 'claw', 'claw', 0.42, 0.36],
  // 1: Staggered Right-High Zombie Claws!
  [-0.16,  0.04, -0.26, -0.12,  0.22, -0.16,  0.34, -0.28, 'claw', 'claw', -0.36, -0.42],
  // 2: Overhead Zombie Claw Rake (sweeping Left -> Top)
  [-0.24, -0.26, -0.12, -0.42,  0.12, -0.22, -0.04, -0.36, 'claw', 'claw', 0.48, 0.44],
  // 3: Overhead Zombie Claw Rake (sweeping Top -> Right!)
  [-0.12, -0.22,  0.04, -0.36,  0.24, -0.26,  0.12, -0.42, 'claw', 'claw', -0.44, -0.48],
  // 4: Graveyard Shoulder-Drop Hunched Claws Left
  [-0.28,  0.08, -0.40, -0.06,  0.24,  0.18,  0.32,  0.08, 'claw', 'claw', 0.38, -0.28],
  // 5: Graveyard Shoulder-Drop Hunched Claws Right
  [-0.24,  0.18, -0.32,  0.08,  0.28,  0.08,  0.40, -0.06, 'claw', 'claw', 0.28, -0.38],
  // 6: Classic Thriller Wide Double-Claw Lurch!
  [-0.30, -0.08, -0.46, -0.22,  0.30, -0.08,  0.46, -0.22, 'claw', 'claw', 0.45, -0.45],
  // 7: Creepy Low Forward Reach & Head-Snap!
  [-0.16,  0.14,  0.06,  0.06,  0.16,  0.14, -0.06,  0.06, 'claw', 'claw', 0.50, -0.50],
]);

/**
 * Compute grounded body, hip, chest, shoulder, head, and foot kinematics for our 6 new
 * multi-beat sequence dances (plus upgraded smoothstep Macarena/YMCA).
 * Returns `true` if handled, writing into the caller-supplied zero-allocation `out` object.
 */
export function computeSequenceDanceBody(danceMove, timeSec, ph, seed, s, out) {
  if (danceMove === 'gangnam') {
    // 16-count sequence: 0..8 horse gallop hop-step, 8..14 lasso whip gallop, 14..16 side-kick rein pop!
    const beat = (timeSec * 3.1 + ph * 0.5) % 16;
    const bounce = beatBounce(beat * Math.PI);
    const gallopSide = Math.sin(beat * Math.PI * 0.5);
    out.squatDrop = 0.13 * s + bounce * 0.055 * s;
    out.bounceY = -bounce * 0.105 * s;
    out.hipShiftX = gallopSide * 0.14 * s;
    out.chestShiftX = -gallopSide * 0.05 * s;
    out.shTilt = gallopSide * 0.045 * s;
    out.headNodY = bounce * 0.028 * s;
    out.headTiltX = gallopSide * 0.035 * s;
    out.useWideKnees = true;

    if (beat >= 14) {
      // Counts 15-16: Playful side-kick finish!
      const kf = Math.sin(((beat - 14) / 2) * Math.PI);
      out.lFootX = -0.24 * s;
      out.lFootY = -0.04 * s;
      out.rFootX = (0.24 + kf * 0.24) * s;
      out.rFootY = -0.04 * s - kf * 0.20 * s;
    } else {
      // Iconic horse-gallop step pattern: L, R, L, L, R, L, R, R!
      const pat = Math.floor(beat) % 8;
      const liftL = (pat === 0 || pat === 2 || pat === 3 || pat === 5) ? Math.sin((beat % 1) * Math.PI) : 0;
      const liftR = (pat === 1 || pat === 4 || pat === 6 || pat === 7) ? Math.sin((beat % 1) * Math.PI) : 0;
      out.lFootX = -0.26 * s - liftL * 0.04 * s;
      out.rFootX = 0.26 * s + liftR * 0.04 * s;
      out.lFootY = -0.04 * s - liftL * 0.13 * s;
      out.rFootY = -0.04 * s - liftR * 0.13 * s;
    }
    return true;
  }

  if (danceMove === 'thriller') {
    // 16-count iconic zombie sequence: stiff dragging side-steps, hunched shoulders & sharp graveyard head-snaps!
    const beat = (timeSec * 2.55 + ph * 0.45) % 16;
    const stepIdx = Math.floor(beat * 0.5); // 0..7 matching THRILLER_FRAMES
    const sub = (beat * 0.5) % 1;
    const snap = smoothstep(clamp(sub / 0.35, 0, 1));
    const dir = (stepIdx % 2 === 0) ? -1 : 1;
    out.squatDrop = 0.14 * s + (stepIdx === 6 ? 0.07 * s : Math.sin(beat * Math.PI) * 0.03 * s);
    out.bounceY = -Math.abs(Math.sin(beat * Math.PI)) * 0.035 * s;
    out.hipShiftX = dir * (0.10 + snap * 0.08) * s;
    out.chestShiftX = -dir * 0.07 * s;
    out.shTilt = dir * 0.085 * s; // Exaggerated hunched zombie shoulder tilt!
    // Signature sharp Thriller zombie head-snap on counts 9-16!
    out.headTiltX = (stepIdx >= 4 ? -dir * 0.095 * snap : dir * 0.045) * s;
    out.headNodY = 0.025 * s;
    const dragL = dir < 0 ? Math.sin(sub * Math.PI) * 0.11 * s : 0;
    const dragR = dir > 0 ? Math.sin(sub * Math.PI) * 0.11 * s : 0;
    out.lFootX = (-0.23 + dir * 0.07) * s;
    out.rFootX = (0.23 + dir * 0.07) * s;
    out.lFootY = -0.04 * s - dragL;
    out.rFootY = -0.04 * s - dragR;
    out.useWideKnees = true;
    return true;
  }

  if (danceMove === 'vogue') {
    // 16-count Ballroom Runway sequence: sharp editorial freezes -> catwalk duckwalk -> dramatic dip lean!
    const beat = (timeSec * 2.7 + ph * 0.45) % 16;
    const poseIdx = Math.floor(beat * 0.5); // 0..7 matching VOGUE_FRAMES
    const sub = (beat * 0.5) % 1;
    const hit = easeOutBackSoft(clamp(sub / 0.36, 0, 1));
    if (poseIdx === 4 || poseIdx === 5) {
      // Ballroom Catwalk / Duckwalk strut
      const strut = Math.sin(beat * Math.PI);
      out.squatDrop = 0.14 * s + Math.abs(strut) * 0.04 * s;
      out.hipShiftX = strut * 0.21 * s;
      out.chestShiftX = -strut * 0.06 * s;
      out.shTilt = -strut * 0.06 * s;
      out.headTiltX = strut * 0.045 * s;
      out.lFootX = -0.18 * s;
      out.rFootX = 0.18 * s;
      out.lFootY = -0.04 * s - Math.max(0, strut) * 0.12 * s;
      out.rFootY = -0.04 * s - Math.max(0, -strut) * 0.12 * s;
    } else if (poseIdx === 7) {
      // Dramatic Runway Dip Lean finale!
      out.squatDrop = (0.06 + hit * 0.18) * s;
      out.hipShiftX = -hit * 0.14 * s;
      out.chestShiftX = hit * 0.14 * s;
      out.shTilt = hit * 0.08 * s;
      out.headTiltX = -hit * 0.06 * s;
      out.lFootX = -0.26 * s;
      out.rFootX = 0.28 * s;
      out.useWideKnees = true;
    } else {
      const side = (poseIdx % 2 === 0) ? 1 : -1;
      out.squatDrop = 0.045 * s + (1 - hit) * 0.03 * s;
      out.hipShiftX = side * 0.15 * hit * s;
      out.chestShiftX = -side * 0.06 * hit * s;
      out.shTilt = -side * 0.055 * hit * s;
      out.headTiltX = side * 0.05 * hit * s;
      out.lFootX = -0.19 * s;
      out.rFootX = 0.19 * s;
      out.lFootY = -0.04 * s - (side > 0 ? 0.05 * hit * s : 0);
      out.rFootY = -0.04 * s - (side < 0 ? 0.05 * hit * s : 0);
    }
    return true;
  }

  if (danceMove === 'renegade') {
    // 16-count Viral TikTok Renegade: clap -> low Woah drop -> figure-8 -> wave -> crown -> hip pop -> salute!
    const beat = (timeSec * 3.0 + ph * 0.5) % 16;
    const poseIdx = Math.floor(beat * 0.5); // 0..7
    const sub = (beat * 0.5) % 1;
    const snap = easeOutBackSoft(clamp(sub / 0.34, 0, 1));
    const sw = Math.sin(beat * Math.PI * 0.5);
    out.bounceY = -beatBounce(beat * Math.PI) * 0.065 * s;
    if (poseIdx === 2) {
      // THE WOAH! Sharp knee dip + locked lean
      out.squatDrop = (0.04 + snap * 0.18) * s;
      out.hipShiftX = -0.12 * snap * s;
      out.chestShiftX = 0.10 * snap * s;
      out.shTilt = -0.06 * snap * s;
      out.useWideKnees = true;
    } else if (poseIdx === 4) {
      // Silky Wave Ripple
      out.squatDrop = 0.06 * s + Math.sin(sub * Math.PI) * 0.06 * s;
      out.chestShiftX = Math.sin(sub * Math.PI * 2) * 0.12 * s;
      out.hipShiftX = Math.sin(sub * Math.PI * 2 - 0.9) * 0.16 * s;
      out.shTilt = Math.cos(sub * Math.PI * 2) * 0.05 * s;
    } else {
      out.squatDrop = 0.05 * s + beatBounce(beat * Math.PI) * 0.04 * s;
      out.hipShiftX = sw * 0.16 * s;
      out.chestShiftX = -sw * 0.06 * s;
      out.shTilt = -sw * 0.05 * s;
    }
    out.headTiltX = sw * 0.045 * s;
    out.lFootX = -0.21 * s;
    out.rFootX = 0.21 * s;
    out.lFootY = -0.04 * s - Math.max(0, sw) * 0.075 * s;
    out.rFootY = -0.04 * s - Math.max(0, -sw) * 0.075 * s;
    return true;
  }

  if (danceMove === 'charleston') {
    // 12-count Roaring 20s Charleston: 0..6 twisting heels & knee-slaps, 6..10 flapper kicks, 10..12 jazz-hands shimmy!
    const beat = (timeSec * 3.15 + ph * 0.5) % 12;
    const hop = beatBounce(beat * Math.PI);
    out.bounceY = -hop * 0.095 * s;
    if (beat < 6) {
      // Twisting knees inward/outward with joyful ragtime bounce!
      const twist = Math.sin(beat * Math.PI);
      out.squatDrop = 0.12 * s + Math.abs(twist) * 0.05 * s;
      out.hipShiftX = twist * 0.11 * s;
      out.chestShiftX = -twist * 0.04 * s;
      out.shTilt = twist * 0.05 * s;
      const spread = 0.15 + Math.abs(twist) * 0.14;
      out.lFootX = -spread * s;
      out.rFootX = spread * s;
      out.useWideKnees = twist > 0;
    } else if (beat < 10) {
      // Flapper high kicks alternating left & right!
      const kBeat = beat - 6;
      const isLeftKick = Math.floor(kBeat) % 2 === 0;
      const kick = Math.sin((kBeat % 1) * Math.PI);
      out.squatDrop = 0.06 * s;
      out.hipShiftX = (isLeftKick ? 0.09 : -0.09) * kick * s;
      out.chestShiftX = (isLeftKick ? -0.07 : 0.07) * kick * s;
      out.shTilt = (isLeftKick ? -0.06 : 0.06) * kick * s;
      out.lFootX = (-0.18 - (isLeftKick ? kick * 0.24 : 0)) * s;
      out.rFootX = (0.18 + (!isLeftKick ? kick * 0.24 : 0)) * s;
      out.lFootY = -0.04 * s - (isLeftKick ? kick * 0.24 * s : 0);
      out.rFootY = -0.04 * s - (!isLeftKick ? kick * 0.24 * s : 0);
    } else {
      // Counts 11-12: Double Jazz-Hands Shoulder Shimmy Finale!
      const shim = Math.sin(beat * Math.PI * 4);
      out.squatDrop = 0.05 * s;
      out.chestShiftX = shim * 0.045 * s;
      out.shTilt = shim * 0.065 * s;
      out.hipShiftX = -shim * 0.08 * s;
      out.lFootX = -0.22 * s;
      out.rFootX = 0.22 * s;
    }
    return true;
  }

  if (danceMove === 'griddy') {
    // 12-count Griddy: bouncy alternating heel-taps + rhythmic forward swagger!
    const beat = (timeSec * 3.25 + ph * 0.5) % 12;
    const step = Math.sin(beat * Math.PI);
    const hop = beatBounce(beat * Math.PI);
    out.bounceY = -hop * 0.105 * s;
    out.squatDrop = 0.08 * s + (1 - hop) * 0.04 * s;
    out.hipShiftX = step * 0.12 * s;
    out.chestShiftX = 0.065 * s - step * 0.03 * s;
    out.shTilt = -step * 0.055 * s;
    out.headNodY = hop * 0.03 * s;
    out.headTiltX = step * 0.04 * s;
    const tapL = Math.max(0, step);
    const tapR = Math.max(0, -step);
    out.lFootX = (-0.16 - tapL * 0.13) * s;
    out.rFootX = (0.16 + tapR * 0.13) * s;
    out.lFootY = -0.04 * s - tapL * 0.15 * s;
    out.rFootY = -0.04 * s - tapR * 0.15 * s;
    return true;
  }

  return false;
}

/**
 * Compute smooth, expressive arms, wrist flick angles & hand gesture codes for:
 *  - All 6 new iconic multi-beat sequence dances (`gangnam`, `thriller`, `vogue`, `renegade`, `charleston`, `griddy`)
 *  - Smoothstep elbow-lead upgraded `macarena` and `ymca` (replacing 1-frame snap jumps!)
 * Returns `true` if handled, populating `armPose` in-place.
 */
export function computeSequenceDanceArms(
  danceMove,
  isSideView,
  isBackView,
  timeSec,
  ph,
  seed,
  s,
  prof,
  shL,
  shLY,
  shR,
  shRY,
  chestShiftX,
  hipShiftX,
  waistY,
  hipY,
  headY,
  armPose
) {
  if (danceMove === 'gangnam') {
    const beat = (timeSec * 3.1 + ph * 0.5) % 16;
    const bounce = Math.sin(beat * Math.PI * 2) * 0.045 * s;
    if (beat < 8 || beat >= 14) {
      // Counts 1-8 & 15-16: Iconic Invisible Horse Reins — forearms crossed/stacked in front bouncing to the beat!
      const reinX = isSideView ? chestShiftX + 0.24 * s : chestShiftX;
      armPose.lx1 = shL - (isSideView ? -0.08 : 0.14) * s;
      armPose.ly1 = waistY - 0.02 * s + bounce * 0.5;
      armPose.lx2 = reinX + 0.04 * s;
      armPose.ly2 = waistY - 0.06 * s + bounce;
      armPose.rx1 = shR + (isSideView ? 0.04 : 0.14) * s;
      armPose.ry1 = waistY - 0.04 * s + bounce * 0.5;
      armPose.rx2 = reinX - 0.04 * s;
      armPose.ry2 = waistY - 0.09 * s + bounce;
      armPose.handL = 'fist';
      armPose.handR = 'fist';
      armPose.wristBendL = 0.15;
      armPose.wristBendR = -0.15;
      if (isBackView) { armPose.backL = true; armPose.backR = true; }
    } else {
      // Counts 9-14: High-energy Overhead Lasso Whip with fluid spinning wrist!
      const lassoAng = (beat - 8) * Math.PI * 2.5;
      const lx = Math.cos(lassoAng);
      const ly = Math.sin(lassoAng);
      // Left hand holds steady horse reins in front
      armPose.lx1 = shL - 0.12 * s;
      armPose.ly1 = waistY - 0.02 * s + bounce * 0.5;
      armPose.lx2 = chestShiftX + 0.02 * s;
      armPose.ly2 = waistY - 0.07 * s + bounce;
      // Right arm whips fast circular overhead lasso!
      armPose.rx1 = shR + 0.22 * s + lx * 0.08 * s;
      armPose.ry1 = headY - 0.08 * s + ly * 0.05 * s;
      armPose.rx2 = shR + 0.20 * s + lx * 0.19 * s;
      armPose.ry2 = headY - 0.30 * s + ly * 0.11 * s;
      armPose.handL = 'fist';
      armPose.handR = 'fist';
      armPose.wristBendL = 0.12;
      armPose.wristBendR = lx * 0.45;
      if (isBackView) armPose.backL = true;
    }
    return true;
  }

  if (danceMove === 'thriller') {
    const beat = (timeSec * 2.55 + ph * 0.45) % 16;
    evalSmoothSequenceArm(THRILLER_FRAMES, beat * 0.5, armPose, shL, shLY, shR, shRY, s, 0.48);
    // Subtle eerie zombie claw tremor!
    const trem = Math.sin(timeSec * 19 + ph) * 0.014 * s;
    armPose.lx2 += trem;
    armPose.rx2 -= trem;
    return true;
  }

  if (danceMove === 'vogue') {
    const beat = (timeSec * 2.7 + ph * 0.45) % 16;
    evalSmoothSequenceArm(VOGUE_FRAMES, beat * 0.5, armPose, shL, shLY, shR, shRY, s, 0.38);
    return true;
  }

  if (danceMove === 'renegade') {
    const beat = (timeSec * 3.0 + ph * 0.5) % 16;
    const st = evalSmoothSequenceArm(RENEGADE_FRAMES, beat * 0.5, armPose, shL, shLY, shR, shRY, s, 0.44);
    // Add hypnotic circular figure-8 wrist swirl during beat 3 (Figure-8 Roll)
    if (st.idx === 3) {
      const f8 = st.frac * Math.PI * 2;
      armPose.lx2 += Math.sin(f8) * 0.09 * s;
      armPose.ly2 += Math.sin(f8 * 2) * 0.05 * s;
      armPose.rx2 -= Math.sin(f8) * 0.09 * s;
      armPose.ry2 -= Math.sin(f8 * 2) * 0.05 * s;
    }
    return true;
  }

  if (danceMove === 'charleston') {
    const beat = (timeSec * 3.15 + ph * 0.5) % 12;
    if (beat < 6) {
      // Counts 1-6: Classic Criss-Cross Knee Slaps alternating open <-> crossed!
      const cross = 0.5 + 0.5 * Math.sin(beat * Math.PI);
      armPose.lx1 = shL - (0.20 - cross * 0.08) * s;
      armPose.ly1 = waistY + 0.04 * s;
      armPose.lx2 = hipShiftX + (-0.22 + cross * 0.40) * s;
      armPose.ly2 = hipY + 0.16 * s;
      armPose.rx1 = shR + (0.20 - cross * 0.08) * s;
      armPose.ry1 = waistY + 0.04 * s;
      armPose.rx2 = hipShiftX + (0.22 - cross * 0.40) * s;
      armPose.ry2 = hipY + 0.16 * s;
      armPose.handL = 'jazz';
      armPose.handR = 'jazz';
      armPose.wristBendL = (cross - 0.5) * 0.55;
      armPose.wristBendR = -(cross - 0.5) * 0.55;
      if (isBackView) { armPose.backL = true; armPose.backR = true; }
    } else if (beat < 10) {
      // Counts 7-10: Flapper Joyful Opposite Arm Swings with wide jazz hands!
      const sw = Math.sin((beat - 6) * Math.PI);
      armPose.lx1 = shL - 0.24 * s;
      armPose.ly1 = shLY - sw * 0.22 * s;
      armPose.lx2 = shL - 0.42 * s;
      armPose.ly2 = shLY - sw * 0.44 * s;
      armPose.rx1 = shR + 0.24 * s;
      armPose.ry1 = shRY + sw * 0.22 * s;
      armPose.rx2 = shR + 0.42 * s;
      armPose.ry2 = shRY + sw * 0.44 * s;
      armPose.handL = 'jazz';
      armPose.handR = 'jazz';
      armPose.wristBendL = -sw * 0.35;
      armPose.wristBendR = sw * 0.35;
    } else {
      // Counts 11-12: Double Twinkling Jazz Hands beside cheeks!
      const tw = Math.sin(beat * Math.PI * 6);
      armPose.lx1 = shL - 0.26 * s;
      armPose.ly1 = shLY - 0.06 * s;
      armPose.lx2 = shL - 0.28 * s + tw * 0.03 * s;
      armPose.ly2 = headY - 0.04 * s;
      armPose.rx1 = shR + 0.26 * s;
      armPose.ry1 = shRY - 0.06 * s;
      armPose.rx2 = shR + 0.28 * s - tw * 0.03 * s;
      armPose.ry2 = headY - 0.04 * s;
      armPose.handL = 'jazz';
      armPose.handR = 'jazz';
      armPose.wristBendL = tw * 0.42;
      armPose.wristBendR = -tw * 0.42;
    }
    return true;
  }

  if (danceMove === 'griddy') {
    const beat = (timeSec * 3.25 + ph * 0.5) % 12;
    if (beat >= 4 && beat < 8) {
      // Counts 5-8: Signature Griddy "B-Glasses" Eye-Frames!
      const bob = Math.sin(beat * Math.PI * 2) * 0.025 * s;
      armPose.lx1 = shL - 0.26 * s;
      armPose.ly1 = shLY - 0.04 * s + bob;
      armPose.lx2 = chestShiftX - 0.08 * s;
      armPose.ly2 = headY + 0.01 * s + bob;
      armPose.rx1 = shR + 0.26 * s;
      armPose.ry1 = shRY - 0.04 * s + bob;
      armPose.rx2 = chestShiftX + 0.08 * s;
      armPose.ry2 = headY + 0.01 * s + bob;
      armPose.handL = 'peace';
      armPose.handR = 'peace';
      armPose.wristBendL = 0.28;
      armPose.wristBendR = -0.28;
      if (isBackView) { armPose.backL = true; armPose.backR = true; }
    } else {
      // Counts 1-4 & 9-12: Iconic Rhythmic Double-Arm Griddy Swings (diagonal bent-elbow pump -> wide high celebration throw!)
      const sw = Math.sin(beat * Math.PI);
      const swAlt = Math.cos(beat * Math.PI);
      const wide = beat >= 8 ? 1.32 : 1.05;
      armPose.lx1 = shL - (isSideView ? -0.10 : (0.20 + Math.abs(sw) * 0.08)) * s + sw * 0.08 * s;
      armPose.ly1 = waistY - 0.02 * s - sw * 0.16 * wide * s;
      armPose.lx2 = shL - (isSideView ? -0.26 : (0.14 + (beat >= 8 ? 0.18 : 0.04))) * s + sw * 0.22 * wide * s;
      armPose.ly2 = waistY + 0.06 * s - sw * 0.34 * wide * s;
      armPose.rx1 = shR + (isSideView ? -0.06 : (0.20 + Math.abs(sw) * 0.08)) * s + sw * 0.08 * s;
      armPose.ry1 = waistY - 0.02 * s - sw * 0.16 * wide * s;
      armPose.rx2 = shR + (isSideView ? 0.16 : (0.14 + (beat >= 8 ? 0.18 : 0.04))) * s + sw * 0.22 * wide * s;
      armPose.ry2 = waistY + 0.06 * s - sw * 0.34 * wide * s;
      armPose.handL = beat >= 8 ? 'jazz' : 'fist';
      armPose.handR = beat >= 8 ? 'jazz' : 'fist';
      armPose.wristBendL = -sw * 0.42 + swAlt * 0.12;
      armPose.wristBendR = -sw * 0.42 - swAlt * 0.12;
    }
    return true;
  }

  if (danceMove === 'macarena') {
    const beat = timeSec * 2.5 + seed;
    const st = evalSmoothSequenceArm(MACARENA_FRAMES, beat, armPose, shL, shLY, shR, shRY, s, 0.56);
    if (isBackView && st.idx <= 3) {
      armPose.backL = true;
      armPose.backR = true;
    }
    return true;
  }

  if (danceMove === 'ymca') {
    const beat = timeSec * 2.1 + seed;
    evalSmoothSequenceArm(YMCA_FRAMES, beat, armPose, shL, shLY, shR, shRY, s, 0.52);
    return true;
  }

  return false;
}

/**
 * Assign expressive default hand gestures & rhythmic wrist flicks for all 16 classic/viral dances
 * that compute their arm vectors in `topsidePeopleRenderer.js`.
 */
export function assignClassicDanceHandStyle(danceMove, timeSec, ph, armPose) {
  const sw = Math.sin(timeSec * 5.2 + ph);
  const fastSw = Math.sin(timeSec * 9.0 + ph);
  if (danceMove === 'kpop-hip-sway') {
    armPose.handL = 'graceful';
    armPose.handR = 'graceful';
    armPose.wristBendL = sw * 0.32;
    armPose.wristBendR = -sw * 0.42;
  } else if (danceMove === 'kpop-point') {
    const alt = Math.sin(timeSec * 4.8 + ph) >= 0;
    armPose.handL = alt ? 'graceful' : 'point';
    armPose.handR = alt ? 'point' : 'graceful';
    armPose.wristBendL = alt ? -0.22 : fastSw * 0.25;
    armPose.wristBendR = alt ? fastSw * 0.25 : 0.22;
  } else if (danceMove === 'tiktok-wave') {
    armPose.handL = 'graceful';
    armPose.handR = 'graceful';
    armPose.wristBendL = Math.cos(timeSec * 4.2 + ph) * 0.44;
    armPose.wristBendR = -Math.cos(timeSec * 4.2 + ph) * 0.44;
  } else if (danceMove === 'tiktok-hip-dip') {
    armPose.handL = 'jazz';
    armPose.handR = 'jazz';
    armPose.wristBendL = sw * 0.36;
    armPose.wristBendR = -sw * 0.36;
  } else if (danceMove === 'disco') {
    armPose.handL = 'graceful';
    armPose.handR = 'point';
    armPose.wristBendL = -0.24;
    armPose.wristBendR = Math.sin(timeSec * 5.6 + ph) * 0.22;
  } else if (danceMove === 'salsa') {
    armPose.handL = 'graceful';
    armPose.handR = 'graceful';
    armPose.wristBendL = Math.cos(timeSec * 5.6 + ph) * 0.42;
    armPose.wristBendR = -Math.sin(timeSec * 5.6 + ph) * 0.38;
  } else if (danceMove === 'hula') {
    // Classic flowing Hawaiian wave hands — continuous sinusoidal wrist undulation!
    armPose.handL = 'graceful';
    armPose.handR = 'graceful';
    armPose.wristBendL = Math.sin(timeSec * 7.6 + ph - 0.5) * 0.48;
    armPose.wristBendR = Math.sin(timeSec * 7.6 + ph - 0.9) * 0.48;
  } else if (danceMove === 'body-roll') {
    armPose.handL = 'graceful';
    armPose.handR = 'graceful';
    armPose.wristBendL = Math.cos(timeSec * 5.0 + ph - 0.6) * 0.44;
    armPose.wristBendR = -Math.cos(timeSec * 5.0 + ph - 0.6) * 0.44;
  } else if (danceMove === 'air-guitar') {
    armPose.handL = 'rock';
    armPose.handR = 'rock';
    armPose.wristBendL = 0.16;
    armPose.wristBendR = Math.sin(timeSec * 14.5 + ph) * 0.38;
  } else if (danceMove === 'robot') {
    armPose.handL = 'flat';
    armPose.handR = 'flat';
    armPose.wristBendL = 0;
    armPose.wristBendR = 0;
  } else if (danceMove === 'dab') {
    armPose.handL = 'flat';
    armPose.handR = 'flat';
    armPose.wristBendL = 0.14;
    armPose.wristBendR = -0.10;
  } else if (danceMove === 'moonwalk') {
    armPose.handL = 'graceful';
    armPose.handR = 'flat';
    armPose.wristBendL = -0.22;
    armPose.wristBendR = 0.25;
  } else if (danceMove === 'floss' || danceMove === 'running-man' || danceMove === 'shuffle') {
    armPose.handL = 'fist';
    armPose.handR = 'fist';
    armPose.wristBendL = 0;
    armPose.wristBendR = 0;
  } else {
    armPose.handL = 'graceful';
    armPose.handR = 'graceful';
    armPose.wristBendL = sw * 0.20;
    armPose.wristBendR = -sw * 0.20;
  }
}

/**
 * Draw an articulated wrist + expressive anatomical hand with gesture silhouettes & soft motion trail!
 * Zero heap allocations; gracefully simplifies at tiny background scales (`s < 15`).
 */
export function drawExpressiveHand(
  ctx,
  hx,
  hy,
  fdx,
  fdy,
  fLen,
  armW,
  s,
  handCol,
  gesture = 'graceful',
  wristAngleOffset = 0,
  sideSign = 1,
  trailX = hx,
  trailY = hy,
  handSpeed = 0
) {
  const baseAng = Math.atan2(fdy, fdx);
  const flex = clamp(wristAngleOffset, -0.68, 0.68);
  const ang = baseAng + flex;
  const handLen = armW * 0.66 * s;
  const handWid = armW * 0.34 * s;

  // Subtle curved hand-drawn "smear arc" crescent on fast fluid hand whips & 360° spins (v324)!
  if (s >= 20 && handSpeed > 1.85 && gesture !== 'relaxed') {
    const tdx = hx - trailX;
    const tdy = hy - trailY;
    const tDist = Math.hypot(tdx, tdy);
    if (tDist > 1.6 && tDist < s * 0.68) {
      const tipX = hx + Math.cos(ang) * handLen * 0.72;
      const tipY = hy + Math.sin(ang) * handLen * 0.72;
      const midX = (trailX + tipX) * 0.5 - tdy * 0.16;
      const midY = (trailY + tipY) * 0.5 + tdx * 0.16;
      const nx = -tdy / tDist;
      const ny = tdx / tDist;
      const wSmear = Math.min(handWid * 1.45, Math.max(1.8, handWid * (0.75 + Math.min(1, handSpeed * 0.18))));
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(trailX, trailY);
      ctx.quadraticCurveTo(midX + nx * wSmear, midY + ny * wSmear, tipX, tipY);
      ctx.quadraticCurveTo(midX - nx * wSmear * 0.35, midY - ny * wSmear * 0.35, trailX, trailY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Lightweight fallback for distant tiny crowd silhouettes
  if (s < 15) {
    ctx.fillStyle = handCol;
    ctx.beginPath();
    ctx.ellipse(hx + Math.cos(ang) * handLen * 0.45, hy + Math.sin(ang) * handLen * 0.45, handLen, handWid, ang, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  ctx.fillStyle = handCol;
  ctx.strokeStyle = handCol;
  ctx.lineCap = 'round';

  const thumbDir = sideSign >= 0 ? -1 : 1;
  const pLen = handLen * 0.58;
  const pWid = handWid * 0.96;

  if (gesture === 'fist') {
    // Compact clenched fist + wrapped side thumb
    ctx.beginPath();
    ctx.ellipse(pLen * 0.62, 0, pLen * 0.88, pWid * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(pLen * 0.46, thumbDir * pWid * 0.82, pLen * 0.44, pWid * 0.42, thumbDir * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (gesture === 'point') {
    // Compact curled palm + crisp extended index finger + side thumb!
    ctx.beginPath();
    ctx.ellipse(pLen * 0.54, thumbDir * -0.10 * pWid, pLen * 0.78, pWid * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, pWid * 0.64);
    ctx.beginPath();
    ctx.moveTo(pLen * 0.72, thumbDir * pWid * 0.25);
    ctx.lineTo(handLen * 1.62, thumbDir * pWid * 0.18);
    ctx.stroke();
    // Side thumb
    ctx.lineWidth = Math.max(1.1, pWid * 0.56);
    ctx.beginPath();
    ctx.moveTo(pLen * 0.25, thumbDir * pWid * 0.55);
    ctx.lineTo(pLen * 0.85, thumbDir * pWid * 1.18);
    ctx.stroke();
  } else if (gesture === 'peace') {
    // Crisp V-sign peace / Griddy B-glasses dual fingers!
    ctx.beginPath();
    ctx.ellipse(pLen * 0.52, 0, pLen * 0.76, pWid * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.15, pWid * 0.56);
    ctx.beginPath();
    ctx.moveTo(pLen * 0.65, -pWid * 0.18);
    ctx.lineTo(handLen * 1.54, -pWid * 0.96);
    ctx.moveTo(pLen * 0.65, pWid * 0.18);
    ctx.lineTo(handLen * 1.54, pWid * 0.96);
    ctx.stroke();
  } else if (gesture === 'rock') {
    // Rock-on devil horns (index + pinky extended, thumb out)!
    ctx.beginPath();
    ctx.ellipse(pLen * 0.52, 0, pLen * 0.78, pWid * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.15, pWid * 0.54);
    ctx.beginPath();
    ctx.moveTo(pLen * 0.65, -pWid * 0.45);
    ctx.lineTo(handLen * 1.52, -pWid * 1.18);
    ctx.moveTo(pLen * 0.65, pWid * 0.45);
    ctx.lineTo(handLen * 1.48, pWid * 1.14);
    ctx.moveTo(pLen * 0.28, thumbDir * pWid * 0.55);
    ctx.lineTo(pLen * 0.96, thumbDir * pWid * 1.32);
    ctx.stroke();
  } else if (gesture === 'jazz') {
    // Wide radiant 5-finger splayed jazz hand!
    ctx.beginPath();
    ctx.ellipse(pLen * 0.54, 0, pLen * 0.74, pWid * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.0, pWid * 0.46);
    ctx.beginPath();
    for (let f = -2; f <= 2; f++) {
      const spread = f * 0.34;
      const fLenK = f === 0 ? 1.54 : (Math.abs(f) === 1 ? 1.42 : 1.16);
      ctx.moveTo(pLen * 0.55, f * pWid * 0.22);
      ctx.lineTo(Math.cos(spread) * handLen * fLenK, Math.sin(spread) * handLen * fLenK);
    }
    ctx.stroke();
  } else if (gesture === 'claw') {
    // Iconic hooked zombie Thriller claw hand!
    ctx.beginPath();
    ctx.ellipse(pLen * 0.52, 0, pLen * 0.74, pWid * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.05, pWid * 0.48);
    ctx.beginPath();
    for (let f = -1; f <= 1; f++) {
      const fy = f * pWid * 0.56;
      ctx.moveTo(pLen * 0.66, fy);
      ctx.quadraticCurveTo(handLen * 1.24, fy - thumbDir * pWid * 0.28, handLen * 1.46, fy + thumbDir * pWid * 0.86);
    }
    ctx.stroke();
  } else if (gesture === 'flat') {
    // Razor-sharp Vogue / Robot straight blade hand with crisp tapered tip
    ctx.beginPath();
    ctx.moveTo(0, -pWid * 0.78);
    ctx.lineTo(handLen * 1.26, -pWid * 0.64);
    ctx.quadraticCurveTo(handLen * 1.54, 0, handLen * 1.26, pWid * 0.64);
    ctx.lineTo(0, pWid * 0.78);
    ctx.closePath();
    ctx.fill();
  } else if (gesture === 'relaxed') {
    // Soft anatomical resting hand with gentle thumb
    ctx.beginPath();
    ctx.ellipse(handLen * 0.52, 0, handLen * 0.78, pWid * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(pLen * 0.45, thumbDir * pWid * 0.76, pLen * 0.46, pWid * 0.34, thumbDir * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 'graceful': Expressive silky dancer hand — contoured palm, gently curved tapered fingers & airy thumb!
    ctx.beginPath();
    ctx.ellipse(pLen * 0.54, 0, pLen * 0.78, pWid * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.0, pWid * 0.48);
    ctx.beginPath();
    // 3 graceful slightly fanned dancer fingers (index, middle, pinky curve)
    ctx.moveTo(pLen * 0.68, -pWid * 0.36);
    ctx.quadraticCurveTo(handLen * 1.15, -pWid * 0.52, handLen * 1.48, -pWid * 0.34);
    ctx.moveTo(pLen * 0.72, 0);
    ctx.quadraticCurveTo(handLen * 1.22, -pWid * 0.08, handLen * 1.56, 0.06 * pWid);
    ctx.moveTo(pLen * 0.66, pWid * 0.36);
    ctx.quadraticCurveTo(handLen * 1.08, pWid * 0.48, handLen * 1.36, pWid * 0.56);
    // Airy relaxed thumb
    ctx.moveTo(pLen * 0.30, thumbDir * pWid * 0.52);
    ctx.lineTo(pLen * 0.96, thumbDir * pWid * 1.16);
    ctx.stroke();
  }

  ctx.restore();
}


// ============================================================================
// v324: CONTINUOUS 2.5D YAW ENGINE, 3D LIMB PROJECTION, FORESHORTENING,
//       LIVE2D FACE PARALLAX, FLOOR-PLANE SHADOWS & SPIN STUNTS
// ============================================================================

const TWO_PI = Math.PI * 2;

function easeInOutCubic(u) {
  const t = clamp(u, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Resolve continuous 2.5D character yaw angle (`yawRad` in [0, 2π)), seamless 3-view handoff
 * (`front` <-> `3/4` <-> `side` <-> `back-3/4` <-> `back`), horizontal cosine foreshortening,
 * Live2D-style face parallax (`faceYawSin`), and live mid-dance 360° spins!
 * Writes into caller-supplied zero-allocation `out` object.
 */
export function resolveDance25DState(danceMove, role, baseView, explicitYawRad, spinElapsedSec, timeSec, ph, seed, out) {
  const isDance = role === 'party-dance';
  let yaw = 0;
  let isSpinning = false;
  let hasActive25D = false;

  if (Number.isFinite(explicitYawRad)) {
    // Explicit 360° Turntable or Victory Stage heading angle!
    yaw = explicitYawRad;
    hasActive25D = true;
  } else {
    // Base orientation from resolved 3-view angle
    yaw = baseView === 'back' ? Math.PI : baseView === 'side' ? Math.PI * 0.5 : 0;
  }

  // Add authentic choreography 2.5D twist & mid-dance 360° spins when dancing (and not hard-locked in portrait!)
  if (isDance && !Number.isFinite(explicitYawRad)) {
    if (danceMove === 'salsa') {
      // Smooth 360° Salsa pirouette turn on beats 6..8 of every 8-count + rhythmic ±24° hip turn!
      const b = ((timeSec * 1.45 + ph * 0.25) % 8 + 8) % 8;
      if (b >= 6.0) {
        yaw += easeInOutCubic((b - 6.0) / 1.85) * TWO_PI;
        isSpinning = true;
      } else {
        yaw += Math.sin(timeSec * 2.8 + ph) * 0.42;
      }
      hasActive25D = true;
    } else if (danceMove === 'moonwalk') {
      // Classic MJ smooth 360° spin-and-pose every 8 counts!
      const b = ((timeSec * 1.35 + ph * 0.22) % 8 + 8) % 8;
      if (b >= 6.3) {
        yaw += easeInOutCubic((b - 6.3) / 1.55) * TWO_PI;
        isSpinning = true;
      }
      hasActive25D = true;
    } else if (danceMove === 'macarena') {
      // Authentic 90° quarter-turn jump on the hop step (step 5 of 6)!
      const rawStep = timeSec * 2.5 + seed;
      const cycleIdx = Math.floor(rawStep / 6);
      const stepInCycle = ((rawStep % 6) + 6) % 6;
      const turnFrac = stepInCycle >= 5 ? easeInOutCubic(clamp((stepInCycle - 5) / 0.72, 0, 1)) : 0;
      yaw = (cycleIdx + turnFrac) * (Math.PI * 0.5);
      isSpinning = stepInCycle >= 5 && stepInCycle < 5.75;
      hasActive25D = true;
    } else if (danceMove === 'vogue') {
      // Crisp Ballroom 3/4 runway pivots + sharp 360° runway spin on beat 7!
      const b = ((timeSec * 1.35 + ph * 0.22) % 8 + 8) % 8;
      if (b >= 6.8) {
        yaw += easeInOutCubic((b - 6.8) / 1.05) * TWO_PI;
        isSpinning = true;
      } else {
        yaw += Math.sin(b * Math.PI * 0.5) * 0.62;
      }
      hasActive25D = true;
    } else if (danceMove === 'kpop-hip-sway' || danceMove === 'kpop-point' || danceMove === 'renegade' || danceMove === 'tiktok-hip-dip') {
      // Expressive Live2D 3/4 face & shoulder counter-turn (±30°)
      yaw += Math.sin(timeSec * 2.4 + ph) * 0.52;
      hasActive25D = true;
    } else if (danceMove === 'gangnam' || danceMove === 'thriller' || danceMove === 'charleston' || danceMove === 'griddy' || danceMove === 'disco' || danceMove === 'hula') {
      // Lively rhythmic ±22° 3/4 angle sway so every dance shows volumetric depth!
      yaw += Math.sin(timeSec * 2.1 + ph) * 0.38;
      hasActive25D = true;
    }
  } else if (isDance && Number.isFinite(explicitYawRad)) {
    // Subtle organic breathing twist on top of explicit Turntable / Stage yaw
    yaw += Math.sin(timeSec * 2.4 + ph) * 0.14;
  }

  // Optional player-triggered 360° Spin Stunt overlay (`0.78s` silky pirouette!)
  if (Number.isFinite(spinElapsedSec) && spinElapsedSec >= 0 && spinElapsedSec < 0.78) {
    yaw += easeInOutCubic(spinElapsedSec / 0.78) * TWO_PI;
    isSpinning = true;
    hasActive25D = true;
  }

  // Normalize yaw into [0, 2π)
  const normYaw = ((yaw % TWO_PI) + TWO_PI) % TWO_PI;
  const cosY = Math.cos(normYaw);
  const sinY = Math.sin(normYaw);

  // Seamless 3-view bridge: front (cosY >= 0.42), back (cosY <= -0.42), side (|cosY| < 0.42)
  let resolvedView = baseView;
  let sideFlip = 1;
  if (hasActive25D) {
    if (cosY >= 0.42) {
      resolvedView = 'front';
    } else if (cosY <= -0.42) {
      resolvedView = 'back';
    } else {
      resolvedView = 'side';
      sideFlip = sinY >= 0 ? 1 : -1;
    }
  }

  // Smooth horizontal torso/shoulder cosine foreshortening in 3/4 angles (never flattens below 0.78!)
  const bodyWidthScale = resolvedView === 'side' ? 1.0 : clamp(0.76 + 0.24 * Math.abs(cosY), 0.76, 1.0);
  // Live2D cylindrical face parallax (only in front 3/4 angles)
  const faceYawSin = resolvedView === 'front' ? clamp(sinY, -0.82, 0.82) : 0;

  out.yawRad = normYaw;
  out.cosYaw = cosY;
  out.sinYaw = sinY;
  out.resolvedView = resolvedView;
  out.sideFlip = sideFlip;
  out.bodyWidthScale = bodyWidthScale;
  out.faceYawSin = faceYawSin;
  out.isSpinning = isSpinning;
  out.hasActive25D = hasActive25D;
  return out;
}

/**
 * Project character-local 3D arm & foot depth (`z`) through live 2.5D yaw ->
 * perspective hand scaling (+18% reaching forward / -13% swinging back),
 * dynamic depth shading (`shadeL/R`), automatic pass-1 Z-order switching, and
 * 3D floor-plane perspective foot drop! Zero heap allocations.
 */
export function compute3DDepthProjection(danceMove, role, yawState, timeSec, ph, s, armPose, footDepthOut) {
  const isDance = role === 'party-dance';
  const cosY = yawState.cosYaw;
  const sinY = yawState.sinYaw;

  // Character-local forward/back depth `z` in [-0.55 .. +0.55] (+z = forward in front of chest)
  let lz = 0.08;
  let rz = 0.08;
  let lFootZ = 0;
  let rFootZ = 0;

  if (isDance) {
    if (danceMove === 'thriller') {
      // Zombie claws jut unmistakably forward into camera space!
      const sw = Math.sin(timeSec * 2.55 + ph);
      lz = 0.44 + sw * 0.10;
      rz = 0.44 - sw * 0.10;
      lFootZ = sw * 0.24;
      rFootZ = -sw * 0.24;
    } else if (danceMove === 'griddy') {
      // Iconic alternating forward-back double-arm swing & heel-tap stride!
      const beat = (timeSec * 3.25 + ph * 0.5) % 12;
      if (beat >= 4 && beat < 8) {
        lz = 0.46; rz = 0.46; // B-Glasses held crisp in front of eyes!
      } else {
        const sw = Math.sin(beat * Math.PI);
        lz = sw * 0.44;
        rz = sw * 0.44;
      }
      const step = Math.sin(beat * Math.PI);
      lFootZ = step * 0.34;
      rFootZ = -step * 0.34;
    } else if (danceMove === 'gangnam') {
      const beat = (timeSec * 3.1 + ph * 0.5) % 16;
      lz = 0.40;
      rz = (beat >= 8 && beat < 14) ? Math.sin((beat - 8) * Math.PI * 2.5) * 0.42 : 0.44;
      const g = Math.sin(beat * Math.PI);
      lFootZ = g * 0.20;
      rFootZ = -g * 0.20;
    } else if (danceMove === 'renegade') {
      const beat = (timeSec * 3.0 + ph * 0.5) % 16;
      const poseIdx = Math.floor(beat * 0.5);
      lz = (poseIdx === 2 || poseIdx === 1) ? 0.46 : 0.22;
      rz = (poseIdx === 2 || poseIdx === 6) ? 0.48 : 0.22;
      lFootZ = Math.sin(beat * Math.PI * 0.5) * 0.16;
      rFootZ = -lFootZ;
    } else if (danceMove === 'vogue') {
      const sw = Math.sin(timeSec * 2.7 + ph);
      lz = 0.34 + sw * 0.16;
      rz = 0.34 - sw * 0.16;
      lFootZ = sw * 0.28;
      rFootZ = -sw * 0.28;
    } else if (danceMove === 'charleston') {
      const beat = (timeSec * 3.15 + ph * 0.5) % 12;
      const sw = Math.sin(beat * Math.PI);
      lz = 0.26 + sw * 0.22;
      rz = 0.26 - sw * 0.22;
      lFootZ = sw * 0.38;
      rFootZ = -sw * 0.38;
    } else if (danceMove === 'running-man' || danceMove === 'moonwalk' || danceMove === 'shuffle') {
      const stride = Math.sin(timeSec * (danceMove === 'moonwalk' ? 4.2 : 7.4) + ph);
      lz = -stride * 0.36;
      rz = stride * 0.36;
      lFootZ = stride * 0.42;
      rFootZ = -stride * 0.42;
    } else if (danceMove === 'disco' || danceMove === 'kpop-point') {
      const up = Math.sin(timeSec * 5.2 + ph);
      lz = -0.10;
      rz = 0.24 + Math.max(0, up) * 0.26;
      lFootZ = up * 0.15;
      rFootZ = -up * 0.15;
    } else if (danceMove === 'salsa' || danceMove === 'hula' || danceMove === 'kpop-hip-sway') {
      const sw = Math.sin(timeSec * 4.4 + ph);
      lz = 0.16 + sw * 0.24;
      rz = 0.16 - sw * 0.24;
      lFootZ = sw * 0.26;
      rFootZ = -sw * 0.26;
    } else if (danceMove === 'floss') {
      const sw = Math.sin(timeSec * 8.2 + ph);
      lz = sw > 0 ? 0.34 : -0.34;
      rz = sw > 0 ? -0.34 : 0.34;
    } else {
      const sw = Math.sin(timeSec * 4.6 + ph);
      lz = 0.14 + sw * 0.18;
      rz = 0.14 - sw * 0.18;
      lFootZ = sw * 0.14;
      rFootZ = -sw * 0.14;
    }
  }

  // Rotate shoulder/hand local depth into camera space Z (`+` = toward camera, `-` = behind torso)
  const shLocalX = 0.22;
  const zCamL = (-shLocalX * sinY) + (lz * cosY);
  const zCamR = (shLocalX * sinY) + (rz * cosY);
  const footZCamL = (-0.18 * sinY) + (lFootZ * cosY);
  const footZCamR = (0.18 * sinY) + (rFootZ * cosY);

  // Subtle horizontal 3D depth parallax shift on hands when turning through 3/4 angles!
  if (isDance && yawState.resolvedView !== 'side') {
    const depthShiftL = lz * sinY * 0.18 * s;
    const depthShiftR = rz * sinY * 0.18 * s;
    armPose.lx2 += depthShiftL;
    armPose.lx1 += depthShiftL * 0.45;
    armPose.rx2 += depthShiftR;
    armPose.rx1 += depthShiftR * 0.45;
  }

  // Perspective foreshortening scale & warm depth shading
  armPose.zCamL = zCamL;
  armPose.zCamR = zCamR;
  armPose.scaleL = clamp(1 + zCamL * 0.34, 0.85, 1.24);
  armPose.scaleR = clamp(1 + zCamR * 0.34, 0.85, 1.24);
  armPose.shadeL = zCamL < -0.15;
  armPose.shadeR = zCamR < -0.15;

  // Dynamic Z-order flip during 360° spins & deep back-swings
  if (yawState.hasActive25D && yawState.resolvedView !== 'side') {
    if (zCamL < -0.22) armPose.backL = true;
    else if (zCamL > 0.18 && danceMove !== 'floss') armPose.backL = false;
    if (zCamR < -0.22) armPose.backR = true;
    else if (zCamR > 0.18 && danceMove !== 'floss') armPose.backR = false;
  }

  // Boost smear arc visibility during 360° spins!
  if (yawState.isSpinning) {
    armPose.speedL = Math.max(armPose.speedL || 0, 3.2);
    armPose.speedR = Math.max(armPose.speedR || 0, 3.2);
  }

  footDepthOut.lFootZ = footZCamL;
  footDepthOut.rFootZ = footZCamR;
  footDepthOut.lDropY = isDance ? clamp(footZCamL * 0.055 * s, -0.032 * s, 0.035 * s) : 0;
  footDepthOut.rDropY = isDance ? clamp(footZCamR * 0.055 * s, -0.032 * s, 0.035 * s) : 0;
  footDepthOut.rearIsRight = footZCamR < footZCamL - 0.06;
  return footDepthOut;
}

/**
 * Render articulated 2.5D per-foot floor contact shadows, swirling 360° pirouette rings,
 * and subtle downbeat foot-tap dust/sparkle puffs on crisp dance landings (v324)!
 */
export function draw25DFloorShadowsAndPuffs(ctx, lFootX, lFootY, rFootX, rFootY, lFootZ, rFootZ, bounceY, s, timeSec, isDance, isSpinning) {
  const groundY = 0.02 * s;
  const lLift = Math.max(0, -(lFootY + 0.04 * s));
  const rLift = Math.max(0, -(rFootY + 0.04 * s));
  const lScale = clamp(1 - lLift / (0.38 * s), 0.35, 1.08);
  const rScale = clamp(1 - rLift / (0.38 * s), 0.35, 1.08);
  const lAlpha = clamp(0.32 * lScale, 0.10, 0.36);
  const rAlpha = clamp(0.32 * rScale, 0.10, 0.36);

  // Soft ambient body shadow beneath center of gravity
  const airFactor = clamp(1 + bounceY / (0.48 * s), 0.58, 1.04);
  ctx.fillStyle = 'rgba(6, 16, 26, 0.18)';
  ctx.beginPath();
  ctx.ellipse((lFootX + rFootX) * 0.5, groundY, 0.34 * airFactor * s, 0.072 * airFactor * s, 0, 0, TWO_PI);
  ctx.fill();

  // Articulated per-foot ground contact shadows projected onto tilted 3D deck plane!
  ctx.fillStyle = `rgba(6, 16, 26, ${lAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(lFootX, groundY + clamp(lFootZ * 0.045 * s, -0.025 * s, 0.025 * s), 0.145 * lScale * s, 0.038 * lScale * s, 0, 0, TWO_PI);
  ctx.fill();

  ctx.fillStyle = `rgba(6, 16, 26, ${rAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(rFootX, groundY + clamp(rFootZ * 0.045 * s, -0.025 * s, 0.025 * s), 0.145 * rScale * s, 0.038 * rScale * s, 0, 0, TWO_PI);
  ctx.fill();

  // Swirling luminous pirouette floor ring during 360° spins!
  if (isSpinning && s >= 18) {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = Math.max(1.4, 0.036 * s);
    const spinA = timeSec * 11;
    ctx.beginPath();
    ctx.ellipse((lFootX + rFootX) * 0.5, groundY, 0.42 * s, 0.095 * s, 0, spinA, spinA + Math.PI * 1.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.beginPath();
    ctx.ellipse((lFootX + rFootX) * 0.5, groundY, 0.34 * s, 0.075 * s, 0, spinA + Math.PI, spinA + Math.PI * 2.1);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle downbeat foot-tap sparkle puffs on crisp dance contacts!
  if (isDance && s >= 24) {
    const beatF = (timeSec * 3.1) % 1;
    if (beatF < 0.28) {
      const u = beatF / 0.28;
      const a = (1 - u) * 0.36;
      const tapX = (Math.floor(timeSec * 3.1) & 1) === 0 ? lFootX : rFootX;
      ctx.fillStyle = `rgba(224, 242, 254, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tapX - (0.08 + u * 0.10) * s, groundY - u * 0.05 * s, (0.034 * (1 - u * 0.4)) * s, 0, TWO_PI);
      ctx.arc(tapX + (0.08 + u * 0.10) * s, groundY - u * 0.05 * s, (0.030 * (1 - u * 0.4)) * s, 0, TWO_PI);
      ctx.fill();
    }
  }
}

/**
 * Draw a soft translucent limb-on-torso cast shadow strip when a foreground arm sweeps
 * across the front of the chest (v324 volumetric 3D depth separation!).
 */
export function drawArmTorsoCastShadow(ctx, sx, sy, ex, ey, hx, hy, chestShiftX, shoulderY, hipY, prof, s, zCam) {
  if (s < 20 || zCam <= 0.05) return;
  const maxSpan = prof.sh * 1.15 * s;
  if (Math.abs(hx - chestShiftX) > maxSpan && Math.abs(ex - chestShiftX) > maxSpan) return;
  if (hy < shoulderY - 0.04 * s || hy > hipY + 0.14 * s) return;
  ctx.save();
  ctx.strokeStyle = `rgba(15, 23, 42, ${clamp(0.08 + zCam * 0.12, 0.08, 0.16).toFixed(3)})`;
  ctx.lineWidth = Math.max(2.0, prof.arm * 0.72 * s);
  ctx.lineCap = 'round';
  const off = 0.032 * s;
  ctx.beginPath();
  ctx.moveTo(ex, ey + off);
  ctx.lineTo(hx, hy + off);
  ctx.stroke();
  ctx.restore();
}
