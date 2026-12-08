/* Hoops Terminal 3 components (window.UI, also T.ui). Most return HTML strings so pages compose them in templates;
   SVG charts that need a pixel width take o.w (use UI.mount(el, w => ...) to re-render on resize). Colours are CSS
   variables only, so both themes work. Signatures and examples: COMPONENTS.md. Gallery: #/kit. */
(function () {
  'use strict';
  var U = window.UI = T.ui = {}, esc = T.esc, DASH = '—';
  var ZONES = U.ZONES = [['rim', 'Rim'], ['paint', 'Paint'], ['mid', 'Mid-range'], ['c3', 'Corner 3'], ['ab3', 'Above-break 3']];

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v) { return v != null && !isNaN(v); }
  U.nice = function (r) { var p = Math.pow(10, Math.floor(Math.log10(r || 1))), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
  U.ticks = function (lo, hi, n) { var st = U.nice((hi - lo) / (n || 5)), out = [], v; for (v = Math.ceil(lo / st) * st; v <= hi + st * 1e-9; v += st) out.push(+v.toFixed(10)); return out; };
  /* diverging colour for a difference d (e.g. FG% minus league), saturating at ±max: red ← neutral → green */
  U.divColor = function (d, max) {
    if (!num(d)) return 'var(--neu)';
    var t = clamp(d / (max || 1), -1, 1), p = Math.round(Math.abs(t) * 100);
    return 'color-mix(in oklab, var(' + (t >= 0 ? '--up' : '--dn') + ') ' + p + '%, var(--neu))';
  };
  /* ---------- heat scale (G4): continuous, theme-aware cell backgrounds ----------
     UI.heat(v, domain, o) -> 'background:…' (an inline style; '' for null / dead-centre values)
       domain [lo, mid, hi] = diverging (red below mid ← neutral → green above), [lo, hi] = sequential (accent ramp)
       o: {inv (lower is better: flip red/green), max (strongest wash %, default 46), color (sequential token, default '--am'),
           gamma (default .9)}
     The wash is the theme's --up / --dn / accent mixed into transparent, so it sits on either theme's card and text stays
     readable at the strong end. UI.heatT(v, domain, o) -> the position in [-1, 1] (diverging) or [0, 1] (sequential).
     UI.heatLegend(domain, o, fmt) -> a small gradient key. In UI.table a column takes heat: 'auto' | [lo, mid, hi] |
     {domain, inv, seq, max} | fn(v, row) -> style ('auto' = 5th / 50th / 95th percentile of the column, diverging). */
  U.heatT = function (v, d) {
    if (!num(v) || !d || d.length < 2) return null;
    if (d.length === 2) return d[1] === d[0] ? 0 : clamp((v - d[0]) / (d[1] - d[0]), 0, 1);
    var lo = d[0], mid = d[1], hi = d[2];
    return v >= mid ? (hi === mid ? 0 : clamp((v - mid) / (hi - mid), 0, 1)) : (mid === lo ? 0 : -clamp((mid - v) / (mid - lo), 0, 1));
  };
  U.heatColor = function (v, d, o) {
    o = o || {}; var t = U.heatT(v, d); if (t == null) return null;
    var mx = o.max || 46, g = o.gamma || 0.9;
    if (d.length === 2) { if (o.inv) t = 1 - t; if (t < 0.02) return null; return 'color-mix(in oklab, var(' + (o.color || '--am') + ') ' + (mx * Math.pow(t, g)).toFixed(1) + '%, transparent)'; }
    if (o.inv) t = -t;
    if (Math.abs(t) < 0.04) return null;
    return 'color-mix(in oklab, var(' + (t > 0 ? '--up' : '--dn') + ') ' + (mx * Math.pow(Math.abs(t), g)).toFixed(1) + '%, transparent)';
  };
  U.heat = function (v, d, o) { var c = U.heatColor(v, d, o); return c ? 'background:' + c : ''; };
  U.heatLegend = function (d, o, fmt) {
    o = o || {}; fmt = fmt || function (v) { return T.fx(v, 1); };
    var seq = d.length === 2, stops = [], i;
    for (i = 0; i <= 10; i++) { var v = seq ? d[0] + (d[1] - d[0]) * i / 10 : i <= 5 ? d[0] + (d[1] - d[0]) * i / 5 : d[1] + (d[2] - d[1]) * (i - 5) / 5; stops.push((U.heatColor(v, d, o) || 'transparent') + ' ' + i * 10 + '%'); }
    return '<span class="hlg"><span>' + esc(fmt(d[0])) + '</span><i style="background:linear-gradient(90deg,' + stops.join(',') + ')"></i><span>' + esc(fmt(d[d.length - 1])) + '</span>' + (o.label ? '<em>' + esc(o.label) + '</em>' : '') + '</span>';
  };

  /* percentile tone: 'up' (>= 70), 'dn' (<= 30), '' */
  U.tone = function (p) { return !num(p) ? '' : p >= 70 ? 'up' : p <= 30 ? 'dn' : ''; };
  U.signTone = function (v, eps) { return T.cls(v, eps); };
  /* 'a', 'a and b', 'a, b and c' */
  U.list = function (a) { a = a.filter(Boolean); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  U.asof = function (d, pre) { return '<span class="asof">' + (pre == null ? 'as of ' : pre) + esc(T.day(d)) + '</span>'; };
  U.empty = function (title, msg) { return '<div class="empty">' + (title ? '<b>' + title + '</b>' : '') + (msg || '') + '</div>'; };
  U.skel = function (h) { return '<div class="skel"' + (h ? ' style="height:' + h + 'px"' : '') + '></div>'; };
  /* render fn(width) into el now and again whenever el's width changes; returns a stop function */
  U.mount = function (el, fn) {
    if (!el) return function () { };
    var lastW = 0, ro = null;
    function draw() { var w = el.clientWidth || 600; if (Math.abs(w - lastW) < 4) return; lastW = w; el.innerHTML = fn(w); }
    draw();
    if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!el.isConnected) { ro.disconnect(); return; } draw(); }); ro.observe(el); }
    return function () { if (ro) ro.disconnect(); };
  };

  /* ---------- section: heavy rule + mono caps label + editorial headline ----------
     UI.section({label: 'Shooting <i>· 2026-27</i>', meta: 'thru 3 Dec', head: 'Takes 45% of his shots at the rim.', right, body, id, cls}) */
  var SXN = 0;
  U.section = function (o) {
    var hid = (o.id || 'sx' + (++SXN)) + '-h';   // the label is the section's h2 (same look as before: .sxl); the section is named by it
    return '<section class="sx' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + ' aria-labelledby="' + hid + '"><header class="sxh"><h2 class="sxl" id="' + hid + '">' + (o.label || '') + '</h2>' +
      (o.meta ? '<span class="sxm">' + o.meta + '</span>' : '') + (o.right ? '<span class="sxr">' + o.right + '</span>' : '') + '</header>' +
      (o.head ? '<p class="sxhl">' + o.head + '</p>' : '<div style="height:14px"></div>') + '<div class="sxb">' + (o.body || '') + '</div></section>';
  };
  /* ---------- fold: collapsible secondary material (round 3) ----------
     UI.fold({label, body, open, count, meta, id, cls}) -> a <details> in the terminal idiom: hairline, mono caps label, amber +/−,
     optional count after the label and meta at the right. With an id the open state is remembered for the session.
     Use it to keep information reachable while moving it out of the first read (zone tables, deep bench, methods notes).
     UI.more = UI.fold (alias). */
  var FOLDK = 'hd.fold.';
  U.fold = function (o) {
    o = o || {}; var open = !!o.open;
    if (o.id) { try { var v = sessionStorage.getItem(FOLDK + o.id); if (v != null) open = v === '1'; } catch (e) { } }
    return '<details class="fold' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' data-fold="' + esc(o.id) + '"' : '') + (open ? ' open' : '') + '><summary><span>' + (o.label || 'More') + '</span>' +
      (o.count != null && o.count !== '' ? '<span class="fc2">' + o.count + '</span>' : '') + (o.meta ? '<span class="fm">' + o.meta + '</span>' : '') + '</summary><div class="foldb">' + (o.body || '') + '</div></details>';
  };
  U.more = U.fold;
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.matches && d.matches('details.fold[data-fold]')) { try { sessionStorage.setItem(FOLDK + d.getAttribute('data-fold'), d.open ? '1' : '0'); } catch (x) { } } }, true);

  /* ---------- card: UI.card({title, meta, body, flush, cls, href, style}) ---------- */
  U.card = function (o) {
    var tag = o.href ? 'a' : 'div';
    return '<' + tag + ' class="cd' + (o.flush ? ' flush' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.href ? ' href="' + esc(o.href) + '"' : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' +
      (o.title || o.meta ? '<div class="cdh"><h3>' + (o.title || '') + '</h3>' + (o.meta ? '<span class="m">' + o.meta + '</span>' : '') + '</div>' : '') +
      '<div class="cdb">' + (o.body || '') + '</div></' + tag + '>';
  };

  /* ---------- stat tiles: DEPRECATED (round 2, G2) ----------
     Andrew: box rows of stat tiles are clunky. Use the hero line instead: T.page({…, nums: […]}), UI.hero(o) or UI.inums(items).
     Kept only so unported pages still render; with ?dev every tile row is outlined red and logged once.
     UI.tile({label, value, unit, sub (html), tone: 'up'|'dn'|'am', pct (0–100: adds a dot track), href, tip})
     UI.tiles([tile, …]) -> one hairline-separated row that wraps */
  U.tile = function (o) {
    var tag = o.href ? 'a' : 'div';
    return '<' + tag + ' class="tl' + (o.tone ? ' ' + o.tone : '') + '"' + (o.href ? ' href="' + esc(o.href) + '"' : '') + (o.tip ? ' data-tip="' + esc(o.tip) + '"' : '') + '>' +
      '<div class="tll">' + (o.label || '') + '</div><div class="tlv">' + (o.value == null ? DASH : o.value) + (o.unit ? '<small>' + o.unit + '</small>' : '') + '</div>' +
      (o.sub ? '<div class="tls2">' + o.sub + '</div>' : '') + (o.pct !== undefined ? U.track(o.pct) : '') + '</' + tag + '>';
  };
  var DEV = /[?&]dev\b/.test(location.search), warned = {};
  U.dev = DEV;
  U.tiles = function (a) {
    if (DEV && !warned.tiles) { warned.tiles = 1; console.warn('UI.tiles is deprecated (G2): use T.page({nums}) / UI.hero / UI.inums'); }
    return '<div class="tls' + (DEV ? ' depr' : '') + '">' + a.map(U.tile).join('') + '</div>';
  };

  /* ---------- hero line (G2): big numbers set inline in type, replacing stat-tile rows ----------
     item: {v (value html), l (label after the number: 'pts'), pre (label before: 'Net'), rank (n -> '(3rd)'), of (pool size:
            tints the rank in the top/bottom fifth), tone ('up'|'dn'|'am' colours the number), sub (small note after), href, tip}
     UI.inums(items, {size: 'lg'|'md'|'sm'}) -> one wrapping line: '24.1 pts · 7.3 reb · 61.2% TS · +4.8 rating (3rd)'
     UI.hero({lead (UI.face / UI.crest), kicker (small line above the name), name, href, nums, note (one sentence), right, tri (wash)})
     UI.rank(n, of) -> '<span class="rk">(3rd)</span>' (same as T.rk) */
  U.rank = function (n, of) { return T.rk(n, of); };
  U.inum = function (x) {
    if (!x) return '';
    var tag = x.href ? 'a' : 'span';
    return '<' + tag + ' class="inum' + (x.tone ? ' ' + x.tone : '') + '"' + (x.href ? ' href="' + esc(x.href) + '"' : '') + (x.tip ? ' data-tip="' + esc(x.tip) + '"' : '') + '>' +
      (x.pre ? '<i class="ip">' + x.pre + '</i>' : '') + '<b>' + (x.v == null || x.v === '' ? DASH : x.v) + '</b>' + (x.l ? '<i>' + x.l + '</i>' : '') +
      (x.rank != null ? T.rk(x.rank, x.of) : '') + (x.sub ? '<small>' + x.sub + '</small>' : '') + '</' + tag + '>';
  };
  U.inums = function (items, o) { o = o || {}; return '<div class="inums in-' + (o.size || 'md') + '">' + (items || []).filter(Boolean).map(U.inum).join('') + '</div>'; };
  U.hero = function (o) {
    var col = o.tri && T.TM[o.tri] ? T.color(o.tri) : null, nm = o.href ? '<a href="' + esc(o.href) + '">' + o.name + '</a>' : o.name;
    return '<div class="hero"' + (col ? ' style="--tc:' + col + '"' : '') + '>' + (o.lead ? '<div class="hero-l">' + o.lead + '</div>' : '') +
      '<div class="hero-m">' + (o.kicker ? '<div class="hero-k">' + o.kicker + '</div>' : '') + (o.name ? '<div class="hero-n">' + nm + '</div>' : '') +
      (o.nums ? U.inums(o.nums, { size: o.size || 'lg' }) : '') + (o.note ? '<p class="hero-note">' + o.note + '</p>' : '') + '</div>' +
      (o.right ? '<div class="hero-r">' + o.right + '</div>' : '') + '</div>';
  };

  /* ---------- percentile rows (btb): label · value · 4-segment track with a dot · percentile ----------
     UI.track(pct) -> the track alone (pct null -> empty track)
     UI.pctRows([{name: 'Scoring', rows: [{label, value (string), pct (0–100 | null), tip, href, neu}]}])
     neu: true for role / volume stats (usage, 3PA rate, touches, speed …): the dot and percentile stay neutral, never green/red */
  U.track = function (p, neu) {
    var dot = num(p) ? '<b class="' + (neu ? '' : U.tone(p)) + '" style="left:' + clamp(p, 1.5, 98.5).toFixed(1) + '%"></b>' : '';
    return '<span class="trk"><s></s><s></s><s></s><s></s>' + dot + '</span>';
  };
  U.pctRow = function (r) {
    var tag = r.href ? 'a' : 'div', p = r.pct;
    return '<' + tag + ' class="pr' + (r.neu ? ' neu' : '') + '"' + (r.href ? ' href="' + esc(r.href) + '"' : '') + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '><span class="prl">' + esc(r.label) + '</span><span class="prv">' + (r.value == null ? DASH : r.value) + '</span>' +
      U.track(p, r.neu) + '<span class="prp ' + (r.neu ? '' : U.tone(p)) + '">' + (num(p) ? Math.round(p) : DASH) + '</span></' + tag + '>';
  };
  U.pctRows = function (groups) {
    return groups.filter(function (g) { return g.rows && g.rows.length; }).map(function (g) { return '<div class="prg">' + (g.name ? '<h4>' + esc(g.name) + '</h4>' : '') + g.rows.map(U.pctRow).join('') + '</div>'; }).join('');
  };

  /* ---------- beeswarm (SVG, needs w) ----------
     UI.beeswarm({values: [{v, id, label, href}], hi: id | [ids], marks: [{v, label}], fmt, w, r, min, max, axis (label)}) */
  U.beeswarm = function (o) {
    var w = o.w || 640, r = o.r || 3.4, g = 0.7, vals = (o.values || []).filter(function (d) { return num(d.v); });
    if (!vals.length) return U.empty('', 'No values');
    var his = [].concat(o.hi == null ? [] : o.hi).map(String), fmt = o.fmt || function (v) { return T.fx(v, 1); };
    var lo = o.min != null ? o.min : Math.min.apply(null, vals.map(function (d) { return d.v; })), hi = o.max != null ? o.max : Math.max.apply(null, vals.map(function (d) { return d.v; }));
    var sp = (hi - lo) || 1; if (o.min == null) lo -= sp * 0.03; if (o.max == null) hi += sp * 0.03;
    var ml = 10, mr = 10, X = function (v) { return ml + (v - lo) / (hi - lo) * (w - ml - mr); };
    var pts = vals.map(function (d) { return { d: d, x: X(clamp(d.v, lo, hi)), y: 0 }; }).sort(function (a, b) { return a.x - b.x; }), placed = [], D = 2 * r + g;
    pts.forEach(function (p) {
      var bad = [];
      for (var i = placed.length - 1; i >= 0; i--) { var q = placed[i], dx = p.x - q.x; if (dx > D) break; var dy = Math.sqrt(D * D - dx * dx); bad.push([q.y - dy, q.y + dy]); }
      var cands = [0]; bad.forEach(function (b) { cands.push(b[0], b[1]); });
      cands.sort(function (a, b) { return Math.abs(a) - Math.abs(b); });
      for (var k = 0; k < cands.length; k++) { var c = cands[k], ok = bad.every(function (b) { return c <= b[0] + 1e-6 || c >= b[1] - 1e-6; }); if (ok) { p.y = c; break; } }
      placed.push(p);
    });
    var my = Math.max.apply(null, pts.map(function (p) { return Math.abs(p.y); })) + r + 2, top = his.length ? 26 : 8, Hh = top + 2 * my + 34, cy = top + my;
    var s = '<svg class="bsw" width="' + w + '" height="' + Hh + '" viewBox="0 0 ' + w + ' ' + Hh + '">';
    U.ticks(lo, hi, Math.max(3, Math.floor(w / 110))).forEach(function (t) { var x = X(t); s += '<line class="gl" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + top + '" y2="' + (Hh - 22) + '"/><text class="tk" x="' + x.toFixed(1) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + esc(fmt(t)) + '</text>'; });
    s += '<line class="ax" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + (Hh - 22) + '" y2="' + (Hh - 22) + '"/>';
    (o.marks || []).forEach(function (m) { var x = X(m.v); s += '<line class="mk" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (top - 4) + '" y2="' + (Hh - 22) + '"/><text class="ml" x="' + (x + 4).toFixed(1) + '" y="' + (Hh - 26) + '">' + esc(m.label || '') + '</text>'; });
    var hiPts = [];
    pts.forEach(function (p) {
      if (his.indexOf(String(p.d.id)) >= 0) { hiPts.push(p); return; }
      var c = '<circle class="d" cx="' + p.x.toFixed(1) + '" cy="' + (cy + p.y).toFixed(1) + '" r="' + r + '" data-tip="' + esc((p.d.label || '') + ' · ' + fmt(p.d.v)) + '"/>';
      s += p.d.href ? '<a href="' + esc(p.d.href) + '">' + c + '</a>' : c;
    });
    hiPts.forEach(function (p) {
      var x = p.x, y = cy + p.y, anchor = x < 60 ? 'start' : x > w - 60 ? 'end' : 'middle';
      s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (top - 6) + '" y2="' + (y - r - 3).toFixed(1) + '" stroke="var(--am)" stroke-width="1"/>' +
        '<text class="hl" x="' + x.toFixed(1) + '" y="' + (top - 10) + '" text-anchor="' + anchor + '">' + esc((p.d.label || '') + ' ' + fmt(p.d.v)) + '</text>' +
        '<circle class="hi" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (r + 2.6) + '"/>';
    });
    return s + '</svg>';
  };

  /* ---------- horizontal bars (HTML, fluid) ----------
     UI.hbars({rows: [{label, lead (html before label, e.g. a logo), v, txt (shown value), href, tip, hi, tone}], fmt, min, max,
              ref: {v, label}, tone: 'sign' (green/red by sign)}) — negative values make it diverging around 0 */
  U.hbars = function (o) {
    var rows = o.rows || [], fmt = o.fmt || function (v) { return T.fx(v, 1); };
    var vs = rows.map(function (r) { return r.v; }).filter(num).concat(o.ref && num(o.ref.v) ? [o.ref.v] : []);
    var lo = o.min != null ? o.min : Math.min(0, Math.min.apply(null, vs.concat([0]))), hi = o.max != null ? o.max : Math.max(0, Math.max.apply(null, vs.concat([0])));
    if (hi === lo) hi = lo + 1;
    var P = function (v) { return (clamp(v, lo, hi) - lo) / (hi - lo) * 100; }, z = P(0);
    var refP = o.ref && num(o.ref.v) ? P(o.ref.v) : null;
    var h = '<div class="hb">' + rows.map(function (r) {
      var p = num(r.v) ? P(r.v) : z, a = Math.min(p, z), b = Math.abs(p - z), tone = r.hi ? 'am' : r.tone || (o.tone === 'sign' ? T.cls(r.v) : '');
      var lab = (r.lead || '') + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(r.label) + '</span>';
      return (r.href ? '<a class="l' + (r.hi ? ' hi' : '') + '" href="' + esc(r.href) + '">' + lab + '</a>' : '<span class="l' + (r.hi ? ' hi' : '') + '">' + lab + '</span>') +
        '<span class="t"' + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '>' + (lo < 0 ? '<em style="left:' + z.toFixed(2) + '%"></em>' : '') + '<i class="' + tone + '" style="left:' + a.toFixed(2) + '%;width:' + Math.max(b, num(r.v) ? 0.4 : 0).toFixed(2) + '%"></i>' + (refP != null ? '<u style="left:' + refP.toFixed(2) + '%"></u>' : '') + '</span>' +
        '<span class="v' + (r.hi ? ' hi' : '') + '">' + (r.txt != null ? r.txt : num(r.v) ? fmt(r.v) : DASH) + '</span>';
    }).join('') + '</div>';
    return h + (o.ref && o.ref.label ? '<div class="hbref">' + esc(o.ref.label) + '</div>' : '');
  };

  /* ---------- vertical bars with rolling-average line (SVG, needs w) ----------
     UI.vbars({values: [v], labels: [x label], hrefs, tips, avg: [rolling avg | null], ref (season avg), refLabel, fmt,
              tone: 'ref' (green above ref, red below) | 'sign', hi (index), w, h}) */
  U.vbars = function (o) {
    var V = o.values || [], n = V.length, w = o.w || 640, Hh = o.h || 200, ml = 4, mr = 40, mt = 14, mb = 22;
    if (!n) return U.empty('', 'No games');
    var fmt = o.fmt || function (v) { return T.fx(v, 0); }, all = V.filter(num).concat((o.avg || []).filter(num)).concat(num(o.ref) ? [o.ref] : []);
    var lo = Math.min(0, Math.min.apply(null, all)), hi = Math.max(0, Math.max.apply(null, all)); if (hi === lo) hi = lo + 1;
    var tk = U.ticks(lo, hi, 4); lo = Math.min(lo, tk[0]); hi = Math.max(hi, tk[tk.length - 1]);
    var bw = (w - ml - mr) / n, Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (Hh - mt - mb); }, X = function (i) { return ml + bw * (i + 0.5); };
    var s = '<svg class="vb" width="' + w + '" height="' + Hh + '" viewBox="0 0 ' + w + ' ' + Hh + '">';
    var refY = num(o.ref) ? Y(o.ref) : null;
    tk.forEach(function (t) { var y = Y(t).toFixed(1), hid = refY != null && Math.abs(Y(t) - refY) < 12; s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + y + '" y2="' + y + '"/>' + (hid ? '' : '<text class="tk" x="' + (w - mr + 6) + '" y="' + (+y + 3) + '">' + esc(fmt(t)) + '</text>'); });
    s += '<line class="ax" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '"/>';
    var every = Math.max(1, Math.ceil(46 / bw)), bwi = Math.max(1, Math.min(bw * 0.72, 28));
    V.forEach(function (v, i) {
      if (!num(v)) return;
      var y0 = Y(0), y1 = Y(v), tone = o.hi === i ? '' : o.tone === 'ref' && num(o.ref) ? (v >= o.ref ? 'up' : 'dn') : o.tone === 'sign' ? T.cls(v) : '';
      var rect = '<rect class="r ' + tone + '" x="' + (X(i) - bwi / 2).toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) + '" width="' + bwi.toFixed(1) + '" height="' + Math.max(1, Math.abs(y1 - y0)).toFixed(1) + '"' + (o.hi === i ? ' style="fill:var(--am)"' : '') + ' data-tip="' + esc((o.tips && o.tips[i]) || ((o.labels ? o.labels[i] + ' · ' : '') + fmt(v))) + '"/>';
      s += o.hrefs && o.hrefs[i] ? '<a href="' + esc(o.hrefs[i]) + '">' + rect + '</a>' : rect;
    });
    if (o.labels) o.labels.forEach(function (l, i) { if ((n - 1 - i) % every === 0) s += '<text class="tk" x="' + X(i).toFixed(1) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    if (num(o.ref)) { var ry = refY.toFixed(1), rl = o.refLabel || 'AVG ' + fmt(o.ref); s += '<g data-tip="' + esc(rl) + '"><line class="ref" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + ry + '" y2="' + ry + '"/><rect class="rtag" x="' + (w - mr + 2) + '" y="' + (refY - 8).toFixed(1) + '" width="' + (mr - 4) + '" height="16" rx="1"/><text class="rtx" x="' + (w - mr + 6) + '" y="' + (refY + 4).toFixed(1) + '">' + esc(fmt(o.ref)) + '</text><title>' + esc(rl) + '</title></g>'; }
    if (o.avg) { var d = '', pen = false; o.avg.forEach(function (v, i) { if (!num(v)) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; }); if (d) s += '<path class="avg" d="' + d + '"/>'; }
    return s + '</svg>';
  };

  /* ---------- deviation bars (HTML columns): each game's value minus a baseline ----------
     UI.devbars({rows: [{label, short, sub, v (deviation), txt, href, tip}], fmt, max, h}) — narrow columns (< 48px) show the
     short label (default: the leading day number of '14 Nov') and hide sub (keep the opponent in tip) */
  /* full label + a short one ('14 Nov' -> '14', or r.short) that CSS swaps in when the column is under 48px wide */
  function clab(r) { var l = String(r.label == null ? '' : r.label), m = /^(\d{1,2})\s/.exec(l), sh = r.short != null ? String(r.short) : m ? m[1] : null; return sh == null ? esc(l) : '<span class="cf">' + esc(l) + '</span><span class="cs">' + esc(sh) + '</span>'; }
  U.devbars = function (o) {
    var rows = o.rows || [], fmt = o.fmt || function (v) { return T.sg(v, 1); }, h = o.h || 130;
    var mx = o.max || Math.max.apply(null, rows.map(function (r) { return num(r.v) ? Math.abs(r.v) : 0; }).concat([1]));
    return '<div class="cols dv" style="height:' + (h + 34) + 'px">' + rows.map(function (r) {
      var f = num(r.v) ? Math.min(1, Math.abs(r.v) / mx) * 100 : 0, up = num(r.v) && r.v >= 0, val = '<span class="cv ' + (num(r.v) ? T.cls(r.v) : '') + '">' + (r.txt != null ? r.txt : num(r.v) ? fmt(r.v) : DASH) + '</span>';
      var tag = r.href ? 'a' : 'div';
      return '<' + tag + ' class="c"' + (r.href ? ' href="' + esc(r.href) + '"' : '') + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '>' +
        '<div class="half">' + (up ? val + '<i style="height:' + (f * 0.78).toFixed(1) + '%"></i>' : '') + '</div><div class="axis"></div>' +
        '<div class="half lo">' + (!up && num(r.v) ? '<i style="height:' + (f * 0.78).toFixed(1) + '%"></i>' + val : '') + '</div>' +
        '<span class="cl">' + clab(r) + '</span>' + (r.sub ? '<span class="cl2">' + esc(r.sub) + '</span>' : '') + '</' + tag + '>';
    }).join('') + '</div>';
  };

  /* ---------- histogram (HTML columns) ----------
     UI.hist({bins: [{label, n, ref (league comparison, same units), hi, tip}], fmt, h, legend: ['Player', 'League']})
     Value labels sit just above each bar; axis labels sit below one continuous baseline (never inside or under the bars);
     a label wider than its column spills evenly into its (usually unlabelled) neighbours. */
  U.hist = function (o) {
    var b = o.bins || [], fmt = o.fmt || function (v) { return T.fx(v, 0); }, h = o.h || 140;
    var mx = Math.max.apply(null, b.map(function (x) { return Math.max(num(x.n) ? x.n : 0, num(x.ref) ? x.ref : 0); }).concat([1e-9]));
    var tall = 84;   // % of the plot a full bar may use: the rest is headroom for its value label
    var s = '<div class="cols hg" style="height:' + (h + 22) + 'px">' + b.map(function (x) {
      var f = num(x.n) ? x.n / mx * tall : 0, v = num(x.n) ? fmt(x.n) : '';
      return '<div class="c"' + (x.tip ? ' data-tip="' + esc(x.tip) + '"' : '') + '><div class="bin"><i class="' + (x.hi ? 'hi' : '') + '" style="height:' + f.toFixed(2) + '%">' + (v !== '' ? '<em>' + v + '</em>' : '') + '</i>' +
        (num(x.ref) ? '<u style="bottom:' + (x.ref / mx * tall).toFixed(2) + '%"></u>' : '') + '</div><span class="cl">' + esc(x.label == null ? '' : x.label) + '</span></div>';
    }).join('') + '</div>';
    if (o.legend) s += '<div class="hglg"><span><i></i>' + esc(o.legend[0]) + '</span>' + (o.legend[1] ? '<span><u></u>' + esc(o.legend[1]) + '</span>' : '') + '</div>';
    return s;
  };

  /* ---------- shot diet: stacked share bar, width = share of FGA, colour = FG% vs league in that zone ----------
     UI.diet({zone: {rim: [fgm, fga], …}, lg: {rim: [fgm, fga], …}, table: true, max: 0.1})
     or UI.diet({zones: [{k, label, fgm, fga, lg (league FG% 0–1)}]}) */
  U.zones = function (zone, lg) {
    return ZONES.map(function (z) { var a = (zone && zone[z[0]]) || [0, 0], l = lg && lg[z[0]]; return { k: z[0], label: z[1], fgm: a[0], fga: a[1], lg: Array.isArray(l) ? (l[1] ? l[0] / l[1] : null) : l }; });
  };
  /* UI.diet({zone, lg, zones, table, max, invert, full}): invert = shots a defence allowed (opponents above league read red).
     Colour strength grows with attempts (full strength at `full` FGA, default 40): a 1-for-6 zone stays near grey, and
     diffs on fewer than 20 FGA are set in --mu. */
  U.diet = function (o) {
    var zs = o.zones || U.zones(o.zone, o.lg), tot = zs.reduce(function (a, z) { return a + (z.fga || 0); }, 0), mx = o.max || 0.10, iv = o.invert ? -1 : 1, full = o.full || 40;
    var dc = function (d, n) { return U.divColor(d == null ? null : iv * d * Math.min(1, (n == null ? full : n) / full), mx); }, opp = o.invert ? 'opponent ' : '', oppFg = o.invert ? 'opponents ' : '';
    if (!tot) return U.empty('', 'No shots');
    var segs = zs.filter(function (z) { return z.fga > 0; }).map(function (z) {
      var sh = z.fga / tot, fg = z.fgm / z.fga, d = num(z.lg) ? fg - z.lg : null;
      return '<div class="seg2" style="flex:' + sh.toFixed(4) + ' 1 0" data-tip="' + esc(z.label + ' · ' + T.pct(sh) + ' of ' + opp + 'FGA · ' + oppFg + T.pct(fg, 1) + ' FG' + (d == null ? '' : ' · league ' + T.pct(z.lg, 1) + ' (' + T.sg(d * 100, 1) + ')') + (z.fga < 20 ? ' · small sample' : '')) + '">' +
        '<div class="tx">' + (sh >= 0.15 ? esc(z.label.replace('Above-break 3', 'AB 3').replace('Mid-range', 'Mid').replace('Corner 3', 'Corner')) + ' <em>' + Math.round(sh * 100) + '%</em>' : sh >= 0.06 ? '<em>' + Math.round(sh * 100) + '%</em>' : '&nbsp;') + '</div><i style="background:' + dc(d, z.fga) + '"></i></div>';
    }).join('');
    var s = '<div class="diet"><div class="segs">' + segs + '</div>';
    if (o.table !== false) {
      s += '<table><thead><tr><th>Zone</th><th>Share</th><th>' + (o.invert ? 'Opp FG%' : 'FG%') + '</th><th>Made</th><th>League</th><th>Diff</th></tr></thead><tbody>' + zs.map(function (z) {
        var fg = z.fga ? z.fgm / z.fga : null, d = fg != null && num(z.lg) ? fg - z.lg : null;
        return '<tr><td><i style="background:' + dc(d, z.fga) + '"></i>' + esc(z.label) + '</td><td>' + T.pct(z.fga / tot) + '</td><td>' + (fg == null ? DASH : T.pct(fg, 1)) + '</td><td class="mu">' + z.fgm + '/' + z.fga + '</td><td>' + (num(z.lg) ? T.pct(z.lg, 1) : DASH) + '</td><td class="' + (z.fga < 20 ? 'lo' : T.cls(d == null ? null : iv * d, 0.0005)) + '"' + (z.fga < 20 && d != null ? ' data-tip="' + esc('Only ' + z.fga + ' FGA: too few to read much into') + '"' : '') + '>' + (d == null ? DASH : T.sg(d * 100, 1)) + '</td></tr>';
      }).join('') + '</tbody></table>';
      s += '<div class="scale">' + (o.invert ? 'Opp FG% vs league, green = held below' : 'FG% vs league') + ' <i></i> −' + Math.round(mx * 100) + ' to +' + Math.round(mx * 100) + ' pts</div>';
    }
    return s + '</div>';
  };

  /* ---------- half-court shot map (SVG, scales by viewBox) ----------
     legacy coords: tenths of feet, basket at (0, 0), y away from the baseline; drawn with the basket at the bottom.
     UI.court({shots: [[x, y, made, zone], …], mode: 'dots' | 'hex', lg: {rim: [fgm, fga], …} or [5 league FG% by zone index],
               r (hex radius, default 15 = 1.5 ft), k (shrinkage attempts, default 4), max (color saturation, default .12),
               dot (dot radius in tenths of feet; default 3.1 → 2.3 as volume grows; misses are 0.82× and red, makes green),
               invert (shots allowed: opponents above league read red; tips say 'opponents')})
     Shots beyond y = 330 (33 ft) are not drawn. UI.courtLegend(mode) is the legend line. */
  var CUT = 330;
  U.courtLines = function () {
    return '<g class="cl"><path d="M-250 47.5H250M-250 47.5V' + -CUT + 'M250 47.5V' + -CUT + '"/><rect x="-80" y="-142.5" width="160" height="190"/><rect x="-60" y="-142.5" width="120" height="190"/>' +
      '<path d="M-60 -142.5A60 60 0 0 1 60 -142.5"/><path d="M-60 -142.5A60 60 0 0 0 60 -142.5" stroke-dasharray="7 7"/><path d="M-40 0A40 40 0 0 1 40 0"/>' +
      '<circle cx="0" cy="0" r="7.5"/><path d="M-30 7.5H30"/><path d="M-220 47.5V-89.5A237.5 237.5 0 0 1 220 -89.5V47.5"/></g>';
  };
  function lgPcts(lg) { if (Array.isArray(lg)) return lg; return ZONES.map(function (z) { var a = lg && lg[z[0]]; return a && a[1] ? a[0] / a[1] : null; }); }
  U.court = function (o) {
    var shots = (o.shots || []).filter(function (s) { return s[1] <= CUT && Math.abs(s[0]) <= 250; }), mode = o.mode || 'dots', s = '';
    var lgp = lgPcts(o.lg), mx = o.max || 0.12, iv = o.invert ? -1 : 1;
    if (mode === 'hex') {
      var R = o.r || 15, k = o.k == null ? 4 : o.k, bins = {}, sq3 = Math.sqrt(3);
      shots.forEach(function (sh) {
        var x = sh[0], y = sh[1], qf = (sq3 / 3 * x - y / 3) / R, rf = (2 / 3 * y) / R, sf = -qf - rf, q = Math.round(qf), r = Math.round(rf), s2 = Math.round(sf);
        var dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s2 - sf);
        if (dq > dr && dq > ds) q = -r - s2; else if (dr > ds) r = -q - s2;
        var key = q + ',' + r, b = bins[key] || (bins[key] = { q: q, r: r, n: 0, m: 0, z: [0, 0, 0, 0, 0] });
        b.n++; b.m += sh[2] ? 1 : 0; if (sh[3] != null) b.z[sh[3]]++;
      });
      var list = Object.keys(bins).map(function (key) { return bins[key]; }).filter(function (b) { return b.n >= (o.minN || 1); });
      var ns = list.map(function (b) { return b.n; }).sort(function (a, b) { return a - b; }), nref = Math.max(3, ns[Math.floor(ns.length * 0.9)] || 1);
      list.sort(function (a, b) { return a.n - b.n; }).forEach(function (b) {
        var cx = R * sq3 * (b.q + b.r / 2), cy = R * 1.5 * b.r, zi = b.z.indexOf(Math.max.apply(null, b.z)), lp = lgp[zi];
        var fg = b.m / b.n, d = num(lp) ? (b.m + k * lp) / (b.n + k) - lp : null, rad = R * clamp(0.38 + 0.62 * Math.sqrt(b.n / nref), 0.38, 1), pts = [];
        for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i + 30); pts.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (-cy + rad * Math.sin(a)).toFixed(1)); }
        s += '<polygon class="hx" points="' + pts.join(' ') + '" fill="' + U.divColor(d == null ? null : iv * d, mx) + '" data-tip="' + esc((o.invert ? 'opponents ' : '') + b.m + '/' + b.n + ' · ' + T.pct(fg) + (num(lp) ? ' · ' + ZONES[zi][1] + ' league ' + T.pct(lp) : '')) + '"/>';
      });
    } else {
      /* T8: small dots, misses red and a touch smaller (drawn first), makes green on top; size eases down with volume */
      var rd = o.dot || (shots.length > 1200 ? 2.3 : shots.length > 500 ? 2.7 : 3.1);
      shots.forEach(function (sh) { if (!sh[2]) s += '<circle class="ms" cx="' + sh[0] + '" cy="' + -sh[1] + '" r="' + (rd * 0.82).toFixed(2) + '"/>'; });
      shots.forEach(function (sh) { if (sh[2]) s += '<circle class="mk" cx="' + sh[0] + '" cy="' + -sh[1] + '" r="' + rd + '"/>'; });
    }
    var cid = 'cc' + Math.random().toString(36).slice(2, 7), clip = '<defs><clipPath id="' + cid + '"><rect x="-250" y="' + -CUT + '" width="500" height="' + (CUT + 47.5) + '"/></clipPath></defs>';
    return '<svg class="court" viewBox="-253 ' + (-CUT - 3) + ' 506 ' + (CUT + 53.5) + '" preserveAspectRatio="xMidYMid meet">' + clip + (mode === 'hex' ? '<g clip-path="url(#' + cid + ')">' + s + '</g>' + U.courtLines().replace('class="cl"', 'class="cl" opacity=".7"') : U.courtLines() + s) + '</svg>';
  };
  U.courtLegend = function (mode, n) {
    return '<div class="courtlg">' + (mode === 'hex' ? '<span>size = attempts</span><span class="scale" style="margin:0">colour = FG% vs league in that zone <i></i></span>' : '<span><i style="background:var(--up)"></i>made</span><span><i class="ms"></i>missed</span>') + (n != null ? '<span style="margin-left:auto">' + n + ' FGA</span>' : '') + '</div>';
  };

  /* ---------- line chart: UI.line(el, opts) = T.chart (see core.js): series, refs, marks, xfmt, yfmt, xticks (T.dayTicks), h ---------- */
  U.line = function (el, o) { return T.chart(el, o); };

  /* ---------- sortable table ----------
     UI.table({cols: [{k, l (header), num, d (decimals), fmt(v, row) (html), get(row), cls(v, row), tip, st (sticky), nosort, w,
                       heat ('auto' | [lo, mid, hi] | [lo, hi] | {domain, inv, seq, mid, max} | fn(v, row) -> style; see UI.heat),
                       g (column group label: consecutive columns with the same g share a header above), ctip(v, row) -> cell tooltip text}],
               rows, sort (k), asc, href(row), hi(row) -> bool, dense, foot: [row objects], limit (show more), empty, id})
     Click a header to sort (numbers start high-first). Rows with href get data-href (click + j/k). Every td carries data-k = its
     column key (views can hide columns by key at narrow widths). The header sticks under the top bar while the table fits its box. */
  var TB = {}, TBN = 0;
  function cellV(c, r) { return c.get ? c.get(r) : r[c.k]; }
  function cellH(c, r) { var v = cellV(c, r); return c.fmt ? c.fmt(v, r) : c.num ? (num(v) ? T.fx(v, c.d == null ? 1 : c.d) : DASH) : esc(v == null ? DASH : v); }
  function heatStyle(c, v, r) {
    var h = c.heat; if (!h) return '';
    if (typeof h === 'function') return h(v, r) || '';
    if (Array.isArray(h)) return U.heat(v, h);
    return c._hd ? U.heat(v, c._hd, h === 'auto' ? null : h) : '';
  }
  function td(c, r, foot) {
    var v = cellV(c, r), cl = [c.num ? 'n' : '', c.st ? 'st' : '', c.heat && !foot ? 'ht' : '', c.cls ? (typeof c.cls === 'function' ? c.cls(v, r) : c.cls) : ''].filter(Boolean).join(' '), hs = c.heat && !foot ? heatStyle(c, v, r) : '', tp = c.ctip && !foot ? c.ctip(v, r) : '';
    return '<td data-k="' + esc(c.k) + '"' + (cl ? ' class="' + cl + '"' : '') + (hs ? ' style="' + hs + '"' : '') + (tp ? ' data-tip="' + esc(tp) + '"' : '') + '>' + cellH(c, r) + '</td>';
  }
  /* resolve 'auto' / {domain} heat columns against the current rows */
  function heatDomains(o) {
    o.cols.forEach(function (c) {
      var h = c.heat; if (!h || typeof h === 'function' || Array.isArray(h)) return;
      if (h.domain) { c._hd = h.domain; return; }
      var vs = o.rows.map(function (r) { return cellV(c, r); }).filter(num).sort(function (a, b) { return a - b; });
      if (vs.length < 3) { c._hd = null; return; }
      var q = function (f) { return vs[Math.min(vs.length - 1, Math.max(0, Math.round(f * (vs.length - 1))))]; };
      c._hd = h.seq ? [q(0.05), q(0.95)] : [q(0.05), h.mid != null ? h.mid : q(0.5), q(0.95)];
    });
  }
  function sorted(o) {
    var c = o.cols.filter(function (x) { return x.k === o.sort; })[0], rows = o.rows.slice();
    if (!c) return rows;
    rows.sort(function (a, b) {
      var x = cellV(c, a), y = cellV(c, b), nx = x == null || x === '' || (typeof x === 'number' && isNaN(x)), ny = y == null || y === '' || (typeof y === 'number' && isNaN(y));
      if (nx || ny) return nx && ny ? 0 : nx ? 1 : -1;
      var d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return o.asc ? d : -d;
    });
    return rows;
  }
  function tbody(o) {
    heatDomains(o);
    var rows = sorted(o), lim = o.open ? rows.length : o.limit || rows.length;
    if (!rows.length) return '<tr><td colspan="' + o.cols.length + '" class="mu" style="text-align:center;padding:24px">' + (o.empty || 'Nothing to show') + '</td></tr>';
    return rows.slice(0, lim).map(function (r) { var h = o.href && o.href(r); return '<tr' + (h ? ' data-href="' + esc(h) + '"' : '') + (o.hi && o.hi(r) ? ' class="hi"' : '') + '>' + o.cols.map(function (c) { return td(c, r); }).join('') + '</tr>'; }).join('');
  }
  /* sortable headers hold a real <button> (keyboard + screen readers) and carry aria-sort; an optional first row groups columns (col.g) */
  function thead(o) {
    var grp = '';
    if (o.cols.some(function (c) { return c.g; })) {
      var runs = []; o.cols.forEach(function (c) { var g = c.g || ''; if (runs.length && runs[runs.length - 1][0] === g) runs[runs.length - 1][1]++; else runs.push([g, 1]); });
      grp = '<tr class="tgrp">' + runs.map(function (r) { return '<th' + (r[0] ? ' class="g"' : '') + ' colspan="' + r[1] + '" scope="colgroup">' + esc(r[0]) + '</th>'; }).join('') + '</tr>';
    }
    return grp + '<tr>' + o.cols.map(function (c) {
      var on = c.k === o.sort, cl = [c.num ? 'n' : '', c.st ? 'st' : '', on ? 'on' : '', on && o.asc ? 'asc' : ''].filter(Boolean).join(' '), lab = c.l == null ? esc(c.k) : c.l;
      return '<th scope="col"' + (cl ? ' class="' + cl + '"' : '') + (c.nosort ? '' : ' data-k="' + esc(c.k) + '" aria-sort="' + (on ? (o.asc ? 'ascending' : 'descending') : 'none') + '"') + (c.tip ? ' data-tip="' + esc(c.tip) + '"' : '') + (c.w ? ' style="width:' + c.w + '"' : '') + '>' +
        (c.nosort ? lab : '<button type="button" class="thb">' + lab + '</button>') + '</th>';
    }).join('') + '</tr>';
  }
  function more(o) { return o.limit && !o.open && o.rows.length > o.limit ? '<button type="button" class="tag" data-more style="margin:10px 10px 0">Show all ' + o.rows.length + '</button>' : ''; }
  U.table = function (o) {
    var id = o.id || 'ut' + (++TBN); o.id = id; TB[id] = o;
    if (o.sort && o.asc == null) { var sc = o.cols.filter(function (c) { return c.k === o.sort; })[0]; o.asc = sc ? !sc.num : false; }
    var foot = o.foot && o.foot.length ? '<tfoot>' + o.foot.map(function (r) { return '<tr>' + o.cols.map(function (c) { return td(c, r, true); }).join('') + '</tr>'; }).join('') + '</tfoot>' : '';
    return '<div class="tw" data-ut="' + id + '"><table class="grid ut' + (o.dense ? ' dense' : '') + '"><thead>' + thead(o) + '</thead><tbody>' + tbody(o) + '</tbody>' + foot + '</table>' + more(o) + '</div>';
  };
  function retable(w) { var o = TB[w.dataset.ut]; if (!o) return; w.querySelector('thead').innerHTML = thead(o); w.querySelector('tbody').innerHTML = tbody(o); var m = w.querySelector('[data-more]'); if (m) m.remove(); if (more(o)) w.insertAdjacentHTML('beforeend', more(o)); }
  /* UI.tableRows(id, rows) replaces a mounted table's rows (keeps its sort) */
  U.tableRows = function (id, rows) { var o = TB[id], w = document.querySelector('[data-ut="' + id + '"]'); if (!o || !w) return; o.rows = rows; retable(w); };
  document.addEventListener('click', function (e) {
    var th = e.target.closest && e.target.closest('.tw[data-ut] th[data-k]');
    if (th) {
      var w = th.closest('.tw'), o = TB[w.dataset.ut]; if (!o) return; var k = th.dataset.k, c = o.cols.filter(function (x) { return x.k === k; })[0], kb = document.activeElement && document.activeElement.closest && document.activeElement.closest('.thb');
      if (o.sort === k) o.asc = !o.asc; else { o.sort = k; o.asc = !(c && c.num); }
      retable(w);
      if (kb) { var nb = w.querySelector('th[data-k="' + k.replace(/"/g, '') + '"] .thb'); if (nb) nb.focus(); }   // keep keyboard focus on the header just sorted
      return;
    }
    var mb = e.target.closest && e.target.closest('.tw[data-ut] [data-more]');
    if (mb) { var w2 = mb.closest('.tw'), o2 = TB[w2.dataset.ut]; if (o2) { o2.open = true; retable(w2); } }
  });
  U.gc = function () { Object.keys(TB).forEach(function (id) { if (!document.querySelector('[data-ut="' + id + '"]')) delete TB[id]; }); };

  /* ---------- segmented control ----------
     UI.seg(name, on, [[value, label], …], label?) -> html; UI.onSeg(root, name, fn(value)) wires it (toggles .on + aria-pressed,
     calls fn). label (optional, plain text) names the group for screen readers ('Sort by'); each button carries aria-pressed. */
  U.seg = function (name, on, list, label) {
    return '<span class="seg" role="group" data-seg="' + esc(name) + '"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' + list.map(function (x) {
      var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x, onb = String(v) === String(on);
      return '<button type="button" data-v="' + esc(v) + '"' + (onb ? ' class="on"' : '') + ' aria-pressed="' + onb + '">' + l + '</button>';
    }).join('') + '</span>';
  };
  U.onSeg = function (root, name, fn) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-seg="' + name + '"] button'); if (!b || !root.contains(b)) return;
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      fn(b.dataset.v);
    });
  };
  /* keep aria-pressed in step with .on for seg buttons a view toggles by hand (and legacy T.seg) */
  function syncSeg(root) { (root || document).querySelectorAll('.seg button').forEach(function (b) { var v = b.classList.contains('on') ? 'true' : 'false'; if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); }); }
  document.addEventListener('click', function (e) { var sg = e.target.closest && e.target.closest('.seg'); if (sg) setTimeout(function () { syncSeg(sg.isConnected ? sg : document.getElementById('main')); }, 0); });
  U.syncSeg = syncSeg;

  /* ---------- logos, faces, avatars (G7, G8) ----------
     UI.logo(tri, px)  team logo img (local data/logos.js). Sizes: 12–16 only inside dense text; 20–28 in tables and lists;
                       40–64 on cards; 72–120 in headers (G8). T.logo(tri, cls) takes cls 'sm' 12 · 'md' 22 · 'lg2' 32 · 'xl' 56 · 'xxl' 96.
     UI.crest(tri, px) a prominent logo on a soft team-colour plate (headers, cards, slate)
     UI.team(tri, {px (logo, default 20), name: 'full'|'nick'|'city'|false (default 'nick'), code (show tri, default true), link (default true), cls})
                       logo + TRI + name on ONE baseline (G5/S4), e.g. in standings and box-score headers
     UI.face(pid | HPID | {id, n, t}, px, {round, logo (team badge, default true at >= 40px), tri, ring, photo, league
       ('nba' | 'gl' | 'cbb'), col (wash colour for teams outside T.TM), badge (logo url for the corner badge)}) — headshot
       over initials in every league (G7; round 5 W1). Sources, tried in order by the viewer's browser (never by agents or
       scripts), each failure falling through to the next (img data-fb), the initials staying when all fail:
         NBA id (T.known / photo):  cdn.nba.com 260x190 -> ESPN NBA -> G League CDN (if he has G League stats) -> ESPN college
         G League-only id:          G League CDN (ak-static.cms.nba.com/.../headshots/gleague/260x190/<pid>.png) -> ESPN NBA -> ESPN college
         college HPID / league cbb: ESPN college -> ESPN NBA
       ESPN ids come from stats/faces.js (HS_FACES.h[HPID] = 'C<id>' / 'E<id>' / 'B<id>', export_faces.py: only photos ESPN's
       roster API says exist), sized through the a.espncdn.com combiner. UI.faceSrcs(id, px, o) returns the list.
       Every failed url is remembered for the session (BAD) and skipped next time.
     UI.avatar(pid | {id, n, t} | {t}, px) — kept for ports: a player id (or {id}) -> UI.face; {n, t} -> initials; {t} -> team crest. */
  U.logo = function (tri, px, alt) { var l = T.LOGO[tri]; px = px || 16; return l ? '<img class="lg" style="width:' + px + 'px;height:' + px + 'px" src="' + T.lsrc(tri) + '" alt="' + esc(alt == null ? tri : alt) + '">' : '<i class="lg" style="width:' + px + 'px;height:' + px + 'px"></i>'; };   // alt '' when the tricode is printed next to it
  U.crest = function (tri, px) {
    px = px || 64; var col = tri && T.TM[tri] ? T.color(tri) : 'var(--mu)';
    return '<span class="crest" style="width:' + px + 'px;height:' + px + 'px;--tc:' + col + '">' + U.logo(tri, Math.round(px * 0.78)) + '</span>';
  };
  U.team = function (tri, o) {
    o = o || {}; var t = T.TM[tri], px = o.px || 20, nm = o.name === undefined ? 'nick' : o.name;
    if (!tri) return '<span class="dim">' + DASH + '</span>';
    var name = !t || !nm ? '' : nm === 'full' ? t.city + ' ' + t.name : nm === 'city' ? t.city : t.name;
    var inner = U.logo(tri, px, o.code === false && !name ? tri : '') + (o.code === false ? '' : '<b>' + esc(tri) + '</b>') + (name ? '<span>' + esc(name) + '</span>' : '');
    return o.link === false ? '<span class="tnm' + (o.cls ? ' ' + o.cls : '') + '">' + inner + '</span>' : '<a class="tnm' + (o.cls ? ' ' + o.cls : '') + '" href="#/team/' + esc(tri) + '">' + inner + '</a>';
  };
  U.initials = function (n) { var w = String(n || '').replace(/\b(Jr|Sr|II|III|IV)\b\.?/g, '').split(/[\s\-]+/).filter(Boolean); return ((w[0] || '').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : (w[0] || '').charAt(1))).toUpperCase(); };
  var FAIL = {}, BAD = {};
  U.faceBase = 'https://cdn.nba.com/headshots/nba/latest/260x190/';   // the viewer's browser loads these; agents never fetch them
  U.faceUrl = function (pid) { return U.faceBase + pid + '.png'; };
  U.glFaceUrl = function (pid) { return 'https://ak-static.cms.nba.com/wp-content/uploads/headshots/gleague/260x190/' + pid + '.png'; };
  U.espnFace = function (k, id, px) { var w = px <= 32 ? 96 : px <= 64 ? 176 : 350; return 'https://a.espncdn.com/combiner/i?img=/i/headshots/' + (k === 'C' ? 'mens-college-basketball' : 'nba') + '/players/full/' + id + '.png&w=' + w + '&h=' + Math.round(w * 0.73); };
  U.faceSrcs = function (id, px, o) {
    o = o || {}; if (id == null || id === '') return [];
    var s = String(id), isH = T.isHP(s), w = isH ? T.who(s) : null, hp = isH ? (w ? w.hpid : s.toUpperCase()) : T.hpid(s);
    var pid = /^\d{3,8}$/.test(s) ? s : w && w.nba.length ? String(w.nba[0]) : null;
    var tok = hp && window.HS_FACES && HS_FACES.h ? HS_FACES.h[hp] || '' : '', c = [], e = [];
    tok.replace(/([BCE])(\d+)/g, function (m, k, d) { if (k !== 'E') c.push(U.espnFace('C', d, px)); if (k !== 'C') e.push(U.espnFace('E', d, px)); return m; });
    var nba = pid && (o.photo || T.known(pid)) ? [U.faceUrl(pid)] : [], gl = pid && T.glp && T.glp(pid) ? [U.glFaceUrl(pid)] : [];   // o.photo: an NBA roster id the Desk has no rating for yet
    var L = o.league === 'cbb' ? c.concat(e, nba, gl) : nba.length ? nba.concat(e, gl, c) : gl.length ? gl.concat(e, c) : c.concat(e);
    return L.filter(function (u, i) { return !BAD[u] && L.indexOf(u) === i; });
  };
  U.face = function (x, px, o) {
    px = px || 40; o = o || {};
    var id = x == null ? null : typeof x === 'object' ? (x.id != null ? x.id : x.pid) : x;
    var p = id != null && T.P[id] ? T.P[id] : null;
    var n = (x && typeof x === 'object' && x.n) || (p && p.n) || (id != null && !T.isHP(String(id)) ? T.pname(id) : '') || '';
    var tri = o.tri || (x && typeof x === 'object' && x.t) || (p && p.t) || null;
    var col = o.col || (tri && T.TM[tri] ? T.color(tri) : null);
    var src = id != null && !FAIL[id] ? U.faceSrcs(id, px, o) : [];
    var badge = (o.logo != null ? o.logo : px >= 40) ? o.badge || (tri && T.LOGO[tri] ? T.lsrc(tri) : null) : null;
    var bg = col ? 'background:linear-gradient(160deg, color-mix(in srgb, ' + col + ' 34%, var(--pn)) 0%, color-mix(in srgb, ' + col + ' 8%, var(--pn)) 100%)' : 'background:var(--pn2)';
    return '<span class="fc' + (o.round ? ' rd' : '') + (o.ring ? ' ring' : '') + '" style="width:' + px + 'px;height:' + px + 'px;' + bg + '"' + (n ? ' title="' + esc(n) + '"' : '') + '>' +
      '<span class="ini" style="font-size:' + Math.max(9, Math.round(px * 0.34)) + 'px">' + esc(U.initials(n)) + '</span>' +
      (src.length ? '<img class="fimg" loading="lazy" decoding="async" alt="" data-pid="' + esc(id) + '" src="' + esc(src[0]) + '"' + (src.length > 1 ? ' data-fb="' + esc(src.slice(1).join(' ')) + '"' : '') + '>' : '') +
      (badge ? '<img class="fbadge" alt="" src="' + esc(badge) + '">' : '') + '</span>';
  };
  U.avatar = function (x, px) {
    px = px || 56;
    if (x != null && typeof x !== 'object') return U.face(x, px);
    if (x && (x.id != null || x.pid != null)) return U.face(x, px);
    if (x && !x.n && x.t) return U.crest(x.t, px);
    return U.face(x || {}, px);
  };
  /* face images (.fimg) and outside logos (.xim, views/cbb.js): on load the parent gets .ok (initials / monogram hide); on
     error the next url in data-fb is tried; when none is left the image goes, the parent gets .no and a face's id is
     remembered as photo-less for the session. A corner badge that fails is just removed. */
  document.addEventListener('load', function (e) { var t = e.target; if (t && t.classList && (t.classList.contains('fimg') || t.classList.contains('xim')) && t.naturalWidth > 2 && t.parentNode) t.parentNode.classList.add('ok'); }, true);
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || !t.classList) return;
    if (t.classList.contains('fimg') || t.classList.contains('xim')) {
      var cur = t.getAttribute('src'); if (cur) BAD[cur] = 1;
      var fb = (t.getAttribute('data-fb') || '').split(' ').filter(function (u) { return u && !BAD[u]; });
      if (fb.length) { t.setAttribute('data-fb', fb.slice(1).join(' ')); t.setAttribute('src', fb[0]); return; }
      if (t.classList.contains('fimg')) FAIL[t.getAttribute('data-pid')] = 1; else if (t.parentNode) t.parentNode.classList.add('no');
      t.remove();
    } else if (t.classList.contains('fbadge')) t.remove();
  }, true);
  T.face = U.face;

  /* ---------- form strip ----------
     UI.form('WWLWL') or UI.form(T.form('DAL', 10).games, {tri: 'DAL', small}) -> W/L squares; with tri each links to its game */
  U.form = function (x, o) {
    o = o || {};
    var gs = typeof x === 'string' ? x.split('').map(function (c) { return { won: c === 'W' }; }) : x || [];
    return '<span class="fs' + (o.small ? ' sm' : '') + '">' + gs.map(function (g) {
      var tip = g.us != null ? (g.won ? 'W ' : 'L ') + g.us + '–' + g.them + (g.home ? ' vs ' : ' @ ') + g.opp + ' · ' + T.day(g.date) : g.tip || '';
      var id = o.tri && g.date ? T.gidFor(g.date, g.home ? o.tri : g.opp, g.home ? g.opp : o.tri) : null, href = g.href || (id ? T.href('game', [id]) : null);
      return '<' + (href ? 'a href="' + esc(href) + '"' + (o.small ? ' tabindex="-1"' : '') : 'span') + ' class="' + (g.won ? 'w' : 'l') + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + (g.won ? 'W' : 'L') + '</' + (href ? 'a' : 'span') + '>';
    }).join('') + '</span>';
  };

  /* ---------- legend line: UI.legend([['Points', 'var(--am)'], ['Season avg', 'var(--tx2)', 'dash']]) ---------- */
  U.legend = function (items) { return '<div class="leg">' + items.map(function (x) { return '<span><i style="background:' + x[1] + (x[2] === 'dash' ? ';background:none;border-top:1.5px dashed ' + x[1] + ';height:0' : '') + '"></i>' + esc(x[0]) + '</span>'; }).join('') + '</div>'; };
  /* ---------- offense × defense map: UI.odmap({pts: [{tri, x (off, + = better), y (def, + = better), tip (html)}], w}) ----------
     SVG at width w; team-colour discs with logos, quadrant labels, dashed net-rating diagonals; markers link to the team.
     Wrap it in <div class="odmap"> (styles in style.css). Used by Today and Teams. */
  U.odmap = function (o) {
    var W = o.w, teams = (o.pts || []).filter(function (p) { return num(p.x) && num(p.y); });
    if (!teams.length) return U.empty('', 'No ratings.');
    var Hh = Math.round(Math.max(300, Math.min(560, W * 0.7))), ml = 34, mr = 14, mt = 14, mb = 30;
    var xr = Math.max.apply(null, teams.map(function (t) { return Math.abs(t.x); })) + 1, yr = Math.max.apply(null, teams.map(function (t) { return Math.abs(t.y); })) + 1;
    var X = function (v) { return ml + (v + xr) / (2 * xr) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v + yr) / (2 * yr)) * (Hh - mt - mb); };
    var x0 = X(-xr), x1 = X(xr), y0 = Y(yr), y1 = Y(-yr), cx = X(0), cy = Y(0), uid = String(Math.random()).slice(2, 8), v;
    var s = '<svg width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '"><defs>' +
      '<linearGradient id="omb' + uid + '" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color:var(--dn);stop-opacity:.08"/><stop offset=".5" style="stop-color:var(--pn);stop-opacity:0"/><stop offset="1" style="stop-color:var(--up);stop-opacity:.09"/></linearGradient>' +
      '<clipPath id="omc' + uid + '"><rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '"/></clipPath></defs>';
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="url(#omb' + uid + ')"/>';
    var gs = Math.max(xr, yr) > 12 ? 2 : 1, ts = 2 * gs;   // wide spreads (G League) step the grid by 2 and the ticks by 4
    for (v = -Math.floor(xr / gs) * gs; v <= xr; v += gs) if (v) s += '<line class="gl" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + y0 + '" y2="' + y1 + '" opacity="' + ((v / gs) % 2 ? .45 : 1) + '"/>';
    for (v = -Math.floor(yr / gs) * gs; v <= yr; v += gs) if (v) s += '<line class="gl" x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" opacity="' + ((v / gs) % 2 ? .45 : 1) + '"/>';
    for (v = -Math.floor(xr / ts) * ts; v <= xr; v += ts) s += '<text class="tk" x="' + X(v).toFixed(1) + '" y="' + (y1 + 13) + '" text-anchor="middle">' + (v ? T.sg(v, 0) : '0') + '</text>';
    for (v = -Math.floor(yr / ts) * ts; v <= yr; v += ts) s += '<text class="tk" x="' + (x0 - 7) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + (v ? T.sg(v, 0) : '0') + '</text>';
    s += '<g clip-path="url(#omc' + uid + ')">';
    [-12, -8, -4, 0, 4, 8, 12].forEach(function (c) { s += '<line class="' + (c ? 'iso' : 'iso0') + '" x1="' + X(c + yr) + '" y1="' + Y(-yr) + '" x2="' + X(c - yr) + '" y2="' + Y(yr) + '"/>'; });
    s += '</g>';
    [-8, -4, 0, 4, 8].forEach(function (c) {
      var lx, ly, anc;
      if (c - yr >= -xr && c - yr <= xr) { lx = X(c - yr) + 4; ly = y0 + 10; anc = 'start'; } else if (c - xr >= -yr && c - xr <= yr) { lx = x1 - 4; ly = Y(c - xr) - 5; anc = 'end'; } else return;
      s += '<text class="isol" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anc + '">NET ' + (c ? T.sg(c, 0) : '0') + '</text>';
    });
    s += '<line class="ax" x1="' + cx + '" x2="' + cx + '" y1="' + y0 + '" y2="' + y1 + '"/><line class="ax" x1="' + x0 + '" x2="' + x1 + '" y1="' + cy + '" y2="' + cy + '"/>';
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="none" stroke="var(--ln2)"/>';
    s += '<text class="q qg" x="' + (x1 - 10) + '" y="' + (y0 + 26) + '" text-anchor="end">TWO-WAY</text><text class="q" x="' + (x0 + 10) + '" y="' + (cy - 9) + '">DEFENSE-LED</text>' +
      '<text class="q" x="' + (x1 - 10) + '" y="' + (cy + 17) + '" text-anchor="end">OFFENSE-LED</text><text class="q qb" x="' + (x0 + 10) + '" y="' + (y1 - 10) + '">NEITHER END</text>';
    s += '<text class="at" x="' + x1 + '" y="' + (Hh - 3) + '" text-anchor="end">OFFENSE →</text><text class="at" transform="translate(10 ' + y0 + ') rotate(-90)" text-anchor="end">DEFENSE →</text>';
    var R = W < 900 ? Math.max(9, Math.min(11, Math.round(Math.min(W, Hh) / 40))) : Math.max(9, Math.min(14, Math.round(Math.min(W, Hh) / 38)));
    /* label pass: each tricode tries below its disc, then right, left, above; the first spot that clears every disc and every
       placed label wins (a leader line marks a moved label); if none clears, the least-crowded spot is used */
    var P = teams.map(function (t) { return { t: t, x: X(t.x), y: Y(t.y) }; }), LW = 24, LH = 11, boxes = [];
    function hits(b) { var n = 0; P.forEach(function (q) { var cx = Math.max(b[0], Math.min(q.x, b[2])), cy = Math.max(b[1], Math.min(q.y, b[3])); if ((cx - q.x) * (cx - q.x) + (cy - q.y) * (cy - q.y) < R * R) n++; }); boxes.forEach(function (o2) { if (b[0] < o2[2] && b[2] > o2[0] && b[1] < o2[3] && b[3] > o2[1]) n += 2; }); if (b[0] < x0 || b[2] > x1 || b[1] < y0 || b[3] > y1 + 14) n += 1; return n; }
    P.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (p) {
      var c = [[0, R + 10, 'middle'], [R + 3, 4, 'start'], [-R - 3, 4, 'end'], [0, -R - 4, 'middle']], best = null;
      c.forEach(function (k, i) { var lx = p.x + k[0], ly = p.y + k[1], x0b = k[2] === 'middle' ? lx - LW / 2 : k[2] === 'start' ? lx : lx - LW, b = [x0b, ly - LH + 2, x0b + LW, ly + 2], sc = hits(b) * 10 + i; if (!best || sc < best.sc) best = { sc: sc, k: k, b: b }; });
      boxes.push(best.b); p.lab = best.k;
    });
    P.slice().sort(function (a, b) { return (a.t.x + a.t.y) - (b.t.x + b.t.y); }).forEach(function (p) {
      /* optional per-point overrides (round 6, G League): key (T.LOGO key), col, href, label, name */
      var t = p.t, key = t.key || t.tri, l = T.LOGO[key], col = t.col || T.color(t.tri), tip = t.tip || t.tri, tm = T.TM[t.tri], k = p.lab;
      s += '<g class="mk" data-href="' + (t.href || T.href('team', [t.tri])) + '" data-tip="' + esc(tip) + '" transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')">' +
        '<title>' + esc(t.name || (tm ? tm.city + ' ' + tm.name : t.tri)) + '</title>' +
        '<circle r="' + R + '" fill="' + col + '" fill-opacity=".22" stroke="' + col + '" stroke-opacity=".75"/>' +
        (l ? '<image href="' + T.lsrc(key) + '" x="' + (-R + 3) + '" y="' + (-R + 3) + '" width="' + (2 * R - 6) + '" height="' + (2 * R - 6) + '"/>' : '') +
        '<text x="' + k[0] + '" y="' + k[1] + '" text-anchor="' + k[2] + '">' + esc(t.label || t.tri) + '</text></g>';
    });
    return s + '</svg>';
  };


  /* ---------- date rail (M2): a clean, light row of days ----------
     UI.rail({days: [{d: 'YYYY-MM-DD', href, kind: 'final'|'next'|'none'}], on: 'YYYY-MM-DD', today: 'YYYY-MM-DD',
              prev: href, next: href, right: html})
     Month names mark the first day shown in each month; a small dot marks a day with games (filled = finals, hollow =
     upcoming); days with no games are dim and not links; the selected day is underlined in the accent. No counts or boxes.
     The rail scrolls itself so the selected day is centred (done by the shell after render). */
  var DW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  U.rail = function (o) {
    var lastM = null, days = (o.days || []).map(function (x) { return typeof x === 'string' ? { d: x } : x; });
    var cells = days.map(function (x) {
      var dt = new Date(x.d + 'T12:00:00Z'), m = dt.getUTCMonth(), mk = m !== lastM ? '<span class="rm">' + MN[m] + '</span>' : ''; lastM = m;
      var on = x.d === o.on, td = x.d === o.today, has = x.kind && x.kind !== 'none', tag = x.href && has ? 'a' : 'span';
      return mk + '<' + tag + ' class="rd' + (on ? ' on' : '') + (td ? ' td' : '') + (has ? ' ' + x.kind : ' none') + (dt.getUTCDay() === 1 ? ' mon' : '') + '"' + (tag === 'a' ? ' href="' + esc(x.href) + '"' : '') + ' data-d="' + x.d + '"' + (x.tip ? ' data-tip="' + esc(x.tip) + '"' : '') + '>' +
        '<i>' + DW[dt.getUTCDay()] + '</i><b>' + dt.getUTCDate() + '</b><s></s></' + tag + '>';
    }).join('');
    var arrow = function (h, c, lab) { return h ? '<a class="ra" href="' + esc(h) + '" aria-label="' + lab + '">' + c + '</a>' : '<span class="ra off">' + c + '</span>'; };
    return '<nav class="drail" aria-label="Dates">' + arrow(o.prev, '‹', 'Previous day') + '<div class="rs">' + cells + '</div>' + arrow(o.next, '›', 'Next day') + (o.right ? '<span class="rr">' + o.right + '</span>' : '') + '</nav>';
  };
  function centreRails(root) {
    (root || document).querySelectorAll('.drail:not([data-c]) .rs').forEach(function (rs) {
      var on = rs.querySelector('.rd.on') || rs.querySelector('.rd.td'); rs.parentNode.setAttribute('data-c', '');
      if (on && rs.clientWidth) rs.scrollLeft = Math.max(0, on.offsetLeft - rs.offsetLeft - rs.clientWidth / 2 + on.offsetWidth / 2);
      wholeDays(rs);
    });
  }
  /* G5: the rail shows whole days only: snap the left edge to a day and cut the width at the last day that fits */
  function wholeDays(rs) {
    rs.style.maxWidth = ''; var cw = rs.clientWidth; if (!cw) return;
    var kids = [].slice.call(rs.children).filter(function (c) { return c.classList.contains('rd'); }); if (!kids.length) return;
    var base = rs.offsetLeft, sl = rs.scrollLeft, L = function (c) { return c.offsetLeft - base; }, first = null, k;
    for (k = 0; k < kids.length; k++) if (L(kids[k]) >= sl - 1) { first = kids[k]; break; }
    if (first) { var pm = first.previousElementSibling; sl = pm && pm.classList.contains('rm') ? L(pm) : L(first); rs.scrollLeft = sl; sl = rs.scrollLeft; }
    var right = 0; kids.forEach(function (c) { var r = L(c) + c.offsetWidth - sl; if (r <= cw + 0.5) right = Math.max(right, r); });
    if (right > 0 && right < cw - 1) rs.style.maxWidth = Math.ceil(right) + 'px';
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', function () { clearTimeout(U._rz); U._rz = setTimeout(function () { document.querySelectorAll('.drail .rs').forEach(wholeDays); }, 150); });
  U.centreRails = centreRails;

  /* ---------- dev checks (?dev): headlines over 90 characters (G3) are outlined with their length ---------- */
  function devChecks(root) {
    if (!DEV) return;
    (root || document).querySelectorAll('.sxhl:not([data-n])').forEach(function (p) { var n = p.textContent.trim().length; p.setAttribute('data-n', n); if (n > 90) p.classList.add('long'); });
  }

  /* ---------- headline auto-links ----------
     Every bold name in a section headline (.sxhl b) that is exactly a current player's name, a team's full name,
     nickname, unique city or tricode becomes a link, so views need not build links inside sentences. Runs on any
     change under #main (one pass per animation frame); skips the page's own subject. */
  var NM = null;
  function nameMap() {
    if (NM) return NM;
    NM = {}; var dup = {}, cities = {};
    Object.keys(T.P || {}).forEach(function (id) { var n = T.P[id].n; if (!n) return; if (NM[n]) dup[n] = 1; NM[n] = T.purl(id); });
    Object.keys(dup).forEach(function (n) { delete NM[n]; });
    Object.keys(T.TM || {}).forEach(function (k) { var t = T.TM[k]; if (!t || !t.name) return; var h = '#/team/' + k; NM[k] = h; NM[t.city + ' ' + t.name] = h; NM[t.name] = h; cities[t.city] = cities[t.city] ? 0 : h; });
    NM['LA Clippers'] = '#/team/LAC'; NM['LA Lakers'] = '#/team/LAL';
    Object.keys(cities).forEach(function (c) { if (cities[c] && !NM[c]) NM[c] = cities[c]; });
    return NM;
  }
  U.autolink = function (root) {
    if (!T.P || !T.TM) return;
    var map = nameMap(), here = location.hash.split('/').slice(0, 3).join('/');
    (root || document).querySelectorAll('.sxhl b:not([data-al]), .cap b:not([data-al])').forEach(function (b) {
      b.setAttribute('data-al', '');
      if (b.querySelector('a') || b.closest('a')) return;
      var h = map[b.textContent.trim()];
      if (h && h !== here) b.innerHTML = '<a class="al" href="' + h + '">' + b.innerHTML + '</a>';
    });
  };
  /* ---------- a11y + layout passes (round 3), run after every change under #main ----------
     linkify: clickable divs / SVG groups with data-href (not rows, not links) become focusable links (Enter opens: core.js)
     fitTables: .tw gets .fit when its table is no wider than the box, so the sticky header can stick to the viewport
     U.edges(el): .fr on a sideways-scrolling row (nav, tabs, strip) while more is hidden to the right */
  function linkify(root) {
    (root || document).querySelectorAll('[data-href]:not(a):not(tr):not([tabindex])').forEach(function (el) {
      el.setAttribute('tabindex', '0'); el.setAttribute('role', 'link');
      if (!el.getAttribute('aria-label') && !el.querySelector('title')) { var t = el.getAttribute('data-tip'); if (t) el.setAttribute('aria-label', t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)); }
    });
  }
  /* chartA11y (round 4): linked marks inside a chart (<a data-tip>) take their tip as the accessible name; a chart svg with
     no role gets one and a name: role="img" (or "group" when it holds links, so they stay reachable), named by data-label,
     else its section's label + headline, else 'Chart'. Small svgs (icons, sparklines under 80 px wide) are left alone. */
  function tipText(t) { return String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140); }
  function chartA11y(root) {
    (root || document).querySelectorAll('svg a[data-tip]:not([aria-label])').forEach(function (a) { var t = tipText(a.getAttribute('data-tip')); if (t) a.setAttribute('aria-label', t); });
    (root || document).querySelectorAll('svg:not([role]):not([aria-hidden]):not([aria-label])').forEach(function (g) {
      if (g.closest('a, button, svg svg') || g.parentNode.closest('svg')) return;
      var w = parseFloat(g.getAttribute('width')) || g.clientWidth || 0; if (w && w < 80) return;
      var sx = g.closest('section.sx, .card, figure'), lab = g.getAttribute('data-label'), l = sx && sx.querySelector('.sxl, h2, h3, figcaption'), h = sx && sx.querySelector('.sxhl');
      if (!lab) lab = [l && l.textContent, h && h.textContent].filter(Boolean).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).join(': ').slice(0, 200) || 'Chart';
      g.setAttribute('role', g.querySelector('a, [data-href], [tabindex]') ? 'group' : 'img'); g.setAttribute('aria-label', lab);
    });
  }
  U.chartA11y = chartA11y;
  function scroller(el) { var cs = getComputedStyle(el); return /(auto|scroll|hidden)/.test(cs.overflowX + cs.overflowY); }
  function fitTables(root) {
    (root || document).querySelectorAll('.tw').forEach(function (w) {
      var t = w.querySelector('table'); if (!t || !w.clientWidth) return;
      var fit = t.offsetWidth <= w.clientWidth + 1;
      if (fit) for (var p = w.parentElement; p && p.id !== 'main' && p !== document.body; p = p.parentElement) if (scroller(p)) { fit = false; break; }   // a scrolling ancestor would catch the sticky header
      if (w.classList.contains('fit') !== fit) w.classList.toggle('fit', fit);
      if (fit && scroller(w)) w.classList.remove('fit');   // a view keeps this box scrolling: leave its header at top 0
    });
  }
  U.edges = function (el) {
    if (!el) return;
    var more = el.scrollWidth > el.clientWidth + 2, end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    el.classList.toggle('fr', more && !end);
    return { more: more, start: el.scrollLeft <= 1, end: end };
  };
  function edgesAll() { document.querySelectorAll('#nav, .ptabs, .tabs').forEach(U.edges); }
  document.addEventListener('scroll', function (e) { var t = e.target; if (t && t.nodeType === 1 && t.matches('#nav, .ptabs, .tabs')) U.edges(t); }, true);
  window.addEventListener('resize', function () { clearTimeout(U._rz2); U._rz2 = setTimeout(function () { fitTables(document.getElementById('main')); edgesAll(); }, 120); });
  U.fitTables = fitTables;
  function watchMain() {
    var main = document.getElementById('main'), queued = false;
    if (!main || !window.MutationObserver) return;
    new MutationObserver(function () {
      if (queued) return; queued = true;
      var run = function () { if (!queued) return; queued = false; U.autolink(main); centreRails(main); devChecks(main); linkify(main); chartA11y(main); syncSeg(main); fitTables(main); edgesAll(); };
      requestAnimationFrame(run); setTimeout(run, 60);   // rAF is throttled in hidden tabs / iframes: the timeout is the fallback
    }).observe(main, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchMain); else watchMain();   // the publish build loads ui.js after the gate
})();
