/* STND — Standings: conference boards like a market board. League / East / West, sortable, seed heat strips, cut lines. */
(function () {
  'use strict';
  var CSS = [
    '.v-STND table.st td { height: 30px; padding-top: 2px; padding-bottom: 2px; }',
    '.v-STND table.st a.tm { vertical-align: middle; align-items: center; }',
    '.v-STND table.st .lg.md { width: 20px; height: 20px; vertical-align: middle; }',
    '.v-STND table.st td.rk { color: var(--mu); font: 11px var(--mono); width: 34px; }',
    '.v-STND table.st td.rk.top { color: var(--tx); }',
    '.v-STND table.st a.tm { gap: 8px; }',
    '.v-STND table.st a.tm b { font-weight: 600; letter-spacing: .02em; }',
    '.v-STND table.st .nm { font: 400 12px var(--sans); color: var(--tx2); margin-left: 3px; letter-spacing: 0; }',
    '.v-STND table.st a.tm:hover .nm { color: var(--am); }',
    '.v-STND table.st .cf { font: 600 9px var(--mono); color: var(--dim); margin-left: 6px; letter-spacing: .06em; }',
    '.v-STND table.st td.wl { font: 12px var(--mono); color: var(--tx); }',
    '.v-STND table.st td.wl .pc { color: var(--mu); font-size: 10.5px; margin-left: 6px; }',
    '.v-STND table.st td.net { font-weight: 600; color: var(--tx); }',
    '.v-STND table.st td.od { color: var(--tx2); }',
    '.v-STND table.st td.od .r { color: var(--dim); font-size: 9.5px; margin-left: 4px; display: inline-block; min-width: 22px; text-align: left; }',
    '.v-STND table.st td.ch7 { font-size: 11.5px; }',
    '.v-STND table.st td.pw { font-weight: 600; color: var(--am); }',
    '.v-STND table.st td.l10 { font: 11px var(--mono); color: var(--tx2); }',
    '.v-STND table.st td.l10 .sk { margin-left: 6px; font-weight: 600; }',
    '.v-STND table.st th.sx { padding-left: 14px; }',
    '.v-STND table.st td.sx { padding-left: 14px; }',
    '.v-STND .seedx { display: inline-flex; gap: 1px; vertical-align: middle; }',
    '.v-STND .seedx i { display: block; width: 9px; height: 15px; background: var(--ln); }',
    '.v-STND .seedx i.g { margin-left: 3px; }',
    '.v-STND .seedx i:hover { outline: 1px solid var(--tx); outline-offset: 0; }',
    '.v-STND .sxh { display: inline-flex; gap: 1px; font: 500 8.5px var(--mono); color: var(--dim); letter-spacing: 0; }',
    '.v-STND .sxh span { width: 9px; text-align: center; }',
    '.v-STND .sxh span.g { margin-left: 3px; }',
    '.v-STND tr.cut td { height: 15px; padding: 0 8px; border-bottom: 0; border-top: 1px dashed var(--amln); background: transparent; font: 600 8.5px/15px var(--mono); letter-spacing: .14em; color: #ffa62b99; text-transform: uppercase; }',
    '.v-STND tr.cut:hover { background: transparent !important; }',
    '.v-STND .lgd { display: flex; gap: 16px; align-items: center; font: 10.5px var(--mono); color: var(--mu); padding: 8px 10px; border-top: 1px solid var(--ln); flex-wrap: wrap; }',
    '.v-STND .lgd .seedx i { height: 9px; width: 9px; }',
    '.v-STND .lay { display: grid; grid-template-columns: minmax(0, 1fr) 372px; gap: 10px; align-items: start; }',
    '@media (max-width: 1420px) { .v-STND .lay { grid-template-columns: 1fr; } .v-STND .rail { display: none; } }',
    '.v-STND .sc { position: relative; }',
    '.v-STND .sc .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
    '.v-STND .sc .iso { stroke: var(--ln2); stroke-dasharray: 2 4; }',
    '.v-STND .sc .isot { font: 9px var(--mono); fill: var(--dim); }',
    '.v-STND .sc .tk { font: 9.5px var(--mono); fill: var(--mu); }',
    '.v-STND .sc .ax { font: 600 9px var(--mono); fill: var(--mu); letter-spacing: .1em; }',
    '.v-STND .sc a image { transition: opacity .12s; }',
    '.v-STND .sc a:hover image { opacity: 1 !important; }',
    '.v-STND .rail .note { margin: 0; padding: 8px 10px; border-top: 1px solid var(--ln); font: 10.5px/1.5 var(--mono); }',
    '@media (max-width: 1180px) { .v-STND table.st .nm, .v-STND table.st td.wl .pc, .v-STND table.st td.od .r { display: none; } }',
    /* playoff odds, since-last-visit deltas, highlighted row */
    '.v-STND table.st td.po { font: 12px var(--mono); color: var(--tx2); white-space: nowrap; }',
    '.v-STND table.st td.po.hi { color: var(--tx); font-weight: 600; }',
    '.v-STND table.st td.po.lo { color: var(--dim); }',
    '.v-STND .dl { font: 600 9.5px var(--mono); margin-left: 5px; letter-spacing: 0; }',
    '.v-STND .dl.up { color: var(--up); } .v-STND .dl.dn { color: var(--dn); }',
    '.v-STND table.st td .dw { display: inline-block; min-width: 35px; text-align: left; }',
    '.v-STND .since { font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; margin-right: 12px; }',
    '.v-STND .since b { color: var(--tx2); font-weight: 500; }',
    '.v-STND table.st tr.hl td { background: var(--am2); }',
    '.v-STND table.st tr.hl td:first-child { box-shadow: inset 2px 0 0 var(--am); color: var(--am); }',
    '.v-STND table.st tr.hl a.tm b { color: var(--am); }',
    '.v-STND .sc .hlr { fill: none; stroke: var(--am); stroke-width: 1.5; }',
    /* inside a workspace pane: the board only, secondary columns off */
    '@container pane (max-width: 900px) {',
    '  .v-STND .lay { grid-template-columns: 1fr; } .v-STND .rail { display: none; }',
    '  .v-STND table.st td { height: 25px; padding-left: 6px; padding-right: 6px; } .v-STND table.st th { padding: 5px 6px; }',
    '  .v-STND table.st .nm, .v-STND table.st td.wl .pc, .v-STND table.st td.od .r, .v-STND table.st .cf { display: none; }',
    '  .v-STND table.st .c-od, .v-STND table.st .c-tr, .v-STND table.st .c-l10 { display: none; }',
    '  .v-STND table.st .lg.md { width: 16px; height: 16px; }',
    '  .v-STND table.st td.rk { width: 24px; }',
    '  .v-STND .lgd .lgx, .v-STND .lgd > span:first-child { display: none; }',
    '  .v-STND .vh .sub, .v-STND .vh .since { display: none; }',
    '}',
    '@container pane (max-width: 600px) { .v-STND table.st .c-ch, .v-STND table.st .c-sx { display: none; } }'
  ].join('\n');

  var ST = { conf: 'W', sort: { L: ['net', -1], E: ['seed', 1], W: ['seed', 1] } };

  function inject() { if (document.getElementById('css-STND')) return; var s = document.createElement('style'); s.id = 'css-STND'; s.textContent = CSS; document.head.appendChild(s); }

  /* day number for an ISO date (same origin as T.dayN) */
  function dn(d) { return Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(2010, 0, 1)) / 864e5); }
  /* rating change over the last 7 calendar days of the team series */
  function chg7(t) {
    var ds = T.H.team_dates, h = t.h || [], L = h.length - 1, i;
    while (L >= 0 && h[L] == null) L--;
    if (L < 1) return null;
    var tgt = dn(ds[L]) - 7;
    for (i = L - 1; i >= 0; i--) if (h[i] != null && dn(ds[i]) <= tgt) return (h[L] - h[i]) / 10;
    return null;
  }
  /* last-n results {w, l, str:'WWLWL' oldest first, games}: the core's T.form when present */
  function lastN(tri, n) {
    if (T.form) try { var f = T.form(tri, n); if (f) return f; } catch (e) { }
    var g = (T.H.finals || []).filter(function (x) { return x[1] === tri || x[2] === tri; }).map(function (x) { return T.result(x, tri); }).slice(-n), w = g.filter(function (r) { return r.won; }).length;
    return { w: w, l: g.length - w, str: g.map(function (r) { return r.won ? 'W' : 'L'; }).join(''), games: g };
  }
  /* last-10 record and current streak */
  function form(tri) {
    var f = lastN(tri, 10), all = lastN(tri, 200).str || '', last = all.slice(-1), k = 0;
    while (k < all.length && all.charAt(all.length - 1 - k) === last) k++;
    return { w: f.w, l: f.l, sk: last ? last + k : '', won: last ? last === 'W' : null };
  }
  /* seed odds {p:[share per seed], top6, playin, out}: the core's T.seedOdds when present */
  function odds(t) {
    if (T.seedOdds) try { var o = T.seedOdds(t); if (o) return o; } catch (e) { }
    if (!t.seeds) return null;
    var n = t.seeds.reduce(function (a, b) { return a + b; }, 0); if (!n) return null;
    var p = t.seeds.map(function (c) { return c / n; }), sl = function (a, b) { return p.slice(a, b).reduce(function (x, y) { return x + y; }, 0); };
    return { n: n, p: p, top6: sl(0, 6), playin: sl(6, 10), out: sl(10, 15) };
  }
  function top10(o) { return o ? (o.out != null ? 1 - o.out : o.top6 + o.playin) : null; }
  /* since-last-visit tags (core T.dmark) and the one-line note that explains them */
  function dm(id, f, o) { if (!T.dmark || !T.SINCE) return ''; try { return T.dmark('team', id, f, o) || ''; } catch (e) { return ''; } }
  function seenDay(s) { if (s == null) return ''; if (typeof s === 'number') s = new Date(s).toISOString(); s = String(s); return /^\d{4}-\d\d-\d\d/.test(s) ? T.day(s.slice(0, 10)) : s; }
  function sinceNote() { var S = T.SINCE; if (!S || !T.dmark) return ''; return '<span class="since" data-tip="Small ▲▼ tags: change since the build you last saw">' + (S.demo ? 'Since <b>DEMO</b> baseline' : 'Since build <b>' + T.esc(String(S.built || '').replace('T', ' ').slice(0, 16)) + '</b>') + (S.seen ? ' (last seen ' + T.esc(seenDay(S.seen)) + ')' : '') + '</span>'; }
  function wpct(t) { return t.w == null || t.w + t.l === 0 ? null : t.w / (t.w + t.l); }
  /* current conference seed: win pct, then wins, then net rating */
  function seeds() {
    var out = {};
    ['E', 'W'].forEach(function (c) {
      T.H.teams.filter(function (t) { return t.conf === c; }).sort(function (a, b) {
        return ((wpct(b) || 0) - (wpct(a) || 0)) || ((b.w || 0) - (a.w || 0)) || ((b.r ? b.r[0] : -99) - (a.r ? a.r[0] : -99));
      }).forEach(function (t, i) { out[t.tri] = i + 1; });
    });
    return out;
  }

  function strip(t) {
    var o = odds(t);
    if (!o) return '<span class="dim">' + T.DASH + '</span>';
    return '<span class="seedx">' + o.p.map(function (p, i) {
      var bg = p <= 0 ? '' : 'background:' + shade(p);
      return '<i' + (i === 6 || i === 10 ? ' class="g"' : '') + ' style="' + bg + '" data-tip="' + T.esc(t.tri + ' · <b>' + T.ordinal(i + 1) + ' seed</b> ' + (p * 100).toFixed(1) + '%') + '"></i>';
    }).join('') + '</span>';
  }
  /* seed cell colour: dark warm to full amber on a near-linear ramp (35%+ is full) */
  function shade(p) { var k = Math.min(1, Math.pow(p / 0.35, 0.8)), a = [40, 33, 24], b = [255, 166, 43]; return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
  function stripHead() { var s = '<span class="sxh">', i; for (i = 1; i <= 15; i++) s += '<span' + (i === 7 || i === 11 ? ' class="g"' : '') + '>' + (i === 1 || i === 6 || i === 10 || i === 15 ? i : '') + '</span>'; return s + '</span>'; }

  function val(t, k, sd) {
    switch (k) {
      case 'seed': return sd[t.tri];
      case 'tri': return t.tri;
      case 'wl': return wpct(t);
      case 'net': return t.r ? t.r[0] : null;
      case 'off': return t.r ? t.r[1] : null;
      case 'def': return t.r ? t.r[2] : null;
      case 'chg': return t._c7;
      case 'pw': return t.pw;
      case 'l10': return t._f.w;
      case 'po': return t._o ? t._o.top6 : null;
      case 'pi': return t._o ? top10(t._o) : null;
    }
    return null;
  }

  function table(conf, hl) {
    var sd = seeds(), srt = ST.sort[conf], k = srt[0], dir = srt[1];
    var rows = T.H.teams.filter(function (t) { return conf === 'L' || t.conf === conf; });
    rows.forEach(function (t) { t._c7 = chg7(t); t._f = form(t.tri); t._o = odds(t); });
    rows.sort(function (a, b) {
      var va = val(a, k, sd), vb = val(b, k, sd);
      if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1;
      return (va < vb ? -1 : va > vb ? 1 : 0) * dir || ((sd[a.tri] || 0) - (sd[b.tri] || 0));
    });
    var cuts = conf !== 'L' && ((k === 'seed' && dir === 1) || (k === 'pw' && dir === -1));
    var ds = !!(T.dmark && T.SINCE);
    var cols = [['#', 'seed', 'n', conf === 'L' ? 'League rank by net rating' : 'Current conference seed (win pct, then wins)'], ['Team', 'tri', ''], ['W-L', 'wl', ''], ['Net', 'net', 'n', 'Points per 100 possessions better than the league average, with the players expected to play next'],
      ['Off', 'off', 'n c-od'], ['Def', 'def', 'n c-od'], ['Trend', null, 'c-tr', 'Team rating by day this season'], ['7D', 'chg', 'n c-ch', 'Rating change over the last 7 days'], ['Proj W', 'pw', 'n', 'Projected final wins, mean of the simulated seasons'],
      ['Top 6', 'po', 'n', 'Playoff chance: share of simulated seasons finishing seeded 1–6'], ['Top 10', 'pi', 'n', 'Share of simulated seasons finishing seeded 1–10 (playoffs or play-in)'], ['L10', 'l10', 'c-l10', 'Last ten results and current streak'], [stripHead(), null, 'sx c-sx', 'Share of simulated seasons finishing at each conference seed, 1 to 15']];
    if (conf === 'L') cols[0] = ['#', 'net', 'n', 'League rank by net rating'];
    var s = '<table class="grid st"><thead><tr>' + cols.map(function (c) {
      return '<th class="' + c[2] + (c[1] && c[1] === k && (c[0] !== '#' || conf !== 'L') ? ' on' + (dir === 1 ? ' asc' : '') : '') + '"' + (c[1] ? ' data-sort="' + c[1] + '"' : '') + (c[3] ? ' data-tip="' + T.esc(c[3]) + '"' : '') + '>' + c[0] + '</th>';
    }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (t, i) {
      if (cuts && (i === 6 || i === 10)) s += '<tr class="cut"><td colspan="' + cols.length + '">' + (i === 6 ? 'Play-in · 7–10' : 'Lottery · 11–15') + '</td></tr>';
      var rk = conf === 'L' ? t.rank : sd[t.tri], net = t.r ? t.r[0] : null, wp = wpct(t), f = t._f;
      var h = (t.h || []).map(function (v) { return v == null ? null : v / 10; }), o = t._o, p6 = o ? o.top6 : null, p10 = top10(o);
      var pc = function (p, f) { return '<td class="n po' + (p == null ? '' : p >= 0.995 ? ' hi' : p < 0.005 ? ' lo' : '') + '">' + (p == null ? T.DASH : p >= 0.995 && p < 1 ? '&gt;99%' : p < 0.005 && p > 0 ? '&lt;1%' : T.pct(p)) + (ds ? '<span class="dw">' + dm(t.tri, f, { pct: true }) + '</span>' : '') + '</td>'; };
      s += '<tr data-href="#/TEAM/' + t.tri + '" data-tri="' + t.tri + '"' + (t.tri === hl ? ' class="hl"' : '') + '>' +
        '<td class="n rk' + (rk <= 6 && conf !== 'L' ? ' top' : '') + '">' + (rk || T.DASH) + '</td>' +
        '<td><a class="tm" href="#/TEAM/' + t.tri + '">' + T.logo(t.tri, 'md') + '<b>' + t.tri + '</b><span class="nm">' + T.esc(t.name) + '</span>' + (conf === 'L' ? '<span class="cf">' + t.conf + '</span>' : '') + '</a></td>' +
        '<td class="wl">' + (t.w == null ? T.DASH : t.w + '-' + t.l + '<span class="pc">' + (wp == null ? '' : wp.toFixed(3).replace(/^0/, '')) + '</span>') + '</td>' +
        '<td class="n net" style="' + T.heat(net, 11) + '">' + T.sg(net, 2) + (ds ? '<span class="dw">' + dm(t.tri, 'net', { n: 1 }) + '</span>' : '') + '</td>' +
        '<td class="n od c-od">' + T.sg(t.r && t.r[1], 2) + '<span class="r">' + (t.orank || '') + '</span></td>' +
        '<td class="n od c-od">' + T.sg(t.r && t.r[2], 2) + '<span class="r">' + (t.drank || '') + '</span></td>' +
        '<td class="c-tr">' + T.spark(h, { w: 92, h: 18, base: 0, fill: true, color: t._c7 == null ? null : t._c7 >= 0 ? 'var(--up)' : 'var(--dn)' }) + '</td>' +
        '<td class="n ch7 c-ch ' + T.cls(t._c7, 0.005) + '">' + (t._c7 == null ? '<span class="dim">' + T.DASH + '</span>' : Math.abs(t._c7) < 0.005 ? '<span class="dim">0.0</span>' : (t._c7 > 0 ? '▲' : '▼') + Math.abs(t._c7).toFixed(1)) + '</td>' +
        '<td class="n pw">' + T.fx(t.pw, 1) + '</td>' + pc(p6, 'po') + pc(p10, 'pi') +
        '<td class="l10 c-l10">' + (f.w + f.l ? f.w + '-' + f.l + '<span class="sk ' + (f.won ? 'up' : 'dn') + '">' + f.sk + '</span>' : T.DASH) + '</td>' +
        '<td class="sx c-sx">' + strip(t) + '</td></tr>';
    });
    return s + '</tbody></table>';
  }

  function legend() {
    var ex = [0.02, 0.08, 0.18, 0.35].map(function (p) { return '<i style="background:' + shade(p) + '"></i>'; }).join('');
    var m = T.H.meta;
    return '<div class="lgd"><span>Seed strip: share of simulated seasons at each seed</span><span class="seedx lgx"><i></i>' + ex + '</span><span class="lgx">2% · 8% · 18% · 35%+</span><span class="sp" style="flex:1"></span><span>Ratings ' + T.dayY(m.asof) + ' · results thru ' + T.dayY(m.wl_thru) + '</span></div>';
  }

  function panel(conf, hl) {
    var title = conf === 'L' ? 'League · by net rating' : (conf === 'E' ? 'Eastern' : 'Western') + ' Conference';
    return T.panel({ title: title, code: conf === 'L' ? 'NBA' : conf === 'E' ? 'EAST' : 'WEST', right: (conf === 'L' ? 30 : 15) + ' teams', body: '<div data-tbl="' + conf + '">' + table(conf, hl) + '</div>' + legend(), flush: true, cls: 'stw' });
  }

  /* offense against defense, logos as points, dashed lines of equal net rating; the other conference fades back */
  function scatter(conf, hl) {
    var TS = T.H.teams.filter(function (t) { return t.r; }), W = 350, Hh = 350, ml = 30, mr = 10, mt = 12, mb = 26;
    if (!TS.length) return '<div class="empty">No team ratings.</div>';
    var xs = TS.map(function (t) { return t.r[1]; }), ys = TS.map(function (t) { return t.r[2]; });
    var x0 = Math.floor(Math.min.apply(0, xs) - 0.8), x1 = Math.ceil(Math.max.apply(0, xs) + 0.8), y0 = Math.floor(Math.min.apply(0, ys) - 0.8), y1 = Math.ceil(Math.max.apply(0, ys) + 0.8);
    var X = function (v) { return ml + (v - x0) / (x1 - x0) * (W - ml - mr); }, Y = function (v) { return mt + (y1 - v) / (y1 - y0) * (Hh - mt - mb); };
    var s = '<svg width="100%" viewBox="0 0 ' + W + ' ' + Hh + '" style="display:block">', v, n;
    for (v = Math.ceil(x0 / 2) * 2; v <= x1; v += 2) s += '<line class="gl" x1="' + X(v) + '" x2="' + X(v) + '" y1="' + mt + '" y2="' + (Hh - mb) + '"' + (v === 0 ? ' style="stroke:var(--ln2)"' : '') + '/><text class="tk" x="' + X(v) + '" y="' + (Hh - mb + 13) + '" text-anchor="middle">' + T.sg(v, 0) + '</text>';
    for (v = Math.ceil(y0 / 2) * 2; v <= y1; v += 2) s += '<line class="gl" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"' + (v === 0 ? ' style="stroke:var(--ln2)"' : '') + '/><text class="tk" x="' + (ml - 5) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + T.sg(v, 0) + '</text>';
    for (n = -15; n <= 15; n += 5) {   // off + def = n
      var pa = [], xa, ya;
      [[x0, n - x0], [x1, n - x1], [n - y0, y0], [n - y1, y1]].forEach(function (q) { xa = q[0]; ya = q[1]; if (xa >= x0 - 1e-9 && xa <= x1 + 1e-9 && ya >= y0 - 1e-9 && ya <= y1 + 1e-9) pa.push(q); });
      if (pa.length < 2) continue;
      pa.sort(function (a, b) { return a[0] - b[0]; });
      var A = pa[0], B = pa[pa.length - 1];
      s += '<line class="iso" x1="' + X(A[0]).toFixed(1) + '" y1="' + Y(A[1]).toFixed(1) + '" x2="' + X(B[0]).toFixed(1) + '" y2="' + Y(B[1]).toFixed(1) + '"/>';
      s += '<text class="isot" x="' + (X(B[0]) - 3).toFixed(1) + '" y="' + (Y(B[1]) + (B[1] >= y1 - 1e-9 ? 10 : -3)).toFixed(1) + '" text-anchor="end">' + (n === 0 ? 'net 0' : T.sg(n, 0)) + '</text>';
    }
    s += '<text class="ax" x="' + (W - mr) + '" y="' + (Hh - 2) + '" text-anchor="end">OFFENSE →</text><text class="ax" x="' + (ml + 4) + '" y="' + (mt + 9) + '">↑ DEFENSE</text>';
    TS.slice().sort(function (a, b) { return (a.conf === conf || conf === 'L' ? 1 : 0) - (b.conf === conf || conf === 'L' ? 1 : 0) || (a.tri === hl) - (b.tri === hl); }).forEach(function (t) {
      var on = conf === 'L' || t.conf === conf, l = T.LOGO[t.tri], sz = on ? 22 : 16, href = l ? (l[1] || l[0]) : '';
      s += '<a href="#/TEAM/' + t.tri + '" data-tip="' + T.esc('<b>' + t.city + ' ' + t.name + '</b><br>net ' + T.sg(t.r[0]) + ' · off ' + T.sg(t.r[1]) + ' · def ' + T.sg(t.r[2])) + '">' +
        (href ? '<image href="' + href + '" x="' + (X(t.r[1]) - sz / 2).toFixed(1) + '" y="' + (Y(t.r[2]) - sz / 2).toFixed(1) + '" width="' + sz + '" height="' + sz + '" opacity="' + (on ? 1 : 0.22) + '"/>' : '<circle cx="' + X(t.r[1]) + '" cy="' + Y(t.r[2]) + '" r="4" fill="var(--am)"/>') +
        (t.tri === hl ? '<circle class="hlr" cx="' + X(t.r[1]).toFixed(1) + '" cy="' + Y(t.r[2]).toFixed(1) + '" r="' + (sz / 2 + 3) + '"/>' : '') + '</a>';
    });
    return s + '</svg>';
  }
  function rail(conf, hl) {
    return '<div class="rail">' + T.panel({ title: 'Offense · Defense', code: 'O/D', right: 'per 100', flush: true, body: '<div class="sc" style="padding:8px 8px 4px">' + scatter(conf, hl) + '</div><p class="note">Up and right is better. Dashed lines join equal net ratings.' + (conf === 'L' ? '' : ' The other conference is faded.') + '</p>' }) + '</div>';
  }

  T.view('STND', {
    name: 'Standings', desc: 'Conference boards: rating, trend, projected wins, seed strip',
    render: function (root, args, ctx) {
      inject();
      var a = (args[0] || '').toUpperCase(); if (a === 'L' || a === 'E' || a === 'W') ST.conf = a;
      var hl = (args[1] || '').toUpperCase(); if (!T.TM[hl]) hl = '';   // #/STND/L/DAL highlights DAL
      /* record the conference (and highlight) without navigating: ctx.replace in the round-2 core, replaceState before it */
      function remember() { var h = '#/STND/' + ST.conf + (hl ? '/' + hl : ''); if (ctx && ctx.replace) ctx.replace(h); else try { history.replaceState(null, '', h); } catch (e) { } }
      function draw() {
        var m = T.H.meta;
        root.innerHTML = T.head('Standings', 'STND', 'ratings ' + T.day(m.asof) + ' · results thru ' + T.day(m.wl_thru), sinceNote() + T.seg('conf', ST.conf, [['L', 'LEAGUE'], ['E', 'EAST'], ['W', 'WEST']])) + '<div class="lay">' + panel(ST.conf, hl) + rail(ST.conf, hl) + '</div>';
        var r = hl && root.querySelector('tr.hl');
        if (r && r.scrollIntoView) setTimeout(function () { try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { } }, 0);
      }
      draw();
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-seg="conf"] button');
        if (b) { ST.conf = b.dataset.v; remember(); draw(); return; }
        var th = e.target.closest('th[data-sort]');
        if (th) {
          var k = th.dataset.sort, cur = ST.sort[ST.conf];
          var def = k === 'tri' || k === 'seed' ? 1 : -1;
          ST.sort[ST.conf] = cur[0] === k ? [k, -cur[1]] : [k, def];
          root.querySelector('[data-tbl]').innerHTML = table(ST.conf, hl);
        }
      });
    }
  });
})();
