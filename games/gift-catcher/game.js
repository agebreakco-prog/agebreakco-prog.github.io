// Gift Catcher (deep edition): 3 night levels + endless eve, wind, combos, golden gifts, magnet and shield power-ups.
const { W, H, ctx } = K;
const COLS = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b', '#c7a3ff'];
const LV = [
  { goal: 25, coal: .12, wind: 0, gold: 0, power: 0, spawn: 1.0, speed: 3.2 }, { goal: 40, coal: .2, wind: 70, gold: 0, power: 0, spawn: .85, speed: 3.8 },
  { goal: 55, coal: .22, wind: 90, gold: .1, power: .08, spawn: .75, speed: 4.2 }, { goal: 0, coal: .22, wind: 110, gold: .1, power: .08, spawn: .7, speed: 4.4 }];
let bx, tx, items, caught, score, lives, spawn, speed, combo, bestCombo, magnet, shield, cfg, gold;
function begin(i) { cfg = LV[i]; bx = tx = W / 2; items = []; caught = 0; score = 0; lives = 3; spawn = .5; speed = cfg.speed; combo = 0; bestCombo = 0; magnet = 0; shield = 0; gold = 0; }
function spawnItem() {
  const r = Math.random(); let type = 'gift';
  if (r < cfg.coal) type = 'coal'; else if (r < cfg.coal + cfg.gold) type = 'gold'; else if (r < cfg.coal + cfg.gold + cfg.power) type = Math.random() < .5 ? 'magnet' : 'shield';
  items.push({ x: K.rand(40, W - 40), y: -40, type, c: COLS[K.ri(0, 4)], r: K.rand(-.3, .3), s: K.rand(.85, 1.25) });
}
function finish(win) {
  const st = lives >= 3 ? 3 : lives === 2 ? 2 : 1;
  if (cfg.goal) K.end(win, { score, stars: st, title: win ? 'Sleigh loaded!' : 'Out of hearts', lines: ['Gifts caught ' + caught + (cfg.goal ? ' / ' + cfg.goal : ''), 'Golden gifts ' + gold, 'Best combo x' + bestCombo, 'Hearts left ' + lives] });
  else K.end(true, { score, stars: score >= 1500 ? 3 : score >= 700 ? 2 : 1, title: 'Eve is over', lines: ['Gifts caught ' + caught, 'Golden gifts ' + gold, 'Best combo x' + bestCombo] });
}
function mult() { return Math.min(4, 1 + Math.floor(combo / 5)); }
function input(n, p) { if ((n === 'move' || n === 'down') && !p.key) tx = K.clamp(p.x, 60, W - 60); }
function drawGift(it) {
  ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.r + Math.sin(K.t * 3 + it.x) * .1);
  if (it.type === 'coal') { ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(-7, -7, 7, 0, 7); ctx.fill(); }
  else if (it.type === 'magnet' || it.type === 'shield') { const m = it.type === 'magnet'; ctx.fillStyle = m ? '#ff5d5d' : '#5db7ff'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); K.text(m ? 'M' : 'S', 0, 2, 28); }
  else { const c = it.type === 'gold' ? '#ffd23f' : it.c; K.rr(-26, -22, 52, 46, 8, c); ctx.fillStyle = it.type === 'gold' ? '#fff6c2' : '#fff'; ctx.fillRect(-5, -22, 10, 46); ctx.fillRect(-26, -3, 52, 8); ctx.beginPath(); ctx.ellipse(-10, -28, 11, 7, -.5, 0, 7); ctx.ellipse(10, -28, 11, 7, .5, 0, 7); ctx.fill(); if (it.type === 'gold') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(-26, -22, 52, 46); } }
  ctx.restore();
}
K.init({
  id: 'giftcatcher', title: BRAND.name, titleSize: Math.min(66, Math.floor(800 / BRAND.name.length)), tagline: BRAND.tagline, accent: BRAND.accent, theme: BRAND.theme,
  levels: [{ name: 'Quiet Night', desc: 'Catch 25 gifts, calm skies' }, { name: 'Snow Storm', desc: 'Catch 40 gifts, gusty wind' },
  { name: 'Golden Eve', desc: 'Catch 55, golden gifts + power-ups' }, { name: 'Christmas Eve Rush', desc: 'Endless run, score as much as you can' }],
  tutorial: [
    { title: 'Move the basket', lines: ['Drag your finger or mouse, or use', 'the arrow keys, to slide the basket.', 'Catch every falling gift.'], draw: (c, x, y, t) => { const bxx = x + Math.sin(t * 1.5) * 90; K.rr(bxx - 70, y + 40, 140, 56, 18, '#d6455d'); K.rr(bxx - 76, y + 32, 152, 18, 9, '#ffd86b'); K.rr(x - 26 + Math.sin(t * 1.5) * 90, y - 80 + (t * 50) % 80, 52, 46, 8, '#7fd6ff'); } },
    { title: 'Avoid the coal', lines: ['Coal costs a heart. You have 3.', 'Catch gifts in a row to build a', 'combo: up to x4 points.'], draw: (c, x, y, t) => { c.fillStyle = '#2b2b2b'; c.beginPath(); c.arc(x, y - 20 + Math.sin(t * 3) * 10, 30, 0, 7); c.fill(); } },
    { title: 'Golden gifts and power-ups', lines: ['Gold gifts are worth 5 points.', 'M = magnet pulls gifts to you.', 'S = shield blocks one lump of coal.'] }],
  hero: (c, x, y, t) => { for (let i = 0; i < 3; i++) drawGift({ x: x - 100 + i * 100, y: y - 40 + Math.sin(t * 2 + i) * 14, type: i === 1 ? 'gold' : 'gift', c: COLS[i * 2 % 5], r: 0 }); K.rr(x - 80, y + 60, 160, 64, 20, '#d6455d'); K.rr(x - 86, y + 52, 172, 20, 10, '#ffd86b'); },
  start: begin, input,
  update(dt) {
    if (K.keys.ArrowLeft || K.keys.a) tx -= 560 * dt; if (K.keys.ArrowRight || K.keys.d) tx += 560 * dt; tx = K.clamp(tx, 60, W - 60);
    bx += (tx - bx) * Math.min(1, dt * 16); speed += dt * .06; spawn -= dt; magnet = Math.max(0, magnet - dt);
    if (spawn <= 0) { spawn = Math.max(.32, cfg.spawn - caught * .006) ; spawnItem(); }
    const wind = cfg.wind * Math.sin(K.t * .6);
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.y += speed * it.s * 60 * dt; it.x = K.clamp(it.x + wind * dt, 30, W - 30);
      if (magnet > 0 && it.type !== 'coal') it.x += (bx - it.x) * Math.min(1, dt * 2.5);
      if (it.y > H - 160 && it.y < H - 100 && Math.abs(it.x - bx) < 72) {
        items.splice(i, 1);
        if (it.type === 'coal') {
          if (shield > 0) { shield--; K.sound('tap'); K.burst(it.x, it.y, '#5db7ff', 14); K.pop('Blocked', it.x, it.y - 30, '#9fd8ff', 26); }
          else { lives--; combo = 0; K.sound('bad'); K.shake(10); K.burst(it.x, it.y, '#555', 20); K.pop('-1 heart', it.x, it.y - 30, '#ff9fb2', 28); if (lives <= 0) { finish(false); return; } }
        } else if (it.type === 'magnet') { magnet = 8; K.sound('coin'); K.pop('Magnet!', it.x, it.y - 30, '#ff8f8f', 28); K.burst(it.x, it.y, '#ff5d5d', 14); }
        else if (it.type === 'shield') { shield = 1; K.sound('coin'); K.pop('Shield!', it.x, it.y - 30, '#9fd8ff', 28); K.burst(it.x, it.y, '#5db7ff', 14); }
        else {
          caught++; combo++; bestCombo = Math.max(bestCombo, combo); const pts = (it.type === 'gold' ? 5 : 1) * mult() * 10; score += pts;
          if (it.type === 'gold') gold++; K.sound(it.type === 'gold' ? 'coin' : 'good'); K.burst(it.x, it.y, it.type === 'gold' ? ['#ffd23f', '#fff'] : it.c); K.pop('+' + pts, it.x, it.y - 30, it.type === 'gold' ? '#ffd23f' : '#fff', 26);
          if (combo % 5 === 0) K.pop('Combo x' + mult(), W / 2, 300, '#ffd23f', 40);
          if (cfg.goal && caught >= cfg.goal) { K.shake(5); K.burst(W / 2, H / 2, ['#ffd23f', '#ff6fa5', '#fff'], 40, { speed: 9 }); finish(true); return; }
        }
      } else if (it.y > H + 40) { items.splice(i, 1); if (it.type !== 'coal' && it.type !== 'magnet' && it.type !== 'shield') combo = 0; }
    }
  },
  idle() { },
  draw() {
    K.bg(); ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) { const x = (i * 97 + K.t * 20 * (1 + i % 3)) % W, y = (i * 61 + K.t * 40 * (1 + i % 2)) % H; ctx.beginPath(); ctx.arc(x, y, 1 + i % 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f4f7ff'; ctx.fillRect(0, H - 80, W, 80);
    for (const it of items) drawGift(it);
    if (magnet > 0) { ctx.strokeStyle = 'rgba(255,93,93,' + (.3 + .3 * Math.sin(K.t * 8)) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bx, H - 120, 100, 0, 7); ctx.stroke(); }
    if (shield > 0) { ctx.strokeStyle = 'rgba(93,183,255,.8)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(bx, H - 120, 92, Math.PI, 0); ctx.stroke(); }
    K.rr(bx - 70, H - 150, 140, 60, 18, '#d6455d'); K.rr(bx - 76, H - 158, 152, 18, 9, '#ffd86b'); ctx.fillStyle = '#7a3b1e'; ctx.fillRect(bx - 60, H - 92, 120, 8);
    K.text('Score ' + score, 110, 46, 28, '#fff', 'left');
    K.text(cfg.goal ? 'Gifts ' + caught + ' / ' + cfg.goal : 'Gifts ' + caught, 110, 84, 22, '#ffd86b', 'left');
    if (mult() > 1) K.text('x' + mult(), W - 110, 96, 34, '#ffd23f', 'right');
    for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff6fa5'; ctx.beginPath(); const x = 40 + i * 40, y = 130; ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x - 18, y - 6, x - 6, y - 20, x, y - 8); ctx.bezierCurveTo(x + 6, y - 20, x + 18, y - 6, x, y + 8); ctx.fill(); }
  }
});
