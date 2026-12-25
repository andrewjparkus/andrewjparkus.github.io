/* The full circle: 박종우 in the middle, his father's side on the left half, his mother's side on the right, every ring one generation, all direct ancestors, each once.
   tree.js calls it for the view `circle` (README.md): mount(el, {M, T, rank, open}) once, draw(n, lit) after every change of size, zoom('in' | 'out' | 'fit').
   plan() says where everybody stands (no DOM); the rest draws it on one canvas. Check: node tree/circle.js [data folder] */
(function (make) { const C = make(); if (typeof module === 'object' && module.exports) { module.exports = C; if (require.main === module) C.check(process.argv[2]); } else window.FamilyCircle = C; })(function () {
'use strict';
const PI = Math.PI, GAP = .017, LINE = 1.24;  // GAP: half the paper between the two sides, in radians

/* Where everybody stands. Each side has the angle from the top (GAP) to the foot (PI - GAP); the borders between two neighbours are the unknowns.
   What must hold: the parents of a man cover the whole of his arc and each of them touches it; every ring is full, so where a line ends its neighbours take the room further out.
   Two neighbours who both go on have one straight border through all rings, so few borders move and a line can be followed. Among all that, the smallest name is made as large as it can be. */
function plan(M, T, R) {
  const big = R > 270, inner = (big ? [30, 54, 31, 27, 20, 19, 17, 16, 15].map(x => x * R / 380) : [20, 45, 18, 18, 18, 8, 6].map(x => x * R / 191));
  const down = n => M.nx[M.h(n) >= 0 ? M.h(n) : n], kids = new Map(), ring = new Map(); for (const n of M.up) { const c = down(n); if (c >= 0) (kids.get(c) || kids.set(c, []).get(c)).push(n); }
  const order = c => { const f = M.f(c), b = M.b(c), w = f >= 0 ? M.w(f) : [], all = [...(M.turned.has(f) || M.by.has(c) ? [...w, f] : [f, ...w]), M.m(c), b, ...(b >= 0 ? M.w(b) : [])];  // an adopted man has two fathers; where their lines meet, the two brothers stand side by side and their father over both
    return (kids.get(c) || []).sort((a, b) => all.indexOf(a) - all.indexOf(b)); };
  const cells = [], sides = M.roots.map((root, side) => {
    const rings = [, [{n: root, k: 1, kids: [], side}]]; let l = rings[1];
    while (l.length) { const next = []; for (const o of l) { const all = o.wait ? [o.wait] : order(o.n); for (const n of all) { const c = {n, k: o.k + 1, kids: [], up: o, side}; if (M.P[n].g > o.k + 1) c.wait = n; o.kids.push(c); next.push(c); } } if (!next.length) break; rings.push(l = next); }  // wait: a generation the records leave out; his cell reaches over it
    return rings; });
  // the rings: the inner ones readable at once, the outer ones thin; each side fills its half to the rim, however many generations it has
  const rest = R - inner.reduce((a, b) => a + b), weight = k => k < 26 ? 1 : Math.max(.44, 1 - (k - 25) * .08), shared = 28, far = Math.max(...sides.map(s => s.length - 1)), sum = (a, b) => { let s = 0; for (let k = a; k <= b; k++) s += weight(k); return s; }, unit = rest / sum(inner.length, far);
  const r = sides.map(s => { const K = s.length - 1, out = [0]; let x = 0; inner.forEach((t, k) => out[k] = x += t); const at = x + unit * sum(inner.length, Math.min(shared, K)); for (let k = inner.length; k <= K; k++) out[k] = k <= shared ? out[k - 1] + unit * weight(k) : out[k - 1] + (R - at) * weight(k) / sum(shared + 1, K); return out; });
  // the words of one person as blocks of lines [text, share of the size]; fit() = the size a block can have in a cell of this arc (radians)
  const em = T.em, two = h => { const l = T.cut(h); return l.length === 2 ? l : null; };
  const fit = (lines, a, r0, r1) => { const w = Math.max(...lines.map(l => em(l[0]) * l[1])) + .7, h = lines.reduce((s, l) => s + l[1] * LINE, 0) + .1, t = r1 - r0; return [Math.min(t / h, a * r0 / w), Math.min(t / w, a * r0 / h)]; };
  const least = (o, p) => { if (o.k <= seen) p = Math.max(p, o.k < (big ? 4 : 5) ? (big ? 14 : 13 * Math.min(1, R / 191)) : 11.2); const [r0, r1] = [r[o.side][o.k - 1], r[o.side][o.k]], h = M.P[o.n].h; let best = 1e9; for (const l of [[h], two(h)]) { if (!l) continue; const w = (Math.max(...l.map(em)) + .7) * p, t = (l.length * LINE + .1) * p, d = r1 - r0; if (d >= t) best = Math.min(best, w / r0); if (d >= w) best = Math.min(best, t / r0); } return best; };

  let seen = 0;  // so many rings can be read at first sight
  sides.forEach((rings, side) => {
    // borders: a and b of every cell; union = borders that are the same line
    seen = 0; let N = 2; const root = [0, 1], find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) root[Math.max(a, b)] = Math.min(a, b); };
    for (const l of rings) if (l) { l.forEach((o, i) => { o.a = i ? l[i - 1].b : 0; o.b = i === l.length - 1 ? 1 : N++; root[o.b] = o.b; }); }
    for (const l of rings) if (l) for (const o of l) if (o.wait) { join(o.a, o.kids[0].a); join(o.b, o.kids[0].b); }
    for (const l of rings) if (l) for (let i = 1; i < l.length; i++) if (l[i].kids.length && l[i - 1].kids.length) join(l[i].a, l[i].kids[0].a);
    const kin = []; for (const l of rings) if (l) for (const o of l) if (o.kids.length) { const n = o.kids.length, i = l.indexOf(o), two = M.by.has(o.n) && l[i + 1]?.n === M.by.get(o.n) ? l[i + 1] : o; two.shared = two !== o; kin.push([o.kids[0].a, o.a, 0], [two.b, o.kids[n - 1].b, 0]); for (let i = 1; i < n; i++) kin.push([o.a, o.kids[i].a, i, o], [o.kids[i].a, o.b, n - i, o]); }
    const all = rings.flat().filter(Boolean), W = PI - 2 * GAP;
    const rules = p => { const need = new Map(all.map(o => [o, least(o, p)])), l = []; for (const o of all) l.push([find(o.a), find(o.b), need.get(o)]); for (const [a, b, i, o] of kin) l.push([find(a), find(b), o ? i * Math.min(need.get(o) / (o.kids.length + .5), big ? 9 / r[side][o.k] : 1) : 0]); return l.filter(x => x[0] !== x[1] || x[2]); };
    const solve = p => { const l = rules(p); if (l.some(x => x[0] === x[1] || x[2] > W)) return null; const E = new Float64Array(N), L = new Float64Array(N).fill(W); for (let i = 0; ; i++) { let moved = 0; for (let j = 0; j < l.length; j++) { const [a, b, x] = i % 2 ? l[l.length - 1 - j] : l[j]; if (E[a] + x > E[b] + 1e-9) { E[b] = E[a] + x; moved = 1; if (E[b] > W + 1e-6) return null; } if (L[b] - x < L[a] - 1e-9) { L[a] = L[b] - x; moved = 1; if (L[a] < -1e-6) return null; } } if (!moved) break; if (i > 900) return null; } return {X: E.map((e, i) => (e + L[i]) / 2), l}; };
    const most = () => { let lo = 0, hi = 4; for (let i = 0; i < 10; i++) { const p = (lo + hi) / 2; if (solve(p)) lo = p; else hi = p; } return lo; }, loose = most(); let lo, best = solve(0); for (seen = inner.length - 1; seen && !(solve(0) && (lo = most()) > loose * .7); seen--); if (!seen) lo = loose; rings.seen = seen; best = solve(lo * .93) || best; rings.p = lo * .93;
    // the room that is left: every border moves between its neighbours, as far as the rules allow, to where the names on both sides have their share
    const {X, l} = best, low = Array.from({length: N}, () => []), top = Array.from({length: N}, () => []), pairs = Array.from({length: N}, () => []); X[0] = 0; X[1] = W; for (const [a, b, x] of l) { low[b].push([a, x]); top[a].push([b, x]); }
    const size = o => Math.sqrt(em(M.P[o.n].h) + 1); for (const g of rings) if (g) for (let i = 1; i < g.length; i++) pairs[find(g[i].a)].push([find(g[i - 1].a), find(g[i].b), size(g[i - 1]) / (size(g[i - 1]) + size(g[i]))]);
    const free = [...pairs.keys()].filter(v => v > 1 && pairs[v].length); for (let i = 0; i < 260; i++) for (let j = 0; j < free.length; j++) { const v = free[i % 2 ? free.length - 1 - j : j]; let a = 0, b = W, to = 0, sum = 0; for (const [q, x] of low[v]) a = Math.max(a, X[q] + x); for (const [q, x] of top[v]) b = Math.min(b, X[q] - x); for (const [p, q, s] of pairs[v]) { const d = X[q] - X[p], w = 1 / Math.max(.004, d); to += w * (X[p] + d * s); sum += w; } if (a <= b) X[v] = Math.max(a, Math.min(b, to / sum)); }
    for (const o of all) { o.t0 = X[find(o.a)]; o.t1 = X[find(o.b)]; }
  });
  // angles on the screen: 0 = right, clockwise. The father's side goes from the top to the left and down, the mother's side from the top to the right and down
  sides.forEach((rings, side) => rings.forEach((l, k) => l && l.forEach(o => {
    if (o.up && o.up.wait) return; let e = o; while (e.wait) e = e.kids[0]; const r0 = r[side][k - 1], r1 = r[side][e.k], open = k === 1 ? 0 : GAP, s = k === 1 ? PI / (PI - 2 * GAP) : 1, [u, v] = [open + o.t0 * s, open + o.t1 * s];
    let c = o.up; const cell = {n: o.n, k: e.k, side, a0: side ? u - PI / 2 : -PI / 2 - v, a1: side ? v - PI / 2 : -PI / 2 - u, r0, r1, child: c ? c.n : -1, ends: !e.kids.length && !e.shared && e.k < rings.length - 1, dash: M.dash.has(o.n)}; cells.push(cell);
  })));
  const by = new Map(cells.map(c => [c.n, c])); for (const c of cells) { const d = by.get(c.child); c.c0 = d ? Math.max(c.a0, d.a0) : c.a0; c.c1 = d ? Math.min(c.a1, d.a1) : c.a1; c.branch = c.k < 2 ? 0 : c.k === 2 ? +(M.h(c.n) >= 0) : d.branch; c.wife = M.h(c.n) >= 0; }
  const row = [0, 1].map(s => { const l = []; for (const c of cells) if (c.side === s) (l[c.k] ||= []).push(c); l.forEach(g => g.sort((a, b) => a.a0 - b.a0)); return l; });
  return {cells, by, row, r, R, r0: inner[0], seen: Math.min(...sides.map(s => s.seen)), p: Math.min(...sides.map(s => s.p)), fit, two};
}

