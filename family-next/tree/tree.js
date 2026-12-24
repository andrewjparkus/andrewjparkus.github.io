/* The family tree on the page. Needs layout.js and tree.css, nothing else (see README.md).
   FamilyTree.mount(el, {kin, people, onOpen(id, box)})   .show(id): the road from a person down to the two parents   .ancestors()   .openAll()   .reset() */
(() => {
'use strict';
const T = window.FamilyTreeLayout, R = document.documentElement, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])), bi = (ko, en) => `<span class="ko" lang="ko">${ko}</span><span class="en" lang="en">${en}</span>`;
const small = matchMedia('(max-width:760px)'), still = matchMedia('(prefers-reduced-motion:reduce)'), AGE = ['modern', 'colonial', 'late', 'early', 'goryeo', 'silla'], REALM = [null, null, ['조선', 'Joseon'], ['조선', 'Joseon'], ['고려', 'Goryeo'], ['신라', 'Silla']], NAMES = [null, ['부모', 'Parents'], ['조부모', 'Grand&shy;parents'], ['증조', 'Gen. 3'], ['고조', 'Gen. 4']];
let el, M, A, at, view, sheet, bar, foot, onOpen, open, wide = false, road = null, L, Z, ox = 0, oy = 0, marked = null, dragged = false, told = false;
const panel = () => !small.matches && R.classList.contains('has-person') ? 27 * parseFloat(getComputedStyle(R).fontSize) : 0;
// how wide a line of a box is, in the letters that are really there
const pen = document.createElement('canvas').getContext('2d'), room = (s, px = 16, tight = small.matches ? -.05 : -.02) => { pen.font = `${px}px ${getComputedStyle(el).fontFamily}`; return pen.measureText(s).width + s.length * tight * px; };

