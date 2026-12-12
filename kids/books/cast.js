// Zip and friends, drawn once as SVG symbols and shared by every booklet: <svg><use href="#zip"/></svg>.
// Each colour is a CSS variable, so a page can turn a character into line art for colouring (class "ink")
// or into a shadow for matching games (class "shadow"). Importing this file adds the drawings to the page.
const I = '#1d2340';
const eyes = (dx = 13, y = -6, r = 8.5, p = 4) => `
  <circle cx="${-dx}" cy="${y}" r="${r}" style="fill:var(--eye,#fff)" stroke="${I}" stroke-width="3.5"/><circle cx="${dx}" cy="${y}" r="${r}" style="fill:var(--eye,#fff)" stroke="${I}" stroke-width="3.5"/>
  <circle cx="${-dx + 2}" cy="${y + 1}" r="${p}" fill="${I}"/><circle cx="${dx + 2}" cy="${y + 1}" r="${p}" fill="${I}"/>`;
const smile = (y = 12, w = 13) => `<path d="M${-w} ${y} Q0 ${y + 13} ${w} ${y}" fill="none" stroke="${I}" stroke-width="4.5" stroke-linecap="round"/>`;
const face = eyes() + smile();
const spokes = (id, n) => Array.from({ length: n - 1 }, (_, i) => `<use href="#${id}" transform="rotate(${(360 / n) * (i + 1)})"/>`).join('');
const ring = (v, c, extra = '') => `
  <circle r="46" style="fill:var(${v},${c})" stroke="${I}" stroke-width="5"/>
  <circle r="15" fill="#fff" stroke="${I}" stroke-width="5"/>
  <path d="M-40 -18 A44 44 0 0 1 -18 -40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
  ${eyes(13, -29, 7, 3.2)}<path d="M-11 27 Q0 37 11 27" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>${extra}`;

