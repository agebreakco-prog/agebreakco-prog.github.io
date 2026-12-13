// Bubble Pop Rush: pop rising bubbles before 10 escape. Pop only the target colour for bonus.
const { W, H, ctx } = GM;
const COLS = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b', '#c7a3ff'];
let bubbles, score, missed, spawn, target, tchange, combo;
function reset() { bubbles = []; score = 0; missed = 0; spawn = 0; target = 0; tchange = 8; combo = 0; }
const st = GM.flow({ id: 'bubble', title: 'Bubble Pop Rush', titleSize: 50, reset, help: ['Tap bubbles before they float away', 'Target colour = double points'] });
reset();
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed) return;
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 8) {
      bubbles.splice(i, 1); const pts = b.c === target ? 2 : 1; combo = b.c === target ? combo + 1 : 0; score += pts + Math.floor(combo / 5);
      GM.burst(b.x, b.y, COLS[b.c], 12); GM.beep(500 + b.c * 120 + combo * 20, .07, 'sine', .12); return;
    }
  }
});
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    spawn -= dt; tchange -= dt;
    if (tchange <= 0) { tchange = 8; target = GM.ri(0, 4); GM.beep(880, .1, 'triangle'); }
    if (spawn <= 0) { spawn = Math.max(.28, .9 - score * .006); bubbles.push({ x: GM.rand(50, W - 50), y: H + 50, r: GM.rand(30, 48), c: GM.ri(0, 4), v: GM.rand(110, 170) + score * 1.5, ph: GM.rand(0, 6) }); }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.y -= b.v * dt; b.x += Math.sin(GM.t * 2 + b.ph) * 30 * dt;
      if (b.y < 90) { bubbles.splice(i, 1); missed++; GM.sfx.bad(); if (missed >= 10) GM.gameOver(score); }
    }
  },
  draw() {
    GM.bg('#7fd6ff', '#ffd1e3');
    for (const b of bubbles) {
      const g = ctx.createRadialGradient(b.x - b.r * .3, b.y - b.r * .3, 2, b.x, b.y, b.r);
      g.addColorStop(0, '#fff'); g.addColorStop(.35, COLS[b.c]); g.addColorStop(1, COLS[b.c] + '99');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      if (b.c === target) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); }
    }
    GM.rr(0, 0, W, 90, 0, 'rgba(255,255,255,.35)');
    GM.text('Score ' + score, 20, 45, 32, '#fff', 'left');
    ctx.fillStyle = COLS[target]; ctx.beginPath(); ctx.arc(W / 2 + 60, 45, 20, 0, 7); ctx.fill(); GM.text('Target', W / 2 - 20, 45, 26, '#fff');
    GM.text('Escaped ' + missed + '/10', W / 2, H - 40, 26, '#fff');
    GM.drawOverlay();
  }
});
