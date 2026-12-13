// Sleigh Slide: slide the numbered tiles back into order.
const { W, H, ctx } = GM;
const N = 4, S = 120, X0 = 30, Y0 = 250;
let t, moves, score;
const nbrs = i => { const r = Math.floor(i / N), c = i % N, o = []; if (r > 0) o.push(i - N); if (r < N - 1) o.push(i + N); if (c > 0) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
function reset() {
  t = []; for (let i = 0; i < 16; i++) t.push((i + 1) % 16);
  let b = 15, prev = -1;
  for (let i = 0; i < 160; i++) { const nb = nbrs(b).filter(x => x !== prev); const n = nb[GM.ri(0, nb.length - 1)]; t[b] = t[n]; t[n] = 0; prev = b; b = n; }
  moves = 0; score = 0;
}
const st = GM.flow({ id: 'sleigh', title: 'Sleigh Slide', overTitle: 'Puzzle solved!', reset, help: ['Tap a tile to slide it', 'Put the numbers in order 1-15'] });
reset();
const isSolved = () => t.every((v, i) => v === (i + 1) % 16);
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || p.key) return;
  const c = Math.floor((p.x - X0) / S), r = Math.floor((p.y - Y0) / S);
  if (c < 0 || c >= N || r < 0 || r >= N) return;
  const i = r * N + c, b = t.indexOf(0), br = Math.floor(b / N), bc = b % N;
  if (r === br && c !== bc) { const d = c > bc ? 1 : -1; for (let k = bc; k !== c; k += d) t[br * N + k] = t[br * N + k + d]; t[i] = 0; }
  else if (c === bc && r !== br) { const d = r > br ? 1 : -1; for (let k = br; k !== r; k += d) t[k * N + bc] = t[(k + d) * N + bc]; t[i] = 0; }
  else return;
  moves++; GM.sfx.tap();
  if (isSolved()) { score = Math.max(10, 400 - moves * 3); GM.sfx.win(); GM.gameOver(score); }
});
GM.start({
  update() { },
  draw() {
    GM.bg('#cfe8ff', '#f7d6ea');
    GM.rr(X0 - 12, Y0 - 12, N * S + 24, N * S + 24, 26, 'rgba(255,255,255,.55)');
    for (let i = 0; i < 16; i++) {
      const v = t[i]; if (!v) continue;
      const x = X0 + (i % N) * S, y = Y0 + Math.floor(i / N) * S;
      GM.rr(x + 5, y + 5, S - 10, S - 10, 20, `hsl(${(v * 23 + 190) % 360},75%,78%)`);
      GM.text(String(v), x + S / 2, y + S / 2, 44, '#fff');
    }
    GM.text('Moves ' + moves, W / 2, 130, 38, '#5a4a7a');
    GM.drawOverlay();
  }
});
