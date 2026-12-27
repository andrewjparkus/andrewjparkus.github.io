// Save one award table as a PNG (html-to-image, vendored). The live node is resized for the capture, since
// html-to-image sizes the image from it: full table width, button hidden, byline shown.
document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-png]');
  if (!button || !window.htmlToImage) return;
  const section = document.getElementById(button.dataset.png);
  const date = document.querySelector('.nba-date').textContent.replace('Through games of ', '');
  section.classList.add('capturing');
  button.hidden = true;
  try {
    // includeQueryParams: headshot URLs differ only by query, and the default cache key drops it (every face came out the same)
    const url = await htmlToImage.toPng(section, { pixelRatio: 2, backgroundColor: '#fbfbfa', cacheBust: true, includeQueryParams: true });
    const link = Object.assign(document.createElement('a'), { href: url, download: `${button.dataset.file}-${new Date(date).toISOString().slice(0, 10)}.png` });
    link.click();
  } catch (error) {
    console.error('PNG export failed', error);
    alert('Could not save the PNG. Try again after the images finish loading.');
  } finally {
    section.classList.remove('capturing');
    button.hidden = false;
  }
});

// Weekly ranking: opens at the latest week; pointing at a player (or tapping him) lights him up in every week.
for (const table of document.querySelectorAll('.weekly')) {
  const wrap = table.parentElement, board = wrap.parentElement, tip = board.querySelector('.tip');
  const latest = () => { wrap.scrollLeft = wrap.scrollWidth; };
  latest();
  document.fonts.ready.then(latest);
  const days = [...table.querySelectorAll('thead th[scope]')].map((h) => h.querySelector('span').textContent);
  const clear = () => { tip.hidden = true; table.classList.remove('focus'); table.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); };
  table.addEventListener('pointerover', (event) => {
    clear();
    const cell = event.target.closest('td');
    if (!cell) return;
    table.classList.add('focus');
    table.querySelectorAll(`.${cell.className}`).forEach((e) => e.classList.add('on'));
    const row = [...cell.parentElement.querySelectorAll('td')];
    const name = document.createElement('b');
    name.textContent = cell.dataset.name;
    tip.replaceChildren(name, `No. ${cell.parentElement.querySelector('.rank').textContent} on ${days[row.indexOf(cell)]}`);
    tip.hidden = false;
    const c = cell.getBoundingClientRect(), b = board.getBoundingClientRect();
    tip.style.left = `${Math.max(0, Math.min(b.width - tip.offsetWidth, c.left - b.left + c.width / 2 - tip.offsetWidth / 2))}px`;
    tip.style.top = `${c.top - b.top - tip.offsetHeight - 6}px`;
  });
  table.addEventListener('pointerleave', clear);
}
