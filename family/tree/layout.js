/* Where everybody stands in the family tree. No DOM, no library: model(kin, people) once, then layout(model, 'default' | 'all') and circle(model, person, size).
   One generation = one row. A couple is one box: the husband above, his wife (or wives) under him. The line of his father comes in at the top, the line of a wife's father
   comes down beside the box and in at her own half. So no line has to cross another: order() puts the people of a row in the order in which their families stand above them.
   The drawing has two ends, both without a crossing: "read" (every name at reading size; the fullest row decides the width, its boxes stand side by side) and "open" (all of it
   as wide as the window: a row with few people keeps its reading size, a crowded one is drawn as small as it must be). at(u) is everything between them, 0 = open, 1 = read: every place
   moves in a straight line, so the order in a row never changes and nothing can cross on the way. Father's side left, mother's side right; every person is there once. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.FamilyTreeLayout = make(); })(typeof self === 'undefined' ? this : self, function () {
'use strict';
// who reigned when: name, first and last year. Silla from its 38th king; 충숙왕 and 충혜왕 reigned twice. Years as Korean books count them (compared on 24 Dec 2026 with Wikipedia's list of monarchs of Korea, which gives 1864 for the change from 철종 to 고종)
const KINGS = [
  ['신라', 38, '원성왕 Wonseong 785 798,소성왕 Soseong 798 800,애장왕 Aejang 800 809,헌덕왕 Heondeok 809 826,흥덕왕 Heungdeok 826 836,희강왕 Huigang 836 838,민애왕 Minae 838 839,신무왕 Sinmu 839 839,문성왕 Munseong 839 857,헌안왕 Heonan 857 861,경문왕 Gyeongmun 861 875,헌강왕 Heongang 875 886,정강왕 Jeonggang 886 887,진성여왕 Jinseong 887 897,효공왕 Hyogong 897 912,신덕왕 Sindeok 912 917,경명왕 Gyeongmyeong 917 924,경애왕 Gyeongae 924 927,경순왕 Gyeongsun 927 935'],
  ['고려', 1, '태조 Taejo 918 943,혜종 Hyejong 943 945,정종 Jeongjong 945 949,광종 Gwangjong 949 975,경종 Gyeongjong 975 981,성종 Seongjong 981 997,목종 Mokjong 997 1009,현종 Hyeonjong 1009 1031,덕종 Deokjong 1031 1034,정종 Jeongjong 1034 1046,문종 Munjong 1046 1083,순종 Sunjong 1083 1083,선종 Seonjong 1083 1094,헌종 Heonjong 1094 1095,숙종 Sukjong 1095 1105,예종 Yejong 1105 1122,인종 Injong 1122 1146,의종 Uijong 1146 1170,명종 Myeongjong 1170 1197,신종 Sinjong 1197 1204,희종 Huijong 1204 1211,강종 Gangjong 1211 1213,고종 Gojong 1213 1259,원종 Wonjong 1259 1274,충렬왕 Chungnyeol 1274 1308,충선왕 Chungseon 1308 1313,충숙왕 Chungsuk 1313 1330,충혜왕 Chunghye 1330 1332,충숙왕 Chungsuk 1332 1339,충혜왕 Chunghye 1339 1344,충목왕 Chungmok 1344 1348,충정왕 Chungjeong 1348 1351,공민왕 Gongmin 1351 1374,우왕 U 1374 1388,창왕 Chang 1388 1389,공양왕 Gongyang 1389 1392'],
  ['조선', 1, '태조 Taejo 1392 1398,정종 Jeongjong 1398 1400,태종 Taejong 1400 1418,세종 Sejong 1418 1450,문종 Munjong 1450 1452,단종 Danjong 1452 1455,세조 Sejo 1455 1468,예종 Yejong 1468 1469,성종 Seongjong 1469 1494,연산군 Yeonsangun 1494 1506,중종 Jungjong 1506 1544,인종 Injong 1544 1545,명종 Myeongjong 1545 1567,선조 Seonjo 1567 1608,광해군 Gwanghaegun 1608 1623,인조 Injo 1623 1649,효종 Hyojong 1649 1659,현종 Hyeonjong 1659 1674,숙종 Sukjong 1674 1720,경종 Gyeongjong 1720 1724,영조 Yeongjo 1724 1776,정조 Jeongjo 1776 1800,순조 Sunjo 1800 1834,헌종 Heonjong 1834 1849,철종 Cheoljong 1849 1863,고종 Gojong 1863 1907,순종 Sunjong 1907 1910']
].flatMap(([realm, first, list]) => list.split(',').map((k, n) => { const [ko, en, a, b] = k.split(' '); return {realm, no: first + n, ko, en, a: +a, b: +b}; }));

function model(kin, people) {
  const P = people.p, N = P.length, rel = Array.from({length: N}, (_, n) => kin.rel[n] || {}), set = a => new Set(a || []);
  const M = {P, N, nx: kin.nx, word: kin.word || {}, dash: set(kin.dash), unsure: set(kin.u), at: kin.at, end: kin.end, ix: new Map(P.map((p, n) => [p.i, n])), g: n => P[n].g};
  M.f = n => rel[n].f ? rel[n].f[0] : -1; M.b = n => rel[n].b ? rel[n].b[0] : -1; M.w = n => rel[n].w || []; M.h = n => rel[n].h ? rel[n].h[0] : -1; M.m = n => rel[n].m ? rel[n].m[0] : -1;
  const up = set(); for (let n = 0; n < N; n++) if (kin.nx[n] >= 0) { up.add(n); up.add(kin.nx[n]); }
  M.up = up; M.roots = [...up].filter(n => kin.nx[n] < 0).sort((a, b) => (P[a].s === 'p' ? 0 : 1) - (P[b].s === 'p' ? 0 : 1));
  // An adopted man x has two fathers. The two lines meet again in one house: top = the last of the birth line, by = his brother in the father's line
  const top = new Map(), by = new Map(), turned = set(); for (let x = 0; x < N; x++) if (M.b(x) >= 0) { const mine = new Map(); for (let a = M.f(x); a >= 0; a = M.f(a)) if (M.f(a) >= 0) mine.set(M.f(a), a);
    for (let c = M.b(x); c >= 0; c = M.f(c)) if (mine.has(M.f(c))) { const b = mine.get(M.f(c)); top.set(c, b); by.set(b, c); for (let a = M.f(x); ; a = M.f(a)) { turned.add(a); if (a === b) break; } break; } }
  M.top = top; M.by = by; M.turned = turned;  // turned: the men of the father's line between the two; their wives' families stand on the other side, outside the two lines
  // brothers and sisters, oldest first. An adopted man has two kinds: with his father (sib) and with his birth father (own)
  const all = n => rel[n].s || []; M.sib = n => M.b(n) < 0 ? all(n) : all(n).filter(s => M.f(s) !== M.b(n)); M.own = n => M.b(n) < 0 ? [] : all(n).filter(s => M.f(s) === M.b(n));
  // the time of a generation: the first and last known year of its direct ancestors who are dead, and who reigned then
  const main = set(); for (let n of M.roots) for (; n >= 0; n = M.f(n)) { main.add(n); for (const w of M.w(n)) main.add(w); } M.main = main;
  M.years = n => { const d = P[n].d; return d ? (Array.isArray(d) ? d : [d, d]) : null; };
  M.alive = n => { const d = M.years(n); return !!d && !/사망|별세|\d–\d/.test(d[0]) && (/현재|19[2-9]\d/.test(d[0]) || kin.at[n] === 0); };
  M.time = g => { const l = [...up].filter(n => P[n].g === g && M.years(n) && !M.alive(n)); let a = 1e9, b = 0, about = false;
    for (const n of l) { const d = M.years(n); for (const y of d[0].match(/\d{3,4}/g).map(Number)) { if (y < a || y > b) about = about && (y > a && y < b) || /무렵/.test(d[0]); a = Math.min(a, y); b = Math.max(b, y); } }
    if (!b) return null; const old = l.length && kin.at[l[0]] === 5, K = KINGS.filter(k => old ? k.realm === '신라' : k.realm !== '신라' || k.a < 918), last = K.filter(k => k.a < b && (a !== b || k.b >= b) && k.b >= a).pop(), one = a === b ? last : K.find(k => k.b > a && k.a <= b); return {a, b, about, kings: last && one ? [one, last] : null}; };
  M.told = n => { const d = M.years(n); return d && (!M.alive(n) || main.has(n)) ? [d[0].replace(/(\d)–현재/, '$1년생'), d[1].replace(/^(\d+)–Present/, 'b. $1')] : null; };  // the years a box shows: of the dead, and of the living only parents and grandparents
  M.kids = new Map(); for (const n of up) if (kin.nx[n] >= 0) (M.kids.get(kin.nx[n]) || M.kids.set(kin.nx[n], []).get(kin.nx[n])).push(n);
  return M;
}

/* The words of a box and how wide they are (em, measured in the fonts of the page). Three sizes: 0 name with hanja and years in one line, 1 without hanja, 2 the narrowest: the clan seat of a wife and the two years stand under each other */
const EM = c => c === '□' ? 1.15 : /[가-힣]/.test(c) ? .885 : /[\u2e80-\u9fff\uf900-\ufaff]/.test(c) ? 1 : /[–]/.test(c) ? .5 : /[\d]/.test(c) ? .49 : /[ .,()]/.test(c) ? .3 : /[A-ZMm]/.test(c) ? .72 : .47, em = s => { let a = 0; for (const c of s) a += EM(c); return a; };
const SIZE = [{n: 18, y: 16, ln: 22, ly: 19, pad: 7, min: 36}, {n: 17, y: 16, ln: 20, ly: 18, pad: 5, min: 34}, {n: 16, y: 16, ln: 18, ly: 17, pad: 3, min: 32}];
const cut = s => s.replace(/ ?\(/, ' (').split(' ').flatMap(t => t.length > 4 && !/[(A-Za-z\d]/.test(t) ? [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))] : [t]);
const halves = s => { const w = s.split(' '); if (em(s) < 7 || w.length < 2) return [s]; let i = 1; for (let k = 2; k < w.length; k++) if (Math.abs(em(w.slice(0, k).join(' ')) - em(s) / 2) < Math.abs(em(w.slice(0, i).join(' ')) - em(s) / 2)) i = k; return [w.slice(0, i).join(' '), w.slice(i).join(' ')]; };  // a long title in two lines
function words(M, n, k) {  // the lines of one person: [name in Korean, name in English], hanja, [years in Korean, in English]
  const p = M.P[n], y = M.told(n), r = M.rank && M.rank.get(n); if (k < 2) return {n: [[p.h], [p.n || p.h]], j: k ? '' : p.j, y: y ? y.map(s => [s]) : null, t: r ? r.t.map(halves) : null};
  return {t: r ? r.t.map(s => s.split(' ')) : null, n: [cut(p.h), p.n ? p.n.split(' ') : cut(p.h)], j: '', y: y ? [y[0].replace(/–(?=\d)/, '– ').split(' '), y[1].replace(/–(?=\d)/, '– ').replace(/(^|–) ?(c\.|d\.|b\.) /g, '$1$2\u00a0').split(' ')] : null};
}
function measure(M, it, k) {
  const S = SIZE[k]; let w = 0, h = 0; it.half = it.p.map(n => { if (n < 0) { const d = M.end.d; w = Math.max(em(M.end.h) * S.n, ...(d || []).map(s => em(s) * S.y)); return h += d ? 6 + S.ln + S.ly : 34; }
    const t = words(M, n, k); for (const a of t.n) a.forEach((s, i) => w = Math.max(w, em(s) * S.n + (i ? 0 : t.j ? 5 + em(t.j) * 16 : 0))); for (const x of [t.y, t.t]) if (x) for (const a of x) for (const s of a) w = Math.max(w, em(s) * S.y);
    return h += Math.max(S.min, 6 + Math.max(...t.n.map(a => a.length)) * S.ln + (t.y ? Math.max(...t.y.map(a => a.length)) * S.ly : 0) + (t.t ? Math.max(...t.t.map(a => a.length)) * S.ly : 0)); });  // half: where each of the couple ends
  it.w = Math.ceil(w) + 2 * S.pad; it.h = h;
}

