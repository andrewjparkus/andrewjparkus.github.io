/* The family tree on the page: the bar, the simple tree (기본), and the door to the two other views (walk.js 전체, circle.js 원형). Needs layout.js, tree.css and those two (see README.md).
   FamilyTree.mount(el, {kin, people, rank, simple, faces, onOpen(id)})   .view('default' | 'all' | 'circle')   .show(id): this person in the middle of the view, lit */
(() => {
'use strict';
const T = window.FamilyTreeLayout, R = document.documentElement, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])), bi = (ko, en) => `<span class="ko" lang="ko">${ko}</span><span class="en" lang="en">${en}</span>`;
const small = matchMedia('(max-width:760px)'), still = matchMedia('(prefers-reduced-motion:reduce)'), AGE = ['modern', 'colonial', 'late', 'early', 'goryeo', 'silla'], REALM = [null, null, ['조선', 'Joseon'], ['조선', 'Joseon'], ['고려', 'Goryeo'], ['신라', 'Silla']], NAMES = [['오늘', 'Today'], ['부모', 'Parents'], ['조부모', 'Grand<i class="fs-cut">-<br></i>parents'], ['증조', 'Gen. 3'], ['고조', 'Gen. 4']];
let plan, el, M, L, at, bar, view, sheet, papers, rail, body, disc, walk, onOpen, now = 'default', root = -1, lit = null, ox = 0, oy = 0, today = 0, faces = new Map();

