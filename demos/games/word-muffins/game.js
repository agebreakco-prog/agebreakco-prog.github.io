/* Kit add-on: pause button (top-left) + P/Esc key, auto-pause when the tab is hidden,
   raw 'key' events, GM.timeScale (test fast-forward). Works on top of gm.js. */
(function () {
  const { W, H, ctx } = GM;
  const cv = document.getElementById('c');
  const pb = { x: 14, y: 14, w: 56, h: 56 };
  let userPause = false, justPaused = false;
  GM.timeScale = 1;
  const playing = () => GM.state && GM.state.scene === 'play' && !GM.offerState;
  GM.setPause = function (on) {
    if (on && !playing()) return;
    userPause = on; GM.paused = on; justPaused = on;
    if (on) setTimeout(() => { justPaused = false; }, 30);
  };
  GM.on('down', p => { if (p.consumed || p.key) return; if (playing() && GM.hit(pb, p)) { p.consumed = true; GM.setPause(true); } });
  cv.addEventListener('pointerdown', () => { if (userPause && !justPaused) GM.setPause(false); });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' || ((e.key === 'p' || e.key === 'P') && !GM.pKeyFree)) { GM.setPause(!userPause); return; }
    if (userPause) { if (e.key === ' ' || e.key === 'Enter') GM.setPause(false); return; }
    if (!GM.paused) GM.emit('key', e.key);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing()) GM.setPause(true); });
  const start = GM.start;
  GM.start = function (g) {
    start({
      update(dt) { g.update(dt * GM.timeScale); },
      draw() {
        g.draw();
        if (!playing() && !userPause) return;
        if (userPause) {
          ctx.fillStyle = 'rgba(20,10,40,.66)'; ctx.fillRect(0, 0, W, H);
          GM.text('Paused', W / 2, H / 2 - 60, 64);
          GM.text('Tap or press P to resume', W / 2, H / 2 + 20, 28, '#ffe9f3', 'center', '600');
        }
        GM.rr(pb.x, pb.y, pb.w, pb.h, 16, 'rgba(90,60,130,.35)');
        ctx.fillStyle = '#fff';
        if (userPause) { ctx.beginPath(); ctx.moveTo(34, 28); ctx.lineTo(56, 42); ctx.lineTo(34, 56); ctx.fill(); }
        else { ctx.fillRect(30, 28, 8, 28); ctx.fillRect(46, 28, 8, 28); }
      }
    });
  };
})();

