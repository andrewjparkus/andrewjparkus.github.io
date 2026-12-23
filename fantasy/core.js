/* Fantasy Terminal core: fantasy data layer (players, teams, schedule, lazy draw bank), fantasy primitives (rank, score,
   dist, zcell, asof, rng) and the correlated week simulator (T.simTotals / T.simWeek), plus the shell in Hoops Terminal 3's
   idiom (6 Dec 2026): theme, router + page header (T.page) + split workspace, search / command line, quiet keys, slate
   strip, since-last-visit deltas, data refresh, T.chart. Components live in ui.js (window.UI). Views register with
   T.view(CODE, {name, desc, render(root, args, ctx)}) in views/*.js. CONTRACT.md is the API; work/SHELL.md the view guide. */
/* pre-paint theme: this file loads in <head>; ?theme=paper|terminal overrides (headless screenshots), else localStorage ft.theme */
(function () {
  var t = null, m = /[?&]theme=(paper|terminal)/.exec(location.search);
  try { t = m ? m[1] : localStorage.getItem('ft.theme'); } catch (e) { }
  document.documentElement.setAttribute('data-theme', t === 'paper' ? 'paper' : 'terminal');
})();
(function () {
  'use strict';
  var T = window.T = {}, F, MINUS = '−', DASH = '—';

  /* ---------- formatting ---------- */
  T.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  T.sg = function (v, n) { if (v == null || isNaN(v)) return DASH; n = n == null ? 2 : n; var s = Math.abs(v).toFixed(n); return (+s === 0 ? '' : v > 0 ? '+' : MINUS) + s; };
  T.fx = function (v, n) { return v == null || isNaN(v) ? DASH : (v < 0 ? MINUS : '') + Math.abs(v).toFixed(n == null ? 1 : n); };
  T.pct = function (p, n) { return p == null ? DASH : (p * 100).toFixed(n || 0) + '%'; };
  T.cls = function (v, eps) { return v == null ? '' : v > (eps || 0) ? 'up' : v < -(eps || 0) ? 'dn' : ''; };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function farFromAsof(x) { var a = T.meta && (T.meta.asof || T.meta.today); if (!a) return false; var b = Date.parse(String(a).slice(0, 10) + 'T12:00:00Z'); return !isNaN(b) && Math.abs(x - b) > 300 * 864e5; }
  /* 'Tue 2 Dec'; T.day(d, true) adds the year ('Tue 2 Dec '26'); it is added on its own when d is 300+ days from the as-of date */
  T.day = function (d, yr) {
    if (!d) return DASH; var x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); if (isNaN(x)) return DASH;
    var s = DOW[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()];
    return yr === true || (yr !== false && farFromAsof(+x)) ? s + " '" + String(x.getUTCFullYear()).slice(2) : s;
  };
  T.dayY = function (d) { if (!d) return DASH; var x = new Date(d.slice(0, 10) + 'T12:00:00Z'); return x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  T.tipET = function (utc) { if (!utc) return ''; try { return new Date(utc).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase(); } catch (e) { return ''; } };
  T.dayN = function (n) { return new Date(Date.UTC(2010, 0, 1) + n * 864e5).toISOString().slice(0, 10); };   // daily-series day number -> ISO date
  T.ordinal = function (n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  T.MINUS = MINUS; T.DASH = DASH;

  /* ---------- data: window.FT from export.py (CONTRACT.md §2). After boot players are objects (T.P[id]). ---------- */
  function unpack(s) {   // kept from the terminal core (export pack() format); the fantasy export does not use it today
    if (typeof s !== 'string') return s;
    var out = [], i = 0, n = s.length, c, v = 0, z, r;
    function ix() { var k = s.charCodeAt(i++) - 35; return k > 57 ? k - 1 : k; }
    function vi() { var x = 0, m = 1, d; for (;;) { d = ix(); if (d < 45) return x + d * m; x += (d - 45) * m; m *= 45; } }
    while (i < n) {
      c = ix();
      if (c <= 80) out.push(v = c - 40);
      else if (c === 82) { z = vi(); out.push(v = z % 2 ? -(z + 1) / 2 : z / 2); }
      else for (r = vi(); r > 0; r--) out.push(v);
    }
    return out;
  }
  T.unpack = unpack;
  function fold(s) { return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s; }
  T.fold = fold;

  /* stat vocabulary (fantasy names, as in the fantasy kit) */
  var STATS = ['pts', 'reb', 'ast', 'fg3', 'stl', 'blk', 'tov', 'fgm', 'fga', 'ftm', 'fta'];
  T.STATS = STATS;
  T.SLAB = { pts: 'PTS', reb: 'REB', ast: 'AST', fg3: '3PM', stl: 'STL', blk: 'BLK', tov: 'TO', fgm: 'FGM', fga: 'FGA', ftm: 'FTM', fta: 'FTA', oreb: 'OREB', dreb: 'DREB', pf: 'PF', min: 'MIN', fp: 'FPTS', gp: 'GP', fgp: 'FG%', ftp: 'FT%', pra: 'PRA' };
  /* ESPN default H2H points scoring */
  T.ESPN = { pts: 1, fg3: 1, fga: -1, fgm: 2, fta: -1, ftm: 1, reb: 1, ast: 2, stl: 4, blk: 4, tov: -2 };
  /* the nine categories in ESPN's order; pct cats are ratios of summed makes/attempts; inv = lower wins (TO) */
  T.CATS9 = [
    { k: 'fgp', l: 'FG%', pct: true, num: 'fgm', den: 'fga' }, { k: 'ftp', l: 'FT%', pct: true, num: 'ftm', den: 'fta' },
    { k: 'fg3', l: '3PM' }, { k: 'reb', l: 'REB' }, { k: 'ast', l: 'AST' }, { k: 'stl', l: 'STL' }, { k: 'blk', l: 'BLK' },
    { k: 'tov', l: 'TO', inv: true }, { k: 'pts', l: 'PTS' }];
  T.cats = T.CATS9;
  T.cat = function (k) { return T.CATS9.filter(function (c) { return c.k === k; })[0] || null; };
  /* T.score(line, scoring) -> fantasy points of a stat line ({pts, reb, …} fantasy names); scoring defaults to T.ESPN */
  T.score = function (line, w) { w = w || T.ESPN; var s = 0, k; for (k in w) s += (w[k] || 0) * (+line[k] || 0); return s; };

  function init(data) {
    F = T.F = data;
    var pl = data.players;
    if (pl && !Array.isArray(pl) && pl.k) F.players = pl.r.map(function (r) { var o = {}; pl.k.forEach(function (k, i) { o[k] = r[i]; }); return o; });
    T.meta = F.meta; T.P = {}; T.TM = {}; T.G = F.games; T.W = F.weeks; T.MINOR = F.minor || {}; T.INJR = F.injr || {}; T.FWD = F.fwd || {}; T.BL = F.blend || {};
    T.COLORS = {};
    F.teams.forEach(function (t, i) {
      T.TM[t.tri] = t; t.ix = i; T.COLORS[t.tri] = t.color;
      t.games = (t.g || []).map(function (x) { var g = F.games[x[0]], home = g.h === t.tri; return { i: x[0], g: g, d: g.d, home: home, opp: home ? g.a : g.h, b2b: !!x[1], f: !!g.f, p: g.p == null ? null : home ? g.p : 1 - g.p }; });
    });
    F.players.forEach(function (p) {
      T.P[p.id] = p;
      var w = fold(String(p.n || '').toLowerCase()).split(/[\s\-.']+/).filter(Boolean);
      p.ini = w.map(function (x) { return x.charAt(0); }).join(''); p.fn = w.join(' ');
      var t = T.TM[p.t];
      p.games = t ? t.games.map(function (tg, j) { return { i: tg.i, g: tg.g, d: tg.d, home: tg.home, opp: tg.opp, b2b: tg.b2b, f: tg.f, p: tg.p, pp: p.av && p.av[j] != null ? p.av[j] : 1 }; }) : [];
    });
    T.POOL = F.players.slice().sort(function (a, b) { return b.fp - a.fp; });
    T.LOGO = window.HOOPS_LOGOS || {};
  }

  /* ---------- dates, weeks, schedule ---------- */
  T.isoET = function () { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  /* today (ET) for "remaining games": the later of the real ET date and the export's own today */
  T.today = function () { var a = T.meta.today || T.meta.desk_asof, b = T.isoET(); return b > a ? b : a; };
  /* week index (into T.W, Mon–Sun) holding date d (default today); -1 past the window */
  T.week = function (d) { d = d || T.today(); for (var i = 0; i < T.W.length; i++) if (d >= T.W[i].s && d <= T.W[i].e) return i; return d < T.W[0].s ? 0 : -1; };
  T.weekLabel = function (i) { var w = T.W[i]; return w ? T.day(w.s).slice(4) + ' – ' + T.day(w.e).slice(4) : DASH; };
  /* {from, to}: opts {week | weeks:[…] | from, to, remaining (default true: from >= today)} */
  function range(o) {
    o = o || {}; var from, to, last = T.W[T.W.length - 1].e;
    if (o.from || o.to) { from = o.from || T.today(); to = o.to || last; }
    else { var cw = Math.max(0, T.week()), ws = o.weeks || [o.week != null ? o.week : cw]; from = T.W[Math.min.apply(null, ws)].s; to = T.W[Math.max.apply(null, ws)].e; }
    if (o.remaining !== false) { var td = T.today(); if (td > from) from = td; }
    return { from: from, to: to };
  }
  T.range = range;
  /* Cup knockout games (meta.cup) whose teams are not set yet: they are not in T.G, so every week tool undercounts the
     candidate teams. These say so where a week or a team's games are shown (QA 6 Dec).
     T.cupIn(from, to) -> cup entries dated in [from, to] (ISO dates; to defaults to from)
     T.cupP(tri, c) -> the team's P(plays that game) from the candidate list (null = not a candidate or unknown)
     T.cupNote(tri, from, to) -> '+ possible Cup semifinal 8 Dec (P 73%)' for a candidate team, else ''
     T.cupWeek(from, to) -> 'Not counted: Cup semifinal Tue 8 Dec (2 games, teams TBD).' for a week holding one, else '' */
  T.cupIn = function (a, b) { b = b || a; return ((T.meta && T.meta.cup) || []).filter(function (c) { return c.d >= a && c.d <= b; }); };
  T.cupP = function (tri, c) { var v = c && c.cand ? c.cand[tri] : null; return v == null ? null : v; };
  T.cupNote = function (tri, a, b) {
    return T.cupIn(a || T.today(), b || '9999-12-31').filter(function (c) { var v = T.cupP(tri, c); return v != null && v > 0; }).map(function (c) {
      var v = T.cupP(tri, c); return '+ possible ' + c.l + ' ' + T.day(c.d).slice(4) + (v < 1 ? ' (P ' + Math.round(v * 100) + '%)' : '');
    }).join('; ');
  };
  T.cupWeek = function (a, b) {
    var L = T.cupIn(a, b); if (!L.length) return '';
    return 'Not counted: ' + L.map(function (c) { return c.l + ' ' + T.day(c.d) + ' (' + c.n + ' game' + (c.n === 1 ? '' : 's') + ', teams TBD)'; }).join('; ') + '.';
  };
  /* T.cupMeta(from, to) -> a short section-meta item ('Cup semifinal 8 Dec not counted') whose tooltip names the candidates
     and their P(advance), or '' when the range holds no unset Cup game */
  T.cupMeta = function (a, b) {
    var L = T.cupIn(a, b); if (!L.length) return '';
    var tip = L.map(function (c) {
      var cand = Object.keys(c.cand || {}).filter(function (k) { return c.cand[k] == null || c.cand[k] > 0; }).sort(function (x, y) { return (c.cand[y] || 0) - (c.cand[x] || 0); });
      return c.l + ' ' + T.day(c.d) + ': ' + c.n + ' game' + (c.n === 1 ? '' : 's') + ' with teams not set, so not in the schedule counts. Candidates, P(advance): ' + cand.map(function (k) { return k + (c.cand[k] == null ? '' : ' ' + Math.round(c.cand[k] * 100) + '%'); }).join(', ') + ' (results through ' + T.day(T.meta.results_thru) + ').';
    }).join(' ');
    return '<span class="asof cupm" data-tip="' + T.esc(tip) + '">' + T.esc(L.map(function (c) { return c.l + ' ' + T.day(c.d).slice(4); }).join(', ')) + ' not counted</span>';
  };
  /* team games in range: [{i (index in T.G), g, d, home, opp, b2b, f (final), p (team win prob, Desk)}] */
  T.teamSched = function (tri, o) { var t = T.TM[tri]; if (!t) return []; var R = range(o), all = o && o.remaining === false; return t.games.filter(function (x) { return x.d >= R.from && x.d <= R.to && (all || !x.f); }); };
  /* a player's games in range, same rows plus pp = P(plays) from the availability chain (CONTRACT §2.3) */
  T.pgames = function (p, o) { if (typeof p !== 'object') p = T.P[p]; if (!p) return []; var R = range(o), all = o && o.remaining === false; return p.games.filter(function (x) { return x.d >= R.from && x.d <= R.to && (all || !x.f); }); };
  T.expGames = function (p, o) { return T.pgames(p, o).reduce(function (s, x) { return s + (x.pp == null ? 1 : x.pp); }, 0); };
  /* per-game projection (played-conditional): the forward run's when it covers game gi, else the latest-run mean */
  T.proj = function (p, gi) {
    if (typeof p !== 'object') p = T.P[p]; if (!p) return null;
    var g = gi != null ? T.G[gi] : null, f = g && T.FWD[g.id] && T.FWD[g.id][p.id], o;
    if (f && T.meta.fwd) { o = { src: 'fwd' }; T.meta.fwd.k.forEach(function (k, i) { o[k] = f[i]; }); }
    else { o = { src: 'run', fp: p.fp, min: p.min[0], pp: p.pp }; STATS.forEach(function (s) { o[s] = p.s[s]; }); }
    /* ladder blend (CONTRACT 2.6): the export blended this game's row (the same one picked above) toward the prop ladders;
       fp becomes the blended number, fps keeps the sim's, nmk = ladders used (1-4). Per-stat numbers stay the sim's. */
    var b = g && T.BL[g.id] && T.BL[g.id][p.id];
    if (b && b[0] != null) { o.fps = o.fp; o.fp = b[0]; o.nmk = b[1]; }
    return o;
  };
  T.slateDay = function (d) { d = d || T.today(); return T.G.filter(function (g) { return g.d === d; }); };
  /* my roster (R4): side A of MTCH's saved matchup (localStorage `ft.mtch` = {a, b, w, mode, src}) as player rows, or null when
     nothing is saved, the save is MTCH's own demo preset (src 'preset'), or no saved pid is in T.P. Read-only. */
  T.myRoster = function () {
    var o, out = [], seen = {};
    try { o = JSON.parse(localStorage.getItem('ft.mtch') || 'null'); } catch (e) { return null; }
    if (!o || !Array.isArray(o.a) || o.src === 'preset' || !T.P) return null;
    o.a.forEach(function (x) { var id = +x; if (id && T.P[id] && !seen[id]) { seen[id] = 1; out.push(T.P[id]); } });
    return out.length ? out : null;
  };
  /* minutes trend (R4) from p.gl (last <= 10 sim games he played, oldest first): mean minutes of his last 3 games vs the (up to 7)
     games before, and how his last 3 actual ESPN-point lines sat against the sim's projection for those games.
     -> {l3min, prev7min, dmin (l3min - prev7min), l3fpDiff (mean actual - projected FP, last 3; null if none), mins: [min, oldest first]}
     or null when he has fewer than 4 logged games (no baseline) or no log. */
  T.minTrend = function (p) {
    if (p != null && typeof p !== 'object') p = T.P && T.P[p];
    var gl = p && Array.isArray(p.gl) ? p.gl.filter(function (g) { return g && typeof g[3] === 'number' && isFinite(g[3]); }) : [];
    if (gl.length < 4) return null;
    var mean = function (a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; };
    var mins = gl.map(function (g) { return g[3]; }), l3 = gl.slice(-3), prev = gl.slice(-10, -3);
    var df = l3.filter(function (g) { return typeof g[4] === 'number' && typeof g[5] === 'number'; }).map(function (g) { return g[4] - g[5]; });
    var a = mean(l3.map(function (g) { return g[3]; })), b = mean(prev.map(function (g) { return g[3]; }));
    return { l3min: a, prev7min: b, dmin: a - b, l3fpDiff: df.length ? mean(df) : null, mins: mins };
  };
  /* first date on or after today with unplayed games (null when the window has none) */
  T.nextSlate = function () { var td = T.today(), ds = T.G.filter(function (g) { return g.d >= td && !g.f; }).map(function (g) { return g.d; }).sort(); return ds[0] || null; };
  /* T.findPlayers(q, {n (8), skip: [pid…], team (true: a tri matches the whole team)}) -> [player] for search boxes.
     Folded, punctuation-free; every token must hit the name; initials match ('sga'); word-start hits rank first, then FP/G. */
  T.findPlayers = function (q, o) {
    o = o || {}; var n = o.n || 8, skip = o.skip || [], out = [];
    q = fold(String(q || '').toLowerCase()).replace(/[\-.'’]/g, ' ').replace(/\s+/g, ' ').trim(); if (!q) return [];
    var toks = q.split(' '), tri = o.team && q.length === 3 ? q.toUpperCase() : null;
    T.POOL.forEach(function (p) {
      if (skip.indexOf(p.id) >= 0 || skip.indexOf(String(p.id)) >= 0) return;
      var s = tri && p.t === tri ? 1 : (q.length >= 2 && p.ini === q) || (' ' + p.fn).indexOf(' ' + q) >= 0 ? 0 :
        toks.every(function (t) { return p.fn.indexOf(t) >= 0; }) ? 2 : -1;
      if (s >= 0) out.push({ p: p, s: s });
    });
    out.sort(function (a, b) { return a.s - b.s; });   // stable: POOL order (FP/G) within a score
    return out.slice(0, n).map(function (x) { return x.p; });
  };
  T.pname = function (id) { return T.P[id] ? T.P[id].n : T.MINOR[id] ? T.MINOR[id][0] : String(id); };
  T.short = function (n) { n = String(n || ''); var w = n.split(' '); return w.length > 1 ? w[0].charAt(0) + '. ' + w.slice(1).join(' ') : n; };
  /* injury status of a player: {s (short tag), cls ('dn'|'am'|''), tip} or null */
  T.status = function (p) {
    if (typeof p !== 'object') p = T.P[p];
    var j = p && p.inj; if (!j || !j.st) return null;
    var st = String(j.st), s = /susp/i.test(st) ? 'SUSP' : /^out/i.test(st) ? 'OUT' : /doubt/i.test(st) ? 'DBT' : /quest/i.test(st) ? 'Q' : /prob/i.test(st) ? 'PRB' : /day/i.test(st) ? 'DTD' : st.slice(0, 4).toUpperCase();
    var cls = s === 'OUT' || s === 'SUSP' ? 'dn' : s === 'PRB' ? '' : 'qs';   // green/red only for value: Q / DBT / DTD stay neutral
    var tip = st + (j.desc ? ' · ' + j.desc : '') + (j.ret ? ' · est. return ' + T.day(j.ret, true) : '') + (j.espn && j.espn !== st ? ' · ESPN tag ' + j.espn + (j.eret ? ' (est. ' + T.day(j.eret, true) + ')' : '') : '') + (j.p != null ? ' · P(plays next) ' + T.pct(j.p) : '') + (j.med != null ? ' · feed median ' + j.med + ' games missed' : '') + (j.pout ? ' · P(out for season) ' + T.pct(j.pout) : '');
    return { s: s, cls: cls, tip: tip + ' · ' + 'injury feed ' + (T.meta.inj_feed || DASH) };
  };

  /* ---------- ranking: T.rank(players, {basis, mode, punt, week, scoring}) ---------- */
  T.rank = function (list, o) {
    o = o || {}; list = list || T.POOL;
    var basis = o.basis || 'espn', mode = o.mode || 'pg', punt = o.punt || [];
    var cats = T.CATS9.filter(function (c) { return punt.indexOf(c.k) < 0; });
    var out = list.map(function (p) {
      var mult = mode === 'wk' ? T.expGames(p, { week: o.week }) : mode === 'ros' ? (p.ros ? p.ros.eg : 0) : 1, v;
      if (basis === '9cat') v = cats.reduce(function (s, c) { return s + (p.z[c.k] || 0); }, 0) * mult;
      else v = (o.scoring ? T.score(p.s, o.scoring) : p.fp) * mult;
      return { p: p, v: v, mult: mult };
    });
    out.sort(function (a, b) { return b.v - a.v; });
    out.forEach(function (x, i) { x.r = i + 1; });
    return out;
  };

  /* ---------- seeded RNG + quantiles ---------- */
  T.rng = function (seed) { var a = (seed >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /* T.quant(array, [0.1, 0.5, 0.9]) -> values (NaN ignored) */
  T.quant = function (a, ps) {
    var s = Array.prototype.slice.call(a).filter(function (v) { return v === v; }).sort(function (x, y) { return x - y; }), n = s.length;
    return (ps || [0.1, 0.5, 0.9]).map(function (p) { if (!n) return null; var h = (n - 1) * p, lo = Math.floor(h); return s[lo] + (s[Math.min(n - 1, lo + 1)] - s[lo]) * (h - lo); });
  };
  T.mean = function (a) { var s = 0, n = 0; for (var i = 0; i < a.length; i++) if (a[i] === a[i]) { s += a[i]; n++; } return n ? s / n : null; };
  /* P(a[i] > b[i]) over paired draws; ties count half */
  T.pgt = function (a, b) { var w = 0, n = Math.min(a.length, b.length); for (var i = 0; i < n; i++) w += a[i] > b[i] ? 1 : a[i] === b[i] ? 0.5 : 0; return n ? w / n : null; };

  /* ---------- script loading: everything goes through T.src (PUBLISH overrides it to fetch-and-decrypt) ----------
     T.src(path, rev) -> Promise; path is relative to the kit ('data/draws/c003.js'); rev, when set, is a cache-buster
     the core passes after a data refresh (an override may ignore it, but must then bypass HTTP caches itself). */
  T.src = function (path, rev) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = path + (rev ? (path.indexOf('?') < 0 ? '?' : '&') + 'v=' + encodeURIComponent(rev) : '');
      s.onload = function () { s.remove(); ok(); }; s.onerror = function () { s.remove(); no(new Error('load ' + path)); };
      document.head.appendChild(s);
    });
  };
  /* ---------- lazy files: T.load('calb.js') -> Promise; draw bank chunks; calibration ---------- */
  var LOADS = {}, REV = '', BANK = {}, BANKP = {}, CALB = null;
  window.FT_DRAWS = function (k, obj) { BANK[k] = obj; };
  window.FT_CALB = function (o) { CALB = o; };
  T.load = function (f) { return LOADS[f] || (LOADS[f] = T.src('data/' + f, REV).catch(function (e) { delete LOADS[f]; throw e; })); };
  function b64(s) { var b = atob(s), n = b.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u; }
  /* T.bank(tri) -> Promise of the team's draw bank: {tri, n, per, stats, games:[[gid, date, opp, home]], dec: {pid: draws}} */
  T.bank = function (tri) {
    var t = T.TM[tri]; if (!t) return Promise.resolve(null);
    var k = t.ix;
    if (BANKP[k]) return BANKP[k];
    return (BANKP[k] = T.load('draws/c' + ('00' + k).slice(-3) + '.js').then(function () {
      var c = BANK[k]; if (!c) return null; if (c.dec) return c;
      c.dec = {};
      Object.keys(c.p).forEach(function (pid) {
        var e = c.p[pid], u = b64(e.d), o = { n: c.n, jf: e.jf, h: e.h, tri: c.tri };
        c.stats.forEach(function (s, j) { o[s] = u.subarray(j * c.n, (j + 1) * c.n); });
        c.dec[pid] = o;
      });
      return c;
    }).catch(function (e) { delete BANKP[k]; throw e; }));
  };
  /* T.draws(pid) -> Promise of {n, jf, h (stat histograms), tri, pts…fta, min: Uint8Array(n)} or null */
  T.draws = function (pid) { var p = T.P[pid]; if (!p) return Promise.resolve(null); return T.bank(p.t).then(function (c) { return c && c.dec[pid] || null; }); };
  /* T.hist(pid) -> Promise of {pts, reb, ast, fg3, stl, blk, tov, pra: per-mille arrays from 0} (sim histograms, last 10 games) */
  T.hist = function (pid) { return T.draws(pid).then(function (d) { return d ? d.h : null; }); };
  /* T.calb() -> Promise of the calibration bundle (window FT_CALB payload) */
  T.calb = function () { return T.load('calb.js').then(function () { return CALB; }); };

  /* ---------- correlated week simulation from the draw bank (CONTRACT §4) ----------
     For each sim i and each (game, team) a slot index into that team's bank is drawn once, so teammates in the same
     game share a simulated game. Each player then plays with P = pp (availability) and takes his line at that slot. */
  var SIMK = STATS.concat(['min']);
  T.simTotals = function (pids, o) {
    o = o || {};
    var n = o.n || 2000, rnd = T.rng(o.seed || 1), R = range(o), seen = {};
    pids = (pids || []).map(Number).filter(function (id) { if (!T.P[id] || seen[id]) return false; seen[id] = 1; return true; });
    var tris = {}; pids.forEach(function (id) { tris[T.P[id].t] = 1; });
    var tl = Object.keys(tris);
    return Promise.all(tl.map(function (t) { return T.bank(t).catch(function () { return null; }); })).then(function (banks) {
      var B = {}, slot = {}, out = { n: n, from: R.from, to: R.to, p: {} };
      tl.forEach(function (t, i) { B[t] = banks[i]; });
      pids.forEach(function (id) {
        var p = T.P[id], bank = B[p.t], d = bank && bank.dec[id], tot = {}, i, j, s, k;
        var gs = o.games && o.games[id] ? o.games[id].map(function (gi) { return p.games.filter(function (x) { return x.i === +gi; })[0]; }).filter(Boolean) : T.pgames(p, o);
        SIMK.forEach(function (s2) { tot[s2] = new Float32Array(n); }); tot.gp = new Float32Array(n);
        gs.forEach(function (x) {
          var key = x.i + ':' + p.t, sl = slot[key], pp = o.avail === false ? 1 : (x.pp == null ? 1 : x.pp), f = T.proj(p, x.i), sc = null;
          if (bank && !sl) { sl = slot[key] = new Uint16Array(n); for (i = 0; i < n; i++) sl[i] = Math.floor(rnd() * bank.n); }
          if (f.src === 'fwd') { sc = {}; STATS.forEach(function (s3) { sc[s3] = p.s[s3] > 0 ? f[s3] / p.s[s3] : 1; }); }
          for (i = 0; i < n; i++) {
            if (rnd() >= pp) continue;
            tot.gp[i]++;
            if (d) { j = sl[i]; for (k = 0; k < SIMK.length; k++) { s = SIMK[k]; tot[s][i] += sc && sc[s] ? d[s][j] * sc[s] : d[s][j]; } }
            else for (k = 0; k < SIMK.length; k++) { s = SIMK[k]; var m = s === 'min' ? p.min[0] : f[s], sd = s === 'min' ? p.min[1] : p.sd[s] || 0; tot[s][i] += Math.max(0, m + sd * gauss(rnd)); }
          }
        });
        tot.fp = new Float32Array(n);
        for (i = 0; i < n; i++) tot.fp[i] = T.score(rowAt(tot, i), o.scoring);
        out.p[id] = { tot: tot, games: gs.length, eg: T.mean(tot.gp), approx: !d, jf: d ? d.jf : 0 };
      });
      return out;
    });
  };
  function rowAt(tot, i) { var o = {}; for (var k = 0; k < STATS.length; k++) o[STATS[k]] = tot[STATS[k]][i]; return o; }
  function gauss(r) { var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function ids(a) { return (a || []).map(function (x) { return typeof x === 'object' && x ? +(x.pid || x.id) : +x; }).filter(Boolean); }
  /* T.simWeek(rosterA, rosterB, opts) -> Promise of a matchup summary (cats + points), see CONTRACT §4 */
  T.simWeek = function (A, B, o) {
    o = o || {};
    var ia = ids(A), ib = ids(B), cats = o.cats ? T.CATS9.filter(function (c) { return o.cats.indexOf(c.k) >= 0; }) : T.CATS9;
    return T.simTotals(ia.concat(ib), o).then(function (S) {
      var n = S.n, i, keys = STATS.concat(['fp', 'gp', 'min']);
      function team(list) {
        var t = {}; keys.forEach(function (k) { t[k] = new Float64Array(n); });
        list.forEach(function (id) { var x = S.p[id]; if (!x) return; keys.forEach(function (k) { var a = t[k], b = x.tot[k]; for (var q = 0; q < n; q++) a[q] += b[q]; }); });
        return t;
      }
      var ta = team(ia), tb = team(ib), wa = new Float32Array(n), wb = new Float32Array(n);
      function val(t, c, q) { return c.pct ? (t[c.den][q] > 0 ? t[c.num][q] / t[c.den][q] : NaN) : t[c.k][q]; }
      function sum(arr) { var m = T.mean(arr), qs = T.quant(arr, [0.1, 0.5, 0.9]); return { mean: m, q: qs }; }
      var cs = cats.map(function (c) {
        var va = new Float64Array(n), vb = new Float64Array(n), pa = 0, pb = 0, pt = 0;
        for (i = 0; i < n; i++) {
          var a = va[i] = val(ta, c, i), b = vb[i] = val(tb, c, i);
          if (a !== a || b !== b || Math.abs(a - b) < 1e-9) { pt++; continue; }
          if ((a > b) !== !!c.inv) { pa++; wa[i]++; } else { pb++; wb[i]++; }
        }
        return { k: c.k, l: c.l, inv: !!c.inv, pct: !!c.pct, a: sum(va), b: sum(vb), pa: pa / n, pb: pb / n, pt: pt / n };
      });
      var marg = []; for (i = 0; i <= 2 * cats.length; i++) marg.push(0);
      var win = 0, lose = 0;
      for (i = 0; i < n; i++) { marg[wa[i] - wb[i] + cats.length]++; if (wa[i] > wb[i]) win++; else if (wb[i] > wa[i]) lose++; }
      var dpts = new Float64Array(n); for (i = 0; i < n; i++) dpts[i] = ta.fp[i] - tb.fp[i];
      var pl = {};
      ia.concat(ib).forEach(function (id) { var x = S.p[id]; if (!x) return; var o2 = { games: x.games, eg: x.eg, approx: x.approx, jf: x.jf, fp: sum(x.tot.fp) }; STATS.forEach(function (s) { o2[s] = T.mean(x.tot[s]); }); pl[id] = o2; });
      return {
        n: n, from: S.from, to: S.to, a: ia, b: ib, cats: cs,
        score: { a: T.mean(wa), b: T.mean(wb), tie: cats.length - T.mean(wa) - T.mean(wb) },
        margin: { k0: -cats.length, p: marg.map(function (c) { return c / n; }) },
        pwin: win / n, plose: lose / n, ptie: (n - win - lose) / n,
        pts: { a: sum(ta.fp), b: sum(tb.fp), diff: sum(dpts), pa: T.pgt(ta.fp, tb.fp) },
        gp: { a: T.mean(ta.gp), b: T.mean(tb.gp) },
        swing: cs.slice().sort(function (x, y) { return Math.abs(x.pa - x.pb) - Math.abs(y.pa - y.pb); }).map(function (c) { return c.k; }),
        players: pl, totals: o.keepTotals ? { a: ta, b: tb, S: S } : null
      };
    });
  };

  /* ---------- since last visit: snapshots per build in localStorage 'ft.seen' ---------- */
  var SEEN_KEY = 'ft.seen', CUR = null, BASE = null;
  /* player fields: fp (ESPN pts per game), rank (ESPN-points rank), z9 (9-cat z sum), rk9 (9-cat rank) */
  var FIELDS = { player: { k: 'p', f: { fp: 0, rank: 1, z9: 2, rk9: 3 } } };
  function rd(v, n) { return v == null || isNaN(v) ? null : +(+v).toFixed(n); }
  function snapshot() { var s = { p: {} }; F.players.forEach(function (p) { s.p[p.id] = [rd(p.fp, 2), p.rk.espn, rd(p.z9, 2), p.rk.z9]; }); return s; }
  function rnd(key) { var x = 7, i; for (i = 0; i < key.length; i++) x = (x * 31 + key.charCodeAt(i)) | 0; x = Math.sin(x) * 10000; return x - Math.floor(x); }
  function jig(key, amp) { return rnd(key + 'z') < 0.25 ? 0 : (rnd(key) - 0.5) * 2 * amp; }
  function demoBase(c) {   // ?since=demo: a perturbed copy of the current snapshot, so delta marks can be seen without two builds
    var b = { p: {} }, k, ks = Object.keys(c.p);
    ks.forEach(function (k2) { var p = c.p[k2]; b.p[k2] = [p[0] == null ? null : p[0] - jig(k2 + 'f', 2.2), null, p[2] == null ? null : p[2] - jig(k2 + 'z', 0.8), null]; });
    ks.slice().sort(function (x, y) { return b.p[y][0] - b.p[x][0]; }).forEach(function (k2, i) { b.p[k2][1] = i + 1; });
    ks.slice().sort(function (x, y) { return b.p[y][2] - b.p[x][2]; }).forEach(function (k2, i) { b.p[k2][3] = i + 1; });
    for (k in b.p) if (c.p[k][1] == null) b.p[k][1] = null;
    return b;
  }
  function since() {
    var built = (T.meta && T.meta.built) || '', now = new Date().toISOString(), list = [];
    CUR = snapshot(); BASE = null;
    if (/[?&]since=demo\b/.test(location.search)) BASE = { built: 'DEMO', seen: new Date(Date.now() - 864e5).toISOString(), snap: demoBase(CUR), demo: true };
    else {
      try { list = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { list = []; }
      if (!Array.isArray(list)) list = [];
      list = list.filter(function (x) { return x && x.built && x.snap; });
      var mine = list.filter(function (x) { return x.built === built; })[0], others = list.filter(function (x) { return x.built !== built; }).sort(function (a, b) { return a.seen < b.seen ? 1 : -1; });
      if (mine) { mine.seen = now; mine.snap = CUR; } else mine = { built: built, seen: now, snap: CUR };
      BASE = others[0] || null;
      [others.slice(0, 2), others.slice(0, 1), []].some(function (keep) { try { localStorage.setItem(SEEN_KEY, JSON.stringify([mine].concat(keep))); return true; } catch (e) { return false; } });
    }
    T.SINCE = BASE ? { built: BASE.built, seen: BASE.seen, demo: !!BASE.demo } : null;
  }
  function sinceLabel() { return !BASE ? '' : BASE.demo ? 'DEMO baseline' : 'build ' + BASE.built.replace('T', ' ') + (BASE.seen ? ', seen ' + T.day(BASE.seen) + ' ' + T.tipET(BASE.seen) : ''); }
  function dval(kind, id, field, snap) { var Fd = FIELDS[kind], r = Fd && snap && snap[Fd.k][id], i = Fd && Fd.f[field]; return r && i != null && r[i] != null ? r[i] : null; }
  /* T.delta('player', pid, 'fp'|'rank'|'z9'|'rk9') -> current minus the build you last saw, or null */
  T.delta = function (kind, id, field) {
    if (!BASE || !CUR) return null;
    var a = dval(kind, id, field, CUR), b = dval(kind, id, field, BASE.snap);
    return a == null || b == null ? null : +(a - b).toFixed(6);
  };
  /* T.dmark(kind, id, field, {n, inv, eps}) -> '<span class="dl up|dn" data-tip="…">▲0.4</span>' or '' (ranks: lower is better) */
  T.dmark = function (kind, id, field, o) {
    o = o || {}; var d = T.delta(kind, id, field); if (d == null) return '';
    var isRank = field === 'rank' || field === 'rk9', pct = !!o.pct, inv = o.inv != null ? !!o.inv : isRank, eps = o.eps != null ? o.eps : pct ? 0.005 : 0.05;
    if (Math.abs(d) < eps) return '';
    var n = o.n != null ? o.n : pct || isRank ? 0 : 1, mag = Math.abs(pct ? d * 100 : d).toFixed(n);
    if (+mag === 0) return '';
    var good = inv ? d < 0 : d > 0, b = dval(kind, id, field, BASE.snap), c = dval(kind, id, field, CUR);
    var f = function (v) { return pct ? (v * 100).toFixed(1) + '%' : isRank ? '#' + v : T.fx(v, n === 0 ? 0 : Math.max(1, n)); };
    return '<span class="dl ' + (good ? 'up' : 'dn') + '" data-tip="Since ' + T.esc(sinceLabel()) + ': ' + f(b) + ' → ' + f(c) + '">' + (good ? '▲' : '▼') + mag + '</span>';
  };

  /* ---------- html bits ---------- */
  T.color = function (tri) { return T.COLORS[tri] || '#888'; };
  /* logo variant for the theme: [0] = primary colours (light backgrounds, Paper), [1] = the dark-background version */
  T.lsrc = function (tri) { var l = T.LOGO[tri]; return !l ? '' : T.theme() === 'paper' ? l[0] || l[1] : l[1] || l[0]; };
  /* T.logo(tri, cls ('sm' 12 · 'md' 22 · 'lg2' 32 · 'xl' 56 · 'xxl' 96), alt ('' when the tricode is printed beside it)) */
  T.logo = function (tri, cls, alt) { var l = T.LOGO[tri]; return l ? '<img class="lg' + (cls ? ' ' + cls : '') + '" src="' + T.lsrc(tri) + '" alt="' + T.esc(alt == null ? tri : alt) + '">' : '<i class="lg"></i>'; };
  /* team link -> the team's schedule (SCHD; the fantasy hub has no team page). T.thref(tri) -> '#/SCHD/<tri>' */
  T.thref = function (tri) { return '#/SCHD/' + encodeURIComponent(tri); };
  T.tlink = function (tri, noCode) { return tri ? '<a class="tm" href="' + T.thref(tri) + '">' + T.logo(tri, '', noCode ? tri : '') + (noCode ? '' : T.esc(tri)) + '</a>' : '<span class="dim">' + DASH + '</span>'; };
  /* T.known(pid): an NBA player the kit has (T.P, or a minor player in T.MINOR); T.phref(pid, tab) -> '#/PLYR/<pid>' or null
     (only T.P players have a card); T.plink(pid, name, tab) -> a link, or plain text when there is no card */
  T.known = function (id) { return !!(id != null && (T.P[id] || T.MINOR[id])); };
  T.phref = function (id, tab) { return T.P[id] ? '#/PLYR/' + id + (tab ? '/' + encodeURIComponent(tab) : '') : null; };
  T.plink = function (id, name, tab) { return T.P[id] ? '<a class="pl" href="' + T.phref(id, tab) + '">' + T.esc(name || T.pname(id)) + '</a>' : '<span class="pl">' + T.esc(name || T.pname(id)) + '</span>'; };
  /* ranks in parentheses: T.rk(3, 394) -> '<span class="rk up">(3rd)</span>' (top/bottom fifth of `of` tinted; UI.inums uses it) */
  T.rk = function (n, of) { if (n == null || isNaN(n)) return ''; var t = of ? (n <= Math.ceil(of / 5) ? ' up' : n > of - Math.ceil(of / 5) ? ' dn' : '') : ''; return '<span class="rk' + t + '">(' + T.ordinal(n) + ')</span>'; };
  /* status tag html for a player ('' when healthy) */
  T.stag = function (p) { var s = T.status(p); return s ? '<span class="tag ' + s.cls + '" data-tip="' + T.esc(s.tip) + '">' + s.s + '</span>' : ''; };
  /* legacy builders (kept so views not yet on T.page / UI.section still render; restyled in style.css into the section idiom:
     T.panel = heavy rule + mono caps label + right-hand meta, no box; T.head = h1 + sub line; T.tabs = word tabs; code boxes hidden) */
  T.panel = function (o) {   // {title, code, right, body, cls, flush, style}
    return '<section class="pn ' + (o.cls || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '><header><h2>' + o.title + '</h2>' + (o.code ? '<span class="code">' + o.code + '</span>' : '') + '<span class="sp"></span>' + (o.right ? '<span class="r">' + o.right + '</span>' : '') + '</header><div class="pb' + (o.flush ? ' flush' : '') + '">' + (o.body || '') + '</div></section>';
  };
  T.head = function (title, code, sub, right) { return '<div class="vh"><h1>' + title + '</h1>' + (code ? '<span class="code">' + code + '</span>' : '') + (sub ? '<span class="sub">' + sub + '</span>' : '') + '<span class="sp"></span>' + (right || '') + '</div>'; };
  T.tabs = function (list, on, name) { return '<div class="tabs" role="group"' + (name ? ' data-tabs="' + name + '"' : '') + '>' + list.map(function (x, i) { var k = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<button type="button" data-n="' + (i + 1) + '" data-tab="' + T.esc(k) + '"' + (k === on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + l + '</button>'; }).join('') + '</div>'; };
  T.seg = function (name, on, list) { return '<span class="seg" role="group" data-seg="' + name + '">' + list.map(function (x) { return '<button type="button" data-v="' + x[0] + '"' + (x[0] === on ? ' class="on"' : '') + ' aria-pressed="' + (x[0] === on) + '">' + x[1] + '</button>'; }).join('') + '</span>'; };
  T.dbar = function (v, max, w) { max = max || 1; var f = Math.min(1, Math.abs(v || 0) / max) * 50; return '<span class="db"' + (w ? ' style="width:' + w + 'px"' : '') + '><i class="' + (v >= 0 ? 'up' : 'dn') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f.toFixed(1) + '%"></i></span>'; };
  /* probability bar p vs 1-p; colours default to accent / hairline (pass team tris or CSS colours) */
  T.pbar = function (p, a, b) { var ca = a ? (T.COLORS[a] || a) : 'var(--am)', cb = b ? (T.COLORS[b] || b) : 'var(--ln2)'; return '<span class="pbar"><i style="flex:' + p.toFixed(3) + ';background:' + ca + '"></i><i style="flex:' + (1 - p).toFixed(3) + ';background:' + cb + '"></i></span>'; };
  T.spark = function (a, o) {   // o: {w,h,color,base (draw a baseline at this value), fill, lo, hi (a shared y-domain, so a column of sparks compares)}
    o = o || {}; var w = o.w || 70, h = o.h || 18; a = (a || []).filter(function (v) { return v != null; });
    if (a.length < 2) return '<svg class="sp" width="' + w + '" height="' + h + '"></svg>';
    var lo = o.lo != null ? o.lo : Math.min.apply(null, a.concat(o.base != null ? [o.base] : [])), hi = o.hi != null ? o.hi : Math.max.apply(null, a.concat(o.base != null ? [o.base] : [])), sp = hi - lo || 1;
    var X = function (i) { return (i / (a.length - 1) * (w - 2) + 1).toFixed(1); }, Y = function (v) { return (h - 1 - (Math.max(lo, Math.min(hi, v)) - lo) / sp * (h - 2)).toFixed(1); };
    var c = o.color || (a[a.length - 1] >= a[0] ? 'var(--up)' : 'var(--dn)'), d = a.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join('');
    return '<svg class="sp" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + (o.base != null ? '<line x1="0" x2="' + w + '" y1="' + Y(o.base) + '" y2="' + Y(o.base) + '" stroke="var(--ln2)" stroke-dasharray="1 2"/>' : '') +
      (o.fill ? '<path d="' + d + 'L' + X(a.length - 1) + ' ' + h + 'L1 ' + h + 'Z" fill="' + c + '" opacity=".12"/>' : '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.25"/><circle cx="' + X(a.length - 1) + '" cy="' + Y(a[a.length - 1]) + '" r="1.6" fill="' + c + '"/></svg>';
  };
  /* background wash for heat cells: v in [-max, max] (theme-aware: delegates to UI.heat(v, [-max, 0, max]) once ui.js is loaded) */
  T.heat = function (v, max) { if (v == null) return ''; if (window.UI && UI.heat) return UI.heat(v, [-(max || 1), 0, max || 1]); var a = Math.min(1, Math.abs(v) / (max || 1)) * 38; return 'background:color-mix(in srgb, var(' + (v >= 0 ? '--up' : '--dn') + ') ' + a.toFixed(1) + '%, transparent)'; };
  /* z-score heat cell: '<span class="zc" style="…">+1.2</span>' (o: {max: 2.5, n: 1}); z is already sign-flipped for TO */
  T.zcell = function (z, o) { o = o || {}; if (z == null) return '<span class="zc dim">' + DASH + '</span>'; return '<span class="zc" style="' + T.heat(z, o.max || 2.5) + '">' + T.sg(z, o.n == null ? 1 : o.n) + '</span>'; };

  /* distribution mini-chart (SVG string). h = bin weights (e.g. per-mille), bin i covers [x0 + i·step, x0 + (i+1)·step).
     o: {w (120), h (26), x0 (0), step (1), lo, hi (x domain), mark (value line, accent), marks: [{x, c, dash}],
         band: [a, b] (shaded x range, e.g. 10th–90th), violin (mirror around the midline), color, fill opacity} */
  T.dist = function (h, o) {
    o = o || {}; h = h || []; var w = o.w || 120, ht = o.h || 26, x0 = o.x0 || 0, st = o.step || 1;
    var lo = o.lo != null ? o.lo : x0, hi = o.hi != null ? o.hi : x0 + h.length * st, sp = (hi - lo) || 1;
    var mx = Math.max.apply(null, h.concat([1e-9])), c = o.color || 'var(--ac)', mid = o.violin ? ht / 2 : ht - 0.5, amp = o.violin ? ht / 2 - 1 : ht - 2;
    var X = function (v) { return Math.max(0, Math.min(w, (v - lo) / sp * w)); };
    var top = [], bot = [], i;
    for (i = 0; i < h.length; i++) { var x = X(x0 + (i + 0.5) * st), y = h[i] / mx * amp; top.push(x.toFixed(1) + ' ' + (mid - y).toFixed(1)); bot.push(x.toFixed(1) + ' ' + (o.violin ? mid + y : mid).toFixed(1)); }
    var s = '<svg class="dst" width="' + w + '" height="' + ht + '" viewBox="0 0 ' + w + ' ' + ht + '">';
    if (o.band) s += '<rect x="' + X(o.band[0]).toFixed(1) + '" y="0" width="' + Math.max(0, X(o.band[1]) - X(o.band[0])).toFixed(1) + '" height="' + ht + '" fill="var(--ac)" opacity=".07"/>';
    if (h.length) s += '<path d="M' + top.join('L') + 'L' + bot.reverse().join('L') + 'Z" fill="' + c + '" fill-opacity="' + (o.fill || 0.28) + '" stroke="' + c + '" stroke-width="1" stroke-linejoin="round"/>';
    if (!o.violin) s += '<line x1="0" x2="' + w + '" y1="' + (ht - 0.5) + '" y2="' + (ht - 0.5) + '" stroke="var(--ln2)"/>';
    (o.marks || []).forEach(function (m) { var mx2 = X(m.x).toFixed(1); s += '<line x1="' + mx2 + '" x2="' + mx2 + '" y1="0" y2="' + ht + '" stroke="' + (m.c || 'var(--tx2)') + '" stroke-width="1"' + (m.dash ? ' stroke-dasharray="2 2"' : '') + '/>'; });
    if (o.mark != null) { var mk = X(o.mark).toFixed(1); s += '<line x1="' + mk + '" x2="' + mk + '" y1="0" y2="' + ht + '" stroke="var(--tx)" stroke-width="1.25"/>'; }
    return s + '</svg>';
  };
  /* P(X >= thr) from binned weights (same bin convention as T.dist); partial bins interpolated */
  T.distP = function (h, x0, step, thr) {
    var tot = 0, ab = 0, i; for (i = 0; i < h.length; i++) tot += h[i];
    if (!tot) return null;
    for (i = 0; i < h.length; i++) { var a = x0 + i * step, b = a + step; ab += thr <= a ? h[i] : thr < b ? h[i] * (b - thr) / step : 0; }
    return ab / tot;
  };
  /* quantile strip (SVG string): q = [q05, q10, q25, q50, q75, q90, q95] (player.q); o: {lo, hi, w (110), h (12), mark, color} */
  T.qbar = function (q, o) {
    o = o || {}; var w = o.w || 110, h = o.h || 12, lo = o.lo != null ? o.lo : q[0], hi = o.hi != null ? o.hi : q[6], sp = (hi - lo) || 1, c = o.color || 'var(--ac)', m = h / 2;
    var X = function (v) { return Math.max(0.5, Math.min(w - 0.5, (v - lo) / sp * w)).toFixed(1); };
    var s = '<svg class="qb" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<line x1="' + X(q[0]) + '" x2="' + X(q[6]) + '" y1="' + m + '" y2="' + m + '" stroke="' + c + '" stroke-opacity=".35"/>' +
      '<line x1="' + X(q[1]) + '" x2="' + X(q[5]) + '" y1="' + m + '" y2="' + m + '" stroke="' + c + '" stroke-opacity=".7" stroke-width="2"/>' +
      '<rect x="' + X(q[2]) + '" y="' + (m - 3.5) + '" width="' + Math.max(1, X(q[4]) - X(q[2])).toFixed(1) + '" height="7" fill="' + c + '" fill-opacity=".35" stroke="' + c + '" stroke-width=".8"/>' +
      '<line x1="' + X(q[3]) + '" x2="' + X(q[3]) + '" y1="' + (m - 4.5) + '" y2="' + (m + 4.5) + '" stroke="var(--tx)" stroke-width="1.5"/>';
    if (o.mark != null) s += '<line x1="' + X(o.mark) + '" x2="' + X(o.mark) + '" y1="0" y2="' + h + '" stroke="var(--vio)" stroke-dasharray="2 1.5"/>';
    return s + '</svg>';
  };

  /* as-of + source label: T.asof('sim'|'proj'|'desk'|'inj'|'espn'|'books'|'sched'|'calb'|'draws'|'moves'|'fwd') -> quiet mono
     text with the source in a tooltip (dotted underline). Retrodictive kinds (books, calb) carry the RETRO label. */
  function dd(d) { return d ? T.day(d).slice(4) : DASH; }
  var RETRO = '<span class="retro" data-tip="Retrodictive: scored on games already played">retro</span>';
  var ASOF = {
    sim: function (m) { return ['Sim ' + m.run + ' thru ' + dd(m.sim_thru), 'Possession game simulator, run ' + m.run + ': ' + m.season + ' games ' + m.sim_from + ' to ' + m.sim_thru + '.']; },
    proj: function (m) { return [(m.fwd ? 'Forward run + projection' : 'Projection') + ', sim thru ' + dd(m.sim_thru), m.proj + (m.fwd ? ' Forward run ' + m.fwd.tag + ' covers ' + m.fwd.games + ' upcoming games.' : '')]; },
    desk: function (m) { return ['Desk ' + dd(m.desk_asof), 'Hoops Desk export built ' + m.desk_built + ': team ratings, roster minute shares, injuries, game lines.']; },
    inj: function (m) { return ['Injuries ' + dd(m.inj_feed), 'Injury-return feed as of ' + m.inj_feed + ' (official report + return model: status, per-game P(available), return); players it does not list use the Desk injury report ' + (m.inj_report || DASH) + '. Status, P(plays) and est. return (first game at 50%+) come from the same source; ESPN\'s own tag is in the tooltip.']; },
    espn: function (m) { return ['ESPN ' + dd(m.espn_asof), 'ESPN public fantasy feed pulled ' + m.espn_asof + ': season projection, ADP, ownership, ranks.']; },
    books: function (m) { return ['Books thru ' + dd(m.books_thru), 'Sportsbook closing player props (consensus main line) for games already played, through ' + m.books_thru + '. Retrodictive.', 1]; },
    sched: function (m) { return ['Schedule ' + dd(m.sched_asof), 'Official NBA schedule file of ' + m.sched_asof + '; Cup knockout games with no opponent yet are left out. Win probabilities: Desk.']; },
    calb: function (m) { return ['2025-26 + 2026-27', m.head && m.head.text || 'Accuracy tables from the fantasy kit (retrodictive).', 1]; },
    draws: function (m) { return ['Sim draws ' + m.bank.games + ' × ' + m.bank.per + ' per team', 'Correlated draw bank: ' + m.bank.note + '.']; },
    moves: function (m) { return ['Δ vs ' + (/previous export/.test(m.moves_basis) ? 'last export' : '10 games ago'), 'Projection moves vs ' + m.moves_basis + '.']; },
    fwd: function (m) { return m.fwd ? ['Forward ' + (m.fwd.tag || 'run'), 'Forward sim run ' + m.fwd.run + ' covers ' + m.fwd.games + ' upcoming games.'] : ['No forward run', m.proj]; }
  };
  T.asof = function (kind) { var f = ASOF[kind]; if (!f || !T.meta) return ''; var a = f(T.meta); return '<span class="asof" data-tip="' + T.esc(a[1]) + '">' + T.esc(a[0]) + (a[2] ? ' ' + RETRO : '') + '</span>'; };


  /* hover tip: any element with data-tip="text" shows it */
  var tipEl;
  T.tip = function (html, x, y) { if (!tipEl) return; if (html == null) { tipEl.hidden = true; return; } tipEl.innerHTML = html; tipEl.hidden = false; var r = tipEl.getBoundingClientRect(); tipEl.style.left = Math.min(x + 14, innerWidth - r.width - 8) + 'px'; tipEl.style.top = Math.min(y + 14, innerHeight - r.height - 8) + 'px'; };

  /* ---------- chart: T.chart(el, opts) ----------
     opts.series: [{name, x:[], y:[], lo?:[], hi?:[], color?, w?, area?, dash?, bg?}]  (x numeric, ascending)
       bg: true -> thin dim context line: no badge, legend entry or hover dot, left out of the y-scale unless opts.bgScale.
     opts.xfmt(x) label for the crosshair and ticks; opts.yfmt(v); opts.xticks(x0, x1, W) -> [x | {x, label}] (optional);
     opts.h height (default 280); opts.zero: true (always include y=0) or 'auto' (only when the data comes within half its
     height of 0); opts.marks: [{x, label}] vertical annotations; opts.refs: [{y, label, color?}] horizontal reference lines (in the y-scale unless free: true); opts.onHover(i, x) (i indexes the first non-bg series).
     Round 3: an area fill is opt-in (series.area: true) and is drawn to y = 0 only when the domain spans 0 (else none; area:
     'floor' keeps the old fill to the plot floor); opts.minSpan pads a narrow y-domain around its middle so day-to-day noise
     reads at true scale (e.g. 4 for player ratings, 6 for team net); the idle legend is left out for a single series (the end
     badge carries its value) unless opts.legend: true, and opts.legend: false drops it for any chart (hover still shows values). */
  T.chart = function (el, o) {
    var S = o.series.filter(function (s) { return s.x && s.x.length; });
    el.classList.add('ch');
    if (!S.length) { el.innerHTML = '<div class="empty">No series.</div>'; return; }
    var FG = S.filter(function (s) { return !s.bg; }); if (!FG.length) FG = S;
    var cols = ['var(--am)', 'var(--vio)', 'var(--sun)', 'var(--sky)'];   // accent, then --vio / --sun as 2nd / 3rd series
    FG.forEach(function (s, i) { s.color = s.color || cols[i % cols.length]; });
    S.forEach(function (s) { if (s.bg && FG.indexOf(s) < 0) s.color = s.color || 'var(--mu)'; });
    var yfmt = o.yfmt || function (v) { return T.sg(v, 2); }, xfmt = o.xfmt || function (x) { return String(x); };
    function draw() {
      var W = el.clientWidth || 600, Hh = o.h || 280, ml = 8, mr = 48, mt = 22, mb = 22;
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, scaled = o.bgScale ? S : FG;
      S.forEach(function (s) {
        var sc = scaled.indexOf(s) >= 0;
        s.x.forEach(function (x, i) { if (s.y[i] == null) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); if (!sc) return; var lo = s.lo ? s.lo[i] : s.y[i], hi = s.hi ? s.hi[i] : s.y[i]; y0 = Math.min(y0, lo, s.y[i]); y1 = Math.max(y1, hi, s.y[i]); });
      });
      if (!isFinite(y0)) { y0 = 0; y1 = 1; }
      var zero = o.zero === 'auto' ? (y0 > 0 ? y0 : y1 < 0 ? -y1 : 0) <= (y1 - y0) / 2 : !!o.zero;
      if (zero) { y0 = Math.min(y0, 0); y1 = Math.max(y1, 0); }
      (o.refs || []).forEach(function (rf) { if (rf.y != null && !rf.free) { y0 = Math.min(y0, rf.y); y1 = Math.max(y1, rf.y); } });
      if (o.ymin != null) y0 = Math.min(y0, o.ymin); if (o.ymax != null) y1 = Math.max(y1, o.ymax);
      if (o.minSpan && y1 - y0 < o.minSpan) { var mid = (y0 + y1) / 2; y0 = mid - o.minSpan / 2; y1 = mid + o.minSpan / 2; }
      var pad = (y1 - y0) * 0.08 || 1; y0 -= pad; y1 += pad; if (x1 === x0) x1 = x0 + 1;
      var X = function (x) { return ml + (x - x0) / (x1 - x0) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v - y0) / (y1 - y0)) * (Hh - mt - mb); };
      var s = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '"><defs>';
      S.forEach(function (sr, k) { s += '<linearGradient id="g' + k + el.dataset.cid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + sr.color + '" stop-opacity=".22"/><stop offset="1" stop-color="' + sr.color + '" stop-opacity="0"/></linearGradient>'; });
      s += '<clipPath id="c' + el.dataset.cid + '"><rect x="' + ml + '" y="' + mt + '" width="' + Math.max(0, W - ml - mr) + '" height="' + Math.max(0, Hh - mt - mb) + '"/></clipPath></defs>';
      /* last-value badges first (nudged apart, kept inside the plot), so y-tick labels under them can be skipped */
      var badges = [];
      FG.forEach(function (sr) { var i = lastIdx(sr); if (i != null) badges.push({ sr: sr, y: Y(sr.y[i]), v: sr.y[i] }); });
      badges.sort(function (a, b) { return a.y - b.y; });
      var GAP = 17, lo = mt - 6, hiY = Hh - mb + 6, j;
      for (j = 0; j < badges.length; j++) { badges[j].y = Math.max(badges[j].y, lo); if (j && badges[j].y < badges[j - 1].y + GAP) badges[j].y = badges[j - 1].y + GAP; }
      for (j = badges.length - 1; j >= 0; j--) { if (badges[j].y > hiY) badges[j].y = hiY; if (j < badges.length - 1 && badges[j].y > badges[j + 1].y - GAP) badges[j].y = badges[j + 1].y - GAP; }
      var step = niceStep((y1 - y0) / 5), v;
      for (v = Math.ceil(y0 / step) * step; v <= y1; v += step) {
        var ty = Y(v), hid = badges.some(function (b) { return Math.abs(b.y - ty) < 13; });
        s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + ty.toFixed(1) + '" y2="' + ty.toFixed(1) + '"/>' + (hid ? '' : '<text class="tk" x="' + (W - mr + 6) + '" y="' + (ty + 3).toFixed(1) + '">' + yfmt(+v.toFixed(6)) + '</text>');
      }
      if (zero && y0 < 0 && y1 > 0) s += '<line class="zero" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>';
      var xt = o.xticks ? o.xticks(x0, x1, W) : autoTicks(x0, x1, W);
      xt.forEach(function (t) { var tx = X(t.x != null ? t.x : t); if (tx < ml || tx > W - mr) return; s += '<line class="gl" x1="' + tx.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y1="' + mt + '" y2="' + (Hh - mb) + '" opacity=".6"/><text class="tk" x="' + tx.toFixed(1) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + T.esc(t.label != null ? t.label : xfmt(t)) + '</text>'; });
      (o.refs || []).forEach(function (rf) { if (rf.y == null || rf.y < y0 || rf.y > y1) return; var ry = Y(rf.y).toFixed(1); s += '<line class="ref" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + ry + '" y2="' + ry + '"' + (rf.color ? ' style="stroke:' + rf.color + '"' : '') + '/>' + (rf.label ? '<text class="rl" x="' + (ml + 4) + '" y="' + (+ry - 4) + '">' + T.esc(rf.label) + '</text>' : ''); });
      (o.marks || []).forEach(function (m) { var tx = X(m.x); s += '<line x1="' + tx + '" x2="' + tx + '" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--amln)" stroke-dasharray="3 3"/><text class="tk" x="' + (tx + 4) + '" y="' + (mt + 10) + '" fill="var(--am)">' + T.esc(m.label || '') + '</text>'; });
      S.forEach(function (sr, k) {
        var pts = [], i, bg = FG.indexOf(sr) < 0;
        for (i = 0; i < sr.x.length; i++) if (sr.y[i] != null) pts.push([X(sr.x[i]), Y(sr.y[i]), i]);
        if (!pts.length) return;
        var d = pts.map(function (p, jj) { return (jj && p[2] === pts[jj - 1][2] + 1 ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');   // a missing value breaks the line
        if (bg) { s += '<path clip-path="url(#c' + el.dataset.cid + ')" d="' + d + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.w || 1) + '" stroke-linejoin="round" opacity=".45"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + '/>'; return; }
        if (sr.lo && sr.hi) { var up = pts.map(function (p) { return p[0].toFixed(1) + ' ' + Y(sr.hi[p[2]]).toFixed(1); }), dn = pts.map(function (p) { return p[0].toFixed(1) + ' ' + Y(sr.lo[p[2]]).toFixed(1); }).reverse(); s += '<path d="M' + up.join('L') + 'L' + dn.join('L') + 'Z" fill="' + sr.color + '" opacity=".10"/>'; }
        var base = sr.area === 'floor' ? Hh - mb : sr.area && y0 < 0 && y1 > 0 ? Y(0) : null;   // area to zero (opt-in); none when 0 is off the chart
        if (base != null) s += '<path d="' + d + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + base.toFixed(1) + 'L' + pts[0][0].toFixed(1) + ' ' + base.toFixed(1) + 'Z" fill="' + (sr.area === 'floor' ? 'url(#g' + k + el.dataset.cid + ')' : sr.color) + '"' + (sr.area === 'floor' ? '' : ' fill-opacity=".09"') + '/>';
        s += '<path d="' + d + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.w || 1.5) + '" stroke-linejoin="round"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + '/>';
      });
      badges.forEach(function (b) { s += '<rect x="' + (W - mr + 2) + '" y="' + (b.y - 8).toFixed(1) + '" width="' + (mr - 4) + '" height="16" fill="' + b.sr.color + '"/><text x="' + (W - mr + 6) + '" y="' + (b.y + 4).toFixed(1) + '" style="font:600 10px var(--mono)" fill="var(--bg)">' + yfmt(b.v) + '</text>'; });
      s += '<line class="xh" x1="0" x2="0" y1="' + mt + '" y2="' + (Hh - mb) + '" visibility="hidden"/>';
      FG.forEach(function (sr, k) { s += '<circle class="dot" data-k="' + k + '" r="3" fill="' + sr.color + '" stroke="var(--pn)" stroke-width="1.5" visibility="hidden"/>'; });
      s += '</svg>';
      el.innerHTML = s + '<div class="lg2"></div>';
      var svg = el.querySelector('svg'), xh = svg.querySelector('.xh'), lg = el.querySelector('.lg2'), dots = svg.querySelectorAll('.dot');
      var idle = o.legend === false ? false : o.legend === true || FG.length > 1;
      function legend(ix) {
        if (ix == null && !idle) { lg.innerHTML = ''; return; }
        lg.innerHTML = (ix == null ? '' : '<span class="am">' + T.esc(xfmt(ix.x)) + '</span>') + FG.map(function (sr, k) { var i = ix == null ? lastIdx(sr) : ix.idx[k]; return i == null ? '' : '<span><i style="background:' + sr.color + '"></i>' + T.esc(sr.name || '') + ' <b style="color:var(--tx)">' + yfmt(sr.y[i]) + '</b>' + (sr.lo && sr.hi ? ' <span class="mu">[' + yfmt(sr.lo[i]) + ', ' + yfmt(sr.hi[i]) + ']</span>' : '') + '</span>'; }).join('');
      }
      legend(null);
      svg.onmousemove = function (e) {
        var b = svg.getBoundingClientRect(), mx = e.clientX - b.left, xv = x0 + (mx - ml) / (W - ml - mr) * (x1 - x0), idx = [];
        if (mx < ml || mx > W - mr) return;
        FG.forEach(function (sr, k) { var i = nearest(sr.x, xv); idx.push(i == null || sr.y[i] == null ? null : i); var dt = dots[k]; if (i != null && sr.y[i] != null && Math.abs(X(sr.x[i]) - mx) < 40) { dt.setAttribute('cx', X(sr.x[i])); dt.setAttribute('cy', Y(sr.y[i])); dt.setAttribute('visibility', 'visible'); } else dt.setAttribute('visibility', 'hidden'); });
        var R = FG[0], i0 = idx[0] != null ? idx[0] : nearest(R.x, xv) || 0, sx = X(R.x[i0]);
        xh.setAttribute('x1', sx); xh.setAttribute('x2', sx); xh.setAttribute('visibility', 'visible');
        legend({ x: R.x[i0], idx: idx });
        if (o.onHover) o.onHover(i0, R.x[i0]);
      };
      svg.onmouseleave = function () { xh.setAttribute('visibility', 'hidden'); dots.forEach(function (d) { d.setAttribute('visibility', 'hidden'); }); legend(null); if (o.onHover) o.onHover(null); };
    }
    el.dataset.cid = el.dataset.cid || String(Math.random()).slice(2, 8);
    draw();
    if (window.ResizeObserver) { var lastW = el.clientWidth, ro = new ResizeObserver(function () { if (!el.isConnected) { ro.disconnect(); return; } if (el.clientWidth && Math.abs(el.clientWidth - lastW) > 4) { lastW = el.clientWidth; draw(); } }); ro.observe(el); }
  };
  function lastIdx(sr) { for (var i = sr.y.length - 1; i >= 0; i--) if (sr.y[i] != null) return i; return null; }
  function nearest(a, v) { var lo = 0, hi = a.length - 1; if (!a.length) return null; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (a[m] < v) lo = m; else hi = m; } return Math.abs(a[lo] - v) <= Math.abs(a[hi] - v) ? lo : hi; }
  function niceStep(r) { var p = Math.pow(10, Math.floor(Math.log10(r || 1))), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
  function autoTicks(x0, x1, W) { var n = Math.max(2, Math.floor(W / 110)), st = niceStep((x1 - x0) / n), out = [], v; for (v = Math.ceil(x0 / st) * st; v <= x1; v += st) out.push(+v.toFixed(6)); return out; }
  /* x ticks for day-number axes: years when long, months when short, weeks (Mondays, '7 Dec') under ~75 days */
  T.dayTicks = function (x0, x1, W) {
    var out = [], span = x1 - x0, E = Date.UTC(2010, 0, 1), d0 = new Date(E + x0 * 864e5), y, m, x;
    W = W || 600;
    if (span > 500) { var step = Math.max(1, Math.ceil(span / 365 * 70 / W)); for (y = d0.getUTCFullYear() + 1; ; y += step) { x = (Date.UTC(y, 0, 1) - E) / 864e5; if (x > x1) break; out.push({ x: x, label: "'" + String(y).slice(2) }); } }
    else if (span >= 75) { var ms = span > 200 ? 2 : 1; for (y = d0.getUTCFullYear(), m = d0.getUTCMonth() + 1; ; m += ms) { x = (Date.UTC(y, m, 1) - E) / 864e5; if (x > x1) break; out.push({ x: x, label: MON[((m % 12) + 12) % 12] }); } }
    else {
      var wk = Math.max(1, Math.ceil(52 / ((W - 56) / Math.max(span, 1) * 7))), s0 = Math.ceil(x0), dw = new Date(E + s0 * 864e5).getUTCDay();
      for (x = s0 + (8 - dw) % 7; x <= x1; x += 7 * wk) { var dd = new Date(E + x * 864e5); out.push({ x: x, label: dd.getUTCDate() + ' ' + MON[dd.getUTCMonth()] }); }
    }
    return out;
  };

  /* ---------- routes ----------
     Views link with '#/CODE/arg' (slash form). The address bar keeps the plain form '#CODE-arg' (artifact URLs pass only
     plain hashes): args are URI-encoded and '-' inside an arg is '%2D'. Codes are case-insensitive ('#/rank' works) and the
     nav words work too ('#/rankings', '#/today', '#/split'). Workspace: '#/WS/<pane>/<pane>…', each pane 'CODE~arg~arg'. */
  function enc(a) { return encodeURIComponent(String(a)).replace(/-/g, '%2D').replace(/~/g, '%7E'); }
  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  var ALIAS = { TODAY: 'HOME', RANKINGS: 'RANK', PLAYERS: 'PLYR', PLAYER: 'PLYR', STARTSIT: 'STRT', MATCHUP: 'MTCH', STREAMING: 'STRM', TRADE: 'TRDE', INJURIES: 'INJR', SCHEDULE: 'SCHD', CALIBRATION: 'CALB', SPLIT: 'WS', WORKSPACE: 'WS' };
  function code(s) { var c = dec(s || 'HOME').toUpperCase(); return ALIAS[c.replace(/[^A-Z]/g, '')] || c; }
  T.parse = function (h) {
    h = String(h || '').replace(/^#/, '');
    var raw = (h.charAt(0) === '/' ? h.split('/') : h.split('-')).filter(Boolean);
    return { code: code(raw[0]), args: raw.slice(1).map(dec), raw: raw.slice(1) };
  };
  T.route = function () { return T.parse(location.hash); };
  T.href = function (code, args) { return '#/' + [code].concat((args || []).map(function (a) { return encodeURIComponent(String(a)); })).join('/'); };
  T.plain = function (code, args) { return '#' + [code].concat((args || []).map(enc)).join('-'); };
  function paneStr(p) { return [p.code].concat(p.args.map(enc)).join('~'); }
  function paneParse(s) { var a = String(s).split('~'), c = code(a[0]); if (!VIEWS[c] || c === 'WS') c = 'HOME'; return { code: c, args: a.slice(1).map(dec) }; }
  function wsHash(panes) { return '#WS-' + panes.map(paneStr).join('-'); }
  T.go = function (code) { location.hash = T.href(code, Array.prototype.slice.call(arguments, 1)); };
  T.pageName = function (code, args) {
    args = args || [];
    var nm = function (a) { return String(a).split(',').filter(function (x) { return +x; }).map(T.pname).join(', '); };
    if (code === 'PLYR' || code === 'STRT' || code === 'INJR') { var n = args.filter(function (a) { return +a; }).map(T.pname).join(' · '); return n || args.join(' '); }
    if (code === 'MTCH' || code === 'TRDE') { var s = args.filter(function (a) { return /^[\d,]+$/.test(a); }).slice(0, 2).map(nm); return s.length ? s.join(code === 'MTCH' ? ' vs ' : ' ⇄ ') : args.join(' '); }
    return args.join(' ');
  };

  /* ---------- nav: sentence-case words; routes keep their codes (CONTRACT §6). Split (WS) is the quiet last item. ---------- */
  T.NAV = [['HOME', 'Today', 'g'], ['RANK', 'Rankings', 'r'], ['PLYR', 'Players', 'p'], ['STRT', 'Start/Sit', 's'], ['MTCH', 'Matchup', 'm'], ['STRM', 'Streaming', 'a'],
    ['TRDE', 'Trade', 't'], ['INJR', 'Injuries', 'i'], ['SCHD', 'Schedule', 'd'], ['CALB', 'Calibration', 'c'], ['WS', 'Split', 'w']];
  /* T.label(code) -> the nav word ('RANK' -> 'Rankings'); other views fall back to their name */
  T.label = function (c) { var n = T.NAV.filter(function (x) { return x[0] === c; })[0]; return n ? n[1] : (VIEWS[c] && VIEWS[c].name) || c; };

  /* ---------- page header: T.page({...}) -> html (HT3's header, crumbs rooted at 'Fantasy') ----------
     {crumbs: [['Players', '#/PLYR'], '<player name>'] ('Fantasy' -> '#/HOME' is prepended; a top-level page with no parent link
      shows the root alone), title, sub (html: one line, carry the as-of here), lead (html left of the title, e.g. UI.face(pid, 72)),
      nums / nums2 (UI.inums items: the hero line and a quieter second line), wash (team tri: a light team-colour wash),
      right (html at the far right), tabs: [[key, label, href?, off, tip], …], tab (current key), base ('#/PLYR/123': tab k links
      to base + '/' + k, the first tab to base itself)}. Tabs are links: keys 1–9 click them; a tab switch re-renders the view
      and keeps the scroll near the tabs. */
  T.page = function (o) {
    var cr = (o.crumbs || []).slice(), top = !cr.slice(0, -1).some(Array.isArray);
    if (top) cr = [];
    var crumbs = '<nav class="crumbs" aria-label="Breadcrumb">' + ['<a href="#/HOME">Fantasy</a>'].concat(cr.map(function (c, i) { var last = i === cr.length - 1; if (Array.isArray(c) && !last) return '<a href="' + T.esc(c[1]) + '">' + T.esc(c[0]) + '</a>'; return '<span' + (last ? ' aria-current="page"' : '') + '>' + T.esc(Array.isArray(c) ? c[0] : c) + '</span>'; })).join('<i aria-hidden="true">›</i>') + '</nav>';
    var tabs = '', nums = (o.nums && o.nums.length && window.UI ? UI.inums(o.nums, { size: 'lg' }) : '') + (o.nums2 && o.nums2.length && window.UI ? UI.inums(o.nums2, { size: 'sh' }) : '');
    if (o.tabs && o.tabs.length) {
      tabs = '<nav class="ptabs" aria-label="Sections">' + o.tabs.map(function (t, i) {
        var k = Array.isArray(t) ? t[0] : t, l = Array.isArray(t) ? t[1] : t, href = (Array.isArray(t) && t[2]) || (i === 0 ? o.base : o.base + '/' + encodeURIComponent(k));
        if (Array.isArray(t) && t[3] && k !== o.tab) return '<span class="off" aria-disabled="true" data-tab="' + T.esc(k) + '"' + (typeof t[3] === 'string' ? ' data-tip="' + T.esc(t[3]) + '"' : '') + '>' + l + '</span>';
        return '<a href="' + T.esc(href) + '" data-tab="' + T.esc(k) + '"' + (k === o.tab ? ' class="on" aria-current="page"' : '') + (Array.isArray(t) && t[4] ? ' data-tip="' + T.esc(t[4]) + '"' : '') + '>' + l + '</a>';
      }).join('') + '</nav>';
    }
    var wash = o.wash && T.TM[o.wash] ? ' wash" style="--tc:' + T.color(o.wash) : '';
    return '<header class="ph' + wash + '">' + crumbs + '<div class="phr"><div class="phl">' + (o.lead || '') + '<div style="min-width:0"><h1>' + (o.title || '') + '</h1>' + (o.sub ? '<div class="sub">' + o.sub + '</div>' : '') + nums + '</div></div>' + (o.right ? '<div class="phx">' + o.right + '</div>' : '') + '</div>' + tabs + '</header>';
  };
  /* T.tab(args[i], tabs) -> the tab key in the URL if it is one of tabs, else the first tab's key */
  T.tab = function (v, tabs) { var ks = tabs.map(function (t) { return Array.isArray(t) ? t[0] : t; }); return ks.indexOf(v) >= 0 ? v : ks[0]; };

  /* ---------- theme: 'terminal' | 'paper' on <html data-theme>, localStorage 'ft.theme' (set pre-paint at the top) ----------
     Charts and cells use CSS variables, so a switch needs no re-render; logos are re-pointed and 'themechange' fires. */
  T.theme = function () { return document.documentElement.getAttribute('data-theme') || 'terminal'; };
  T.setTheme = function (t) {
    t = t === 'paper' ? 'paper' : 'terminal';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('ft.theme', t); } catch (e) { }
    var b = document.getElementById('theme'); if (b) { var sp = b.querySelector('span'); if (sp) sp.textContent = t === 'paper' ? 'Paper' : 'Terminal'; themeName(b); }
    swapLogos(t);
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  };
  function themeName(b) { var n = 'Theme: ' + (T.theme() === 'paper' ? 'Paper' : 'Terminal') + '. Switch to ' + (T.theme() === 'paper' ? 'Terminal' : 'Paper'); b.setAttribute('aria-label', n); b.setAttribute('title', n); }
  function swapLogos(t) {   // re-point every rendered logo (img + svg image) at the variant for the new theme
    var to = {}, k = t === 'paper' ? 0 : 1;
    Object.keys(T.LOGO || {}).forEach(function (tri) { var l = T.LOGO[tri]; if (l[0] && l[1]) to[l[1 - k]] = l[k]; });
    document.querySelectorAll('img[src^="data:"], image[href^="data:"]').forEach(function (el) {
      var a = el.tagName.toLowerCase() === 'img' ? 'src' : 'href', v = el.getAttribute(a);
      if (to[v]) el.setAttribute(a, to[v]);
    });
  }

  /* ---------- views, full page and workspace ---------- */
  var VIEWS = {}, ORDER = [], main, cleanup = null, FULL = null, WS = null, WS_KEY = 'ft.ws', WS_DEF = ['HOME', 'RANK', 'STRM', 'INJR'], LAST = null;
  T.view = function (code, def) { def.code = code; if (!VIEWS[code]) ORDER.push(code); VIEWS[code] = def; };
  T.views = function () { return ORDER.map(function (c) { return VIEWS[c]; }); };
  function activeRoot() { if (WS) { var p = WS.panes[WS.focus]; return p ? p.root : null; } return FULL; }
  /* true when root is the full page or sits in the focused pane: gate view-level key handlers on this */
  T.active = function (root) { var a = activeRoot(); return !!(a && root && (a === root || a.contains(root) || root.contains(a))); };
  /* T.keys(root, {key: fn(e)}) -> unbind. A view claims single keys (no modifiers, not while typing) while its root is
     active (full page or focused pane); a claim beats the core's hotkeys (e.g. PLYR's c = share card over c = CALB).
     A handler that returns false passes the key on. '/', ':' and ⌘K stay with the search box. Call the returned function in the view's cleanup. */
  var CLAIMS = [];
  T.keys = function (root, map) {
    var c = { root: root, map: map }; CLAIMS.push(c);
    return function () { var i = CLAIMS.indexOf(c); if (i >= 0) CLAIMS.splice(i, 1); };
  };
  function claimed(e) {
    for (var i = CLAIMS.length - 1; i >= 0; i--) {
      var c = CLAIMS[i], f = c.map[e.key];
      if (!f || !document.body.contains(c.root)) continue;
      if (!T.active(c.root)) continue;
      if (f(e) === false) continue;   // a handler returns false to pass the key on
      e.preventDefault(); return true;
    }
    return false;
  }
  T.ws = function () { return WS ? { panes: WS.panes.map(function (p) { return { code: p.code, args: p.args.slice() }; }), focus: WS.focus, max: WS.max } : null; };

  function setNav(c) {
    var nav = document.getElementById('nav'), cur = null;
    if (!nav) return;
    nav.querySelectorAll('a').forEach(function (a) { var on = a.dataset.code === c; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'page'); cur = a; } else a.removeAttribute('aria-current'); });
    if (cur && nav.scrollWidth > nav.clientWidth + 2) { var l = cur.offsetLeft - nav.offsetLeft, r = l + cur.offsetWidth; if (l < nav.scrollLeft || r > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = Math.max(0, l - 24); }
    if (window.UI && UI.edges) UI.edges(nav);
  }
  function render(keep) {
    var r = T.route();
    if (r.code === 'WS') return renderWS(r);
    teardownWS();
    var v = VIEWS[r.code] || VIEWS.HOME, sy = window.scrollY;
    var pl = T.plain(v.code, r.args); if (location.hash && location.hash !== pl) try { history.replaceState(null, '', pl); } catch (e) { }   // plain form in the address bar
    if (typeof cleanup === 'function') try { cleanup(); } catch (e) { }
    cleanup = null; T.tip(null); closeRes();
    if (window.UI && UI.gc) UI.gc();
    main.className = 'v-' + v.code;
    main.innerHTML = '<div class="page' + (keep ? '' : ' fadein') + '"></div>';
    var root = FULL = main.firstChild;
    var ctx = {
      pane: false, root: root, route: r,
      go: function (h) { location.hash = h; },
      replace: function (h) { if (FULL !== root) return; var q2 = T.parse(h); try { history.replaceState(null, '', T.plain(q2.code, q2.args)); } catch (e) { } },
      title: function (s) { document.title = s + ' · Fantasy Terminal'; }
    };
    try { cleanup = v.render(root, r.args, ctx) || null; }
    catch (e) { root.innerHTML = '<div class="empty"><b>This page failed</b>' + T.esc(v.code + ': ' + e.message) + '</div>'; console.error(e); }
    setNav(v.code);
    document.title = (r.args[0] ? (T.pageName(v.code, r.args) || T.label(v.code)) + ' · ' + T.label(v.code) : T.label(v.code)) + ' · Fantasy Terminal';
    /* scroll: same page + other tab keeps the reader near the tabs; a new page starts at the top; refresh keeps place */
    var same = LAST && LAST.code === v.code && LAST.args[0] === r.args[0] && v.code !== 'HOME';
    if (keep) window.scrollTo(0, sy);
    else if (same) { var tb = root.querySelector('.ptabs'), y = tb ? tb.getBoundingClientRect().top + window.scrollY - document.getElementById('top').offsetHeight - 70 : 0; window.scrollTo(0, Math.max(0, Math.min(sy, y))); }
    else window.scrollTo(0, 0);
    if (!keep && LAST) focusPage(root, same, 0);   // not on the first render: Tab should still reach the skip link first
    LAST = { code: v.code, args: r.args }; selIdx = -1;
  }
  /* after a navigation, move focus into the new page (the active tab on a tab switch, else the h1) so keyboard and screen-reader
     users land on it; never steal focus from a field the reader is typing in */
  function focusPage(root, same, n) {
    var ae = document.activeElement, tag = ae && (ae.tagName || '').toLowerCase();
    if (!root.isConnected || tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (n && ae && ae !== document.body && root.contains(ae) && ae.isConnected) return;   // focus already sits in the page
    var t = same && root.querySelector('.ptabs a.on');
    if (!t) { t = root.querySelector('h1'); if (t) t.setAttribute('tabindex', '-1'); }
    if (t) try { t.focus({ preventScroll: true }); } catch (e) { }
    /* views that draw (or redraw) their header after data loads: try again while focus has fallen back to the body */
    if ((n || 0) < 15) setTimeout(function () { var a2 = document.activeElement; if (!t || !t.isConnected || a2 === document.body || !a2) focusPage(root, same, (n || 0) + 1); }, 120);
  }
  T.focusPage = function () { var a = activeRoot(), h = a && a.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } };

  function storedWS() { try { var a = JSON.parse(localStorage.getItem(WS_KEY) || 'null'); return Array.isArray(a) && a.length ? a : null; } catch (e) { return null; } }
  function teardownWS() {
    if (!WS) return;
    WS.panes.forEach(function (p) { if (typeof p.cleanup === 'function') try { p.cleanup(); } catch (e) { } p.dead = true; });
    WS = null; document.body.classList.remove('inws');
  }
  function renderWS(r) {
    if (typeof cleanup === 'function') try { cleanup(); } catch (e) { }
    cleanup = null; FULL = null; T.tip(null); closeRes();
    var keepFocus = WS ? WS.focus : 0;
    teardownWS();
    var segs = (r.raw.length ? r.raw : storedWS() || WS_DEF).slice(0, 4);
    WS = { panes: segs.map(paneParse).map(function (p) { p.back = []; p.fwd = []; p.gen = 0; return p; }), focus: 0, max: -1 };
    WS.focus = Math.min(keepFocus, WS.panes.length - 1);
    document.body.classList.add('inws'); window.scrollTo(0, 0);
    main.className = 'ws';
    main.innerHTML = '<div class="wsg"></div>';
    var g = main.firstChild;
    WS.panes.forEach(function (p) {
      p.el = document.createElement('section'); p.el.className = 'wp';
      p.el.innerHTML = '<header class="wph"><span class="wi"></span><b class="wc"></b><span class="wa"></span><span class="sp"></span>' +
        '<button type="button" data-act="back" title="Back in this pane ([)" aria-label="Back in this pane">‹</button><button type="button" data-act="max" title="Maximise (⌥↵)" aria-label="Maximise pane">⤢</button>' +
        '<button type="button" data-act="full" title="Open as a full page" aria-label="Open as a full page">↗</button><button type="button" data-act="close" title="Close pane" aria-label="Close pane">×</button></header><div class="wpb"></div>';
      p.body = p.el.lastChild; g.appendChild(p.el);
      renderPane(p);
    });
    LAST = { code: 'WS', args: [] };
    layout(); syncWS(); setNav('WS'); selIdx = -1;
  }
  function renderPane(p, keep) {
    if (typeof p.cleanup === 'function') try { p.cleanup(); } catch (e) { }
    p.cleanup = null;
    var v = VIEWS[p.code] || VIEWS.HOME, st = keep ? p.body.scrollTop : 0, gen = ++p.gen;
    if (!VIEWS[p.code] || p.code === 'WS') { p.code = 'HOME'; p.args = []; v = VIEWS.HOME; }
    p.body.className = 'wpb v-' + v.code;
    p.body.innerHTML = '<div' + (keep ? '' : ' class="fadein"') + '></div>';
    p.root = p.body.firstChild;
    var ctx = {
      pane: true, root: p.root, route: { code: p.code, args: p.args.slice() },
      go: function (h) { if (!p.dead) paneGo(p, h); },
      replace: function (h) { if (p.dead || p.gen !== gen) return; var q2 = T.parse(h); if (q2.code === 'WS') return; p.code = q2.code; p.args = q2.args; paneTitle(p); syncWS(); },
      title: function () { }
    };
    try { p.cleanup = v.render(p.root, p.args.slice(), ctx) || null; }
    catch (e) { p.body.innerHTML = '<div class="empty"><b>This pane failed</b>' + T.esc(v.code + ': ' + e.message) + '</div>'; console.error(e); }
    p.body.scrollTop = st;
    paneTitle(p);
  }
  function paneTitle(p) {
    var i = WS.panes.indexOf(p), h = p.el.firstChild, nm = T.pageName(p.code, p.args);
    h.querySelector('.wi').textContent = i + 1;
    h.querySelector('.wc').textContent = T.label(p.code);
    h.querySelector('.wa').textContent = nm || '';
    h.querySelector('[data-act=back]').disabled = !p.back.length;
  }
  function paneGo(p, h) {
    var q2 = T.parse(h);
    if (q2.code === 'WS') { location.hash = h; return; }
    p.back.push({ code: p.code, args: p.args }); if (p.back.length > 30) p.back.shift(); p.fwd = [];
    p.code = q2.code; p.args = q2.args;
    renderPane(p); focusPane(WS.panes.indexOf(p)); syncWS();
  }
  function paneStep(p, dir) {
    var from = dir < 0 ? p.back : p.fwd, to = dir < 0 ? p.fwd : p.back, x = from.pop();
    if (!x) return false;
    to.push({ code: p.code, args: p.args }); p.code = x.code; p.args = x.args;
    renderPane(p); syncWS(); return true;
  }
  function layout() {
    var g = main.querySelector('.wsg'); if (!g || !WS) return;
    g.className = 'wsg n' + WS.panes.length + (WS.max >= 0 ? ' max' : '');
    WS.panes.forEach(function (p, i) { p.el.classList.toggle('on', i === WS.focus); p.el.classList.toggle('mx', i === WS.max); p.el.dataset.i = i; paneTitle(p); });
  }
  function focusPane(i) {
    if (!WS || i < 0 || i >= WS.panes.length) return;
    if (WS.focus !== i) { rows().forEach(function (r) { r.classList.remove('kbsel'); }); selIdx = -1; }
    WS.focus = i;
    if (WS.max >= 0 && WS.max !== i) WS.max = i;
    layout();
  }
  function closePane(i) {
    var p = WS.panes[i]; if (!p) return;
    if (typeof p.cleanup === 'function') try { p.cleanup(); } catch (e) { }
    p.dead = true; p.el.remove(); WS.panes.splice(i, 1);
    if (!WS.panes.length) { location.hash = '#/HOME'; return; }
    WS.focus = Math.min(WS.focus, WS.panes.length - 1); WS.max = -1;
    layout(); syncWS();
  }
  function toggleMax() { if (!WS) return; WS.max = WS.max >= 0 ? -1 : WS.focus; layout(); }
  function syncWS() {
    if (!WS) return;
    try { history.replaceState(null, '', wsHash(WS.panes)); } catch (e) { }
    try { localStorage.setItem(WS_KEY, JSON.stringify(WS.panes.map(paneStr))); } catch (e) { }
    document.title = 'Split: ' + WS.panes.map(function (p) { return T.label(p.code); }).join(' | ') + ' · Fantasy Terminal';
  }
  /* navigate wherever the keyboard is: the focused pane in a workspace, else the page */
  function goActive(h, full) { if (WS && !full && !/^#\/?WS\b/i.test(h)) { var p = WS.panes[WS.focus]; if (p) return paneGo(p, h); } location.hash = h; }
  function rerenderAll() { if (WS) WS.panes.forEach(function (p) { renderPane(p, true); }); else render(true); }
  T.rerender = rerenderAll;

  /* ---------- search + command line ('/' or ⌘K) ----------
     Grammar (CONTRACT §7): SAS (team -> SCHD) · <name> / <initials> (player -> PLYR) · RANK (a code or nav word) ·
     <player|team> <FUNC> (<name> INJR, SAS RANK) · A vs B [vs C vs D] -> STRT · MTCH a, b, c / x, y, z -> MTCH ·
     TRDE a / x, y -> TRDE · A | B | C | D (split workspace; a leading | adds a pane). The parsed command (what ↵ does) leads
     the results; Pages, Teams and Players follow in groups. ⇧↵ opens full page from a pane. */
  var q, res, hits = [], hi = 0;
  function bestPlayer(s) {
    var l = fold(s.toLowerCase()).replace(/[\-.'’]/g, ' ').replace(/\s+/g, ' ').trim(), best = null, bs = 9;   // same folding as p.fn
    if (!l) return null;
    if (/^\d+$/.test(l)) return T.P[l] ? { kind: 'player', id: +l } : null;
    F.players.forEach(function (p) {
      var n = p.fn, sc = n === l ? 0 : (' ' + n).indexOf(' ' + l) >= 0 ? 1 : p.ini === l && l.length >= 2 ? 1.5 : l.length >= 3 && n.replace(/ /g, '').indexOf(l.replace(/ /g, '')) >= 0 ? 2 : 9;
      if (sc > 2) return; sc -= Math.min(p.fp || 0, 70) / 700;
      if (sc < bs) { bs = sc; best = p; }
    });
    return best ? { kind: 'player', id: best.id } : null;
  }
  function entity(s) {
    s = s.trim(); if (!s) return null;
    var u = s.toUpperCase(), l = s.toLowerCase();
    if (T.TM[u]) return { kind: 'team', tri: u };
    if (l.length >= 3) { var t = F.teams.filter(function (t) { var c = t.city.toLowerCase(), n = t.name.toLowerCase(); return c.indexOf(l) === 0 || n.indexOf(l) === 0 || (c + ' ' + n).indexOf(l) === 0; })[0]; if (t) return { kind: 'team', tri: t.tri }; }
    return bestPlayer(s);
  }
  function R(code, args, label) { return { r: { code: code, args: args }, h: T.href(code, args), label: label }; }
  function entLabel(e) { return e.kind === 'team' ? T.logo(e.tri, '', '') + ' ' + T.esc(e.tri) : T.esc(T.pname(e.id)); }
  function fcode(w) { var c = code(w); return VIEWS[c] ? c : null; }   // a function code or nav word -> code
  function apply(e, f) {
    var tri = e.kind === 'team' ? e.tri : T.P[e.id] && T.P[e.id].t, who = entLabel(e), nm = T.esc(T.label(f));
    if (e.kind === 'player' && f === 'SCHD') return tri ? R('SCHD', [tri], who + ' <span class="dim">→</span> ' + nm + ' ' + T.logo(tri, '', '') + ' ' + tri) : null;
    if (e.kind === 'team' && (f === 'PLYR' || f === 'STRT' || f === 'TRDE' || f === 'MTCH')) return R('RANK', [tri], 'Rankings <span class="dim">·</span> ' + who + ' <span class="dim">players</span>');
    return R(f, [e.kind === 'team' ? tri : e.id], nm + ' <span class="dim">·</span> ' + who);
  }
  function players(str) {   // 'name, name', 'first last and name' -> ids (greedy longest name first)
    var out = [];
    String(str || '').split(/,|\band\b|\+|&|;/i).forEach(function (chunk) {
      var tk = chunk.trim().split(/\s+/).filter(Boolean), i = 0, j, e;
      while (i < tk.length) { e = null; for (j = tk.length; j > i; j--) { e = bestPlayer(tk.slice(i, j).join(' ')); if (e) break; } if (!e) { i++; continue; } if (out.indexOf(e.id) < 0) out.push(e.id); i = j; }
    });
    return out;
  }
  function names(ids) { return ids.map(function (id) { return T.esc(T.pname(id)); }).join(' <span class="dim">·</span> '); }
  function one(qs) {
    var tk = qs.trim().split(/\s+/).filter(Boolean), U = tk.map(function (x) { return x.toUpperCase(); }), head = U[0], hc = tk.length ? fcode(tk[0]) : null;
    if (!tk.length) return null;
    if ((head === 'MTCH' || head === 'TRDE') && VIEWS[head] && qs.indexOf('/') > 0) {   // two-sided: MTCH a, b / x, y · TRDE give / get
      var sides = qs.trim().slice(4).split('/').map(players);
      if (sides.length >= 2 && sides[0].length && sides[1].length) return R(head, [sides[0].join(','), sides[1].join(',')], (head === 'MTCH' ? 'Matchup ' : 'Trade <span class="dim">give</span> ') + names(sides[0]) + ' <span class="ac">' + (head === 'MTCH' ? 'vs' : '⇄ get') + '</span> ' + names(sides[1]));
    }
    if (VIEWS.STRT && head !== 'MTCH' && head !== 'TRDE' && /\s(vs\.?|v)\s/i.test(' ' + qs + ' ')) {   // A vs B [vs C …] -> start/sit
      var body = head === 'STRT' ? qs.trim().slice(4) : qs, sv = [];
      body.split(/\s(?:vs\.?|v)\s/i).forEach(function (x) { players(x).forEach(function (id) { if (sv.indexOf(id) < 0) sv.push(id); }); });
      if (sv.length >= 2) return R('STRT', sv.slice(0, 4), 'Start/sit ' + names(sv.slice(0, 4)));
    }
    if (head === 'STRT' && tk.length > 1 && VIEWS.STRT) { var s2 = players(tk.slice(1).join(' ')); if (s2.length) return R('STRT', s2.slice(0, 4), 'Start/sit ' + names(s2.slice(0, 4))); }
    var last = VIEWS[U[U.length - 1]] ? U[U.length - 1] : null;
    if (tk.length > 1 && last && last !== 'WS') { var e1 = entity(tk.slice(0, -1).join(' ')); if (e1) return apply(e1, last); }
    if (VIEWS[head] && head !== 'WS') {
      if (tk.length === 1) return R(head, [], T.esc(T.label(head)) + ' <span class="dim">· ' + T.esc(VIEWS[head].desc || '') + '</span>');
      var e2 = entity(tk.slice(1).join(' '));
      if (e2 && (e2.kind === 'team' || tk.slice(1).join('').length >= 3)) return apply(e2, head);
      return R(head, tk.slice(1), T.esc(T.label(head)) + ' <span class="dim">·</span> ' + T.esc(tk.slice(1).join(' ')));
    }
    if (hc === 'WS' && tk.length === 1) return { r: null, h: '#/WS', label: 'Split <span class="dim">· last layout</span>', ws: true };
    if (tk.length === 1 && hc && hc !== 'WS' && head.length > 4) return R(hc, [], T.esc(T.label(hc)) + ' <span class="dim">· ' + T.esc(VIEWS[hc].desc || '') + '</span>');   // nav word: 'rankings'
    var e = tk.length === 1 && head.length <= 2 && T.views().some(function (v) { return !v.hidden && v.code !== 'WS' && v.code.indexOf(head) === 0; }) ? null : entity(qs);
    if (e) return e.kind === 'team' ? R('SCHD', [e.tri], T.logo(e.tri, '', '') + ' ' + T.esc(T.TM[e.tri].city + ' ' + T.TM[e.tri].name) + ' <span class="dim">schedule</span>') : R('PLYR', [e.id], entLabel(e));
    if (tk.length === 1) { var fv = T.views().filter(function (v) { return !v.hidden && v.code.indexOf(head) === 0; })[0]; if (fv && fv.code !== 'WS') return R(fv.code, [], T.esc(T.label(fv.code))); }
    return null;
  }
  /* T.cmd('<name> INJR') -> {h (href), label (html), ws} or null: what ↵ will do */
  T.cmd = function (qs) {
    qs = String(qs || '').trim(); if (!qs) return null;
    if (qs.indexOf('|') >= 0) {
      var add = qs.charAt(0) === '|' && WS, rs = qs.split('|').map(function (x) { return x.trim(); }).filter(Boolean).map(one);
      if (!rs.length || rs.some(function (x) { return !x || !x.r; })) return null;
      var panes = (add ? WS.panes.map(function (p) { return { code: p.code, args: p.args }; }) : []).concat(rs.map(function (x) { return x.r; })).slice(0, 4);
      return { h: wsHash(panes), ws: true, label: (add ? '<span class="dim">Add pane ·</span> ' : '<span class="dim">Split ·</span> ') + panes.map(function (p) { var n = T.pageName(p.code, p.args); return T.esc(T.label(p.code)) + (n ? ' <span class="dim">' + T.esc(n) + '</span>' : ''); }).join(' <span class="dim">|</span> ') };
    }
    return one(qs);
  };
  var PG = '<span class="mono mu">›</span>';
  function pageHit(v) { return { g: 'Pages', t: T.esc(T.label(v.code)), d: v.desc || '', h: '#/' + v.code, ic: PG }; }
  function navViews() { return T.NAV.map(function (n) { return VIEWS[n[0]]; }).filter(Boolean); }
  function search(qs) {
    qs = qs.trim().toLowerCase(); var out = [];
    if (!qs) return navViews().map(pageHit);
    if (qs.indexOf('|') >= 0 || qs.indexOf('/') >= 0) return out;
    var parts = qs.split(/\s+/), fn = parts.length > 1 && VIEWS[parts[parts.length - 1].toUpperCase()] ? parts.pop().toUpperCase() : null; qs = parts.join(' ');
    T.views().forEach(function (v) { if (v.hidden || v.nav === false && v.code.toLowerCase() !== qs) return; var w = T.label(v.code).toLowerCase(); if (v.code.toLowerCase().indexOf(qs) === 0 || w.indexOf(qs) === 0 || (qs.length >= 3 && (v.name || '').toLowerCase().indexOf(qs) >= 0)) out.push(pageHit(v)); });
    var tq = [];
    F.teams.forEach(function (t) { var s = (t.tri + ' ' + t.city + ' ' + t.name).toLowerCase(); if (t.tri.toLowerCase() === qs || s.indexOf(qs) >= 0) tq.push({ t: t, ex: t.tri.toLowerCase() === qs }); });
    tq.sort(function (a, b) { return (b.ex ? 1 : 0) - (a.ex ? 1 : 0); }).slice(0, 4).forEach(function (x) { var t = x.t; out.push({ g: 'Teams', t: T.esc(t.city + ' ' + t.name), d: t.tri + ' · ' + (t.wk || []).join('-') + ' games a week', h: '#/' + (fn && VIEWS[fn] && fn !== 'PLYR' ? fn : 'SCHD') + '/' + t.tri, ic: T.logo(t.tri, '', '') }); });
    var pl = [], fq = fold(qs);
    F.players.forEach(function (p) { var n = p.n.toLowerCase(), i = n.indexOf(qs); if (i >= 0 || p.fn.indexOf(fq) >= 0 || (qs.length >= 2 && p.ini === fq)) pl.push({ p: p, s: (i === 0 || n.indexOf(' ' + qs) >= 0 || p.ini === fq ? 0 : 1) - Math.min(p.fp || 0, 70) / 700 }); });
    pl.sort(function (a, b) { return a.s - b.s; }).slice(0, 10).forEach(function (x) { var st = T.status(x.p), f = fn && VIEWS[fn] && fn !== 'SCHD' ? fn : 'PLYR'; out.push({ g: 'Players', t: T.esc(x.p.n) + (st ? ' <span class="tag ' + st.cls + '">' + st.s + '</span>' : ''), d: x.p.t + ' · ' + (x.p.pos || '') + ' · ' + T.fx(x.p.fp, 1) + ' FP · #' + x.p.rk.espn, h: '#/' + f + '/' + x.p.id, ic: window.UI ? UI.face(x.p.id, 26) : '' }); });
    return out.slice(0, 24);
  }
  T.search = search;
  function routeText(h) { var r = T.parse(h); if (r.code === 'WS') return 'split · ' + r.raw.length + ' panes'; return [T.label(r.code)].concat(r.args).join(' '); }
  function showRes() {
    var c = T.cmd(q.value), where = WS && WS.panes[WS.focus] ? 'pane ' + (WS.focus + 1) : '';
    hits = search(q.value);
    if (c) { hits = hits.filter(function (x) { return x.h !== c.h; }); hits.unshift({ g: 'Enter opens', t: c.label, d: routeText(c.h) + (where && !c.ws ? ' → ' + where : ''), h: c.h, cmd: 1, ws: c.ws, ic: '<span class="mono am">↵</span>' }); }
    hi = 0;
    var g = null, html = '';
    hits.forEach(function (h, i) { if (h.g !== g) { g = h.g; html += '<div class="rg" role="presentation">' + g + '</div>'; } html += '<a href="' + T.esc(h.h) + '" data-i="' + i + '" id="hit-' + i + '" role="option" aria-selected="' + (i === hi) + '" class="' + (i === hi ? 'on' : '') + (h.cmd ? ' cmdp' : '') + '"><span class="ri">' + (h.ic || '') + '</span><span class="t">' + h.t + '</span><span class="d">' + T.esc(h.d || '') + '</span></a>'; });
    res.innerHTML = html || '<div class="none" role="presentation">No match for “' + T.esc(q.value) + '”. Try a team (SAS), a name or initials, Rankings, &lt;name&gt; INJR, A vs B, MTCH a, b / c, d, or HOME | RANK.</div>';
    res.hidden = false; q.setAttribute('aria-expanded', 'true');
    if (hits.length) q.setAttribute('aria-activedescendant', 'hit-' + hi); else q.removeAttribute('aria-activedescendant');
  }
  function moveRes(d) { if (!hits.length) return; hi = (hi + d + hits.length) % hits.length; res.querySelectorAll('a').forEach(function (a) { var on = +a.dataset.i === hi; a.classList.toggle('on', on); a.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) a.scrollIntoView({ block: 'nearest' }); }); q.setAttribute('aria-activedescendant', 'hit-' + hi); }
  function closeRes() { if (res) res.hidden = true; if (q) { q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); } }
  function runHit(h, full) { if (!h) return; q.value = ''; closeRes(); q.blur(); goActive(h.h, full); }
  T.focusSearch = function () { q.focus(); q.select(); showRes(); };

  /* ---------- keys (quiet: no key-hint footer; nav items carry their key in the tooltip) ----------
     / ⌘K search · j k rows · ↵ open (⇧↵ full page) · [ ] back / forward (in a pane: that pane) · 1–9 tabs · Esc ·
     g/h Today · r p s m a t i d c functions · w split · ⌥1–4 pane focus · ⌥↵ maximise. Views may claim keys (T.keys). */
  var selIdx = -1;
  function rows() { var a = activeRoot(); return a ? Array.prototype.slice.call(a.querySelectorAll('[data-href]')).filter(function (r) { return r.offsetParent; }) : []; }
  function sel(d) {
    var rs = rows(); if (!rs.length) return;
    rs.forEach(function (r) { r.classList.remove('kbsel'); });
    selIdx = Math.max(0, Math.min(rs.length - 1, (selIdx < 0 ? (d > 0 ? -1 : rs.length) : selIdx) + d));
    rs[selIdx].classList.add('kbsel'); rs[selIdx].scrollIntoView({ block: 'nearest' });
  }
  function keys(e) {
    var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); T.focusSearch(); return; }
    if (e.target === q) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveRes(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveRes(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); runHit(hits[hi], e.shiftKey); }
      else if (e.key === 'Escape') { q.value = ''; closeRes(); q.blur(); }
      return;
    }
    if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
    if (WS && e.altKey && !e.metaKey && !e.ctrlKey) {   // ⌥1–4 focus a pane, ⌥↵ maximise / restore it
      var dg = /^Digit([1-4])$/.exec(e.code || '');
      if (dg) { e.preventDefault(); focusPane(+dg[1] - 1); return; }
      if (e.key === 'Enter') { e.preventDefault(); toggleMax(); return; }
    }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-href]:not(a)') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); goActive(e.target.getAttribute('data-href'), e.shiftKey); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/' || e.key === ':') { e.preventDefault(); T.focusSearch(); return; }
    if (claimed(e)) return;
    if (e.key === 'j') { e.preventDefault(); sel(1); return; }
    if (e.key === 'k') { e.preventDefault(); sel(-1); return; }
    if (e.key === 'Enter' && selIdx >= 0) { var r = rows()[selIdx]; if (r) goActive(r.dataset.href, e.shiftKey); return; }
    if (e.key === '[' || e.key === 'Backspace') { if (!(WS && paneStep(WS.panes[WS.focus], -1))) history.back(); return; }
    if (e.key === ']') { if (!(WS && paneStep(WS.panes[WS.focus], 1))) history.forward(); return; }
    if (e.key === 'Escape') { var had = selIdx >= 0; rows().forEach(function (x) { x.classList.remove('kbsel'); }); selIdx = -1; if (!had && WS && WS.max >= 0) toggleMax(); return; }
    if (/^[1-9]$/.test(e.key)) { var a = activeRoot(), b = a && a.querySelectorAll('.ptabs a, .tabs button')[+e.key - 1]; if (b) b.click(); return; }
    if (e.key === 'w' && VIEWS.WS) { location.hash = WS ? '#/HOME' : '#/WS'; return; }
    var hot = { g: 'HOME', h: 'HOME', r: 'RANK', p: 'PLYR', s: 'STRT', m: 'MTCH', a: 'STRM', t: 'TRDE', i: 'INJR', d: 'SCHD', c: 'CALB' }[e.key];   // single-letter function hotkeys
    if (hot && VIEWS[hot]) goActive('#/' + hot);
  }
  /* clicks: pane chrome, then links and [data-href] rows (inside a pane they navigate that pane; ⌘/⇧-click opens full page) */
  function clicks(e) {
    if (e.defaultPrevented || e.button) return;
    var pe = WS && e.target.closest('.wp'), p = pe && WS.panes[+pe.dataset.i];
    var act = e.target.closest('[data-act]');
    if (p && act && act.closest('.wph')) {
      var i = WS.panes.indexOf(p), k = act.dataset.act;
      if (k === 'close') closePane(i); else if (k === 'full') location.hash = T.href(p.code, p.args); else if (k === 'max') { focusPane(i); toggleMax(); } else if (k === 'back') paneStep(p, -1);
      return;
    }
    var full = e.metaKey || e.shiftKey || e.ctrlKey, a = e.target.closest('a[href]');
    if (a) {
      var href = a.getAttribute('href');
      if (!p || a.target || !/^#(\/|[A-Za-z])/.test(href)) return;
      e.preventDefault();
      if (full) location.hash = href; else paneGo(p, href);
      return;
    }
    var r = e.target.closest('[data-href]');
    if (r && !e.target.closest('button,input,select,textarea,label')) { if (p && !full) paneGo(p, r.dataset.href); else location.hash = r.dataset.href; }
  }

  /* ---------- slate strip: tonight's games (T.nextSlate): tip time, teams, Desk win probability; then OUT / Q players on the
     slate (top 200 by projection, at most 8; '+N' links to Injuries); then 'Full slate ›' (Today). ‹ › scroll it when it overflows. */
  function strip() {
    var el = document.getElementById('strip'); if (!el || !T.G) return;
    var d = T.nextSlate(), html = '', m = T.meta, deskD = m.desk_asof ? T.day(m.desk_asof) : DASH;
    if (d) {
      var td = d === T.today(), gs = T.slateDay(d).filter(function (g) { return !g.f; }).sort(function (a, b) { return a.utc < b.utc ? -1 : a.utc > b.utc ? 1 : 0; });
      html += '<a class="sl" href="' + T.href('HOME', td ? [] : [d]) + '">' + (td ? 'Tonight' : 'Next slate') + '<b>' + T.esc(T.day(d)) + '</b></a>';
      gs.forEach(function (g) {
        var ph = g.p, hf = ph != null && ph >= 0.5, af = ph != null && ph < 0.5;
        var row = function (tri, p, fav) { return '<span>' + T.logo(tri, '', '') + '</span><span class="' + (fav ? 'w' : '') + '">' + tri + '</span><span class="n' + (fav ? ' w' : '') + '">' + (p == null ? '' : Math.round(p * 100) + '%') + '</span>'; };
        var tip = g.a + ' @ ' + g.h + ' · ' + T.tipET(g.utc) + ' ET' + (ph != null ? ' · Desk win probability ' + g.a + ' ' + T.pct(1 - ph) + ', ' + g.h + ' ' + T.pct(ph) + ' (Desk ' + deskD + ')' : ' · no Desk line yet') + ' · opens the ' + g.h + ' schedule';
        html += '<a class="sg" href="' + T.href('SCHD', [g.h]) + '" data-tip="' + T.esc(tip) + '">' + row(g.a, ph == null ? null : 1 - ph, af) + row(g.h, ph, hf) + '<span></span><span class="x">' + T.tipET(g.utc) + '</span></a>';
      });
      var on = {}; gs.forEach(function (g) { on[g.h] = on[g.a] = 1; });
      var hurt = T.POOL.slice(0, 200).filter(function (p) { var s = on[p.t] && T.status(p); return s && /^(OUT|SUSP|Q|DBT|DTD)$/.test(s.s); });
      if (hurt.length) {
        html += '<span class="sl">Out · Q<b>' + T.esc(m.inj_feed ? T.day(m.inj_feed) : '') + '</b></span>';
        hurt.slice(0, 8).forEach(function (p) { var s = T.status(p); html += '<a class="si" href="' + T.href('INJR', [p.id]) + '" data-tip="' + T.esc(p.n + ' · ' + s.tip) + '"><b>' + T.esc(T.short(p.n)) + '</b><span>' + p.t + ' <em class="' + s.cls + '">' + s.s + '</em></span></a>'; });
        if (hurt.length > 8) html += '<a class="si" href="#/INJR" data-tip="Every injury on the slate: Injuries"><b>+' + (hurt.length - 8) + '</b><span>more</span></a>';
      }
    } else html += '<span class="snone">No games left in the four-week window.</span>';
    el.innerHTML = '<div class="ss">' + html + '<a class="sall" href="#/HOME">Full slate ›</a></div><span class="sarw"><button type="button" class="sarr" data-d="-1" aria-label="Earlier">‹</button><button type="button" class="sarr" data-d="1" aria-label="Later">›</button></span>';
    var ss = el.firstChild; ss.addEventListener('scroll', stripEdges, { passive: true });
    stripEdges();
  }
  function stripEdges() {
    var el = document.getElementById('strip'), ss = el && el.querySelector('.ss'); if (!ss || !window.UI || !UI.edges) return;
    var e = UI.edges(ss), b = el.querySelectorAll('.sarr');
    el.classList.toggle('ovf', e.more);
    if (b.length === 2) { b[0].disabled = e.start; b[1].disabled = e.end; }
  }
  T.strip = strip;
  /* footer (quiet data stamps) + the top bar's as-of */
  function fmeta() {
    var m = T.meta, bt = m.built ? T.day(m.built) + (T.tipET(m.built) ? ' ' + T.tipET(m.built) + ' ET' : '') : '';
    var all = 'Sim run ' + m.run + ' thru ' + T.day(m.sim_thru) + ' · Desk ' + T.day(m.desk_asof) + ' · injuries ' + T.day(m.inj_feed) + ' · ESPN ' + T.day(m.espn_asof) + ' · schedule ' + T.day(m.sched_asof) + (bt ? ' · built ' + bt : '');
    document.getElementById('fmeta').innerHTML = (T.SINCE ? '<span class="sincek" data-tip="▲▼ marks compare with ' + T.esc(sinceLabel()) + '">Δ since ' + (T.SINCE.demo ? 'demo' : T.esc(T.day(T.SINCE.seen))) + '</span>' : '') +
      '<span data-tip="' + T.esc(m.proj || '') + '">Sim thru ' + T.esc(T.day(m.sim_thru)) + ' (' + T.esc(m.run) + ')</span><span>Desk ' + T.esc(T.day(m.desk_asof)) + '</span><span>Injuries ' + T.esc(T.day(m.inj_feed)) + '</span><span>ESPN ' + T.esc(T.day(m.espn_asof)) + '</span>' + (bt ? '<span>Updated ' + T.esc(bt) + '</span>' : '');
    var a = document.getElementById('asof'); if (a) { a.innerHTML = 'SIM THRU<b>' + T.esc(T.day(m.sim_thru)) + '</b>'; a.setAttribute('data-tip', all);
      /* R4: a sim 3+ days behind today tints the stamp with the warning ink (--sun) and says so in the tip */
      var age = m.sim_thru ? Math.round((Date.parse(T.today() + 'T12:00:00Z') - Date.parse(m.sim_thru + 'T12:00:00Z')) / 864e5) : 0, stale = age >= 3;
      a.classList.toggle('stale', stale); if (stale) a.setAttribute('data-tip', 'Sim is ' + age + ' days old. ' + all); }
  }
  var toastT;
  T.toast = function (msg, cls) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.className = cls || ''; t.innerHTML = msg; void t.offsetWidth; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 3600);
  };

  /* ---------- data refresh: poll T.STAMP_URL every 5 min and on tab focus; reload data.js in place on change ---------- */
  T.STAMP_URL = 'data/MANIFEST.json';
  var STAMP = null, busy = null, lastCheck = 0;
  function getStamp() {
    if (!T.STAMP_URL || !window.fetch) return Promise.reject(new Error('no stamp'));
    return fetch(T.STAMP_URL, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('stamp ' + r.status); return r.text(); });
  }
  /* T.checkData() -> Promise of 'same' | 'updated' | 'error' (call by hand to test) */
  T.checkData = function () {
    if (busy) return busy;
    lastCheck = Date.now();
    busy = getStamp().then(function (txt) {
      if (STAMP == null) { STAMP = txt; return 'same'; }   // first good read is the baseline
      if (txt === STAMP) return 'same';
      return T.reloadData(txt).then(function () { STAMP = txt; return 'updated'; });
    }).catch(function (e) { console.warn('data check:', e && e.message); return 'error'; }).then(function (r) { busy = null; return r; });
    return busy;
  };
  /* reload data.js in place, re-init, re-render every pane on the same routes */
  T.reloadData = function (stamp) {
    var old = window.FT, rev = 'r' + (stamp ? rnd(stamp).toString(36).slice(2, 10) : Date.now().toString(36));
    window.FT = null;
    return T.src('data/data.js', rev).then(function () {
      if (!window.FT || !window.FT.teams) throw new Error('data.js did not define FT');
      REV = rev; LOADS = {}; BANK = {}; BANKP = {}; CALB = null;
      init(window.FT); since(); strip(); fmeta(); rerenderAll();
      T.toast('<b>Data updated</b> · built ' + T.esc((T.meta.built || '').replace('T', ' ')));
    }).catch(function (e) { if (!window.FT) window.FT = old; T.toast('Data refresh failed · ' + T.esc(e.message), 'dn'); throw e; });
  };

  /* ---------- boot ---------- */
  T.boot = function () {
    main = document.getElementById('main'); q = document.getElementById('q'); res = document.getElementById('res'); tipEl = document.getElementById('tip');
    var need = [];
    if (!window.FT) { main.innerHTML = '<div class="skel" style="margin-top:40px"></div>'; need.push(T.src('data/data.js')); }
    if (!window.HOOPS_LOGOS) need.push(T.src('data/logos.js').catch(function () { }));
    return Promise.all(need).then(start, function (e) { main.innerHTML = '<div class="empty"><b>Data failed to load</b>' + T.esc(e.message) + '</div>'; });
  };
  function start() {
    init(window.FT);
    if (!VIEWS.WS) T.view('WS', { name: 'Split', desc: 'Split screen: up to four pages at once (A | B | C | D)', render: function () { } });
    document.getElementById('nav').innerHTML = T.NAV.filter(function (n) { return VIEWS[n[0]]; }).map(function (n) { return '<a href="#/' + n[0] + '" data-code="' + n[0] + '"' + (n[0] === 'WS' ? ' class="quiet"' : '') + ' title="' + T.esc(n[1] + ' (' + n[2] + ')') + '">' + n[1] + '</a>'; }).join('');
    var tb = document.getElementById('theme');
    tb.innerHTML = '<i aria-hidden="true"></i><span>' + (T.theme() === 'paper' ? 'Paper' : 'Terminal') + '</span>'; themeName(tb);
    tb.addEventListener('click', function () { T.setTheme(T.theme() === 'paper' ? 'terminal' : 'paper'); });
    since(); fmeta();
    q.addEventListener('input', showRes);
    q.addEventListener('focus', showRes);
    q.addEventListener('blur', function () { setTimeout(closeRes, 150); });
    res.addEventListener('mousedown', function (e) { var a = e.target.closest('a'); if (a) { e.preventDefault(); runHit(hits[+a.dataset.i], e.shiftKey || e.metaKey); } });
    document.addEventListener('keydown', keys);
    /* skip link: jump past the top bar and the strip to the page heading */
    var sk = document.querySelector('.skip'); if (sk) sk.addEventListener('click', function () { T.focusPage(); });
    var stp = document.getElementById('strip');
    if (stp) stp.addEventListener('click', function (e) { var b = e.target.closest('.sarr'); if (!b) return; var ss = stp.querySelector('.ss'); if (ss) ss.scrollBy({ left: +b.dataset.d * ss.clientWidth * 0.8, behavior: 'smooth' }); });
    window.addEventListener('resize', function () { clearTimeout(T._srz); T._srz = setTimeout(stripEdges, 150); });
    /* tips: hover, keyboard focus (focus-visible) and touch */
    document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t && e.target.matches(':focus-visible')) { var r = t.getBoundingClientRect(); T.tip(t.getAttribute('data-tip'), r.left - 14, r.bottom - 8); } });
    document.addEventListener('focusout', function () { T.tip(null); });
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      var t = e.target.closest && e.target.closest('[data-tip]');
      if (!t || e.target.closest('a, [data-href], button, input, select, label')) { T.tip(null); return; }
      T.tip(t.getAttribute('data-tip'), e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) T.tip(t.getAttribute('data-tip'), e.clientX, e.clientY); });
    document.addEventListener('mousemove', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) T.tip(t.getAttribute('data-tip'), e.clientX, e.clientY); else if (!e.target.closest('.ch')) T.tip(null); });
    window.addEventListener('scroll', function () { T.tip(null); }, { passive: true });
    main.addEventListener('mousedown', function (e) { var pe = WS && e.target.closest('.wp'); if (pe) focusPane(+pe.dataset.i); });
    main.addEventListener('dblclick', function (e) { var h = WS && e.target.closest('.wph'); if (h && !e.target.closest('button')) toggleMax(); });
    main.addEventListener('click', clicks);
    window.addEventListener('hashchange', function () { render(); });
    strip(); render();
    getStamp().then(function (t) { if (STAMP == null) STAMP = t; }, function () { });
    setInterval(T.checkData, 5 * 60e3);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - lastCheck > 30e3) T.checkData(); });
  }
})();
