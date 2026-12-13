// Snow Stack (deep edition): 3 summit levels + endless climb, perfect-drop combos, block regrowth, saved stars.
const { W, H, ctx } = K;
const LV = [
  { target: 15, w: 300, spd: 200, grow: 1 }, { target: 25, w: 240, spd: 260, grow: 1 },
  { target: 35, w: 200, spd: 320, grow: 1 }, { target: 0, w: 280, spd: 230, grow: 1 }];
const BH = 44, BASE = H - 170, TOL = 8;
let stack, cur, dir, blocks, perfects, combo, maxCombo, cam, falling, spd, cfg, bestRow, flash;
const hue = i => `hsl(${(200 + i * 9) % 360},70%,${70 - (i % 5) * 3}%)`;
const yOf = i => BASE - i * BH;
function nextBlock() { const top = stack[stack.length - 1]; cur = { x: dir > 0 ? -top.w : W, w: top.w }; }
function begin(i) {
  cfg = LV[i]; stack = [{ x: (W - cfg.w) / 2, w: cfg.w }]; blocks = 0; perfects = 0; combo = 0; maxCombo = 0; cam = 0; falling = []; flash = 0;
  dir = 1; spd = cfg.spd; nextBlock();
}
function drop() {
  const top = stack[stack.length - 1], l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w), y = yOf(stack.length);
  if (r - l <= 0) { falling.push({ x: cur.x, w: cur.w, y, vy: 0, i: stack.length, rot: 0, vr: dir * 2 }); K.sound('bad'); K.shake(8); finish(false); return; }
  let nx = l, nw = r - l;
  if (Math.abs(cur.x - top.x) <= TOL) {
    nx = top.x; nw = top.w; combo++; perfects++; maxCombo = Math.max(maxCombo, combo); K.sound('good');
    K.burst(nx + nw / 2, y + 20, ['#fff', '#ffd23f', '#bff'], 20, { speed: 7 }); K.pop(combo > 1 ? 'PERFECT x' + combo : 'PERFECT', W / 2, y + cam - 30, '#ffd23f', 30); flash = 1;
    if (combo % 3 === 0 && nw < cfg.w) { const g = Math.min(24, cfg.w - nw); nx -= g / 2; nw += g; K.pop('Block grows!', W / 2, y + cam - 70, '#9be59b', 24); }
  } else {
    combo = 0; K.sound('pop'); const cutW = cur.w - nw, cutX = cur.x < top.x ? cur.x : r;
    falling.push({ x: cutX, w: cutW, y, vy: 0, i: stack.length, rot: 0, vr: cur.x < top.x ? -2 : 2 });
    K.burst(cutX + cutW / 2, y + 20, '#eaf6ff', 8, { speed: 4 });
  }
  stack.push({ x: nx, w: nw }); blocks++; spd = Math.min(cfg.spd + 260, cfg.spd + blocks * 8); dir = -dir; nextBlock();
  if (cfg.target && blocks >= cfg.target) finish(true);
}
function finish(lost) {
  const win = lost === true, sc = blocks * 100 + perfects * 60 + maxCombo * 40;
  if (cfg.target) {
    const ratio = perfects / Math.max(1, blocks), st = ratio >= .4 ? 3 : ratio >= .2 ? 2 : 1;
    if (win) { K.shake(5); K.burst(W / 2, yOf(stack.length) + cam, ['#fff', '#ffd23f', '#ff6fa5'], 40, { speed: 9 }); }
    K.end(win, { score: sc, stars: st, lines: ['Blocks ' + blocks + ' / ' + cfg.target, 'Perfect drops ' + perfects, 'Best combo ' + maxCombo], title: win ? 'Summit reached!' : 'The tower fell' });
  } else {
    K.end(true, { score: sc, stars: blocks >= 45 ? 3 : blocks >= 25 ? 2 : 1, lines: ['Height ' + blocks + ' blocks', 'Perfect drops ' + perfects, 'Best combo ' + maxCombo], title: 'Climb over' });
  }
}
function input(n, p) { if (n === 'down') drop(); }
K.init({
  id: 'snowstack', title: 'Snow Stack', tagline: 'Stack the sliding blocks into the clouds', accent: '#4aa3ff', theme: ['#1d2b53', '#7aa7d9'],
  levels: [{ name: 'Foothills', desc: 'Stack 15 blocks, wide and slow' }, { name: 'Frosty Peak', desc: 'Stack 25 blocks, narrower and faster' },
  { name: 'Blizzard Summit', desc: 'Stack 35 blocks at top speed' }, { name: 'Endless Climb', desc: 'No limit: how high can you go?' }],
  tutorial: [
    { title: 'Drop the block', lines: ['A block slides side to side.', 'Tap (or press Space) to drop it', 'onto the tower.'], draw: (c, x, y, t) => { K.rr(x - 100, y + 20, 200, 40, 8, '#6fa8ff'); K.rr(x - 100 + Math.sin(t * 2.5) * 90, y - 40, 200, 40, 8, '#9be59b'); } },
    { title: 'Overhang gets cut', lines: ['Any part that hangs over falls off,', 'so the tower gets thinner.', 'Miss completely and it is over.'], draw: (c, x, y, t) => { K.rr(x - 100, y + 20, 200, 40, 8, '#6fa8ff'); K.rr(x - 40, y - 20, 200, 40, 8, '#9be59b'); K.rr(x + 100, y + 40 + (t * 60) % 120, 60, 40, 8, '#9be59b'); } },
    { title: 'Perfect drops', lines: ['Land exactly on top for PERFECT.', 'Three perfects in a row make the', 'block grow back. Perfects earn stars.'] }],
  hero: (c, x, y, t) => { for (let i = 0; i < 5; i++) K.rr(x - 110 + (i % 2) * 14 * Math.sin(t + i), y + 80 - i * 46, 220 - i * 18, 42, 9, hue(i)); },
  start: begin,
  update(dt) {
    cur.x += dir * spd * dt; if (cur.x > W) dir = -1; if (cur.x + cur.w < 0) dir = 1; flash = Math.max(0, flash - dt * 3);
    const target = Math.max(0, (stack.length - 8) * BH); cam += (target - cam) * Math.min(1, dt * 5);
    for (const f of falling) { f.vy += 1200 * dt; f.y += f.vy * dt; }
    falling = falling.filter(f => f.y + cam < H + 200);
  },
  idle(dt) { for (const f of falling) { f.vy += 1200 * dt; f.y += f.vy * dt; } },
  input,
  draw() {
    K.bg();
    const alt = Math.min(1, stack.length / 40); ctx.fillStyle = `rgba(10,10,40,${alt * .55})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 30; i++) { ctx.globalAlpha = alt; ctx.beginPath(); ctx.arc((i * 97) % W, (i * 53) % 500, 1.5 + i % 2, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 4; i++) { const cx = (i * 190 + K.t * 8) % (W + 200) - 100, cy = 200 + i * 130 + cam * .15; ctx.beginPath(); ctx.ellipse(cx, cy, 80, 24, 0, 0, 7); ctx.fill(); }
    ctx.save(); ctx.translate(0, cam);
    ctx.fillStyle = '#eef6ff'; ctx.fillRect(0, BASE + BH, W, 500);
    stack.forEach((b, i) => { K.rr(b.x, yOf(i), b.w, BH - 2, 8, hue(i)); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(b.x + 4, yOf(i) + 2, b.w - 8, 8); });
    if (K.scene !== 'summary' || !K.over || cur) { K.rr(cur.x, yOf(stack.length), cur.w, BH - 2, 8, hue(stack.length)); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(cur.x + 4, yOf(stack.length) + 2, cur.w - 8, 8); }
    if (cfg.target) { const gy = yOf(cfg.target) + BH; ctx.strokeStyle = '#ffd23f'; ctx.setLineDash([14, 10]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); ctx.setLineDash([]); }
    for (const f of falling) { ctx.save(); ctx.translate(f.x + f.w / 2, f.y + BH / 2); ctx.rotate(f.rot += f.vr * .02); K.rr(-f.w / 2, -BH / 2, f.w, BH - 2, 8, hue(f.i)); ctx.restore(); }
    ctx.restore();
    if (flash) { ctx.fillStyle = `rgba(255,255,255,${flash * .25})`; ctx.fillRect(0, 0, W, H); }
    K.text(String(blocks), W / 2, 100, 78);
    if (cfg.target) { K.rr(120, 150, 300, 16, 8, 'rgba(0,0,0,.3)'); K.rr(120, 150, 300 * Math.min(1, blocks / cfg.target), 16, 8, '#ffd23f'); K.text('Goal ' + cfg.target, W / 2, 190, 20, '#fff', 'center', '600'); }
    else K.text('Endless', W / 2, 170, 22, '#fff', 'center', '600');
    if (combo > 1) K.text('Combo x' + combo, W / 2, 222, 26, '#ffd23f');
  }
});
