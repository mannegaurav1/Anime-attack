// Power spreading over the hand. pts = 21 landmark positions in screen pixels.
const TIPS = [4, 8, 12, 16, 20];
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const rnd = (a = 1) => (Math.random() - .5) * 2 * a;
const pick = a => a[Math.random() * a.length | 0];
const sprites = {};
function dot(rgb) { // cached soft round sprite, cheaper than a gradient per particle
  if (sprites[rgb]) return sprites[rgb];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.4, `rgba(${rgb},.45)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return sprites[rgb] = c;
}
function puff(ctx, rgb, x, y, r, a) { if (r <= 0 || a <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(dot(rgb), x - r, y - r, r * 2, r * 2); }
// Midpoint displacement gives the jagged, self-similar shape of a real discharge.
function fractal(a, b, rough, depth, out) {
  if (!depth) { out.push(b); return out; }
  const m = {x: (a.x + b.x) / 2 + rnd(rough), y: (a.y + b.y) / 2 + rnd(rough)};
  fractal(a, m, rough / 2, depth - 1, out); return fractal(m, b, rough / 2, depth - 1, out);
}
function arc(a, b, rough, width) { return {pts: fractal(a, b, rough, 4, [a]), width}; }
function stroke(ctx, bolt, alpha, outer, mid) {
  for (const [w, c] of [[6, outer], [2.4, mid], [.8, "#fff"]]) {
    ctx.globalAlpha = alpha; ctx.strokeStyle = c; ctx.lineWidth = bolt.width * w; ctx.beginPath();
    bolt.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
}
let bits = [], bolts = [], made = 0, kind = "";
export function drawAura(ctx, type, pts, power, now, frames) {
  if (type !== kind) { bits = []; bolts = []; kind = type; }
  const wrist = pts[0], palm = pts[9], S = Math.max(30, Math.hypot(palm.x - wrist.x, palm.y - wrist.y));
  const c = {x: (wrist.x + palm.x) / 2, y: (wrist.y + palm.y) / 2};
  const away = (p, len) => { const d = Math.hypot(p.x - c.x, p.y - c.y) || 1; return {x: p.x + (p.x - c.x) / d * len + rnd(len * .6), y: p.y + (p.y - c.y) / d * len + rnd(len * .6)}; };
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = ctx.lineJoin = "round";
  if (type === "chidori" || type === "purple" || type === "limitless") {
    const violet = type !== "chidori";
    if (now - made > 65) {
      made = now; bolts = [];
      for (const [i, j] of BONES) if (Math.random() < .45 * power) bolts.push(arc(pts[i], pts[j], S * .16, .8));
      for (const i of TIPS) if (Math.random() < power) {
        const end = away(pts[i], S * (.4 + Math.random() * 1.1) * power), main = arc(pts[i], end, S * .35, 1.1); bolts.push(main);
        const fork = main.pts[5 + (Math.random() * 7 | 0)]; bolts.push(arc(fork, away(fork, S * .5 * power), S * .2, .5));
      }
      for (let k = 0; k < 3 * power; k++) bolts.push(arc(pick(pts), {x: wrist.x + rnd(S), y: wrist.y + S * (.5 + Math.random())}, S * .35, .8)); // down the forearm
    }
    for (const b of bolts) stroke(ctx, b, .6 + Math.random() * .4, violet ? "rgba(130,30,255,.22)" : "rgba(50,100,255,.22)", violet ? "rgba(220,140,255,.75)" : "rgba(140,225,255,.75)");
    for (const p of pts) puff(ctx, violet ? "160,70,255" : "80,160,255", p.x, p.y, S * .28, .35 * power);
    puff(ctx, violet ? "150,60,255" : "70,140,255", c.x, c.y, S * 1.9, .35 * power * (.8 + Math.random() * .2));
  }
  const emit = o => bits.length < 220 && bits.push({age: 0, ...o});
  if (type === "fireball") {
    for (let k = 0; k < 9 * power * frames; k++) {
      const [i, j] = pick(BONES), t = Math.random();
      emit({x: pts[i].x + (pts[j].x - pts[i].x) * t + rnd(S * .08), y: pts[i].y + (pts[j].y - pts[i].y) * t, vx: rnd(.7), vy: -1 - Math.random() * 2, life: 18 + Math.random() * 20, r: S * (.13 + Math.random() * .17), ember: Math.random() < .08});
    }
    puff(ctx, "255,110,20", c.x, c.y, S * 2.2, .3 * power * (.85 + Math.random() * .15));
  } else if (type === "rasengan") {
    for (let k = 0; k < 4 * power * frames; k++) emit({orbit: Math.random() * 7, rad: S * (.6 + Math.random() * 1.4), tilt: .3 + Math.random() * .6, roll: rnd(1.2), spin: .14 + Math.random() * .12, life: 20 + Math.random() * 20, r: .7 + Math.random() * 2});
    for (const i of TIPS) { ctx.strokeStyle = "rgba(150,235,255,.5)"; ctx.lineWidth = 1.5; ctx.globalAlpha = power; ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y);
      const bend = Math.sin(now / 90 + i) * S * .5; ctx.quadraticCurveTo((pts[i].x + c.x) / 2 + bend, (pts[i].y + c.y) / 2 - bend, c.x, c.y); ctx.stroke(); puff(ctx, "80,200,255", pts[i].x, pts[i].y, S * .25, .5 * power); }
    puff(ctx, "40,150,255", c.x, c.y, S * 2, .35 * power);
  }
  bits = bits.filter(p => (p.age += frames) < p.life);
  for (const p of bits) {
    const k = p.age / p.life;
    if (type === "fireball") {
      p.vx += rnd(.22) * frames; p.vy -= .07 * frames; p.x += p.vx * frames; p.y += p.vy * frames;
      if (p.ember) puff(ctx, "255,190,80", p.x, p.y, 3, 1 - k);
      else puff(ctx, k < .22 ? "255,230,150" : k < .55 ? "255,125,20" : "190,35,5", p.x, p.y, p.r * (1 - k * .65), (1 - k) * .7);
    } else if (type === "rasengan") {
      const at = a => { const x = Math.cos(a) * p.rad * (1 - k * .6), y = Math.sin(a) * p.rad * (1 - k * .6) * p.tilt; return [c.x + x * Math.cos(p.roll) - y * Math.sin(p.roll), c.y + x * Math.sin(p.roll) + y * Math.cos(p.roll)]; };
      const a = p.orbit + p.age * p.spin;
      ctx.globalAlpha = Math.sin(k * Math.PI) * .8; ctx.strokeStyle = "#a9ecff"; ctx.lineWidth = p.r; ctx.beginPath();
      for (let s = 0; s <= 5; s++) ctx[s ? "lineTo" : "moveTo"](...at(a - s * .13)); ctx.stroke();
    }
  }
  ctx.restore();
}
