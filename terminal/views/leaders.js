/* Leaders (P10: folded into the Players page as its `leaders` tab; #/leaders redirects to #/players/leaders in core.js).
   Grid of leaderboards (box, efficiency, ratings, hustle) with a per-game / per-36 toggle, a position filter and a
   Top 5 / Top 10 switch (round 3: DARKO shows five); on phones a group switch shows one group at a time.
   Uses window.HX from today.js. Exports:
     HX.leaders(el, L) -> cleanup fn: draws the controls + boards into el (players.js calls it for #/players/leaders)
     HX.board({title, sub, rows: [{id, n, t, v}], k, unit, med}) — one leaderboard card: the leader large with his face, the
     rest as dots on a track that runs from the qualified median (left end) to the leader (right end), small faces. */
(function () {
  'use strict';
  var esc = T.esc;
  var CSS = [
    '.v-leaders .lbg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }',
    '@media (max-width: 1280px) { .v-leaders .lbg { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
    '.hxb { border: 1px solid var(--ln); background: var(--pn); padding: 12px 14px 8px; min-width: 0; }',
    '.hxb h3 { margin: 0; font: 600 10.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx); display: flex; gap: 8px; }',
    '.hxb h3 span { margin-left: auto; color: var(--mu); font-weight: 400; letter-spacing: .04em; text-transform: none; white-space: nowrap; }',
    '.hxb .ld { display: grid; grid-template-columns: 60px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px 0 10px; border-bottom: 1px solid var(--ln2); cursor: pointer; }',
    '.hxb .ld .nm { font: 600 15px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }',
    '.hxb .ld .tm { font: 10.5px var(--mono); color: var(--mu); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.hxb .ld .v { font: 600 26px/1 var(--mono); color: var(--am); letter-spacing: -.02em; }',
    '.hxb .ld .v small { font-size: 11px; color: var(--mu); margin-left: 2px; }',
    '.hxb .ld:hover .nm, .hxb .ld.sel .nm { color: var(--am); }',
    '.hxb .lr { display: grid; grid-template-columns: 18px 22px minmax(0, 1fr) 90px 46px; gap: 8px; align-items: center; height: 28px; border-bottom: 1px solid var(--ln); cursor: pointer; }',
    '.hxb .lr .fc { border-color: var(--ln); }',
    '.hxb .lr:last-child { border-bottom: 0; }',
    '.hxb .lr .rk { font: 10px var(--mono); color: var(--mu); text-align: right; margin: 0; }',
    '.hxb .lr .nm { font: 500 12.5px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.hxb .lr:hover .nm, .hxb .lr.sel .nm { color: var(--am); }',
    /* median → leader track: hairline, a tick at each end, a dot at the value (a position encoding, so a non-zero origin is honest) */
    '.hxb .lr .br { height: 10px; position: relative; }',
    '.hxb .lr .br::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ln2); }',
    '.hxb .lr .br s { position: absolute; top: 1px; bottom: 1px; width: 1px; background: var(--mu); }',
    '.hxb .lr .br s.m { left: 0; } .hxb .lr .br s.t { right: 0; background: var(--amln); }',
    '.hxb .lr .br i { position: absolute; top: 50%; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 50%; background: var(--tx2); }',
    '.hxb .lr:hover .br i, .hxb .lr.sel .br i { background: var(--am); }',
    '.hxb .lr .v { font: 600 12px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    '.hxb .lr .v.up { color: var(--up); } .hxb .lr .v.dn { color: var(--dn); }',
    '.v-leaders .ctl { display: flex; gap: 10px 18px; flex-wrap: wrap; align-items: center; }',
    '.v-leaders .ctl .lph { display: none; }',
    '@media (max-width: 760px) { .v-leaders .lbg { grid-template-columns: 1fr; } .hxb .lr { grid-template-columns: 18px 22px minmax(0, 1fr) 60px 44px; } .v-leaders .ctl .lph { display: inline-flex; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-leaders')) return; var s = document.createElement('style'); s.id = 'css-leaders'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- HX.board: leaderboard card ---------- */
  HX.board = function (o) {
    var rows = o.rows || [], k = o.k, fmt = function (v) { return HX.fmt(k, v); };
    var medTxt = HX.num(o.med) ? 'median ' + HX.fmt(k, o.med, true) : '', sub = [o.sub || '', medTxt].filter(Boolean).join(' · ');
    if (!rows.length) return '<div class="hxb"><h3>' + esc(o.title) + '<span>' + sub + '</span></h3>' + UI.empty('', 'No qualified players') + '</div>';
    var r0 = rows[0], tm = T.TM[r0.t], sg = k === 'net' || k === 'off' || k === 'def', med = HX.num(o.med) ? o.med : rows[rows.length - 1].v;
    var W = function (v) { var d = r0.v - med; return d ? Math.max(0, Math.min(100, (v - med) / d * 100)) : 100; };
    return '<div class="hxb"><h3>' + esc(o.title) + '<span>' + sub + '</span></h3>' +
      '<div class="ld" data-href="' + T.href('player', [r0.id]) + '">' + UI.face({ id: r0.id, n: r0.n, t: r0.t }, 60) + '<div style="min-width:0"><a class="nm" href="' + T.href('player', [r0.id]) + '">' + esc(r0.n) + '</a><span class="tm">' + esc(r0.t || '') + (tm ? ' · ' + esc(tm.name) : '') + (o.extra ? ' · ' + o.extra(r0) : '') + '</span></div><span class="v">' + fmt(r0.v) + (o.unit ? '<small>' + o.unit + '</small>' : '') + '</span></div>' +
      rows.slice(1).map(function (r, i) {
        var tip = '<b>' + esc(r.n) + '</b> ' + fmt(r.v) + (o.extra ? ' · ' + o.extra(r) : '') + (medTxt ? '<br>' + esc(medTxt) + ' · leader ' + fmt(r0.v) : '');
        return '<div class="lr" data-href="' + T.href('player', [r.id]) + '" data-tip="' + esc(tip) + '"><span class="rk">' + (i + 2) + '</span>' + UI.face({ id: r.id, n: r.n, t: r.t }, 22, { logo: false }) + '<span class="nm">' + esc(r.n) + '</span><span class="br"><s class="m"></s><s class="t"></s><i style="left:' + W(r.v).toFixed(1) + '%"></i></span><span class="v' + (sg ? ' ' + T.cls(r.v, 0.05) : '') + '">' + fmt(r.v) + '</span></div>';
      }).join('') + '</div>';
  };

  var S = { mode: 'pg', pos: '', n: 5, grp: 'box' };
  var G5 = { PG: 'G', SG: 'G', SF: 'F', PF: 'F', C: 'C' };
  HX.pos3 = HX.pos3 || function (r) { return r.dp ? 'GGFFC'.charAt(r.dp[0]) : r.pos5 && G5[r.pos5] ? G5[r.pos5] : r.pos; };   // players.js holds the rule (r.dp = the player page's position)
  var PHONE = '(max-width: 760px)';
  var PER36 = { pts: 'pts36', reb: 'reb36', ast: 'ast36', stl: 'stl36', blk: 'blk36', tov: 'tov36' };
  var GROUPS = [
    { key: 'box', short: 'Box', label: 'Box score', boards: [['pts', 'Points'], ['reb', 'Rebounds'], ['ast', 'Assists'], ['stl', 'Steals'], ['blk', 'Blocks'], ['pm', 'Plus-minus']] },
    { key: 'eff', short: 'Efficiency', label: 'Efficiency', boards: [['ts', 'True shooting', 'min 8 FGA'], ['fg3', '3-point %', 'min 4 3PA'], ['ft', 'Free throw %', 'min 3 FTA'], ['usg', 'Usage rate'], ['ast_pct', 'Assist %'], ['rim_fg', 'Rim FG%', 'min 3 rim FGA']] },
    { key: 'rat', short: 'Ratings', label: 'Ratings', boards: [['net', 'Net rating', '250+ poss'], ['off', 'Offense', '250+ poss'], ['def', 'Defense', '250+ poss']] },
    { key: 'hus', short: 'Hustle', label: 'Hustle & tracking', boards: [['deflections', 'Deflections'], ['contested', 'Contested shots'], ['loose', 'Loose balls'], ['screen_ast', 'Screen assists'], ['touches', 'Touches'], ['dist', 'Miles run']] },
    /* ROUND4 H4: stats/simp/board.js (export_simp.py): mean points percentile versus the pregame simulation; always ten a side */
    { key: 'sim', short: 'Sim', label: 'Versus the simulation', boards: [] }
  ];
  var SIMB = null, SIMBP = null;
  function simBoard() {
    if (SIMB) return Promise.resolve(SIMB);
    return SIMBP || (SIMBP = T.src('stats/simp/board.js', T.rev ? T.rev() : '').then(function () { SIMB = window.HS_SIMB || null; SIMBP = null; return SIMB; }, function () { SIMBP = null; return null; }));
  }
  function minOK(k, r) {
    if (k === 'ts') return r.fga >= 8;
    if (k === 'fg3') return r.tpa >= 4;
    if (k === 'ft') return r.fta >= 3;
    if (k === 'rim_fg') return r.zone && r.zone.rim && r.gp && r.zone.rim[1] / r.gp >= 3;
    return true;
  }

  HX.leaders = function (root, L) {
    css();
    var alive = true;
    var mq = window.matchMedia ? window.matchMedia(PHONE) : null, repaint = null;
    draw(L);
    function draw(L) {
      var rows = HX.rows(L).filter(function (r) { return T.known(r.id); }), thru = L && L.meta ? L.meta.through : T.meta.asof, asof = T.meta.asof;
      rows.forEach(function (r) { var lp = L && L.players && L.players[r.id]; if (lp && lp.pos5) r.pos5 = lp.pos5; r.dp = HX.dpos ? HX.dpos(L, r.id) : null; });
      var grp = function (seg, lab, cls) { return seg.replace('<span class="seg"', '<span class="seg' + (cls ? ' ' + cls : '') + '" role="group" aria-label="' + lab + '"'); };
      var right = '<span class="ctl">' + grp(UI.seg('lgrp', S.grp, GROUPS.map(function (g) { return [g.key, g.short]; })), 'Board group', 'lph') + grp(UI.seg('lpos', S.pos, [['', 'All'], ['G', 'Guards'], ['F', 'Forwards'], ['C', 'Centers']]), 'Position') + grp(UI.seg('lmode', S.mode, [['pg', 'Per game'], ['p36', 'Per 36']]), 'Per game or per 36') + grp(UI.seg('ln', String(S.n), [['5', 'Top 5'], ['10', 'Top 10']]), 'Board length') + '</span>';
      root.innerHTML = '<div class="ctl" style="margin:0 0 6px">' + right + '</div><div id="lbd"></div>';
      var body = root.querySelector('#lbd');
      function med(vs) { vs = vs.slice().sort(function (a, b) { return a - b; }); return vs.length ? vs[Math.floor(vs.length / 2)] : null; }
      function paint() {
        if (!alive) return;
        var pool = rows.filter(function (r) { return (!S.pos || HX.pos3(r) === S.pos); }), Q = pool.filter(function (r) { return r.q; });
        var Dk = pool.filter(function (r) { return r.poss >= 250 && HX.num(r.net); });
        var html = '', lead = {}, ph = !!(mq && mq.matches);
        GROUPS.forEach(function (g) {
          if (g.key === 'sim') { if (!ph || S.grp === 'sim') html += simSec(pool); return; }
          var cards = g.boards.map(function (b) {
            var k = S.mode === 'p36' && PER36[b[0]] ? PER36[b[0]] : b[0], src = g.key === 'rat' ? Dk : Q, inv = HX.F[k] && HX.F[k].inv;
            var elig = src.filter(function (r) { return HX.num(r[k]) && minOK(b[0], r); });
            var top = elig.slice().sort(function (a, c) { return inv ? a[k] - c[k] : c[k] - a[k]; }).slice(0, S.n).map(function (r) { return { id: r.id, n: r.n, t: r.t, v: r[k], r: r }; });
            lead[b[0]] = top;
            var unit = HX.F[k] && HX.F[k].u === '%' ? '%' : k === 'net' || k === 'off' || k === 'def' ? '/100' : '';
            var extra = function (x) { var r = x.r; return g.key === 'rat' ? Math.round(r.poss).toLocaleString('en-US') + ' poss' : r.gp + ' GP' + (b[0] === 'fg3' ? ' · ' + T.fx(r.tpa, 1) + ' 3PA' : b[0] === 'ts' ? ' · ' + T.fx(r.pts, 1) + ' PPG' : b[0] === 'ft' ? ' · ' + T.fx(r.fta, 1) + ' FTA' : ' · ' + T.fx(r.mpg, 1) + ' MPG'); };
            return HX.board({ title: b[1], sub: b[2] || '', rows: top, k: k, unit: unit, extra: extra, med: med(elig.map(function (r) { return r[k]; })) });
          }).join('');
          if (ph && g.key !== S.grp) return;
          var head = headline(g, lead);
          var meta = g.key === 'rat' ? UI.asof(asof) : UI.asof(thru, 'thru ');
          html += UI.section({ label: g.label + ' <i>· ' + (g.key === 'rat' ? 'per 100 possessions' : S.mode === 'p36' ? 'per 36' : 'per game') + (S.pos ? ' · ' + { G: 'guards', F: 'forwards', C: 'centers' }[S.pos] : '') + '</i>', meta: meta, head: head, body: '<div class="lbg">' + cards + '</div>' });
        });
        body.innerHTML = html;
      }
      /* Versus the simulation: ten furthest above and ten furthest below, by mean points percentile (min games in the file) */
      function simSec(pool) {
        var B = SIMB; if (!B || !B.rows || !B.rows.length) return '';
        var by = {}; pool.forEach(function (r) { by[r.id] = r; });
        var all = B.rows.filter(function (x) { return by[x[0]]; }).map(function (x) { var r = by[x[0]]; return { id: r.id, n: r.n, t: r.t, v: HX.num(x[4]) ? x[4] : x[2], g: x[1], df: x[3] }; }).sort(function (a, b) { return b.v - a.v; });
        if (!all.length) return '';
        var k = Math.min(10, Math.floor(all.length / 2)) || 1, over = all.slice(0, k), under = all.slice(-k).reverse(), md = med(all.map(function (x) { return x.v; }));
        var extra = function (x) { return x.g + ' games · ' + T.sg(x.df, 1) + ' pts a game'; };
        var sub = 'min ' + (B.meta && B.meta.min_games || 10) + ' games';
        /* one line, 90 characters at most (qa G3): the second name is dropped when two long names would run over */
        var h1 = ' is furthest above the simulation (' + T.fx(over[0].v, 0) + ')', two = under[0] && under[0].id !== over[0].id, h2 = two ? ' below (' + T.fx(under[0].v, 0) + ').' : '';
        if (two && (over[0].n + h1 + '; ' + under[0].n + h2).length > 90) two = false;
        var head = '<b>' + esc(over[0].n) + '</b>' + h1 + (two ? '; <b>' + esc(under[0].n) + '</b>' + h2 : '.');
        return UI.section({ label: 'Versus the simulation <i>· mean points percentile' + (S.pos ? ' · ' + { G: 'guards', F: 'forwards', C: 'centers' }[S.pos] : '') + '</i>', meta: B.meta && B.meta.thru ? UI.asof(B.meta.thru, 'thru ') : '', head: head,
          body: '<div class="lbg">' + HX.board({ title: 'Above the simulation', sub: sub, rows: over, k: 'simpct', extra: extra, med: md }) + HX.board({ title: 'Below the simulation', sub: sub, rows: under, k: 'simpct', extra: extra, med: md }) + '</div>' +
            '<p class="note">Each game’s percentile is the share of that game’s pregame simulations in which he scored fewer points than he did, with ties counted as half (the player page’s definition, so the league average sits near 50); this is the average. Box stats only.</p>' });
      }
      function nm(x) { return x ? esc(x.n) : ''; }
      function headline(g, lead) {
        var b = g.boards, f = function (k) { var x = lead[k] && lead[k][0]; return x ? '<b>' + nm(x) + '</b> (' + HX.fmt(S.mode === 'p36' && PER36[k] ? PER36[k] : k, x.v, true) + ')' : null; };
        if (g.key === 'box') {
          var p = lead.pts || [], gap = p[1] ? p[0].v - p[1].v : null;
          return p[0] ? '<b>' + nm(p[0]) + '</b> leads the scoring at ' + HX.fmt(S.mode === 'p36' ? 'pts36' : 'pts', p[0].v) + (p[1] ? ', ' + T.fx(gap, 1) + ' clear of <b>' + nm(p[1]) + '</b>.' : '.') : 'No qualified players yet.';
        }
        if (g.key === 'eff') return f('ts') ? f('ts') + ' leads in true shooting' + (f('fg3') ? '; ' + f('fg3') + ' from three.' : '.') : 'No qualified players yet.';
        if (g.key === 'rat') { var n = lead.net || []; var dd = (lead.def || [])[0]; return n[0] ? f('net') + ' has the top rating' + (n[1] ? ', ' + T.fx(n[0].v - n[1].v, 1) + ' clear' : '') + (dd && dd.id !== n[0].id ? '; best defender: ' + f('def') + '.' : dd ? ', and he is the best defender too.' : '.') : 'No ratings yet.'; }
        return f('deflections') ? f('deflections') + ' leads in deflections, ' + f('loose') + ' in loose balls.' : 'No tracking data yet.';
      }
      paint();
      repaint = paint;
      if (!SIMB) simBoard().then(function (b) { if (b && alive) paint(); });
      UI.onSeg(root, 'lmode', function (v) { S.mode = v; paint(); });
      UI.onSeg(root, 'lpos', function (v) { S.pos = v; paint(); });
      UI.onSeg(root, 'ln', function (v) { S.n = +v; paint(); });
      UI.onSeg(root, 'lgrp', function (v) { S.grp = v; paint(); });
    }
    var onMq = function () { if (alive && repaint) repaint(); };
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); }
    return function () { alive = false; if (mq) { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); } };
  };
})();
