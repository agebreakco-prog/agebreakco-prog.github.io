// Cozy Memory: flip two cards, find all matching pairs in as few moves as possible.
const { W, H, ctx } = GM;
const SH = ['heart', 'star', 'moon', 'flower', 'drop', 'diamond', 'cloud', 'leaf', 'bell', 'tree'];
const SC = ['#ff6fa5', '#ffd86b', '#c7a3ff', '#ff9f68', '#7fd6ff', '#6bd6b0', '#a8b8ff', '#9be59b', '#ffc75f', '#5fbf7f'];
let cards, open, lock, moves, found, round, timeLeft;
function deal() {
  const pairs = Math.min(4 + round * 2, 10), ids = []; for (let i = 0; i < pairs; i++) ids.push(i, i);
  for (let i = ids.length - 1; i > 0; i--) { const j = GM.ri(0, i);[ids[i], ids[j]] = [ids[j], ids[i]]; }
  const cols = 4, rows = Math.ceil(ids.length / cols), cw = 110, ch = Math.min(130, (H - 360) / rows - 14);
  cards = ids.map((id, i) => ({ id, x: (W - cols * (cw + 14)) / 2 + 7 + (i % cols) * (cw + 14), y: 250 + Math.floor(i / cols) * (ch + 14), w: cw, h: ch, up: false, done: false, f: 0 }));
  open = []; lock = 0; found = 0; timeLeft = 30 + pairs * 6;
}
function reset() { round = 0; moves = 0; deal(); }
const st = GM.flow({ id: 'memory', title: 'Cozy Memory', reset, help: ['Flip two cards to find pairs', 'Beat the clock each round'] });
reset();
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || lock > 0) return;
  const c = cards.find(c => GM.hit(c, p)); if (!c || c.up || c.done) return;
  c.up = true; open.push(c); GM.sfx.tap();
  if (open.length === 2) {
    moves++;
    if (open[0].id === open[1].id) { open.forEach(o => { o.done = true; GM.burst(o.x + o.w / 2, o.y + o.h / 2, SC[o.id]); }); found++; open = []; GM.sfx.good();
      if (found * 2 === cards.length) { GM.sfx.win(); round++; GM.ad(); deal(); } }
    else lock = 0.8;
  }
});
function shape(n, x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath();
  if (n === 'heart') { ctx.moveTo(x, y + s * .7); ctx.bezierCurveTo(x - s * 1.3, y - s * .2, x - s * .4, y - s * 1.1, x, y - s * .35); ctx.bezierCurveTo(x + s * .4, y - s * 1.1, x + s * 1.3, y - s * .2, x, y + s * .7); }
  else if (n === 'star' || n === 'flower') { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? s * (n === 'star' ? .45 : .7) : s; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } }
  else if (n === 'moon') { ctx.arc(x, y, s, 0.5, 5.8); ctx.arc(x + s * .45, y - s * .1, s * .8, 5.6, 0.7, true); }
  else if (n === 'drop') { ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x + s, y + s * .2, x, y + s * .8); ctx.quadraticCurveTo(x - s, y + s * .2, x, y - s); }
  else if (n === 'diamond') { ctx.moveTo(x, y - s); ctx.lineTo(x + s * .75, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * .75, y); }
  else if (n === 'cloud') { ctx.arc(x - s * .4, y + s * .1, s * .45, 0, 7); ctx.arc(x + s * .1, y - s * .2, s * .55, 0, 7); ctx.arc(x + s * .55, y + s * .15, s * .4, 0, 7); }
  else if (n === 'leaf') { ctx.ellipse(x, y, s * .5, s, .6, 0, 7); }
  else if (n === 'bell') { ctx.moveTo(x - s * .8, y + s * .6); ctx.quadraticCurveTo(x - s * .6, y - s, x, y - s); ctx.quadraticCurveTo(x + s * .6, y - s, x + s * .8, y + s * .6); ctx.arc(x, y + s * .7, s * .2, 0, 7); }
  else { ctx.moveTo(x, y - s); ctx.lineTo(x + s * .8, y + s * .7); ctx.lineTo(x - s * .8, y + s * .7); }
  ctx.fill();
}
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    for (const c of cards) c.f += ((c.up || c.done ? 1 : 0) - c.f) * Math.min(1, dt * 12);
    if (lock > 0) { lock -= dt; if (lock <= 0) { open.forEach(o => o.up = false); open = []; } }
    timeLeft -= dt; if (timeLeft <= 0) { GM.sfx.bad(); GM.gameOver(round * 100 + found * 10); }
  },
  draw() {
    GM.bg('#ffd9e6', '#b9a6ff');
    GM.text('Round ' + (round + 1), W / 2, 110, 46, '#fff'); GM.text('Time ' + Math.ceil(timeLeft) + '   Moves ' + moves, W / 2, 175, 28, '#fff');
    for (const c of cards) {
      const sx = Math.abs(Math.cos(c.f * Math.PI)), cx = c.x + c.w / 2;
      ctx.save(); ctx.translate(cx, 0); ctx.scale(Math.max(.05, sx), 1); ctx.translate(-cx, 0);
      if (c.f < .5) { GM.rr(c.x, c.y, c.w, c.h, 16, '#ff8fb1'); GM.rr(c.x + 10, c.y + 10, c.w - 20, c.h - 20, 10, null, 'rgba(255,255,255,.7)'); }
      else { GM.rr(c.x, c.y, c.w, c.h, 16, c.done ? '#fff8e6' : '#fff'); shape(SH[c.id], c.x + c.w / 2, c.y + c.h / 2, Math.min(c.w, c.h) * .3, SC[c.id]); }
      ctx.restore();
    }
    GM.drawOverlay();
  }
});
