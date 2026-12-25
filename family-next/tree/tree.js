/* The family tree on the page. Needs layout.js and tree.css, nothing else (see README.md).
   FamilyTree.mount(el, {kin, people, onOpen(id)})   .view('default' | 'all' | 'circle')   .show(id): this person in the middle of the view, lit */
(() => {
'use strict';
const T = window.FamilyTreeLayout, R = document.documentElement, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])), bi = (ko, en) => `<span class="ko" lang="ko">${ko}</span><span class="en" lang="en">${en}</span>`, one = (ko, en) => ko === en ? ko : bi(ko, en);
const small = matchMedia('(max-width:760px)'), still = matchMedia('(prefers-reduced-motion:reduce)'), AGE = ['modern', 'colonial', 'late', 'early', 'goryeo', 'silla'], REALM = [null, null, ['조선', 'Joseon'], ['조선', 'Joseon'], ['고려', 'Goryeo'], ['신라', 'Silla']], NAMES = [['오늘', 'Today'], ['부모', 'Parents'], ['조부모', 'Grand\u00adparents'], ['증조', 'Gen. 3'], ['고조', 'Gen. 4']];
const MAX = 2.4, CLEAR = 11.5, NONE = 8;  // s: how wide the tree is, 1 = reading size; from S0 (as wide as the window) to 1 the rows open out, over 1 everything grows alike. Under CLEAR px a name is too small to read; under NONE px only the lines are drawn, with the names of the direct line on them
let el, M, at, bar, view, sheet, body, over, papers, rail, upper, disc, ask, svg, onOpen, now = 'default', D, L, s = 1, S0 = 1, ox = 0, oy = 0, lit = null, root = -1, flying = 0, nodes = [], paths = [], rowEl = new Map(), names = []; const made = {};

