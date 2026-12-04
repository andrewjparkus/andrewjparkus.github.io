/* HOME — the day's slate as a fantasy monitor (VIEWS-A).
   Sub-tabs 1-6 = the next game days (keys 1-6 switch day). Panels: slate games, projected ESPN-points leaders with
   boom/bust range bars, injury-driven minute shifts (links to INJR), sim vs ESPN disagreements, biggest moves,
   and an honesty strip. Projections are the latest sim run through meta.sim_thru, not a forward run (unless meta.fwd). */
(function () {
  'use strict';
  var CSS = [
    '.v-HOME .hm { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }',
    '.v-HOME .vh { margin-bottom: 0; }',
    '.v-HOME .tabs { margin-bottom: 0; flex: none; }',
    '.v-HOME .tabs button { font-family: var(--mono); font-size: 10.5px; letter-spacing: .04em; text-transform: uppercase; }',
    '.v-HOME .tabs button .tn { color: var(--ac); margin-left: 6px; }',
    /* honesty strip */
    '.v-HOME .hs { display: grid; grid-template-columns: minmax(0, 2.1fr) repeat(4, minmax(0, 1fr)); border: 1px solid var(--ln); background: var(--pn); flex: none; }',
    '.v-HOME .hs > div { padding: 6px 11px 7px; border-left: 1px solid var(--ln); min-width: 0; }',
    '.v-HOME .hs > div:first-child { border-left: 0; border-left: 2px solid var(--ac); }',
    '.v-HOME .hs .lab { display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; }',
    '.v-HOME .hs .v { font: 600 14px/19px var(--mono); letter-spacing: -.01em; white-space: nowrap; margin-top: 1px; }',
    '.v-HOME .hs .v small { font: 500 10.5px var(--mono); color: var(--mu); letter-spacing: 0; margin-left: 5px; }',
    '.v-HOME .hs .t { font: 11px/1.4 var(--mono); color: var(--tx2); margin-top: 1px; }',
    '.v-HOME .hs .t b { color: var(--tx); font-weight: 600; }',
    /* columns */
    '.v-HOME .cols { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(300px, .7fr) minmax(580px, 1.5fr) minmax(370px, .95fr); gap: 8px; }',
    '.v-HOME .col { display: flex; flex-direction: column; gap: 8px; min-height: 0; min-width: 0; }',
    '.v-HOME .col > .pn { min-height: 0; }',
    '.v-HOME .fill { flex: 1 1 0; }',
    '.v-HOME .fill > .pb { flex: 1 1 0; }',
    '.v-HOME .nf { flex: none; }',
    '.v-HOME .pn > header .r b { color: var(--tx2); font-weight: 500; }',
    '.v-HOME .pn > header .r { display: flex; align-items: center; gap: 8px; }',
    '.v-HOME [data-href] { cursor: pointer; }',
    '.v-HOME table.grid td.l { padding-left: 10px; }',
    '.v-HOME table.grid th { padding: 5px 7px; }',
    '.v-HOME table.grid td { padding: 2px 7px; height: 25px; }',
    '.v-HOME table.grid td.n { text-align: right; }',
    '.v-HOME .rk { color: var(--dim); font: 10.5px var(--mono); width: 22px; text-align: right; }',
    '.v-HOME .nm { display: flex; align-items: center; gap: 6px; font-weight: 500; overflow: hidden; }',
    '.v-HOME .nm a { overflow: hidden; text-overflow: ellipsis; }',
    '.v-HOME .nm .ps { font: 10px var(--mono); color: var(--mu); }',
    '.v-HOME .nm .tag { font-size: 8.5px; line-height: 14px; padding: 0 4px; }',
    '.v-HOME .opp { display: inline-flex; align-items: center; gap: 4px; font: 11px var(--mono); color: var(--tx2); }',
    '.v-HOME .opp i { font-style: normal; color: var(--mu); }',
    '.v-HOME .b2 { font: 600 8px/12px var(--mono); color: var(--sun); border: 1px solid #ecc77155; padding: 0 3px; margin-left: 3px; letter-spacing: .04em; }',
    '.v-HOME .rb { display: inline-flex; align-items: center; gap: 5px; }',
    '.v-HOME .rb span { font: 10.5px var(--mono); width: 22px; }',
    '.v-HOME .rb span:first-child { text-align: right; color: var(--mu); }',
    '.v-HOME .rb span:last-child { color: var(--tx2); }',
    '.v-HOME .xp { font-weight: 600; color: var(--ac); }',
    '.v-HOME .lg3 { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; padding: 6px 10px; border-bottom: 1px solid var(--ln); font: 10px var(--mono); color: var(--mu); }',
    '.v-HOME .lg3 svg { vertical-align: middle; margin-right: 5px; }',
    '.v-HOME .lg3 .vv { color: var(--vio); }',
    /* games */
    '.v-HOME .gm td { height: 34px; }',
    '.v-HOME .gm .tt { color: var(--mu); font: 11px var(--mono); }',
    '.v-HOME .gm .tm2 { display: inline-flex; align-items: center; gap: 6px; font: 600 12px var(--mono); }',
    '.v-HOME .gm .at { color: var(--dim); font: 10px var(--mono); }',
    '.v-HOME .gm .pw { width: 78px; }',
    '.v-HOME .gm .pw .pbar { height: 5px; }',
    '.v-HOME .gm .pt { font: 10.5px var(--mono); color: var(--tx2); margin-top: 2px; display: flex; justify-content: space-between; }',
    '.v-HOME .gm .pt .f { color: var(--tx); font-weight: 600; }',
    '.v-HOME .gm .tot { font: 10.5px var(--mono); color: var(--mu); text-align: right; }',
    '.v-HOME .gm .fin { color: var(--tx); font-weight: 600; }',
    /* injuries */
    '.v-HOME .ij { padding: 7px 10px 8px; border-bottom: 1px solid var(--ln); }',
    '.v-HOME .ij:hover { background: var(--pn2); }',
    '.v-HOME .ij .h1 { display: flex; align-items: center; gap: 7px; font-weight: 500; }',
    '.v-HOME .ij .h1 .sp { flex: 1; }',
    '.v-HOME .ij .h1 .pp { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-HOME .ij .h1 .src { font: 600 8.5px/13px var(--mono); letter-spacing: .06em; padding: 0 4px; border: 1px solid var(--ln2); color: var(--mu); cursor: help; }',
    '.v-HOME .ij .h1 .go { font: 600 9.5px var(--mono); letter-spacing: .06em; color: var(--ac); }',
    '.v-HOME .ij .gs { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-top: 4px; padding-left: 2px; font: 11px var(--mono); }',
    '.v-HOME .ij .gs .g { white-space: nowrap; color: var(--tx2); }',
    '.v-HOME .ij .gs .g b { font-weight: 500; color: var(--tx); }',
    '.v-HOME .ij .gs .lead { color: var(--mu); font-size: 10px; }',
    '.v-HOME .grp { font: 600 9.5px/22px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ac); background: var(--bg); padding: 0 10px; border-bottom: 1px solid var(--ln); }',
    /* sim vs espn */
    '.v-HOME .dv td { height: 23px; }',
    '.v-HOME .dv .sm2 { color: var(--ac); }',
    '.v-HOME .dv .es { color: var(--vio); }',
    '.v-HOME .dv td.g { text-align: left; font: 600 9.5px/18px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); background: var(--bg); }',
    '.v-HOME .dv .db { width: 60px; }',
    '.v-HOME .note2 { font: 10.5px/1.45 var(--mono); color: var(--mu); padding: 6px 10px 7px; border-top: 1px solid var(--ln); }',
    '.v-HOME .note2 b { color: var(--tx2); font-weight: 600; }',
    '.v-HOME .mvr td { height: 23px; }',
    '.v-HOME .mvr { table-layout: fixed; width: 100%; }',
    '.v-HOME .mvr th:nth-child(2), .v-HOME .mvr th:nth-child(3) { width: 42px; } .v-HOME .mvr th:nth-child(4) { width: 48px; } .v-HOME .mvr th:nth-child(5) { width: 66px; }',
    '.v-HOME .mvr .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '.v-HOME .empty2 { padding: 22px 14px; text-align: center; color: var(--dim); font: 11px var(--mono); }',
    /* narrow: stack (viewport or pane) */
    '@media (max-width: 1300px) {',
    '  .v-HOME .hm { height: auto; }',
    '  .v-HOME .cols { display: flex; flex-direction: column; }',
    '  .v-HOME .col { display: contents; }',
    '  .v-HOME .col > .pn { order: 3; }', '  .v-HOME .col > .nf { order: 1; }', '  .v-HOME .col > .ldp { order: 2; }', '  .v-HOME .col > .dvp { order: 4; }', '  .v-HOME .col > .mvp { order: 5; }',
    '  .v-HOME .fill { flex: none; }',
    '  .v-HOME .fill > .pb { flex: none; max-height: 560px; }',
    '  .v-HOME .hs { grid-template-columns: repeat(4, minmax(0, 1fr)); }',
    '  .v-HOME .hs > div:first-child { grid-column: 1 / -1; border-bottom: 1px solid var(--ln); }',
    '}',
    '@container pane (max-width: 900px) {',
    '  .v-HOME .hm { height: auto; }',
    '  .v-HOME .cols { display: flex; flex-direction: column; }',
    '  .v-HOME .col { display: contents; }',
    '  .v-HOME .col > .pn { order: 3; }', '  .v-HOME .col > .nf { order: 1; }', '  .v-HOME .col > .ldp { order: 2; }', '  .v-HOME .col > .dvp { order: 4; }', '  .v-HOME .col > .mvp { order: 5; }',
    '  .v-HOME .fill { flex: none; }',
    '  .v-HOME .fill > .pb { flex: none; max-height: 440px; }',
    '  .v-HOME .hs { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
    '  .v-HOME .hs > div:first-child { grid-column: 1 / -1; border-bottom: 1px solid var(--ln); }',
    '  .v-HOME .hs > div:nth-child(3), .v-HOME .hs > div:nth-child(5) { border-left: 0; }',
    '  .v-HOME .hs > div { border-top: 1px solid var(--ln); }',
    '  .v-HOME .hs > div:first-child { border-top: 0; }',
    '  .v-HOME .tabs { overflow-x: auto; }',
    '  .v-HOME .tabs button { white-space: nowrap; padding: 5px 8px 6px; }',
    '}'
  ].join('\n');

  function css() { if (!document.getElementById('css-HOME')) { var s = document.createElement('style'); s.id = 'css-HOME'; s.textContent = CSS; document.head.appendChild(s); } }
  var E = function (s) { return T.esc(s); };
  var fixes = function (v) { return T.fx(v, 1); };
  function dayLab(d) { return T.day(d, false).toUpperCase(); }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }

  var SORTS = { exp: function (r) { return r.exp; }, boom: function (r) { return r.p.q[5] * r.pp; }, floor: function (r) { return r.p.q[1] * r.pp; } };
  var SORT = 'exp';

  function render(root, args, ctx) {
    css();
    var m = T.meta, today = T.today();
    var allDays = []; T.G.forEach(function (g) { if (allDays.indexOf(g.d) < 0) allDays.push(g.d); }); allDays.sort();
    var D = args[0] && /^\d{4}-\d\d-\d\d$/.test(args[0]) ? args[0] : (T.nextSlate() || today);
    var games = T.slateDay(D).slice().sort(function (a, b) { return a.utc < b.utc ? -1 : a.utc > b.utc ? 1 : 0; });
    var tabDays = allDays.filter(function (d) { return d >= today; }).slice(0, 6);
    if (tabDays.indexOf(D) < 0) { tabDays.unshift(D); tabDays = tabDays.slice(0, 7); }
    var inSlate = {}; games.forEach(function (g) { inSlate[g.h] = g; inSlate[g.a] = g; });

    /* ---------- slate players ---------- */
    var rows = [];
    T.POOL.forEach(function (p) {
      var g = inSlate[p.t]; if (!g) return;
      var j = -1, k; for (k = 0; k < p.games.length; k++) if (p.games[k].d === D) { j = k; break; }
      if (j < 0) return;
      var pg = p.games[j], pr = T.proj(p, pg.i), pp = pg.pp == null ? 1 : pg.pp;
      rows.push({ p: p, pg: pg, pr: pr, pp: pp, fp: pr.fp, exp: pr.fp * pp });
    });
    var fin = games.length && games.every(function (g) { return g.f; });

    /* ---------- head, tabs, honesty strip ---------- */
    var rel = D === today ? 'tonight' : D > today ? (daysBetween(today, D) === 1 ? 'tomorrow' : 'next slate') : 'past slate';
    var tabs = T.tabs(tabDays.map(function (d) { var n = T.G.filter(function (g) { return g.d === d; }).length; return [d, dayLab(d) + '<span class="tn">' + n + '</span>']; }), D, 'day');
    var h = m.head || {}, age = m.sim_thru ? daysBetween(m.sim_thru, today) : null;
    var bk = h.books_pts_mse || [];
    var strip = '<div class="hs">' +
      '<div><div class="lab">Projection basis ' + T.asof(m.fwd ? 'fwd' : 'proj') + '</div><div class="t">' +
      (m.fwd ? 'Forward run <b>' + E(m.fwd.tag || m.fwd.run) + '</b> covers ' + m.fwd.games + ' upcoming games; players outside it use the latest run.' :
        'From the <b>latest sim run</b>, games through <b>' + T.day(m.sim_thru) + '</b>: each player\'s last 10 sim games, times availability. <b>Not a forward run</b> for this slate.') + '</div></div>' +
      '<div><div class="lab">Sim data through</div><div class="v">' + T.day(m.sim_thru, false).toUpperCase() + '<small>' + (age != null && age >= 0 ? age + 'd old' : '') + '</small></div></div>' +
      '<div><div class="lab">RMSE sim vs ESPN <span class="retro">RETRO</span></div><div class="v"><span class="ac">' + T.fx(h.rmse_sim, 2) + '</span><small>vs</small><span class="vio">' + T.fx(h.rmse_espn, 2) + '</span></div></div>' +
      '<div><div class="lab">80% interval cover <span class="retro">RETRO</span></div><div class="v">' + T.pct(h.cov80, 0) + '<small>target 80%</small></div></div>' +
      '<div><div class="lab">Books vs sim, points <span class="retro">RETRO</span></div><div class="v" data-tip="' + E('Mean squared error of closing sportsbook points props vs the sim on games through ' + (m.books_thru || '') + ': lower is better. Books beat the sim on points.') + '">' + (bk.length ? '<span class="sun">' + bk[0].toFixed(1) + '</span><small>&lt;</small>' + bk[1].toFixed(1) : T.DASH) + '<small>books win</small></div></div></div>';

    /* ---------- slate games ---------- */
    var gamesHtml;
    if (!games.length) gamesHtml = '<div class="empty2">No games on ' + T.day(D) + '.</div>';
    else gamesHtml = '<table class="grid dense gm"><tbody>' + games.map(function (g) {
      var ta = T.TM[g.a], th = T.TM[g.h], tot = ta && th && ta.pace && th.pace ? (ta.pace + th.pace) / 2 : null;
      var pw = g.p, mid;
      if (g.f && g.sc) mid = '<div class="pt"><span class="fin">' + g.sc[1] + '</span><span class="dim">FINAL</span><span class="fin">' + g.sc[0] + '</span></div>';
      else if (pw != null) mid = T.pbar(1 - pw, g.a, g.h) + '<div class="pt"><span class="' + (pw < 0.5 ? 'f' : '') + '">' + Math.round((1 - pw) * 100) + '</span><span class="' + (pw >= 0.5 ? 'f' : '') + '">' + Math.round(pw * 100) + '</span></div>';
      else mid = '<span class="dim sm">no Desk line yet</span>';
      return '<tr><td class="l tt">' + (g.f ? '' : T.tipET(g.utc)) + '</td>' +
        '<td><span class="tm2">' + T.tlink(g.a) + '</span></td><td class="at">@</td><td><span class="tm2">' + T.tlink(g.h) + '</span></td>' +
        '<td class="pw">' + mid + '</td>' +
        '<td class="tot" data-tip="' + E('Average of the two teams\' sim game totals over their last 10 sim games (a pace proxy)') + '">' + (tot ? 'tot ' + Math.round(tot) : '') + '</td></tr>';
    }).join('') + '</tbody></table>';
    var slateRight = T.asof('desk') + ' ' + T.asof('sched');

    /* ---------- leaders ---------- */
    function leadersBody() {
      var key = SORTS[SORT], list = rows.filter(function (r) { return r.pp >= 0.05; }).sort(function (a, b) { return key(b) - key(a); }).slice(0, 20);
      if (!list.length) return '<div class="empty2">No projected players on this slate.</div>';
      var lo = Infinity, hi = -Infinity;
      list.forEach(function (r) { lo = Math.min(lo, r.p.q[0], r.p.espn ? r.p.espn.fp : 99); hi = Math.max(hi, r.p.q[6], r.p.espn ? r.p.espn.fp : 0); });
      lo = Math.floor(lo / 5) * 5; hi = Math.ceil(hi / 5) * 5;
      var legend = '<div class="lg3"><span><svg width="46" height="12"><line x1="2" x2="44" y1="6" y2="6" stroke="var(--ac)" stroke-opacity=".35"/><line x1="9" x2="38" y1="6" y2="6" stroke="var(--ac)" stroke-opacity=".7" stroke-width="2"/><rect x="16" y="2.5" width="14" height="7" fill="var(--ac)" fill-opacity=".35" stroke="var(--ac)" stroke-width=".8"/><line x1="23" x2="23" y1="1.5" y2="10.5" stroke="var(--tx)" stroke-width="1.5"/></svg>q05 · q10 · IQR · median · q90 · q95 of ESPN pts if he plays</span>' +
        '<span class="vv"><svg width="10" height="12"><line x1="5" x2="5" y1="0" y2="12" stroke="var(--vio)" stroke-dasharray="2 1.5"/></svg>ESPN season proj</span><span>axis ' + lo + '–' + hi + '</span></div>';
      var body = list.map(function (r, i) {
        var p = r.p, q = p.q, pg = r.pg, tg = T.TM[pg.opp], soft = tg ? tg.fpar : null;
        var tip = '<b>' + E(p.n) + '</b> · ' + E(p.pos) + '<br>min ' + T.fx(r.pr.min, 1) + ' (sd ' + T.fx(p.min[1], 1) + ') · P(plays) ' + T.pct(r.pp) + '<br>if he plays: median ' + q[3] + ', q10 ' + q[1] + ', q90 ' + q[5] + '<br>P(40+) ' + T.pct(T.distP(p.fh, -20, 5, 40)) + ' · P(50+) ' + T.pct(T.distP(p.fh, -20, 5, 50)) + (p.dd != null ? '<br>P(double-double) ' + T.pct(p.dd) : '') + (soft != null ? '<br>' + pg.opp + ' defence: opponents score ' + T.sg(soft * 100, 1) + '% vs league' : '');
        return '<tr data-href="#/PLYR/' + p.id + '" data-tip="' + E(tip) + '"><td class="l rk">' + (i + 1) + '</td>' +
          '<td><div class="nm">' + T.logo(p.t) + '<a href="#/PLYR/' + p.id + '">' + E(p.n) + '</a><span class="ps">' + E(p.pos) + '</span>' + T.stag(p) + '</div></td>' +
          '<td><span class="opp"><i>' + (pg.home ? 'vs' : '@') + '</i>' + T.logo(pg.opp) + pg.opp + (pg.b2b ? '<span class="b2" data-tip="Second night of a back-to-back">B2B</span>' : '') + '</span></td>' +
          '<td class="n ' + (r.pp < 0.85 ? 'sun' : 'mu') + '">' + Math.round(r.pp * 100) + '%</td>' +
          '<td class="n xp">' + T.fx(r.exp, 1) + '</td>' +
          '<td class="n mu">' + T.fx(r.fp, 1) + '</td>' +
          '<td class="n"><span class="rb"><span>' + q[1] + '</span>' + T.qbar(q, { lo: lo, hi: hi, w: 96, h: 14, mark: p.espn ? p.espn.fp : null }) + '<span>' + q[5] + '</span></span></td>' +
          '<td class="n vio">' + (p.espn ? T.fx(p.espn.fp, 1) : T.DASH) + '</td></tr>';
      }).join('');
      return legend + '<table class="grid dense"><thead><tr><th></th><th>Player</th><th>Game</th><th class="n" data-tip="P(he plays this game): availability from the injury feed / roster model">Plays</th><th class="n on" data-tip="Expected ESPN points: projection times P(plays)">Exp</th><th class="n" data-tip="ESPN points per game when he plays (sim, last 10 sim games)">Sim/g</th><th class="n" style="text-align:center" data-tip="bust = q10, boom = q90">Bust · range · boom</th><th class="n vio" data-tip="ESPN season projection, points per game">ESPN</th></tr></thead><tbody>' + body + '</tbody></table>';
    }
    var sortSeg = T.seg('sort', SORT, [['exp', 'EXP'], ['boom', 'BOOM'], ['floor', 'FLOOR']]);

    /* ---------- injury minute shifts ---------- */
    function shiftRows() {
      var out = [], seen = {}, horizon = 3;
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
      var p = r.p, src = r.inj.src, st = T.status(p);
      return '<div class="ij" data-href="#/INJR/' + p.id + '"><div class="h1">' + T.logo(p.t) + '<a href="#/PLYR/' + p.id + '">' + E(p.n) + '</a>' + T.stag(p) +
        '<span class="pp" data-tip="' + E('P(plays) in ' + p.t + ' vs ' + r.pg.opp + ' on ' + T.day(r.pg.d) + ', from the ' + (p.avsrc || 'default') + ' availability chain') + '">' + (r.onSlate ? '' : T.day(r.pg.d, false).slice(0, 3) + ' · ') + Math.round(r.pp * 100) + '% plays</span><span class="sp"></span>' +
        '<span class="src" data-tip="' + E(src === 'sim' ? 'Sim availability draws: teammates\' minutes and ESPN pts when he sat vs played in the sim\'s own joint draws (' + r.inj.n + ' sit draws)' : 'Share-redistribution estimate, not a sim run: his healthy minute share refilled to teammates in proportion to their own shares') + '">' + (src === 'sim' ? 'SIM DRAWS' : 'SHARE EST') + '</span><span class="go">INJR →</span></div>' +
        '<div class="gs"><span class="lead">if he sits</span>' + r.top.map(function (x) {
          return '<span class="g">' + T.plink(x[0], T.short(T.pname(x[0]))) + ' <span class="up">' + T.sg(x[1], 1) + 'm</span> <span class="up">' + T.sg(x[2], 1) + '</span></span>';
        }).join('') + '</div></div>';
    }
    var sh = shiftRows();
    var shiftBody = (sh.a.length ? '<div class="grp">on ' + (D === today ? 'tonight\'s' : 'this') + ' slate</div>' + sh.a.map(shiftHtml).join('') : '<div class="empty2">No notable injury absences on this slate.</div>') +
      (sh.b.length ? '<div class="grp">next 3 days</div>' + sh.b.map(shiftHtml).join('') : '');

    /* ---------- sim vs ESPN ---------- */
    var dis = T.POOL.slice(0, 160).filter(function (p) { return p.espn && p.espn.fp >= 10; }).map(function (p) { return { p: p, d: p.fp - p.espn.fp }; }).sort(function (a, b) { return b.d - a.d; });
    var maxd = Math.max(1, Math.abs(dis[0] ? dis[0].d : 1), Math.abs(dis.length ? dis[dis.length - 1].d : 1));
    function disRow(x) {
      var p = x.p;
      return '<tr data-href="#/PLYR/' + p.id + '"><td class="l"><div class="nm">' + T.logo(p.t) + '<a href="#/PLYR/' + p.id + '">' + E(p.n) + '</a>' + T.stag(p) + '</div></td>' +
        '<td class="n sm2">' + T.fx(p.fp, 1) + '</td><td class="n es">' + T.fx(p.espn.fp, 1) + '</td><td class="n ' + T.cls(x.d) + '">' + T.sg(x.d, 1) + '</td><td class="n">' + T.dbar(x.d, maxd, 60) + '</td><td class="n mu" data-tip="ESPN ownership">' + (p.espn.own != null ? Math.round(p.espn.own) + '%' : T.DASH) + '</td></tr>';
    }
    var disBody = '<table class="grid dense dv"><thead><tr><th>Player</th><th class="n sm2" data-tip="Sim: ESPN points per game when he plays, mean of his last 10 sim games">Sim/g</th><th class="n es" data-tip="ESPN season-long projection, points per game">ESPN szn</th><th class="n">Δ</th><th class="n"></th><th class="n">Own</th></tr></thead><tbody>' +
      '<tr><td colspan="6" class="g">sim above ESPN</td></tr>' + dis.slice(0, 6).map(disRow).join('') +
      '<tr><td colspan="6" class="g">sim below ESPN</td></tr>' + dis.slice(-6).reverse().map(disRow).join('') + '</tbody></table>' +
      '<div class="note2"><b>Sim/g</b> = ESPN pts per game played from the latest sim run (through ' + T.day(m.sim_thru) + ', last 10 sim games). <b>ESPN szn</b> = ESPN\'s season projection per game (feed ' + T.day(m.espn_asof) + '). Different windows, so part of each gap is recent role change. <span class="retro">RETRO</span> 2025-26: sim RMSE ' + T.fx(h.rmse_sim, 2) + ' vs ESPN ' + T.fx(h.rmse_espn, 2) + ' on ESPN pts, but <b>books beat the sim on points</b> (MSE ' + (bk[0] != null ? bk[0].toFixed(1) : T.DASH) + ' vs ' + (bk[1] != null ? bk[1].toFixed(1) : T.DASH) + ').</div>';

    /* ---------- moves ---------- */
    var mv = T.POOL.slice(0, 200).filter(function (p) { return p.mv && p.mv.fp != null; }).sort(function (a, b) { return b.mv.fp - a.mv.fp; });
    var maxm = Math.max(0.5, mv.length ? Math.max(Math.abs(mv[0].mv.fp), Math.abs(mv[mv.length - 1].mv.fp)) : 1);
    function mvRow(p) {
      var gl = (p.gl || []).map(function (g) { return g[4]; });
      return '<tr data-href="#/PLYR/' + p.id + '" data-tip="' + E('ESPN-points rank change ' + (p.mv.rk ? (p.mv.rk > 0 ? '+' : '') + p.mv.rk : '0') + ' (+ = up)') + '"><td class="l"><div class="nm">' + T.logo(p.t) + '<a href="#/PLYR/' + p.id + '">' + E(p.n) + '</a>' + T.stag(p) + '</div></td>' +
        '<td class="n">' + T.fx(p.fp, 1) + '</td><td class="n ' + T.cls(p.mv.fp) + '">' + T.sg(p.mv.fp, 1) + '</td><td class="n">' + T.dbar(p.mv.fp, maxm, 42) + '</td>' +
                '<td class="n" data-tip="Actual ESPN points in his last 10 sim games (retrodictive)">' + T.spark(gl, { w: 56, h: 15, color: p.mv.fp >= 0 ? 'var(--up)' : 'var(--dn)' }) + '</td></tr>';
    }
    var mvBody = '<table class="grid dense mvr"><thead><tr><th>Player</th><th class="n">Proj</th><th class="n">Δ</th><th class="n"></th><th class="n" data-tip="Actual ESPN points, last 10 sim games (retrodictive)">L10</th></tr></thead><tbody>' +
      '<tr><td colspan="5" class="g" style="font:600 9.5px/18px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--up);background:var(--bg)">risers</td></tr>' + mv.slice(0, 9).map(function (p) { return mvRow(p); }).join('') +
      '<tr><td colspan="5" class="g" style="font:600 9.5px/18px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--dn);background:var(--bg)">fallers</td></tr>' + mv.slice(-9).reverse().map(function (p) { return mvRow(p); }).join('') + '</tbody></table>' +
      '<div class="note2">Projection now vs <b>' + E(m.moves_basis) + '</b>. Sparkline = actual ESPN pts in his last 10 sim games <span class="retro">RETRO</span>.</div>';

    /* ---------- assemble ---------- */
    var fwdNote = '<span class="mu sm mono">' + (games.length ? games.length + ' game' + (games.length > 1 ? 's' : '') : 'no games') + '</span>';
    root.classList.add('hm');
    root.innerHTML = T.head('Home', 'HOME', E(T.day(D)) + ' · ' + rel + (fin ? ' · final' : ''), T.asof(m.fwd ? 'fwd' : 'proj')) + tabs + strip +
      '<div class="cols"><div class="col c1">' +
      T.panel({ title: 'Slate', code: 'GAME', cls: 'nf', flush: true, right: fwdNote + slateRight, body: gamesHtml }) +
      T.panel({ title: 'Biggest moves', code: 'MOVE', cls: 'fill mvp', flush: true, right: T.asof('moves'), body: mvBody }) +
      '</div><div class="col c2">' +
      T.panel({ title: 'Slate leaders · ESPN points', code: 'LEAD', cls: 'fill ldp', flush: true, right: sortSeg + T.asof(m.fwd ? 'fwd' : 'proj'), body: '<div class="ldb"></div>' }) +
      '</div><div class="col c3">' +
      T.panel({ title: 'Injury minute shifts', code: 'INJR', cls: 'fill ijp', flush: true, right: T.asof('inj') + T.asof('sim'), body: shiftBody }) +
      T.panel({ title: 'Sim vs ESPN', code: 'DISG', cls: 'fill dvp', flush: true, right: T.asof('proj') + T.asof('espn'), body: disBody }) +
      '</div></div>';

    var ld = root.querySelector('.ldb');
    function draw() { ld.innerHTML = leadersBody(); }
    draw();

    function onClick(e) {
      var b = e.target.closest('[data-seg="sort"] button');
      if (b && root.contains(b)) { SORT = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); return; }
      var t = e.target.closest('[data-tabs="day"] button');
      if (t && root.contains(t)) { e.preventDefault(); ctx.go(T.href('HOME', [t.dataset.tab])); }
    }
    root.addEventListener('click', onClick);
    return function () { root.removeEventListener('click', onClick); };
  }

  T.view('HOME', {
    name: 'Home', desc: 'Tonight\'s slate: projection leaders, boom/bust, injury minute shifts, sim vs ESPN',
    render: render
  });
})();
