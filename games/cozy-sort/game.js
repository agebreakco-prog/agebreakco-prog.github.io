// Cozy Sort (deep edition): 5 levels of ball-sorting with undo, move-par stars, saved progress.
const { W, H, ctx } = K;
const COLS = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b', '#c7a3ff', '#ff9f68', '#6b8cff'];
const CAP = 4, PAR = [4, 5, 5.5, 6, 6.5];
let tubes, sel, moves, undos, hist, lift, glow, k;
function ball(c) { return { c, dx: 0, dy: 0 }; }
function build(i) {
  k = 3 + i; const balls = [];
  for (let c = 0; c < k; c++) for (let n = 0; n < CAP; n++) balls.push(c);
  const solved = () => { for (let c = 0; c < k; c++) { const s = balls.slice(c * CAP, c * CAP + CAP); if (s.some(x => x !== s[0])) return false; } return true; };
  do { for (let n = balls.length - 1; n > 0; n--) { const j = K.ri(0, n);[balls[n], balls[j]] = [balls[j], balls[n]]; } } while (solved());
  tubes = []; for (let c = 0; c < k; c++) tubes.push(balls.slice(c * CAP, c * CAP + CAP).map(ball)); tubes.push([], []);
  sel = -1; moves = 0; undos = 5; hist = []; lift = tubes.map(() => ({ y: 0 })); glow = tubes.map(() => 0);
}
function layout() {
  const n = tubes.length, per = Math.min(n, 5), rows = Math.ceil(n / per), tw = 70, y0 = rows === 1 ? 330 : 250;
  return tubes.map((t, i) => { const r = Math.floor(i / per), c = i % per, inRow = Math.min(per, n - r * per), g = (W - inRow * tw) / (inRow + 1); return { x: g + c * (tw + g), y: y0 + r * 290, w: tw, h: 250 }; });
}
const slot = (b, j) => ({ x: b.x + b.w / 2, y: b.y + b.h - 32 - j * 56 });
const full = t => t.length === CAP && t.every(x => x.c === t[0].c);
function move(a, b, record = true) {
  const L = layout(), from = slot(L[a], tubes[a].length - 1), bl = tubes[a].pop();
  const to = slot(L[b], tubes[b].length); bl.dx = from.x - to.x; bl.dy = from.y - to.y; K.tween(bl, { dx: 0, dy: 0 }, .26, 'out'); tubes[b].push(bl);
  if (record) { hist.push([a, b]); moves++; }
  return bl;
}
function check() {
  const L = layout();
  tubes.forEach((t, i) => { if (full(t) && !glow[i]) { glow[i] = 1; const p = slot(L[i], 1); K.burst(p.x, L[i].y + 120, [COLS[t[0].c], '#fff'], 16); K.pop('Sorted', p.x, L[i].y - 10, '#fff', 26); K.sound('good'); } });
  if (tubes.every(t => !t.length || full(t))) {
    const par = Math.round(k * PAR[k - 3] ), st = moves <= par ? 3 : moves <= par * 1.6 ? 2 : 1;
    const score = Math.max(100, k * 1000 - moves * 15 + Math.max(0, 90 - Math.floor(K.runTime)) * 8);
    L.forEach(q => K.burst(q.x + 35, q.y + 100, COLS, 10)); K.shake(6);
    K.end(true, { score, stars: st, lines: ['Moves ' + moves + ' (par ' + par + ')', 'Time ' + Math.floor(K.runTime) + 's', 'Undos left ' + undos] });
  }
}
function input(n, p) {
  if (n !== 'down' || p.key) return;
  const L = layout(), i = L.findIndex(b => K.hit(b, p)); if (i < 0) { if (sel >= 0) K.tween(lift[sel], { y: 0 }, .12); sel = -1; return; }
  if (sel < 0) { if (tubes[i].length && !glow[i]) { sel = i; K.tween(lift[i], { y: -26 }, .14, 'back'); K.sound('tap'); } return; }
  if (i === sel) { K.tween(lift[i], { y: 0 }, .12); sel = -1; return; }
  const a = tubes[sel], b = tubes[i], s = sel;
  K.tween(lift[s], { y: 0 }, .12); sel = -1;
  if (b.length < CAP && !glow[i] && (!b.length || b[b.length - 1].c === a[a.length - 1].c)) { move(s, i); K.sound('pop'); check(); }
  else { K.sound('bad'); K.shake(3); }
}
function undo() {
  if (!hist.length || undos <= 0 || K.over) return; const [a, b] = hist.pop(); undos--; glow[b] = 0; glow[a] = 0; move(b, a, false); moves++; K.sound('tap');
}
K.init({
  id: 'cozysort', title: 'Cozy Sort', tagline: 'Sort the baubles, one tube at a time', accent: '#ff6fa5', theme: ['#ffd3e3', '#8f78e0'],
  levels: [
    { name: 'First Snow', desc: '3 colours, 2 spare tubes' }, { name: 'Mittens', desc: '4 colours, a little trickier' },
    { name: 'Hot Cocoa', desc: '5 colours, plan ahead' }, { name: 'Fireside', desc: '6 colours, 8 tubes' }, { name: 'Midnight Feast', desc: '7 colours, the big sort' }],
  tutorial: [
    { title: 'Move one ball', lines: ['Tap a tube to pick up its top ball,', 'then tap another tube to drop it.'], draw: (c, x, y, t) => { for (let i = 0; i < 3; i++) { K.rr(x - 150 + i * 100 - 35, y - 100, 70, 200, 28, 'rgba(255,255,255,.4)', '#fff'); } [0, 1, 2].forEach(j => { c.fillStyle = COLS[j]; c.beginPath(); c.arc(x - 150, y + 70 - j * 52 - (j === 2 ? 20 : 0), 23, 0, 7); c.fill(); }); const f = (Math.sin(t * 2) + 1) / 2; c.fillStyle = COLS[2]; c.beginPath(); c.arc(x - 150 + f * 100, y - 40 - Math.sin(f * 3.14) * 60, 23, 0, 7); c.fill(); } },
    { title: 'Same colour only', lines: ['A ball can land on an empty tube', 'or on a ball of the same colour.', 'Tubes hold 4 balls.'] },
    { title: 'Stars and undo', lines: ['Finish in few moves for 3 stars.', 'Undo takes back a move (5 per level).', 'Beat a level to unlock the next one.'] }],
  hero: (c, x, y, t) => { for (let i = 0; i < 3; i++) { K.rr(x - 140 + i * 100 - 35, y - 110, 70, 220, 30, 'rgba(255,255,255,.4)', '#fff'); for (let j = 0; j < 3; j++) { c.fillStyle = COLS[(i + j * 2) % 5]; c.beginPath(); c.arc(x - 140 + i * 100, y + 80 - j * 56 + Math.sin(t * 2 + i + j) * 3, 25, 0, 7); c.fill(); } } },
  start: build, input, update() { glow.forEach((g, i) => { if (g && g < 1.6) glow[i] = g + .0; }); },
  draw() {
    K.bg(); K.text('Level ' + (K.level + 1), W / 2, 120, 46, '#fff'); K.text('Moves ' + moves, W / 2, 170, 26, '#fff');
    const L = layout();
    L.forEach((b, i) => {
      K.rr(b.x, b.y, b.w, b.h, 30, glow[i] ? 'rgba(255,240,170,.6)' : 'rgba(255,255,255,.4)', i === sel ? '#ff6fa5' : glow[i] ? '#ffd23f' : 'rgba(255,255,255,.9)');
      tubes[i].forEach((bl, j) => {
        const p = slot(b, j), y = p.y + bl.dy + (j === tubes[i].length - 1 ? lift[i].y : 0), x = p.x + bl.dx;
        ctx.fillStyle = COLS[bl.c]; ctx.beginPath(); ctx.arc(x, y, 25, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x - 8, y - 8, 7, 0, 7); ctx.fill();
        if (glow[i]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 25 + Math.sin(K.t * 5 + j) * 2, 0, 7); ctx.stroke(); }
      });
    });
    if (K.scene === 'play' && !K.over) {
      K.button('Undo (' + undos + ')', 150, H - 70, 230, 70, '#5b7fe0', undo, { size: 28, disabled: !hist.length || !undos });
      K.button('Restart', 390, H - 70, 220, 70, '#ff6fa5', () => build(K.level), { size: 28 });
    }
  }
});
