// Snow Hole Whack: tap the snowmen as they pop up. Leave the grumpy coal alone.
const { W, H, ctx } = GM;
let holes, score, left, spawnT;
const hx = i => 100 + (i % 3) * 170, hy = i => 360 + Math.floor(i / 3) * 190;
function reset() { holes = Array.from({ length: 9 }, () => ({ t: 0, kind: 0, pop: 0 })); score = 0; left = 30; spawnT = 0.5; }
const st = GM.flow({ id: 'whack', title: 'Snow Hole Whack', titleSize: 50, reset, help: ['Tap the snowmen when they pop up', 'Avoid the grumpy coal', '30 seconds on the clock'] });
reset();
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || p.key) return;
  for (let i = 0; i < 9; i++) {
    const h = holes[i]; if (h.t > 0 && Math.abs(p.x - hx(i)) < 70 && p.y > hy(i) - 120 && p.y < hy(i) + 40) {
      if (h.kind === 0) { score++; GM.sfx.good(); GM.burst(hx(i), hy(i) - 50, '#fff', 10); } else { score = Math.max(0, score - 2); left = Math.max(0, left - 3); GM.sfx.bad(); GM.burst(hx(i), hy(i) - 50, '#555', 10); }
      h.t = 0; return;
    }
  }
});
GM.start({
  update(dt) {
    for (const h of holes) { if (h.t > 0) { h.t -= dt; h.pop = Math.min(1, h.pop + dt * 8); } else h.pop = Math.max(0, h.pop - dt * 8); }
    if (st.scene !== 'play') return;
    left -= dt; if (left <= 0) { left = 0; GM.sfx.win(); GM.gameOver(score); return; }
    spawnT -= dt;
    if (spawnT <= 0) { const free = holes.map((h, i) => i).filter(i => holes[i].t <= 0); if (free.length) { const h = holes[free[GM.ri(0, free.length - 1)]]; h.t = GM.rand(0.9, 1.4) - (30 - left) * 0.012; h.kind = Math.random() < 0.2 ? 1 : 0; } spawnT = Math.max(0.3, 0.75 - (30 - left) * 0.015); }
  },
  draw() {
    GM.bg('#cfe8ff', '#fdf3f8');
    ctx.fillStyle = '#f5faff'; ctx.fillRect(0, 250, W, H);
    for (let i = 0; i < 9; i++) {
      const x = hx(i), y = hy(i), h = holes[i];
      ctx.fillStyle = '#9fb8d6'; ctx.beginPath(); ctx.ellipse(x, y, 72, 26, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(x - 90, y - 140, 180, 140); ctx.clip();
      const off = (1 - h.pop) * 110;
      if (h.kind === 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - 18 + off, 40, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 72 + off, 28, 0, 7); ctx.fill(); ctx.fillStyle = '#ff7fa8'; ctx.fillRect(x - 22, y - 56 + off, 44, 9); ctx.fillStyle = '#4a3a5a'; ctx.beginPath(); ctx.arc(x - 9, y - 78 + off, 3.5, 0, 7); ctx.arc(x + 9, y - 78 + off, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = '#ff9f4a'; ctx.beginPath(); ctx.moveTo(x, y - 72 + off); ctx.lineTo(x + 16, y - 67 + off); ctx.lineTo(x, y - 64 + off); ctx.fill(); }
      else { ctx.fillStyle = '#4a4458'; ctx.beginPath(); ctx.arc(x, y - 36 + off, 38, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 13, y - 42 + off, 6, 0, 7); ctx.arc(x + 13, y - 42 + off, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 22, y - 56 + off); ctx.lineTo(x - 6, y - 50 + off); ctx.moveTo(x + 22, y - 56 + off); ctx.lineTo(x + 6, y - 50 + off); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = '#c3d6ee'; ctx.beginPath(); ctx.ellipse(x, y + 4, 72, 20, 0, 0, Math.PI); ctx.fill();
    }
    GM.text('Score ' + score, 24, 44, 30, '#5a4a7a', 'left'); GM.text(Math.ceil(left) + 's', W / 2, 150, 70, left < 8 ? '#ff5a7a' : '#5a4a7a');
    GM.drawOverlay();
  }
});
