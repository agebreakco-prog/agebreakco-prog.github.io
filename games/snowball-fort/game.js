// Snowball Fort: tower-defense-lite. Build snow turrets on the pads and stop the thaw sprites reaching the fort.
const { W, H, ctx } = K;
const TYPES = [{ name: 'Thrower', cost: 40, range: 135, dmg: 1.2, rate: .5, col: '#ffffff', info: 'Fast, cheap' }, { name: 'Cannon', cost: 90, range: 115, dmg: 2.5, rate: 1.3, col: '#8fd0ff', splash: 55, info: 'Splash' }, { name: 'Icicle', cost: 130, range: 250, dmg: 6, rate: 1.7, col: '#b6a3ff', info: 'Long range' }];
const LV = [
  { name: 'Snowy Lane', desc: '5 waves, one gentle path', waves: 5, hp: 1.1, path: [[-20, 250], [400, 250], [400, 420], [140, 420], [140, 600], [420, 600], [420, 760]], pads: [[270, 330], [270, 510], [520, 330], [60, 500], [280, 680], [60, 340]], coins: 140 },
  { name: 'Candy Cane Bend', desc: '6 waves with fast sprites', waves: 6, hp: 1.9, path: [[-20, 200], [140, 200], [140, 380], [400, 380], [400, 240], [500, 240], [500, 600], [250, 600], [250, 760]], pads: [[270, 290], [270, 470], [60, 290], [330, 480], [420, 480], [380, 330], [370, 680]], coins: 150 },
  { name: 'Frosty Switchback', desc: '7 waves, a long zigzag', waves: 7, hp: 2.5, path: [[560, 180], [100, 180], [100, 330], [440, 330], [440, 480], [100, 480], [100, 640], [300, 640], [300, 770]], pads: [[270, 255], [270, 405], [270, 560], [40, 400], [500, 410], [200, 710], [440, 580]], coins: 160 },
  { name: 'Glacier Pass', desc: '8 waves with armoured thaws', waves: 8, hp: 3, path: [[-20, 160], [300, 160], [300, 300], [120, 300], [120, 460], [420, 460], [420, 620], [200, 620], [200, 770]], pads: [[210, 230], [210, 380], [370, 380], [40, 380], [270, 540], [500, 540], [330, 700], [90, 700]], coins: 170 },
  { name: 'The Great Thaw', desc: '10 waves, the final stand', waves: 10, hp: 3.8, path: [[270, 110], [270, 200], [60, 200], [60, 350], [480, 350], [480, 500], [60, 500], [60, 640], [300, 640], [300, 780]], pads: [[170, 275], [270, 275], [270, 425], [160, 425], [380, 425], [270, 570], [180, 570], [400, 570], [180, 710]], coins: 190 }];
