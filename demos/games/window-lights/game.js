/* Kit add-on: pause button (top-left) + P/Esc key, auto-pause when the tab is hidden,
   raw 'key' events, GM.timeScale (test fast-forward). Works on top of gm.js. */
(function () {
  const { W, H, ctx } = GM;
  const cv = document.getElementById('c');
  const pb = { x: 14, y: 14, w: 56, h: 56 };
  let userPause = false, justPaused = false;
  GM.timeScale = 1;
  const playing = () => GM.state && GM.state.scene === 'play' && !GM.offerState;
  GM.setPause = function (on) {
    if (on && !playing()) return;
    userPause = on; GM.paused = on; justPaused = on;
    if (on) setTimeout(() => { justPaused = false; }, 30);
  };
  GM.on('down', p => { if (p.consumed || p.key) return; if (playing() && GM.hit(pb, p)) { p.consumed = true; GM.setPause(true); } });
  cv.addEventListener('pointerdown', () => { if (userPause && !justPaused) GM.setPause(false); });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' || ((e.key === 'p' || e.key === 'P') && !GM.pKeyFree)) { GM.setPause(!userPause); return; }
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

// Cozy Window Lights: tapping a window flips it and its neighbours. Light every window in the house within the move limit.
const { W, H, ctx } = GM;
const GX = 70, GY = 300, GS = 400;
let n, lit, glow, scr, taps, moves, par, level, hearts, score, hints, hintCell, cur, solvedT, failT, endT, contUsed, popups, pets, shake;
function cells() { return n * n; }
function newPuzzle() {
  n = level <= 2 ? 3 : level <= 6 ? 4 : 5;
  const k = Math.min(cells() - 2, 2 + Math.floor(level * .8));
  for (let tries = 0; tries < 50; tries++) {
    lit = new Array(cells()).fill(1); scr = new Array(cells()).fill(0);
    const idx = [...Array(cells()).keys()].sort(() => Math.random() - .5).slice(0, k);
    for (const i of idx) { scr[i] = 1; flip(i, true); }
    if (lit.some(v => !v)) break;
  }
  glow = lit.map(v => v); taps = new Array(cells()).fill(0);
  par = k; moves = k + 3 + Math.floor(n / 2) - Math.min(2, Math.floor(level / 6));
  hintCell = -1; cur = Math.floor(cells() / 2);
  pets = Array.from({ length: cells() }, () => Math.random() < .25 ? GM.ri(0, 2) : -1);
}
function flip(i, quiet) {
  const r = Math.floor(i / n), c = i % n;
  for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
    lit[rr * n + cc] ^= 1;
  }
  if (!quiet) GM.beep(lit[i] ? 700 : 420, .06, 'triangle', .08);
}
function reset() { level = 1; hearts = 3; score = 0; GM.score = 0; hints = 3; solvedT = 0; failT = 0; endT = 0; contUsed = false; popups = []; shake = 0; newPuzzle(); }
const st = GM.flow({
  id: 'windowlights', title: 'Cozy Window Lights', reset, titleSize: 46,
  help: ['Tap a window to flip it and its neighbours', 'Light up every window in the house', 'Finish within the move limit', 'Stuck? Tap Hint'],
  demo: () => { level = 5; score = 64; GM.score = score; newPuzzle(); hintCell = scr.findIndex(v => v); }
});
reset();
function cellRect(i) { const s = GS / n, r = Math.floor(i / n), c = i % n; return { x: GX + c * s, y: GY + r * s, w: s, h: s }; }
const hintBtn = { x: 190, y: 800, w: 160, h: 64 };
function busy() { return st.scene !== 'play' || GM.offerState || solvedT > 0 || failT > 0 || endT > 0; }
function tapCell(i) {
  flip(i); taps[i] ^= 1; moves--; if (i === hintCell) hintCell = -1;
  if (lit.every(v => v)) {
    const pts = 10 + moves * 3 + (n - 3) * 5; score += pts; GM.score = score;
    popups.push({ x: W / 2, y: GY - 40, t: 1.4, txt: 'All cozy! +' + pts, c: '#ffe36b' });
    GM.sfx.win(); solvedT = 1.1; for (let j = 0; j < cells(); j++) { const r = cellRect(j); if (j % 2 === 0) GM.burst(r.x + r.w / 2, r.y + r.h / 2, '#ffd86b', 5); }
  } else if (moves <= 0) {
    hearts--; shake = .35; GM.sfx.bad(); failT = 1.1;
    popups.push({ x: W / 2, y: GY - 40, t: 1.4, txt: 'Out of moves!', c: '#ff8fa8' });
  }
}
function useHint() {
  if (hints <= 0 || hintCell >= 0) return;
  const need = []; for (let i = 0; i < cells(); i++) if (scr[i] ^ taps[i]) need.push(i);
  if (!need.length) return;
  hintCell = need[GM.ri(0, need.length - 1)]; hints--; GM.sfx.tap();
}
GM.on('down', p => {
  if (p.consumed || busy()) return;
  if (p.key) { tapCell(cur); return; }
  if (GM.hit(hintBtn, p)) { useHint(); return; }
  if (p.x < GX || p.y < GY || p.x >= GX + GS || p.y >= GY + GS) return;
  const s = GS / n, i = Math.floor((p.y - GY) / s) * n + Math.floor((p.x - GX) / s);
  cur = i; tapCell(i);
});
GM.on('swipe', d => {
  if (busy()) return;
  let r = Math.floor(cur / n), c = cur % n;
  if (d === 'left') c = Math.max(0, c - 1); if (d === 'right') c = Math.min(n - 1, c + 1);
  if (d === 'up') r = Math.max(0, r - 1); if (d === 'down') r = Math.min(n - 1, r + 1);
  cur = r * n + c;
});
GM.on('key', k => { if ((k === 'h' || k === 'H') && !busy()) useHint(); });
function drawWindow(i) {
  const R = cellRect(i), pad = R.w * .14, x = R.x + pad, y = R.y + pad, w = R.w - pad * 2, h = R.h - pad * 2, g = glow[i];
  if (g > .05) { ctx.globalAlpha = g * .35; ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * .85, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  GM.rr(x - 6, y - 6, w + 12, h + 12, 10, '#f3e3d0');
  const gr = ctx.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, mix('#2b2350', '#ffe9a8', g)); gr.addColorStop(1, mix('#3b3170', '#ffc46b', g));
  ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
  // curtains
  ctx.fillStyle = mix('#4a3f7a', '#ff9ec0', g);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * .3, y); ctx.quadraticCurveTo(x + w * .12, y + h * .5, x + w * .22, y + h); ctx.lineTo(x, y + h); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w * .7, y); ctx.quadraticCurveTo(x + w * .88, y + h * .5, x + w * .78, y + h); ctx.lineTo(x + w, y + h); ctx.fill();
  // little silhouette inside lit windows
  if (pets[i] >= 0 && g > .5) {
    ctx.fillStyle = `rgba(90,50,60,${(g - .5) * 1.4})`; const cx = x + w / 2, by = y + h;
    if (pets[i] === 0) { ctx.beginPath(); ctx.ellipse(cx, by - h * .16, w * .14, h * .14, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx + w * .1, by - h * .34, w * .09, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx + w * .04, by - h * .4); ctx.lineTo(cx + w * .07, by - h * .5); ctx.lineTo(cx + w * .11, by - h * .42); ctx.moveTo(cx + w * .12, by - h * .42); ctx.lineTo(cx + w * .17, by - h * .5); ctx.lineTo(cx + w * .19, by - h * .38); ctx.fill(); }
    else if (pets[i] === 1) { GM.rr(cx - w * .1, by - h * .2, w * .2, h * .2, 4, ctx.fillStyle); ctx.beginPath(); ctx.ellipse(cx, by - h * .3, w * .16, h * .13, 0, 0, 7); ctx.fill(); }
    else { ctx.fillRect(cx - 1, by - h * .5, 3, h * .5); ctx.beginPath(); ctx.moveTo(cx - w * .15, by - h * .5); ctx.lineTo(cx + w * .15, by - h * .5); ctx.lineTo(cx + w * .08, by - h * .7); ctx.lineTo(cx - w * .08, by - h * .7); ctx.fill(); }
  }
  ctx.fillStyle = '#f3e3d0'; ctx.fillRect(x + w / 2 - 3, y, 6, h); ctx.fillRect(x, y + h / 2 - 3, w, 6);
  GM.rr(x - 10, y + h + 2, w + 20, 10, 4, '#e0c6a8');
  if (i === hintCell) { ctx.strokeStyle = `rgba(127,214,168,${.6 + .4 * Math.sin(GM.t * 8)})`; ctx.lineWidth = 6; ctx.strokeRect(x - 10, y - 10, w + 20, h + 20); }
  if (i === cur && GM.keys.__kb) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(R.x + 3, R.y + 3, R.w - 6, R.h - 6); }
}
window.addEventListener('keydown', e => { if (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Enter') GM.keys.__kb = true; });
window.addEventListener('pointerdown', () => { GM.keys.__kb = false; });
function hx(c) { return [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)); }
function mix(a, b, t) { const A = hx(a), B = hx(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
const STARS = Array.from({ length: 40 }, (_, i) => [(i * 113) % W, (i * 41) % 200 + 10, i]);
GM.start({
  update(dt) {
    shake = Math.max(0, shake - dt);
    for (let i = 0; i < glow.length; i++) glow[i] += (lit[i] - glow[i]) * Math.min(1, dt * 9);
    for (const p of popups) { p.t -= dt * .9; p.y -= 25 * dt; } popups = popups.filter(p => p.t > 0);
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 30) GM.offer({ title: 'Lights out!', sub: 'Get one heart back and keep going?', yes: 'Continue', onYes: () => { contUsed = true; hearts = 1; newPuzzle(); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    if (solvedT > 0) { solvedT -= dt; if (solvedT <= 0) { level++; if (level % 3 === 0) hints++; if (level % 4 === 0) GM.ad(); newPuzzle(); } }
    if (failT > 0) { failT -= dt; if (failT <= 0) { if (hearts <= 0) endT = .3; else newPuzzle(); } }
  },
  draw() {
    GM.bg('#3b2a7a', '#c98fb8');
    for (const [x, y, i] of STARS) { ctx.globalAlpha = .4 + .4 * Math.sin(GM.t * 1.5 + i); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
    const sx = shake > 0 ? GM.rand(-5, 5) : 0;
    ctx.save(); ctx.translate(sx, 0);
    // house: roof, chimney, walls
    ctx.fillStyle = '#8a5a7a'; ctx.fillRect(400, 150, 40, 90);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(420 + Math.sin(GM.t + i) * 8 + i * 6, 130 - i * 26 - (GM.t * 10 % 26), 10 + i * 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#c96b7a'; ctx.beginPath(); ctx.moveTo(20, 280); ctx.lineTo(W / 2, 160); ctx.lineTo(W - 20, 280); ctx.fill();
    ctx.fillStyle = '#e07f8f'; ctx.fillRect(20, 272, W - 40, 12);
    GM.rr(GX - 30, GY - 16, GS + 60, GS + 120, 10, '#f7d9c4');
    ctx.fillStyle = 'rgba(200,150,130,.25)'; for (let y = GY; y < GY + GS + 100; y += 26) ctx.fillRect(GX - 30, y, GS + 60, 2);
    for (let i = 0; i < cells(); i++) drawWindow(i);
    // door step + bushes + ground
    ctx.fillStyle = '#7fc8a0'; ctx.fillRect(0, GY + GS + 100, W, H); ctx.fillStyle = '#9be5b5';
    for (const x of [30, 90, 450, 510]) { ctx.beginPath(); ctx.arc(x, GY + GS + 100, 34, Math.PI, 0); ctx.fill(); }
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 32, p.c); ctx.globalAlpha = 1; }
    ctx.restore();
    // HUD
    GM.text('Level ' + level, W / 2, 46, 34, '#ffffff');
    GM.text(String(score), W / 2, 92, 40, '#ffe36b');
    for (let i = 0; i < 3; i++) { const x = W / 2 - 40 + i * 40, y = 136; ctx.fillStyle = i < hearts ? '#ff6f91' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(x - 6, y - 4, 8, 0, 7); ctx.arc(x + 6, y - 4, 8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x, y + 14); ctx.lineTo(x + 14, y); ctx.fill(); }
    if (st.scene === 'play') {
      GM.rr(170, 744, 200, 40, 20, 'rgba(255,255,255,.3)');
      GM.text('Moves left: ' + Math.max(0, moves), W / 2, 764, 24, moves <= 2 ? '#ff6f91' : '#3b2a7a', 'center', '800');
      GM.rr(hintBtn.x, hintBtn.y + 5, hintBtn.w, hintBtn.h, 20, 'rgba(0,0,0,.2)');
      GM.rr(hintBtn.x, hintBtn.y, hintBtn.w, hintBtn.h, 20, hints > 0 ? '#7fd6a8' : '#b8b0c8');
      GM.text('Hint x' + hints, W / 2, hintBtn.y + 32, 28);
      if (level === 1 && moves > par + 2) GM.text('Tap a window: it flips with its neighbours', W / 2, 900, 20, '#ffffff', 'center', '700');
    }
    GM.drawOverlay();
  }
});
