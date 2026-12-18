/* Deep game kit: title, level select, tutorial, settings, pause, summary, tweens, particles, saved progress.
   Fully offline: no network calls, no ad SDKs. */
(function () {
  'use strict';
  const W = 540, H = 960;
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  let scale = 1, ox = 0, oy = 0, dpr = 1, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); vw = window.innerWidth; vh = window.innerHeight;
    scale = Math.min(vw / W, vh / H); cv.width = Math.floor(vw * dpr); cv.height = Math.floor(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; ox = (vw - W * scale) / 2; oy = (vh - H * scale) / 2;
  }
  window.addEventListener('resize', resize); resize();

  const K = window.K = { W, H, ctx, t: 0, scene: 'title', level: 0, pointer: { x: 0, y: 0, down: false }, keys: {}, cfg: null, paused: false, errors: [] };
  window.addEventListener('error', e => K.errors.push(String(e.message)));

  // ---------- helpers
  K.rand = (a, b) => a + Math.random() * (b - a);
  K.ri = (a, b) => Math.floor(K.rand(a, b + 1));
  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.hit = (b, p) => b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  const ease = {
    lin: t => t, out: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  };
  // ---------- storage
  let S, mem = null;
  const defaults = () => ({ best: {}, stars: {}, unlocked: 1, sound: true, music: true, shake: true, fx: true, seen: false, stats: { plays: 0, wins: 0, total: 0, time: 0 } });
  function loadSave() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem('abd_' + K.cfg.id)); } catch (e) { raw = mem; }
    S = Object.assign(defaults(), raw || {}); S.stats = Object.assign(defaults().stats, S.stats || {});
  }
  function save() { mem = S; try { localStorage.setItem('abd_' + K.cfg.id, JSON.stringify(S)); } catch (e) { } }
  K.save = () => S;
  K.totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);

  // ---------- tweens
  const tweens = [];
  K.tween = function (o, to, dur, e, cb, delay) {
    const from = {}; for (const k in to) from[k] = o[k];
    tweens.push({ o, from, to, dur, e: ease[e || 'out'], cb, t: -(delay || 0) });
  };
  function stepTweens(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i]; tw.t += dt; if (tw.t < 0) continue;
      const k = Math.min(1, tw.t / tw.dur), v = tw.e(k);
      for (const p in tw.to) tw.o[p] = tw.from[p] + (tw.to[p] - tw.from[p]) * v;
      if (k >= 1) { tweens.splice(i, 1); if (tw.cb) tw.cb(); }
    }
  }
  // ---------- particles, floating text, shake
  const parts = [], pops = [], snow = [];
  for (let i = 0; i < 70; i++) snow.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6, s: .02 + Math.random() * .05, p: Math.random() * 7 });
  let shakeMag = 0;
  K.shake = m => { if (S && S.shake) shakeMag = Math.max(shakeMag, m); };
  K.burst = function (x, y, color, n = 14, o = {}) {
    if (S && !S.fx) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = K.rand(1, o.speed || 6);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 2), g: o.g == null ? .22 : o.g, life: 1, decay: K.rand(1, 1.8), color: Array.isArray(color) ? color[K.ri(0, color.length - 1)] : color, r: K.rand(3, o.size || 7), shape: o.shape || (i % 3 === 0 ? 'star' : 'dot'), rot: Math.random() * 6, vr: K.rand(-.2, .2) });
    }
  };
  K.pop = (text, x, y, color = '#fff', size = 34) => pops.push({ text, x, y, color, size, life: 1 });
  function star(c, x, y, r, rot) {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
  }
  K.starPath = star;
  function stepFx(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.vy += p.g * dt * 60; p.rot += p.vr; p.life -= dt * p.decay; if (p.life <= 0) parts.splice(i, 1); }
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.y -= 38 * dt; p.life -= dt * 1.1; if (p.life <= 0) pops.splice(i, 1); }
    shakeMag *= Math.pow(.02, dt);
  }
  function drawFx() {
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
      if (p.shape === 'star') { star(ctx, p.x, p.y, p.r * 1.6, p.rot); ctx.fill(); } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.max(.3, p.life), 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (const p of pops) {
      ctx.globalAlpha = Math.min(1, p.life * 1.6); const s = p.size * (1 + (1 - p.life) * .15);
      K.text(p.text, p.x, p.y, s, p.color);
    }
    ctx.globalAlpha = 1;
  }
  // ---------- drawing helpers
  K.rr = function (x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.stroke(); }
  };
  K.text = function (s, x, y, size = 32, color = '#fff', align = 'center', weight = '800') {
    ctx.font = `${weight} ${size}px "Trebuchet MS","Segoe UI",sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeText(s, x, y);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  K.bg = function () { const t = K.cfg.theme, g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t[0]); g.addColorStop(1, t[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  K.stars = function (x, y, n, of, size, anim) {
    for (let i = 0; i < of; i++) {
      const sx = x + (i - (of - 1) / 2) * size * 1.15, on = i < n; let k = 1;
      if (anim) k = K.clamp(anim[i] == null ? 0 : anim[i], 0, 1.2);
      star(ctx, sx, y, size * .55 * (on ? Math.max(.01, k) : 1), 0);
      ctx.fillStyle = on ? '#ffd23f' : 'rgba(0,0,0,.28)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = on ? '#b7791f' : 'rgba(255,255,255,.35)'; ctx.stroke();
    }
  };
  // buttons (immediate mode)
  let btnsNext = [], btnsCur = [], pressed = null;
  K.button = function (label, x, y, w, h, color, fn, o = {}) {
    const b = { x: x - w / 2, y: y - h / 2, w, h, fn, label, disabled: o.disabled, primary: o.primary };
    const hov = !b.disabled && K.hit(b, K.pointer) && !('ontouchstart' in window), pr = pressed === label;
    const s = pr ? .94 : hov ? 1.04 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    K.rr(-w / 2, -h / 2 + 6, w, h, h * .3, 'rgba(0,0,0,.28)');
    K.rr(-w / 2, -h / 2, w, h, h * .3, b.disabled ? '#7b7b8c' : color);
    K.rr(-w / 2 + 6, -h / 2 + 5, w - 12, h * .32, h * .15, 'rgba(255,255,255,.22)');
    K.text(label, 0, 2, o.size || Math.min(34, h * .46), b.disabled ? '#c8c8d4' : '#fff'); ctx.restore();
    btnsNext.push(b); return b;
  };
  K.area = (x, y, w, h, fn) => btnsNext.push({ x, y, w, h, fn });
  K.sound = (n) => { if (S.sound) K.sfx[n] && K.sfx[n](); };

  // ---------- audio
  let ac = null;
  function unlock() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); startMusic(); } catch (e) { } } if (ac && ac.state === 'suspended') ac.resume(); }
  K.beep = function (f = 440, d = .1, type = 'sine', v = .13, slide = 0, delay = 0) {
    if (!ac || !S || !S.sound) return;
    const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, t0 + d);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d);
  };
  K.sfx = {
    tap: () => K.beep(520, .05, 'square', .05), good: () => { K.beep(660, .08, 'triangle'); K.beep(990, .1, 'triangle', .13, 0, .06); },
    bad: () => K.beep(180, .25, 'sawtooth', .1, -80), pop: () => K.beep(300, .09, 'sine', .15, 500),
    win: () => [523, 659, 784, 1047].forEach((f, i) => K.beep(f, .16, 'triangle', .13, 0, i * .09)),
    coin: () => { K.beep(880, .07, 'square', .06); K.beep(1320, .12, 'square', .06, 0, .06); }
  };
  const NOTES = [262, 294, 330, 392, 440, 523, 440, 392, 330, 294, 262, 196, 262, 330, 392, 330];
  let ni = 0;
  function startMusic() {
    (function tick() {
      if (ac && S && S.music && S.sound && K.scene !== 'pause' && !K.paused && document.visibilityState === 'visible') {
        const f = NOTES[ni++ % NOTES.length]; K.beep(f, .5, 'sine', .035);
        if (ni % 4 === 1) K.beep(f / 2, .9, 'triangle', .03);
      }
      setTimeout(tick, 420);
    })();
  }

  // ---------- scene control
  const trans = { a: 0 };
  K.go = function (scene, fn) {
    K.tween(trans, { a: 1 }, .16, 'lin', () => { K.scene = scene; if (fn) fn(); K.tween(trans, { a: 0 }, .22, 'lin'); });
  };
  K.startLevel = function (i) {
    K.level = i; K.runTime = 0; K.over = false; K.go('play', () => { K.paused = false; K.cfg.start(i); });
  };
  K.restart = () => { K.startLevel(K.level); };
  K.end = function (won, r) {
    if (K.over) return; K.over = true;
    const i = K.level, st = S.stats; st.plays++; if (won) st.wins++; st.total += r.score || 0; st.time += K.runTime;
    const prevBest = S.best[i] || 0; r.newBest = (r.score || 0) > prevBest;
    if (r.newBest) S.best[i] = r.score; if (won) { S.stars[i] = Math.max(S.stars[i] || 0, r.stars || 0); S.unlocked = Math.max(S.unlocked, Math.min(K.cfg.levels.length, i + 2)); }
    save(); r.won = won; r.prevBest = prevBest;
    K.sum = { r, shown: [0, 0, 0], score: 0, appear: 0 };
    setTimeout(() => K.go('summary', () => {
      const s = K.sum; K.tween(s, { score: r.score || 0 }, 1, 'out'); K.tween(s, { appear: 1 }, .5, 'back');
      if (won) { K.sound('win'); for (let n = 0; n < (r.stars || 0); n++) K.tween(s.shown, { [n]: 1 }, .45, 'back', () => { K.sfx.coin && K.sound('coin'); K.burst(W / 2 + (n - 1) * 78, 330, ['#ffd23f', '#fff', '#ff9f68'], 18, { speed: 7 }); }, .5 + n * .45); }
      else K.sound('bad');
    }), won ? 650 : 450);
  };
  K.pause = function () { if (K.scene === 'play' && !K.over) { K.scene = 'pause'; K.paused = true; } };

  // ---------- scenes
  const A = { titleBob: 0, tutPage: 0, tutAfter: 'levels', confirm: 0 };
  function sceneTitle() {
    const c = K.cfg; const bob = Math.sin(K.t * 2) * 8;
    if (c.hero) c.hero(ctx, W / 2, 330 + bob, K.t);
    const sc = 1 + Math.sin(K.t * 3) * .02; ctx.save(); ctx.translate(W / 2, 520); ctx.scale(sc, sc);
    K.text(c.title, 0, 0, c.titleSize || 66, '#fff'); ctx.restore();
    if (K.logo && K.logo.complete && K.logo.naturalWidth) { const lw = Math.min(200, K.logo.naturalWidth), lh = lw * K.logo.naturalHeight / K.logo.naturalWidth, mh = Math.min(lh, 90), mw = mh * lw / lh; ctx.drawImage(K.logo, W / 2 - mw / 2, 60, mw, mh); }
    { let fs = 24; ctx.font = `600 ${fs}px sans-serif`; while (ctx.measureText(c.tagline).width > 480 && fs > 14) { fs--; ctx.font = `600 ${fs}px sans-serif`; } K.text(c.tagline, W / 2, 585, fs, '#ffe9f3', 'center', '600'); }
    K.button('PLAY', W / 2, 680, 300, 84, c.accent, () => { K.sound('tap'); if (!S.seen) { A.tutPage = 0; A.tutAfter = 'levels'; K.go('tutorial'); } else K.go('levels'); }, { primary: true, size: 40 });
    K.button('How to play', W / 2 - 100, 780, 190, 62, '#5b7fe0', () => { K.sound('tap'); A.tutPage = 0; A.tutAfter = 'title'; K.go('tutorial'); }, { size: 24 });
    K.button('Settings', W / 2 + 100, 780, 190, 62, '#8b6bd0', () => { K.sound('tap'); K.settingsFrom = 'title'; K.go('settings'); }, { size: 24 });
    const n = c.levels.length * 3;
    K.text('Stars ' + K.totalStars() + ' / ' + n, W / 2, 860, 26, '#ffd23f');
    if (S.stats.plays) K.text('Runs played ' + S.stats.plays + '   Wins ' + S.stats.wins, W / 2, 900, 20, '#ffffffcc', 'center', '600');
  }
  function sceneLevels() {
    const c = K.cfg; K.text('Choose a level', W / 2, 110, 46, '#fff');
    K.text('Stars ' + K.totalStars() + ' / ' + c.levels.length * 3, W / 2, 158, 24, '#ffd23f');
    const cardH = 112, gap = 124, y0 = 200;
    c.levels.forEach((lv, i) => {
      const y = y0 + i * gap, unlocked = i < S.unlocked, x = 30, w = W - 60;
      K.rr(x, y, w, cardH, 22, unlocked ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.25)', unlocked ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.2)', 3);
      K.rr(x + 14, y + 14, 84, 84, 18, unlocked ? c.accent : '#6b6b80'); K.text(unlocked ? String(i + 1) : 'x', x + 56, y + 58, 46);
      K.text(lv.name, x + 116, y + 34, 30, unlocked ? '#fff' : '#bbb', 'left');
      K.text(lv.desc, x + 116, y + 66, 18, unlocked ? '#ffe9f3' : '#999', 'left', '600');
      if (unlocked) {
        K.stars(x + w - 80, y + 40, S.stars[i] || 0, 3, 28);
        K.text(S.best[i] ? 'Best ' + S.best[i] : 'New', x + w - 24, y + 84, 20, '#ffd23f', 'right', '700');
        K.area(x, y, w, cardH, () => { K.sound('tap'); K.startLevel(i); });
      } else K.text('Win level ' + i + ' to unlock', x + 116, y + 92, 16, '#bbb', 'left', '600');
    });
    K.button('Back', W / 2, 900, 200, 62, '#6b6b9c', () => { K.sound('tap'); K.go('title'); }, { size: 26 });
  }
  function sceneTutorial() {
    const pages = K.cfg.tutorial, p = pages[A.tutPage]; K.text('How to play', W / 2, 100, 46);
    K.rr(34, 160, W - 68, 560, 28, 'rgba(255,255,255,.18)', 'rgba(255,255,255,.55)');
    K.text(p.title, W / 2, 215, 34, '#ffd23f');
    if (p.draw) { ctx.save(); ctx.beginPath(); ctx.rect(50, 250, W - 100, 230); ctx.clip(); p.draw(ctx, W / 2, 365, K.t); ctx.restore(); }
    p.lines.forEach((l, i) => K.text(l, W / 2, 520 + i * 40, 24, '#fff', 'center', '600'));
    for (let i = 0; i < pages.length; i++) { ctx.fillStyle = i === A.tutPage ? '#ffd23f' : 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(W / 2 + (i - (pages.length - 1) / 2) * 26, 690, 7, 0, 7); ctx.fill(); }
    const last = A.tutPage === pages.length - 1;
    if (A.tutPage > 0) K.button('Back', 130, 820, 190, 70, '#6b6b9c', () => { K.sound('tap'); A.tutPage--; }, { size: 28 });
    K.button(last ? "Let's go" : 'Next', A.tutPage > 0 ? 400 : W / 2, 820, 210, 76, K.cfg.accent, () => {
      K.sound('tap'); if (last) { S.seen = true; save(); K.go(A.tutAfter); } else A.tutPage++;
    }, { primary: true, size: 32 });
    K.button('Skip', W / 2, 910, 140, 46, 'rgba(0,0,0,.3)', () => { S.seen = true; save(); K.go(A.tutAfter); }, { size: 20 });
  }
  function toggle(label, key, y) {
    K.rr(34, y - 38, W - 68, 76, 20, 'rgba(255,255,255,.18)'); K.text(label, 62, y, 28, '#fff', 'left');
    const on = S[key]; K.rr(W - 160, y - 20, 100, 40, 20, on ? '#3fbf7f' : '#6b6b80'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(on ? W - 80 : W - 140, y, 16, 0, 7); ctx.fill();
    K.area(34, y - 38, W - 68, 76, () => { S[key] = !S[key]; save(); if (S.sound) K.beep(600, .06, 'square', .06); });
  }
  function sceneSettings() {
    K.text('Settings', W / 2, 110, 48);
    toggle('Sound effects', 'sound', 250); toggle('Music', 'music', 350); toggle('Screen shake', 'shake', 450); toggle('Particle effects', 'fx', 550);
    const st = S.stats; K.text('Runs ' + st.plays + '  Wins ' + st.wins + '  Total score ' + st.total, W / 2, 640, 20, '#ffffffcc', 'center', '600');
    K.text('Time played ' + Math.round(st.time / 60) + ' min', W / 2, 672, 20, '#ffffffcc', 'center', '600');
    const conf = K.t < A.confirm;
    K.button(conf ? 'Tap again to erase' : 'Reset progress', W / 2, 750, 340, 66, conf ? '#c0392b' : '#8a5a7a', () => {
      if (conf) { const seen = S.seen; S = defaults(); S.seen = seen; save(); A.confirm = 0; } else A.confirm = K.t + 3;
    }, { size: 26 });
    K.button('Back', W / 2, 860, 220, 70, K.cfg.accent, () => { K.sound('tap'); K.go(K.settingsFrom || 'title'); }, { primary: true, size: 30 });
  }
  function scenePause() {
    ctx.fillStyle = 'rgba(10,5,30,.62)'; ctx.fillRect(0, 0, W, H); K.text('Paused', W / 2, 270, 60);
    K.button('Resume', W / 2, 400, 320, 80, K.cfg.accent, () => { K.scene = 'play'; K.paused = false; }, { primary: true, size: 36 });
    K.button('Restart level', W / 2, 510, 320, 70, '#5b7fe0', () => K.restart(), { size: 28 });
    K.button(S.sound ? 'Sound: ON' : 'Sound: OFF', W / 2, 610, 320, 70, '#8b6bd0', () => { S.sound = !S.sound; save(); }, { size: 28 });
    K.button('Level select', W / 2, 710, 320, 70, '#6b6b9c', () => { K.go('levels', () => { K.paused = false; }); }, { size: 28 });
  }
  function sceneSummary() {
    const s = K.sum, r = s.r, c = K.cfg; ctx.fillStyle = 'rgba(10,5,30,.5)'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(.85 + .15 * Math.min(1, s.appear), .85 + .15 * Math.min(1, s.appear)); ctx.translate(-W / 2, -H / 2);
    K.rr(30, 120, W - 60, 740, 32, 'rgba(25,15,60,.82)', 'rgba(255,255,255,.6)', 4);
    K.text(r.won ? (r.title || 'Level Complete!') : (r.title || 'Run Over'), W / 2, 190, 44, r.won ? '#ffd23f' : '#ff9fb2');
    K.text(c.levels[K.level].name, W / 2, 238, 24, '#ffe9f3', 'center', '600');
    if (r.won) K.stars(W / 2, 330, r.stars || 0, 3, 64, s.shown); else K.text('Try a different approach!', W / 2, 330, 24, '#fff', 'center', '600');
    K.text(String(Math.round(s.score)), W / 2, 440, 76, '#fff'); K.text('SCORE', W / 2, 490, 20, '#ffffffaa');
    if (r.newBest) K.text('New best!', W / 2, 530, 30, '#ffd23f'); else K.text('Best ' + (S.best[K.level] || 0), W / 2, 530, 24, '#ffd23f', 'center', '700');
    (r.lines || []).slice(0, 5).forEach((l, i) => K.text(l, W / 2, 590 + i * 34, 22, '#fff', 'center', '600'));
    ctx.restore();
    const B = window.BRAND;
    if (B && B.code) { const lab = (B.cta || 'Your reward') + ': ' + B.code; K.button(lab, W / 2, 905, 440, 60, '#ffd23f', () => { if (B.link) window.open(B.link, '_blank'); }, { size: 24, primary: true }); }
    const hasNext = r.won && K.level + 1 < c.levels.length;
    if (hasNext) { K.button('Next level', W / 2, 740, 330, 76, c.accent, () => K.startLevel(K.level + 1), { primary: true, size: 32 }); K.button('Retry', W / 2 - 100, 820, 180, 56, '#5b7fe0', () => K.restart(), { size: 24 }); K.button('Menu', W / 2 + 100, 820, 180, 56, '#6b6b9c', () => K.go('levels'), { size: 24 }); }
    else { K.button(r.won ? 'Play again' : 'Try again', W / 2, 740, 330, 76, c.accent, () => K.restart(), { primary: true, size: 32 }); K.button('Level select', W / 2, 820, 260, 56, '#6b6b9c', () => K.go('levels'), { size: 24 }); }
  }
  function playChrome() {
    K.button('II', 46, 46, 56, 56, 'rgba(255,255,255,.3)', () => K.pause(), { size: 24 });
    K.button(S.sound ? 'On' : 'Off', W - 46, 46, 56, 56, 'rgba(255,255,255,.3)', () => { S.sound = !S.sound; save(); }, { size: 20 });
  }

  // ---------- input
  function logical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale }; }
  let sx = 0, sy = 0, stm = 0;
  function gameInput(n, p) { if (K.scene === 'play' && !K.over && !K.paused && K.cfg.input) K.cfg.input(n, p); }
  cv.addEventListener('pointerdown', e => {
    const p = logical(e); K.pointer = { x: p.x, y: p.y, down: true }; sx = p.x; sy = p.y; stm = performance.now(); unlock();
    if (trans.a > .5) return;
    for (let i = btnsCur.length - 1; i >= 0; i--) { const b = btnsCur[i]; if (!b.disabled && K.hit(b, p)) { pressed = b.label; setTimeout(() => { pressed = null; }, 120); b.fn(); return; } }
    gameInput('down', p);
  });
  cv.addEventListener('pointermove', e => { const p = logical(e); K.pointer.x = p.x; K.pointer.y = p.y; gameInput('move', p); });
  window.addEventListener('pointerup', e => {
    const p = logical(e); K.pointer.down = false; gameInput('up', p);
    if (Math.hypot(p.x - sx, p.y - sy) > 40 && performance.now() - stm < 600) gameInput('swipe', Math.abs(p.x - sx) > Math.abs(p.y - sy) ? (p.x > sx ? 'right' : 'left') : (p.y > sy ? 'down' : 'up'));
  });
  window.addEventListener('keydown', e => {
    K.keys[e.key] = true; unlock();
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (K.scene === 'play') K.pause(); else if (K.scene === 'pause') { K.scene = 'play'; K.paused = false; } else if (K.scene === 'levels' || K.scene === 'settings') K.go('title'); return; }
    if (K.scene === 'play') {
      const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
      if (m[e.key]) { gameInput('swipe', m[e.key]); e.preventDefault(); }
      if (e.key === ' ' || e.key === 'Enter') { gameInput('down', { x: K.pointer.x, y: K.pointer.y, key: true }); e.preventDefault(); }
    } else if (e.key === 'Enter' || e.key === ' ') { const b = btnsCur.find(b => b.primary); if (b) { b.fn(); e.preventDefault(); } }
  });
  window.addEventListener('keyup', e => { K.keys[e.key] = false; if (K.scene === 'play' && (e.key === ' ' || e.key === 'Enter')) gameInput('up', { key: true }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) K.pause(); });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- main loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; K.t += dt;
    stepTweens(dt); stepFx(dt);
    if (K.scene === 'play' && !K.paused && !K.over) { K.runTime += dt; K.cfg.update(dt); } else if (K.scene === 'play' && K.over && K.cfg.idle) K.cfg.idle(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const th = K.cfg.theme, g = ctx.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, th[0]); g.addColorStop(1, th[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const f of snow) { f.y += f.s * dt; if (f.y > 1) f.y = 0; ctx.beginPath(); ctx.arc(((f.x + Math.sin(K.t * .6 + f.p) * .01) % 1) * vw, f.y * vh, f.r, 0, 7); ctx.fill(); }
    const sh = shakeMag > .3 ? shakeMag : 0;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, (ox + (sh ? K.rand(-sh, sh) : 0)) * dpr, (oy + (sh ? K.rand(-sh, sh) : 0)) * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    const sc = K.scene;
    if (sc === 'play' || sc === 'pause' || (sc === 'summary')) { K.cfg.draw(); }
    else { K.bg(); const t = K.t; for (let i = 0; i < 24; i++) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc((i * 83 + t * 18 * (1 + i % 3)) % W, (i * 131 + t * 30) % H, 2 + i % 3, 0, 7); ctx.fill(); } }
    if (sc === 'title') sceneTitle(); else if (sc === 'levels') sceneLevels(); else if (sc === 'tutorial') sceneTutorial(); else if (sc === 'settings') sceneSettings();
    else if (sc === 'play') playChrome(); else if (sc === 'pause') scenePause(); else if (sc === 'summary') sceneSummary();
    drawFx();
    if (trans.a > 0) { ctx.fillStyle = 'rgba(15,8,35,' + trans.a + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    btnsCur = btnsNext; btnsNext = [];
    requestAnimationFrame(frame);
  }
  K.init = function (cfg) {
    K.cfg = cfg; loadSave(); document.title = cfg.title; if (window.BRAND && window.BRAND.logo) { K.logo = new Image(); K.logo.crossOrigin = 'anonymous'; K.logo.src = window.BRAND.logo; } K.settingsFrom = 'title';
    if (location.hash.indexOf('#debug') === 0) K.debug = true;
    requestAnimationFrame(frame);
  };
  K.gameInput = gameInput;
})();
