/**
 * Unified Avatar-in-Water Renderer, Hydrodynamic Jiggle Physics, Gear-Compatible
 * Dances & Mid-Dive Underwater Water Dances (v327).
 *
 * Merges the player's custom Avatar (body type, skin tone, face, hair, swimwear)
 * seamlessly with equipped Dive Gear (tank, mask/visor, fins, harness, harpoon)
 * BOTH underwater and topside, driven by real 2nd-order buoyant spring-mass
 * jiggle physics and 8 signature zero-G underwater Water Dances.
 */

import { buildTopsideSpecFromAvatar } from '../playerAvatar.js';
import { drawTopsidePerson } from './topsidePeopleRenderer.js';

export const WATER_DANCE_CATALOG = Object.freeze([
  Object.freeze({ id: 'aqua-twirl', label: 'Aqua Twirl', icon: '🌀', topsideMove: 'charleston', spinSpeed: 1.55, jiggleBoost: 1.35, bubbleRate: 1.4 }),
  Object.freeze({ id: 'mermaid-wave', label: 'Mermaid Wave', icon: '🧜‍♀️', topsideMove: 'salsa', spinSpeed: 0.45, jiggleBoost: 1.55, bubbleRate: 1.2 }),
  Object.freeze({ id: 'zero-g-twerk', label: 'Zero-G Twerk', icon: '🍑', topsideMove: 'twerk', spinSpeed: 0.35, jiggleBoost: 1.95, bubbleRate: 1.5 }),
  Object.freeze({ id: 'synchro-star', label: 'Synchro Star', icon: '✨', topsideMove: 'vogue', spinSpeed: 0.85, jiggleBoost: 1.25, bubbleRate: 1.3 }),
  Object.freeze({ id: 'bubble-disco', label: 'Bubble Disco', icon: '🪩', topsideMove: 'disco', spinSpeed: 0.65, jiggleBoost: 1.45, bubbleRate: 1.5 }),
  Object.freeze({ id: 'moonwalk-glide', label: 'Abyss Glide', icon: '🌙', topsideMove: 'moonwalk', spinSpeed: 0.30, jiggleBoost: 1.15, bubbleRate: 1.1 }),
  Object.freeze({ id: 'vogue-current', label: 'Current Vogue', icon: '👑', topsideMove: 'renegade', spinSpeed: 0.55, jiggleBoost: 1.30, bubbleRate: 1.2 }),
  Object.freeze({ id: 'shaka-groove', label: 'Reef Groove', icon: '🤙', topsideMove: 'gangnam', spinSpeed: 0.72, jiggleBoost: 1.50, bubbleRate: 1.4 }),
]);

const WATER_DANCE_BY_ID = new Map(WATER_DANCE_CATALOG.map((d) => [d.id, d]));

export function getWaterDanceMeta(moveId) {
  return (moveId && WATER_DANCE_BY_ID.get(moveId)) || WATER_DANCE_CATALOG[0];
}

export function createWaterJiggleState() {
  return {
    bustL: 0,
    bustLv: 0,
    bustR: 0,
    bustRv: 0,
    gluteL: 0,
    gluteLv: 0,
    gluteR: 0,
    gluteRv: 0,
    hairSway: 0,
    hairSwayV: 0,
    prevVx: 0,
    prevVy: 0,
    prevAngle: 0,
    buoyPhase: 0,
  };
}

/**
 * 2nd-order damped hydrodynamic spring-mass solver for underwater Avatar jiggle physics.
 * Responds organically to swim acceleration, fin-kick impulses, turns, harpoon recoil,
 * upward buoyancy float, and Water Dance rhythmic grooves!
 */