// who always stands in the list beside the circle
const SURE = new Set(['박팽년', '박중림', '박숙정', '박노옥', '이갑수+이소남호/김연국', '이갑수', '이봉조', '이갑수+이소남호/이종익+김기선', '이색', '이곡', '박연손+현풍 곽씨/안향']);

/* ---- the drawing ---- */
let el, o, M, T, rank, cv, cx, info, list, D, W, H, X0, C0, z = 1, x = 0, y = 0, lit = null, over = null, asked = 0, fly = 0, col, rel = null, paper = false, was = null, side = true, view = [0, 0, 0, 0];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])), en = () => document.documentElement.lang === 'en', bi = (k, e) => k === e ? esc(k) : `<span class="ko" lang="ko">${esc(k)}</span><span class="en" lang="en">${esc(e)}</span>`;
const hex = s => { s = s.trim(); if (s[0] !== '#') return (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); if (s.length === 4) s = '#' + [...s.slice(1)].map(c => c + c).join(''); return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, a = 1) => `rgba(${c.map(v => Math.round(v))},${a})`, dark = c => c[0] * .3 + c[1] * .59 + c[2] * .11 < 140;
function colours() { const s = getComputedStyle(el), v = n => hex(s.getPropertyValue(n)); col = paper ? {g: [255, 255, 255], i: [0, 0, 0], side: [hex('#123a63'), hex('#6d1f2f')]} : {g: v('--g'), i: v('--i'), side: [v('--p'), v('--y')]}; col.gold = hex(s.getPropertyValue('--fc-gold') || '#d9ac45'); col.font = s.fontFamily; col.soft = new Map(); }
const MAXZ = () => 20 / D.p, READ = 11, cap = k => (k < 2 ? 19 : k < 3 ? 18 : k < 4 ? 17 : 15) + Math.min(k < 4 ? 9 : 4, Math.max(0, z - 1.2) * 2.2);
const way = n => { const s = new Set(); while (n !== null && n >= 0) { s.add(n); n = D.by.get(n)?.child ?? -1; } return s; };

