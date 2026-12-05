/* Player page (SPEC §4): #/player/<id>[/overview|log|shooting|rating|tracking].
   Sticky profile card (identity, status, btb-style percentile rows) + five tabs. Desk data: T.P / T.pd / T.pre / T.GL /
   T.ALL. Box, shots and tracking: T.stats() (HS_LEAGUE) and T.statsP(id) ({gl, sh, sh0}). Every block degrades to an
   empty state when a player has no stats (G League, college, historical, injured all season).
   Local components (this file only): dailyChart (T.chart on an index axis that skips summers, season dividers, team
   ribbon), rolling helpers, split aggregates. */
(function () {
  'use strict';
  var D = T.DASH, esc = T.esc, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var TABS = [['overview', 'Overview'], ['log', 'Game log'], ['shooting', 'Shooting'], ['rating', 'Rating'], ['tracking', 'Tracking']];
  var RANGES = [['1M', 30], ['3M', 91], ['6M', 182], ['1Y', 365], ['3Y', 1095], ['MAX', 1e9]];
  var PM = '±', NS = 'http://www.w3.org/2000/svg';
  /* view state that survives tab switches and player changes (not in the URL) */
  var ST = { gstat: 'pts', gloc: 'all', gres: 'all', glast: 'all', groll: '5', ssea: '26', smode: 'dots', slast: 'all', range: '1Y', mode: 'net', season: null, tstat: 'deflections' };

  css();
  T.view('player', { title: 'Player', nav: 'players', render: render });

  /* ================= helpers ================= */
  function num(v) { return v != null && !isNaN(v) && isFinite(v); }
  function f0(v) { return T.fx(v, 0); }
  function f1(v) { return T.fx(v, 1); }
  function f2(v) { return T.fx(v, 2); }
  function pc(v) { return num(v) ? T.fx(v, 1) + '%' : D; }
  function pc0(v) { return num(v) ? Math.round(v) + '%' : D; }
  function sd(iso) { return iso ? +iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1] : D; }
  function sum(a, f) { var s = 0; for (var i = 0; i < a.length; i++) { var v = f ? f(a[i], i) : a[i]; if (num(v)) s += v; } return s; }
  function avg(a, f) { var s = 0, n = 0; a.forEach(function (x, i) { var v = f ? f(x, i) : x; if (num(v)) { s += v; n++; } }); return n ? s / n : null; }
  function median(a) { a = a.filter(num).sort(function (x, y) { return x - y; }); if (!a.length) return null; var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  /* percentile of v in an ascending array (ties count half) */
  function pctIn(s, v) {
    if (!num(v) || !s || !s.length) return null;
    var lo = 0, hi = s.length; while (lo < hi) { var m = (lo + hi) >> 1; if (s[m] < v) lo = m + 1; else hi = m; }
    var lt = lo; hi = s.length; while (lo < hi) { var m2 = (lo + hi) >> 1; if (s[m2] <= v) lo = m2 + 1; else hi = m2; }
    return Math.max(0, Math.min(100, (lt + (lo - lt) / 2) / s.length * 100));
  }
  function bucket(bk) { bk = String(bk || ''); return !bk ? null : bk === 'C' ? 'C' : /G/.test(bk) ? 'G' : 'F'; }
  var BKN = { G: 'Guard', F: 'Forward', C: 'Center' };
  function season(t) { var d = T.dayN(t), y = +d.slice(0, 4), m = +d.slice(5, 7), dd = +d.slice(8, 10); return y + (m > 10 || (m === 10 && dd >= 15) ? 1 : 0); }
  function sLabel(y) { return (y - 1) + '-' + String(y).slice(2); }
  function status(p) {
    var t = p && p.t && T.TM[p.t], inj = t && t.inj && t.inj[p.id];
    if (!inj) return null;
    var s = inj[0] || '', c = /out|susp/i.test(s) ? 'dn' : /doubt|quest|day/i.test(s) ? 'am' : '';
    return { s: s, ret: inj[1], pr: inj[2], cls: c };
  }
  function oppTxt(ha, opp) { return (ha === 'A' ? '@ ' : 'vs ') + opp; }
  function sayList(a) { return UI.list(a.map(function (x) { return '<b>' + x + '</b>'; })); }

  /* Desk pools (rated players, 250+ poss): sorted arrays for impact percentiles, cached per build */
  var POOLC = null;
  function pools() {
    var key = T.meta && T.meta.built;
    if (POOLC && POOLC.key === key) return POOLC;
    var a = function (f) { return T.POOL.map(f).sort(function (x, y) { return x - y; }); };
    POOLC = { key: key, net: a(T.net), o: a(function (p) { return p.o; }), d: a(function (p) { return p.d; }) };
    return POOLC;
  }
  /* stats extras computed here from zones (rim FG%, shot shares) with percentiles among qualified players */
  var EXTC = null;
  function extOne(q) {
    var z = q.zone; if (!z) return {};
    var fga = 0; UI.ZONES.forEach(function (k) { fga += (z[k[0]] || [0, 0])[1]; });
    var r = z.rim || [0, 0], m = z.mid || [0, 0], c = z.c3 || [0, 0], pt = z.paint || [0, 0];
    return { fga: fga, rimfg: r[1] ? r[0] / r[1] * 100 : null, rimN: r[1], rimsh: fga ? r[1] / fga * 100 : null, midsh: fga ? m[1] / fga * 100 : null, c3sh: fga ? c[1] / fga * 100 : null, inside: fga ? (r[1] + pt[1]) / fga * 100 : null };
  }
  function ext(L) {
    if (EXTC && EXTC.key === L.meta.built) return EXTC;
    var per = {}, vals = { rimfg: [], rimsh: [], midsh: [], c3sh: [] }, Q = [];
    Object.keys(L.players).forEach(function (id) {
      var q = L.players[id], e = per[id] = extOne(q);
      if (!(q.pct && q.pct.mpg != null)) return;
      Q.push(id);
      if (e.rimN >= 20) vals.rimfg.push(e.rimfg);
      if (e.fga >= 50) ['rimsh', 'midsh', 'c3sh'].forEach(function (k) { vals[k].push(e[k]); });
    });
    Object.keys(vals).forEach(function (k) { vals[k].sort(function (x, y) { return x - y; }); });
    return (EXTC = { key: L.meta.built, per: per, vals: vals, Q: Q });
  }

  /* metric catalogue: key -> [label, format, source ('adv' | 'trk' | 'x' computed), tip, phrase for headlines] */
  var MET = {
    pts36: ['Points / 36', f1, 'adv', 'Points per 36 minutes', 'scoring volume'],
    usg: ['Usage', pc, 'adv', 'Share of team plays used while on the floor', 'usage'],
    ts: ['True shooting', pc, 'adv', 'Points per shooting possession (FGA + 0.44 FTA)', 'true shooting'],
    ftr: ['FT rate', f1, 'adv', 'Free-throw attempts per 100 field-goal attempts', 'getting to the line'],
    efg: ['Effective FG%', pc, 'adv', 'FG% with threes worth 1.5', 'effective FG%'],
    fg3: ['3P%', pc, 'adv', 'Needs 20+ attempts for a percentile', '3P%'],
    ft: ['FT%', pc, 'adv', 'Needs 20+ attempts for a percentile', 'FT%'],
    tpar: ['3PA rate', pc, 'adv', 'Share of field-goal attempts from three', 'three-point volume'],
    ast36: ['Assists / 36', f1, 'adv', 'Assists per 36 minutes', 'assists per 36'],
    ast_pct: ['Assist %', pc, 'adv', 'Share of teammate baskets he assisted while on the floor', 'assist %'],
    tov_pct: ['Turnover %', pc, 'adv', 'Turnovers per 100 plays; lower is better (percentile inverted)', 'ball security'],
    tov36: ['Turnovers / 36', f1, 'adv', 'Lower is better (percentile inverted)', 'turnovers per 36'],
    reb36: ['Rebounds / 36', f1, 'adv', 'Rebounds per 36 minutes', 'rebounds per 36'],
    orb_pct: ['Off. rebound %', pc, 'adv', 'Share of available offensive rebounds grabbed', 'offensive rebounding'],
    drb_pct: ['Def. rebound %', pc, 'adv', 'Share of available defensive rebounds grabbed', 'defensive rebounding'],
    stl36: ['Steals / 36', f1, 'adv', 'Steals per 36 minutes', 'steals per 36'],
    blk36: ['Blocks / 36', f1, 'adv', 'Blocks per 36 minutes', 'blocks per 36'],
    mpg: ['Minutes', f1, 'adv', 'Minutes per game', 'minutes'],
    rimfg: ['Rim FG%', pc, 'x', 'FG% within 4 ft; percentile needs 20+ rim attempts', 'finishing at the rim'],
    rimsh: ['Rim share', pc, 'x', 'Share of FGA within 4 ft', 'rim volume'],
    midsh: ['Mid-range share', pc, 'x', 'Share of FGA from 2-point range outside the paint', 'mid-range volume'],
    c3sh: ['Corner-3 share', pc, 'x', 'Share of FGA from the corners', 'corner threes'],
    touches: ['Touches', f1, 'trk', 'Per game; percentile per 36 minutes', 'touches'],
    passes: ['Passes', f1, 'trk', 'Per game; percentile per 36 minutes', 'passing volume'],
    sec_ast: ['Secondary assists', f1, 'trk', 'Per game; percentile per 36 minutes', 'secondary assists'],
    dist: ['Miles run', f2, 'trk', 'Miles per game; percentile per 36 minutes', 'distance covered'],
    speed: ['Speed (mph)', f2, 'trk', 'Miles per hour, minute-weighted', 'speed'],
    reb_chances: ['Rebound chances', f1, 'trk', 'Per game; percentile per 36 minutes', 'rebound chances'],
    cont_fga: ['Contested FGA', f1, 'trk', 'His own contested shots per game; percentile per 36', 'contested shots taken'],
    rim_dfga: ['Rim FGA defended', f1, 'trk', 'Opponent shots at the rim he defended, per game', 'rim protection volume'],
    rim_dfg_pct: ['Rim FG% allowed', pc, 'trk', 'Opponent FG% at the rim when he defends; lower is better (percentile inverted, 20+ attempts)', 'rim protection'],
    deflections: ['Deflections', f1, 'trk', 'Per game; percentile per 36 minutes', 'deflections'],
    contested: ['Shots contested', f1, 'trk', 'Per game; percentile per 36 minutes', 'contests'],
    screen_ast: ['Screen assists', f1, 'trk', 'Per game; percentile per 36 minutes', 'screen assists'],
    loose: ['Loose balls', f2, 'trk', 'Recovered per game; percentile per 36 minutes', 'loose balls'],
    boxouts: ['Box outs', f2, 'trk', 'Per game; percentile per 36 minutes', 'box outs'],
    charges: ['Charges drawn', f2, 'trk', 'Per game; percentile per 36 minutes', 'charges drawn']
  };
  var SKILL = ['pts36', 'usg', 'ts', 'ftr', 'efg', 'fg3', 'ft', 'rimfg', 'ast36', 'ast_pct', 'tov_pct', 'reb36', 'orb_pct', 'drb_pct', 'stl36', 'blk36', 'deflections', 'rim_dfg_pct', 'loose', 'contested'];
  function mval(X, k) { var m = MET[k], lp = X.lp; if (!lp) return null; if (m[2] === 'adv') return lp.adv ? lp.adv[k] : null; if (m[2] === 'trk') return lp.trk ? lp.trk[k] : null; return X.ext ? X.ext[k] : null; }
  function mpct(X, k) {
    var m = MET[k], lp = X.lp; if (!lp) return null;
    if (m[2] !== 'x') return lp.pct && num(lp.pct[k]) ? lp.pct[k] : null;
    if (!(lp.pct && lp.pct.mpg != null) || !X.ext) return null;
    if (k === 'rimfg' && !(X.ext.rimN >= 20)) return null;
    if (k !== 'rimfg' && !(X.ext.fga >= 50)) return null;
    return pctIn(X.E.vals[k], X.ext[k]);
  }
  function mrow(X, k, href) { var m = MET[k]; return { label: m[0], value: m[1](mval(X, k)), pct: mpct(X, k), tip: m[3], href: href }; }

  /* box totals (cols order) */
  var C = { gp: 0, gs: 1, min: 2, pts: 3, reb: 4, oreb: 5, dreb: 6, ast: 7, stl: 8, blk: 9, tov: 10, pf: 11, fgm: 12, fga: 13, tpm: 14, tpa: 15, ftm: 16, fta: 17, pm: 18 };
  function pg(tot, k) { return tot && tot[0] ? tot[C[k]] / tot[0] : null; }
  /* a game-log row as an object */
  function gRow(r, i, L) {
    var g = L && L.games && L.games[r[0]], us = null, them = null;
    if (g) { var home = r[3] === 'H'; us = home ? g[3] : g[4]; them = home ? g[4] : g[3]; }
    var tsa = 2 * (r[16] + 0.44 * r[20]);
    return { i: i, gid: r[0], date: r[1], opp: r[2], ha: r[3], wl: r[4], st: r[5], min: r[6], pts: r[7], reb: r[8], oreb: r[9], dreb: r[8] - r[9], ast: r[10], stl: r[11], blk: r[12], tov: r[13], pf: r[14],
      fgm: r[15], fga: r[16], tpm: r[17], tpa: r[18], ftm: r[19], fta: r[20], pm: r[21], us: us, them: them,
      ts: tsa ? r[7] / tsa * 100 : null, fgp: r[16] ? r[15] / r[16] * 100 : null, tpp: r[18] ? r[17] / r[18] * 100 : null, stk: r[11] + r[12],
      gmsc: r[7] + 0.4 * r[15] - 0.7 * r[16] - 0.4 * (r[20] - r[19]) + 0.7 * r[9] + 0.3 * (r[8] - r[9]) + r[11] + 0.7 * r[10] + 0.7 * r[12] - 0.4 * r[14] - r[13] };
  }
  /* averages of a set of game rows (ratio stats from sums) */
  function agg(rows, label) {
    var n = rows.length, o = { avg: true, label: label, gp: n, date: label };
    if (!n) return o;
    ['min', 'pts', 'reb', 'oreb', 'dreb', 'ast', 'stl', 'blk', 'tov', 'pf', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'pm', 'stk', 'gmsc'].forEach(function (k) { o[k] = sum(rows, function (r) { return r[k]; }) / n; });
    var tsa = 2 * (o.fga + 0.44 * o.fta);
    o.ts = tsa ? o.pts / tsa * 100 : null; o.fgp = o.fga ? o.fgm / o.fga * 100 : null; o.tpp = o.tpa ? o.tpm / o.tpa * 100 : null;
    o.w = rows.filter(function (r) { return r.wl === 'W'; }).length;
    return o;
  }
  /* game-log chart stats: value fn, or ratio (num/den x100) for rolling sums */
  var GST = [
    { k: 'pts', l: 'PTS', name: 'points', d: 1 }, { k: 'reb', l: 'REB', name: 'rebounds', d: 1 }, { k: 'ast', l: 'AST', name: 'assists', d: 1 },
    { k: 'min', l: 'MIN', name: 'minutes', d: 1 }, { k: 'ts', l: 'TS%', name: 'true shooting', d: 1, pct: 1, n: function (r) { return r.pts; }, dn: function (r) { return 2 * (r.fga + 0.44 * r.fta); } },
    { k: 'tpm', l: '3PM', name: 'threes made', d: 1 }, { k: 'fga', l: 'FGA', name: 'shot attempts', d: 1 }, { k: 'stk', l: 'STL+BLK', name: 'steals plus blocks', d: 1 },
    { k: 'tov', l: 'TOV', name: 'turnovers', d: 1, low: 1 }, { k: 'pm', l: '+/−', name: 'plus-minus', d: 1, sign: 1 }, { k: 'gmsc', l: 'GmSc', name: 'game score', d: 1 }
  ];
  function gst(k) { return GST.filter(function (s) { return s.k === k; })[0] || GST[0]; }
  function statOf(s, rows) {   // season-style average of a stat over rows
    if (!rows.length) return null;
    if (s.n) { var dd = sum(rows, s.dn); return dd ? sum(rows, s.n) / dd * 100 : null; }
    return avg(rows, function (r) { return r[s.k]; });
  }
  function rolling(s, rows, w) { return rows.map(function (r, i) { return i < w - 1 ? null : statOf(s, rows.slice(i - w + 1, i + 1)); }); }

  /* ================= render ================= */
  function render(root, args, ctx) {
    var id = parseInt(args[0], 10);
    if (!id) {
      root.innerHTML = T.page({ crumbs: [['Players', '#/players'], 'Player'], title: 'Player' }) + UI.empty('No player chosen', 'Search above, or browse <a class="am" href="#/players">Players</a>.');
      return;
    }
    var tab = T.tab(args[1], TABS), stops = [];
    var X = { id: id, tab: tab, root: root, ctx: ctx, stops: stops, p: T.P[id] || null, h: T.ALL[id] || null, g: T.GL[id] || null };
    root.innerHTML = header(X) + '<div class="lay"><aside class="side">' + UI.skel(560) + '</aside><div class="pmain">' + UI.skel(110) + '<div style="height:18px"></div>' + UI.skel(320) + '</div></div>';
    Promise.all([T.stats().catch(function () { return null; }), T.statsP(id).catch(function () { return null; })]).then(function (r) {
      if (!T.active(root)) return;
      X.L = r[0]; X.S = r[1];
      X.lp = X.L && X.L.players[id] || null;
      X.E = X.L ? ext(X.L) : null; X.ext = X.E && X.lp ? X.E.per[id] : null;
      X.thru = X.L ? X.L.meta.through : null;
      X.gl = X.S && X.S.gl ? X.S.gl.map(function (g, i) { return gRow(g, i, X.L); }) : [];
      X.seasons = X.L && X.L.seasons[id] || null;
      if (!X.p && !X.lp && !X.h && !X.g && !X.seasons && T.pname(id) === String(id)) {
        root.innerHTML = T.page({ crumbs: [['Players', '#/players'], 'Unknown'], title: 'Unknown player' }) + UI.empty('No player ' + id, 'This id is not in the Desk export or the box-score files. Try the search box.');
        return;
      }
      root.innerHTML = header(X) + '<div class="lay"><aside class="side">' + side(X) + '</aside><div class="pmain" id="pm"></div></div>';
      ctx.title(nm(X));
      var main = root.querySelector('#pm');
      try { ({ overview: overview, log: gamelog, shooting: shooting, rating: rating, tracking: tracking })[tab](main, X); }
      catch (e) { main.innerHTML = UI.empty('This tab failed', esc(e.message)); console.error(e); }
    });
    return function () { stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  }
  function nm(X) { var n = T.pname(X.id); return n === String(X.id) && X.lp ? X.lp.n : n; }
  function teamOf(X) { return X.p && X.p.t || X.lp && X.lp.t || null; }
  function mount(X, el, fn) { X.stops.push(UI.mount(el, fn)); }

  /* ---------- header ---------- */
  /* position (PG…C from stats D6, else the Desk bucket), height and age as one plain line */
  var POS5 = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center' };
  function ht(inch) { return num(inch) && inch > 50 ? Math.floor(inch / 12) + '-' + Math.round(inch % 12) : ''; }
  function bio(X, short) {
    var p = X.p, lp = X.lp, pos = lp && lp.pos5 ? (short ? lp.pos5 : POS5[lp.pos5]) : p && p.bk ? p.bk : lp && lp.pos ? (short ? lp.pos : BKN[lp.pos]) : '';
    return [pos, lp && ht(lp.ht), lp && lp.wt ? lp.wt + ' lb' : '', p && p.age ? 'age ' + T.fx(p.age, 1) : ''].filter(Boolean);
  }
  /* the hero line under the name (G2/P3): his main numbers set in type, rating with its rank in parentheses */
  function heroNums(X) {
    var p = X.p, lp = X.lp, out = [];
    if (lp && lp.tot && lp.tot[0]) {
      var t = lp.tot;
      out.push({ v: f1(pg(t, 'pts')), l: 'pts', tip: t[0] + ' games, ' + f1(lp.adv.mpg) + ' minutes a game' });
      out.push({ v: f1(pg(t, 'reb')), l: 'reb' }, { v: f1(pg(t, 'ast')), l: 'ast' });
      if (num(lp.adv.ts)) out.push({ v: T.fx(lp.adv.ts, 1) + '%', l: 'TS', tip: 'True shooting; league ' + pc(X.L.lg.ts) });
    } else if (X.seasons && X.seasons.length) {
      var s = X.seasons[X.seasons.length - 1];
      out.push({ v: f1(s[4]), l: 'pts', sub: s[0] }, { v: f1(s[5]), l: 'reb' }, { v: f1(s[6]), l: 'ast' });
    }
    if (p) { var n = T.net(p); out.push({ v: T.sg(n, 1), l: 'rating', rank: p.rank || null, of: T.POOL.length, tone: T.cls(n, 0.05), href: '#/player/' + X.id + '/rating', tip: 'Points per 100 possessions above an average player' + (p.rank ? '; ' + T.ordinal(p.rank) + ' of ' + T.POOL.length + ' rated players' : '') }); }
    return out;
  }
  function header(X) {
    var p = X.p, tri = teamOf(X), t = tri && T.TM[tri], name = nm(X), bits = [];
    if (t) bits.push(UI.team(tri, { px: 22, name: 'full', code: false, cls: 'ptm' }));
    else if (X.h) bits.push('<span>Last NBA season ' + X.h[3] + '–' + String(X.h[3] + 1).slice(2) + '</span>');
    else if (!X.L) bits.push('<span class="mu">Loading…</span>');
    var b = bio(X);
    if (b.length) bits.push('<span class="m">' + b.map(esc).join(' · ') + '</span>');
    var st = status(p);
    if (st) bits.push('<span class="tag ' + st.cls + '" data-tip="' + esc((st.ret ? 'Estimated return ' + T.day(st.ret) + '. ' : '') + (st.pr != null ? 'Chance he plays next game: ' + T.pct(st.pr) : '')) + '">' + esc(st.s) + '</span>');
    var sim = p && p.sim ? p.sim.filter(function (i) { return T.P[i]; }) : [];
    var right = '<a class="tag" href="#/compare/' + X.id + (sim[0] ? '/' + sim[0] : '') + '" data-tip="Compare with ' + esc(sim[0] ? T.pname(sim[0]) + ', the most similar player' : 'another player') + '">Compare</a>' +
      (tri && t ? '<a class="tag" href="#/team/' + tri + '/roster">' + esc(tri) + ' roster</a>' : '');
    return T.page({
      crumbs: [['Players', '#/players'], name], title: esc(name), sub: bits.join(''), right: right, wash: t ? tri : null,
      nums: X.L || X.p ? heroNums(X) : null,
      lead: UI.face({ id: X.id, n: name, t: tri }, 104), tabs: TABS, tab: X.tab, base: '#/player/' + X.id
    });
  }

  /* ---------- sticky profile card ---------- */
  function side(X) {
    var p = X.p, lp = X.lp, groups = [], h = '', st = status(p);
    /* G1/P3: name, face and team already sit in the header; the card keeps status, usage line and 8 key percentiles */
    if (st) h += '<div class="pst mono sm"><span class="tag ' + st.cls + '">' + esc(st.s) + '</span>' + (st.ret ? ' est. return <b>' + T.day(st.ret) + '</b>' : '') + (st.pr != null ? ' · plays next <b>' + T.pct(st.pr) + '</b>' : '') + '</div>';
    if (lp) h += '<div class="pst mono sm"><b>' + lp.tot[0] + '</b> games · <b>' + lp.tot[1] + '</b> starts · <b>' + f1(lp.adv.mpg) + '</b> min</div>';
    var P = p ? pools() : null, rt = '#/player/' + X.id + '/rating', sh = '#/player/' + X.id + '/shooting', tr = '#/player/' + X.id + '/tracking';
    var netRow = p ? { label: 'Net rating', short: 'Rating', value: T.sg(T.net(p), 1), pct: pctIn(P.net, T.net(p)), tip: 'Points per 100 possessions above average; percentile among ' + T.POOL.length + ' rated players', href: rt } : null;
    var key = [];
    if (netRow) key.push(netRow);
    if (lp) [['pts36', 'Scoring'], ['ts', 'Efficiency', sh], ['fg3', '3P%', sh], ['ast36', 'Passing'], ['reb36', 'Boards'], ['stl36', 'Steals'], ['blk36', 'Blocks']].forEach(function (k) { var r = mrow(X, k[0], k[2]); r.short = k[1]; key.push(r); });
    if (p) groups.push({ name: 'Impact · rating', rows: [netRow,
      { label: 'Offense', value: T.sg(p.o, 1), pct: pctIn(P.o, p.o), tip: 'Offensive rating per 100 possessions', href: rt },
      { label: 'Defense', value: T.sg(p.d, 1), pct: pctIn(P.d, p.d), tip: 'Defensive rating per 100 possessions (positive = good)', href: rt }] });
    if (lp) {
      groups.push({ name: 'Scoring', rows: [mrow(X, 'pts36'), mrow(X, 'usg'), mrow(X, 'ts', sh), mrow(X, 'ftr')] });
      groups.push({ name: 'Shooting', rows: [mrow(X, 'rimfg', sh), mrow(X, 'fg3', sh), mrow(X, 'ft'), mrow(X, 'efg', sh)] });
      groups.push({ name: 'Tendencies', rows: [mrow(X, 'rimsh', sh), mrow(X, 'midsh', sh), mrow(X, 'tpar', sh), mrow(X, 'touches', tr)] });
      groups.push({ name: 'Playmaking', rows: [mrow(X, 'ast36'), mrow(X, 'ast_pct'), mrow(X, 'tov_pct'), mrow(X, 'passes', tr)] });
      groups.push({ name: 'Rebounding', rows: [mrow(X, 'reb36'), mrow(X, 'orb_pct'), mrow(X, 'drb_pct'), mrow(X, 'reb_chances', tr)] });
      groups.push({ name: 'Defense', rows: [mrow(X, 'stl36'), mrow(X, 'blk36'), mrow(X, 'deflections', tr), mrow(X, 'rim_dfg_pct', tr)] });
      groups.push({ name: 'Hustle', rows: [mrow(X, 'loose', tr), mrow(X, 'contested', tr), mrow(X, 'boxouts', tr), mrow(X, 'charges', tr)] });
      if (!lp.trk) groups.forEach(function (g) { g.rows = g.rows.filter(function (r) { return !/tracking$/.test(r.href || ''); }); });
    }
    if (key.length) h += SIDEV === 'radar' ? radar(key) : '<div class="pkey">' + UI.pctRows([{ rows: key }]) + '</div>';
    var nr = groups.reduce(function (a, g) { return a + g.rows.length; }, 0);
    if (nr > key.length) h += '<details class="pdet"><summary><span>All percentiles</span><span class="mu">' + nr + ' stats</span></summary><div class="pgrp">' + UI.pctRows(groups) + '</div></details>';
    var notes = [];
    if (lp && !(lp.pct && lp.pct.mpg != null)) notes.push('Not qualified for box percentiles yet (10+ games, 15+ minutes a game).');
    else if (lp && X.E) notes.push('Percentile among ' + X.E.Q.length + ' qualified players' + (p ? '; rating among ' + T.POOL.length + ' rated' : '') + '.');
    if (!lp) notes.push(X.L ? 'No NBA games in 2026-27.' : 'Box-score stats are not in this build.');
    h += '<p class="note">' + notes.join(' ') + '</p>';
    return UI.card({ title: 'Key percentiles', meta: UI.asof(X.thru || T.meta.asof, 'thru '), body: h, cls: 'pcard' });
  }
  var SIDEV = 'radar';   /* G1: tried 8 percentile bars vs this radar (5 Dec); the radar reads as one shape and won */
  /* 8-axis percentile radar: rings at 25/50/75, the league-median ring dashed */
  function radar(rows) {
    var W = 330, Hh = 250, cx = W / 2, cy = 124, R = 80, n = rows.length, s = '<svg class="prad" viewBox="0 0 ' + W + ' ' + Hh + '" width="100%">';
    var pt = function (i, f) { var a = -Math.PI / 2 + i / n * 2 * Math.PI; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
    [0.25, 0.5, 0.75, 1].forEach(function (f) { s += '<polygon class="rg' + (f === 0.5 ? ' md' : '') + '" points="' + rows.map(function (_, i) { return pt(i, f).map(function (v) { return v.toFixed(1); }).join(','); }).join(' ') + '"/>'; });
    rows.forEach(function (_, i) { var e = pt(i, 1); s += '<line class="rx" x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '"/>'; });
    var ps = rows.map(function (r, i) { return pt(i, Math.max(0.03, (num(r.pct) ? r.pct : 0) / 100)); });
    s += '<polygon class="pp" points="' + ps.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>';
    rows.forEach(function (r, i) {
      var q = ps[i], e = pt(i, 1.2), anc = Math.abs(e[0] - cx) < 8 ? 'middle' : e[0] > cx ? 'start' : 'end', tone = UI.tone(r.pct);
      s += '<circle class="pd ' + tone + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.2"><title>' + esc(r.label + ' · ' + r.value + ' · ' + (num(r.pct) ? Math.round(r.pct) + ' pct' : 'no percentile')) + '</title></circle>';
      s += '<a href="' + esc(r.href || '#/player/' + location.hash.split('/')[2]) + '"><text class="rl" x="' + e[0].toFixed(1) + '" y="' + (e[1] - 2).toFixed(1) + '" text-anchor="' + anc + '">' + esc(r.short || r.label) + '</text>' +
        '<text class="rv ' + tone + '" x="' + e[0].toFixed(1) + '" y="' + (e[1] + 10).toFixed(1) + '" text-anchor="' + anc + '">' + esc(String(r.value)) + (num(r.pct) ? ' · ' + Math.round(r.pct) : '') + '</text></a>';
    });
    return s + '</svg>';
  }

  /* ================= Overview ================= */
  function overview(el, X) {
    var p = X.p, lp = X.lp, L = X.L, gl = X.gl, s = '';
    /* impact (the hero numbers sit in the page header now: G2/P3) */
    if (p) s += impactSec(X);
    else if (X.h) s += UI.section({ label: 'Career <i>· daily rating</i>', meta: T.H.pd ? UI.asof(T.H.pd.last, 'thru ') : '',
      head: 'His last daily rating, in ' + X.h[3] + '–' + String(X.h[3] + 1).slice(2) + ', was <b>' + T.sg(X.h[4] / 10, 1) + '</b> per 100.',
      body: '<div class="pdc" style="margin-top:0;border-top:0;padding-top:0"><div class="row"><span class="lab2">Daily rating · his last 12 months on record</span><span class="sp1"></span><a class="am mono sm" href="#/player/' + X.id + '/rating">Full history →</a></div><div id="pdmini">' + UI.skel(190) + '</div></div>' });
    /* skills + shot diet */
    if (lp) s += skillsSec(X);
    /* recent games */
    if (gl.length) s += recentSec(X);
    else if (p) s += UI.section({ label: 'Recent games', meta: X.thru ? UI.asof(X.thru, 'thru ') : '', body: UI.empty('No games this season', X.L ? esc(nm(X)) + ' has not played an NBA game in 2026-27.' : 'Box scores are not in this build.') });
    /* seasons */
    if (X.seasons) s += seasonsSec(X);
    el.innerHTML = s;
    /* charts after insert */
    if (p) mount(X, el.querySelector('#pbee'), function (w) { return beeswarm(X, w); });
    var dm = el.querySelector('#pdmini');
    if (dm && p) seasonDaily(X).then(function (D) {
      if (!T.active(dm)) return;
      if (D) return seasonChart(X, dm, D, 190);
      T.pd(X.id).then(function (c) { if (T.active(dm)) miniPd(X, dm, c); }, function () { if (T.active(dm)) dm.innerHTML = '<div class="empty">The history file could not be loaded.</div>'; });
    });
    else if (dm) T.pd(X.id).then(function (c) { if (T.active(dm)) miniPd(X, dm, c); }, function () { if (T.active(dm)) dm.innerHTML = '<div class="empty">The history file could not be loaded.</div>'; });
  }
  function miniPd(X, dm, c) {
    if (!c || c.t.length < 2) { dm.innerHTML = '<div class="empty">No daily history yet.</div>'; return; }
    var n = c.t.length, from = c.t[n - 1] - 365, a = 0; while (a < n - 2 && c.t[a] < from) a++;
    dailyChart(X, dm, c, a, n - 1, 'net', 190);
  }

  /* this season's rating day by day (stats/daily.js, D1): the same rating as the header, no gaps, ends at today's value.
     -> Promise of {x: [day numbers], o, d, net} or null */
  var E2010 = Date.UTC(2010, 0, 1);
  function dayNum(iso) { return Math.round((Date.parse(iso + 'T00:00:00Z') - E2010) / 864e5); }
  function seasonDaily(X) {
    return T.daily().then(function (D) {
      var r = D && D.players && D.players[X.id];
      if (!r) return null;
      var cum = function (a) { var v = 0; return T.unpack(a).map(function (x) { return (v += x) / 100; }); };
      var o = cum(r[1]), d = cum(r[2]), x0 = dayNum(D.meta.d0) + (r[0] || 0);
      if (o.length < 2) return null;
      return { x: o.map(function (v, i) { return x0 + i; }), o: o, d: d, net: o.map(function (v, i) { return v + d[i]; }), asof: D.meta.asof };
    }, function () { return null; });
  }
  function seasonChart(X, el, D, h) {
    var n = D.net.length, first = D.net[0], last = D.net[n - 1];
    el.innerHTML = '';
    T.chart(el, { h: h, zero: 'auto', xticks: T.dayTicks, xfmt: function (x) { return T.dayY(T.dayN(Math.round(x))); }, yfmt: function (v) { return T.sg(v, 1); },
      series: [{ name: 'Rating', x: D.x, y: D.net, color: 'var(--am)', area: true }],
      refs: [{ y: first, label: 'OPENING ' + T.sg(first, 1), color: 'var(--mu)' }] });
    var cap = el.parentNode && el.parentNode.querySelector('.pdcap');
    if (cap) cap.innerHTML = 'Opening night <b>' + T.sg(first, 1) + '</b> → today <b class="' + T.cls(last - first, 0.05) + '">' + T.sg(last, 1) + '</b>';
  }

  function impactSec(X) {
    var p = X.p, n = T.net(p), P = pools(), pool = T.POOL.length, mx = Math.max(4, Math.abs(p.o) + 1, Math.abs(p.d) + 1);
    var bk = bucket(p.bk), med = bk ? median(T.POOL.filter(function (q) { return bucket(q.bk) === bk; }).map(T.net)) : null;
    var carry = p.o >= 0 && p.d >= 0 ? 'good at both ends' : p.o >= 0 ? 'the offense carries it' : p.d >= 0 ? 'the defense carries it' : 'below average at both ends';
    var head = !(p.poss > 0) ? 'No NBA minutes this season; he carries a <b>' + T.sg(n, 1) + '</b> rating (' + carry + ').'
      : p.rank ? 'Rated <b>' + T.sg(n, 1) + '</b> per 100 (' + T.ordinal(p.rank) + ' of ' + pool + '); ' + carry + '.'
      : 'Rated <b>' + T.sg(n, 1) + '</b> per 100 on ' + p.poss.toLocaleString('en-US') + ' possessions (250 needed for a rank).';
    var b = p.bl, pj = p.po == null ? null : n - p.po - p.pd;
    var kv = '<dl class="kv">' + (b ? '<dt data-tip="His rating over roughly the last 60 days">Recent form</dt><dd class="' + T.cls(b[4] + b[5] - n, 0.3) + '">' + T.sg(b[4] + b[5], 1) + '</dd>' : '') +
      (pj != null ? '<dt data-tip="Change since his preseason projection">vs preseason</dt><dd class="' + T.cls(pj, 0.05) + '">' + T.sg(pj, 1) + '</dd>' : '') +
      '<dt>Possessions</dt><dd>' + p.poss.toLocaleString('en-US') + '</dd>' +
      (p.e != null ? '<dt>Expected minutes</dt><dd>' + (p.e * 48).toFixed(0) + '</dd>' : '') +
      (med != null ? '<dt>' + BKN[bk] + ' median</dt><dd>' + T.sg(med, 1) + '</dd>' : '') + '</dl>';
    var po = Math.max(1, Math.round(pctIn(P.o, p.o))), pd2 = Math.max(1, Math.round(pctIn(P.d, p.d)));
    var left = '<div class="impl"><div class="bign ' + T.cls(n, 0.05) + '">' + T.sg(n, 1) + (p.rank ? T.rk(p.rank, pool) : '') + '</div><div class="mono mu sm">per 100 possessions vs average</div>' +
      '<div style="height:16px"></div>' +
      UI.hbars({ rows: [{ label: 'Offense', v: p.o, txt: T.sg(p.o, 1) + ' <span class="dim">' + T.ordinal(po) + ' pct</span>' }, { label: 'Defense', v: p.d, txt: T.sg(p.d, 1) + ' <span class="dim">' + T.ordinal(pd2) + ' pct</span>' }], tone: 'sign', min: -mx, max: mx }) + kv + '</div>';
    var body = '<div class="imp">' + left + '<div class="impr"><div class="lab2">Every rated player · dashed = ' + (bk ? BKN[bk].toLowerCase() + ' median' : 'median') + '</div><div id="pbee"></div></div></div>' +
      '<div class="pdc"><div class="row"><span class="lab2">Rating this season, day by day</span><span class="pdcap mono sm mu"></span><span class="sp1"></span><a class="am mono sm" href="#/player/' + X.id + '/rating">Full history →</a></div><div id="pdmini">' + UI.skel(190) + '</div></div>';
    return UI.section({ label: 'Impact <i>· rating</i>', meta: UI.asof(T.meta.asof), head: head, body: body });
  }
  function beeswarm(X, w) {
    var p = X.p, vals = T.POOL.map(function (q) { return { v: T.net(q), id: q.id, label: q.n, href: '#/player/' + q.id }; });
    if (!p.rank) vals.push({ v: T.net(p), id: p.id, label: p.n });
    var bk = bucket(p.bk), med = bk ? median(T.POOL.filter(function (q) { return bucket(q.bk) === bk; }).map(T.net)) : null;
    return UI.beeswarm({ values: vals, hi: p.id, marks: med != null ? [{ v: med, label: BKN[bk] + ' median' }] : [], fmt: function (v) { return T.sg(v, 1); }, w: w, r: w < 500 ? 2.4 : 3.1 });
  }

  function skillsSec(X) {
    var lp = X.lp, L = X.L, ent = SKILL.map(function (k) { return { k: k, p: mpct(X, k) }; }).filter(function (e) { return num(e.p) && (MET[e.k][2] !== 'trk' || lp.trk); });
    ent.sort(function (a, b) { return b.p - a.p; });
    var top = ent.filter(function (e) { return e.p >= 60; }).slice(0, 5), low = ent.filter(function (e) { return e.p < 40; }).slice(-3).reverse();
    var head;
    if (!ent.length) head = 'Not enough minutes for percentiles yet; the shot diet below covers every attempt.';
    else head = (top.length ? 'Strongest in ' + sayList(top.slice(0, 2).map(function (e) { return MET[e.k][4]; })) : 'No standout strengths') + (low.length ? '; the weak spot is <b>' + MET[low[0].k][4] + '</b>.' : '; no percentile below 40.');
    var rows = function (a) { return a.map(function (e) { return mrow(X, e.k); }); };
    var z = UI.zones(lp.zone, L.lg.zone), fga = sum(z, function (x) { return x.fga; }), inside = fga ? (z[0].fga + z[1].fga) / fga : null, three = fga ? (z[3].fga + z[4].fga) / fga : null;
    var dietHead = fga ? 'Takes <b>' + T.pct(inside) + '</b> of his shots at the rim or in the paint and <b>' + T.pct(three) + '</b> from three.' : '';
    var left = UI.card({ title: 'Percentile profile', meta: UI.asof(X.thru, 'thru '), body: ent.length ? UI.pctRows([{ name: 'Strengths', rows: rows(top.length ? top : ent.slice(0, 3)) }, { name: 'Weak spots', rows: rows(low) }]) : UI.empty('', 'Qualifies at 10 games and 15 minutes a game.') });
    var right = UI.card({ title: 'Shot diet', meta: fga + ' FGA · thru ' + T.day(X.thru), body: (dietHead ? '<p class="cdhl">' + dietHead + '</p>' : '') + UI.diet({ zone: lp.zone, lg: L.lg.zone }) + '<a class="am mono sm" href="#/player/' + X.id + '/shooting">Shot map →</a>' });
    return UI.section({ label: 'Skills <i>· 2026-27</i>', meta: UI.asof(X.thru, 'thru '), head: head, body: '<div class="g2">' + left + right + '</div>' });
  }

  function recentSec(X) {
    var gl = X.gl, l10 = gl.slice(-10), sAvg = avg(gl, function (r) { return r.pts; }), lAvg = avg(l10, function (r) { return r.pts; }), d = lAvg - sAvg;
    var above = l10.filter(function (r) { return r.pts >= sAvg; }).length;
    var head = l10.length < 3 ? (l10.length === 1 ? 'One game so far: <b>' + l10[0].pts + '</b> points in ' + l10[0].min.toFixed(0) + ' minutes.' : 'Two games so far: <b>' + f1(sAvg) + '</b> points a game.')
      : Math.abs(d) < 0.05 ? 'Last ' + l10.length + ' games: <b>' + f1(lAvg) + '</b> points a game, right on his season average.'
      : 'Last ' + l10.length + ' games: <b>' + f1(lAvg) + '</b> points a game, ' + T.fx(Math.abs(d), 1) + ' ' + (d >= 0 ? 'above' : 'below') + ' his season average.';
    var dev = UI.devbars({ rows: l10.map(function (r) { return { label: sd(r.date), sub: oppTxt(r.ha, r.opp), v: r.pts - sAvg, txt: String(r.pts), href: '#/game/' + r.gid, tip: sd(r.date) + ' ' + oppTxt(r.ha, r.opp) + ' · ' + r.pts + ' pts (' + T.sg(r.pts - sAvg, 1) + ' vs avg) · ' + r.wl + (r.us != null ? ' ' + r.us + '–' + r.them : '') }; }), h: 120 });
    var tbl = UI.table({ cols: logCols(true, X), rows: l10.slice().reverse(), href: function (r) { return r.gid ? '#/game/' + r.gid : null; }, foot: [agg(l10, 'Last ' + l10.length), agg(gl, 'Season')], dense: true });
    return UI.section({ label: 'Recent games <i>· points vs season average</i>', meta: UI.asof(X.thru, 'thru '), head: head, right: '<a class="am mono sm" href="#/player/' + X.id + '/log">Full game log →</a>',
      body: UI.card({ body: dev, cls: 'devc' }) + '<div style="height:14px"></div>' + UI.card({ body: tbl, flush: true }) });
  }

  /* game-log table columns; compact drops a few */
  function logCols(compact, X) {
    var nf = function (d0) { return function (v, r) { return num(v) ? T.fx(v, r.avg ? 1 : d0) : D; }; };
    var sAvg = X && X.gl.length ? avg(X.gl, function (r) { return r.pts; }) : null, lgTs = X && X.L ? X.L.lg.ts : 57;
    var hPts = function (v, r) { return r.avg || !num(sAvg) ? '' : UI.heat(v, [sAvg - 14, sAvg, sAvg + 14]); };
    var hTs = function (v, r) { return r.avg || !(r.fga + r.fta >= 4) ? '' : UI.heat(v, [lgTs - 22, lgTs, lgTs + 22]); };
    var hPm = function (v, r) { return r.avg ? '' : UI.heat(v, [-20, 0, 20]); };
    var cols = [
      { k: 'date', l: 'Date', st: 1, fmt: function (v, r) { return r.avg ? '<b>' + esc(r.label) + '</b>' : '<a href="#/game/' + r.gid + '">' + sd(v) + '</a>'; } },
      { k: 'opp', l: 'Opp', fmt: function (v, r) { return r.avg ? '<span class="mu">' + r.gp + ' GP</span>' : '<span class="mu">' + (r.ha === 'A' ? '@' : 'vs') + '</span> ' + T.tlink(v); } },
      { k: 'wl', l: 'Result', fmt: function (v, r) { return r.avg ? '<span class="mu">' + r.w + '–' + (r.gp - r.w) + '</span>' : '<span class="' + (v === 'W' ? 'up' : 'dn') + ' b">' + v + '</span> <span class="mu">' + (r.us != null ? r.us + '–' + r.them : '') + '</span>'; } },
      { k: 'min', l: 'MIN', num: 1, fmt: nf(1) }, { k: 'pts', l: 'PTS', num: 1, fmt: nf(0), cls: 'b', heat: hPts }, { k: 'reb', l: 'REB', num: 1, fmt: nf(0) }, { k: 'ast', l: 'AST', num: 1, fmt: nf(0) },
      { k: 'stl', l: 'STL', num: 1, fmt: nf(0) }, { k: 'blk', l: 'BLK', num: 1, fmt: nf(0) }, { k: 'tov', l: 'TOV', num: 1, fmt: nf(0) },
      { k: 'fgm', l: 'FG', num: 1, fmt: function (v, r) { return r.avg ? f1(r.fgm) + '-' + f1(r.fga) : r.fgm + '-' + r.fga; } },
      { k: 'tpm', l: '3P', num: 1, fmt: function (v, r) { return r.avg ? f1(r.tpm) + '-' + f1(r.tpa) : r.tpm + '-' + r.tpa; } },
      { k: 'ftm', l: 'FT', num: 1, fmt: function (v, r) { return r.avg ? f1(r.ftm) + '-' + f1(r.fta) : r.ftm + '-' + r.fta; } },
      { k: 'ts', l: 'TS%', num: 1, fmt: function (v) { return num(v) ? T.fx(v, 1) : D; }, heat: hTs },
      { k: 'pm', l: '+/−', num: 1, fmt: function (v, r) { return num(v) ? T.sg(v, r.avg ? 1 : 0) : D; }, heat: hPm }
    ];
    if (compact) cols = cols.filter(function (c) { return ['stl', 'blk', 'tov', 'ftm'].indexOf(c.k) < 0; });
    if (!compact) {
      cols.splice(3, 0, { k: 'st', l: 'GS', num: 1, fmt: function (v, r) { return r.avg ? '' : v ? '<span class="mu">●</span>' : ''; }, tip: 'Started' });
      cols.splice(7, 0, { k: 'oreb', l: 'OREB', num: 1, fmt: nf(0) });
      cols.splice(12, 0, { k: 'pf', l: 'PF', num: 1, fmt: nf(0) });
      cols.push({ k: 'gmsc', l: 'GmSc', num: 1, fmt: function (v) { return f1(v); }, tip: 'Hollinger game score' });
    }
    return cols;
  }

  /* Seasons (P4): one row per season; a season with several teams gets a total row and one sub-row per team stint (D5) */
  function seasonsSec(X) {
    var S = X.seasons, cur = X.L.meta.season, st = X.L.stints && X.L.stints[X.id] || [], lgTs = X.L.lg.ts;
    var mk = function (r, kind) { return { s: r[0], t: r[1], gp: r[2], mpg: r[3], ppg: r[4], rpg: r[5], apg: r[6], spg: r[7], bpg: r[8], ts: r[9], kind: kind || '' }; };
    var base = S.map(function (r) { return mk(r); });
    var best = base.slice().sort(function (a, b) { return b.ppg - a.ppg; })[0], now = base.filter(function (r) { return r.s === cur; })[0];
    var rows = [];
    base.slice().reverse().forEach(function (r) {
      var parts = st.filter(function (x) { return x[0] === r.s && x[1] !== 'TOT'; });
      if (parts.length < 2) { rows.push(r); return; }
      var tot = st.filter(function (x) { return x[0] === r.s && x[1] === 'TOT'; })[0];
      var t = mk(tot || [r.s, 'TOT', r.gp, r.mpg, r.ppg, r.rpg, r.apg, r.spg, r.bpg, r.ts], 'tot'); t.teams = parts.map(function (x) { return x[1]; });
      rows.push(t);
      parts.slice().reverse().forEach(function (x) { rows.push(mk(x, 'sub')); });
    });
    var head;
    if (base.length === 1 && now) head = 'First NBA season: <b>' + f1(now.ppg) + '</b> points, ' + f1(now.rpg) + ' rebounds and ' + f1(now.apg) + ' assists a game.';
    else if (now && best === now) head = 'His best scoring season yet: <b>' + f1(now.ppg) + '</b> points a game on ' + pc(now.ts) + ' true shooting.';
    else if (now) head = 'Career high <b>' + f1(best.ppg) + '</b> points a game in ' + best.s + '; <b>' + f1(now.ppg) + '</b> this season.';
    else head = 'Last season on record: ' + base[base.length - 1].s + ', ' + f1(base[base.length - 1].ppg) + ' points a game.';
    var mx = best.ppg || 1;
    var cols = [
      { k: 's', l: 'Season', nosort: 1, fmt: function (v, r) { return r.kind === 'sub' ? '' : v === cur ? '<b class="am">' + v + '</b>' : v; } },
      { k: 't', l: 'Team', nosort: 1, fmt: function (v, r) {
        if (r.kind === 'tot') return '<span class="stot">' + r.teams.map(function (t) { return UI.logo(t, 18); }).join('') + '<span>' + r.teams.length + ' teams</span></span>';
        return '<span class="' + (r.kind === 'sub' ? 'ssub' : '') + '">' + UI.team(v, { px: r.kind === 'sub' ? 18 : 22, name: false }) + '</span>'; } },
      { k: 'gp', l: 'GP', num: 1, d: 0, nosort: 1 }, { k: 'mpg', l: 'MIN', num: 1, nosort: 1 },
      { k: 'ppg', l: 'PTS', num: 1, nosort: 1, cls: 'b' }, { k: 'rpg', l: 'REB', num: 1, nosort: 1 }, { k: 'apg', l: 'AST', num: 1, nosort: 1 },
      { k: 'spg', l: 'STL', num: 1, nosort: 1 }, { k: 'bpg', l: 'BLK', num: 1, nosort: 1 },
      { k: 'ts', l: 'TS%', num: 1, nosort: 1, heat: function (v, r) { return r.gp >= 10 ? UI.heat(v, [lgTs - 8, lgTs, lgTs + 8]) : ''; } },
      { k: 'sc', l: 'Scoring', nosort: 1, get: function (r) { return r.ppg; }, fmt: function (v, r) { return '<span class="sbar' + (r.kind === 'sub' ? ' sub' : '') + '"><i style="width:' + (v / mx * 100).toFixed(1) + '%"></i></span>'; } }
    ];
    return UI.section({ label: 'Seasons <i>· regular season</i>', meta: UI.asof(X.thru, 'thru '), head: head,
      body: UI.card({ flush: true, cls: 'pseas', body: UI.table({ cols: cols, rows: rows, dense: true, hi: function (r) { return r.s === cur && r.kind !== 'sub'; } }) }) +
        (st.length ? '<p class="note">Seasons with a trade show the total first, then each team’s stint.</p>' : '') });
  }

  /* ================= Game log ================= */
  function gamelog(el, X) {
    var gl = X.gl;
    if (!gl.length) { el.innerHTML = UI.section({ label: 'Game log <i>· 2026-27</i>', meta: X.thru ? UI.asof(X.thru, 'thru ') : '', body: UI.empty('No games this season', X.L ? 'No 2026-27 NBA box scores for ' + esc(nm(X)) + '.' : 'Box scores are not in this build.') }) + (X.seasons ? seasonsSec(X) : ''); return; }
    var ctl = '<div class="ctl">' + UI.seg('gstat', ST.gstat, GST.map(function (s) { return [s.k, s.l]; })) + '</div>' +
      '<div class="ctl">' + UI.seg('gloc', ST.gloc, [['all', 'Home + away'], ['H', 'Home'], ['A', 'Away']]) + UI.seg('gres', ST.gres, [['all', 'W + L'], ['W', 'Wins'], ['L', 'Losses']]) +
      UI.seg('glast', ST.glast, [['all', 'Season'], ['20', 'Last 20'], ['10', 'Last 10'], ['5', 'Last 5']]) + '<span class="sp1"></span><span class="mono mu sm">rolling</span>' + UI.seg('groll', ST.groll, [['3', '3'], ['5', '5'], ['10', '10']]) + '</div>';
    el.innerHTML = '<div id="glc"></div>' + splitsSec(X) + '<div id="glt"></div>';
    var top = el.querySelector('#glc'), tb = el.querySelector('#glt');
    function filt() {
      var r = gl.filter(function (g) { return (ST.gloc === 'all' || g.ha === ST.gloc) && (ST.gres === 'all' || g.wl === ST.gres); });
      if (ST.glast !== 'all') r = r.slice(-ST.glast);
      return r;
    }
    function desc() { return [ST.gloc === 'H' ? 'home' : ST.gloc === 'A' ? 'road' : '', ST.gres === 'W' ? 'winning' : ST.gres === 'L' ? 'losing' : ''].filter(Boolean).join(' '); }
    function draw() {
      var s = gst(ST.gstat), rows = filt(), w = +ST.groll, all = statOf(s, gl), sub = statOf(s, rows), fmt = function (v) { return s.pct ? T.fx(v, 1) + '%' : T.fx(v, s.d); };
      var head, best = null;
      if (!rows.length) head = 'No games match these filters.';
      else {
        var lw = rows.slice(-w), lv = statOf(s, lw);
        rows.forEach(function (r) { var v = s.n ? (s.dn(r) ? s.n(r) / s.dn(r) * 100 : null) : r[s.k]; if (num(v) && (!best || (s.low ? v < best.v : v > best.v))) best = { v: v, r: r }; });
        var d = desc(), scope = rows.length === gl.length ? 'this season' : 'in ' + rows.length + (d ? ' ' + d : '') + ' game' + (rows.length === 1 ? '' : 's');
        var fv = function (v) { return s.sign ? T.sg(v, 1) : fmt(v); };
        head = (s.sign ? 'Plus-minus of <b>' + fv(sub) + '</b> a game ' : s.pct ? '<b>' + fv(sub) + '</b> ' + s.name + ' ' : 'Averages <b>' + fv(sub) + '</b> ' + s.name + ' ') + scope + (rows.length > w ? '; <b>' + fv(lv) + '</b> over the last ' + w : '') + '.';
      }
      var bestTxt = best ? (s.low ? 'Fewest' : 'Best') + ': <b>' + (s.sign ? T.sg(best.v, 0) : s.pct ? T.fx(best.v, 1) + '%' : T.fx(best.v, s.k === 'min' || s.k === 'gmsc' ? 1 : 0)) + '</b> ' + oppTxt(best.r.ha, best.r.opp) + ', ' + sd(best.r.date) : '';
      var vals = rows.map(function (r) { return s.n ? (s.dn(r) ? s.n(r) / s.dn(r) * 100 : null) : r[s.k]; });
      top.innerHTML = UI.section({ label: 'Game log <i>· ' + esc(s.l) + '</i>', meta: UI.asof(X.thru, 'thru '), head: head,
        right: UI.legend([['Game', 'var(--bar)'], [w + '-game avg', 'var(--am)'], ['Season ' + (s.sign ? T.sg(all, 1) : fmt(all)), 'var(--tx2)', 'dash']]),
        body: ctl + '<div class="vbw" id="glv"></div>' + (bestTxt ? '<p class="note">' + bestTxt + '</p>' : '') });
      mount(X, top.querySelector('#glv'), function (wd) {
        return UI.vbars({ values: vals, labels: rows.map(function (r) { return sd(r.date); }), hrefs: rows.map(function (r) { return '#/game/' + r.gid; }),
          tips: rows.map(function (r, i) { return sd(r.date) + ' ' + oppTxt(r.ha, r.opp) + ' · ' + r.wl + (r.us != null ? ' ' + r.us + '–' + r.them : '') + ' · ' + s.l + ' ' + (num(vals[i]) ? (s.sign ? T.sg(vals[i], 0) : s.pct ? T.fx(vals[i], 1) + '%' : T.fx(vals[i], s.k === 'min' || s.k === 'gmsc' ? 1 : 0)) : D) + ' · ' + r.min.toFixed(0) + ' min'; }),
          avg: rolling(s, rows, w), ref: all, refLabel: 'SEASON ' + (s.sign ? T.sg(all, 1) : fmt(all)), tone: s.sign ? 'sign' : s.low ? '' : 'ref', fmt: function (v) { return s.pct ? T.fx(v, 0) : T.fx(v, 0); }, w: wd, h: wd < 600 ? 200 : 250 });
      });
      tb.innerHTML = UI.section({ label: 'Every game <i>· ' + rows.length + ' shown</i>', meta: UI.asof(X.thru, 'thru '), head: rows.length ? '<b>' + f1(agg(rows).pts) + '</b> pts, ' + f1(agg(rows).reb) + ' reb and ' + f1(agg(rows).ast) + ' ast in these games; his team went ' + agg(rows).w + '–' + (rows.length - agg(rows).w) + '.' : '',
        body: UI.card({ flush: true, body: UI.table({ cols: logCols(false, X), rows: rows.slice().reverse(), href: function (r) { return r.gid ? '#/game/' + r.gid : null; }, foot: rows.length ? [agg(rows, 'Average')] : [], dense: true, empty: 'No games match these filters' }) }) });
    }
    ['gstat', 'gloc', 'gres', 'glast', 'groll'].forEach(function (k) { UI.onSeg(el, k, function (v) { ST[k] = v; draw(); }); });
    draw();
  }

  /* Splits (P5): paired bars per dimension (home/away, W/L, starter/bench, rest) + a month-by-month strip per stat */
  var SPK = [['pts', 'PTS', 6], ['reb', 'REB', 3], ['ast', 'AST', 3], ['min', 'MINS', 6], ['ts', 'TS%', 8], ['pm', '+/−', 15]];   // [key, label, a large gap for the delta bar]
  var SPC = ['var(--am)', 'var(--sky)', 'var(--vio)'];
  function spFmt(k, v) { return !num(v) ? D : k === 'pm' ? T.sg(v, 1) : k === 'ts' ? T.fx(v, 1) : T.fx(v, 1); }
  function splitCard(title, groups) {
    groups = groups.filter(function (g) { return g.a.gp; });
    if (groups.length < 2) return '';
    var leg = groups.map(function (g, i) { return '<span><i style="background:' + SPC[i] + '"></i>' + esc(g.l) + ' <em>' + g.a.gp + '</em></span>'; }).join('');
    var rows = SPK.map(function (k) {
      var vs = groups.map(function (g) { return g.a[k[0]]; }), sgn = k[0] === 'pm';
      var mx = Math.max.apply(null, vs.filter(num).map(Math.abs).concat([1e-9])), lo = k[0] === 'ts' ? Math.max(0, Math.min.apply(null, vs.filter(num)) - 12) : 0;
      var bars = groups.map(function (g, i) {
        var v = vs[i], w, st;
        if (!num(v)) return '<div class="spbb"><span class="spv">' + D + '</span></div>';
        if (sgn) { w = Math.abs(v) / mx * 50; st = (v >= 0 ? 'left:50%' : 'left:' + (50 - w).toFixed(1) + '%') + ';width:' + Math.max(0.6, w).toFixed(1) + '%'; }
        else { w = (v - lo) / ((mx - lo) || 1) * 100; st = 'left:0;width:' + Math.max(0.6, w).toFixed(1) + '%'; }
        return '<div class="spbb' + (sgn ? ' sg' : '') + '"><span class="sptr"><i style="' + st + ';background:' + SPC[i] + '"></i></span><span class="spv">' + spFmt(k[0], v) + '</span></div>';
      }).join('');
      var dl = groups.length === 2 && num(vs[0]) && num(vs[1]) ? vs[0] - vs[1] : null;
      var tone = dl == null ? '' : T.cls(dl, k[0] === 'ts' ? 1 : 0.4), dw = dl == null ? 0 : Math.min(1, Math.abs(dl) / k[2]) * 50;
      var dbar = dl == null ? '' : '<span class="spdb"><i class="' + tone + '" style="' + (dl >= 0 ? 'left:50%' : 'left:' + (50 - dw).toFixed(1) + '%') + ';width:' + Math.max(1, dw).toFixed(1) + '%"></i></span>';
      return '<div class="spr' + (groups.length === 2 ? '' : ' n3') + '"><span class="spl">' + k[1] + '</span><div class="spbs">' + bars + '</div>' + (groups.length === 2 ? '<span class="spd ' + tone + '">' + dbar + '<b>' + (dl == null ? '' : T.sg(dl, 1)) + '</b></span>' : '') + '</div>';
    }).join('');
    return '<div class="spc"><div class="spt"><b>' + esc(title) + '</b><span class="spleg">' + leg + '</span></div>' + rows + '</div>';
  }
  function monthStrip(gl) {
    var months = []; gl.forEach(function (r) { var m = r.date.slice(0, 7); if (months.indexOf(m) < 0) months.push(m); });
    if (months.length < 2) return '';
    var A = months.map(function (m) { return agg(gl.filter(function (r) { return r.date.slice(0, 7) === m; }), m); });
    var cells = SPK.map(function (k) {
      var vs = A.map(function (a) { return a[k[0]]; }), f = vs.filter(num), sgn = k[0] === 'pm';
      var hi = Math.max.apply(null, f.map(sgn ? Math.abs : function (v) { return v; }).concat([1e-9])), lo = k[0] === 'ts' ? Math.max(0, Math.min.apply(null, f) - 10) : 0;
      var cols = A.map(function (a, i) {
        var v = vs[i], hgt = !num(v) ? 0 : sgn ? Math.abs(v) / hi * 50 : (v - lo) / ((hi - lo) || 1) * 100, last = i === A.length - 1;
        var bar = sgn ? '<i class="' + (v >= 0 ? 'up' : 'dn') + '" style="height:' + Math.max(1, hgt).toFixed(1) + '%;' + (v >= 0 ? 'bottom:50%' : 'top:50%') + '"></i>' : '<i style="height:' + Math.max(1, hgt).toFixed(1) + '%;bottom:0"></i>';
        return '<div class="mc' + (last ? ' now' : '') + '" data-tip="' + esc(MONL[+a.label.slice(5, 7) - 1] + ' · ' + a.gp + ' games · ' + k[1] + ' ' + spFmt(k[0], v)) + '"><span class="mv">' + spFmt(k[0], v) + '</span><span class="mb' + (sgn ? ' sg' : '') + '">' + bar + '</span><span class="ml">' + MON[+a.label.slice(5, 7) - 1] + '</span></div>';
      }).join('');
      return '<div class="mst"><span class="spl">' + k[1] + '</span><div class="mcs">' + cols + '</div></div>';
    }).join('');
    return '<div class="spc spm"><div class="spt"><b>By month</b><span class="spleg"><span>' + A.map(function (a) { return MON[+a.label.slice(5, 7) - 1] + ' <em>' + a.gp + '</em>'; }).join(' · ') + '</span></span></div><div class="msg">' + cells + '</div></div>';
  }
  function splitsSec(X) {
    var gl = X.gl, by = function (f) { return agg(gl.filter(f)); };
    var rest = gl.map(function (r, i) { return i ? Math.round((Date.parse(r.date) - Date.parse(gl[i - 1].date)) / 864e5) - 1 : null; });
    var dims = [
      ['Home and away', [{ l: 'Home', a: by(function (r) { return r.ha === 'H'; }) }, { l: 'Away', a: by(function (r) { return r.ha === 'A'; }) }]],
      ['Wins and losses', [{ l: 'Wins', a: by(function (r) { return r.wl === 'W'; }) }, { l: 'Losses', a: by(function (r) { return r.wl === 'L'; }) }]],
      ['Starter or bench', [{ l: 'Starter', a: by(function (r) { return r.st; }) }, { l: 'Bench', a: by(function (r) { return !r.st; }) }]],
      ['Rest', [{ l: 'Back-to-back', a: agg(gl.filter(function (r, i) { return rest[i] === 0; })) }, { l: '1 day', a: agg(gl.filter(function (r, i) { return rest[i] === 1; })) }, { l: '2+ days', a: agg(gl.filter(function (r, i) { return rest[i] >= 2; })) }]]
    ];
    var big = null;
    dims.forEach(function (d) { var g = d[1].filter(function (x) { return x.a.gp >= 2; }); if (g.length === 2) { var df = g[0].a.pts - g[1].a.pts; if (!big || Math.abs(df) > Math.abs(big.df)) big = { df: df, g: g }; } });
    var head = big ? (Math.abs(big.df) < 0.5 ? 'His scoring barely moves between home and away, wins and losses.'
      : 'Biggest scoring split: <b>' + T.fx(Math.abs(big.df), 1) + '</b> more points in ' + (big.df > 0 ? big.g[0] : big.g[1]).l.toLowerCase() + ' (' + f1(Math.max(big.g[0].a.pts, big.g[1].a.pts)) + ' vs ' + f1(Math.min(big.g[0].a.pts, big.g[1].a.pts)) + ').')
      : 'Splits need games in both groups.';
    var cards = dims.map(function (d) { return splitCard(d[0], d[1]); }).filter(Boolean);
    return UI.section({ label: 'Splits <i>· per game</i>', meta: UI.asof(X.thru, 'thru '), head: head,
      body: '<div class="spg">' + cards.join('') + '</div>' + monthStrip(gl) + '<p class="note">Bars compare the groups stat by stat; the number on the right is the first group minus the second. Hover a month for its games.</p>' });
  }

  /* ================= Shooting ================= */
  var ZL = ['Rim', 'Paint', 'Mid-range', 'Corner 3', 'Above-break 3'];
  function zoneTot(shots) { var z = {}; UI.ZONES.forEach(function (k) { z[k[0]] = [0, 0]; }); shots.forEach(function (s) { var k = UI.ZONES[s[3]]; if (!k) return; z[k[0]][1]++; if (s[2]) z[k[0]][0]++; }); return z; }
  /* P6: "true skill" for FG%, 3P% and TS%: a one-dimensional Kalman filter (a discounted beta-binomial for the binomial
     rates). Prior = last season's rate shrunk toward the league by K attempts, worth at most CAP attempts; before each game
     the variance is inflated by 1/DELTA (old games fade); each game updates with its makes over attempts, noise s2/attempts
     (s2 = p(1-p) for FG% and 3P%, 0.30 per true-shooting attempt for TS%). Returns per stat {l, mu[], lo[], hi[] (80%), lg, g[]}. */
  var DELTA = 0.97, Z80 = 1.2816;
  function trueSkill(X) {
    var gl = X.gl, L = X.L, lp = X.lp; if (!gl.length || !L) return null;
    var z = L.lg.zone, lfm = 0, lfa = 0; UI.ZONES.forEach(function (k) { var a = z[k[0]] || [0, 0]; lfm += a[0]; lfa += a[1]; });
    var pv = lp && lp.prev, P = function (k) { return pv ? pv[C[k]] || 0 : 0; };
    var defs = [
      { l: 'FG%', lg: lfa ? lfm / lfa : 0.47, pm: P('fgm'), pa: P('fga'), K: 150, cap: 350, s2: null, m: function (r) { return r.fgm; }, a: function (r) { return r.fga; }, al: 'FGA' },
      { l: '3P%', lg: L.lg.fg3 / 100, pm: P('tpm'), pa: P('tpa'), K: 120, cap: 250, s2: null, m: function (r) { return r.tpm; }, a: function (r) { return r.tpa; }, al: '3PA' },
      { l: 'TS%', lg: L.lg.ts / 100, pm: P('pts') / 2, pa: P('fga') + 0.44 * P('fta'), K: 150, cap: 350, s2: 0.30, m: function (r) { return r.pts / 2; }, a: function (r) { return r.fga + 0.44 * r.fta; }, al: 'TSA' }
    ];
    return defs.map(function (d) {
      var mu = (d.pm + d.K * d.lg) / (d.pa + d.K), n0 = Math.min(d.pa + d.K, d.cap), s2 = function (m) { return d.s2 || Math.max(0.02, m * (1 - m)); };
      var V = s2(mu) / n0, out = { l: d.l, lg: d.lg, al: d.al, mu: [mu], lo: [mu - Z80 * Math.sqrt(V)], hi: [mu + Z80 * Math.sqrt(V)], g: [], n: 0, prior: d.pa ? 'last season' : 'league average' };
      gl.forEach(function (r) {
        var a = d.a(r), m = d.m(r);
        V = V / DELTA;
        if (a > 0) { var R = s2(mu) / a, k = V / (V + R); mu = mu + k * (m / a - mu); V = (1 - k) * V; out.n += a; }
        out.mu.push(mu); out.lo.push(mu - Z80 * Math.sqrt(V)); out.hi.push(mu + Z80 * Math.sqrt(V));
        out.g.push(a > 0 ? { v: m / a, a: a, r: r, m: m } : null);
      });
      return out;
    });
  }
  function formSvg(X, f, w) {
    var h = 210, ml = 6, mr = 40, mt = 12, mb = 22, n = f.mu.length;
    var c = f.lg, y0 = c - 0.26, y1 = c + 0.26;
    f.lo.forEach(function (v) { y0 = Math.min(y0, v - 0.02); }); f.hi.forEach(function (v) { y1 = Math.max(y1, v + 0.02); });
    y0 = Math.max(0, y0); y1 = Math.min(f.l === 'TS%' ? 1.2 : 1, y1);
    var X_ = function (i) { return ml + i / Math.max(1, n - 1) * (w - ml - mr); }, Y = function (v) { return mt + (1 - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0)) * (h - mt - mb); };
    var s = '<svg class="frs" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    UI.ticks(y0 * 100, y1 * 100, 4).forEach(function (t) { var y = Y(t / 100).toFixed(1); s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + y + '" y2="' + y + '"/><text class="tk" x="' + (w - mr + 6) + '" y="' + (+y + 3) + '">' + t + '%</text>'; });
    var pm = null; X.gl.forEach(function (r, i) { var m = r.date.slice(5, 7); if (m !== pm) { var xx = X_(i + 1).toFixed(1); s += '<text class="tk" x="' + xx + '" y="' + (h - 6) + '" text-anchor="middle">' + MON[+m - 1] + '</text>'; pm = m; } });
    var ly = Y(f.lg).toFixed(1); s += '<line class="lgl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + ly + '" y2="' + ly + '"/><text class="lgt" x="' + (w - mr - 4) + '" y="' + (+ly + (f.mu[n - 1] > f.lg ? 11 : -5)) + '" text-anchor="end">LEAGUE</text>';
    var band = 'M' + f.hi.map(function (v, i) { return X_(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('L') + 'L' + f.lo.slice().reverse().map(function (v, j) { return X_(n - 1 - j).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('L') + 'Z';
    s += '<path class="bnd" d="' + band + '"/>';
    f.g.forEach(function (g, i) {
      if (!g) return;
      var out = g.v < y0 || g.v > y1, r = g.r;
      s += '<a href="#/game/' + r.gid + '"><circle class="gd' + (out ? ' out' : '') + '" cx="' + X_(i + 1).toFixed(1) + '" cy="' + Y(g.v).toFixed(1) + '" r="' + (1.6 + Math.sqrt(g.a) * 0.95).toFixed(1) + '" data-tip="' + esc(sd(r.date) + ' ' + oppTxt(r.ha, r.opp) + ' · ' + f.l + ' ' + T.fx(g.v * 100, 1) + '% on ' + (f.al === 'TSA' ? T.fx(g.a, 1) : g.a) + ' ' + f.al + ' · estimate after: ' + T.fx(f.mu[i + 1] * 100, 1) + '%') + '"/></a>';
    });
    s += '<path class="mul" d="M' + f.mu.map(function (v, i) { return X_(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('L') + '"/>';
    s += '<circle class="mu0" cx="' + X_(0).toFixed(1) + '" cy="' + Y(f.mu[0]).toFixed(1) + '" r="3" data-tip="' + esc('Start: ' + T.fx(f.mu[0] * 100, 1) + '% (' + f.prior + ', shrunk toward the league)') + '"/>';
    var lx = X_(n - 1), lyy = Y(f.mu[n - 1]);
    s += '<circle class="mue" cx="' + lx.toFixed(1) + '" cy="' + lyy.toFixed(1) + '" r="3.6"/>';
    return s + '</svg>';
  }

  function shooting(el, X) {
    var S = X.S, L = X.L, has26 = !!(S && S.sh && S.sh.length), has25 = !!(S && S.sh0 && S.sh0.length);
    if (!has26 && !has25) { el.innerHTML = UI.section({ label: 'Shooting', meta: X.thru ? UI.asof(X.thru, 'thru ') : '', body: UI.empty('No shots on record', 'No 2026-27 or 2025-26 NBA field-goal attempts for ' + esc(nm(X)) + '.') }); return; }
    if (ST.ssea === '26' && !has26) ST.ssea = '25';
    if (ST.ssea === '25' && !has25) ST.ssea = '26';
    el.innerHTML = '<div id="shm"></div><div id="shd"></div><div id="shf"></div>';
    function sel() {
      var shots = ST.ssea === '26' ? S.sh : S.sh0, games = null;
      if (ST.ssea === '26' && ST.slast !== 'all') { var mi = X.gl.length - +ST.slast; shots = shots.filter(function (s) { return s[4] >= mi; }); games = Math.min(+ST.slast, X.gl.length); }
      else games = ST.ssea === '26' ? X.gl.length : X.lp && X.lp.prev ? X.lp.prev[0] : null;
      return { shots: shots, games: games, lg: ST.ssea === '26' ? L.lg.zone : L.lg.zone0, lab: ST.ssea === '26' ? '2026-27' : '2025-26' };
    }
    function draw() {
      var o = sel(), sh = o.shots, z = zoneTot(sh), zs = UI.zones(z, o.lg), n = sh.length, mk = sh.filter(function (s) { return s[2]; }).length;
      var t3 = sh.filter(function (s) { return s[3] >= 3; }), m3 = t3.filter(function (s) { return s[2]; }).length;
      var inside = n ? (z.rim[1] + z.paint[1]) / n : null;
      var cand = zs.filter(function (q) { return q.fga >= 15 && num(q.lg); }).map(function (q) { return { l: q.label, d: q.fgm / q.fga - q.lg }; }).sort(function (a, b) { return b.d - a.d; });
      var head = !n ? 'No attempts in this window.' : cand.length > 1 ? 'Best zone against the league: <b>' + cand[0].l.toLowerCase() + '</b> (' + T.sg(cand[0].d * 100, 1) + ' pts); weakest: <b>' + cand[cand.length - 1].l.toLowerCase() + '</b> (' + T.sg(cand[cand.length - 1].d * 100, 1) + ').'
        : 'Takes <b>' + T.pct(inside) + '</b> of his shots at the rim or in the paint.';
      var ctl = '<div class="ctl">' + UI.seg('ssea', ST.ssea, [['26', '2026-27'], ['25', '2025-26']]) + UI.seg('smode', ST.smode, [['dots', 'Makes / misses'], ['hex', 'Hex · FG% vs lg']]) +
        (ST.ssea === '26' ? UI.seg('slast', ST.slast, [['all', 'Season'], ['20', 'Last 20'], ['10', 'Last 10'], ['5', 'Last 5']]) : '') + '</div>';
      var tiles = UI.inums([
        { v: o.games ? f1(n / o.games) : D, l: 'FGA a game', tip: n + ' attempts' + (o.games ? ' in ' + o.games + ' games' : '') },
        { v: n ? T.fx(mk / n * 100, 1) + '%' : D, l: 'FG', tip: mk + ' of ' + n },
        { v: n ? T.fx((mk + 0.5 * m3) / n * 100, 1) + '%' : D, l: 'eFG', tip: 'League ' + pc(L.lg.efg) },
        { v: t3.length ? T.fx(m3 / t3.length * 100, 1) + '%' : D, l: '3P', tip: m3 + ' of ' + t3.length + ' · ' + (n ? T.pct(t3.length / n) : D) + ' of his shots' }
      ], { size: 'md' });
      X.root.querySelector('#shm').innerHTML = UI.section({ label: 'Shot chart <i>· ' + o.lab + (ST.ssea === '26' && ST.slast !== 'all' ? ' · last ' + ST.slast : '') + '</i>', meta: ST.ssea === '26' ? UI.asof(X.thru, 'thru ') : '<span class="asof">full season</span>', head: head,
        body: ctl + '<div class="shg"><div class="cd courtc">' + (n ? UI.court({ shots: sh, mode: ST.smode, lg: o.lg }) : UI.empty('', 'No shots')) + UI.courtLegend(ST.smode, n) + '</div><div class="shr">' + tiles + '<div style="height:14px"></div>' + UI.card({ title: 'Zones', meta: 'FG% vs league in each zone', body: UI.diet({ zone: z, lg: o.lg }) }) + '</div></div>' });
      drawDist(o);
    }
    function drawDist(o) {
      var other = ST.ssea === '26' ? (has25 ? S.sh0 : null) : (has26 ? S.sh : null), oLab = ST.ssea === '26' ? '2025-26' : '2026-27';
      var BIN = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30], lab = BIN.map(function (b, i) { return i === BIN.length - 1 ? b + '+' : b + '–' + BIN[i + 1]; });
      var cnt = function (shots) { var c = BIN.map(function () { return [0, 0]; }); shots.forEach(function (s) { var d = Math.sqrt(s[0] * s[0] + s[1] * s[1]) / 10, i = BIN.length - 1; while (i > 0 && d < BIN[i]) i--; c[i][1]++; if (s[2]) c[i][0]++; }); return c; };
      var a = cnt(o.shots), n = o.shots.length, b = other ? cnt(other) : null, nb = other ? other.length : 0;
      var mxI = 0; a.forEach(function (x, i) { if (x[1] > a[mxI][1]) mxI = i; });
      var bins = a.map(function (x, i) { return { label: lab[i], n: n ? x[1] / n * 100 : 0, ref: b && nb ? b[i][1] / nb * 100 : null, hi: i === mxI, tip: lab[i] + ' ft · ' + (n ? T.fx(x[1] / n * 100, 1) : 0) + '% of FGA · FG ' + (x[1] ? T.pct(x[0] / x[1]) : D) + ' (' + x[0] + '/' + x[1] + ')' + (b && nb ? ' · ' + oLab + ' ' + T.fx(b[i][1] / nb * 100, 1) + '%' : '') }; });
      var s3 = n ? a[0][1] / n : null, deep = n ? (a[8][1] + a[9][1] + a[10][1]) / n : null;
      var head = n ? 'Most common range: <b>' + lab[mxI] + ' ft</b> (' + T.pct(a[mxI][1] / n) + ' of shots); <b>' + T.pct(s3) + '</b> within 3 feet, ' + T.pct(deep) + ' from 24+.' : '';
      var cmp = '';
      if (X.lp && X.lp.zone && X.lp.zone0) {
        var z1 = UI.zones(X.lp.zone, L.lg.zone), z0 = UI.zones(X.lp.zone0, L.lg.zone0), n1 = sum(z1, function (q) { return q.fga; }), n0 = sum(z0, function (q) { return q.fga; });
        var rows = z1.map(function (q, i) { var p = z0[i]; return { z: q.label, s1: n1 ? q.fga / n1 * 100 : null, s0: n0 ? p.fga / n0 * 100 : null, g1: q.fga ? q.fgm / q.fga * 100 : null, g0: p.fga ? p.fgm / p.fga * 100 : null }; });
        rows.forEach(function (r) { r.ds = num(r.s1) && num(r.s0) ? r.s1 - r.s0 : null; r.dg = num(r.g1) && num(r.g0) ? r.g1 - r.g0 : null; });
        var big = rows.slice().sort(function (x, y) { return Math.abs(y.ds || 0) - Math.abs(x.ds || 0); })[0];
        cmp = UI.card({ title: 'Season over season', meta: '2026-27 vs 2025-26', flush: true, body: (big && num(big.ds) ? '<p class="cdhl" style="padding:10px 14px 0">The biggest change: <b>' + big.z.toLowerCase() + '</b> share ' + (big.ds >= 0 ? 'up' : 'down') + ' <b>' + T.fx(Math.abs(big.ds), 1) + ' pts</b>.</p>' : '') + UI.table({ dense: true, rows: rows, cols: [
          { k: 'z', l: 'Zone', nosort: 1 }, { k: 's1', l: 'Share 26-27', num: 1, nosort: 1, fmt: pc0 }, { k: 's0', l: '25-26', num: 1, nosort: 1, fmt: pc0 }, { k: 'ds', l: 'Δ', num: 1, nosort: 1, fmt: function (v) { return T.sg(v, 1); }, cls: function () { return 'mu'; } },
          { k: 'g1', l: 'FG% 26-27', num: 1, nosort: 1, fmt: pc }, { k: 'g0', l: '25-26', num: 1, nosort: 1, fmt: pc }, { k: 'dg', l: 'Δ', num: 1, nosort: 1, fmt: function (v) { return T.sg(v, 1); }, cls: function (v) { return T.cls(v, 0.5); } }] }) });
      }
      X.root.querySelector('#shd').innerHTML = UI.section({ label: 'Shot distance <i>· share of FGA by feet</i>', meta: '<span class="asof">' + o.lab + '</span>', head: head,
        body: '<div class="' + (cmp ? 'g2' : '') + '">' + UI.card({ title: 'Distance', meta: 'bars ' + o.lab + (b ? ' · ticks ' + oLab : ''), body: UI.hist({ bins: bins, fmt: function (v) { return Math.round(v) + ''; }, h: 150, legend: [o.lab + ' share (%)', b ? oLab : null].filter(Boolean) }) }) + cmp + '</div>' });
    }
    function drawForm() {
      var box = X.root.querySelector('#shf'), F = trueSkill(X);
      if (!F) { box.innerHTML = ''; return; }
      var mv = F.filter(function (f) { return f.n; }).map(function (f) { return { f: f, d: f.mu[f.mu.length - 1] - f.mu[0] }; }).sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); })[0];
      var head = 'True rates now: ' + F.map(function (f) { return f.l.replace('%', '') + ' <b>' + T.fx(f.mu[f.mu.length - 1] * 100, 1) + '%</b>'; }).join(', ') +
        (mv && Math.abs(mv.d) >= 0.002 ? '; ' + mv.f.l.replace('%', '') + ' is ' + (mv.d > 0 ? 'up ' : 'down ') + T.fx(Math.abs(mv.d) * 100, 1) + ' since opening night.' : '.');
      box.innerHTML = UI.section({ label: 'Shooting form <i>· game by game</i>', meta: UI.asof(X.thru, 'thru '), head: head,
        body: '<div class="g3 frm">' + F.map(function (f, i) {
          var last = f.mu.length - 1;
          return UI.card({ title: f.l, meta: 'now <b class="am">' + T.fx(f.mu[last] * 100, 1) + '%</b> · ' + T.fx(f.lo[last] * 100, 0) + '–' + T.fx(f.hi[last] * 100, 0) + ' · league ' + T.fx(f.lg * 100, 1), body: '<div class="frc" data-i="' + i + '"></div>' });
        }).join('') + '</div>' +
          '<p class="note">Dots: single games, sized by attempts. Line: his estimated true rate, starting from last season and updated after every game (band = 80% range).</p>' });
      box.querySelectorAll('.frc').forEach(function (c) { var f = F[+c.dataset.i]; mount(X, c, function (w) { return formSvg(X, f, w); }); });
    }
    UI.onSeg(el, 'ssea', function (v) { ST.ssea = v; draw(); });
    UI.onSeg(el, 'smode', function (v) { ST.smode = v; draw(); });
    UI.onSeg(el, 'slast', function (v) { ST.slast = v; draw(); });
    draw(); drawForm();
  }

  /* ================= Rating ================= */
  /* index-space x axis (one x per game day; summers skipped), season labels, dividers (ported from the terminal's PLYR) */
  var CHW = 6.1, TGAP = 16;
  function ticksFor(days, rec) {
    return function (x0, x1, W) {
      var a = Math.max(0, Math.ceil(x0)), b = Math.min(days.length - 1, Math.floor(x1)), i, PW = Math.max(60, W - 56), dx = Math.max(1e-9, x1 - x0);
      var px = function (x) { return (x - x0) / dx * PW; };
      rec.x0 = x0; rec.x1 = x1; rec.div = []; rec.sea = {};
      if (b < a) return [];
      var cand = [], runs = [], s0 = a;
      for (i = a + 1; i <= b + 1; i++) if (i > b || season(days[i]) !== season(days[i - 1])) { runs.push([s0, i - 1, season(days[s0])]); s0 = i; }
      rec.div = runs.slice(1).map(function (r) { return r[0] - 0.5; });
      var span = days[b] - days[a];
      if (span > 420) {
        var wide = PW / runs.length > 56;
        runs.forEach(function (r) { cand.push({ x: (r[0] + r[1]) / 2, label: wide ? sLabel(r[2]).slice(2) : '’' + String(r[2]).slice(2), pr: 2, sea: 1 }); });
      } else {
        runs.slice(1).forEach(function (r) { cand.push({ x: r[0] - 0.5, label: sLabel(r[2]).slice(2), pr: 3, sea: 1 }); });
        var weekly = span <= 100, prev = null, pm = null;
        for (i = a; i <= b; i++) {
          var d = T.dayN(days[i]), m = d.slice(0, 7), k = weekly ? Math.floor((days[i] + 4) / 7) : m;
          if (k !== prev) { if (prev !== null || weekly) cand.push({ x: i, label: weekly ? +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] : MON[+d.slice(5, 7) - 1], pr: (weekly ? m !== pm : d.slice(5, 7) === '01') ? 2 : 1 }); prev = k; pm = m; }
        }
      }
      var kept = [];
      cand.sort(function (p, q) { return q.pr - p.pr || q.x - p.x; }).forEach(function (c) {
        var w = c.label.length * CHW, p = px(c.x);
        if (p < w / 2 - 10 || p > PW + 2) return;
        if (kept.some(function (k) { return Math.abs(px(k.x) - p) < (w + k.label.length * CHW) / 2 + TGAP; })) return;
        kept.push(c);
      });
      kept.sort(function (p, q) { return p.x - q.x; });
      kept.forEach(function (c) { if (c.sea) rec.sea[c.label] = 1; });
      return kept.map(function (c) { return { x: c.x, label: c.label }; });
    };
  }
  function divs(el, rec) {
    var svg = el.querySelector('svg'); if (!svg || svg.querySelector('.pdec') || rec.x0 == null) return;
    var vb = svg.viewBox && svg.viewBox.baseVal, W = vb && vb.width || el.clientWidth, Hh = vb && vb.height || 280, L = 8, R = W - 48, top = 22, bot = Hh - 22;
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pdec');
    (rec.div || []).forEach(function (x) {
      var px = L + (x - rec.x0) / ((rec.x1 - rec.x0) || 1) * (R - L); if (px < L + 2 || px > R - 2) return;
      var ln = document.createElementNS(NS, 'line'); [['class', 'sdiv'], ['x1', px.toFixed(1)], ['x2', px.toFixed(1)], ['y1', top], ['y2', bot + 4]].forEach(function (a) { ln.setAttribute(a[0], a[1]); }); g.appendChild(ln);
    });
    svg.querySelectorAll('text.tk').forEach(function (t) { if (t.getAttribute('text-anchor') === 'middle' && rec.sea[t.textContent]) t.classList.add('stk'); });
    svg.insertBefore(g, svg.querySelector('.xh'));
  }
  /* daily chart for indices a..b of a T.pd curve; mode 'net' | 'od' */
  function dailyChart(X, el, c, a, b, mode, h) {
    var days = c.t, y = c.o.map(function (v, i) { return v + c.d[i]; }), xs = [], i, p = X.p;
    for (i = a; i <= b; i++) xs.push(i);
    var sl = function (arr, f) { var o = []; for (var j = a; j <= b; j++) o.push(f ? f(arr[j], j) : arr[j]); return o; };
    var series = mode === 'od' ? [
      { name: 'Offense', x: xs, y: sl(c.o), lo: sl(c.o, function (v, j) { return v - c.s[j] * 0.7746; }), hi: sl(c.o, function (v, j) { return v + c.s[j] * 0.7746; }), color: 'var(--am)' },
      { name: 'Defense', x: xs, y: sl(c.d), lo: sl(c.d, function (v, j) { return v - c.s[j] * 0.6325; }), hi: sl(c.d, function (v, j) { return v + c.s[j] * 0.6325; }), color: 'var(--sky)' }]
      : [{ name: 'Recent form', x: xs, y: sl(y), lo: sl(y, function (v, j) { return v - c.s[j]; }), hi: sl(y, function (v, j) { return v + c.s[j]; }), color: 'var(--am)' }];
    /* this season's site rating, day by day (stats/daily.js), on the same game-day axis: no flat ref line needed */
    var SD = X.sd, onAxis = function (arr) { return sl(arr, function (v, j) { var k = c.t[j] - SD.x[0]; return k >= 0 && k < SD.x.length ? SD[arr === 'o' ? 'o' : arr === 'd' ? 'd' : 'net'][k] : null; }); };
    var hasSD = SD && onAxis('net').some(num);
    if (hasSD) {
      if (mode === 'od') series.push({ name: 'Off rating', x: xs, y: onAxis('o'), color: 'var(--am)', dash: '4 3' }, { name: 'Def rating', x: xs, y: onAxis('d'), color: 'var(--sky)', dash: '4 3' });
      else series.push({ name: 'Rating', x: xs, y: onAxis('net'), color: 'var(--tx2)', dash: '4 3' });
    }
    var marks = []; for (i = a + 1; i <= b; i++) if (c.tm[i] && c.tm[i - 1] && c.tm[i] !== c.tm[i - 1]) marks.push({ x: i, label: c.tm[i] });
    var refs = [];
    if (p && !hasSD) refs = mode === 'od' ? [{ y: p.o, label: 'OFF RATING ' + T.sg(p.o, 1), color: 'var(--am)' }, { y: p.d, label: 'DEF RATING ' + T.sg(p.d, 1), color: 'var(--sky)' }] : [{ y: T.net(p), label: 'RATING ' + T.sg(T.net(p), 1), color: 'var(--tx2)' }];
    var rec = {};
    el.innerHTML = '';
    T.chart(el, { series: series, h: h, area: false, marks: marks, refs: refs, zero: 'auto', xticks: ticksFor(days, rec), yfmt: function (v) { return T.sg(v, 1); },
      xfmt: function (x) { var j = Math.round(x); return days[j] == null ? '' : T.dayY(T.dayN(days[j])) + (c.tm[j] ? ' · ' + c.tm[j] : ''); } });
    var dec = function () { try { divs(el, rec); } catch (e) { } };
    dec();
    if (window.MutationObserver) { var mo = new MutationObserver(dec); mo.observe(el, { childList: true }); X.stops.push(function () { mo.disconnect(); }); }
  }
  function rangeIdx(days) {
    var n = days.length; if (!n) return [0, -1];
    if (ST.season) { var a = -1, b = -1; days.forEach(function (t, i) { if (season(t) === ST.season) { if (a < 0) a = i; b = i; } }); if (a >= 0) return [a, b]; ST.season = null; }
    var span = 1e9; RANGES.forEach(function (r) { if (r[0] === ST.range) span = r[1]; });
    var from = days[n - 1] - span, i = 0; while (i < n - 1 && days[i] < from) i++;
    return [Math.min(i, Math.max(0, n - 2)), n - 1];
  }

  function rating(el, X) {
    var p = X.p;
    el.innerHTML = '<div id="rtop">' + UI.section({ label: 'Daily rating', body: UI.skel(340) }) + '</div><div id="rbuild"></div><div id="rhist"></div><div id="rpre"></div>';
    var top = el.querySelector('#rtop');
    /* rating build + similar players (Desk) */
    if (p) el.querySelector('#rbuild').innerHTML = buildSec(X);
    Promise.all([T.pd(X.id), p ? seasonDaily(X) : null]).then(function (res) {
      var c = res[0]; X.sd = res[1] || null;
      if (!T.active(top)) return;
      if (!c || c.t.length < 2) { top.innerHTML = UI.section({ label: 'Daily rating', meta: T.H.pd ? UI.asof(T.H.pd.last, 'thru ') : '', body: UI.empty('No daily NBA history', T.H.pd ? esc(nm(X)) + ' has no NBA game days in the daily feed.' : 'No daily history in this build.') }); return; }
      drawRating(top, X, c);
      histSec(el.querySelector('#rhist'), X, c);
      top.onclick = function (e) { if (e.target.closest('[data-unzoom]')) { ST.season = null; drawRating(top, X, c); } };
      el.querySelector('#rhist').onclick = function (e) { var r = e.target.closest('tr[data-season]'); if (r) { ST.season = +r.dataset.season; drawRating(top, X, c); histSec(el.querySelector('#rhist'), X, c); top.scrollIntoView({ block: 'nearest' }); } };
    }, function () { if (T.active(top)) top.innerHTML = UI.section({ label: 'Daily rating', body: UI.empty('', 'The history file could not be loaded.') }); });
    UI.onSeg(el, 'rng', function (v) { ST.range = v; ST.season = null; T.pd(X.id).then(function (c) { if (c && T.active(top)) { drawRating(top, X, c); histSec(el.querySelector('#rhist'), X, c); } }); });
    UI.onSeg(el, 'rmode', function (v) { ST.mode = v; T.pd(X.id).then(function (c) { if (c && T.active(top)) drawRating(top, X, c); }); });
    T.pre(X.id).then(function (c) { var box = el.querySelector('#rpre'); if (c && T.active(box)) preSec(box, X, c); }, function () { });
  }
  function drawRating(top, X, c) {
    var days = c.t, y = c.o.map(function (v, i) { return v + c.d[i]; }), R = rangeIdx(days), a = R[0], b = R[1], i;
    var hiI = a, loI = a, s = 0; for (i = a; i <= b; i++) { if (y[i] > y[hiI]) hiI = i; if (y[i] < y[loI]) loI = i; s += y[i]; }
    var ch = y[b] - y[a], rl = ST.season ? 'in ' + sLabel(ST.season) : ST.range === 'MAX' ? 'over his whole record' : 'over the last ' + { '1M': 'month', '3M': '3 months', '6M': '6 months', '1Y': '12 months', '3Y': '3 years' }[ST.range];
    var cur = X.p || !X.h, mv = Math.abs(ch) < 0.05 ? ', flat ' + rl : ', ' + (ch > 0 ? 'up' : 'down') + ' <b>' + T.fx(Math.abs(ch), 1) + '</b> ' + rl;
    var head = (cur ? 'Recent form <b>' + T.sg(y[b], 1) + '</b> per 100' : 'His last daily rating was <b>' + T.sg(y[b], 1) + '</b>') + mv + '.';
    var ctl = '<div class="ctl">' + UI.seg('rng', ST.season ? '' : ST.range, RANGES.map(function (r) { return [r[0], r[0]]; })) + (ST.season ? '<span class="tag am">' + sLabel(ST.season) + ' <button type="button" data-unzoom aria-label="Clear season">×</button></span>' : '') +
      UI.seg('rmode', ST.mode, [['net', 'Net'], ['od', 'Off / Def']]) + '</div>';
    var nums = UI.inums([
      { v: T.sg(y[a], 1), l: 'start', sub: T.dayY(T.dayN(days[a])) }, { v: T.sg(y[b], 1), l: 'now', tone: 'am' }, { v: T.sg(ch, 1), l: 'change', tone: T.cls(ch, 0.05) },
      { v: T.sg(y[hiI], 1), l: 'high', sub: T.dayY(T.dayN(days[hiI])) }, { v: T.sg(y[loI], 1), l: 'low', sub: T.dayY(T.dayN(days[loI])) }], { size: 'md' });
    top.innerHTML = UI.section({ label: 'Daily rating <i>· points per 100</i>', meta: UI.asof(T.H.pd.last, 'thru '), head: head, body: ctl + '<div id="rch"></div><div class="rib" id="rib"></div><div class="rnums">' + nums + '</div><p class="note">Solid: recent form (about 60 days of games) with its likely range. Dashed: the rating used across the site, day by day this season. Summers are skipped; dotted rules mark new seasons; the ribbon shows his team.</p>' });
    dailyChart(X, top.querySelector('#rch'), c, a, b, ST.mode, top.clientWidth < 700 ? 240 : 360);
    var runs = [], s0 = a; for (i = a + 1; i <= b + 1; i++) if (i > b || c.tm[i] !== c.tm[s0]) { runs.push([s0, i - 1, c.tm[s0]]); s0 = i; }
    var tot = Math.max(1, b - a);
    top.querySelector('#rib').innerHTML = runs.map(function (r, k) {
      var w = ((r[1] - r[0] + (k === runs.length - 1 ? 0 : 1)) / tot * 100), col = r[2] ? T.color(r[2]) : 'var(--ln2)';
      return '<a' + (r[2] ? ' href="#/team/' + r[2] + '"' : '') + ' style="width:' + w.toFixed(3) + '%;--tc:' + col + '" data-tip="' + esc((r[2] || 'No team') + ' · ' + T.dayY(T.dayN(days[r[0]])) + ' – ' + T.dayY(T.dayN(days[r[1]])) + ' · ' + (r[1] - r[0] + 1) + ' game days') + '">' + (w > 5 && r[2] ? UI.logo(r[2], 11) + '<b>' + r[2] + '</b>' : '') + '</a>';
    }).join('');
  }
  function histSec(box, X, c) {
    var y = c.o.map(function (v, i) { return v + c.d[i]; }), S = [], cur = null, i;
    for (i = 0; i < c.t.length; i++) {
      var s = season(c.t[i]);
      if (!cur || cur.s !== s) { cur = { s: s, a: i, b: i, tms: [], hi: y[i], lo: y[i], sum: 0 }; S.push(cur); }
      cur.b = i; cur.sum += y[i]; cur.hi = Math.max(cur.hi, y[i]); cur.lo = Math.min(cur.lo, y[i]);
      if (c.tm[i] && cur.tms.indexOf(c.tm[i]) < 0) cur.tms.push(c.tm[i]);
    }
    var best = S.slice().sort(function (p, q) { return q.sum / (q.b - q.a + 1) - p.sum / (p.b - p.a + 1); })[0];
    var hp = '<div class="tw"><table class="grid dense"><thead><tr><th>Season</th><th>Team</th><th class="n">Days</th><th class="n">Avg</th><th class="n">High</th><th class="n">Low</th><th class="n">Close</th><th class="n">Chg</th><th>Path</th></tr></thead><tbody>' +
      S.slice().reverse().map(function (r) {
        var ch = y[r.b] - y[r.a], on = ST.season === r.s;
        return '<tr data-season="' + r.s + '" class="zrow' + (on ? ' hi' : '') + '" data-tip="Zoom the chart to ' + sLabel(r.s) + '"><td class="mono">' + sLabel(r.s) + '</td><td>' + r.tms.map(function (t) { return T.tlink(t); }).join(' ') + '</td><td class="n mu">' + (r.b - r.a + 1) + '</td>' +
          '<td class="n b">' + T.sg(r.sum / (r.b - r.a + 1), 1) + '</td><td class="n">' + T.sg(r.hi, 1) + '</td><td class="n">' + T.sg(r.lo, 1) + '</td><td class="n">' + T.sg(y[r.b], 1) + '</td><td class="n ' + T.cls(ch, 0.05) + '">' + T.sg(ch, 1) + '</td><td>' + T.spark(y.slice(r.a, r.b + 1), { w: 90, h: 16, base: 0 }) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var st = [], s0 = 0;
    for (i = 1; i <= c.t.length; i++) if (i === c.t.length || c.tm[i] !== c.tm[s0]) { st.push([s0, i - 1, c.tm[s0]]); s0 = i; }
    var sth = '<div class="tw"><table class="grid dense"><thead><tr><th>Team</th><th>From</th><th>To</th><th class="n">Days</th><th class="n">Avg net</th><th class="n">Peak</th><th class="n">Exit</th></tr></thead><tbody>' +
      st.slice().reverse().map(function (r) {
        var sm = 0, pk = -99; for (var j = r[0]; j <= r[1]; j++) { sm += y[j]; pk = Math.max(pk, y[j]); }
        return '<tr' + (r[2] ? ' data-href="#/team/' + r[2] + '"' : '') + '><td>' + T.tlink(r[2]) + '</td><td class="mono sm mu">' + T.dayY(T.dayN(c.t[r[0]])) + '</td><td class="mono sm mu">' + (r[1] === c.t.length - 1 && X.p ? '<span class="am">now</span>' : T.dayY(T.dayN(c.t[r[1]]))) + '</td><td class="n mu">' + (r[1] - r[0] + 1) + '</td>' +
          '<td class="n b">' + T.sg(sm / (r[1] - r[0] + 1), 1) + '</td><td class="n">' + T.sg(pk, 1) + '</td><td class="n">' + T.sg(y[r[1]], 1) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var head = S.length > 1 ? 'Best season: <b>' + sLabel(best.s) + '</b> at ' + T.sg(best.sum / (best.b - best.a + 1), 1) + ' on average; click a season to zoom the chart.' : 'One season on record so far.';
    box.innerHTML = UI.section({ label: 'Seasons and stints <i>· recent-form rating</i>', meta: UI.asof(T.H.pd.last, 'thru '), head: head, body: '<div class="g2 rh">' + UI.card({ title: 'Seasons', meta: S.length + ' on record', flush: true, body: hp }) + UI.card({ title: 'Team stints', meta: st.length + ' stint' + (st.length === 1 ? '' : 's'), flush: true, body: sth }) + '</div>' });
  }
  function buildSec(X) {
    var p = X.p, b = p.bl, n = T.net(p), comp = [];
    if (b) comp = [['Multi-year', b[0], b[1], 'Several seasons of games, slow to move'], ['Last 12 months', b[2], b[3], 'The last year of games'], ['Last 60 days', b[4], b[5], 'Recent form; the solid line above']];
    comp.push(['Rating', p.o, p.d, 'The number used across the site', 1]);
    if (p.po != null) comp.push(['Preseason', p.po, p.pd, 'His projection before the season', 2]);
    var mx = Math.max.apply(null, comp.map(function (r) { return Math.max(Math.abs(r[1] + r[2]), 1); }));
    var build = '<div class="tw"><table class="grid dense"><thead><tr><th>Window</th><th class="n">Off</th><th class="n">Def</th><th class="n">Net</th><th style="width:110px"></th></tr></thead><tbody>' + comp.map(function (r) {
      var nv = r[1] + r[2];
      return '<tr' + (r[4] === 1 ? ' class="hi"' : '') + ' data-tip="' + esc(r[3]) + '"><td>' + (r[4] === 1 ? '<b>' + r[0] + '</b>' : r[0]) + '</td><td class="n ht" style="' + UI.heat(r[1], [-7, 0, 7]) + '">' + T.sg(r[1], 1) + '</td><td class="n ht" style="' + UI.heat(r[2], [-7, 0, 7]) + '">' + T.sg(r[2], 1) + '</td><td class="n b">' + T.sg(nv, 1) + '</td><td>' + T.dbar(nv, mx, 100) + '</td></tr>';
    }).join('') + '</tbody></table></div><p class="note" style="padding:0 14px 6px">Points per 100 possessions vs an average player, by how much history each window uses.</p>';
    var sim = (p.sim || []).filter(function (i) { return T.P[i]; }).map(function (i) { return T.P[i]; });
    var simH = sim.length ? '<div class="tw"><table class="grid dense"><thead><tr><th>Player</th><th>Team</th><th class="n">Off</th><th class="n">Def</th><th class="n">Net</th><th class="n">Δ</th><th>Season</th></tr></thead><tbody>' +
      [p].concat(sim).map(function (q, k) {
        var qn = T.net(q), dv = qn - n;
        return '<tr' + (k ? ' data-href="#/player/' + q.id + '"' : ' class="hi"') + ' data-tip="' + esc((q.bk || '') + ' · age ' + T.fx(q.age, 1)) + '"><td><span class="simp">' + UI.face(q.id, 24) + (k ? T.plink(q.id, q.n) : '<b class="am">' + esc(q.n) + '</b>') + '</span></td><td>' + UI.team(q.t, { px: 18, name: false }) + '</td>' +
          '<td class="n ht" style="' + UI.heat(q.o, [-7, 0, 7]) + '">' + T.sg(q.o, 1) + '</td><td class="n ht" style="' + UI.heat(q.d, [-7, 0, 7]) + '">' + T.sg(q.d, 1) + '</td><td class="n b">' + T.sg(qn, 1) + '</td><td class="n ' + (k ? T.cls(dv, 0.05) : 'dim') + '">' + (k ? T.sg(dv, 1) : D) + '</td><td>' + (q.sp ? T.spark(q.sp, { w: 70, h: 15, base: 0 }) : '') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="note" style="padding:0 14px 6px">Nearest by offense, defense, position and role. Descriptive, not a projection. <a class="am" href="#/compare/' + [p.id].concat(sim.slice(0, 2).map(function (q) { return q.id; })).join('/') + '">Compare with the top two →</a></p>' : UI.empty('', 'No similar players listed.');
    var pj = p.po == null ? null : n - p.po - p.pd;
    var head = 'Rated <b>' + T.sg(n, 1) + '</b>' + (p.rank ? ' (' + T.ordinal(p.rank) + ')' : '') + (pj != null ? ', ' + T.sg(pj, 1) + ' against his preseason projection' : '') + (sim[0] ? '; most like <b>' + esc(sim[0].n) + '</b>.' : '.');
    return UI.section({ label: 'Rating by window <i>· and similar players</i>', meta: UI.asof(T.meta.asof), head: head, body: '<div class="g2">' + UI.card({ title: 'Windows', meta: 'per 100 possessions', flush: true, body: build }) + UI.card({ title: 'Similar players', meta: UI.asof(T.meta.asof), flush: true, body: simH }) + '</div>' });
  }
  function preSec(box, X, c) {
    var LGN = { C: 'College', G: 'G League' };
    var y = c.o.map(function (v, i) { return v + c.d[i]; }), e = c.so.map(function (v, i) { return Math.sqrt(v * v + c.sd[i] * c.sd[i]); });
    var runs = [], a = 0, b, keep = [], i;
    while (a < c.t.length) { b = a; while (b + 1 < c.t.length && c.lg[b + 1] === c.lg[a] && c.t[b + 1] - c.t[b] <= 45) b++; runs.push([a, b]); a = b + 1; }
    runs.forEach(function (r) { if (r[1] - r[0] + 1 >= 5) for (i = r[0]; i <= r[1]; i++) keep.push(i); });
    if (!keep.length) return;
    var lgs = {}, xs = keep.map(function (k) { return c.t[k]; });
    keep.forEach(function (k) { lgs[c.lg[k]] = 1; });
    var series = Object.keys(lgs).sort().reverse().map(function (Lg) {
      return { name: (LGN[Lg] || Lg) + (Lg === 'C' ? ' (exploratory)' : ''), x: xs, y: keep.map(function (k) { return c.lg[k] === Lg ? y[k] : null; }), lo: keep.map(function (k) { return c.lg[k] === Lg ? y[k] - e[k] : null; }), hi: keep.map(function (k) { return c.lg[k] === Lg ? y[k] + e[k] : null; }), color: Lg === 'C' ? 'var(--vio)' : 'var(--sky)' };
    });
    var last = keep[keep.length - 1];
    box.innerHTML = UI.section({ label: 'Before the NBA <i>· separate scale</i>', meta: UI.asof(T.H.pre.asof, 'thru '), head: 'Last estimate before the NBA: <b>' + T.sg(y[last], 1) + '</b> per 100 in ' + (c.lg[last] === 'C' ? 'college' : 'the G League') + ' (' + T.dayY(T.dayN(c.t[last])) + ').', body: '<div id="prec"></div>' + (lgs.C ? '<p class="note">The college translation is exploratory and runs low.</p>' : '') });
    UI.line(box.querySelector('#prec'), { series: series, h: 200, yfmt: function (v) { return T.sg(v, 1); }, xfmt: function (x) { return T.dayY(T.dayN(x)); }, xticks: T.dayTicks, zero: 'auto' });
  }

  /* ================= Tracking ================= */
  var TRK_GROUPS = [
    ['Movement and touches', ['touches', 'passes', 'sec_ast', 'dist', 'speed']],
    ['Shooting and boards', ['cont_fga', 'reb_chances', 'boxouts']],
    ['Defense', ['contested', 'deflections', 'rim_dfga', 'rim_dfg_pct', 'charges']],
    ['Hustle', ['loose', 'screen_ast']]
  ];
  function per36(q, k) { var v = q.trk && q.trk[k], m = q.adv && q.adv.mpg; if (!num(v)) return null; return k === 'speed' || k === 'rim_dfg_pct' ? v : m ? v / m * 36 : null; }
  /* P8: distribution of a tracking stat as a fixed-height histogram (square-root heights, axis capped at the 99th
     percentile so one outlier or a pile of zeros never blows the chart up), the player's value marked */
  function distSvg(o) {
    var v = o.vals.filter(num).slice().sort(function (a, b) { return a - b; }), w = o.w, h = 150, ml = 16, mr = 16, mt = 26, mb = 20;
    if (v.length < 5) return UI.empty('', 'Too few players');
    var q = function (f) { return v[Math.min(v.length - 1, Math.max(0, Math.round(f * (v.length - 1))))]; };
    var lo = Math.min(0, q(0)), hi = q(0.99); if (num(o.mine) && o.mine > hi) hi = o.mine; if (hi <= lo) hi = lo + 1;
    var NB = Math.max(16, Math.min(40, Math.floor((w - ml - mr) / 14))), bw = (hi - lo) / NB, cnt = [], i;
    for (i = 0; i < NB; i++) cnt.push(0);
    v.forEach(function (x) { cnt[Math.max(0, Math.min(NB - 1, Math.floor((x - lo) / bw)))]++; });
    var mx = Math.sqrt(Math.max.apply(null, cnt)), PW = w - ml - mr, X_ = function (x) { return ml + (x - lo) / (hi - lo) * PW; };
    var mi = num(o.mine) ? Math.max(0, Math.min(NB - 1, Math.floor((o.mine - lo) / bw))) : -1, med = q(0.5);
    var s = '<svg class="dst" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    cnt.forEach(function (c, j) {
      if (!c) return;
      var bh = Math.sqrt(c) / mx * (h - mt - mb), x = ml + j * PW / NB;
      s += '<rect class="' + (j === mi ? 'me' : (o.inv ? j > mi : j < mi) ? 'lo' : 'hi') + '" x="' + (x + 1).toFixed(1) + '" y="' + (h - mb - bh).toFixed(1) + '" width="' + Math.max(1, PW / NB - 2).toFixed(1) + '" height="' + bh.toFixed(1) + '" data-tip="' + esc(o.fmt(lo + j * bw) + '–' + o.fmt(lo + (j + 1) * bw) + (j === NB - 1 && q(1) > hi ? '+' : '') + ' · ' + c + ' player' + (c === 1 ? '' : 's')) + '"/>';
    });
    s += '<line class="ax" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + (h - mb) + '" y2="' + (h - mb) + '"/>';
    UI.ticks(lo, hi, Math.max(3, Math.floor(w / 120))).forEach(function (t) { if (t < lo || t > hi) return; s += '<text class="tk" x="' + X_(t).toFixed(1) + '" y="' + (h - 5) + '" text-anchor="middle">' + esc(o.fmt(t)) + '</text>'; });
    var mx2 = X_(med).toFixed(1); s += '<line class="md" x1="' + mx2 + '" x2="' + mx2 + '" y1="' + (mt - 4) + '" y2="' + (h - mb) + '"/>';
    if (num(o.mine)) {
      var px = X_(Math.min(o.mine, hi)), right = px < w - 150, lab = esc(o.name) + ' ' + esc(o.fmt(o.mine));
      s += '<line class="mk" x1="' + px.toFixed(1) + '" x2="' + px.toFixed(1) + '" y1="' + (mt - 12) + '" y2="' + (h - mb) + '"/><text class="ml" x="' + (px + (right ? 5 : -5)).toFixed(1) + '" y="' + (mt - 6) + '" text-anchor="' + (right ? 'start' : 'end') + '">' + lab + '</text>';
    }
    s += '<text class="mdl" x="' + (+mx2 + 4) + '" y="' + (mt + 6) + '">median ' + esc(o.fmt(med)) + '</text>';
    return s + '</svg>';
  }
  function tracking(el, X) {
    var lp = X.lp, L = X.L;
    if (!lp || !lp.trk) { el.innerHTML = UI.section({ label: 'Tracking <i>· 2026-27</i>', meta: X.thru ? UI.asof(X.thru, 'thru ') : '', body: UI.empty('No tracking data', lp ? 'No player-tracking boxes for ' + esc(nm(X)) + ' this season.' : X.L ? esc(nm(X)) + ' has not played an NBA game in 2026-27.' : 'Stats are not in this build.') }); return; }
    var ks = []; TRK_GROUPS.forEach(function (g) { ks = ks.concat(g[1]); });
    var ent = ks.filter(function (k) { return num(lp.pct[k]); }).map(function (k) { return { k: k, p: lp.pct[k] }; }).sort(function (a, b) { return b.p - a.p; });
    var tr = lp.trk, head = (ent.length ? (ent[0].p >= 80 ? 'Top-' + Math.max(1, Math.ceil((100 - ent[0].p) / 5) * 5) + '% in ' + sayList(ent.filter(function (e) { return e.p >= 80; }).slice(0, 2).map(function (e) { return MET[e.k][4]; })) : 'Highest percentile in <b>' + MET[ent[0].k][4] + '</b> (' + Math.round(ent[0].p) + ')') + '; ' : '') +
      (ent.length ? 'runs' : 'Runs') + ' <b>' + f2(tr.dist) + ' miles</b> a game.';
    var cards = TRK_GROUPS.map(function (g) { return UI.card({ title: g[0], meta: 'per game · pct per 36', body: UI.pctRows([{ rows: g[1].map(function (k) { return mrow(X, k); }) }]) }); }).join('');
    var opts = ks.filter(function (k) { return k !== 'rim_dfga'; });
    if (opts.indexOf(ST.tstat) < 0) ST.tstat = 'deflections';
    el.innerHTML = UI.section({ label: 'Tracking <i>· 2026-27</i>', meta: UI.asof(X.thru, 'thru '), head: head, body: '<div class="g2">' + cards + '</div>' }) + '<div id="tex"></div>';
    function draw() {
      var k = ST.tstat, m = MET[k], Q = X.E.Q.map(function (id) { return { id: id, q: L.players[id] }; }).filter(function (o) { return num(per36(o.q, k)) && num(o.q.pct[k]); });
      var inv = k === 'rim_dfg_pct', unit = k === 'speed' ? 'mph' : inv ? 'opp FG%' : 'per 36';
      var vals = Q.map(function (o) { return { v: per36(o.q, k), id: o.id, label: o.q.n, href: '#/player/' + o.id + '/tracking' }; });
      var mine = per36(lp, k), inPool = Q.some(function (o) { return String(o.id) === String(X.id); });
      if (!inPool && num(mine)) vals.push({ v: mine, id: X.id, label: lp.n });
      var lead = Q.slice().sort(function (a, b) { return inv ? per36(a.q, k) - per36(b.q, k) : per36(b.q, k) - per36(a.q, k); }), rk = 0;
      lead.forEach(function (o, i) { if (String(o.id) === String(X.id)) rk = i + 1; });
      var fmtv = function (v) { return k === 'speed' ? T.fx(v, 2) : inv ? T.fx(v, 1) + '%' : T.fx(v, k === 'dist' || k === 'loose' || k === 'charges' || k === 'boxouts' ? 2 : 1); };
      var rkTxt = rk ? ' (<b>' + T.ordinal(rk) + '</b> of ' + Q.length + ')' : num(lp.pct[k]) ? ' (' + T.ordinal(Math.round(lp.pct[k])) + ' percentile)' : ' (not qualified for a rank)';
      var h2 = inv ? (num(tr[k]) ? 'Opponents shoot <b>' + pc(tr[k]) + '</b> at the rim when he defends' + rkTxt + '; lower is better.' : 'Too few defended rim attempts for a rate.')
        : k === 'speed' ? 'Moves at <b>' + f2(tr[k]) + ' mph</b> on average' + rkTxt + '.'
        : '<b>' + m[1](tr[k]) + '</b> ' + m[0].toLowerCase() + ' a game, ' + fmtv(mine) + ' per 36' + rkTxt + '.';
      var top10 = lead.slice(0, 10), hb = UI.hbars({ rows: top10.map(function (o) { return { label: o.q.n, lead: UI.face({ id: +o.id, n: o.q.n, t: o.q.t }, 20, { logo: false }), v: per36(o.q, k), txt: fmtv(per36(o.q, k)), href: '#/player/' + o.id + '/tracking', hi: String(o.id) === String(X.id) }; }), fmt: fmtv, min: inv ? 0 : undefined });
      var box = el.querySelector('#tex');
      var vv = vals.map(function (o) { return o.v; }), z0 = vv.filter(function (v) { return v <= 0.005; }).length / Math.max(1, vv.length);
      box.innerHTML = UI.section({ label: 'Explorer <i>· ' + esc(m[0]) + ', ' + unit + '</i>', meta: UI.asof(X.thru, 'thru '), head: h2,
        body: '<div class="ctl tsx">' + UI.seg('tstat', k, opts.map(function (x) { return [x, MET[x][0].replace('Secondary assists', '2nd ast').replace('Rebound chances', 'Reb chances').replace('Rim FG% allowed', 'Rim D FG%').replace('Contested FGA', 'Cont. FGA')]; })) + '</div>' +
          '<div class="tex">' + UI.card({ title: 'Every qualified player', meta: unit + (inv ? ' · lower is better' : ''), body: '<div id="tbee"></div>' + (z0 >= 0.2 ? '<p class="note">' + Math.round(z0 * 100) + '% of qualified players are at zero; bar heights use a square-root scale so the rest stays visible.</p>' : '') }) + UI.card({ title: (inv ? 'Lowest' : 'Top') + ' 10', meta: unit, body: hb }) + '</div>' });
      mount(X, box.querySelector('#tbee'), function (w) { return distSvg({ vals: vv, mine: mine, name: HX && HX.last ? HX.last(lp.n) : lp.n, fmt: fmtv, w: w, inv: inv }); });
    }
    UI.onSeg(el, 'tstat', function (v) { ST.tstat = v; draw(); });
    draw();
  }

  /* ================= styles (scoped) ================= */
  function css() {
    if (document.getElementById('css-player')) return;
    var s = document.createElement('style'); s.id = 'css-player';
    s.textContent = [
      '.v-player .phx .tag{line-height:24px;padding:0 10px}',
      '.v-player .ph .sub .ptm{display:inline-flex;gap:6px;align-items:center;color:var(--tx);font-weight:500}',
      '.v-player .pcard .cdb{padding:12px 14px 10px}',
      '.v-player .pid{display:flex;gap:12px;align-items:center;margin-bottom:10px}',
      '.v-player .pid .pnm{font:650 17px/1.15 var(--sans);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.v-player .pid a{color:inherit} .v-player .pid a:hover{color:var(--am)}',
      '.v-player .pst{color:var(--mu);margin:-4px 0 10px} .v-player .pst b{color:var(--tx2)}',
      '.v-player .qs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border:1px solid var(--ln);border-radius:3px;margin:0 0 14px}',
      '.v-player .qs>div{padding:6px 0 5px;text-align:center;border-left:1px solid var(--ln)} .v-player .qs>div:first-child{border-left:0}',
      '.v-player .qs span{display:block;font:600 9px/1 var(--mono);letter-spacing:.12em;color:var(--mu)} .v-player .qs b{display:block;font:600 15px/1.3 var(--mono);margin-top:3px;font-variant-numeric:tabular-nums}',
      '.v-player .side .pr{height:23px}',
      '.v-player .pst .tag{margin-right:6px}',
      '.v-player .pkey .pr{height:27px}',
      '.v-player .pdet:not([open])>summary{display:flex !important}',
      '.v-player .prad{display:block;margin:2px auto 0;max-width:340px;overflow:visible}',
      '.v-player .prad .rg{fill:none;stroke:var(--ln)} .v-player .prad .rg.md{stroke:var(--mu);stroke-dasharray:3 3} .v-player .prad .rx{stroke:var(--ln)}',
      '.v-player .prad .pp{fill:color-mix(in srgb,var(--am) 18%,transparent);stroke:var(--am);stroke-width:1.5;stroke-linejoin:round}',
      '.v-player .prad .pd{fill:var(--tx2);stroke:var(--pn);stroke-width:1.2} .v-player .prad .pd.up{fill:var(--up)} .v-player .prad .pd.dn{fill:var(--dn)}',
      '.v-player .prad .rl{font:600 8.5px var(--mono);letter-spacing:.1em;text-transform:uppercase;fill:var(--mu)} .v-player .prad .rv{font:600 10.5px var(--mono);fill:var(--tx2)}',
      '.v-player .prad .rv.up{fill:var(--up)} .v-player .prad .rv.dn{fill:var(--dn)} .v-player .prad a:hover .rl{fill:var(--am)}',
      '.v-player .pcard .note{font-size:11.5px;line-height:1.45;margin:12px 0 0}',
      '@media (min-width:1101px){.v-player .lay>.side{max-height:calc(100vh - var(--topH) - 28px);overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}}',
      '@media (min-width:761px) and (max-width:1100px){.v-player .pgrp{columns:2;column-gap:28px} .v-player .pgrp .prg{break-inside:avoid;margin:0 0 14px}}',
      '.v-player .ptiles{margin-bottom:30px}',
      '.v-player .pdet>summary{display:flex;justify-content:space-between;gap:10px;cursor:pointer;list-style:none;margin:12px 0 0;padding:8px 0;border-top:1px solid var(--ln);font:600 10px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--tx2)}',
      '.v-player .pdet>summary::-webkit-details-marker{display:none}',
      '.v-player .pdet>summary span:first-child::before{content:"+ ";color:var(--am)} .v-player .pdet[open]>summary span:first-child::before{content:"− "}',
      '.v-player .pdet>summary .mu{font-weight:400;letter-spacing:.04em;text-transform:none}',
      '@media (min-width:701px){.v-player .pdet[open]>summary{display:none}}',
      '.v-player .ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px}',
      '.v-player .ctl .seg{max-width:100%;overflow-x:auto;scrollbar-width:none}',
      '.v-player .ctl .tag button{color:var(--am);margin-left:4px;font:inherit}',
      '.v-player .imp{display:grid;grid-template-columns:280px minmax(0,1fr);gap:28px;align-items:start}',
      '.v-player .bign{font:650 54px/1 var(--mono);letter-spacing:-.04em;font-variant-numeric:tabular-nums}',
      '.v-player .bign.up{color:var(--up)} .v-player .bign.dn{color:var(--dn)}',
      '.v-player .rk{font:12px var(--mono);color:var(--mu);margin:10px 0 14px} .v-player .rk b{color:var(--tx);font-size:14px}',
      '.v-player .impl .hb{margin-bottom:14px} .v-player .impl .hb .dim{font-size:10.5px}',
      '.v-player .impl .kv{font-size:12.5px}',
      '.v-player .lab2{font:600 9.5px/1.3 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--mu);margin-bottom:6px}',
      '.v-player .pdc{margin-top:20px;border-top:1px solid var(--ln);padding-top:12px} .v-player .pdc .row{margin-bottom:4px}',
      '.v-player .cdhl{font:500 14px/1.4 var(--sans);margin:0 0 12px;color:var(--tx)} .v-player .cdhl b{font-weight:650}',
      '.v-player .cd .diet + a, .v-player .cdb > a.am{display:inline-block;margin-top:10px}',
      '.v-player .devc .cdb{padding:10px 12px 4px}',
      '.v-player .sbar{display:block;width:90px;height:6px;background:var(--track);border-radius:1px} .v-player .sbar i{display:block;height:100%;background:var(--bar);border-radius:1px}',
      '.v-player .sbar.sub{height:3px;opacity:.7}',
      '.v-player .stot{display:inline-flex;align-items:center;gap:3px} .v-player .stot span{font:500 12px var(--sans);color:var(--tx2);margin-left:6px}',
      '.v-player .ssub{display:inline-flex;align-items:center;padding-left:16px;position:relative;opacity:.85} .v-player .ssub::before{content:"";position:absolute;left:4px;top:-4px;width:7px;height:11px;border-left:1px solid var(--ln2);border-bottom:1px solid var(--ln2)}',
      '.v-player .pseas td{vertical-align:middle}',
      '.v-player .vbw{min-height:200px}',
      '.v-player .shg{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:start}',
      '.v-player .courtc{padding:12px 12px 10px} .v-player .courtc .court{max-width:640px;margin:0 auto}',
      '.v-player .courtc .courtlg{margin-top:8px}',
      '.v-player .tex{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:16px;align-items:start}',
      '.v-player .rib{display:flex;height:17px;margin:2px 48px 0 8px;gap:1px} .v-player .rib:empty{display:none}',
      '.v-player .rib a{display:flex;align-items:center;gap:4px;padding-left:4px;overflow:hidden;background:color-mix(in srgb,var(--tc) 30%,var(--pn));border-top:2px solid var(--tc);font:600 9.5px var(--mono);letter-spacing:.05em;color:var(--tx);min-width:2px}',
      '.v-player .ch line.sdiv{stroke:var(--ln2);stroke-width:1;stroke-dasharray:2 2;shape-rendering:crispEdges}',
      '.v-player .ch text.tk.stk{fill:var(--tx2);font-weight:600}',
      '.v-player tr.zrow{cursor:zoom-in}',
      '.v-player .rh .tw, .v-player .cd .tw{overflow-x:auto}',
      '.v-player .shn{margin:2px 0 16px}',
      '.v-player .frs{display:block} .v-player .frs .gl{stroke:var(--ln)} .v-player .frs .tk{font:10px var(--mono);fill:var(--mu)}',
      '.v-player .frs .lgl{stroke:var(--mu);stroke-dasharray:3 3;opacity:.6} .v-player .frs .lgt{font:600 9px var(--mono);letter-spacing:.08em;fill:var(--mu)}',
      '.v-player .frs .bnd{fill:var(--am);opacity:.16} .v-player .frs .mul{fill:none;stroke:var(--am);stroke-width:2;stroke-linejoin:round}',
      '.v-player .frs .gd{fill:var(--tx2);fill-opacity:.32;stroke:var(--tx2);stroke-opacity:.55;stroke-width:.8} .v-player .frs .gd.out{fill-opacity:.12;stroke-dasharray:2 1.5}',
      '.v-player .frs a:hover .gd{fill:var(--am);fill-opacity:.8;stroke:var(--am)}',
      '.v-player .frs .mu0{fill:var(--pn);stroke:var(--am);stroke-width:1.5} .v-player .frs .mue{fill:var(--am);stroke:var(--pn);stroke-width:1.5}',
      '.v-player .frm .cdb{padding:6px 10px 8px}',
      '.v-player .spg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}',
      '.v-player .spc{border:1px solid var(--ln);background:var(--pn);padding:12px 14px 8px;min-width:0}',
      '.v-player .spm{margin-top:16px}',
      '.v-player .spt{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:8px} .v-player .spt b{font:600 10.5px var(--mono);letter-spacing:.14em;text-transform:uppercase}',
      '.v-player .spleg{display:flex;gap:12px;flex-wrap:wrap;margin-left:auto;font:11px var(--sans);color:var(--tx2)} .v-player .spleg i{display:inline-block;width:8px;height:8px;border-radius:1px;margin-right:5px;vertical-align:0} .v-player .spleg em{font:10px var(--mono);font-style:normal;color:var(--dim)}',
      '.v-player .spr{display:grid;grid-template-columns:44px minmax(0,1fr) 62px;gap:10px;align-items:center;padding:5px 0;border-top:1px solid var(--ln)} .v-player .spr.n3{grid-template-columns:44px minmax(0,1fr)}',
      '.v-player .spdb{display:block;position:relative;height:4px;margin-bottom:3px;background:var(--track)} .v-player .spdb::after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--ln2)} .v-player .spdb i{position:absolute;top:0;bottom:0;background:var(--mu)} .v-player .spdb i.up{background:var(--up)} .v-player .spdb i.dn{background:var(--dn)}',
      '.v-player .spd b{font-weight:600}',
      '.v-player .spl{font:600 10px var(--mono);letter-spacing:.08em;color:var(--mu)}',
      '.v-player .spbs{display:grid;gap:3px}',
      '.v-player .spbb{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:8px;align-items:center;height:11px}',
      '.v-player .sptr{position:relative;height:7px;background:var(--track);border-radius:1px} .v-player .sptr i{position:absolute;top:0;bottom:0;border-radius:1px}',
      '.v-player .spbb.sg .sptr::after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--ln2)}',
      '.v-player .spv{font:600 11px var(--mono);text-align:right;font-variant-numeric:tabular-nums;color:var(--tx2)}',
      '.v-player .spd{font:600 11px var(--mono);text-align:right;font-variant-numeric:tabular-nums;color:var(--mu)} .v-player .spd.up{color:var(--up)} .v-player .spd.dn{color:var(--dn)}',
      '.v-player .msg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 22px}',
      '.v-player .mst{display:grid;grid-template-columns:40px minmax(0,1fr);gap:8px;align-items:end;padding:6px 0;border-top:1px solid var(--ln)}',
      '.v-player .mcs{display:flex;gap:6px;height:72px;align-items:stretch}',
      '.v-player .mc{flex:1;display:flex;flex-direction:column;align-items:center;min-width:0}',
      '.v-player .mc .mv{font:600 10.5px var(--mono);color:var(--tx2);font-variant-numeric:tabular-nums;white-space:nowrap} .v-player .mc.now .mv{color:var(--am)}',
      '.v-player .mc .mb{position:relative;flex:1;width:100%;max-width:26px;margin:2px 0} .v-player .mc .mb i{position:absolute;left:0;right:0;background:var(--bar);border-radius:1px} .v-player .mc.now .mb i{background:var(--am)}',
      '.v-player .mc .mb.sg i.up{background:var(--up)} .v-player .mc .mb.sg i.dn{background:var(--dn)} .v-player .mc .mb.sg::after{content:"";position:absolute;left:-3px;right:-3px;top:50%;height:1px;background:var(--ln2)}',
      '.v-player .mc .ml{font:10px var(--mono);color:var(--mu);border-top:1px solid var(--ln2);width:100%;text-align:center;padding-top:2px}',
      '@media (max-width:1100px){.v-player .msg{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media (max-width:760px){.v-player .spg{grid-template-columns:minmax(0,1fr)} .v-player .msg{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px} .v-player .mst{grid-template-columns:minmax(0,1fr)} .v-player .mcs{height:64px} .v-player .ph .phl>.fc{width:72px!important;height:72px!important}}',
      '.v-player .tsx .seg{flex-wrap:wrap;overflow:visible}',
      '.v-player .rnums{margin:16px 0 4px}',
      '.v-player .dst{display:block} .v-player .dst rect{fill:var(--bar)} .v-player .dst rect.lo{opacity:.45} .v-player .dst rect.me{fill:var(--am)}',
      '.v-player .dst .ax{stroke:var(--ln2)} .v-player .dst .tk{font:10px var(--mono);fill:var(--mu)} .v-player .dst .md{stroke:var(--mu);stroke-dasharray:3 3;opacity:.7}',
      '.v-player .dst .mk{stroke:var(--am);stroke-width:1.5} .v-player .dst .ml{font:600 11px var(--mono);fill:var(--am)} .v-player .dst .mdl{font:10px var(--mono);fill:var(--mu)}',
      '.v-player .simp{display:inline-flex;align-items:center;gap:8px}',
      '@media (max-width:1280px){.v-player .imp{grid-template-columns:240px minmax(0,1fr)}}',
      '@media (max-width:900px){.v-player .imp,.v-player .shg,.v-player .tex{grid-template-columns:minmax(0,1fr)} .v-player .bign{font-size:44px}}',
      '@media (max-width:760px){.v-player .phx{width:100%} .v-player .qs b{font-size:13.5px} .v-player .rib{margin-right:48px}}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
