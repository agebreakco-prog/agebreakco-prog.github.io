// Snowflake Forge: idle clicker. Tap the big snowflake, buy helpers that craft flakes for you.
const { W, H, ctx } = GM;
let flakes, total, ups, pulse, saveT;
const DEF = [
  { name: 'Warm Mittens', desc: '+1 per tap', base: 15, g: 1.55 },
  { name: 'Helper Elf', desc: '+1 per second', base: 50, g: 1.45 },
  { name: 'Frost Igloo', desc: '+8 per second', base: 600, g: 1.5 }
];
const cost = i => Math.floor(DEF[i].base * Math.pow(DEF[i].g, ups[i]));
const perTap = () => 1 + ups[0];
const perSec = () => ups[1] + ups[2] * 8;
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.floor(n));
function persist() { GM.save('forge', { flakes, total, ups, ts: Date.now() }); }
function reset() {
  const s = GM.load('forge', null);
  if (s && Array.isArray(s.ups) && s.ups.length === 3 && s.ups.every(Number.isFinite) && Number.isFinite(s.flakes) && Number.isFinite(s.total) && Number.isFinite(s.ts)) { flakes = s.flakes; total = s.total; ups = s.ups; const away = Math.min(8 * 3600, Math.max(0, (Date.now() - s.ts) / 1000)); const g = perSec() * away * 0.5; flakes += g; total += g; }
  else { flakes = 0; total = 0; ups = [0, 0, 0]; }
  pulse = 0; saveT = 0;
}
window.addEventListener('pagehide', () => { if (st.scene === 'play') persist(); });
const st = GM.flow({ id: 'forge', title: 'Snowflake Forge', titleSize: 52, reset, help: ['Tap the snowflake to craft flakes', 'Buy helpers to craft while you rest', 'Progress is saved on your device'] });
reset();
const btn = i => ({ x: 30, y: 600 + i * 110, w: 480, h: 96 });
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed) return;
  if (!p.key) for (let i = 0; i < 3; i++) if (GM.hit(btn(i), p)) { if (flakes >= cost(i)) { flakes -= cost(i); ups[i]++; GM.sfx.good(); persist(); } else GM.sfx.bad(); return; }
  if (p.key || Math.hypot(p.x - W / 2, p.y - 360) < 140) { flakes += perTap(); total += perTap(); pulse = 1; GM.beep(700 + Math.random() * 200, .05, 'triangle', .06); GM.burst(W / 2 + GM.rand(-60, 60), 330, '#ffffff', 4); }
});
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    const g = perSec() * dt; flakes += g; total += g; pulse = Math.max(0, pulse - dt * 4);
    saveT += dt; if (saveT > 3) { saveT = 0; persist(); }
  },
  draw() {
    GM.bg('#7fb6f0', '#e6f2ff');
    GM.text(fmt(flakes), W / 2, 130, 70, '#fff'); GM.text('snowflakes   (' + fmt(perSec()) + '/s)', W / 2, 190, 26, '#27527a', 'center', '700');
    const s = 1 + pulse * 0.12; ctx.save(); ctx.translate(W / 2, 360); ctx.scale(s, s); ctx.rotate(GM.t * 0.15);
    ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineWidth = 16;
    for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -125); ctx.moveTo(0, -80); ctx.lineTo(30, -105); ctx.moveTo(0, -80); ctx.lineTo(-30, -105); ctx.stroke(); }
    ctx.fillStyle = '#d6ecff'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.restore();
    for (let i = 0; i < 3; i++) {
      const b = btn(i), can = flakes >= cost(i);
      GM.rr(b.x, b.y + 5, b.w, b.h, 22, 'rgba(0,0,0,.18)'); GM.rr(b.x, b.y, b.w, b.h, 22, can ? '#ff8fb5' : '#9db4cc');
      GM.text(DEF[i].name + '  x' + ups[i], b.x + 20, b.y + 32, 28, '#fff', 'left'); GM.text(DEF[i].desc, b.x + 20, b.y + 68, 22, '#fff', 'left', '600');
      GM.text(fmt(cost(i)), b.x + b.w - 20, b.y + b.h / 2, 32, '#fff7c2', 'right');
    }
    GM.drawOverlay();
  }
});
