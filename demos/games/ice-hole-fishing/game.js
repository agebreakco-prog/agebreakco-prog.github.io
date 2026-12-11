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

// Ice Hole Fishing: hold to lower the hook through the ice hole, let go to reel up. Hook fish, avoid the spiky puffers, beat the clock.
const { W, H, ctx } = GM;
const HX = W / 2, ICE = 330, BOT = 910;
const KINDS = [
  { n: 'minnow', d: [380, 520], w: 34, h: 16, v: [70, 110], pts: 1, c: '#8fe0ff', f: '#5fb8e0' },
  { n: 'perch', d: [500, 700], w: 50, h: 24, v: [60, 95], pts: 2, c: '#ffd86b', f: '#e0a84a' },
  { n: 'trout', d: [680, 870], w: 66, h: 28, v: [50, 85], pts: 3, c: '#ff9ec0', f: '#d9709a' },
];
let fish, hookY, hold, caught, worms, time, score, combo, catches, level, spawnT, endT, contUsed, shake, popups, bubbles, flakes, snapT;
flakes = Array.from({ length: 40 }, (_, i) => ({ x: (i * 89) % W, y: (i * 37) % 300, s: 1 + (i % 3) }));
function reset() {
  fish = []; hookY = ICE + 10; hold = false; caught = null; worms = 3; time = 45; score = 0; GM.score = 0; combo = 0; catches = 0; level = 1; spawnT = 0; endT = 0; contUsed = false; shake = 0; popups = []; bubbles = []; snapT = 0;
  for (let i = 0; i < 5; i++) spawn(GM.rand(40, W - 40));
}
function spawn(x0) {
  const r = Math.random(), dir = Math.random() < .5 ? 1 : -1;
  let k;
  if (r < Math.min(.3, .1 + level * .03)) k = { n: 'puffer', d: [420, 860], w: 40, h: 40, v: [45, 75], pts: 0, c: '#c7a3ff', f: '#9a7ad6' };
  else if (r > .96) k = { n: 'golden', d: [760, 880], w: 56, h: 24, v: [110, 140], pts: 6, c: '#ffd23f', f: '#e0a800' };
  else k = KINDS[GM.ri(0, Math.min(2, Math.floor(r * 3 + level * .1)))];
  const sp = GM.rand(k.v[0], k.v[1]) * (1 + level * .06);
  fish.push({ k, x: x0 != null ? x0 : (dir > 0 ? -60 : W + 60), y: GM.rand(k.d[0], k.d[1]), dir, v: sp, ph: Math.random() * 6 });
}
const st = GM.flow({
  id: 'icehole', title: 'Ice Hole Fishing', reset, titleSize: 54,
  help: ['Hold to lower the hook, let go to reel up', 'Bring fish up through the ice hole', 'Deeper fish are worth more', 'Spiky puffers snap your line!'],
  demo: () => { score = 21; GM.score = score; catches = 9; time = 38; hookY = 610; caught = null; fish.push({ k: KINDS[2], x: 300, y: 610, dir: -1, v: 0, ph: 0 }); }
});
reset();
function setHold(on) { if (st.scene === 'play' && !GM.offerState) hold = on; }
GM.on('down', p => { if (p.consumed) return; setHold(true); });
GM.on('up', () => { hold = false; });
function addTime(s) { time = Math.min(60, time + s); }
function drawFish(f) {
  const k = f.k, x = f.x, y = f.y + Math.sin(GM.t * 3 + f.ph) * 3;
  ctx.save(); ctx.translate(x, y); ctx.scale(f.dir, 1);
  if (k.n === 'puffer') {
    ctx.fillStyle = k.f; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.lineTo(Math.cos(a + .13) * 27, Math.sin(a + .13) * 27); ctx.lineTo(Math.cos(a + .26) * 16, Math.sin(a + .26) * 16); ctx.fill(); }
    ctx.fillStyle = k.c; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, -5, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1f4f'; ctx.beginPath(); ctx.arc(10, -5, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a1f4f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(12, 6, 4, 3.6, 5.8); ctx.stroke();
  } else {
    const w = k.w, h = k.h;
    ctx.fillStyle = k.f; ctx.beginPath(); ctx.moveTo(-w * .42, 0); ctx.lineTo(-w * .78, -h * .55 + Math.sin(GM.t * 10 + f.ph) * 3); ctx.lineTo(-w * .78, h * .55 + Math.sin(GM.t * 10 + f.ph) * 3); ctx.fill();
    ctx.fillStyle = k.c; ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(w * .05, -h * .16, w * .3, h * .14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = k.f; ctx.beginPath(); ctx.moveTo(-w * .1, -h * .45); ctx.lineTo(w * .1, -h * .8); ctx.lineTo(w * .2, -h * .42); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w * .3, -h * .1, Math.max(3, h * .17), 0, 7); ctx.fill();
    ctx.fillStyle = '#2a1f4f'; ctx.beginPath(); ctx.arc(w * .32, -h * .1, Math.max(1.6, h * .09), 0, 7); ctx.fill();
    if (k.n === 'golden') { ctx.fillStyle = '#fff'; ctx.globalAlpha = .5 + .5 * Math.sin(GM.t * 8); ctx.beginPath(); ctx.arc(-w * .1, -h * .1, 3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  ctx.restore();
}
GM.start({
  update(dt) {
    shake = Math.max(0, shake - dt); snapT = Math.max(0, snapT - dt);
    for (const p of popups) { p.t -= dt * .9; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    for (const f of flakes) { f.y += (18 + f.s * 10) * dt; if (f.y > ICE) f.y = -5; }
    for (const b of bubbles) { b.y -= 50 * dt; b.x += Math.sin(GM.t * 4 + b.y * .05) * 10 * dt; } bubbles = bubbles.filter(b => b.y > ICE + 6);
    if (Math.random() < dt * 2) bubbles.push({ x: GM.rand(20, W - 20), y: BOT, r: GM.rand(2, 5) });
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 10) GM.offer({ title: worms <= 0 ? 'Out of bait!' : "Time's up!", sub: 'Get 15 more seconds and a fresh worm?', yes: 'Continue', onYes: () => { contUsed = true; time = 15; worms = Math.max(1, worms); caught = null; hookY = ICE + 10; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    time -= dt;
    if (time <= 0) { time = 0; endT = .8; GM.sfx.bad(); popups.push({ x: W / 2, y: 260, t: 1.2, txt: "Time's up!", c: '#ff8fa8' }); return; }
    const down = hold || GM.keys['ArrowDown'] || GM.keys['s'];
    if (snapT > 0) hookY = Math.max(ICE + 10, hookY - 700 * dt);
    else if (down && !caught) hookY = Math.min(BOT, hookY + (250 + level * 8) * dt);
    else hookY = Math.max(ICE + 10, hookY - (caught ? 300 : 380) * dt);
    spawnT -= dt;
    if (spawnT <= 0 && fish.length < 7 + Math.min(3, level)) { spawn(); spawnT = GM.rand(.5, 1.1); }
    for (const f of fish) {
      if (f === caught) { f.x = HX + 4; f.y = hookY + f.k.h / 2 + 6; continue; }
      f.x += f.dir * f.v * dt;
      if (!caught && snapT <= 0 && hookY > ICE + 30 && Math.abs(f.x - HX) < f.k.w / 2 + 4 && Math.abs(f.y - hookY) < f.k.h / 2 + 8) {
        if (f.k.n === 'puffer') {
          worms--; combo = 0; shake = .35; snapT = .6; GM.sfx.bad(); f.dir *= -1; f.x += f.dir * 40;
          popups.push({ x: HX, y: hookY - 30, t: 1, txt: 'Snap! Line cut', c: '#ff8fa8' });
          if (worms <= 0) endT = .8;
        } else { caught = f; GM.beep(420, .08, 'triangle', .1, 200); }
      }
    }
    fish = fish.filter(f => f === caught || (f.x > -90 && f.x < W + 90));
    if (caught && hookY <= ICE + 14) {
      combo++; catches++; level = 1 + Math.floor(catches / 6);
      const pts = caught.k.pts + Math.min(combo - 1, 4);
      score += pts; GM.score = score; addTime(caught.k.pts);
      popups.push({ x: HX, y: ICE - 70, t: 1.1, txt: (caught.k.n === 'golden' ? 'Golden fish! +' : '+') + pts, c: caught.k.n === 'golden' ? '#ffd23f' : '#ffffff' });
      GM.burst(HX, ICE, caught.k.c, 16); if (caught.k.pts >= 3) GM.sfx.win(); else GM.sfx.good();
      fish = fish.filter(f => f !== caught); caught = null;
      if (catches % 15 === 0) GM.ad();
    }
  },
  draw() {
    // sky + snow
    GM.bg('#9ec9ff', '#f3e8ff');
    ctx.fillStyle = '#c7a3ff'; ctx.globalAlpha = .45; ctx.beginPath(); ctx.moveTo(0, 260); ctx.lineTo(90, 170); ctx.lineTo(180, 250); ctx.lineTo(300, 150); ctx.lineTo(430, 240); ctx.lineTo(540, 180); ctx.lineTo(540, 330); ctx.lineTo(0, 330); ctx.fill(); ctx.globalAlpha = 1;
    for (const p of [[40, 220], [110, 250], [470, 230]]) { ctx.fillStyle = '#5f9a8a'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 60); ctx.lineTo(p[0] - 22, p[1] + 20); ctx.lineTo(p[0] + 22, p[1] + 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 60); ctx.lineTo(p[0] - 9, p[1] - 30); ctx.lineTo(p[0] + 9, p[1] - 30); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (const f of flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 7); ctx.fill(); }
    const sx = shake > 0 ? GM.rand(-5, 5) : 0;
    ctx.save(); ctx.translate(sx, 0);
    // water
    const g = ctx.createLinearGradient(0, ICE, 0, H); g.addColorStop(0, '#4fa3c7'); g.addColorStop(1, '#1d3a6e'); ctx.fillStyle = g; ctx.fillRect(0, ICE, W, H - ICE);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 110, ICE); ctx.lineTo(20 + i * 110, H); ctx.lineTo(70 + i * 110, H); ctx.lineTo(90 + i * 110, ICE); ctx.fill(); }
    ctx.fillStyle = '#2a4a5e'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 45) ctx.lineTo(x, BOT + 22 + Math.sin(x) * 10); ctx.lineTo(W, H); ctx.fill();
    for (const x of [60, 150, 400, 490]) { ctx.strokeStyle = '#5fae8a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, H - 20); ctx.quadraticCurveTo(x + Math.sin(GM.t * 1.5 + x) * 14, H - 70, x + 4, H - 110); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.4)'; for (const b of bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
    for (const f of fish) if (f !== caught) drawFish(f);
    // line + hook + worm
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(HX, ICE - 120); ctx.lineTo(HX, hookY); ctx.stroke();
    if (caught) drawFish(caught);
    ctx.strokeStyle = '#d0d6e0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(HX + 7, hookY + 4, 8, 0.2, 3.4); ctx.stroke();
    if (!caught && snapT <= 0) { ctx.strokeStyle = '#ff8fa8'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(HX + 14, hookY + 2); ctx.quadraticCurveTo(HX + 22 + Math.sin(GM.t * 8) * 4, hookY + 12, HX + 12, hookY + 20); ctx.stroke(); ctx.lineCap = 'butt'; }
    // ice sheet with hole
    ctx.fillStyle = '#e8f4ff'; ctx.fillRect(0, ICE - 22, W, 30); ctx.fillStyle = '#c9e2f5'; ctx.fillRect(0, ICE + 2, W, 8);
    ctx.fillStyle = '#2d6f94'; ctx.beginPath(); ctx.ellipse(HX, ICE - 8, 34, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(HX, ICE - 8, 36, 11, 0, 0, 7); ctx.stroke();
    // fisher on a stool + rod
    const fx = HX - 90, fy = ICE - 22;
    ctx.fillStyle = '#b5774a'; ctx.fillRect(fx - 16, fy - 20, 32, 8); ctx.fillRect(fx - 12, fy - 12, 5, 12); ctx.fillRect(fx + 7, fy - 12, 5, 12);
    GM.rr(fx - 22, fy - 74, 44, 56, 18, '#ff8fb8');
    ctx.fillStyle = '#ffe0c8'; ctx.beginPath(); ctx.arc(fx, fy - 92, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a9cff'; ctx.beginPath(); ctx.arc(fx, fy - 96, 19, Math.PI, 0); ctx.fill(); ctx.fillRect(fx - 20, fy - 98, 40, 7);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx, fy - 118, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#2a1f4f'; ctx.beginPath(); ctx.arc(fx + 7, fy - 90, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8fa8'; ctx.globalAlpha = .6; ctx.beginPath(); ctx.arc(fx + 10, fy - 84, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#7a4b2a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(fx + 14, fy - 50); ctx.lineTo(HX, ICE - 122); ctx.stroke();
    ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.arc(fx + 30, fy - 60, 6, 0, 7); ctx.fill();
    // bucket
    GM.rr(HX + 70, ICE - 64, 46, 44, 8, '#7fb8ff'); ctx.fillStyle = '#5f8fd6'; ctx.fillRect(HX + 70, ICE - 64, 46, 8);
    GM.text(String(catches), HX + 93, ICE - 38, 22, '#fff');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    ctx.restore();
    // HUD
    GM.text(String(score), W / 2, 58, 50, '#ffffff');
    GM.rr(120, 96, 300, 18, 9, 'rgba(255,255,255,.4)'); GM.rr(120, 96, Math.max(18, 300 * time / 60), 18, 9, time < 10 ? '#ff8fa8' : '#7fd6a8');
    GM.text(Math.ceil(time) + 's', W / 2, 105, 16, '#fff', 'center', '700');
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = i < worms ? '#ff8fa8' : 'rgba(0,0,0,.15)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(220 + i * 50, 140); ctx.quadraticCurveTo(232 + i * 50, 128, 244 + i * 50, 140); ctx.stroke(); ctx.lineCap = 'butt'; }
    if (st.scene === 'play' && catches < 2) GM.text('Hold to lower the hook, let go to reel up', W / 2, 360 + 14, 20, '#ffffff', 'center', '700');
    GM.drawOverlay();
  }
});
