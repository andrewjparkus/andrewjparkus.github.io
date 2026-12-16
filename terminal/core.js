/* Hoops Terminal 3 core: theme, data decoding, stats/ loaders, formatting, router + page header, search, keys,
   scores strip, since-last-visit deltas, data refresh, T.chart. Views register with T.view(code, {title, nav, render})
   in views/*.js; shared components live in ui.js (COMPONENTS.md). Data: data/ = ../hoops-site/publish (read-only). */
/* pre-paint theme: this file loads in <head>; ?theme=paper|terminal overrides (headless screenshots) */
(function () {
  var t = null, m = /[?&]theme=(paper|terminal)\b/.exec(location.search);
  try { t = m ? m[1] : localStorage.getItem('hd.theme'); } catch (e) { }
  document.documentElement.setAttribute('data-theme', t === 'paper' ? 'paper' : 'terminal');
})();
(function () {
  'use strict';
  var T = window.T = {}, H, MINUS = '−', DASH = '—';

  /* ---------- formatting ---------- */
  T.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  T.sg = function (v, n) { if (v == null || isNaN(v)) return DASH; n = n == null ? 2 : n; var s = Math.abs(v).toFixed(n); return (+s === 0 ? '' : v > 0 ? '+' : MINUS) + s; };
  T.fx = function (v, n) { return v == null || isNaN(v) ? DASH : (v < 0 ? MINUS : '') + Math.abs(v).toFixed(n == null ? 1 : n); };
  T.pct = function (p, n) { return p == null ? DASH : (p * 100).toFixed(n || 0) + '%'; };
  T.cls = function (v, eps) { return v == null ? '' : v > (eps || 0) ? 'up' : v < -(eps || 0) ? 'dn' : ''; };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function farFromAsof(x) { var a = T.meta && T.meta.asof; if (!a) return false; var b = Date.parse(String(a).slice(0, 10) + 'T12:00:00Z'); return !isNaN(b) && Math.abs(x - b) > 300 * 864e5; }
  /* 'Tue 2 Dec'; T.day(d, true) adds the year ('Tue 2 Dec '26'); it is added on its own when d is 300+ days from the as-of date */
  T.day = function (d, yr) {
    if (!d) return DASH; var x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); if (isNaN(x)) return DASH;
    var s = DOW[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()];
    return yr === true || (yr !== false && farFromAsof(+x)) ? s + " '" + String(x.getUTCFullYear()).slice(2) : s;
  };
  T.dayY = function (d) { if (!d) return DASH; var x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); if (isNaN(x)) return DASH; return x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  T.tipET = function (utc) { if (!utc) return ''; try { return new Date(utc).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase(); } catch (e) { return ''; } };
  T.dayN = function (n) { return new Date(Date.UTC(2010, 0, 1) + n * 864e5).toISOString().slice(0, 10); };   // daily-series day number -> ISO date
  T.ordinal = function (n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  /* ranks in parentheses (G6): T.rank(3) -> '(3rd)'; T.rk(3, 30) -> '<span class="rk up">(3rd)</span>' (top/bottom fifth of `of` tinted) */
  T.rank = function (n) { return n == null || isNaN(n) ? '' : '(' + T.ordinal(n) + ')'; };
  T.rk = function (n, of) { if (n == null || isNaN(n)) return ''; var t = of ? (n <= Math.ceil(of / 5) ? ' up' : n > of - Math.ceil(of / 5) ? ' dn' : '') : ''; return '<span class="rk' + t + '">(' + T.ordinal(n) + ')</span>'; };
  T.MINUS = MINUS; T.DASH = DASH;

  /* ---------- Vegas notation (G9, G10): the model's own numbers written as fair American quotes, never market prices ----------
     T.vegas.on() / T.vegas.set(bool)   top-bar toggle, persisted ('hd.vegas'; ?vegas=1|0 overrides); fires 'vegaschange' and re-renders
     T.vegas.sd()                       sigma of the margin (the Desk's meta.fs.sd, ~13.07)
     T.vegas.spread(home, away, m)      m = model home margin -> 'DAL −1.8' (favourite negative; 'PK' under 0.05)
     T.vegas.half(home, away, m)        -> {fav, dog, line (−1.5), price ('−112'), p, text: 'DAL −1.5 (−112)'}: nearest half point,
                                           price = P(fav margin > |line|) under Normal(m, sd), fair (no vig)
     T.vegas.line(home, away, m)        toggle-aware: off 'DAL −1.8' · on 'DAL −1.5 (−112)'
     T.vegas.american(p)                win prob -> '−148' / '+148' ('+100' at 0.5)
     T.vegas.ml(home, away, p)          -> {home: '−148', away: '+148', text: 'DAL −148 · BOS +148'}
     T.vegas.total(t)                   model expected total -> 'O/U 229.5' (nearest half point) or '' when t is null
     T.vegas.html({home, away, m, p, tot}, {pct}) toggle-aware one-liner for cards: off 'DAL −1.8 · 64%' · on 'DAL −1.5 (−112) · ML −148 · O/U 229.5' + a small 'model' tag
     T.vegas.tag()                      the small 'model' label */
  (function () {
    var KEY = 'hd.vegas', ON = null;
    function erf(x) { var t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
    var Phi = function (z) { return 0.5 * (1 + erf(z / Math.SQRT2)); };
    var V = T.vegas = { Phi: Phi };
    V.on = function () {
      if (ON == null) { var m = /[?&]vegas=([01])\b/.exec(location.search); try { ON = m ? m[1] === '1' : localStorage.getItem(KEY) === '1'; } catch (e) { ON = false; } }
      return ON;
    };
    V.set = function (on) {
      ON = !!on; try { localStorage.setItem(KEY, ON ? '1' : '0'); } catch (e) { }
      var b = document.getElementById('vegas'); if (b) { b.classList.toggle('on', ON); b.setAttribute('aria-pressed', ON ? 'true' : 'false'); }
      document.dispatchEvent(new CustomEvent('vegaschange', { detail: ON }));
      if (T.rerender && T.H) { T.rerender(); if (T.strip) T.strip(); }
    };
    V.sd = function () { var f = T.meta && T.meta.fs; return f && f.sd > 0 ? f.sd : 13.07; };
    V.american = function (p) {
      if (p == null || isNaN(p)) return DASH;
      p = Math.max(0.001, Math.min(0.999, p));
      if (Math.abs(p - 0.5) < 5e-4) return '+100';
      return p > 0.5 ? MINUS + Math.round(100 * p / (1 - p)) : '+' + Math.round(100 * (1 - p) / p);
    };
    function side(home, away, m) { var h = m >= 0; return { fav: h ? home : away, dog: h ? away : home, mag: Math.abs(m) }; }
    V.spread = function (home, away, m) {
      if (m == null || isNaN(m)) return DASH;
      var s = side(home, away, m); return s.mag < 0.05 ? 'PK' : s.fav + ' ' + MINUS + s.mag.toFixed(1);
    };
    V.half = function (home, away, m) {
      if (m == null || isNaN(m)) return null;
      var s = side(home, away, m), L = Math.round(s.mag * 2) / 2, p = Phi((s.mag - L) / V.sd()), price = V.american(p);
      return { fav: s.fav, dog: s.dog, line: -L, price: price, p: p, text: (L ? s.fav + ' ' + MINUS + (L % 1 ? L.toFixed(1) : String(L)) : s.fav + ' PK') + ' (' + price + ')' };
    };
    V.line = function (home, away, m) { if (m == null || isNaN(m)) return DASH; return V.on() ? V.half(home, away, m).text : V.spread(home, away, m); };
    V.ml = function (home, away, p) { if (p == null || isNaN(p)) return null; var a = V.american(p), b = V.american(1 - p); return { home: a, away: b, text: home + ' ' + a + ' · ' + away + ' ' + b }; };
    V.total = function (t) { if (t == null || isNaN(t)) return ''; var L = Math.round(t * 2) / 2; return 'O/U ' + (L % 1 ? L.toFixed(1) : String(L)); };
    V.tag = function () { return '<span class="vgt" data-tip="Our model’s own numbers written as fair odds (no vig). Not market prices.">model</span>'; };
    V.html = function (g, o) {
      o = o || {}; if (!g || g.m == null || isNaN(g.m)) return '<span class="dim">' + DASH + '</span>';
      var p = g.p != null ? g.p : Phi(g.m / V.sd()), fav = g.m >= 0 ? g.home : g.away, pf = g.m >= 0 ? p : 1 - p;
      if (!V.on()) return '<span class="vg">' + T.esc(V.spread(g.home, g.away, g.m)) + (o.pct === false ? '' : ' <span class="mu">· ' + fav + ' ' + T.pct(pf) + '</span>') + '</span>';
      var h = V.half(g.home, g.away, g.m), ml = V.american(pf);
      return '<span class="vg on">' + T.esc(h.text) + ' <span class="mu">· ML</span> ' + fav + ' ' + ml + (g.tot != null ? ' <span class="mu">·</span> ' + V.total(g.tot) : '') + ' ' + V.tag() + '</span>';
    };
  })();

  /* ---------- data ---------- */
  function unpack(s) {   // export.py pack(): one char per small value, runs and big values in base-45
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
  T.net = function (p) { return p.o + p.d; };
  T.se = function (p) { return Math.sqrt(p.so * p.so + p.sd * p.sd); };
  T.opp = function (p) { return p == null ? null : 1 - p; };
  function fold(s) { return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s; }

  function init(data) {
    H = T.H = data;
    var pl = data.players;
    if (pl && !Array.isArray(pl) && pl.k) H.players = pl.r.map(function (r) { var o = {}; pl.k.forEach(function (k, i) { o[k] = r[i]; }); return o; });
    H.players.forEach(function (p) { if (typeof p.sp === 'string') { var v = 0; p.sp = unpack(p.sp).map(function (x) { return v += x; }); } });
    T.meta = H.meta; T.TM = {}; T.P = {}; T.GL = {}; T.ALL = {}; T.LAST = {}; T.FIDX = {}; T.GID = {};
    H.teams.forEach(function (t) { T.TM[t.tri] = t; t.roster = t.roster || []; });
    var rated = H.teams.filter(function (t) { return t.r; });
    [['rank', 0], ['orank', 1], ['drank', 2]].forEach(function (k) { rated.slice().sort(function (a, b) { return b.r[k[1]] - a.r[k[1]]; }).forEach(function (t, i) { t[k[0]] = i + 1; }); });
    H.players.forEach(function (p) { T.P[p.id] = p; var w = fold(String(p.n || '').toLowerCase()).split(/[\s\-.']+/).filter(Boolean); p.ini = w.map(function (x) { return x.charAt(0); }).join(''); p.fn = w.join(' '); });
    H.teams.forEach(function (t) { t.roster.forEach(function (r) { if (r[8] === 0 && T.P[r[0]]) r[8] = T.P[r[0]].n; }); });
    if (H.gl) H.gl.rows.forEach(function (r) { T.GL[r[0]] = r; });
    (H.all || []).forEach(function (r) { T.ALL[r[0]] = r; });
    (H.finals || []).forEach(function (f) { T.LAST[f[1]] = f; T.LAST[f[2]] = f; T.FIDX[f[0] + f[1] + f[2]] = f; });
    (H.upcoming || []).forEach(function (g) { T.GID[g.id] = g; });
    (H.games || []).forEach(function (g) { T.GID[g.id] = g; });
    T.POOL = H.players.filter(function (p) { return p.poss >= 250; }).sort(function (a, b) { return T.net(b) - T.net(a); });
    T.POOL.forEach(function (p, i) { p.rank = i + 1; });
    T.LOGO = window.HOOPS_LOGOS || {};
  }
  /* a final from one team's side */
  T.result = function (f, tri) { var home = f[1] === tri, us = home ? f[3] : f[4], them = home ? f[4] : f[3]; return { won: us > them, us: us, them: them, opp: home ? f[2] : f[1], home: home, date: f[0] }; };
  /* last n finals for a team: {w, l, str:'WWLWL' (oldest first), games:[T.result…]} */
  T.form = function (tri, n) {
    n = n || 10;
    var gs = (H.finals || []).filter(function (f) { return f[1] === tri || f[2] === tri; }).slice().sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }).slice(-n).map(function (f) { return T.result(f, tri); });
    var w = gs.filter(function (g) { return g.won; }).length;
    return { w: w, l: gs.length - w, str: gs.map(function (g) { return g.won ? 'W' : 'L'; }).join(''), games: gs };
  };
  /* seed odds from the season sims: {n, p:[share per seed 1–15], top6, playin (7–10), out (11–15), mode, mean} */
  T.seedOdds = function (t) {
    if (typeof t === 'string') t = T.TM[t];
    var s = t && t.seeds; if (!s || !s.length) return null;
    var n = s.reduce(function (a, b) { return a + (b || 0); }, 0); if (!n) return null;
    var p = [], i, top6 = 0, pin = 0, mode = 1, mean = 0;
    for (i = 0; i < 15; i++) p.push((s[i] || 0) / n);
    for (i = 0; i < 15; i++) { if (i < 6) top6 += p[i]; else if (i < 10) pin += p[i]; if (p[i] > p[mode - 1]) mode = i + 1; mean += (i + 1) * p[i]; }
    return { n: n, p: p, top6: top6, playin: pin, out: Math.max(0, 1 - top6 - pin), mode: mode, mean: mean };
  };
  /* games still to play for one team, tip order, probability from tri's side (port of the Desk's teamGames) */
  T.teamGames = function (tri) {
    var out = [], seen = {}, after = H.meta.wl_thru || '';
    H.games.forEach(function (g) { if (g.date >= after && (g.home === tri || g.away === tri) && !T.FIDX[g.date + g.home + g.away]) { seen[g.id] = 1; out.push({ g: g, locked: true, p: g.p, m: g.m }); } });
    H.upcoming.forEach(function (g) { if ((g.home === tri || g.away === tri) && !seen[g.id] && g.date >= after) out.push({ g: g, locked: false, p: g.ip, m: g.im }); });
    out.sort(function (a, b) { return a.g.utc < b.g.utc ? -1 : a.g.utc > b.g.utc ? 1 : 0; });
    return out.map(function (x) { var home = x.g.home === tri; return { g: x.g, locked: x.locked, home: home, opp: home ? x.g.away : x.g.home, p: x.p == null ? null : home ? x.p : 1 - x.p, m: x.m == null ? null : home ? x.m : -x.m }; });
  };
  /* every game not yet final, locked forecast preferred, as {g, locked, p (home win), m (home margin)} in tip order */
  T.slate = function () {
    var out = [], seen = {}, after = H.meta.wl_thru || '';
    H.games.forEach(function (g) { if (g.date >= after && !T.FIDX[g.date + g.home + g.away]) { seen[g.id] = 1; out.push({ g: g, locked: true, p: g.p, m: g.m }); } });
    H.upcoming.forEach(function (g) { if (!seen[g.id] && g.date >= after) out.push({ g: g, locked: false, p: g.ip, m: g.im }); });
    return out.sort(function (a, b) { return a.g.utc < b.g.utc ? -1 : a.g.utc > b.g.utc ? 1 : 0; });
  };
  T.pname = function (id) { return T.P[id] ? T.P[id].n : T.ALL[id] ? T.ALL[id][1] : T.GL[id] ? T.GL[id][1] : (H.pre && H.pre.names[id]) || String(id); };

  /* ---------- script loading: everything goes through T.src (PUBLISH overrides it to fetch-and-decrypt) ----------
     T.src(path, rev) -> Promise; path is relative to the kit ('data/pd/c003.js'); rev, when set, is a cache-buster
     the core passes after a data refresh (an override may ignore it, but must then bypass HTTP caches itself). */
  T.src = function (path, rev) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = path + (rev ? (path.indexOf('?') < 0 ? '?' : '&') + 'v=' + encodeURIComponent(rev) : '');
      s.onload = function () { s.remove(); ok(); }; s.onerror = function () { s.remove(); no(new Error('load ' + path)); };
      document.head.appendChild(s);
    });
  };
  /* lazy chunk files: T.load('college.js') -> Promise; T.pd(id) / T.pre(id) -> Promise of decoded series (or null) */
  var LOADS = {}, PDR = {}, PRER = {}, PD = {}, PRE = {}, COL = null, REV = '';
  window.HOOPS_PD = function (k, obj) { Object.keys(obj).forEach(function (id) { PDR[id] = obj[id]; }); };
  window.HOOPS_PRE = function (k, obj) { Object.keys(obj).forEach(function (id) { PRER[id] = obj[id]; }); };
  window.HOOPS_COLLEGE = function (rows, teams) { COL = teams ? rows.map(function (r) { var x = r.slice(); x[2] = r[2] == null ? null : teams[r[2]]; return x; }) : rows; };
  T.rev = function () { return REV; };   // current cache-buster, for view-owned loaders (views/cbb.js)
  T.load = function (f) {
    return LOADS[f] || (LOADS[f] = T.src('data/' + f, REV).catch(function (e) { delete LOADS[f]; throw e; }));
  };
  function chunk(kind, id) { var n = H[kind].chunks, k = id % n; return kind + '/c' + ('00' + k).slice(-3) + '.js'; }
  /* {t:[day numbers since 2010-01-01], o, d, s (sd of net), tm:[team tri per day]} — net = o + d */
  T.pd = function (id) {
    if (!H.pd) return Promise.resolve(null);
    return T.load(chunk('pd', id)).then(function () {
      if (PD[id] || !PDR[id]) return PD[id] || null;
      var c = PDR[id], t = [], cum = function (a) { var v = 0; return unpack(a).map(function (x) { v += x; return v / 100; }); };
      c.R.forEach(function (r) { for (var i = 0; i < r[1]; i++) t.push(r[0] + i); });
      var tm = [], k = 0, i;
      for (i = 0; i < t.length; i++) { if (c.T && k + 1 < c.T.length && c.T[k + 1][0] <= i) k++; tm.push(c.T ? c.T[k][1] : null); }
      return (PD[id] = { t: t, o: cum(c.o), d: cum(c.d), s: cum(c.s), tm: tm });
    });
  };
  /* pre-NBA (college / G League / intl) curve: {t (day numbers), lg (league code per point), o, d, so, sd} */
  T.pre = function (id) {
    if (!H.pre || !H.pre.ids || H.pre.ids.indexOf(+id) < 0) return Promise.resolve(null);
    return T.load(chunk('pre', id)).then(function () {
      if (PRE[id] || !PRER[id]) return PRE[id] || null;
      var c = PRER[id], cum = function (a, sc) { var v = 0; return unpack(a).map(function (x) { v += x; return v / sc; }); }, t = cum(c.t, 1), lg = [], r = 0, i;
      for (i = 0; i < t.length; i++) { if (r + 1 < c.L.length && c.L[r + 1][0] <= i) r++; lg.push(c.L[r][1]); }
      return (PRE[id] = { t: t, lg: lg, o: cum(c.o, 10), d: cum(c.d, 10), so: cum(c.so, 10), sd: cum(c.sd, 10) });
    });
  };
  /* college board rows [espn id, name, school, poss, off, def, se_o, se_d] */
  T.college = function () { return H.col ? T.load('college.js').then(function () { return COL; }) : Promise.resolve(null); };

  /* ---------- since last visit: snapshots per build in localStorage 'ht.seen' ---------- */
  var SEEN_KEY = 'ht.seen', CUR = null, BASE = null;
  var FIELDS = { team: { k: 't', f: { net: 0, off: 1, def: 2, pw: 3, rank: 4, po: 5, pi: 6 } }, player: { k: 'p', f: { net: 0, off: 1, def: 2, rank: 3 } }, game: { k: 'g', f: { p: 0, m: 1 } } };
  function rd(v, n) { return v == null || isNaN(v) ? null : +(+v).toFixed(n); }
  function snapshot() {
    var s = { t: {}, p: {}, g: {} };
    H.teams.forEach(function (t) { if (!t.r) return; var so = T.seedOdds(t); s.t[t.tri] = [rd(t.r[0], 2), rd(t.r[1], 2), rd(t.r[2], 2), rd(t.pw, 2), t.rank, so ? rd(so.top6, 4) : null, so ? rd(so.top6 + so.playin, 4) : null]; });
    H.players.forEach(function (p) { s.p[p.id] = [rd(T.net(p), 2), rd(p.o, 2), rd(p.d, 2), p.rank || null]; });
    (H.upcoming || []).forEach(function (g) { s.g[g.id] = [rd(g.ip, 4), rd(g.im, 2)]; });
    (H.games || []).forEach(function (g) { s.g[g.id] = [rd(g.p, 4), rd(g.m, 2)]; });
    return s;
  }
  function rnd(key) { var x = 7, i; for (i = 0; i < key.length; i++) x = (x * 31 + key.charCodeAt(i)) | 0; x = Math.sin(x) * 10000; return x - Math.floor(x); }
  function jig(key, amp) { return rnd(key + 'z') < 0.25 ? 0 : (rnd(key) - 0.5) * 2 * amp; }
  function demoBase(c) {   // ?since=demo: a perturbed copy of the current snapshot, so delta marks can be seen without two builds
    var b = { t: {}, p: {}, g: {} }, k;
    for (k in c.t) { var t = c.t[k], dn = jig(k + 'n', 1.4), dpi = jig(k + 'pi', 0.1); b.t[k] = [t[0] - dn, t[1] - dn * 0.6, t[2] - dn * 0.4, t[3] == null ? null : t[3] - jig(k + 'w', 2.5), null, t[5] == null ? null : Math.max(0, Math.min(1, t[5] - dpi * 0.8)), t[6] == null ? null : Math.max(0, Math.min(1, t[6] - dpi))]; }
    Object.keys(b.t).sort(function (x, y) { return b.t[y][0] - b.t[x][0]; }).forEach(function (k2, i) { b.t[k2][4] = i + 1; });
    var pool = [];
    for (k in c.p) { var p = c.p[k], o = jig(k + 'o', 0.7), d = jig(k + 'd', 0.5); b.p[k] = [p[0] - o - d, p[1] - o, p[2] - d, null]; if (p[3]) pool.push(k); }
    pool.sort(function (x, y) { return b.p[y][0] - b.p[x][0]; }).forEach(function (k2, i) { b.p[k2][3] = i + 1; });
    for (k in c.g) { var g = c.g[k]; b.g[k] = [g[0] == null ? null : Math.max(0.01, Math.min(0.99, g[0] - jig(k + 'p', 0.06))), g[1] == null ? null : g[1] - jig(k + 'm', 1.8)]; }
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
  function dval(kind, id, field, snap) { var F = FIELDS[kind], r = F && snap && snap[F.k][id], i = F && F.f[field]; return r && i != null && r[i] != null ? r[i] : null; }
  /* T.delta('team'|'player'|'game', id, field) -> current minus the build you last saw, or null */
  T.delta = function (kind, id, field) {
    if (!BASE || !CUR) return null;
    var a = dval(kind, id, field, CUR), b = dval(kind, id, field, BASE.snap);
    return a == null || b == null ? null : +(a - b).toFixed(6);
  };
  /* T.dmark(kind, id, field, {n, pct, inv, eps}) -> '<span class="dl up|dn" data-tip="…">▲0.4</span>' or '' */
  T.dmark = function (kind, id, field, o) {
    o = o || {}; var d = T.delta(kind, id, field); if (d == null) return '';
    var pct = !!o.pct, inv = o.inv != null ? !!o.inv : field === 'rank', eps = o.eps != null ? o.eps : pct ? 0.005 : 0.05;
    if (Math.abs(d) < eps) return '';
    var n = o.n != null ? o.n : pct || field === 'rank' ? 0 : 1, mag = Math.abs(pct ? d * 100 : d).toFixed(n);
    if (+mag === 0) return '';
    var good = inv ? d < 0 : d > 0, b = dval(kind, id, field, BASE.snap), c = dval(kind, id, field, CUR);
    var f = function (v) { return pct ? (v * 100).toFixed(1) + '%' : field === 'rank' ? '#' + v : T.fx(v, n === 0 ? 0 : Math.max(1, n)); };
    return '<span class="dl ' + (good ? 'up' : 'dn') + '" data-tip="Since ' + T.esc(sinceLabel()) + ': ' + f(b) + ' → ' + f(c) + '">' + (good ? '▲' : '▼') + mag + '</span>';
  };

  /* ---------- html bits ---------- */
  T.color = function (tri) { var c = H.colors[tri]; return c ? c[2] || c[0] : '#888'; };
  /* logo variant for the theme: [0] = primary colours (light backgrounds, Paper), [1] = the dark-background version */
  T.lsrc = function (tri) { var l = T.LOGO[tri]; return !l ? '' : T.theme() === 'paper' ? l[0] || l[1] : l[1] || l[0]; };
  T.logo = function (tri, cls, alt) { var l = T.LOGO[tri]; return l ? '<img class="lg' + (cls ? ' ' + cls : '') + '" src="' + T.lsrc(tri) + '" alt="' + T.esc(alt == null ? tri : alt) + '">' : '<i class="lg"></i>'; };   // alt '' when the tricode is printed beside it
  T.tlink = function (tri, noCode) { return tri ? '<a class="tm" href="#/team/' + T.esc(tri) + '">' + T.logo(tri, '', noCode ? tri : '') + (noCode ? '' : T.esc(tri)) + '</a>' : '<span class="dim">' + DASH + '</span>'; };
  /* T.known(id): an NBA player (Desk, NBA history or stats/): his #/player page is the NBA page, which also carries his current
     G League games (views/player.js, 6 Dec). G League-only players get views/gl.js's page and college HPIDs views/cbb.js's
     (T.hasPage / T.phref / T.plink cover both). T.glOnly(id): G League board only.
     T.phref(id, tab) -> '#/player/…' or null */
  T.known = function (id) { var L = T.statsNow && T.statsNow(); return !!(id != null && (T.P[id] || (T.ALL && T.ALL[id]) || (L && (L.players[id] || (L.seasons && L.seasons[id]))))); };
  T.nba = T.known;
  T.glOnly = function (id) { return !!(id != null && T.GL && T.GL[id] && !T.known(id)); };
  /* HPIDs (PLAN_GL_COLLEGE.md D2): player URLs use the internal id in every league, '#/player/HP0RK0389KZ[/tab]'. Data stays
     keyed by NBA person ids; stats/id.js (loaded at boot) maps them: HS_ID = {n: {NBA/G League person id: HPID},
     a: {retired HPID: live HPID}}. T.hpid(id) -> HPID or null · T.isHP(s) · T.who(hpid) -> {hpid (live), nba: [person ids,
     NBA players first]} or null · T.purl(id, tab) -> the player URL (HPID, else the digits: ~3% of G League players have no
     HPID until the identity build is refreshed). */
  var IDN = {}, IDR = {}, IDA = {};
  T.idIndex = function (o) {
    IDN = (o && o.n) || {}; IDA = (o && o.a) || {}; IDR = {};
    Object.keys(IDN).forEach(function (k) { var h = IDN[k]; (IDR[h] = IDR[h] || []).push(k); });
  };
  T.hpid = function (id) { return id == null ? null : IDN[String(id)] || null; };
  T.isHP = function (s) { return /^HP[0-9A-Z]{9}$/i.test(String(s == null ? '' : s)); };
  T.who = function (h) {
    h = String(h == null ? '' : h).toUpperCase(); if (IDA[h]) h = IDA[h];
    var n = IDR[h]; if (!n) return null;
    return { hpid: h, nba: n.slice().sort(function (a, b) { return (T.known(b) ? 1 : 0) - (T.known(a) ? 1 : 0); }) };
  };
  T.purl = function (id, tab) { return '#/player/' + encodeURIComponent(String(T.hpid(id) || id)) + (tab ? '/' + tab : ''); };
  /* T.glp(id): a G League player the site has a page for (HS_GL board once loaded, else the Desk's G League list) */
  T.glp = function (id) { var G = T.statsGLNow && T.statsGLNow(); return !!(id != null && ((G && G.players[id]) || (T.GL && T.GL[id]))); };
  T.hasPage = function (id) { return T.known(id) || (T.GLPAGES && T.glp(id)); };
  T.phref = function (id, tab) { return T.hasPage(id) ? T.purl(id, tab) : null; };
  T.plink = function (id, name, tab) { return T.hasPage(id) ? '<a class="pl" href="' + T.purl(id, tab) + '">' + T.esc(name || T.pname(id)) + '</a>' : '<span class="pl">' + T.esc(name || T.pname(id)) + '</span>'; };
  /* T.glink(gid, html) -> link to a game page */
  T.glink = function (gid, html) { return '<a href="#/game/' + T.esc(gid) + '">' + html + '</a>'; };
  T.panel = function (o) {   // {title, code, right, body, cls, flush, style}
    return '<section class="pn ' + (o.cls || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '><header><h2>' + o.title + '</h2>' + (o.code ? '<span class="code">' + o.code + '</span>' : '') + '<span class="sp"></span>' + (o.right ? '<span class="r">' + o.right + '</span>' : '') + '</header><div class="pb' + (o.flush ? ' flush' : '') + '">' + (o.body || '') + '</div></section>';
  };
  T.head = function (title, code, sub, right) { return '<div class="vh"><h1>' + title + '</h1>' + (code ? '<span class="code">' + code + '</span>' : '') + (sub ? '<span class="sub">' + sub + '</span>' : '') + '<span class="sp"></span>' + (right || '') + '</div>'; };
  T.tabs = function (list, on, name) { return '<div class="tabs"' + (name ? ' data-tabs="' + name + '"' : '') + '>' + list.map(function (x, i) { var k = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<button type="button" data-n="' + (i + 1) + '" data-tab="' + T.esc(k) + '"' + (k === on ? ' class="on"' : '') + '>' + l + '</button>'; }).join('') + '</div>'; };
  T.seg = function (name, on, list) { return '<span class="seg" role="group" data-seg="' + name + '">' + list.map(function (x) { return '<button type="button" data-v="' + x[0] + '"' + (x[0] === on ? ' class="on"' : '') + ' aria-pressed="' + (x[0] === on) + '">' + x[1] + '</button>'; }).join('') + '</span>'; };
  T.dbar = function (v, max, w) { max = max || 1; var f = Math.min(1, Math.abs(v || 0) / max) * 50; return '<span class="db"' + (w ? ' style="width:' + w + 'px"' : '') + '><i class="' + (v >= 0 ? 'up' : 'dn') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f.toFixed(1) + '%"></i></span>'; };
  T.pbar = function (p, triA, triB) { return '<span class="pbar"><i style="flex:' + p.toFixed(3) + ';background:' + T.color(triA) + '"></i><i style="flex:' + (1 - p).toFixed(3) + ';background:' + T.color(triB) + '"></i></span>'; };
  T.spark = function (a, o) {   // o: {w,h,color,base (draw a baseline at this value), fill, lo, hi (a shared y-domain, so a column of sparks compares)}
    o = o || {}; var w = o.w || 70, h = o.h || 18; a = (a || []).filter(function (v) { return v != null; });
    if (a.length < 2) return '<svg class="sp" width="' + w + '" height="' + h + '"></svg>';
    var lo = o.lo != null ? o.lo : Math.min.apply(null, a.concat(o.base != null ? [o.base] : [])), hi = o.hi != null ? o.hi : Math.max.apply(null, a.concat(o.base != null ? [o.base] : [])), sp = hi - lo || 1;
    var X = function (i) { return (i / (a.length - 1) * (w - 2) + 1).toFixed(1); }, Y = function (v) { return (h - 1 - (Math.max(lo, Math.min(hi, v)) - lo) / sp * (h - 2)).toFixed(1); };
    var c = o.color || (a[a.length - 1] >= a[0] ? 'var(--up)' : 'var(--dn)'), d = a.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join('');
    return '<svg class="sp" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + (o.base != null ? '<line x1="0" x2="' + w + '" y1="' + Y(o.base) + '" y2="' + Y(o.base) + '" stroke="var(--ln2)" stroke-dasharray="1 2"/>' : '') +
      (o.fill ? '<path d="' + d + 'L' + X(a.length - 1) + ' ' + h + 'L1 ' + h + 'Z" fill="' + c + '" opacity=".12"/>' : '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.25"/><circle cx="' + X(a.length - 1) + '" cy="' + Y(a[a.length - 1]) + '" r="1.6" fill="' + c + '"/></svg>';
  };
  /* background wash for heat cells: v in [-max, max] (kept for ports; new code: UI.heat(v, [lo, mid, hi]) — continuous scale) */
  T.heat = function (v, max) { if (v == null) return ''; if (window.UI && UI.heat) return UI.heat(v, [-(max || 1), 0, max || 1]); var a = Math.min(1, Math.abs(v) / (max || 1)) * 38; return 'background:color-mix(in srgb, var(' + (v >= 0 ? '--up' : '--dn') + ') ' + a.toFixed(1) + '%, transparent)'; };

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
    var cols = ['var(--am)', 'var(--sky)', 'var(--vio)', 'var(--up)'];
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

  /* ---------- stats/ (export_stats.py): league file + per-player and per-game chunks, all through T.src ----------
     T.stats() -> Promise of window.HS_LEAGUE (or null if stats/league.js is missing)
     T.statsP(pid) -> Promise of {gl, sh, sh0} (or null); chunk stats/p/cNN.js, NN = pid % 32 (two digits)
     T.statsG(gid) -> Promise of the game record (or null); chunk stats/g/cNN.js, NN = parseInt(gid, 10) % 32
     T.statsNow() -> HS_LEAGUE if already loaded, else null (sync). Failed loads are retried on the next call. */
  var SL = null, SLP = null, SP = {}, SG = {}, SPL = {};
  window.HS_P = function (k, obj) { Object.keys(obj).forEach(function (id) { SP[id] = obj[id]; }); };
  window.HS_G = function (k, obj) { Object.keys(obj).forEach(function (id) { SG[id] = obj[id]; }); };
  function two(n) { return ('0' + n).slice(-2); }
  function stLoad(path) {
    return SPL[path] || (SPL[path] = T.src(path, REV).then(function () { return true; }, function () { delete SPL[path]; return false; }));
  }
  T.stats = function () {
    if (SL) return Promise.resolve(SL);
    return SLP || (SLP = stLoad('stats/league.js').then(function () { SLP = null; SL = window.HS_LEAGUE || null; if (SL) statsIndex(SL); try { staleNote(); } catch (e) { } return SL; }));
  };
  T.statsNow = function () { return SL; };
  T.statsP = function (pid) {
    pid = parseInt(pid, 10); if (isNaN(pid)) return Promise.resolve(null);
    if (SP[pid]) return Promise.resolve(SP[pid]);
    return stLoad('stats/p/c' + two(pid % 32) + '.js').then(function () { return SP[pid] || null; });
  };
  T.statsG = function (gid) {
    var n = parseInt(gid, 10); if (isNaN(n)) return Promise.resolve(null);
    if (SG[gid]) return Promise.resolve(SG[gid]);
    return stLoad('stats/g/c' + two(n % 32) + '.js').then(function () { return SG[gid] || SG[String(gid)] || null; });
  };
  /* round-2 data files (written by the data agents' scripts; either may be missing -> null):
     T.daily() -> Promise of window.HS_DAILY from stats/daily.js (gap-free daily team + player ratings, D1)
     T.odds()  -> Promise of window.HS_ODDS  from stats/odds.js  (playoff / conference / Finals / title odds, seeds, movement, D2/D3)
     T.dailyNow() / T.oddsNow() -> the object if already loaded, else null (sync). Schemas: stats/SCHEMA.md. */
  var XD = {}, XP = {};
  function extra(path, name) {
    if (XD[name] !== undefined) return Promise.resolve(XD[name]);
    if (XP[name]) return XP[name];
    var before = {}; Object.keys(window).forEach(function (k) { if (/^HS_/.test(k)) before[k] = window[k]; });
    return (XP[name] = stLoad(path).then(function (ok) {
      delete XP[name];
      var v = window[name];
      if (v == null && ok) Object.keys(window).forEach(function (k) { if (v == null && /^HS_/.test(k) && window[k] && before[k] !== window[k] && typeof window[k] === 'object' && !/^HS_(LEAGUE|P|G|DAILY|ODDS|GL|GLP|GLG|CAR|ID|IDC|CBB|CBBP|CBBGAMES|CBBT|CBBG|DRAFT)$/.test(k)) v = window[k]; });   // tolerate another HS_* name
      XD[name] = v || null; return XD[name];
    }));
  }
  /* G League (stats/gl/, export_gl.py; SCHEMA.md "gl/"), all lazy through T.src:
     T.statsGL() -> Promise of window.HS_GL (index: teams, players, seasons, schedule, transactions) or null · T.statsGLNow()
     T.statsGLP(pid) -> {gl, sh} or null (chunk stats/gl/p/cNN.js, NN = pid % 32, callback HS_GLP)
     T.statsGLG(gid) -> game record or null (chunk stats/gl/g/cNN.js, NN = Number(gid) % 32, callback HS_GLG)
     Career (stats/career/, export_career.py; SCHEMA.md "career/"): T.career(hpid) -> Promise of {meta, p: person or null}
     (chunk stats/career/cNN.js, NN = index of the HPID's second-to-last character in the base-32 alphabet, callback HS_CAR) */
  var GLX = null, GLXP = null, GLPL = {}, GLGM = {}, CARP = {}, CARM = null;
  window.HS_GLP = function (k, obj) { Object.keys(obj).forEach(function (id) { GLPL[id] = obj[id]; }); };
  window.HS_GLG = function (k, obj) { Object.keys(obj).forEach(function (id) { GLGM[id] = obj[id]; }); };
  window.HS_CAR = function (k, obj) { if (obj.meta) CARM = obj.meta; Object.keys(obj.p || {}).forEach(function (h) { CARP[h] = obj.p[h]; }); };
  T.statsGL = function () {
    if (GLX) return Promise.resolve(GLX);
    return GLXP || (GLXP = stLoad('stats/gl/index.js').then(function () { GLXP = null; GLX = window.HS_GL || null; if (GLX) glIndex(GLX); return GLX; }));
  };
  T.statsGLNow = function () { return GLX; };
  function glIndex(G) {   // abbr -> team id, and each team's tid on the record (views look teams up by abbr from the URL)
    /* the export carries a few historical parent tricodes (LIN NJN, VAL PHO, LTN NOH, 6 Dec): map them to today's NBA codes */
    var OLD = { NJN: 'BKN', PHO: 'PHX', NOH: 'NOP', NOK: 'NOP', SEA: 'OKC', CHH: 'CHA', VAN: 'MEM', GOS: 'GSW', SAN: 'SAS', UTH: 'UTA', NYN: 'NYK', BRK: 'BKN' };
    G.byA = {}; Object.keys(G.teams).forEach(function (tid) { var t = G.teams[tid]; t.tid = tid; G.byA[t.a] = tid; t.par = (t.par || []).map(function (x) { return OLD[x] || x; }); });
    Object.keys(G.players).forEach(function (pid) { G.players[pid].id = pid; });
  }
  T.statsGLP = function (pid) {
    pid = parseInt(pid, 10); if (isNaN(pid)) return Promise.resolve(null);
    if (GLPL[pid]) return Promise.resolve(GLPL[pid]);
    return stLoad('stats/gl/p/c' + two(pid % 32) + '.js').then(function () { return GLPL[pid] || null; });
  };
  T.statsGLG = function (gid) {
    var n = Number(gid); if (!gid || isNaN(n)) return Promise.resolve(null);
    if (GLGM[gid]) return Promise.resolve(GLGM[gid]);
    return stLoad('stats/gl/g/c' + two(n % 32) + '.js').then(function () { return GLGM[gid] || GLGM[String(gid)] || null; });
  };
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  T.career = function (h) {
    h = String(h || '').toUpperCase(); var k = h.length > 2 ? B32.indexOf(h.charAt(h.length - 2)) : -1;
    if (k < 0) return Promise.resolve({ meta: CARM, p: null });
    if (CARP[h]) return Promise.resolve({ meta: CARM, p: CARP[h] });
    return stLoad('stats/career/c' + two(k) + '.js').then(function () { return { meta: CARM, p: CARP[h] || null }; });
  };
  T.daily = function () { return extra('stats/daily.js', 'HS_DAILY'); };
  T.odds = function () { return extra('stats/odds.js', 'HS_ODDS'); };
  T.dailyNow = function () { return XD.HS_DAILY || null; };
  T.oddsNow = function () { return XD.HS_ODDS || null; };

  /* game id for a final or a scheduled game: T.gidFor('2026-12-03', 'MIA', 'WAS') -> '0022600330' or null.
     Uses the Desk's games/upcoming and, once T.stats() has loaded, every final in HS_LEAGUE.games. */
  var GKEY = {};
  function gindex() { GKEY = {}; (H.games || []).concat(H.upcoming || []).forEach(function (g) { GKEY[g.date + g.home + g.away] = g.id; }); if (SL) statsIndex(SL); }
  function statsIndex(L) { var g = L.games || {}; Object.keys(g).forEach(function (id) { var r = g[id]; GKEY[r[0] + r[1] + r[2]] = id; }); }
  T.gidFor = function (date, home, away) { return GKEY[date + home + away] || null; };

  /* ---------- theme: 'terminal' | 'paper' on <html data-theme>, localStorage 'hd.theme' (set pre-paint at the top) ---------- */
  T.theme = function () { return document.documentElement.getAttribute('data-theme') || 'terminal'; };
  T.setTheme = function (t) {
    t = t === 'paper' ? 'paper' : 'terminal';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('hd.theme', t); } catch (e) { }
    var b = document.getElementById('theme'); if (b) { var sp = b.querySelector('span'); if (sp) sp.textContent = t === 'paper' ? 'Paper' : 'Terminal'; themeName(b); }
    swapLogos(t);
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  };
  function themeName(b) { var n = 'Theme: ' + (T.theme() === 'paper' ? 'Paper' : 'Terminal') + '. Switch to ' + (T.theme() === 'paper' ? 'Terminal' : 'Paper'); b.setAttribute('aria-label', n); b.setAttribute('title', n); }
  function swapLogos(t) {   // re-point every rendered logo (img + svg image) at the variant for the new theme
    var to = {}, k = t === 'paper' ? 0 : 1;
    Object.keys(T.LOGO).forEach(function (tri) { var l = T.LOGO[tri]; if (l[0] && l[1]) to[l[1 - k]] = l[k]; });
    document.querySelectorAll('img[src^="data:"], image[href^="data:"]').forEach(function (el) {
      var a = el.tagName.toLowerCase() === 'img' ? 'src' : 'href', v = el.getAttribute(a);
      if (to[v]) el.setAttribute(a, to[v]);
    });
  }

  /* ---------- routes ----------
     '#/' today · '#/standings' · '#/teams' · '#/team/DAL[/tab]' · '#/players' · '#/player/<id>[/tab]' · '#/leaders' ·
     '#/games[/YYYY-MM-DD]' · '#/game/<gid>[/tab]' · '#/screener[/expr]' · '#/compare/<id>/<id>[/<id>]' · '#/kit' (hidden).
     Old terminal routes ('#PLYR-123', '#/TEAM/DAL', '#GAME-…', '#SCRN-NBA-expr', '#WS-…') redirect. */
  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  T.parse = function (h) {
    h = String(h == null ? location.hash : h).replace(/^#/, '').replace(/^\//, '').split('?')[0];
    var raw = h.split('/').filter(function (x) { return x !== ''; });
    return { code: raw.length ? dec(raw[0]).toLowerCase() : 'today', args: raw.slice(1).map(dec) };
  };
  T.route = function () { return T.parse(location.hash); };
  /* T.href('player', [123, 'shooting']) -> '#/player/123/shooting'; T.href('today') -> '#/' */
  T.href = function (code, args) {
    var a = (args || []).filter(function (x) { return x != null && x !== ''; });
    /* players and compare: person ids become HPIDs (the player's first arg, every compare arg) */
    var hp = function (x) { return /^\d+$/.test(String(x)) && T.hpid(x) || x; };
    if (code === 'player' && a.length) a[0] = hp(a[0]);
    else if (code === 'compare') a = a.map(hp);
    a = a.map(function (x) { return encodeURIComponent(String(x)); });
    return code === 'today' && !a.length ? '#/' : '#/' + [code].concat(a).join('/');
  };
  T.go = function (code) { location.hash = T.href(code, Array.prototype.slice.call(arguments, 1)); };
  function legacy(h) {
    h = String(h || '').replace(/^#/, '');
    if (/^\/?leaders(\/|$)/i.test(h)) return '#/players/leaders';   // P10: Leaders folded into Players
    var slash = h.charAt(0) === '/', s = slash ? h.slice(1) : h, m = /^([A-Z]{2,5})(?=$|[-/])/.exec(s);
    if (!m) return null;
    var raw = s.split(slash ? '/' : '-').filter(Boolean).slice(1).map(dec), c = m[1];
    if (c === 'PLYR') { var ids = raw.filter(function (x) { return /^\d+$/.test(x); }); return ids.length > 1 ? T.href('compare', ids.slice(0, 3)) : ids.length ? T.href('player', ids) : '#/players'; }
    if (c === 'TEAM') return raw[0] ? T.href('team', [raw[0].toUpperCase()]) : '#/teams';
    if (c === 'GAME') return raw[0] && /^\d{6,}$/.test(raw[0]) ? T.href('game', [raw[0]]) : '#/games';
    if (c === 'STND') return '#/standings';
    if (c === 'SCRN') { var ex = raw.filter(function (x) { return !/^(NBA|GL|COL)$/.test(x); }).join(' '); return T.href('screener', ex ? [ex] : []); }
    return '#/';
  }
  T.legacy = legacy;

  /* ---------- page header: T.page({...}) -> html ----------
     {crumbs: [['Players', '#/players'], '<player name>'] (a leading 'NBA' -> '#/' is added), title, sub (html), lead (html left
      of the title, e.g. UI.face(id, 96) or UI.crest(tri, 72)), nums (the hero line under the title: UI.inums items, G2 — use
      instead of a stat-tile row), wash (team tri: a light team-colour wash behind the header), right (html at the far right),
      tabs: [['overview', 'Overview'], …], tab (current key), base ('#/player/123': tab k links to base + '/' + k, the first
      tab to base itself)} */
  /* league switch (round 3): the crumb root is a small menu of leagues. Only the NBA is live; G League and College are listed
     as 'soon' (FUTURE_GL_COLLEGE.md / PLAN_GL_COLLEGE.md): when one ships, give it an href and drop soon, and pages in that
     league pass T.page({league: 'gl'}) so their crumbs start at it. Nothing in the top nav has to move. */
  /* Leagues drive the crumb-root switch and the top nav: each entry's `nav` is its list of [code, label, href?] (round 3:
     G League / College add theirs when their pages ship; PLAN_GL_COLLEGE.md). T.navFor(k) -> that league's nav, else NBA's. */
  T.LEAGUES = [{ k: 'nba', l: 'NBA', href: '#/', nav: [['today', 'Today', '#/'], ['standings', 'Standings'], ['teams', 'Teams'], ['players', 'Players'], ['games', 'Games'], ['screener', 'Screener'], ['compare', 'Compare']] },
    { k: 'gl', l: 'G League', href: '#/gl', nav: [['gl', 'Today', '#/gl'], ['gl/standings', 'Standings', '#/gl/standings'], ['gl/teams', 'Teams', '#/gl/teams'], ['gl/players', 'Players', '#/gl/players'], ['gl/games', 'Games', '#/gl/games']] },
    { k: 'cbb', l: 'College', href: '#/cbb', nav: [['cbb', 'Today', '#/cbb'], ['cbb/rankings', 'Rankings', '#/cbb/rankings'], ['cbb/conf', 'Conferences', '#/cbb/conf'], ['cbb/players', 'Players', '#/cbb/players'], ['cbb/draft', 'Prospects', '#/cbb/draft'], ['cbb/games', 'Games', '#/cbb/games']] }];
  T.glLive = function () { var g = T.LEAGUES.filter(function (l) { return l.k === 'gl'; })[0]; return !!(g && g.href && !g.soon); };
  T.navFor = function (k) { var x = T.LEAGUES.filter(function (l) { return l.k === k && l.nav; })[0] || T.LEAGUES[0]; return x.nav; };
  T.leagueSwitch = function (cur) {
    var L = T.LEAGUES, c = L.filter(function (x) { return x.k === cur; })[0] || L[0];
    return '<details class="lgsw"><summary aria-label="League: ' + T.esc(c.l) + ' (switch league)">' + T.esc(c.l) + '</summary><div class="lgm">' + L.map(function (x) {
      if (x.k === c.k) return '<a href="' + T.esc(x.href || '#/') + '" aria-current="true">' + T.esc(x.l) + '</a>';
      if (x.soon || !x.href) return '<span aria-disabled="true" title="coming soon">' + T.esc(x.l) + '<em>soon</em></span>';
      return '<a href="' + T.esc(x.href) + '">' + T.esc(x.l) + '</a>';
    }).join('') + '</div></details>';
  };
  T.page = function (o) {
    /* crumbs start at the league switch; a top-level page (no parent link before its own name) shows the switch alone, since
       the lit nav item and the h1 already say where you are */
    var cr = (o.crumbs || []).slice(), top = !cr.slice(0, -1).some(Array.isArray);
    if (top) cr = [];
    var crumbs = '<nav class="crumbs" aria-label="Breadcrumb">' + [T.leagueSwitch(o.league || 'nba')].concat(cr.map(function (c, i) { var last = i === cr.length - 1; if (Array.isArray(c) && !last) return '<a href="' + T.esc(c[1]) + '">' + T.esc(c[0]) + '</a>'; return '<span' + (last ? ' aria-current="page"' : '') + '>' + T.esc(Array.isArray(c) ? c[0] : c) + '</span>'; })).join('<i aria-hidden="true">›</i>') + '</nav>';
    var tabs = '', nums = (o.nums && o.nums.length && window.UI ? UI.inums(o.nums, { size: 'lg' }) : '') + (o.nums2 && o.nums2.length && window.UI ? UI.inums(o.nums2, { size: 'sh' }) : '');   // nums2: a quieter second line (round 3: player shooting)
    if (o.tabs && o.tabs.length) {
      /* a tab [key, label, href?, off] with off truthy renders disabled (e.g. a player with no games this season) */
      tabs = '<nav class="ptabs" aria-label="Sections">' + o.tabs.map(function (t, i) {
        var k = Array.isArray(t) ? t[0] : t, l = Array.isArray(t) ? t[1] : t, href = t[2] || (i === 0 ? o.base : o.base + '/' + encodeURIComponent(k));
        if (Array.isArray(t) && t[3] && k !== o.tab) return '<span class="off" aria-disabled="true" data-tab="' + T.esc(k) + '"' + (typeof t[3] === 'string' ? ' data-tip="' + T.esc(t[3]) + '"' : '') + '>' + l + '</span>';
        return '<a href="' + T.esc(href) + '" data-tab="' + T.esc(k) + '"' + (k === o.tab ? ' class="on" aria-current="page"' : '') + '>' + l + '</a>';
      }).join('') + '</nav>';
    }
    var wash = o.wash && T.TM[o.wash] ? ' wash" style="--tc:' + T.color(o.wash) : o.tc ? ' wash" style="--tc:' + T.esc(o.tc) : '';   // tc: any colour (college teams, views/cbb.js)
    return '<header class="ph' + wash + '">' + crumbs + '<div class="phr"><div class="phl">' + (o.lead || '') + '<div style="min-width:0"><h1>' + (o.title || '') + '</h1>' + (o.sub ? '<div class="sub">' + o.sub + '</div>' : '') + nums + '</div></div>' + (o.right ? '<div class="phx">' + o.right + '</div>' : '') + '</div>' + tabs + '</header>';
  };
  /* T.tab(args[i], tabs) -> the tab key in the URL if it is one of tabs, else the first tab's key */
  T.tab = function (v, tabs) { var ks = tabs.map(function (t) { return Array.isArray(t) ? t[0] : t; }); return ks.indexOf(v) >= 0 ? v : ks[0]; };

  /* ---------- views ----------
     T.view('player', {title: 'Player', nav: 'players' (top-nav item to light), render(root, args, ctx) -> cleanup fn?})
     ctx: {root, route: {code, args}, go(hash), replace(hash) (rewrite the URL without re-rendering), title(text)} */
  var VIEWS = {}, ORDER = [], main, cleanup = null, LAST = null;
  T.view = function (code, def) { code = String(code).toLowerCase(); def.code = code; if (!VIEWS[code]) ORDER.push(code); VIEWS[code] = def; };
  T.views = function () { return ORDER.map(function (c) { return VIEWS[c]; }); };
  T.active = function (root) { return !!(root && root.isConnected); };
  var NAV = T.navFor('nba');   // Leaders lives in Players (P10); per-league lists live on T.LEAGUES
  T.NAV = NAV;
  /* the top nav shows the current league's items (T.navFor): views name their league with def.league ('gl', or fn(args)) and
     their lit item with def.nav (a code, or fn(args)); a view that learns its league late (a G League-only player) calls
     T.setNav(league, code) */
  var NAVK = null;
  function drawNav(k) {
    var el = document.getElementById('nav'); if (!el || NAVK === k) return;
    NAVK = k; if (STRIPK !== k) { STRIPK = k; strip(); }
    el.setAttribute('aria-label', (T.LEAGUES.filter(function (l) { return l.k === k; })[0] || T.LEAGUES[0]).l + ' pages');
    el.innerHTML = T.navFor(k).map(function (n) { return '<a href="' + (n[2] || '#/' + n[0]) + '" data-code="' + n[0] + '">' + n[1] + '</a>'; }).join('');
  }
  T.setNav = function (k, code) { drawNav(k || 'nba'); setNav(code); };
  function setNav(code) {
    var cur = null;
    document.querySelectorAll('#nav a').forEach(function (a) { var on = a.dataset.code === code; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'page'); cur = a; } else a.removeAttribute('aria-current'); });
    var nav = document.getElementById('nav');
    if (cur && nav && nav.scrollWidth > nav.clientWidth + 2) { var l = cur.offsetLeft - nav.offsetLeft, r = l + cur.offsetWidth; if (l < nav.scrollLeft || r > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = Math.max(0, l - 24); }
    if (window.UI && UI.edges) UI.edges(nav);
  }
  T.pageName = function (code, args) {
    args = args || [];
    if (code === 'team') return T.TM[args[0]] ? T.TM[args[0]].city + ' ' + T.TM[args[0]].name : args[0] || '';
    if (code === 'player' || code === 'compare') return args.map(function (a) { var w = T.isHP(a) && T.who(a); return w ? w.nba[0] : a; }).filter(function (a) { return /^\d+$/.test(a); }).map(T.pname).join(' · ');
    if (code === 'game' && T.GID[args[0]]) { var g = T.GID[args[0]]; return g.away + ' @ ' + g.home; }
    /* sub-pages name themselves first, so browser tabs and history entries tell them apart: 'Rankings · College' */
    var sub = SUBN[code] && SUBN[code][args[0] === 'players' && args[1] === 'leaders' ? 'players/leaders' : args[0]];
    if (sub) return sub + ' · ' + (code === 'cbb' ? 'College' : code === 'gl' ? 'G League' : code === 'standings' ? 'Standings' : 'Players');
    if (code === 'leaders') return 'Leaders · Players';
    return '';
  };
  var SUBN = {
    cbb: { rankings: 'Rankings', draft: 'Prospects', players: 'Players', games: 'Games', conf: 'Conferences' },
    gl: { standings: 'Standings', teams: 'Teams', players: 'Players', 'players/leaders': 'Leaders', games: 'Games' },
    players: { leaders: 'Leaders', shotmaking: 'Shotmaking' },
    standings: { league: 'League', division: 'Divisions' }
  };
  /* the open tab of a player or team page, for the document title: '<Player> · Game log' (the first tab adds nothing) */
  var TABN = { log: 'Game log', shooting: 'Shooting', rating: 'Rating', tracking: 'Tracking', quality: 'Shot quality', career: 'Career', roster: 'Roster', projections: 'Projections', schedule: 'Schedule', stats: 'Player stats' };
  T.tabName = function (code, args) { return (code === 'player' || code === 'team') && args && args[1] && TABN[String(args[1]).toLowerCase()] || ''; };
  function titled(s, r) { var tn = T.tabName(r.code, r.args); return s + (tn && s && String(s).indexOf(' · ' + tn) < 0 ? ' · ' + tn : '') + ' · Hoops Terminal'; }
  /* HPID routing: '#/player/<digits>' and '#/compare/<digits>/…' move to the HPID URL (tab kept) when one exists; a retired
     HPID moves to the live one; an HPID resolves to its NBA / G League person id, which is what views receive in args.
     Returns {r (route with resolved args), url (replacement hash or null), lost (an HPID nobody holds)}. */
  function resolve(r) {
    var out = { r: { code: r.code, args: r.args.slice() }, url: null, lost: false }, a = out.r.args, moved = false;
    function one(x) {
      if (/^\d+$/.test(x)) { var h = T.hpid(x), w = h && T.who(h); if (h) moved = true; return { id: w ? w.nba[0] : x, url: h || x }; }
      if (T.isHP(x)) { var w2 = T.who(x); if (!w2) return (T.intlPlayer || T.cbbPlayer) ? { id: String(x).toUpperCase(), url: x, cbb: true } : { id: null, url: x }; if (w2.hpid !== x) moved = true; return { id: w2.nba[0], url: w2.hpid }; }
      return { id: x, url: x };
    }
    if (r.code === 'player' && a.length) {
      var o = one(a[0]); if (o.id == null) { out.lost = true; return out; } if (o.cbb) out.cbb = true;   // college-only HPID (views/cbb.js)
      a[0] = o.id; if (moved) out.url = T.href('player', [o.url].concat(r.args.slice(1)));
    } else if (r.code === 'compare' && a.length) {
      var us = [];
      out.r.args = a.map(function (x) { var o2 = one(x); us.push(o2.url); return o2.id == null ? x : o2.id; });
      if (moved) out.url = '#/' + ['compare'].concat(us.map(encodeURIComponent)).join('/');
    }
    return out;
  }
  T.resolve = resolve;
  function render(keep) {
    var lg = legacy(location.hash);
    if (lg) { try { history.replaceState(history.state, '', lg); } catch (e) { location.hash = lg; return; } }
    var rs = resolve(T.route());
    if (rs.url && rs.url !== location.hash) { try { history.replaceState(history.state, '', rs.url); } catch (e) { } }
    var r = rs.r, v = VIEWS[r.code], sy = window.scrollY;
    /* scroll memory: the page being left keeps its scroll position under its history entry; coming back restores it */
    var back = null, hk;
    if (!keep) { if (HK != null) { SCR[HK] = sy; scrSave(); } hk = histKey(); if (hk !== HK && SCR[hk] != null) back = SCR[hk]; HK = hk; }
    restoreStop();
    if (typeof cleanup === 'function') try { cleanup(); } catch (e) { }
    cleanup = null; T.tip(null); closeRes();
    if (window.UI && UI.gc) UI.gc();
    main.className = 'v-' + (v ? v.code : 'none');
    main.innerHTML = '<div class="page' + (keep ? '' : ' fadein') + '"></div>';
    var root = main.firstChild, ctx = {
      root: root, route: r,
      go: function (h) { location.hash = h; },
      replace: function (h) { if (root.isConnected) try { history.replaceState(history.state, '', h); } catch (e) { } },
      title: function (s) { document.title = titled(s, r); },
      nav: function (k, c) { ctx.navSet = true; T.setNav(k, c); }   // league + lit item, for a view that learns them late
    };
    document.title = v ? titled(T.pageName(r.code, r.args) || v.title || r.code, r) : 'Not found · Hoops Terminal';
    if (!v) root.innerHTML = T.page({ crumbs: ['Not found'], title: 'Page not found' }) + '<div class="empty"><b>No page at ' + T.esc(location.hash || '#/') + '</b>Try the search box, or go <a class="am" href="#/">Today</a>.</div>';
    else if (r.code === 'player' && rs.cbb) { try { cleanup = (T.intlPlayer || T.cbbPlayer)(root, r.args[0], r.args[1], ctx) || null; } catch (e) { root.innerHTML = '<div class="empty"><b>This page failed</b>' + T.esc(e.message) + '</div>'; console.error(e); } }
    else if (r.code === 'player' && (rs.lost ? notFound(r.args[0], root) : unsupported(r.args[0], root, r, ctx))) { }
    else try { cleanup = v.render(root, r.args, ctx) || null; }
    catch (e) { root.innerHTML = '<div class="empty"><b>This page failed</b>' + T.esc(e.message) + '</div>'; console.error(e); }
    var nk = v && (typeof v.league === 'function' ? v.league(r.args) : v.league) || 'nba';
    if (!ctx.navSet) { drawNav(nk); setNav(v ? (typeof v.nav === 'function' ? v.nav(r.args) : v.nav) || v.code : ''); }
    /* scroll: back / forward returns to where the reader was; same page + other tab keeps the reader near the tabs; a new
       page starts at the top; refresh keeps place */
    var same = LAST && LAST.code === r.code && LAST.args[0] === r.args[0] && r.code !== 'today';
    if (keep) window.scrollTo(0, sy);
    else if (back != null) restoreTo(back);
    else if (same) { var tb = root.querySelector('.ptabs'), y = tb ? tb.getBoundingClientRect().top + window.scrollY - document.getElementById('top').offsetHeight - 70 : 0; window.scrollTo(0, Math.max(0, Math.min(sy, y))); }
    else window.scrollTo(0, 0);
    tabInView(root); setTimeout(function () { tabInView(root); }, 400);   // (views that draw their header after data loads)
    if (!keep && LAST) focusPage(root, same, 0);   // not on the first render: Tab should still reach the skip link first
    LAST = r; selIdx = -1;
  }
  /* ---------- scroll memory (back / forward) ----------
     Each history entry has a key: navigation.currentEntry.key where the Navigation API exists, else a counter kept in
     history.state.hk. render() stores the leaving page's scrollY under its key; a key seen before means a back / forward
     move, and the saved position is restored once the view has grown tall enough (views fill in after their data loads).
     The map lives in sessionStorage so a reload and a return from another site keep their place too. */
  var SCR = {}, HK = null, HKN = 0, HKS = Date.now().toString(36), RST = null;
  try { SCR = JSON.parse(sessionStorage.getItem('hd.scroll') || '{}') || {}; } catch (e) { SCR = {}; }
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { }
  function histKey() {
    try { if (window.navigation && navigation.currentEntry && navigation.currentEntry.key) return 'n' + navigation.currentEntry.key; } catch (e) { }
    try {
      var st = history.state;
      if (!st || typeof st !== 'object' || !st.hk) { st = { hk: HKS + '.' + (++HKN) }; history.replaceState(st, '', location.href); }
      return 's' + st.hk;
    } catch (e2) { return null; }
  }
  function scrSave() {
    try { var ks = Object.keys(SCR); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(function (k) { delete SCR[k]; }); sessionStorage.setItem('hd.scroll', JSON.stringify(SCR)); } catch (e) { }
  }
  /* a tab row that scrolls sideways (phone) opens with the active tab in view */
  function tabInView(root) {
    var on = root.isConnected && root.querySelector('.ptabs a.on'), p = on && on.parentNode;
    if (!p || p.scrollWidth <= p.clientWidth + 2) return;
    var l = on.getBoundingClientRect().left - p.getBoundingClientRect().left + p.scrollLeft, r = l + on.offsetWidth;
    if (l < p.scrollLeft || r > p.scrollLeft + p.clientWidth - 30) p.scrollLeft = Math.max(0, l - 24);
    if (window.UI && UI.edges) UI.edges(p);
  }
  function restoreStop() { if (RST) { clearInterval(RST.t); ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.removeEventListener(ev, restoreStop, true); }); RST = null; } }
  function restoreTo(y) {
    restoreStop();
    var t0 = Date.now(), okAt = 0;
    function tick() {
      var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight), to = Math.min(y, max);
      if (Math.abs(window.scrollY - to) > 1) window.scrollTo(0, to);
      if (max >= y) { if (!okAt) okAt = Date.now(); } else okAt = 0;
      if ((okAt && Date.now() - okAt > 500 && !main.querySelector('.skel')) || Date.now() - t0 > 4000) restoreStop();   // settled, or give up
    }
    RST = { t: setInterval(tick, 50) };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, restoreStop, true); });   // the reader takes over
    tick();
  }
  window.addEventListener('pagehide', function () { if (HK != null) { SCR[HK] = window.scrollY; scrSave(); } });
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
  T.focusPage = function () { var h = main && main.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } };
  function rerenderAll() { render(true); }
  /* G League-only (only when views/gl.js failed to load), college and unknown player ids get a polite page from the shell. Before deciding, a
     player not in the Desk waits once for stats/league.js (it may hold him). Returns true when it rendered the page. */
  var statsTried = false, glTried = false;
  function unsupported(id, root, r, ctx) {
    if (id == null || T.P[id] || T.ALL[id]) return false;
    var needS = !statsTried && !T.statsNow(), needG = !glTried && T.GLPAGES && !T.statsGLNow();
    if (needS || needG) {   // a player not in the Desk: wait once for stats/league.js (and the G League board, which may hold him)
      root.innerHTML = '<div class="skel" style="margin-top:40px"></div>';
      Promise.all([needS ? T.stats().catch(function () { }) : null, needG ? T.statsGL().catch(function () { }) : null]).then(function () { if (needS) statsTried = true; if (needG) glTried = true; if (root.isConnected) render(true); });
      return true;
    }
    if (T.known(id) || (T.GLPAGES && T.glp(id))) return false;
    var gl = T.GL[id], nm = gl ? gl[1] : null;
    if (!gl) { var hp = T.hpid(id); if (hp && T.cbbPlayer && ctx) { cleanup = T.cbbPlayer(root, hp, r.args[1], ctx) || null; return true; } return notFound(id, root); }   // a college player whose NBA / G League id has no page
    document.title = nm + ' · Hoops Terminal';
    root.innerHTML = T.page({ crumbs: [['Players', '#/players'], nm], title: T.esc(nm), lead: window.UI ? UI.face({ n: nm }, 64) : '' }) +
      '<div class="nsup"><p class="sxhl">His G League page could not load.</p>' +
      '<p class="note">' + T.esc(nm) + ' plays for the ' + T.esc(gl[2] || 'G League') + '. The G League pages (views/gl.js) did not load; reload the page.' +
      ' Try the search box, the <a class="am" href="#/players">players list</a> or <a class="am" href="#/">Today</a>.</p></div>';
    return true;
  }
  /* an id no player holds (unknown digits, an HPID outside stats/id.js, any other string): the polite not-found page */
  function notFound(id, root) {
    document.title = 'Player not found · Hoops Terminal';
    root.innerHTML = T.page({ crumbs: [['Players', '#/players'], 'Not found'], title: 'Player not found', lead: window.UI ? UI.face(null, 64) : '' }) +
      '<div class="nsup"><p class="sxhl">There is no player with this id.</p><p class="note">The link may be out of date.' +
      ' Try the search box, the <a class="am" href="#/players">players list</a> or <a class="am" href="#/">Today</a>.</p></div>';
    return true;
  }
  T.rerender = rerenderAll;
  T.notFound = notFound;

  /* ---------- search: fuzzy players (current + historical), teams and pages; '/' and ⌘K ----------
     extras: 'jokic vs tatum' -> compare; 'screen net>3' or an expression with > < = -> screener. */
  var q, res, hits = [], hi = 0;
  function fz(name, s) {   // lower = better; null = no match
    if (!s) return null;
    if (name === s) return 0;
    if (name.indexOf(s) === 0) return 1;
    if ((' ' + name).indexOf(' ' + s) >= 0) return 2;
    var i = name.indexOf(s); if (i >= 0) return 3 + i / 100;
    var j = 0, gaps = 0, last = -1, k;
    for (k = 0; k < name.length && j < s.length; k++) if (name.charAt(k) === s.charAt(j)) { if (last >= 0 && k > last + 1) gaps++; last = k; j++; }
    return j === s.length && s.length >= 3 && gaps <= 3 ? 6 + gaps : null;
  }
  /* every query word starts a different word of the name, in any order ('james lebron', 'gilgeous shai') */
  function anyOrder(name, qt) {
    var w = name.split(' '), used = {};
    return qt.every(function (t) { for (var i = 0; i < w.length; i++) if (!used[i] && w[i].indexOf(t) === 0) { used[i] = 1; return true; } return false; });
  }
  /* teams: the query is matched word by word against tricode + city + name + nicknames, so 'okc thunder', 'mavs' and
     'san antonio' all land. Score 0 = an exact name (tricode, nickname, city, name, or every word exact); 1 = word starts;
     3 = inside a word; 5 = a typo (letters in order). null = no match. */
  var TALIAS = { ATL: 'atl', BOS: 'celts', BKN: 'bk brk', CHA: 'cho', CLE: 'cavs', DAL: 'mavs', DEN: 'nugs', GSW: 'dubs gs', LAC: 'clips la', LAL: 'la', MEM: 'grizz', MIN: 'wolves twolves', NOP: 'pels nola nor', NYK: 'ny nyc', PHI: 'sixers philly', PHX: 'pho', POR: 'blazers', SAS: 'sa', TOR: 'raps', UTA: 'uta', WAS: 'wiz wsh' };
  function norm(x) { return fold(String(x).toLowerCase()).replace(/[.']/g, '').replace(/[\s\-]+/g, ' ').trim(); }
  function teamScore(t, l) {
    if (!t._sx) {
      var city = norm(t.city), name = norm(t.name), al = (TALIAS[t.tri] || '').split(' ').filter(Boolean), tri = t.tri.toLowerCase(), keys = {};
      [tri, city, name, city + ' ' + name].concat(al).forEach(function (k) { keys[k] = 1; });
      t._sx = { keys: keys, toks: [tri].concat(city.split(' '), name.split(' '), al) };
    }
    if (t._sx.keys[l]) return 0;
    var qt = l.split(' '), worst = 0, allx = qt.length > 1, hay = t._sx.toks;
    for (var i = 0; i < qt.length; i++) {
      var q1 = qt[i], b = null;
      for (var j = 0; j < hay.length; j++) {
        var h = hay[j], x = h === q1 ? 0 : h.indexOf(q1) === 0 ? 1 : q1.length >= 3 && h.indexOf(q1) > 0 ? 3 : q1.length >= 5 && h.charAt(0) === q1.charAt(0) && fz(h, q1) != null ? 5 : null;
        if (x != null && (b == null || x < b)) b = x;
      }
      if (b == null) return null;
      if (b > 0) allx = false;
      if (b > worst) worst = b;
    }
    return allx ? 0 : Math.max(1, worst);
  }
  /* sub-pages that are not views of their own: [label, href, section, other words, league gate] */
  var SUBP = [['Leaders', '#/players/leaders', 'Players', 'leaderboards'], ['Shotmaking', '#/players/shotmaking', 'Players', 'shot making'], ['Shot quality', '#/players/shotmaking', 'Players', 'shot quality'],
    ['G League standings', '#/gl/standings', 'G League', '', 'gl'], ['G League teams', '#/gl/teams', 'G League', '', 'gl'], ['G League players', '#/gl/players', 'G League', '', 'gl'], ['G League leaders', '#/gl/players/leaders', 'G League', '', 'gl'], ['G League games', '#/gl/games', 'G League', '', 'gl'],
    ['College rankings', '#/cbb/rankings', 'College', 'rankings ncaa', 'cbb'], ['Conferences', '#/cbb/conf', 'College', 'college conferences', 'cbb'], ['College players', '#/cbb/players', 'College', '', 'cbb'], ['Prospects', '#/cbb/draft', 'College', 'draft board college prospects', 'cbb'], ['College games', '#/cbb/games', 'College', '', 'cbb']];
  function pageScore(label, alt, l) {
    var a = fz(label.toLowerCase(), l), b = alt ? fz(alt, l) : null, sc = a == null ? b : b == null ? a : Math.min(a, b + 0.2);
    if (sc == null && l.indexOf(' ') > 0 && anyOrder(label.toLowerCase() + ' ' + (alt || ''), l.split(' '))) sc = 2.5;
    return sc;
  }
  function bestPlayer(s) { var r = searchPlayers(s, 1); return r.length ? r[0].id : null; }
  function searchPlayers(s, n) {
    var l = fold(String(s).toLowerCase()).replace(/[.']/g, '').trim(), out = [];
    if (!l) return out;
    if (/^\d{4,}$/.test(l)) return T.P[l] || T.ALL[l] ? [{ id: +l, s: 0 }] : [];
    if (T.isHP(l)) { var w = T.who(l); return w && T.known(w.nba[0]) ? [{ id: +w.nba[0], s: 0 }] : []; }
    var qt = l.split(/[\s\-]+/).filter(Boolean);
    H.players.forEach(function (p) {
      var sc = fz(p.fn, l); if (p.ini === l && l.length >= 2) sc = Math.min(sc == null ? 9 : sc, 1.5);
      var last = p.fn.split(' ').slice(-1)[0]; if (sc == null) { var s2 = fz(last, l); if (s2 != null && s2 < 4) sc = s2 + 0.5; }
      if (sc == null && qt.length > 1 && anyOrder(p.fn, qt)) sc = 2.2;   // 'james lebron'
      if (sc != null) out.push({ id: p.id, s: sc - Math.min(p.poss || 0, 3000) / 2500, cur: true });
    });
    if (out.length < (n || 8) && l.length >= 3) Object.keys(T.ALL).forEach(function (id) { if (T.P[id]) return; var fn = fold(T.ALL[id][1].toLowerCase()), sc = fz(fn, l); if (sc == null && qt.length > 1 && anyOrder(fn.replace(/[.']/g, '').replace(/-/g, ' '), qt)) sc = 2.2; if (sc != null && sc < 4) out.push({ id: +id, s: sc + 2 }); });
    return out.sort(function (a, b) { return a.s - b.s; }).slice(0, n || 8);
  }
  T.searchPlayers = function (s, n) { return searchPlayers(s, n).map(function (x) { return x.id; }); };
  function search(s) {
    var raw = String(s || '').trim(), l = fold(raw.toLowerCase()), out = [];
    var pages = T.views().filter(function (v) { return !v.hidden; });
    if (!l) return pages.filter(function (v) { return NAV.some(function (n) { return n[0] === v.code; }); }).map(function (v) { return { g: 'Pages', t: T.esc(v.title || v.code), d: '', h: T.href(v.code), ic: '<span class="mono mu">›</span>' }; });
    var vs = raw.split(/\s+(?:vs\.?|v|cmp|and|,)\s+|\s*,\s*/i);
    if (vs.length >= 2) { var ids = vs.map(bestPlayer).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 3); if (ids.length >= 2) out.push({ g: 'Compare', t: ids.map(function (id) { return T.esc(T.pname(id)); }).join(' <span class="mu">vs</span> '), d: 'compare', h: T.href('compare', ids), ic: '<span class="mono am">⇄</span>' }); }
    if (/^screen\b/i.test(raw) || /[<>=]/.test(raw)) { var ex = raw.replace(/^screen(er)?\s*/i, ''); out.push({ g: 'Screener', t: 'Screen players where <b>' + T.esc(ex || '…') + '</b>', d: 'screener', h: T.href('screener', ex ? [ex] : []), ic: '<span class="mono am">≡</span>' }); }
    var nl = norm(raw), top = [], topAt = out.length, pg = [], seenP = {};
    pages.forEach(function (v) { var sc = fz(String(v.title || v.code).toLowerCase(), l); if (sc != null && sc < 4) pg.push({ g: 'Pages', t: T.esc(v.title || v.code), d: '', h: T.href(v.code), s: sc, ic: '<span class="mono mu">›</span>' }); });
    SUBP.forEach(function (x) {
      if ((x[4] === 'gl' && !T.glLive()) || (x[4] === 'cbb' && !(T.cbbLive && T.cbbLive()))) return;
      var sc = pageScore(x[0], x[3], nl); if (sc != null && sc < 4) pg.push({ g: 'Pages', t: T.esc(x[0]), d: x[2], h: x[1], s: sc + 0.1, ic: '<span class="mono mu">›</span>' });
    });
    pg.sort(function (a, b) { return a.s - b.s; }).forEach(function (x) { if (seenP[x.h] || out.length - topAt >= 5) return; seenP[x.h] = 1; out.push(x); });
    var tm = [];
    H.teams.forEach(function (t) { var sc = nl ? teamScore(t, nl) : null; if (sc != null && sc < 6) tm.push({ t: t, s: sc }); });
    tm.sort(function (a, b) { return a.s - b.s; });
    var hard = tm.filter(function (x) { return x.s < 4; }); if (hard.length) tm = hard;   // typo matches only when nothing better
    tm.slice(0, 4).forEach(function (x, i) {
      var t = x.t, hit = { g: 'Teams', t: T.esc(t.city + ' ' + t.name), d: t.w + '–' + t.l + (t.r ? ' · net ' + T.sg(t.r[0], 1) : ''), h: T.href('team', [t.tri]), ic: T.logo(t.tri), s: x.s };
      if (i === 0 && x.s === 0 && !(tm[1] && tm[1].s === 0)) { hit.g = 'Top hit'; top.push(hit); } else out.push(hit);   // the one exact team leads the list
    });
    searchPlayers(raw, 10).forEach(function (x) {
      var p = T.P[x.id], a = T.ALL[x.id];
      out.push({ g: 'Players', t: T.esc(T.pname(x.id)) + (p && p.t ? ' ' + T.logo(p.t, 'rl') : ''), d: p ? (p.t || 'free agent') + (p.bk || p.pos ? ' · ' + (p.bk || p.pos) : '') : a ? a[2] + '–' + a[3] + ' · former' : '', h: T.href('player', [x.id]), ic: window.UI ? UI.face(x.id, 28) : '' });
    });
    glSearch(l, out);
    var c0 = out.length;
    if (T.cbbSearch) T.cbbSearch(l, out, fz, fold);   // College group (views/cbb.js), once its index is loaded
    /* a school named exactly ('duke', 'duke blue devils') leads the list too, above fuzzy player matches */
    var CBX = T.statsCBBNow && T.statsCBBNow();
    if (CBX && CBX.teams) for (var ci = c0; ci < out.length; ci++) {
      var mm = /^#\/cbb\/team\/([^\/]+)/.exec(out[ci].h || ''), ct = mm && CBX.teams[dec(mm[1])];
      if (ct && (norm(ct.n) === nl || norm(ct.full) === nl)) { var ch = out.splice(ci, 1)[0]; ch.g = 'Top hit'; top.push(ch); break; }
    }
    if (top.length) Array.prototype.splice.apply(out, [topAt, 0].concat(top));
    return out.slice(0, 30);
  }
  /* G League group (once the G League is live): teams and G League-only players (NBA players are already listed above) */
  function glSearch(l, out) {
    var G = T.glLive() && T.statsGLNow(); if (!G || l.length < 2) return;
    var tm = [], pl = [];
    Object.keys(G.teams).forEach(function (tid) {
      var t = G.teams[tid], sc = t.a.toLowerCase() === l ? 0 : fz(fold(t.n.toLowerCase()), l);
      if (sc != null && sc < 4) tm.push({ t: t, s: sc });
    });
    tm.sort(function (a, b) { return a.s - b.s; }).slice(0, 3).forEach(function (x) { var t = x.t, gp = t.par && t.par[0]; out.push({ g: 'G League', t: T.esc(t.n), d: t.w + '–' + t.l + (gp ? ' · ' + gp + ' affiliate' : ''), h: '#/gl/team/' + encodeURIComponent(t.a), ic: T.LOGO['gl:' + t.a] ? T.logo('gl:' + t.a, '', '') : gp ? T.logo(gp, '', '') : '<span class="mono mu">G</span>' }); });   // own logo once views/gl.js loaded stats/gl_logos.js
    Object.keys(G.players).forEach(function (pid) {
      if (T.known(pid)) return;
      var p = G.players[pid]; if (p._fn == null) p._fn = fold(String(p.n || '').toLowerCase()).replace(/[.']/g, '');
      var sc = fz(p._fn, l); if (sc == null) { var s2 = fz(p._fn.split(' ').slice(-1)[0], l); if (s2 != null && s2 < 4) sc = s2 + 0.5; }
      if (sc != null && sc < 4) pl.push({ id: pid, p: p, s: sc - Math.min(p.tot ? p.tot[2] : 0, 400) / 400 });
    });
    pl.sort(function (a, b) { return a.s - b.s; }).slice(0, 6).forEach(function (x) {
      var t = G.teams[x.p.t], gp = t && t.par && t.par[0];
      out.push({ g: 'G League', t: T.esc(x.p.n), d: (t ? t.a : 'G League') + (x.p.tot && x.p.tot[0] ? ' · ' + x.p.tot[0] + ' GP' : ''), h: T.purl(x.id), ic: window.UI ? UI.face({ id: x.id, n: x.p.n, t: t && T.LOGO['gl:' + t.a] ? 'gl:' + t.a : gp }, 28, { league: 'gl', col: T.glCol && t ? T.glCol(t) : null }) : '' });
    });
  }
  T.search = search;
  var glAsked = false, cbbAsked = false;
  function showRes() {
    if (!glAsked && T.glLive() && !T.statsGLNow() && q.value.trim().length >= 2) { glAsked = true; T.statsGL().then(function (G) { if (G && res && !res.hidden) showRes(); }, function () { }); }   // lazy: first real search loads the board
    if (!cbbAsked && T.statsCBB && T.cbbLive && T.cbbLive() && !T.statsCBBNow() && q.value.trim().length >= 3) { cbbAsked = true; T.statsCBB().then(function (B) { if (B && res && !res.hidden) showRes(); }, function () { }); }   // lazy: College index on the first 3-letter search
    hits = search(q.value); hi = 0;
    var g = null, html = '';
    hits.forEach(function (h, i) { if (h.g !== g) { g = h.g; html += '<div class="rg" role="presentation">' + g + '</div>'; } html += '<a href="' + T.esc(h.h) + '" data-i="' + i + '" id="hit-' + i + '" role="option" aria-selected="' + (i === hi) + '"' + (i === hi ? ' class="on"' : '') + '><span class="ri">' + (h.ic || '') + '</span><span class="t">' + h.t + '</span><span class="d">' + T.esc(h.d || '') + '</span></a>'; });
    res.innerHTML = html || '<div class="none" role="presentation">No match for “' + T.esc(q.value) + '”. Try a name (jokic, SGA), a team (DAL, Celtics), a page, or “jokic vs tatum”.</div>';
    res.hidden = false; q.setAttribute('aria-expanded', 'true');
    if (hits.length) q.setAttribute('aria-activedescendant', 'hit-' + hi); else q.removeAttribute('aria-activedescendant');
  }
  function moveRes(d) { if (!hits.length) return; hi = (hi + d + hits.length) % hits.length; res.querySelectorAll('a').forEach(function (a) { var on = +a.dataset.i === hi; a.classList.toggle('on', on); a.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) a.scrollIntoView({ block: 'nearest' }); }); q.setAttribute('aria-activedescendant', 'hit-' + hi); }
  function closeRes() { if (res) res.hidden = true; if (q) { q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); } }
  function runHit(h) { if (!h) return; q.value = ''; closeRes(); q.blur(); location.hash = h.h; }
  T.focusSearch = function () { q.focus(); q.select(); showRes(); };

  /* ---------- keys: / ⌘K search · j k rows · ↵ open · [ ] back / forward · 1–9 tabs · Esc ---------- */
  var selIdx = -1;
  function rows() { return Array.prototype.slice.call(main.querySelectorAll('[data-href]')).filter(function (r) { return r.offsetParent; }); }
  function sel(d) {
    var rs = rows(); if (!rs.length) return;
    rs.forEach(function (r) { r.classList.remove('sel'); });
    selIdx = Math.max(0, Math.min(rs.length - 1, (selIdx < 0 ? (d > 0 ? -1 : rs.length) : selIdx) + d));
    rs[selIdx].classList.add('sel'); rs[selIdx].scrollIntoView({ block: 'nearest' });
  }
  function keys(e) {
    var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); T.focusSearch(); return; }
    if (e.target === q) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveRes(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveRes(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); runHit(hits[hi]); }
      else if (e.key === 'Escape') { q.value = ''; closeRes(); q.blur(); }
      return;
    }
    if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.key === 'Escape') document.querySelectorAll('details.lgsw[open]').forEach(function (d) { d.open = false; });
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-href]:not(a)') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); location.hash = e.target.getAttribute('data-href'); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); T.focusSearch(); return; }
    if (e.key === 'j') { e.preventDefault(); sel(1); return; }
    if (e.key === 'k') { e.preventDefault(); sel(-1); return; }
    if (e.key === 'Enter' && selIdx >= 0) { var r = rows()[selIdx]; if (r) location.hash = r.dataset.href; return; }
    if (e.key === '[') { history.back(); return; }
    if (e.key === ']') { history.forward(); return; }
    if (e.key === 'Escape') { rows().forEach(function (x) { x.classList.remove('sel'); }); selIdx = -1; return; }
    if (/^[1-9]$/.test(e.key)) { var b = main.querySelectorAll('.ptabs a, .tabs button')[+e.key - 1]; if (b) b.click(); }
  }
  /* rows with data-href navigate on click (links, buttons and inputs inside them keep their own behaviour) */
  function clicks(e) {
    if (e.defaultPrevented || e.button) return;
    var r = e.target.closest('[data-href]');
    if (r && !e.target.closest('a,button,input,select,textarea,label')) { if (e.metaKey || e.ctrlKey) window.open(r.dataset.href); else location.hash = r.dataset.href; }
  }

  /* ---------- scores strip: last results day + next slate day, every cell links ----------
     day labels link to that day's scoreboard, 'All games ›' ends the row; ‹ › scroll it when it overflows (round 3) */
  /* round 7 (7 Dec): the strip follows the league. T.stripSrc[k]() -> Promise of {label, tip, all, days: [{k: 'Final' | 'Next',
     d, href, g: [{href, h, a, hs, as, x, hl, al}]}]} (h/a printed codes, hl/al logo html); the NBA builds its own row below. */
  var STRIPK = 'nba', STRIPN = 0; T.stripSrc = {};
  function cell(h, a, hs, as, x, hl, al) {
    var done = hs != null, hw = done && hs > as;
    return '<span class="lg2">' + (al != null ? al : T.logo(a, '', '')) + '</span><span class="' + (done && !hw ? 'w' : '') + '">' + T.esc(a) + '</span><span class="n' + (done && !hw ? ' w' : '') + '">' + (done ? as : '') + '</span>' +
      '<span>' + (hl != null ? hl : T.logo(h, '', '')) + '</span><span class="' + (hw ? 'w' : '') + '">' + T.esc(h) + '</span><span class="n' + (hw ? ' w' : '') + '">' + (done ? hs : '') + '</span>' + (x ? '<span></span><span class="x">' + x + '</span>' : '');
  }
  function stripDraw(el, lab, tip, html, all) {
    el.innerHTML = '<span class="slg" data-tip="' + T.esc(tip) + '">' + T.esc(lab) + '</span><div class="ss">' + html + '<a class="sall" href="' + all + '">All games ›</a></div><span class="sarw"><button type="button" class="sarr" data-d="-1" aria-label="Earlier games">‹</button><button type="button" class="sarr" data-d="1" aria-label="Later games">›</button></span>';
    var ss = el.querySelector('.ss'); ss.addEventListener('scroll', stripEdges, { passive: true });
    stripEdges();
  }
  function strip() {
    var el = document.getElementById('strip'); if (!el) return;
    var n = ++STRIPN, src = STRIPK !== 'nba' && T.stripSrc[STRIPK];
    if (src) {
      var st = document.getElementById('stale'); if (st) st.remove();   // the Desk-ahead note is about NBA box scores
      Promise.resolve(src()).then(function (m) {
        if (n !== STRIPN || !m) return;
        stripDraw(el, m.label, m.tip, (m.days || []).map(function (d) {
          return '<a class="sl" href="' + d.href + '">' + d.k + '<b>' + T.esc(T.day(d.d)) + '</b></a>' + d.g.map(function (g) { return '<a class="sg" href="' + g.href + '">' + cell(g.h, g.a, g.hs, g.as, g.x, g.hl, g.al) + '</a>'; }).join('');
        }).join(''), m.all);
      }, function () { });
      return;
    }
    if (!H) return;
    var fin = H.finals || [], last = fin.length ? fin[fin.length - 1][0] : null, html = '';
    if (last) {
      html += '<a class="sl" href="' + T.href('games', [last]) + '">Final<b>' + T.esc(T.day(last)) + '</b></a>';
      fin.filter(function (f) { return f[0] === last; }).forEach(function (f) { var id = T.gidFor(f[0], f[1], f[2]); html += '<a class="sg" href="' + (id ? T.href('game', [id]) : T.href('games', [f[0]])) + '">' + cell(f[1], f[2], f[3], f[4]) + '</a>'; });
    }
    var sl = T.slate(), nd = sl.length ? sl[0].g.date : null;
    if (nd) {
      html += '<a class="sl" href="' + T.href('games', [nd]) + '">Next<b>' + T.esc(T.day(nd)) + '</b></a>';
      sl.filter(function (x) { return x.g.date === nd; }).forEach(function (x) { html += '<a class="sg" href="' + T.href('game', [x.g.id]) + '">' + cell(x.g.home, x.g.away, null, null, T.tipET(x.g.utc) + (x.m != null ? ' · ' + T.esc(T.vegas.line(x.g.home, x.g.away, x.m)) : '')) + '</a>'; });
    }
    stripDraw(el, 'NBA', 'NBA scores: last results day and next slate', html, '#/games');
    staleNote();
  }
  function stripEdges() {
    var el = document.getElementById('strip'), ss = el && el.querySelector('.ss'); if (!ss || !window.UI || !UI.edges) return;
    var e = UI.edges(ss), b = el.querySelectorAll('.sarr');
    el.classList.toggle('ovf', e.more);
    if (b.length === 2) { b[0].disabled = e.start; b[1].disabled = e.end; }
  }
  T.strip = strip;
  /* the Desk's finals can run a day ahead of the stats layer (box scores): T.deskAhead() -> {through, deskLast} then, else
     null. One quiet line under the strip says so; it goes away when the stats catch up. */
  T.deskAhead = function () {
    var L = T.statsNow(), th = L && L.meta && L.meta.through, last = null;
    (H && H.finals || []).forEach(function (f) { if (last == null || f[0] > last) last = f[0]; });
    return th && last && String(last).slice(0, 10) > String(th).slice(0, 10) ? { through: th, deskLast: last } : null;
  };
  function staleNote() {
    var st = document.getElementById('strip'); if (!st || !H) return;
    var a = T.deskAhead(), el = document.getElementById('stale');
    if (!a) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'stale'; el.setAttribute('role', 'note'); st.insertAdjacentElement('afterend', el); }
    el.textContent = 'Box scores through ' + T.day(a.through) + '; ' + T.day(a.deskLast) + ' finals are score only';
  }
  T.staleNote = staleNote;
  function fmeta() {
    var m = H.meta;
    var bt = m.built ? T.day(m.built) + (T.tipET(m.built) ? ' ' + T.tipET(m.built) + ' ET' : '') : '';
    document.getElementById('fmeta').innerHTML = (T.SINCE ? '<span class="sincek" data-tip="▲▼ marks compare with ' + T.esc(sinceLabel()) + '">Δ since ' + (T.SINCE.demo ? 'demo' : T.esc(T.day(T.SINCE.seen))) + '</span>' : '') +
      '<span>Data thru ' + T.esc(T.day(m.asof)) + (m.wl_thru && m.wl_thru !== m.asof ? ' · results thru ' + T.esc(T.day(m.wl_thru)) : '') + '</span>' + (bt ? '<span>Updated ' + T.esc(bt) + '</span>' : '');
    var a = document.getElementById('asof'); if (a) a.innerHTML = 'DATA AS OF<b>' + T.esc(T.day(m.asof)) + '</b>';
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
  /* reload data.js in place (and drop cached stats/ chunks), re-init, re-render the page on the same route */
  T.reloadData = function (stamp) {
    var old = window.HOOPS, rev = 'r' + (stamp ? rnd(stamp).toString(36).slice(2, 10) : Date.now().toString(36));
    window.HOOPS = null;
    return T.src('data/data.js', rev).then(function () {
      if (!window.HOOPS || !window.HOOPS.teams) throw new Error('data.js did not define HOOPS');
      REV = rev; LOADS = {}; PDR = {}; PRER = {}; PD = {}; PRE = {}; COL = null;
      SL = null; SLP = null; SP = {}; SG = {}; SPL = {}; window.HS_LEAGUE = null; XD = {}; XP = {}; window.HS_DAILY = null; window.HS_ODDS = null;
      GLX = null; GLXP = null; GLPL = {}; GLGM = {}; CARP = {}; CARM = null; window.HS_GL = null; if (T.cbbReset) T.cbbReset();
      init(window.HOOPS); gindex(); since(); strip(); fmeta(); rerenderAll();
      T.toast('<b>Data updated</b> · built ' + T.esc((T.meta.built || '').replace('T', ' ')));
    }).catch(function (e) { if (!window.HOOPS) window.HOOPS = old; T.toast('Data refresh failed · ' + T.esc(e.message), 'dn'); throw e; });
  };

  /* ---------- boot ---------- */
  T.boot = function () {
    main = document.getElementById('main'); q = document.getElementById('q'); res = document.getElementById('res'); tipEl = document.getElementById('tip');
    var need = [];
    if (!window.HOOPS) { main.innerHTML = '<div class="skel" style="margin-top:40px"></div>'; need.push(T.src('data/data.js')); }
    if (!window.HOOPS_LOGOS) need.push(T.src('data/logos.js').catch(function () { }));
    if (!window.HS_ID) need.push(T.src('stats/id.js').catch(function () { }));   // HPID map (player URLs); without it links keep person ids
    if (!window.HS_FACES) need.push(T.src('stats/faces.js').catch(function () { }));   // headshot sources by HPID (export_faces.py); without it NBA ids keep cdn.nba.com only
    return Promise.all(need).then(start, function (e) { main.innerHTML = '<div class="empty"><b>Data failed to load</b>' + T.esc(e.message) + '</div>'; });
  };
  function start() {
    init(window.HOOPS); gindex(); T.idIndex(window.HS_ID);
    drawNav('nba');
    var tb = document.getElementById('theme');
    tb.innerHTML = '<i aria-hidden="true"></i><span>' + (T.theme() === 'paper' ? 'Paper' : 'Terminal') + '</span>'; themeName(tb);
    tb.addEventListener('click', function () { T.setTheme(T.theme() === 'paper' ? 'terminal' : 'paper'); });
    var vb = document.getElementById('vegas');
    if (vb) { vb.innerHTML = '<i aria-hidden="true"></i><span>Odds</span>'; vb.classList.toggle('on', T.vegas.on()); vb.setAttribute('aria-pressed', T.vegas.on() ? 'true' : 'false'); vb.addEventListener('click', function () { T.vegas.set(!T.vegas.on()); }); }
    since(); fmeta();
    q.addEventListener('input', showRes);
    q.addEventListener('focus', showRes);
    q.addEventListener('blur', function () { setTimeout(closeRes, 150); });
    res.addEventListener('mousedown', function (e) { var a = e.target.closest('a'); if (a) { e.preventDefault(); runHit(hits[+a.dataset.i]); } });
    document.addEventListener('keydown', keys);
    if (window.matchMedia && matchMedia('(max-width: 760px)').matches) q.placeholder = 'Search';
    /* skip link: jump past the top bar and the scores strip to the page heading */
    var sk = document.querySelector('.skip'); if (sk) sk.addEventListener('click', function () { T.focusPage(); });
    /* strip arrows */
    var stp = document.getElementById('strip');
    if (stp) stp.addEventListener('click', function (e) { var b = e.target.closest('.sarr'); if (!b) return; var ss = stp.querySelector('.ss'); if (ss) ss.scrollBy({ left: +b.dataset.d * ss.clientWidth * 0.8, behavior: 'smooth' }); });
    window.addEventListener('resize', function () { clearTimeout(T._srz); T._srz = setTimeout(stripEdges, 150); });
    /* the league menu closes on an outside click */
    document.addEventListener('click', function (e) { document.querySelectorAll('details.lgsw[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; }); });
    /* tips for keyboard and touch: focus shows an element's tip; a tap on a tip that is not a link shows it until the next tap */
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
    main.addEventListener('click', clicks);
    window.addEventListener('hashchange', function () { render(); });
    strip(); render();
    T.stats().then(function (L) { if (L) strip(); });   // finals get game links once HS_LEAGUE.games is known
    getStamp().then(function (t) { if (STAMP == null) STAMP = t; }, function () { });
    setInterval(T.checkData, 5 * 60e3);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - lastCheck > 30e3) T.checkData(); });
  }
})();
