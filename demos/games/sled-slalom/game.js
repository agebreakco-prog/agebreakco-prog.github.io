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

// Sled Slalom: steer a wooden sled down a snowy hill, pass between the flag gates and dodge the pine trees.
const { W, H, ctx } = GM;
const SY = 700;
let sled, objs, speed, dist, score, hearts, inv, combo, nextGate, lastGateX, popups, contUsed, endT, trail, gates, shake, ticks;
function reset() {
  sled = { x: W / 2, vx: 0, tilt: 0 }; objs = []; speed = 250; dist = 0; score = 0; GM.score = 0; hearts = 3; inv = 0; combo = 0; nextGate = 260; lastGateX = W / 2; popups = []; contUsed = false; endT = 0; trail = []; gates = 0; shake = 0;
  ticks = Array.from({ length: 30 }, () => ({ x: Math.random() * W, y: Math.random() * H }));
  for (let y = -40; y < SY - 200; y += 160) spawnTrees(y, true);
}
function gap() { return Math.max(110, 200 - gates * 2.2); }
function spawnGate(y) {
  const g = gap();
  let x = lastGateX + GM.rand(-1, 1) * Math.min(220, 90 + gates * 4);
  x = Math.max(g / 2 + 30, Math.min(W - g / 2 - 30, x)); lastGateX = x;
  objs.push({ k: 'gate', x, y, g, done: false, c: gates % 2 ? '#3f7ad6' : '#e0475b' });
  if (Math.random() < .5) objs.push({ k: 'bell', x: x + GM.rand(-g / 4, g / 4), y: y - 120, got: false });
  spawnTrees(y - 130, false);
}
function spawnTrees(y, early) {
  const n = early ? 1 : GM.ri(1, Math.min(3, 1 + Math.floor(gates / 8)));
  for (let i = 0; i < n; i++) {
    let x, ok = false, tries = 0;
    while (!ok && tries++ < 20) { x = GM.rand(20, W - 20); ok = !objs.some(o => o.k === 'gate' && Math.abs(o.y - y) < 160 && Math.abs(o.x - x) < o.g / 2 + 40) && !(early && Math.abs(x - W / 2) < 90); }
    if (ok) objs.push({ k: 'tree', x, y: y + GM.rand(-40, 40), s: GM.rand(.8, 1.2) });
  }
}
const st = GM.flow({
  id: 'sledslalom', title: 'Sled Slalom', reset,
  help: ['Hold left or right side to steer', 'Ride between the flags of every gate', 'Dodge the pine trees', 'Grab bells for bonus points'],
  demo: () => { gates = 12; score = 31; GM.score = score; combo = 4; speed = 330; sled.x = 230; sled.tilt = -.2; objs = []; lastGateX = 250; spawnGate(560); spawnGate(260); spawnGate(-40); objs.push({ k: 'tree', x: 80, y: 430, s: 1.1 }, { k: 'tree', x: 470, y: 520, s: 1 }, { k: 'tree', x: 420, y: 80, s: .9 }); for (let i = 0; i < 20; i++) trail.push({ x: 230 + Math.sin(i * .3) * 20, y: SY + i * 10 }); }
});
reset();
function hurt(msg) {
  hearts--; combo = 0; shake = .35; inv = 1.1; GM.sfx.bad();
  popups.push({ x: sled.x, y: SY - 70, t: 1, txt: msg, c: '#ff6f91' });
  if (hearts <= 0) endT = .9;
}
function steerDir() {
  let d = 0;
  if (GM.pointer.down && GM.pointer.y > 90) d += GM.pointer.x < W / 2 ? -1 : 1;
  if (GM.keys.ArrowLeft || GM.keys.a || GM.keys.A) d -= 1;
  if (GM.keys.ArrowRight || GM.keys.d || GM.keys.D) d += 1;
  return Math.max(-1, Math.min(1, d));
}
function drawTree(x, y, s) {
  ctx.fillStyle = 'rgba(80,110,170,.18)'; ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 10 * s, 26 * s, 10 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4b2a'; ctx.fillRect(x - 5 * s, y - 4 * s, 10 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, yy = y - i * 20 * s;
    ctx.fillStyle = '#2f7a5a'; ctx.beginPath(); ctx.moveTo(x, yy - 32 * s); ctx.lineTo(x + w, yy); ctx.lineTo(x - w, yy); ctx.fill();
    ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.moveTo(x, yy - 32 * s); ctx.lineTo(x + w * .35, yy - 20 * s); ctx.lineTo(x - w * .35, yy - 20 * s); ctx.fill();
  }
}
function drawFlag(x, y, c, dir) {
  ctx.strokeStyle = '#555'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 44); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 44); ctx.lineTo(x + dir * 26, y - 36 + Math.sin(GM.t * 7 + x) * 2); ctx.lineTo(x, y - 26); ctx.fill();
  ctx.fillStyle = 'rgba(80,110,170,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 8, 3, 0, 0, 7); ctx.fill();
}
GM.start({
  update(dt) {
    shake = Math.max(0, shake - dt);
    for (const p of popups) { p.t -= dt * .9; p.y -= 30 * dt; }
    popups = popups.filter(p => p.t > 0);
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 10) GM.offer({ title: 'Wipeout!', sub: 'Get one heart back and keep sledding?', yes: 'Continue', onYes: () => { contUsed = true; hearts = 1; inv = 2; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    inv = Math.max(0, inv - dt);
    speed = Math.min(600, 250 + gates * 6);
    const d = steerDir();
    sled.vx += d * 1700 * dt; sled.vx *= Math.max(0, 1 - 3.2 * dt); sled.vx = Math.max(-430, Math.min(430, sled.vx));
    sled.x += sled.vx * dt; if (sled.x < 26) { sled.x = 26; sled.vx = 0; } if (sled.x > W - 26) { sled.x = W - 26; sled.vx = 0; }
    sled.tilt = sled.vx / 430 * .5;
    const dy = speed * dt; dist += dy;
    for (const o of objs) o.y += dy;
    for (const t of ticks) { t.y += dy; if (t.y > H) { t.y -= H; t.x = Math.random() * W; } }
    for (const p of trail) p.y += dy;
    trail.push({ x: sled.x, y: SY + 22 }); trail = trail.filter(p => p.y < H + 20);
    nextGate -= dy;
    if (nextGate <= 0) { spawnGate(-60); nextGate = Math.max(230, 330 - gates * 2); }
    for (const o of objs) {
      if (o.k === 'gate' && !o.done && o.y >= SY) {
        o.done = true; gates++;
        if (Math.abs(sled.x - o.x) <= o.g / 2 - 6) { combo++; const pts = 1 + Math.min(combo, 9); score += pts; GM.score = score; GM.beep(520 + Math.min(combo, 10) * 40, .08, 'triangle', .1); popups.push({ x: o.x, y: SY - 60, t: .9, txt: '+' + pts, c: '#3f7ad6' }); if (gates % 25 === 0) GM.ad(); }
        else hurt('Missed gate!');
      } else if (o.k === 'tree' && !o.hit && inv <= 0 && Math.abs(o.y - 10 - SY) < 26 * o.s && Math.abs(o.x - sled.x) < 30 * o.s) { o.hit = true; hurt('Bonk!'); sled.vx = (sled.x < o.x ? -1 : 1) * 260; GM.burst(o.x, o.y - 30, '#f4f8ff', 12); }
      else if (o.k === 'bell' && !o.got && Math.abs(o.y - SY) < 30 && Math.abs(o.x - sled.x) < 34) { o.got = true; score += 3; GM.score = score; GM.sfx.good(); GM.burst(o.x, o.y, '#ffd23f', 10); popups.push({ x: o.x, y: SY - 90, t: .9, txt: 'Bell +3', c: '#d9a400' }); }
    }
    objs = objs.filter(o => o.y < H + 80 && !(o.k === 'bell' && o.got));
  },
  draw() {
    GM.bg('#f7faff', '#dbe6fb');
    const sx = shake > 0 ? GM.rand(-5, 5) : 0;
    ctx.save(); ctx.translate(sx, 0);
    ctx.fillStyle = 'rgba(120,150,210,.25)'; for (const t of ticks) { ctx.fillRect(t.x, t.y, 14, 2); }
    if (trail.length > 1) { ctx.strokeStyle = 'rgba(140,165,220,.45)'; ctx.lineWidth = 3; for (const off of [-12, 12]) { ctx.beginPath(); trail.forEach((p, i) => i ? ctx.lineTo(p.x + off, p.y) : ctx.moveTo(p.x + off, p.y)); ctx.stroke(); } }
    const list = objs.slice().sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.k === 'gate') {
        const l = o.x - o.g / 2, r = o.x + o.g / 2;
        ctx.setLineDash([8, 8]); ctx.strokeStyle = o.done ? 'rgba(150,170,210,.3)' : 'rgba(150,170,210,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(l, o.y); ctx.lineTo(r, o.y); ctx.stroke(); ctx.setLineDash([]);
        drawFlag(l, o.y, o.c, -1); drawFlag(r, o.y, o.c, 1);
      } else if (o.k === 'tree') drawTree(o.x, o.y, o.s);
      else if (o.k === 'bell') { const y = o.y + Math.sin(GM.t * 5 + o.x) * 3; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(o.x - 13, y + 8); ctx.quadraticCurveTo(o.x - 12, y - 14, o.x, y - 14); ctx.quadraticCurveTo(o.x + 12, y - 14, o.x + 13, y + 8); ctx.fill(); ctx.fillStyle = '#d9a400'; ctx.beginPath(); ctx.arc(o.x, y + 10, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#e0475b'; ctx.fillRect(o.x - 6, y - 18, 12, 5); }
    }
    // sled + rider (top view)
    if (!(inv > 0 && Math.floor(inv * 10) % 2)) {
      ctx.save(); ctx.translate(sled.x, SY); ctx.rotate(sled.tilt);
      ctx.fillStyle = 'rgba(80,110,170,.22)'; ctx.beginPath(); ctx.ellipse(6, 8, 24, 40, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a8f99'; ctx.fillRect(-20, -34, 4, 66); ctx.fillRect(16, -34, 4, 66);
      GM.rr(-18, -30, 36, 58, 8, '#b5774a'); ctx.fillStyle = '#9c6239'; for (let i = 0; i < 4; i++) ctx.fillRect(-18, -22 + i * 14, 36, 3);
      ctx.fillStyle = '#3fa86b'; ctx.beginPath(); ctx.ellipse(0, 4, 15, 19, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0475b'; ctx.fillRect(-15, -8, 30, 7); ctx.fillRect(6, -6, 7, 18);
      ctx.fillStyle = '#ffd2b0'; ctx.beginPath(); ctx.arc(0, -14, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0475b'; ctx.beginPath(); ctx.arc(0, -10, 11, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -4, 5, 0, 7); ctx.fill();
      ctx.restore();
    }
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    ctx.restore();
    GM.text(String(score), W / 2, 60, 52, '#3f7ad6');
    for (let i = 0; i < 3; i++) { const x = W / 2 - 36 + i * 36, y = 110; ctx.fillStyle = i < hearts ? '#e0475b' : 'rgba(120,140,190,.25)'; ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.bezierCurveTo(x - 14, y - 2, x - 8, y - 12, x, y - 5); ctx.bezierCurveTo(x + 8, y - 12, x + 14, y - 2, x, y + 9); ctx.fill(); }
    if (st.scene === 'play' && combo > 1) GM.text('Combo x' + combo, W / 2, 148, 22, '#e0475b', 'center', '700');
    if (st.scene === 'play' && gates < 3) {
      GM.text('Hold left / right side to steer', W / 2, 920, 22, '#6c7fb8', 'center', '700');
      ctx.globalAlpha = .25; ctx.fillStyle = '#6c7fb8'; ctx.beginPath(); ctx.moveTo(40, 840); ctx.lineTo(70, 820); ctx.lineTo(70, 860); ctx.fill(); ctx.beginPath(); ctx.moveTo(W - 40, 840); ctx.lineTo(W - 70, 820); ctx.lineTo(W - 70, 860); ctx.fill(); ctx.globalAlpha = 1;
    }
    GM.drawOverlay();
  }
});
