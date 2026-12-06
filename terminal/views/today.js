/* #/ Today — the landing page (round 2): a net-rating ladder, tonight's slate, last night's finals with game-flow lines,
   an offense × defense map with each team's move, player movers and three rows of leader boards. Also defines window.HX: league-page helpers shared by players.js,
   leaders.js, screener.js and compare.js (merged Desk + stats player rows, a field catalogue, small formatters). */
(function () {
  'use strict';
  var esc = T.esc, DASH = '—', DAY = 864e5;

  /* ================= HX: shared helpers for the league pages ================= */
  var HX = window.HX = window.HX || {};
  var COLS = ['gp', 'gs', 'min', 'pts', 'reb', 'oreb', 'dreb', 'ast', 'stl', 'blk', 'tov', 'pf', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'pm'];
  HX.num = function (v) { return v != null && !isNaN(v); };
  HX.bk2pos = function (bk) { return !bk ? null : bk === 'C' ? 'C' : /G/.test(bk) ? 'G' : /F/.test(bk) ? 'F' : null; };
  HX.short = function (n) { var p = String(n || '').split(' '); return p.length > 1 ? p[0].charAt(0) + '. ' + p.slice(1).join(' ') : String(n || ''); };
  HX.last = function (n) { var p = String(n || '').replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/, '').split(' '); return p[p.length - 1]; };
  HX.todayET = function () { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  HX.addDays = function (s, n) { return new Date(Date.parse(s + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10); };
  /* one merged row per player: Desk rating fields (null when the Desk has none) + 2026-27 box/advanced/tracking (null when no games) */
  HX.row = function (id, L) {
    var p = T.P[id], s = L && L.players && L.players[id], r = {
      id: +id, n: p ? p.n : s ? s.n : T.pname(id), t: (p && p.t) || (s && s.t) || null, bk: p ? p.bk || null : null,
      pos: (s && s.pos) || HX.bk2pos(p && p.bk), age: p && HX.num(p.age) ? p.age : null,
      net: p ? T.net(p) : null, off: p ? p.o : null, def: p ? p.d : null, poss: p ? p.poss : null, se: p ? T.se(p) : null,
      role: p && p.role != null ? p.role : null, rank: p ? p.rank || null : null, stats: !!s, pct: {}, q: false
    };
    if (!s) return r;
    var t = s.tot, gp = t[0] || 0;
    COLS.forEach(function (k, i) { r['t_' + k] = t[i]; if (i >= 2) r[k] = gp ? t[i] / gp : null; });
    r.gp = gp; r.gs = t[1];
    r.fgp = t[13] ? t[12] / t[13] * 100 : null; r.tpp = t[15] ? t[14] / t[15] * 100 : null; r.ftp = t[17] ? t[16] / t[17] * 100 : null;
    Object.keys(s.adv || {}).forEach(function (k) { r[k] = s.adv[k]; });
    r.mpg = s.adv && HX.num(s.adv.mpg) ? s.adv.mpg : r.min;
    Object.keys(s.trk || {}).forEach(function (k) { r[k] = s.trk[k]; });
    var z = s.zone, fga = 0;
    if (z) {
      UI.ZONES.forEach(function (x) { fga += (z[x[0]] || [0, 0])[1]; });
      UI.ZONES.forEach(function (x) { var a = z[x[0]] || [0, 0]; r[x[0] + '_rate'] = fga ? a[1] / fga * 100 : null; r[x[0] + '_fg'] = a[1] ? a[0] / a[1] * 100 : null; });
    }
    r.pct = s.pct || {}; r.q = HX.num(r.pct.mpg); r.zone = z; r.zone0 = s.zone0; r.prev = s.prev;
    return r;
  };
  /* every player the site knows this season: Desk players plus anyone with a 2026-27 box score; cached per build */
  var ROWCACHE = null;
  HX.rows = function (L) {
    var key = (T.meta && T.meta.built) + '|' + (L && L.meta ? L.meta.built : '');
    if (ROWCACHE && ROWCACHE.key === key) return ROWCACHE.rows;
    var ids = {}, out = [];
    T.H.players.forEach(function (p) { ids[p.id] = 1; });
    if (L && L.players) Object.keys(L.players).forEach(function (id) { ids[id] = 1; });
    Object.keys(ids).forEach(function (id) { out.push(HX.row(id, L)); });
    ROWCACHE = { key: key, rows: out };
    return out;
  };
  /* field catalogue: k, l (column label), d (decimals), u ('%' for 0–100 values), g (group), x (description), inv (lower = better) */
  HX.FIELDS = [
    ['net', 'Net', 1, '', 'Rating', 'Net rating: points per 100 possessions vs average'],
    ['off', 'Off', 1, '', 'Rating', 'Offensive rating per 100'], ['def', 'Def', 1, '', 'Rating', 'Defensive rating per 100 (positive = good)'],
    ['poss', 'Poss', 0, '', 'Rating', 'Possessions behind the rating'],
    ['role', 'Role', 1, '', 'Rating', 'Offensive role 1–5: 1 lead creator, 5 low-usage finisher'], ['age', 'Age', 1, '', 'Bio', 'Age in years'],
    ['gp', 'GP', 0, '', 'Box', 'Games played'], ['gs', 'GS', 0, '', 'Box', 'Games started'], ['mpg', 'MPG', 1, '', 'Box', 'Minutes per game'],
    ['pts', 'PTS', 1, '', 'Box', 'Points per game'], ['reb', 'REB', 1, '', 'Box', 'Rebounds per game'], ['oreb', 'OREB', 1, '', 'Box', 'Offensive rebounds per game'],
    ['dreb', 'DREB', 1, '', 'Box', 'Defensive rebounds per game'], ['ast', 'AST', 1, '', 'Box', 'Assists per game'], ['stl', 'STL', 1, '', 'Box', 'Steals per game'],
    ['blk', 'BLK', 1, '', 'Box', 'Blocks per game'], ['tov', 'TOV', 1, '', 'Box', 'Turnovers per game', 1], ['pf', 'PF', 1, '', 'Box', 'Fouls per game', 1],
    ['fga', 'FGA', 1, '', 'Box', 'Field-goal attempts per game'], ['tpa', '3PA', 1, '', 'Box', 'Three-point attempts per game'], ['fta', 'FTA', 1, '', 'Box', 'Free-throw attempts per game'],
    ['pm', '+/−', 1, '', 'Box', 'Plus-minus per game'], ['fgp', 'FG%', 1, '%', 'Shooting', 'Field-goal percentage'],
    ['ts', 'TS%', 1, '%', 'Shooting', 'True shooting percentage'], ['efg', 'eFG%', 1, '%', 'Shooting', 'Effective field-goal percentage'],
    ['fg3', '3P%', 1, '%', 'Shooting', 'Three-point percentage'], ['ft', 'FT%', 1, '%', 'Shooting', 'Free-throw percentage'],
    ['tpar', '3PAr', 1, '%', 'Shooting', 'Share of FGA from three'], ['ftr', 'FTr', 1, '%', 'Shooting', 'Free throws per FGA (×100)'],
    ['rim_rate', 'Rim%A', 1, '%', 'Shooting', 'Share of FGA at the rim (≤ 4 ft)'], ['rim_fg', 'Rim FG%', 1, '%', 'Shooting', 'FG% at the rim'],
    ['mid_rate', 'Mid%A', 1, '%', 'Shooting', 'Share of FGA from mid-range'], ['mid_fg', 'Mid FG%', 1, '%', 'Shooting', 'FG% from mid-range'],
    ['c3_rate', 'C3%A', 1, '%', 'Shooting', 'Share of FGA from the corners'], ['c3_fg', 'C3 FG%', 1, '%', 'Shooting', 'Corner-three FG%'],
    ['usg', 'USG%', 1, '%', 'Advanced', 'Usage rate'], ['ast_pct', 'AST%', 1, '%', 'Advanced', 'Assist percentage'], ['tov_pct', 'TOV%', 1, '%', 'Advanced', 'Turnover percentage', 1],
    ['orb_pct', 'ORB%', 1, '%', 'Advanced', 'Offensive rebound percentage'], ['drb_pct', 'DRB%', 1, '%', 'Advanced', 'Defensive rebound percentage'],
    ['pts36', 'PTS/36', 1, '', 'Per 36', 'Points per 36 minutes'], ['reb36', 'REB/36', 1, '', 'Per 36', 'Rebounds per 36'], ['ast36', 'AST/36', 1, '', 'Per 36', 'Assists per 36'],
    ['stl36', 'STL/36', 1, '', 'Per 36', 'Steals per 36'], ['blk36', 'BLK/36', 1, '', 'Per 36', 'Blocks per 36'], ['tov36', 'TOV/36', 1, '', 'Per 36', 'Turnovers per 36', 1],
    ['touches', 'Touch', 1, '', 'Tracking', 'Touches per game'], ['passes', 'Pass', 1, '', 'Tracking', 'Passes per game'], ['sec_ast', '2nd AST', 1, '', 'Tracking', 'Secondary assists per game'],
    ['dist', 'Miles', 2, '', 'Tracking', 'Distance run per game (miles)'], ['speed', 'Speed', 2, '', 'Tracking', 'Average speed (mph)'], ['reb_chances', 'Reb ch', 1, '', 'Tracking', 'Rebound chances per game'],
    ['cont_fga', 'Cont FGA', 1, '', 'Tracking', 'Own contested FGA per game'], ['rim_dfga', 'Rim DFGA', 1, '', 'Tracking', 'Shots defended at the rim per game'],
    ['rim_dfg_pct', 'Rim DFG%', 1, '%', 'Tracking', 'Opponent FG% at the rim when defending', 1], ['deflections', 'Defl', 1, '', 'Hustle', 'Deflections per game'],
    ['contested', 'Contest', 1, '', 'Hustle', 'Contested shots per game'], ['screen_ast', 'Scr AST', 1, '', 'Hustle', 'Screen assists per game'],
    ['loose', 'Loose', 1, '', 'Hustle', 'Loose balls recovered per game'], ['boxouts', 'Boxouts', 1, '', 'Hustle', 'Box-outs per game'], ['charges', 'Charges', 2, '', 'Hustle', 'Charges drawn per game']
  ].map(function (f) { return { k: f[0], l: f[1], d: f[2], u: f[3], g: f[4], x: f[5], inv: !!f[6] }; });
  HX.F = {}; HX.FIELDS.forEach(function (f) { HX.F[f.k] = f; });
  /* format a field value: HX.fmt('ts', 58.62) -> '58.6%' (unit optional) */
  HX.fmt = function (k, v, unit) {
    var f = HX.F[k]; if (!HX.num(v)) return DASH;
    if (k === 'net' || k === 'off' || k === 'def' || k === 'pm') return T.sg(v, f ? f.d : 1);
    if (k === 'poss') return Math.round(v).toLocaleString('en-US');
    return T.fx(v, f ? f.d : 1) + (unit && f && f.u ? f.u : '');
  };
  /* table column for a field */
  HX.col = function (k, o) {
    var f = HX.F[k] || { k: k, l: k, d: 1 }; o = o || {};
    return { k: k, l: o.l || f.l, num: true, d: f.d, tip: f.x, fmt: function (v) { return HX.fmt(k, v); }, cls: (k === 'net' || k === 'off' || k === 'def' || k === 'pm') ? function (v) { return T.cls(v, 0.05); } : o.cls };
  };
  HX.CC = ['var(--am)', 'var(--sky)', 'var(--vio)'];   // compare colours (player 1, 2, 3)
  /* GmSc-style single-game line value from a game-box row [pid,name,starter,min,pts,reb,ast,stl,blk,tov,fgm,fga,tpm,tpa,ftm,fta,pm] */
  HX.gmsc = function (b) { return b[4] + 0.4 * b[10] - 0.7 * b[11] - 0.4 * (b[15] - b[14]) + 0.5 * b[5] + b[7] + 0.7 * b[6] + 0.7 * b[8] - b[9]; };
  HX.line = function (b) { var s = b[4] + ' pts'; if (b[5] >= 5) s += ', ' + b[5] + ' reb'; if (b[6] >= 5) s += ', ' + b[6] + ' ast'; if (b[7] >= 3) s += ', ' + b[7] + ' stl'; if (b[8] >= 3) s += ', ' + b[8] + ' blk'; return s; };
  HX.trip = function (b) { return b[4] + '-' + b[5] + '-' + b[6]; };

  /* gap-free daily ratings (stats/daily.js, ROUND2 D1), decoded lazily and cached per build:
     HX.daily(D, 'team', 'DAL') -> {s0: 0, o: [], d: [], adj: [off, def]}; HX.daily(D, 'player', id) -> {s0, o: [], d: []};
     point i of a series is day D.meta.d0 + s0 + i (as-of mornings); HX.dIdx(D, 'YYYY-MM-DD') -> absolute day index */
  var DC = { key: null, t: {}, p: {} };
  function cum(a) { var v = 0; return T.unpack(a).map(function (x) { return (v += x) / 100; }); }
  HX.daily = function (D, kind, id) {
    if (!D || !D.meta) return null;
    if (DC.key !== D.meta.built) DC = { key: D.meta.built, t: {}, p: {} };
    if (kind === 'team') {
      if (DC.t[id] === undefined) { var t = D.teams && D.teams[id]; DC.t[id] = t ? { s0: 0, o: cum(t.o), d: cum(t.d), adj: t.adj || [0, 0] } : null; }
      return DC.t[id];
    }
    if (DC.p[id] === undefined) { var p = D.players && D.players[id]; DC.p[id] = p ? { s0: p[0], o: cum(p[1]), d: cum(p[2]) } : null; }
    return DC.p[id];
  };
  HX.dIdx = function (D, date) { return Math.round((Date.parse(date + 'T12:00:00Z') - Date.parse(D.meta.d0 + 'T12:00:00Z')) / DAY); };
  /* a player's daily net at absolute day index i (null before his first point) */
  HX.dNet = function (D, id, i) { var s = HX.daily(D, 'player', id); if (!s) return null; var j = i - s.s0; return j < 0 || j >= s.o.length ? null : s.o[j] + s.d[j]; };

  /* ================= Today ================= */
  var CSS = [
    /* ladder */
    '.v-today .lad { position: relative; }',
    '.v-today .lad svg { display: block; overflow: visible; }',
    '.v-today .lad .mk { cursor: pointer; }',
    '.v-today .lad .mk:hover image { filter: drop-shadow(0 0 3px var(--am)); }',
    '.v-today .lad .cf { font: 600 9.5px var(--mono); letter-spacing: .16em; fill: var(--mu); }',
    '.v-today .lad .tk { font: 500 9px var(--mono); fill: var(--tx2); }',
    '.v-today .lad .tk0 { font: 600 9px var(--mono); fill: var(--tx); }',
    /* two-column rows */
    '.v-today .two { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 0 32px; }',
    /* game cards */
    '.v-today .slate { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 10px; align-items: start; }',
    '.v-today .fins { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; align-items: start; }',
    '.v-today .gc { display: block; border: 1px solid var(--ln); background: var(--pn); cursor: pointer; transition: border-color .12s; color: var(--tx); }',
    '.v-today .gc:hover, .v-today .gc.sel { border-color: var(--amln); }',
    '.v-today .gch { display: flex; align-items: center; gap: 8px; font: 10.5px/1 var(--mono); color: var(--mu); padding: 9px 12px 7px; letter-spacing: .04em; }',
    '.v-today .gch .sp1 { flex: 1; }',
    '.v-today .tmr { display: grid; grid-template-columns: 28px 40px minmax(0, 1fr) auto; align-items: center; gap: 0 9px; height: 36px; padding: 0 12px; ' +
      'background: linear-gradient(90deg, color-mix(in srgb, var(--tc) 17%, transparent) 0%, color-mix(in srgb, var(--tc) 4%, transparent) 55%, transparent 80%); }',
    '.v-today .tmr + .tmr { margin-top: 2px; }',
    '.v-today .tmr .tri { font: 650 14px/1 var(--mono); letter-spacing: .02em; }',
    '.v-today .tmr .rec { font: 10.5px/1 var(--mono); color: var(--mu); font-variant-numeric: tabular-nums; }',
    '.v-today .tmr .pc { font: 600 15px/1 var(--mono); text-align: right; color: var(--mu); font-variant-numeric: tabular-nums; }',
    '.v-today .tmr .pc.fav { color: var(--tx); }',
    '.v-today .gc .wpb { display: flex; height: 3px; margin: 8px 12px 0; gap: 2px; }',
    '.v-today .gc .wpb i { display: block; height: 100%; }',
    '.v-today .ln { display: grid; grid-template-columns: auto 1fr auto auto; align-items: baseline; gap: 0 8px; padding: 9px 12px 10px; font: 10px/1 var(--mono); letter-spacing: .08em; color: var(--mu); text-transform: uppercase; }',
    '.v-today .ln b { font: 600 12.5px/1 var(--mono); letter-spacing: 0; color: var(--tx); text-transform: none; font-variant-numeric: tabular-nums; white-space: nowrap; }',
    '.v-today .ln .vgt { margin-left: 6px; }',
    '.v-today .avl { border-top: 1px solid var(--ln); padding: 7px 12px 8px; display: grid; grid-template-columns: 46px minmax(0, 1fr); gap: 5px 8px; font: 11.5px/1.35 var(--sans); color: var(--tx2); }',
    '.v-today .avl > i { font: 600 9px/1.6 var(--mono); font-style: normal; letter-spacing: .12em; color: var(--mu); text-transform: uppercase; }',
    '.v-today .avl > i.o { color: var(--dn); }',
    '.v-today .avl .who { min-width: 0; }',
    '.v-today .avl .who .lg { vertical-align: -2px; margin-right: 4px; }',
    '.v-today .avl .who a { color: var(--tx); }',
    '.v-today .avl .who a:hover { color: var(--am); }',
    '.v-today .avl .who em { font: 10.5px var(--mono); font-style: normal; color: var(--mu); margin-left: 4px; white-space: nowrap; }',
    '.v-today .avl .who .t + .t::before { content: "·"; color: var(--dim); margin: 0 6px; }',
    '.v-today .fin .tmr .sc { font: 650 17px/1 var(--mono); text-align: right; color: var(--mu); font-variant-numeric: tabular-nums; }',
    '.v-today .fin .tmr.w .sc, .v-today .fin .tmr.w .tri { color: var(--tx); }',
    '.v-today .fin .tmr:not(.w) .tri { color: var(--mu); }',
    '.v-today .fin .tmr:not(.w) { background: linear-gradient(90deg, color-mix(in srgb, var(--tc) 7%, transparent) 0%, transparent 60%); }',
    '.v-today .fin .tmr:not(.w) .lg { opacity: .7; }',
    '.v-today .flow { display: block; margin: 8px 12px 10px; height: 30px; position: relative; }',
    '.v-today .flow:not(.sk) { padding-left: 26px; }',
    '.v-today .flow svg { display: block; width: 100%; height: 30px; overflow: visible; }',
    '.v-today .flow .q { stroke: var(--ln); stroke-width: 1; }',
    '.v-today .flow .z { stroke: var(--ln2); stroke-width: 1; }',
    '.v-today .flow .ln2 { fill: none; stroke: var(--tx2); stroke-width: 1; opacity: .8; }',
    '.v-today .flow .fl { position: absolute; left: 0; font: 600 8px/1 var(--mono); letter-spacing: .06em; color: var(--mu); pointer-events: none; }',
    '.v-today .flow .fl.a { bottom: calc(50% + 2px); } .v-today .flow .fl.h { top: calc(50% + 2px); }',
    '.v-today .flow.sk { background: repeating-linear-gradient(90deg, var(--ln) 0 1px, transparent 1px 25%); opacity: .5; }',
    /* map */
    '.v-today .odm { position: relative; }',
    '.v-today .odm svg { display: block; }',
    '.v-today .odm .gl { stroke: var(--ln); }',
    '.v-today .odm .iso { stroke: var(--ln2); stroke-dasharray: 2 4; fill: none; }',
    '.v-today .odm .iso0 { stroke: var(--mu); stroke-dasharray: 3 3; opacity: .6; }',
    '.v-today .odm .isol { font: 9px var(--mono); fill: var(--mu); letter-spacing: .06em; }',
    '.v-today .odm .ax { stroke: var(--mu); stroke-opacity: .55; }',
    '.v-today .odm .tk { font: 10px var(--mono); fill: var(--mu); }',
    '.v-today .odm .q { font: 650 10px var(--mono); letter-spacing: .16em; fill: var(--mu); }',
    '.v-today .odm .q.qg { fill: var(--up); } .v-today .odm .q.qb { fill: var(--dn); }',
    '.v-today .odm .at { font: 600 9.5px var(--mono); letter-spacing: .12em; fill: var(--mu); }',
    '.v-today .odm .mk { cursor: pointer; }',
    '.v-today .odm .mk text { font: 600 9.5px var(--mono); fill: var(--tx2); letter-spacing: .03em; }',
    '.v-today .odm .mk:hover text { fill: var(--am); }',
    '.v-today .odm .mk:hover circle { stroke: var(--am); stroke-width: 2; }',
    '.v-today .odm .ar { stroke-width: 2; stroke-linecap: round; fill: none; }',
    '.v-today .odm .ar.up { stroke: var(--up); } .v-today .odm .ar.dn { stroke: var(--dn); }',
    '.v-today .odm .tl { opacity: .8; }',
    '.v-today .odm .gh { pointer-events: none; }',
    '.v-today .odm .dv { font: 650 10px var(--mono); }',
    '.v-today .odm .dv.up { fill: var(--up); } .v-today .odm .dv.dn { fill: var(--dn); }',
    '.v-today .mapf { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; margin-top: 8px; font: 10.5px var(--mono); color: var(--mu); }',
    '.v-today .mapf .k { display: inline-flex; align-items: center; gap: 6px; }',
    '.v-today .mapf svg { display: block; }',
    /* movers: butterfly (diverging bars with faces) */
    '.v-today .bf { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 0; }',
    '.v-today .bf h4 { font: 600 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; margin: 0 0 4px; padding-bottom: 6px; border-bottom: 1px solid var(--ln2); }',
    '.v-today .bf h4.dn { text-align: right; padding-right: 12px; } .v-today .bf h4.up { padding-left: 12px; }',
    '.v-today .bfr { display: grid; align-items: center; gap: 0 8px; height: 40px; border-bottom: 1px solid var(--ln); cursor: pointer; min-width: 0; }',
    '.v-today .bfr.l { grid-template-columns: 30px minmax(0, 1fr) minmax(34px, .8fr); padding-right: 0; border-right: 1px solid var(--ln2); }',
    '.v-today .bfr.r { grid-template-columns: minmax(34px, .8fr) minmax(0, 1fr) 30px; }',
    '.v-today .bfr .nm { min-width: 0; display: flex; flex-direction: column; gap: 3px; }',
    '.v-today .bfr.l .nm { align-items: flex-end; text-align: right; }',
    '.v-today .bfr .nm b { font: 550 12.5px/1.1 var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }',
    '.v-today .bfr .nm span { font: 10px/1 var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-today .bfr .nm span .lg { vertical-align: -2px; margin-right: 4px; }',
    '.v-today .bfr:hover .nm b, .v-today .bfr.sel .nm b { color: var(--am); }',
    '.v-today .bfr .br { position: relative; height: 100%; display: flex; align-items: center; }',
    '.v-today .bfr.l .br { justify-content: flex-end; }',
    '.v-today .bfr .br i { display: block; height: 14px; border-radius: 1px; }',
    '.v-today .bfr.l .br i { background: color-mix(in oklab, var(--dn) 75%, transparent); }',
    '.v-today .bfr.r .br i { background: color-mix(in oklab, var(--up) 75%, transparent); }',
    '.v-today .bfr .br em { font: 650 12px var(--mono); font-style: normal; padding: 0 6px; font-variant-numeric: tabular-nums; white-space: nowrap; }',
    '.v-today .bfr.l .br em { color: var(--dn); } .v-today .bfr.r .br em { color: var(--up); }',
    '.v-today .bfr.l { padding-left: 0; } .v-today .bfr.r { padding-left: 0; }',
    /* leaders */
    '.v-today .lrow { margin-top: 18px; }',
    '.v-today .lrow:first-child { margin-top: 2px; }',
    '.v-today .lrl { font: 600 9.5px var(--mono); letter-spacing: .16em; text-transform: uppercase; color: var(--mu); margin: 0 0 8px; display: flex; align-items: center; gap: 10px; }',
    '.v-today .lrl i { font-style: normal; font-weight: 400; letter-spacing: .04em; text-transform: none; color: var(--mu); }',
    /* rows 2-3 are <details>: open on desktop, folded on a phone */
    '.v-today details.lrow > summary { list-style: none; cursor: pointer; }',
    '.v-today details.lrow > summary::-webkit-details-marker { display: none; }',
    '.v-today details.lrow > summary::before { content: "▾"; color: var(--mu); font-weight: 400; margin-right: -4px; }',
    '.v-today details.lrow:not([open]) > summary::before { content: "▸"; }',
    '.v-today details.lrow > summary:hover { color: var(--tx); }',
    '.v-today .lrl::after { content: ""; flex: 1; border-top: 1px dashed var(--ln2); }',
    '.v-today .boards { display: grid; grid-template-columns: repeat(var(--n, 5), minmax(0, 1fr)); gap: 14px 18px; }',
    '.v-today .bd h3 { font: 600 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; margin: 0 0 2px; display: flex; color: var(--tx); align-items: baseline; }',
    '.v-today .bd h3 a { margin-left: auto; color: var(--mu); font-weight: 400; letter-spacing: .04em; text-transform: none; }',
    '.v-today .bd h3 a:hover { color: var(--am); }',
    '.v-today .bd .top { display: grid; grid-template-columns: 46px minmax(0, 1fr) auto; gap: 0 10px; align-items: center; padding: 8px 0 9px; border-bottom: 1px solid var(--ln2); cursor: pointer; }',
    '.v-today .bd .top .nm { min-width: 0; display: flex; flex-direction: column; gap: 4px; }',
    '.v-today .bd .top .nm b { font: 600 14px/1.1 var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-today .bd .top .nm span { font: 10px/1 var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-today .bd .top .nm span .lg { vertical-align: -3px; margin-right: 5px; }',
    '.v-today .bd .top .v { font: 650 22px/1 var(--mono); color: var(--tx); letter-spacing: -.03em; font-variant-numeric: tabular-nums; }',
    '.v-today .bd .top:hover .nm b, .v-today .bd .top.sel .nm b, .v-today .bd .top:hover .v, .v-today .bd .top.sel .v { color: var(--am); }',
    '.v-today .bd .ldr { display: grid; grid-template-columns: 12px 22px minmax(0, 1fr) auto; align-items: center; gap: 0 7px; height: 29px; cursor: pointer; position: relative; }',
    '.v-today .bd .ldr .rk { font: 10px var(--mono); color: var(--mu); text-align: right; margin: 0; }',
    '.v-today .bd .ldr .nm { font: 500 12.5px var(--sans); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }',
    '.v-today .bd .ldr:hover .nm, .v-today .bd .ldr.sel .nm { color: var(--am); }',
    '.v-today .bd .ldr .v { font: 600 12.5px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-today .bd .ldr::after { content: ""; position: absolute; left: 41px; right: 0; bottom: 0; height: 1px; background: var(--ln); }',
    '.v-today .bd .ldr i.b { position: absolute; left: 41px; bottom: 0; height: 2px; background: var(--bar); opacity: .9; }',
    '.v-today .bd .top i.b { display: none; }',
    /* responsive */
    /* 1400 down to 900: keep five boards a row and shrink them (no 3 + 2 wrap); the leader's value drops under his name */
    '@media (max-width: 1400px) { .v-today .boards { gap: 12px 14px; } .v-today .bd .top { grid-template-columns: 46px minmax(0, 1fr); gap: 6px 8px; } .v-today .bd .top .v { grid-column: 1 / -1; font-size: 18px; } }',
    '@media (max-width: 1100px) { .v-today .two { grid-template-columns: 1fr; } }',
    '@media (max-width: 900px) { .v-today .boards { grid-template-columns: 1fr 1fr; } }',
    '@media (max-width: 760px) { .v-today .slate, .v-today .fins { grid-template-columns: 1fr; } }',
    /* round 4: a long slate over a short results day takes the full width, four across (two on phones) */
    '.v-today .slate.w4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }',
    '@media (max-width: 1100px) { .v-today .slate.w4 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }',
    '@media (max-width: 760px) { .v-today .slate.w4 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .v-today .fins.w4 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } ' +
      '.v-today .w4 .gch { padding: 8px 8px 6px; } .v-today .w4 .tmr { grid-template-columns: 28px 36px minmax(0, 1fr) auto; gap: 0 6px; padding: 0 8px; } .v-today .w4 .tmr .rec { display: none; } ' +
      '.v-today .w4 .gc .wpb { margin: 7px 8px 0; } .v-today .w4 .ln { grid-template-columns: auto minmax(0, 1fr); gap: 6px 8px; padding: 8px 8px 9px; } .v-today .w4 .ln b { text-align: right; } ' +
      '.v-today .w4 .avl { grid-template-columns: minmax(0, 1fr); gap: 2px; padding: 6px 8px 7px; } }',
    '@media (max-width: 480px) { .v-today .boards { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 16px; padding-bottom: 6px; scrollbar-width: thin; } .v-today .boards > .bd { flex: 0 0 84%; scroll-snap-align: start; } .v-today .bfr .nm span { display: none; } .v-today .bfr { height: 36px; } .v-today .bfr.l { grid-template-columns: 26px minmax(0, 1fr) minmax(30px, .6fr); } .v-today .bfr.r { grid-template-columns: minmax(30px, .6fr) minmax(0, 1fr) 26px; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-today')) return; var s = document.createElement('style'); s.id = 'css-today'; s.textContent = CSS; document.head.appendChild(s); }

  var MV = '30', MAPW = 'g';   /* H6: 30D by default (7-day moves are all about ±0.6, too flat to rank) */   // movers window and map-arrow window, kept across renders
  function rel(d, today) { return d === today ? 'Tonight' : d === HX.addDays(today, 1) ? 'Tomorrow' : d === HX.addDays(today, -1) ? 'Last night' : T.day(d); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ranks(list, f) { var o = {}; list.slice().sort(function (a, b) { return f(b) - f(a); }).forEach(function (x, i) { o[x.tri || x.id] = i + 1; }); return o; }

  /* ---------- player movers: change in daily net over a window ('7', '30') or vs his preseason projection ('proj') ---------- */
  function pchg(p, mode, D) {
    if (mode === 'proj') return p.po == null ? null : { c: T.net(p) - (p.po + p.pd), a: p.po + p.pd, b: T.net(p) };
    var k = +mode;
    if (D) { var n = D.meta.n, b = HX.dNet(D, p.id, n - 1), a = HX.dNet(D, p.id, n - 1 - k); return b == null || a == null ? null : { c: b - a, a: a, b: b }; }
    var s = p.sp; if (!s || s.length <= k) return null;
    return { c: (s[s.length - 1] - s[s.length - 1 - k]) / 10, a: s[s.length - 1 - k] / 10, b: s[s.length - 1] / 10 };
  }
  function movers(mode, D) {
    var pool = T.H.players.filter(function (p) { return p.poss >= 250 && T.known(p.id); }).map(function (p) { var x = pchg(p, mode, D); return x && { p: p, c: x.c, a: x.a, b: x.b }; }).filter(Boolean);
    var by = function (sg) { return function (a, b) { return sg * (b.c - a.c) || b.p.poss - a.p.poss; }; };
    return { up: pool.slice().sort(by(1)).slice(0, 10).filter(function (x) { return x.c > 0; }), dn: pool.slice().sort(by(-1)).slice(0, 10).filter(function (x) { return x.c < 0; }) };
  }
  function winLabel(mode) { return mode === 'proj' ? 'vs preseason' : mode + ' days'; }
  function moversHead(mv, mode) {
    var u = mv.up[0], d = mv.dn[0], w = mode === 'proj' ? 'vs preseason' : 'over ' + mode + ' days';
    if (!u || !d) return 'No rating movement to report.';
    var h = '<b>' + esc(u.p.n) + '</b> rose most ' + w + ' (' + T.sg(u.c, 1) + '); <b>' + esc(d.p.n) + '</b> fell most (' + T.sg(d.c, 1) + ').';
    return h.replace(/<[^>]+>/g, '').length <= 90 ? h : '<b>' + esc(u.p.n) + '</b> rose most ' + w + ' (' + T.sg(u.c, 1) + ').';
  }
  function moverTip(x, mode) {
    var p = x.p, rk = T.POOL.indexOf(p);
    return '<b>' + esc(p.n) + '</b> ' + (p.t || '') + '<br>net ' + T.sg(x.b, 1) + (rk >= 0 ? ' ' + T.rank(rk + 1) : '') + ' · ' + (mode === 'proj' ? 'preseason ' : mode + ' days ago ') + T.sg(x.a, 1) + '<br>change ' + T.sg(x.c, 1);
  }
  /* H6: a butterfly of diverging bars, fallers left, risers right, faces on the outer edges (beat an arrows-on-one-axis
     prototype: weekly moves are small next to the spread of ratings, so its arrows were stubs) */
  function moversBars(mv, mode) {
    var mx = Math.max.apply(null, mv.up.concat(mv.dn).map(function (x) { return Math.abs(x.c); }).concat([0.5]));
    var side = function (x, l) {
      var p = x.p, rk = T.POOL.indexOf(p), w = Math.max(3, Math.abs(x.c) / mx * 100).toFixed(1);
      var nm = '<span class="nm"><b>' + esc(HX.short(p.n)) + '</b><span>' + (l ? '' : UI.logo(p.t, 13)) + esc(p.t || '') + ' ' + T.sg(x.b, 1) + (rk >= 0 ? ' ' + T.rank(rk + 1) : '') + (l ? ' ' + UI.logo(p.t, 13).replace('class="lg"', 'class="lg" style="margin:0 0 0 4px"') : '') + '</span></span>';
      var br = '<span class="br">' + (l ? '<em>' + T.sg(x.c, 1) + '</em><i style="width:' + w + '%"></i>' : '<i style="width:' + w + '%"></i><em>' + T.sg(x.c, 1) + '</em>') + '</span>';
      var f = UI.face(p.id, 30, { logo: false });
      return '<div class="bfr ' + (l ? 'l' : 'r') + '" data-href="' + T.href('player', [p.id]) + '" data-tip="' + esc(moverTip(x, mode)) + '">' + (l ? f + nm + br : br + nm + f) + '</div>';
    };
    var n = Math.max(mv.up.length, mv.dn.length), L = '', R = '', i;
    for (i = 0; i < n; i++) { L += mv.dn[i] ? side(mv.dn[i], true) : '<div class="bfr l" style="cursor:default"></div>'; R += mv.up[i] ? side(mv.up[i], false) : '<div class="bfr r" style="cursor:default"></div>'; }
    return '<div class="bf"><div><h4 class="dn">Fallers ▼</h4>' + L + '</div><div><h4 class="up">▲ Risers</h4>' + R + '</div></div>';
  }
  function moversHtml(mv, mode) { return moversBars(mv, mode); }

  /* injured players worth naming on a slate card: out or doubtful, rated, most possessions first */
  function injuries(tri) {
    var t = T.TM[tri], inj = (t && t.inj) || {};
    return Object.keys(inj).filter(function (id) { var s = String(inj[id][0] || ''); return /out|doubt/i.test(s) && T.P[id] && T.P[id].poss >= 400; })
      .sort(function (a, b) { return T.P[b].poss - T.P[a].poss; }).slice(0, 3).map(function (id) { return { id: id, n: T.P[id].n, s: inj[id][0], back: inj[id][1] }; });
  }
  /* the player whose availability moves the line most (Desk availability model), with his chance to play */
  function biggestMove(g) {
    var mv = T.H.moves && T.H.moves[g.id], best = null, bs = 0;
    if (mv && mv.players) mv.players.forEach(function (p) { var sw = Math.abs(p.play[0] - p.sit[0]); if (sw > bs) { bs = sw; best = p; } });
    return best && bs >= 0.3 ? { p: best, sw: bs } : null;
  }

  /* ---------- league ladder (H1): every team on one net-rating line, West above, East below ---------- */
  function ladder(teams, rk, W) {
    var s = W < 500 ? 16 : W < 560 ? 18 : W < 1000 ? 22 : 26, step = s + 3, ml = W < 560 ? 30 : 44, mr = 12, band = 16, uid = String(Math.random()).slice(2, 8), i;
    var xr = Math.ceil(Math.max.apply(null, teams.map(function (t) { return Math.abs(t.r[0]); })) + 0.6);
    var X = function (v) { return ml + (v + xr) / (2 * xr) * (W - ml - mr); };
    /* place logos (round 4): one row per conference; where two would touch, a minimum-gap pass nudges them outward in order,
       and each leader runs from the logo back to the team's true spot on the band */
    var place = {}, used = { W: 0, E: 0 }, lo = ml + s / 2 + 1, hi = W - mr - s / 2 - 1;
    ['W', 'E'].forEach(function (cf) {
      var ts = teams.filter(function (t) { return t.conf === cf; }).sort(function (a, b) { return a.r[0] - b.r[0]; });
      if (!ts.length) return;
      var gap = Math.min(s + 4, ts.length > 1 ? (hi - lo) / (ts.length - 1) : s + 3), cl = [];
      var mid = function (c) { var h = (c.n - 1) * gap / 2; return clamp(c.sum / c.n, lo + h, hi - h); };   // centre of a run of touching logos, kept on the band
      ts.forEach(function (t) {
        var c = { sum: X(t.r[0]), n: 1 }, p;
        while (cl.length && (p = cl[cl.length - 1], mid(p) + (p.n - 1) * gap / 2 + gap > mid(c) - (c.n - 1) * gap / 2)) { cl.pop(); c = { sum: p.sum + c.sum, n: p.n + c.n }; }
        cl.push(c);
      });
      var k = 0;
      cl.forEach(function (c) { var x0 = mid(c) - (c.n - 1) * gap / 2; for (var j = 0; j < c.n; j++) { place[ts[k].tri] = [x0 + j * gap, 0, X(ts[k].r[0])]; k++; } });
    });
    var laneW = 6 + s + used.W * step, laneE = 6 + s + used.E * step, ay = laneW + 2, Hh = Math.round(ay + band + laneE + 4);
    var stops = [];
    for (i = 0; i <= 10; i++) stops.push('<stop offset="' + i / 10 + '" style="stop-color:' + (i < 5 ? 'var(--dn)' : i > 5 ? 'var(--up)' : 'var(--pn)') + ';stop-opacity:' + (Math.abs(i - 5) / 5 * 0.42).toFixed(2) + '"/>');
    var svg = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '"><defs><linearGradient id="lb' + uid + '" x1="0" x2="1">' + stops.join('') + '</linearGradient></defs>';
    svg += '<rect x="' + ml + '" y="' + ay + '" width="' + (W - ml - mr) + '" height="' + band + '" fill="url(#lb' + uid + ')" rx="2"/>';
    UI.ticks(-xr, xr, Math.max(4, Math.min(12, Math.round(W / 110)))).forEach(function (v) {
      if (Math.abs(v) > xr - 0.2) return;
      svg += '<text class="' + (v ? 'tk' : 'tk0') + '" x="' + X(v).toFixed(1) + '" y="' + (ay + band / 2 + 3.2) + '" text-anchor="middle">' + (v ? T.sg(v, 0) : 'NET 0') + '</text>';
    });
    svg += '<text class="cf" x="0" y="' + (ay - 6 - s / 2 + 3) + '">WEST</text><text class="cf" x="0" y="' + (ay + band + 6 + s / 2 + 3) + '">EAST</text>';
    teams.slice().sort(function (a, b) { return place[b.tri][1] - place[a.tri][1]; }).forEach(function (t) {
      var x = place[t.tri][0], L = place[t.tri][1], cf = t.conf === 'W' ? 'W' : 'E', col = T.color(t.tri);
      var cy = cf === 'W' ? ay - 6 - s / 2 - L * step : ay + band + 6 + s / 2 + L * step;
      var tip = '<b>' + t.tri + '</b> ' + esc(t.city + ' ' + t.name) + ' · ' + t.w + '–' + t.l + '<br>net ' + T.sg(t.r[0], 1) + ' ' + T.rank(rk.net[t.tri]) + ' · off ' + T.sg(t.r[1], 1) + ' ' + T.rank(rk.off[t.tri]) + ' · def ' + T.sg(t.r[2], 1) + ' ' + T.rank(rk.def[t.tri]);
      svg += '<g class="mk" role="link" aria-label="' + esc(t.tri + ' ' + t.city + ' ' + t.name + ', net ' + T.sg(t.r[0], 1)) + '" data-href="' + T.href('team', [t.tri]) + '" data-tip="' + esc(tip) + '">' +
        '<line x1="' + x.toFixed(1) + '" x2="' + place[t.tri][2].toFixed(1) + '" y1="' + (cf === 'W' ? cy + s / 2 : cy - s / 2).toFixed(1) + '" y2="' + (cf === 'W' ? ay : ay + band) + '" stroke="' + col + '" stroke-opacity=".9" stroke-width="1.5"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (s / 2 + 1) + '" fill="var(--pn)" stroke="' + col + '" stroke-opacity=".6"/>' +
        (T.LOGO[t.tri] ? '<image href="' + T.lsrc(t.tri) + '" x="' + (x - s / 2 + 3).toFixed(1) + '" y="' + (cy - s / 2 + 3).toFixed(1) + '" width="' + (s - 6) + '" height="' + (s - 6) + '"/>' : '') + '</g>';
    });
    return svg + '</svg>';
  }

  /* ---------- offense × defense map (H5): quadrant tints, team discs, and an arrow from where each team was ---------- */
  function odMap(pts, W, rk, wlab) {
    var Hh = Math.round(clamp(W * 0.72, 300, 470)), ml = 34, mr = 14, mt = 14, mb = 30, uid = String(Math.random()).slice(2, 8), v;
    var xs = [], ys = []; pts.forEach(function (p) { xs.push(Math.abs(p.x)); ys.push(Math.abs(p.y)); if (p.tx != null) { xs.push(Math.abs(p.tx)); ys.push(Math.abs(p.ty)); } });
    var xr = Math.max.apply(null, xs) + 1, yr = Math.max.apply(null, ys) + 1;
    var X = function (v) { return ml + (v + xr) / (2 * xr) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v + yr) / (2 * yr)) * (Hh - mt - mb); };
    var x0 = X(-xr), x1 = X(xr), y0 = Y(yr), y1 = Y(-yr), cx = X(0), cy = Y(0);
    var s = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '"><defs>' +
      '<radialGradient id="qg' + uid + '" cx="1" cy="0" r="1.1"><stop offset="0" style="stop-color:var(--up);stop-opacity:.20"/><stop offset="1" style="stop-color:var(--up);stop-opacity:.03"/></radialGradient>' +
      '<radialGradient id="qb' + uid + '" cx="0" cy="1" r="1.1"><stop offset="0" style="stop-color:var(--dn);stop-opacity:.18"/><stop offset="1" style="stop-color:var(--dn);stop-opacity:.03"/></radialGradient>' +
      '<marker id="au' + uid + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0,0.5 L10,5 L0,9.5 z" style="fill:var(--up)"/></marker>' +
      '<marker id="ad' + uid + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0,0.5 L10,5 L0,9.5 z" style="fill:var(--dn)"/></marker>' +
      '<clipPath id="oc' + uid + '"><rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '"/></clipPath></defs>';
    s += '<rect x="' + cx + '" y="' + y0 + '" width="' + (x1 - cx) + '" height="' + (cy - y0) + '" fill="url(#qg' + uid + ')"/>';
    s += '<rect x="' + x0 + '" y="' + cy + '" width="' + (cx - x0) + '" height="' + (y1 - cy) + '" fill="url(#qb' + uid + ')"/>';
    /* gridlines at the labelled even values only */
    for (v = -Math.floor(xr / 2) * 2; v <= xr; v += 2) if (v) s += '<line class="gl" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + y0 + '" y2="' + y1 + '" opacity=".7"/>';
    for (v = -Math.floor(yr / 2) * 2; v <= yr; v += 2) if (v) s += '<line class="gl" x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" opacity=".7"/>';
    for (v = -Math.floor(xr / 2) * 2; v <= xr; v += 2) s += '<text class="tk" x="' + X(v).toFixed(1) + '" y="' + (y1 + 14) + '" text-anchor="middle">' + (v ? T.sg(v, 0) : '0') + '</text>';
    for (v = -Math.floor(yr / 2) * 2; v <= yr; v += 2) s += '<text class="tk" x="' + (x0 - 7) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + (v ? T.sg(v, 0) : '0') + '</text>';
    s += '<g clip-path="url(#oc' + uid + ')">';
    [-12, -8, -4, 0, 4, 8, 12].forEach(function (c) { s += '<line class="' + (c ? 'iso' : 'iso0') + '" x1="' + X(c + yr) + '" y1="' + Y(-yr) + '" x2="' + X(c - yr) + '" y2="' + Y(yr) + '"/>'; });
    s += '</g>';
    /* three iso labels (net −8, 0, +8), clear of the quadrant labels: where the line meets the right or left edge, else the
       top edge, else on the line just below the top quadrant labels */
    [-8, 0, 8].forEach(function (c) {
      var lx, ly, anc, mid = function (y) { return y > y0 + 36 && y < y1 - 24; }, yy = yr - (48 / (Hh - mt - mb)) * 2 * yr;
      if (c - xr >= -yr && c - xr <= yr && mid(Y(c - xr) - 5)) { lx = x1 - 4; ly = Y(c - xr) - 5; anc = 'end'; }
      else if (c + xr >= -yr && c + xr <= yr && mid(Y(c + xr) - 5)) { lx = x0 + 4; ly = Y(c + xr) - 5; anc = 'start'; }
      else if (c - yr >= -xr && c - yr <= xr && X(c - yr) + 4 > x0 + 120 && X(c - yr) + 4 < x1 - 120) { lx = X(c - yr) + 4; ly = y0 + 10; anc = 'start'; }
      else if (c - yy > -xr && c - yy < xr - 2) { lx = X(c - yy) + 5; ly = Y(yy); anc = 'start'; }
      else return;
      s += '<text class="isol" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anc + '">NET ' + (c ? T.sg(c, 0) : '0') + '</text>';
    });
    s += '<line class="ax" x1="' + cx + '" x2="' + cx + '" y1="' + y0 + '" y2="' + y1 + '"/><line class="ax" x1="' + x0 + '" x2="' + x1 + '" y1="' + cy + '" y2="' + cy + '"/>';
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="none" stroke="var(--ln2)"/>';
    s += '<text class="q qg" x="' + (x1 - 10) + '" y="' + (y0 + 24) + '" text-anchor="end">TWO-WAY</text><text class="q" x="' + (x0 + 10) + '" y="' + (y0 + 24) + '">DEFENSE-LED</text>' +
      '<text class="q" x="' + (x1 - 10) + '" y="' + (y1 - 10) + '" text-anchor="end">OFFENSE-LED</text><text class="q qb" x="' + (x0 + 10) + '" y="' + (y1 - 10) + '">NEITHER END</text>';
    s += '<text class="at" x="' + x1 + '" y="' + (Hh - 3) + '" text-anchor="end">OFFENSE →</text><text class="at" transform="translate(10 ' + y0 + ') rotate(-90)" text-anchor="end">DEFENSE →</text>';
    var R = Math.max(9, Math.min(13, Math.round(Math.min(W, Hh) / 42)));
    /* where each team was: a dashed ghost disc, then an arrow from it to the team's disc edge (under the discs) */
    var big = pts.filter(function (p) { return p.tx != null; }).sort(function (a, b) { return Math.abs(b.dn) - Math.abs(a.dn); }).slice(0, 4).map(function (p) { return p.tri; });
    pts.forEach(function (p) {
      if (p.tx == null) return;
      var ax = X(p.tx), ay = Y(p.ty), bx = X(p.x), by = Y(p.y), dx = bx - ax, dy = by - ay, L = Math.sqrt(dx * dx + dy * dy), up = p.dn >= 0;
      if (L < 1.5 || Math.abs(p.dn) < 0.05) return;
      var ex = L > R + 2 ? bx - dx / L * (R + 1) : bx, ey = L > R + 2 ? by - dy / L * (R + 1) : by;
      s += '<circle class="gh" cx="' + ax.toFixed(1) + '" cy="' + ay.toFixed(1) + '" r="' + R + '" fill="none" stroke="' + T.color(p.tri) + '" stroke-opacity=".75" stroke-dasharray="2 2"/>' +
        '<circle class="tl" cx="' + ax.toFixed(1) + '" cy="' + ay.toFixed(1) + '" r="2" style="fill:var(' + (up ? '--up' : '--dn') + ')"/>';
      if (L > R + 2) s += '<line class="ar ' + (up ? 'up' : 'dn') + '" x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" marker-end="url(#a' + (up ? 'u' : 'd') + uid + ')"/>';
    });
    /* tricode under a disc only where no other disc sits within 2.2 R (the logo and the tip name the rest) */
    var crowded = function (p) { var px = X(p.x), py = Y(p.y); return pts.some(function (q) { if (q === p) return false; var dx = X(q.x) - px, dy = Y(q.y) - py; return dx * dx + dy * dy < 2.2 * R * 2.2 * R; }); };
    pts.slice().sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); }).forEach(function (p) {
      var l = T.LOGO[p.tri], px = X(p.x), py = Y(p.y), col = T.color(p.tri);
      var tip = '<b>' + p.tri + '</b> ' + esc(p.t.city + ' ' + p.t.name) + ' · ' + p.t.w + '–' + p.t.l + '<br>net ' + T.sg(p.x + p.y, 1) + ' ' + T.rank(rk.net[p.tri]) + ' · off ' + T.sg(p.x, 1) + ' ' + T.rank(rk.off[p.tri]) + ' · def ' + T.sg(p.y, 1) + ' ' + T.rank(rk.def[p.tri]) +
        (p.tx != null ? '<br>' + esc(wlab) + ': net ' + T.sg(p.dn, 1) + ' (off ' + T.sg(p.x - p.tx, 1) + ', def ' + T.sg(p.y - p.ty, 1) + ')' : '') + (p.t.pw != null ? '<br>projected ' + T.fx(p.t.pw, 1) + ' wins' : '');
      var lab = big.indexOf(p.tri) >= 0 && Math.abs(p.dn) >= 0.1 ? '<text class="dv ' + (p.dn >= 0 ? 'up' : 'dn') + '" x="' + (R + 3) + '" y="' + (-R + 4) + '">' + T.sg(p.dn, 1) + '</text>' : '';
      s += '<g class="mk" role="link" aria-label="' + esc(p.tri + ' ' + p.t.city + ' ' + p.t.name + ', offense ' + T.sg(p.x, 1) + ', defense ' + T.sg(p.y, 1)) + '" data-href="' + T.href('team', [p.tri]) + '" data-tip="' + esc(tip) + '" transform="translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ')">' +
        '<circle r="' + R + '" fill="' + col + '" fill-opacity=".28" stroke="' + col + '" stroke-opacity=".9" stroke-width="1.3"/>' +
        (l ? '<image href="' + T.lsrc(p.tri) + '" x="' + (-R + 3) + '" y="' + (-R + 3) + '" width="' + (2 * R - 6) + '" height="' + (2 * R - 6) + '"/>' : '') +
        (crowded(p) ? '' : '<text y="' + (R + 10) + '" text-anchor="middle">' + p.tri + '</text>') + lab + '</g>';
    });
    return s + '</svg>';
  }
  function arrowKey() {
    return '<svg width="40" height="14"><circle cx="7" cy="7" r="6" fill="none" style="stroke:var(--mu)" stroke-dasharray="2 2"/><circle cx="7" cy="7" r="2" style="fill:var(--up)"/><line x1="7" y1="7" x2="33" y2="7" style="stroke:var(--up)" stroke-width="2"/><path d="M31,3 L39,7 L31,11 z" style="fill:var(--up)"/></svg>';
  }

  /* ---------- game flow line for a final (H4 replaces the top-performer line): away lead above, home lead below ---------- */
  function flowSvg(g, home, away) {
    var f = g && g.flow; if (!f || f.length < 2) return '';
    var end = Math.max(2880, f[f.length - 1][0]), mx = Math.max(6, Math.max.apply(null, f.map(function (r) { return Math.abs(r[1]); }))), W = 200, H = 30, m = H / 2;
    var X = function (t) { return (t / end * W).toFixed(2); }, Y = function (v) { return (m + v / mx * (m - 1)).toFixed(2); };   // home margin > 0 -> below the line
    var d = 'M0,' + m, prev = 0, uid = String(Math.random()).slice(2, 8), best = [0, 0];
    f.forEach(function (r) { d += ' L' + X(r[0]) + ',' + Y(prev) + ' L' + X(r[0]) + ',' + Y(r[1]); prev = r[1]; if (Math.abs(r[1]) > Math.abs(best[1])) best = r; });
    d += ' L' + W + ',' + Y(prev);
    var area = d + ' L' + W + ',' + m + ' Z', qs = '', q;
    for (q = 720; q < end; q += q < 2880 ? 720 : 300) qs += '<line class="q" x1="' + X(q) + '" x2="' + X(q) + '" y1="0" y2="' + H + '" vector-effect="non-scaling-stroke"/>';
    var hiA = 0, hiH = 0; f.forEach(function (r) { if (-r[1] > hiA) hiA = -r[1]; if (r[1] > hiH) hiH = r[1]; });
    var tip = 'Score margin through the game<br>largest lead: ' + away + ' ' + hiA + ' · ' + home + ' ' + hiH;
    return '<span class="flow" data-tip="' + esc(tip) + '"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs>' +
      '<clipPath id="fa' + uid + '"><rect x="0" y="0" width="' + W + '" height="' + m + '"/></clipPath><clipPath id="fh' + uid + '"><rect x="0" y="' + m + '" width="' + W + '" height="' + m + '"/></clipPath></defs>' + qs +
      '<path d="' + area + '" clip-path="url(#fa' + uid + ')" fill="' + T.color(away) + '" fill-opacity=".55"/><path d="' + area + '" clip-path="url(#fh' + uid + ')" fill="' + T.color(home) + '" fill-opacity=".55"/>' +
      '<line class="z" x1="0" x2="' + W + '" y1="' + m + '" y2="' + m + '" vector-effect="non-scaling-stroke"/><path class="ln2" d="' + d + '" vector-effect="non-scaling-stroke"/></svg>' +
      '<span class="fl a">' + esc(away) + '</span><span class="fl h">' + esc(home) + '</span></span>';
  }

  /* ---------- leader boards (H7): three rows ---------- */
  var LROWS = [
    ['Per game <i>· min 10 GP, 15 MPG</i>', [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists'], ['stl', 'Steals'], ['blk', 'Blocks']]],
    ['Shooting <i>· same pool, attempt minimums per board</i>', [['fgp', 'FG%', function (r) { return r.fga >= 8; }, 'min 8 FGA'], ['tpp', '3P%', function (r) { return r.tpa >= 4; }, 'min 4 3PA'], ['ftp', 'FT%', function (r) { return r.fta >= 3; }, 'min 3 FTA'],
      ['ts', 'True shooting', function (r) { return r.fga >= 8; }, 'TS%'], ['efg', 'Effective FG%', function (r) { return r.fga >= 8; }, 'eFG%']]],
    ['Rating <i>· per 100 boards: min 250 possessions</i>', [['net', 'Net rating', null, 'per 100'], ['off', 'Offense', null, 'per 100'], ['def', 'Defense', null, 'per 100'], ['pm', 'Plus-minus', null, 'per game'], ['usg', 'Usage', null, 'USG%']]]
  ];
  var PCT = { fgp: 1, tpp: 1, ftp: 1, ts: 1, efg: 1, usg: 1 };
  function lfmt(k, v) { return !HX.num(v) ? DASH : PCT[k] ? T.fx(v, 1) + '%' : (k === 'net' || k === 'off' || k === 'def' || k === 'pm') ? T.sg(v, 1) : T.fx(v, 1); }
  function leaderTops(L) {
    var Q = [], R = [], tops = {};
    if (L && L.players) Q = Object.keys(L.players).filter(T.known).map(function (id) { return HX.row(id, L); }).filter(function (r) { return r.q; });
    R = T.POOL.filter(function (p) { return T.known(p.id); }).map(function (p) { return HX.row(p.id, L); });
    LROWS.forEach(function (row) {
      row[1].forEach(function (b) {
        var k = b[0], src = (k === 'net' || k === 'off' || k === 'def') ? R : Q;
        tops[k] = src.filter(function (r) { return HX.num(r[k]) && (!b[2] || b[2](r)); }).sort(function (a, c) { return c[k] - a[k]; }).slice(0, 5);
      });
    });
    return tops;
  }
  function board(b, rows) {
    var k = b[0], vals = rows.map(function (r) { return r[k]; }), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals.concat([PCT[k] ? mx * 0.8 : 0]));
    var head = '<h3>' + esc(b[1]) + '<a href="#/players/leaders">' + esc(b[3] || 'per game') + ' ›</a></h3>';
    if (!rows.length) return '<div class="bd">' + head + UI.empty('', 'No qualified players') + '</div>';
    var r0 = rows[0];
    var top = '<div class="top" data-href="' + T.href('player', [r0.id]) + '">' + UI.face(r0.id, 46) + '<span class="nm"><b>' + esc(r0.n) + '</b><span>' + UI.logo(r0.t, 14) + esc(r0.t || '') + (r0.gp ? ' · ' + r0.gp + ' GP' : '') + '</span></span><span class="v">' + lfmt(k, r0[k]) + '</span></div>';
    var rest = rows.slice(1).map(function (r, i) {
      var w = mx > mn ? clamp((r[k] - mn) / (mx - mn), 0.04, 1) * 100 : 50;
      return '<div class="ldr" data-href="' + T.href('player', [r.id]) + '"><span class="rk">' + (i + 2) + '</span>' + UI.face(r.id, 22, { logo: false }) + '<span class="nm">' + esc(HX.short(r.n)) + '</span><span class="v">' + lfmt(k, r[k]) + '</span><i class="b" style="width:calc((100% - 41px) * ' + (w / 100).toFixed(3) + ')"></i></div>';
    }).join('');
    return '<div class="bd">' + head + top + rest + '</div>';
  }

  function render(root, args, ctx) {
    css();
    var alive = true, stops = [];
    root.innerHTML = T.page({ crumbs: ['Today'], title: 'Today', sub: '<span>Loading the league…</span>' }) + UI.skel(120) + UI.skel(320);
    var safe = function (p) { return p.catch(function () { return null; }); };
    Promise.all([safe(T.stats()), safe(T.daily ? T.daily() : Promise.resolve(null)), safe(T.odds ? T.odds() : Promise.resolve(null))]).then(function (r) { if (alive && root.isConnected) draw(r[0], r[1], r[2]); });

    function draw(L, D, O) {
      var H = T.H, m = H.meta, asof = m.asof, today = asof || HX.todayET();   // "tonight" is relative to the data, not the wall clock
      var teams = H.teams.filter(function (t) { return t.r; }), byNet = teams.slice().sort(function (a, b) { return b.r[0] - a.r[0]; });
      var rk = { net: ranks(teams, function (t) { return t.r[0]; }), off: ranks(teams, function (t) { return t.r[1]; }), def: ranks(teams, function (t) { return t.r[2]; }) };
      var slate = T.slate(), d0 = slate.length ? slate[0].g.date : null, tonight = slate.filter(function (x) { return x.g.date === d0; });
      var fin = H.finals || [], lastDay = fin.length ? fin[fin.length - 1][0] : null, ln = fin.filter(function (f) { return f[0] === lastDay; });
      if (L && L.meta && L.meta.through && (!lastDay || L.meta.through > lastDay)) {   // stats may run a day ahead of the Desk finals
        lastDay = L.meta.through; ln = Object.keys(L.games).map(function (id) { var g = L.games[id]; return [g[0], g[1], g[2], g[3], g[4], id]; }).filter(function (f) { return f[0] === lastDay; });
      }
      var through = (L && L.meta && L.meta.through) || m.wl_thru || lastDay;
      if (D && D.meta && D.meta.asof !== asof) D = null;   // a stale daily file must not draw arrows to the wrong place
      var OS = {}; if (O && O.sched) Object.keys(O.sched).forEach(function (tri) { O.sched[tri].forEach(function (r) { if (r[3] === 'H') OS[r[0]] = r; }); });   // model totals by game id
      var V = T.vegas, von = V && V.on();
      /* the reference day: once the as-of day's finals are in, "tonight" is the next day (data-relative, not the wall clock) */
      var ref = lastDay && lastDay >= today ? HX.addDays(lastDay, 1) : today;

      /* ---------- header (H1: no tile row, no number strip; the league environment sits on the ladder's meta) ---------- */
      var sub = '<span>' + esc(T.day(ref)) + '</span><span class="m">' + (through === asof ? 'results and ratings thru ' + esc(T.day(through)) : 'results thru ' + esc(T.day(through)) + ' · ratings ' + esc(T.day(asof))) + '</span>';
      var html = T.page({ crumbs: ['Today'], title: 'Today', sub: sub });
      var env = L && L.lg && HX.num(L.lg.ortg) ? ' · <span data-tip="' + esc('League points per 100 possessions and true shooting' + (HX.num(L.lg.ts0) ? ' (TS% ' + T.sg(L.lg.ts - L.lg.ts0, 1) + ' vs 2025-26)' : '')) + '">league ' + T.fx(L.lg.ortg, 1) + ' pts / 100, ' + T.fx(L.lg.ts, 1) + '% TS</span>' : '';

      /* ---------- league ladder ---------- */
      var top = byNet[0], nx = byNet[1];
      var ixHead = top ? '<b>' + esc(top.city + ' ' + top.name) + '</b> lead at <b>' + T.sg(top.r[0], 1) + '</b> per 100' + (nx ? ', ' + T.fx(top.r[0] - nx.r[0], 1) + ' clear of the <b>' + esc(nx.name) + '</b>.' : '.') : 'No team ratings yet.';
      html += UI.section({ label: 'League <i>· net rating, every team</i>', meta: UI.asof(asof) + env, head: ixHead, body: '<div class="lad" id="td-lad"></div>' });

      /* ---------- tonight + last night ---------- */
      var slHead = '', slBody = '', nLock = 0, comLock = true;
      var wide = tonight.length > 4 && ln.length < 3;   // round 4: long slate, short results day -> slate full width, results as a row beneath
      if (d0) {
        var close = tonight.filter(function (x) { return x.p != null; }).sort(function (a, b) { return Math.abs(a.p - 0.5) - Math.abs(b.p - 0.5); })[0];
        var big = tonight.filter(function (x) { return x.m != null; }).sort(function (a, b) { return Math.abs(b.m) - Math.abs(a.m); })[0];
        var nG = '<b>' + tonight.length + '</b> game' + (tonight.length === 1 ? '' : 's');
        if (tonight.length > 1 && close && big && close !== big) slHead = nG + '; tightest <b>' + close.g.away + ' at ' + close.g.home + '</b>, biggest favourite <b>' + esc(V.spread(big.g.home, big.g.away, big.m)) + '</b>.';
        else if (big) slHead = nG + '; ' + (tonight.length > 1 ? 'biggest favourite ' : '') + '<b>' + esc(V.spread(big.g.home, big.g.away, big.m)) + '</b>' + (tonight.length === 1 ? ' at ' + big.g.home : '') + '.';
        else slHead = nG + '.';
        nLock = tonight.filter(function (x) { return x.locked; }).length; comLock = nLock * 2 >= tonight.length;
        slBody = '<div class="slate' + (wide ? ' w4' : '') + '">' + tonight.map(function (x) {
          var g = x.g, p = x.p, fav = p == null ? (x.m == null ? null : x.m >= 0 ? g.home : g.away) : p >= 0.5 ? g.home : g.away;
          var row = function (tri, pv, isFav) {
            var tm = T.TM[tri], pc = pv == null ? DASH : von ? V.american(pv) : T.pct(pv);
            return '<div class="tmr" style="--tc:' + T.color(tri) + '">' + UI.logo(tri, 28) + '<span class="tri">' + tri + '</span><span class="rec">' + (tm ? tm.w + '–' + tm.l : '') + '</span><span class="pc' + (isFav ? ' fav' : '') + '">' + pc + '</span></div>';
          };
          var tot = g.fx && g.fx.tot != null ? g.fx.tot : OS[g.id] && OS[g.id][6] != null ? OS[g.id][6] : null;
          var line = x.m == null ? '' : '<div class="ln"><span>Spread</span><b>' + esc(V.line(g.home, g.away, x.m)) + T.dmark('game', g.id, 'm', { n: 1 }) + (von ? V.tag() : '') + '</b>' +
            (tot != null ? '<span>Total</span><b>' + (von ? esc(V.total(tot)) : T.fx(tot, 1)) + '</b>' : '<span></span><span></span>') + '</div>';
          var injs = injuries(g.away).map(function (j) { j.tri = g.away; return j; }).concat(injuries(g.home).map(function (j) { j.tri = g.home; return j; })), mv = biggestMove(g), av = '';
          if (injs.length) {
            var byT = {}; injs.forEach(function (j) { (byT[j.tri] = byT[j.tri] || []).push(j); });
            av += '<i class="o">Out</i><span class="who">' + Object.keys(byT).map(function (tri) {
              return '<span class="t">' + UI.logo(tri, 13) + byT[tri].map(function (j) { return '<span data-tip="' + esc(j.n + ': ' + j.s + (j.back ? ', expected back ' + T.day(j.back) : '')) + '">' + T.plink(j.id, HX.last(j.n)) + (/doubt/i.test(j.s) ? '<em>doubtful</em>' : '') + '</span>'; }).join(', ') + '</span>';
            }).join('') + '</span>';
          }
          if (mv) {
            av += '<i>Watch</i><span class="who" data-tip="' + esc('If ' + mv.p.name + ' plays, the line moves ' + mv.sw.toFixed(1) + ' points (our model: ' + T.pct(mv.p.pi) + ' chance he plays)') + '">' + UI.logo(mv.p.tri, 13) + T.plink(mv.p.pid, HX.short(mv.p.name)) +
              '<em>' + T.pct(mv.p.pi) + ' to play · moves the line ' + mv.sw.toFixed(1) + '</em></span>';
          }
          /* the kind most cards share is stated once in the section meta; only the odd ones out carry a tag (round 4) */
          var tag = x.locked === comLock ? '' : x.locked ? '<span class="tag am" data-tip="Our pick, saved before tip-off">Our pick</span>' : '<span class="tag" data-tip="An early number: it can still move before tip-off">Early</span>';
          var pb = p != null ? '<span class="wpb"><i style="flex:' + (1 - p).toFixed(3) + ';background:' + T.color(g.away) + '"></i><i style="flex:' + p.toFixed(3) + ';background:' + T.color(g.home) + '"></i></span>' : '';
          return '<div class="gc" data-href="' + T.href('game', [g.id]) + '"><div class="gch"><span>' + esc(T.tipET(g.utc)) + ' ET</span><span class="sp1"></span>' + tag + '</div>' +
            row(g.away, p == null ? null : 1 - p, fav === g.away) + row(g.home, p, fav === g.home) + pb + line + (av ? '<div class="avl">' + av + '</div>' : '') + '</div>';
        }).join('') + '</div>';
      } else { slHead = 'No games on the schedule.'; slBody = UI.empty('No games scheduled', ''); }
      var homeW = ln.filter(function (f) { return f[3] > f[4]; }).length;
      var lnHead = ln.length ? '<b>' + ln.length + '</b> final' + (ln.length === 1 ? '' : 's') + '; home teams went ' + homeW + '–' + (ln.length - homeW) + '.' : 'No results yet this season.';
      var lnBody = ln.length ? '<div class="fins' + (wide ? ' w4' : '') + '">' + ln.map(function (f) {
        var id = f[5] || T.gidFor(f[0], f[1], f[2]), hw = f[3] > f[4];
        var row = function (tri, sc, w) { var tm = T.TM[tri]; return '<div class="tmr' + (w ? ' w' : '') + '" style="--tc:' + T.color(tri) + '">' + UI.logo(tri, 28) + '<span class="tri">' + tri + '</span><span class="rec">' + (tm ? tm.w + '–' + tm.l : '') + '</span><span class="sc">' + sc + '</span></div>'; };
        return '<div class="gc fin"' + (id ? ' data-href="' + T.href('game', [id]) + '" data-gid="' + esc(id) + '"' : '') + '><div class="gch"><span class="st">Final</span><span class="sp1"></span></div>' +
          row(f[2], f[4], !hw) + row(f[1], f[3], hw) + '<span class="flow sk"></span></div>';
      }).join('') + '</div>' : UI.empty('No finals yet', '');
      /* section labels carry the day: "Tonight · Sat 5 Dec", "Last night · Fri 4 Dec" (both relative to ref) */
      var dayLab = function (d, word) { var r = rel(d, ref); return (r === T.day(d) ? word : r) + ' <i>· ' + esc(T.day(d)) + '</i>'; };
      var kindNote = !d0 ? 'our model' : comLock ? 'our picks before tip-off' : 'our model, early numbers';
      html += (wide ? '' : '<div class="two">') + UI.section({ label: d0 ? dayLab(d0, 'Next games') : 'Tonight', meta: UI.asof(asof, 'forecasts ') + ' · ' + (von ? 'fair odds, our model' : kindNote), head: slHead, body: slBody, id: 'td-slate' }) +
        UI.section({ label: lastDay ? dayLab(lastDay, 'Latest results') : 'Last night', meta: UI.asof(lastDay, 'final '), head: lnHead, body: lnBody, id: 'td-last' }) + (wide ? '' : '</div>');

      /* ---------- offense × defense map + movers ---------- */
      var mapPts = function (mode) {
        return teams.map(function (t) {
          var p = { tri: t.tri, t: t, x: t.r[1], y: t.r[2] }, s = D && HX.daily(D, 'team', t.tri), k = null;
          if (s) {
            var n = s.o.length;
            if (mode === 'g') { var lg = T.LAST[t.tri], ld = lg ? lg[0] : null; if (L && L.teams && L.teams[t.tri] && L.teams[t.tri].log.length) { var lr = L.teams[t.tri].log; ld = lr[lr.length - 1][1]; } if (ld) k = HX.dIdx(D, ld); }
            else k = n - 1 - +mode;
            if (k != null && k >= 0 && k < n - 1) { p.tx = s.o[k] + s.adj[0]; p.ty = s.d[k] + s.adj[1]; p.dn = (p.x + p.y) - (p.tx + p.ty); }   // same next-game lineup step at both ends: the arrow is the move from games
          }
          return p;
        });
      };
      var wlab = function (mode) { return mode === 'g' ? 'since its last game' : 'over ' + mode + ' days'; };
      var mapHead = function (pts, mode) {
        var both = teams.filter(function (t) { return t.r[1] > 0 && t.r[2] > 0; });
        var mv = pts.filter(function (p) { return p.dn != null; }).sort(function (a, b) { return Math.abs(b.dn) - Math.abs(a.dn); })[0];
        return '<b>' + both.length + '</b> team' + (both.length === 1 ? ' is' : 's are') + ' above average at both ends' +
          (mv ? '; the <b>' + esc(mv.t.name) + '</b> moved most ' + (mode === 'g' ? 'last game' : 'in ' + mode + ' days') + ' (' + T.sg(mv.dn, 1) + ').' : '.');
      };
      var pts0 = mapPts(MAPW);
      var mapSeg = D ? UI.seg('mw', MAPW, [['g', 'Last game'], ['7', '7D'], ['30', '30D']]) : '';
      var mapFoot = '<div class="mapf">' + (D ? '<span class="k">' + arrowKey() + '<span id="td-mapk">move ' + esc(wlab(MAPW)) + '</span></span>' : '') + '<span>dashed lines: equal net rating</span></div>';
      var mv = movers(MV, D);
      html += '<div class="two">' + UI.section({ label: 'Offense × defense', meta: UI.asof(asof), right: mapSeg, head: '<span id="td-maph">' + mapHead(pts0, MAPW) + '</span>', body: '<div class="odm" id="td-map"></div>' + mapFoot }) +
        UI.section({ label: 'Movers <i>· net rating</i>', meta: UI.asof((D && D.meta.asof) || (H.pd && H.pd.last) || asof, 'daily '), right: UI.seg('mv', MV, [['7', '7D'], ['30', '30D'], ['proj', 'Vs preseason']]), head: '<span id="td-mvh">' + moversHead(mv, MV) + '</span>', body: '<div id="td-mv">' + moversHtml(mv, MV) + '</div>' }) + '</div>';

      /* ---------- leaders: three rows ---------- */
      var tops = leaderTops(L), lbHead;
      if (tops.pts && tops.pts[0]) {
        var p0 = tops.pts[0], p1 = tops.pts[1];
        lbHead = '<b>' + esc(p0.n) + '</b> leads the scoring race at <b>' + T.fx(p0.pts, 1) + '</b>' + (p1 ? ', ' + T.fx(p0.pts - p1.pts, 1) + ' ahead of <b>' + esc(p1.n) + '</b>.' : '.');
        if (lbHead.replace(/<[^>]+>/g, '').length > 90 && p1) lbHead = '<b>' + esc(p0.n) + '</b> leads the scoring race at <b>' + T.fx(p0.pts, 1) + '</b>, ' + T.fx(p0.pts - p1.pts, 1) + ' clear.';
      } else lbHead = 'Leaders appear once box scores are loaded.';
      /* H7: three rows on desktop; on a phone rows 2-3 fold into <details> (closed) so the page ends sooner */
      var wide = !window.matchMedia || window.matchMedia('(min-width: 761px)').matches;
      var lbBody = LROWS.map(function (row, i) {
        var boards = '<div class="boards" style="--n:' + row[1].length + '">' + row[1].map(function (b) { return board(b, tops[b[0]] || []); }).join('') + '</div>';
        return i ? '<details class="lrow"' + (wide ? ' open' : '') + '><summary class="lrl">' + row[0] + '</summary>' + boards + '</details>' : '<div class="lrow"><div class="lrl">' + row[0] + '</div>' + boards + '</div>';
      }).join('');
      html += UI.section({ label: 'Leaders <i>· ' + esc((L && L.meta && L.meta.season) || m.season || '') + '</i>', meta: UI.asof(through, 'thru '), head: lbHead, body: lbBody });

      root.innerHTML = html;

      /* ladder + map (need width) */
      stops.push(UI.mount(root.querySelector('#td-lad'), function (w) { return ladder(teams, rk, w); }));
      var mapStop = UI.mount(root.querySelector('#td-map'), function (w) { return odMap(mapPts(MAPW), w, rk, wlab(MAPW)); });
      stops.push(function () { mapStop(); });
      UI.onSeg(root, 'mw', function (v) {
        MAPW = v; var el = root.querySelector('#td-map'); mapStop(); el.innerHTML = '';
        mapStop = UI.mount(el, function (w) { return odMap(mapPts(MAPW), w, rk, wlab(MAPW)); });
        root.querySelector('#td-maph').innerHTML = mapHead(mapPts(MAPW), MAPW); var k = root.querySelector('#td-mapk'); if (k) k.textContent = 'move ' + wlab(MAPW);
      });
      /* movers window */
      UI.onSeg(root, 'mv', function (v) { MV = v; var x = movers(MV, D); root.querySelector('#td-mv').innerHTML = moversHtml(x, MV); root.querySelector('#td-mvh').innerHTML = moversHead(x, MV); });
      /* last night: a flow line per final, and the line of the night in the headline (from the game boxes) */
      var cards = root.querySelectorAll('.fin[data-gid]'), best = [];
      var jobs = Array.prototype.map.call(cards, function (c) {
        return T.statsG(c.dataset.gid).catch(function () { return null; }).then(function (g) {
          if (!alive) return;
          var sk = c.querySelector('.flow.sk'), f = g ? flowSvg(g, g.home, g.away) : '';
          if (sk) { if (f) sk.outerHTML = f; else sk.remove(); }
          if (g && g.q && g.q[0] && g.q[0].length > 4) { var st = c.querySelector('.gch .st'); if (st) st.textContent = 'Final / ' + (g.q[0].length > 5 ? (g.q[0].length - 4) + 'OT' : 'OT'); }
          if (!g || !g.box) return;
          Object.keys(g.box).forEach(function (tri) { g.box[tri].forEach(function (b) { best.push({ b: b, tri: tri, v: HX.gmsc(b) }); }); });
        });
      });
      Promise.all(jobs).then(function () {
        if (!alive || !best.length) return;
        best.sort(function (a, b) { return b.v - a.v; });
        var x = best[0], h = root.querySelector('#td-last .sxhl');
        var t = '<b>' + esc(x.b[1]) + '</b> had the line of the night: ' + esc(HX.line(x.b)) + '.';
        if (h && t.replace(/<[^>]+>/g, '').length <= 90) h.innerHTML = t;
      });
    }
    return function () { alive = false; stops.forEach(function (f) { f(); }); };
  }

  T.view('today', { title: 'Today', nav: 'today', render: render });
})();