const railW = () => small.matches ? 48 : 98, room = () => view.clientWidth - railW() - 12;
// a name or the years, with the places where a narrow box breaks the line: "전주 이씨", "1392–1450"
const broken = (t, y) => (y ? t.replace(/–(?=\d)/, '–|').replace(/(\d년|^\d+–\|?\d+) (?=\S)/, '$1 |') : T.cut(t).map((w, i, a) => i && (t.includes(a[i - 1] + ' ') || w[0] === '(') ? ' |' + w : i ? '|' + w : w).join('')).split('|').map(esc).join('<br>');
function box(b) {  // one person: the husband's half of a box or the wife's
  if (b.n < 0) return `<span class="ft-b ft-end"><b>${esc(M.end.h)}</b>${M.end.d ? `<i>${bi(...M.end.d.map(esc))}</i>` : ''}</span>`; const p = M.P[b.n], y = M.told(b.n);
  return `<button type="button" tabindex="-1" class="ft-b ft-${p.s}${b.k ? ' ft-wife' : ''}${b.kind === 'sib' ? ' ft-sib' : ''}${M.main.has(b.n) ? ' ft-own' : ''}${p.k ? ' ft-king' : ''}${M.unsure.has(b.n) ? ' ft-q' : ''}${b.k && M.dash.has(b.n) ? ' ft-tie-q' : ''}${lit === b.n ? ' ft-on' : ''}" data-n="${b.n}"><b>${p.n ? bi(broken(p.h), esc(p.n).replace(' ', ' <br>')) : broken(p.h)}</b>${p.j ? `<small lang="ko-Hant">${esc(p.j)}</small>` : ''}${y ? `<i>${one(broken(y[0], 1), broken(y[1], 1))}</i>` : ''}</button>`;
}
function draw() {
  const W0 = Math.round(room()), key = now + W0; D = made[key] ||= T.layout(M, now, W0); S0 = Math.min(1, W0 / D.W1); L = D.at(1); const kinds = new Map(), paper = y => (L.rows.find(r => y < r.to) || L.rows[L.rows.length - 1]).g;  // a line has the colour of the paper it lies on
  L.lines.forEach((l, i) => { if (l.k === 'tie' && !l.root) return; const main = l.root || l.n < 0 || M.main.has(l.n) && M.main.has(l.f) && M.h(l.n) < 0, c = `ft-${l.root || l.n < 0 ? 'e' : l.s}${l.dash ? ' ft-q' : ''}`; const put = (g, q, j) => { const k = AGE[at[g] ?? 0] + '|' + c + (main && !q[4] ? ' ft-main' : ''); (kinds.get(k) || kinds.set(k, []).get(k)).push([i, j]); }; l.seg.forEach((q, j) => put(paper((q[1] + q[3]) / 2), q, j)); (l.thru || []).forEach((q, j) => put(l.g, q, -1 - j)); });
  paths = [...kinds].sort((a, b) => /main/.test(a[0]) - /main/.test(b[0])); const by = new Map(); L.boxes.forEach(b => (by.get(b.g) || by.set(b.g, []).get(b.g)).push(b));
  body.innerHTML = `<svg aria-hidden="true">${paths.map(([k]) => { const [a, c] = k.split('|'); return `<path data-age="${a}" class="${c}"/>`; }).join('')}</svg>${L.rows.map(r => `<div data-age="${AGE[at[r.g] ?? 0]}" data-g="${r.g}">${by.get(r.g).map(box).join('')}</div>`).join('')}`;
  svg = body.firstChild; nodes = [...body.querySelectorAll('.ft-b')]; const seat = new Map(nodes.map(e => [e.dataset.n === undefined ? -1 : +e.dataset.n, e])); nodes = L.boxes.map(b => seat.get(b.n)); rowEl = new Map([...body.querySelectorAll('div[data-g]')].map(e => [+e.dataset.g, e])); paths.forEach((p, i) => p[2] = svg.children[i]);
  over.innerHTML = [...M.main].filter(n => M.h(n) < 0).map(n => `<button type="button" tabindex="-1" class="ft-n ft-${M.P[n].s}" data-n="${n}" data-age="${AGE[at[M.P[n].g]]}">${esc(M.P[n].h)}</button>`).join(''); names = [...over.children];
  body.querySelector(`[data-n="${lit ?? M.roots[0]}"]`)?.setAttribute('tabindex', '0'); shape = '';
  const runs = []; for (const r of L.rows) { const a = AGE[at[r.g] ?? 0], e = runs[runs.length - 1]; if (e && e.a === a) e.to = r.g; else runs.push({a, from: r.g, to: r.g}); }
  papers.innerHTML = runs.map(r => `<div data-age="${r.a}" data-f="${r.from}" data-t="${r.to}"></div>`).join(''); rail.innerHTML = papers.innerHTML + L.rows.map(r => `<p data-g="${r.g}" data-age="${AGE[at[r.g] ?? 0]}">${label(r.g)}</p>`).join('');
}
const spot = n => L.boxes[D.ix.get(n)];
// the left edge: generation, years, kings; the paper of the ages behind it
function label(g) {
  const w = M.time(g), a = at[g], realm = REALM[a], rows = L.rows, i = rows.findIndex(r => r.g === g), edge = realm && [rows[i - 1], rows[i + 1]].some(o => !o || (REALM[at[o.g]] || [])[0] !== realm[0]), dash = (a, b) => a === b ? a : `${a}–${b}`, name = `<b>${NAMES[g] ? bi(...NAMES[g]) : bi(`${g}대조`, `Gen. ${g}`)}</b>`; if (small.matches) return name;
  return `${edge ? `<em>${bi(...realm)}</em>` : ''}${name}${w ? `<span>${dash(w.a, w.b)}</span>${w.kings ? `<span class="ft-reign">${bi(dash(w.kings[0].ko, w.kings[1].ko), dash(w.kings[0].en, w.kings[1].en))}</span>` : ''}` : ''}`;
}
let shape = '';
function place() {  // everything that depends on the size
  const u = S0 < 1 ? Math.max(0, Math.min(1, (s - S0) / (1 - S0))) : 1, z = Math.max(1, s), W = view.clientWidth, H = view.clientHeight, rw = railW(), full = u > .98; L = D.at(u > .999 ? 1 : u); const w = L.w * z, h = L.h * z;
  ox = Math.max(rw + 6, rw + (W - rw - w) / 2); oy = Math.max(0, H - h - 6); sheet.style.width = Math.max(W, ox + w + 6) + 'px'; sheet.style.height = Math.max(H, h + 6) + 'px'; body.style.transform = `translate(${ox}px,${oy}px)${z > 1 ? ` scale(${z})` : ''}`; rail.style.width = rw + 'px'; upper.style.width = W + 'px';
  const far = new Set(L.rows.filter(r => T.PX(r) < NONE).map(r => r.g)), kind = u + '|' + rw; if (kind !== shape) { shape = kind; el.classList.toggle('ft-full', full);
    for (const r of L.rows) { const e = rowEl.get(r.g), px = T.PX(r), c = `ft-z${r.k}${px < CLEAR ? far.has(r.g) ? ' ft-far ft-dim' : ' ft-dim' : ''}`; if (e.className !== c) e.className = c; }
    L.boxes.forEach((b, i) => { const st = nodes[i].style, q = b.q; st.transform = `translate(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px)${q < 1 ? ` scale(${q.toFixed(4)})` : ''}`; st.width = (b.w / q).toFixed(1) + 'px'; st.height = (b.h / q).toFixed(1) + 'px'; });
    for (const [, l, e] of paths) { let d = ''; for (const [i, j] of l) { const l = L.lines[i], q = j < 0 ? l.thru[-1 - j] : l.seg[j]; if (j < 0 && !far.has(l.g)) continue; if (q[0] !== q[2] || q[1] !== q[3]) d += `M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${q[2].toFixed(1)} ${q[3].toFixed(1)}`; } e.setAttribute('d', d); } }
  const Y = v => oy + v * z, byG = new Map(L.rows.map(r => [r.g, r])), first = L.rows[0].g; for (const d of sheet.querySelectorAll('.ft-rail div,.ft-papers div')) { const a = +d.dataset.f === first ? 0 : Y(byG.get(+d.dataset.f).from), b = d.dataset.t === '0' ? Math.max(H, h + 6) : Y(byG.get(+d.dataset.t).to); d.style.top = a + 'px'; d.style.height = b - a + 'px'; }
  let last = 1e9; for (const p of [...rail.querySelectorAll('p')].reverse()) { const r = byG.get(+p.dataset.g), tall = (r.to - r.from) * z, y = Y(r.y + r.h / 2), n = small.matches ? 1 : tall > 82 ? 4 : tall > 57 ? 3 : tall > 38 ? 2 : 1, ok = last - y >= 19 && y > 9; p.hidden = !ok; if (ok) { last = y + (n > 1 ? -n * 7 : 0); p.className = 'ft-l' + n; p.style.top = y + 'px'; } }
  for (const side of ['p', 'y']) { let last = 1e9; for (const b of names) { if (!b.classList.contains('ft-' + side)) continue; const n = +b.dataset.n, c = spot(n), y = Y(c.y + c.h / 2), ok = far.has(c.g) && last - y >= 19; b.hidden = !ok; if (ok) { last = y; b.style.top = y + 'px'; b.style.left = ox + (c.x + (side === 'p' ? c.w : 0)) * z + 'px'; } } }
  const off = (d, v) => bar.querySelector(`[data-do=${d}]`).setAttribute('aria-disabled', v); off('out', s <= S0 * 1.001); off('in', s >= MAX * .999); more();
}
// older generations: the button at the upper edge goes up by about one screen and keeps to the main lines; above them, and wherever the screen would be empty, to the nearest person
const more = () => { const top = view.scrollTop < 8; if (top && upper.contains(document.activeElement)) view.focus({preventScroll: true}); upper.hidden = top; };
const glide = (left, top) => view.scrollTo({left, top, behavior: still.matches ? 'auto' : 'smooth'});
function beside(top, trunk) {  // how far to the side the window should stand at this height
  const z = Math.max(1, s), W = view.clientWidth, H = view.clientHeight, c = middle()[0], now = view.scrollLeft; if (sheet.offsetWidth <= W + 2) return now;
  const X = b => ox + (b.x + b.w / 2) * z, seen = L.boxes.filter(b => { const y = oy + (b.y + b.h / 2) * z - top; return y > 0 && y < H; }), near = (l, f) => l.reduce((a, b) => !a || f(b) < f(a) ? b : a, null), to = b => X(b) - c, gap = b => Math.abs(to(b) - now);
  if (trunk) { const own = seen.filter(b => b.n < 0 || M.main.has(b.n) && M.h(b.n) < 0), g = near(own, b => Math.abs(oy + b.y * z - top - H / 2))?.g, l = own.filter(b => b.g === g); if (l.length && s > .98) return ox + D.mid * z - c; if (l.length > 1 && Math.abs(X(l[0]) - X(l[1])) < W - railW()) return (to(l[0]) + to(l[1])) / 2; if (l.length) return to(near(l, gap)); if (seen.length) return to(near(seen, b => gap(b) + 2 * Math.abs(oy + b.y * z - top - H / 2))); }
  return seen.length && !seen.some(b => { const x = X(b) - now, h = b.w * z / 2; return Math.min(W, x + h) - Math.max(railW(), x - h) > Math.min(60, h); }) ? to(near(seen, gap)) : now;
}

