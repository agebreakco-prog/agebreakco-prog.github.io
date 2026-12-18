/* Kit add-on: pause button (top-left) + P/Esc key, auto-pause when the tab is hidden,
   raw 'key' events, GM.timeScale (test fast-forward). Works on top of gm.js. */
(function () {
  const { W, H, ctx } = GM;
  const cv = document.getElementById('c');
  const pb = { x: 14, y: 14, w: 56, h: 56 };
  let userPause = false, justPaused = false;
  GM.timeScale = 1;
  GM.heart = function (x, y, s, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * .3); ctx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .32); ctx.bezierCurveTo(x - s * .5, y + s * .62, x, y + s * .78, x, y + s); ctx.bezierCurveTo(x, y + s * .78, x + s * .5, y + s * .62, x + s * .5, y + s * .32); ctx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3); ctx.fill(); };
  GM.hearts = function (n, max, y) { for (let i = 0; i < max; i++) GM.heart(W / 2 - (max - 1) * 20 + i * 40, y - 13, 26, i < n ? '#ff6f91' : 'rgba(255,255,255,.4)'); };
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  GM.mixHex = function (a, b, t) { const A = hx(a), B = hx(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };
  GM.bar = function (x, y, w, h, f, col, bg) { GM.rr(x, y, w, h, h / 2, bg || 'rgba(255,255,255,.35)'); if (f > 0) GM.rr(x, y, Math.max(h, w * Math.min(1, f)), h, h / 2, col); };
  const playing = () => GM.state && GM.state.scene === 'play' && !GM.offerState;
  GM.setPause = function (on) {
    if (on && !playing()) return;
    userPause = on; GM.paused = on; justPaused = on;
    if (on) setTimeout(() => { justPaused = false; }, 30);
  };
  GM.on('down', p => { if (p.consumed || p.key) return; if (playing() && GM.hit(pb, p)) { p.consumed = true; GM.setPause(true); } });
  cv.addEventListener('pointerdown', () => { if (userPause && !justPaused) GM.setPause(false); });
  window.addEventListener('keydown', e => {
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { GM.setPause(!userPause); return; }
    if (userPause) { if (e.key === ' ' || e.key === 'Enter') GM.setPause(false); return; }
    if (!GM.paused) GM.emit('key', e.key);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing()) GM.setPause(true); });
  const start = GM.start;
  GM.start = function (g) {
    start({
      update(dt) { g.update(dt * GM.timeScale); },
      draw() {
        g.draw();
        if (!playing() && !userPause) return;
        if (userPause) {
          ctx.fillStyle = 'rgba(20,10,40,.66)'; ctx.fillRect(0, 0, W, H);
          GM.text('Paused', W / 2, H / 2 - 60, 64);
          GM.text('Tap or press P to resume', W / 2, H / 2 + 20, 28, '#ffe9f3', 'center', '600');
        }
        GM.rr(pb.x, pb.y, pb.w, pb.h, 16, 'rgba(90,60,130,.35)');
        ctx.fillStyle = '#fff';
        if (userPause) { ctx.beginPath(); ctx.moveTo(34, 28); ctx.lineTo(56, 42); ctx.lineTo(34, 56); ctx.fill(); }
        else { ctx.fillRect(30, 28, 8, 28); ctx.fillRect(46, 28, 8, 28); }
      }
    });
  };
})();

