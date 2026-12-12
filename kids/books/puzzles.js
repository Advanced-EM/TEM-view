// The puzzles in the Zip and Friends activity books. A page asks for one with a data attribute, for example
// <svg data-maze="8,7,3"></svg>, and this file draws it. Every puzzle uses a seeded random number, so the same
// book prints the same way each time and the answers on the last page stay right.
import './cast.js';
import { drawQR } from '../qr.js';

const NS = 'http://www.w3.org/2000/svg', INK = '#1d2340';
const el = (parent, name, attrs = {}, text) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.appendChild(e); return e; };
const rng = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = (r, a) => a[Math.floor(r() * a.length)];
const all = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
const use = (id, size) => `<svg width="${size}" height="${size}"><use href="#${id}"/></svg>`;

// ---------------------------------------------------------------- maze: data-maze="columns,rows,seed" data-from data-to
all('[data-maze]', (svg) => {
  const [W, H, seed] = svg.dataset.maze.split(',').map(Number), C = 40, r = rng(seed);
  const right = Array.from({ length: H }, () => Array(W).fill(true)), down = Array.from({ length: H }, () => Array(W).fill(true));
  const seen = Array.from({ length: H }, () => Array(W).fill(false)), stack = [[0, 0]]; seen[0][0] = true;
  while (stack.length) {                                              // carve passages with a depth-first walk
    const [x, y] = stack[stack.length - 1];
    const next = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !seen[b][a]);
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = pick(r, next);
    if (a > x) right[y][x] = false; else if (a < x) right[y][a] = false; else if (b > y) down[y][x] = false; else down[b][x] = false;
    seen[b][a] = true; stack.push([a, b]);
  }
  let d = `M0 ${C} V${H * C} H${W * C} M${W * C} ${(H - 1) * C} V0 H0`;   // the frame, open at the start and the end
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (right[y][x] && x < W - 1) d += ` M${(x + 1) * C} ${y * C} v${C}`;
    if (down[y][x] && y < H - 1) d += ` M${x * C} ${(y + 1) * C} h${C}`;
  }
  svg.setAttribute('viewBox', `${-C * 1.9} -8 ${W * C + C * 3.7} ${H * C + 30}`);
  el(svg, 'path', { d, fill: 'none', stroke: INK, 'stroke-width': W > 12 ? 3.5 : 5, 'stroke-linecap': 'round' });
  el(svg, 'use', { href: `#${svg.dataset.from || 'zip'}`, x: -C * 1.85, y: -C * .35, width: C * 1.7, height: C * 1.7 });
  el(svg, 'use', { href: `#${svg.dataset.to || 'glow'}`, x: W * C + 6, y: (H - 1) * C - C * .35, width: C * 1.6, height: C * 1.6 });
});

// ---------------------------------------------------------------- dot to dot: data-dots="star|scope|magnet" data-step="2"
const SHAPES = {
  star: Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 36) * Math.PI / 180, R = i % 2 ? 22 : 52; return [60 + R * Math.cos(a), 60 + R * Math.sin(a)]; }),
  scope: [[40, 10], [60, 10], [60, 25], [70, 25], [70, 45], [62, 45], [62, 60], [75, 60], [75, 80], [62, 80], [62, 95], [85, 95], [85, 105], [15, 105], [15, 95], [38, 95], [38, 80], [25, 80], [25, 60], [38, 60], [38, 45], [30, 45], [30, 25], [40, 25]],
  magnet: [[10, 100], [10, 45], [14, 30], [24, 17], [38, 9], [50, 7], [62, 9], [76, 17], [86, 30], [90, 45], [90, 100], [68, 100], [68, 47], [61, 34], [50, 29], [39, 34], [32, 47], [32, 100]],
};
all('[data-dots]', (svg) => {
  const pts = SHAPES[svg.dataset.dots], step = Number(svg.dataset.step || 1);
  svg.setAttribute('viewBox', '-8 -6 126 124');
  pts.forEach(([x, y], i) => {
    // the number sits on the far side of the dot from the two lines that will meet there, so no line crosses it
    const unit = ([a, b]) => { const d = Math.hypot(x - a, y - b) || 1; return [(x - a) / d, (y - b) / d]; };
    const p = unit(pts[(i + pts.length - 1) % pts.length]), q = unit(pts[(i + 1) % pts.length]);
    let dx = p[0] + q[0], dy = p[1] + q[1]; if (Math.hypot(dx, dy) < .2) { dx = -p[1]; dy = p[0]; }
    const n = Math.hypot(dx, dy), out = 1;
    el(svg, 'circle', { cx: x, cy: y, r: i ? 1.5 : 2.4, fill: i ? INK : '#ef4444' });
    el(svg, 'text', { x: x + (dx / n) * 6.5 * out, y: y + (dy / n) * 6.5 * out + 1.6, 'text-anchor': 'middle', 'font-size': 4.6, 'font-weight': 700, 'font-family': 'Fredoka, sans-serif', fill: INK }, (i + 1) * step);
  });
});