// the blocks a person can show, the richest first; the first one that is large enough is drawn
function words(c) {
  if (c.say && c.say.en === en()) return c.say; const p = M.P[c.n], e = en(), h = e && p.n ? p.n : p.h, yr = M.told(c.n), q = rank.get(c.n), t = q ? (q.k === 'king' && q.t[0] === p.h ? q.o : q.t) : null, ti = t && t[+e], a = c.a1 - c.a0, l = [], d = yr && yr[+e], j = p.j;
  const put = (lines, need) => { const [u, v] = D.fit(lines, a, c.r0, c.r1); l.push({lines, need, along: u, across: v}); };
  const name = [h, 1], T2 = D.two(h) || (h.length > 6 && h.includes(' ') ? [h.slice(0, h.lastIndexOf(' ')), h.slice(h.lastIndexOf(' ') + 1)] : null);
  if (ti) { if (j && d) put([name, [j, .8], [ti, .72], [d, .72]], 17); if (d) put([name, [ti, .74], [d, .74]], 16.5); put([name, [ti, .76]], 14.5); }
  if (j && d) put([name, [j, .8], [d, .76]], 16.5); if (d) put([name, [d, .8]], 15); if (!d && j) put([name, [j, .84]], 15); put([name], READ); if (T2) put(T2.map(s => [s, 1]), READ);
  l.en = e; return c.say = l;
}
function pick(c) {  // {lines, px, along} or null when nothing can be read yet
  let best = null, sure = null; const mid = (c.a0 + c.a1) / 2, tilt = Math.abs(Math.cos(mid)), m = cap(c.k);
  for (const b of words(c)) { const u = b.along * z, v = b.across * z; if (Math.max(u, v) < b.need) continue; if (b.need > READ && sure) continue; const pu = Math.min(m, u), pv = Math.min(m, v), along = c.k === 1 ? false : pv < b.need ? true : pu < b.need ? false : c.k < 9 ? pu >= pv * .8 : pu * (1 - .3 * tilt) >= pv * (.7 + .3 * tilt) * .85, r = {lines: b.lines, px: along ? pu : pv, along}; if (b.need > READ) { sure = r; continue; } if (!sure && (!best || r.px > best.px * 1.12)) best = r; }
  return sure || best;
}
// where the words stand: in the middle of that part of the arc which one sees (box: the window without the words at its edge)
function seat(c, along, w, h) {  // w, h: how long and how high the words are; gives [angle, radius]
  const mid = (c.a0 + c.a1) / 2, r0 = c.r0 * z, r1 = c.r1 * z, up = (along ? h : w) / 2 + 1, B = view, near = Math.hypot(Math.max(B[0] - x, 0, x - B[2]), Math.max(B[1] - y, 0, y - B[3])), far = Math.max(...[B[0], B[2]].flatMap(u => [B[1], B[3]].map(v => Math.hypot(u - x, v - y))));
  const rm = r0 + up > r1 - up ? (r0 + r1) / 2 : Math.max(r0 + up, Math.min(r1 - up, (Math.max(r0, near) + Math.min(r1, far)) / 2)), half = ((along ? w : h) / 2 + 2) / (along ? r0 : rm); if ((c.a1 - c.a0) * rm < 60) return [mid, rm];
  // the arc cut at the four edges; of its pieces inside, the longest
  const cuts = [c.a0, c.a1], add = q => { while (q > c.a0) q -= 2 * PI; for (; q < c.a1; q += 2 * PI) if (q > c.a0) cuts.push(q); }; for (const u of [B[0], B[2]]) { const k = (u - x) / rm; if (Math.abs(k) < 1) { add(Math.acos(k)); add(-Math.acos(k)); } } for (const v of [B[1], B[3]]) { const k = (v - y) / rm; if (Math.abs(k) < 1) { add(Math.asin(k)); add(PI - Math.asin(k)); } }
  cuts.sort((a, b) => a - b); let best = 0, at = mid, from = null; const end = q => { if (from !== null && q - from > best) { best = q - from; at = (q + from) / 2; } from = null; };
  for (let i = 1; i < cuts.length; i++) { const m = (cuts[i - 1] + cuts[i]) / 2, px = x + rm * Math.cos(m), py = y + rm * Math.sin(m); if (px >= B[0] && px <= B[2] && py >= B[1] && py <= B[3]) from ??= cuts[i - 1]; else end(cuts[i - 1]); } end(c.a1);
  return [half * 2 > c.a1 - c.a0 ? mid : Math.max(c.a0 + half, Math.min(c.a1 - half, at)), rm];
}
const wide = new Map(), glyph = (s, px) => { let w = wide.get(s); if (w === undefined) { const f = cx.font; cx.font = `100px ${col.font}`; wide.set(s, w = cx.measureText(s).width / 100); cx.font = f; } return w * px; };
function write(c, w, ink, dpr) {
  const room = (w.along ? (c.a1 - c.a0) * c.r0 : c.r1 - c.r0) * z - 3, fits = Math.min(1, room / Math.max(...w.lines.map(([t, f]) => glyph(t, w.px * f)))), lines = w.lines.map(([t, f]) => ({t, px: Math.floor(w.px * f * fits * 4) / 4})).map(l => ({...l, w: glyph(l.t, l.px)})), tall = lines.reduce((s, l) => s + l.px * LINE, 0), [a, rm] = seat(c, w.along, Math.max(...lines.map(l => l.w)), tall); cx.fillStyle = ink; let u = -tall / 2;
  if (!w.along) { const left = Math.cos(a) < -.0001, t = left ? a + PI : a; for (const l of lines) { const v = u + l.px * LINE * .5 + l.px * .36; u += l.px * LINE; cx.font = `${l.px}px ${col.font}`; cx.setTransform(dpr * Math.cos(t), dpr * Math.sin(t), -dpr * Math.sin(t), dpr * Math.cos(t), dpr * (x + rm * Math.cos(a)), dpr * (y + rm * Math.sin(a))); cx.fillText(l.t, -l.w / 2, v); } return; }
  const foot = Math.sin(a) > .0001, dir = foot ? -1 : 1; for (const l of lines) {
    const base = u + l.px * LINE * .5 + l.px * .36, rb = foot ? rm + base : rm - base; u += l.px * LINE; cx.font = `${l.px}px ${col.font}`;  // rb: the radius of the line the letters stand on
    const say = l.w / rb < .05 ? [l.t] : [...l.t]; let s = -l.w / 2; for (const g of say) { const gw = say.length > 1 ? glyph(g, l.px) : l.w, q = a + dir * (s + gw / 2) / rb, t = q + dir * PI / 2; s += gw; cx.setTransform(dpr * Math.cos(t), dpr * Math.sin(t), -dpr * Math.sin(t), dpr * Math.cos(t), dpr * (x + rb * Math.cos(q)), dpr * (y + rb * Math.sin(q))); cx.fillText(g, -gw / 2, 0); } }
}
const tone = (c, on) => { const q = rank.get(c.n), k = c.side + (q ? q.k[0] : '' + c.branch + +c.wife + Math.min(c.k, 40)) + on; let t = col.soft.get(k); if (t) return t; const s = col.side[c.side];
  let v = q ? q.k === 'king' ? col.gold : mix(col.g, s, .88) : mix(col.g, s, (.47 - .3 * Math.min(1, (c.k - 1) / 22) - .05 * Math.min(1, Math.max(0, c.k - 23) / 17)) * (c.branch ? .7 : 1) * (c.wife ? .86 : 1)); if (on === false) v = mix(v, col.g, q ? .5 : .55); else if (on && !q) v = mix(col.g, s, .62); col.soft.set(k, t = {fill: css(v), ink: dark(v) ? '#fff' : css(col.i)}); return t; };
