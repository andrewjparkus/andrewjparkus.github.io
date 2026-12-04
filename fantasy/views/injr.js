/* INJR — "when X sits, who gains" plus the league injury board (VIEWS-E).
   Routes: #/INJR (board, top row selected) · #/INJR/<pid> (one player's redistribution) · #/INJR/<tri> (one team's board).
   Redistribution comes from T.INJR: 'sim' = within-game comparison in the sim's own joint draws, 'share' = minutes-share fallback. */
(function () {
  'use strict';
  var D = T.DASH;
  var ST = { sort: 'risk', asc: false, filt: 'ALL', n: 1 };

  function css() {
    if (document.getElementById('css-INJR')) return;
    var s = document.createElement('style'); s.id = 'css-INJR';
    s.textContent = [
      '.v-INJR .ij { display: grid; grid-template-columns: minmax(0,1.05fr) minmax(0,1fr); gap: 10px; align-items: start; }',
      '.v-INJR .ij-r { position: sticky; top: 0; display: flex; flex-direction: column; gap: 10px; min-width: 0; }',
      '.v-INJR .ij-nm { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }',
      '.v-INJR table.grid td.nm { max-width: 190px; overflow: hidden; text-overflow: ellipsis; }',
      '.v-INJR table.grid td.ds { max-width: 150px; overflow: hidden; text-overflow: ellipsis; color: var(--mu); font-size: 11.5px; }',
      '.v-INJR tr.cur { background: var(--ac2) !important; box-shadow: inset 2px 0 0 var(--ac); }',
      '.v-INJR .pp { display: inline-flex; align-items: center; gap: 6px; }',
      '.v-INJR .pp .pbar { width: 46px; min-width: 46px; }',
      '.v-INJR .ij-h { display: grid; grid-template-columns: auto minmax(0,1fr) auto; gap: 14px; align-items: center; }',
      '.v-INJR .ij-h h2 { margin: 0; font: 600 20px/1.1 var(--sans); letter-spacing: -.01em; }',
      '.v-INJR .ij-h .sub { font: 11px var(--mono); color: var(--mu); margin-top: 4px; }',
      '.v-INJR .ij-st { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 1px; background: var(--ln); border: 1px solid var(--ln); margin-top: 10px; }',
      '.v-INJR .ij-st > div { background: var(--pn); padding: 7px 10px; min-width: 0; }',
      '.v-INJR .ij-st .big { font-size: 18px; margin-top: 3px; }',
      '.v-INJR .ij-st .sm { display: block; margin-top: 3px; font: 10.5px var(--mono); color: var(--mu); }',
      '.v-INJR .rd { display: flex; height: 22px; background: var(--pn2); border: 1px solid var(--ln2); margin: 6px 0 4px; overflow: hidden; }',
      '.v-INJR .rd i { display: block; height: 100%; border-right: 1px solid var(--bg); }',
      '.v-INJR .rd-l { display: flex; justify-content: space-between; font: 10.5px var(--mono); color: var(--mu); }',
      '.v-INJR .gn td { height: 29px; }',
      '.v-INJR .db { width: 84px; }',
      '.v-INJR .bx { display: inline-flex; align-items: center; gap: 8px; justify-content: flex-end; }',
      '.v-INJR .sw { display: inline-block; width: 8px; height: 8px; margin-right: 7px; vertical-align: 0; }',
      '.v-INJR .warn { border-left-color: var(--sun); color: var(--tx2); }',
      '.v-INJR .warn b { color: var(--sun); }',
      '@container pane (max-width: 900px) {',
      '  .v-INJR .ij { grid-template-columns: minmax(0,1fr); }',
      '  .v-INJR .ij-r { position: static; order: -1; }',
      '  .v-INJR .ij-st { grid-template-columns: repeat(2, minmax(0,1fr)); }',
      '  .v-INJR .hid-n { display: none; }',
      '}',
      '@media (max-width: 1100px) { .v-INJR .ij { grid-template-columns: minmax(0,1fr); } .v-INJR .ij-r { position: static; order: -1; } }'
    ].join('\n');
    document.head.appendChild(s);
  }
  function alive(el) { return el && document.body.contains(el); }
  function daysTo(d) { return Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(T.today() + 'T12:00:00Z')) / 864e5); }
  function riskOf(p) {   // fantasy points not played in the window because of availability: sum over remaining games of (1 − P(plays)) × FP/G
    var last = T.W[T.W.length - 1].e;
    return T.pgames(p, { from: T.today(), to: last }).reduce(function (s, x) { return s + (1 - (x.pp == null ? 1 : x.pp)) * p.fp; }, 0);
  }
  function gainSum(pid, f) { var r = T.INJR[pid]; return r && r.gain ? r.gain.reduce(function (s, g) { return s + g[f]; }, 0) : null; }
  function boardRows() {
    return T.POOL.filter(function (p) { return p.inj && p.inj.st; }).map(function (p) {
      var j = p.inj, s = T.status(p);
      return { p: p, s: s, risk: riskOf(p), pl: j.p, ret: j.ret, fp: p.fp, gain: gainSum(p.id, 2), miss: j.q ? j.q[1] : null, tm: p.t };
    });
  }
  var SORTS = { risk: 'risk', fp: 'fp', pl: 'pl', ret: 'ret', gain: 'gain', tm: 'tm', name: 'name' };
  function cmpRows(k, asc) {
    return function (a, b) {
      var x = k === 'name' ? a.p.n : a[k], y = k === 'name' ? b.p.n : b[k], r;
      if (x == null && y == null) r = 0; else if (x == null) return 1; else if (y == null) return -1;
      else r = x < y ? -1 : x > y ? 1 : 0;
      return asc ? r : -r;
    };
  }
  function pplay(v) { return v == null ? '<span class="dim">' + D + '</span>' : '<span class="pp">' + T.pbar(v, v >= 0.7 ? 'var(--up)' : v >= 0.35 ? 'var(--sun)' : 'var(--dn)') + '<span class="mono sm">' + T.pct(v) + '</span></span>'; }
  function retCell(ret) { if (!ret) return '<span class="dim">' + D + '</span>'; var d = daysTo(ret); return T.day(ret).slice(4) + ' <span class="dim">' + (d <= 0 ? 'now' : d + 'd') + '</span>'; }

  T.view('INJR', {
    name: 'Injuries', desc: 'League injury board and who gains when a player sits',
    render: function (root, args, ctx) {
      css();
      var tri = null, pid = null;
      args.forEach(function (a) { var n = +a; if (n && (T.P[n] || T.INJR[n])) pid = n; else if (T.TM[String(a).toUpperCase()]) tri = String(a).toUpperCase(); });
      var all = boardRows(), rows;
      function filtered() {
        rows = all.filter(function (r) {
          if (tri && r.tm !== tri) return false;
          if (ST.filt === 'OUT') return r.s && (r.s.s === 'OUT' || r.s.s === 'SUSP');
          if (ST.filt === 'GTD') return r.s && r.s.s !== 'OUT' && r.s.s !== 'SUSP';
          return true;
        }).sort(cmpRows(SORTS[ST.sort] || 'risk', ST.asc));
        return rows;
      }
      filtered();
      var sel = pid || (rows[0] && rows[0].p.id) || null;
      var hrefP = function (id) { return T.href('INJR', [id]); };

      function board() {
        filtered();
        var th = function (k, l, cls) { return '<th' + (cls ? ' class="' + cls + (ST.sort === k ? ' on' + (ST.asc ? ' asc' : '') : '') + '"' : (ST.sort === k ? ' class="on' + (ST.asc ? ' asc' : '') + '"' : '')) + ' data-sort="' + k + '">' + l + '</th>'; };
        var body = rows.map(function (r) {
          var p = r.p;
          return '<tr data-href="' + hrefP(p.id) + '"' + (p.id === sel ? ' class="cur"' : '') + '><td class="nm"><span class="ij-nm">' + T.logo(p.t) + T.esc(p.n) + '</span> <span class="mu mono sm">' + T.esc(p.pos) + '</span></td><td>' + T.stag(p) + '</td><td class="ds hid-n">' + T.esc(p.inj.desc || '') + '</td><td>' + pplay(r.pl) + '</td><td class="n">' + retCell(r.ret) + '</td><td class="n">' + T.fx(p.fp, 1) + '</td><td class="n ' + (r.risk > 20 ? 'dn' : '') + '">' + (r.risk >= 0.5 ? T.fx(r.risk, 0) : '<span class="dim">0</span>') + '</td><td class="n hid-n ' + (r.gain ? 'up' : 'dim') + '">' + (r.gain == null ? D : '+' + r.gain.toFixed(1)) + '</td></tr>';
        }).join('') || '<tr><td colspan="8" class="empty">No players on this list.</td></tr>';
        var seg = T.seg('filt', ST.filt, [['ALL', 'ALL'], ['OUT', 'OUT'], ['GTD', 'QUESTIONABLE / DTD']]);
        return T.panel({
          title: 'Injury board' + (tri ? ' · ' + tri : ''), code: 'INJ', right: seg + ' ' + T.asof('inj') + ' ' + T.asof('desk'), flush: true,
          body: '<table class="grid dense"><thead><tr>' + th('name', 'Player') + '<th>Status</th><th class="hid-n">Injury</th>' + th('pl', 'P(plays)', 'n') + th('ret', 'Est. return', 'n') + th('fp', 'FP/G', 'n') + th('risk', 'FP at risk', 'n') + th('gain', 'Mates +FP', 'n hid-n') + '</tr></thead><tbody>' + body + '</tbody></table>' +
            '<div class="honest" style="margin:8px 10px">' + rows.length + ' players with a current Desk status (of ' + T.POOL.length + ' modelled). <b>P(plays)</b> = Desk probability he plays his next game; <b>FP at risk</b> = FP/G × games he is expected to miss in the schedule window (1 − P(plays) per game, from the availability chain). <b>Mates +FP</b> = fantasy points per game his top-10 teammates gain when he sits (see right). Click a row or press j / k, ↵.</div>'
        });
      }

      function detail() {
        if (!sel) return T.panel({ title: 'Who gains', code: 'INJR', body: '<div class="empty">No injured players on the list.</div>' });
        var p = T.P[sel], r = T.INJR[sel], name = T.pname(sel);
        if (!p && !r) return T.panel({ title: 'Who gains', code: 'INJR', body: '<div class="empty">No data for this player.</div>' });
        var j = p && p.inj, s = p && T.status(p), N = ST.n;
        var head = '<div class="ij-h"><div>' + (p ? T.logo(p.t, 'md') : '') + '</div><div><h2>' + T.plink(sel, name) + '</h2><div class="sub">' + (p ? T.esc(p.pos) + ' · ' + p.t + ' · ' + T.fx(p.fp, 1) + ' FP/G · ' + T.fx(p.min[0], 1) + ' min' : 'not in the 394-player pool') + (j && j.desc ? ' · ' + T.esc(j.desc) : '') + '</div></div><div>' + (s ? T.stag(p) : '<span class="tag">NO STATUS</span>') + '</div></div>';
        var st = '<div class="ij-st"><div><div class="lab">P(plays next)</div><div class="big">' + (j && j.p != null ? T.pct(j.p) : p && p.dk ? T.pct(p.dk[2]) : D) + '</div><span class="sm">' + (j ? (j.src === 'feed' ? 'injury feed ' + T.esc(T.meta.inj_feed || D) : 'Desk ' + T.esc(T.meta.desk_asof || D)) : p && p.dk ? 'roster model' : 'no injury listed') + '</span></div>' +
          '<div><div class="lab">Est. return</div><div class="big">' + (j && j.ret ? T.day(j.ret).slice(4) : D) + '</div><span class="sm">' + (j && j.ret ? (daysTo(j.ret) <= 0 ? 'back by now' : 'in ' + daysTo(j.ret) + ' days · first game ≥ 50%') : j && j.eret ? 'ESPN est. ' + T.day(j.eret).slice(4) : 'none') + '</span></div>' +
          '<div><div class="lab">Games missed</div><div class="big">' + (j && j.q ? j.q[0] + '–' + j.q[1] : D) + '</div><span class="sm">' + (j && j.q ? 'feed 10–90%' + (j.med != null ? ', median ' + j.med : '') : 'no feed') + '</span></div>' +
          '<div><div class="lab">Out for season</div><div class="big">' + (j && j.pout != null ? T.pct(j.pout) : D) + '</div><span class="sm">injury feed ' + (T.meta.inj_feed || D) + '</span></div></div>';
        var src;
        if (!r || !r.gain || !r.gain.length) {
          return T.panel({ title: 'Who gains when he sits', code: 'INJR', right: T.asof('draws'), body: head + st + '<div class="empty">No redistribution estimate for this player.</div>' });
        }
        var isSim = r.src === 'sim', mins = isSim ? (p ? p.min[0] : 0) : (r.min || (p ? p.min[0] : 0));
        if (isSim) src = '<div class="honest"><b>Sim availability draws.</b> Within-game comparison in the sim\'s own joint draws (his team\'s last ' + r.g + ' sim games): his teammates\' lines in the ' + r.n.toLocaleString() + ' draws where he sat versus the draws where he played, weighted by n<sub>sit</sub>·n<sub>play</sub>/(n<sub>sit</sub> + n<sub>play</sub>). Δ = expected per game, DNPs included.' + (r.n < 300 ? ' <b>Thin:</b> only ' + r.n + ' sit draws, so read the order loosely.' : '') + '</div>';
        else src = '<div class="honest warn"><b>SHARE-REDISTRIBUTION ESTIMATE, NOT A SIM RUN.</b> Fewer than 100 sit draws exist for him, so this is the fallback: his healthy minute share (' + T.fx(mins, 1) + ' min) is refilled to teammates in proportion to their own shares (capped at 42 min), and Δ FP = Δ min × the teammate\'s FP per minute. Treat it as arithmetic, not evidence.</div>';
        var G = r.gain, dmax = 0.001, fmax = 0.001, sm = 0, sf = 0;
        G.forEach(function (g) { dmax = Math.max(dmax, Math.abs(g[1])); fmax = Math.max(fmax, Math.abs(g[2])); sm += g[1]; sf += g[2]; });
        var cols = [1, .86, .74, .64, .55, .47, .40, .34, .29, .25].map(function (a) { return 'rgba(70,207,226,' + a + ')'; });   // one accent, fading with rank
        var seg = G.map(function (g, i) { return '<i style="width:' + (Math.max(0, g[1]) / Math.max(mins, sm, 0.001) * 100).toFixed(2) + '%;background:' + cols[i % cols.length] + '" data-tip="' + T.esc(T.pname(g[0])) + ' ' + T.sg(g[1], 1) + ' min"></i>'; }).join('');
        var bar = '<div class="rd">' + seg + '</div><div class="rd-l"><span>his ' + T.fx(mins, 1) + ' min per game → top-10 teammates absorb ' + T.fx(sm, 1) + ' (' + T.pct(mins ? sm / mins : 0) + ')</span><span>rest: the other rotation spots</span></div>';
        var tr = G.map(function (g, i) {
          var gp = T.P[g[0]], mn = gp ? gp.min[0] : T.MINOR[g[0]] ? T.MINOR[g[0]][2] : null, nm = T.pname(g[0]);
          return '<tr class="gn"><td><span class="sw" style="background:' + cols[i % cols.length] + '"></span>' + (gp ? T.plink(g[0], nm) : '<span>' + T.esc(nm) + '</span> <span class="dim mono sm" data-tip="Not in the 394-player pool: minutes are the Desk expected minutes.">minor</span>') + ' ' + (gp ? T.stag(gp) : '') + '</td>' +
            '<td class="n hid-n">' + T.fx(mn, 1) + '</td><td class="n"><span class="bx">' + T.dbar(g[1], dmax) + '<span class="' + T.cls(g[1], 0.05) + '" style="min-width:34px">' + T.sg(g[1], 1) + '</span></span></td>' +
            '<td class="n"><span class="bx">' + T.dbar(g[2], fmax) + '<span class="' + T.cls(g[2], 0.05) + '" style="min-width:38px">' + T.sg(g[2] * N, N > 1 ? 0 : 1) + '</span></span></td>' +
            '<td class="n hid-n">' + (gp ? T.fx(gp.fp + g[2], 1) : D) + '</td></tr>';
        }).join('');
        var seg2 = T.seg('n', String(N), [['1', 'PER GAME'], ['3', '3 GAMES'], ['5', '5 GAMES'], ['10', '10 GAMES']]);
        var teamNet = p ? sf - p.fp : null;
        var sum = '<div class="honest" style="margin-top:2px">Top-10 gainers pick up <b>' + T.sg(sf, 1) + ' FP/G</b> together' + (p ? ' against his own ' + T.fx(p.fp, 1) + ' FP/G, so the team is <b class="' + T.cls(teamNet, 0.5) + '">' + T.sg(teamNet, 1) + '</b> FP/G without him (the rest is spread beyond the top 10 or lost)' : '') + '.</div>';
        return T.panel({
          title: 'Who gains when he sits', code: 'INJR', right: seg2 + ' ' + (isSim ? '<span class="tag am">SIM DRAWS</span>' : '<span class="tag dn">SHARE ESTIMATE</span>') + ' ' + T.asof('draws'),
          body: head + st + '<div style="margin-top:12px">' + bar + '</div>' + src +
            '<table class="grid dense"><thead><tr><th>Teammate</th><th class="n hid-n">Min now</th><th class="n">Δ min /G</th><th class="n">Δ FP' + (N > 1 ? ' over ' + N : ' /G') + '</th><th class="n hid-n">FP/G if he sits</th></tr></thead><tbody>' + tr + '</tbody></table>' + sum
        });
      }

      function draw() { root.innerHTML = T.head('Injuries', 'INJR', 'when he sits, who gains · status = official report + return model (feed), else Desk', T.asof('inj') + ' ' + T.asof('sim')) + '<div class="ij"><div class="ij-l"></div><div class="ij-r"></div></div>'; paintL(); paintR(); }
      function paintL() { root.querySelector('.ij-l').innerHTML = board(); }
      function paintR() { root.querySelector('.ij-r').innerHTML = detail(); }

      function onClick(e) {
        var t = e.target, b;
        if ((b = t.closest('[data-seg=filt] button'))) { ST.filt = b.dataset.v; paintL(); return; }
        if ((b = t.closest('[data-seg=n] button'))) { ST.n = +b.dataset.v; paintR(); return; }
        if ((b = t.closest('th[data-sort]'))) { var k = b.dataset.sort; if (ST.sort === k) ST.asc = !ST.asc; else { ST.sort = k; ST.asc = (k === 'ret' || k === 'name' || k === 'tm'); } paintL(); return; }
      }
      root.addEventListener('click', onClick);
      draw();
      return function () { root.removeEventListener('click', onClick); };
    }
  });
})();