// ---------------------------------------------------------------- small helpers written in the page
all('[data-count]', (d) => { const [id, n] = d.dataset.count.split(','); d.classList.add('count'); d.innerHTML = use(id, 44).repeat(Number(n)); });
all('[data-pattern]', (d) => { d.classList.add('pat'); d.innerHTML = d.dataset.pattern.split(' ').map((id) => (id === '?' ? '<i></i>' : use(id, 74))).join(''); });
all('[data-array]', (svg) => {                                         // rows × columns of atoms; a third number leaves one out
  const [R, C, gap] = svg.dataset.array.split(',').map(Number);
  svg.setAttribute('viewBox', `0 0 ${C * 26 + 4} ${R * 26 + 4}`);
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (y * C + x !== gap) el(svg, 'circle', { cx: 15 + x * 26, cy: 15 + y * 26, r: 10.5, fill: '#ffd23f', stroke: INK, 'stroke-width': 2.5 });
});
all('canvas[data-qr]', (c) => drawQR(c, 'https://advanced-em.github.io/TEM-view/kids/', 5));

// ---------------------------------------------------------------- word search: data-ws="size,seed" data-words="A B C" data-diag
all('[data-ws]', (div) => {
  const [N, seed] = div.dataset.ws.split(',').map(Number), words = div.dataset.words.split(' ');
  const dirs = div.dataset.diag != null ? [[1, 0], [0, 1], [1, 1]] : [[1, 0], [0, 1]];
  let grid;
  for (let attempt = 0; attempt < 200; attempt++) {
    const r = rng(seed + attempt * 7919); grid = Array.from({ length: N }, () => Array(N).fill(''));
    const ok = words.every((w) => {
      for (let t = 0; t < 300; t++) {
        const [dx, dy] = pick(r, dirs), x = Math.floor(r() * (N - dx * (w.length - 1))), y = Math.floor(r() * (N - dy * (w.length - 1)));
        if ([...w].every((ch, i) => { const g = grid[y + dy * i][x + dx * i]; return !g || g === ch; })) { [...w].forEach((ch, i) => { grid[y + dy * i][x + dx * i] = ch; }); return true; }
      }
      return false;
    });
    if (ok) { const f = rng(seed + 1); grid = grid.map((row) => row.map((ch) => ch || 'ABCDEFGHIJKLMNOPRSTUVWY'[Math.floor(f() * 23)])); break; }
  }
  div.classList.add('ws'); div.style.gridTemplateColumns = `repeat(${N}, var(--cell, 34px))`;
  div.innerHTML = grid.flat().map((ch) => `<span>${ch}</span>`).join('');
  div.insertAdjacentHTML('afterend', `<div class="words">${words.map((w) => `<span>${w}</span>`).join('')}</div>`);
});

// ---------------------------------------------------------------- colour by number: data-pixel="zip|maggie" data-sum
const PIX = {
  zip: ['....1111....', '..11111111..', '.1111111111.', '.1133113311.', '111321132111', '111331133111', '111111111111', '112111111211', '.1121111211.', '.1112222111.', '..11111111..', '....1111....'],
  maggie: ['....1111....', '..11111111..', '.1121111211.', '.1121111211.', '111113311111', '111133331111', '111133331111', '111113311111', '.1211111121.', '.1122222211.', '..11111111..', '....1111....'],
};
all('[data-pixel]', (svg) => {
  const rows = PIX[svg.dataset.pixel], S = 30, sum = svg.dataset.sum != null, r = rng(11), target = { 1: 10, 2: 12, 3: 15, 4: 20 };
  svg.setAttribute('viewBox', `-2 -2 ${rows[0].length * S + 4} ${rows.length * S + 4}`);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const n = ch === '.' ? 4 : Number(ch); let label = n;
    if (sum) { const t = target[n]; if (r() < .5) { const a = 1 + Math.floor(r() * (t - 1)); label = `${a}+${t - a}`; } else { const b = 1 + Math.floor(r() * 9); label = `${t + b}−${b}`; } }
    el(svg, 'rect', { x: x * S, y: y * S, width: S, height: S, fill: '#fff', stroke: INK, 'stroke-width': 1.2 });
    el(svg, 'text', { x: x * S + S / 2, y: y * S + S / 2 + (sum ? 3.2 : 5), 'text-anchor': 'middle', 'font-size': sum ? 9 : 14, 'font-weight': 600, 'font-family': 'Fredoka, sans-serif', fill: INK }, label);
  }));
  el(svg, 'rect', { x: 0, y: 0, width: rows[0].length * S, height: rows.length * S, fill: 'none', stroke: INK, 'stroke-width': 3.5, rx: 3 });
});