// Word Muffins: each muffin in the tray carries a letter. Tap them in the right order to unscramble the cozy word before the oven timer runs out.
const { W, H, ctx } = GM;
GM.pKeyFree = true; // letters are typed, so only Esc pauses
const L4 = 'bake,bowl,cake,warm,soft,nest,moon,star,leaf,rain,snow,tree,home,book,lamp,sofa,sock,boot,coat,mint,plum,pear,lime,rose,lily,fern,moss,pond,duck,frog,bear,deer,lamb,goat,kite,bell,song,tune,drum,harp,gift,card,ribbon,wool,yarn,silk,lace,blue,pink,gold,ruby,jade,milk,soup,rice,corn,bean,nuts,honey,jam,tart,pie,bun,roll,mug,cup,tea,nap,hug,joy,glow,wish,kind,calm,cozy,fire,wood,hill,lake,farm,barn,seed,bud,stem,petal,wind,wave,sand,shell,boat,ship,sail,cart,path,gate,door,roof,wall,step,mitt,scarf,hat,rug,bed,quilt,pillow,dream,sleep,smile,laugh,dance,sing,play,read,draw,swim,walk,ride,cook,sew,knit,mend,grow,pick,fold,wrap,bow,tag,box,jar,tin,pan,pot,lid,fork,dish,oven,salt,herb,sage,dill,leek,kale,beet,fig,date,kiwi,lemon,mango,peach,apple,grape,melon,berry,cherry,cocoa,toast,bread,scone,cream,sugar,spice,syrup,maple,acorn,pine,cedar,birch,maple,robin,finch,swan,owl,fox,hare,mole,vole,wren,lark,dove,bunny,kitty,puppy,pony,panda,koala,otter,sheep,horse,mouse,tiger,zebra,whale,crab,seal,frost,cloud,storm,sunny,misty,breeze,garden,flower,meadow,forest,river,island,valley,candle,basket,teapot,kettle,cookie,muffin,donut,waffle,butter,cheese,pickle,carrot,potato,tomato,pepper,onion,garlic,ginger,cinnamon,vanilla,blanket,slipper,sweater,mitten,window,cottage,cabin,chair,table,shelf,clock,mirror,parcel,letter,stamp,pencil,crayon,paper,story,poem,music,piano,violin,guitar,flute,bubble,button,pocket,zipper,velvet,cotton,linen,wonder,gentle,happy,lucky,sweet,merry,jolly,bright,golden,silver,purple,yellow,orange,violet,coral,lilac,peony,tulip,daisy,poppy,orchid,clover,thyme,basil,mint'.split(',').filter(w => w.length >= 4 && w.length <= 6);
const DICT = new Set(L4);
const BY = { 4: [], 5: [], 6: [] }; for (const w of DICT) BY[w.length].push(w);
const sortL = w => w.split('').sort().join('');
const MY = 640, SLOT_Y = 470;
let word, tray, picked, time, score, streak, solved, level, endT, contUsed, popups, shakeT, okT, steam, usedRecent, timeMax;
function pickLen() { if (level <= 3) return 4; if (level <= 7) return Math.random() < .6 ? 5 : 4; return Math.random() < .5 ? 6 : 5; }
function newWord() {
  const len = pickLen(); let w;
  for (let t = 0; t < 30; t++) { w = BY[len][GM.ri(0, BY[len].length - 1)]; if (!usedRecent.includes(w)) break; }
  usedRecent.push(w); if (usedRecent.length > 40) usedRecent.shift();
  word = w; picked = []; scramble();
}
function scramble() {
  let s;
  for (let t = 0; t < 20; t++) { s = word.split('').sort(() => Math.random() - .5); if (!DICT.has(s.join(''))) break; }
  const n = s.length, gap = Math.min(86, 480 / n);
  tray = s.map((ch, i) => ({ ch, x: W / 2 + (i - (n - 1) / 2) * gap, used: false, bob: Math.random() * 6 }));
  picked = [];
}
function reset() { time = 40; timeMax = 60; score = 0; GM.score = 0; streak = 0; solved = 0; level = 1; endT = 0; contUsed = false; popups = []; shakeT = 0; okT = 0; usedRecent = []; newWord(); }
steam = Array.from({ length: 8 }, (_, i) => ({ x: 120 + i * 40, y: 820 + (i * 17) % 60, p: i }));
const st = GM.flow({
  id: 'wordmuffins', title: 'Word Muffins', reset, titleSize: 58,
  help: ['Each muffin carries one letter', 'Tap them in order to spell the word', 'Right words add oven time', 'Shuffle is free, Hint and Skip cost time'],
  demo: () => { score = 48; GM.score = score; solved = 9; level = 5; time = 31; word = 'cocoa'; scramble(); tray = 'oacoc'.split('').map((ch, i) => ({ ch, x: W / 2 + (i - 2) * 86, used: i === 1 || i === 2, bob: i })); picked = [2, 1]; tray[2].ch = 'c'; tray[1].ch = 'o'; tray[0].ch = 'a'; }
});
reset();
const BTN = [{ id: 'shuffle', label: 'Shuffle', x: 30, y: 770, w: 150, h: 62, c: '#b9a6ff' }, { id: 'hint', label: 'Hint -4s', x: 195, y: 770, w: 150, h: 62, c: '#7fd6a8' }, { id: 'skip', label: 'Skip -6s', x: 360, y: 770, w: 150, h: 62, c: '#ff9ec0' }];
function slotX(i) { const n = word.length, gap = Math.min(80, 460 / n); return W / 2 + (i - (n - 1) / 2) * gap; }
function busy() { return st.scene !== 'play' || GM.offerState || endT > 0 || okT > 0; }
function pick(i) {
  if (tray[i].used) return; tray[i].used = true; picked.push(i); GM.sfx.tap();
  if (picked.length === word.length) check();
}
function unpickFrom(k) { while (picked.length > k) tray[picked.pop()].used = false; GM.beep(380, .05, 'square', .05); }
function check() {
  const g = picked.map(i => tray[i].ch).join('');
  if (DICT.has(g) && sortL(g) === sortL(word)) {
    streak++; solved++; level = 1 + Math.floor(solved / 3);
    const pts = (g.length - 3) * 3 + Math.min(streak, 5); score += pts; GM.score = score;
    time = Math.min(timeMax, time + 3 + g.length);
    popups.push({ x: W / 2, y: SLOT_Y - 70, t: 1.2, txt: (g === word ? 'Yum! +' : 'Also a word! +') + pts, c: '#ffe36b' });
    GM.sfx.good(); okT = .7; for (const i of picked) GM.burst(tray[i].x, MY, '#ffd86b', 6);
    if (solved % 10 === 0) GM.ad();
  } else {
    streak = 0; time -= 3; shakeT = .4; GM.sfx.bad();
    popups.push({ x: W / 2, y: SLOT_Y - 70, t: 1, txt: 'Not a word  -3s', c: '#ff8fa8' });
    setTimeout(() => { if (picked.length === word.length) unpickFrom(0); }, 350);
  }
}
function button(id) {
  if (id === 'shuffle') { const ch = tray.map(t => t.ch).sort(() => Math.random() - .5); unpickFrom(0); tray.forEach((t, i) => t.ch = ch[i]); GM.sfx.tap(); }
  else if (id === 'hint') {
    let k = 0; while (k < picked.length && tray[picked[k]].ch === word[k]) k++;
    if (k >= word.length) return; unpickFrom(k);
    const i = tray.findIndex(t => !t.used && t.ch === word[k]); time -= 4;
    popups.push({ x: W / 2, y: 300, t: .8, txt: '-4s', c: '#ff8fa8' }); if (i >= 0) pick(i);
  } else if (id === 'skip') {
    time -= 6; streak = 0; popups.push({ x: W / 2, y: SLOT_Y - 70, t: 1, txt: 'It was ' + word.toUpperCase(), c: '#ffffff' }); newWord(); GM.beep(300, .12, 'triangle', .08);
  }
}
GM.on('down', p => {
  if (p.consumed || busy() || p.key) return;
  for (const b of BTN) if (GM.hit(b, p)) { button(b.id); return; }
  for (let i = 0; i < tray.length; i++) if (Math.abs(p.x - tray[i].x) < 40 && Math.abs(p.y - MY) < 50) { pick(i); return; }
  for (let k = 0; k < picked.length; k++) if (Math.abs(p.x - slotX(k)) < 34 && Math.abs(p.y - SLOT_Y) < 40) { unpickFrom(k); return; }
});
GM.on('key', k => {
  if (busy()) return;
  if (k === 'Backspace') { if (picked.length) unpickFrom(picked.length - 1); return; }
  if (k === '1') return button('shuffle'); if (k === '2') return button('hint'); if (k === '3') return button('skip');
  if (k.length === 1) { const i = tray.findIndex(t => !t.used && t.ch === k.toLowerCase()); if (i >= 0) pick(i); }
});
function muffin(x, y, ch, used, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 40, 34, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = used ? '#d8c8e8' : '#ff9ec0'; ctx.beginPath(); ctx.moveTo(-30, 2); ctx.lineTo(30, 2); ctx.lineTo(22, 40); ctx.lineTo(-22, 40); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 11, 4); ctx.lineTo(i * 8.5, 38); ctx.stroke(); }
  ctx.fillStyle = used ? '#efe6f5' : '#c98a5a'; ctx.beginPath(); ctx.arc(-14, 0, 18, Math.PI, 0); ctx.arc(14, 0, 18, Math.PI, 0); ctx.arc(0, -10, 20, Math.PI, 0); ctx.fill(); ctx.fillRect(-32, -2, 64, 6);
  if (!used) { ctx.fillStyle = '#fff3e6'; ctx.beginPath(); ctx.arc(-8, -18, 12, Math.PI, 0); ctx.arc(8, -16, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(-20, -18, 40, 8); }
  if (!used) GM.text(ch.toUpperCase(), 0, -8, 34, '#7a3b4f');
  ctx.restore();
}
GM.start({
  update(dt) {
    shakeT = Math.max(0, shakeT - dt);
    for (const p of popups) { p.t -= dt * .9; p.y -= 25 * dt; } popups = popups.filter(p => p.t > 0);
    for (const s of steam) { s.y -= 20 * dt; if (s.y < 760) s.y = 880; }
    if (st.scene !== 'play' || GM.offerState) return;
    if (endT > 0) {
      endT -= dt;
      if (endT <= 0) {
        if (!contUsed && score >= 20) GM.offer({ title: 'Oven timer rang!', sub: 'Get 20 more seconds to keep baking?', yes: 'Continue', onYes: () => { contUsed = true; time = 20; newWord(); }, onNo: () => GM.gameOver(score) });
        else GM.gameOver(score);
      }
      return;
    }
    if (okT > 0) { okT -= dt; if (okT <= 0) newWord(); }
    time -= dt * (1 + Math.min(.5, level * .03));
    if (time <= 0) { time = 0; endT = .8; GM.sfx.bad(); popups.push({ x: W / 2, y: 300, t: 1.2, txt: 'Ding! Time is up', c: '#ffffff' }); }
  },
  draw() {
    // bakery wall + counter
    GM.bg('#ffe3ec', '#ffd1b8');
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 0; x < W; x += 54) ctx.fillRect(x, 0, 27, 560);
    ctx.fillStyle = '#ffb3c9'; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 60, 26); ctx.arc(x + 30, 26, 30, 0, Math.PI); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (let x = 0; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 60, 26); ctx.arc(x + 30, 26, 30, 0, Math.PI); ctx.fill(); }
    // oven timer dial
    const k = time / timeMax;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, 210, 66, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffb3c9'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = time < 10 ? '#ff8fa8' : '#9be5b5'; ctx.beginPath(); ctx.moveTo(W / 2, 210); ctx.arc(W / 2, 210, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, k)); ctx.fill();
    GM.text(String(Math.ceil(time)), W / 2, 212, 40, '#7a3b4f');
    GM.text(String(score), W / 2, 82, 46, '#7a3b4f');
    if (st.scene === 'play' && streak > 1) GM.text('Streak x' + streak, W / 2, 128, 22, '#c9578a', 'center', '700');
    const sx = shakeT > 0 ? Math.sin(shakeT * 60) * 8 : 0;
    // answer slots
    ctx.save(); ctx.translate(sx, 0);
    for (let i = 0; i < word.length; i++) {
      const x = slotX(i); GM.rr(x - 30, SLOT_Y - 36, 60, 72, 14, i < picked.length ? '#fff' : 'rgba(255,255,255,.55)', '#ffb3c9');
      if (i < picked.length) GM.text(tray[picked[i]].ch.toUpperCase(), x, SLOT_Y, 40, okT > 0 ? '#3fa86b' : '#7a3b4f');
    }
    ctx.restore();
    GM.text(word.length + ' letters', W / 2, SLOT_Y + 62, 20, '#a0607a', 'center', '700');
    // counter + tray
    ctx.fillStyle = '#c98a5a'; ctx.fillRect(0, 560, W, 400); ctx.fillStyle = '#b5774a'; for (let y = 600; y < H; y += 52) ctx.fillRect(0, y, W, 3);
    ctx.fillStyle = '#e8d6c0'; ctx.fillRect(0, 556, W, 10);
    GM.rr(20, MY - 46, W - 40, 112, 20, '#d0d6e0'); GM.rr(28, MY - 40, W - 56, 100, 16, '#e8edf5');
    for (let i = 0; i < tray.length; i++) { const t = tray[i]; muffin(t.x, MY + Math.sin(GM.t * 2 + t.bob) * 2, t.ch, t.used, 1); }
    for (const b of BTN) { GM.rr(b.x, b.y + 5, b.w, b.h, 20, 'rgba(0,0,0,.18)'); GM.rr(b.x, b.y, b.w, b.h, 20, b.c); GM.text(b.label, b.x + b.w / 2, b.y + b.h / 2, 24); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (const s of steam) { ctx.beginPath(); ctx.arc(s.x + Math.sin(GM.t + s.p) * 6, s.y + 50, 8, 0, 7); ctx.fill(); }
    if (st.scene === 'play' && solved < 1) GM.text('Tap the muffins in order to spell a word', W / 2, 890, 21, '#fff3e6', 'center', '700');
    for (const p of popups) { ctx.globalAlpha = Math.max(0, p.t); GM.text(p.txt, p.x, p.y, 30, p.c); ctx.globalAlpha = 1; }
    GM.drawOverlay();
  }
});
