// Marks the section being read in the contents list.
const links = new Map([...document.querySelectorAll('.contents a')].map(a => [a.hash.slice(1), a]));
const heads = [...links.keys()].map(id => document.getElementById(id));
const mark = () => {
  const now = heads.findLast(h => h.getBoundingClientRect().top < 90) ?? heads[0];
  const a = links.get(now.id);
  if (a.ariaCurrent) return;
  for (const l of links.values()) l.ariaCurrent = null;
  a.ariaCurrent = 'location';
  const nav = a.closest('nav'), r = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
  if (r.top < n.top || r.bottom > n.bottom) nav.scrollTop += r.top - n.top - n.height / 3;
};

// Proofs, derivations and solutions are folded. A link to something inside one opens it, and printing opens them all, then folds them again.
const reveal = hash => {
  const target = document.getElementById(hash.slice(1)), proof = target?.closest('details:not([open])');
  if (proof) { proof.open = true; target.scrollIntoView(); }
};
addEventListener('click', e => { const a = e.target.closest('a[href*="#"]'); if (a?.pathname === location.pathname) reveal(a.hash); });
addEventListener('hashchange', () => reveal(location.hash));
let folded = [];
addEventListener('beforeprint', () => { folded = [...document.querySelectorAll('.prose details:not([open])')]; for (const d of folded) d.open = true; });
addEventListener('afterprint', () => { for (const d of folded) d.open = false; });

// Reading progress, counted in words of text (formulas are left out). Folded text counts once you pass it.
const texts = [], prose = document.querySelector('.prose');
const walk = document.createTreeWalker(prose, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, n =>
  n.nodeType === 3 ? NodeFilter.FILTER_ACCEPT : n.matches('.katex, svg, .num') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP);
let total = 0;
while (walk.nextNode()) {
  const n = walk.currentNode.data.match(/[\p{L}\p{N}][\p{L}\p{N}.,’'–-]*/gu)?.length;
  if (!n) continue;
  const range = document.createRange();
  range.selectNodeContents(walk.currentNode);
  texts.push({ range, before: total, n, proof: walk.currentNode.parentElement.closest('summary') ? null : walk.currentNode.parentElement.closest('details') });
  total += n;
}
const bar = document.querySelector('.progress progress'), pct = document.getElementById('pct'), words = document.getElementById('words');
const rect = t => (t.proof && !t.proof.open ? t.proof : t.range).getBoundingClientRect();
const progress = () => {
  // The reading line slides from the top of the window to the bottom, so the ends read 0 and 100.
  const y = innerHeight * Math.min(1, Math.max(0, scrollY / (document.documentElement.scrollHeight - innerHeight)));
  let lo = 0, hi = texts.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (rect(texts[m]).top < y) lo = m + 1; else hi = m; }
  let read = 0;
  if (lo) {
    const t = texts[lo - 1], r = rect(t);
    read = t.before + Math.round(t.n * Math.min(1, (y - r.top) / r.height));
  }
  bar.value = 100 * read / total;
  pct.textContent = `${Math.floor(bar.value)}%`;
  words.textContent = `${read.toLocaleString('en-US')} / ${total.toLocaleString('en-US')} words`;
};
const top_ = document.querySelector('.top');
const update = () => { mark(); progress(); top_.hidden = scrollY < innerHeight; };
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
addEventListener('toggle', update, true);
reveal(location.hash);
update();
