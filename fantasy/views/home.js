/* HOME (Today): tonight's decision page, in Hoops Terminal 3's idiom (6 Dec 2026).
   Page tabs = the next game days (keys 1-6 pick a day; #/HOME/<YYYY-MM-DD> opens any date). Sections:
   1. Slate leaders: expected ESPN points with the sim's distribution of ESPN points per game played drawn as a ridge on one
      shared axis (shaded q10-q90, median tick, ESPN season projection as a dashed tick); sort by expected, boom or floor.
   2. Games (side): tip time, Desk win probabilities, sim pace proxy.
   3. Injury minute shifts (side): players at risk of sitting and the teammates who gain (links to INJR).
   4. Sim vs ESPN: dumbbells of sim per-game vs ESPN season projection for the largest gaps.
   5. Biggest moves: arrows from 0 to the projection change vs the moves basis.
   0. My team (R4, only when T.myRoster() is non-null): his players on the slate by expected points + an idle line; without a
      roster, one quiet 'Set your roster in Matchup' link under Slate leaders.
   Market columns (Mkt/g, Mkt−Sim) appear only when the forward export carries fpm and a slate row has a ladder. Forward rows
   re-centre the latest run's quantiles and ridge on the forward mean. A sim 3+ days old says so in the honesty line.
   One quiet honesty line under the header; the old honesty strip lives in the Method fold.
   Projections are the latest sim run through meta.sim_thru (a forward run only when meta.fwd is set), never a forecast. */
