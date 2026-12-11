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

// Rockpool Finds: a hidden-object game in a sunny rock pool. Find the five pictured treasures among the shells and seaweed before the tide comes in.
const { W, H, ctx } = GM;
const SX = 16, SY = 140, SW = W - 32, SH = 610;
const TYPES = ['starfish', 'shell', 'crab', 'snail', 'urchin', 'fish', 'sanddollar', 'seahorse', 'button', 'key', 'ring', 'pearl', 'leaf', 'bottle'];
const COLS = ['#ff8f8f', '#ffb36b', '#ffd86b', '#8fe0a8', '#7fc8ff', '#c7a3ff', '#ff9ec0', '#f4f1e8'];
let objs, targets, rocks, weeds, round, timeLeft, score, popups, wrongs, hintT, hintUsed, contUsed, endT, found, nextT, combo, lastFind;
function makeRound() {
  const n = Math.min(46, 22 + round * 4), sz = Math.max(20, 32 - round * 1.5);
  objs = []; const used = new Set();
  let guard = 0;
  while (objs.length < n && guard++ < 4000) {
    const t = GM.ri(0, TYPES.length - 1), c = GM.ri(0, COLS.length - 1), key = t + '_' + c;
    if (used.has(key)) continue;
    const s = sz * GM.rand(.85, 1.2), x = GM.rand(SX + 30, SX + SW - 30), y = GM.rand(SY + 30, SY + SH - 30);
    if (objs.some(o => Math.hypot(o.x - x, o.y - y) < (o.s + s) * .95)) continue;
    used.add(key); objs.push({ t, c, x, y, s, r: GM.rand(-1, 1), found: false });
  }
  const pool = objs.slice().sort(() => Math.random() - .5); targets = pool.slice(0, 5);
  rocks = Array.from({ length: 7 }, () => ({ x: GM.rand(SX, SX + SW), y: GM.rand(SY, SY + SH), r: GM.rand(40, 80), k: Math.random() }));
  weeds = Array.from({ length: 6 + round * 2 }, () => ({ x: GM.rand(SX + 20, SX + SW - 20), y: GM.rand(SY + 80, SY + SH), h: GM.rand(70, 130), ph: Math.random() * 6, c: Math.random() < .5 ? '#3fa86b' : '#6cc68a' }));
  found = 0; hintUsed = false; hintT = 0; nextT = 0;
}
function reset() { round = 1; timeLeft = 60; score = 0; GM.score = 0; popups = []; wrongs = []; contUsed = false; endT = 0; combo = 0; lastFind = -9; makeRound(); }
const st = GM.flow({
  id: 'rockpoolfinds', title: 'Rockpool Finds', reset, titleSize: 56,
  help: ['Five treasures are hiding in the pool', 'Tap each one shown in the tray', 'Wrong taps cost 3 seconds', 'Find them all before the tide comes in!'],
  demo: () => { targets[0].found = true; targets[1].found = true; found = 2; score = 640; GM.score = score; timeLeft = 41; round = 3; }
});
reset();
const HB = { x: W - 108, y: 800, w: 88, h: 88 };
function tray(i) { return { x: 22 + i * 80, y: 800, w: 72, h: 88 }; }
function tap(p) {
  if (GM.hit(HB, p)) { useHint(); return; }
  if (p.y < SY || p.y > SY + SH) return;
  let best = null, bd = 1e9;
  for (const o of targets) if (!o.found) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < o.s * .9 + 12 && d < bd) { bd = d; best = o; } }
  if (best) {
    best.found = true; found++; const quick = GM.t - lastFind < 4; combo = quick ? combo + 1 : 1; lastFind = GM.t;
    const pts = 100 + Math.round(timeLeft) * 2 + (combo - 1) * 50; score += pts; GM.score = score;
    GM.sfx.good(); GM.burst(best.x, best.y, '#ffe36b', 16); popups.push({ x: best.x, y: best.y - 30, t: 1, txt: (combo > 1 ? 'Quick! ' : '') + '+' + pts, c: '#ffe36b' });
    if (found >= 5) { const bonus = Math.round(timeLeft) * 5 + 200; score += bonus; GM.score = score; GM.sfx.win(); popups.push({ x: W / 2, y: SY + SH / 2, t: 1.8, txt: 'Pool cleared! +' + bonus, c: '#ffffff' }); nextT = 1.6; }
    return;
  }
  timeLeft = Math.max(0, timeLeft - 3); GM.sfx.bad(); wrongs.push({ x: p.x, y: p.y, t: .8 }); combo = 0;
}
function useHint() {
  if (hintUsed || nextT > 0) return; const o = targets.find(o => !o.found); if (!o) return;
  hintUsed = true; hintT = 2.5; GM.beep(880, .15, 'sine', .1, 300);
}
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0;
GM.on('down', p => { if (p.consumed || p.key || !playing() || nextT > 0) return; tap(p); });
GM.on('key', k => { if (playing() && (k === 'h' || k === 'H')) useHint(); });
function drawObj(o, x, y, s, sil) {
  const col = sil ? '#2b3550' : COLS[o.c], dk = sil ? '#2b3550' : 'rgba(0,0,0,.25)';
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.r); const k = s / 30; ctx.scale(k, k);
  ctx.fillStyle = col; ctx.strokeStyle = dk; ctx.lineWidth = 2.5;
  switch (TYPES[o.t]) {
    case 'starfish': ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 28; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); if (!sil) { ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(-Math.PI / 2 + i * 1.257) * 12, Math.sin(-Math.PI / 2 + i * 1.257) * 12, 2.2, 0, 7); ctx.fill(); } } break;
    case 'shell': ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(-26, -6); ctx.quadraticCurveTo(0, -36, 26, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(0, 20); ctx.lineTo(i * 10, -18); } ctx.stroke(); break;
    case 'crab': ctx.beginPath(); ctx.ellipse(0, 4, 22, 15, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(-24, -14, 8, 0, 7); ctx.arc(24, -14, 8, 0, 7); ctx.fill(); ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-18, 8 + i * 5); ctx.lineTo(-30, 14 + i * 6); ctx.moveTo(18, 8 + i * 5); ctx.lineTo(30, 14 + i * 6); } ctx.stroke(); if (!sil) { ctx.fillStyle = '#2b3550'; ctx.beginPath(); ctx.arc(-6, -6, 3, 0, 7); ctx.arc(6, -6, 3, 0, 7); ctx.fill(); } break;
    case 'snail': ctx.beginPath(); ctx.ellipse(2, 16, 26, 7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(2, 0, 17, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(2, 0, 10, 0, 5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(-26, -6); ctx.moveTo(-16, 12); ctx.lineTo(-18, -8); ctx.stroke(); break;
    case 'urchin': ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? 14 : 27; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'fish': ctx.beginPath(); ctx.ellipse(-4, 0, 20, 12, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(28, -12); ctx.lineTo(28, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); if (!sil) { ctx.fillStyle = '#2b3550'; ctx.beginPath(); ctx.arc(-14, -3, 2.6, 0, 7); ctx.fill(); } break;
    case 'sanddollar': ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.257; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } ctx.stroke(); break;
    case 'seahorse': ctx.beginPath(); ctx.arc(2, -16, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, -18); ctx.lineTo(22, -14); ctx.lineTo(9, -11); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 2, 10, 16, .15, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(-2, 16); ctx.quadraticCurveTo(-4, 30, 8, 28); ctx.stroke(); break;
    case 'button': ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = sil ? '#5a6688' : 'rgba(0,0,0,.3)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(i % 2 ? 6 : -6, i < 2 ? -6 : 6, 3.5, 0, 7); ctx.fill(); } break;
    case 'key': ctx.beginPath(); ctx.arc(-14, 0, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillRect(-4, -4, 32, 8); ctx.fillRect(18, 4, 4, 9); ctx.fillRect(24, 4, 4, 6); break;
    case 'ring': ctx.lineWidth = 7; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 4, 17, 0, 7); ctx.stroke(); ctx.fillStyle = sil ? col : '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(9, -14); ctx.lineTo(0, -6); ctx.lineTo(-9, -14); ctx.closePath(); ctx.fill(); break;
    case 'pearl': ctx.beginPath(); ctx.moveTo(-26, 6); ctx.quadraticCurveTo(0, 30, 26, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-26, 2); ctx.quadraticCurveTo(0, -26, 26, 2); ctx.stroke(); ctx.fillStyle = sil ? col : '#ffffff'; ctx.beginPath(); ctx.arc(0, 4, 8, 0, 7); ctx.fill(); break;
    case 'leaf': ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(22, 0, 0, 26); ctx.quadraticCurveTo(-22, 0, 0, -26); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 30); ctx.stroke(); break;
    case 'bottle': GM.rr(-10, -10, 20, 34, 7, col); ctx.fillRect(-5, -24, 10, 16); ctx.fillStyle = sil ? col : '#c58a4a'; ctx.fillRect(-6, -28, 12, 6); if (!sil) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-6, 0, 12, 10); } break;
  }
  ctx.restore();
}
GM.start({
  update(dt) {
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    for (const w of wrongs) w.t -= dt; wrongs = wrongs.filter(w => w.t > 0);
    hintT = Math.max(0, hintT - dt);
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && found < 5 && score >= 300) GM.offer({ title: 'The tide is in!', sub: 'Get 20 more seconds?', yes: 'Continue', onYes: () => { contUsed = true; timeLeft = 20; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    if (nextT > 0) { nextT -= dt; if (nextT <= 0) { round++; timeLeft = Math.min(90, timeLeft + 35); makeRound(); if (round % 3 === 0) GM.ad(); } return; }
    timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; endT = .6; GM.sfx.bad(); }
  },
  draw() {
    GM.bg('#9fdcf0', '#f6e2b8');
    GM.rr(SX - 6, SY - 6, SW + 12, SH + 12, 30, '#d9c3a0');
    ctx.save(); GM.rr(SX, SY, SW, SH, 26, '#f3dfb5'); ctx.clip();
    const g = ctx.createRadialGradient(W / 2, SY + SH / 2, 60, W / 2, SY + SH / 2, 360); g.addColorStop(0, 'rgba(120,210,230,.55)'); g.addColorStop(1, 'rgba(120,210,230,.15)'); ctx.fillStyle = g; ctx.fillRect(SX, SY, SW, SH);
    for (const r of rocks) { ctx.fillStyle = r.k < .5 ? '#b9b3c4' : '#a8a2b8'; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .7, r.k * 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(r.x - r.r * .25, r.y - r.r * .25, r.r * .4, r.r * .2, r.k * 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(SX + (i * 97 + GM.t * 12) % SW, SY + (i * 151) % SH, 28, 5, 0, 0, 7); ctx.fill(); }
    for (const o of objs) if (!o.found) drawObj(o, o.x, o.y, o.s, false);
    for (const w of weeds) { ctx.strokeStyle = w.c; ctx.lineWidth = 7; ctx.globalAlpha = .82; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.quadraticCurveTo(w.x + Math.sin(GM.t * 1.3 + w.ph) * 22, w.y - w.h / 2, w.x + Math.sin(GM.t * 1.1 + w.ph) * 30, w.y - w.h); ctx.stroke(); ctx.globalAlpha = 1; }
    if (hintT > 0) { const o = targets.find(o => !o.found); if (o) { ctx.strokeStyle = 'rgba(255,255,255,' + (.5 + .5 * Math.sin(GM.t * 12)) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(o.x, o.y, o.s + 14 + hintT * 10, 0, 7); ctx.stroke(); } }
    for (const w of wrongs) { ctx.strokeStyle = 'rgba(224,71,91,' + w.t + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(w.x - 14, w.y - 14); ctx.lineTo(w.x + 14, w.y + 14); ctx.moveTo(w.x + 14, w.y - 14); ctx.lineTo(w.x - 14, w.y + 14); ctx.stroke(); GM.text('-3s', w.x, w.y - 28, 22, '#ff8fa8'); }
    ctx.restore();
    // tide timer
    GM.rr(80, 100, W - 160, 22, 11, 'rgba(0,0,0,.15)'); GM.rr(80, 100, Math.max(22, (W - 160) * Math.min(1, timeLeft / 60)), 22, 11, timeLeft < 10 ? '#e0475b' : '#4fb8d8');
    GM.text(Math.ceil(timeLeft) + 's', W - 52, 111, 22, '#ffffff');
    GM.text('Pool ' + round, 52, 111, 20, '#ffffff', 'center', '700');
    // tray
    GM.rr(12, 790, W - 24, 108, 22, 'rgba(255,255,255,.75)');
    targets.forEach((o, i) => { const b = tray(i); GM.rr(b.x, b.y, b.w, b.h, 16, o.found ? '#c9f0d6' : '#ffffff'); drawObj(o, b.x + b.w / 2, b.y + b.h / 2, 26, false); if (o.found) { ctx.strokeStyle = '#3fbf7f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(b.x + 20, b.y + 50); ctx.lineTo(b.x + 34, b.y + 66); ctx.lineTo(b.x + 60, b.y + 30); ctx.stroke(); } });
    GM.rr(HB.x, HB.y, HB.w, HB.h, 18, hintUsed ? 'rgba(0,0,0,.12)' : '#ffd86b'); GM.text(hintUsed ? '-' : '?', HB.x + HB.w / 2, HB.y + 38, 40, '#ffffff'); GM.text('hint', HB.x + HB.w / 2, HB.y + 72, 18, '#ffffff', 'center', '700');
    GM.text('Find ' + found + '/5', W / 2, 925, 24, '#5a6688', 'center', '800');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t)); GM.text(p.txt, p.x, p.y, 30, p.c); ctx.globalAlpha = 1; }
    GM.text(String(score), W / 2, 54, 46, '#ffffff');
    GM.drawOverlay();
  }
});
