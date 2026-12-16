/* STRM — Streaming / waivers (6 Dec shell port). For a week (this / next): rank adds by games left × per-game projection ×
   P(play), in ESPN points or by the categories you need (Σ selected z × games). Ownership is ESPN's league-wide figure.
   The headline names the best add; when this week is nearly over it also names next week's. Day strip per player (dots on
   the week, back-to-backs joined, opponent softness underlined); games-left team row doubles as a team filter.
   State in the route: #/STRM/<tri>/<cat>/W1/own=50/day=3/espn|9cat. No player data in this file. */
(function () {
  'use strict';
  var CSS = [
    '.v-STRM [hidden] { display: none !important; }',
    '.v-STRM .stw { container: stw / inline-size; }',
    /* controls: one filter row above the table it scopes (no box), then the games-left team row */
    '.v-STRM .ctl { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 18px; margin: 0 0 12px; }',
    '.v-STRM .cg { display: inline-flex; align-items: center; gap: 8px; }',
    '.v-STRM .ctl .sp, .v-STRM .den .sp { flex: 1; }',
    '.v-STRM .in { width: 150px; }',
    '.v-STRM select.in { width: 76px; }',
    '.v-STRM .chips .chip { min-width: 38px; text-align: center; }',
    '.v-STRM .chips.dis .chip:not(.on) { color: var(--dim); }',
    '.v-STRM .mini { font: 600 var(--t-lab)/22px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); padding: 0 4px; cursor: pointer; }',
    '.v-STRM .mini:hover { color: var(--tx); }',
    '.v-STRM .lab { white-space: nowrap; }',
    '.v-STRM .den { display: flex; align-items: center; gap: 6px 10px; flex-wrap: wrap; margin: 0 0 24px; }',
    '.v-STRM .den .grp { display: inline-flex; align-items: center; gap: 1px; padding-right: 10px; border-right: 1px solid var(--ln); }',
    '.v-STRM .den .grp:last-child { border: 0; }',
    '.v-STRM .den .gn { font: 600 var(--t-meta) var(--mono); color: var(--tx); min-width: 26px; }',
    '.v-STRM .den .gn small { color: var(--mu); font-weight: 500; font-size: 10px; margin-left: 1px; }',
    '.v-STRM button.tl { position: relative; width: 26px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid transparent; border-radius: 2px; }',
    '.v-STRM button.tl:hover { background: var(--pn2); }',
    '.v-STRM button.tl.on { border-color: var(--am); background: var(--ac2); }',
    '.v-STRM button.tl.b::after { content: ""; position: absolute; right: 1px; top: 1px; width: 4px; height: 4px; border-radius: 50%; background: var(--tx2); }',
    '.v-STRM .den .lg { width: 18px; height: 18px; }',
    '.v-STRM .dl2 { display: inline-flex; flex-wrap: wrap; gap: 4px 10px; }',
    /* table */
    '.v-STRM table.grid td { height: 31px; padding: 2px 8px; }',
    '.v-STRM table.grid th { padding: 7px 8px 6px; }',
    '.v-STRM table.grid tr.tgrp th { padding: 4px 8px 3px; }',
    '.v-STRM table.grid th[data-sort] { cursor: pointer; }',
    '.v-STRM table.grid th[data-sort]:hover { color: var(--tx); }',
    '.v-STRM td.rk1 { font: 600 var(--t-meta) var(--mono); color: var(--tx2); text-align: right; width: 32px; }',
    '.v-STRM td.pl { font-weight: 500; max-width: 200px; overflow: hidden; text-overflow: ellipsis; }',
    '.v-STRM td.pl .tag { margin-left: 6px; font-size: 9.5px; line-height: 15px; padding: 0 4px; }',
    '.v-STRM td.ps { font: var(--t-meta) var(--mono); color: var(--mu); }',
    '.v-STRM tr.hl td { background: var(--ac2); }',
    /* day strip: a dot per game (opacity = P(plays), ring = played), back-to-backs joined, underline = opponent softness */
    '.v-STRM .ds { display: inline-flex; gap: 4px; vertical-align: middle; }',
    '.v-STRM .ds b { display: flex; flex-direction: column; align-items: center; gap: 3px; width: 14px; position: relative; font-weight: 400; }',
    '.v-STRM .ds i { width: 10px; height: 10px; border-radius: 50%; margin: 1px 0; background: var(--ac); }',
    '.v-STRM .ds b.no i { width: 3px; height: 3px; margin: 4px 0; background: var(--ln2); }',
    '.v-STRM .ds b.past i { background: transparent; box-shadow: inset 0 0 0 1px var(--mu); }',
    '.v-STRM .ds b.b2::before { content: ""; position: absolute; left: -6px; top: 6px; width: 8px; height: 1px; background: var(--ac); }',
    '.v-STRM .ds b.fin::before { background: var(--mu); }',
    '.v-STRM .ds b.sel { background: var(--ac2); }',
    '.v-STRM .ds u { width: 10px; height: 2px; text-decoration: none; background: var(--ln); }',
    '.v-STRM .ds b.no u { background: transparent; }',
    '.v-STRM th .dh { display: inline-flex; gap: 4px; }',
    '.v-STRM th .dh button { width: 14px; font: 600 10px var(--mono); color: var(--mu); text-align: center; padding: 0; line-height: 15px; border-radius: 2px; }',
    '.v-STRM th .dh button:hover { color: var(--tx); }',
    '.v-STRM th .dh button.td { color: var(--amt); }',
    '.v-STRM th .dh button.sel { background: var(--tx); color: var(--bg); }',
    '.v-STRM td.zt { padding: 2px 1px; width: 40px; }',
    '.v-STRM td.zt .zc { display: block; min-width: 0; width: 38px; margin: 0 auto; line-height: 22px; font-size: 11.5px; padding: 0 3px; }',
    '.v-STRM td.zt.nd .zc { opacity: .25; }',
    '.v-STRM th.nd { color: var(--dim); }',
    '.v-STRM td.rg { padding-left: 10px; padding-right: 10px; }',
    '.v-STRM td.soft { width: 104px; }',
    '.v-STRM td.soft .db { width: 50px; margin-right: 6px; }',
    '.v-STRM td.soft .gn { display: inline-block; width: 42px; text-align: right; font: var(--t-meta) var(--mono); }',
    '.v-STRM td.sc { width: 150px; }',
    '.v-STRM td.sc .sb { display: inline-block; width: 72px; height: 6px; border-radius: 1px; background: var(--track, var(--ln)); margin-right: 8px; vertical-align: 1px; position: relative; overflow: hidden; }',
    '.v-STRM td.sc .sb i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--ac); }',
    '.v-STRM td.sc b { font: 600 var(--t-num) var(--mono); display: inline-block; width: 50px; text-align: right; }',
    '.v-STRM td.tr3 { white-space: nowrap; }',
    '.v-STRM td.tr3 .m3 { display: inline-block; width: 34px; text-align: right; font: var(--t-num) var(--mono); }',
    '.v-STRM td.tr3 .d3 { display: inline-block; width: 44px; text-align: right; font: var(--t-meta) var(--mono); margin-right: 8px; }',
    '.v-STRM td.tr3 svg { vertical-align: middle; }',
    '.v-STRM td.vw { font: 600 var(--t-num) var(--mono); }',
    '.v-STRM .nx { margin: -6px 0 14px; }',
    '.v-STRM .nx a { color: var(--amt); white-space: nowrap; }',
    '.v-STRM .shw { margin: 12px 0 0; }',
    '.v-STRM .sxb > .honest { margin-top: 12px; }',
    '.v-STRM .foldb p { font: 13px/1.55 var(--sans); color: var(--tx2); margin: 6px 0; max-width: 92ch; }',
    '.v-STRM .foldb p b { color: var(--tx); font-weight: 600; }',
    /* widths: the page column (full page) and panes share these via the stw container */
    /* columns are dropped in JS by width (drops(): P(play) < 1350, z / FP range < 1250, Pos < 1000, B2B < 900, Opp soft < 800, day strip + per game < 640) so the group
       header row stays aligned; these rules only tighten what is left */
    '@container stw (max-width: 1000px) { .v-STRM td.soft .db { display: none; } .v-STRM td.soft { width: 56px; } }',
    '@container pane (max-width: 900px) {',
    '  .v-STRM .ctl { gap: 8px 12px; } .v-STRM .chips .chip { min-width: 0; padding: 0 5px; }',
    '  .v-STRM td.pl { max-width: 130px; } .v-STRM td.sc { width: 100px; } .v-STRM td.sc .sb { width: 34px; }',
    '  .v-STRM .in { width: 110px; } .v-STRM .dl2, .v-STRM .den > .lab:first-child { display: none; }',
    '}',
    '@container pane (max-width: 640px) { .v-STRM td.sc .sb { display: none; } .v-STRM td.sc { width: auto; } .v-STRM .sxb > .honest, .v-STRM .nx { display: none; } .v-STRM .ctl .lab, .v-STRM .den .lab { display: none; } }'
  ].join('\n');

  var DASH = T.DASH;
  var KEYS = {};
  T.CATS9.forEach(function (c) { KEYS[c.k] = c.k; });
  var ALIAS = { ft: 'ftp', fg: 'fgp', to: 'tov', '3pm': 'fg3', '3p': 'fg3', '3': 'fg3', pt: 'pts', rb: 'reb', as: 'ast', st: 'stl', bl: 'blk' };
  function catKey(s) { s = String(s).toLowerCase(); return KEYS[s] || ALIAS[s] || null; }
  var DL = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], DDOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var OWN = [[10, '<10%'], [25, '<25%'], [50, '<50%'], [75, '<75%'], [101, 'Any']];
  var LIMIT = 40;

  /* default week: this fantasy week, or the next one once this week has one or no slate days left */
  function slateLeft(w) { var td = T.today(), wk = T.W[w], seen = {}, n = 0; if (!wk) return 0; T.G.forEach(function (g) { if (g.d >= td && g.d >= wk.s && g.d <= wk.e && !g.f && !seen[g.d]) { seen[g.d] = 1; n++; } }); return n; }
  function defWeek() { var cw = Math.max(0, T.week()); return T.W[cw + 1] && slateLeft(cw) <= 1 ? cw + 1 : cw; }
  /* saved roster = side A of Matchup's localStorage ft.mtch, ignored when Matchup filled a preset itself (core's T.myRoster
     when it exists). Read-only. -> {pid: 1} or null */
  function rosterSet() {
    var r = null, o, set = {}, n = 0;
    try { if (typeof T.myRoster === 'function') r = T.myRoster(); } catch (e) { r = null; }
    if (typeof T.myRoster !== 'function') {
      try { o = JSON.parse(localStorage.getItem('ft.mtch') || 'null'); } catch (e2) { o = null; }
      if (o && Array.isArray(o.a) && o.src !== 'preset') r = o.a;
    }
    (Array.isArray(r) ? r : []).forEach(function (x) { var id = +(x && typeof x === 'object' ? (x.id || x.pid) : x); if (id && T.P[id] && !set[id]) { set[id] = 1; n++; } });
    return n ? set : null;
  }
  /* minutes trend from p.gl (actual game logs, oldest first): last 3 vs the up-to-7 before; core's T.minTrend when it exists */
  function trend(p) {
    if (typeof T.minTrend === 'function') { try { return T.minTrend(p); } catch (e) { /* fall through */ } }
    var gl = Array.isArray(p.gl) ? p.gl.filter(function (g) { return g && typeof g[3] === 'number' && isFinite(g[3]); }) : [];
    if (gl.length < 4) return null;
    var mean = function (a) { return a.reduce(function (x, v) { return x + v; }, 0) / a.length; };
    var l3 = gl.slice(-3), prev = gl.slice(-10, -3), df = l3.filter(function (g) { return typeof g[4] === 'number' && typeof g[5] === 'number'; }).map(function (g) { return g[4] - g[5]; });
    var a = mean(l3.map(function (g) { return g[3]; })), b = mean(prev.map(function (g) { return g[3]; }));
    return { l3min: a, prev7min: b, dmin: a - b, l3fpDiff: df.length ? mean(df) : null, mins: gl.map(function (g) { return g[3]; }) };
  }
  var RISE = 4;

  function parseArgs(args) {
    var S = { week: null, mode: 'espn', need: [], own: 50, team: '', q: '', day: null, sort: 'sc', asc: false, rise: false };
    (args || []).forEach(function (a) {
      var s = String(a), l = s.toLowerCase(), m, k;
      if (l === 'espn' || l === 'pts-mode') S.mode = 'espn';
      else if (l === 'rising') S.rise = true;
      else if (l === '9cat' || l === 'cat' || l === 'z') S.mode = '9cat';
      else if ((m = /^w(\d)$/.exec(l))) S.week = +m[1];
      else if (l === 'this' || l === 'next') S.week = Math.max(0, T.week()) + (l === 'next' ? 1 : 0);
      else if (l.indexOf('need=') === 0) { l.slice(5).split(',').forEach(function (x) { var c = catKey(x); if (c && S.need.indexOf(c) < 0) S.need.push(c); }); }
      else if (l.indexOf('own=') === 0) { var v = l.slice(4); S.own = v === 'any' ? 101 : (+v || 50); }
      else if ((m = /^day=(\d)$/.exec(l))) S.day = +m[1];
      else if (l.indexOf('q=') === 0) S.q = s.slice(2);
      else if (l.indexOf('sort=') === 0) { var q = l.slice(5).split('.'); S.sort = q[0] || 'sc'; S.asc = q[1] === 'a'; }
      else if (s.length === 3 && T.TM[s.toUpperCase()] && !catKey(s)) S.team = s.toUpperCase();
      else if ((k = catKey(l))) { if (S.need.indexOf(k) < 0) S.need.push(k); }
    });
    if (S.need.length) S.mode = '9cat';
    if (S.week == null || !T.W[S.week]) S.week = defWeek();
    return S;
  }
  function tokens(S) {
    var t = [], dw = defWeek();
    if (S.team) t.push(S.team);
    if (S.mode === '9cat') { t.push('9cat'); if (S.need.length) t.push('need=' + S.need.join(',')); }
    if (S.week !== dw) t.push('w' + S.week);
    if (S.rise) t.push('rising');
    if (S.own !== 50) t.push('own=' + (S.own > 100 ? 'any' : S.own));
    if (S.day != null) t.push('day=' + S.day);
    if (S.q) t.push('q=' + S.q);
    if (S.sort !== 'sc' || S.asc) t.push('sort=' + S.sort + (S.asc ? '.a' : ''));
    return t;
  }

  function dayIdx(d, ws) { return Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(ws + 'T12:00:00Z')) / 864e5); }
  /* opponent softness underline: green soft, red tough, rule colour neutral (theme variables, so Paper works) */
  function softCol(f) {
    if (f == null) return 'var(--ln)';
    if (Math.abs(f) <= 0.015) return 'var(--ln2)';
    return 'color-mix(in oklab, var(' + (f > 0 ? '--up' : '--dn') + ') ' + Math.round(Math.min(100, 35 + Math.abs(f) * 500)) + '%, transparent)';
  }

  /* per-week player schedule rows, keyed by data build + today */
  var PREP = { key: null, by: {} };
  function prep(week) {
    var key = T.meta.built + '|' + T.today();
    if (PREP.key !== key) PREP = { key: key, by: {} };
    if (PREP.by[week]) return PREP.by[week];
    var ws = T.W[week].s, td = T.today();
    var L = T.POOL.map(function (p) {
      var all = T.pgames(p, { week: week, remaining: false }), rem = all.filter(function (g) { return g.d >= td && !g.f; });
      var eg = 0, sf = 0, b2 = 0, byDay = {};
      rem.forEach(function (g) { var w = g.pp == null ? 1 : g.pp; eg += w; var f = T.TM[g.opp] ? T.TM[g.opp].fpar : 0; sf += (f || 0) * w; if (g.b2b) b2++; });
      all.forEach(function (g) { byDay[dayIdx(g.d, ws)] = g; });
      return { tr: trend(p), p: p, all: all, rem: rem, eg: eg, ng: rem.length, soft: eg ? sf / eg : null, b2: b2, byDay: byDay, own: p.espn && p.espn.own != null ? p.espn.own : null, hay: p.fn + ' ' + p.t.toLowerCase(), pp: rem.length ? eg / rem.length : 0 };
    });
    PREP.by[week] = L;
    return L;
  }

  function stripHtml(o, S) {
    var td = T.today(), h = '<span class="ds">';
    for (var i = 0; i < 7; i++) {
      var g = o.byDay[i], cls = '', st = '', tip = '', u = '';
      if (!g) { cls = 'no'; }
      else {
        var past = g.d < td || g.f, f = T.TM[g.opp] ? T.TM[g.opp].fpar : null;
        cls = past ? 'past' : '';
        if (g.b2b) cls += ' b2' + (past ? ' fin' : '');
        st = past ? '' : ' style="opacity:' + (0.3 + 0.7 * Math.min(1, g.pp == null ? 1 : g.pp)).toFixed(2) + '"';
        u = '<u style="background:' + softCol(f) + '"></u>';
        tip = T.day(g.d) + ' · ' + (g.home ? 'vs ' : '@ ') + g.opp + (g.b2b ? ' · back-to-back, 2nd night' : '') + (past ? ' · played / underway' : ' · P(plays) ' + T.pct(g.pp)) + (f != null ? ' · ' + g.opp + ' allow ' + (f >= 0 ? '+' : T.MINUS) + (Math.abs(f) * 100).toFixed(1) + '% ESPN pts vs avg (' + (f > 0.015 ? 'soft' : f < -0.015 ? 'tough' : 'neutral') + ')' : '');
      }
      if (S.day === i) cls += ' sel';
      h += '<b class="' + cls + '"' + (tip ? ' data-tip="' + T.esc(tip) + '"' : '') + '><i' + st + '></i>' + u + '</b>';
    }
    return h + '</span>';
  }

  function css() { if (!document.getElementById('css-STRM')) { var s = document.createElement('style'); s.id = 'css-STRM'; s.textContent = CSS; document.head.appendChild(s); } }

  T.view('STRM', {
    name: 'Streaming', desc: 'Waiver adds: schedule density x projection, category needs',
    render: function (root, args, ctx) {
      css();
      var S = parseArgs(args), cw = Math.max(0, T.week()), dw = defWeek(), ROS = rosterSet(), worst = null, items = null, scored = null, timer = 0, itemKey = '', wkSeen = -1, all = false, ro = null, rzt = 0, tier = '';

      function needCats() { return S.need.length ? S.need : T.CATS9.map(function (c) { return c.k; }); }
      function score(o) {
        if (S.mode === 'espn') {
          var v = 0; o.rem.forEach(function (g) { var pr = T.proj(o.p, g.i); v += (g.pp == null ? 1 : g.pp) * (pr ? pr.fp : o.p.fp); });
          return { s: v, pg: o.eg ? v / o.eg : 0 };
        }
        var z = needCats().reduce(function (a, k) { return a + (o.p.z[k] || 0); }, 0);
        return { s: z * o.eg, pg: z };
      }
      function pool(o) { return !(ROS && ROS[o.p.id]) && !(o.own != null && o.own >= S.own); }
      function avail(o) { return pool(o) && o.ng > 0 && o.eg >= 0.25; }
      function needTxt() { return S.need.length && S.need.length < T.CATS9.length ? UI.list(S.need.map(function (k) { return T.cat(k) ? T.cat(k).l : k; })) : 'all nine categories'; }
      function wkName(w) { return w === cw ? 'this week' : w === cw + 1 ? 'next week' : 'the week of ' + T.day(T.W[w].s).slice(4); }

      function ctlHtml() {
        var wks = [cw, cw + 1].filter(function (i) { return T.W[i]; }), wl = wks.map(function (i) { return [i, i === cw ? 'This week' : 'Next week']; });
        if (wks.indexOf(S.week) < 0) wl.push([S.week, T.day(T.W[S.week].s).slice(4)]);
        var cats = T.CATS9.map(function (c) { var on = S.need.indexOf(c.k) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-need="' + c.k + '" aria-pressed="' + on + '">' + c.l + '</button>'; }).join('');
        return '<div class="ctl" role="toolbar" aria-label="Streaming options">' +
          '<span class="cg">' + UI.seg('week', S.week, wl, 'Week') + '</span>' +
          '<span class="cg"><span class="lab">League</span>' + UI.seg('mode', S.mode, [['espn', 'ESPN points'], ['9cat', '9-cat needs']], 'League scoring') + '</span>' +
          '<span class="cg"><span class="lab" data-tip="Select the categories you need; score = sum of their z × expected games. None selected = all nine. Picking one switches to 9-cat needs.">Need</span><span class="chips' + (S.mode === '9cat' ? '' : ' dis') + '">' + cats + '</span><button type="button" class="mini" data-act="all">All</button><button type="button" class="mini" data-act="none">Clear</button></span>' +
          '<span class="sp"></span>' +
          '<span class="cg"><button type="button" class="chip' + (S.rise ? ' on' : '') + '" data-act="rise" aria-pressed="' + S.rise + '" data-tip="Keep only players whose actual minutes over their last 3 games are ' + RISE + '+ above their previous 7 (game logs through ' + T.esc(T.day(T.meta.sim_thru)) + ')">Minutes rising</button></span>' +
          '<span class="cg"><span class="lab" data-tip="ESPN league-wide ownership %, not your league. Under 50% is a rough guide to likely available.">ESPN owned</span>' + UI.seg('own', S.own, OWN, 'ESPN ownership') + '</span>' +
          '</div><div class="den"><span class="lab" data-tip="Team games not yet played in the chosen week. Click a logo to filter by team; a dot marks a team with a back-to-back.">Games left</span><span class="dl2"></span><span class="sp"></span>' +
          '<span class="cg"><label class="lab" for="st-team">Team</label><select class="in" id="st-team" data-f="team"><option value="">All</option>' + Object.keys(T.TM).sort().map(function (t) { return '<option' + (t === S.team ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></span>' +
          '<span class="cg"><input class="in" data-f="q" aria-label="Filter by name or team" placeholder="Name or team" autocomplete="off" spellcheck="false" value="' + T.esc(S.q) + '"></span>' +
          '<button type="button" class="tag" data-act="day"' + (S.day == null ? ' hidden' : '') + '>' + (S.day == null ? '' : DDOW[S.day] + ' only ×') + '</button>' +
          '</div>';
      }

      function denHtml() {
        var by = {};
        Object.keys(T.TM).sort().forEach(function (tri) {
          var gs = T.teamSched(tri, { week: S.week }), n = gs.length, b = gs.filter(function (g) { return g.b2b; }).length;
          (by[n] = by[n] || []).push({ tri: tri, n: n, b: b, soft: gs.length ? gs.reduce(function (a, g) { return a + ((T.TM[g.opp] || {}).fpar || 0); }, 0) / gs.length : 0 });
        });
        return Object.keys(by).map(Number).sort(function (a, b) { return b - a; }).map(function (n) {
          return '<span class="grp"><span class="gn">' + n + '<small>G</small></span>' + by[n].map(function (x) {
            return '<button type="button" class="tl' + (x.b ? ' b' : '') + (S.team === x.tri ? ' on' : '') + '" data-team="' + x.tri + '" aria-pressed="' + (S.team === x.tri) + '" aria-label="' + x.tri + ', ' + x.n + ' games left" data-tip="' + T.esc(x.tri + ' · ' + x.n + ' games left' + (x.b ? ' · ' + x.b + ' back-to-back night' + (x.b > 1 ? 's' : '') : '') + ' · opponents ' + (x.soft >= 0 ? 'soft +' : 'tough ' + T.MINUS) + (Math.abs(x.soft) * 100).toFixed(1) + '%') + '">' + T.logo(x.tri, '', '') + '</button>';
          }).join('') + '</span>';
        }).join('');
      }

      /* columns: {k, l, g, sort, cls (th), tcl (td), tip, td(o, r, max)} */
      function columns(drop) {
        var cm = S.mode === '9cat', need = needCats(), C = [], ws = T.W[S.week].s, today = T.today();
        var days = DL.map(function (l, i) { var d = new Date(Date.parse(ws + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10); return '<button type="button" data-day="' + i + '" class="' + (d === today ? 'td ' : '') + (S.day === i ? 'sel' : '') + '" aria-pressed="' + (S.day === i) + '" aria-label="' + T.esc(T.day(d)) + ': only players with a game that day" data-tip="' + T.esc(T.day(d) + ' · click to keep only players with a game that day') + '">' + l + '</button>'; }).join('');
        C.push({ k: 'rk', l: '#', sort: 'sc', cls: 'n', tcl: 'rk1', tip: 'Rank by score among available players (ownership filter)', td: function (o, r) { return r == null ? DASH : r; } });
        C.push({ k: 'pl', l: 'Player', sort: 'n', tcl: 'pl', td: function (o) { return T.esc(o.p.n) + T.stag(o.p); } });
        C.push({ k: 'tm', l: 'Tm', sort: 't', td: function (o) { return T.tlink(o.p.t); } });
        C.push({ k: 'ps', l: 'Pos', tcl: 'ps', td: function (o) { return T.esc(o.p.pos); } });
        C.push({ k: 'own', l: 'Own', g: 'Availability', sort: 'own', cls: 'n', tcl: 'n', tip: 'ESPN league-wide ownership %, not your league', td: function (o) { return o.own == null ? '<span class="mu" data-tip="No ESPN entry: counted as available">n/a</span>' : (o.own < 10 ? o.own.toFixed(1) : Math.round(o.own)) + '%'; } });
        C.push({ k: 'pp', l: 'P(play)', g: 'Availability', sort: 'pp', cls: 'n', tcl: 'n', tip: 'Mean P(plays) over his remaining games this week (injury feed, Desk, roster model, else 0.9)', td: function (o) { return '<span data-tip="availability source: ' + T.esc(o.p.avsrc || DASH) + '">' + (o.ng ? Math.round(o.pp * 100) + '%' : DASH) + '</span>'; } });
        C.push({ k: 'g', l: 'G', g: 'Schedule', sort: 'g', cls: 'n', tcl: 'n', tip: 'Expected games left in the week: scheduled games not yet played × P(plays) each game, then / scheduled', td: function (o) { return o.ng ? o.eg.toFixed(1) + '<span class="mu"> /' + o.ng + '</span>' : '<span class="mu">0</span>'; } });
        C.push({ k: 'ds', l: '<span class="dh">' + days + '</span>', g: 'Schedule', tip: 'Game days (dot opacity = P(plays); ring = already played; joined dots = back-to-back; underline = opponent softness: green soft, red tough)', td: function (o) { return o.strip; } });
        C.push({ k: 'b2', l: 'B2B', g: 'Schedule', sort: 'b2', cls: 'n', tcl: function (o) { return 'n' + (o.b2 ? '' : ' mu'); }, tip: 'Remaining games on the second night of a back-to-back', td: function (o) { return o.b2; } });
        C.push({ k: 'soft', l: 'Opp soft', g: 'Schedule', sort: 'soft', cls: 'n', tcl: 'soft n', tip: 'Mean of the opponents\' fpar: ESPN points allowed per game vs league average over their last 10 games; green = soft', td: function (o) { return o.soft == null ? '<span class="mu">' + DASH + '</span>' : T.dbar(o.soft, 0.1) + '<span class="gn ' + T.cls(o.soft, 0.01) + '">' + (o.soft >= 0 ? '+' : T.MINUS) + (Math.abs(o.soft) * 100).toFixed(1) + '%</span>'; } });
        C.push({ k: 'pg', l: cm ? 'Σz' : 'FP', g: 'Per game', sort: 'pg', cls: 'n', tcl: 'n', tip: cm ? 'Sum of the needed categories\' z per game played' : 'ESPN default points per game played (sim projection)', td: function (o) { return cm ? T.sg(o.sc.pg, 1) : T.fx(o.sc.pg, 1); } });
        if (cm) T.CATS9.forEach(function (c) { var on = need.indexOf(c.k) >= 0; C.push({ k: c.k, l: c.l, g: 'Per game', sort: c.k, cls: 'n zh' + (on ? '' : ' nd'), tcl: 'zt' + (on ? '' : ' nd'), tip: c.l + ' z per game' + (on ? '' : ' (not a need: left out of the score)'), td: function (o) { return T.zcell(o.p.z[c.k], { max: 3, n: 1 }); } }); });
        else C.push({ k: 'rg', l: 'FP in a game' + UI.ridgeAxis(0, 80, 120), g: 'Per game', tcl: 'rg', tip: 'ESPN points in a game he plays (sim histogram, drawn as on Today and Rankings): shaded 10–90%, tick = median; dashed violet = ESPN season projection. Axis 0–80 FP.', td: function (o) { return UI.ridge(o.p, { lo: 0, hi: 80, w: 120, h: 22 }); } });
        var ag = drop.indexOf('fl3') >= 0 ? 'Actual' : 'Actual, through ' + T.day(T.meta.sim_thru).slice(4);   // one column cannot carry the long label
        C.push({ k: 'ml3', l: 'Min L3', g: ag, sort: 'ml3', cls: 'n', tcl: 'tr3', tip: 'Actual minutes: mean of his last 3 games, the change vs the (up to 7) games before, and his last 10 games as a line (0–42 min). Sorts by the change. Game logs through ' + T.day(T.meta.sim_thru) + ' (retrodictive).', td: function (o) {
          var t = o.tr; if (!t) return '<span class="mu" data-tip="Fewer than 4 logged games">' + DASH + '</span>';
          var c = t.dmin >= RISE ? 'up' : t.dmin <= -RISE ? 'dn' : 'mu';
          return '<span data-tip="' + T.esc('Last 3: ' + t.l3min.toFixed(1) + ' min · previous ' + (t.mins.length - 3 > 7 ? 7 : t.mins.length - 3) + ': ' + t.prev7min.toFixed(1) + ' min · last ' + t.mins.length + ' games: ' + t.mins.map(function (v) { return Math.round(v); }).join(', ')) + '"><span class="m3">' + t.l3min.toFixed(1) + '</span><span class="d3 ' + c + '">' + T.sg(t.dmin, 1) + '</span>' + (drop.indexOf('spk') >= 0 ? '' : T.spark(t.mins, { w: 52, h: 16, lo: 0, hi: 42, color: c === 'up' ? 'var(--up)' : c === 'dn' ? 'var(--dn)' : 'var(--mu)' })) + '</span>';
        } });
        C.push({ k: 'fl3', l: 'FP L3 vs proj', g: ag, sort: 'fl3', cls: 'n', tcl: 'n', tip: 'Actual ESPN points minus the sim\'s projection for the same games, mean of his last 3 (retrodictive). Positive = he has been beating the projection.', td: function (o) {
          var v = o.tr ? o.tr.l3fpDiff : null; return v == null ? '<span class="mu">' + DASH + '</span>' : '<span class="' + T.cls(v, 0.5) + '">' + T.sg(v, 1) + '</span>';
        } });
        C.push({ k: 'sc', l: cm ? 'Σz × G' : 'FP × G', g: 'Score', sort: 'sc', tcl: 'sc', tip: 'Score: games left × per-game projection × P(play); bar relative to the best available', td: function (o, r, max) { return '<span class="sb"><i style="width:' + Math.max(0, Math.min(100, o.sc.s / max * 100)).toFixed(0) + '%"></i></span><b>' + (cm ? T.sg(o.sc.s, 1) : T.fx(o.sc.s, 1)) + '</b>'; } });
        if (ROS && worst) C.push({ k: 'vw', l: 'vs your worst', g: 'Score', sort: 'vw', cls: 'n', tcl: 'n vw', tip: 'Add score minus the lowest ' + wkName(S.week) + ' score on your Matchup roster (' + worst.o.p.n + ', ' + (cm ? T.sg(worst.s, 1) : T.fx(worst.s, 1)) + '). Positive = the add outscores him over the week.', td: function (o) { var v = o.sc.s - worst.s; return '<span class="' + T.cls(v, cm ? 0.05 : 0.5) + '">' + T.sg(v, 1) + '</span>'; } });
        return C.filter(function (c) { return drop.indexOf(c.k) < 0; });
      }
      /* column keys left out at a given table width (px) */
      function drops(w) {
        var d = [];
        if (w < 1350) d.push('pp');
        if (w < 1500 && S.mode === '9cat') { d.push('b2', 'fl3', 'pp', 'spk', 'ps'); if (ROS) d.push('soft'); }   // nine z columns: Min L3 keeps its number and change, loses the line
        else if (w < 1500 && ROS) d.push('b2');   // 'vs your worst' takes its room; the day strip still joins back-to-backs
        if (w < 1250) d = d.concat(T.CATS9.map(function (c) { return c.k; }), ['rg', 'fl3']);
        if (w < 1100) d.push('ml3');
        if (w < 1000) d.push('ps');
        if (w < 900) d.push('b2');
        if (w < 800) d.push('soft');   // the day strip's underline still shows opponent softness
        if (w < 640) d.push('ds', 'pg');
        return d;
      }
      function headHtml(C) {
        var runs = [];
        C.forEach(function (c) { var g = c.g || ''; if (runs.length && runs[runs.length - 1][0] === g) runs[runs.length - 1][1]++; else runs.push([g, 1]); });
        return '<thead><tr class="tgrp">' + runs.map(function (r) { return '<th' + (r[0] ? ' class="g"' : '') + ' colspan="' + r[1] + '" scope="colgroup">' + T.esc(r[0]) + '</th>'; }).join('') + '</tr><tr>' + C.map(function (c) {
          var on = !!c.sort && S.sort === c.sort && c.k !== 'rk', cl = [c.cls || '', on ? 'on' : '', on && S.asc ? 'asc' : ''].filter(Boolean).join(' '), ax = c.l.indexOf('<span class="ax">');
          return '<th scope="col" data-k="' + c.k + '"' + (cl ? ' class="' + cl + '"' : '') + (c.sort ? ' data-sort="' + c.sort + '" aria-sort="' + (on ? (S.asc ? 'ascending' : 'descending') : 'none') + '"' : '') + (c.tip ? ' data-tip="' + T.esc(c.tip) + '"' : '') + '>' +
            (c.sort ? '<button type="button" class="thb">' + (ax >= 0 ? c.l.slice(0, ax) : c.l) + '</button>' + (ax >= 0 ? c.l.slice(ax) : '') : c.l) + '</th>';
        }).join('') + '</tr></thead>';
      }
      function rowHtml(o, C, r, max) {
        var h = '<tr data-href="#/PLYR/' + o.p.id + '" data-pid="' + o.p.id + '">';
        for (var i = 0; i < C.length; i++) { var c = C[i], cl = typeof c.tcl === 'function' ? c.tcl(o) : c.tcl; h += '<td data-k="' + c.k + '"' + (cl ? ' class="' + cl + '"' : '') + '>' + c.td(o, r, max) + '</td>'; }
        return h + '</tr>';
      }

      function sortVal(o, k) {
        switch (k) {
          case 'n': return o.p.fn; case 't': return o.p.t;
          case 'own': return o.own == null ? -1 : o.own; case 'g': return o.eg; case 'b2': return o.b2;
          case 'soft': return o.soft == null ? -9 : o.soft; case 'pp': return o.pp; case 'pg': return o.sc.pg;
          case 'sc': case 'vw': return o.sc.s;
          case 'ml3': return o.tr ? o.tr.dmin : -99; case 'fl3': return o.tr && o.tr.l3fpDiff != null ? o.tr.l3fpDiff : -99;
          default: return o.p.z[k] == null ? -99 : o.p.z[k];
        }
      }

      function label() { return 'Best adds <i>· ' + (S.mode === '9cat' ? '9-cat needs: ' + needTxt() : 'ESPN points') + ' · ' + wkName(S.week) + '</i>'; }
      function ownTxt(o) { return o.own == null ? 'no ESPN entry' : (o.own < 10 ? o.own.toFixed(1) : Math.round(o.own)) + '% owned'; }
      function gTxt(eg) { return eg.toFixed(1) + ' expected game' + (Math.abs(eg - 1) < 0.05 ? '' : 's'); }
      function risers(L) {
        var R = L.filter(function (o) { return o.tr && o.tr.dmin >= RISE && o.tr.l3min >= 15; }).sort(function (a, b) { return b.tr.dmin - a.tr.dmin; }).slice(0, 2);
        return R.length ? ' Risers: ' + UI.list(R.map(function (o) { return '<b>' + T.esc(o.p.n) + '</b> (' + T.sg(o.tr.dmin, 1) + ' min, to ' + o.tr.l3min.toFixed(1) + ')'; })) + ' over their last 3 games.' : '';
      }
      function weekLead() {
        if (dw === cw || S.week !== dw) return '';
        var td = T.today(), n = slateLeft(cw);
        return 'Week of ' + T.day(T.W[S.week].s).slice(4) + ' (' + (td >= T.W[cw].e ? (n ? 'this week ends tonight' : 'this week ends today') : n ? 'this week has one slate day left' : 'this week has no games left') + '): ';
      }
      function headline(best, filtered) {
        if (!best) return 'No streamers match: loosen the ownership filter or clear the team / day filter.';
        var nm = '<b>' + T.esc(best.p.n) + '</b>', tail = ' (' + best.p.t + ', ' + ownTxt(best) + ').';
        if (S.mode === '9cat') return nm + ' adds the most ' + (S.need.length && S.need.length < T.CATS9.length ? needTxt() : 'across all nine cats') + (filtered ? ' here' : '') + ': ' + T.sg(best.sc.s, 1) + ' Σz × G from ' + gTxt(best.eg) + tail;
        return nm + ' is the best add' + (filtered ? ' here' : '') + ': ' + T.fx(best.sc.s, 1) + ' FP from ' + gTxt(best.eg) + tail;
      }
      /* this week nearly over: name next week's best add too */
      function nextNote() {
        if (S.week !== cw || !T.W[cw + 1]) return '';
        if (dw !== cw) return '<p class="honest nx">This week is all but over, so Streaming opens on next week. <a href="' + T.href('STRM', tokens({ week: dw, mode: S.mode, need: S.need, own: S.own, team: S.team, q: '', day: null, sort: 'sc', asc: false, rise: S.rise })) + '">Next week ›</a></p>';
        var td = T.today(), left = dayIdx(T.W[cw].e, td) + 1;
        if (left > 2) return '';
        var L = prep(cw + 1).filter(function (o) { return avail(o) && (!S.team || o.p.t === S.team); }).map(function (o) { return { o: o, s: score(o) }; }).sort(function (a, b) { return b.s.s - a.s.s; }), b = L[0];
        if (!b) return '';
        var dn = []; for (var i = 0; i < left; i++) dn.push(DDOW[dayIdx(td, T.W[cw].s) + i]);
        return '<p class="honest nx">Only ' + UI.list(dn) + ' ' + (left === 1 ? 'is' : 'are') + ' left this week. Next week' + (S.team ? ' on ' + S.team : '') + ', <b>' + T.esc(b.o.p.n) + '</b> leads with ' +
          (S.mode === '9cat' ? T.sg(b.s.s, 1) + ' Σz × G' : T.fx(b.s.s, 0) + ' FP') + ' from ' + gTxt(b.o.eg) + ' (' + b.o.ng + ' scheduled). <a href="' + T.href('STRM', tokens({ week: cw + 1, mode: S.mode, need: S.need, own: S.own, team: S.team, q: '', day: null, sort: 'sc', asc: false })) + '">Next week ›</a></p>';
      }

      function refresh(full) {
        var key = [S.week, S.mode, S.mode === '9cat' ? S.need.join() : '', S.day].join('|');
        if (!items || wkSeen !== S.week) { items = prep(S.week); wkSeen = S.week; scored = null; }
        if (key !== itemKey || !scored) {
          items.forEach(function (o) { o.sc = score(o); o.strip = null; });
          worst = null;
          if (ROS) items.forEach(function (o) { if (ROS[o.p.id] && (!worst || o.sc.s < worst.s)) worst = { o: o, s: o.sc.s }; });
          scored = true; itemKey = key; full = true;
        }
        var q = S.q.trim().toLowerCase(), filtered = !!(S.team || S.day != null || q || S.rise), L = items.filter(function (o) {
          if (!avail(o)) return false;
          if (S.rise && !(o.tr && o.tr.dmin >= RISE)) return false;
          if (S.team && o.p.t !== S.team) return false;
          if (S.day != null && !(o.byDay[S.day] && o.byDay[S.day].d >= T.today() && !o.byDay[S.day].f)) return false;
          if (q && !q.split(/\s+/).every(function (w) { return o.hay.indexOf(w) >= 0; })) return false;
          return true;
        });
        var m = S.asc ? 1 : -1, k = S.sort, rankOrder = items.filter(function (o) { return pool(o) && o.ng; }).sort(function (a, b) { return b.sc.s - a.sc.s; }), rk = {};
        rankOrder.forEach(function (o, i) { rk[o.p.id] = i + 1; });
        var best = L.slice().sort(function (a, b) { return b.sc.s - a.sc.s; })[0];
        L = L.slice().sort(function (a, b) { var x = sortVal(a, k), y = sortVal(b, k); return (x < y ? -1 : x > y ? 1 : 0) * m || b.sc.s - a.sc.s; });
        var max = Math.max.apply(null, [1e-9].concat(rankOrder.slice(0, 1).map(function (o) { return o.sc.s; })));
        var dr = drops(root.querySelector('.stw').clientWidth || 1460), C = columns(dr), tbl = root.querySelector('table.stt');
        if (dr.join() !== tier) { tier = dr.join(); full = true; }
        if (full || !tbl.firstChild) tbl.innerHTML = headHtml(C) + '<tbody></tbody>';
        var lim = all || filtered ? L.length : Math.min(L.length, LIMIT), parts = [];
        for (var i = 0; i < lim; i++) { var o = L[i]; if (!o.strip) o.strip = stripHtml(o, S); parts.push(rowHtml(o, C, rk[o.p.id], max)); }
        tbl.tBodies[0].innerHTML = parts.join('') || '<tr><td colspan="' + C.length + '" class="mu" style="text-align:center;padding:24px">No streamers match: loosen the ownership filter or clear the team / day filter.</td></tr>';
        root.querySelector('.shw').innerHTML = lim < L.length ? '<button type="button" class="tag" data-act="more">Show all ' + L.length + '</button>' : '';
        root.querySelector('.cnt').innerHTML = '<b>' + L.length + '</b> available · ' + (ROS ? '<span data-tip="Players on your saved Matchup roster are left out of the pool">' + Object.keys(ROS).length + ' on your roster hidden</span> · ' : '') + T.weekLabel(S.week) + ' · games from ' + T.day(T.range({ week: S.week }).from).slice(4) + (T.W[S.week] ? ' ' + T.cupMeta(T.range({ week: S.week }).from, T.W[S.week].e) : '');
        root.querySelector('#strm-main .sxl').innerHTML = label();
        root.querySelector('#strm-main .sxhl').innerHTML = weekLead() + headline(best, filtered) + risers(L);
        root.querySelector('.nxw').innerHTML = nextNote();
        root.querySelector('.dl2').innerHTML = denHtml();
      }
      function sync() { ctx.replace(T.href('STRM', tokens(S))); }
      function setSeg(name, v) { var el = root.querySelector('[data-seg="' + name + '"]'); if (el) Array.prototype.forEach.call(el.children, function (b) { var on = String(b.dataset.v) === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
      function syncUI() {
        setSeg('week', S.week); setSeg('mode', S.mode); setSeg('own', S.own);
        var ch = root.querySelector('.chips'); ch.classList.toggle('dis', S.mode !== '9cat');
        Array.prototype.forEach.call(ch.children, function (b) { var on = S.need.indexOf(b.dataset.need) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        var rb = root.querySelector('[data-act=rise]'); if (rb) { rb.classList.toggle('on', S.rise); rb.setAttribute('aria-pressed', S.rise); }
        var dm = root.querySelector('[data-act=day]'); dm.hidden = S.day == null; if (S.day != null) dm.textContent = DDOW[S.day] + ' only ×';
        root.querySelector('[data-f=team]').value = S.team;
      }
      function change(full) { syncUI(); refresh(full !== false); sync(); }

      root.innerHTML = T.page({
        crumbs: ['Streaming'], title: 'Streaming',
        sub: T.asof('proj') + T.asof('sched') + T.asof('inj') + T.asof('espn')
      }) + ctlHtml() +
        '<div class="stw">' + UI.section({
          id: 'strm-main', label: label(), meta: '<span class="cnt"></span>', head: '&nbsp;',
          body: '<div class="nxw"></div><div class="tw"><table class="grid dense stt"></table></div><div class="shw"></div>' +
            '<p class="honest"><b>Ownership is ESPN\'s league-wide %</b> (pulled ' + T.esc(T.day(T.meta.espn_asof)) + '), not your league: check your real free-agent list. Score = games left × projection from latest sim run (through ' + T.esc(T.day(T.meta.sim_thru)) + ') × P(play). Min L3 and FP L3 vs proj are actual game logs through ' + T.esc(T.day(T.meta.sim_thru)) + ' <span class="retro">RETRO</span>.</p>'
        }) + '</div>' +
        UI.fold({
          id: 'strm-method', label: 'How the score works', body:
            '<p><b>Score.</b> For each of his games not yet played in the week: P(plays) × his per-game projection (ESPN points, or the sum of the z of the categories you need), summed. Availability comes from the injury feed, else the Desk, else the roster model, else 0.9; the P(play) cell\'s tooltip names the source. Players under 0.25 expected games are hidden.</p>' +
            '<p><b>Category needs.</b> Pick the categories you are chasing; none picked means all nine. z is per game against the top-156 pool, so most streamers are negative: read the order, not the sign.</p>' +
            '<p><b>Day strip.</b> One mark per day, Monday to Sunday: a filled dot is a game still to play (fainter = lower P(plays)), a ring is a game already played or underway, joined dots are a back-to-back, and the underline is the opponent: green allows more ESPN points than average over its last 10 games, red fewer. Click a day letter to keep only players who play that day.</p>' +
            '<p><b>Minutes trend.</b> Min L3 is his mean actual minutes over his last 3 games; the signed figure is the change from the (up to 7) games before, and the line is his last 10 games on a 0–42 minute scale. FP L3 vs proj is actual ESPN points minus the sim\'s projection for those 3 games. Minutes rising keeps changes of +' + RISE + ' or more. These are game logs (retrodictive), not projections; the headline names risers who reached 15+ minutes.</p>' +
            (ROS ? '<p><b>Your roster.</b> Players on the roster saved in Matchup are left out, and vs your worst is the add\'s score minus the lowest score on that roster for the same week.</p>' : '') +
            '<p><b>Ownership.</b> ESPN\'s public league-wide figure, not your league\'s rosters. Players with no ESPN entry show n/a and count as available.</p>'
        });
      refresh(true);
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { clearTimeout(rzt); rzt = setTimeout(function () { var w = root.querySelector('.stw'); if (w && w.clientWidth && document.body.contains(w) && drops(w.clientWidth).join() !== tier) refresh(true); }, 60); }); ro.observe(root.querySelector('.stw')); }

      function onClick(e) {
        var b = e.target.closest('[data-seg] button'), t;
        if (b && root.contains(b)) {
          var n = b.parentNode.dataset.seg, v = b.dataset.v;
          if (n === 'week') { S.week = +v; S.day = null; } else if (n === 'mode') S.mode = v; else if (n === 'own') S.own = +v;
          change(n === 'mode' || n === 'week'); return;
        }
        if ((b = e.target.closest('[data-need]'))) {
          var k = b.dataset.need, i = S.need.indexOf(k);
          if (i >= 0) S.need.splice(i, 1); else S.need.push(k);
          S.mode = '9cat'; change(true); return;
        }
        if ((b = e.target.closest('[data-act]'))) {
          var a = b.dataset.act;
          if (a === 'more') { all = true; refresh(false); return; }
          if (a === 'rise') { S.rise = !S.rise; all = false; change(false); return; }
          if (a === 'all') { S.need = T.CATS9.map(function (c) { return c.k; }); S.mode = '9cat'; } else if (a === 'none') S.need = []; else if (a === 'day') S.day = null;
          change(true); return;
        }
        if ((b = e.target.closest('[data-team]'))) { S.team = S.team === b.dataset.team ? '' : b.dataset.team; change(false); return; }
        if ((b = e.target.closest('[data-day]'))) { var d = +b.dataset.day; S.day = S.day === d ? null : d; change(true); return; }
        if ((t = e.target.closest('th[data-sort]'))) {
          var sk = t.dataset.sort;
          if (S.sort === sk) S.asc = !S.asc; else { S.sort = sk; S.asc = sk === 'n' || sk === 't'; }
          change(true);
          var nb = root.querySelector('th[data-sort="' + sk + '"]:not([data-k=rk]) .thb'); if (nb && e.detail === 0) nb.focus();   // keyboard sort keeps focus
          return;
        }
      }
      function onInput(e) {
        var el = e.target;
        if (el.dataset.f === 'team') { S.team = el.value; change(false); }
        else if (el.dataset.f === 'q') { clearTimeout(timer); timer = setTimeout(function () { S.q = el.value; refresh(false); sync(); }, 110); }
      }
      root.addEventListener('click', onClick);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onInput);
      return function () { clearTimeout(timer); clearTimeout(rzt); if (ro) ro.disconnect(); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); };
    }
  });
})();
