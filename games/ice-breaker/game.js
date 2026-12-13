// Ice Breaker: bounce the snowball with the paddle and break all ice blocks.
const { W, H, ctx } = GM;
let px, ball, bricks, score, lives, level, stuck;
function makeBricks() {
  bricks = []; const rows = Math.min(4 + level, 9);
  for (let r = 0; r < rows; r++) for (let c = 0; c < 7; c++) if ((r + c + level) % 7 !== 0 || level < 2) bricks.push({ x: 20 + c * 72, y: 160 + r * 38, w: 66, h: 30, hp: r < level - 1 ? 2 : 1, hue: 180 + r * 18 });
}
function serve() { stuck = true; ball = { x: px, y: H - 160, vx: 0, vy: 0, r: 13 }; }
function reset() { px = W / 2; score = 0; lives = 3; level = 1; makeBricks(); serve(); }
const st = GM.flow({ id: 'ice', title: 'Ice Breaker', reset, help: ['Drag or arrows to move', 'Tap to launch the snowball'] });
reset();
GM.on('move', p => { if (st.scene === 'play') px = p.x; });
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed) return;
  if (!p.key) px = p.x;
  if (stuck) { stuck = false; const sp = 520 + level * 30; ball.vx = GM.rand(-.5, .5) * sp; ball.vy = -sp; GM.sfx.tap(); }
});
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    if (GM.keys.ArrowLeft) px -= 600 * dt; if (GM.keys.ArrowRight) px += 600 * dt;
    px = Math.max(70, Math.min(W - 70, px));
    if (stuck) { ball.x = px; return; }
    const steps = 3;
    for (let s = 0; s < steps; s++) {
      ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps;
      if (ball.x < ball.r || ball.x > W - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x)); }
      if (ball.y < ball.r + 80) { ball.vy = Math.abs(ball.vy); }
      if (ball.vy > 0 && ball.y + ball.r > H - 140 && ball.y < H - 116 && Math.abs(ball.x - px) < 75) {
        const sp = Math.hypot(ball.vx, ball.vy), a = (ball.x - px) / 75 * 1.05; ball.vx = Math.sin(a) * sp; ball.vy = -Math.cos(a) * sp; GM.beep(400, .05, 'square', .05);
      }
      for (const b of bricks) {
        if (b.hp > 0 && ball.x > b.x - ball.r && ball.x < b.x + b.w + ball.r && ball.y > b.y - ball.r && ball.y < b.y + b.h + ball.r) {
          const ox = Math.min(ball.x - (b.x - ball.r), b.x + b.w + ball.r - ball.x), oy = Math.min(ball.y - (b.y - ball.r), b.y + b.h + ball.r - ball.y);
          if (ox < oy) ball.vx *= -1; else ball.vy *= -1;
          b.hp--; score += 10; GM.sfx.good(); if (!b.hp) GM.burst(b.x + 33, b.y + 15, `hsl(${b.hue},80%,80%)`, 10); break;
        }
      }
    }
    bricks = bricks.filter(b => b.hp > 0);
    if (!bricks.length) { level++; GM.sfx.win(); GM.ad(); makeBricks(); serve(); }
    if (ball.y > H + 20) { lives--; GM.sfx.bad(); if (lives <= 0) GM.gameOver(score); else serve(); }
  },
  draw() {
    GM.bg('#12355b', '#3d7bb8');
    for (const b of bricks) { GM.rr(b.x, b.y, b.w, b.h, 8, `hsla(${b.hue},80%,${b.hp > 1 ? 60 : 78}%,.95)`); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(b.x + 6, b.y + 4, b.w - 12, 5); }
    GM.rr(px - 75, H - 140, 150, 22, 11, '#ff6fa5');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
    GM.text('Score ' + score, 24, 44, 30, '#fff', 'left'); GM.text('Lv ' + level + '  ♥' + lives, W / 2, 44, 30, '#ffd86b');
    if (st.scene === 'play' && stuck) GM.text('Tap to launch', W / 2, H - 220, 30, '#fff');
    GM.drawOverlay();
  }
});
