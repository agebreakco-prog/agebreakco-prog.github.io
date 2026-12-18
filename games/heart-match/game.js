/* Heart Match: match-3 lite. Swap neighbouring sweets, 25 moves, cascades score more. */
(function () {
  'use strict';
  var VK = window.VK, B = VK.B, C = 6, R = 7, CS = 80, GX = (VK.W - C * CS) / 2, GY = 270, TYPES = 6, MOVES = 25;
  var COL = ['#ff4d6d', '#ffb703', '#8ecae6', '#b388eb', '#80ed99', '#f4f1de'];
  var g, sel, moves, combo, state, timer, swapA, swapB, drag, shuffles;
  function rnd() { return Math.floor(Math.random() * TYPES); }
  function cell(t, r, c) { return { t: t, x: c, y: r, s: 1 }; }
  function typeAt(r, c) { var q = g[r] && g[r][c]; return q ? q.t : -1; }
  function newBoard() {
    do {
      g = [];
      for (var r = 0; r < R; r++) { g[r] = []; for (var c = 0; c < C; c++) { var t; do { t = rnd(); } while ((c > 1 && typeAt(r, c - 1) === t && typeAt(r, c - 2) === t) || (r > 1 && typeAt(r - 1, c) === t && typeAt(r - 2, c) === t)); g[r][c] = cell(t, r, c); } }
    } while (!hasMove());
  }
  function findMatches() {
    var m = [], r, c, k, run;
    for (r = 0; r < R; r++) for (c = 0; c < C;) { var t = typeAt(r, c); run = 1; while (c + run < C && typeAt(r, c + run) === t && t >= 0) run++; if (run >= 3) for (k = 0; k < run; k++) m.push(g[r][c + k]); c += run; }
    for (c = 0; c < C; c++) for (r = 0; r < R;) { var t2 = typeAt(r, c); run = 1; while (r + run < R && typeAt(r + run, c) === t2 && t2 >= 0) run++; if (run >= 3) for (k = 0; k < run; k++) m.push(g[r + k][c]); r += run; }
    return m;
  }
  function swapCells(a, b) { var q = g[a.r][a.c]; g[a.r][a.c] = g[b.r][b.c]; g[b.r][b.c] = q; }
  function hasMove() {
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var d = [[0, 1], [1, 0]];
      for (var i = 0; i < 2; i++) { var r2 = r + d[i][0], c2 = c + d[i][1]; if (r2 >= R || c2 >= C) continue; swapCells({ r: r, c: c }, { r: r2, c: c2 }); var ok = findMatches().length > 0; swapCells({ r: r, c: c }, { r: r2, c: c2 }); if (ok) return true; }
    }
    return false;
  }
  function settle() {
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) { var q = g[r][c]; if (q) { q.x += (c - q.x) * .35; q.y += (r - q.y) * .35; if (Math.abs(c - q.x) < .01) q.x = c; if (Math.abs(r - q.y) < .01) q.y = r; } }
  }
  function settled() { for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) { var q = g[r][c]; if (!q || q.x !== c || q.y !== r) return false; } return true; }
  function px(c) { return GX + c * CS + CS / 2; } function py(r) { return GY + r * CS + CS / 2; }
  function tryPick(x, y) { var c = Math.floor((x - GX) / CS), r = Math.floor((y - GY) / CS); return (c >= 0 && c < C && r >= 0 && r < R) ? { r: r, c: c } : null; }
  function trySwap(a, b) {
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return false;
    swapCells(a, b); swapA = a; swapB = b; state = 'swap'; timer = 0; combo = 0; return true;
  }
  function resolve() {
    var m = findMatches();
    if (!m.length) return false;
    combo++; var uniq = [];
    m.forEach(function (q) { if (uniq.indexOf(q) < 0) uniq.push(q); });
    var pts = uniq.length * 10 * combo + (uniq.length > 3 ? 20 : 0);
    VK.score += pts; var cx = 0, cy = 0;
    uniq.forEach(function (q) { q.dead = true; cx += px(q.x); cy += py(q.y); VK.burst(px(q.x), py(q.y), COL[q.t], 3); });
    VK.pop('+' + pts + (combo > 1 ? ' x' + combo : ''), cx / uniq.length, cy / uniq.length, '#fff', 30 + combo * 4);
    VK.sfx(500 + combo * 90, .15, 'triangle'); state = 'clear'; timer = 0; return true;
  }
  function collapse() {
    for (var c = 0; c < C; c++) {
      var col = []; for (var r = R - 1; r >= 0; r--) if (!g[r][c].dead) col.push(g[r][c]);
      var miss = R - col.length;
      for (var i = 0; i < miss; i++) col.push(cell(rnd(), -1 - i, c));
      for (r = 0; r < R; r++) { g[R - 1 - r][c] = col[r]; }
    }
    state = 'fall';
  }
  function reset() {
    VK.score = 0; moves = MOVES; sel = null; drag = null; combo = 0; state = 'idle'; timer = 0; shuffles = 0; newBoard();
  }
  function update(dt) {
    timer += dt; settle();
    if (state === 'swap' && timer > .18) { if (resolve()) { moves--; } else { swapCells(swapA, swapB); state = 'back'; timer = 0; VK.sfx(200, .12, 'sawtooth', .05); } }
    else if (state === 'back' && timer > .2) { state = 'idle'; }
    else if (state === 'clear' && timer > .22) { collapse(); }
    else if (state === 'fall' && settled()) { if (!resolve()) { combo = 0; if (moves <= 0) { VK.finish(VK.score); return; } if (!hasMove()) { newBoard(); VK.pop('Shuffle!', VK.W / 2, 240, '#fff', 36); } state = 'idle'; } }
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) { var q = g[r][c]; if (q && q.dead) q.s = Math.max(0, 1 - timer / .22); }
  }
  function drawGem(q, x, y, r, selected) {
    var c = COL[q.t], s = q.s; if (s <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (selected) ctx.scale(1.12 + Math.sin(VK.t * 10) * .03, 1.12 + Math.sin(VK.t * 10) * .03);
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    var t = q.t;
    if (t === 0) VK.heart(ctx, 0, 0, r * 1.15, c);
    else if (t === 1) { ctx.fillStyle = c; ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .42 : r * .95; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    else if (t === 2) { ctx.fillStyle = c; VK.rr(ctx, -r * .85, -r * .6, r * 1.7, r * 1.2, 8); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * .8, -r * .5); ctx.lineTo(0, r * .15); ctx.lineTo(r * .8, -r * .5); ctx.stroke(); }
    else if (t === 3) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * .85, 0); ctx.lineTo(0, r); ctx.lineTo(-r * .85, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * .85, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); }
    else if (t === 4) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, r * .9); ctx.bezierCurveTo(-r * 1.3, 0, -r * .5, -r, 0, -r * .2); ctx.bezierCurveTo(r * .5, -r, r * 1.3, 0, 0, r * .9); ctx.fill(); ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, r * .9); ctx.lineTo(0, -r * .1); ctx.stroke(); }
    else { ctx.fillStyle = '#6b4226'; ctx.beginPath(); ctx.arc(0, 0, r * .85, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * .45, 0, 7); ctx.fill(); ctx.fillStyle = B.accent; ctx.beginPath(); ctx.arc(0, 0, r * .2, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  var ctx = VK.ctx;
  function draw() {
    VK.bg(VK.dt);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; VK.rr(ctx, GX - 8, GY - 8, C * CS + 16, R * CS + 16, 22); ctx.fill();
    VK.text(B.name, VK.W / 2, 40, 28, 'rgba(255,255,255,.9)');
    VK.text('SCORE', 130, 110, 18, 'rgba(255,255,255,.7)', 'center', '600'); VK.text(String(VK.score), 130, 155, 54, '#fff');
    VK.text('MOVES', 410, 110, 18, 'rgba(255,255,255,.7)', 'center', '600'); VK.text(String(moves), 410, 155, 54, moves <= 5 ? '#ffd166' : '#fff');
    if (B.code && B.min) { var p = Math.min(1, VK.score / B.min); ctx.fillStyle = 'rgba(0,0,0,.3)'; VK.rr(ctx, 70, 205, 400, 22, 11); ctx.fill(); ctx.fillStyle = B.accent; if (p > 0) { VK.rr(ctx, 70, 205, Math.max(22, 400 * p), 22, 11); ctx.fill(); } VK.text(p >= 1 ? 'Coupon unlocked!' : 'Reach ' + B.min + ' for your coupon', VK.W / 2, 240, 18, 'rgba(255,255,255,.85)', 'center', '600'); }
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var x = GX + c * CS, y = GY + r * CS; ctx.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.12)'; ctx.fillRect(x, y, CS, CS);
    }
    ctx.save(); ctx.beginPath(); ctx.rect(GX, GY, C * CS, R * CS); ctx.clip();
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) { var q = g[r][c]; if (q) drawGem(q, px(q.x), py(q.y), CS * .36, sel && sel.r === r && sel.c === c); }
    ctx.restore();
    VK.text('Tap a sweet, then a neighbour (or swipe)', VK.W / 2, 880, 20, 'rgba(255,255,255,.65)', 'center', '600');
  }
  VK.run({
    name: 'Heart Match', how: ['Swap neighbours to match 3+', 'Chain cascades for combo points', '25 moves, make them count'],
    reset: reset, update: update, draw: draw,
    down: function (x, y) {
      if (state !== 'idle') return; var p = tryPick(x, y); if (!p) return; drag = { x: x, y: y, p: p };
      if (sel && trySwap(sel, p)) { sel = null; drag = null; return; }
      sel = p; VK.sfx(700, .05);
    },
    move: function (x, y) {
      if (!drag || state !== 'idle') return; var dx = x - drag.x, dy = y - drag.y;
      if (Math.abs(dx) > 28 || Math.abs(dy) > 28) { var p = drag.p, q = Math.abs(dx) > Math.abs(dy) ? { r: p.r, c: p.c + (dx > 0 ? 1 : -1) } : { r: p.r + (dy > 0 ? 1 : -1), c: p.c }; drag = null; if (q.r >= 0 && q.r < R && q.c >= 0 && q.c < C && trySwap(p, q)) sel = null; }
    },
    up: function () { drag = null; }
  });
  VK._dbg = function () { return { state: state, moves: moves, g: g }; };
  VK._swap = function (a, b) { return trySwap(a, b); };
})();