export function stepWaterJigglePhysics(jiggle, diver, dt, timeSec = 0, { waterDance = null, recoilImpulse = 0 } = {}) {
  if (!jiggle || !diver || !(dt > 0)) return jiggle;
  const stepDt = Math.min(0.05, dt);
  const vx = Number(diver.vx) || 0;
  const vy = Number(diver.vy) || 0;
  const ang = Number(diver.angle) || 0;
  const speed = Math.hypot(vx, vy);

  // Linear & angular acceleration impulses
  const ax = (vx - (jiggle.prevVx || 0)) / Math.max(0.008, stepDt);
  const ay = (vy - (jiggle.prevVy || 0)) / Math.max(0.008, stepDt);
  let dAng = ang - (jiggle.prevAngle || 0);
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  const angVel = dAng / Math.max(0.008, stepDt);

  jiggle.prevVx = vx;
  jiggle.prevVy = vy;
  jiggle.prevAngle = ang;
  jiggle.buoyPhase = (jiggle.buoyPhase || 0) + stepDt * (3.2 + Math.min(4.0, speed * 0.9));

  const danceMeta = waterDance?.active ? getWaterDanceMeta(waterDance.move) : null;
  const danceBoost = danceMeta ? danceMeta.jiggleBoost : 0;
  const danceBeat = waterDance?.active ? Math.sin(timeSec * 8.4) : 0;
  const danceAlt = waterDance?.active ? Math.cos(timeSec * 8.4) : 0;

  // Hydrodynamic vertical + kick + buoyancy drive
  const kickWave = Math.sin(jiggle.buoyPhase) * Math.min(1.0, speed * 0.34);
  const buoyFloat = -0.14 - Math.sin(timeSec * 2.2) * 0.05; // Gentle upward buoyant lift in water
  const clampedAy = Math.max(-14, Math.min(14, ay));
  const clampedAx = Math.max(-14, Math.min(14, ax));
  const clampedAng = Math.max(-8, Math.min(8, angVel));

  // Coupled Left/Right Chest (Bust/Pecs) springs — floaty underwater drag!
  const chestDriveL =
    buoyFloat - clampedAy * 0.065 + kickWave * 0.42 + clampedAng * 0.08 + recoilImpulse * 0.7 + danceBeat * 0.55 * danceBoost;
  const chestDriveR =
    buoyFloat - clampedAy * 0.065 - kickWave * 0.36 - clampedAng * 0.08 + recoilImpulse * 0.65 + danceAlt * 0.52 * danceBoost;

  // Coupled Left/Right Glutes/Hips springs — responds strongly to fin kicks & Zero-G Twerk!
  const gluteDriveL =
    buoyFloat * 0.7 - clampedAy * 0.075 + kickWave * 0.65 + clampedAx * 0.04 + danceBeat * 0.72 * danceBoost;
  const gluteDriveR =
    buoyFloat * 0.7 - clampedAy * 0.075 - kickWave * 0.65 - clampedAx * 0.04 - danceBeat * 0.68 * danceBoost;

  // Hair buoyant sway spring
  const hairDrive = -clampedAy * 0.09 + clampedAng * 0.22 + Math.sin(timeSec * 2.8) * 0.26 + danceAlt * 0.5 * danceBoost;

  const stepSpring = (pos, vel, target, stiffness, damping) => {
    const force = (target - pos) * stiffness - vel * damping;
    const nv = Math.max(-6, Math.min(6, vel + force * stepDt));
    const np = Math.max(-1.45, Math.min(1.45, pos + nv * stepDt));
    return [np, nv];
  };

  // Water adds gentle fluid drag (lower stiffness, silky viscous damping vs air)
  [jiggle.bustL, jiggle.bustLv] = stepSpring(jiggle.bustL || 0, jiggle.bustLv || 0, chestDriveL, 34, 4.9);
  [jiggle.bustR, jiggle.bustRv] = stepSpring(jiggle.bustR || 0, jiggle.bustRv || 0, chestDriveR, 32, 4.7);
  [jiggle.gluteL, jiggle.gluteLv] = stepSpring(jiggle.gluteL || 0, jiggle.gluteLv || 0, gluteDriveL, 28, 4.5);
  [jiggle.gluteR, jiggle.gluteRv] = stepSpring(jiggle.gluteR || 0, jiggle.gluteRv || 0, gluteDriveR, 27, 4.4);
  [jiggle.hairSway, jiggle.hairSwayV] = stepSpring(jiggle.hairSway || 0, jiggle.hairSwayV || 0, hairDrive, 18, 3.6);

  return jiggle;
}

/**
 * Make equipped Dive Gear compatible with topside & victory-stage Avatar specs & dances!
 * Injects matching gear accent colors, visor/mask brow styling, and harpoon/tank gear cues
 * without overriding the player's chosen swimwear or breaking any dance view.
 */
