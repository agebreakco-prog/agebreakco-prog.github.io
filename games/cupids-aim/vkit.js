/* Valentine kit: scaled canvas, title / play / score screens with brand coupon, input, sound, hearts.
   Fully offline: no network calls (except the optional brand logo image you configure), no ads, no tracking. */
(function () {
  'use strict';
  var W = 540, H = 960, B = window.BRAND;
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var scale = 1, ox = 0, oy = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var vw = window.innerWidth, vh = window.innerHeight;
    scale = Math.min(vw / W, vh / H);
    cv.width = Math.floor(vw * dpr); cv.height = Math.floor(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    ox = (vw - W * scale) / 2; oy = (vh - H * scale) / 2;
  }
  window.addEventListener('resize', resize); resize();
  var VK = window.VK = { W: W, H: H, ctx: ctx, B: B, t: 0, scene: 'title', score: 0, best: 0, errors: [], game: null, sound: true, toast: '', toastT: 0 };
  window.addEventListener('error', function (e) { VK.errors.push(String(e.message)); });
  var key = 'vk_' + (location.pathname.replace(/[^a-z0-9]/gi, '') || 'g');
  try { VK.best = +localStorage.getItem(key) || 0; } catch (e) { }
  var logo = null;
  if (B.logo) { logo = new Image(); logo.onerror = function () { logo = null; }; logo.src = B.logo; }
  VK.rand = function (a, b) { return a + Math.random() * (b - a); };
  VK.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  VK.hit = function (b, x, y) { return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; };

  // ---- colour helpers
  VK.shade = function (hex, amt) {
    var h = hex.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h.slice(0, 6), 16) || 0, r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
    var f = function (c) { return Math.round(VK.clamp(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt, 0, 255)); };
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  };
  // ---- shapes
  VK.heart = function (c, x, y, s, fill, shine) {
    c.save(); c.translate(x, y); c.scale(s / 50, s / 50); c.beginPath();
    c.moveTo(0, 38); c.bezierCurveTo(-60, -2, -30, -44, 0, -16); c.bezierCurveTo(30, -44, 60, -2, 0, 38); c.closePath();
    c.fillStyle = fill; c.fill();
    if (shine !== false) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-20, -16, 9, 5, -.7, 0, 7); c.fill(); }
    c.restore();
  };
  VK.rr = function (c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  VK.text = function (s, x, y, size, color, align, weight) {
    ctx.font = (weight || '800') + ' ' + size + 'px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  };
  VK.button = function (label, x, y, w, h, primary) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    VK.rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = primary ? B.accent : 'rgba(255,255,255,.16)'; ctx.fill(); ctx.restore();
    VK.text(label, x + w / 2, y + h / 2 + 1, Math.min(34, h * .5), '#fff'); return { x: x, y: y, w: w, h: h };
  };
  // ---- background with floating hearts
  var fl = []; for (var i = 0; i < 22; i++) fl.push({ x: Math.random(), y: Math.random(), s: 10 + Math.random() * 26, v: .015 + Math.random() * .04, p: Math.random() * 7 });
  VK.bg = function (dt) {
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, B.theme[0]); g.addColorStop(1, B.theme[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .16;
    for (var i = 0; i < fl.length; i++) {
      var f = fl[i]; f.y -= f.v * (dt || 0); if (f.y < -.08) { f.y = 1.08; f.x = Math.random(); }
      VK.heart(ctx, f.x * W + Math.sin(VK.t * .8 + f.p) * 14, f.y * H, f.s, '#fff', false);
    }
    ctx.globalAlpha = 1;
  };
  // ---- particles + popups
  var parts = [], pops = [];
  VK.burst = function (x, y, color, n) {
    for (var i = 0; i < (n || 12); i++) { var a = Math.random() * 6.283, sp = 1 + Math.random() * 5; parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 1, s: 6 + Math.random() * 10, c: color }); }
  };
  VK.pop = function (t, x, y, color, size) { pops.push({ t: t, x: x, y: y, c: color || '#fff', s: size || 34, life: 1 }); };
  function stepFx(dt) {
    for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.vy += .2 * dt * 60; p.life -= dt * 1.5; if (p.life <= 0) parts.splice(i, 1); }
    for (i = pops.length - 1; i >= 0; i--) { var q = pops[i]; q.y -= 40 * dt; q.life -= dt * 1.1; if (q.life <= 0) pops.splice(i, 1); }
    if (VK.toastT > 0) VK.toastT -= dt;
  }
  function drawFx() {
    for (var i = 0; i < parts.length; i++) { var p = parts[i]; ctx.globalAlpha = Math.max(0, p.life); VK.heart(ctx, p.x, p.y, p.s * Math.max(.3, p.life), p.c, false); }
    ctx.globalAlpha = 1;
    for (i = 0; i < pops.length; i++) { var q = pops[i]; ctx.globalAlpha = Math.min(1, q.life * 1.6); VK.text(q.t, q.x, q.y, q.s, q.c); }
    ctx.globalAlpha = 1;
  }
  // ---- sound (WebAudio, created on first tap)
  var ac = null;
  VK.sfx = function (f, d, type, vol) {
    if (!VK.sound) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f;
      g.gain.value = vol || .08; g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + (d || .12));
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (d || .12));
    } catch (e) { }
  };
  // ---- scenes
  var btns = {};
  VK.start = function () { VK.scene = 'play'; VK.score = 0; VK.game.reset(); VK.sfx(520, .1); };
  VK.finish = function (score) {
    VK.score = Math.round(score); if (VK.score > VK.best) { VK.best = VK.score; try { localStorage.setItem(key, VK.best); } catch (e) { } VK.newBest = true; } else VK.newBest = false;
    VK.scene = 'end'; VK.endT = 0; VK.sfx(660, .25, 'triangle');
  };
  VK.openLink = function () { if (B.link) { try { window.open(B.link, '_blank', 'noopener'); } catch (e) { } } };
  function copy(t) {
    var ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); ok = true; } } catch (e) { }
    VK.toast = ok ? 'Code copied!' : 'Code: ' + t; VK.toastT = 2;
  }
  function drawLogo(y, maxw, maxh) {
    if (logo && logo.complete && logo.naturalWidth) {
      var r = Math.min(maxw / logo.naturalWidth, maxh / logo.naturalHeight); var w = logo.naturalWidth * r, h = logo.naturalHeight * r;
      ctx.drawImage(logo, (W - w) / 2, y + (maxh - h) / 2, w, h); return true;
    } return false;
  }
  function drawTitle() {
    VK.bg(VK.dt);
    var hasLogo = drawLogo(70, 300, 110);
    VK.text(B.name, W / 2, hasLogo ? 215 : 150, Math.min(68, 880 / Math.max(8, B.name.length) * 1.5), '#fff');
    VK.text(B.tagline, W / 2, hasLogo ? 262 : 205, 26, 'rgba(255,255,255,.85)', 'center', '600');
    VK.heart(ctx, W / 2, 400 + Math.sin(VK.t * 3) * 8, 150 + Math.sin(VK.t * 6) * 6, B.accent);
    VK.text(VK.game.name, W / 2, 400, 30, '#fff');
    var y = 560; var h = VK.game.how || [];
    for (var i = 0; i < h.length; i++) VK.text(h[i], W / 2, y + i * 36, 24, 'rgba(255,255,255,.9)', 'center', '600');
    btns.play = VK.button('PLAY', W / 2 - 130, 700, 260, 84, true);
    if (VK.best) VK.text('Best: ' + VK.best, W / 2, 830, 26, 'rgba(255,255,255,.85)');
    btns.snd = { x: W - 80, y: 24, w: 56, h: 56 }; VK.text(VK.sound ? '♪' : '✕', W - 52, 52, 36, 'rgba(255,255,255,.8)');
    VK.text('No ads. No tracking.', W / 2, 920, 16, 'rgba(255,255,255,.45)', 'center', '500');
  }
  function drawEnd() {
    VK.bg(VK.dt);
    VK.endT += VK.dt; var k = Math.min(1, VK.endT * 2.2), e = 1 - Math.pow(1 - k, 3);
    ctx.save(); ctx.translate(0, (1 - e) * 60); ctx.globalAlpha = e;
    drawLogo(40, 240, 70);
    VK.text(VK.newBest ? 'New best!' : 'Game over', W / 2, 150, 44, '#fff');
    VK.heart(ctx, W / 2, 285, 190, B.accent);
    VK.text(String(VK.score), W / 2, 280, 74, '#fff');
    VK.text('Best ' + VK.best, W / 2, 400, 24, 'rgba(255,255,255,.85)', 'center', '600');
    var unlocked = VK.score >= (B.min || 0);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; VK.rr(ctx, 40, 450, W - 80, 272, 26); ctx.fill();
    btns.code = null; btns.shop = null;
    if (B.code) {
      if (unlocked) {
        VK.text(B.cta, W / 2, 490, 26, 'rgba(255,255,255,.9)', 'center', '700');
        ctx.setLineDash([12, 8]); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; VK.rr(ctx, 90, 525, W - 180, 86, 18); ctx.stroke(); ctx.setLineDash([]);
        VK.text(B.code, W / 2, 568, 46, '#fff'); btns.code = { x: 90, y: 525, w: W - 180, h: 86 };
        VK.text(B.link ? 'tap the code to copy, button to redeem' : 'tap the code to copy', W / 2, 632, 19, 'rgba(255,255,255,.75)', 'center', '500');
        if (B.link) btns.shop = VK.button('Use it now', W / 2 - 130, 662, 260, 44, false);
      } else {
        VK.text('Reward locked', W / 2, 500, 30, '#fff');
        VK.text('Score ' + B.min + ' to unlock ' + B.cta.toLowerCase(), W / 2, 560, 22, 'rgba(255,255,255,.85)', 'center', '600');
        VK.text('You are ' + Math.max(0, B.min - VK.score) + ' away', W / 2, 610, 22, 'rgba(255,255,255,.85)', 'center', '600');
      }
    } else {
      VK.text('Thanks for playing!', W / 2, 520, 32, '#fff');
      VK.text(B.tagline, W / 2, 575, 24, 'rgba(255,255,255,.85)', 'center', '600');
      if (B.link) btns.shop = VK.button('Visit ' + B.name.slice(0, 16), W / 2 - 150, 625, 300, 60, false);
    }
    btns.again = VK.button('PLAY AGAIN', W / 2 - 150, 756, 300, 84, true);
    btns.menu = VK.button('Menu', W / 2 - 80, 862, 160, 56, false);
    ctx.restore();
  }
  function frame(now) {
    var dt = VK.last ? Math.min(.05, (now - VK.last) / 1000) : .016; VK.last = now; VK.dt = dt; VK.t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#111'; ctx.fillRect(0, 0, cv.width / dpr, cv.height / dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, ox * dpr, oy * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    if (VK.scene === 'title') drawTitle();
    else if (VK.scene === 'end') drawEnd();
    else { VK.game.update(dt); VK.game.draw(); }
    stepFx(dt); drawFx();
    if (VK.toastT > 0) { ctx.fillStyle = 'rgba(0,0,0,.7)'; VK.rr(ctx, W / 2 - 130, 880, 260, 50, 25); ctx.fill(); VK.text(VK.toast, W / 2, 906, 22, '#fff'); }
    ctx.restore();
    requestAnimationFrame(frame);
  }
  // ---- input
  function pos(e) { var t = e.touches && e.touches[0] || e.changedTouches && e.changedTouches[0] || e; var r = cv.getBoundingClientRect(); return { x: (t.clientX - r.left - ox) / scale, y: (t.clientY - r.top - oy) / scale }; }
  function down(e) {
    if (e.cancelable) e.preventDefault(); var p = pos(e); VK.sfx(1, .01, 'sine', .0001);
    if (VK.scene === 'title') {
      if (VK.hit(btns.play, p.x, p.y)) VK.start(); else if (VK.hit(btns.snd, p.x, p.y)) VK.sound = !VK.sound;
    } else if (VK.scene === 'end') {
      if (VK.endT < .4) return;
      if (VK.hit(btns.code, p.x, p.y)) copy(B.code); else if (VK.hit(btns.shop, p.x, p.y)) VK.openLink();
      else if (VK.hit(btns.again, p.x, p.y)) VK.start(); else if (VK.hit(btns.menu, p.x, p.y)) VK.scene = 'title';
    } else if (VK.game.down) VK.game.down(p.x, p.y);
  }
  function move(e) { if (VK.scene === 'play' && VK.game.move) { var p = pos(e); VK.game.move(p.x, p.y); } }
  function up(e) { if (VK.scene === 'play' && VK.game.up) { var p = pos(e); VK.game.up(p.x, p.y); } }
  cv.addEventListener('mousedown', down); window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  cv.addEventListener('touchstart', down, { passive: false }); cv.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); move(e); }, { passive: false }); cv.addEventListener('touchend', up);
  window.addEventListener('keydown', function (e) {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') {
      if (VK.scene === 'title' || VK.scene === 'end') { if (VK.scene === 'end' && VK.endT < .4) return; VK.start(); }
      else if (VK.game.key) VK.game.key(e);
      if (e.key === ' ') e.preventDefault();
    }
  });
  VK.run = function (g) { VK.game = g; requestAnimationFrame(frame); };
})();