const railW = () => small.matches ? 45 : 98, realmOf = g => (REALM[at[g] ?? 0] || ['오늘'])[0];
// one person as 기본 shows him; b: {n, t, pic, above} from T.fit, x, y, w, h: his place, main: thick frame, u: dashed frame
function card(b) {
  const p = M.P[b.n], r = M.rank.get(b.n), by = b.pic && faces.get(b.n)[R.dataset.l === 'en' ? 2 : 1], st = `style="left:${b.x.toFixed(1)}px;top:${b.y.toFixed(1)}px;width:${b.w.toFixed(1)}px;height:${b.h.toFixed(1)}px"`, words = b.t.map(t => `<span class="fs-${t.c}" style="font-size:${t.px}px${t.tight ? ';letter-spacing:-.04em' : ''}">${t.c === 'j' ? `<span lang="ko-Hant">${esc(t.t)}</span>` : esc(t.t)}${t.j ? ` <small lang="ko-Hant">${esc(t.j)}</small>` : ''}</span>`).join('');
  return b.n < 0 ? `<span class="ft-p1 fs-me" ${st}>${words}</span>` : `<button type="button" tabindex="-1" class="ft-p1 fs-of-${p.s}${b.main ? ' fs-own' : ''}${r ? r.k === 'king' ? ' fs-king' : ' fs-star' : ''}${b.u ? ' fs-u' : ''}${b.pic ? b.above ? ' fs-pic fs-above' : ' fs-pic' : ''}${lit === b.n ? ' ft-on' : ''}" data-n="${b.n}" ${st}>${b.pic ? `<img src="pics/${b.pic}.webp" alt=""${by ? ` title="${esc(by)}"` : ''} width="45" height="60"><span>${words}</span>` : words}</button>`;
}
function draw() {  // the view 'default': only the direct lines and the ways to the kings and the important people; as wide as the window, scrolls up and down only
  const W = view.clientWidth, H = view.clientHeight, rw = railW(), m = small.matches ? 3 : 12; L = T.simple(M, plan, W - rw - m * 2, {en: R.dataset.l === 'en', phone: small.matches, age: realmOf, faces}); today = L.h > H ? L.rows.find(r => r.y - 8 >= L.h - H - (small.matches ? 10 : 14)).y - 8 : 0; const h = Math.max(L.h, today + H), dy = Math.max(0, H - L.h), by = new Map(), age = g => AGE[at[g] ?? 0]; ox = rw + m; oy = dy; el.classList.add('ft-full');
  L.boxes.forEach(b => (by.get(b.g) || by.set(b.g, []).get(b.g)).push(b)); const paper = y => (L.rows.find(r => y < r.to) || L.rows[L.rows.length - 1]).g, kinds = new Map();
  for (const l of L.lines) for (const q of l.seg) { const cuts = q[0] === q[2] ? L.rows.filter(r => r.to > Math.min(q[1], q[3]) && r.to < Math.max(q[1], q[3])).map(r => r.to) : [], ys = q[0] === q[2] ? [Math.min(q[1], q[3]), ...cuts, Math.max(q[1], q[3])] : [q[1], q[3]]; for (let i = 1; i < ys.length; i++) { const k = `${age(paper((ys[i - 1] + ys[i]) / 2))}|fs-${l.root || l.n < 0 ? 'e' : l.s}${l.main || l.root || l.n < 0 ? ' fs-main' : l.line ? ' fs-line' : ''}${l.dash ? ' fs-q' : ''}${l.king ? ' fs-gold' : ''}`; kinds.set(k, (kinds.get(k) || '') + `M${q[0].toFixed(1)} ${ys[i - 1].toFixed(1)}L${q[2].toFixed(1)} ${ys[i].toFixed(1)}`); } }
  body.innerHTML = `<svg aria-hidden="true">${[...kinds].sort((a, b) => /main/.test(a[0]) - /main/.test(b[0])).map(([k, d]) => { const [a, c] = k.split('|'); return `<path data-age="${a}" class="${c}" d="${d}"/>`; }).join('')}</svg>${L.rows.map(r => `<div data-age="${age(r.g)}" data-g="${r.g}">${by.get(r.g).map(card).join('')}</div>`).join('')}`;
  body.querySelector(`[data-n="${lit ?? M.roots[0]}"]`)?.setAttribute('tabindex', '0'); sheet.style.width = W + 'px'; sheet.style.height = h + 'px'; body.style.transform = `translate(${ox}px,${oy}px)`; rail.style.width = rw + 'px';
  const runs = []; for (const r of L.rows) { const a = age(r.g), e = runs[runs.length - 1]; if (e && e.a === a) e.z = r.to; else runs.push({a, y: r.from, z: r.to}); } papers.innerHTML = runs.map((r, i) => { const a = i ? r.y + dy : 0, b = i === runs.length - 1 ? h : r.z + dy; return `<div data-age="${r.a}" style="top:${a}px;height:${b - a}px"></div>`; }).join('');
  if (small.matches) papers.innerHTML += L.rows.map((r, i) => { const a = i ? r.from + dy : 0, b = i === L.rows.length - 1 ? h : r.to + dy; return r.g % 2 ? `<div class="fs-odd" data-age="${age(r.g)}" style="top:${a}px;height:${b - a}px"></div>` : ''; }).join('');  // on a phone a generation can stand in two steps: every second one has a darker paper, so that the two read as one row
  rail.innerHTML = papers.innerHTML + L.rows.map(r => { const y = (small.matches ? (r.from + r.to - (r.band || 0)) / 2 : r.y + r.h / 2) + dy; return `<p data-g="${r.g}" data-age="${age(r.g)}" style="top:${y}px">${api.label(r.g)}</p>${r.band ? `<p class="fs-age" data-age="${age(r.g)}" style="top:${(r.gap + r.to) / 2 + dy}px">${bi(...REALM[at[r.g]])}</p>` : ''}`; }).join(''); mark();
}
// the jumps beside the views: so far that a whole row stands under the bar with a little air (today: the same for 오늘, near the foot; the sheet is a little longer for it); the age the window shows is marked
const mark = () => { const k = T.era(L, view.scrollTop - oy, view.clientHeight, realmOf); for (const b of bar.querySelectorAll('[data-age-to]')) b.setAttribute('aria-current', b.dataset.ageTo === k); };

// the place that stays where it is while the size changes: the person nearest to the middle of the window
const middle = () => view.clientHeight / 2, glide = top => view.scrollTo({top, behavior: still.matches ? 'auto' : 'smooth'}), put = a => { const b = L.boxes[a.i]; view.scrollTop = oy + b.y + b.h / 2 + a.dy - middle(); };
function hold() { const X = railW() + (view.clientWidth - railW()) / 2 - ox, Y = view.scrollTop + middle() - oy, far = b => Math.max(0, b.y - Y, Y - b.y - b.h) * 3 + Math.max(0, b.x - X, X - b.x - b.w), i = L.boxes.reduce((a, b, i) => far(b) < far(L.boxes[a]) ? i : a, 0), b = L.boxes[i]; return {i, dy: Y - b.y - b.h / 2}; }
function goTo(n, soft) { const b = L.boxes[L.ix.get(n)]; if (b) soft ? glide(oy + b.y + b.h / 2 - middle()) : put({i: L.ix.get(n), dy: 0}); }

