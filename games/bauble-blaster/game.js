// Bauble Blaster: aim, shoot and match 3 or more baubles. Clear them before they reach the bottom.
const { W, H, ctx } = GM;
const C = 9, CS = 60, TOP = 100, MR = 11, SX = W / 2, SY = H - 90, R = 27;
const COLS = ['#ff8fb5', '#7cc4ff', '#ffd36b', '#9be3b0', '#c3a6ff'];
let grid, ball, cur, nxt, shots, score, aim;
const cx = c => c * CS + CS / 2, cy = r => TOP + r * CS + CS / 2;
const newRow = () => Array.from({ length: C }, () => GM.ri(0, 4));
const emptyRow = () => new Array(C).fill(-1);
function present() { const s = new Set(); grid.forEach(r => r.forEach(v => { if (v >= 0) s.add(v); })); const a = [...s]; return a.length ? a[GM.ri(0, a.length - 1)] : GM.ri(0, 4); }
function fillStart() { grid = []; for (let r = 0; r < MR; r++) grid.push(r < 5 ? newRow() : emptyRow()); }
function reset() { fillStart(); score = 0; shots = 0; ball = null; aim = { x: SX, y: 0 }; cur = present(); nxt = present(); }
const st = GM.flow({ id: 'bauble', title: 'Bauble Blaster', titleSize: 54, reset, help: ['Aim with mouse or finger, tap to shoot', 'Match 3 or more of a colour', 'Do not let the rows reach the bottom'] });
reset();
GM.on('move', p => { aim = { x: p.x, y: p.y }; });
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || ball) return;
  const a = p.key ? aim : p; let dx = a.x - SX, dy = a.y - SY; if (dy > -40) dy = -40;
  const l = Math.hypot(dx, dy); ball = { x: SX, y: SY, vx: dx / l, vy: dy / l, c: cur }; GM.sfx.tap();
});
function nb(r, c) { return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(q => q[0] >= 0 && q[0] < MR && q[1] >= 0 && q[1] < C); }
function land() {
  let r = Math.max(0, Math.round((ball.y - TOP - CS / 2) / CS)), c = Math.max(0, Math.min(C - 1, Math.round((ball.x - CS / 2) / CS)));
  r = Math.min(r, MR - 1);
  if (grid[r][c] >= 0) { let best = null, bd = 1e9; for (const q of nb(r, c)) if (grid[q[0]][q[1]] < 0) { const d = Math.hypot(cx(q[1]) - ball.x, cy(q[0]) - ball.y); if (d < bd) { bd = d; best = q; } } if (!best) { GM.gameOver(score); ball = null; return; } r = best[0]; c = best[1]; }
  grid[r][c] = ball.c; const col = ball.c; ball = null;
  const grp = [[r, c]], seen = new Set([r * C + c]);
  for (let i = 0; i < grp.length; i++) for (const q of nb(grp[i][0], grp[i][1])) { const k = q[0] * C + q[1]; if (!seen.has(k) && grid[q[0]][q[1]] === col) { seen.add(k); grp.push(q); } }
  if (grp.length >= 3) {
    grp.forEach(q => { grid[q[0]][q[1]] = -1; GM.burst(cx(q[1]), cy(q[0]), COLS[col], 6); }); score += grp.length * 10; GM.sfx.good();
    const ok = new Set(), stack = []; for (let k = 0; k < C; k++) if (grid[0][k] >= 0) { ok.add(k); stack.push([0, k]); }
    while (stack.length) { const q = stack.pop(); for (const n of nb(q[0], q[1])) { const k = n[0] * C + n[1]; if (grid[n[0]][n[1]] >= 0 && !ok.has(k)) { ok.add(k); stack.push(n); } } }
    for (let rr = 0; rr < MR; rr++) for (let cc = 0; cc < C; cc++) if (grid[rr][cc] >= 0 && !ok.has(rr * C + cc)) { GM.burst(cx(cc), cy(rr), COLS[grid[rr][cc]], 4); grid[rr][cc] = -1; score += 5; }
  } else GM.sfx.tap();
  shots++;
  if (grid.every(row => row.every(v => v < 0))) { GM.sfx.win(); score += 100; fillStart(); }
  else if (shots % 6 === 0) { grid.pop(); grid.unshift(newRow()); }
  if (grid[MR - 1].some(v => v >= 0)) { GM.sfx.bad(); GM.gameOver(score); return; }
  cur = nxt; nxt = present();
}
GM.start({
  update(dt) {
    if (st.scene !== 'play' || !ball) return;
    let d = 900 * dt;
    while (d > 0 && ball) {
      const s = Math.min(8, d); d -= s; ball.x += ball.vx * s; ball.y += ball.vy * s;
      if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); } if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); }
      let hit = ball.y <= TOP + R;
      if (!hit) outer: for (let r = 0; r < MR; r++) for (let c = 0; c < C; c++) if (grid[r][c] >= 0 && Math.hypot(cx(c) - ball.x, cy(r) - ball.y) < CS - 6) { hit = true; break outer; }
      if (hit) { land(); }
    }
  },
  draw() {
    GM.bg('#2a3a6b', '#8d78c4');
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, cy(MR - 1) + CS / 2 - 4, W, 4);
    for (let r = 0; r < MR; r++) for (let c = 0; c < C; c++) if (grid[r][c] >= 0) { ctx.fillStyle = COLS[grid[r][c]]; ctx.beginPath(); ctx.arc(cx(c), cy(r), R, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(cx(c) - 8, cy(r) - 9, 7, 0, 7); ctx.fill(); }
    if (st.scene === 'play' && !ball) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 4; ctx.setLineDash([10, 12]); let dy = Math.min(aim.y - SY, -40), dx = aim.x - SX, l = Math.hypot(dx, dy); ctx.beginPath(); ctx.moveTo(SX, SY); ctx.lineTo(SX + dx / l * 260, SY + dy / l * 260); ctx.stroke(); ctx.setLineDash([]); }
    const bb = (x, y, c) => { ctx.fillStyle = COLS[c]; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x - 8, y - 9, 7, 0, 7); ctx.fill(); };
    if (ball) bb(ball.x, ball.y, ball.c); else bb(SX, SY, cur);
    bb(SX - 120, SY + 20, nxt); GM.text('next', SX - 120, SY - 22, 20, '#fff', 'center', '600');
    GM.text('Score ' + score, 24, 44, 30, '#fff', 'left');
    GM.drawOverlay();
  }
});
