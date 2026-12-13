// Jingle Tap: tap the lane when a bell reaches the glowing line.
const { W, H, ctx } = GM;
const L = 4, LW = W / L, HY = H - 190, COLS = ['#ff8fb5', '#7cc4ff', '#ffd36b', '#9be3b0'], NOTE = [523, 587, 659, 784];
let notes, spawnT, score, combo, miss, flash, speed, best;
function reset() { notes = []; spawnT = 0.6; score = 0; combo = 0; miss = 0; flash = [0, 0, 0, 0]; speed = 380; best = 0; }
const st = GM.flow({ id: 'jingle', title: 'Jingle Tap', reset, help: ['Tap the lane as a bell hits the line', 'Keys: D F J K', 'Five misses end the song'] });
reset();
function hitLane(l) {
  if (st.scene !== 'play') return;
  flash[l] = 1; let b = null;
  for (const n of notes) if (n.lane === l && Math.abs(n.y - HY) < 75 && (!b || Math.abs(n.y - HY) < Math.abs(b.y - HY))) b = n;
  if (b) { notes.splice(notes.indexOf(b), 1); combo++; best = Math.max(best, combo); score += 10 * (1 + Math.floor(combo / 10)); GM.beep(NOTE[l] * 2, .18, 'triangle', .12); GM.burst(l * LW + LW / 2, HY, COLS[l], 8); }
  else { combo = 0; GM.beep(150, .08, 'square', .05); }
}
GM.on('down', p => { if (p.consumed || p.key) return; hitLane(Math.max(0, Math.min(L - 1, Math.floor(p.x / LW)))); });
window.addEventListener('keydown', e => { const i = ['d', 'f', 'j', 'k'].indexOf(e.key.toLowerCase()); if (i >= 0) hitLane(i); });
GM.start({
  update(dt) {
    for (let i = 0; i < L; i++) flash[i] = Math.max(0, flash[i] - dt * 5);
    if (st.scene !== 'play') return;
    speed = Math.min(700, 380 + score * 0.6);
    spawnT -= dt; if (spawnT <= 0) { notes.push({ lane: GM.ri(0, L - 1), y: -40 }); spawnT = Math.max(0.28, 0.62 - score / 1500) * GM.rand(0.8, 1.2); }
    for (const n of notes) n.y += speed * dt;
    for (let i = notes.length - 1; i >= 0; i--) if (notes[i].y > HY + 90) { notes.splice(i, 1); miss++; combo = 0; GM.sfx.bad(); if (miss >= 5) { GM.gameOver(score); break; } }
  },
  draw() {
    GM.bg('#2b2b5e', '#6d5aa8');
    for (let i = 0; i < L; i++) { ctx.fillStyle = `rgba(255,255,255,${0.05 + flash[i] * 0.25})`; ctx.fillRect(i * LW + 3, 0, LW - 6, H); }
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(0, HY - 4, W, 8);
    for (let i = 0; i < L; i++) { ctx.strokeStyle = COLS[i]; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(i * LW + LW / 2, HY, 44, 0, 7); ctx.stroke(); }
    for (const n of notes) {
      const x = n.lane * LW + LW / 2; ctx.fillStyle = COLS[n.lane]; ctx.beginPath(); ctx.moveTo(x - 38, n.y + 26); ctx.quadraticCurveTo(x - 38, n.y - 34, x, n.y - 34); ctx.quadraticCurveTo(x + 38, n.y - 34, x + 38, n.y + 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, n.y + 30, 9, 0, 7); ctx.fill();
    }
    GM.text('Score ' + score, 24, 44, 30, '#fff', 'left'); GM.text('Combo ' + combo, W / 2, 130, 40, '#ffd86b');
    GM.text('Misses ' + miss + '/5', 24, 84, 24, '#ffb3c6', 'left');
    GM.drawOverlay();
  }
});
