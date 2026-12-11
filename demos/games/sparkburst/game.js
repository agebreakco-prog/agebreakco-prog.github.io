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

// New Year Sparkburst: rockets rise toward their dashed target rings; tap a rocket to burst it inside its ring. Perfect bursts set off chain reactions.
const { W, H, ctx } = GM;
const COLS = ['#ff8fb8', '#ffd86b', '#8fe0ff', '#b9a6ff', '#9be5b5', '#ffb38a'];
let rockets, sparks, rings, popups, stars, score, combo, bursts, level, spawnT, endT, contUsed, shake, sky;
sky = Array.from({ length: 70 }, (_, i) => ({ x: (i * 137) % W, y: (i * 71) % 560 + 10, r: .6 + (i % 3) * .5, p: i * 1.7 }));
const ROOFS = [[0, 820, 120, 760], [110, 840, 210, 790], [200, 800, 330, 740], [320, 830, 420, 780], [410, 810, 540, 750]];
function reset() {
  rockets = []; sparks = []; rings = []; popups = []; stars = 3; score = 0; GM.score = 0; combo = 0; bursts = 0; level = 1; spawnT = .6; endT = 0; contUsed = false; shake = 0;
}
function tol() { return Math.max(22, 46 - level * 2); }
function spawn() {
  const x = GM.rand(70, W - 70);
  if (rockets.some(r => Math.abs(r.x - x) < 70 && r.y > H - 200)) return;
  rockets.push({ x, y: H + 20, v: GM.rand(230, 280) + level * 14, ty: GM.rand(190, 520), c: COLS[GM.ri(0, COLS.length - 1)], gold: bursts > 4 && Math.random() < .1, wob: Math.random() * 6 });
}
const st = GM.flow({
  id: 'sparkburst', title: 'New Year Sparkburst', reset, titleSize: 46,
  help: ['Rockets rise toward their dashed rings', 'Tap a rocket when it reaches its ring', 'Perfect bursts set off nearby rockets', 'A missed rocket costs a star'],
  demo: () => {
    score = 37; GM.score = score; bursts = 22; level = 3; combo = 3;
    rockets.push({ x: 140, y: 420, v: 10, ty: 360, c: COLS[0], gold: false, wob: 1 }, { x: 400, y: 700, v: 10, ty: 300, c: COLS[2], gold: true, wob: 2 });
    setTimeout(() => { explode(300, 250, COLS[1], 1.2); explode(430, 180, COLS[3], 1); }, 1000); setTimeout(() => explode(130, 210, COLS[4], .9), 1250);
  }
});
reset();
function explode(x, y, c, k) {
  const n = 46;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = GM.rand(150, 260) * k; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, c: i % 5 === 0 ? '#ffffff' : c }); }
  rings.push({ x, y, t: 0, c });
}
function burst(r, how) {
  r.dead = true;
  const d = Math.abs(r.y - r.ty), T = tol();
  let pts, txt, col;
  if (how === 'chain') { pts = 2; txt = 'Chain +'; col = '#9be5b5'; }
  else if (d <= T * .35) { combo++; pts = 3 + Math.min(combo, 5); txt = 'Perfect! +'; col = '#ffe36b'; }
  else if (d <= T) { combo = 0; pts = 1; txt = 'Nice +'; col = '#ffffff'; }
  else {
    combo = 0; loseStar(r, r.y > r.ty ? 'Too early!' : 'Too late!');
    for (let i = 0; i < 10; i++) sparks.push({ x: r.x, y: r.y, vx: GM.rand(-60, 60), vy: GM.rand(-60, 40), life: .6, c: '#aaa' });
    return;
  }
  if (r.gold) pts *= 2;
  score += pts; GM.score = score; bursts++; level = 1 + Math.floor(bursts / 8);
  explode(r.x, r.y, r.gold ? '#ffd23f' : r.c, how === 'perfect' || txt[0] === 'P' ? 1.25 : 1);
  popups.push({ x: r.x, y: r.y - 40, t: 1, txt: txt + pts, c: col });
  if (txt[0] === 'P') GM.sfx.good(); else GM.beep(how === 'chain' ? 880 : 620, .09, 'triangle', .1);
  GM.beep(120, .25, 'sawtooth', .05, -60);
  if (bursts % 25 === 0) GM.ad();
  if (txt[0] === 'P' || how === 'chain') {
    for (const o of rockets) if (!o.dead && Math.hypot(o.x - r.x, o.y - r.y) < 120) burst(o, 'chain');
  }
}
function loseStar(r, txt) {
  stars--; shake = .3; GM.sfx.bad();
  popups.push({ x: Math.max(80, Math.min(W - 80, r.x)), y: Math.max(160, r.y - 30), t: 1, txt, c: '#ff8fa8' });
  if (stars <= 0) endT = .9;
}
GM.on('down', p => {
  if (p.consumed || st.scene !== 'play' || GM.offerState || endT > 0) return;
  let best = null, bd = 1e9;
  for (const r of rockets) {
    if (r.dead) continue;
    let d;
    if (p.key) d = Math.abs(r.y - r.ty);
    else { const dx = Math.abs(r.x - p.x), dy = Math.abs(r.y - p.y); if (dx > 80 || dy > 170) continue; d = dx + dy * .4; }
    if (d < bd) { bd = d; best = r; }
  }
  if (best) burst(best, 'tap');
});
function rocketShape(r) {
  const x = 0, y = 0; ctx.save(); ctx.translate(r.x + Math.sin(GM.t * 9 + r.wob) * 1.5, r.y); ctx.scale(1.4, 1.4);
  ctx.fillStyle = 'rgba(255,220,150,.5)';
  for (let i = 1; i < 7; i++) { ctx.globalAlpha = .5 - i * .06; ctx.beginPath(); ctx.arc(x + Math.sin(GM.t * 20 + i) * 3, y + 18 + i * 9, 4 - i * .4, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  GM.rr(x - 8, y - 14, 16, 30, 6, r.gold ? '#ffd23f' : r.c);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 8, y - 2, 16, 5);
  ctx.fillStyle = r.gold ? '#fff3c4' : '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 9, y - 12); ctx.lineTo(x, y - 28); ctx.lineTo(x + 9, y - 12); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + 2, y - 14, 6, 30);
  ctx.restore();
}
GM.start({
  update(dt) {
    shake = Math.max(0, shake - dt);
    for (const s of sparks) { s.vx *= 1 - 1.6 * dt; s.vy = s.vy * (1 - 1.6 * dt) + 120 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * .7; }
    sparks = sparks.filter(s => s.life > 0);
    for (const r of rings) r.t += dt * 1.8; rings = rings.filter(r => r.t < 1);
    for (const p of popups) { p.t -= dt * .9; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 10) GM.offer({ title: 'Out of stars!', sub: 'Get one star back and keep the show going?', yes: 'Continue', onYes: () => { contUsed = true; stars = 1; rockets = []; spawnT = 1; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(.5, 1.45 - level * .07) * GM.rand(.8, 1.2); }
    for (const r of rockets) {
      if (r.dead) continue;
      r.y -= r.v * dt;
      if (r.y < r.ty - tol()) { r.dead = true; combo = 0; loseStar(r, 'Missed!'); if (endT > 0) break; }
    }
    rockets = rockets.filter(r => !r.dead);
  },
  draw() {
    GM.bg('#141a4a', '#5b3f8f');
    for (const s of sky) { ctx.globalAlpha = .45 + .4 * Math.sin(GM.t * 2 + s.p); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,243,196,.9)'; ctx.beginPath(); ctx.arc(455, 120, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#141a4a'; ctx.beginPath(); ctx.arc(466, 112, 24, 0, 7); ctx.fill();
    const sx = shake > 0 ? GM.rand(-5, 5) : 0;
    ctx.save(); ctx.translate(sx, 0);
    // burst glow rings + sparks
    for (const r of rings) { ctx.globalAlpha = (1 - r.t) * .5; ctx.strokeStyle = r.c; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(r.x, r.y, 20 + r.t * 110, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (const s of sparks) { ctx.globalAlpha = Math.max(0, s.life); ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 + s.life * 2, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    // target rings + rockets
    const T = tol();
    for (const r of rockets) {
      const near = Math.max(0, 1 - Math.abs(r.y - r.ty) / 220);
      ctx.strokeStyle = `rgba(255,255,255,${.12 + near * .2})`; ctx.lineWidth = 2; ctx.setLineDash([4, 8]);
      ctx.beginPath(); ctx.moveTo(r.x, r.y - 30); ctx.lineTo(r.x, r.ty + 26); ctx.stroke();
      ctx.setLineDash([7, 6]); ctx.lineWidth = 3 + near * 2; ctx.strokeStyle = r.gold ? '#ffd23f' : r.c;
      ctx.globalAlpha = .45 + near * .55; ctx.beginPath(); ctx.arc(r.x, r.ty, 24 + (1 - near) * 6, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.arc(r.x, r.ty, T * .35 + 6, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      rocketShape(r);
    }
    // rooftops
    for (const [x0, y0, x1, y1] of ROOFS) {
      ctx.fillStyle = '#231a45'; ctx.beginPath(); ctx.moveTo(x0, H); ctx.lineTo(x0, y0); ctx.lineTo((x0 + x1) / 2, y1 - 40); ctx.lineTo(x1, y0); ctx.lineTo(x1, H); ctx.fill();
      ctx.fillStyle = '#eef4ff'; ctx.beginPath(); ctx.moveTo(x0 - 4, y0 + 2); ctx.lineTo((x0 + x1) / 2, y1 - 44); ctx.lineTo(x1 + 4, y0 + 2); ctx.lineTo(x1 - 6, y0 + 6); ctx.lineTo((x0 + x1) / 2, y1 - 32); ctx.lineTo(x0 + 6, y0 + 6); ctx.fill();
      for (let k = 0; k < 2; k++) { const wx = x0 + 22 + k * (x1 - x0 - 64); ctx.fillStyle = (k + x0) % 3 ? '#ffd86b' : '#ffb38a'; GM.rr(wx, y0 + 40, 20, 26, 4, ctx.fillStyle); }
    }
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(0, 930, W, 30);
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    ctx.restore();
    // HUD
    GM.text(String(score), W / 2, 60, 52, '#ffe36b');
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - 40 + i * 40, y = 112; ctx.fillStyle = i < stars ? '#ffd23f' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 6 : 14; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill();
    }
    if (st.scene === 'play' && combo > 1) GM.text('Combo x' + combo, W / 2, 150, 22, '#ffe9f3', 'center', '700');
    if (st.scene === 'play' && bursts < 2) GM.text('Tap a rocket inside its ring', W / 2, 610, 24, '#fff3c4', 'center', '700');
    GM.drawOverlay();
  }
});
