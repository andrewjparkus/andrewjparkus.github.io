/* Who belongs to whom in the family tree, the words of a box, and where everybody stands in the simple tree. No DOM, no library: model(kin, people) once, then simple(model, data/simple.json, width).
   fit() makes the words of one box; every view uses it. How wide a word is, is reckoned (em, wid), not measured. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.FamilyTreeLayout = make(); })(typeof self === 'undefined' ? this : self, function () {
'use strict';
function model(kin, people) {
  const P = people.p, N = P.length, rel = Array.from({length: N}, (_, n) => kin.rel[n] || {}), set = a => new Set(a || []);
  const M = {P, N, kin, nx: kin.nx, dash: set(kin.dash), unsure: set(kin.u), end: kin.end, ix: new Map(P.map((p, n) => [p.i, n])), g: n => P[n].g};
  M.f = n => rel[n].f ? rel[n].f[0] : -1; M.b = n => rel[n].b ? rel[n].b[0] : -1; M.w = n => rel[n].w || []; M.h = n => rel[n].h ? rel[n].h[0] : -1; M.m = n => rel[n].m ? rel[n].m[0] : -1; M.c = n => rel[n].c || []; M.mom = n => M.m(n) >= 0 ? M.m(n) : (kin.mom || {})[n] ?? -1;  // children, oldest first; the mother, also where the cards alone tell which of several wives she is
  const up = set(); for (let n = 0; n < N; n++) if (kin.nx[n] >= 0) { up.add(n); up.add(kin.nx[n]); }
  M.up = up; M.roots = [...up].filter(n => kin.nx[n] < 0).sort((a, b) => (P[a].s === 'p' ? 0 : 1) - (P[b].s === 'p' ? 0 : 1));
  // brothers and sisters, oldest first. An adopted man has two kinds: with his father (sib) and with his birth father (own)
  const all = n => rel[n].s || []; M.sib = n => M.b(n) < 0 ? all(n) : all(n).filter(s => M.f(s) !== M.b(n)); M.own = n => M.b(n) < 0 ? [] : all(n).filter(s => M.f(s) === M.b(n));
  // the two main lines, with the wives
  const main = set(); for (let n of M.roots) for (; n >= 0; n = M.f(n)) { main.add(n); for (const w of M.w(n)) main.add(w); } M.main = main;
  M.years = n => { const d = P[n].d; return d ? (Array.isArray(d) ? d : [d, d]) : null; };
  M.alive = n => { const d = M.years(n); return !!d && !/사망|별세|\d–\d/.test(d[0]) && (/현재|19[2-9]\d/.test(d[0]) || kin.at[n] === 0); };
  M.told = n => { const d = M.years(n); return d && (!M.alive(n) || main.has(n)) ? [d[0].replace(/(\d)–현재/, '$1년생'), d[1].replace(/^(\d+)–Present/, 'b. $1')] : null; };  // the years a box shows: of the dead, and of the living only parents and grandparents
  return M;
}

// how wide a text is (em, measured in the fonts of the page); a long word cut in two
const EM = c => c === '□' ? 1.15 : /[가-힣]/.test(c) ? .885 : /[\u2e80-\u9fff\uf900-\ufaff]/.test(c) ? 1 : /[–]/.test(c) ? .5 : /[\d]/.test(c) ? .49 : /[ .,()]/.test(c) ? .3 : /[A-ZMm]/.test(c) ? .72 : .47, em = s => { let a = 0; for (const c of s) a += EM(c); return a; };
const cut = s => s.replace(/ ?\(/, ' (').split(' ').flatMap(t => t.length > 4 && !/[(A-Za-z\d]/.test(t) ? [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))] : [t]);
const LATIN = Object.fromEntries('a399 b515 c389 d506 e381 f287 g435 h515 i245 j226 k469 l240 m778 n528 o495 p519 q522 r334 s323 t314 u527 v438 w685 x430 y438 z377 A692 B587 C710 D754 E564 F512 G729 H810 I340 J340 K681 L584 M901 N792 O763 P552 Q763 R713 S465 T670 U738 V672 W916 X707 Y578 Z603'.split(' ').map(t => [t[0], t.slice(1) / 1000])), wid = (s, tight) => { let a = 0; for (const c of String(s)) a += (LATIN[c] ?? EM(c)) - (tight ? .04 : 0); return a; };  // em, with the true widths of the Latin letters (Garamond); tight: set a little closer
/* One box, the same in every view: the words of a person for a box w wide, their sizes and the height they need. o: {en, phone, l: small words over the name [ko, en], pic: file name of a picture, F: sizes}
   A picture stands beside the words where the box is at least 160 px wide, else above them */
