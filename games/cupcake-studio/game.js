// Cupcake Studio: decorate cupcakes to match the customer's order before time runs out.
const { W, H, ctx } = GM;
const WR = ['#ff8fb1', '#7fd6ff', '#9be59b', '#ffd86b'], FR = ['#fff4f8', '#ffb3c9', '#c7a3ff', '#8b5a3c'], TOP = ['cherry', 'star', 'heart', 'sprinkles'];
let order, cur, score, timeLeft, served;
function newOrder() { order = { w: GM.ri(0, 3), f: GM.ri(0, 3), t: GM.ri(0, 3) }; cur = { w: -1, f: -1, t: -1 }; }
function reset() { score = 0; served = 0; timeLeft = 60; newOrder(); }
const st = GM.flow({ id: 'cupcake', title: 'Cupcake Studio', titleSize: 52, reset, help: ['Pick wrapper, frosting and topping', 'Match the order, then Serve!'] });
reset();
const rows = [{ y: 610, key: 'w', opts: WR }, { y: 710, key: 'f', opts: FR }, { y: 810, key: 't', opts: TOP }];
const serveBtn = { x: W / 2 - 110, y: 875, w: 220, h: 66 };
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed) return;
  for (const r of rows) for (let i = 0; i < 4; i++) { const b = { x: 60 + i * 110, y: r.y - 40, w: 90, h: 80 }; if (GM.hit(b, p)) { cur[r.key] = i; GM.sfx.tap(); } }
  if (GM.hit(serveBtn, p)) {
    if (cur.w === order.w && cur.f === order.f && cur.t === order.t) { score += 10 + Math.ceil(timeLeft / 10); served++; timeLeft += 4; GM.sfx.win(); GM.burst(W / 2, 420, '#ffd86b', 24); newOrder(); }
    else { GM.sfx.bad(); timeLeft -= 3; }
  }
});
function topping(t, x, y, s = 1) {
  if (t === 'cherry') { ctx.fillStyle = '#e8304a'; ctx.beginPath(); ctx.arc(x, y, 14 * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#4a8a3a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y - 12 * s); ctx.quadraticCurveTo(x + 6 * s, y - 28 * s, x + 14 * s, y - 30 * s); ctx.stroke(); }
  else if (t === 'star') { ctx.fillStyle = '#ffc93c'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = (i % 2 ? 8 : 18) * s; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill(); }
  else if (t === 'heart') { ctx.fillStyle = '#ff4f7b'; ctx.beginPath(); ctx.moveTo(x, y + 12 * s); ctx.bezierCurveTo(x - 22 * s, y - 2 * s, x - 8 * s, y - 20 * s, x, y - 6 * s); ctx.bezierCurveTo(x + 8 * s, y - 20 * s, x + 22 * s, y - 2 * s, x, y + 12 * s); ctx.fill(); }
  else { const c = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b']; for (let i = 0; i < 12; i++) { ctx.fillStyle = c[i % 4]; ctx.save(); ctx.translate(x + Math.cos(i * 2.4) * 30 * s * (i % 3) / 2, y + 10 * s + Math.sin(i * 2.4) * 12 * s); ctx.rotate(i); ctx.fillRect(-5 * s, -1.5 * s, 10 * s, 3 * s); ctx.restore(); } }
}
function cupcake(x, y, s, w, f, t) {
  ctx.fillStyle = w >= 0 ? WR[w] : '#ddd'; ctx.beginPath(); ctx.moveTo(x - 60 * s, y); ctx.lineTo(x + 60 * s, y); ctx.lineTo(x + 44 * s, y + 80 * s); ctx.lineTo(x - 44 * s, y + 80 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3 * s; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 22 * s, y); ctx.lineTo(x + i * 17 * s, y + 80 * s); ctx.stroke(); }
  if (f >= 0) { ctx.fillStyle = FR[f]; ctx.beginPath(); ctx.arc(x - 34 * s, y - 6 * s, 30 * s, 0, 7); ctx.arc(x + 34 * s, y - 6 * s, 30 * s, 0, 7); ctx.arc(x, y - 30 * s, 40 * s, 0, 7); ctx.arc(x, y - 62 * s, 24 * s, 0, 7); ctx.fill(); }
  if (t >= 0) topping(TOP[t], x, y - (t === 3 ? 50 : 88) * s, s);
}
GM.start({
  update(dt) { if (st.scene !== 'play') return; timeLeft -= dt; if (timeLeft <= 0) { GM.sfx.bad(); GM.gameOver(score); } },
  draw() {
    GM.bg('#fff0f5', '#ffd1e3');
    GM.text('Score ' + score + '   Time ' + Math.max(0, Math.ceil(timeLeft)), W / 2, 50, 30, '#ff4f7b');
    GM.rr(20, 90, 200, 230, 20, '#fff', '#ffb3c9'); GM.text('Order', 120, 120, 28, '#ff6fa5');
    cupcake(120, 230, .8, order.w, order.f, order.t);
    cupcake(370, 390, 1.5, cur.w, cur.f, cur.t);
    for (const r of rows) for (let i = 0; i < 4; i++) {
      const x = 60 + i * 110, sel = cur[r.key] === i;
      GM.rr(x, r.y - 40, 90, 80, 16, sel ? '#ffe1ec' : '#fff', sel ? '#ff4f7b' : '#ffd1e3');
      if (r.key === 't') topping(TOP[i], x + 45, r.y + (i === 3 ? -10 : 4), .9);
      else { ctx.fillStyle = r.opts[i]; ctx.beginPath(); ctx.arc(x + 45, r.y, 26, 0, 7); ctx.fill(); ctx.strokeStyle = '#f3c6d6'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    GM.rr(serveBtn.x, serveBtn.y, serveBtn.w, serveBtn.h, 22, '#ff6fa5'); GM.text('SERVE', W / 2, serveBtn.y + 33, 34);
    GM.drawOverlay();
  }
});
