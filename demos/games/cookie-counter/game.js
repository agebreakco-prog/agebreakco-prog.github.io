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

// Cookie Counter: read each customer's order, then pick the cookie shape, icing and topping before their patience runs out.
const { W, H, ctx } = GM;
const SHAPES = ['star', 'tree', 'heart', 'round'];
const ICING = ['#fffaf0', '#ffb3c9', '#b3ecd2', '#fff1a8'];
const ICN = ['Snow', 'Rose', 'Mint', 'Lemon'];
const TOPS = ['sprinkles', 'pearls', 'drizzle', 'cherry'];
const STEP = ['Pick the shape', 'Pick the icing', 'Pick the topping'];
const BX = [82, 204, 336, 458], BY = 800, BW = 112, BH = 112;
const FACES = [['#ffd2b0', '#e0475b'], ['#c98f6a', '#3fa86b'], ['#ffe0c4', '#4a78d6'], ['#8d5a3b', '#a46be0'], ['#f2c29b', '#ff9f43']];
let order, made, step, steps, pat, patMax, score, hearts, combo, served, level, popups, contUsed, endT, shake, anim, cust, flakes;
flakes = Array.from({ length: 24 }, (_, i) => ({ x: (i * 89) % W, y: (i * 41) % 300 + 20, s: 1 + i % 2 }));
function newOrder() {
  steps = level >= 3 ? 3 : 2;
  order = [GM.ri(0, 3), GM.ri(0, 3), steps === 3 ? GM.ri(0, 3) : -1];
  made = [-1, -1, -1]; step = 0;
  patMax = Math.max(3.4, 8.5 - level * .45); pat = patMax;
  cust = { f: GM.ri(0, FACES.length - 1), x: -80, mood: 0 };
}
function reset() { score = 0; GM.score = 0; hearts = 3; combo = 0; served = 0; level = 1; popups = []; contUsed = false; endT = 0; shake = 0; anim = null; newOrder(); }
const st = GM.flow({
  id: 'cookiecounter', title: 'Cookie Counter', reset,
  help: ['Customers order holiday cookies', 'Tap the shape, then icing, then topping', 'Match the order before patience runs out', 'Fast service earns tips'],
  demo: () => { served = 11; level = 4; score = 87; GM.score = score; combo = 3; newOrder(); order = [0, 1, 0]; made = [0, 1, -1]; step = 2; pat = patMax * .62; cust.x = 130; }
});
reset();
function shapePath(s, x, y, r) {
  ctx.beginPath();
  if (s === 0) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  else if (s === 1) { ctx.moveTo(x, y - r); ctx.lineTo(x + r * .55, y - r * .25); ctx.lineTo(x + r * .32, y - r * .25); ctx.lineTo(x + r * .85, y + r * .55); ctx.lineTo(x + r * .2, y + r * .55); ctx.lineTo(x + r * .2, y + r * .9); ctx.lineTo(x - r * .2, y + r * .9); ctx.lineTo(x - r * .2, y + r * .55); ctx.lineTo(x - r * .85, y + r * .55); ctx.lineTo(x - r * .32, y - r * .25); ctx.lineTo(x - r * .55, y - r * .25); ctx.closePath(); }
  else if (s === 2) { ctx.moveTo(x, y + r * .85); ctx.bezierCurveTo(x - r * 1.3, y, x - r * .7, y - r * 1.05, x, y - r * .45); ctx.bezierCurveTo(x + r * .7, y - r * 1.05, x + r * 1.3, y, x, y + r * .85); ctx.closePath(); }
  else ctx.arc(x, y, r * .88, 0, 7);
}
function drawCookie(x, y, r, c) {
  const [s, ic, tp] = c;
  if (s < 0) { ctx.strokeStyle = 'rgba(150,110,80,.5)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * .8, 0, 7); ctx.stroke(); ctx.setLineDash([]); return; }
  ctx.fillStyle = 'rgba(0,0,0,.15)'; shapePath(s, x + 3, y + 5, r); ctx.fill();
  ctx.fillStyle = '#d9a066'; shapePath(s, x, y, r); ctx.fill();
  ctx.fillStyle = '#c4884f'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.1) * r * .35, y + Math.sin(i * 2.1) * r * .3, r * .04, 0, 7); ctx.fill(); }
  if (ic >= 0) { ctx.fillStyle = ICING[ic]; shapePath(s, x, y - r * .03, r * .78); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x - r * .2, y - r * .22, r * .16, r * .07, -.5, 0, 7); ctx.fill(); }
  if (tp === 0) { const cs = ['#e0475b', '#3fa86b', '#4a78d6', '#ff9f43', '#a46be0']; for (let i = 0; i < 14; i++) { const a = i * 2.4, d = r * (.12 + (i % 5) * .09); ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * .9); ctx.rotate(a * 1.7); ctx.fillStyle = cs[i % 5]; ctx.fillRect(-r * .07, -r * .02, r * .14, r * .04); ctx.restore(); } }
  else if (tp === 1) { for (let i = 0; i < 9; i++) { const a = i * 2.2, d = r * (.1 + (i % 3) * .14); ctx.fillStyle = i % 2 ? '#ffffff' : '#ffd23f'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .9, r * .055, 0, 7); ctx.fill(); } }
  else if (tp === 2) { ctx.strokeStyle = '#7a4b2a'; ctx.lineWidth = Math.max(2, r * .05); ctx.beginPath(); for (let i = 0; i < 7; i++) { const xx = x - r * .45 + i * r * .15, yy = y + (i % 2 ? r * .2 : -r * .2); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
  else if (tp === 3) { ctx.strokeStyle = '#3fa86b'; ctx.lineWidth = Math.max(2, r * .04); ctx.beginPath(); ctx.moveTo(x, y - r * .1); ctx.quadraticCurveTo(x + r * .1, y - r * .35, x + r * .25, y - r * .4); ctx.stroke(); ctx.fillStyle = '#e0204b'; ctx.beginPath(); ctx.arc(x, y - r * .02, r * .14, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x - r * .04, y - r * .07, r * .04, 0, 7); ctx.fill(); }
}
function pick(i) {
  if (st.scene !== 'play' || GM.offerState || anim || endT > 0 || cust.x < 100) return;
  made[step] = i; GM.sfx.tap();
  if (i !== order[step]) { fail('Wrong ' + ['shape', 'icing', 'topping'][step] + '!'); return; }
  step++;
  if (step >= steps) {
    combo++; served++; level = 1 + Math.floor(served / 4);
    const tip = Math.ceil(pat / patMax * 5); let pts = 5 + tip + Math.min(combo - 1, 5);
    score += pts; GM.score = score; GM.sfx.good(); GM.burst(W / 2, 560, '#ffd23f', 14);
    popups.push({ x: W / 2, y: 470, t: 1.1, txt: 'Served! +' + pts + (tip >= 4 ? '  Fast tip!' : ''), c: '#ffe36b' });
    cust.mood = 1; anim = { k: 'ok', t: 0, dur: .8 };
    if (served % 10 === 0) GM.ad();
  }
}
function fail(msg) {
  hearts--; combo = 0; shake = .35; GM.sfx.bad(); cust.mood = -1;
  popups.push({ x: W / 2, y: 470, t: 1, txt: msg, c: '#ff8fa8' });
  if (hearts <= 0) endT = .9; else anim = { k: 'bad', t: 0, dur: .8 };
}
GM.on('down', p => {
  if (p.consumed || p.key) return;
  for (let i = 0; i < 4; i++) if (Math.abs(p.x - BX[i]) <= BW / 2 + 4 && Math.abs(p.y - BY) <= BH / 2 + 4) { pick(i); return; }
});
GM.on('key', k => { const m = { '1': 0, '2': 1, '3': 2, '4': 3, z: 0, x: 1, c: 2, v: 3 }; if (k in m) pick(m[k]); });
GM.start({
  update(dt) {
    shake = Math.max(0, shake - dt);
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; }
    popups = popups.filter(p => p.t > 0);
    for (const f of flakes) { f.y += (18 + f.s * 10) * dt; if (f.y > 330) f.y = 20; }
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 20) GM.offer({ title: 'Bakery closed?', sub: 'Get one heart back and keep baking?', yes: 'Continue', onYes: () => { contUsed = true; hearts = 1; newOrder(); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    if (anim) { anim.t += dt; cust.x += (anim.t > .35 ? 700 : 0) * dt; if (anim.t >= anim.dur) { anim = null; newOrder(); } return; }
    cust.x += (130 - cust.x) * Math.min(1, dt * 6);
    if (cust.x > 100) { pat -= dt; if (pat <= 0) { made = [-1, -1, -1]; fail('Too slow!'); } }
  },
  draw() {
    // bakery: window with snow, wallpaper, counter
    GM.bg('#ffe9d6', '#ffd9c2');
    ctx.fillStyle = 'rgba(224,71,91,.08)'; for (let x = 0; x < W; x += 54) ctx.fillRect(x, 0, 27, 420);
    GM.rr(300, 40, 210, 300, 16, '#b5774a'); ctx.fillStyle = '#2b3a6e'; ctx.fillRect(312, 52, 186, 276);
    ctx.fillStyle = '#fff'; for (const f of flakes) if (f.x > 312 && f.x < 498) { ctx.beginPath(); ctx.arc(f.x, f.y + 32, f.s + .5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(312, 300, 186, 28); ctx.fillStyle = '#b5774a'; ctx.fillRect(401, 52, 8, 276);
    ctx.strokeStyle = '#2f7a4a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(405, 52, 40, 0, Math.PI); ctx.stroke(); ctx.fillStyle = '#e0475b'; ctx.beginPath(); ctx.arc(405, 92, 8, 0, 7); ctx.fill();
    const sx = shake > 0 ? GM.rand(-5, 5) : 0;
    ctx.save(); ctx.translate(sx, 0);
    // customer
    const [skin, hat] = FACES[cust.f], cx = cust.x, cy = 330;
    GM.rr(cx - 50, cy + 30, 100, 120, 40, hat); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(cx, cy, 48, 0, 7); ctx.fill();
    ctx.fillStyle = hat; ctx.beginPath(); ctx.arc(cx, cy - 8, 50, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 52, cy - 14, 104, 14); ctx.beginPath(); ctx.arc(cx + 30, cy - 62, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(cx - 16, cy + 12, 4, 0, 7); ctx.arc(cx + 16, cy + 12, 4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,140,.5)'; ctx.beginPath(); ctx.arc(cx - 28, cy + 24, 7, 0, 7); ctx.arc(cx + 28, cy + 24, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); const mood = cust.mood || (pat < patMax * .3 ? -1 : 0);
    if (mood > 0) ctx.arc(cx, cy + 24, 10, .2, Math.PI - .2); else if (mood < 0) ctx.arc(cx, cy + 38, 10, Math.PI + .3, -.3); else { ctx.moveTo(cx - 8, cy + 30); ctx.lineTo(cx + 8, cy + 30); }
    ctx.stroke();
    // order bubble
    if (!anim && cust.x > 100 && st.scene === 'play') {
      GM.rr(200, 170, 140, 150, 24, '#ffffff'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(206, 270); ctx.lineTo(180, 300); ctx.lineTo(222, 290); ctx.fill();
      drawCookie(270, 236, 46, order);
      ctx.fillStyle = '#eee'; ctx.fillRect(214, 296, 112, 10); ctx.fillStyle = pat < patMax * .3 ? '#e0475b' : '#3fa86b'; ctx.fillRect(214, 296, 112 * Math.max(0, pat / patMax), 10);
    }
    // counter + plate
    ctx.fillStyle = '#b5774a'; ctx.fillRect(0, 420, W, 34); ctx.fillStyle = '#9c6239'; ctx.fillRect(0, 454, W, 8);
    ctx.fillStyle = '#f4ece4'; ctx.fillRect(0, 462, W, H - 462);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(W / 2, 600, 120, 40, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffc2d6'; ctx.lineWidth = 4; ctx.stroke();
    const showMade = anim && anim.k === 'ok' ? order : made;
    drawCookie(W / 2, 560 + (anim && anim.k === 'ok' ? -anim.t * 120 : 0), 78, showMade);
    if (anim && anim.k === 'bad') { ctx.strokeStyle = '#e0475b'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(W / 2 - 50, 510); ctx.lineTo(W / 2 + 50, 610); ctx.moveTo(W / 2 + 50, 510); ctx.lineTo(W / 2 - 50, 610); ctx.stroke(); }
    // step label + buttons
    if (st.scene === 'play') {
      GM.text(STEP[Math.min(step, 2)] + '  (' + (Math.min(step, steps - 1) + 1) + '/' + steps + ')', W / 2, 700, 26, '#9c6239', 'center', '800');
      for (let i = 0; i < 4; i++) {
        const x = BX[i];
        GM.rr(x - BW / 2, BY - BH / 2 + 5, BW, BH, 22, 'rgba(0,0,0,.12)'); GM.rr(x - BW / 2, BY - BH / 2, BW, BH, 22, '#fffaf4', '#e8c3a0');
        const s = Math.min(step, 2);
        if (s === 0) drawCookie(x, BY - 4, 38, [i, -1, -1]);
        else if (s === 1) { drawCookie(x, BY - 12, 32, [made[0] >= 0 ? made[0] : 3, i, -1]); GM.text(ICN[i], x, BY + 36, 18, '#9c6239', 'center', '700'); }
        else drawCookie(x, BY - 4, 40, [3, made[1] >= 0 ? made[1] : 0, i]);
        GM.text(String(i + 1), x - BW / 2 + 16, BY - BH / 2 + 16, 16, '#c4884f', 'center', '700');
      }
    }
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 30, p.c); ctx.globalAlpha = 1; }
    ctx.restore();
    GM.text(String(score), 150, 60, 48, '#e0475b');
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < hearts ? '#e0475b' : 'rgba(150,110,80,.25)'; shapePath(0, 108 + i * 40, 112, 15); ctx.fill(); }
    if (st.scene === 'play') GM.text('Served ' + served + '  Lv ' + level, 150, 150, 20, '#9c6239', 'center', '700');
    if (st.scene === 'play' && served < 1) GM.text('Tap the buttons or press 1-4', W / 2, 920, 22, '#9c6239', 'center', '700');
    GM.drawOverlay();
  }
});
