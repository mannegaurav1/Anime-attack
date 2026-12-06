// Device orientation gives the camera pitch, from which we build a ground plane in camera space.
// Camera frame: x right, y down, z forward (metres). Pitch is positive when the camera looks up.
export const HEIGHT = 1.4; // typical height of a phone held in the hand above the floor
const S = {ok: false, t: 0, pitch: 0, alpha: null, yaw: 0, back: true, started: false};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
  // Vertical part of the device z axis; the back camera looks along -z, the front one along +z.
  const up = Math.asin(clamp(-Math.cos(b) * Math.cos(g), -1, 1)) * (S.back ? 1 : -1);
  S.pitch = S.ok ? S.pitch + (up - S.pitch) * .35 : up;
  if (e.alpha != null) {
    if (S.alpha != null) S.yaw += ((e.alpha - S.alpha + 540) % 360 - 180) * Math.PI / 180;
    S.alpha = e.alpha;
  }
  S.ok = true; S.t = performance.now();
}
export async function start() {
  if (S.started) return;
  S.started = true;
  try {
    const D = window.DeviceOrientationEvent;
    window.addEventListener("deviceorientation", onOrient, true);
    if (D && typeof D.requestPermission === "function") { try { await D.requestPermission(); } catch (_) {} }
  } catch (_) { S.started = false; }
}
export function setFacing(user) { S.back = !user; S.ok = false; }
export const live = () => S.ok && performance.now() - S.t < 1500;
export const pitch = () => S.pitch;
// Height of a point above the ground (metres), or null when the sensor is not available.
export function height(p) {
  if (!live()) return null;
  const c = Math.cos(S.pitch), s = Math.sin(S.pitch);
  return HEIGHT - (p.y * c - p.z * s);
}
// Speed of descent toward the ground (positive when moving down).
export function fall(v) { const c = Math.cos(S.pitch), s = Math.sin(S.pitch); return v.y * c - v.z * s; }
// The point on the ground directly below p, in camera coordinates.
export function below(p) {
  const h = height(p); if (h === null) return null;
  const c = Math.cos(S.pitch), s = Math.sin(S.pitch);
  return {x: p.x, y: p.y + c * h, z: p.z - s * h};
}
// Reflect a velocity off the ground with some energy loss.
export function bounce(v, keep, slide) {
  const c = Math.cos(S.pitch), s = Math.sin(S.pitch), d = v.y * c - v.z * s;
  if (d <= 0) return;
  v.y -= (1 + keep) * d * c; v.z += (1 + keep) * d * s;
  v.x *= slide; v.y *= slide; v.z *= slide;
}
// Orientation snapshot so a mark made now can stay put on the real world as the phone turns.
export const mark = () => live() ? {pitch: S.pitch, yaw: S.yaw} : null;
// Pixel shift (in video pixels) of a mark since it was made, for focal length f.
export function shift(m, f) {
  if (!m || !live() || !S.back) return {x: 0, y: 0};
  return {x: f * Math.tan(clamp(S.yaw - m.yaw, -.8, .8)), y: f * (Math.tan(clamp(S.pitch, -1.3, 1.3)) - Math.tan(clamp(m.pitch, -1.3, 1.3)))};
}
// Angle of the ground below the horizon at a screen row, to flatten shockwaves correctly.
export const depression = () => clamp(-S.pitch, 0, 1.2);
