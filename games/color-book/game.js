// Pastel Coloring Book: pick a colour and tap a shape to fill it, or switch to the pen and doodle. Colour every part of the page to unlock the next one.
const { W, H, ctx } = GM;
const OX = 20, OY = 112, PW = 500, PH = 620, PAL_Y = 748;
const COLS = ['#ff8fb8', '#ffb3c9', '#ff9f68', '#ffd25e', '#fff3b0', '#8fdc9a', '#6fd6c9', '#7fc8ff', '#b9a6ff', '#c7a3ff', '#c98f6b', 'g0', 'g1', 'g2'];
const GR = { g0: ['#ff8fb8', '#ffd25e', '#7fc8ff'], g1: ['#c7a3ff', '#7fc8ff', '#8fdc9a'], g2: ['#fff3b0', '#ffb3c9', '#b9a6ff'] };
const c_ = (x, y, r) => ({ t: 'c', x, y, r }), e_ = (x, y, rx, ry, a = 0) => ({ t: 'e', x, y, rx, ry, a }), r_ = (x, y, w, h) => ({ t: 'r', x, y, w, h }), p_ = (...pts) => ({ t: 'p', pts });
const PAGES = [
  { n: 'Cupcake', r: [r_(0, 0, 500, 620), e_(250, 565, 210, 34), p_([140, 360], [360, 360], [330, 545], [170, 545]), e_(250, 350, 145, 50), e_(250, 290, 112, 46), e_(250, 236, 76, 38), c_(250, 182, 28), c_(200, 290, 10), c_(290, 300, 10), c_(245, 240, 9), c_(320, 350, 10), c_(175, 350, 10)] },
  { n: 'Kitty', r: [r_(0, 0, 500, 620), e_(400, 500, 26, 90, -.6), e_(250, 480, 130, 110), p_([150, 220], [160, 110], [232, 172]), p_([350, 220], [340, 110], [268, 172]), c_(250, 280, 120), c_(205, 268, 20), c_(295, 268, 20), p_([236, 308], [264, 308], [250, 326]), c_(178, 318, 18), c_(322, 318, 18), p_([210, 400], [250, 380], [290, 400], [250, 420])] },
  { n: 'Cozy House', r: [r_(0, 0, 500, 420), r_(0, 420, 500, 200), c_(420, 90, 50), c_(90, 100, 34), c_(135, 86, 42), c_(180, 102, 30), r_(120, 262, 260, 218), p_([96, 272], [250, 150], [404, 272]), r_(220, 370, 60, 110), r_(145, 300, 55, 55), r_(300, 300, 55, 55), r_(420, 330, 26, 110), c_(433, 300, 52), p_([220, 480], [280, 480], [330, 620], [170, 620])] },
  { n: 'Butterfly', r: [r_(0, 0, 500, 620), e_(170, 240, 112, 90, -.5), e_(330, 240, 112, 90, .5), e_(190, 400, 82, 70, .4), e_(310, 400, 82, 70, -.4), c_(160, 230, 32), c_(340, 230, 32), c_(195, 405, 24), c_(305, 405, 24), e_(250, 330, 22, 130), c_(250, 180, 30)] },
  { n: 'Flower Pot', r: [r_(0, 0, 500, 620), r_(244, 250, 12, 190), e_(200, 360, 52, 20, -.5), e_(300, 340, 52, 20, .5), ...[0, 1, 2, 3, 4, 5].map(i => e_(250 + Math.cos(i * 1.047) * 62, 200 + Math.sin(i * 1.047) * 62, 46, 28, i * 1.047)), c_(250, 200, 36), p_([172, 452], [328, 452], [300, 600], [200, 600]), r_(156, 430, 188, 36)] },
  { n: 'Happy Fish', r: [r_(0, 0, 500, 620), p_([0, 540], [500, 515], [500, 620], [0, 620]), e_(60, 500, 20, 76), e_(445, 495, 20, 80), p_([350, 300], [462, 218], [462, 382]), p_([180, 218], [250, 140], [292, 218]), e_(230, 300, 150, 95), e_(225, 335, 42, 22, .5), c_(140, 280, 20), c_(90, 150, 18), c_(122, 100, 12), c_(84, 62, 9)] },
];
let page, fills, strokes, hist, col, pen, sparkle, level, score, cur = null, banner = 0, doneT = 0;
function path(s) {
  ctx.beginPath();
  if (s.t === 'c') ctx.arc(s.x, s.y, s.r, 0, 7);
  else if (s.t === 'e') ctx.ellipse(s.x, s.y, s.rx, s.ry, s.a, 0, 7);
  else if (s.t === 'r') ctx.rect(s.x, s.y, s.w, s.h);
  else s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}
