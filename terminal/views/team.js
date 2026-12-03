/* TEAM — one team: header with the numbers that matter, then 1 Overview, 2 Roster, 3 Schedule.
   #/TEAM with no tri is a picker: 30 logos by conference and division. */
(function () {
  'use strict';
  var CSS = [
    /* picker */
    '.v-TEAM .pk { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }',
    '@media (max-width: 1180px) { .v-TEAM .pk { grid-template-columns: 1fr; } }',
    '.v-TEAM .divs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }',
    '.v-TEAM .dv + .dv { border-left: 1px solid var(--ln); }',
    '.v-TEAM .dv h3 { margin: 0; padding: 8px 12px 6px; font: 600 9.5px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); }',
    '.v-TEAM .tile { display: grid; grid-template-columns: 34px 1fr auto; gap: 2px 10px; align-items: center; padding: 8px 12px; border-top: 1px solid var(--ln); cursor: pointer; position: relative; }',
    '.v-TEAM .tile::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 2px; background: var(--tc); opacity: .0; transition: opacity .12s; }',
    '.v-TEAM .tile:hover { background: var(--pn2); }',
    '.v-TEAM .tile:hover::before, .v-TEAM .tile.sel::before { opacity: 1; }',
    '.v-TEAM .tile.sel { background: var(--am2); }',
    '.v-TEAM .tile img { width: 34px; height: 34px; grid-row: span 2; object-fit: contain; }',
    '.v-TEAM .tile .t1 { font: 600 12px var(--mono); letter-spacing: .03em; }',
    '.v-TEAM .tile .t1 span { font: 400 12px var(--sans); color: var(--tx2); margin-left: 6px; letter-spacing: 0; }',
    '.v-TEAM .tile .t2 { font: 10.5px var(--mono); color: var(--mu); grid-column: 2; }',
    '.v-TEAM .tile .t3 { grid-row: span 2; grid-column: 3; grid-row-start: 1; text-align: right; font: 600 12px var(--mono); }',
    '.v-TEAM .tile .t3 small { display: block; font: 10px var(--mono); color: var(--mu); font-weight: 400; }',
    /* hero */
    '.v-TEAM .hero { position: relative; overflow: hidden; display: flex; align-items: center; gap: 18px; padding: 16px 18px; border: 1px solid var(--ln); background: var(--pn); margin-bottom: 10px; }',
    '.v-TEAM .hero::before { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, var(--tcw) 0%, transparent 58%); pointer-events: none; }',
    '.v-TEAM .hero::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--tc); }',
    '.v-TEAM .hero .wm { position: absolute; right: -40px; top: 50%; width: 260px; height: 260px; transform: translateY(-50%); opacity: .045; object-fit: contain; pointer-events: none; filter: grayscale(.2); }',
    '.v-TEAM .hero > * { position: relative; }',
    '.v-TEAM .hero .lg.xl { width: 72px; height: 72px; filter: drop-shadow(0 4px 14px #0008); }',
    '.v-TEAM .hero .id { min-width: 220px; }',
    '.v-TEAM .hero .city { font: 600 10px var(--mono); letter-spacing: .16em; text-transform: uppercase; color: var(--tx2); }',
    '.v-TEAM .hero h1 { font: 600 30px/1.05 var(--sans); letter-spacing: -.02em; margin: 2px 0 6px; }',
    '.v-TEAM .hero .meta { font: 11px var(--mono); color: var(--mu); display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }',
    '.v-TEAM .hero .meta b { color: var(--tx); font-weight: 600; }',
    '.v-TEAM .hero .meta .code { font: 600 10px var(--mono); color: var(--am); letter-spacing: .1em; border: 1px solid var(--amln); padding: 0 5px; }',
    '.v-TEAM .stats { display: grid; grid-template-columns: repeat(8, auto); margin-left: auto; border-left: 1px solid var(--ln); }',
    '.v-TEAM .st { padding: 2px 16px; border-right: 1px solid var(--ln); min-width: 92px; }',
    '.v-TEAM .st:last-child { border-right: 0; }',
    '.v-TEAM .st .v { font: 600 21px/1.15 var(--mono); letter-spacing: -.02em; margin-top: 4px; white-space: nowrap; }',
    '.v-TEAM .st .v.am { color: var(--am); }',
    '.v-TEAM .st .s { font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; margin-top: 2px; }',
    '.v-TEAM .st .s b { color: var(--tx2); font-weight: 600; }',
    '.v-TEAM .st .v .lg { width: 18px; height: 18px; vertical-align: -2px; }',
    '@media (max-width: 1500px) { .v-TEAM .hero { flex-wrap: wrap; } .v-TEAM .stats { margin-left: 0; border-left: 0; width: 100%; grid-template-columns: repeat(8, minmax(0, 1fr)); border-top: 1px solid var(--ln); padding-top: 10px; } .v-TEAM .st { min-width: 0; padding: 2px 12px; } .v-TEAM .st:first-child { padding-left: 0; } }',
    '@media (max-width: 1180px) { .v-TEAM .st .v { font-size: 17px; } }',
    /* overview */
    '.v-TEAM .ov { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 10px; }',
    '.v-TEAM .ov .col { display: grid; gap: 10px; align-content: start; }',
    '.v-TEAM .ov2 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 10px; }',
    '@media (max-width: 1180px) { .v-TEAM .ov { grid-template-columns: 1fr; } .v-TEAM .ov2 { grid-template-columns: 1fr 1fr; } }',
    '.v-TEAM .hb rect.b { transition: opacity .1s; }',
    '.v-TEAM .hb rect.b:hover { opacity: .65; }',
    '.v-TEAM .hb .tk { font: 9.5px var(--mono); fill: var(--mu); }',
    '.v-TEAM .hb .ml { font: 600 10px var(--mono); fill: var(--am); }',
    '.v-TEAM .hb .ref { font: 9px var(--mono); fill: var(--dim); }',
    '.v-TEAM .cap { display: flex; gap: 14px; font: 10.5px var(--mono); color: var(--mu); padding: 0 2px 6px; }',
    '.v-TEAM .cap i { display: inline-block; width: 8px; height: 8px; margin-right: 5px; vertical-align: -1px; }',
    '.v-TEAM .cap b { color: var(--tx); font-weight: 600; }',
    '.v-TEAM .pips { display: flex; gap: 3px; margin: 2px 0 10px; }',
    '.v-TEAM .pips a { flex: 1; height: 26px; display: grid; place-items: center; font: 600 10px var(--mono); border: 1px solid var(--ln2); color: var(--mu); }',
    '.v-TEAM .pips a.w { background: var(--up2); border-color: #3ecf8e44; color: var(--up); }',
    '.v-TEAM .pips a.l { background: var(--dn2); border-color: #ff5d5d44; color: var(--dn); }',
    '.v-TEAM .asof { font: 10px var(--mono); color: var(--dim); }',
    /* tables */
    '.v-TEAM table.grid a.tm { vertical-align: middle; }',
    '.v-TEAM table.grid td.nm a { font-weight: 500; }',
    '.v-TEAM table.grid tr.bench td { opacity: .5; }',
    '.v-TEAM table.grid tr.bench:hover td { opacity: .85; }',
    '.v-TEAM .mb { display: inline-block; position: relative; width: 92px; height: 6px; background: var(--ln); vertical-align: middle; margin-left: 8px; }',
    '.v-TEAM .mb i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--am); }',
    '.v-TEAM .mb u { position: absolute; top: -3px; bottom: -3px; width: 1px; background: var(--tx2); text-decoration: none; }',
    '.v-TEAM .wb { display: inline-block; position: relative; width: 110px; height: 8px; background: var(--ln); vertical-align: middle; margin-right: 8px; }',
    '.v-TEAM .wb i { position: absolute; left: 0; top: 0; bottom: 0; }',
    '.v-TEAM .wb::after { content: ""; position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--ln2); }',
    '.v-TEAM .rk { font-size: 9.5px; color: var(--dim); margin-left: 4px; display: inline-block; min-width: 24px; text-align: left; }',
    '.v-TEAM .res { font: 600 10px/16px var(--mono); padding: 0 5px; display: inline-block; }',
    '.v-TEAM .res.w { background: var(--up2); color: var(--up); }',
    '.v-TEAM .res.l { background: var(--dn2); color: var(--dn); }',
    '.v-TEAM .sch { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 10px; align-items: start; }',
    '@media (max-width: 1180px) { .v-TEAM .sch { grid-template-columns: 1fr; } }',
    '.v-TEAM .tnm { color: var(--tx2); font: 12px var(--sans); margin-left: 7px; }',
    '.v-TEAM table.grid th.pl { width: 32%; }',
    '.v-TEAM table.grid td.nm .tag { margin-left: 6px; }',
    '.v-TEAM table.grid td.dt { font: 11.5px var(--mono); color: var(--tx2); }',
    /* since-last-visit tags and their one-line note (in the tab row) */
    '.v-TEAM .st .v .dl { font: 600 10px var(--mono); letter-spacing: 0; margin-left: 5px; vertical-align: 3px; }',
    '.v-TEAM .dl.up { color: var(--up); } .v-TEAM .dl.dn { color: var(--dn); }',
    '.v-TEAM .tabs .since { margin-left: auto; align-self: center; font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; padding-right: 2px; }',
    '.v-TEAM .tabs .since b { color: var(--tx2); font-weight: 500; }',
    /* inside a workspace pane */
    '@container pane (max-width: 900px) {',
    '  .v-TEAM .hero { flex-wrap: wrap; gap: 8px 12px; padding: 10px 12px; margin-bottom: 8px; }',
    '  .v-TEAM .hero .wm { width: 170px; height: 170px; right: -30px; }',
    '  .v-TEAM .hero .lg.xl { width: 44px; height: 44px; }',
    '  .v-TEAM .hero .id { min-width: 0; flex: 1; }',
    '  .v-TEAM .hero h1 { font-size: 21px; margin: 1px 0 4px; }',
    '  .v-TEAM .stats { margin-left: 0; border-left: 0; width: 100%; grid-template-columns: repeat(6, minmax(0, 1fr)); border-top: 1px solid var(--ln); padding-top: 6px; row-gap: 6px; }',
    '  .v-TEAM .st { min-width: 0; padding: 0 10px; } .v-TEAM .st:first-child { padding-left: 0; } .v-TEAM .st-last, .v-TEAM .st-next { display: none; } .v-TEAM .st-top6 { border-right: 0; }',
    '  .v-TEAM .st .v { font-size: 15px; margin-top: 1px; } .v-TEAM .st .s { font-size: 9.5px; overflow: hidden; text-overflow: ellipsis; }',
    '  .v-TEAM .tabs .since { display: none; }',
    '  .v-TEAM .ov { grid-template-columns: 1fr; } .v-TEAM .ov2 { grid-template-columns: 1fr 1fr; } .v-TEAM .ov2 > .pn:first-child { grid-column: 1 / -1; }',
    '  .v-TEAM .sch { grid-template-columns: 1fr; } .v-TEAM .pk { grid-template-columns: 1fr; }',
    '  .v-TEAM .c-pos, .v-TEAM .c-tr, .v-TEAM .c-onet, .v-TEAM .tnm, .v-TEAM .mb, .v-TEAM .wb { display: none; }',
    '  .v-TEAM table.grid th.pl { width: auto; }',
    '}',
    '@container pane (max-width: 560px) { .v-TEAM .ov2 { grid-template-columns: 1fr; } .v-TEAM .stats { grid-template-columns: repeat(3, minmax(0, 1fr)); } .v-TEAM .st:nth-child(4) { padding-left: 0; } .v-TEAM .c-age, .v-TEAM .c-od { display: none; } .v-TEAM .divs { grid-template-columns: 1fr; } .v-TEAM .dv + .dv { border-left: 0; } }'
  ].join('\n');
  function inject() { if (document.getElementById('css-TEAM')) return; var s = document.createElement('style'); s.id = 'css-TEAM'; s.textContent = CSS; document.head.appendChild(s); }

  var DIVS = { E: [['Atlantic', ['BOS', 'BKN', 'NYK', 'PHI', 'TOR']], ['Central', ['CHI', 'CLE', 'DET', 'IND', 'MIL']], ['Southeast', ['ATL', 'CHA', 'MIA', 'ORL', 'WAS']]],
    W: [['Northwest', ['DEN', 'MIN', 'OKC', 'POR', 'UTA']], ['Pacific', ['GSW', 'LAC', 'LAL', 'PHX', 'SAC']], ['Southwest', ['DAL', 'HOU', 'MEM', 'NOP', 'SAS']]] };
  var STATUS = { 1: 'Out', 2: 'Doubtful', 3: 'Questionable', 4: 'Probable' };
  var TABS = [['overview', 'Overview'], ['roster', 'Roster'], ['schedule', 'Schedule']];
  var tab = 'overview';

  /* ---------- helpers ---------- */
  function dn(d) { return Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(2010, 0, 1)) / 864e5); }
  function wpct(t) { return t.w == null || t.w + t.l === 0 ? null : t.w / (t.w + t.l); }
  function seedOf(tri) {
    var c = T.TM[tri].conf, s = T.H.teams.filter(function (t) { return t.conf === c; }).sort(function (a, b) {
      return ((wpct(b) || 0) - (wpct(a) || 0)) || ((b.w || 0) - (a.w || 0)) || ((b.r ? b.r[0] : -99) - (a.r ? a.r[0] : -99));
    });
    for (var i = 0; i < s.length; i++) if (s[i].tri === tri) return i + 1;
    return null;
  }
  function results(tri) { return (T.H.finals || []).filter(function (f) { return f[1] === tri || f[2] === tri; }).map(function (f) { return T.result(f, tri); }); }
  /* last-n results {w, l, str:'WWLWL' oldest first, games}: the core's T.form when present */
  function lastN(tri, n) {
    if (T.form) try { var f = T.form(tri, n); if (f) return f; } catch (e) { }
    var g = results(tri).slice(-n), w = g.filter(function (r) { return r.won; }).length;
    return { w: w, l: g.length - w, str: g.map(function (r) { return r.won ? 'W' : 'L'; }).join(''), games: g };
  }
  function streak(tri) { var s = lastN(tri, 200).str || '', c = s.slice(-1), k = 0; while (k < s.length && s.charAt(s.length - 1 - k) === c) k++; return c ? { won: c === 'W', k: k } : null; }
  /* seed odds {p:[share per seed 1–15], top6, playin, out}: the core's T.seedOdds when present */
  function odds(t) {
    if (T.seedOdds) try { var o = T.seedOdds(t); if (o) return o; } catch (e) { }
    if (!t.seeds) return null;
    var n = t.seeds.reduce(function (a, b) { return a + b; }, 0); if (!n) return null;
    var p = t.seeds.map(function (c) { return c / n; }), sl = function (a, b) { return p.slice(a, b).reduce(function (x, y) { return x + y; }, 0); };
    return { n: n, p: p, top6: sl(0, 6), playin: sl(6, 10), out: sl(10, 15) };
  }
  /* since-last-visit tags (core T.dmark) and the one-line note that explains them */
  function dm(id, f, o) { if (!T.dmark || !T.SINCE) return ''; try { return T.dmark('team', id, f, o) || ''; } catch (e) { return ''; } }
  function seenDay(s) { if (s == null) return ''; if (typeof s === 'number') s = new Date(s).toISOString(); s = String(s); return /^\d{4}-\d\d-\d\d/.test(s) ? T.day(s.slice(0, 10)) : s; }
  function sinceNote() { var S = T.SINCE; if (!S || !T.dmark) return ''; return '<span class="since" data-tip="Small ▲▼ tags in the header: change since the build you last saw">' + (S.demo ? 'Since <b>DEMO</b> baseline' : 'Since build <b>' + T.esc(String(S.built || '').replace('T', ' ').slice(0, 16)) + '</b>') + (S.seen ? ' (last seen ' + T.esc(seenDay(S.seen)) + ')' : '') + '</span>'; }
  function gameFor(date, tri) { var gs = T.H.games.filter(function (g) { return g.date === date && (g.home === tri || g.away === tri); }); return gs[0] || null; }
  function alpha(hex, a) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(255,166,43,' + a + ')'; var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  /* the brighter of a team's colours, so the wash and edge read on the dark glass */
  function teamHue(tri) {
    var c = T.H.colors[tri] || [], lum = function (h) { var n = parseInt((h || '#000000').slice(1), 16); return 0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255); };
    var a = c[0] || '#888888', b = T.color(tri);
    return lum(a) >= 40 ? a : b;
  }
  function injTag(t, pid, st) {
    var x = t.inj && t.inj[pid], lab = x ? x[0] : st && STATUS[st];
    if (!lab) return '';
    var cls = /out|doubt/i.test(lab) ? 'dn' : /quest|day/i.test(lab) ? 'am' : /prob/i.test(lab) ? 'up' : '';
    var tip = '<b>' + T.esc(lab) + '</b>' + (x && x[1] ? '<br>est. return ' + T.dayY(x[1]) : '') + (x && x[2] != null ? '<br>chance he plays next game ' + T.pct(x[2]) : '');
    return '<span class="tag ' + cls + '" data-tip="' + T.esc(tip) + '">' + T.esc(lab.toUpperCase()) + (x && x[1] ? ' · ' + T.esc(T.day(x[1]).slice(4).toUpperCase()) : '') + '</span>';
  }

  /* ---------- picker ---------- */
  function picker(root) {
    var m = T.H.meta;
    var conf = function (c) {
      return T.panel({ title: c === 'E' ? 'Eastern Conference' : 'Western Conference', code: c === 'E' ? 'EAST' : 'WEST', right: 'record · seed · net · proj W', flush: true, body: '<div class="divs">' + DIVS[c].map(function (d) {
        return '<div class="dv"><h3>' + d[0] + '</h3>' + d[1].slice().sort(function (a, b) { return (wpct(T.TM[b]) || 0) - (wpct(T.TM[a]) || 0); }).map(function (tri) {
          var t = T.TM[tri], l = T.LOGO[tri], net = t.r ? t.r[0] : null;
          return '<div class="tile" data-href="#/TEAM/' + tri + '" style="--tc:' + teamHue(tri) + '">' + (l ? '<img src="' + (l[1] || l[0]) + '" alt="">' : '<i></i>') +
            '<div class="t1">' + tri + '<span>' + T.esc(t.name) + '</span></div><div class="t3 ' + T.cls(net) + '" data-tip="' + T.esc('net rating ' + T.sg(net, 2) + (t.rank ? ', ' + T.ordinal(t.rank) + ' in the league' : '') + '<br>projected wins ' + T.fx(t.pw, 1)) + '">' + T.sg(net, 2) + '<small>' + T.fx(t.pw, 1) + ' W</small></div>' +
            '<div class="t2">' + (t.w == null ? T.DASH : t.w + '-' + t.l) + ' · ' + T.ordinal(seedOf(tri)) + ' ' + c + (t.rank ? ' · <span class="dim">#' + t.rank + '</span>' : '') + '</div></div>';
        }).join('') + '</div>';
      }).join('') + '</div>' });
    };
    root.innerHTML = T.head('Teams', 'TEAM', 'pick a team · ratings ' + T.day(m.asof) + ' · results thru ' + T.day(m.wl_thru)) + '<div class="pk">' + conf('E') + conf('W') + '</div>';
  }

  /* ---------- hero ---------- */
  function hero(t) {
    var m = T.H.meta, sd = seedOf(t.tri), lf = T.LAST[t.tri] && T.result(T.LAST[t.tri], t.tri), nx = T.teamGames(t.tri)[0];
    var f10 = lastN(t.tri, 10), sk = streak(t.tri), od = odds(t);
    var hue = teamHue(t.tri), l = T.LOGO[t.tri];
    var stat = function (lab, v, sub, cls, tip) { return '<div class="st st-' + lab.toLowerCase().replace(/[^a-z0-9]/g, '') + '"' + (tip ? ' data-tip="' + T.esc(tip) + '"' : '') + '><div class="lab">' + lab + '</div><div class="v ' + (cls || '') + '">' + v + '</div><div class="s">' + (sub || '&nbsp;') + '</div></div>'; };
    var s = '<div class="hero" style="--tc:' + hue + ';--tcw:' + alpha(hue, 0.30) + '">' + (l ? '<img class="wm" src="' + (l[1] || l[0]) + '" alt="">' : '') + T.logo(t.tri, 'xl') +
      '<div class="id"><div class="city">' + T.esc(t.city) + '</div><h1>' + T.esc(t.name) + '</h1><div class="meta"><span class="code">' + t.tri + '</span><span>' + (t.conf === 'E' ? 'EAST' : 'WEST') + '</span><span class="dim">·</span><span><b>' + T.ordinal(sd) + '</b> seed</span>' +
      (sk ? '<span class="dim">·</span><span>L10 <b>' + f10.w + '-' + f10.l + '</b></span><span class="' + (sk.won ? 'up' : 'dn') + '">' + (sk.won ? 'W' : 'L') + sk.k + '</span>' : '') + '</div></div>';
    s += '<div class="stats">' +
      stat('Record', t.w == null ? T.DASH : t.w + '-' + t.l, wpct(t) == null ? '' : wpct(t).toFixed(3).replace(/^0/, '') + ' · thru ' + T.day(m.wl_thru).slice(4)) +
      stat('Net', T.sg(t.r && t.r[0], 2) + dm(t.tri, 'net', { n: 1 }), t.rank ? '<b>' + T.ordinal(t.rank) + '</b> of 30' : '', T.cls(t.r && t.r[0]), 'Points per 100 possessions better than the league average, with the players expected to play next') +
      stat('Off', T.sg(t.r && t.r[1], 2) + dm(t.tri, 'off', { n: 1 }), t.orank ? '<b>' + T.ordinal(t.orank) + '</b>' : '') +
      stat('Def', T.sg(t.r && t.r[2], 2) + dm(t.tri, 'def', { n: 1 }), t.drank ? '<b>' + T.ordinal(t.drank) + '</b>' : '') +
      stat('Proj W', T.fx(t.pw, 1) + dm(t.tri, 'pw', { n: 1 }), t.ol != null ? 'outlook ' + T.sg(t.ol, 2) : '', 'am', 'Projected final wins, mean of the simulated seasons. Outlook: rest-of-season strength used by the simulation') +
      stat('Top 6', od ? pctS(od.top6) + dm(t.tri, 'po', { pct: true }) : T.DASH, od ? 'top 10 <b>' + pctS(od.out != null ? 1 - od.out : od.top6 + od.playin) + '</b>' : '', '', 'Playoff chance: share of simulated seasons finishing seeded 1–6 (top 10 adds the play-in)') +
      stat('Last', lf ? '<span class="' + (lf.won ? 'up' : 'dn') + '">' + (lf.won ? 'W' : 'L') + '</span> ' + lf.us + '–' + lf.them : T.DASH, lf ? (lf.home ? 'vs ' : '@ ') + '<b>' + lf.opp + '</b> · ' + T.day(lf.date).slice(0, 3) + ' ' + T.day(lf.date).slice(4) : '') +
      stat('Next', nx ? '<span class="mu" style="font-size:13px">' + (nx.home ? 'vs' : '@') + '</span> ' + T.logo(nx.opp) + ' ' + nx.opp : T.DASH, nx ? T.day(nx.g.date) + ' · <b class="' + (nx.p >= 0.5 ? 'up' : 'dn') + '">' + T.pct(nx.p) + '</b>' + (nx.locked ? ' <span class="am">LOCK</span>' : '') : '') +
      '</div></div>';
    return s;
  }

  function pctS(p) { return p == null ? T.DASH : p >= 0.995 && p < 1 ? '&gt;99%' : p > 0 && p < 0.005 ? '&lt;1%' : T.pct(p); }

  /* ---------- small histogram ---------- */
  function bars(vals, o) {   // o: {W, H, color(i), tip(i), label(i), mark:{x (bar units), label}, ref:{x, label}}
    var W = o.W || 360, Hh = o.H || 150, n = vals.length, mx = Math.max.apply(null, vals) || 1, pl = 6, pr = 6, pt = 18, pb = 18, bw = (W - pl - pr) / n, s = '';
    s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + (Hh - pb + 0.5) + '" y2="' + (Hh - pb + 0.5) + '" stroke="var(--ln2)"/>';
    if (o.ref) { var rx = pl + o.ref.x * bw; s += '<line x1="' + rx + '" x2="' + rx + '" y1="' + (pt - 6) + '" y2="' + (Hh - pb) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/><text class="ref" x="' + (rx - 3) + '" y="' + (pt - 1) + '" text-anchor="end">' + (o.mark && Math.abs(o.mark.x - o.ref.x) < 3 ? '' : o.ref.label) + '</text>'; }
    vals.forEach(function (v, i) {
      var h = v / mx * (Hh - pt - pb), x = pl + i * bw + (bw > 6 ? 1 : 0.5);
      s += '<rect class="b" x="' + x.toFixed(1) + '" y="' + (Hh - pb - Math.max(h, v > 0 ? 1 : 0)).toFixed(1) + '" width="' + Math.max(bw - (bw > 6 ? 2 : 1), 1).toFixed(1) + '" height="' + Math.max(h, v > 0 ? 1 : 0).toFixed(1) + '" fill="' + o.color(i) + '"/>';
      s += '<rect x="' + (pl + i * bw).toFixed(1) + '" y="' + pt + '" width="' + bw.toFixed(1) + '" height="' + (Hh - pt) + '" fill="transparent" data-tip="' + T.esc(o.tip(i)) + '"/>';
      var lb = o.label(i); if (lb !== '') s += '<text class="tk" x="' + (pl + (i + 0.5) * bw).toFixed(1) + '" y="' + (Hh - 4) + '" text-anchor="middle">' + lb + '</text>';
    });
    if (o.mark) { var mxp = pl + o.mark.x * bw; s += '<line x1="' + mxp + '" x2="' + mxp + '" y1="' + (pt - 6) + '" y2="' + (Hh - pb) + '" stroke="var(--am)"/><text class="ml" x="' + (mxp + 4) + '" y="' + (pt - 1) + '">' + o.mark.label + '</text>'; }
    return '<svg class="hb" width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" style="display:block">' + s + '</svg>';
  }
  function winDist(t, W) {
    if (!t.wd) return '<div class="empty">No projection in this build.</div>';
    var lo = t.wd[0], c = t.wd.slice(1), tot = c.reduce(function (a, b) { return a + b; }, 0) || 1;
    return bars(c, {
      W: W, H: 132,
      color: function (i) { var w = lo + i; return w >= 41 ? 'rgba(62,207,142,.5)' : 'rgba(255,93,93,.4)'; },
      tip: function (i) { return '<b>' + (lo + i) + ' wins</b> ' + (c[i] / tot * 100).toFixed(1) + '%'; },
      label: function (i) { return (lo + i) % 10 === 0 ? lo + i : ''; },
      mark: t.pw != null ? { x: t.pw - lo + 0.5, label: T.fx(t.pw, 1) } : null,
      ref: 41 - lo >= 0 && 41 - lo <= c.length ? { x: 41 - lo, label: '.500' } : null
    });
  }
  function seedDist(t, W) {
    var od = odds(t);
    if (!od) return '<div class="empty">No projection in this build.</div>';
    return bars(od.p, {
      W: W, H: 132,
      color: function (i) { return i < 6 ? 'rgba(62,207,142,.6)' : i < 10 ? 'rgba(255,166,43,.7)' : 'rgba(185,182,174,.28)'; },
      tip: function (i) { return '<b>' + T.ordinal(i + 1) + ' seed</b> ' + (od.p[i] * 100).toFixed(1) + '%'; },
      label: function (i) { return i + 1; }
    });
  }

  /* ---------- tabs ---------- */
  function overview(el, t, small) {
    var m = T.H.meta, gs = T.teamGames(t.tri).slice(0, 6), rs = lastN(t.tri, 10).games || [];
    var nextRows = gs.map(function (x) {
      return '<tr data-href="#/GAME/' + x.g.id + '"><td class="dt" style="width:84px">' + T.day(x.g.date) + '</td><td><span class="mu sm">' + (x.home ? 'vs' : '@') + '</span> ' + T.tlink(x.opp) + '</td><td class="n">' + T.pct(x.p) + '</td><td class="n mu">' + T.sg(x.m, 1) + '</td><td>' + (x.locked ? '<span class="tag am">LOCK</span>' : '') + '</td></tr>';
    }).join('');
    var pips = '<div class="pips">' + rs.map(function (r) {
      return '<a class="' + (r.won ? 'w' : 'l') + '" href="#/TEAM/' + r.opp + '" data-tip="' + T.esc(T.day(r.date) + ' · ' + (r.home ? 'vs ' : '@ ') + r.opp + ' · <b>' + (r.won ? 'W' : 'L') + ' ' + r.us + '–' + r.them + '</b>') + '">' + (r.won ? 'W' : 'L') + '</a>';
    }).join('') + '</div>';
    var hw = 0, hl = 0, aw = 0, al = 0, pf = 0, pa = 0;
    results(t.tri).forEach(function (r) { if (r.home) { if (r.won) hw++; else hl++; } else { if (r.won) aw++; else al++; } pf += r.us; pa += r.them; });
    var ng = hw + hl + aw + al;
    var kv = '<dl class="kv">' +
      '<dt>Home</dt><dd>' + hw + '-' + hl + '</dd><dt>Away</dt><dd>' + aw + '-' + al + '</dd>' +
      '<dt>Points for / against</dt><dd>' + (ng ? (pf / ng).toFixed(1) + ' / ' + (pa / ng).toFixed(1) : T.DASH) + '</dd>' +
      '<dt>Avg margin</dt><dd class="' + T.cls(pf - pa) + '">' + (ng ? T.sg((pf - pa) / ng, 1) : T.DASH) + '</dd>' +
      '<dt>Outlook (rest of season)</dt><dd>' + T.sg(t.ol, 2) + '</dd>' +
      '<dt>Injured / listed</dt><dd>' + Object.keys(t.inj || {}).length + '</dd>' +
      '</dl>';
    el.innerHTML = '<div class="ov"><div class="col">' +
      T.panel({ title: 'Net rating', code: 'TREND', right: 'per 100 · ' + T.day(T.H.team_dates[0]) + ' – ' + T.day(T.H.team_dates[T.H.team_dates.length - 1]), body: '<div class="tm-ch"></div>' }) +
      '</div><div class="col">' +
      T.panel({ title: 'Win distribution', code: 'WINS', right: 'simulated seasons', body: '<div class="cap"><span><i style="background:var(--am)"></i>mean <b>' + T.fx(t.pw, 1) + '</b></span><span><i style="background:rgba(62,207,142,.5)"></i>41+</span><span><i style="background:rgba(255,93,93,.4)"></i>under .500</span></div>' + '<div data-bars="w"></div>' }) +
      T.panel({ title: 'Seed distribution', code: 'SEED', right: (t.conf === 'E' ? 'East' : 'West') + ' 1–15', body: '<div class="cap"><span><i style="background:rgba(62,207,142,.6)"></i>1–6</span><span><i style="background:rgba(255,166,43,.7)"></i>play-in 7–10</span><span><i style="background:rgba(185,182,174,.28)"></i>11–15</span></div>' + '<div data-bars="s"></div>' }) +
      '</div></div><div class="ov2">' +
      T.panel({ title: 'Next up', code: 'SCHED', right: '<button type="button" data-goto="schedule" class="am">3 schedule →</button>', flush: true, body: gs.length ? '<table class="grid dense"><tbody>' + nextRows + '</tbody></table>' : '<div class="empty">No scheduled game in this build.</div>' }) +
      T.panel({ title: 'Last ' + rs.length, code: 'FORM', right: 'oldest → newest', body: pips + kv }) +
      T.panel({ title: 'Top of the rotation', code: 'ROSTER', right: '<button type="button" data-goto="roster" class="am">2 roster →</button>', flush: true, body: '<table class="grid dense"><tbody>' + t.roster.slice(0, 6).map(function (r) {
        var p = T.P[r[0]], n = p ? T.net(p) : null;
        return '<tr' + (p ? ' data-href="#/PLYR/' + r[0] + '"' : '') + '><td>' + (p ? T.plink(r[0], r[8]) : T.esc(r[8])) + ' ' + injTag(t, r[0], r[5]) + '</td><td class="n mu">' + (r[1] * 48).toFixed(0) + '\'</td><td class="n" style="' + T.heat(n, 6) + '">' + T.sg(n, 2) + '</td></tr>';
      }).join('') + '</tbody></table>' }) +
      '</div><p class="asof">Ratings ' + T.dayY(m.asof) + ' · results thru ' + T.dayY(m.wl_thru) + ' · simulation as of the ' + T.dayY(m.asof) + ' build. Hover any bar for its share.</p>';
    el.querySelectorAll('[data-bars]').forEach(function (b) {
      var last = 0, draw = function () { var w = Math.floor(b.clientWidth); if (Math.abs(w - last) < 4) return; last = w; b.innerHTML = b.dataset.bars === 'w' ? winDist(t, w) : seedDist(t, w); };
      draw(); if (window.ResizeObserver) new ResizeObserver(draw).observe(b);
    });
    var ds = T.H.team_dates, xs = [], ys = [];
    (t.h || []).forEach(function (v, i) { if (v != null && ds[i]) { xs.push(dn(ds[i])); ys.push(v / 10); } });
    T.chart(el.querySelector('.tm-ch'), {
      series: [{ name: t.tri + ' net', x: xs, y: ys }], h: small ? 190 : innerWidth < 1180 ? 260 : 362, zero: 'auto',
      xfmt: function (x) { return T.day(T.dayN(x)); }, yfmt: function (v) { return T.sg(v, 1); },
      xticks: function (x0, x1) { var out = [], d; for (d = x0; d <= x1; d += 7) { var iso = T.dayN(d); out.push({ x: d, label: +iso.slice(8, 10) + ' ' + T.day(iso).slice(-3) }); } return out; }
    });
  }

  var RS = { k: 'min', dir: -1 };
  function roster(el, t) {
    var m = T.H.meta, rows = t.roster.slice();
    var val = function (r) { var p = T.P[r[0]]; switch (RS.k) { case 'min': return r[1]; case 'pl': return r[3]; case 'off': return p ? p.o : null; case 'def': return p ? p.d : null; case 'net': return p ? T.net(p) : null; case 'n': return r[8] || (p && p.n) || ''; case 'age': return p ? p.age : null; } return r[1]; };
    rows.sort(function (a, b) { var va = val(a), vb = val(b); if (va == null) return 1; if (vb == null) return -1; return (va < vb ? -1 : va > vb ? 1 : 0) * RS.dir || b[1] - a[1]; });
    var th = function (l, k, cls, tip) { return '<th class="' + (cls || '') + (k === RS.k ? ' on' + (RS.dir === 1 ? ' asc' : '') : '') + '"' + (k ? ' data-sort="' + k + '"' : '') + (tip ? ' data-tip="' + T.esc(tip) + '"' : '') + '>' + l + '</th>'; };
    var listed = Object.keys(t.inj || {}).filter(function (pid) { return !t.roster.some(function (r) { return String(r[0]) === pid; }); });
    var s = '<table class="grid"><thead><tr>' + th('Player', 'n', 'pl') + th('Pos', null, 'c-pos') + th('Age', 'age', 'n c-age') + th('Min', 'min', 'n', 'Expected minutes next game; bar = share of 48, tick = healthy share') + th('Plays', 'pl', 'n', 'Chance he plays the next game') +
      th('Off', 'off', 'n c-od') + th('Def', 'def', 'n c-od') + th('Net', 'net', 'n', 'Player rating, points per 100 better than average; small number = league rank') + th('Trend', null, 'c-tr', 'Recent daily net rating') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      var p = T.P[r[0]], n = p ? T.net(p) : null, sp = p && p.sp ? p.sp.map(function (v) { return v / 100; }) : null;
      s += '<tr' + (p ? ' data-href="#/PLYR/' + r[0] + '"' : '') + (r[1] < 0.02 ? ' class="bench"' : '') + '>' +
        '<td class="nm">' + (p ? T.plink(r[0], r[8]) : T.esc(r[8])) + ' ' + injTag(t, r[0], r[5]) + '</td>' +
        '<td class="mu sm c-pos">' + (p && p.bk ? p.bk : '') + '</td>' +
        '<td class="n mu c-age">' + (p && p.age ? p.age.toFixed(1) : '') + '</td>' +
        '<td class="n">' + (r[1] * 48).toFixed(1) + '<span class="mb" data-tip="' + T.esc('next game ' + (r[1] * 48).toFixed(1) + ' min · healthy ' + (r[4] * 48).toFixed(1) + ' min') + '"><i style="width:' + Math.min(100, r[1] * 100).toFixed(1) + '%"></i>' + (r[4] ? '<u style="left:' + Math.min(100, r[4] * 100).toFixed(1) + '%"></u>' : '') + '</span></td>' +
        '<td class="n ' + (r[3] < 0.6 ? 'dn' : '') + '">' + T.pct(r[3]) + '</td>' +
        '<td class="n c-od">' + T.sg(p && p.o, 2) + '</td><td class="n c-od">' + T.sg(p && p.d, 2) + '</td>' +
        '<td class="n b" style="' + T.heat(n, 6) + '">' + T.sg(n, 2) + '<span class="rk">' + (p && p.rank ? p.rank : '') + '</span></td>' +
        '<td class="c-tr">' + (sp ? T.spark(sp, { w: 84, h: 16, base: 0 }) : '') + '</td></tr>';
    });
    s += '</tbody></table>';
    if (listed.length) s += '<div class="note" style="padding:8px 10px;margin:0;border-top:1px solid var(--ln)">Also on the injury report: ' + listed.map(function (pid) { return (T.P[pid] ? T.plink(pid) : T.esc(T.pname(pid))) + ' ' + injTag(t, pid); }).join(' &nbsp; ') + '</div>';
    el.innerHTML = T.panel({ title: 'Rotation', code: 'ROSTER', right: 'minutes for the ' + T.day(t.asof) + ' game · injury report ' + T.esc(m.report || T.DASH) + ' · ratings ' + T.day(m.asof), flush: true, body: s });
  }

  function schedule(el, t) {
    var m = T.H.meta, gs = T.teamGames(t.tri), rs = results(t.tri), w = 0, l = 0;
    var rec = rs.map(function (r) { if (r.won) w++; else l++; return w + '-' + l; });
    var up = '<table class="grid"><thead><tr><th>Date</th><th>Tip ET</th><th>Opponent</th><th class="n c-onet" data-tip="Opponent net rating">Opp net</th><th>Win probability</th><th class="n">Margin</th><th></th></tr></thead><tbody>' + gs.map(function (x) {
      var o = T.TM[x.opp], pc = x.p == null ? null : x.p;
      return '<tr data-href="#/GAME/' + x.g.id + '"><td class="dt">' + T.day(x.g.date) + '</td><td class="mu mono sm">' + T.tipET(x.g.utc) + '</td>' +
        '<td><span class="mu sm" style="display:inline-block;width:18px">' + (x.home ? 'vs' : '@') + '</span>' + T.tlink(x.opp) + '<span class="tnm">' + (o ? T.esc(o.name) : '') + '</span></td>' +
        '<td class="n mu c-onet">' + T.sg(o && o.r ? o.r[0] : null, 2) + '</td>' +
        '<td>' + (pc == null ? '' : '<span class="wb"><i style="width:' + (pc * 100).toFixed(1) + '%;background:' + (pc >= 0.5 ? 'var(--up)' : 'var(--dn)') + ';opacity:.75"></i></span><span class="mono b ' + (pc >= 0.5 ? 'up' : 'dn') + '">' + T.pct(pc) + '</span>') + '</td>' +
        '<td class="n">' + T.sg(x.m, 1) + '</td><td>' + (x.locked ? '<span class="tag am" data-tip="' + T.esc('Forecast locked ' + (x.g.made ? T.dayY(x.g.made) : '') + ' · ' + T.esc(x.g.src || '')) + '">LOCK</span>' : '<span class="tag" data-tip="Not locked yet: implied by the ratings">IMPL</span>') + '</td></tr>';
    }).join('') + '</tbody></table>';
    if (!gs.length) up = '<div class="empty">No scheduled game in this build.</div>';
    var past = '<table class="grid"><thead><tr><th>Date</th><th>Opponent</th><th>Result</th><th class="n">Score</th><th class="n">Margin</th><th class="n">Record</th><th class="n" data-tip="Locked pre-game win chance, where the build has it">Pre</th></tr></thead><tbody>' + rs.map(function (r, i) {
      var g = gameFor(r.date, t.tri), p = g && g.p != null ? (g.home === t.tri ? g.p : 1 - g.p) : null;
      return { i: i, h: '<tr' + (g ? ' data-href="#/GAME/' + g.id + '"' : '') + '><td class="dt">' + T.day(r.date) + '</td><td><span class="mu sm" style="display:inline-block;width:18px">' + (r.home ? 'vs' : '@') + '</span>' + T.tlink(r.opp) + '</td>' +
        '<td><span class="res ' + (r.won ? 'w' : 'l') + '">' + (r.won ? 'W' : 'L') + '</span></td><td class="n">' + r.us + '–' + r.them + '</td><td class="n ' + (r.won ? 'up' : 'dn') + '">' + T.sg(r.us - r.them, 0) + '</td><td class="n mu">' + rec[i] + '</td><td class="n mu">' + (p == null ? '' : T.pct(p)) + '</td></tr>' };
    }).reverse().map(function (x) { return x.h; }).join('') + '</tbody></table>';
    el.innerHTML = '<div class="sch">' + T.panel({ title: 'Upcoming', code: 'NEXT', right: gs.length + ' games in this build · ' + gs.filter(function (x) { return x.locked; }).length + ' locked', flush: true, body: up }) +
      T.panel({ title: 'Results', code: 'FINALS', right: rs.length + ' games · thru ' + T.day(m.wl_thru), flush: true, body: past }) + '</div>';
  }

  /* ---------- view ---------- */
  T.view('TEAM', {
    name: 'Team', desc: 'Team page: rating, projection, roster, schedule',
    render: function (root, args, ctx) {
      inject();
      var tri = (args[0] || '').toUpperCase(), t = T.TM[tri];
      if (!tri || !t) { picker(root); if (tri) root.insertAdjacentHTML('afterbegin', '<p class="note">No team ' + T.esc(tri) + '. Pick one:</p>'); return; }
      var a1 = (args[1] || '').toLowerCase(); if (a1) TABS.forEach(function (x, i) { if (x[0] === a1 || String(i + 1) === a1) tab = x[0]; });
      root.innerHTML = hero(t) + T.tabs(TABS, tab, 'team') + '<div class="tm-body"></div>';
      var note = sinceNote(), tb = root.querySelector('.tabs');
      if (note && tb) tb.insertAdjacentHTML('beforeend', note);
      /* record the tab without navigating: ctx.replace in the round-2 core, replaceState before it */
      function remember() { var h = '#/TEAM/' + tri + '/' + tab; if (ctx && ctx.replace) ctx.replace(h); else try { history.replaceState(null, '', h); } catch (e) { } }
      function show() {
        var b = root.querySelector('.tm-body'), small = !!(ctx && ctx.pane) || (root.clientWidth > 0 && root.clientWidth < 900);
        root.querySelectorAll('.tabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.tab === tab); });
        if (tab === 'roster') roster(b, t); else if (tab === 'schedule') schedule(b, t); else overview(b, t, small);
      }
      show();
      root.addEventListener('click', function (e) {
        var b = e.target.closest('.tabs button'), go = e.target.closest('[data-goto]');
        if (go) { e.preventDefault(); b = root.querySelector('.tabs button[data-tab="' + go.dataset.goto + '"]'); }
        if (b) { tab = b.dataset.tab; remember(); show(); return; }
        var th = e.target.closest('th[data-sort]');
        if (th && tab === 'roster') { var k = th.dataset.sort; RS = RS.k === k ? { k: k, dir: -RS.dir } : { k: k, dir: k === 'n' ? 1 : -1 }; roster(root.querySelector('.tm-body'), t); }
      });
    }
  });
})();