const HOOK = 6;  // room beside a box for the line that comes down to the wife's half
/* Who stands beside whom, row by row, and which families hang together. Everything is written outward (from the middle of the tree to its edge); the father's side is turned round at the end */
function order(M, all) {
  const R = [], sides = M.roots.map(root => {
    const d = M.P[root].s === 'p' ? -1 : 1, rows = [], fams = [], oldest = l => d > 0 ? l : [...l].reverse();
    const put = (g, it) => { it.g = g; it.s = M.P[root].s; (rows[g] ||= []).push(it); return it; }, sib = (l, g) => oldest(l).forEach(s => { const mate = M.h(s) >= 0 ? [M.h(s)] : M.w(s); put(g, {p: [s, ...mate], kind: 'sib'}); });
    const fam = (f, g, kids, o) => { if (f < 0 && kids.length < 2) return; const gp = f < 0 ? g : M.g(f); fams.push({f, g, gp, kids, d, ...o}); };
    const pass = (n, f) => { for (let q = M.g(n) + 1; q < M.g(f); q++) put(q, {p: [], kind: 'pass', w: 2, h: 0, to: f}); };
    (function man(n, isRoot) {
      const g = M.g(n), f = M.top.has(n) ? -1 : M.f(n), b = M.b(n), turn = M.turned.has(n), W = turn ? [...M.w(n)].reverse() : M.w(n), S = all ? M.sib(n).filter(s => !M.up.has(s)) : [], O = all ? M.own(n) : [], herSibs = () => { if (all) for (const w of W) sib(M.sib(w), g); }, his = () => { if (!M.top.has(n)) sib(S, g); };
      const outside = isRoot || !turn && g > 1 && M.main.has(n) && b < 0; let past = null; const herFams = () => { for (const w of W) { const x = M.f(w), l = all ? M.sib(w) : []; fam(x, g, [w, ...l], {n: w, side: 1, under: past}); if (x >= 0) { pass(w, x); man(x); } } };
      if (turn) herSibs(); else if (!outside) his();
      put(g, {p: [n, ...M.w(n)], kind: 'man', hook: d * (turn ? -1 : 1), hooks: M.w(n).filter(w => M.f(w) >= 0 || all && M.sib(w).length), two: b >= 0}); sib(O, g); if (outside && !isRoot) his(); if (O.length || outside && !isRoot && S.length) (past = rows[g][rows[g].length - 1]).past = Math.max(1, M.w(n).filter(w => M.f(w) >= 0).length);
      if (turn || isRoot) his(); if (!turn) herSibs();
      if (turn) herFams(); if (f >= 0 || S.length && !M.top.has(n)) fam(f, g, [n, ...(M.by.has(n) ? [M.by.get(n)] : []), ...S], {n}); if (f >= 0) { pass(n, f); man(f); }
      if (b >= 0) { fam(b, g, [n, ...O], {n, birth: 1}); man(b); } if (!turn) herFams();
    })(root, true);
    return {d, rows, fams};
  });
  const G = Math.max(...sides.map(s => s.rows.length)); for (let g = 0; g < G; g++) R[g] = sides.flatMap(s => { const l = s.rows[g] || []; return s.d < 0 ? [...l].reverse() : l; });
  R[0] = [{g: 0, p: [-1], kind: 'end'}]; const at = new Map(); for (const r of R) for (const it of r) it.p.forEach((n, k) => at.set(n, [it, k]));
  return {R, at, fams: sides.flatMap(s => s.fams)};
}

