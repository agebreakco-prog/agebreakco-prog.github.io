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

// Stocking Sort: hang the gifts so that every stocking holds a single colour before the candle burns down.
const { W, H, ctx } = GM;
const COLS = ['#e8475f', '#3fbf7f', '#3f8fe0', '#ffc23f', '#ff8fc8', '#9b6fe0', '#2fc4c4'];
const BODY = ['#d94b5b', '#4f9f74', '#6a7fd0', '#c6587f'];
const CAP = 4;
let tubes, pos, sel, level, score, timer, tmax, hist, clearT, endT, contUsed, popups, hint, nColors, shakeI = -1, shakeT = 0;
const full = s => s.length === CAP && s.every(c => c === s[0]);
const done = t => t.every(s => !s.length || full(s));
function topRun(s) { let n = 1; while (n < s.length && s[s.length - 1 - n] === s[s.length - 1]) n++; return n; }
function moveCount(t, a, b, strict) {
  const A = t[a], B = t[b]; if (a === b || !A.length || full(A) || B.length >= CAP) return 0;
  const c = A[A.length - 1]; if (B.length && B[B.length - 1] !== c) return 0;
  const run = topRun(A); if (strict && !B.length && run === A.length) return 0;
  return Math.min(run, CAP - B.length);
}
function solve(t0, cap) {
  const seen = new Set(), path = []; let nodes = 0; cap = cap || 25000;
  const key = t => t.map(s => s.join('')).sort().join('|');
  function dfs(t) {
    if (done(t)) return true; if (++nodes > cap) return false;
    const k = key(t); if (seen.has(k)) return false; seen.add(k);
    const mv = [];
    for (let a = 0; a < t.length; a++) { let emptySeen = false; for (let b = 0; b < t.length; b++) { if (!t[b].length) { if (emptySeen) continue; } const n = moveCount(t, a, b, true); if (!t[b].length) emptySeen = true; if (n) mv.push([a, b, n, t[b].length ? 0 : 1]); } }
    mv.sort((x, y) => x[3] - y[3]);
    for (const [a, b, n] of mv) { const nt = t.map(s => s.slice()); for (let i = 0; i < n; i++) nt[b].push(nt[a].pop()); path.push([a, b]); if (dfs(nt)) return true; path.pop(); }
    return false;
  }
  return dfs(t0.map(s => s.slice())) ? path.slice() : null;
}
function gen(k) {
  for (let tries = 0; tries < 30; tries++) {
    const pool = []; for (let c = 0; c < k; c++) for (let i = 0; i < CAP; i++) pool.push(c);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const t = []; for (let i = 0; i < k; i++) t.push(pool.slice(i * CAP, i * CAP + CAP)); t.push([], []);
    if (t.some(s => s.length && full(s))) continue;
    if (solve(t)) return t;
  }
  const t = []; for (let c = 0; c < k; c++) t.push([c, c, c, c].map((v, i) => (c + i) % k)); t.push([], [], []); return t;
}
function layout() {
  const n = tubes.length, rows = n > 5 ? 2 : 1, per = Math.ceil(n / rows), sw = Math.min(92, (W - 40) / per - 14); pos = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), c = i % per, cnt = r === rows - 1 ? n - per * (rows - 1) : per, gap = (W - cnt * sw) / (cnt + 1);
    pos.push({ x: gap + c * (gap + sw), y: rows === 1 ? 330 : 205 + r * 300, w: sw, h: 250 });
  }
}
function nextLevel() {
  level++; nColors = Math.min(7, 2 + level); tubes = gen(nColors); layout();
  tmax = 40 + nColors * 14; timer = tmax; hist = []; sel = -1; hint = null; clearT = 0;
}
function reset() { level = 0; score = 0; GM.score = 0; popups = []; contUsed = false; endT = 0; nextLevel(); }
const st = GM.flow({
  id: 'stockingsort', title: 'Stocking Sort', reset, titleSize: 62,
  help: ['Tap a stocking to lift its top gift', 'Tap another stocking to drop it in', 'Gifts only go on the same colour', 'Fill each stocking with one colour'],
  demo: () => { level = 3; nColors = 5; tubes = [[0, 1, 2, 3], [4, 0, 1], [2, 2, 4, 3], [3, 1, 0], [4, 4, 1], [3, 2], [0]]; layout(); sel = 1; score = 860; GM.score = score; timer = tmax * .7; }
});
reset();
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0 && clearT <= 0;
function pop(x, y, txt, c) { popups.push({ x, y, t: 1.2, txt, c: c || '#fff3a0' }); }
function win() {
  const p = 100 + level * 20 + Math.round(timer) * 3; score += p; GM.score = score; clearT = 1.8;
  GM.sfx.win(); GM.burst(W / 2, 420, '#fff3a0', 30); pop(W / 2, 470, 'All sorted! +' + p);
}
function tap(i) {
  if (!playing() || i < 0 || i >= tubes.length) return;
  const T = tubes[i];
  if (sel < 0) { if (T.length && !full(T)) { sel = i; GM.sfx.tap(); } return; }
  if (sel === i) { sel = -1; return; }
  const n = moveCount(tubes, sel, i, false);
  if (n) {
    hist.push(tubes.map(s => s.slice())); const A = tubes[sel]; for (let k = 0; k < n; k++) T.push(A.pop());
    GM.beep(380 + T.length * 70, .07, 'triangle', .1); sel = -1; hint = null;
    if (full(T)) { const p = pos[i]; GM.burst(p.x + p.w / 2, p.y + 60, COLS[T[0]], 18); GM.sfx.good(); score += 20; GM.score = score; pop(p.x + p.w / 2, p.y - 20, '+20'); }
    if (done(tubes)) win();
  } else { GM.sfx.bad(); shakeI = i; shakeT = .3; sel = (T.length && !full(T)) ? i : -1; }
}
function undo() { if (!playing() || !hist.length) return; tubes = hist.pop(); sel = -1; hint = null; GM.sfx.tap(); }
function askHint() {
  if (!playing()) return;
  GM.offer({
    title: 'Need a hint?', sub: 'Watch a short ad to see the next move', yes: 'Watch ad', onYes: () => {
      const p = solve(tubes, 60000);
      if (p && p.length) hint = { a: p[0][0], b: p[0][1], t: 5 }; else pop(W / 2, 470, 'Stuck - try Undo', '#ffb3c9');
    }
  });
}
const UNDO = { x: 40, y: 850, w: 210, h: 70 }, HINT = { x: 290, y: 850, w: 210, h: 70 };
function hitTube(p) { return pos.findIndex(q => p.x >= q.x - 6 && p.x <= q.x + q.w + 6 && p.y >= q.y - 50 && p.y <= q.y + q.h + 10); }
GM.on('down', p => {
  if (p.consumed || p.key || !playing()) return;
  if (GM.hit(UNDO, p)) return undo(); if (GM.hit(HINT, p)) return askHint();
  const i = hitTube(p); if (i >= 0) tap(i); else sel = -1;
});
GM.on('key', k => { const n = parseInt(k, 10); if (n >= 1 && n <= 9) tap(n - 1); if (k === 'z' || k === 'Z' || k === 'Backspace') undo(); if (k === 'h' || k === 'H') askHint(); });
const SYM = [
  (s) => { ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill(); },
  (s) => { ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, s * .8); ctx.lineTo(-s, s * .8); ctx.fill(); },
  (s) => { ctx.fillRect(-s * .8, -s * .8, s * 1.6, s * 1.6); },
  (s) => { ctx.beginPath(); ctx.moveTo(0, -s * 1.1); ctx.lineTo(s, 0); ctx.lineTo(0, s * 1.1); ctx.lineTo(-s, 0); ctx.fill(); },
  (s) => { GM.heart(0, -s, s * 2, '#ffffff'); },
  (s) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .45 : s * 1.1, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); },
  (s) => { ctx.fillRect(-s, -s * .3, s * 2, s * .6); ctx.fillRect(-s * .3, -s, s * .6, s * 2); },
];
function gift(c, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  GM.rr(-s / 2, -s / 2 + 4, s, s - 4, 8, COLS[c]);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-4, -s / 2 + 4, 8, s - 4);
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-8, -s / 2 + 2, 8, 5, -.5, 0, 7); ctx.ellipse(8, -s / 2 + 2, 8, 5, .5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.translate(s * .26, s * .12); SYM[c](s * .14);
  ctx.restore();
}
function stocking(i) {
  const p = pos[i], T = tubes[i], sx = shakeI === i && shakeT > 0 ? Math.sin(shakeT * 60) * 5 : 0, x = p.x + sx, sealed = full(T);
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + p.w / 2, p.y - 18); ctx.lineTo(x + p.w / 2, p.y); ctx.stroke();
  const body = BODY[i % BODY.length];
  ctx.fillStyle = body; ctx.globalAlpha = .55;
  GM.rr(x + 6, p.y + 24, p.w - 12, 206, 18, body);
  ctx.beginPath(); ctx.ellipse(x + p.w * .62, p.y + 222, p.w * .52, 26, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = sealed ? '#ffd86b' : (sel === i ? '#ffffff' : 'rgba(255,255,255,.35)'); ctx.lineWidth = sealed || sel === i ? 5 : 3; GM.rr(x + 6, p.y + 24, p.w - 12, 206, 18); ctx.stroke();
  const gs = Math.min(40, p.w - 26);
  T.forEach((c, k) => { if (sel === i && k === T.length - 1) return; gift(c, x + p.w / 2, p.y + 200 - k * 44, gs); });
  GM.rr(x, p.y, p.w, 34, 14, '#ffffff'); ctx.fillStyle = 'rgba(200,210,230,.6)'; for (let d = 0; d < 4; d++) { ctx.beginPath(); ctx.arc(x + 12 + d * (p.w - 24) / 3, p.y + 17, 4, 0, 7); ctx.fill(); }
  if (sealed) { ctx.fillStyle = '#ffd86b'; ctx.save(); ctx.translate(x + p.w / 2, p.y + 17); ctx.rotate(GM.t); SYM[5](12); ctx.restore(); }
  if (sel === i && T.length) gift(T[T.length - 1], x + p.w / 2, p.y - 40 + Math.sin(GM.t * 6) * 4, gs);
  if (pos.length <= 9) GM.text(String(i + 1), x + p.w / 2, p.y + 250, 18, 'rgba(255,255,255,.6)', 'center', '700');
  if (hint && hint.t > 0 && (hint.a === i || hint.b === i)) { ctx.strokeStyle = hint.a === i ? '#7fdcb8' : '#ffd86b'; ctx.lineWidth = 6; ctx.globalAlpha = .5 + .5 * Math.sin(GM.t * 8); GM.rr(x - 4, p.y - 8, p.w + 8, 250, 20); ctx.stroke(); ctx.globalAlpha = 1; }
}
GM.start({
  update(dt) {
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    shakeT = Math.max(0, shakeT - dt); if (hint) hint.t -= dt;
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score > 0) GM.offer({ title: 'The candle burned out!', sub: '+30 seconds to finish the mantel?', yes: 'Continue', onYes: () => { contUsed = true; timer = 30; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    if (clearT > 0) { clearT -= dt; if (clearT <= 0) { if (level % 3 === 0) GM.ad(); nextLevel(); } return; }
    timer -= dt; if (timer <= 0) { timer = 0; sel = -1; endT = .5; GM.sfx.bad(); }
  },
  draw() {
    GM.bg('#3a2350', '#7a3f5f');
    // fireplace wall
    ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < H; y += 40) for (let x = (y / 40) % 2 ? 0 : -40; x < W; x += 80) ctx.fillRect(x + 2, y + 2, 76, 36);
    const rows = pos.length > 5 ? [205, 505] : [330];
    rows.forEach(y => { GM.rr(10, y - 34, W - 20, 22, 8, '#a86a45'); ctx.fillStyle = '#7f4d30'; ctx.fillRect(16, y - 14, W - 32, 6); });
    pos.forEach((p, i) => stocking(i));
    GM.text(String(score), W / 2, 40, 40, '#ffffff');
    GM.text('Night ' + level, W / 2, 92, 26, '#ffe9f3', 'center', '800');
    // candle timer
    const f = Math.max(0, timer / tmax);
    GM.bar(110, 124, 320, 14, f, f < .25 ? '#ff6f91' : '#ffd86b');
    ctx.fillStyle = '#ff9f43'; ctx.beginPath(); ctx.ellipse(110 + 320 * f, 118, 6, 11 + Math.sin(GM.t * 12) * 2, 0, 0, 7); ctx.fill();
    GM.button('Undo', UNDO.x + UNDO.w / 2, UNDO.y + UNDO.h / 2, UNDO.w, UNDO.h, '#c3a6ff');
    GM.button('Hint', HINT.x + HINT.w / 2, HINT.y + HINT.h / 2, HINT.w, HINT.h, '#3fbf7f');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t)); GM.text(p.txt, p.x, p.y, 30, p.c); ctx.globalAlpha = 1; }
    if (clearT > 0) { ctx.fillStyle = 'rgba(40,20,60,.45)'; ctx.fillRect(0, 380, W, 160); GM.text('Night ' + level + ' done!', W / 2, 430, 46, '#fff3a0'); GM.text('Next mantel coming up', W / 2, 490, 26, '#ffffff', 'center', '600'); }
    GM.drawOverlay();
  }
});
