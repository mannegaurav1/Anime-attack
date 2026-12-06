// Projectile physics in camera space (metres). x: right in the image, y: down, z: away from the camera.
export const G = 9.81;
// gravity: fraction of G felt (energy attacks fly flatter than a real ball). drag: k in a = -k|v|v (1/m).
export const PROPS = {
  rasengan: {radius: .16, gravity: .05, drag: .030, speed: 4.2},
  chidori:  {radius: .13, gravity: .02, drag: .015, speed: 6},
  fireball: {radius: .20, gravity: .10, drag: .060, speed: 3.8},
  bow:      {radius: .14, gravity: 0,   drag: .008, speed: 7},
  purple:   {radius: .32, gravity: 0,   drag: .004, speed: 3.4},
};
export const FLOOR = 1.3, FAR = 4.8, MAX_TIME = 2;
// Optional ground plane from the phone sensors: height(p) in metres above ground, fall(v) descent speed.
export const env = {height: null, fall: null};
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
// Velocity whose path heads toward screen point (nx, ny) while moving into the distance:
// far away, x/z and y/z approach the ray through that point. z is always positive.
export function aimVelocity(type, nx, ny, w, h) {
  const f = focal(w, h), s = PROPS[type].speed;
  return {x: (nx - .5) * w / f * s, y: (ny - .5) * h / f * s, z: s};
}
// Straight shot from p to the point seen at screen position (nx, ny) at depth FAR.
export function aimToPoint(type, p, nx, ny, w, h) {
  const f = focal(w, h);
  const d = {x: (nx - .5) * w * FAR / f - p.x, y: (ny - .5) * h * FAR / f - p.y, z: FAR - p.z};
  const k = PROPS[type].speed * 1.2 / Math.hypot(d.x, d.y, d.z);
  return {x: d.x * k, y: d.y * k, z: d.z * k};
}
// Semi-implicit Euler with small fixed steps: a = gravity - k|v|v.
export function step(body, type, dt) {
  const {gravity, drag} = PROPS[type];
  for (let left = dt; left > 1e-9; left -= 1 / 120) {
    const h = Math.min(left, 1 / 120), v = body.v, sp = Math.hypot(v.x, v.y, v.z);
    v.x -= drag * sp * v.x * h;
    v.y += (G * (body.aimed ? 0 : gravity) - drag * sp * v.y) * h;
    v.z -= drag * sp * v.z * h;
    for (const k of ["x", "y", "z"]) body.p[k] += v[k] * h;
    body.age += h;
    // Aimed shots end exactly on the target; thrown ones can also hit the floor or time out.
    if (body.p.z >= FAR) {
      const back = (body.p.z - FAR) / v.z;
      for (const k of ["x", "y", "z"]) body.p[k] -= v[k] * back;
      return true;
    }
    const gh = env.height && body.age > .1 ? env.height(body.p) : null;
    if (gh !== null && gh <= 0) {
      const d = env.fall(v);
      if (d > 0) { const back = Math.min(-gh / d, h); for (const k of ["x", "y", "z"]) body.p[k] -= v[k] * back; }
      body.ground = true;
      return true;
    }
    if (!body.aimed && ((gh === null && body.p.y >= FLOOR) || body.age >= MAX_TIME)) return true;
  }
  return false;
}
