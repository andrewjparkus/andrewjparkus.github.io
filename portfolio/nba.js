// Save one award table as a PNG (html-to-image, vendored). The live node is resized for the capture, since
// html-to-image sizes the image from it: full table width, button hidden, byline shown.
document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-png]');
  if (!button || !window.htmlToImage) return;
  const section = document.getElementById(button.dataset.png);
  const date = document.querySelector('.nba-date').textContent.replace('Through games of ', '');
  section.classList.add('capturing');
  const views = section.querySelector('.views'), now = section.classList.contains('viewing-now');
  button.hidden = true;
  if (views) views.hidden = true;
  try {
    // includeQueryParams: headshot URLs differ only by query, and the default cache key drops it (every face came out the same)
    // imagePlaceholder: one missing headshot would fail the whole picture
    const url = await htmlToImage.toPng(section, { pixelRatio: 2, backgroundColor: '#fbfbfa', cacheBust: true, includeQueryParams: true, imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' });
    const link = Object.assign(document.createElement('a'), { href: url, download: `${button.dataset.file}${now ? '-now-cast' : ''}-${new Date(date).toISOString().slice(0, 10)}.png` });
    link.click();
  } catch (error) {
    console.error('PNG export failed', error);
    alert('Could not save the PNG. Try again after the images finish loading.');
  } finally {
    section.classList.remove('capturing');
    button.hidden = false;
    if (views) views.hidden = false;
  }
});

// Full / Now-cast: swap a section's two tables.
document.addEventListener('click', (event) => {
  const button = event.target.closest('.views button');
  if (!button) return;
  const section = button.closest('section'), view = button.dataset.view;
  section.querySelectorAll('div[data-view]').forEach((e) => { e.hidden = e.dataset.view !== view; });
  section.querySelectorAll('.views button').forEach((e) => e.setAttribute('aria-pressed', e === button));
  section.classList.toggle('viewing-now', view === 'now');
});

// Team menu: show another NBA team and its G League team. The tables come ready-made in one file, loaded the first time.
let teams;
document.addEventListener('focusin', (event) => { if (event.target.matches('.pick select')) loadTeams(event.target); });
document.addEventListener('change', async (event) => {
  const menu = event.target;
  if (!menu.matches('.pick select')) return;
  const all = await loadTeams(menu);
  if (!all) { alert('Could not load that team. Check your connection and try again.'); return; }
  const [nba, nbaTable, gleague, gleagueTable] = all[menu.value];
  for (const [id, name, table] of [['team', nba, nbaTable], ['gleague', gleague, gleagueTable]]) {
    const section = document.getElementById(`${id}-board`);
    (section.querySelector('.pick > span') || section.querySelector('h2')).textContent = name;
    section.querySelector('.nba-table-wrap').outerHTML = table;
    section.querySelector('[data-png]').dataset.file = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
});
function loadTeams(menu) {
  teams ??= fetch(menu.dataset.src).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((error) => { console.error('teams failed', error); teams = undefined; });
  return teams;
}
