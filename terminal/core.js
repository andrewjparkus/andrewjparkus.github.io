/* Hoops Terminal core: data, formatting, router + split workspace, command line, keys, since-last-visit deltas,
   data refresh, chart primitive. Views register with T.view(CODE, {name, desc, render(root, args, ctx)}) in views/*.js.
   Data comes from the Hoops Desk kit export (data/ = ../hoops-site/publish), read-only. CONTRACT.md is the API. */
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
  T.dayY = function (d) { if (!d) return DASH; var x = new Date(d.slice(0, 10) + 'T12:00:00Z'); return x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  T.tipET = function (utc) { if (!utc) return ''; try { return new Date(utc).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase(); } catch (e) { return ''; } };
  T.dayN = function (n) { return new Date(Date.UTC(2010, 0, 1) + n * 864e5).toISOString().slice(0, 10); };   // daily-series day number -> ISO date
  T.ordinal = function (n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  T.MINUS = MINUS; T.DASH = DASH;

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
  T.logo = function (tri, cls) { var l = T.LOGO[tri]; return l ? '<img class="lg' + (cls ? ' ' + cls : '') + '" src="' + (l[1] || l[0]) + '" alt="' + T.esc(tri) + '">' : '<i class="lg"></i>'; };
  T.tlink = function (tri, noCode) { return tri ? '<a class="tm" href="#/TEAM/' + T.esc(tri) + '">' + T.logo(tri) + (noCode ? '' : T.esc(tri)) + '</a>' : '<span class="dim">' + DASH + '</span>'; };
  T.plink = function (id, name) { return '<a href="#/PLYR/' + id + '">' + T.esc(name || T.pname(id)) + '</a>'; };
  T.panel = function (o) {   // {title, code, right, body, cls, flush, style}
    return '<section class="pn ' + (o.cls || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '><header><h2>' + o.title + '</h2>' + (o.code ? '<span class="code">' + o.code + '</span>' : '') + '<span class="sp"></span>' + (o.right ? '<span class="r">' + o.right + '</span>' : '') + '</header><div class="pb' + (o.flush ? ' flush' : '') + '">' + (o.body || '') + '</div></section>';
  };
  T.head = function (title, code, sub, right) { return '<div class="vh"><h1>' + title + '</h1>' + (code ? '<span class="code">' + code + '</span>' : '') + (sub ? '<span class="sub">' + sub + '</span>' : '') + '<span class="sp"></span>' + (right || '') + '</div>'; };
  T.tabs = function (list, on, name) { return '<div class="tabs"' + (name ? ' data-tabs="' + name + '"' : '') + '>' + list.map(function (x, i) { var k = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<button type="button" data-n="' + (i + 1) + '" data-tab="' + T.esc(k) + '"' + (k === on ? ' class="on"' : '') + '>' + l + '</button>'; }).join('') + '</div>'; };
  T.seg = function (name, on, list) { return '<span class="seg" data-seg="' + name + '">' + list.map(function (x) { return '<button type="button" data-v="' + x[0] + '"' + (x[0] === on ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span>'; };
  T.dbar = function (v, max, w) { max = max || 1; var f = Math.min(1, Math.abs(v || 0) / max) * 50; return '<span class="db"' + (w ? ' style="width:' + w + 'px"' : '') + '><i class="' + (v >= 0 ? 'up' : 'dn') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f.toFixed(1) + '%"></i></span>'; };
  T.pbar = function (p, triA, triB) { return '<span class="pbar"><i style="flex:' + p.toFixed(3) + ';background:' + T.color(triA) + '"></i><i style="flex:' + (1 - p).toFixed(3) + ';background:' + T.color(triB) + '"></i></span>'; };
  T.spark = function (a, o) {   // o: {w,h,color,base (draw a baseline at this value), fill}
    o = o || {}; var w = o.w || 70, h = o.h || 18; a = (a || []).filter(function (v) { return v != null; });
    if (a.length < 2) return '<svg class="sp" width="' + w + '" height="' + h + '"></svg>';
    var lo = Math.min.apply(null, a.concat(o.base != null ? [o.base] : [])), hi = Math.max.apply(null, a.concat(o.base != null ? [o.base] : [])), sp = hi - lo || 1;
    var X = function (i) { return (i / (a.length - 1) * (w - 2) + 1).toFixed(1); }, Y = function (v) { return (h - 1 - (v - lo) / sp * (h - 2)).toFixed(1); };
    var c = o.color || (a[a.length - 1] >= a[0] ? 'var(--up)' : 'var(--dn)'), d = a.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join('');
    return '<svg class="sp" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + (o.base != null ? '<line x1="0" x2="' + w + '" y1="' + Y(o.base) + '" y2="' + Y(o.base) + '" stroke="var(--ln2)" stroke-dasharray="1 2"/>' : '') +
      (o.fill ? '<path d="' + d + 'L' + X(a.length - 1) + ' ' + h + 'L1 ' + h + 'Z" fill="' + c + '" opacity=".12"/>' : '') + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.25"/><circle cx="' + X(a.length - 1) + '" cy="' + Y(a[a.length - 1]) + '" r="1.6" fill="' + c + '"/></svg>';
  };
  /* background wash for heat cells: v in [-max, max] */
  T.heat = function (v, max) { if (v == null) return ''; var a = Math.min(1, Math.abs(v) / (max || 1)) * 0.38; return 'background:' + (v >= 0 ? 'rgba(62,207,142,' : 'rgba(255,93,93,') + a.toFixed(3) + ')'; };

  /* hover tip: any element with data-tip="text" shows it */
  var tipEl;
  T.tip = function (html, x, y) { if (!tipEl) return; if (html == null) { tipEl.hidden = true; return; } tipEl.innerHTML = html; tipEl.hidden = false; var r = tipEl.getBoundingClientRect(); tipEl.style.left = Math.min(x + 14, innerWidth - r.width - 8) + 'px'; tipEl.style.top = Math.min(y + 14, innerHeight - r.height - 8) + 'px'; };

  /* ---------- chart: T.chart(el, opts) ----------
     opts.series: [{name, x:[], y:[], lo?:[], hi?:[], color?, w?, area?, dash?, bg?}]  (x numeric, ascending)
       bg: true -> thin dim context line: no badge, legend entry or hover dot, left out of the y-scale unless opts.bgScale.
     opts.xfmt(x) label for the crosshair and ticks; opts.yfmt(v); opts.xticks(x0, x1, W) -> [x | {x, label}] (optional);
     opts.h height (default 280); opts.zero: true (always include y=0) or 'auto' (only when the data comes within half its
     height of 0); opts.marks: [{x, label}] vertical annotations; opts.onHover(i, x) (i indexes the first non-bg series). */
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
      if (o.ymin != null) y0 = Math.min(y0, o.ymin); if (o.ymax != null) y1 = Math.max(y1, o.ymax);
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
        var ty = Y(v), hid = badges.some(function (b) { return Math.abs(b.y - ty) < 11; });
        s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + ty.toFixed(1) + '" y2="' + ty.toFixed(1) + '"/>' + (hid ? '' : '<text class="tk" x="' + (W - mr + 6) + '" y="' + (ty + 3).toFixed(1) + '">' + yfmt(+v.toFixed(6)) + '</text>');
      }
      if (zero && y0 < 0 && y1 > 0) s += '<line class="zero" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>';
      var xt = o.xticks ? o.xticks(x0, x1, W) : autoTicks(x0, x1, W);
      xt.forEach(function (t) { var tx = X(t.x != null ? t.x : t); if (tx < ml || tx > W - mr) return; s += '<line class="gl" x1="' + tx.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y1="' + mt + '" y2="' + (Hh - mb) + '" opacity=".6"/><text class="tk" x="' + tx.toFixed(1) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + T.esc(t.label != null ? t.label : xfmt(t)) + '</text>'; });
      (o.marks || []).forEach(function (m) { var tx = X(m.x); s += '<line x1="' + tx + '" x2="' + tx + '" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--amln)" stroke-dasharray="3 3"/><text class="tk" x="' + (tx + 4) + '" y="' + (mt + 10) + '" fill="var(--am)">' + T.esc(m.label || '') + '</text>'; });
      S.forEach(function (sr, k) {
        var pts = [], i, bg = FG.indexOf(sr) < 0;
        for (i = 0; i < sr.x.length; i++) if (sr.y[i] != null) pts.push([X(sr.x[i]), Y(sr.y[i]), i]);
        if (!pts.length) return;
        var d = pts.map(function (p, jj) { return (jj && p[2] === pts[jj - 1][2] + 1 ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');   // a missing value breaks the line
        if (bg) { s += '<path clip-path="url(#c' + el.dataset.cid + ')" d="' + d + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.w || 1) + '" stroke-linejoin="round" opacity=".45"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + '/>'; return; }
        if (sr.lo && sr.hi) { var up = pts.map(function (p) { return p[0].toFixed(1) + ' ' + Y(sr.hi[p[2]]).toFixed(1); }), dn = pts.map(function (p) { return p[0].toFixed(1) + ' ' + Y(sr.lo[p[2]]).toFixed(1); }).reverse(); s += '<path d="M' + up.join('L') + 'L' + dn.join('L') + 'Z" fill="' + sr.color + '" opacity=".10"/>'; }
        if (sr.area || (sr === FG[0] && o.area !== false && FG.length === 1)) s += '<path d="' + d + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (Hh - mb) + 'L' + pts[0][0].toFixed(1) + ' ' + (Hh - mb) + 'Z" fill="url(#g' + k + el.dataset.cid + ')"/>';
        s += '<path d="' + d + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.w || 1.5) + '" stroke-linejoin="round"' + (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + '/>';
      });
      badges.forEach(function (b) { s += '<rect x="' + (W - mr + 2) + '" y="' + (b.y - 8).toFixed(1) + '" width="' + (mr - 4) + '" height="16" fill="' + b.sr.color + '"/><text x="' + (W - mr + 6) + '" y="' + (b.y + 4).toFixed(1) + '" style="font:600 10px var(--mono)" fill="#08080a">' + yfmt(b.v) + '</text>'; });
      s += '<line class="xh" x1="0" x2="0" y1="' + mt + '" y2="' + (Hh - mb) + '" visibility="hidden"/>';
      FG.forEach(function (sr, k) { s += '<circle class="dot" data-k="' + k + '" r="3" fill="' + sr.color + '" stroke="#08080a" stroke-width="1.5" visibility="hidden"/>'; });
      s += '</svg>';
      el.innerHTML = s + '<div class="lg2"></div>';
      var svg = el.querySelector('svg'), xh = svg.querySelector('.xh'), lg = el.querySelector('.lg2'), dots = svg.querySelectorAll('.dot');
      function legend(ix) {
        lg.innerHTML = (ix == null ? '' : '<span class="am">' + T.esc(xfmt(ix.x)) + '</span>') + FG.map(function (sr, k) { var i = ix == null ? lastIdx(sr) : ix.idx[k]; return i == null ? '' : '<span><i style="background:' + sr.color + '"></i>' + T.esc(sr.name || '') + ' <b style="color:var(--tx)">' + yfmt(sr.y[i]) + '</b>' + (sr.lo && sr.hi ? ' <span class="dim">[' + yfmt(sr.lo[i]) + ', ' + yfmt(sr.hi[i]) + ']</span>' : '') + '</span>'; }).join('');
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
     plain hashes): args are URI-encoded and '-' inside an arg is '%2D', so '#SCRN-NBA-net%3E%2D1' round-trips.
     Workspace: '#/WS/<pane>/<pane>…', each pane 'CODE~arg~arg' (args encoded the same way, '~' as '%7E'). */
  function enc(a) { return encodeURIComponent(String(a)).replace(/-/g, '%2D').replace(/~/g, '%7E'); }
  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  T.parse = function (h) {
    h = String(h || '').replace(/^#/, '');
    var raw = (h.charAt(0) === '/' ? h.split('/') : h.split('-')).filter(Boolean);
    return { code: dec(raw[0] || 'HOME').toUpperCase(), args: raw.slice(1).map(dec), raw: raw.slice(1) };
  };
  T.route = function () { return T.parse(location.hash); };
  T.href = function (code, args) { return '#/' + [code].concat((args || []).map(function (a) { return encodeURIComponent(String(a)); })).join('/'); };
  T.plain = function (code, args) { return '#' + [code].concat((args || []).map(enc)).join('-'); };
  function paneStr(p) { return [p.code].concat(p.args.map(enc)).join('~'); }
  function paneParse(s) { var a = String(s).split('~'), code = dec(a[0] || 'HOME').toUpperCase(); if (!VIEWS[code] || code === 'WS') code = 'HOME'; return { code: code, args: a.slice(1).map(dec) }; }
  function wsHash(panes) { return '#WS-' + panes.map(paneStr).join('-'); }
  T.go = function (code) { location.hash = T.href(code, Array.prototype.slice.call(arguments, 1)); };
  T.pageName = function (code, args) {
    args = args || [];
    if (code === 'TEAM') return args[0] || '';
    if (code === 'PLYR') return args.filter(function (a) { return +a; }).map(T.pname).join(' · ') || args.join(' ');
    if (code === 'GAME' && T.GID[args[0]]) { var g = T.GID[args[0]]; return g.away + ' @ ' + g.home; }
    return args.join(' ');
  };

  /* ---------- views, full page and workspace ---------- */
  var VIEWS = {}, ORDER = [], main, cleanup = null, FULL = null, WS = null, WS_KEY = 'ht.ws', WS_DEF = ['HOME', 'STND', 'GAME', 'MOVR'];
  T.view = function (code, def) { def.code = code; if (!VIEWS[code]) ORDER.push(code); VIEWS[code] = def; };
  T.views = function () { return ORDER.map(function (c) { return VIEWS[c]; }); };
  function activeRoot() { if (WS) { var p = WS.panes[WS.focus]; return p ? p.root : null; } return FULL; }
  /* true when root is the full page or sits in the focused pane: gate view-level key handlers on this */
  T.active = function (root) { var a = activeRoot(); return !!(a && root && (a === root || a.contains(root) || root.contains(a))); };
  T.ws = function () { return WS ? { panes: WS.panes.map(function (p) { return { code: p.code, args: p.args.slice() }; }), focus: WS.focus, max: WS.max } : null; };

  function setNav(code) { document.querySelectorAll('#fn a').forEach(function (a) { a.classList.toggle('on', a.dataset.code === code); }); }
  function render(keep) {
    var r = T.route();
    if (r.code === 'WS') return renderWS(r);
    teardownWS();
    var v = VIEWS[r.code] || VIEWS.HOME, st = keep ? main.scrollTop : 0;
    if (location.hash.charAt(1) === '/') try { history.replaceState(null, '', T.plain(r.code, r.args)); } catch (e) { }
    if (typeof cleanup === 'function') try { cleanup(); } catch (e) { }
    cleanup = null; T.tip(null);
    main.className = 'v-' + v.code;
    main.innerHTML = '<div' + (keep ? '' : ' class="fadein"') + '></div>';
    var root = FULL = main.firstChild;
    var ctx = {
      pane: false, root: root,
      go: function (h) { location.hash = h; },
      replace: function (h) { if (FULL !== root) return; var q = T.parse(h); try { history.replaceState(null, '', T.plain(q.code, q.args)); } catch (e) { } }
    };
    try { cleanup = v.render(root, r.args, ctx) || null; }
    catch (e) { main.innerHTML = '<div class="empty">View ' + T.esc(v.code) + ' failed: ' + T.esc(e.message) + '</div>'; console.error(e); }
    main.scrollTop = st;
    setNav(v.code);
    document.title = v.code + (r.args[0] ? ' ' + T.pageName(v.code, r.args) : '') + ' · Hoops Terminal';
    selIdx = -1;
  }

  function storedWS() { try { var a = JSON.parse(localStorage.getItem(WS_KEY) || 'null'); return Array.isArray(a) && a.length ? a : null; } catch (e) { return null; } }
  function teardownWS() {
    if (!WS) return;
    WS.panes.forEach(function (p) { if (typeof p.cleanup === 'function') try { p.cleanup(); } catch (e) { } p.dead = true; });
    WS = null; document.body.classList.remove('inws');
  }
  function renderWS(r) {
    if (typeof cleanup === 'function') try { cleanup(); } catch (e) { }
    cleanup = null; FULL = null; T.tip(null);
    var keepFocus = WS ? WS.focus : 0;
    teardownWS();
    var segs = (r.raw.length ? r.raw : storedWS() || WS_DEF).slice(0, 4);
    WS = { panes: segs.map(paneParse).map(function (p) { p.back = []; p.fwd = []; p.gen = 0; return p; }), focus: 0, max: -1 };
    WS.focus = Math.min(keepFocus, WS.panes.length - 1);
    document.body.classList.add('inws');
    main.className = 'ws'; main.scrollTop = 0;
    main.innerHTML = '<div class="wsg"></div>';
    var g = main.firstChild;
    WS.panes.forEach(function (p) {
      p.el = document.createElement('section'); p.el.className = 'wp';
      p.el.innerHTML = '<header class="wph"><span class="wi"></span><b class="wc"></b><span class="wa"></span><span class="sp"></span>' +
        '<button type="button" data-act="back" title="Back in this pane ([)">‹</button><button type="button" data-act="max" title="Maximise (⌥↵)">▢</button>' +
        '<button type="button" data-act="full" title="Open full page">↗</button><button type="button" data-act="close" title="Close pane">×</button></header><div class="wpb"></div>';
      p.body = p.el.lastChild; g.appendChild(p.el);
      renderPane(p);
    });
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
      pane: true, root: p.root,
      go: function (h) { if (!p.dead) paneGo(p, h); },
      replace: function (h) { if (p.dead || p.gen !== gen) return; var q = T.parse(h); if (q.code === 'WS') return; p.code = q.code; p.args = q.args; paneTitle(p); syncWS(); }
    };
    try { p.cleanup = v.render(p.root, p.args.slice(), ctx) || null; }
    catch (e) { p.body.innerHTML = '<div class="empty">View ' + T.esc(v.code) + ' failed: ' + T.esc(e.message) + '</div>'; console.error(e); }
    p.body.scrollTop = st;
    paneTitle(p);
  }
  function paneTitle(p) {
    var i = WS.panes.indexOf(p), h = p.el.firstChild, nm = T.pageName(p.code, p.args);
    h.querySelector('.wi').textContent = i + 1;
    h.querySelector('.wc').textContent = p.code;
    h.querySelector('.wa').innerHTML = nm ? T.esc(nm) : '<span class="dim">' + T.esc((VIEWS[p.code] || {}).name || '') + '</span>';
    h.querySelector('[data-act=back]').disabled = !p.back.length;
  }
  function paneGo(p, h) {
    var q = T.parse(h);
    if (q.code === 'WS') { location.hash = h; return; }
    p.back.push({ code: p.code, args: p.args }); if (p.back.length > 30) p.back.shift(); p.fwd = [];
    p.code = q.code; p.args = q.args;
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
    if (WS.focus !== i) { rows().forEach(function (r) { r.classList.remove('sel'); }); selIdx = -1; }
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
    document.title = 'WS ' + WS.panes.map(function (p) { return p.code; }).join(' | ') + ' · Hoops Terminal';
  }
  /* navigate wherever the keyboard is: the focused pane in a workspace, else the page */
  function goActive(h, full) { if (WS && !full && !/^#\/?WS\b/.test(h)) { var p = WS.panes[WS.focus]; if (p) return paneGo(p, h); } location.hash = h; }
  function rerenderAll() { if (WS) WS.panes.forEach(function (p) { renderPane(p, true); }); else render(true); }
  T.rerender = rerenderAll;

  /* ---------- command line ----------
     Grammar: DAL · SGA / shai · STND · <team|player> <FUNC> (DAL GAME, DAL STND, SGA PLYR) · SGA CMP JOKIC [TATUM] ·
     SCRN <expr> / GL <expr> / COL <expr> · A | B | C | D (workspace; a leading '|' adds panes to the open one). */
  var cmd, res, hits = [], hi = 0;
  function bestPlayer(s) {
    var l = fold(s.toLowerCase()).replace(/[.']/g, '').trim(), best = null, bs = 9;
    if (!l) return null;
    if (/^\d+$/.test(l)) return T.P[l] || T.ALL[l] ? { kind: 'player', id: +l } : null;
    H.players.forEach(function (p) {
      var n = p.fn, sc = n === l ? 0 : (' ' + n).indexOf(' ' + l) >= 0 ? 1 : p.ini === l && l.length >= 2 ? 1.5 : l.length >= 3 && n.replace(/ /g, '').indexOf(l.replace(/ /g, '')) >= 0 ? 2 : 9;
      if (sc > 2) return; sc -= Math.min(p.poss || 0, 3000) / 1e4;
      if (sc < bs) { bs = sc; best = p; }
    });
    if (best) return { kind: 'player', id: best.id };
    if (l.length >= 4) { var k = Object.keys(T.ALL).filter(function (id) { return fold(T.ALL[id][1].toLowerCase()).indexOf(l) >= 0; })[0]; if (k) return { kind: 'player', id: +k }; }
    return null;
  }
  function entity(s) {
    s = s.trim(); if (!s) return null;
    var u = s.toUpperCase(), l = s.toLowerCase();
    if (T.TM[u]) return { kind: 'team', tri: u };
    if (l.length >= 3) { var t = H.teams.filter(function (t) { var c = t.city.toLowerCase(), n = t.name.toLowerCase(); return c.indexOf(l) === 0 || n.indexOf(l) === 0 || (c + ' ' + n).indexOf(l) === 0; })[0]; if (t) return { kind: 'team', tri: t.tri }; }
    return bestPlayer(s);
  }
  function R(code, args, label) { return { r: { code: code, args: args }, h: T.href(code, args), label: label }; }
  function entLabel(e) { return e.kind === 'team' ? T.logo(e.tri) + ' ' + T.esc(e.tri) : T.esc(T.pname(e.id)); }
  function apply(e, f) {
    var tri = e.kind === 'team' ? e.tri : T.P[e.id] && T.P[e.id].t, who = entLabel(e);
    if (f === 'PLYR' && e.kind === 'player') return R('PLYR', [e.id], who);
    if (f === 'TEAM' || (f === 'PLYR' && e.kind === 'team')) return tri ? R('TEAM', [tri], (e.kind === 'player' ? who + ' <span class="dim">→</span> ' : '') + T.logo(tri) + ' ' + T.esc(T.TM[tri] ? T.TM[tri].city + ' ' + T.TM[tri].name : tri)) : null;
    if (f === 'GAME') {
      if (!tri) return null;
      var nx = T.teamGames(tri)[0];
      return nx ? R('GAME', [nx.g.id], who + ' <span class="dim">next game</span> ' + T.esc(nx.g.away + ' @ ' + nx.g.home) + ' <span class="dim">' + T.day(nx.g.date) + ' ' + T.tipET(nx.g.utc) + '</span>') : R('GAME', [], who + ' <span class="dim">no game left · slate</span>');
    }
    if (f === 'STND') return tri ? R('STND', ['L', tri], 'Standings <span class="dim">·</span> ' + T.logo(tri) + ' ' + tri) : null;
    var arg = e.kind === 'team' ? tri : e.id;
    return R(f, [arg], T.esc(VIEWS[f].name) + ' <span class="dim">·</span> ' + who);
  }
  function players(str) {   // 'jokic tatum', 'nikola jokic, jayson tatum' -> ids (greedy longest name first)
    var out = [];
    str.split(/,|\bvs\b|\band\b/i).forEach(function (chunk) {
      var tk = chunk.trim().split(/\s+/).filter(Boolean), i = 0, j, e;
      while (i < tk.length) { for (j = tk.length; j > i; j--) { e = bestPlayer(tk.slice(i, j).join(' ')); if (e) break; } if (!e) return; out.push(e.id); i = j; }
    });
    return out;
  }
  function one(q) {
    var tk = q.trim().split(/\s+/).filter(Boolean), U = tk.map(function (x) { return x.toUpperCase(); }), head = U[0];
    if (!tk.length) return null;
    if (VIEWS.SCRN && (head === 'SCRN' || head === 'GL' || head === 'COL')) {
      var uni = head === 'SCRN' ? 'NBA' : head, rest = tk.slice(1);
      if (head === 'SCRN' && rest.length && /^(NBA|GL|COL)$/i.test(rest[0])) uni = rest.shift().toUpperCase();
      var ex = rest.join(' ');
      return R('SCRN', ex ? [uni, ex] : uni === 'NBA' ? [] : [uni], 'Screen <span class="am">' + uni + '</span>' + (ex ? ' <span class="dim">where</span> ' + T.esc(ex) : ''));
    }
    var ci = U.indexOf('CMP'); if (ci < 0) ci = U.indexOf('VS');
    if (ci > 0 && ci < tk.length - 1) {
      var ids = players(tk.slice(0, ci).join(' ')).concat(players(tk.slice(ci + 1).join(' '))).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3);
      if (ids.length < 2) return null;
      return R('PLYR', ids, 'Compare ' + ids.map(function (id) { return T.esc(T.pname(id)); }).join(' <span class="dim">·</span> '));
    }
    var last = U[U.length - 1];
    if (tk.length > 1 && VIEWS[last] && last !== 'WS') { var e1 = entity(tk.slice(0, -1).join(' ')); if (e1) return apply(e1, last); }
    if (VIEWS[head] && head !== 'WS') {
      if (tk.length === 1) return R(head, [], T.esc(VIEWS[head].name) + ' <span class="dim">· ' + T.esc(VIEWS[head].desc || '') + '</span>');
      if (head !== 'STND' || tk.length === 2 && T.TM[U[1]]) { var e2 = entity(tk.slice(1).join(' ')); if (e2 && (e2.kind === 'team' || tk.slice(1).join('').length >= 3)) return apply(e2, head); }
      return R(head, tk.slice(1), T.esc(VIEWS[head].name) + ' <span class="dim">·</span> ' + T.esc(tk.slice(1).join(' ')));
    }
    if (head === 'WS' && tk.length === 1) return { r: null, h: '#/WS', label: 'Workspace <span class="dim">· last layout</span>', ws: true };
    var e = tk.length === 1 && head.length <= 2 && T.views().some(function (v) { return !v.hidden && v.code !== 'WS' && v.code.indexOf(head) === 0; }) ? null : entity(q);
    if (e) return apply(e, e.kind === 'team' ? 'TEAM' : 'PLYR');
    if (tk.length === 1) { var fv = T.views().filter(function (v) { return !v.hidden && v.code.indexOf(head) === 0; })[0]; if (fv && fv.code !== 'WS') return R(fv.code, [], T.esc(fv.name)); }
    return null;
  }
  /* T.cmd('DAL GAME') -> {h (href), label (html), ws} or null: what ↵ will do */
  T.cmd = function (q) {
    q = String(q || '').trim(); if (!q) return null;
    if (q.indexOf('|') >= 0) {
      var add = q.charAt(0) === '|' && WS, rs = q.split('|').map(function (x) { return x.trim(); }).filter(Boolean).map(one);
      if (!rs.length || rs.some(function (x) { return !x || !x.r; })) return null;
      var panes = (add ? WS.panes.map(function (p) { return { code: p.code, args: p.args }; }) : []).concat(rs.map(function (x) { return x.r; })).slice(0, 4);
      return { h: wsHash(panes), ws: true, label: (add ? '<span class="dim">add pane ·</span> ' : '<span class="dim">workspace ·</span> ') + panes.map(function (p) { var n = T.pageName(p.code, p.args); return '<span class="am">' + p.code + '</span>' + (n ? ' ' + T.esc(n) : ''); }).join(' <span class="dim">|</span> ') };
    }
    return one(q);
  };
  function search(q) {
    q = q.trim().toLowerCase(); var out = [];
    if (!q) return T.views().filter(function (v) { return !v.hidden; }).map(function (v) { return { k: v.code, t: v.name, d: v.desc || '', h: '#/' + v.code }; });
    if (q.indexOf('|') >= 0) return out;
    var parts = q.split(/\s+/), fn = parts.length > 1 && VIEWS[parts[parts.length - 1].toUpperCase()] ? parts.pop().toUpperCase() : null; q = parts.join(' ');
    if (VIEWS[q.toUpperCase()]) { var v = VIEWS[q.toUpperCase()]; out.push({ k: v.code, t: v.name, d: v.desc || '', h: '#/' + v.code }); }
    T.views().forEach(function (v) { if (v.code.toLowerCase() !== q && !v.hidden && (v.code.toLowerCase().indexOf(q) === 0 || v.name.toLowerCase().indexOf(q) >= 0)) out.push({ k: v.code, t: v.name, d: v.desc || '', h: '#/' + v.code }); });
    H.teams.forEach(function (t) { var s = (t.tri + ' ' + t.city + ' ' + t.name).toLowerCase(); if (t.tri.toLowerCase() === q || s.indexOf(q) >= 0) out.push({ k: 'TEAM', t: T.logo(t.tri) + ' ' + T.esc(t.city + ' ' + t.name), d: t.tri + (t.r ? '  ' + T.sg(t.r[0]) : ''), h: '#/' + (fn && fn !== 'PLYR' && fn !== 'GAME' && fn !== 'STND' ? fn : 'TEAM') + '/' + t.tri, html: 1, ex: t.tri.toLowerCase() === q }); });
    var pl = [], fq = fold(q);
    H.players.forEach(function (p) { var n = p.n.toLowerCase(), i = n.indexOf(q); if (i >= 0 || p.fn.indexOf(fq) >= 0 || (q.length >= 2 && p.ini === fq)) pl.push({ p: p, s: (i === 0 || n.indexOf(' ' + q) >= 0 || p.ini === fq ? 0 : 1) - Math.min(p.poss, 3000) / 1e4 }); });
    pl.sort(function (a, b) { return a.s - b.s; }).slice(0, 12).forEach(function (x) { out.push({ k: 'PLYR', t: T.esc(x.p.n), d: x.p.t + ' · ' + x.p.bk + '  ' + T.sg(T.net(x.p)), h: '#/PLYR/' + x.p.id, html: 1 }); });
    if (pl.length < 6 && q.length > 2) Object.keys(T.ALL).forEach(function (id) { var r = T.ALL[id]; if (out.length < 30 && r[1].toLowerCase().indexOf(q) >= 0 && !T.P[id]) out.push({ k: 'PLYR', t: T.esc(r[1]), d: r[2] + '–' + r[3] + ' · hist', h: '#/PLYR/' + id, html: 1 }); });
    out.sort(function (a, b) { return (b.ex ? 1 : 0) - (a.ex ? 1 : 0); });
    return out.slice(0, 30);
  }
  function routeText(h) { var r = T.parse(h); if (r.code === 'WS') return 'WS ' + r.raw.length + ' panes'; return [r.code].concat(r.args).join(' '); }
  function showRes() {
    var c = T.cmd(cmd.value), where = WS && WS.panes[WS.focus] ? 'pane ' + (WS.focus + 1) : '';
    hits = search(cmd.value);
    if (c) { hits = hits.filter(function (x) { return x.h !== c.h; }); hits.unshift({ k: '↵', t: c.label, d: routeText(c.h), h: c.h, html: 1, cmd: 1, ws: c.ws }); }
    hi = 0;
    res.innerHTML = hits.map(function (h, i) {
      return '<a href="' + T.esc(h.h) + '" data-i="' + i + '" class="' + (i === hi ? 'on' : '') + (h.cmd ? ' cmdp' : '') + '"><span class="k">' + h.k + '</span><span class="t">' + (h.html ? h.t : T.esc(h.t)) + '</span><span class="d">' + T.esc(h.d) + (where && !h.ws && (h.cmd || i === 0) ? ' <b>→ ' + where + '</b>' : '') + '</span></a>';
    }).join('') || '<div class="empty">No match. Try DAL, shai, STND, DAL GAME, SGA CMP JOKIC, SCRN net&gt;3, or HOME | STND.</div>';
    res.hidden = false;
  }
  function moveRes(d) { if (!hits.length) return; hi = (hi + d + hits.length) % hits.length; res.querySelectorAll('a').forEach(function (a, i) { a.classList.toggle('on', i === hi); if (i === hi) a.scrollIntoView({ block: 'nearest' }); }); }
  function closeRes() { res.hidden = true; cmd.blur(); }
  function runHit(h, full) { if (!h) return; cmd.value = ''; closeRes(); goActive(h.h, full); }

  /* ---------- keys ---------- */
  var selIdx = -1;
  function rows() { var a = activeRoot(); return a ? Array.prototype.slice.call(a.querySelectorAll('[data-href]')).filter(function (r) { return r.offsetParent; }) : []; }
  function sel(d) {
    var rs = rows(); if (!rs.length) return;
    rs.forEach(function (r) { r.classList.remove('sel'); });
    selIdx = Math.max(0, Math.min(rs.length - 1, (selIdx < 0 ? (d > 0 ? -1 : rs.length) : selIdx) + d));
    rs[selIdx].classList.add('sel'); rs[selIdx].scrollIntoView({ block: 'nearest' });
  }
  function keys(e) {
    var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); cmd.focus(); cmd.select(); showRes(); return; }
    if (e.target === cmd) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveRes(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveRes(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); runHit(hits[hi], e.shiftKey); }
      else if (e.key === 'Escape') { cmd.value = ''; closeRes(); }
      return;
    }
    if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
    if (WS && e.altKey && !e.metaKey && !e.ctrlKey) {   // ⌥1–4 focus a pane, ⌥↵ maximise / restore it
      var dg = /^Digit([1-4])$/.exec(e.code || '');
      if (dg) { e.preventDefault(); focusPane(+dg[1] - 1); return; }
      if (e.key === 'Enter') { e.preventDefault(); toggleMax(); return; }
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/' || e.key === ':') { e.preventDefault(); cmd.focus(); showRes(); return; }
    if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); sel(1); return; }
    if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); sel(-1); return; }
    if (e.key === 'Enter' && selIdx >= 0) { var r = rows()[selIdx]; if (r) goActive(r.dataset.href, e.shiftKey); return; }
    if (e.key === '[' || e.key === 'Backspace') { if (!(WS && paneStep(WS.panes[WS.focus], -1))) history.back(); return; }
    if (e.key === ']') { if (!(WS && paneStep(WS.panes[WS.focus], 1))) history.forward(); return; }
    if (e.key === 'Escape') { var had = selIdx >= 0; rows().forEach(function (x) { x.classList.remove('sel'); }); selIdx = -1; if (!had && WS && WS.max >= 0) toggleMax(); return; }
    if (/^[1-9]$/.test(e.key)) { var a = activeRoot(), b = a && a.querySelectorAll('.tabs button')[+e.key - 1]; if (b) { b.click(); } return; }
    if (e.key === 'w' && VIEWS.WS) { location.hash = WS ? '#/HOME' : '#/WS'; return; }
    var hot = { g: 'HOME', s: 'STND', p: 'SCRN', m: 'MOVR', n: 'GAME', h: 'HOME' }[e.key];   // single-letter function hotkeys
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

  /* ---------- tape: last results + biggest team moves ---------- */
  function tape() {
    var it = [], fin = H.finals || [], last = fin.length ? fin[fin.length - 1][0] : null;
    fin.filter(function (f) { return f[0] === last; }).forEach(function (f) { var hw = f[3] > f[4]; it.push('<a class="it" href="#/TEAM/' + f[1] + '">' + T.logo(f[2]) + ' <b' + (hw ? '' : ' class="up"') + '>' + f[2] + ' ' + f[4] + '</b> @ ' + T.logo(f[1]) + ' <b' + (hw ? ' class="up"' : '') + '>' + f[1] + ' ' + f[3] + '</b> <span class="dim">F</span></a>'); });
    it.push('<span class="sep">◆ RATING · 7D</span>');
    var TD = H.team_dates || [], last7 = TD.length ? new Date(Date.parse(TD[TD.length - 1]) - 7 * 864e5).toISOString().slice(0, 10) : '', j7 = -1;
    TD.forEach(function (d, i) { if (d <= last7) j7 = i; });   // team_dates has gaps: compare against the last date at least 7 days back
    H.teams.filter(function (t) { return t.h && t.h.length && t.r; }).map(function (t) { var a = t.h[t.h.length - 1], b = j7 >= 0 ? t.h[j7] : null; return { t: t, v: a / 10, c: a != null && b != null ? (a - b) / 10 : null }; })
      .sort(function (a, b) { return b.v - a.v; }).forEach(function (x) { it.push('<a class="it" href="#/TEAM/' + x.t.tri + '"><b>' + x.t.tri + '</b> ' + T.sg(x.v, 1) + ' <span class="' + T.cls(x.c) + '">' + (x.c == null ? '' : (x.c >= 0 ? '▲' : '▼') + Math.abs(x.c).toFixed(1)) + '</span></a>'); });
    it.push('<span class="sep">◆ NEXT</span>');
    T.slate().slice(0, 12).forEach(function (x) { var fav = x.p >= 0.5 ? x.g.home : x.g.away; it.push('<span class="it"><b>' + x.g.away + '</b> @ <b>' + x.g.home + '</b> ' + T.day(x.g.date).slice(0, 3) + ' ' + T.tipET(x.g.utc) + ' · <span class="am">' + fav + ' ' + T.pct(Math.max(x.p, 1 - x.p)) + '</span></span>'); });
    var run = '<span class="sep">◆ FINALS ' + (last ? T.day(last).toUpperCase() : '') + '</span>' + it.join('');
    document.getElementById('tape').innerHTML = '<div class="run">' + run + run + '</div>';   // twice, so the loop is seamless at -50%
  }
  function fmeta() {
    var m = H.meta;
    document.getElementById('fmeta').innerHTML = (T.SINCE ? '<span class="sincek" data-tip="▲▼ marks compare with ' + T.esc(sinceLabel()) + '">Δ SINCE ' + (T.SINCE.demo ? 'DEMO' : T.esc(T.day(T.SINCE.seen).toUpperCase())) + '</span>' : '') +
      '<span class="live">DATA ' + T.esc(m.asof) + '</span><span>RESULTS THRU ' + T.esc(m.wl_thru || DASH) + '</span><span>BUILT ' + T.esc((m.built || '').replace('T', ' ')) + '</span>';
  }
  function clock() {
    var c = document.getElementById('clock');
    function tick() { try { c.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour12: false }) + ' ET'; } catch (e) { } }
    tick(); setInterval(tick, 1000);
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
    var old = window.HOOPS, rev = 'r' + (stamp ? rnd(stamp).toString(36).slice(2, 10) : Date.now().toString(36));
    window.HOOPS = null;
    return T.src('data/data.js', rev).then(function () {
      if (!window.HOOPS || !window.HOOPS.teams) throw new Error('data.js did not define HOOPS');
      REV = rev; LOADS = {}; PDR = {}; PRER = {}; PD = {}; PRE = {}; COL = null;
      init(window.HOOPS); since(); tape(); fmeta(); rerenderAll();
      T.toast('<b>Data updated</b> · built ' + T.esc((T.meta.built || '').replace('T', ' ')));
    }).catch(function (e) { if (!window.HOOPS) window.HOOPS = old; T.toast('Data refresh failed · ' + T.esc(e.message), 'dn'); throw e; });
  };

  /* ---------- boot ---------- */
  T.boot = function () {
    main = document.getElementById('main'); cmd = document.getElementById('cmd'); res = document.getElementById('res'); tipEl = document.getElementById('tip');
    var need = [];
    if (!window.HOOPS) { main.innerHTML = '<div class="empty">Loading data…</div>'; need.push(T.src('data/data.js')); }
    if (!window.HOOPS_LOGOS) need.push(T.src('data/logos.js').catch(function () { }));
    return Promise.all(need).then(start, function (e) { main.innerHTML = '<div class="empty">Data failed to load: ' + T.esc(e.message) + '</div>'; });
  };
  function start() {
    init(window.HOOPS);
    if (!VIEWS.WS) T.view('WS', { name: 'Workspace', desc: 'Split screen: up to four functions at once (A | B | C | D)', render: function () { } });
    document.getElementById('fn').innerHTML = T.views().filter(function (v) { return !v.hidden && v.nav !== false; }).map(function (v) { return '<a href="#/' + v.code + '" data-code="' + v.code + '" title="' + T.esc(v.name) + '">' + v.code + '</a>'; }).join('');
    since(); fmeta();
    cmd.addEventListener('input', showRes);
    cmd.addEventListener('focus', showRes);
    cmd.addEventListener('blur', function () { setTimeout(function () { res.hidden = true; }, 150); });
    res.addEventListener('mousedown', function (e) { var a = e.target.closest('a'); if (a) { e.preventDefault(); runHit(hits[+a.dataset.i], e.shiftKey || e.metaKey); } });
    document.addEventListener('keydown', keys);
    document.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) T.tip(t.dataset.tip, e.clientX, e.clientY); });
    document.addEventListener('mousemove', function (e) { var t = e.target.closest && e.target.closest('[data-tip]'); if (t) T.tip(t.dataset.tip, e.clientX, e.clientY); else if (!e.target.closest('.ch')) T.tip(null); });
    main.addEventListener('mousedown', function (e) { var pe = WS && e.target.closest('.wp'); if (pe) focusPane(+pe.dataset.i); });
    main.addEventListener('dblclick', function (e) { var h = WS && e.target.closest('.wph'); if (h && !e.target.closest('button')) toggleMax(); });
    main.addEventListener('click', clicks);
    window.addEventListener('hashchange', function () { render(); });
    tape(); clock(); render();
    getStamp().then(function (t) { if (STAMP == null) STAMP = t; }, function () { });
    setInterval(T.checkData, 5 * 60e3);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - lastCheck > 30e3) T.checkData(); });
  }
})();
