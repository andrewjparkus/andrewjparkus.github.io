/* G League (PLAN_GL_COLLEGE.md §1–2, phase 1): one view, code 'gl', dispatching on its args.
     #/gl                                   Today: last day's results with top performers, next games, call-ups and assignments
     #/gl/standings                         official records, Tip-Off Tournament / Regular season toggle, by conference
     #/gl/teams                             31 teams, sortable ratings and four factors
     #/gl/team/<abbr>[/roster|/log|/shooting]
     #/gl/players[/leaders]                 board with filters; leaders
     #/gl/games[/YYYY-MM-DD]                scoreboard by date (date rail); upcoming games from the schedule
     #/gl/game/<gid>[/box|/shots]           line score, flow, team stats, both boxes, shot chart
   Plus T.glPlayer(root, id, tab, ctx): the page of a G League-only player, called by views/player.js for #/player/<hpid>.
   Data: T.statsGL() (stats/gl/index.js), T.statsGLP(pid), T.statsGLG(gid) (SCHEMA.md "gl/"). Player ratings are on the
   G League scale and say so wherever they appear; G League and NBA values never share an axis.
   Logos and colours (round 5, W1): every team has its own logo, stored locally in stats/gl_logos.js (HS_GLLOGOS, ESPN art,
   export_faces.py) and merged into T.LOGO as 'gl:<ABBR>' (so UI.logo / theme swap work), and its own colours from
   stats/brand.js (HS_BRAND.gl [espn id, color, alt, ui dark, ui paper]); T.statsGL() is wrapped here to load both. The parent
   NBA club stays as the secondary badge (pbadge); without the files a team falls back to the parent's logo and colours.
   Faces: UI.face({id, n, t: 'gl:<ABBR>'}, …, {league: 'gl', col}) tries the G League CDN, then ESPN (stats/faces.js). */
