/* RANK — Rankings (6 Dec shell port). ESPN points or 9-cat z; punt toggles re-rank live (T.rank); per game / rest of
   season / a week. One EPM-style sortable table with column groups: Projection | Distribution (10–90% rank band drawn as
   an interval on a log rank axis; FP in a game as the shared UI.ridge) | 9-cat z heat cells | ESPN (rank, ADP, sim − ESPN).
   State lives in the route: #/RANK/9cat/punt=ft,to/ros (tokens in CONTRACT §6, plus pos=, q=, sort=, a pid to highlight).
   No player data in this file. */
(function () {
  'use strict';
  var CSS = [
    '.v-RANK [hidden] { display: none !important; }',
    '.v-RANK .rkw { container: rkw / inline-size; }',
    /* controls: one filter row above the table it scopes (no box) */
    '.v-RANK .ctl { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 18px; margin: 0 0 22px; }',
    '.v-RANK .cg { display: inline-flex; align-items: center; gap: 8px; }',
    '.v-RANK .ctl .sp { flex: 1; }',
    '.v-RANK .ctl .in { width: 150px; }',
    '.v-RANK .ctl select.in { width: 76px; }',
    '.v-RANK .chips .chip { min-width: 38px; text-align: center; }',
    '.v-RANK .mini { font: 600 var(--t-lab)/22px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); padding: 0 4px; cursor: pointer; }',
    '.v-RANK .mini:hover { color: var(--tx); }',
    /* table */
    '.v-RANK table.grid td { height: 29px; padding: 2px 8px; }',
    '.v-RANK table.grid th { padding: 7px 8px 6px; }',
    '.v-RANK table.grid tr.tgrp th { padding: 4px 8px 3px; }',
    '.v-RANK table.grid th[data-sort] { cursor: pointer; }',
    '.v-RANK table.grid th[data-sort]:hover { color: var(--tx); }',
    '.v-RANK td.rk1 { font: 600 var(--t-meta) var(--mono); color: var(--tx2); text-align: right; width: 34px; }',
    '.v-RANK td.pl { font-weight: 500; max-width: 200px; overflow: hidden; text-overflow: ellipsis; }',
    '.v-RANK td.pl .tag { margin-left: 6px; font-size: 9.5px; line-height: 15px; padding: 0 4px; }',
    '.v-RANK td.ps { font: var(--t-meta) var(--mono); color: var(--mu); }',
    '.v-RANK td.v { font: 600 var(--t-num) var(--mono); }',
    '.v-RANK td.zt { padding: 2px 1px; width: 40px; }',
    '.v-RANK td.zt .zc { display: block; min-width: 0; width: 38px; margin: 0 auto; line-height: 22px; font-size: 11.5px; padding: 0 3px; }',
    '.v-RANK td.zt.pt .zc { opacity: .25; }',
    '.v-RANK th.pt { text-decoration: line-through; color: var(--dim); }',
    '.v-RANK td.mv { font: 600 var(--t-meta) var(--mono); width: 44px; }',
    '.v-RANK td.gp { width: 96px; }',
    '.v-RANK td.gp .db { width: 44px; margin-right: 4px; }',
    '.v-RANK td.gp .gn { display: inline-block; width: 34px; text-align: right; font: var(--t-meta) var(--mono); }',
    '.v-RANK tr.hl td { background: var(--ac2); }',
    /* rank band: interval on a shared log rank axis (1 … N), gridlines at 10 / 50 / 100 */
    '.v-RANK .fan { display: inline-block; position: relative; width: 116px; height: 14px; vertical-align: middle;',
    '  background: linear-gradient(var(--ln), var(--ln)) var(--g10) 0 / 1px 100% no-repeat,',
    '  linear-gradient(var(--ln), var(--ln)) var(--g100) 0 / 1px 100% no-repeat, linear-gradient(var(--ln), var(--ln)) 0 50% / 100% 1px no-repeat; }',
    '.v-RANK .fan .iv { position: absolute; top: 5px; height: 4px; border-radius: 2px; background: color-mix(in oklab, var(--ac) 50%, transparent); }',
    '.v-RANK .fan.ap .iv { background: repeating-linear-gradient(90deg, color-mix(in oklab, var(--ac) 60%, transparent) 0 3px, transparent 3px 5px); }',
    '.v-RANK .fan .pt { position: absolute; top: 3px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: var(--ac); box-shadow: 0 0 0 2px var(--bg); }',
    '.v-RANK tbody tr:hover .fan .pt { box-shadow: 0 0 0 2px var(--pn2); }',
    '.v-RANK .bt { font: var(--t-meta) var(--mono); color: var(--mu); margin-left: 7px; display: inline-block; min-width: 50px; }',
    /* axis ticks in the band / range headers */
    '.v-RANK th .ax { display: block; position: relative; height: 12px; margin-top: 5px; font: 500 9.5px/12px var(--mono); letter-spacing: 0; color: var(--mu); text-transform: none; }',
    '.v-RANK th .ax b { position: absolute; top: 0; font-weight: 500; transform: translateX(-50%); }',
    '.v-RANK th .ax b:first-child { transform: none; } .v-RANK th .ax b.e { transform: translateX(-100%); }',
    '.v-RANK th.bd .ax { width: 116px; } .v-RANK th.rg .ax { width: 120px; }',
    '.v-RANK .ctl .lab { white-space: nowrap; }',
    '.v-RANK .shw { margin: 12px 0 0; }',
    '.v-RANK .honest { margin-top: 12px; }',
    '.v-RANK .honest .retro { margin-right: 6px; }',
    '.v-RANK .foldb p { font: 13px/1.55 var(--sans); color: var(--tx2); margin: 6px 0; max-width: 92ch; }',
    '.v-RANK .foldb p b { color: var(--tx); font-weight: 600; }',
    /* widths: the page column (full page) and panes share these via the rkw container */
    /* columns are dropped in JS by width (drops(): ADP < 1420, FP range < 1250, Pos < 1100, z + Δ < 900, ESPN rank + gap < 640) so the
       group header row stays aligned; these rules only tighten what is left */
    '@container rkw (max-width: 1250px) { .v-RANK td.gp .db { display: none; } .v-RANK td.gp { width: 44px; } }',
    '@container rkw (max-width: 1100px) { .v-RANK td.pl { max-width: 160px; } .v-RANK .fan { width: 90px; } .v-RANK th.bd .ax { width: 90px; } .v-RANK .bt { min-width: 0; }',
    '  .v-RANK table.grid td { padding: 2px 6px; } .v-RANK table.grid th { padding-left: 6px; padding-right: 6px; } .v-RANK td.zt { width: 36px; padding: 2px 1px; } .v-RANK td.zt .zc { width: 34px; font-size: 11px; padding: 0 2px; } }',
    '@container pane (max-width: 1200px) { .v-RANK .ctl { gap: 8px 12px; margin-bottom: 14px; } }',
    '@container pane (max-width: 900px) {',
    '  .v-RANK .fan { width: 70px; } .v-RANK th.bd .ax { width: 70px; }',
    '  .v-RANK .ctl .in { width: 110px; } .v-RANK td.pl { max-width: 140px; }',
    '  .v-RANK .chips .chip { min-width: 0; padding: 0 5px; }',
    '}',
    '@container pane (max-width: 640px) { .v-RANK .ctl .lab { display: none; } }'
  ].join('\n');

  var DASH = T.DASH;
  var KEYS = {};
  T.CATS9.forEach(function (c) { KEYS[c.k] = c.k; });
  var ALIAS = { ft: 'ftp', fg: 'fgp', to: 'tov', '3pm': 'fg3', '3p': 'fg3', '3': 'fg3', pt: 'pts', rb: 'reb', as: 'ast', st: 'stl', bl: 'blk' };
  function catKey(s) { s = String(s).toLowerCase(); return KEYS[s] || ALIAS[s] || null; }
  var POS = ['PG', 'SG', 'SF', 'PF', 'C'];
  var LIMIT = 150;

  function parseArgs(args) {
    var S = { basis: 'espn', mode: 'pg', week: null, punt: [], team: '', pos: '', q: '', sort: 'v', asc: false, pid: '' };
    (args || []).forEach(function (a) {
      var s = String(a), l = s.toLowerCase(), m;
      if (l === 'espn') S.basis = 'espn';
      else if (l === '9cat' || l === 'cat' || l === 'z') S.basis = '9cat';
      else if (l === 'pg' || l === 'wk' || l === 'ros') S.mode = l;
      else if ((m = /^w(\d)$/.exec(l))) { S.week = +m[1]; if (S.mode === 'pg') S.mode = 'wk'; }
      else if (l.indexOf('punt=') === 0) S.punt = l.slice(5).split(',').map(catKey).filter(function (k, i, a) { return k && a.indexOf(k) === i; });
      else if (l.indexOf('pos=') === 0) { S.pos = s.slice(4).toUpperCase(); if (POS.indexOf(S.pos) < 0) S.pos = ''; }
      else if (l.indexOf('q=') === 0) S.q = s.slice(2);
      else if (l.indexOf('sort=') === 0) { var v = l.slice(5).split('.'); S.sort = v[0] || 'v'; S.asc = v[1] === 'a'; }
      else if (T.TM[s.toUpperCase()] && s.length === 3) S.team = s.toUpperCase();
      else if (/^\d{5,}$/.test(s)) S.pid = s;
    });
    if (S.punt.length) S.basis = '9cat';
    var cw = Math.max(0, T.week());
    if (S.week == null || !T.W[S.week]) S.week = cw;
    return S;
  }
  function tokens(S) {
    var t = [], cw = Math.max(0, T.week());
    if (S.basis === '9cat') t.push('9cat');
    if (S.mode !== 'pg') t.push(S.mode);
    if (S.mode === 'wk' && S.week !== cw) t.push('w' + S.week);
    if (S.punt.length && S.basis === '9cat') t.push('punt=' + S.punt.join(','));
    if (S.team) t.push(S.team);
    if (S.pos) t.push('pos=' + S.pos);
    if (S.q) t.push('q=' + S.q);
    if (S.sort !== 'v' || S.asc) t.push('sort=' + S.sort + (S.asc ? '.a' : ''));
    if (S.pid) t.push(S.pid);
    return t;
  }

  /* baseline ranks (per game, no punts) per basis, keyed by the data build */
  var BASE = { built: null };
  function baseRanks(basis) {
    if (BASE.built !== T.meta.built) BASE = { built: T.meta.built };
    if (!BASE[basis]) {
      var R = T.rank(T.POOL, { basis: basis }), by = {}, vals = R.map(function (x) { return x.v; });
      R.forEach(function (x) { by[x.p.id] = x.r; });
      BASE[basis] = { by: by, vals: vals };
    }
    return BASE[basis];
  }
  function rankOf(vals, x) {   // vals sorted descending; 1 + number strictly above x
    var lo = 0, hi = vals.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (vals[mid] > x) lo = mid + 1; else hi = mid; }
    return lo + 1;
  }
  function moved(S) { return S.mode !== 'pg' || (S.basis === '9cat' && S.punt.length > 0); }

  function build(S) {
    var basis = S.basis, N = T.POOL.length, nk = T.CATS9.length - S.punt.length;
    var R = T.rank(T.POOL, { basis: basis, mode: S.mode, punt: basis === '9cat' ? S.punt : [], week: S.week });
    var B = baseRanks(basis), exact = S.mode === 'pg' && !(basis === '9cat' && S.punt.length), bk = basis === '9cat' ? 'z9' : 'espn';
    var vals = R.map(function (x) { return x.v; });
    var bvals = B.vals;
    /* ESPN comparison rank: ESPN's own projection ranked within the same pool and mode */
    var er = {};
    if (basis === 'espn') {
      var L = R.filter(function (x) { return x.p.espn && x.p.espn.fp != null; }).map(function (x) { return { id: x.p.id, v: x.p.espn.fp * x.mult }; });
      L.sort(function (a, b) { return b.v - a.v; });
      L.forEach(function (o, i) { er[o.id] = i + 1; });
    }
    var gapOK = basis === 'espn' || exact, mvOK = moved(S);
    return R.map(function (x) {
      var p = x.p, r = x.r, b = p.band && p.band[bk] || [r, r], lo, hi, ap = !exact;
      if (exact) { lo = b[0]; hi = b[1]; }
      else {
        var vlo = bvals[Math.min(N, b[1]) - 1], vhi = bvals[Math.max(1, b[0]) - 1], d = (vhi - vlo) / 2;
        d *= x.mult * (basis === '9cat' ? Math.sqrt(nk / 9) : 1);
        lo = rankOf(vals, x.v + d); hi = rankOf(vals, x.v - d) - 1;
        if (hi < r) hi = r; if (lo > r) lo = r;
      }
      var esp = basis === 'espn' ? er[p.id] : (p.espn && p.espn.rkr != null ? p.espn.rkr : null);
      var gap = gapOK && esp != null ? esp - r : null;
      var mv = mvOK ? B.by[p.id] - r : null;
      return { p: p, v: x.v, mult: x.mult, r: r, lo: lo, hi: hi, ap: ap, esp: esp, gap: gap, mv: mv, adp: p.espn ? p.espn.adp : null, hay: p.fn + ' ' + p.t.toLowerCase(), pos: String(p.pos || '').split('/') };
    });
  }

  /* log rank axis: 1 -> 0%, N -> 100% */
  var RGW = 120;   // FP-in-a-game ridge width (px)
  function lx(r, N) { return Math.log(Math.max(1, r)) / Math.log(N) * 100; }
  function fan(o, N) {
    var a = lx(o.lo, N), b = Math.max(lx(o.hi, N), a + 1.2);
    return '<span class="fan' + (o.ap ? ' ap' : '') + '"><i class="iv" style="left:' + a.toFixed(1) + '%;width:' + (b - a).toFixed(1) + '%"></i><i class="pt" style="left:' + lx(o.r, N).toFixed(1) + '%"></i></span>' +
      '<span class="bt">' + (o.lo === o.hi ? o.lo : o.lo + '–' + o.hi) + (o.ap ? '<span class="mu" data-tip="Scaled from the per-game band for this mode / punt set">≈</span>' : '') + '</span>';
  }
  function axis(ticks, cls) {
    return '<span class="ax">' + ticks.map(function (t, i) { return '<b class="' + (t[0] >= 100 ? 'e' : i > 0 ? 'mid' : '') + (cls ? ' ' + cls : '') + '" style="left:' + t[0].toFixed(1) + '%">' + t[1] + '</b>'; }).join('') + '</span>';
  }

  /* columns: {k (td data-k), l, g (group), sort, cls (th class), tcl (td class), tip, td(o, S, N) -> inner html} */
  function columns(S, N, drop) {
    var C = [], cm = S.basis === '9cat', pg = S.mode === 'pg';
    var vl = cm ? (pg ? 'Σz' : 'Σz × G') : (pg ? 'FP/G' : 'FP');
    C.push({ k: 'rk', l: '#', sort: 'v', cls: 'n', tcl: 'rk1', tip: 'Sim rank in the pool of ' + N + ' players (' + (cm ? 'sum of z over kept categories' : 'ESPN default points') + ')', td: function (o) { return o.r; } });
    C.push({ k: 'pl', l: 'Player', sort: 'n', tcl: 'pl', td: function (o) { return T.esc(o.p.n) + T.stag(o.p); } });
    C.push({ k: 'tm', l: 'Tm', sort: 't', td: function (o) { return T.tlink(o.p.t); } });
    C.push({ k: 'ps', l: 'Pos', tcl: 'ps', td: function (o) { return T.esc(o.p.pos); } });
    if (!pg) C.push({ k: 'g', l: 'G', g: 'Projection', sort: 'g', cls: 'n', tcl: 'n', tip: S.mode === 'wk' ? 'Expected games this week (scheduled games left × P(plays))' : 'Expected games left this season (team games left × availability)', td: function (o) { return o.mult.toFixed(1); } });
    C.push({ k: 'v', l: vl, g: 'Projection', sort: 'v', cls: 'n', tcl: 'n v', tip: cm ? 'Sum of 9-cat z over the kept categories' + (pg ? ' per game' : ' × expected games') : 'ESPN default points' + (pg ? ' per game played' : ' × expected games'), td: function (o) { return cm ? T.sg(o.v, 1) : T.fx(o.v, pg ? 1 : 0); } });
    if (moved(S)) C.push({ k: 'mv', l: 'Δ', g: 'Projection', sort: 'mv', cls: 'n', tcl: function (o) { return 'n mv ' + T.cls(o.mv); }, tip: 'Rank move vs per game with no punts', td: function (o) { return o.mv == null ? '' : o.mv === 0 ? '<span class="mu">·</span>' : (o.mv > 0 ? '▲' : '▼') + Math.abs(o.mv); } });
    var tk = [[0, '1'], [lx(10, N), '10'], [lx(100, N), '100']];
    C.push({ k: 'bd', l: 'Rank band <span class="mu">10–90%</span>' + axis(tk), g: 'Distribution', sort: 'bw', cls: 'bd', tip: '10th–90th percentile rank over 200 bootstrap resamples of his last-10 sim games, log scale (1 to ' + N + '); dot = rank now. Projection stability, not outcome noise. Dashed with ≈ = scaled from the per-game band for this mode / punt set.', td: function (o) { return fan(o, N); } });
    if (!cm) C.push({ k: 'rg', l: 'FP in a game<span class="ax">' + UI.ridgeAxis(0, 80, RGW) + '</span>', g: 'Distribution', sort: 'md', cls: 'rg', tip: 'ESPN points in a game he plays (sim histogram, shared UI.ridge as on Today): shaded 10–90%, tick = median; dashed violet = ESPN season projection. Axis 0–80 FP. Sorts by median.', td: function (o) { return UI.ridge(o.p, { lo: 0, hi: 80, w: RGW, h: 22 }); } });
    T.CATS9.forEach(function (c) {
      var pt = cm && S.punt.indexOf(c.k) >= 0;
      C.push({ k: c.k, l: c.l, g: '9-cat z per game', sort: c.k, cls: 'n zh' + (pt ? ' pt' : ''), tcl: 'zt' + (pt ? ' pt' : ''), tip: c.l + ' z per game (pool = top 156' + (c.inv ? '; turnovers sign-flipped' : '') + ')' + (pt ? '. Punted: left out of Σz.' : ''), td: function (o) { return T.zcell(o.p.z[c.k], { max: 3, n: 1 }); } });
    });
    C.push({ k: 'esp', l: 'Rank', g: 'ESPN', sort: 'esp', cls: 'n', tcl: 'n', tip: cm ? 'ESPN roto rank (their category model; not punt-aware)' : 'ESPN\'s own season projection ranked in this pool, same mode (1 = best)', td: function (o) { return o.esp == null ? '<span class="mu">' + DASH + '</span>' : o.esp; } });
    C.push({ k: 'adp', l: 'ADP', g: 'ESPN', sort: 'adp', cls: 'n', tcl: 'n', tip: 'ESPN average draft position', td: function (o) { return o.adp == null ? '<span class="mu">' + DASH + '</span>' : T.fx(o.adp, 1); } });
    if (S.basis === 'espn' || !moved(S)) C.push({ k: 'gap', l: 'Sim − ESPN', g: 'ESPN', sort: 'gap', cls: 'n', tcl: 'gp n', tip: 'ESPN rank minus sim rank: green = the sim likes him more than ESPN does' + (cm ? '. Shown only per game with no punts.' : ''), td: function (o) { return o.gap == null ? '<span class="mu">' + DASH + '</span>' : T.dbar(o.gap, 50) + '<span class="gn ' + T.cls(o.gap, 0) + '">' + (o.gap > 0 ? '+' : o.gap < 0 ? T.MINUS : '') + Math.abs(o.gap) + '</span>'; } });
    return C.filter(function (c) { return drop.indexOf(c.k) < 0; });
  }
  /* column keys left out at a given table width (px) */
  function drops(w) {
    var d = [];
    if (w < 1420) d.push('adp');
    if (w < 1250) d.push('rg');
    if (w < 1100) d.push('ps');
    if (w < 900) d = d.concat(T.CATS9.map(function (c) { return c.k; }), ['mv']);
    if (w < 640) d.push('esp', 'gap');
    return d;
  }
  function rowHtml(o, C, N) {
    var h = '<tr data-href="#/PLYR/' + o.p.id + '" data-pid="' + o.p.id + '">';
    for (var i = 0; i < C.length; i++) { var c = C[i], cl = typeof c.tcl === 'function' ? c.tcl(o) : c.tcl; h += '<td data-k="' + c.k + '"' + (cl ? ' class="' + cl + '"' : '') + '>' + c.td(o, N) + '</td>'; }
    return h + '</tr>';
  }

  function sortVal(o, k) {
    switch (k) {
      case 'v': return -o.r;
      case 'n': return o.p.fn;
      case 't': return o.p.t;
      case 'g': return o.mult;
      case 'bw': return o.hi - o.lo;
      case 'md': return o.p.q ? o.p.q[3] : -1e9;
      case 'mv': return o.mv == null ? -1e9 : o.mv;
      case 'esp': return o.esp == null ? -1e9 : -o.esp;   // no ESPN rank / ADP: last on the default (descending) sort, like mv/gap
      case 'adp': return o.adp == null ? -1e9 : -o.adp;
      case 'gap': return o.gap == null ? -1e9 : o.gap;
      default: return o.p.z[k] == null ? -1e9 : o.p.z[k];
    }
  }
  function catList(ks) { return UI.list(ks.map(function (k) { return T.cat(k) ? T.cat(k).l : k; })); }

  function css() { if (!document.getElementById('css-RANK')) { var s = document.createElement('style'); s.id = 'css-RANK'; s.textContent = CSS; document.head.appendChild(s); } }

  T.view('RANK', {
    name: 'Rankings', desc: 'ESPN points or 9-cat z; punts; per game, this week or rest of season; rank bands',
    render: function (root, args, ctx) {
      css();
      var S = parseArgs(args), cw = Math.max(0, T.week()), rows = null, C = null, cfgKey = '', htmlKey = '', timer = 0, ro = null, rzt = 0, tier = '', N = T.POOL.length, all = false;
      var teams = Object.keys(T.TM).sort();

      function weekList() { return [0, 1, 2, 3].filter(function (i) { return T.W[i]; }).map(function (i) { return [i, i === cw ? 'This week' : i === cw + 1 ? 'Next week' : T.day(T.W[i].s).slice(4)]; }); }
      function ctlHtml() {
        var cats = T.CATS9.map(function (c) {
          var off = S.punt.indexOf(c.k) >= 0;
          return '<button type="button" class="chip' + (off ? ' off' : '') + '" data-punt="' + c.k + '" aria-pressed="' + off + '" data-tip="' + (off ? 'Punted: ' + c.l + ' left out of the z-sum. Click to restore.' : 'Punt ' + c.l + ' (drop it from the z-sum, re-rank)') + '">' + c.l + '</button>';
        }).join('');
        return '<div class="ctl" role="toolbar" aria-label="Ranking options">' +
          '<span class="cg"><span class="lab">Score</span>' + UI.seg('basis', S.basis, [['espn', 'ESPN points'], ['9cat', '9-cat z']], 'Score') + '</span>' +
          '<span class="cg"><span class="lab">Basis</span>' + UI.seg('mode', S.mode, [['pg', 'Per game'], ['ros', 'Rest of season'], ['wk', 'Week']], 'Basis') + '</span>' +
          '<span class="cg wkg"' + (S.mode === 'wk' ? '' : ' hidden') + '>' + UI.seg('week', S.week, weekList(), 'Week') + '</span>' +
          '<span class="cg pnt"' + (S.basis === '9cat' ? '' : ' hidden') + '><span class="lab">Punt</span><span class="chips">' + cats + '</span><button type="button" class="mini" data-act="clear"' + (S.punt.length ? '' : ' hidden') + '>Clear</button></span>' +
          '<span class="sp"></span>' +
          '<span class="cg"><label class="lab" for="rk-team">Team</label><select class="in" id="rk-team" data-f="team"><option value="">All</option>' + teams.map(function (t) { return '<option' + (t === S.team ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></span>' +
          '<span class="cg"><label class="lab" for="rk-pos">Pos</label><select class="in" id="rk-pos" data-f="pos"><option value="">All</option>' + POS.map(function (x) { return '<option' + (x === S.pos ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></span>' +
          '<span class="cg"><input class="in" data-f="q" aria-label="Filter by name or team" placeholder="Name or team" autocomplete="off" spellcheck="false" value="' + T.esc(S.q) + '"></span></div>';
      }
      function headHtml() {
        var grp = '', runs = [];
        C.forEach(function (c) { var g = c.g || ''; if (runs.length && runs[runs.length - 1][0] === g) runs[runs.length - 1][1]++; else runs.push([g, 1]); });
        grp = '<tr class="tgrp">' + runs.map(function (r) { return '<th' + (r[0] ? ' class="g"' : '') + ' colspan="' + r[1] + '" scope="colgroup">' + T.esc(r[0]) + '</th>'; }).join('') + '</tr>';
        return '<thead>' + grp + '<tr>' + C.map(function (c) {
          var on = !!c.sort && S.sort === c.sort && c.k !== 'v', cl = [c.cls || '', on ? 'on' : '', on && S.asc ? 'asc' : ''].filter(Boolean).join(' ');   // '#' carries the rank-order mark
          return '<th scope="col" data-k="' + c.k + '"' + (cl ? ' class="' + cl + '"' : '') + (c.sort ? ' data-sort="' + c.sort + '" aria-sort="' + (on ? (S.asc ? 'ascending' : 'descending') : 'none') + '"' : '') + (c.tip ? ' data-tip="' + T.esc(c.tip) + '"' : '') + '>' +
            (c.sort ? '<button type="button" class="thb">' + c.l.replace(/<span class="ax">[\s\S]*$/, '') + '</button>' + (c.l.indexOf('<span class="ax">') >= 0 ? c.l.slice(c.l.indexOf('<span class="ax">')) : '') : c.l) + '</th>';
        }).join('') + '</tr></thead>';
      }
      function label() {
        return 'Sim rankings <i>· ' + (S.basis === '9cat' ? '9-cat z' + (S.punt.length ? ', punting ' + catList(S.punt) : '') : 'ESPN points') + ' · ' +
          (S.mode === 'pg' ? 'per game' : S.mode === 'ros' ? 'rest of season' : (S.week === cw ? 'this week' : S.week === cw + 1 ? 'next week' : 'week of ' + T.day(T.W[S.week].s).slice(4))) + '</i>';
      }
      function valTxt(o) {
        if (S.basis === '9cat') return T.sg(o.v, 1) + (S.mode === 'pg' ? ' Σz' : ' Σz × G');
        return S.mode === 'pg' ? T.fx(o.v, 1) + ' FP/G' : T.fx(o.v, 0) + ' FP';
      }
      function nm(o) { return '<b>' + T.esc(o.p.n) + '</b>'; }
      function headline(L, filtered) {
        if (!L.length) return 'No players match this filter.';
        var top = L.reduce(function (a, b) { return b.r < a.r ? b : a; });
        if (filtered) return nm(top) + ' tops these ' + L.length + ' at ' + valTxt(top) + ', ' + T.ordinal(top.r) + ' of ' + N + ' overall.';
        var lead = nm(top) + ' leads at ' + valTxt(top);
        if (moved(S)) {
          var up = L.filter(function (o) { return o.r <= 100 && o.mv != null; }).sort(function (a, b) { return b.mv - a.mv || a.r - b.r; })[0];
          var why = S.mode === 'wk' ? 'the schedule lifts ' : S.mode === 'ros' ? 'games left lift ' : 'punting lifts ';
          return lead + (up && up.mv > 0 ? '; ' + why + nm(up) + ' ' + up.mv + ' places to ' + T.ordinal(up.r) + '.' : '.');
        }
        var g = L.filter(function (o) { return o.r <= 50 && o.gap != null; }).sort(function (a, b) { return b.gap - a.gap || a.r - b.r; })[0];
        return lead + (g && g.gap > 0 ? '; the sim is highest on ' + nm(g) + ' vs ESPN (' + T.ordinal(g.r) + ' here, ' + T.ordinal(g.esp) + ' there).' : '.');
      }
      function countTxt(n) {
        return '<b>' + n + '</b> of ' + N + ' · ' + (S.mode === 'wk' ? T.weekLabel(S.week) + ', games from ' + T.day(T.range({ week: S.week }).from).slice(4) + (T.W[S.week] ? ' ' + T.cupMeta(T.range({ week: S.week }).from, T.W[S.week].e) : '') : S.mode === 'ros' ? 'games left × availability' : 'per game played');
      }
      var hd = T.meta.head;
      function shell() {
        root.innerHTML = T.page({
          crumbs: ['Rankings'], title: 'Rankings',
          sub: T.asof('proj') + T.asof('espn') + '<span class="m">' + N + ' players with 5+ of their last 10 sim games</span>'
        }) + ctlHtml() +
          '<div class="rkw">' + UI.section({
            id: 'rank-main', label: label(), meta: '<span class="cnt"></span>', head: '&nbsp;',
            body: '<div class="rkk"></div><div class="tw"><table class="grid dense rkt"></table></div><div class="shw"></div>' +
              '<p class="honest">' + (hd ? '<span class="retro" data-tip="' + T.esc(hd.text) + '">retro</span>' + T.esc(hd.season) + ': sim RMSE <b>' + hd.rmse_sim + '</b> vs ESPN <b>' + hd.rmse_espn + '</b> FP per game. Sportsbook lines beat the sim on points props. ' : '') +
              'Projection from latest sim run (through ' + T.esc(T.day(T.meta.sim_thru)) + '); bands show projection stability, not outcome noise.</p>'
          }) + '</div>' +
          UI.fold({
            id: 'rank-method', label: 'How to read this table', body:
              '<p><b>Rank band.</b> 10th–90th percentile of his rank over 200 bootstrap resamples of his last 10 sim games, on a log axis from 1 to ' + N + ' (gridlines at 10 and 100; the dot is his rank now). It measures how stable the projection is, not how much a single game varies. In week, rest-of-season and punt views the band is scaled from the per-game band and marked ≈ with a dashed bar.</p>' +
              '<p><b>FP in a game.</b> The sim\'s ESPN-points distribution for a game he plays, drawn the same way as on Today and Players: the outline is the histogram, the darker shading covers 10–90%, the tick is the median and the dashed violet mark is ESPN\'s season projection.</p>' +
              '<p><b>9-cat z.</b> Per-game z against the top-156 pool (turnovers sign-flipped, FG% and FT% weighted by volume). Punting drops a category from the sum and re-ranks everyone.</p>' +
              '<p><b>ESPN.</b> In ESPN points, Rank is ESPN\'s own season projection ranked in this pool with the same games multiplier; in 9-cat it is ESPN\'s roto rank, which ignores punts, so Sim − ESPN shows only per game with no punts. A positive gap (shaded green) means the sim likes him more than ESPN does.</p>' +
              '<p><b>G and Δ.</b> G is expected games (scheduled games left × P(plays) each game for a week; team games left × availability for the season). Δ is the rank move against per game with no punts.</p>' +
              (hd ? '<p><span class="retro">retro</span> ' + T.esc(hd.text) + '</p>' : '')
          });
      }

      function refresh(full) {
        var key = [S.basis, S.mode, S.week, S.basis === '9cat' ? S.punt.join() : ''].join('|');
        var dr = drops(root.querySelector('.rkw').clientWidth || 1460);
        tier = dr.join();
        if (key !== cfgKey || !rows) { rows = build(S); cfgKey = key; htmlKey = ''; }
        if (htmlKey !== key + '#' + tier) { C = columns(S, N, dr); rows.forEach(function (o) { o.html = rowHtml(o, C, N); }); htmlKey = key + '#' + tier; full = true; }
        var L = rows, q = S.q.trim().toLowerCase(), filtered = !!(S.team || S.pos || q);
        if (S.team) L = L.filter(function (o) { return o.p.t === S.team; });
        if (S.pos) L = L.filter(function (o) { return o.pos.indexOf(S.pos) >= 0; });
        if (q) { var qs = q.split(/\s+/); L = L.filter(function (o) { return qs.every(function (w) { return o.hay.indexOf(w) >= 0; }); }); }
        var k = S.sort;
        if (k !== 'v' || S.asc) {
          var m = S.asc ? 1 : -1;
          L = L.slice().sort(function (a, b) { var x = sortVal(a, k), y = sortVal(b, k); return (x < y ? -1 : x > y ? 1 : 0) * m || a.r - b.r; });
        }
        var tbl = root.querySelector('table.rkt');
        tbl.style.cssText = '--g10:' + lx(10, N).toFixed(1) + '%;--g100:' + lx(100, N).toFixed(1) + '%';
        if (full || !tbl.firstChild) { tbl.innerHTML = headHtml() + '<tbody></tbody>'; var kk = root.querySelector('.rkk'); if (kk) kk.innerHTML = C.some(function (c) { return c.k === 'rg'; }) ? UI.ridgeKey() : ''; }
        var hiAt = -1, i;
        if (S.pid) for (i = 0; i < L.length; i++) if (String(L[i].p.id) === S.pid) { hiAt = i; break; }
        var lim = all || filtered || hiAt >= LIMIT ? L.length : Math.min(L.length, LIMIT), parts = [];
        for (i = 0; i < lim; i++) parts.push(L[i].html);
        tbl.tBodies[0].innerHTML = parts.join('') || '<tr><td colspan="' + C.length + '" class="mu" style="text-align:center;padding:24px">No players match this filter. Clear the team, position or name filter.</td></tr>';
        if (S.pid) { var hl = tbl.tBodies[0].querySelector('tr[data-pid="' + S.pid + '"]'); if (hl) hl.classList.add('hl'); }
        root.querySelector('.shw').innerHTML = lim < L.length ? '<button type="button" class="tag" data-act="all">Show all ' + L.length + '</button>' : '';
        root.querySelector('.cnt').innerHTML = countTxt(L.length);
        root.querySelector('#rank-main .sxl').innerHTML = label();
        root.querySelector('#rank-main .sxhl').innerHTML = headline(L, filtered);
        return L;
      }
      function sync() { ctx.replace(T.href('RANK', tokens(S))); }
      function setSeg(name, v) {
        var el = root.querySelector('[data-seg="' + name + '"]'); if (!el) return;
        Array.prototype.forEach.call(el.children, function (b) { var on = String(b.dataset.v) === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      }
      function syncUI() {
        setSeg('basis', S.basis); setSeg('mode', S.mode); setSeg('week', S.week);
        root.querySelector('.wkg').hidden = S.mode !== 'wk';
        root.querySelector('.pnt').hidden = S.basis !== '9cat';
        Array.prototype.forEach.call(root.querySelectorAll('[data-punt]'), function (b) { var off = S.punt.indexOf(b.dataset.punt) >= 0; b.classList.toggle('off', off); b.setAttribute('aria-pressed', off); });
        root.querySelector('[data-act=clear]').hidden = !S.punt.length;
      }
      function change(full) { syncUI(); refresh(full !== false); sync(); }

      shell(); refresh(true);
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { clearTimeout(rzt); rzt = setTimeout(function () { var w = root.querySelector('.rkw'); if (w && w.clientWidth && document.body.contains(w) && drops(w.clientWidth).join() !== tier) refresh(true); }, 60); }); ro.observe(root.querySelector('.rkw')); }
      if (S.pid) { var h0 = root.querySelector('tr.hl'); if (h0) h0.scrollIntoView({ block: 'center' }); }

      function onClick(e) {
        var b = e.target.closest('[data-seg] button'), t;
        if (b && root.contains(b)) {
          var n = b.parentNode.dataset.seg, v = b.dataset.v;
          if (n === 'basis') S.basis = v;
          else if (n === 'mode') S.mode = v;
          else if (n === 'week') S.week = +v;
          if (S.sort === 'v') S.asc = false;
          change(true); return;
        }
        if ((b = e.target.closest('[data-punt]'))) {
          var k = b.dataset.punt, i = S.punt.indexOf(k);
          if (i >= 0) S.punt.splice(i, 1); else S.punt.push(k);
          change(true); return;
        }
        if ((b = e.target.closest('[data-act]'))) {
          if (b.dataset.act === 'clear') { S.punt = []; change(true); }
          else if (b.dataset.act === 'all') { all = true; refresh(false); }
          return;
        }
        if ((t = e.target.closest('th[data-sort]'))) {
          var sk = t.dataset.sort;
          if (S.sort === sk) S.asc = !S.asc; else { S.sort = sk; S.asc = sk === 'n' || sk === 't'; }
          change(true);
          var nb = root.querySelector('th[data-sort="' + sk + '"] .thb'); if (nb && e.detail === 0) nb.focus();   // keyboard sort keeps focus
          return;
        }
      }
      function onInput(e) {
        var el = e.target;
        if (el.dataset.f === 'team') { S.team = el.value; change(false); }
        else if (el.dataset.f === 'pos') { S.pos = el.value; change(false); }
        else if (el.dataset.f === 'q') { clearTimeout(timer); timer = setTimeout(function () { S.q = el.value; refresh(false); sync(); }, 110); }
      }
      root.addEventListener('click', onClick);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onInput);
      return function () { clearTimeout(timer); clearTimeout(rzt); if (ro) ro.disconnect(); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); };
    }
  });
})();