/* least squares with order kept: every box as near as possible to where it wants to be (t, with weight v), none nearer to its neighbour than need, all between 0 and W */
function settle(row, need, W) {
  const n = row.length, off = [0], B = []; for (let i = 1; i < n; i++) off[i] = off[i - 1] + need[i - 1]; const max = W - off[n - 1] - row[n - 1].w;
  for (let i = 0; i < n; i++) { let v = row[i].v, s = (row[i].t - off[i]) * v, c = 1; while (B.length && B[B.length - 1][1] / B[B.length - 1][0] >= s / v) { const b = B.pop(); v += b[0]; s += b[1]; c += b[2]; } B.push([v, s, c]); }
  let i = 0; for (const [v, s, c] of B) { const y = Math.max(0, Math.min(max, s / v)); for (let k = 0; k < c; k++, i++) row[i].x = y + off[i]; }
}

const OPEN = 1332, mix = (a, b, u) => a + (b - a) * u;
function layout(M, view, W0 = OPEN) {
  const all = view === 'all', {R, at, fams} = order(M, all), rowsum = (row, need) => need.reduce((a, b) => a + b, 0) + row[row.length - 1].w;
  const needs = (row, q) => row.slice(1).map((b, i) => { const a = row[i], room = (it, side) => it.hook === side ? it.hooks.length * HOOK * q : 0; return a.w + 4 * q + room(a, 1) + room(b, -1) + (a.past || b.past || 0) * HOOK * q + (a.s && b.s && a.s !== b.s ? Math.max(10, 26 * q) : 0); });
  const size = (row, k) => { for (const it of row) if (it.kind !== 'pass') measure(M, it, k); return rowsum(row, needs(row, 1)); };
  // reading: the fullest row decides; a row with room gets hanja and larger letters
  const fullest = Math.max(...R.map(r => size(r, 2))), own = M.main, shown = (r, k) => { size(r, k); const at = r.findIndex(it => it.s === 'p' && own.has(it.p[0]) && M.h(it.p[0]) < 0), to = r.findIndex(it => it.s === 'y' && own.has(it.p[0]) && M.h(it.p[0]) < 0), n = needs(r, 1); if (to < 0) return true; const gap = at < 0 ? 0 : Math.max(0, (n.slice(at, to).reduce((a, b) => a + b, 0) - r[at].w - 30) / 2); return [at, to].every(i => i < 0 || 15 + gap + r[i].w <= 166); },  // both main lines whole in the window of a phone, also where brothers stand between them
    read = R.map(r => ({k: [0, 1, 2].find(k => k === 2 || size(r, k) <= fullest * [.62, .72][k] && shown(r, k)), q: 1}));
  // opening: a row with few people keeps readable names, one line for each person (slim 3: with the years, 4: the name alone); the others are the narrow boxes of reading, made smaller
  const slim = (row, k) => { for (const it of row) { if (it.kind === 'pass') continue; let w = 0; it.half = it.p.map((n, i) => { if (n < 0) w = em(M.end.h) * 18 + (k === 3 && M.end.d ? 7 + Math.max(...M.end.d.map(em)) * 17 : 0); else { const y = k === 3 && M.told(n); w = Math.max(w, em(M.P[n].h) * 18, em(M.P[n].n || '') * 18, ...(y ? y.map((t, i) => em(i && M.P[n].n || M.P[n].h) * 18 + 7 + em(t) * 17) : [])); } return (i + 1) * 21 + 4; }); it.w = Math.ceil(w) + 12; it.h = it.half[it.half.length - 1]; } };
  const fit = (row, top) => { const w = row.map(it => it.w), sum = q => { row.forEach((it, i) => it.w = w[i] * q); const r = rowsum(row, needs(row, q)); row.forEach((it, i) => it.w = w[i]); return r; }; let lo = .02, hi = top; if (sum(hi) <= W0) return hi; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (sum(m) <= W0) lo = m; else hi = m; } return lo; };
  const open = R.map(r => { slim(r, 4); if (rowsum(r, needs(r, 1)) * .84 > OPEN) { size(r, 2); return {k: 2, q: fit(r, 1)}; } const q4 = fit(r, 16 / 18); slim(r, 3); const q3 = fit(r, 16 / 18); return q3 >= Math.min(q4, 15.4 / 18) ? {k: 3, q: q3} : {k: 4, q: q4}; });
  const state = (S, W, opening) => { R.forEach((r, g) => { const {k, q} = S[g]; if (k > 2) slim(r, k); else size(r, k); for (const it of r) { it.k = k; it.q = q; it.w *= q; it.h *= q; if (it.half) it.half = it.half.map(v => v * q); } }); W = pack(M, R, at, fams, W, opening); return finish(M, R, at, fams, W, opening); };
  const A = state(open, W0, true), B = state(read, fullest, false), W1 = B.w, ix = new Map(B.boxes.map((b, i) => [b.n, i])), mid = B.mid;
  // on the way a row keeps the words of the opening until those of reading would stand larger in the same box; so nothing ever stands over the edge of its box
  const now = u => { if (u >= 1) return B; if (u <= 0) return A; const own = new Map(B.rows.map(r => [r.g, [1, 1]]));
    const boxes = B.boxes.map((b, i) => { const a = A.boxes[i], w = mix(a.w, b.w, u), h = mix(a.h, b.h, u), f = own.get(b.g); f[0] = Math.min(f[0], w * a.q / a.w, h * a.q / a.h); f[1] = Math.min(f[1], w / b.w, h / b.h); return {...b, x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), w, h}; });
    const rows = B.rows.map((b, i) => { const a = A.rows[i], [p, q] = own.get(b.g), late = q >= p; return {...b, k: late ? b.k : a.k, q: late ? q : p, y: mix(a.y, b.y, u), h: mix(a.h, b.h, u), from: mix(a.from, b.from, u), to: mix(a.to, b.to, u)}; }), by = new Map(rows.map(r => [r.g, r])); for (const b of boxes) { b.size = by.get(b.g).k; b.q = by.get(b.g).q; }
    return {w: mix(A.w, B.w, u), h: mix(A.h, B.h, u), rows, boxes, lines: B.lines.map((b, i) => { const a = A.lines[i], go = (l, m) => l && l.map((s, j) => [mix(m[j][0], s[0], u), mix(m[j][1], s[1], u), mix(m[j][2], s[2], u), mix(m[j][3], s[3], u), s[4]]); return {...b, seg: go(b.seg, a.seg), thru: go(b.thru, a.thru)}; })}; };
  return {view, W0, W1, at: now, ix, mid};
}
// where the boxes of every row stand, for one width: the fullest rows leave no choice, all others follow so that the lines are short and as many as possible straight
function pack(M, R, at, fams, W, opening) {
  const need = R.map(r => r.slice(1).map((b, i) => { const a = r[i], q = a.q, room = (it, side) => it.hook === side ? it.hooks.length * HOOK * q : 0; return a.w + 4 * q + room(a, 1) + room(b, -1) + (a.past || b.past || 0) * HOOK * q + (a.s && b.s && a.s !== b.s ? Math.max(10, 26 * q) : 0); }));
  R.forEach((r, g) => { r.reduce((a, it, i) => (it.off = a) + (need[g][i] || 0), 0); const f = W - r[r.length - 1].off - r[r.length - 1].w; r.forEach((it, i) => { it.x = it.even = it.off + f * (i + .5) / r.length; it.r = null; it.tow = null; }); });
  // at reading size the two main lines go straight up side by side, so that who moves up or down keeps both before him; the sheet is as wide as the rows need on either side of them
  let mid = 0; if (!opening) { const own = [...M.main].filter(n => M.h(n) < 0).map(n => at.get(n)[0]), end = it => { const r = R[it.g], l = r[r.length - 1]; return l.off + l.w; }; for (const it of own) mid = Math.max(mid, it.s === 'p' ? it.off + it.w + 15 : it.off - 15); W = Math.max(W, ...own.map(it => mid + end(it) - (it.s === 'p' ? it.off + it.w + 15 : it.off - 15))); for (const it of own) it.pin = it.s === 'p' ? mid - 15 - it.w : mid + 15; }
  // ropes: which box wants to stand over which, and where the line may leave and come in
  const port = (n, birth) => { const [it, k] = at.get(n), q = it.q; if (k) { const s = it.hook, i = it.hooks.indexOf(n), x = s > 0 ? it.w + (3 + HOOK * i) * q : -(3 + HOOK * i) * q; return [it, x, x]; } const e = Math.min(5 * q, it.w / 4), half = it.w / 2, right = birth === (it.s !== 'p'); return it.two ? right ? [it, half + e, it.w - e] : [it, e, half - e] : [it, e, it.w - e]; };
  const lanes = new Map(); for (const r of R) for (const it of r) if (it.kind === 'pass') (lanes.get(it.to) || lanes.set(it.to, []).get(it.to)).push(it);
  const link = (a, a0, a1, b, b0, b1, v) => { const r = {a, b, a0, a1, b0, b1, v}; (a.r ||= []).push(r); (b.r ||= []).push(r); };
  for (const f of fams) { f.at = f.f >= 0 ? at.get(f.f)[0] : null; f.ports = f.kids.map(n => { const [it, lo, hi] = port(n, !!f.birth); return {it, lo, hi, n}; });
    if (f.under) { const u = f.under, own = f.ports[0].it, i = own.hooks.indexOf(f.kids[0]), lane = (it, k) => f.d > 0 ? it.w + (3 + HOOK * k) * it.q : -(3 + HOOK * k) * it.q, x = lane(u, i); f.lane = i; f.ports[0] = {...f.ports[0], it: u, lo: x, hi: x, back: {it: own, lo: lane(own, own.hooks.length - 1 - i)}}; }  // two wives: the second's line goes round outside the first's
    const main = f.ports[0], near = opening ? 1 : [0, 60, 20, 5, 2][f.g] || 1; if (f.at) { const e = Math.min(5 * f.at.q, f.at.w / 4); f.e = e; let last = main; for (const l of lanes.get(f.f) || []) { link(l, 1, 1, last.it, last.lo, last.hi, 1); last = {it: l, lo: 1, hi: 1}; } link(f.at, e, f.at.w - e, last.it, last.lo, last.hi, near);
      for (const p of f.ports.slice(1)) if (M.up.has(p.n)) link(f.at, e, f.at.w - e, p.it, p.lo, p.hi, 1); }
    for (const p of f.ports.slice(1)) if (!M.up.has(p.n)) p.it.tow = at.get(f.kids[0])[0]; }
  const parents = M.roots.map(n => at.get(n)[0]), end = at.get(-1)[0], pairs = new Map([parents, ...(opening ? [] : [M.roots.map(n => at.get(M.f(n))[0])])].flatMap(([a, b]) => [[a, b], [b, a]]));
  const back = .4, soft = 8, cap = 150, pr = opening ? 4 : 60, even = opening ? .06 : 0;  // tried out against the exact best places (linear programme, 24 Dec 2026): 3 % more level way than the best
  // look: the direction of this turn (1: from the top down, each box goes to its father; -1: from the bottom up, to its child); hard: 0 all lines equally short, 1 as many as possible quite straight
  const pull = (row, g, look, hard) => { for (const it of row) { let v = 1e-3 + even, s = it.x * 1e-3 + it.even * even; for (const r of it.r || []) { const low = r.b === it, o = low ? r.a : r.b, me = low ? [r.b0, r.b1] : [r.a0, r.a1], him = low ? [r.a0, r.a1] : [r.b0, r.b1], lo = o.x + him[0] - me[1], hi = o.x + him[1] - me[0], to = it.x < lo ? lo : it.x > hi ? hi : it.x, u = ((look > 0) === low ? 1 : back) * r.v / (1 + hard * Math.min(cap, Math.abs(to - it.x)) / soft); v += u; s += u * to; }
      if (it.tow) { const to = it.tow.x + it.off - it.tow.off; v += .3; s += .3 * to; } const o = pairs.get(it); if (o) { v += pr; s += pr * (o.x + it.off - o.off); }
      if (!opening && it.pin !== undefined) { v += 1e4; s += 1e4 * it.pin; } it.v = v; it.t = s / v; } settle(row, need[g], W); };
  const T0 = 100, T1 = 300; for (let t = 0; t < T1; t++) { const hard = t < T0 ? 0 : (t - T0) / (T1 - T0); if (t % 2) for (let g = R.length - 1; g > 0; g--) pull(R[g], g, 1, hard); else for (let g = 1; g < R.length; g++) pull(R[g], g, -1, hard); }
  end.x = (parents[0].x + parents[0].w + parents[1].x - end.w) / 2; R.mid = mid; return W;
}

