// Light Chain: each tap flips a bulb and its neighbours. Turn them all on.
const { W, H, ctx } = GM;
const N = 5, S = 92, X0 = (W - N * S) / 2, Y0 = 250;
let g, score, left, moves;
function press(i) { const r = Math.floor(i / N), c = i % N; g[i] = !g[i]; if (r > 0) g[i - N] = !g[i - N]; if (r < N - 1) g[i + N] = !g[i + N]; if (c > 0) g[i - 1] = !g[i - 1]; if (c < N - 1) g[i + 1] = !g[i + 1]; }
function build() {
  do { g = new Array(N * N).fill(true); const k = GM.ri(5, 9); for (let j = 0; j < k; j++) press(GM.ri(0, N * N - 1)); } while (g.every(x => x));
  moves = 0;
}
function reset() { score = 0; left = 75; build(); }
const st = GM.flow({ id: 'lightchain', title: 'Light Chain', reset, help: ['Tap a bulb: it and its neighbours flip', 'Light the whole string', 'Beat the clock'] });
reset();
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || p.key) return;
  const c = Math.floor((p.x - X0) / S), r = Math.floor((p.y - Y0) / S); if (c < 0 || c >= N || r < 0 || r >= N) return;
  press(r * N + c); moves++; GM.beep(600 + (r + c) * 40, .06, 'triangle', .08);
  if (g.every(x => x)) { score++; left += 25; GM.sfx.win(); GM.burst(W / 2, 450, '#ffe27a', 30); build(); }
});
GM.start({
  update(dt) { if (st.scene !== 'play') return; left -= dt; if (left <= 0) { left = 0; GM.sfx.bad(); GM.gameOver(score); } },
  draw() {
    GM.bg('#1e2a55', '#5b4b92');
    GM.rr(X0 - 12, Y0 - 12, N * S + 24, N * S + 24, 26, 'rgba(255,255,255,.12)');
    for (let i = 0; i < N * N; i++) {
      const x = X0 + (i % N) * S + S / 2, y = Y0 + Math.floor(i / N) * S + S / 2;
      if (g[i]) { const gr = ctx.createRadialGradient(x, y, 4, x, y, 52); gr.addColorStop(0, 'rgba(255,240,150,.9)'); gr.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = gr; ctx.fillRect(x - 55, y - 55, 110, 110); }
      ctx.fillStyle = g[i] ? `hsl(${(i * 47) % 360},90%,75%)` : '#3a3466'; ctx.beginPath(); ctx.arc(x, y, 31, 0, 7); ctx.fill();
      ctx.fillStyle = g[i] ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x - 9, y - 10, 8, 0, 7); ctx.fill();
    }
    GM.text('Solved ' + score, 24, 44, 30, '#fff', 'left'); GM.text(Math.ceil(left) + 's', W / 2, 140, 54, left < 10 ? '#ff7a9a' : '#ffe27a');
    GM.text('Taps ' + moves, W / 2, 200, 26, '#cfc8ff', 'center', '600');
    GM.drawOverlay();
  }
});
