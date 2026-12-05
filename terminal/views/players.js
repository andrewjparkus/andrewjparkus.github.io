/* #/players[/leaders] — two tabs (P10): the searchable, filterable player index (team, position, min MPG) with column
   sets (Box · Advanced · Shooting · Ratings · Tracking), heat cells by league percentile (P1), faces and team logos (P2)
   and a two-axis scatter of the qualified pool; and Leaders (boards drawn by HX.leaders from views/leaders.js).
   Uses window.HX from today.js. Adds HX.scatter({pts: [{x, y, id, label, href, on, tip}], xk, yk, w, h, labels}). */
(function () {
  'use strict';
  var esc = T.esc, DASH = '—';
  var CSS = [
    '.v-players .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin: 0 0 12px; }',
    '.v-players .fld { display: flex; align-items: center; gap: 8px; }',
    '.v-players .fld .lab { white-space: nowrap; }',
    '.v-players #pq { width: 200px; }',
    '.v-players .cnt { margin-left: auto; font: 600 12px var(--mono); color: var(--am); white-space: nowrap; }',
    '.v-players .cnt span { color: var(--mu); font-weight: 400; }',
    '.v-players td .pl { font-weight: 500; }',
    '.v-players td .pnc { display: inline-flex; align-items: center; gap: 9px; white-space: nowrap; }',
    '.v-players td .pnc .fc { border-color: var(--ln); }',
    '.v-players #ptab .grid td { height: 32px; padding-top: 3px; padding-bottom: 3px; }',
    '.v-players td .ps { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-players .hkey { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 10px; font: 10.5px var(--mono); color: var(--dim); }',
    '.v-players .scx { display: flex; gap: 8px 10px; flex-wrap: wrap; align-items: center; }',
    '.v-players .scx select { max-width: 120px; }',
    '.v-players .note2 { font: 10.5px var(--mono); color: var(--dim); margin-top: 8px; }',
    '.v-players .tw { max-height: none; }',
    '.hxsc { display: block; }',
    '.hxsc .gl { stroke: var(--ln); } .hxsc .ax { stroke: var(--ln2); } .hxsc .rf { stroke: var(--mu); stroke-dasharray: 3 3; opacity: .55; }',
    '.hxsc .tk { font: 10px var(--mono); fill: var(--mu); } .hxsc .al { font: 600 9.5px var(--mono); letter-spacing: .12em; fill: var(--mu); }',
    '.hxsc .d0 { fill: var(--dim); opacity: .35; } .hxsc .d1 { fill: var(--tx2); opacity: .85; } .hxsc .d2 { fill: var(--am); stroke: var(--pn); stroke-width: 1.2; }',
    '.hxsc a:hover circle { fill: var(--am); opacity: 1; }',
    '.hxsc .lb { font: 500 10.5px var(--sans); fill: var(--tx); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }',
    '@media (max-width: 760px) { .v-players #pq { width: 100%; } .v-players .fld.q { flex: 1 1 100%; } .v-players .cnt { margin-left: 0; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-players')) return; var s = document.createElement('style'); s.id = 'css-players'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- HX.scatter: SVG scatter. pts {x, y, id, label, href, on (highlight), tip}; xk/yk field keys for formats ---------- */
  HX.scatter = function (o) {
    var w = o.w || 640, h = o.h || Math.round(Math.max(260, Math.min(440, w * 0.5))), ml = 44, mr = 16, mt = 16, mb = 34;
    var P = (o.pts || []).filter(function (p) { return HX.num(p.x) && HX.num(p.y); });
    if (!P.length) return UI.empty('', 'Nothing to plot');
    var xs = P.map(function (p) { return p.x; }), ys = P.map(function (p) { return p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var px = (x1 - x0) * 0.05 || 1, py = (y1 - y0) * 0.06 || 1; x0 -= px; x1 += px; y0 -= py; y1 += py;
    var X = function (v) { return ml + (v - x0) / (x1 - x0) * (w - ml - mr); }, Y = function (v) { return mt + (1 - (v - y0) / (y1 - y0)) * (h - mt - mb); };
    var fx = function (v) { return HX.fmt(o.xk, v); }, fy = function (v) { return HX.fmt(o.yk, v); };
    var s = '<svg class="hxsc" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    UI.ticks(x0, x1, Math.max(3, Math.floor(w / 110))).forEach(function (t) { var x = X(t).toFixed(1); s += '<line class="gl" x1="' + x + '" x2="' + x + '" y1="' + mt + '" y2="' + (h - mb) + '"/><text class="tk" x="' + x + '" y="' + (h - mb + 14) + '" text-anchor="middle">' + esc(fx(t)) + '</text>'; });
    UI.ticks(y0, y1, Math.max(3, Math.floor(h / 70))).forEach(function (t) { var y = Y(t).toFixed(1); s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + y + '" y2="' + y + '"/><text class="tk" x="' + (ml - 6) + '" y="' + (+y + 3) + '" text-anchor="end">' + esc(fy(t)) + '</text>'; });
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a[Math.floor(a.length / 2)]; }, mx = med(xs), my = med(ys);
    s += '<line class="rf" x1="' + X(mx).toFixed(1) + '" x2="' + X(mx).toFixed(1) + '" y1="' + mt + '" y2="' + (h - mb) + '"/><line class="rf" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(my).toFixed(1) + '" y2="' + Y(my).toFixed(1) + '"/>';
    s += '<rect x="' + ml + '" y="' + mt + '" width="' + (w - ml - mr) + '" height="' + (h - mt - mb) + '" fill="none" class="ax" stroke="var(--ln2)"/>';
    s += '<text class="al" x="' + (w - mr) + '" y="' + (h - 4) + '" text-anchor="end">' + esc(o.xl || '') + ' →</text><text class="al" transform="translate(11 ' + mt + ') rotate(-90)" text-anchor="end">' + esc(o.yl || '') + ' →</text>';
    var anyOn = P.some(function (p) { return p.on; });
    P.slice().sort(function (a, b) { return (a.on ? 1 : 0) - (b.on ? 1 : 0); }).forEach(function (p) {
      var cl = p.hi ? 'd2' : !anyOn || p.on ? 'd1' : 'd0', r = p.hi ? 5 : cl === 'd1' ? 3.4 : 2.6;
      var c = '<circle class="' + cl + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + r + '" data-tip="' + esc(p.tip || ('<b>' + esc(p.label) + '</b><br>' + esc(o.xl) + ' ' + fx(p.x) + ' · ' + esc(o.yl) + ' ' + fy(p.y))) + '"/>';
      s += p.href ? '<a href="' + esc(p.href) + '">' + c + '</a>' : c;
    });
    /* label the outliers among the highlighted set: furthest from the medians in standardised units */
    var sx = (x1 - x0) || 1, sy = (y1 - y0) || 1, cand = P.filter(function (p) { return !anyOn || p.on || p.hi; });
    cand = cand.map(function (p) { return { p: p, d: p.hi ? 1e9 : Math.pow((p.x - mx) / sx, 2) + Math.pow((p.y - my) / sy, 2) + ((p.y - my) / sy > 0 ? 0.02 : 0) }; }).sort(function (a, b) { return b.d - a.d; });
    var placed = [], nl = o.labels == null ? Math.max(4, Math.min(12, Math.floor(w / 110))) : o.labels;
    cand.forEach(function (c) {
      if (placed.length >= nl) return;
      var x = X(c.p.x), y = Y(c.p.y), lab = HX.last(c.p.label), lw = lab.length * 6 + 4, right = x + lw + 8 < w - mr, lx = right ? x + 6 : x - 6, ly = y - 5;
      var box = [right ? lx : lx - lw, ly - 10, right ? lx + lw : lx, ly + 2];
      if (placed.some(function (b) { return !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]); })) return;
      placed.push(box);
      s += '<text class="lb" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (right ? 'start' : 'end') + '">' + esc(lab) + '</text>';
    });
    return s + '</svg>';
  };

  var VIEWS = {
    box: { l: 'Box', cols: ['gp', 'mpg', 'pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'fgp', 'fg3', 'ft', 'ts', 'pm'], sort: 'pts' },
    adv: { l: 'Advanced', cols: ['gp', 'mpg', 'ts', 'efg', 'usg', 'ast_pct', 'tov_pct', 'orb_pct', 'drb_pct', 'tpar', 'ftr', 'pts36'], sort: 'ts' },
    sht: { l: 'Shooting', cols: ['gp', 'fga', 'rim_rate', 'rim_fg', 'mid_rate', 'mid_fg', 'c3_rate', 'c3_fg', 'tpa', 'fg3', 'fta', 'ft'], sort: 'fga' },
    rat: { l: 'Ratings', cols: ['age', 'gp', 'mpg', 'poss', 'off', 'def', 'net', 'role'], sort: 'net', spark: true },
    trk: { l: 'Tracking', cols: ['mpg', 'touches', 'passes', 'sec_ast', 'dist', 'speed', 'deflections', 'contested', 'screen_ast', 'loose', 'boxouts', 'rim_dfga', 'rim_dfg_pct'], sort: 'touches' }
  };
  var PK = { pts: 'pts36', reb: 'reb36', ast: 'ast36', stl: 'stl36', blk: 'blk36', tov: 'tov36' };   // per-game columns take the per-36 percentile
  var S = { v: 'box', q: '', tm: '', pos: '', min: 10, sx: 'usg', sy: 'ts' };   // module state: survives navigation
  var TABS = [['index', 'All players'], ['leaders', 'Leaders']];
  var G5 = { PG: 'G', SG: 'G', SF: 'F', PF: 'F', C: 'C' };
  /* heat for a cell (P1/G4): the player's league percentile (qualified players), else the column's own spread */
  var NOHEAT = { gp: 1, mpg: 1, age: 1, poss: 1, role: 1 };
  var HO = { max: 30, gamma: 1 };   // G4: linear in percentile with a lower cap, so the wash steps evenly instead of clear-or-dark
  function heatFor(k) {
    if (NOHEAT[k]) return null;
    if (k === 'net' || k === 'off' || k === 'def') return function (v) { return UI.heat(v, [-6, 0, 6], HO); };
    if (k === 'pm') return function (v) { return UI.heat(v, [-8, 0, 8], HO); };
    var pk = PK[k] || k, inv = HX.F[k] && HX.F[k].inv;
    return function (v, r) {
      var p = r.pct && r.pct[pk];
      if (HX.num(p) && r.q) return UI.heat(p, [0, 50, 100], HO);
      return '';
    };
  }
  /* columns with no percentile (zone rates, shooting splits, FGA…): 'auto' heat over the qualified rows */
  function autoHeat(k) {
    if ({ rim_fg: 1, mid_fg: 1, c3_fg: 1, fgp: 1 }[k]) return HO;                                  // efficiency: diverging around the median
    if ({ rim_rate: 1, mid_rate: 1, c3_rate: 1, fga: 1, tpa: 1, fta: 1 }[k]) return { seq: true, max: 26, gamma: 1 };   // volume / shot mix: neither good nor bad
    return null;
  }
  var AXES = ['pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'ts', 'efg', 'usg', 'ast_pct', 'tov_pct', 'orb_pct', 'drb_pct', 'tpar', 'ftr', 'fg3', 'ft', 'rim_rate', 'mid_rate', 'pts36', 'ast36', 'reb36', 'touches', 'dist', 'speed', 'deflections', 'net', 'off', 'def', 'age', 'mpg'];

  function render(root, args, ctx) {
    css();
    var alive = true, stops = [], tab = T.tab(args[0], TABS);
    var pg = function (sub) { return T.page({ crumbs: tab === 'leaders' ? [['Players', '#/players'], 'Leaders'] : ['Players'], title: tab === 'leaders' ? 'Leaders' : 'Players', sub: sub, tabs: TABS, tab: tab, base: '#/players' }); };
    root.innerHTML = pg('<span>Loading…</span>') + UI.skel(400);
    T.stats().catch(function () { return null; }).then(function (L) {
      if (!alive || !root.isConnected) return;
      if (tab === 'leaders') {
        if (!HX.leaders) { root.innerHTML = pg('') + UI.empty('Leaders unavailable', 'views/leaders.js did not load.'); return; }
        var thru = L && L.meta ? L.meta.through : T.meta.asof;
        root.innerHTML = pg('<span>Top 10 among qualified players</span><span class="m">10+ games, 15+ min · box thru ' + esc(T.day(thru)) + ' · ratings ' + esc(T.day(T.meta.asof)) + '</span>') + '<div class="v-leaders" id="lbody"></div>';
        var st = HX.leaders(root.querySelector('#lbody'), L);
        if (st) stops.push(st);
        return;
      }
      draw(L);
    });

    function draw(L) {
      var all = HX.rows(L).filter(function (r) { return (r.stats || r.poss >= 1) && T.known(r.id); }), asof = T.meta.asof, thru = L && L.meta ? L.meta.through : asof;
      all.forEach(function (r) { var lp = L && L.players[r.id]; r.p5 = lp && lp.pos5 || null; r.pg = r.p5 ? G5[r.p5] : r.pos; });
      var nStats = all.filter(function (r) { return r.stats; }).length, nQ = all.filter(function (r) { return r.q; }).length;
      var teams = Object.keys(T.TM).sort();
      var topNet = T.POOL[0], topPts = all.filter(function (r) { return r.q; }).sort(function (a, b) { return b.pts - a.pts; })[0];
      var head = topPts ? '<b>' + esc(topPts.n) + '</b> leads in scoring at ' + T.fx(topPts.pts, 1) + (topNet && topNet.id !== topPts.id ? '; <b>' + esc(topNet.n) + '</b> has the top rating at ' + T.sg(T.net(topNet), 1) + '.' : '.') : '<b>' + nStats + '</b> players have played this season.';
      var bar = '<div class="bar">' +
        '<span class="fld q"><input class="in" id="pq" placeholder="Filter by name" spellcheck="false" autocomplete="off" value="' + esc(S.q) + '"></span>' +
        '<span class="fld"><span class="lab">Team</span><select class="in" id="ptm"><option value="">All</option>' + teams.map(function (t) { return '<option' + (t === S.tm ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></span>' +
        '<span class="fld"><span class="lab">Pos</span>' + UI.seg('ppos', S.pos, [['', 'All'], ['G', 'G'], ['F', 'F'], ['C', 'C']]) + '</span>' +
        '<span class="fld"><span class="lab">Min MPG</span><select class="in" id="pmn">' + [0, 10, 15, 20, 25, 30].map(function (v) { return '<option value="' + v + '"' + (v === S.min ? ' selected' : '') + '>' + (v ? v + '+' : 'any') + '</option>'; }).join('') + '</select></span>' +
        '<span class="fld">' + UI.seg('pv', S.v, Object.keys(VIEWS).map(function (k) { return [k, VIEWS[k].l]; })) + '</span>' +
        '<span class="cnt" id="pcnt"></span></div>';
      var axSel = function (id, on) { return '<select class="in" id="' + id + '">' + AXES.map(function (k) { return '<option value="' + k + '"' + (k === on ? ' selected' : '') + ' title="' + esc(HX.F[k].x) + '">' + esc(HX.F[k].l) + '</option>'; }).join('') + '</select>'; };
      root.innerHTML = pg('<span>' + all.length + ' players · ' + nQ + ' qualified (10+ games, 15+ min)</span><span class="m">box thru ' + esc(T.day(thru)) + ' · ratings ' + esc(T.day(asof)) + '</span>') +
        UI.section({ label: 'Player index <i>· ' + esc((L && L.meta && L.meta.season) || '') + '</i>', meta: UI.asof(thru, 'thru '), head: head, body: bar + '<div id="ptab"></div><div class="hkey">' + UI.heatLegend([0, 50, 100], HO, function (v) { return v === 0 ? 'worst' : v === 100 ? 'best' : ''; }) + '<span>Colour = league percentile among qualified players.</span><span>Click a header to sort; <kbd>j</kbd>/<kbd>k</kbd> move, <kbd>↵</kbd> opens.</span></div>' }) +
        UI.section({ label: 'Scatter <i>· qualified players</i>', meta: UI.asof(thru, 'thru '), head: '<span id="psh"></span>', right: '<span class="scx"><span class="lab">X</span>' + axSel('psx', S.sx) + '<span class="lab">Y</span>' + axSel('psy', S.sy) + '</span>', body: '<div id="psc"></div><p class="note2">Dashed lines are the medians. Players passing the filters above are bright; the rest are dimmed.</p>' });

      var tabEl = root.querySelector('#ptab'), scEl = root.querySelector('#psc'), cnt = root.querySelector('#pcnt'), stopSc = null;
      function filt() {
        var q = S.q.trim().toLowerCase();
        return all.filter(function (r) {
          if (S.tm && r.t !== S.tm) return false;
          if (S.pos && r.pg !== S.pos) return false;
          if (S.min && !(r.mpg >= S.min)) return false;
          if (q && (r.n + ' ' + (r.t || '')).toLowerCase().indexOf(q) < 0) return false;
          return true;
        });
      }
      function cols() {
        var V = VIEWS[S.v];
        var c = [{ k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnc">' + UI.face({ id: r.id, n: v, t: r.t }, 26, { logo: false }) + T.plink(r.id, v) + '</span>'; } },
        { k: 't', l: 'Team', fmt: function (v) { return v ? UI.team(v, { px: 20, name: false }) : DASH; } },
        { k: 'p5', l: 'Pos', get: function (r) { return r.p5 || r.bk || r.pos; }, fmt: function (v) { return '<span class="ps">' + esc(v || DASH) + '</span>'; } }];
        V.cols.forEach(function (k) {
          var col = HX.col(k), h = heatFor(k);
          if (autoHeat(k)) col.heat = autoHeat(k);
          else if (h) col.heat = h;
          if (k === 'net' || k === 'off' || k === 'def' || k === 'pm') col.cls = null;
          c.push(col);
        });
        if (V.spark) c.push({ k: 'spk', l: 'Daily net', nosort: true, fmt: function (v, r) { var p = T.P[r.id]; return p && p.sp ? T.spark(p.sp.slice(-90).map(function (x) { return x / 10; }), { w: 90, h: 16, base: 0, color: T.net(p) >= 0 ? 'var(--up)' : 'var(--dn)' }) : ''; } });
        return c;
      }
      function drawTable() {
        var rows = filt();
        cnt.innerHTML = rows.length + ' <span>of ' + all.length + '</span>';
        tabEl.innerHTML = UI.table({ id: 'pltab', cols: cols(), rows: rows, sort: VIEWS[S.v].sort, href: function (r) { return T.href('player', [r.id]); }, dense: true, limit: 50, empty: 'No players match these filters.' });
      }
      function refilter() { var rows = filt(); cnt.innerHTML = rows.length + ' <span>of ' + all.length + '</span>'; UI.tableRows('pltab', rows); drawScatter(rows); }
      function drawScatter(rows) {
        var on = {}; (rows || filt()).forEach(function (r) { on[r.id] = 1; });
        var filtered = !!(S.q || S.tm || S.pos || S.min > 15);
        var pool = all.filter(function (r) { return r.q || (!r.stats && (S.sx === 'net' || S.sx === 'off' || S.sx === 'def') && (S.sy === 'net' || S.sy === 'off' || S.sy === 'def') && r.poss >= 250); });
        var pts = pool.map(function (r) { return { x: r[S.sx], y: r[S.sy], id: r.id, label: r.n, href: T.href('player', [r.id]), on: filtered && on[r.id] }; });
        if (stopSc) stopSc();
        stopSc = UI.mount(scEl, function (w) { return HX.scatter({ pts: pts, xk: S.sx, yk: S.sy, xl: HX.F[S.sx].l, yl: HX.F[S.sy].l, w: w }); });
        /* headline: best Y within the top quarter of X (direction-aware) */
        var fx = HX.F[S.sx], fy = HX.F[S.sy], P = pts.filter(function (p) { return HX.num(p.x) && HX.num(p.y) && (!filtered || p.on); });
        var hEl = root.querySelector('#psh');
        if (P.length < 4) { hEl.innerHTML = 'Too few qualified players to plot with these filters.'; return; }
        var sx = P.map(function (p) { return p.x; }).sort(function (a, b) { return a - b; }), cut = fx.inv ? sx[Math.floor(sx.length * 0.25)] : sx[Math.floor(sx.length * 0.75)];
        var top = P.filter(function (p) { return fx.inv ? p.x <= cut : p.x >= cut; }).sort(function (a, b) { return fy.inv ? a.y - b.y : b.y - a.y; })[0];
        hEl.innerHTML = 'Among the ' + (fx.inv ? 'lowest' : 'top') + ' quarter' + (filtered ? ' of this selection' : '') + ' by ' + esc(fx.l) + ' (' + (fx.inv ? '≤ ' : '≥ ') + HX.fmt(S.sx, cut, 1) + '), <b>' + esc(top.label) + '</b> has the ' + (fy.inv ? 'lowest' : 'best') + ' ' + esc(fy.l) + ' at <b>' + HX.fmt(S.sy, top.y, 1) + '</b>.';
      }
      drawTable(); drawScatter();
      stops.push(function () { if (stopSc) stopSc(); });
      root.querySelector('#pq').addEventListener('input', function (e) { S.q = e.target.value; refilter(); });
      root.querySelector('#ptm').addEventListener('change', function (e) { S.tm = e.target.value; refilter(); });
      root.querySelector('#pmn').addEventListener('change', function (e) { S.min = +e.target.value; refilter(); });
      root.querySelector('#psx').addEventListener('change', function (e) { S.sx = e.target.value; drawScatter(); });
      root.querySelector('#psy').addEventListener('change', function (e) { S.sy = e.target.value; drawScatter(); });
      UI.onSeg(root, 'ppos', function (v) { S.pos = v; refilter(); });
      UI.onSeg(root, 'pv', function (v) { S.v = v; drawTable(); });
    }
    return function () { alive = false; stops.forEach(function (f) { f(); }); };
  }

  T.view('players', { title: 'Players', nav: 'players', render: render });
})();
