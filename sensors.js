// Device orientation gives the direction of gravity in camera space, from which we build a ground plane.
// Camera frame: x right, y down, z forward (metres). Works at any phone roll, front or back camera.
export const HEIGHT = 1.4; // typical height of a phone held in the hand above the floor
const S = {ok: false, t: 0, D: {x: 0, y: 1, z: 0}, alpha: null, yaw: 0, back: true, started: false, beta: 90, gamma: 0};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = Math.PI / 180;

function onOrient(e) {
  if (e.beta == null || e.gamma == null) return;
  S.beta = e.beta; S.gamma = e.gamma; compute();
  if (e.alpha != null) {
    if (S.alpha != null) S.yaw += ((e.alpha - S.alpha + 540) % 360 - 180) * R;
    S.alpha = e.alpha;
  }
  S.ok = true; S.t = performance.now();
}
// Down direction in camera coordinates, from the device's beta/gamma.
function compute() {
  const b = S.beta * R, g = S.gamma * R, cb = Math.cos(b);
  let d = S.back ? {x: cb * Math.sin(g), y: Math.sin(b), z: cb * Math.cos(g)}
                 : {x: -cb * Math.sin(g), y: Math.sin(b), z: -cb * Math.cos(g)};
  if (S.ok) {
    // follow quickly when the phone moves, average out jitter when it is still
    const diff = Math.hypot(d.x - S.D.x, d.y - S.D.y, d.z - S.D.z), a = clamp(.18 + diff * 7, .18, .85);
    d = {x: S.D.x + (d.x - S.D.x) * a, y: S.D.y + (d.y - S.D.y) * a, z: S.D.z + (d.z - S.D.z) * a};
  }
  const n = Math.hypot(d.x, d.y, d.z) || 1;
  S.D = {x: d.x / n, y: d.y / n, z: d.z / n};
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
export function setFacing(user) { S.back = !user; S.ok = false; compute(); }
export const live = () => S.ok && performance.now() - S.t < 1500;
// Camera elevation above the horizon (positive looks up).
export const pitch = () => Math.asin(clamp(-S.D.z, -1, 1));
// Height of a point above the ground (metres), or null when the sensor is not available.
export function height(p) {
  if (!live()) return null;
  return HEIGHT - (p.x * S.D.x + p.y * S.D.y + p.z * S.D.z);
}
// Speed of descent toward the ground (positive when moving down).
export const fall = v => v.x * S.D.x + v.y * S.D.y + v.z * S.D.z;
// The point on the ground directly below p, in camera coordinates.
export function below(p) {
  const h = height(p); if (h === null) return null;
  return {x: p.x + S.D.x * h, y: p.y + S.D.y * h, z: p.z + S.D.z * h};
}
// Reflect a velocity off the ground with some energy loss.
export function bounce(v, keep, slide) {
  const d = fall(v);
  if (d <= 0) return;
  v.x -= (1 + keep) * d * S.D.x; v.y -= (1 + keep) * d * S.D.y; v.z -= (1 + keep) * d * S.D.z;
  v.x *= slide; v.y *= slide; v.z *= slide;
}
// Orientation snapshot so a mark made now can stay put on the real world as the phone turns.
export const mark = () => live() ? {pitch: pitch(), yaw: S.yaw} : null;
// Pixel shift (in video pixels) of a mark since it was made, for focal length f.
export function shift(m, f) {
  if (!m || !live() || !S.back) return {x: 0, y: 0};
  return {x: f * Math.tan(clamp(S.yaw - m.yaw, -.8, .8)), y: f * (Math.tan(clamp(pitch(), -1.3, 1.3)) - Math.tan(clamp(m.pitch, -1.3, 1.3)))};
}
// How far the camera looks below the horizon, to flatten shockwaves correctly.
export const depression = () => clamp(-pitch(), 0, 1.2);
