/* SCHD — week schedule grid (VIEWS-A). Rows = 30 teams, columns = the days of one week; cells = opponent, home/away,
   back-to-back marker and opponent softness as a heat tint. Per team: games, off-night games (days with <= OFFMAX games
   league-wide), B2B second nights, average opponent softness and a sortable schedule value. Click a team (row) for an
   inline drawer with its week and top fantasy players (PLYR links; RANK link filtered by team).
   Routes: #/SCHD[/<tri>][/W<i>]. Cup knockout games with no known opponent are absent from the data (CONTRACT open issue). */
(function () {
  'use strict';
  var OFFMAX = 6, W_SOFT = 3, W_OFF = 0.15, W_B2B = 0.1;
  var CSS = [
    '.v-SCHD .sc { display: grid; grid-template-columns: minmax(0, 1fr) 372px; gap: 10px; align-items: start; }',
    '.v-SCHD .vh { margin-bottom: 4px; }',
    '.v-SCHD .tabs { margin-bottom: 8px; }',
    '.v-SCHD .tabs button .wl { font: 10px var(--mono); color: var(--mu); margin-left: 7px; }',
    '.v-SCHD .tabs button.on .wl { color: var(--tx2); }',
    '.v-SCHD .ctl { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 8px; }',
    '.v-SCHD .ctl .lab { margin-left: 6px; }',
    '.v-SCHD .leg { display: inline-flex; align-items: center; gap: 4px; font: 10px var(--mono); color: var(--mu); }',
    '.v-SCHD .leg i { display: inline-block; width: 26px; height: 10px; }',
    '.v-SCHD .cup { margin: 0 0 8px; }',
    '.v-SCHD table.mx { table-layout: fixed; }',
    '.v-SCHD table.mx th, .v-SCHD table.mx td { padding: 0 4px; }',
    '.v-SCHD table.mx td { height: 28px; }',
    '.v-SCHD table.mx th.tm { width: 124px; text-align: left; padding-left: 10px; }',
    '.v-SCHD table.mx th.dy { text-align: center; line-height: 1.15; padding-top: 5px; padding-bottom: 5px; }',
    '.v-SCHD table.mx th.dy b { display: block; font: 600 12px var(--mono); color: var(--tx); letter-spacing: 0; }',
    '.v-SCHD table.mx th.dy .cn { display: block; font: 500 9px var(--mono); letter-spacing: .04em; color: var(--mu); margin-top: 1px; }',
    '.v-SCHD table.mx th.dy.off { box-shadow: inset 0 -2px 0 var(--ac); }',
    '.v-SCHD table.mx th.dy.off .cn { color: var(--ac); font-weight: 700; }',
    '.v-SCHD table.mx th.dy.td { background: var(--ac2); }',
    '.v-SCHD table.mx th.nm { width: 48px; }',
    '.v-SCHD table.mx th.nm2 { width: 60px; }',
    '.v-SCHD table.mx th.vl { width: 112px; }',
    '.v-SCHD table.mx td.tm { padding-left: 10px; }',
    '.v-SCHD .tmc { display: flex; align-items: center; gap: 7px; font: 600 11.5px var(--mono); }',
    '.v-SCHD .tmc small { font: 10px var(--mono); color: var(--dim); font-weight: 400; }',
    '.v-SCHD td.c { text-align: center; border-left: 1px solid var(--ln); position: relative; }',
    '.v-SCHD td.c.off { background-image: linear-gradient(var(--acln), var(--acln)); background-size: 100% 1px; background-repeat: no-repeat; }',
    '.v-SCHD td.c.today { box-shadow: inset 1px 0 0 var(--acln), inset -1px 0 0 var(--acln); }',
    '.v-SCHD td.c .o { display: inline-flex; align-items: center; justify-content: center; gap: 3px; font: 11px var(--mono); color: var(--tx); }',
    '.v-SCHD td.c .o i { font-style: normal; font-size: 9.5px; color: var(--mu); }',
    '.v-SCHD td.c .o .lg { width: 14px; height: 14px; vertical-align: 0; }',
    '.v-SCHD td.c.past .o { opacity: .42; }',
    '.v-SCHD td.c .rs { font: 600 8.5px var(--mono); margin-left: 2px; }',
    '.v-SCHD td.c .b2 { position: absolute; right: 2px; top: 2px; font: 700 7.5px/9px var(--mono); color: var(--sun); letter-spacing: .03em; }',
    '.v-SCHD td.c .nogm { color: var(--ln2); font: 11px var(--mono); }',
    '.v-SCHD tr.sel td.c { background-blend-mode: normal; }',
    '.v-SCHD td.nu { text-align: right; font: 12px var(--mono); padding-right: 8px; }',
    '.v-SCHD td.nu.hi { color: var(--ac); font-weight: 600; }',
    '.v-SCHD td.vlc { padding-right: 10px; }',
    '.v-SCHD .vc { display: flex; align-items: center; justify-content: flex-end; gap: 7px; font: 600 12px var(--mono); }',
    '.v-SCHD .vc .db { width: 50px; }',
    '.v-SCHD tfoot td { border-top: 1px solid var(--ln2); color: var(--mu); font: 10px var(--mono); }',
    /* drawer */
    '.v-SCHD .dr { position: sticky; top: 0; }',
    '.v-SCHD .dh1 { display: flex; align-items: center; gap: 10px; padding: 10px; border-bottom: 1px solid var(--ln); }',
    '.v-SCHD .dh1 .lg { width: 38px; height: 38px; }',
    '.v-SCHD .dh1 .tn { font: 600 15px var(--sans); line-height: 1.15; }',
    '.v-SCHD .dh1 .ts { font: 10.5px var(--mono); color: var(--mu); margin-top: 2px; }',
    '.v-SCHD .dh1 .sp { flex: 1; }',
    '.v-SCHD .dh1 .x { font: 600 9.5px var(--mono); color: var(--mu); border: 1px solid var(--ln2); padding: 2px 6px; letter-spacing: .06em; }',
    '.v-SCHD .dh1 .x:hover { color: var(--ac); border-color: var(--acln); }',
    '.v-SCHD .dg { display: grid; grid-template-columns: 46px 1fr auto; gap: 0 8px; align-items: center; padding: 0 10px; height: 25px; border-bottom: 1px solid var(--ln); font: 11px var(--mono); }',
    '.v-SCHD .dg .d { color: var(--mu); }',
    '.v-SCHD .dg.past { opacity: .5; }',
    '.v-SCHD .dg .o { display: inline-flex; align-items: center; gap: 5px; }',
    '.v-SCHD .dg .o i { font-style: normal; color: var(--mu); width: 14px; }',
    '.v-SCHD .dg .w { color: var(--tx2); display: inline-flex; gap: 6px; align-items: center; }',
    '.v-SCHD .dg .sf { width: 6px; height: 6px; display: inline-block; }',
    '.v-SCHD .grp { font: 600 9.5px/22px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ac); background: var(--bg); padding: 0 10px; border-bottom: 1px solid var(--ln); display: flex; }',
    '.v-SCHD .grp .sp { flex: 1; }',
    '.v-SCHD .grp a { color: var(--mu); letter-spacing: .06em; }',
    '.v-SCHD .grp a:hover { color: var(--ac); }',
    '.v-SCHD .pl td { height: 25px; padding: 2px 7px; }',
    '.v-SCHD .pl .nm { display: flex; align-items: center; gap: 6px; overflow: hidden; }',
    '.v-SCHD .pl .nm a { overflow: hidden; text-overflow: ellipsis; }',
    '.v-SCHD .pl .nm .ps { font: 10px var(--mono); color: var(--mu); }',
    '.v-SCHD .pl .nm .tag { font-size: 8.5px; line-height: 14px; padding: 0 4px; }',
    '.v-SCHD .pl td.n { text-align: right; }',
    '.v-SCHD .note3 { font: 10.5px/1.45 var(--mono); color: var(--mu); padding: 6px 10px 8px; border-top: 1px solid var(--ln); }',
    '.v-SCHD .note3 b { color: var(--tx2); font-weight: 600; }',
    '.v-SCHD .dens { display: flex; align-items: flex-end; gap: 2px; height: 56px; padding: 10px 10px 0; }',
    '.v-SCHD .dens > div { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; align-items: stretch; height: 100%; min-width: 0; }',
    '.v-SCHD .dens i { display: block; background: var(--ln2); min-height: 1px; }',
    '.v-SCHD .dens i.off { background: var(--ac); }',
    '.v-SCHD .dens i.nogm { background: transparent; }',
    '.v-SCHD .dens .cur { outline: 1px solid var(--acln); outline-offset: 1px; }',
    '.v-SCHD .densl { display: flex; justify-content: space-between; padding: 3px 10px 8px; font: 9.5px var(--mono); color: var(--mu); }',
    '.v-SCHD .best { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; padding: 8px 10px; }',
    '.v-SCHD .best a { display: flex; align-items: center; gap: 7px; height: 23px; font: 11px var(--mono); }',
    '.v-SCHD .best a span:last-child { margin-left: auto; }',
    '@container pane (max-width: 1000px) {',
    '  .v-SCHD .sc { grid-template-columns: minmax(0, 1fr); }',
    '  .v-SCHD .dr { position: static; }',
    '}',
    '@container pane (max-width: 900px) {',
    '  .v-SCHD table.mx th.tm { width: 78px; }',
    '  .v-SCHD .tmc small, .v-SCHD td.c .o .tc { display: none; }',
    '  .v-SCHD table.mx th.vl { width: 84px; }',
    '  .v-SCHD .vc .db { display: none; }',
    '  .v-SCHD table.mx th.hb, .v-SCHD table.mx td.hb { display: none; }',
    '  .v-SCHD .best { grid-template-columns: 1fr; }',
    '}',
    '@media (max-width: 1300px) {',
    '  .v-SCHD .sc { grid-template-columns: minmax(0, 1fr); }',
    '  .v-SCHD .dr { position: static; }',
    '}'
  ].join('\n');

  function css() { if (!document.getElementById('css-SCHD')) { var s = document.createElement('style'); s.id = 'css-SCHD'; s.textContent = CSS; document.head.appendChild(s); } }
  var E = function (s) { return T.esc(s); };
  var SORT = 'val', ASC = false, LEFT = true;
  var DOW = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

  function addDays(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }

  function render(root, args, ctx) {
    css();
    var m = T.meta, today = T.today(), cw = Math.max(0, T.week(today));
    var w = cw, tri = null;
    args.forEach(function (a) { var s = String(a); if (/^W\d+$/i.test(s)) { w = +s.slice(1); } else if (T.TM[s.toUpperCase()]) tri = s.toUpperCase(); });
    if (!T.W[w]) w = cw;
    var wk = T.W[w], days = []; for (var i = 0; i < 7; i++) days.push(addDays(wk.s, i));
    var gamesOn = {}; T.G.forEach(function (g) { gamesOn[g.d] = (gamesOn[g.d] || 0) + 1; });
    var isOff = function (d) { var n = gamesOn[d] || 0; return n > 0 && n <= OFFMAX; };
    var useLeft = LEFT && w === cw;

    /* ---------- per-team stats ---------- */
    var tris = Object.keys(T.TM), data = {};
    tris.forEach(function (k) {
      var t = T.TM[k], gs = t.games.filter(function (x) { return x.d >= wk.s && x.d <= wk.e; }), cnt = 0, off = 0, b2b = 0, soft = 0, val = 0, byDay = {};
      gs.forEach(function (x) {
        byDay[x.d] = x;
        var live = !useLeft || (!x.f && x.d >= today); x.live = live;
        if (!live) return;
        var o = T.TM[x.opp], s = o && o.fpar != null ? o.fpar : 0, of = isOff(x.d);
        cnt++; if (of) off++; if (x.b2b) b2b++; soft += s;
        val += 1 + W_SOFT * s + (of ? W_OFF : 0) - (x.b2b ? W_B2B : 0);
      });
      data[k] = { t: t, gs: gs, byDay: byDay, n: cnt, off: off, b2b: b2b, soft: cnt ? soft / cnt : 0, val: val };
    });
    var meanVal = tris.reduce(function (s, k) { return s + data[k].val; }, 0) / tris.length;
    var maxDev = Math.max.apply(null, tris.map(function (k) { return Math.abs(data[k].val - meanVal); })) || 1;
    var meanN = tris.reduce(function (s, k) { return s + data[k].n; }, 0) / tris.length;

    /* ---------- header: tabs, controls, notes ---------- */
    var wkIdx = []; for (var q = 0; q < T.W.length; q++) if (q >= cw && q <= cw + 2) wkIdx.push(q);
    if (wkIdx.indexOf(w) < 0) wkIdx.push(w);
    var wname = function (q) { return q === cw ? 'This week' : q === cw + 1 ? 'Next' : q === cw + 2 ? '+2' : q < cw ? 'Past' : '+' + (q - cw); };
    var tabs = T.tabs(wkIdx.map(function (q) { return ['W' + q, wname(q) + '<span class="wl">' + T.weekLabel(q) + '</span>']; }), 'W' + w, 'wk');
    var seg = w === cw ? T.seg('left', useLeft ? 'left' : 'all', [['left', 'GAMES LEFT'], ['all', 'FULL WEEK']]) : '';
    var legend = '<span class="leg"><i style="' + T.heat(-0.15, 0.15) + '"></i>tough D</span><span class="leg"><i style="' + T.heat(0.15, 0.15) + '"></i>soft D (good for his opponents\' scorers)</span>';
    var ctl = '<div class="ctl">' + seg + '<span class="lab">opponent defence</span>' + legend + '<span class="leg"><span style="color:var(--sun);font-weight:700">B2B</span>second night</span><span class="leg"><span style="color:var(--ac);font-weight:700">OFF</span>day with &le; ' + OFFMAX + ' games</span></div>';
    var cupL = (m.cup || []).filter(function (c) { return c.d >= T.W[w].s && c.d <= T.W[w].e; }).map(function (c) {
      var ts = Object.keys(c.cand);
      return T.day(c.d) + ': ' + c.n + ' ' + E(c.l) + (c.n === 1 ? '' : 's') + ', teams not set; ' + (c.n * 2) + ' of ' + ts.map(function (t) { return '<b>' + t + '</b>' + (c.cand[t] == null ? '' : ' ' + T.pct(c.cand[t])); }).join(' ') + ' get an extra game';
    });
    var cup = '<div class="honest cup">' + (cupL.length ? '<b>Not in the grid yet.</b> ' + cupL.join('; ') + ' (schedule file of ' + E(m.sched_asof) + ').' : '<b>Cup weeks can be incomplete.</b> NBA Cup knockout games with no known teams are absent from the schedule file (' + E(m.sched_asof) + ').') + ' Off-night flags can be undercounts. <b>Soft D</b> = opponents\' actual ESPN pts per game vs that team over its last 10 games through ' + T.day(m.sim_thru) + ' (a recent-results measure, retrodictive).</div>';

    /* ---------- matrix ---------- */
    var SORTS = {
      tm: function (k) { return k; }, n: function (k) { return data[k].n; }, off: function (k) { return data[k].off; }, b2b: function (k) { return data[k].b2b; },
      soft: function (k) { return data[k].soft; }, val: function (k) { return data[k].val; }
    };
    function head() {
      var th = function (key, label, cls, tip) { return '<th class="' + (cls || '') + (SORT === key ? ' on' + (ASC ? ' asc' : '') : '') + '" data-sort="' + key + '"' + (tip ? ' data-tip="' + E(tip) + '"' : '') + '>' + label + '</th>'; };
      return '<tr>' + th('tm', 'Team', 'tm') + days.map(function (d, i) {
        var o = isOff(d), n = gamesOn[d] || 0;
        return '<th class="dy' + (o ? ' off' : '') + (d === today ? ' td' : '') + '" data-tip="' + E(T.day(d, false) + ': ' + n + ' game' + (n === 1 ? '' : 's') + ' league-wide' + (o ? ' (off-night day)' : n ? '' : ': none in the schedule file (Cup knockout day or not yet released)')) + '">' + DOW[i] + '<b>' + d.slice(8).replace(/^0/, '') + '</b><span class="cn">' + (n ? (o ? 'OFF · ' : '') + n : '–') + '</span></th>';
      }).join('') +
        th('n', 'G', 'n nm', 'Games ' + (useLeft ? 'still to play' : 'this week')) + th('off', 'Off', 'n nm', 'Games on off-night days (<= ' + OFFMAX + ' games league-wide)') + th('b2b', 'B2B', 'n nm hb', 'Second nights of back-to-backs') +
        th('soft', 'Soft', 'n nm2 hb', 'Average opponent softness: opponents\' ESPN pts allowed vs league, %') +
        th('val', 'Sched value', 'n vl', 'Schedule value = sum over games of 1 + ' + W_SOFT + ' x opponent softness + ' + W_OFF + ' if an off-night game - ' + W_B2B + ' if the second night of a back-to-back. Games-equivalent; bar vs league mean.') + '</tr>';
    }
    function cell(k, d) {
      var x = data[k].byDay[d], off = isOff(d), cl = 'c' + (off ? ' off' : '') + (d === today ? ' today' : '');
      if (!x) return '<td class="' + cl + '"><span class="nogm">·</span></td>';
      var o = T.TM[x.opp], soft = o ? o.fpar : null, g = x.g, past = !x.live || x.f;
      var res = '';
      if (x.f && g.sc) { var won = x.home ? g.sc[0] > g.sc[1] : g.sc[1] > g.sc[0]; res = '<span class="rs ' + (won ? 'up' : 'dn') + '">' + (won ? 'W' : 'L') + '</span>'; }
      var tip = '<b>' + k + '</b> ' + (x.home ? 'vs' : '@') + ' <b>' + x.opp + '</b> · ' + T.day(d, false) + (g.f ? ' · final ' + g.sc[x.home ? 0 : 1] + '–' + g.sc[x.home ? 1 : 0] : ' · ' + T.tipET(g.utc)) +
        (soft != null ? '<br>' + x.opp + ' defence: opponents score ' + T.sg(soft * 100, 1) + '% vs league (' + (soft > 0.02 ? 'soft' : soft < -0.02 ? 'tough' : 'average') + ')' : '') +
        (x.p != null && !x.f ? '<br>Desk win prob ' + T.pct(x.p) : '') + (x.b2b ? '<br>second night of a back-to-back' : '') + (off ? '<br>off-night day (' + (gamesOn[d] || 0) + ' games league-wide)' : '') + (past && !x.f ? '<br>not counted (before today)' : '');
      return '<td class="' + cl + (past ? ' past' : '') + '" style="' + (past ? '' : T.heat(soft, 0.15)) + '" data-tip="' + E(tip) + '"><span class="o"><i>' + (x.home ? 'vs' : '@') + '</i>' + T.logo(x.opp) + '<span class="tc">' + x.opp + '</span>' + res + '</span>' + (x.b2b && !x.f ? '<span class="b2">B2B</span>' : '') + '</td>';
    }
    function body() {
      var f = SORTS[SORT], list = tris.slice().sort(function (a, b) {
        var va = f(a), vb = f(b), c = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
        if (c === 0) c = data[b].val - data[a].val; if (c === 0) c = a.localeCompare(b);
        return ASC ? c : -c;
      });
      return list.map(function (k) {
        var r = data[k], dv = r.val - meanVal;
        return '<tr data-tri="' + k + '"' + (k === tri ? ' class="sel"' : '') + ' style="cursor:pointer"><td class="tm"><span class="tmc">' + T.logo(k) + k + '<small>' + r.t.w + '–' + r.t.l + '</small></span></td>' +
          days.map(function (d) { return cell(k, d); }).join('') +
          '<td class="nu' + (r.n > meanN + 0.4 ? ' hi' : '') + '">' + r.n + '</td><td class="nu' + (r.off ? ' hi' : '') + '">' + (r.off || '<span class="dim">0</span>') + '</td><td class="nu hb ' + (r.b2b ? 'sun' : '') + '">' + (r.b2b || '<span class="dim">0</span>') + '</td>' +
          '<td class="nu hb ' + T.cls(r.soft, 0.02) + '">' + T.sg(r.soft * 100, 1) + '</td>' +
          '<td class="vlc"><span class="vc"><span class="' + T.cls(dv, 0.05) + '">' + r.val.toFixed(2) + '</span>' + T.dbar(dv, maxDev, 50) + '</span></td></tr>';
      }).join('');
    }
    /* ---------- drawer ---------- */
    function drawer() {
      if (!tri) return overview();
      var r = data[tri], t = r.t, pl = T.POOL.filter(function (p) { return p.t === tri; });
      var rk = T.rank(pl, { mode: 'wk', week: w }).filter(function (x) { return x.mult > 0.05; }).slice(0, 9);
      var gl = r.gs.map(function (x) {
        var o = T.TM[x.opp], soft = o ? o.fpar : null, past = !x.live || x.f;
        return '<div class="dg' + (past ? ' past' : '') + '"><span class="d">' + T.day(x.d, false).replace(/ (\d+) \w+$/, ' $1') + '</span><span class="o"><i>' + (x.home ? 'vs' : '@') + '</i>' + T.logo(x.opp) + x.opp + (x.b2b ? ' <span class="sun" style="font-size:8.5px;font-weight:700">B2B</span>' : '') + (isOff(x.d) ? ' <span class="ac" style="font-size:8.5px;font-weight:700">OFF</span>' : '') + '</span>' +
          '<span class="w">' + (x.f && x.g.sc ? (x.home ? x.g.sc[0] > x.g.sc[1] : x.g.sc[1] > x.g.sc[0]) ? '<span class="up">W ' + Math.max.apply(null, x.g.sc) + '–' + Math.min.apply(null, x.g.sc) + '</span>' : '<span class="dn">L ' + Math.min.apply(null, x.g.sc) + '–' + Math.max.apply(null, x.g.sc) + '</span>' : (x.p != null ? T.pct(x.p) : '<span class="dim">–</span>')) +
          '<span class="sf" style="background:' + (soft > 0.02 ? 'var(--up)' : soft < -0.02 ? 'var(--dn)' : 'var(--ln2)') + '" data-tip="' + E(x.opp + ' defence ' + T.sg((soft || 0) * 100, 1) + '% vs league') + '"></span></span></div>';
      }).join('') || '<div class="empty" style="padding:14px">No games this week in the schedule file.</div>';
      var pr = rk.map(function (x) {
        var p = x.p;
        return '<tr data-href="#/PLYR/' + p.id + '"><td><div class="nm"><a href="#/PLYR/' + p.id + '">' + E(p.n) + '</a><span class="ps">' + E(p.pos) + '</span>' + T.stag(p) + '</div></td><td class="n mu">' + T.fx(p.fp, 1) + '</td><td class="n ' + (x.mult < r.n - 0.5 ? 'sun' : 'mu') + '" data-tip="Expected games he plays: sum of P(plays) over the games counted">' + T.fx(x.mult, 1) + '</td><td class="n ac b">' + T.fx(x.v, 0) + '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="empty">No projected players.</td></tr>';
      return T.panel({
        title: 'Team', code: 'SCHD', cls: 'dr', flush: true, right: T.asof('sched') + T.asof('proj'),
        body: '<div class="dh1">' + T.logo(tri, 'xl') + '<div><div class="tn">' + E(t.city + ' ' + t.name) + '</div><div class="ts">' + t.w + '–' + t.l + ' · net ' + T.sg(t.r[0], 1) + ' (#' + t.rank + ') · D #' + t.drank + ' · opp. pts allowed ' + T.sg(t.fpar * 100, 1) + '%</div></div><span class="sp"></span><a class="x" href="#/SCHD' + (w !== cw ? '/W' + w : '') + '" data-clear="1">CLOSE</a></div>' +
          '<div class="grp">' + T.weekLabel(w) + ' · ' + r.n + ' game' + (r.n === 1 ? '' : 's') + (r.off ? ' · ' + r.off + ' off-night' : '') + (r.b2b ? ' · ' + r.b2b + ' B2B' : '') + '</div>' + gl +
          '<div class="grp">top fantasy players · ' + (useLeft ? 'rest of week' : 'week') + '<span class="sp"></span><a href="#/RANK/' + tri + '/WK/W' + w + '">RANK →</a></div>' +
          '<table class="grid dense pl"><thead><tr><th>Player</th><th class="n" data-tip="ESPN points per game when he plays (sim)">Pts/g</th><th class="n" data-tip="Expected games">Gms</th><th class="n" data-tip="Projected ESPN points for the week: per game x expected games">Week</th></tr></thead><tbody>' + pr + '</tbody></table>' +
          '<div class="note3">Projection from the latest sim run (through <b>' + T.day(m.sim_thru) + '</b>) times availability; not a forward run. Games counted: <b>' + (useLeft ? 'from today' : 'whole week') + '</b>.</div>'
      });
    }
    function overview() {
      var wins = [0, 1, 2, 3].filter(function (q) { return T.W[q]; });
      var bars = '', ticks = [], maxn = 0;
      wins.forEach(function (q) { for (var j = 0; j < 7; j++) maxn = Math.max(maxn, gamesOn[addDays(T.W[q].s, j)] || 0); });
      wins.forEach(function (q) {
        for (var j = 0; j < 7; j++) {
          var d = addDays(T.W[q].s, j), n = gamesOn[d] || 0;
          bars += '<div data-tip="' + E(T.day(d, false) + ': ' + n + ' games' + (isOff(d) ? ' (off-night day)' : '')) + '"><i class="' + (n ? (isOff(d) ? 'off' : '') : 'nogm') + (d === today ? ' cur' : '') + '" style="height:' + Math.max(1, n / (maxn || 1) * 100).toFixed(0) + '%"></i></div>';
        }
      });
      var ord = tris.slice().sort(function (a, b) { return data[b].val - data[a].val; }), top = ord.slice(0, 5), bot = ord.slice(-5).reverse();
      var li = function (k) { return '<a href="#/SCHD/' + k + (w !== cw ? '/W' + w : '') + '" data-tri="' + k + '">' + T.logo(k) + '<b>' + k + '</b><span class="' + T.cls(data[k].val - meanVal, 0.05) + '">' + data[k].val.toFixed(2) + '</span></a>'; };
      return T.panel({
        title: 'League schedule', code: 'SCHD', cls: 'dr', flush: true, right: T.asof('sched'),
        body: '<div class="grp">games per day · all four weeks</div><div class="dens">' + bars + '</div><div class="densl"><span>' + T.day(T.W[0].s, false) + '</span><span><span style="color:var(--ac)">&#9632;</span> off-night day (&le; ' + OFFMAX + ')</span><span>' + T.day(T.W[T.W.length - 1].e, false) + '</span></div>' +
          '<div class="grp">best schedule value · ' + wname(w).toLowerCase() + '</div><div class="best">' + top.map(li).join('') + '</div>' +
          '<div class="grp">worst schedule value</div><div class="best">' + bot.map(li).join('') + '</div>' +
          '<div class="note3">Click a team row for its week and top fantasy players. Value counts games, opponent softness, off-night games and back-to-backs; sorted on the right of the grid. Cup knockout games with no opponent yet are missing, so counts for this week may be low.</div>'
      });
    }

    /* ---------- assemble ---------- */
    root.innerHTML = T.head('Schedule', 'SCHD', E(T.weekLabel(w)) + (tri ? ' · ' + tri : ''), T.asof('sched')) + tabs + ctl + cup +
      '<div class="sc"><section class="pn"><div class="pb flush"><table class="grid mx"><thead></thead><tbody></tbody></table></div></section><div class="drw"></div></div>';
    var thead = root.querySelector('.mx thead'), tbody = root.querySelector('.mx tbody'), drw = root.querySelector('.drw');
    function drawTable() { thead.innerHTML = head(); tbody.innerHTML = body(); }
    function drawDrawer() { drw.innerHTML = drawer(); }
    drawTable(); drawDrawer();
    if (tri) { var s0 = tbody.querySelector('tr.sel'); if (s0 && s0.scrollIntoView) s0.scrollIntoView({ block: 'center' }); }

    function select(k) {
      tri = k;
      tbody.querySelectorAll('tr').forEach(function (r) { r.classList.toggle('sel', r.dataset.tri === k); });
      drawDrawer();
      ctx.replace(T.href('SCHD', (k ? [k] : []).concat(w !== cw ? ['W' + w] : [])));
      var s = tbody.querySelector('tr.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
    }
    function onClick(e) {
      if (!root.contains(e.target)) return;
      var t = e.target.closest('[data-tabs="wk"] button');
      if (t) { e.preventDefault(); ctx.go(T.href('SCHD', (tri ? [tri] : []).concat(['W' + t.dataset.tab.slice(1)]))); return; }
      var sg = e.target.closest('[data-seg="left"] button');
      if (sg) { LEFT = sg.dataset.v === 'left'; T.rerender(); return; }
      var th = e.target.closest('th[data-sort]');
      if (th) { var k = th.dataset.sort; if (k === SORT) ASC = !ASC; else { SORT = k; ASC = k === 'tm'; } drawTable(); return; }
      var cl = e.target.closest('[data-clear]');
      if (cl) { e.preventDefault(); select(null); return; }
      var ov = e.target.closest('.best a[data-tri]');
      if (ov) { e.preventDefault(); select(ov.dataset.tri); return; }
      var tr = e.target.closest('.mx tbody tr[data-tri]');
      if (tr) select(tr.dataset.tri === tri ? null : tr.dataset.tri);
    }
    root.addEventListener('click', onClick);
    return function () { root.removeEventListener('click', onClick); };
  }

  T.view('SCHD', {
    name: 'Schedule', desc: 'Week grid: 30 teams by day, opponent softness, B2B, off-night games, schedule value',
    render: render
  });
})();