const sector = (r0, r1, a0, a1) => { cx.beginPath(); cx.arc(x, y, r1, a0, a1); cx.arc(x, y, r0, a1, a0, true); cx.closePath(); };

function paint() {
  asked = 0; if (!D || !W) return; const dpr = paper ? 3 : Math.min(3, devicePixelRatio || 1); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  view = [side && !paper && z > 1.02 ? info.offsetLeft + info.offsetWidth : 0, 0, W, H]; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.textAlign = 'left'; cx.lineJoin = 'round';
  // what the window shows, seen from the middle: nearest and farthest radius, direction and half its breadth
  const nx = Math.max(0, Math.min(W, x)), ny = Math.max(0, Math.min(H, y)), near = Math.hypot(nx - x, ny - y), corner = [[0, 0], [W, 0], [0, H], [W, H]], far = Math.max(...corner.map(p => Math.hypot(p[0] - x, p[1] - y))), to = Math.atan2(H / 2 - y, W / 2 - x), turn = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, half = near ? Math.max(...corner.map(p => Math.abs(turn(Math.atan2(p[1] - y, p[0] - x) - to)))) : PI;
  const seen = D.cells.filter(c => c.r1 * z >= near && c.r0 * z <= far && Math.abs(turn((c.a0 + c.a1) / 2 - to)) <= half + (c.a1 - c.a0) / 2), path = lit === null ? null : way(lit), hover = over === null || over === lit ? null : way(over), text = [];
  for (const c of seen) {
    const on = path ? path.has(c.n) : null, r0 = c.r0 * z, r1 = c.r1 * z, t = r1 - r0, arc = (c.a1 - c.a0) * r0, gr = Math.min(c.ends ? 3.5 : 1, t * (c.ends ? .3 : .13)), ga = Math.min(.9, arc * .12) / 2, f = tone(c, on === null ? null : on);
    cx.fillStyle = f.fill; sector(r0, r1 - gr, c.a0 + ga / r0, c.a1 - ga / r0); cx.fill();
    // the edge towards the child: dashed where the step is uncertain
    if (c.dash && t > 7 && (c.c1 - c.c0) * r0 > 9) { const q = Math.min(1, t / 16); cx.lineWidth = 2.6 * q; cx.strokeStyle = css(col.g); cx.beginPath(); cx.arc(x, y, r0, c.c0 + 1 / r0, c.c1 - 1 / r0); cx.stroke(); cx.lineWidth = 1.4 * q; cx.strokeStyle = css(col.i, .8); cx.setLineDash([4 * q, 3.4 * q]); cx.beginPath(); cx.arc(x, y, r0, c.c0 + 1 / r0, c.c1 - 1 / r0); cx.stroke(); cx.setLineDash([]); }
    text.push(c);
  }
  const edge = (c, w) => { cx.lineWidth = Math.max(.6, Math.min(w, (c.r1 - c.r0) * z * .16)); sector(c.r0 * z, c.r1 * z - .5, c.a0, c.a1); cx.stroke(); }; cx.strokeStyle = css(col.i, .8); if (hover) for (const c of seen) if (hover.has(c.n)) edge(c, 1.5);
  for (const n of [over, lit]) { const c = n !== null && D.by.get(n); if (c) { cx.strokeStyle = css(col.i); edge(c, 3.4); } }
  // the middle
  const r = D.r0 * z - 1; cx.fillStyle = css(mix(col.g, [255, 255, 255], .55)); cx.strokeStyle = css(col.i); cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, r, 0, 2 * PI); cx.fill(); cx.stroke();
  { const e = M.end, px = Math.min(30, r * 2 / 3.55), d = e.d && e.d[+en()], ok = r > 34; cx.fillStyle = css(col.i); cx.font = `${px}px ${col.font}`; cx.fillText(e.h, x - glyph(e.h, px) / 2, y + (d && ok ? px * .1 : px * .36)); if (d && ok) { cx.font = `${px * .72}px ${col.font}`; cx.fillText(d, x - glyph(d, px * .72) / 2, y + px * 1.05); } }
  for (const c of text) { const w = pick(c); if (w) write(c, w, tone(c, path ? path.has(c.n) : null).ink, dpr); }
  if (paper) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); const e = +en(); [[col.gold, ['왕', 'King']], [mix(col.g, col.side[0], .88), ['주요 인물, 아버지 쪽', 'Notable people, father’s side']], [mix(col.g, col.side[1], .88), ['주요 인물, 어머니 쪽', 'Notable people, mother’s side']], [null, ['추정', 'Probable']]].forEach(([c, t], i) => { const v = H - 128 + i * 32; if (c) { cx.fillStyle = css(c); cx.fillRect(4, v, 30, 18); } else { cx.strokeStyle = '#000'; cx.lineWidth = 1.6; cx.setLineDash([5, 4]); cx.beginPath(); cx.moveTo(4, v + 9); cx.lineTo(34, v + 9); cx.stroke(); cx.setLineDash([]); } cx.fillStyle = '#000'; cx.font = `20px ${col.font}`; cx.fillText(t[e], 44, v + 16); }); }
  cx.setTransform(1, 0, 0, 1, 0, 0);
}
const ask = () => { asked ||= requestAnimationFrame(paint); };

