// Gift Catcher: slide the sleigh basket, catch gifts, dodge coal.
const { W, H, ctx } = GM;
let bx, items, score, lives, spawn, speed;
const COLS = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b', '#c7a3ff'];
function reset() { bx = W / 2; items = []; score = 0; lives = 3; spawn = 0; speed = 3; }
const st = GM.flow({ id: 'gift', title: 'Gift Catcher', reset, help: ['Drag or use arrows to move', 'Catch gifts, avoid coal!'] });
reset();
GM.on('move', p => { if (st.scene === 'play') bx = Math.max(60, Math.min(W - 60, p.x)); });
GM.on('down', p => { if (st.scene === 'play' && !p.key && !p.consumed) bx = Math.max(60, Math.min(W - 60, p.x)); });
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    if (GM.keys.ArrowLeft || GM.keys.a) bx -= 520 * dt; if (GM.keys.ArrowRight || GM.keys.d) bx += 520 * dt;
    bx = Math.max(60, Math.min(W - 60, bx));
    speed += dt * 0.08; spawn -= dt;
    if (spawn <= 0) { spawn = Math.max(0.35, 1.1 - score * 0.01); const coal = Math.random() < Math.min(0.35, 0.12 + score * 0.004); items.push({ x: GM.rand(40, W - 40), y: -40, coal, c: COLS[GM.ri(0, 4)], r: GM.rand(-.3, .3), s: GM.rand(0.8, 1.3) }); }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.y += speed * it.s * 60 * dt;
      if (it.y > H - 150 && it.y < H - 100 && Math.abs(it.x - bx) < 70) {
        items.splice(i, 1);
        if (it.coal) { lives--; GM.sfx.bad(); GM.burst(it.x, it.y, '#444', 18); if (lives <= 0) GM.gameOver(score); }
        else { score++; GM.sfx.good(); GM.burst(it.x, it.y, it.c); }
      } else if (it.y > H + 40) { items.splice(i, 1); }
    }
  },
  draw() {
    GM.bg('#20244d', '#6b4fa0');
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) { const x = (i * 97 + GM.t * 20 * (1 + i % 3)) % W, y = (i * 61 + GM.t * 40 * (1 + i % 2)) % H; ctx.beginPath(); ctx.arc(x, y, 1 + i % 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f4f7ff'; ctx.fillRect(0, H - 80, W, 80);
    for (const it of items) {
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.r + Math.sin(GM.t * 3 + it.x) * .1);
      if (it.coal) { ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(-7, -7, 7, 0, 7); ctx.fill(); }
      else { GM.rr(-26, -22, 52, 46, 8, it.c); ctx.fillStyle = '#fff'; ctx.fillRect(-5, -22, 10, 46); ctx.fillRect(-26, -3, 52, 8); ctx.beginPath(); ctx.ellipse(-10, -28, 11, 7, -.5, 0, 7); ctx.ellipse(10, -28, 11, 7, .5, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    GM.rr(bx - 70, H - 150, 140, 60, 18, '#d6455d'); GM.rr(bx - 76, H - 158, 152, 18, 9, '#ffd86b');
    ctx.fillStyle = '#7a3b1e'; ctx.fillRect(bx - 60, H - 92, 120, 8);
    GM.text('Score ' + score, 24, 44, 34, '#fff', 'left');
    for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff6fa5'; ctx.beginPath(); const x = 40 + i * 40, y = 96; ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x - 18, y - 6, x - 6, y - 20, x, y - 8); ctx.bezierCurveTo(x + 6, y - 20, x + 18, y - 6, x, y + 8); ctx.fill(); }
    GM.drawOverlay();
  }
});
