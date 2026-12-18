/* Kit add-on: pause button (top-left) + P/Esc key, auto-pause when the tab is hidden,
   raw 'key' events, GM.timeScale (test fast-forward). Works on top of gm.js. */
(function () {
  const { W, H, ctx } = GM;
  const cv = document.getElementById('c');
  const pb = { x: 14, y: 14, w: 56, h: 56 };
  let userPause = false, justPaused = false;
  GM.timeScale = 1;
  GM.heart = function (x, y, s, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * .3); ctx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .32); ctx.bezierCurveTo(x - s * .5, y + s * .62, x, y + s * .78, x, y + s); ctx.bezierCurveTo(x, y + s * .78, x + s * .5, y + s * .62, x + s * .5, y + s * .32); ctx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3); ctx.fill(); };
  GM.hearts = function (n, max, y) { for (let i = 0; i < max; i++) GM.heart(W / 2 - (max - 1) * 20 + i * 40, y - 13, 26, i < n ? '#ff6f91' : 'rgba(255,255,255,.4)'); };
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  GM.mixHex = function (a, b, t) { const A = hx(a), B = hx(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };
  GM.bar = function (x, y, w, h, f, col, bg) { GM.rr(x, y, w, h, h / 2, bg || 'rgba(255,255,255,.35)'); if (f > 0) GM.rr(x, y, Math.max(h, w * Math.min(1, f)), h, h / 2, col); };
  const playing = () => GM.state && GM.state.scene === 'play' && !GM.offerState;
  GM.setPause = function (on) {
    if (on && !playing()) return;
    userPause = on; GM.paused = on; justPaused = on;
    if (on) setTimeout(() => { justPaused = false; }, 30);
  };
  GM.on('down', p => { if (p.consumed || p.key) return; if (playing() && GM.hit(pb, p)) { p.consumed = true; GM.setPause(true); } });
  cv.addEventListener('pointerdown', () => { if (userPause && !justPaused) GM.setPause(false); });
  window.addEventListener('keydown', e => {
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { GM.setPause(!userPause); return; }
    if (userPause) { if (e.key === ' ' || e.key === 'Enter') GM.setPause(false); return; }
    if (!GM.paused) GM.emit('key', e.key);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing()) GM.setPause(true); });
  const start = GM.start;
  GM.start = function (g) {
    start({
      update(dt) { g.update(dt * GM.timeScale); },
      draw() {
        g.draw();
        if (!playing() && !userPause) return;
        if (userPause) {
          ctx.fillStyle = 'rgba(20,10,40,.66)'; ctx.fillRect(0, 0, W, H);
          GM.text('Paused', W / 2, H / 2 - 60, 64);
          GM.text('Tap or press P to resume', W / 2, H / 2 + 20, 28, '#ffe9f3', 'center', '600');
        }
        GM.rr(pb.x, pb.y, pb.w, pb.h, 16, 'rgba(90,60,130,.35)');
        ctx.fillStyle = '#fff';
        if (userPause) { ctx.beginPath(); ctx.moveTo(34, 28); ctx.lineTo(56, 42); ctx.lineTo(34, 56); ctx.fill(); }
        else { ctx.fillRect(30, 28, 8, 28); ctx.fillRect(46, 28, 8, 28); }
      }
    });
  };
})();

// Cocoa Catch: slide the mug to catch the toppings each cocoa order asks for. Dodge the coal, grab warm cookies to keep the cocoa hot.
const { W, H, ctx } = GM;
const TOPS = [
  { n: 'Marshmallow', c: '#fff3f7' },
  { n: 'Candy cane', c: '#e8475f' },
  { n: 'Cinnamon star', c: '#d9954f' },
  { n: 'Choc chip', c: '#6b3f2a' },
  { n: 'Sprinkle heart', c: '#ff8fc8' },
];
const MUG_Y = 850;
let mug, items, need, got, served, score, hearts, warm, wmax, spawnT, combo, popups, contUsed, endT, flash = 0, shake = 0, kinds, stack;
const snow = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 3, v: 18 + Math.random() * 40 }));

