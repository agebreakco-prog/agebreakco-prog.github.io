// Cozy Sort: tap a tube, then another, to move the top ball. Sort every colour into its own tube.
const { W, H, ctx } = GM;
const COLS = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b', '#c7a3ff', '#ff9f68', '#6b8cff'];
let tubes, sel, level, moves;
const CAP = 4;
function build(lv) {
  const k = Math.min(3 + Math.floor(lv / 2), COLS.length), balls = [];
  for (let c = 0; c < k; c++) for (let i = 0; i < CAP; i++) balls.push(c);
  do { for (let i = balls.length - 1; i > 0; i--) { const j = GM.ri(0, i);[balls[i], balls[j]] = [balls[j], balls[i]]; } } while (solvedArr(balls, k));
  tubes = []; for (let c = 0; c < k; c++) tubes.push(balls.slice(c * CAP, c * CAP + CAP)); tubes.push([], []); sel = -1; moves = 0;
}
const solvedArr = (b, k) => { for (let c = 0; c < k; c++) { const s = b.slice(c * CAP, c * CAP + CAP); if (s.some(x => x !== s[0])) return false; } return true; };
function reset() { level = 1; build(level); }
const st = GM.flow({ id: 'sort', title: 'Cozy Sort', reset, help: ['Tap a tube, then another', 'Sort each colour into its own tube'] });
reset();
function layout() {
  const n = tubes.length, perRow = Math.min(n, 5), rows = Math.ceil(n / perRow), tw = 70, gap = (W - perRow * tw) / (perRow + 1);
  return tubes.map((t, i) => { const r = Math.floor(i / perRow), c = i % perRow, inRow = Math.min(perRow, n - r * perRow), g2 = (W - inRow * tw) / (inRow + 1); return { x: g2 + c * (tw + g2), y: 300 + r * 300, w: tw, h: 250 }; });
}
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed) return;
  const L = layout(); const i = L.findIndex(b => GM.hit(b, p)); if (i < 0) { sel = -1; return; }
  if (sel < 0) { if (tubes[i].length) { sel = i; GM.sfx.tap(); } return; }
  if (i === sel) { sel = -1; return; }
  const a = tubes[sel], b = tubes[i];
  if (b.length < CAP && (!b.length || b[b.length - 1] === a[a.length - 1])) {
    b.push(a.pop()); moves++; GM.sfx.good();
    if (tubes.every(t => !t.length || (t.length === CAP && t.every(x => x === t[0])))) {
      GM.sfx.win(); const L2 = layout(); L2.forEach(q => GM.burst(q.x + 35, q.y, '#fff', 8)); level++; GM.ad(); build(level);
    }
  } else GM.sfx.bad();
  sel = -1;
});
GM.start({
  update() { },
  draw() {
    GM.bg('#ffe3ec', '#c9b6ff');
    GM.text('Level ' + level, W / 2, 120, 50, '#fff');
    GM.text('Moves ' + moves, W / 2, 180, 28, '#fff');
    const L = layout();
    L.forEach((b, i) => {
      const lift = i === sel ? -24 : 0;
      GM.rr(b.x, b.y, b.w, b.h, 30, 'rgba(255,255,255,.45)', i === sel ? '#ff6fa5' : 'rgba(255,255,255,.9)');
      tubes[i].forEach((c, j) => {
        const y = b.y + b.h - 32 - j * 56 + (j === tubes[i].length - 1 ? lift : 0);
        ctx.fillStyle = COLS[c]; ctx.beginPath(); ctx.arc(b.x + b.w / 2, y, 25, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(b.x + b.w / 2 - 8, y - 8, 7, 0, 7); ctx.fill();
      });
    });
    const rb = { x: 30, y: H - 110, w: 200, h: 70 };
    if (st.scene === 'play') { GM.rr(rb.x, rb.y, rb.w, rb.h, 20, '#ff6fa5'); GM.text('Restart', rb.x + 100, rb.y + 35, 30); GM.restartBtn = rb; }
    GM.drawOverlay();
  }
});
GM.on('down', p => { if (st.scene === 'play' && GM.hit(GM.restartBtn, p)) { build(level); } });