const type = (w, phone) => phone ? {n: w > 74 ? 17 : 15, j: 14, t: 14, y: 14, l: 1.24} : w > 190 ? {n: 22, j: 18, t: 17, y: 17, l: 1.25} : w > 128 ? {n: 20, j: 16, t: 16, y: 16, l: 1.25} : {n: w > 106 ? 18 : 17, j: 15, t: 15, y: 15, l: 1.25};
const fold = (s, px, w) => { const out = [], wide = t => wid(t.trim()) * px > w, half = t => { let k = Math.ceil(t.trim().length / 2); while (k > 3 && wide(t.slice(0, k) + '-')) k--; const rest = t.slice(k); return [t.slice(0, k), ...(wide(rest) && rest.length > 3 ? half(rest) : [rest])]; };
    const bits = String(s).split(/(?<=[ –])|(?<=[a-z]-)(?=[A-Za-z])/).flatMap(t => !wide(t) ? [t] : /\(/.test(t) ? t.split(/(?=\()/) : /^[가-힣\u3400-\u9fff\uf900-\ufaff]{4,}/.test(t) ? half(t) : [t]);
    for (const t of bits) { const l = out.length && out[out.length - 1] + t; if (l && !wide(l)) out[out.length - 1] = l; else out.push(t); } return out.map(t => t.trim()); };
// no Latin word is ever cut: where one is too wide, the lines of its kind (name, title) get smaller together, and a title that would need less than 11 px has a short form
const SHORT = {Schoolteacher: 'Teacher', 'Built Gyeongpodae': 'Built a pavilion', 'Fell at Ssangnyeong': 'Fell in battle'};
const longest = (s, tight) => Math.max(0, ...String(s).split(/(?<=[ –])|(?<=[a-z]-)(?=[A-Za-z])|(?=\()/).map(t => t.trim()).filter(t => /[A-Za-z]{2}/.test(t)).map(t => wid(t, tight)));
function fit(M, n, w, o = {}) {
  const k = o.en ? 1 : 0, F = o.F || type(w, o.phone), side = o.pic && w >= 160, pad = o.phone ? 5 : 7, [pw, ph] = o.phone ? [33, 44] : [45, 60], room = w - (o.phone ? 3 : 8) - (side ? pw + 8 : 0), l = [];
  const inner = room - (!o.phone ? 0 : n >= 0 && (M.main.has(n) || M.rank?.get(n)?.k === 'king') ? 2.5 : .5), size = (s, px) => longest(s) * px <= inner ? px : Math.min(px, Math.floor(inner / longest(s, 1) * 4) / 4);  // inner: between the thicker edges of a king or of the main line
  const put = (c, s, px) => { if (SHORT[s] && size(s, px) < 11) s = SHORT[s]; if (longest(s) * px > inner) { const z = size(s, px); return fold(s, z, inner).forEach(t => l.push({c, t, px: z, tight: 1})); } fold(s, px, room).forEach(t => l.push({c, t, px: Math.min(px, Math.max(14, Math.floor(room / wid(t) * 2) / 2))})); };
  if (n < 0) { put('n', M.end.h, F.n); if (M.end.d) put('y', M.end.d[k], F.y); }
  else { const p = M.P[n], y = M.told(n), t = M.rank && M.rank.get(n), nm = k && p.n || p.h, tight = Math.floor(room / wid(nm)); if (o.l) put('l', o.l[k], F.t); put('n', nm, tight < F.n && tight >= Math.min(16, F.n - 1) ? tight : F.n);
    if (p.j && !o.phone) { const a = l[l.length - 1]; if (wid(a.t) * a.px + 6 + wid(p.j) * F.j <= room && !(k && p.n)) a.j = p.j; else put('j', p.j, F.j); } if (t) put('t', t.t[k], F.t); if (y && (!o.phone || room > 62)) put('y', y[k], F.y); }
  const words = Math.round(l.reduce((a, t) => a + t.px * F.l, 0)); return {n, w, t: l, pic: o.pic || '', above: !!o.pic && !side, h: 2 * pad + (!o.pic ? words : side ? Math.max(ph + 2, words) : words + ph + 5)};
}
/* The simple tree (view 'default'): S = data/simple.json, W = the room beside the left edge. One generation = one row; every line goes straight up, a couple is joined by a level line.
   Never wider than W: where a row has too many people for boxes side by side they stand in two lines of height, every other one higher. o: {en, phone} the language and the small letters of a phone */
function simple(M, S, W, o = {}) {
  const wide = W >= 970, K = wide ? S.wide : S.narrow, u = W / K.W, big = (K.W - K.C) / 3 * u, faces = o.faces || new Map(), G = Math.max(...S.p.map(p => p.g)), rows = [], at = new Map(), kids = new Map();
  for (const p of S.p) { const it = {...p, x: K.x[p.n] * u, up: []}; at.set(p.n, it); (rows[p.g] ||= []).push(it); } for (const it of at.values()) if (it.c >= 0) at.get(it.c).up.push(it);
  const [f, m] = M.roots.map(n => at.get(n)), end = {n: -1, g: 0, x: K.C * u, up: [], s: 'e'}; rows[0] = [end]; at.set(-1, end); f.c = m.c = -1;
  const box = [], lines = [], out = []; let y = o.phone ? 20 : 26; const jog = [], gap = [];
  // the rows: sorted, how wide a box is, and in rows with two lines of height who stands in the higher one (v = 1): the main line keeps to the lower one; a child of two lone parents stands higher, so that both lines reach it
  const forks = new Set(S.also.map(l => l[0])), row = rows.map((r, g) => { r.sort((a, b) => a.x - b.x); const few = g > S.low && r.length < 3, one = g <= S.low || wide || r.length < 6, w = Math.min(o.phone ? 92 : 232, (g <= S.low ? big : (few ? wide ? 1.8 : 2.4 : wide ? 1 : 2) * u) - (o.phone ? 4 : g <= S.low || few ? 16 : 10)); for (const it of r) it.v = 0;
    // two neighbours less than a box apart take turns; whose lines need room at the foot (the main line, a parent with lines to two children) stands low, else every other one
    if (!one) { const cost = (it, v) => v ? it.m ? 100 : forks.has(it.n) ? 10 : 0 : it.up.some(a => a.l) ? 50 : 0; let best = [0, 1].map(v => ({c: cost(r[0], v), l: [v]})); for (let i = 1; i < r.length; i++) best = [0, 1].map(v => [0, 1].map(o => ({c: best[o].c + cost(r[i], v) + (o === v ? r[i].x - r[i - 1].x < w + 3 ? 1e4 : 1 : 0), l: [...best[o].l, v]})).reduce((a, b) => b.c < a.c ? b : a)); (best[1].c < best[0].c ? best[1] : best[0]).l.forEach((v, i) => r[i].v = v); } return {w, one}; });
  // every line that goes from row to row: from a child up to his parent (it.up), and to a parent whose own line goes to another child (S.also). way: its place in every row, from below; on: it leaves the line to a brother instead of the parent's box
  const ways = [], thru = new Map(K.thru.map(t => [t.slice(0, 3).join(), t[3] * u])), join = new Map(S.join.map(t => [t[0] + ',' + t[1], t[2]])), D = o.phone ? 6 : 14;
  for (const c of at.values()) for (const p of c.up) if (p.a || p.l) ways.push({p, c, x0: c.x + (p === c.up.filter(q => q.a || q.l).reduce((a, b) => Math.abs(b.x - c.x) < Math.abs(a.x - c.x) - .5 ? b : a) ? 0 : Math.sign(p.x - c.up.find(q => q !== p && (q.a || q.l)).x) * (o.phone ? 9 : 16)), q: !!p.q, own: 1}); for (const [p, c, q] of S.also) ways.push({p: at.get(p), c: at.get(c), x0: at.get(c).x, q: !!q, also: 1});
  for (const w of ways) { const key = w.p.n + ',' + w.c.n; w.on = join.get(key); w.top = w.on === undefined ? w.p.g : at.get(w.on).g + 1; w.way = [w.x0]; for (let g = w.c.g + 1; g < w.top; g++) w.way.push(thru.get(key + ',' + g)); if (w.on !== undefined) w.way.push(thru.get(`${w.p.n},${w.on},${w.top}`)); w.king = [w.p, w.c].every(p => p.n >= 0 && M.rank?.get(p.n)?.k === 'king'); }
  // where the lines leave the foot of a box: one that can go straight down does; else his own line in the middle, the others beside it on the side they go to
  for (const p of at.values()) { const l = ways.filter(w => w.p === p && w.on === undefined), foot = p.v ? D : row[p.g].w / 2 - 10, used = p.v && !p.a && !p.l && p.c >= 0 ? [0] : [], put = (w, x) => { used.push(x); w.way.push(p.x + x); };
    if (p.v && l.length > 1 && !l.some(w => w.q)) { for (const w of l) { w.to = w.way[w.way.length - 1] - p.x; put(w, 0); } const stem = l.find(w => Math.abs(w.to) < 1) || l.reduce((a, b) => Math.abs(b.to) > Math.abs(a.to) ? b : a); for (const w of l) { w.team = l; if (w !== stem) { w.on = stem.c.n; w.beyond = Math.abs(stem.to) < 1 || w.to * stem.to < 0; } } continue; }  // no room for two lines at the foot of a box that stands high: they share the way out and part in the gap
    for (const w of l) w.to = w.way[w.way.length - 1] - p.x; for (const w of l) w.near = Math.abs(w.to) < 1 ? 0 : w.also && Math.abs(w.to) <= foot && !l.some(o => o !== w && o.to * w.to > 0 && Math.abs(o.to) > Math.abs(w.to)) ? 1 : 2; l.sort((a, b) => a.near - b.near || !!a.also - !!b.also || Math.abs(a.to) - Math.abs(b.to));
    for (const w of l) { const s = Math.sign(w.to); w.out = w.near === 1 ? w.to : 0; while (used.some(u => Math.abs(u - w.out) < D - .01)) w.out += s * D; used.push(w.out); }
    const places = l.map(w => w.out).sort((a, b) => a - b); l.sort((a, b) => a.to - b.to).forEach((w, i) => w.way.push(p.x + places[i])); }  // in the order of the children, so that no two of them cross
  // lines that shift in the same gap: each on its own level, so that no two lie on each other and as few as possible cross
  for (let g = 0; g < G; g++) { const l = jog[g] = []; for (const w of ways) { const k = g - w.c.g; if (k < 0 || g >= w.top) continue; const a = w.way[k], b = w.way[k + 1]; const t = w.team && k === w.way.length - 2 ? w.team : 0; if (t) { if (w === t[0]) { const as = t.map(v => v.way[v.way.length - 2]); l.push({t, as, b, lo: Math.min(b, ...as) - 6, hi: Math.max(b, ...as) + 6}); } } else if (Math.abs(a - b) > .5) l.push({w, as: [a], b, lo: Math.min(a, b) - 6, hi: Math.max(a, b) + 6}); }
    const within = (x, j) => x > j.lo && x < j.hi, hits = (i, j) => within(j.b, i) + i.as.reduce((n, a) => n + within(a, j) + 9 * (Math.abs(j.b - a) < 3), 0), meet = (i, j) => i.lo < j.hi && j.lo < i.hi, left = l.sort((i, j) => i.lo - j.lo).slice(), done = [];  // hits: how many lines cross when i lies above j
    while (left.length) { const bad = i => left.reduce((n, j) => n + (i !== j && meet(i, j) ? Math.max(0, hits(i, j) - hits(j, i)) : 0), 0), i = left.reduce((a, b) => bad(b) < bad(a) ? b : a); left.splice(left.indexOf(i), 1); i.v = Math.max(-1, ...done.filter(j => meet(i, j)).map(j => j.v)) + 1; done.push(i); }
    l.deep = Math.max(0, ...l.map(j => j.v + 1)); }
  for (let g = G; g >= 0; g--) { const r = rows[g], {w} = row[g], F = type(w, o.phone);
    for (const it of r) { it.w = g || !o.phone ? w : w * 1.4; Object.assign(it, fit(M, it.n, it.w, {...o, F, l: it.l, pic: faces.get(it.n)?.[0]})); it.bx = Math.max(0, Math.min(W - it.w, it.x - it.w / 2)); }
    const h = [0, 1].map(v => Math.max(0, ...r.filter(it => it.v === v).map(it => it.h))), hi = h[1] ? h[1] + (o.phone ? 9 : 12) : 0, R = {g, y, h: hi + h[0], from: 0, to: 0, n: r.length}; for (const it of r) { it.y = it.v ? y : y + hi; it.h = h[it.v]; } y += R.h; out.push(R); R.gap = y; if (g) { R.band = o.age && o.age(g) !== o.age(g - 1) ? o.phone ? 34 : 46 : 0; y += (o.phone ? 24 : 32) + 12 * Math.max(0, jog[g - 1].deep - 1) + R.band; } else y += o.phone ? 16 : 22; }
  out.forEach((r, i) => { r.from = i ? out[i - 1].to : 0; const n = r.g ? jog[r.g - 1].deep : 0, top = r.gap + r.band; r.to = r.band ? top : i < out.length - 1 ? top + (out[i + 1].y - top) * (Math.floor(n / 2) + .5) / (n + 1) : y; });  // the edge of the paper: above the lines that go sideways, or between two of them, never upon one
  const by = new Map(out.map(r => [r.g, r])), put = (it, seg, x) => lines.push({k: 'child', g: at.get(it.c).g, gp: it.g, f: it.n, n: it.c, dash: !!it.q, main: !!it.m, line: it.k, s: M.P[it.n].s, seg: seg.filter(q => Math.abs(q[0] - q[2]) + Math.abs(q[1] - q[3]) > .01), ...x});
  const level = (g, j) => { const r = by.get(g + 1), top = r.gap + (r.band || 0); return top + (by.get(g).y - top) * (j.v + 1) / (jog[g].deep + 1); };
  for (const w of ways) { const seg = [], c = w.c; let x = w.way[0], y0 = c.y; for (let k = 1; k < w.way.length; k++) { const j = jog[c.g + k - 1].find(j => j.w === w || k === w.way.length - 1 && j.t?.includes(w)); if (!j || w.team && w.on === undefined && Math.abs(x - w.way[k]) < .5) continue; const v = level(c.g + k - 1, j); seg.push([x, y0, x, v]); if (!w.team || k < w.way.length - 1 || w.on === undefined || w.beyond) seg.push([x, v, w.way[k], v]); x = w.way[k]; y0 = v; }
    if (w.on === undefined) seg.push([x, y0, x, w.p.y + w.p.h]); put(w.p, seg, {n: c.n, g: c.g, dash: w.q, ...(w.king ? {king: 1} : {}), ...(w.also ? {also: 1, main: false, line: 0} : {}), ...(w.on !== undefined ? {on: w.on} : {})}); }
  for (const it of at.values()) { if (it.n < 0 || it.c < 0 || it.a || it.l) continue; const c = at.get(it.c), foot = it.y + it.h;
    const a = c.up.find(q => q.a), s = Math.sign(it.x - a.x), edge = q => s * (q === a ? 1 : -1) > 0 ? q.bx + q.w : q.bx; if (it.v === a.v) { const v = a.y + a.h / 2; put(it, [[edge(a), v, edge(it), v]], {tie: 1}); } else if (it.v) { const v = a.y + a.h / 2; put(it, [[it.x, foot, it.x, v], [it.x, v, edge(a), v]], {tie: 1}); } else { const v = it.y + it.h / 2; put(it, [[edge(it), v, a.x, v]], {tie: 1}); } }
  const v = f.y + f.h / 2; lines.push({k: 'tie', root: 1, g: 1, gp: 1, seg: [[f.bx + f.w, v, m.bx, v]]}, {k: 'child', g: 0, gp: 1, n: -1, f: -2, seg: [[end.x, v, end.x, end.y]]});
  for (const it of at.values()) box.push({n: it.n, g: it.g, x: it.bx, y: it.y, w: it.w, h: it.h, k: 0, of: 1, q: 1, t: it.t, pic: it.pic, above: it.above, main: !!it.m, u: !!it.u, s: it.s || M.P[it.n].s, up: [...it.up.map(a => a.n), ...S.also.filter(l => l[1] === it.n).map(l => l[0])], c: it.c, cx: it.x}); box.sort((a, b) => b.g - a.g || a.x - b.x);
  const king = k => out.find(r => rows[r.g].some(it => it.n >= 0 && M.rank?.get(it.n)?.k === 'king' && M.rank.get(it.n).t[0].startsWith(k)))?.y ?? 0;  // land: where the jump to an age puts the upper edge of the window (12 px over the row): its founder's row, for 신라 the first row
  return {simple: true, land: {'신라': out[0].y, '고려': king('고려'), '조선': king('조선')}, boxes: box, lines, rows: out, w: W, h: y, mid: end.x, ix: new Map(box.map((b, i) => [b.n, i]))};
}
// the age the window shows, top = its upper edge in the drawing, H = its height: the paper a little under the middle, but never an older one than the jump that led there
const ERAS = ['오늘', '조선', '고려', '신라'];
function era(L, top, H, age) { if (top + H > L.h - 30) return ERAS[0]; const r = L.rows.find(r => top + H * .6 < r.to) || L.rows[L.rows.length - 1], at = [1, 2].find(i => top >= L.land[ERAS[i]] - 14) ?? 3; return ERAS[Math.min(at, ERAS.indexOf(age(r.g)))]; }
return {model, simple, fit, era, wid, em, cut, SHORT};
});
