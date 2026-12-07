/* SCHD (Schedule): the week grid as the hero, in Hoops Terminal 3's idiom (6 Dec 2026). Page tabs = weeks (this week,
   next, +2; keys 1-3). Rows = 30 teams, columns = the days of one week; cells = opponent, home/away, back-to-back marker and
   opponent softness as a heat wash. Per team: games (left, or the full week), off-night games (days with <= OFFMAX games
   league-wide), B2B second nights, average opponent softness and a sortable schedule value. Click a team row to open its
   week and top fantasy players at the side (PLYR links; RANK link filtered by team); with no team selected the side shows
   games per day across the window (off-nights highlighted) and the best / worst schedule values.
   Routes: #/SCHD[/<tri>][/W<i>]. Cup knockout games with no known opponent are absent from the data (CONTRACT open issue). */
(function () {
  'use strict';
  var OFFMAX = 6, W_SOFT = 3, W_OFF = 0.15, W_B2B = 0.1;
  var CSS = [
    '.v-SCHD .ptabs .wl { font: 500 11px var(--mono); color: var(--mu); margin-left: 7px; }',
    '.v-SCHD .ptabs a.on .wl { color: var(--tx2); }',
    '.v-SCHD .sc { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 0 40px; align-items: start; }',
    '.v-SCHD .sc-s { position: sticky; top: calc(var(--topH) + 14px); }',
    '.v-SCHD .lgd { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 20px; font: var(--t-meta) var(--mono); color: var(--mu); margin: -6px 0 12px; }',
    '.v-SCHD .lgd b { color: var(--tx); font-weight: 700; margin-right: 5px; }',
    '.v-SCHD .cup { margin: -4px 0 12px; }',
    /* matrix */
    '.v-SCHD table.mx { table-layout: fixed; }',
    '.v-SCHD table.mx th, .v-SCHD table.mx td { padding: 0 4px; }',
    '.v-SCHD table.mx td { height: 30px; }',
    '.v-SCHD table.mx th.tm { width: 112px; padding-left: 8px; }',
    '.v-SCHD table.mx th.dy { text-align: center; line-height: 1.2; padding-top: 6px; padding-bottom: 6px; }',
    '.v-SCHD table.mx th.dy b { display: block; font: 600 13px var(--mono); color: var(--tx); letter-spacing: 0; }',
    '.v-SCHD table.mx th.dy .cn { display: block; font: 500 var(--t-lab) var(--mono); letter-spacing: .04em; color: var(--mu); margin-top: 2px; text-transform: none; }',
    '.v-SCHD table.mx th.dy.off .cn { color: var(--tx); font-weight: 700; text-transform: uppercase; }',
    '.v-SCHD table.mx th.dy.td { box-shadow: inset 0 -2px 0 var(--am); }',
    '.v-SCHD table.mx th.dy.td b { color: var(--amt); }',
    '.v-SCHD table.mx th.nm { width: 44px; }',
    '.v-SCHD table.mx th.nm2 { width: 58px; }',
    '.v-SCHD table.mx th.vl { width: 118px; }',
    '.v-SCHD table.mx th .thb { font: inherit; letter-spacing: inherit; text-transform: inherit; color: inherit; }',
    '.v-SCHD table.mx th.n .thb { width: 100%; text-align: right; }',
    '.v-SCHD table.mx td.tm { padding-left: 8px; }',
    '.v-SCHD .tmc { display: flex; align-items: center; gap: 7px; font: 600 12px var(--mono); }',
    '.v-SCHD .tmc small { font: var(--t-lab) var(--mono); color: var(--mu); font-weight: 400; }',
    '.v-SCHD tr.pick td { background-color: var(--pn2); }',
    '.v-SCHD tr.pick td.tm { background: var(--am2); }',
    '.v-SCHD tr.pick td.tm .tmc { color: var(--amt); }',
    '.v-SCHD td.c { text-align: center; border-left: 1px solid var(--ln); position: relative; }',
    '.v-SCHD td.c .o { display: inline-flex; align-items: center; justify-content: center; gap: 3px; font: 11.5px var(--mono); color: var(--tx); }',
    '.v-SCHD td.c .o i { font-style: normal; font-size: var(--t-lab); color: var(--mu); }',
    '.v-SCHD td.c .o .lg { width: 14px; height: 14px; vertical-align: 0; }',
    '.v-SCHD td.c.past .o { opacity: .45; }',
    '.v-SCHD td.c .rs { font: 600 var(--t-lab) var(--mono); margin-left: 2px; }',
    '.v-SCHD td.c .b2 { position: absolute; right: 3px; top: 2px; font: 700 8.5px/9px var(--mono); color: var(--tx2); letter-spacing: .03em; }',
    '.v-SCHD td.c .nogm { color: var(--dim); font: 11px var(--mono); }',
    '.v-SCHD td.nu { text-align: right; font: 12.5px var(--mono); padding-right: 8px; color: var(--tx2); }',
    '.v-SCHD td.nu.hi { color: var(--tx); font-weight: 700; }',
    '.v-SCHD td.vlc { padding-right: 8px; }',
    '.v-SCHD .vc { display: flex; align-items: center; justify-content: flex-end; gap: 8px; font: 600 12.5px var(--mono); }',
    '.v-SCHD .vc .db { width: 52px; }',
    '.v-SCHD table.mx tbody tr { cursor: pointer; }',
    /* side */
    '.v-SCHD .x { font: 600 var(--t-lab)/22px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); border: 1px solid var(--ctl); border-radius: 3px; padding: 0 8px; }',
    '.v-SCHD .x:hover { color: var(--tx); }',
    '.v-SCHD .th1 { display: flex; align-items: center; gap: 12px; margin: 0 0 12px; }',
    '.v-SCHD .th1 .x { margin-left: auto; align-self: flex-start; }',
    '.v-SCHD .th1 .tn { font: 600 16px/1.2 var(--sans); }',
    '.v-SCHD .th1 .ts { font: var(--t-meta)/1.5 var(--mono); color: var(--mu); margin-top: 2px; }',
    '.v-SCHD .sub2 { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); padding: 16px 0 8px; display: flex; }',
    '.v-SCHD .sub2 .sp { flex: 1; }',
    '.v-SCHD .sub2 a { letter-spacing: .06em; text-transform: none; font-weight: 500; font-size: var(--t-meta); }',
    '.v-SCHD .dg { display: grid; grid-template-columns: 58px 1fr auto; gap: 0 8px; align-items: center; height: 30px; border-bottom: 1px solid var(--ln); font: 11.5px var(--mono); }',
    '.v-SCHD .dg:first-of-type { border-top: 1px solid var(--ln2); }',
    '.v-SCHD .dg .d { color: var(--mu); }',
    '.v-SCHD .dg.past { opacity: .55; }',
    '.v-SCHD .dg .o { display: inline-flex; align-items: center; gap: 5px; }',
    '.v-SCHD .dg .o i { font-style: normal; color: var(--mu); width: 14px; }',
    '.v-SCHD .dg .o em { font-style: normal; font-weight: 700; font-size: var(--t-lab); color: var(--tx2); margin-left: 3px; }',
    '.v-SCHD .dg .w { color: var(--tx2); display: inline-flex; gap: 8px; align-items: center; }',
    '.v-SCHD .dg .sf { font: var(--t-lab) var(--mono); padding: 1px 4px; border-radius: 2px; min-width: 38px; text-align: right; }',
    '.v-SCHD .gpd { margin: 2px 0 4px; }',
    '.v-SCHD .sc-s .lgd { margin: -4px 0 10px; gap: 4px 14px; }',
    '.v-SCHD .lgd .sw { display: inline-block; width: 9px; height: 9px; border-radius: 1px; margin-right: 6px; vertical-align: -1px; }',
    '.v-SCHD .lgd .sw.dl { width: 14px; height: 0; border-top: 1.5px dashed var(--tx2); vertical-align: 3px; border-radius: 0; }',
    '.v-SCHD .gpd svg { display: block; overflow: visible; }',
    '.v-SCHD .gpd text { font: 500 9.5px var(--mono); fill: var(--mu); }',
    '.v-SCHD .best { display: grid; grid-template-columns: 1fr 1fr; gap: 0 24px; }',
    '.v-SCHD .best h3 { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); margin: 14px 0 6px; }',
    '.v-SCHD .best button { display: flex; align-items: center; gap: 7px; width: 100%; height: 27px; border-bottom: 1px solid var(--ln); font: 600 12px var(--mono); color: var(--tx); text-align: left; }',
    '.v-SCHD .best button:hover { background: var(--pn2); }',
    '.v-SCHD .best button span:last-child { margin-left: auto; font-weight: 500; }',
    '.v-SCHD .meth { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 8px 24px; margin: 6px 0 4px; font-size: 13px; color: var(--tx2); max-width: 1100px; }',
    '.v-SCHD .meth dt { font: 600 var(--t-lab)/1.6 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); }',
    '.v-SCHD .meth dd { margin: 0; line-height: 1.5; }',
    '@media (max-width: 1300px) {',
    '  .v-SCHD .sc { grid-template-columns: minmax(0, 1fr); }',
    '  .v-SCHD .sc-s { position: static; }',
    '}',
    '@container pane (max-width: 1000px) {',
    '  .v-SCHD .sc { grid-template-columns: minmax(0, 1fr); }',
    '  .v-SCHD .sc-s { position: static; }',
    '}',
    '@container pane (max-width: 900px) {',
    '  .v-SCHD table.mx th.tm { width: 74px; }',
    '  .v-SCHD .tmc small, .v-SCHD td.c .o .tc { display: none; }',
    '  .v-SCHD table.mx th.vl { width: 84px; }',
    '  .v-SCHD .vc .db { display: none; }',
    '  .v-SCHD table.mx th.hb, .v-SCHD table.mx td.hb { display: none; }',
    '  .v-SCHD .meth { grid-template-columns: minmax(0, 1fr); }',
    '}',
    '@container pane (max-width: 560px) {',
    '  .v-SCHD .best { grid-template-columns: 1fr; }',
    '}'
  ].join('\n');

  function css() { if (!document.getElementById('css-SCHD')) { var s = document.createElement('style'); s.id = 'css-SCHD'; s.textContent = CSS; document.head.appendChild(s); } }
  var E = function (s) { return T.esc(s); };
  var SORT = 'val', ASC = false, LEFT = true;
  var DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function addDays(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  function render(root, args, ctx) {
    css();
    var m = T.meta, today = T.today(), cw = Math.max(0, T.week(today));
    /* default week: this one, or next once this week has one or no slate days left (the route can still name any week) */
    var seenD = {}, slateLeft = 0;
    T.G.forEach(function (g) { if (g.d >= today && g.d >= T.W[cw].s && g.d <= T.W[cw].e && !g.f && !seenD[g.d]) { seenD[g.d] = 1; slateLeft++; } });
    var dw = T.W[cw + 1] && slateLeft <= 1 ? cw + 1 : cw;
    var endTxt = dw === cw ? '' : today >= T.W[cw].e ? (slateLeft ? 'this week ends tonight' : 'this week ends today') : slateLeft ? 'this week has one slate day left' : 'this week has no games left';
    var w = dw, tri = null;
    args.forEach(function (a) { var s = String(a); if (/^W\d+$/i.test(s)) { w = +s.slice(1); } else if (T.TM[s.toUpperCase()]) tri = s.toUpperCase(); });
    if (!T.W[w]) w = dw;
    var wk = T.W[w], days = []; for (var i = 0; i < 7; i++) days.push(addDays(wk.s, i));
    var gamesOn = {}; T.G.forEach(function (g) { gamesOn[g.d] = (gamesOn[g.d] || 0) + 1; });
    var isOff = function (d) { var n = gamesOn[d] || 0; return n > 0 && n <= OFFMAX; };
    var useLeft = LEFT && w === cw;
    var softTxt = function (s) { return s > 0.02 ? 'soft' : s < -0.02 ? 'tough' : 'average'; };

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
    var byVal = tris.slice().sort(function (a, b) { return data[b].val - data[a].val || a.localeCompare(b); });

    /* ---------- header ---------- */
    var wkIdx = []; for (var q = 0; q < T.W.length; q++) if (q >= cw && q <= cw + 2) wkIdx.push(q);
    if (wkIdx.indexOf(w) < 0) wkIdx.push(w);
    var wname = function (q) { return q === cw ? 'This week' : q === cw + 1 ? 'Next week' : q < cw ? 'Past week' : 'In ' + (q - cw) + ' weeks'; };
    var head = T.page({
      crumbs: tri ? [['Schedule', '#/SCHD' + (w !== dw ? '/W' + w : '')], tri] : ['Schedule'], title: 'Schedule',
      sub: '<span>' + E(T.weekLabel(w)) + (tri ? ' · ' + tri : '') + '</span><span class="m">' + (useLeft ? 'games left from today' : 'full week') + '</span>' + T.asof('sched'),
      tabs: wkIdx.map(function (q) { return ['W' + q, wname(q) + '<span class="wl">' + T.weekLabel(q) + '</span>', '#/SCHD/' + (tri ? tri + '/' : '') + 'W' + q]; }),
      tab: 'W' + w, base: '#/SCHD'
    });

    /* ---------- grid section ---------- */
    var maxN = Math.max.apply(null, tris.map(function (k) { return data[k].n; })), atMax = tris.filter(function (k) { return data[k].n === maxN; });
    var bestK = byVal[0], offDays = days.filter(function (d) { return isOff(d) && (!useLeft || d >= today); });
    var gridHead = (dw !== cw && w === dw ? 'Week of ' + T.day(wk.s).slice(4) + ' (' + endTxt + '): ' : '') + (maxN ? (atMax.length === 1 ? '<b>' + atMax[0] + '</b> is the only team with ' : atMax.length + ' teams have ') + plural(maxN, 'game') + (useLeft ? ' left' : '') +
      '; <b>' + bestK + '</b> has the best schedule value ' + data[bestK].val.toFixed(2) + ' (games × opponent softness).' : 'No games ' + (useLeft ? 'left ' : '') + 'in ' + T.weekLabel(w) + '.');
    var seg = w === cw ? UI.seg('left', useLeft ? 'left' : 'all', [['left', 'Games left'], ['all', 'Full week']], 'Games counted') : '';
    var legend = '<div class="lgd">' + UI.heatLegend([-0.15, 0, 0.15], { label: 'opponent defence: ESPN pts allowed vs league (green = soft)' }, function (v) { return T.sg(v * 100, 0) + '%'; }) +
      '<span><b>B2B</b>second night of a back-to-back</span><span><b>OFF</b>day with ≤ ' + OFFMAX + ' games league-wide' + (offDays.length ? ' (' + offDays.map(function (d) { return T.day(d, false).slice(0, 3); }).join(', ') + ')' : '') + '</span><span>faded = played or not counted</span></div>';
    var cupL = (m.cup || []).filter(function (c) { return c.d >= wk.s && c.d <= wk.e; }).map(function (c) {
      var ts = Object.keys(c.cand);
      return T.day(c.d) + ': ' + c.n + ' ' + E(c.l) + (c.n === 1 ? '' : 's') + ', teams not set; ' + (c.n * 2) + ' of ' + ts.map(function (t) { return '<b>' + t + '</b>' + (c.cand[t] == null ? '' : ' ' + T.pct(c.cand[t])); }).join(' ') + ' get an extra game';
    });
    var cup = cupL.length ? '<p class="honest cup"><b>Not in the grid yet.</b> ' + cupL.join('; ') + ' (schedule file of ' + E(m.sched_asof) + '). Off-night flags can be undercounts.</p>' : '';

    var SORTS = {
      tm: function (k) { return k; }, n: function (k) { return data[k].n; }, off: function (k) { return data[k].off; }, b2b: function (k) { return data[k].b2b; },
      soft: function (k) { return data[k].soft; }, val: function (k) { return data[k].val; }
    };
    function thead() {
      var th = function (key, label, cls, tip) { var on = SORT === key; return '<th scope="col" class="' + (cls || '') + (on ? ' on' + (ASC ? ' asc' : '') : '') + '" data-sort="' + key + '" aria-sort="' + (on ? (ASC ? 'ascending' : 'descending') : 'none') + '"' + (tip ? ' data-tip="' + E(tip) + '"' : '') + '><button type="button" class="thb">' + label + '</button></th>'; };
      return '<tr>' + th('tm', 'Team', 'tm') + days.map(function (d, i) {
        var o = isOff(d), n = gamesOn[d] || 0;
        return '<th scope="col" class="dy' + (o ? ' off' : '') + (d === today ? ' td' : '') + '" data-tip="' + E(T.day(d, false) + ': ' + plural(n, 'game') + ' league-wide' + (o ? ' (off-night day)' : n ? '' : ': none in the schedule file (Cup knockout day or not yet released)') + (d === today ? ' · today' : '')) + '">' + DOW[i] + '<b>' + d.slice(8).replace(/^0/, '') + '</b><span class="cn">' + (n ? (o ? 'off · ' : '') + n + (o ? '' : ' g') : '–') + '</span></th>';
      }).join('') +
        th('n', 'G', 'n nm', 'Games ' + (useLeft ? 'still to play' : 'this week')) + th('off', 'Off', 'n nm', 'Games on off-night days (≤ ' + OFFMAX + ' games league-wide)') + th('b2b', 'B2B', 'n nm hb', 'Second nights of back-to-backs') +
        th('soft', 'Soft', 'n nm2 hb', 'Average opponent softness: opponents\' ESPN pts allowed vs league, % (retrodictive, last 10 games)') +
        th('val', 'Value', 'n vl', 'Schedule value = sum over games of 1 + ' + W_SOFT + ' × opponent softness + ' + W_OFF + ' if an off-night game − ' + W_B2B + ' if the second night of a back-to-back. Games-equivalent; bar vs league mean.') + '</tr>';
    }
    function cell(k, d) {
      var x = data[k].byDay[d], off = isOff(d), cl = 'c' + (off ? ' off' : '');
      if (!x) return '<td class="' + cl + '"><span class="nogm">·</span></td>';
      var o = T.TM[x.opp], soft = o ? o.fpar : null, g = x.g, past = !x.live || x.f, res = '';
      if (x.f && g.sc) { var won = x.home ? g.sc[0] > g.sc[1] : g.sc[1] > g.sc[0]; res = '<span class="rs ' + (won ? 'up' : 'dn') + '">' + (won ? 'W' : 'L') + '</span>'; }
      var tip = k + ' ' + (x.home ? 'vs' : '@') + ' ' + x.opp + ' · ' + T.day(d, false) + (g.f && g.sc ? ' · final ' + g.sc[x.home ? 0 : 1] + '–' + g.sc[x.home ? 1 : 0] : ' · ' + T.tipET(g.utc) + ' ET') +
        (soft != null ? ' · ' + x.opp + ' defence: opponents score ' + T.sg(soft * 100, 1) + '% vs league (' + softTxt(soft) + ')' : '') +
        (x.p != null && !x.f ? ' · Desk win prob ' + T.pct(x.p) : '') + (x.b2b ? ' · second night of a back-to-back' : '') + (off ? ' · off-night day (' + (gamesOn[d] || 0) + ' games league-wide)' : '') + (past && !x.f ? ' · not counted (before today)' : '');
      return '<td class="' + cl + (past ? ' past' : '') + '" style="' + (past ? '' : T.heat(soft, 0.15)) + '" data-tip="' + E(tip) + '"><span class="o"><i>' + (x.home ? 'vs' : '@') + '</i>' + T.logo(x.opp, '', '') + '<span class="tc">' + x.opp + '</span>' + res + '</span>' + (x.b2b && !x.f ? '<span class="b2">B2B</span>' : '') + '</td>';
    }
    function tbody() {
      var f = SORTS[SORT], list = tris.slice().sort(function (a, b) {
        var va = f(a), vb = f(b), c = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
        if (c === 0) c = data[a].val - data[b].val; if (c === 0) c = b.localeCompare(a);
        return ASC ? c : -c;
      });
      return list.map(function (k) {
        var r = data[k], dv = r.val - meanVal;
        return '<tr data-tri="' + k + '"' + (k === tri ? ' class="pick" aria-selected="true"' : '') + '><td class="tm"><span class="tmc">' + T.logo(k, '', '') + k + '<small>' + r.t.w + '–' + r.t.l + '</small></span></td>' +
          days.map(function (d) { return cell(k, d); }).join('') +
          '<td class="nu' + (r.n > meanN + 0.4 ? ' hi' : '') + '">' + r.n + '</td><td class="nu' + (r.off ? ' hi' : '') + '">' + (r.off || '<span class="dim">0</span>') + '</td><td class="nu hb">' + (r.b2b || '<span class="dim">0</span>') + '</td>' +
          '<td class="nu hb" style="' + T.heat(r.soft, 0.15) + '">' + T.sg(r.soft * 100, 1) + '</td>' +
          '<td class="vlc"><span class="vc"><span class="' + T.cls(dv, 0.05) + '">' + (r.n ? r.val.toFixed(2) : T.DASH) + '</span>' + T.dbar(dv, maxDev, 52) + '</span></td></tr>';
      }).join('');
    }
    var grid = UI.section({
      label: 'Week grid <i>· games by team</i>', meta: T.asof('sched') + ' · ' + T.asof('desk'), right: seg, head: gridHead,
      body: legend + cup + '<div class="tw"><table class="grid mx"><thead></thead><tbody></tbody></table></div>'
    });

    /* ---------- side: team week, or the league overview ---------- */
    var stopChart = null;
    function teamSide() {
      var r = data[tri], t = r.t, pl = T.POOL.filter(function (p) { return p.t === tri; });
      var rk = T.rank(pl, { mode: 'wk', week: w }).filter(function (x) { return x.mult > 0.05; }).slice(0, 9);
      var gl = r.gs.map(function (x) {
        var o = T.TM[x.opp], soft = o ? o.fpar : null, past = !x.live || x.f, res;
        if (x.f && x.g.sc) { var won = x.home ? x.g.sc[0] > x.g.sc[1] : x.g.sc[1] > x.g.sc[0], hi2 = Math.max.apply(null, x.g.sc), lo2 = Math.min.apply(null, x.g.sc); res = '<span class="' + (won ? 'up' : 'dn') + '">' + (won ? 'W ' + hi2 + '–' + lo2 : 'L ' + lo2 + '–' + hi2) + '</span>'; }
        else res = x.p != null ? '<span data-tip="Desk win probability">' + T.pct(x.p) + '</span>' : '<span class="dim">–</span>';
        return '<div class="dg' + (past ? ' past' : '') + '"><span class="d">' + T.day(x.d, false).replace(/ \w+$/, '') + '</span><span class="o"><i>' + (x.home ? 'vs' : '@') + '</i>' + T.logo(x.opp, '', '') + x.opp + (x.b2b ? '<em>B2B</em>' : '') + (isOff(x.d) ? '<em>OFF</em>' : '') + '</span>' +
          '<span class="w">' + res + '<span class="sf" style="' + T.heat(soft, 0.15) + '" data-tip="' + E(x.opp + ' defence: opponents score ' + T.sg((soft || 0) * 100, 1) + '% vs league (' + softTxt(soft || 0) + ')') + '">' + T.sg((soft || 0) * 100, 0) + '%</span></span></div>';
      }).join('') || UI.empty('', 'No games this week in the schedule file.');
      var hd = tri + ' has ' + plural(r.n, 'game') + (useLeft ? ' left' : '') + (r.off ? ', ' + (r.off === 1 ? 'one on an off-night' : r.off + ' on off-nights') : '') + (r.b2b ? ', ' + r.b2b + ' B2B' : '') + (rk.length ? '; ' + T.plink(rk[0].p.id) + ' projects ' + T.fx(rk[0].v, 0) + ' pts.' : '.');
      var tbl = rk.length ? UI.table({
        cols: [
          { k: 'n', l: 'Player', get: function (x) { return x.p.n; }, fmt: function (v, x) { return T.plink(x.p.id) + ' <span class="mu sm mono">' + E(x.p.pos) + '</span>' + T.stag(x.p); } },
          { k: 'fp', l: 'Pts/g', num: true, d: 1, cls: 'mu', tip: 'ESPN points per game when he plays (sim)', get: function (x) { return x.p.fp; } },
          { k: 'mult', l: 'Gms', num: true, d: 1, tip: 'Expected games he plays: sum of P(plays) over the games counted', cls: function (v) { return v < r.n - 0.5 ? 'b' : 'mu'; } },
          { k: 'v', l: 'Week', num: true, d: 0, cls: 'b', tip: 'Projected ESPN points for the week: per game × expected games' }
        ], rows: rk, sort: 'v', dense: true, href: function (x) { return '#/PLYR/' + x.p.id; }
      }) : UI.empty('', 'No projected players.');
      return UI.section({
        label: tri + ' <i>· ' + E(T.weekLabel(w)) + '</i>', meta: T.asof('sched') + ' · ' + T.asof('proj'), head: hd,
        body: '<div class="th1">' + T.logo(tri, 'lg2', '') + '<div><div class="tn">' + E(t.city + ' ' + t.name) + '</div><div class="ts">' + t.w + '–' + t.l + ' · net ' + T.sg(t.r[0], 1) + ' (#' + t.rank + ') · D #' + t.drank + ' · opp. pts allowed ' + T.sg(t.fpar * 100, 1) + '%</div></div><button type="button" class="x" data-clear="1">Close</button></div>' +
          gl + '<div class="sub2">Top fantasy players · ' + (useLeft ? 'rest of week' : 'week') + '<span class="sp"></span><a href="#/RANK/' + tri + '/WK/W' + w + '">Rank ›</a></div>' + tbl +
          '<p class="honest">Projection from the latest sim run (through <b>' + T.day(m.sim_thru) + '</b>) times availability; not a forward run. Games counted: <b>' + (useLeft ? 'from today' : 'whole week') + '</b>.</p>'
      });
    }
    /* games per day across every week in the window: bars (off-night days in the accent), a dashed line at the off-night
       threshold, the shown week shaded; each column links to its week */
    function gpdChart(W) {
      var ws = T.W.map(function (x, q) { return q; }), nd = ws.length * 7, maxn = 1, j, k;
      ws.forEach(function (q) { for (j = 0; j < 7; j++) maxn = Math.max(maxn, gamesOn[addDays(T.W[q].s, j)] || 0); });
      var top = Math.max(5, Math.ceil(maxn / 5) * 5), L = 22, H = 104, B = 18, pw = W - L, bw = pw / nd;
      var Y = function (v) { return H - v / top * H; };
      var s = '<svg width="' + W + '" height="' + (H + B) + '" viewBox="0 0 ' + W + ' ' + (H + B) + '" role="img" aria-label="Games per day league-wide">';
      ws.forEach(function (q) { if (q === w) s += '<rect x="' + (L + q * 7 * bw).toFixed(1) + '" y="0" width="' + (7 * bw).toFixed(1) + '" height="' + H + '" fill="var(--pn2)"/>'; });
      for (k = 0; k <= top; k += 5) s += '<line x1="' + L + '" x2="' + W + '" y1="' + Y(k).toFixed(1) + '" y2="' + Y(k).toFixed(1) + '" stroke="var(--ln)"/><text x="' + (L - 5) + '" y="' + (Y(k) + 3).toFixed(1) + '" text-anchor="end">' + k + '</text>';
      s += '<text x="' + (L + 3) + '" y="' + (Y(top) + 9).toFixed(1) + '">games per day</text>';
      s += '<line x1="' + L + '" x2="' + W + '" y1="' + Y(OFFMAX + 0.5).toFixed(1) + '" y2="' + Y(OFFMAX + 0.5).toFixed(1) + '" stroke="var(--tx2)" stroke-dasharray="3 3"/>';
      ws.forEach(function (q) {
        for (j = 0; j < 7; j++) {
          var d = addDays(T.W[q].s, j), n = gamesOn[d] || 0, x = L + (q * 7 + j) * bw, off = isOff(d);
          s += '<a href="#/SCHD/' + (tri ? tri + '/' : '') + 'W' + q + '"><g data-tip="' + E(T.day(d, false) + ': ' + plural(n, 'game') + (off ? ' (off-night day)' : n ? '' : ' in the schedule file') + (d === today ? ' · today' : '')) + '">' +
            '<rect x="' + x.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent"/>' +
            (n ? '<rect x="' + (x + 1).toFixed(1) + '" y="' + Y(n).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + (H - Y(n)).toFixed(1) + '" rx="1" fill="' + (off ? 'var(--am)' : 'var(--bar)') + '"/>' : '') +
            (d === today ? '<path d="M' + (x + bw / 2).toFixed(1) + ' ' + (H + 3) + 'l3.5 5h-7z" fill="var(--tx)"/>' : '') + '</g></a>';
        }
        s += '<text x="' + (L + q * 7 * bw + 1).toFixed(1) + '" y="' + (H + B - 2) + '">' + T.day(T.W[q].s, false).replace(/^\w+ /, '') + '</text>';
      });
      return s + '<line x1="' + L + '" x2="' + W + '" y1="' + H + '" y2="' + H + '" stroke="var(--ln2)"/></svg>';
    }
    function overview() {
      var allOff = [], q2, j2; for (q2 = 0; q2 < T.W.length; q2++) for (j2 = 0; j2 < 7; j2++) { var d2 = addDays(T.W[q2].s, j2); if (isOff(d2) && d2 >= today) allOff.push(d2); }
      var hd = allOff.length ? plural(allOff.length, 'off-night') + ' ahead in the window; next is ' + T.day(allOff[0], false) + ' (' + gamesOn[allOff[0]] + ' games).' : 'No off-nights (≤ ' + OFFMAX + ' games) ahead in the window.';
      var li = function (k) { return '<button type="button" data-tri="' + k + '">' + T.logo(k, '', '') + '<span>' + k + '</span><span class="' + T.cls(data[k].val - meanVal, 0.05) + '">' + data[k].val.toFixed(2) + '</span></button>'; };
      return UI.section({
        label: 'League schedule <i>· games per day</i>', meta: T.asof('sched'), head: hd,
        body: '<div class="lgd"><span><i class="sw" style="background:var(--am)"></i>off-night day (≤ ' + OFFMAX + ' games)</span><span><i class="sw" style="background:var(--bar)"></i>other days</span><span><i class="sw dl"></i>threshold</span><span>▲ today</span></div><div class="gpd"></div><div class="best"><div><h3>Best value</h3>' + byVal.slice(0, 5).map(li).join('') + '</div><div><h3>Worst value</h3>' + (byVal.filter(function (k) { return data[k].n > 0; }).slice(-5).reverse().map(li).join('') || '<span class="mu">' + T.DASH + '</span>') + '</div></div>' +
          '<p class="honest">Click a team row for its week and top fantasy players. A column in the chart opens its week.</p>'
      });
    }

    var method = UI.fold({
      label: 'Method', id: 'schd-method', meta: T.asof('sched'),
      body: '<dl class="meth">' +
        '<dt>Schedule value</dt><dd>Sum over the games counted of 1 + ' + W_SOFT + ' × opponent softness + ' + W_OFF + ' for an off-night game − ' + W_B2B + ' for the second night of a back-to-back, in games-equivalent. Green/red = above/below the league mean (' + meanVal.toFixed(2) + ').</dd>' +
        '<dt>Soft D</dt><dd>Opponents\' actual ESPN points per game against that team over its last 10 games through ' + T.day(m.sim_thru) + ', vs the league mean. A recent-results measure, <span class="retro">RETRO</span> retrodictive.</dd>' +
        '<dt>Off-night</dt><dd>A day with ' + OFFMAX + ' or fewer games league-wide: more open lineup slots for streamers.</dd>' +
        '<dt>Games counted</dt><dd>This week: from today (Games left) or the whole week (Full week). Other weeks: the whole week.</dd>' +
        '<dt>Cup weeks</dt><dd>NBA Cup knockout games with no known teams are absent from the schedule file (' + E(m.sched_asof) + '), so those weeks look light and off-night flags can be undercounts.</dd></dl>'
    });

    root.innerHTML = head + '<div class="sc"><div class="sc-m">' + grid + '</div><aside class="sc-s"></aside></div>' + method;
    var thd = root.querySelector('.mx thead'), tbd = root.querySelector('.mx tbody'), side = root.querySelector('.sc-s');
    function drawTable() { thd.innerHTML = thead(); tbd.innerHTML = tbody(); }
    function drawSide() {
      if (stopChart) { stopChart(); stopChart = null; }
      side.innerHTML = tri ? teamSide() : overview();
      var g = side.querySelector('.gpd'); if (g) stopChart = UI.mount(g, gpdChart);
    }
    drawTable(); drawSide();
    if (tri) { var s0 = tbd.querySelector('tr.pick'); if (s0 && s0.scrollIntoView) s0.scrollIntoView({ block: 'nearest' }); }

    function select(k) {
      tri = k;
      tbd.querySelectorAll('tr').forEach(function (r) { var on = r.dataset.tri === k; r.classList.toggle('pick', on); if (on) r.setAttribute('aria-selected', 'true'); else r.removeAttribute('aria-selected'); });
      drawSide();
      ctx.replace(T.href('SCHD', (k ? [k] : []).concat(w !== dw ? ['W' + w] : [])));
      var s = tbd.querySelector('tr.pick'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
    }
    function onClick(e) {
      if (!root.contains(e.target)) return;
      var sg = e.target.closest('[data-seg="left"] button');
      if (sg) { LEFT = sg.dataset.v === 'left'; T.rerender(); return; }
      var th = e.target.closest('.mx th[data-sort]');
      if (th) { var k = th.dataset.sort, kb = e.target.closest('.thb'); if (k === SORT) ASC = !ASC; else { SORT = k; ASC = k === 'tm'; } drawTable(); if (kb) { var nb = thd.querySelector('th[data-sort="' + k + '"] .thb'); if (nb) nb.focus(); } return; }
      if (e.target.closest('[data-clear]')) { select(null); return; }
      var ov = e.target.closest('.best button[data-tri]');
      if (ov) { select(ov.dataset.tri); return; }
      if (e.target.closest('a')) return;
      var tr = e.target.closest('.mx tbody tr[data-tri]');
      if (tr) select(tr.dataset.tri === tri ? null : tr.dataset.tri);
    }
    root.addEventListener('click', onClick);
    return function () { root.removeEventListener('click', onClick); if (stopChart) stopChart(); };
  }

  T.view('SCHD', {
    name: 'Schedule', desc: 'Week grid: 30 teams by day, opponent softness, B2B, off-night games, schedule value',
    render: render
  });
})();
