/* PLYR — player description: quote header, daily rating chart (GP), profile (DES), compare.
   Routes: #/PLYR (leaderboard) · #/PLYR/<id> · #/PLYR/<id>/<id2>/<id3> (compare overlay). */
(function () {
  'use strict';
  var ST = { tab: 'chart', range: '1Y', mode: 'net', season: null, sort: 'net', asc: false, bk: 'ALL', refocus: false };
  var RANGES = [['1M', 30], ['3M', 91], ['6M', 182], ['1Y', 365], ['3Y', 1095], ['MAX', 1e9]];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LGN = { C: 'College', G: 'G League' };
  var CCOL = ['var(--am)', 'var(--sky)', 'var(--vio)'];
  var PM = '±', M = T.MINUS, D = T.DASH;

  css();

  T.view('PLYR', {
    name: 'Player', desc: 'Player description: rating chart, profile, compare',
    render: function (root, args, ctx) {
      var ids = [];
      args.forEach(function (a) {   // ids, plus optional tokens: a range (MAX), a mode (OD/NET) or a tab (CHART/PROF/CMP)
        var n = +a, u = String(a).toUpperCase();
        if (n && ids.indexOf(n) < 0) ids.push(n);
        else if (RANGES.some(function (r) { return r[0] === u; })) { ST.range = u; ST.season = null; }
        else if (u === 'OD' || u === 'NET') ST.mode = u.toLowerCase();
        else if ({ CHART: 'chart', PROF: 'prof', CMP: 'cmp' }[u]) ST.tab = { CHART: 'chart', PROF: 'prof', CMP: 'cmp' }[u];
      });
      if (!ids.length) return board(root);
      if (ids.length > 1) ST.tab = 'cmp';
      return page(root, ids, ctx);
    }
  });

  /* ================= helpers ================= */
  function dayISO(t) { return T.dayN(t); }
  function season(t) { var d = T.dayN(t), y = +d.slice(0, 4), m = +d.slice(5, 7), dd = +d.slice(8, 10); return y + (m > 10 || (m === 10 && dd >= 15) ? 1 : 0); }
  function sLabel(y) { return (y - 1) + '–' + String(y).slice(2); }
  function fold(s) { return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s; }
  function alive(el) { return el && document.body.contains(el); }
  function chartH(el, full, small) { return (el.clientWidth || 1000) < 900 ? small : full; }   // shorter charts in a workspace pane
  function loading(msg) { return '<div class="ld"><i></i><i></i><i></i><span>' + (msg || 'Loading history') + '</span></div>'; }
  function status(p) {
    var t = p && p.t && T.TM[p.t], inj = t && t.inj && t.inj[p.id];
    if (!inj) return null;
    var s = inj[0] || '', c = /out|susp/i.test(s) ? 'dn' : /doubt|quest|day/i.test(s) ? 'am' : '';
    return { s: s, ret: inj[1], pr: inj[2], cls: c };
  }
  function lastAt(c, y, tday) { var j = -1; for (var i = c.t.length - 1; i >= 0; i--) if (c.t[i] <= tday) { j = i; break; } return j < 0 ? null : y[j]; }
  function netArr(c) { return c.o.map(function (v, i) { return v + c.d[i]; }); }
  function info(id) {   // a uniform description for current, historical, G League and pre-only ids
    var p = T.P[id], h = T.ALL[id];
    if (p) return { id: id, n: p.n, p: p, t: p.t, net: T.net(p) };
    if (h) return { id: id, n: h[1], h: h, t: null, net: h[4] / 10 };
    return { id: id, n: T.pname(id), g: T.GL[id] };
  }

  /* a date with its year, on old and new cores (T.day(d, true) adds the year in round 2) */
  function dfull(iso) { var s = T.day(iso, true); return /\d{4}|['’]\d\d/.test(s) ? s : s + ' ' + iso.slice(0, 4); }
  function goFn(ctx) { return function (h) { if (ctx && ctx.go) ctx.go(h); else location.hash = h; }; }

  /* index-space x axis: one x per day with data (no empty summers), like a price chart skipping weekends.
     Candidates carry a priority; a label is kept only if it clears every kept label (measured in px), so the
     skipped summer shows as a season divider (drawn by decorate) with one season label, never a crowd. rec gets
     the domain and the divider positions for decorate. */
  var CHW = 6.1, TGAP = 16;   // 10px mono tick glyph width, minimum gap between labels
  function ticksFor(days, rec) {
    return function (x0, x1, W) {
      var a = Math.max(0, Math.ceil(x0)), b = Math.min(days.length - 1, Math.floor(x1)), i, PW = Math.max(60, W - 56), dx = Math.max(1e-9, x1 - x0);
      var px = function (x) { return (x - x0) / dx * PW; };
      if (rec) { rec.x0 = x0; rec.x1 = x1; rec.div = []; rec.sea = {}; }
      if (b < a) return [];
      var cand = [], runs = [], s0 = a;
      for (i = a + 1; i <= b + 1; i++) if (i > b || season(days[i]) !== season(days[i - 1])) { runs.push([s0, i - 1, season(days[s0])]); s0 = i; }
      if (rec) rec.div = runs.slice(1).map(function (r) { return r[0] - 0.5; });   // between the last day of one season and the first of the next
      var span = days[b] - days[a];
      if (span > 420) {   // long: one label per season, centred on its stretch
        var wide = PW / runs.length > 56;
        runs.forEach(function (r) { cand.push({ x: (r[0] + r[1]) / 2, label: wide ? sLabel(r[2]).slice(2) : '’' + String(r[2]).slice(2), pr: 2, sea: 1 }); });
      } else {
        runs.slice(1).forEach(function (r) { cand.push({ x: r[0] - 0.5, label: sLabel(r[2]).slice(2), pr: 3, sea: 1 }); });
        var weekly = span <= 100, prev = null, pm = null;
        for (i = a; i <= b; i++) {
          var d = dayISO(days[i]), m = d.slice(0, 7), k = weekly ? Math.floor((days[i] + 4) / 7) : m;   // day 0 (1 Jan 2010) was a Friday: +4 makes weeks start Monday
          if (k !== prev) {
            if (prev !== null || weekly) cand.push({ x: i, label: weekly ? +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1] : MON[+d.slice(5, 7) - 1], pr: (weekly ? m !== pm : d.slice(5, 7) === '01') ? 2 : 1 });
            prev = k; pm = m;
          }
        }
      }
      var kept = [];
      cand.sort(function (p, q) { return q.pr - p.pr || q.x - p.x; }).forEach(function (c) {
        var w = c.label.length * CHW, p = px(c.x);
        if (p < w / 2 - 10 || p > PW + 2) return;   // would clip at the left edge, or past the plot
        if (kept.some(function (k) { return Math.abs(px(k.x) - p) < (w + k.label.length * CHW) / 2 + TGAP; })) return;
        kept.push(c);
      });
      kept.sort(function (p, q) { return p.x - q.x; });
      if (rec) kept.forEach(function (c) { if (c.sea) rec.sea[c.label] = 1; });
      return kept.map(function (c) { return { x: c.x, label: c.label }; });
    };
  }

  /* y range: include 0 only when the data (bands and reference lines too) comes within half its height of it.
     'auto' is the round-2 core's own rule; an old core treats any truthy zero as "always", so decide here. */
  function yAuto(series, refs) {
    var lo = Infinity, hi = -Infinity;
    series.forEach(function (s) { if (s.bg) return; s.y.forEach(function (v, i) { if (v == null) return; lo = Math.min(lo, v, s.lo && s.lo[i] != null ? s.lo[i] : v); hi = Math.max(hi, v, s.hi && s.hi[i] != null ? s.hi[i] : v); }); });
    (refs || []).forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); });
    if (!isFinite(lo)) return { zero: true };
    var h = hi - lo, near = (lo <= 0 && hi >= 0) || (lo > 0 ? lo <= h / 2 : -hi <= h / 2);
    var o = { zero: near ? true : (T.active ? 'auto' : false) };
    if (refs && refs.length) { o.ymin = Math.min.apply(null, refs); o.ymax = Math.max.apply(null, refs); }
    return o;
  }

  /* T.chart plus PLYR's own layer: season dividers on index axes, dotted reference lines with labels.
     The layer reads the scale back from what the core drew (grid extents, y tick labels), so it survives core
     changes and redraws (a MutationObserver re-applies it after every resize redraw). */
  function dchart(el, o, days, refs) {
    var rec = {};
    if (days) o.xticks = ticksFor(days, rec);
    var z = yAuto(o.series, (refs || []).map(function (r) { return r.v; }));
    o.zero = z.zero; if (z.ymin != null) { o.ymin = z.ymin; o.ymax = z.ymax; }
    el.innerHTML = '';
    T.chart(el, o);
    var dec = function () { try { decorate(el, rec, refs || [], o.series[0]); } catch (e) { } };
    dec();
    if (window.MutationObserver) new MutationObserver(dec).observe(el, { childList: true });
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, at, txt) { var e = document.createElementNS(SVGNS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); if (txt != null) e.textContent = txt; return e; }
  function decorate(el, rec, refs, s0) {
    var svg = el.querySelector('svg'); if (!svg || svg.querySelector('.pdec')) return;
    var all = function (q) { return Array.prototype.slice.call(svg.querySelectorAll(q)); };
    var hl = all('line.gl').filter(function (l) { return l.getAttribute('y1') === l.getAttribute('y2'); });
    var vb = svg.viewBox && svg.viewBox.baseVal, W = vb && vb.width || el.clientWidth, Hh = vb && vb.height || 280;
    var L = hl.length ? +hl[0].getAttribute('x1') : 8, R = hl.length ? +hl[0].getAttribute('x2') : W - 48;
    var xh = svg.querySelector('.xh'), top = xh ? +xh.getAttribute('y1') : 22, bot = xh ? +xh.getAttribute('y2') : Hh - 22;
    var g = svgEl('g', { 'class': 'pdec' });
    // season labels: house style, and no core gridline under them (the divider stands there instead)
    if (rec.sea) all('text.tk').forEach(function (t) {
      if (t.getAttribute('text-anchor') !== 'middle' || !rec.sea[t.textContent]) return;
      t.classList.add('stk');
      all('line.gl').forEach(function (l) { if (l.getAttribute('x1') === t.getAttribute('x') && l.getAttribute('y1') !== l.getAttribute('y2')) l.setAttribute('visibility', 'hidden'); });
    });
    var X = function (x) { return L + (x - rec.x0) / ((rec.x1 - rec.x0) || 1) * (R - L); };
    (rec.div || []).forEach(function (x) {
      var px = X(x); if (px < L + 2 || px > R - 2) return;
      [-1.5, 1.5].forEach(function (o) { g.appendChild(svgEl('line', { 'class': 'sdiv', x1: (px + o).toFixed(1), x2: (px + o).toFixed(1), y1: top, y2: bot + 4 })); });
    });
    // y scale from the right-hand tick labels (the core writes them at Y(v) + 3)
    if (refs.length) {
      var tx = all('text.tk').filter(function (t) { return !t.getAttribute('text-anchor'); }), mx = -Infinity;
      tx.forEach(function (t) { mx = Math.max(mx, +t.getAttribute('x')); });
      var tk = tx.filter(function (t) { return +t.getAttribute('x') === mx; }).map(function (t) { return [parseFloat(t.textContent.replace(T.MINUS, '-').replace('+', '')), +t.getAttribute('y') - 3]; }).filter(function (k) { return isFinite(k[0]); });
      if (tk.length >= 2) {
        var A = tk[0], B = tk[tk.length - 1], Y = function (v) { return A[1] + (v - A[0]) * (B[1] - A[1]) / (B[0] - A[0]); };
        refs.forEach(function (r) {
          var y = Y(r.v); if (!(y >= top - 1 && y <= bot + 1)) return;
          g.appendChild(svgEl('line', { 'class': 'ref', x1: L, x2: R, y1: y.toFixed(1), y2: y.toFixed(1), stroke: r.color }));
          // label above the line at the left, unless the series runs through that spot (then below)
          var up = y - 13 > top, w = r.label.length * 6 + 8, cut = rec.x0 + (rec.x1 - rec.x0) * w / Math.max(1, R - L);
          if (s0 && up) s0.x.forEach(function (x, i) { var v = s0.y[i]; if (v != null && x <= cut && Y(v) > y - 14 && Y(v) < y) up = false; });
          var t = svgEl('text', { 'class': 'refl', x: L + 6, y: (up ? y - 4 : y + 11).toFixed(1), fill: r.color, 'data-tip': r.tip || '' }, r.label);
          t.addEventListener('mouseleave', function () { T.tip(null); });
          g.appendChild(t);
        });
      }
    }
    svg.insertBefore(g, xh || null);
  }
  function rangeIdx(days) {   // [a, b] indices of days in the current range (or the zoomed season)
    var n = days.length; if (!n) return [0, -1];
    if (ST.season) { var a = -1, b = -1; days.forEach(function (t, i) { if (season(t) === ST.season) { if (a < 0) a = i; b = i; } }); if (a >= 0) return [a, b]; ST.season = null; }
    var span = 1e9; RANGES.forEach(function (r) { if (r[0] === ST.range) span = r[1]; });
    var from = days[n - 1] - span, i = 0; while (i < n - 1 && days[i] < from) i++;
    return [Math.min(i, Math.max(0, n - 2)), n - 1];
  }

  /* ================= leaderboard (#/PLYR) ================= */
  function board(root) {
    var asof = T.meta.asof;
    function rows() {
      var r = T.POOL.filter(function (p) { return ST.bk === 'ALL' || p.bk === ST.bk; });
      var key = { net: function (p) { return T.net(p); }, o: function (p) { return p.o; }, d: function (p) { return p.d; }, poss: function (p) { return p.poss; }, age: function (p) { return p.age; }, min: function (p) { return p.e || 0; }, proj: function (p) { return p.po == null ? -99 : T.net(p) - p.po - p.pd; } }[ST.sort] || function (p) { return T.net(p); };
      return r.slice().sort(function (a, b) { return (ST.asc ? 1 : -1) * (key(a) - key(b)); }).slice(0, 100);
    }
    function th(k, l, cls, tip) { return '<th class="' + (cls || '') + (ST.sort === k ? ' on' + (ST.asc ? ' asc' : '') : '') + '" data-sort="' + k + '"' + (tip ? ' data-tip="' + T.esc(tip) + '"' : '') + '>' + l + '</th>'; }
    function draw() {
      var rs = rows(), mx = Math.max.apply(null, T.POOL.map(function (p) { return Math.abs(T.net(p)); }));
      var body = '<table class="grid lb"><thead><tr><th class="n">Rk</th><th>Player</th><th>Team</th><th>Pos</th>' + th('age', 'Age', 'n') + th('poss', 'Poss', 'n') + th('min', 'Min', 'n', 'Expected minutes next game') +
        th('o', 'Off', 'n') + th('d', 'Def', 'n') + th('net', 'Net', 'n', 'Offense plus defense, ± one standard error') + '<th></th><th>Season</th>' + th('proj', 'vs Proj', 'n', 'Net now minus the preseason projection') + '</tr></thead><tbody>' +
        rs.map(function (p) {
          var n = T.net(p), pj = p.po == null ? null : n - p.po - p.pd, st = status(p);
          return '<tr data-href="#/PLYR/' + p.id + '"><td class="n mu">' + p.rank + '</td><td class="nm">' + T.plink(p.id, p.n) + (st ? ' <span class="tag ' + st.cls + '">' + T.esc(st.s.toUpperCase()) + '</span>' : '') + '</td><td>' + T.tlink(p.t) + '</td><td class="mu mono sm">' + (p.bk || D) + '</td>' +
            '<td class="n mu">' + T.fx(p.age, 1) + '</td><td class="n mu">' + p.poss.toLocaleString('en-US') + '</td><td class="n">' + (p.e != null ? (p.e * 48).toFixed(0) : D) + '</td>' +
            '<td class="n ' + T.cls(p.o) + '">' + T.sg(p.o) + '</td><td class="n ' + T.cls(p.d) + '">' + T.sg(p.d) + '</td><td class="n b">' + T.sg(n) + ' <span class="dim">' + PM + T.se(p).toFixed(1) + '</span></td><td>' + T.dbar(n, mx, 64) + '</td>' +
            '<td>' + T.spark(p.sp, { w: 76, h: 16, base: 0 }) + '</td><td class="n ' + T.cls(pj, 0.05) + '">' + T.sg(pj) + '</td></tr>';
        }).join('') + '</tbody></table>';
      root.querySelector('#lbw').innerHTML = body;
    }
    root.innerHTML = T.head('Players', 'PLYR', 'top of the rated pool · ' + T.POOL.length + ' players with 250+ possessions', '<span class="lab">Ratings ' + T.day(asof) + ' · per 100 poss</span>') +
      '<div class="lbbar">' + T.seg('bk', ST.bk, [['ALL', 'ALL'], ['PG', 'PG'], ['SG', 'SG'], ['SF', 'SF'], ['PF', 'PF'], ['C', 'C']]) + '<span class="sp"></span><span class="mu sm mono">Open a player: <kbd>j</kbd><kbd>k</kbd> then <kbd>↵</kbd>, or <kbd>/</kbd> and a name</span></div>' +
      T.panel({ title: 'Rated players', code: 'PLYR', right: 'top 100 · sorted by ' + ST.sort, body: '<div id="lbw"></div>', flush: true });
    draw();
    root.addEventListener('click', function (e) {
      var s = e.target.closest('th[data-sort]');
      if (s) { var k = s.dataset.sort; if (ST.sort === k) ST.asc = !ST.asc; else { ST.sort = k; ST.asc = k === 'age'; } draw(); root.querySelector('.pn .r').textContent = 'top 100 · sorted by ' + ST.sort; return; }
      var b = e.target.closest('[data-seg="bk"] button');
      if (b) { ST.bk = b.dataset.v; root.querySelectorAll('[data-seg="bk"] button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); }
    });
  }

  /* ================= player page ================= */
  function page(root, ids, ctx) {
    var id = ids[0], I = info(id), p = I.p, h = I.h;
    if (ST.pid !== id) { ST.season = null; ST.pid = id; }   // a season zoom belongs to one player
    var preOK = T.H.pre && T.H.pre.ids && T.H.pre.ids.indexOf(id) >= 0;
    if (!p && !h && !I.g && !preOK) { root.innerHTML = T.head('Player not found', 'PLYR', String(id)) + '<div class="empty">No player with id ' + T.esc(id) + ' in this build. <a class="am" href="#/PLYR">Leaderboard</a></div>'; return; }
    var tabs = p ? [['chart', 'Chart'], ['prof', 'Profile'], ['cmp', 'Compare']] : (h ? [['chart', 'Chart'], ['cmp', 'Compare']] : [['chart', 'Chart']]);
    if (!tabs.some(function (x) { return x[0] === ST.tab; })) ST.tab = 'chart';
    root.innerHTML = quote(I, preOK) + T.tabs(tabs, ST.tab) + '<div id="pbody"></div>';
    var body = root.querySelector('#pbody');
    var ui = {
      go: goFn(ctx),
      rec: function () {   // keep the route in step with range / mode / tab, without navigating (round-2 core)
        if (!ctx || !ctx.replace) return;
        var t = [];
        if (!ST.season && ST.range !== '1Y') t.push(ST.range);
        if (ST.mode === 'od') t.push('OD');
        if (ST.tab !== 'chart' && !(ST.tab === 'cmp' && ids.length > 1)) t.push(ST.tab.toUpperCase());
        ctx.replace('#/PLYR/' + ids.concat(t).join('/'));
      }
    };
    function show() {
      root.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === ST.tab); });
      if (ST.tab === 'prof') profile(body, I);
      else if (ST.tab === 'cmp') compare(body, ids, ui);
      else chartTab(body, I, preOK, ui);
    }
    root.querySelector('.tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { ST.tab = b.dataset.tab; if (ST.tab !== 'cmp' && ids.length > 1) { ui.go('#/PLYR/' + id); return; } show(); ui.rec(); } });
    show();
    // keys: , and . step the range, o flips NET and OFF / DEF (only in the focused pane, removed on cleanup)
    function onKey(e) {
      if (!alive(root) || (T.active && !T.active(root))) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (ST.tab === 'prof') return;
      if (e.key === ',' || e.key === '.') {
        var k = 0; RANGES.forEach(function (r, j) { if (r[0] === ST.range) k = j; });
        k = ST.season ? k : Math.max(0, Math.min(RANGES.length - 1, k + (e.key === '.' ? 1 : -1)));
        ST.range = RANGES[k][0]; ST.season = null; e.preventDefault(); show(); ui.rec();
      } else if ((e.key === 'o' || e.key === 'O') && ST.tab === 'chart') { ST.mode = ST.mode === 'od' ? 'net' : 'od'; e.preventDefault(); show(); ui.rec(); }
    }
    document.addEventListener('keydown', onKey);
    // fill the quote's change cells once the daily history is in
    T.pd(id).then(function (c) {
      if (!c || !alive(root)) return;
      var y = netArr(c), n = y.length - 1, L = c.t[n];
      var q60 = root.querySelector('#q60'); if (q60) q60.textContent = T.sg(y[n]);   // the chart's last day: the 60-day rating
      [[7, 'q7'], [30, 'q30']].forEach(function (k) {
        var el = root.querySelector('#' + k[1]); if (!el) return;
        var v0 = lastAt(c, y, L - k[0]), ch = v0 == null ? null : y[n] - v0;
        el.innerHTML = ch == null ? D : '<span class="' + T.cls(ch, 0.005) + '">' + (ch > 0.005 ? '▲' : ch < -0.005 ? '▼' : '') + Math.abs(ch).toFixed(2) + '</span>';
      });
      var hiI = 0; y.forEach(function (v, i) { if (v > y[hiI]) hiI = i; });
      var pk = root.querySelector('#qpk'); if (pk) pk.innerHTML = T.sg(y[hiI]) + ' <span class="mu">' + T.esc(T.dayY(dayISO(c.t[hiI]))) + '</span>';
      var lt = root.querySelector('#qlt'); if (lt && !p) lt.innerHTML = T.sg(y[n]) + ' <span class="dim">' + PM + c.s[n].toFixed(1) + '</span>';
      var tmEl = root.querySelector('#qtm'); if (tmEl && !p && c.tm[n]) tmEl.innerHTML = T.logo(c.tm[n], 'xl');
      var tmN = root.querySelector('#qtmn'); if (tmN && !p && c.tm[n]) { var tt = T.TM[c.tm[n]]; tmN.innerHTML = 'last with ' + (tt ? T.esc(tt.city + ' ' + tt.name) : T.esc(c.tm[n])); }
    }, function () { });
    return function () { document.removeEventListener('keydown', onKey); };
  }

  /* ---------- quote header ---------- */
  function quote(I, preOK) {
    var p = I.p, h = I.h, m = T.meta;
    if (p) {
      var t = T.TM[p.t], n = T.net(p), st = status(p), pj = p.po == null ? null : n - p.po - p.pd, pool = T.POOL.length, b = p.bl;
      var dm = function (f, o) { return T.dmark ? T.dmark('player', p.id, f, o) : ''; };
      // two numbers for one player: the blend (used everywhere) and the 60-day daily rating (the chart's last day); the SE belongs to the 60-day one
      var c60 = b ? '<div class="q60" data-tip="' + T.esc('60-day rating: the last day of the daily chart, ' + PM + T.se(p).toFixed(2) + ' one SE. The headline is the blend of the long-memory and one-year ratings, the number every board and forecast uses.') + '"><span>60-DAY</span><b id="q60">' + T.sg(b[4] + b[5]) + '</b><em>' + PM + T.se(p).toFixed(2) + '</em></div>' : '';
      var pxS = b ? '' : '<span data-tip="One standard error">' + PM + T.se(p).toFixed(2) + ' SE</span>';
      var sub = (t ? '<a href="#/TEAM/' + p.t + '">' + T.esc(t.city + ' ' + t.name) + '</a>' : 'No team') + '<i>·</i><span data-tip="' + T.esc('Estimated position ' + T.fx(p.pos, 1) + ' on a 1 (guard) to 5 (center) scale' + (p.role != null ? '; offensive role ' + T.fx(p.role, 1) : '')) + '">' + (p.bk || D) + '</span><i>·</i>Age ' + T.fx(p.age, 1) + '<i>·</i><span class="dim">ID ' + p.id + '</span>';
      var stHtml = st ? '<span class="tag ' + st.cls + '">' + T.esc(st.s.toUpperCase()) + '</span>' + (st.ret ? '<div class="s">est. return ' + T.day(st.ret) + '</div>' : '') + (st.pr != null ? '<div class="s">plays ' + T.pct(st.pr) + ' next</div>' : '')
        : '<span class="tag up">ACTIVE</span><div class="s">not on the injury report</div>';
      return T.head(T.esc(p.n), 'PLYR', sub, '<span class="lab">Ratings ' + T.day(m.asof) + ' · pts per 100 poss</span>') +
        '<div class="qt">' +
        '<div class="qid">' + (t ? '<a href="#/TEAM/' + p.t + '" class="qlogo">' + T.logo(p.t, 'xl') + '</a>' : '') + '<div><div class="tri">' + T.esc(p.t || D) + '</div><div class="s">' + (t ? T.esc(t.name) + ' · ' + t.w + '–' + t.l : '') + '</div></div></div>' +
        '<div class="qc qpx"><div class="lab">Net rating' + (b ? ' <span class="dim">· blend</span>' : '') + ' ' + dm('net') + '</div><div class="qrow"><div class="last ' + T.cls(n) + '">' + T.sg(n) + '</div>' + c60 + '</div><div class="s">' + pxS + '<span class="mu" data-tip="Change in the 60-day daily rating">7D</span> <b id="q7">…</b><span class="mu">30D</span> <b id="q30">…</b></div></div>' +
        '<div class="qc qod"><div class="lab">Off / Def split</div>' +
        '<div class="odr"><span class="k">OFF</span><b class="' + T.cls(p.o) + '">' + T.sg(p.o) + '</b><span class="dim">' + PM + T.fx(p.so, 2) + '</span>' + T.dbar(p.o, 8, 84) + '<span class="qd">' + dm('off') + '</span></div>' +
        '<div class="odr"><span class="k">DEF</span><b class="' + T.cls(p.d) + '">' + T.sg(p.d) + '</b><span class="dim">' + PM + T.fx(p.sd, 2) + '</span>' + T.dbar(p.d, 8, 84) + '<span class="qd">' + dm('def') + '</span></div></div>' +
        '<div class="qc qrk"><div class="lab">Rank ' + dm('rank', { inv: true, n: 0 }) + '</div><div class="v">' + (p.rank ? p.rank + '<small> / ' + pool + '</small>' : D) + '</div><div class="s">' + (p.rank ? 'top ' + Math.max(1, Math.ceil(p.rank / pool * 100)) + '% · ' : 'under 250 poss · ') + p.poss.toLocaleString('en-US') + ' poss</div></div>' +
        '<div class="qc"><div class="lab">Minutes</div><div class="v">' + (p.e != null ? (p.e * 48).toFixed(0) : D) + '</div><div class="s">' + (p.pi != null ? 'plays ' + T.pct(p.pi) + ' next' : 'expected next game') + '</div></div>' +
        '<div class="qc"><div class="lab">vs projection</div><div class="v ' + T.cls(pj, 0.05) + '">' + T.sg(pj) + '</div><div class="s">' + (pj == null ? 'no preseason line' : 'preseason ' + T.sg(p.po + p.pd)) + '</div></div>' +
        '<div class="qc"><div class="lab">Career high</div><div class="v sm2" id="qpk">…</div><div class="s">peak daily (60-day) net</div></div>' +
        '<div class="qc qst"><div class="lab">Status</div>' + stHtml + '</div>' +
        '</div>';
    }
    if (h) {
      return T.head(T.esc(h[1]), 'PLYR', h[2] + '–' + (h[3] + 1) + '<i>·</i><span class="tag">HISTORICAL</span><i>·</i><span class="dim">ID ' + h[0] + '</span>', '<span class="lab">Daily history thru ' + T.day(T.H.pd.last) + '</span>') +
        '<div class="qt">' +
        '<div class="qid"><span id="qtm"><i class="lg xl"></i></span><div><div class="tri">' + h[2] + '–' + String(h[3] + 1) + '</div><div class="s" id="qtmn">not on the current board</div></div></div>' +
        '<div class="qc qpx"><div class="lab">Last net rating</div><div class="last ' + T.cls(h[4]) + '" id="qlt">' + T.sg(h[4] / 10) + '</div><div class="s"><span class="mu">7D</span> <b id="q7">…</b><span class="mu">30D</span> <b id="q30">…</b> <span class="dim">into his last day</span></div></div>' +
        '<div class="qc"><div class="lab">Seasons</div><div class="v">' + (h[3] - h[2] + 1) + '</div><div class="s">' + h[2] + '–' + (h[3] + 1) + ' in the daily feed</div></div>' +
        '<div class="qc"><div class="lab">Career high</div><div class="v sm2" id="qpk">…</div><div class="s">peak daily net on record</div></div>' +
        '</div>';
    }
    var g = I.g;   // G League or pre-NBA only
    return T.head(T.esc(I.n), 'PLYR', (g ? 'G League' + (g[2] ? '<i>·</i>' + T.esc(g[2]) : '') : 'Before the NBA') + '<i>·</i><span class="dim">ID ' + I.id + '</span>', g ? '<span class="lab">G League ratings ' + T.day(T.H.gl.asof) + '</span>' : '') +
      (g ? '<div class="qt"><div class="qc qpx"><div class="lab">Net · G League scale</div><div class="last ' + T.cls(g[4] + g[5]) + '">' + T.sg(g[4] + g[5]) + '</div><div class="s">' + PM + Math.sqrt(g[6] * g[6] + g[7] * g[7]).toFixed(2) + ' SE</div></div>' +
        '<div class="qc"><div class="lab">Off</div><div class="v ' + T.cls(g[4]) + '">' + T.sg(g[4]) + '</div><div class="s">' + PM + T.fx(g[6], 2) + '</div></div><div class="qc"><div class="lab">Def</div><div class="v ' + T.cls(g[5]) + '">' + T.sg(g[5]) + '</div><div class="s">' + PM + T.fx(g[7], 2) + '</div></div>' +
        '<div class="qc"><div class="lab">Poss</div><div class="v">' + (+g[3]).toLocaleString('en-US') + '</div><div class="s">G League</div></div></div>' : '');
  }

  /* ---------- 1 Chart ---------- */
  function chartTab(body, I, preOK, ui) {
    body.innerHTML = '<div class="ctl">' + T.seg('rng', ST.season ? '' : ST.range, RANGES.map(function (r) { return [r[0], r[0]]; })) +
      (ST.season ? '<span class="tag am zt">' + sLabel(ST.season) + ' <button type="button" data-unzoom aria-label="Clear season">×</button></span>' : '') +
      T.seg('mode', ST.mode, [['net', 'NET'], ['od', 'OFF / DEF']]) + '<span class="kh"><kbd>,</kbd><kbd>.</kbd> range <kbd>o</kbd> mode</span><span class="sp"></span><span class="rsum mono sm" id="rsum"></span></div>' +
      T.panel({ title: 'Daily rating', code: 'GP', right: T.H.pd ? '60-day rating, every game day since ' + T.H.pd.first.slice(0, 4) + ' · thru ' + T.day(T.H.pd.last) : '', body: '<div id="gp">' + loading() + '</div><div class="rib" id="rib"></div><div class="rst" id="rst"></div>', cls: 'gpp' }) +
      '<div id="prew"></div><div class="grid2 hp" id="hpw"></div>';
    body.onclick = function (e) {
      var b = e.target.closest('[data-seg] button');
      if (b) { var sg = b.parentNode.dataset.seg; if (sg === 'rng') { ST.range = b.dataset.v; ST.season = null; } else if (sg === 'mode') ST.mode = b.dataset.v; chartTab(body, I, preOK, ui); if (ui) ui.rec(); return; }
      if (e.target.closest('[data-unzoom]')) { ST.season = null; chartTab(body, I, preOK, ui); return; }
      var r = e.target.closest('tr[data-season]');
      if (r) { ST.season = +r.dataset.season; chartTab(body, I, preOK, ui); body.querySelector('#gp').scrollIntoView({ block: 'nearest' }); }
    };
    T.pd(I.id).then(function (c) {
      if (!alive(body)) return;
      var gp = body.querySelector('#gp');
      if (!c) { gp.innerHTML = '<div class="empty">' + (T.H.pd ? 'No NBA games on record yet.' : 'No daily history in this build.') + '</div>'; body.querySelector('.gpp').classList.add('nohist'); body.querySelector('.ctl').style.display = 'none'; return; }
      drawMain(body, c, I);
      seasonsPanel(body, c, I);
    }, function () { if (alive(body)) body.querySelector('#gp').innerHTML = '<div class="empty">The history file could not be loaded.</div>'; });
    if (preOK) T.pre(I.id).then(function (c) { if (alive(body) && c) preChart(body.querySelector('#prew'), c); }, function () { });
  }

  function drawMain(body, c, I) {
    var days = c.t, y = netArr(c), R = rangeIdx(days), a = R[0], b = R[1];
    var xs = [], i; for (i = a; i <= b; i++) xs.push(i);
    var sl = function (arr, f) { var o = []; for (var j = a; j <= b; j++) o.push(f ? f(arr[j], j) : arr[j]); return o; };
    var series;
    if (ST.mode === 'od') series = [
      { name: 'Off · 60-day', x: xs, y: sl(c.o), lo: sl(c.o, function (v, j) { return v - c.s[j] * 0.7746; }), hi: sl(c.o, function (v, j) { return v + c.s[j] * 0.7746; }), color: 'var(--am)' },
      { name: 'Def · 60-day', x: xs, y: sl(c.d), lo: sl(c.d, function (v, j) { return v - c.s[j] * 0.6325; }), hi: sl(c.d, function (v, j) { return v + c.s[j] * 0.6325; }), color: 'var(--sky)' }];
    else series = [{ name: 'Net · 60-day', x: xs, y: sl(y), lo: sl(y, function (v, j) { return v - c.s[j]; }), hi: sl(y, function (v, j) { return v + c.s[j]; }), color: 'var(--am)' }];
    var marks = []; for (i = a + 1; i <= b; i++) if (c.tm[i] && c.tm[i - 1] && c.tm[i] !== c.tm[i - 1]) marks.push({ x: i, label: c.tm[i] });
    // the blend (the headline number) as a dotted reference: the line itself is the 60-day rating
    var p = I && I.p, refs = [], bt = 'The blend of the long-memory and one-year ratings: the headline number, used by every board and forecast. The solid line is the 60-day daily rating, which moves faster.';
    if (p && p.bl) refs = ST.mode === 'od' ? [{ v: p.o, label: 'BLEND OFF ' + T.sg(p.o), color: 'var(--am)', tip: bt }, { v: p.d, label: 'BLEND DEF ' + T.sg(p.d), color: 'var(--sky)', tip: bt }]
      : [{ v: T.net(p), label: 'BLEND ' + T.sg(T.net(p)), color: 'var(--tx2)', tip: bt }];
    var gp = body.querySelector('#gp');
    dchart(gp, { series: series, h: chartH(body, 380, 220), area: false, marks: marks, yfmt: function (v) { return T.sg(v, 1); }, xfmt: function (x) { var j = Math.round(x); return days[j] == null ? '' : dfull(dayISO(days[j])) + (c.tm[j] ? ' · ' + c.tm[j] : ''); } }, days, refs);
    // team ribbon under the plot, aligned to T.chart's plot margins (8 left, 48 right)
    var runs = [], s0 = a; for (i = a + 1; i <= b + 1; i++) if (i > b || c.tm[i] !== c.tm[s0]) { runs.push([s0, i - 1, c.tm[s0]]); s0 = i; }
    var tot = Math.max(1, b - a);
    body.querySelector('#rib').innerHTML = runs.map(function (r, k) {
      var w = ((r[1] - r[0] + (k === runs.length - 1 ? 0 : 1)) / tot * 100), col = r[2] ? T.color(r[2]) : 'var(--ln2)';
      return '<span style="width:' + w.toFixed(3) + '%;--tc:' + col + '" data-tip="' + T.esc((r[2] || 'No team') + ' · ' + T.dayY(dayISO(days[r[0]])) + ' – ' + T.dayY(dayISO(days[r[1]])) + ' · ' + (r[1] - r[0] + 1) + ' game days') + '">' + (w > 4 && r[2] ? T.logo(r[2]) + '<b>' + r[2] + '</b>' : '') + '</span>';
    }).join('');
    // range statistics
    var hiI = a, loI = a, sum = 0;
    for (i = a; i <= b; i++) { if (y[i] > y[hiI]) hiI = i; if (y[i] < y[loI]) loI = i; sum += y[i]; }
    var ch = y[b] - y[a];
    var cell = function (l, v, s) { return '<div><span class="lab">' + l + '</span><b>' + v + '</b>' + (s ? '<span class="dim">' + s + '</span>' : '') + '</div>'; };
    body.querySelector('#rst').innerHTML = cell('Open', T.sg(y[a]), dfull(dayISO(days[a]))) + cell('Close', T.sg(y[b]), '60-day ' + PM + c.s[b].toFixed(2)) +
      cell('Change', '<span class="' + T.cls(ch, 0.005) + '">' + T.sg(ch) + '</span>', 'net, open to close') + cell('High', T.sg(y[hiI]), T.dayY(dayISO(days[hiI]))) + cell('Low', T.sg(y[loI]), T.dayY(dayISO(days[loI]))) +
      cell('Average', T.sg(sum / (b - a + 1)), (b - a + 1) + ' game days') + cell('Off / Def', T.sg(c.o[b]) + ' / ' + T.sg(c.d[b]), 'at close');
    body.querySelector('#rsum').innerHTML = (ST.season ? sLabel(ST.season) : ST.range) + ' <span class="' + T.cls(ch, 0.005) + '">' + T.sg(ch) + '</span> <span class="dim">' + T.dayY(dayISO(days[a])) + ' → ' + T.dayY(dayISO(days[b])) + '</span>';
  }

  /* seasons (HP) and team stints under the chart */
  function seasonsPanel(body, c, I) {
    var y = netArr(c), S = [], cur = null, i;
    for (i = 0; i < c.t.length; i++) {
      var s = season(c.t[i]);
      if (!cur || cur.s !== s) { cur = { s: s, a: i, b: i, tms: [], hi: y[i], lo: y[i], sum: 0 }; S.push(cur); }
      cur.b = i; cur.sum += y[i]; cur.hi = Math.max(cur.hi, y[i]); cur.lo = Math.min(cur.lo, y[i]);
      if (c.tm[i] && cur.tms.indexOf(c.tm[i]) < 0) cur.tms.push(c.tm[i]);
    }
    var mx = Math.max.apply(null, y.map(Math.abs)) || 1;
    var hp = '<table class="grid dense"><thead><tr><th>Season</th><th>Team</th><th class="n">Days</th><th class="n">Open</th><th class="n">High</th><th class="n">Low</th><th class="n">Close</th><th class="n">Chg</th><th>Path</th></tr></thead><tbody>' +
      S.slice().reverse().map(function (r) {
        var ch = y[r.b] - y[r.a], on = ST.season === r.s;
        return '<tr data-season="' + r.s + '" class="' + (on ? 'zon' : '') + '" data-tip="Zoom the chart to ' + sLabel(r.s) + '"><td class="mono">' + sLabel(r.s) + '</td><td><span class="tms">' + r.tms.map(function (t) { return T.logo(t) + '<span>' + t + '</span>'; }).join('') + '</span></td><td class="n mu">' + (r.b - r.a + 1) + '</td>' +
          '<td class="n">' + T.sg(y[r.a], 1) + '</td><td class="n">' + T.sg(r.hi, 1) + '</td><td class="n">' + T.sg(r.lo, 1) + '</td><td class="n b">' + T.sg(y[r.b], 1) + '</td><td class="n ' + T.cls(ch, 0.05) + '">' + T.sg(ch, 1) + '</td><td>' + T.spark(y.slice(r.a, r.b + 1), { w: 90, h: 16, base: 0 }) + '</td></tr>';
      }).join('') + '</tbody></table>';
    var st = [], s0 = 0;
    for (i = 1; i <= c.t.length; i++) if (i === c.t.length || c.tm[i] !== c.tm[s0]) { st.push([s0, i - 1, c.tm[s0]]); s0 = i; }
    var sth = '<table class="grid dense"><thead><tr><th>Team</th><th>From</th><th>To</th><th class="n">Days</th><th class="n">Avg net</th><th class="n">Peak</th><th class="n">Exit</th><th></th></tr></thead><tbody>' +
      st.slice().reverse().map(function (r) {
        var sum = 0, pk = -99; for (var j = r[0]; j <= r[1]; j++) { sum += y[j]; pk = Math.max(pk, y[j]); }
        var avg = sum / (r[1] - r[0] + 1);
        return '<tr' + (r[2] ? ' data-href="#/TEAM/' + r[2] + '"' : '') + '><td>' + T.tlink(r[2]) + '</td><td class="mono sm mu">' + T.dayY(dayISO(c.t[r[0]])) + '</td><td class="mono sm mu">' + (r[1] === c.t.length - 1 && I.p ? '<span class="am">now</span>' : T.dayY(dayISO(c.t[r[1]]))) + '</td><td class="n mu">' + (r[1] - r[0] + 1) + '</td>' +
          '<td class="n b">' + T.sg(avg, 1) + '</td><td class="n">' + T.sg(pk, 1) + '</td><td class="n">' + T.sg(y[r[1]], 1) + '</td><td>' + T.dbar(avg, mx, 60) + '</td></tr>';
      }).join('') + '</tbody></table>';
    body.querySelector('#hpw').innerHTML = T.panel({ title: 'Seasons', code: 'HP', right: S.length + ' on record · click to zoom', body: hp, flush: true }) + T.panel({ title: 'Team stints', code: 'TS', right: st.length + ' stint' + (st.length === 1 ? '' : 's'), body: sth, flush: true });
  }

  /* pre-NBA curve: one series per league, runs under five points left out (as the Desk does) */
  function preChart(el, c) {
    var y = c.o.map(function (v, i) { return v + c.d[i]; }), e = c.so.map(function (v, i) { return Math.sqrt(v * v + c.sd[i] * c.sd[i]); });
    var runs = [], a = 0, b, short = [], keep = [], i;
    while (a < c.t.length) { b = a; while (b + 1 < c.t.length && c.lg[b + 1] === c.lg[a] && c.t[b + 1] - c.t[b] <= 45) b++; runs.push([a, b]); a = b + 1; }
    runs.forEach(function (r) { if (r[1] - r[0] + 1 >= 5) for (i = r[0]; i <= r[1]; i++) keep.push(i); else short.push((r[1] - r[0] + 1) + ' ' + (LGN[c.lg[r[0]]] || c.lg[r[0]]) + ' day' + (r[1] > r[0] ? 's' : '') + ' in ' + T.dayN(c.t[r[0]]).slice(0, 4)); });
    if (!keep.length) { if (short.length) el.innerHTML = T.panel({ title: 'Before the NBA', code: 'PRE', body: '<p class="note">Too short to chart: ' + T.esc(short.join('; ')) + '.</p>' }); return; }
    var lgs = {}, xs = keep.map(function (k) { return c.t[k]; });   // samples are fortnightly through the offseason: calendar x
    keep.forEach(function (k) { lgs[c.lg[k]] = 1; });
    var series = Object.keys(lgs).sort().reverse().map(function (L) {
      var pick = function (arr) { return keep.map(function (k) { return c.lg[k] === L ? arr[k] : null; }); };
      return { name: (LGN[L] || L) + (L === 'C' ? ' (exploratory)' : ''), x: xs, y: pick(y), lo: keep.map(function (k) { return c.lg[k] === L ? y[k] - e[k] : null; }), hi: keep.map(function (k) { return c.lg[k] === L ? y[k] + e[k] : null; }), color: L === 'C' ? 'var(--vio)' : 'var(--sky)' };
    });
    var lgTxt = Object.keys(lgs).map(function (L) { return '<span class="tag">' + L + '</span> ' + (LGN[L] || L); }).join('  ');
    el.innerHTML = T.panel({ title: 'Before the NBA', code: 'PRE', right: 'separate estimate, own scale · thru ' + T.day(T.H.pre.asof), cls: 'prep',
      body: '<div class="prek">' + lgTxt + (lgs.C ? '<span class="dim" data-tip="The college translation failed its test and sits too low">college translation is exploratory ⓘ</span>' : '') + (short.length ? '<span class="dim">not charted: ' + T.esc(short.join('; ')) + '</span>' : '') + '</div><div id="prec"></div>' });
    dchart(el.querySelector('#prec'), { series: series, h: chartH(el, 200, 150), yfmt: function (v) { return T.sg(v, 1); }, xfmt: function (x) { var j = 0; while (j < keep.length - 1 && c.t[keep[j + 1]] <= x) j++; return T.dayY(T.dayN(x)) + ' · ' + (LGN[c.lg[keep[j]]] || ''); }, xticks: T.dayTicks });
  }

  /* ---------- 2 Profile ---------- */
  function profile(body, I) {
    var p = I.p, b = p.bl, n = T.net(p), e = T.se(p), t = T.TM[p.t];
    // rating build
    var comp = [];
    if (b) comp = [['Long memory', b[0], b[1], 'Multi-season rating, slow to move'], ['One year', b[2], b[3], 'Rating from the last year of games'], ['60-day', b[4], b[5], 'Recent-form rating; the last day of the chart']];
    comp.push(['Rating', p.o, p.d, b ? 'The blend of the above: the number used everywhere' : 'Current rating', 1]);
    if (p.po != null) comp.push(['Preseason', p.po, p.pd, 'Projection before the season', 2]);
    var mx = Math.max.apply(null, comp.map(function (r) { return Math.max(Math.abs(r[1] + r[2]), 1); }));
    var build = '<table class="grid dense cmp"><thead><tr><th>Component</th><th class="n">Off</th><th class="n">Def</th><th class="n">Net</th><th></th></tr></thead><tbody>' + comp.map(function (r) {
      var nv = r[1] + r[2];
      return '<tr class="' + (r[4] === 1 ? 'hl' : r[4] === 2 ? 'pj' : '') + '" data-tip="' + T.esc(r[3]) + '"><td>' + r[0] + '</td><td class="n ' + T.cls(r[1]) + '">' + T.sg(r[1]) + '</td><td class="n ' + T.cls(r[2]) + '">' + T.sg(r[2]) + '</td><td class="n b">' + T.sg(nv) + (r[4] === 1 ? ' <span class="dim">' + PM + e.toFixed(1) + '</span>' : '') + '</td><td>' + T.dbar(nv, mx, 90) + '</td></tr>';
    }).join('') + '</tbody></table>' +
      '<p class="note">' + (b ? 'The rating blends the long-memory and one-year ratings; the 60-day rating is the chart’s last day. ' : '') + 'Points per 100 possessions; ' + PM + ' is one standard error (off ' + PM + T.fx(p.so, 2) + ', def ' + PM + T.fx(p.sd, 2) + ').' + (p.po != null ? ' Versus preseason: <b class="' + T.cls(n - p.po - p.pd, 0.05) + '">' + T.sg(n - p.po - p.pd) + '</b>.' : '') + '</p>';
    // role & usage
    var scale = function (v, l0, l1, tip) {
      if (v == null) return '<span class="dim">' + D + '</span>';
      var f = Math.max(0, Math.min(1, (v - 1) / 4)) * 100;
      return '<div class="scl" data-tip="' + T.esc(tip) + '"><div class="tr">' + [1, 2, 3, 4, 5].map(function (k) { return '<i style="left:' + ((k - 1) / 4 * 100) + '%"></i>'; }).join('') + '<b style="left:' + f.toFixed(1) + '%"></b><em style="left:' + f.toFixed(1) + '%">' + T.fx(v, 1) + '</em></div><div class="ends"><span>' + l0 + '</span><span>' + l1 + '</span></div></div>';
    };
    var st = status(p);
    var role = '<div class="rl">' +
      '<div><span class="lab">Position</span>' + scale(p.pos, 'PG 1', 'C 5', 'Estimated position on a 1 (point guard) to 5 (center) scale; bucket ' + (p.bk || D)) + '</div>' +
      '<div><span class="lab">Offensive role</span>' + scale(p.role, 'Creator 1', '5 Finisher', 'Estimated offensive role on a 1 to 5 scale') + '</div></div>' +
      '<dl class="kv">' +
      '<dt>Bucket</dt><dd>' + (p.bk || D) + '</dd>' +
      '<dt>Possessions this season</dt><dd>' + p.poss.toLocaleString('en-US') + '</dd>' +
      '<dt>Expected minutes next game</dt><dd>' + (p.e != null ? (p.e * 48).toFixed(1) : D) + '</dd>' +
      '<dt>Chance he plays</dt><dd>' + T.pct(p.pi) + '</dd>' +
      '<dt>Injury report</dt><dd>' + (st ? '<span class="' + st.cls + '">' + T.esc(st.s) + '</span>' + (st.ret ? ' <span class="mu">est. ' + T.day(st.ret) + '</span>' : '') : '<span class="mu">not listed</span>') + '</dd>' +
      '<dt>Age</dt><dd>' + T.fx(p.age, 1) + '</dd>' +
      '<dt>Rank among rated</dt><dd>' + (p.rank ? T.ordinal(p.rank) + ' <span class="mu">of ' + T.POOL.length + '</span>' : '<span class="mu">under 250 poss</span>') + '</dd></dl>';
    // similar players
    var sim = (p.sim || []).filter(function (i) { return T.P[i]; }).map(function (i) { return T.P[i]; });
    var simH = sim.length ? '<table class="grid dense"><thead><tr><th>Player</th><th>Team</th><th>Pos</th><th class="n">Age</th><th class="n">Off</th><th class="n">Def</th><th class="n">Net</th><th class="n">Δ</th><th>Season</th></tr></thead><tbody>' +
      [p].concat(sim).map(function (q, k) {
        var qn = T.net(q), dv = qn - n;
        return '<tr' + (k ? ' data-href="#/PLYR/' + q.id + '"' : ' class="me"') + '><td class="nm">' + (k ? T.plink(q.id, q.n) : '<span class="am">' + T.esc(q.n) + '</span>') + '</td><td>' + T.tlink(q.t) + '</td><td class="mono sm mu">' + (q.bk || D) + '</td><td class="n mu">' + T.fx(q.age, 1) + '</td>' +
          '<td class="n ' + T.cls(q.o) + '">' + T.sg(q.o) + '</td><td class="n ' + T.cls(q.d) + '">' + T.sg(q.d) + '</td><td class="n b">' + T.sg(qn) + '</td><td class="n ' + (k ? T.cls(dv, 0.05) : 'dim') + '">' + (k ? T.sg(dv) : D) + '</td><td>' + T.spark(q.sp, { w: 70, h: 15, base: 0 }) + '</td></tr>';
      }).join('') + '</tbody></table><p class="note pad">Nearest players by offense, defense, position and role. Descriptive, not a projection. <a class="am" href="#/PLYR/' + [p.id].concat(sim.slice(0, 2).map(function (q) { return q.id; })).join('/') + '">Compare with the top two →</a></p>' : '<div class="empty">No similar players listed.</div>';
    // team context
    var teamH = '<div class="empty">No team.</div>', tr = '';
    if (t) {
      var ros = t.roster.filter(function (r) { return r[1] > 0 || r[0] === p.id; }), me = null, totE = 0;
      ros.forEach(function (r) { totE += r[1]; if (r[0] === p.id) me = r; });
      var mxs = Math.max.apply(null, ros.map(function (r) { return r[1]; })) || 1;
      tr = T.logo(p.t) + ' ' + T.esc(t.city + ' ' + t.name) + (t.r ? ' · net ' + T.sg(t.r[0]) + ' · ' + T.ordinal(t.rank) : '');
      teamH = '<div class="tctx"><div><span class="lab">Team net</span><b class="' + T.cls(t.r && t.r[0]) + '">' + (t.r ? T.sg(t.r[0]) : D) + '</b><span class="dim">' + (t.rank ? T.ordinal(t.rank) + ' of 30' : '') + '</span></div>' +
        '<div><span class="lab">Record</span><b>' + t.w + '–' + t.l + '</b><span class="dim">' + (t.pw != null ? T.fx(t.pw, 1) + ' proj. wins' : '') + '</span></div>' +
        '<div><span class="lab">His minutes share</span><b>' + (me ? T.pct(me[1] / 5) : D) + '</b><span class="dim">' + (me ? (me[1] * 48).toFixed(0) + ' of 240 team min' : '') + '</span></div>' +
        '<div><span class="lab">Team rank by net</span><b>' + (function () { var r = ros.filter(function (x) { return T.P[x[0]]; }).sort(function (x, y) { return T.net(T.P[y[0]]) - T.net(T.P[x[0]]); }); for (var i = 0; i < r.length; i++) if (r[i][0] === p.id) return T.ordinal(i + 1); return D; })() + '</b><span class="dim">on the roster</span></div></div>' +
        '<table class="grid dense"><thead><tr><th>Player</th><th>Pos</th><th class="n">Min</th><th>Share</th><th class="n">Plays</th><th class="n">Net</th></tr></thead><tbody>' +
        ros.map(function (r) {
          var q = T.P[r[0]], v = q ? T.net(q) : null, inj = t.inj && t.inj[r[0]], mine = r[0] === p.id;
          return '<tr' + (mine ? ' class="me"' : q ? ' data-href="#/PLYR/' + r[0] + '"' : '') + '><td class="nm">' + (mine ? '<span class="am">' + T.esc(r[8]) + '</span>' : q ? T.plink(r[0], r[8]) : T.esc(r[8])) + (inj ? ' <span class="tag ' + (/out|susp/i.test(inj[0]) ? 'dn' : 'am') + '">' + T.esc(inj[0].toUpperCase()) + '</span>' : '') + '</td><td class="mono sm mu">' + (q && q.bk ? q.bk : D) + '</td>' +
            '<td class="n">' + (r[1] * 48).toFixed(0) + '</td><td><span class="shr"><i style="width:' + (r[1] / mxs * 100).toFixed(1) + '%"></i></span></td><td class="n ' + (r[3] < 0.6 ? 'dn' : 'mu') + '">' + T.pct(r[3]) + '</td><td class="n">' + T.sg(v) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    body.innerHTML = '<div class="pgrid">' +
      T.panel({ title: 'Rating build', code: 'DES', right: 'as of ' + T.day(T.meta.asof), body: build }) +
      T.panel({ title: 'Role and usage', code: 'USE', right: T.esc(p.bk || ''), body: role }) +
      T.panel({ title: 'Similar players', code: 'SIM', right: sim.length + ' nearest', body: simH, flush: true }) +
      T.panel({ title: 'Team context', code: 'TEAM', right: tr, body: teamH, flush: true }) + '</div>';
    body.onclick = null;
  }

  /* ---------- 3 Compare ---------- */
  function compare(body, ids, ui) {
    ids = ids.slice(0, 3);
    var I = ids.map(info);
    var chips = I.map(function (x, k) {
      var rest = ids.filter(function (y) { return y !== x.id; });
      return '<span class="chip" style="--cc:' + CCOL[k] + '"><i></i>' + (k ? T.plink(x.id, x.n) : '<b>' + T.esc(x.n) + '</b>') + (k ? '<a class="x" href="#/PLYR/' + rest.join('/') + '" aria-label="Remove">×</a>' : '') + '</span>';
    }).join('');
    body.innerHTML = '<div class="ctl">' + chips + (ids.length < 3 ? '<span class="srch"><input class="in" id="cq" placeholder="+ Add player to compare" autocomplete="off" spellcheck="false"><span class="qr" id="cqr" hidden></span></span>' : '') +
      '<span class="sp"></span>' + T.seg('rng', ST.range, RANGES.map(function (r) { return [r[0], r[0]]; })) + '</div>' +
      T.panel({ title: 'Net rating overlay', code: 'COMP', right: 'daily net · band ' + PM + '1 SE on ' + T.esc(I[0].n.split(' ').slice(-1)[0]), body: '<div id="cg">' + loading() + '</div>' }) +
      '<div id="ctw"></div>';
    // search
    var q = body.querySelector('#cq'), qr = body.querySelector('#cqr'), hits = [], hi = 0;
    function find(s) {
      s = fold(s.trim().toLowerCase()); if (s.length < 2) return [];
      var out = [];
      T.H.players.forEach(function (p) { if (ids.indexOf(p.id) < 0 && fold(p.n.toLowerCase()).indexOf(s) >= 0) out.push({ id: p.id, n: p.n, d: (p.t || '') + ' · ' + (p.bk || '') + ' ' + T.sg(T.net(p)), w: 1e6 + p.poss }); });
      Object.keys(T.ALL).forEach(function (k) { var r = T.ALL[k]; if (!T.P[k] && ids.indexOf(+k) < 0 && fold(r[1].toLowerCase()).indexOf(s) >= 0) out.push({ id: +k, n: r[1], d: r[2] + '–' + String(r[3] + 1).slice(2) + ' · hist', w: r[5] }); });
      return out.sort(function (a, b) { return b.w - a.w; }).slice(0, 8);
    }
    function paint() { qr.innerHTML = hits.length ? hits.map(function (x, i) { return '<a data-id="' + x.id + '" class="' + (i === hi ? 'on' : '') + '"><span>' + T.esc(x.n) + '</span><span class="d">' + T.esc(x.d) + '</span></a>'; }).join('') : '<div class="empty">No match</div>'; qr.hidden = !q.value.trim(); }
    function add(pid) { ST.refocus = ids.length + 1 < 3; (ui ? ui.go : goFn())('#/PLYR/' + ids.concat([pid]).join('/')); }
    if (q) {
      q.addEventListener('input', function () { hits = find(q.value); hi = 0; paint(); });
      q.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hits.length - 1, hi + 1); paint(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); paint(); }
        else if (e.key === 'Enter' && hits[hi]) { e.preventDefault(); add(hits[hi].id); }
      });
      q.addEventListener('blur', function () { setTimeout(function () { if (qr) qr.hidden = true; }, 150); });
      qr.addEventListener('mousedown', function (e) { var a = e.target.closest('a[data-id]'); if (a) { e.preventDefault(); add(+a.dataset.id); } });
      if (ST.refocus) { ST.refocus = false; setTimeout(function () { q.focus(); }, 0); }
    }
    body.onclick = function (e) { var b = e.target.closest('[data-seg="rng"] button'); if (b) { ST.range = b.dataset.v; ST.season = null; compare(body, ids, ui); if (ui) ui.rec(); } };
    Promise.all(ids.map(function (x) { return T.pd(x).catch(function () { return null; }); })).then(function (cs) {
      if (!alive(body)) return;
      var cg = body.querySelector('#cg');
      var ok = []; cs.forEach(function (c, k) { if (c) ok.push({ c: c, k: k, I: I[k] }); });
      if (!ok.length) { cg.innerHTML = '<div class="empty">No daily history for these players.</div>'; return; }
      // union of days, index space
      var seen = {}, days = [];
      ok.forEach(function (o) { o.c.t.forEach(function (t) { if (!seen[t]) { seen[t] = 1; days.push(t); } }); });
      days.sort(function (a, b) { return a - b; });
      var pos = {}; days.forEach(function (t, i) { pos[t] = i; });
      var R = rangeIdx(days), a = R[0], b = R[1], xs = []; for (var i = a; i <= b; i++) xs.push(i);
      var series = ok.map(function (o, j) {
        var yv = {}, sv = {}; o.c.t.forEach(function (t, i) { yv[pos[t]] = o.c.o[i] + o.c.d[i]; sv[pos[t]] = o.c.s[i]; });
        var Y = xs.map(function (x) { return yv[x] == null ? null : yv[x]; });
        var sr = { name: o.I.n, x: xs, y: Y, color: CCOL[o.k], w: o.k ? 1.4 : 1.8 };
        if (j === 0) { sr.lo = xs.map(function (x) { return yv[x] == null ? null : yv[x] - sv[x]; }); sr.hi = xs.map(function (x) { return yv[x] == null ? null : yv[x] + sv[x]; }); }
        return sr;
      });
      dchart(cg, { series: series, h: chartH(body, 360, 220), area: false, yfmt: function (v) { return T.sg(v, 1); }, xfmt: function (x) { var t = days[Math.round(x)]; return t == null ? '' : T.dayY(dayISO(t)); } }, days);
      // side-by-side sheet
      var col = function (o) {
        var c = o.c, y = netArr(c), n = y.length - 1, hiI = 0, loI = 0, sum = 0, inR = [];
        y.forEach(function (v, i) { if (v > y[hiI]) hiI = i; if (v < y[loI]) loI = i; sum += v; if (pos[c.t[i]] >= a && pos[c.t[i]] <= b) inR.push(i); });
        var p = o.I.p, ch = inR.length > 1 ? y[inR[inR.length - 1]] - y[inR[0]] : null;
        return {
          team: p ? T.tlink(p.t) : (c.tm[n] ? T.tlink(c.tm[n]) + ' <span class="dim">last</span>' : D), pos: p ? (p.bk || D) + ' <span class="dim">' + T.fx(p.pos, 1) + '</span>' : D, age: p ? T.fx(p.age, 1) : D,
          net: p ? '<b>' + T.sg(T.net(p)) + '</b> <span class="dim">' + PM + T.se(p).toFixed(1) + '</span>' : '<span class="dim">hist.</span> ' + T.sg(y[n]),
          off: p ? '<span class="' + T.cls(p.o) + '">' + T.sg(p.o) + '</span>' : T.sg(c.o[n]), def: p ? '<span class="' + T.cls(p.d) + '">' + T.sg(p.d) + '</span>' : T.sg(c.d[n]),
          rank: p && p.rank ? T.ordinal(p.rank) : D, poss: p ? p.poss.toLocaleString('en-US') : D, min: p && p.e != null ? (p.e * 48).toFixed(0) : D, role: p && p.role != null ? T.fx(p.role, 1) : D,
          rch: ch == null ? D : '<span class="' + T.cls(ch, 0.005) + '">' + T.sg(ch) + '</span>',
          peak: T.sg(y[hiI]) + ' <span class="dim">' + dayISO(c.t[hiI]).slice(0, 4) + '</span>', low: T.sg(y[loI]) + ' <span class="dim">' + dayISO(c.t[loI]).slice(0, 4) + '</span>',
          avg: T.sg(sum / y.length), days: y.length.toLocaleString('en-US'), span: dayISO(c.t[0]).slice(0, 4) + '–' + dayISO(c.t[n]).slice(0, 4),
          spark: T.spark(y.slice(Math.max(0, n - 120)), { w: 110, h: 18, base: 0, color: CCOL[o.k] })
        };
      };
      var C = ok.map(col), L = [['Team', 'team'], ['Pos', 'pos'], ['Age', 'age'], ['Net', 'net'], ['Off', 'off'], ['Def', 'def'], ['Rank', 'rank'], ['Poss', 'poss'], ['Exp. min', 'min'], ['Off. role', 'role'], ['Range chg', 'rch'], ['Career peak', 'peak'], ['Career low', 'low'], ['Career avg', 'avg'], ['Game days', 'days'], ['On record', 'span'], ['Last 120 days', 'spark']];
      body.querySelector('#ctw').innerHTML = T.panel({ title: 'Side by side', code: 'CMP', right: 'range: ' + (ST.season ? sLabel(ST.season) : ST.range), flush: true,
        body: '<table class="grid dense sbs"><thead><tr><th></th>' + ok.map(function (o) { return '<th class="n"><span class="cdot" style="background:' + CCOL[o.k] + '"></span>' + T.esc(o.I.n) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          L.map(function (r) { return '<tr><td class="lab">' + r[0] + '</td>' + C.map(function (c) { return '<td class="n">' + c[r[1]] + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' });
    });
  }

  /* ================= CSS ================= */
  function css() {
    if (document.getElementById('css-PLYR')) return;
    var s = document.createElement('style'); s.id = 'css-PLYR';
    s.textContent = [
      '.v-PLYR .vh .sub a{color:var(--tx2)} .v-PLYR .vh .sub a:hover{color:var(--am)} .v-PLYR .vh .sub i{font-style:normal;color:var(--dim);margin:0 7px}',
      '.v-PLYR .vh .sub .tag{vertical-align:0}',
      /* quote strip */
      '.v-PLYR .qt{display:flex;align-items:stretch;background:var(--pn);border:1px solid var(--ln);border-top:1px solid var(--amln);margin-bottom:10px;min-height:86px;overflow:hidden}',
      '.v-PLYR .qt>div{padding:10px 16px;border-right:1px solid var(--ln);display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0}',
      '.v-PLYR .qt>div:last-child{border-right:0}',
      '.v-PLYR .qid{flex-direction:row!important;align-items:center;gap:12px!important;padding-right:20px!important;background:linear-gradient(90deg,#ffffff06,transparent)}',
      '.v-PLYR .qid .tri{font:600 22px/1 var(--mono);letter-spacing:.02em}',
      '.v-PLYR .qid .s,.v-PLYR .qc .s{font:10.5px var(--mono);color:var(--mu);white-space:nowrap}',
      '.v-PLYR .qlogo{display:block;line-height:0}',
      '.v-PLYR .qpx{min-width:220px}',
      '.v-PLYR .qpx .last{font:600 38px/1 var(--mono);letter-spacing:-.03em;white-space:nowrap} .v-PLYR .qpx .last .dim{font-size:13px;letter-spacing:0;font-weight:500;margin-left:6px}',
      '.v-PLYR .qpx .s{display:flex;gap:6px;align-items:baseline} .v-PLYR .qpx .s b{font-weight:600;color:var(--tx)} .v-PLYR .qpx .s>span:first-child{color:var(--tx2);margin-right:6px}',
      '.v-PLYR .qc .v{font:600 22px/1.05 var(--mono);letter-spacing:-.02em;white-space:nowrap} .v-PLYR .qc .v small{font-size:12px;color:var(--mu);font-weight:500} .v-PLYR .qc .v.sm2{font-size:15px} .v-PLYR .qc .v.sm2 .mu{font-size:10.5px;font-weight:400}',
      '.v-PLYR .qod{min-width:250px} .v-PLYR .odr{display:grid;grid-template-columns:30px 54px 46px auto auto;align-items:center;gap:6px;font:12px var(--mono)} .v-PLYR .odr .k{color:var(--mu);font-size:10px;letter-spacing:.08em} .v-PLYR .odr b{font-weight:600;font-size:15px}',
      '.v-PLYR .qst{margin-left:auto;align-items:flex-end;text-align:right} .v-PLYR .qst .tag{align-self:flex-end}',
      /* blend headline + its 60-day companion; since-last-visit marks */
      '.v-PLYR .qrow{display:flex;align-items:flex-end;gap:14px}',
      '.v-PLYR .q60{display:grid;grid-template-columns:auto auto;column-gap:6px;align-items:baseline;padding:0 0 3px 12px;border-left:1px solid var(--ln2);cursor:help;white-space:nowrap}',
      '.v-PLYR .q60 span{grid-column:1/3;font:600 9px var(--mono);letter-spacing:.1em;color:var(--mu)} .v-PLYR .q60 b{font:600 15px/1.1 var(--mono);color:var(--tx)} .v-PLYR .q60 em{font:10.5px var(--mono);font-style:normal;color:var(--dim)}',
      '.v-PLYR .qc .lab .dl,.v-PLYR .qd .dl{margin-left:4px;letter-spacing:0;text-transform:none} .v-PLYR .qd{font:10.5px var(--mono);text-align:right}',
      /* chart layer: season dividers, season labels, the blend reference */
      '.v-PLYR .ch line.sdiv{stroke:var(--ln2);stroke-width:1;shape-rendering:crispEdges}',
      '.v-PLYR .ch text.tk.stk{fill:var(--tx2);font-weight:600}',
      '.v-PLYR .ch line.ref{stroke-width:1.2;stroke-dasharray:1 3;stroke-linecap:round}',
      '.v-PLYR .ch text.refl{font:600 9.5px var(--mono);letter-spacing:.08em;paint-order:stroke;stroke:var(--pn);stroke-width:4px;stroke-linejoin:round;cursor:help}',
      '.v-PLYR .kh{font:10px var(--mono);color:var(--dim);display:inline-flex;gap:3px;align-items:center} .v-PLYR .kh kbd+kbd{margin-left:0} .v-PLYR .kh kbd:nth-of-type(3){margin-left:8px}',
      '@media (max-width:1400px){.v-PLYR .qt>div{padding:10px 12px}.v-PLYR .qt .qc:nth-child(7){display:none}}',
      '@media (max-width:1250px){.v-PLYR .qt .qc:nth-child(6),.v-PLYR .qt .qc:nth-child(5){display:none}.v-PLYR .qpx .last{font-size:32px}}',
      /* controls */
      '.v-PLYR .ctl{display:flex;align-items:center;gap:10px;margin:0 0 8px;flex-wrap:wrap}',
      '.v-PLYR .ctl .sp{flex:1} .v-PLYR .rsum{color:var(--tx2)} .v-PLYR .zt{display:inline-flex;gap:6px;align-items:center;line-height:20px} .v-PLYR .zt button{color:var(--am);font:600 12px var(--mono)}',
      /* chart panel */
      '.v-PLYR .gpp .pb{padding:8px 10px 10px} .v-PLYR #gp{min-height:380px} .v-PLYR .gpp.nohist #gp{min-height:0}',
      '.v-PLYR .rib{display:flex;height:16px;margin:4px 48px 0 8px;gap:1px} .v-PLYR .rib:empty{display:none}',
      '.v-PLYR .rib span{position:relative;display:flex;align-items:center;gap:4px;padding-left:4px;overflow:hidden;background:color-mix(in srgb,var(--tc) 38%,#15151a);border-top:2px solid var(--tc);font:600 9.5px var(--mono);letter-spacing:.05em;color:var(--tx);min-width:2px}',
      '.v-PLYR .rib .lg{width:11px;height:11px;vertical-align:0}',
      '.v-PLYR .rst{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid var(--ln);margin:10px -10px -10px}',
      '.v-PLYR .rst>div{padding:7px 10px;border-right:1px solid var(--ln);display:flex;flex-direction:column;gap:2px;min-width:0} .v-PLYR .rst>div:last-child{border-right:0}',
      '.v-PLYR .rst b{font:600 14px var(--mono)} .v-PLYR .rst .dim{font:10px var(--mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.v-PLYR .rst:empty{display:none}',
      '.v-PLYR .ld{display:flex;align-items:center;justify-content:center;gap:5px;height:380px;font:11px var(--mono);color:var(--mu)} .v-PLYR .ld i{width:5px;height:14px;background:var(--am);animation:plb 1s ease-in-out infinite} .v-PLYR .ld i:nth-child(2){animation-delay:.15s} .v-PLYR .ld i:nth-child(3){animation-delay:.3s} .v-PLYR .ld span{margin-left:8px;letter-spacing:.08em;text-transform:uppercase}',
      '@keyframes plb{0%,100%{opacity:.15;transform:scaleY(.6)}50%{opacity:1;transform:scaleY(1)}}',
      '.v-PLYR .hp{margin-top:10px} .v-PLYR .hp .pb{max-height:330px}',
      '.v-PLYR tr[data-season]{cursor:pointer} .v-PLYR tr.zon{background:var(--am2)!important;box-shadow:inset 2px 0 0 var(--am)}',
      '.v-PLYR .tms{display:inline-flex;gap:5px;align-items:center;font:600 11px var(--mono)} .v-PLYR .tms span+.lg{margin-left:6px}',
      '.v-PLYR #prew .pn{margin-top:10px} .v-PLYR .prek{display:flex;gap:16px;align-items:center;font:11px var(--mono);color:var(--tx2);margin-bottom:4px;flex-wrap:wrap}',
      '.v-PLYR .prep .ch .lg2{left:auto;right:56px}',
      /* profile */
      '.v-PLYR .pgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}',
      '@media (max-width:1100px){.v-PLYR .pgrid{grid-template-columns:1fr}}',
      '.v-PLYR table.cmp tr.hl td{background:var(--am2);font-weight:600} .v-PLYR table.cmp tr.hl td:first-child{box-shadow:inset 2px 0 0 var(--am);color:var(--am)} .v-PLYR table.cmp tr.pj td{color:var(--mu)}',
      '.v-PLYR .rl{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:4px 0 14px}',
      '.v-PLYR .scl{margin-top:22px} .v-PLYR .scl em{position:absolute;bottom:9px;transform:translateX(-50%);font:600 12px var(--mono);color:var(--am);font-style:normal} .v-PLYR .scl .tr{position:relative;height:10px;border-bottom:1px solid var(--ln2)} .v-PLYR .scl .tr i{position:absolute;bottom:-1px;width:1px;height:6px;background:var(--ln2)} .v-PLYR .scl .tr b{position:absolute;bottom:-4px;width:9px;height:9px;margin-left:-4.5px;background:var(--am);transform:rotate(45deg);box-shadow:0 0 0 3px var(--pn)}',
      '.v-PLYR .scl .ends{display:flex;justify-content:space-between;font:10px var(--mono);color:var(--mu);margin-top:6px} ',
      '.v-PLYR .kv{font-size:12px;border-top:1px solid var(--ln);padding-top:8px;gap:5px 14px}',
      '.v-PLYR tr.me td{background:var(--am2)} .v-PLYR tr.me td:first-child{box-shadow:inset 2px 0 0 var(--am)}',
      '.v-PLYR td.nm{max-width:210px;overflow:hidden;text-overflow:ellipsis}',
      '.v-PLYR .note.pad{padding:2px 10px 8px}',
      '.v-PLYR .tctx{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid var(--ln)} .v-PLYR .tctx>div{padding:8px 10px;border-right:1px solid var(--ln);display:flex;flex-direction:column;gap:2px} .v-PLYR .tctx>div:last-child{border-right:0} .v-PLYR .tctx b{font:600 16px var(--mono)} .v-PLYR .tctx .dim{font:10px var(--mono)}',
      '.v-PLYR .shr{display:inline-block;width:80px;height:6px;background:var(--ln);vertical-align:1px} .v-PLYR .shr i{display:block;height:100%;background:var(--tx2)} .v-PLYR tr.me .shr i{background:var(--am)}',
      /* compare */
      '.v-PLYR .chip{display:inline-flex;align-items:center;gap:7px;height:24px;padding:0 9px;border:1px solid var(--ln2);background:var(--pn);font:12px var(--sans)} .v-PLYR .chip>i{width:10px;height:3px;background:var(--cc)} .v-PLYR .chip .x{color:var(--mu);font:14px var(--mono);margin-left:2px} .v-PLYR .chip .x:hover{color:var(--dn)}',
      '.v-PLYR .srch{position:relative} .v-PLYR .srch .in{width:230px;height:24px} .v-PLYR .qr{position:absolute;z-index:5;top:27px;left:0;width:320px;background:var(--pn);border:1px solid var(--ln2);box-shadow:0 18px 40px #000a}',
      '.v-PLYR .qr a{display:flex;justify-content:space-between;gap:10px;padding:5px 10px;cursor:pointer;border-left:2px solid transparent} .v-PLYR .qr a.on,.v-PLYR .qr a:hover{background:var(--pn2);border-left-color:var(--am);color:var(--tx)} .v-PLYR .qr .d{font:11px var(--mono);color:var(--mu)} .v-PLYR .qr .empty{padding:10px}',
      '.v-PLYR #ctw .pn{margin-top:10px} .v-PLYR table.sbs{width:auto;min-width:640px} .v-PLYR table.sbs td.lab{width:130px} .v-PLYR table.sbs th.n,.v-PLYR table.sbs td.n{min-width:190px;padding-left:28px} .v-PLYR table.sbs th{text-transform:none;letter-spacing:0;font:600 11.5px var(--sans);color:var(--tx)} .v-PLYR .cdot{display:inline-block;width:10px;height:3px;margin-right:7px;vertical-align:3px}',
      '.v-PLYR table.sbs td.n{font-size:12.5px} .v-PLYR table.sbs a.tm{justify-content:flex-end}',
      /* leaderboard */
      '.v-PLYR .lbbar{display:flex;align-items:center;gap:10px;margin-bottom:10px} .v-PLYR .lbbar .sp{flex:1}',
      '.v-PLYR table.lb td{height:25px}',
      /* workspace pane (~760 x 440): keep the quote, the chart and the numbers; drop the secondary cells */
      '@container pane (max-width: 900px) {' +
        '.v-PLYR .qt{min-height:0;margin-bottom:6px} .v-PLYR .qt>div{padding:7px 10px} .v-PLYR .qt .qid,.v-PLYR .qt .qc:nth-child(n+5):not(.qst){display:none}' +
        '.v-PLYR .qpx{min-width:0} .v-PLYR .qpx .last{font-size:28px} .v-PLYR .qrow{gap:10px} .v-PLYR .q60{padding-left:9px} .v-PLYR .q60 b{font-size:13px}' +
        '.v-PLYR .qod{min-width:0} .v-PLYR .odr{grid-template-columns:28px 50px 40px auto} .v-PLYR .odr .db,.v-PLYR .odr .dim{display:none} .v-PLYR .qc .v{font-size:18px} .v-PLYR .qst .s{display:none}' +
        '.v-PLYR .ctl{gap:6px;margin-bottom:6px} .v-PLYR .rsum,.v-PLYR .kh{display:none}' +
        '.v-PLYR #gp{min-height:220px} .v-PLYR .ld{height:220px} .v-PLYR .gpp .pb{padding:6px 8px 8px}' +
        '.v-PLYR .rst{grid-template-columns:repeat(3,minmax(0,1fr));margin:8px -8px -8px} .v-PLYR .rst>div:nth-child(7){display:none} .v-PLYR .rst>div:nth-child(-n+3){border-bottom:1px solid var(--ln)} .v-PLYR .rst>div:nth-child(3){border-right:0} .v-PLYR .rst>div{padding:5px 8px}' +
        '.v-PLYR .pgrid{grid-template-columns:1fr} .v-PLYR .tctx{grid-template-columns:repeat(2,1fr)} .v-PLYR .rl{gap:12px}' +
        '.v-PLYR table.lb th:nth-child(4),.v-PLYR table.lb td:nth-child(4),.v-PLYR table.lb th:nth-child(5),.v-PLYR table.lb td:nth-child(5),.v-PLYR table.lb th:nth-child(6),.v-PLYR table.lb td:nth-child(6),.v-PLYR table.lb th:nth-child(11),.v-PLYR table.lb td:nth-child(11){display:none} .v-PLYR .lbbar>.mu{display:none}' +
        '.v-PLYR table.sbs{min-width:0;width:100%} .v-PLYR table.sbs th.n,.v-PLYR table.sbs td.n{min-width:0;padding-left:10px} .v-PLYR table.sbs td.lab{width:90px} .v-PLYR .srch .in{width:170px}' +
      '}',
      '@container pane (max-width: 640px) {' +
        '.v-PLYR table.lb th:nth-child(7),.v-PLYR table.lb td:nth-child(7),.v-PLYR table.lb th:nth-child(12),.v-PLYR table.lb td:nth-child(12),.v-PLYR table.lb th:nth-child(13),.v-PLYR table.lb td:nth-child(13),.v-PLYR table.lb td.b .dim{display:none}' +
      '}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
