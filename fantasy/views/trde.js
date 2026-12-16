/* TRDE — Trade analyzer (VIEWS-E; HT3 shell, 6 Dec). Route #/TRDE/<give pids,>/<get pids,>[/W<i>][/REF]  (an empty side is 0).
   The verdict leads: rest-of-season value both ways (ESPN pts and 9-cat z, games left × availability) and a fairness band
   from the draw bank; then the deal itself (editable); then the shift in your weekly category win profile against a
   league-average opponent (T.simWeek). No player data lives in this file. */
(function () {
  'use strict';
  var D = T.DASH;

  function css() {
    if (document.getElementById('css-TRDE')) return;
    var s = document.createElement('style'); s.id = 'css-TRDE';
    s.textContent = [
      '.v-TRDE .tr-ctl { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }',
      '.v-TRDE .tr-btn { font: 600 var(--t-lab)/24px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--tx2); border: 1px solid var(--ctl); border-radius: 2px; padding: 0 10px; background: none; cursor: pointer; }',
      '.v-TRDE .tr-btn:hover { color: var(--amt); border-color: var(--amln); }',
      '.v-TRDE .tr-ex { margin: -8px 0 22px; }',
      /* verdict */
      '.v-TRDE .tr-v { display: grid; grid-template-columns: minmax(0,1fr) minmax(300px,.42fr); gap: 32px; align-items: start; }',
      '.v-TRDE .tr-fig { margin: 0 0 14px; display: grid; gap: 0; }',
      '.v-TRDE .tr-fig > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 6px 0; border-bottom: 1px solid var(--ln); }',
      '.v-TRDE .tr-fig dt { font: var(--t-body) var(--sans); color: var(--mu); }',
      '.v-TRDE .tr-fig dd { margin: 0; font: 600 15px var(--mono); font-variant-numeric: tabular-nums; color: var(--tx); white-space: nowrap; }',
      '.v-TRDE .tr-fig.row { display: flex; flex-wrap: wrap; gap: 6px 36px; margin: 0 0 16px; }',
      '.v-TRDE .tr-fig.row > div { border: 0; padding: 0; justify-content: flex-start; gap: 10px; }',
      '.v-TRDE .tr-why { font: var(--t-body)/1.55 var(--sans); color: var(--tx2); margin: 0 0 10px; }',
      '.v-TRDE .tr-band svg { display: block; overflow: visible; }',
      '.v-TRDE .tr-band .tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-TRDE .tr-band .ax { font: 600 10px var(--mono); fill: var(--mu); letter-spacing: .06em; }',
      '.v-TRDE .tr-band .ml { font: 600 10px var(--mono); fill: var(--tx2); }',
      '.v-TRDE .tr-band .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-TRDE .tr-band rect.b:hover { opacity: 1 !important; }',
      /* the deal */
      '.v-TRDE .tr-sides { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 32px; }',
      '.v-TRDE .tr-sh { display: flex; align-items: baseline; gap: 10px; margin: 0 0 4px; }',
      '.v-TRDE .tr-sh h3 { margin: 0; font: 600 var(--t-hl)/1.2 var(--sans); letter-spacing: -.01em; }',
      '.v-TRDE table.grid td.nm { white-space: nowrap; max-width: 250px; overflow: hidden; text-overflow: ellipsis; }',
      '.v-TRDE .tr-nm { display: inline-flex; align-items: center; gap: 7px; font-weight: 600; }',
      '.v-TRDE .tr-x { color: var(--mu); font: 14px/1 var(--mono); width: 20px; height: 20px; background: none; border: 0; cursor: pointer; border-radius: 2px; }',
      '.v-TRDE .tr-x:hover { color: var(--dn); background: var(--pn2); }',
      '.v-TRDE tr.tot td { border-top: 1px solid var(--ln2); font-weight: 600; }',
      '.v-TRDE .tr-add { position: relative; padding: 10px 0 0; }',
      '.v-TRDE .tr-add .in { width: 100%; height: 28px; }',
      '.v-TRDE .tr-res { position: absolute; left: 0; right: 0; top: 42px; z-index: 6; background: var(--pn2); border: 1px solid var(--ln2); border-radius: 3px; box-shadow: 0 10px 28px rgba(0,0,0,.28); max-height: 280px; overflow: auto; }',
      '.v-TRDE .tr-res button { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; width: 100%; text-align: left; padding: 6px 10px; font: 12px var(--mono); color: var(--tx); background: none; border: 0; cursor: pointer; }',
      '.v-TRDE .tr-res button:hover, .v-TRDE .tr-res button.on { background: var(--am2); }',
      '.v-TRDE .tr-res .fp { color: var(--tx2); }',
      /* category table: dumbbells */
      '.v-TRDE .dmb { position: relative; display: block; height: 16px; min-width: 120px; }',
      '.v-TRDE .dmb::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; border-top: 1px solid var(--ln); }',
      '.v-TRDE .dmb s { position: absolute; top: 2px; bottom: 2px; width: 0; border-left: 1px solid var(--ln2); }',
      '.v-TRDE .dmb em { position: absolute; top: 50%; height: 2px; margin-top: -1px; background: var(--mu); opacity: .55; }',
      '.v-TRDE .dmb i, .v-TRDE .dmb b { position: absolute; top: 50%; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; }',
      '.v-TRDE .dmb i { border: 1.5px solid var(--mu); background: var(--bg); }',
      '.v-TRDE .dmb b { background: var(--am); box-shadow: 0 0 0 2px var(--bg); }',
      '.v-TRDE .tr-key { display: flex; gap: 16px; flex-wrap: wrap; font: var(--t-meta) var(--mono); color: var(--mu); margin: 0 0 8px; }',
      '.v-TRDE .tr-key i, .v-TRDE .tr-key b { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }',
      '.v-TRDE .tr-key i { border: 1.5px solid var(--mu); } .v-TRDE .tr-key b { background: var(--am); }',
      '.v-TRDE .ut th[data-k=zd], .v-TRDE .ut th[data-k=wd] { width: 26%; }',
      '@container pane (max-width: 900px) {',
      '  .v-TRDE .tr-v, .v-TRDE .tr-sides { grid-template-columns: minmax(0,1fr); gap: 16px; }',
      '  .v-TRDE .tr-v .tr-fig, .v-TRDE .tr-why { max-width: 520px; }',
      '  .v-TRDE .hid-n, .v-TRDE td[data-k=z0], .v-TRDE th[data-k=z0], .v-TRDE td[data-k=z1], .v-TRDE th[data-k=z1], .v-TRDE td[data-k=w0], .v-TRDE th[data-k=w0] { display: none; }',
      '  .v-TRDE .ut tr.tgrp { display: none; }',
      '  .v-TRDE .dmb { min-width: 70px; }',
      '}',
      '@media (max-width: 1240px) { .v-TRDE .tr-v { grid-template-columns: minmax(0,1fr) 270px; gap: 24px; } }'
    ].join('\n');
    document.head.appendChild(s);
  }
  function alive(el) { return el && document.body.contains(el); }
  function gauss(r) { var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function ld(msg) { return '<div class="ld"><i></i><i></i><i></i><span>' + msg + '</span></div>'; }
  function ids(s) { var seen = {}; return String(s || '').split(',').map(Number).filter(function (x) { if (!x || !T.P[x] || seen[x]) return false; seen[x] = 1; return true; }); }
  function ros(p) { var r = p.ros || { g: 0, eg: 0 }; return { g: r.g, eg: r.eg, fp: p.fp * r.eg, z: p.z9 * r.eg }; }
  function sum(list, f) { return list.reduce(function (s, id) { return s + f(T.P[id]); }, 0); }
  function sgn(v, n, eps) { return '<span class="' + T.cls(v, eps == null ? 1e-9 : eps) + '">' + T.sg(v, n) + '</span>'; }
  function pc(v) { return (v * 100).toFixed(0) + '%'; }
  /* a calm figure list: label (sans, muted) then value (mono), one item per line in a column or wrapped in a row */
  function figs(items, row) { return '<dl class="tr-fig' + (row ? ' row' : '') + '">' + items.map(function (x) { return '<div' + (x.tip ? ' data-tip="' + T.esc(x.tip) + '"' : '') + '><dt>' + x.l + '</dt><dd>' + x.v + '</dd></div>'; }).join('') + '</dl>'; }
  function names(a) { return UI.list(a.map(function (id) { return T.esc(T.pname(id)); })); }

  /* my roster = side A of the MTCH view's localStorage `ft.mtch` = {a: [pid…], b: [pid…], w, mode, src} (read-only).
     src 'preset' means MTCH filled demo rosters itself; that is not the user's roster, so it is ignored. */
  function readRoster() {
    var o, out = [], seen = {};
    try { o = JSON.parse(localStorage.getItem('ft.mtch') || 'null'); } catch (e) { return []; }
    if (!o || !Array.isArray(o.a) || o.src === 'preset') return [];
    o.a.forEach(function (x) { var id = +x; if (id && T.P[id] && !seen[id]) { seen[id] = 1; out.push(id); } });
    return out;
  }

  /* ---------- rest-of-season distribution of (get − give) ESPN points, from the draw bank ---------- */
  function rosTotals(pids, n, seed) {
    var rnd = T.rng(seed), td = T.today(), last = T.W[T.W.length - 1].e;
    return Promise.all(pids.map(function (id) { return T.draws(id).catch(function () { return null; }); })).then(function (ds) {
      var out = {};
      pids.forEach(function (id, k) {
        var p = T.P[id], d = ds[k], arr = new Float32Array(n), r = ros(p), win = T.pgames(p, { from: td, to: last }), pps = win.map(function (x) { return x.pp == null ? 1 : x.pp; });
        var sp = pps.reduce(function (s, v) { return s + v; }, 0), rest = Math.max(0, r.g - win.length), ar = rest ? Math.min(1, Math.max(0, (r.eg - sp) / rest)) : 0;
        var se = (p.fpsd || 0) / Math.sqrt(p.g10 || 10), fps = null, i, j, w, G, tot, dl;
        if (d) { fps = new Float32Array(d.n); for (j = 0; j < d.n; j++) fps[j] = T.score({ pts: d.pts[j], reb: d.reb[j], ast: d.ast[j], fg3: d.fg3[j], stl: d.stl[j], blk: d.blk[j], tov: d.tov[j], fgm: d.fgm[j], fga: d.fga[j], ftm: d.ftm[j], fta: d.fta[j] }); }
        for (i = 0; i < n; i++) {
          G = 0; for (w = 0; w < pps.length; w++) if (rnd() < pps[w]) G++; for (w = 0; w < rest; w++) if (rnd() < ar) G++;
          dl = se * gauss(rnd); tot = 0;
          if (fps) { for (w = 0; w < G; w++) tot += fps[(rnd() * d.n) | 0]; } else tot = G * p.fp + Math.sqrt(G) * (p.fpsd || 0) * gauss(rnd);
          arr[i] = tot + G * dl;
        }
        out[id] = { arr: arr, approx: !d };
      });
      return out;
    });
  }

  /* ---------- team construction for the weekly sim ---------- */
  function ranked() { return T.rank(T.POOL, { basis: 'espn' }); }
  function pickRanks(R, count, lo, hi, used) {
    var out = [], i, t, j;
    for (i = 0; i < count; i++) {
      t = count > 1 ? Math.round(lo + (hi - lo) * i / (count - 1)) : lo;
      for (j = t - 1; j < R.length; j++) { var id = R[j].p.id; if (!used[id]) { used[id] = 1; out.push(id); break; } }
    }
    return out;
  }
  function buildTeams(give, get, roster) {
    var R = ranked(), used = {}, base, N, opp;
    give.concat(get).forEach(function (id) { used[id] = 1; });
    if (roster) { base = roster.slice(); give.forEach(function (id) { if (base.indexOf(id) < 0) base.push(id); }); base.forEach(function (id) { used[id] = 1; }); N = base.length; }
    else { N = Math.max(13, give.length + 5); }
    var oN = Math.max(8, Math.min(16, N));
    opp = pickRanks(R, oN, 40, 160, used);
    if (!roster) { base = pickRanks(R, N - give.length, 45, 155, used).concat(give); }
    var gets = get.filter(function (id) { return base.indexOf(id) < 0; });
    var after = base.filter(function (id) { return give.indexOf(id) < 0; }).concat(gets), dropped = [], added = [], x;
    while (after.length > N) {
      var cand = after.filter(function (id) { return gets.indexOf(id) < 0; }); if (!cand.length) cand = after.slice();
      cand.sort(function (a, b) { return ros(T.P[a]).fp - ros(T.P[b]).fp; }); x = cand[0]; after.splice(after.indexOf(x), 1); dropped.push(x);
    }
    var ix = 179;
    while (after.length < N && ix < R.length) { x = R[ix++].p.id; if (!used[x] && after.indexOf(x) < 0) { used[x] = 1; after.push(x); added.push(x); } }
    return { before: base, after: after, opp: opp, dropped: dropped, added: added, N: N, oN: oN };
  }
  function teamZ(list) {
    var o = {}; T.CATS9.forEach(function (c) { o[c.k] = 0; });
    list.forEach(function (id) { var p = T.P[id], f = p.ros && p.ros.g ? p.ros.eg / p.ros.g : 0; T.CATS9.forEach(function (c) { o[c.k] += (p.z[c.k] || 0) * f; }); });
    return o;
  }

  /* ---------- fairness band: histogram of the ROS gap with labelled axes (answers "how often do I come out ahead?") ---------- */
  function bandSvg(arr, q, w) {
    var h = 220, ml = 40, mr = 12, mt = 26, mb = 40, nb = 44, lo = q.p01, hi = q.p99, st = (hi - lo) / nb || 1, hist = [], i, mx = 0, n = arr.length;
    for (i = 0; i < nb; i++) hist.push(0);
    for (i = 0; i < n; i++) { var b = Math.floor((arr[i] - lo) / st); if (b < 0) b = 0; if (b >= nb) b = nb - 1; hist[b]++; }
    hist.forEach(function (v) { if (v > mx) mx = v; });
    var pw = w - ml - mr, H = h - mt - mb, ymax = mx / n * 1.06, yt = UI.ticks(0, ymax, 3).filter(function (t) { return t <= ymax * 1.02; });
    var X = function (v) { return ml + Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * pw; }, Y = function (sh) { return mt + H - sh / ymax * H; };
    var s = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Distribution of the rest-of-season ESPN points gap, get minus give">';
    yt.forEach(function (t) { s += '<line class="gl" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '"/><text class="tk" x="' + (ml - 6) + '" y="' + (Y(t) + 3).toFixed(1) + '" text-anchor="end">' + (t * 100).toFixed(t * 100 < 1 && t ? 1 : 0) + '%</text>'; });
    for (i = 0; i < nb; i++) {
      var x0 = lo + i * st, x1 = x0 + st, sh = hist[i] / n, mid = (x0 + x1) / 2, inb = mid >= q.p10 && mid <= q.p90, y = Y(sh);
      s += '<rect class="b" x="' + (X(x0) + 1).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(1, X(x1) - X(x0) - 2).toFixed(1) + '" height="' + Math.max(0, mt + H - y).toFixed(1) + '" rx="1" fill="' + (mid >= 0 ? 'var(--up)' : 'var(--dn)') + '" opacity="' + (inb ? 0.78 : 0.3) + '" data-tip="' + T.esc(T.sg(x0, 0) + ' to ' + T.sg(x1, 0) + ' pts: ' + (sh * 100).toFixed(1) + '% of draws' + (mid >= 0 ? ' (you ahead)' : ' (you behind)')) + '"/>';
    }
    s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + (mt + H) + '" y2="' + (mt + H) + '" stroke="var(--ln2)"/>';
    UI.ticks(lo, hi, Math.max(4, Math.floor(pw / 110))).forEach(function (t) { s += '<text class="tk" x="' + X(t).toFixed(1) + '" y="' + (mt + H + 14) + '" text-anchor="middle">' + T.sg(t, 0) + '</text>'; });
    if (lo < 0 && hi > 0) s += '<line x1="' + X(0).toFixed(1) + '" x2="' + X(0).toFixed(1) + '" y1="' + (mt - 4) + '" y2="' + (mt + H) + '" stroke="var(--tx2)"/><text class="ml" x="' + (X(0) + 5).toFixed(1) + '" y="' + (mt - 8) + '">even</text>';
    var xm = X(q.p50);
    s += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="' + (mt - 4) + '" y2="' + (mt + H) + '" stroke="var(--tx)" stroke-width="1.5"/><text class="ml" x="' + (xm + (q.p50 >= 0 ? 5 : -5)).toFixed(1) + '" y="' + (mt - 10) + '" text-anchor="' + (q.p50 >= 0 ? 'start' : 'end') + '">median ' + T.sg(q.p50, 0) + '</text>';
    s += '<text class="ax" x="' + (ml + pw / 2) + '" y="' + (h - 4) + '" text-anchor="middle">REST-OF-SEASON ESPN POINTS, GET MINUS GIVE · SHADED = 10–90% BAND (' + T.sg(q.p10, 0) + ' TO ' + T.sg(q.p90, 0) + ')</text>';
    s += '<text class="ax" transform="translate(10 ' + (mt + H / 2) + ') rotate(-90)" text-anchor="middle">SHARE OF DRAWS</text>';
    return s + '</svg>';
  }

  function verdict(pa) {
    if (pa >= 0.8) return { t: 'Favours you', c: 'up' };
    if (pa >= 0.6) return { t: 'Leans your way', c: 'up' };
    if (pa > 0.4) return { t: 'Fair, inside the noise', c: '' };
    if (pa > 0.2) return { t: 'Leans their way', c: 'dn' };
    return { t: 'Favours them', c: 'dn' };
  }

  /* a before → after dumbbell on a fixed scale [lo, hi] (hollow = before, filled accent = after) */
  function dumb(a, b, lo, hi, marks, tip) {
    var P = function (v) { return (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * 100; }, pa = P(a), pb = P(b);
    return '<span class="dmb" data-tip="' + T.esc(tip) + '">' + (marks || []).map(function (m) { return '<s style="left:' + P(m).toFixed(1) + '%"></s>'; }).join('') +
      '<em style="left:' + Math.min(pa, pb).toFixed(1) + '%;width:' + Math.abs(pb - pa).toFixed(1) + '%"></em><i style="left:' + pa.toFixed(1) + '%"></i><b style="left:' + pb.toFixed(1) + '%"></b></span>';
  }

  T.view('TRDE', {
    name: 'Trade', desc: 'Rest-of-season value, category profile shift, fairness band',
    render: function (root, args, ctx) {
      css();
      var give = ids(args[0]), get = ids(args[1]).filter(function (id) { return give.indexOf(id) < 0; });
      var example = !give.length && !get.length && !args.length;
      if (example) {   // first visit: a 2-for-2 around the top-30 line, healthy players only
        var ok = T.POOL.filter(function (p) { var st = T.status(p); return !st || st.s === 'PRB' || st.s === 'DTD'; });
        give = [ok[20].id, ok[39].id]; get = [ok[27].id, ok[31].id];
      }
      var cw = Math.max(0, T.week()), wk = cw, useRef = false, left = (Date.parse(T.W[cw].e + 'T12:00:00Z') - Date.parse(T.today() + 'T12:00:00Z')) / 864e5;
      if (left < 3 && T.W[cw + 1]) wk = cw + 1;
      var dflt = wk;   // a week with 2 or fewer days left is too thin to say anything: open on the next one
      args.slice(2).forEach(function (a) { var u = String(a).toUpperCase(), m = /^W(\d)$/.exec(u); if (m && T.W[+m[1]]) wk = +m[1]; else if (u === 'REF') useRef = true; });
      var mine = readRoster(), hasRoster = mine.length >= 5, rosterOn = hasRoster && !useRef;
      var hrefOf = function (g, t, extra) { return T.href('TRDE', [g.length ? g.join(',') : '0', t.length ? t.join(',') : '0'].concat(extra || [])); };
      function extras() { var e = []; if (wk !== dflt) e.push('W' + wk); if (useRef) e.push('REF'); return e; }
      function nav(g, t) { ctx.go(hrefOf(g, t, extras())); }
      function rec() { if (!example) ctx.replace(hrefOf(give, get, extras())); }
      var stops = [];
      var simThru = T.day(T.meta.sim_thru);

      /* ---------- the deal: two editable sides ---------- */
      function side(key, list) {
        var rows = list.map(function (id) {
          var p = T.P[id], r = ros(p);
          return '<tr><td style="width:24px;padding-right:0"><button type="button" class="tr-x" data-rm="' + key + ':' + id + '" aria-label="Remove ' + T.esc(p.n) + '" data-tip="Remove">×</button></td>' +
            '<td class="nm"><a class="tr-nm" href="#/PLYR/' + id + '">' + T.logo(p.t, '', '') + T.esc(p.n) + '</a> <span class="mu mono sm">' + T.esc(p.pos) + '</span> ' + T.stag(p) + '</td>' +
            '<td class="n">' + T.fx(p.fp, 1) + '</td><td class="n hid-n">' + T.fx(r.eg, 0) + '<span class="mu">/' + r.g + '</span></td><td class="n b">' + T.fx(r.fp, 0) + '</td><td class="n hid-n">' + T.sg(p.z9, 1) + '</td><td class="n">' + T.sg(r.z, 0) + '</td></tr>';
        }).join('') || '<tr><td colspan="7" class="mu sm" style="height:44px;text-align:center">No players yet. Add one below.</td></tr>';
        var tot = list.length ? '<tr class="tot"><td></td><td>' + list.length + ' player' + (list.length > 1 ? 's' : '') + '</td><td class="n">' + T.fx(sum(list, function (p) { return p.fp; }), 1) + '</td><td class="n hid-n">' + T.fx(sum(list, function (p) { return ros(p).eg; }), 0) + '<span class="mu">/' + sum(list, function (p) { return ros(p).g; }) + '</span></td><td class="n">' + T.fx(sum(list, function (p) { return ros(p).fp; }), 0) + '</td><td class="n hid-n">' + T.sg(sum(list, function (p) { return p.z9; }), 1) + '</td><td class="n">' + T.sg(sum(list, function (p) { return ros(p).z; }), 0) + '</td></tr>' : '';
        return '<div><div class="tr-sh"><h3>' + (key === 'give' ? 'You give' : 'You get') + '</h3></div>' +
          '<table class="grid dense"><thead><tr><th></th><th>Player</th><th class="n" data-tip="ESPN points per game played, projection">FP/G</th><th class="n hid-n" data-tip="Games left this season: expected games he plays (team games × his availability) / team games scheduled. The total row sums both over the players.">G left <span class="mu" style="text-transform:none;letter-spacing:0;font-weight:400">exp / sched</span></th><th class="n" data-tip="FP/G × expected games left">ROS FP</th><th class="n hid-n" data-tip="9-cat z sum per game">z/G</th><th class="n" data-tip="z/G × expected games left">ROS z</th></tr></thead><tbody>' + rows + tot + '</tbody></table>' +
          '<div class="tr-add"><input class="in" data-in="' + key + '" placeholder="Add to the ' + key + ' side: name, initials, team…" aria-label="Add a player to the ' + key + ' side" autocomplete="off" spellcheck="false"><div class="tr-res" hidden></div></div></div>';
      }
      function dealHead() {
        if (!give.length || !get.length) return 'Add players to both sides to value the deal.';
        var dg = sum(get, function (p) { return p.fp; }) - sum(give, function (p) { return p.fp; }), dr = sum(get, function (p) { return ros(p).fp; }) - sum(give, function (p) { return ros(p).fp; });
        return 'You get ' + sgn(dg, 1, 0.05) + ' FP/G now and ' + sgn(dr, 0, 0.5) + ' ROS FP once games left and availability count.';
      }

      var ctl = '<span class="tr-ctl"><button class="tr-btn" data-swap type="button">Swap sides</button>' +
        (hasRoster ? UI.seg('ros', rosterOn ? 'mtch' : 'ref', [['mtch', 'My roster (Matchup)'], ['ref', 'Reference team']], 'Team for the weekly sim') : '<span class="mu mono sm" data-tip="No roster saved by Matchup yet (localStorage ft.mtch). The weekly sim uses a reference roster of fillers.">No Matchup roster saved</span>') + '</span>';
      root.innerHTML = T.page({
        crumbs: ['Trade'], title: 'Trade',
        sub: '<span>Rest-of-season value, fairness band and category shift</span>' + T.asof('proj') + T.asof('draws') + T.asof('inj'),
        right: ctl
      }) +
        (example ? '<p class="honest tr-ex"><b>Example:</b> a 2-for-2 between healthy players ranked 21–40 in ESPN points. Edit either side under The deal, or type <b>TRDE give / get</b> in search.</p>' : '') +
        '<div data-p="verdict"></div>' +
        UI.section({ label: 'The deal <i>· per game and rest of season</i>', meta: T.asof('proj'), head: dealHead(), body: '<div class="tr-sides">' + side('give', give) + side('get', get) + '</div>' }) +
        '<div data-p="cats"></div>';

      /* ---------- events ---------- */
      function results(inp) {
        var q = inp.value.trim(), box = inp.nextElementSibling, taken = give.concat(get);
        if (!q) { box.hidden = true; box.innerHTML = ''; return; }
        var hits = T.findPlayers(q, { skip: taken, team: true });
        box.innerHTML = hits.map(function (p, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-add="' + inp.dataset.in + ':' + p.id + '"><span>' + T.logo(p.t, '', '') + ' ' + T.esc(p.n) + '</span><span class="mu">' + T.esc(p.pos) + ' ' + p.t + '</span><span class="fp">' + T.fx(p.fp, 1) + '</span></button>'; }).join('') || '<div class="mu sm" style="padding:10px">No match</div>';
        box.hidden = false;
      }
      function add(spec) { var a = spec.split(':'), id = +a[1]; if (a[0] === 'give') nav(give.concat([id]), get); else nav(give, get.concat([id])); }
      function onInput(e) { if (e.target.matches && e.target.matches('input[data-in]')) results(e.target); }
      function onKey(e) {
        var inp = e.target; if (!inp.matches || !inp.matches('input[data-in]')) return;
        var box = inp.nextElementSibling, bs = Array.prototype.slice.call(box.querySelectorAll('button')), cur = bs.findIndex(function (b) { return b.classList.contains('on'); });
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!bs.length) return; bs.forEach(function (b) { b.classList.remove('on'); }); bs[(cur + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].classList.add('on'); }
        else if (e.key === 'Enter') { e.preventDefault(); var b = bs[Math.max(0, cur)]; if (b) add(b.dataset.add); }
        else if (e.key === 'Escape') { inp.value = ''; box.hidden = true; }
      }
      function onClick(e) {
        var t = e.target, b;
        if ((b = t.closest('[data-add]'))) { e.preventDefault(); add(b.dataset.add); return; }
        if ((b = t.closest('[data-rm]'))) { var a = b.dataset.rm.split(':'), id = +a[1]; e.preventDefault(); if (a[0] === 'give') nav(give.filter(function (x) { return x !== id; }), get); else nav(give, get.filter(function (x) { return x !== id; })); return; }
        if (t.closest('[data-swap]')) { nav(get, give); return; }
        if ((b = t.closest('[data-seg=ros] button'))) { useRef = b.dataset.v === 'ref'; ctx.go(hrefOf(give, get, extras())); return; }
        if ((b = t.closest('[data-seg=wk] button'))) { wk = +b.dataset.v; rec(); catPanel(); return; }
        if (!t.closest('.tr-add')) root.querySelectorAll('.tr-res').forEach(function (r) { r.hidden = true; });
      }
      root.addEventListener('input', onInput); root.addEventListener('keydown', onKey); root.addEventListener('click', onClick);

      /* ---------- verdict ---------- */
      var vEl = root.querySelector('[data-p=verdict]'), cEl = root.querySelector('[data-p=cats]');
      var vMeta = T.asof('proj') + ' ' + T.asof('draws');
      function vSec(head, body) { return UI.section({ label: 'Verdict <i>· rest of season</i>', meta: vMeta, head: head, body: body }); }
      function verdictPanel() {
        if (!give.length || !get.length) {
          vEl.innerHTML = vSec(!give.length && !get.length ? 'Add players to both sides to see the deal.' : 'Add at least one player to the ' + (give.length ? 'get' : 'give') + ' side.', UI.empty('No verdict yet', 'The fairness band needs a player on each side.'));
          cEl.innerHTML = '';
          return;
        }
        var key = give.join() + '|' + get.join();
        vEl.innerHTML = vSec('Sampling the draw bank…', ld('4,000 rest-of-season draws per player'));
        rosTotals(give.concat(get), 4000, 5).then(function (R) {
          if (!alive(root) || key !== give.join() + '|' + get.join()) return;
          var n = 4000, diff = new Float32Array(n), i, approx = false;
          give.forEach(function (id) { if (R[id].approx) approx = true; for (i = 0; i < n; i++) diff[i] -= R[id].arr[i]; });
          get.forEach(function (id) { if (R[id].approx) approx = true; for (i = 0; i < n; i++) diff[i] += R[id].arr[i]; });
          var q = T.quant(diff, [0.01, 0.1, 0.5, 0.9, 0.99]), Q = { p01: q[0], p10: q[1], p50: q[2], p90: q[3], p99: q[4] }, ahead = 0;
          if (Q.p01 > 0) Q.p01 = 0; if (Q.p99 < 0) Q.p99 = 0;
          for (i = 0; i < n; i++) if (diff[i] > 0) ahead++;
          var pa = ahead / n, zgap = sum(get, function (p) { return ros(p).z; }) - sum(give, function (p) { return ros(p).z; }), pg = sum(get, function (p) { return p.fp; }) - sum(give, function (p) { return p.fp; });
          var V = verdict(pa), agree = (zgap > 0) === (Q.p50 > 0) || Math.abs(zgap) < 1;
          var head = '<b class="' + V.c + '">' + V.t + '</b>: median gap ' + T.sg(Q.p50, 0) + ' ROS pts; you come out ahead in ' + T.pct(pa) + ' of draws.';
          var nums = figs([
            { l: 'Median gap, ROS ESPN pts', v: sgn(Q.p50, 0), tip: 'Median of get minus give, rest-of-season ESPN points over ' + n.toLocaleString() + ' draws' },
            { l: '10–90% band', v: T.sg(Q.p10, 0) + ' to ' + T.sg(Q.p90, 0), tip: '80% of draws land inside this gap' },
            { l: 'P(you come out ahead)', v: T.pct(pa), tip: 'Share of draws where the get side scores more' },
            { l: 'Per-game gap, FP/G', v: sgn(pg, 1, 0.05) },
            { l: '9-cat ROS z gap', v: sgn(zgap, 1, 0.05) }
          ]);
          var gz = sum(give, function (p) { return p.z9; }), tz = sum(get, function (p) { return p.z9; });
          var lop = Math.abs(tz - gz) >= 1.5 && pa > 0.4 && pa < 0.6;   // ESPN points call it even, 9-cat does not
          var why = '<p class="tr-why">' + (lop ? '<b>In 9-cat it is not close:</b> you ' + (tz < gz ? 'give' : 'get') + ' Σz/G ' + T.sg(Math.max(gz, tz), 1) + ' for ' + T.sg(Math.min(gz, tz), 1) + ' (rest-of-season z gap ' + T.sg(zgap, 1) + '), so in a category league the deal ' + (tz < gz ? 'costs' : 'favours') + ' you even though ESPN points call it even.' : agree ? 'The 9-cat rest-of-season z gap (' + T.sg(zgap, 1) + ') points the same way as ESPN points.' : 'The 9-cat rest-of-season z gap (' + T.sg(zgap, 1) + ') points the other way: the two scoring systems disagree, so the answer depends on your league.') +
            ' Projection from latest sim run (through ' + simThru + '), not a forecast.' + (approx ? ' <b>Some players have no draw bank and use independent normals from their mean and SD.</b>' : '') + '</p>';
          var method = UI.fold({
            label: 'How the band is made', id: 'trde-band-method',
            body: '<p class="honest">For each of ' + n.toLocaleString() + ' draws, every player plays each remaining team game with his availability (feed or Desk P(plays) inside the window, the season-long rate beyond it) and takes a random line from his sim draw bank; each player also gets a shift in his scoring level drawn from the standard error of his last-10-game sim mean (SD ÷ √games). Players are independent, so teammates swapped across the deal are not correlated. It does not model injuries beyond the availability chain, role changes, or the rest of the season being played differently from the last 10 sim games. Verdict bands: P(ahead) ≥ 80% favours you, 60–80% leans your way, 40–60% is fair, and the mirror below.</p>'
          });
          vEl.innerHTML = vSec(head, '<div class="tr-v"><div class="tr-band" data-band></div><div>' + nums + why + '</div></div>' + method);
          stops.push(UI.mount(vEl.querySelector('[data-band]'), function (w) { return bandSvg(diff, Q, w); }));
          catPanel();
        }).catch(function (e) { if (alive(root)) vEl.innerHTML = vSec('The draw bank did not load.', UI.empty('Draw bank unavailable', T.esc(e.message))); });
      }

      /* ---------- category shift: ROS z profile + weekly win profile before / after ---------- */
      var simCache = {};
      function catPanel() {
        if (!give.length || !get.length) return;
        var tm = buildTeams(give, get, rosterOn ? mine : null), key = [give.join(), get.join(), rosterOn, wk].join('|');
        var weeks = []; for (var wi = Math.max(0, T.week()); wi < T.W.length; wi++) weeks.push([String(wi), wi === cw ? 'This week' + (left < 3 ? ' (' + Math.max(0, Math.round(left) + 1) + 'd left)' : '') : 'Wk of ' + T.weekLabel(wi).split(' – ')[0]]);
        var seg = UI.seg('wk', String(wk), weeks, 'Fantasy week');
        var meta = T.asof('proj') + ' ' + T.asof('draws') + (T.W[wk] ? ' ' + T.cupMeta(T.range({ week: wk }).from, T.W[wk].e) : ''), label = 'Category shift <i>· weekly odds vs a league-average team</i>';
        cEl.innerHTML = UI.section({ label: label, meta: meta, right: seg, head: 'Simulating ' + T.weekLabel(wk) + ' before and after the deal…', body: ld('3,000 weeks per side') });
        var p0 = simCache[key + 'a'] || (simCache[key + 'a'] = T.simWeek(tm.before, tm.opp, { week: wk, n: 3000, seed: 21 }));
        var p1 = simCache[key + 'b'] || (simCache[key + 'b'] = T.simWeek(tm.after, tm.opp, { week: wk, n: 3000, seed: 21 }));
        Promise.all([p0, p1]).then(function (r) {
          if (!alive(root) || key !== [give.join(), get.join(), rosterOn, wk].join('|')) return;
          var A = r[0], B = r[1], z0 = teamZ(tm.before), z1 = teamZ(tm.after), zmax = 0.001;
          T.CATS9.forEach(function (c) { zmax = Math.max(zmax, Math.abs(z0[c.k]), Math.abs(z1[c.k])); });
          zmax = Math.ceil(zmax * 1.05);
          function wp(S, k) { var c = S.cats.filter(function (x) { return x.k === k; })[0]; return c ? c.pa + c.pt / 2 : null; }
          var mc = 1.28 * Math.sqrt(2 * 0.25 / 3000) * 100;
          var rows = T.CATS9.map(function (c, i) { var a = wp(A, c.k), b = wp(B, c.k); return { i: i, cat: c.l, z0: z0[c.k], z1: z1[c.k], dz: z1[c.k] - z0[c.k], w0: a, w1: b, dw: (b - a) * 100 }; });
          var best = rows.slice().sort(function (x, y) { return y.dw - x.dw; }), up = best[0], dn = best[best.length - 1];
          var w0 = A.pwin + A.ptie / 2, w1 = B.pwin + B.ptie / 2, dpw = (w1 - w0) * 100;
          var head = 'Win the week ' + pc(w0) + ' → ' + pc(w1) + ' (' + sgn(dpw, 0, mc) + ' pp); ' +
            (up.dw > mc ? T.esc(up.cat) + ' gains most (' + T.sg(up.dw, 0) + ' pp)' : 'no category gains beyond noise') + ', ' +
            (dn.dw < -mc ? T.esc(dn.cat) + ' loses most (' + T.sg(dn.dw, 0) + ' pp).' : 'none loses beyond noise.');
          var nums = figs([
            { l: 'Win the week', v: pc(w0) + ' → <span class="' + T.cls(dpw, mc) + '">' + pc(w1) + '</span>' },
            { l: 'Expected cats won (of 9)', v: A.score.a.toFixed(2) + ' → <span class="' + T.cls(B.score.a - A.score.a, 0.1) + '">' + B.score.a.toFixed(2) + '</span>' },
            { l: 'P(more ESPN pts)', v: pc(A.pts.pa) + ' → <span class="' + T.cls(B.pts.pa - A.pts.pa, 0.02) + '">' + pc(B.pts.pa) + '</span>' },
            { l: 'Your player-games', v: A.gp.a.toFixed(1) + ' → ' + B.gp.a.toFixed(1), tip: 'Expected games played by your roster in the week' }
          ], true);
          var key2 = '<div class="tr-key"><span><i></i>Before the deal</span><span><b></b>After the deal</span><span>Δ pp in colour only beyond Monte Carlo noise (±' + mc.toFixed(1) + ' pp, 80%)</span></div>';
          var table = UI.table({
            cols: [
              { k: 'i', l: 'Cat', fmt: function (v, r) { return '<span class="lab" style="color:var(--tx2)">' + T.esc(r.cat) + '</span>'; } },
              { k: 'z0', l: 'Before', num: true, g: 'ROS z profile (expected-games weighted)', fmt: function (v) { return '<span class="mu">' + T.sg(v, 1) + '</span>'; } },
              { k: 'z1', l: 'After', num: true, g: 'ROS z profile (expected-games weighted)', fmt: function (v) { return T.sg(v, 1); } },
              { k: 'zd', l: T.MINUS + T.fx(zmax, 0) + ' · 0 · +' + T.fx(zmax, 0), nosort: true, g: 'ROS z profile (expected-games weighted)', get: function (r) { return r.dz; }, fmt: function (v, r) { return dumb(r.z0, r.z1, -zmax, zmax, [0], r.cat + ' ROS z ' + T.sg(r.z0, 1) + ' → ' + T.sg(r.z1, 1)); } },
              { k: 'dz', l: 'Δ z', num: true, g: 'ROS z profile (expected-games weighted)', fmt: function (v) { return sgn(v, 1, 0.05); } },
              { k: 'w0', l: 'Before', num: true, g: 'P(win category) this week', fmt: function (v) { return '<span class="mu">' + pc(v) + '</span>'; } },
              { k: 'w1', l: 'After', num: true, g: 'P(win category) this week', fmt: function (v) { return pc(v); } },
              { k: 'wd', l: '0 · 50 · 100%', nosort: true, g: 'P(win category) this week', get: function (r) { return r.dw; }, fmt: function (v, r) { return dumb(r.w0, r.w1, 0, 1, [0.5], r.cat + ' P(win) ' + pc(r.w0) + ' → ' + pc(r.w1)); } },
              { k: 'dw', l: 'Δ pp', num: true, g: 'P(win category) this week', fmt: function (v) { return sgn(v, 1, mc); } }
            ],
            rows: rows, sort: 'i', asc: true, dense: true
          });
          var nm = function (a) { return names(a); };
          var note = (rosterOn ? 'Your team = your Matchup side-A roster (' + tm.N + ' players)' + (give.some(function (id) { return mine.indexOf(id) < 0; }) ? ' plus the players you give, who were not on it' : '') + '. ' : 'No Matchup roster in use, so your team = the players you give plus ' + (tm.N - give.length) + ' filler players spread over ranks 45 to 155 of Rankings (ESPN pts). ') +
            'The opponent is a league-average team: ' + tm.oN + ' players at evenly spaced ranks 40 to 160 of Rankings. "After" = your team minus the give side plus the get side' + (tm.dropped.length ? ', dropping the lowest ROS-value player' + (tm.dropped.length > 1 ? 's' : '') + ' (' + nm(tm.dropped) + ') to keep ' + tm.N + ' on the roster' : '') + (tm.added.length ? ', adding replacement-level free agents (rank ~180: ' + nm(tm.added) + ') to keep ' + tm.N : '') + '. Every rostered player counts (no lineup slots or start/sit). Sims: 3,000 per side, same seed, ' + T.weekLabel(wk) + ', games from today. ' +
            '<b>Monte Carlo noise:</b> a before/after change under about ±' + mc.toFixed(1) + ' pp (80%) is noise. ROS z: each roster\'s summed per-game 9-cat z times the share of remaining games he is expected to play. Ties count half. Projection from latest sim run (through ' + simThru + '); the teams are made of current rosters, not future moves.';
          cEl.innerHTML = UI.section({ label: label, meta: meta, right: seg, head: head, body: nums + key2 + table + UI.fold({ label: 'Who the teams are and how the week is simulated', id: 'trde-cat-method', body: '<p class="honest">' + note + '</p>' }) });
        }).catch(function (e) { if (alive(root)) cEl.innerHTML = UI.section({ label: label, meta: meta, right: seg, head: 'The weekly simulation failed.', body: UI.empty('Simulation failed', T.esc(e.message)) }); });
      }

      verdictPanel();
      return function () { stops.forEach(function (f) { f(); }); root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); };
    }
  });
})();