// ---------------------------------------------------------------- secret codes: data-code="THE MESSAGE" data-mul, with <div data-key> for the key
all('[data-code]', (div) => {
  const msg = div.dataset.code, mul = div.dataset.mul != null, r = rng(5), key = {};
  if (mul) {                                                           // each letter is a product from the times tables
    const products = [12, 14, 15, 16, 18, 20, 21, 24, 27, 28, 30, 32, 35, 36, 40, 42, 45, 48, 54, 56];
    [...new Set(msg.replace(/ /g, ''))].sort().forEach((ch, i) => { key[ch] = products[(i * 7) % products.length]; });
  } else for (let i = 0; i < 26; i++) key[String.fromCharCode(65 + i)] = i + 1;
  const clue = (ch) => {
    if (!mul) return key[ch];
    const n = key[ch], pairs = []; for (let a = 2; a <= 9; a++) if (n % a === 0 && n / a >= 2 && n / a <= 9) pairs.push(`${a}×${n / a}`);
    return pick(r, pairs);
  };
  div.classList.add('code');
  div.innerHTML = msg.split(' ').map((w) => `<div class="wd">${[...w].map((ch) => `<span>${clue(ch)}</span>`).join('')}</div>`).join('');
  const k = document.querySelector('[data-key]');
  if (k) { k.classList.add('key'); k.innerHTML = Object.entries(key).sort((a, b) => a[1] - b[1]).map(([ch, n]) => `<span>${n} = ${ch}</span>`).join(''); }
});

// ---------------------------------------------------------------- a board for giving Zip directions: data-board="Z..x/.x../...G"
all('[data-board]', (svg) => {
  const rows = svg.dataset.board.split('/'), S = 56, who = { Z: 'zip', G: 'glow', L: 'lenny', M: 'maggie', T: 'tip', P: 'puff' };
  svg.setAttribute('viewBox', `-2 -2 ${rows[0].length * S + 4} ${rows.length * S + 4}`);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    el(svg, 'rect', { x: x * S, y: y * S, width: S, height: S, fill: ch === 'x' ? '#dbe3f5' : '#fff', stroke: INK, 'stroke-width': 2 });
    if (who[ch]) el(svg, 'use', { href: `#${who[ch]}`, x: x * S + 6, y: y * S + 6, width: S - 12, height: S - 12 });
    else if (ch === 'x') { for (const [a, b, c] of [[18, 22, 8], [36, 30, 10], [24, 40, 6]]) el(svg, 'circle', { cx: x * S + a, cy: y * S + b, r: c, fill: '#fff', stroke: INK, 'stroke-width': 2 }); }
    else if (ch !== '.') el(svg, 'text', { x: x * S + S / 2, y: y * S + S / 2 + 9, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, 'font-family': 'Fredoka, sans-serif', fill: '#2457c5' }, ch);
  }));
});

// ---------------------------------------------------------------- spot the difference: data-spot="0" is the first picture, data-spot="4" changes four things
all('[data-spot]', (svg) => {
  const n = Number(svg.dataset.spot), on = (k) => n >= k;
  svg.setAttribute('viewBox', '0 0 300 250');
  el(svg, 'rect', { x: 2, y: 2, width: 296, height: 246, rx: 16, fill: '#eef4ff', stroke: INK, 'stroke-width': 4 });
  const put = (id, x, y, s, extra = {}) => el(svg, 'use', { href: `#${id}`, x, y, width: s, height: s, ...extra });
  put('tip', 14, 12, 70, on(5) ? { transform: 'rotate(180 49 47)' } : {});
  put('zip', 112, 14, 76);
  put(on(1) ? 'maggie' : 'lenny', 30, 96, 74);                          // 1: the two lenses swap places
  put(on(1) ? 'lenny' : 'maggie', 196, 96, 74);
  put('puff', on(4) ? 208 : 218, on(4) ? 4 : 14, on(4) ? 84 : 64);     // 4: Puff grows
  put('glow', 112, on(6) ? 176 : 160, 76);                             // 6: Glow slides down
  if (!on(2)) put('star', 126, 106, 44);                               // 2: the star goes missing
  for (const [x, y] of [[36, 204], [62, 222], [250, 200], ...(on(3) ? [[232, 224]] : [])]) el(svg, 'circle', { cx: x, cy: y, r: 9, fill: '#4ade80', stroke: INK, 'stroke-width': 3 });   // 3: one more electron
});

// ---------------------------------------------------------------- the bar above the pages
const PDF = { 'pk.html': '2-pre-k', 'k.html': '3-kindergarten', 'grade1.html': '4-grade-1', 'grade2.html': '5-grade-2', 'grade3.html': '6-grade-3' }[location.pathname.split('/').pop()];
document.body.insertAdjacentHTML('afterbegin', `<div class="bar"><button id="printBtn">🖨️ Print this book</button>${PDF ? `<a href="pdf/zip-and-friends-${PDF}.pdf" download>⬇ PDF</a>` : ''}<a href="./">📚 All the books</a><a href="../">▶ Play Electron Explorer</a></div>
<p class="hint">Eight pages. Print one page per sheet, or choose “Booklet” in your printer’s settings to fold it into a small book.</p>`);
document.getElementById('printBtn').onclick = () => print();