(function () {
  'use strict';
  var CSS = [
    '.v-HOME .ptabs .tn { font: 500 11px var(--mono); color: var(--mu); margin-left: 6px; }',
    '.v-HOME .ptabs a.on .tn { color: var(--tx2); }',
    '.v-HOME .hm-note { margin: -8px 0 26px; max-width: 120ch; }',
    '.v-HOME .hm-a { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 0 44px; align-items: start; }',
    '.v-HOME .hm-b { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 44px; align-items: start; }',
    '.v-HOME svg.ax text { font: 500 9.5px var(--mono); fill: var(--mu); letter-spacing: 0; }',
    '.v-HOME svg.ax, .v-HOME svg.rdg, .v-HOME svg.dmb, .v-HOME svg.arw { display: block; overflow: visible; }',
    '.v-HOME .nm { display: inline-flex; align-items: center; gap: 7px; max-width: 230px; }',
    '.v-HOME .nm a { overflow: hidden; text-overflow: ellipsis; font-weight: 500; }',
    '.v-HOME .nm .ps { font: var(--t-meta) var(--mono); color: var(--mu); }',
    '.v-HOME .opp { display: inline-flex; align-items: center; gap: 5px; font: var(--t-meta) var(--mono); color: var(--tx2); }',
    '.v-HOME .opp i { font-style: normal; color: var(--mu); width: 14px; }',
    '.v-HOME .b2 { font: 700 9.5px var(--mono); color: var(--tx2); letter-spacing: .04em; margin-left: 2px; border-bottom: 1px dotted var(--mu); }',
    '.v-HOME td.xp { font-weight: 700; color: var(--tx); }',
    '.v-HOME td.lowp { color: var(--tx); font-weight: 700; }',
    '.v-HOME td[data-k="dist"] { padding-top: 3px; padding-bottom: 3px; }',
    /* market column: the n/4 marker sits in a fixed slot so the decimals line up whether or not a row has one */
    '.v-HOME .mk4 { display: inline-block; width: 3.2ch; margin-left: 4px; text-align: left; font: var(--t-meta) var(--mono); color: var(--mu); }',
    /* my team */
    '.v-HOME .my-idle { margin: 10px 0 0; font-size: 13px; color: var(--tx2); line-height: 1.6; }',
    '.v-HOME .my-idle .lb { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin-right: 8px; }',
    '.v-HOME .my-idle .st { font: var(--t-meta) var(--mono); color: var(--mu); }',
    '.v-HOME .my-set { margin: 10px 0 0; }',
    '.v-HOME .my-ed { font: var(--t-meta) var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-HOME .my-ed:hover { color: var(--amt); }',
    '.v-HOME .stale { color: var(--sun); }',
    /* games */
    '.v-HOME .gm td { height: 40px; }',
    '.v-HOME .gm .tt { font: var(--t-meta) var(--mono); color: var(--mu); width: 64px; }',
    '.v-HOME .gm .tm2 { display: inline-flex; align-items: center; gap: 6px; font: 600 12.5px var(--mono); }',
    '.v-HOME .gm .at { color: var(--mu); font: var(--t-meta) var(--mono); padding: 0 2px; text-align: center; }',
    '.v-HOME .gm td.n { padding-left: 4px; }',
    '.v-HOME .gm .pc { font: 12.5px var(--mono); color: var(--mu); }',
    '.v-HOME .gm .pc.f { color: var(--tx); font-weight: 700; }',
    '.v-HOME .gm .tot { font: var(--t-meta) var(--mono); color: var(--mu); text-align: right; }',
    /* injuries */
    '.v-HOME .sub2 { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); padding: 4px 0 8px; }',
    '.v-HOME .ij { padding: 9px 0 10px; border-bottom: 1px solid var(--ln); }',
    '.v-HOME .ij:first-of-type { border-top: 1px solid var(--ln2); }',
    '.v-HOME .ij:hover { background: var(--pn2); }',
    '.v-HOME .ij .i1 { display: flex; align-items: center; gap: 7px; white-space: nowrap; min-width: 0; }',
    '.v-HOME .ij .i1 a.pl { overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.v-HOME .ij .i1 a.pl { font-weight: 600; }',
    '.v-HOME .ij .i1 .pp { font: var(--t-meta) var(--mono); color: var(--tx2); }',
    '.v-HOME .ij .i1 .sp { flex: 1; }',
    '.v-HOME .ij .i1 .src { font: var(--t-meta) var(--mono); color: var(--mu); border-bottom: 1px dotted var(--mu); cursor: help; }',
        '.v-HOME .ij .i2 { display: flex; flex-wrap: wrap; gap: 3px 14px; margin-top: 5px; font: var(--t-meta)/1.5 var(--mono); color: var(--tx2); }',
    '.v-HOME .ij .i2 .lead { color: var(--mu); }',
    '.v-HOME .ij .i2 .g { white-space: nowrap; }',
    '.v-HOME .ij + .sub2 { padding-top: 18px; }',
    '.v-HOME .fold .ij:first-of-type { border-top: 0; }',
    /* dumbbell / arrow tables */
    '.v-HOME table.dv td, .v-HOME table.mvr td { height: 29px; padding-top: 2px; padding-bottom: 2px; }',
    '.v-HOME table.dv tr.grp td, .v-HOME table.mvr tr.grp td { height: 26px; font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); padding-top: 12px; border-bottom-color: var(--ln2); }',
    '.v-HOME table.dv tr.grp:hover, .v-HOME table.mvr tr.grp:hover { background: none; }',
    '.v-HOME td.ch { width: 1%; }',
    '.v-HOME .wn { font: 12.5px var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-HOME .wn b { color: var(--tx); font-weight: 600; }',
    '.v-HOME .meth { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 8px 24px; margin: 6px 0 4px; font-size: 13px; color: var(--tx2); max-width: 1100px; }',
    '.v-HOME .meth dt { font: 600 var(--t-lab)/1.6 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); }',
    '.v-HOME .meth dd { margin: 0; line-height: 1.5; }',
    '.v-HOME .meth dd .v { font: 600 13px var(--mono); color: var(--tx); margin-right: 8px; }',
    '@media (max-width: 1300px) {',
    '  .v-HOME .hm-a, .v-HOME .hm-b { grid-template-columns: minmax(0, 1fr); }',
    '}',
    '@container pane (max-width: 900px) {',
    '  .v-HOME .hm-a, .v-HOME .hm-b { grid-template-columns: minmax(0, 1fr); }',
    '  .v-HOME .hm-note { margin-top: -4px; }',
    '  .v-HOME .ut [data-k="fp"], .v-HOME .ut [data-k="espn"], .v-HOME .ut [data-k="mks"] { display: none; }',
    '  .v-HOME .ut tr.tgrp { display: none; }',
    '  .v-HOME .nm .ps { display: none; }',
    '  .v-HOME .meth { grid-template-columns: minmax(0, 1fr); }',
    '}',
    '@container pane (max-width: 640px) {',
    '  .v-HOME .ut [data-k="g"], .v-HOME .ut [data-k="bust"], .v-HOME .ut [data-k="boom"], .v-HOME .ut [data-k="fpm"] { display: none; }',
    '  .v-HOME table.dv .own, .v-HOME table.mvr .wnc { display: none; }',
    '}'
  ].join('\n');

  function css() { if (!document.getElementById('css-HOME')) { var s = document.createElement('style'); s.id = 'css-HOME'; s.textContent = CSS; document.head.appendChild(s); } }
  var E = function (s) { return T.esc(s); };
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function f1(v) { return v.toFixed(1); }

  var SORT = 'exp';
  var SORTKEY = { exp: 'exp', boom: 'boom', floor: 'bust' };
  var RW = 184, RH = 24;   // ridge width / height (px)

  /* shared x axis drawn in a table header: tick labels at nice values over [lo, hi], unit after the last one */
  function axis(lo, hi, w, fmt, unit, ticks) {
    var t = ticks || UI.ticks(lo, hi, Math.max(3, Math.round(w / 48))), X = function (v) { return (v - lo) / (hi - lo) * w; };
    return '<svg class="ax" width="' + w + '" height="12" viewBox="0 0 ' + w + ' 12" aria-hidden="true">' + t.map(function (v, i) {
      var x = X(v), an = x < 8 ? 'start' : x > w - 8 ? 'end' : 'middle';
      return '<text x="' + x.toFixed(1) + '" y="10" text-anchor="' + an + '">' + fmt(v) + (i === t.length - 1 && unit ? ' ' + unit : '') + '</text>';
    }).join('') + '</svg>';
  }
  /* the per-game distribution ridge is the shared UI.ridge (same encoding on Rankings and Players) */
  /* dumbbell: ESPN value (violet) to sim value (accent) on a shared axis */
  function dumbbell(sim, espn, lo, hi, w) {
    var h = 18, X = function (v) { return clamp((v - lo) / (hi - lo) * w, 5, w - 5); }, a = X(espn), b = X(sim), m = h / 2;
    return '<svg class="dmb" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
      '<line x1="' + a.toFixed(1) + '" x2="' + b.toFixed(1) + '" y1="' + m + '" y2="' + m + '" stroke="var(--tx2)" stroke-width="2"/>' +
      '<circle cx="' + a.toFixed(1) + '" cy="' + m + '" r="4.5" fill="var(--vio)" stroke="var(--bg)" stroke-width="2"/>' +
      '<circle cx="' + b.toFixed(1) + '" cy="' + m + '" r="4.5" fill="var(--ac)" stroke="var(--bg)" stroke-width="2"/></svg>';
  }
  /* arrow from 0 to d on a symmetric axis [-m, m]: the projection change */
  function arrow(d, m, w) {
    var h = 18, X = function (v) { return clamp((v + m) / (2 * m) * w, 0, w); }, z = X(0), x = X(d), c = d >= 0 ? 'var(--up)' : 'var(--dn)', dir = d >= 0 ? 1 : -1, mid = h / 2;
    var tip = x, back = x - dir * 5;
    var s = '<svg class="arw" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
      '<line x1="' + z.toFixed(1) + '" x2="' + z.toFixed(1) + '" y1="1" y2="' + (h - 1) + '" stroke="var(--ln2)"/>';
    if (Math.abs(x - z) >= 6) s += '<line x1="' + z.toFixed(1) + '" x2="' + back.toFixed(1) + '" y1="' + mid + '" y2="' + mid + '" stroke="' + c + '" stroke-width="2"/>' +
      '<path d="M' + tip.toFixed(1) + ' ' + mid + 'L' + back.toFixed(1) + ' ' + (mid - 4) + 'L' + back.toFixed(1) + ' ' + (mid + 4) + 'Z" fill="' + c + '"/>';
    else s += '<circle cx="' + x.toFixed(1) + '" cy="' + mid + '" r="3" fill="' + c + '"/>';
    return s + '</svg>';
  }
  function name(p, pos) { return '<span class="nm">' + T.logo(p.t, '', '') + T.plink(p.id) + (pos ? '<span class="ps">' + E(p.pos) + '</span>' : '') + T.stag(p) + '</span>'; }

  function render(root, args, ctx) {
    css();
    var m = T.meta, today = T.today(), h = m.head || {}, bk = h.books_pts_mse || [];
    var allDays = []; T.G.forEach(function (g) { if (allDays.indexOf(g.d) < 0) allDays.push(g.d); }); allDays.sort();
    var D = args[0] && /^\d{4}-\d\d-\d\d$/.test(args[0]) ? args[0] : (T.nextSlate() || today);
    var games = T.slateDay(D).slice().sort(function (a, b) { return a.utc < b.utc ? -1 : a.utc > b.utc ? 1 : 0; });
    var tabDays = allDays.filter(function (d) { return d >= today; }).slice(0, 6);
    if (tabDays.indexOf(D) < 0) { tabDays.unshift(D); tabDays = tabDays.slice(0, 7); }
    var inSlate = {}; games.forEach(function (g) { inSlate[g.h] = g; inSlate[g.a] = g; });
    var fin = games.length && games.every(function (g) { return g.f; });
    var nd = daysBetween(today, D);
    var rel = nd === 0 ? 'tonight' : nd === 1 ? 'tomorrow' : nd > 1 ? 'in ' + nd + ' days' : 'past slate';
    var relDay = nd === 0 ? 'tonight' : nd === 1 ? 'tomorrow' : 'on ' + T.day(D, false);
    var age = m.sim_thru ? daysBetween(m.sim_thru, today) : null;

    /* ---------- slate players ---------- */
    var rows = [];
    T.POOL.forEach(function (p) {
      var g = inSlate[p.t]; if (!g) return;
      var j = -1, k; for (k = 0; k < p.games.length; k++) if (p.games[k].d === D) { j = k; break; }
      if (j < 0) return;
      var pg = p.games[j], pr = T.proj(p, pg.i), pp = pg.pp == null ? 1 : pg.pp;
      /* dx: with a forward run the Sim/g number is the forward mean, so the latest run's shape (quantiles, ridge) is re-centred on it */
      var dx = pr.src === 'fwd' && pr.fp != null ? pr.fp - p.fp : 0;
      rows.push({ p: p, pg: pg, pr: pr, pp: pp, fp: pr.fp, exp: pr.fp * pp, dx: dx, q: dx ? p.q.map(function (v) { return Math.round(v + dx); }) : p.q });
    });
    var lrows = rows.filter(function (r) { return r.pp >= 0.05; });

    /* ---------- header + honesty line ---------- */
    /* Cup knockout days with teams not set (meta.cup) are not in T.G: show them as a quiet, unclickable tab so the gap is explained */
    var cupDays = tabDays.length ? T.cupIn(today, tabDays[tabDays.length - 1]).filter(function (c) { return tabDays.indexOf(c.d) < 0; }) : [];
    var tabs = tabDays.concat(cupDays.map(function (c) { return c.d; })).sort().map(function (d) {
      var n = T.G.filter(function (g) { return g.d === d; }).length, dd = daysBetween(today, d), lab = dd === 0 ? 'Tonight' : dd === 1 ? 'Tomorrow' : T.day(d, false);
      var cup = cupDays.filter(function (c) { return c.d === d; })[0];
      if (cup) return [d, lab + '<span class="tn">Cup</span>', null, cup.l + ' ' + T.day(d, false) + ': ' + cup.n + ' games with teams not set yet, so they are in no slate or week count here. Candidates: Schedule.'];
      return [d, lab + '<span class="tn">' + n + '</span>', '#/HOME/' + d, false, n + ' game' + (n === 1 ? '' : 's') + ' on ' + T.day(d, false)];
    });
    /* stale sim (3+ days): say how old and how many games have been played that the projections have not seen */
    var since = m.sim_thru ? T.G.filter(function (g) { return g.d > m.sim_thru && (g.f || g.d < today); }).length : 0;
    var ageTxt = age != null && age >= 3 ? ', <span class="stale" data-tip="' + E('The latest sim run ends ' + T.day(m.sim_thru) + '; ' + since + ' game' + (since === 1 ? ' has' : 's have') + ' been played since (schedule dates before today, or final in the Desk) and are not in these projections.') + '">' + age + ' days old · ' + since + ' game' + (since === 1 ? '' : 's') + ' played since</span>' :
      age != null && age > 0 ? ', ' + age + ' day' + (age === 1 ? '' : 's') + ' old' : '';
    var basis = m.fwd ? 'Forward run <b>' + E(m.fwd.tag || m.fwd.run) + '</b> covers ' + m.fwd.games + ' upcoming games; everyone else uses the projection from the latest sim run (through ' + T.day(m.sim_thru) + ageTxt + ').' :
      'Projection from the latest sim run (through <b>' + T.day(m.sim_thru) + '</b>' + ageTxt + ') times P(plays); not a forward run for this slate.';
    var track = ' <span class="retro">RETRO</span> 2025-26: the sim beat ESPN on ESPN points (RMSE ' + T.fx(h.rmse_sim, 2) + ' vs ' + T.fx(h.rmse_espn, 2) + '), but <b>books beat the sim on points</b>.';
    var head = T.page({
      crumbs: ['Today'], title: 'Today',
      sub: '<span>' + E(T.day(D)) + '</span><span class="m">' + rel + ' · ' + (games.length ? games.length + ' game' + (games.length > 1 ? 's' : '') : 'no games') + (fin ? ' · final' : '') + '</span>' + T.asof(m.fwd ? 'fwd' : 'proj'),
      tabs: tabs, tab: D, base: '#/HOME'
    }) + '<p class="honest hm-note">' + basis + track + '</p>';

    /* ---------- 1. slate leaders ---------- */
    var lo = Infinity, hi = -Infinity;
    lrows.forEach(function (r) { lo = Math.min(lo, r.q[0]); hi = Math.max(hi, r.q[6], r.p.espn && r.p.espn.fp != null ? r.p.espn.fp : -Infinity); });
    lo = Math.max(-10, Math.floor((isFinite(lo) ? lo : 0) / 10) * 10); hi = Math.ceil((isFinite(hi) ? hi : 60) / 10) * 10; if (hi <= lo) hi = lo + 10;
    var byExp = lrows.slice().sort(function (a, b) { return b.exp - a.exp; }), top20 = byExp.slice(0, 20);
    var risky = top20.filter(function (r) { return r.pp < 0.85; }).length;
    var leadHead = byExp.length ? T.plink(byExp[0].p.id) + ' leads ' + relDay + ' at ' + f1(byExp[0].exp) + ' expected ESPN pts; ' +
      (risky ? risky + ' of the top ' + top20.length + ' are under 85% to play.' : 'all of the top ' + top20.length + ' are 85%+ to play.') :
      'No projected players on ' + T.day(D) + '.';
    var legend = UI.ridgeKey();
    /* market column only when the forward export carries it and a row on this slate has a ladder (else 20 blank cells) */
    var fw = m.fwd, mk = (fw && fw.market) || {};
    var hasMkt = !!(fw && fw.k && fw.k.indexOf('fpm') >= 0 && rows.some(function (r) { return r.pr && r.pr.nmk > 0 && r.pr.fpm != null; }));
    var anyFwd = rows.some(function (r) { return r.dx !== 0 || (r.pr && r.pr.src === 'fwd'); });
    var mkAsof = mk.at ? T.day(String(mk.at).slice(0, 10)) + (!isNaN(Date.parse(mk.at)) && String(mk.at).length > 10 ? ' ' + T.tipET(mk.at) + ' ET' : '') : 'the export (' + T.day(m.built) + ')';
    var GS = 'If he plays · sim, ESPN pts', GM = 'Market-adjusted';
    function mkv(r) { return r.pr && r.pr.nmk > 0 && r.pr.fpm != null ? r.pr.fpm : null; }
    function slateCols(o) {
      var c = [
        { k: 'n', l: 'Player', get: function (r) { return r.p.n; }, fmt: function (v, r) { return name(r.p, true); } },
        { k: 'g', l: 'Game', get: function (r) { return r.pg.opp; }, fmt: function (v, r) { return '<span class="opp"><i>' + (r.pg.home ? 'vs' : '@') + '</i>' + T.logo(r.pg.opp, '', '') + E(r.pg.opp) + (r.pg.b2b ? '<span class="b2" data-tip="Second night of a back-to-back">B2B</span>' : '') + '</span>'; } },
        { k: 'pp', l: 'Plays', num: true, g: 'Expected', tip: 'P(he plays this game): availability from the injury feed / roster model', fmt: function (v) { return Math.round(v * 100) + '%'; }, cls: function (v) { return v < 0.5 ? 'dn' : v < 0.85 ? 'lowp' : 'mu'; } },
        { k: 'exp', l: 'Exp', num: true, d: 1, g: 'Expected', cls: 'xp', tip: 'Expected ESPN points: per-game projection times P(plays)' },
        { k: 'fp', l: 'Sim/g', num: true, d: 1, g: GS, cls: 'mu', tip: 'ESPN points per game when he plays (sim' + (anyFwd ? ': the forward run for this game where it covers him, else his last 10 sim games' : ', last 10 sim games') + ')' },
        { k: 'bust', l: 'Bust', num: true, g: GS, tip: 'q10 of ESPN points if he plays (sorts by q10 × P(plays))' + (anyFwd ? '. Forward-run rows: the latest run\'s q10 moved with the forward mean' : ''), get: function (r) { return r.q[1] * r.pp; }, fmt: function (v, r) { return String(r.q[1]); }, cls: 'mu' },
        { k: 'dist', l: UI.ridgeAxis(lo, hi, RW), nosort: true, g: GS, w: RW + 20 + 'px',
          fmt: function (v, r) { return UI.ridge(r.p, { lo: lo, hi: hi, w: RW, h: RH, dx: r.dx }); },
          ctip: function (v, r) {
            var p = r.p, q = r.q, tg = T.TM[r.pg.opp], soft = tg ? tg.fpar : null;
            return p.n + ' · ' + p.pos + ' — if he plays: median ' + q[3] + ', q10 ' + q[1] + ', q90 ' + q[5] + ' (q05 ' + q[0] + ', q95 ' + q[6] + ') · min ' + T.fx(r.pr.min, 1) + ' (sd ' + T.fx(p.min[1], 1) + ') · P(plays) ' + T.pct(r.pp) +
              ' · P(40+) ' + T.pct(T.distP(p.fh, -20, 5, 40 - r.dx)) + ' · P(50+) ' + T.pct(T.distP(p.fh, -20, 5, 50 - r.dx)) + (p.dd != null ? ' · P(double-double) ' + T.pct(p.dd) : '') +
              (p.espn && p.espn.fp != null ? ' · ESPN season proj ' + T.fx(p.espn.fp, 1) : '') + (soft != null ? ' · ' + r.pg.opp + ' defence: opponents score ' + T.sg(soft * 100, 1) + '% vs league' : '') +
              (r.pr.src === 'fwd' ? ' · shape from the latest run, centred on the forward run (' + T.sg(r.dx, 1) + ')' : '');
          } },
        { k: 'boom', l: 'Boom', num: true, g: GS, tip: 'q90 of ESPN points if he plays (sorts by q90 × P(plays))' + (anyFwd ? '. Forward-run rows: the latest run\'s q90 moved with the forward mean' : ''), get: function (r) { return r.q[5] * r.pp; }, fmt: function (v, r) { return String(r.q[5]); } }
      ];
      if (hasMkt) c.push(
        { k: 'fpm', l: 'Mkt/g', num: true, g: GM, cls: 'mu', tip: 'Market-adjusted ESPN points per game: the forward run with Kalshi prop-ladder means for points, rebounds, assists and threes blended in at weight ' + (mk.w != null ? mk.w : 0.5) + ' (stl, blk, tov from the sim). Blank without a ladder; the small n/4 is how many of the four ladders exist. Source: Kalshi public prop ladders, as of ' + mkAsof + '.',
          get: mkv, fmt: function (v, r) { return v == null ? '' : T.fx(v, 1) + '<span class="mk4">' + (r.pr.nmk < 4 ? r.pr.nmk + '/4' : '') + '</span>'; } },
        { k: 'mks', l: 'Mkt' + T.MINUS + 'Sim', num: true, g: GM, tip: 'Market-adjusted minus the sim\'s forward number, ESPN points per game he plays; coloured only when the gap is 2 or more. Source: Kalshi public prop ladders, as of ' + mkAsof + ', against forward run ' + (fw.tag || fw.run || '') + '.',
          get: function (r) { var v = mkv(r); return v == null || r.pr.fp == null ? null : v - r.pr.fp; },
          fmt: function (v) { return v == null ? '' : T.sg(v, 1); }, cls: function (v) { return v != null && Math.abs(v) >= 2 ? T.cls(v) + ' b' : 'mu'; } });
      if (!o || o.espn !== false) c.push({ k: 'espn', l: 'ESPN', num: true, d: 1, g: 'ESPN', tip: 'ESPN season projection, points per game (feed ' + T.day(m.espn_asof) + ')', get: function (r) { return r.p.espn ? r.p.espn.fp : null; } });
      return c;
    }
    function leadTable() {
      return UI.table({
        cols: slateCols(), rows: lrows, sort: SORTKEY[SORT], asc: false, limit: 20, dense: true,
        href: function (r) { return '#/PLYR/' + r.p.id; }, empty: 'No projected players on this slate.'
      });
    }

    /* ---------- 0. my team (only with a roster saved in Matchup; T.myRoster is null for none or for MTCH's demo preset) ---------- */
    var mine = typeof T.myRoster === 'function' ? T.myRoster() : null, mySec = '', setLink = '';
    if (mine) {
      var onIds = {}; rows.forEach(function (r) { onIds[r.p.id] = r; });
      var myRows = mine.filter(function (p) { return onIds[p.id]; }).map(function (p) { return onIds[p.id]; }).sort(function (a, b) { return b.exp - a.exp; });
      var idle = mine.filter(function (p) { return !onIds[p.id]; }).sort(function (a, b) { return b.fp - a.fp; });
      var low = myRows.slice().sort(function (a, b) { return a.pp - b.pp; })[0], when = fin ? 'played ' + relDay : nd < 0 ? 'played ' + relDay : 'play ' + relDay;
      var myExp = myRows.reduce(function (s2, r) { return s2 + r.exp; }, 0);
      var myHead = myRows.length ? myRows.length + ' of your ' + mine.length + ' ' + when + ' for ' + f1(myExp) + ' expected ESPN pts; lowest play chance: ' + T.plink(low.p.id) + ' (' + Math.round(low.pp * 100) + '%).' :
        'None of your ' + mine.length + ' ' + when + '.';
      var nextOf = function (p) { var k2, g2; for (k2 = 0; k2 < p.games.length; k2++) { g2 = p.games[k2]; if (!g2.f && g2.d > D) return g2; } return null; };
      mySec = UI.section({
        label: 'My team ' + (nd === 0 ? 'tonight' : relDay) + ' <i>· ESPN points</i>', meta: T.asof(m.fwd ? 'fwd' : 'proj'), head: myHead,
        right: '<a class="my-ed" href="#/MTCH" data-tip="Your roster is side A of the saved Matchup">Edit in Matchup ›</a>',
        body: (myRows.length ? UI.table({ cols: slateCols({ espn: false }), rows: myRows, sort: 'exp', asc: false, dense: true, href: function (r) { return '#/PLYR/' + r.p.id; } }) : '') +
          (idle.length ? '<p class="my-idle"><span class="lb">Idle ' + (nd === 0 ? 'tonight' : relDay) + '</span>' + idle.map(function (p) {
            var g2 = nextOf(p); return T.plink(p.id, T.short(p.n)) + (g2 ? ' <span class="st">' + E(T.day(g2.d, false)) + '</span>' : '');
          }).join(' · ') + '</p>' : '')
      });
    } else setLink = '<p class="honest my-set"><a href="#/MTCH">Set your roster in Matchup</a> to see your team here.</p>';
    var sortSeg = UI.seg('sort', SORT, [['exp', 'Expected'], ['boom', 'Boom'], ['floor', 'Floor']], 'Sort leaders by');
    var leaders = UI.section({
      label: 'Slate leaders <i>· ESPN points</i>', meta: T.asof(m.fwd ? 'fwd' : 'proj'), right: sortSeg, head: leadHead,
      body: (lrows.length ? legend + '<div class="ldb">' + leadTable() + '</div>' : UI.empty('No players', 'No projected players on ' + E(T.day(D)) + '.')) + setLink
    });

    /* ---------- 2. games ---------- */
    var gHead, gBody;
    if (!games.length) { gHead = 'No games on ' + T.day(D) + '.'; gBody = ''; }
    else {
      var open = games.filter(function (g) { return !g.f && g.p != null; }).sort(function (a, b) { return Math.abs(a.p - 0.5) - Math.abs(b.p - 0.5); });
      if (fin) gHead = games.length + ' game' + (games.length > 1 ? 's' : '') + ', all final.';
      else if (open.length) {
        var c = open[0], fav = c.p >= 0.5 ? c.h : c.a;
        gHead = games.length + ' game' + (games.length > 1 ? 's' : '') + '; ' + (games.length > 1 ? 'closest ' : '') + c.a + ' @ ' + c.h + ', ' + fav + ' ' + Math.round(Math.max(c.p, 1 - c.p) * 100) + '%.';
      } else gHead = games.length + ' game' + (games.length > 1 ? 's' : '') + '; no Desk lines yet.';
      gBody = '<table class="grid dense gm"><tbody>' + games.map(function (g) {
        var ta = T.TM[g.a], th = T.TM[g.h], tot = ta && th && ta.pace && th.pace ? (ta.pace + th.pace) / 2 : null, pa, ph;
        if (g.f && g.sc) { pa = '<span class="pc' + (g.sc[1] > g.sc[0] ? ' f' : '') + '">' + g.sc[1] + '</span>'; ph = '<span class="pc' + (g.sc[0] > g.sc[1] ? ' f' : '') + '">' + g.sc[0] + '</span>'; }
        else if (g.p != null) { pa = '<span class="pc' + (g.p < 0.5 ? ' f' : '') + '">' + Math.round((1 - g.p) * 100) + '%</span>'; ph = '<span class="pc' + (g.p >= 0.5 ? ' f' : '') + '">' + Math.round(g.p * 100) + '%</span>'; }
        else { pa = ''; ph = '<span class="pc" data-tip="No Desk line yet">—</span>'; }
        return '<tr><td class="tt">' + (g.f ? 'final' : T.tipET(g.utc)) + '</td>' +
          '<td><span class="tm2">' + T.tlink(g.a) + '</span></td><td class="n">' + pa + '</td><td class="at">@</td><td><span class="tm2">' + T.tlink(g.h) + '</span></td><td class="n">' + ph + '</td>' +
          '<td class="tot" data-tip="' + E('Pace proxy: average of the two teams\' sim game totals over their last 10 sim games') + '">' + (tot ? 'pace ' + Math.round(tot) : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
    }
    var gamesSec = UI.section({ label: 'Games', meta: T.asof('desk') + ' · ' + T.asof('sched'), head: gHead, body: gBody });

    /* ---------- 3. injury minute shifts ---------- */
    function shiftRows() {
      var out = [], horizon = 3;
      T.POOL.forEach(function (p) {
        var inj = T.INJR[p.id]; if (!inj || !inj.gain || !inj.gain.length || !p.inj) return;
        var k, pg = null;
        for (k = 0; k < p.games.length; k++) { var g = p.games[k]; if (!g.f && g.d >= D && daysBetween(D, g.d) <= horizon) { pg = g; break; } }
        if (!pg) return;
        var pp = pg.pp == null ? 1 : pg.pp, risk = 1 - pp;
        if (risk < 0.12) return;
        var top = inj.gain.filter(function (x) { return x[2] >= 0.5; }).slice(0, 3);
        if (!top.length) return;
        out.push({ p: p, pg: pg, pp: pp, inj: inj, top: top, imp: p.fp * risk, onSlate: pg.d === D });
      });
      out.sort(function (a, b) { return (b.onSlate - a.onSlate) || (b.imp - a.imp); });
      var a = out.filter(function (x) { return x.onSlate; }).slice(0, 7), b = out.filter(function (x) { return !x.onSlate; }).slice(0, Math.max(3, 9 - a.length));
      return { a: a, b: b };
    }
    function shiftHtml(r) {
      var p = r.p, src = r.inj.src;
      return '<div class="ij" data-href="#/INJR/' + p.id + '"><div class="i1">' + T.logo(p.t, '', '') + T.plink(p.id) + T.stag(p) +
        '<span class="pp" data-tip="' + E('P(plays) for ' + p.t + ' vs ' + r.pg.opp + ' on ' + T.day(r.pg.d) + ', from the ' + (p.avsrc || 'default') + ' availability chain') + '">' + (r.onSlate ? '' : T.day(r.pg.d, false).slice(0, 3) + ' · ') + Math.round(r.pp * 100) + '% to play</span><span class="sp"></span>' +
        '<span class="src" data-tip="' + E(src === 'sim' ? 'Sim availability draws: teammates\' minutes and ESPN pts when he sat vs played in the sim\'s own joint draws (' + r.inj.n + ' sit draws)' : 'Share-redistribution estimate, not a sim run: his healthy minute share refilled to teammates in proportion to their own shares') + '">' + (src === 'sim' ? 'sim draws' : 'share est.') + '</span></div>' +
        '<div class="i2"><span class="lead">if he sits</span>' + r.top.map(function (x) {
          return '<span class="g">' + T.plink(x[0], T.short(T.pname(x[0]))) + ' <span class="up">' + T.sg(x[1], 1) + 'm ' + T.sg(x[2], 1) + '</span></span>';
        }).join('') + '</div></div>';
    }
    var sh = shiftRows(), iHead;
    if (sh.a.length) {
      var best = null; sh.a.forEach(function (r) { r.top.forEach(function (x) { if (!best || x[2] > best.x[2]) best = { x: x, r: r }; }); });
      iHead = sh.a.length + ' slate player' + (sh.a.length > 1 ? 's' : '') + ' may sit; ' + T.plink(best.x[0]) + ' gains most (' + T.sg(best.x[2], 1) + ' pts).';
    } else iHead = sh.b.length ? 'No notable absences on this slate; ' + sh.b.length + ' in the next 3 days.' : 'No notable injury absences on this slate or the next 3 days.';
    var injSec = UI.section({
      label: 'Injury minute shifts', meta: T.asof('inj') + ' · ' + T.asof('sim'), head: iHead,
      body: (sh.a.length ? '<div class="sub2">On ' + (nd === 0 ? 'tonight\'s' : 'this') + ' slate</div>' + sh.a.slice(0, 4).map(shiftHtml).join('') : '') +
        (sh.a.length > 4 ? UI.fold({ label: 'More on this slate', count: sh.a.length - 4, id: 'home-inj-more', body: sh.a.slice(4).map(shiftHtml).join('') }) : '') +
        (sh.b.length ? UI.fold({ label: 'Next 3 days', count: sh.b.length, id: 'home-inj-next', open: !sh.a.length, body: sh.b.map(shiftHtml).join('') }) : '') +
        '<p class="honest">Minutes and ESPN points per game a teammate gains if the player sits. <a href="#/INJR">All injuries ›</a></p>'
    });

    /* ---------- 4. sim vs ESPN ---------- */
    var dis = T.POOL.slice(0, 160).filter(function (p) { return p.espn && p.espn.fp >= 10; }).map(function (p) { return { p: p, d: p.fp - p.espn.fp }; }).sort(function (a, b) { return b.d - a.d; });
    var dsel = dis.slice(0, 6).concat(dis.slice(-6).reverse()), dlo = Infinity, dhi = -Infinity, DW = 200;
    dsel.forEach(function (x) { dlo = Math.min(dlo, x.p.fp, x.p.espn.fp); dhi = Math.max(dhi, x.p.fp, x.p.espn.fp); });
    dlo = Math.floor((isFinite(dlo) ? dlo : 0) / 10) * 10; dhi = Math.ceil((isFinite(dhi) ? dhi : 60) / 10) * 10; if (dhi <= dlo) dhi = dlo + 10;
    function disRow(x) {
      var p = x.p;
      return '<tr data-href="#/PLYR/' + p.id + '"><td>' + name(p) + '</td><td class="ch">' + dumbbell(p.fp, p.espn.fp, dlo, dhi, DW) + '</td>' +
        '<td class="n">' + T.fx(p.fp, 1) + '</td><td class="n mu">' + T.fx(p.espn.fp, 1) + '</td><td class="n b ' + T.cls(x.d) + '">' + T.sg(x.d, 1) + '</td><td class="n mu own" data-tip="ESPN ownership">' + (p.espn.own != null ? Math.round(p.espn.own) + '%' : T.DASH) + '</td></tr>';
    }
    var disSec = UI.section({
      label: 'Sim vs ESPN <i>· points per game</i>', meta: T.asof('proj') + ' · ' + T.asof('espn'),
      head: dis.length ? 'The sim is highest on ' + T.plink(dis[0].p.id) + ' (' + T.sg(dis[0].d, 1) + ' over ESPN) and lowest on ' + T.plink(dis[dis.length - 1].p.id) + ' (' + T.sg(dis[dis.length - 1].d, 1) + ').' : 'No ESPN projections to compare.',
      body: dis.length ? UI.legend([['Sim, ESPN pts per game played', 'var(--ac)'], ['ESPN season projection', 'var(--vio)']]) +
        '<div class="tw"><table class="grid dense dv"><thead><tr><th>Player</th><th>' + axis(dlo, dhi, DW, String, '') + '</th><th class="n" data-tip="Sim: ESPN points per game when he plays, mean of his last 10 sim games">Sim</th><th class="n" data-tip="ESPN season-long projection, points per game">ESPN</th><th class="n">Gap</th><th class="n own">Own</th></tr></thead><tbody>' +
        '<tr class="grp"><td colspan="6">Sim above ESPN</td></tr>' + dis.slice(0, 6).map(disRow).join('') +
        '<tr class="grp"><td colspan="6">Sim below ESPN</td></tr>' + dis.slice(-6).reverse().map(disRow).join('') + '</tbody></table></div>' +
        '<p class="honest">Sim = ESPN pts per game played from the latest sim run (through ' + T.day(m.sim_thru) + ', last 10 sim games); ESPN = its season projection (feed ' + T.day(m.espn_asof) + '). Different windows, so part of each gap is recent role change. <span class="retro">RETRO</span> 2025-26: sim RMSE ' + T.fx(h.rmse_sim, 2) + ' vs ESPN ' + T.fx(h.rmse_espn, 2) + ' on ESPN pts, but <b>books beat the sim on points</b> (MSE ' + (bk[0] != null ? bk[0].toFixed(1) : T.DASH) + ' vs ' + (bk[1] != null ? bk[1].toFixed(1) : T.DASH) + ').</p>' : ''
    });

    /* ---------- 5. biggest moves ---------- */
    var mv = T.POOL.slice(0, 200).filter(function (p) { return p.mv && p.mv.fp != null; }).sort(function (a, b) { return b.mv.fp - a.mv.fp; });
    var maxm = Math.max(0.5, mv.length ? Math.max(Math.abs(mv[0].mv.fp), Math.abs(mv[mv.length - 1].mv.fp)) : 1), AW = 150;
    maxm = Math.ceil(maxm * 2) / 2;
    var sinceWord = /previous export/.test(m.moves_basis || '') ? 'since the last export' : 'over the last 10 games';
    function mvRow(p) {
      var was = p.fp - p.mv.fp;
      return '<tr data-href="#/PLYR/' + p.id + '" data-tip="' + E('ESPN-points rank change ' + (p.mv.rk ? (p.mv.rk > 0 ? '+' : '') + p.mv.rk : '0') + ' (+ = up)') + '"><td>' + name(p) + '</td>' +
        '<td class="n wnc"><span class="wn">' + T.fx(was, 1) + ' → <b>' + T.fx(p.fp, 1) + '</b></span></td><td class="ch">' + arrow(p.mv.fp, maxm, AW) + '</td><td class="n b ' + T.cls(p.mv.fp) + '">' + T.sg(p.mv.fp, 1) + '</td></tr>';
    }
    var risers = mv.filter(function (p) { return p.mv.fp > 0; }).slice(0, 8), fallers = mv.filter(function (p) { return p.mv.fp < 0; }).slice(-8).reverse();
    var mvHead = mv.length ? (risers.length ? T.plink(risers[0].id) + ' rose most (' + T.sg(risers[0].mv.fp, 1) + ' pts/g)' : 'No risers') + '; ' + (fallers.length ? T.plink(fallers[0].id) + ' fell most (' + T.sg(fallers[0].mv.fp, 1) + ')' : 'no fallers') + ' ' + sinceWord + '.' : 'No projection moves to show.';
    var mvSec = UI.section({
      label: 'Biggest moves <i>· projected ESPN pts per game</i>', meta: T.asof('moves'), head: mvHead,
      body: mv.length ? '<div class="tw"><table class="grid dense mvr"><thead><tr><th>Player</th><th class="n wnc">Was → now</th><th>' + axis(-maxm, maxm, AW, function (v) { return v === 0 ? '0' : T.sg(v, maxm < 2 ? 1 : 0); }, '', [-maxm, 0, maxm]) + '</th><th class="n">Δ</th></tr></thead><tbody>' +
        '<tr class="grp"><td colspan="4">Risers</td></tr>' + risers.map(mvRow).join('') +
        '<tr class="grp"><td colspan="4">Fallers</td></tr>' + fallers.map(mvRow).join('') + '</tbody></table></div>' +
        '<p class="honest">Arrow = change in projected ESPN pts per game played, now vs ' + E(m.moves_basis).replace(/(\d{4}-\d{2}-\d{2})(T[\d:]+Z)?/g, function (x, d) { return T.day(d); }) + ', on one shared scale.</p>' : ''
    });

    /* ---------- method fold (the old honesty strip) ---------- */
    var method = UI.fold({
      label: 'Method and track record', id: 'home-method', meta: T.asof('calb'),
      body: '<dl class="meth">' +
        '<dt>Projection basis</dt><dd>' + (m.fwd ? 'Forward run <b>' + E(m.fwd.tag || m.fwd.run) + '</b> covers ' + m.fwd.games + ' upcoming games; players outside it use the latest run.' : 'From the <b>latest sim run</b>, games through <b>' + T.day(m.sim_thru) + '</b>: each player\'s last 10 sim games, times availability. <b>Not a forward run</b> for this slate.') + ' ' + T.asof(m.fwd ? 'fwd' : 'proj') + '</dd>' +
        '<dt>Sim data through</dt><dd><span class="v">' + T.day(m.sim_thru) + '</span>' + (age != null && age >= 0 ? age + ' day' + (age === 1 ? '' : 's') + ' before ' + T.day(today) : '') + '</dd>' +
        '<dt>RMSE sim vs ESPN <span class="retro">RETRO</span></dt><dd><span class="v">' + T.fx(h.rmse_sim, 2) + ' vs ' + T.fx(h.rmse_espn, 2) + '</span>ESPN points per game, ' + E(h.season || '2025-26') + ', retrodictive (lower is better).</dd>' +
        '<dt>80% interval cover <span class="retro">RETRO</span></dt><dd><span class="v">' + T.pct(h.cov80, 0) + '</span>share of games inside the sim\'s 10th–90th percentile band (target 80%).</dd>' +
        '<dt>Books vs sim, points <span class="retro">RETRO</span></dt><dd><span class="v">' + (bk.length ? bk[0].toFixed(1) + ' vs ' + bk[1].toFixed(1) : T.DASH) + '</span>mean squared error of closing sportsbook points props vs the sim, games through ' + T.day(m.books_thru) + ': <b>books beat the sim on points</b>. ' + T.asof('books') + '</dd>' +
        '<dt>Distribution</dt><dd>Each ridge is the sim\'s histogram of ESPN points in games he plays (5-point bins); bust = q10, boom = q90. Where a forward run covers the game the shape comes from the latest run, centred on the forward run. Expected = per-game projection × P(plays).</dd></dl>'
    });

    root.innerHTML = head + '<div class="hm-a"><div>' + mySec + leaders + '</div><div>' + gamesSec + injSec + '</div></div>' +
      '<div class="hm-b"><div>' + disSec + '</div><div>' + mvSec + '</div></div>' + method;

    var ld = root.querySelector('.ldb');
    function onClick(e) {
      var b = e.target.closest('[data-seg="sort"] button');
      if (b && root.contains(b) && ld) {
        SORT = b.dataset.v;
        b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        ld.innerHTML = leadTable();
      }
    }
    root.addEventListener('click', onClick);
    return function () { root.removeEventListener('click', onClick); };
  }

  T.view('HOME', {
    name: 'Today', desc: 'Tonight\'s slate: projection leaders with boom/bust distributions, injury minute shifts, sim vs ESPN, moves',
    render: render
  });
})();
