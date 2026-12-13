// Lantern Path: rotate path tiles so a glowing trail connects the start gate to the goal lantern.
const { W, H, ctx } = K;
const N = 1, E = 2, S_ = 4, Wt = 8, DIRS = [[0, -1, N, S_], [1, 0, E, Wt], [0, 1, S_, N], [-1, 0, Wt, E]];
const rot = m => ((m << 1) | (m >> 3)) & 15;
const SIZES = [3, 4, 5, 6, 6];
let n, cell, ox0, oy0, grid, moves, par, goalRow, startRow, litSet, time, solvedAt;
const bits = m => [1, 2, 4, 8].filter(b => m & b).length;
function genPath(sz) {
  for (let tries = 0; tries < 200; tries++) {
    const sr = K.ri(0, sz - 1), gr = K.ri(0, sz - 1), seen = new Set(), path = [[0, sr]]; seen.add('0,' + sr);
    const dfs = () => {
      const [x, y] = path[path.length - 1]; if (x === sz - 1 && y === gr) return true; if (path.length > sz * sz * .7) return false;
      const o = [0, 1, 2, 3].sort(() => Math.random() - .5);
      for (const d of o) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (nx < 0 || ny < 0 || nx >= sz || ny >= sz || seen.has(nx + ',' + ny)) continue; if (nx === sz - 1 && ny !== gr && false) continue; seen.add(nx + ',' + ny); path.push([nx, ny]); if (dfs()) return true; path.pop(); seen.delete(nx + ',' + ny); }
      return false;
    };
    if (dfs() && path.length >= sz + 1) return { path, sr, gr };
  }
  const path = []; for (let x = 0; x < sz; x++) path.push([x, 0]); return { path, sr: 0, gr: 0 };
}
function build(i) {
  n = SIZES[i]; cell = Math.min(88, 480 / n); ox0 = (W - cell * n) / 2; oy0 = 250;
  const { path, sr, gr } = genPath(n); startRow = sr; goalRow = gr;
  const want = {}; path.forEach(([x, y], k) => {
    let m = 0; const prev = path[k - 1], next = path[k + 1];
    if (!prev) m |= Wt; if (!next) m |= E;
    for (const q of [prev, next]) if (q) DIRS.forEach(d => { if (x + d[0] === q[0] && y + d[1] === q[1]) m |= d[2]; });
    want[x + ',' + y] = m;
  });
  grid = []; par = 0;
  for (let y = 0; y < n; y++) { grid[y] = []; for (let x = 0; x < n; x++) {
    const w = want[x + ',' + y]; let m, tgt = null;
    if (w) { m = w; tgt = w; } else { m = [3, 6, 12, 9, 5, 10, 7, 14, 13, 11, 5, 10][K.ri(0, 11)]; }
    let r = K.ri(0, 3); for (let k = 0; k < r; k++) m = rot(m);
    if (w && m === w) m = rot(m); if (w && bits(w) === 2 && (w === 5 || w === 10) && m === (w === 5 ? 10 : 5)) { /* straight flipped: already counts as solved */ m = rot(m); }
    const cellObj = { m, tgt, ang: 0, lit: 0, pulse: 0 };
    if (w) { let k = 0, t = m; while (t !== w && k < 4) { t = rot(t); k++; } par += k; }
    grid[y][x] = cellObj;
  } }
}
function flow() {
  const set = new Set(), q = []; const s = grid[startRow][0];
  if (s.m & Wt) { q.push([0, startRow]); set.add('0,' + startRow); }
  while (q.length) { const [x, y] = q.pop(); for (const d of DIRS) { if (!(grid[y][x].m & d[2])) continue; const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= n || ny >= n || set.has(nx + ',' + ny)) continue; if (grid[ny][nx].m & d[3]) { set.add(nx + ',' + ny); q.push([nx, ny]); } } }
  return set;
}
function relight(announce) {
  const s = flow(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = grid[y][x], on = s.has(x + ',' + y); if (on && !c.lit && announce) { K.burst(ox0 + (x + .5) * cell, oy0 + (y + .5) * cell, ['#ffd23f', '#ffb347', '#fff'], 8, { speed: 3 }); } c.lit = on ? 1 : 0; }
  litSet = s; return s.has((n - 1) + ',' + goalRow) && (grid[goalRow][n - 1].m & E);
}
function finish() {
  const extra = moves - par, st = extra <= 2 ? 3 : extra <= 6 ? 2 : 1, score = Math.max(100, 1500 - moves * 30 - Math.floor(K.runTime) * 5);
  K.end(true, { score, stars: st, title: 'Path lit!', lines: ['Tiles turned ' + moves, 'Quickest route about ' + par + ' turns', 'Time ' + Math.round(K.runTime) + ' s'] });
}
K.init({
  id: 'lanternpath', title: 'Lantern Path', tagline: 'Turn the tiles and light the way home', accent: '#f0a030', theme: ['#1c1f4a', '#3a2f6e'],
  levels: [{ name: 'First Steps', desc: 'A tiny 3x3 garden' }, { name: 'Garden Gate', desc: '4x4 with a few wrong turns' }, { name: 'Moonlit Maze', desc: '5x5 tangled paths' },
  { name: 'Frozen Pond', desc: '6x6 and a long way round' }, { name: 'Midnight Market', desc: 'The big 6x6 challenge' }],
  tutorial: [
    { title: 'Tap to turn', lines: ['Tap any tile to turn it a quarter.', 'Pieces: straight, corner, T and end.', 'Plan the turns before you tap.'], draw: (c, x, y, t) => { for (let i = 0; i < 3; i++) { c.save(); c.translate(x - 110 + i * 110, y); c.rotate(Math.floor(t + i) * Math.PI / 2); K.rr(-40, -40, 80, 80, 14, '#4b4a86'); c.fillStyle = '#ffd23f'; c.fillRect(-9, -40, 18, 49); c.fillRect(-9, -9, 49, 18); c.restore(); } } },
    { title: 'Light the path', lines: ['Light flows in from the gate on the left.', 'Connect it all the way to the lantern', 'on the right edge to win.'], draw: (c, x, y, t) => { for (let i = 0; i < 4; i++) { K.rr(x - 190 + i * 100, y - 36, 80, 72, 14, '#4b4a86'); c.fillStyle = (i < (Math.floor(t * 2) % 5)) ? '#ffd23f' : '#6d6ca8'; c.fillRect(x - 190 + i * 100 - 10, y - 9, 100, 18); } } },
    { title: 'Win with few turns', lines: ['Every turn counts: fewer turns = more stars.', 'Dead ends and T pieces can mislead you.', 'Lit tiles glow with lanterns.'] }],
  hero: (c, x, y, t) => { for (let i = 0; i < 3; i++) { const lx = x - 120 + i * 120, ly = y + Math.sin(t * 2 + i) * 10; const g = c.createRadialGradient(lx, ly, 5, lx, ly, 90); g.addColorStop(0, 'rgba(255,210,80,.8)'); g.addColorStop(1, 'rgba(255,210,80,0)'); c.fillStyle = g; c.fillRect(lx - 90, ly - 90, 180, 180); K.rr(lx - 28, ly - 38, 56, 76, 18, '#e0522a', '#ffd23f', 4); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(lx, ly, 14, 0, 7); c.fill(); } },
  start(i) { do { build(i); } while (relight(false)); moves = 0; time = 0; solvedAt = 0; },
  input(nn, p) {
    if (nn !== 'down' || p.key) return;
    const x = Math.floor((p.x - ox0) / cell), y = Math.floor((p.y - oy0) / cell);
    if (x < 0 || y < 0 || x >= n || y >= n) return; const c = grid[y][x];
    c.m = rot(c.m); moves++; c.pulse = 1; c.ang = -Math.PI / 2; K.tween(c, { ang: 0 }, .16, 'out');
    K.beep(300 + (x + y) * 20, .06, 'square', .05);
    if (relight(true)) { K.sound('good'); K.shake(5); K.burst(ox0 + n * cell, oy0 + (goalRow + .5) * cell, ['#ffd23f', '#fff', '#ff9f68'], 30, { speed: 7, shape: 'star' }); K.over || setTimeout(finish, 120); }
  },
  update(dt) { for (const r of grid) for (const c of r) c.pulse = Math.max(0, c.pulse - dt * 4); },
  idle() { },
  draw() {
    K.bg(); K.text('Turns ' + moves, W / 2, 130, 34, '#fff'); K.text('Target about ' + par, W / 2, 175, 22, '#ffd23f', 'center', '600');
    K.rr(ox0 - 10, oy0 - 10, n * cell + 20, n * cell + 20, 20, 'rgba(10,8,40,.45)', 'rgba(255,255,255,.35)', 3);
    // gate and goal
    const gy = oy0 + (startRow + .5) * cell; K.rr(ox0 - 34, gy - 22, 30, 44, 8, '#8d6a3f'); K.text('>', ox0 - 19, gy, 28, '#ffd23f');
    const ly = oy0 + (goalRow + .5) * cell, goalLit = litSet && litSet.has((n - 1) + ',' + goalRow) && (grid[goalRow][n - 1].m & E);
    if (goalLit) { const g = ctx.createRadialGradient(ox0 + n * cell + 26, ly, 4, ox0 + n * cell + 26, ly, 70); g.addColorStop(0, 'rgba(255,220,100,.9)'); g.addColorStop(1, 'rgba(255,220,100,0)'); ctx.fillStyle = g; ctx.fillRect(ox0 + n * cell - 40, ly - 70, 140, 140); }
    K.rr(ox0 + n * cell + 6, ly - 24, 40, 48, 14, goalLit ? '#ff8a3d' : '#6a5a7a', '#ffd23f', 3);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = grid[y][x], cx = ox0 + (x + .5) * cell, cy = oy0 + (y + .5) * cell, s = 1 + c.pulse * .08;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.rotate(c.ang);
      K.rr(-cell / 2 + 3, -cell / 2 + 3, cell - 6, cell - 6, 12, c.lit ? '#5b4a8a' : '#35356a', c.lit ? '#ffd23f' : 'rgba(255,255,255,.25)', 2);
      const pw = cell * .2, col = c.lit ? '#ffd23f' : '#8a89c4';
      ctx.fillStyle = col; const L = cell / 2 - 3;
      if (c.m & N) ctx.fillRect(-pw / 2, -L, pw, L + pw / 2); if (c.m & E) ctx.fillRect(-pw / 2, -pw / 2, L + pw / 2, pw);
      if (c.m & S_) ctx.fillRect(-pw / 2, -pw / 2, pw, L + pw / 2); if (c.m & Wt) ctx.fillRect(-L, -pw / 2, L + pw / 2, pw);
      ctx.beginPath(); ctx.arc(0, 0, pw * .85, 0, 7); ctx.fill();
      if (c.lit) { ctx.fillStyle = 'rgba(255,245,190,' + (.7 + .25 * Math.sin(K.t * 4 + x + y)) + ')'; ctx.beginPath(); ctx.arc(0, 0, pw * .5, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    K.text('Tap a tile to turn it', W / 2, 140 + 700, 24, '#ffffffcc', 'center', '600');
  }
});
