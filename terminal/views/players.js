/* #/players[/leaders] — two tabs (P10): the searchable, filterable player index (team, position, Qualified/All) with column
   sets (Box · Advanced · Shooting · Ratings · Tracking) behind a Rating (rank) + 7-day move lead pair, heat cells by league
   percentile for qualified players only (P1), faces and team logos (P2), and a Table/Chart switch whose Chart is a two-axis
   scatter of the qualified pool (round 3); and Leaders (boards drawn by HX.leaders from views/leaders.js).
   Uses window.HX from today.js. Adds HX.scatter({pts: [{x, y, sz, id, label, href, on, tip}], xk, yk, w, h, labels}) and
   HX.pos3(row) (G/F/C from the player page's position number r.dp, else pos5; shared by Leaders, Screener and Compare). */
(function () {
  'use strict';
  var esc = T.esc, DASH = '—';
  var CSS = [
    '.v-players .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin: 0 0 12px; }',
    '.v-players .fld { display: flex; align-items: center; gap: 8px; }',
    '.v-players .fld .lab { white-space: nowrap; }',
    '.v-players .fld[hidden] { display: none; }',
    '.v-players #pq { width: 200px; }',
    '.v-players .cnt { margin-left: auto; font: 600 12px var(--mono); color: var(--am); white-space: nowrap; }',
    '.v-players .cnt span { color: var(--mu); font-weight: 400; }',
    '.v-players td .pl { font-weight: 500; }',
    '.v-players td .pnc { display: inline-flex; align-items: center; gap: 9px; white-space: nowrap; }',
    '.v-players td .pnc .fc { border-color: var(--ln); }',
    '.v-players td .pnc .lg { flex: none; }',
    '.v-players #ptab .grid td { height: 32px; padding-top: 3px; padding-bottom: 3px; }',
    '.v-players td .ps { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-players td .d7 { font: 600 10.5px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-players td .d7.up { color: var(--up); } .v-players td .d7.dn { color: var(--dn); } .v-players td .d7.mu { color: var(--mu); font-weight: 400; }',
    '.v-players .hkey { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 10px; font: 10.5px var(--mono); color: var(--mu); }',
    '.v-players .scx { display: flex; gap: 8px 10px; flex-wrap: wrap; align-items: center; }',
    '.v-players .scx[hidden] { display: none; }',
    '.v-players .scx select { max-width: 130px; }',
    '.v-players .note2 { font: 10.5px var(--mono); color: var(--mu); margin-top: 8px; }',
    '.v-players #psc[hidden], .v-players #ptab[hidden], .v-players .hkey[hidden], .v-players .note2[hidden] { display: none; }',
    '.hxsc { display: block; }',
    '.hxsc .gl { stroke: var(--ln); } .hxsc .ax { stroke: var(--ln2); } .hxsc .rf { stroke: var(--mu); stroke-dasharray: 3 3; opacity: .55; }',
    '.hxsc .tk { font: 10px var(--mono); fill: var(--mu); } .hxsc .al { font: 600 9.5px var(--mono); letter-spacing: .12em; fill: var(--mu); } .hxsc .ml { font: 9.5px var(--mono); fill: var(--mu); }',
    '.hxsc .d0 { fill: var(--mu); opacity: .3; } .hxsc .d1 { fill: var(--tx2); opacity: .8; } .hxsc .d2 { fill: var(--am); stroke: var(--pn); stroke-width: 1.2; }',
    '.hxsc a:hover circle { fill: var(--am); opacity: 1; }',
    '.hxsc .lb { font: 500 10.5px var(--sans); fill: var(--tx); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }',
    '@media (max-width: 760px) { .v-players #pq { width: 100%; } .v-players .fld.q { flex: 1 1 100%; } .v-players .cnt { margin-left: 0; } .v-players #ptab .grid td { height: 30px; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-players')) return; var s = document.createElement('style'); s.id = 'css-players'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- HX.scatter: SVG scatter. pts {x, y, id, label, href, on (highlight), tip}; xk/yk field keys for formats ---------- */
  HX.scatter = function (o) {
    var w = o.w || 640, h = o.h || Math.round(Math.max(260, Math.min(440, w * 0.5))), ml = 44, mr = 16, mt = 26, mb = 34;
    var P = (o.pts || []).filter(function (p) { return HX.num(p.x) && HX.num(p.y); });
    if (!P.length) return UI.empty('', 'Nothing to plot');
    var xs = P.map(function (p) { return p.x; }), ys = P.map(function (p) { return p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var px = (x1 - x0) * 0.05 || 1, py = (y1 - y0) * 0.06 || 1; x0 -= px; x1 += px; y0 -= py; y1 += py;
    var X = function (v) { return ml + (v - x0) / (x1 - x0) * (w - ml - mr); }, Y = function (v) { return mt + (1 - (v - y0) / (y1 - y0)) * (h - mt - mb); };
    var fx = function (v) { return HX.fmt(o.xk, v); }, fy = function (v) { return HX.fmt(o.yk, v); };
    /* tick labels: as many decimals as the step needs (6, 8, 10 — not 6.0, 8.0) */
    var tf = function (k, ts) { var st = ts.length > 1 ? Math.abs(ts[1] - ts[0]) : 1, d = st >= 1 ? 0 : st >= 0.1 ? 1 : 2, sg = k === 'net' || k === 'off' || k === 'def' || k === 'pm'; return function (v) { return sg ? T.sg(v, d) : T.fx(v, d); }; };
    var s = '<svg class="hxsc" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    var xt = UI.ticks(x0, x1, Math.max(3, Math.floor(w / 110))), yt = UI.ticks(y0, y1, Math.max(3, Math.floor(h / 70))), tx = tf(o.xk, xt), ty = tf(o.yk, yt);
    xt.forEach(function (t) { var x = X(t).toFixed(1); s += '<line class="gl" x1="' + x + '" x2="' + x + '" y1="' + mt + '" y2="' + (h - mb) + '"/><text class="tk" x="' + x + '" y="' + (h - mb + 14) + '" text-anchor="middle">' + esc(tx(t)) + '</text>'; });
    yt.forEach(function (t) { var y = Y(t).toFixed(1); s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + y + '" y2="' + y + '"/><text class="tk" x="' + (ml - 6) + '" y="' + (+y + 3) + '" text-anchor="end">' + esc(ty(t)) + '</text>'; });
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a[Math.floor(a.length / 2)]; }, mx = med(xs), my = med(ys);
    s += '<line class="rf" x1="' + X(mx).toFixed(1) + '" x2="' + X(mx).toFixed(1) + '" y1="' + mt + '" y2="' + (h - mb) + '"/><line class="rf" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(my).toFixed(1) + '" y2="' + Y(my).toFixed(1) + '"/>';
    s += '<rect x="' + ml + '" y="' + mt + '" width="' + (w - ml - mr) + '" height="' + (h - mt - mb) + '" fill="none" class="ax" stroke="var(--ln2)"/>';
    /* medians labelled at the line ends; axis titles set horizontally (Y above the plot, X at the bottom right) */
    s += '<text class="ml" x="' + (X(mx) + 4).toFixed(1) + '" y="' + (mt - 5) + '">median ' + esc(fx(mx)) + '</text><text class="ml" x="' + (w - mr - 4) + '" y="' + (Y(my) - 4).toFixed(1) + '" text-anchor="end">median ' + esc(fy(my)) + '</text>';
    s += '<text class="al" x="' + (w - mr) + '" y="' + (h - 4) + '" text-anchor="end">' + esc(o.xl || '') + ' →</text><text class="al" x="' + ml + '" y="' + (mt - 6) + '" text-anchor="start">' + esc(o.yl || '') + ' ↑</text>';
    var anyOn = P.some(function (p) { return p.on; });
    P.slice().sort(function (a, b) { return (a.on ? 1 : 0) - (b.on ? 1 : 0); }).forEach(function (p) {
      var cl = p.hi ? 'd2' : !anyOn || p.on ? 'd1' : 'd0', sz = HX.num(p.sz) ? Math.max(1.8, Math.min(4.6, 2 + 2.5 * (p.sz - 15) / 21)) : 3, r = p.hi ? 5 : cl === 'd0' ? sz * 0.8 : sz;
      var c = '<circle class="' + cl + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + r.toFixed(2) + '" data-tip="' + esc(p.tip || ('<b>' + esc(p.label) + '</b><br>' + esc(o.xl) + ' ' + fx(p.x) + ' · ' + esc(o.yl) + ' ' + fy(p.y) + (HX.num(p.sz) ? ' · ' + T.fx(p.sz, 1) + ' MPG' : ''))) + '"/>';
      s += p.href ? '<a href="' + esc(p.href) + '">' + c + '</a>' : c;
    });
    /* label the outliers among the highlighted set: furthest from the medians in standardised units */
    var sx = (x1 - x0) || 1, sy = (y1 - y0) || 1, cand = P.filter(function (p) { return !anyOn || p.on || p.hi; });
    cand = cand.map(function (p) { return { p: p, d: p.hi ? 1e9 : Math.pow((p.x - mx) / sx, 2) + Math.pow((p.y - my) / sy, 2) + ((p.y - my) / sy > 0 ? 0.02 : 0) }; }).sort(function (a, b) { return b.d - a.d; });
    var placed = [[ml, mt - 16, ml + 120, mt]], nl = o.labels == null ? Math.max(4, Math.min(12, Math.floor(w / 110))) : o.labels;
    cand.forEach(function (c) {
      if (placed.length > nl) return;
      var x = X(c.p.x), y = Y(c.p.y), lab = HX.last(c.p.label), lw = lab.length * 6 + 4, right = x + lw + 8 < w - mr, lx = right ? x + 6 : x - 6, ly = y - 5;
      var box = [right ? lx : lx - lw, ly - 10, right ? lx + lw : lx, ly + 2];
      if (placed.some(function (b) { return !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]); })) return;
      placed.push(box);
      s += '<text class="lb" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (right ? 'start' : 'end') + '">' + esc(lab) + '</text>';
    });
    return s + '</svg>';
  };

  var VIEWS = {
    box: { l: 'Box', cols: ['gp', 'mpg', 'pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'pm', 'fgp', 'fg3', 'ft', 'ts'], sort: 'pts' },
    adv: { l: 'Advanced', cols: ['gp', 'mpg', 'pts36', 'ts', 'efg', 'tpar', 'ftr', 'usg', 'ast_pct', 'tov_pct', 'orb_pct', 'drb_pct'], sort: 'ts' },
    sht: { l: 'Shooting', cols: ['gp', 'fga', 'rim_rate', 'rim_fg', 'mid_rate', 'mid_fg', 'c3_rate', 'c3_fg', 'tpa', 'fg3', 'fta', 'ft'], sort: 'fga', g: { rim_rate: 'At the rim', rim_fg: 'At the rim', mid_rate: 'Mid-range', mid_fg: 'Mid-range', c3_rate: 'Corner 3', c3_fg: 'Corner 3', tpa: 'All threes', fg3: 'All threes', fta: 'Free throws', ft: 'Free throws' } },
    rat: { l: 'Ratings', cols: ['age', 'gp', 'mpg', 'poss', 'off', 'def', 'role'], sort: 'net', spark: true },
    trk: { l: 'Tracking', cols: ['mpg', 'touches', 'passes', 'sec_ast', 'dist', 'speed', 'deflections', 'contested', 'screen_ast', 'loose', 'boxouts', 'rim_dfga', 'rim_dfg_pct'], sort: 'touches' }
  };
  /* column groups (EPM-style group row; ui.js draws it when it supports `g`, else ignored) */
  var GRP = { net: 'Impact', d7: 'Impact', off: 'Impact', def: 'Impact', role: 'Impact', poss: 'Impact', age: 'Volume', gp: 'Volume', mpg: 'Volume', fga: 'Volume', tpa: 'Volume', fta: 'Volume',
    pts: 'Box', reb: 'Box', ast: 'Box', stl: 'Box', blk: 'Box', tov: 'Box', pm: 'Box', pts36: 'Box', fgp: 'Shooting', fg3: 'Shooting', ft: 'Shooting', ts: 'Shooting', efg: 'Shooting', tpar: 'Shooting', ftr: 'Shooting',
    usg: 'Role', ast_pct: 'Role', tov_pct: 'Role', orb_pct: 'Role', drb_pct: 'Role', rim_rate: 'Shot mix', mid_rate: 'Shot mix', c3_rate: 'Shot mix', rim_fg: 'Shooting', mid_fg: 'Shooting', c3_fg: 'Shooting',
    touches: 'Tracking', passes: 'Tracking', sec_ast: 'Tracking', dist: 'Tracking', speed: 'Tracking', deflections: 'Hustle', contested: 'Hustle', screen_ast: 'Hustle', loose: 'Hustle', boxouts: 'Hustle', rim_dfga: 'Rim defence', rim_dfg_pct: 'Rim defence' };
  var PK = { pts: 'pts36', reb: 'reb36', ast: 'ast36', stl: 'stl36', blk: 'blk36', tov: 'tov36' };   // per-game columns take the per-36 percentile
  var S = { v: 'box', q: '', tm: '', pos: '', qual: 'q', min: 10, sx: 'usg', sy: 'ts', show: 't', sort: 'net' };   // module state: survives navigation; lands sorted by rating
  var TABS = [['index', 'All players'], ['leaders', 'Leaders'], ['shotmaking', 'Shot making']];
  /* one position rule for Players, Leaders, Screener and Compare (6 Dec): the player page's source, L.dpos[id] =
     [primary slot 0-4, eligible, x on 1.0 (point guard) to 5.0 (center), parts]; rows carry it as r.dp. G = primary 1-2,
     F = 3-4, C = 5 (the player page's median buckets); rows without one fall back to the five-position fold, else listed. */
  var G5 = { PG: 'G', SG: 'G', SF: 'F', PF: 'F', C: 'C' };
  HX.pos3 = HX.pos3 || function (r) { return r.dp ? 'GGFFC'.charAt(r.dp[0]) : r.pos5 && G5[r.pos5] ? G5[r.pos5] : r.pos; };
  HX.dpos = HX.dpos || function (L, id) { var d = L && L.dpos && L.dpos[id]; return d && HX.num(d[2]) ? d : null; };
  HX.POSH = 'Position on a 1 (point guard) to 5 (center) scale, as on the player page. Filter: G = 1–2, F = 3–4, C = 5';
  /* the cell: the number with the player page's hover (HX.posTip, set by views/player.js) */
  HX.posCell = HX.posCell || function (dp) {
    if (!dp) return '<span class="ps">' + DASH + '</span>';
    var tip = HX.posTip ? HX.posTip(dp) : 'Position ' + dp[2].toFixed(1) + ' on a 1 (point guard) to 5 (center) scale';
    return '<span class="ps" data-tip="' + esc(tip) + '">' + dp[2].toFixed(1) + '</span>';
  };
  var PHONE = '(max-width: 760px)';
  function phone() { return !!(window.matchMedia && window.matchMedia(PHONE).matches); }
  /* heat for a cell (P1/G4): the player's league percentile among qualified players; non-qualified rows stay uncoloured */
  var NOHEAT = { gp: 1, mpg: 1, age: 1, poss: 1, role: 1 };
  var HO = { max: 30, gamma: 1 };   // G4: linear in percentile with a lower cap, so the wash steps evenly instead of clear-or-dark
  function heatFor(k) {
    if (NOHEAT[k]) return null;
    if (k === 'net' || k === 'off' || k === 'def') return function (v, r) { return r.q ? UI.heat(v, [-6, 0, 6], HO) : ''; };
    if (k === 'pm') return function (v, r) { return r.q ? UI.heat(v, [-8, 0, 8], HO) : ''; };
    var pk = PK[k] || k;
    return function (v, r) {
      var p = r.pct && r.pct[pk];
      if (HX.num(p) && r.q) return UI.heat(p, [0, 50, 100], HO);
      return '';
    };
  }
  function pctTip(k) { var pk = PK[k] || k; return function (v, r) { var p = r.q && r.pct && r.pct[pk]; return HX.num(p) ? ' data-tip="' + esc(T.ordinal ? T.ordinal(Math.round(p)) + ' percentile' : Math.round(p) + 'th percentile') + (PK[k] ? ' (per 36)' : '') + '"' : ''; }; }
  /* columns with no percentile (zone rates, shooting splits, FGA…): spread over the qualified pool, so a cell's colour is the
     same whatever the filter */
  var AUTO = { rim_fg: 'div', mid_fg: 'div', c3_fg: 'div', fgp: 'div', rim_rate: 'seq', mid_rate: 'seq', c3_rate: 'seq', fga: 'seq', tpa: 'seq', fta: 'seq' };
  var AXES = ['pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'ts', 'efg', 'usg', 'ast_pct', 'tov_pct', 'orb_pct', 'drb_pct', 'tpar', 'ftr', 'fg3', 'ft', 'rim_rate', 'mid_rate', 'pts36', 'ast36', 'reb36', 'touches', 'dist', 'speed', 'deflections', 'net', 'off', 'def', 'age', 'mpg'];

  function render(root, args, ctx) {
    css();
    var alive = true, stops = [], tab = T.tab(args[0], TABS);
    var pg = function (sub) { return T.page({ crumbs: tab === 'leaders' ? [['Players', '#/players'], 'Leaders'] : tab === 'shotmaking' ? [['Players', '#/players'], 'Shot making'] : ['Players'], title: tab === 'leaders' ? 'Leaders' : tab === 'shotmaking' ? 'Shot making' : 'Players', sub: sub, tabs: TABS, tab: tab, base: '#/players' }); };
    root.innerHTML = pg('<span>Loading…</span>') + UI.skel(400);
    T.stats().catch(function () { return null; }).then(function (L) {
      if (!alive || !root.isConnected) return;
      if (tab === 'shotmaking') {   // views/shotq.js
        if (!HX.sq) { root.innerHTML = pg('') + UI.empty('Shot making unavailable', 'views/shotq.js did not load.'); return; }
        root.innerHTML = pg('<span>2025-26 player tracking · expected FG% from shot location, defenders and touch</span>') + '<div id="sqbody"></div>';
        stops.push(HX.sq.board(root.querySelector('#sqbody'), stops));
        return;
      }
      if (tab === 'leaders') {
        if (!HX.leaders) { root.innerHTML = pg('') + UI.empty('Leaders unavailable', 'views/leaders.js did not load.'); return; }
        root.innerHTML = pg('<span>Qualified players: 10+ games, 15+ min a game</span>') + '<div class="v-leaders" id="lbody"></div>';
        var st = HX.leaders(root.querySelector('#lbody'), L);
        if (st) stops.push(st);
        return;
      }
      draw(L);
    });

    function draw(L) {
      var all = HX.rows(L).filter(function (r) { return (r.stats || r.poss >= 1) && T.known(r.id); }), thru = L && L.meta ? L.meta.through : T.meta.asof;
      all.forEach(function (r) { var lp = L && L.players[r.id]; r.p5 = lp && lp.pos5 || null; r.pos5 = r.p5; r.dp = HX.dpos(L, r.id); r.pg = HX.pos3(r); });
      var nQ = all.filter(function (r) { return r.q; }).length;
      var teams = Object.keys(T.TM).sort();
      /* 7-day rating change from the gap-free daily ratings (stats/daily.js); the column fills in once it loads */
      var D = T.dailyNow ? T.dailyNow() : null;
      function d7() { if (!D || !D.meta || !HX.dNet) return; var n = D.meta.n; all.forEach(function (r) { var b = HX.dNet(D, r.id, n - 1), a = HX.dNet(D, r.id, n - 8); r.d7 = b == null || a == null ? null : b - a; }); }
      d7();
      /* fixed heat domains for the no-percentile columns: 5th / 50th / 95th percentile of the qualified pool */
      var AD = {};
      Object.keys(AUTO).forEach(function (k) {
        var vs = all.filter(function (r) { return r.q; }).map(function (r) { return r[k]; }).filter(HX.num).sort(function (a, b) { return a - b; });
        if (vs.length < 10) return;
        var q = function (f) { return vs[Math.round(f * (vs.length - 1))]; };
        AD[k] = AUTO[k] === 'seq' ? function (v, r) { return r.q ? UI.heat(v, [q(0.05), q(0.95)], { seq: true, max: 26, gamma: 1 }) : ''; } : function (v, r) { return r.q ? UI.heat(v, [q(0.05), q(0.5), q(0.95)], HO) : ''; };
      });
      var topNet = T.POOL[0], topPts = all.filter(function (r) { return r.q; }).sort(function (a, b) { return b.pts - a.pts; })[0];
      var head = topNet ? '<b>' + esc(topNet.n) + '</b> has the top rating at ' + T.sg(T.net(topNet), 1) + (topPts && topPts.id !== topNet.id ? '; <b>' + esc(topPts.n) + '</b> leads in scoring at ' + T.fx(topPts.pts, 1) + '.' : '.') : topPts ? '<b>' + esc(topPts.n) + '</b> leads in scoring at ' + T.fx(topPts.pts, 1) + '.' : '<b>' + all.length + '</b> players have played this season.';
      var axSel = function (id, on, lab) { return '<select class="in" id="' + id + '" aria-label="' + lab + '">' + AXES.map(function (k) { return '<option value="' + k + '"' + (k === on ? ' selected' : '') + ' title="' + esc(HX.F[k].x) + '">' + esc(HX.F[k].l) + '</option>'; }).join('') + '</select>'; };
      var grp = function (seg, lab) { return seg.replace('<span class="seg"', '<span class="seg" role="group" aria-label="' + lab + '"'); };
      var bar = '<div class="bar">' +
        '<span class="fld q"><input class="in" id="pq" placeholder="Filter by name" aria-label="Filter players by name" spellcheck="false" autocomplete="off" value="' + esc(S.q) + '"></span>' +
        '<span class="fld"><label class="lab" for="ptm">Team</label><select class="in" id="ptm"><option value="">All</option>' + teams.map(function (t) { return '<option' + (t === S.tm ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></span>' +
        '<span class="fld"><span class="lab">Pos</span>' + grp(UI.seg('ppos', S.pos, [['', 'All'], ['G', 'G'], ['F', 'F'], ['C', 'C']]), 'Position').replace('<span class="seg"', '<span class="seg" data-tip="' + esc(HX.POSH) + '"') + '</span>' +
        '<span class="fld" id="pqf"' + (S.show === 'c' ? ' hidden' : '') + ' data-tip="Qualified: 10+ games and 15+ minutes a game, the same rule as Leaders and the percentiles">' + grp(UI.seg('pqual', S.qual, [['q', 'Qualified'], ['all', 'All']]), 'Which players') + '</span>' +
        '<span class="fld" id="pmnf"' + (S.qual === 'all' && S.show !== 'c' ? '' : ' hidden') + '><label class="lab" for="pmn">Min MPG</label><select class="in" id="pmn">' + [0, 10, 15, 20, 25, 30].map(function (v) { return '<option value="' + v + '"' + (v === S.min ? ' selected' : '') + '>' + (v ? v + '+' : 'any') + '</option>'; }).join('') + '</select></span>' +
        '<span class="fld" id="pvf"' + (S.show === 'c' ? ' hidden' : '') + '>' + grp(UI.seg('pv', S.v, Object.keys(VIEWS).map(function (k) { return [k, VIEWS[k].l]; })), 'Column set') + '</span>' +
        '<span class="scx" id="pscx"' + (S.show === 'c' ? '' : ' hidden') + '><label class="lab" for="psx">X</label>' + axSel('psx', S.sx, 'X axis') + '<label class="lab" for="psy">Y</label>' + axSel('psy', S.sy, 'Y axis') + '</span>' +
        '<span class="cnt" id="pcnt"></span></div>';
      root.innerHTML = pg('<span>' + all.length + ' players · ' + nQ + ' qualified (10+ games, 15+ min)</span>') +
        UI.section({ label: 'Player index <i>· ' + esc((L && L.meta && L.meta.season) || '') + '</i>', meta: UI.asof(thru, 'thru '), right: grp(UI.seg('pshow', S.show, [['t', 'Table'], ['c', 'Chart']]), 'Show as'), head: '<span id="phd">' + head + '</span>',
          body: bar + '<div id="ptab"' + (S.show === 'c' ? ' hidden' : '') + '></div><div class="hkey"' + (S.show === 'c' ? ' hidden' : '') + '>' + UI.heatLegend([0, 50, 100], HO, function (v) { return v === 0 ? 'worst' : v === 100 ? 'best' : ''; }) + '<span>Colour = percentile among qualified players.</span></div>' +
            '<div id="psc"' + (S.show === 'c' ? '' : ' hidden') + '></div><p class="note2"' + (S.show === 'c' ? '' : ' hidden') + '>Qualified players; dot size = minutes a game. Dashed lines are the medians. With a name, team or position filter, matching players are bright and the rest dimmed.</p>' });

      var tabEl = root.querySelector('#ptab'), scEl = root.querySelector('#psc'), cnt = root.querySelector('#pcnt'), stopSc = null;
      function filt(noQual) {
        var q = S.q.trim().toLowerCase();
        return all.filter(function (r) {
          if (S.tm && r.t !== S.tm) return false;
          if (S.pos && r.pg !== S.pos) return false;
          if (!noQual) { if (S.qual === 'q') { if (!r.q) return false; } else if (S.min && !(r.mpg >= S.min)) return false; }
          if (q && (r.n + ' ' + (r.t || '')).toLowerCase().indexOf(q) < 0) return false;
          return true;
        });
      }
      function cols() {
        var V = VIEWS[S.v], ph = phone();
        var c = [{ k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnc">' + UI.face({ id: r.id, n: v, t: r.t }, ph ? 22 : 26, { logo: false }) + T.plink(r.id, ph ? HX.short(v) : v) + (ph && r.t ? UI.logo(r.t, 16) : '') + '</span>'; } }];
        if (!ph) c.push({ k: 't', l: 'Team', fmt: function (v) { return v ? UI.team(v, { px: 20, name: false }) : DASH; } },
          { k: 'p5', l: 'Pos', num: 1, tip: HX.POSH, get: function (r) { return r.dp ? r.dp[2] : null; }, fmt: function (v, r) { return HX.posCell(r.dp); } });
        /* the site's core number first (EPM/DARKO lead with their impact metric): rating with its rank, then its 7-day move */
        c.push({ k: 'net', l: 'Rating', g: 'Impact', num: true, d: 1, tip: HX.F.net.x, heat: heatFor('net'), fmt: function (v, r) { return HX.fmt('net', v) + (r.rank ? T.rk(r.rank, T.POOL.length) : ''); } },
          { k: 'd7', l: '7d', g: 'Impact', num: true, d: 1, tip: 'Rating change over the last 7 days', fmt: function (v) { return !HX.num(v) ? '' : Math.abs(v) < 0.05 ? '<span class="d7 mu">0.0</span>' : '<span class="d7 ' + (v > 0 ? 'up' : 'dn') + '">' + (v > 0 ? '▲' : '▼') + T.fx(Math.abs(v), 1) + '</span>'; } });
        V.cols.forEach(function (k) {
          if (ph && (k === 'gp' || k === 'mpg')) return;
          var col = HX.col(k), h = heatFor(k);
          col.g = (V.g && V.g[k]) || GRP[k] || '';
          if (AD[k]) col.heat = AD[k];
          else if (h) col.heat = h;
          if (k === 'net' || k === 'off' || k === 'def' || k === 'pm') col.cls = null;
          if (h && !AD[k] && k !== 'pm' && k !== 'off' && k !== 'def') { var tp = pctTip(k), f0 = col.fmt; col.fmt = function (v, r) { var t = tp(v, r); return t ? '<span' + t + '>' + f0(v, r) + '</span>' : f0(v, r); }; }
          c.push(col);
        });
        if (V.spark && !ph) c.push({ k: 'spk', l: 'Daily net', g: 'Impact', nosort: true, fmt: function (v, r) { var p = T.P[r.id]; return p && p.sp ? T.spark(p.sp.slice(-90).map(function (x) { return x / 10; }), { w: 90, h: 16, base: 0, color: T.net(p) >= 0 ? 'var(--up)' : 'var(--dn)' }) : ''; } });
        return c;
      }
      function count(rows) { cnt.innerHTML = rows.length + ' <span>of ' + all.length + '</span>'; }
      function drawTable() {
        var rows = filt();
        count(rows);
        tabEl.innerHTML = UI.table({ id: 'pltab', cols: cols(), rows: rows, sort: S.sort, href: function (r) { return T.href('player', [r.id]); }, dense: true, limit: 50, empty: S.qual === 'q' ? 'No qualified players match these filters. Try All.' : 'No players match these filters.' });
      }
      function refilter() { var rows = filt(); count(rows); if (S.show === 'c') drawScatter(); else UI.tableRows('pltab', rows); }
      function drawScatter() {
        var on = {}; filt(true).forEach(function (r) { on[r.id] = 1; });
        var filtered = !!(S.q || S.tm || S.pos), rk = function (k) { return k === 'net' || k === 'off' || k === 'def'; };
        var pool = all.filter(function (r) { return r.q || (!r.stats && rk(S.sx) && rk(S.sy) && r.poss >= 250); });
        var pts = pool.map(function (r) { return { x: r[S.sx], y: r[S.sy], sz: r.mpg, id: r.id, label: r.n, href: T.href('player', [r.id]), on: filtered && on[r.id] }; });
        if (stopSc) stopSc();
        stopSc = UI.mount(scEl, function (w) { return HX.scatter({ pts: pts, xk: S.sx, yk: S.sy, xl: HX.F[S.sx].l, yl: HX.F[S.sy].l, w: w }); });
        /* headline: best Y within the top quarter of X (direction-aware) */
        var fx = HX.F[S.sx], fy = HX.F[S.sy], P = pts.filter(function (p) { return HX.num(p.x) && HX.num(p.y) && (!filtered || p.on); });
        var hEl = root.querySelector('#phd');
        count(filtered ? P : pts);
        if (P.length < 4) { hEl.innerHTML = 'Too few qualified players to plot with these filters.'; return; }
        var sx = P.map(function (p) { return p.x; }).sort(function (a, b) { return a - b; }), cut = fx.inv ? sx[Math.floor(sx.length * 0.25)] : sx[Math.floor(sx.length * 0.75)];
        var top = P.filter(function (p) { return fx.inv ? p.x <= cut : p.x >= cut; }).sort(function (a, b) { return fy.inv ? a.y - b.y : b.y - a.y; })[0];
        hEl.innerHTML = 'Among the ' + (fx.inv ? 'lowest' : 'top') + ' quarter' + (filtered ? ' of this selection' : '') + ' by ' + esc(fx.l) + ' (' + (fx.inv ? '≤ ' : '≥ ') + HX.fmt(S.sx, cut, 1) + '), <b>' + esc(top.label) + '</b> has the ' + (fy.inv ? 'lowest' : 'best') + ' ' + esc(fy.l) + ' at <b>' + HX.fmt(S.sy, top.y, 1) + '</b>.';
      }
      function setShow() {
        var c = S.show === 'c';
        ['#psc', '.note2', '#pscx'].forEach(function (q) { root.querySelector(q).hidden = !c; });
        ['#ptab', '.hkey', '#pvf', '#pqf'].forEach(function (q) { root.querySelector(q).hidden = c; });
        root.querySelector('#pmnf').hidden = c || S.qual !== 'all';
        if (c) drawScatter(); else { if (stopSc) { stopSc(); stopSc = null; } root.querySelector('#phd').innerHTML = head; drawTable(); }
      }
      if (S.show === 'c') drawScatter(); else drawTable();
      stops.push(function () { if (stopSc) stopSc(); });
      /* phone: a narrower column set (sorted stat next to the sticky name); redraw when crossing the breakpoint */
      var mq = window.matchMedia ? window.matchMedia(PHONE) : null, onMq = function () { if (alive && S.show !== 'c') drawTable(); };
      if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); stops.push(function () { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }); }
      if (!D && T.daily) T.daily().catch(function () { return null; }).then(function (x) { if (!alive || !x) return; D = x; d7(); if (S.show !== 'c') drawTable(); });
      root.querySelector('#pq').addEventListener('input', function (e) { S.q = e.target.value; refilter(); });
      root.querySelector('#ptm').addEventListener('change', function (e) { S.tm = e.target.value; refilter(); });
      root.querySelector('#pmn').addEventListener('change', function (e) { S.min = +e.target.value; refilter(); });
      root.querySelector('#psx').addEventListener('change', function (e) { S.sx = e.target.value; drawScatter(); });
      root.querySelector('#psy').addEventListener('change', function (e) { S.sy = e.target.value; drawScatter(); });
      UI.onSeg(root, 'ppos', function (v) { S.pos = v; refilter(); });
      UI.onSeg(root, 'pqual', function (v) { S.qual = v; root.querySelector('#pmnf').hidden = v !== 'all'; refilter(); });
      UI.onSeg(root, 'pv', function (v) { S.v = v; S.sort = VIEWS[v].sort; drawTable(); });
      UI.onSeg(root, 'pshow', function (v) { S.show = v; setShow(); });
    }
    return function () { alive = false; stops.forEach(function (f) { f(); }); };
  }

  T.view('players', { title: 'Players', nav: 'players', render: render });
})();
