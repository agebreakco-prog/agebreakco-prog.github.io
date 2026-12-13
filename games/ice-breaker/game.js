// Ice Breaker (deep edition): 5 hand-built ice walls, multi-hit ice, falling power-ups, multi-ball, saved stars.
const { W, H, ctx } = K;
const PAT = [
  ['1111111', '1111111', '1111111', '1111111'],
  ['1212121', '2121212', '1212121', '2121212', '1212121'],
  ['...1...', '..121..', '.12321.', '1232321', '.12321.', '..121..'],
  ['2222222', '2.....2', '2.333.2', '2.333.2', '2.....2', '2222222'],
  ['3232323', '2323232', '3.....3', '2323232', '3232323', '1111111', '2.2.2.2']];
const PU = { W: ['#ffd23f', 'WIDE'], S: ['#7fd6ff', 'SLOW'], '+': ['#ff6fa5', '+HEART'], M: ['#c7a3ff', 'MULTI'] };
let px, pw, wide, slow, balls, bricks, pups, score, lives, stuck, hits, best, total, cfgSpeed, broke;
function make(i) {
  bricks = []; PAT[i].forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') bricks.push({ x: 20 + c * 72, y: 150 + r * 38, w: 66, h: 30, hp: +ch, hp0: +ch, hue: 175 + r * 16 + (+ch) * 6, shake: 0 }); }));
  total = bricks.length;
}
function serve() { stuck = true; balls = [{ x: px, y: H - 160, vx: 0, vy: 0, r: 13, trail: [] }]; }
function begin(i) { px = W / 2; pw = 150; wide = 0; slow = 0; pups = []; score = 0; lives = 3; hits = 0; best = 0; broke = 0; cfgSpeed = 500 + i * 35; make(i); serve(); }
function input(n, p) {
  if (n === 'move' || n === 'down') { if (!p.key) px = p.x; }
  if (n === 'down' && stuck) { stuck = false; const b = balls[0], sp = cfgSpeed; b.vx = K.rand(-.4, .4) * sp; b.vy = -Math.sqrt(sp * sp - b.vx * b.vx); K.sound('tap'); }
}
function finish(win) {
  const st = lives >= 3 ? 3 : lives === 2 ? 2 : 1;
  K.end(win, { score, stars: st, title: win ? 'Ice shattered!' : 'The ice held', lines: ['Blocks broken ' + broke + ' / ' + total, 'Best rally ' + best, 'Hearts left ' + lives] });
}
function breakBrick(b) {
  b.hp--; hits++; best = Math.max(best, hits); score += 10; b.shake = 1;
  if (b.hp <= 0) {
    broke++; score += 20; K.burst(b.x + 33, b.y + 15, [`hsl(${b.hue},80%,80%)`, '#fff'], 14); K.sound('good');
    if (Math.random() < .17) { const k = Object.keys(PU)[K.ri(0, 3)]; pups.push({ x: b.x + 33, y: b.y + 15, k }); }
  } else K.sound('pop');
}
K.init({
  id: 'icebreaker', title: 'Ice Breaker', tagline: 'Smash the frozen wall with your snowball', accent: '#3d9bff', theme: ['#12355b', '#3d7bb8'],
  levels: [{ name: 'Thin Ice', desc: 'A simple wall to warm up' }, { name: 'Checkerboard', desc: 'Mixed thin and thick ice' }, { name: 'Pyramid', desc: 'Tough core, three layers deep' },
  { name: 'Fortress', desc: 'A thick shell around a hard centre' }, { name: 'Deep Freeze', desc: 'Dense, multi-hit ice everywhere' }],
  tutorial: [
    { title: 'Launch and bounce', lines: ['Tap to launch the snowball.', 'Drag (or use arrow keys) to move the paddle', 'and keep the ball in play.'], draw: (c, x, y, t) => { K.rr(x - 75 + Math.sin(t * 2) * 60, y + 70, 150, 22, 11, '#ff6fa5'); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + Math.sin(t * 2) * 60, y + 30 - Math.abs(Math.sin(t * 3)) * 100, 13, 0, 7); c.fill(); } },
    { title: 'Break the ice', lines: ['Pale blocks break in one hit.', 'Darker blocks need two or three hits', 'and show cracks. Clear all to win.'], draw: (c, x, y) => { [1, 2, 3].forEach((h, i) => K.rr(x - 150 + i * 100, y - 20, 66, 30, 8, `hsl(${180 + h * 8},80%,${90 - h * 14}%)`)); } },
    { title: 'Power-ups', lines: ['WIDE paddle, SLOW ball, +HEART, MULTI ball.', 'Catch the falling capsules with the paddle.', 'Lose all hearts and the run ends.'] }],
  hero: (c, x, y, t) => { for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) K.rr(x - 150 + q * 78, y - 90 + r * 38, 70, 30, 8, `hsl(${180 + r * 18},80%,${78 - r * 6}%)`); K.rr(x - 75, y + 90, 150, 22, 11, '#ff6fa5'); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + Math.sin(t * 2) * 80, y + 60 - Math.abs(Math.sin(t * 3)) * 60, 13, 0, 7); c.fill(); },
  start: begin, input,
  update(dt) {
    if (K.keys.ArrowLeft || K.keys.a) px -= 620 * dt; if (K.keys.ArrowRight || K.keys.d) px += 620 * dt;
    pw += ((wide > 0 ? 230 : 150) - pw) * Math.min(1, dt * 8); wide = Math.max(0, wide - dt); slow = Math.max(0, slow - dt); const hw = pw / 2;
    px = K.clamp(px, hw, W - hw);
    for (const b of bricks) b.shake = Math.max(0, b.shake - dt * 5);
    for (let i = pups.length - 1; i >= 0; i--) {
      const p = pups[i]; p.y += 190 * dt;
      if (p.y > H - 150 && p.y < H - 110 && Math.abs(p.x - px) < hw + 14) {
        pups.splice(i, 1); K.sound('coin'); K.burst(p.x, p.y, PU[p.k][0], 14); K.pop(PU[p.k][1], p.x, p.y - 30, '#fff', 26);
        if (p.k === 'W') wide = 12; else if (p.k === 'S') slow = 9; else if (p.k === '+') lives = Math.min(5, lives + 1);
        else { const src = balls[0]; for (let n = 0; n < 2; n++) { const a = n ? .5 : -.5, sp = Math.hypot(src.vx, src.vy) || cfgSpeed; if (!stuck) balls.push({ x: src.x, y: src.y, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, r: 13, trail: [] }); } }
      } else if (p.y > H + 30) pups.splice(i, 1);
    }
    if (stuck) { balls[0].x = px; return; }
    const factor = slow > 0 ? .65 : 1, steps = 4;
    for (let n = balls.length - 1; n >= 0; n--) {
      const ball = balls[n]; ball.trail.push([ball.x, ball.y]); if (ball.trail.length > 9) ball.trail.shift();
      for (let s = 0; s < steps; s++) {
        ball.x += ball.vx * factor * dt / steps; ball.y += ball.vy * factor * dt / steps;
        if (ball.x < ball.r) { ball.vx = Math.abs(ball.vx); ball.x = ball.r; } if (ball.x > W - ball.r) { ball.vx = -Math.abs(ball.vx); ball.x = W - ball.r; }
        if (ball.y < ball.r + 95) { ball.vy = Math.abs(ball.vy); ball.y = ball.r + 95; }
        if (ball.vy > 0 && ball.y + ball.r > H - 140 && ball.y < H - 112 && Math.abs(ball.x - px) < hw + 8) {
          const sp = Math.hypot(ball.vx, ball.vy), a = K.clamp((ball.x - px) / hw, -1, 1) * 1.05; ball.vx = Math.sin(a) * sp; ball.vy = -Math.cos(a) * sp; hits = 0; K.beep(400, .05, 'square', .05);
          K.burst(ball.x, H - 140, '#fff', 4, { speed: 3 });
        }
        for (const b of bricks) {
          if (b.hp > 0 && ball.x > b.x - ball.r && ball.x < b.x + b.w + ball.r && ball.y > b.y - ball.r && ball.y < b.y + b.h + ball.r) {
            const ex = Math.min(ball.x - (b.x - ball.r), b.x + b.w + ball.r - ball.x), ey = Math.min(ball.y - (b.y - ball.r), b.y + b.h + ball.r - ball.y);
            if (ex < ey) ball.vx *= -1; else ball.vy *= -1; breakBrick(b); break;
          }
        }
      }
      if (ball.y > H + 20) balls.splice(n, 1);
    }
    bricks = bricks.filter(b => b.hp > 0);
    if (!bricks.length) { K.shake(6); finish(true); return; }
    if (!balls.length) { lives--; K.sound('bad'); K.shake(8); if (lives <= 0) finish(false); else { pups = []; serve(); } }
  },
  idle() { },
  draw() {
    K.bg();
    for (const b of bricks) {
      const sh = b.shake * 3 * Math.sin(K.t * 60), lite = 82 - b.hp * 9; K.rr(b.x + sh, b.y, b.w, b.h, 8, `hsla(${b.hue},80%,${lite}%,.97)`); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(b.x + 6 + sh, b.y + 4, b.w - 12, 5);
      if (b.hp < b.hp0) { ctx.strokeStyle = 'rgba(20,50,90,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x + 20, b.y); ctx.lineTo(b.x + 30, b.y + 14); ctx.lineTo(b.x + 22, b.y + 30); ctx.moveTo(b.x + 30, b.y + 14); ctx.lineTo(b.x + 48, b.y + 22); ctx.stroke(); }
    }
    for (const p of pups) { ctx.fillStyle = PU[p.k][0]; K.rr(p.x - 26, p.y - 14, 52, 28, 14, PU[p.k][0], '#fff', 2); K.text(p.k, p.x, p.y + 1, 22); }
    K.rr(px - pw / 2, H - 140, pw, 22, 11, wide > 0 ? '#ffd23f' : '#ff6fa5');
    for (const b of balls) { b.trail.forEach((t, i) => { ctx.globalAlpha = i / 12; ctx.fillStyle = '#cfeaff'; ctx.beginPath(); ctx.arc(t[0], t[1], b.r * (i / 9), 0, 7); ctx.fill(); }); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
    K.text('Score ' + score, W / 2, 112, 28, '#fff'); K.text('Hearts ' + lives, 30, H - 40, 24, '#ffd86b', 'left'); K.text('Left ' + bricks.length, W - 30, H - 40, 24, '#fff', 'right');
    if (slow > 0) K.text('SLOW', W / 2, H - 40, 24, '#7fd6ff'); if (wide > 0) K.text('WIDE', W / 2 + 90, H - 40, 24, '#ffd23f');
    if (K.scene === 'play' && stuck && !K.over) K.text('Tap to launch', W / 2, H - 230, 30, '#fff');
  }
});
