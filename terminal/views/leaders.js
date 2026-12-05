/* Leaders (P10: folded into the Players page as its `leaders` tab; #/leaders redirects to #/players/leaders in core.js).
   Grid of top-10 leaderboards (box, efficiency, ratings, hustle) with a per-game / per-36 toggle and a position filter.
   Uses window.HX from today.js. Exports:
     HX.leaders(el, L) -> cleanup fn: draws the controls + boards into el (players.js calls it for #/players/leaders)
     HX.board({title, sub, rows: [{id, n, t, v}], k, unit}) — one leaderboard card (the leader large with his face, bars
     scaled to the leader, small faces on the rest). */
(function () {
  'use strict';
  var esc = T.esc;
  var CSS = [
    '.v-leaders .lbg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }',
    '@media (max-width: 1280px) { .v-leaders .lbg { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
    '.hxb { border: 1px solid var(--ln); background: var(--pn); padding: 12px 14px 8px; min-width: 0; }',
    '.hxb h3 { margin: 0; font: 600 10.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx); display: flex; gap: 8px; }',
    '.hxb h3 span { margin-left: auto; color: var(--dim); font-weight: 400; letter-spacing: .04em; text-transform: none; }',
    '.hxb .ld { display: grid; grid-template-columns: 60px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px 0 10px; border-bottom: 1px solid var(--ln2); cursor: pointer; }',
    '.hxb .ld .nm { font: 600 15px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }',
    '.hxb .ld .tm { font: 10.5px var(--mono); color: var(--mu); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.hxb .ld .v { font: 600 26px/1 var(--mono); color: var(--am); letter-spacing: -.02em; }',
    '.hxb .ld .v small { font-size: 11px; color: var(--mu); margin-left: 2px; }',
    '.hxb .ld:hover .nm, .hxb .ld.sel .nm { color: var(--am); }',
    '.hxb .lr { display: grid; grid-template-columns: 18px 22px minmax(0, 1fr) 90px 46px; gap: 8px; align-items: center; height: 28px; border-bottom: 1px solid var(--ln); cursor: pointer; }',
    '.hxb .lr .fc { border-color: var(--ln); }',
    '.hxb .lr:last-child { border-bottom: 0; }',
    '.hxb .lr .rk { font: 10px var(--mono); color: var(--dim); text-align: right; }',
    '.hxb .lr .nm { font: 500 12.5px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.hxb .lr:hover .nm, .hxb .lr.sel .nm { color: var(--am); }',
    '.hxb .lr .br { height: 4px; background: var(--track); position: relative; }',
    '.hxb .lr .br i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--bar); }',
    '.hxb .lr .v { font: 600 12px var(--mono); text-align: right; }',
    '.hxb .lr .v.up { color: var(--up); } .hxb .lr .v.dn { color: var(--dn); }',
    '.v-leaders .ctl { display: flex; gap: 10px 18px; flex-wrap: wrap; align-items: center; }',
    '@media (max-width: 760px) { .v-leaders .lbg { grid-template-columns: 1fr; } .hxb .lr { grid-template-columns: 18px 22px minmax(0, 1fr) 60px 44px; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-leaders')) return; var s = document.createElement('style'); s.id = 'css-leaders'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- HX.board: leaderboard card ---------- */
  HX.board = function (o) {
    var rows = o.rows || [], k = o.k, fmt = function (v) { return HX.fmt(k, v); };
    if (!rows.length) return '<div class="hxb"><h3>' + esc(o.title) + '<span>' + (o.sub || '') + '</span></h3>' + UI.empty('', 'No qualified players') + '</div>';
    var lo = Math.min(0, Math.min.apply(null, rows.map(function (r) { return r.v; }))), hi = Math.max.apply(null, rows.map(function (r) { return r.v; }));
    if (o.base != null) lo = o.base;
    var W = function (v) { return Math.max(2, (v - lo) / ((hi - lo) || 1) * 100); }, sg = k === 'net' || k === 'off' || k === 'def';
    var r0 = rows[0], tm = T.TM[r0.t];
    return '<div class="hxb"><h3>' + esc(o.title) + '<span>' + (o.sub || '') + '</span></h3>' +
      '<div class="ld" data-href="' + T.href('player', [r0.id]) + '">' + UI.face({ id: r0.id, n: r0.n, t: r0.t }, 60) + '<div style="min-width:0"><a class="nm" href="' + T.href('player', [r0.id]) + '">' + esc(r0.n) + '</a><span class="tm">' + esc(r0.t || '') + (tm ? ' · ' + esc(tm.name) : '') + (o.extra ? ' · ' + o.extra(r0) : '') + '</span></div><span class="v">' + fmt(r0.v) + (o.unit ? '<small>' + o.unit + '</small>' : '') + '</span></div>' +
      rows.slice(1).map(function (r, i) {
        return '<div class="lr" data-href="' + T.href('player', [r.id]) + '"' + (o.extra ? ' data-tip="' + esc('<b>' + esc(r.n) + '</b> ' + o.extra(r)) + '"' : '') + '><span class="rk">' + (i + 2) + '</span>' + UI.face({ id: r.id, n: r.n, t: r.t }, 22, { logo: false }) + '<span class="nm">' + esc(r.n) + '</span><span class="br"><i style="width:' + W(r.v).toFixed(1) + '%"></i></span><span class="v' + (sg ? ' ' + T.cls(r.v, 0.05) : '') + '">' + fmt(r.v) + '</span></div>';
      }).join('') + '</div>';
  };

  var S = { mode: 'pg', pos: '' };
  var PER36 = { pts: 'pts36', reb: 'reb36', ast: 'ast36', stl: 'stl36', blk: 'blk36', tov: 'tov36' };
  var GROUPS = [
    { key: 'box', label: 'Box score', boards: [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists'], ['stl', 'Steals'], ['blk', 'Blocks'], ['pm', 'Plus-minus']] },
    { key: 'eff', label: 'Efficiency', boards: [['ts', 'True shooting', 'min 8 FGA'], ['fg3', '3-point %', 'min 4 3PA'], ['ft', 'Free throw %', 'min 3 FTA'], ['usg', 'Usage rate'], ['ast_pct', 'Assist %'], ['rim_fg', 'Rim FG%', 'min 3 rim FGA']] },
    { key: 'rat', label: 'Ratings', boards: [['net', 'Net rating', '250+ poss'], ['off', 'Offense', '250+ poss'], ['def', 'Defense', '250+ poss']] },
    { key: 'hus', label: 'Hustle & tracking', boards: [['deflections', 'Deflections'], ['contested', 'Contested shots'], ['loose', 'Loose balls'], ['screen_ast', 'Screen assists'], ['touches', 'Touches'], ['dist', 'Miles run']] }
  ];
  function minOK(k, r) {
    if (k === 'ts') return r.fga >= 8;
    if (k === 'fg3') return r.tpa >= 4;
    if (k === 'ft') return r.fta >= 3;
    if (k === 'rim_fg') return r.zone && r.zone.rim && r.gp && r.zone.rim[1] / r.gp >= 3;
    return true;
  }

  HX.leaders = function (root, L) {
    css();
    var alive = true;
    draw(L);
    function draw(L) {
      var rows = HX.rows(L).filter(function (r) { return T.known(r.id); }), thru = L && L.meta ? L.meta.through : T.meta.asof, asof = T.meta.asof;
      var right = '<span class="ctl">' + UI.seg('lpos', S.pos, [['', 'All'], ['G', 'Guards'], ['F', 'Forwards'], ['C', 'Centers']]) + UI.seg('lmode', S.mode, [['pg', 'Per game'], ['p36', 'Per 36']]) + '</span>';
      root.innerHTML = '<div class="ctl" style="margin:0 0 6px">' + right + '</div><div id="lbd"></div>';
      var body = root.querySelector('#lbd');
      function paint() {
        var pool = rows.filter(function (r) { return (!S.pos || r.pos === S.pos); }), Q = pool.filter(function (r) { return r.q; });
        var Dk = pool.filter(function (r) { return r.poss >= 250 && HX.num(r.net); });
        var html = '', lead = {};
        GROUPS.forEach(function (g) {
          var cards = g.boards.map(function (b) {
            var k = S.mode === 'p36' && PER36[b[0]] ? PER36[b[0]] : b[0], src = g.key === 'rat' ? Dk : Q, inv = HX.F[k] && HX.F[k].inv;
            var top = src.filter(function (r) { return HX.num(r[k]) && minOK(b[0], r); }).sort(function (a, c) { return inv ? a[k] - c[k] : c[k] - a[k]; }).slice(0, 10).map(function (r) { return { id: r.id, n: r.n, t: r.t, v: r[k], r: r }; });
            lead[b[0]] = top;
            var unit = HX.F[k] && HX.F[k].u === '%' ? '%' : k === 'net' || k === 'off' || k === 'def' ? '/100' : '';
            var extra = function (x) { var r = x.r; return g.key === 'rat' ? Math.round(r.poss).toLocaleString('en-US') + ' poss' : r.gp + ' GP' + (b[0] === 'fg3' ? ' · ' + T.fx(r.tpa, 1) + ' 3PA' : b[0] === 'ts' ? ' · ' + T.fx(r.pts, 1) + ' PPG' : b[0] === 'ft' ? ' · ' + T.fx(r.fta, 1) + ' FTA' : ' · ' + T.fx(r.mpg, 1) + ' MPG'); };
            return HX.board({ title: b[1], sub: (b[2] ? b[2] + ' · ' : '') + (g.key === 'rat' ? 'per 100' : HX.F[k].u === '%' ? '' : S.mode === 'p36' && PER36[b[0]] ? 'per 36' : 'per game'), rows: top, k: k, unit: unit, extra: extra, base: g.key === 'rat' || k === 'pm' ? null : 0 });
          }).join('');
          var head = headline(g, lead);
          var meta = g.key === 'rat' ? UI.asof(asof) : UI.asof(thru, 'thru ');
          html += UI.section({ label: g.label + ' <i>· ' + (g.key === 'rat' ? 'per 100 possessions' : S.mode === 'p36' ? 'per 36' : 'per game') + (S.pos ? ' · ' + { G: 'guards', F: 'forwards', C: 'centers' }[S.pos] : '') + '</i>', meta: meta, head: head, body: '<div class="lbg">' + cards + '</div>' });
        });
        body.innerHTML = html;
      }
      function nm(x) { return x ? esc(x.n) : ''; }
      function headline(g, lead) {
        var b = g.boards, f = function (k) { var x = lead[k] && lead[k][0]; return x ? '<b>' + nm(x) + '</b> (' + HX.fmt(S.mode === 'p36' && PER36[k] ? PER36[k] : k, x.v, true) + ')' : null; };
        if (g.key === 'box') {
          var p = lead.pts || [], gap = p[1] ? p[0].v - p[1].v : null;
          return p[0] ? '<b>' + nm(p[0]) + '</b> leads the scoring at ' + HX.fmt(S.mode === 'p36' ? 'pts36' : 'pts', p[0].v) + (p[1] ? ', ' + T.fx(gap, 1) + ' clear of <b>' + nm(p[1]) + '</b>.' : '.') : 'No qualified players yet.';
        }
        if (g.key === 'eff') return f('ts') ? f('ts') + ' leads in true shooting' + (f('fg3') ? '; ' + f('fg3') + ' from three.' : '.') : 'No qualified players yet.';
        if (g.key === 'rat') { var n = lead.net || []; var dd = (lead.def || [])[0]; return n[0] ? f('net') + ' has the top rating' + (n[1] ? ', ' + T.fx(n[0].v - n[1].v, 1) + ' clear' : '') + (dd && dd.id !== n[0].id ? '; best defender: ' + f('def') + '.' : dd ? ', and he is the best defender too.' : '.') : 'No ratings yet.'; }
        return f('deflections') ? f('deflections') + ' leads in deflections, ' + f('loose') + ' in loose balls.' : 'No tracking data yet.';
      }
      paint();
      UI.onSeg(root, 'lmode', function (v) { S.mode = v; paint(); });
      UI.onSeg(root, 'lpos', function (v) { S.pos = v; paint(); });
    }
    return function () { alive = false; };
  };
})();
