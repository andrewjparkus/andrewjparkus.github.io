/* PLYR — the player page, in Hoops Terminal 3's anatomy. Distributions drawn as distributions: fantasy-points density,
   per-stat ridgelines, milestones (P(30+), double-double, triple-double), minutes, sim vs ESPN vs books, last 10 actual vs
   projected (retrodictive), 9-cat z profile, compare overlay, PNG share card.
   Routes: #/PLYR (pick list; add 9CAT to rank by 9-cat) · #/PLYR/<pid>[/<tab>] (tabs: dist · log · src) ·
   #/PLYR/<pid>/<pid>[/<pid>] (compare) · add CARD to open the card preview. Keys: c share card, Esc close it, f filter.
   No player data in this file: everything comes from T.P / T.draws. */
(function () {
  'use strict';
  var DASH = T.DASH, MINUS = T.MINUS, PM = '±';
  var COL = ['var(--ac)', 'var(--vio)', 'var(--sun)'], DSH = ['', '5 3', '1.5 2.5'], LET = ['A', 'B', 'C'];
  var RS = [['pts', 'PTS', 30], ['reb', 'REB', 10], ['ast', 'AST', 10], ['fg3', '3PM', 4], ['stl', 'STL', 3], ['blk', 'BLK', 3], ['tov', 'TO', 5]];
  var TABS = [['overview', 'Overview'], ['dist', 'Distributions'], ['log', 'Game log'], ['src', 'vs ESPN / books']];
  var uid = 0;

  /* ---------------- small helpers ---------------- */
  function alive(el) { return !!el && document.body.contains(el); }
  function f1(v) { return T.fx(v, 1); }
  function bandTxt(b) { return b[0] === b[1] ? String(b[0]) : b[0] + '–' + b[1]; }   // one-value band prints once, as RANK does
  function esc(s) { return T.esc(s); }
  function sum(h) { var s = 0, i; for (i = 0; i < h.length; i++) s += h[i]; return s; }
  function smooth3(h) { var o = [], i, n = h.length; for (i = 0; i < n; i++) o.push(.25 * (h[i - 1] || 0) + .5 * h[i] + .25 * (h[i + 1] || 0)); return o; }
  function qInt(h, q) { var t = sum(h), c = 0, i; if (!t) return 0; for (i = 0; i < h.length; i++) { c += h[i] / t; if (c >= q) return i; } return h.length - 1; }
  function pGE(h, t) { var tot = sum(h), s = 0, i; if (!tot) return null; for (i = Math.max(0, t); i < h.length; i++) s += h[i]; return s / tot; }
  function cdfAt(h, e0, st, x) { var tot = sum(h), c = 0, i, a; if (!tot) return null; for (i = 0; i < h.length; i++) { a = e0 + i * st; if (x >= a + st) c += h[i]; else if (x > a) c += h[i] * (x - a) / st; } return c / tot; }
  function niceTicks(lo, hi, n) { var sp = hi - lo, raw = sp / (n || 6), mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), st = [1, 2, 5, 10].map(function (m) { return m * mag; }).filter(function (s) { return s >= raw; })[0] || mag, o = [], v; for (v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) o.push(+v.toFixed(6)); return o; }
  function smoothPath(pts) {   // Catmull-Rom through [x, y] points
    if (pts.length < 3) return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1), i, p0, p1, p2, p3, c1x, c1y, c2x, c2y;
    for (i = 0; i < pts.length - 1; i++) {
      p0 = pts[i - 1] || pts[i]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[i + 2] || p2;
      c1x = p1[0] + (p2[0] - p0[0]) / 6; c1y = p1[1] + (p2[1] - p0[1]) / 6; c2x = p2[0] - (p3[0] - p1[0]) / 6; c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += 'C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + Math.max(c2y, 0).toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  function pwin(a, b) { var s = 0, ca = 0, i, ta = sum(a), tb = sum(b); for (i = 0; i < a.length; i++) { s += a[i] / ta * (ca + 0.5 * b[i] / tb); ca += b[i] / tb; } return s; }   // P(A > B), independent, ties half
  function eFP(p) { return p.espn && p.espn.fp != null ? p.espn.fp : null; }   // ESPN can list a player with no projection (fp and s null)
  function eMin(p) { return p.espn && p.espn.s && p.espn.s.min ? p.espn.s.min : null; }
  function pc(v, n) { return v == null ? DASH : T.pct(v, n); }

  /* fantasy-points summary from p.q / p.fh */
  function fpSum(p) { return { lo: p.q[1], med: p.q[3], hi: p.q[5], p30: T.distP(p.fh, -20, 5, 30), p40: T.distP(p.fh, -20, 5, 40), p50: T.distP(p.fh, -20, 5, 50) }; }
  function fpDomain(ps) {
    var lo = 1e9, hi = -1e9;
    ps.forEach(function (p) { var t = sum(p.fh), c = 0, i, a = null, b = null; for (i = 0; i < p.fh.length; i++) { c += p.fh[i] / t; if (a == null && c > 0.002) a = -20 + 5 * i; if (c < 0.998) b = -20 + 5 * (i + 2); } lo = Math.min(lo, a == null ? 0 : a); hi = Math.max(hi, b == null ? 100 : b); });
    return [Math.min(0, Math.floor(lo / 10) * 10), Math.ceil(hi / 10) * 10];
  }
  function fpDom2(ps) { var d = fpDomain(ps), hi = Math.max.apply(null, ps.map(function (p) { return Math.ceil((p.q[6] * 1.08 + 8) / 10) * 10; })); return [d[0], Math.max(60, Math.min(d[1], hi))]; }
  /* one formatter for Σz (the raw float, one decimal, true minus) and one for a low–high range (true minus; 'to' when a
     bound is negative so the dash is not read as a sign) */
  function zf(v) { return T.sg(v == null ? v : +v, 1); }
  function rng(lo, hi) { return T.fx(lo, 0) + (lo < 0 || hi < 0 ? ' to ' : '–') + T.fx(hi, 0); }
  /* the week a decision is for: this fantasy week, or next once it has one or no slate days left */
  function slateLeft(w) { var td = T.today(), wk = T.W[w], seen = {}, n = 0; if (!wk) return 0; T.G.forEach(function (g) { if (g.d >= td && g.d >= wk.s && g.d <= wk.e && !g.f && !seen[g.d]) { seen[g.d] = 1; n++; } }); return n; }
  function decisionWeek() { var cw = Math.max(0, T.week()); return T.W[cw + 1] && slateLeft(cw) <= 1 ? cw + 1 : cw; }
  function nextPlay(p) { var g = T.pgames(p, { from: T.today() })[0]; return g ? g.pp : p.pp; }
  var AVSRC = { feed: 'injury feed', desk: 'Desk injury', roster: 'roster model', 'default': 'default 90%' };
  function slug(s) { return String(s || 'player').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  /* the threshold the headline quotes: the highest of 20/30/40/50 he clears in at least half his games */
  function clearT(p) { var t = 20; [30, 40, 50].forEach(function (x) { if (T.distP(p.fh, -20, 5, x) >= .5) t = x; }); return t; }

  /* ---------------- distribution drawing (SVG string) ----------------
     S: [{h (weights), e0, st (bin i spans [e0 + i·st, e0 + (i+1)·st)), color, dash, mean, band: [a, b], smooth (3-tap), bars, fillA}]
     o: {lo, hi, mx (shared max weight), ticks, axis, padT, after(X, base, H, w), tip(i, a, b) -> tooltip text for bin i of series 0} */
  function ridge(w, h, S, o) {
    var lo = o.lo, hi = o.hi, sp = (hi - lo) || 1, padT = o.padT == null ? 3 : o.padT, padB = o.axis ? 15 : 2, H = h - padT - padB, base = h - padB;
    var X = function (v) { return (v - lo) / sp * w; }, id = 'rg' + (++uid), s = '', defs = '', hits = '';
    var mx = o.mx || Math.max.apply(null, S.map(function (r) { return Math.max.apply(null, (r.smooth ? smooth3(r.h) : r.h).concat([1e-9])); }));
    (o.ticks || niceTicks(lo, hi, 6)).forEach(function (t) {
      var x = X(t); if (x < 0 || x > w) return;
      s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + padT + '" y2="' + base + '" stroke="var(--ln)" stroke-width="1" shape-rendering="crispEdges"/>';
      if (o.axis) s += '<text x="' + x.toFixed(1) + '" y="' + (h - 3) + '" text-anchor="' + (x < 12 ? 'start' : x > w - 12 ? 'end' : 'middle') + '" class="pl-tk">' + t + '</text>';
    });
    s += '<line x1="0" x2="' + w + '" y1="' + (base + .5) + '" y2="' + (base + .5) + '" stroke="var(--ln2)" shape-rendering="crispEdges"/>';
    defs += '<clipPath id="' + id + '_p"><rect x="0" y="0" width="' + w + '" height="' + (base + 1) + '"/></clipPath>'; s += '<g clip-path="url(#' + id + '_p)">';
    S.forEach(function (r, k) {
      var hh = r.smooth ? smooth3(r.h) : r.h, c = r.color, i, n = hh.length, fa = r.fillA == null ? .2 : r.fillA, cid = id + '_' + k;
      var Y = function (v) { return base - v / mx * H * .97; };
      if (r.band) defs += '<clipPath id="' + cid + '"><rect x="' + X(r.band[0]).toFixed(1) + '" y="0" width="' + Math.max(0, X(r.band[1]) - X(r.band[0])).toFixed(1) + '" height="' + h + '"/></clipPath>';
      if (r.bars) {
        for (i = 0; i < n; i++) {
          var a = X(r.e0 + i * r.st), b = X(r.e0 + (i + 1) * r.st), ct = r.e0 + (i + .5) * r.st, inb = r.band && ct >= r.band[0] && ct <= r.band[1];
          if (b < 0 || a > w || hh[i] <= 0) continue;
          s += '<rect x="' + (a + 1).toFixed(1) + '" y="' + Y(hh[i]).toFixed(1) + '" width="' + Math.max(1, b - a - 2).toFixed(1) + '" height="' + (base - Y(hh[i])).toFixed(1) + '" fill="' + c + '" fill-opacity="' + (inb ? .55 : .2) + '"/>';
        }
      } else {
        var pts = [], f0 = -1, f1i = -1;
        for (i = 0; i < n; i++) { var ct2 = r.e0 + (i + .5) * r.st; if (ct2 < lo - r.st || ct2 > hi + r.st) continue; if (f0 < 0 && hh[i] > mx * .002) f0 = i; if (hh[i] > mx * .002) f1i = i; }
        if (f0 < 0) return;
        f0 = Math.max(0, f0 - 1); f1i = Math.min(n - 1, f1i + 1);
        for (i = f0; i <= f1i; i++) pts.push([X(r.e0 + (i + .5) * r.st), Y(hh[i])]);
        var d = smoothPath(pts), area = d + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + base + 'L' + pts[0][0].toFixed(1) + ' ' + base + 'Z';
        s += '<path d="' + area + '" fill="' + c + '" fill-opacity="' + (fa * .55).toFixed(3) + '"/>';
        if (r.band) s += '<path d="' + area + '" fill="' + c + '" fill-opacity="' + (fa * 1.9).toFixed(3) + '" clip-path="url(#' + cid + ')"/>';
        s += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.5" stroke-linejoin="round"' + (r.dash ? ' stroke-dasharray="' + r.dash + '"' : '') + '/>';
      }
      if (r.mean != null) { var mxp = X(r.mean).toFixed(1), mc = S.length > 1 ? c : 'var(--tx)'; s += '<line x1="' + mxp + '" x2="' + mxp + '" y1="' + padT + '" y2="' + base + '" stroke="' + mc + '" stroke-width="1.4"' + (r.dash ? ' stroke-dasharray="' + r.dash + '"' : '') + '/>'; }
    });
    s += '</g>';
    if (o.tip && S[0]) {   // hover layer: one invisible column per bin, taller than the mark
      var r0 = S[0], j;
      for (j = 0; j < r0.h.length; j++) {
        var xa = X(r0.e0 + j * r0.st), xb = X(r0.e0 + (j + 1) * r0.st); if (xb < 0 || xa > w) continue;
        var tt = o.tip(j, r0.e0 + j * r0.st, r0.e0 + (j + 1) * r0.st); if (!tt) continue;
        hits += '<rect class="pl-hit" x="' + Math.max(0, xa).toFixed(1) + '" y="0" width="' + Math.max(1, Math.min(w, xb) - Math.max(0, xa)).toFixed(1) + '" height="' + base + '" data-tip="' + esc(tt) + '"/>';
      }
    }
    if (o.after) s += o.after(X, base, H, w);
    return '<svg class="pl-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img"' + (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '><defs>' + defs + '</defs>' + s + hits + '</svg>';
  }
  function histSeries(hs, k, color, p) {   // integer stat histogram -> ridge series
    var h = hs[k], big = k === 'pts', bars = k !== 'pts' && h.length > 0;
    return { h: h, e0: -.5, st: 1, color: color, mean: p.s[k], band: [qInt(h, .1) - .5, qInt(h, .9) + .5], bars: !big && bars && domainHi(h) <= 24, smooth: big || domainHi(h) > 24 };
  }
  function domainHi(h) { return Math.max(6, qInt(h, .995) + 2); }
  function fpSeries(p, color) { return { h: p.fh, e0: -20, st: 5, color: color, mean: p.fp, band: [p.q[1], p.q[5]], fillA: .22 }; }
  function fpTip(p) { var t = sum(p.fh); return function (i, a, b) { var v = p.fh[i] / t; if (v < .0005) return ''; return a + '–' + b + ' FP: ' + T.pct(v, 1) + ' of games · P(' + a + '+) ' + pc(T.distP(p.fh, -20, 5, a)); }; }
  function intTip(h, lab) { var t = sum(h); return function (i) { var v = h[i] / t; if (!t || v < .0005) return ''; return (i === h.length - 1 ? i + '+' : i) + ' ' + lab + ': ' + T.pct(v, 1) + ' of games · P(' + i + '+) ' + pc(pGE(h, i)); }; }

  /* ---------------- chart slots: svg strings painted at the measured width, repainted on resize ---------------- */
  function Slots(root) {
    var list = [], lastW = 0, raf = 0, ro = null;
    function paint() { list.forEach(function (s) { if (!alive(s.el)) return; var w = Math.floor(s.el.clientWidth); if (w > 20) s.el.innerHTML = s.fn(w); }); }
    function sched() { var w = root.clientWidth; if (Math.abs(w - lastW) < 2) return; lastW = w; cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { if (alive(root)) paint(); }); }
    if (window.ResizeObserver) { ro = new ResizeObserver(sched); ro.observe(root); }
    return { add: function (el, fn) { if (el) { list.push({ el: el, fn: fn }); } }, paint: function () { lastW = root.clientWidth; paint(); }, stop: function () { if (ro) ro.disconnect(); cancelAnimationFrame(raf); } };
  }

  /* ---------------- css ---------------- */
  function css() {
    if (document.getElementById('css-PLYR')) return;
    var st = document.createElement('style'); st.id = 'css-PLYR';
    st.textContent = [
      '.v-PLYR .pl-svg { display: block; overflow: visible; }',
      '.v-PLYR .pl-tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-PLYR .pl-lb { font: 600 10px var(--mono); letter-spacing: .02em; }',
      '.v-PLYR .pl-hit { fill: transparent; }',
      '.v-PLYR .pl-hit:hover { fill: var(--tx); fill-opacity: .05; }',
      '.v-PLYR div.leg { margin-top: 10px; }',
      '.v-PLYR .pl-srct { max-width: 1120px; }',
      '.v-PLYR .pl-ax { font: 10px var(--mono); color: var(--mu); margin-top: 4px; text-align: right; }',
      '.v-PLYR .pl-ov { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr); gap: 40px; align-items: start; }',
      '.v-PLYR .pl-ov > div { min-width: 0; }',
      '.v-PLYR .pl-act { display: flex; gap: 10px; align-items: center; }',
      '.v-PLYR .pl-pk { max-width: none; }', '.v-PLYR .pl-pk table.grid { width: 100%; }', '.v-PLYR .pl-pk .pl-ng { font: var(--t-meta) var(--mono); white-space: nowrap; }', '.v-PLYR .pl-pk .pl-ng b { font-weight: 500; color: var(--tx); display: inline-block; min-width: 52px; }',
      '.v-PLYR .pl-rkl { margin-left: 14px; color: var(--tx2); }',
      '.v-PLYR .pl-btn { font: 600 10.5px/28px var(--mono); letter-spacing: .1em; text-transform: uppercase; border: 1px solid var(--ctl); border-radius: 2px; color: var(--tx2); padding: 0 12px; white-space: nowrap; cursor: pointer; display: inline-block; background: transparent; }',
      '.v-PLYR .pl-btn:hover, .v-PLYR .pl-btn:focus-visible { color: var(--amt); border-color: var(--am); }',
      '.v-PLYR .pl-find { position: relative; display: inline-block; }',
      '.v-PLYR .pl-find .in { width: 230px; height: 30px; }',
      '.v-PLYR .pl-find .dd { position: absolute; z-index: 30; top: 33px; right: 0; min-width: 280px; background: var(--pn); border: 1px solid var(--ln2); border-radius: 3px; box-shadow: 0 10px 28px rgba(0,0,0,.35); padding: 4px 0; }',
      '.v-PLYR .pl-find .dd a { display: flex; gap: 8px; align-items: center; padding: 6px 10px; font: 13px var(--sans); color: var(--tx2); }',
      '.v-PLYR .pl-find .dd a:hover, .v-PLYR .pl-find .dd a.on { background: var(--pn2); color: var(--amt); }',
      '.v-PLYR .pl-find .dd a span { margin-left: auto; font: 11px var(--mono); color: var(--mu); }',
      '.v-PLYR .pl-cap { display: flex; gap: 6px 18px; flex-wrap: wrap; align-items: baseline; margin-top: 14px; }',
      '.v-PLYR .pl-cap .inums.in-sh { margin-top: 0; }',
      '.v-PLYR .pl-rr { display: grid; grid-template-columns: 70px minmax(0, 1fr) 168px; gap: 14px; align-items: center; border-bottom: 1px solid var(--ln); padding: 6px 0; }',
      '.v-PLYR .pl-rr:last-child { border-bottom: 0; }',
      '.v-PLYR .pl-rr .nm { font: 600 10px var(--mono); letter-spacing: .1em; color: var(--mu); }',
      '.v-PLYR .pl-rr .mn { font: 600 18px/1.15 var(--mono); letter-spacing: -.02em; font-variant-numeric: tabular-nums; }',
      '.v-PLYR .pl-rr .rg { font: 11px/1.6 var(--mono); color: var(--mu); text-align: right; white-space: nowrap; }',
      '.v-PLYR .pl-rr .rg b { color: var(--tx); font-weight: 600; }',
      '.v-PLYR .pl-z { display: grid; grid-template-columns: 40px minmax(0, 1fr) 50px 52px; gap: 10px; align-items: center; height: 26px; border-bottom: 1px solid var(--ln); }',
      '.v-PLYR .pl-z .nm { font: 600 10px var(--mono); letter-spacing: .08em; color: var(--mu); }',
      '.v-PLYR .pl-zb { position: relative; height: 12px; }',
      '.v-PLYR .pl-zb::before { content: ""; position: absolute; left: 50%; top: -6px; bottom: -6px; width: 1px; background: var(--ln2); }',
      '.v-PLYR .pl-zb i { position: absolute; top: 0; bottom: 0; border-radius: 1px; }',
      '.v-PLYR .pl-z .raw { font: 11px var(--mono); color: var(--mu); text-align: right; }',
      '.v-PLYR .pl-z .zv { font: 600 12px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
      '.v-PLYR .pl-zs { display: grid; grid-template-columns: 40px minmax(0, 1fr) 50px 52px; gap: 10px; font: 10px var(--mono); color: var(--mu); padding-top: 5px; }',
      '.v-PLYR .pl-zs span { display: flex; justify-content: space-between; }',
      '.v-PLYR .pl-key { display: flex; gap: 6px 16px; flex-wrap: wrap; font: 10.5px var(--mono); color: var(--mu); margin-top: 10px; align-items: center; }',
      '.v-PLYR .pl-key svg { vertical-align: -2px; margin-right: 5px; }',
      '.v-PLYR .pl-up td.n, .v-PLYR .pl-tbl td.n { font-variant-numeric: tabular-nums; }',
      '.v-PLYR .pl-tbl td.n.mu { color: var(--mu); }',
      '.v-PLYR .pl-ms div.hb { font-size: 12.5px; }',
      '.v-PLYR .pl-ms div.hb > .l { font: 11px var(--mono); }',
      '.v-PLYR .pl-ms div.hb > .v { font: 600 12px var(--mono); text-align: right; min-width: 44px; }',
      '.v-PLYR .pl-heads { display: grid; gap: 28px; margin: 0 0 30px; }',
      '.v-PLYR .pl-hd { display: flex; gap: 14px; align-items: center; min-width: 0; padding-top: 12px; border-top: 1px solid var(--ln2); }',
      '.v-PLYR .pl-hd h3 { margin: 0 0 3px; font: 600 19px/1.15 var(--sans); letter-spacing: -.015em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; gap: 8px; align-items: center; }',
      '.v-PLYR .pl-hd .pm { font: 11.5px var(--mono); color: var(--mu); display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }',
      '.v-PLYR .pl-hd .inums { margin-top: 8px; }',
      '.v-PLYR .pl-hd .x { margin-left: auto; align-self: flex-start; font: 10.5px var(--mono); color: var(--mu); }',
      '.v-PLYR .pl-hd .x:hover { color: var(--dn); }',
      '.v-PLYR .pl-sw { display: inline-flex; align-items: center; gap: 5px; font: 700 10.5px var(--mono); color: var(--mu); }',
      '.v-PLYR .pl-best { color: var(--up); font-weight: 650; }',
      '.v-PLYR .pl-cmpt tr.gh td { font: 600 10px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); padding-top: 14px; border-bottom: 1px solid var(--ln2); }',
      '.v-PLYR .pl-cmpt th.n { white-space: nowrap; }',
      '.v-PLYR .pl-modal { position: fixed; inset: 0; z-index: 70; background: rgba(0,0,0,.78); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px; }',
      '.v-PLYR .pl-modal canvas { max-width: min(92vw, 1080px); max-height: 70vh; box-shadow: 0 18px 48px rgba(0,0,0,.6); }',
      '.v-PLYR .pl-modal .bar { display: flex; gap: 8px; align-items: center; }',
      '.v-PLYR .pl-modal .pl-btn { background: var(--pn); }',
      '.v-PLYR .pl-pkf { display: flex; gap: 10px; align-items: center; }',
      '.v-PLYR .pl-pkf .in { width: 240px; height: 30px; }',
      '@media (max-width: 1180px) { .v-PLYR .pl-ov { grid-template-columns: minmax(0, 1fr); gap: 0; } }',
      '@container pane (max-width: 900px) {',
      '  .v-PLYR .pl-ov { grid-template-columns: minmax(0, 1fr); gap: 0; }',
      '  .v-PLYR .ph .inums.in-lg { font-size: 19px; }',
      '  .v-PLYR .ph .inums.in-sh { font-size: 13px; }',
      '  .v-PLYR .ph .fc { width: 44px !important; height: 44px !important; }',
      '  .v-PLYR .pl-find .in, .v-PLYR .pl-pkf .in { width: 170px; }',
      '  .v-PLYR .pl-rr { grid-template-columns: 52px minmax(0, 1fr) 120px; gap: 8px; }',
      '  .v-PLYR .pl-rr .mn { font-size: 15px; }',
      '  .v-PLYR .pl-heads { grid-template-columns: minmax(0, 1fr) !important; gap: 4px; }',
      '  .v-PLYR .pl-hd .fc { display: none; }',
      '  .v-PLYR .pl-hide { display: none; }',
      '  .v-PLYR .tgrp { display: none; }',
      '  .v-PLYR .pl-log [data-k=fg3], .v-PLYR .pl-log [data-k=stl], .v-PLYR .pl-log [data-k=blk], .v-PLYR .pl-log [data-k=tov], .v-PLYR .pl-log [data-k=min] { display: none; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------------- shared bits ---------------- */
  function finder(ids) {
    return '<span class="pl-find"><input class="in" data-find placeholder="' + (ids.length > 1 ? 'Swap in a player…' : 'Compare with…') + '" aria-label="' + (ids.length > 1 ? 'Add a player to compare' : 'Compare with another player') + '" autocomplete="off" spellcheck="false"><span class="dd" role="listbox" hidden></span></span>';
  }
  function bindFinder(root, ids) {
    var inp = root.querySelector('[data-find]'), dd = root.querySelector('.pl-find .dd'), hits = [], on = 0;
    if (!inp) return;
    function show() {
      var q = inp.value.trim().toLowerCase(); if (!q) { dd.hidden = true; return; }
      hits = T.findPlayers(q, { n: 7, skip: ids }); on = 0;
      dd.innerHTML = hits.map(function (p, i) { return '<a href="#/PLYR/' + ids.concat([p.id]).slice(-3).join('/') + '" role="option" class="' + (i === on ? 'on' : '') + '">' + T.logo(p.t) + esc(p.n) + '<span>' + p.t + ' · ' + f1(p.fp) + '</span></a>'; }).join('');
      dd.hidden = !hits.length;
    }
    inp.addEventListener('input', show);
    inp.addEventListener('keydown', function (e) {
      var as = dd.querySelectorAll('a');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % Math.max(1, as.length); as.forEach(function (a, i) { a.classList.toggle('on', i === on); }); }
      else if (e.key === 'Enter' && as[on]) { e.preventDefault(); as[on].click(); }
      else if (e.key === 'Escape') { inp.value = ''; dd.hidden = true; inp.blur(); }
    });
    inp.addEventListener('blur', function () { setTimeout(function () { dd.hidden = true; }, 160); });
  }
  function swatch(i) { return '<svg width="16" height="8" aria-hidden="true"><line x1="0" x2="16" y1="4" y2="4" stroke="' + COL[i] + '" stroke-width="2.5"' + (DSH[i] ? ' stroke-dasharray="' + DSH[i] + '"' : '') + '/></svg>'; }
  function zRow(lab, z, mx, raw, tip) {
    var w = Math.min(1, Math.abs(z) / mx) * 50;
    return '<div class="pl-z" data-tip="' + esc(tip) + '"><span class="nm">' + lab + '</span><span class="pl-zb"><i style="background:var(--' + (z >= 0 ? 'up' : 'dn') + ');' + (z >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></i></span><span class="zv ' + T.cls(z, .25) + '">' + T.sg(z, 2) + '</span><span class="raw">' + raw + '</span></div>';
  }
  function zScale(mx, raw) { return '<div class="pl-zs"><span></span><span><i>' + MINUS + mx + '</i><i>0</i><i>+' + mx + '</i></span><span style="text-align:right">z</span><span style="text-align:right">' + (raw || '') + '</span></div>'; }
  function catRaw(p, c) { return c.pct ? (p.s[c.den] ? (p.s[c.num] / p.s[c.den] * 100).toFixed(1) + '%' : DASH) : f1(p.s[c.k]); }

  /* ---------------- the view ---------------- */
  T.view('PLYR', {
    name: 'Player', desc: 'Stat-line distributions, minutes, sim vs ESPN vs books, last 10, 9-cat profile, compare, shareable card',
    render: function (root, args, ctx) {
      css();
      var ids = [], card = false, tab = null, keys = TABS.map(function (t) { return t[0]; });
      args.forEach(function (a) {
        var n = +a, u = String(a).toUpperCase(), l = String(a).toLowerCase();
        if (n && T.P[n] && ids.indexOf(n) < 0 && ids.length < 3) ids.push(n);
        else if (u === 'CARD') card = true;
        else if (keys.indexOf(l) >= 0) tab = l;
      });
      root.innerHTML = '<div class="v-PLYR"></div>'; var box = root.firstChild;
      return ids.length === 0 ? picker(box, root, args, ctx) : ids.length === 1 ? single(box, root, ids, ctx, card, T.tab(tab, TABS)) : compare(box, root, ids, ctx);
    }
  });

  /* ================= pick list ================= */
  function picker(box, root, args, ctx) {
    var ST = { q: '', basis: args.some(function (a) { return String(a).toUpperCase() === '9CAT'; }) ? '9cat' : 'espn' }, tid = 'pl-pick', N = T.POOL.length;
    var td = T.today(), CW = Math.max(0, T.week()), DW = decisionWeek(), wkl = DW === CW ? 'this wk' : 'next wk';
    function rowsFor() {
      var q = T.fold(ST.q.trim().toLowerCase());
      return T.rank(T.POOL.filter(function (p) { return !q || p.fn.indexOf(q) >= 0 || p.ini === q || p.t.toLowerCase() === q; }), { basis: ST.basis }).map(function (r) {
        var p = r.p;
        var ng = T.pgames(p, { from: td })[0] || null, wg = T.pgames(p, { week: DW });
        return { r: r.r, id: p.id, n: p.n, t: p.t, pos: p.pos, fp: p.fp, z9: p.z9, rk9: p.rk.z9, ng: ng, ngd: ng ? ng.d : '9999', wn: wg.length,
          weg: wg.reduce(function (a, g) { return a + (g.pp == null ? 1 : g.pp); }, 0), mv: p.mv && p.mv.fp != null ? p.mv.fp : null, own: p.espn && p.espn.own != null ? p.espn.own : null };
      });
    }
    function head(rows) {
      if (!rows.length) return 'No player matches “' + esc(ST.q.trim()) + '”.';
      var a = rows[0], b = rows[1], q = ST.q.trim();
      if (ST.basis === '9cat') return '<b>' + esc(a.n) + '</b> leads 9-cat at Σz <b>' + zf(a.z9) + '</b>' + (b ? ', ' + zf(a.z9 - b.z9) + ' clear of the next player' : '') + (q ? ' among ' + rows.length + ' matches.' : '.');
      var n40 = rows.filter(function (r) { return r.fp >= 40; }).length;
      return '<b>' + esc(a.n) + '</b> projects <b>' + f1(a.fp) + '</b> FP/G' + (b ? ', ' + f1(a.fp - b.fp) + ' above the next player' : '') + (q ? ' (' + rows.length + ' matches).' : '; ' + n40 + ' players project 40+.');
    }
    var rows = rowsFor();
    /* a light chooser (QA 6 Dec): the full table with bands, z heat and ESPN columns is Rankings; the distribution is the
       shared UI.ridge (same encoding as Today and Rankings) */
    var RGW = 160, cols = [
      { k: 'r', l: '#', num: true, d: 0, w: '40px', tip: 'Rank by the score chosen above, in the pool of ' + N },
      { k: 'n', l: 'Player', fmt: function (v, r) { var p = T.P[r.id]; return T.logo(r.t, '', '') + ' ' + T.plink(r.id) + ' <span class="mu mono sm">' + r.t + '</span> ' + T.stag(p); } },
      { k: 'pos', l: 'Pos', hide: 'pane', fmt: function (v) { return '<span class="mono sm mu">' + esc(v) + '</span>'; } },
      { k: 'fp', l: 'FP/G', num: true, d: 1, tip: 'ESPN default scoring, per game played (sim, last 10 sim games)' },
      { k: 'dist', l: 'FP in a game' + UI.ridgeAxis(0, 80, RGW), nosort: true, hide: 'pane', w: RGW + 20 + 'px', fmt: function (v, r) { return UI.ridge(T.P[r.id], { lo: 0, hi: 80, w: RGW, h: 22 }); } },
      { k: 'rk9', l: '9-cat rank', num: true, d: 0, tip: 'Rank by 9-cat Σz per game' },
      { k: 'ngd', l: 'Next game', g: 'Decision', tip: 'His next scheduled game and his chance to play it (' + 'injury feed, else Desk, else roster model, else 90%). Sorts by date.',
        fmt: function (v, r) { var g = r.ng; if (!g) return '<span class="mu">' + DASH + '</span>'; var pp = g.pp == null ? null : g.pp; return '<span class="pl-ng"><b>' + (g.home ? 'vs ' : '@ ') + esc(g.opp) + '</b><span class="mu">' + esc(T.day(g.d).slice(0, 3)) + ' ' + esc(T.day(g.d).slice(4)) + '</span></span>'; } },
      { k: 'npp', l: 'P(play)', num: true, g: 'Decision', get: function (r) { return r.ng && r.ng.pp != null ? r.ng.pp : null; }, tip: 'Chance he plays his next game',
        fmt: function (v) { return v == null ? '<span class="mu">' + DASH + '</span>' : '<span class="' + (v < 0.5 ? 'dn' : v < 0.85 ? 'mu' : '') + '">' + Math.round(v * 100) + '%</span>'; } },
      { k: 'weg', l: 'G ' + wkl, num: true, g: 'Decision', hide: 'pane', tip: 'Games ' + (DW === CW ? 'left this fantasy week' : 'next fantasy week (this week is all but over)') + ', ' + T.weekLabel(DW) + ': expected games he plays / scheduled',
        fmt: function (v, r) { return r.wn ? T.fx(v, 1) + '<span class="mu"> /' + r.wn + '</span>' : '<span class="mu">0</span>'; } },
      { k: 'mv', l: 'Δ FP/G', num: true, g: 'Decision', hide: 'pane', tip: 'Projection move in ESPN points per game vs ' + (T.meta.moves_basis || 'the previous export'),
        fmt: function (v) { return v == null ? '<span class="mu">' + DASH + '</span>' : '<span class="' + T.cls(v, 0.05) + '">' + T.sg(v, 1) + '</span>'; } },
      { k: 'own', l: 'ESPN own', num: true, g: 'Decision', hide: 'pane', tip: 'ESPN league-wide ownership % (pulled ' + T.day(T.meta.espn_asof) + '), not your league',
        fmt: function (v) { return v == null ? '<span class="mu" data-tip="No ESPN entry">n/a</span>' : (v < 10 ? v.toFixed(1) : Math.round(v)) + '%'; } }
    ];
    box.innerHTML = T.page({
      crumbs: ['Players'], title: 'Players',
      sub: '<span>' + N + ' players with 5+ of their last 10 sim games</span>' + T.asof('proj') + T.asof('inj') + T.asof('sched') + T.asof('espn'),
      right: '<span class="pl-pkf"><input class="in" data-q type="search" placeholder="Filter: name, initials, team" aria-label="Filter players" autocomplete="off" spellcheck="false">' + UI.seg('basis', ST.basis, [['espn', 'ESPN points'], ['9cat', '9-cat']], 'Rank by') + '</span>'
    }) + UI.section({
      label: 'Projection <i>· per game played</i>', meta: T.asof('sim') + ' <a class="pl-rkl" href="#/RANK' + (ST.basis === '9cat' ? '/9cat' : '') + '">Full table in Rankings ›</a>',
      head: '<span data-hl>' + head(rows) + '</span>',
      body: '<div class="pl-pk">' + UI.ridgeKey() + UI.table({ id: tid, cols: cols, rows: rows, sort: 'r', asc: true, href: function (r) { return '#/PLYR/' + r.id; }, dense: true, limit: 60, empty: 'No player matches.' }) + '</div>'
    }) + UI.fold({
      label: 'How to read this', id: 'plyr-pick-method',
      body: '<p class="honest">FP in a game = his last-10 sim-game mixture of ESPN points in a game he plays, drawn as on Today and Rankings (shaded 10–90%, tick = median, dashed violet = ESPN season projection; axis 0–80). Decision columns: his next game and chance to play it, expected / scheduled games in the week you are setting (' + esc(T.weekLabel(DW)) + '), the projection move since ' + esc(T.meta.moves_basis || 'the previous export') + ', and ESPN league-wide ownership (' + esc(T.day(T.meta.espn_asof)) + '). Rank bands, 9-cat z and the other ESPN columns live in Rankings. Projection from the latest sim run (through ' + esc(T.day(T.meta.sim_thru)) + '), not a forecast. Pick a player, or type a name in search (/ or ⌘K).</p>'
    });
    var inp = box.querySelector('[data-q]'), hl = box.querySelector('[data-hl]');
    function draw() { var r = rowsFor(); UI.tableRows(tid, r); hl.innerHTML = head(r); }
    inp.addEventListener('input', function () { ST.q = inp.value; draw(); });
    UI.onSeg(box, 'basis', function (v) { ST.basis = v; draw(); });
    return T.keys(root, { f: function () { inp.focus(); } });
  }

  /* ================= single player ================= */
  function single(box, root, ids, ctx, openCard, tab) {
    var p = T.P[ids[0]], pid = p.id, S = Slots(root), D = null, live = true;
    var sm = fpSum(p), np = nextPlay(p), npSrc = AVSRC[p.avsrc] || p.avsrc, pk = T.pgames(p, { from: T.today() }), N = T.POOL.length, st = T.status(p);
    var fpDom = fpDom2([p]);

    /* ---- header: face, team, the decision numbers, then the 9-cat line ---- */
    var catsLine = T.CATS9.map(function (c) {
      var z = p.z[c.k] || 0, tone = z >= 1 ? 'up' : z <= -1 ? 'dn' : '';
      if (c.pct) return { pre: c.l, v: catRaw(p, c), sub: f1(p.s[c.num]) + '-' + f1(p.s[c.den]), tone: tone, tip: c.l + ': ' + f1(p.s[c.num]) + ' of ' + f1(p.s[c.den]) + ' a game · z ' + T.sg(z, 2) + ' vs the top-156 pool · impact ' + T.sg(p.imp[c.k], 2) + ' makes/g' };
      return { pre: c.l, v: f1(p.s[c.k]), tone: tone, tip: c.l + ' per game played · z ' + T.sg(z, 2) + ' vs the top-156 pool' };
    });
    var hdr = T.page({
      crumbs: [['Players', '#/PLYR'], p.n], title: esc(p.n), wash: p.t,
      lead: UI.face(pid, 72),
      sub: UI.team(p.t, { name: 'full' }) + '<span class="m">' + esc(p.pos) + '</span>' + T.stag(p) +
        (st && p.inj && p.inj.ret ? '<span class="m" data-tip="Est. return: first game with P(plays) of 50% or more (' + (p.inj.src === 'feed' ? 'injury feed' : 'Desk') + ')">back ' + esc(T.day(p.inj.ret).slice(4)) + '</span>' : '') +
        T.asof('proj') + T.asof('espn'),
      nums: [
        { v: f1(p.fp), l: 'FP/G', rank: p.rk.espn, of: N, sub: PM + f1(p.fpsd) + T.dmark('player', pid, 'fp', { n: 1 }) + T.dmark('player', pid, 'rank'), tip: 'ESPN points per game played, projection from latest sim run (through ' + T.day(T.meta.sim_thru) + '). Rank among ' + N + ' (band ' + bandTxt(p.band.espn) + ')' },
        { v: f1(p.min[0]), l: 'min', sub: PM + f1(p.min[1]), tip: 'Minutes when he plays (played-conditional)' + (p.dk ? '; Desk next game ' + f1(p.dk[0]) : '') },
        { v: pc(np), l: 'plays next', tip: 'P(plays) for ' + (pk[0] ? T.day(pk[0].d) + ' ' + (pk[0].home ? 'vs ' : '@ ') + pk[0].opp : 'the next game') + ' · source: ' + npSrc },
        { pre: '9-cat', v: zf(p.z9), l: 'Σz', rank: p.rk.z9, of: N, sub: T.dmark('player', pid, 'rk9'), tip: 'Sum of 9-cat z vs the top-156 pool; rank band ' + bandTxt(p.band.z9) }
      ],
      nums2: catsLine,
      right: '<span class="pl-act"><button class="pl-btn" data-card type="button" title="Share card (c)">Share card</button>' + finder(ids) + '</span>',
      tabs: TABS, tab: tab, base: '#/PLYR/' + pid
    });

    var body = tab === 'dist' ? distTab() : tab === 'log' ? logTab() : tab === 'src' ? srcTab() : overTab();
    box.innerHTML = hdr + body;

    /* ---------- Overview ---------- */
    function overTab() {
      var t = clearT(p), pt = T.distP(p.fh, -20, 5, t);
      var fp = UI.section({
        label: 'Fantasy points <i>· per game played</i>', meta: T.asof('sim'),
        head: 'Projects <b>' + f1(p.fp) + '</b> FP/G; 80% of his games land <b>' + rng(sm.lo, sm.hi) + '</b>, and he clears ' + t + ' in <b>' + pc(pt) + '</b>.',
        body: '<div data-s="fp"></div><div class="pl-ax">Fantasy points in a game (ESPN scoring) · height = share of his sim games</div>' +
          '<div class="pl-cap">' + UI.inums([{ v: T.fx(sm.lo, 0), l: 'floor', tip: '10th percentile' }, { v: sm.med, l: 'median' }, { v: sm.hi, l: 'ceiling', tip: '90th percentile' }], { size: 'md' }) +
          UI.inums([{ pre: '30+', v: pc(sm.p30) }, { pre: '40+', v: pc(sm.p40) }, { pre: '50+', v: pc(sm.p50) }, { pre: 'Double-double', v: pc(p.dd, 1) }, { pre: 'Triple-double', v: pc(p.td, 1) }], { size: 'sh' }) + '</div>'
      });
      var mq = np != null && np < .5 ? 'he plays next only <b>' + pc(np) + '</b> likely' : p.dk ? 'Desk expects <b>' + f1(p.dk[0]) + '</b> next game' : 'sd ' + f1(p.min[1]);
      var mins = UI.section({
        label: 'Minutes <i>· when he plays</i>', meta: T.asof('draws') + (p.dk ? ' ' + T.asof('desk') : ''),
        head: '<b>' + f1(p.min[0]) + '</b> minutes ' + PM + ' ' + f1(p.min[1]) + ' when he plays; ' + mq + '.',
        body: '<div data-s="min"></div><div class="pl-ax">Minutes in a game he plays</div>' +
          UI.legend([['Sim draws', 'var(--ac)'], ['Normal ' + f1(p.min[0]) + ' ' + PM + ' ' + f1(p.min[1]), 'var(--mu)', 'dash']].concat(p.dk ? [['Desk next game ' + f1(p.dk[0]), 'var(--sun)', 'dash']] : []).concat(eMin(p) ? [['ESPN ' + f1(eMin(p)), 'var(--vio)', 'dash']] : [])) +
          '<div class="pl-key" data-mq></div>'
      });
      var up = pk.slice(0, 7), b2b = up.filter(function (g) { return g.b2b; }).length;
      /* Cup knockout games with teams not set are not in the schedule rows: list a possible one for a candidate team */
      var cupG = T.cupIn(T.today(), up.length ? up[up.length - 1].d : T.today()).filter(function (c) { var v = T.cupP(p.t, c); return v != null && v > 0; }).map(function (c) { return { d: c.d, l: c.l, cand: c.cand }; });   // copies: _on marks a row as drawn
      var cupTr = function (c) { var v = T.cupP(p.t, c); return '<tr class="pl-cup"><td>' + esc(T.day(c.d).slice(4)) + '</td><td colspan="4" class="mu" style="white-space:normal" data-tip="Teams not set yet: not in the schedule file or any game count here">' + esc(c.l) + '? ' + (v < 1 ? 'P ' + pc(v) + ' that ' + p.t + ' advance' : p.t + ' advanced') + ' · opponent TBD</td></tr>'; };
      var next = UI.section({
        label: 'Next games', meta: T.asof('sched') + ' ' + T.asof('inj'),
        head: up.length ? 'Next <b>' + esc(T.day(up[0].d).slice(4)) + ' ' + (up[0].home ? 'vs ' : '@ ') + up[0].opp + '</b>, plays <b>' + pc(up[0].pp) + '</b>; ' + pk.length + ' games left in the window' + (cupG.length ? ' (+ a possible ' + esc(cupG[0].l) + ' ' + esc(T.day(cupG[0].d).slice(4)) + ')' : '') + '.' : 'No upcoming games in the schedule window.',
        body: up.length ? '<table class="grid dense pl-up"><thead><tr><th>Date</th><th>Opp</th><th class="n">P(plays)</th><th class="n">Team win</th><th class="n" data-tip="Opponent fantasy points allowed vs league average (team level, last 10; green = soft)">Opp FP</th></tr></thead><tbody>' + up.map(function (g) {
          var o = T.TM[g.opp], fpar = o && o.fpar, pre = cupG.filter(function (c) { return c.d <= g.d && !c._on; }).map(function (c) { c._on = 1; return cupTr(c); }).join('');
          return pre + '<tr><td>' + esc(T.day(g.d).slice(4)) + (g.b2b ? ' <span class="tag" data-tip="Second night of a back-to-back">B2B</span>' : '') + '</td><td>' + (g.home ? 'vs ' : '@ ') + T.logo(g.opp, '', '') + ' ' + g.opp + '</td><td class="n">' + pc(g.pp) + '</td><td class="n">' + (g.p == null ? DASH : pc(g.p)) + '</td><td class="n ' + T.cls(fpar, .01) + '">' + (fpar == null ? DASH : T.sg(fpar * 100, 0) + '%') + '</td></tr>';
        }).join('') + '</tbody></table><p class="honest">P(plays) source: ' + esc(npSrc) + '. Opp FP is team level (all positions). Team win from the Desk.</p>' : UI.empty('', 'Nothing scheduled in the window.')
      });
      var mx = Math.max(3, Math.ceil(Math.max.apply(null, T.CATS9.map(function (c) { return Math.abs(p.z[c.k] || 0); }))));
      var srt = T.CATS9.slice().sort(function (a, b) { return (p.z[b.k] || 0) - (p.z[a.k] || 0); }), best = srt[0], worst = srt[srt.length - 1];
      var zs = UI.section({
        label: '9-cat profile <i>· z vs top 156</i>', meta: T.asof('proj'),
        head: 'Ranks <b>#' + p.rk.z9 + '</b> in 9-cat (Σz ' + zf(p.z9) + '); best in <b>' + best.l + '</b>, weakest in <b>' + worst.l + '</b>.',
        body: T.CATS9.map(function (c) { var z = p.z[c.k] || 0; return zRow(c.l, z, mx, catRaw(p, c), c.l + ': ' + catRaw(p, c) + ' per game · z ' + T.sg(z, 2) + (c.inv ? ' (sign flipped: fewer is better)' : '')); }).join('') + zScale(mx, 'per game') +
          '<p class="honest">Σz ' + zf(p.z9) + ' (rank band ' + bandTxt(p.band.z9) + '). FG% and FT% are weighted by volume: impact ' + T.sg(p.imp.fgp, 2) + ' and ' + T.sg(p.imp.ftp, 2) + ' makes a game above the pool rate.</p>'
      });
      var meth = UI.fold({
        label: 'How these distributions are built', id: 'plyr-method',
        body: '<p class="honest">Projection from the latest sim run (through ' + esc(T.day(T.meta.sim_thru)) + '; run ' + esc(T.meta.run) + '), not a forecast. The distribution is his last ' + p.g10 + ' sim games pooled (400 joint lines per player; ' + Math.round((p.jf || 0) * 100) + '% true joint draws), played-conditional: it does not include nights he sits. Mean ' + f1(p.fp) + ', SD ' + f1(p.fpsd) + '. P(plays) comes from the ' + esc(npSrc) + '. The ESPN mark is ESPN’s public season projection (' + esc(T.meta.espn_asof) + ').</p>'
      });
      return '<div class="pl-ov"><div>' + fp + mins + '</div><div>' + next + zs + '</div></div>' + meth;
    }

    /* ---------- Distributions ---------- */
    function distTab() {
      var t = clearT(p);
      var ridgeSec = UI.section({
        label: 'Stat line <i>· per game played</i>', meta: T.asof('draws'),
        head: '<span data-dh>Fantasy points land <b>' + rng(sm.lo, sm.hi) + '</b> in 80% of his games; the stat ranges load from the draw bank.</span>',
        body: UI.legend([['10–90% band (brighter)', 'var(--ac)'], ['Mean', 'var(--tx)']]) + '<div data-rr style="margin-top:8px">' + RS.map(function (r) { return rrow(r[0], r[1]); }).join('') + rrow('fp', 'FPTS') + '</div><div class="ld" data-ld><i></i><i></i><i></i><span>Loading draw bank…</span></div>'
      });
      var msSec = UI.section({
        label: 'Milestones <i>· share of games he plays</i>', meta: T.asof('draws'),
        head: '<span data-mh>Double-double in <b>' + pc(p.dd) + '</b>, triple-double in <b>' + pc(p.td, 1) + '</b>; ' + t + '+ FP in <b>' + pc(T.distP(p.fh, -20, 5, t)) + '</b> of games.</span>',
        body: '<div class="pl-ms" data-ms>' + milestones(null) + '</div>'
      });
      return '<div class="pl-ov"><div>' + ridgeSec + '</div><div>' + msSec + '</div></div>';
    }
    function rrow(k, l) { return '<div class="pl-rr" data-rk="' + k + '"><div><div class="nm">' + l + '</div><div class="mn">' + f1(k === 'fp' ? p.fp : p.s[k]) + '</div></div><div data-s="rr-' + k + '" style="min-height:48px"></div><div class="rg" data-rg="' + k + '">' + (k === 'fp' ? rg(sm.lo, sm.hi, 40, sm.p40) : '') + '</div></div>'; }
    function rg(a, b, t, pv) { return 'p10–p90 <b>' + rng(a, b) + '</b><br>P(' + t + '+) <b>' + pc(pv) + '</b>'; }
    function milestones(d) {
      var rows = [['FP', 30], ['FP', 40], ['FP', 50]].map(function (m) { return { label: m[1] + '+ FP', v: T.distP(p.fh, -20, 5, m[1]) }; });
      rows.push({ label: 'Double-double', v: p.dd }, { label: 'Triple-double', v: p.td });
      if (d) [['pts', 'PTS', [20, 30, 40]], ['reb', 'REB', [10, 15]], ['ast', 'AST', [5, 10]], ['fg3', '3PM', [3, 5]], ['stl', 'STL', [2, 3]], ['blk', 'BLK', [2, 3]]].forEach(function (s) {
        var h = d.h[s[0]]; if (!h) return;
        s[2].forEach(function (t) { var v = pGE(h, t); if (v != null && v >= .01) rows.push({ label: t + '+ ' + s[1], v: v }); });
      });
      rows = rows.filter(function (r) { return r.v != null && r.v >= .005; });
      return UI.hbars({ rows: rows.map(function (r) { return { label: r.label, v: r.v, txt: T.pct(r.v, r.v < .1 ? 1 : 0), tip: r.label + ': ' + T.pct(r.v, 1) + ' of his sim games (played-conditional)' }; }), min: 0, max: 1 }) +
        (d ? '' : '<p class="honest">Points, rebounds and the other stat milestones appear once the draw bank loads.</p>');
    }

    /* ---------- Game log (retrodictive) ---------- */
    function logTab() {
      var gl = p.gl || [];
      if (!gl.length) return UI.section({ label: 'Game log', meta: '<span class="retro">RETRO</span>', head: 'No sim games for him in this run.', body: '' });
      var inside = 0, err = 0, ps = [], act = 0, prj = 0;
      gl.forEach(function (g) { var c = cdfAt(p.fh, -20, 5, g[4]); ps.push(c); if (g[4] >= p.q[1] && g[4] <= p.q[5]) inside++; err += g[4] - g[5]; act += g[4]; prj += g[5]; });
      var n = gl.length, mp = ps.reduce(function (a, b) { return a + b; }, 0) / n;
      var rows = gl.map(function (g) {
        var c = cdfAt(p.fh, -20, 5, g[4]);
        return { d: g[0], opp: g[1], home: g[2], min: g[3], act: g[4], prj: g[5], dl: g[4] - g[5], pc: c, pts: g[7], ppts: g[18], reb: g[8], preb: g[19], ast: g[9], past: g[20], fg3: g[10], pfg3: g[21], stl: g[11], pstl: g[22], blk: g[12], pblk: g[23], tov: g[13], ptov: g[24] };
      });
      function ap(k) { return { k: k, l: T.SLAB && T.SLAB[k] ? T.SLAB[k] : k.toUpperCase(), num: true, g: 'Actual / projected', fmt: function (v, r) { return v + '<span class="mu">/' + f1(r['p' + k]) + '</span>'; } }; }
      var cols = [
        { k: 'd', l: 'Date', fmt: function (v) { return esc(T.day(v).slice(4)); } },
        { k: 'opp', l: 'Opp', fmt: function (v, r) { return (r.home ? 'vs ' : '@ ') + T.logo(v, '', '') + ' ' + v; } },
        { k: 'min', l: 'Min', num: true, d: 1, cls: function () { return 'mu'; } },
        { k: 'act', l: 'Actual', num: true, d: 0, g: 'Fantasy points' },
        { k: 'prj', l: 'Proj', num: true, d: 1, g: 'Fantasy points', cls: function () { return 'mu'; } },
        { k: 'dl', l: 'Δ', num: true, g: 'Fantasy points', fmt: function (v) { return T.sg(v, 0); }, cls: function (v) { return T.cls(v, 5); } },
        { k: 'pc', l: 'Percentile in his distribution', num: true, g: 'Fantasy points', fmt: function (v) { return strip(v) + ' <span class="mono">' + Math.round(v * 100) + '</span>'; }, tip: 'Where the actual lands inside his current sim distribution (the band is 10–90)' },
        ap('pts'), ap('reb'), ap('ast'), ap('fg3'), ap('stl'), ap('blk'), ap('tov')
      ];
      return UI.section({
        label: 'Last ' + n + ' <i>· actual vs projected</i>', meta: '<span class="retro">RETRO</span> ' + T.asof('sim'),
        head: 'Scored <b>' + f1(act / n) + '</b> FP a game vs <b>' + f1(prj / n) + '</b> projected; <b>' + inside + ' of ' + n + '</b> inside his 10–90 band.',
        body: '<div data-s="rec"></div>' + UI.legend([['Actual (above p90 green, below p10 red)', 'var(--ac)'], ['Sim projection for that game', 'var(--tx2)'], ['10–90 band of his current distribution', 'var(--am2)']]) +
          '<div class="pl-cap" style="margin:16px 0 18px">' + UI.inums([{ v: Math.round(mp * 100), l: 'mean percentile', sub: 'ideal 50' }, { v: inside + '/' + n, l: 'inside 10–90', sub: 'expect ' + (n * .8).toFixed(0) }, { v: T.sg(err / n, 1), l: 'actual − proj', tone: T.cls(err / n, 1) }], { size: 'md' }) + '</div>' +
          '<div class="pl-log">' + UI.table({ cols: cols, rows: rows, sort: 'd', asc: false, dense: true }) + '</div>' +
          '<p class="honest"><b>Retrodictive and in-sample.</b> Percentile = where the actual fantasy points land inside his current sim distribution (last ' + n + ' sim games pooled); that mix is built from these same games, so it shows calibration on this player, not forecast skill. A game cut short by injury reads as a tail event.</p>'
      });
    }
    function strip(c) { var x = (c * 70).toFixed(1); return '<svg class="pl-svg" style="display:inline-block;vertical-align:-1px" width="70" height="10" viewBox="0 0 70 10" aria-hidden="true"><rect x="7" y="3" width="56" height="4" fill="var(--am2)"/><line x1="0" x2="70" y1="5" y2="5" stroke="var(--ln2)"/><line x1="' + x + '" x2="' + x + '" y1="0" y2="10" stroke="' + (c < .1 ? 'var(--dn)' : c > .9 ? 'var(--up)' : 'var(--tx)') + '" stroke-width="2"/></svg>'; }

    /* ---------- vs ESPN / books ---------- */
    /* books older than a week: say how old in the headline, not only in the as-of tag */
    function booksStale() {
      var bt = (p.book && p.book.thru) || T.meta.books_thru; if (!bt) return '';
      var age = Math.round((Date.parse(T.today() + 'T12:00:00Z') - Date.parse(bt + 'T12:00:00Z')) / 864e5);
      return age > 7 ? ' Book lines stop at <b>' + esc(T.day(bt)) + '</b> (' + age + ' days old).' : '';
    }
    function srcTab() {
      var hd = T.meta.head, e = eFP(p);
      return UI.section({
        label: 'Sim vs ESPN vs books <i>· per game</i>', meta: T.asof('proj') + ' ' + T.asof('espn') + ' ' + T.asof('books'),
        head: 'Sim <b>' + f1(p.fp) + '</b> FP/G' + (e != null ? ' vs ESPN <b>' + f1(e) + '</b> (' + T.sg(p.fp - e, 1) + ')' : ', no ESPN projection') + '; on points the books beat the sim.' + booksStale(),
        body: sourcesBody(p)
      });
    }

    /* ---- chart slots ---- */
    S.add(box.querySelector('[data-s=fp]'), function (w) {
      var hh = w < 640 ? 170 : 220, E = eFP(p), ths = w < 560 ? [40] : [30, 40, 50];
      return ridge(w, hh, [fpSeries(p, 'var(--ac)')], {
        lo: fpDom[0], hi: fpDom[1], axis: true, padT: 34, tip: fpTip(p), label: 'Fantasy-points distribution, mean ' + f1(p.fp),
        ticks: niceTicks(fpDom[0], fpDom[1], Math.max(4, Math.floor(w / 70))),
        after: function (X, base) {
          var s = '';
          ths.forEach(function (t) { if (t > fpDom[1]) return; var x = X(t); s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="13" y2="' + base + '" stroke="var(--mu)" stroke-dasharray="2 3"/><text x="' + (x + 4).toFixed(1) + '" y="11" class="pl-lb" fill="var(--tx2)">' + t + '+ ' + pc(T.distP(p.fh, -20, 5, t)) + '</text>'; });
          if (E != null) { var xe = X(E), rt = xe > w - 90; s += '<line x1="' + xe.toFixed(1) + '" x2="' + xe.toFixed(1) + '" y1="20" y2="' + base + '" stroke="var(--vio)" stroke-width="1.3" stroke-dasharray="4 2"/><text x="' + (rt ? xe - 4 : xe + 4).toFixed(1) + '" y="28" text-anchor="' + (rt ? 'end' : 'start') + '" class="pl-lb" fill="var(--vio)">ESPN ' + f1(E) + '</text>'; }
          var ml = E != null && E < p.fp && X(p.fp) - X(E) < 80;   // keep the mean label clear of the ESPN line
          s += '<text x="' + (X(p.fp) + (ml ? 5 : -5)).toFixed(1) + '" y="' + (base - 6) + '" text-anchor="' + (ml ? 'start' : 'end') + '" class="pl-lb" fill="var(--tx)">mean ' + f1(p.fp) + '</text>';
          return s;
        }
      });
    });
    RS.concat([['fp', 'FPTS', 40]]).forEach(function (r) { S.add(box.querySelector('[data-s=rr-' + r[0] + ']'), function (w) { return D || r[0] === 'fp' ? rrChart(r[0], r[1], w) : ''; }); });
    function rrChart(k, l, w) {
      if (k === 'fp') return ridge(w, 48, [fpSeries(p, 'var(--ac)')], { lo: fpDom[0], hi: fpDom[1], axis: true, tip: fpTip(p), ticks: niceTicks(fpDom[0], fpDom[1], Math.max(3, Math.floor(w / 80))) });
      var hs = D.h, h = hs[k]; if (!h) return '';
      var hi = domainHi(h);
      return ridge(w, 48, [histSeries(hs, k, 'var(--ac)', p)], { lo: -.5, hi: hi - .5, axis: true, tip: intTip(h, l), ticks: niceTicks(0, hi - 1, Math.max(3, Math.floor(w / 80))) });
    }
    S.add(box.querySelector('[data-s=min]'), function (w) { return minChart(w); });
    function minChart(w) {
      var m = p.min[0], sd = p.min[1] || 1, n = 49, i, nd = [], dr = [];
      for (i = 0; i < n; i++) nd.push(Math.exp(-.5 * Math.pow((i - m) / sd, 2)));
      var ns = sum(nd); nd = nd.map(function (v) { return v / ns; });
      if (D && D.min) { dr = new Array(n); for (i = 0; i < n; i++) dr[i] = 0; for (i = 0; i < D.min.length; i++) dr[Math.min(48, D.min[i])]++; var dsum = sum(dr); dr = smooth3(dr.map(function (v) { return v / dsum; })); }
      var mxv = Math.max.apply(null, nd.concat(dr).concat([1e-9])), raw = D && D.min ? D.min : null;
      return ridge(w, 110, [{ h: dr.length ? dr : nd, e0: -.5, st: 1, color: 'var(--ac)', mean: m, band: [m - sd, m + sd], fillA: .24 }], {
        lo: 0, hi: 48, mx: mxv, axis: true, ticks: [0, 12, 24, 36, 48], padT: 16, label: 'Minutes distribution',
        tip: function (j) { if (!raw) return j + ' min: normal fit ' + T.pct(nd[j], 1); var c = 0, k; for (k = 0; k < raw.length; k++) if (raw[k] === j) c++; return c ? j + ' min: ' + T.pct(c / raw.length, 1) + ' of sim draws' : ''; },
        after: function (X, base, H) {
          var dskR = p.dk && p.dk[0] > m, s = '', pts = nd.map(function (v, j) { return [X(j), base - v / mxv * H * .97]; });
          s += '<path d="' + smoothPath(pts) + '" fill="none" stroke="var(--mu)" stroke-dasharray="3 3" stroke-width="1"/>';
          if (p.dk) { [[p.dk[0], 'next'], [p.dk[1], 'healthy']].forEach(function (d, j) { var x = X(d[0]); s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="14" y2="' + base + '" stroke="var(--sun)" stroke-dasharray="' + (j ? '1 3' : '3 2') + '"/>' + (j ? '' : '<text x="' + (dskR || x < 70 ? x + 3 : x - 3).toFixed(1) + '" y="10" text-anchor="' + (dskR || x < 70 ? 'start' : 'end') + '" class="pl-lb" fill="var(--sun)">Desk ' + f1(d[0]) + '</text>'); }); }
          if (eMin(p)) { var xe = X(eMin(p)); s += '<line x1="' + xe.toFixed(1) + '" x2="' + xe.toFixed(1) + '" y1="14" y2="' + base + '" stroke="var(--vio)" stroke-dasharray="3 2"/>'; }
          s += '<text x="' + (X(m) + (dskR ? -4 : 4)).toFixed(1) + '" y="10" text-anchor="' + (dskR ? 'end' : 'start') + '" class="pl-lb" fill="var(--tx)">' + f1(m) + ' ' + PM + ' ' + f1(sd) + '</text>';
          return s;
        }
      });
    }
    S.add(box.querySelector('[data-s=rec]'), function (w) { return recChart(p, w); });
    S.paint();

    /* ---- lazy draw bank: per-stat histograms, minutes, milestones ---- */
    T.draws(pid).then(function (d) {
      if (!alive(box) || !live) return;
      var ld = box.querySelector('[data-ld]'); if (ld) ld.remove();
      if (!d) { var rr = box.querySelector('[data-rr]'); if (rr) rr.insertAdjacentHTML('afterend', '<p class="honest">Draw bank unavailable for this player; showing the fantasy-points distribution only.</p>'); return; }
      D = d; S.paint();
      RS.forEach(function (r) { var k = r[0], h = d.h[k], el = box.querySelector('[data-rg="' + k + '"]'); if (h && el) el.innerHTML = rg(qInt(h, .1), qInt(h, .9), r[2], pGE(h, r[2])); });
      var dh = box.querySelector('[data-dh]');
      if (dh && d.h.pts && d.h.reb && d.h.ast) dh.innerHTML = 'In 80% of his games: <b>' + qInt(d.h.pts, .1) + '–' + qInt(d.h.pts, .9) + '</b> pts, <b>' + qInt(d.h.reb, .1) + '–' + qInt(d.h.reb, .9) + '</b> reb, <b>' + qInt(d.h.ast, .1) + '–' + qInt(d.h.ast, .9) + '</b> ast.';
      var ms = box.querySelector('[data-ms]'); if (ms) ms.innerHTML = milestones(d);
      var mh = box.querySelector('[data-mh]'); if (mh && d.h.pts) { var pt = [20, 30, 40].filter(function (t) { return pGE(d.h.pts, t) >= .3; }).pop() || 10; mh.innerHTML = 'Double-double in <b>' + pc(p.dd) + '</b>, triple-double in <b>' + pc(p.td, 1) + '</b>; ' + pt + '+ points in <b>' + pc(pGE(d.h.pts, pt)) + '</b> of games.'; }
      var mq = box.querySelector('[data-mq]');
      if (mq && d.min) { var n = d.min.length, lt = 0, ge = 0, i; for (i = 0; i < n; i++) { if (d.min[i] < 20) lt++; if (d.min[i] >= 36) ge++; } mq.innerHTML = '<span>P(under 20 min) <b class="mono">' + T.pct(lt / n) + '</b></span><span>P(36+ min) <b class="mono">' + T.pct(ge / n) + '</b></span><span>from ' + n + ' sim draws</span>'; }
    }).catch(function () { var ld = box.querySelector('[data-ld]'); if (ld) ld.innerHTML = '<span>Draw bank could not load; the fantasy-points distribution above still holds.</span>'; });

    /* ---- find + card + keys ---- */
    bindFinder(root, ids);
    var modal = null, wrap = null, url = null;   // the modal lives on <body>: panes are CSS containers, which would trap position: fixed
    function closeCard() { if (wrap) { wrap.remove(); wrap = null; modal = null; } if (url) { URL.revokeObjectURL(url); url = null; } }
    function showCard() {
      if (modal) { closeCard(); return; }
      wrap = document.createElement('div'); wrap.className = 'v-PLYR'; modal = document.createElement('div'); modal.className = 'pl-modal'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-label', 'Share card');
      modal.innerHTML = '<div class="ld"><i></i><i></i><i></i><span>Drawing card…</span></div>'; wrap.appendChild(modal); document.body.appendChild(wrap);
      modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('[data-x]')) closeCard(); });
      drawCard(p).then(function (cv) {
        if (!modal) return;
        cv.toBlob(function (blob) {
          if (!modal || !blob) return;
          url = URL.createObjectURL(blob);
          modal.innerHTML = '';
          modal.appendChild(cv);
          var bar = document.createElement('div'); bar.className = 'bar';
          bar.innerHTML = '<a class="pl-btn" download="' + slug(p.n) + '-fantasy-terminal.png" href="' + url + '" data-dl>Download PNG</a><button class="pl-btn" data-x type="button" title="Close (Esc)">Close</button>';
          modal.appendChild(bar);
          var dl = bar.querySelector('[data-dl]'); if (dl) try { dl.focus({ preventScroll: true }); } catch (e) { }
        }, 'image/png');
      });
    }
    box.querySelector('[data-card]').addEventListener('click', showCard);
    var unkey = T.keys(root, { c: showCard, C: showCard, Escape: function () { if (!modal) return false; closeCard(); } });
    if (openCard) showCard();
    return function () { live = false; unkey(); closeCard(); S.stop(); };
  }

  /* ---- sources table ---- */
  function sourcesBody(p) {
    var rows = [['pts', 'PTS'], ['reb', 'REB'], ['ast', 'AST'], ['fg3', '3PM'], ['stl', 'STL'], ['blk', 'BLK'], ['tov', 'TO'], ['min', 'MIN'], ['fp', 'FPTS']], hasB = !!p.book, hd = T.meta.head, h = '';
    function val(k) { return k === 'fp' ? p.fp : k === 'min' ? p.min[0] : p.s[k]; }
    function esp(k) { var e = p.espn; if (!e) return null; return k === 'fp' ? eFP(p) : e.s && e.s[k] != null ? e.s[k] : null; }
    function bk(k) { return p.book && p.book[k] ? p.book[k] : null; }
    h += '<div class="pl-srct"><table class="grid dense pl-tbl"><thead><tr><th>Stat</th><th class="n">Sim</th><th class="n">ESPN</th><th class="n">Book <span class="retro">RETRO</span></th><th class="n">Sim − ESPN</th><th style="width:260px" data-tip="Each row on its own scale">On one line</th><th class="n pl-hide" data-tip="Over the games with closing props: book line / sim mean over the same games / actual mean (retrodictive)">Book · sim · actual (n)</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var k = r[0], s = val(k), e = esp(k), b = bk(k), vs = [s, e, b ? b[0] : null].filter(function (v) { return v != null; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), pad = Math.max((hi - lo) * .6, hi * .06, .2);
      lo -= pad; hi += pad;
      var X = function (v) { return ((v - lo) / (hi - lo) * 238 + 6).toFixed(1); }, dm = '<svg class="pl-svg" width="250" height="16" viewBox="0 0 250 16" role="img" aria-label="' + r[1] + ': sim ' + f1(s) + (e != null ? ', ESPN ' + f1(e) : '') + (b ? ', book ' + f1(b[0]) : '') + '"><line x1="6" x2="244" y1="8" y2="8" stroke="var(--ln2)"/>';
      if (e != null) dm += '<line x1="' + X(s) + '" x2="' + X(e) + '" y1="8" y2="8" stroke="var(--vio)" stroke-opacity=".55" stroke-width="2"/>';
      if (b) dm += '<rect x="' + (X(b[0]) - 4) + '" y="4" width="8" height="8" fill="var(--sun)" stroke="var(--bg)" stroke-width="1.5"/>';
      if (e != null) dm += '<path d="M' + X(e) + ' 2.5L' + (+X(e) + 5) + ' 8L' + X(e) + ' 13.5L' + (+X(e) - 5) + ' 8Z" fill="var(--vio)" stroke="var(--bg)" stroke-width="1.5"/>';
      dm += '<circle cx="' + X(s) + '" cy="8" r="4.5" fill="var(--ac)" stroke="var(--bg)" stroke-width="1.5"/></svg>';
      h += '<tr><td class="mono b">' + r[1] + '</td><td class="n b">' + f1(s) + '</td><td class="n">' + (e == null ? DASH : f1(e)) + '</td><td class="n">' + (b ? f1(b[0]) : DASH) + '</td><td class="n mu">' + (e == null ? DASH : T.sg(s - e, 1)) + '</td><td>' + dm + '</td><td class="n mu pl-hide">' + (b ? f1(b[0]) + ' · ' + f1(b[1]) + ' · ' + f1(b[2]) + ' (' + b[3] + ')' : DASH) + '</td></tr>';
    });
    h += '</tbody></table></div><div class="pl-key"><span><svg width="10" height="10"><circle cx="5" cy="5" r="4.5" fill="var(--ac)"/></svg>Sim projection (latest run)</span><span><svg width="10" height="10"><path d="M5 0L10 5L5 10L0 5Z" fill="var(--vio)"/></svg>ESPN season projection' + (p.espn && p.espn.rk != null ? ' (ESPN standard rank ' + p.espn.rk + ')' : '') + '</span><span><svg width="10" height="10"><rect width="9" height="9" fill="var(--sun)"/></svg>Book closing-line mean (retrodictive)</span></div>';
    h += '<p class="honest"><b>Books are retrodictive closing lines</b>' + (hasB ? ' (' + p.book.n + ' games through ' + esc(T.day(p.book.thru)) + '), not forecasts.' : ': none for this player.') + ' <b>Sportsbooks beat the sim on points</b> (' + esc(hd.season) + ' MSE ' + hd.books_pts_mse[0] + ' book vs ' + hd.books_pts_mse[1] + ' sim): treat a points gap vs the book as the sim being wrong by default. ESPN is a public season-long per-game projection (' + esc(T.meta.espn_asof) + '); the sim is played-conditional, from its last ' + p.g10 + ' games.</p>';
    return h;
  }

  /* ---- recent games chart: actual bars, projection line, his current 10–90 band ---- */
  function recChart(p, w) {
    var gl = p.gl || [], n = gl.length, hh = 230, padL = 4, padR = 30, padT = 20, padB = 32, H = hh - padT - padB, pw = w - padL - padR;
    var top = Math.max(p.q[6] + 6, Math.max.apply(null, gl.map(function (g) { return Math.max(g[4], g[5]); })) + 8), Y = function (v) { return padT + H - Math.max(0, v) / top * H; }, slot = pw / n, bw = Math.max(6, Math.min(40, slot * .56));
    var s = '', hits = '';
    niceTicks(0, top, 4).forEach(function (t) { s += '<line x1="' + padL + '" x2="' + (w - padR) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" stroke="var(--ln)" shape-rendering="crispEdges"/><text x="' + (w - padR + 6) + '" y="' + (Y(t) + 3).toFixed(1) + '" class="pl-tk">' + t + '</text>'; });
    s += '<text x="' + (w - padR + 6) + '" y="' + (padT - 6) + '" class="pl-tk">FP</text>';
    s += '<rect x="' + padL + '" y="' + Y(p.q[5]).toFixed(1) + '" width="' + pw + '" height="' + (Y(p.q[1]) - Y(p.q[5])).toFixed(1) + '" fill="var(--am2)"/>';
    s += '<text x="' + (padL + 3) + '" y="' + (Y(p.q[5]) - 4).toFixed(1) + '" class="pl-tk">p90 ' + p.q[5] + '</text><text x="' + (padL + 3) + '" y="' + (Y(p.q[1]) + 12).toFixed(1) + '" class="pl-tk">p10 ' + p.q[1] + '</text>';
    var pj = [];
    gl.forEach(function (g, j) {
      var cx = padL + slot * (j + .5), c = cdfAt(p.fh, -20, 5, g[4]), col = c < .1 ? 'var(--dn)' : c > .9 ? 'var(--up)' : 'var(--ac)';
      var yt = Y(g[4]), x0 = cx - bw / 2;
      s += Y(0) - yt < 5 ? '<rect x="' + x0.toFixed(1) + '" y="' + Math.min(yt, Y(0) - 1).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, Y(0) - yt).toFixed(1) + '" fill="' + col + '" fill-opacity=".7"/>' :
        '<path d="M' + x0.toFixed(1) + ' ' + Y(0).toFixed(1) + 'V' + (yt + 3).toFixed(1) + 'q0 -3 3 -3H' + (cx + bw / 2 - 3).toFixed(1) + 'q3 0 3 3V' + Y(0).toFixed(1) + 'Z" fill="' + col + '" fill-opacity=".7"/>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (Math.abs(Y(g[4]) - Y(g[5])) < 22 ? Math.min(Y(g[4]), Y(g[5])) - 9 : Y(g[4]) - 5).toFixed(1) + '" text-anchor="middle" class="pl-lb" fill="var(--tx)">' + Math.round(g[4]) + '</text>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (hh - 16) + '" text-anchor="middle" class="pl-tk">' + (g[2] ? '' : '@') + g[1] + '</text><text x="' + cx.toFixed(1) + '" y="' + (hh - 4) + '" text-anchor="middle" class="pl-tk">' + esc(T.day(g[0]).slice(4)) + '</text>';
      hits += '<rect class="pl-hit" x="' + (padL + slot * j).toFixed(1) + '" y="0" width="' + slot.toFixed(1) + '" height="' + hh + '" data-tip="' + esc(T.day(g[0]) + ' ' + (g[2] ? 'vs ' : '@ ') + g[1] + ': ' + Math.round(g[4]) + ' FP actual vs ' + f1(g[5]) + ' projected · ' + f1(g[3]) + ' min · ' + Math.round(c * 100) + 'th percentile') + '"/>';
      pj.push([cx, Y(g[5])]);
    });
    s += '<path d="' + pj.map(function (q, j) { return (j ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + '" fill="none" stroke="var(--tx2)" stroke-width="1.5"/>' + pj.map(function (q) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4" fill="var(--bg)" stroke="var(--tx2)" stroke-width="1.5"/>'; }).join('');
    s += '<line x1="' + padL + '" x2="' + (w - padR) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--ln2)"/>';
    return '<svg class="pl-svg" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '" role="img" aria-label="Last ' + n + ' games: actual fantasy points vs sim projection">' + s + hits + '</svg>';
  }

  /* ================= compare ================= */
  function compare(box, root, ids, ctx) {
    var ps = ids.map(function (i) { return T.P[i]; }), S = Slots(root), Ds = [], live = true, n = ps.length, N = T.POOL.length;
    var sums = ps.map(fpSum), dom = fpDom2(ps);
    var heads = '<div class="pl-heads" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr))">' + ps.map(function (p, i) {
      var rest = ids.filter(function (x) { return x !== p.id; });
      return '<div class="pl-hd">' + UI.face(p.id, 56) + '<div style="min-width:0"><h3><span class="pl-sw">' + swatch(i) + LET[i] + '</span><a href="#/PLYR/' + p.id + '">' + esc(p.n) + '</a></h3><div class="pm">' + UI.team(p.t, { px: 16 }) + '<span>' + esc(p.pos) + '</span>' + T.stag(p) + '</div>' +
        UI.inums([{ v: f1(p.fp), l: 'FP/G', rank: p.rk.espn, of: N, sub: PM + f1(p.fpsd) + T.dmark('player', p.id, 'fp', { n: 1 }) }, { pre: '9-cat', v: zf(p.z9), rank: p.rk.z9, of: N }], { size: 'md' }) + '</div>' +
        '<a class="x" href="#/PLYR/' + rest.join('/') + '" title="Remove from the comparison">Remove</a></div>';
    }).join('') + '</div>';

    var ws = [];
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) ws.push([a, b, pwin(ps[a].fh, ps[b].fh)]);
    var lead = ps.map(function (p, i) { return i; }).sort(function (x, y) { return ps[y].fp - ps[x].fp; })[0], lw = ws.filter(function (r) { return r[0] === lead || r[1] === lead; }).map(function (r) { return r[0] === lead ? [r[1], r[2]] : [r[0], 1 - r[2]]; });
    var fpHead = '<b>' + esc(ps[lead].n) + '</b> projects highest at <b>' + f1(ps[lead].fp) + '</b> FP/G; ' + lw.map(function (r) { return 'beats <b>' + esc(T.short(ps[r[0]].n)) + '</b> in <b>' + T.pct(r[1]) + '</b>'; }).join(', ') + ' of single games.';
    var fpSec = UI.section({
      label: 'Fantasy points <i>· overlay, per game played</i>', meta: T.asof('sim'), head: fpHead,
      body: '<div data-s="fp"></div><div class="pl-ax">Fantasy points in a game (ESPN scoring) · height = share of his sim games</div>' +
        '<div class="pl-key">' + ps.map(function (p, i) { return '<span>' + swatch(i) + LET[i] + ' · ' + esc(p.n) + '</span>'; }).join('') + '</div>' +
        '<div class="pl-cap">' + UI.inums(ws.map(function (r) { return { pre: LET[r[0]] + ' beats ' + LET[r[1]], v: T.pct(r[2]), tip: 'P(' + ps[r[0]].n + ' outscores ' + ps[r[1]].n + ' in one game)' }; }), { size: 'sh' }) + '</div>' +
        '<p class="honest">“Beats” = P(one game) from the two pooled sim distributions, treated as independent (5-point bins, ties split). Not a matchup sim: use Start/Sit for same-game correlation.</p>'
    });
    var ridgeSec = UI.section({
      label: 'Stat line <i>· overlay</i>', meta: T.asof('draws'),
      head: '<span data-dh>Shared axis per stat; means marked. Loading the draw bank…</span>',
      body: '<div class="pl-key" style="margin:0 0 8px">' + ps.map(function (p, i) { return '<span>' + swatch(i) + LET[i] + ' · ' + esc(T.short(p.n)) + '</span>'; }).join('') + '</div><div data-rr>' + RS.map(function (r) { return '<div class="pl-rr" style="grid-template-columns:44px minmax(0,1fr) ' + (n > 2 ? 190 : 130) + 'px"><div class="nm">' + r[1] + '</div><div data-s="rr-' + r[0] + '" style="min-height:48px"></div><div class="rg">' + ps.map(function (p, i) { return LET[i] + ' <b>' + f1(p.s[r[0]]) + '</b>'; }).join(' · ') + '</div></div>'; }).join('') + '</div><div class="ld" data-ld><i></i><i></i><i></i><span>Loading draw bank…</span></div>'
    });
    /* side-by-side table: best value per row in green; rows grouped */
    var M = [
      ['Fantasy points'],
      ['FP / game', function (p) { return p.fp; }, f1, 1], ['SD', function (p) { return p.fpsd; }, f1, 0], ['Floor p10', function (p, i) { return sums[i].lo; }, String, 1], ['Median', function (p, i) { return sums[i].med; }, String, 1], ['Ceiling p90', function (p, i) { return sums[i].hi; }, String, 1],
      ['P(30+)', function (p, i) { return sums[i].p30; }, T.pct, 1], ['P(40+)', function (p, i) { return sums[i].p40; }, T.pct, 1], ['P(50+)', function (p, i) { return sums[i].p50; }, T.pct, 1], ['Double-double', function (p) { return p.dd; }, function (v) { return T.pct(v, 1); }, 1], ['Triple-double', function (p) { return p.td; }, function (v) { return T.pct(v, 1); }, 1],
      ['Box score · per game played'],
      ['Minutes', function (p) { return p.min[0]; }, f1, 1], ['PTS', function (p) { return p.s.pts; }, f1, 1], ['REB', function (p) { return p.s.reb; }, f1, 1], ['AST', function (p) { return p.s.ast; }, f1, 1], ['3PM', function (p) { return p.s.fg3; }, f1, 1], ['STL', function (p) { return p.s.stl; }, f1, 1], ['BLK', function (p) { return p.s.blk; }, f1, 1], ['TO', function (p) { return p.s.tov; }, f1, -1],
      ['Ranks and availability'],
      ['ESPN pts rank', function (p) { return p.rk.espn; }, function (v) { return '#' + v; }, -1], ['9-cat rank', function (p) { return p.rk.z9; }, function (v) { return '#' + v; }, -1], ['Σz (9-cat)', function (p) { return p.z9; }, function (v) { return T.sg(v, 1); }, 1],
      ['P(plays next)', function (p) { return nextPlay(p); }, T.pct, 1], ['ESPN season proj', function (p) { return eFP(p); }, function (v) { return v == null ? DASH : f1(v); }, 0]
    ];
    var wins = ps.map(function () { return 0; }), scored = 0;
    var tbl = '<table class="grid dense pl-tbl pl-cmpt"><thead><tr><th></th>' + ps.map(function (p, i) { return '<th class="n">' + swatch(i) + ' ' + esc(T.short(p.n)) + '</th>'; }).join('') + '</tr></thead><tbody>' + M.map(function (m) {
      if (m.length === 1) return '<tr class="gh"><td colspan="' + (n + 1) + '">' + m[0] + '</td></tr>';
      var vs = ps.map(function (p, i) { return m[1](p, i); }), best = null;
      if (m[3] && vs.every(function (v) { return v != null; })) { best = vs.reduce(function (b, v, i) { return b < 0 || (m[3] > 0 ? v > vs[b] : v < vs[b]) ? i : b; }, -1); if (vs.every(function (v) { return v === vs[0]; })) best = null; }
      if (best != null) { wins[best]++; scored++; }
      return '<tr><td class="mu">' + m[0] + '</td>' + vs.map(function (v, i) { return '<td class="n' + (best === i ? ' pl-best' : '') + '">' + m[2](v) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
    var wl = wins.indexOf(Math.max.apply(null, wins));
    var tblSec = UI.section({ label: 'Side by side', meta: T.asof('proj') + ' ' + T.asof('espn'), head: '<b>' + esc(ps[wl].n) + '</b> is better on <b>' + wins[wl] + ' of ' + scored + '</b> rows with a clear winner.', body: tbl + '<p class="honest">Green = the better value in the row (lower is better for TO and ranks). SD has no winner.</p>' });
    var mx = Math.max(3, Math.ceil(Math.max.apply(null, ps.map(function (p) { return Math.max.apply(null, T.CATS9.map(function (c) { return Math.abs(p.z[c.k] || 0); })); }))));
    var cw = ps.map(function () { return 0; });
    T.CATS9.forEach(function (c) { var b = 0; ps.forEach(function (p, i) { if ((p.z[c.k] || 0) > (ps[b].z[c.k] || 0)) b = i; }); cw[b]++; });
    var cl = cw.indexOf(Math.max.apply(null, cw));
    var zSec = UI.section({
      label: '9-cat profile <i>· z vs top 156</i>', meta: T.asof('proj'),
      head: '<b>' + esc(ps[cl].n) + '</b> has the higher z in <b>' + cw[cl] + ' of 9</b> categories.',
      body: T.CATS9.map(function (c) {
        return '<div class="pl-z" style="grid-template-columns:40px minmax(0,1fr) 64px;height:' + (n * 13 + 14) + 'px"><span class="nm">' + c.l + '</span><span class="pl-zb" style="height:' + (n * 13) + 'px">' + ps.map(function (p, i) { var z = p.z[c.k] || 0, w = Math.min(1, Math.abs(z) / mx) * 50; return '<i data-tip="' + esc(p.n + ' · ' + c.l + ' ' + catRaw(p, c) + ' · z ' + T.sg(z, 2)) + '" style="top:' + (i * 13) + 'px;bottom:auto;height:10px;background:' + COL[i] + ';' + (z >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></i>'; }).join('') + '</span><span class="mono" style="text-align:right;line-height:13px;font-size:10.5px;color:var(--tx2)">' + ps.map(function (p, i) { return '<span class="mu">' + LET[i] + '</span> ' + T.sg(p.z[c.k] || 0, 1); }).join('<br>') + '</span></div>';
      }).join('') + '<div class="pl-zs" style="grid-template-columns:40px minmax(0,1fr) 64px"><span></span><span><i>' + MINUS + mx + '</i><i>0</i><i>+' + mx + '</i></span><span style="text-align:right">z</span></div>'
    });
    box.innerHTML = T.page({
      crumbs: [['Players', '#/PLYR'], 'Compare'], title: 'Compare',
      sub: '<span>' + ps.map(function (p, i) { return LET[i] + ' ' + esc(T.short(p.n)); }).join(' · ') + '</span>' + T.asof('proj') + T.asof('sim'),
      right: '<span class="pl-act">' + finder(ids) + '<a class="pl-btn" href="#/STRT/' + ids.join('/') + '" title="Start/sit with the correlated sim">Start / sit</a></span>'
    }) + heads + '<div class="pl-ov"><div>' + fpSec + ridgeSec + '</div><div>' + tblSec + zSec + '</div></div>';
    S.add(box.querySelector('[data-s=fp]'), function (w) {
      var CH = w < 640 ? 170 : 220; return ridge(w, CH, ps.map(function (p, i) { var s = fpSeries(p, COL[i]); s.fillA = .14; s.band = null; s.dash = DSH[i]; return s; }), {
        lo: dom[0], hi: dom[1], axis: true, padT: 10 + n * 12, ticks: niceTicks(dom[0], dom[1], Math.max(4, Math.floor(w / 70))), label: 'Fantasy-points distributions overlaid',
        tip: function (j, a, b) { return a + '–' + b + ' FP: ' + ps.map(function (p, i) { return LET[i] + ' ' + T.pct(p.fh[j] / sum(p.fh), 1); }).join(' · '); },
        after: function (X) { var s = '', ord = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[a].fp - ps[b].fp; }); ord.forEach(function (i, r) { var p = ps[i], x = X(p.fp), rt = x > w - 80; s += '<text x="' + (rt ? x - 4 : x + 4).toFixed(1) + '" y="' + (10 + r * 12) + '" text-anchor="' + (rt ? 'end' : 'start') + '" class="pl-lb" fill="var(--tx2)">' + LET[i] + ' mean ' + f1(p.fp) + '</text>'; }); return s; }
      });
    });
    RS.forEach(function (r) {
      S.add(box.querySelector('[data-s=rr-' + r[0] + ']'), function (w) {
        if (Ds.length !== n) return '';
        var k = r[0], hi = Math.max.apply(null, Ds.map(function (d) { return domainHi(d.h[k]); })), ser = ps.map(function (p, i) { var s = histSeries(Ds[i].h, k, COL[i], p); s.bars = false; s.smooth = true; s.band = null; s.fillA = .14; s.dash = DSH[i]; return s; });
        return ridge(w, 48, ser, { lo: -.5, hi: hi - .5, axis: true, ticks: niceTicks(0, hi - 1, Math.max(3, Math.floor(w / 80))), tip: function (j) { return j + ' ' + r[1] + ': ' + ps.map(function (p, i) { var h = Ds[i].h[k]; return LET[i] + ' ' + T.pct((h[j] || 0) / sum(h), 1); }).join(' · '); } });
      });
    });
    S.paint();
    Promise.all(ids.map(function (i) { return T.draws(i); })).then(function (all) {
      if (!alive(box) || !live) return; var ld = box.querySelector('[data-ld]'); if (ld) ld.remove();
      var dh = box.querySelector('[data-dh]');
      if (all.every(Boolean)) {
        Ds = all; S.paint();
        if (dh) { var k = 'pts', meds = all.map(function (d) { return qInt(d.h[k], .5); }); dh.innerHTML = 'Median points: ' + ps.map(function (p, i) { return '<b>' + esc(T.short(p.n)) + '</b> ' + meds[i]; }).join(', ') + '; shared axis per stat, means marked.'; }
      } else { box.querySelector('[data-rr]').insertAdjacentHTML('afterend', '<p class="honest">Draw bank unavailable for a selected player.</p>'); if (dh) dh.textContent = 'Draw bank unavailable for a selected player.'; }
    }).catch(function () { var ld = box.querySelector('[data-ld]'); if (ld) ld.innerHTML = '<span>Draw bank could not load.</span>'; });
    bindFinder(root, ids);
    var card = function () { ctx.go('#/PLYR/' + ids[0] + '/CARD'); };
    var unkey = T.keys(root, { c: card, C: card });
    return function () { live = false; unkey(); S.stop(); };
  }

  /* ================= PNG card (canvas, league-card style: Prussian blue fading toward gray, Geist) ================= */
  function drawCard(p) {
    var W = 1080, H = 760, M = 60, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), SANS = '"Geist","Inter Tight",ui-sans-serif,sans-serif', MONO = '"Geist Mono","JB",ui-monospace,monospace';
    var logo = T.LOGO && T.LOGO[p.t], src = logo && (logo[1] || logo[0]);
    var waits = ['600 40px Geist', '500 40px Geist', '400 20px Geist', '500 40px "Geist Mono"', '600 40px "Geist Mono"'].map(function (f) { return document.fonts && document.fonts.load ? document.fonts.load(f).catch(function () { }) : Promise.resolve(); });
    waits.push(new Promise(function (res) { if (!src) return res(null); var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; }));
    return Promise.all(waits).then(function (r) {
      var im = r[r.length - 1], sm = fpSum(p), s = p.s;
      function T2(txt, x, y, font, color, align, ls) { g.font = font; g.fillStyle = color; g.textAlign = align || 'left'; try { g.letterSpacing = ls || '0px'; } catch (e) { } g.fillText(txt, x, y); try { g.letterSpacing = '0px'; } catch (e) { } }
      var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#31414D'); bg.addColorStop(.55, '#4b5963'); bg.addColorStop(1, '#6d747b');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      var rg = g.createRadialGradient(W * .85, H * .12, 20, W * .85, H * .12, 520); rg.addColorStop(0, 'rgba(255,255,255,.10)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
      if (im) { g.save(); g.globalAlpha = .24; g.imageSmoothingQuality = 'high'; g.drawImage(im, W - M - 250, 34, 250, 250); g.restore(); }
      var WH = '#ffffff', W2 = 'rgba(255,255,255,.66)', W3 = 'rgba(255,255,255,.4)', LN = 'rgba(255,255,255,.2)';
      var st = T.status(p), meta = p.t + '  ·  ' + p.pos + (st ? '  ·  ' + st.s : '');
      T2(meta, M, 70, '600 21px ' + SANS, W2, 'left', '2.5px');
      var nf = 74; g.font = '600 ' + nf + 'px ' + SANS; while (g.measureText(p.n).width > W - 2 * M - 60 && nf > 40) { nf -= 2; g.font = '600 ' + nf + 'px ' + SANS; }
      T2(p.n, M, 148, '600 ' + nf + 'px ' + SANS, WH, 'left', '-1.5px');
      T2('ESPN pts rank #' + p.rk.espn + '   ·   9-cat rank #' + p.rk.z9 + '   ·   ' + f1(p.min[0]) + ' min', M, 192, '500 24px ' + SANS, W2);
      /* projection line: two groups of three */
      var cols = [['pts', 'PTS'], ['reb', 'REB'], ['ast', 'AST'], ['fg3', '3PM'], ['stl', 'STL'], ['blk', 'BLK']], cw = (W - 2 * M - 40) / 6, y0 = 238, i;
      g.strokeStyle = LN; g.lineWidth = 1; g.beginPath(); g.moveTo(M, y0); g.lineTo(W - M, y0); g.stroke();
      cols.forEach(function (c, j) {
        var x = M + cw * j + (j >= 3 ? 40 : 0) + 0;
        T2(f1(s[c[0]]), x, y0 + 78, '500 56px ' + MONO, WH, 'left', '-2px');
        T2(c[1], x + 2, y0 + 110, '600 16px ' + SANS, W2, 'left', '2.5px');
      });
      g.strokeStyle = 'rgba(255,255,255,.38)'; g.beginPath(); g.moveTo(M + cw * 3 + 20, y0 + 20); g.lineTo(M + cw * 3 + 20, y0 + 118); g.stroke();
      g.strokeStyle = LN; g.beginPath(); g.moveTo(M, y0 + 140); g.lineTo(W - M, y0 + 140); g.stroke();
      /* fantasy points block */
      var by = y0 + 166;
      T2('FANTASY PTS / GAME', M, by + 14, '600 15px ' + SANS, W2, 'left', '2.5px');
      T2(f1(p.fp), M - 2, by + 112, '500 104px ' + MONO, WH, 'left', '-4px');
      T2(PM + f1(p.fpsd) + ' sd', M, by + 148, '500 22px ' + MONO, W2);
      T2('DD ' + T.pct(p.dd) + '  ·  TD ' + T.pct(p.td), M, by + 180, '500 20px ' + MONO, W3);
      var cx0 = 330, cw2 = W - M - cx0, cy = by + 8, ch = 150, lo = Math.max(0, fpDom2([p])[0]), hi = fpDom2([p])[1];
      var X = function (v) { return cx0 + (v - lo) / (hi - lo) * cw2; }, hmx = Math.max.apply(null, p.fh), pts = [];
      p.fh.forEach(function (v, j) { var xv = -20 + 5 * j + 2.5; if (xv < lo - 5 || xv > hi + 5) return; pts.push([X(xv), cy + ch - v / hmx * (ch - 30)]); });
      function path(close) {
        g.beginPath(); g.moveTo(pts[0][0], cy + ch);
        g.lineTo(pts[0][0], pts[0][1]);
        for (var k = 0; k < pts.length - 1; k++) { var a = pts[k - 1] || pts[k], b = pts[k], c = pts[k + 1], d = pts[k + 2] || c; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, Math.min(cy + ch, c[1] - (d[1] - b[1]) / 6), c[0], c[1]); }
        g.lineTo(pts[pts.length - 1][0], cy + ch); g.closePath();
      }
      g.save(); path(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); g.restore();
      g.save(); g.beginPath(); g.rect(X(sm.lo), cy, X(sm.hi) - X(sm.lo), ch + 2); g.clip(); path(); var fg = g.createLinearGradient(0, cy, 0, cy + ch); fg.addColorStop(0, 'rgba(255,255,255,.62)'); fg.addColorStop(1, 'rgba(255,255,255,.16)'); g.fillStyle = fg; g.fill(); g.restore();
      g.save(); path(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineJoin = 'round'; g.stroke(); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(cx0, cy + ch + .5); g.lineTo(W - M, cy + ch + .5); g.stroke();
      niceTicks(lo, hi, Math.floor(cw2 / 90)).forEach(function (t) { T2(String(t), X(t), cy + ch + 22, '500 14px ' + MONO, W3, 'center'); });
      [30, 40].forEach(function (t) { if (t < lo || t > hi) return; g.save(); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(X(t), cy + 14); g.lineTo(X(t), cy + ch); g.stroke(); g.restore(); T2(t + '+ ' + T.pct(T.distP(p.fh, -20, 5, t)), X(t) + (t === 30 ? -6 : 6), cy + 12, '600 14px ' + MONO, W2, t === 30 ? 'right' : 'left'); });
      g.strokeStyle = WH; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X(sm.med), cy + ch); g.lineTo(X(sm.med), cy + ch - 46); g.stroke();
      /* floor / median / ceiling call-outs */
      var ky = cy + ch + 62, kw = cw2 / 3;
      [['FLOOR · P10', sm.lo], ['MEDIAN', sm.med], ['CEILING · P90', sm.hi]].forEach(function (k, j) { var x = cx0 + kw * j; T2(String(k[1]), x, ky, '500 40px ' + MONO, WH, 'left', '-1px'); T2(k[0], x, ky + 22, '600 13px ' + SANS, W2, 'left', '2px'); if (j) { g.strokeStyle = LN; g.beginPath(); g.moveTo(x - 14, ky - 34); g.lineTo(x - 14, ky + 26); g.stroke(); } });
      /* footer */
      g.strokeStyle = LN; g.beginPath(); g.moveTo(M, H - 54); g.lineTo(W - M, H - 54); g.stroke();
      T2('As of ' + T.meta.today + '  ·  sim run ' + T.meta.run + ' through ' + T.meta.sim_thru + '  ·  per game played', M, H - 24, '400 16px ' + SANS, W2);
      T2('Fantasy Terminal · sim', W - M, H - 24, '600 16px ' + SANS, WH, 'right', '.5px');
      return cv;
    });
  }
})();
