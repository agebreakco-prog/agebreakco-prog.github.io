// Candy Snake: swipe/arrows to steer, eat candies, don't bite yourself.
const { W, H, ctx } = GM;
const C = 18, R = 24, CS = 28, OX = (W - C * CS) / 2, OY = 200;
let snake, dir, ndir, food, score, acc, step;
function place() { do { food = { x: GM.ri(0, C - 1), y: GM.ri(0, R - 1), c: GM.ri(0, 4) }; } while (snake.some(s => s.x === food.x && s.y === food.y)); }
function reset() { snake = [{ x: 8, y: 12 }, { x: 7, y: 12 }, { x: 6, y: 12 }]; dir = ndir = { x: 1, y: 0 }; score = 0; acc = 0; step = 0.14; place(); }
const st = GM.flow({ id: 'snake', title: 'Candy Snake', reset, help: ['Swipe or arrows to steer', 'Walls wrap around'] });
reset();
const D = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };
GM.on('swipe', d => { const n = D[d]; if (st.scene === 'play' && !(n.x === -dir.x && n.y === -dir.y)) ndir = n; });
const CC = ['#ff6fa5', '#7fd6ff', '#ffd86b', '#9be59b', '#c7a3ff'];
GM.start({
  update(dt) {
    if (st.scene !== 'play') return;
    acc += dt; if (acc < step) return; acc = 0; dir = ndir;
    const h = { x: (snake[0].x + dir.x + C) % C, y: (snake[0].y + dir.y + R) % R };
    if (snake.slice(0, -1).some(s => s.x === h.x && s.y === h.y)) { GM.sfx.bad(); GM.gameOver(score); return; }
    snake.unshift(h);
    if (h.x === food.x && h.y === food.y) { score++; GM.sfx.good(); GM.burst(OX + h.x * CS + 14, OY + h.y * CS + 14, CC[food.c]); step = Math.max(0.06, step - 0.003); place(); }
    else snake.pop();
  },
  draw() {
    GM.bg('#3b1d4a', '#a04a7c');
    GM.rr(OX - 6, OY - 6, C * CS + 12, R * CS + 12, 16, 'rgba(255,255,255,.12)');
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if ((x + y) % 2) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(OX + x * CS, OY + y * CS, CS, CS); }
    const fx = OX + food.x * CS + 14, fy = OY + food.y * CS + 14;
    ctx.fillStyle = CC[food.c]; ctx.beginPath(); ctx.arc(fx, fy, 11 + Math.sin(GM.t * 6) * 1.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx - 4, fy - 4, 3, 0, 7); ctx.fill();
    snake.forEach((s, i) => { GM.rr(OX + s.x * CS + 2, OY + s.y * CS + 2, CS - 4, CS - 4, 8, i % 2 ? '#fff' : '#ff4f7b'); });
    const h = snake[0]; ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(OX + h.x * CS + 10, OY + h.y * CS + 11, 3, 0, 7); ctx.arc(OX + h.x * CS + 18, OY + h.y * CS + 11, 3, 0, 7); ctx.fill();
    GM.text('Candies ' + score, W / 2, 120, 40, '#ffd86b');
    GM.drawOverlay();
  }
});