const DEFS = `
<symbol id="zip" viewBox="-64 -60 124 120">
  <path d="M-52 18 h-6 M-54 4 h-8 M-50 30 h-4" style="stroke:var(--zip,#4ade80)" stroke-width="5" stroke-linecap="round"/>
  <circle r="40" style="fill:var(--zip,#4ade80)" stroke="${I}" stroke-width="5"/>
  <ellipse cx="-14" cy="-20" rx="10" ry="6" fill="#fff" opacity=".55" transform="rotate(-30 -14 -20)"/>
  ${face}
  <text x="0" y="-26" text-anchor="middle" font-size="18" font-weight="800" fill="${I}" font-family="Fredoka, sans-serif">−</text>
</symbol>
<symbol id="tip" viewBox="-60 -60 120 120">
  <path d="M-30 -50 h60 v40 L0 46 L-30 -10 Z" style="fill:var(--tip,#8b5cf6)" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M-12 50 l-6 8 M0 53 v9 M12 50 l6 8" style="stroke:var(--spark,#ffd23f)" stroke-width="5" stroke-linecap="round"/>
  <g transform="translate(0 -22) scale(.85)">${face}</g>
</symbol>
<symbol id="lenny" viewBox="-60 -60 120 120">${ring('--lenny', '#3b82f6')}</symbol>
<symbol id="maggie" viewBox="-60 -60 120 120">${ring('--maggie', '#ff8a1f', `
  <path d="M-21 -37 l-4 -6 M-13 -39 v-7 M21 -37 l4 -6 M13 -39 v-7" stroke="${I}" stroke-width="3" stroke-linecap="round"/>
  <path d="M44 -50 v14 M37 -43 h14" stroke="${I}" stroke-width="4.5" stroke-linecap="round"/>`)}</symbol>
<symbol id="puff" viewBox="-60 -60 120 120">
  <path d="M-34 14 C-58 14 -58 -24 -44 -40" fill="none" stroke="${I}" stroke-width="13" stroke-linecap="round"/>
  <path d="M-34 14 C-58 14 -58 -24 -44 -40" fill="none" style="stroke:var(--pipe,#c7cde0)" stroke-width="6" stroke-linecap="round"/>
  <rect x="-34" y="-34" width="72" height="82" rx="22" style="fill:var(--puff,#5ad1ff)" stroke="${I}" stroke-width="5"/>
  <path d="M-34 30 h72" stroke="${I}" stroke-width="4"/>
  <g style="fill:var(--eye,#fff)" stroke="${I}" stroke-width="3"><circle cx="20" cy="-48" r="7"/><circle cx="36" cy="-54" r="5"/><circle cx="47" cy="-46" r="3.5"/></g>
  <g transform="translate(2 0)">${face}</g>
</symbol>
<symbol id="glow" viewBox="-60 -60 120 120">
  <path d="M0 -58 v10 M-40 -50 l6 8 M40 -50 l-6 8" style="stroke:var(--spark,#ffd23f)" stroke-width="5" stroke-linecap="round"/>
  <path d="M-14 30 h28 l6 20 h-40z" style="fill:var(--pipe,#c7cde0)" stroke="${I}" stroke-width="5" stroke-linejoin="round"/>
  <rect x="-48" y="-36" width="96" height="68" rx="16" style="fill:var(--glow,#d9f99d)" stroke="${I}" stroke-width="5"/>
  <g transform="translate(0 -3)">${face}</g>
</symbol>
<symbol id="pollen" viewBox="-60 -60 120 120">
  <g style="fill:var(--pollen,#ff6b9a)" stroke="${I}" stroke-width="4" stroke-linejoin="round"><path id="spk" d="M-8 -30 L0 -52 L8 -30Z"/>${spokes('spk', 12)}</g>
  <circle r="34" style="fill:var(--pollen,#ff6b9a)" stroke="${I}" stroke-width="5"/>
  <g style="fill:var(--pollen2,#c2185b)"><circle cx="-12" cy="-10" r="4"/><circle cx="10" cy="-14" r="3.5"/><circle cx="14" cy="8" r="4"/><circle cx="-8" cy="12" r="3.5"/><circle cx="2" cy="-2" r="3"/></g>
</symbol>
<symbol id="atom" viewBox="-60 -60 120 120">
  <circle r="38" style="fill:var(--gold,#ffd23f)" stroke="${I}" stroke-width="5"/>
  <ellipse cx="-14" cy="-18" rx="11" ry="7" fill="#fff" opacity=".7" transform="rotate(-30 -14 -18)"/>
</symbol>
<symbol id="star" viewBox="-12 -12 24 24"><path d="M0 -10 L3 -3 10 -3 4.5 1.5 6.5 9 0 4.5 -6.5 9 -4.5 1.5 -10 -3 -3 -3Z" style="fill:var(--star,#fff)" stroke="${I}" stroke-width="2" stroke-linejoin="round"/></symbol>
<symbol id="hair" viewBox="0 0 60 60"><path d="M8 54 C20 40 20 22 34 10 S52 6 54 4" fill="none" stroke="#7a4a21" stroke-width="9" stroke-linecap="round"/></symbol>
<symbol id="bact" viewBox="0 0 60 60"><rect x="6" y="20" width="48" height="22" rx="11" style="fill:var(--bact,#5ad1ff)" stroke="${I}" stroke-width="4"/><path d="M54 31 q8 -8 4 -16 M6 31 q-6 6 -2 14" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/></symbol>
<symbol id="virus" viewBox="-30 -30 60 60"><g stroke="${I}" stroke-width="3" stroke-linecap="round"><path id="vs" d="M0 -14 v-10"/>${spokes('vs', 8)}</g><path d="M0 -15 L13 -7.5 13 7.5 0 15 -13 7.5 -13 -7.5Z" style="fill:var(--virus,#8b5cf6)" stroke="${I}" stroke-width="4" stroke-linejoin="round"/></symbol>
<symbol id="hex" viewBox="0 0 96 68"><path d="${[[15, 5], [41, 5], [67, 5], [28, 27.5], [54, 27.5], [80, 27.5]].map(([x, y]) => `M${x} ${y} l13 7.5 v15 l-13 7.5 -13 -7.5 v-15z`).join(' ')}" fill="#e9f5ff" stroke="${I}" stroke-width="3.5" stroke-linejoin="round"/></symbol>
<filter id="blur"><feGaussianBlur stdDeviation="2.6"/></filter>`;

const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
svg.innerHTML = `<defs>${DEFS}</defs>`;
document.body.prepend(svg);

export const CAST = { zip: 'Zip', tip: 'Tip', puff: 'Puff', lenny: 'Lenny', maggie: 'Maggie', glow: 'Glow' };
