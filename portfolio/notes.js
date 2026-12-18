// Marks the section being read in the contents list.
const links = new Map([...document.querySelectorAll('.contents a')].map(a => [a.hash.slice(1), a]));
const heads = [...links.keys()].map(id => document.getElementById(id));
const mark = () => {
  const now = heads.findLast(h => h.getBoundingClientRect().top < 160) ?? heads[0];
  const a = links.get(now.id);
  if (a.ariaCurrent) return;
  for (const l of links.values()) l.ariaCurrent = null;
  a.ariaCurrent = 'location';
  const nav = a.closest('nav'), r = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
  if (r.top < n.top || r.bottom > n.bottom) nav.scrollTop += r.top - n.top - n.height / 3;
};
addEventListener('scroll', mark, { passive: true });
mark();