function tell(n) {  // the person at the fixed place: at the left, on a narrow screen under the circle
  for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.n === lit);
  const p = n === null || n < 0 ? null : M.P[n]; if (!p) { info.innerHTML = `<p class="fc-how">${bi('칸을 누르면 그 사람이 여기에 보인다', 'Tap a segment to see who it is')}</p><p class="fc-how">${bi('굵은 흰 선에서 한 집안의 기록이 끝난다', 'A thick white line: the record of that family ends here')}</p>`; return; }
  const d = M.told(n), q = rank.get(n), t = q && (q.k === 'king' && q.t[0] === p.h ? q.o : q.t), r = rel && rel[p.r];
  info.innerHTML = `<p class="fc-n"><b>${p.n ? bi(p.h, p.n) : esc(p.h)}</b>${p.j ? ` <span lang="ko-Hant">${esc(p.j)}</span>` : ''}</p><p class="fc-d">${[d, r, t].filter(Boolean).map(l => `<span>${bi(...l)}</span>`).join(' ')}</p><button type="button">${bi('글 읽기', 'Read the article')}</button>`; info.dataset.n = n;
}
// who the gold and dark arcs are: all kings, and eight main people of each side: those of SURE, then the longest articles (w in rank.json), the oldest first
function names() {
  const year = n => { const s = M.years(n)?.[0] || '', y = s.match(/\d{3,4}/g); return !y ? 2000 - M.g(n) * 29 : y.length < 2 && !/년생/.test(s) ? +y[0] - 55 : +y[0]; }, of = k => [...rank].filter(([n, q]) => q.k === k && M.up.has(n)), realm = (s, r) => (s.match(r) || [''])[0];
  const row = ([n, q]) => { const p = M.P[n], king = q.k === 'king'; return `<li><button type="button" data-n="${n}" aria-pressed="false" class="fc-${p.s}">${king ? `<i>${bi(realm(q.t[0], /신라|고려|조선/), realm(q.t[1], /Silla|Goryeo|Joseon/))}</i> ` : ''}<b>${p.n ? bi(p.h, p.n.replace(/^King /, '')) : esc(p.h)}</b>${king ? '' : ` <i>${bi(...q.t)}</i>`}</button></li>`; }, old = (a, b) => year(a[0]) - year(b[0]);
  const kings = of('king').sort(old), main = s => { const all = of('main').filter(([n]) => M.P[n].s === s), sure = all.filter(([n]) => SURE.has(M.P[n].i)); return [...sure, ...all.filter(e => !sure.includes(e)).sort((a, b) => (b[1].w || 0) - (a[1].w || 0))].slice(0, 8).sort(old); }; if (!rank.size) return '';
  return `<h2>${bi('왕', 'Kings')}</h2><ul class="fc-kings" style="--half:${Math.ceil(kings.length / 2)}">${kings.map(row).join('')}</ul><h2>${bi('주요 인물', 'Notable people')}</h2><div class="fc-sides">${[['p', '아버지 쪽', 'Father’s side'], ['y', '어머니 쪽', 'Mother’s side']].map(([s, k, e]) => `<section><h3 class="fc-${s}">${bi(k, e)}</h3><ul>${main(s).map(row).join('')}</ul></section>`).join('')}</div>`;
}
// size and place
function hold() { const mx = X0, my = C0, dx = x - mx, dy = y - my, d = Math.hypot(dx, dy), m = z <= 1.001 ? 0 : Math.max(0, D.R * (z - .6)); if (d > m) { x = mx + dx * m / (d || 1); y = my + dy * m / (d || 1); } }
function set(nz, px, py) { nz = Math.max(1, Math.min(MAXZ(), nz)); const f = nz / z; x = px + (x - px) * f; y = py + (y - py) * f; z = nz; hold(); buttons(); ask(); }
const buttons = () => { el.classList.toggle('fc-in', z > 1.02); const b = el.closest('.ftree'); if (!b) return; for (const [d, v] of [['out', z <= 1.001], ['in', z >= MAXZ() * .999]]) b.querySelector(`[data-do=${d}]`)?.setAttribute('aria-disabled', v); };
function go(nz, tx, ty) {  // to size nz with the middle of the circle at tx, ty; the size changes evenly, and the place with it
  nz = Math.max(1, Math.min(MAXZ(), nz)); const z0 = z, x0 = x, y0 = y, t0 = performance.now(), id = ++fly; const end = () => { z = nz; x = tx; y = ty; hold(); buttons(); ask(); }; if (matchMedia('(prefers-reduced-motion:reduce)').matches) return end();
  const step = t => { if (id !== fly) return; const k = Math.max(0, Math.min(1, (t - t0) / 560)), e = k < .5 ? 4 * k ** 3 : 1 - 4 * (1 - k) ** 3; if (k === 1) return end(); z = z0 * (nz / z0) ** e; const s = Math.abs(nz - z0) < 1e-6 ? e : (z - z0) / (nz - z0); x = x0 + (tx - x0) * s; y = y0 + (ty - y0) * s; ask(); requestAnimationFrame(step); }; requestAnimationFrame(step);
}
const home = () => go(1, X0, C0);
const zoomAt = (nz, px, py) => { nz = Math.max(1, Math.min(MAXZ(), nz)); if (nz === 1) return home(); const f = nz / z; go(nz, px + (x - px) * f, py + (y - py) * f); };
const spot = (c, s = z) => { const a = (c.a0 + c.a1) / 2, r = (c.r0 + c.r1) / 2 * s; return [r * Math.cos(a), r * Math.sin(a)]; };
const readable = c => { for (const b of words(c)) if (b.need === READ && Math.max(b.along, b.across) * z >= READ) return true; return false; };
function closer(c, px, py) {  // comes closer at the place that was tapped, until the name can be read
  const f = Math.max(...words(c).filter(b => b.need === READ).map(b => Math.max(b.along, b.across))), nz = Math.max(z, Math.min(MAXZ(), 15 / f)), pad = 40 / (c.r0 * nz); let a = (c.a0 + c.a1) / 2; if (px !== undefined && c.a1 - c.a0 > 2 * pad) { let q = Math.atan2(py - y, px - x); while (q < c.a0 - .5) q += 2 * PI; while (q > c.a1 + .5) q -= 2 * PI; a = Math.max(c.a0 + pad, Math.min(c.a1 - pad, q)); } const rm = (c.r0 + c.r1) / 2 * nz; go(nz, X0 - rm * Math.cos(a), C0 - rm * Math.sin(a)); }