(function () {
  'use strict';
  var esc = T.esc, D = T.DASH, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var C = { gp: 0, gs: 1, min: 2, pts: 3, reb: 4, oreb: 5, dreb: 6, ast: 7, stl: 8, blk: 9, tov: 10, pf: 11, fgm: 12, fga: 13, tpm: 14, tpa: 15, ftm: 16, fta: 17, pm: 18 };
  var SCALE = 'G League scale', HC = 'var(--am)', AC = 'var(--sky)';
  var PH = { sc: 'Tip-Off Tournament', rs: 'Regular season', po: 'Playoffs' }, PHS = { sc: 'Tip-Off', rs: 'Regular season', po: 'Playoffs' };
  var ST = { ph: null, pteam: '', pmin: '10', page: 'all', gmode: 'dots', pmode: 'dots' };   // view state kept across pages (not in the URL)

  T.GLPAGES = true;
  /* own logos + colours, loaded with the G League index (any caller of T.statsGL: views, search, player pages) */
  var BRP = null, BRG = null;
  function brand() {
    if (BRP) return BRP;
    var one = function (p) { return T.src(p, T.rev ? T.rev() : '').catch(function () { }); };
    return (BRP = Promise.all([window.HS_BRAND ? null : one('stats/brand.js'), window.HS_GLLOGOS ? null : one('stats/gl_logos.js')]).then(function () {
      BRG = window.HS_BRAND && window.HS_BRAND.gl || null;
      var L = window.HS_GLLOGOS || {}; Object.keys(L).forEach(function (a) { var v = L[a]; if (v && (v[0] || v[1])) T.LOGO['gl:' + a] = [v[0] || v[1], v[1] || v[0]]; });
    }));
  }
  var statsGL0 = T.statsGL;
  if (statsGL0 && !statsGL0._br) { T.statsGL = function () { return Promise.all([statsGL0.apply(this, arguments), brand()]).then(function (r) { return r[0]; }); }; T.statsGL._br = 1; }   // G League player pages exist: T.phref / T.plink link G League-only players (core.js)
  css();
  T.view('gl', { title: 'G League', league: 'gl', hidden: !T.glLive(), nav: navOf, render: render });

  function navOf(a) { var k = a[0]; return /^(standings|teams|players|games)$/.test(k) ? 'gl/' + k : k === 'team' ? 'gl/teams' : k === 'game' ? 'gl/games' : 'gl'; }

  /* ================= helpers ================= */
  function num(v) { return v != null && !isNaN(v) && isFinite(v); }
  function f1(v) { return T.fx(v, 1); }
  function pg(tot, k) { return tot && tot[0] ? tot[C[k]] / tot[0] : null; }
  function sd(iso) { return iso ? +iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1] : D; }
  function tip(utc) { return utc ? T.tipET(utc.length === 16 ? utc + ':00Z' : utc) : ''; }
  function par(t) { return t && t.par && t.par[0] || null; }
  function tHref(t, tab) { return '#/gl/team/' + encodeURIComponent(t.a) + (tab ? '/' + tab : ''); }
  function nick(t) { return t.nick && t.c && t.n.indexOf(t.c) === 0 ? t.n.slice(t.c.length).trim() || t.n : t.n; }
  function lk(t) { return t && T.LOGO['gl:' + t.a] ? 'gl:' + t.a : null; }
  /* the team's colour for washes and lines on this theme: its own (HS_BRAND.gl), else the parent club's */
  function gcol(t) { var b = t && BRG && BRG[t.a]; if (b) return (T.theme() === 'paper' ? b[4] : b[3]) || b[1]; var gp = par(t); return gp && T.TM[gp] ? T.color(gp) : null; }
  T.glCol = gcol; T.glLogoKey = lk;
  function mark(t, px) { var k = lk(t) || par(t); return k && T.LOGO[k] ? UI.logo(k, px, '') : '<i class="gnl" style="width:' + px + 'px;height:' + px + 'px">' + esc((t && t.a || 'G').charAt(0)) + '</i>'; }
  /* a G League team inline: parent logo + ABBR + name, one baseline (the shared .tnm look) */
  function tl(t, o) {
    o = o || {}; if (!t) return '<span class="dim">' + D + '</span>';
    var inner = mark(t, o.px || 20) + (o.code === false ? '' : '<b>' + esc(t.a) + '</b>') + (o.name === false ? '' : '<span>' + esc(o.name === 'full' ? t.n : nick(t)) + '</span>');
    return o.link === false ? '<span class="tnm">' + inner + '</span>' : '<a class="tnm" href="' + tHref(t) + '" title="' + esc(t.n) + '">' + inner + '</a>';
  }
  function crest(t, px) {
    var k = lk(t), gp = par(t);
    if (k) return '<span class="crest" style="width:' + px + 'px;height:' + px + 'px;--tc:' + (gcol(t) || 'var(--mu)') + '">' + UI.logo(k, Math.round(px * 0.8), '') + '</span>';
    return gp ? UI.crest(gp, px) : '<span class="crest gcr" style="width:' + px + 'px;height:' + px + 'px">' + esc(t.a) + '</span>';
  }
  /* the big faint logo behind a team header (as the NBA team page) */
  function wmark(html, t) { var k = lk(t); return k ? html.replace(/^<header class="ph wash"([^>]*)>/, function (a) { return a + '<img class="wm" src="' + T.lsrc(k) + '" alt="">'; }) : html; }
  function pbadge(t) { var gp = par(t); return gp ? '<a class="pbd" href="#/team/' + gp + '" data-tip="' + esc('NBA parent club: ' + (T.TM[gp] ? T.TM[gp].city + ' ' + T.TM[gp].name : gp)) + '">' + UI.logo(gp, 16, '') + gp + '</a>' : '<span class="pbd none" data-tip="No NBA parent club">' + D + '</span>'; }
  function face(pid, n, t, px, o) { return UI.face({ id: pid, n: n, t: lk(t) || par(t) }, px, Object.assign({ logo: false, league: 'gl', col: gcol(t) }, o || {})); }
  function gmsc(r) { return r.pts + 0.4 * r.fgm - 0.7 * r.fga - 0.4 * (r.fta - r.ftm) + 0.5 * r.reb + r.stl + 0.7 * r.ast + 0.7 * r.blk - r.tov; }
  function word(n) { return ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n); }
  function fit(list) { for (var i = 0; i < list.length; i++) if (String(list[i]).replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, 'x').length <= 90) return list[i]; return list[list.length - 1]; }
  function pctIn(s, v) { if (!num(v) || !s.length) return null; var n = 0; s.forEach(function (x) { if (x < v) n++; else if (x === v) n += 0.5; }); return n / s.length * 100; }
  function page(o) { o.league = 'gl'; return T.page(o); }
  function scaleTag() { return '<span class="sct" data-tip="Player ratings here are on the G League scale: points per 100 possessions against an average G League player. They are not comparable with NBA ratings.">' + SCALE + '</span>'; }
  function boxObj(r, tri) { return { pid: r[0], name: r[1], st: r[2], min: r[3], pts: r[4], reb: r[5], ast: r[6], stl: r[7], blk: r[8], tov: r[9], fgm: r[10], fga: r[11], tpm: r[12], tpa: r[13], ftm: r[14], fta: r[15], pm: r[16], tid: tri }; }
  function boxRows(Gm, tid) { var b = Gm && Gm.box && (Gm.box[tid] || Gm.box[String(tid)]); return b ? b.map(function (r) { var o = boxObj(r, tid); o.gs = gmsc(o); return o; }) : []; }
  function top1(Gm) { var all = []; if (!Gm || !Gm.box) return null; Object.keys(Gm.box).forEach(function (tid) { all = all.concat(boxRows(Gm, tid)); }); return all.sort(function (a, b) { return b.gs - a.gs; })[0] || null; }
  function line3(r) { return r.pts + ' pts · ' + r.reb + ' reb · ' + r.ast + ' ast'; }
  /* schedule as objects; finals = status 3 */
  function games(G) {
    if (G._g) return G._g;
    G._g = G.sched.map(function (s) { return { gid: s[0], date: s[1], utc: s[2], home: s[3], away: s[4], hs: s[5], as: s[6], st: s[7], ph: s[8], final: s[7] === 3 }; });
    G._gid = {}; G._g.forEach(function (g) { G._gid[g.gid] = g; });
    return G._g;
  }
  function curPhase(G) { return games(G).some(function (g) { return g.ph === 'rs' && g.final; }) ? 'rs' : 'sc'; }
  function rsStart(G) { var d = games(G).filter(function (g) { return g.ph === 'rs'; }).map(function (g) { return g.date; }).sort()[0]; return d || null; }
  function lastFinal(G) { return games(G).filter(function (g) { return g.final; }).map(function (g) { return g.date; }).sort().pop() || null; }
  /* per-phase team ratings from the game log (possession-weighted): {off, def, net, gp} */
  function phaseRt(t, ph) {
    var o = 0, d = 0, w = 0, n = 0;
    (t.log || []).forEach(function (r) { if (ph && r[9] !== ph) return; var p = r[8] || 100; o += r[6] * p; d += r[7] * p; w += p; n++; });
    return w ? { off: o / w, def: d / w, net: (o - d) / w, gp: n } : { off: null, def: null, net: null, gp: 0 };
  }
  function formOf(G, t, ph, n) {
    return (t.log || []).filter(function (r) { return !ph || r[9] === ph; }).slice(-(n || 10)).map(function (r) {
      var o = G.teams[r[2]], won = r[4] > r[5];
      return { won: won, href: '#/gl/game/' + r[0], tip: (won ? 'W ' : 'L ') + r[4] + '–' + r[5] + (r[3] === 'H' ? ' vs ' : ' @ ') + (o ? o.a : '?') + ' · ' + T.day(r[1]) };
    });
  }
  function rated(G) { if (G._rated) return G._rated; G._rated = Object.keys(G.players).map(function (k) { return G.players[k]; }).filter(function (p) { return p.r && p.rk; }); return G._rated; }
  function asofG(G, pre) { return UI.asof(G.meta.through, pre == null ? 'thru ' : pre); }

  /* ================= router ================= */
  function render(root, args, ctx) {
    var a = args || [], stops = [], alive = true;
    root.innerHTML = page({ crumbs: ['G League'], title: 'G League', sub: '<span>Loading…</span>' }) + UI.skel(300);
    T.statsGL().then(function (G) {
      if (!alive || !T.active(root)) return;
      if (!G) { root.innerHTML = page({ crumbs: ['G League'], title: 'G League' }) + UI.empty('G League data is not in this build', 'stats/gl/index.js is missing.'); return; }
      games(G);
      var X = { G: G, root: root, ctx: ctx, stops: stops, alive: function () { return alive && T.active(root); } };
      try {
        if (!a.length) today(X);
        else if (a[0] === 'standings') standings(X);
        else if (a[0] === 'teams') teams(X);
        else if (a[0] === 'team') team(X, a[1], a[2]);
        else if (a[0] === 'players') players(X, a[1]);
        else if (a[0] === 'games') gamesPage(X, a[1]);
        else if (a[0] === 'game') game(X, a[1], a[2]);
        else root.innerHTML = page({ crumbs: ['Not found'], title: 'Page not found' }) + UI.empty('No G League page here', 'Try <a class="am" href="#/gl">G League Today</a>.');
      } catch (e) { root.innerHTML = UI.empty('This page failed', esc(e.message)); console.error(e); }
    }, function (e) { if (alive) root.innerHTML = UI.empty('G League data failed to load', esc(e && e.message || '')); });
    return function () { alive = false; stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  }

  /* ================= Today ================= */
  var MOVES = { 'Call-Up/Recall': 1, 'Acquired/Assigned': 1, 'Two-Way Signing': 1 };
  function today(X) {
    var G = X.G, lf = lastFinal(G), day = games(G).filter(function (g) { return g.final && g.date <= G.meta.through; }).map(function (g) { return g.date; }).sort().pop() || lf;
    var fl = games(G).filter(function (g) { return g.final && g.date === day; }), later = games(G).filter(function (g) { return g.final && g.date > day; });
    var nd = games(G).filter(function (g) { return g.st !== 3 && g.date > (lf || ''); }).map(function (g) { return g.date; }).sort()[0], ul = games(G).filter(function (g) { return g.date === nd && g.st !== 3; });
    var ph = curPhase(G), rs = rsStart(G);
    var sub = '<span>' + esc(G.meta.season) + ' · ' + esc(PH[ph]) + '</span>' + (ph === 'sc' && rs ? '<span class="m">regular season from ' + esc(T.day(rs)) + '</span>' : '') + '<span class="m">box scores thru ' + esc(T.day(G.meta.through)) + '</span>';
    X.root.innerHTML = page({ crumbs: ['Today'], title: 'G League', sub: sub }) + '<div id="glres">' + UI.skel(260) + '</div><div class="g2 gl-lo"><div id="glnext"></div><div id="glmv"></div></div>';
    /* results: cards first, then the top performer once each game's box loads */
    Promise.all(fl.map(function (g) { return T.statsGLG(g.gid).catch(function () { return null; }); })).then(function (Gs) {
      if (!X.alive()) return;
      var tops = Gs.map(top1), best = tops.filter(Boolean).sort(function (a, b) { return b.gs - a.gs; })[0];
      var head = best ? fit(['<b>' + esc(best.name) + '</b> had the night\'s best line: ' + line3(best) + ' for ' + esc(nick(G.teams[best.tid])) + '.', '<b>' + esc(best.name) + '</b> had the night\'s best line: ' + best.pts + ' points.']) : fl.length ? word(fl.length).replace(/^./, function (c) { return c.toUpperCase(); }) + ' final' + (fl.length === 1 ? '' : 's') + '; box scores are not in yet.' : 'No games yet this season.';
      var el = X.root.querySelector('#glres'); if (!el) return;
      el.innerHTML = UI.section({ label: 'Results <i>· ' + esc(day ? T.day(day) : '') + '</i>', meta: asofG(G, 'box scores thru '), head: head, right: later.length ? '<a class="tag" href="#/gl/games/' + lf + '" data-tip="Final scores in; box scores to follow">' + later.length + ' more final' + (later.length === 1 ? '' : 's') + ' · ' + esc(T.day(lf)) + ' ›</a>' : day ? '<a class="tag" href="#/gl/games/' + day + '">Scoreboard ›</a>' : '',
        body: fl.length ? '<div class="ggr">' + fl.map(function (g, i) { return card(G, g, Gs[i], tops[i]); }).join('') + '</div>' : UI.empty('', 'No finals yet.') });
    });
    var nx = X.root.querySelector('#glnext');
    nx.innerHTML = UI.section({ label: 'Next up <i>· ' + esc(nd ? T.day(nd) : '') + '</i>', meta: UI.asof((G.meta.sched || '').replace(/^(\d{4})(\d{2})(\d{2}).*/, '$1-$2-$3'), 'schedule as of '),
      head: ul.length ? fit([word(ul.length).replace(/^./, function (c) { return c.toUpperCase(); }) + ' game' + (ul.length === 1 ? '' : 's') + ' on ' + esc(T.day(nd)) + ', first tip at ' + esc(tip(ul.map(function (g) { return g.utc; }).sort()[0])) + ' ET.']) : 'No games scheduled.',
      right: nd ? '<a class="tag" href="#/gl/games/' + nd + '">' + esc(T.day(nd)) + ' ›</a>' : '',
      body: ul.length ? '<div class="upl">' + ul.slice().sort(function (a, b) { return a.utc < b.utc ? -1 : 1; }).map(function (g) { return upRow(G, g); }).join('') + '</div>' : UI.empty('', '') });
    /* moves: call-ups, recalls, assignments, two-way signings in the last 14 days */
    var last = G.tx.length ? G.tx[0][0] : null, since = last ? new Date(Date.parse(last + 'T12:00:00Z') - 13 * 864e5).toISOString().slice(0, 10) : '';
    var mv = G.tx.filter(function (x) { return MOVES[x[1]] && x[0] >= since; });
    var nUp = mv.filter(function (x) { return /call|recall/i.test(x[2]); }).length, nAs = mv.filter(function (x) { return /assign/i.test(x[2]); }).length;
    X.root.querySelector('#glmv').innerHTML = UI.section({ label: 'Call-ups and assignments <i>· two weeks</i>', meta: UI.asof(last, 'thru '),
      head: mv.length ? nUp + ' call-up' + (nUp === 1 ? '' : 's') + ' or recall' + (nUp === 1 ? '' : 's') + ' and ' + nAs + ' assignment' + (nAs === 1 ? '' : 's') + ' in the last two weeks.' : 'No call-ups or assignments in the last two weeks.',
      body: mv.length ? txList(G, mv.slice(0, 12)) + (mv.length > 12 ? (UI.fold ? UI.fold({ label: 'Older moves', count: mv.length - 12, body: txList(G, mv.slice(12)) }) : txList(G, mv.slice(12))) : '') : UI.empty('', '') });
  }
  function txList(G, list) {
    return '<div class="txl">' + list.map(function (x) {
      var t = x[5] != null ? G.teams[x[5]] : null, kind = /call|recall/i.test(x[2]) ? 'cu' : /assign/i.test(x[2]) ? 'as' : '';
      return '<div class="tx"><span class="d">' + esc(sd(x[0])) + '</span><span class="k ' + kind + '">' + esc(x[2]) + '</span><span class="p">' + T.plink(x[3], x[4]) + '</span><span class="t">' + (t ? tl(t, { px: 18, name: false }) : '') + '</span></div>';
    }).join('') + '</div>';
  }
  function upRow(G, g) {
    var h = G.teams[g.home], a = G.teams[g.away];
    return '<a class="upr" href="#/gl/game/' + g.gid + '"><span class="tt">' + esc(tip(g.utc)) + '</span><span class="m">' + (a ? tl(a, { px: 20, link: false }) : 'TBD') + '<i>@</i>' + (h ? tl(h, { px: 20, link: false }) : 'TBD') + '</span><span class="phs">' + esc(PHS[g.ph] || '') + '</span></a>';
  }
  /* a final as a card: away / home rows with scores, the top performer, the whole card links to the game */
  function card(G, g, Gm, top) {
    var h = G.teams[g.home], a = G.teams[g.away], hw = g.hs > g.as;
    var row = function (t, sc, won) { return '<div class="tr' + (won ? '' : ' lo') + '">' + tl(t, { px: 24, link: false }) + '<span class="sc">' + (sc == null ? '' : sc) + '</span></div>'; };
    var ot = Gm && Gm.q && Gm.q[0] && Gm.q[0].length > 4 ? (Gm.q[0].length === 5 ? ' · OT' : ' · ' + (Gm.q[0].length - 4) + 'OT') : '';
    return '<div class="gcd" data-href="#/gl/game/' + g.gid + '" style="--tca:' + (gcol(a) || 'var(--ln2)') + ';--tch:' + (gcol(h) || 'var(--ln2)') + '"><div class="gch"><span>Final' + ot + '</span><span class="r">' + esc(PHS[g.ph] || '') + '</span></div>' +
      row(a, g.as, !hw) + row(h, g.hs, hw) +
      '<div class="tp">' + (top ? face(top.pid, top.name, G.teams[top.tid], 22) + T.plink(top.pid, top.name) + '<span class="s">' + line3(top) + '</span>' : '<span class="s">Box score not in yet</span>') + '</div></div>';
  }

  /* ================= Standings ================= */
  function standings(X) {
    var G = X.G, cur = curPhase(G), ph = ST.ph || cur, rs = rsStart(G), any = function (p) { return Object.keys(G.teams).some(function (k) { var s = G.teams[k].st && G.teams[k].st[p]; return s && s.w + s.l > 0; }); };
    var right = UI.seg('glph', ph, [['sc', 'Tip-Off'], ['rs', 'Regular season']], 'Phase');
    function draw() {
      var started = any(ph), note = ph === 'rs' && !started ? 'The regular season starts ' + (rs ? T.day(rs) : 'later') + '; no regular-season games yet, so every record is 0-0.' : ph === 'sc' && cur === 'sc' && rs ? 'The regular season starts ' + T.day(rs) + '; until then this is the Tip-Off Tournament table.' : '';
      var body = ['East', 'West'].map(function (cf) {
        var ts = Object.keys(G.teams).map(function (k) { return G.teams[k]; }).filter(function (t) { return t.conf === cf; }).sort(function (a, b) { var x = a.st[ph] || {}, y = b.st[ph] || {}; return (x.seed || 99) - (y.seed || 99); });
        var rows = ts.map(function (t, i) { var s = t.st[ph] || {}, r = phaseRt(t, ph); return { t: t, i: i + 1, seed: s.seed, w: s.w || 0, l: s.l || 0, pct: s.w + s.l ? s.w / (s.w + s.l) : null, gb: s.gb, net: r.net, off: r.off, def: r.def, strk: s.strk, home: s.home, road: s.road, form: formOf(G, t, ph, 10) }; });
        return UI.section({ label: cf + ' <i>· ' + esc(PH[ph]) + '</i>', meta: asofG(G, 'results thru '), head: headSt(rows, ph, started), body: UI.table({ rows: rows, href: function (r) { return tHref(r.t); }, dense: true, cols: [
          { k: 'i', l: '#', num: 1, d: 0, w: '34px', tip: 'Place in the conference (official seed in the tooltip)', ctip: function (v, r) { return r.seed ? 'Official seed ' + r.seed : ''; } },
          { k: 'tn', l: 'Team', get: function (r) { return r.t.n; }, fmt: function (v, r) { return tl(r.t, { px: 22, name: 'full', link: false }); } },
          { k: 'par', l: 'Parent', nosort: 1, fmt: function (v, r) { return pbadge(r.t); } },
          { k: 'w', l: 'W', num: 1, d: 0 }, { k: 'l', l: 'L', num: 1, d: 0 },
          { k: 'pct', l: 'Pct', num: 1, fmt: function (v) { return num(v) ? v.toFixed(3).replace(/^0/, '') : D; } },
          { k: 'gb', l: 'GB', num: 1, fmt: function (v) { return !num(v) ? D : v === 0 ? D : T.fx(v, 1); } },
          { k: 'net', l: 'Net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: 'Per 100 possessions', tip: 'Points per 100 possessions minus points allowed, this phase, from the box scores' },
          { k: 'off', l: 'Off', num: 1, d: 1, g: 'Per 100 possessions', tip: 'Points scored per 100 possessions' },
          { k: 'def', l: 'Def', num: 1, d: 1, g: 'Per 100 possessions', tip: 'Points allowed per 100 possessions (lower is better)' },
          { k: 'form', l: 'Last 10', nosort: 1, fmt: function (v) { return v.length ? UI.form(v, { small: true }) : '<span class="dim">' + D + '</span>'; } },
          { k: 'strk', l: 'Strk', fmt: function (v, r) { var s = r.strk; return r.w + r.l && s ? '<span class="' + (/^W/.test(s) ? 'up' : 'dn') + '">' + esc(s.replace(' ', '')) + '</span>' : D; }, get: function (r) { var m = /^([WL]) ?(\d+)/.exec(r.strk || ''); return m ? (m[1] === 'W' ? 1 : -1) * +m[2] : 0; }, num: 1 },
          { k: 'home', l: 'Home', fmt: function (v) { return esc(v || D); }, cls: 'n mono' }, { k: 'road', l: 'Road', fmt: function (v) { return esc(v || D); }, cls: 'n mono' }
        ] }) });
      }).join('');
      var el = X.root.querySelector('#glst'); if (el) el.innerHTML = (note ? '<p class="glnote">' + esc(note) + '</p>' : '') + body;
    }
    X.root.innerHTML = page({ crumbs: ['Standings'], title: 'Standings', sub: '<span>' + esc(G.meta.season) + '</span><span class="m">official records</span>', right: right }) + '<div id="glst"></div>';
    draw();
    UI.onSeg(X.root, 'glph', function (v) { ST.ph = v; ph = v; draw(); });
  }
  function headSt(rows, ph, started) {
    if (!started || !rows.length) return 'No ' + (ph === 'rs' ? 'regular-season' : 'Tip-Off') + ' games played yet.';
    var a = rows[0], best = rows.filter(function (r) { return num(r.net); }).sort(function (x, y) { return y.net - x.net; })[0];
    return fit(['<b>' + esc(a.t.n) + '</b> lead' + (/s$/.test(a.t.n) ? '' : 's') + ' at ' + a.w + '-' + a.l + (best && best !== a ? '; <b>' + esc(best.t.n) + '</b> have the best net, ' + T.sg(best.net, 1) + '.' : ', with the best net too (' + T.sg(a.net, 1) + ').'), '<b>' + esc(a.t.n) + '</b> lead at ' + a.w + '-' + a.l + '.']);
  }

  /* ================= Teams ================= */
  function teams(X) {
    var G = X.G, ts = Object.keys(G.teams).map(function (k) { return G.teams[k]; }), rows = ts.map(function (t) { var r = { t: t, w: t.w, l: t.l }; Object.keys(t.adv).forEach(function (k) { r[k] = t.adv[k]; }); return r; });
    var best = rows.slice().sort(function (a, b) { return b.net - a.net; })[0], fast = rows.slice().sort(function (a, b) { return b.pace - a.pace; })[0];
    var rk = function (k) { return function (v, r) { return r.t.rank && r.t.rank[k] ? T.ordinal(r.t.rank[k]) + ' of ' + rows.length : ''; }; };
    var fc = function (k, l, g, inv, tp) { return { k: k, l: l, num: 1, d: 1, g: g, heat: inv ? { inv: true } : 'auto', ctip: rk(k), tip: tp }; };
    X.root.innerHTML = page({ crumbs: ['Teams'], title: 'Teams', sub: '<span>' + rows.length + ' teams · ' + esc(G.meta.season) + '</span><span class="m">all games, Tip-Off included</span>' }) +
      UI.section({ label: 'Ratings and four factors <i>· per 100 possessions</i>', meta: asofG(G), head: fit(['<b>' + esc(best.t.n) + '</b> have the best net rating, ' + T.sg(best.net, 1) + '; <b>' + esc(fast.t.n) + '</b> play fastest.', '<b>' + esc(best.t.n) + '</b> have the best net rating, ' + T.sg(best.net, 1) + '.']),
        body: UI.table({ rows: rows, sort: 'net', dense: true, href: function (r) { return tHref(r.t); }, cols: [
          { k: 'tn', l: 'Team', st: 1, get: function (r) { return r.t.n; }, fmt: function (v, r) { return tl(r.t, { px: 22, name: 'full', link: false }); } },
          { k: 'par', l: 'Parent', nosort: 1, fmt: function (v, r) { return pbadge(r.t); } },
          { k: 'w', l: 'W-L', num: 1, get: function (r) { return r.w + r.l ? r.w / (r.w + r.l) : 0; }, fmt: function (v, r) { return r.w + '-' + r.l; } },
          { k: 'net', l: 'Net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: 'Rating', ctip: rk('net') },
          fc('ortg', 'Off', 'Rating'), fc('drtg', 'Def', 'Rating', true, 'Lower is better'), { k: 'pace', l: 'Pace', num: 1, d: 1, g: 'Rating', ctip: rk('pace'), tip: 'Possessions per 48 minutes' },
          fc('efg', 'eFG%', 'Offense'), fc('tov_pct', 'TOV%', 'Offense', true), fc('orb_pct', 'ORB%', 'Offense'), fc('ftr', 'FTr', 'Offense', false, 'Free throws per field-goal attempt'),
          fc('oefg', 'eFG%', 'Defense', true, 'Opponent eFG% (lower is better)'), fc('otov_pct', 'TOV%', 'Defense', false, 'Opponent turnover % (higher is better)'), fc('oorb_pct', 'ORB%', 'Defense', true, 'Opponent offensive rebound % (lower is better)'), fc('oftr', 'FTr', 'Defense', true, 'Opponent free-throw rate (lower is better)'),
          fc('fg3', '3P%', 'Shooting'), { k: 'tpar', l: '3PA rate', num: 1, d: 1, g: 'Shooting', ctip: rk('tpar'), tip: 'Share of shots from three' }
        ] }) + '<p class="note">Colour = better (green) or worse (red) than the league; hover a cell for its rank. Ratings here are team efficiencies from the box scores.</p>' });
  }

  /* ================= Team ================= */
  var TTABS = [['overview', 'Overview'], ['roster', 'Roster'], ['log', 'Game log'], ['shooting', 'Shooting']];
  function team(X, abbr, tabArg) {
    var G = X.G, tid = G.byA[String(abbr || '').toUpperCase()], t = tid && G.teams[tid];
    if (!t) { X.root.innerHTML = page({ crumbs: [['Teams', '#/gl/teams'], 'Not found'], title: 'Team not found' }) + UI.empty('No G League team ' + esc(abbr || ''), 'See <a class="am" href="#/gl/teams">all teams</a>.'); return; }
    var tab = T.tab(tabArg, TTABS), gp = par(t), ph = curPhase(G), st = t.st[ph] || {}, r = t.adv, n = Object.keys(G.teams).length, rk = t.rank || {};
    X.ctx.title(t.n);
    var nums = [
      { v: st.w + '-' + st.l, l: PHS[ph] + (st.seed ? ' · ' + T.ordinal(st.seed) : ''), tip: 'Official ' + PH[ph] + ' record' + (st.seed ? ', seed ' + st.seed : '') + '; all games ' + t.w + '-' + t.l },
      { v: T.sg(r.net, 1), l: 'net', rank: rk.net, of: n, tone: T.cls(r.net, 0.5), tip: 'Points per 100 possessions minus points allowed, all games' },
      { pre: 'Off', v: f1(r.ortg), rank: rk.ortg, of: n }, { pre: 'Def', v: f1(r.drtg), rank: rk.drtg, of: n, tip: 'Points allowed per 100 possessions' }, { pre: 'Pace', v: f1(r.pace), rank: rk.pace, of: n }
    ];
    var f10 = formOf(G, t, null, 10);
    var sub = '<span>' + (gp ? 'Affiliate of ' + UI.team(gp, { px: 18, name: 'full', code: false }) : 'No NBA parent club') + '</span><span class="m">' + esc(t.conf) + 'ern Conference</span>' + (f10.length ? '<span>' + UI.form(f10, { small: true }) + '</span>' : '');
    var html = wmark(page({ crumbs: [['Teams', '#/gl/teams'], t.n], title: esc(t.n), sub: sub, lead: crest(t, 92), nums: nums, wash: gcol(t) ? null : gp, tc: gcol(t), tabs: TTABS, tab: tab, base: tHref(t) }), t);
    X.root.innerHTML = html + '<div id="gltm"></div>';
    var el = X.root.querySelector('#gltm');
    ({ overview: teamOverview, roster: teamRoster, log: teamLog, shooting: teamShooting })[tab](X, el, t);
  }
  function teamPlayers(G, t) { return Object.keys(G.players).map(function (k) { return G.players[k]; }).filter(function (p) { return String(p.t) === String(t.tid); }); }
  function teamOverview(X, el, t) {
    var G = X.G, log = t.log || [], last = log.slice(-15), n = Object.keys(G.teams).length, rk = t.rank || {};
    var mg = last.map(function (r) { return r[4] - r[5]; }), w5 = log.slice(-5).filter(function (r) { return r[4] > r[5]; }).length;
    var html = UI.section({ label: 'Results <i>· margin, last ' + last.length + '</i>', meta: asofG(G, 'thru '), head: log.length ? fit(['Won ' + w5 + ' of the last ' + Math.min(5, log.length) + '; average margin ' + T.sg(mg.reduce(function (a, b) { return a + b; }, 0) / (mg.length || 1), 1) + ' over the last ' + last.length + '.']) : 'No games yet.', body: '<div id="glmg"></div>' });
    /* four factors against the league: own and opponent, with ranks */
    var ff = [['efg', 'Effective FG%', 'oefg'], ['tov_pct', 'Turnover %', 'otov_pct'], ['orb_pct', 'Off. rebound %', 'oorb_pct'], ['ftr', 'FT rate', 'oftr']];
    var lgv = function (k) { var a = Object.keys(G.teams).map(function (x) { return G.teams[x].adv[k]; }).filter(num); return a.reduce(function (s, v) { return s + v; }, 0) / (a.length || 1); };
    var bars = function (side) { return UI.hbars({ rows: ff.map(function (f) { var k = side ? f[2] : f[0], v = t.adv[k], l = lgv(k), better = (k === 'tov_pct' || k === 'oefg' || k === 'oorb_pct' || k === 'oftr') ? v < l : v > l; return { label: f[1], v: v - l, txt: f1(v) + ' ' + T.rk(rk[k], n), tone: better ? 'up' : 'dn', tip: f1(v) + ' vs league ' + f1(l) + (rk[k] ? '; ' + T.ordinal(rk[k]) + ' of ' + n : '') }; }), fmt: function (v) { return T.sg(v, 1); } }); };
    var strong = ff.map(function (f) { return [f[1], rk[f[0]]]; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    html += '<div class="g2">' + UI.section({ label: 'Offense <i>· four factors vs league</i>', meta: asofG(G), head: strong && strong[1] ? 'Best on offense at ' + esc(strong[0].replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); })) + ' (' + T.ordinal(strong[1]) + ' of ' + n + ').' : '', body: bars(false) }) +
      UI.section({ label: 'Defense <i>· opponents vs league</i>', meta: asofG(G), head: 'Ranks the defense ' + T.ordinal(rk.drtg || 0) + ' of ' + n + ' in points allowed per 100.', body: bars(true) }) + '</div>';
    var ps = teamPlayers(G, t).filter(function (p) { return p.tot && p.tot[0]; }).sort(function (a, b) { return b.tot[2] - a.tot[2]; }).slice(0, 8);
    var lead = ps.filter(function (p) { return p.r; }).sort(function (a, b) { return b.r[2] - a.r[2]; })[0];
    html += UI.section({ label: 'Most minutes <i>· ' + SCALE + '</i>', meta: UI.asof(G.meta.r_asof, 'ratings as of '), head: lead ? '<b>' + esc(lead.n) + '</b> rates best among the regulars, ' + T.sg(lead.r[2], 1) + ' on the G League scale.' : 'No ratings yet.',
      right: '<a class="tag" href="' + tHref(t, 'roster') + '">Full roster ›</a>', body: '<div class="tpl">' + ps.map(function (p) { return '<div class="tpr" data-href="' + T.purl(p.id) + '">' + face(p.id, p.n, t, 32, { round: true }) + '<span class="nm">' + T.plink(p.id, p.n) + '<small>' + f1(pg(p.tot, 'min')) + ' min · ' + f1(pg(p.tot, 'pts')) + ' pts</small></span><span class="v ' + (p.r ? T.cls(p.r[2], 0.5) : '') + '" data-tip="G League scale' + (p.rk ? '; ' + T.ordinal(p.rk) + ' of ' + rated(G).length + ' rated' : '') + '">' + (p.r ? T.sg(p.r[2], 1) : D) + '</span></div>'; }).join('') + '</div>' });
    el.innerHTML = html;
    var box = el.querySelector('#glmg');
    if (box && last.length) X.stops.push(UI.mount(box, function (w) { return UI.vbars({ values: mg, labels: last.map(function (r) { return sd(r[1]); }), hrefs: last.map(function (r) { return '#/gl/game/' + r[0]; }), tips: last.map(function (r) { var o = G.teams[r[2]]; return (r[4] > r[5] ? 'W ' : 'L ') + r[4] + '–' + r[5] + (r[3] === 'H' ? ' vs ' : ' @ ') + (o ? o.n : '') + ' · ' + T.day(r[1]); }), tone: 'sign', fmt: function (v) { return T.sg(v, 0); }, w: w, h: 180 }); }));
  }
  function teamRoster(X, el, t) {
    var G = X.G, ps = teamPlayers(G, t), nR = rated(G).length;
    var rows = ps.map(function (p) { var tot = p.tot || [0]; return { p: p, id: p.id, n: p.n, age: p.bio && p.bio.age, pos: p.bio && p.bio.pos, gp: tot[0], mpg: pg(tot, 'min'), pts: pg(tot, 'pts'), reb: pg(tot, 'reb'), ast: pg(tot, 'ast'), ts: p.adv && p.adv.ts, net: p.r ? p.r[2] : null, rk: p.rk || null, nba: T.known(p.id) }; });
    var mv = G.tx.filter(function (x) { return String(x[5]) === String(t.tid) && MOVES[x[1]]; });
    el.innerHTML = UI.section({ label: 'Roster <i>· ' + rows.length + ' players</i>', meta: UI.asof(G.meta.r_asof, 'ratings as of ') + ' · ' + asofG(G, 'box thru '), head: rows.length ? fit([rows.filter(function (r) { return r.nba; }).length + ' of ' + rows.length + ' have NBA pages (two-way or assigned players); ratings are on the G League scale.']) : 'No players on file.',
      right: scaleTag(),
      body: UI.table({ rows: rows, sort: 'mpg', dense: true, href: function (r) { return T.phref(r.id); }, cols: [
        { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + face(r.id, r.n, t, 26, { round: true }) + T.plink(r.id, r.n) + (r.nba ? '<span class="nbt" data-tip="Has an NBA page (two-way or assigned player)">NBA</span>' : '') + '</span>'; } },
        POSCOL, { k: 'age', l: 'Age', num: 1, d: 1 }, { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
        { k: 'pts', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'reb', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'ast', l: 'AST', num: 1, d: 1, g: 'Per game' }, { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Per game', heat: 'auto' },
        { k: 'net', l: 'Rating', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: SCALE, tip: 'Points per 100 possessions above an average G League player' },
        { k: 'rk', l: 'Rank', num: 1, fmt: function (v) { return v ? T.rk(v, nR) : '<span class="dim" data-tip="Under 400 possessions">' + D + '</span>'; }, g: SCALE, tip: 'Among ' + nR + ' players with 400+ possessions' }
      ] }) + '<p class="note">Rank among the ' + nR + ' G League players with 400+ possessions. G League ratings are not comparable with NBA ratings.</p>' }) +
      UI.section({ label: 'Moves <i>· call-ups and assignments</i>', meta: UI.asof(G.tx.length ? G.tx[0][0] : null, 'thru '), head: mv.length ? mv.length + ' move' + (mv.length === 1 ? '' : 's') + ' since August.' : 'No call-ups or assignments on file since August.', body: mv.length ? txList(G, mv.slice(0, 15)) + (mv.length > 15 && UI.fold ? UI.fold({ label: 'Older moves', count: mv.length - 15, body: txList(G, mv.slice(15)) }) : '') : '' });
  }
  function teamLog(X, el, t) {
    var G = X.G, rows = (t.log || []).map(function (r) { var o = G.teams[r[2]]; return { gid: r[0], date: r[1], o: o, ha: r[3], us: r[4], them: r[5], mg: r[4] - r[5], ortg: r[6], drtg: r[7], net: r[6] - r[7], pace: r[8], ph: r[9] }; });
    var w = rows.filter(function (r) { return r.mg > 0; }).length, big = rows.slice().sort(function (a, b) { return b.mg - a.mg; })[0];
    el.innerHTML = UI.section({ label: 'Game log <i>· ' + rows.length + ' games</i>', meta: asofG(G), head: rows.length ? fit([w + '-' + (rows.length - w) + ' in all games; biggest win ' + T.sg(big.mg, 0) + ' against ' + esc(big.o ? big.o.n : '') + '.']) : 'No games yet.',
      body: UI.table({ rows: rows.slice().reverse(), dense: true, href: function (r) { return '#/gl/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'opp', l: 'Opponent', get: function (r) { return r.o ? r.o.n : ''; }, fmt: function (v, r) { return '<span class="ha">' + (r.ha === 'H' ? 'vs' : '@') + '</span>' + tl(r.o, { px: 20, link: false }); } },
        { k: 'mg', l: 'Result', num: 1, fmt: function (v, r) { return '<span class="' + (v > 0 ? 'up' : 'dn') + '">' + (v > 0 ? 'W' : 'L') + '</span> ' + r.us + '–' + r.them; } },
        { k: 'ortg', l: 'Off', num: 1, d: 1, tip: 'Points per 100 possessions' }, { k: 'drtg', l: 'Def', num: 1, d: 1, tip: 'Points allowed per 100 possessions' },
        { k: 'net', l: 'Net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 } }, { k: 'pace', l: 'Pace', num: 1, d: 1 },
        { k: 'ph', l: 'Phase', fmt: function (v) { return '<span class="mu">' + esc(PHS[v] || v) + '</span>'; } }
      ] }) });
  }
  function teamShooting(X, el, t) {
    var G = X.G, z = t.zone, oz = t.ozone, n = 0; UI.ZONES.forEach(function (k) { n += (z[k[0]] || [0, 0])[1]; });
    var share = function (zz, k) { var s = 0; UI.ZONES.forEach(function (x) { s += (zz[x[0]] || [0, 0])[1]; }); return s ? (zz[k] || [0, 0])[1] / s * 100 : 0; };
    var rim = share(z, 'rim'), lrim = share(G.lg.zone, 'rim'), three = share(z, 'c3') + share(z, 'ab3'), lthree = share(G.lg.zone, 'c3') + share(G.lg.zone, 'ab3');
    el.innerHTML = '<div class="g2">' + UI.section({ label: 'Shot diet <i>· own shots</i>', meta: asofG(G), head: fit(['Takes ' + Math.round(rim) + '% of shots at the rim (league ' + Math.round(lrim) + '%) and ' + Math.round(three) + '% from three (' + Math.round(lthree) + '%).']), body: UI.diet({ zone: z, lg: G.lg.zone }) }) +
      UI.section({ label: 'Shots allowed <i>· opponents</i>', meta: asofG(G), head: 'Opponents take ' + Math.round(share(oz, 'rim')) + '% at the rim and ' + Math.round(share(oz, 'c3') + share(oz, 'ab3')) + '% from three.', body: UI.diet({ zone: oz, lg: G.lg.zone, invert: true }) }) + '</div>' +
      '<p class="note">Width = share of shots; colour = FG% against the G League average in that zone (for shots allowed, red means opponents shot better than average).</p>';
  }

  /* ================= Players ================= */
  var PTABS = [['board', 'Board'], ['leaders', 'Leaders']];
  var POS5 = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center' };
  var POSCOL = { k: 'pos', l: 'Pos', fmt: function (v, r) { var b = r.p.bio || {}; return b.pos5 ? '<span class="ps" data-tip="Estimated position ' + T.fx(v, 1) + ' (1 = point guard, 5 = center), ' + esc(b.pos_sea || '') + '">' + b.pos5 + '</span>' : D; }, tip: 'Estimated position (PG to C)' };
  function prow(G, p) {
    var t = p.tot || [0], a = p.adv || {}, r = p.r;
    return { p: p, id: p.id, n: p.n, t: G.teams[p.t], age: p.bio && p.bio.age, pos: p.bio && p.bio.pos, gp: t[0], mpg: pg(t, 'min'), pts: pg(t, 'pts'), reb: pg(t, 'reb'), ast: pg(t, 'ast'), stl: pg(t, 'stl'), blk: pg(t, 'blk'), ts: a.ts, usg: a.usg, fg3: a.fg3, net: r ? r[2] : null, off: r ? r[0] : null, def: r ? r[1] : null, se: r ? r[5] : null, poss: r ? r[6] : null, rk: p.rk || null };
  }
  function players(X, sub) {
    var G = X.G, tab = T.tab(sub === 'leaders' ? 'leaders' : 'board', PTABS), all = Object.keys(G.players).map(function (k) { return prow(G, G.players[k]); }).filter(function (r) { return r.gp > 0; });
    X.root.innerHTML = page({ crumbs: tab === 'leaders' ? [['Players', '#/gl/players'], 'Leaders'] : ['Players'], title: tab === 'leaders' ? 'Leaders' : 'Players', sub: '<span>' + all.length + ' players with minutes · ' + esc(G.meta.season) + '</span><span class="m">' + SCALE + ' ratings</span>', tabs: PTABS, tab: tab, base: '#/gl/players' }) + '<div id="glpl"></div>';
    var el = X.root.querySelector('#glpl');
    if (tab === 'leaders') { el.innerHTML = leaders(G, all); return; }
    var tms = Object.keys(G.teams).map(function (k) { return G.teams[k]; }).sort(function (a, b) { return a.n < b.n ? -1 : 1; });
    var ctl = '<div class="ctl"><label class="sel"><span>Team</span><select id="glpt" aria-label="Team"><option value="">All teams</option>' + tms.map(function (t) { return '<option value="' + t.tid + '"' + (String(ST.pteam) === String(t.tid) ? ' selected' : '') + '>' + esc(t.n) + '</option>'; }).join('') + '</select></label>' +
      UI.seg('glmin', ST.pmin, [['0', 'All'], ['10', '10+ min'], ['20', '20+ min']], 'Minutes a game') + UI.seg('glage', ST.page, [['all', 'Any age'], ['22', '22 or under'], ['25', '23–25'], ['26', '26+']], 'Age') + '</div>';
    var nR = rated(G).length;
    function filt() {
      return all.filter(function (r) {
        if (ST.pteam && String(r.p.t) !== String(ST.pteam)) return false;
        if (+ST.pmin && !(r.mpg >= +ST.pmin)) return false;
        var a = r.age; if (ST.page === '22' && !(a < 23)) return false; if (ST.page === '25' && !(a >= 23 && a < 26)) return false; if (ST.page === '26' && !(a >= 26)) return false;
        return true;
      });
    }
    var rows = filt(), top = rows.filter(function (r) { return r.rk; }).sort(function (a, b) { return a.rk - b.rk; })[0];
    el.innerHTML = UI.section({ label: 'Player board <i>· ' + esc(G.meta.season) + '</i>', meta: UI.asof(G.meta.r_asof, 'ratings as of ') + ' · ' + asofG(G, 'box thru '), head: top ? fit(['<b>' + esc(top.n) + '</b> rates best among players with 400+ possessions: ' + T.sg(top.net, 1) + '.', '<b>' + esc(top.n) + '</b> rates best: ' + T.sg(top.net, 1) + '.']) : 'No rated players yet.', right: scaleTag(),
      body: ctl + '<div style="height:12px"></div>' + UI.table({ id: 'glpltab', rows: rows, sort: 'net', dense: true, limit: 60, href: function (r) { return T.phref(r.id); }, empty: 'No players match these filters.', cols: [
        { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + face(r.id, r.n, r.t, 24, { round: true }) + T.plink(r.id, r.n) + '</span>'; } },
        { k: 'tm', l: 'Team', get: function (r) { return r.t ? r.t.a : ''; }, fmt: function (v, r) { return tl(r.t, { px: 18, name: false }); } }, POSCOL,
        { k: 'age', l: 'Age', num: 1, d: 1 }, { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
        { k: 'pts', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'reb', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'ast', l: 'AST', num: 1, d: 1, g: 'Per game' }, { k: 'stl', l: 'STL', num: 1, d: 1, g: 'Per game' }, { k: 'blk', l: 'BLK', num: 1, d: 1, g: 'Per game' },
        { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Shooting', heat: 'auto' }, { k: 'usg', l: 'USG%', num: 1, d: 1, g: 'Shooting', tip: 'Share of team plays used on the floor' },
        { k: 'net', l: 'Net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: SCALE, tip: 'Points per 100 possessions above an average G League player', ctip: function (v, r) { return r.rk ? T.ordinal(r.rk) + ' of ' + nR + ' with 400+ possessions' : 'Under 400 possessions: not ranked'; } },
        { k: 'off', l: 'Off', num: 1, fmt: function (v) { return T.sg(v, 1); }, g: SCALE }, { k: 'def', l: 'Def', num: 1, fmt: function (v) { return T.sg(v, 1); }, g: SCALE, tip: 'Positive = better defense' },
        { k: 'se', l: '±', num: 1, d: 1, g: SCALE, tip: 'Uncertainty of the net rating (one standard error); fewer possessions, wider' }, { k: 'poss', l: 'Poss', num: 1, d: 0, g: SCALE, tip: 'Possessions behind the rating' }
      ] }) + '<p class="note">Net rating with its uncertainty (±) and possessions; ranks count players with 400+ possessions. G League ratings are not comparable with NBA ratings.</p>' });
    function upd() { UI.tableRows('glpltab', filt()); }
    var sel = el.querySelector('#glpt'); if (sel) sel.addEventListener('change', function () { ST.pteam = sel.value; upd(); });
    UI.onSeg(el, 'glmin', function (v) { ST.pmin = v; upd(); });
    UI.onSeg(el, 'glage', function (v) { ST.page = v; upd(); });
  }
  function leaders(G, all) {
    var q = all.filter(function (r) { return r.p.pct && r.p.pct.mpg != null; });
    var boards = [['pts', 'Points', 'a game', q, 1], ['reb', 'Rebounds', 'a game', q, 1], ['ast', 'Assists', 'a game', q, 1], ['stl', 'Steals', 'a game', q, 1], ['blk', 'Blocks', 'a game', q, 1],
      ['ts', 'True shooting', '%', q, 1], ['fg3', '3P%', '20+ attempts', q.filter(function (r) { return r.p.pct.fg3 != null; }), 1], ['net', 'Net rating', SCALE, all.filter(function (r) { return r.rk; }), 1, true]];
    return UI.section({ label: 'Leaders <i>· qualified players</i>', meta: asofG(G, 'box thru ') + ' · ' + UI.asof(G.meta.r_asof, 'ratings as of '), head: 'Box leaders need 10+ games and 15+ minutes a game; ratings need 400+ possessions.',
      body: '<div class="lbg">' + boards.map(function (b) {
        var list = b[3].filter(function (r) { return num(r[b[0]]); }).sort(function (x, y) { return y[b[0]] - x[b[0]]; }).slice(0, 10); if (!list.length) return '';
        var fmt = function (v) { return b[5] ? T.sg(v, 1) : f1(v); }, mx = Math.max.apply(null, list.map(function (r) { return Math.abs(r[b[0]]); })) || 1, r0 = list[0];
        return '<div class="cd lb"><div class="cdh"><h3>' + esc(b[1]) + '</h3><span class="m">' + esc(b[2]) + '</span></div><div class="cdb">' +
          '<div class="ld" data-href="' + T.purl(r0.id) + '">' + face(r0.id, r0.n, r0.t, 48) + '<span class="nm">' + T.plink(r0.id, r0.n) + '<small>' + (r0.t ? esc(r0.t.n) : '') + '</small></span><span class="v">' + fmt(r0[b[0]]) + '</span></div>' +
          list.slice(1).map(function (r, i) { return '<div class="lr" data-href="' + T.purl(r.id) + '"><span class="rk">' + (i + 2) + '</span><span class="nm">' + esc(r.n) + '</span><span class="br"><i style="width:' + (Math.abs(r[b[0]]) / mx * 100).toFixed(1) + '%"></i></span><span class="v">' + fmt(r[b[0]]) + '</span></div>'; }).join('') + '</div></div>';
      }).join('') + '</div>' });
  }

  /* ================= Games (scoreboard) ================= */
  function gamesPage(X, dArg) {
    var G = X.G, gs = games(G), dates = gs.map(function (g) { return g.date; }).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
    var lf = lastFinal(G) || dates[0], on = /^\d{4}-\d{2}-\d{2}$/.test(dArg || '') ? dArg : lf;
    var list = gs.filter(function (g) { return g.date === on; }).sort(function (a, b) { return a.utc < b.utc ? -1 : 1; }), fl = list.filter(function (g) { return g.final; }), ul = list.filter(function (g) { return !g.final; });
    var byD = {}; gs.forEach(function (g) { var x = byD[g.date] = byD[g.date] || { f: 0, u: 0 }; if (g.final) x.f++; else x.u++; });
    var days = [], d = dates[0], end = dates[dates.length - 1], n = 0;
    while (d && d <= end && n++ < 400) { var x = byD[d]; days.push({ d: d, href: '#/gl/games/' + d, kind: x ? (x.f ? 'final' : 'next') : 'none', tip: x ? T.day(d) + ': ' + (x.f ? x.f + ' final' + (x.f === 1 ? '' : 's') : '') + (x.f && x.u ? ', ' : '') + (x.u ? x.u + ' to play' : '') : '' }); d = new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); }
    var prevD = dates.filter(function (x) { return x < on; }).pop(), nextD = dates.filter(function (x) { return x > on; })[0];
    var sub = '<span>' + esc(T.dayY(on)) + '</span><span class="m">' + (fl.length ? fl.length + ' final' + (fl.length === 1 ? '' : 's') : '') + (fl.length && ul.length ? ' · ' : '') + (ul.length ? ul.length + ' to play' : '') + (!list.length ? 'no games' : '') + '</span>';
    X.root.innerHTML = page({ crumbs: [['Games', '#/gl/games'], T.day(on)], title: 'Games', sub: sub, right: on !== lf ? '<a class="tag am" href="#/gl/games">Latest results</a>' : '' }) +
      UI.rail({ days: days, on: on, prev: prevD ? '#/gl/games/' + prevD : null, next: nextD ? '#/gl/games/' + nextD : null }) + '<div id="glgm">' + (fl.length ? UI.skel(260) : '') + '</div><div id="glgu"></div>';
    if (ul.length) X.root.querySelector('#glgu').innerHTML = UI.section({ label: 'Schedule <i>· ' + esc(T.day(on)) + '</i>', meta: UI.asof((G.meta.sched || '').replace(/^(\d{4})(\d{2})(\d{2}).*/, '$1-$2-$3'), 'schedule as of '), head: word(ul.length).replace(/^./, function (c) { return c.toUpperCase(); }) + ' game' + (ul.length === 1 ? '' : 's') + ' to play; times are Eastern.', body: '<div class="upl">' + ul.map(function (g) { return upRow(G, g); }).join('') + '</div>' });
    if (!list.length) X.root.querySelector('#glgm').innerHTML = UI.section({ label: 'Games <i>· ' + esc(T.day(on)) + '</i>', meta: asofG(G), head: 'No G League games on ' + esc(T.dayY(on)) + '.', body: UI.empty('Off day', nextD ? 'Next games: <a class="am" href="#/gl/games/' + nextD + '">' + esc(T.day(nextD)) + '</a>.' : '') });
    if (!fl.length) return;
    Promise.all(fl.map(function (g) { return T.statsGLG(g.gid).catch(function () { return null; }); })).then(function (Gs) {
      if (!X.alive()) return;
      var tops = Gs.map(top1), best = tops.filter(Boolean).sort(function (a, b) { return b.gs - a.gs; })[0];
      var el = X.root.querySelector('#glgm'); if (!el) return;
      el.innerHTML = UI.section({ label: 'Results <i>· ' + esc(T.day(on)) + '</i>', meta: asofG(G, 'box scores thru '), head: best ? fit(['<b>' + esc(best.name) + '</b> led the day: ' + line3(best) + '.']) : 'Box scores for these games are not in yet.', body: '<div class="ggr">' + fl.map(function (g, i) { return card(G, g, Gs[i], tops[i]); }).join('') + '</div>' });
    });
  }

  /* ================= Game ================= */
  var GTABS = [['overview', 'Overview'], ['box', 'Box score'], ['shots', 'Shots']];
  function game(X, gid, tabArg) {
    var G = X.G, g = G._gid[gid];
    if (!g) { X.root.innerHTML = page({ crumbs: [['Games', '#/gl/games'], 'Not found'], title: 'Game not found' }) + UI.empty('No G League game ' + esc(gid || ''), '<a class="am" href="#/gl/games">Back to the scoreboard</a>'); return; }
    var h = G.teams[g.home], a = G.teams[g.away], title = (a ? a.a : 'TBD') + ' @ ' + (h ? h.a : 'TBD');
    X.ctx.title(title + ' · G League');
    if (!g.final) { upcoming(X, g, h, a, title); return; }
    var tab = T.tab(tabArg, GTABS);
    X.root.innerHTML = page({ crumbs: [['Games', '#/gl/games/' + g.date], title], title: esc(title), sub: '<span>' + esc(T.dayY(g.date)) + '</span><span class="m">' + esc(PH[g.ph] || '') + '</span>', tabs: GTABS, tab: tab, base: '#/gl/game/' + g.gid }) + '<div id="glg">' + UI.skel(300) + '</div>';
    T.statsGLG(g.gid).catch(function () { return null; }).then(function (Gm) {
      if (!X.alive()) return;
      var el = X.root.querySelector('#glg'); if (!el) return;
      var r = { g: g, Gm: Gm, h: h, a: a };
      el.innerHTML = hero(G, r) + (!Gm ? UI.section({ label: 'Box score', meta: UI.asof(g.date), head: 'The box score for this game is not in yet.', body: UI.empty('', 'Final score only; box scores thru ' + esc(T.day(G.meta.through)) + '.') }) : '<div id="glgb"></div>');
      if (!Gm) return;
      var b = el.querySelector('#glgb');
      if (tab === 'overview') gOverview(X, b, r); else if (tab === 'box') b.innerHTML = gBox(G, r); else gShots(X, b, r);
    });
  }
  function hero(G, r) {
    var g = r.g, hw = g.hs > g.as, q = r.Gm && r.Gm.q && r.Gm.q[0] && r.Gm.q[0].length ? r.Gm.q : null;
    var side = function (t, sc, won, right) { var st = t && t.st[g.ph]; return '<a class="sd' + (right ? ' r' : '') + (won ? '' : ' lo') + '" href="' + (t ? tHref(t) : '#/gl/teams') + '">' + (t ? crest(t, 52) : '') + '<span class="who"><span class="cty">' + esc(t ? t.c : '') + '</span><span class="nm">' + esc(t ? nick(t) : 'TBD') + '</span><span class="rec">' + (st ? st.w + '-' + st.l + ' ' + esc(PHS[g.ph]) : '') + '</span></span><span class="big">' + sc + '</span></a>'; };
    var ls = '';
    if (q) {
      var n = q[0].length, pl = function (i) { return i < 4 ? 'Q' + (i + 1) : n > 5 ? 'OT' + (i - 3) : 'OT'; };
      ls = '<table class="lsc"><thead><tr><th></th>' + q[0].map(function (_, i) { return '<th>' + pl(i) + '</th>'; }).join('') + '<th>T</th></tr></thead><tbody>' +
        [[r.a, q[1], g.as, q[0]], [r.h, q[0], g.hs, q[1]]].map(function (x) { return '<tr><td>' + tl(x[0], { px: 16, name: false }) + '</td>' + x[1].map(function (v, i) { return '<td' + (v > x[3][i] ? ' class="hiq"' : '') + '>' + v + '</td>'; }).join('') + '<td class="t">' + x[2] + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    return '<div class="gh" style="--hca:' + (gcol(r.a) || 'var(--ln2)') + ';--hch:' + (gcol(r.h) || 'var(--ln2)') + '">' + side(r.a, g.as, !hw) + '<div class="mid"><div class="st">Final' + (q && q[0].length > 4 ? ' · OT' : '') + '</div>' + ls + '</div>' + side(r.h, g.hs, hw, true) + '</div>';
  }
  function gTot(rows) { var t = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, min: 0, bench: 0 }; rows.forEach(function (x) { Object.keys(t).forEach(function (k) { if (k !== 'bench' && num(x[k])) t[k] += x[k]; }); if (!x.st) t.bench += x.pts; }); return t; }
  function gOverview(X, el, r) {
    var G = X.G, g = r.g, Gm = r.Gm, fl = Gm.flow || [], ra = boxRows(Gm, g.away), rh = boxRows(Gm, g.home), ta = gTot(ra), th = gTot(rh);
    var st = { ch: 0, hmax: 0, amax: 0 }, sign = 0; fl.forEach(function (f) { st.hmax = Math.max(st.hmax, f[1]); st.amax = Math.max(st.amax, -f[1]); var s = f[1] > 0 ? 1 : f[1] < 0 ? -1 : 0; if (s && sign && s !== sign) st.ch++; if (s) sign = s; });
    var win = g.hs > g.as ? r.h : r.a, lose = win === r.h ? r.a : r.h, wl = win === r.h ? st.hmax : st.amax, ll = win === r.h ? st.amax : st.hmax;
    var head = fl.length ? fit([esc(nick(win)) + ' won by ' + Math.abs(g.hs - g.as) + (st.ch ? ' after ' + st.ch + ' lead change' + (st.ch === 1 ? '' : 's') : ' and never trailed') + '; their biggest lead was ' + wl + (ll ? ', ' + esc(nick(lose)) + (/s$/.test(nick(lose)) ? '\' ' : '\'s ') + ll : '') + '.', esc(nick(win)) + ' won by ' + Math.abs(g.hs - g.as) + '.']) : 'No play-by-play on file.';
    var html = fl.length ? UI.section({ label: 'Game flow <i>· home margin</i>', meta: UI.asof(g.date, 'play-by-play '), head: head, right: UI.legend([[(r.h ? r.h.a : 'Home') + ' lead', HC], [(r.a ? r.a.a : 'Away') + ' lead', AC]]), body: '<div id="glfl" class="flw"></div>' }) : '';
    var pc = function (m, a) { return a ? (m / a * 100).toFixed(1) + '%' : D; };
    var rows = [['Field goals', ta.fgm + '-' + ta.fga, th.fgm + '-' + th.fga, ta.fga ? ta.fgm / ta.fga : 0, th.fga ? th.fgm / th.fga : 0, pc(ta.fgm, ta.fga), pc(th.fgm, th.fga)], ['Threes', ta.tpm + '-' + ta.tpa, th.tpm + '-' + th.tpa, ta.tpm, th.tpm, pc(ta.tpm, ta.tpa), pc(th.tpm, th.tpa)], ['Free throws', ta.ftm + '-' + ta.fta, th.ftm + '-' + th.fta, ta.ftm, th.ftm, pc(ta.ftm, ta.fta), pc(th.ftm, th.fta)],
      ['Rebounds', ta.reb, th.reb, ta.reb, th.reb], ['Assists', ta.ast, th.ast, ta.ast, th.ast], ['Turnovers', ta.tov, th.tov, -ta.tov, -th.tov], ['Steals', ta.stl, th.stl, ta.stl, th.stl], ['Blocks', ta.blk, th.blk, ta.blk, th.blk], ['Bench points', ta.bench, th.bench, ta.bench, th.bench]];
    var vs = '<div class="vs"><div class="vsh"><span>' + tl(r.a, { px: 18, name: false }) + '</span><span></span><span>' + tl(r.h, { px: 18, name: false }) + '</span></div>' + rows.map(function (x) {
      var av = +x[3], hv = +x[4], mx = Math.max(Math.abs(av), Math.abs(hv)) || 1, aw = av > hv, hw2 = hv > av;
      return '<div class="vsr"><span class="v' + (aw ? ' b' : '') + '">' + x[1] + (x[5] ? '<small>' + x[5] + '</small>' : '') + '</span><span class="bars"><i class="a" style="width:' + (Math.abs(av) / mx * 50).toFixed(1) + '%"></i><em>' + esc(x[0]) + '</em><i class="h" style="width:' + (Math.abs(hv) / mx * 50).toFixed(1) + '%"></i></span><span class="v r' + (hw2 ? ' b' : '') + '">' + x[2] + (x[6] ? '<small>' + x[6] + '</small>' : '') + '</span></div>';
    }).join('') + '</div>';
    var perf = function (rows2, t) { return rows2.slice().sort(function (a, b) { return b.gs - a.gs; }).slice(0, 3).map(function (x) { return '<div class="pf" data-href="' + T.purl(x.pid) + '">' + face(x.pid, x.name, t, 30, { round: true }) + '<span class="nm">' + T.plink(x.pid, x.name) + '<small>' + line3(x) + ' · ' + x.fgm + '-' + x.fga + ' FG</small></span></div>'; }).join(''); };
    var bestP = ra.concat(rh).sort(function (a, b) { return b.gs - a.gs; })[0];
    html += '<div class="g2">' + UI.section({ label: 'Team stats', meta: UI.asof(g.date, 'box '), head: fit(['Shot ' + pc(ta.fgm, ta.fga) + ' vs ' + pc(th.fgm, th.fga) + ' from the field; ' + ta.tov + ' and ' + th.tov + ' turnovers.']), body: vs }) +
      UI.section({ label: 'Top performers', meta: UI.asof(g.date, 'box '), head: bestP ? '<b>' + esc(bestP.name) + '</b>: ' + line3(bestP) + '.' : '', body: '<div class="pfs"><h4>' + tl(r.a, { px: 18, name: 'full', link: false }) + '</h4>' + perf(ra, r.a) + '<h4>' + tl(r.h, { px: 18, name: 'full', link: false }) + '</h4>' + perf(rh, r.h) + '</div>' }) + '</div>';
    el.innerHTML = html;
    var box = el.querySelector('#glfl'); if (box) X.stops.push(UI.mount(box, function (w) { return flow(fl, r, w); }));
  }
  /* home margin over time as a step chart: home lead above (amber), away lead below (sky) */
  function flow(fl, r, w) {
    var Hh = w < 600 ? 200 : 240, ml = 54, mr = 12, mt = 12, mb = 24, end = Math.max(2880, fl.length ? fl[fl.length - 1][0] : 2880), mx = 8;
    fl.forEach(function (f) { mx = Math.max(mx, Math.abs(f[1])); }); mx = Math.ceil((mx + 2) / 5) * 5;
    var X = function (t) { return ml + t / end * (w - ml - mr); }, Y = function (m) { return mt + (1 - (m + mx) / (2 * mx)) * (Hh - mt - mb); };
    var ha = r.h ? r.h.a : 'HOME', aa = r.a ? r.a.a : 'AWAY', s = '<svg viewBox="0 0 ' + w + ' ' + Hh + '" width="' + w + '" height="' + Hh + '" role="img" aria-label="' + esc('Home margin over the game, ' + ha + ' above, ' + aa + ' below') + '">';
    var step = mx <= 10 ? 5 : mx <= 25 ? 10 : 15;
    for (var v = -mx + (mx % step); v <= mx; v += step) { if (!v) continue; s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--ln)"/><text x="' + (ml - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + (v > 0 ? ha : aa) + ' +' + Math.abs(v) + '</text>'; }
    var i = 0; for (var t = 0; t < end; t += t < 2880 ? 720 : 300) { var t2 = Math.min(end, t + (t < 2880 ? 720 : 300)); if (t > 0) s += '<line x1="' + X(t).toFixed(1) + '" x2="' + X(t).toFixed(1) + '" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/>'; s += '<text x="' + ((X(t) + X(t2)) / 2).toFixed(1) + '" y="' + (Hh - 7) + '" text-anchor="middle">' + (i < 4 ? 'Q' + (i + 1) : 'OT' + (i - 3)) + '</text>'; i++; }
    var pos = 'M' + X(0) + ' ' + Y(0), neg = pos, ln = pos, prev = 0;
    fl.forEach(function (f) { var x = X(f[0]).toFixed(1); pos += 'L' + x + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.max(f[1], 0)).toFixed(1); neg += 'L' + x + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.min(f[1], 0)).toFixed(1); ln += 'L' + x + ' ' + Y(prev).toFixed(1) + 'L' + x + ' ' + Y(f[1]).toFixed(1); prev = f[1]; });
    var xe = X(end).toFixed(1); pos += 'L' + xe + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; neg += 'L' + xe + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; ln += 'L' + xe + ' ' + Y(prev).toFixed(1);
    s += '<path d="' + pos + '" fill="' + HC + '" fill-opacity=".28"/><path d="' + neg + '" fill="' + AC + '" fill-opacity=".28"/><line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--mu)"/><path d="' + ln + '" fill="none" stroke="var(--tx2)" stroke-width="1.3" stroke-linejoin="round"/>';
    return s + '</svg>';
  }
  var BXC = [['min', 'Min', 0], ['pts', 'Pts', 0], ['reb', 'Reb', 0], ['ast', 'Ast', 0], ['stl', 'Stl', 0], ['blk', 'Blk', 0], ['tov', 'Tov', 0]];
  function gBox(G, r) {
    var g = r.g;
    return [[g.away, r.a, g.as, g.hs], [g.home, r.h, g.hs, g.as]].map(function (x) {
      var rows = boxRows(r.Gm, x[0]).sort(function (a, b) { return (b.st - a.st) || (b.min - a.min); }), played = rows.filter(function (y) { return y.min > 0; }), dnp = rows.filter(function (y) { return !(y.min > 0); }), tot = gTot(played);
      var lead = played.slice().sort(function (a, b) { return b.pts - a.pts; })[0], won = x[2] > x[3];
      var cols = [{ k: 'name', l: 'Player', st: 1, fmt: function (v, y) { return '<span class="pnm">' + face(y.pid, y.name, x[1], 26, { round: true }) + T.plink(y.pid, y.name) + (y.st ? '<small class="s5" data-tip="Starter">S</small>' : '') + '</span>'; } }]
        .concat(BXC.map(function (c) { return { k: c[0], l: c[1], num: 1, d: 0, cls: c[0] === 'pts' ? 'b' : '' }; }))
        .concat([{ k: 'fgm', l: 'FG', num: 1, get: function (y) { return y.fga ? y.fgm / y.fga : -1; }, fmt: function (v, y) { return y.fgm + '-' + y.fga; } }, { k: 'tpm', l: '3P', num: 1, fmt: function (v, y) { return y.tpm + '-' + y.tpa; } }, { k: 'ftm', l: 'FT', num: 1, fmt: function (v, y) { return y.ftm + '-' + y.fta; } },
          { k: 'pm', l: '+/−', num: 1, fmt: function (v) { return v == null ? '' : '<span class="' + T.cls(v) + '">' + T.sg(v, 0) + '</span>'; } }, { k: 'gs', l: 'GmSc', num: 1, d: 1, tip: 'Game score (Hollinger), simplified' }]);
      var foot = { name: 'Team', min: Math.round(tot.min), pts: tot.pts, reb: tot.reb, ast: tot.ast, stl: tot.stl, blk: tot.blk, tov: tot.tov, fgm: tot.fgm, fga: tot.fga, tpm: tot.tpm, tpa: tot.tpa, ftm: tot.ftm, fta: tot.fta, pm: null, gs: null, pid: null };
      cols[0].fmt = (function (f) { return function (v, y) { return y.pid == null ? '<b>Team</b>' : f(v, y); }; })(cols[0].fmt);
      return UI.section({ label: 'Box score <i>· ' + (x[0] === g.home ? 'home' : 'away') + '</i>', meta: UI.asof(g.date, 'box '), head: lead ? fit(['<b>' + esc(lead.name) + '</b> led ' + esc(x[1] ? nick(x[1]) : '') + (won ? '\'s win' : ' in the loss') + ' with ' + lead.pts + '; the bench scored ' + tot.bench + '.', '<b>' + esc(lead.name) + '</b> led with ' + lead.pts + '.']) : 'No box score on file.',
        right: x[1] ? tl(x[1], { px: 22, name: 'full' }) : '', body: UI.table({ rows: played, dense: true, href: function (y) { return T.phref(y.pid); }, cols: cols, foot: [foot] }) + (dnp.length ? '<p class="note">Did not play: ' + dnp.map(function (y) { return T.plink(y.pid, y.name); }).join(', ') + '.</p>' : '') });
    }).join('') + '<p class="note">S = starter. Click a column to sort.</p>';
  }
  function zoneOf(shots) { var z = { rim: [0, 0], paint: [0, 0], mid: [0, 0], c3: [0, 0], ab3: [0, 0] }, k = ['rim', 'paint', 'mid', 'c3', 'ab3']; shots.forEach(function (s) { var e = z[k[s[3]]]; if (e) { e[1]++; if (s[2]) e[0]++; } }); return z; }
  function gShots(X, el, r) {
    var G = X.G, g = r.g, sh = r.Gm.sh || [], lg = G.lg.zone;
    if (!sh.length) { el.innerHTML = UI.section({ label: 'Shot chart', meta: UI.asof(g.date), head: 'No shot data on file for this game.', body: UI.empty('No shots', '') }); return; }
    function draw() {
      var cards = [['A', r.a], ['H', r.h]].map(function (x) {
        var list = sh.filter(function (s) { return s[5] === x[0]; }), m = list.filter(function (s) { return s[2]; }).length, t3 = list.filter(function (s) { return s[3] >= 3; }), m3 = t3.filter(function (s) { return s[2]; }).length;
        return UI.card({ body: '<div class="cth">' + tl(x[1], { px: 22, name: 'full' }) + '<span class="s">' + m + '-' + list.length + ' FG · ' + m3 + '-' + t3.length + ' 3P</span></div>' + UI.court({ shots: list, mode: ST.gmode, lg: lg, r: 18, k: 3 }) + UI.courtLegend(ST.gmode, list.length) + UI.diet({ zone: zoneOf(list), lg: lg, table: false }) });
      });
      var za = zoneOf(sh.filter(function (s) { return s[5] === 'A'; })), zh = zoneOf(sh.filter(function (s) { return s[5] === 'H'; }));
      var rim = function (z) { var n = 0; Object.keys(z).forEach(function (k) { n += z[k][1]; }); return n ? Math.round(z.rim[1] / n * 100) : 0; };
      el.innerHTML = UI.section({ label: 'Shot chart', meta: UI.asof(g.date, 'play-by-play '), head: esc(r.a ? nick(r.a) : 'Away') + ' took ' + rim(za) + '% of their shots at the rim; ' + esc(r.h ? nick(r.h) : 'Home') + ' ' + rim(zh) + '%.', right: UI.seg('glgmode', ST.gmode, [['dots', 'Shots'], ['hex', 'Hex']]), body: '<div class="g2">' + cards.join('') + '</div>' }) +
        '<p class="note">Shot maps follow the play-by-play, which can differ slightly from the official box score.</p>';
    }
    draw();
    UI.onSeg(el, 'glgmode', function (v) { ST.gmode = v; draw(); });
  }
  function upcoming(X, g, h, a, title) {
    var G = X.G, ph = g.ph;
    var side = function (t) {
      if (!t) return UI.card({ body: UI.empty('To be decided', '') });
      var st = t.st[ph] || {}, rt = t.adv, f = formOf(G, t, null, 5);
      return UI.card({ body: '<div class="uph">' + crest(t, 48) + '<div><h3><a class="nm" href="' + tHref(t) + '">' + esc(t.n) + '</a></h3><div class="mu mono sm">' + (st.w != null ? st.w + '-' + st.l + ' ' + esc(PHS[ph]) + ' · ' : '') + t.w + '-' + t.l + ' all games</div></div></div>' +
        UI.inums([{ v: T.sg(rt.net, 1), l: 'net', tone: T.cls(rt.net, 0.5) }, { pre: 'Off', v: f1(rt.ortg) }, { pre: 'Def', v: f1(rt.drtg) }], { size: 'sm' }) + (f.length ? '<div style="margin-top:10px">' + UI.form(f) + '</div>' : '') });
    };
    X.root.innerHTML = page({ crumbs: [['Games', '#/gl/games/' + g.date], title], title: esc(title), sub: '<span>' + esc(T.dayY(g.date)) + (g.utc ? ' · ' + esc(tip(g.utc)) + ' ET' : '') + '</span><span class="m">' + esc(PH[ph] || '') + '</span>' }) +
      UI.section({ label: 'Scheduled', meta: UI.asof((G.meta.sched || '').replace(/^(\d{4})(\d{2})(\d{2}).*/, '$1-$2-$3'), 'schedule as of '), head: esc(a ? a.n : 'TBD') + ' at ' + esc(h ? h.n : 'TBD') + (g.utc ? ', ' + esc(tip(g.utc)) + ' ET' : '') + '.', body: '<div class="g2">' + side(a) + side(h) + '</div><p class="note">Team numbers are per 100 possessions over all games. No forecasts for the G League yet.</p>' });
  }

  /* ================= G League-only player page (T.glPlayer, called by views/player.js) ================= */
  var YTABS = [['overview', 'Overview'], ['log', 'Game log'], ['shooting', 'Shooting'], ['career', 'Career']];
  var MET = [
    ['Scoring', [['pts36', 'Points / 36', 'Points per 36 minutes'], ['usg', 'Usage', 'Share of team plays used on the floor', 1], ['ts', 'True shooting', 'Points per shooting possession'], ['ftr', 'FT rate', 'Free throws per 100 field-goal attempts', 1]]],
    ['Shooting', [['efg', 'Effective FG%', 'Threes count 1.5'], ['fg3', '3P%', 'Needs 20+ attempts for a percentile'], ['ft', 'FT%', 'Needs 20+ attempts for a percentile'], ['tpar', '3PA rate', 'Share of shots from three', 1]]],
    ['Playmaking', [['ast36', 'Assists / 36', 'Assists per 36 minutes'], ['ast_pct', 'Assist %', 'Share of teammate baskets he assisted'], ['tov_pct', 'Turnover %', 'Lower is better (percentile inverted)']]],
    ['Rebounding', [['reb36', 'Rebounds / 36', ''], ['orb_pct', 'Off. rebound %', ''], ['drb_pct', 'Def. rebound %', '']]],
    ['Defense', [['stl36', 'Steals / 36', ''], ['blk36', 'Blocks / 36', '']]]
  ];
  function ht(inch) { return num(inch) && inch > 50 ? Math.floor(inch / 12) + '-' + Math.round(inch % 12) : ''; }
  T.glPlayer = function (root, id, tabArg, ctx) {
    var stops = [], alive = true, tab = T.tab(tabArg, YTABS);
    root.innerHTML = page({ crumbs: [['Players', '#/gl/players'], T.pname(id)], title: esc(T.pname(id)), lead: UI.face({ id: id, n: T.pname(id) }, 104, { league: 'gl' }), tabs: YTABS, tab: tab, base: T.purl(id) }) + UI.skel(400);
    Promise.all([T.statsGL(), T.statsGLP(id).catch(function () { return null; })]).then(function (res) {
      if (!alive || !T.active(root)) return;
      var G = res[0], S = res[1], p = G && G.players[id];
      var X = { G: G, S: S, p: p, id: id, root: root, ctx: ctx, stops: stops, tab: tab, alive: function () { return alive && T.active(root); } };
      if (!G || !p) { glMini(X); return; }
      var t = G.teams[p.t], gp = par(t), name = p.n;
      ctx.title(name);
      root.innerHTML = glHeader(X, t) + '<div class="lay"><aside class="side">' + glSide(X) + '</aside><div class="pmain" id="glpm"></div></div>';
      var el = root.querySelector('#glpm');
      try { ({ overview: glOverview, log: glLog, shooting: glShooting, career: function (e, Y) { T.careerTab(e, { id: Y.id, stops: Y.stops }); } })[tab](el, X); }
      catch (e) { el.innerHTML = UI.empty('This tab failed', esc(e.message)); console.error(e); }
      void gp;
    });
    return function () { alive = false; stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  };
  /* a player on the Desk's G League list but not on the board: name, team and the Career tab only */
  function glMini(X) {
    var row = T.GL[X.id], nm = row ? row[1] : T.pname(X.id);
    X.root.innerHTML = page({ crumbs: [['Players', '#/gl/players'], nm], title: esc(nm), sub: row ? '<span>' + esc(row[2] || '') + '</span>' : '', lead: UI.face({ id: X.id, n: nm }, 104, { league: 'gl' }), tabs: YTABS.filter(function (t) { return t[0] === 'career' || t[0] === 'overview'; }), tab: X.tab === 'career' ? 'career' : 'overview', base: T.purl(X.id) }) + '<div id="glpm"></div>';
    var el = X.root.querySelector('#glpm');
    if (X.tab === 'career') T.careerTab(el, { id: X.id, stops: X.stops });
    else el.innerHTML = UI.empty('No G League games this season', 'He is not on this season\'s G League board yet.');
  }
  function glHeader(X, t) {
    var G = X.G, p = X.p, tot = p.tot || [0], bio = p.bio || {}, gp = par(t), nR = rated(G).length, bits = [];
    if (t) bits.push(tl(t, { px: 22, name: 'full', code: false }));
    if (gp) bits.push('<span class="m">' + pbadge(t).replace('class="pbd"', 'class="pbd ip"') + '</span>');
    var b = [POS5[bio.pos5] || '', bio.age ? 'age ' + T.fx(bio.age, 1) : '', ht(bio.ht), bio.wt ? bio.wt + ' lb' : '', bio.col ? bio.col : bio.ctry && bio.ctry !== 'USA' ? bio.ctry : '', bio.dr ? 'Draft ' + bio.dr[0] + ' #' + bio.dr[2] : 'Undrafted'].filter(Boolean);
    bits.push('<span class="m">' + b.map(function (x) { return esc(x).replace(/ /g, '&nbsp;'); }).join(' · ') + '</span>');
    var nums = [];
    if (tot[0]) {
      nums.push({ v: f1(pg(tot, 'pts')), l: 'pts', tip: tot[0] + ' games, ' + f1(pg(tot, 'min')) + ' minutes a game' }, { v: f1(pg(tot, 'reb')), l: 'reb' }, { v: f1(pg(tot, 'ast')), l: 'ast' });
      if (p.adv && num(p.adv.ts)) nums.push({ v: f1(p.adv.ts) + '%', l: 'TS', tone: tot[C.fga] >= 20 && G.lg.ts ? (p.adv.ts - G.lg.ts >= 3 ? 'up' : p.adv.ts - G.lg.ts <= -3 ? 'dn' : '') : '', tip: 'True shooting; G League average ' + f1(G.lg.ts) + '%' });
    }
    if (p.r) nums.push({ v: T.sg(p.r[2], 1), l: 'G League rating', rank: p.rk || null, of: nR, tone: T.cls(p.r[2], 0.5), href: '#/gl/players', tip: 'G League scale: points per 100 possessions above an average G League player (± ' + f1(p.r[5]) + ', ' + p.r[6] + ' possessions)' + (p.rk ? '; ' + T.ordinal(p.rk) + ' of ' + nR + ' with 400+ possessions' : '; not ranked under 400 possessions') + '. Not comparable with NBA ratings.' });
    var it = function (lab, mk, at, lg) { if (!tot[C[at]]) return { pre: lab, v: D, l: '0 att' }; var v = tot[C[mk]] / tot[C[at]] * 100; return { pre: lab, v: f1(v) + '%', l: f1(tot[C[mk]] / tot[0]) + '-' + f1(tot[C[at]] / tot[0]), tone: lg != null && tot[C[at]] >= 20 ? (v - lg >= 3 ? 'up' : v - lg <= -3 ? 'dn' : '') : '', tip: tot[C[mk]] + ' of ' + tot[C[at]] + (lg != null ? '; G League ' + f1(lg) + '%' : '') }; };
    var lgfg = null; (function () { var m = 0, a = 0; Object.keys(G.teams).forEach(function (k) { m += G.teams[k].tot[2]; a += G.teams[k].tot[3]; }); lgfg = a ? m / a * 100 : null; })();
    var nums2 = tot[0] ? [it('FG', 'fgm', 'fga', lgfg), it('3P', 'tpm', 'tpa', G.lg.fg3), it('FT', 'ftm', 'fta', G.lg.ft)] : null;
    return page({ crumbs: [['Players', '#/gl/players'], p.n], title: esc(p.n), sub: bits.join(''), lead: UI.face({ id: X.id, n: p.n, t: lk(t) || gp }, 104, { league: 'gl', col: gcol(t) }), nums: nums, nums2: nums2, wash: gcol(t) ? null : gp, tc: gcol(t), tabs: YTABS, tab: X.tab, base: T.purl(X.id),
      right: t ? '<a class="tag" href="' + tHref(t, 'roster') + '">' + esc(t.a) + ' roster</a>' : '' });
  }
  function glSide(X) {
    var G = X.G, p = X.p, P = p.pct || {}, A = p.adv || {}, groups = [], h = '', R = rated(G);
    if (p.tot && p.tot[0]) h += '<div class="pst mono sm"><b>' + p.tot[0] + '</b> games · <b>' + p.tot[1] + '</b> starts · <b>' + f1(A.mpg) + '</b> min</div>';
    if (p.r) {
      var ps = function (i) { return pctIn(R.map(function (q) { return q.r[i]; }), p.r[i]); };
      groups.push({ name: 'Rating · ' + SCALE, rows: [{ label: 'Net', value: T.sg(p.r[2], 1), pct: p.rk ? ps(2) : null, tip: 'Percentile among ' + R.length + ' players with 400+ possessions (G League scale)', href: '#/gl/players' }, { label: 'Offense', value: T.sg(p.r[0], 1), pct: p.rk ? ps(0) : null }, { label: 'Defense', value: T.sg(p.r[1], 1), pct: p.rk ? ps(1) : null, tip: 'Positive = better defense' }] });
    }
    MET.forEach(function (g) { groups.push({ name: g[0], rows: g[1].map(function (m) { var v = A[m[0]]; return { label: m[1], value: num(v) ? (/36$/.test(m[0]) ? f1(v) : f1(v) + (/pct|ts|efg|fg3|ft$|usg|tpar/.test(m[0]) ? '%' : '')) : D, pct: num(P[m[0]]) ? P[m[0]] : null, tip: m[2] + (m[3] ? '. Describes his role, not good or bad' : ''), neu: !!m[3] }; }) }); });
    var note = !(P.mpg != null) ? 'Not qualified for percentiles yet (10+ games, 15+ minutes a game).' : 'Percentiles within the G League (10+ games, 15+ minutes a game).';
    return UI.card({ title: 'G League percentiles', meta: UI.asof(G.meta.through, 'thru '), body: h + '<div class="pgrp">' + UI.pctRows(groups) + '</div><p class="note">' + note + '</p>', cls: 'pcard' });
  }
  function glGames(X) {
    var G = X.G; return ((X.S && X.S.gl) || []).map(function (r) { var tsa = 2 * (r[16] + 0.44 * r[20]); return { gid: r[0], date: r[1], o: G.teams[r[2]], ha: r[3], wl: r[4], st: r[5], min: r[6], pts: r[7], reb: r[8], oreb: r[9], ast: r[10], stl: r[11], blk: r[12], tov: r[13], pf: r[14], fgm: r[15], fga: r[16], tpm: r[17], tpa: r[18], ftm: r[19], fta: r[20], pm: r[21], ph: r[22], ts: tsa ? r[7] / tsa * 100 : null }; });
  }
  function glOverview(el, X) {
    var G = X.G, p = X.p, gl = glGames(X), last = gl.slice(-15), avg = p.tot && p.tot[0] ? pg(p.tot, 'pts') : null, R = rated(G);
    var l5 = gl.slice(-5), a5 = l5.length ? l5.reduce(function (s, r) { return s + r.pts; }, 0) / l5.length : null;
    var html = UI.section({ label: 'Recent games <i>· points vs season average</i>', meta: asofG(G, 'thru '), head: l5.length && avg != null ? fit([(Math.abs(a5 - avg) < 1 ? 'Scoring right at his average' : 'Scoring ' + f1(Math.abs(a5 - avg)) + ' points ' + (a5 > avg ? 'above' : 'below') + ' his average') + ' over the last ' + l5.length + ' games (' + f1(a5) + ').']) : 'No G League games this season.', right: gl.length ? '<a class="am mono sm" href="' + T.purl(X.id, 'log') + '">Full game log →</a>' : '', body: gl.length ? '<div id="glrg"></div>' : '' });
    if (p.r) html += UI.section({ label: 'Rating <i>· ' + SCALE + '</i>', meta: UI.asof(G.meta.r_asof, 'as of '), head: p.rk ? fit(['Rates ' + T.sg(p.r[2], 1) + ' on the G League scale, ' + T.ordinal(p.rk) + ' of ' + R.length + ' players with 400+ possessions.']) : 'Rates ' + T.sg(p.r[2], 1) + ' on the G League scale on ' + p.r[6] + ' possessions; ranks start at 400.', right: scaleTag(),
      body: '<div id="glbee"></div>' + UI.inums([{ pre: 'Net', v: T.sg(p.r[2], 1), sub: '± ' + f1(p.r[5]), tone: T.cls(p.r[2], 0.5) }, { pre: 'Off', v: T.sg(p.r[0], 1), sub: '± ' + f1(p.r[3]) }, { pre: 'Def', v: T.sg(p.r[1], 1), sub: '± ' + f1(p.r[4]) }, { v: p.r[6], l: 'possessions' }], { size: 'sm' }) + '<p class="note">Each dot is a G League player with 400+ possessions, on the G League scale. Not comparable with NBA ratings.</p>' });
    var se = G.seasons[X.id] || [];
    if (se.length) html += UI.section({ label: 'G League seasons', meta: asofG(G, 'thru '), head: se.length === 1 ? 'First G League season.' : word(se.length).replace(/^./, function (c) { return c.toUpperCase(); }) + ' G League seasons on record.', right: '<a class="am mono sm" href="' + T.purl(X.id, 'career') + '">Full career →</a>',
      body: UI.table({ rows: se.map(function (s) { return { s: s[0], tm: s[1], gp: s[2], mpg: s[3], ppg: s[4], rpg: s[5], apg: s[6], spg: s[7], bpg: s[8], ts: s[9] }; }), dense: true, cols: [{ k: 's', l: 'Season', cls: 'mono' }, { k: 'tm', l: 'Team', fmt: function (v) { var tid = G.byA[v]; return tid ? tl(G.teams[tid], { px: 18, name: false }) : esc(v); } }, { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 }, { k: 'ppg', l: 'PTS', num: 1, d: 1 }, { k: 'rpg', l: 'REB', num: 1, d: 1 }, { k: 'apg', l: 'AST', num: 1, d: 1 }, { k: 'spg', l: 'STL', num: 1, d: 1 }, { k: 'bpg', l: 'BLK', num: 1, d: 1 }, { k: 'ts', l: 'TS%', num: 1, d: 1 }] }) });
    var mv = G.tx.filter(function (x) { return String(x[3]) === String(X.id); });
    if (mv.length) html += UI.section({ label: 'Moves <i>· since August</i>', meta: UI.asof(mv[0][0], 'latest '), head: mv.length + ' transaction' + (mv.length === 1 ? '' : 's') + ' on file.', body: txList(G, mv) });
    el.innerHTML = html;
    var rg = el.querySelector('#glrg');
    if (rg) X.stops.push(UI.mount(rg, function (w) { return UI.vbars({ values: last.map(function (r) { return r.pts; }), labels: last.map(function (r) { return sd(r.date); }), hrefs: last.map(function (r) { return '#/gl/game/' + r.gid; }), tips: last.map(function (r) { return r.wl + ' ' + (r.ha === 'H' ? 'vs ' : '@ ') + (r.o ? r.o.a : '') + ' · ' + r.pts + ' pts, ' + r.reb + ' reb, ' + r.ast + ' ast in ' + Math.round(r.min) + ' min'; }), ref: avg, refLabel: 'Season average ' + f1(avg), tone: 'ref', fmt: function (v) { return v % 1 ? f1(v) : String(v); }, w: w, h: 190 }); }));
    var bee = el.querySelector('#glbee');
    if (bee) X.stops.push(UI.mount(bee, function (w) { return UI.beeswarm({ values: R.map(function (q) { return { v: q.r[2], id: q.id, label: q.n, href: T.purl(q.id) }; }).concat(p.rk ? [] : [{ v: p.r[2], id: X.id, label: p.n }]), hi: X.id, fmt: function (v) { return T.sg(v, 1); }, w: w, axis: 'Net rating, ' + SCALE }); }));
  }
  function glLog(el, X) {
    var G = X.G, gl = glGames(X);
    if (!gl.length) { el.innerHTML = UI.section({ label: 'Game log', meta: asofG(G), head: 'No G League games this season.', body: UI.empty('', '') }); return; }
    var best = gl.slice().sort(function (a, b) { return b.pts - a.pts; })[0];
    el.innerHTML = UI.section({ label: 'Game log <i>· ' + gl.length + ' games</i>', meta: asofG(G, 'thru '), head: fit(['Season high ' + best.pts + ' points ' + (best.ha === 'H' ? 'against ' : 'at ') + esc(best.o ? best.o.n : '') + ' on ' + esc(T.day(best.date)) + '.']),
      body: UI.table({ rows: gl.slice().reverse(), dense: true, href: function (r) { return '#/gl/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'opp', l: 'Opp', get: function (r) { return r.o ? r.o.a : ''; }, fmt: function (v, r) { return '<span class="ha">' + (r.ha === 'H' ? 'vs' : '@') + '</span>' + tl(r.o, { px: 18, name: false, link: false }); } },
        { k: 'wl', l: 'W/L', fmt: function (v) { return '<span class="' + (v === 'W' ? 'up' : 'dn') + '">' + esc(v) + '</span>'; } },
        { k: 'min', l: 'Min', num: 1, d: 0 }, { k: 'pts', l: 'Pts', num: 1, d: 0, cls: 'b' }, { k: 'reb', l: 'Reb', num: 1, d: 0 }, { k: 'ast', l: 'Ast', num: 1, d: 0 }, { k: 'stl', l: 'Stl', num: 1, d: 0 }, { k: 'blk', l: 'Blk', num: 1, d: 0 }, { k: 'tov', l: 'Tov', num: 1, d: 0 },
        { k: 'fgm', l: 'FG', num: 1, get: function (r) { return r.fga ? r.fgm / r.fga : -1; }, fmt: function (v, r) { return r.fgm + '-' + r.fga; } }, { k: 'tpm', l: '3P', num: 1, fmt: function (v, r) { return r.tpm + '-' + r.tpa; } }, { k: 'ftm', l: 'FT', num: 1, fmt: function (v, r) { return r.ftm + '-' + r.fta; } },
        { k: 'ts', l: 'TS%', num: 1, d: 0 }, { k: 'pm', l: '+/−', num: 1, fmt: function (v) { return '<span class="' + T.cls(v) + '">' + T.sg(v, 0) + '</span>'; } },
        { k: 'ph', l: 'Phase', fmt: function (v) { return '<span class="mu">' + esc(PHS[v] || v) + '</span>'; } }
      ] }) });
  }
  function glShooting(el, X) {
    var G = X.G, p = X.p, sh = (X.S && X.S.sh) || [];
    if (!sh.length) { el.innerHTML = UI.section({ label: 'Shooting', meta: asofG(G), head: 'No shots on record this season.', body: UI.empty('', '') }); return; }
    function draw() {
      var z = p.zone || zoneOf(sh), n = 0; UI.ZONES.forEach(function (k) { n += (z[k[0]] || [0, 0])[1]; });
      var rim = n ? (z.rim || [0, 0])[1] / n * 100 : 0, thr = n ? ((z.c3 || [0, 0])[1] + (z.ab3 || [0, 0])[1]) / n * 100 : 0;
      el.innerHTML = UI.section({ label: 'Shot chart <i>· ' + sh.length + ' shots</i>', meta: asofG(G, 'play-by-play thru '), head: fit(['Takes ' + Math.round(rim) + '% of his shots at the rim and ' + Math.round(thr) + '% from three.']), right: UI.seg('glpmode', ST.pmode, [['dots', 'Shots'], ['hex', 'Hex']]),
        body: '<div class="g2">' + UI.card({ body: UI.court({ shots: sh, mode: ST.pmode, lg: G.lg.zone, r: 18, k: 3 }) + UI.courtLegend(ST.pmode, sh.length) }) + UI.card({ title: 'Shot diet', meta: n + ' FGA', body: UI.diet({ zone: z, lg: G.lg.zone }) }) + '</div><p class="note">Colour = FG% against the G League average in that zone. Shot maps follow the play-by-play.</p>' });
    }
    draw();
    UI.onSeg(el, 'glpmode', function (v) { ST.pmode = v; draw(); });
  }

  /* ================= styles (one scoped block; the player page renders under .v-player) ================= */
  function css() {
    var s = document.getElementById('css-gl') || document.head.appendChild(document.createElement('style'));
    s.id = 'css-gl';
    var V = ':is(.v-gl, .v-player)';
    s.textContent = [
      V + ' .gnl { display: inline-grid; place-items: center; border-radius: 50%; background: var(--pn2); border: 1px solid var(--ln2); font: 600 9px/1 var(--mono); color: var(--mu); font-style: normal; flex: none; box-sizing: border-box; }',
      '.v-gl .ph.wash { position: relative; overflow: hidden; } .v-gl .ph .crumbs, .v-gl .ph .phr, .v-gl .ph .ptabs { position: relative; }',
      '.v-gl .ph .wm { position: absolute; right: -24px; top: -56px; width: 320px; height: 320px; object-fit: contain; opacity: .075; pointer-events: none; }',
      '@media (max-width: 700px) { .v-gl .ph .wm { width: 180px; height: 180px; right: -40px; top: -30px; } }',
      V + ' .gcr { display: inline-grid; place-items: center; background: var(--pn2); font: 700 18px var(--mono); color: var(--mu); letter-spacing: .04em; }',
      V + ' .pbd { display: inline-flex; align-items: center; gap: 5px; font: 600 11px/1 var(--mono); color: var(--tx2); letter-spacing: .03em; }',
      V + ' .pbd:hover { color: var(--amt); } ' + V + ' .pbd .lg { width: 16px; height: 16px; } ' + V + ' .pbd.none { color: var(--dim); }',
      V + ' .sct { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--sky); border: 1px solid color-mix(in srgb, var(--sky) 50%, transparent); border-radius: 2px; padding: 3px 6px 2px; white-space: nowrap; }',
      V + ' .glnote { font: 12px/1.5 var(--mono); color: var(--mu); margin: 0 0 4px; }',
      V + ' .nbt { margin-left: 7px; font: 600 9.5px/1 var(--mono); letter-spacing: .08em; color: var(--amt); border: 1px solid color-mix(in srgb, var(--am) 50%, transparent); border-radius: 2px; padding: 2px 4px 1px; }',
      V + ' .pnm { display: inline-flex; align-items: center; gap: 8px; }',
      V + ' .pnm .s5 { font: 600 9px var(--mono); color: var(--mu); margin-left: 2px; }',
      V + ' .ha { display: inline-block; width: 22px; font: 11px var(--mono); color: var(--mu); }',
      V + ' td .tnm { vertical-align: middle; }',
      /* result cards */
      '.v-gl .ggr { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 12px; }',
      '.v-gl .gcd { --tca: var(--ln2); --tch: var(--ln2); background: var(--pn); border: 1px solid var(--ln); border-radius: 3px; padding: 11px 14px 11px; cursor: pointer; position: relative; overflow: hidden; min-width: 0; }',
      '.v-gl .gcd::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, var(--tca) 0 50%, var(--tch) 50% 100%); opacity: .85; }',
      '.v-gl .gcd:hover { border-color: var(--ln2); background: var(--pn2); }',
      '.v-gl .gch { display: flex; font: 600 var(--t-lab) var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin-bottom: 6px; } .v-gl .gch .r { margin-left: auto; }',
      '.v-gl .gcd .tr { display: flex; align-items: center; gap: 8px; padding: 4px 0; min-width: 0; }',
      '.v-gl .gcd .tr .tnm { min-width: 0; flex: 1; } .v-gl .gcd .tr .tnm span { overflow: hidden; text-overflow: ellipsis; }',
      '.v-gl .gcd .sc { font: 600 21px/1 var(--mono); letter-spacing: -.03em; font-variant-numeric: tabular-nums; }',
      '.v-gl .gcd .tr.lo .sc, .v-gl .gcd .tr.lo .tnm b { color: var(--mu); }',
      '.v-gl .gcd .tp { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--ln); min-width: 0; white-space: nowrap; }',
      '.v-gl .gcd .tp .pl { font-weight: 550; font-size: 12.5px; color: var(--tx); } .v-gl .gcd .tp .s { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; }',
      '.v-gl .gl-lo { margin-top: 4px; }',
      /* upcoming rows + moves */
      '.v-gl .upl { display: grid; }',
      '.v-gl .upr { display: grid; grid-template-columns: 62px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 4px; border-bottom: 1px solid var(--ln); color: inherit; }',
      '.v-gl .upr:hover { background: var(--pn2); } .v-gl .upr .tt { font: 12px var(--mono); color: var(--tx2); }',
      '.v-gl .upr .m { display: flex; align-items: center; gap: 10px; min-width: 0; flex-wrap: wrap; } .v-gl .upr .m i { font: 11px var(--mono); color: var(--mu); font-style: normal; }',
      '.v-gl .upr .phs { font: 10px var(--mono); color: var(--mu); text-transform: uppercase; letter-spacing: .08em; }',
      V + ' .txl { display: grid; }',
      V + ' .tx { display: grid; grid-template-columns: 52px 110px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 6px 2px; border-bottom: 1px solid var(--ln); font-size: 13px; }',
      V + ' .tx .d { font: 11.5px var(--mono); color: var(--mu); } ' + V + ' .tx .k { font: 600 10.5px var(--mono); letter-spacing: .04em; color: var(--tx2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      V + ' .tx .k.cu { color: var(--up); } ' + V + ' .tx .p { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } ' + V + ' .tx .p .pl { color: var(--tx); font-weight: 550; }',
      /* players: controls + leaders */
      '.v-gl .ctl { display: flex; gap: 10px 18px; flex-wrap: wrap; align-items: center; }',
      '.v-gl .sel { display: inline-flex; align-items: center; gap: 8px; font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }',
      '.v-gl .sel select { font: 13px var(--sans); color: var(--tx); background: var(--pn); border: 1px solid var(--ctl); border-radius: 3px; padding: 6px 8px; text-transform: none; letter-spacing: 0; max-width: 240px; }',
      '.v-gl .lbg { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }',
      '@media (max-width: 1280px) { .v-gl .lbg { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
      '.v-gl .lb .ld { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding-bottom: 10px; margin-bottom: 4px; border-bottom: 1px solid var(--ln); cursor: pointer; }',
      '.v-gl .lb .ld .nm { display: grid; min-width: 0; } .v-gl .lb .ld .nm .pl { font-weight: 600; color: var(--tx); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .v-gl .lb .nm small { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.v-gl .lb .ld .v { font: 600 24px/1 var(--mono); letter-spacing: -.03em; }',
      '.v-gl .lb .lr { display: grid; grid-template-columns: 18px minmax(0, 1fr) 54px 46px; align-items: center; gap: 8px; padding: 4px 0; font-size: 12.5px; cursor: pointer; }',
      '.v-gl .lb .lr:hover, .v-gl .lb .ld:hover { background: var(--pn2); }',
      '.v-gl .lb .lr .rk { font: 10.5px var(--mono); color: var(--mu); text-align: right; } .v-gl .lb .lr .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--tx2); }',
      '.v-gl .lb .lr .br { height: 4px; background: var(--track); border-radius: 2px; overflow: hidden; } .v-gl .lb .lr .br i { display: block; height: 100%; background: var(--bar); }',
      '.v-gl .lb .lr .v { font: 12px var(--mono); text-align: right; color: var(--tx2); }',
      /* team page */
      V + ' .ps { font: 600 11px var(--mono); color: var(--tx2); letter-spacing: .02em; }',
      '.v-gl .tpl { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 0 18px; }',
      '.v-gl .tpr { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 2px; border-bottom: 1px solid var(--ln); cursor: pointer; }',
      '.v-gl .tpr:hover { background: var(--pn2); } .v-gl .tpr .nm { display: grid; min-width: 0; } .v-gl .tpr .nm .pl { color: var(--tx); font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.v-gl .tpr .nm small { font: 11px var(--mono); color: var(--mu); } .v-gl .tpr .v { font: 600 15px var(--mono); }',
      /* game hero */
      '.v-gl .gh { --hca: var(--ln2); --hch: var(--ln2); display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 18px; padding: 18px 20px; margin: 4px 0 22px; background: linear-gradient(90deg, color-mix(in srgb, var(--hca) 12%, var(--pn)) 0%, var(--pn) 45% 55%, color-mix(in srgb, var(--hch) 12%, var(--pn)) 100%); border: 1px solid var(--ln); border-radius: 3px; }',
      '.v-gl .gh .sd { display: flex; align-items: center; gap: 14px; color: inherit; min-width: 0; } .v-gl .gh .sd.r { flex-direction: row-reverse; text-align: right; }',
      '.v-gl .gh .who { display: grid; min-width: 0; } .v-gl .gh .cty { font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); } .v-gl .gh .nm { font: 600 20px/1.15 var(--sans); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .v-gl .gh .rec { font: 11px var(--mono); color: var(--mu); }',
      '.v-gl .gh .big { font: 600 44px/1 var(--mono); letter-spacing: -.04em; margin-left: auto; } .v-gl .gh .sd.r .big { margin-left: 0; margin-right: auto; } .v-gl .gh .sd.lo .big, .v-gl .gh .sd.lo .nm { color: var(--mu); }',
      '.v-gl .gh .mid { text-align: center; } .v-gl .gh .st { font: 600 var(--t-lab) var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx2); margin-bottom: 8px; }',
      '.v-gl .lsc { border-collapse: collapse; font: 12px var(--mono); font-variant-numeric: tabular-nums; margin: 0 auto; } .v-gl .lsc th { font: 600 var(--t-lab) var(--mono); color: var(--mu); padding: 2px 7px; } .v-gl .lsc td { padding: 3px 7px; text-align: right; color: var(--tx2); } .v-gl .lsc td:first-child { text-align: left; } .v-gl .lsc td.t { color: var(--tx); font-weight: 600; } .v-gl .lsc td.hiq { color: var(--tx); }',
      '.v-gl .flw svg { display: block; } .v-gl .flw text { font: 10px var(--mono); fill: var(--mu); }',
      '.v-gl .vs { display: grid; gap: 2px; } .v-gl .vsh { display: grid; grid-template-columns: 90px minmax(0, 1fr) 90px; padding-bottom: 6px; } .v-gl .vsh span:last-child { text-align: right; justify-self: end; }',
      '.v-gl .vsr { display: grid; grid-template-columns: 90px minmax(0, 1fr) 90px; align-items: center; gap: 10px; padding: 5px 0; border-bottom: 1px solid var(--ln); }',
      '.v-gl .vsr .v { font: 12.5px var(--mono); color: var(--tx2); display: grid; } .v-gl .vsr .v.r { text-align: right; } .v-gl .vsr .v.b { color: var(--tx); font-weight: 600; } .v-gl .vsr .v small { font-size: 10.5px; color: var(--mu); font-weight: 400; }',
      '.v-gl .vsr .bars { display: flex; align-items: center; gap: 6px; position: relative; height: 18px; } .v-gl .vsr .bars i { height: 6px; border-radius: 1px; display: block; } .v-gl .vsr .bars i.a { background: ' + AC + '; margin-left: auto; } .v-gl .vsr .bars i.h { background: ' + HC + '; margin-right: auto; }',
      '.v-gl .vsr .bars em { font: 600 var(--t-lab) var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); font-style: normal; white-space: nowrap; padding: 0 4px; }',
      '.v-gl .pfs h4 { margin: 10px 0 4px; font-weight: 400; } .v-gl .pfs h4:first-child { margin-top: 0; }',
      '.v-gl .pf { display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: center; gap: 10px; padding: 6px 2px; border-bottom: 1px solid var(--ln); cursor: pointer; } .v-gl .pf:hover { background: var(--pn2); } .v-gl .pf .nm { display: grid; min-width: 0; } .v-gl .pf .nm .pl { color: var(--tx); font-weight: 550; } .v-gl .pf small { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.v-gl .cth { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; } .v-gl .cth .s { font: 11px var(--mono); color: var(--mu); margin-left: auto; }',
      '.v-gl .uph { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; } .v-gl .uph h3 { margin: 0; font: 600 17px var(--sans); } .v-gl .uph a.nm { color: var(--tx); }',
      '@media (max-width: 760px) {',
      '  .v-gl .gh { grid-template-columns: 1fr; gap: 10px; padding: 14px; } .v-gl .gh .sd.r { flex-direction: row; text-align: left; } .v-gl .gh .sd.r .big { margin-left: auto; margin-right: 0; } .v-gl .gh .mid { order: 3; } .v-gl .gh .big { font-size: 34px; }',
      '  .v-gl .lbg { grid-template-columns: 1fr; }',
      '  .v-gl .vsh, .v-gl .vsr { grid-template-columns: 72px minmax(0, 1fr) 72px; }',
      '  ' + V + ' .tx { grid-template-columns: 46px 86px minmax(0, 1fr); } ' + V + ' .tx .t { display: none; }',
      '  .v-gl .upr { grid-template-columns: 54px minmax(0, 1fr); } .v-gl .upr .phs { display: none; }',
      '  .v-gl table.grid :is(th, td):is([data-k="par"], [data-k="home"], [data-k="road"], [data-k="off"], [data-k="def"], [data-k="stl"], [data-k="blk"], [data-k="usg"], [data-k="se"], [data-k="poss"], [data-k="pace"], [data-k="ph"]) { display: none; }',
      '}'
    ].join('\n');
  }
})();
