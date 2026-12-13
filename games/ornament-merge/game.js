// Ornament Merge (deep edition): 2048-style merging with targets, move limits, frozen stones, hammer power and an endless mode.
const { W, H, ctx } = K;
const COL = ['#ff9ec0', '#ff7aa8', '#c58cff', '#8f8bff', '#6bb8ff', '#4fc1c5', '#5fc47f', '#9cc94a', '#f2b632', '#ff9b4e', '#ff6a5e', '#e85d9a'];
const LV = [
  { n: 4, target: 6, moves: 80, stones: [], hammers: 1 }, { n: 4, target: 7, moves: 150, stones: [], hammers: 2 },
  { n: 5, target: 8, moves: 280, stones: [[1, 1], [3, 3]], hammers: 2 }, { n: 4, target: 0, moves: 0, stones: [], hammers: 2 }];
let cfg, n, grid, score, movesLeft, hammers, hammerMode, biggest, merges, bx, by, bs, over;
function cellPos(r, c) { return { x: bx + c * (bs + 10) + 10, y: by + r * (bs + 10) + 10 }; }
function empty() { const e = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!grid[r][c]) e.push([r, c]); return e; }
function add() { const e = empty(); if (!e.length) return; const [r, c] = e[K.ri(0, e.length - 1)]; const p = cellPos(r, c); grid[r][c] = { v: Math.random() < .88 ? 1 : 2, grow: 0, px: p.x, py: p.y, pop: 0 }; K.tween(grid[r][c], { grow: 1 }, .25, 'back'); }
function begin(i) {
  cfg = LV[i]; n = cfg.n; bs = Math.floor((480 - (n + 1) * 10) / n); bx = (W - (n * (bs + 10) + 10)) / 2; by = 330; over = false;
  grid = [...Array(n)].map(() => Array(n).fill(null)); score = 0; movesLeft = cfg.moves; hammers = cfg.hammers; hammerMode = false; biggest = 1; merges = 0;
  for (const [r, c] of cfg.stones) { const p = cellPos(r, c); grid[r][c] = { v: -1, grow: 1, px: p.x, py: p.y, pop: 0 }; }
  add(); add();
}
function canMove() {
  if (empty().length) return true;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const t = grid[r][c]; if (t.v < 0) continue; for (const [dr, dc] of [[0, 1], [1, 0]]) { const o = grid[r + dr] && grid[r + dr][c + dc]; if (o && o.v === t.v) return true; } }
  return false;
}
function slide(cells) { // cells: [[r,c],...] in movement order; stones split segments
  let moved = false, seg = [];
  const flush = () => {
    const a = seg.map(([r, c]) => grid[r][c]).filter(Boolean), out = [];
    for (let i = 0; i < a.length; i++) {
      if (a[i + 1] && a[i + 1].v === a[i].v) {
        const v = a[i].v + 1, tp = cellPos(...seg[out.length]);
        out.push({ v, grow: 1, px: tp.x, py: tp.y, pop: 0 }); i++; merges++; score += 2 ** v; biggest = Math.max(biggest, v);
        const o = out[out.length - 1]; K.tween(o, { pop: 1 }, .08, 'out', () => K.tween(o, { pop: 0 }, .22, 'out'));
        K.burst(tp.x + bs / 2, tp.y + bs / 2, [COL[(v - 1) % 12], '#fff', '#ffd23f'], 12, { speed: 5 });
        K.pop('+' + 2 ** v, tp.x + bs / 2, tp.y, '#fff', 24);
        if (v >= 6) K.sound('coin'); else K.sound('pop');
      } else out.push(a[i]);
    }
    seg.forEach(([r, c], i) => { const nv = out[i] || null; if (grid[r][c] !== nv) moved = true; grid[r][c] = nv; });
    seg = [];
  };
  for (const [r, c] of cells) { if (grid[r][c] && grid[r][c].v < 0) flush(); else seg.push([r, c]); }
  flush(); return moved;
}
function move(d) {
  if (K.over || hammerMode) return; let moved = false;
  for (let k = 0; k < n; k++) {
    const cells = []; for (let i = 0; i < n; i++) cells.push(d === 'left' ? [k, i] : d === 'right' ? [k, n - 1 - i] : d === 'up' ? [i, k] : [n - 1 - i, k]);
    moved = slide(cells) || moved;
  }
  if (!moved) { K.sound('tap'); return; }
  if (cfg.moves) movesLeft--; add(); K.sound('tap');
  if (cfg.target && biggest >= cfg.target) { K.shake(8); K.burst(W / 2, 450, ['#ffd23f', '#ff6fa5', '#fff'], 44, { speed: 9 }); finish(true); return; }
  if (cfg.moves && movesLeft <= 0) { finish(false, 'Out of moves'); return; }
  if (!canMove()) finish(!cfg.target, cfg.target ? 'Board is full' : 'Tree is full');
}
function finish(win, why) {
  const ratio = cfg.moves ? movesLeft / cfg.moves : 0;
  const lines = ['Biggest ornament ' + 2 ** biggest, 'Merges ' + merges, cfg.moves ? 'Moves left ' + movesLeft : 'Final score ' + score];
  if (cfg.target) K.end(win, { score, stars: ratio >= .4 ? 3 : ratio >= .15 ? 2 : 1, title: win ? 'Tree decorated!' : why, lines: lines.concat(win ? [] : ['Goal was ' + 2 ** cfg.target]) });
  else K.end(true, { score, stars: score >= 3000 ? 3 : score >= 1200 ? 2 : 1, title: 'Tree is full', lines });
}
function input(nm, p) {
  if (nm === 'swipe') move(p);
  else if (nm === 'down' && hammerMode && !p.key) {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const t = grid[r][c], q = cellPos(r, c); if (t && t.v > 0 && K.hit({ x: q.x, y: q.y, w: bs, h: bs }, p)) { grid[r][c] = null; hammers--; hammerMode = false; K.sound('bad'); K.shake(6); K.burst(q.x + bs / 2, q.y + bs / 2, [COL[(t.v - 1) % 12], '#fff'], 18); } }
  }
}
function orn(x, y, v, s, pop) {
  const r = (bs * .36 + v * 1.1) * s * (1 + pop * .15);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + r + 6, r * .8, 6, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = COL[(v - 1) % 12]; ctx.beginPath(); ctx.arc(x, y + 4, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .2, r * .28, 0, 7); ctx.fill();
  K.rr(x - 8 * s, y - r - 4 * s, 16 * s, 10 * s, 3, '#d9b44a');
  K.text(String(2 ** v), x, y + 6, (v > 9 ? 20 : 26) * s, '#fff');
}
function stone(x, y, s) { K.rr(x + 6, y + 6, s - 12, s - 12, 14, '#7e8aa8', '#b7c2dd', 3); K.text('ICE', x + s / 2, y + s / 2, 22, '#e8f0ff'); }
K.init({
  id: 'ornamentmerge', title: 'Ornament Merge', titleSize: 52, tagline: 'Merge baubles into a bigger and bigger star', accent: '#e8508b', theme: ['#2a1f4f', '#8a5aa8'],
  levels: [{ name: 'Little Tree', desc: 'Make a 64 ornament in 80 moves' }, { name: 'Big Tree', desc: 'Make a 128 ornament in 150 moves' },
  { name: 'Frozen Garden', desc: '5x5 board with ice blocks, make 256' }, { name: 'Endless Tinsel', desc: 'No limit, chase the best score' }],
  tutorial: [
    { title: 'Swipe to slide', lines: ['Swipe, or use the arrow keys,', 'to slide every ornament.', 'Each swipe adds a new one.'], draw: (c, x, y, t) => { const o = Math.sin(t * 2) * 50; bs = 100; orn(x - 100 + o, y, 1, 1, 0); orn(x + 100 - o, y, 1, 1, 0); } },
    { title: 'Merge twins', lines: ['Two equal ornaments merge into', 'one bigger one (2 + 2 = 4).', 'Reach the goal before moves run out.'], draw: (c, x, y, t) => { bs = 100; const k = (t % 2) / 2; if (k < .5) { orn(x - 70, y, 2, 1, 0); orn(x + 70, y, 2, 1, 0); } else orn(x, y, 3, 1, 0); } },
    { title: 'Hammer and ice', lines: ['Tap Hammer, then an ornament,', 'to smash it and free space.', 'Ice blocks never move: plan around them.'], draw: (c, x, y) => { bs = 120; stone(x - 60, y - 60, 120); } }],
  hero: (c, x, y, t) => { bs = 100; for (let i = 0; i < 3; i++) orn(x - 120 + i * 120, y - 20 + Math.sin(t * 2 + i) * 12, 3 + i * 2, 1.15, 0); },
  start: begin, input,
  update(dt) {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const t = grid[r][c]; if (t) { const p = cellPos(r, c); t.px += (p.x - t.px) * Math.min(1, dt * 18); t.py += (p.y - t.py) * Math.min(1, dt * 18); } }
    const d = K.keys; if (!K.over && !K.paused) { /* swipes handled by kit key mapping */ }
  },
  idle(dt) { this.update(dt); },
  draw() {
    K.bg(); ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc((i * 97 + K.t * 15) % W, (i * 61 + K.t * 25) % H, 1 + i % 3, 0, 7); ctx.fill(); }
    K.text('Score ' + score, W / 2, 46, 30, '#fff');
    const tg = cfg.target ? 'Goal: ' + 2 ** cfg.target : 'Endless mode'; K.text(tg, W / 2, 100, 30, '#ffd86b');
    K.text(cfg.moves ? 'Moves ' + movesLeft : 'Best ornament ' + 2 ** biggest, W / 2, 148, 26, '#ffe9f3');
    if (cfg.moves) { K.rr(90, 178, 360, 16, 8, 'rgba(0,0,0,.3)'); K.rr(90, 178, Math.max(16, 360 * movesLeft / cfg.moves), 16, 8, movesLeft / cfg.moves < .2 ? '#ff6a5e' : '#7be08b'); }
    const bw = n * (bs + 10) + 10; K.rr(bx - 4, by - 4, bw + 8, bw + 8, 24, 'rgba(255,255,255,.16)', 'rgba(255,255,255,.35)', 3);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const p = cellPos(r, c); K.rr(p.x, p.y, bs, bs, 16, hammerMode ? 'rgba(255,200,120,.22)' : 'rgba(255,255,255,.12)'); }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const t = grid[r][c]; if (!t) continue; if (t.v < 0) stone(t.px, t.py, bs); else orn(t.px + bs / 2, t.py + bs / 2, t.v, Math.max(.05, t.grow), t.pop); }
    if (K.scene === 'play' && !K.over) {
      K.button(hammerMode ? 'Cancel' : 'Hammer x' + hammers, W / 2, by + bw + 70, 280, 66, hammerMode ? '#c0392b' : '#e0873f', () => { if (hammerMode) hammerMode = false; else if (hammers > 0) { hammerMode = true; K.sound('tap'); } }, { disabled: !hammerMode && hammers <= 0, size: 28 });
      if (hammerMode) K.text('Tap an ornament to smash it', W / 2, by + bw + 135, 22, '#ffd86b', 'center', '600');
    }
  }
});