// the view 'circle' is tree/circle.js
function round() { const F = window.FamilyCircle; if (!round.own) { disc.classList.add('fc'); F.mount(disc, {M, T, rank: M.rank, open}); round.own = 1; } F.draw(root, lit); }
// the view 'all' is tree/walk.js: one person at the foot, his ancestors above him. Whom it shows stands in the address (#view=all&t=ID), so that the browser's back button steps back
function step() {
  const F = window.FamilyWalk, id = new URLSearchParams(location.hash.slice(1).replace(/\+/g, '%2B')).get('t'); if (!step.own) { F.mount(walk, {M, T, rank: M.rank, faces, open, go: id => { history.pushState(null, '', '#view=all' + (id ? '&t=' + encodeURIComponent(id) : '')); read(); }}); step.own = 1; }
  F.show(M.ix.has(id) ? id : null);
}
function paint(first) {
  el.dataset.now = now; for (const b of bar.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === now); el.classList.toggle('ft-walks', now === 'all');
  if (now === 'circle') return round(); if (now === 'all') return step(); draw(); if (first !== 'keep') view.scrollTop = L.h - view.clientHeight;
}
// on paper: one sheet, lying, with what the window shows
let printing = null;
function print(on) {
  if (on === !!printing) return; const a = now === 'default' && hold(), was = printing; printing = on ? {y: view.scrollTop} : null; el.classList.toggle('ft-paper', on);
  if (now === 'circle') return round(); if (now === 'all') return step(); draw(); if (on) put(a); else view.scrollTop = was.y;
}
const address = h => history.replaceState(history.state, '', h || location.pathname + location.search);
const open = n => { try { sessionStorage.treeAt = JSON.stringify({now, y: view.scrollTop, lit: n, root}); } catch (e) {} onOpen(M.P[n].i); };
const api = {
  mount(where, o) {
    el = where; M = T.model(o.kin, o.people); plan = o.simple; faces = new Map(Object.entries(o.faces || {}).filter(([i]) => M.ix.has(i)).map(([i, f]) => [M.ix.get(i), f])); M.rank = new Map(Object.entries(o.rank || {}).filter(([i]) => M.ix.has(i)).map(([i, v]) => [M.ix.get(i), v])); at = []; M.P.forEach((p, n) => at[p.g] = o.kin.at[n]); at[0] = 0; onOpen = o.onOpen || (() => {}); el.classList.add('ftree');
    const v = (d, ko, en) => `<button type="button" data-view="${d}">${bi(ko, en)}</button>`, key = (cls, ko, en) => `<li class="${cls}">${bi(ko, en)}</li>`;
    const keys = `<ul class="ft-key">${key('ft-k1', '기록에 있음', 'On record')}${key('ft-k2', '추정', 'Probable')}${key('ft-k5', '왕', 'King')}${key('ft-k6', '주요 인물', 'Notable')}${key('ft-k3', '아버지 쪽', 'Father’s side')}${key('ft-k4', '어머니 쪽', 'Mother’s side')}</ul>`;
    el.innerHTML = `<div class="ft-tools"><div role="group" aria-label="보기">${v('default', '기본', 'Default')}${v('all', '전체', 'Everybody')}${v('circle', '원형', 'Circle')}</div><div role="group" class="fs-jump" aria-label="시대로 가기">${[['오늘', 'Today'], ['조선', 'Joseon'], ['고려', 'Goryeo'], ['신라', 'Silla']].map(([k, e]) => `<button type="button" data-age-to="${k}">${bi(k, e)}</button>`).join('')}</div>${keys}</div>
<div class="ft-view" tabindex="-1"><div class="ft-sheet"><div class="ft-papers"></div><div class="ft-rail"></div><div class="ft-body"></div></div></div><div class="ft-disc"></div><div class="ft-walk"></div><div class="ft-foot" aria-hidden="true">${keys}</div>`;
    [bar, view, disc, walk] = el.children; sheet = view.firstChild; [papers, rail, body] = sheet.children;
    let was = null; try { if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') was = JSON.parse(sessionStorage.treeAt || 'null'); } catch (e) {}
    if (was) { ({now, lit, root} = was); paint('keep'); if (now === 'default') view.scrollTop = was.y; } else read();
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.view) api.view(b.dataset.view); else if (b) glide(b.dataset.ageTo in L.land ? oy + L.land[b.dataset.ageTo] - 12 : today); });
    let from = null, dragged = false; view.addEventListener('scroll', mark, {passive: true}); sheet.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !dragged) open(+b.dataset.n); });
    view.addEventListener('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse' && e.button === 0) from = [e.clientX, e.clientY, view.scrollTop]; });
    addEventListener('pointermove', e => { if (!from) return; const y = e.clientY - from[1]; if (!dragged && Math.hypot(e.clientX - from[0], y) < 6) return; dragged = true; view.classList.add('ft-drag'); view.scrollTop = from[2] - y; }); addEventListener('pointerup', () => { from = null; view.classList.remove('ft-drag'); });
    // arrows go from person to person: up to the father, down to the child, left and right in the row; Enter opens
    body.addEventListener('keydown', e => { const k = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: 'u', ArrowDown: 'd'}[e.key], a = document.activeElement; if (!k || a.dataset.n === undefined || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault();
      const b = L.boxes[L.ix.get(+a.dataset.n)], row = L.boxes.filter(o => o.g === b.g), to = k === 'u' ? b.up[0] : k === 'd' ? b.c : row[row.indexOf(b) + k]?.n, t = body.querySelector(`[data-n="${to}"]`); if (!t) return; a.setAttribute('tabindex', '-1'); t.setAttribute('tabindex', '0'); t.focus({preventScroll: true}); near(to); });
    const near = n => { const b = L.boxes[L.ix.get(n)], y = oy + b.y - view.scrollTop; if (y < 0 || y + b.h > view.clientHeight) goTo(n, true); };
    body.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) near(+e.target.dataset.n); });
    const again = () => { if (now === 'circle') return round(); if (now === 'all') return step(); const a = hold(); draw(); put(a); };
    let w = innerWidth + 'x' + innerHeight; addEventListener('resize', () => { const n = innerWidth + 'x' + innerHeight; if (n === w || printing) return; w = n; again(); });
    new MutationObserver(() => { if (now !== 'circle') again(); }).observe(R, {attributeFilter: ['data-l']}); addEventListener('hashchange', read); addEventListener('beforeprint', () => print(true)); addEventListener('afterprint', () => print(false));
    return api;
  },
  view(v) { now = v; if (v !== 'circle') root = -1; lit = null; address(v === 'default' ? '' : '#view=' + v); paint(); },
  show(id) { const n = M.ix.get(id); if (n === undefined) return; if (now === 'circle') { root = n; return paint(); } if (now === 'default' && !plan.p.some(p => p.n === n)) now = 'all'; lit = n; paint('keep'); if (now === 'default') goTo(n); },  // who is not in the simple tree stands in 전체
  // for the other views: one box and its words, so that nobody writes a second one. box({n, x, y, w, h, t, pic, above, main, u}); fit(n, width, {pic: false}) gives {t, h, w, pic, above}
  box: card, fit: (n, w, o = {}) => T.fit(M, n, w, {en: R.dataset.l === 'en', phone: small.matches, ...o, pic: o.pic === false ? '' : faces.get(n)?.[0]}),
  // the left edge: the name of a generation, the colours of its paper (data-age) and the name of its age or null
  label: g => `<b>${NAMES[g] ? bi(...NAMES[g]) : bi(`${g}대조`, `Gen. ${g}`)}</b>`, age: g => AGE[at[g] ?? 0], realm: g => REALM[at[g] ?? 0] && bi(...REALM[at[g] ?? 0])
};
function read() { const q = new URLSearchParams(location.hash.slice(1).replace(/\+/g, '%2B')), v = q.get('view'), t = q.get('t'); now = ['all', 'circle'].includes(v) ? v : 'default'; root = -1; lit = null; if (t && M.ix.has(t)) api.show(t); else paint(); }
window.FamilyTree = api;
})();