function finish(M, R, at, fams, W, opening) {
  const pad = opening ? 4 : 8, STUB = opening ? 7 : 12, BUS = opening ? 4 : 6, gaps = [];
  // where each line leaves the father and where it comes in: straight if the two boxes stand over each other, else from middle to middle
  for (const f of fams) { const a = f.at, p = f.ports[0], mid = p => p.it.x + (p.lo + p.hi) / 2; f.kx = f.ports.map(mid); f.way = [];
    if (a) { const e = f.e, lanes = R.slice(f.g + 1, f.gp).map(r => r.find(i => i.kind === 'pass' && i.to === f.f).x + 1), up = lanes.length ? lanes[0] : a.x + a.w / 2, lo = Math.max(a.x + e, p.it.x + p.lo), hi = Math.min(a.x + a.w - e, p.it.x + p.hi);
      if (!lanes.length && lo <= hi) f.px = f.kx[0] = Math.max(lo, Math.min(hi, (up + f.kx[0]) / 2)); else { f.px = a.x + a.w / 2; if (!lanes.length && lo - hi < 60 * a.q) { f.px = a.x > p.it.x ? a.x + e : a.x + a.w - e; if (p.lo !== p.hi) f.kx[0] = p.it.x + (a.x > p.it.x ? p.hi : p.lo); } }
      f.way = [f.kx[0], ...lanes, f.px]; f.way.slice(1).forEach((x, i) => (gaps[f.g + i] ||= []).push([f.way[i], x])); } }
  // the room between two rows: lines that run a long way beside each other need it so that they stay apart
  const apart = opening ? 2.2 : 4, room = (l, most) => { let h = 0; l.sort((a, b) => a[0] - b[0]); l.forEach(([a, b], i) => { const d = Math.abs(b - a); if (d < 1) return; h = Math.max(h, d * .035); for (const o of [l[i - 1], l[i + 1]]) if (o && Math.min(Math.max(a, b), Math.max(...o)) > Math.max(Math.min(a, b), Math.min(...o))) h = Math.max(h, apart * d / Math.max(3, Math.min(Math.abs(o[0] - a), Math.abs(o[1] - b)))); }); return Math.min(most, Math.max(opening ? 4 : 10, h)); };
  const rows = [], strip = new Map(); for (const f of fams) if (f.under) strip.set(f.g, Math.max(strip.get(f.g) || 0, f.lane)); let y = pad;
  for (let g = R.length - 1; g >= 0; g--) { const h = Math.max(...R[g].map(i => i.h)), r = rows[g] = {g, y, h, from: rows[g + 1] ? rows[g + 1].to : 0, k: R[g][0].k, q: R[g][0].q, n: R[g].filter(i => i.kind !== 'pass').length}; y += h; if (!g) { r.to = y + pad; break; }
    y += strip.has(g) ? 10 + 6 * strip.get(g) : 3; r.foot = y; const s = room(gaps[g - 1] || [], opening ? 46 : g < 13 ? 30 : 64); y += s; r.to = y + 1; y += STUB; }
  const boxes = [], lines = [];
  for (const r of R) for (const it of r) if (it.kind !== 'pass') it.p.forEach((n, k) => { const a = k ? it.half[k - 1] : 0; boxes.push({n, g: it.g, x: it.x, y: rows[it.g].y + a, w: it.w, h: it.half[k] - a, k, of: it.p.length, kind: it.kind, size: it.k, s: it.s, q: it.q}); });
  const spot = new Map(boxes.map(b => [b.n, b]));
  for (const f of fams) {
    const q = rows[f.g].y, seg = [], z = rows[f.g].q; if (f.at) { let x = f.px, y = rows[f.gp].y + f.at.h; for (let k = f.way.length - 2; k >= 0; k--) { const up = rows[f.g + k + 1].foot, low = rows[f.g + k].y - STUB; seg.push([x, y, x, up], [x, up, f.way[k], low]); x = f.way[k]; y = low; } seg.push([x, y, x, f.kx.length > 1 ? q - BUS : q]); }
    if (f.kx.length > 1) { const lo = Math.min(...f.kx), hi = Math.max(...f.kx); seg.push([lo, q - BUS, hi, q - BUS, 1]); }
    f.ports.forEach((p, i) => { const x = f.kx[i], y0 = f.kx.length > 1 ? q - BUS : q, b = spot.get(p.n); if (!b.k) { if (y0 < q) seg.push([x, y0, x, q, i ? 1 : 0]); return; } const ym = b.y + b.h / 2; if (p.back) { const u = p.back.it.x + p.back.lo, yu = q + rows[f.g].h + 6 + 6 * f.lane; seg.push([x, y0, x, yu], [x, yu, u, yu], [u, yu, u, ym], [u, ym, p.back.it.hook > 0 ? b.x + b.w : b.x, ym]); return; } seg.push([x, y0, x, ym], [x, ym, p.it.hook > 0 ? b.x + b.w : b.x, ym]); });
    lines.push({k: 'child', g: f.g, gp: f.gp, f: f.f, n: f.n, dash: f.f >= 0 && M.dash.has(f.f), seg, s: M.P[f.n].s});
  }
  const down = new Map(); for (const f of fams) if (f.at) (down.get(f.at) || down.set(f.at, []).get(f.at)).push([f.px, rows[f.gp].y + f.at.h]);
  fams.forEach((f, i) => { const p = f.ports[0], b = spot.get(p.n), it = (p.back || p).it, end = b.k ? [it.hook > 0 ? b.x + b.w : b.x, b.y + b.h / 2] : [f.kx[0], rows[f.g].y]; lines[i].thru = (down.get(it) || []).map(d => [...end, ...d]); });
  for (const b of boxes) if (b.k) lines.push({k: 'tie', g: b.g, gp: b.g, n: b.n, dash: M.up.has(b.n) && M.dash.has(b.n), seg: [[b.x, b.y, b.x + b.w, b.y]], s: b.s});
  const [a, b] = M.roots.map(n => spot.get(n)), e = spot.get(-1), ym = a.y + Math.min(a.h, b.h) / 2, x = e.x + e.w / 2; lines.push({k: 'tie', root: 1, g: 1, gp: 1, n: M.roots[1], dash: false, seg: [[a.x + a.w, ym, b.x, ym]]}, {k: 'child', g: 0, gp: 1, f: -2, n: -1, dash: false, seg: [[x, ym, x, e.y]]});
  boxes.sort((a, b) => b.g - a.g || a.x - b.x || a.y - b.y);
  return {boxes, lines, rows: rows.reverse(), mid: R.mid, w: W, h: rows[rows.length - 1].to};
}

