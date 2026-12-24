/* Where everybody stands in the family tree. No DOM, no library: model(kin, people) once, then layout(model, open, options) for every state.
   One generation = one row. A father stands straight above his child; the wife stands on the outside of her husband (father's side: left, mother's side: right)
   and her family goes up on the outside of everything her husband has above him. So a family that opens moves nobody of the line it belongs to, and no line can cross.
   A man's brothers and sisters stand on his inside, his wife's beyond her. Whole families are pushed apart by their outline, row by row (contour packing).
   Doors (what a tap opens): f<n> the family of the wife n (her father and his fathers with their wives), s<n> the brothers and sisters of n, b<n> the birth family of the adopted n.
   A tap on a wife's family opens her brothers and sisters with it; a tap on the brothers of a man whose brother's son became his own opens that birth line with them.
   Measures are "outward" (u) while a block is built, and turn into left and right (x) at the end. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.FamilyTreeLayout = make(); })(typeof self === 'undefined' ? this : self, function () {
'use strict';
const DESK = {bw: 104, bh: 70, tab: 28, rail: 84, cg: 10, sg: 6, bg: 26, line: 26, step: 7, tie: 9, pad: 10}, PHONE = {...DESK, bw: 76, rail: 56, cg: 6, bg: 18, line: 22, pad: 1};
// bw, bh: a box; tab: the strip over the boxes; cg: between husband and wife; sg: between brothers; bg: between two families; line: room for the lines between two rows; step: one more line beside another; tie: room under a row for the tie to a second wife

// who reigned when: name, first and last year. Silla from its 38th king; 충숙왕 and 충혜왕 reigned twice. Years as Korean books count them (compared on 24 Dec 2026 with Wikipedia's list of monarchs of Korea, which gives 1864 for the change from 철종 to 고종)
const KINGS = [
  ['신라', 38, '원성왕 Wonseong 785 798,소성왕 Soseong 798 800,애장왕 Aejang 800 809,헌덕왕 Heondeok 809 826,흥덕왕 Heungdeok 826 836,희강왕 Huigang 836 838,민애왕 Minae 838 839,신무왕 Sinmu 839 839,문성왕 Munseong 839 857,헌안왕 Heonan 857 861,경문왕 Gyeongmun 861 875,헌강왕 Heongang 875 886,정강왕 Jeonggang 886 887,진성여왕 Jinseong 887 897,효공왕 Hyogong 897 912,신덕왕 Sindeok 912 917,경명왕 Gyeongmyeong 917 924,경애왕 Gyeongae 924 927,경순왕 Gyeongsun 927 935'],
  ['고려', 1, '태조 Taejo 918 943,혜종 Hyejong 943 945,정종 Jeongjong 945 949,광종 Gwangjong 949 975,경종 Gyeongjong 975 981,성종 Seongjong 981 997,목종 Mokjong 997 1009,현종 Hyeonjong 1009 1031,덕종 Deokjong 1031 1034,정종 Jeongjong 1034 1046,문종 Munjong 1046 1083,순종 Sunjong 1083 1083,선종 Seonjong 1083 1094,헌종 Heonjong 1094 1095,숙종 Sukjong 1095 1105,예종 Yejong 1105 1122,인종 Injong 1122 1146,의종 Uijong 1146 1170,명종 Myeongjong 1170 1197,신종 Sinjong 1197 1204,희종 Huijong 1204 1211,강종 Gangjong 1211 1213,고종 Gojong 1213 1259,원종 Wonjong 1259 1274,충렬왕 Chungnyeol 1274 1308,충선왕 Chungseon 1308 1313,충숙왕 Chungsuk 1313 1330,충혜왕 Chunghye 1330 1332,충숙왕 Chungsuk 1332 1339,충혜왕 Chunghye 1339 1344,충목왕 Chungmok 1344 1348,충정왕 Chungjeong 1348 1351,공민왕 Gongmin 1351 1374,우왕 U 1374 1388,창왕 Chang 1388 1389,공양왕 Gongyang 1389 1392'],
  ['조선', 1, '태조 Taejo 1392 1398,정종 Jeongjong 1398 1400,태종 Taejong 1400 1418,세종 Sejong 1418 1450,문종 Munjong 1450 1452,단종 Danjong 1452 1455,세조 Sejo 1455 1468,예종 Yejong 1468 1469,성종 Seongjong 1469 1494,연산군 Yeonsangun 1494 1506,중종 Jungjong 1506 1544,인종 Injong 1544 1545,명종 Myeongjong 1545 1567,선조 Seonjo 1567 1608,광해군 Gwanghaegun 1608 1623,인조 Injo 1623 1649,효종 Hyojong 1649 1659,현종 Hyeonjong 1659 1674,숙종 Sukjong 1674 1720,경종 Gyeongjong 1720 1724,영조 Yeongjo 1724 1776,정조 Jeongjo 1776 1800,순조 Sunjo 1800 1834,헌종 Heonjong 1834 1849,철종 Cheoljong 1849 1863,고종 Gojong 1863 1907,순종 Sunjong 1907 1910']
].flatMap(([realm, first, list]) => list.split(',').map((k, n) => { const [ko, en, a, b] = k.split(' '); return {realm, no: first + n, ko, en, a: +a, b: +b}; }));

function model(kin, people) {
  const P = people.p, N = P.length, rel = Array.from({length: N}, (_, n) => kin.rel[n] || {}), set = a => new Set(a || []);
  const M = {P, N, nx: kin.nx, word: kin.word || {}, dash: set(kin.dash), at: kin.at, end: kin.end, ix: new Map(P.map((p, n) => [p.i, n])), g: n => P[n].g};
  M.f = n => rel[n].f ? rel[n].f[0] : -1; M.b = n => rel[n].b ? rel[n].b[0] : -1; M.w = n => rel[n].w || []; M.h = n => rel[n].h ? rel[n].h[0] : -1; M.m = n => rel[n].m ? rel[n].m[0] : -1;
  const up = set(); for (let n = 0; n < N; n++) if (kin.nx[n] >= 0) { up.add(n); up.add(kin.nx[n]); }
  M.up = up; M.roots = [...up].filter(n => kin.nx[n] < 0).sort((a, b) => (P[a].s === 'p' ? 0 : 1) - (P[b].s === 'p' ? 0 : 1));
  // An adopted man x has two fathers. The two lines meet again in one house: M.loop(x) = {top: the last of the birth line, by: his brother in the father's line}
  M.birth = new Map(); for (let n = 0; n < N; n++) if (M.b(n) >= 0) M.birth.set(M.b(n), n);
  const loop = new Map(), topOf = new Map(), byOf = new Map();
  for (const x of M.birth.values()) { const mine = new Map(); for (let a = M.f(x); a >= 0; a = M.f(a)) if (M.f(a) >= 0) mine.set(M.f(a), a);
    for (let c = M.b(x); c >= 0; c = M.f(c)) if (mine.has(M.f(c))) { const by = mine.get(M.f(c)); loop.set(x, {top: c, by}); topOf.set(c, x); byOf.set(by, x); break; } }
  M.loop = n => loop.get(n); M.topOf = n => topOf.has(n) ? topOf.get(n) : -1; M.byOf = n => byOf.has(n) ? byOf.get(n) : -1;
  // brothers and sisters, oldest first. An adopted man has two kinds: with his father (sib) and with his birth father (own)
  const all = n => rel[n].s || []; M.sib = n => M.b(n) < 0 ? all(n) : all(n).filter(s => M.f(s) !== M.b(n)); M.own = n => M.b(n) < 0 ? [] : all(n).filter(s => M.f(s) === M.b(n));
  const mates = l => l.reduce((a, s) => a + 1 + (M.h(s) >= 0 ? 1 : 0), 0);
  // how many people stand behind each door, and the oldest generation there
  const door = new Map(), sum = (a, b) => [a[0] + b[0], Math.max(a[1], b[1])], put = (k, v) => { if (v[0]) door.set(k, v); return v; };
  const wives = n => M.w(n).reduce((a, w) => { const s = put('s' + w, [mates(all(w)), P[w].g]); return sum(sum(a, [1, P[w].g]), M.f(w) >= 0 ? put('f' + w, sum(s, line(M.f(w)))) : s); }, [0, 0]);
  const near = x => { const l = loop.get(x); return !!l && l.by === M.f(x); };  // the birth father is a brother of the father: he comes with the father's brothers
  M.near = near; M.birthDoor = x => near(x) ? 's' + M.f(x) : 'b' + x;  // the tab that leads to the birth line
  function line(n) {  // everybody from n upward, n and his brothers and sisters too
    let r = sum([1, P[n].g], wives(n)); const end = topOf.has(n), x = M.byOf(n), other = x >= 0 ? loop.get(x).top : -1;
    if (!end) { const l = M.sib(n), s = [mates(l.filter(o => o !== other)), P[n].g];
      if (x >= 0 && near(x)) r = sum(r, put('s' + n, sum(s, put('b' + x, birthline(x))))); else { r = sum(r, s); put('s' + n, [mates(l), P[n].g]); } }
    if (M.b(n) >= 0 && !near(n)) r = sum(r, put('b' + n, birthline(n)));
    return !end && M.f(n) >= 0 ? sum(r, line(M.f(n))) : r;
  }
  const birthline = x => sum(line(M.b(x)), [mates(M.own(x)), 0]);
  M.total = M.roots.reduce((a, n) => a + line(n)[0], 0); M.door = door;
  M.first = new Set(M.roots.map(n => 's' + n));  // open at first: the brothers and sisters of the two parents
  M.all = new Set(door.keys()); M.anc = new Set([...door.keys()].filter(k => k[0] !== 's'));  // everything; all ancestors without brothers and sisters
  // the time of a generation: the first and last known year of its direct ancestors who are dead and in sight (shown), and who reigned then
  const main = set(); for (let n of M.roots) for (; n >= 0; n = M.f(n)) { main.add(n); for (const w of M.w(n)) main.add(w); } M.main = main;
  M.years = n => { const d = P[n].d; return d ? (Array.isArray(d) ? d : [d, d]) : null; };
  M.alive = n => { const d = M.years(n); return !!d && !/사망|\d–\d/.test(d[0]) && (/현재|19[2-9]\d/.test(d[0]) || kin.at[n] === 0); };
  M.time = (g, shown) => { const l = shown.filter(n => n >= 0 && P[n].g === g && up.has(n) && M.years(n) && !M.alive(n)); let a = 1e9, b = 0, about = false;
    for (const n of l) { const d = M.years(n); for (const y of d[0].match(/\d{3,4}/g).map(Number)) { if (y < a || y > b) about = about && (y > a && y < b) || /무렵/.test(d[0]); a = Math.min(a, y); b = Math.max(b, y); } }
    if (!b) return null; const old = l.length && kin.at[l[0]] === 5, K = KINGS.filter(k => old ? k.realm === '신라' : k.realm !== '신라' || k.a < 918), last = K.filter(k => k.a < b && (a !== b || k.b >= b) && k.b >= a).pop(), one = a === b ? last : K.find(k => k.b > a && k.a <= b); return {a, b, about, kings: last && one ? [one, last] : null}; };
  // for a brother, a sister or her husband: the blood relation s, and the ancestor k he or she stands beside
  M.beside = n => { const s = all(n).length ? n : M.w(n)[0], c = all(s).filter(o => up.has(o)); return [s, c.find(o => M.f(o) >= 0 && kin.nx[M.f(o)] === o) ?? c[0]]; };
  // the doors on the way to a person, from the two parents on
  M.way = n => { const out = []; let x = n;
    if (!up.has(x)) { const [s, k] = M.beside(x); if (M.b(k) >= 0 && M.f(s) === M.b(k)) out.push(M.birthDoor(k)); else { out.push('s' + k); if (M.h(k) >= 0 && M.f(k) >= 0) out.push('f' + k); } x = k; if (M.h(x) >= 0) x = kin.nx[x]; }
    for (; x >= 0; x = kin.nx[x]) { const c = kin.nx[x]; if (M.birth.has(x)) out.push(M.birthDoor(c)); else if (c >= 0 && M.h(c) >= 0) out.push('f' + c); }
    return out.reverse(); };
  // a man's brothers and the line to his birth father would cross: opening the one closes the other
  M.clash = k => { const n = +k.slice(1), r = []; if (k[0] === 's') { const x = M.byOf(n); if (x >= 0 && near(x)) r.push('s' + x); if (M.b(n) >= 0) r.push(M.birthDoor(n)); } return k[0] === 'b' ? ['s' + n] : r; };
  return M;
}

// open or close a door. one: only one family at a time (phone): what is not on the way to this door closes
function toggle(M, open, key, one) {
  const o = new Set(open), n = +key.slice(1), x = M.byOf(n), too = key[0] === 'f' ? 's' + n : key[0] === 's' && x >= 0 && M.near(x) ? 'b' + x : key; if (o.has(key)) { o.delete(key); o.delete(too); return o; }
  if (one) { const keep = new Set(key[0] === 's' ? ['f' + n] : []); for (const k of M.way(n)) { keep.add(k); const y = M.byOf(+k.slice(1)); keep.add(k[0] === 'f' ? 's' + k.slice(1) : k[0] === 's' && y >= 0 ? 'b' + y : k); } for (const k of o) if (!keep.has(k) && !M.first.has(k)) o.delete(k); }
  for (const k of M.clash(key)) { o.delete(k); const y = k[0] === 's' ? M.byOf(+k.slice(1)) : -1; if (y >= 0 && M.near(y)) o.delete('b' + y); }
  if (M.door.has(too)) o.add(too); o.add(key); return o;
}
const openTo = (M, open, n, one) => M.way(n).reduce((o, k) => o.has(k) ? o : toggle(M, o, k, one), open);  // open every door on the way to a person

function layout(M, open, opt = {}) {
  const Z = {...DESK, ...opt.size}, {bw, cg, sg, bg} = Z, half = bw / 2, g = M.g;
  const blk = () => ({it: [], fam: [], tie: [], lo: [], hi: []}), wide = (B, r, a, b) => { B.lo[r] = Math.min(B.lo[r] ?? 1e9, a); B.hi[r] = Math.max(B.hi[r] ?? -1e9, b); };
  const put = (B, n, u, r, k = 'p') => { B.it.push({n, u, g: r, k}); wide(B, r, u - half, u + half); return u; };
  const merge = (B, S, t, flip) => { const s = flip ? -1 : 1, v = u => s * u + t;
    for (const i of S.it) { i.u = v(i.u); B.it.push(i); } for (const f of S.fam) { f.px = v(f.px); f.kids = f.kids.map(v); B.fam.push(f); } for (const e of S.tie) { e.a = v(e.a); e.b = v(e.b); B.tie.push(e); }
    S.lo.forEach((a, r) => { const p = v(a), q = v(S.hi[r]); wide(B, r, Math.min(p, q), Math.max(p, q)); }); };
  const out = (B, S, min) => { let t = min; S.lo.forEach((a, r) => { if (B.hi[r] !== undefined) t = Math.max(t, B.hi[r] + bg - a); }); return t; };           // how far outward S must go to stand clear of B
  const inn = (B, S, min) => { let t = min; S.lo.forEach((a, r) => { if (B.lo[r] !== undefined) t = Math.max(t, bg - S.lo[r] - B.lo[r]); }); return -t; };     // the same inward, for a block that is turned round
  const birthOpen = n => M.b(n) >= 0 && open.has('b' + n);
  const sibs = n => { if (!open.has('s' + n) || birthOpen(n)) return []; const x = M.byOf(n); return x >= 0 && birthOpen(x) ? M.sib(n).filter(s => s !== M.loop(x).top) : M.sib(n); };

  // a row of brothers and sisters beside n; side +1 outward, -1 inward. They read from left to right, oldest first
  function row(B, r, list, d, side, over) {
    const at = [], step = side * (bw + sg), seq = d * side > 0 ? list : [...list].reverse(); let u = (side > 0 ? B.hi[r] : B.lo[r]) + side * (sg + half);
    if (over !== undefined) { const off = ((over - u) % (bw + sg) + bw + sg) % (bw + sg); if (over > u && off < bw / 2) u += off; }  // so that one of them stands straight under the father, not a finger's breadth beside him
    for (const s of seq) { const h = M.h(s), two = h >= 0; if (two && d * side < 0) { put(B, h, u, r); u += side * (bw + cg); }
      at.push(put(B, s, u, r)); if (two) { if (d * side > 0) put(B, h, u + side * (bw + cg), r); const a = d * side > 0 ? u : u - side * (bw + cg); B.tie.push({g: r, a, b: a + side * (bw + cg), n: s}); if (d * side > 0) u += side * (bw + cg); } u += step; }
    return at;
  }
  function wives(B, n, d) {
    const r = g(n); let prev = 0, plain = true;
    for (const w of M.w(n)) {
      const u = put(B, w, B.hi[r] + (plain ? cg : bg) + half, r); B.tie.push(plain ? {g: r, a: prev, b: u, n: w} : {g: r, a: bw / 4, b: u, n: w, under: 1}); prev = u;
      const f = M.f(w); if (!open.has((f >= 0 ? 'f' : 's') + w)) continue;
      const S = f >= 0 && line(f, d), t = S && out(B, S, u), s = row(B, r, sibs(w), d, 1, S ? t : undefined); if (s.length) plain = false;
      if (S) { merge(B, S, t); B.fam.push({g: r, gp: g(f), px: t, kids: [u, ...s], f, n: w}); } else if (s.length) B.fam.push({g: r, gp: r, px: u, kids: [u, ...s], f: -1, n: w});
    }
  }
  // n at 0, everybody above him, his wives outward with their families, his brothers and sisters inward
  function line(n, d) {
    const B = blk(), r = g(n), end = M.topOf(n) >= 0, f = end ? -1 : M.f(n), b = M.b(n), kids = [0]; put(B, n, 0, r);
    if (f >= 0) { merge(B, line(f, d), 0); for (let k = r + 1; k < g(f); k++) wide(B, k, -4, 4); }
    if (!end) kids.push(...row(B, r, sibs(n), d, -1));
    if (b >= 0 && M.birthDoor(n)[0] === 'b') put(B, n, B.lo[r] - sg - half, r, 'stub');
    if (birthOpen(n)) {  // the birth father's line, turned round, on the inside; its last man hangs beside his brother
      const own = !M.near(n) || open.has(M.birthDoor(n)) ? row(B, r, M.own(n), d, -1) : [], T = line(b, -d), t = inn(B, T, bw + sg), {by} = M.loop(n); merge(B, T, t, true);
      B.fam.find(e => e.n === by).kids.push(t); B.fam.push({g: r, gp: g(b), px: t, kids: [-bw / 4, ...own], f: b, n});
    }
    if (f >= 0) B.fam.push({g: r, gp: g(f), px: 0, kids, f, n}); else if (kids.length > 1) B.fam.push({g: r, gp: r, px: 0, kids, f: -1, n});
    wives(B, n, d); return B;
  }

  const A = blk(); let base = 0, roots = [];
  if (opt.road !== undefined) road(A, opt.road);
  else {  // the two parents beside each other, each straight under the father; when brothers opened between the two lines, the lines step apart above the parents
    const D0 = bw + bg, T = M.roots.map((n, k) => { const d = k ? 1 : -1, B = blk(); put(B, n, 0, g(n)); const s = row(B, g(n), sibs(n), d, 1), f = M.f(n); return {n, d, B, s, f, S: line(f, d)}; });
    let D = D0; T[0].S.lo.forEach((a, r) => { const b = T[1].S.lo[r]; if (b !== undefined) D = Math.max(D, bg - a - b); });
    for (const t of T) { const e = (D - D0) / 2; merge(t.B, t.S, e); t.B.fam.push({g: g(t.n), gp: g(t.f), px: e, kids: [0, ...t.s], f: t.f, n: t.n}); merge(A, t.B, t.d * D0 / 2, t.d < 0); }
    A.tie.push({g: g(T[0].n), a: -D0 / 2, b: D0 / 2, n: T[1].n, root: 1}); if (M.end) { put(A, -1, 0, 0, 'end'); A.fam.push({g: 0, gp: 1, px: 0, kids: [0], f: -2, n: -1}); }
  }

  // only the road from one person down to a parent of Andrew: one person in a row. Two stand beside each other where the person is a brother or sister, and where it is not known which wife was the mother
  function road(B, n) {
    const d = M.P[n].s === 'p' ? -1 : 1, lane = (a, b) => { for (let q = a + 1; q < b; q++) wide(B, q, -4, 4); }; let x = n, c;
    if (!M.up.has(n)) { const [s, a] = M.beside(n), f = M.f(s), r = g(s), u = d * (bw + sg);
      put(B, a, 0, r); put(B, s, u, r); if (M.h(s) >= 0) { put(B, M.h(s), u + d * (bw + cg), r); B.tie.push({g: r, a: u, b: u + d * (bw + cg), n: s}); }
      if (f >= 0) { put(B, f, 0, g(f)); lane(r, g(f)); } B.fam.push({g: r, gp: f < 0 ? r : g(f), px: 0, kids: [0, u], f, n: a}); x = a; }
    else put(B, x, 0, g(x));
    while ((c = M.nx[x]) >= 0) { let p = x, pu = 0, k = c;
      if (M.h(x) === c) { k = M.nx[c]; if (M.m(k) !== x) { p = c; pu = -d * (bw + cg); put(B, c, pu, g(c)); B.tie.push({g: g(c), a: pu, b: 0, n: x}); } }
      put(B, k, 0, g(k)); lane(g(k), g(p)); B.fam.push({g: g(k), gp: g(p), px: pu, kids: [0], f: p, n: k}); x = k; }
    if (M.end) { put(B, -1, 0, 0, 'end'); B.fam.push({g: 0, gp: 1, px: 0, kids: [0], f: x, n: -1}); }
  }

  // rows: how many lines run beside each other in each gap decides its height
  const fams = A.fam.filter(f => f.gp !== f.g || f.kids.length > 1), gaps = new Map(); let top = 0;
  for (const i of A.it) top = Math.max(top, i.g);
  for (const f of fams) { f.lo = Math.min(f.px, ...f.kids); f.hi = Math.max(f.px, ...f.kids); if (f.hi - f.lo > .5) (gaps.get(f.g) || gaps.set(f.g, []).get(f.g)).push(f); }
  const tracks = new Map();
  for (const [r, l] of gaps) {  // the line whose upper end stands over another line goes above it, the one whose lower end stands under another goes below it
    l.sort((a, b) => a.lo - b.lo); const below = new Map(l.map(f => [f, []])), inside = (x, f) => x >= f.lo - .5 && x <= f.hi + .5; let on = [];
    for (const f of l) { on = on.filter(e => e.hi >= f.lo - .5); for (const e of on) { const ef = inside(e.px, f) && e.gp !== e.g || f.kids.some(x => inside(x, e)), fe = inside(f.px, e) && f.gp !== f.g || e.kids.some(x => inside(x, f)); if (ef && fe) f.bad = 1; (ef ? below.get(e).push(f) : below.get(f).push(e)); } on.push(f); }
    const up = new Map(l.map(f => [f, 0])); for (const f of l) for (const e of below.get(f)) up.set(e, up.get(e) + 1);
    let q = l.filter(f => !up.get(f)), seen = 0, max = 0; for (const f of l) f.tr = 0;
    while (q.length) { const f = q.pop(); seen++; max = Math.max(max, f.tr); for (const e of below.get(f)) { e.tr = Math.max(e.tr, f.tr + 1); up.set(e, up.get(e) - 1); if (!up.get(e)) q.push(e); } }
    if (seen < l.length) l.forEach(f => f.bad = 1); tracks.set(r, max + 1);
  }
  const under = new Set(A.tie.filter(e => e.under).map(e => e.g)), rows = []; let y = Z.pad;
  for (let r = top; r >= 0; r--) { rows[r] = {g: r, top: y, y: y + Z.tab, from: r === top ? 0 : rows[r + 1].to}; y += Z.tab + Z.bh; rows[r].to = y + (under.has(r) ? Z.tie : 0) + 5; if (r) y += (under.has(r) ? Z.tie : 0) + Z.line + (Math.max(1, tracks.get(r - 1) || 1) - 1) * Z.step; }
  let L = 1e9, R = -1e9; for (const i of A.it) { L = Math.min(L, i.u - half); R = Math.max(R, i.u + half); }
  const X = u => Math.round((u - L + Z.pad) * 2) / 2, boxes = [], tabs = [], lines = [];
  for (const i of A.it) {
    const x = X(i.u) - half, q = rows[i.g];
    if (i.k !== 'stub') boxes.push({n: i.n, g: i.g, x, y: q.y, w: bw, h: Z.bh, k: i.k});
    if (opt.road !== undefined || i.n < 0) continue;
    // one tab a person. A wife: her family, then (when that is open without them) her brothers and sisters, then "close"
    const wife = M.h(i.n) >= 0, stub = i.k === 'stub', f = 'f' + i.n, s = 's' + i.n, key = stub ? 'b' + i.n : wife && M.door.has(f) && (!open.has(f) || open.has(s) || !M.door.has(s)) ? f : s, v = M.door.get(key); if (!v || !M.up.has(i.n)) continue;
    const x0 = M.byOf(i.n), bare = key === s && !wife && x0 >= 0 && birthOpen(x0) && M.sib(i.n).length === 1, is = bare || open.has(key) && !(key === s && birthOpen(i.n));
    tabs.push({key, n: i.n, g: i.g, x, y: stub ? q.y : q.top, w: bw, h: stub ? Z.bh : Z.tab, stub, open: is, people: v[0], sibs: M.sib(i.n).length, up: v[1] - i.g, kin: key[0]});
  }
  const caps = new Map(); for (const t of tabs) if (!t.stub) (caps.get(t.g) || caps.set(t.g, []).get(t.g)).push(t); const topOf = (r, x) => caps.get(r)?.find(t => x > t.x && x < t.x + bw)?.y ?? rows[r].y;
  for (const f of fams) {
    const px = X(f.px), kids = f.kids.map(X), q = rows[f.g], y0 = f.gp === f.g ? null : f.f === -2 ? rows[f.gp].y + Z.bh / 2 : rows[f.gp].y + Z.bh, yb = q.top - Z.line / 2 - (tracks.get(f.g) ? (tracks.get(f.g) - 1 - (f.tr || 0)) * Z.step : 0);
    const seg = []; if (f.hi - f.lo <= .5) seg.push([px, y0, px, topOf(f.g, px)]); else { if (y0 !== null) seg.push([px, y0, px, yb]); seg.push([X(f.lo), yb, X(f.hi), yb]); for (const x of kids) seg.push([x, yb, x, topOf(f.g, x)]); }
    lines.push({k: 'child', g: f.g, gp: f.gp, f: f.f, n: f.n, px, kx: kids[0], yb, dash: f.f >= 0 && M.dash.has(f.f), seg, bad: f.bad});
  }
  for (const e of A.tie) { const a = X(e.a), b = X(e.b), q = rows[e.g], dash = M.up.has(e.n) && M.dash.has(e.n), s = Math.sign(b - a), ym = q.y + Z.bh / 2, yu = q.y + Z.bh + Z.tie;
    lines.push({k: 'tie', g: e.g, gp: e.g, n: e.n, dash, seg: e.under ? [[a, q.y + Z.bh, a, yu], [Math.min(a, b), yu, Math.max(a, b), yu], [b, yu, b, q.y + Z.bh]] : [[Math.min(a, b) + half, ym, Math.max(a, b) - half, ym]]}); }
  const by = (a, b) => b.g - a.g || a.x - b.x; boxes.sort(by); tabs.sort(by);
  return {boxes, tabs, lines, rows: rows.filter(Boolean).reverse(), w: R - L + 2 * Z.pad, h: y + Z.pad, zero: X(0), size: Z, tracks: Math.max(1, ...tracks.values())};
}
// Where the window stands. The label of the rows covers its left edge (Z.rail wide), so the window that counts begins beside it
const phone = W => ({...PHONE, bw: Math.max(67, Math.min(84, Math.floor((W - PHONE.rail - 2 * PHONE.cg - PHONE.bg - 2 * PHONE.pad) / 4)))});  // two couples beside each other, whatever the phone
const home = (L, Z, W, ox) => { const e = L.boxes.find(b => b.n < 0); return ox + e.x + e.w / 2 - (W + Z.rail) / 2; };
function reveal(L, Z, v, list) {  // v: {x, y, W, H, ox, oy}: the smallest move that brings these people into the window
  const B = list.map(n => L.boxes.find(b => b.n === n)).filter(Boolean); if (!B.length) return [v.x, v.y]; const m = 2, x0 = Math.min(...B.map(b => b.x)) + v.ox - m - Z.rail, x1 = Math.max(...B.map(b => b.x + b.w)) + v.ox + m, y0 = Math.min(...B.map(b => b.y)) + v.oy - Z.tab - 8, y1 = Math.max(...B.map(b => b.y + b.h)) + v.oy + 8;
  let {x, y} = v; if (x1 > x + v.W) x = x1 - v.W; if (x0 < x) x = x0; if (y1 > y + v.H) y = y1 - v.H; if (y0 < y) y = y0; return [x, y];
}
return {KINGS, phone, home, reveal, model, layout, toggle, openTo, DESK, PHONE};
});
