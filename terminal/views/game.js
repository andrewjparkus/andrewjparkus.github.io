/* GAME — the slate as a blotter (#/GAME) and one game's ticket (#/GAME/<id>).
   Numbers are the Desk export's own: locked forecasts (H.games) and open ones (H.upcoming); never prices or odds. */
(function () {
  'use strict';
  var M = T.MINUS, D = T.DASH, STATUS = { 1: 'Out', 2: 'Doubtful', 3: 'Questionable', 4: 'Probable', 5: 'Available' };

  var css = document.getElementById('css-GAME') || document.head.appendChild(document.createElement('style'));
  css.id = 'css-GAME';
  css.textContent = [
    '.v-GAME .tm2 { display: inline-flex; align-items: center; gap: 6px; font: 600 12px var(--mono); }',
    '.v-GAME .mt { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }',
    '.v-GAME .mt .at { color: var(--dim); font: 11px var(--mono); }',
    '.v-GAME .pw { display: inline-flex; align-items: center; gap: 8px; width: 210px; }',
    '.v-GAME .pw .pbar { flex: 1; }',
    '.v-GAME .pw b { font: 600 12px var(--mono); width: 32px; text-align: right; }',
    '.v-GAME .pw b:last-child { text-align: left; }',
    '.v-GAME .pw .lo { color: var(--mu); font-weight: 400; }',
    '.v-GAME td.lnc { font: 600 12px var(--mono); color: var(--am); }',
    '.v-GAME td.win { color: var(--tx); font-weight: 600; }',
    '.v-GAME td.lose { color: var(--mu); }',
    '.v-GAME .wm { display: inline-block; width: 6px; height: 6px; background: var(--up); margin-right: 8px; vertical-align: middle; }',
    '.v-GAME .sc { font: 600 13px var(--mono); margin: 0 4px; }',
    '.v-GAME .pre { font: 11px var(--mono); color: var(--mu); }',
    '.v-GAME .pre b { color: var(--tx2); font-weight: 600; }',
    '.v-GAME tr.sub td { height: 20px; padding-top: 0; padding-bottom: 0; font: 11px var(--mono); color: var(--mu); }',
    /* ticket */
    '.v-GAME .hero { display: grid; grid-template-columns: minmax(0,1fr) minmax(240px, 400px) minmax(0,1fr); gap: 18px; align-items: center; padding: 18px 22px 16px; }',
    '.v-GAME .side { display: flex; align-items: center; gap: 16px; min-width: 0; }',
    '.v-GAME .side.r { flex-direction: row-reverse; text-align: right; }',
    '.v-GAME .side .nm { font: 600 20px/1.1 var(--sans); letter-spacing: -.01em; }',
    '.v-GAME .side .nm small { display: block; font: 11px var(--mono); color: var(--mu); letter-spacing: 0; margin-top: 5px; font-weight: 400; }',
    '.v-GAME .side .pr { font: 600 52px/1 var(--mono); letter-spacing: -.04em; margin-left: auto; }',
    '.v-GAME .side.r .pr { margin-left: 0; margin-right: auto; }',
    '.v-GAME .side .pr.lo { color: var(--mu); }',
    '.v-GAME .side .lg.xl { width: 64px; height: 64px; flex: none; }',
    '.v-GAME .mid { text-align: center; }',
    '.v-GAME .mid .ln1 { font: 600 28px/1 var(--mono); color: var(--am); letter-spacing: -.02em; }',
    '.v-GAME .mid .ln2 { font: 11px var(--mono); color: var(--mu); margin: 8px 0 12px; letter-spacing: .02em; }',
    '.v-GAME .mid .pbar { height: 8px; margin: 0 auto; }',
    '.v-GAME .mid .fin { font: 600 22px var(--mono); margin-bottom: 4px; }',
    '.v-GAME .mid .tags { margin-top: 12px; display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }',
    '.v-GAME .strip { display: grid; grid-template-columns: repeat(6, minmax(0,1fr)); border-top: 1px solid var(--ln); }',
    '.v-GAME .strip > div { padding: 8px 14px; border-right: 1px solid var(--ln); min-width: 0; }',
    '.v-GAME .strip > div:last-child { border-right: 0; }',
    '.v-GAME .strip .v { font: 600 14px var(--mono); margin-top: 3px; white-space: nowrap; }',
    '.v-GAME .wf { width: 100%; display: block; }',
    '.v-GAME .wf text { font-family: var(--mono); }',
    '.v-GAME .wf .lb { font-size: 10px; fill: var(--mu); }',
    '.v-GAME .wf .vl { font-size: 11px; font-weight: 600; fill: var(--tx); }',
    '.v-GAME .wf rect.b { shape-rendering: crispEdges; }',
    '.v-GAME .wf rect.b:hover { filter: brightness(1.25); }',
    '.v-GAME .cap { font: 11px/1.5 var(--mono); color: var(--mu); margin: 8px 0 0; }',
    '.v-GAME .cap b { color: var(--tx2); font-weight: 600; }',
    '.v-GAME .cap .warn { color: var(--am); }',
    '.v-GAME table.grid td.tx { font: 12px var(--sans); }',
    '.v-GAME table.grid td.sw { width: 80px; }',
    '.v-GAME table.grid tr.ctr td { background: var(--am2); }',
    '.v-GAME .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }',
    '.v-GAME .stk { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }',
    '.v-GAME .mdl p { font-size: 12.5px; line-height: 1.6; color: var(--tx2); margin: 0 0 10px; max-width: 78ch; }',
    '.v-GAME .mdl p b { color: var(--tx); font-weight: 600; }',
    '.v-GAME .mdl code { font: 12px var(--mono); color: var(--am); }',
    '.v-GAME .comp { display: grid; grid-template-columns: 130px 1fr; gap: 6px 14px; font-size: 12px; margin-bottom: 4px; }',
    '.v-GAME .comp dt { font: 600 11px var(--mono); color: var(--am); }',
    '.v-GAME .comp dd { margin: 0; color: var(--tx2); }',
    '.v-GAME .tr3 { display: flex; align-items: center; gap: 6px; }',
    '@media (max-width: 1300px) { .v-GAME .side .nm { font-size: 16px; } .v-GAME .side .pr { font-size: 40px; } .v-GAME .side .lg.xl { width: 48px; height: 48px; } .v-GAME .side { gap: 10px; } .v-GAME .hero { gap: 10px; padding: 16px 14px; } }',
    '@media (max-width: 1100px) { .v-GAME .side .nm small { display: none; } .v-GAME .strip { grid-template-columns: repeat(3, 1fr); } .v-GAME .two { grid-template-columns: 1fr; } }',
    '@media (max-width: 860px) { .v-GAME .hero { grid-template-columns: 1fr; } }',
    '.v-GAME .pwd { display: inline-flex; align-items: center; gap: 6px; }',
    '.v-GAME .pwd .dsl, .v-GAME .pwd .dsr { width: 38px; font-size: 10.5px; white-space: nowrap; }',
    '.v-GAME .pwd .dsl { text-align: right; } .v-GAME .pwd .dsr { text-align: left; }',
    '.v-GAME .side .pr .dl { font: 600 11px var(--mono); letter-spacing: 0; margin-left: 8px; vertical-align: top; }',
    '.v-GAME .mid .ln1 .dl { font-size: 11px; margin-left: 8px; vertical-align: top; }',
    '.v-GAME td.c-nt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 360px; }',
    /* panes: container queries mirror the viewport rules above */
    '@container pane (max-width: 1000px) { .v-GAME .side .nm { font-size: 16px; } .v-GAME .side .pr { font-size: 40px; } .v-GAME .side .lg.xl { width: 48px; height: 48px; } .v-GAME .side { gap: 10px; } .v-GAME .hero { gap: 10px; padding: 14px 12px; } }',
    '@container pane (max-width: 900px) { .v-GAME .hero { grid-template-columns: minmax(0,1fr) minmax(150px, 220px) minmax(0,1fr); } .v-GAME .side .pr { font-size: 28px; margin-left: 0; } .v-GAME .side.r .pr { margin-right: 0; } .v-GAME .side .lg.xl { width: 34px; height: 34px; } .v-GAME .side .nm { font-size: 13px; } .v-GAME .side .pr .dl { display: none; } .v-GAME .mid .ln1 { font-size: 22px; } .v-GAME .side .nm small { display: none; } .v-GAME .strip { grid-template-columns: repeat(3, 1fr); } .v-GAME .two { grid-template-columns: 1fr; } .v-GAME .c-nt, .v-GAME .c-tot { display: none; } .v-GAME .pw { width: 170px; } .v-GAME .mt { gap: 6px; } }',
    '@container pane (max-width: 640px) { .v-GAME table.sl th { width: auto !important; } .v-GAME .c-st, .v-GAME .c-fl, .v-GAME .pdx { display: none; } .v-GAME .pwd .dsl { display: none; } .v-GAME .hero { grid-template-columns: 1fr; gap: 8px; } .v-GAME .side, .v-GAME .side.r { justify-content: flex-start; flex-direction: row; text-align: left; } .v-GAME .side .pr, .v-GAME .side.r .pr { margin: 0 0 0 auto; font-size: 32px; } .v-GAME .comp { grid-template-columns: 1fr; } .v-GAME .pw { width: 130px; } }',
    '@container pane (max-width: 560px) { .v-GAME .pw { width: 100px; } .v-GAME td.lnc .dl { display: none; } }'
  ].join('\n');

  /* ---------- helpers ---------- */
  function Phi(x) { var t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }
  function line(m, home, away) { if (m == null) return D; if (Math.abs(m) < 0.05) return 'PK'; return (m >= 0 ? home : away) + ' ' + M + Math.abs(m).toFixed(1); }
  function etDT(iso) { if (!iso) return ''; try { var d = new Date(iso); return d.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' }) + ', ' + T.tipET(iso) + ' ET'; } catch (e) { return ''; } }
  function dayNum(iso) { return Math.round((Date.parse(iso + 'T12:00:00Z') - Date.UTC(2010, 0, 1)) / 864e5); }
  function recs(id) {   // one game's record: {g, locked, p, m, fin}
    var i, g, H = T.H;
    for (i = 0; i < H.games.length; i++) if (H.games[i].id === id) { g = H.games[i]; return { g: g, locked: true, p: g.p, m: g.m, fin: T.FIDX[g.date + g.home + g.away] || null }; }
    for (i = 0; i < H.upcoming.length; i++) if (H.upcoming[i].id === id) { g = H.upcoming[i]; return { g: g, locked: false, p: g.ip, m: g.im, fin: null }; }
    return null;
  }
  function lockOf(f) {   // the locked forecast for a final, if any
    var H = T.H; if (!H._lk) { H._lk = {}; H.games.forEach(function (g) { H._lk[g.date + g.home + g.away] = g; }); }
    return H._lk[f[0] + f[1] + f[2]] || null;
  }
  function tag(locked) { return locked ? '<span class="tag am" data-tip="Forecast locked before tip: kept as made">LOCK</span>' : '<span class="tag" data-tip="Open: recomputed from the current ratings, not yet locked">OPEN</span>'; }
  /* since-last-visit marks, guarded so the view works on a core without T.dmark */
  function dm(kind, id, field, o) { return T.dmark ? T.dmark(kind, id, field, o) : ''; }
  function dmAway(id) {   // the away side's win chance moves opposite to the home side's
    if (!T.delta) return '';
    var d = T.delta('game', id, 'p'); if (d == null || Math.abs(d) < 0.005) return '';
    var v = -d, tip = T.SINCE ? 'since build ' + T.esc(String(T.SINCE.built || '').replace('T', ' ').slice(0, 16)) : '';
    return '<span class="dl ' + (v > 0 ? 'up' : 'dn') + '" data-tip="' + tip + '">' + (v > 0 ? '▲' : '▼') + (Math.abs(v) * 100).toFixed(1) + '</span>';
  }
  /* rest: days since each team's previous game (finals plus the slate), keyed by game id + side */
  function restMap() {
    var H = T.H, key = H.meta.built || '', R = H._rest;
    if (R && R.key === key) return R.map;
    var ev = {}, map = {};
    function add(tri, d) { (ev[tri] = ev[tri] || {})[d] = 1; }
    (H.finals || []).forEach(function (f) { add(f[1], f[0]); add(f[2], f[0]); });
    T.slate().forEach(function (x) { add(x.g.home, x.g.date); add(x.g.away, x.g.date); });
    function gap(tri, d) {
      var prev = null; Object.keys(ev[tri] || {}).forEach(function (k) { if (k < d && (prev == null || k > prev)) prev = k; });
      return prev == null ? null : Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(prev + 'T12:00:00Z')) / 864e5);
    }
    T.slate().forEach(function (x) { map[x.g.id] = { h: gap(x.g.home, x.g.date), a: gap(x.g.away, x.g.date) }; });
    H._rest = { key: key, map: map };
    return map;
  }
  function shortName(n) { var p = String(n).split(' '); return p.length > 1 ? p[0].charAt(0) + '. ' + p.slice(1).join(' ') : n; }
  /* the one thing worth knowing about a game before opening it */
  function noteFor(g) {
    var note = [], mv = T.H.moves[g.id], rs = restMap()[g.id] || {};
    [[g.away, rs.a], [g.home, rs.h]].forEach(function (x) {
      if (x[1] === 1) note.push('<span class="am" data-tip="' + x[0] + ' also played the day before (from the games on file)">' + x[0] + ' B2B</span>');
    });
    if (mv && mv.players && mv.players.length) {
      var best = null, bs = 0;
      mv.players.forEach(function (p) { var sw = Math.abs(p.play[0] - p.sit[0]); if (sw > bs) { bs = sw; best = p; } });
      if (best) note.push('<span data-tip="Biggest availability swing on this line: ' + T.esc(best.name) + ' (' + T.esc(best.tri) + ') plays ' + T.pct(best.pi) + '; home margin moves ' + bs.toFixed(1) + ' pts between out and in">' + T.esc(shortName(best.name)) + ' <span class="mu">±' + bs.toFixed(1) + '</span></span>');
    }
    if (g.rr && g.rr.length) note.push('<span class="mu" data-tip="Rest risk before an injury report covers the game: ' + T.esc(g.rr.map(function (r) { return r[0] + ' ' + r[1] + '%'; }).join(', ')) + '">rest risk ' + g.rr.length + '</span>');
    return note.join(' · ');
  }
  function side(tri) { return '<span class="tm2">' + T.logo(tri) + tri + '</span>'; }
  function probCell(p, home, away, id) {
    var ph = p, pa = 1 - p, hb = ph >= 0.5;
    var cell = '<span class="pw"><b' + (hb ? ' class="lo"' : '') + '>' + Math.round(pa * 100) + '</b>' + T.pbar(pa, away, home) + '<b' + (hb ? '' : ' class="lo"') + '>' + Math.round(ph * 100) + '</b></span>';
    return id && T.delta ? '<span class="pwd"><span class="dsl">' + dmAway(id) + '</span>' + cell + '<span class="dsr">' + dm('game', id, 'p', { pct: true }) + '</span></span>' : cell;
  }

  /* ---------- #/GAME : blotter ---------- */
  function slateTable(rows) {
    var s = '<table class="grid dense sl"><thead><tr><th style="width:84px">Tip ET</th><th style="width:230px">Matchup</th><th class="n" style="text-align:center">Win % <span class="dim">away</span> / <span class="dim">home</span></th><th style="width:120px">Model line</th><th class="n c-tot" style="width:70px;text-align:left">Total</th><th class="c-st" style="width:70px">Status</th><th class="c-nt">Notes</th></tr></thead><tbody>';
    var last = null, today = T.H.meta.today;
    rows.forEach(function (x) {
      var g = x.g;
      if (g.date !== last) { last = g.date; s += '<tr class="grp"><td colspan="7">' + T.day(g.date) + (g.date === today ? ' &nbsp;<span class="tag am">TODAY</span>' : '') + ' <span class="dim" style="margin-left:8px">' + rows.filter(function (y) { return y.g.date === g.date; }).length + ' games</span></td></tr>'; }
      var fx = g.fx || {};
      s += '<tr data-href="#/GAME/' + g.id + '"><td class="n mu" style="text-align:left">' + T.tipET(g.utc) + '</td><td><span class="mt">' + side(g.away) + '<span class="at">@</span>' + side(g.home) + '</span></td><td class="n" style="text-align:center">' + probCell(x.p, g.home, g.away, g.id) + '</td><td class="lnc">' + line(x.m, g.home, g.away) + ' ' + dm('game', g.id, 'm', { n: 1 }) + '</td><td class="n c-tot" style="text-align:left">' + (fx.tot != null ? fx.tot.toFixed(1) : '<span class="dim">' + D + '</span>') + '</td><td class="c-st">' + tag(x.locked) + '</td><td class="sm c-nt">' + noteFor(g) + '</td></tr>';
    });
    return s + '</tbody></table>';
  }

  function resultsTable(all, limit) {
    var days = {}, order = [];
    all.slice().reverse().forEach(function (f) { if (!days[f[0]]) { days[f[0]] = []; order.push(f[0]); } days[f[0]].push(f); });
    var show = order.slice(0, limit);
    var s = '<table class="grid dense rs"><thead><tr><th class="c-fl">Final</th><th class="n" style="text-align:right">Away</th><th></th><th class="n" style="text-align:left">Home</th><th>Pre-game forecast <span class="pdx">(locked)</span></th><th class="n">Pre-game line</th></tr></thead><tbody>';
    show.forEach(function (d) {
      s += '<tr class="grp"><td colspan="6">' + T.day(d) + ' <span class="dim" style="margin-left:8px">' + days[d].length + ' games</span></td></tr>';
      days[d].forEach(function (f) {
        var aw = f[4] > f[3], g = lockOf(f), href = g ? ' data-href="#/GAME/' + g.id + '"' : '';
        var pre = g ? '<span class="pre"><b>' + (g.p >= 0.5 ? g.home : g.away) + '</b> ' + T.pct(Math.max(g.p, 1 - g.p)) + '<span class="pdx"> &nbsp;·&nbsp; ' + g.away + ' ' + T.pct(1 - g.p) + ' / ' + g.home + ' ' + T.pct(g.p) + '</span></span>' : '<span class="dim">no locked forecast</span>';
        s += '<tr' + href + '><td class="mu sm c-fl">FINAL</td><td class="n ' + (aw ? 'win' : 'lose') + '">' + (aw ? '<span class="wm"></span>' : '') + side(f[2]) + ' <span class="sc">' + f[4] + '</span></td><td class="dim" style="text-align:center">@</td><td class="n ' + (aw ? 'lose' : 'win') + '" style="text-align:left"><span class="sc">' + f[3] + '</span> ' + side(f[1]) + (aw ? '' : '<span class="wm" style="margin:0 0 0 6px"></span>') + '</td><td>' + pre + '</td><td class="n lnc" style="font-weight:500">' + (g ? line(g.m, g.home, g.away) : '') + '</td></tr>';
      });
    });
    s += '</tbody></table>';
    return { html: s, more: order.length > limit ? order.length - limit : 0 };
  }

  function modelTab() {
    var m = T.H.meta, fs = m.fs, s = '<div class="grid2" style="align-items:start"><div class="stk" style="margin-top:0">';
    var comps = '<dl class="comp"><dt>BASE</dt><dd>The roster model\'s margin for the game: player ratings times expected minutes for each side (injury report applied), plus home court and rest.</dd>' +
      '<dt>ROSTER MEMORY</dt><dd>A small team term: how each club has run against its own ratings so far. Positive helps that team; the table to the right shows it per team.</dd>' +
      '<dt>MINUTES EDIT</dt><dd>A correction when the report moves minutes around (who absorbs a missing starter\'s time). Usually a few hundredths of a point.</dd>' +
      '<dt>SEASON BLEND</dt><dd>Pulls the line toward the season-long team strength.</dd>' +
      '<dt>LINE</dt><dd>Their sum is the home margin. It is <b>not</b> adjusted to anything outside the model.</dd></dl>';
    s += T.panel({ title: 'How the line is built', code: 'MODEL', right: m.game_model ? T.esc(m.game_model) : '', body: '<div class="mdl">' + comps +
      (fs ? '<p style="margin-top:14px">Win chance = <code>Φ(margin / ' + fs.sd.toFixed(2) + ')</code>, a normal with the model\'s game spread of ' + fs.sd.toFixed(2) + ' points. Total points come from the totals model. Locked forecasts are written before tip and never revised; games further out are recomputed from the current ratings and shown as OPEN.</p>' : '') +
      '</div>' });
    if (fs) {
      var tbl = '<table class="grid dense"><thead><tr><th class="n">Margin</th><th class="n">Favorite wins</th><th style="width:50%"></th></tr></thead><tbody>' + [1, 2, 3, 5, 7, 10, 14].map(function (k) { var p = Phi(k / fs.sd); return '<tr><td class="n">' + k + '</td><td class="n">' + T.pct(p) + '</td><td><span class="pbar"><i style="flex:' + p.toFixed(3) + ';background:var(--am)"></i><i style="flex:' + (1 - p).toFixed(3) + ';background:var(--ln2)"></i></span></td></tr>'; }).join('') + '</tbody></table>';
      var mem = Object.keys(fs.mem).map(function (t) { return [t, fs.mem[t]]; }).sort(function (a, b) { return b[1] - a[1]; }), mx = Math.max.apply(null, mem.map(function (x) { return Math.abs(x[1]); })) || 1;
      var mt = '<table class="grid dense"><thead><tr><th>Team</th><th class="n">Memory</th><th></th></tr></thead><tbody>' + mem.map(function (x) { return '<tr data-href="#/TEAM/' + x[0] + '"><td>' + side(x[0]) + '</td><td class="n ' + T.cls(x[1], 0.005) + '">' + T.sg(x[1], 2) + '</td><td>' + T.dbar(x[1], mx, 90) + '</td></tr>'; }).join('') + '</tbody></table>';
      s += T.panel({ title: 'Margin to win chance', code: 'Φ', right: 'sd ' + fs.sd.toFixed(2), flush: 1, body: tbl }) + '</div>';
      s += T.panel({ title: 'Team memory term, points', code: 'MEM', right: 'as of ' + T.day(fs.asof) + ' · finals thru ' + T.day(fs.thru), flush: 1, body: mt }) + '</div>';
    } else s += '</div></div>';
    return s;
  }

  function renderSlate(el, t0, onTab) {
    var slate = T.slate(), fins = T.H.finals || [], tab = t0 || 'slate', lim = 7, m = T.H.meta;
    var nLock = slate.filter(function (x) { return x.locked; }).length;
    function draw() {
      var body;
      if (tab === 'slate') body = slate.length ? T.panel({ title: 'Upcoming games', code: 'SLATE', right: slate.length + ' games · ' + nLock + ' locked', flush: 1, body: slateTable(slate) }) + '<p class="note">Win % is the model\'s chance for each side. Model line is the favorite and its margin. LOCK = forecast written before tip; OPEN = recomputed from the current ratings. Our numbers only. Ratings as of ' + T.dayY(m.asof) + '.</p>' : '<div class="empty">No games on the slate.</div>';
      else if (tab === 'results') { var r = resultsTable(fins, lim); body = T.panel({ title: 'Results', code: 'FINAL', right: 'finals thru ' + T.day(m.wl_thru), flush: 1, body: r.html }) + (r.more ? '<p class="note"><button type="button" class="tag am" id="gmore" style="cursor:pointer">Show ' + Math.min(r.more, 14) + ' more days</button> <span class="dim">' + r.more + ' earlier days on file</span></p>' : '') + '<p class="note">The forecast shown is the locked number from before tip; nothing here is scored.</p>'; }
      else body = modelTab();
      el.innerHTML = T.head('Games', 'GAME', slate.length ? T.day(slate[0].g.date) + ' · ' + slate.length + ' to play' : 'no games', '') + T.tabs([['slate', 'Slate'], ['results', 'Results'], ['model', 'Model']], tab) + body;
      Array.prototype.forEach.call(el.querySelectorAll('.tabs button'), function (b) { b.onclick = function () { tab = b.dataset.tab; if (onTab) onTab(tab); draw(); }; });
      var mb = el.querySelector('#gmore'); if (mb) mb.onclick = function () { lim += 14; draw(); };
    }
    draw();
  }

  /* ---------- #/GAME/<id> : ticket ---------- */
  function waterfall(steps, home) {
    var W = 560, Hh = 236, ml = 14, mr = 14, mt = 24, mb = 40, n = steps.length, run = 0, lv = [];
    steps.forEach(function (st) { if (st.total) { lv.push([0, st.v]); run = st.v; } else { lv.push([run, run + st.v]); run += st.v; } });
    var hi = Math.max.apply(null, [0].concat(lv.map(function (x) { return Math.max(x[0], x[1]); }))), lo = Math.min.apply(null, [0].concat(lv.map(function (x) { return Math.min(x[0], x[1]); })));
    var pad = (hi - lo) * 0.14 || 1; hi += pad; lo -= (lo < 0 ? pad : 0);
    var Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (Hh - mt - mb); }, bw = (W - ml - mr) / n, w = Math.min(60, bw * 0.58);
    var s = '<svg class="wf" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Line build-up">';
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/>';
    steps.forEach(function (st, i) {
      var cx = ml + bw * (i + 0.5), a = lv[i][0], b = lv[i][1], top = Y(Math.max(a, b)), h = Math.max(1.5, Math.abs(Y(a) - Y(b))), up = b >= a;
      var col = st.total ? 'var(--am)' : up ? 'var(--up)' : 'var(--dn)';
      if (i < n - 1) { var nx = ml + bw * (i + 1.5), yy = Y(b); s += '<line x1="' + (cx + w / 2) + '" x2="' + (nx - w / 2) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="var(--dim)" stroke-dasharray="2 2"/>'; }
      s += '<rect class="b" data-tip="' + T.esc('<b>' + st.label + '</b><br>' + st.tip) + '" x="' + (cx - w / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + col + '" fill-opacity="' + (st.total ? 1 : 0.85) + '"/>';
      var ly = (st.total ? b >= 0 : up) ? top - 6 : top + h + 13;
      s += '<text class="vl" x="' + cx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle"' + (st.total ? ' style="fill:var(--am)"' : '') + '>' + (st.total ? T.fx(st.v, 1).replace(/^(\d)/, '+$1') : T.sg(st.v, 2)) + '</text>';
      st.label.split('\n').forEach(function (ln, k) { s += '<text class="lb" x="' + cx.toFixed(1) + '" y="' + (Hh - mb + 18 + k * 12) + '" text-anchor="middle">' + T.esc(ln) + '</text>'; });
    });
    return s + '</svg>';
  }

  function buildPanel(r) {
    var g = r.g, fx = g.fx, fav;
    if (!fx || fx.base == null) {
      return T.panel({ title: 'Line build-up', code: 'FX', body: '<div class="empty" style="padding:22px 10px">Not locked yet.</div><p class="cap">This game is open: one number from the current ratings plus each team\'s memory term, <b>' + line(r.m, g.home, g.away) + '</b>. The step-by-step build is written when the forecast locks (before tip).</p>' });
    }
    var steps = [{ label: 'Base', v: fx.base, tip: 'Roster model margin for ' + g.home + ': ratings times expected minutes, home court and rest.', total: 1 }];
    steps.push({ label: 'Roster\nmemory', v: fx.mem || 0, tip: 'Team residual memory: how each club has run against its ratings.' });
    if (fx.late) steps.push({ label: 'Late\nseason', v: fx.late, tip: 'Late-season term.' });
    steps.push({ label: 'Minutes\nedit', v: fx.edit || 0, tip: 'Minutes redistribution edit (' + (fx.edit_src || 'model') + ').' });
    steps.push({ label: 'Season\nblend', v: fx.season_blend || 0, tip: 'Blend toward season-long team strength.' });
    var sum = steps.slice(1).reduce(function (a, s) { return a + s.v; }, fx.base), rest = r.m - sum;
    if (Math.abs(rest) > 0.03) steps.push({ label: 'Other', v: rest, tip: 'Remaining difference to the locked line.' });
    steps.push({ label: 'Locked\nline', v: r.m, tip: 'Final home margin of the locked forecast.', total: 1 });
    return T.panel({ title: 'Line build-up', code: 'FX', right: g.home + ' margin, points', body: waterfall(steps, g.home) +
      '<p class="cap"><b>' + g.home + '</b> margin: base ' + T.sg(fx.base, 2) + ' ' + (fx.mem ? '· memory ' + T.sg(fx.mem, 2) + ' ' : '') + '· edit ' + T.sg(fx.edit || 0, 2) + ' · blend ' + T.sg(fx.season_blend || 0, 2) + ' = <b>' + T.sg(r.m, 2) + '</b>. Locked ' + etDT(g.made) + (g.cutoff ? ' on data through ' + T.day(g.cutoff) : '') + (g.age ? ', injury report ' + Math.round(Math.max(g.age[0], g.age[1])) + 'h old at tip' : '') + '.</p>' });
  }

  function movesPanel(r) {
    var g = r.g, mv = T.H.moves[g.id], s = '';
    var bm = g.k === 'fs' ? (g.fx && g.fx.roster_memory_src !== 'lock' && g.f && g.f.v2 ? g.f.v2[1] : null) : g.k === 'v2' && g.f && g.f.v2 ? g.m : null;
    var rr = g.rr && g.rr.length ? '<p class="cap"><b>Rest risk</b> (no injury report yet covers this game): ' + g.rr.map(function (x) { return T.esc(x[0]) + ' ' + x[1] + '%'; }).join(' · ') + '</p>' : '';
    if (!mv || !mv.players || !mv.players.length) return T.panel({ title: 'What moves the line', code: 'MOVE', body: '<div class="empty" style="padding:22px 10px">' + (r.locked || r.fin ? 'No uncertain players are shifting this line.' : 'Not computed for this game yet.') + '</div>' + rr });
    var off = bm == null || Math.abs(mv.mu - bm) >= 0.06;
    var list = mv.players.slice().sort(function (a, b) { return Math.abs(b.play[0] - b.sit[0]) - Math.abs(a.play[0] - a.sit[0]); });
    var mx = Math.max.apply(null, list.map(function (p) { return Math.abs(p.play[0] - p.sit[0]); })) || 1;
    s += '<table class="grid dense"><thead><tr><th>Player</th><th class="n" data-tip="Chance he plays">Plays</th><th class="n">Min</th><th class="n" data-tip="' + g.home + ' margin and win chance if he sits">Sits</th><th class="n" data-tip="' + g.home + ' margin and win chance if he plays">Plays</th><th class="n" data-tip="Change in his own team\'s margin when he plays versus sits">His team</th><th></th></tr></thead><tbody>';
    list.forEach(function (p) {
      var sw = p.play[0] - p.sit[0], inj = T.P[p.pid] ? T.plink(p.pid, p.name) : T.esc(p.name);
      s += '<tr><td>' + T.logo(p.tri) + ' ' + inj + (p.st && p.st < 5 ? ' <span class="tag">' + STATUS[p.st].slice(0, 1) + '</span>' : '') + '</td><td class="n mu">' + T.pct(p.pi) + '</td><td class="n mu">' + Math.round(p.min) + '</td><td class="n">' + T.sg(p.sit[0], 1) + ' <span class="mu">' + T.pct(p.sit[1]) + '</span></td><td class="n">' + T.sg(p.play[0], 1) + ' <span class="mu">' + T.pct(p.play[1]) + '</span></td><td class="n ' + T.cls(sw * (p.tri === g.home ? 1 : -1)) + '">' + T.sg(sw * (p.tri === g.home ? 1 : -1), 1) + '</td><td class="sw">' + T.dbar(sw * (p.tri === g.home ? 1 : -1), mx, 70) + '</td></tr>';
    });
    s += '</tbody></table>';
    return T.panel({ title: 'What moves the line', code: 'MOVE', right: g.home + ' margin if out / in', flush: 1, body: s + '<div style="padding:0 10px 8px">' + '<p class="cap">One player forced out or in, minutes refilled; recomputed, not part of the lock. Base roster margin ' + T.sg(mv.mu, 2) + (off ? ' <span class="warn">(differs from the locked line, so read the swing, not the level)</span>' : '') + '.</p>' + rr + '</div>' });
  }

  function trendPanel(g) {
    var ds = T.H.team_dates, A = T.TM[g.away], Hm = T.TM[g.home];
    function ser(t, name, col) { var x = [], y = []; (t.h || []).forEach(function (v, i) { if (v != null) { x.push(dayNum(ds[i])); y.push(v / 10); } }); return { name: name, x: x, y: y, color: col, w: 1.8 }; }
    var id = 'tr' + g.id;
    var html = T.panel({ title: 'Team rating trend', code: 'TRND', right: 'net rating, last ' + ds.length + ' days', body: '<div id="' + id + '"></div>' });
    return { html: html, mount: function (el) { var c = el.querySelector('#' + id); if (c && A && Hm) T.chart(c, { series: [ser(A, g.away, 'var(--am)'), ser(Hm, g.home, 'var(--sky)')], h: 190, zero: true, xfmt: function (x) { return T.day(T.dayN(Math.round(x))); }, xticks: function (x0, x1, W) { var out = [], step = W < 500 ? 14 : 7, d; for (d = Math.ceil(x0 / step) * step; d <= x1; d += step) out.push({ x: d, label: T.day(T.dayN(d)).slice(4) }); return out; }, yfmt: function (v) { return T.sg(v, 1); } }); } };
  }

  function playersPanel(tri) {
    var t = T.TM[tri]; if (!t) return '';
    var rs = t.roster.filter(function (r) { return r[1] > 0.02; }).slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 9), mx = 4;
    var s = '<table class="grid dense"><thead><tr><th>Player</th><th class="n" data-tip="Expected minutes at the next game">Min</th><th class="n">Plays</th><th class="n" data-tip="Net rating per 100">Net</th><th></th></tr></thead><tbody>';
    rs.forEach(function (r) {
      var p = T.P[r[0]], inj = t.inj && t.inj[r[0]], st = inj ? inj[0] : (r[5] && r[5] < 5 ? STATUS[r[5]] : ''), n = p ? T.net(p) : null;
      s += '<tr' + (p ? ' data-href="#/PLYR/' + r[0] + '"' : '') + '><td>' + (p ? T.plink(r[0], r[8]) : T.esc(r[8])) + (st ? ' <span class="tag ' + (/out/i.test(st) ? 'dn' : '') + '">' + T.esc(st) + '</span>' : '') + '</td><td class="n">' + (r[1] * 48).toFixed(0) + '</td><td class="n mu">' + T.pct(r[3]) + '</td><td class="n ' + T.cls(n, 0.05) + '">' + T.sg(n, 1) + '</td><td>' + (n != null ? T.dbar(n, mx, 60) : '') + '</td></tr>';
    });
    return T.panel({ title: tri + ' · key players', code: 'ROSTER', right: 'by expected minutes' + (t.asof ? ' · as of ' + T.day(t.asof) : ''), flush: 1, body: s + '</tbody></table>' });
  }

  function linesPanel(g) {
    var L = g.ln; if (!L || !L.lm) return '';
    var PER = ['Q1', 'Q2', 'Q3', 'Q4', '1st half', '2nd half'];
    var t1 = '<table class="grid dense"><thead><tr><th></th><th class="n">' + g.home + ' margin</th><th class="n">Total</th></tr></thead><tbody><tr><td><b>Game</b></td><td class="n">' + T.sg(L.m, 1) + '</td><td class="n">' + T.fx(L.t, 1) + '</td></tr>' +
      L.per.map(function (x, i) { return '<tr><td class="mu">' + PER[i] + '</td><td class="n">' + T.sg(x[0], 1) + '</td><td class="n">' + T.fx(x[1], 1) + '</td></tr>'; }).join('') + '</tbody></table>';
    var n = L.lm[1].length, mid = (n - 1) / 2, rows = '';
    for (var k = -5; k <= 5; k++) {
      var i = mid + k, pm = L.lm[1][i], pt = L.lt[1][i];
      rows += '<tr' + (k === 0 ? ' class="ctr"' : '') + '><td class="n">' + T.sg(L.lm[0] + k, 1) + '</td><td class="n">' + T.pct(pm) + '</td><td style="width:60px"><span class="pbar"><i style="flex:' + pm.toFixed(3) + ';background:var(--am)"></i><i style="flex:' + (1 - pm).toFixed(3) + ';background:var(--ln2)"></i></span></td><td class="n">' + T.fx(L.lt[0] + k, 1) + '</td><td class="n">' + T.pct(pt) + '</td><td style="width:60px"><span class="pbar"><i style="flex:' + pt.toFixed(3) + ';background:var(--sky)"></i><i style="flex:' + (1 - pt).toFixed(3) + ';background:var(--ln2)"></i></span></td></tr>';
    }
    var t2 = '<table class="grid dense"><thead><tr><th class="n">' + g.home + ' margin over</th><th class="n">Chance</th><th></th><th class="n">Total over</th><th class="n">Chance</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>';
    return T.panel({ title: 'Simulated lines', code: 'LINES', right: (L.n || 0).toLocaleString('en-US') + ' simulated games · ' + etDT(L.at), flush: 1, body: '<div class="two">' + '<div>' + t1 + '</div><div>' + t2 + '</div></div>' });
  }

  function propsPanel(g) {
    var L = g.ln; if (!L || !L.pl) return '';
    var cell = function (c) { return c ? '<td class="n" data-tip="Median ' + c[0] + '; chance of more than ' + c[1] + ' if he plays">' + T.fx(c[1], 1) + ' <span class="mu">' + T.pct(c[2]) + '</span></td>' : '<td class="n mu">' + D + '</td>'; };
    var s = '<table class="grid dense"><thead><tr><th>Player</th><th class="n">Min</th><th class="n">Pts</th><th class="n">Reb</th><th class="n">Ast</th><th class="n">3PM</th><th class="n">PRA</th></tr></thead><tbody>';
    L.pl.forEach(function (r) { var tri = r[2] === 0 ? g.home : g.away; s += '<tr><td>' + T.logo(tri) + ' ' + (T.P[r[0]] ? T.plink(r[0], r[1]) : T.esc(r[1])) + '</td><td class="n mu">' + Math.round(r[3]) + '</td>' + r.slice(4).map(cell).join('') + '</tr>'; });
    return T.panel({ title: 'Player projections', code: 'PROJ', right: '15+ expected minutes · line and chance over · ' + etDT(L.pat), flush: 1, body: s + '</tbody></table>' });
  }

  function renderTicket(el, id) {
    var r = recs(id);
    if (!r) { el.innerHTML = T.head('Game', 'GAME', D) + '<div class="empty">No game ' + T.esc(id) + ' in this build. <a class="am" href="#/GAME">Back to the slate</a></div>'; return; }
    var g = r.g, fin = r.fin, p = r.p, fx = g.fx || {}, awayWin = 1 - p, homeFav = p >= 0.5;
    var mid = '';
    if (fin) mid += '<div class="fin">' + g.away + ' ' + fin[4] + ' <span class="dim">–</span> ' + fin[3] + ' ' + g.home + '</div><div class="lab" style="margin-bottom:10px">Final · ' + (fin[3] > fin[4] ? g.home : g.away) + ' won</div>';
    mid += '<div class="ln1">' + line(r.m, g.home, g.away) + dm('game', g.id, 'm', { n: 1 }) + '</div><div class="ln2">' + (fin ? 'pre-game model line' : 'model line') + (fx.tot != null ? ' &nbsp;·&nbsp; total ' + fx.tot.toFixed(1) : '') + '</div>' + T.pbar(awayWin, g.away, g.home);
    mid += '<div class="tags">' + tag(r.locked) + (fin ? '<span class="tag">FINAL</span>' : '') + (T.H.meta.today === g.date && !fin ? '<span class="tag am">TODAY</span>' : '') + '</div>';
    var hero = '<section class="pn"><div class="hero">' + sideBlock(g.away, awayWin, true, !homeFav, dmAway(g.id)) + '<div class="mid">' + mid + '</div>' + sideBlock(g.home, p, false, homeFav, dm('game', g.id, 'p', { pct: true })) + '</div>' +
      '<div class="strip">' + [
        ['Tip', T.day(g.date) + ' ' + T.tipET(g.utc) + ' ET'],
        ['Win chance', (homeFav ? g.home : g.away) + ' ' + T.pct(Math.max(p, 1 - p), 1) + ' ' + (homeFav ? dm('game', g.id, 'p', { pct: true }) : dmAway(g.id))],
        ['Home margin', T.sg(r.m, 1) + ' ' + dm('game', g.id, 'm', { n: 1 })],
        ['Total', fx.tot != null ? fx.tot.toFixed(1) : D],
        ['Forecast', r.locked ? 'locked ' + etDT(g.made) : 'open'],
        ['Game id', g.id.replace(/^00/, '')]
      ].map(function (x) { return '<div><div class="lab">' + x[0] + '</div><div class="v">' + x[1] + '</div></div>'; }).join('') + '</div></section>';
    var tr = trendPanel(g), nt = fin ? '' : noteFor(g);
    el.innerHTML = T.head(g.away + ' @ ' + g.home, 'GAME', T.day(g.date) + ' · ' + T.tipET(g.utc) + ' ET', '<a class="tag" href="#/GAME">&larr; SLATE</a>') + hero +
      (nt ? '<p class="cap" style="margin:8px 2px 0"><b>Notes</b> &nbsp;' + nt + '</p>' : '') + '<div class="grid2" style="margin-top:10px">' + buildPanel(r) + movesPanel(r) + '</div>' +
      '<div class="grid2" style="margin-top:10px">' + tr.html + linesPanel(g) + '</div>' +
      '<div class="grid2" style="margin-top:10px">' + playersPanel(g.away) + playersPanel(g.home) + '</div>' +
      (propsPanel(g) ? '<div style="margin-top:10px">' + propsPanel(g) + '</div>' : '');
    tr.mount(el);
    if (!linesPanel(g)) { /* keep two columns balanced: trend alone spans full width */ var gr = tr.html && el.querySelectorAll('.grid2')[1]; if (gr) gr.style.gridTemplateColumns = '1fr'; }
  }
  function sideBlock(tri, pr, away, fav, mark) {
    var t = T.TM[tri] || {}, c = t.city ? t.city + ' ' + t.name : tri;
    return '<a class="side' + (away ? '' : ' r') + '" href="#/TEAM/' + tri + '">' + T.logo(tri, 'xl') + '<span class="nm">' + T.esc(c) + '<small>' + (t.w != null ? t.w + '–' + t.l : '') + (t.r ? ' · rating ' + T.sg(t.r[0], 1) + ' (#' + t.rank + ')' : '') + (t.pw ? ' · proj ' + t.pw.toFixed(1) + ' W' : '') + '</small></span><span class="pr' + (fav ? '' : ' lo') + '">' + Math.round(pr * 100) + '<span style="font-size:.4em;letter-spacing:0;margin-left:2px">%</span>' + (mark || '') + '</span></a>';
  }

  /* routes: #/GAME slate, #/GAME/results, #/GAME/model, #/GAME/<gameId> ticket,
     #/GAME/<TRI> or #/GAME/next/<TRI>: that team's next unplayed game (the command line's "DAL GAME") */
  function nextGame(tri) { var l = T.teamGames(tri); return l.length ? l[0].g.id : null; }
  T.view('GAME', {
    name: 'Games', desc: 'Slate, results and game tickets',
    render: function (el, args, ctx) {
      var a = args && args[0], tri;
      if (a && String(a).toLowerCase() === 'next' && args[1]) a = args[1];
      tri = a && T.TM[String(a).toUpperCase()] ? String(a).toUpperCase() : null;
      if (tri) {
        var id = nextGame(tri);
        if (!id) { el.innerHTML = T.head(tri + ' next game', 'GAME', D) + '<div class="empty">No unplayed game on file for ' + T.esc(tri) + '. <a class="am" href="#/GAME">Back to the slate</a></div>'; return; }
        if (ctx && ctx.replace) ctx.replace('#/GAME/' + id);   // keep the address a stable game link
        a = id;
      }
      var tabs = function (t) { if (ctx && ctx.replace) ctx.replace(t === 'slate' ? '#/GAME' : '#/GAME/' + t); };
      if (a === 'results' || a === 'model') renderSlate(el, a, tabs); else if (a) renderTicket(el, a); else renderSlate(el, null, tabs);
    }
  });
})();