/* The circle: half a disc, the person in the middle, every ring a generation, the father always before the mother. Every ring is filled: where a line ends, the deeper ones beside it
   take its angle further out. What must hold: a person's parents cover the whole of his arc, and each of them touches him; so nobody can be read as the parent of a neighbour.
   up: the middle stands at the lower edge (wide screen); otherwise at the left edge, so that a high narrow screen is filled too */
function circle(M, root, W, H) {
  const up = W > H, m = 6, Rmax = up ? Math.min(W / 2 - m, H - 2 * m) : Math.min(W - 2 * m, H / 2 - m), big = Rmax > 480, r0 = big ? 66 : 38, C = up ? [W / 2, H - m] : [Math.max(m, Math.min(r0 + m, W - m - Rmax)), H / 2];
  const before = n => n < 0 ? M.roots : [M.f(n), ...(M.f(n) >= 0 ? M.w(M.f(n)) : M.m(n) >= 0 ? [M.m(n)] : [])].filter(x => x >= 0), px = k => big ? (k < 5 ? 18 : k < 8 ? 16 : 14.5) : k < 3 ? 15 : 13, least = k => big && k < 5 ? 14 : 13, tiny = big ? 13 : 11.5;
  const build = K => {
    const thick = (Rmax - r0) / K; if (thick < (big ? 56 : 43)) return null; const r = Array.from({length: K + 1}, (_, k) => r0 + thick * k), rings = [[{n: root, k: 0, kids: []}]];
    for (let k = 1; k <= K; k++) { const l = []; for (const o of rings[k - 1]) for (const p of before(o.n)) { const c = {n: p, k, kids: [], child: o}; o.kids.push(c); l.push(c); } if (!l.length) return null; rings.push(l); }
    // unknown: where one cell of a ring ends and the next begins. rule [a, b, x]: b lies at least x beyond a
    let N = 0; const rules = [], zero = [], full = []; for (const l of rings) { zero.push(N); l.forEach(o => { o.a = N++; o.b = N; }); full.push(N++); }
    const fit = t => rings.flatMap((l, k) => k ? l.map(o => { const h = M.P[o.n].h, y = M.told(o.n), mid = (r[k - 1] + r[k]) / 2, along = Math.max(em(h) * px(k), y ? em(y[0]) * tiny : 0) + 12, min = Math.min(em(h) * least(k) + 9, (em(h) * least(k) > thick - 6 ? 2.25 : 1.2) * least(k) * mid / r[k - 1] + 3); return [o.a, o.b, Math.max(min, along * t) / mid]; }) : []);
    for (const l of rings) for (const o of l) { if (!o.kids.length) continue; const A = o.kids[0].a, Z = o.kids[o.kids.length - 1].b, j = Math.min(big ? 16 : 11, 60) / r[o.k]; rules.push([A, o.a, 0], [o.b, Z, 0]); o.kids.slice(1).forEach((c, i) => rules.push([o.a, c.a, j * (i + 1)], [c.a, o.b, j * (o.kids.length - 1 - i)])); }
    const solve = t => { const all = [...rules, ...fit(t)], E = new Float64Array(N), L = new Float64Array(N).fill(Math.PI); for (let i = 0; ; i++) { let moved = 0; for (const [a, b, x] of all) { if (E[a] + x > E[b] + 1e-9) { E[b] = E[a] + x; moved = 1; if (E[b] > Math.PI + 1e-6) return null; } if (L[b] - x < L[a] - 1e-9) { L[a] = L[b] - x; moved = 1; if (L[a] < -1e-6) return null; } } if (!moved) break; if (i > 400) return null; }
      const X = E.map((e, i) => (e + L[i]) / 2); zero.forEach(i => X[i] = 0); full.forEach(i => X[i] = Math.PI); return {X, all}; };
    let best = solve(0); if (!best) return null; let lo = 0, hi = 4; for (let i = 0; i < 9; i++) { const t = (lo + hi) / 2, s = solve(t); if (s) { best = s; lo = t; } else hi = t; }
    // what room is left goes to those who have least: every border moves between its neighbours as far as the rules allow
    const {X, all} = best, low = Array.from({length: N}, () => []), top = Array.from({length: N}, () => []), fixed = new Set([...zero, ...full]); for (const [a, b, x] of all) { low[b].push([a, x]); top[a].push([b, x]); }
    const size = new Float64Array(N).fill(1); for (const l of rings) for (const o of l) if (o.k) size[o.a] = Math.max(em(M.P[o.n].h) * px(o.k), M.told(o.n) ? 4.4 * tiny : 0) + 12;
    const side = new Map(); for (const l of rings) for (const o of l.slice(1)) side.set(o.a, o.k); const key = (a, b) => a * N + b, none = new Set(rules.filter(r => !r[2]).map(r => key(r[0], r[1]))), team = new Map(); for (const v of side.keys()) team.set(v, [v]); for (const [a, b, x] of rules) if (!x && a !== b && side.has(a) && side.has(b) && none.has(key(b, a)) && team.get(a) !== team.get(b)) { const t = [...team.get(a), ...team.get(b)]; for (const v of t) team.set(v, t); }  // borders that run on through several rings move together
    const teams = [...new Set(team.values())]; for (let i = 0; i < 150; i++) for (const t of i % 2 ? teams : [...teams].reverse()) { let a = 0, b = Math.PI, to = 0, sum = 0; for (const v of t) { for (const [p, x] of low[v]) if (!t.includes(p)) a = Math.max(a, X[p] + x); for (const [q, x] of top[v]) if (!t.includes(q)) b = Math.min(b, X[q] - x); const s = size[v - 1] / (size[v - 1] + size[v]), w = 1 / Math.max(.02, X[v + 1] - X[v - 1]); to += w * (X[v - 1] + (X[v + 1] - X[v - 1]) * s); sum += w; } to = Math.max(a, Math.min(b, to / sum)); if (a <= b) for (const v of t) X[v] = to; }
    return {r, rings, X}; };
  let best = null, K = 0; for (let k = 1; k < 30; k++) { const b = build(k); if (b) { best = b; K = k; } else if (K) break; } if (!best) best = {r: [r0], rings: [[{n: root, k: 0, kids: []}]], X: [0, Math.PI]};
  const start = up ? Math.PI : -Math.PI / 2, dress = () => { const out = best.rings.flat().map(o => { o.tint = o.k < 2 ? 0 : o.k === 2 ? o.child.tint + (o === o.child.kids[0] ? 0 : 1) : o.child.tint; if (o.k === 1) o.tint = o === o.child.kids[0] ? 0 : 2; return {n: o.n, k: o.k, a0: start + (o.k ? best.X[o.a] : 0), a1: start + (o.k ? best.X[o.b] : Math.PI), r0: o.k ? best.r[o.k - 1] : 0, r1: best.r[o.k], tint: o.tint, child: o.k ? o.child.n : null, ends: !o.kids.length && o.k < K, want: px(o.k), least: least(o.k), dash: o.k > 0 && M.dash.has(o.n), of: o}; });
  out.forEach(o => { const c = o.of.child; if (c) { const q = out.find(x => x.of === c); o.t0 = Math.max(o.a0, q.a0); o.t1 = Math.min(o.a1, q.a1); } if (o.ends) o.r1 -= big ? 6 : 4; }); out.forEach(o => delete o.of);  // t0 to t1: where he touches his child
    for (const o of out) if (o.k) o.say = say(o); return out; };
  // the words of one person: along the ring or across it, whichever is more upright and has room; the years under the name in one line or two, or left out
  const turn = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return a > 90.5 ? a - 180 : a < -89.5 ? a + 180 : a; }, say = o => {
    const am = (o.a0 + o.a1) / 2, rm = (o.r0 + o.r1) / 2, arc = (o.a1 - o.a0) * rm, deep = o.r1 - o.r0, h = M.P[o.n].h, y = M.told(o.n), min = least(o.k), bow = Math.min(arc, 60) ** 2 / 8 / rm, tries = [];
    for (const [rot, w, t] of [[am * 180 / Math.PI + 90, arc - 8, deep - 3 - bow], [am * 180 / Math.PI, deep - 5, (o.a1 - o.a0) * o.r0 + 1]]) for (const name of h.includes(' ') || h.length > 4 ? [[h], cut(h)] : [[h]]) for (const yr of y ? [y.map(s => [s]), ...(y[0].includes('–') ? [y.map(s => s.replace('–', '– ').split(' '))] : []), []] : [[]]) for (const px of [o.want, (o.want + min) / 2, min]) {
      const py = Math.max(tiny, px - 3), n = yr.length ? Math.max(...yr.map(l => l.length)) : 0, need = name.length * px * 1.08 + n * py * 1.1, wide = Math.max(...name.map(s => em(s) * px), ...yr.flat().map(s => em(s) * py)), over = Math.max(0, wide / w - 1) + Math.max(0, need / t - 1);
      tries.push({rot: turn(rot), name, yr, px, py, over, cost: over * 4e3 + Math.abs(turn(rot)) + (name.length - 1) * 40 + (n === 0 && y ? 70 : (n - 1) * 15 * !!n) + (o.want - px) * 6}); }
    return tries.reduce((a, b) => b.cost < a.cost ? b : a); };
  let out = dress(); while (K > 1 && out.some(o => o.k && o.say.over > .02)) { const b = build(--K); if (!b) break; best = b; out = dress(); }  // a name that finds no room costs a ring
  return {C, R: best.r[K], rings: K, out, W, H, tiny};
}
const wid = s => { let a = 0; for (const c of String(s)) a += /[iljtfrI'’-]/.test(c) ? .32 : /[mwMW]/.test(c) ? .8 : /[A-Z]/.test(c) ? .66 : EM(c); return a; };  // em, a little more exact for Latin letters
/* The simple tree (view 'default'): S = data/simple.json, W = the room beside the left edge. One generation = one row; every line goes straight up, a couple is joined by a level line.
   Never wider than W: where a row has too many people for boxes side by side they stand in two lines of height, every other one higher. o: {en, phone} the language and the small letters of a phone */
function simple(M, S, W, o = {}) {
  const wide = W >= 970, K = wide ? S.wide : S.narrow, u = W / K.W, big = (K.W - K.C) / 3 * u, type = w => o.phone ? {n: w > 74 ? 17 : 15, j: 14, t: 14, y: 14, l: 1.24} : w > 190 ? {n: 22, j: 18, t: 17, y: 17, l: 1.25} : w > 128 ? {n: 20, j: 16, t: 16, y: 16, l: 1.25} : {n: w > 106 ? 18 : 17, j: 15, t: 15, y: 15, l: 1.25}, PAD = o.phone ? 5 : 7, G = Math.max(...S.p.map(p => p.g)), rows = [], at = new Map(), kids = new Map();
  for (const p of S.p) { const it = {...p, x: K.x[p.n] * u, up: []}; at.set(p.n, it); (rows[p.g] ||= []).push(it); } for (const it of at.values()) if (it.c >= 0) at.get(it.c).up.push(it);
  const [f, m] = M.roots.map(n => at.get(n)), end = {n: -1, g: 0, x: K.C * u, up: [], s: 'e'}; rows[0] = [end]; at.set(-1, end); f.c = m.c = -1;
  // the words of a box, line by line: what does not fit in the width goes on in the next line
  const fold = (s, px, w) => { const out = [], wide = t => wid(t.trim()) * px > w, half = t => { let k = Math.ceil(t.trim().length / 2); while (k > 3 && wide(t.slice(0, k) + '-')) k--; return [t.slice(0, k), t.slice(k)]; };
    const bits = String(s).split(/(?<=[ –])|(?<=[a-z]-)(?=[A-Za-z])/).flatMap(t => !wide(t) ? [t] : /\(/.test(t) ? t.split(/(?=\()/) : /^[가-힣]{4,}/.test(t) ? half(t) : /^[A-Za-z]{7,}/.test(t) ? half(t).map((x, i) => i ? x : x + '-') : [t]);
    for (const t of bits) { const l = out.length && out[out.length - 1] + t; if (l && !/[a-z]-$/.test(out[out.length - 1]) && !wide(l)) out[out.length - 1] = l; else out.push(t); } return out.map(t => t.trim()); };
  const text = (it, w, F) => { const k = o.en ? 1 : 0, l = [], put = (c, s, px) => fold(s, px, w).forEach(t => l.push({c, t, px: Math.min(px, Math.max(14, Math.floor(w / wid(t) * 2) / 2))})); if (it.n < 0) { put('n', M.end.h, F.n); if (M.end.d) put('y', M.end.d[k], F.y); return l; }
    const p = M.P[it.n], y = it.d || M.told(it.n), t = M.rank && M.rank.get(it.n); if (it.l) put('l', it.l[k], F.t); const nm = k && p.n || p.h, tight = Math.floor(w / wid(nm)); put('n', nm, tight < F.n && tight >= Math.min(16, F.n - 1) ? tight : F.n); if (p.j && !o.phone) { const a = l[l.length - 1]; if (wid(a.t) * a.px + 6 + wid(p.j) * F.j <= w && !(k && p.n)) a.j = p.j; else put('j', p.j, F.j); } if (t) put('t', t.t[k], F.t); if (y && (!o.phone || w > 62)) put('y', y[k], F.y); return l; };
  const box = [], lines = [], out = []; let y = o.phone ? 20 : 26; const jog = [];
  for (let g = 0; g < G; g++) { const l = jog[g] = []; for (const it of rows[g]) for (const a of it.up) { let x = it.x + (a.a ? 0 : a.l ? Math.sign(a.x - it.x) * (o.phone ? 9 : 16) : NaN); if (isNaN(x)) continue; (a.way = [x]).push(...K.thru.filter(t => t[0] === a.n).sort((a, b) => a[1] - b[1]).map(t => t[2] * u), a.x); if (Math.abs(a.way[1] - x) > .5) l.push({a, lo: Math.min(x, a.way[1]), hi: Math.max(x, a.way[1]), r: a.way[1] > x, x}); }
    // lines that shift in the same gap: each on its own level, so that none crosses another: of those that go to the right on their way up the leftmost stands highest, of those that go to the left the rightmost
    l.sort((a, b) => a.x - b.x); const lev = (list) => list.forEach((j, i) => { j.v = 0; for (const o of list.slice(0, i)) if (o.hi > j.lo - 6 && o.lo < j.hi + 6) j.v = Math.max(j.v, o.v + 1); }); lev(l.filter(j => j.r)); lev(l.filter(j => !j.r).reverse()); l.deep = Math.max(0, ...l.map(j => j.v + 1)); }
  for (let g = G; g >= 0; g--) { const r = rows[g].sort((a, b) => a.x - b.x), few = g > S.low && r.length < 3, one = g <= S.low || wide || r.length < 6, w = Math.min(o.phone ? 92 : 232, (g <= S.low ? big : (few ? wide ? 1.8 : 2.4 : wide ? 1 : one ? 1.9 : 2) * u) - (o.phone ? 5 : g <= S.low || few ? 16 : 10)), F = type(w), pic = w > 190 && g <= S.low ? 52 : 0;  // faces of the nearest generations only: a tomb or a statue says nothing at this size
   
    for (const it of r) { it.w = g || !o.phone ? w : w * 1.4; it.pic = pic && S.face && S.face[it.n]; it.t = text(it, it.w - (o.phone ? 4 : 8) - (it.pic ? pic : 0), F); it.h = Math.max(it.pic ? 72 : 0, Math.round(it.t.reduce((a, t) => a + t.px * F.l, 0)) + 2 * PAD); it.v = 0; it.bx = Math.max(0, Math.min(W - it.w, it.x - it.w / 2)); } const own = r.find(it => it.n >= 0 && at.get(it.c)?.g === g - 1 && it.m) || r[0];
    if (!one) { const two = r.findIndex(it => it.up.some(a => a.l)), k = two < 0 ? r.indexOf(own) : two + 1; r.forEach((it, i) => it.v = (i + k) % 2); }  // 1: the higher line; the main line keeps to the lower one; a child of two lone parents stands higher, so that both lines reach it
    const h = [0, 1].map(v => Math.max(0, ...r.filter(it => it.v === v).map(it => it.h))), hi = h[1] ? h[1] + (o.phone ? 9 : 12) : 0, R = {g, y, h: hi + h[0], from: 0, to: 0, n: r.length}; for (const it of r) { it.y = it.v ? y : y + hi; it.h = h[it.v]; } y += R.h; out.push(R); R.gap = y; if (g) { R.band = o.age && o.age(g) !== o.age(g - 1) ? o.phone ? 34 : 46 : 0; y += (o.phone ? 24 : 32) + 12 * Math.max(0, jog[g - 1].deep - 1) + R.band; } else y += o.phone ? 16 : 22; }
  out.forEach((r, i) => { r.from = i ? out[i - 1].to : 0; r.to = i < out.length - 1 ? (r.gap + r.band + out[i + 1].y) / 2 : y; });
  const by = new Map(out.map(r => [r.g, r])), put = (it, seg, x) => lines.push({k: 'child', g: at.get(it.c).g, gp: it.g, f: it.n, n: it.c, dash: !!it.q, main: !!it.m, line: it.k, s: M.P[it.n].s, seg: seg.filter(q => Math.abs(q[0] - q[2]) + Math.abs(q[1] - q[3]) > .01), ...x});
  for (const it of at.values()) { if (it.n < 0 || it.c < 0) continue; const c = at.get(it.c), foot = it.y + it.h;
    if (it.way) { const j = jog[c.g].find(j => j.a === it), G1 = by.get(c.g + 1), n = jog[c.g].deep, seg = []; let x = it.way[0], y0 = c.y; const lvl = j ? G1.gap + (G1.band || 0) + (by.get(c.g).y - G1.gap - (G1.band || 0)) * (j.v + 1) / (n + 1) : 0; if (j) { seg.push([x, y0, x, lvl], [x, lvl, it.way[1], lvl]); x = it.way[1]; y0 = lvl; }
      for (let k = 2; k < it.way.length; k++) if (Math.abs(it.way[k] - x) > .5) { const r = by.get(c.g + k - 1), v = (by.get(c.g + k).gap + r.y) / 2; seg.push([x, y0, x, v], [x, v, it.way[k], v]); x = it.way[k]; y0 = v; } seg.push([x, y0, x, foot]); put(it, seg); continue; }
    const a = c.up.find(q => q.a), s = Math.sign(it.x - a.x), edge = q => s * (q === a ? 1 : -1) > 0 ? q.bx + q.w : q.bx; if (it.v === a.v) { const v = a.y + a.h / 2; put(it, [[edge(a), v, edge(it), v]], {tie: 1}); } else if (it.v) { const v = a.y + a.h / 2; put(it, [[it.x, foot, it.x, v], [it.x, v, edge(a), v]], {tie: 1}); } else { const v = it.y + it.h / 2; put(it, [[edge(it), v, a.x, v]], {tie: 1}); } }
  const v = f.y + f.h / 2; lines.push({k: 'tie', root: 1, g: 1, gp: 1, seg: [[f.bx + f.w, v, m.bx, v]]}, {k: 'child', g: 0, gp: 1, n: -1, f: -2, seg: [[end.x, v, end.x, end.y]]});
  for (const it of at.values()) box.push({n: it.n, g: it.g, x: it.bx, y: it.y, w: it.w, h: it.h, k: 0, of: 1, q: 1, t: it.t, pic: it.pic, main: !!it.m, u: !!it.u, s: it.s || M.P[it.n].s, up: it.up.map(a => a.n), c: it.c, cx: it.x}); box.sort((a, b) => b.g - a.g || a.x - b.x);
  return {simple: true, boxes: box, lines, rows: out, w: W, h: y, mid: end.x, ix: new Map(box.map((b, i) => [b.n, i]))};
}
const PX = r => (r.k > 2 ? 18 : SIZE[r.k].n) * r.q;  // how large the names of a row are
return {KINGS, PX, wid, cut, halves, model, layout, simple, words, circle, SIZE, em};
});
