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

// Pancake Porch: juggle pancakes on the griddles. Pour, flip at golden, plate at golden, fill each guest's order before they lose patience.
const { W, H, ctx } = GM;
const PANS = [{ x: 150, y: 470 }, { x: 390, y: 470 }, { x: 150, y: 660 }, { x: 390, y: 660 }], PR = 88;
const GUESTS = [['#f7d6e0', '#e89bb4'], ['#fde9c9', '#e8b67a'], ['#dfe9f7', '#9bb3e8'], ['#e3f3e0', '#9bd1a0'], ['#efe1f7', '#c29be8']];
let pans, active, hearts, score, served, guest, plate, popups, combo, rate, contUsed, endT, steam, shake;
function newGuest() {
  const n = Math.min(5, 1 + Math.floor(Math.random() * (2 + Math.min(3, served / 4))));
  guest = { n, pat: 1, rate: 1 / Math.max(9, 22 - served * .55 + n * 2.5), kind: GM.ri(0, 4), ear: GM.ri(0, 2), t: 0, honey: Math.random() < .35 };
  plate = [];
}
function reset() {
  pans = PANS.map(() => ({ s: 0, p: 0, q1: 0, flip: 0, puff: 0 })); active = 2; hearts = 3; score = 0; GM.score = 0; served = 0; popups = []; combo = 0; rate = .34; contUsed = false; endT = 0; steam = []; shake = 0;
  newGuest();
}
const st = GM.flow({
  id: 'pancakeporch', title: 'Pancake Porch', reset, titleSize: 56,
  help: ['Tap a griddle to pour batter', 'Tap again to flip when it turns golden', 'Tap once more to plate it', 'Fill each order before the guest leaves!'],
  demo: () => { active = 3; pans[0] = { s: 1, p: .88, q1: 0, flip: 0, puff: 0 }; pans[1] = { s: 2, p: .55, q1: 25, flip: 0, puff: 0 }; pans[2] = { s: 1, p: .3, q1: 0, flip: 0, puff: 0 }; guest.n = 4; plate = [25, 40]; guest.pat = .62; guest.honey = true; score = 385; GM.score = score; served = 7; combo = 3; }
});
reset();
function qual(p) { return p >= .85 && p <= 1.02 ? 25 : p >= .7 && p <= 1.12 ? 15 : 5; }
function qtxt(q) { return q === 25 ? 'Perfect!' : q === 15 ? 'Golden' : 'So-so'; }
function loseHeart(msg, x, y) {
  hearts--; combo = 0; shake = .35; GM.sfx.bad(); popups.push({ x, y, t: 1.3, txt: msg, c: '#ff8fa8' });
  if (hearts <= 0) endT = .8;
}
function tapPan(i) {
  if (i < 0 || i >= active) return;
  const pn = pans[i], P = PANS[i];
  if (pn.s === 0) { pn.s = 1; pn.p = 0; pn.q1 = 0; GM.beep(330, .08, 'sine', .08, 120); return; }
  if (pn.s === 1) {
    if (pn.p < .45) { pn.puff = .3; popups.push({ x: P.x, y: P.y - 60, t: .7, txt: 'Still runny', c: '#fff3c4' }); GM.sfx.tap(); return; }
    pn.q1 = qual(pn.p); pn.s = 2; pn.p = 0; pn.flip = 1; GM.beep(520 + pn.q1 * 8, .08, 'triangle', .1);
    popups.push({ x: P.x, y: P.y - 60, t: .8, txt: qtxt(pn.q1), c: pn.q1 === 25 ? '#ffe36b' : '#ffffff' }); return;
  }
  if (pn.s === 2) {
    if (pn.p < .45) { pn.puff = .3; popups.push({ x: P.x, y: P.y - 60, t: .7, txt: 'Not yet', c: '#fff3c4' }); GM.sfx.tap(); return; }
    const q = qual(pn.p), tot = pn.q1 + q; pn.s = 0; pn.p = 0;
    if (plate.length < guest.n) plate.push(tot);
    score += tot; GM.score = score; GM.sfx.good(); GM.burst(P.x, P.y, '#ffd38a', 10);
    popups.push({ x: P.x, y: P.y - 60, t: .8, txt: qtxt(q) + ' +' + tot, c: q === 25 ? '#ffe36b' : '#ffffff' });
    if (plate.length >= guest.n) serve();
  }
}
function serve() {
  combo++; const tip = Math.round((20 * guest.n + guest.pat * 40) * (1 + Math.min(combo, 8) * .1));
  score += tip; GM.score = score; served++; GM.sfx.win(); GM.burst(W / 2, 220, '#ff8fb8', 22);
  popups.push({ x: W / 2, y: 300, t: 1.4, txt: 'Thank you! +' + tip, c: '#ffe36b' });
  if (served === 3 && active < 3) { active = 3; popups.push({ x: W / 2, y: 560, t: 1.6, txt: 'New griddle!', c: '#8fe0a8' }); }
  if (served === 10 && active < 4) { active = 4; popups.push({ x: W / 2, y: 560, t: 1.6, txt: 'New griddle!', c: '#8fe0a8' }); }
  if (served % 5 === 0) GM.ad();
  rate = Math.min(.62, .34 + served * .012);
  newGuest();
}
function panAt(p) { for (let i = 0; i < active; i++) if (Math.hypot(p.x - PANS[i].x, p.y - PANS[i].y) < PR + 14) return i; return -1; }
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0;
GM.on('down', p => { if (p.consumed || p.key || !playing()) return; tapPan(panAt(p)); });
GM.on('key', k => { if (!playing()) return; const m = { '1': 0, '2': 1, '3': 2, '4': 3, z: 0, x: 1, c: 2, v: 3 }; if (k in m) tapPan(m[k]); });
function cakeCol(p) {
  const stops = [[0, [248, 236, 196]], [.7, [240, 196, 112]], [.95, [226, 156, 62]], [1.15, [158, 92, 38]], [1.35, [60, 42, 32]]];
  for (let i = 1; i < stops.length; i++) if (p <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (p - a) / (b - a); return 'rgb(' + ca.map((v, k) => Math.round(v + (cb[k] - v) * f)).join(',') + ')'; }
  return 'rgb(60,42,32)';
}
function drawCake(x, y, rx, col, bub) {
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(x, y + 5, rx, rx * .55, 0, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * .55, 0, 0, 7); ctx.fill();
  if (bub) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.3) * rx * .55, y + Math.sin(i * 2.3) * rx * .3, 2.5 + (i % 3), 0, 7); ctx.fill(); } }
}
function drawGuest(x, y) {
  const [c1, c2] = GUESTS[guest.kind], bob = Math.sin(GM.t * 3) * 3;
  ctx.fillStyle = c2; if (guest.ear === 0) { ctx.beginPath(); ctx.ellipse(x - 24, y - 52 + bob, 11, 30, -.2, 0, 7); ctx.ellipse(x + 24, y - 52 + bob, 11, 30, .2, 0, 7); ctx.fill(); }
  else if (guest.ear === 1) { ctx.beginPath(); ctx.moveTo(x - 42, y - 20 + bob); ctx.lineTo(x - 30, y - 62 + bob); ctx.lineTo(x - 8, y - 36 + bob); ctx.moveTo(x + 42, y - 20 + bob); ctx.lineTo(x + 30, y - 62 + bob); ctx.lineTo(x + 8, y - 36 + bob); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(x - 34, y - 34 + bob, 15, 0, 7); ctx.arc(x + 34, y - 34 + bob, 15, 0, 7); ctx.fill(); }
  ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x, y + bob, 46, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3040'; const sad = guest.pat < .3;
  ctx.beginPath(); ctx.arc(x - 15, y - 6 + bob, 5, 0, 7); ctx.arc(x + 15, y - 6 + bob, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3040'; ctx.lineWidth = 3; ctx.beginPath(); if (sad) ctx.arc(x, y + 20 + bob, 8, Math.PI + .4, -.4); else ctx.arc(x, y + 8 + bob, 8, .3, Math.PI - .3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,150,.45)'; ctx.beginPath(); ctx.arc(x - 27, y + 8 + bob, 7, 0, 7); ctx.arc(x + 27, y + 8 + bob, 7, 0, 7); ctx.fill();
}
GM.start({
  update(dt) {
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; }
    popups = popups.filter(p => p.t > 0);
    for (const s of steam) { s.y -= 40 * dt; s.t -= dt; } steam = steam.filter(s => s.t > 0);
    shake = Math.max(0, shake - dt);
    for (const pn of pans) { pn.flip = Math.max(0, pn.flip - dt * 3); pn.puff = Math.max(0, pn.puff - dt); }
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 150) GM.offer({ title: 'Out of hearts!', sub: 'Keep the porch open?', yes: 'Continue', onYes: () => { contUsed = true; hearts = 2; newGuest(); pans.forEach(p => { p.s = 0; p.p = 0; }); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    for (let i = 0; i < active; i++) {
      const pn = pans[i];
      if (pn.s) {
        pn.p += dt * rate * (pn.s === 2 ? 1.15 : 1);
        if (Math.random() < dt * 4 * Math.min(1, pn.p)) steam.push({ x: PANS[i].x + GM.rand(-30, 30), y: PANS[i].y - 20, t: 1 });
        if (pn.p >= 1.35) { pn.s = 0; pn.p = 0; GM.burst(PANS[i].x, PANS[i].y, '#555', 14); loseHeart('Burnt!', PANS[i].x, PANS[i].y - 60); if (endT > 0) return; }
      }
    }
    guest.t += dt; guest.pat -= guest.rate * dt;
    if (guest.pat <= 0) { loseHeart('Too slow...', W / 2, 300); if (endT <= 0) newGuest(); }
  },
  draw() {
    ctx.save(); if (shake > 0) ctx.translate(Math.sin(GM.t * 80) * shake * 14, 0);
    // porch: sky, awning, wooden counter
    GM.bg('#ffe3ec', '#fff4e0');
    ctx.fillStyle = '#bfe3c7'; ctx.beginPath(); ctx.arc(80, 330, 90, 0, 7); ctx.arc(470, 320, 110, 0, 7); ctx.fill();
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#ff9ec0'; ctx.beginPath(); ctx.moveTo(i * 60, 0); ctx.lineTo(i * 60 + 60, 0); ctx.lineTo(i * 60 + 60, 118); ctx.arc(i * 60 + 30, 118, 30, 0, Math.PI); ctx.fill(); }
    drawGuest(W / 2 - 110, 240);
    // order bubble
    GM.rr(W / 2 - 40, 168, 210, 120, 22, '#ffffff'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(W / 2 - 40, 230); ctx.lineTo(W / 2 - 58, 250); ctx.lineTo(W / 2 - 36, 248); ctx.fill();
    for (let i = 0; i < guest.n; i++) drawCake(W / 2 + 64, 262 - i * 13, 44, i < plate.length ? '#e29c3e' : '#f3dcb0', false);
    if (guest.honey) { ctx.fillStyle = '#ffb627'; ctx.beginPath(); ctx.ellipse(W / 2 + 64, 262 - (guest.n - 1) * 13 - 4, 22, 8, 0, 0, 7); ctx.fill(); }
    GM.text(plate.length + '/' + guest.n, W / 2 + 140, 200, 26, '#c2557a', 'center', '800');
    GM.rr(W / 2 - 150, 312, 200, 14, 7, 'rgba(0,0,0,.12)'); GM.rr(W / 2 - 150, 312, Math.max(14, 200 * guest.pat), 14, 7, guest.pat < .3 ? '#e0475b' : '#7fd6a8');
    // counter + griddles
    GM.rr(10, 360, W - 20, 430, 30, '#c99a6e'); ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let y = 380; y < 780; y += 40) ctx.fillRect(20, y, W - 40, 4);
    for (let i = 0; i < 4; i++) {
      const P = PANS[i], pn = pans[i];
      if (i >= active) { ctx.fillStyle = 'rgba(80,50,40,.25)'; ctx.beginPath(); ctx.arc(P.x, P.y, PR, 0, 7); ctx.fill(); GM.text('Soon', P.x, P.y, 26, '#fff3e0', 'center', '700'); continue; }
      ctx.fillStyle = '#3a3340'; ctx.beginPath(); ctx.arc(P.x, P.y + 6, PR, 0, 7); ctx.fill(); ctx.fillStyle = '#4d4555'; ctx.beginPath(); ctx.arc(P.x, P.y, PR, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a3340'; ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(i % 2 ? -.5 : Math.PI + .5); GM.rr(PR - 6, -10, 52, 20, 10, '#6b4a3a'); ctx.restore();
      // timing ring
      if (pn.s) {
        const a0 = -Math.PI / 2, fr = p => a0 + Math.min(1.35, p) / 1.35 * Math.PI * 2;
        ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(P.x, P.y, PR + 10, 0, 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,211,63,.65)'; ctx.beginPath(); ctx.arc(P.x, P.y, PR + 10, fr(.7), fr(1.12)); ctx.stroke();
        ctx.strokeStyle = '#7fd6a8'; ctx.beginPath(); ctx.arc(P.x, P.y, PR + 10, fr(.85), fr(1.02)); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y, PR + 10, a0, fr(pn.p)); ctx.stroke();
        const sq = 1 - pn.flip * .8, pz = 1 + pn.puff * .3;
        ctx.save(); ctx.translate(P.x, P.y - pn.flip * 40); ctx.scale(pz, sq * pz); drawCake(0, 0, 60, cakeCol(pn.p), pn.s === 1 && pn.p > .3); ctx.restore();
        if (pn.s === 2) GM.text('side 2', P.x, P.y + 62, 18, '#ffe9d6', 'center', '700');
      } else GM.text('tap to pour', P.x, P.y, 20, 'rgba(255,255,255,.7)', 'center', '700');
    }
    ctx.fillStyle = 'rgba(255,255,255,.5)'; for (const s of steam) { ctx.globalAlpha = s.t * .6; ctx.beginPath(); ctx.arc(s.x, s.y, 8 + (1 - s.t) * 8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    // plate
    GM.rr(W / 2 - 110, 812, 220, 40, 20, '#ffffff'); ctx.fillStyle = '#ffd0de'; ctx.beginPath(); ctx.ellipse(W / 2, 830, 96, 13, 0, 0, 7); ctx.fill();
    plate.forEach((q, i) => drawCake(W / 2, 822 - i * 12, 70, q >= 45 ? '#e29c3e' : q >= 30 ? '#eab160' : '#efcf94', false));
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < hearts ? '#ff6f91' : 'rgba(0,0,0,.15)'; const x = 40 + i * 40, y = 905; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.bezierCurveTo(x - 20, y - 4, x - 10, y - 18, x, y - 8); ctx.bezierCurveTo(x + 10, y - 18, x + 20, y - 4, x, y + 10); ctx.fill(); }
    if (combo > 1) GM.text('Happy guests x' + combo, W - 30, 905, 24, '#c2557a', 'right', '800');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t)); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    GM.rr(W / 2 - 90, 28, 180, 66, 33, 'rgba(255,255,255,.85)'); GM.text(String(score), W / 2, 62, 46, '#c2557a');
    ctx.restore();
    GM.drawOverlay();
  }
});
