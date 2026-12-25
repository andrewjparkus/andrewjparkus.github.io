/* The view 전체 / Everybody: a tree one walks through. One person at the foot, his ancestors above him, one generation = one row, never more than 16 boxes in a row.
   tree.js calls it (README.md): mount(el, {M, T, rank, faces, open, go}) once, show(id or null) on every change of the address, the size or the language. Boxes and words come from FamilyTree.box and FamilyTree.fit.
   A touch on a name puts that person at the foot; a touch on the person at the foot, or on the button under him, opens the article.
   kin() says who belongs to whom, plan() where everybody stands (no DOM, measured by walk-check.js); the rest draws it. */
(function (make) { const W = make(); if (typeof module === 'object' && module.exports) module.exports = W; else window.FamilyWalk = W; })(function () {
'use strict';
const MOST = 16;

/* Who belongs to whom, all from kin.json. groups(n): the parents of n as [{p: father, w: [mother], sure}], the birth father of an adopted man as a second group.
   sure = this wife is the mother: the line of the child comes from the middle of the couple. Where the records do not say which of his wives it is, all of them stand beside him and the line comes from him alone */
function kin(base) {
  // kin.more (kinmore.py): what only the cards know, for this view alone
  const X = base.kin, rel = n => (X.more || {})[n] || X.rel[n] || {}, all = n => rel(n).s || [], first = k => n => rel(n)[k]?.[0] ?? -1, vague = new Set((X.qstep || []).map(s => s.join())), M = Object.assign(Object.create(base), {f: first('f'), b: first('b'), h: first('h'), m: first('m'), w: n => rel(n).w || [], c: n => rel(n).c || []});
  M.sib = n => M.b(n) < 0 ? all(n) : all(n).filter(s => M.f(s) !== M.b(n)); M.own = n => M.b(n) < 0 ? [] : all(n).filter(s => M.f(s) === M.b(n));
  const unsure = new Set([...M.unsure, ...(X.frame || []).map(M.m)]), one = n => X.twin?.[n] ?? n;  // one: the first entry of a person who has two
  const N = M.P.length, mom = M.m, inv = new Map(), add = (p, n) => p >= 0 && (inv.get(p) || inv.set(p, []).get(p)).push(n); for (let n = 0; n < N; n++) for (const p of new Set([M.f(n), M.b(n), mom(n)])) add(p, n);
  const some = (n, x) => M.up.has(n) ? M.w(x).filter(w => M.up.has(w)) : [];
  const groups = n => { if (n < 0) return [{p: M.roots[0], w: [M.roots[1]], sure: true}]; const f = M.f(n), b = M.b(n), m = mom(n), out = []; if (f >= 0) out.push({p: f, w: m >= 0 ? [m] : [], sure: m >= 0}); else if (m >= 0) out.push({p: m, w: []}); if (b >= 0) out.push({p: b, w: some(n, b), birth: true}); return out; };
  const parents = n => groups(n).flatMap(g => [g.p, ...g.w]), down = n => M.nx[M.h(n) >= 0 ? M.h(n) : n];
  const dash = (p, c) => vague.has(p + ',' + c) || M.dash.has(p) && down(p) === c;  // is the step from the parent p down to c uncertain
  const memo = new Map(), above = n => { if (memo.has(n)) return memo.get(n); const s = new Set(), q = [n]; while (q.length) for (const p of parents(q.pop())) if (!s.has(p)) { s.add(p); q.push(p); } memo.set(n, s.size); return s.size; };  // how many different ancestors are known
  // the small lines under the person at the foot
  const near = n => { const kids = n < 0 ? [] : [...new Set([...M.c(n), ...(inv.get(n) || [])])], r = M.roots.indexOf(n); return n < 0 ? {} : {h: r === 1 ? [M.roots[0]] : M.h(n) >= 0 ? [M.h(n)] : [], w: r === 0 ? [M.roots[1]] : M.w(n), s: [...new Set([...M.sib(n), ...M.own(n)])], c: r >= 0 ? [-1, ...kids] : kids}; };
  const step = (a, b) => parents(a).includes(b) ? 'p' : Object.entries(near(a)).find(([, l]) => l.includes(b))?.[0];
  // the shortest way from 박종우: the direct ancestors by the line down, everybody else from the nearest of them
  const from = new Map(), q = []; for (const n of M.up) { let c = down(n), h = M.h(n); if (h >= 0 && !parents(c).includes(n)) c = h; else if (h < 0 && c < 0) c = -1; from.set(n, c); q.push(n); }
  for (let i = 0; i < q.length; i++) { const r = near(q[i]); for (const x of [...parents(q[i]), ...r.w, ...r.h, ...r.s, ...r.c]) if (x >= 0 && !from.has(x)) { from.set(x, q[i]); q.push(x); } }
  const way = n => { const l = [n]; while (n >= 0 && from.has(n) && l.length < 200) l.unshift(n = from.get(n)); return l; };
  const gen = l => l.reduce((g, n, i) => i ? g + ({p: 1, c: -1}[step(l[i - 1], n)] || 0) : 0, 0);  // the generation of the last in a way, counted along it
  return {groups, parents, down, dash, above, near, step, way, gen, unsure, one};
}

/* Where everybody stands: n at the foot, rows - 1 generations above, W wide. fit(n, w, label) gives the words and the height of a box. Returns null when it does not fit into W */
function plan(K, n, rows, W, o) {
  const row = Array.from({length: rows}, () => []), here = new Map(), foot = {n, k: 0, x: 0, up: []};
  // the tree of the people; the line of the birth father stands on the left and is turned round, so that where the two lines meet the two brothers stand side by side under one couple
  (function grow(d, turned) {
    if (here.has(d.n)) d.again = here.get(d.n); else here.set(d.n, d); const G = K.groups(d.n); if (!G.length) return; const first = here.get(G[0].p); if (first && first.k === d.k + 1 && turned) return void (d.share = first.c); if (d.again || d.k === rows - 1) return void (d.more = K.above(d.n));
    for (const g of G) { const mk = p => ({n: p, k: d.k + 1, x: 0, up: [], c: d}), f = mk(g.p), w = g.w.map(mk), t = g.birth || turned; if (g.birth) f.word = ['친아버지', 'Birth father']; else if (G.length > 1) f.word = ['양아버지', 'Adoptive father'];
      const l = g.sure ? t ? [w[0], f] : [f, w[0]] : t ? [...w, f] : w.length > 1 ? [w[0], f, ...w.slice(1)] : [f, ...w]; g.f = f; g.mates = w; grow(f, t); w.forEach(x => grow(x, false)); if (g.birth) d.up.unshift(...l); else d.up.push(...l); }
    d.G = G;
  })(foot, false);
  (function put(d) { row[d.k].push(d); d.up.forEach(put); })(foot); if (row.some(r => r.length > MOST)) return null; while (!row[row.length - 1].length) row.pop();
  // every family as close to the next as the boxes allow, the child under the middle of its parents
  const all = row.flat(); let IN, OUT; const set = w => {
    const walk = d => { let l = [], r = [], mine = []; d.up.forEach((p, i) => { const s = walk(p); let dx = 0; if (i) { dx = -1e9; s.l.forEach((x, k) => { if (r[k] !== undefined) dx = Math.max(dx, r[k] - x + w[k] + (k === d.k + 1 ? IN : OUT)); }); } s.all.forEach(e => e.x += dx); s.l.forEach((x, k) => { l[k] = Math.min(l[k] ?? 1e9, x + dx); r[k] = Math.max(r[k] ?? -1e9, s.r[k] + dx); }); mine.push(...s.all); });
      const g = d.G && d.G[0]; d.x = !g ? 0 : g.sure ? (g.f.x + g.mates[0].x) / 2 : g.f.x; l[d.k] = r[d.k] = d.x; mine.push(d); return {l, r, all: mine}; }; walk(foot);
    const a = Math.min(...all.map(d => d.x - w[d.k] / 2)), z = Math.max(...all.map(d => d.x + w[d.k] / 2)); return [a, z]; };
  const wide = w => { const [a, z] = set(w); return z - a <= W; }, top = o.phone ? 168 : 232, low = o.phone ? 62 : 74; let w0; for ([IN, OUT] of o.phone ? [[10, 12], [6, 8]] : [[22, 30], [12, 16]]) { for (w0 = top; w0 >= low && !wide(row.map(() => w0));) w0 -= 2; if (w0 >= low) break; } if (w0 < low) return null;  // IN: between husband and wife, OUT: between two families
  const w = row.map(() => w0); for (let k = 0; k < row.length; k++) while (w[k] < top) { w[k] += 4; if (!wide(w)) { w[k] -= 4; break; } }
  // the person at the foot in the middle of the window, if his family leaves room for that; what room is left goes between the families
  set(w); const at = foot.x, L = s => Math.max(...all.map(d => (at - d.x) * s + w[d.k] / 2)), Z = s => Math.max(...all.map(d => (d.x - at) * s + w[d.k] / 2)); let s = 1.5; while (s > 1 && L(s) + Z(s) > W) s = Math.max(1, s - .02);
  const x0 = Math.max(L(s), Math.min(W - Z(s), W / 2)); for (const d of all) { d.x = Math.round((x0 + (d.x - at) * s) * 10) / 10; d.w = w[d.k]; d.box = o.fit(d.n, d.w, d.word); }
  return {foot, row, h: row.map(r => Math.max(...r.map(d => d.box.h)))};
}
/* The heights of the rows (y of every box) and the lines, in room for `room` px. o: {phone, band(k): the paper changes between row k and the row under it} */
function stand(P, K, o, room) {
  const {row} = P, n = row.length, chip = o.phone ? 24 : 28, gap = o.phone ? 26 : 32, rows = [], bands = row.map((_, k) => k && o.band(k) ? o.phone ? 34 : 46 : 0), need = 10 + chip + P.h.reduce((a, b) => a + b) + gap * (n - 1) + bands.reduce((a, b) => a + b), extra = n > 1 ? Math.max(0, Math.min(o.paper ? 120 : o.phone ? 60 : 44, (room - need) / (n - 1))) : 0; let y = 10 + chip + Math.max(0, room - need - extra * (n - 1));
  for (let k = n - 1; k >= 0; k--) { rows[k] = {k, y, h: P.h[k]}; for (const d of row[k]) { d.y = y; d.h = P.h[k]; } y += P.h[k]; rows[k].gap = y; rows[k].band = bands[k]; y += k ? gap + extra + bands[k] : 0; } rows.forEach((r, k) => { r.to = k ? (r.gap + r.band + rows[k - 1].y) / 2 : 1e5; r.from = k === n - 1 ? 0 : 0; }); for (let k = n - 2; k >= 0; k--) rows[k].from = rows[k + 1].to;
  const lines = [], line = (d, c, seg, x) => lines.push({p: d.n, c: c.n, seg: seg.filter(q => q[0] !== q[2] || q[1] !== q[3]), dash: d.n >= 0 && c.n >= 0 && K.dash(d.n, c.n), ...x});
  for (const c of row.flat()) for (const g of c.G || []) { const f = g.f, ty = f.y + f.h / 2, side = (a, b) => a.x + Math.sign(b.x - a.x) * a.w / 2, m = g.mates[0];
    if (g.sure) { line(f, c, [[c.x, c.y, c.x, ty], [c.x, ty, side(f, m), ty]]); line(m, c, [[c.x, ty, side(m, f), ty]], {tie: 1}); continue; }
    if (g.birth) { const v = f.y + f.h + (o.phone ? 9 : 12), x = c.x - Math.min(16, c.w / 4); line(f, c, [[f.x, f.y + f.h, f.x, v], [f.x, v, x, v], [x, v, x, c.y]]); } else line(f, c, [[c.x, c.y, c.x, f.y + f.h]]);
    let prev = {l: f, r: f}; for (const w of [...g.mates].sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))) { const s = w.x < f.x ? 'l' : 'r', q = prev[s]; line(w, c, [[side(q, w), ty, side(w, q), ty]], {tie: 1, wife: f.n}); prev[s] = w; } }
  for (const d of row.flat()) if (d.share) { const c = d.share, g = c.G[0], v = c.y - (o.phone ? 9 : 12); line(g.f, d, [[d.x, d.y, d.x, v], [d.x, v, c.x, v]], {share: c.n}); }
  return {rows, lines, h: rows[0].y + rows[0].h};
}

