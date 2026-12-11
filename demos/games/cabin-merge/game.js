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

// Cozy Cabin Merge: the sled keeps delivering decorations to the cabin shelves; merge matching pairs into cosier ones before the shelves fill up.
const { W, H, ctx } = GM;
const COLS = 5, ROWS = 6, CS = 92, GX = (W - COLS * CS) / 2, GY = 250;
const NAMES = ['Pinecone', 'Candle', 'Mitten', 'Cocoa', 'Lantern', 'Wreath', 'Snow globe', 'Little tree', 'Gold star'];
const BG = ['#f1e2cf', '#fbe3e8', '#e3f1ea', '#f6e6d8', '#fff1c9', '#e2f0e2', '#e3ecfb', '#e6f4e6', '#fff3c4'];
let grid, sel, drag, cursor, score, best, deliv, timer, interval, popups, contUsed, endT, sled, flash, embers;
function empties() { const e = []; for (let i = 0; i < grid.length; i++) if (grid[i] < 0) e.push(i); return e; }
function reset() {
  grid = new Array(COLS * ROWS).fill(-1); sel = -1; drag = null; cursor = 12; score = 0; GM.score = 0; best = 0; deliv = 0; timer = 1.2; interval = 2.4; popups = []; contUsed = false; endT = 0; sled = null; flash = 0;
  for (let i = 0; i < 4; i++) deliver(true);
}
embers = Array.from({ length: 12 }, (_, i) => ({ x: 60 + i * 37, y: 200 - (i * 13) % 60, s: 1 + i % 2 }));
const st = GM.flow({
  id: 'cabinmerge', title: 'Cozy Cabin Merge', reset, titleSize: 50,
  help: ['The sled keeps bringing decorations', 'Drag or tap two matching items to merge', 'Each merge makes something cosier', 'Do not let the shelves fill up!'],
  demo: () => { const d = [0, 1, 0, 2, -1, 3, 1, -1, 4, 0, -1, 2, 5, 1, 0, 6, -1, 3, -1, 1, 0, -1, 2, 4, -1, 1, -1, 0, 7, -1]; grid = d.slice(); score = 142; GM.score = score; best = 7; sel = 3; deliv = 30; }
});
reset();
function deliver(quiet) {
  const e = empties();
  if (!e.length) { endT = .9; flash = 1; GM.sfx.bad(); popups.push({ x: W / 2, y: GY + 270, t: 1.5, txt: 'Shelves are full!', c: '#ff8fa8' }); return; }
  const c = e[GM.ri(0, e.length - 1)], r = Math.random();
  grid[c] = deliv > 40 && r < .06 ? 2 : r < .22 ? 1 : 0; deliv++;
  if (!quiet) { sled = { c, t: 0 }; GM.beep(700, .05, 'triangle', .06); }
}
function cellAt(p) { const c = Math.floor((p.x - GX) / CS), r = Math.floor((p.y - GY) / CS); return c >= 0 && c < COLS && r >= 0 && r < ROWS ? r * COLS + c : -1; }
const cx = i => GX + (i % COLS) * CS + CS / 2, cy = i => GY + Math.floor(i / COLS) * CS + CS / 2;
function act(a, b) {
  if (a === b || grid[a] < 0) return;
  if (grid[b] < 0) { grid[b] = grid[a]; grid[a] = -1; GM.sfx.tap(); return; }
  if (grid[b] === grid[a]) {
    const t = grid[a]; grid[a] = -1;
    if (t >= 8) { grid[b] = -1; const pts = 1000; score += pts; GM.score = score; GM.sfx.win(); GM.burst(cx(b), cy(b), '#ffd23f', 30); popups.push({ x: cx(b), y: cy(b) - 30, t: 1.4, txt: 'Coziest! +' + pts, c: '#ffe36b' }); return; }
    grid[b] = t + 1; const pts = Math.pow(2, t + 1); score += pts; GM.score = score;
    if (t + 1 > best) { best = t + 1; if (best >= 3) popups.push({ x: W / 2, y: GY - 30, t: 1.4, txt: 'New: ' + NAMES[best] + '!', c: '#ffe36b' }); if (best >= 4) GM.ad(); }
    GM.beep(440 + t * 70, .09, 'triangle', .12); setTimeout(() => GM.beep(660 + t * 70, .1, 'triangle', .1), 60);
    GM.burst(cx(b), cy(b), ['#ffd23f', '#ff8fa8', '#8fe0a8'][t % 3], 12);
    popups.push({ x: cx(b), y: cy(b) - 30, t: .9, txt: '+' + pts, c: '#ffffff' });
    return;
  }
  const tmp = grid[b]; grid[b] = grid[a]; grid[a] = tmp; GM.sfx.tap();
}
function tapCell(c) {
  if (c < 0) return;
  if (sel >= 0 && sel !== c) { act(sel, c); sel = -1; return; }
  if (sel === c) { sel = -1; return; }
  if (grid[c] >= 0) sel = c;
}
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0;
GM.on('down', p => {
  if (p.consumed || !playing()) return;
  if (p.key) { tapCell(cursor); return; }
  const c = cellAt(p); if (c < 0) return;
  if (sel >= 0 && sel !== c) { act(sel, c); sel = -1; return; }
  if (grid[c] >= 0) drag = { from: c, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false };
  else sel = -1;
});
GM.on('move', p => { if (!drag) return; drag.x = p.x; drag.y = p.y; if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 14) drag.moved = true; });
GM.on('up', p => {
  if (!drag || p.key) return;
  const d = drag; drag = null; if (!playing()) return;
  if (d.moved) { const c = cellAt(p); if (c >= 0 && c !== d.from) act(d.from, c); sel = -1; }
  else sel = sel === d.from ? -1 : d.from;
});
GM.on('key', k => {
  if (!playing()) return;
  const r = Math.floor(cursor / COLS), c = cursor % COLS;
  if (k === 'ArrowLeft' || k === 'a') cursor = r * COLS + Math.max(0, c - 1);
  if (k === 'ArrowRight' || k === 'd') cursor = r * COLS + Math.min(COLS - 1, c + 1);
  if (k === 'ArrowUp' || k === 'w') cursor = Math.max(0, r - 1) * COLS + c;
  if (k === 'ArrowDown' || k === 's') cursor = Math.min(ROWS - 1, r + 1) * COLS + c;
});
function drawItem(t, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (t === 0) { ctx.fillStyle = '#8a5a35'; ctx.beginPath(); ctx.ellipse(0, 4, 16, 22, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#b07a4a'; for (let r = 0; r < 4; r++) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(k * 8, -10 + r * 9, 5, 4, 0, 0, Math.PI); ctx.fill(); } ctx.fillStyle = '#3fa86b'; ctx.beginPath(); ctx.ellipse(6, -20, 8, 4, -.5, 0, 7); ctx.fill(); }
  else if (t === 1) { GM.rr(-11, -10, 22, 32, 5, '#fff5e0'); ctx.fillStyle = '#e0475b'; ctx.fillRect(-11, 0, 22, 4); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(0, -20, 6, 11 + Math.sin(GM.t * 9) * 1.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.ellipse(0, -18, 3, 6, 0, 0, 7); ctx.fill(); }
  else if (t === 2) { ctx.fillStyle = '#e0475b'; ctx.beginPath(); ctx.ellipse(2, -2, 15, 19, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-13, 0, 6, 10, -.6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-12, 14, 28, 9); ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-4 + i * 7, -4, 2.5, 0, 7); ctx.fill(); } }
  else if (t === 3) { GM.rr(-16, -12, 28, 32, 6, '#4a78d6'); ctx.strokeStyle = '#4a78d6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(14, 2, 8, -1.4, 1.4); ctx.stroke(); ctx.fillStyle = '#7a4b2a'; ctx.fillRect(-14, -12, 24, 5); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-6, -14, 5, 0, 7); ctx.arc(2, -15, 5, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -22); ctx.quadraticCurveTo(-8, -28, -2, -32); ctx.stroke(); }
  else if (t === 4) { ctx.fillStyle = '#2b3a6e'; ctx.fillRect(-14, -18, 28, 6); ctx.fillRect(-14, 16, 28, 6); ctx.strokeStyle = '#2b3a6e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -22, 7, Math.PI, 0); ctx.stroke(); ctx.fillStyle = 'rgba(255,214,107,.9)'; ctx.fillRect(-11, -12, 22, 28); ctx.fillStyle = '#ff9f43'; ctx.beginPath(); ctx.ellipse(0, 4, 4, 8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#2b3a6e'; ctx.fillRect(-1.5, -12, 3, 28); }
  else if (t === 5) { ctx.strokeStyle = '#2f7a4a'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.stroke(); ctx.fillStyle = '#e0475b'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.cos(i) * 17, Math.sin(i) * 17, 3, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.ellipse(-7, 19, 8, 5, -.5, 0, 7); ctx.ellipse(7, 19, 8, 5, .5, 0, 7); ctx.fill(); }
  else if (t === 6) { ctx.fillStyle = '#7a4b2a'; GM.rr(-18, 12, 36, 12, 4, '#7a4b2a'); ctx.fillStyle = 'rgba(180,215,255,.8)'; ctx.beginPath(); ctx.arc(0, -4, 19, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 10, 15, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#2f7a4a'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(8, 6); ctx.lineTo(-8, 6); ctx.fill(); ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.sin(GM.t + i * 2) * 12, -14 + ((GM.t * 10 + i * 7) % 24), 1.6, 0, 7); ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-9, -14, 4, 7, .5, 0, 7); ctx.fill(); }
  else if (t === 7) { ctx.fillStyle = '#7a4b2a'; ctx.fillRect(-4, 14, 8, 9); GM.rr(-10, 20, 20, 6, 2, '#e0475b'); ctx.fillStyle = '#2f7a4a'; for (let i = 0; i < 3; i++) { const w = 20 - i * 5, y0 = 14 - i * 11; ctx.beginPath(); ctx.moveTo(0, y0 - 16); ctx.lineTo(w, y0); ctx.lineTo(-w, y0); ctx.fill(); } ['#ffd23f', '#e0475b', '#7fd6ff', '#ff8fb8'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc([-8, 7, -3, 10][i], [8, 5, -6, -1][i] + (i > 2 ? 4 : 0), 2.6, 0, 7); ctx.fill(); }); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -26, 4, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 23; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-5, -6, 4, 0, 7); ctx.fill(); }
  ctx.restore();
}
GM.start({
  update(dt) {
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; }
    popups = popups.filter(p => p.t > 0);
    for (const e of embers) { e.y -= 20 * dt; if (e.y < 150) e.y = 215; }
    flash = Math.max(0, flash - dt);
    if (sled) { sled.t += dt * 2.5; if (sled.t >= 1) sled = null; }
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 60) GM.offer({ title: 'No more room!', sub: 'Clear the pinecones and candles?', yes: 'Continue', onYes: () => { contUsed = true; for (let i = 0; i < grid.length; i++) if (grid[i] <= 1) grid[i] = -1; timer = 2; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    interval = Math.max(.85, 2.4 - deliv * .012);
    timer -= dt; if (timer <= 0) { timer = interval; deliver(false); }
  },
  draw() {
    // cabin wall (logs), window, fireplace
    GM.bg('#8a5a3b', '#5a3524');
    for (let y = 0; y < H; y += 44) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, y + 38, W, 6); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, y + 4, W, 8); }
    GM.rr(24, 112, 150, 118, 10, '#3a2418'); ctx.fillStyle = '#ff9f43'; ctx.beginPath(); ctx.moveTo(60, 228); ctx.quadraticCurveTo(80, 160 + Math.sin(GM.t * 6) * 6, 100, 228); ctx.quadraticCurveTo(120, 170 + Math.cos(GM.t * 5) * 6, 140, 228); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(78, 228); ctx.quadraticCurveTo(98, 190, 118, 228); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,.8)'; for (const e of embers) if (e.x < 160) { ctx.beginPath(); ctx.arc(e.x, e.y, e.s, 0, 7); ctx.fill(); }
    GM.rr(370, 110, 140, 120, 10, '#e9d3b4'); ctx.fillStyle = '#2b3a6e'; ctx.fillRect(380, 120, 120, 100); ctx.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(385 + (i * 41) % 110, 125 + ((GM.t * 25 + i * 31) % 95), 2, 0, 7); ctx.fill(); } ctx.fillStyle = '#e9d3b4'; ctx.fillRect(437, 120, 6, 100);
    // shelves
    GM.rr(GX - 12, GY - 12, COLS * CS + 24, ROWS * CS + 24, 18, 'rgba(40,22,14,.55)');
    for (let i = 0; i < grid.length; i++) {
      const x = GX + (i % COLS) * CS, y = GY + Math.floor(i / COLS) * CS;
      GM.rr(x + 4, y + 4, CS - 8, CS - 8, 16, grid[i] >= 0 ? BG[grid[i]] : 'rgba(255,240,220,.12)');
      if (i === sel) GM.rr(x + 4, y + 4, CS - 8, CS - 8, 16, null, '#ffd23f');
      if (drag && drag.moved && i === drag.from) continue;
      if (grid[i] >= 0) { const pop = sled && sled.c === i ? Math.min(1, sled.t * 1.4) : 1; drawItem(grid[i], x + CS / 2, y + CS / 2 + 2, 1.35 * pop); }
    }
    // matching hint for the selected item
    if (sel >= 0 && grid[sel] >= 0) for (let i = 0; i < grid.length; i++) if (i !== sel && grid[i] === grid[sel]) { ctx.fillStyle = 'rgba(255,211,63,.9)'; ctx.beginPath(); ctx.arc(GX + (i % COLS) * CS + CS - 16, GY + Math.floor(i / COLS) * CS + 16, 6, 0, 7); ctx.fill(); }
    if (st.scene === 'play' && GM.keys && (GM.keys.ArrowLeft || GM.keys.ArrowRight || GM.keys.ArrowUp || GM.keys.ArrowDown || cursor !== 12)) { const x = GX + (cursor % COLS) * CS, y = GY + Math.floor(cursor / COLS) * CS; ctx.setLineDash([6, 6]); GM.rr(x + 2, y + 2, CS - 4, CS - 4, 18, null, '#ffffff'); ctx.setLineDash([]); }
    if (drag && drag.moved && grid[drag.from] >= 0) drawItem(grid[drag.from], drag.x, drag.y, 1.6);
    if (flash > 0) { ctx.fillStyle = 'rgba(224,71,91,' + flash * .35 + ')'; ctx.fillRect(GX - 12, GY - 12, COLS * CS + 24, ROWS * CS + 24); }
    // delivery bar
    const by = 856;
    GM.rr(30, by, W - 60, 22, 11, 'rgba(0,0,0,.3)');
    const free = empties().length;
    GM.rr(30, by, Math.max(22, (W - 60) * (1 - Math.max(0, timer) / interval)), 22, 11, free <= 4 ? '#e0475b' : '#8fe0a8');
    GM.text('Next delivery  ·  ' + free + ' free spots', W / 2, by + 52, 22, free <= 4 ? '#ffb3c0' : '#ffe9d6', 'center', '700');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    GM.text(String(score), W / 2, 60, 50, '#ffe36b');
    if (st.scene === 'play') { GM.text('Best: ' + NAMES[best], W / 2, 106, 22, '#ffe9d6', 'center', '700'); }
    if (st.scene === 'play' && deliv < 8 && score === 0) GM.text('Tap two matching items to merge', W / 2, GY - 26, 22, '#fff3c4', 'center', '700');
    GM.drawOverlay();
  }
});
