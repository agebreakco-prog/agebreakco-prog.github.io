// Pastel Fill: flood the whole board with one colour before you run out of moves.
const { W, H, ctx } = GM;
const N = 12, CS = 40, X0 = 30, Y0 = 200, COLS = ['#ff9fb8', '#8fd0ff', '#ffe08a', '#a5e8b5', '#c3a6ff', '#ffb98a'];
let b, moves, limit, score;
function build() { b = []; for (let i = 0; i < N * N; i++) b.push(GM.ri(0, 5)); moves = 0; limit = 24; }
function reset() { score = 0; build(); }
const st = GM.flow({ id: 'pastelfill', title: 'Pastel Fill', reset, help: ['Pick a colour to flood from the corner', 'Fill the board in the move limit'] });
reset();
const pal = i => ({ x: 30 + i * 80, y: 740, w: 70, h: 70 });
function flood(to) {
  const from = b[0]; if (from === to) return false;
  const stack = [0], seen = new Set([0]);
  while (stack.length) {
    const i = stack.pop(); b[i] = to; const r = Math.floor(i / N), c = i % N;
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(q => { if (q[0] < 0 || q[0] >= N || q[1] < 0 || q[1] >= N) return; const j = q[0] * N + q[1]; if (!seen.has(j) && b[j] === from) { seen.add(j); stack.push(j); } });
  }
  return true;
}
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || p.key) return;
  for (let i = 0; i < 6; i++) if (GM.hit(pal(i), p)) {
    if (!flood(i)) return; moves++; GM.beep(500 + i * 60, .07, 'triangle', .08);
    if (b.every(v => v === b[0])) { score++; GM.sfx.win(); GM.burst(W / 2, 400, COLS[i], 30); build(); }
    else if (moves >= limit) { GM.sfx.bad(); GM.gameOver(score); }
    return;
  }
});
GM.start({
  update() { },
  draw() {
    GM.bg('#fff0f6', '#d9ecff');
    for (let i = 0; i < N * N; i++) GM.rr(X0 + (i % N) * CS + 1, Y0 + Math.floor(i / N) * CS + 1, CS - 2, CS - 2, 8, COLS[b[i]]);
    for (let i = 0; i < 6; i++) { const q = pal(i); GM.rr(q.x, q.y, q.w, q.h, 22, COLS[i], i === b[0] ? '#fff' : null); }
    GM.text('Moves ' + (limit - moves), W / 2, 130, 56, '#7a5a8a'); GM.text('Boards ' + score, 24, 44, 28, '#7a5a8a', 'left');
    GM.drawOverlay();
  }
});
