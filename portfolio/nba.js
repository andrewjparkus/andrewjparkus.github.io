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
