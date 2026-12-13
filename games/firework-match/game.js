// Firework Match: New Year's Eve rhythm game. Tap the lane when the rocket reaches the glowing ring.
const { W, H, ctx } = K;
const COLORS = ['#ff5d73', '#ffd23f', '#4fd1ff', '#7dff9a'], NOTE = [523, 659, 784, 988];
const LV = [{ lanes: 3, bpm: 84, n: 24, dens: .55 }, { lanes: 4, bpm: 96, n: 32, dens: .6 }, { lanes: 4, bpm: 108, n: 40, dens: .68 }, { lanes: 4, bpm: 120, n: 48, dens: .72 }, { lanes: 4, bpm: 132, n: 60, dens: .8 }];
const RING = 270, BASE = H - 190, LEAD = 1.7;
let notes, lanes, t, health, score, combo, maxCombo, perfect, good, miss, spawned, flashes, total, endAt, stars;
function pattern(l) {
  const cfg = LV[l], beat = 60 / cfg.bpm, out = []; let tm = 2.2, last = -1;
  for (let i = 0; i < cfg.n; i++) {
    let ln = K.ri(0, cfg.lanes - 1); if (ln === last && Math.random() < .6) ln = (ln + 1) % cfg.lanes; last = ln;
    out.push({ t: tm, lane: ln, state: 0, y: BASE });
    if (l >= 2 && Math.random() < .18 && i < cfg.n - 1) { const l2 = (ln + K.ri(1, cfg.lanes - 1)) % cfg.lanes; out.push({ t: tm, lane: l2, state: 0, y: BASE }); i++; }
    tm += beat * (Math.random() < cfg.dens ? 1 : 2);
  }
  return out;
}
function laneX(i) { return (i + .5) * (W / lanes); }
function judge(nt, d) {
  const ad = Math.abs(d), pf = ad < .075;
  nt.state = pf ? 1 : 2; if (pf) { perfect++; health = Math.min(100, health + 2); } else { good++; health = Math.min(100, health + 1); }
  combo++; maxCombo = Math.max(maxCombo, combo); score += (pf ? 100 : 60) * (1 + Math.min(combo, 40) / 10) | 0;
  const x = laneX(nt.lane), c = COLORS[nt.lane];
  K.burst(x, RING, [c, '#fff', '#ffd23f'], pf ? 34 : 20, { speed: 8, shape: 'star', g: .12 }); K.burst(x, RING, c, 12, { speed: 4 });
  K.pop(pf ? 'PERFECT' : 'Good', x, RING + 70, pf ? '#ffd23f' : '#fff', 26); K.shake(pf ? 2 : 1); K.beep(NOTE[nt.lane], .3, 'triangle', .12); K.beep(NOTE[nt.lane] * 2, .15, 'sine', .05, 0, .02);
  flashes.push({ x, life: 1, c });
}
function doMiss(nt) { nt.state = 3; miss++; combo = 0; health -= 12; K.sound('bad'); K.pop('Miss', laneX(nt.lane), RING + 70, '#ff9fb2', 24); K.shake(3); }
function tap(lane) {
  let best = null; for (const nt of notes) if (nt.lane === lane && nt.state === 0 && Math.abs(nt.t - t) < .24 && (!best || nt.t < best.t)) best = nt;
  if (best) judge(best, best.t - t); else { flashes.push({ x: laneX(lane), life: .5, c: '#fff' }); K.beep(200, .04, 'square', .03); }
}
window.addEventListener('keydown', e => {
  if (K.scene !== 'play' || K.paused || K.over || !lanes) return;
  const map = { '1': 0, '2': 1, '3': 2, '4': 3, d: 0, f: 1, j: 2, k: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }; const i = map[e.key];
  if (i != null && i < lanes && !e.repeat) tap(i);
});
function finish(win) {
  const acc = (perfect + good * .6) / total; stars = acc >= .93 ? 3 : acc >= .8 ? 2 : 1;
  K.end(win, { score, stars: win ? stars : 0, title: win ? 'Happy New Year!' : 'The show fizzled', lines: ['Perfect ' + perfect + '   Good ' + good + '   Miss ' + miss, 'Best combo ' + maxCombo, 'Accuracy ' + Math.round(acc * 100) + '%'] });
}
K.init({
  id: 'fireworkmatch', title: 'Firework Match', tagline: 'Launch the New Year show in perfect time', accent: '#e8458b', theme: ['#080b2b', '#2b1757'],
  levels: [{ name: 'Warm-up Sparks', desc: '3 lanes, slow tempo' }, { name: 'Midnight Countdown', desc: '4 lanes, steady beat' }, { name: 'Harbour Show', desc: 'Faster, with double rockets' }, { name: 'Grand Finale', desc: 'Quick rockets, stay sharp' }, { name: 'Sky Storm', desc: 'The longest, fastest show' }],
  tutorial: [
    { title: 'Rockets rise', lines: ['Coloured rockets fly up the lanes.', 'Each lane has its own colour and note.', 'Watch the glowing ring near the top.'], draw: (c, x, y, t) => { for (let i = 0; i < 3; i++) { const yy = y + 80 - ((t * .8 + i * .33) % 1) * 160; c.fillStyle = COLORS[i]; c.beginPath(); c.arc(x - 100 + i * 100, yy, 14, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x - 100 + i * 100, y - 60, 22, 0, 7); c.stroke(); } } },
    { title: 'Tap in time', lines: ['Tap the lane as the rocket meets the ring.', 'Keys: D F J K or arrow keys also work.', 'Close to the ring = PERFECT.'] },
    { title: 'Keep the crowd happy', lines: ['Misses drain the crowd meter.', 'Combos multiply your score.', 'Hit 93% accuracy for three stars.'] }],
  hero: (c, x, y, t) => { for (let i = 0; i < 3; i++) { const k = (t * .7 + i * .33) % 1, bx = x - 110 + i * 110, by = y - 60 + (i % 2) * 40; if (k < .5) { c.fillStyle = COLORS[i]; c.beginPath(); c.arc(bx, by + 140 - k * 280, 9, 0, 7); c.fill(); } else { const r = (k - .5) * 220; c.strokeStyle = COLORS[i]; c.lineWidth = 4; for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(bx + Math.cos(a * .5236) * r * .5, by + Math.sin(a * .5236) * r * .5); c.lineTo(bx + Math.cos(a * .5236) * r, by + Math.sin(a * .5236) * r); c.stroke(); } } } },
  start(l) { lanes = LV[l].lanes; notes = pattern(l); total = notes.length; t = 0; health = 100; score = 0; combo = 0; maxCombo = 0; perfect = good = miss = 0; flashes = []; endAt = notes[notes.length - 1].t + .6; },
  input(nn, p) {
    if (nn === 'down' && !p.key && p.y > RING - 60) tap(Math.min(lanes - 1, Math.max(0, Math.floor(p.x / (W / lanes)))));
  },
  update(dt) {
    t += dt; const speed = (BASE - RING) / LEAD;
    for (const nt of notes) {
      if (nt.state === 0) { nt.y = RING + (nt.t - t) * speed; if (t - nt.t > .17) doMiss(nt); }
    }
    for (const f of flashes) f.life -= dt * 3; flashes = flashes.filter(f => f.life > 0);
    if (health <= 0) { health = 0; finish(false); } else if (t > endAt) finish(true);
  },
  idle() { },
  draw() {
    K.bg(); // skyline
    ctx.fillStyle = 'rgba(8,6,30,.8)'; for (let i = 0; i < 12; i++) { const bh = 70 + (i * 53) % 90; ctx.fillRect(i * 46, H - 190 - bh + 120, 40, bh + 80); }
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(W - 60, 125, 24, 0, 7); ctx.fill(); ctx.fillStyle = '#2b1757'; ctx.beginPath(); ctx.arc(W - 50, 120, 22, 0, 7); ctx.fill();
    for (let i = 0; i < lanes; i++) {
      const x = laneX(i), w = W / lanes; ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(i * w + 4, RING - 50, w - 8, BASE - RING + 130);
      ctx.strokeStyle = COLORS[i]; ctx.globalAlpha = .45 + .25 * Math.sin(K.t * 5 + i); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, RING, 30, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      K.rr(x - 50, H - 90, 100, 64, 20, COLORS[i], '#fff', 3); K.text(['D', 'F', 'J', 'K'][i], x, H - 58, 30);
    }
    for (const f of flashes) { ctx.globalAlpha = f.life * .45; ctx.fillStyle = f.c; ctx.fillRect(f.x - W / lanes / 2 + 4, RING - 50, W / lanes - 8, BASE - RING + 130); } ctx.globalAlpha = 1;
    for (const nt of notes) if (nt.state === 0 && nt.y > RING - 60 && nt.y < H) {
      const x = laneX(nt.lane); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 3, nt.y, 6, 40);
      ctx.fillStyle = COLORS[nt.lane]; ctx.beginPath(); ctx.arc(x, nt.y, 17, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    }
    K.text('Score ' + score, W / 2, 100, 32); if (combo > 1) K.text('Combo x' + combo, W / 2, 148, 30, '#ffd23f');
    K.rr(100, 192, 340, 18, 9, 'rgba(0,0,0,.4)'); K.rr(100, 192, Math.max(1, 340 * health / 100), 18, 9, health > 40 ? '#3fbf7f' : '#e0524a'); K.text('Crowd', 70, 201, 16, '#fff', 'right', '600');
    if (t < 1.4 && !K.over) K.text('Get ready...', W / 2, 400, 34, '#fff');
  }
});
