/* The fan: 박종우 in the middle, his father's side on the left half, his mother's side on the right, every ring one generation, every parent of one child the same share of the child's arc.
   As many rings as leave every name readable (6 on a desktop, 5 on a phone), all of it at once. An adopted man has two pairs of parents, so nobody of the shown generations is left out.
   tree.js calls it for the view `circle` (README.md): mount(el, {M, T, rank, open}) once, draw(n, lit) after every change of size. plan() has no DOM. Check: node tree/circle.js [data folder] */
(function (make) { const C = make(); if (typeof module === 'object' && module.exports) { module.exports = C; if (require.main === module) C.check(process.argv[2]); } else window.FamilyCircle = C; })(function () {
'use strict';
const PI = Math.PI, GAP = .012, LINE = 1.2, MID = .6;  // GAP: half the paper between the two sides, in radians
const RINGS = {6: [32, 60, 46, 52, 60, 64, 66], 5: [21, 50, 20, 20, 31, 50]}, WANT = [0, 19, 18, 17, 16, 15, 14];  // how thick the middle and the rings are, in parts of the whole; the size a name has where there is room
const min = R => R < 250 ? 11 : 12;  // no name smaller than this

const down = (M, n) => M.nx[M.h(n) >= 0 ? M.h(n) : n];  // his child in the tree
function plan(M, T, rank, R) {
  const kids = new Map(); for (const n of M.up) { const c = down(M, n); if (c >= 0) (kids.get(c) || kids.set(c, []).get(c)).push(n); }
  const parents = c => { const mom = M.mom(c), pair = f => f >= 0 ? [f, ...(f === M.f(c) && mom >= 0 ? [mom] : M.w(f))] : [], l = kids.get(c) || [], all = [...pair(M.f(c)), M.m(c), ...pair(M.b(c))].filter((n, i, a) => l.includes(n) && a.indexOf(n) === i); return all.length > 1 ? all : all[0] === M.f(c) || all[0] === M.b(c) ? [all[0], undefined] : [undefined, all[0]]; };
  for (const K of [6, 5]) {
    const parts = RINGS[K], sum = parts.reduce((a, b) => a + b), r = []; parts.reduce((a, b, k) => r[k] = a + b * R / sum, 0); const cells = [], empty = [];
    const none = (k, side, t0, t1) => { const m = (t0 + t1) / 2; empty.push({k, side, a0: side ? t0 - PI / 2 : -PI / 2 - t1, a1: side ? t1 - PI / 2 : -PI / 2 - t0, r0: r[k - 1], r1: r[k]}); if (k < K) { none(k + 1, side, t0, m); none(k + 1, side, m, t1); } };  // an unknown place and everything behind it
    const put = (n, k, side, t0, t1, child) => {  // t: the angle from the top, on either side downwards
      const c = {n, k, side, child, a0: side ? t0 - PI / 2 : -PI / 2 - t1, a1: side ? t1 - PI / 2 : -PI / 2 - t0, r0: r[k - 1], r1: r[k], branch: k < 3 ? +(k > 1 && M.h(n) >= 0) : cells.find(d => d.n === child).branch, dash: M.dash.has(n) || M.unsure.has(n) || (M.kin.frame || []).some(x => M.mom(x) === n)}; cells.push(c); c.say = [0, 1].map(e => words(M, T, rank, c, e, min(R)));
      if (k < K) { const l = parents(n), g = k === 1 ? GAP : 0, w = (t1 - t0 - 2 * g) / l.length; l.forEach((p, i) => { const a = t0 + g + i * w; p === undefined ? none(k + 1, side, a, a + w) : put(p, k + 1, side, a, a + w, n); }); } };
    M.roots.forEach((n, side) => put(n, 1, side, 0, PI, -1)); if (K === 5 || cells.every(c => c.say.every(s => s.px >= min(R)))) return {K, R, r, cells, empty, by: new Map(cells.map(c => [c.n, c]))};
  }
}
// the words of one person: name, title, years, as much of it as has room; along the ring or outwards, whichever is larger and more upright
function words(M, T, rank, c, e, least) {
  const p = M.P[c.n], name = e && p.n || p.h, d = M.told(c.n)?.[e], t = rank.get(c.n)?.t[e], SUB = .8, deep = c.r1 - c.r0, arc = (c.a1 - c.a0) * c.r0, lean = Math.abs(Math.cos((c.a0 + c.a1) / 2)), good = s => s.px * (1 - .35 * (s.ring ? lean : 1 - lean)); let last = null;
  for (const l of [[[name, 1], [t, SUB], [d, SUB]], [[name, 1], [t, SUB]], [[name, 1], [d, SUB]], [[name, 1]], T.cut(name).map(s => [s, 1])]) {
    const lines = l.filter(x => x[0]), high = lines.reduce((s, x) => s + x[1] * LINE, 0), wide = Math.max(...lines.map(x => T.em(x[0]) * x[1])) + .55, need = lines.some(x => x[1] < 1) ? Math.max(least / SUB * .95, WANT[c.k] * .85) : least;
    const both = [{ring: false, f: Math.min(deep / wide, arc / high)}, {ring: true, f: c.k > 1 ? Math.min(deep / high, arc / wide) : 0}].map(m => ({ring: m.ring, px: Math.min(WANT[c.k], m.f), lines})), ok = both.filter(s => s.px >= need); if (ok.length) return ok.reduce((a, b) => good(b) > good(a) ? b : a); last = both.reduce((a, b) => b.px > a.px ? b : a, last || both[0]);
  }
  return last;
}

/* ---- the drawing ---- */
let el, o, M, T, rank, box, info, D, lit = null, rel = null;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])), bi = (k, e) => k === e ? esc(k) : `<span class="ko" lang="ko">${esc(k)}</span><span class="en" lang="en">${esc(e)}</span>`;
const at = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`, arc = (r, a, b) => `A${r} ${r} 0 ${Math.abs(b - a) > PI ? 1 : 0} ${b > a ? 1 : 0} ${at(r, b)}`, bow = (r, a, b) => `M${at(r, a)}${arc(r, a, b)}`, sector = (r0, r1, a, b) => `${bow(r1, a, b)}L${at(r0, b)}${arc(r0, b, a)}Z`;
function text(c, e) {  // never upside down: in the lower half the line runs the other way round, on the left side outward words begin at the rim
  const {ring, px, lines} = c.say[e], mid = (c.a0 + c.a1) / 2, rm = (c.r0 + c.r1) / 2, high = lines.reduce((s, l) => s + l[1] * LINE, 0) * px, foot = Math.sin(mid) > .001, left = Math.cos(mid) < -.001; let y = -high / 2;
  return lines.map(([t, f], i) => { const s = px * f, base = y + s * LINE / 2 + s * .35; y += s * LINE; if (!ring) return `<text font-size="${s.toFixed(2)}" transform="rotate(${(mid * 180 / PI + (left ? 180 : 0)).toFixed(2)}) translate(${left ? -rm : rm} ${base.toFixed(2)})">${esc(t)}</text>`;
    const id = `fc${c.n}-${e}${i}`; return `<path id="${id}" class="fc-line" d="${foot ? bow(rm + base, c.a1, c.a0) : bow(rm - base, c.a0, c.a1)}"/><text font-size="${s.toFixed(2)}"><textPath href="#${id}" startOffset="50%">${esc(t)}</textPath></text>`; }).join('');
}
function paint() {
  const R = D.R, e = M.end, q = D.r[0] * MID;
  box.innerHTML = `<svg viewBox="${-R - 2} ${-R - 2} ${2 * R + 4} ${2 * R + 4}" width="${2 * R + 4}" height="${2 * R + 4}" role="group" aria-label="원형 가계도 Family circle"><path class="fc-empty" aria-hidden="true" d="${D.empty.map(c => sector(c.r0, c.r1, c.a0, c.a1)).join('')}"/>${D.cells.map(c => { const p = M.P[c.n], d = M.told(c.n); return `<path class="fc-cell fc-${p.s}${rank.has(c.n) ? ' fc-main' : ''}" style="--t:${Math.round((43 - 4 * c.k) * (c.branch ? .68 : 1))}%" data-n="${c.n}" role="button" tabindex="-1" aria-label="${esc(p.h)}${d ? ', ' + esc(d[0]) : ''}" d="${sector(c.r0, c.r1, c.a0, c.a1)}"/>`; }).join('')}