function inside(s, x, y) {
  if (s.t === 'c') return Math.hypot(x - s.x, y - s.y) <= s.r;
  if (s.t === 'e') { const ca = Math.cos(-s.a), sa = Math.sin(-s.a), dx = x - s.x, dy = y - s.y, u = dx * ca - dy * sa, v = dx * sa + dy * ca; return (u * u) / (s.rx * s.rx) + (v * v) / (s.ry * s.ry) <= 1; }
  if (s.t === 'r') return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
  let c = false; const p = s.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c;
}
function paintOf(c) { if (!GR[c]) return c; const g = ctx.createLinearGradient(0, 0, PW, PH); GR[c].forEach((k, i) => g.addColorStop(i / (GR[c].length - 1), k)); return g; }
function build(lv) { page = (lv - 1) % PAGES.length; fills = PAGES[page].r.map(() => null); strokes = []; hist = []; doneT = 0; }
function reset() { level = 1; score = 0; GM.score = 0; col = 0; pen = false; sparkle = GM.load('colorbook_sparkle', true); build(1); }
const st = GM.flow({
  id: 'colorbook', title: 'Pastel Coloring Book', titleSize: 46, reset, help: ['Pick a colour below', 'Tap a shape to fill it', 'Use the pen to doodle', 'Colour every part for a new page'],
  demo: () => { level = 2; build(2); score = 180; fills = fills.map((f, i) => i % 3 === 2 ? null : COLS[(i * 3) % 11]); }
});
reset();
const swRect = i => ({ x: 22 + (i % 7) * 72, y: PAL_Y + Math.floor(i / 7) * 66, w: 60, h: 56 });
const undoBtn = { x: 20, y: H - 70, w: 140, h: 58 }, penBtn = { x: 176, y: H - 70, w: 150, h: 58 }, nextBtn = { x: 342, y: H - 70, w: 178, h: 58 };
const allDone = () => fills.every(f => f);
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || GM.offerState || p.key) return;
  for (let i = 0; i < COLS.length; i++) if (GM.hit(swRect(i), p)) {
    if (i >= 11 && !sparkle) { GM.rewarded(() => { sparkle = true; GM.save('colorbook_sparkle', true); col = i; GM.sfx.win(); }); return; }
    col = i; GM.sfx.tap(); return;
  }
  if (GM.hit(undoBtn, p)) { const h = hist.pop(); if (!h) { GM.sfx.bad(); return; } if (h.t === 'f') fills[h.i] = h.prev; else strokes.pop(); GM.sfx.tap(); return; }
  if (GM.hit(penBtn, p)) { pen = !pen; GM.sfx.tap(); return; }
  if (GM.hit(nextBtn, p)) {
    if (!allDone()) { GM.sfx.bad(); doneT = 1.2; return; }
    level++; score += 100; GM.score = score; banner = 1.6; GM.sfx.win(); GM.ad(); build(level); return;
  }
  const x = p.x - OX, y = p.y - OY; if (x < 0 || y < 0 || x > PW || y > PH) return;
  if (pen) { cur = { c: COLS[col], pts: [[x, y]] }; strokes.push(cur); hist.push({ t: 's' }); return; }
  const rs = PAGES[page].r;
  for (let i = rs.length - 1; i >= 0; i--) if (inside(rs[i], x, y)) {
    if (fills[i] === COLS[col]) return; const was = allDone();
    hist.push({ t: 'f', i, prev: fills[i] }); if (!fills[i]) { score += 5; GM.score = score; } fills[i] = COLS[col]; GM.sfx.good(); GM.burst(p.x, p.y, GR[COLS[col]] ? '#ffd86b' : COLS[col], 8);
    if (!was && allDone()) { GM.sfx.win(); GM.burst(W / 2, 400, '#ffd86b', 30); }
    return;
  }
});
GM.on('move', p => { if (cur && GM.pointer.down) { const x = Math.max(0, Math.min(PW, p.x - OX)), y = Math.max(0, Math.min(PH, p.y - OY)); cur.pts.push([x, y]); } });
GM.on('up', () => { cur = null; });
GM.start({
  update(dt) { banner = Math.max(0, banner - dt); doneT = Math.max(0, doneT - dt); },
  draw() {
    GM.bg('#ffe6f2', '#e2e8ff');
    GM.text('Page ' + level, 90, 44, 30); GM.text('Score ' + score, W / 2 + 40, 44, 26);
    const left = fills.filter(f => !f).length;
    GM.text(PAGES[page].n + (left ? ' - ' + left + ' parts left' : ' - done!'), W / 2, 86, 20, '#fff', 'center', '700');
    ctx.save(); ctx.translate(OX, OY); GM.rr(-6, -6, PW + 12, PH + 12, 16, '#ffffff'); ctx.beginPath(); ctx.rect(0, 0, PW, PH); ctx.clip();
    PAGES[page].r.forEach((s, i) => { path(s); ctx.fillStyle = fills[i] ? paintOf(fills[i]) : '#ffffff'; ctx.fill(); ctx.strokeStyle = '#6a5a8a'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke(); });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of strokes) { ctx.strokeStyle = paintOf(s.c); ctx.lineWidth = 9; ctx.beginPath(); s.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + .1, s.pts[0][1]); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.restore();
    if (st.scene === 'play') {
      for (let i = 0; i < COLS.length; i++) {
        const r = swRect(i); GM.rr(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 18, i === col ? '#ff6fa5' : 'rgba(255,255,255,.7)');
        ctx.save(); ctx.translate(r.x, r.y); GM.rr(0, 0, r.w, r.h, 15, GR[COLS[i]] ? (() => { const g = ctx.createLinearGradient(0, 0, r.w, r.h); GR[COLS[i]].forEach((k, j) => g.addColorStop(j / 2, k)); return g; })() : COLS[i]); ctx.restore();
        if (i >= 11 && !sparkle) { GM.rr(r.x, r.y, r.w, r.h, 15, 'rgba(255,255,255,.55)'); GM.text('AD', r.x + r.w / 2, r.y + r.h / 2, 20, '#3fbf7f'); }
      }
      GM.rr(undoBtn.x, undoBtn.y, undoBtn.w, 58, 18, '#b9a6ff'); GM.text('Undo', undoBtn.x + 70, undoBtn.y + 29, 26);
      GM.rr(penBtn.x, penBtn.y, penBtn.w, 58, 18, pen ? '#ff8fb8' : '#7fc8ff'); GM.text(pen ? 'Pen: on' : 'Pen: off', penBtn.x + 75, penBtn.y + 29, 24);
      const ok = allDone(); GM.rr(nextBtn.x, nextBtn.y, nextBtn.w, 58, 18, ok ? '#3fbf7f' : 'rgba(160,140,200,.45)'); GM.text('Next page', nextBtn.x + 89, nextBtn.y + 29, 24);
    }
    if (doneT) GM.text('Colour every part first!', W / 2, PAL_Y - 30, 24, '#ff6fa5');
    if (banner) GM.text('Lovely page!', W / 2, 420, 54, '#ffd86b');
    GM.drawOverlay();
  }
});
