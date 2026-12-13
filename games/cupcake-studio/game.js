// Cupcake Studio (deep edition): decorate cupcakes to match orders before customers lose patience. 3 shifts + endless rush.
const { W, H, ctx } = K;
const WR = ['#ff8fb1', '#7fd6ff', '#9be59b', '#ffd86b'], FR = ['#fff4f8', '#ffb3c9', '#c7a3ff', '#8b5a3c'], DR = ['#6b3a1e', '#ff4f7b', '#e0a04a', '#5fd0a0'], TOP = ['cherry', 'star', 'heart', 'sprinkles'];
const LV = [
  { orders: 6, attrs: 3, patience: 22, drop: 0 }, { orders: 9, attrs: 3, patience: 17, drop: 0 }, { orders: 12, attrs: 4, patience: 17, drop: 0 }, { orders: 0, attrs: 4, patience: 18, drop: .35 }];
const KEYS = ['w', 'f', 't', 'd'];
let cfg, order, cur, score, served, lives, pat, patMax, streak, bestStreak, mistakes, rows, bounce;
function newOrder() { order = { w: K.ri(0, 3), f: K.ri(0, 3), t: K.ri(0, 3), d: cfg.attrs > 3 ? K.ri(0, 3) : -1 }; cur = { w: -1, f: -1, t: -1, d: cfg.attrs > 3 ? -1 : -1 }; patMax = Math.max(7, cfg.patience - cfg.drop * served); pat = patMax; bounce.v = 0; K.tween(bounce, { v: 1 }, .4, 'back'); }
function begin(i) {
  cfg = LV[i]; score = 0; served = 0; lives = 3; streak = 0; bestStreak = 0; mistakes = 0; bounce = { v: 1 };
  rows = [{ y: 545, key: 'w', opts: WR }, { y: 630, key: 'f', opts: FR }, { y: 715, key: 't', opts: TOP }]; if (cfg.attrs > 3) rows.push({ y: 800, key: 'd', opts: DR });
  newOrder();
}
function done() {
  const st = lives >= 3 ? 3 : lives === 2 ? 2 : 1;
  const lines = ['Orders served ' + served + (cfg.orders ? ' / ' + cfg.orders : ''), 'Best streak ' + bestStreak, 'Mistakes ' + mistakes];
  if (cfg.orders) K.end(lives > 0, { score, stars: st, title: lives > 0 ? 'Shift complete!' : 'Shop closed', lines });
  else K.end(true, { score, stars: score >= 600 ? 3 : score >= 250 ? 2 : 1, title: 'Shop closed for the night', lines });
}
function serve() {
  const ok = KEYS.slice(0, cfg.attrs).every(k => cur[k] === order[k]);
  if (ok) {
    streak++; bestStreak = Math.max(bestStreak, streak); const pts = (10 + Math.ceil(pat)) * Math.min(3, 1 + Math.floor(streak / 3)); score += pts; served++;
    K.sound('win'); K.burst(370, 380, ['#ffd86b', '#ff6fa5', '#fff'], 28, { speed: 8 }); K.pop('+' + pts, 370, 300, '#ffd23f', 40); if (streak % 3 === 0) K.pop('Streak x' + Math.min(3, 1 + Math.floor(streak / 3)), W / 2, 480, '#ff6fa5', 34);
    if (cfg.orders && served >= cfg.orders) { done(); return; } newOrder();
  } else { mistakes++; streak = 0; pat -= patMax * .2; K.sound('bad'); K.shake(7); K.pop('Not the order!', 370, 300, '#ff9fb2', 30); }
}
function input(nm, p) {
  if (nm === 'down' && p.key) { if (KEYS.slice(0, cfg.attrs).every(k => cur[k] >= 0)) serve(); return; }
  if (nm !== 'down') return;
  for (const r of rows) for (let i = 0; i < 4; i++) { const b = { x: 60 + i * 110, y: r.y - 38, w: 90, h: 76 }; if (K.hit(b, p)) { if (cur[r.key] !== i) { cur[r.key] = i; K.sound('tap'); K.burst(b.x + 45, r.y, '#ffd1e3', 6, { speed: 3 }); } } }
}
function topping(t, x, y, s = 1) {
  if (t === 'cherry') { ctx.fillStyle = '#e8304a'; ctx.beginPath(); ctx.arc(x, y, 14 * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#4a8a3a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y - 12 * s); ctx.quadraticCurveTo(x + 6 * s, y - 28 * s, x + 14 * s, y - 30 * s); ctx.stroke(); }
  else if (t === 'star') { ctx.fillStyle = '#ffc93c'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = (i % 2 ? 8 : 18) * s; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill(); }
  else if (t === 'heart') { ctx.fillStyle = '#ff4f7b'; ctx.beginPath(); ctx.moveTo(x, y + 12 * s); ctx.bezierCurveTo(x - 22 * s, y - 2 * s, x - 8 * s, y - 20 * s, x, y - 6 * s); ctx.bezierCurveTo(x + 8 * s, y - 20 * s, x + 22 * s, y - 2 * s, x, y + 12 * s); ctx.fill(); }
  else { const c = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b']; for (let i = 0; i < 12; i++) { ctx.fillStyle = c[i % 4]; ctx.save(); ctx.translate(x + Math.cos(i * 2.4) * 30 * s * (i % 3) / 2, y + 10 * s + Math.sin(i * 2.4) * 12 * s); ctx.rotate(i); ctx.fillRect(-5 * s, -1.5 * s, 10 * s, 3 * s); ctx.restore(); } }
}
function cupcake(x, y, s, w, f, t, d) {
  ctx.fillStyle = w >= 0 ? WR[w] : '#ddd'; ctx.beginPath(); ctx.moveTo(x - 60 * s, y); ctx.lineTo(x + 60 * s, y); ctx.lineTo(x + 44 * s, y + 80 * s); ctx.lineTo(x - 44 * s, y + 80 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3 * s; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 22 * s, y); ctx.lineTo(x + i * 17 * s, y + 80 * s); ctx.stroke(); }
  if (f >= 0) { ctx.fillStyle = FR[f]; for (const [ax, ay, ar] of [[-34, -6, 30], [34, -6, 30], [0, -30, 40], [0, -62, 24]]) { ctx.beginPath(); ctx.arc(x + ax * s, y + ay * s, ar * s, 0, 7); ctx.fill(); } }
  if (d >= 0 && f >= 0) { ctx.strokeStyle = DR[d]; ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 48 * s, y - 22 * s); ctx.quadraticCurveTo(x - 24 * s, y - 2 * s, x, y - 24 * s); ctx.quadraticCurveTo(x + 24 * s, y - 2 * s, x + 48 * s, y - 22 * s); ctx.stroke(); }
  if (t >= 0) topping(TOP[t], x, y - (t === 3 ? 50 : 88) * s, s);
}
K.init({
  id: 'cupcakestudio', title: 'Cupcake Studio', titleSize: 54, tagline: 'Decorate cupcakes before the line gets angry', accent: '#ff6fa5', theme: ['#7a3a74', '#e08fb0'],
  levels: [{ name: 'Morning Shift', desc: '6 orders, calm customers' }, { name: 'Lunch Queue', desc: '9 orders, shorter patience' }, { name: 'Fancy Drizzle', desc: '12 orders with a sauce drizzle' }, { name: 'Holiday Rush', desc: 'Endless, customers get faster' }],
  tutorial: [
    { title: 'Read the order', lines: ['The card shows the cupcake a customer', 'wants: wrapper, frosting and topping.', 'The bar is their patience.'], draw: (c, x, y, t) => { cupcake(x, y - 20, 1.2, 1, 1, 2, -1); } },
    { title: 'Build and serve', lines: ['Tap one choice in every row, then', 'press SERVE. Wrong cupcakes cost patience.', 'Quick serves score more.'], draw: (c, x, y, t) => { for (let i = 0; i < 4; i++) { K.rr(x - 220 + i * 110, y - 40, 90, 80, 16, i === Math.floor(t) % 4 ? '#ffe1ec' : '#fff', i === Math.floor(t) % 4 ? '#ff4f7b' : '#ffd1e3'); c.fillStyle = WR[i]; c.beginPath(); c.arc(x - 175 + i * 110, y, 26, 0, 7); c.fill(); } } },
    { title: 'Streaks and hearts', lines: ['Serve right in a row for x2 and x3.', 'If a customer runs out of patience', 'you lose a heart. Keep all 3!'], draw: (c, x, y, t) => { for (let i = 0; i < 3; i++) { c.fillStyle = '#ff6fa5'; c.beginPath(); const hx = x - 60 + i * 60, hy = y; c.moveTo(hx, hy + 14); c.bezierCurveTo(hx - 30, hy - 10, hx - 10, hy - 34, hx, hy - 14); c.bezierCurveTo(hx + 10, hy - 34, hx + 30, hy - 10, hx, hy + 14); c.fill(); } } }],
  hero: (c, x, y, t) => { cupcake(x, y - 10 + Math.sin(t * 2) * 6, 1.5, 0, 1, 1, -1); },
  start: begin, input,
  update(dt) {
    pat -= dt;
    if (pat <= 0) { lives--; streak = 0; K.sound('bad'); K.shake(10); K.pop('Customer left', 370, 300, '#ff9fb2', 30); K.burst(120, 250, '#888', 16); if (lives <= 0) { done(); return; } newOrder(); }
  },
  idle() { },
  draw() {
    K.bg(); K.text('Score ' + score, W / 2, 46, 30, '#fff');
    if (cfg.orders) K.text('Order ' + Math.min(cfg.orders, served + 1) + ' / ' + cfg.orders, W / 2, 96, 22, '#ffe9f3'); else K.text('Served ' + served, W / 2, 96, 22, '#ffe9f3');
    for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff6fa5'; ctx.beginPath(); const x = 40 + i * 38, y = 150; ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x - 18, y - 6, x - 6, y - 20, x, y - 8); ctx.bezierCurveTo(x + 6, y - 20, x + 18, y - 6, x, y + 8); ctx.fill(); }
    if (streak > 1) K.text('Streak ' + streak, W - 40, 150, 24, '#ffd23f', 'right');
    K.rr(20, 175, 200, 250, 20, '#fff', '#ffb3c9', 3); K.text('Order', 120, 205, 26, '#ff6fa5');
    cupcake(120, 330, .75 * (.85 + .15 * bounce.v), order.w, order.f, order.t, order.d);
    const k = K.clamp(pat / patMax, 0, 1); K.rr(34, 408 - 6, 172, 12, 6, '#f3dbe6'); K.rr(34, 402, Math.max(10, 172 * k), 12, 6, k < .3 ? '#ff4f4f' : k < .6 ? '#ffb347' : '#5fd38d');
    cupcake(370, 335, 1.5, cur.w, cur.f, cur.t, cur.d);
    for (const r of rows) for (let i = 0; i < 4; i++) {
      const x = 60 + i * 110, sel = cur[r.key] === i;
      K.rr(x, r.y - 38, 90, 76, 16, sel ? '#ffe1ec' : '#fff', sel ? '#ff4f7b' : '#ffd1e3', sel ? 4 : 2);
      if (r.key === 't') topping(TOP[i], x + 45, r.y + (i === 3 ? -10 : 4), .9);
      else { ctx.fillStyle = r.opts[i]; ctx.beginPath(); ctx.arc(x + 45, r.y, 24, 0, 7); ctx.fill(); ctx.strokeStyle = '#f3c6d6'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    if (K.scene === 'play' && !K.over) { const ready = KEYS.slice(0, cfg.attrs).every(k => cur[k] >= 0); K.button('SERVE', W / 2, 900, 240, 62, ready ? '#e8508b' : '#a8788f', serve, { disabled: !ready, primary: false, size: 32 }); }
  }
});