<g aria-hidden="true">${D.cells.filter(c => c.dash).map(c => `<path class="fc-dash" d="${bow(c.r0, c.a0 + 2 / c.r0, c.a1 - 2 / c.r0)}"/>`).join('')}<path class="fc-rim" d=""/>${D.cells.map(c => `<g class="fc-t${rank.has(c.n) ? ' fc-main' : ''}" data-t="${c.n}"><g class="ko" lang="ko">${text(c, 0)}</g><g class="en" lang="en">${text(c, 1)}</g></g>`).join('')}
<circle class="fc-mid" r="${D.r[0] - 1}"/><text font-size="${Math.min(20, q)}" y="${q > 14 ? -2 : q * .35}">${esc(e.h)}</text>${e.d && q > 14 ? `<text class="ko" font-size="12" y="14">${esc(e.d[0])}</text><text class="en" font-size="12" y="14">${esc(e.d[1])}</text>` : ''}</g></svg>`; light(lit);
}
function tell(n) {  // the person at the left, on a narrow screen under the circle
  const p = n === null ? null : M.P[n]; if (!p) { info.innerHTML = `<p class="fc-how">${bi('칸을 누르면 그 사람이 여기에 보인다', 'Tap a segment to see who it is')}</p>`; return; }
  info.innerHTML = `<p class="fc-n"><b>${p.n ? bi(p.h, p.n) : esc(p.h)}</b>${p.j ? ` <span lang="ko-Hant">${esc(p.j)}</span>` : ''}</p><p class="fc-d">${[M.told(n), rel?.[p.r], rank.get(n)?.t].filter(Boolean).map(l => `<span>${bi(...l)}</span>`).join(' ')}</p><button type="button">${bi('글 읽기', 'Read the article')}</button>`; info.dataset.n = n;
}
function light(n) {  // the person and the way down to the middle; of somebody further out the part of the way that is shown
  lit = n; tell(n); const way = new Set(); for (let m = n === null ? -1 : M.up.has(n) ? n : M.f(n); m >= 0; m = down(M, m)) if (D.by.has(m)) way.add(m); const c = D.by.get(n);
  box.firstChild.classList.toggle('fc-lit', !!way.size); for (const e of box.querySelectorAll('[data-n],[data-t]')) { const m = +(e.dataset.n ?? e.dataset.t); e.classList.toggle('fc-way', way.has(m)); if (e.dataset.n) e.setAttribute('tabindex', m === (c ? n : M.roots[0]) ? 0 : -1); }
  box.querySelector('.fc-rim').setAttribute('d', c ? sector(c.r0, c.r1, c.a0, c.a1) : '');
}

return {
  plan,
  mount(where, given) {
    el = where; o = given; ({M, T} = o); rank = o.rank || new Map(); el.innerHTML = '<div class="fc-box"></div><div class="fc-info" aria-live="polite"></div>'; [box, info] = el.children;
    new ResizeObserver(() => D && this.draw(-1)).observe(el);  // the other language can move the key under the view
    fetch('data/people.json').then(r => r.json()).then(p => { rel = p.rel; if (lit !== null) tell(lit); }).catch(() => {});
    const who = e => { const c = e.target.closest?.('[data-n]'); return c ? +c.dataset.n : null; };
    box.addEventListener('pointerover', e => { const n = who(e); if (e.pointerType === 'mouse' && (n ?? lit) !== null) tell(n ?? lit); }); box.addEventListener('pointerleave', () => { if (lit !== null) tell(lit); });
    box.addEventListener('click', e => { const n = who(e); if (e.target.closest('.fc-empty')) return; if (n !== null && n === lit) return o.open(n); light(n); });  // the first press shows the person and the way down, the second opens the article
    info.addEventListener('click', e => { if (e.target.closest('button')) o.open(+info.dataset.n); });
    // arrows: left and right along the ring, up to the father, down to the child
    box.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) light(who(e)); });
    box.addEventListener('keydown', e => { const c = D.by.get(who(e)); if (e.key === 'Escape') return light(null); if (!c || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return o.open(c.n); } const step = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (!step && !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault();
      const ring = D.cells.filter(d => d.k === c.k && (c.k < 2 || d.side === c.side)).sort((a, b) => a.a0 - b.a0), to = step ? ring[ring.indexOf(c) + step] : e.key === 'ArrowUp' ? D.cells.find(d => d.child === c.n) : D.by.get(c.child); if (to) { light(to.n); box.querySelector(`[data-n="${to.n}"]`).focus(); } });
  },
  draw(n, l) {  // n or l: the person who is lit; 박종우 stays in the middle
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return; const under = W < 640 || W < H * 1.2; el.classList.toggle('fc-under', under && !el.closest('.ft-paper'));
    D = plan(M, T, rank, Math.floor(under ? Math.min(W / 2, Math.max(150, (H - 96) / 2)) - 2 : H / 2 - 5)); lit = n >= 0 ? n : l ?? lit; paint();
  },
  state: () => ({D, lit}),

  check(dir) {  // node, no DOM: nobody missing or twice, names in full and large enough, the same share for the parents of one child, the sides apart
    const fs = require('fs'), path = require('path'); dir ||= path.join(__dirname, '../dist/data'); const J = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), T = require('./layout.js'), M = T.model(J('kin.json'), J('people.json')), P = M.P, E = 1e-6, rank = new Map(Object.entries(J('rank.json')).map(([i, v]) => [M.ix.get(i), v])); let bad = 0;
    for (const [R, K] of [[380, 6], [362, 6], [538, 6], [193, 5], [178, 5]]) {
      const D = plan(M, T, rank, R), other = n => { const c = down(M, n); return c >= 0 && M.mom(c) >= 0 && M.mom(c) !== n && M.w(M.f(c)).includes(n); }, f = {rings: +(D.K !== K), twice: D.cells.length - D.by.size, missing: [...M.up].filter(n => M.g(n) <= D.K && !D.by.has(n) && !other(n)).length, notMother: D.cells.filter(c => other(c.n)).length, wrongRing: 0, wrongSide: 0, share: 0, overlap: 0, notRound: 0, cut: 0, small: 0, tooWide: 0}; let least = 99;
      for (const c of D.cells) { const s = P[c.n].s === 'p' ? 0 : 1; if (M.g(c.n) !== c.k || down(M, c.n) !== c.child) f.wrongRing++; if (s !== c.side || (s ? c.a0 < -PI / 2 - E || c.a1 > PI / 2 + E : c.a0 < -1.5 * PI - E || c.a1 > -PI / 2 + E) || c.child >= 0 && P[c.child].s !== P[c.n].s) f.wrongSide++;
        const d = D.by.get(c.child), l = D.cells.filter(x => x.child === c.child && x.child >= 0), full = d && d.a1 - d.a0 - (d.k === 1 ? 2 * GAP : 0); if (d && (Math.abs(c.a1 - c.a0 - full / Math.max(2, l.length)) > E || c.a0 < d.a0 - E || c.a1 > d.a1 + E)) f.share++; if (D.cells.some(x => x !== c && x.k === c.k && x.a0 < c.a1 - E && x.a1 > c.a0 + E)) f.overlap++;
        c.say.forEach((w, e) => { least = Math.min(least, w.px); const name = e && P[c.n].n || P[c.n].h, high = w.lines.reduce((s, x) => s + x[1] * LINE, 0) * w.px, wide = Math.max(...w.lines.map(x => T.em(x[0]) * x[1])) * w.px, a = (c.a1 - c.a0) * c.r0, t = c.r1 - c.r0; if (w.lines.filter(x => x[1] === 1).map(x => x[0]).join('').replace(/ /g, '') !== name.replace(/ /g, '')) f.cut++; if (w.px < min(R) - E) f.small++; if (w.ring ? wide > a || high > t + E : wide > t || high > a + E) f.tooWide++; }); }
      for (let k = 2; k <= D.K; k++) for (const s of [0, 1]) if (Math.abs([...D.cells, ...D.empty].filter(c => c.k === k && c.side === s).reduce((a, c) => a + c.a1 - c.a0, 2 * GAP) - PI) > E) f.notRound++;
      if (D.r[0] * MID < min(R)) f.small++; least = Math.min(least, D.r[0] * MID);
      const n = Object.values(f).reduce((a, b) => a + b); bad += n; console.log(`R ${R}: ${D.cells.length} people in ${D.K} rings, smallest name ${least.toFixed(1)} px`, n ? JSON.stringify(f) : 'ALL 0');
    }
    if (bad) process.exit(1);
  }
};
});
