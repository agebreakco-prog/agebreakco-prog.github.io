/* AgeBreak mini game kit: canvas letterbox, input, sound, storage, GameMonetize SDK hooks. */
(function () {
  const W = 540, H = 960;
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  let scale = 1, ox = 0, oy = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ww = window.innerWidth, wh = window.innerHeight;
    scale = Math.min(ww / W, wh / H);
    cv.width = Math.floor(ww * dpr); cv.height = Math.floor(wh * dpr);
    cv.style.width = ww + 'px'; cv.style.height = wh + 'px';
    ox = (ww - W * scale) / 2; oy = (wh - H * scale) / 2;
  }
  window.addEventListener('resize', resize); resize();

  const GM = window.GM = {
    W, H, ctx, paused: false, muted: false, t: 0,
    pointer: { x: 0, y: 0, down: false },
    keys: {}, handlers: {},
    on(n, f) { (this.handlers[n] = this.handlers[n] || []).push(f); },
    emit(n, a) { (this.handlers[n] || []).forEach(f => f(a)); },
  };
  function toLogical(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
  }
  cv.addEventListener('pointerdown', e => { const p = toLogical(e); GM.pointer = { ...p, down: true }; sx = p.x; sy = p.y; st = performance.now(); unlockAudio(); if (!GM.paused) GM.emit('down', p); });
  cv.addEventListener('pointermove', e => { const p = toLogical(e); GM.pointer.x = p.x; GM.pointer.y = p.y; if (!GM.paused) GM.emit('move', p); });
  window.addEventListener('pointerup', e => {
    const p = toLogical(e); GM.pointer.down = false; if (GM.paused) return; GM.emit('up', p);
    const dx = p.x - sx, dy = p.y - sy;
    if (Math.hypot(dx, dy) > 40 && performance.now() - st < 600) GM.emit('swipe', Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
  let sx = 0, sy = 0, st = 0;
  window.addEventListener('keydown', e => {
    GM.keys[e.key] = true; unlockAudio(); if (GM.paused) return;
    const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
    if (m[e.key]) { GM.emit('swipe', m[e.key]); e.preventDefault(); }
    if (e.key === ' ' || e.key === 'Enter') { GM.emit('down', { x: GM.pointer.x, y: GM.pointer.y, key: true }); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { GM.keys[e.key] = false; if (e.key === ' ' || e.key === 'Enter') GM.emit('up', { key: true }); });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  // audio
  let ac = null;
  function unlockAudio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ac && ac.state === 'suspended') ac.resume(); }
  GM.beep = function (f = 440, d = 0.1, type = 'sine', v = 0.15, slide = 0) {
    if (GM.muted || GM.paused || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, ac.currentTime);
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, ac.currentTime + d);
    g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
  };
  GM.sfx = {
    good: () => { GM.beep(660, .08, 'triangle'); setTimeout(() => GM.beep(990, .1, 'triangle'), 60); },
    bad: () => GM.beep(180, .25, 'sawtooth', .12, -80),
    tap: () => GM.beep(520, .05, 'square', .06),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => GM.beep(f, .15, 'triangle'), i * 90)),
  };

  // storage
  GM.load = (k, d) => { try { const v = localStorage.getItem('ab_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  GM.save = (k, v) => { try { localStorage.setItem('ab_' + k, JSON.stringify(v)); } catch (e) { } };

  // draw helpers
  GM.rr = function (x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  };
  GM.text = function (s, x, y, size = 32, color = '#fff', align = 'center', weight = '800') {
    ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, size / 8); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeText(s, x, y);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  GM.bg = function (c1, c2) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  GM.button = function (label, x, y, w = 260, h = 76, col = '#ff6fa5') {
    GM.rr(x - w / 2, y - h / 2 + 6, w, h, 22, 'rgba(0,0,0,.25)'); GM.rr(x - w / 2, y - h / 2, w, h, 22, col); GM.text(label, x, y, 34);
    return { x: x - w / 2, y: y - h / 2, w, h };
  };
  GM.hit = (b, p) => b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  GM.rand = (a, b) => a + Math.random() * (b - a);
  GM.ri = (a, b) => Math.floor(GM.rand(a, b + 1));

  // particles
  const parts = [];
  GM.burst = function (x, y, color, n = 14) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: GM.rand(-4, 4), vy: GM.rand(-6, 2), life: 1, color, r: GM.rand(3, 7) }); };
  function drawParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.vy += 0.25 * dt * 60; p.life -= dt * 1.4;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  // optional "watch an ad for a bonus" prompt: GM.offer({title, sub, yes, no, onYes, onNo})
  GM.offerState = null;
  GM.offer = function (o) { GM.offerState = o; };
  GM.on('down', p => {
    const o = GM.offerState; if (!o || p.consumed) return; p.consumed = true;
    if (!p.key && GM.hit(o.yb, p)) { GM.offerState = null; GM.rewarded(o.onYes); }
    else if (p.key || GM.hit(o.nb, p)) { GM.offerState = null; if (o.onNo) o.onNo(); }
  });
  function drawOffer() {
    const o = GM.offerState; if (!o) return;
    ctx.fillStyle = 'rgba(20,10,40,.7)'; ctx.fillRect(0, 0, W, H);
    GM.rr(50, 250, W - 100, 440, 34, 'rgba(255,255,255,.14)', 'rgba(255,255,255,.6)');
    GM.text(o.title || 'Bonus?', W / 2, 330, 44);
    if (o.sub) GM.text(o.sub, W / 2, 400, 26, '#ffe9f3', 'center', '600');
    o.yb = GM.button(o.yes || 'Watch ad', W / 2, 500, 330, 80, '#3fbf7f');
    o.nb = GM.button(o.no || 'No thanks', W / 2, 610, 260, 66, 'rgba(255,255,255,.25)');
  }

  // mute button (top-right)
  const muteBtn = { x: W - 70, y: 14, w: 56, h: 56 };
  GM.on('down', p => { if (!p.key && GM.hit(muteBtn, p)) { GM.muted = !GM.muted; GM.save('muted', GM.muted); p.consumed = true; } });
  GM.muted = GM.load('muted', false);
  function drawMute() {
    GM.rr(muteBtn.x, muteBtn.y, 56, 56, 16, 'rgba(90,60,130,.35)');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(W - 58, 34); ctx.lineTo(W - 50, 34); ctx.lineTo(W - 40, 24); ctx.lineTo(W - 40, 60); ctx.lineTo(W - 50, 50); ctx.lineTo(W - 58, 50); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    if (GM.muted) { ctx.beginPath(); ctx.moveTo(W - 34, 32); ctx.lineTo(W - 22, 52); ctx.moveTo(W - 22, 32); ctx.lineTo(W - 34, 52); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(W - 38, 42, 10, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(W - 38, 42, 18, -0.9, 0.9); ctx.stroke(); }
  }

  // rewarded ad: standalone/no-SDK fallback grants the bonus at once; ad builds override this
  GM.rewarded = function (cb) { if (cb) cb(); };

  // GameMonetize SDK (game id injected at build time)
  GM.ad = function () {
    try { if (typeof sdk !== 'undefined' && sdk.showBanner !== undefined) sdk.showBanner(); } catch (e) { }
  };
  window.SDK_OPTIONS = {
    gameId: window.GM_GAME_ID || 'your_game_id_here',
    onEvent: function (a) {
      if (a.name === 'SDK_GAME_PAUSE') { GM.paused = true; if (ac) ac.suspend(); }
      else if (a.name === 'SDK_GAME_START') { GM.paused = false; if (ac) ac.resume(); last = performance.now(); }
    }
  };

  // main loop
  let last = performance.now();
  GM.start = function (game) {
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!GM.paused) { GM.t += dt; game.update(dt); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#111'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      game.draw(); drawParts(GM.paused ? 0 : dt); drawOffer(); drawMute(); ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  // shared menu / game-over flow. game must expose reset(), and set GM.score.
  GM.flow = function (opts) {
    const st = { scene: 'menu', best: GM.load(opts.id + '_best', 0), btn: null };
    GM.state = st;
    if (location.hash === '#demo') setTimeout(() => { st.scene = 'play'; opts.reset(); }, 0);
    if (location.hash === '#demo2') setTimeout(() => { st.scene = 'play'; opts.reset(); if (opts.demo) opts.demo(); }, 0);
    GM.on('down', p => {
      if (p.consumed) return;
      if (st.scene === 'menu' || st.scene === 'over') {
        if (p.key || GM.hit(st.btn, p)) { if (st.scene === 'over') GM.ad(); st.scene = 'play'; opts.reset(); GM.sfx.tap(); }
        p.consumed = true;
      }
    });
    GM.gameOver = function (score) {
      st.scene = 'over'; st.last = score;
      if (score > st.best) { st.best = score; GM.save(opts.id + '_best', score); st.newBest = true; } else st.newBest = false;
    };
    GM.drawOverlay = function () {
      if (st.scene === 'play') return;
      ctx.fillStyle = 'rgba(20,10,40,.55)'; ctx.fillRect(0, 0, W, H);
      if (st.scene === 'menu') {
        GM.text(opts.title, W / 2, 300, opts.titleSize || 58, '#fff');
        (opts.help || []).forEach((l, i) => GM.text(l, W / 2, 400 + i * 40, 24, '#ffe9f3', 'center', '600'));
        st.btn = GM.button('PLAY', W / 2, 620);
        if (st.best) GM.text('Best: ' + st.best, W / 2, 720, 28, '#ffd86b');
      } else {
        GM.text(opts.overTitle || 'Game Over', W / 2, 300, 56);
        GM.text('Score: ' + st.last, W / 2, 400, 40, '#fff');
        GM.text(st.newBest ? 'New best!' : 'Best: ' + st.best, W / 2, 460, 30, '#ffd86b');
        st.btn = GM.button('PLAY AGAIN', W / 2, 620, 300);
      }
    };
    return st;
  };
})();
