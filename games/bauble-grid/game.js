// Bauble Grid: fill the 4x4 grid so every row, column and 2x2 box holds each colour once. No words needed.
const { W, H, ctx } = GM;
const S = 110, X0 = (W - 4 * S) / 2, Y0 = 220, COLS = ['#ff8fb5', '#7cc4ff', '#ffd36b', '#9be3b0'];
let sol, g, given, sel, mist, score, flash;
const ok = (a, i, v) => { const r = Math.floor(i / 4), c = i % 4; for (let k = 0; k < 4; k++) { if (k !== c && a[r * 4 + k] === v) return false; if (k !== r && a[k * 4 + c] === v) return false; } const br = r - r % 2, bc = c - c % 2; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const j = (br + y) * 4 + bc + x; if (j !== i && a[j] === v) return false; } return true; };
function fill(a, i) { if (i === 16) return true; const vs = [0, 1, 2, 3].sort(() => Math.random() - .5); for (const v of vs) if (ok(a, i, v)) { a[i] = v; if (fill(a, i + 1)) return true; a[i] = -1; } return false; }
function count(a, i, lim) { while (i < 16 && a[i] >= 0) i++; if (i === 16) return 1; let n = 0; for (let v = 0; v < 4 && n < lim; v++) if (ok(a, i, v)) { a[i] = v; n += count(a, i + 1, lim - n); a[i] = -1; } return n; }
function build() {
  sol = new Array(16).fill(-1); fill(sol, 0); g = sol.slice(); const idx = [...Array(16).keys()].sort(() => Math.random() - .5); let rem = 0;
  for (const i of idx) { if (rem >= 9) break; const v = g[i]; g[i] = -1; if (count(g.slice(), 0, 2) === 1) rem++; else g[i] = v; }
  given = g.map(v => v >= 0); sel = -1; flash = 0;
}
function reset() { score = 0; mist = 0; build(); }
const st = GM.flow({ id: 'baublegrid', title: 'Bauble Grid', reset, help: ['Tap a square, then tap a colour', 'Each colour once per row, column and box', 'Three mistakes end the game'] });
reset();
const pal = i => ({ x: 50 + i * 110, y: 720, w: 100, h: 100 });
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || p.key) return;
  const c = Math.floor((p.x - X0) / S), r = Math.floor((p.y - Y0) / S);
  if (c >= 0 && c < 4 && r >= 0 && r < 4) { const i = r * 4 + c; sel = given[i] || g[i] >= 0 ? -1 : i; GM.sfx.tap(); return; }
  for (let i = 0; i < 4; i++) if (GM.hit(pal(i), p) && sel >= 0) {
    if (sol[sel] === i) { g[sel] = i; GM.sfx.good(); sel = -1; if (g.every(v => v >= 0)) { score++; GM.sfx.win(); GM.burst(W / 2, 440, '#ffd86b', 30); build(); } }
    else { mist++; flash = 1; GM.sfx.bad(); if (mist >= 3) GM.gameOver(score); }
    return;
  }
});
GM.start({
  update(dt) { flash = Math.max(0, flash - dt * 2); },
  draw() {
    GM.bg('#e9defa', '#ffe3ee');
    GM.rr(X0 - 12, Y0 - 12, 4 * S + 24, 4 * S + 24, 26, 'rgba(255,255,255,.7)');
    for (let i = 0; i < 16; i++) {
      const x = X0 + (i % 4) * S, y = Y0 + Math.floor(i / 4) * S;
      GM.rr(x + 4, y + 4, S - 8, S - 8, 18, i === sel ? '#fff4b8' : 'rgba(150,130,190,.18)', i === sel ? '#ffb347' : null);
      if (g[i] >= 0) { ctx.fillStyle = COLS[g[i]]; ctx.beginPath(); ctx.arc(x + S / 2, y + S / 2, 34, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x + S / 2 - 10, y + S / 2 - 11, 8, 0, 7); ctx.fill(); if (given[i]) { ctx.strokeStyle = 'rgba(90,70,120,.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + S / 2, y + S / 2, 40, 0, 7); ctx.stroke(); } }
    }
    ctx.strokeStyle = 'rgba(90,70,120,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(X0 + 2 * S, Y0); ctx.lineTo(X0 + 2 * S, Y0 + 4 * S); ctx.moveTo(X0, Y0 + 2 * S); ctx.lineTo(X0 + 4 * S, Y0 + 2 * S); ctx.stroke();
    for (let i = 0; i < 4; i++) { const q = pal(i); GM.rr(q.x, q.y, q.w, q.h, 28, COLS[i]); }
    if (flash > 0) { ctx.fillStyle = `rgba(255,60,100,${flash * 0.3})`; ctx.fillRect(0, 0, W, H); }
    GM.text('Solved ' + score, 24, 44, 30, '#6a4a8a', 'left'); GM.text('Mistakes ' + mist + '/3', W / 2, 140, 40, '#6a4a8a');
    GM.drawOverlay();
  }
});
