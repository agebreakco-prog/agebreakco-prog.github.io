// Ornament Merge: swipe to slide, equal ornaments merge (2048-style number puzzle).
const { W, H, ctx } = GM;
const N = 4, S = 112, G = 12, OX = (W - (N * S + (N + 1) * G)) / 2, OY = 300;
const COL = ['#ff9ec0', '#ff7aa8', '#c58cff', '#8f8bff', '#6bb8ff', '#4fc1c5', '#5fc47f', '#9cc94a', '#f2b632', '#ff9b4e', '#ff6a5e', '#e85d9a'];
let grid, score, anim;
function empty() { const e = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!grid[r][c]) e.push([r, c]); return e; }
function add() { const e = empty(); if (!e.length) return; const [r, c] = e[GM.ri(0, e.length - 1)]; grid[r][c] = { v: Math.random() < .9 ? 1 : 2, pop: 0 }; }
function reset() { grid = [...Array(N)].map(() => Array(N).fill(null)); score = 0; add(); add(); }
const st = GM.flow({ id: 'merge', title: 'Ornament Merge', titleSize: 50, reset, help: ['Swipe or use arrows', 'Merge matching ornaments'] });
reset();
function line(get, set) {
  const a = []; for (let i = 0; i < N; i++) { const t = get(i); if (t) a.push(t); }
  const out = []; let moved = false;
  for (let i = 0; i < a.length; i++) {
    if (a[i + 1] && a[i + 1].v === a[i].v) { const v = a[i].v + 1; out.push({ v, pop: 1 }); score += 2 ** v; i++; GM.burst(0, 0, '#fff', 0); }
    else out.push(a[i]);
  }
  for (let i = 0; i < N; i++) { const nv = out[i] || null; if (get(i) !== nv) moved = true; set(i, nv); }
  return moved;
}
function move(d) {
  let moved = false;
  for (let k = 0; k < N; k++) {
    if (d === 'left') moved = line(i => grid[k][i], (i, v) => grid[k][i] = v) || moved;
    if (d === 'right') moved = line(i => grid[k][N - 1 - i], (i, v) => grid[k][N - 1 - i] = v) || moved;
    if (d === 'up') moved = line(i => grid[i][k], (i, v) => grid[i][k] = v) || moved;
    if (d === 'down') moved = line(i => grid[N - 1 - i][k], (i, v) => grid[N - 1 - i][k] = v) || moved;
  }
  if (moved) { add(); GM.sfx.tap(); if (!canMove()) { GM.sfx.bad(); GM.gameOver(score); } }
}
function canMove() {
  if (empty().length) return true;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const v = grid[r][c].v; if ((c < N - 1 && grid[r][c + 1].v === v) || (r < N - 1 && grid[r + 1][c].v === v)) return true; }
  return false;
}
GM.on('swipe', d => { if (st.scene === 'play') move(d); });
function orn(x, y, v, pop) {
  const r = 34 + v * 1.2 + pop * 8;
  ctx.fillStyle = COL[(v - 1) % COL.length]; ctx.beginPath(); ctx.arc(x, y + 6, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .2, r * .3, 0, 7); ctx.fill();
  GM.rr(x - 10, y - r - 2, 20, 12, 3, '#d9b44a');
  GM.text(String(2 ** v), x, y + 8, v > 9 ? 24 : 30, '#fff');
}
GM.start({
  update(dt) { for (const row of grid) for (const t of row) if (t && t.pop > 0) t.pop = Math.max(0, t.pop - dt * 4); },
  draw() {
    GM.bg('#2a1f4f', '#8a5aa8');
    GM.text('Ornament Merge', W / 2, 120, 46, '#ffe9f3');
    GM.text('Score ' + score, W / 2, 200, 34, '#ffd86b');
    GM.rr(OX, OY, N * S + (N + 1) * G, N * S + (N + 1) * G, 20, 'rgba(255,255,255,.15)');
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = OX + G + c * (S + G), y = OY + G + r * (S + G);
      GM.rr(x, y, S, S, 16, 'rgba(255,255,255,.12)');
      const t = grid[r][c]; if (t) orn(x + S / 2, y + S / 2, t.v, t.pop);
    }
    GM.drawOverlay();
  }
});
