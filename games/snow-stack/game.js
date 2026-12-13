// Snow Stack: tap to drop the sliding block; overhang is cut off.
const { W, H, ctx } = GM;
let stack, cur, dir, score, cam, falling, spd;
const hue = i => `hsl(${(200 + i * 9) % 360},70%,${70 - (i % 5) * 3}%)`;
function reset() { stack = [{ x: 120, w: 300 }]; score = 0; cam = 0; falling = []; spd = 220; dir = 1; next(); }
function next() { const top = stack[stack.length - 1]; cur = { x: dir > 0 ? -top.w : W, w: top.w }; }
const st = GM.flow({ id: 'stack', title: 'Snow Stack', reset, help: ['Tap to drop the block', 'Stack as high as you can'] });
reset();
const BH = 44, BASE = H - 160;
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed) return;
  const top = stack[stack.length - 1];
  const l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w);
  if (r - l <= 0) { falling.push({ ...cur, y: yOf(stack.length), vy: 0 }); GM.sfx.bad(); GM.gameOver(score); return; }
  if (Math.abs(cur.x - top.x) < 6) { cur.x = top.x; GM.sfx.win(); GM.burst(cur.x + cur.w / 2, yOf(stack.length) , '#fff', 20); }
  else {
    const cutX = cur.x < top.x ? cur.x : r, cutW = cur.w - (r - l);
    falling.push({ x: cutX, w: cutW, y: yOf(stack.length), vy: 0, i: stack.length }); GM.sfx.tap();
  }
  const nx = Math.max(cur.x, top.x); stack.push({ x: nx, w: Math.min(cur.x + cur.w, top.x + top.w) - nx });
  score++; spd = Math.min(520, 220 + score * 9); dir = -dir; next();
});
const yOf = i => BASE - i * BH;
GM.start({
  update(dt) {
    const target = Math.max(0, (stack.length - 8) * BH); cam += (target - cam) * Math.min(1, dt * 5);
    for (const f of falling) { f.vy += 1200 * dt; f.y += f.vy * dt; }
    falling = falling.filter(f => f.y + cam < H + 200);
    if (st.scene !== 'play') return;
    cur.x += dir * spd * dt;
    if (cur.x > W) dir = -1; if (cur.x + cur.w < 0) dir = 1;
  },
  draw() {
    GM.bg('#1d2b53', '#7aa7d9');
    ctx.save(); ctx.translate(0, cam);
    ctx.fillStyle = '#eef6ff'; ctx.fillRect(0, BASE + BH, W, 400);
    stack.forEach((b, i) => { GM.rr(b.x, yOf(i), b.w, BH - 2, 8, hue(i)); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(b.x + 4, yOf(i) + 2, b.w - 8, 8); });
    if (st.scene === 'play') { GM.rr(cur.x, yOf(stack.length), cur.w, BH - 2, 8, hue(stack.length)); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(cur.x + 4, yOf(stack.length) + 2, cur.w - 8, 8); }
    for (const f of falling) GM.rr(f.x, f.y, f.w, BH - 2, 8, hue(f.i || 0));
    ctx.restore();
    GM.text(String(score), W / 2, 110, 72);
    GM.drawOverlay();
  }
});
