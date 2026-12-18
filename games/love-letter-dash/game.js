/* Love Letter Dash: endless runner. Tap / space to jump (hold = higher, 2 jumps), collect hearts, dodge thorns. */
(function () {
  'use strict';
  var VK = window.VK, B = VK.B, ctx = VK.ctx, GROUND = 740, P = { x: 130, y: 0, vy: 0, w: 64, h: 48, jumps: 0, holding: false, rot: 0 };
  var speed, dist, hearts, obs, items, spawnT, itemT, alive, deadT, hills;
  function reset() {
    P.y = GROUND - P.h; P.vy = 0; P.jumps = 0; P.holding = false; P.rot = 0;
    speed = 330; dist = 0; hearts = 0; obs = []; items = []; spawnT = 1.2; itemT = .8; alive = true; deadT = 0; VK.score = 0;
    hills = []; for (var i = 0; i < 6; i++) hills.push({ x: i * 120, h: 60 + Math.random() * 90 });
  }
  function jump() {
    if (!alive || P.jumps >= 2) return; P.vy = P.jumps ? -640 : -760; P.jumps++; P.holding = true; VK.sfx(P.jumps === 1 ? 560 : 760, .1, 'triangle');
    VK.burst(P.x + 20, P.y + P.h, '#fff', 4);
  }
  function update(dt) {
    if (!alive) { deadT += dt; if (deadT > 1) VK.finish(VK.score); return; }
    speed = Math.min(720, speed + 9 * dt); dist += speed * dt / 40;
    P.vy += (P.holding && P.vy < 0 ? 1500 : 2600) * dt; P.y += P.vy * dt;
    if (P.y >= GROUND - P.h) { P.y = GROUND - P.h; P.vy = 0; P.jumps = 0; }
    P.rot = P.y < GROUND - P.h - 2 ? Math.max(-.35, Math.min(.35, P.vy / 1800)) : Math.sin(VK.t * 18) * .04;
    spawnT -= dt; if (spawnT <= 0) {
      var tall = Math.random() < .35, n = Math.random() < .25 ? 2 : 1;
      for (var i = 0; i < n; i++) obs.push({ x: 600 + i * 46, w: 40, h: tall ? 86 : 52 });
      spawnT = (.95 + Math.random() * .9) * 330 / speed * 1.15 + (n > 1 ? .25 : 0);
    }
    itemT -= dt; if (itemT <= 0) { var hy = GROUND - 60 - Math.random() * 230, cnt = 1 + Math.floor(Math.random() * 3); for (i = 0; i < cnt; i++) items.push({ x: 600 + i * 56, y: hy - Math.sin(i * 1.2) * 22 }); itemT = .9 + Math.random() * 1.1; }
    var k, o, it;
    for (k = obs.length - 1; k >= 0; k--) {
      o = obs[k]; o.x -= speed * dt; if (o.x < -80) { obs.splice(k, 1); continue; }
      if (P.x + P.w - 12 > o.x + 6 && P.x + 10 < o.x + o.w - 6 && P.y + P.h - 8 > GROUND - o.h + 10) { alive = false; VK.burst(P.x + 30, P.y + 20, '#fff', 16); VK.sfx(150, .35, 'sawtooth', .1); }
    }
    for (k = items.length - 1; k >= 0; k--) {
      it = items[k]; it.x -= speed * dt; if (it.x < -40) { items.splice(k, 1); continue; }
      if (Math.abs(it.x - (P.x + 32)) < 36 && Math.abs(it.y - (P.y + 24)) < 40) { items.splice(k, 1); hearts++; VK.burst(it.x, it.y, B.accent, 5); VK.pop('+5', it.x, it.y - 20, '#fff', 28); VK.sfx(880 + (hearts % 5) * 80, .08, 'sine'); }
    }
    VK.score = Math.floor(dist) + hearts * 5;
    hills.forEach(function (h) { h.x -= speed * dt * .3; if (h.x < -140) { h.x += 720; h.h = 60 + Math.random() * 90; } });
  }
  function letter(x, y, w, h, rot) {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#fff7f0'; VK.rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#d9a9a0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-w / 2 + 3, -h / 2 + 3); ctx.lineTo(0, 4); ctx.lineTo(w / 2 - 3, -h / 2 + 3); ctx.stroke();
    VK.heart(ctx, 0, 6, 20, B.accent, false);
    var f = Math.sin(VK.t * 22) * 8; ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.ellipse(-w / 2 - 4, -4 + f * .3, 10, 18 + f, -.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(w / 2 + 4, -4 + f * .3, 10, 18 + f, .5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function draw() {
    VK.bg(VK.dt);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; hills.forEach(function (h) { ctx.beginPath(); ctx.arc(h.x + 60, GROUND + 40, h.h + 40, Math.PI, 0); ctx.fill(); });
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, GROUND, VK.W, VK.H - GROUND);
    ctx.fillStyle = B.accent; ctx.fillRect(0, GROUND, VK.W, 6);
    obs.forEach(function (o) {
      ctx.fillStyle = '#2d1b2e'; ctx.beginPath(); ctx.moveTo(o.x, GROUND); ctx.lineTo(o.x + o.w / 2, GROUND - o.h); ctx.lineTo(o.x + o.w, GROUND); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff9fb2'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ff9fb2'; ctx.beginPath(); ctx.arc(o.x + o.w / 2, GROUND - o.h + 4, 5, 0, 7); ctx.fill();
    });
    items.forEach(function (it) { VK.heart(ctx, it.x, it.y + Math.sin(VK.t * 5 + it.x * .02) * 4, 30, '#fff'); VK.heart(ctx, it.x, it.y + Math.sin(VK.t * 5 + it.x * .02) * 4, 24, B.accent); });
    if (alive || deadT < .15) letter(P.x, P.y, P.w, P.h, P.rot);
    VK.text(String(VK.score), VK.W / 2, 70, 64, '#fff');
    VK.text('♥ ' + hearts, 80, 120, 28, '#fff', 'center');
    if (B.code && B.min) { var p = Math.min(1, VK.score / B.min); ctx.fillStyle = 'rgba(0,0,0,.3)'; VK.rr(ctx, 120, 110, 300, 20, 10); ctx.fill(); ctx.fillStyle = '#fff'; if (p > 0) { VK.rr(ctx, 120, 110, Math.max(20, 300 * p), 20, 10); ctx.fill(); } VK.text(p >= 1 ? 'Coupon unlocked!' : 'Coupon at ' + B.min, VK.W / 2, 150, 18, 'rgba(255,255,255,.85)', 'center', '600'); }
    if (VK.t % 100 < 0 || dist < 4) VK.text('Tap to jump, tap again to double jump', VK.W / 2, 300, 22, 'rgba(255,255,255,.8)', 'center', '600');
  }
  VK.run({
    name: 'Love Letter Dash', how: ['Tap to jump, tap again in the air', 'Hold for a higher jump', 'Collect hearts, dodge the thorns'],
    reset: reset, update: update, draw: draw,
    down: function () { jump(); }, up: function () { P.holding = false; }, key: function () { jump(); }
  });
  window.addEventListener('keyup', function () { P.holding = false; });
  VK._dbg = function () { return { alive: alive, dist: dist, hearts: hearts, obs: obs.length }; };
  VK._god = function () { alive = true; };
})();