// the third line of a box: the years of the dead; for older people without years the office. Nothing for the living
function third(n, w) {
  const p = M.P[n], d = M.years(n); if (d) { if (M.alive(n)) return ['', '']; return [`<i>${bi(esc(d[0]).replace('년', '<wbr>년'), esc(d[1]))}</i>`, room(d[0]) > w ? p.h.length > 5 ? ' ft-tight' : /무렵/.test(d[0]) ? ' ft-two ft-about' : ' ft-two' : '']; }
  if (p.t === undefined || at[p.g] < 2) return ['', '']; const [ko, en] = A.ti[p.t].map(s => s.replace(/\(.*?\)/g, '').split(/[;,]/)[0].trim()), len = room(en); if (!ko || !en || room(ko) > w || len > 1.7 * w || en.split(/\s/).some(x => room(x) > w)) return ['', ''];  // both languages or neither: the card has the whole of it
  return [`<i>${bi(esc(ko), esc(en))}</i>`, len > .92 * w ? ' ft-two-en' : ''];
}
function box(b) {
  const pos = `left:${ox + b.x}px;top:${oy + b.y}px`; if (b.n < 0) return `<span class="ft-b ft-end" style="${pos}"><b>${esc(M.end.h)}</b></span>`;
  const p = M.P[b.n], up = M.up.has(b.n), wide = p.j && room(p.j, 16) > b.w - 6, kind = up ? (M.h(b.n) >= 0 ? 'wife' : 'man') : M.w(b.n).length ? 'mate' : 'sib', [t, two] = third(b.n, b.w - 5);
  return `<button type="button" class="ft-b ft-${p.s} ft-${kind}${M.main.has(b.n) ? ' ft-own' : ''}${p.k ? ' ft-king' : ''}${M.unsure.has(b.n) ? ' ft-q' : ''}${p.h.length > 5 ? ' ft-long' : ''}${p.n && room(p.n, 18) > b.w - 6 ? ' ft-long-en' : ''}${two}${/[sc]/.test(p.f || '') || M.pictured.has(b.n) ? ' ft-has' : ''}${marked === b.n ? ' ft-on' : ''}" data-n="${b.n}" style="${pos}"><b>${p.n ? bi(esc(p.h), esc(p.n)) : esc(p.h)}</b>${p.j && !(wide && t) ? `<small${wide ? ' class="ft-wrap"' : ''} lang="ko-Hant">${esc(p.j)}</small>` : ''}${t}</button>`;
}
function tab(t) {
  const n = small.matches ? t.people : t.people.toLocaleString('en'), g = t.up, word = t.kin === 'f' ? bi(`친정 <span class="ft-sr">${g}대, </span>${n}명`, `Family <span class="ft-sr">${g} generations, </span>${n}`) : t.kin === 's' ? bi(`형제 ${t.sibs}명`, `Siblings ${t.sibs}`) : bi(`생가 <span class="ft-sr">${g}대, </span>${n}명`, `Birth family <span class="ft-sr">${g} generations, </span>${n}`);
  return `<button type="button" class="ft-t ft-${M.P[t.n].s}${t.open ? ' ft-open' : ''}${t.stub ? ' ft-stub' : ''}${!t.open && t.people > 999 ? ' ft-long' : ''}" data-k="${t.key}" aria-expanded="${t.open}" style="left:${ox + t.x}px;top:${oy + t.y}px"><span class="ft-sr">${esc(M.P[t.n].h)} </span>${t.open ? bi('접기', 'Close') : word}</button>`;
}
// the left edge: dynasty (where it begins and where it ends), generation, years, kings
function label(r, shown) {
  const g = r.g, w = M.time(g, shown), a = at[g], rows = L.rows, i = rows.indexOf(r), realm = REALM[a], next = [rows[i - 1], rows[i + 1]].some(o => !o || (REALM[at[o.g]] || [])[0] !== (realm || [])[0]), dash = (a, b) => a === b ? a : `${a}–<wbr>${b}`; if (!g) return '';
  return `${realm && next ? `<em>${bi(...realm)}</em>` : ''}<b>${NAMES[g] ? bi(...NAMES[g]) : bi(`${g}대조`, `Gen. ${g}`)}</b>${w ? `<span>${bi(`${dash(w.a, w.b)}${w.about ? ' 무렵' : ''}`, `${w.about ? 'c. ' : ''}${dash(w.a, w.b)}`)}</span>${w.kings ? `<span${w.kings.some(k => k.en.length > 7) ? ' class="ft-wide"' : w.kings.some(k => k.en.length > 6) ? ' class="ft-near"' : ''}>${bi(dash(w.kings[0].ko, w.kings[1].ko), dash(w.kings[0].en, w.kings[1].en))}</span>` : ''}` : ''}`;
}
function paint(W) {  // everything on the sheet, in reading order; every generation on the paper of its age
  const H = parseFloat(sheet.style.height) || 0, far = W * .9, last = L.rows[L.rows.length - 1], shown = L.boxes.map(b => b.n), age = r => AGE[at[r.g] ?? 0], row = new Map(L.rows.map(r => [r.g, r])), d = new Map(), hit = [];
  const add = (r, c, s) => { const m = d.get(age(r)) || d.set(age(r), {}).get(age(r)); m[c] = (m[c] || '') + s; };
  for (const l of L.lines) { const c = `ft-${l.n < 0 || l.k === 'tie' && M.roots.includes(l.n) ? 'e' : M.P[l.n].s}${l.dash ? ' ft-q' : ''}`, low = row.get(l.g); let q = l.g; while (q < l.gp - 1 && at[q] === at[q + 1]) q++; const cut = l.gp > l.g && at[q] !== at[q + 1] ? row.get(q).from : null;  // where the paper changes the line changes its colour
    for (const [x, y, x2, y2] of l.seg) if (cut !== null && x === x2 && y < cut && y2 > cut) { add(row.get(l.gp), c, `M${x} ${y}V${cut}`); add(low, c, `M${x} ${cut}V${y2}`); } else add(low, c, `M${x} ${y}L${x2} ${y2}`);
    if (l.k === 'child' && l.f >= 0 && Math.abs(l.px - l.kx) > far) { const s = Math.sign(l.kx - l.px), v = (x, s) => `M${x} ${l.yb - 4}l${5 * s} 4l${-5 * s} 4`; add(low, c.replace(' ft-q', ''), v(l.px + 16 * s, s) + v(l.kx - 16 * s, -s)); hit.push(`<path class="ft-far" data-a="${l.f}" data-b="${l.n}" d="M${l.px} ${l.yb}H${l.kx}"/>`); } }
  const papers = L.rows.map((r, i) => ({a: age(r), y: i ? oy + r.from : 0, to: r === last ? Math.max(H, oy + L.h) : oy + r.to})), runs = papers.reduce((o, p) => { const e = o[o.length - 1]; if (e && e.a === p.a) e.to = p.to; else o.push({...p}); return o; }, []);
  const people = [...L.tabs, ...L.boxes].sort((a, b) => b.g - a.g || a.x - b.x || (a.key ? -1 : 1)), cell = L.rows.map((r, i) => `<div data-age="${age(r)}" style="top:${papers[i].y}px;height:${papers[i].to - papers[i].y}px"><p style="height:${r.to - r.from}px;${i ? '' : `margin-top:${oy}px`}">${label(r, shown)}</p></div>`); let k = 0;
  return `<div class="ft-rail">${cell.join('')}</div>${runs.map(p => `<div class="ft-paper" data-age="${p.a}" style="top:${p.y}px;height:${p.to - p.y}px"></div>`).join('')}<svg width="${L.w}" height="${L.h}" style="left:${ox}px;top:${oy}px" aria-hidden="true">${[...d].map(([a, m]) => `<g data-age="${a}">${Object.entries(m).map(([c, p]) => `<path class="${c}" d="${p}"/>`).join('')}</g>`).join('')}${hit.join('')}</svg>${L.rows.map(r => { const from = k; while (k < people.length && people[k].g === r.g) k++; return `<div data-age="${age(r)}">${people.slice(from, k).map(o => o.key ? tab(o) : box(o)).join('')}</div>`; }).join('')}`;
}
// Draw the present state. keep: the person who stays where he is on the screen
function draw(keep) {
  const was = L && new Map(L.boxes.map(b => [b.n, [ox + b.x - view.scrollLeft, oy + b.y - view.scrollTop]])), W = view.clientWidth, H = view.clientHeight; Z = small.matches ? T.phone(W) : T.DESK;
  L = T.layout(M, open, {size: Z, ...(road === null ? {} : {road})}); const k = keep != null && was && was.get(keep), b = k && spot(keep);
  ox = Math.max(Z.rail, Z.rail + (W - panel() - Z.rail - L.w) / 2, b ? k[0] - b.x : 0); oy = Math.max(0, H - L.h, b ? k[1] - b.y : 0); const sl = b ? ox + b.x - k[0] : 0, st = b ? oy + b.y - k[1] : 0;
  view.style.cssText = `--bw:${Z.bw}px;--bh:${Z.bh}px;--tab:${Z.tab}px;--rail:${Z.rail}px`; sheet.style.cssText = `width:${Math.max(ox + L.w, sl + W, W) + panel()}px;height:${Math.max(oy + L.h, st + H)}px`; sheet.innerHTML = paint(W); view.scrollLeft = sl; view.scrollTop = st;
  const now = road !== null ? 'road' : same(open, M.all) ? 'all' : same(open, M.anc) ? 'ancestors' : same(open, M.first) ? 'first' : ''; el.dataset.now = now; for (const b of bar.children) if (b.dataset.do !== 'back') b.setAttribute('aria-pressed', b.dataset.do === now);
  foot.classList.toggle('ft-tell', !told && L.w > 3 * W);
  if (was && b && !still.matches && L.boxes.length < 500) for (const e of sheet.querySelectorAll('.ft-b[data-n]')) { const o = was.get(+e.dataset.n), x = parseFloat(e.style.left) - sl, y = parseFloat(e.style.top) - st; if (!o) e.animate([{opacity: 0}, {opacity: 1}], 260); else if (o[0] !== x || o[1] !== y) e.animate([{transform: `translate(${o[0] - x}px,${o[1] - y}px)`}, {transform: 'none'}], {duration: 260, easing: 'ease-out'}); }
}
const same = (a, b) => a.size === b.size && [...a].every(k => b.has(k)), spot = n => L.boxes.find(b => b.n === n), node = n => sheet.querySelector(`.ft-b[data-n="${n}"]`), go = (x, y, soft) => view.scrollTo({left: x, top: y, behavior: soft && !still.matches ? 'smooth' : 'instant'});
const reveal = (list, soft) => { const [x, y] = T.reveal(L, Z, {x: view.scrollLeft, y: view.scrollTop, W: view.clientWidth - panel(), H: view.clientHeight, ox, oy}, list); if (x !== view.scrollLeft || y !== view.scrollTop) go(x, y, soft); };
const centre = (n, soft) => { const b = spot(n); go(ox + b.x + b.w / 2 - (view.clientWidth - panel() + Z.rail) / 2, oy + b.y - (view.clientHeight - b.h) / 2, soft); };
const state = (set, w) => { road = null; open = set; wide = w; const n = M.roots[0]; draw(n); go(T.home(L, Z, view.clientWidth - panel(), ox), 1e7); reveal([M.f(n)]); };
function press(key) {
  const n = +key.slice(1), shut = open.has(key) && !(key[0] === 's' && M.b(n) >= 0 && open.has('b' + n)); let o = open; if (!shut && open.has(key)) { o = new Set(open); o.delete(key); } open = T.toggle(M, o, key, small.matches && !wide);
  draw(n); (sheet.querySelector(`[data-k="${key}"]`) || node(n)?.previousElementSibling)?.focus({preventScroll: true}); if (shut) return;
  const f = key[0] === 'f' ? M.f(n) : key[0] === 'b' ? M.b(n) : -1; reveal(f >= 0 ? [n, f, ...(small.matches ? M.w(f).slice(0, 1) : M.w(f))] : [n], true);
}
const api = {
  mount(where, o) {
    el = where; A = o.people; M = T.model(o.kin, A); M.unsure = new Set(o.kin.u); M.pictured = new Set((o.pictured || []).map(i => M.ix.get(i))); at = []; M.P.forEach((p, n) => at[p.g] = o.kin.at[n]); at[0] = 0; onOpen = o.onOpen || (() => {}); open = M.first;
    const b = (d, ko, en) => `<button type="button" data-do="${d}">${bi(ko, en)}</button>`, key = (cls, ko, en) => `<li class="${cls}">${bi(ko, en)}</li>`; el.classList.add('ftree');
    el.innerHTML = `<div class="ft-tools">${b('first', '처음으로', 'First view')}${b('back', '가계도로', 'Back to the tree')}${b('ancestors', '조상 모두', 'All ancestors')}${b('all', '형제까지 모두', 'Everybody')}</div><div class="ft-view" tabindex="0" role="region" aria-label="가계도"><div class="ft-sheet"></div></div><div class="ft-foot"><ul>${key('ft-k1', '기록에 있음', 'On record')}${key('ft-k2', '덜 확실함', 'Less certain')}${key('ft-k3', '덜 확실한 사람', 'Uncertain person')}${key('ft-k4', '문서·사진·이야기', 'Documents, pictures, stories')}</ul><p role="status">${bi('<span class="ft-mouse">끌거나 화살표 키로 움직인다. Shift를 누르고 굴리면 옆으로 간다.</span><span class="ft-hand">손가락으로 밀어서 움직인다.</span>', '<span class="ft-mouse">Drag, or use the arrow keys. Shift and the wheel move sideways.</span><span class="ft-hand">Move it with a finger.</span>')}</p></div>`;
    [bar, view, foot] = el.children; sheet = view.firstChild; draw(); go(T.home(L, Z, view.clientWidth, ox), 1e7); const again = () => { const b = L.boxes.find(b => b.n >= 0 && oy + b.y >= view.scrollTop && ox + b.x >= view.scrollLeft); draw(b && b.n); }; document.fonts?.ready.then(again); document.fonts?.addEventListener('loadingdone', again);  // once more when the letters are there: their width decides what fits
    bar.addEventListener('click', e => { const d = e.target.closest('[data-do]')?.dataset.do; if (d === 'first') api.reset(); if (d === 'ancestors') api.ancestors(); if (d === 'all') api.openAll(); if (d === 'back') { const n = road; road = null; wide = false; open = T.openTo(M, M.first, n, small.matches); draw(n); reveal([n]); } });
    sheet.addEventListener('click', e => { if (dragged) return; const b = e.target.closest('button,.ft-far'); if (!b) return; if (b.dataset.k) return press(b.dataset.k); if (b.dataset.n) return onOpen(M.P[+b.dataset.n].i, b);
      const x = e.clientX - view.getBoundingClientRect().left + view.scrollLeft - ox, [p, q] = [+b.dataset.a, +b.dataset.b], way = Math.abs(spot(p).x - x) > Math.abs(spot(q).x - x) ? p : q; centre(way); node(way).animate([{outline: '3px solid currentColor', outlineOffset: '1px'}, {outline: '3px solid transparent', outlineOffset: '9px'}], 1400); });  // a line that leaves the window: a tap on it goes to its other end
    // with a mouse the paper is dragged; fingers and wheels scroll it as they do everywhere
    let from = null; const moved = () => { if (foot.classList.contains('ft-tell')) { told = true; foot.classList.remove('ft-tell'); } }; view.addEventListener('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse' && e.button === 0) from = [e.clientX, e.clientY, view.scrollLeft, view.scrollTop]; });
    addEventListener('pointermove', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (!dragged && Math.hypot(x, y) < 6) return; dragged = true; moved(); view.classList.add('ft-drag'); view.scrollLeft = from[2] - x; view.scrollTop = from[3] - y; });
    addEventListener('pointerup', () => { from = null; view.classList.remove('ft-drag'); }); view.addEventListener('touchmove', moved, {passive: true});
    view.addEventListener('wheel', e => { moved(); if (e.shiftKey && !e.deltaX) { view.scrollLeft += e.deltaY; e.preventDefault(); } }, {passive: false});
    document.addEventListener('keydown', e => { const s = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key], a = document.activeElement; if (!s || e.altKey || e.ctrlKey || e.metaKey || !(a === document.body || el.contains(a))) return; e.preventDefault(); moved(); view.scrollBy({left: s[0] * 2 * Z.bw, top: s[1] * 2 * Z.bh, behavior: still.matches ? 'instant' : 'smooth'}); });
    document.addEventListener('person', e => { sheet.querySelector('.ft-on')?.classList.remove('ft-on'); const id = e.detail.id, n = id === null ? null : M.ix.get(id); marked = n ?? null; if (n == null) return; if (n === road) return api.show(id); node(n)?.classList.add('ft-on'); sheet.style.width = Math.max(ox + L.w, view.clientWidth) + panel() + 'px'; reveal([n], true); });
    let w = innerWidth; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; const m = L.boxes.find(b => b.n >= 0 && ox + b.x >= view.scrollLeft + Z.rail && oy + b.y >= view.scrollTop); draw(m && m.n); });
    addEventListener('beforeprint', print); addEventListener('afterprint', () => el.querySelector('.ft-print')?.remove());
    return api;
  },
  show(id) { const n = M.ix.get(id); if (n === undefined) return; road = marked = n; draw(); const b = spot(n); go(ox + b.x + b.w / 2 - (view.clientWidth - panel() + Z.rail) / 2, oy + b.y - Z.tab - 24); },
  ancestors() { state(M.anc, true); }, openAll() { state(M.all, true); }, reset() { state(M.first, false); }
};
// on paper: the first view (or the road that is open) on two sheets, cut between two generations
function print() {
  const keep = [L, Z, ox, oy, sheet.style.height]; Z = {...T.phone(390), line: 14}; L = T.layout(M, M.first, {size: Z, ...(road === null ? {} : {road})}); ox = Z.rail; oy = 0; sheet.style.height = '0'; const html = paint(1e9), side = 950;
  let z = Math.min(1, 700 / (ox + L.w), 2 * side / L.h), mid = L.h; if (L.h * z > side) for (;; z *= .98) { mid = L.rows.find(r => r.to * z > side)?.from ?? L.h; if ((L.h - mid) * z <= side) break; }
  const page = (a, b) => `<div class="ft-page" style="height:${(b - a) * z}px"><div class="ft-sheet" style="zoom:${z};width:${ox + L.w}px;height:${L.h}px;margin-top:${-a}px">${html}</div></div>`, p = document.createElement('div'); p.className = 'ft-print'; p.style.cssText = `--bw:${Z.bw}px;--bh:${Z.bh}px;--tab:${Z.tab}px;--rail:${Z.rail}px`;
  p.innerHTML = page(0, mid) + (mid < L.h ? page(mid, L.h) : ''); el.append(p); [L, Z, ox, oy, sheet.style.height] = keep;
}
window.FamilyTree = api;
})();
