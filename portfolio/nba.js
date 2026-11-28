(() => {
  const links = [...document.querySelectorAll('[data-panel-link]')];
  const panels = [...document.querySelectorAll('[data-panel]')];

  function showBoard() {
    const hash = location.hash.slice(1);
    const selected = panels.some(panel => panel.dataset.panel === hash) ? hash : 'all-nba';
    for (const panel of panels) panel.hidden = panel.dataset.panel !== selected;
    for (const link of links) {
      if (link.dataset.panelLink === selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  showBoard();
  window.addEventListener('hashchange', showBoard);
})();