// The place that stays where it is while the size changes: the nearest person, and how far beside him
function hold(px, py) { const z = Math.max(1, s), X = (view.scrollLeft + px - ox) / z, Y = (view.scrollTop + py - oy) / z; let best = 0, d = 1e18; L.boxes.forEach((b, i) => { const v = Math.max(0, b.y - Y, Y - b.y - b.h) * 3 + Math.max(0, b.x - X, X - b.x - b.w); if (v < d) { d = v; best = i; } }); const b = L.boxes[best]; return {i: best, dx: (X - b.x - b.w / 2) / b.q, dy: (Y - b.y - b.h / 2) / b.q}; }
function set(z, a, px, py) { s = Math.max(S0, Math.min(MAX, z)); place(); const b = L.boxes[a.i], m = Math.max(1, s); view.scrollLeft = ox + (b.x + b.w / 2 + a.dx * b.q) * m - px; view.scrollTop = oy + (b.y + b.h / 2 + a.dy * b.q) * m - py; }
const zoom = (z, px, py, a = hold(px, py)) => set(z, a, px, py);
function fly(z, a, px, py, qx = px, qy = py) {  // to size z; the place a goes from px, py to qx, qy
  z = Math.max(S0, Math.min(MAX, z)); const s0 = s, t0 = performance.now(), id = ++flying; if (still.matches) return set(z, a, qx, qy);
  const step = t => { if (id !== flying) return; const k = Math.max(0, Math.min(1, (t - t0) / 520)), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2; set(s0 * (z / s0) ** e, a, px + (qx - px) * e, py + (qy - py) * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
const middle = () => [railW() + (view.clientWidth - railW()) / 2, view.clientHeight / 2];
const inside = (px, py) => { const m = small.matches ? 90 : 160; return [Math.max(railW() + m, Math.min(view.clientWidth - m, px)), Math.max(m, Math.min(view.clientHeight - m, py))]; };
function goTo(n, z = Math.max(s, 1), soft) { const i = D.ix.get(n); if (i === undefined) return; const a = {i, dx: 0, dy: 0}, [qx, qy] = middle(); if (!soft) return set(z, a, qx, qy); const b = L.boxes[i], m = Math.max(1, s); fly(z, a, ox + (b.x + b.w / 2) * m - view.scrollLeft, oy + (b.y + b.h / 2) * m - view.scrollTop, qx, qy); }
function fitted(soft) { if (!soft) { s = S0; place(); view.scrollLeft = 0; view.scrollTop = 1e7; return; } const i = D.ix.get(-1), b = L.boxes[i], m = Math.max(1, s), e = D.at(0).boxes[i], H = view.clientHeight; fly(S0, {i, dx: 0, dy: 0}, ox + (b.x + b.w / 2) * m - view.scrollLeft, oy + (b.y + b.h / 2) * m - view.scrollTop, railW() + 6 + e.x + e.w / 2, H - 6 - (D.at(0).h - e.y - e.h / 2)); }
function today() { goTo(-1, 1); view.scrollLeft = ox + D.mid - middle()[0]; view.scrollTop = 1e7; }  // the four grandparents in the middle, 박종우 at the foot
function light(n) { body.querySelectorAll('.ft-on').forEach(e => e.classList.remove('ft-on')); lit = n; const e = body.querySelector(`[data-n="${n}"]`); if (!e) return; e.classList.add('ft-on'); body.querySelector('[tabindex="0"]')?.setAttribute('tabindex', '-1'); e.setAttribute('tabindex', '0'); }

// the circle
const P2 = (C, r, a) => `${(C[0] + r * Math.cos(a)).toFixed(1)} ${(C[1] + r * Math.sin(a)).toFixed(1)}`;
function round() {
  const W = disc.clientWidth, H = disc.clientHeight, c = T.circle(M, root, W, H), C = c.C; ask.hidden = true; let shapes = '', text = '', dash = '';
  const cx = c.out[0], name = root < 0 ? M.end.h : M.P[root].h, y0 = root < 0 ? M.end.d : M.told(root), up = W > H;
  for (const o of c.out) { if (!o.k) continue; const p = M.P[o.n], big = o.a1 - o.a0 > Math.PI - .001 ? 1 : 0, d = `M${P2(C, o.r0, o.a0)}L${P2(C, o.r1, o.a0)}A${o.r1} ${o.r1} 0 ${big} 1 ${P2(C, o.r1, o.a1)}L${P2(C, o.r0, o.a1)}A${o.r0} ${o.r0} 0 ${big} 0 ${P2(C, o.r0, o.a0)}Z`;
    const y = M.told(o.n), w = o.say, rows = k => [...w.name.map(t => [t, w.px, 1.08]), ...(w.yr[k] || []).map(t => [t, w.py, 1.1])], put = k => { const l = rows(k), all = l.reduce((a, [, p, f]) => a + p * f, 0); let y = -all / 2; return l.map(([t, p, f]) => { y += p * f; return `<text y="${(y - .24 * p).toFixed(1)}" font-size="${p}">${esc(t)}</text>`; }).join(''); };
    shapes += `<path class="ft-w ft-c${o.tint}${o.k === 1 ? ' ft-c-own' : ''}${lit === o.n ? ' ft-on' : ''}" data-n="${o.n}" role="button" tabindex="${o.k === 1 && !text ? 0 : -1}" aria-label="${esc(p.h)}${y ? ', ' + esc(y[0]) : ''}" d="${d}"/>`; if (o.dash) dash += `<path class="ft-gap" d="M${P2(C, o.r0, o.t0)}A${o.r0} ${o.r0} 0 ${big} 1 ${P2(C, o.r0, o.t1)}"/><path class="ft-dash" d="M${P2(C, o.r0, o.t0)}A${o.r0} ${o.r0} 0 ${big} 1 ${P2(C, o.r0, o.t1)}"/>`;
    text += `<g class="${o.k === 1 ? 'ft-c-own' : ''}" transform="translate(${P2(C, (o.r0 + o.r1) / 2, (o.a0 + o.a1) / 2)}) rotate(${w.rot.toFixed(1)})">${w.yr.length ? `<g class="ko">${put(0)}</g><g class="en">${put(1)}</g>` : put(0)}</g>`; }
  const r = cx.r1, mid = up ? [C[0], C[1] - r * .36] : [C[0], C[1] + 5], half = up ? `M${P2(C, r, cx.a0)}A${r} ${r} 0 0 1 ${P2(C, r, cx.a1)}Z` : `M${P2(C, r, 0)}A${r} ${r} 0 1 1 ${P2(C, r, Math.PI)}A${r} ${r} 0 1 1 ${P2(C, r, 0)}Z`;
  disc.querySelector('svg')?.remove(); disc.insertAdjacentHTML('afterbegin', `<svg width="${W}" height="${H}"${root < 0 ? '' : ` class="ft-of-${M.P[root].s}"`} role="group" aria-label="원형 가계도">${shapes}<g aria-hidden="true">${dash}${text}</g><path class="ft-mid" d="${half}"${root < 0 ? '' : ` data-n="${root}" role="button" tabindex="-1" aria-label="${esc(name)}"`}/><g aria-hidden="true" class="ft-midname" transform="translate(${mid})"><text font-size="${up ? 20 : 15}"${y0 ? ' y="-10"' : ''}>${esc(name)}</text>${y0 ? `<text y="10" font-size="${up ? 14 : 11.5}" class="ko">${esc(y0[0])}</text><text y="10" font-size="${up ? 14 : 11.5}" class="en">${esc(y0[1])}</text>` : ''}</g></svg>`); bar.querySelector('[data-do=home]').hidden = root < 0; round.c = c;
}
function question(n, e) {  // two large buttons beside the person
  const p = M.P[n], y = M.told(n), W = disc.clientWidth, H = disc.clientHeight, o = round.c.out.find(o => o.n === n), a = (o.a0 + o.a1) / 2, r = (o.r0 + o.r1) / 2, x = o.k ? round.c.C[0] + r * Math.cos(a) : round.c.C[0], z = o.k ? round.c.C[1] + r * Math.sin(a) : round.c.C[1] - 40; light2(n);
  ask.innerHTML = `<p><b>${esc(p.h)}</b>${p.j ? ` <span lang="ko-Hant">${esc(p.j)}</span>` : ''}${y ? `<br>${one(esc(y[0]), esc(y[1]))}` : ''}</p><button type="button" data-ask="read">${bi('글 읽기', 'Read the article')}</button>${n !== root && (M.f(n) >= 0 || M.m(n) >= 0) ? `<button type="button" data-ask="mid">${bi('가운데로', 'Put in the middle')}</button>` : ''}`; ask.dataset.n = n; ask.hidden = false;
  const w = ask.offsetWidth, h = ask.offsetHeight, g = 26; ask.style.left = Math.max(6, Math.min(W - w - 6, x + g + w < W ? x + g : x - g - w)) + 'px'; ask.style.top = Math.max(6, Math.min(H - h - 6, z - h / 2)) + 'px'; ask.querySelector('button').focus({preventScroll: true});
}
const light2 = n => { lit = n; disc.querySelectorAll('.ft-on').forEach(e => e.classList.remove('ft-on')); disc.querySelector(`[data-n="${n}"]`)?.classList.add('ft-on'); };

function paint(first) {
  el.dataset.now = now; for (const b of bar.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === now); if (now === 'circle') return round(); bar.querySelector('[data-do=home]').hidden = true; draw(); if (first === 'keep') return;
  if (small.matches) today(); else fitted();
}
// on paper: one sheet, lying, with what the window shows: the newest generations at the foot, or the place come closer to
let printing = null;
function print(on) {
  if (on === !!printing) return; const c = middle(), a = now !== 'circle' && hold(...c), all = s <= S0 * 1.001, was = printing; printing = on ? {s, x: view.scrollLeft, y: view.scrollTop} : null; el.classList.toggle('ft-paper', on); if (now === 'circle') return round(); draw();
  if (!on) { s = was.s; place(); view.scrollLeft = was.x; view.scrollTop = was.y; } else if (all) fitted(); else set(s, a, ...middle());
}
const address = h => history.replaceState(history.state, '', h || location.pathname + location.search);
const open = n => { try { sessionStorage.treeAt = JSON.stringify({now, s, x: view.scrollLeft, y: view.scrollTop, lit: n, root}); } catch (e) {} onOpen(M.P[n].i); };
const api = {
  mount(where, o) {
    el = where; M = T.model(o.kin, o.people); at = []; M.P.forEach((p, n) => at[p.g] = o.kin.at[n]); at[0] = 0; onOpen = o.onOpen || (() => {}); el.classList.add('ftree');
    const v = (d, ko, en) => `<button type="button" data-view="${d}">${bi(ko, en)}</button>`, key = (cls, ko, en) => `<li class="${cls}">${bi(ko, en)}</li>`;
    el.innerHTML = `<div class="ft-tools"><div role="group" aria-label="보기">${v('default', '기본', 'Default')}${v('all', '전체', 'Everybody')}${v('circle', '원형', 'Circle')}</div><button type="button" data-do="home" hidden>${bi('처음으로', 'Back to 박종우')}</button><ul class="ft-key">${key('ft-k1', '기록에 있음', 'On record')}${key('ft-k2', '추정', 'Probable')}${key('ft-k3', '아버지 쪽', 'Father’s side')}${key('ft-k4', '어머니 쪽', 'Mother’s side')}</ul><div role="group" class="ft-zoom" aria-label="크기"><button type="button" data-do="in" aria-label="크게 Larger">+</button><button type="button" data-do="out" aria-label="작게 Smaller">−</button><button type="button" data-do="fit">${bi('맞춤', 'Fit')}</button></div></div>
<div class="ft-view" tabindex="-1"><div class="ft-sheet"><div class="ft-up" hidden><button type="button">↑ ${bi('더 오래된 조상', 'Older generations')}</button></div><div class="ft-papers"></div><div class="ft-rail"></div><div class="ft-body"></div><div class="ft-over"></div></div></div><div class="ft-disc"><div class="ft-ask" role="dialog" aria-label="고른 사람" hidden></div></div><div class="ft-foot" aria-hidden="true"><ul class="ft-key">${key('ft-k1', '기록에 있음', 'On record')}${key('ft-k2', '추정', 'Probable')}${key('ft-k3', '아버지 쪽', 'Father’s side')}${key('ft-k4', '어머니 쪽', 'Mother’s side')}</ul></div>`;
    [bar, view, disc] = el.children; sheet = view.firstChild; [upper, papers, rail, body, over] = sheet.children; ask = disc.firstChild;
    let was = null; try { if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') was = JSON.parse(sessionStorage.treeAt || 'null'); } catch (e) {}
    if (was) { now = was.now; lit = was.lit; root = was.root; paint('keep'); if (now !== 'circle') { s = was.s; place(); view.scrollLeft = was.x; view.scrollTop = was.y; } } else { read(); }
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.view) return api.view(b.dataset.view); const d = b.dataset.do, [px, py] = middle(); if (d === 'home') { root = -1; lit = null; round(); address('#view=circle'); return; } if (d === 'fit') return fitted(true);
      const z = d === 'in' ? (s < .98 ? 1 : s * 1.35) : s > 1.02 ? Math.max(1, s / 1.35) : S0; if (z === S0) return fitted(true); fly(z, hold(px, py), px, py); });
    let dragged = false, from = null, fingers = 0, rest; upper.firstChild.addEventListener('click', e => { e.stopPropagation(); if (dragged) return; const top = Math.max(0, view.scrollTop - view.clientHeight + 100); glide(beside(top, true), top); });
    view.addEventListener('scroll', () => { more(); clearTimeout(rest); rest = setTimeout(() => { if (fingers || from || printing) return; const x = beside(view.scrollTop); if (Math.abs(x - view.scrollLeft) > 1) glide(x, view.scrollTop); }, 180); }, {passive: true}); for (const t of ['touchstart', 'touchend', 'touchcancel']) view.addEventListener(t, e => { fingers = e.touches.length; }, {passive: true});
    // a name that can be read opens the article; anything too small, or an empty place, comes closer
    sheet.addEventListener('click', e => { if (dragged) return; const b = e.target.closest('button'); if (b && (b.classList.contains('ft-n') || !e.detail || !b.parentNode.classList.contains('ft-dim') || s >= 1)) return open(+b.dataset.n); if (s > .98) return; const r = view.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, a = b ? {i: D.ix.get(+b.dataset.n), dx: 0, dy: 0} : hold(px, py); fly(1, a, px, py, ...inside(px, py)); });
    view.addEventListener('pointerdown', e => { dragged = false; flying++; if (e.pointerType === 'mouse' && e.button === 0) from = [e.clientX, e.clientY, view.scrollLeft, view.scrollTop]; });
    addEventListener('pointermove', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (!dragged && Math.hypot(x, y) < 6) return; dragged = true; view.classList.add('ft-drag'); view.scrollLeft = from[2] - x; view.scrollTop = from[3] - y; }); addEventListener('pointerup', () => { from = null; view.classList.remove('ft-drag'); });
    // the wheel and two fingers on a touch pad move the tree, with shift to the side; pinching, or the wheel with ctrl, makes larger and smaller
    view.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { const r = view.getBoundingClientRect(); e.preventDefault(); flying++; zoom(s * Math.exp(-Math.max(-25, Math.min(25, e.deltaY * (e.deltaMode ? 8 : 1))) * .012), e.clientX - r.left, e.clientY - r.top); } else if (e.shiftKey && !e.deltaX) { e.preventDefault(); view.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1); } }, {passive: false});
    let two = null; const pair = t => { const r = view.getBoundingClientRect(); return [Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), (t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top]; };
    view.addEventListener('touchstart', e => { if (e.touches.length === 2) { flying++; const [d, x, y] = pair(e.touches); two = {d, s, a: hold(x, y)}; dragged = true; } }, {passive: true}); view.addEventListener('touchmove', e => { if (!two || e.touches.length !== 2) return; e.preventDefault(); const [d, x, y] = pair(e.touches); set(two.s * d / two.d, two.a, x, y); }, {passive: false}); view.addEventListener('touchend', () => two = null);
    // arrows go from person to person: up to the father, down to the child, left and right in the row; Enter opens
    el.addEventListener('keydown', e => { const k = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'u', ArrowDown: 'd'}[e.key], a = document.activeElement; if (e.key === 'Escape' && !ask.hidden) { ask.hidden = true; disc.querySelector('.ft-on')?.focus(); return; } if (now === 'circle' && (e.key === 'Enter' || e.key === ' ') && a.matches('path[data-n]')) { e.preventDefault(); return question(+a.dataset.n); } if (!k || a.dataset.n === undefined || ask.contains(a) || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); const n = +a.dataset.n; let to;
      const list = now === 'circle' ? round.c.out.map(o => ({n: o.n, g: o.k})) : L.boxes, me = list.findIndex(b => b.n === n); if (typeof k === 'number') { const b = list[me], row = list.filter(o => o.g === b.g); to = row[row.indexOf(b) + k]?.n; } else if (now === 'circle') { const o = round.c.out[me]; to = k === 'd' ? o.child : round.c.out.find(x => x.child === n)?.n; } else to = k === 'u' ? (M.f(n) >= 0 ? M.f(n) : M.h(n)) : M.up.has(n) ? (M.h(n) >= 0 ? M.nx[M.h(n)] : M.nx[n]) : M.f(n);
      if (to === undefined || to === null || to < 0 && now !== 'circle' || to < 0) return; if (now === 'circle') { const e = disc.querySelector(`[data-n="${to}"]`); a.setAttribute('tabindex', '-1'); e?.setAttribute('tabindex', '0'); e?.focus(); return; } const t = body.querySelector(`[data-n="${to}"]`); if (!t) return; a.setAttribute('tabindex', '-1'); t.setAttribute('tabindex', '0'); t.focus({preventScroll: true}); near(to); });
    const near = n => { const b = spot(n), z = Math.max(1, s), x = ox + b.x * z - view.scrollLeft, y = oy + b.y * z - view.scrollTop, dim = s < 1 && rowEl.get(b.g).classList.contains('ft-dim'); if (dim || x < railW() || x + b.w * z > view.clientWidth || y < 0 || y + b.h * z > view.clientHeight) goTo(n, dim ? 1 : s, true); };
    body.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) near(+e.target.dataset.n); });
    disc.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) { const n = +ask.dataset.n; if (b.dataset.ask === 'read') return open(n); root = n; lit = null; address('#view=circle&t=' + encodeURIComponent(M.P[n].i)); return round(); } const w = e.target.closest('path[data-n]'); if (w) return question(+w.dataset.n); if (!ask.contains(e.target)) { ask.hidden = true; light2(null); } });
    let w = innerWidth + 'x' + innerHeight; addEventListener('resize', () => { const n = innerWidth + 'x' + innerHeight; if (n === w || printing) return; w = n; if (now === 'circle') return round(); const c = middle(), a = hold(...c), all = s <= S0 * 1.001; draw(); if (all) fitted(); else set(s, a, ...middle()); });
    addEventListener('hashchange', read); addEventListener('beforeprint', () => print(true)); addEventListener('afterprint', () => print(false));
    return api;
  },
  view(v) { now = v; if (v !== 'circle') root = -1; lit = null; address(v === 'default' ? '' : '#view=' + v); paint(); },
  show(id) { const n = M.ix.get(id); if (n === undefined) return; if (now === 'circle') { root = n; return paint(); } if (!M.up.has(n)) now = 'all'; lit = n; paint('keep'); goTo(n, 1); }
};
function read() { const q = new URLSearchParams(location.hash.slice(1).replace(/\+/g, '%2B')), v = q.get('view'), t = q.get('t'); now = ['all', 'circle'].includes(v) ? v : 'default'; root = -1; lit = null; if (t && M.ix.has(t)) api.show(t); else paint(); }
window.FamilyTree = api;
})();
