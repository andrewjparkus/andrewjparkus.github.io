/* Shot quality from tracking (2025-26 GamePulse; export_shotq.py, stats/SCHEMA.md "shotq/"). Owned by the shotq session.
   Not a route of its own: three renderers hooked into other views.
     HX.sq.player(el, X)                     player tab  #/player/<id>/quality
     HX.sq.team(el, t, L, stops)             team tab    #/team/<TRI>/quality
     HX.sq.board(el, stops)                  Players tab #/players/shotmaking  (?sq=def opens Defenders)
     HX.sq.markTab(root, id)                 greys the player tab when the player has no tracked shots (only once the index is loaded)
   Data (lazy, through T.src so the encrypted build can fetch-and-decrypt): stats/shotq/index.js -> HS_SQ,
   stats/shotq/p/cNN.js (NN = pid % 32) -> HS_SQP. xFG is out-of-fold (no shot is scored by a model that saw its game). */
(function () {
  'use strict';
  var esc = T.esc, D = '—', HX = window.HX = window.HX || {};
  var SQ = null, SQP = null, SHOTS = {}, LOADED = {};
  window.HS_SQP = function (k, o) { Object.keys(o).forEach(function (id) { SHOTS[id] = o[id]; }); };
  function load(path) { return LOADED[path] || (LOADED[path] = T.src(path).then(function () { return true; }, function () { delete LOADED[path]; return false; })); }
  function index() {
    if (SQ) return Promise.resolve(SQ);
    return SQP || (SQP = load('stats/shotq/index.js').then(function () { SQP = null; SQ = window.HS_SQ || null; return SQ; }));
  }
  function shots(pid) {
    pid = parseInt(pid, 10);
    if (SHOTS[pid]) return Promise.resolve(SHOTS[pid]);
    return load('stats/shotq/p/c' + ('0' + pid % 32).slice(-2) + '.js').then(function () { return SHOTS[pid] || null; });
  }

  var ST = { sc: 'rs', pm: 'make', tm: 'look', min: '250', bv: 'shoot' };
  var SCOPES = [['rs', 'Regular season'], ['all', 'With playoffs']];
  var KINDS = [[1, 'Catch and shoot'], [2, 'Pull-up'], [0, 'Drives, post, putbacks']];
  var CONT = ['Tight · 0–2 ft', 'Close · 2–4 ft', 'Open · 4–6 ft', 'Wide open · 6+ ft'];
  var ZN = ['Rim', 'Paint', 'Mid-range', 'Corner 3', 'Above-break 3'];
  var num = function (v) { return v != null && !isNaN(v); };
  var f1 = function (v) { return T.fx(v, 1); }, s1 = function (v) { return T.sg(v, 1); };
  function asof(S) { return '<span class="asof">2025-26 · ' + S.meta.games + ' tracked games</span>'; }
  function nm(S, id) { var n = T.pname(id); return n === String(id) && S.players[id] ? S.players[id].n : n; }
  function rankOf(list, v, desc) { var r = 1; list.forEach(function (x) { if (desc ? x > v : x < v) r++; }); return r; }
  function pool(S, sc, min) { return Object.keys(S.players).filter(function (id) { var a = S.players[id][sc]; return a && a.n >= min; }); }

  var CSS = [
    '.v-shotq .ctl { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin: 0 0 12px; }',
    '.v-shotq .sqg { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 20px; align-items: start; }',
    '.v-shotq .sqg2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: start; }',
    '@media (max-width: 1100px) { .v-shotq .sqg, .v-shotq .sqg2 { grid-template-columns: 1fr; } }',
    '.v-shotq .court { width: 100%; max-width: 560px; display: block; margin: 0 auto; }',
    '.v-shotq .court .q0 { fill: none; stroke-width: 1.1; }',
    '.v-shotq .court .sqc { stroke: var(--bg); stroke-width: .6; }',
    '.v-shotq .lgd { display: flex; flex-wrap: wrap; gap: 4px 14px; font: var(--t-meta)/1.4 var(--mono); color: var(--mu); margin-top: 8px; align-items: center; }',
    '.v-shotq .lgd .sw { display: inline-block; width: 64px; height: 7px; vertical-align: middle; margin: 0 6px; background: linear-gradient(90deg, var(--dn), var(--neu), var(--up)); }',
    '.v-shotq .lgd .sp { margin-left: auto; }',
    /* dumbbell rows: share bar (league tick) | FG dot vs xFG ring | difference */
    '.v-shotq .sqdb { display: grid; grid-template-columns: minmax(118px, 1.1fr) minmax(70px, .9fr) minmax(120px, 1.6fr) 52px; column-gap: 14px; align-items: center; font-size: var(--t-num); }',
    '.v-shotq .sqdb .qh { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); padding: 0 0 6px; border-bottom: 1px solid var(--ln); }',
    '.v-shotq .sqdb .qh.qr, .v-shotq .sqdb .qd { text-align: right; }',
    '.v-shotq .sqdb > .qc { padding: 7px 0; border-bottom: 1px solid var(--ln); min-height: 18px; }',
    '.v-shotq .sqdb .ql { color: var(--tx); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-shotq .sqdb .ql small { color: var(--mu); font: var(--t-meta) var(--mono); margin-left: 6px; }',
    '.v-shotq .qsh { position: relative; height: 10px; background: var(--track); }',
    '.v-shotq .qsh i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--bar); }',
    '.v-shotq .qsh u { position: absolute; top: -3px; bottom: -3px; width: 2px; margin-left: -1px; background: var(--tx); text-decoration: none; }',
    '.v-shotq .qsh em { position: absolute; left: calc(100% + 6px); top: -2px; font: normal var(--t-meta) var(--mono); color: var(--mu); }',
    '.v-shotq .qsh { margin-right: 34px; }',
    '.v-shotq .qdm { position: relative; height: 14px; }',
    '.v-shotq .qdm:before { content: ""; position: absolute; left: 0; right: 0; top: 6.5px; height: 1px; background: var(--ln2); }',
    '.v-shotq .qdm .qln { position: absolute; top: 5px; height: 4px; }',
    '.v-shotq .qdm .qx { position: absolute; top: 2px; width: 10px; height: 10px; margin-left: -5px; border: 1.5px solid var(--mu); border-radius: 50%; background: var(--pn); box-sizing: border-box; }',
    '.v-shotq .qdm .qf { position: absolute; top: 2px; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: var(--tx); }',
    '.v-shotq .qdm.qax { height: 14px; } .v-shotq .qdm.qax:before { display: none; }',
    '.v-shotq .qdm.qax span { position: absolute; transform: translateX(-50%); font: var(--t-lab) var(--mono); color: var(--mu); top: 0; }',
    '.v-shotq .sqdb .qd { font: 600 var(--t-num) var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-shotq .sqdb .qd.qlo { color: var(--mu); font-weight: 400; }',
    '.v-shotq .dbk { display: flex; gap: 16px; font: var(--t-meta) var(--mono); color: var(--mu); margin: 10px 0 0; align-items: center; flex-wrap: wrap; }',
    '.v-shotq .dbk i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; vertical-align: -1px; margin-right: 6px; box-sizing: border-box; }',
    '.v-shotq .dbk .kf { background: var(--tx); } .v-shotq .dbk .kx { border: 1.5px solid var(--mu); }',
    '.v-shotq .dbk .kt { width: 2px; height: 12px; border-radius: 0; background: var(--tx); }',
    '.v-shotq .sqdb .qc, .v-shotq .sqdb .qh { position: static; }',
    '.v-shotq .blk h3 { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--tx2); margin: 0 0 10px; }',
    /* interval cell (board) and the strip on the player tab */
    '.v-shotq .ci { position: relative; display: inline-block; width: 92px; height: 10px; vertical-align: middle; margin-right: 8px; }',
    '.v-shotq .ci:before { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: var(--ln2); }',
    '.v-shotq .ci i { position: absolute; top: 3px; height: 4px; background: var(--mu); opacity: .45; }',
    '.v-shotq .ci b { position: absolute; top: 1px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; }',
    '.v-shotq .cic { display: inline-flex; align-items: center; justify-content: flex-end; white-space: nowrap; }',
    '.v-shotq .bsw { margin-top: 4px; }',
    '.v-shotq .dbar { display: inline-flex; width: 130px; height: 10px; vertical-align: middle; gap: 1px; }',
    '.v-shotq .dbar i { display: block; height: 100%; } .v-shotq .dbar .a { background: var(--tx2); } .v-shotq .dbar .b { background: var(--am); } .v-shotq .dbar .c { background: var(--track); }',
    '.v-shotq .note { max-width: 78ch; }',
    '.v-shotq .meth p { margin: 0 0 8px; max-width: 78ch; color: var(--tx2); font-size: var(--t-body); line-height: 1.5; }',
    '.v-shotq .scw { min-height: 300px; }',
    '.v-shotq .hxsc { display: block; } .v-shotq .hxsc .gl { stroke: var(--ln); } .v-shotq .hxsc .rf { stroke: var(--mu); stroke-dasharray: 3 3; opacity: .55; }',
    '.v-shotq .hxsc .tk { font: 10px var(--mono); fill: var(--mu); } .v-shotq .hxsc .al { font: 600 9.5px var(--mono); letter-spacing: .12em; fill: var(--mu); } .v-shotq .hxsc .ml { font: 9.5px var(--mono); fill: var(--mu); }',
    '.v-shotq .hxsc .d0 { fill: var(--mu); opacity: .3; } .v-shotq .hxsc .d1 { fill: var(--tx2); opacity: .8; } .v-shotq .hxsc .d2 { fill: var(--am); stroke: var(--pn); stroke-width: 1.2; } .v-shotq .hxsc a:hover circle { fill: var(--am); opacity: 1; }',
    '.v-shotq .hxsc .lb { font: 500 10.5px var(--sans); fill: var(--tx); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; }',
    '.v-shotq .sqh { font: 600 var(--t-hl)/1.2 var(--sans); margin: 0 0 6px; color: var(--tx); }',
    '@media (max-width: 760px) { .v-shotq .sqdb { grid-template-columns: minmax(96px, 1fr) minmax(56px, .7fr) minmax(96px, 1.3fr) 44px; column-gap: 10px; } .v-shotq .td-hide, .v-shotq td[data-k="dif"], .v-shotq th[data-k="dif"] { display: none; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-shotq')) return; var s = document.createElement('style'); s.id = 'css-shotq'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- dumbbell rows: [{label, sub, n, m, xs, lg (league share 0-1)}], tot = attempts in the group ---------- */
  var DLO = 0.2, DHI = 0.8;
  function dpos(v) { return ((Math.max(DLO, Math.min(DHI, v)) - DLO) / (DHI - DLO) * 100).toFixed(1); }
  function dumbbell(rows, o) {
    o = o || {};
    var tot = rows.reduce(function (a, r) { return a + r.n; }, 0), who = o.def ? 'Opponents' : 'He', iv = o.def ? -1 : 1, smx = o.smax || 0.7;
    var s = '<div class="sqdb"><div class="qh">' + esc(o.title || '') + '</div><div class="qh">Share</div><div class="qh">FG% vs expected</div><div class="qh qr">Diff</div>';
    rows.forEach(function (r) {
      var sh = tot ? r.n / tot : 0, fg = r.n ? r.m / r.n : null, xf = r.n ? r.xs / r.n : null, d = fg == null ? null : fg - xf, few = r.n < (o.few || 40);
      var col = d == null || few ? 'var(--mu)' : UI.divColor(iv * d * Math.min(1, r.n / 120), 0.08);
      var lo = fg == null ? 0 : Math.min(fg, xf), hi = fg == null ? 0 : Math.max(fg, xf);
      var tip = r.label + ' · ' + r.n + ' FGA (' + T.pct(sh) + (num(r.lg) ? ', league ' + T.pct(r.lg) : '') + ') · ' + (o.def ? 'opponents ' : '') + (fg == null ? '' : T.pct(fg, 1) + ' FG vs ' + T.pct(xf, 1) + ' expected') + (few ? ' · small sample' : '');
      s += '<div class="qc ql" data-tip="' + esc(tip) + '">' + esc(r.label) + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div>' +
        '<div class="qc"><div class="qsh"><i style="width:' + Math.min(100, sh / smx * 100).toFixed(1) + '%"></i>' + (num(r.lg) ? '<u style="left:' + Math.min(100, r.lg / smx * 100).toFixed(1) + '%"></u>' : '') + '<em>' + Math.round(sh * 100) + '%</em></div></div>' +
        '<div class="qc"><div class="qdm" data-tip="' + esc(tip) + '">' + (fg == null ? '' : '<span class="qln" style="left:' + dpos(lo) + '%;width:' + (dpos(hi) - dpos(lo)).toFixed(1) + '%;background:' + col + '"></span><span class="qx" style="left:' + dpos(xf) + '%"></span><span class="qf" style="left:' + dpos(fg) + '%;background:' + (few ? 'var(--mu)' : 'var(--tx)') + '"></span>') + '</div></div>' +
        '<div class="qc qd' + (few ? ' qlo' : '') + '" style="' + (few || d == null ? '' : 'color:' + (Math.abs(iv * d * Math.min(1, r.n / 120)) < 0.01 ? 'var(--tx2)' : iv * d > 0 ? 'var(--up)' : 'var(--dn)')) + '">' + (d == null ? D : s1(d * 100)) + '</div>';
    });
    s += '<div></div><div></div><div class="qdm qax">' + [0.2, 0.35, 0.5, 0.65, 0.8].map(function (v) { return '<span style="left:' + dpos(v) + '%">' + Math.round(v * 100) + '</span>'; }).join('') + '</div><div></div></div>';
    return s;
  }
  function dbKey(few, team) {
    return '<div class="dbk"><span><i class="kf"></i>' + (team ? 'FG% (opponents’ on the defence side)' : 'FG%') + '</span><span><i class="kx"></i>expected FG% (xFG)</span><span><i class="kt"></i>league share</span><span>grey = under ' + (few || 40) + ' FGA; diff colour fades below 120</span></div>';
  }
  function kindRows(a, lg) { return KINDS.map(function (k) { var q = a.k[k[0]]; return { label: k[1], n: q[0], m: q[1], xs: q[2], lg: lg ? lg.k[k[0]][0] / lg.n : null }; }); }
  function contRows(a, lg) { return CONT.map(function (l, i) { var q = a.c[i]; return { label: l, n: q[0], m: q[1], xs: q[2], lg: lg ? lg.c[i][0] / lg.n : null }; }); }
  function zoneRows(a, lg) { return ZN.map(function (l, i) { var q = a.z[i]; return { label: l, n: q[0], m: q[1], xs: q[2], lg: lg ? lg.z[i][0] / lg.n : null }; }); }

  /* ---------- player hex map: mode make (FG − xFG), look (xFG − league FG% in the hex's zone), dots ---------- */
  function lgCell(S) {
    if (S._lgc) return S._lgc;
    var M = {}, c = S.meta.cell; S.lg.grid.forEach(function (g) { M[g[0] + ',' + g[1]] = g[4] / g[2]; });
    return (S._lgc = function (q) { var v = M[Math.floor((q[0] + 255) / c) + ',' + Math.floor((q[1] + 60) / c)]; return v == null ? S.meta.zfg.rs[q[4]] / 100 : v; });
  }
  function hexMap(sh, zfg, mode, lgc) {
    var R = 15, sq3 = Math.sqrt(3), CUT = 330, s = '', list = sh.filter(function (q) { return q[1] <= CUT && Math.abs(q[0]) <= 250; });
    if (mode === 'dots') {
      var rd = list.length > 1200 ? 2.4 : list.length > 500 ? 2.8 : 3.2;
      list.forEach(function (q) {
        var c = UI.divColor(q[3] / 100 - lgc(q), 0.15);
        s += q[2] ? '<circle cx="' + q[0] + '" cy="' + -q[1] + '" r="' + rd + '" style="fill:' + c + '"/>' : '<circle class="q0" cx="' + q[0] + '" cy="' + -q[1] + '" r="' + (rd * 0.85).toFixed(2) + '" style="stroke:' + c + '"/>';
      });
    } else {
      var bins = {};
      list.forEach(function (q) {
        var x = q[0], y = q[1], qf = (sq3 / 3 * x - y / 3) / R, rf = (2 / 3 * y) / R, sf = -qf - rf, a = Math.round(qf), b = Math.round(rf), c = Math.round(sf);
        var da = Math.abs(a - qf), dr = Math.abs(b - rf), dc = Math.abs(c - sf);
        if (da > dr && da > dc) a = -b - c; else if (dr > dc) b = -a - c;
        var k = a + ',' + b, h = bins[k] || (bins[k] = { q: a, r: b, n: 0, m: 0, x: 0, e: 0, z: [0, 0, 0, 0, 0] });
        h.n++; h.m += q[2]; h.x += q[3] / 100; h.e += lgc(q); h.z[q[4]]++;
      });
      var L = Object.keys(bins).map(function (k) { return bins[k]; }), ns = L.map(function (b) { return b.n; }).sort(function (a, b) { return a - b; }), nref = Math.max(3, ns[Math.floor(ns.length * 0.9)] || 1);
      L.sort(function (a, b) { return a.n - b.n; }).forEach(function (b) {
        var cx = R * sq3 * (b.q + b.r / 2), cy = R * 1.5 * b.r, zi = b.z.indexOf(Math.max.apply(null, b.z)), lz = zfg[zi] / 100, xf = b.x / b.n, fg = b.m / b.n;
        var d = mode === 'make' ? (b.m - b.x) / (b.n + 12) : (xf - b.e / b.n) * b.n / (b.n + 2), rad = R * Math.max(0.38, Math.min(1, 0.38 + 0.62 * Math.sqrt(b.n / nref))), pts = [];
        for (var i = 0; i < 6; i++) { var an = Math.PI / 180 * (60 * i + 30); pts.push((cx + rad * Math.cos(an)).toFixed(1) + ',' + (-cy + rad * Math.sin(an)).toFixed(1)); }
        s += '<polygon class="hx" points="' + pts.join(' ') + '" fill="' + UI.divColor(d, mode === 'make' ? 0.15 : 0.12) + '" data-tip="' + esc(b.m + '/' + b.n + ' · FG ' + T.pct(fg) + ' · expected ' + T.pct(xf) + (mode === 'look' ? ' · league expected from here ' + T.pct(b.e / b.n) : ' · ' + ZN[zi] + ' league FG ' + T.pct(lz))) + '"/>';
      });
    }
    return svgCourt(s, mode !== 'dots');
  }
  function svgCourt(inner, under) {
    var CUT = 330, cid = 'sq' + Math.random().toString(36).slice(2, 7);
    return '<svg class="court" viewBox="-253 ' + (-CUT - 3) + ' 506 ' + (CUT + 53.5) + '" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="' + cid + '"><rect x="-250" y="' + -CUT + '" width="500" height="' + (CUT + 47.5) + '"/></clipPath></defs>' +
      (under ? '<g clip-path="url(#' + cid + ')">' + inner + '</g>' + UI.courtLines().replace('class="cl"', 'class="cl" opacity=".7"') : UI.courtLines() + '<g clip-path="url(#' + cid + ')">' + inner + '</g>') + '</svg>';
  }
  /* team map from 3-ft grid cells [i, j, n, made, xFG sum]; look = xFG vs league from the same cell, make = FG − xFG */
  function gridMap(cells, lgc, mode, inv, cell) {
    var LG = {}; lgc.forEach(function (c) { LG[c[0] + ',' + c[1]] = c; });
    var ns = cells.map(function (c) { return c[2]; }).sort(function (a, b) { return a - b; }), nref = Math.max(5, ns[Math.floor(ns.length * 0.9)] || 1), s = '';
    cells.forEach(function (c) {
      var l = LG[c[0] + ',' + c[1]], x = -255 + c[0] * cell + cell / 2, y = -60 + c[1] * cell + cell / 2, n = c[2];
      if (!l || n < 2) return;
      var d = mode === 'make' ? (c[3] - c[4]) / (n + 15) : (c[4] / n - l[4] / l[2]) * n / (n + 15), sz = cell * Math.max(0.3, Math.min(0.94, 0.3 + 0.64 * Math.sqrt(n / nref)));
      s += '<rect class="sqc" x="' + (x - sz / 2).toFixed(1) + '" y="' + (-y - sz / 2).toFixed(1) + '" width="' + sz.toFixed(1) + '" height="' + sz.toFixed(1) + '" rx="1.5" fill="' + UI.divColor(inv * d, mode === 'make' ? 0.12 : 0.06) + '" data-tip="' + esc((inv < 0 ? 'Opponents ' : '') + c[3] + '/' + n + ' · FG ' + T.pct(c[3] / n) + ' · expected ' + T.pct(c[4] / n) + ' · league expected here ' + T.pct(l[4] / l[2])) + '"/>';
    });
    return svgCourt(s, true);
  }
  function mapLegend(mode, n, team, inv) {
    var t = mode === 'make' ? (inv ? 'opponents’ FG% minus expected, green = held below' : 'FG% minus expected FG%')
      : mode === 'look' ? (team ? (inv ? 'expected FG% allowed vs league from the same spot, green = tougher looks' : 'expected FG% vs league from the same spot') : 'expected FG% vs league from the same spot, green = easier look')
        : 'colour = expected FG% vs league from the same spot (green = easier look) · filled made · ring missed';
    return '<div class="lgd">' + (mode === 'dots' ? '<span>' + t + '</span>' : '<span>size = attempts</span><span>colour = ' + t + '<i class="sw"></i></span>') + '<span class="sp">' + n + ' FGA</span></div>';
  }

  /* ---------- player tab ---------- */
  function player(el, X) {
    css(); el.classList.add('v-shotq');
    el.innerHTML = UI.skel(420);
    Promise.all([index(), shots(X.id)]).then(function (r) {
      var S = r[0], sh = r[1];
      if (!T.active(el)) return;
      if (!S) { el.innerHTML = UI.empty('Shot quality is not in this build', 'stats/shotq/ is missing; run export_shotq.py.'); return; }
      var p = S.players[X.id], name = nm(S, X.id);
      if (!p || (!p.all && !p.d)) {
        el.innerHTML = UI.section({ label: 'Shot quality <i>· 2025-26 tracking</i>', meta: asof(S), body: UI.empty('No tracked shots', 'Tracking covers ' + T.day(S.meta.from) + ' to ' + T.day(S.meta.to) + ' 2026 (' + S.meta.games + ' games). ' + esc(name) + ' has no tracked attempts in that window.') });
        return;
      }
      el.innerHTML = '<div class="ctl">' + UI.seg('sqsc', ST.sc, SCOPES, 'Games') + '</div><div id="sqm"></div><div id="sqd"></div><div id="sqf"></div><div id="sqx"></div>';
      UI.onSeg(el, 'sqsc', function (v) { ST.sc = v; draw(); });
      var ms = [];
      X.stops.push(function () { ms.forEach(function (f) { f(); }); });
      function draw() {
        ms.splice(0).forEach(function (f) { try { f(); } catch (e) { } });
        var sc = ST.sc, a = p[sc], lg = S.lg[sc], zfg = S.meta.zfg[sc], keep = sc === 'rs' ? function (q) { return q[8] === 0; } : function () { return true; };
        var mine = (sh || []).filter(keep);
        if (!a) {
          el.querySelector('#sqm').innerHTML = UI.section({ label: 'Shot making', meta: asof(S), body: UI.empty('No ' + (sc === 'rs' ? 'regular-season ' : '') + 'tracked shots', 'Try With playoffs.') });
          el.querySelector('#sqd').innerHTML = ''; el.querySelector('#sqf').innerHTML = defSection(S, p, sc, name, X); defMount(S, p, sc, X, el, ms); return;
        }
        var P = pool(S, sc, 250), smoes = P.map(function (id) { return S.players[id][sc].smoe; }), difs = P.map(function (id) { return -S.players[id][sc].dif; });
        var q = a.n >= 250, rk = q ? rankOf(smoes, a.smoe, true) : null, rkd = q ? rankOf(difs, -a.dif, true) : null;
        var head = 'Shoots <b>' + T.fx(Math.abs(a.smoe), 1) + '</b> FG% points ' + (a.smoe >= 0 ? 'above' : 'below') + ' expected' + (rk ? ' ' + T.rank(rk) : '') + (a.lo <= 0 && a.hi >= 0 ? ', within noise' : '') + ', on ' + (-a.dif > 1 ? 'harder' : -a.dif < -1 ? 'easier' : 'typical') + ' looks.';
        var nums = UI.inums([
          { v: f1(a.fg) + '%', l: 'FG', tip: a.fgm + ' of ' + a.n + ' tracked attempts' },
          { v: f1(a.xfg) + '%', l: 'expected', tip: 'Expected FG%: how often a league-average shooter makes these exact shots (location, defender, touch, shot clock). League ' + f1(lg.xfg) + '%' },
          { v: s1(a.smoe), l: 'over expected', rank: rk, of: P.length, tone: a.lo > 0 ? 'up' : a.hi < 0 ? 'dn' : '', tip: 'Shot making, estimated: ' + s1(a.smoe) + ' (90% range ' + s1(a.lo) + ' to ' + s1(a.hi) + '). Raw ' + s1(a.raw) + ', pulled toward 0 by sample size.' + (rk ? ' Rank among ' + P.length + ' players with 250+ attempts.' : ' Under 250 attempts: unranked.') },
          { v: T.sg(a.poe, 0), l: 'points vs expected', tip: 'Points scored minus points an average shooter scores on the same shots (raw, not shrunk)' }
        ], { size: 'md' });
        var seg = UI.seg('sqpm', ST.pm, [['make', 'Making'], ['look', 'Look quality'], ['dots', 'Every shot']], 'Map');
        var swarm = '<div class="bsw" id="sqsw"></div><p class="note">Every dot is a player with 250+ tracked attempts; the bracket is ' + esc(name.split(' ').slice(-1)[0]) + '’s 90% range (' + s1(a.lo) + ' to ' + s1(a.hi) + ').</p>';
        el.querySelector('#sqm').innerHTML = UI.section({ label: 'Shot making <i>· 2025-26 tracking</i>', meta: asof(S), head: head,
          body: '<div class="sqg"><div>' + seg + '<div style="height:10px"></div>' + (mine.length ? hexMap(mine, zfg, ST.pm, lgCell(S)) + mapLegend(ST.pm, mine.length) : UI.empty('', 'No shots')) + '</div><div>' + nums + '<div style="height:18px"></div>' +
            UI.card({ title: 'Against the league', meta: 'FG% over expected, estimated', body: q ? swarm : '<p class="note">' + a.n + ' tracked attempts: too few to place among the 250+ group. Estimate ' + s1(a.smoe) + ' (90% range ' + s1(a.lo) + ' to ' + s1(a.hi) + ').</p>' }) + '</div></div>' });
        if (q) ms.push(UI.mount(el.querySelector('#sqsw'), function (w) {
          return UI.beeswarm({ values: P.map(function (id) { var b = S.players[id][sc]; return { v: b.smoe, id: id, label: nm(S, id), href: T.phref ? T.phref(id, 'quality') : null }; }), hi: X.id, marks: [{ v: a.lo, label: '90% low' }, { v: a.hi, label: '90% high' }], fmt: s1, w: w, min: Math.min(-8, a.lo - 1), max: Math.max(11, a.hi + 2.5) });
        }));
        UI.onSeg(el.querySelector('#sqm'), 'sqpm', function (v) { ST.pm = v; draw(); });
        var ht = (a.c[0][0] + a.c[1][0]) / a.n, lt = (lg.c[0][0] + lg.c[1][0]) / lg.n, dv = -a.dif;
        var dh = (dv > 1 ? 'Harder looks than most' : dv < -1 ? 'Easier looks than most' : 'Typical looks') + ': difficulty <b>' + s1(dv) + '</b>' + (rkd ? ' ' + T.rank(rkd) : '') + '; <b>' + T.pct(ht) + '</b> contested within 4 ft.'; void lt;
        el.querySelector('#sqd').innerHTML = UI.section({ label: 'Shot difficulty <i>· how he gets his shots</i>', meta: asof(S), head: dh,
          body: '<div class="sqg2"><div class="blk">' + dumbbell(kindRows(a, lg), { title: 'Shot type' }) + '</div><div class="blk">' + dumbbell(contRows(a, lg), { title: 'Closest defender', smax: 0.6 }) + '</div></div>' + dbKey(40) +
            '<div style="height:14px"></div>' + (UI.fold ? UI.fold({ label: 'By zone', id: 'sqpz', body: '<div class="blk">' + dumbbell(zoneRows(a, lg), { title: 'Zone', smax: 0.5 }) + '</div>' }) : '') +
            '<p class="note">Difficulty = the league FG% from the same zones minus his expected FG% (positive = harder than usual; 1st = hardest). Average defender ' + f1(a.def) + ' ft away, ' + f1(a.touch) + ' s holding the ball before the shot.</p>' });
        el.querySelector('#sqf').innerHTML = defSection(S, p, sc, name, X); defMount(S, p, sc, X, el, ms);
        el.querySelector('#sqx').innerHTML = method(S);
      }
      draw();
    }).catch(function (e) { el.innerHTML = UI.empty('Shot quality failed to load', esc(e.message)); });
  }
  function defSection(S, p, sc, name, X) {
    var d = p.d && p.d[sc];
    if (!d || d.n < 50) return '';
    var P = Object.keys(S.players).filter(function (id) { var q = S.players[id].d && S.players[id].d[sc]; return q && q.n >= 200; }), v = P.map(function (id) { return S.players[id].d[sc].smoe; });
    var rk = d.n >= 200 ? rankOf(v, d.smoe, false) : null;
    var head = 'Shooters he guards: <b>' + s1(d.smoe) + '</b> vs expected' + (rk ? ' ' + T.rank(rk) : '') + ' on ' + d.n + ' shots' + (d.lo <= 0 && d.hi >= 0 ? ', within noise.' : '.');
    return UI.section({ label: 'As the closest defender', meta: asof(S), head: head,
      body: '<div class="sqg"><div>' + UI.inums([{ v: f1(d.fg) + '%', l: 'opponents FG' }, { v: f1(d.xfg) + '%', l: 'expected', tip: 'What an average shooter makes on these shots, given the contest' }, { v: s1(d.smoe), l: 'vs expected', rank: rk, of: P.length, tone: d.hi < 0 ? 'up' : d.lo > 0 ? 'dn' : '', tip: '90% range ' + s1(d.lo) + ' to ' + s1(d.hi) + '; raw ' + s1(d.raw) + '. Rank among ' + P.length + ' players nearest on 200+ shots (1st = lowest).' }, { v: f1(d.def), l: 'ft away on average' }], { size: 'md' }) + '</div><div>' +
        (d.n >= 200 ? UI.card({ title: 'Against the league', meta: 'opponents vs expected, estimated', body: '<div class="bsw" id="sqdsw"></div>' }) : '') + '</div></div>' +
        '<p class="note">Mostly noise: half-season splits agree at only r ≈ 0.19 (true spread about ' + T.fx(S.meta.tau_def[sc], 1) + ' points). Dots: players nearest on 200+ shots; left is better.</p>' });
  }
  function defMount(S, p, sc, X, el, ms) {
    var d = p.d && p.d[sc], box = el.querySelector('#sqdsw');
    if (!d || !box) return;
    var P = Object.keys(S.players).filter(function (id) { var q = S.players[id].d && S.players[id].d[sc]; return q && q.n >= 200; });
    ms.push(UI.mount(box, function (w) {
      return UI.beeswarm({ values: P.map(function (id) { return { v: S.players[id].d[sc].smoe, id: id, label: nm(S, id), href: T.phref ? T.phref(id, 'quality') : null }; }), hi: X.id, marks: [{ v: d.lo, label: '90% low' }, { v: d.hi, label: '90% high' }], fmt: s1, w: w, min: Math.min(-6, d.lo - 1), max: Math.max(6, d.hi + 2) });
    }));
  }
  function method(S) {
    var m = S.meta;
    return UI.fold ? UI.fold({ label: 'How this is measured', id: 'sqmeth', cls: 'meth', body: '<div class="meth">' +
      '<p>Expected FG% comes from the league’s 5 Hz player tracking for ' + m.shots.toLocaleString('en-US') + ' shots in ' + m.games + ' games (' + T.day(m.from) + ' to ' + T.day(m.to) + ' 2026, playoffs included). The model sees where the shot was taken, how far and from which side the closest defender was and how fast he was closing, how many defenders were near, the shooter’s speed, how long he held the ball, catch-and-shoot or pull-up, the shot clock and the spacing of his teammates. It never sees who shot.</p>' +
      '<p>Each shot is scored by a model trained on other games only (five folds split by game). It predicts makes better than zone averages (log loss ' + m.model.ll + ' vs ' + m.model.ll_zone + ').</p>' +
      '<p>Over expected = FG% minus expected FG%, pulled toward zero by sample size (true spread among shooters about ' + T.fx(m.tau.all, 1) + ' points). Half-season splits agree at r ≈ 0.47, so treat a small gap as noise. Difficulty, the league FG% from the same zones minus the expected FG% of his shots, is far steadier (r ≈ 0.79).</p>' +
      '<p>Shot making did not improve the game simulator’s forecasts, so it is shown here only, not used in ratings or projections.</p></div>' }) : '';
  }

  /* ---------- team tab ---------- */
  function team(el, t, L, stops) {
    css(); el.classList.add('v-shotq');
    el.innerHTML = UI.skel(420);
    index().then(function (S) {
      if (!T.active(el)) return;
      if (!S || !S.teams[t.tri]) { el.innerHTML = UI.empty('Shot quality is not in this build', 'stats/shotq/ is missing; run export_shotq.py.'); return; }
      el.innerHTML = '<div class="ctl">' + UI.seg('sqsc', ST.sc, SCOPES, 'Games') + '</div><div id="sqt1"></div><div id="sqt2"></div><div id="sqt3"></div><div id="sqx"></div>';
      UI.onSeg(el, 'sqsc', function (v) { ST.sc = v; draw(); });
      var tstop = null;
      stops.push(function () { if (tstop) tstop(); });
      function draw() {
        if (tstop) { try { tstop(); } catch (e) { } tstop = null; }
        var sc = ST.sc, T3 = S.teams, me = T3[t.tri][sc], o = me.o, d = me.d, lg = S.lg[sc], tris = Object.keys(T3);
        var col = function (f) { return tris.map(function (k) { return f(T3[k][sc]); }); };
        var r = { ox: rankOf(col(function (x) { return x.o.ppx; }), o.ppx, true), om: rankOf(col(function (x) { return x.o.smoe; }), o.smoe, true), dx: rankOf(col(function (x) { return x.d.ppx; }), d.ppx, false), dm: rankOf(col(function (x) { return x.d.smoe; }), d.smoe, false) };
        var pp = function (v) { return T.fx(v * 100, 1); };
        var head = 'Its looks are worth <b>' + pp(o.ppx) + '</b> points per 100 shots ' + T.rank(r.ox) + '; it allows <b>' + pp(d.ppx) + '</b> ' + T.rank(r.dx) + '.';
        var seg = UI.seg('sqtm', ST.tm, [['look', 'Look quality'], ['make', 'Making']], 'Map');
        var card = function (side, a, rx, rm, inv) {
          return '<div>' + '<h3 class="sqh">' + (inv ? 'Defence · shots allowed' : 'Offence · own shots') + '</h3>' + UI.inums([
            { v: pp(a.ppx), l: 'expected pts / 100 shots', rank: rx, of: 30, tip: (inv ? 'Expected points per 100 opponent shots (lower = tougher shots allowed)' : 'Expected points per 100 shots (higher = better looks; counts threes as 3)') + '. League ' + pp(lg.ppx) + '. Expected FG% ' + f1(a.xfg) + '%' },
            { v: pp(a.pps), l: 'actual', tip: 'Points per 100 shots scored' + (inv ? ' by opponents' : '') + '; FG ' + f1(a.fg) + '%' },
            { v: s1(a.smoe), l: inv ? 'opp. over expected' : 'over expected', rank: rm, of: 30, tone: inv ? (a.hi < 0 ? 'up' : a.lo > 0 ? 'dn' : '') : (a.lo > 0 ? 'up' : a.hi < 0 ? 'dn' : ''), tip: '90% range ' + s1(a.lo) + ' to ' + s1(a.hi) + ' on ' + a.n + ' shots' }
          ], { size: 'md' }) + '<div style="height:8px"></div>' + gridMap(me.grid ? me.grid[side] : T3[t.tri].grid[side], S.lg.grid, ST.tm, inv ? -1 : 1, S.meta.cell) + mapLegend(ST.tm, a.n, true, inv) + '</div>';
        };
        el.querySelector('#sqt1').innerHTML = UI.section({ label: 'Shot quality <i>· 2025-26 tracking</i>', meta: asof(S), head: head,
          body: seg + '<div style="height:12px"></div><div class="sqg2">' + card('o', o, r.ox, r.om) + card('d', d, r.dx, r.dm, true) + '</div>' + (sc !== 'rs' ? '<p class="note">Maps use regular-season shots.</p>' : '') });
        UI.onSeg(el.querySelector('#sqt1'), 'sqtm', function (v) { ST.tm = v; draw(); });
        var ot = o.c[3][0] / o.n, dt = d.c[3][0] / d.n;
        el.querySelector('#sqt2').innerHTML = UI.section({ label: 'Shot diet <i>· own and allowed</i>', meta: asof(S), head: '<b>' + T.pct(ot) + '</b> of its shots are wide open (league ' + T.pct(lg.c[3][0] / lg.n) + '); it allows <b>' + T.pct(dt) + '</b>.',
          body: '<div class="sqg2"><div class="blk"><h3>Offence</h3>' + dumbbell(kindRows(o, lg), { title: 'Shot type', few: 80 }) + '<div style="height:16px"></div>' + dumbbell(contRows(o, lg), { title: 'Closest defender', smax: 0.6, few: 80 }) + '</div>' +
            '<div class="blk"><h3>Defence</h3>' + dumbbell(kindRows(d, lg), { title: 'Shot type', def: 1, few: 80 }) + '<div style="height:16px"></div>' + dumbbell(contRows(d, lg), { title: 'Closest defender', smax: 0.6, def: 1, few: 80 }) + '</div></div>' + dbKey(80, true) +
            (UI.fold ? '<div style="height:12px"></div>' + UI.fold({ label: 'By zone', id: 'sqtz', body: '<div class="sqg2"><div class="blk">' + dumbbell(zoneRows(o, lg), { title: 'Offence', smax: 0.5, few: 80 }) + '</div><div class="blk">' + dumbbell(zoneRows(d, lg), { title: 'Defence', smax: 0.5, def: 1, few: 80 }) + '</div></div>' }) : '') });
        el.querySelector('#sqt3').innerHTML = UI.section({ label: 'League <i>· looks created vs looks allowed</i>', meta: asof(S), head: teamHead(S, sc, t.tri), body: '<div class="scw" id="sqsc"></div><p class="note">Right = better looks for its own shooters; up = tougher looks for opponents. Expected points per 100 shots against the league average (threes count 3).</p>' });
        tstop = UI.mount(el.querySelector('#sqsc'), function (w) { return teamScatter(S, sc, t.tri, w); });
        el.querySelector('#sqx').innerHTML = method(S);
      }
      draw();
    }).catch(function (e) { el.innerHTML = UI.empty('Shot quality failed to load', esc(e.message)); });
  }
  function teamHead(S, sc, tri) {
    var best = Object.keys(S.teams).map(function (k) { var x = S.teams[k][sc]; return { k: k, v: 100 * (x.o.ppx - x.d.ppx) }; }).sort(function (a, b) { return b.v - a.v; });
    var i = best.findIndex(function (b) { return b.k === tri; });
    return 'Net looks <b>' + s1(best[i].v) + '</b> points per 100 shots ' + T.rank(i + 1) + '; best: <b>' + esc(T.TM[best[0].k] ? T.TM[best[0].k].city + ' ' + T.TM[best[0].k].name : best[0].k) + '</b> (' + s1(best[0].v) + ').';
  }
  function teamScatter(S, sc, tri, w) {
    var lg = S.lg[sc].ppx, pts = Object.keys(S.teams).map(function (k) {
      var x = S.teams[k][sc];
      return { x: 100 * (x.o.ppx - lg), y: 100 * (lg - x.d.ppx), label: k, href: T.href('team', [k, 'quality']), hi: k === tri, tip: '<b>' + esc(k) + '</b><br>Own shots worth ' + T.fx(100 * x.o.ppx, 1) + ' expected pts / 100 · allowed ' + T.fx(100 * x.d.ppx, 1) };
    });
    if (!HX.scatter) return '';
    HX.F = HX.F || {}; HX.F.sq_x = HX.F.sq_x || { d: 1 }; HX.F.sq_y = HX.F.sq_y || { d: 1 };
    return HX.scatter({ pts: pts, xk: 'sq_x', yk: 'sq_y', xl: 'BETTER LOOKS CREATED', yl: 'TOUGHER LOOKS ALLOWED', w: w, h: Math.round(Math.max(280, Math.min(420, w * 0.5))), labels: 30 });
  }

  /* ---------- league board (Players › Shot making) ---------- */
  function ci(a, dom, inv) {
    var X = function (v) { return ((Math.max(-dom, Math.min(dom, v)) + dom) / (2 * dom) * 100).toFixed(1); }, g = inv ? -1 : 1;
    var col = a.lo * g > 0 ? 'var(--up)' : a.hi * g < 0 ? 'var(--dn)' : 'var(--tx2)';
    return '<span class="cic" data-tip="' + esc('Estimate ' + s1(a.smoe) + ' · 90% range ' + s1(a.lo) + ' to ' + s1(a.hi) + ' · raw ' + s1(a.raw)) + '"><span class="ci"><i style="left:' + X(a.lo) + '%;width:' + (X(a.hi) - X(a.lo)).toFixed(1) + '%"></i><b style="left:' + X(a.smoe) + '%;background:' + col + '"></b></span>' + s1(a.smoe) + '</span>';
  }
  function dietBar(r) {
    var o = 100 - r.cs - r.pu;
    return '<span class="dbar" data-tip="' + esc('Catch and shoot ' + Math.round(r.cs) + '% · pull-up ' + Math.round(r.pu) + '% · drives, post, putbacks ' + Math.round(o) + '%') + '"><i class="a" style="width:' + r.cs.toFixed(1) + '%"></i><i class="b" style="width:' + r.pu.toFixed(1) + '%"></i><i class="c" style="width:' + o.toFixed(1) + '%"></i></span>';
  }
  function board(el, stops) {
    css(); el.classList.add('v-shotq');
    if (/[?&]sq=def\b/.test(location.search) || /sq=def/.test(location.hash)) ST.bv = 'def';
    el.innerHTML = UI.skel(480);
    index().then(function (S) {
      if (!T.active(el)) return;
      if (!S) { el.innerHTML = UI.empty('Shot quality is not in this build', 'stats/shotq/ is missing; run export_shotq.py.'); return; }
      el.innerHTML = '<div class="ctl">' + UI.seg('sqbv', ST.bv, [['shoot', 'Shooters'], ['def', 'Defenders']], 'Board') + UI.seg('sqsc', ST.sc, SCOPES, 'Games') + UI.seg('sqmin', ST.min, [['100', '100+'], ['250', '250+'], ['500', '500+']], 'Minimum attempts') + '</div><div id="sqb1"></div><div id="sqb2"></div><div id="sqx"></div>';
      UI.onSeg(el, 'sqbv', function (v) { ST.bv = v; draw(); });
      UI.onSeg(el, 'sqsc', function (v) { ST.sc = v; draw(); });
      UI.onSeg(el, 'sqmin', function (v) { ST.min = v; draw(); });
      var stop = null;
      stops.push(function () { if (stop) stop(); });
      function draw() {
        if (stop) { try { stop(); } catch (e) { } stop = null; }
        var sc = ST.sc, min = +ST.min, lg = S.lg[sc];
        if (ST.bv === 'def') return drawDef(sc, min);
        var rows = pool(S, sc, min).map(function (id) {
          var p = S.players[id], a = p[sc], dd = p.d && p.d[sc];
          return { id: +id, n: nm(S, id), t: p.t, fga: a.n, fg: a.fg, xfg: a.xfg, a: a, smoe: a.smoe, poe: 100 * a.poe / a.n, poet: a.poe, dif: -a.dif, cs: 100 * a.k[1][0] / a.n, pu: 100 * a.k[2][0] / a.n, op: 100 * (a.c[2][0] + a.c[3][0]) / a.n, dft: a.def, dm: dd && dd.n >= 100 ? dd.smoe : null };
        });
        var top = rows.slice().sort(function (a, b) { return b.smoe - a.smoe; }), hard = rows.slice().sort(function (a, b) { return b.dif - a.dif; });
        var head = top.length ? '<b>' + esc(top[0].n) + '</b> leads (' + s1(top[0].smoe) + ' FG% points); <b>' + esc(hard[0].n) + '</b> takes the hardest shots (' + s1(hard[0].dif) + ').' : 'No players at this minimum.';
        el.querySelector('#sqb1').innerHTML = UI.section({ label: 'Shot making over expected <i>· 2025-26 tracking</i>', meta: asof(S), head: head, body: '<div class="scw" id="sqbs"></div><p class="note">Right = harder shots than the league takes from the same zones; up = makes more than those shots should. ' + rows.length + ' players with ' + min + '+ tracked attempts.</p>' });
        stop = UI.mount(el.querySelector('#sqbs'), function (w) {
          if (!HX.scatter) return '';
          HX.F = HX.F || {}; HX.F.sq_x = HX.F.sq_x || { d: 1 }; HX.F.sq_y = HX.F.sq_y || { d: 1 };
          return HX.scatter({ pts: rows.map(function (r) { return { x: r.dif, y: r.smoe, label: r.n, href: T.phref ? T.phref(r.id, 'quality') : null, tip: '<b>' + esc(r.n) + '</b> · ' + esc(r.t || '') + '<br>' + s1(r.smoe) + ' over expected · difficulty ' + s1(r.dif) + ' · ' + r.fga + ' FGA' }; }), xk: 'sq_x', yk: 'sq_y', xl: 'HARDER SHOTS', yl: 'MAKING OVER EXPECTED', w: w });
        });
        el.querySelector('#sqb2').innerHTML = UI.section({ label: 'Board', meta: asof(S), body: UI.table({ id: 'sqbt', rows: rows, sort: 'smoe', dense: true, limit: 60,
          href: function (r) { return T.phref ? T.phref(r.id, 'quality') : null; },
          cols: [
            { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return UI.face({ id: r.id, n: r.n, t: r.t }, 22, { logo: false }) + ' ' + T.plink(r.id, r.n, 'quality'); } },
            { k: 't', l: 'Team', fmt: function (v) { return v ? T.tlink(v) : D; }, tip: 'Team he took most of these shots for (2025-26)' },
            { k: 'fga', l: 'FGA', num: 1, d: 0, g: 'Shots' },
            { k: 'fg', l: 'FG%', num: 1, d: 1, g: 'Shots' },
            { k: 'xfg', l: 'xFG%', num: 1, d: 1, g: 'Shots', tip: 'Expected FG%: what an average shooter makes on these shots' },
            { k: 'smoe', l: 'Over expected', num: 1, g: 'Making', w: 150, fmt: function (v, r) { return ci(r.a, 10); }, tip: 'FG% minus expected, pulled toward 0 by sample size; bar = 90% range' },
            { k: 'poe', l: 'Pts / 100', num: 1, d: 1, g: 'Making', heat: { mid: 0, max: 28 }, fmt: function (v) { return s1(v); }, ctip: function (v, r) { return s1(r.poet) + ' points in all on ' + r.fga + ' shots'; }, tip: 'Points scored minus expected points, per 100 shots (raw)' },
            { k: 'dif', l: 'Difficulty', num: 1, d: 1, g: 'Diet', fmt: function (v) { return s1(v); }, tip: 'Expected FG% below the league FG% from the same zones (positive = harder shots)' },
            { k: 'pu', l: 'C&S · pull-up · other', g: 'Diet', w: 150, fmt: function (v, r) { return dietBar(r); }, tip: 'Shot type shares: catch and shoot, pull-up, drives / post / putbacks (sorts by pull-up share)' },
            { k: 'op', l: 'Open', num: 1, d: 0, g: 'Diet', fmt: function (v) { return Math.round(v) + '%'; }, tip: 'Share with the closest defender 4+ ft away' },
            { k: 'dm', l: 'As defender', num: 1, d: 1, g: 'Defence', cls: function () { return 'mu'; }, fmt: function (v) { return v == null ? D : s1(v); }, tip: 'Opponents’ FG% minus expected when he is the closest defender (100+ shots; lower is better; mostly noise)' }
          ] }) + '<p class="note">Diet bar: light = catch and shoot, amber = pull-up, dark = drives, post and putbacks.</p>' });
      }
      function drawDef(sc, min) {
        var rows = Object.keys(S.players).filter(function (id) { var d = S.players[id].d && S.players[id].d[sc]; return d && d.n >= min; }).map(function (id) {
          var p = S.players[id], d = p.d[sc]; return { id: +id, n: nm(S, id), t: p.t, sh: d.n, fg: d.fg, xfg: d.xfg, a: d, smoe: d.smoe, dft: d.def, gap: d.fg - d.xfg };
        });
        var best = rows.slice().sort(function (a, b) { return a.smoe - b.smoe; }), tough = rows.slice().sort(function (a, b) { return a.xfg - b.xfg; });
        var head = best.length ? '<b>' + esc(best[0].n) + '</b> holds shooters furthest below expected (' + s1(best[0].smoe) + '); <b>' + esc(tough[0].n) + '</b> forces the toughest looks (' + f1(tough[0].xfg) + '%).' : 'No players at this minimum.';
        el.querySelector('#sqb1').innerHTML = UI.section({ label: 'Closest defender <i>· 2025-26 tracking</i>', meta: asof(S), head: head, body: '<div class="scw" id="sqbs"></div><p class="note">Right = tougher shots allowed (lower expected FG%); up = shooters fall further below expected. Defender effects are small and noisy: half-season splits agree at only r ≈ 0.19.</p>' });
        stop = UI.mount(el.querySelector('#sqbs'), function (w) {
          if (!HX.scatter) return '';
          HX.F = HX.F || {}; HX.F.sq_x = HX.F.sq_x || { d: 1 }; HX.F.sq_y = HX.F.sq_y || { d: 1 };
          return HX.scatter({ pts: rows.map(function (r) { return { x: S.lg[sc].xfg - r.xfg, y: -r.smoe, label: r.n, href: T.phref ? T.phref(r.id, 'quality') : null, tip: '<b>' + esc(r.n) + '</b><br>' + r.sh + ' shots · opp ' + f1(r.fg) + '% vs ' + f1(r.xfg) + '% expected · estimate ' + s1(r.smoe) }; }), xk: 'sq_x', yk: 'sq_y', xl: 'TOUGHER LOOKS ALLOWED', yl: 'SHOOTERS BELOW EXPECTED', w: w });
        });
        el.querySelector('#sqb2').innerHTML = UI.section({ label: 'Board', meta: asof(S), body: UI.table({ id: 'sqbd', rows: rows, sort: 'smoe', asc: true, dense: true, limit: 60,
          href: function (r) { return T.phref ? T.phref(r.id, 'quality') : null; },
          cols: [
            { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return UI.face({ id: r.id, n: r.n, t: r.t }, 22, { logo: false }) + ' ' + T.plink(r.id, r.n, 'quality'); } },
            { k: 't', l: 'Team', fmt: function (v) { return v ? T.tlink(v) : D; } },
            { k: 'sh', l: 'Shots', num: 1, d: 0, tip: 'Shots where he was the closest defender' },
            { k: 'dft', l: 'Distance', num: 1, d: 1, fmt: function (v) { return f1(v) + ' ft'; }, tip: 'Average distance to the shooter at release' },
            { k: 'fg', l: 'Opp FG%', num: 1, d: 1 },
            { k: 'xfg', l: 'Opp xFG%', num: 1, d: 1, heat: { mid: S.lg[sc].xfg, inv: true }, tip: 'Expected FG% of the shots he contested (lower = tougher looks)' },
            { k: 'smoe', l: 'Vs expected', num: 1, w: 150, fmt: function (v, r) { return ci(r.a, 8, true); }, tip: 'Opponents’ FG% minus expected, pulled toward 0 by sample size (lower is better); bar = 90% range' }
          ] }) });
      }
      draw();
      el.querySelector('#sqx').innerHTML = method(S);
    }).catch(function (e) { el.innerHTML = UI.empty('Shot quality failed to load', esc(e.message)); });
    return function () { };
  }

  function markTab(root, id) {
    if (!SQ) return;
    var p = SQ.players[id];
    if (p && (p.all || p.d)) return;
    var a = root.querySelector('.ptabs a[data-tab="quality"]');
    if (a && !a.getAttribute('aria-current')) { a.classList.add('off'); a.setAttribute('aria-disabled', 'true'); a.setAttribute('tabindex', '-1'); a.setAttribute('title', 'No tracked shots (tracking covers 2025-26)'); }
  }

  HX.sq = { player: player, team: team, board: board, markTab: markTab, index: index, shots: shots };
})();