let path, plen, segs, enemies, towers, shots, coins, lives, wave, queue, spawnT, between, sel, pads, killed, built, cfg, lastWaveClear, selTower, lv;
function buildPath(p) { segs = []; plen = 0; for (let i = 0; i < p.length - 1; i++) { const d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); segs.push({ a: p[i], b: p[i + 1], d, s: plen }); plen += d; } }
function posAt(d) { for (const s of segs) if (d <= s.s + s.d) { const k = (d - s.s) / s.d; return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k]; } const l = segs[segs.length - 1]; return l.b; }
function makeWave(w) {
  const q = [], n = 5 + w * 2;
  for (let i = 0; i < n; i++) { const r = Math.random(); let t = 0; if (w >= 1 && r < .25) t = 1; if (w >= 2 && r > .85 && i % 3 === 0) t = 2; if (w >= 4 && r > .6 && r < .75) t = 2; q.push(t); }
  if (w >= 3) q.push(2); return q;
}
const ET = [{ hp: 4, sp: 62, bounty: 6, r: 14, col: '#ff8a4c' }, { hp: 2.5, sp: 105, bounty: 5, r: 11, col: '#ffd23f' }, { hp: 16, sp: 38, bounty: 14, r: 20, col: '#e0402a' }];
function startWave() { queue = makeWave(wave); spawnT = 0; between = 0; wave++; K.pop('Wave ' + wave, W / 2, 330, '#fff', 40); K.sound('tap'); }
function finish(win) {
  const st = lives >= 8 ? 3 : lives >= 4 ? 2 : 1, score = Math.round(killed * 25 + lives * 150 + coins * 2);
  K.end(win, { score, stars: win ? st : 0, title: win ? 'Fort saved!' : 'The fort melted', lines: ['Sprites stopped ' + killed, 'Turrets built ' + built, 'Fort health ' + lives + ' / 10'] });
}
function tryBuild(pad) {
  if (pad.t) { // upgrade
    const t = pad.t; if (t.lvl >= 2) { K.pop('Max level', pad.x, pad.y - 40, '#fff', 22); return; }
    const c = Math.round(TYPES[t.k].cost * .7); if (coins < c) { K.sound('bad'); K.pop('Need ' + c, pad.x, pad.y - 40, '#ff9fb2', 22); return; }
    coins -= c; t.lvl++; K.sound('coin'); K.burst(pad.x, pad.y, ['#ffd23f', '#fff'], 14); K.pop('Upgraded', pad.x, pad.y - 40, '#ffd23f', 22); return;
  }
  const T = TYPES[sel]; if (coins < T.cost) { K.sound('bad'); K.pop('Need ' + T.cost, pad.x, pad.y - 40, '#ff9fb2', 22); return; }
  coins -= T.cost; built++; pad.t = { k: sel, lvl: 0, cd: 0, ang: 0 }; K.sound('good'); K.burst(pad.x, pad.y, ['#fff', '#cfeaff'], 18); K.shake(2);
}
const BTN = i => ({ x: 20 + i * 168, y: 820, w: 160, h: 90 });
K.init({
  id: 'snowballfort', title: 'Snowball Fort', tagline: 'Defend the fort from the Great Thaw', accent: '#3d9bff', theme: ['#0f3a5f', '#4a8cc2'],
  levels: LV.map(l => ({ name: l.name, desc: l.desc })),
  tutorial: [
    { title: 'Build turrets', lines: ['Pick a turret at the bottom,', 'then tap a glowing pad to build it.', 'Coins come from stopped sprites.'], draw: (c, x, y, t) => { for (let i = 0; i < 3; i++) { c.fillStyle = TYPES[i].col; c.beginPath(); c.arc(x - 110 + i * 110, y, 30, 0, 7); c.fill(); c.strokeStyle = '#3d9bff'; c.lineWidth = 5; c.stroke(); K.text(TYPES[i].cost, x - 110 + i * 110, y + 62, 24, '#ffd23f'); } } },
    { title: 'Stop the thaw', lines: ['Warm sprites march along the path.', 'If one reaches the fort it melts a block.', 'Ten blocks = game over.'], draw: (c, x, y, t) => { for (let i = 0; i < 4; i++) { const k = (t * .4 + i * .25) % 1; c.fillStyle = ET[i % 3].col; c.beginPath(); c.arc(x - 160 + k * 320, y, ET[i % 3].r, 0, 7); c.fill(); } K.rr(x + 150, y - 40, 50, 80, 8, '#fff'); } },
    { title: 'Upgrade smart', lines: ['Tap a built turret to upgrade it.', 'Thrower is fast, Cannon splashes,', 'Icicle hits hard from far away.'] }],
  hero: (c, x, y, t) => { K.rr(x - 90, y - 10, 180, 110, 12, '#eaf6ff', '#9ccaf0', 4); for (let i = 0; i < 4; i++) K.rr(x - 90 + i * 48, y - 34, 36, 30, 6, '#fff', '#9ccaf0', 3); c.fillStyle = '#ff8a4c'; c.beginPath(); c.arc(x - 170 + ((t * 60) % 120), y + 140, 14, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 80 + Math.sin(t * 3) * 6, 26, 0, 7); c.fill(); },
  start(i) { lv = i; cfg = LV[i]; path = cfg.path; buildPath(path); enemies = []; shots = []; towers = []; pads = cfg.pads.map(p => ({ x: p[0], y: p[1], t: null })); coins = cfg.coins; lives = 10; wave = 0; queue = []; between = 3; sel = 0; killed = 0; built = 0; },
  input(n, p) {
    if (n !== 'down' || p.key) return;
    for (let i = 0; i < 3; i++) if (K.hit(BTN(i), p)) { sel = i; K.sound('tap'); return; }
    if (K.hit({ x: 380, y: 100, w: 140, h: 52 }, p) && !queue.length && !enemies.length) { startWave(); return; }
    for (const pad of pads) if (Math.hypot(p.x - pad.x, p.y - pad.y) < 36) { tryBuild(pad); return; }
  },
  update(dt) {
    if (!queue.length && !enemies.length) {
      if (wave >= cfg.waves) { K.shake(5); finish(true); return; }
      between -= dt; if (between <= 0) startWave();
    }
    if (queue.length) { spawnT -= dt; if (spawnT <= 0) { const t = queue.shift(); spawnT = t === 2 ? 1.5 : .9; enemies.push({ t, d: 0, hp: ET[t].hp * cfg.hp * (1 + wave * .1), mhp: ET[t].hp * cfg.hp * (1 + wave * .1), slow: 0, x: 0, y: 0 }); } }
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i]; e.slow = Math.max(0, e.slow - dt); e.d += ET[e.t].sp * (e.slow > 0 ? .6 : 1) * dt; const p = posAt(e.d); e.x = p[0]; e.y = p[1];
      if (e.d >= plen) { enemies.splice(i, 1); lives--; K.shake(8); K.sound('bad'); K.burst(270, 770, ['#fff', '#cfeaff'], 20); if (lives <= 0) { finish(false); return; } }
    }
    for (const pad of pads) {
      const t = pad.t; if (!t) continue; const T = TYPES[t.k], rng = T.range * (1 + t.lvl * .15), dmg = T.dmg * (1 + t.lvl * .5); t.cd -= dt;
      let tg = null; for (const e of enemies) if (Math.hypot(e.x - pad.x, e.y - pad.y) < rng && (!tg || e.d > tg.d)) tg = e;
      if (tg) { t.ang = Math.atan2(tg.y - pad.y, tg.x - pad.x); if (t.cd <= 0) { t.cd = T.rate * (1 - t.lvl * .12); shots.push({ x: pad.x, y: pad.y, tg, dmg, T, k: t.k }); K.beep(300 + t.k * 150, .05, 'square', .04); } }
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], e = s.tg; if (e.hp <= 0 && !enemies.includes(e)) { shots.splice(i, 1); continue; }
      const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy), sp = 460 * dt;
      if (d <= sp + ET[e.t].r) {
        shots.splice(i, 1);
        const hitE = ee => { ee.hp -= s.dmg; if (s.k === 2 || s.k === 1) ee.slow = 1.5; };
        if (s.T.splash) { for (const ee of enemies) if (Math.hypot(ee.x - e.x, ee.y - e.y) < s.T.splash) hitE(ee); K.burst(e.x, e.y, ['#8fd0ff', '#fff'], 14, { speed: 4 }); } else { hitE(e); K.burst(e.x, e.y, '#fff', 5, { speed: 3 }); }
      } else { s.x += dx / d * sp; s.y += dy / d * sp; }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].hp <= 0) { const e = enemies[i]; enemies.splice(i, 1); killed++; coins += ET[e.t].bounty; K.burst(e.x, e.y, [ET[e.t].col, '#fff'], 12, { speed: 5 }); K.pop('+' + ET[e.t].bounty, e.x, e.y - 20, '#ffd23f', 22); K.beep(700, .08, 'triangle', .07, 300); }
  },
  idle() { },
  draw() {
    K.bg();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(60,40,30,.55)'; ctx.lineWidth = 56; ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = '#a58a6e'; ctx.lineWidth = 44; ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    // fort
    { const q = path[path.length - 1], fx = q[0] - 66, fy = q[1] - 4; K.rr(fx, fy, 132, 50, 10, '#f4fbff', '#9ccaf0', 4); for (let i = 0; i < 3; i++) K.rr(fx + 4 + i * 44, fy - 20, 36, 26, 6, '#fff', '#9ccaf0', 3); }
    for (const pad of pads) {
      if (!pad.t) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(pad.x, pad.y, 30, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); }
      else {
        const t = pad.t, T = TYPES[t.k]; if (K.debug || (sel != null && false)) { }
        ctx.fillStyle = '#dff1ff'; ctx.beginPath(); ctx.arc(pad.x, pad.y, 30, 0, 7); ctx.fill(); ctx.strokeStyle = t.lvl ? '#ffd23f' : '#6aa8d8'; ctx.lineWidth = 4; ctx.stroke();
        ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(t.ang); ctx.fillStyle = T.col; ctx.strokeStyle = '#4a7aa8'; ctx.lineWidth = 3; ctx.fillRect(0, -6, 34, 12); ctx.strokeRect(0, -6, 34, 12); ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
        for (let i = 0; i <= t.lvl; i++) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(pad.x - t.lvl * 6 + i * 12, pad.y + 40, 4, 0, 7); ctx.fill(); }
      }
    }
    for (const e of enemies) {
      const E = ET[e.t]; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + E.r, E.r, E.r * .4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = e.slow > 0 ? '#9fd8ff' : E.col; ctx.beginPath(); ctx.arc(e.x, e.y, E.r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillRect(e.x - E.r * .5, e.y - E.r * .25, 3, 5); ctx.fillRect(e.x + E.r * .25, e.y - E.r * .25, 3, 5);
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(e.x - 16, e.y - E.r - 10, 32, 5); ctx.fillStyle = '#4fe07a'; ctx.fillRect(e.x - 16, e.y - E.r - 10, 32 * Math.max(0, e.hp / e.mhp), 5);
    }
    for (const s of shots) { ctx.fillStyle = s.T.col; ctx.beginPath(); ctx.arc(s.x, s.y, s.k === 2 ? 5 : 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    K.text('Coins ' + coins, 150, 126, 28, '#ffd23f'); K.text('Wave ' + Math.max(1, wave) + ' / ' + cfg.waves, W / 2 + 10, 40, 24, '#fff');
    K.text('Fort ' + lives + '/10', 20, 160, 22, lives > 4 ? '#fff' : '#ff9fb2', 'left');
    if (!queue.length && !enemies.length && wave < cfg.waves) K.button('Send wave', 450, 126, 140, 52, '#e8883a', () => startWave(), { size: 20 });
    for (let i = 0; i < 3; i++) { const b = BTN(i), T = TYPES[i], on = sel === i; K.rr(b.x, b.y, b.w, b.h, 16, on ? 'rgba(255,255,255,.38)' : 'rgba(0,0,0,.3)', on ? '#ffd23f' : 'rgba(255,255,255,.3)', 3);
      ctx.fillStyle = T.col; ctx.beginPath(); ctx.arc(b.x + 30, b.y + 38, 18, 0, 7); ctx.fill(); K.text(T.name, b.x + 100, b.y + 28, 20, '#fff'); K.text(T.cost + ' coins', b.x + 100, b.y + 56, 18, coins >= T.cost ? '#ffd23f' : '#ff9fb2', 'center', '700'); K.text(T.info, b.x + b.w / 2, b.y + b.h + 20 - 10, 14, '#ffffffbb', 'center', '600'); }
    if (wave === 0 && !K.over) K.text('Build a turret on a pad', W / 2, 700 - 120, 28, '#fff');
  }
});
