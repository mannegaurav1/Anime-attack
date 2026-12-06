// Spirit bow: make a fist to summon it, pull to draw, open the hand to loose.
// Pure drawing code; positions are in screen pixels.
export function drawBow(ctx, grip, target, draw, now, size) {
  const ang = Math.atan2(target.y - grip.y, target.x - grip.x), S = size * (1.15 + draw * .25), full = draw >= .95;
  ctx.save(); ctx.translate(grip.x, grip.y); ctx.rotate(ang); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = ctx.lineJoin = "round";
  const glowDot = (x, y, r, rgb, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.3, `rgba(${rgb},${a * .7})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const layers = path => { for (const [w, c] of [[S * .34, "rgba(255,120,20,.13)"], [S * .17, "rgba(255,170,40,.4)"], [S * .075, "rgba(255,225,120,.95)"], [S * .028, "#fff"]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); path(); ctx.stroke(); } };
  const tipX = -S * (.15 + draw * .65), tipY = S * (2.25 - draw * .3), nock = -S * (.2 + draw * 1.7), front = S * (.55 + draw * .1);
  // limbs
  for (const side of [1, -1]) {
    layers(() => { ctx.moveTo(front, 0); ctx.bezierCurveTo(front, side * tipY * .45, tipX + S * .85, side * tipY * .7, tipX, side * tipY); ctx.quadraticCurveTo(tipX - S * .15, side * tipY * 1.14, tipX + S * .35, side * tipY * 1.18); });
    for (let i = 1; i < 5; i++) { // feather blades along each limb
      const t = i / 5, x = front + (tipX - front) * t * t + S * .35 * Math.sin(t * 3), y = side * tipY * t, flap = Math.sin(now / 130 + i) * S * .08;
      ctx.lineWidth = S * .05; ctx.strokeStyle = `rgba(255,190,70,${.35 + draw * .5})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + S * .5, y + side * S * .1, x + S * (.35 + draw * .5) + flap, y + side * S * (.45 + draw * .35)); ctx.stroke();
    }
    glowDot(tipX, side * tipY, S * (.3 + draw * .35), "255,160,40", .9);
  }
  // string, pulled to the nock, trembling at full draw
  const shiver = full ? (Math.random() - .5) * S * .06 : 0;
  ctx.strokeStyle = "rgba(190,240,255,.95)"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(nock, shiver); ctx.lineTo(tipX, -tipY); ctx.stroke();
  // arrow
  const head = nock + S * 3.1;
  layers(() => { ctx.moveTo(nock, shiver); ctx.lineTo(head, 0); });
  ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.moveTo(head + S * .6, 0); ctx.lineTo(head - S * .1, S * .24); ctx.lineTo(head + S * .06, 0); ctx.lineTo(head - S * .1, -S * .24); ctx.fill();
  for (const side of [1, -1]) layers(() => { ctx.moveTo(nock + S * .6, 0); ctx.lineTo(nock - S * .05, side * S * .3); });
  glowDot(head + S * .2, 0, S * (.5 + draw * 1.1), "255,150,30", .5 + draw * .5);
  glowDot(0, 0, S * 1.5, "255,140,30", .25 + draw * .2);
  // spiral energy around the shaft
  for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? "rgba(120,220,255,.8)" : "rgba(255,210,100,.85)"; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const t = i / 40, x = nock + (head - nock) * t, y = Math.sin(t * 16 - now / 55 + k * Math.PI) * S * .2 * draw * (1 - t * .5); ctx[i ? "lineTo" : "moveTo"](x, y); } ctx.stroke(); }
  // sparks streaming into the arrowhead
  for (let i = 0; i < 26; i++) { const q = 1 - ((now / 420 + i * .137) % 1), a = i * 2.4 + now / 900, d = S * 2.4 * q; ctx.strokeStyle = `rgba(255,220,140,${(1 - q) * draw})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(head + Math.cos(a) * d, Math.sin(a) * d); ctx.lineTo(head + Math.cos(a) * d * .78, Math.sin(a) * d * .78); ctx.stroke(); }
  // rune rings ahead of the arrow, seen at a slant, one more as the draw deepens
  for (let n = 0; n < 3; n++) { const p = Math.min(1, Math.max(0, draw * 3 - n)); if (!p) continue;
    const x = head + S * (.8 + n * .7), r = S * (1.15 - n * .25) * p, spin = now / (500 - n * 90) * (n % 2 ? -1 : 1);
    ctx.save(); ctx.translate(x, 0); ctx.scale(.32, 1); ctx.strokeStyle = `rgba(255,205,90,${p * .9})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * .72, 0, 7); ctx.stroke();
    for (const turn of [0, Math.PI]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = spin + turn + i * 2.094; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r * .72, Math.sin(a) * r * .72); } ctx.stroke(); }
    for (let i = 0; i < 12; i++) { const a = spin + i * .5236; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .84, Math.sin(a) * r * .84); ctx.lineTo(Math.cos(a + .12) * r * .95, Math.sin(a + .12) * r * .95); ctx.stroke(); }
    ctx.restore();
  }
  if (full) for (let i = 0; i < 6; i++) { let x = head, y = 0; ctx.strokeStyle = "rgba(220,245,255,.9)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); const a = Math.random() * 7; for (let j = 0; j < 5; j++) { x += Math.cos(a) * S * .3 + (Math.random() - .5) * S * .35; y += Math.sin(a) * S * .3 + (Math.random() - .5) * S * .35; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
}
// The arrow in flight: a long comet pointing along its path.
export function drawArrow(ctx, at, behind, r, now) {
  const ang = Math.atan2(at.y - behind.y, at.x - behind.x), L = r * 4.5;
  ctx.save(); ctx.translate(at.x, at.y); ctx.rotate(ang); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  for (const [w, c] of [[r * 1.3, "rgba(255,110,20,.18)"], [r * .6, "rgba(255,175,45,.5)"], [r * .26, "rgba(255,235,150,.95)"], [r * .1, "#fff"]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, 0); ctx.stroke(); }
  ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r * .4, r * .65); ctx.lineTo(0, 0); ctx.lineTo(-r * .4, -r * .65); ctx.fill();
  for (let k = 0; k < 3; k++) { ctx.strokeStyle = k === 1 ? "rgba(130,225,255,.8)" : "rgba(255,200,90,.8)"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24; ctx[i ? "lineTo" : "moveTo"](-L * 1.4 * t, Math.sin(t * 13 - now / 40 + k * 2.1) * r * (.3 + t)); } ctx.stroke(); }
  ctx.restore();
}
