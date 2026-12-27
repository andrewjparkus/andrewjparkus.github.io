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

// Race chart: a line that snaps to the nearest day and lists the ranking and scores; pointing at a name fades the others.
for (const race of document.querySelectorAll('.race')) {
  const { days, players, n } = JSON.parse(race.querySelector('script').textContent);
  const [plot, cross, tip] = ['.plot', '.cross', '.tip'].map((s) => race.querySelector(s));
  const last = days.length - 1;
  let day = last;
  const add = (parent, tag, text) => { const e = document.createElement(tag); if (text != null) e.textContent = text; parent.append(e); return e; };
  const hide = () => { cross.hidden = tip.hidden = true; };
  const show = (i) => {
    day = Math.max(0, Math.min(last, i));
    cross.hidden = tip.hidden = false;
    cross.style.left = `${100 * day / last}%`;
    tip.replaceChildren();
    add(tip, 'strong', days[day]);
    for (const p of players.filter((q) => q.k[day] && q.k[day] <= n).sort((a, b) => a.k[day] - b.k[day])) {
      const row = add(tip, 'div');
      add(row, 'em', p.k[day]);
      add(row, 's').style.color = p.color;
      add(row, 'span', p.name);
      add(row, 'b', p.s[day]);
    }
    const x = plot.offsetLeft + plot.offsetWidth * day / last;
    const left = x > race.clientWidth / 2 ? x - tip.offsetWidth - 14 : x + 14;
    tip.style.left = `${Math.max(0, Math.min(race.clientWidth - tip.offsetWidth, left))}px`;
  };
  const point = (e) => { const r = plot.getBoundingClientRect(); show(Math.round(last * (e.clientX - r.left) / r.width)); };
  plot.addEventListener('pointermove', point);
  plot.addEventListener('pointerdown', point);
  plot.addEventListener('pointerleave', hide);
  race.addEventListener('blur', hide);
  race.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); show(tip.hidden ? last : day + step); } else if (e.key === 'Escape') hide();
  });
  for (const end of race.querySelectorAll('.end')) {
    end.addEventListener('pointerenter', () => { race.classList.add('focus'); race.querySelectorAll(`[data-p="${end.dataset.p}"]`).forEach((e) => e.classList.add('on')); });
    end.addEventListener('pointerleave', () => { race.classList.remove('focus'); race.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); });
  }
}