// Garland Link: drag through touching baubles of the same colour to string them into a garland. Long links add time and make star baubles.
const { W, H, ctx } = GM;
const COLS = ['#e8475f', '#ffc23f', '#3fbf7f', '#3f8fe0', '#ff8fc8'];
const NC = 6, NR = 7, CS = 80, X0 = 30, Y0 = 280, GOAL = 800;
let goal = 800, grid, chain, score, timer, contUsed, endT, popups, drag, idle, hintC, lit, milestone;
const cx = i => X0 + (i % NC) * CS + CS / 2, cy = i => Y0 + Math.floor(i / NC) * CS + CS / 2;
const adj = (a, b) => a !== b && Math.abs(a % NC - b % NC) <= 1 && Math.abs(Math.floor(a / NC) - Math.floor(b / NC)) <= 1;
const nb = () => ({ c: GM.ri(0, COLS.length - 1), star: false, dy: 0 });
function comps() {
  const seen = new Array(NC * NR).fill(false), out = [];
  for (let i = 0; i < grid.length; i++) {
    if (seen[i]) continue; const q = [i], comp = []; seen[i] = true;
    while (q.length) { const a = q.pop(); comp.push(a); for (let b = 0; b < grid.length; b++) if (!seen[b] && adj(a, b) && grid[b].c === grid[a].c) { seen[b] = true; q.push(b); } }
    if (comp.length >= 3) out.push(comp);
  }
  return out;
}
function bestChain() {
  let best = [];
  for (const comp of comps()) {
    let nodes = 0; const set = new Set(comp);
    const dfs = (path) => { if (path.length > best.length) best = path.slice(); if (++nodes > 1500) return; const l = path[path.length - 1]; for (const b of set) if (!path.includes(b) && adj(l, b)) { path.push(b); dfs(path); path.pop(); } };
    for (const s of comp) { if (nodes > 1500) break; dfs([s]); }
  }
  return best;
}
function ensure() { let n = 0; while (!comps().length && n++ < 50) { grid.forEach(b => { b.c = GM.ri(0, COLS.length - 1); }); } hintC = null; }
function reset() { grid = []; for (let i = 0; i < NC * NR; i++) grid.push(nb()); ensure(); chain = []; score = 0; GM.score = 0; timer = 60; contUsed = false; endT = 0; popups = []; drag = false; idle = 0; lit = 0; milestone = 0; goal = GOAL; }
const st = GM.flow({
  id: 'garlandlink', title: 'Garland Link', reset, titleSize: 64,
  help: ['Drag through touching baubles', 'of the same colour (diagonals too)', 'Link 5+ for extra time', 'Link 6+ to make a star bauble'],
  demo: () => { score = 1240; GM.score = score; timer = 38; chain = bestChain(); drag = false; grid[3].star = true; }
});
reset();
const playing = () => st.scene === 'play' && !GM.offerState && endT <= 0;
function pop(x, y, txt, c) { popups.push({ x, y, t: 1.2, txt, c: c || '#fff3a0' }); }
function at(p) {
  const c = Math.floor((p.x - X0) / CS), r = Math.floor((p.y - Y0) / CS);
  if (c < 0 || r < 0 || c >= NC || r >= NR) return -1; const i = r * NC + c;
  return Math.hypot(p.x - cx(i), p.y - cy(i)) <= 37 ? i : -1;
}
function clearChain() {
  const n = chain.length, col = grid[chain[0]].c, kill = new Set(chain);
  const starHit = chain.some(i => grid[i].star);
  if (starHit) grid.forEach((b, i) => { if (b.c === col) kill.add(i); });
  let keep = -1; if (n >= 6) { keep = chain[n - 1]; kill.delete(keep); }
  const pts = n * n * 5 + (starHit ? kill.size * 10 : 0); score += pts; GM.score = score;
  const bonus = n >= 7 ? 2 : n >= 5 ? 1 : 0; timer = Math.min(60, timer + bonus);
  const l = chain[n - 1]; pop(cx(l), cy(l) - 40, '+' + pts + (bonus ? '  +' + bonus + 's' : ''));
  kill.forEach(i => GM.burst(cx(i), cy(i), COLS[col], 5));
  if (starHit) { GM.sfx.win(); pop(W / 2, 250, 'Star garland!', '#ffd86b'); } else GM.sfx.good();
  if (keep >= 0) { grid[keep].star = true; GM.burst(cx(keep), cy(keep), '#ffd86b', 14); }
  for (let c = 0; c < NC; c++) {
    const col2 = []; for (let r = NR - 1; r >= 0; r--) { const i = r * NC + c; if (!kill.has(i)) col2.push({ b: grid[i], r }); }
    let m = 0;
    for (let r = NR - 1, k = 0; r >= 0; r--, k++) {
      const i = r * NC + c;
      if (k < col2.length) { grid[i] = col2[k].b; grid[i].dy += (col2[k].r - r) * CS; }
      else { m++; const b = nb(); b.dy = -(r + 1) * CS - m * 10; grid[i] = b; }
    }
  }
  while (score - milestone >= goal) { milestone += goal; goal = Math.round(goal * 1.6); timer = Math.min(60, timer + 4); pop(W / 2, 220, 'Garland lit! +4s', '#7fdcb8'); GM.sfx.win(); }
  ensure(); idle = 0;
}
GM.on('down', p => {
  if (p.consumed || p.key || !playing()) return;
  const i = at(p); if (i >= 0) { chain = [i]; drag = true; GM.beep(480, .05, 'sine', .08); }
});
GM.on('move', p => {
  if (!drag || !playing()) return;
  const i = at(p); if (i < 0) return; const last = chain[chain.length - 1];
  if (chain.length > 1 && i === chain[chain.length - 2]) { chain.pop(); GM.beep(360, .04, 'sine', .06); }
  else if (!chain.includes(i) && adj(i, last) && grid[i].c === grid[chain[0]].c) { chain.push(i); GM.beep(440 + Math.min(chain.length, 14) * 45, .05, 'triangle', .08); }
});
GM.on('up', () => { if (!drag) return; drag = false; if (playing() && chain.length >= 3) clearChain(); chain = []; });
function bauble(b, x, y, r) {
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - r - 10); ctx.lineTo(x, y - r - 2); ctx.stroke();
  GM.rr(x - 7, y - r - 6, 14, 9, 3, '#d8d0e0');
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.25, COLS[b.c]); g.addColorStop(1, GM.mixHex(COLS[b.c], '#2a1a3a', .35));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 2, r * .95, r * .3, 0, 0, Math.PI); ctx.stroke();
  if (b.star) { ctx.save(); ctx.translate(x, y); ctx.rotate(GM.t); ctx.fillStyle = '#fff7c2'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .28 : r * .62, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); ctx.restore(); }
}
GM.start({
  update(dt) {
    for (const p of popups) { p.t -= dt * .8; p.y -= 30 * dt; } popups = popups.filter(p => p.t > 0);
    for (const b of grid) if (b.dy < 0) b.dy = Math.min(0, b.dy + 1500 * dt);
    lit = Math.floor((score - milestone) / goal * 14);
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 300) GM.offer({ title: "Time's up!", sub: '+15 seconds to keep linking?', yes: 'Continue', onYes: () => { contUsed = true; timer = 15; }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    idle += dt; if (idle > 5 && !hintC && !drag) hintC = bestChain();
    timer -= dt; if (timer <= 0) { timer = 0; drag = false; chain = []; endT = .5; GM.sfx.bad(); }
  },
  draw() {
    GM.bg('#1f3352', '#4a2d64');
    ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 30; i++) { const x = (i * 97) % W, y = (i * 53 + GM.t * (10 + i % 5 * 6)) % H; ctx.beginPath(); ctx.arc(x, y, 1 + i % 3, 0, 7); ctx.fill(); }
    GM.text(String(score), W / 2, 40, 40, '#ffffff');
    const s = Math.ceil(timer); GM.text('0:' + String(s).padStart(2, '0'), W / 2, 100, 34, timer < 10 ? '#ffb3c9' : '#ffe9f3');
    // light string: fills up towards the next +5s bonus
    ctx.strokeStyle = '#3f7f5f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(30, 170); ctx.quadraticCurveTo(W / 2, 230, W - 30, 170); ctx.stroke();
    for (let i = 0; i < 14; i++) { const t = (i + .5) / 14, x = 30 + (W - 60) * t, y = 170 + 120 * t * (1 - t) + 6; const on = i < lit; ctx.fillStyle = on ? COLS[i % 5] : 'rgba(255,255,255,.2)'; if (on) { ctx.globalAlpha = .3; ctx.beginPath(); ctx.arc(x, y + 4, 14, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } ctx.beginPath(); ctx.ellipse(x, y + 6, 6, 9, 0, 0, 7); ctx.fill(); }
    GM.rr(X0 - 10, Y0 - 10, NC * CS + 20, NR * CS + 20, 26, 'rgba(255,255,255,.1)');
    const inChain = new Set(chain), glow = hintC && Math.sin(GM.t * 6) > 0 ? new Set(hintC) : null;
    ctx.save(); ctx.beginPath(); ctx.rect(X0 - 10, Y0 - 10, NC * CS + 20, NR * CS + 20); ctx.clip();
    grid.forEach((b, i) => { const x = cx(i), y = cy(i) + b.dy; if (glow && glow.has(i)) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x, y, 38, 0, 7); ctx.fill(); } bauble(b, x, y, inChain.has(i) ? 34 : 29); });
    ctx.restore();
    if (chain.length > 1) {
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); chain.forEach((i, k) => k ? ctx.lineTo(cx(i), cy(i)) : ctx.moveTo(cx(i), cy(i))); ctx.stroke();
      const l = chain[chain.length - 1]; GM.rr(cx(l) + 18, cy(l) - 52, 44, 34, 12, chain.length >= 3 ? '#3fbf7f' : 'rgba(0,0,0,.4)'); GM.text(String(chain.length), cx(l) + 40, cy(l) - 35, 22);
    }
    GM.text('Link 3+  ·  5+ adds time  ·  6+ makes a star', W / 2, 880, 20, '#ffe9f3', 'center', '600');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t)); GM.text(p.txt, p.x, p.y, 30, p.c); ctx.globalAlpha = 1; }
    GM.drawOverlay();
  }
});
