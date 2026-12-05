/* STANDINGS — #/standings[/league|/division]: conference tables with a seed-move column, record, last-10 strip, rating
   (rank), a daily rating trend from opening night (stats/daily.js), projected wins, playoff / conference-finals / Finals /
   title odds (stats/odds.js, heat-coloured) and a 1–15 seed-odds strip; cut lines after seeds 6 and 10; each row a faint
   wash of its team colour. Sort toggle: current standings / projected wins / projected seed. ROUND2 S1–S9. */
(function () {
  'use strict';
  var CSS = [
    /* S9: chronicaria-style team-colour wash (a fading band from the left; heat cells keep their own colour) */
    '.v-standings .stw tbody td { background: color-mix(in srgb, var(--tc, transparent) var(--tw, 9%), transparent); }',
    'html[data-theme="paper"] .v-standings .stw tbody td { --tw: 5.5%; }',
    '.v-standings .stw tbody td:first-child { box-shadow: inset 3px 0 0 color-mix(in srgb, var(--tc, transparent) 80%, transparent); }',
    '.v-standings .stw tbody tr:hover td { --tw: 20%; }',
    '.v-standings .stw td.mv { width: 30px; padding-right: 2px; font: 600 10.5px var(--mono); text-align: right; }',
    '.v-standings .stw th.mv { padding-right: 2px; }',
    '.v-standings .sd { font: 600 12px var(--mono); color: var(--mu); }',
    '.v-standings .stw .tnm .lg { width: 22px; height: 22px; }',
    '.v-standings .stw .tnm span { font-size: 13px; }',
    '.v-standings .sxs { display: inline-flex; gap: 1px; vertical-align: middle; }',
    '.v-standings .sxs i { width: 10px; height: 16px; background: var(--track); display: block; border-radius: 1px; }',
    '.v-standings .sxs i.g { margin-left: 4px; }',
    '.v-standings .sxh2 { display: inline-flex; gap: 1px; font: 9px var(--mono); color: var(--dim); }',
    '.v-standings .sxh2 span { width: 10px; text-align: center; } .v-standings .sxh2 span.g { margin-left: 4px; }',
    '.v-standings td.od { font: 600 12.5px var(--mono); }',
    '.v-standings td.od.z { color: var(--dim); font-weight: 400; }',
    '.v-standings .rk { min-width: 3.4em; display: inline-block; text-align: left; }',
    '.v-standings th.og { border-bottom-color: var(--am); }',
    /* cut lines after seeds 6 and 10 whenever the order is a seed order (current, projected wins, projected seed) */
    '.v-standings .cut table:is(:has(th.on.asc[data-k="seed"]), :has(th.on:not(.asc)[data-k="pw"]), :has(th.on.asc[data-k="pseed"])) tbody tr:is(:nth-child(6), :nth-child(10)) td { border-bottom: 1px dashed var(--amln); }',
    '.v-standings .dvt { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr)); gap: 0 28px; }',
    '.v-standings .leg2 { display: flex; gap: 8px 18px; flex-wrap: wrap; font: 10.5px var(--mono); color: var(--mu); margin-top: 10px; align-items: center; }',
    '.v-standings .leg2 .sxs i { width: 12px; height: 10px; }',
    '.v-standings .leg2 .up, .v-standings .leg2 .dn { font-weight: 600; }',
    '@media (max-width: 1400px) { .v-standings .stw table.grid td, .v-standings .stw table.grid th { padding-left: 7px; padding-right: 7px; } .v-standings .sxs i, .v-standings .sxh2 span { width: 7px; } .v-standings .sxs i.g, .v-standings .sxh2 span.g { margin-left: 3px; } }',
    '@media (max-width: 1100px) { .v-standings .dvt { grid-template-columns: minmax(0, 1fr); } .v-standings .stw .tnm span { display: none; } }'
  ].join('\n');
  function css() {
    if (document.getElementById('css-standings')) return;
    var s = document.createElement('style'); s.id = 'css-standings';
    s.textContent = CSS + '\n' + T.H.teams.map(function (t) { return '.v-standings .stw tr[data-href="#/team/' + t.tri + '"] { --tc: ' + T.color(t.tri) + '; }'; }).join('\n');
    document.head.appendChild(s);
  }

  var DIVS = [['E', 'Atlantic', ['BOS', 'BKN', 'NYK', 'PHI', 'TOR']], ['E', 'Central', ['CHI', 'CLE', 'DET', 'IND', 'MIL']], ['E', 'Southeast', ['ATL', 'CHA', 'MIA', 'ORL', 'WAS']],
    ['W', 'Northwest', ['DEN', 'MIN', 'OKC', 'POR', 'UTA']], ['W', 'Pacific', ['GSW', 'LAC', 'LAL', 'PHX', 'SAC']], ['W', 'Southwest', ['DAL', 'HOU', 'MEM', 'NOP', 'SAS']]];
  var TABS = [['conference', 'Conference'], ['league', 'League'], ['division', 'Division']];
  var SORTS = [['seed', 'Current'], ['pw', 'Proj wins'], ['pseed', 'Proj seed']];
  var esc = function (s) { return T.esc(s); }, DASH = T.DASH, MINUS = '−', ODDC = '--up';
  function num(v) { return v != null && !isNaN(v); }
  function wpct(t) { return t.w == null || t.w + t.l === 0 ? null : t.w / (t.w + t.l); }
  function gbS(g) { return g == null || g <= 0 ? DASH : g === 0.5 ? '½' : (g % 1 ? Math.floor(g) + '½' : String(g)); }
  function strip(s) { return String(s).replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, 'x'); }
  function getSort() { try { var v = localStorage.getItem('hd.stsort'); return SORTS.some(function (x) { return x[0] === v; }) ? v : 'seed'; } catch (e) { return 'seed'; } }
  function setSort(v) { try { localStorage.setItem('hd.stsort', v); } catch (e) { /* private mode */ } }

  /* one row object per team; seeds within conference (odds.js rank when present: win %, then point differential) */
  function build(O, D) {
    var out = {}, fin = (T.H.finals || []).slice().sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    var dates = D && D.meta ? D.meta.n : 0;
    T.H.teams.forEach(function (t) {
      var rs = fin.filter(function (f) { return f[1] === t.tri || f[2] === t.tri; }).map(function (f) { return T.result(f, t.tri); });
      var hw = 0, hl = 0, aw = 0, al = 0, pf = 0, pa = 0;
      rs.forEach(function (r) { if (r.home) { if (r.won) hw++; else hl++; } else { if (r.won) aw++; else al++; } pf += r.us; pa += r.them; });
      var l10 = rs.slice(-10), sk = 0, last = rs.length ? rs[rs.length - 1].won : null; for (var i = rs.length - 1; i >= 0 && rs[i].won === last; i--) sk++;
      var ot = O && O.teams ? O.teams[t.tri] : null, now = ot ? ot.now : null, prev = ot ? ot.prev : null;
      var sp = null, od = null;
      if (now && now.seeds) { var tot = now.seeds.reduce(function (a, b) { return a + b; }, 0) || 1; sp = now.seeds.map(function (x) { return x / tot; }); }
      else { od = T.seedOdds(t); sp = od ? od.p : null; }
      var pseed = sp ? sp.reduce(function (a, p, k) { return a + p * (k + 1); }, 0) : null;
      /* D1 daily net rating, opening night -> as-of (falls back to the Desk's own history) */
      var h = null, dt = D && D.teams ? D.teams[t.tri] : null;
      if (dt && dt.o && dt.d) { var o = cum(dt.o), d = cum(dt.d); h = o.map(function (v, k) { return v + d[k]; }); }
      else h = (t.h || []).map(function (v) { return v == null ? null : v / 10; });
      out[t.tri] = { tri: t.tri, t: t, name: t.name, conf: t.conf, w: t.w, l: t.l, wp: wpct(t), home: hw + '-' + hl, away: aw + '-' + al, l10: l10,
        l10w: l10.filter(function (r) { return r.won; }).length, sk: last == null ? '' : (last ? 'W' : 'L') + sk, skv: last == null ? 0 : last ? sk : -sk,
        mg: rs.length ? (pf - pa) / rs.length : null, net: t.r ? t.r[0] : null, off: t.r ? t.r[1] : null, def: t.r ? t.r[2] : null,
        rank: t.rank, orank: t.orank, drank: t.drank, pw: t.pw, sp: sp, pseed: pseed,
        po: now ? now.po : od ? od.top6 + od.playin * 0.5 : null, cf: now ? now.cf : null, fin: now ? now.fin : null, title: now ? now.title : null,
        prev: prev, oseed: ot && ot.rank ? ot.rank.seed : null, oseedP: ot && ot.rank_prev ? ot.rank_prev.seed : null,
        lg: ot && ot.rank ? ot.rank.lg : null, lgP: ot && ot.rank_prev ? ot.rank_prev.lg : null, h: h, hn: dates };
    });
    ['E', 'W'].forEach(function (c) {
      var cs = Object.keys(out).map(function (k) { return out[k]; }).filter(function (r) { return r.conf === c; }).sort(function (a, b) {
        if (a.oseed != null && b.oseed != null) return a.oseed - b.oseed;
        return ((b.wp || 0) - (a.wp || 0)) || ((b.w || 0) - (a.w || 0)) || ((b.mg || -99) - (a.mg || -99));
      });
      var L = cs[0];
      cs.forEach(function (r, i) { r.seed = i + 1; r.mv = r.oseedP != null && r.oseed != null ? r.oseedP - r.oseed : null; r.gb = L && r.w != null ? ((L.w - r.w) + (r.l - L.l)) / 2 : null; });
    });
    return out;
  }
  function cum(a) { var v = 0; return T.unpack(a).map(function (x) { return (v += x) / 100; }); }
  function gbBetween(a, b) { return ((a.w - b.w) + (b.l - a.l)) / 2; }

  /* seed-odds strip (1–15, gaps after 6 and 10), amber = likelier */
  function seedA(p) { return p <= 0.0005 ? 0 : Math.min(100, 10 + Math.pow(p / 0.35, 0.75) * 90); }
  function seedStrip(r) {
    if (!r.sp) return '<span class="dim">' + DASH + '</span>';
    return '<span class="sxs" data-tip="' + esc(r.tri + ' · most likely ' + T.ordinal(r.sp.indexOf(Math.max.apply(null, r.sp)) + 1) + ' · average seed ' + T.fx(r.pseed, 1)) + '">' + r.sp.map(function (p, i) {
      var a = seedA(p);
      return '<i' + (i === 6 || i === 10 ? ' class="g"' : '') + ' style="' + (a ? 'background:color-mix(in srgb, var(--am) ' + a.toFixed(0) + '%, var(--track))' : '') + '" data-tip="' + esc(r.tri + ' · ' + T.ordinal(i + 1) + ' seed ' + (p * 100).toFixed(1) + '%') + '"></i>';
    }).join('') + '</span>';
  }
  function stripHead() { var s = '<span class="sxh2">'; for (var i = 1; i <= 15; i++) s += '<span' + (i === 7 || i === 11 ? ' class="g"' : '') + '>' + (i === 1 || i === 6 || i === 10 || i === 15 ? i : '') + '</span>'; return s + '</span>'; }
  function sg(v) { return '<span class="' + T.cls(v, 0.05) + '">' + T.sg(v, 1) + '</span>'; }
  function mvCell(v) { return !num(v) || v === 0 ? '' : '<span class="' + (v > 0 ? 'up' : 'dn') + '">' + (v > 0 ? '▲' : '▼') + Math.abs(v) + '</span>'; }
  /* odds cell: percentage, or fair American odds when the Odds toggle is on (G10) */
  function oddsFmt(key) {
    return function (v, r) {
      if (!num(v)) return DASH;
      var was = r.prev && num(r.prev[key]) ? r.prev[key] : null, ch = was == null ? '' : ' (' + (v - was >= 0 ? '+' : MINUS) + Math.abs((v - was) * 100).toFixed(1) + ' since ' + T.day(T.oddsNow().meta.prev_through) + ')';
      var txt = T.vegas.on() ? (v < 0.001 ? DASH : v > 0.999 ? 'lock' : T.vegas.american(v)) : v >= 0.995 && v < 1 ? '&gt;99%' : v > 0 && v < 0.005 ? '&lt;1%' : v === 0 ? '0' : Math.round(v * 100) + '%';
      return '<span data-tip="' + esc(r.tri + ' ' + (v * 100).toFixed(1) + '%' + ch) + '">' + txt + '</span>';
    };
  }
  function oddsCol(k, l, tip, hi) { return { k: k, l: l, num: true, tip: tip, fmt: oddsFmt(k), cls: function (v) { return 'od' + (num(v) && v < 0.005 ? ' z' : ''); }, heat: { domain: [0, hi], seq: true, max: 34, gamma: 1.1, color: ODDC } }; }

  function cols(kind, hasOdds, hasDaily, R) {
    var c = [{ k: 'mv', l: '', num: true, nosort: true, cls: 'mv', tip: kind === 'league' ? 'League rank change since the previous game day' : 'Seed change since the previous game day', fmt: mvCell }];
    if (kind === 'league') c.push({ k: 'lrank', l: '#', num: true, fmt: function (v) { return '<span class="sd">' + v + '</span>'; }, tip: 'League rank by win percentage' });
    else c.push({ k: 'seed', l: '#', num: true, tip: 'Conference seed (win %, then point differential)', fmt: function (v) { return '<span class="sd">' + v + '</span>'; } });
    c = c.concat([
      { k: 'tri', l: 'Team', st: true, fmt: function (v) { return UI.team(v, { px: 22 }); } },
      { k: 'wp', l: 'W-L', num: true, tip: 'Record (hover for home and away)', fmt: function (v, r) { return r.w == null ? DASH : '<b data-tip="' + esc('Home ' + r.home + ' · away ' + r.away + ' · ' + (r.wp == null ? '' : r.wp.toFixed(3).replace(/^0/, '')) + ' · avg margin ' + T.sg(r.mg, 1)) + '">' + r.w + '-' + r.l + '</b>'; } },
      { k: kind === 'division' ? 'dgb' : kind === 'league' ? 'gbL' : 'gb', l: 'GB', num: true, fmt: gbS, cls: 'mu', tip: kind === 'division' ? 'Games behind the division leader' : kind === 'league' ? 'Games behind the league leader' : 'Games behind the conference leader' },
      { k: 'l10w', l: 'Last 10', num: true, tip: 'Last ten games, oldest first', fmt: function (v, r) { return r.l10.length ? UI.form(r.l10, { tri: r.tri, small: true }) : DASH; } },
      { k: 'skv', l: 'Strk', num: true, fmt: function (v, r) { return '<span class="' + (v > 0 ? 'up' : v < 0 ? 'dn' : '') + '">' + (r.sk || DASH) + '</span>'; } },
      { k: 'net', l: 'Rating', num: true, heat: [-8, 0, 8], tip: 'Net rating per 100 possessions for the players expected to play next (league rank). Hover for offense and defense.',
        fmt: function (v, r) { return '<span data-tip="' + esc(r.tri + ' · offense ' + T.sg(r.off, 1) + ' ' + T.rank(r.orank) + ' · defense ' + T.sg(r.def, 1) + ' ' + T.rank(r.drank)) + '"><b>' + T.sg(v, 1) + '</b>' + T.rk(r.rank, 30) + '</span>'; } }
    ]);
    if (kind !== 'division') c.push({ k: 'h', l: 'Trend', nosort: true, tip: hasDaily ? 'Net rating each day since opening night (' + T.day(T.dailyNow().meta.d0) + ')' : 'Team rating by day this season', fmt: function (v, r) {
      var n = (v || []).filter(num); if (n.length < 2) return '';
      var last = n[n.length - 1], first = n[0];
      return '<span data-tip="' + esc(r.tri + ' · opening night ' + T.sg(first, 1) + ' → now ' + T.sg(last, 1)) + '">' + T.spark(v, { w: 84, h: 20, base: 0, fill: true, color: last >= 0 ? 'var(--up)' : 'var(--dn)' }) + '</span>';
    } });
    c.push({ k: 'pw', l: 'Proj W', num: true, tip: 'Projected final wins, mean of the simulated seasons', cls: 'am' });
    if (hasOdds) {
      var mx = function (k) { return Math.max(0.05, Math.max.apply(null, Object.keys(R).map(function (t) { return R[t][k] || 0; }))); };
      c = c.concat([
        oddsCol('po', 'Playoffs', 'Makes the playoffs: top-6 seed or wins the play-in', 1),
        oddsCol('cf', 'Conf F', 'Reaches the conference finals', Math.max(0.3, mx('cf'))),
        oddsCol('fin', 'Finals', 'Reaches the NBA Finals', Math.max(0.2, mx('fin'))),
        oddsCol('title', 'Title', 'Wins the 2027 championship', Math.max(0.12, mx('title')))
      ]);
    }
    if (kind === 'conference') c.push({ k: 'pseed', l: stripHead(), num: false, tip: 'Seed odds 1–15, brighter = likelier (sorts by average seed)', fmt: function (v, r) { return seedStrip(r); } });
    return c;
  }

  /* one-line headline (≤ 90 characters): add clauses in priority order while it still fits */
  function fit(parts) { var s = ''; parts.filter(Boolean).forEach(function (p, i) { var t = i ? s + '; ' + p : p; if (!s || strip(t).length <= 88) s = t; }); return s + '.'; }
  function confHead(rows, c) {
    var a = rows[0], b = rows[1];
    if (!a || a.w == null) return '';
    var lead = gbBetween(a, b), parts = [];
    var fav = rows.filter(function (r) { return num(r.title); }).sort(function (x, y) { return y.title - x.title; })[0];
    var p0 = '<b>' + a.tri + '</b> ' + (lead > 0 ? 'leads the ' + c + ' by ' + gbS(lead) + (lead > 1 ? ' games' : ' game') : 'is level with <b>' + b.tri + '</b> atop the ' + c);
    if (fav === a) p0 += ' and has its best title odds (' + T.pct(fav.title) + ')';
    parts.push(p0);
    if (fav && fav !== a) parts.push('<b>' + fav.tri + '</b> has the best title odds (' + T.pct(fav.title) + ')');
    var mover = rows.filter(function (r) { return num(r.mv) && r.mv !== 0; }).sort(function (x, y) { return Math.abs(y.mv) - Math.abs(x.mv); })[0];
    if (mover && Math.abs(mover.mv) >= 2) parts.push('<b>' + mover.tri + '</b> ' + (mover.mv > 0 ? 'rose ' : 'fell ') + Math.abs(mover.mv) + ' seeds');
    return fit(parts);
  }

  T.view('standings', {
    title: 'Standings', nav: 'standings',
    render: function (root, args, ctx) {
      css();
      var m = T.meta, tab = T.tab(args[0], TABS), dead = false, sortBy = getSort();
      root.innerHTML = T.page({ crumbs: ['Standings'], title: 'Standings', sub: '<span>2026-27 regular season</span><span class="m">results thru ' + esc(T.day(m.wl_thru)) + ' · ratings and odds ' + esc(T.day(m.asof)) + '</span>',
        tabs: TABS, tab: tab, base: '#/standings', right: tab === 'division' ? '' : UI.seg('stsort', sortBy, SORTS) }) + '<div class="stb">' + UI.skel(600) + '</div>';
      var host = root.querySelector('.stb');
      function draw(O, D) {
        if (dead || !T.active(host)) return;
        var R = build(O, D), all = Object.keys(R).map(function (k) { return R[k]; }), hasOdds = !!(O && O.teams), hasDaily = !!(D && D.teams);
        var meta = UI.asof(m.wl_thru, 'thru ') + ' · ' + UI.asof(hasOdds ? O.meta.asof : m.asof, 'odds ') + (T.vegas.on() && hasOdds ? ' ' + T.vegas.tag() : '');
        var sortAsc = sortBy !== 'pw';
        var legend = '<div class="leg2"><span><span class="up">▲</span><span class="dn">▼</span> seed change since ' + esc(T.day(hasOdds ? O.meta.prev_through : m.wl_thru)) + '</span>' +
          (hasOdds ? '<span>odds ' + UI.heatLegend([0, 1], { seq: true, max: 34, gamma: 1.1, color: ODDC }, function (v) { return v ? 'likely' : 'unlikely'; }) + '</span>' : '') +
          '<span>seed odds <span class="sxs">' + [0, 0.03, 0.1, 0.2, 0.35].map(function (p) { var a = seedA(p); return '<i style="' + (a ? 'background:color-mix(in srgb, var(--am) ' + a.toFixed(0) + '%, var(--track))' : '') + '"></i>'; }).join('') + '</span> 0 → 35%+</span>' +
          '<span>dashed = 6/7 and 10/11 cut lines</span>' + (hasOdds ? '<span>' + Math.round(O.meta.sims / 1000) + 'k simulated seasons, play-in and best-of-7 bracket</span>' : '') + '</div>';
        var body = '';
        if (tab === 'conference') {
          body = [['W', 'West', 'Western Conference'], ['E', 'East', 'Eastern Conference']].map(function (c) {
            var rows = all.filter(function (r) { return r.conf === c[0]; }).sort(function (a, b) { return a.seed - b.seed; });
            return UI.section({ label: c[2], meta: meta, head: confHead(rows, c[1]), cls: 'cut', body: '<div class="stw">' + UI.table({ id: 'st-' + c[0], cols: cols('conference', hasOdds, hasDaily, R), rows: rows, sort: sortBy, asc: sortAsc, href: function (r) { return T.href('team', [r.tri]); } }) + '</div>' + legend });
          }).join('');
        } else if (tab === 'league') {
          var rows = all.slice().sort(function (a, b) { return a.lg != null && b.lg != null ? a.lg - b.lg : ((b.wp || 0) - (a.wp || 0)) || ((b.mg || -99) - (a.mg || -99)); });
          rows.forEach(function (r, i) { r.lrank = i + 1; r.mv = r.lgP != null && r.lg != null ? r.lgP - r.lg : null; });
          var L0 = rows[0]; rows.forEach(function (r) { r.gbL = ((L0.w - r.w) + (r.l - L0.l)) / 2; });
          var netTop = all.slice().sort(function (a, b) { return (b.net || -99) - (a.net || -99); })[0], tTop = all.slice().sort(function (a, b) { return (b.title || 0) - (a.title || 0); })[0];
          var p0 = '<b>' + L0.tri + '</b> has the best record (' + L0.w + '-' + L0.l + ')' + (netTop === L0 ? ' and rating' : '');
          if (hasOdds && tTop === L0) p0 += (netTop === L0 ? ', and' : ' and') + ' is the title favourite (' + T.pct(tTop.title) + ')';
          var head = fit([p0, netTop !== L0 ? '<b>' + netTop.tri + '</b> rates best (' + T.sg(netTop.net, 1) + ')' : '', hasOdds && tTop && tTop !== L0 ? '<b>' + tTop.tri + '</b> is the title favourite (' + T.pct(tTop.title) + ')' : '']);
          var lc = cols('league', hasOdds, hasDaily, R), sk = sortBy === 'seed' ? 'lrank' : sortBy === 'pseed' ? 'pw' : sortBy;
          lc.splice(3, 0, { k: 'conf', l: 'Conf', cls: 'mono mu' });
          body = UI.section({ label: 'League <i>· 30 teams</i>', meta: meta, head: head, body: '<div class="stw">' + UI.table({ id: 'st-L', cols: lc, rows: rows, sort: sk, asc: sk === 'lrank', href: function (r) { return T.href('team', [r.tri]); } }) + '</div>' + legend.replace('seed change', 'rank change') });
        } else {
          body = '<div class="dvt">' + DIVS.map(function (d) {
            var rows = d[2].map(function (k) { return R[k]; }).filter(Boolean).sort(function (a, b) { return a.seed - b.seed; }), L = rows[0];
            rows.forEach(function (r) { r.dgb = ((L.w - r.w) + (r.l - L.l)) / 2; });
            var dc = cols('division', hasOdds, hasDaily, R).filter(function (c) { return ['skv', 'cf', 'fin'].indexOf(c.k) < 0; });
            var g2 = rows[1] ? gbBetween(L, rows[1]) : 0;
            return UI.section({ label: d[1] + ' <i>· ' + (d[0] === 'E' ? 'East' : 'West') + '</i>', meta: UI.asof(m.wl_thru, 'thru '),
              head: '<b>' + L.tri + '</b> ' + (g2 > 0 ? 'leads by ' + gbS(g2) : 'shares the lead') + ' at ' + L.w + '-' + L.l + '.',
              body: '<div class="stw">' + UI.table({ id: 'st-d' + d[1], dense: true, cols: dc, rows: rows, sort: 'seed', asc: true, href: function (r) { return T.href('team', [r.tri]); } }) + '</div>' });
          }).join('') + '</div>';
        }
        host.innerHTML = body;
      }
      UI.onSeg(root, 'stsort', function (v) { sortBy = v; setSort(v); draw(T.oddsNow(), T.dailyNow()); });
      Promise.all([T.odds().catch(function () { return null; }), T.daily().catch(function () { return null; })]).then(function (x) { draw(x[0], x[1]); });
      return function () { dead = true; };
    }
  });
})();