export function attachGearToTopsideSpec(spec, liveryPalette = null) {
  if (!spec || typeof spec !== 'object') return spec;
  if (!liveryPalette) return spec;
  return {
    ...spec,
    gearCompatible: true,
    gearAccent: liveryPalette.trim || liveryPalette.accent || '#38bdf8',
    gearVisorColor: liveryPalette.visor || '#38bdf8',
    gearTankColor: liveryPalette.tankMid || '#cbd5e1',
    gearHarpoonColor: liveryPalette.harpoonRail || '#38bdf8',
  };
}

/**
 * Draw unified Avatar anatomy, swimwear, buoyant hair & live underwater jiggle physics
 * directly onto the swimming diver body (called in diver-local torso space right over the rig!).
 */
export function drawUnderwaterAvatarJiggleOverlay(ctx, u, scale, avatarApp, liveryPalette, jiggle = null, timeSec = 0) {
  if (!ctx || !avatarApp) return;
  const isFemale = avatarApp.gender !== 'male';
  const skin = avatarApp.skinTone || '#e0a878';
  const skinShade = avatarApp.skinShade || '#c58859';
  const swimCol = avatarApp.swimsuitColor || liveryPalette?.trim || '#ec4899';
  const swimAcc = avatarApp.swimsuitAccent || liveryPalette?.accent || '#38bdf8';
  const bustScale = Number(avatarApp.bustScale) || (isFemale ? 1.0 : 0.72);
  const hipScale = Number(avatarApp.hipScale) || (isFemale ? 1.0 : 0.84);

  const bL = (jiggle?.bustL || 0) * u * 0.14;
  const bR = (jiggle?.bustR || 0) * u * 0.14;
  const gL = (jiggle?.gluteL || 0) * u * 0.16;
  const gR = (jiggle?.gluteR || 0) * u * 0.16;
  const hairSw = (jiggle?.hairSway || 0) * u * 0.22;

  ctx.save();

  // 1. Unified Avatar Midriff & Swimwear Band (merges Avatar swimwear cleanly with dive harness!)
  // Diver-local space: +X is head/forward, -X is hips/legs, +Y is belly/chest front, -Y is back/tank
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(-u * 0.36, u * 0.22 + bL * 0.25, u * 0.42, u * 0.20, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Swimwear / Gear-coordinated torso accents
  ctx.fillStyle = swimCol;
  ctx.beginPath();
  ctx.ellipse(-u * 0.78, u * 0.08 + gL * 0.35, u * 0.36 * hipScale, u * 0.27 * hipScale, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // 2. Sculpted Underwater Glutes / Hip Curve with Coupled Hydrodynamic Jiggle Physics
  const gluteR = u * (isFemale ? 0.25 : 0.19) * hipScale;
  ctx.fillStyle = swimCol;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = Math.max(0.8, scale * 0.025);
  // Far cheek
  ctx.beginPath();
  ctx.ellipse(-u * 0.96, -u * 0.12 + gR, gluteR * 0.92, gluteR * 0.78, 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Near cheek with sunlit highlight
  ctx.beginPath();
  ctx.ellipse(-u * 0.92, -u * 0.06 + gL, gluteR, gluteR * 0.84, 0.10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Sculpted Underwater Bust / Pecs with Coupled Hydrodynamic Jiggle Physics!
  if (isFemale) {
    const cupR = u * 0.24 * Math.max(0.75, Math.min(1.45, bustScale));
    // Far cup shadow
    ctx.fillStyle = skinShade;
    ctx.beginPath();
    ctx.ellipse(u * 0.06 + bR * 0.35, u * 0.30 + bR, cupR * 0.88, cupR * 0.74, 0.18, 0, Math.PI * 2);
    ctx.fill();
    // Near cup (swimwear top styled onto avatar chest!)
    ctx.fillStyle = swimCol;
    ctx.beginPath();
    ctx.ellipse(u * 0.02 + bL * 0.4, u * 0.34 + bL, cupR, cupR * 0.82, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = swimAcc;
    ctx.lineWidth = Math.max(0.9, scale * 0.028);
    ctx.stroke();
    // Halter / dive harness shoulder strap connecting swimwear to tech rig
    ctx.strokeStyle = swimAcc;
    ctx.lineWidth = Math.max(1.0, scale * 0.032);
    ctx.beginPath();
    ctx.moveTo(u * 0.14 + bL * 0.3, u * 0.34 + bL);
    ctx.quadraticCurveTo(u * 0.36, u * 0.14, u * 0.34, -u * 0.12);
    ctx.stroke();
  } else {
    // Athletic male pec contour with subtle underwater jiggle
    const pecR = u * 0.18 * Math.max(0.8, Math.min(1.3, bustScale));
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(u * 0.04 + bL * 0.3, u * 0.27 + bL * 0.8, pecR * 1.15, pecR * 0.72, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinShade;
    ctx.lineWidth = Math.max(0.8, scale * 0.022);
    ctx.stroke();
  }

  // 4. Tech Dive Harness Chest Strap tying Gear + Avatar seamlessly together
  ctx.strokeStyle = liveryPalette?.trim || '#38bdf8';
  ctx.lineWidth = Math.max(1.2, scale * 0.042);
  ctx.beginPath();
  ctx.moveTo(-u * 0.18, -u * 0.34);
  ctx.quadraticCurveTo(-u * 0.22, u * 0.06, -u * 0.20, u * 0.34);
  ctx.stroke();

  // 5. Buoyant Flowing Avatar Hair Ribbon streaming behind head in the water!
  const hairCol = avatarApp.hairColor || '#1e1b18';
  const isLongHair = isFemale || ['surfer', 'dreads', 'locs', 'long-wave', 'ponytail', 'braids', 'wavy', 'afro'].includes(avatarApp.hairStyle);
  if (isLongHair) {
    const strandLen = u * (isFemale ? 1.15 : 0.72);
    const wave1 = Math.sin(timeSec * 4.2) * u * 0.14 + hairSw;
    const wave2 = Math.cos(timeSec * 3.6 + 1.1) * u * 0.18 + hairSw * 1.25;
    ctx.strokeStyle = hairCol;
    ctx.lineCap = 'round';
    for (let s = 0; s < 3; s++) {
      const offY = (s - 1) * u * 0.09;
      ctx.lineWidth = Math.max(2.0, (0.14 - s * 0.02) * scale);
      ctx.beginPath();
      ctx.moveTo(u * 0.74, -u * 0.16 + offY);
      ctx.bezierCurveTo(
        u * 0.74 - strandLen * 0.38, -u * 0.32 + offY + wave1,
        u * 0.74 - strandLen * 0.76, -u * 0.22 + offY + wave2,
        u * 0.74 - strandLen, -u * 0.28 + offY + wave2 * 1.15
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw full-body 2.5D Yaw + Limb IK + Expressive Hands + Buoyant Jiggle
 * Underwater Water Dance right inside the live cave/cenote!
 */
export function drawUnderwaterWaterDance(
  ctx,
  sx,
  sy,
  scale,
  timeSec,
  diver,
  avatarApp,
  liveryPalette,
  waterDance,
  jiggle = null
) {
  if (!ctx || !waterDance?.active) return;
  const meta = getWaterDanceMeta(waterDance.move);
  const elapsed = Number(waterDance.elapsedSec) || 0;
  const yawRad = ((elapsed * meta.spinSpeed * Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);

  // Scale person naturally to underwater diver size (drawTopsidePerson height ≈ 1.82 * s from footY upward!)
  const personS = Math.max(34, scale * 1.55);
  const totalH = personS * 1.82;
  const bobY = Math.sin(timeSec * 3.4) * (0.12 * scale);
  const swayX = Math.cos(timeSec * 2.2) * (0.09 * scale);
  const footY = sy + totalH * 0.50 + bobY;
  const centerX = sx + swayX;
  const torsoMidY = footY - totalH * 0.62;
  const headY = footY - totalH * 0.885;

  ctx.save();

  // 1. Spiraling Bioluminescent Underwater Dance Aura & Bubble Ribbon
  const ringR = totalH * 0.34;
  ctx.save();
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.38)';
  ctx.lineWidth = Math.max(1.5, scale * 0.05);
  ctx.beginPath();
  ctx.ellipse(centerX, torsoMidY, ringR, ringR * 0.28, Math.sin(timeSec * 1.8) * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  for (let b = 0; b < 7; b++) {
    const ba = timeSec * 2.8 + (b / 7) * Math.PI * 2;
    const bx = centerX + Math.cos(ba) * ringR * (0.72 + 0.28 * Math.sin(timeSec * 2 + b));
    const by = torsoMidY + Math.sin(ba) * ringR * 0.34 - ((timeSec * 18 + b * 11) % (totalH * 0.50)) * 0.45;
    const br = Math.max(1.8, (0.06 + (b % 3) * 0.025) * scale);
    ctx.fillStyle = b % 2 === 0 ? 'rgba(186, 230, 253, 0.72)' : 'rgba(253, 224, 71, 0.55)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Equipped Scuba Tank aligned cleanly on upper back (between shoulders & waist!)
  const facingBack = Math.cos(yawRad) < -0.22;
  const drawDanceTank = () => {
    const tankW = totalH * 0.105;
    const tankH = totalH * 0.22;
    const tankX = centerX - tankW * 0.5 - Math.sin(yawRad) * totalH * 0.03;
    const tankY = footY - totalH * 0.74;
    ctx.save();
    ctx.fillStyle = liveryPalette?.tankMid || '#38bdf8';
    ctx.strokeStyle = liveryPalette?.tankStroke || '#0f172a';
    ctx.lineWidth = Math.max(1.2, scale * 0.035);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(tankX, tankY, tankW, tankH, tankW * 0.42);
    } else {
      ctx.rect(tankX, tankY, tankW, tankH);
    }
    ctx.fill();
    ctx.stroke();
    // Slung harpoon diagonal across back
    ctx.strokeStyle = liveryPalette?.harpoonRail || '#fde047';
    ctx.lineWidth = Math.max(1.5, scale * 0.04);
    ctx.beginPath();
    ctx.moveTo(tankX - tankW * 0.65, tankY + tankH * 0.92);
    ctx.lineTo(tankX + tankW * 1.45, tankY - tankH * 0.16);
    ctx.stroke();
    ctx.restore();
  };

  if (!facingBack) drawDanceTank();

  // 3. Full 2.5D Yaw Unified Avatar Performing the Water Dance (with live jiggle & custom swimwear/hair/face!)
  const rawAvatar = diver?.avatar || avatarApp || null;
  const danceSpec = attachGearToTopsideSpec(
    buildTopsideSpecFromAvatar(rawAvatar, {
      id: 7700 + (diver?._squadIdx || 0),
      role: 'party-dance',
      danceMove: meta.topsideMove,
      yawRad,
      seed: 3,
      expression: 'laugh',
    }),
    liveryPalette
  );
  drawTopsidePerson(ctx, centerX, footY, personS, timeSec * 0.88, danceSpec);

  if (facingBack) drawDanceTank();

  // 4. Underwater Scuba Mask Overlay aligned directly on eyes (when facing front/side)
  if (!facingBack) {
    const faceX = centerX + Math.sin(yawRad) * totalH * 0.035;
    const faceY = headY;
    const mw = totalH * 0.095;
    const mh = totalH * 0.042;
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.strokeStyle = liveryPalette?.trim || '#38bdf8';
    ctx.lineWidth = Math.max(1.2, scale * 0.032);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(faceX - mw * 0.5, faceY - mh * 0.5, mw, mh, mh * 0.42);
    } else {
      ctx.rect(faceX - mw * 0.5, faceY - mh * 0.5, mw, mh);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5. Crisp floating Water Dance badge cleanly ABOVE the avatar's head
  const tagTxt = `${meta.icon} ${meta.label.toUpperCase()}`;
  const fontPx = Math.max(10, Math.round(scale * 0.30));
  ctx.font = `800 ${fontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const tw = ctx.measureText(tagTxt).width + 14;
  const th = fontPx + 8;
  const ty = footY - totalH * 1.10;
  ctx.fillStyle = 'rgba(2, 12, 24, 0.72)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(centerX - tw * 0.5, ty - th * 0.5, tw, th, th * 0.5);
  } else {
    ctx.rect(centerX - tw * 0.5, ty - th * 0.5, tw, th);
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagTxt, centerX, ty + 0.5);

  ctx.restore();
}
