/* STRM — Streaming / waivers. For a week (this / next): rank adds by games left × per-game projection × P(play),
   in ESPN points or by the categories you need (Σ selected z × games). Ownership is ESPN's league-wide figure.
   Day strip per player (dots on the week, back-to-backs joined, opponent softness underlined). State in the route:
   #/STRM/<tri>/<cat>/W1/own=50/day=3/espn|9cat. No player data in this file. */
(function () {
  'use strict';
  var CSS = [
    '.v-STRM > div { height: 100%; }',
    '.v-STRM [hidden] { display: none !important; }',
    '.v-STRM .st { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }',
    '.v-STRM .vh { margin-bottom: 0; flex: none; }',
    '.v-STRM .ctl { flex: none; display: flex; flex-direction: column; gap: 7px; padding: 8px 10px; background: var(--pn); border: 1px solid var(--ln); }',
    '.v-STRM .cr { display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; }',
    '.v-STRM .cg { display: inline-flex; align-items: center; gap: 7px; }',
    '.v-STRM .cg .lab { font-size: 9px; }',
    '.v-STRM .cr .sp { flex: 1; }',
    '.v-STRM .cr .in { width: 140px; }',
    '.v-STRM select.in { width: 74px; padding: 0 4px; }',
    '.v-STRM .chips .chip { min-width: 40px; text-align: center; }',
    '.v-STRM .chips.dis .chip { opacity: .45; }',
    '.v-STRM .mini { font: 600 9.5px/20px var(--mono); letter-spacing: .06em; color: var(--mu); padding: 0 6px; border: 1px solid var(--ln2); cursor: pointer; }',
    '.v-STRM .mini:hover { color: var(--tx); }',
    '.v-STRM .den { align-items: flex-start; }',
    '.v-STRM .den .grp { display: inline-flex; align-items: center; gap: 2px; padding: 0 8px 0 0; margin-right: 6px; border-right: 1px solid var(--ln); }',
    '.v-STRM .den .grp:last-child { border: 0; }',
    '.v-STRM .den .gn { font: 600 11px var(--mono); color: var(--ac); width: 22px; }',
    '.v-STRM .den .gn small { color: var(--dim); font-weight: 500; font-size: 9px; margin-left: 1px; }',
    '.v-STRM .den .dl2 { display: flex; flex-wrap: wrap; gap: 2px 0; flex: 1; min-width: 0; }',
    '.v-STRM button.tl { position: relative; width: 24px; height: 22px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid transparent; }',
    '.v-STRM button.tl:hover { background: var(--pn2); }',
    '.v-STRM button.tl.on { border-color: var(--ac); background: var(--ac2); }',
    '.v-STRM button.tl.b::after { content: ""; position: absolute; right: 2px; top: 2px; width: 4px; height: 4px; background: var(--sun); }',
    '.v-STRM .tb { flex: 1 1 0; min-height: 170px; }',
    '.v-STRM .tb > .pb { flex: 1 1 0; }',
    '.v-STRM table.grid td { padding: 1px 7px; height: 28px; }',
    '.v-STRM table.grid th { padding: 6px 7px; }',
    '.v-STRM td.rk1 { font: 600 11px var(--mono); color: var(--tx2); text-align: right; width: 32px; }',
    '.v-STRM tr.t5 td.rk1 { color: var(--ac); }',
    '.v-STRM td.pl { font-weight: 500; max-width: 200px; overflow: hidden; text-overflow: ellipsis; }',
    '.v-STRM td.pl .tag { margin-left: 6px; font-size: 8.5px; line-height: 14px; padding: 0 4px; }',
    '.v-STRM td.ps { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-STRM td.own { width: 92px; }',
    '.v-STRM td.own .ob { display: inline-block; width: 38px; height: 4px; background: var(--ln); margin-left: 6px; vertical-align: 2px; position: relative; }',
    '.v-STRM td.own .ob i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--mu); }',
    '.v-STRM td.own .on { color: var(--up); }',
    '.v-STRM .ds { display: inline-flex; gap: 3px; vertical-align: middle; }',
    '.v-STRM .ds b { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 14px; position: relative; font-weight: 400; }',
    '.v-STRM .ds i { width: 10px; height: 10px; border-radius: 50%; margin: 1px 0; background: var(--ac); }',
    '.v-STRM .ds b.no i { width: 3px; height: 3px; margin: 4px 0; background: var(--ln2); }',
    '.v-STRM .ds b.past i { background: transparent; box-shadow: inset 0 0 0 1px var(--dim); }',
    '.v-STRM .ds b.b2::before { content: ""; position: absolute; left: -5px; top: 6px; width: 7px; height: 1px; background: var(--ac); }',
    '.v-STRM .ds b.fin::before { background: var(--dim); }',
    '.v-STRM .ds b.sel { background: var(--ac2); }',
    '.v-STRM .ds u { width: 10px; height: 2px; text-decoration: none; background: var(--ln); }',
    '.v-STRM .ds b.no u { background: transparent; }',
    '.v-STRM th .dh { display: inline-flex; gap: 3px; }',
    '.v-STRM th .dh button { width: 14px; font: 600 9px var(--mono); color: var(--mu); text-align: center; padding: 0; line-height: 14px; }',
    '.v-STRM th .dh button:hover { color: var(--tx); }',
    '.v-STRM th .dh button.td { color: var(--ac); }',
    '.v-STRM th .dh button.sel { background: var(--ac); color: var(--bg); }',
    '.v-STRM td.zt { padding: 1px 2px; }',
    '.v-STRM td.zt .zc { display: block; min-width: 0; width: 38px; margin: 0 auto; line-height: 20px; font-size: 11px; }',
    '.v-STRM td.zt.rg { padding: 1px 10px; }',
    '.v-STRM td.zt.nd .zc { opacity: .2; }',
    '.v-STRM td.zt.nd.ndo .zc { opacity: 1; }',
    '.v-STRM th.nd { color: var(--dim); }',
    '.v-STRM td.soft { width: 108px; }',
    '.v-STRM td.soft .db { width: 54px; margin-right: 6px; }',
    '.v-STRM td.soft .gn { display: inline-block; width: 38px; text-align: right; font: 11px var(--mono); }',
    '.v-STRM td.sc { width: 150px; }',
    '.v-STRM td.sc .sb { display: inline-block; width: 72px; height: 6px; background: var(--ln); margin-right: 8px; vertical-align: 1px; position: relative; }',
    '.v-STRM td.sc .sb i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--ac); }',
    '.v-STRM td.sc b { font: 600 12.5px var(--mono); display: inline-block; width: 46px; text-align: right; }',
    '.v-STRM tr.hl td { background: var(--ac2); }',
    '.v-STRM .nt { font: 10.5px/1.45 var(--mono); color: var(--mu); flex: none; padding: 0 2px; display: flex; flex-direction: column; gap: 2px; }',
    '.v-STRM .nt b { color: var(--tx2); font-weight: 600; }',
    '.v-STRM .cnt { font: 11px var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-STRM .cnt b { color: var(--tx); font-weight: 600; }',
    '@container pane (max-width: 1250px) { .v-STRM .zh, .v-STRM td.zt { display: none; } }',
    '@container pane (max-width: 900px) {',
    '   .v-STRM .nt span + span { display: none; } .v-STRM .nt span:first-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '  .v-STRM .ctl { padding: 6px 8px; gap: 5px; } .v-STRM .cr { gap: 5px 10px; }',
    '  .v-STRM .chips .chip { min-width: 0; padding: 0 5px; }',
    '  .v-STRM .ps, .v-STRM td.ps, .v-STRM th.pp2, .v-STRM td.pp2, .v-STRM th.b2h, .v-STRM td.b2h { display: none; }',
    '  .v-STRM td.pl { max-width: 130px; } .v-STRM td.soft { width: 70px; } .v-STRM td.soft .db { display: none; } .v-STRM td.sc { width: 100px; } .v-STRM td.sc .sb { width: 34px; }',
    '  .v-STRM .cr .in { width: 110px; } .v-STRM .den .dl2 { display: none; } .v-STRM .den { display: none; }',
    '}',
    '@container pane (max-width: 640px) { .v-STRM .nt { display: none; } .v-STRM .cg .lab { display: none; } }'
  ].join('\n');

  var DASH = T.DASH;
  var KEYS = {};
  T.CATS9.forEach(function (c) { KEYS[c.k] = c.k; });
  var ALIAS = { ft: 'ftp', fg: 'fgp', to: 'tov', '3pm': 'fg3', '3p': 'fg3', '3': 'fg3', pt: 'pts', rb: 'reb', as: 'ast', st: 'stl', bl: 'blk' };
  function catKey(s) { s = String(s).toLowerCase(); return KEYS[s] || ALIAS[s] || null; }
  var DL = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], DDOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var OWN = [[10, '<10'], [25, '<25'], [50, '<50'], [75, '<75'], [101, 'ANY']];

  function parseArgs(args) {
    var S = { week: null, mode: 'espn', need: [], own: 50, team: '', q: '', day: null, sort: 'sc', asc: false };
    (args || []).forEach(function (a) {
      var s = String(a), l = s.toLowerCase(), m, k;
      if (l === 'espn' || l === 'pts-mode') S.mode = 'espn';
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
    var cw = Math.max(0, T.week());
    if (S.week == null || !T.W[S.week]) S.week = cw;
    return S;
  }
  function tokens(S) {
    var t = [], cw = Math.max(0, T.week());
    if (S.team) t.push(S.team);
    if (S.mode === '9cat') { t.push('9cat'); if (S.need.length) t.push('need=' + S.need.join(',')); }
    if (S.week !== cw) t.push('w' + S.week);
    if (S.own !== 50) t.push('own=' + (S.own > 100 ? 'any' : S.own));
    if (S.day != null) t.push('day=' + S.day);
    if (S.q) t.push('q=' + S.q);
    if (S.sort !== 'sc' || S.asc) t.push('sort=' + S.sort + (S.asc ? '.a' : ''));
    return t;
  }

  function dayIdx(d, ws) { return Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(ws + 'T12:00:00Z')) / 864e5); }
  function softCls(f) { return f == null ? '' : f > 0.015 ? 'rgba(62,207,142,' + Math.min(1, 0.35 + f * 5).toFixed(2) + ')' : f < -0.015 ? 'rgba(255,93,93,' + Math.min(1, 0.35 - f * 5).toFixed(2) + ')' : '#4d4b46'; }

  var PREP = { key: null, L: null };
  function prep(week) {
    var key = T.meta.built + '|' + week + '|' + T.today();
    if (PREP.key === key) return PREP.L;
    var ws = T.W[week].s, td = T.today();
    var L = T.POOL.map(function (p) {
      var all = T.pgames(p, { week: week, remaining: false }), rem = all.filter(function (g) { return g.d >= td && !g.f; });
      var eg = 0, sf = 0, b2 = 0, byDay = {};
      rem.forEach(function (g) { var w = g.pp == null ? 1 : g.pp; eg += w; var f = T.TM[g.opp] ? T.TM[g.opp].fpar : 0; sf += (f || 0) * w; if (g.b2b) b2++; });
      all.forEach(function (g) { byDay[dayIdx(g.d, ws)] = g; });
      return { p: p, all: all, rem: rem, eg: eg, ng: rem.length, soft: eg ? sf / eg : null, b2: b2, byDay: byDay, own: p.espn && p.espn.own != null ? p.espn.own : null, hay: p.fn + ' ' + p.t.toLowerCase(), pp: rem.length ? eg / rem.length : 0 };
    });
    PREP = { key: key, L: L };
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
        u = '<u style="background:' + softCls(f) + '"></u>';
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
      var S = parseArgs(args), cw = Math.max(0, T.week()), items = null, scored = null, timer = 0, itemKey = '', wkSeen = -1;

      function needCats() { return S.need.length ? S.need : T.CATS9.map(function (c) { return c.k; }); }
      function score(o) {
        if (S.mode === 'espn') {
          var v = 0; o.rem.forEach(function (g) { var pr = T.proj(o.p, g.i); v += (g.pp == null ? 1 : g.pp) * (pr ? pr.fp : o.p.fp); });
          return { s: v, pg: o.eg ? v / o.eg : 0 };
        }
        var z = needCats().reduce(function (a, k) { return a + (o.p.z[k] || 0); }, 0);
        return { s: z * o.eg, pg: z };
      }

      function ctlHtml() {
        var wks = [cw, cw + 1].filter(function (i) { return T.W[i]; }), wl = wks.map(function (i) { return [i, i === cw ? 'THIS WEEK' : 'NEXT WEEK']; });
        if (wks.indexOf(S.week) < 0) wl.push([S.week, T.day(T.W[S.week].s).slice(4).toUpperCase()]);
        var cats = T.CATS9.map(function (c) { return '<button type="button" class="chip' + (S.need.indexOf(c.k) >= 0 ? ' on' : '') + '" data-need="' + c.k + '">' + c.l + '</button>'; }).join('');
        var own = T.seg('own', S.own, OWN.map(function (x) { return [x[0], x[1] + (x[0] <= 100 ? '%' : '')]; }));
        return '<div class="ctl"><div class="cr">' +
          '<span class="cg"><span class="lab">Week</span>' + T.seg('week', S.week, wl) + '</span>' +
          '<span class="cg"><span class="lab">League</span>' + T.seg('mode', S.mode, [['espn', 'ESPN PTS'], ['9cat', '9-CAT NEEDS']]) + '</span>' +
          '<span class="cg needg"><span class="lab">Need</span><span class="chips' + (S.mode === '9cat' ? '' : ' dis') + '" data-tip="Select the categories you need; score = sum of their z × expected games. None selected = all nine.">' + cats + '</span><span class="mini" data-act="all">ALL</span><span class="mini" data-act="none">CLEAR</span></span>' +
          '<span class="sp"></span>' +
          '<span class="cg"><span class="lab" data-tip="ESPN league-wide ownership %, not your league. Under 50% is a rough guide to likely available.">ESPN own</span>' + own + '</span>' +
          '</div><div class="cr">' +
          '<span class="cg"><span class="lab">Team</span><select class="in" data-f="team"><option value="">ALL</option>' + Object.keys(T.TM).sort().map(function (t) { return '<option' + (t === S.team ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></span>' +
          '<span class="cg"><input class="in" data-f="q" placeholder="filter name / team" autocomplete="off" spellcheck="false" value="' + T.esc(S.q) + '"></span>' +
          '<span class="mini" data-act="day" ' + (S.day == null ? 'hidden' : '') + '>DAY ' + (S.day == null ? '' : DDOW[S.day].toUpperCase()) + ' ×</span><span class="sp"></span>' +
          '</div><div class="cr den"><span class="lab" style="margin-top:5px">Games left</span><span class="dl2"></span></div></div>';
      }

      function denHtml() {
        var by = {}, ws = T.W[S.week].s, td = T.today();
        Object.keys(T.TM).sort().forEach(function (tri) {
          var gs = T.teamSched(tri, { week: S.week }), n = gs.length, b = gs.filter(function (g) { return g.b2b; }).length, t = T.TM[tri];
          (by[n] = by[n] || []).push({ tri: tri, n: n, b: b, soft: gs.length ? gs.reduce(function (a, g) { return a + ((T.TM[g.opp] || {}).fpar || 0); }, 0) / gs.length : 0 });
        });
        return Object.keys(by).map(Number).sort(function (a, b) { return b - a; }).map(function (n) {
          return '<span class="grp"><span class="gn">' + n + '<small>G</small></span>' + by[n].map(function (x) {
            return '<button type="button" class="tl' + (x.b ? ' b' : '') + (S.team === x.tri ? ' on' : '') + '" data-team="' + x.tri + '" data-tip="' + T.esc(x.tri + ' · ' + x.n + ' games left' + (x.b ? ' · ' + x.b + ' back-to-back night' + (x.b > 1 ? 's' : '') : '') + ' · opponents ' + (x.soft >= 0 ? 'soft +' : 'tough ' + T.MINUS) + (Math.abs(x.soft) * 100).toFixed(1) + '%') + '">' + T.logo(x.tri) + '</button>';
          }).join('') + '</span>';
        }).join('');
      }

      function th(k, label, cls, tip) {
        var on = k && S.sort === k;
        return '<th class="' + (cls || '') + (on ? ' on' + (S.asc ? ' asc' : '') : '') + '"' + (k ? ' data-sort="' + k + '"' : '') + (tip ? ' data-tip="' + T.esc(tip) + '"' : '') + '>' + label + '</th>';
      }
      function headHtml() {
        var td = T.today(), ws = T.W[S.week].s;
        var days = DL.map(function (l, i) { var d = new Date(Date.parse(ws + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10); return '<button type="button" data-day="' + i + '" class="' + (d === td ? 'td ' : '') + (S.day === i ? 'sel' : '') + '" data-tip="' + T.esc(T.day(d) + ' · click to keep only players with a game that day') + '">' + l + '</button>'; }).join('');
        var cm = S.mode === '9cat';
        return '<thead><tr>' + th('sc', '#', 'n') + th('n', 'Player') + th('t', 'Tm') + th(null, 'Pos', 'ps') +
          th('own', 'Own%', '', 'ESPN league-wide ownership %, not your league') +
          th('g', 'G', 'n', 'Expected games left in the week: scheduled games not yet played × P(plays) each game') +
          th(null, '<span class="dh">' + days + '</span>', '', 'Game days (dot opacity = P(plays); ring = already played; joined dots = back-to-back; underline = opponent softness: green soft, red tough)') +
          th('b2', 'B2B', 'n b2h', 'Remaining games on the second night of a back-to-back') +
          th('soft', 'Opp soft', '', 'Mean of the opponents\' fpar: ESPN points allowed per game vs league average over their last 10 games; green = soft') +
          th('pp', 'P(play)', 'n pp2', 'Mean P(plays) over his remaining games (injury feed, Desk, roster model, else 0.9)') +
          th('pg', cm ? 'Σz/G' : 'FP/G', 'n', cm ? 'Sum of the selected categories\' z per game played' : 'ESPN default points per game played (sim projection)') +
          (cm ? T.CATS9.map(function (c) { var on = S.need.indexOf(c.k) >= 0 || !S.need.length; return th(c.k, c.l, 'n zh' + (on ? '' : ' nd'), c.l + ' z per game'); }).join('') : th(null, 'Range / game', 'zh', 'Fantasy points in a game he plays: 5th–95th percentile, interquartile box, median tick; dashed violet = ESPN season projection (sim histogram, axis 0–80)')) +
          th('sc', cm ? 'Σz × G' : 'FP × G', '', 'Score: games left × per-game projection × P(play)') + '</tr></thead>';
      }

      function rowHtml(o, r, max) {
        var p = o.p, sc = o.sc, cm = S.mode === '9cat', need = needCats();
        var h = '<tr data-href="#/PLYR/' + p.id + '" data-pid="' + p.id + '"' + (r <= 5 ? ' class="t5"' : '') + '><td class="rk1">' + r + '</td><td class="pl">' + T.esc(p.n) + T.stag(p) + '</td><td>' + T.tlink(p.t) + '</td><td class="ps">' + T.esc(p.pos) + '</td>';
        h += '<td class="n own">' + (o.own == null ? '<span class="dim">n/a</span>' : '<span class="' + (o.own < 50 ? 'on' : '') + '">' + (o.own < 10 ? o.own.toFixed(1) : Math.round(o.own)) + '%</span><span class="ob"><i style="width:' + Math.min(100, o.own) + '%"></i></span>') + '</td>';
        h += '<td class="n">' + (o.ng ? o.eg.toFixed(1) + '<span class="dim"> /' + o.ng + '</span>' : '<span class="dim">0</span>') + '</td>';
        h += '<td>' + o.strip + '</td>';
        h += '<td class="n b2h ' + (o.b2 ? '' : 'dim') + '">' + o.b2 + '</td>';
        h += '<td class="soft">' + (o.soft == null ? '<span class="dim">' + DASH + '</span>' : T.dbar(o.soft, 0.1) + '<span class="gn ' + T.cls(o.soft, 0.01) + '">' + (o.soft >= 0 ? '+' : T.MINUS) + (Math.abs(o.soft) * 100).toFixed(1) + '%</span>') + '</td>';
        h += '<td class="n pp2" data-tip="availability source: ' + T.esc(p.avsrc || DASH) + '">' + (o.ng ? Math.round(o.pp * 100) + '%' : DASH) + '</td>';
        h += '<td class="n">' + (cm ? T.sg(sc.pg, 1) : T.fx(sc.pg, 1)) + '</td>';
        if (!cm) h += '<td class="zt rg">' + T.qbar(p.q, { lo: 0, hi: 80, w: 130, h: 14, mark: p.espn && p.espn.fp != null ? p.espn.fp : null }) + '</td>';
        if (cm) T.CATS9.forEach(function (c) { var on = need.indexOf(c.k) >= 0; h += '<td class="zt' + (on ? '' : ' nd') + '">' + T.zcell(p.z[c.k], { max: 3, n: 1 }) + '</td>'; });
        h += '<td class="sc"><span class="sb"><i style="width:' + Math.max(0, Math.min(100, sc.s / max * 100)).toFixed(0) + '%"></i></span><b>' + (cm ? T.sg(sc.s, 1) : T.fx(sc.s, 1)) + '</b></td></tr>';
        return h;
      }

      function sortVal(o, k) {
        switch (k) {
          case 'n': return o.p.fn; case 't': return o.p.t;
          case 'own': return o.own == null ? -1 : o.own; case 'g': return o.eg; case 'b2': return o.b2;
          case 'soft': return o.soft == null ? -9 : o.soft; case 'pp': return o.pp; case 'pg': return o.sc.pg;
          case 'sc': return o.sc.s;
          default: return o.p.z[k] == null ? -99 : o.p.z[k];
        }
      }

      function refresh(full) {
        var key = [S.week, S.mode, S.mode === '9cat' ? S.need.join() : '', S.day].join('|');
        if (!items || wkSeen !== S.week) { items = prep(S.week); wkSeen = S.week; scored = null; }
        if (key !== itemKey || !scored) {
          items.forEach(function (o) { o.sc = score(o); o.strip = null; });
          scored = true; itemKey = key;
        }
        var q = S.q.trim().toLowerCase(), L = items.filter(function (o) {
          if (o.own != null && o.own >= S.own) return false;
          if (S.team && o.p.t !== S.team) return false;
          if (S.day != null && !(o.byDay[S.day] && o.byDay[S.day].d >= T.today() && !o.byDay[S.day].f)) return false;
          if (!o.ng || o.eg < 0.25) return false;
          if (q && !q.split(/\s+/).every(function (w) { return o.hay.indexOf(w) >= 0; })) return false;
          return true;
        });
        var m = S.asc ? 1 : -1, k = S.sort, rankOrder = items.filter(function (o) { return !(o.own != null && o.own >= S.own) && o.ng; }).sort(function (a, b) { return b.sc.s - a.sc.s; }), rk = {};
        rankOrder.forEach(function (o, i) { rk[o.p.id] = i + 1; });
        L = L.slice().sort(function (a, b) { var x = sortVal(a, k), y = sortVal(b, k); return (x < y ? -1 : x > y ? 1 : 0) * m || b.sc.s - a.sc.s; });
        var max = Math.max.apply(null, [1e-9].concat(rankOrder.slice(0, 1).map(function (o) { return o.sc.s; })));
        var tbl = root.querySelector('table.grid');
        if (full || !tbl.firstChild) tbl.innerHTML = headHtml() + '<tbody></tbody>';
        var parts = [];
        for (var i = 0; i < L.length; i++) { var o = L[i]; if (!o.strip) o.strip = stripHtml(o, S); parts.push(rowHtml(o, rk[o.p.id], max)); }
        tbl.tBodies[0].innerHTML = parts.join('') || '<tr><td colspan="20" class="empty">No streamers match: loosen the ownership filter or clear the team / day filter.</td></tr>';
        root.querySelector('.cnt').innerHTML = '<b>' + L.length + '</b> available · ' + T.weekLabel(S.week) + ' · games from ' + T.day(T.range({ week: S.week }).from).slice(4);
        root.querySelector('.dl2').innerHTML = denHtml();
      }
      function sync() { ctx.replace(T.href('STRM', tokens(S))); }
      function setSeg(name, v) { var el = root.querySelector('[data-seg="' + name + '"]'); if (el) Array.prototype.forEach.call(el.children, function (b) { b.classList.toggle('on', String(b.dataset.v) === String(v)); }); }
      function syncUI() {
        setSeg('week', S.week); setSeg('mode', S.mode); setSeg('own', S.own);
        var ch = root.querySelector('.chips'); ch.classList.toggle('dis', S.mode !== '9cat');
        Array.prototype.forEach.call(ch.children, function (b) { b.classList.toggle('on', S.need.indexOf(b.dataset.need) >= 0); });
        var dm = root.querySelector('[data-act=day]'); dm.hidden = S.day == null; if (S.day != null) dm.textContent = 'DAY ' + DDOW[S.day].toUpperCase() + ' ×';
      }
      function change(full) { syncUI(); refresh(full !== false); sync(); }

      root.innerHTML = '<div class="st">' + T.head('Streaming', 'STRM', T.asof('proj') + ' ' + T.asof('sched') + ' ' + T.asof('inj') + ' ' + T.asof('espn'), '') + ctlHtml() +
        T.panel({ title: 'Streamers', code: 'STRM', cls: 'tb', flush: true, right: '<span class="cnt"></span>', body: '<table class="grid"></table>' }) +
        '<div class="nt"><span><b>Ownership is ESPN\'s league-wide %</b> (pulled ' + T.esc(T.meta.espn_asof) + '), not your league: check the real free-agent list. Players with no ESPN entry show n/a and count as available.</span>' +
        '<span>Score = games left × projection × P(play) per game (feed, Desk, roster model, else 0.9) · sim run thru ' + T.esc(T.meta.sim_thru) + ' · under 0.25 expected games hidden · category z is vs the top-156 pool, so most streamers are negative: read the order.</span></div></div>';
      refresh(true);

      function onClick(e) {
        var b = e.target.closest('[data-seg] button'), t;
        if (b) {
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
          if (a === 'all') { S.need = T.CATS9.map(function (c) { return c.k; }); S.mode = '9cat'; } else if (a === 'none') S.need = []; else if (a === 'day') S.day = null;
          change(true); return;
        }
        if ((b = e.target.closest('[data-team]'))) { S.team = S.team === b.dataset.team ? '' : b.dataset.team; root.querySelector('[data-f=team]').value = S.team; change(false); root.querySelector('.dl2').innerHTML = denHtml(); return; }
        if ((b = e.target.closest('[data-day]'))) { var d = +b.dataset.day; S.day = S.day === d ? null : d; change(true); return; }
        if ((t = e.target.closest('th[data-sort]'))) {
          var sk = t.dataset.sort;
          if (S.sort === sk) S.asc = !S.asc; else { S.sort = sk; S.asc = sk === 'n' || sk === 't'; }
          change(true); return;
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
      return function () { clearTimeout(timer); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); };
    }
  });
})();