// ---- drawing
let el, o, M, K, nav, view, papers, rail, body, below, path = [-1], next = null, whole = false, last = null, P;
const bi = (ko, en) => `<span class="ko" lang="ko">${ko}</span><span class="en" lang="en">${en}</span>`, esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const small = () => matchMedia('(max-width:760px)').matches, name = n => esc(n < 0 ? M.end.h : M.P[n].h), id = n => n < 0 ? null : M.P[n].i;
const WORDS = {h: ['남편', 'Husband'], w: ['부인', 'Wife'], s: ['형제자매', 'Brothers and sisters'], c: ['자녀', 'Children']}, ONE = {h: ['남편', 'husband'], w: ['부인', 'wife'], s: ['형제자매', 'sibling'], c: ['자녀', 'child']};
const main = n => n >= 0 && M.main.has(n) && M.h(n) < 0;

function mount(where, given) {
  el = where; o = given; M = o.M; K = kin(M);
  el.innerHTML = `<div class="fw-top"><nav class="fw-path" aria-label="박종우에서 온 길"></nav><p class="fw-how">${bi('이름이나 수를 누르면 그 조상이 나온다. <span class="fw-no">↑ 이 가계도에서 그 위의 조상 수</span>', 'Touch a name or number to see their ancestors. <span class="fw-no">↑ ancestors further up in this tree</span>')}</p></div><div class="fw-view"><div class="ft-sheet"><div class="ft-papers"></div><div class="ft-rail"></div><div class="ft-body"></div><div class="fw-below"></div></div></div>`;
  nav = el.querySelector('nav'); view = el.querySelector('.fw-view'); [papers, rail, body, below] = view.firstChild.children;
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.all) { whole = true; return crumbs(); } if (b.dataset.read) return o.open(path[path.length - 1]); const n = +(b.dataset.n ?? b.dataset.go); if (n === path[path.length - 1]) return o.open(n); to(n, b); });
  el.addEventListener('keydown', e => { const k = {ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1}[e.key], a = document.activeElement; if (!k || !a.matches('.ft-p1') || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); const d = P.row.flat().find(d => d.n === +(a.dataset.n ?? -1)), r = P.row[d.k], i = r.indexOf(d), t = e.key === 'ArrowUp' ? d.G?.[0].f : e.key === 'ArrowDown' ? d.c : r[i + (e.key === 'ArrowLeft' ? -1 : 1)]; if (t) at(t.n)?.focus(); });
}
const at = n => body.querySelector(n < 0 ? '.fs-me' : `.ft-p1[data-n="${n}"]`);
// the way to the person touched: through the boxes that stand between, or one step to the side; somebody who is in the way already takes it back to him
function to(n, b) {
  const i = path.indexOf(n); if (i >= 0) next = path.slice(0, i + 1); else { const l = []; if (b.closest('.ft-body')) for (let d = P.row.flat().find(d => d.n === n); d && d.k; d = d.c) l.unshift(d.n); else l.push(n); next = [...path, ...l]; }
  whole = false; o.go(id(n));
}
function show(i) {
  const n = K.one(i === null || i === undefined ? -1 : M.ix.get(i) ?? -1), kept = history.state && history.state.walk, old = kept && kept.map(x => x === null ? -1 : M.ix.get(x) ?? -9), same = path[path.length - 1] === n && last !== null;
  path = next && next[next.length - 1] === n ? next : old && old[old.length - 1] === n && old[0] === -1 && old.every((x, k) => !k || K.step(old[k - 1], x)) ? old : K.way(n); next = null; try { history.replaceState({...history.state, walk: path.map(id)}, ''); } catch (e) {}
  if (!el.clientWidth) return; draw(!same);
}
function crumbs() {
  const big = path.length - 1, one = (n, k) => { const s = k ? K.step(path[k - 1], n) : 'p', w = ONE[s]; return `<span class="fw-c">${k ? '<i aria-hidden="true">›</i>' : ''}${w ? `<small>${bi(...w)}</small> ` : ''}${k === big ? `<b aria-current="page">${name(n)}</b>` : `<button type="button" data-go="${n}">${name(n)}</button>`}</span>`; };
  nav.innerHTML = path.map(one).join(''); nav.classList.toggle('fw-whole', whole); nav.scrollTop = whole ? 1e5 : 0; if (whole || path.length < 4) return; const l = [...nav.children], lines = nav.clientWidth < 520 ? 2 : 1, tall = () => nav.scrollHeight > nav.firstChild.offsetHeight * (lines + .5); if (!tall()) return;
  const dots = document.createElement('span'); dots.className = 'fw-c'; dots.innerHTML = `<i aria-hidden="true">›</i><button type="button" data-all="1" aria-label="사이의 이름 모두 보기 Show all names">…</button>`; l[1].after(dots); for (let k = 2; k < l.length - 1 && tall(); k++) l[k].hidden = true;
}
function around(n) {
  if (n < 0) return ''; const r = K.near(n);
  return `<button type="button" class="fw-read" data-read="1">${bi(`${name(n)}의 글 읽기`, `Read the article on ${name(n)}`)}</button>${['h', 'w', 's', 'c'].filter(k => r[k].length).map(k => `<p><span>${bi(...WORDS[k])}</span>${r[k].map(x => `<button type="button" data-go="${x}">${name(x)}</button>`).join('')}</p>`).join('')}`;
}
function draw(moved) {
  const T = window.FamilyTree, n = path[path.length - 1], phone = small(), g0 = K.gen(path), rw = phone ? 45 : 98, m = phone ? 3 : 12, fit = (n, w, l) => T.fit(n, w, l ? {l} : {}); el.closest('.ftree').classList.add('ft-full'); el.classList.toggle('fw-on', n >= 0); crumbs();
  const W = view.clientWidth - rw - 2 * m, H = view.clientHeight, age = k => T.age(g0 + k), realm = k => T.realm(g0 + k), band = k => realm(k) && realm(k) !== realm(k - 1);
  below.innerHTML = around(n); below.dataset.age = age(0); below.style.width = Math.min(W, 860) + 'px'; const hb = below.offsetHeight + (n < 0 ? 14 : 18), was = new Map([...body.querySelectorAll('.ft-p1')].map(b => [b.dataset.n ?? '-1', b.getBoundingClientRect()]));
  // as many rows as fit: five, on a phone four; in a low window one less
  let S, r = phone ? 4 : 5; const least = phone ? 3 : 4; for (; r > 0; r--) { P = plan(K, n, r, W, {phone, fit}); if (!P) continue; S = stand(P, K, {phone, band, paper: el.closest('.ft-paper')}, H - hb); if (S.h + hb <= H || r <= least) break; }
  const h = Math.max(H, S.h + hb), all = P.row.flat(), kinds = new Map();
  for (const l of S.lines) for (const q of l.seg) for (const r of S.rows) { const v = q[0] === q[2], a = Math.max(Math.min(q[1], q[3]), r.from), z = Math.min(Math.max(q[1], q[3]), r.to); if (v ? a >= z : q[1] < r.from || q[1] >= r.to) continue; const root = l.c < 0, king = !root && [l.p, l.c].every(n => M.rank.get(n)?.k === 'king'), k = `${age(r.k)}|fs-${root ? 'e' : M.P[l.c].s}${root || main(l.p) && main(l.c) ? ' fs-main' : ''}${king ? ' fs-gold' : ''}${l.dash ? ' fs-q' : ''}`; kinds.set(k, (kinds.get(k) || '') + (v ? `M${q[0].toFixed(1)} ${a.toFixed(1)}V${z.toFixed(1)}` : `M${q[0].toFixed(1)} ${q[1].toFixed(1)}H${q[2].toFixed(1)}`)); }
  body.innerHTML = `<svg aria-hidden="true">${[...kinds].sort((a, b) => /main/.test(a[0]) - /main/.test(b[0])).map(([k, d]) => `<path data-age="${k.split('|')[0]}" class="${k.split('|')[1]}" d="${d}"/>`).join('')}</svg>` + P.row.map((r, k) => `<div data-age="${age(k)}">${r.map(d => { const b = T.box({...d.box, x: d.x - d.w / 2, y: d.y, h: d.h, main: main(d.n), u: K.unsure.has(d.n)}); return d.more ? b.replace(/<\/button>$/, `<span class="fw-more"><i aria-hidden="true">↑</i> <u>${bi(d.more + '명', d.more)}</u></span></button>`) : b; }).join('')}</div>`).join('');
  body.style.transform = `translate(${rw + m}px,0)`; body.querySelectorAll('.ft-p1').forEach(b => { b.tabIndex = 0; b.classList.remove('ft-on'); }); below.style.top = S.h + 8 + 'px'; below.style.left = rw + m + Math.max(0, Math.min(W - below.offsetWidth, P.foot.x - below.offsetWidth / 2)) + 'px'; view.firstChild.style.height = h + 'px'; rail.style.width = rw + 'px';
  const runs = []; for (const r of [...S.rows].reverse()) { const a = age(r.k), e = runs[runs.length - 1]; if (e && e.a === a) e.z = r.to; else runs.push({a, y: r.from, z: r.to}); } papers.innerHTML = runs.map(r => `<div data-age="${r.a}" style="top:${r.y}px;height:${Math.min(h, r.z) - r.y}px"></div>`).join('');
  const big = (k, y) => `<p class="fs-age" data-age="${age(k)}" style="top:${y}px">${realm(k)}</p>`; rail.innerHTML = papers.innerHTML + S.rows.map(r => `<p data-age="${age(r.k)}" style="top:${r.y + r.h / 2}px">${T.label(g0 + r.k)}</p>${r.band ? big(r.k, (r.gap + r.to) / 2) : ''}`).join('') + (realm(0) ? big(0, S.h + (phone ? 24 : 34)) : '');
  view.scrollTop = S.h + 62 - H; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden || el.closest('.ft-paper');
  // from step to step: who stays moves to his new place, the others appear
  if (moved && last !== null && !calm) { for (const b of body.querySelectorAll('.ft-p1')) { const a = was.get(b.dataset.n ?? '-1'), z = b.getBoundingClientRect(); b.animate(a ? [{transform: `translate(${a.x + a.width / 2 - z.x - z.width / 2}px,${a.y - z.y}px)`}, {transform: 'none'}] : [{opacity: 0}, {opacity: 0, offset: .5}, {opacity: 1}], {duration: 420, easing: 'ease'}); if (a) b.style.zIndex = 2; } for (const e of [body.firstChild, below]) e.animate([{opacity: 0}, {opacity: 0, offset: .6}, {opacity: 1}], 480); }
  if (moved && last !== null) { const b = at(n); if (b) { if (n < 0) b.tabIndex = -1; b.focus({preventScroll: true}); } } last = n;
}
return {kin, plan, stand, MOST, mount, show};
});
