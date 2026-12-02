/**
 * Facing-First Harpoon Firing & Tap-and-Hold Stick Redirection (v340).
 *
 * Contract:
 *   - Default tap/fire shoots straight in the direction the diver is facing (`diver.angle`).
 *   - Holding fire and steering the aim stick (touch stick drag, gamepad right stick, or
 *     mouse hold-drag) redirects both the harpoon aim AND active local harpoons in flight
 *     smoothly along the stick's direction.
 *
 * Pure ES module with zero DOM dependencies.
 */

function wrapAngleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Resolve the launch angle for a harpoon shot.
 *
 * @param {object} session
 * @param {object} [opts]
 * @param {number|null} [opts.explicitAimAngle] - Explicit redirect angle (e.g. active hold-drag)
 * @param {{ active?: boolean, angle?: number|null }|null} [opts.torchAim] - Live aim stick state
 * @param {boolean} [opts.isHoldRedirect] - True only when player is actively holding & redirecting with stick/drag
 * @param {boolean} [opts.isTap] - True on initial tap press
 * @param {Function|null} [opts.magnetFn] - Optional subtle touch/gamepad aim magnetism function
 * @param {number} [opts.chargeFactor] - 0..1 charge factor for aim magnetism
 * @returns {{ fireAngle: number, redirected: boolean }}
 */
export function resolveHarpoonFireAngle(
  session,
  {
    explicitAimAngle = null,
    torchAim = null,
    isHoldRedirect = false,
    isTap = false,
    magnetFn = null,
    chargeFactor = 0,
  } = {}
) {
  const diver = session?.diver;
  const facingAngle = Number.isFinite(diver?.angle) ? diver.angle : 0;

  const stickAngle = Number.isFinite(explicitAimAngle)
    ? explicitAimAngle
    : (torchAim?.active && Number.isFinite(torchAim.angle) ? torchAim.angle : null);

  // Default: shoot cleanly in the direction the player is facing unless actively redirecting while holding
  if (!isHoldRedirect || !Number.isFinite(stickAngle)) {
    return { fireAngle: facingAngle, redirected: false };
  }

  const targetAngle = typeof magnetFn === 'function'
    ? magnetFn(session, stickAngle, 0.15, { chargeFactor })
    : stickAngle;

  // Smoothly dampen redirection from current aim rather than wild single-frame snapping
  const curAim = Number.isFinite(diver?.torchAngle) ? diver.torchAngle : facingAngle;
  const delta = wrapAngleDiff(targetAngle, curAim);
  const maxStep = isTap ? 0.42 : 0.28;
  const fireAngle = curAim + Math.max(-maxStep, Math.min(maxStep, delta));
  return { fireAngle, redirected: true };
}

/**
 * While the player taps and holds fire and steers with the aim stick, smoothly redirect
 * active local harpoons in flight toward the stick's direction (preserving bolt speed).
 *
 * @param {object} session
 * @param {number} dt
 * @param {{ active?: boolean, angle?: number|null }|null} torchAim
 * @param {boolean} holdRedirectActive
 * @returns {number} Count of in-flight spears steered this tick
 */
export function steerHeldHarpoons(session, dt, torchAim, holdRedirectActive) {
  if (!holdRedirectActive || !torchAim?.active || !Number.isFinite(torchAim.angle)) return 0;
  const spears = session?.secretLair?.spears;
  if (!Array.isArray(spears) || spears.length === 0) return 0;
  const stepDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
  if (stepDt <= 0) return 0;

  const targetAng = torchAim.angle;
  const maxTurnRad = 6.2 * stepDt; // smooth, responsive underwater wire-guided arc
  let steered = 0;

  for (let i = 0; i < spears.length; i++) {
    const sp = spears[i];
    if (!sp || sp.isWingman || sp.isRemoteVisual) continue;
    const speed = Math.hypot(sp.vx || 0, sp.vy || 0);
    if (speed < 1) continue;
    const curAng = Number.isFinite(sp.angle) ? sp.angle : Math.atan2(sp.vy || 0, sp.vx || 0);
    const diff = wrapAngleDiff(targetAng, curAng);
    const turn = Math.max(-maxTurnRad, Math.min(maxTurnRad, diff * (1 - Math.exp(-8.5 * stepDt))));
    const nextAng = curAng + turn;
    sp.angle = nextAng;
    sp.vx = Math.cos(nextAng) * speed;
    sp.vy = Math.sin(nextAng) * speed;
    sp.stickRedirected = true;
    steered++;
  }
  return steered;
}

/**
 * Sample compact hydrodynamic wake trail points & launch cavitation age for active harpoons (v342).
 * Keeps spear rendering fluid for both straight shots and stick-redirected curved arcs.
 */
export function recordHarpoonTrails(session, dt) {
  const spears = session?.secretLair?.spears;
  if (!Array.isArray(spears) || spears.length === 0) return 0;
  const stepDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
  let updated = 0;
  for (let i = 0; i < spears.length; i++) {
    const sp = spears[i];
    if (!sp || !Number.isFinite(sp.x) || !Number.isFinite(sp.y)) continue;
    if (!Number.isFinite(sp._muzzleAge)) {
      sp._muzzleAge = 0;
      sp._launchAngle = Number.isFinite(sp.angle) ? sp.angle : Math.atan2(sp.vy || 0, sp.vx || 0);
    } else {
      sp._muzzleAge += stepDt;
    }
    if (!Array.isArray(sp._trail)) {
      sp._trail = [{ x: Number.isFinite(sp.originX) ? sp.originX : sp.x, y: Number.isFinite(sp.originY) ? sp.originY : sp.y }];
    }
    const last = sp._trail[sp._trail.length - 1];
    if (!last || Math.hypot(sp.x - last.x, sp.y - last.y) >= 0.42) {
      sp._trail.push({ x: sp.x, y: sp.y });
      if (sp._trail.length > 10) sp._trail.shift();
    }
    updated++;
  }
  return updated;
}
