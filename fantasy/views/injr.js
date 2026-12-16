/* INJR — league injury board + "when he sits, who gains" (VIEWS-E; HT3 shell, 6 Dec).
   Routes: #/INJR (board, top row selected) · #/INJR/<pid> (one player's redistribution) · #/INJR/<tri> (one team's board).
   Redistribution comes from T.INJR: 'sim' = within-game comparison in the sim's own joint draws, 'share' = minutes-share
   estimate (labelled as such, never called a sim result). No player data lives in this file. */
(function () {
  'use strict';
  var D = T.DASH;
  var ST = { filt: 'ALL', n: 1 };   // view preferences (filter, Δ FP horizon), kept across renders

  function css() {
    if (document.getElementById('css-INJR')) return;
    var s = document.createElement('style'); s.id = 'css-INJR';
    s.textContent = [
      '.v-INJR .ij { display: grid; grid-template-columns: minmax(0,1.38fr) minmax(0,1fr); gap: 36px; align-items: start; }',
      '.v-INJR .ij-r { position: sticky; top: calc(var(--topH) + 16px); min-width: 0; }',
      '.v-INJR .ij-nm { display: inline-flex; align-items: center; gap: 7px; font-weight: 600; white-space: nowrap; }',
      '.v-INJR .ut td[data-k=desc] { max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--mu); font-size: 12px; }',
      '.v-INJR .ut td[data-k=n] { max-width: 210px; overflow: hidden; text-overflow: ellipsis; }',
      '.v-INJR .ut tr.hi td { background: var(--am2); }',
      '.v-INJR .ut tr.hi td[data-k=n] .ij-nm { color: var(--amt); }',
      '.v-INJR .pp { display: inline-flex; align-items: center; gap: 7px; justify-content: flex-end; }',
      '.v-INJR .pp .pbar { width: 32px; min-width: 32px; height: 5px; }',
      '.v-INJR .ij-who { display: flex; align-items: center; gap: 12px; margin: 0 0 6px; }',
      '.v-INJR .ij-who h3 { margin: 0; font: 600 var(--t-md)/1.15 var(--sans); letter-spacing: -.01em; }',
      '.v-INJR .ij-who .m { font: var(--t-meta) var(--mono); color: var(--mu); margin-top: 3px; }',
      '.v-INJR .ij-fig { display: grid; grid-template-columns: repeat(4, minmax(0, auto)); justify-content: start; gap: 4px 30px; margin: 14px 0 16px; }',
      '.v-INJR .ij-fig dt { font: var(--t-meta) var(--sans); color: var(--mu); }',
      '.v-INJR .ij-fig dd { margin: 2px 0 0; font: 600 18px var(--mono); font-variant-numeric: tabular-nums; }',
      '.v-INJR .ij-fig dd small { display: block; font: var(--t-lab)/1.4 var(--mono); color: var(--mu); font-weight: 400; margin-top: 2px; }',
      '.v-INJR .ij-src { font: var(--t-body)/1.5 var(--sans); color: var(--tx2); margin: 0 0 12px; }',
      '.v-INJR .ij-src .tag { margin-right: 8px; }',
      '.v-INJR .rd { display: flex; height: 18px; gap: 2px; background: var(--track); border-radius: 2px; overflow: hidden; margin: 0 0 4px; }',
      '.v-INJR .rd i { display: block; height: 100%; }',
      '.v-INJR .rd-l { display: flex; justify-content: space-between; gap: 12px; font: var(--t-lab) var(--mono); color: var(--mu); margin-bottom: 14px; }',
      '.v-INJR .sw { display: inline-block; width: 8px; height: 8px; border-radius: 1px; margin-right: 7px; vertical-align: 0; }',
      '.v-INJR .bx { display: inline-flex; align-items: center; gap: 8px; justify-content: flex-end; }',
      '.v-INJR .bx .db { width: 60px; }',
      '@container pane (max-width: 900px) {',
      '  .v-INJR .ij { grid-template-columns: minmax(0,1fr); gap: 8px; }',
      '  .v-INJR .ij-r { position: static; }',
      '  .v-INJR .ij.pick .ij-r { order: -1; }',
      '  .v-INJR .ij-fig { grid-template-columns: repeat(2, minmax(0, auto)); }',
      '  .v-INJR td[data-k=desc], .v-INJR th[data-k=desc], .v-INJR td[data-k=gain], .v-INJR th[data-k=gain], .v-INJR td[data-k=mn], .v-INJR th[data-k=mn], .v-INJR td[data-k=fpn], .v-INJR th[data-k=fpn] { display: none; }',
      '  .v-INJR .ut tr.tgrp { display: none; }',
      '}',
      '@media (max-width: 1540px) { .v-INJR .ij { grid-template-columns: minmax(0,1fr); gap: 8px; } .v-INJR .ij-r { position: static; } .v-INJR .ij.pick .ij-r { order: -1; } }'
    ].join('\n');
    document.head.appendChild(s);
  }
  function daysTo(d) { return Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(T.today() + 'T12:00:00Z')) / 864e5); }
  function riskOf(p) {   // fantasy points not played in the window because of availability: sum over remaining games of (1 − P(plays)) × FP/G
    var last = T.W[T.W.length - 1].e;
    return T.pgames(p, { from: T.today(), to: last }).reduce(function (s, x) { return s + (1 - (x.pp == null ? 1 : x.pp)) * p.fp; }, 0);
  }
  function gainSum(pid, f) { var r = T.INJR[pid]; return r && r.gain ? r.gain.reduce(function (s, g) { return s + g[f]; }, 0) : null; }
  function boardRows() {
    return T.POOL.filter(function (p) { return p.inj && p.inj.st; }).map(function (p) {
      var j = p.inj, s = T.status(p);
      return { id: p.id, p: p, s: s, n: p.n, tm: p.t, st: s ? s.s : '', desc: j.desc || '', pl: j.p, ret: j.ret || null, fp: p.fp, risk: riskOf(p), gain: gainSum(p.id, 2) };
    });
  }
  function pplay(v) { return v == null ? '<span class="mu">' + D + '</span>' : '<span class="pp">' + T.pbar(v, 'var(--tx2)', 'var(--track)') + '<span>' + T.pct(v) + '</span></span>'; }
  function retCell(ret) { if (!ret) return '<span class="mu">' + D + '</span>'; var d = daysTo(ret); return T.day(ret).slice(4) + ' <span class="mu">' + (d <= 0 ? 'now' : d + 'd') + '</span>'; }

  T.view('INJR', {
    name: 'Injuries', desc: 'League injury board and who gains when a player sits',
    render: function (root, args, ctx) {
      css();
      var tri = null, pid = null;
      args.forEach(function (a) { var n = +a; if (n && (T.P[n] || T.INJR[n])) pid = n; else if (T.TM[String(a).toUpperCase()]) tri = String(a).toUpperCase(); });
      var all = boardRows(), riskMax = all.reduce(function (m, r) { return Math.max(m, r.risk); }, 1), tid = 'injr-board';   // id lets UI.table keep its sort state per mount
      function filtered() {
        return all.filter(function (r) {
          if (tri && r.tm !== tri) return false;
          if (ST.filt === 'OUT') return r.s && (r.s.s === 'OUT' || r.s.s === 'SUSP');
          if (ST.filt === 'GTD') return r.s && r.s.s !== 'OUT' && r.s.s !== 'SUSP';
          return true;
        });
      }
      var rows = filtered(), byRisk = rows.slice().sort(function (a, b) { return b.risk - a.risk; });
      var sel = pid || (byRisk[0] && byRisk[0].id) || null;
      var hrefP = function (id) { return T.href('INJR', [id]); };
      var tm = tri && T.TM[tri], selName = sel ? T.pname(sel) : null;

      /* ---------- board ---------- */
      var COLS = [
        { k: 'n', l: 'Player', fmt: function (v, r) { return '<span class="ij-nm">' + T.logo(r.tm, '', '') + T.esc(v) + '</span> <span class="mu mono sm">' + T.esc(r.p.pos) + '</span>'; } },
        { k: 'st', l: 'Status', g: 'Availability · injury feed, else Desk', fmt: function (v, r) { return T.stag(r.p); } },
        { k: 'desc', l: 'Injury', g: 'Availability · injury feed, else Desk', fmt: function (v) { return v ? '<span data-tip="' + T.esc(v) + '">' + T.esc(v) + '</span>' : '<span class="mu">' + D + '</span>'; } },
        { k: 'pl', l: 'P(plays)', num: true, g: 'Availability · injury feed, else Desk', tip: 'Probability he plays his next game', fmt: function (v) { return pplay(v); } },
        { k: 'ret', l: 'Est. return', g: 'Availability · injury feed, else Desk', tip: 'First upcoming game with P(plays) ≥ 50%', fmt: function (v) { return retCell(v); } },
        { k: 'fp', l: 'FP/G', num: true, d: 1, g: 'Fantasy', tip: 'ESPN points per game played (projection)' },
        { k: 'risk', l: 'FP at risk', num: true, d: 0, g: 'Fantasy', heat: function (v) { return UI.heat(v, [0, riskMax], { max: 24 }); }, tip: 'FP/G × games he is expected to miss in the schedule window', ctip: function (v) { return T.fx(v, 1) + ' FP expected to be lost to availability through ' + T.day(T.W[T.W.length - 1].e).slice(4); } },
        { k: 'gain', l: 'Mates +FP', num: true, g: 'Fantasy', tip: 'FP/G his top-10 teammates gain when he sits', fmt: function (v) { return v == null ? '<span class="mu">' + D + '</span>' : '<span class="up">+' + v.toFixed(1) + '</span>'; } }
      ];
      function boardTable() {
        return UI.table({ id: tid, cols: COLS, rows: filtered(), sort: 'risk', dense: true, limit: tri ? 0 : 30, href: function (r) { return hrefP(r.id); }, hi: function (r) { return r.id === sel; }, empty: 'No players on this list.' });
      }
      function boardSection() {
        var rs = filtered(), out = rs.filter(function (r) { return r.s && (r.s.s === 'OUT' || r.s.s === 'SUSP'); }).length, list = rs.length;
        var top = rs.slice().sort(function (a, b) { return b.risk - a.risk; })[0];
        var what = ST.filt === 'OUT' ? ' out' : ST.filt === 'GTD' ? ' questionable or day-to-day' : ' listed';
        var head = list ? (tri ? T.esc(tm.city + ' ' + tm.name) + ': ' : '') + list + ' player' + (list > 1 ? 's' : '') + what + (ST.filt === 'ALL' ? ', ' + out + ' out' : '') + (top && top.risk >= 0.5 ? '; <b>' + T.esc(top.n) + '</b> leaves the most on the table (' + T.fx(top.risk, 0) + ' FP).' : '.') : 'No ' + (tri ? T.esc(tri) + ' ' : '') + 'player has a current injury status.';
        var seg = UI.seg('filt', ST.filt, [['ALL', 'All'], ['OUT', 'Out'], ['GTD', 'Questionable / DTD']], 'Filter by status');
        return UI.section({
          label: 'Injury board' + (tri ? ' <i>· ' + T.esc(tri) + '</i>' : ''), meta: T.asof('inj') + ' ' + T.asof('desk'), right: seg, head: head,
          body: boardTable() + UI.fold({
            label: 'How to read the board', id: 'injr-board-method',
            body: '<p class="honest">' + all.length + ' players carry a current status (of ' + T.POOL.length + ' modelled). <b>Status, P(plays) and est. return</b> come from one source: the injury-return feed (official report + return model) when it lists the player, else the Desk injury report. <b>FP at risk</b> = FP/G × the games he is expected to miss in the schedule window (1 − P(plays) per game, from the availability chain), through ' + T.day(T.W[T.W.length - 1].e) + '. <b>Mates +FP</b> = fantasy points per game his top-10 teammates gain when he sits (see the right-hand side). Pick a row (click, or j / k and ↵) to see who gains.</p>'
          })
        });
      }

      /* ---------- who gains when he sits (stacked layouts put it first only when a player was picked: .ij.pick) ---------- */
      function detail() {
        var label = 'Who gains <i>· when he sits</i>';
        if (!sel) return UI.section({ label: label, meta: T.asof('draws'), head: 'Nobody on this list to redistribute.', body: UI.empty('No injured players', 'Pick another filter or team.') });
        var p = T.P[sel], r = T.INJR[sel], name = T.pname(sel);
        if (!p && !r) return UI.section({ label: label, meta: T.asof('draws'), head: 'No data for this player.', body: '' });
        var j = p && p.inj, N = ST.n;
        var who = '<div class="ij-who">' + (p ? T.logo(p.t, 'lg2', '') : '') + '<div style="min-width:0"><h3>' + T.plink(sel, name) + ' ' + (p ? T.stag(p) : '') + '</h3><div class="m">' + (p ? T.esc(p.pos) + ' · ' + p.t + ' · ' + T.fx(p.fp, 1) + ' FP/G · ' + T.fx(p.min[0], 1) + ' min' : 'not in the ' + T.POOL.length + '-player pool') + (j && j.desc ? ' · ' + T.esc(j.desc) : '') + '</div></div></div>';
        var hasFig = p && (j || p.dk);
        var pnext = j && j.p != null ? T.pct(j.p) : p && p.dk ? T.pct(p.dk[2]) : D;
        var fig = '<dl class="ij-fig">' +
          '<div><dt>P(plays next)</dt><dd>' + pnext + '<small>' + (j ? (j.src === 'feed' ? 'injury feed ' + T.esc(T.day(T.meta.inj_feed).slice(4)) : 'Desk ' + T.esc(T.day(T.meta.desk_asof).slice(4))) : p && p.dk ? 'roster model' : 'no injury listed') + '</small></dd></div>' +
          '<div><dt>Est. return</dt><dd>' + (j && j.ret ? T.day(j.ret).slice(4) : D) + '<small>' + (j && j.ret ? (daysTo(j.ret) <= 0 ? 'back by now' : 'in ' + daysTo(j.ret) + ' days, first game ≥ 50%') : j && j.eret ? 'ESPN est. ' + T.day(j.eret).slice(4) : 'none set') + '</small></dd></div>' +
          '<div><dt>Games missed</dt><dd>' + (j && j.q ? j.q[0] + '–' + j.q[1] : D) + '<small>' + (j && j.q ? 'feed 10–90%' + (j.med != null ? ', median ' + j.med : '') : 'no feed range') + '</small></dd></div>' +
          '<div><dt>Out for season</dt><dd>' + (j && j.pout != null ? T.pct(j.pout) : D) + '<small>injury feed ' + T.esc(T.day(T.meta.inj_feed).slice(4)) + '</small></dd></div></dl>';
        if (!hasFig) fig = '<p class="honest" style="margin:10px 0 14px">No current injury status' + (p ? '' : ' and no projection: he is outside the modelled pool') + '.</p>';
        var seg2 = UI.seg('n', String(N), [['1', 'Per game'], ['3', '3 games'], ['5', '5 games'], ['10', '10 games']], 'Δ FP horizon');
        if (!r || !r.gain || !r.gain.length) return UI.section({ label: label, meta: T.asof('draws'), head: 'No redistribution estimate for ' + T.esc(name) + '.', body: who + fig });
        var isSim = r.src === 'sim', mins = isSim ? (p ? p.min[0] : 0) : (r.min || (p ? p.min[0] : 0));
        var srcTag = isSim ? '<span class="tag am">Sim draws</span>' : '<span class="tag">Share estimate</span>';
        var src = '<p class="ij-src">' + srcTag + (isSim ? '<b>Source: sim availability draws.</b> Teammates\' lines in the ' + r.n.toLocaleString() + ' draws where he sat versus the draws where he played, his team\'s last ' + r.g + ' sim games.' + (r.n < 300 ? ' <b>Thin:</b> only ' + r.n + ' sit draws, so read the order loosely.' : '') :
          '<b>Source: share-redistribution estimate, not a sim run.</b> Fewer than 100 sit draws exist, so his ' + T.fx(mins, 1) + ' healthy minutes are refilled to teammates by their own shares. Treat it as arithmetic, not evidence.') + '</p>';
        var G = r.gain, dmax = 0.001, fmax = 0.001, sm = 0, sf = 0;
        G.forEach(function (g) { dmax = Math.max(dmax, Math.abs(g[1])); fmax = Math.max(fmax, Math.abs(g[2])); sm += g[1]; sf += g[2]; });
        var shade = function (i) { return 'color-mix(in oklab, var(--am) ' + Math.round(100 - i * 8) + '%, var(--track))'; };   // one accent, fading with rank
        var segs = G.map(function (g, i) { return '<i style="width:' + (Math.max(0, g[1]) / Math.max(mins, sm, 0.001) * 100).toFixed(2) + '%;background:' + shade(i) + '" data-tip="' + T.esc(T.pname(g[0]) + ' ' + T.sg(g[1], 1) + ' min per game') + '"></i>'; }).join('');
        var bar = '<div class="rd" role="img" aria-label="Share of his minutes absorbed by each teammate">' + segs + '</div><div class="rd-l"><span>His ' + T.fx(mins, 1) + ' min per game: top-10 teammates absorb ' + T.fx(sm, 1) + ' (' + T.pct(mins ? sm / mins : 0) + ')</span><span>grey = other rotation spots</span></div>';
        var grows = G.map(function (g, i) { var gp = T.P[g[0]]; return { i: i, id: g[0], gp: gp, n: T.pname(g[0]), mn: gp ? gp.min[0] : T.MINOR[g[0]] ? T.MINOR[g[0]][2] : null, dm: g[1], df: g[2] == null ? null : g[2] * N, fpn: gp && g[2] != null ? gp.fp + g[2] : null }; });
        var tbl = UI.table({
          cols: [
            { k: 'n', l: 'Teammate', fmt: function (v, x) { return '<span class="sw" style="background:' + shade(x.i) + '"></span>' + (x.gp ? T.plink(x.id, v) + ' ' + T.stag(x.gp) : T.esc(v) + ' <span class="mu mono sm" data-tip="Not in the ' + T.POOL.length + '-player pool: minutes are the Desk expected minutes.">minor</span>'); } },
            { k: 'mn', l: 'Min now', num: true, d: 1 },
            { k: 'dm', l: 'Δ min /G', num: true, fmt: function (v) { return '<span class="bx">' + T.dbar(v, dmax) + '<span class="' + T.cls(v, 0.05) + '">' + T.sg(v, 1) + '</span></span>'; } },
            { k: 'df', l: 'Δ FP' + (N > 1 ? ' over ' + N : ' /G'), num: true, fmt: function (v) { return v == null ? '<span class="mu">' + D + '</span>' : '<span class="bx">' + T.dbar(v / N, fmax) + '<span class="' + T.cls(v, 0.05) + '">' + T.sg(v, N > 1 ? 0 : 1) + '</span></span>'; } },
            { k: 'fpn', l: 'FP/G if he sits', num: true, d: 1 }
          ],
          rows: grows, sort: 'df', dense: true
        });
        var teamNet = p ? sf - p.fp : null, lead = grows[0];
        var head = 'When <b>' + T.esc(name) + '</b> sits, his top-10 teammates gain ' + T.sg(sf, 1) + ' FP/G; <b>' + T.esc(lead.n) + '</b> gains most (' + T.sg(G[0][2], 1) + ').';
        var net = p ? '<p class="honest">Against his own ' + T.fx(p.fp, 1) + ' FP/G, the team is <b class="' + T.cls(teamNet, 0.5) + '">' + T.sg(teamNet, 1) + '</b> FP/G without him (the rest is spread beyond the top 10 or lost).</p>' : '';
        var method = UI.fold({
          label: 'Method', id: 'injr-method',
          body: isSim ? '<p class="honest"><b>Sim availability draws.</b> A within-game comparison in the sim\'s own joint draws (his team\'s last ' + r.g + ' sim games): his teammates\' lines in the ' + r.n.toLocaleString() + ' draws where he sat versus the draws where he played, weighted by n<sub>sit</sub>·n<sub>play</sub>/(n<sub>sit</sub> + n<sub>play</sub>). Used when at least 100 sit draws exist. Δ = expected per game, DNPs included. Projection from latest sim run (through ' + T.day(T.meta.sim_thru) + ').</p>'
            : '<p class="honest"><b>Share-redistribution estimate, not a sim run.</b> Fewer than 100 sit draws exist for him, so this is the fallback: his healthy minute share (' + T.fx(mins, 1) + ' min) is refilled to teammates in proportion to their own shares (capped at 42 min), and Δ FP = Δ min × the teammate\'s FP per minute.</p>'
        });
        return UI.section({ label: label, meta: (isSim ? '' : 'share estimate · ') + T.asof('draws'), right: seg2, head: head, body: who + fig + src + bar + tbl + net + method });
      }

      root.innerHTML = T.page({
        crumbs: tri ? [['Injuries', '#/INJR'], tri] : pid ? [['Injuries', '#/INJR'], selName] : ['Injuries'],
        title: tri ? T.esc(tm.city + ' ' + tm.name) + ' injuries' : 'Injuries',
        sub: '<span>Who is out, for how long, and who gains when he sits</span>' + T.asof('inj') + T.asof('desk') + T.asof('sim')
      }) + '<div class="ij' + (pid ? ' pick' : '') + '"><div class="ij-l">' + boardSection() + '</div><div class="ij-r">' + detail() + '</div></div>';

      function onClick(e) {
        var b;
        if ((b = e.target.closest('[data-seg=filt] button'))) { ST.filt = b.dataset.v; root.querySelector('.ij-l').innerHTML = boardSection(); return; }
        if ((b = e.target.closest('[data-seg=n] button'))) { ST.n = +b.dataset.v; root.querySelector('.ij-r').innerHTML = detail(); return; }
      }
      root.addEventListener('click', onClick);
      return function () { root.removeEventListener('click', onClick); };
    }
  });
})();