function light(n, near) { lit = n; tell(n); const c = n !== null && D.by.get(n); if (c && near && z > 1.02) { const [dx, dy] = spot(c), m = Math.min(W, H) * .12, sx = x + dx, sy = y + dy; if (!readable(c)) closer(c); else if (sx < m || sx > W - m || sy < m || sy > 2 * C0 - m) go(z, X0 - dx, C0 - dy); } ask(); }
function who(px, py) {  // the person under a point; -1 = the middle, null = nobody
  const dx = px - x, dy = py - y, d = Math.hypot(dx, dy) / z; if (d < D.r0) return -1; if (d > D.R) return null; const side = dx < 0 ? 0 : 1; let a = Math.atan2(dy, dx); if (!side && a > -PI / 2) a -= 2 * PI;
  for (let k = 1; k < D.r[side].length; k++) if (d <= D.r[side][k]) { const l = D.row[side][k], c = l.find(c => a >= c.a0 && a <= c.a1); return c ? c.n : D.row[side].flat().find(c => c && d >= c.r0 && d <= c.r1 && a >= c.a0 && a <= c.a1)?.n ?? null; } return null;
}
const read = n => { try { sessionStorage.circleAt = JSON.stringify({z, x: (x - X0) / (D.R * z), y: (y - C0) / (D.R * z), n}); } catch (e) {} o.open(n); };

