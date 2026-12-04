/* CALB — the hub audits itself (VIEWS-E). Every number is retrodictive (games already played) and comes from data/calb.js.
   Routes: #/CALB[/acc|cal|int|books|bias][/<season>]. Calm, chart-first; each chart states its sample size and season. */
(function () {
  'use strict';
  var D = T.DASH, M = T.MINUS;
  var ST = { season: null };
  var TABS = [['acc', 'Accuracy'], ['cal', 'Calibration'], ['int', 'Intervals'], ['books', 'Books'], ['bias', 'Box biases']];
  var SRC = [['sim', 'Sim', 'var(--ac)'], ['espn', 'ESPN season projection', 'var(--vio)'], ['avg', 'Trailing average', 'var(--mu)']];
  var SL = { pts: 'PTS', reb: 'REB', ast: 'AST', fg3: '3PM', stl: 'STL', blk: 'BLK', tov: 'TO', fga: 'FGA', fta: 'FTA', 'ESPN pts': 'ESPN PTS', min: 'MIN', fgm: 'FGM', tpm: '3PM', tpa: '3PA', ftm: 'FTM', oreb: 'OREB', dreb: 'DREB', pf: 'PF', fp: 'ESPN FP', dd: 'DD', td: 'TD' };

  function css() {
    if (document.getElementById('css-CALB')) return;
    var s = document.createElement('style'); s.id = 'css-CALB';
    s.textContent = [
      '.v-CALB .cb-tiles { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 1px; background: var(--ln); border: 1px solid var(--ln); margin-bottom: 12px; }',
      '.v-CALB .cb-tiles > div { background: var(--pn); padding: 9px 13px 10px; min-width: 0; }',
      '.v-CALB .cb-tiles .big { font-size: 22px; margin: 5px 0 4px; }',
      '.v-CALB .cb-tiles .big small { font: 500 11px var(--mono); color: var(--mu); letter-spacing: 0; margin-left: 6px; }',
      '.v-CALB .cb-tiles .s { font: 11px/1.4 var(--mono); color: var(--mu); }',
      '.v-CALB .cb-tiles .s b { color: var(--tx2); font-weight: 600; }',
      '.v-CALB .g2 { display: grid; gap: 10px; grid-template-columns: minmax(0,1.15fr) minmax(0,1fr); margin-bottom: 10px; align-items: start; }',
      '.v-CALB .g2.even { grid-template-columns: repeat(2, minmax(0,1fr)); }',
      '.v-CALB .mb10 { margin-bottom: 10px; }',
      '.v-CALB .lgd { display: flex; gap: 16px; flex-wrap: wrap; font: 11px var(--mono); color: var(--mu); margin: 0 0 8px; }',
      '.v-CALB .lgd i { display: inline-block; width: 9px; height: 9px; margin-right: 6px; vertical-align: -1px; }',
      '.v-CALB .lgd i.ln { height: 0; border-top: 2px dashed var(--tx2); width: 14px; vertical-align: 3px; background: none; }',
      '.v-CALB .rr { display: grid; grid-template-columns: 62px minmax(100px,1fr) 150px 64px; gap: 12px; align-items: center; padding: 6px 2px; border-bottom: 1px solid var(--ln); }',
      '.v-CALB .rr.h { padding-top: 0; border-bottom-color: var(--ln2); }',
      '.v-CALB .rr .nums { font: 11.5px var(--mono); text-align: right; white-space: nowrap; }',
      '.v-CALB .rr .nums span { display: inline-block; width: 46px; }',
      '.v-CALB .rr .bars { display: flex; flex-direction: column; gap: 2px; }',
      '.v-CALB .rr .bars i { display: block; height: 5px; }',
      '.v-CALB .cs svg, .v-CALB .cw svg { display: block; width: 100%; height: auto; overflow: visible; }',
      '.v-CALB .cs .tk, .v-CALB .cw .tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-CALB .cs .ax, .v-CALB .cw .ax { font: 10.5px var(--mono); fill: var(--mu); letter-spacing: .04em; }',
      '.v-CALB .cs .gl, .v-CALB .cw .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-CALB .cs circle { cursor: help; }',
      '.v-CALB .cs circle:hover, .v-CALB .cw rect:hover { stroke: var(--tx); stroke-width: 1; }',
      '.v-CALB .nrow { display: flex; font: 10px var(--mono); color: var(--dim); margin-top: 2px; }',
      '.v-CALB .nrow span { flex: 1; text-align: center; }',
      '.v-CALB .claim { font: 600 17px/1.35 var(--sans); letter-spacing: -.005em; margin: 2px 0 10px; }',
      '.v-CALB .claim em { font-style: normal; color: var(--sun); }',
      '.v-CALB .tbl td.w, .v-CALB .tbl td.w * { }',
      '.v-CALB .win { color: var(--up); font-weight: 600; }',
      '.v-CALB .md h4 { font: 600 11px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ac); margin: 14px 0 6px; }',
      '.v-CALB .md h3 { font: 600 14px var(--sans); margin: 4px 0 8px; }',
      '.v-CALB .md p, .v-CALB .md li { font: 12px/1.55 var(--sans); color: var(--tx2); margin: 4px 0; }',
      '.v-CALB .md ul, .v-CALB .md ol { margin: 4px 0; padding-left: 20px; }',
      '.v-CALB .md table { border-collapse: collapse; font: 11px var(--mono); margin: 8px 0; }',
      '.v-CALB .md td, .v-CALB .md th { border: 1px solid var(--ln2); padding: 3px 8px; text-align: left; }',
      '.v-CALB .md th { color: var(--mu); font-weight: 600; }',
      '.v-CALB .md code { font: 11px var(--mono); color: var(--tx); background: var(--pn2); padding: 0 3px; }',
      '.v-CALB details { margin-top: 10px; } .v-CALB summary { cursor: pointer; font: 600 10.5px var(--mono); letter-spacing: .08em; color: var(--mu); text-transform: uppercase; }',
      '.v-CALB summary:hover { color: var(--ac); }',
      '@container pane (max-width: 900px) {',
      '  .v-CALB .cb-tiles { grid-template-columns: repeat(2, minmax(0,1fr)); }',
      '  .v-CALB .g2, .v-CALB .g2.even { grid-template-columns: minmax(0,1fr); }',
      '  .v-CALB .rr { grid-template-columns: 52px minmax(60px,1fr) 128px 0; }',
      '  .v-CALB .rr .vs { display: none; }',
      '  .v-CALB .rr .nums span { width: 40px; }',
      '  .v-CALB .cb-tiles .big { font-size: 18px; }',
      '}',
      '@media (max-width: 1100px) { .v-CALB .g2, .v-CALB .g2.even { grid-template-columns: minmax(0,1fr); } .v-CALB .cb-tiles { grid-template-columns: repeat(2, minmax(0,1fr)); } }'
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

  T.view('CALB', {
    name: 'Calibration', desc: 'The hub audits itself: sim vs ESPN vs trailing average, calibration, coverage, books, box biases',
    render: function (root, args, ctx) {
      css();
      var tab = 'acc';
      args.forEach(function (a) {
        var u = String(a).toLowerCase(), n = +a;
        if (TABS.some(function (t) { return t[0] === u; })) tab = u; else if (n >= 1 && n <= TABS.length) tab = TABS[n - 1][0]; else if (/^\d{4}-\d\d$/.test(a)) ST.season = a;
      });
      root.innerHTML = T.head('Calibration', 'CALB', 'the hub audits itself · all retrodictive', T.asof('calb')) + '<div class="ld"><i></i><i></i><i></i><span>Loading the calibration bundle</span></div>';
      var C = null;
      T.calb().then(function (c) {
        if (!alive(root)) return;
        C = c; draw();
      }).catch(function (e) { if (alive(root)) root.innerHTML = T.head('Calibration', 'CALB') + '<div class="empty">Calibration bundle failed to load: ' + esc(e.message) + '</div>'; });

      function seasons() { var s = {}; C.accuracy.forEach(function (r) { s[r.season] = 1; }); return Object.keys(s).sort(); }
      function by(arr, season) { return arr.filter(function (r) { return r.season === season; }); }
      function nSeason(season) { return by(C.by_gnum, season).reduce(function (s, r) { return s + r.n; }, 0); }

      function tiles(S) {
        var acc = by(C.accuracy, S).filter(function (r) { return r.stat === 'ESPN pts'; })[0] || {}, n = nSeason(S);
        var cov = by(C.coverage, S).filter(function (r) { return r.level === 0.8; }), pit = cov.filter(function (r) { return r.method === 'pit'; })[0], nor = cov.filter(function (r) { return r.method === 'normal'; })[0];
        var bk = by(C.books, S).filter(function (r) { return r.stat === 'pts'; })[0];
        var bias = ((C.bias[S] || {}).player || []).filter(function (r) { return r.bias_pct > 4.5 && /^(stl|blk|reb|fga|oreb|dreb)$/.test(r.stat); }).sort(function (a, b) { return b.bias_pct - a.bias_pct; });
        var sr = rm(acc.sim), er = rm(acc.espn), ar = rm(acc.avg);
        return '<div class="cb-tiles">' +
          '<div><div class="lab">Sim RMSE · ESPN pts / game</div><div class="big">' + f2(sr) + '<small>' + T.sg((sr / er - 1) * 100, 0) + '% vs ESPN</small></div><div class="s">ESPN season projection <b>' + f2(er) + '</b> · trailing average <b>' + f2(ar) + '</b><br>' + retro(S, n) + '</div></div>' +
          '<div><div class="lab">80% interval coverage</div><div class="big">' + (pit ? T.pct(pit.covered) : D) + '<small>target 80%</small></div><div class="s">Sim draws\' own quantiles (PIT); a normal from mean and SD covers <b>' + (nor ? T.pct(nor.covered) : D) + '</b><br>' + retro(S, n) + '</div></div>' +
          '<div><div class="lab">Books vs sim · points</div><div class="big ' + (bk && bk.book < bk.sim ? 'dn' : 'up') + '" style="color:var(--sun)">' + (bk ? (bk.book < bk.sim ? 'Books win' : 'Sim wins') : D) + '</div><div class="s">Squared error: book <b>' + (bk ? f2(bk.book) : D) + '</b> vs sim <b>' + (bk ? f2(bk.sim) : D) + '</b> on closing lines<br>' + retro(S, bk && bk.n) + '</div></div>' +
          '<div><div class="lab">Known box biases (player level)</div><div class="big" style="font-size:17px;line-height:1.25">' + (bias.length ? bias.slice(0, 4).map(function (r) { return lab(r.stat) + ' <span class="dn">+' + r.bias_pct.toFixed(1) + '%</span>'; }).join(' · ') : 'none above 4.5%') + '</div><div class="s">Sim mean vs actual per player game; positive = sim runs high<br>' + retro(S, null) + '</div></div></div>';
      }

      /* ---------- ACCURACY ---------- */
      function accuracy(S) {
        var rows = by(C.accuracy, S), n = nSeason(S);
        var order = ['ESPN pts', 'pts', 'reb', 'ast', 'fg3', 'stl', 'blk', 'tov', 'fga', 'fta'];
        rows = order.map(function (k) { return rows.filter(function (r) { return r.stat === k; })[0]; }).filter(Boolean);
        var legend = '<div class="lgd">' + SRC.map(function (s) { return '<span><i style="background:' + s[2] + '"></i>' + s[1] + '</span>'; }).join('') + '<span class="dim">RMSE per player game (√ of the squared-error table)</span></div>';
        var hdr = '<div class="rr h"><span class="lab">Stat</span><span class="lab">RMSE · shortest bar wins</span><span class="nums lab"><span>Sim</span><span>ESPN</span><span>Avg</span></span><span class="lab vs" style="text-align:right">vs ESPN</span></div>';
        var body = rows.map(function (r) {
          var a = rm(r.sim), b = rm(r.espn), c = rm(r.avg), mx = Math.max(a, b, c);
          var d = (a / b - 1) * 100;
          return '<div class="rr"><span class="lab" style="color:' + (r.stat === 'ESPN pts' ? 'var(--ac)' : 'var(--tx2)') + '">' + lab(r.stat) + '</span><span class="bars"><i style="width:' + (a / mx * 100).toFixed(1) + '%;background:var(--ac)"></i><i style="width:' + (b / mx * 100).toFixed(1) + '%;background:var(--vio)"></i><i style="width:' + (c / mx * 100).toFixed(1) + '%;background:var(--mu)"></i></span>' +
            '<span class="nums"><span class="b">' + f2(a) + '</span><span class="mu">' + f2(b) + '</span><span class="mu">' + f2(c) + '</span></span><span class="nums vs ' + T.cls(-d, 0.5) + '">' + T.sg(d, 1) + '%</span></div>';
        }).join('');
        var A = T.panel({ title: 'Error by stat', code: 'RMSE', right: retro(S, n, 'Sim, ESPN and trailing average projections scored on the same player games.'), body: legend + hdr + body + '<div class="honest">Sample: ' + N(n) + ' player games in ' + esc(S) + '. ' + accNote(rows) + ' Lower is better.</div>' });
        var gn = by(C.by_gnum, S), mn = by(C.by_min, S);
        var B = T.panel({ title: 'Error by games into the season', code: 'RMSE', right: retro(S, n, 'ESPN-points RMSE grouped by the player\'s game number.'), body: '<div data-ch="gnum"></div><div class="nrow" data-nrow="gnum"></div><div class="honest">ESPN points RMSE by game number (player games, bins of 10). Early bins have no season history, so trailing averages lean on last year. ' + esc(S) + ' covers ' + gn.length + ' bins.</div>' });
        var mxm = 0; mn.forEach(function (r) { mxm = Math.max(mxm, r.sim, r.avg); });
        var Cc = T.panel({
          title: 'Error by minutes tier', code: 'RMSE', right: retro(S, mn.reduce(function (s, r) { return s + r.n; }, 0), 'ESPN-points RMSE grouped by the player\'s actual minutes tier.'),
          body: '<div class="lgd"><span><i style="background:var(--ac)"></i>Sim</span><span><i style="background:var(--mu)"></i>Trailing average</span></div>' + mn.map(function (r) {
            return '<div class="rr" style="grid-template-columns:62px minmax(100px,1fr) 100px 64px"><span class="lab" style="color:var(--tx2)">' + esc(r.tier) + ' min</span><span class="bars"><i style="width:' + (r.sim / mxm * 100).toFixed(1) + '%;background:var(--ac)"></i><i style="width:' + (r.avg / mxm * 100).toFixed(1) + '%;background:var(--mu)"></i></span><span class="nums"><span class="b">' + f2(r.sim) + '</span><span class="mu">' + f2(r.avg) + '</span></span><span class="nums dim">n ' + N(r.n) + '</span></div>';
          }).join('') + '<div class="honest">Minutes tier is the minutes he actually played, which the projection did not know: low tiers are partly garbage-time and DNP-adjacent cases. The sim\'s edge over the trailing average is smallest for the heaviest minutes.</div>'
        });
        return '<div class="g2 even">' + A + '<div style="display:flex;flex-direction:column;gap:10px">' + B + Cc + '</div></div>';
      }
      function accNote(rows) {
        var lose = rows.filter(function (r) { return r.sim > Math.min(r.espn, r.avg); }).map(function (r) { return lab(r.stat); });
        return lose.length ? 'The sim has the lowest error on every stat shown except ' + lose.join(', ') + '.' : 'The sim has the lowest error of the three on every stat shown.';
      }
      function paintGnum(S) {
        var el = root.querySelector('[data-ch=gnum]'); if (!el) return;
        var g = by(C.by_gnum, S), x = g.map(function (r, i) { return i; });
        T.chart(el, {
          h: 220, zero: false, yfmt: function (v) { return v.toFixed(1); }, xfmt: function (v) { return 'games ' + (g[Math.round(v)] ? g[Math.round(v)].g : ''); },
          xticks: function () { return g.map(function (r, i) { return { x: i, label: r.g }; }); },
          series: [{ name: 'Sim', x: x, y: g.map(function (r) { return r.sim; }), color: 'var(--ac)', w: 2 }, { name: 'ESPN', x: x, y: g.map(function (r) { return r.espn; }), color: 'var(--vio)' }, { name: 'Avg', x: x, y: g.map(function (r) { return r.avg; }), color: 'var(--mu)' }]
        });
        var nr = root.querySelector('[data-nrow=gnum]'); if (nr) nr.innerHTML = g.map(function (r) { return '<span>n ' + N(r.n) + '</span>'; }).join('');
      }

      /* ---------- CALIBRATION ---------- */
      function calSvg(S, showScatter) {
        var W = 760, H = 430, ml = 44, mr = 14, mt = 10, mb = 38, hi = 60, X = function (v) { return ml + v / hi * (W - ml - mr); }, Y = function (v) { return mt + (1 - v / hi) * (H - mt - mb); }, s = '<svg viewBox="0 0 ' + W + ' ' + H + '">', v;
        for (v = 0; v <= hi; v += 10) s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><line class="gl" y1="' + mt + '" y2="' + (H - mb) + '" x1="' + X(v) + '" x2="' + X(v) + '" opacity=".5"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v + '</text><text class="tk" x="' + X(v) + '" y="' + (H - mb + 14) + '" text-anchor="middle">' + v + '</text>';
        s += '<text class="ax" x="' + (ml + (W - ml - mr) / 2) + '" y="' + (H - 4) + '" text-anchor="middle">PROJECTED ESPN POINTS PER GAME</text><text class="ax" transform="translate(11 ' + (mt + (H - mt - mb) / 2) + ') rotate(-90)" text-anchor="middle">ACTUAL</text>';
        if (showScatter) by(C.scatter, S).forEach(function (r) { if (r.proj > 0 && r.proj < hi && r.actual < hi && r.actual > -5) s += '<circle cx="' + X(r.proj).toFixed(1) + '" cy="' + Y(Math.max(0, r.actual)).toFixed(1) + '" r="1.5" fill="var(--ac)" opacity=".13" style="pointer-events:none"/>'; });
        s += '<line x1="' + X(0) + '" y1="' + Y(0) + '" x2="' + X(hi) + '" y2="' + Y(hi) + '" stroke="var(--tx2)" stroke-dasharray="4 4"/>';
        var order = ['avg', 'espn', 'sim'];
        order.forEach(function (src) {
          var col = SRC.filter(function (q) { return q[0] === src; })[0][2], pts = C.calibration.filter(function (r) { return r.season === S && r.source === src; });
          if (!pts.length) return;
          s += '<path d="' + pts.map(function (r, i) { return (i ? 'L' : 'M') + X(r.proj).toFixed(1) + ' ' + Y(r.actual).toFixed(1); }).join('') + '" fill="none" stroke="' + col + '" stroke-width="' + (src === 'sim' ? 1.8 : 1.1) + '" opacity="' + (src === 'sim' ? 1 : 0.7) + '"/>';
          pts.forEach(function (r) { s += '<circle cx="' + X(r.proj).toFixed(1) + '" cy="' + Y(r.actual).toFixed(1) + '" r="' + (2.6 + Math.sqrt(r.n) / 14).toFixed(1) + '" fill="' + col + '" fill-opacity=".85" stroke="#08080a" data-tip="' + esc(src.toUpperCase() + ' bucket ' + binLab(r.bin) + '<br>n ' + N(r.n) + ' · projected ' + r.proj.toFixed(1) + ' · actual ' + r.actual.toFixed(1) + '<br>miss ' + T.sg(r.actual - r.proj, 1) + ' · SD ' + r.sd.toFixed(1)) + '"/>'; });
        });
        return s + '</svg>';
      }
      function residSvg(S) {
        var rs = by(C.resid, S), W = 600, H = 250, ml = 34, mr = 10, mt = 10, mb = 30, mx = 0, tot = 0, tot2 = 0;
        rs.forEach(function (r) { mx = Math.max(mx, r.sim, r.avg); tot += r.sim; tot2 += r.avg; });
        if (!rs.length) return '';
        var lo = rs[0].resid - 1, hi = rs[rs.length - 1].resid + 1, X = function (v) { return ml + (v - lo) / (hi - lo) * (W - ml - mr); }, Y = function (v) { return mt + (1 - v / mx) * (H - mt - mb); }, bw = (W - ml - mr) / (hi - lo) * 2 - 1, s = '<svg viewBox="0 0 ' + W + ' ' + H + '">', v;
        for (v = -40; v <= 40; v += 20) s += '<line class="gl" x1="' + X(v) + '" x2="' + X(v) + '" y1="' + mt + '" y2="' + (H - mb) + '" opacity="' + (v === 0 ? 1 : 0.5) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - mb + 14) + '" text-anchor="middle">' + (v > 0 ? '+' : v < 0 ? M : '') + Math.abs(v) + '</text>';
        s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>';
        rs.forEach(function (r) { s += '<rect x="' + (X(r.resid) - bw / 2).toFixed(1) + '" y="' + Y(r.sim).toFixed(1) + '" width="' + Math.max(1, bw).toFixed(1) + '" height="' + (Y(0) - Y(r.sim)).toFixed(1) + '" fill="var(--ac)" opacity=".55" data-tip="' + esc('Residual ' + r.resid + ' to ' + (r.resid + 2) + '<br>sim ' + N(r.sim) + ' · trailing avg ' + N(r.avg)) + '"/>'; });
        s += '<path d="' + rs.map(function (r, i) { return (i ? 'L' : 'M') + X(r.resid).toFixed(1) + ' ' + Y(r.avg).toFixed(1); }).join('') + '" fill="none" stroke="var(--mu)" stroke-width="1.2"/>';
        s += '<text class="ax" x="' + (ml + (W - ml - mr) / 2) + '" y="' + (H - 4) + '" text-anchor="middle">ACTUAL ' + M + ' PROJECTED ESPN POINTS (BINS OF 2)</text>';
        return { svg: s + '</svg>', n: tot, n2: tot2 };
      }
      function calibration(S) {
        var n = nSeason(S), sc = by(C.scatter, S).length;
        var chart = T.panel({
          title: 'Projected vs actual, by bucket', code: 'CAL', right: retro(S, n, 'Player games bucketed by their projection; mean projection vs mean actual ESPN points.'),
          body: '<div class="lgd">' + SRC.map(function (s) { return '<span><i style="background:' + s[2] + '"></i>' + s[1] + '</span>'; }).join('') + '<span><i class="ln"></i>perfect (45°)</span><span class="dim">dot area ∝ bucket size · ' + N(sc) + ' faint dots = a random sample of sim player games</span></div><div class="cs" data-ch="cal"></div>' +
            '<div class="honest">Points on the dashed line mean the average actual equals the average projection for that bucket. Below the line = the projection ran high. ' + calNote(S) + '</div>'
        });
        var rows = by(C.calibration, S), bins = []; rows.filter(function (r) { return r.source === 'sim'; }).forEach(function (r) { bins.push(r.bin); });
        function pick(src, bin) { return rows.filter(function (r) { return r.source === src && r.bin === bin; })[0]; }
        var tb = bins.map(function (b) {
          var a = pick('sim', b), e = pick('espn', b), c = function (r) { return r ? '<td class="n">' + N(r.n) + '</td><td class="n">' + r.proj.toFixed(1) + '</td><td class="n">' + r.actual.toFixed(1) + '</td><td class="n ' + T.cls(r.actual - r.proj, 0.4) + '">' + T.sg(r.actual - r.proj, 1) + '</td>' : '<td colspan="4"></td>'; };
          return '<tr><td>' + esc(binLab(b)) + '</td>' + c(a) + c(e) + '</tr>';
        }).join('');
        var table = T.panel({
          title: 'Bucket table', code: 'CAL', right: retro(S, n), flush: true,
          body: '<table class="grid dense"><thead><tr><th>Projected</th><th class="n" colspan="4" style="color:var(--ac)">Sim · n · proj · actual · miss</th><th class="n" colspan="4" style="color:var(--vio)">ESPN · n · proj · actual · miss</th></tr></thead><tbody>' + tb + '</tbody></table><div class="honest" style="margin:8px 10px">Each source is bucketed by its own projection, so n differs between the two. Miss = actual − projected (positive = projection too low).</div>'
        });
        var rh = residSvg(S);
        var hist = T.panel({
          title: 'Residual histogram', code: 'RES', right: retro(S, rh && rh.n, 'Actual minus projected ESPN points per player game, bins of 2 points.'),
          body: '<div class="lgd"><span><i style="background:var(--ac);opacity:.6"></i>Sim</span><span><i style="background:var(--mu)"></i>Trailing average (line)</span><span class="dim">n ' + N(rh && rh.n) + ' (sim) · ' + N(rh && rh.n2) + ' (avg), season ' + esc(S) + '; tails clipped at ±40</span></div><div class="cw">' + (rh ? rh.svg : '') + '</div><div class="honest">Fantasy points per game are right-skewed: most misses are small and negative, a few big games sit in the right tail. The sim\'s residuals are tighter than the trailing average\'s through the middle.</div>'
        });
        return '<div class="g2"><div>' + chart + '</div><div style="display:flex;flex-direction:column;gap:10px">' + table + hist + '</div></div>';
      }
      function calNote(S) {
        var g = function (src) { return C.calibration.filter(function (r) { return r.season === S && r.source === src; }); };
        var e = g('espn')[0], m = g('sim').reduce(function (a, r) { return Math.max(a, Math.abs(r.actual - r.proj)); }, 0);
        return 'The sim\'s worst bucket misses by ' + m.toFixed(1) + ' pts' + (e ? '; ESPN\'s lowest bucket (' + binLab(e.bin) + ') projected ' + e.proj.toFixed(1) + ' and got ' + e.actual.toFixed(1) + '' : '') + '.';
      }
      function paintCal(S) {
        var el = root.querySelector('[data-ch=cal]'); if (el) el.innerHTML = calSvg(S, true);
      }

      /* ---------- INTERVALS ---------- */
      function relSvg(S) {
        var cv = by(C.coverage, S), W = 640, H = 380, ml = 44, mr = 16, mt = 12, mb = 38, lo = 0.4, hi = 1, X = function (v) { return ml + (v - lo) / (hi - lo) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (H - mt - mb); }, s = '<svg viewBox="0 0 ' + W + ' ' + H + '">', v;
        for (v = 0.4; v <= 1.0001; v += 0.1) s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><line class="gl" y1="' + mt + '" y2="' + (H - mb) + '" x1="' + X(v) + '" x2="' + X(v) + '" opacity=".5"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + Math.round(v * 100) + '</text><text class="tk" x="' + X(v) + '" y="' + (H - mb + 14) + '" text-anchor="middle">' + Math.round(v * 100) + '</text>';
        s += '<text class="ax" x="' + (ml + (W - ml - mr) / 2) + '" y="' + (H - 4) + '" text-anchor="middle">NOMINAL LEVEL, %</text><text class="ax" transform="translate(11 ' + (mt + (H - mt - mb) / 2) + ') rotate(-90)" text-anchor="middle">ACTUALLY COVERED, %</text>';
        s += '<line x1="' + X(lo) + '" y1="' + Y(lo) + '" x2="' + X(hi) + '" y2="' + Y(hi) + '" stroke="var(--tx2)" stroke-dasharray="4 4"/>';
        [['normal', 'var(--vio)', 'Normal: mean ± z·SD'], ['pit', 'var(--ac)', 'Sim draws (PIT)']].forEach(function (m) {
          var pts = cv.filter(function (r) { return r.method === m[0]; }).sort(function (a, b) { return a.level - b.level; });
          if (!pts.length) return;
          s += '<path d="' + pts.map(function (r, i) { return (i ? 'L' : 'M') + X(r.level).toFixed(1) + ' ' + Y(r.covered).toFixed(1); }).join('') + '" fill="none" stroke="' + m[1] + '" stroke-width="' + (m[0] === 'pit' ? 2 : 1.2) + '"/>';
          pts.forEach(function (r) { s += '<circle cx="' + X(r.level).toFixed(1) + '" cy="' + Y(r.covered).toFixed(1) + '" r="4" fill="' + m[1] + '" stroke="#08080a" data-tip="' + esc(m[2] + '<br>' + Math.round(r.level * 100) + '% interval covered ' + Math.round(r.covered * 100) + '%') + '"/>'; });
        });
        var p80 = cv.filter(function (r) { return r.method === 'pit' && r.level === 0.8; })[0];
        if (p80) s += '<text class="tk" x="' + (X(0.8) + 8) + '" y="' + (Y(p80.covered) + 15) + '" fill="var(--ac)" style="fill:var(--ac);font-weight:600">80% → ' + Math.round(p80.covered * 100) + '%</text>';
        return s + '</svg>';
      }
      function relNote(S) {
        var cv = by(C.coverage, S), g = function (m, l) { var r = cv.filter(function (x) { return x.method === m && x.level === l; })[0]; return r ? Math.round(r.covered * 100) + '%' : D; };
        return 'Sim draws: 50% covers ' + g('pit', 0.5) + ', 80% covers ' + g('pit', 0.8) + ', 90% covers ' + g('pit', 0.9) + ', 95% covers ' + g('pit', 0.95) + '. A normal from the same mean and SD: ' + g('normal', 0.8) + ' at 80%, ' + g('normal', 0.95) + ' at 95%.';
      }
      function covBars(S) {
        var rs = by(C.coverage_by_proj, S), W = 640, H = 270, ml = 38, mr = 62, mt = 12, mb = 52, lo = 0.5, hi = 1, X = function (i) { return ml + (i + 0.5) / rs.length * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (H - mt - mb); }, bw = (W - ml - mr) / rs.length * 0.62, s = '<svg viewBox="0 0 ' + W + ' ' + H + '">', v;
        for (v = 0.5; v <= 1.0001; v += 0.1) s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + Math.round(v * 100) + '%</text>';
        s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0.8) + '" y2="' + Y(0.8) + '" stroke="var(--tx2)" stroke-dasharray="4 4"/><text class="tk" x="' + (W - mr + 6) + '" y="' + (Y(0.8) + 3) + '" style="fill:var(--tx2)">target 80%</text>';
        rs.forEach(function (r, i) {
          var off = Math.abs(r.cov80 - 0.8) > 0.04;
          s += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + Y(r.cov80).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (Y(lo) - Y(r.cov80)).toFixed(1) + '" fill="' + (off ? 'var(--sun)' : 'var(--ac)') + '" opacity=".7" data-tip="' + esc('Projection ' + binLab(r.bin) + ' pts<br>80% interval covered ' + Math.round(r.cov80 * 100) + '% · width ' + r.width80.toFixed(1) + ' pts<br>n ' + N(r.n)) + '"/><text class="tk" x="' + X(i).toFixed(1) + '" y="' + (Y(r.cov80) - 4).toFixed(1) + '" text-anchor="middle" style="fill:var(--tx2)">' + Math.round(r.cov80 * 100) + '</text><text class="tk" x="' + X(i).toFixed(1) + '" y="' + (H - mb + 13) + '" text-anchor="middle">' + esc(binLab(r.bin)) + '</text><text class="tk" x="' + X(i).toFixed(1) + '" y="' + (H - mb + 26) + '" text-anchor="middle" style="fill:var(--dim)">±' + (r.width80 / 2).toFixed(0) + '</text><text class="tk" x="' + X(i).toFixed(1) + '" y="' + (H - mb + 39) + '" text-anchor="middle" style="fill:var(--dim)">n ' + (r.n >= 1000 ? (r.n / 1000).toFixed(1) + 'k' : r.n) + '</text>';
        });
        return s + '<text class="tk" x="' + (ml - 6) + '" y="' + (H - mb + 26) + '" text-anchor="end" style="fill:var(--dim)"></text></svg>';
      }
      function covNote(S) {
        var rs = by(C.coverage_by_proj, S).filter(function (r) { return r.n >= 200; }); if (!rs.length) return '';
        var lo = rs.reduce(function (a, r) { return r.cov80 < a.cov80 ? r : a; }, rs[0]), hi = rs.reduce(function (a, r) { return r.cov80 > a.cov80 ? r : a; }, rs[0]);
        return 'Among buckets with 200+ games, 80% coverage runs from ' + Math.round(lo.cov80 * 100) + '% (projection ' + binLab(lo.bin) + ') to ' + Math.round(hi.cov80 * 100) + '% (' + binLab(hi.bin) + ').';
      }
      function intervals(S) {
        var n = nSeason(S), cv = by(C.coverage_by_proj, S), nn = cv.reduce(function (s, r) { return s + r.n; }, 0);
        var A = T.panel({
          title: 'Do the intervals mean what they say?', code: 'COV', right: retro(S, n, 'Share of actual ESPN-point outcomes inside the sim\'s central interval, by nominal level.'),
          body: '<div class="lgd"><span><i style="background:var(--ac)"></i>Sim draws (PIT)</span><span><i style="background:var(--vio)"></i>Normal: mean ± z·SD</span><span><i class="ln"></i>calibrated</span></div><div class="cs" data-ch="rel"></div><div class="honest">A calibrated forecast sits on the dashed line. ' + relNote(S) + ' Sample ' + N(n) + ' player games, ' + esc(S) + '.</div>'
        });
        var B = T.panel({
          title: '80% interval coverage by projection bucket', code: 'COV', right: retro(S, nn, 'Each bar: share of games whose actual points landed inside the sim 80% interval, bucketed by projection.'),
          body: '<div class="lgd"><span><i style="background:var(--ac)"></i>within 4 pts of 80%</span><span><i style="background:var(--sun)"></i>further off</span><span class="dim">under each bar: bucket (proj. pts) · half-width of the 80% interval · n</span></div><div class="cw" data-ch="covb"></div><div class="honest">' + covNote(S) + ' Bars are only as reliable as their n: the last buckets hold far fewer games. Season ' + esc(S) + '.</div>'
        });
        return '<div class="g2 even"><div>' + A + '</div><div>' + B + '</div></div>';
      }

      /* ---------- BOOKS ---------- */
      function books(S) {
        var out = '', claims = ['2025-26', '2026-27'].map(function (s) {
          var r = by(C.books, s).filter(function (x) { return x.stat === 'pts'; })[0];
          return r ? s + ': book ' + f2(r.book) + ' vs sim ' + f2(r.sim) + ' (n ' + N(r.n) + ')' : null;
        }).filter(Boolean);
        out += '<div class="claim"><em>Books beat the sim on points.</em> Sportsbook closing lines had a lower squared error than the sim on player points in every season shown (' + claims.join('; ') + '). The sim\'s edge over ESPN and a trailing average does not extend to the market.</div>';
        var rows = by(C.books, S), n = rows.reduce(function (m, r) { return Math.max(m, r.n); }, 0);
        var mx = 0; rows.forEach(function (r) { mx = Math.max(mx, r.book, r.sim, r.avg); });
        var tb = rows.map(function (r) {
          var bw = r.book < r.sim, d = (r.sim / r.book - 1) * 100;
          return '<tr><td><span class="lab" style="color:var(--tx2)">' + lab(r.stat) + '</span></td><td class="n">' + N(r.n) + '</td><td class="n ' + (bw ? 'win' : '') + '">' + f2(r.book) + '</td><td class="n ' + (bw ? '' : 'win') + '">' + f2(r.sim) + '</td><td class="n mu">' + f2(r.avg) + '</td><td class="n mu">' + f2(Math.sqrt(r.book)) + ' / ' + f2(Math.sqrt(r.sim)) + '</td><td class="n ' + (d > 0 ? 'dn' : 'up') + '">' + T.sg(d, 1) + '%</td><td>' + (bw ? '<span class="tag am">BOOKS</span>' : '<span class="tag up">SIM</span>') + '</td></tr>';
        }).join('');
        var legend = '<div class="lgd"><span><i style="background:var(--sun)"></i>Book closing line</span><span><i style="background:var(--ac)"></i>Sim</span><span><i style="background:var(--mu)"></i>Trailing average</span><span class="dim">mean squared error per player game, lower is better</span></div>';
        var bars = rows.map(function (r) {
          return '<div class="rr" style="grid-template-columns:62px minmax(100px,1fr) 150px 64px"><span class="lab" style="color:var(--tx2)">' + lab(r.stat) + '</span><span class="bars"><i style="width:' + (r.book / mx * 100).toFixed(1) + '%;background:var(--sun)"></i><i style="width:' + (r.sim / mx * 100).toFixed(1) + '%;background:var(--ac)"></i><i style="width:' + (r.avg / mx * 100).toFixed(1) + '%;background:var(--mu)"></i></span><span class="nums"><span>' + f2(r.book) + '</span><span class="b">' + f2(r.sim) + '</span><span class="mu">' + f2(r.avg) + '</span></span><span class="nums dim">n ' + N(r.n) + '</span></div>';
        }).join('');
        var A = T.panel({ title: 'Sim vs the book, squared error', code: 'BOOK', right: retro(S, n, 'Games with sportsbook closing props (consensus main line); the sim projection for the same games.') + ' ' + T.asof('books'), body: legend + bars + '<div class="honest">Each stat scored only on games that had a closing prop, so n differs by stat. Prop lines exist for a subset of players (mostly rotation regulars), so these samples are not the whole league.</div>' });
        var Bt = T.panel({
          title: 'Sim vs book table', code: 'BOOK', right: retro(S, n), flush: true,
          body: '<table class="grid dense"><thead><tr><th>Stat</th><th class="n">n</th><th class="n sun">Book MSE</th><th class="n" style="color:var(--ac)">Sim MSE</th><th class="n">Avg MSE</th><th class="n">RMSE book / sim</th><th class="n">Sim vs book</th><th>Better</th></tr></thead><tbody>' + tb + '</tbody></table>' +
            '<div class="honest" style="margin:8px 10px">' + booksNote(S) + '</div>'
        });
        return out + '<div class="g2 even"><div>' + A + '</div><div>' + Bt + '</div></div>';
      }
      function booksNote(S) {
        var rows = by(C.books, S), bw = rows.filter(function (r) { return r.book < r.sim; }).map(function (r) { return lab(r.stat); }), sw = rows.filter(function (r) { return r.book >= r.sim; }).map(function (r) { return lab(r.stat); });
        return esc(S) + ': books ahead on ' + (bw.join(', ') || 'none') + (sw.length ? '; sim ahead on ' + sw.join(', ') : '') + '. The headline check is points, the stat the market prices best; stat-by-stat results swing between seasons, so only the points result is repeated.';
      }

      /* ---------- BIASES ---------- */
      function biasSvg(level) {
        var ss = seasons(), keys = ['min', 'pts', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'oreb', 'dreb', 'reb', 'ast', 'stl', 'blk', 'tov', 'pf', 'fp', 'dd'], W = 700, rowH = 26, H = 20 + keys.length * rowH + 22, ml = 70, mr = 20, lim = 25;
        var X = function (v) { return ml + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (W - ml - mr); }, s = '<svg viewBox="0 0 ' + W + ' ' + H + '">', v;
        for (v = -20; v <= 20; v += 5) s += '<line class="gl" x1="' + X(v) + '" x2="' + X(v) + '" y1="14" y2="' + (H - 22) + '" opacity="' + (v === 0 ? 1 : 0.4) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - 8) + '" text-anchor="middle">' + (v > 0 ? '+' : v < 0 ? M : '') + Math.abs(v) + '%</text>';
        s += '<rect x="' + X(-5) + '" y="14" width="' + (X(5) - X(-5)) + '" height="' + (H - 36) + '" fill="var(--up)" opacity=".05"/>';
        keys.forEach(function (k, i) {
          var y = 18 + i * rowH;
          s += '<text class="tk" x="' + (ml - 10) + '" y="' + (y + 14) + '" text-anchor="end" style="fill:var(--tx2)">' + lab(k) + '</text>';
          ss.forEach(function (sn, j) {
            var r = ((C.bias[sn] || {})[level] || []).filter(function (x) { return x.stat === k; })[0]; if (!r) return;
            var flag = Math.abs(r.bias_pct) > 5, col = j === ss.length - 1 ? (flag ? 'var(--dn)' : 'var(--ac)') : (flag ? '#ff5d5d88' : 'var(--mu)'), by0 = y + 2 + j * 10;
            s += '<rect x="' + Math.min(X(0), X(r.bias_pct)).toFixed(1) + '" y="' + by0 + '" width="' + Math.abs(X(r.bias_pct) - X(0)).toFixed(1) + '" height="8" fill="' + col + '" opacity="' + (j === ss.length - 1 ? 0.9 : 0.65) + '" data-tip="' + esc(sn + ' · ' + lab(k) + '<br>sim ' + r.sim.toFixed(3) + ' vs actual ' + r.actual.toFixed(3) + '<br>bias ' + T.sg(r.bias_pct, 1) + '%' + (r.slope ? ' · slope ' + r.slope.toFixed(2) : '')) + '"/>';
            if (Math.abs(r.bias_pct) > 5 || j === ss.length - 1) s += '<text class="tk" x="' + (r.bias_pct >= 0 ? X(r.bias_pct) + 4 : X(r.bias_pct) - 4) + '" y="' + (by0 + 7.5) + '" text-anchor="' + (r.bias_pct >= 0 ? 'start' : 'end') + '" style="fill:' + (flag ? 'var(--dn)' : 'var(--dim)') + '">' + T.sg(r.bias_pct, 1) + '</text>';
          });
        });
        return s + '</svg>';
      }
      function bias() {
        var ss = seasons(), cur = ss[ss.length - 1], pl = (C.bias[cur] || {}).player || [];
        var hi = pl.filter(function (r) { return r.bias_pct > 4.5 && !/^(dd|td)$/.test(r.stat); }).sort(function (a, b) { return b.bias_pct - a.bias_pct; }).slice(0, 8).map(function (r) { return lab(r.stat) + ' ' + T.sg(r.bias_pct, 1) + '%'; });
        var out = '<div class="claim">The box lines run high on <em>' + (hi.join(', ') || 'no stat above 5%') + '</em> in ' + esc(cur) + ' (player level, sim mean vs actual per game played; the flag threshold is 5%).</div>';
        out += '<div class="g2 even">' + T.panel({
          title: 'Player-level bias, sim vs actual', code: 'BIAS', right: retro(ss.join(' + '), null, 'Mean of the sim\'s per-player projection vs the actual mean over the same player games, per stat.'),
          body: '<div class="lgd">' + ss.map(function (s, j) { return '<span><i style="background:' + (j === ss.length - 1 ? 'var(--ac)' : 'var(--mu)') + '"></i>' + esc(seasonLab(s)) + '</span>'; }).join('') + '<span><i style="background:var(--dn)"></i>over 5%</span><span class="dim">bias % = (sim − actual) ÷ actual</span></div><div class="cw">' + biasSvg('player') + '</div><div class="honest">Positive = the sim\'s box line is too high. Steals, blocks and rebounds are the stats that drift most; points are nearly unbiased (ESPN points slope 1.00 to 1.02) because the excess lands in stats that carry fewer points. Hover a bar for sim, actual and slope.</div>'
        }) + T.panel({
          title: 'Why: team totals by season', code: 'BIAS', right: retro(ss.join(' + '), null),
          body: '<div class="cw">' + biasSvgTeam() + '</div><div class="honest">' + teamNote() + ' Notes below are the engine\'s own verdicts (' + esc(C.built.slice(0, 10)) + ').</div>'
        }) + '</div>';
        out += T.panel({
          title: 'Player table', code: 'BIAS', right: retro(cur, null), flush: true,
          body: '<table class="grid dense"><thead><tr><th>Stat</th><th class="n">Sim mean</th><th class="n">Actual mean</th><th class="n">Bias</th><th class="n">Slope</th><th>Flag</th></tr></thead><tbody>' + pl.map(function (r) {
            return '<tr><td><span class="lab" style="color:var(--tx2)">' + lab(r.stat) + '</span></td><td class="n">' + r.sim.toFixed(r.sim < 1 ? 3 : 2) + '</td><td class="n">' + r.actual.toFixed(r.actual < 1 ? 3 : 2) + '</td><td class="n ' + (Math.abs(r.bias_pct) > 5 ? 'dn' : 'mu') + '">' + T.sg(r.bias_pct, 1) + '%</td><td class="n mu">' + (r.slope == null ? D : r.slope.toFixed(2)) + '</td><td>' + (r.flag ? '<span class="tag dn">' + esc(r.flag) + '</span>' : '') + '</td></tr>';
          }).join('') + '</tbody></table><div class="honest" style="margin:8px 10px">Slope below 1 means the sim\'s high projections overshoot more than its low ones (regression of actual on projected). Season ' + esc(cur) + '; the other season is in the chart above.</div>'
        });
        var v = C.verdicts || {};
        out += '<details open><summary>Engine verdicts: box-stat bias and rotation depth</summary><div class="md">' + (v.box ? md(v.box) : '') + (v.rot ? '<hr style="border:0;border-top:1px solid var(--ln2);margin:14px 0">' + md(v.rot) : '') + '</div></details>';
        return out;
      }
      function teamNote() {
        var ss = seasons(), a = ss[0], t = (C.bias[a] || {}).team || [], p = (C.bias[a] || {}).player || [], g = function (arr, k) { return arr.filter(function (x) { return x.stat === k; })[0]; };
        var tr = g(t, 'reb'), ts = g(t, 'stl'), pr = g(p, 'reb'), ps = g(p, 'stl');
        return tr && ts && pr && ps ? 'In ' + esc(a) + ' team-total bias is smaller than player-level bias (rebounds ' + T.sg(tr.bias_pct, 1) + '% vs ' + T.sg(pr.bias_pct, 1) + '%, steals ' + T.sg(ts.bias_pct, 1) + '% vs ' + T.sg(ps.bias_pct, 1) + '%): the engine\'s own verdict is that the sim plays too few bench players, so regulars\' minutes and every counting stat with them run high.' : '';
      }
      function biasSvgTeam() {
        var ss = seasons(), keys = ['pts', 'fga', 'oreb', 'dreb', 'reb', 'ast', 'stl', 'blk', 'tov', 'fp'], W = 700, rowH = 26, H = 20 + keys.length * rowH + 22, ml = 70, mr = 20, lim = 12;
        var X = function (v) { return ml + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (W - ml - mr); }, s = '<svg viewBox="0 0 ' + W + ' ' + H + '">', v;
        for (v = -10; v <= 10; v += 5) s += '<line class="gl" x1="' + X(v) + '" x2="' + X(v) + '" y1="14" y2="' + (H - 22) + '" opacity="' + (v === 0 ? 1 : 0.4) + '"/><text class="tk" x="' + X(v) + '" y="' + (H - 8) + '" text-anchor="middle">' + (v > 0 ? '+' : v < 0 ? M : '') + Math.abs(v) + '%</text>';
        keys.forEach(function (k, i) {
          var y = 18 + i * rowH; s += '<text class="tk" x="' + (ml - 10) + '" y="' + (y + 14) + '" text-anchor="end" style="fill:var(--tx2)">' + lab(k) + '</text>';
          ss.forEach(function (sn, j) {
            var r = ((C.bias[sn] || {}).team || []).filter(function (x) { return x.stat === k; })[0]; if (!r) return;
            var by0 = y + 2 + j * 10, flag = Math.abs(r.bias_pct) > 5;
            s += '<rect x="' + Math.min(X(0), X(r.bias_pct)).toFixed(1) + '" y="' + by0 + '" width="' + Math.abs(X(r.bias_pct) - X(0)).toFixed(1) + '" height="8" fill="' + (j === ss.length - 1 ? (flag ? 'var(--dn)' : 'var(--ac)') : 'var(--mu)') + '" opacity="' + (j === ss.length - 1 ? 0.9 : 0.65) + '" data-tip="' + esc(sn + ' team total · ' + lab(k) + '<br>sim ' + r.sim.toFixed(1) + ' vs actual ' + r.actual.toFixed(1) + ' · ' + T.sg(r.bias_pct, 1) + '%') + '"/><text class="tk" x="' + (r.bias_pct >= 0 ? X(r.bias_pct) + 4 : X(r.bias_pct) - 4) + '" y="' + (by0 + 7.5) + '" text-anchor="' + (r.bias_pct >= 0 ? 'start' : 'end') + '" style="fill:var(--dim)">' + T.sg(r.bias_pct, 1) + '</text>';
          });
        });
        return s + '</svg>';
      }

      /* ---------- draw ---------- */
      function draw() {
        var ss = seasons(); if (!ST.season || ss.indexOf(ST.season) < 0) ST.season = T.meta.head && ss.indexOf(T.meta.head.season) >= 0 ? T.meta.head.season : ss[0];
        var S = ST.season, segS = tab === 'bias' ? '' : T.seg('season', S, ss.map(function (s) { return [s, s === T.meta.season ? s + ' PARTIAL' : s]; }));
        var body = { acc: accuracy, cal: calibration, int: intervals, books: books, bias: bias }[tab](S);
        root.innerHTML = T.head('Calibration', 'CALB', 'the hub audits itself · every number retrodictive · built ' + esc(C.built.replace('T', ' ')), segS + ' ' + T.asof('calb')) +
          T.tabs(TABS, tab) + (tab !== 'bias' ? tiles(S) : '') + body +
          '<div class="honest">Source: ' + esc((C.src && C.src.dash) || 'fantasy kit dashboards') + ' (run ' + esc(C.run) + '). ' + esc(seasonLab(S)) + ' ' + (S === T.meta.season ? 'is a partial season, so its samples are small and noisier.' : 'is a complete season.') + ' Nothing here is a forecast; it is how past projections performed.</div>';
        if (tab === 'acc') paintGnum(S);
        if (tab === 'cal') paintCal(S);
        if (tab === 'int') { var a = root.querySelector('[data-ch=rel]'), b = root.querySelector('[data-ch=covb]'); if (a) a.innerHTML = relSvg(S); if (b) b.innerHTML = covBars(S); }
      }
      function onClick(e) {
        if (!C) return;
        var b = e.target.closest('.tabs button[data-tab]');
        if (b) { tab = b.dataset.tab; ctx.replace(T.href('CALB', [tab])); draw(); return; }
        b = e.target.closest('[data-seg=season] button');
        if (b) { ST.season = b.dataset.v; draw(); }
      }
      root.addEventListener('click', onClick);
      return function () { root.removeEventListener('click', onClick); };
    }
  });
})();
