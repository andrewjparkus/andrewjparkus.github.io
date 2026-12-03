/* HOME — Monitor: the launchpad. Index strip, next slate, last night, power board, off/def map, player movers.
   Fits 1600x1000 without page scroll (panels scroll inside); stacks below 1300px wide. */
(function () {
  'use strict';
  var CSS = [
    '.v-HOME .hm { display: flex; flex-direction: column; gap: 10px; height: 100%; min-height: 0; }',
    '.v-HOME .vh { margin-bottom: 0; }',
    /* index strip */
    '.v-HOME .ix { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); background: var(--pn); border: 1px solid var(--ln); flex: none; }',
    '.v-HOME .ix > a { display: flex; flex-direction: column; gap: 4px; padding: 7px 11px 8px; border-left: 1px solid var(--ln); min-width: 0; position: relative; }',
    '.v-HOME .ix > a:first-child { border-left: 0; }',
    '.v-HOME .ix > a:hover { background: var(--pn2); color: inherit; }',
    '.v-HOME .ix > a:hover .lab { color: var(--am); }',
    '.v-HOME .ix > a.k1::before { content: ""; position: absolute; left: 0; right: 0; top: -1px; height: 2px; background: var(--am); }',
    '.v-HOME .ix .v { font: 600 17px/20px var(--mono); letter-spacing: -.01em; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; }',
    '.v-HOME .ix .v .lg { width: 18px; height: 18px; vertical-align: 0; flex: none; }',
    '.v-HOME .ix .v small { font: 500 11px var(--mono); color: var(--tx2); letter-spacing: 0; overflow: hidden; text-overflow: ellipsis; }',
    '.v-HOME .ix .lab { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-HOME .ix .s { font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    /* columns */
    '.v-HOME .cols { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(420px, 1fr) minmax(420px, 1.32fr) minmax(470px, 1.18fr); gap: 10px; }',
    '.v-HOME .col { display: flex; flex-direction: column; gap: 10px; min-height: 0; min-width: 0; }',
    '.v-HOME .col > .pn { min-height: 0; }',
    '.v-HOME .fill { flex: 1 1 0; }',
    '.v-HOME .fill > .pb { flex: 1 1 0; }',
    '.v-HOME .pn > header .r b { color: var(--tx2); font-weight: 500; }',
    '.v-HOME [data-href] { cursor: pointer; }',
    '.v-HOME div[data-href]:hover { background: var(--pn2); }',
    '.v-HOME div[data-href].sel { background: var(--am2); box-shadow: inset 2px 0 0 var(--am); }',
    /* slate */
    '.v-HOME .dh { display: flex; align-items: center; gap: 8px; height: 24px; padding: 0 10px; background: var(--bg); border-bottom: 1px solid var(--ln); font: 600 9.5px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); position: sticky; top: 0; z-index: 1; }',
    '.v-HOME .dh .am { letter-spacing: .12em; }',
    '.v-HOME .dh .sp { flex: 1; }',
    '.v-HOME .gm { display: grid; grid-template-columns: 46px 58px 30px minmax(40px, 1fr) 30px 58px 66px 34px; align-items: center; gap: 0 5px; height: 32px; padding: 0 10px; border-bottom: 1px solid var(--ln); font: 12px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-HOME .gm .t { color: var(--mu); font-size: 11px; }',
    '.v-HOME .gm .tm2 { display: flex; align-items: center; gap: 6px; font-weight: 600; }',
    '.v-HOME .gm .tm2.h { justify-content: flex-end; }',
    '.v-HOME .gm .p { text-align: right; color: var(--dim); font-size: 11px; }',
    '.v-HOME .gm .p.h { text-align: left; }',
    '.v-HOME .gm .p.fav { color: var(--tx); font-weight: 600; }',
    '.v-HOME .gm .pbar { height: 5px; min-width: 40px; }',
    '.v-HOME .gm .mg { text-align: right; color: var(--tx2); }',
    '.v-HOME .gm .mg span { color: var(--mu); font-size: 10.5px; margin-right: 4px; }',
    '.v-HOME .gm .tag { justify-self: end; font-size: 8.5px; line-height: 14px; padding: 0 4px; }',
    /* last night */
    '.v-HOME .fn { display: grid; grid-template-columns: 22px 44px 34px 14px 34px 44px 22px 1fr; align-items: center; height: 26px; padding: 0 10px; border-bottom: 1px solid var(--ln); font: 12px var(--mono); font-variant-numeric: tabular-nums; color: var(--mu); }',
    '.v-HOME .fn .w { color: var(--tx); font-weight: 600; }',
    '.v-HOME .fn .sc { text-align: right; }',
    '.v-HOME .fn .sc.h { text-align: left; }',
    '.v-HOME .fn .x { text-align: center; color: var(--dim); }',
    '.v-HOME .fn .ht { text-align: right; }',
    '.v-HOME .fn .lg { justify-self: center; }',
    '.v-HOME .fn .mm { text-align: right; font-size: 10.5px; color: var(--dim); }',
    /* board */
    '.v-HOME .bd td { height: 23px; padding: 1px 7px; }',
    '.v-HOME .bd th { padding: 5px 7px; }',
    '.v-HOME .bd td.rk { color: var(--dim); font: 11px var(--mono); width: 22px; text-align: right; }',
    '.v-HOME .bd tr:nth-child(-n+6) td.rk { color: var(--am); }',
    '.v-HOME .bd .rec { font: 10.5px var(--mono); color: var(--mu); margin-left: 7px; }',
    '.v-HOME .bd .nt { display: inline-flex; align-items: center; gap: 7px; justify-content: flex-end; }',
    '.v-HOME .bd .nt .db { width: 46px; }',
    '.v-HOME .bd td.od { font: 10.5px var(--mono); color: var(--mu); text-align: right; }',
    '.v-HOME .bd td.od b { color: var(--tx2); font-weight: 500; }',
    '.v-HOME .bd td.d7 { font-size: 11px; }',
    '.v-HOME .bd tr.hl td { background: var(--pn2); }',
    '.v-HOME .bd tr.hl td:first-child { box-shadow: inset 2px 0 0 var(--am); }',
    /* map */
    '.v-HOME .mapb { position: relative; padding: 0; overflow: hidden; }',
    '.v-HOME .mapb svg { position: absolute; inset: 0; display: block; }',
    '.v-HOME .mapb .ax { stroke: var(--ln2); stroke-width: 1; shape-rendering: crispEdges; }',
    '.v-HOME .mapb .gl { stroke: var(--ln); stroke-width: 1; shape-rendering: crispEdges; }',
    '.v-HOME .mapb .iso { stroke: #ffffff; stroke-opacity: .07; stroke-dasharray: 2 4; }',
    '.v-HOME .mapb .iso0 { stroke: var(--am); stroke-opacity: .28; stroke-dasharray: 4 4; }',
    '.v-HOME .mapb .isol { font: 9px var(--mono); fill: var(--dim); letter-spacing: .04em; }',
    '.v-HOME .mapb .isol0 { fill: var(--am); opacity: .7; }',
    '.v-HOME .mapb .tk { font: 9.5px var(--mono); fill: var(--dim); }',
    '.v-HOME .mapb .at { font: 600 9px var(--mono); fill: var(--mu); letter-spacing: .14em; }',
    '.v-HOME .mapb .q { font: 600 9.5px var(--mono); letter-spacing: .16em; fill: var(--tx2); opacity: .45; }',
    '.v-HOME .mapb .q.qg { fill: var(--up); opacity: .6; }',
    '.v-HOME .mapb .q.qb { fill: var(--dn); opacity: .5; }',
    '.v-HOME .mapb .mk { cursor: pointer; transition: opacity .12s; }',
    '.v-HOME .mapb .mk .ring { transition: stroke .12s, stroke-width .12s; }',
    '.v-HOME .mapb .mk .tri { font: 600 8.5px var(--mono); fill: var(--mu); letter-spacing: .04em; opacity: 0; transition: opacity .12s; }',
    '.v-HOME .mapb.dimd .mk { opacity: .22; }',
    '.v-HOME .mapb.dimd .mk.hl, .v-HOME .mapb .mk:hover { opacity: 1; }',
    '.v-HOME .mapb .mk.hl .ring, .v-HOME .mapb .mk:hover .ring { stroke: var(--am); stroke-opacity: 1; stroke-width: 1.5; }',
    '.v-HOME .mapb .mk.hl .tri, .v-HOME .mapb .mk:hover .tri { opacity: 1; fill: var(--am); }',
    /* movers */
    '.v-HOME .mv { display: grid; grid-template-columns: 1fr 1fr; }',
    '.v-HOME .mv > div + div { border-left: 1px solid var(--ln); }',
    '.v-HOME .mv .mh { display: flex; justify-content: space-between; height: 22px; align-items: center; padding: 0 10px; border-bottom: 1px solid var(--ln2); }',
    '.v-HOME .mr { display: grid; grid-template-columns: 18px minmax(0, 1fr) 58px 50px; align-items: center; gap: 0 7px; height: 25px; padding: 0 10px; border-bottom: 1px solid var(--ln); }',
    '.v-HOME .mr .nm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; }',
    '.v-HOME .mr .nm span { color: var(--dim); font: 10px var(--mono); margin-left: 5px; }',
    '.v-HOME .mr b { font: 600 12px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    /* mid widths: tighter strip and movers */
    '@media (max-width: 1500px) {',
    '  .v-HOME .ix > a { padding: 7px 9px 8px; }',
    '  .v-HOME .ix .v { font-size: 15px; }',
    '  .v-HOME .ix .s { font-size: 10px; }',
    '  .v-HOME .mr .nm span { display: none; }',
    '  .v-HOME .mr { grid-template-columns: 18px minmax(0, 1fr) 46px 40px; gap: 0 6px; }',
    '  .v-HOME .mr svg.sp { width: 46px; }',
    '}',
    /* narrow: stack, let the page scroll */
    '@media (max-width: 1300px), (max-height: 740px) {',
    '  .v-HOME .hm { height: auto; }',
    '  .v-HOME .ix { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); }',
    '  .v-HOME .ix > a { border-bottom: 1px solid var(--ln); }',
    '  .v-HOME .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }',
    '  .v-HOME .col.c3 { grid-column: 1 / -1; }',
    '  .v-HOME .fill, .v-HOME .fill > .pb { flex: none; }',
    '  .v-HOME .mapp .mapb { height: 430px; flex: none; }',
    '  .v-HOME .slp .pb { max-height: 520px; }',
    '  .v-HOME .vh .since + .bt { display: none; }',
    '}',
    /* since-last-visit tags and their note */
    '.v-HOME .dl { font: 600 9.5px var(--mono); letter-spacing: 0; }',
    '.v-HOME .dl.up { color: var(--up); } .v-HOME .dl.dn { color: var(--dn); }',
    '.v-HOME .ix .v .dl { font-size: 10px; align-self: flex-start; margin-top: 1px; }',
    '.v-HOME .bd td.rk { white-space: nowrap; }',
    '.v-HOME .bd td.rk .rn { display: inline-block; min-width: 15px; text-align: right; }',
    '.v-HOME .bd td.rk .rd { display: inline-block; width: 21px; margin-left: 3px; text-align: left; }',
    '.v-HOME .bd td.rk .dl { font-size: 9px; }',
    '.v-HOME .bd .nt .dw { display: inline-block; width: 30px; text-align: left; }',
    '.v-HOME .since { font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; margin-right: 12px; }',
    '.v-HOME .since b { color: var(--tx2); font-weight: 500; }',
    /* inside a workspace pane: strip, board and slate first; map and movers below; finals off */
    '@container pane (max-width: 900px) {',
    '  .v-HOME .hm { height: auto; gap: 8px; }',
    '  .v-HOME .vh .sub, .v-HOME .vh .bt { display: none; }',
    '  .v-HOME .ix { display: flex; overflow-x: auto; }',
    '  .v-HOME .ix > a { flex: 1 0 118px; padding: 6px 9px 7px; gap: 3px; }',
    '  .v-HOME .ix .v { font-size: 14px; line-height: 17px; } .v-HOME .ix .v .lg { width: 15px; height: 15px; } .v-HOME .ix .s { font-size: 9.5px; }',
    '  .v-HOME .ix .k-off, .v-HOME .ix .k-def, .v-HOME .ix .k-fin { display: none; }',
    '  .v-HOME .cols { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); grid-template-areas: "bd sl" "map map" "mv mv"; gap: 8px; }',
    '  .v-HOME .col { display: contents; }',
    '  .v-HOME .bdp { grid-area: bd; } .v-HOME .slp { grid-area: sl; } .v-HOME .mapp { grid-area: map; } .v-HOME .mvp { grid-area: mv; } .v-HOME .lnp { display: none; }',
    '  .v-HOME .fill, .v-HOME .fill > .pb { flex: none; }',
    '  .v-HOME .bdp > .pb, .v-HOME .slp > .pb { height: 300px; }',
    '  .v-HOME .mapp .mapb { height: 320px; flex: none; }',
    '  .v-HOME .bd .c-od, .v-HOME .bd .c-sp, .v-HOME .bd .rec { display: none; }',
    '  .v-HOME .bd td { padding: 1px 5px; } .v-HOME .bd th { padding: 5px 5px; }',
    '  .v-HOME .bdp > header .r, .v-HOME .slp > header .r { display: none; }',
    '  .v-HOME .gm { grid-template-columns: 50px 26px minmax(24px, 1fr) 26px 50px 48px; gap: 0 4px; padding: 0 8px; font-size: 11.5px; }',
    '  .v-HOME .gm .t, .v-HOME .gm .tag { display: none; }',
    '  .v-HOME .mr .nm span { display: none; }',
    '}',
    '@container pane (max-width: 600px) {',
    '  .v-HOME .cols { grid-template-columns: minmax(0, 1fr); grid-template-areas: "bd" "sl" "map" "mv"; }',
    '  .v-HOME .bdp > .pb, .v-HOME .slp > .pb { height: auto; max-height: 300px; }',
    '  .v-HOME .mv { grid-template-columns: 1fr; } .v-HOME .mv > div + div { border-left: 0; }',
    '}'
  ].join('\n');

  function css() { if (document.getElementById('css-HOME')) return; var s = document.createElement('style'); s.id = 'css-HOME'; s.textContent = CSS; document.head.appendChild(s); }

  var MV = '14', BS = 'net', BA = false;   // movers window and board sort survive re-renders
  var DAY = 864e5;
  function iso(d) { return new Date(d).toISOString().slice(0, 10); }
  function addDays(s, n) { return iso(Date.parse(s + 'T12:00:00Z') + n * DAY); }
  function todayET() { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); } catch (e) { return iso(Date.now()); } }
  function last(a) { return a && a.length ? a[a.length - 1] : null; }
  function short(n) { var p = n.split(' '); return p.length > 1 ? p[0][0] + '. ' + p.slice(1).join(' ') : n; }
  function sum(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
  function attr(s) { return T.esc(s); }

  /* team 7-day change and trend from t.h (net x10 on T.H.team_dates) */
  function trend() {
    var ds = T.H.team_dates || [], end = last(ds), back = end ? addDays(end, -7) : null, i7 = -1, i;
    for (i = 0; i < ds.length; i++) if (ds[i] <= back) i7 = i;
    return { i7: i7, back: i7 >= 0 ? ds[i7] : null, end: end };
  }
  function d7(t, tr) { if (!t.h || tr.i7 < 0) return null; var a = last(t.h), b = t.h[tr.i7]; return a == null || b == null ? null : (a - b) / 10; }
  /* seed odds {p:[share per seed 1–15], top6, …}: the core's T.seedOdds when present */
  function odds(t) {
    if (T.seedOdds) try { var o = T.seedOdds(t); if (o) return o; } catch (e) { }
    if (!t.seeds) return null; var n = sum(t.seeds); return n ? { n: n, p: t.seeds.map(function (c) { return c / n; }) } : null;
  }
  function seed1(t) { var o = odds(t); return o && o.p ? o.p[0] : null; }
  /* since-last-visit tags (core T.dmark) and the one-line note that explains them */
  function dm(kind, id, f, o) { if (!T.dmark || !T.SINCE) return ''; try { return T.dmark(kind, id, f, o) || ''; } catch (e) { return ''; } }
  function seenDay(s) { if (s == null) return ''; if (typeof s === 'number') s = new Date(s).toISOString(); s = String(s); return /^\d{4}-\d\d-\d\d/.test(s) ? T.day(s.slice(0, 10)) : s; }
  function sinceNote() { var S = T.SINCE; if (!S || !T.dmark) return ''; return '<span class="since" data-tip="Small ▲▼ tags on the strip and the power board: change since the build you last saw">' + (S.demo ? 'Since <b>DEMO</b> baseline' : 'Since build <b>' + T.esc(String(S.built || '').replace('T', ' ').slice(0, 16)) + '</b>') + (S.seen ? ' (last seen ' + T.esc(seenDay(S.seen)) + ')' : '') + '</span>'; }

  /* player change for the movers window */
  function pchg(p, mode) {
    if (mode === 'proj') return p.po == null ? null : T.net(p) - (p.po + p.pd);
    var k = +mode, s = p.sp; if (!s || s.length <= k) return null;
    return (s[s.length - 1] - s[s.length - 1 - k]) / 10;
  }
  function movers(mode) {
    var pool = T.H.players.filter(function (p) { return p.poss >= 250; }).map(function (p) { return { p: p, c: pchg(p, mode) }; }).filter(function (x) { return x.c != null; });
    var by = function (sg) { return function (a, b) { return sg * (b.c - a.c) || b.p.poss - a.p.poss; }; };   // ties (the daily series is in tenths): more possessions first
    return { up: pool.slice().sort(by(1)).slice(0, 7), dn: pool.slice().sort(by(-1)).slice(0, 7) };
  }

  function render(root, args, ctx) {
    css();
    var ds = !!(T.dmark && T.SINCE), uid = String(Math.random()).slice(2, 8);
    var H = T.H, m = H.meta, tr = trend(), today = todayET();
    var teams = H.teams.filter(function (t) { return t.r; });
    var byNet = teams.slice().sort(function (a, b) { return b.r[0] - a.r[0]; });
    var slate = T.slate(), dates = [];
    slate.forEach(function (x) { if (dates.indexOf(x.g.date) < 0) dates.push(x.g.date); });
    dates = dates.slice(0, 2);
    var next = slate.filter(function (x) { return dates.indexOf(x.g.date) >= 0; });
    var fin = H.finals || [], lastDay = fin.length ? last(fin)[0] : null, ln = fin.filter(function (f) { return f[0] === lastDay; });
    var rel = function (d) { return d === today ? 'Tonight' : d === addDays(today, 1) ? 'Tomorrow' : d === addDays(today, -1) ? 'Last night' : T.day(d); };

    /* ---------- index strip ---------- */
    function cell(href, lab, v, s, tip, cls) { return '<a href="' + href + '"' + (cls ? ' class="' + cls + '"' : '') + (tip ? ' data-tip="' + attr(tip) + '"' : '') + '><span class="lab">' + lab + '</span><span class="v">' + v + '</span><span class="s">' + s + '</span></a>'; }
    var ix = '';
    var d0 = dates[0], g0 = slate.filter(function (x) { return x.g.date === d0; });
    ix += cell('#/GAME', 'Slate · ' + (d0 ? rel(d0) : T.DASH), d0 ? g0.length + ' <small>games</small>' : T.DASH, d0 ? T.day(d0) + ' · from ' + T.tipET(g0[0].g.utc) : 'no games scheduled', null, 'k1 k-slate');
    var top = byNet[0];
    ix += cell('#/TEAM/' + top.tri, 'Net leader', T.logo(top.tri) + T.sg(top.r[0]) + dm('team', top.tri, 'net', { n: 1 }), top.tri + ' · ' + top.w + '–' + top.l + ' · proj ' + T.fx(top.pw, 1) + ' W', top.city + ' ' + top.name + ': net rating, points per 100 possessions vs average', 'k-net');
    var bo = teams.slice().sort(function (a, b) { return b.r[1] - a.r[1]; })[0], bd = teams.slice().sort(function (a, b) { return b.r[2] - a.r[2]; })[0];
    ix += cell('#/TEAM/' + bo.tri, 'Best offense', T.logo(bo.tri) + T.sg(bo.r[1]) + dm('team', bo.tri, 'off', { n: 1 }), bo.tri + ' · ' + bo.name, null, 'k-off');
    ix += cell('#/TEAM/' + bd.tri, 'Best defense', T.logo(bd.tri) + T.sg(bd.r[2]) + dm('team', bd.tri, 'def', { n: 1 }), bd.tri + ' · ' + bd.name, null, 'k-def');
    var tp = T.POOL[0];
    if (tp) ix += cell('#/PLYR/' + tp.id, 'Top player', T.logo(tp.t) + T.sg(T.net(tp)) + dm('player', tp.id, 'net', { n: 1 }), T.esc(tp.n) + ' · ' + tp.t, tp.n + ': net per 100, 250+ possessions', 'k-ply');
    ['W', 'E'].forEach(function (c) {
      var x = teams.filter(function (t) { return t.conf === c && seed1(t) != null; }).sort(function (a, b) { return seed1(b) - seed1(a); })[0];
      if (x) ix += cell('#/STND', (c === 'W' ? 'West' : 'East') + ' 1 seed', T.logo(x.tri) + T.pct(seed1(x)), x.tri + ' · next ' + T.pct(seed1(teams.filter(function (t) { return t.conf === c && t !== x; }).sort(function (a, b) { return seed1(b) - seed1(a); })[0])), 'Share of simulated seasons finishing as the ' + (c === 'W' ? 'West' : 'East') + ' 1 seed', 'k-' + c.toLowerCase() + '1');
    });
    var rs = teams.map(function (t) { return { t: t, c: d7(t, tr) }; }).filter(function (x) { return x.c != null; }).sort(function (a, b) { return b.c - a.c; });
    if (rs.length) ix += cell('#/TEAM/' + rs[0].t.tri, '7-day riser', T.logo(rs[0].t.tri) + '<span class="up">▲' + rs[0].c.toFixed(1) + '</span>', rs[0].t.tri + ' · faller ' + last(rs).t.tri + ' <span class="dn">▼' + Math.abs(last(rs).c).toFixed(1) + '</span>', 'Change in daily team net since ' + T.day(tr.back), 'k-rise');
    var hw = ln.filter(function (f) { return f[3] > f[4]; }).length, big = ln.reduce(function (b, f) { return Math.max(b, Math.abs(f[3] - f[4])); }, 0);
    ix += cell('#/GAME', 'Finals · ' + (lastDay ? rel(lastDay) : T.DASH), ln.length + ' <small>games</small>', lastDay ? 'home ' + hw + '–' + (ln.length - hw) + ' · widest ' + big : 'none yet', null, 'k-fin');

    /* ---------- slate ---------- */
    var sl = '';
    dates.forEach(function (d) {
      var gs = next.filter(function (x) { return x.g.date === d; }), lk = gs.filter(function (x) { return x.locked; }).length;
      sl += '<div class="dh"><span class="am">' + rel(d) + '</span>' + (rel(d) === T.day(d) ? '' : '<span>' + T.day(d) + '</span>') + '<span class="sp"></span><span>' + gs.length + ' games' + (lk ? ' · ' + lk + ' locked' : '') + '</span></div>';
      gs.forEach(function (x) {
        var g = x.g, p = x.p, fav = p >= 0.5 ? g.home : g.away;
        var tip = '<b>' + g.away + ' @ ' + g.home + '</b> · ' + T.day(g.date) + ' ' + T.tipET(g.utc) + ' ET<br>' + g.home + ' ' + T.pct(p, 1) + ' · ' + fav + ' by ' + Math.abs(x.m).toFixed(1) + (g.fx && g.fx.tot != null ? '<br>total ' + g.fx.tot.toFixed(1) : '') + '<br><span style="color:var(--mu)">' + (x.locked ? 'locked ' + T.esc((g.made || '').replace('T', ' ').slice(0, 16)) + 'Z' : 'projection, not locked') + '</span>';
        sl += '<div class="gm" data-href="#/GAME/' + g.id + '" data-tip="' + attr(tip) + '"><span class="t">' + T.tipET(g.utc) + '</span>' +
          '<span class="tm2">' + T.logo(g.away) + g.away + '</span><span class="p' + (p < 0.5 ? ' fav' : '') + '">' + T.pct(1 - p) + '</span>' + T.pbar(1 - p, g.away, g.home) +
          '<span class="p h' + (p >= 0.5 ? ' fav' : '') + '">' + T.pct(p) + '</span><span class="tm2 h">' + g.home + T.logo(g.home) + '</span>' +
          '<span class="mg"><span>' + fav + '</span>' + Math.abs(x.m).toFixed(1) + '</span>' + (x.locked ? '<span class="tag am">LOCK</span>' : '<span class="tag">PROJ</span>') + '</div>';
      });
    });
    if (!dates.length) sl = '<div class="empty">No games scheduled.</div>';

    /* ---------- last night ---------- */
    var gid = {}; H.games.forEach(function (g) { gid[g.date + g.home + g.away] = g.id; });
    var fl = ln.map(function (f) {
      var hwn = f[3] > f[4], id = gid[f[0] + f[1] + f[2]];
      return '<div class="fn" data-href="' + (id ? '#/GAME/' + id : '#/TEAM/' + f[1]) + '">' + T.logo(f[2]) + '<span class="' + (hwn ? '' : 'w') + '">' + f[2] + '</span><span class="sc' + (hwn ? '' : ' w') + '">' + f[4] + '</span><span class="x">–</span>' +
        '<span class="sc h' + (hwn ? ' w' : '') + '">' + f[3] + '</span><span class="ht' + (hwn ? ' w' : '') + '">' + f[1] + '</span>' + T.logo(f[1]) + '<span class="mm">' + (hwn ? f[1] : f[2]) + ' +' + Math.abs(f[3] - f[4]) + '</span></div>';
    }).join('') || '<div class="empty">No finals yet.</div>';

    /* ---------- layout ---------- */
    root.classList.add('hm');   // add, never replace: in a pane the root may carry the core's own classes
    root.innerHTML = T.head('Monitor', 'HOME', 'NBA ' + T.esc(m.season || '') + ' · ratings ' + T.day(m.asof) + ' · results thru ' + T.day(m.wl_thru) + ' · pts per 100 vs average', sinceNote() + '<span class="mu sm mono bt">built ' + T.esc((m.built || '').replace('T', ' ')) + '</span>') +
      '<div class="ix">' + ix + '</div>' +
      '<div class="cols">' +
      '<div class="col c1">' +
      T.panel({ title: 'Next slate', code: 'GAME', cls: 'fill slp', flush: true, right: 'win % · model margin', body: sl }) +
      T.panel({ title: 'Finals · ' + (lastDay ? T.day(lastDay) : T.DASH), cls: 'lnp', flush: true, right: 'thru <b>' + T.day(m.wl_thru) + '</b>', body: fl }) +
      '</div>' +
      '<div class="col c2">' +
      T.panel({ title: 'Offense × defense', code: 'MAP', cls: 'fill mapp', flush: true, right: 'ratings <b>' + T.day(m.asof) + '</b>', body: '' }) +
      T.panel({ title: 'Player movers', code: 'MOVR', cls: 'mvp', flush: true, right: T.seg('mv', MV, [['7', '7D'], ['14', '14D'], ['proj', 'VS PROJ']]), body: '<div class="mv"></div>' }) +
      '</div>' +
      '<div class="col c3">' +
      T.panel({ title: 'Power board', code: 'STND', cls: 'fill bdp', flush: true, right: '7D vs <b>' + T.day(tr.back) + '</b>', body: '<table class="grid bd"><thead></thead><tbody></tbody></table>' }) +
      '</div></div>';

    var mapB = root.querySelector('.mapp .pb'); mapB.classList.add('mapb');
    var board = root.querySelector('.bd'), mvEl = root.querySelector('.mv'), mvRight = root.querySelector('.mvp > header .r');
    // as-of for the movers panel lives in its title row, next to the window switch
    mvRight.insertAdjacentHTML('afterbegin', '<span style="margin-right:8px">daily <b>' + T.day((H.pd && H.pd.last) || m.asof) + '</b></span>');

    /* ---------- power board ---------- */
    var maxNet = Math.max.apply(null, teams.map(function (t) { return Math.abs(t.r[0]); }));
    function drawBoard() {
      var key = { net: function (t) { return t.r[0]; }, d7: function (t) { var c = d7(t, tr); return c == null ? -99 : c; }, pw: function (t) { return t.pw || 0; }, w: function (t) { return t.w + 0.001 * (t.w - t.l); } }[BS];
      var rows = teams.slice().sort(function (a, b) { return BA ? key(a) - key(b) : key(b) - key(a); });
      var th = function (k, l, cls, tip) { return '<th class="' + (cls || '') + (BS === k ? ' on' + (BA ? ' asc' : '') : '') + '" data-sort="' + k + '"' + (tip ? ' data-tip="' + attr(tip) + '"' : '') + '>' + l + '</th>'; };
      board.tHead.innerHTML = '<tr><th class="n">#</th>' + th('w', 'Team', '', 'Sort by wins') + th('net', 'Net', 'n', 'Net rating, points per 100 possessions vs average' + (ds ? '; small tag = change since the build you last saw' : '')) + '<th class="n c-od" data-tip="League rank on offense / defense">O / D</th><th class="c-sp">Season</th>' + th('d7', '7D', 'n', 'Change in daily team net since ' + T.day(tr.back)) + th('pw', 'Proj W', 'n', 'Projected final wins, mean of the simulated seasons') + '</tr>';
      board.tBodies[0].innerHTML = rows.map(function (t, i) {
        var c = d7(t, tr), h = (t.h || []).map(function (v) { return v == null ? null : v / 10; });
        return '<tr data-href="#/TEAM/' + t.tri + '" data-tri="' + t.tri + '"><td class="rk">' + (ds ? '<span class="rn">' + (BS === 'net' && !BA ? i + 1 : t.rank) + '</span><span class="rd">' + dm('team', t.tri, 'rank', { n: 0, inv: true }) + '</span>' : (BS === 'net' && !BA ? i + 1 : t.rank)) + '</td>' +
          '<td>' + T.tlink(t.tri) + '<span class="rec">' + t.w + '–' + t.l + '</span></td>' +
          '<td class="n"><span class="nt">' + T.dbar(t.r[0], maxNet) + '<span class="' + T.cls(t.r[0]) + '">' + T.sg(t.r[0]) + '</span>' + (ds ? '<span class="dw">' + dm('team', t.tri, 'net', { n: 1 }) + '</span>' : '') + '</span></td>' +
          '<td class="od c-od"><b>' + t.orank + '</b> / <b>' + t.drank + '</b></td>' +
          '<td class="c-sp">' + T.spark(h, { w: 74, h: 16, base: 0, color: last(h) >= 0 ? 'var(--up)' : 'var(--dn)' }) + '</td>' +
          '<td class="n d7 ' + T.cls(c, 0.05) + '">' + (c == null ? T.DASH : Math.abs(c) < 0.05 ? '<span class="dim">0.0</span>' : (c > 0 ? '▲' : '▼') + Math.abs(c).toFixed(1)) + '</td>' +
          '<td class="n pw">' + T.fx(t.pw, 1) + '</td></tr>';
      }).join(''); mapB.classList.remove('dimd'); cur = null;
    }
    drawBoard();

    /* ---------- movers ---------- */
    function drawMovers() {
      var mv = movers(MV), lab = MV === 'proj' ? 'Net now minus the preseason projection' : 'Change in daily net over the last ' + MV + ' days';
      var row = function (x) {
        var p = x.p, s = (p.sp || []).slice(-30).map(function (v) { return v / 10; });
        return '<div class="mr" data-href="#/PLYR/' + p.id + '" data-tip="' + attr('<b>' + T.esc(p.n) + '</b> ' + p.t + (p.bk ? ' · ' + p.bk : '') + '<br>net ' + T.sg(T.net(p)) + ' · ' + T.esc(lab.toLowerCase()) + ' ' + T.sg(x.c, MV === 'proj' ? 2 : 1)) + '">' + T.logo(p.t) +
          '<span class="nm">' + T.esc(short(p.n)) + '<span>' + p.t + '</span></span>' + T.spark(s, { w: 58, h: 16, color: x.c >= 0 ? 'var(--up)' : 'var(--dn)', fill: true }) + '<b class="' + T.cls(x.c) + '">' + T.sg(x.c, 1) + '</b></div>';
      };
      mvEl.innerHTML = '<div><div class="mh"><span class="lab up">▲ Risers</span><span class="lab" data-tip="' + attr(lab + '; 250+ possessions') + '">' + (MV === 'proj' ? 'vs proj' : MV + ' days') + '</span></div>' + mv.up.map(row).join('') + '</div>' +
        '<div><div class="mh"><span class="lab dn">▼ Fallers</span><span class="lab">' + (MV === 'proj' ? 'vs proj' : MV + ' days') + '</span></div>' + mv.dn.map(row).join('') + '</div>';
    }
    drawMovers();

    /* ---------- off/def map ---------- */
    function drawMap() {
      var W = mapB.clientWidth, Hh = mapB.clientHeight;
      if (W < 80 || Hh < 80) return;
      var ml = 34, mr = 16, mt = 16, mb = 30;
      var xr = Math.max.apply(null, teams.map(function (t) { return Math.abs(t.r[1]); })) + 1, yr = Math.max.apply(null, teams.map(function (t) { return Math.abs(t.r[2]); })) + 1;
      var X = function (v) { return ml + (v + xr) / (2 * xr) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v + yr) / (2 * yr)) * (Hh - mt - mb); };
      var x0 = X(-xr), x1 = X(xr), y0 = Y(yr), y1 = Y(-yr), cx = X(0), cy = Y(0), bgId = 'hm-bg' + uid, clipId = 'hm-clip' + uid;   // ids unique per render: two HOME panes can be open
      var s = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '"><defs>' +
        '<linearGradient id="' + bgId + '" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff5d5d" stop-opacity=".07"/><stop offset=".5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#3ecf8e" stop-opacity=".08"/></linearGradient>' +
        '<clipPath id="' + clipId + '"><rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '"/></clipPath></defs>';
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="url(#' + bgId + ')"/>';
      var v;
      for (v = -Math.floor(xr); v <= xr; v += 1) if (v) s += '<line class="gl" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + y0 + '" y2="' + y1 + '" opacity="' + (v % 2 ? .45 : 1) + '"/>';
      for (v = -Math.floor(yr); v <= yr; v += 1) if (v) s += '<line class="gl" x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" opacity="' + (v % 2 ? .45 : 1) + '"/>';
      for (v = -Math.floor(xr / 2) * 2; v <= xr; v += 2) s += '<text class="tk" x="' + X(v).toFixed(1) + '" y="' + (y1 + 13) + '" text-anchor="middle">' + (v ? T.sg(v, 0) : '0') + '</text>';
      for (v = -Math.floor(yr / 2) * 2; v <= yr; v += 2) s += '<text class="tk" x="' + (x0 - 7) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + (v ? T.sg(v, 0) : '0') + '</text>';
      /* iso-net diagonals: off + def = c */
      s += '<g clip-path="url(#' + clipId + ')">';
      [-12, -8, -4, 0, 4, 8, 12].forEach(function (c) { s += '<line class="' + (c ? 'iso' : 'iso0') + '" x1="' + X(c + yr) + '" y1="' + Y(-yr) + '" x2="' + X(c - yr) + '" y2="' + Y(yr) + '"/>'; });
      s += '</g>';
      [-8, -4, 0, 4, 8].forEach(function (c) {   // label where each diagonal leaves the top or the right edge
        var lx, ly, anc;
        if (c - yr >= -xr && c - yr <= xr) { lx = X(c - yr) + 4; ly = y0 + 10; anc = 'start'; } else if (c - xr >= -yr && c - xr <= yr) { lx = x1 - 4; ly = Y(c - xr) - 5; anc = 'end'; } else return;
        s += '<text class="isol' + (c ? '' : ' isol0') + '" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anc + '">NET ' + (c ? T.sg(c, 0) : '0') + '</text>';
      });
      s += '<line class="ax" x1="' + cx + '" x2="' + cx + '" y1="' + y0 + '" y2="' + y1 + '"/><line class="ax" x1="' + x0 + '" x2="' + x1 + '" y1="' + cy + '" y2="' + cy + '"/>';
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="none" stroke="var(--ln)"/>';
      /* quadrants */
      // the net-0 diagonal runs corner to corner (top-left to bottom-right), so those two labels sit by the horizontal axis
      s += '<text class="q qg" x="' + (x1 - 10) + '" y="' + (y0 + 26) + '" text-anchor="end">TWO-WAY</text>' +
        '<text class="q" x="' + (x0 + 10) + '" y="' + (cy - 9) + '">DEFENSE-LED</text>' +
        '<text class="q" x="' + (x1 - 10) + '" y="' + (cy + 17) + '" text-anchor="end">OFFENSE-LED</text>' +
        '<text class="q qb" x="' + (x0 + 10) + '" y="' + (y1 - 10) + '">NEITHER END</text>';
      s += '<text class="at" x="' + x1 + '" y="' + (Hh - 3) + '" text-anchor="end">OFFENSE →</text>' +
        '<text class="at" transform="translate(10 ' + y0 + ') rotate(-90)" text-anchor="end">DEFENSE →</text>';
      /* marks, best on top */
      var R = Math.max(10, Math.min(14, Math.round(Math.min(W, Hh) / 38)));
      byNet.slice().reverse().forEach(function (t) {
        var l = T.LOGO[t.tri], px = X(t.r[1]), py = Y(t.r[2]), col = T.color(t.tri);
        var tip = '<b>' + t.tri + '</b> ' + T.esc(t.city + ' ' + t.name) + ' · ' + t.w + '–' + t.l + '<br>net ' + T.sg(t.r[0]) + ' <span style="color:var(--mu)">(' + T.ordinal(t.rank) + ')</span> · off ' + T.sg(t.r[1]) + ' <span style="color:var(--mu)">(' + T.ordinal(t.orank) + ')</span> · def ' + T.sg(t.r[2]) + ' <span style="color:var(--mu)">(' + T.ordinal(t.drank) + ')</span><br>proj ' + T.fx(t.pw, 1) + ' W';
        s += '<g class="mk" data-tri="' + t.tri + '" data-href="#/TEAM/' + t.tri + '" data-tip="' + attr(tip) + '" transform="translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ')">' +
          '<circle class="ring" r="' + R + '" fill="' + col + '" fill-opacity=".2" stroke="' + col + '" stroke-opacity=".7"/>' +
          (l ? '<image href="' + (l[1] || l[0]) + '" x="' + (-R + 3) + '" y="' + (-R + 3) + '" width="' + (2 * R - 6) + '" height="' + (2 * R - 6) + '"/>' : '') +
          '<text class="tri" y="' + (R + 10) + '" text-anchor="middle">' + t.tri + '</text></g>';
      });
      mapB.innerHTML = s + '</svg>'; mapB.classList.remove('dimd'); cur = null;
    }
    drawMap();
    var ro = null, lastSz = '';
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { var sz = mapB.clientWidth + 'x' + mapB.clientHeight; if (sz !== lastSz) { lastSz = sz; drawMap(); } }); ro.observe(mapB); }

    /* ---------- interactions ---------- */
    var cur = null;
    function hl(tri) {
      if (tri === cur) return; cur = tri;
      mapB.classList.toggle('dimd', !!tri);
      mapB.querySelectorAll('.mk').forEach(function (g) { g.classList.toggle('hl', g.getAttribute('data-tri') === tri); });
      board.querySelectorAll('tr[data-tri]').forEach(function (r) { r.classList.toggle('hl', r.dataset.tri === tri); });
    }
    root.addEventListener('mouseover', function (e) {
      var r = e.target.closest('.bd tr[data-tri], .mapb .mk');
      hl(r ? r.getAttribute('data-tri') : null);
    });
    root.addEventListener('mouseleave', function () { hl(null); });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-seg="mv"] button');
      if (b) { MV = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); drawMovers(); return; }
      var th = e.target.closest('.bd th[data-sort]');
      if (th) { var k = th.dataset.sort; if (k === BS) BA = !BA; else { BS = k; BA = false; } drawBoard(); }
    });
    return function () { if (ro) ro.disconnect(); };
  }

  T.view('HOME', { name: 'Monitor', desc: 'Launchpad: slate, board, map, movers', render: render });
})();
