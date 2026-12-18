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

// Frog Chorus: rhythm-tap game. Rings close in on five singing frogs in time with the beat; tap each frog as its ring lands to keep the pond's harmony going.
const { W, H, ctx } = GM;
const PADS = [0, 1, 2, 3, 4].map(k => { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; return { x: 270 + Math.cos(a) * 175, y: 545 + Math.sin(a) * 175, j: 0, c: ['#ff9ec0', '#ffc36b', '#7fdcb8', '#8fc8ff', '#c3a6ff'][k], f: [262, 294, 330, 392, 440][k] }; });
const KEYS = { '1': 0, '2': 1, '3': 2, '4': 3, '5': 4, a: 0, s: 1, d: 2, f: 3, g: 4, A: 0, S: 1, D: 2, F: 3, G: 4 };
let notes, songT, beatT, beatN, bpm, harmony, combo, score, popups, contUsed, endT, lastFrog, pulse, hits;
function reset() { notes = []; songT = 0; beatT = 1.6; beatN = 0; bpm = 84; harmony = 100; combo = 0; score = 0; GM.score = 0; popups = []; contUsed = false; endT = 0; lastFrog = -1; pulse = 0; hits = 0; }
const approach = () => Math.max(.75, 1.35 * 84 / bpm);
const st = GM.flow({
  id: 'frogchorus', title: 'Frog Chorus', reset, titleSize: 62,
  help: ['Rings close in on the frogs with the beat', 'Tap a frog just as its ring lands', 'Keys: 1-5 or A S D F G', 'Misses lower the harmony bar'],
  demo: () => { songT = 20; bpm = 100; score = 4850; GM.score = score; combo = 23; harmony = 82; notes = [{ t: 20.15, f: 1 }, { t: 20.45, f: 3 }, { t: 20.8, f: 0 }]; beatT = 1e9; }
});
reset();
function pickFrog() { let f; do f = GM.ri(0, 4); while (f === lastFrog); lastFrog = f; return f; }
function schedule() {
  while (beatT < songT + 3) {
    const den = Math.min(.92, .5 + beatN * .006), off = Math.min(.5, beatN * .005);
    if (beatN % 32 > 1 && Math.random() < den) notes.push({ t: beatT, f: pickFrog() });
    if (beatN > 16 && Math.random() < off) notes.push({ t: beatT + 30 / bpm, f: pickFrog() });
    beatT += 60 / bpm; beatN++;
    if (beatN % 16 === 0) bpm = Math.min(150, bpm + 4);
    if (beatN % 64 === 0) GM.ad();
  }
}
function tap(f) {
  if (!playing()) return;
  const pd = PADS[f]; pd.j = .25;
  const n = notes.filter(n => n.f === f && !n.done).sort((a, b) => a.t - b.t)[0];
  const d = n ? songT - n.t : 9;
  if (Math.abs(d) <= .2) {
    n.done = true; hits++;
    const perfect = Math.abs(d) <= .085, mult = 1 + Math.min(3, Math.floor(combo / 10) * .5);
    const pts = Math.round((perfect ? 100 : 50) * mult); score += pts; GM.score = score; combo++;
    harmony = Math.min(100, harmony + (perfect ? 3 : 1.5));
    popups.push({ x: pd.x, y: pd.y - 70, t: .8, txt: perfect ? 'Perfect!' : 'Good', c: perfect ? '#fff3a0' : '#ffffff' });
    GM.beep(pd.f * 2, .18, 'triangle', .14, perfect ? 40 : -20); GM.burst(pd.x, pd.y - 30, pd.c, perfect ? 12 : 6);
  } else { harmony = Math.max(0, harmony - 2); GM.beep(pd.f, .06, 'square', .05); }
}
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0;
GM.on('down', p => { if (p.consumed || p.key || !playing()) return; let best = -1, bd = 95; PADS.forEach((pd, i) => { const d = Math.hypot(p.x - pd.x, p.y - pd.y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) tap(best); });
GM.on('key', k => { if (KEYS[k] !== undefined) tap(KEYS[k]); });
function frog(pd, i) {
  const j = pd.j > 0 ? Math.sin(pd.j / .25 * Math.PI) * 14 : 0, x = pd.x, y = pd.y - j;
  ctx.fillStyle = '#5fbf7a'; ctx.beginPath(); ctx.ellipse(pd.x, pd.y + 14, 72, 46, 0, .35, Math.PI * 2 - .2); ctx.lineTo(pd.x, pd.y + 14); ctx.fill();
  ctx.strokeStyle = '#4aa865'; ctx.lineWidth = 2; for (let q = 0; q < 5; q++) { ctx.beginPath(); ctx.moveTo(pd.x, pd.y + 14); ctx.lineTo(pd.x + Math.cos(q * 1.2 + 1) * 60, pd.y + 14 + Math.sin(q * 1.2 + 1) * 38); ctx.stroke(); }
  ctx.fillStyle = '#7fd08f'; ctx.beginPath(); ctx.ellipse(x, y, 40, 32, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#d9f5c9'; ctx.beginPath(); ctx.ellipse(x, y + 10, 26, 18, 0, 0, 7); ctx.fill();
  for (const s of [-1, 1]) { ctx.fillStyle = '#7fd08f'; ctx.beginPath(); ctx.arc(x + s * 20, y - 28, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s * 20, y - 28, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#2b2030'; ctx.beginPath(); ctx.arc(x + s * 20, y - 27, 5, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,140,170,.55)'; ctx.beginPath(); ctx.arc(x + s * 26, y - 4, 7, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#2b2030'; ctx.lineWidth = 3; ctx.beginPath(); if (pd.j > 0) ctx.ellipse(x, y - 4, 9, 7, 0, 0, 7); else ctx.arc(x, y - 8, 10, .3, Math.PI - .3); ctx.stroke();
  ctx.fillStyle = pd.c; ctx.beginPath(); ctx.arc(x, y + 8, 8, 0, 7); ctx.fill();
  GM.text(String(i + 1), pd.x, pd.y + 66, 20, 'rgba(255,255,255,.75)', 'center', '800');
}
GM.start({
  update(dt) {
    for (const p of popups) { p.t -= dt * .9; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    for (const pd of PADS) pd.j = Math.max(0, pd.j - dt);
    if (st.scene !== 'play' || GM.offerState || location.hash === '#demo2') return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 2000) GM.offer({ title: 'The pond went quiet!', sub: 'Fill the harmony bar and keep singing?', yes: 'Continue', onYes: () => { contUsed = true; harmony = 60; notes = notes.filter(n => n.t > songT + 1.2); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    const prevBeat = Math.floor((songT - 1.6) * bpm / 60);
    songT += dt; schedule();
    if (Math.floor((songT - 1.6) * bpm / 60) !== prevBeat && songT > 1.6) { pulse = 1; GM.beep(110, .06, 'sine', .05); }
    pulse = Math.max(0, pulse - dt * 4);
    for (const n of notes) if (!n.done && songT - n.t > .2) { n.done = true; n.miss = true; combo = 0; harmony -= 10; popups.push({ x: PADS[n.f].x, y: PADS[n.f].y - 70, t: .7, txt: 'Miss', c: '#ffb3c9' }); GM.beep(140, .12, 'sawtooth', .05); }
    notes = notes.filter(n => !n.done || songT - n.t < .3);
    if (harmony <= 0) { harmony = 0; endT = .8; GM.sfx.bad(); }
  },
  draw() {
    GM.bg('#cfe9f5', '#e7dcf6');
    ctx.fillStyle = 'rgba(120,190,220,.45)'; ctx.beginPath(); ctx.ellipse(270, 560, 260 + pulse * 6, 300 + pulse * 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; for (let q = 0; q < 4; q++) { const r = (((GM.t * 30 + q * 60) % 240) + 240) % 240; ctx.globalAlpha = 1 - r / 240; ctx.beginPath(); ctx.ellipse(270, 560, r, r * .6, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffb3c9'; for (let q = 0; q < 3; q++) { const fx = [70, 470, 90][q], fy = [860, 880, 230][q]; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(fx + Math.cos(k) * 12, fy + Math.sin(k) * 8, 12, 7, k, 0, 7); ctx.fill(); } }
    PADS.forEach(frog);
    const A = approach();
    for (const n of notes) {
      if (n.done) continue; const k = (n.t - songT) / A; if (k > 1) continue;
      const pd = PADS[n.f], r = 46 + Math.max(0, k) * 110;
      ctx.strokeStyle = pd.c; ctx.lineWidth = 7; ctx.globalAlpha = Math.min(1, (1 - k) * 2); ctx.beginPath(); ctx.arc(pd.x, pd.y, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    PADS.forEach(pd => { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(pd.x, pd.y, 46, 0, 7); ctx.stroke(); ctx.setLineDash([]); });
    GM.text(String(score), W / 2, 56, 48, '#ffffff');
    GM.bar(110, 100, 320, 22, harmony / 100, harmony < 30 ? '#ff6f91' : '#7fdcb8');
    GM.text('Harmony', W / 2, 140, 20, '#6a7aa0', 'center', '800');
    if (combo >= 5) GM.text('Combo ' + combo, W / 2, 560, 34, '#ffffff');
    GM.text(Math.round(bpm) + ' bpm', W / 2, 600, 20, 'rgba(255,255,255,.8)', 'center', '700');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t)); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    GM.drawOverlay();
  }
});
