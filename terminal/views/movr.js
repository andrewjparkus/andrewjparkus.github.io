/* MOVR, Movers: who and which teams moved most in the last 7 / 14 / 30 days.
   Players: p.sp is the daily net series x10 (one point per day, ending at meta.asof), so change over w days is
   (sp[last] - sp[last-w]) / 10. Teams: t.h is the per-game-date net x10 on T.H.team_dates; the baseline is the
   latest entry at least w days before the newest date. */
(function () {
  'use strict';
  if (!document.getElementById('css-MOVR')) {
    var st = document.createElement('style'); st.id = 'css-MOVR';
    st.textContent = [
      '.v-MOVR .cols { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, .82fr); align-items: start; }',
      '@media (max-width: 1280px) { .v-MOVR .cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .v-MOVR .cols > :nth-child(3) { grid-column: 1 / -1; } }',
      '@media (max-width: 800px) { .v-MOVR .cols { grid-template-columns: 1fr; } }',
      '@container pane (max-width: 1280px) { .v-MOVR .cols { grid-template-columns: 1fr; } }',
      '@container pane (max-width: 640px) { .v-MOVR .c-sk, .v-MOVR .c-bar { display: none; } .v-MOVR .ctl { flex-wrap: wrap; gap: 6px; } .v-MOVR .hint { display: none; } }',
      '.v-MOVR .ctl { display: flex; align-items: center; gap: 10px; }',
      '.v-MOVR .ctl select.in { height: 22px; padding: 0 4px; }',
      '.v-MOVR .pb { overflow: visible; }',
      '.v-MOVR table.grid { table-layout: fixed; }',
      '.v-MOVR table.grid th { top: -12px; box-shadow: 0 1px 0 var(--ln2); border-bottom: 0; }',
      '.v-MOVR table.grid td { padding: 2px 8px; height: 27px; overflow: hidden; }',
      '.v-MOVR table.grid.tmx td { height: 22px; }',
      '.v-MOVR td.rk { color: var(--dim); font: 11px var(--mono); text-align: right; }',
      '.v-MOVR td.nm { font-weight: 500; text-overflow: ellipsis; }',
      '.v-MOVR td.nm a { color: var(--tx); }',
      '.v-MOVR td.nm a:hover { color: var(--am); }',
      '.v-MOVR td.nm .lg { margin-right: 7px; }',
      '.v-MOVR td.ch { font: 600 12.5px var(--mono); text-align: right; }',
      '.v-MOVR td.sk { padding-left: 14px; }',
      '.v-MOVR .pn > header h2 .up, .v-MOVR .pn > header h2 .dn { margin-right: 6px; }',
      '.v-MOVR .hint { font: 10.5px var(--mono); color: var(--dim); margin: 8px 2px 0; line-height: 1.5; }',
      '.v-MOVR .hint b { color: var(--mu); font-weight: 600; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  var S = { w: 14, min: 250 };   // module state (UI choices only; data is never cached here)
  var SINCE = 'since';

  function sinceOn() { return !!(T.SINCE && T.delta); }
  function fmtSeen(v) {
    if (v == null) return '';
    var d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(v);
    return isNaN(d) ? String(v).replace('T', ' ').slice(0, 16) : d.toISOString().slice(0, 10);
  }
  function sinceLabel() { return T.SINCE ? 'build ' + String(T.SINCE.built || '').replace('T', ' ').slice(0, 16) : ''; }

  function playerMoves(w) {
    var out = [];
    if (w === SINCE) {   // change since the build you last saw
      T.H.players.forEach(function (p) {
        if (p.poss < S.min) return;
        var c = T.delta('player', p.id, 'net'); if (c == null || isNaN(c)) return;
        out.push({ p: p, c: c });
      });
      return out;
    }
    T.H.players.forEach(function (p) {
      var a = p.sp; if (!a || a.length <= w || p.poss < S.min) return;
      var c = (a[a.length - 1] - a[a.length - 1 - w]) / 10;
      out.push({ p: p, c: c });
    });
    return out;
  }
  function teamMoves(w) {
    var d = T.H.team_dates || [], out = [];
    if (w === SINCE) {
      T.H.teams.forEach(function (t) {
        var c = T.delta('team', t.tri, 'net'), h = t.h; if (!t.r || c == null || isNaN(c)) return;
        out.push({ t: t, c: c, now: t.r[0], from: null, span: h ? h.slice(-5).map(function (v) { return v == null ? null : v / 10; }) : [] });
      });
      return out;
    }
    if (d.length < 2) return out;
    var last = Date.parse(d[d.length - 1] + 'T12:00:00Z'), want = last - w * 864e5;
    var j = -1; for (var i = 0; i < d.length; i++) if (Date.parse(d[i] + 'T12:00:00Z') <= want + 1) j = i;
    if (j < 0) j = 0;   // history shorter than the window: use the earliest point
    T.H.teams.forEach(function (t) {
      var h = t.h; if (!t.r || !h || h.length < 2 || h[h.length - 1] == null || h[j] == null) return;
      out.push({ t: t, c: (h[h.length - 1] - h[j]) / 10, now: h[h.length - 1] / 10, from: d[j], span: h.slice(Math.max(0, j - 4)).map(function (v) { return v == null ? null : v / 10; }) });
    });
    return out;
  }

  function playerPanel(title, cls, list, w, mx) {
    var rows = list.map(function (x, i) {
      var p = x.p, n = T.net(p);
      return '<tr data-href="#/PLYR/' + p.id + '"><td class="rk">' + (i + 1) + '</td>' +
        '<td class="nm">' + T.logo(p.t) + '<a href="#/PLYR/' + p.id + '">' + T.esc(p.n) + '</a></td>' +
        '<td>' + (p.t ? '<a class="tm" href="#/TEAM/' + p.t + '">' + T.esc(p.t) + '</a>' : '<span class="dim">' + T.DASH + '</span>') + '</td>' +
        '<td class="sk c-sk">' + T.spark(p.sp.map(function (v) { return v / 10; }), { w: 84, h: 18, color: x.c >= 0 ? 'var(--up)' : 'var(--dn)', base: w === SINCE ? null : p.sp[p.sp.length - 1 - w] / 10 }) + '</td>' +
        '<td class="ch ' + cls + '">' + T.sg(x.c, 1) + '</td>' +
        '<td class="c-bar">' + T.dbar(x.c, mx, 54) + '</td>' +
        '<td class="n ' + T.cls(n, 0.05) + '">' + T.sg(n) + '</td></tr>';
    }).join('');
    return T.panel({
      title: '<span class="' + cls + '">' + (cls === 'up' ? '▲' : '▼') + '</span>' + title, code: w === SINCE ? 'SINCE' : w + 'D', flush: 1, right: S.min + '+ poss',
      body: '<table class="grid"><colgroup><col style="width:34px"><col><col style="width:58px"><col class="c-sk" style="width:104px"><col style="width:58px"><col class="c-bar" style="width:74px"><col style="width:60px"></colgroup>' +
        '<thead><tr><th>#</th><th>Player</th><th>Team</th><th class="c-sk">Net, 42d</th><th class="n">Chg</th><th class="c-bar"></th><th class="n">Now</th></tr></thead><tbody>' + rows + '</tbody></table>'
    });
  }

  function teamPanel(list, w) {
    var mx = Math.max(1, list.reduce(function (m, x) { return Math.max(m, Math.abs(x.c)); }, 0));
    var rows = list.map(function (x, i) {
      var t = x.t;
      return '<tr data-href="#/TEAM/' + t.tri + '"><td class="rk">' + (i + 1) + '</td><td>' + T.tlink(t.tri) + '</td>' +
        '<td class="sk c-sk">' + T.spark(x.span, { w: 56, h: 16, color: x.c >= 0 ? 'var(--up)' : 'var(--dn)' }) + '</td>' +
        '<td class="ch ' + T.cls(x.c, 0.05) + '">' + T.sg(x.c, 1) + '</td><td class="c-bar">' + T.dbar(x.c, mx, 54) + '</td>' +
        '<td class="n ' + T.cls(x.now, 0.05) + '">' + T.sg(x.now, 1) + '</td></tr>';
    }).join('');
    var from = w === SINCE ? sinceLabel() : list.length ? T.day(list[0].from) : '';
    return T.panel({
      title: 'Team movers', code: w === SINCE ? 'SINCE' : w + 'D', flush: 1, right: 'since ' + from,
      body: '<table class="grid tmx"><colgroup><col style="width:30px"><col style="width:70px"><col class="c-sk" style="width:76px"><col style="width:52px"><col class="c-bar"><col style="width:54px"></colgroup>' +
        '<thead><tr><th>#</th><th>Team</th><th class="c-sk">Trend</th><th class="n">Chg</th><th class="c-bar"></th><th class="n">Now</th></tr></thead><tbody>' + rows + '</tbody></table>'
    });
  }

  T.view('MOVR', {
    name: 'Movers', desc: 'Rating risers and fallers, players and teams: 7 / 14 / 30 days',
    render: function (el, args, ctx) {
      var wins = [['7', '7D'], ['14', '14D'], ['30', '30D']];
      if (sinceOn()) wins.push([SINCE, 'SINCE']);
      if (args && args[0] && wins.some(function (x) { return x[0] === args[0]; })) S.w = args[0] === SINCE ? SINCE : +args[0];
      function draw() {
        if (S.w === SINCE && !sinceOn()) S.w = 14;
        var w = S.w, pm = playerMoves(w).sort(function (a, b) { return b.c - a.c; }), N = 25;
        if (!pm.length && w === SINCE) { el.innerHTML = T.head('Movers', 'MOVR', 'since ' + sinceLabel(), '<span class="ctl"><span class="lab">Window</span>' + T.seg('win', String(w), wins) + '</span>') + '<div class="empty">No rating changes since ' + T.esc(sinceLabel()) + '.</div>'; el.querySelector('[data-seg=win]').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.w = b.dataset.v === SINCE ? SINCE : +b.dataset.v; draw(); } }); return; }
        var up = pm.slice(0, N), dn = pm.slice(-N).reverse(), mx = Math.max(0.5, Math.abs(up[0] ? up[0].c : 0), Math.abs(dn[0] ? dn[0].c : 0));
        var tm = teamMoves(w).sort(function (a, b) { return b.c - a.c; });
        el.innerHTML = T.head('Movers', 'MOVR', 'rating change ' + (w === SINCE ? 'since ' + sinceLabel() + ' (seen ' + fmtSeen(T.SINCE.seen) + ')' : 'over the window') + ' · points per 100 possessions',
          '<span class="ctl"><span class="lab">Window</span>' + T.seg('win', String(w), wins) +
          '<span class="lab">Min poss</span><select class="in" id="mn">' + [100, 250, 500, 1000].map(function (v) { return '<option' + (v === S.min ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></span>') +
          '<div class="cols">' + playerPanel('Risers', 'up', up, w, mx) + playerPanel('Fallers', 'dn', dn, w, mx) + teamPanel(tm, w) + '</div>' +
          '<p class="hint">' + (w === SINCE
            ? '<b>Chg</b> is the rating now against the build you last saw (' + sinceLabel() + ', seen ' + fmtSeen(T.SINCE.seen) + '): ' + pm.length + ' players with ' + S.min + '+ possessions and a value in both builds. Teams use the same two builds. '
            : '<b>Chg</b> is the daily net series now against ' + w + ' days ago (' + pm.length + ' players with ' + S.min + '+ possessions and enough history). <b>Now</b> is the current rating; the two can differ a little because the daily series is the unblended net. ' +
              'Teams use the ten-game rolling net on game dates through ' + T.dayY((T.H.team_dates || [])[(T.H.team_dates || []).length - 1]) + '. ') + 'Ratings as of ' + T.dayY(T.H.meta.asof) + '.</p>';
        el.querySelector('[data-seg=win]').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.w = b.dataset.v === SINCE ? SINCE : +b.dataset.v; if (ctx && ctx.replace) ctx.replace('#/MOVR/' + b.dataset.v); draw(); } });
        el.querySelector('#mn').addEventListener('change', function (e) { S.min = +e.target.value; draw(); });
      }
      draw();
    }
  });
})();
