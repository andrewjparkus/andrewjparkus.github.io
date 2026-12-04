/* PLYR — the player card. Distributions drawn as distributions: fantasy-points histogram, per-stat ridgeline, minutes,
   sim vs ESPN vs books, last-10 actual vs projected with calibration, 9-cat z profile, compare overlay, PNG share card.
   Routes: #/PLYR (picker) · #/PLYR/<pid> · #/PLYR/<pid>/<pid>[/<pid>] (compare) · add CARD to open the card preview.
   No player data in this file: everything comes from T.P / T.draws. */
(function () {
  'use strict';
  var DASH = T.DASH, MINUS = T.MINUS, PM = '±';
  var COL = ['var(--ac)', 'var(--vio)', 'var(--sky)'], HEX = ['#46cfe2', '#b9a2ff', '#6cb6ff'];
  var RS = [['pts', 'PTS', 30], ['reb', 'REB', 10], ['ast', 'AST', 10], ['fg3', '3PM', 4], ['stl', 'STL', 3], ['blk', 'BLK', 3], ['tov', 'TO', 5]];
  var uid = 0;

  /* ---------------- small helpers ---------------- */
  function alive(el) { return !!el && document.body.contains(el); }
  function f1(v) { return T.fx(v, 1); }
  function hexA(hex, a) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'rgba(125,122,115,' + a + ')'; var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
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

  /* fantasy-points summary from p.q / p.fh */
  function fpSum(p) { return { lo: p.q[1], med: p.q[3], hi: p.q[5], p30: T.distP(p.fh, -20, 5, 30), p40: T.distP(p.fh, -20, 5, 40), p50: T.distP(p.fh, -20, 5, 50) }; }
  function fpDomain(ps) {
    var lo = 1e9, hi = -1e9;
    ps.forEach(function (p) { var t = sum(p.fh), c = 0, i, a = null, b = null; for (i = 0; i < p.fh.length; i++) { c += p.fh[i] / t; if (a == null && c > 0.002) a = -20 + 5 * i; if (c < 0.998) b = -20 + 5 * (i + 2); } lo = Math.min(lo, a == null ? 0 : a); hi = Math.max(hi, b == null ? 100 : b); });
    return [Math.min(0, Math.floor(lo / 10) * 10), Math.ceil(hi / 10) * 10];
  }
  function fpDom2(ps) { var d = fpDomain(ps), hi = Math.max.apply(null, ps.map(function (p) { return Math.ceil((p.q[6] * 1.08 + 8) / 10) * 10; })); return [d[0], Math.max(60, Math.min(d[1], hi))];
  }
  function fpReach(p) { var q = p.q; return Math.ceil((q[6] + 14) / 10) * 10; }
  function nextPlay(p) { var g = T.pgames(p, { from: T.today() })[0]; return g ? g.pp : p.pp; }
  var AVSRC = { feed: 'injury feed', desk: 'Desk injury', roster: 'roster model', 'default': 'default 90%' };
  function slug(s) { return String(s || 'player').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  /* ---------------- distribution drawing (SVG string) ----------------
     S: [{h (weights), e0, st (bin i spans [e0 + i·st, e0 + (i+1)·st)), color, mean, band: [a, b], smooth (3-tap), bars, fillA, label}]
     o: {lo, hi, mx (shared max weight), ticks, axis, after(X, base, H, w)} */
  function ridge(w, h, S, o) {
    var lo = o.lo, hi = o.hi, sp = (hi - lo) || 1, padT = o.padT == null ? 3 : o.padT, padB = o.axis ? 14 : 2, H = h - padT - padB, base = h - padB;
    var X = function (v) { return (v - lo) / sp * w; }, id = 'rg' + (++uid), s = '', defs = '';
    var mx = o.mx || Math.max.apply(null, S.map(function (r) { return Math.max.apply(null, (r.smooth ? smooth3(r.h) : r.h).concat([1e-9])); }));
    (o.ticks || niceTicks(lo, hi, 6)).forEach(function (t) { var x = X(t); if (x < 0 || x > w) return; s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + padT + '" y2="' + base + '" stroke="var(--ln)" stroke-width="1" shape-rendering="crispEdges"/>' + (o.axis ? '<text x="' + x.toFixed(1) + '" y="' + (h - 3) + '" text-anchor="middle" class="pl-tk">' + t + '</text>' : ''); });
    s += '<line x1="0" x2="' + w + '" y1="' + (base + .5) + '" y2="' + (base + .5) + '" stroke="var(--ln2)" shape-rendering="crispEdges"/>';
    S.forEach(function (r, k) {
      var hh = r.smooth ? smooth3(r.h) : r.h, c = r.color, i, n = hh.length, fa = r.fillA == null ? .2 : r.fillA, cid = id + '_' + k, tot = 1;
      var Y = function (v) { return base - v / mx * H * .97; };
      if (r.band) { defs += '<clipPath id="' + cid + '"><rect x="' + X(r.band[0]).toFixed(1) + '" y="0" width="' + Math.max(0, X(r.band[1]) - X(r.band[0])).toFixed(1) + '" height="' + h + '"/></clipPath>'; }
      if (r.bars) {
        for (i = 0; i < n; i++) {
          var a = X(r.e0 + i * r.st), b = X(r.e0 + (i + 1) * r.st), ct = r.e0 + (i + .5) * r.st, inb = r.band && ct >= r.band[0] && ct <= r.band[1];
          if (b < 0 || a > w || hh[i] <= 0) continue;
          s += '<rect x="' + (a + .6).toFixed(1) + '" y="' + Y(hh[i]).toFixed(1) + '" width="' + Math.max(1, b - a - 1.2).toFixed(1) + '" height="' + (base - Y(hh[i])).toFixed(1) + '" fill="' + c + '" fill-opacity="' + (inb ? .55 : .2) + '"/>';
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
        s += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.3" stroke-linejoin="round"/>';
      }
      if (r.mean != null) { var mxp = X(r.mean).toFixed(1); s += '<line x1="' + mxp + '" x2="' + mxp + '" y1="' + padT + '" y2="' + base + '" stroke="' + (S.length > 1 ? c : 'var(--tx)') + '" stroke-width="1.4"/><path d="M' + (+mxp - 3.5) + ' ' + (base - 6) + 'L' + (+mxp + 3.5) + ' ' + (base - 6) + 'L' + mxp + ' ' + (base - .5) + 'Z" fill="' + (S.length > 1 ? c : 'var(--tx)') + '"/>'; }
    });
    if (o.after) s += o.after(X, base, H, w);
    return '<svg class="pl-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><defs>' + defs + '</defs>' + s + '</svg>';
  }
  function histSeries(hs, k, color, p) {   // integer stat histogram -> ridge series
    var h = hs[k], bars = k === 'stl' || k === 'blk' || k === 'tov' || k === 'fg3' || k === 'ast' || k === 'reb' ? (h.length > 0) : false;
    var big = k === 'pts';
    return { h: h, e0: -.5, st: 1, color: color, mean: p.s[k], band: [qInt(h, .1) - .5, qInt(h, .9) + .5], bars: !big && bars && domainHi(h) <= 24, smooth: big || domainHi(h) > 24 };
  }
  function domainHi(h) { return Math.max(6, qInt(h, .995) + 2); }
  function fpSeries(p, color) { return { h: p.fh, e0: -20, st: 5, color: color, mean: p.fp, band: [p.q[1], p.q[5]], fillA: .22 }; }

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
      '.v-PLYR .pl-lb { font: 600 10px var(--mono); letter-spacing: .04em; }',
      '.v-PLYR .pl-hero { display: grid; grid-template-columns: minmax(280px, 1.15fr) minmax(0, 2fr) auto; gap: 18px; align-items: center; padding: 14px 16px; border: 1px solid var(--ln); margin-bottom: 10px; position: relative; overflow: hidden; }',
      '.v-PLYR .pl-id { display: flex; gap: 14px; align-items: center; min-width: 0; }',
      '.v-PLYR .pl-id h1 { font: 600 28px/1.05 var(--sans); letter-spacing: -.02em; margin: 0 0 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-PLYR .pl-meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font: 11px var(--mono); color: var(--mu); }',
      '.v-PLYR .pl-meta b { color: var(--tx2); font-weight: 600; }',
      '.v-PLYR .pl-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; }',
      '.v-PLYR .pl-kpi { padding: 0 14px; border-left: 1px solid var(--ln2); min-width: 0; }',
      '.v-PLYR .pl-kpi .v { font: 600 24px/1.1 var(--mono); letter-spacing: -.02em; white-space: nowrap; }',
      '.v-PLYR .pl-kpi .v small { font: 500 11px var(--mono); color: var(--mu); letter-spacing: 0; margin-left: 4px; }',
      '.v-PLYR .pl-kpi .s { font: 10.5px var(--mono); color: var(--mu); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-PLYR .pl-act { display: flex; flex-direction: column; gap: 6px; align-items: stretch; }',
      '.v-PLYR .pl-btn { font: 600 10.5px/24px var(--mono); letter-spacing: .08em; border: 1px solid var(--acln); color: var(--ac); padding: 0 10px; text-align: center; white-space: nowrap; cursor: pointer; display: block; background: transparent; }',
      '.v-PLYR .pl-btn:hover { background: var(--ac); color: var(--bg); }',
      '.v-PLYR .pl-btn kbd { margin-left: 6px; }',
      '.v-PLYR .pl-cols { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 10px; align-items: start; }',
      '.v-PLYR .pl-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }',
      '.v-PLYR .pl-lower { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 10px; margin-top: 10px; align-items: start; }',
      '.v-PLYR .pl-call { display: grid; grid-template-columns: repeat(auto-fit, minmax(74px, 1fr)); gap: 0; margin-top: 10px; border-top: 1px solid var(--ln); }',
      '.v-PLYR .pl-call > div { padding: 8px 10px 2px 0; }',
      '.v-PLYR .pl-call > div + div { padding-left: 10px; border-left: 1px solid var(--ln); }',
      '.v-PLYR .pl-call .v { font: 600 19px/1.1 var(--mono); letter-spacing: -.01em; }',
      '.v-PLYR .pl-call .l { font: 600 9px var(--mono); letter-spacing: .1em; color: var(--mu); margin-top: 3px; text-transform: uppercase; }',
      '.v-PLYR .pl-rr { display: grid; grid-template-columns: 62px minmax(0, 1fr) 150px; gap: 10px; align-items: center; border-bottom: 1px solid var(--ln); padding: 2px 0; }',
      '.v-PLYR .pl-rr:last-child { border-bottom: 0; }',
      '.v-PLYR .pl-rr .nm { font: 600 10px var(--mono); letter-spacing: .1em; color: var(--mu); }',
      '.v-PLYR .pl-rr .mn { font: 600 17px/1.1 var(--mono); }',
      '.v-PLYR .pl-rr .rg { font: 10.5px var(--mono); color: var(--mu); line-height: 1.5; text-align: right; white-space: nowrap; }',
      '.v-PLYR .pl-rr .rg b { color: var(--tx2); font-weight: 500; }',
      '.v-PLYR .pl-z { display: grid; grid-template-columns: 38px minmax(0, 1fr) 50px 58px; gap: 8px; align-items: center; height: 24px; }',
      '.v-PLYR .pl-z .nm { font: 600 10px var(--mono); letter-spacing: .08em; color: var(--mu); }',
      '.v-PLYR .pl-zb { position: relative; height: 10px; background: linear-gradient(var(--ln2), var(--ln2)) 50% 0 / 1px 100% no-repeat; }',
      '.v-PLYR .pl-zb i { position: absolute; top: 1px; bottom: 1px; }',
      '.v-PLYR .pl-z .raw { font: 11px var(--mono); color: var(--mu); text-align: right; }',
      '.v-PLYR .pl-tbl td, .v-PLYR .pl-tbl th { padding-left: 6px; padding-right: 6px; }',
      '.v-PLYR .pl-tbl td.n.mu { color: var(--mu); }',
      '.v-PLYR .pl-key { display: flex; gap: 14px; flex-wrap: wrap; font: 10.5px var(--mono); color: var(--mu); margin-top: 8px; }',
      '.v-PLYR .pl-key i { display: inline-block; width: 8px; height: 8px; margin-right: 5px; vertical-align: -1px; }',
      '.v-PLYR .pl-find { position: relative; }',
      '.v-PLYR .pl-find .in { width: 100%; height: 26px; }',
      '.v-PLYR .pl-find .dd { position: absolute; z-index: 30; top: 28px; left: 0; min-width: 260px; background: var(--pn); border: 1px solid var(--ln2); box-shadow: 0 14px 30px #000a; }',
      '.v-PLYR .pl-find .dd a { display: flex; gap: 8px; align-items: center; padding: 5px 9px; font: 12px var(--sans); border-left: 2px solid transparent; }',
      '.v-PLYR .pl-find .dd a:hover, .v-PLYR .pl-find .dd a.on { background: var(--pn2); border-left-color: var(--ac); color: var(--tx); }',
      '.v-PLYR .pl-find .dd a span { margin-left: auto; font: 11px var(--mono); color: var(--mu); }',
      '.v-PLYR .pl-chip { display: inline-flex; align-items: center; gap: 6px; font: 600 11px var(--mono); }',
      '.v-PLYR .pl-chip i { width: 9px; height: 9px; display: inline-block; }',
      '.v-PLYR .pl-cmp { display: grid; gap: 10px; margin-bottom: 10px; }',
      '.v-PLYR .pl-cc { border: 1px solid var(--ln); padding: 12px 14px; position: relative; min-width: 0; background: var(--pn); }',
      '.v-PLYR .pl-cc h2 { font: 600 20px/1.1 var(--sans); letter-spacing: -.01em; margin: 6px 0 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-PLYR .pl-cc .x { position: absolute; top: 8px; right: 10px; font: 14px var(--mono); color: var(--dim); }',
      '.v-PLYR .pl-cc .x:hover { color: var(--dn); }',
      '.v-PLYR .pl-best { color: var(--up); font-weight: 600; }',
      '.v-PLYR .pl-modal { position: fixed; inset: 0; z-index: 70; background: #000c; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px; }',
      '.v-PLYR .pl-modal canvas { max-width: min(92vw, 1080px); max-height: 70vh; box-shadow: 0 24px 60px #000; border: 1px solid var(--ln2); }',
      '.v-PLYR .pl-modal .bar { display: flex; gap: 8px; align-items: center; }',
      '.v-PLYR .pl-up td { font: 12px var(--mono); }',
      '.v-PLYR .pl-pk .nm { font: 600 13px var(--sans); }',
      '@container pane (max-width: 900px) {',
      '  .v-PLYR .pl-hero { grid-template-columns: minmax(0, 1fr) auto; gap: 10px; padding: 10px 12px; }',
      '  .v-PLYR .pl-kpis { grid-column: 1 / -1; grid-row: 2; grid-template-columns: repeat(5, minmax(0, 1fr)); }',
      '  .v-PLYR .pl-kpi { padding: 0 8px; }',
      '  .v-PLYR .pl-kpi:first-child { padding-left: 0; border-left: 0; }',
      '  .v-PLYR .pl-kpi .v { font-size: 16px; }',
      '  .v-PLYR .pl-kpi .v small, .v-PLYR .pl-kpi .s { display: none; }',
      '  .v-PLYR .lg.xl { width: 36px; height: 36px; }',
      '  .v-PLYR .pl-id { gap: 10px; }',
      '  .v-PLYR .pl-id h1 { font-size: 20px; }',
      '  .v-PLYR .pl-act { flex-direction: row; }',
      '  .v-PLYR .pl-cols, .v-PLYR .pl-lower { grid-template-columns: minmax(0, 1fr); }',
      '  .v-PLYR .pl-rr { grid-template-columns: 50px minmax(0, 1fr) 118px; gap: 7px; }',
      '  .v-PLYR .pl-cc { padding: 8px 10px; } .v-PLYR .pl-cc h2 { font-size: 15px; } .v-PLYR .pl-cc .big { font-size: 20px; } .v-PLYR .pl-cc .sm { display: none; }',
      '  .v-PLYR .pl-hide { display: none; }',
      '}',
      '@media (max-width: 1100px) { .v-PLYR .pl-hero { grid-template-columns: minmax(0, 1fr) auto; } .v-PLYR .pl-kpis { grid-column: 1 / -1; grid-row: 2; } .v-PLYR .pl-cols, .v-PLYR .pl-lower { grid-template-columns: minmax(0, 1fr); } }'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------------- shared bits ---------------- */
  function tint(p) { var c = T.color(p.t); return 'background:linear-gradient(90deg,' + hexA(c, .22) + ',' + hexA(c, .04) + ' 55%,transparent);box-shadow:inset 3px 0 0 ' + c + ';'; }
  function nameBlock(p, big) {
    var s = T.status(p);
    return '<div class="pl-meta">' + T.tlink(p.t) + '<span>' + T.esc(p.pos) + '</span>' + T.stag(p) +
      (s && p.inj && p.inj.ret ? '<span data-tip="Est. return: first game with P(plays) of 50% or more (' + (p.inj.src === 'feed' ? 'injury feed' : 'Desk') + ')">ret ' + T.day(p.inj.ret).slice(4) + '</span>' : '') + '</div>';
  }
  function finder(ids, ctx) {
    return '<div class="pl-find"><input class="in" data-find placeholder="' + (ids.length > 1 ? 'swap in a player…' : 'compare with…') + '" autocomplete="off" spellcheck="false"><div class="dd" hidden></div></div>';
  }
  function bindFinder(root, ids, cleanups) {
    var inp = root.querySelector('[data-find]'), dd = root.querySelector('.pl-find .dd'), hits = [], on = 0;
    if (!inp) return;
    function show() {
      var q = inp.value.trim().toLowerCase(); if (!q) { dd.hidden = true; return; }
      hits = T.findPlayers(q, { n: 7, skip: ids }); on = 0;
      dd.innerHTML = hits.map(function (p, i) { return '<a href="#/PLYR/' + ids.concat([p.id]).slice(-3).join('/') + '" class="' + (i === on ? 'on' : '') + '">' + T.logo(p.t) + T.esc(p.n) + '<span>' + p.t + ' · ' + f1(p.fp) + '</span></a>'; }).join('');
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

  /* ---------------- the view ---------------- */
  T.view('PLYR', {
    name: 'Player', desc: 'Stat-line distributions, minutes, sim vs ESPN vs books, last 10, 9-cat profile, compare, shareable card',
    render: function (root, args, ctx) {
      css();
      var ids = [], card = false;
      args.forEach(function (a) {
        var n = +a, u = String(a).toUpperCase();
        if (n && T.P[n] && ids.indexOf(n) < 0 && ids.length < 3) ids.push(n);
        else if (u === 'CARD') card = true;
      });
      root.innerHTML = '<div class="v-PLYR"></div>'; var box = root.firstChild;
      var stop = ids.length === 0 ? picker(box, root, args, ctx) : ids.length === 1 ? single(box, root, ids, ctx, card) : compare(box, root, ids, ctx);
      return stop;
    }
  });

  /* ================= picker ================= */
  function picker(box, root, args, ctx) {
    var ST = { q: '', basis: args.some(function (a) { return String(a).toUpperCase() === '9CAT'; }) ? '9cat' : 'espn' }, rows;
    box.innerHTML = T.head('Player', 'PLYR', T.asof('proj') + ' ' + T.asof('sim'),
      '<span class="pl-find" style="width:260px"><input class="in" data-q placeholder="filter players…" autocomplete="off" spellcheck="false" style="width:100%"></span>' + T.seg('basis', ST.basis, [['espn', 'ESPN PTS'], ['9cat', '9-CAT']])) +
      '<div class="pn"><div class="pb flush" data-tb></div></div>' +
      '<div class="honest"><b>Pick a player</b> or type in ⌘K. Distribution = his last-10 sim-game mixture, per game played (floor / ceiling = 10th / 90th percentile). Projection from the latest sim run (through ' + T.esc(T.meta.sim_thru) + ').</div>';
    var tb = box.querySelector('[data-tb]'), inp = box.querySelector('[data-q]');
    function draw() {
      var q = T.fold(ST.q.trim().toLowerCase()), list = T.rank(T.POOL.filter(function (p) { return !q || p.fn.indexOf(q) >= 0 || p.ini === q || p.t.toLowerCase() === q; }), { basis: ST.basis }).slice(0, 90), h =
        '<table class="grid dense pl-tbl"><thead><tr><th class="n">#</th><th>Player</th><th>Pos</th><th>Status</th><th class="n">FP/G</th><th>Fantasy-points distribution</th><th class="n">Floor</th><th class="n">Ceil</th><th class="n">P(40+)</th><th class="n">Σz</th><th class="n">ESPN rk</th><th class="n">9-cat rk</th></tr></thead><tbody>';
      h += list.map(function (r) {
        var p = r.p, s = fpSum(p), dom = [0, 100];
        return '<tr data-href="#/PLYR/' + p.id + '"><td class="n mu">' + r.r + '</td><td>' + T.logo(p.t) + ' <b class="pk">' + T.esc(p.n) + '</b> <span class="mu mono sm">' + p.t + '</span></td><td class="mono sm mu">' + p.pos + '</td><td>' + T.stag(p) + '</td>' +
          '<td class="n b">' + f1(p.fp) + '</td><td>' + T.dist(p.fh, { w: 180, h: 26, x0: -20, step: 5, lo: dom[0], hi: dom[1], mark: p.fp, band: [s.lo, s.hi] }) + '</td>' +
          '<td class="n">' + s.lo + '</td><td class="n">' + s.hi + '</td><td class="n">' + T.pct(s.p40) + '</td><td class="n">' + T.sg(p.z9, 1) + '</td><td class="n">' + p.rk.espn + '</td><td class="n">' + p.rk.z9 + '</td></tr>';
      }).join('') + '</tbody></table>';
      tb.innerHTML = list.length ? h : '<div class="empty">No player matches.</div>';
    }
    draw();
    inp.addEventListener('input', function () { ST.q = inp.value; draw(); });
    box.querySelector('[data-seg=basis]').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; ST.basis = b.dataset.v; box.querySelectorAll('[data-seg=basis] button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); });
    return T.keys(root, { f: function () { inp.focus(); } });
  }

  /* ================= single player ================= */
  function single(box, root, ids, ctx, openCard) {
    var p = T.P[ids[0]], pid = p.id, tm = T.TM[p.t], S = Slots(root), D = null, alive0 = true, cards = null;
    var sm = fpSum(p), np = nextPlay(p), npSrc = AVSRC[p.avsrc] || p.avsrc, pk = T.pgames(p, { from: T.today() });
    var cleanups = [];

    /* ---- hero ---- */
    var espnRk = p.rk.espn, hero =
      '<div class="pl-hero" style="' + tint(p) + '">' +
      '<div class="pl-id">' + T.logo(p.t, 'xl') + '<div style="min-width:0"><h1>' + T.esc(p.n) + '</h1>' + nameBlock(p) + '</div></div>' +
      '<div class="pl-kpis">' +
      kpi('FANTASY PTS / G', f1(p.fp) + T.dmark('player', pid, 'fp', { n: 1 }) + '<small>' + PM + f1(p.fpsd) + '</small>', 'ESPN default scoring') +
      kpi('ESPN PTS RANK', '#' + espnRk + T.dmark('player', pid, 'rank'), 'band ' + p.band.espn[0] + '–' + p.band.espn[1] + ' · of ' + T.POOL.length) +
      kpi('9-CAT RANK', '#' + p.rk.z9 + T.dmark('player', pid, 'rk9'), 'Σz ' + T.sg(p.z9, 1) + ' · band ' + p.band.z9[0] + '–' + p.band.z9[1]) +
      kpi('MINUTES', f1(p.min[0]) + '<small>' + PM + f1(p.min[1]) + '</small>', p.dk ? 'Desk next game ' + f1(p.dk[0]) : 'played-conditional') +
      kpi('P(PLAYS NEXT)', T.pct(np), npSrc + (pk[0] ? ' · ' + T.day(pk[0].d).slice(4) : '')) +
      '</div><div class="pl-act"><button class="pl-btn" data-card type="button">SHARE CARD<kbd>c</kbd></button>' + finder(ids, ctx) + '</div></div>';
    function kpi(l, v, s) { return '<div class="pl-kpi"><div class="lab">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>'; }

    /* ---- panels ---- */
    var fpPanel = T.panel({
      title: 'Fantasy points · distribution', code: 'FP', right: 'per game played · ' + T.asof('sim') + (p.espn ? ' ' + T.asof('espn') : ''),
      body: '<div data-s="fp"></div><div class="pl-call">' +
        call(sm.lo, 'Floor · p10') + call(sm.med, 'Median') + call(sm.hi, 'Ceiling · p90') + call(T.pct(sm.p30), 'P(30+)') + call(T.pct(sm.p40), 'P(40+)') + call(T.pct(sm.p50), 'P(50+)') + call(T.pct(p.dd, 1), 'Double-double') + call(T.pct(p.td, 1), 'Triple-double') + '</div>' +
        '<div class="note" style="margin-bottom:0">Distribution is his last ' + p.g10 + ' sim games pooled (400 joint lines per player), played-conditional: it does not include nights he sits. Mean ' + f1(p.fp) + ' · SD ' + f1(p.fpsd) + '.' + (p.espn ? ' <span class="vio">ESPN</span> marks its season projection.' : '') + '</div>'
    });
    function call(v, l) { return '<div><div class="v">' + v + '</div><div class="l">' + l + '</div></div>'; }

    var ridgePanel = T.panel({
      title: 'Stat line · distributions', code: 'DIST', right: 'bright band = 10–90% · white = mean · ' + T.asof('sim'),
      body: '<div data-rr>' + RS.map(function (r) { return rrow(r[0], r[1]); }).join('') + rrow('fp', 'FPTS') + '</div><div class="ld" data-ld><i></i><i></i><i></i><span>Loading draw bank…</span></div>'
    });
    function rrow(k, l) { return '<div class="pl-rr" data-rk="' + k + '"><div><div class="nm">' + l + '</div><div class="mn">' + f1(k === 'fp' ? p.fp : p.s[k]) + '</div></div><div data-s="rr-' + k + '" style="min-height:44px"></div><div class="rg" data-rg="' + k + '"></div></div>'; }

    var minPanel = T.panel({
      title: 'Minutes', code: 'MIN', right: 'played-conditional · ' + T.asof('draws') + (p.dk ? ' ' + T.asof('desk') : ''),
      body: '<div data-s="min"></div><div class="pl-key"><span><i style="background:var(--ac)"></i>sim draws</span><span><i style="background:transparent;border:1px dashed var(--mu)"></i>normal ' + f1(p.min[0]) + ' ' + PM + ' ' + f1(p.min[1]) + '</span>' + (p.dk ? '<span class="sun"><i style="background:var(--sun)"></i>Desk next-game ' + f1(p.dk[0]) + '</span>' : '') + (p.espn && p.espn.s.min ? '<span class="vio"><i style="background:var(--vio)"></i>ESPN ' + f1(p.espn.s.min) + '</span>' : '') + '</div>' +
        '<div class="pl-key" data-mq></div>'
    });

    var mx = Math.max(3, Math.ceil(Math.max.apply(null, T.CATS9.map(function (c) { return Math.abs(p.z[c.k] || 0); }))));
    var zPanel = T.panel({
      title: '9-cat z profile', code: 'Z9', right: 'pool = top 156 · ' + T.asof('proj'),
      body: T.CATS9.map(function (c) {
        var z = p.z[c.k] || 0, w = Math.min(1, Math.abs(z) / mx) * 50, raw = c.pct ? (p.s[c.den] ? (p.s[c.num] / p.s[c.den] * 100).toFixed(1) + '%' : DASH) : f1(p.s[c.k]);
        return '<div class="pl-z"><span class="nm">' + c.l + '</span><span class="pl-zb"><i class="' + (z >= 0 ? 'up' : 'dn') + '" style="background:var(--' + (z >= 0 ? 'up' : 'dn') + ');' + (z >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></i></span>' + T.zcell(z, { max: mx, n: 2 }) + '<span class="raw">' + raw + '</span></div>';
      }).join('') + '<div class="pl-z" style="border-top:1px solid var(--ln2);margin-top:4px;height:30px"><span class="nm" style="color:var(--tx2)">Σ z</span><span class="mono" style="color:var(--mu);font-size:11px">#' + p.rk.z9 + ' of pool' + T.dmark('player', pid, 'rk9') + ' · FG% ' + T.sg(p.imp.fgp, 2) + ' · FT% ' + T.sg(p.imp.ftp, 2) + ' makes/g vs pool</span><span class="zc b" style="' + T.heat(p.z9, 8) + ';font-size:13px">' + T.sg(p.z9, 1) + '</span><span class="raw">per game</span></div>'
    });

    var up = pk.slice(0, 7), upPanel = T.panel({
      title: 'Next games', code: 'NEXT', right: T.asof('sched') + ' ' + T.asof('inj'),
      body: up.length ? '<table class="grid dense pl-up"><thead><tr><th>Date</th><th>Opp</th><th class="n">P(plays)</th><th class="n">Team win</th><th class="n" data-tip="Opponent fantasy points allowed vs league average (team level, last 10; green = soft)">Opp FP</th></tr></thead><tbody>' + up.map(function (g) {
        var o = T.TM[g.opp], fpar = o && o.fpar;
        return '<tr><td>' + T.day(g.d).slice(4) + (g.b2b ? ' <span class="tag am" data-tip="second night of a back-to-back">B2B</span>' : '') + '</td><td>' + (g.home ? 'vs ' : '@ ') + T.logo(g.opp) + g.opp + '</td><td class="n">' + T.pct(g.pp) + '</td><td class="n">' + (g.p == null ? DASH : T.pct(g.p)) + '</td><td class="n ' + T.cls(fpar, .01) + '">' + (fpar == null ? DASH : T.sg(fpar * 100, 0) + '%') + '</td></tr>';
      }).join('') + '</tbody></table><div class="note" style="margin-bottom:0">P(plays) source: ' + npSrc + '. Opp FP is team-level (all positions).</div>' : '<div class="empty">No upcoming games in the schedule window.</div>'
    });

    var srcPanel = T.panel({ title: 'Sim vs ESPN vs books', code: 'SRC', right: T.asof('proj') + ' ' + T.asof('espn') + ' ' + T.asof('books'), body: sourcesBody(p) });
    var gl = p.gl || [], recPanel = T.panel({ title: 'Last ' + gl.length + ' · actual vs projected', code: 'LOG', right: '<span class="retro">RETRO</span> ' + T.asof('sim'), body: recentBody(p) });

    box.innerHTML = T.head('Player', 'PLYR', T.asof('proj') + ' ' + T.asof('sim'), '') + hero +
      '<div class="pl-cols"><div class="pl-col">' + fpPanel + ridgePanel + '</div><div class="pl-col">' + minPanel + zPanel + upPanel + '</div></div>' +
      '<div class="pl-lower">' + srcPanel + recPanel + '</div>';

    /* ---- chart slots ---- */
    var fpDom = fpDom2([p]);
    S.add(box.querySelector('[data-s=fp]'), function (w) {
      var hh = w < 640 ? 150 : 204, E = p.espn && p.espn.fp;
      return ridge(w, hh, [fpSeries(p, 'var(--ac)')], {
        lo: fpDom[0], hi: fpDom[1], axis: true, padT: 32,
        ticks: niceTicks(fpDom[0], fpDom[1], Math.max(4, Math.floor(w / 70))),
        after: function (X, base, H) {
          var s = '';
          [30, 40, 50].forEach(function (t) { if (t > fpDom[1]) return; var x = X(t); s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="12" y2="' + base + '" stroke="var(--tx2)" stroke-dasharray="2 3" opacity=".55"/><text x="' + (x + 4).toFixed(1) + '" y="10" class="pl-lb" fill="var(--tx2)">' + t + '+ ' + T.pct(T.distP(p.fh, -20, 5, t)) + '</text>'; });
          if (E != null) { var xe = X(E); s += '<line x1="' + xe.toFixed(1) + '" x2="' + xe.toFixed(1) + '" y1="18" y2="' + base + '" stroke="var(--vio)" stroke-width="1.2" stroke-dasharray="3 2"/><text x="' + (xe + 4).toFixed(1) + '" y="26" class="pl-lb" fill="var(--vio)">ESPN ' + f1(E) + '</text>'; }
          s += '<text x="' + (X(p.fp) - 5).toFixed(1) + '" y="' + (base - 6) + '" text-anchor="end" class="pl-lb" fill="var(--tx)">MEAN ' + f1(p.fp) + '</text>';
          return s;
        }
      });
    });
    RS.concat([['fp', 'FPTS', 40]]).forEach(function (r) { S.add(box.querySelector('[data-s=rr-' + r[0] + ']'), function (w) { return D || r[0] === 'fp' ? rrChart(r[0], w) : ''; }); });
    function rrChart(k, w) {
      if (k === 'fp') return ridge(w, 44, [fpSeries(p, 'var(--ac)')], { lo: fpDom[0], hi: fpDom[1], axis: true, ticks: niceTicks(fpDom[0], fpDom[1], Math.max(3, Math.floor(w / 80))) });
      var hs = D.h, h = hs[k]; if (!h) return '';
      var hi = domainHi(h);
      return ridge(w, 44, [histSeries(hs, k, 'var(--ac)', p)], { lo: -.5, hi: hi - .5, axis: true, ticks: niceTicks(0, hi - 1, Math.max(3, Math.floor(w / 80))) });
    }
    S.add(box.querySelector('[data-s=min]'), function (w) { return minChart(w); });
    function minChart(w) {
      var m = p.min[0], sd = p.min[1] || 1, n = 49, i, nd = [], dr = [];
      for (i = 0; i < n; i++) nd.push(Math.exp(-.5 * Math.pow((i - m) / sd, 2)));
      var ns = sum(nd); nd = nd.map(function (v) { return v / ns; });
      var S2 = [];
      if (D && D.min) { dr = new Array(n); for (i = 0; i < n; i++) dr[i] = 0; for (i = 0; i < D.min.length; i++) dr[Math.min(48, D.min[i])]++; var dsum = sum(dr); dr = smooth3(dr.map(function (v) { return v / dsum; })); }
      var mxv = Math.max.apply(null, nd.concat(dr).concat([1e-9]));
      return ridge(w, 96, [{ h: dr.length ? dr : nd, e0: -.5, st: 1, color: 'var(--ac)', mean: m, band: [m - sd, m + sd], fillA: .24 }], {
        lo: 0, hi: 48, mx: mxv, axis: true, ticks: [0, 12, 24, 36, 48], padT: 14,
        after: function (X, base, H) {
          var dskR = p.dk && p.dk[0] > m, s = '', pts = nd.map(function (v, j) { return [X(j), base - v / mxv * H * .97]; });
          s += '<path d="' + smoothPath(pts) + '" fill="none" stroke="var(--mu)" stroke-dasharray="3 3" stroke-width="1"/>';
          if (p.dk) { [[p.dk[0], 'NEXT'], [p.dk[1], 'HEALTHY']].forEach(function (d, j) { var x = X(d[0]); s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="12" y2="' + base + '" stroke="var(--sun)" stroke-dasharray="' + (j ? '1 3' : '3 2') + '"/>' + (j ? '' : '<text x="' + (dskR ? x + 3 : x - 3).toFixed(1) + '" y="9" text-anchor="' + (dskR ? 'start' : 'end') + '" class="pl-lb" fill="var(--sun)">DESK ' + f1(d[0]) + '</text>'); }); }
          if (p.espn && p.espn.s.min) { var xe = X(p.espn.s.min); s += '<line x1="' + xe.toFixed(1) + '" x2="' + xe.toFixed(1) + '" y1="12" y2="' + base + '" stroke="var(--vio)" stroke-dasharray="3 2"/>'; }
          s += '<text x="' + (X(m) + (dskR ? -4 : 4)).toFixed(1) + '" y="9" text-anchor="' + (dskR ? 'end' : 'start') + '" class="pl-lb" fill="var(--tx)">' + f1(m) + ' ' + PM + ' ' + f1(sd) + '</text>';
          return s;
        }
      });
    }
    S.add(box.querySelector('[data-s=rec]'), function (w) { return recChart(p, w); });
    S.paint();

    /* ---- lazy draw bank: per-stat histograms, minutes ---- */
    T.draws(pid).then(function (d) {
      if (!alive(box) || !alive0) return;
      var ld = box.querySelector('[data-ld]'); if (ld) ld.remove();
      if (!d) { var rr = box.querySelector('[data-rr]'); if (rr) rr.insertAdjacentHTML('afterend', '<div class="honest">Draw bank unavailable for this player; showing the fantasy-points histogram only.</div>'); return; }
      D = d; S.paint();
      RS.forEach(function (r) {
        var k = r[0], h = d.h[k], el = box.querySelector('[data-rg="' + k + '"]'); if (!h || !el) return;
        el.innerHTML = '<b>p10</b> ' + qInt(h, .1) + ' · <b>p90</b> ' + qInt(h, .9) + '<br>P(' + r[2] + '+) <b>' + T.pct(pGE(h, r[2])) + '</b>';
      });
      var f = box.querySelector('[data-rg=fp]'); if (f) f.innerHTML = '<b>p10</b> ' + sm.lo + ' · <b>p90</b> ' + sm.hi + '<br>P(40+) <b>' + T.pct(sm.p40) + '</b>';
      var mq = box.querySelector('[data-mq]');
      if (mq && d.min) { var n = d.min.length, lt = 0, ge = 0, i; for (i = 0; i < n; i++) { if (d.min[i] < 20) lt++; if (d.min[i] >= 36) ge++; } mq.innerHTML = '<span>P(&lt; 20 min) <b class="mono">' + T.pct(lt / n) + '</b></span><span>P(36+ min) <b class="mono">' + T.pct(ge / n) + '</b></span><span>from ' + n + ' sim draws</span>'; }
    }).catch(function () { var ld = box.querySelector('[data-ld]'); if (ld) ld.innerHTML = '<span>Draw bank failed to load.</span>'; });
    var f = box.querySelector('[data-rg=fp]'); if (f) f.innerHTML = '<b>p10</b> ' + sm.lo + ' · <b>p90</b> ' + sm.hi + '<br>P(40+) <b>' + T.pct(sm.p40) + '</b>';

    /* ---- find + card + keys ---- */
    bindFinder(root, ids, cleanups);
    var modal = null, url = null;
    function closeCard() { if (modal) { modal.remove(); modal = null; } if (url) { URL.revokeObjectURL(url); url = null; } }
    function showCard() {
      if (modal) { closeCard(); return; }
      modal = document.createElement('div'); modal.className = 'pl-modal'; modal.innerHTML = '<div class="ld"><i></i><i></i><i></i><span>Drawing card…</span></div>'; box.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('[data-x]')) closeCard(); });
      drawCard(p).then(function (cv) {
        if (!modal) return;
        cv.toBlob(function (blob) {
          if (!modal || !blob) return;
          url = URL.createObjectURL(blob);
          modal.innerHTML = '';
          modal.appendChild(cv);
          var bar = document.createElement('div'); bar.className = 'bar';
          bar.innerHTML = '<a class="pl-btn" download="' + slug(p.n) + '-fantasy-terminal.png" href="' + url + '" data-dl>DOWNLOAD PNG</a><button class="pl-btn" data-x type="button" style="color:var(--mu);border-color:var(--ln2)">CLOSE<kbd>esc</kbd></button>';
          modal.appendChild(bar);
        }, 'image/png');
      });
    }
    box.querySelector('[data-card]').addEventListener('click', showCard);
    var unkey = T.keys(root, { c: showCard, C: showCard, Escape: function () { if (!modal) return false; closeCard(); } });
    if (openCard) showCard();
    return function () { alive0 = false; unkey(); closeCard(); S.stop(); };
  }

  /* ---- sources table ---- */
  function sourcesBody(p) {
    var rows = [['pts', 'PTS'], ['reb', 'REB'], ['ast', 'AST'], ['fg3', '3PM'], ['stl', 'STL'], ['blk', 'BLK'], ['tov', 'TO'], ['min', 'MIN'], ['fp', 'FPTS']], hasB = !!p.book, hd = T.meta.head, h = '';
    function val(k) { return k === 'fp' ? p.fp : k === 'min' ? p.min[0] : p.s[k]; }
    function esp(k) { var e = p.espn; if (!e) return null; return k === 'fp' ? e.fp : e.s[k]; }
    function bk(k) { return p.book && p.book[k] ? p.book[k] : null; }
    h += '<table class="grid dense pl-tbl"><thead><tr><th>Stat</th><th class="n">Sim</th><th class="n vio">ESPN</th><th class="n sun">Book <span class="retro">RETRO</span></th><th class="n">Sim−ESPN</th><th style="width:130px"></th><th class="n pl-hide" data-tip="Over the games with closing props: book line / sim mean over the same games / actual mean (retrodictive)">Book · sim · actual (n)</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var k = r[0], s = val(k), e = esp(k), b = bk(k), vs = [s, e, b ? b[0] : null].filter(function (v) { return v != null; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), pad = Math.max((hi - lo) * .6, hi * .06, .2);
      lo -= pad; hi += pad;
      var X = function (v) { return ((v - lo) / (hi - lo) * 118 + 6).toFixed(1); }, dm = '<svg class="pl-svg" width="130" height="14" viewBox="0 0 130 14"><line x1="6" x2="124" y1="7" y2="7" stroke="var(--ln2)"/>';
      if (e != null) dm += '<line x1="' + X(s) + '" x2="' + X(e) + '" y1="7" y2="7" stroke="var(--vio)" stroke-opacity=".5" stroke-width="2"/>';
      if (b) dm += '<rect x="' + (X(b[0]) - 3.5) + '" y="3.5" width="7" height="7" fill="var(--sun)"/>';
      if (e != null) dm += '<path d="M' + X(e) + ' 2L' + (+X(e) + 4.5) + ' 7L' + X(e) + ' 12L' + (+X(e) - 4.5) + ' 7Z" fill="var(--vio)"/>';
      dm += '<circle cx="' + X(s) + '" cy="7" r="4" fill="var(--ac)"/></svg>';
      h += '<tr><td class="mono b">' + r[1] + '</td><td class="n b">' + f1(s) + '</td><td class="n vio">' + (e == null ? DASH : f1(e)) + '</td><td class="n sun">' + (b ? f1(b[0]) : DASH) + '</td><td class="n ' + T.cls(e == null ? null : s - e, .05) + '">' + (e == null ? DASH : T.sg(s - e, 1)) + '</td><td>' + dm + '</td><td class="n mu pl-hide">' + (b ? f1(b[0]) + ' · ' + f1(b[1]) + ' · ' + f1(b[2]) + ' (' + b[3] + ')' : DASH) + '</td></tr>';
    });
    h += '</tbody></table><div class="pl-key"><span class="ac"><i style="background:var(--ac);border-radius:50%"></i>SIM projection (latest run)</span><span class="vio"><i style="background:var(--vio);transform:rotate(45deg)"></i>ESPN season projection ' + (p.espn ? '#' + p.espn.rk : '') + '</span><span class="sun"><i style="background:var(--sun)"></i>book closing line mean</span></div>';
    h += '<div class="honest"><b>Books are retrodictive closing lines</b>' + (hasB ? ' (' + p.book.n + ' games through ' + T.esc(p.book.thru) + '), not forecasts.' : ': none for this player.') + ' <b>Sportsbooks beat the sim on points</b> (' + hd.season + ' MSE ' + hd.books_pts_mse[0] + ' book vs ' + hd.books_pts_mse[1] + ' sim): treat a points gap vs the book as the sim being wrong by default. ESPN is a public season-long per-game projection (' + T.esc(T.meta.espn_asof) + '); the sim is played-conditional, from its last ' + p.g10 + ' games.</div>';
    return h;
  }

  /* ---- recent games: chart + rows ---- */
  function recentBody(p) {
    var gl = p.gl || [];
    if (!gl.length) return '<div class="empty">No sim games.</div>';
    var inside = 0, ps = [], err = 0, rows = '';
    gl.slice().reverse().forEach(function (g) {
      var pc = cdfAt(p.fh, -20, 5, g[4]), b = g[4] >= p.q[1] && g[4] <= p.q[5];
      var strip = '<svg class="pl-svg" width="74" height="12" viewBox="0 0 74 12"><rect x="7.4" y="3" width="59.2" height="6" fill="var(--ac)" opacity=".13"/><line x1="0" x2="74" y1="6" y2="6" stroke="var(--ln2)"/><line x1="' + (pc * 74).toFixed(1) + '" x2="' + (pc * 74).toFixed(1) + '" y1="0" y2="12" stroke="' + (pc < .1 ? 'var(--dn)' : pc > .9 ? 'var(--up)' : 'var(--tx)') + '" stroke-width="2"/></svg>';
      rows += '<tr><td>' + T.day(g[0]).slice(4) + '</td><td>' + (g[2] ? 'vs ' : '@ ') + g[1] + '</td><td class="n mu">' + f1(g[3]) + '</td><td class="n b">' + f1(g[4]) + '</td><td class="n mu">' + f1(g[5]) + '</td><td class="n ' + T.cls(g[4] - g[5], 5) + '">' + T.sg(g[4] - g[5], 0) + '</td><td>' + strip + '</td><td class="n">' + Math.round(pc * 100) + '</td><td class="n pl-hide">' + g[7] + '<span class="dim">/' + f1(g[18]) + '</span></td><td class="n pl-hide">' + g[8] + '<span class="dim">/' + f1(g[19]) + '</span></td><td class="n pl-hide">' + g[9] + '<span class="dim">/' + f1(g[20]) + '</span></td></tr>';
    });
    gl.forEach(function (g) { var pc = cdfAt(p.fh, -20, 5, g[4]); ps.push(pc); if (g[4] >= p.q[1] && g[4] <= p.q[5]) inside++; err += g[4] - g[5]; });
    var mp = ps.reduce(function (a, b) { return a + b; }, 0) / ps.length;
    return '<div data-s="rec"></div><table class="grid dense pl-tbl" style="margin-top:6px"><thead><tr><th>Date</th><th>Opp</th><th class="n">Min</th><th class="n">Act</th><th class="n">Proj</th><th class="n">Δ</th><th>Percentile in dist</th><th class="n">Pct</th><th class="n pl-hide">PTS a/p</th><th class="n pl-hide">REB</th><th class="n pl-hide">AST</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="pl-call" style="margin-top:6px"><div><div class="v">' + Math.round(mp * 100) + '</div><div class="l">Mean percentile · ideal 50</div></div><div><div class="v">' + inside + '/' + gl.length + '</div><div class="l">Inside 10–90 · expect ' + (gl.length * .8).toFixed(0) + '</div></div><div><div class="v ' + T.cls(err / gl.length, 1) + '">' + T.sg(err / gl.length, 1) + '</div><div class="l">Mean actual − proj</div></div></div>' +
      '<div class="honest"><b>Retrodictive and in-sample.</b> Percentile = where the actual fantasy points land inside his current sim distribution (last ' + gl.length + ' sim games pooled); that mix is built from these same games, so it shows calibration on this player, not forecast skill. A game cut short by injury reads as a tail event.</div>';
  }
  function recChart(p, w) {
    var gl = p.gl || [], n = gl.length, hh = 150, padL = 4, padR = 4, padT = 14, padB = 26, H = hh - padT - padB;
    var top = Math.max(p.q[6] + 6, Math.max.apply(null, gl.map(function (g) { return Math.max(g[4], g[5]); })) + 6), Y = function (v) { return padT + H - v / top * H; }, slot = (w - padL - padR) / n, bw = Math.max(6, Math.min(34, slot * .56));
    var s = '', i;
    niceTicks(0, top, 4).forEach(function (t) { s += '<line x1="0" x2="' + w + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" stroke="var(--ln)" shape-rendering="crispEdges"/><text x="' + (w - 2) + '" y="' + (Y(t) - 2).toFixed(1) + '" text-anchor="end" class="pl-tk">' + t + '</text>'; });
    s += '<rect x="0" y="' + Y(p.q[5]).toFixed(1) + '" width="' + w + '" height="' + (Y(p.q[1]) - Y(p.q[5])).toFixed(1) + '" fill="var(--ac)" opacity=".08"/><line x1="0" x2="' + w + '" y1="' + Y(p.q[3]).toFixed(1) + '" y2="' + Y(p.q[3]).toFixed(1) + '" stroke="var(--ac)" stroke-dasharray="2 3" opacity=".6"/>';
    s += '<text x="3" y="' + (Y(p.q[5]) - 3).toFixed(1) + '" class="pl-lb" fill="var(--ac)" opacity=".8">p90 ' + p.q[5] + '</text><text x="3" y="' + (Y(p.q[1]) + 11).toFixed(1) + '" class="pl-lb" fill="var(--ac)" opacity=".8">p10 ' + p.q[1] + '</text>';
    var pj = [];
    gl.forEach(function (g, j) {
      var cx = padL + slot * (j + .5), pc = cdfAt(p.fh, -20, 5, g[4]), col = pc < .1 ? 'var(--dn)' : pc > .9 ? 'var(--up)' : 'var(--ac)';
      s += '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + Y(g[4]).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, Y(0) - Y(g[4])).toFixed(1) + '" fill="' + col + '" fill-opacity=".55" stroke="' + col + '" stroke-width="1"/>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (Y(g[4]) - 4).toFixed(1) + '" text-anchor="middle" class="pl-lb" fill="var(--tx)">' + Math.round(g[4]) + '</text>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (hh - 14) + '" text-anchor="middle" class="pl-tk">' + (g[2] ? '' : '@') + g[1] + '</text><text x="' + cx.toFixed(1) + '" y="' + (hh - 3) + '" text-anchor="middle" class="pl-tk" opacity=".65">' + g[0].slice(5).replace('-', '/') + '</text>';
      pj.push([cx, Y(g[5])]);
    });
    s += '<path d="' + pj.map(function (q, j) { return (j ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + '" fill="none" stroke="var(--sun)" stroke-width="1.4"/>' + pj.map(function (q) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3" fill="var(--bg)" stroke="var(--sun)" stroke-width="1.4"/>'; }).join('');
    s += '<g transform="translate(0,0)" class="pl-lb"><rect x="0" y="2" width="8" height="8" fill="var(--ac)" opacity=".55"/><text x="12" y="10" fill="var(--mu)">actual</text><circle cx="62" cy="6" r="3" fill="none" stroke="var(--sun)" stroke-width="1.4"/><text x="70" y="10" fill="var(--mu)">sim projection</text><rect x="148" y="2" width="8" height="8" fill="var(--ac)" opacity=".15"/><text x="160" y="10" fill="var(--mu)">10–90 band</text></g>';
    return '<svg class="pl-svg" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '">' + s + '</svg>';
  }

  /* ================= compare ================= */
  function compare(box, root, ids, ctx) {
    var ps = ids.map(function (i) { return T.P[i]; }), S = Slots(root), Ds = [], alive0 = true, n = ps.length;
    var sums = ps.map(fpSum), dom = fpDom2(ps);
    function chip(i) { return '<span class="pl-chip" style="color:' + COL[i] + '"><i style="background:' + COL[i] + '"></i>' + T.esc(ps[i].n) + '</span>'; }
    var cards = ps.map(function (p, i) {
      var rest = ids.filter(function (x) { return x !== p.id; });
      return '<div class="pl-cc" style="' + tint(p) + '"><a class="x" href="#/PLYR/' + (rest.length ? rest.join('/') : '') + '" data-tip="remove">×</a><div class="pl-chip" style="color:' + COL[i] + '"><i style="background:' + COL[i] + '"></i>' + ['A', 'B', 'C'][i] + '</div><h2><a href="#/PLYR/' + p.id + '">' + T.esc(p.n) + '</a></h2>' + nameBlock(p) +
        '<div style="display:flex;gap:18px;margin-top:10px;align-items:baseline"><span class="big">' + f1(p.fp) + T.dmark('player', p.id, 'fp', { n: 1 }) + '</span><span class="mono mu sm">' + PM + f1(p.fpsd) + ' · ESPN #' + p.rk.espn + T.dmark('player', p.id, 'rank') + ' · 9-cat #' + p.rk.z9 + T.dmark('player', p.id, 'rk9') + '</span></div></div>';
    }).join('');
    var pair = '';
    if (n > 1) {
      var ws = [];
      for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) ws.push([a, b, pwin(ps[a].fh, ps[b].fh)]);
      pair = '<div class="pl-call">' + ws.map(function (r) { return '<div><div class="v">' + T.pct(r[2]) + '</div><div class="l" style="color:' + COL[r[0]] + '">' + ['A', 'B', 'C'][r[0]] + ' <span class="mu">outscores</span> <span style="color:' + COL[r[1]] + '">' + ['A', 'B', 'C'][r[1]] + '</span></div></div>'; }).join('') + '</div>';
    }
    var fpPanel = T.panel({ title: 'Fantasy points · overlay', code: 'FP', right: 'per game played · ' + T.asof('sim'), body: '<div data-s="fp"></div>' + pair + '<div class="note" style="margin-bottom:0">Outscores = P(one game) from the two pooled sim distributions, treated as independent (5-pt bins, ties split). Not a matchup sim: use MTCH for same-game correlation.</div>' });
    var ridgePanel = T.panel({ title: 'Stat line · overlay', code: 'DIST', right: 'shared axis and density per stat · ' + T.asof('sim'), body: '<div class="pl-key" style="margin:0 0 6px">' + ps.map(function (p, i) { return chip(i); }).join('') + '</div><div data-rr>' + RS.map(function (r) { return '<div class="pl-rr" style="grid-template-columns:44px minmax(0,1fr)"><div class="nm">' + r[1] + '</div><div data-s="rr-' + r[0] + '" style="min-height:44px"></div></div>'; }).join('') + '</div><div class="ld" data-ld><i></i><i></i><i></i><span>Loading draw bank…</span></div>' });
    /* table: best value per row highlighted */
    var M = [
      ['Fantasy pts / G', function (p) { return p.fp; }, f1, 1], ['SD', function (p) { return p.fpsd; }, f1, 0], ['Floor p10', function (p, i) { return sums[i].lo; }, String, 1], ['Median', function (p, i) { return sums[i].med; }, String, 1], ['Ceiling p90', function (p, i) { return sums[i].hi; }, String, 1],
      ['P(30+)', function (p, i) { return sums[i].p30; }, T.pct, 1], ['P(40+)', function (p, i) { return sums[i].p40; }, T.pct, 1], ['P(50+)', function (p, i) { return sums[i].p50; }, T.pct, 1], ['Double-double', function (p) { return p.dd; }, function (v) { return T.pct(v, 1); }, 1], ['Triple-double', function (p) { return p.td; }, function (v) { return T.pct(v, 1); }, 1],
      ['Minutes', function (p) { return p.min[0]; }, f1, 1], ['PTS', function (p) { return p.s.pts; }, f1, 1], ['REB', function (p) { return p.s.reb; }, f1, 1], ['AST', function (p) { return p.s.ast; }, f1, 1], ['3PM', function (p) { return p.s.fg3; }, f1, 1], ['STL', function (p) { return p.s.stl; }, f1, 1], ['BLK', function (p) { return p.s.blk; }, f1, 1], ['TO', function (p) { return p.s.tov; }, f1, -1],
      ['ESPN pts rank', function (p) { return p.rk.espn; }, function (v) { return '#' + v; }, -1], ['9-cat rank', function (p) { return p.rk.z9; }, function (v) { return '#' + v; }, -1], ['Σ z (9-cat)', function (p) { return p.z9; }, function (v) { return T.sg(v, 1); }, 1],
      ['P(plays next)', function (p) { return nextPlay(p); }, T.pct, 1], ['ESPN season proj', function (p) { return p.espn ? p.espn.fp : null; }, function (v) { return v == null ? DASH : f1(v); }, 0]
    ];
    var tbl = '<table class="grid dense pl-tbl"><thead><tr><th></th>' + ps.map(function (p, i) { return '<th class="n" style="color:' + COL[i] + '">' + T.esc(T.short(p.n)) + '</th>'; }).join('') + '</tr></thead><tbody>' + M.map(function (m) {
      var vs = ps.map(function (p, i) { return m[1](p, i); }), best = null;
      if (m[3] && vs.every(function (v) { return v != null; })) { best = vs.reduce(function (b, v, i) { return b < 0 || (m[3] > 0 ? v > vs[b] : v < vs[b]) ? i : b; }, -1); if (vs.every(function (v) { return v === vs[0]; })) best = null; }
      return '<tr><td class="mu">' + m[0] + '</td>' + vs.map(function (v, i) { return '<td class="n' + (best === i ? ' pl-best' : '') + '">' + m[2](v) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
    var tblPanel = T.panel({ title: 'Side by side', code: 'CMP', right: T.asof('proj') + ' ' + T.asof('espn'), body: tbl });
    var mx = Math.max(3, Math.ceil(Math.max.apply(null, ps.map(function (p) { return Math.max.apply(null, T.CATS9.map(function (c) { return Math.abs(p.z[c.k] || 0); })); }))));
    var zPanel = T.panel({
      title: '9-cat z profile', code: 'Z9', right: 'pool = top 156 · ' + T.asof('proj'),
      body: T.CATS9.map(function (c) {
        return '<div class="pl-z" style="grid-template-columns:38px minmax(0,1fr) 42px;height:' + (n * 13 + 12) + 'px"><span class="nm">' + c.l + '</span><span style="position:relative;display:block;height:' + (n * 13) + 'px;background:linear-gradient(var(--ln2),var(--ln2)) 50% 0 / 1px 100% no-repeat">' + ps.map(function (p, i) { var z = p.z[c.k] || 0, w = Math.min(1, Math.abs(z) / mx) * 50; return '<i style="position:absolute;top:' + (i * 13) + 'px;height:10px;background:' + COL[i] + ';opacity:.85;' + (z >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%"></i>'; }).join('') + '</span><span class="mono sm mu" style="text-align:right;line-height:13px;font-size:10.5px">' + ps.map(function (p) { return T.sg(p.z[c.k] || 0, 1); }).join('<br>') + '</span></div>';
      }).join('')
    });
    box.innerHTML = T.head('Compare', 'PLYR', T.asof('proj') + ' ' + T.asof('sim'), '<span style="width:240px">' + finder(ids, null) + '</span><a class="pl-btn" href="#/STRT/' + ids.join('/') + '" data-tip="start / sit with the correlated sim">START / SIT</a>') +
      '<div class="pl-cmp" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr))">' + cards + '</div>' +
      '<div class="pl-cols"><div class="pl-col">' + fpPanel + ridgePanel + '</div><div class="pl-col">' + tblPanel + zPanel + '</div></div>';
    S.add(box.querySelector('[data-s=fp]'), function (w) {
      var CH = w < 640 ? 150 : 200; return ridge(w, CH, ps.map(function (p, i) { var s = fpSeries(p, COL[i]); s.fillA = .16; return s; }), {
        lo: dom[0], hi: dom[1], axis: true, padT: 16, ticks: niceTicks(dom[0], dom[1], Math.max(4, Math.floor(w / 70))),
        after: function (X) { var s = '', ord = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[a].fp - ps[b].fp; }); ord.forEach(function (i, r) { var p = ps[i], x = X(p.fp); s += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (6 + r * 11) + '" y2="' + (CH - 14) + '" stroke="' + COL[i] + '" stroke-width="1.2"/><text x="' + (x + 4).toFixed(1) + '" y="' + (13 + r * 11) + '" class="pl-lb" fill="' + COL[i] + '">' + ['A', 'B', 'C'][i] + ' ' + f1(p.fp) + '</text>'; }); return s; }
      });
    });
    RS.forEach(function (r) {
      S.add(box.querySelector('[data-s=rr-' + r[0] + ']'), function (w) {
        if (Ds.length !== n) return '';
        var k = r[0], hi = Math.max.apply(null, Ds.map(function (d) { return domainHi(d.h[k]); })), ser = ps.map(function (p, i) { var s = histSeries(Ds[i].h, k, COL[i], p); s.bars = false; s.smooth = true; s.band = null; s.fillA = .16; return s; });
        return ridge(w, 44, ser, { lo: -.5, hi: hi - .5, axis: true, ticks: niceTicks(0, hi - 1, Math.max(3, Math.floor(w / 80))) });
      });
    });
    S.paint();
    Promise.all(ids.map(function (i) { return T.draws(i); })).then(function (all) {
      if (!alive(box) || !alive0) return; var ld = box.querySelector('[data-ld]'); if (ld) ld.remove();
      if (all.every(Boolean)) { Ds = all; S.paint(); } else box.querySelector('[data-rr]').insertAdjacentHTML('afterend', '<div class="honest">Draw bank unavailable for a selected player.</div>');
    }).catch(function () { var ld = box.querySelector('[data-ld]'); if (ld) ld.innerHTML = '<span>Draw bank failed to load.</span>'; });
    bindFinder(root, ids, []);
    var modal = null, url = null;
    var card = function () { ctx.go('#/PLYR/' + ids[0] + '/CARD'); };
    var unkey = T.keys(root, { c: card, C: card });
    return function () { alive0 = false; unkey(); S.stop(); };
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
