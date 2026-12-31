/* Sprite check viewer: plays every animation from src/sprites/max.js at 1x and 4x. */
{
  const G = window.MAXGAME, sheet = new G.spriteTools.Sheet(G.sprites.max), A = sheet.anims, POWERS = G.palette.POWERS;
  const $ = s => document.querySelector(s), DPR = Math.max(1, Math.round(window.devicePixelRatio || 1)), CSS = 1 / (window.devicePixelRatio || 1);
  const state = { play: !matchMedia('(prefers-reduced-motion: reduce)').matches, face: 'R', speed: 1, power: 'auto', back: 'day', box: false };
  const BACK = {
    day: ['#8ED6EE', '#9BDCF1', '#8FD694', '#5fae72'], night: ['#2b2350', '#261f47', '#6b5a9e', '#473a75'],
    dark: ['#15132a', '#110f22', '#3B2F5C', '#261f3e'], snow: ['#8FB8DE', '#9cc3e6', '#DFF3FF', '#b5d2ea'],
  };
  const GROUPS = [
    ['Everyday moves', 'Standing, walking and everything his feet do.', 'basics'],
    ['In the air and water', 'Jumps, falls, glides, climbs and swims.', 'air'],
    ['Pillow, bumps and big moments', 'Attack, getting hurt, losing and winning.', 'action'],
    ['The ten powers', 'Each power has its own animation, pajama color and glow. His face, hair and skin never change.', 'powers'],
    ['Gravity Flip on the ceiling', 'Drawn again with the light still coming from the top left, not simply turned over.', 'ceiling'],
  ];
  const ticksOf = a => a.t || a.R.map(() => a.hold || 6);
  const powerOf = a => state.power === 'auto' ? a.power || 'none' : state.power;
  const cards = [];

  /** Frame index inside the play order for a time in 60ths of a second. */
  function frameAt(a, tick) {
    const t = ticksOf(a), seq = a.seq || t.map((_, i) => i), total = seq.reduce((s, i) => s + t[i], 0), pause = a.loop === false ? 45 : 0;
    let k = tick % (total + pause);
    for (const i of seq) { if (k < t[i]) return i; k -= t[i]; }
    return seq[seq.length - 1];
  }
  /** floor: moves that start on the ground and then leave it. roof: how far above the floor the ceiling hangs. */
  const hasFloor = a => a.ground !== false || !!a.floor;
  function bounds(a) {
    let l = 0, r = 0, u = 0, d = 0;
    for (const id of a.R.concat(a.L)) { const f = sheet.data.frames[id]; l = Math.max(l, f[2]); r = Math.max(r, f[0] - f[2]); u = Math.max(u, f[3]); d = Math.max(d, f[1] - f[3]); }
    return a.ceiling ? { half: Math.max(l, r) + 3, up: u + 8, down: d + 4 } : { half: Math.max(l, r) + 3, up: Math.max(u + 4, a.roof ? a.roof + 7 : 0), down: d + (hasFloor(a) ? 7 : 4) };
  }
  function drawCard(c, force) {
    const a = c.a, i = c.frozen >= 0 ? c.frozen : frameAt(a, c.tick), id = a[state.face][i], power = powerOf(a), pulse = power !== 'none' && (c.tick >> 3) % 2;
    const sig = [i, state.face, power, state.back, state.box, pulse].join(); if (!force && sig === c.sig) return; c.sig = sig;
    const b = c.b, x = c.cx, back = BACK[state.back], z = DPR;
    const paint = (scale, ox, oy, w, h, clipX) => {
      const off = c.off; off.width = w; off.height = h; const o = off.getContext('2d'), big = scale > z, gy = a.ceiling ? b.up : h - b.down - (big && a.roof ? c.extra >> 1 : 0);
      o.fillStyle = back[0]; o.fillRect(0, 0, w, h); o.fillStyle = back[1]; for (let yy = 0; yy < h; yy += 8) for (let xx = (yy >> 3) % 2 * 8; xx < w; xx += 16) o.fillRect(xx, yy, 8, 8);
      if (a.roof) { o.fillStyle = back[3]; big ? o.fillRect(0, 0, w, gy - a.roof - 1) : o.fillRect(0, gy - a.roof - 8, w, 7); o.fillStyle = back[2]; o.fillRect(0, gy - a.roof - 3, w, 2); }
      if (hasFloor(a)) {
        o.fillStyle = back[3]; a.ceiling ? o.fillRect(0, 0, w, gy) : o.fillRect(0, gy, w, h - gy); o.fillStyle = back[2]; o.fillRect(0, a.ceiling ? gy - 2 : gy, w, 2);
        if (a.speed) { const dir = state.face === 'R' ? 1 : -1, s = ((c.dist * dir) % 12 + 12) % 12; for (let xx = -12; xx < w + 12; xx += 12) o.fillRect(Math.round(xx - s), a.ceiling ? gy - 5 : gy + 2, 3, 3); }
      }
      const mid = clipX;
      if (power !== 'none' && POWERS[power].glow) { o.globalAlpha = pulse ? 1 : 0.75; sheet.drawGlow(o, id, mid, gy, POWERS[power].glow); o.globalAlpha = 1; }
      sheet.draw(o, id, mid, gy, power);
      if (state.box && a.box) { const [b0, by, bw, bh] = a.boxes ? a.boxes[i] : a.box, bx = state.face === 'R' ? b0 : -b0; o.strokeStyle = '#FF3E7F'; o.lineWidth = 1; o.strokeRect(mid - bw / 2 + bx + 0.5, (a.ceiling ? gy : gy + by - bh) + 0.5, bw - 1, bh - 1); }
      x.drawImage(off, 0, 0, w, h, ox, oy, w * scale, h * scale);
    };
    x.imageSmoothingEnabled = false;
    const h = b.up + b.down + c.extra, W4 = c.wide, small = b.half * 2;
    if (c.stack) { paint(4 * z, 0, h * z, W4, h, W4 >> 1); paint(z, 0, 0, W4 * 4, h, W4 * 2); }
    else { paint(4 * z, small * z, 0, W4, h, W4 >> 1); paint(z, 0, 0, small, h * 4, b.half); }
    c.strip.forEach((e, k) => e.classList.toggle('at', k === i));
    c.label.textContent = state.box && !a.box ? 'Nothing can hit him here' : `Frame ${i + 1} of ${a.R.length}`;
  }
  function fit(c) {
    const css = c.box.clientWidth; if (!css) return; const b = c.b, dev = Math.floor(css / CSS), h = b.up + b.down + c.extra, small = b.half * 2;
    c.stack = dev < (b.half * 2 * 4 + small) * DPR;
    c.wide = c.stack ? Math.ceil(dev / (4 * DPR)) : Math.ceil((dev - small * DPR) / (4 * DPR));
    c.box.classList.toggle('stack', c.stack); c.cv.width = dev; c.cv.height = h * (c.stack ? 5 : 4) * DPR; c.cv.style.width = dev * CSS + 'px'; c.cv.style.height = c.cv.height * CSS + 'px';
    drawCard(c, true);
  }
  /** Cards that share a row get stages of the same height: the shorter ones show more sky. */
  function fitAll() {
    for (const c of cards) { c.extra = 0; fit(c); }
    const gaps = cards.map(c => c.box.clientWidth ? c.strip[0].parentNode.offsetTop - c.box.offsetTop - c.box.offsetHeight : 0);
    cards.forEach((c, k) => { const more = Math.floor(gaps[k] / (c.stack ? 5 : 4)); if (more > 0) { c.extra = more; fit(c); } });
  }
  function thumbs(c) {
    const a = c.a, b = c.b, ids = a[state.face], power = powerOf(a);
    c.strip.forEach((btn, k) => {
      const cv = btn.firstChild, z = 2; cv.width = b.half * 2; cv.height = a.ceiling ? b.up + b.down - 8 : b.up + 2; cv.style.width = cv.width * z + 'px'; cv.style.height = cv.height * z + 'px';
      const o = cv.getContext('2d'); sheet.draw(o, ids[k], b.half, a.ceiling ? b.up - 6 : b.up, power);
    });
  }
  function build() {
    const root = $('#groups'); let total = 0, moves = 0;
    for (const [title, text, g] of GROUPS) {
      const names = Object.keys(A).filter(n => A[n].group === g); if (!names.length) continue;
      const s = document.createElement('section'); s.innerHTML = '<h2></h2><p></p><div class="grid"></div>'; s.children[0].textContent = title; s.children[1].textContent = text; root.append(s);
      for (const n of names) {
        const a = A[n], el = document.createElement('article'); el.innerHTML = '<div class="cap"><h3></h3><span></span></div><p></p><div class="stage"><canvas></canvas><b class="one">1x</b><b class="four">4x</b></div><div class="strip" tabindex="-1"></div>';
        el.querySelector('h3').textContent = a.label; el.querySelector('p').textContent = a.note || ''; s.lastChild.append(el);
        const c = { a, b: bounds(a), extra: 0, el, box: el.querySelector('.stage'), cv: el.querySelector('canvas'), off: document.createElement('canvas'), tick: 0, dist: 0, frozen: -1, seen: true, label: el.querySelector('.cap span'), strip: [] };
        c.cx = c.cv.getContext('2d');
        a.R.forEach((_, k) => {
          const btn = document.createElement('button'); btn.type = 'button'; btn.append(document.createElement('canvas'), String(k + 1)); btn.setAttribute('aria-label', `${a.label} frame ${k + 1}`);
          btn.onclick = () => { c.frozen = c.frozen === k ? -1 : k; drawCard(c, true); }; el.querySelector('.strip').append(btn); c.strip.push(btn);
        });
        el.dataset.name = n; c.box.classList.toggle('ceil', !!a.ceiling); cards.push(c); total += a.R.length; moves++;
      }
    }
    $('#count').textContent = `${moves} animations, ${total} frames, each drawn for both facings. Every pixel is stored as data in src/sprites/max.js.`;
  }

  // ---- moving test scene -----------------------------------------------------------------------------------------
  const scene = $('#scene'), sx = scene.getContext('2d'), low = document.createElement('canvas'), lx = low.getContext('2d');
  const stars = Array.from({ length: 90 }, (_, i) => [(i * 97 + (i * i * 31) % 211) % 640, (i * 53 + (i * i * 17) % 97) % 150, i % 7]);
  const hero = { x: 40, y: 0, vx: 0, vy: 0, dir: 1, act: 'walk', tick: 0, left: 0, step: 0 };
  const PLAN = [['walk', 150], ['run', 120], ['jump', 0], ['run', 60], ['swing', 0], ['idle', 110], ['turn', 0], ['run', 130], ['jump', 0], ['walk', 90], ['crouch', 40], ['idle', 60], ['turn', 0]].filter(p => A[p[0]]);
  function setAct(n) { hero.act = n; hero.tick = 0; }
  const lenOf = n => { const a = A[n], t = ticksOf(a); return (a.seq || t.map((_, i) => i)).reduce((s, i) => s + t[i], 0); };
  function plan() { const [n, d] = PLAN[hero.step++ % PLAN.length]; hero.left = d || lenOf(n); if (n === 'jump') { hero.vy = -4.4; hero.left = 999; } if (n === 'turn') hero.vx = 0; setAct(n); }
  function stepScene() {
    const h = hero, spd = h.act === 'walk' ? A.walk.speed : h.act === 'run' ? A.run.speed : ['jump', 'fall', 'glide'].includes(h.act) ? A.run.speed : 0;
    h.x += spd * h.dir; h.tick++; h.left--;
    if (h.act === 'jump' || h.act === 'fall') { h.vy += 0.2; h.y += h.vy; if (h.vy > 0 && h.act === 'jump') setAct('fall'); if (h.y >= 0) { h.y = 0; h.vy = 0; h.left = lenOf('land'); setAct('land'); } }
    else if (h.left <= 0) { if (h.act === 'turn') h.dir *= -1; plan(); }
  }
  function drawScene(t) {
    const z = 4 * DPR, dw = Math.floor(scene.clientWidth / CSS), dh = Math.floor(scene.clientHeight / CSS), zoom = Math.max(2 * DPR, Math.min(z, Math.floor(dh / 84))), w = Math.ceil(dw / zoom), h = Math.ceil(dh / zoom);
    if (scene.width !== dw || scene.height !== dh) { scene.width = dw; scene.height = dh; }
    if (low.width !== w || low.height !== h) { low.width = w; low.height = h; }
    const g = h - 15; let cam = Math.round(hero.x - w / 2);
    lx.fillStyle = '#0a1033'; lx.fillRect(0, 0, w, h); lx.fillStyle = '#121745'; lx.fillRect(0, h * 0.35 | 0, w, h); lx.fillStyle = '#1e1c55'; lx.fillRect(0, h * 0.62 | 0, w, h);
    for (const [x, y, k] of stars) { const X = ((x - cam * 0.06) % 640 + 640) % 640 | 0; if (X < w && y < g - 18) { lx.fillStyle = (t / 24 + k | 0) % 9 ? k > 4 ? '#DCE9FF' : '#6f8fdc' : '#FFFFFF'; lx.fillRect(X, y, 1, 1); if (k === 6 && (t / 24 | 0) % 9 < 2) { lx.fillRect(X - 1, y, 3, 1); lx.fillRect(X, y - 1, 1, 3); } } }
    const mx = w - 34 - (cam * 0.02 % 6 | 0); lx.fillStyle = '#FFE27A'; for (let y = -9; y <= 9; y++) { const r = Math.floor(Math.sqrt(92 - y * y)); lx.fillRect(mx - r, 16 + y, r * 2, 1); } lx.fillStyle = '#0a1033'; for (let y = -8; y <= 8; y++) { const r = Math.floor(Math.sqrt(70 - y * y)); lx.fillRect(mx + 4 - r, 13 + y, r * 2, 1); }
    const hill = (p, amp, base, col, edge) => { for (let x = 0; x < w; x++) { const X = x + cam * p, y = Math.round(base + Math.sin(X / 31) * amp + Math.sin(X / 13 + 2) * amp * 0.35); lx.fillStyle = edge; lx.fillRect(x, y, 1, 2); lx.fillStyle = col; lx.fillRect(x, y + 2, 1, h - y); } };
    hill(0.25, 6, g - 20, '#2e2560', '#43377f'); hill(0.5, 4, g - 7, '#3b2f74', '#574896');
    // quilted pillow ground in World 1 colors, so the blue pajamas stay easy to see
    for (let x = -(((cam % 16) + 16) % 16); x < w; x += 16) {
      const n = Math.floor((x + cam) / 16), odd = n & 1;
      lx.fillStyle = odd ? '#F7A8B8' : '#FFF3D6'; lx.fillRect(x, g, 16, h); lx.fillStyle = odd ? '#FFC9D2' : '#FFFFFF'; lx.fillRect(x, g + 1, 15, 2); lx.fillRect(x, g + 1, 1, 12);
      lx.fillStyle = odd ? '#D9798F' : '#E2C9A8'; lx.fillRect(x + 14, g + 2, 1, 11); lx.fillRect(x + 1, g + 12, 14, 1); lx.fillStyle = '#7A3B5C'; lx.fillRect(x + 15, g + 1, 1, h); lx.fillRect(x, g, 16, 1);
      lx.fillStyle = odd ? '#D9798F' : '#E2C9A8'; lx.fillRect(x + 7, g + 6, 2, 2); lx.fillStyle = '#FFFFFF'; lx.fillRect(x + 7, g + 6, 1, 1);
    }
    const a = A[hero.act], i = a.loop === false ? (() => { const tt = ticksOf(a), s = a.seq || tt.map((_, q) => q); let k = hero.tick; for (const q of s) { if (k < tt[q]) return q; k -= tt[q]; } return s[s.length - 1]; })() : frameAt(a, hero.tick);
    sheet.draw(lx, a[hero.dir > 0 ? 'R' : 'L'][i], Math.round(hero.x) - cam, g + Math.round(hero.y), 'none');
    sx.imageSmoothingEnabled = false; sx.drawImage(low, 0, 0, w, h, 0, 0, w * zoom, h * zoom);
  }

  // ---- loop and controls -------------------------------------------------------------------------------------------
  let last = 0, acc = 0, clock = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(100, now - last); last = now; if (!state.play) return;
    acc += dt * 0.06 * state.speed; let n = 0; while (acc >= 1 && n < 8) { acc--; n++; }
    if (!n) return;
    for (let k = 0; k < n; k++) { clock++; stepScene(); }
    if (scrollY < scene.clientHeight) drawScene(clock);
    for (const c of cards) { c.tick += n; c.dist += (c.a.speed || 0) * n; if (c.seen) drawCard(c, !!c.a.speed && c.frozen < 0); }
  }
  const redraw = () => { cards.forEach(c => { thumbs(c); drawCard(c, true); }); drawScene(clock); };
  build();
  for (const [id, p] of [['auto', { name: 'Match the move' }], ...Object.entries(POWERS)]) { const o = document.createElement('option'); o.value = id; o.textContent = p.name; $('#power').append(o); }
  const seg = (id, key, conv) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const q of $(id).children) q.classList.toggle('on', q === b); state[key] = conv(b.dataset.v); redraw(); });
  seg('#face', 'face', String); seg('#speed', 'speed', Number);
  const setPlay = v => { state.play = v; $('#play').textContent = v ? 'Pause' : 'Play'; };
  $('#play').onclick = () => setPlay(!state.play); setPlay(state.play);
  $('#power').onchange = e => { state.power = e.target.value; redraw(); }; $('#back').onchange = e => { state.back = e.target.value; redraw(); }; $('#box').onchange = e => { state.box = e.target.checked; redraw(); };
  const seenBy = new IntersectionObserver(es => { for (const e of es) { const c = cards.find(q => q.el === e.target); c.seen = e.isIntersecting; if (c.seen) drawCard(c, true); } }, { rootMargin: '200px' });
  let wide = 0; const resizer = new ResizeObserver(() => { const w = $('#groups').clientWidth; if (w !== wide) { wide = w; fitAll(); } });
  cards.forEach(c => { thumbs(c); seenBy.observe(c.el); });
  fitAll(); resizer.observe($('#groups')); if (document.fonts) document.fonts.ready.then(fitAll);
  plan(); drawScene(0); requestAnimationFrame(loop);
  window.__sheet = { state, cards, redraw, sheet };
}
