// Reindeer Glide (deep edition): flap through icicle gates, collect stars, ring bells for a shield. 3 gate runs + endless night.
const { W, H, ctx } = K;
const LV = [
  { goal: 15, gap: 270, spd: 190, gate: 1.7, moving: 0, bells: 0.0 }, { goal: 25, gap: 240, spd: 215, gate: 1.5, moving: 0, bells: .3 },
  { goal: 35, gap: 235, spd: 235, gate: 1.4, moving: 55, bells: .4 }, { goal: 0, gap: 230, spd: 230, gate: 1.4, moving: 45, bells: .4 }];
const X = 150;
let cfg, y, vy, gates, items, score, passed, lives, timer, inv, shield, starsGot, spd, bestRun, flash;
function begin(i) { cfg = LV[i]; y = H / 2; vy = 0; gates = []; items = []; score = 0; passed = 0; lives = 3; timer = 1; inv = 0; shield = 0; starsGot = 0; spd = cfg.spd; flash = 0; }
function flap() { vy = -500; K.sound('tap'); K.burst(X - 20, y + 10, ['#fff', '#bfe6ff'], 5, { speed: 3, g: .1 }); }
function input(nm, p) { if (nm === 'down') flap(); }
function hit() {
  if (inv > 0) return;
  if (shield > 0) { shield = 0; inv = 1; K.sound('tap'); K.pop('Shield broke', X, y - 50, '#9fd8ff', 26); K.burst(X, y, '#5db7ff', 18); return; }
  lives--; inv = 1.6; vy = -380; K.sound('bad'); K.shake(10); K.burst(X, y, ['#9b6a43', '#fff'], 18); K.pop('-1 heart', X + 40, y - 50, '#ff9fb2', 28);
  if (lives <= 0) finish(false);
}
function finish(win) {
  const st = lives >= 3 ? 3 : lives === 2 ? 2 : 1;
  if (cfg.goal) K.end(win, { score, stars: st, title: win ? 'Delivery on time!' : 'Out of hearts', lines: ['Gates passed ' + passed + ' / ' + cfg.goal, 'Stars collected ' + starsGot, 'Hearts left ' + Math.max(0, lives)] });
  else K.end(true, { score, stars: score >= 400 ? 3 : score >= 180 ? 2 : 1, title: 'Night is over', lines: ['Gates passed ' + passed, 'Stars collected ' + starsGot] });
}
function spawn() {
  const gy = K.rand(250, H - 330), g = { x: W + 70, gy, base: gy, ph: K.rand(0, 6), done: false };
  gates.push(g);
  const r = Math.random();
  items.push({ x: g.x, y: gy, g, type: r < cfg.bells * .35 ? 'bell' : 'star', t: 0 });
  if (cfg.moving === 0 && r > .6) items.push({ x: g.x + 150, y: gy + K.rand(-60, 60), type: 'star', t: 0 });
}
function drawDeer() {
  ctx.save(); ctx.translate(X, y); ctx.rotate(K.clamp(vy / 900, -.5, .7)); if (inv > 0 && Math.floor(K.t * 14) % 2) ctx.globalAlpha = .45;
  if (shield > 0) { ctx.strokeStyle = 'rgba(120,200,255,.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(6, -4, 50, 0, 7); ctx.stroke(); }
  const fl = Math.sin(K.t * 20) * (vy < 0 ? 14 : 5);
  ctx.fillStyle = '#7a4d2c'; ctx.beginPath(); ctx.ellipse(-4, -8 + fl * .5, 22, 10, -.6 - fl * .03, 0, 7); ctx.fill();
  ctx.fillStyle = '#9b6a43'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e9d6b8'; ctx.beginPath(); ctx.ellipse(-4, 8, 22, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#9b6a43'; ctx.beginPath(); ctx.arc(28, -16, 16, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(20, -48); ctx.moveTo(22, -40); ctx.lineTo(12, -46); ctx.moveTo(34, -30); ctx.lineTo(40, -48); ctx.moveTo(37, -39); ctx.lineTo(47, -43); ctx.stroke();
  ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(43, -14, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(32, -20, 3, 0, 7); ctx.fill();
  ctx.restore();
}
function drawGate(g, gap) {
  const top = g.gy - gap / 2, bot = g.gy + gap / 2;
  K.rr(g.x - 40, -30, 80, top + 30, 14, '#bfe6ff', '#fff', 2); K.rr(g.x - 40, bot, 80, H, 14, '#bfe6ff', '#fff', 2);
  ctx.fillStyle = '#e8f6ff'; ctx.fillRect(g.x - 46, top - 16, 92, 16); ctx.fillRect(g.x - 46, bot, 92, 16);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(g.x - 28, 0, 8, Math.max(0, top - 18)); ctx.fillRect(g.x - 28, bot + 18, 8, H);
}
K.init({
  id: 'reindeerglide', title: 'Reindeer Glide', titleSize: 54, tagline: 'Tap to fly through the icicle gates', accent: '#2f9fd8', theme: ['#0f1a3d', '#4b6cb7'],
  levels: [{ name: 'Moonlit Meadow', desc: 'Fly through 15 wide gates' }, { name: 'Icicle Pass', desc: '25 gates, tighter gaps, bells' }, { name: 'Aurora Run', desc: '35 gates that sway up and down' }, { name: 'Midnight Sprint', desc: 'Endless flight, collect every star' }],
  tutorial: [
    { title: 'Tap to flap', lines: ['Tap, click or press Space to fly up.', 'Gravity pulls you down between taps.', 'Keep the reindeer in the gap.'], draw: (c, x, y, t) => { K.rr(x + 40, y - 150, 70, 90, 12, '#bfe6ff'); K.rr(x + 40, y + 60, 70, 150, 12, '#bfe6ff'); ctx.save(); ctx.translate(x - 90, y + Math.sin(t * 3) * 22); ctx.fillStyle = '#9b6a43'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 24, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(28, -16, 16, 0, 7); ctx.fill(); ctx.restore(); } },
    { title: 'Hearts and stars', lines: ['Touching an icicle or the ground', 'costs a heart. You have 3.', 'Stars add points.'], draw: (c, x, y, t) => { K.starPath(c, x, y + Math.sin(t * 3) * 10, 40, t); c.fillStyle = '#ffd23f'; c.fill(); } },
    { title: 'Bells and moving gates', lines: ['A bell gives a shield that blocks', 'one hit. Later gates sway up and down,', 'so keep watching the gap.'], draw: (c, x, y, t) => { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y - 10, 32, Math.PI, 0); c.lineTo(x + 38, y + 24); c.lineTo(x - 38, y + 24); c.fill(); c.beginPath(); c.arc(x, y + 32, 9, 0, 7); c.fill(); } }],
  hero: (c, x, y, t) => { K.rr(x + 80, y - 220, 70, 190, 12, '#bfe6ff'); K.rr(x + 80, y + 90, 70, 200, 12, '#bfe6ff'); const sy = y, sx = x - 40; ctx.save(); ctx.translate(sx, sy); ctx.scale(1.5, 1.5); ctx.fillStyle = '#9b6a43'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 24, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(28, -16, 16, 0, 7); ctx.fill(); ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(20, -48); ctx.moveTo(34, -30); ctx.lineTo(40, -48); ctx.stroke(); ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(43, -14, 6, 0, 7); ctx.fill(); ctx.restore(); },
  start: begin, input,
  update(dt) {
    vy += 1450 * dt; y += vy * dt; timer -= dt; inv = Math.max(0, inv - dt); spd += dt * 1.2;
    if (timer <= 0) { timer = cfg.gate * 210 / spd; spawn(); }
    for (let i = gates.length - 1; i >= 0; i--) {
      const g = gates[i]; g.x -= spd * dt; if (cfg.moving) g.gy = g.base + Math.sin(K.t * 1.6 + g.ph) * cfg.moving;
      const gap = cfg.gap - (cfg.goal ? 0 : Math.min(60, passed * 2));
      if (!g.done && g.x + 40 < X - 28) { g.done = true; passed++; score += 10; K.sound('good'); K.pop('+10', X + 60, y - 40, '#fff', 24); if (cfg.goal && passed >= cfg.goal) { K.burst(W / 2, H / 2, ['#ffd23f', '#ff6fa5', '#fff'], 40, { speed: 9 }); finish(true); return; } }
      if (Math.abs(g.x - X) < 40 + 26 && (y - 22 < g.gy - gap / 2 || y + 22 > g.gy + gap / 2)) hit();
      if (g.x < -100) gates.splice(i, 1);
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.x -= spd * dt; it.t += dt;
      if (cfg.moving && it.g) it.y = it.g.gy;
      if (Math.hypot(it.x - X, it.y - y) < 44) { items.splice(i, 1); if (it.type === 'bell') { shield = 1; K.sound('coin'); K.pop('Shield!', X, y - 50, '#9fd8ff', 28); K.burst(it.x, it.y, '#ffd23f', 16); } else { starsGot++; score += 5; K.sound('coin'); K.pop('+5', it.x, it.y - 30, '#ffd23f', 24); K.burst(it.x, it.y, ['#ffd23f', '#fff'], 10); } }
      else if (it.x < -60) items.splice(i, 1);
    }
    if (y > H - 100) { y = H - 100; hit(); vy = -420; if (K.over) return; } if (y < 20) { y = 20; vy = 50; }
  },
  idle(dt) { vy += 1450 * dt; y = Math.min(H - 100, y + vy * dt); },
  draw() {
    K.bg(); ctx.fillStyle = '#ffffe0'; ctx.beginPath(); ctx.arc(420, 190, 46, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(((i * 137 - K.t * 15) % W + W) % W, (i * 53) % 640, 1.5, 0, 7); ctx.fill(); }
    if (cfg.moving) { ctx.fillStyle = 'rgba(80,255,180,.08)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin(K.t * .4 + i) * 40, 260 + i * 40, 230, 40, 0, 0, 7); ctx.fill(); } }
    const gap = cfg.gap - (cfg.goal ? 0 : Math.min(60, passed * 2));
    for (const g of gates) drawGate(g, gap);
    for (const it of items) {
      if (it.type === 'bell') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(it.x, it.y, 22, Math.PI, 0); ctx.lineTo(it.x + 26, it.y + 18); ctx.lineTo(it.x - 26, it.y + 18); ctx.fill(); ctx.beginPath(); ctx.arc(it.x, it.y + 24, 6, 0, 7); ctx.fill(); }
      else { K.starPath(ctx, it.x, it.y, 24 + Math.sin(it.t * 6) * 3, it.t * 2); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#b7791f'; ctx.stroke(); }
    }
    ctx.fillStyle = '#f4f7ff'; ctx.fillRect(0, H - 90, W, 90); ctx.fillStyle = '#dbe6f7'; ctx.fillRect(0, H - 90, W, 8);
    drawDeer();
    K.text(String(cfg.goal ? passed : score), W / 2, 110, 76); K.text(cfg.goal ? 'of ' + cfg.goal + ' gates' : 'Score ' + score, W / 2, 160, 22, '#ffe9f3');
    for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff6fa5'; ctx.beginPath(); const x = 60 + i * 40, yy = 120; ctx.moveTo(x, yy + 8); ctx.bezierCurveTo(x - 18, yy - 6, x - 6, yy - 20, x, yy - 8); ctx.bezierCurveTo(x + 6, yy - 20, x + 18, yy - 6, x, yy + 8); ctx.fill(); }
    if (cfg.goal) K.text('Score ' + score, W - 30, 120, 24, '#ffd86b', 'right');
  }
});
