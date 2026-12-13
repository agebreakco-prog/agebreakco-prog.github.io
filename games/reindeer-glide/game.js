// Reindeer Glide: tap to flap through the gaps between icicle pillars.
const { W, H, ctx } = GM;
let y, vy, pipes, score, timer, dead;
function reset() { y = H / 2; vy = 0; pipes = []; score = 0; timer = 0; dead = false; }
const st = GM.flow({ id: 'glide', title: 'Reindeer Glide', titleSize: 52, reset, help: ['Tap or Space to fly up', 'Glide through the gaps'] });
reset();
GM.on('down', p => { if (st.scene === 'play' && !p.consumed) { vy = -520; GM.beep(700, .06, 'triangle', .08); } });
const X = 150, GAP = 250;
GM.start({
  update(dt) {
    if (st.scene !== 'play') { y = H / 2 + Math.sin(GM.t * 3) * 20; return; }
    vy += 1500 * dt; y += vy * dt; timer -= dt;
    if (timer <= 0) { timer = 1.45; pipes.push({ x: W + 60, gy: GM.rand(230, H - 320), passed: false }); }
    const spd = 210 + score * 4;
    for (const p of pipes) {
      p.x -= spd * dt;
      if (!p.passed && p.x + 40 < X) { p.passed = true; score++; GM.sfx.good(); }
      if (Math.abs(p.x - X) < 40 + 28 && (y - 26 < p.gy - GAP / 2 || y + 26 > p.gy + GAP / 2)) die();
    }
    pipes = pipes.filter(p => p.x > -100);
    if (y > H - 90 || y < 0) die();
  },
  draw() {
    GM.bg('#0f1a3d', '#4b6cb7');
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc((i * 137 - GM.t * 15) % W + (i * 137 - GM.t * 15 < 0 ? W : 0), (i * 53) % 600, 1.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffffe0'; ctx.beginPath(); ctx.arc(420, 140, 46, 0, 7); ctx.fill();
    for (const p of pipes) {
      GM.rr(p.x - 40, -20, 80, p.gy - GAP / 2 + 20, 14, '#bfe6ff'); GM.rr(p.x - 40, p.gy + GAP / 2, 80, H, 14, '#bfe6ff');
      ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 40, p.gy + GAP / 2, 80, 14); ctx.fillRect(p.x - 40, p.gy - GAP / 2 - 14, 80, 14);
    }
    ctx.fillStyle = '#f4f7ff'; ctx.fillRect(0, H - 90, W, 90);
    ctx.save(); ctx.translate(X, y); ctx.rotate(Math.max(-.5, Math.min(.7, vy / 900)));
    ctx.fillStyle = '#9b6a43'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 24, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(28, -16, 16, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(20, -48); ctx.moveTo(22, -40); ctx.lineTo(12, -46); ctx.moveTo(34, -30); ctx.lineTo(40, -48); ctx.stroke();
    ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(43, -14, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(32, -20, 3, 0, 7); ctx.fill();
    ctx.restore();
    GM.text(String(score), W / 2, 110, 72);
    GM.drawOverlay();
  }
});
function die() { if (dead) return; dead = true; GM.sfx.bad(); GM.burst(X, y, '#9b6a43', 20); GM.gameOver(score); }