function starPath(r1, r2, n) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
function drawItem(t, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
  if (t === 0) { GM.rr(-17, -14, 34, 28, 11, '#fff6fa'); ctx.fillStyle = 'rgba(255,190,215,.55)'; ctx.fillRect(-15, 3, 30, 5); ctx.strokeStyle = '#f2cfdc'; ctx.lineWidth = 2; GM.rr(-17, -14, 34, 28, 11); ctx.stroke(); }
  else if (t === 1) { ctx.lineCap = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(6, 20); ctx.lineTo(6, -6); ctx.arc(-3, -6, 9, 0, Math.PI, true); ctx.stroke(); ctx.setLineDash([6, 6]); ctx.strokeStyle = '#e8475f'; ctx.stroke(); ctx.setLineDash([]); }
  else if (t === 2) { starPath(19, 8, 5); ctx.fillStyle = '#d9954f'; ctx.fill(); ctx.strokeStyle = '#a5652f'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-4, -5, 4, 0, 7); ctx.fill(); }
  else if (t === 3) { ctx.fillStyle = '#6b3f2a'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(17, 8, 0, 14); ctx.quadraticCurveTo(-17, 8, 0, -18); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(-4, 0, 3, 0, 7); ctx.fill(); }
  else if (t === 4) { GM.heart(0, -15, 32, '#ff8fc8'); ctx.fillStyle = '#fff'; [[-7, -5], [5, -2], [0, 6], [-2, -10]].forEach(([a, b]) => ctx.fillRect(a, b, 3, 3)); }
  else if (t === 5) { ctx.fillStyle = '#2d2a33'; ctx.beginPath(); [[-18, -4], [-9, -17], [7, -15], [18, -3], [13, 14], [-6, 17], [-17, 9]].forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#55505e'; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(4, -11); ctx.lineTo(-2, -2); ctx.fill(); ctx.strokeStyle = '#ff6f91'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-5, 3); ctx.lineTo(5, 11); ctx.moveTo(5, 3); ctx.lineTo(-5, 11); ctx.stroke(); }
  else if (t === 6) { ctx.fillStyle = 'rgba(255,220,120,.35)'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill(); ctx.fillStyle = '#e0a96d'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill(); ctx.fillStyle = '#6b3f2a'; [[-7, -6], [6, -8], [8, 6], [-5, 8], [0, 0]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a, b, 3, 0, 7); ctx.fill(); }); }
  ctx.restore();
}
function newOrder() {
  kinds = Math.min(5, 3 + Math.floor(served / 3));
  need = [0, 0, 0, 0, 0]; got = [0, 0, 0, 0, 0];
  const total = Math.min(3 + Math.floor(served / 2), 9), nt = Math.min(kinds, served < 2 ? 2 : 3), pick = [];
  while (pick.length < nt) { const k = GM.ri(0, kinds - 1); if (!pick.includes(k)) pick.push(k); }
  for (let i = 0; i < total; i++) need[pick[i % nt]]++;
  wmax = Math.max(11, 22 - served * .5) + total * 1.5; warm = wmax;
}
function reset() { served = 0; score = 0; GM.score = 0; hearts = 3; combo = 0; popups = []; items = []; stack = []; contUsed = false; endT = 0; spawnT = .6; mug = { x: W / 2, tx: W / 2 }; newOrder(); }
const st = GM.flow({
  id: 'cocoacatch', title: 'Cocoa Catch', reset, titleSize: 66,
  help: ['Slide the mug to catch toppings', 'Fill the order card to serve the cocoa', 'Dodge the coal, catch warm cookies', 'Serve before the cocoa goes cold'],
  demo: () => { served = 4; newOrder(); need = [2, 1, 0, 2, 0]; got = [1, 1, 0, 0, 0]; stack = [0, 1]; score = 640; GM.score = score; warm = wmax * .65; mug.x = mug.tx = 230; items = [{ t: 3, x: 250, y: 610, vy: 0, sway: 0, ph: 0, rot: .3, vr: 0 }, { t: 5, x: 420, y: 470, vy: 0, sway: 0, ph: 0, rot: 0, vr: 0 }, { t: 0, x: 120, y: 380, vy: 0, sway: 0, ph: 0, rot: -.2, vr: 0 }, { t: 6, x: 330, y: 330, vy: 0, sway: 0, ph: 0, rot: 0, vr: 0 }]; spawnT = 99; }
});
reset();
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0;
function spawn() {
  const r = Math.random(), coalP = Math.min(.3, .16 + served * .01); let t;
  if (r < coalP) t = 5; else if (r < coalP + .04) t = 6;
  else { const rem = [0, 1, 2, 3, 4].filter(k => got[k] < need[k]); t = (rem.length && Math.random() < .6) ? rem[GM.ri(0, rem.length - 1)] : GM.ri(0, kinds - 1); }
  items.push({ t, x: GM.rand(50, W - 50), y: -30, vy: Math.min(560, 230 + served * 14) * GM.rand(.85, 1.15), sway: GM.rand(-30, 30), ph: Math.random() * 6, rot: 0, vr: GM.rand(-2, 2) });
}
function pop(x, y, txt, c) { popups.push({ x, y, t: 1.1, txt, c: c || '#fff3a0' }); }
function serve() {
  const p = 100 + Math.round(warm) * 5 + served * 10; score += p; GM.score = score; served++;
  GM.sfx.win(); GM.burst(mug.x, MUG_Y - 60, '#fff3a0', 24); pop(W / 2, 520, 'Order served! +' + p);
  stack = []; newOrder(); if (served % 5 === 0) GM.ad();
}
function catchIt(it) {
  it.done = true;
  if (it.t === 5) { hearts--; combo = 0; GM.sfx.bad(); shake = .3; flash = .25; pop(it.x, MUG_Y - 90, 'Coal!', '#ffb3c9'); if (hearts <= 0) endT = .6; return; }
  if (it.t === 6) { warm = wmax; score += 30; GM.score = score; GM.sfx.good(); GM.burst(it.x, MUG_Y - 50, '#ffd86b', 12); pop(it.x, MUG_Y - 90, 'Warm cookie! +30'); return; }
  if (got[it.t] < need[it.t]) {
    got[it.t]++; combo++; const p = Math.round(20 * (1 + Math.min(combo, 10) * .1)); score += p; GM.score = score;
    GM.sfx.good(); GM.burst(it.x, MUG_Y - 50, it.t === 0 ? '#ffd6e6' : TOPS[it.t].c, 8); pop(it.x, MUG_Y - 90, '+' + p);
    stack.push(it.t); if (stack.length > 7) stack.shift();
    if (need.every((v, i) => got[i] >= v)) serve();
  } else { score += 5; GM.score = score; GM.beep(420, .05, 'triangle', .06); pop(it.x, MUG_Y - 90, '+5', '#ffffff'); }
}
GM.on('move', p => { if (playing()) mug.tx = Math.max(64, Math.min(W - 64, p.x)); });
GM.on('down', p => { if (p.consumed || p.key || !playing()) return; mug.tx = Math.max(64, Math.min(W - 64, p.x)); });
function drawMug(x) {
  const y = MUG_Y;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 52, 66, 10, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ff8fb1'; ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(x + 62, y + 2, 22, -1.3, 1.3); ctx.stroke();
  GM.rr(x - 62, y - 46, 124, 96, 24, '#ff8fb1');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 62, y - 4, 124, 14);
  ctx.fillStyle = '#e8475f'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - 50 + i * 20, y + 3, 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffc0d4'; ctx.beginPath(); ctx.ellipse(x, y - 46, 62, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a32'; ctx.beginPath(); ctx.ellipse(x, y - 45, 54, 9, 0, 0, 7); ctx.fill();
  stack.forEach((t, i) => drawItem(t, x - 42 + i * 14, y - 52 - (i % 2) * 6, .55, (i - 3) * .2));
  if (warm / wmax > .4) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); const b = x + i * 22, ph = GM.t * 3 + i; ctx.moveTo(b, y - 70); ctx.quadraticCurveTo(b + Math.sin(ph) * 10, y - 90, b, y - 110); ctx.stroke(); } }
}
GM.start({
  update(dt) {
    for (const s of snow) { s.y += s.v * dt; s.x += Math.sin(GM.t + s.r) * 8 * dt; if (s.y > H) { s.y = -5; s.x = Math.random() * W; } }
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 300) GM.offer({ title: 'Out of hearts!', sub: 'One more heart to keep serving?', yes: 'Continue', onYes: () => { contUsed = true; hearts = 1; items = []; newOrder(); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    const k = GM.keys, dir = ((k.ArrowRight || k.d || k.D) ? 1 : 0) - ((k.ArrowLeft || k.a || k.A) ? 1 : 0);
    if (dir) mug.tx = Math.max(64, Math.min(W - 64, mug.tx + dir * 640 * dt));
    mug.x += (mug.tx - mug.x) * Math.min(1, dt * 18);
    warm -= dt;
    if (warm <= 0) { hearts--; combo = 0; GM.sfx.bad(); flash = .25; pop(W / 2, 520, 'The cocoa went cold!', '#ffb3c9'); stack = []; if (hearts <= 0) { endT = .6; return; } newOrder(); }
    spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = Math.max(.38, .85 - served * .025) * GM.rand(.8, 1.2); }
    for (const it of items) {
      it.y += it.vy * dt; it.x = Math.max(24, Math.min(W - 24, it.x + Math.sin(GM.t * 2 + it.ph) * it.sway * dt)); it.rot += it.vr * dt;
      if (!it.done && it.y > MUG_Y - 62 && it.y < MUG_Y - 20 && Math.abs(it.x - mug.x) < 64) { catchIt(it); if (endT > 0) break; }
      else if (!it.done && it.y > MUG_Y - 20 && it.y < MUG_Y + 10 && it.t !== 5 && got[it.t] < need[it.t]) combo = 0;
    }
    items = items.filter(it => !it.done && it.y < H + 40);
  },
  draw() {
    ctx.save(); if (shake > 0) ctx.translate(GM.rand(-6, 6), GM.rand(-6, 6));
    GM.bg('#2b2350', '#6a538f');
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (const s of snow) { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
    // garland of lights
    ctx.strokeStyle = '#3f7f5f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(W / 2, 30, W, 2); ctx.stroke();
    for (let i = 0; i < 9; i++) { const x = 30 + i * 60, y = 2 + 28 * (x / W) * (1 - x / W) * 2 + 7; ctx.fillStyle = ['#ffd86b', '#ff8fb1', '#8fd8ff', '#9fe39f'][i % 4]; ctx.globalAlpha = .6 + .4 * Math.sin(GM.t * 3 + i); ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    // counter
    ctx.fillStyle = '#b9805a'; ctx.fillRect(0, 905, W, 55); ctx.fillStyle = '#d49a6e'; ctx.fillRect(0, 898, W, 12);
    // order card
    GM.rr(40, 124, 460, 112, 26, 'rgba(255,255,255,.9)');
    GM.text('Order #' + (served + 1), W / 2, 146, 22, '#5a4060', 'center', '800');
    const ks = [0, 1, 2, 3, 4].filter(i => need[i] > 0), gap = 420 / ks.length;
    ks.forEach((t, j) => { const x = 60 + gap * j + gap / 2; drawItem(t, x - 26, 196, .9, 0); GM.text(got[t] + '/' + need[t], x + 22, 196, 26, got[t] >= need[t] ? '#3fbf7f' : '#5a4060', 'center', '800'); });
    GM.bar(60, 250, 420, 14, warm / wmax, warm / wmax < .3 ? '#ff6f91' : '#ffb36b');
    for (const it of items) drawItem(it.t, it.x, it.y, 1.1, it.rot);
    drawMug(mug.x);
    GM.text(String(score), W / 2, 40, 40, '#ffffff');
    GM.hearts(hearts, 3, 96);
    for (const p of popups) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t)); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    if (flash > 0) { ctx.fillStyle = 'rgba(255,80,120,' + flash + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    GM.drawOverlay();
  }
});
