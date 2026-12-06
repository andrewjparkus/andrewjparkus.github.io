/* TEAMS — #/teams: the 30 teams by division, an offense × defense map, and the four factors as visuals (ROUND2 T1):
   small multiples (one logo swarm per factor, better always to the right, hover or pick a team to follow it through
   every panel) or a factor matrix (rank heat), switched by a toggle. */
(function () {
  'use strict';
  var CSS = [
    '.v-teams .dvg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }',
    '.v-teams .cfl { font: 700 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); margin: 4px 0 8px; }',
    '.v-teams .cfl + .dvg { margin-bottom: 20px; }',
    '.v-teams .tr { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto 84px; gap: 3px 10px; align-items: center; padding: 8px 12px; border-top: 1px solid var(--ln); position: relative; background: color-mix(in srgb, var(--tc) 5%, transparent); }',
    'html[data-theme="paper"] .v-teams .tr { background: color-mix(in srgb, var(--tc) 3.5%, transparent); }',
    '.v-teams .tr:first-child { border-top: 0; }',
    '.v-teams .tr:hover { background: color-mix(in srgb, var(--tc) 14%, var(--pn2)); }',
    '.v-teams .tr .lg { width: 28px; height: 28px; grid-row: span 2; }',
    '.v-teams .tr .n1 { font: 650 12.5px/1 var(--mono); color: var(--tx); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: baseline; gap: 7px; }',
    '.v-teams .tr .n1 span { font: 500 13px/1 var(--sans); color: var(--tx2); }',
    '.v-teams .tr .n2 { font: 10.5px var(--mono); color: var(--mu); grid-column: 2; display: flex; gap: 8px; align-items: center; }',
    '.v-teams .tr .wl { font: 600 13px var(--mono); text-align: right; grid-row: 1 / span 2; grid-column: 3; }',
    '.v-teams .tr .nt { font: 600 13px var(--mono); text-align: right; grid-row: 1 / span 2; grid-column: 4; white-space: nowrap; }',
    '.v-teams .tr .nt .rk { margin-left: .3em; }',
    '@media (max-width: 1100px) { .v-teams .dvg { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
    '@media (max-width: 760px) { .v-teams .dvg { grid-template-columns: minmax(0, 1fr); } }',
    '.v-teams .sxh { flex-wrap: wrap; row-gap: 8px; } .v-teams .sxr { max-width: 100%; overflow-x: auto; }',
    /* four factors: small multiples */
    '.v-teams .ffm { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 36px; }',
    '.v-teams .ffc h3 { font: 700 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx); margin: 0 0 2px; padding-bottom: 6px; border-bottom: 1px solid var(--ln2); display: flex; justify-content: space-between; }',
    '.v-teams .ffc h3 i { font-style: normal; color: var(--mu); letter-spacing: .06em; font-weight: 500; }',
    '.v-teams .ffp { padding: 10px 0 4px; border-bottom: 1px solid var(--ln); }',
    '.v-teams .ffp .fh { display: flex; align-items: baseline; gap: 10px; font: 500 13px var(--sans); color: var(--tx); }',
    '.v-teams .ffp .fh small { font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; } .v-teams .ffp .fh { flex-wrap: wrap; row-gap: 2px; }',
    '.v-teams .ffp .fh .fx { margin-left: auto; font: 11px var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-teams .ffp .fh .fx b { color: var(--tx); font-weight: 600; }',
    '.v-teams .ffp .fh .fx b a { color: inherit; }',
    '.v-teams .ffp .sw { display: block; width: 100%; overflow: visible; }',
    '.v-teams .sw .gl { stroke: var(--ln); } .v-teams .sw .ax { stroke: var(--ln2); }',
    '.v-teams .sw .tk { font: 9.5px var(--mono); fill: var(--mu); }',
    '.v-teams .sw .avg { stroke: var(--tx2); stroke-dasharray: 2 3; } .v-teams .sw .avl { font: 9.5px var(--mono); fill: var(--tx2); }',
    '.v-teams .sw .bt { font: 600 9px var(--mono); fill: var(--mu); letter-spacing: .08em; }',
    '.v-teams .sw a { transition: opacity .12s; } .v-teams .sw a circle { fill: var(--pn); stroke-width: 1.6; }',
    '.v-teams .sw a:hover circle, .v-teams .sw a.on circle { stroke-width: 2.6; }',
    '.v-teams .ffw.hl .sw a { opacity: .13; } .v-teams .ffw.hl .sw a.on { opacity: 1; }',
    '.v-teams .sw .lab { font: 650 10.5px var(--mono); fill: var(--tx); paint-order: stroke; stroke: var(--bg); stroke-width: 3px; display: none; } .v-teams .sw a.on .lab { display: inline; } .v-teams .sw a.on { isolation: isolate; }',
    '.v-teams .ffpick { font: 11px var(--mono); background: var(--pn); color: var(--tx); border: 1px solid var(--ln2); border-radius: 3px; padding: 3px 6px; }',
    '@media (max-width: 900px) { .v-teams .ffm { grid-template-columns: minmax(0, 1fr); } }',
    /* four factors: matrix */
    '.v-teams .ffx table.grid th { padding-top: 22px; position: sticky; }',
    '.v-teams .ffx .grp { position: absolute; top: 5px; left: 10px; font: 700 9.5px var(--mono); letter-spacing: .14em; color: var(--tx); }',
    '.v-teams .ffx table.grid th:is(:nth-child(3), :nth-child(7), :nth-child(11)), .v-teams .ffx table.grid td:is(:nth-child(3), :nth-child(7), :nth-child(11)) { border-left: 1px solid var(--ln2); }',
    '.v-teams .ffx td.ht { font: 12px var(--mono); }',
    '.v-teams .ffx td .rk { min-width: 3.3em; display: inline-block; text-align: left; }'
  ].join('\n');
  function css() { if (document.getElementById('css-teams')) return; var s = document.createElement('style'); s.id = 'css-teams'; s.textContent = CSS; document.head.appendChild(s); }

  var CONF = [['E', 'Eastern Conference', [['Atlantic', ['BOS', 'BKN', 'NYK', 'PHI', 'TOR']], ['Central', ['CHI', 'CLE', 'DET', 'IND', 'MIL']], ['Southeast', ['ATL', 'CHA', 'MIA', 'ORL', 'WAS']]]],
    ['W', 'Western Conference', [['Northwest', ['DEN', 'MIN', 'OKC', 'POR', 'UTA']], ['Pacific', ['GSW', 'LAC', 'LAL', 'PHX', 'SAC']], ['Southwest', ['DAL', 'HOU', 'MEM', 'NOP', 'SAS']]]]];
  /* four factors: [key, name, short label, lower is better, rank key] — DRB% = 100 − opponent ORB% */
  var OFF = [['efg', 'Shooting', 'eFG%', false, 'efg'], ['tov_pct', 'Ball security', 'TOV%', true, 'tov_pct'], ['orb_pct', 'Offensive rebounding', 'ORB%', false, 'orb_pct'], ['ftr', 'Getting to the line', 'FT rate', false, 'ftr']];
  var DEF = [['oefg', 'Shooting allowed', 'opp eFG%', true, 'oefg'], ['otov_pct', 'Forcing turnovers', 'opp TOV%', false, 'otov_pct'], ['drb', 'Defensive rebounding', 'DRB%', false, 'oorb_pct'], ['oftr', 'Fouling', 'opp FT rate', true, 'oftr']];
  var esc = function (s) { return T.esc(s); }, DASH = T.DASH;
  function num(v) { return v != null && !isNaN(v); }
  function wpct(t) { return t.w == null || t.w + t.l === 0 ? null : t.w / (t.w + t.l); }
  function plain(s) { return String(s).replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, 'x'); }
  function fit(parts) { var s = ''; parts.filter(Boolean).forEach(function (p, i) { var t = i ? s + '; ' + p : p; if (!s || plain(t).length <= 88) s = t; }); return s + '.'; }
  function seeds() {
    var out = {};
    ['E', 'W'].forEach(function (c) {
      T.H.teams.filter(function (t) { return t.conf === c; }).sort(function (a, b) {
        return ((wpct(b) || 0) - (wpct(a) || 0)) || ((b.w || 0) - (a.w || 0)) || ((b.r ? b.r[0] : -99) - (a.r ? a.r[0] : -99));
      }).forEach(function (t, i) { out[t.tri] = i + 1; });
    });
    return out;
  }
  function getV(k, def) { try { return localStorage.getItem(k) || def; } catch (e) { return def; } }
  function setV(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  /* factor rows: {tri, v (value), rk (league rank, 1 = best)} */
  function factor(L, f) {
    return T.H.teams.map(function (t) {
      var A = L.teams[t.tri]; if (!A) return null;
      var v = f[0] === 'drb' ? (num(A.adv.oorb_pct) ? 100 - A.adv.oorb_pct : null) : A.adv[f[0]];
      return num(v) ? { tri: t.tri, v: v, rk: A.rank ? A.rank[f[4]] : null } : null;
    }).filter(Boolean);
  }
  function mean(a) { return a.reduce(function (s, x) { return s + x.v; }, 0) / (a.length || 1); }

  /* one factor: a swarm of team logos on a value axis, better always to the right */
  function swarm(rows, f, w) {
    var inv = f[3], r = w < 420 ? 8.5 : 10.5, ml = 8, mr = 8, gap = 1.2, D = 2 * r + gap;
    var vs = rows.map(function (x) { return x.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), sp = (hi - lo) || 1;
    lo -= sp * 0.04; hi += sp * 0.04;
    var X = function (v) { var t = (v - lo) / (hi - lo); return ml + r + (inv ? 1 - t : t) * (w - ml - mr - 2 * r); };
    var pts = rows.map(function (d) { return { d: d, x: X(d.v), y: 0 }; }).sort(function (a, b) { return a.x - b.x; }), placed = [];
    pts.forEach(function (p) {
      var bad = [];
      for (var i = placed.length - 1; i >= 0; i--) { var q = placed[i], dx = p.x - q.x; if (dx > D) break; var dy = Math.sqrt(D * D - dx * dx); bad.push([q.y - dy, q.y + dy]); }
      var c = [0]; bad.forEach(function (b) { c.push(b[0], b[1]); }); c.sort(function (a, b) { return Math.abs(a) - Math.abs(b) || a - b; });
      for (var k = 0; k < c.length; k++) { var y = c[k]; if (bad.every(function (b) { return y <= b[0] + 1e-6 || y >= b[1] - 1e-6; })) { p.y = y; break; } }
      placed.push(p);
    });
    var my = Math.max.apply(null, pts.map(function (p) { return Math.abs(p.y); })) + r + 2, top = 6, cy = top + my, Hh = Math.round(top + 2 * my + 20), ax = Hh - 16;
    var s = '<svg class="sw" width="' + w + '" height="' + Hh + '" viewBox="0 0 ' + w + ' ' + Hh + '" role="group" aria-label="' + esc(f[1] + ' (' + f[2] + '), all 30 teams, better to the right') + '">';
    UI.ticks(Math.min(lo, hi), Math.max(lo, hi), Math.max(3, Math.floor(w / 120))).forEach(function (t) { var x = X(t); if (x < ml || x > w - mr) return; s += '<line class="gl" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + top + '" y2="' + ax + '"/><text class="tk" x="' + x.toFixed(1) + '" y="' + (Hh - 3) + '" text-anchor="middle">' + T.fx(t, 0) + '</text>'; });
    s += '<line class="ax" x1="' + ml + '" x2="' + (w - mr) + '" y1="' + ax + '" y2="' + ax + '"/>';
    var avg = mean(rows), xa = X(avg);
    s += '<line class="avg" x1="' + xa.toFixed(1) + '" x2="' + xa.toFixed(1) + '" y1="' + (top - 2) + '" y2="' + ax + '"/>';
    pts.forEach(function (p) {
      var t = p.d.tri, col = T.color(t), x = p.x.toFixed(1), y = (cy + p.y).toFixed(1), lr = r * 0.74;
      var tip = t + ' · ' + f[2] + ' ' + T.fx(p.d.v, 1) + ' ' + T.rank(p.d.rk) + ' · league ' + T.fx(avg, 1);
      /* out of the tab order (the division grid holds the team links); named for screen readers */
      s += '<a href="#/team/' + t + '" tabindex="-1" aria-label="' + esc(tip) + '" data-t="' + t + '" data-tip="' + esc(tip) + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" style="stroke:' + col + '"/>' +
        (T.LOGO[t] ? '<image href="' + T.lsrc(t) + '" x="' + (p.x - lr).toFixed(1) + '" y="' + (cy + p.y - lr).toFixed(1) + '" width="' + (2 * lr).toFixed(1) + '" height="' + (2 * lr).toFixed(1) + '"/>' : '') +
        '<text class="lab" x="' + x + '" y="' + (cy + p.y - r - 4).toFixed(1) + '" text-anchor="' + (p.x < 60 ? 'start' : p.x > w - 60 ? 'end' : 'middle') + '">' + T.fx(p.d.v, 1) + ' ' + T.rank(p.d.rk) + '</text></a>';
    });
    return s + '</svg>';
  }

  T.view('teams', {
    title: 'Teams', nav: 'teams',
    render: function (root, args, ctx) {
      css();
      var m = T.meta, sd = seeds(), stops = [], dead = false, teams = T.H.teams.slice();
      root.innerHTML = T.page({ crumbs: ['Teams'], title: 'Teams', sub: '<span>30 teams · 2026-27</span><span class="m">ratings ' + esc(T.day(m.asof)) + ' · results thru ' + esc(T.day(m.wl_thru)) + '</span>',
        right: '<a class="tag" href="#/standings">Standings</a>' }) + '<div class="tmsb">' + UI.skel(400) + '</div>';
      var body = root.querySelector('.tmsb');
      function draw(L) {
        if (dead || !T.active(body)) return;
        var rated = teams.filter(function (t) { return t.r; }).sort(function (a, b) { return b.r[0] - a.r[0]; });
        var bestRec = teams.slice().sort(function (a, b) { return (wpct(b) || 0) - (wpct(a) || 0) || b.w - a.w; })[0];
        var best = rated[0], worst = rated[rated.length - 1];
        var h1 = best ? fit(['<b>' + best.tri + '</b> rates best (' + T.sg(best.r[0], 1) + ')' + (bestRec && bestRec !== best ? ', <b>' + bestRec.tri + '</b> has the best record (' + bestRec.w + '-' + bestRec.l + ')' : ' and has the best record'),
          '<b>' + worst.tri + '</b> rates last (' + T.sg(worst.r[0], 1) + ')']) : '';
        /* division grid */
        var grid = CONF.map(function (c) {
          return '<div class="cfl">' + c[1] + '</div><div class="dvg">' + c[2].map(function (d) {
            var ts = d[1].map(function (k) { return T.TM[k]; }).filter(Boolean).sort(function (a, b) { return (sd[a.tri] || 99) - (sd[b.tri] || 99); });
            return UI.card({ title: d[0], flush: true, body: ts.map(function (t) {
              var f = T.form(t.tri, 5), net = t.r ? t.r[0] : null;
              return '<a class="tr" href="#/team/' + t.tri + '" style="--tc:' + T.color(t.tri) + '">' + UI.logo(t.tri, 28) + '<span class="n1">' + t.tri + '<span>' + esc(t.name) + '</span></span>' +
                '<span class="n2">' + T.ordinal(sd[t.tri]) + ' ' + c[0] + (f.games.length ? UI.form(f.games, { small: true }) : '') + '</span>' +
                '<span class="wl">' + (t.w == null ? DASH : t.w + '-' + t.l) + '</span><span class="nt"><span class="' + T.cls(net, 0.05) + '">' + T.sg(net, 1) + '</span>' + T.rk(t.rank, 30) + '</span></a>';
            }).join('') });
          }).join('') + '</div>';
        }).join('');
        var s1 = UI.section({ label: 'Divisions <i>· W-L · rating (rank)</i>', meta: UI.asof(m.asof), head: h1, body: grid });
        /* offense × defense */
        var both = rated.filter(function (t) { return t.r[1] > 0 && t.r[2] > 0; }), bo = rated.slice().sort(function (a, b) { return b.r[1] - a.r[1]; })[0], bd = rated.slice().sort(function (a, b) { return b.r[2] - a.r[2]; })[0];
        var h2 = fit(['<b>' + both.length + ' teams</b> are above average on both ends', '<b>' + (bo ? bo.tri : DASH) + '</b> has the best offense (' + T.sg(bo && bo.r[1], 1) + '), <b>' + (bd ? bd.tri : DASH) + '</b> the best defense (' + T.sg(bd && bd.r[2], 1) + ')']);
        var hasBox = !!(L && L.teams);
        var s2 = UI.section({ label: 'Offense × defense', meta: UI.asof(m.asof), head: h2, right: hasBox ? UI.seg('tsod', 'desk', [['desk', 'Rating'], ['box', 'Box ORtg/DRtg']]) : '', body: '<div class="odmap" id="ts-od"></div><p class="note">Points per 100 relative to league average; up and right is better. Dashed lines join teams with the same net rating.</p>' });
        /* four factors (T1) */
        var s3 = '', ffMode = getV('hd.tsff', 'dots');
        if (hasBox) {
          var eF = factor(L, OFF[0]).sort(function (a, b) { return b.v - a.v; })[0], tF = factor(L, DEF[1]).sort(function (a, b) { return b.v - a.v; })[0], rF = factor(L, DEF[2]).sort(function (a, b) { return b.v - a.v; })[0];
          var h3 = fit(['<b>' + eF.tri + '</b> shoots best (eFG ' + T.fx(eF.v, 1) + '%)', '<b>' + tF.tri + '</b> forces the most turnovers (' + T.fx(tF.v, 1) + '%)', '<b>' + rF.tri + '</b> cleans the glass best']);
          var pick = '<select class="ffpick" aria-label="Follow a team"><option value="">Follow a team</option>' + teams.slice().sort(function (a, b) { return a.tri < b.tri ? -1 : 1; }).map(function (t) { return '<option value="' + t.tri + '">' + t.tri + ' ' + esc(t.name) + '</option>'; }).join('') + '</select>';
          s3 = UI.section({ label: 'Four factors', meta: UI.asof(L.meta.through, 'box thru '), head: h3, right: UI.seg('tsff', ffMode, [['dots', 'Small multiples'], ['matrix', 'Matrix']]),
            body: '<div class="ffw" id="ts-ff"></div><p class="note" id="ts-ffn"></p>' });
          s3 = s3.replace('<div class="ffw" id="ts-ff"></div>', '<div class="row" style="margin:-4px 0 10px">' + pick + '</div><div class="ffw" id="ts-ff"></div>');
        }
        body.innerHTML = s1 + s2 + s3;
        var odEl = body.querySelector('#ts-od'), stopOd = null, mode = 'desk';
        function drawOd() {
          if (stopOd) stopOd();
          var pts = teams.map(function (t) {
            if (mode === 'box') { var a = L.teams[t.tri] && L.teams[t.tri].adv; return a ? { tri: t.tri, x: a.ortg - L.lg.ortg, y: L.lg.ortg - a.drtg, tip: t.tri + ' · ORtg ' + T.fx(a.ortg, 1) + ' · DRtg ' + T.fx(a.drtg, 1) + ' · net ' + T.sg(a.net, 1) } : { tri: t.tri }; }
            return t.r ? { tri: t.tri, x: t.r[1], y: t.r[2], tip: t.tri + ' · off ' + T.sg(t.r[1], 1) + ' · def ' + T.sg(t.r[2], 1) + ' · net ' + T.sg(t.r[0], 1) } : { tri: t.tri };
          });
          stopOd = UI.mount(odEl, function (w) { return UI.odmap({ pts: pts, w: w }); });
        }
        drawOd(); stops.push(function () { if (stopOd) stopOd(); });
        UI.onSeg(body, 'tsod', function (v) { mode = v; drawOd(); });
        if (!hasBox) return;
        /* four factors: draw + follow-a-team highlight */
        var ffEl = body.querySelector('#ts-ff'), ffNote = body.querySelector('#ts-ffn'), stopFf = null, follow = '', picker = body.querySelector('.ffpick');
        function hl(tri) {
          ffEl.classList.toggle('hl', !!tri && ffMode === 'dots');
          ffEl.querySelectorAll('a[data-t]').forEach(function (a) { var on = a.getAttribute('data-t') === tri; a.classList.toggle('on', on); if (on && ffMode === 'dots' && a.nextSibling) a.parentNode.appendChild(a); });
        }
        function drawFf() {
          if (stopFf) { stopFf(); stopFf = null; }
          picker.style.display = ffMode === 'dots' ? '' : 'none';
          if (ffMode === 'matrix') {
            ffEl.classList.remove('hl');
            ffEl.innerHTML = '<div class="ffx">' + matrix(L) + '</div>';
            ffNote.innerHTML = 'Cell colour = league rank (green = top, red = bottom); numbers in brackets are ranks. DRB% = 100 − opponent ORB%. Click a header to sort.';
            return;
          }
          ffNote.innerHTML = 'Each logo is a team; better is always to the right (axes flip where lower is better). Dashed line = league average. Hover or pick a team to follow it through every panel.';
          stopFf = UI.mount(ffEl, function (w) {
            var cw = w >= 900 ? (w - 36) / 2 : w;
            function col(title, list) {
              return '<div class="ffc"><h3>' + title + '<i>worse ← · → better</i></h3>' + list.map(function (f) {
                var rows = factor(L, f), b = rows.slice().sort(function (x, y) { return f[3] ? x.v - y.v : y.v - x.v; })[0];
                return '<div class="ffp"><div class="fh">' + f[1] + ' <small>' + f[2] + (f[3] ? ' · lower is better' : '') + '</small><span class="fx">best <b><a href="#/team/' + b.tri + '">' + b.tri + '</a></b> ' + T.fx(b.v, 1) + ' · league ' + T.fx(mean(rows), 1) + '</span></div>' + swarm(rows, f, Math.floor(cw)) + '</div>';
              }).join('') + '</div>';
            }
            return '<div class="ffm">' + col('Offense', OFF) + col('Defense', DEF) + '</div>';
          });
          hl(follow);
        }
        drawFf(); stops.push(function () { if (stopFf) stopFf(); });
        UI.onSeg(body, 'tsff', function (v) { ffMode = v; setV('hd.tsff', v); drawFf(); });
        picker.addEventListener('change', function () { follow = picker.value; hl(follow); });
        ffEl.addEventListener('mouseover', function (e) { var a = e.target.closest && e.target.closest('a[data-t]'); if (a && ffMode === 'dots') hl(a.getAttribute('data-t')); });
        ffEl.addEventListener('mouseleave', function () { hl(follow); });
        /* re-apply the highlight after a resize redraw */
        var mo = new MutationObserver(function () { if (ffMode === 'dots') hl(follow); }); mo.observe(ffEl, { childList: true }); stops.push(function () { mo.disconnect(); });
      }
      T.stats().then(draw, function () { draw(null); });
      return function () { dead = true; stops.forEach(function (f) { f(); }); };
    }
  });

  /* factor matrix: teams × factors, each cell washed by league rank */
  function matrix(L) {
    var rows = T.H.teams.map(function (t) {
      var A = L.teams[t.tri]; if (!A) return null;
      var a = A.adv, rk = A.rank || {};
      return { tri: t.tri, net: t.r ? t.r[0] : null, nrk: t.rank, efg: a.efg, tov: a.tov_pct, orb: a.orb_pct, ftr: a.ftr, oefg: a.oefg, otov: a.otov_pct, drb: num(a.oorb_pct) ? 100 - a.oorb_pct : null, oftr: a.oftr, pace: a.pace, tpar: a.tpar, rk: rk };
    }).filter(Boolean);
    var rkHeat = function (key) { return function (v, r) { var k = key === 'net' ? r.nrk : r.rk[key]; return num(k) ? UI.heat(15.5 - k, [-14.5, 0, 14.5], { max: 30 }) : ''; }; };
    var cell = function (key, grp) { return function (v, r) { var k = key === 'net' ? r.nrk : r.rk[key]; return (grp ? '' : '') + (key === 'net' ? T.sg(v, 1) : T.fx(v, 1)) + T.rk(k); }; };
    var c = function (k, l, key, tip, grp, neutral) { return { k: k, l: (grp ? '<span class="grp">' + grp + '</span>' : '') + l, num: true, tip: tip, fmt: cell(key), heat: neutral ? null : rkHeat(key) }; };
    var cols = [
      { k: 'tri', l: 'Team', st: true, fmt: function (v) { return UI.team(v, { px: 22, name: false }); } },
      c('net', 'Rating', 'net', 'Net rating per 100 for the players expected to play next', 'Overall'),
      c('efg', 'eFG%', 'efg', 'Offense: effective FG%', 'Offense'), c('tov', 'TOV%', 'tov_pct', 'Offense: turnovers per 100 plays (lower is better)'),
      c('orb', 'ORB%', 'orb_pct', 'Offense: offensive rebound %'), c('ftr', 'FT rate', 'ftr', 'Offense: free throws per 100 FGA'),
      c('oefg', 'eFG%', 'oefg', 'Defense: opponent eFG% (lower is better)', 'Defense'), c('otov', 'TOV%', 'otov_pct', 'Defense: opponent turnover %'),
      c('drb', 'DRB%', 'oorb_pct', 'Defense: defensive rebound % (100 − opponent ORB%)'), c('oftr', 'FT rate', 'oftr', 'Defense: opponent free-throw rate (lower is better)'),
      c('pace', 'Pace', 'pace', 'Possessions per 48 minutes (rank 1 = fastest)', 'Style', true), c('tpar', '3PA rate', 'tpar', 'Share of FGA from three (rank 1 = most)', null, true)
    ];
    return UI.table({ id: 'ts-ffx', cols: cols, rows: rows, sort: 'net', dense: true, href: function (r) { return T.href('team', [r.tri]); } });
  }
})();
