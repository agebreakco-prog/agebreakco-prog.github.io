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

// Gift Wrap Snip: wrapping paper unrolls across the table; tap to snip it when the sheet is just long enough for the gift.
const { W, H, ctx } = GM;
const PAPERS = [['#e0475b', '#ffe3e8'], ['#3fa86b', '#fff3c4'], ['#4a78d6', '#e8f0ff'], ['#a46be0', '#ffd86b'], ['#f39ac0', '#ffffff'], ['#2f8f9d', '#ffd1dc']];
const RIB = ['#ffd23f', '#ff6f91', '#7fd6ff', '#ffffff', '#8fe0a8', '#c9b3ff'];
const ROLL_X = 52, SY = 640, SH = 46, GY = 520;
let gift, paper, hearts, score, combo, wrapped, level, popups, contUsed, endT, shake, anim, pile, flaps, snow;
function newGift() {
  const w = GM.ri(70, 150), h = GM.ri(50, 105);
  const need = Math.round(150 + (w - 70) * 1.2 + (h - 50) * 1.3);
  const tol = Math.max(9, 25 - level * 1.2);
  gift = { w, h, need, tol, x: W + 140, tx: W / 2 + 60, pal: GM.ri(0, PAPERS.length - 1), rib: GM.ri(0, RIB.length - 1), gold: wrapped > 0 && wrapped % 7 === 6, done: false };
  newPaper();
}
function newPaper() { paper = { len: 0, run: false, wait: .25, v: Math.min(430, 150 + level * 16), ph: Math.random() * 6 }; }
function reset() {
  hearts = 3; score = 0; GM.score = 0; combo = 0; wrapped = 0; level = 1; popups = []; contUsed = false; endT = 0; shake = 0; anim = null; pile = []; flaps = [];
  newGift();
}
snow = Array.from({ length: 40 }, (_, i) => ({ x: (i * 97) % 170 + 335, y: (i * 53) % 220 + 200, s: 1 + (i % 3) }));
const st = GM.flow({
  id: 'giftwrapsnip', title: 'Gift Wrap Snip', reset, titleSize: 54,
  help: ['Wrapping paper rolls out across the table', 'Tap to snip it inside the green zone', 'Too short or too long costs a bow', 'Bullseye snips score extra'],
  demo: () => { wrapped = 9; level = 3; score = 24; GM.score = score; combo = 2; for (let i = 0; i < 6; i++) pile.push({ w: GM.ri(70, 140), h: GM.ri(50, 100), pal: i % PAPERS.length, rib: (i + 2) % RIB.length }); newGift(); gift.x = gift.tx; paper.run = true; paper.len = gift.need - 26; paper.v = 20; }
});
reset();
function snip() {
  if (st.scene !== 'play' || GM.offerState || anim || endT > 0 || !paper.run) return;
  const d = paper.len - gift.need;
  if (Math.abs(d) <= gift.tol) {
    const perfect = Math.abs(d) <= gift.tol * .35;
    combo = perfect ? combo + 1 : 0;
    let pts = perfect ? 3 + Math.min(combo, 5) : 1;
    if (gift.gold) pts *= 2;
    score += pts; GM.score = score; wrapped++; level = 1 + Math.floor(wrapped / 4);
    if (perfect) GM.sfx.good(); else GM.beep(600, .08, 'triangle', .1);
    popups.push({ x: gift.x, y: GY - gift.h - 40, t: 1, txt: (perfect ? 'Bullseye! +' : 'Wrapped +') + pts, c: perfect ? '#ffe36b' : '#ffffff' });
    paper.run = false;
    anim = { k: 'wrap', t: 0, dur: 1, len: paper.len };
    if (wrapped % 12 === 0) GM.ad();
  } else {
    hearts--; combo = 0; shake = .35; GM.sfx.bad();
    popups.push({ x: Math.min(W - 90, ROLL_X + paper.len), y: SY - 50, t: 1, txt: d < 0 ? 'Too short!' : 'Too long!', c: '#ff8fa8' });
    flaps.push({ x: ROLL_X, len: paper.len, y: SY, vy: -160, rot: 0, pal: gift.pal });
    paper.run = false;
    if (hearts <= 0) endT = .9; else anim = { k: 'fail', t: 0, dur: .45 };
  }
}
GM.on('down', p => { if (p.consumed) return; snip(); });
function drawPaperRect(x, y, w, h, pal, off) {
  const [a, b] = PAPERS[pal];
  ctx.fillStyle = a; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = b;
  if (pal % 2 === 0) { for (let i = -2; i < w / 18 + 2; i++) for (let j = 0; j < h / 18 + 1; j++) { ctx.beginPath(); ctx.arc(x + i * 18 + (j % 2) * 9 + (off || 0) % 18, y + 9 + j * 18, 3.2, 0, 7); ctx.fill(); } }
  else { ctx.globalAlpha = .7; for (let i = -h; i < w + h; i += 16) { ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i + 6, y); ctx.lineTo(x + i + 6 - h, y + h); ctx.lineTo(x + i - h, y + h); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawGift(g, x, base, s, cover) {
  const w = g.w * s, h = g.h * s, l = x - w / 2, t = base - h;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, base + 3, w * .6, 7 * s, 0, 0, 7); ctx.fill();
  if (cover < 1) { GM.rr(l, t, w, h, 4, '#c99a62'); ctx.fillStyle = '#b5844e'; ctx.fillRect(l, t + h * .18, w, 4 * s); ctx.fillStyle = '#e8d6a8'; ctx.fillRect(x - 10 * s, t, 20 * s, h * .3); }
  if (cover > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(l - 2, base - h * cover - 2, w + 4, h * cover + 2); ctx.clip();
    drawPaperRect(l, t, w, h, g.pal, 0); ctx.restore();
  }
  if (cover >= 1) {
    const rc = g.gold ? '#ffd23f' : RIB[g.rib];
    ctx.fillStyle = rc; ctx.fillRect(x - 6 * s, t, 12 * s, h); ctx.fillRect(l, t + h / 2 - 6 * s, w, 12 * s);
    ctx.beginPath(); ctx.ellipse(x - 14 * s, t - 6 * s, 15 * s, 9 * s, -.5, 0, 7); ctx.ellipse(x + 14 * s, t - 6 * s, 15 * s, 9 * s, .5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.arc(x, t - 3 * s, 6 * s, 0, 7); ctx.fill();
    if (g.gold) { ctx.strokeStyle = '#ffe36b'; ctx.lineWidth = 3; ctx.strokeRect(l - 3, t - 3, w + 6, h + 6); }
  } else if (g.gold) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(l + w - 10, t + 10, 7, 0, 7); ctx.fill(); }
}
GM.start({
  update(dt) {
    shake = Math.max(0, shake - dt);
    for (const p of popups) { p.t -= dt * .9; p.y -= 30 * dt; }
    popups = popups.filter(p => p.t > 0);
    for (const f of flaps) { f.vy += 900 * dt; f.y += f.vy * dt; f.rot += dt * 2; f.x -= 60 * dt; }
    flaps = flaps.filter(f => f.y < H + 300);
    for (const s of snow) { s.y += (20 + s.s * 12) * dt; s.x += Math.sin(GM.t + s.y * .02) * 8 * dt; if (s.y > 420) { s.y = 200; } }
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 10) GM.offer({ title: 'Out of bows!', sub: 'Get one bow back and keep wrapping?', yes: 'Continue', onYes: () => { contUsed = true; hearts = 1; newPaper(); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    if (anim) {
      anim.t += dt;
      if (anim.t >= anim.dur) {
        const k = anim.k; anim = null;
        if (k === 'wrap') { pile.push({ w: gift.w, h: gift.h, pal: gift.pal, rib: gift.rib }); if (pile.length > 8) pile.shift(); newGift(); }
        else newPaper();
      }
      return;
    }
    gift.x += (gift.tx - gift.x) * Math.min(1, dt * 7);
    if (!paper.run && Math.abs(gift.x - gift.tx) < 3) { paper.wait -= dt; if (paper.wait <= 0) paper.run = true; }
    if (paper.run) {
      const sf = level >= 5 ? 1 + .4 * Math.sin(GM.t * 4 + paper.ph) : 1;
      paper.len += paper.v * sf * dt;
      if (paper.len > gift.need + gift.tol + 46) snip();
    }
  },
  draw() {
    // cosy room: wall, window with snow, wooden table
    GM.bg('#7a3b4f', '#4a2238');
    ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 30, 560);
    GM.rr(330, 190, 180, 240, 14, '#2b3a6e'); ctx.save(); ctx.beginPath(); ctx.rect(340, 200, 160, 220); ctx.clip();
    const g = ctx.createLinearGradient(0, 160, 0, 420); g.addColorStop(0, '#1d2b53'); g.addColorStop(1, '#5b6fb3'); ctx.fillStyle = g; ctx.fillRect(340, 200, 160, 220);
    ctx.fillStyle = '#fff'; for (const s of snow) { ctx.beginPath(); ctx.arc(s.x, s.y, s.s + .5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#eef4ff'; ctx.beginPath(); ctx.ellipse(420, 430, 120, 40, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#e9d3b4'; ctx.fillRect(416, 200, 8, 220); ctx.fillRect(340, 306, 160, 8);
    // garland
    ctx.strokeStyle = '#2f7a4a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 30); for (let x = 0; x <= W; x += 90) ctx.quadraticCurveTo(x + 45, 70, x + 90, 30); ctx.stroke();
    ['#ff6f91', '#ffd23f', '#7fd6ff', '#8fe0a8'].forEach((c, i) => { for (let x = 45 + i * 90; x < W; x += 360) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, 52 + Math.sin(GM.t * 3 + x) * 1.5, 6, 0, 7); ctx.fill(); } });
    const sx = shake > 0 ? GM.rand(-5, 5) : 0;
    ctx.save(); ctx.translate(sx, 0);
    ctx.fillStyle = '#b5774a'; ctx.fillRect(0, 560, W, 400); ctx.fillStyle = '#9c6239'; for (let y = 600; y < H; y += 60) ctx.fillRect(0, y, W, 4);
    ctx.fillStyle = '#c98a5a'; ctx.fillRect(0, 556, W, 10);
    // pile of wrapped gifts on the left shelf
    let px = 20;
    for (let i = Math.max(0, pile.length - 4); i < pile.length; i++) { const p = pile[i]; const w = p.w * .55; drawGift(p, px + w / 2, GY + 30, .55, 1); px += w + 8; if (px > 230) break; }
    // gift
    let cover = 0, gx = gift.x, gbase = GY;
    if (anim && anim.k === 'wrap') { cover = Math.min(1, anim.t / .45); if (anim.t > .55) gx = gift.x - (anim.t - .55) / .45 * 380; }
    drawGift(gift, gx, gbase, 1, cover);
    if (st.scene === 'play' && !anim) GM.text(gift.gold ? 'Golden gift x2' : '', gift.x, GY - gift.h - 40, 22, '#ffe36b', 'center', '700');
    // paper strip + roll
    if (paper.run || (anim && anim.k === 'fail')) {
      const len = paper.len; drawPaperRect(ROLL_X, SY - SH / 2, len, SH, gift.pal, len);
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(ROLL_X, SY + SH / 2, len, 5);
    } else if (anim && anim.k === 'wrap' && anim.t < .45) {
      const k = anim.t / .45, len = anim.len * (1 - k);
      drawPaperRect(ROLL_X + anim.len * k * .5, SY - SH / 2 - (SY - GY) * k * .6, len, SH, gift.pal, 0);
    }
    for (const f of flaps) { ctx.save(); ctx.translate(f.x + f.len / 2, f.y); ctx.rotate(f.rot); ctx.globalAlpha = .9; drawPaperRect(-f.len / 2, -SH / 2, f.len, SH, f.pal, 0); ctx.restore(); ctx.globalAlpha = 1; }
    ctx.fillStyle = PAPERS[gift.pal][0]; ctx.beginPath(); ctx.ellipse(ROLL_X, SY, 18, 34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(ROLL_X, SY, 18, 34, 0, -1.57, 1.57); ctx.fill();
    ctx.fillStyle = '#e9d3b4'; ctx.beginPath(); ctx.ellipse(ROLL_X, SY, 6, 12, 0, 0, 7); ctx.fill();
    // ruler + target zone
    const RY = 712;
    GM.rr(ROLL_X - 10, RY - 18, W - ROLL_X - 10, 36, 8, '#f6e7c8');
    ctx.fillStyle = '#9c7a52'; for (let x = 0; x < W - ROLL_X - 30; x += 20) ctx.fillRect(ROLL_X + x, RY - 18, 2, x % 100 === 0 ? 16 : 9);
    const z0 = ROLL_X + gift.need - gift.tol, z1 = ROLL_X + gift.need + gift.tol;
    ctx.fillStyle = 'rgba(63,191,127,.55)'; ctx.fillRect(z0, RY - 18, z1 - z0, 36);
    ctx.fillStyle = '#2e8f5e'; ctx.fillRect(ROLL_X + gift.need - 1.5, RY - 26, 3, 52);
    ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(z0, RY - 18); ctx.lineTo(z0, SY - SH / 2 - 6); ctx.moveTo(z1, RY - 18); ctx.lineTo(z1, SY - SH / 2 - 6); ctx.stroke(); ctx.setLineDash([]);
    if (paper.run) { ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.moveTo(ROLL_X + paper.len, RY + 22); ctx.lineTo(ROLL_X + paper.len - 9, RY + 36); ctx.lineTo(ROLL_X + paper.len + 9, RY + 36); ctx.fill(); }
    // scissors at the tip
    if (paper.run) { const x = ROLL_X + paper.len + 6, y = SY - SH / 2 - 14; ctx.strokeStyle = '#d0d6e0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 14, y - 12); ctx.lineTo(x + 6, y + 14); ctx.moveTo(x + 14, y - 12); ctx.lineTo(x - 6, y + 14); ctx.stroke(); ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.arc(x - 8, y + 20, 7, 0, 7); ctx.arc(x + 8, y + 20, 7, 0, 7); ctx.fill(); }
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 28, p.c); ctx.globalAlpha = 1; }
    ctx.restore();
    // HUD
    GM.text(String(score), W / 2, 110, 52, '#ffe36b');
    for (let i = 0; i < 3; i++) { const x = W / 2 - 40 + i * 40, y = 160; ctx.fillStyle = i < hearts ? '#ff6f91' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(x - 8, y, 9, 6, -.5, 0, 7); ctx.ellipse(x + 8, y, 9, 6, .5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
    if (st.scene === 'play') GM.text('Gifts: ' + wrapped + '   Level ' + level, 150, 470, 20, '#ffe9f3', 'center', '700');
    if (st.scene === 'play' && wrapped < 2) GM.text('Tap / Space when the tip is in the green zone', W / 2, 800, 21, '#fff3c4', 'center', '700');
    GM.drawOverlay();
  }
});
