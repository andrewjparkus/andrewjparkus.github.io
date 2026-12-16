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
    const url = await htmlToImage.toPng(section, { pixelRatio: 2, backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), cacheBust: true, includeQueryParams: true });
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

// Theme toggle (nav): flips data-theme on <html> and remembers it; the head script applies it before paint.
document.querySelector('.theme-btn')?.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme', theme);
});

// Year board: show the table for the picked class. Runs on load too, since browsers restore a <select> on reload/back.
const yearPick = document.querySelector('.year-pick');
const showYear = () => {
  document.querySelectorAll('#year-board [data-year]').forEach((wrap) => { wrap.hidden = wrap.dataset.year !== yearPick.value; });
  document.querySelector('#year-board .png-btn').dataset.file = `best-${yearPick.selectedOptions[0].text}-players`;
};
yearPick?.addEventListener('change', showYear);
if (yearPick) showYear();
