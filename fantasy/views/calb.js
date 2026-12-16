/* CALB — the hub audits itself (VIEWS-E; HT3 shell, 6 Dec). Every number is retrodictive (games already played) and comes
   from data/calb.js. Routes: #/CALB[/acc|cal|int|books|bias|1–5][/<season>]. Each tab leads with a section whose headline
   states the finding from the data; charts carry labelled axes and their sample; deep tables and method notes are folded. */
(function () {
  'use strict';
  var D = T.DASH, M = T.MINUS;
  var ST = { season: null };
  var TABS = [['acc', 'Accuracy'], ['cal', 'Calibration'], ['int', 'Intervals'], ['books', 'Books'], ['bias', 'Box biases']];
  var SRC = { sim: ['Sim', 'var(--am)'], espn: ['ESPN season projection', 'var(--vio)'], avg: ['Trailing average', 'var(--mu)'], book: ['Book closing line', 'var(--sun)'] };
  var SL = { pts: 'PTS', reb: 'REB', ast: 'AST', fg3: '3PM', stl: 'STL', blk: 'BLK', tov: 'TO', fga: 'FGA', fta: 'FTA', 'ESPN pts': 'ESPN PTS', min: 'MIN', fgm: 'FGM', tpm: '3PM', tpa: '3PA', ftm: 'FTM', oreb: 'OREB', dreb: 'DREB', pf: 'PF', fp: 'ESPN FP', dd: 'DD', td: 'TD', fgp: 'FG%', tpp: '3P%', ftp: 'FT%' };

  function css() {
    if (document.getElementById('css-CALB')) return;
    var s = document.createElement('style'); s.id = 'css-CALB';
    s.textContent = [
      '.v-CALB .cb-g2 { display: grid; gap: 36px; grid-template-columns: minmax(0,1fr) minmax(0,1fr); align-items: start; }',
      '.v-CALB .cb-g2.w { grid-template-columns: minmax(0,1.25fr) minmax(0,1fr); }',
      '.v-CALB .lgd { display: flex; gap: 6px 18px; flex-wrap: wrap; font: var(--t-meta) var(--mono); color: var(--mu); margin: 0 0 10px; }',
      '.v-CALB .lgd i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }',
      '.v-CALB .lgd i.sq { border-radius: 1px; }',
      '.v-CALB .lgd i.ln { height: 0; width: 16px; border-radius: 0; border-top: 1.5px dashed var(--tx2); vertical-align: 3px; }',
      /* dot rows: each source\'s error as a share of a reference source, on one shared % axis */
      '.v-CALB .dr { display: grid; grid-template-columns: 74px minmax(120px,1fr) repeat(var(--nc), 58px) 70px; column-gap: 12px; align-items: center; }',
      '.v-CALB .dr > * { padding: 6px 0; border-bottom: 1px solid var(--ln); min-height: 18px; }',
      '.v-CALB .dr > .h { font: 600 var(--t-lab)/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); border-bottom-color: var(--ln2); padding-top: 0; }',
      '.v-CALB .dr > .ax { border-bottom: 0; padding-top: 4px; }',
      '.v-CALB .dr .l { font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; color: var(--tx2); }',
      '.v-CALB .dr .l.k { color: var(--tx); }',
      '.v-CALB .dr .n { font: var(--t-num) var(--mono); font-variant-numeric: tabular-nums; text-align: right; color: var(--mu); }',
      '.v-CALB .dr .n.b { color: var(--tx); font-weight: 600; }',
      '.v-CALB .dr .h.n { color: var(--mu); }',
      '.v-CALB .trk2 { position: relative; height: 16px; }',
      '.v-CALB .trk2::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; border-top: 1px solid var(--ln); }',
      '.v-CALB .trk2 s { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1px solid var(--ln2); }',
      '.v-CALB .trk2 s.ref { border-left: 1.5px solid var(--tx2); }',
      '.v-CALB .trk2 b { position: absolute; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); }',
      '.v-CALB .trk2 b.k { z-index: 2; }',
      '.v-CALB .axl { position: relative; height: 14px; font: var(--t-lab) var(--mono); color: var(--mu); }',
      '.v-CALB .axl span { position: absolute; transform: translateX(-50%); white-space: nowrap; }',
      '.v-CALB .axt { font: var(--t-lab) var(--mono); color: var(--mu); letter-spacing: .06em; text-transform: uppercase; margin-top: 6px; }',
      '.v-CALB .nrow { display: flex; font: var(--t-lab) var(--mono); color: var(--mu); margin: 2px 0 0 4px; }',
      '.v-CALB .nrow span { flex: 1; text-align: center; }',
      '.v-CALB .cs svg { display: block; overflow: visible; }',
      '.v-CALB .cs .tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-CALB .cs .tl { font: 600 10px var(--mono); fill: var(--tx2); }',
      '.v-CALB .cs .ax { font: 600 10px var(--mono); fill: var(--mu); letter-spacing: .06em; }',
      '.v-CALB .cs .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-CALB .cs .zl { stroke: var(--ln2); shape-rendering: crispEdges; }',
      '.v-CALB .cs [data-tip] { cursor: help; }',
      '.v-CALB .cs circle[data-tip]:hover, .v-CALB .cs rect[data-tip]:hover { stroke: var(--tx); stroke-width: 1.5; }',
      '.v-CALB .md h4 { font: 700 var(--t-lab)/1.3 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--tx); margin: 16px 0 6px; }',
      '.v-CALB .md h3 { font: 600 15px var(--sans); margin: 6px 0 8px; }',
      '.v-CALB .md p, .v-CALB .md li { font: 13px/1.55 var(--sans); color: var(--tx2); margin: 4px 0; max-width: 78ch; }',
      '.v-CALB .md ul, .v-CALB .md ol { margin: 4px 0; padding-left: 20px; }',
      '.v-CALB .md table { border-collapse: collapse; font: 11.5px var(--mono); margin: 8px 0; }',
      '.v-CALB .md td, .v-CALB .md th { border-bottom: 1px solid var(--ln); padding: 4px 12px 4px 0; text-align: left; }',
      '.v-CALB .md th { color: var(--mu); font-weight: 600; border-bottom-color: var(--ln2); }',
      '.v-CALB .md code { font: 11.5px var(--mono); color: var(--tx); background: var(--pn2); padding: 0 3px; border-radius: 2px; }',
      '.v-CALB .md hr { border: 0; border-top: 1px solid var(--ln2); margin: 18px 0; }',
      '@container pane (max-width: 900px) {',
      '  .v-CALB .cb-g2, .v-CALB .cb-g2.w { grid-template-columns: minmax(0,1fr); gap: 8px; }',
      '  .v-CALB .dr { grid-template-columns: 56px minmax(80px,1fr) repeat(var(--nc), 46px) 0; column-gap: 8px; }',
      '  .v-CALB .dr .vs { visibility: hidden; }',
      '}',
      '@media (max-width: 1240px) { .v-CALB .cb-g2, .v-CALB .cb-g2.w { grid-template-columns: minmax(0,1fr); gap: 8px; } }'
    ].join('\n');
    document.head.appendChild(s);
  }
  function alive(el) { return el && document.body.contains(el); }
  function N(n) { return n == null ? D : Number(n).toLocaleString('en-US'); }
  function f2(v) { return v == null ? D : v.toFixed(2); }
  function rm(mse) { return mse == null ? null : Math.sqrt(mse); }
  function lab(s) { return SL[s] || String(s).toUpperCase(); }
  function binLab(b) {
    var m = /^\((-?\d+), (-?\d+)\]$/.exec(b); if (!m) return b;
    return +m[1] <= -99 ? '≤' + m[2] : +m[2] >= 999 ? '>' + m[1] : m[1] + '–' + m[2];
  }
  function esc(s) { return T.esc(s); }
  function seasonLab(s) { return s + (s === T.meta.season ? ' (partial, thru ' + T.day(T.meta.sim_thru).slice(4) + ')' : ''); }
  function retro(season, n, what) { return '<span class="retro" data-tip="Retrodictive: games already played. ' + esc(what || '') + '">RETRO · ' + esc(season) + (n != null ? ' · n ' + N(n) : '') + '</span>'; }
  function legend(items) { return '<div class="lgd">' + items.map(function (x) { return '<span><i class="' + (x[2] || '') + '"' + (x[1] ? ' style="background:' + x[1] + '"' : '') + '></i>' + x[0] + '</span>'; }).join('') + '</div>'; }

  /* tiny markdown renderer for the verdict notes (headings, tables, lists, paragraphs, bold, code) */
  function md(src) {
    var lines = String(src || '').split('\n'), out = '', i = 0, inl = function (t) { return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>'); };
    while (i < lines.length) {
      var l = lines[i];
      if (/^\s*$/.test(l)) { i++; continue; }
      if (/^### /.test(l)) { out += '<h4>' + inl(l.slice(4)) + '</h4>'; i++; continue; }
      if (/^## /.test(l)) { out += '<h4>' + inl(l.slice(3)) + '</h4>'; i++; continue; }
      if (/^# /.test(l)) { out += '<h3>' + inl(l.slice(2)) + '</h3>'; i++; continue; }
      if (/^\|/.test(l)) {
        var rows = []; while (i < lines.length && /^\|/.test(lines[i])) { if (!/^\|[\s\-:|]+\|?\s*$/.test(lines[i])) rows.push(lines[i].replace(/^\||\|\s*$/g, '').split('|')); i++; }
        out += '<table>' + rows.map(function (r, k) { return '<tr>' + r.map(function (c) { return (k ? '<td>' : '<th>') + inl(c.trim()) + (k ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</table>'; continue;
      }
      if (/^\s*(\d+\.|-)\s/.test(l)) {
        var ord = /^\s*\d+\./.test(l), items = [];
        while (i < lines.length && /^\s*(\d+\.|-)\s/.test(lines[i])) { items.push(lines[i].replace(/^\s*(\d+\.|-)\s/, '')); i++; }
        out += (ord ? '<ol>' : '<ul>') + items.map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + (ord ? '</ol>' : '</ul>'); continue;
      }
      var p = [l]; i++; while (i < lines.length && !/^(\s*$|#|\||\s*(\d+\.|-)\s)/.test(lines[i])) { p.push(lines[i]); i++; }
      out += '<p>' + inl(p.join(' ')) + '</p>';
    }
    return out;
  }

  /* dot rows: rows = [{label, key (bold label), v: {src: error}, n}], srcs = source keys in legend order, ref = the source the
     axis is relative to (100% = its error). Answers "which projection has the lowest error, stat by stat" on one honest axis. */
  function dotRows(rows, srcs, ref, o) {
    o = o || {};
    var lo = 1, hi = 1;
    rows.forEach(function (r) { srcs.forEach(function (k) { var x = r.v[k] / r.v[ref]; if (isFinite(x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); });
    lo = Math.floor((lo - 0.02) * 20) / 20; hi = Math.ceil((hi + 0.02) * 20) / 20;
    var P = function (x) { return ((x - lo) / (hi - lo) * 100).toFixed(2); }, ticks = [], t;
    for (t = lo; t <= hi + 1e-9; t += 0.05) ticks.push(+t.toFixed(2));
    var fmt = o.fmt || f2, nc = srcs.length;
    var h = '<div class="dr" style="--nc:' + nc + '"><span class="h">' + (o.first || 'Stat') + '</span><span class="h">' + (o.axisHead || 'Error as % of ' + SRC[ref][0]) + '</span>' + srcs.map(function (k) { return '<span class="h n">' + (k === 'espn' ? 'ESPN' : k === 'avg' ? 'Avg' : k === 'book' ? 'Book' : 'Sim') + '</span>'; }).join('') + '<span class="h n vs">' + (o.last || 'n') + '</span>';
    rows.forEach(function (r) {
      var best = srcs.reduce(function (a, k) { return r.v[k] < r.v[a] ? k : a; }, srcs[0]);
      var tip = r.label + ': ' + srcs.map(function (k) { return SRC[k][0] + ' ' + fmt(r.v[k]); }).join(' · ');
      h += '<span class="l' + (r.key ? ' k' : '') + '">' + esc(r.label) + '</span><span class="trk2" data-tip="' + esc(tip) + '">' + ticks.map(function (x) { return '<s' + (Math.abs(x - 1) < 1e-9 ? ' class="ref"' : '') + ' style="left:' + P(x) + '%"></s>'; }).join('') +
        srcs.slice().reverse().map(function (k) { return '<b' + (k === 'sim' ? ' class="k"' : '') + ' style="left:' + P(r.v[k] / r.v[ref]) + '%;background:' + SRC[k][1] + '"></b>'; }).join('') + '</span>' +
        srcs.map(function (k) { return '<span class="n' + (k === best ? ' b' : '') + '">' + fmt(r.v[k]) + '</span>'; }).join('') + '<span class="n vs">' + (o.right ? o.right(r) : N(r.n)) + '</span>';
    });
    h += '<span class="ax"></span><span class="ax"><span class="axl" style="display:block">' + ticks.filter(function (x, i) { return ticks.length < 9 || i % 2 === 0 || Math.abs(x - 1) < 1e-9; }).map(function (x) { return '<span style="left:' + P(x) + '%">' + (Math.abs(x - 1) < 1e-9 ? '100%' : Math.round(x * 100) + '%') + '</span>'; }).join('') + '</span></span>' + srcs.map(function () { return '<span class="ax"></span>'; }).join('') + '<span class="ax"></span></div>';
    return h + '<div class="axt">' + (o.axisTitle || 'Error as a share of ' + SRC[ref][0].toLowerCase() + ' error · left of 100% = lower error · bold = lowest') + '</div>';
  }

  T.view('CALB', {
    name: 'Calibration', desc: 'The hub audits itself: sim vs ESPN vs trailing average, calibration, coverage, books, box biases',
    render: function (root, args, ctx) {
      css();
      var tab = 'acc';
      args.forEach(function (a) {
        var u = String(a).toLowerCase(), n = +a;
        if (TABS.some(function (t) { return t[0] === u; })) tab = u; else if (n >= 1 && n <= TABS.length) tab = TABS[n - 1][0]; else if (/^\d{4}-\d\d$/.test(a)) ST.season = a;
      });
      var stops = [];
      function header(o) {
        o = o || {};
        return T.page({
          crumbs: ['Calibration'], title: 'Calibration',
          sub: '<span>How past projections scored on games already played</span>' + T.asof('calb') + (o.built ? '<span class="m">built ' + esc(o.built) + '</span>' : ''),
          nums: o.nums, right: o.right,
          tabs: TABS, tab: tab, base: '#/CALB'
        });
      }
      root.innerHTML = header() + '<div class="ld"><i></i><i></i><i></i><span>Loading the calibration bundle</span></div>';
      var C = null;
      T.calb().then(function (c) {
        if (!alive(root)) return;
        C = c; draw();
      }).catch(function (e) { if (alive(root)) root.innerHTML = header() + UI.empty('Calibration bundle did not load', esc(e.message)); });

      function seasons() { var s = {}; C.accuracy.forEach(function (r) { s[r.season] = 1; }); return Object.keys(s).sort(); }
      function by(arr, season) { return arr.filter(function (r) { return r.season === season; }); }
      function nSeason(season) { return by(C.by_gnum, season).reduce(function (s, r) { return s + r.n; }, 0); }
      function mount(sel, fn) { var el = root.querySelector(sel); if (el) stops.push(UI.mount(el, fn)); }

      /* hero line: the audit in four numbers (season S) */
      function heroNums(S) {
        var acc = by(C.accuracy, S).filter(function (r) { return r.stat === 'ESPN pts'; })[0] || {};
        var pit = by(C.coverage, S).filter(function (r) { return r.level === 0.8 && r.method === 'pit'; })[0];
        var bk = by(C.books, S).filter(function (r) { return r.stat === 'pts'; })[0];
        var sr = rm(acc.sim), er = rm(acc.espn), ar = rm(acc.avg);
        return [
          sr != null ? { v: f2(sr), l: 'sim RMSE', sub: T.sg((sr / er - 1) * 100, 0) + '% vs ESPN ' + f2(er) + ' · avg ' + f2(ar), tip: 'ESPN points per player game, ' + S + ' (retrodictive)' } : null,
          pit ? { v: T.pct(pit.covered), l: 'inside the 80% band', tip: 'Share of player games whose actual ESPN points landed in the sim\'s 80% interval, ' + S } : null,
          bk ? { v: bk.book < bk.sim ? 'Books' : 'Sim', l: bk.book < bk.sim ? 'beat the sim on points' : 'beats the books on points', sub: 'MSE ' + f2(bk.book) + ' vs ' + f2(bk.sim), tip: 'Closing player-points lines vs the sim projection on the same games, ' + S } : null
        ];
      }

      /* ---------- ACCURACY ---------- */
      function accuracy(S) {
        var rows = by(C.accuracy, S), n = nSeason(S);
        var order = ['ESPN pts', 'pts', 'reb', 'ast', 'fg3', 'stl', 'blk', 'tov', 'fga', 'fta'];
        rows = order.map(function (k) { return rows.filter(function (r) { return r.stat === k; })[0]; }).filter(Boolean);
        var dr = rows.map(function (r) { return { label: lab(r.stat), key: r.stat === 'ESPN pts', v: { sim: rm(r.sim), espn: rm(r.espn), avg: rm(r.avg) } }; });
        var lose = rows.filter(function (r) { return r.sim > Math.min(r.espn, r.avg); }).map(function (r) { return lab(r.stat); });
        var ep = dr[0], cut = ep ? (1 - ep.v.sim / ep.v.espn) * 100 : 0;
        var head = (lose.length ? 'Lowest error on every stat except ' + esc(UI.list(lose)) : 'The sim has the lowest error on all ' + dr.length + ' stats') + (ep ? '; ESPN points RMSE ' + T.fx(cut, 0) + '% below ESPN\'s.' : '.');
        var A = UI.section({
          label: 'Error by stat <i>· sim vs ESPN vs trailing average</i>', meta: retro(S, n, 'Sim, ESPN and trailing-average projections scored on the same player games.'), head: head,
          body: legend([[SRC.sim[0], SRC.sim[1]], [SRC.espn[0], SRC.espn[1]], [SRC.avg[0], SRC.avg[1]]]) + dotRows(dr, ['sim', 'espn', 'avg'], 'espn', { last: 'vs ESPN', right: function (r) { var d = (r.v.sim / r.v.espn - 1) * 100; return '<span class="' + T.cls(-d, 0.5) + '">' + T.sg(d, 1) + '%</span>'; } }) +
            '<p class="honest">RMSE per player game (√ of the squared-error table), ' + N(n) + ' player games in ' + esc(S) + '. Lower is better.</p>'
        });
        var g = by(C.by_gnum, S), gap = g.map(function (r) { return r.espn - r.sim; });
        var gi = gap.indexOf(Math.max.apply(null, gap)), gj = gap.indexOf(Math.min.apply(null, gap));
        var B = UI.section({
          label: 'Error by games into the season', meta: retro(S, n, 'ESPN-points RMSE grouped by the player\'s game number.'),
          head: g.length ? 'The sim\'s lead over ESPN is widest at games ' + esc(g[gi].g) + ' (' + T.fx(gap[gi], 1) + ' pts) and narrowest at ' + esc(g[gj].g) + ' (' + T.fx(gap[gj], 1) + ').' : 'No game-number bins for this season.',
          body: legend([['Sim', SRC.sim[1], 'sq'], ['ESPN', SRC.espn[1], 'sq'], ['Trailing avg', SRC.avg[1], 'sq']]) + '<div data-ch="gnum"></div><div class="nrow" data-nrow="gnum"></div><div class="axt">x: player\'s game number (bins of 10) · y: ESPN-points RMSE per player game</div>' +
            '<p class="honest">Early bins have no season history, so trailing averages lean on last year. ' + esc(S) + ' covers ' + g.length + ' bins.</p>'
        });
        var mn = by(C.by_min, S), nm = mn.reduce(function (s, r) { return s + r.n; }, 0);
        var mrows = mn.map(function (r) { return { label: r.tier + ' min', v: { sim: r.sim, avg: r.avg }, n: r.n }; });
        var Cc = UI.fold({
          label: 'Error by minutes tier', count: mn.length + ' tiers', meta: retro(S, nm), id: 'calb-min',
          body: legend([[SRC.sim[0], SRC.sim[1]], [SRC.avg[0], SRC.avg[1]]]) + dotRows(mrows, ['sim', 'avg'], 'avg', { first: 'Tier', axisTitle: 'ESPN-points RMSE as a share of the trailing average\'s · left of 100% = sim better' }) +
            '<p class="honest">Minutes tier is the minutes he actually played, which the projection did not know: low tiers are partly garbage-time and DNP-adjacent cases. The sim\'s edge over the trailing average is smallest for the heaviest minutes.</p>'
        });
        return '<div class="cb-g2">' + A + '<div>' + B + Cc + '</div></div>';
      }
      function paintGnum(S) {
        var el = root.querySelector('[data-ch=gnum]'); if (!el) return;
        var g = by(C.by_gnum, S), x = g.map(function (r, i) { return i; });
        if (!g.length) { el.innerHTML = UI.empty('', 'No bins'); return; }
        T.chart(el, {
          h: 230, zero: false, legend: false, yfmt: function (v) { return v.toFixed(1); }, xfmt: function (v) { return 'games ' + (g[Math.round(v)] ? g[Math.round(v)].g : ''); },
          xticks: function () { return g.map(function (r, i) { return { x: i, label: r.g }; }); },
          series: [{ name: 'Sim', x: x, y: g.map(function (r) { return r.sim; }), color: 'var(--am)', w: 2 }, { name: 'ESPN', x: x, y: g.map(function (r) { return r.espn; }), color: 'var(--vio)' }, { name: 'Avg', x: x, y: g.map(function (r) { return r.avg; }), color: 'var(--mu)' }]
        });
        var nr = root.querySelector('[data-nrow=gnum]'); if (nr) nr.innerHTML = g.map(function (r) { return '<span>n ' + N(r.n) + '</span>'; }).join('');
      }

      /* ---------- CALIBRATION ---------- */
      function calSvg(S, w) {
        var H = Math.max(300, Math.min(470, w * 0.62)), ml = 46, mr = 14, mt = 12, mb = 42, hi = 60, X = function (v) { return ml + v / hi * (w - ml - mr); }, Y = function (v) { return mt + (1 - v / hi) * (H - mt - mb); }, s = '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" role="img" aria-label="Projected vs actual ESPN points by projection bucket">', v;
        for (v = 0; v <= hi; v += 10) s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><line class="gl" y1="' + mt + '" y2="' + (H - mb) + '" x1="' + X(v) + '" x2="' + X(v) + '" opacity=".5"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v + '</text><text class="tk" x="' + X(v) + '" y="' + (H - mb + 14) + '" text-anchor="middle">' + v + '</text>';
        s += '<text class="ax" x="' + (ml + (w - ml - mr) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">PROJECTED ESPN POINTS PER GAME (BUCKET MEAN)</text><text class="ax" transform="translate(11 ' + (mt + (H - mt - mb) / 2) + ') rotate(-90)" text-anchor="middle">ACTUAL (BUCKET MEAN)</text>';
        by(C.scatter, S).forEach(function (r) { if (r.proj > 0 && r.proj < hi && r.actual < hi && r.actual > -5) s += '<circle cx="' + X(r.proj).toFixed(1) + '" cy="' + Y(Math.max(0, r.actual)).toFixed(1) + '" r="1.6" fill="var(--mu)" opacity=".22" style="pointer-events:none"/>'; });
        s += '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(hi) + '" y2="' + Y(hi) + '" stroke="var(--tx2)" stroke-dasharray="4 4"/>';
        ['avg', 'espn', 'sim'].forEach(function (src) {
          var col = SRC[src][1], pts = C.calibration.filter(function (r) { return r.season === S && r.source === src; });
          if (!pts.length) return;
          s += '<path d="' + pts.map(function (r, i) { return (i ? 'L' : 'M') + X(r.proj).toFixed(1) + ' ' + Y(r.actual).toFixed(1); }).join('') + '" fill="none" stroke="' + col + '" stroke-width="2" opacity="' + (src === 'sim' ? 1 : 0.75) + '"/>';
          pts.forEach(function (r) { s += '<circle cx="' + X(r.proj).toFixed(1) + '" cy="' + Y(r.actual).toFixed(1) + '" r="' + (4 + Math.sqrt(r.n) / 16).toFixed(1) + '" fill="' + col + '" stroke="var(--bg)" stroke-width="2" data-tip="' + esc(SRC[src][0] + ', bucket ' + binLab(r.bin) + '<br>n ' + N(r.n) + ' · projected ' + r.proj.toFixed(1) + ' · actual ' + r.actual.toFixed(1) + '<br>miss ' + T.sg(r.actual - r.proj, 1) + ' · SD ' + r.sd.toFixed(1)) + '"/>'; });
        });
        return s + '</svg>';
      }
      function residData(S) {
        var rs = by(C.resid, S), tot = 0, tot2 = 0, in1 = 0, in2 = 0;
        rs.forEach(function (r) { tot += r.sim; tot2 += r.avg; if (r.resid >= -10 && r.resid + 2 <= 10) { in1 += r.sim; in2 += r.avg; } });
        return { rs: rs, n: tot, n2: tot2, w1: tot ? in1 / tot : null, w2: tot2 ? in2 / tot2 : null };
      }
      function residSvg(S, w) {
        var R = residData(S), rs = R.rs, H = 250, ml = 44, mr = 10, mt = 10, mb = 40, mx = 0;
        if (!rs.length) return UI.empty('', 'No residuals');
        rs.forEach(function (r) { mx = Math.max(mx, r.sim / R.n, r.avg / R.n2); }); mx *= 1.08;
        var lo = rs[0].resid, hi = rs[rs.length - 1].resid + 2, X = function (v) { return ml + (v - lo) / (hi - lo) * (w - ml - mr); }, Y = function (v) { return mt + (1 - v / mx) * (H - mt - mb); }, bw = (w - ml - mr) / (hi - lo) * 2, s = '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" role="img" aria-label="Residual histogram">', v;
        UI.ticks(0, mx, 3).forEach(function (t) { s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(t) + 3).toFixed(1) + '" text-anchor="end">' + (t * 100).toFixed(0) + '%</text>'; });
        for (v = -40; v <= 40; v += 20) s += '<text class="tk" x="' + X(v) + '" y="' + (H - mb + 14) + '" text-anchor="middle">' + (v > 0 ? '+' : v < 0 ? M : '') + Math.abs(v) + '</text>';
        s += '<line class="zl" x1="' + X(0) + '" x2="' + X(0) + '" y1="' + mt + '" y2="' + (H - mb) + '"/>';
        rs.forEach(function (r) { var sh = r.sim / R.n; s += '<rect x="' + (X(r.resid) + 1).toFixed(1) + '" y="' + Y(sh).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + Math.max(0, Y(0) - Y(sh)).toFixed(1) + '" rx="1" fill="var(--am)" opacity=".7" data-tip="' + esc('Actual − projected ' + r.resid + ' to ' + (r.resid + 2) + ' pts<br>sim ' + (sh * 100).toFixed(1) + '% (' + N(r.sim) + ') · trailing avg ' + (r.avg / R.n2 * 100).toFixed(1) + '% (' + N(r.avg) + ')') + '"/>'; });
        s += '<path d="' + rs.map(function (r, i) { return (i ? 'L' : 'M') + (X(r.resid) + bw / 2).toFixed(1) + ' ' + Y(r.avg / R.n2).toFixed(1); }).join('') + '" fill="none" stroke="var(--tx2)" stroke-width="1.5"/>';
        s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--ln2)"/>';
        s += '<text class="ax" x="' + (ml + (w - ml - mr) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">ACTUAL ' + M + ' PROJECTED ESPN POINTS (BINS OF 2; TAILS CLIPPED AT ±40)</text><text class="ax" transform="translate(11 ' + (mt + (H - mt - mb) / 2) + ') rotate(-90)" text-anchor="middle">SHARE OF GAMES</text>';
        return s + '</svg>';
      }
      function calibration(S) {
        var n = nSeason(S), sc = by(C.scatter, S).length, sim = C.calibration.filter(function (r) { return r.season === S && r.source === 'sim'; }), esp = C.calibration.filter(function (r) { return r.season === S && r.source === 'espn'; });
        var worst = sim.reduce(function (a, r) { return !a || Math.abs(r.actual - r.proj) > Math.abs(a.actual - a.proj) ? r : a; }, null), e0 = esp[0];
        var head = worst ? 'Every sim bucket lands within ' + T.fx(Math.abs(worst.actual - worst.proj), 1) + ' pts of the line' + (e0 ? '; ESPN\'s lowest bucket projected ' + e0.proj.toFixed(1) + ' and got ' + e0.actual.toFixed(1) + '.' : '.') : 'No calibration buckets for this season.';
        var chart = UI.section({
          label: 'Projected vs actual <i>· by projection bucket</i>', meta: retro(S, n, 'Player games bucketed by their projection; mean projection vs mean actual ESPN points.'), head: head,
          body: legend([[SRC.sim[0], SRC.sim[1]], [SRC.espn[0], SRC.espn[1]], [SRC.avg[0], SRC.avg[1]], ['perfect (45°)', '', 'ln'], [N(sc) + ' faint dots = a random sample of sim player games', 'var(--mu)']]) + '<div class="cs" data-ch="cal"></div>' +
            '<p class="honest">On the dashed line the average actual equals the average projection for that bucket; below it the projection ran high. Dot area grows with bucket size.</p>'
        });
        var R = residData(S);
        var hist = UI.section({
          label: 'Residuals <i>· actual minus projected</i>', meta: retro(S, R.n, 'Actual minus projected ESPN points per player game, bins of 2 points.'),
          head: R.w1 != null ? T.pct(R.w1) + ' of sim misses fall within ±10 pts, against ' + T.pct(R.w2) + ' for the trailing average.' : 'No residuals for this season.',
          body: legend([['Sim', SRC.sim[1], 'sq'], ['Trailing average (line)', 'var(--tx2)', 'sq']]) + '<div class="cs" data-ch="res"></div><p class="honest">Fantasy points per game are right-skewed: most misses are small and negative, a few big games sit in the right tail. n ' + N(R.n) + ' (sim) · ' + N(R.n2) + ' (avg).</p>'
        });
        var bins = sim.map(function (r) { return r.bin; });
        function pick(src, bin) { return C.calibration.filter(function (r) { return r.season === S && r.source === src && r.bin === bin; })[0]; }
        var brows = bins.map(function (b, i) { var a = pick('sim', b) || {}, e = pick('espn', b) || {}; return { i: i, bin: binLab(b), sn: a.n, sp: a.proj, sa: a.actual, sm: a.n ? a.actual - a.proj : null, en: e.n, ep: e.proj, ea: e.actual, em: e.n ? e.actual - e.proj : null }; });
        var miss = function (v) { return v == null ? D : '<span class="' + T.cls(v, 0.4) + '">' + T.sg(v, 1) + '</span>'; };
        var table = UI.fold({
          label: 'Bucket table', count: bins.length + ' buckets', meta: retro(S, n), id: 'calb-buckets',
          body: UI.table({
            cols: [{ k: 'i', l: 'Projected', fmt: function (v, r) { return esc(r.bin); } },
              { k: 'sn', l: 'n', num: true, d: 0, g: 'Sim', fmt: function (v) { return N(v); } }, { k: 'sp', l: 'Proj', num: true, g: 'Sim' }, { k: 'sa', l: 'Actual', num: true, g: 'Sim' }, { k: 'sm', l: 'Miss', num: true, g: 'Sim', fmt: miss },
              { k: 'en', l: 'n', num: true, d: 0, g: 'ESPN season projection', fmt: function (v) { return N(v); } }, { k: 'ep', l: 'Proj', num: true, g: 'ESPN season projection' }, { k: 'ea', l: 'Actual', num: true, g: 'ESPN season projection' }, { k: 'em', l: 'Miss', num: true, g: 'ESPN season projection', fmt: miss }],
            rows: brows, sort: 'i', asc: true, dense: true
          }) + '<p class="honest">Each source is bucketed by its own projection, so n differs between the two. Miss = actual − projected (positive = projection too low).</p>'
        });
        return '<div class="cb-g2 w">' + chart + '<div>' + hist + table + '</div></div>';
      }

      /* ---------- INTERVALS ---------- */
      function relSvg(S, w) {
        var cv = by(C.coverage, S), H = Math.max(280, Math.min(420, w * 0.66)), ml = 46, mr = 16, mt = 12, mb = 42, lo = 0.4, hi = 1, X = function (v) { return ml + (v - lo) / (hi - lo) * (w - ml - mr); }, Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (H - mt - mb); }, s = '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" role="img" aria-label="Nominal vs actual interval coverage">', v;
        for (v = 0.4; v <= 1.0001; v += 0.1) s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><line class="gl" y1="' + mt + '" y2="' + (H - mb) + '" x1="' + X(v) + '" x2="' + X(v) + '" opacity=".5"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + Math.round(v * 100) + '%</text><text class="tk" x="' + X(v) + '" y="' + (H - mb + 14) + '" text-anchor="middle">' + Math.round(v * 100) + '%</text>';
        s += '<text class="ax" x="' + (ml + (w - ml - mr) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">NOMINAL INTERVAL LEVEL</text><text class="ax" transform="translate(11 ' + (mt + (H - mt - mb) / 2) + ') rotate(-90)" text-anchor="middle">ACTUALLY COVERED</text>';
        s += '<line x1="' + X(lo) + '" y1="' + Y(lo) + '" x2="' + X(hi) + '" y2="' + Y(hi) + '" stroke="var(--tx2)" stroke-dasharray="4 4"/>';
        [['normal', 'var(--vio)', 'Normal: mean ± z·SD'], ['pit', 'var(--am)', 'Sim draws (PIT)']].forEach(function (m) {
          var pts = cv.filter(function (r) { return r.method === m[0]; }).sort(function (a, b) { return a.level - b.level; });
          if (!pts.length) return;
          s += '<path d="' + pts.map(function (r, i) { return (i ? 'L' : 'M') + X(r.level).toFixed(1) + ' ' + Y(r.covered).toFixed(1); }).join('') + '" fill="none" stroke="' + m[1] + '" stroke-width="2"/>';
          pts.forEach(function (r) { s += '<circle cx="' + X(r.level).toFixed(1) + '" cy="' + Y(r.covered).toFixed(1) + '" r="5" fill="' + m[1] + '" stroke="var(--bg)" stroke-width="2" data-tip="' + esc(m[2] + '<br>' + Math.round(r.level * 100) + '% interval covered ' + Math.round(r.covered * 100) + '%') + '"/>'; });
        });
        var p80 = cv.filter(function (r) { return r.method === 'pit' && r.level === 0.8; })[0];
        if (p80) s += '<text class="tl" x="' + (X(0.8) + 9) + '" y="' + (Y(p80.covered) + 16) + '">80% → ' + Math.round(p80.covered * 100) + '%</text>';
        return s + '</svg>';
      }
      function covSvg(S, w) {
        var rs = by(C.coverage_by_proj, S), H = 290, ml = 46, mr = 70, mt = 16, mb = 58, lo = 0.5, hi = 1;
        if (!rs.length) return UI.empty('', 'No buckets');
        var X = function (i) { return ml + (i + 0.5) / rs.length * (w - ml - mr); }, Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (H - mt - mb); }, bw = Math.min(46, (w - ml - mr) / rs.length * 0.62), s = '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" role="img" aria-label="80% interval coverage by projection bucket">', v;
        for (v = 0.5; v <= 1.0001; v += 0.1) s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + Math.round(v * 100) + '%</text>';
        rs.forEach(function (r, i) {
          var off = Math.abs(r.cov80 - 0.8) > 0.04, inside = !off && r.cov80 > 0.755 && r.cov80 < 0.83;   // keep the label clear of the 80% target line
          s += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + Y(r.cov80).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (Y(lo) - Y(r.cov80)).toFixed(1) + '" rx="1" fill="var(--am)" opacity="' + (r.n >= 200 ? 0.75 : 0.35) + '" data-tip="' + esc('Projection ' + binLab(r.bin) + ' pts<br>80% interval covered ' + Math.round(r.cov80 * 100) + '% · width ' + r.width80.toFixed(1) + ' pts<br>n ' + N(r.n)) + '"/>' +
            '<text class="tk" x="' + X(i).toFixed(1) + '" y="' + (inside ? Math.max(Y(r.cov80), Y(0.8)) + 13 : Y(r.cov80) - 5).toFixed(1) + '" text-anchor="middle" style="fill:' + (off ? 'var(--dn)' : inside ? 'var(--bg)' : 'var(--tx2)') + ';font-weight:600">' + Math.round(r.cov80 * 100) + '</text>' +
            '<text class="tk" x="' + X(i).toFixed(1) + '" y="' + (H - mb + 14) + '" text-anchor="middle" style="fill:var(--tx2)">' + esc(binLab(r.bin)) + '</text><text class="tk" x="' + X(i).toFixed(1) + '" y="' + (H - mb + 27) + '" text-anchor="middle">±' + (r.width80 / 2).toFixed(0) + '</text><text class="tk" x="' + X(i).toFixed(1) + '" y="' + (H - mb + 40) + '" text-anchor="middle">' + (r.n >= 1000 ? (r.n / 1000).toFixed(1) + 'k' : r.n) + '</text>';
        });
        s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0.8) + '" y2="' + Y(0.8) + '" stroke="var(--tx2)" stroke-dasharray="4 4"/><text class="tl" x="' + (w - mr + 6) + '" y="' + (Y(0.8) + 3) + '">target 80%</text>';
        s += '<text class="tk" x="' + (w - mr + 6) + '" y="' + (H - mb + 14) + '">proj. pts</text><text class="tk" x="' + (w - mr + 6) + '" y="' + (H - mb + 27) + '">half-width</text><text class="tk" x="' + (w - mr + 6) + '" y="' + (H - mb + 40) + '">games</text>';
        s += '<text class="ax" transform="translate(11 ' + (mt + (H - mt - mb) / 2) + ') rotate(-90)" text-anchor="middle">COVERED BY THE 80% BAND</text>';
        return s + '</svg>';
      }
      function intervals(S) {
        var n = nSeason(S), cv = by(C.coverage, S), nn = by(C.coverage_by_proj, S).reduce(function (s, r) { return s + r.n; }, 0);
        var g = function (m, l) { var r = cv.filter(function (x) { return x.method === m && x.level === l; })[0]; return r ? Math.round(r.covered * 100) + '%' : D; };
        var A = UI.section({
          label: 'Do the intervals mean what they say?', meta: retro(S, n, 'Share of actual ESPN-point outcomes inside the sim\'s central interval, by nominal level.'),
          head: 'The sim\'s 80% band covers ' + g('pit', 0.8) + ' and its 95% band ' + g('pit', 0.95) + '; a normal from the same mean and SD covers ' + g('normal', 0.8) + ' at 80%.',
          body: legend([['Sim draws (PIT)', SRC.sim[1]], ['Normal: mean ± z·SD', SRC.espn[1]], ['calibrated', '', 'ln']]) + '<div class="cs" data-ch="rel"></div>' +
            '<p class="honest">A calibrated forecast sits on the dashed line. Sim draws: 50% covers ' + g('pit', 0.5) + ', 80% covers ' + g('pit', 0.8) + ', 90% covers ' + g('pit', 0.9) + ', 95% covers ' + g('pit', 0.95) + '. Sample ' + N(n) + ' player games, ' + esc(S) + '.</p>'
        });
        var rs = by(C.coverage_by_proj, S).filter(function (r) { return r.n >= 200; }), lo = rs.reduce(function (a, r) { return !a || r.cov80 < a.cov80 ? r : a; }, null), hi = rs.reduce(function (a, r) { return !a || r.cov80 > a.cov80 ? r : a; }, null);
        var B = UI.section({
          label: '80% coverage <i>· by projection bucket</i>', meta: retro(S, nn, 'Each bar: share of games whose actual points landed inside the sim 80% interval, bucketed by projection.'),
          head: lo ? 'Among buckets with 200+ games, coverage runs from ' + Math.round(lo.cov80 * 100) + '% (' + esc(binLab(lo.bin)) + ' pts) to ' + Math.round(hi.cov80 * 100) + '% (' + esc(binLab(hi.bin)) + ').' : 'Too few games per bucket to say.',
          body: legend([['bucket with 200+ games', SRC.sim[1], 'sq'], ['fewer games (faint)', 'color-mix(in oklab, var(--am) 40%, transparent)', 'sq'], ['red label = more than 4 pts off 80%', 'var(--dn)', 'sq']]) + '<div class="cs" data-ch="covb"></div>' +
            '<p class="honest">Under each bar: the projection bucket, the half-width of its 80% interval and the number of games. Bars are only as reliable as their n. Season ' + esc(S) + '.</p>'
        });
        return '<div class="cb-g2">' + A + B + '</div>';
      }

      /* ---------- BOOKS ---------- */
      function books(S) {
        var rows = by(C.books, S), pts = rows.filter(function (r) { return r.stat === 'pts'; })[0], n = rows.reduce(function (m, r) { return Math.max(m, r.n); }, 0);
        var claims = seasons().map(function (s) { var r = by(C.books, s).filter(function (x) { return x.stat === 'pts'; })[0]; return r ? { s: s, r: r } : null; }).filter(Boolean);
        var allBooks = claims.length && claims.every(function (c) { return c.r.book < c.r.sim; });
        var head = pts ? (pts.book < pts.sim ? '<b>Books beat the sim on points</b>: closing-line squared error ' + f2(pts.book) + ' vs the sim\'s ' + f2(pts.sim) + ' (n ' + N(pts.n) + ').' : 'On points the sim edged the books in ' + esc(S) + ' (' + f2(pts.sim) + ' vs ' + f2(pts.book) + '), but books beat the sim on points in the headline season.') : 'No sportsbook props scored for ' + esc(S) + '.';
        var dr = rows.map(function (r) { return { label: lab(r.stat), key: r.stat === 'pts', v: { book: r.book, sim: r.sim, avg: r.avg }, n: r.n }; });
        var bw = rows.filter(function (r) { return r.book < r.sim; }).map(function (r) { return lab(r.stat); }), sw = rows.filter(function (r) { return r.book >= r.sim; }).map(function (r) { return lab(r.stat); });
        var A = UI.section({
          label: 'Sim vs the book <i>· squared error per player game</i>', meta: retro(S, n, 'Games with sportsbook closing props (consensus main line); the sim projection for the same games. Books thru ' + T.meta.books_thru + '.') + ' <span class="asof">books thru ' + esc(T.day(T.meta.books_thru).slice(4)) + '</span>', head: head,
          body: (rows.length ? '<div style="max-width:1040px">' + legend([[SRC.book[0], SRC.book[1]], [SRC.sim[0], SRC.sim[1]], [SRC.avg[0], SRC.avg[1]]]) + dotRows(dr, ['book', 'sim', 'avg'], 'book', { axisTitle: 'Mean squared error as a share of the book\'s · right of 100% = worse than the closing line · bold = lowest' }) + '</div>' : UI.empty('No props', 'No closing lines in this season.')) +
            '<p class="honest" style="max-width:1040px">' + (claims.length ? 'Points, season by season: ' + claims.map(function (c) { return esc(c.s) + ' book ' + f2(c.r.book) + ' vs sim ' + f2(c.r.sim) + ' (n ' + N(c.r.n) + ')'; }).join('; ') + '. ' + (allBooks ? 'Books beat the sim on points in every season shown; the sim\'s edge over ESPN and a trailing average does not extend to the market.' : '') : '') +
            ' ' + esc(S) + ': books ahead on ' + esc(bw.join(', ') || 'none') + (sw.length ? '; sim ahead on ' + esc(sw.join(', ')) : '') + '. Stat-by-stat results swing between seasons, so only the points result is the headline.</p>'
        });
        var Bt = UI.fold({
          label: 'Sim vs book table', count: rows.length + ' stats', meta: retro(S, n), id: 'calb-books',
          body: UI.table({
            cols: [{ k: 'stat', l: 'Stat', fmt: function (v) { return '<span class="lab" style="color:var(--tx2)">' + lab(v) + '</span>'; } }, { k: 'n', l: 'n', num: true, fmt: function (v) { return N(v); } },
              { k: 'book', l: 'Book', num: true, d: 2, g: 'Mean squared error' }, { k: 'sim', l: 'Sim', num: true, d: 2, g: 'Mean squared error' }, { k: 'avg', l: 'Avg', num: true, d: 2, g: 'Mean squared error' },
              { k: 'rb', l: 'Book / sim', num: true, g: 'RMSE', get: function (r) { return Math.sqrt(r.book); }, fmt: function (v, r) { return f2(Math.sqrt(r.book)) + ' / ' + f2(Math.sqrt(r.sim)); } },
              { k: 'd', l: 'Sim vs book', num: true, get: function (r) { return (r.sim / r.book - 1) * 100; }, fmt: function (v) { return '<span class="' + (v > 0 ? 'dn' : 'up') + '">' + T.sg(v, 1) + '%</span>'; } },
              { k: 'w', l: 'Lower error', get: function (r) { return r.book < r.sim ? 'Books' : 'Sim'; } }],
            rows: rows, dense: true
          }) + '<p class="honest">Each stat is scored only on games that had a closing prop, so n differs by stat. Prop lines exist for a subset of players (mostly rotation regulars), so these samples are not the whole league.</p>'
        });
        return A + Bt;
      }

      /* ---------- BIASES ---------- */
      function biasSvg(level, keys, lim, w) {
        var ss = seasons(), rowH = 26, H = 20 + keys.length * rowH + 40, ml = 70, mr = 50, X = function (v) { return ml + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (w - ml - mr); }, s = '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" role="img" aria-label="Sim bias by stat">', v, step = lim > 15 ? 5 : 5;
        for (v = -lim + (lim % step); v <= lim; v += step) s += '<line class="' + (v === 0 ? 'zl' : 'gl') + '" x1="' + X(v) + '" x2="' + X(v) + '" y1="14" y2="' + (H - 40) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - 26) + '" text-anchor="middle">' + (v > 0 ? '+' : v < 0 ? M : '') + Math.abs(v) + '%</text>';
        if (level === 'player') s += '<rect x="' + X(-5) + '" y="14" width="' + (X(5) - X(-5)) + '" height="' + (H - 54) + '" fill="var(--tx)" opacity=".035"/>';
        s += '<text class="ax" x="' + (ml + (w - ml - mr) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">BIAS % = (SIM ' + M + ' ACTUAL) ÷ ACTUAL · RIGHT = SIM RUNS HIGH</text>';
        keys.forEach(function (k, i) {
          var y = 18 + i * rowH;
          s += '<text class="tk" x="' + (ml - 10) + '" y="' + (y + 14) + '" text-anchor="end" style="fill:var(--tx2)">' + lab(k) + '</text>';
          ss.forEach(function (sn, j) {
            var r = ((C.bias[sn] || {})[level] || []).filter(function (x) { return x.stat === k; })[0]; if (!r) return;
            var last = j === ss.length - 1, flag = level === 'player' && Math.abs(r.bias_pct) > 5, col = last ? (flag ? 'var(--dn)' : 'var(--am)') : (flag ? 'color-mix(in oklab, var(--dn) 50%, transparent)' : 'var(--mu)'), by0 = y + 2 + j * 10;
            s += '<rect x="' + Math.min(X(0), X(r.bias_pct)).toFixed(1) + '" y="' + by0 + '" width="' + Math.max(1, Math.abs(X(r.bias_pct) - X(0))).toFixed(1) + '" height="8" rx="1" fill="' + col + '" opacity="' + (last ? 0.95 : 0.7) + '" data-tip="' + esc(sn + (level === 'team' ? ' team total' : '') + ' · ' + lab(k) + '<br>sim ' + r.sim.toFixed(level === 'team' ? 1 : 3) + ' vs actual ' + r.actual.toFixed(level === 'team' ? 1 : 3) + '<br>bias ' + T.sg(r.bias_pct, 1) + '%' + (r.slope ? ' · slope ' + r.slope.toFixed(2) : '')) + '"/>';
            if (last || flag) s += '<text class="tk" x="' + (r.bias_pct >= 0 ? X(r.bias_pct) + 4 : X(r.bias_pct) - 4) + '" y="' + (by0 + 7.5) + '" text-anchor="' + (r.bias_pct >= 0 ? 'start' : 'end') + '" style="fill:' + (flag ? 'var(--dn)' : 'var(--mu)') + '">' + T.sg(r.bias_pct, 1) + '</text>';
          });
        });
        return s + '</svg>';
      }
      function teamNote() {
        var ss = seasons(), a = ss[0], t = (C.bias[a] || {}).team || [], p = (C.bias[a] || {}).player || [], g = function (arr, k) { return arr.filter(function (x) { return x.stat === k; })[0]; };
        var tr = g(t, 'reb'), ts = g(t, 'stl'), pr = g(p, 'reb'), ps = g(p, 'stl');
        return tr && ts && pr && ps ? 'In ' + esc(a) + ' team-total bias is smaller than player-level bias (rebounds ' + T.sg(tr.bias_pct, 1) + '% vs ' + T.sg(pr.bias_pct, 1) + '%, steals ' + T.sg(ts.bias_pct, 1) + '% vs ' + T.sg(ps.bias_pct, 1) + '%): the engine\'s own verdict is that the sim plays too few bench players, so regulars\' minutes and every counting stat with them run high.' : '';
      }
      function teamHead(cur) {
        var b = C.bias[cur] || {}, ks = ['pts', 'fga', 'oreb', 'dreb', 'reb', 'ast', 'stl', 'blk', 'tov'], ta = 0, pa = 0, k = 0;
        ks.forEach(function (s) { var t = (b.team || []).filter(function (x) { return x.stat === s; })[0], p = (b.player || []).filter(function (x) { return x.stat === s; })[0]; if (t && p) { ta += Math.abs(t.bias_pct); pa += Math.abs(p.bias_pct); k++; } });
        if (!k) return 'No team totals for ' + esc(cur) + '.';
        ta /= k; pa /= k;
        return 'In ' + esc(cur) + ' team totals miss by ' + T.fx(ta, 1) + '% on average against ' + T.fx(pa, 1) + '% for player lines' + (ta < pa ? ': part of the excess is who gets the minutes.' : '.');
      }
      function bias() {
        var ss = seasons(), cur = ss[ss.length - 1], pl = (C.bias[cur] || {}).player || [];
        var hi = pl.filter(function (r) { return r.bias_pct > 4.5 && !/^(dd|td)$/.test(r.stat); }).sort(function (a, b) { return b.bias_pct - a.bias_pct; });
        var head = hi.length ? 'Box lines run high on ' + esc(UI.list(hi.slice(0, 4).map(function (r) { return lab(r.stat) + ' ' + T.sg(r.bias_pct, 1) + '%'; }))) + ' in ' + esc(cur) + '; points are near unbiased.' : 'No box stat runs more than 5% high in ' + esc(cur) + '.';
        var sleg = legend(ss.map(function (s, j) { return [esc(seasonLab(s)), j === ss.length - 1 ? SRC.sim[1] : 'var(--mu)', 'sq']; }).concat([['player-level bias over 5%', 'var(--dn)', 'sq']]));
        var A = UI.section({
          label: 'Player-level bias <i>· sim vs actual per game played</i>', meta: retro(ss.join(' + '), null, 'Mean of the sim\'s per-player projection vs the actual mean over the same player games, per stat.'), head: head,
          body: sleg + '<div class="cs" data-ch="biasp"></div><p class="honest">Positive = the sim\'s box line is too high; the shaded band is ±5%. Steals, blocks and rebounds drift most; points are nearly unbiased (ESPN points slope 1.00 to 1.02) because the excess lands in stats that carry fewer points. Hover a bar for sim, actual and slope.</p>'
        });
        var B = UI.section({
          label: 'Why <i>· team totals by season</i>', meta: retro(ss.join(' + '), null), head: teamHead(cur),
          body: legend(ss.map(function (s, j) { return [esc(seasonLab(s)), j === ss.length - 1 ? SRC.sim[1] : 'var(--mu)', 'sq']; })) + '<div class="cs" data-ch="biast"></div><p class="honest">' + teamNote() + '</p>'
        });
        var tbl = UI.fold({
          label: 'Player table', count: pl.length + ' stats', meta: retro(cur, null), id: 'calb-bias-table',
          body: UI.table({
            cols: [{ k: 'stat', l: 'Stat', fmt: function (v) { return '<span class="lab" style="color:var(--tx2)">' + lab(v) + '</span>'; } },
              { k: 'sim', l: 'Sim mean', num: true, fmt: function (v) { return v.toFixed(v < 1 ? 3 : 2); } }, { k: 'actual', l: 'Actual mean', num: true, fmt: function (v) { return v.toFixed(v < 1 ? 3 : 2); } },
              { k: 'bias_pct', l: 'Bias', num: true, fmt: function (v) { return '<span class="' + (Math.abs(v) > 5 ? 'dn' : 'mu') + '">' + T.sg(v, 1) + '%</span>'; } },
              { k: 'slope', l: 'Slope', num: true, d: 2 }, { k: 'flag', l: 'Flag', fmt: function (v) { return v ? '<span class="tag dn">' + esc(v) + '</span>' : ''; } }],
            rows: pl, dense: true
          }) + '<p class="honest">Slope below 1 means the sim\'s high projections overshoot more than its low ones (regression of actual on projected). Season ' + esc(cur) + '; the other season is in the chart.</p>'
        });
        var v = C.verdicts || {};
        var ver = UI.fold({ label: 'Engine verdicts: box-stat bias and rotation depth', meta: 'built ' + esc(C.built.slice(0, 10)), id: 'calb-verdicts', body: '<div class="md">' + (v.box ? md(v.box) : '') + (v.rot ? '<hr>' + md(v.rot) : '') + '</div>' });
        return '<div class="cb-g2">' + A + B + '</div>' + tbl + ver;
      }

      /* ---------- draw ---------- */
      function draw() {
        stops.forEach(function (f) { f(); }); stops = [];
        var ss = seasons(); if (!ST.season || ss.indexOf(ST.season) < 0) ST.season = T.meta.head && ss.indexOf(T.meta.head.season) >= 0 ? T.meta.head.season : ss[0];
        var S = ST.season, segS = tab === 'bias' ? '' : UI.seg('season', S, ss.map(function (s) { return [s, s === T.meta.season ? s + ' (partial)' : s]; }), 'Season');
        var body = { acc: accuracy, cal: calibration, int: intervals, books: books, bias: bias }[tab](S);
        root.innerHTML = header({ built: T.day(C.built.slice(0, 10)), right: segS, nums: tab !== 'bias' ? heroNums(S) : null }) + body +
          '<p class="honest">Source: ' + esc((C.src && C.src.dash) || 'fantasy kit dashboards') + ' (run ' + esc(C.run) + '). ' + (tab === 'bias' ? 'Both seasons shown; ' + esc(seasonLab(ss[ss.length - 1])) + ' is partial.' : esc(seasonLab(S)) + ' ' + (S === T.meta.season ? 'is a partial season, so its samples are small and noisier.' : 'is a complete season.')) + ' Nothing here is a forecast; it is how past projections performed (retrodictive).</p>';
        if (tab === 'acc') paintGnum(S);
        if (tab === 'cal') { mount('[data-ch=cal]', function (w) { return calSvg(S, w); }); mount('[data-ch=res]', function (w) { return residSvg(S, w); }); }
        if (tab === 'int') { mount('[data-ch=rel]', function (w) { return relSvg(S, w); }); mount('[data-ch=covb]', function (w) { return covSvg(S, w); }); }
        if (tab === 'bias') {
          mount('[data-ch=biasp]', function (w) { return biasSvg('player', ['min', 'pts', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'oreb', 'dreb', 'reb', 'ast', 'stl', 'blk', 'tov', 'pf', 'fp', 'dd'], 25, w); });
          mount('[data-ch=biast]', function (w) { return biasSvg('team', ['pts', 'fga', 'oreb', 'dreb', 'reb', 'ast', 'stl', 'blk', 'tov', 'fp'], 12, w); });
        }
      }
      function onClick(e) {
        if (!C) return;
        var b = e.target.closest('[data-seg=season] button');
        if (b) { ST.season = b.dataset.v; ctx.replace(T.href('CALB', [tab, ST.season])); draw(); }
      }
      root.addEventListener('click', onClick);
      return function () { stops.forEach(function (f) { f(); }); root.removeEventListener('click', onClick); };
    }
  });
})();
