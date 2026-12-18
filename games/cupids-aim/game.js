/* Cupid's Aim: a moving heart target, tap to loose an arrow. Bullseye streaks multiply. 10 arrows. */
(function () {
  'use strict';
  var VK = window.VK, B = VK.B, ctx = VK.ctx, W = VK.W, ARROWS = 10, BASE_Y = 820;
  var arrows, left, tgt, streak, round, endT, flying, cupidX, recoil;
  function reset() {
    VK.score = 0; left = ARROWS; streak = 0; round = 0; endT = 0; flying = null; recoil = 0; cupidX = W / 2;
    tgt = { x: W / 2, y: 330, r: 110, t: 0, sx: 1.2, sy: 0, ay: 0 };
  }
  function harder() { var d = Math.min(8, round); tgt.sx = 1.2 + d * .32; tgt.sy = d >= 2 ? .6 + d * .2 : 0; tgt.r = Math.max(62, 110 - d * 6); }
  function shoot() {
    if (flying || left <= 0) return; left--; flying = { x: W / 2, y: BASE_Y - 40, a: 0 }; recoil = 1; VK.sfx(300, .12, 'sawtooth', .05);
  }
  function update(dt) {
    tgt.t += dt;
    tgt.x = W / 2 + Math.sin(tgt.t * tgt.sx) * (W / 2 - tgt.r * 1.25 - 30);
    tgt.y = 330 + (tgt.sy ? Math.sin(tgt.t * tgt.sy * 1.3 + 1) * 90 : 0);
    recoil = Math.max(0, recoil - dt * 5);
    if (flying) {
      flying.y -= 1500 * dt;
      var d = flying.y - tgt.y;
      if (Math.abs(d) < 14 || flying.y < tgt.y - 14) {
        var dx = Math.abs(flying.x - tgt.x), rr = dx / (tgt.r * 1.2), pts = 0, msg = '';
        if (rr <= .22) { pts = 50; msg = 'BULLSEYE!'; } else if (rr <= .55) { pts = 25; msg = 'Great'; } else if (rr <= 1) { pts = 10; msg = 'Hit'; }
        if (pts) { streak++; round++; pts *= Math.min(5, streak); VK.score += pts; VK.burst(flying.x, tgt.y, B.accent, 14); VK.pop('+' + pts + ' ' + msg, flying.x, tgt.y - 40, '#fff', pts >= 100 ? 40 : 32); VK.sfx(pts >= 50 ? 980 : 720, .18, 'triangle'); harder(); tgt.stuck = (tgt.stuck || 0) + 1; }
        else { streak = 0; VK.pop('Miss', flying.x, tgt.y - 30, '#ffd6dd', 30); VK.sfx(160, .2, 'sawtooth', .07); }
        flying.hit = pts > 0; flying.stickX = flying.x - tgt.x; flying.stickY = tgt.y; stuck.push(flying.hit ? { dx: flying.stickX, t: 1.6 } : null); flying = null;
        if (left <= 0) endT = 1.1;
      } 
    }
    for (var i = 0; i < stuck.length; i++) if (stuck[i]) { stuck[i].t -= dt; if (stuck[i].t <= 0) stuck[i] = null; }
    stuck = stuck.filter(Boolean);
    if (left <= 0 && !flying) { endT -= dt; if (endT <= 0) VK.finish(VK.score); }
  }
  var stuck = [];
  function drawTarget() {
    var x = tgt.x, y = tgt.y, r = tgt.r;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    VK.heart(ctx, x, y, r * 2.1, '#fff', false); ctx.shadowColor = 'transparent';
    VK.heart(ctx, x, y, r * 1.62, B.accent, false); VK.heart(ctx, x, y, r * 1.0, '#fff', false); VK.heart(ctx, x, y, r * .42, B.accent, false);
    ctx.restore();
    stuck.forEach(function (s) { ctx.save(); ctx.globalAlpha = Math.min(1, s.t); arrow(x + s.dx, y, 0); ctx.restore(); });
  }
  function arrow(x, y, a) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#f1e3c8'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 34); ctx.stroke();
    ctx.fillStyle = '#ffe5ec'; ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(-11, -24); ctx.lineTo(11, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = B.accent; ctx.beginPath(); ctx.moveTo(0, 38); ctx.lineTo(-13, 54); ctx.lineTo(0, 46); ctx.lineTo(13, 54); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function draw() {
    VK.bg(VK.dt);
    VK.text(B.name, W / 2, 36, 26, 'rgba(255,255,255,.9)');
    VK.text(String(VK.score), W / 2, 100, 64, '#fff');
    if (streak > 1) VK.text('Streak x' + Math.min(5, streak), W / 2, 150, 26, '#ffd166');
    if (B.code && B.min) { var p = Math.min(1, VK.score / B.min); ctx.fillStyle = 'rgba(0,0,0,.3)'; VK.rr(ctx, 120, 180, 300, 18, 9); ctx.fill(); ctx.fillStyle = '#fff'; if (p > 0) { VK.rr(ctx, 120, 180, Math.max(18, 300 * p), 18, 9); ctx.fill(); } VK.text(p >= 1 ? 'Coupon unlocked!' : 'Coupon at ' + B.min, W / 2, 212, 17, 'rgba(255,255,255,.85)', 'center', '600'); }
    drawTarget();
    if (flying) arrow(flying.x, flying.y, 0);
    // cupid + quiver
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, BASE_Y + 40, W, 140);
    ctx.save(); ctx.translate(W / 2, BASE_Y + recoil * 8);
    ctx.fillStyle = '#ffd6c9'; ctx.beginPath(); ctx.arc(0, -4, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-44, -10, 22, 36, -.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(44, -10, 22, 36, .5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd6c9'; ctx.beginPath(); ctx.arc(0, 38, 22, 0, 7); ctx.fill();
    ctx.fillStyle = '#5b3a29'; ctx.beginPath(); ctx.arc(0, -16, 30, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-11, -2, 3.5, 0, 7); ctx.arc(11, -2, 3.5, 0, 7); ctx.fill();
    ctx.strokeStyle = B.accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -52, 32, .15 * Math.PI, .85 * Math.PI, true); ctx.stroke();
    ctx.restore();
    if (!flying && left > 0) { ctx.save(); ctx.globalAlpha = .5; arrow(W / 2, BASE_Y - 70 + recoil * 8, 0); ctx.restore(); }
    for (var i = 0; i < ARROWS; i++) { ctx.globalAlpha = i < left ? 1 : .22; ctx.fillStyle = '#fff'; VK.heart(ctx, 52 + i * 48, 930, 24, i < left ? '#fff' : '#ffffff55', false); } ctx.globalAlpha = 1;
    if (round === 0 && left === ARROWS) VK.text('Tap to shoot when the heart is centred', W / 2, 560, 22, 'rgba(255,255,255,.85)', 'center', '600');
  }
  VK.run({
    name: "Cupid's Aim", how: ['Tap to loose an arrow', 'Bullseye streaks multiply points', '10 arrows, the heart gets faster'],
    reset: function () { stuck = []; reset(); }, update: update, draw: draw, down: shoot, key: shoot
  });
  VK._dbg = function () { return { left: left, flying: !!flying, tx: tgt.x, ty: tgt.y }; };
  VK._shoot = shoot;
})();
