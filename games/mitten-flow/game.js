// Mitten Flow: connect the matching yarn dots with a path. Paths cannot cross.
const { W, H, ctx } = GM;
let N, CS, X0, Y0, dots, paths, done, drawing, level, left, score;
const COLS = ['#ff7fa8', '#6fc3ff', '#ffc857', '#8be0a4', '#b08cff', '#ff9f6b'];
const cellOf = p => { const c = Math.floor((p.x - X0) / CS), r = Math.floor((p.y - Y0) / CS); return (c < 0 || c >= N || r < 0 || r >= N) ? -1 : r * N + c; };
const adj = (a, b) => Math.abs(a % N - b % N) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
function build() {
  N = level < 3 ? 5 : 6; CS = Math.floor(450 / N); X0 = (W - CS * N) / 2; Y0 = 230;
  const K = N - 1;
  for (let tries = 0; tries < 500; tries++) {
    const own = new Array(N * N).fill(-1), ds = [];
    for (let k = 0; k < K; k++) {
      let ok = false;
      for (let a = 0; a < 60 && !ok; a++) {
        const free = []; for (let i = 0; i < N * N; i++) if (own[i] < 0) free.push(i); if (!free.length) break;
        const path = [free[GM.ri(0, free.length - 1)]], len = GM.ri(3, 5);
        while (path.length < len) {
          const l = path[path.length - 1], c = [l - N, l + N, l - 1, l + 1].filter(x => x >= 0 && x < N * N && own[x] < 0 && !path.includes(x) && adj(l, x));
          if (!c.length) break; path.push(c[GM.ri(0, c.length - 1)]);
        }
        if (path.length >= 3) { path.forEach(x => own[x] = k); ds.push([path[0], path[path.length - 1]]); ok = true; }
      }
      if (!ok) break;
    }
    if (ds.length === K) { dots = ds; break; }
  }
  paths = dots.map(d => [d[0]]); done = dots.map(() => false); drawing = -1;
}
function reset() { level = 1; score = 0; left = 70; build(); }
const st = GM.flow({ id: 'mitten', title: 'Mitten Flow', reset, help: ['Drag from a dot to its match', 'Paths cannot cross', 'Solve puzzles before time runs out'] });
reset();
const dotAt = c => dots.findIndex(d => d[0] === c || d[1] === c);
const occ = c => paths.findIndex(p => p.includes(c));
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || p.key) return;
  const c = cellOf(p); if (c < 0) return;
  const d = dotAt(c);
  if (d >= 0) { paths[d] = [c]; done[d] = false; drawing = d; GM.sfx.tap(); }
  else { const k = occ(c); if (k >= 0) { paths[k] = paths[k].slice(0, paths[k].indexOf(c) + 1); done[k] = false; drawing = k; } }
});
function stepTo(c) {
  const pa = paths[drawing], last = pa[pa.length - 1]; if (c === last || !adj(c, last)) return false;
  if (pa.length >= 2 && c === pa[pa.length - 2]) { pa.pop(); return true; }
  const d = dotAt(c);
  if (d === drawing && c !== pa[0]) { pa.push(c); done[drawing] = true; drawing = -1; GM.sfx.good(); check(); return false; }
  if (d < 0 && occ(c) < 0) { pa.push(c); GM.beep(500 + pa.length * 30, .04, 'sine', .05); return true; }
  return false;
}
GM.on('move', p => {
  if (st.scene !== 'play' || drawing < 0) return;
  const c = cellOf(p); if (c < 0) return;
  // fast drags can skip cells: walk towards the pointer cell one step at a time
  for (let i = 0; i < 6 && drawing >= 0; i++) {
    const pa = paths[drawing], last = pa[pa.length - 1]; if (c === last) return;
    const dr = Math.floor(c / N) - Math.floor(last / N), dc = c % N - last % N;
    const nx = Math.abs(dr) >= Math.abs(dc) ? last + Math.sign(dr) * N : last + Math.sign(dc);
    if (!stepTo(nx)) return;
  }
});
GM.on('up', () => { drawing = -1; });
function check() {
  if (!done.every(x => x)) return;
  score++; level++; left += 20; GM.sfx.win(); GM.burst(W / 2, 400, '#ffd86b', 30); build();
}
GM.start({
  update(dt) { if (st.scene !== 'play') return; left -= dt; if (left <= 0) { left = 0; GM.sfx.bad(); GM.gameOver(score); } },
  draw() {
    GM.bg('#ffe3ec', '#cdebff');
    GM.rr(X0 - 10, Y0 - 10, N * CS + 20, N * CS + 20, 22, 'rgba(255,255,255,.65)');
    for (let i = 0; i < N * N; i++) GM.rr(X0 + (i % N) * CS + 3, Y0 + Math.floor(i / N) * CS + 3, CS - 6, CS - 6, 12, 'rgba(120,100,160,.12)');
    const ctr = c => [X0 + (c % N) * CS + CS / 2, Y0 + Math.floor(c / N) * CS + CS / 2];
    paths.forEach((pa, k) => {
      ctx.strokeStyle = COLS[k]; ctx.lineWidth = CS * 0.42; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      pa.forEach((c, i) => { const q = ctr(c); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
    });
    dots.forEach((d, k) => d.forEach(c => { const q = ctr(c); ctx.fillStyle = COLS[k]; ctx.beginPath(); ctx.arc(q[0], q[1], CS * 0.33, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(q[0] - 5, q[1] - 6, CS * 0.1, 0, 7); ctx.fill(); }));
    GM.text('Solved ' + score, 24, 44, 30, '#7a5a8a', 'left');
    GM.text(Math.ceil(left) + 's', W / 2, 140, 52, left < 10 ? '#ff5a7a' : '#7a5a8a');
    GM.drawOverlay();
  }
});
