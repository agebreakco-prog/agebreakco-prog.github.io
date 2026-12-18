// Dream Room Decor: decorate a cozy room for each visitor. Pick wallpaper, bed, rug, lamp, plant and more; match their three wishes for top marks.
const { W, H, ctx } = GM;
const RX = 20, RY = 168, RW = 500, RH = 480, PAN = 662;
const S = {
  wall: { box: [0, 0, 500, 340], n: ['Pink stripe wall', 'Mint dot wall', 'Lilac heart wall', 'Peach star wall', 'Sparkle gold wall'] },
  floor: { box: [0, 340, 500, 140], n: ['Honey wood floor', 'Rose wood floor', 'Cream tile floor', 'Grey wood floor', 'Sparkle marble floor'] },
  window: { box: [70, 40, 140, 140], n: ['Round window', 'Tall window', 'Pink curtains', 'Mint curtains', 'Star window'] },
  art: { box: [290, 50, 110, 90], n: ['Cat picture', 'Rainbow picture', 'Flower picture', 'Moon picture', 'Gold mirror'] },
  lamp: { box: [16, 180, 84, 222], n: ['Mushroom lamp', 'Moon lamp', 'Tall lamp', 'Star lights', 'Crystal lamp'] },
  rug: { box: [100, 396, 280, 80], n: ['Pink round rug', 'Mint round rug', 'Striped rug', 'Cloud rug', 'Sparkle rug'] },
  bed: { box: [256, 236, 236, 178], n: ['Pink bed', 'Mint bed', 'Lilac sofa', 'Peach sofa', 'Royal bed'] },
  plant: { box: [118, 286, 92, 124], n: ['Cactus', 'Leafy plant', 'Tulips', 'Tiny tree', 'Gold flowers'] },
  pet: { box: [196, 356, 96, 84], n: ['Kitten', 'Puppy', 'Bunny', 'Goldfish', 'Unicorn plush'] },
};
const ORDER = ['wall', 'floor', 'window', 'art', 'lamp', 'rug', 'bed', 'plant', 'pet'];
const TABS = ['Wall', 'Floor', 'Window', 'Art', 'Lamp', 'Rug', 'Bed', 'Plant', 'Pet'];
const VIS = ['Mia', 'Leo', 'Ava', 'Noor', 'Kai', 'Elsa', 'Yuki', 'Rosa', 'Finn', 'Lily'];
let room, level, score, tab, wish, visitor, sparkle, banner = 0, bannerTxt = '', clearT = 0, shine = 0;
const C = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const E = (x, y, rx, ry, col, a = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, 7); ctx.fill(); };
const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
const P = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
function heart(x, y, s, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s); ctx.bezierCurveTo(x - s * 1.6, y - s * .2, x - s * .7, y - s * 1.4, x, y - s * .4); ctx.bezierCurveTo(x + s * .7, y - s * 1.4, x + s * 1.6, y - s * .2, x, y + s); ctx.fill(); }
function star(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill(); }
function eyes(x, y, s = 1) { C(x - 6 * s, y, 2.2 * s, '#3d2b55'); C(x + 6 * s, y, 2.2 * s, '#3d2b55'); C(x - 10 * s, y + 5 * s, 3 * s, 'rgba(255,120,160,.55)'); C(x + 10 * s, y + 5 * s, 3 * s, 'rgba(255,120,160,.55)'); }
function item(k, v) {
  switch (k) {
    case 'wall': {
      const bg = ['#ffe3ef', '#dff7ec', '#ece0ff', '#ffe9d6', '#fff4d1'][v]; R(0, 0, 500, 340, bg);
      if (v === 0) for (let x = 0; x < 500; x += 40) R(x, 0, 16, 340, '#ffd1e3');
      if (v === 1) for (let y = 20; y < 340; y += 40) for (let x = (y / 40 % 2) * 20 + 10; x < 500; x += 40) C(x, y, 5, '#b9ead2');
      if (v === 2) for (let y = 24; y < 340; y += 52) for (let x = (y / 52 % 2) * 26 + 14; x < 500; x += 52) heart(x, y, 7, '#d8c6ff');
      if (v === 3) for (let y = 24; y < 340; y += 56) for (let x = (y / 56 % 2) * 28 + 14; x < 500; x += 56) star(x, y, 9, '#ffcfa8');
      if (v === 4) for (let y = 20; y < 340; y += 46) for (let x = (y / 46 % 2) * 23 + 10; x < 500; x += 46) star(x, y, 6 + 2 * Math.sin(shine * 3 + x + y), '#ffd86b');
      R(0, 320, 500, 20, 'rgba(255,255,255,.7)'); break;
    }
    case 'floor': {
      const c = ['#f2cf9f', '#f3c1c1', '#fbf3e6', '#d7d3e0', '#f4f0ff'][v]; R(0, 340, 500, 140, c);
      ctx.strokeStyle = 'rgba(150,110,90,.25)'; ctx.lineWidth = 2; ctx.beginPath();
      if (v === 2 || v === 4) { for (let x = 0; x <= 500; x += 50) { ctx.moveTo(x, 340); ctx.lineTo(x, 480); } for (let y = 340; y <= 480; y += 35) { ctx.moveTo(0, y); ctx.lineTo(500, y); } }
      else for (let y = 340; y <= 480; y += 28) { ctx.moveTo(0, y); ctx.lineTo(500, y); for (let x = ((y / 28) % 2) * 60; x < 500; x += 120) { ctx.moveTo(x, y); ctx.lineTo(x, y + 28); } }
      ctx.stroke(); if (v === 4) for (let i = 0; i < 8; i++) star(30 + i * 62, 360 + (i % 3) * 40, 5, '#ffe08a'); break;
    }
    case 'window': {
      const x = 70, y = 40, w = 140, h = 140; ctx.save(); ctx.beginPath();
      if (v === 0) ctx.arc(x + 70, y + 70, 64, 0, 7); else if (v === 1) { ctx.moveTo(x + 20, y + 140); ctx.lineTo(x + 20, y + 50); ctx.arc(x + 70, y + 50, 50, Math.PI, 0); ctx.lineTo(x + 120, y + 140); } else ctx.rect(x + 14, y + 14, 112, 112);
      ctx.fillStyle = v === 4 ? '#4b4b9a' : '#a9dcff'; ctx.fill(); ctx.clip();
      if (v === 4) { for (let i = 0; i < 7; i++) star(x + 20 + i * 17, y + 30 + (i * 37) % 90, 5, '#fff6c9'); C(x + 95, y + 45, 14, '#fff6c9'); } else { C(x + 40, y + 50, 16, '#fff'); C(x + 58, y + 44, 18, '#fff'); C(x + 76, y + 52, 13, '#fff'); E(x + 70, y + 150, 90, 30, '#9be5b5'); }
      ctx.restore(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.beginPath();
      if (v === 0) ctx.arc(x + 70, y + 70, 64, 0, 7); else if (v === 1) { ctx.moveTo(x + 20, y + 140); ctx.lineTo(x + 20, y + 50); ctx.arc(x + 70, y + 50, 50, Math.PI, 0); ctx.lineTo(x + 120, y + 140); ctx.closePath(); } else ctx.rect(x + 14, y + 14, 112, 112);
      ctx.moveTo(x + 70, y + 6); ctx.lineTo(x + 70, y + 136); ctx.moveTo(x + 14, y + 70); ctx.lineTo(x + 126, y + 70); ctx.stroke();
      if (v === 2 || v === 3) { const cc = v === 2 ? '#ffb3d1' : '#9fe3c4'; P([[x, y], [x + 36, y], [x + 18, y + 140], [x, y + 140]], cc); P([[x + 140, y], [x + 104, y], [x + 122, y + 140], [x + 140, y + 140]], cc); R(x - 6, y - 6, 152, 10, '#ffffff'); }
      break;
    }
    case 'art': {
      const x = 290, y = 50; if (v === 4) { E(x + 55, y + 45, 46, 44, '#ffd86b'); E(x + 55, y + 45, 38, 36, '#e6f6ff'); E(x + 45, y + 35, 8, 16, 'rgba(255,255,255,.9)', .5); break; }
      R(x, y, 110, 90, '#ffffff'); R(x + 8, y + 8, 94, 74, ['#ffe9d6', '#e6f6ff', '#f0ffe9', '#3f3f8a'][v]);
      if (v === 0) { C(x + 55, y + 50, 20, '#c7a3ff'); P([[x + 38, y + 40], [x + 42, y + 22], [x + 50, y + 34]], '#c7a3ff'); P([[x + 72, y + 40], [x + 68, y + 22], [x + 60, y + 34]], '#c7a3ff'); eyes(x + 55, y + 50, .9); }
      if (v === 1) ['#ff8fb8', '#ffd25e', '#8fdc9a', '#7fc8ff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x + 55, y + 78, 38 - i * 7, Math.PI, 0); ctx.stroke(); });
      if (v === 2) for (let i = 0; i < 3; i++) { const fx = x + 28 + i * 27; ctx.strokeStyle = '#6cc489'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, y + 50); ctx.lineTo(fx, y + 78); ctx.stroke(); for (let q = 0; q < 5; q++) E(fx + Math.cos(q * 1.26) * 7, y + 44 + Math.sin(q * 1.26) * 7, 6, 4, ['#ff8fb8', '#ffd25e', '#c7a3ff'][i], q * 1.26); }
      if (v === 3) { C(x + 55, y + 45, 20, '#fff6c9'); C(x + 64, y + 40, 18, '#3f3f8a'); star(x + 28, y + 26, 5, '#fff6c9'); star(x + 84, y + 66, 4, '#fff6c9'); }
      break;
    }
    case 'lamp': {
      const x = 58; ctx.strokeStyle = '#b39ddb'; ctx.lineWidth = 6;
      if (v === 3) { ctx.strokeStyle = '#9b8bb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, 186); ctx.quadraticCurveTo(60, 230, 96, 190); ctx.stroke(); for (let i = 0; i < 6; i++) { const px = 24 + i * 14; star(px, 196 + Math.sin(i / 5 * Math.PI) * 26, 7, ['#ffd86b', '#ff8fb8', '#7fc8ff'][i % 3]); } break; }
      ctx.beginPath(); ctx.moveTo(x, 396); ctx.lineTo(x, v === 2 ? 220 : 300); ctx.stroke(); E(x, 398, 26, 7, '#b39ddb');
      if (v === 0) { ctx.fillStyle = '#ff8fb8'; ctx.beginPath(); ctx.arc(x, 300, 36, Math.PI, 0); ctx.fill(); C(x - 14, 286, 6, '#fff'); C(x + 12, 280, 5, '#fff'); C(x + 2, 292, 4, '#fff'); }
      if (v === 1) { C(x, 278, 28, '#fff3b0'); C(x + 12, 270, 24, '#ffe3ef'); }
      if (v === 2) P([[x - 30, 250], [x + 30, 250], [x + 20, 206], [x - 20, 206]], '#9fe3c4');
      if (v === 4) { P([[x, 236], [x + 28, 280], [x, 324], [x - 28, 280]], 'rgba(190,230,255,.9)'); P([[x, 250], [x + 14, 280], [x, 310], [x - 14, 280]], '#ffffff'); }
      C(x, v === 2 ? 240 : 300, 60, 'rgba(255,240,180,.18)'); break;
    }
    case 'rug': {
      if (v === 0 || v === 1 || v === 4) { E(240, 436, 136, 34, v === 0 ? '#ffb3d1' : v === 1 ? '#9fe3c4' : '#e6d6ff'); E(240, 436, 110, 24, v === 0 ? '#ffd1e3' : v === 1 ? '#c8f2de' : '#f4ecff'); if (v === 4) for (let i = 0; i < 6; i++) star(150 + i * 36, 436 + (i % 2 ? 8 : -8), 6, '#ffd86b'); }
      if (v === 2) { ctx.save(); ctx.beginPath(); ctx.rect(110, 406, 260, 62); ctx.clip(); ['#ff8fb8', '#ffd25e', '#7fc8ff', '#c7a3ff'].forEach((c, i) => { for (let x = 110 + i * 26; x < 370; x += 104) R(x, 406, 26, 62, c); }); ctx.restore(); }
      if (v === 3) { C(170, 440, 30, '#ffffff'); C(220, 426, 38, '#ffffff'); C(276, 430, 34, '#ffffff'); C(320, 444, 26, '#ffffff'); R(170, 440, 150, 28, '#ffffff'); }
      break;
    }
    case 'bed': {
      const x = 262, y = 240;
      if (v === 2 || v === 3) { const c = v === 2 ? '#c7a3ff' : '#ffb38a', d = v === 2 ? '#b08af5' : '#ff9f68'; GM.rr(x, y + 50, 224, 90, 26, c); GM.rr(x + 10, y + 100, 204, 56, 18, d); GM.rr(x - 6, y + 86, 30, 70, 14, d); GM.rr(x + 200, y + 86, 30, 70, 14, d); GM.rr(x + 30, y + 70, 70, 40, 14, '#fff6fb'); R(x + 20, y + 156, 10, 14, '#9b7653'); R(x + 194, y + 156, 10, 14, '#9b7653'); break; }
      const c = ['#ff9ec4', '#8fdcb5', 0, 0, '#c7a3ff'][v], f = ['#ffd1e3', '#d4f5e4', 0, 0, '#ffe9a8'][v];
      GM.rr(x, y, 40, 170, 14, '#e8c9a8'); if (v === 4) { star(x + 20, y - 10, 16, '#ffd86b'); }
      GM.rr(x + 20, y + 90, 210, 60, 16, '#ffffff'); GM.rr(x + 30, y + 70, 70, 34, 14, '#fffaf6'); GM.rr(x + 90, y + 82, 150, 70, 18, c);
      for (let i = 0; i < 4; i++) heart(x + 120 + i * 30, y + 112, 6, f); R(x + 220, y + 120, 14, 50, '#e8c9a8'); break;
    }
    case 'plant': {
      const x = 164; P([[x - 30, 360], [x + 30, 360], [x + 22, 408], [x - 22, 408]], v === 4 ? '#ffd86b' : '#ff9f68');
      if (v === 0) { GM.rr(x - 12, 296, 24, 66, 12, '#7fd6a8'); GM.rr(x - 32, 318, 16, 30, 8, '#7fd6a8'); GM.rr(x + 16, 312, 16, 30, 8, '#7fd6a8'); C(x, 294, 7, '#ff8fb8'); }
      if (v === 1) for (let i = 0; i < 5; i++) E(x + (i - 2) * 14, 330 - Math.abs(i - 2) * -6 - 10, 13, 26, i % 2 ? '#6cc489' : '#8fdc9a', (i - 2) * .4);
      if (v === 2) for (let i = 0; i < 3; i++) { const fx = x - 18 + i * 18; ctx.strokeStyle = '#6cc489'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, 360); ctx.lineTo(fx, 316); ctx.stroke(); ctx.fillStyle = ['#ff8fb8', '#ffd25e', '#c7a3ff'][i]; ctx.beginPath(); ctx.moveTo(fx - 9, 316); ctx.lineTo(fx - 9, 300); ctx.lineTo(fx - 3, 306); ctx.lineTo(fx, 298); ctx.lineTo(fx + 3, 306); ctx.lineTo(fx + 9, 300); ctx.lineTo(fx + 9, 316); ctx.quadraticCurveTo(fx, 326, fx - 9, 316); ctx.fill(); }
      if (v === 3) { R(x - 3, 320, 6, 42, '#9b7653'); C(x, 312, 26, '#8fdc9a'); C(x - 16, 322, 14, '#6cc489'); C(x + 16, 320, 14, '#6cc489'); C(x - 6, 304, 4, '#ff8fb8'); C(x + 10, 310, 4, '#ff8fb8'); }
      if (v === 4) for (let i = 0; i < 5; i++) { const fx = x - 24 + i * 12, fy = 316 + (i % 2) * 14; ctx.strokeStyle = '#6cc489'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, 360); ctx.lineTo(fx, fy); ctx.stroke(); star(fx, fy, 9, '#ffd86b'); }
      if (v === 0 || v === 3) eyes(x, 330, .8); break;
    }
    case 'pet': {
      const x = 244, y = 410;
      if (v === 3) { GM.rr(x - 38, y - 52, 76, 62, 18, 'rgba(190,230,255,.85)', '#ffffff'); E(x, y - 22, 16, 10, '#ffb38a'); P([[x + 12, y - 22], [x + 24, y - 30], [x + 24, y - 14]], '#ffb38a'); C(x - 7, y - 24, 2, '#3d2b55'); C(x - 20, y - 40, 4, 'rgba(255,255,255,.9)'); break; }
      const c = ['#ffd1a8', '#e8c9a8', '#ffffff', 0, '#ffffff'][v];
      E(x, y + 6, 30, 22, c); C(x, y - 26, 22, c);
      if (v === 0) { P([[x - 20, y - 34], [x - 16, y - 56], [x - 4, y - 44]], c); P([[x + 20, y - 34], [x + 16, y - 56], [x + 4, y - 44]], c); }
      if (v === 1) { E(x - 22, y - 22, 8, 16, '#c98f6b', .3); E(x + 22, y - 22, 8, 16, '#c98f6b', -.3); }
      if (v === 2 || v === 4) { E(x - 9, y - 58, 6, 18, c); E(x + 9, y - 58, 6, 18, c); E(x - 9, y - 58, 3, 12, '#ffc4dc'); E(x + 9, y - 58, 3, 12, '#ffc4dc'); }
      if (v === 4) { P([[x - 4, y - 46], [x + 4, y - 46], [x, y - 74]], '#ffd86b'); ctx.strokeStyle = '#c7a3ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x - 20, y - 30, 12, 1.5, 3.5); ctx.stroke(); }
      eyes(x, y - 26); break;
    }
  }
}
function swatch(k, v, x, y, w, h) {
  const [bx, by, bw, bh] = S[k].box, s = Math.min(w / bw, h / bh) * .92;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x + w / 2 - (bx + bw / 2) * s, y + h / 2 - (by + bh / 2) * s); ctx.scale(s, s); item(k, v); ctx.restore();
}
function newVisitor() {
  visitor = VIS[GM.ri(0, VIS.length - 1)]; const ks = ORDER.slice(); for (let i = ks.length - 1; i > 0; i--) { const j = GM.ri(0, i);[ks[i], ks[j]] = [ks[j], ks[i]]; }
  wish = ks.slice(0, 3).map(k => ({ k, v: GM.ri(0, 3) }));
  room = { wall: GM.ri(0, 3), floor: GM.ri(0, 3) }; ORDER.forEach(k => { if (room[k] == null) room[k] = -1; });
  if (room.wall === wish.find(w => w.k === 'wall')?.v) room.wall = (room.wall + 1) % 4;
  if (room.floor === wish.find(w => w.k === 'floor')?.v) room.floor = (room.floor + 1) % 4;
  tab = 0;
}
function reset() { level = 1; score = 0; GM.score = 0; banner = 0; clearT = 0; sparkle = GM.load('roomdecor_sparkle', true); newVisitor(); }
const st = GM.flow({
  id: 'roomdecor', title: 'Dream Room Decor', titleSize: 52, reset, help: ['Read the visitor wishes', 'Pick a tab, then tap an item', 'Tap an item again to remove it', 'Press Done to show the room'],
  demo: () => { level = 3; score = 760; ORDER.forEach((k, i) => { room[k] = i % 4; }); room.wall = 2; tab = 6; }
});
reset();
const doneBtn = { x: 300, y: H - 70, w: 220, h: 58 }, sparkBtn = { x: 20, y: H - 70, w: 260, h: 58 };
const tabRect = i => ({ x: 14 + (i % 5) * 103, y: PAN + Math.floor(i / 5) * 50, w: 96, h: 44 });
const nVar = k => sparkle ? S[k].n.length : S[k].n.length - 1;
const cellRect = j => ({ x: 14 + j * 103, y: PAN + 108, w: 96, h: 96 });
GM.on('down', p => {
  if (st.scene !== 'play' || p.consumed || GM.offerState || clearT || p.key) return;
  for (let i = 0; i < 9; i++) if (GM.hit(tabRect(i), p)) { tab = i; GM.sfx.tap(); return; }
  const k = ORDER[tab];
  for (let j = 0; j < nVar(k); j++) if (GM.hit(cellRect(j), p)) {
    if (room[k] === j && k !== 'wall' && k !== 'floor') room[k] = -1; else { room[k] = j; GM.burst(RX + S[k].box[0] + S[k].box[2] / 2, RY + S[k].box[1] + S[k].box[3] / 2, '#ffd86b', 10); }
    GM.sfx.tap(); return;
  }
  if (GM.hit(sparkBtn, p) && !sparkle) { GM.rewarded(() => { sparkle = true; GM.save('roomdecor_sparkle', true); GM.sfx.win(); }); return; }
  if (GM.hit(doneBtn, p)) {
    const hit = wish.filter(w => room[w.k] === w.v).length, filled = ORDER.filter(k => room[k] >= 0).length;
    score += hit * 100 + filled * 15 + (hit === 3 ? 100 : 0); GM.score = score; level++;
    bannerTxt = hit === 3 ? visitor + ' loves it!' : hit ? visitor + ' likes it!' : 'Cozy, but not ' + visitor + "'s style";
    banner = 2.2; clearT = 2.2; hit ? GM.sfx.win() : GM.sfx.tap(); GM.ad(); return;
  }
  // tap an item in the room to jump to its tab
  for (let i = ORDER.length - 1; i >= 2; i--) { const kk = ORDER[i], [bx, by, bw, bh] = S[kk].box; if (room[kk] >= 0 && p.x >= RX + bx && p.x <= RX + bx + bw && p.y >= RY + by && p.y <= RY + by + bh) { tab = i; GM.sfx.tap(); return; } }
});
GM.start({
  update(dt) {
    banner = Math.max(0, banner - dt); shine += dt;
    if (clearT) { clearT -= dt; if (clearT <= 0) { clearT = 0; newVisitor(); } }
  },
  draw() {
    GM.bg('#ffe3ef', '#e3dcff');
    GM.text('Room ' + level, 90, 40, 30); GM.text('Score ' + score, W / 2 + 40, 40, 26);
    GM.rr(16, 70, W - 32, 88, 18, 'rgba(255,255,255,.8)');
    GM.text(visitor + ' wishes for:', 32, 92, 20, '#b06ad0', 'left', '800');
    wish.forEach((w, i) => { const ok = room[w.k] === w.v; GM.text((ok ? '✓ ' : '• ') + S[w.k].n[w.v], 32 + (i % 2) * 250, 120 + Math.floor(i / 2) * 26, 18, ok ? '#3fbf7f' : '#7a6a9a', 'left', '700'); });
    ctx.save(); ctx.translate(RX, RY); GM.rr(-4, -4, RW + 8, RH + 8, 18, '#fff'); ctx.beginPath(); ctx.rect(0, 0, RW, RH); ctx.clip();
    item('wall', room.wall); item('floor', room.floor);
    for (const k of ['window', 'art', 'rug', 'lamp', 'bed', 'plant', 'pet']) if (room[k] >= 0) item(k, room[k]);
    ctx.restore();
    if (st.scene === 'play') {
      for (let i = 0; i < 9; i++) { const r = tabRect(i); GM.rr(r.x, r.y, r.w, r.h, 14, i === tab ? '#ff8fb8' : 'rgba(255,255,255,.7)'); GM.text(TABS[i], r.x + r.w / 2, r.y + r.h / 2, 19, i === tab ? '#fff' : '#9a7ab8', 'center', '800'); }
      const k = ORDER[tab];
      for (let j = 0; j < 5; j++) {
        const r = cellRect(j); if (j >= nVar(k)) { GM.rr(r.x, r.y, r.w, r.h, 16, 'rgba(255,255,255,.35)'); GM.text('✦', r.x + 48, r.y + 40, 30, '#ffd86b'); GM.text('Sparkle', r.x + 48, r.y + 76, 15, '#fff', 'center', '700'); continue; }
        GM.rr(r.x, r.y, r.w, r.h, 16, '#fffaf6', room[k] === j ? '#ff6fa5' : '#ead8f0'); swatch(k, j, r.x + 6, r.y + 6, r.w - 12, r.h - 12);
      }
      GM.text(room[k] >= 0 ? S[k].n[room[k]] : 'Tap an item to place it', W / 2, PAN + 216, 19, '#fff', 'center', '700');
      GM.rr(sparkBtn.x, sparkBtn.y, sparkBtn.w, 58, 18, sparkle ? 'rgba(160,140,200,.4)' : '#3fbf7f'); GM.text(sparkle ? 'Sparkle set owned' : 'AD: Sparkle set', sparkBtn.x + 130, sparkBtn.y + 29, 22);
      GM.rr(doneBtn.x, doneBtn.y, doneBtn.w, 58, 18, '#ff8fb8'); GM.text('Done!', doneBtn.x + 110, doneBtn.y + 29, 28);
    }
    if (banner) { GM.rr(40, 360, W - 80, 110, 24, 'rgba(255,255,255,.9)'); GM.text(bannerTxt, W / 2, 415, 34, '#ff6fa5'); }
    GM.drawOverlay();
  }
});
