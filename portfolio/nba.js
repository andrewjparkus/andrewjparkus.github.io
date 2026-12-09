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

// MVP odds chart: crosshair + tooltip for the nearest day.
(() => {
  const el = document.getElementById('mvp-data');
  if (!el) return;
  const { dates, series, box: [x0, x1, w] } = JSON.parse(el.textContent);
  const plot = el.parentElement.querySelector('.mvp-plot');
  const svg = plot.querySelector('svg'), cross = svg.querySelector('.cross'), tip = plot.querySelector('.mvp-tip');
  const fmt = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const show = (event) => {
    const r = svg.getBoundingClientRect(), vx = (event.clientX - r.left) * w / r.width;
    const i = Math.max(0, Math.min(dates.length - 1, Math.round((vx - x0) / (x1 - x0) * (dates.length - 1))));
    const cx = x0 + (x1 - x0) * i / (dates.length - 1);
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>Through ${fmt(dates[i])}</b>` + [...series].sort((a, b) => b.p[i] - a.p[i]).map((s) =>
      `<div class="row"><span class="sw" style="background:${s.color}"></span>${s.name}<span>${(s.p[i] * 100).toFixed(1)}%</span></div>`).join('');
    tip.hidden = false;
    const px = cx * r.width / w, tw = tip.offsetWidth;
    tip.style.left = `${px + 14 + tw > r.width ? px - 14 - tw : px + 14}px`;
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  const hit = svg.querySelector('.hit');
  hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerleave', hide);
})();
