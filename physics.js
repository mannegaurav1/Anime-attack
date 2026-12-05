// Projectile physics in camera space (metres). x: right in the image, y: down, z: away from the camera.
export const G = 9.81;
// gravity: fraction of G felt (energy attacks fly flatter than a real ball). drag: k in a = -k|v|v (1/m).
export const PROPS = {
  rasengan: {radius: .16, gravity: .15, drag: .030, speed: 7},
  chidori:  {radius: .13, gravity: .05, drag: .015, speed: 11},
  fireball: {radius: .20, gravity: .35, drag: .060, speed: 7},
  purple:   {radius: .32, gravity: 0,   drag: .004, speed: 8},
};
export const FLOOR = 1.3, FAR = 14, MAX_TIME = 3;
const PALM = .09; // wrist to middle-finger knuckle

// Pinhole camera: focal length in video pixels, assuming about 65 degrees across the long side.
export const focal = (w, h) => Math.max(w, h) / 2 / Math.tan(65 * Math.PI / 360);

// Z = f * real size / apparent size, then X = (u - cx) * Z / f.
export function toWorld(nx, ny, palmPx, w, h) {
  const f = focal(w, h), z = Math.min(2.5, Math.max(.2, f * PALM / Math.max(palmPx, 1)));
  return {x: (nx - .5) * w * z / f, y: (ny - .5) * h * z / f, z};
}
export function project(p, w, h) {
  const f = focal(w, h);
  return {x: .5 + f * p.x / p.z / w, y: .5 + f * p.y / p.z / h, scale: f / p.z};
}
// Least-squares slope of each coordinate against time (samples: {t in ms, x, y, z}).
export function velocity(samples) {
  const n = samples.length, v = {x: 0, y: 0, z: 0};
  if (n < 2) return v;
  const mt = samples.reduce((s, q) => s + q.t, 0) / n;
  const den = samples.reduce((s, q) => s + ((q.t - mt) / 1000) ** 2, 0);
  if (den < 1e-6) return v;
  for (const k of ["x", "y", "z"]) v[k] = samples.reduce((s, q) => s + (q.t - mt) / 1000 * q[k], 0) / den;
  return v;
}
const clamp = (a, m) => Math.max(-m, Math.min(m, a));
// The hand sets the aim; every throw leaves going away from the camera.
export function launch(type, hand) {
  const s = PROPS[type].speed;
  return {x: clamp(hand.x * 2.5, s * .6), y: clamp(hand.y * 2, s * .4) - .6, z: Math.min(s * 1.4, Math.max(s, hand.z * 3))};
}
// Semi-implicit Euler with small fixed steps: a = gravity - k|v|v.
export function step(body, type, dt) {
  const {gravity, drag} = PROPS[type];
  for (let left = dt; left > 1e-9; left -= 1 / 120) {
    const h = Math.min(left, 1 / 120), v = body.v, sp = Math.hypot(v.x, v.y, v.z);
    v.x -= drag * sp * v.x * h;
    v.y += (G * gravity - drag * sp * v.y) * h;
    v.z -= drag * sp * v.z * h;
    for (const k of ["x", "y", "z"]) body.p[k] += v[k] * h;
    body.age += h;
    if (body.p.y >= FLOOR || body.p.z >= FAR || body.age >= MAX_TIME) return true; // impact
  }
  return false;
}