return {
  plan,
  mount(where, given) {
    el = where; o = given; ({M, T} = o); rank = o.rank || new Map(); el.classList.add('fc');
    el.innerHTML = '<canvas tabindex="0" role="application" aria-label="원형 가계도 Family circle" aria-describedby="fc-info"></canvas><div class="fc-info" id="fc-info" aria-live="polite"></div><nav class="fc-list" aria-label="왕과 주요 인물 Kings and notable people"></nav>'; el.insertAdjacentHTML('afterbegin', `<p class="fc-top">${bi('칸을 누르면 그 사람이 아래에 보인다', 'Tap a segment to see who it is')}</p>`); [, cv, info, list] = el.children; list.innerHTML = names(); cx = cv.getContext('2d'); tell(null);
    fetch('data/people.json').then(r => r.json()).then(p => { rel = p.rel; if (lit !== null) tell(lit); }).catch(() => {});
    try { if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') if (JSON.parse(sessionStorage.treeAt || '{}').now === 'circle') was = JSON.parse(sessionStorage.circleAt || 'null'); } catch (e) {}
    document.fonts?.addEventListener('loadingdone', () => { wide.clear(); ask(); }); new MutationObserver(() => { if (D && el.offsetWidth) this.draw(-1, lit); }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang', 'data-l']});
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, down = new Map(); let moved = false, start = null;
    const grip = () => { const p = [...down.values()]; start = p.length ? {d: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0, m: p.length > 1 ? [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] : p[0], z, x, y} : null; };
    cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; fly++; if (!down.size) moved = false; down.set(e.pointerId, at(e)); try { cv.setPointerCapture(e.pointerId); } catch (x) {} grip(); });
    cv.addEventListener('pointermove', e => { const p = at(e); if (!down.has(e.pointerId)) { if (e.pointerType !== 'mouse') return; const n = who(...p), was = over; over = n === -1 ? null : n; cv.style.cursor = n === null || n < 0 ? 'grab' : readable(D.by.get(n)) ? 'pointer' : 'zoom-in'; if (over !== was) { if ((over ?? lit) !== null) tell(over ?? lit); ask(); } return; }
      down.set(e.pointerId, p); const l = [...down.values()]; if (l.length > 1) { moved = true; const d = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]), m = [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], nz = Math.max(1, Math.min(MAXZ(), start.z * d / (start.d || 1))), f = nz / start.z; z = nz; x = m[0] + (start.x - start.m[0]) * f; y = m[1] + (start.y - start.m[1]) * f; hold(); buttons(); ask(); return; }
      const dx = p[0] - start.m[0], dy = p[1] - start.m[1]; if (!moved && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 5 : 10)) return; moved = true; x = start.x + dx; y = start.y + dy; hold(); cv.style.cursor = 'grabbing'; ask(); });
    const up = e => { if (!down.delete(e.pointerId)) return; grip(); cv.style.cursor = ''; if (moved || down.size || e.type === 'pointercancel') return; const n = who(...at(e)); if (n === null) return light(null); if (n < 0) { light(null); return home(); }
      const c = D.by.get(n), ok = readable(c); if (ok && (e.pointerType === 'mouse' || lit === n)) return read(n); light(n); if (!ok) closer(c, ...at(e)); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (over !== null) { over = null; if (lit !== null) tell(lit); ask(); } });
    cv.addEventListener('wheel', e => { e.preventDefault(); fly++; const d = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))); set(z * Math.exp(-d * (e.ctrlKey ? .012 : .0042)), ...at(e)); }, {passive: false});
    list.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n; if (lit === n) return read(n); light(n); if (z > 1.001) home(); if (!side) el.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
    info.addEventListener('click', e => { if (e.target.closest('button')) read(+info.dataset.n); });
    // arrows: left and right along the ring, up to the father, down to the child
    cv.addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const k = e.key, c = lit === null ? null : D.by.get(lit); let to; if (k === 'Enter' || k === ' ') { if (c) { e.preventDefault(); read(lit); } return; } if (k === '+' || k === '=') return this.zoom('in'); if (k === '-') return this.zoom('out'); if (k === '0' || k === 'Home') return home(); if (k === 'Escape') { light(null); return; }
      if (!/^Arrow/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (!c) return light(M.roots[k === 'ArrowRight' ? 1 : 0], true);
      if (k === 'ArrowDown') to = c.child; else if (k === 'ArrowUp') to = D.cells.find(d => d.child === c.n)?.n; else { const l = c.k === 1 ? M.roots.map(n => D.by.get(n)) : D.row[c.side][c.k]; to = l[l.indexOf(c) + (k === 'ArrowRight' ? 1 : -1)]?.n; }
      if (to === undefined) return; if (to < 0) return light(null); light(to, true); });
  },
  draw(n, l) {  // n or l: the person who is lit; 박종우 stays in the middle
    paper = !!el.closest('.ft-paper'); const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const old = {W, H, z, x, y, X0, C0, R: D?.R}; W = w; H = h; colours(); side = paper || W > 640 && W > H * 1.2; el.classList.toggle('fc-under', !side); if (!side) W = el.clientWidth; const R = side ? Math.min(W / 2, H / 2) - 7 : Math.min(W / 2 - 3, Math.max(140, (H - (W < 500 ? 44 : 170)) / 2)); if (!side) H = 2 * R + 8; cv.style.height = side ? '' : H + 'px'; C0 = H / 2; const gut = info.offsetLeft + 13, slim = side && W / 2 - R - gut < 226, wide = (slim ? 186 : 264) + 28 * en(); list.style.setProperty('--wide', wide + 'px'); el.classList.toggle('fc-slim', slim); X0 = side && !paper && list.firstChild ? Math.max(R + 8, Math.min(W / 2, W - gut - wide - 16 - R)) : W / 2;  // the circle gives way to the list a little
    if (!D || Math.abs(D.R - R) > .5) D = plan(M, T, R); const who = n >= 0 ? n : l ?? null; if (who !== lit && !paper) { lit = who; tell(lit); }
    if (paper) { this.back ||= old; z = 1; x = X0; y = C0; over = null; paint(); return; }
    const b = this.back || (old.W ? old : null); this.back = null; if (b) { z = b.z; x = X0 + (b.x - b.X0) * R / b.R; y = C0 + (b.y - b.C0) * R / b.R; } else if (was) { z = was.z; x = X0 + was.x * R * z; y = C0 + was.y * R * z; light(was.n); was = null; } else { z = 1; x = X0; y = C0; }
    z = Math.max(1, Math.min(MAXZ(), z)); hold(); buttons(); paint();
  },
  zoom(what) { if (what === 'fit') return home(); const c = lit !== null && z < 1.02 ? D.by.get(lit) : null; if (what === 'in' && c) { const nz = Math.min(MAXZ(), z * 1.8), [dx, dy] = spot(c, nz); return go(nz, X0 - dx, C0 - dy); } zoomAt(z * (what === 'in' ? 1.8 : 1 / 1.8), X0, C0); },
  state: () => ({z, x, y, D, lit, W, H, max: D && MAXZ()}), who, paint,

  check(dir) {  // node, no DOM: nobody twice, nobody missing, parents over the child's arc and touching it, no empty wedge, the sides apart, at least 20 rings
    const fs = require('fs'), path = require('path'); dir ||= path.join(__dirname, '../dist/data'); const J = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), T = require('./layout.js'), kin = J('kin.json'), people = J('people.json'), M = T.model(kin, people), P = people.p; let bad = 0;
    for (const R of [380, 187, 538]) {
      const t0 = Date.now(), D = plan(M, T, R), ms = Date.now() - t0, E = 1e-6, f = {twice: D.cells.length - new Set(D.cells.map(c => c.n)).size, missing: [...M.up].filter(n => !D.by.has(n)).length, wrongSide: 0, notCovered: 0, notTouching: 0, emptyWedge: 0, overlap: 0, unreadable: 0, wrongChild: 0};
      for (const c of D.cells) { const s = P[c.n].s === 'p' ? 0 : 1; if (s !== c.side || (s ? c.a0 < -PI / 2 - E || c.a1 > PI / 2 + E : c.a1 > -PI / 2 + E || c.a0 < -1.5 * PI - E) || c.k > 1 && (s ? c.a0 < -PI / 2 + GAP - E : c.a1 > -PI / 2 - GAP + E)) f.wrongSide++; if (c.child >= 0 && P[c.child].s !== P[c.n].s) f.wrongSide++;
        const h = (kin.rel[c.n]?.h || [])[0], down = kin.nx[h ?? c.n]; if (down !== c.child) f.wrongChild++; if (c.c1 - c.c0 < E) f.notTouching++; const own = D.by.get(M.f(c.n)); if (own && own.child !== c.n && !(own.a0 <= c.a0 + E && own.a1 >= c.a1 - E && !c.ends)) f.notCovered++;
        const up = D.cells.filter(d => d.child === c.n); if (up.length && (Math.min(...up.map(d => d.a0)) > c.a0 + E + (c.k === 1 ? GAP : 0) || Math.max(...up.map(d => d.a1)) < c.a1 - E - (c.k === 1 ? GAP : 0))) f.notCovered++;
        const [u, v] = D.fit([[P[c.n].h, 1]], c.a1 - c.a0, c.r0, c.r1), l = D.two(P[c.n].h), [q, w] = l ? D.fit(l.map(s => [s, 1]), c.a1 - c.a0, c.r0, c.r1) : [0, 0]; if (Math.max(u, v, q, w) * 20 / D.p < 11) f.unreadable++; }
      D.r.forEach((r, s) => { for (let k = 1; k < r.length; k++) { const m = (r[k - 1] + r[k]) / 2, l = D.cells.filter(c => c.side === s && c.r0 < m && c.r1 > m).sort((a, b) => a.a0 - b.a0); let at = l[0].a0; const g = k > 1 ? GAP : 0, from = s ? g - PI / 2 : g - 1.5 * PI, to = s ? PI / 2 - g : -PI / 2 - g; if (Math.abs(at - from) > 1e-4) f.emptyWedge++; for (const c of l) { if (c.a0 > at + 1e-4) f.emptyWedge++; if (c.a0 < at - 1e-4) f.overlap++; at = c.a1; } if (Math.abs(at - to) > 1e-4) f.emptyWedge++; } if (Math.abs(r[r.length - 1] - R) > .01) f.emptyWedge++; });
      const rings = D.r.map(r => r.length - 1); if (Math.min(...rings) < 20) f.rings = 1; if (D.seen < 4) f.seen = 1; const n = Object.values(f).reduce((a, b) => a + b); bad += n; console.log(`R ${R}: ${D.cells.length} people, rings ${rings}, ${ms} ms, names in the first ${D.seen} rings at once, every name from size ${(11 / D.p).toFixed(1)}`, n ? JSON.stringify(f) : 'ALL 0');
    }
    if (bad) process.exit(1);
  }
};
});
