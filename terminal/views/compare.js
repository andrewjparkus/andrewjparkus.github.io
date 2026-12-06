/* #/compare/<id>/<id>[/<id>] — 2–3 NBA players side by side: tale of the tape (faces, rating with rank, key numbers set in
   type), rating over time (P11: stats/daily.js at game days, broken across absences and off-seasons; no flat bridges;
   top-10 / top-50 reference lines), percentile tracks (the main comparison, btb-style; style measures such as usage or
   speed are shown but never counted as wins), shot diets and hex shot maps (one merged zone table, folded), and the raw
   per-game box as butterfly bars scaled to the league (folded, round 3).
   Uses window.HX from today.js. Adds HX.ptracks(groups, colors, {names}) — multi-player percentile rows (a btb track with
   one coloured dot per player) under a sticky name header; rows with `neutral` are never bolded as a win. */
(function () {
  'use strict';
  var esc = T.esc, DASH = '—', CC = HX.CC;
  var CSS = [
    '.v-compare .addb { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 0 0 6px; }',
    '.v-compare .srch { position: relative; }',
    '.v-compare .srch .in { width: 260px; }',
    '.v-compare .qr { position: absolute; z-index: 30; top: 30px; left: 0; width: 320px; background: var(--pn2); border: 1px solid var(--ln2); box-shadow: 0 8px 24px rgba(0,0,0,.35); }',
    '.v-compare .qr a { display: flex; gap: 8px; align-items: center; padding: 6px 10px; font: 13px var(--sans); color: var(--tx); cursor: pointer; }',
    '.v-compare .qr a span { margin-left: auto; font: 10.5px var(--mono); color: var(--mu); }',
    '.v-compare .qr a.on, .v-compare .qr a:hover { background: var(--am2); color: var(--am); }',
    '.v-compare .sugg { display: flex; flex-wrap: wrap; gap: 8px; }',
    '.v-compare .sugg a { font: 600 10.5px/24px var(--mono); padding: 0 10px; border: 1px solid var(--ln2); color: var(--tx2); }',
    '.v-compare .sugg a:hover { color: var(--am); border-color: var(--amln); }',
    /* tale of the tape: a flat team-colour wash, full hairline border; the player colour lives on the face ring and the name dot */
    '.v-compare .tape { display: grid; gap: 14px; }',
    '.v-compare .tp { --cc: var(--am); --tc: var(--ln2); border: 1px solid var(--ln); background: color-mix(in srgb, var(--tc) 7%, var(--pn)); padding: 16px 18px; position: relative; min-width: 0; border-radius: 2px; }',
    '.v-compare .tp .x { position: absolute; top: 6px; right: 6px; width: 28px; height: 28px; display: grid; place-items: center; font: 16px/1 var(--mono); color: var(--mu); border-radius: 2px; }',
    '.v-compare .tp .x:hover, .v-compare .tp .x:focus-visible { color: var(--dn); background: var(--pn2); }',
    '.v-compare .tp .x:focus-visible { outline: 1px solid var(--am); outline-offset: 1px; }',
    '.v-compare .tp .id { display: flex; gap: 16px; align-items: center; min-width: 0; padding-right: 24px; }',
    '.v-compare .tp .id .fc { box-shadow: 0 0 0 2px var(--cc); border-color: transparent; }',
    '.v-compare .tp .nm { font: 650 24px/1.12 var(--sans); letter-spacing: -.02em; color: var(--tx); display: flex; align-items: center; gap: 9px; white-space: nowrap; overflow: hidden; min-width: 0; }',
    '.v-compare .tp .nm i { width: 9px; height: 9px; border-radius: 50%; background: var(--cc); flex: none; }',
    '.v-compare .tp .nm span { overflow: hidden; text-overflow: ellipsis; }',
    '.v-compare .tp .nm:hover { color: var(--cc); }',
    '.v-compare .tp .mt { font: 12px var(--sans); color: var(--mu); display: flex; gap: 6px; align-items: center; white-space: nowrap; overflow: hidden; margin-top: 5px; }',
    '.v-compare .tp .mt a { color: inherit; } .v-compare .tp .mt a:hover { color: var(--am); }',
    '.v-compare .tp .inums.in-lg { margin-top: 14px; }',
    '.v-compare .tp .inums.in-sm { margin-top: 10px; }',
    /* rating chart: the series readout shows only while hovering (the end tags already carry the values) */
    '.v-compare #cg .lg2:not(:has(.am)) { visibility: hidden; }',
    /* folded sections */
    '.v-compare details.more { border-top: 1px solid var(--ln); }',
    '.v-compare details.more > summary { display: flex; gap: 10px; align-items: baseline; cursor: pointer; list-style: none; padding: 9px 0; font: 600 10px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--tx2); }',
    '.v-compare details.more > summary::-webkit-details-marker { display: none; }',
    '.v-compare details.more > summary::before { content: "+"; color: var(--am); } .v-compare details.more[open] > summary::before { content: "−"; }',
    '.v-compare details.more > summary span { color: var(--mu); font-weight: 400; letter-spacing: .04em; text-transform: none; }',
    '.v-compare details.more > summary:hover { color: var(--am); }',
    '.v-compare details.more > summary:focus-visible { outline: 1px solid var(--am); outline-offset: 2px; }',
    '.v-compare details.more[open] { padding-bottom: 6px; }',
    /* per-game box: butterfly (2 players) or stacked bars (3), scaled 0 → league 95th percentile */
    '.v-compare .bfy { display: grid; grid-template-columns: minmax(0, 1fr) 150px minmax(0, 1fr); column-gap: 14px; align-items: center; }',
    '.v-compare .bfy .gh, .v-compare .stk .gh { grid-column: 1 / -1; font: 700 9.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); border-bottom: 1px solid var(--ln2); padding: 14px 0 5px; }',
    '.v-compare .bfy .gh:first-child, .v-compare .stk .gh:first-child { padding-top: 4px; }',
    '.v-compare .bfy .hd { font: 600 11px var(--mono); color: var(--tx2); display: flex; align-items: center; gap: 7px; padding: 4px 0 8px; white-space: nowrap; overflow: hidden; }',
    '.v-compare .bfy .hd.a { justify-content: flex-end; }',
    '.v-compare .bfy .hd i, .v-compare .stk .hd i { width: 9px; height: 9px; border-radius: 50%; flex: none; }',
    '.v-compare .bfy .l { font: 12.5px var(--sans); color: var(--tx2); text-align: center; height: 28px; line-height: 28px; border-bottom: 1px solid var(--ln); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-compare .bfy .c { height: 28px; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid var(--ln); min-width: 0; }',
    '.v-compare .bfy .c.a { flex-direction: row-reverse; }',
    '.v-compare .bfy .c b, .v-compare .stk .c b { font: 400 12px var(--mono); color: var(--tx2); white-space: nowrap; font-variant-numeric: tabular-nums; flex: none; min-width: 44px; }',
    '.v-compare .bfy .c.a b { text-align: right; }',
    '.v-compare .bfy .c.w b, .v-compare .stk .c.w b { color: var(--tx); font-weight: 700; }',
    '.v-compare .bfy .br, .v-compare .stk .br { flex: 1 1 auto; height: 8px; position: relative; min-width: 0; }',
    '.v-compare .bfy .br i, .v-compare .stk .br i { position: absolute; top: 0; bottom: 0; background: var(--c); border-radius: 1px; }',
    '.v-compare .bfy .br i.ng, .v-compare .stk .br i.ng { background: transparent; box-shadow: inset 0 0 0 1px var(--c); }',
    '.v-compare .bfy .c.a .br i { right: 0; } .v-compare .bfy .c.b .br i, .v-compare .stk .br i { left: 0; }',
    '.v-compare .stk { display: grid; grid-template-columns: 150px minmax(0, 1fr); column-gap: 14px; align-items: center; max-width: 900px; }',
    '.v-compare .stk .hd { grid-column: 1 / -1; display: flex; gap: 16px; font: 600 11px var(--mono); color: var(--tx2); padding: 4px 0 6px; }',
    '.v-compare .stk .hd span { display: inline-flex; align-items: center; gap: 7px; }',
    '.v-compare .stk .l { font: 12.5px var(--sans); color: var(--tx2); align-self: stretch; display: flex; align-items: center; border-bottom: 1px solid var(--ln); }',
    '.v-compare .stk .cs { border-bottom: 1px solid var(--ln); padding: 4px 0; }',
    '.v-compare .stk .c { height: 13px; display: flex; align-items: center; gap: 10px; }',
    '.v-compare .stk .c .br { height: 6px; }',
    /* percentile tracks */
    '.hxpt .prg + .prg { margin-top: 14px; }',
    '.hxpt h4 { font: 600 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); margin: 0 0 4px; padding-bottom: 5px; border-bottom: 1px solid var(--ln); }',
    '.hxpt .r { display: grid; grid-template-columns: minmax(110px, 1fr) var(--vc) minmax(140px, 2fr); gap: 12px; align-items: center; height: 26px; border-bottom: 1px solid var(--ln); }',
    '.hxpt .r .l { font: 13px var(--sans); color: var(--tx2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.hxpt .r.nt .l { color: var(--mu); }',
    '.hxpt .r .vs { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 6px; }',
    '.hxpt .r .vs span { font: 500 12px var(--mono); text-align: right; color: var(--tx2); white-space: nowrap; }',
    '.hxpt .r .vs span.w { color: var(--tx); font-weight: 700; }',
    '.hxpt .r .trk > b { width: 12px; height: 12px; border: 2px solid var(--pn); }',
    '.hxpt .r.hdr { position: sticky; top: var(--topH); z-index: 2; background: var(--bg); height: 28px; border-bottom: 1px solid var(--ln2); }',
    '.hxpt .r.hdr .vs span { font: 600 10px var(--mono); letter-spacing: 0; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; }',
    '.hxpt .r.hdr .ax { display: flex; justify-content: space-between; font: 9.5px var(--mono); color: var(--mu); }',
    '.hxpt .r.hdr .l { font: 600 9.5px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); }',
    '.hxpt .nkey { font: 10.5px var(--mono); color: var(--mu); margin-top: 10px; }',
    /* shot diets */
    '.v-compare .shots { display: grid; gap: 18px; }',
    '.v-compare .shots h4 { font: 600 13px var(--sans); margin: 0 0 8px; display: flex; gap: 8px; align-items: center; }',
    '.v-compare .shots h4 a.pl { color: inherit; } .v-compare .shots h4 a.pl:hover { color: var(--am); }',
    '.v-compare .shots h4 i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }',
    '.v-compare .shots h4 span { margin-left: auto; font: 10.5px var(--mono); color: var(--mu); font-weight: 400; }',
    '.v-compare .shots .court { width: 100%; max-height: 360px; }',
    '.v-compare .shots .diet { margin-top: 10px; }',
    '.v-compare .ztab { width: 100%; border-collapse: collapse; margin: 4px 0 6px; }',
    '.v-compare .ztab th, .v-compare .ztab td { padding: 5px 8px; border-bottom: 1px solid var(--ln); text-align: right; font: 12px var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }',
    '.v-compare .ztab th { font: 600 9.5px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }',
    '.v-compare .ztab th.zp { text-align: center; color: var(--tx2); border-bottom: 1px solid var(--ln2); }',
    '.v-compare .ztab th.zp i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }',
    '.v-compare .ztab td:first-child, .v-compare .ztab th:first-child { text-align: left; padding-left: 0; }', '.v-compare .ztab td:first-child { font-family: var(--sans); font-size: 13px; color: var(--tx2); }',
    '.v-compare .ztab .gp { border-left: 1px solid var(--ln); }',
    '.v-compare .ztab .mu { color: var(--mu); }',
    '@media (max-width: 1100px) { .v-compare .tape, .v-compare .shots { grid-template-columns: 1fr !important; } }',
    '@media (max-width: 760px) { .v-compare .bfy { grid-template-columns: minmax(0, 1fr) 84px minmax(0, 1fr); column-gap: 8px; } .v-compare .bfy .c { gap: 6px; } .v-compare .bfy .c b { min-width: 34px; font-size: 11.5px; } .v-compare .bfy .l { font-size: 11.5px; } .v-compare .stk { grid-template-columns: 84px minmax(0, 1fr); } .v-compare .tp .nm { font-size: 20px; } .v-compare .zw { overflow-x: auto; } }',
    '@media (max-width: 760px) { .hxpt .r { grid-template-columns: minmax(80px, 1fr) var(--vc); } .hxpt .r .trk, .hxpt .r .ax { grid-column: 1 / -1; margin-bottom: 4px; } .hxpt .r { height: auto; padding: 4px 0; } .hxpt .r.hdr .ax { display: none; } .v-compare .srch .in { width: 100%; } .v-compare .srch { flex: 1 1 100%; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-compare')) return; var s = document.createElement('style'); s.id = 'css-compare'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- HX.ptracks: multi-player percentile rows under a sticky header naming each value column ---------- */
  HX.ptracks = function (groups, colors, o) {
    var n = colors.length; o = o || {};
    var hdr = o.names ? '<div class="r hdr"><span class="l">Percentile</span><span class="vs">' + o.names.map(function (nm, k) { return '<span style="color:' + colors[k] + '" title="' + esc(nm) + '">' + esc(HX.last(nm)) + '</span>'; }).join('') + '</span><span class="ax"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></span></div>' : '';
    return '<div class="hxpt" style="--n:' + n + ';--vc:' + (n * 76) + 'px">' + hdr + groups.filter(function (g) { return g.rows.length; }).map(function (g) {
      return '<div class="prg"><h4>' + esc(g.name) + '</h4>' + g.rows.map(function (r) {
        var ps = r.cells.map(function (c) { return c.p; }), mx = Math.max.apply(null, ps.filter(HX.num).concat([-1])), win = !r.neutral && ps.filter(function (p) { return p === mx; }).length === 1 ? mx : null;
        var dots = r.cells.map(function (c, k) { return HX.num(c.p) ? '<b style="left:' + Math.max(1.5, Math.min(98.5, c.p)).toFixed(1) + '%;background:' + colors[k] + '" data-tip="' + esc(r.label + ' · ' + c.txt + ' · ' + T.ordinal(Math.round(c.p)) + ' percentile') + '"></b>' : ''; }).join('');
        var tip = r.tip || (r.neutral ? 'A style measure: more is neither better nor worse, so it is not counted as an edge' : '');
        return '<div class="r' + (r.neutral ? ' nt' : '') + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '><span class="l">' + esc(r.label) + '</span><span class="vs">' + r.cells.map(function (c, k) { return '<span' + (win != null && c.p === win ? ' class="w" style="color:' + colors[k] + '"' : '') + '>' + c.txt + '</span>'; }).join('') + '</span><span class="trk"><s></s><s></s><s></s><s></s>' + dots + '</span></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  };
  /* style measures: shown, never counted as a win or bolded (usage, shot mix, volume of passes, running) */
  var NEUTRAL = { usg: 1, tpar: 1, ftr: 1, passes: 1, sec_ast: 1, reb_chances: 1, dist: 1, speed: 1, touches: 1 };

  var RANGE = 'season';
  var PG = [
    ['Scoring', [['pts36', 'Points / 36'], ['usg', 'Usage'], ['ts', 'True shooting'], ['efg', 'Effective FG%']]],
    ['Shooting', [['fg3', '3P%'], ['ft', 'FT%'], ['tpar', '3PA rate'], ['ftr', 'FT rate']]],
    ['Playmaking', [['ast36', 'Assists / 36'], ['ast_pct', 'Assist %'], ['tov_pct', 'Turnover % (low = good)'], ['sec_ast', 'Secondary assists'], ['passes', 'Passes']]],
    ['Rebounding', [['reb36', 'Rebounds / 36'], ['orb_pct', 'Offensive reb %'], ['drb_pct', 'Defensive reb %'], ['reb_chances', 'Rebound chances']]],
    ['Defense', [['stl36', 'Steals / 36'], ['blk36', 'Blocks / 36'], ['deflections', 'Deflections'], ['contested', 'Contested shots'], ['rim_dfg_pct', 'Rim FG% allowed (low = good)']]],
    ['Hustle', [['dist', 'Distance'], ['speed', 'Speed'], ['loose', 'Loose balls'], ['screen_ast', 'Screen assists'], ['boxouts', 'Box-outs']]]
  ];

  function render(root, args, ctx) {
    css();
    var ids = [], alive = true, stops = [];
    (args || []).forEach(function (a) { if (/^\d+$/.test(a) && ids.indexOf(+a) < 0 && ids.length < 3) ids.push(+a); });
    root.innerHTML = T.page({ crumbs: ['Compare'], title: 'Compare', sub: '<span>Loading…</span>' }) + UI.skel(300);
    T.stats().catch(function () { return null; }).then(function (L) { if (alive && root.isConnected) draw(L); });

    function draw(L) {
      ids = ids.filter(function (id) { return T.known(id); });   /* G11: NBA players only (no G League-only or college ids) */
      var R = ids.map(function (id) { return HX.row(id, L); }), n = R.length, thru = L && L.meta ? L.meta.through : T.meta.asof, asof = T.meta.asof, cols = CC.slice(0, n);
      var names = R.map(function (r) { return r.n; });
      var html = T.page({ crumbs: [['Players', '#/players'], 'Compare'], title: n ? names.map(function (x) { return esc(HX.last(x)); }).join(' <span class="dim">vs</span> ') : 'Compare', sub: n ? '<span class="m">box thru ' + esc(T.day(thru)) + ' · ratings ' + esc(T.day(asof)) + '</span>' : '<span>Pick two or three players</span>' });
      var add = n < 3 ? '<div class="addb"><span class="srch"><input class="in" id="cq" placeholder="+ Add a player to compare" aria-label="Add a player to compare" role="combobox" aria-autocomplete="list" aria-controls="cqr" aria-expanded="false" autocomplete="off" spellcheck="false"><span class="qr" id="cqr" role="listbox" aria-label="Matching players" hidden></span></span>' + suggestions(R, L) + '</div>' : '';

      if (n < 2) {
        html += UI.section({ label: 'Compare <i>· pick players</i>', head: n ? 'Add one or two players to compare with <b>' + esc(R[0].n) + '</b>.' : 'Search for two or three players, or start from a suggestion.', body: add + (n ? tape(R, L) : '') });
        root.innerHTML = html; wireSearch(); return;
      }

      /* ---------- tale of the tape ---------- */
      var a = R[0], b = R[1], th = '';
      if (HX.num(a.net) && HX.num(b.net)) {
        var d = a.net - b.net, hiR = d >= 0 ? a : b, loR = d >= 0 ? b : a;
        th = '<b>' + esc(HX.last(hiR.n)) + '</b> rates ' + T.fx(Math.abs(d), 1) + ' per 100 better than ' + esc(HX.last(loR.n));
        if (HX.num(a.pts) && HX.num(b.pts)) { var sc = a.pts >= b.pts ? a : b, ot = sc === a ? b : a; th += sc === hiR ? ' and outscores him ' + T.fx(sc.pts, 1) + ' to ' + T.fx(ot.pts, 1) : '; ' + esc(HX.last(sc.n)) + ' scores more (' + T.fx(sc.pts, 1) + ' to ' + T.fx(ot.pts, 1) + ')'; }
      } else if (HX.num(a.pts) && HX.num(b.pts)) { var sc2 = a.pts >= b.pts ? a : b, ot2 = sc2 === a ? b : a; th = '<b>' + esc(HX.last(sc2.n)) + '</b> scores more (' + T.fx(sc2.pts, 1) + ' to ' + T.fx(ot2.pts, 1) + ' a game)'; }
      html += UI.section({ label: 'Tale of the tape <i>· ' + esc((L && L.meta && L.meta.season) || '') + '</i>', meta: UI.asof(asof), head: (th || 'Not enough data to compare these players.') + '.', body: add + tape(R, L) });

      /* ---------- rating overlay ---------- */
      html += UI.section({ label: 'Rating over time <i>· net per 100</i>', meta: UI.asof(asof, 'daily '), right: UI.seg('crng', RANGE, [['season', 'Season'], ['1y', '1Y'], ['3y', '3Y'], ['max', 'Max']]), head: '<span id="cgh">Loading daily ratings…</span>', body: '<div id="cg">' + UI.skel(280) + '</div><p class="note" id="cgn"></p>' });

      /* ---------- percentiles ---------- */
      var wins = R.map(function () { return 0; }), edges = R.map(function () { return []; }), tot = 0;
      var poolPct = function (k, v) { if (!HX.num(v)) return null; var P = T.POOL, below = 0; P.forEach(function (p) { var x = k === 'net' ? T.net(p) : k === 'off' ? p.o : p.d; if (x < v) below++; }); return P.length > 1 ? below / (P.length - 1) * 100 : null; };
      var groups = [{ name: 'Impact', rows: ['net', 'off', 'def'].map(function (k) { return { label: { net: 'Net rating', off: 'Offense', def: 'Defense' }[k], k: k, cells: R.map(function (r) { return { txt: HX.fmt(k, r[k]), p: r.poss >= 250 ? poolPct(k, r[k]) : null }; }) }; }) }]
        .concat(PG.map(function (g) { return { name: g[0], rows: g[1].map(function (x) { return { label: x[1], k: x[0], neutral: !!NEUTRAL[x[0]], cells: R.map(function (r) { return { txt: HX.fmt(x[0], r[x[0]], true), p: r.pct ? r.pct[x[0]] : null }; }) }; }).filter(function (row) { return row.cells.some(function (c) { return HX.num(c.p); }); }) }; }));
      groups.forEach(function (g) { g.rows.forEach(function (row) { if (row.neutral) return; var ps = row.cells.map(function (c) { return c.p; }); if (ps.filter(HX.num).length < 2) return; var mx = Math.max.apply(null, ps.filter(HX.num)); var w = ps.indexOf(mx); if (ps.filter(function (p) { return p === mx; }).length > 1) return; tot++; wins[w]++; edges[w].push(row); }); });
      var lead = wins.indexOf(Math.max.apply(null, wins)), ph = tot ? '<b>' + esc(R[lead].n) + '</b> is ahead in ' + wins[lead] + ' of ' + tot + ' measures' : 'Percentiles need 10+ games and 15+ minutes a game.';
      if (tot) { var o = R.map(function (r, k) { return k; }).filter(function (k) { return k !== lead && edges[k].length; }).map(function (k) { var e = edges[k].slice().sort(function (x, y) { return (y.cells[k].p - Math.max.apply(null, y.cells.filter(function (c, j) { return j !== k && HX.num(c.p); }).map(function (c) { return c.p; }))) - (x.cells[k].p - Math.max.apply(null, x.cells.filter(function (c, j) { return j !== k && HX.num(c.p); }).map(function (c) { return c.p; }))); }); var lb = function (x) { return x.label.replace(/ \(.*\)/, '').toLowerCase(); }; return { n: esc(HX.last(R[k].n)), e: e.map(lb) }; });
        /* G3: one line ≤ 90 characters: drop edges, then other players, until it fits */
        var cand = [], len = function (h) { return h.replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/g, 'x').length; };
        [2, 1].forEach(function (ne) { for (var m = o.length; m >= 1; m--) cand.push(ph + '; ' + o.slice(0, m).map(function (x) { return x.n + ' leads in ' + UI.list(x.e.slice(0, ne)); }).join('; ') + '.'); });
        cand.push(ph + '.');
        ph = cand.filter(function (h) { return len(h) <= 90; })[0] || cand[cand.length - 1]; }
      html += UI.section({ label: 'Percentiles <i>· vs qualified players</i>', meta: UI.asof(thru, 'thru '), head: ph, body: HX.ptracks(groups, cols, { names: names }) + '<p class="nkey">Bold = the better percentile. Grey labels are style measures (usage, shot mix, passes, running): shown, not counted.</p>' });

      /* ---------- shot diets: hex maps + diet bars side by side, one legend, one merged zone table (folded) ---------- */
      var share = function (r, ks) { if (!r.zone) return null; var t = 0, s = 0; UI.ZONES.forEach(function (z) { var v = (r.zone[z[0]] || [0, 0])[1]; t += v; if (ks.indexOf(z[0]) >= 0) s += v; }); return t ? s / t * 100 : null; };
      var rim = R.map(function (r) { return share(r, ['rim']); }), thr = R.map(function (r) { return share(r, ['c3', 'ab3']); }), dh;
      if (rim.filter(HX.num).length >= 2) {
        var ri = rim.indexOf(Math.max.apply(null, rim.filter(HX.num))), ti = thr.indexOf(Math.max.apply(null, thr.filter(HX.num)));
        dh = '<b>' + esc(HX.last(R[ri].n)) + '</b> takes the most shots at the rim (' + Math.round(rim[ri]) + '%)' + (ti !== ri ? '; <b>' + esc(HX.last(R[ti].n)) + '</b> the most threes (' + Math.round(thr[ti]) + '%).' : ' and the most threes (' + Math.round(thr[ti]) + '%).');
      } else dh = 'Shot diets need 2026-27 shots for at least two of these players.';
      var ZR = R.map(function (r) { return r.zone ? UI.zones(r.zone, L.lg.zone) : null; });
      var ztab = '';
      if (ZR.filter(Boolean).length) {
        var lgz = (ZR.filter(Boolean)[0] || []);
        ztab = '<details class="more"><summary>Zone table <span>share of shots · FG% · vs league, by zone</span></summary><div class="zw"><table class="ztab"><thead><tr><th></th><th></th>' + R.map(function (r, k) { return '<th class="zp gp" colspan="3"><i style="background:' + cols[k] + '"></i>' + esc(HX.last(r.n)) + '</th>'; }).join('') + '</tr><tr><th>Zone</th><th>League</th>' + R.map(function () { return '<th class="gp">Share</th><th>FG%</th><th>±</th>'; }).join('') + '</tr></thead><tbody>' +
          lgz.map(function (z0, zi) {
            return '<tr><td>' + esc(z0.label) + '</td><td class="mu">' + (HX.num(z0.lg) ? T.pct(z0.lg, 1) : DASH) + '</td>' + ZR.map(function (zs) {
              if (!zs) return '<td class="gp mu">' + DASH + '</td><td></td><td></td>';
              var tot = zs.reduce(function (a, z) { return a + (z.fga || 0); }, 0), z = zs[zi], fg = z.fga ? z.fgm / z.fga : null, d = fg != null && HX.num(z.lg) ? fg - z.lg : null;
              return '<td class="gp">' + (tot ? T.pct(z.fga / tot) : DASH) + '</td><td data-tip="' + esc(z.fgm + ' of ' + z.fga) + '">' + (fg == null ? DASH : T.pct(fg, 1)) + '</td><td class="' + T.cls(d, 0.0005) + '">' + (d == null ? DASH : T.sg(d * 100, 1)) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table></div></details>';
      }
      html += UI.section({ label: 'Shot diet <i>· 2026-27</i>', meta: UI.asof(thru, 'thru '), head: dh, body: '<div class="shots" style="grid-template-columns:repeat(' + n + ', minmax(0, 1fr))">' + R.map(function (r, k) {
        return '<div><h4><i style="background:' + cols[k] + '"></i>' + T.plink(r.id, r.n, 'shooting') + '<span>' + (r.zone ? UI.ZONES.reduce(function (s, z) { return s + (r.zone[z[0]] || [0, 0])[1]; }, 0) + ' FGA' : 'no shots') + '</span></h4><div class="cmap" data-pid="' + r.id + '">' + (r.stats ? UI.skel(260) : UI.empty('No shots', 'No 2026-27 games')) + '</div>' + (r.zone ? UI.diet({ zone: r.zone, lg: L.lg.zone, table: false }) : '') + '</div>';
      }).join('') + '</div>' + UI.courtLegend('hex') + '<p class="note">Bars under each map: width = share of his shots, coloured like the map (FG% vs league in that zone, ±10 points).</p>' + ztab });

      /* ---------- per-game box (folded): butterfly bars for two players, stacked bars for three; each stat runs from zero
         to the qualified pool's 95th percentile, so length reads against the league; the better value is bold ---------- */
      var lastSeason = function (r) { var s = L && L.seasons && L.seasons[r.id]; if (!s) return null; for (var i = s.length - 1; i >= 0; i--) if (s[i][0] === ((L.meta && L.meta.prev) || '2025-26')) return s[i]; return null; };
      var prevRow = function (r) { var x = lastSeason(r); return x ? { gp: x[2], pts: x[4], reb: x[5], ast: x[6], ts: x[9] } : {}; };
      var PR = R.map(prevRow), QP = HX.rows(L).filter(function (r) { return r.q; }), P95 = {};
      var p95 = function (k) { if (P95[k] == null) { var vs = QP.map(function (r) { return Math.abs(r[k]); }).filter(HX.num).sort(function (x, y) { return x - y; }); P95[k] = vs.length ? vs[Math.floor(0.95 * (vs.length - 1))] : 0; } return P95[k]; };
      var bline = function (label, vs, k, dir, fmtv, scaleK) {
        var ok = vs.filter(HX.num); if (!ok.length) return '';
        var best = dir && ok.length > 1 ? (dir > 0 ? Math.max : Math.min).apply(null, ok) : null, uniq = best != null && vs.filter(function (v) { return v === best; }).length === 1;
        var sc = scaleK === false ? 0 : Math.max(typeof scaleK === 'number' ? scaleK : p95(scaleK || k), Math.max.apply(null, ok.map(Math.abs))) || 0;
        var cellOf = function (v, j, side) {
          var w = sc && HX.num(v) ? Math.abs(v) / sc * 100 : 0, bar = '<span class="br">' + (w ? '<i class="' + (v < 0 ? 'ng' : '') + '" style="width:' + w.toFixed(1) + '%"></i>' : '') + '</span>';
          return '<div class="c ' + side + (uniq && v === best ? ' w' : '') + '" style="--c:' + cols[j] + '"><b>' + (HX.num(v) ? (fmtv ? fmtv(v) : HX.fmt(k, v, true)) : DASH) + '</b>' + bar + '</div>';
        };
        if (n === 2) return cellOf(vs[0], 0, 'a') + '<div class="l">' + esc(label) + '</div>' + cellOf(vs[1], 1, 'b');
        return '<div class="l">' + esc(label) + '</div><div class="cs">' + vs.map(function (v, j) { return cellOf(v, j, 'b'); }).join('') + '</div>';
      };
      var BOX = [['gp', 'Games', 0], ['mpg', 'Minutes', 0], ['pts', 'Points', 1], ['reb', 'Rebounds', 1], ['ast', 'Assists', 1], ['stl', 'Steals', 1], ['blk', 'Blocks', 1], ['tov', 'Turnovers', -1], ['pm', 'Plus-minus', 1], ['fga', 'FGA', 0], ['tpa', '3PA', 0], ['fta', 'FTA', 0]];
      var season = (L && L.meta && L.meta.season) || '2026-27', prevName = (L && L.meta && L.meta.prev) || '2025-26';
      var body = BOX.map(function (x) { return bline(x[1], R.map(function (r) { return r[x[0]]; }), x[0], x[2]); }).join('');
      var prows = [['gp', 'Games', 0], ['pts', 'Points', 1], ['reb', 'Rebounds', 1], ['ast', 'Assists', 1], ['ts', 'True shooting', 1]].map(function (x) { return bline(x[1], PR.map(function (p) { return p[x[0]]; }), x[0], x[2], function (v) { return T.fx(v, x[0] === 'gp' ? 0 : 1) + (x[0] === 'ts' ? '%' : ''); }, x[0] === 'ts' ? false : x[0] === 'gp' ? 82 : x[0]); }).join('');
      var hd = n === 2 ? '<div class="hd a">' + esc(HX.short(R[0].n)) + '<i style="background:' + cols[0] + '"></i></div><div></div><div class="hd"><i style="background:' + cols[1] + '"></i>' + esc(HX.short(R[1].n)) + '</div>'
        : '<div class="hd">' + R.map(function (r, k) { return '<span><i style="background:' + cols[k] + '"></i>' + esc(HX.short(r.n)) + '</span>'; }).join('') + '</div>';
      var grid = function (gh, rows) { return '<div class="' + (n === 2 ? 'bfy' : 'stk') + '">' + hd + (gh ? '<div class="gh">' + gh + '</div>' : '') + rows + '</div>'; };
      var bars = body ? grid(esc(season) + ' per game', body) : UI.empty('No box scores', 'No ' + esc(season) + ' games for these players');
      var gaps = ['pts', 'reb', 'ast'].map(function (k) { var vs = R.map(function (r) { return r[k]; }); if (vs.filter(HX.num).length < 2) return null; var mx = Math.max.apply(null, vs.filter(HX.num)); return { k: k, who: R[vs.indexOf(mx)] }; }).filter(Boolean);
      var byWho = []; gaps.forEach(function (g) { var e = byWho.filter(function (b) { return b.r === g.who; })[0]; if (!e) byWho.push(e = { r: g.who, ks: [] }); e.ks.push({ pts: 'points', reb: 'rebounds', ast: 'assists' }[g.k]); });
      var sh = byWho.length ? byWho.map(function (b, i) { return '<b>' + esc(HX.last(b.r.n)) + '</b> ' + (i ? 'in ' : 'leads in ') + UI.list(b.ks); }).join('; ') + ' per game.' : 'No ' + esc(season) + ' box scores for these players.';
      html += UI.section({ label: 'Box score <i>· per game</i>', meta: UI.asof(thru, 'thru '), head: sh, body: bars +
        '<p class="note">Bars run from zero to the league\'s 95th percentile among qualified players (an outline bar is below zero). Bold = the better value; fewer turnovers is better.</p>' +
        (prows ? UI.fold({ label: esc(prevName) + ' season', count: 'GP · pts · reb · ast · TS%', id: 'cmp.prevbox', body: grid('', prows) }) : '') });

      root.innerHTML = html;
      wireSearch();

      /* hex maps */
      root.querySelectorAll('.cmap[data-pid]').forEach(function (el) {
        var r = R.filter(function (x) { return String(x.id) === el.dataset.pid; })[0]; if (!r || !r.stats) return;
        T.statsP(r.id).catch(function () { return null; }).then(function (p) { if (!alive) return; el.innerHTML = p && p.sh && p.sh.length ? UI.court({ shots: p.sh, mode: 'hex', lg: L.lg.zone }) : UI.empty('No shots', ''); });
      });
      /* overlay chart (P11): this season = the daily rating the headers show (stats/daily.js), one point per game he played,
         the line broken wherever he missed more than GAP days; longer ranges add earlier seasons from the Desk's daily curve,
         broken at every off-season. No flat bridges across absences. */
      var GAP = 10, DY = null, PD = null, GL = null;
      Promise.all([T.daily ? T.daily().catch(function () { return null; }) : null, Promise.all(ids.map(function (id) { return T.statsP(id).catch(function () { return null; }); }))]).then(function (x) {
        if (!alive) return; DY = x[0]; GL = x[1]; chart();
      });
      function needPD() { if (PD) return Promise.resolve(PD); return Promise.all(ids.map(function (id) { return T.pd(id).catch(function () { return null; }); })).then(function (cs) { PD = cs; return cs; }); }
      function cumu(a) { var v = 0; return T.unpack(a).map(function (q) { v += q; return v / 100; }); }
      function seasonPts(k) {   // [{x, y}] with null breaks, from daily.js at game days
        var id = ids[k], rec = DY && DY.players && DY.players[id], gl = GL && GL[k] && GL[k].gl;
        if (!rec || !gl || !gl.length) return null;
        var s0 = Array.isArray(rec) ? rec[0] : rec.s0, o = cumu(Array.isArray(rec) ? rec[1] : rec.o), d = cumu(Array.isArray(rec) ? rec[2] : rec.d), n0 = dayNum(DY.meta.d0), N = DY.meta.n;
        var xs = [], ys = [], prev = null;
        gl.map(function (g) { return g[1]; }).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort().forEach(function (date) {
          var t = dayNum(date), i = Math.min(N - 1, t - n0 + 1) - s0;   // the morning after the game: the rating that includes it
          if (i < 0 || i >= o.length) return;
          if (prev != null && t - prev > GAP) { xs.push(t - 1); ys.push(null); }
          xs.push(t); ys.push(+(o[i] + d[i]).toFixed(2)); prev = t;
        });
        return xs.length ? { x: xs, y: ys } : null;
      }
      function chart() {
        var el = root.querySelector('#cg'); if (!el || !GL) return;
        var series = [], chg = [], startSeason = DY && DY.meta ? dayNum(DY.meta.d0) : dayNum('2026-10-20');
        var build = function () {
          var last = startSeason; series = []; chg = [];
          ids.forEach(function (id, k) {
            var cur = seasonPts(k), x = [], y = [];
            if (RANGE !== 'season' && PD && PD[k]) {
              var c = PD[k], lastT = 0; c.t.forEach(function (t) { if (t > lastT) lastT = t; });
              var from = RANGE === 'max' ? -1e9 : RANGE === '3y' ? lastT - 365 * 3 : lastT - 365;
              for (var i = 0; i < c.t.length; i++) {
                var t = c.t[i]; if (t < from || t >= startSeason) continue;
                if (x.length && t - x[x.length - 1] > 1) { x.push(t - 1); y.push(null); }   // off-season: break the line
                x.push(t); y.push(+(c.o[i] + c.d[i]).toFixed(2));
              }
              if (x.length && cur) { x.push(startSeason - 1); y.push(null); }
            }
            if (cur) { x = x.concat(cur.x); y = y.concat(cur.y); }
            if (x.length) {
              series.push({ name: HX.short(R[k].n), x: x, y: y, color: cols[k], w: k ? 1.6 : 2 });
              if (cur) { var cy = cur.y.filter(HX.num); chg.push({ r: R[k], d: cy[cy.length - 1] - cy[0], n: cur.x.length, gaps: cur.y.filter(function (v) { return v == null; }).length }); }
            }
          });
        };
        var paint = function () {
          build();
          if (!series.length) { el.innerHTML = UI.empty('No ratings to draw', 'These players have no 2026-27 games on file.'); root.querySelector('#cgh').textContent = 'No game-day ratings on file.'; return; }
          var refs = [9, 49].filter(function (i) { return T.POOL[i]; }).map(function (i) { return { y: +T.net(T.POOL[i]).toFixed(2), label: i === 9 ? 'top 10' : 'top 50', color: 'var(--mu)' }; });
          UI.line(el, { series: series, h: 300, refs: refs, xticks: T.dayTicks, xfmt: function (d) { return T.dayY(T.dayN(Math.round(d))); }, yfmt: function (v) { return T.sg(v, 1); }, zero: 'auto', area: false });
          var h = chg.length ? 'Since opening night: ' + UI.list(chg.map(function (c) { return esc(HX.last(c.r.n)) + ' <b class="' + T.cls(c.d, 0.05) + '">' + T.sg(c.d, 1) + '</b>'; })) + '.' : 'No 2026-27 games on file for these players.';
          root.querySelector('#cgh').innerHTML = h;
          var miss = chg.filter(function (c) { return c.gaps; });
          root.querySelector('#cgn').innerHTML = 'Dashed lines: the 10th and 50th best ratings in the league today. One point per game played; the line breaks where a player missed more than ' + GAP + ' days' + (miss.length ? ' (' + UI.list(miss.map(function (c) { return esc(HX.last(c.r.n)); })) + ')' : '') + '.' + (RANGE !== 'season' ? ' Earlier seasons use the daily curve, broken at each off-season.' : '');
        };
        if (RANGE === 'season') paint(); else needPD().then(function () { if (alive) paint(); });
      }
      UI.onSeg(root, 'crng', function (v) { RANGE = v; chart(); });
    }

    function dayNum(iso) { return Math.round((Date.parse(iso + 'T00:00:00Z') - Date.UTC(2010, 0, 1)) / 864e5); }
    function tape(R, L) {
      return '<div class="tape" style="grid-template-columns:repeat(' + R.length + ', minmax(0, 1fr))">' + R.map(function (r, k) {
        var rest = ids.filter(function (x) { return x !== r.id; }), tm = T.TM[r.t], dp = HX.dpos ? HX.dpos(L, r.id) : null;
        /* the player page's position number and hover (players.js HX.posCell / player.js HX.posTip), 6 Dec */
        var pos = dp ? '<span data-tip="' + esc(HX.posTip ? HX.posTip(dp) : 'Position ' + dp[2].toFixed(1) + ' on a 1 (point guard) to 5 (center) scale') + '">pos&nbsp;' + dp[2].toFixed(1) + '</span>' : '';
        var big = UI.inums([{ v: HX.fmt('net', r.net), l: 'rating', rank: r.rank || null, of: T.POOL.length, tone: T.cls(r.net, 0.05), tip: 'Net rating: points per 100 possessions vs average' }], { size: 'lg' });
        var small = UI.inums([{ v: HX.fmt('pts', r.pts), l: 'pts' }, { v: HX.fmt('reb', r.reb), l: 'reb' }, { v: HX.fmt('ast', r.ast), l: 'ast' }, { v: HX.num(r.ts) ? T.fx(r.ts, 1) + '%' : DASH, l: 'TS' }], { size: 'sm' });
        var meta = [r.t ? '<a href="' + T.href('team', [r.t]) + '">' + esc(tm ? tm.city + ' ' + tm.name : r.t) + '</a>' : '', pos, HX.num(r.age) ? 'age ' + Math.floor(r.age) : ''].filter(Boolean).join(' · ');
        return '<div class="tp" style="--cc:' + CC[k] + ';--tc:' + (r.t && T.TM[r.t] ? T.color(r.t) : 'var(--ln2)') + '"><a class="x" href="' + T.href('compare', rest) + '" data-tip="Remove" aria-label="' + esc('Remove ' + r.n + ' from comparison') + '">×</a>' +
          '<div class="id">' + UI.face({ id: r.id, n: r.n, t: r.t }, 76, { round: true }) + '<div style="min-width:0"><a class="nm" href="' + T.href('player', [r.id]) + '"><i></i><span>' + esc(r.n) + '</span></a><div class="mt">' + (r.t ? UI.logo(r.t, 16) : '') + meta + '</div></div></div>' +
          big + small + '</div>';
      }).join('') + '</div>';
    }
    function suggestions(R, L) {
      var s = [];
      if (R.length === 1) {
        var p = T.P[R[0].id];
        (p && p.sim ? p.sim : []).filter(function (id) { return T.known(id); }).slice(0, 4).forEach(function (id) { s.push([T.href('compare', [R[0].id, id]), '+ ' + HX.short(T.pname(id))]); });
      } else if (!R.length) {
        var P = T.POOL;
        if (P[1]) s.push([T.href('compare', [P[0].id, P[1].id]), HX.last(P[0].n) + ' vs ' + HX.last(P[1].n)]);
        if (P[4]) s.push([T.href('compare', [P[2].id, P[3].id, P[4].id]), HX.last(P[2].n) + ' vs ' + HX.last(P[3].n) + ' vs ' + HX.last(P[4].n)]);
        var Q = L && L.players ? Object.keys(L.players).map(function (id) { return HX.row(id, L); }).filter(function (r) { return r.q; }).sort(function (a, b) { return b.pts - a.pts; }) : [];
        if (Q[1]) s.push([T.href('compare', [Q[0].id, Q[1].id]), 'Top scorers: ' + HX.last(Q[0].n) + ' vs ' + HX.last(Q[1].n)]);
      }
      return s.length ? '<span class="sugg">' + s.map(function (x) { return '<a href="' + esc(x[0]) + '">' + esc(x[1]) + '</a>'; }).join('') + '</span>' : '';
    }
    function wireSearch() {
      var q = root.querySelector('#cq'), qr = root.querySelector('#cqr'), hits = [], hi = 0;
      if (!q) return;
      function paint() { qr.innerHTML = hits.length ? hits.map(function (id, i) { var p = T.P[id]; return '<a data-id="' + id + '" id="cqo' + i + '" role="option" aria-selected="' + (i === hi) + '" class="' + (i === hi ? 'on' : '') + '">' + UI.face({ id: id, n: T.pname(id), t: p ? p.t : null }, 26, { round: true, logo: false }) + esc(T.pname(id)) + '<span>' + esc(p ? (p.t || '') + ' · ' + (p.bk || '') : 'past') + '</span></a>'; }).join('') : '<div class="empty" style="padding:10px">No match</div>'; qr.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!qr.hidden)); if (hits.length && !qr.hidden) q.setAttribute('aria-activedescendant', 'cqo' + hi); else q.removeAttribute('aria-activedescendant'); }
      function add(id) { ctx.go(T.href('compare', ids.concat([+id]))); }
      q.addEventListener('input', function () { hits = q.value.trim().length >= 2 ? T.searchPlayers(q.value, 12).filter(function (id) { return ids.indexOf(+id) < 0 && T.known(id); }).slice(0, 8) : []; hi = 0; paint(); });
      q.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hits.length - 1, hi + 1); paint(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); paint(); }
        else if (e.key === 'Enter' && hits[hi] != null) { e.preventDefault(); add(hits[hi]); }
        else if (e.key === 'Escape') { q.value = ''; qr.hidden = true; q.setAttribute('aria-expanded', 'false'); q.blur(); }
      });
      q.addEventListener('blur', function () { setTimeout(function () { qr.hidden = true; q.setAttribute('aria-expanded', 'false'); }, 150); });
      qr.addEventListener('mousedown', function (e) { var a = e.target.closest('a[data-id]'); if (a) { e.preventDefault(); add(a.dataset.id); } });
    }
    return function () { alive = false; stops.forEach(function (f) { f(); }); };
  }

  T.view('compare', { title: 'Compare', nav: 'compare', render: render });
})();
