// Sled Dash: tap to jump over rocks and stumps while the snowy hills roll by.
const { W, H, ctx } = GM;
const GY = H - 280, PX = 120;
let y, vy, obs, nextX, dist, speed, air;
function reset() { y = GY; vy = 0; obs = []; nextX = 700; dist = 0; speed = 320; air = 0; }
const st = GM.flow({ id: 'sled', title: 'Sled Dash', reset, help: ['Tap or press Space to jump', 'Avoid rocks and stumps'] });
reset();
function jump() { if (y >= GY - 1) { vy = -820; GM.beep(500, .12, 'triangle', .1, 300); } }
GM.on('down', p => { if (st.scene === 'play' && !p.consumed) jump(); });
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    speed = Math.min(620, 320 + dist / 30); dist += speed * dt; vy += 2300 * dt; y += vy * dt; if (y > GY) { y = GY; vy = 0; }
    nextX -= speed * dt;
    if (nextX <= 0) { const t = GM.ri(0, 1); obs.push({ x: W + 40, w: t ? 56 : 44, h: t ? 70 : 52, t }); nextX = GM.rand(380, 640) + speed * 0.35; }
    for (const o of obs) o.x -= speed * dt;
    obs = obs.filter(o => o.x > -100);
    for (const o of obs) if (PX + 34 > o.x + 6 && PX - 34 < o.x + o.w - 6 && y + 20 > GY + 60 - o.h) { GM.sfx.bad(); GM.burst(PX, y, '#fff', 20); GM.gameOver(Math.floor(dist / 10)); }
  },
  draw() {
    GM.bg('#ffd9e6', '#bfe3ff');
    const o = -(dist * 0.2 % 400);
    ctx.fillStyle = '#e8f1ff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(o + i * 400 + 150, GY - 20, 260, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, GY + 60, W, H - GY);
    ctx.fillStyle = '#d3e6fa'; for (let i = 0; i < 12; i++) ctx.fillRect(((i * 97 - dist * 0.9) % 700 + 700) % 700 - 100, GY + 90 + (i % 3) * 36, 50, 6);
    for (const ob of obs) {
      if (ob.t) { GM.rr(ob.x, GY + 60 - ob.h, ob.w, ob.h, 10, '#9a7b6a'); GM.rr(ob.x, GY + 60 - ob.h, ob.w, 14, 7, '#fff'); }
      else { ctx.fillStyle = '#9aa7c2'; ctx.beginPath(); ctx.ellipse(ob.x + 22, GY + 60, 28, ob.h, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ob.x + 22, GY + 60 - ob.h + 8, 20, 8, 0, 0, 7); ctx.fill(); }
    }
    GM.rr(PX - 50, y + 38, 100, 14, 7, '#c25d7b'); GM.rr(PX - 40, y + 4, 80, 38, 14, '#ff7fa8');
    ctx.fillStyle = '#ffe2c8'; ctx.beginPath(); ctx.arc(PX, y - 14, 24, 0, 7); ctx.fill();
    ctx.fillStyle = '#7fc8ff'; ctx.beginPath(); ctx.arc(PX, y - 22, 26, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(PX, y - 50, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a3a5a'; ctx.beginPath(); ctx.arc(PX + 8, y - 14, 3, 0, 7); ctx.fill();
    GM.text(Math.floor(dist / 10) + ' m', W / 2, 110, 60, '#fff');
    GM.drawOverlay();
  }
});
