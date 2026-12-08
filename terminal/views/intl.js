/* International leagues (International in the Terminal - plan, phase 1): one file, one view per league plus the hub.
     #/intl                                   leagues ladder: level vs NBA with intervals (context, never a translation), league cards
     #/<lg>                                   Today: last day's results, next games, rating table top
     #/<lg>/standings                         official table (groups where the league has them) with the team rating and interval
     #/<lg>/teams                             ratings and four factors
     #/<lg>/team/<club>[/roster|/log|/shooting]
     #/<lg>/players                           board: box stats, impact in league (± sd), EuroLeague RAPM
     #/<lg>/games[/YYYY-MM-DD]                scoreboard by date
     #/<lg>/game/<gid>[/box|/shots]           line score, flow, team stats, both boxes, shot chart
   <lg> = el (EuroLeague), ec (EuroCup); phase 2 leagues are a new LG entry plus an export adapter, no new view code.
   Plus T.intlPlayer(root, hpid, tab, ctx): the page of a player whose only page is international (core.js hands it unknown
   HPIDs first; anything else goes on to T.cbbPlayer / not found). A player who already has an NBA, G League or college page
   keeps that one page; his international seasons show in its Career tab (views/career.js).
   Data: stats/intl/ (export_intl.py, stats/intl/SCHEMA.md). Each league's own labelled scale is the main rating; the ladder's
   "level vs NBA" is context only and is never applied to a player or team number. */
(function () {
  'use strict';
  var esc = T.esc, D = T.DASH || '—', MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var C = { gp: 0, gs: 1, min: 2, pts: 3, reb: 4, oreb: 5, dreb: 6, ast: 7, stl: 8, blk: 9, tov: 10, pf: 11, fgm: 12, fga: 13, tpm: 14, tpa: 15, ftm: 16, fta: 17, pm: 18 };
  var HC = 'var(--am)', AC = 'var(--sky)';
  var LG = [{ k: 'el', l: 'EuroLeague' }, { k: 'ec', l: 'EuroCup' }];
  var LGN = {}; LG.forEach(function (x) { LGN[x.k] = x.l; });
  var PH = { RS: 'Regular season', PI: 'Play-in', PO: 'Playoffs', FF: 'Final Four', TS: 'Top 16', T16: 'Top 16', EF: 'Eighthfinals', QF: 'Quarterfinals', SF: 'Semifinals', F: 'Final', FIN: 'Final' };
  var ST = { pteam: '', pmin: '10', gmode: 'dots', plg: {} };

  /* ---------- leagues in the switcher + top nav (core T.LEAGUES; pushed here so a new league is one LG entry) ---------- */
  if (!T.LEAGUES.some(function (x) { return x.k === 'intl'; })) {
    T.LEAGUES.push({ k: 'intl', l: 'International', href: '#/intl', nav: [['intl', 'Leagues', '#/intl']].concat(LG.slice(0, 6).map(function (x) { return [x.k, x.s || x.l, '#/' + x.k]; })) });   // top bar: first six; the hub and switcher list all
    LG.forEach(function (x) {
      T.LEAGUES.push({ k: x.k, l: x.l, href: '#/' + x.k, nav: [[x.k, 'Today', '#/' + x.k], [x.k + '/standings', 'Standings', '#/' + x.k + '/standings'], [x.k + '/teams', 'Teams', '#/' + x.k + '/teams'],
        [x.k + '/players', 'Players', '#/' + x.k + '/players'], [x.k + '/games', 'Games', '#/' + x.k + '/games'], ['intl', 'Leagues', '#/intl']] });
    });
  }

  /* ---------- loaders (lazy, through T.src so the encrypted build decrypts them) ---------- */
  var HUB = null, HUBP = null, LX = {}, LXP = {}, PX = {}, GX = {};
  window.HS_INTLL = function (k, o) { LX[k] = o; };
  window.HS_INTLP = function (k, n, o) { var m = PX[k] = PX[k] || {}; Object.keys(o).forEach(function (id) { m[id] = o[id]; }); };
  window.HS_INTLG = function (k, n, o) { var m = GX[k] = GX[k] || {}; Object.keys(o).forEach(function (id) { m[id] = o[id]; }); };
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function src(p) { return T.src(p, T.rev ? T.rev() : ''); }
  T.statsIntl = function () {
    if (HUB) return Promise.resolve(HUB);
    return HUBP || (HUBP = src('stats/intl/index.js').then(function () { HUBP = null; HUB = window.HS_INTL || null; return HUB; }, function () { HUBP = null; return null; }));
  };
  T.statsIntlL = function (k) {
    if (LX[k] && LX[k]._ok) return Promise.resolve(LX[k]);
    return LXP[k] || (LXP[k] = src('stats/intl/' + k + '/index.js').then(function () { delete LXP[k]; var L = LX[k]; if (L && !L._ok) prep(k, L); return L || null; }, function () { delete LXP[k]; return null; }));
  };
  function chunkOf(key) { var c = String(key).charAt(String(key).length - 2), i = B32.indexOf(c); if (i >= 0) return i; var s = 0; for (var j = 0; j < key.length; j++) s += key.charCodeAt(j); return s % 32; }
  T.statsIntlP = function (k, key) {
    var m = PX[k]; if (m && m[key]) return Promise.resolve(m[key]);
    return src('stats/intl/' + k + '/p/c' + two(chunkOf(key)) + '.js').then(function () { return (PX[k] || {})[key] || null; }, function () { return null; });
  };
  T.statsIntlG = function (k, gid) {
    var m = GX[k]; if (m && m[gid]) return Promise.resolve(m[gid]);
    var n = parseInt(String(gid).split('_').pop(), 10); if (isNaN(n)) return Promise.resolve(null);
    return src('stats/intl/' + k + '/g/c' + two(n % 32) + '.js').then(function () { return (GX[k] || {})[gid] || null; }, function () { return null; });
  };
  function prep(k, L) {   // ids on records, schedule objects, rating ranks
    L._ok = true; L.k = k;
    Object.keys(L.teams).forEach(function (id) { L.teams[id].id = id; L.teams[id].lg = k; });
    /* table rows that link to a club carry its colour (the NBA standings wash: identity cells only) */
    var cs = document.getElementById('css-intl-' + k) || document.head.appendChild(document.createElement('style')); cs.id = 'css-intl-' + k;
    cs.textContent = Object.keys(L.teams).map(function (id) { return '.v-' + k + ' tr[data-href="#/' + k + '/team/' + encodeURIComponent(id) + '"] { --tc: ' + tcol(L.teams[id]) + '; }'; }).join('\n');
    Object.keys(L.players).forEach(function (id) { L.players[id].id = id; });
    L._g = L.sched.map(function (s) { return { gid: s[0], date: s[1], utc: s[2], home: s[3], away: s[4], hs: s[5], as: s[6], final: !!s[7], rnd: s[8], ph: s[9], grp: s[10], neu: !!s[11] }; });
    L._gid = {}; L._g.forEach(function (g) { L._gid[g.gid] = g; });
    L._rated = Object.keys(L.players).map(function (id) { return L.players[id]; }).filter(function (p) { return p.bx && p.rk; });
  }

  LG.forEach(function (x) { T.view(x.k, { title: x.l, league: x.k, nav: function (a) { return navOf(x.k, a); }, render: function (root, args, ctx) { return render(x.k, root, args, ctx); } }); });
  T.view('intl', { title: 'International', league: 'intl', nav: 'intl', render: hub });
  /* scores strip (core.js T.stripSrc): each league's last results day + next slate; the hub shows the EuroLeague */
  function stripOf(k) {
    return T.statsIntlL(k).then(function (L) {
      if (!L) return null;
      var last = lastFinal(L), days = [];
      var gc = function (g, x) { var h = L.teams[g.home], a = L.teams[g.away]; return { href: '#/' + k + '/game/' + g.gid, h: h ? h.code || h.ab : 'TBD', a: a ? a.code || a.ab : 'TBD', hs: x ? null : g.hs, as: x ? null : g.as, x: x, hl: h ? mark(h, 16) : '', al: a ? mark(a, 16) : '' }; };
      var fl = L._g.filter(function (g) { return g.final && g.date === last; });
      if (fl.length) days.push({ k: 'Final', d: last, href: '#/' + k + '/games/' + last, g: fl.map(function (g) { return gc(g); }) });
      var nd = L._g.filter(function (g) { return !g.final && g.date > (last || ''); }).map(function (g) { return g.date; }).sort()[0];
      var ul = nd ? L._g.filter(function (g) { return g.date === nd && !g.final; }).sort(function (a, b) { return String(a.utc || '').localeCompare(String(b.utc || '')); }) : [];
      if (ul.length) days.push({ k: 'Next', d: nd, href: '#/' + k + '/games/' + nd, g: ul.map(function (g) { return gc(g, tip(g.utc) || 'Time TBD'); }) });
      return { label: LGN[k], tip: LGN[k] + ' scores: last results day and next slate', all: '#/' + k + '/games', days: days };
    });
  }
  LG.forEach(function (x) { T.stripSrc[x.k] = function () { return stripOf(x.k); }; });
  T.stripSrc.intl = T.stripSrc.el;
  css();
  function navOf(k, a) { var s = a[0]; return /^(standings|teams|players|games)$/.test(s) ? k + '/' + s : s === 'team' ? k + '/teams' : s === 'game' ? k + '/games' : k; }

  /* ================= helpers ================= */
  function num(v) { return v != null && !isNaN(v) && isFinite(v); }
  function f1(v) { return num(v) ? T.fx(v, 1) : D; }
  function pg(tot, k) { return tot && tot[0] ? tot[C[k]] / tot[0] : null; }
  function sd(iso) { return iso ? +iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1] : D; }
  function tip(utc) { return utc ? T.tipET(utc.length === 16 ? utc + ':00Z' : utc) : ''; }
  function word(n) { return ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fit(list) { for (var i = 0; i < list.length; i++) if (String(list[i]).replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, 'x').length <= 90) return list[i]; return list[list.length - 1]; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function page(k, o) { o.league = k; return T.page(o); }
  /* club colours (round 6): the club's own primary where it is well known (feed has none; crests are not fetched by agents),
     a neutral grey otherwise, so a wash never implies a colour the club does not wear. Black-and-white clubs are grey too. */
  var CLUBC = {
    el: { IST: '#2456b0', MIL: '#e2001a', BES: '#8a8f98', RED: '#d4202c', BAR: '#a50044', MUN: '#dc052d', ULK: '#e8b400', HTA: '#e30613', BAS: '#c8102e', ASV: '#0b8a4b',
      TEL: '#e8b800', OLY: '#e30613', PAN: '#00843d', PAR: '#8a8f98', MAD: '#6a4fb3', PAM: '#f37021', VIR: '#8a8f98', ZAL: '#00703c' },
    ec: { ARI: '#e8c000', BUD: '#1559a5', LJU: '#0f8a4a', JER: '#d71920', PAO: '#8a8f98', ULM: '#f39200', WRO: '#108a4a', BUR: '#1e56a0', CLU: '#8a8f98', VNC: '#8c1d2c' }
  };
  var NEU = '#8a8f98';
  function tcol(t) { if (!t) return 'var(--ln2)'; var m = CLUBC[t.lg || ''] || {}; return m[t.code] || NEU; }
  function mono(t) { var w = String(t.ab || t.n || '?').replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean); return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : (w[0] || '?').slice(0, 2)).toUpperCase(); }
  /* club mark: the feed's crest (hot-linked like the site's NBA headshots: the viewer's browser loads it, no referrer) over a
     monogram on the club's colour, which stays when the image fails */
  function mark(t, px) {
    if (!t) return '<i class="ixm" style="width:' + px + 'px;height:' + px + 'px"></i>';
    return '<i class="ixm" style="width:' + px + 'px;height:' + px + 'px;--c:' + tcol(t) + ';font-size:' + Math.max(8, Math.round(px * .38)) + 'px">' + esc(mono(t)) +
      (t.crest ? '<img src="' + esc(t.crest) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</i>';
  }
  function tHref(k, t, tab) { return '#/' + k + '/team/' + encodeURIComponent(t.id) + (tab ? '/' + tab : ''); }
  function tl(k, t, o) {   // club inline: mark + short name (+ full name), one baseline
    o = o || {}; if (!t) return '<span class="dim">' + D + '</span>';
    var inner = mark(t, o.px || 20) + (o.name === false ? '<b>' + esc(t.ab) + '</b>' : o.name === 'full' && t.ab !== t.n ? '<span class="fnm">' + esc(t.n) + '</span><span class="snm">' + esc(t.ab) + '</span>' : '<span>' + esc(o.name === 'full' ? t.n : t.ab) + '</span>');
    return o.link === false ? '<span class="tnm ixt">' + inner + '</span>' : '<a class="tnm ixt" href="' + tHref(k, t) + '" title="' + esc(t.n) + '">' + inner + '</a>';
  }
  /* one page per person: a player with an NBA / G League page goes there (his international seasons are in its Career tab);
     everyone else by HPID (the router sends an HPID to the intl page, or to his college page) */
  function phref(p, key) { var nb = p && p.nb; if (p && p.op && nb && T.hasPage(nb)) return T.purl(nb); key = key || (p && p.id); return key && /^HP/.test(key) ? T.purl(key) : null; }
  function plink(p, key, name) { var h = phref(p, key); name = name || (p && p.n) || ''; return h ? '<a class="pl" href="' + h + '">' + esc(name) + '</a>' : '<span class="pl">' + esc(name) + '</span>'; }
  function face(name, t, px) { return UI.face({ n: name }, px, { logo: false, round: true }); }   // initials (no headshots outside the NBA)
  function scaleTag(L, what) { return '<span class="sct" data-tip="' + esc(what === 'team' ? L.meta.scale_team + '. Each league has its own scale: not comparable across leagues.' : L.meta.scale_player + ' (box-based). Not comparable across leagues or with NBA ratings.') + '">' + esc(L.meta.l) + ' scale</span>'; }
  function asofL(L, pre) { return UI.asof(L.meta.through, pre == null ? 'thru ' : pre); }
  function rt(t) { return t && t.rt ? t.rt : null; }
  function rtTxt(r) { return r ? T.sg(r[0], 1) + ' <small class="mu">± ' + T.fx(r[1], 1) + '</small>' : D; }
  /* the rating's 90% range on a shared ±rx axis, for table cells (the NBA standings' trend column, one scale per table) */
  function rbar(r, rx) {
    if (!r) return '';
    var P = function (v) { return ((Math.max(-rx, Math.min(rx, v)) + rx) / (2 * rx) * 100).toFixed(1); };
    return '<span class="ixrr"><i class="z"></i><i class="rg ' + (r[0] > 0 ? 'up' : 'dn') + '" style="left:' + P(r[2]) + '%;width:' + (P(r[3]) - P(r[2])).toFixed(1) + '%"></i><i class="d" style="left:' + P(r[0]) + '%"></i></span>';
  }
  function rtTip(L, t) {
    var r = rt(t); if (!r) return '';
    return 'Margin rating ' + T.sg(r[0], 1) + ' points a game vs the average ' + L.meta.l + ' club; 90% range ' + T.sg(r[2], 1) + ' to ' + T.sg(r[3], 1) + '. Prior ' + T.sg(r[4], 1) + ' ± ' + T.fx(r[5], 1) +
      (r[6] === 'c' ? ' (last season ' + T.sg(r[8], 1) + ', carried at ' + L.meta.prior.carry[1] + ')' : ' (new to the league: the league\'s new-club average)') + ', then ' + plural(r[7], 'game') + ' this season.';
  }
  function boxObj(r, tid) { return { key: r[0], name: r[1], st: r[2], min: r[3], pts: r[4], reb: r[5], ast: r[6], stl: r[7], blk: r[8], tov: r[9], fgm: r[10], fga: r[11], tpm: r[12], tpa: r[13], ftm: r[14], fta: r[15], pm: r[16], oreb: r[17], pf: r[18], val: r[19], tid: tid }; }
  function gmsc(r) { return r.pts + 0.4 * r.fgm - 0.7 * r.fga - 0.4 * (r.fta - r.ftm) + 0.5 * r.reb + r.stl + 0.7 * r.ast + 0.7 * r.blk - r.tov; }
  function boxRows(Gm, tid) { var b = Gm && Gm.box && Gm.box[tid]; return b ? b.map(function (r) { var o = boxObj(r, tid); o.gs = gmsc(o); return o; }) : []; }
  function top1(Gm) { if (!Gm || !Gm.box) return null; var all = []; Object.keys(Gm.box).forEach(function (t) { all = all.concat(boxRows(Gm, t)); }); return all.sort(function (a, b) { return b.gs - a.gs; })[0] || null; }
  function line3(r) { return r.pts + ' pts · ' + r.reb + ' reb · ' + r.ast + ' ast'; }
  function lastFinal(L) { return L._g.filter(function (g) { return g.final; }).map(function (g) { return g.date; }).sort().pop() || null; }
  function formOf(k, L, t, n) {
    return (t.log || []).slice(-(n || 10)).map(function (r) { var o = L.teams[r[2]], won = r[4] > r[5]; return { won: won, href: '#/' + k + '/game/' + r[0], tip: (won ? 'W ' : 'L ') + r[4] + '–' + r[5] + (r[3] === 'H' ? ' vs ' : ' @ ') + (o ? o.ab : '?') + ' · ' + T.day(r[1]) }; });
  }
  function phs(ph) { return PH[ph] || ph || ''; }
  function notFound(k, root, what, back) { root.innerHTML = page(k, { crumbs: [[LGN[k], '#/' + k], 'Not found'], title: 'Not found' }) + UI.empty('No ' + LGN[k] + ' ' + what, back); }

  /* ================= router ================= */
  function render(k, root, args, ctx) {
    var a = args || [], stops = [], alive = true;
    root.innerHTML = page(k, { crumbs: [LGN[k]], title: LGN[k], sub: '<span>Loading…</span>' }) + UI.skel(300);
    T.statsIntlL(k).then(function (L) {
      if (!alive || !T.active(root)) return;
      if (!L) { root.innerHTML = page(k, { crumbs: [LGN[k]], title: LGN[k] }) + UI.empty(LGN[k] + ' data is not in this build', 'stats/intl/' + k + '/index.js is missing.'); return; }
      var X = { k: k, L: L, root: root, ctx: ctx, stops: stops, alive: function () { return alive && T.active(root); } };
      try {
        if (!a.length) today(X);
        else if (a[0] === 'standings') standings(X);
        else if (a[0] === 'teams') teams(X);
        else if (a[0] === 'team') team(X, a[1], a[2]);
        else if (a[0] === 'players') players(X);
        else if (a[0] === 'games') gamesPage(X, a[1]);
        else if (a[0] === 'game') game(X, a[1], a[2]);
        else notFound(k, root, 'page here', 'Try <a class="am" href="#/' + k + '">' + esc(LGN[k]) + ' Today</a>.');
      } catch (e) { root.innerHTML = UI.empty('This page failed', esc(e.message)); console.error(e); }
    });
    return function () { alive = false; stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  }

  /* ================= hub: leagues ladder ================= */
  function etDay(iso) { var d = new Date(iso || ''); if (isNaN(d)) return String(iso || '').slice(0, 10); try { return d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); } catch (e) { return String(iso).slice(0, 10); } }   // round 7c: build stamps are UTC; pages speak Eastern
  function hub(root, args, ctx) {
    var alive = true;
    root.innerHTML = page('intl', { crumbs: ['International'], title: 'International', sub: '<span>Loading…</span>' }) + UI.skel(300);
    Promise.all([T.statsIntl(), T.glLive && T.glLive() ? T.statsGL().catch(function () { return null; }) : null]).then(function (R2) {
      var H = R2[0], GL = R2[1];
      if (!alive || !T.active(root)) return;
      if (!H) { root.innerHTML = page('intl', { crumbs: ['International'], title: 'International' }) + UI.empty('International data is not in this build', 'stats/intl/index.js is missing.'); return; }
      var on = LG.filter(function (x) { return H.lg[x.k]; });
      var cards = '<div class="ixlg">' + on.map(function (x) {
        var s = H.lg[x.k];
        return '<a class="ixc" href="#/' + x.k + '"><span class="hd"><span class="h">' + esc(s.l) + '</span><span class="s">' + esc(s.season) + '</span></span>' +
          '<span class="bar"><i style="width:' + (s.listed ? Math.round(s.games / s.listed * 100) : 0) + '%"></i></span>' +
          UI.inums([{ v: s.games, l: 'of ' + s.listed + ' played' }, { v: s.clubs, l: 'clubs' }, { v: T.fx(s.ppg, 1), l: 'pts', tip: 'Points per team per game' }, { v: T.fx(s.pace, 1), l: 'pace', tip: 'Possessions per 40 minutes' }, { v: T.sg(s.hca, 1), l: 'home', tip: 'Home edge, points (3-season prior)' }], { size: 'sm' }) +
          '<span class="s">box scores thru ' + esc(T.day(s.through)) + ' · open ›</span></a>';
      }).join('') + '</div>';
      var rows = H.ladder.map(function (r) { return { code: r[0], l: r[1], v: r[2], sd: r[3], lo: num(r[2]) ? r[2] - 1.645 * r[3] : null, hi: num(r[2]) ? r[2] + 1.645 * r[3] : null, src: r[4], rapm: r[5], tier: r[6], on: r[7], season: r[8], games: r[9], clubs: r[10], home: r[11], ppg: r[12], last: r[13] }; });
      var ref = rows.filter(function (r) { return r.code === 'NBA'; })[0];
      if (GL && GL.meta) rows.forEach(function (r) {   // round 7c: the G League row from the current G League export, not the ladder pull
        if (r.code !== 'GLEAGUE') return;
        var gs = (GL.sched || GL.games || []), fin = [];
        if (Array.isArray(gs)) gs.forEach(function (g) { var d = g && (g.date || g[1]), f = g && (g.final || g.st === 3 || g[7] === 3); if (d && f) fin.push(d); });
        r.last = fin.length ? fin.sort().pop() : GL.meta.through || r.last; if (num(GL.meta.games)) r.games = GL.meta.games;
      });
      rows.sort(function (a, b) { return (a.code === 'NBA' ? -1 : b.code === 'NBA' ? 1 : 0) || (a.on ? 0 : 1) - (b.on ? 0 : 1) || (a.l < b.l ? -1 : 1); });   // order: NBA reference, leagues on the site, then by name (no sort on the ladder column)
      var lo = -12, hi = 1.5;
      var whisk = function (r) {
        if (!num(r.v)) return '';
        var X = function (v) { return ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * 100).toFixed(1); };
        return '<svg class="ixw" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><line x1="' + X(0) + '" x2="' + X(0) + '" y1="0" y2="10" class="z"/><line x1="' + X(r.lo) + '" x2="' + X(r.hi) + '" y1="5" y2="5" class="r"/><circle cx="' + X(r.v) + '" cy="5" r="2.6" class="d"/></svg>';
      };
      var body = UI.table({ rows: rows, dense: true, href: function (r) { return r.on ? '#/' + r.on : null; }, cols: [
        { k: 'l', l: 'League', st: 1, fmt: function (v, r) { return r.on ? '<a class="b" href="#/' + r.on + '">' + esc(v) + '</a>' : esc(v); } },
        { k: 'tier', l: 'Data', num: 1, fmt: function (v, r) { return r.code === 'NBA' ? '<span class="mu">ref</span>' : v ? '<span data-tip="' + esc(v === 1 ? 'Tier 1: play-by-play and shots' : v === 2 ? 'Tier 2: box scores' : 'Tier 3: results or season totals') + '">T' + v + '</span>' : D; }, tip: 'Data tier: 1 play-by-play and shots, 2 box scores, 3 results only' },
        { k: 'v', l: 'Level vs NBA', num: 1, g: 'Context only, not a rating', fmt: function (v) { return num(v) ? T.sg(v, 1) : D; }, tip: 'Net points per 100 possessions of an average player in this league, average NBA player = 0 (consensus of RAPM league gaps and a box-based map)' },
        { k: 'range', l: '90% range', g: 'Context only, not a rating', nosort: 1, fmt: function (v, r) { return num(r.v) ? '<span class="mono">' + T.fx(r.lo, 1) + ' to ' + T.fx(r.hi, 1) + '</span>' : D; } },
        { k: 'wh', l: '', g: 'Context only, not a rating', nosort: 1, w: '130px', fmt: function (v, r) { return whisk(r); } },
        { k: 'src', l: 'Src', num: 1, d: 0, tip: 'Independent estimates behind the consensus (1 = one source only, wider interval)' },
        { k: 'games', l: 'Games', num: 1, d: 0, fmt: function (v, r) { return r.code === 'NBA' || !v ? D : String(v); }, g: 'Latest season on file', tip: 'Games on file in the latest season (partial for 2026-27)', ctip: function (v, r) { return r.season ? r.season : ''; } },
        { k: 'clubs', l: 'Clubs', num: 1, d: 0, g: 'Latest season on file' },
        { k: 'home', l: 'Home', num: 1, g: 'Latest season on file', fmt: function (v) { return num(v) ? T.sg(v, 1) : D; }, tip: 'Average home margin, points' },
        { k: 'ppg', l: 'Pts', num: 1, d: 1, g: 'Latest season on file', tip: 'Points per team per game' },
        { k: 'last', l: 'Last game', g: 'Latest season on file', fmt: function (v) { return v ? '<span class="mono">' + esc(T.day(v)) + '</span>' : D; } }
      ] });
      var el = H.ladder.filter(function (r) { return r[0] === 'EUROLEAGUE'; })[0], ec = H.ladder.filter(function (r) { return r[0] === 'EUROCUP'; })[0];
      root.innerHTML = page('intl', { crumbs: ['International'], title: 'International', sub: '<span>' + plural(on.length, 'league') + ' with pages · ' + esc(H.meta.season) + '</span><span class="m">each league on its own scale</span>' }) +
        UI.section({ label: 'Leagues <i>· pages</i>', meta: UI.asof(etDay(H.meta.built), 'built '), head: 'EuroLeague and EuroCup have full pages; ACB, LNB, BBL and B.League come next.', body: cards }) +
        UI.section({ label: 'League ladder <i>· level vs NBA</i>', meta: UI.asof(H.meta.ladder_asof, 'as of '), head: el && ec ? fit(['An average EuroLeague player sits ' + T.fx(Math.abs(el[2]), 1) + ' per 100 below the NBA; EuroCup ' + T.fx(Math.abs(ec[2]), 1) + '.']) : 'League level against the NBA, with intervals.',
          right: '<span class="sct" data-tip="Context for reading each league\'s own ratings. It is never applied to a player or team number on these pages.">Context, not a rating</span>',
          body: body + '<p class="note">' + esc(H.meta.ladder_scale) + '. The interval is 1.645 × the consensus sd (sources plus their spread). Each league page keeps its own scale: a +5 club in the EuroCup is not a +5 club in the EuroLeague, and this column is not used to convert one into the other. Click a header to sort.</p>' });
      void ref; void ctx;
    });
    return function () { alive = false; };
  }

  /* ================= Today (round 6: the NBA Today's order and parts: league strip, next games, results) ================= */
  function today(X) {
    var k = X.k, L = X.L, lf = lastFinal(L), day = lf;
    var fl = L._g.filter(function (g) { return g.final && g.date === day; });
    var nd = L._g.filter(function (g) { return !g.final && g.date > (lf || ''); }).map(function (g) { return g.date; }).sort()[0], ul = L._g.filter(function (g) { return g.date === nd && !g.final; });
    var nPl = L._g.filter(function (g) { return g.final; }).length;
    var ts = Object.keys(L.teams).map(function (id) { return L.teams[id]; }).filter(function (t) { return t.rt; }).sort(function (a, b) { return b.rt[0] - a.rt[0]; });
    var sub = '<span>' + esc(L.meta.season) + ' · ' + nPl + ' of ' + L.meta.listed + ' games played</span><span class="m">box scores thru ' + esc(T.day(L.meta.through)) + '</span>';
    var lhead = ts.length > 1 ? fit(['<b>' + esc(ts[0].n) + '</b> rate best at ' + T.sg(ts[0].rt[0], 1) + ' a game, ' + T.fx(ts[0].rt[0] - ts[1].rt[0], 1) + ' clear of <b>' + esc(ts[1].n) + '</b>.', '<b>' + esc(ts[0].ab) + '</b> rate best at ' + T.sg(ts[0].rt[0], 1) + ' a game.']) : '';
    X.root.innerHTML = page(k, { crumbs: ['Today'], title: esc(L.meta.l), sub: sub }) +
      UI.section({ label: 'League <i>· margin rating, every club</i>', meta: asofL(L) + ' · <a class="am" href="#/' + k + '/teams">all clubs ›</a>', head: lhead, right: scaleTag(L, 'team'), body: '<div class="ixlad" id="ixlad"></div>' }) +
      UI.section({ label: 'Next up <i>· ' + esc(nd ? T.day(nd) : '') + '</i>', meta: UI.asof(L.meta.feed.slice(0, 10), 'schedule as of ') + ' · ratings on the ' + esc(L.meta.l) + ' scale',
        head: ul.length ? fit([cap(word(ul.length)) + ' game' + (ul.length === 1 ? '' : 's') + ' on ' + esc(T.day(nd)) + ', first tip at ' + esc(tip(ul.map(function (g) { return g.utc; }).sort()[0])) + ' ET.']) : 'No games scheduled.',
        right: nd ? '<a class="tag" href="#/' + k + '/games/' + nd + '">' + esc(T.day(nd)) + ' ›</a>' : '', body: ul.length ? '<div class="ixgs">' + ul.slice().sort(function (a, b) { return a.utc < b.utc ? -1 : 1; }).map(function (g) { return upCard(X, g); }).join('') + '</div>' : '' }) +
      '<div id="ixres">' + UI.skel(200) + '</div>';
    var lad = X.root.querySelector('#ixlad');
    if (lad && ts.length) X.stops.push(UI.mount(lad, function (w) { return ladder(X, ts, w); }));
    Promise.all(fl.map(function (g) { return T.statsIntlG(k, g.gid); })).then(function (Gs) {
      if (!X.alive()) return;
      var tops = Gs.map(top1), best = tops.filter(Boolean).sort(function (a, b) { return b.gs - a.gs; })[0], el = X.root.querySelector('#ixres'); if (!el) return;
      el.innerHTML = UI.section({ label: 'Latest results <i>· ' + esc(day ? T.day(day) : '') + '</i>', meta: asofL(L, 'box scores thru '), head: best ? fit(['<b>' + esc(best.name) + '</b> had the best line: ' + line3(best) + ' for ' + esc(L.teams[best.tid] ? L.teams[best.tid].ab : '') + '.', '<b>' + esc(best.name) + '</b> had the best line: ' + best.pts + ' points.']) : fl.length ? cap(word(fl.length)) + ' finals; box scores not in yet.' : 'No games yet this season.',
        right: day ? '<a class="tag" href="#/' + k + '/games/' + day + '">Scoreboard ›</a>' : '', body: fl.length ? '<div class="ixgs">' + fl.map(function (g, i) { return card(X, g, Gs[i], tops[i]); }).join('') + '</div>' : UI.empty('', 'No finals yet.') });
    });
  }
  /* every club on one rating axis (the NBA Today league strip): marks sit in lanes above and below the band, a stem marks
     the exact value; one hover tip per club with its 90% range */
  function ladder(X, ts, W) {
    var L = X.L, sz = W < 560 ? 22 : 26, ml = 6, mr = 6, xr = Math.max(4, Math.ceil(Math.max.apply(null, ts.map(function (t) { return Math.abs(t.rt[0]); })) + 0.6));
    var Xp = function (v) { return ml + (v + xr) / (2 * xr) * (W - ml - mr); }, gap = sz + 3, lanes = [], NL = 6, put = [];
    for (var i = 0; i < NL; i++) lanes.push(-1e9);
    ts.slice().sort(function (a, b) { return a.rt[0] - b.rt[0]; }).forEach(function (t) {
      var x = Xp(t.rt[0]), best = -1;
      for (var j = 0; j < NL; j++) if (x - lanes[j] >= gap) { best = j; break; }
      if (best < 0) { best = 0; for (var q = 1; q < NL; q++) if (lanes[q] < lanes[best]) best = q; }
      lanes[best] = x; put.push({ t: t, x: x, lane: best });
    });
    var used = Math.max.apply(null, put.map(function (p) { return p.lane; })) + 1, up = Math.ceil(used / 2), dn = Math.floor(used / 2);
    var band = 14, top = up * (sz + 8) + 4, H = top + band + dn * (sz + 8) + 4, mid = top + band / 2;
    var yOf = function (lane) { var lv = Math.floor(lane / 2) + 1; return lane % 2 === 0 ? top - lv * (sz + 8) + 4 : top + band + (lv - 1) * (sz + 8) + 4; };
    var s = '<div class="ixl" style="height:' + H + 'px"><div class="bd" style="top:' + top + 'px;height:' + band + 'px;left:' + ml + 'px;right:' + mr + 'px"></div>';
    UI.ticks(-xr, xr, Math.max(4, Math.min(12, Math.round(W / 110)))).forEach(function (v) {
      s += '<span class="tk' + (v === 0 ? ' z' : '') + '" style="left:' + Xp(v).toFixed(1) + 'px;top:' + top + 'px;height:' + band + 'px">' + (v === 0 ? 'avg' : T.sg(v, 0)) + '</span>';
    });
    put.forEach(function (p) {
      var y = yOf(p.lane), above = p.lane % 2 === 0, y0 = above ? y + sz : mid, y1 = above ? mid : y;
      s += '<i class="st" style="left:' + p.x.toFixed(1) + 'px;top:' + Math.min(y0, y1).toFixed(0) + 'px;height:' + Math.abs(y1 - y0).toFixed(0) + 'px;--tc:' + tcol(p.t) + '"></i>' +
        '<a class="mk" href="' + tHref(X.k, p.t) + '" style="left:' + (p.x - sz / 2).toFixed(1) + 'px;top:' + y + 'px" data-tip="' + esc(p.t.n + ': ' + T.sg(p.t.rt[0], 1) + ' (90% ' + T.sg(p.t.rt[2], 1) + ' to ' + T.sg(p.t.rt[3], 1) + ') · ' + p.t.w + '-' + p.t.l) + '" aria-label="' + esc(p.t.n + ' ' + T.sg(p.t.rt[0], 1)) + '">' + mark(p.t, sz) + '</a>';
    });
    return s + '</div>';
  }
  function recOf(t) { var s = t && t.st || {}; return t ? (s.w != null ? s.w : t.w) + '–' + (s.l != null ? s.l : t.l) : ''; }
  /* game cards: the NBA card (header line, one washed row per club with mark, name, record and a right-hand number) */
  function tmRow(X, t, right, cls) {
    return '<div class="tmr' + (cls ? ' ' + cls : '') + '" style="--tc:' + tcol(t) + '">' + mark(t, 28) + '<span class="nm">' + esc(t ? t.ab : 'TBD') + '</span><span class="rec">' + recOf(t) + '</span>' + right + '</div>';
  }
  function upCard(X, g) {
    var L = X.L, h = L.teams[g.home], a = L.teams[g.away], ra = rt(a), rh = rt(h), fav = ra && rh ? (rh[0] >= ra[0] ? 'h' : 'a') : '';
    var rv = function (t, r, on) { return '<span class="pc' + (on ? ' fav' : '') + '"' + (r ? ' data-tip="' + esc(rtTip(L, t)) + '"' : '') + '>' + (r ? T.sg(r[0], 1) : D) + '</span>'; };
    return '<div class="ixgc" data-href="#/' + X.k + '/game/' + g.gid + '"><div class="gch"><span>' + esc(tip(g.utc)) + ' ET</span><span class="sp1"></span><span>' + esc(g.rnd ? 'Round ' + g.rnd : phs(g.ph)) + '</span></div>' +
      tmRow(X, a, rv(a, ra, fav === 'a')) + tmRow(X, h, rv(h, rh, fav === 'h')) + (g.neu ? '<div class="ln"><span>Neutral site</span></div>' : '') + '</div>';
  }
  function mini(fl) {   // home-margin sparkline for a final's card (amber = home lead, sky = away lead, as on the game page)
    if (!fl || fl.length < 2) return '';
    var end = Math.max(2400, fl[fl.length - 1][0]), mx = 6; fl.forEach(function (f) { mx = Math.max(mx, Math.abs(f[1])); });
    var Xs = function (t) { return (t / end * 100).toFixed(2); }, Ys = function (m) { return (12 - m / mx * 11).toFixed(2); }, pos = 'M0 12', neg = 'M0 12', prev = 0;
    fl.forEach(function (f) { pos += 'L' + Xs(f[0]) + ' ' + Ys(Math.max(prev, 0)) + 'L' + Xs(f[0]) + ' ' + Ys(Math.max(f[1], 0)); neg += 'L' + Xs(f[0]) + ' ' + Ys(Math.min(prev, 0)) + 'L' + Xs(f[0]) + ' ' + Ys(Math.min(f[1], 0)); prev = f[1]; });
    pos += 'L100 ' + Ys(Math.max(prev, 0)) + 'L100 12Z'; neg += 'L100 ' + Ys(Math.min(prev, 0)) + 'L100 12Z';
    return '<svg class="flow" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="' + pos + '" fill="' + HC + '" fill-opacity=".55"/><path d="' + neg + '" fill="' + AC + '" fill-opacity=".55"/><line x1="0" x2="100" y1="12" y2="12" stroke="var(--ln2)" vector-effect="non-scaling-stroke"/></svg>';
  }
  function card(X, g, Gm, top) {
    var L = X.L, h = L.teams[g.home], a = L.teams[g.away], hw = g.hs > g.as;
    var ot = Gm && Gm.q && Gm.q[0] && Gm.q[0].length > 4 ? ' · OT' : '';
    var sc = function (v) { return '<span class="sc">' + (v == null ? '' : v) + '</span>'; };
    return '<div class="ixgc fin" data-href="#/' + X.k + '/game/' + g.gid + '"><div class="gch"><span class="ft">Final' + ot + '</span><span class="sp1"></span><span>' + esc(g.rnd ? 'Round ' + g.rnd : phs(g.ph)) + '</span></div>' +
      tmRow(X, a, sc(g.as), hw ? 'lo' : 'w') + tmRow(X, h, sc(g.hs), hw ? 'w' : 'lo') + (Gm ? mini(Gm.flow) : '') +
      '<div class="tp">' + (top ? face(top.name, L.teams[top.tid], 22) + plink(L.players[top.key], top.key, top.name) + '<span class="s">' + line3(top) + '</span>' : '<span class="s">Box score not in yet</span>') + '</div></div>';
  }

  /* ================= Standings ================= */
  function standings(X) {
    var k = X.k, L = X.L, ts = Object.keys(L.teams).map(function (id) { return L.teams[id]; }), nT = ts.length;
    var RX = Math.max(4, Math.ceil(Math.max.apply(null, ts.map(function (t) { return t.rt ? Math.max(Math.abs(t.rt[2]), Math.abs(t.rt[3])) : 0; }))));
    var groups = {}; ts.forEach(function (t) { var gname = t.st && t.st.grp || 'Regular Season'; (groups[gname] = groups[gname] || []).push(t); });
    var names = Object.keys(groups).sort();
    var body = names.map(function (gname) {
      var rows = groups[gname].map(function (t) { var s = t.st || {}, r = t.rt; return { t: t, pos: s.pos || 99, w: s.w != null ? s.w : t.w, l: s.l != null ? s.l : t.l, pct: (s.w + s.l) ? s.w / (s.w + s.l) : null, r: r ? r[0] : null, rse: r ? r[1] : null, net: t.adv ? t.adv.net : null, off: t.adv ? t.adv.ortg : null, def: t.adv ? t.adv.drtg : null, f5: s.f5 || '', home: s.home, road: s.road, pd: s.pd != null ? +s.pd : null }; })
        .sort(function (a, b) { return a.pos - b.pos; });
      var a = rows[0], best = rows.slice().sort(function (x, y) { return y.r - x.r; })[0];
      var head = a ? fit(['<b>' + esc(a.t.n) + '</b> lead at ' + a.w + '-' + a.l + (best && best !== a ? '; <b>' + esc(best.t.n) + '</b> rate best, ' + T.sg(best.r, 1) + '.' : ', and rate best too (' + T.sg(a.r, 1) + ').'), '<b>' + esc(a.t.ab) + '</b> lead at ' + a.w + '-' + a.l + '.']) : '';
      return UI.section({ label: esc(names.length > 1 ? gname : 'Table') + ' <i>· ' + esc(L.meta.season) + '</i>', meta: UI.asof(L.meta.through, 'official table, round ' + (L.meta.st_round || '?') + ' · thru '), head: head, right: scaleTag(L, 'team'),
        body: UI.table({ rows: rows, dense: true, href: function (r) { return tHref(k, r.t); }, cols: [
          { k: 'pos', l: '#', num: 1, cls: 'tc', w: '38px', tip: 'Official position', fmt: function (v) { return '<span class="sd">' + (v === 99 ? D : v) + '</span>'; } },
          { k: 'tn', l: 'Club', st: 1, cls: 'tc', get: function (r) { return r.t.n; }, fmt: function (v, r) { return tl(k, r.t, { px: 22, name: 'full', link: false }); } },
          { k: 'pct', l: 'W-L', num: 1, cls: 'tcf', tip: 'Record (hover for home, road and win %)', fmt: function (v, r) { return '<b data-tip="' + esc('Home ' + (r.home || D) + ' · road ' + (r.road || D) + (num(v) ? ' · ' + v.toFixed(3).replace(/^0/, '') : '')) + '">' + r.w + '-' + r.l + '</b>'; } },
          { k: 'f5', l: 'Last 5', nosort: 1, fmt: function (v, r) { var f = formOf(k, L, r.t, 5); return f.length ? UI.form(f, { small: true }) : v ? UI.form(v, { small: true }) : D; }, tip: 'Last five games, oldest first' },
          { k: 'r', l: 'Rating', num: 1, g: 'Margin rating', fmt: function (v, r) { return num(v) ? '<b>' + T.sg(v, 1) + '</b>' + T.rk(r.t.rrk, nT) : D; }, heat: { mid: 0 }, ctip: function (v, r) { return rtTip(L, r.t); }, tip: L.meta.scale_team + ' (rank among ' + nT + ' clubs); hover a cell for its 90% range' },
          { k: 'rng', l: '90% range', nosort: 1, g: 'Margin rating', w: '150px', fmt: function (v, r) { return rbar(r.t.rt, RX); }, tip: 'The rating with its 90% range, every row on the same scale (tick = league average)' },
          { k: 'pd', l: 'Diff', num: 1, fmt: function (v) { return num(v) ? '<span class="' + T.cls(v, 0.5) + '">' + T.sg(v, 0) + '</span>' : D; }, tip: 'Point differential' },
          { k: 'net', l: 'Net', num: 1, g: 'Per 100 possessions', fmt: function (v) { return num(v) ? '<span class="' + T.cls(v, 0.05) + '">' + T.sg(v, 1) + '</span>' : D; }, tip: 'Points per 100 possessions minus points allowed, from the box scores' },
          { k: 'off', l: 'Off', num: 1, d: 1, g: 'Per 100 possessions' }, { k: 'def', l: 'Def', num: 1, d: 1, g: 'Per 100 possessions', tip: 'Lower is better' },
          { k: 'home', l: 'Home', fmt: function (v) { return esc(v || D); }, cls: 'n mono mu' }, { k: 'road', l: 'Road', fmt: function (v) { return esc(v || D); }, cls: 'n mono mu' }
        ] }) });
    }).join('');
    X.root.innerHTML = page(k, { crumbs: ['Standings'], title: 'Standings', sub: '<span>' + esc(L.meta.l) + ' · ' + esc(L.meta.season) + '</span><span class="m">official table</span>' }) + body +
      '<p class="note">Rating: ' + esc(L.meta.scale_team) + '. Every club starts from a heavy prior (last season\'s rating carried at ' + L.meta.prior.carry[1] + ', or the league\'s new-club average ' + T.sg(L.meta.prior.new[0], 1) + ' ± ' + T.fx(L.meta.prior.new[1], 1) + '), and this season\'s margins pull it from there; the ± is wide early and narrows with games.</p>';
  }

  /* ================= Teams ================= */
  function teams(X) {
    var k = X.k, L = X.L, ts = Object.keys(L.teams).map(function (id) { return L.teams[id]; }), n = ts.length;
    var rows = ts.map(function (t) { var r = { t: t, w: t.w, l: t.l, r: t.rt[0], se: t.rt[1], lo: t.rt[2], hi: t.rt[3], pri: t.rt[4], gp: t.rt[7] }; Object.keys(t.adv || {}).forEach(function (a) { r[a] = t.adv[a]; }); return r; });
    var best = rows.slice().sort(function (a, b) { return b.r - a.r; })[0], fast = rows.slice().sort(function (a, b) { return (b.pace || 0) - (a.pace || 0); })[0];
    var rk = function (a) { return function (v, r) { return r.t.rank && r.t.rank[a] ? T.ordinal(r.t.rank[a]) + ' of ' + n : ''; }; };
    var fc = function (a, l, g, inv, tp) { return { k: a, l: l, num: 1, d: 1, g: g, heat: inv ? { inv: true } : 'auto', ctip: rk(a), tip: tp }; };
    X.root.innerHTML = page(k, { crumbs: ['Teams'], title: 'Teams', sub: '<span>' + n + ' clubs · ' + esc(L.meta.season) + '</span><span class="m">' + esc(L.meta.l) + ' scale</span>' }) +
      UI.section({ label: 'Ratings and four factors', meta: asofL(L), head: fit(['<b>' + esc(best.t.n) + '</b> rate best, ' + T.sg(best.r, 1) + ' a game; <b>' + esc(fast.t.n) + '</b> play fastest.', '<b>' + esc(best.t.ab) + '</b> rate best, ' + T.sg(best.r, 1) + '.']), right: scaleTag(L, 'team'),
        body: UI.table({ rows: rows, sort: 'r', dense: true, href: function (r) { return tHref(k, r.t); }, cols: [
          { k: 'tn', l: 'Club', st: 1, cls: 'tc', get: function (r) { return r.t.n; }, fmt: function (v, r) { return tl(k, r.t, { px: 22, name: 'full', link: false }); } },
          { k: 'w', l: 'W-L', num: 1, cls: 'tcf', get: function (r) { return r.w + r.l ? r.w / (r.w + r.l) : 0; }, fmt: function (v, r) { return '<b>' + r.w + '-' + r.l + '</b>'; } },
          { k: 'r', l: 'Rating', num: 1, g: 'Margin rating', fmt: function (v, r) { return '<b>' + T.sg(v, 1) + '</b>' + T.rk(r.t.rrk, n); }, heat: { mid: 0 }, ctip: function (v, r) { return rtTip(L, r.t); }, tip: L.meta.scale_team + ' (rank)' },
          { k: 'se', l: '±', num: 1, d: 1, g: 'Margin rating', tip: 'One sd of the rating: wide early, narrows with games' },
          { k: 'lo', l: '90% range', g: 'Margin rating', num: 1, fmt: function (v, r) { return '<span class="mono mu">' + T.sg(r.lo, 1) + ' to ' + T.sg(r.hi, 1) + '</span>'; } },
          { k: 'pri', l: 'Prior', num: 1, g: 'Margin rating', fmt: function (v, r) { return '<span class="mu" data-tip="' + esc(r.t.rt[6] === 'c' ? 'From last season\'s ' + T.sg(r.t.rt[8], 1) : 'New to the league: league new-club average') + '">' + T.sg(v, 1) + (r.t.rt[6] === 'n' ? '*' : '') + '</span>'; }, tip: 'Where the rating started this season (* = new to the league)' },
          { k: 'net', l: 'Net', num: 1, g: 'Per 100', fmt: function (v) { return T.sg(v, 1); }, ctip: rk('net') }, fc('ortg', 'Off', 'Per 100'), fc('drtg', 'Def', 'Per 100', true, 'Lower is better'), { k: 'pace', l: 'Pace', num: 1, d: 1, g: 'Per 100', ctip: rk('pace'), tip: 'Possessions per 40 minutes' },
          fc('efg', 'eFG%', 'Offense'), fc('tov_pct', 'TOV%', 'Offense', true), fc('orb_pct', 'ORB%', 'Offense'), fc('ftr', 'FTr', 'Offense'),
          fc('oefg', 'eFG%', 'Defense', true, 'Opponent eFG%'), fc('otov_pct', 'TOV%', 'Defense', false, 'Opponent turnover %'), fc('oorb_pct', 'ORB%', 'Defense', true), fc('oftr', 'FTr', 'Defense', true),
          fc('fg3', '3P%', 'Shooting'), { k: 'tpar', l: '3PA rate', num: 1, d: 1, g: 'Shooting', ctip: rk('tpar') }
        ] }) + '<p class="note">Rating: ' + esc(L.meta.scale_team) + ', prior plus this season\'s margins (home edge ' + T.sg(L.meta.prior.hca, 1) + ', game sd ' + T.fx(L.meta.sigma, 1) + '). Net, Off, Def and the four factors come from the box scores, per 100 possessions.</p>' });
  }

  /* ================= Team ================= */
  var TTABS = [['overview', 'Overview'], ['roster', 'Roster'], ['log', 'Game log'], ['shooting', 'Shooting']];
  function team(X, id, tabArg) {
    var k = X.k, L = X.L, t = L.teams[decodeURIComponent(id || '')];
    if (!t) { X.root.innerHTML = page(k, { crumbs: [['Teams', '#/' + k + '/teams'], 'Not found'], title: 'Club not found' }) + UI.empty('No ' + esc(L.meta.l) + ' club here', 'See <a class="am" href="#/' + k + '/teams">all clubs</a>.'); return; }
    var tab = T.tab(tabArg, TTABS), r = t.rt, a = t.adv || {}, n = Object.keys(L.teams).length, rk = t.rank || {}, s = t.st || {};
    X.ctx.title(t.n);
    var nums = [{ v: (s.w != null ? s.w : t.w) + '-' + (s.l != null ? s.l : t.l), l: s.pos ? T.ordinal(s.pos) + (s.grp && /Group/.test(s.grp) ? ' in ' + s.grp.replace('Group ', 'group ') : '') : 'record' },
      { v: T.sg(r[0], 1), l: 'rating', sub: '± ' + T.fx(r[1], 1), rank: t.rrk, of: n, tone: T.cls(r[0], 0.5), tip: rtTip(L, t) },
      { pre: 'Net', v: T.sg(a.net, 1), rank: rk.net, of: n, tip: 'Per 100 possessions, box scores' }, { pre: 'Off', v: f1(a.ortg), rank: rk.ortg, of: n }, { pre: 'Def', v: f1(a.drtg), rank: rk.drtg, of: n }];
    var f10 = formOf(k, L, t, 10);
    var sub = '<span>' + esc([t.city, t.ctry].filter(Boolean).join(', ')) + '</span><span class="m">' + esc(L.meta.l) + '</span>' + (f10.length ? '<span>' + UI.form(f10, { small: true }) + '</span>' : '');
    X.root.innerHTML = page(k, { crumbs: [['Teams', '#/' + k + '/teams'], t.n], title: esc(t.n), sub: sub, lead: mark(t, 88), nums: nums, tc: tcol(t), tabs: TTABS, tab: tab, base: tHref(k, t), right: scaleTag(L, 'team') }) + '<div id="ixtm"></div>';
    ({ overview: teamOverview, roster: teamRoster, log: teamLog, shooting: teamShooting })[tab](X, X.root.querySelector('#ixtm'), t);
  }
  function teamPlayers(L, t) { return Object.keys(L.players).map(function (id) { return L.players[id]; }).filter(function (p) { return p.t === t.id; }); }
  function roll5(v) { return v.map(function (_, i) { var a = v.slice(Math.max(0, i - 4), i + 1); return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }); }
  /* four factors as league dot strips (the NBA team page's: right = better, every club a faint dot, this club's dot coloured
     by rank, tick = league average) */
  var FF = [
    ['Offense', [['efg', 'Effective FG%', 'shooting', 1], ['tov_pct', 'Turnover %', 'ball security', -1], ['orb_pct', 'Off. rebound %', 'offensive rebounding', 1], ['ftr', 'FT rate', 'getting to the line', 1]]],
    ['Defense', [['oefg', 'Opp. eFG%', 'shot defence', -1], ['otov_pct', 'Opp. turnover %', 'forcing turnovers', 1], ['oorb_pct', 'Opp. off. reb %', 'the defensive glass', -1], ['oftr', 'Opp. FT rate', 'keeping teams off the line', -1]]]
  ];
  function fourFactors(X, t) {
    var L = X.L, ids = Object.keys(L.teams), n = ids.length, all = [], third = Math.ceil(n / 3);
    var body = '<div class="ixff">' + FF.map(function (g, gi) {
      return '<h3>' + g[0] + (gi === 0 ? '<span>worse ← league → better</span>' : '') + '</h3>' + g[1].map(function (f) {
        var key = f[0], dir = f[3], v = (t.adv || {})[key], rk = (t.rank || {})[key];
        var vals = ids.map(function (id) { return (L.teams[id].adv || {})[key]; }).filter(num), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), lg = vals.reduce(function (a, b) { return a + b; }, 0) / (vals.length || 1);
        var Xp = function (x) { var p = hi === lo ? 0.5 : (x - lo) / (hi - lo); return (dir > 0 ? p : 1 - p) * 92 + 4; };
        all.push({ rk: rk, name: f[2] });
        var dots = ids.filter(function (id) { return id !== t.id && num((L.teams[id].adv || {})[key]); }).map(function (id) { return '<i style="left:' + Xp(L.teams[id].adv[key]).toFixed(1) + '%" data-tip="' + esc(L.teams[id].ab + ' ' + T.fx(L.teams[id].adv[key], 1)) + '"></i>'; }).join('');
        var tone = rk <= third ? 'up' : rk > n - third ? 'dn' : '';
        return '<div class="ixfr"><span class="l">' + f[1] + '<small>league ' + T.fx(lg, 1) + '</small></span><span class="ixsx">' + dots + '<u style="left:' + Xp(lg).toFixed(1) + '%"></u>' +
          (num(v) ? '<b class="' + tone + '" style="left:' + Xp(v).toFixed(1) + '%" data-tip="' + esc(t.ab + ' ' + T.fx(v, 1) + ' ' + T.rank(rk)) + '"></b>' : '') + '</span><span class="v">' + f1(v) + '</span><span class="r">' + T.rk(rk, n) + '</span></div>';
      }).join('');
    }).join('') + '</div>';
    var a = t.adv || {}, rk = t.rank || {};
    body += '<div class="ffx"><span>Off <b>' + f1(a.ortg) + '</b> ' + T.rank(rk.ortg) + '</span><span>Def <b>' + f1(a.drtg) + '</b> ' + T.rank(rk.drtg) + '</span><span>Pace <b>' + f1(a.pace) + '</b> ' + T.rank(rk.pace) + '</span></div>';
    var srt = all.filter(function (x) { return x.rk; }).sort(function (x, y) { return x.rk - y.rk; }), best = srt[0], worst = srt[srt.length - 1];
    return UI.section({ label: 'Four factors <i>· vs the league</i>', meta: asofL(L), head: best ? 'Best at <b>' + best.name + '</b> ' + T.rank(best.rk) + '; weakest at <b>' + worst.name + '</b> ' + T.rank(worst.rk) + '.' : '', body: body });
  }
  function teamOverview(X, el, t) {
    var k = X.k, L = X.L, r = t.rt, log = t.log || [], last = log.slice(-15), n = Object.keys(L.teams).length, rk = t.rank || {};
    var hist = (t.hist || []).slice(-8), w5 = log.slice(-5).filter(function (x) { return x[4] > x[5]; }).length;
    var head = r[6] === 'c' ? fit(['Started at ' + T.sg(r[4], 1) + ' from last season\'s ' + T.sg(r[8], 1) + '; ' + plural(r[7], 'game') + ' moved it to ' + T.sg(r[0], 1) + ' (± ' + T.fx(r[1], 1) + ').'])
      : fit(['New to the league: started at the new-club average ' + T.sg(r[4], 1) + '; ' + plural(r[7], 'game') + ' moved it to ' + T.sg(r[0], 1) + ' (± ' + T.fx(r[1], 1) + ').', 'New to the league: started at ' + T.sg(r[4], 1) + ' (new-club average); ' + plural(r[7], 'game') + ' moved it to ' + T.sg(r[0], 1) + '.']);
    var bar = function (lo2, hi2, v, lab, cls) {
      var mn = -14, mx = 14, P = function (x) { return ((Math.max(mn, Math.min(mx, x)) - mn) / (mx - mn) * 100).toFixed(1) + '%'; };
      return '<div class="ixrb ' + (cls || '') + '"><span class="l">' + lab + '</span><span class="tr"><i class="z" style="left:' + P(0) + '"></i><i class="rg" style="left:' + P(lo2) + ';width:calc(' + P(hi2) + ' - ' + P(lo2) + ')"></i><i class="d" style="left:' + P(v) + '"></i></span><span class="v">' + T.sg(v, 1) + '</span></div>';
    };
    var rating = UI.section({ label: 'Rating <i>· ' + esc(L.meta.l) + ' scale</i>', meta: asofL(L), head: head,
      body: '<div class="ixrbs">' + hist.map(function (h) { return bar(h[1], h[1], h[1], esc(h[0]), 'h'); }).join('') + bar(r[4] - 1.645 * r[5], r[4] + 1.645 * r[5], r[4], 'Prior', 'p') + bar(r[2], r[3], r[0], esc(L.meta.season), 'c') + '</div>' +
        '<p class="note">Past seasons: the season\'s final margin rating. Prior and ' + esc(L.meta.season) + ': mean with the 90% range. ' + esc(L.meta.scale_team) + '.</p>' });
    /* next games for the club (the NBA team page's Next up list, without odds: these pages carry no forecast) */
    var nx = L._g.filter(function (g) { return !g.final && (g.home === t.id || g.away === t.id); }).sort(function (a, b) { return a.utc < b.utc ? -1 : 1; }), nx6 = nx.slice(0, 6);
    var tough = nx6.map(function (g) { return L.teams[g.home === t.id ? g.away : g.home]; }).filter(function (o) { return o && o.rt; }).sort(function (a, b) { return b.rt[0] - a.rt[0]; })[0];
    var next = UI.section({ label: 'Next up <i>· ' + plural(nx.length, 'game') + ' left</i>', meta: UI.asof(L.meta.feed.slice(0, 10), 'schedule as of '), head: nx6.length ? fit(['Next: ' + (nx6[0].home === t.id ? 'home to ' : 'at ') + '<b>' + esc((L.teams[nx6[0].home === t.id ? nx6[0].away : nx6[0].home] || {}).n || 'TBD') + '</b> on ' + esc(T.day(nx6[0].date)) + (tough ? '; toughest of the next ' + nx6.length + ': <b>' + esc(tough.n) + '</b>.' : '.'), 'Next: ' + esc(T.day(nx6[0].date)) + '.']) : 'No games left on the schedule.',
      body: nx6.length ? '<div class="ixnx">' + nx6.map(function (g) {
        var hm = g.home === t.id, o = L.teams[hm ? g.away : g.home], or = rt(o);
        return '<a class="nxr" href="#/' + k + '/game/' + g.gid + '"><span class="dt">' + esc(T.day(g.date)) + '<small>' + esc(tip(g.utc)) + '</small></span><span class="ha">' + (hm ? 'vs' : '@') + '</span>' + tl(k, o, { px: 22, name: 'full', link: false }) +
          '<span class="orv' + (or ? ' ' + T.cls(or[0], 0.5) : '') + '"' + (or ? ' data-tip="' + esc(rtTip(L, o)) + '"' : '') + '>' + (or ? T.sg(or[0], 1) + T.rk(o.rrk, n) : D) + '</span></a>';
      }).join('') + '</div>' + (nx.length > 6 ? '<p class="note"><a class="am" href="#/' + k + '/games">All games ›</a> · opponent margin rating, ' + esc(L.meta.l) + ' scale.</p>' : '<p class="note">Opponent margin rating, ' + esc(L.meta.l) + ' scale.</p>') : '' });
    var html = '<div class="g2">' + rating + next + '</div>';
    /* form (NBA team page "Form · margin by game"): strip, home/away/close splits, margin bars with a 5-game average */
    var lg2 = log.slice(-10), wl = function (rows) { var w = rows.filter(function (x) { return x[4] > x[5]; }).length; return w + '-' + (rows.length - w); }, avgm = function (rows) { return rows.length ? rows.reduce(function (a, x) { return a + x[4] - x[5]; }, 0) / rows.length : 0; };
    var hm = log.filter(function (x) { return x[3] === 'H'; }), aw = log.filter(function (x) { return x[3] !== 'H'; }), cl = log.filter(function (x) { return Math.abs(x[4] - x[5]) <= 5; });
    var sk = 0; for (var q = log.length - 1; q >= 0; q--) { var wq = log[q][4] > log[q][5]; if (q === log.length - 1 || wq === (log[log.length - 1][4] > log[log.length - 1][5])) sk++; else break; }
    var lastW = log.length && log[log.length - 1][4] > log[log.length - 1][5];
    var form = UI.section({ label: 'Form <i>· margin by game</i>', meta: asofL(L), head: log.length ? fit(['Won <b>' + lg2.filter(function (x) { return x[4] > x[5]; }).length + ' of the last ' + lg2.length + '</b>' + (sk >= 2 ? ', ' + (lastW ? 'won' : 'lost') + ' ' + word(sk) + ' straight' : '') + '; margin ' + T.sg(avgm(lg2), 1) + ' in that run.']) : 'No games yet.',
      body: log.length ? UI.form(formOf(k, L, t, 15)) + '<div class="ffx"><span>Home <b>' + wl(hm) + '</b> <span class="' + T.cls(avgm(hm)) + '">' + T.sg(avgm(hm), 1) + '</span></span><span>Away <b>' + wl(aw) + '</b> <span class="' + T.cls(avgm(aw)) + '">' + T.sg(avgm(aw), 1) + '</span></span><span>Within 5 pts <b>' + wl(cl) + '</b></span>' +
        '<span><b>' + T.fx(log.reduce(function (a, x) { return a + x[4]; }, 0) / log.length, 1) + '</b> scored · <b>' + T.fx(log.reduce(function (a, x) { return a + x[5]; }, 0) / log.length, 1) + '</b> allowed</span>' + '</div><div id="ixmg"></div>' : '' });
    var fourf = t.adv ? fourFactors(X, t) : '';
    html += '<div class="g2">' + form + fourf + '</div>';
    var ps = teamPlayers(L, t).filter(function (p) { return p.tot && p.tot[0]; }).sort(function (a, b) { return b.tot[2] - a.tot[2]; }).slice(0, 8);
    var lead = ps.filter(function (p) { return p.bx && p.bx[2] >= L.meta.r_min; }).sort(function (a, b) { return b.bx[0] - a.bx[0]; })[0];
    html += UI.section({ label: 'Most minutes <i>· impact in league</i>', meta: UI.asof(L.meta.r_asof, 'ratings as of '), head: lead ? '<b>' + esc(lead.n) + '</b> rates best among the regulars, ' + T.sg(lead.bx[0], 1) + ' per 100.' : 'No ratings yet.', right: '<a class="tag" href="' + tHref(k, t, 'roster') + '">Full roster ›</a>',
      body: '<div class="tpl">' + ps.map(function (p) { var h = phref(p); return '<div class="tpr"' + (h ? ' data-href="' + h + '"' : '') + '>' + face(p.n, t, 32) + '<span class="nm">' + plink(p) + '<small>' + f1(pg(p.tot, 'min')) + ' min · ' + f1(pg(p.tot, 'pts')) + ' pts</small></span><span class="v ' + (p.bx ? T.cls(p.bx[0], 0.5) : '') + '" data-tip="Impact in league (box), ± ' + (p.bx ? T.fx(p.bx[1], 1) : '') + '">' + (p.bx ? T.sg(p.bx[0], 1) : D) + '</span></div>'; }).join('') + '</div>' });
    el.innerHTML = html;
    var box = el.querySelector('#ixmg'), mg = last.map(function (x) { return x[4] - x[5]; });
    if (box && last.length) X.stops.push(UI.mount(box, function (w) { return UI.vbars({ values: mg, labels: last.map(function (x) { return sd(x[1]); }), hrefs: last.map(function (x) { return '#/' + k + '/game/' + x[0]; }), tips: last.map(function (x) { var o = L.teams[x[2]]; return (x[4] > x[5] ? 'W ' : 'L ') + x[4] + '–' + x[5] + (x[3] === 'H' ? ' vs ' : ' @ ') + (o ? o.n : '') + ' · ' + T.day(x[1]); }), avg: roll5(mg), tone: 'sign', fmt: function (v) { return T.sg(v, 0); }, w: w, h: 150 }); }));
  }
  function prow(L, p) {
    var t = p.tot || [0], a = p.adv || {};
    return { p: p, id: p.id, n: p.n, t: L.teams[p.t], pos: p.pos, age: p.age, gp: t[0], mpg: pg(t, 'min'), pts: pg(t, 'pts'), reb: pg(t, 'reb'), ast: pg(t, 'ast'), stl: pg(t, 'stl'), blk: pg(t, 'blk'), ts: a.ts, usg: a.usg,
      bx: p.bx ? p.bx[0] : null, bxs: p.bx ? p.bx[1] : null, bmin: p.bx ? p.bx[2] : null, rp: p.rp ? p.rp[0] : null, rps: p.rp ? p.rp[1] : null, rk: p.rk || null };
  }
  function bxCol(L) { return { k: 'bx', l: 'Impact', num: 1, g: 'Impact in league', fmt: function (v, r) { return num(v) ? T.sg(v, 1) + ' <small class="mu">± ' + T.fx(r.bxs, 1) + '</small>' : D; }, heat: { mid: 0 }, tip: L.meta.scale_player + ' (box-based), ± one sd; ' + 'as of ' + L.meta.r_asof, ctip: function (v, r) { return r.rk ? T.ordinal(r.rk) + ' of ' + L._rated.length + ' with ' + L.meta.r_min + '+ minutes' : num(v) ? 'Under ' + L.meta.r_min + ' minutes: not ranked' : 'No rating yet'; } }; }
  function rpCol(L) { return { k: 'rp', l: 'RAPM', num: 1, g: 'Impact in league', fmt: function (v, r) { return num(v) ? T.sg(v, 1) + ' <small class="mu">± ' + T.fx(r.rps, 1) + '</small>' : D; }, tip: 'EuroLeague RAPM: points per 100 vs an average EuroLeague player, multi-season (4-year half-life), data through ' + L.meta.rapm_asof }; }
  function posCol() { return { k: 'pos', l: 'Pos', fmt: function (v) { return v ? '<span class="ps">' + esc(String(v).charAt(0)) + '</span>' : D; }, tip: 'Listed position (Guard, Forward, Center)' }; }
  function teamRoster(X, el, t) {
    var L = X.L, rows = teamPlayers(L, t).map(function (p) { return prow(L, p); }), elg = !!L.meta.rapm_asof;
    el.innerHTML = UI.section({ label: 'Roster <i>· ' + rows.length + ' players with minutes</i>', meta: UI.asof(L.meta.r_asof, 'ratings as of ') + ' · ' + asofL(L, 'box thru '), head: fit([rows.filter(function (r) { return r.p.op; }).length + ' of ' + rows.length + ' also have NBA or G League pages; ratings are on the ' + esc(L.meta.l) + ' scale.']), right: scaleTag(L),
      body: UI.table({ rows: rows, sort: 'mpg', dense: true, href: function (r) { return phref(r.p); }, cols: [
        { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + face(r.n, t, 26) + plink(r.p) + (r.p.op ? '<span class="nbt" data-tip="Also has an NBA or G League page">NBA</span>' : '') + '</span>'; } },
        posCol(), { k: 'age', l: 'Age', num: 1, d: 1 }, { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
        { k: 'pts', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'reb', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'ast', l: 'AST', num: 1, d: 1, g: 'Per game' }, { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Per game', heat: 'auto' },
        bxCol(L)].concat(elg ? [rpCol(L)] : []) }) + '<p class="note">Impact in league: box production mapped to points per 100 against the league-season average player, with its one-sd noise (minutes-based). Not comparable with NBA or other leagues\' ratings.</p>' });
  }
  function teamLog(X, el, t) {
    var k = X.k, L = X.L, rows = (t.log || []).map(function (r) { return { gid: r[0], date: r[1], o: L.teams[r[2]], ha: r[3], us: r[4], them: r[5], mg: r[4] - r[5], ortg: r[6], drtg: r[7], net: r[6] - r[7], pace: r[8], ph: r[9] }; });
    var w = rows.filter(function (r) { return r.mg > 0; }).length, big = rows.slice().sort(function (a, b) { return b.mg - a.mg; })[0];
    el.innerHTML = UI.section({ label: 'Game log <i>· ' + rows.length + ' games</i>', meta: asofL(L), head: rows.length ? fit([w + '-' + (rows.length - w) + '; biggest margin ' + T.sg(big.mg, 0) + ' against ' + esc(big.o ? big.o.n : '') + '.']) : 'No games yet.',
      body: UI.table({ rows: rows.slice().reverse(), dense: true, href: function (r) { return '#/' + k + '/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'opp', l: 'Opponent', get: function (r) { return r.o ? r.o.n : ''; }, fmt: function (v, r) { return '<span class="ha">' + (r.ha === 'H' ? 'vs' : '@') + '</span>' + tl(k, r.o, { px: 20, link: false }); } },
        { k: 'mg', l: 'Result', num: 1, fmt: function (v, r) { return '<span class="' + (v > 0 ? 'up' : 'dn') + '">' + (v > 0 ? 'W' : 'L') + '</span> ' + r.us + '–' + r.them; } },
        { k: 'ortg', l: 'Off', num: 1, d: 1 }, { k: 'drtg', l: 'Def', num: 1, d: 1 }, { k: 'net', l: 'Net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 } }, { k: 'pace', l: 'Pace', num: 1, d: 1, tip: 'Possessions per 40 minutes' },
        { k: 'ph', l: 'Phase', fmt: function (v) { return '<span class="mu">' + esc(phs(v)) + '</span>'; } }
      ] }) });
  }
  function share(z, keys) { var s = 0, n = 0; UI.ZONES.forEach(function (x) { s += (z[x[0]] || [0, 0])[1]; }); keys.forEach(function (x) { n += (z[x] || [0, 0])[1]; }); return s ? Math.round(n / s * 100) : 0; }
  function teamShooting(X, el, t) {
    var L = X.L; if (!t.zone) { el.innerHTML = UI.empty('No shots on file', ''); return; }
    el.innerHTML = '<div class="g2">' + UI.section({ label: 'Shot diet <i>· own shots</i>', meta: asofL(L), head: fit(['Takes ' + share(t.zone, ['rim']) + '% of shots at the rim (league ' + share(L.lg.zone, ['rim']) + '%) and ' + share(t.zone, ['c3', 'ab3']) + '% from three (' + share(L.lg.zone, ['c3', 'ab3']) + '%).']), body: UI.diet({ zone: t.zone, lg: L.lg.zone }) }) +
      UI.section({ label: 'Shots allowed <i>· opponents</i>', meta: asofL(L), head: 'Opponents take ' + share(t.ozone, ['rim']) + '% at the rim and ' + share(t.ozone, ['c3', 'ab3']) + '% from three.', body: UI.diet({ zone: t.ozone, lg: L.lg.zone, invert: true }) }) + '</div>' +
      '<p class="note">Width = share of shots; colour = FG% against the ' + esc(L.meta.l) + ' average in that zone. Zones use FIBA court positions drawn on the site\'s court (the FIBA arc is scaled onto the drawn arc).</p>';
  }

  /* ================= Players ================= */
  function players(X) {
    var k = X.k, L = X.L, elg = !!L.meta.rapm_asof, all = Object.keys(L.players).map(function (id) { return prow(L, L.players[id]); }).filter(function (r) { return r.gp > 0; });
    var tms = Object.keys(L.teams).map(function (id) { return L.teams[id]; }).sort(function (a, b) { return a.n < b.n ? -1 : 1; });
    if (ST.pteam && !L.teams[ST.pteam]) ST.pteam = '';
    var ctl = '<div class="ctl"><label class="sel"><span>Club</span><select id="ixpt" aria-label="Club"><option value="">All clubs</option>' + tms.map(function (t) { return '<option value="' + esc(t.id) + '"' + (ST.pteam === t.id ? ' selected' : '') + '>' + esc(t.n) + '</option>'; }).join('') + '</select></label>' +
      UI.seg('ixmin', ST.pmin, [['0', 'All'], ['10', '10+ min'], ['20', '20+ min']], 'Minutes a game') + '</div>';
    function filt() { return all.filter(function (r) { return (!ST.pteam || r.p.t === ST.pteam) && (!+ST.pmin || r.mpg >= +ST.pmin); }); }
    var top = all.filter(function (r) { return r.rk; }).sort(function (a, b) { return a.rk - b.rk; })[0];
    X.root.innerHTML = page(k, { crumbs: ['Players'], title: 'Players', sub: '<span>' + all.length + ' players with minutes · ' + esc(L.meta.season) + '</span><span class="m">' + esc(L.meta.l) + ' scale ratings</span>' }) +
      UI.section({ label: 'Player board <i>· ' + esc(L.meta.season) + '</i>', meta: UI.asof(L.meta.r_asof, 'ratings as of ') + ' · ' + asofL(L, 'box thru '), head: top ? fit(['<b>' + esc(top.n) + '</b> has the best impact in league among players with ' + L.meta.r_min + '+ minutes: ' + T.sg(top.bx, 1) + '.', '<b>' + esc(top.n) + '</b> rates best: ' + T.sg(top.bx, 1) + '.']) : 'No ratings yet.', right: scaleTag(L),
        body: ctl + '<div style="height:12px"></div>' + UI.table({ id: 'ixpltab', rows: filt(), sort: 'bx', dense: true, limit: 60, href: function (r) { return phref(r.p); }, empty: 'No players match these filters.', cols: [
          { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + face(r.n, r.t, 24) + plink(r.p) + '</span>'; } },
          { k: 'tm', l: 'Club', get: function (r) { return r.t ? r.t.ab : ''; }, fmt: function (v, r) { return tl(k, r.t, { px: 18, name: false }); } }, posCol(),
          { k: 'age', l: 'Age', num: 1, d: 1 }, { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
          { k: 'pts', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'reb', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'ast', l: 'AST', num: 1, d: 1, g: 'Per game' }, { k: 'stl', l: 'STL', num: 1, d: 1, g: 'Per game' }, { k: 'blk', l: 'BLK', num: 1, d: 1, g: 'Per game' },
          { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Shooting', heat: 'auto' }, { k: 'usg', l: 'USG%', num: 1, d: 1, g: 'Shooting' },
          bxCol(L), { k: 'bmin', l: 'Min', num: 1, d: 0, g: 'Impact in league', tip: 'Minutes behind the impact rating (as of ' + L.meta.r_asof + ')' }].concat(elg ? [rpCol(L)] : []) }) +
        '<p class="note">Impact in league (box-based) with its one-sd noise; ranks count players with ' + L.meta.r_min + '+ minutes. ' + (elg ? 'RAPM: EuroLeague play-by-play, multi-season. ' : '') + 'Both are on the ' + esc(L.meta.l) + ' scale and not comparable with NBA or other leagues.</p>' });
    var el = X.root;
    function upd() { UI.tableRows('ixpltab', filt()); }
    var sel = el.querySelector('#ixpt'); if (sel) sel.addEventListener('change', function () { ST.pteam = sel.value; upd(); });
    UI.onSeg(el, 'ixmin', function (v) { ST.pmin = v; upd(); });
  }

  /* ================= Games ================= */
  function gamesPage(X, dArg) {
    var k = X.k, L = X.L, gs = L._g, dates = gs.map(function (g) { return g.date; }).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
    var lf = lastFinal(L) || dates[0], on = /^\d{4}-\d{2}-\d{2}$/.test(dArg || '') ? dArg : lf;
    var list = gs.filter(function (g) { return g.date === on; }).sort(function (a, b) { return a.utc < b.utc ? -1 : 1; }), fl = list.filter(function (g) { return g.final; }), ul = list.filter(function (g) { return !g.final; });
    var byD = {}; gs.forEach(function (g) { var x = byD[g.date] = byD[g.date] || { f: 0, u: 0 }; if (g.final) x.f++; else x.u++; });
    var days = [], d = dates[0], end = dates[dates.length - 1], n = 0;
    while (d && d <= end && n++ < 400) { var x = byD[d]; days.push({ d: d, href: '#/' + k + '/games/' + d, kind: x ? (x.f ? 'final' : 'next') : 'none', tip: x ? T.day(d) + ': ' + (x.f ? plural(x.f, 'final') : '') + (x.f && x.u ? ', ' : '') + (x.u ? x.u + ' to play' : '') : '' }); d = new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); }
    var prevD = dates.filter(function (y) { return y < on; }).pop(), nextD = dates.filter(function (y) { return y > on; })[0];
    X.root.innerHTML = page(k, { crumbs: [['Games', '#/' + k + '/games'], T.day(on)], title: 'Games', sub: '<span>' + esc(T.dayY(on)) + '</span><span class="m">' + (fl.length ? plural(fl.length, 'final') : '') + (fl.length && ul.length ? ' · ' : '') + (ul.length ? ul.length + ' to play' : '') + (!list.length ? 'no games' : '') + '</span>', right: on !== lf ? '<a class="tag am" href="#/' + k + '/games">Latest results</a>' : '' }) +
      UI.rail({ days: days, on: on, prev: prevD ? '#/' + k + '/games/' + prevD : null, next: nextD ? '#/' + k + '/games/' + nextD : null }) + '<div id="ixgm">' + (fl.length ? UI.skel(240) : '') + '</div><div id="ixgu"></div>';
    if (ul.length) X.root.querySelector('#ixgu').innerHTML = UI.section({ label: 'Schedule <i>· ' + esc(T.day(on)) + '</i>', meta: UI.asof(L.meta.feed.slice(0, 10), 'schedule as of '), head: cap(word(ul.length)) + ' game' + (ul.length === 1 ? '' : 's') + ' to play; times are Eastern.', body: '<div class="ixgs">' + ul.map(function (g) { return upCard(X, g); }).join('') + '</div>' });
    if (!list.length) X.root.querySelector('#ixgm').innerHTML = UI.section({ label: 'Games <i>· ' + esc(T.day(on)) + '</i>', meta: asofL(L), head: 'No ' + esc(L.meta.l) + ' games on ' + esc(T.dayY(on)) + '.', body: UI.empty('Off day', nextD ? 'Next games: <a class="am" href="#/' + k + '/games/' + nextD + '">' + esc(T.day(nextD)) + '</a>.' : '') });
    if (!fl.length) return;
    Promise.all(fl.map(function (g) { return T.statsIntlG(k, g.gid); })).then(function (Gs) {
      if (!X.alive()) return;
      var tops = Gs.map(top1), best = tops.filter(Boolean).sort(function (a, b) { return b.gs - a.gs; })[0], el = X.root.querySelector('#ixgm'); if (!el) return;
      el.innerHTML = UI.section({ label: 'Results <i>· ' + esc(T.day(on)) + '</i>', meta: asofL(L, 'box scores thru '), head: best ? fit(['<b>' + esc(best.name) + '</b> led the day: ' + line3(best) + '.']) : 'Box scores for these games are not in yet.', body: '<div class="ixgs">' + fl.map(function (g, i) { return card(X, g, Gs[i], tops[i]); }).join('') + '</div>' });
    });
  }

  /* ================= Game ================= */
  var GTABS = [['overview', 'Overview'], ['box', 'Box score'], ['shots', 'Shots']];
  function game(X, gid, tabArg) {
    var k = X.k, L = X.L, g = L._gid[gid];
    if (!g) { X.root.innerHTML = page(k, { crumbs: [['Games', '#/' + k + '/games'], 'Not found'], title: 'Game not found' }) + UI.empty('No ' + esc(L.meta.l) + ' game ' + esc(gid || ''), '<a class="am" href="#/' + k + '/games">Back to the scoreboard</a>'); return; }
    var h = L.teams[g.home], a = L.teams[g.away], title = (a ? a.ab : 'TBD') + ' @ ' + (h ? h.ab : 'TBD');
    X.ctx.title(title + ' · ' + L.meta.l);
    var sub = '<span>' + esc(T.dayY(g.date)) + '</span><span class="m">' + esc((g.rnd ? 'Round ' + g.rnd + ' · ' : '') + phs(g.ph)) + (g.neu ? ' · neutral site' : '') + '</span>';
    if (!g.final) { upcoming(X, g, h, a, title, sub); return; }
    var tab = T.tab(tabArg, GTABS);
    X.root.innerHTML = page(k, { crumbs: [['Games', '#/' + k + '/games/' + g.date], title], title: esc(title), sub: sub, tabs: GTABS, tab: tab, base: '#/' + k + '/game/' + g.gid }) + '<div id="ixg">' + UI.skel(300) + '</div>';
    T.statsIntlG(k, g.gid).then(function (Gm) {
      if (!X.alive()) return;
      var el = X.root.querySelector('#ixg'); if (!el) return;
      var r = { g: g, Gm: Gm, h: h, a: a };
      el.innerHTML = hero(X, r) + (!Gm ? UI.section({ label: 'Box score', meta: UI.asof(g.date), head: 'The box score for this game is not in yet.', body: '' }) : '<div id="ixgb"></div>');
      if (!Gm) return;
      var b = el.querySelector('#ixgb');
      if (tab === 'overview') gOverview(X, b, r); else if (tab === 'box') b.innerHTML = gBox(X, r); else gShots(X, b, r);
    });
  }
  function hero(X, r) {
    var g = r.g, hw = g.hs > g.as, q = r.Gm && r.Gm.q && r.Gm.q[0] && r.Gm.q[0].length ? r.Gm.q : null;
    var side = function (t, sc, won, right) { var s = t && t.st; return '<a class="sd' + (right ? ' r' : '') + (won ? '' : ' lo') + '" href="' + (t ? tHref(X.k, t) : '#/' + X.k + '/teams') + '">' + mark(t, 52) + '<span class="who"><span class="cty">' + esc(t ? t.city || t.ctry || '' : '') + '</span><span class="nm">' + esc(t ? t.ab : 'TBD') + '</span><span class="rec">' + (s ? s.w + '-' + s.l : '') + '</span></span><span class="big">' + sc + '</span></a>'; };
    var ls = '';
    if (q) {
      var n = q[0].length, pl = function (i) { return i < 4 ? 'Q' + (i + 1) : n > 5 ? 'OT' + (i - 3) : 'OT'; };
      ls = '<table class="lsc"><thead><tr><th></th>' + q[0].map(function (_, i) { return '<th>' + pl(i) + '</th>'; }).join('') + '<th>T</th></tr></thead><tbody>' +
        [[r.a, q[1], g.as, q[0]], [r.h, q[0], g.hs, q[1]]].map(function (x) { return '<tr><td>' + tl(X.k, x[0], { px: 16, name: false }) + '</td>' + x[1].map(function (v, i) { return '<td' + (v > x[3][i] ? ' class="hiq"' : '') + '>' + (v == null ? '' : v) + '</td>'; }).join('') + '<td class="t">' + x[2] + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    return '<div class="gh" style="--hca:' + tcol(r.a) + ';--hch:' + tcol(r.h) + '">' + side(r.a, g.as, !hw) + '<div class="mid"><div class="st">Final' + (q && q[0].length > 4 ? ' · OT' : '') + '</div>' + ls + '</div>' + side(r.h, g.hs, hw, true) + '</div>';
  }
  function gTot(rows) { var t = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, min: 0, bench: 0 }; rows.forEach(function (x) { Object.keys(t).forEach(function (a) { if (a !== 'bench' && num(x[a])) t[a] += x[a]; }); if (!x.st) t.bench += x.pts; }); return t; }
  function gOverview(X, el, r) {
    var L = X.L, g = r.g, Gm = r.Gm, fl = Gm.flow || [], ra = boxRows(Gm, g.away), rh = boxRows(Gm, g.home), ta = gTot(ra), th = gTot(rh);
    var st = { ch: 0, hmax: 0, amax: 0 }, sign = 0; fl.forEach(function (f) { st.hmax = Math.max(st.hmax, f[1]); st.amax = Math.max(st.amax, -f[1]); var s = f[1] > 0 ? 1 : f[1] < 0 ? -1 : 0; if (s && sign && s !== sign) st.ch++; if (s) sign = s; });
    var win = g.hs > g.as ? r.h : r.a, wl = win === r.h ? st.hmax : st.amax;
    var head = fl.length > 1 ? fit([esc(win ? win.ab : '') + ' won by ' + Math.abs(g.hs - g.as) + (st.ch ? ' after ' + plural(st.ch, 'lead change') : ' and never trailed') + '; their biggest lead was ' + wl + '.', esc(win ? win.ab : '') + ' won by ' + Math.abs(g.hs - g.as) + '.']) : 'No scoring sequence on file.';
    var html = fl.length > 1 ? UI.section({ label: 'Game flow <i>· home margin</i>', meta: UI.asof(g.date, 'play-by-play '), head: head, right: UI.legend([[(r.h ? r.h.ab : 'Home') + ' lead', HC], [(r.a ? r.a.ab : 'Away') + ' lead', AC]]), body: '<div id="ixfl" class="flw"></div>' }) : '';
    var pc = function (m, a) { return a ? (m / a * 100).toFixed(1) + '%' : D; };
    var rows = [['Field goals', ta.fgm + '-' + ta.fga, th.fgm + '-' + th.fga, ta.fga ? ta.fgm / ta.fga : 0, th.fga ? th.fgm / th.fga : 0, pc(ta.fgm, ta.fga), pc(th.fgm, th.fga)], ['Threes', ta.tpm + '-' + ta.tpa, th.tpm + '-' + th.tpa, ta.tpm, th.tpm, pc(ta.tpm, ta.tpa), pc(th.tpm, th.tpa)], ['Free throws', ta.ftm + '-' + ta.fta, th.ftm + '-' + th.fta, ta.ftm, th.ftm, pc(ta.ftm, ta.fta), pc(th.ftm, th.fta)],
      ['Rebounds', ta.reb, th.reb, ta.reb, th.reb], ['Assists', ta.ast, th.ast, ta.ast, th.ast], ['Turnovers', ta.tov, th.tov, -ta.tov, -th.tov], ['Steals', ta.stl, th.stl, ta.stl, th.stl], ['Blocks', ta.blk, th.blk, ta.blk, th.blk], ['Bench points', ta.bench, th.bench, ta.bench, th.bench]];
    var vs = '<div class="vs"><div class="vsh"><span>' + tl(X.k, r.a, { px: 18, name: false }) + '</span><span></span><span>' + tl(X.k, r.h, { px: 18, name: false }) + '</span></div>' + rows.map(function (x) {
      var av = +x[3], hv = +x[4], mx = Math.max(Math.abs(av), Math.abs(hv)) || 1;
      return '<div class="vsr"><span class="v' + (av > hv ? ' b' : '') + '">' + x[1] + (x[5] ? '<small>' + x[5] + '</small>' : '') + '</span><span class="bars"><i class="a" style="width:' + (Math.abs(av) / mx * 50).toFixed(1) + '%"></i><em>' + esc(x[0]) + '</em><i class="h" style="width:' + (Math.abs(hv) / mx * 50).toFixed(1) + '%"></i></span><span class="v r' + (hv > av ? ' b' : '') + '">' + x[2] + (x[6] ? '<small>' + x[6] + '</small>' : '') + '</span></div>';
    }).join('') + '</div>';
    var perf = function (rows2, t) { return rows2.slice().sort(function (a, b) { return b.gs - a.gs; }).slice(0, 3).map(function (x) { var p = L.players[x.key], h = phref(p, x.key); return '<div class="pf"' + (h ? ' data-href="' + h + '"' : '') + '>' + face(x.name, t, 30) + '<span class="nm">' + plink(p, x.key, x.name) + '<small>' + line3(x) + ' · ' + x.fgm + '-' + x.fga + ' FG</small></span></div>'; }).join(''); };
    var bestP = ra.concat(rh).sort(function (a, b) { return b.gs - a.gs; })[0];
    html += '<div class="g2">' + UI.section({ label: 'Team stats', meta: UI.asof(g.date, 'box '), head: fit(['Shot ' + pc(ta.fgm, ta.fga) + ' vs ' + pc(th.fgm, th.fga) + ' from the field; ' + ta.tov + ' and ' + th.tov + ' turnovers.']), body: vs }) +
      UI.section({ label: 'Top performers', meta: UI.asof(g.date, 'box '), head: bestP ? '<b>' + esc(bestP.name) + '</b>: ' + line3(bestP) + '.' : '', body: '<div class="pfs"><h4>' + tl(X.k, r.a, { px: 18, name: 'full', link: false }) + '</h4>' + perf(ra, r.a) + '<h4>' + tl(X.k, r.h, { px: 18, name: 'full', link: false }) + '</h4>' + perf(rh, r.h) + '</div>' }) + '</div>';
    el.innerHTML = html;
    var box = el.querySelector('#ixfl'); if (box) X.stops.push(UI.mount(box, function (w) { return flow(fl, r, w); }));
  }
  function flow(fl, r, w) {   // home margin as a step chart, 40-minute game (10-minute quarters, 5-minute extra periods)
    var Hh = w < 600 ? 200 : 240, ml = 54, mr = 12, mt = 12, mb = 24, end = Math.max(2400, fl.length ? fl[fl.length - 1][0] : 2400), mx = 8;
    fl.forEach(function (f) { mx = Math.max(mx, Math.abs(f[1])); }); mx = Math.ceil((mx + 2) / 5) * 5;
    var X = function (t) { return ml + t / end * (w - ml - mr); }, Y = function (m) { return mt + (1 - (m + mx) / (2 * mx)) * (Hh - mt - mb); };
    var ha = r.h ? r.h.code || r.h.ab : 'HOME', aa = r.a ? r.a.code || r.a.ab : 'AWAY', s = '<svg viewBox="0 0 ' + w + ' ' + Hh + '" width="' + w + '" height="' + Hh + '" role="img" aria-label="' + esc('Home margin over the game, ' + ha + ' above, ' + aa + ' below') + '">';
    var step = mx <= 10 ? 5 : mx <= 25 ? 10 : 15;
    for (var v = -mx + (mx % step); v <= mx; v += step) { if (!v) continue; s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--ln)"/><text x="' + (ml - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + esc(v > 0 ? ha.slice(0, 8) : aa.slice(0, 8)) + ' +' + Math.abs(v) + '</text>'; }
    var i = 0; for (var t = 0; t < end; t += t < 2400 ? 600 : 300) { var t2 = Math.min(end, t + (t < 2400 ? 600 : 300)); if (t > 0) s += '<line x1="' + X(t).toFixed(1) + '" x2="' + X(t).toFixed(1) + '" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/>'; s += '<text x="' + ((X(t) + X(t2)) / 2).toFixed(1) + '" y="' + (Hh - 7) + '" text-anchor="middle">' + (i < 4 ? 'Q' + (i + 1) : 'OT' + (i - 3)) + '</text>'; i++; }
    var pos = 'M' + X(0) + ' ' + Y(0), neg = pos, ln = pos, prev = 0;
    fl.forEach(function (f) { var x = X(f[0]).toFixed(1); pos += 'L' + x + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.max(f[1], 0)).toFixed(1); neg += 'L' + x + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.min(f[1], 0)).toFixed(1); ln += 'L' + x + ' ' + Y(prev).toFixed(1) + 'L' + x + ' ' + Y(f[1]).toFixed(1); prev = f[1]; });
    var xe = X(end).toFixed(1); pos += 'L' + xe + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; neg += 'L' + xe + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; ln += 'L' + xe + ' ' + Y(prev).toFixed(1);
    s += '<path d="' + pos + '" fill="' + HC + '" fill-opacity=".28"/><path d="' + neg + '" fill="' + AC + '" fill-opacity=".28"/><line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--mu)"/><path d="' + ln + '" fill="none" stroke="var(--tx2)" stroke-width="1.3" stroke-linejoin="round"/>';
    return s + '</svg>';
  }
  var BXC = [['min', 'Min', 0], ['pts', 'Pts', 0], ['reb', 'Reb', 0], ['ast', 'Ast', 0], ['stl', 'Stl', 0], ['blk', 'Blk', 0], ['tov', 'Tov', 0]];
  function gBox(X, r) {
    var L = X.L, g = r.g;
    return [[g.away, r.a, g.as, g.hs], [g.home, r.h, g.hs, g.as]].map(function (x) {
      var rows = boxRows(r.Gm, x[0]).sort(function (a, b) { return (b.st - a.st) || (b.min - a.min); }), played = rows.filter(function (y) { return y.min > 0; }), dnp = rows.filter(function (y) { return !(y.min > 0); }), tot = gTot(played);
      var lead = played.slice().sort(function (a, b) { return b.pts - a.pts; })[0], won = x[2] > x[3];
      var cols = [{ k: 'name', l: 'Player', st: 1, fmt: function (v, y) { return y.key == null ? '<b>Team</b>' : '<span class="pnm">' + face(y.name, x[1], 26) + plink(L.players[y.key], y.key, y.name) + (y.st ? '<small class="s5" data-tip="Starter">S</small>' : '') + '</span>'; } }]
        .concat(BXC.map(function (c) { return { k: c[0], l: c[1], num: 1, d: c[0] === 'min' ? 0 : 0, cls: c[0] === 'pts' ? 'b' : '' }; }))
        .concat([{ k: 'fgm', l: 'FG', num: 1, get: function (y) { return y.fga ? y.fgm / y.fga : -1; }, fmt: function (v, y) { return y.fgm + '-' + y.fga; } }, { k: 'tpm', l: '3P', num: 1, fmt: function (v, y) { return y.tpm + '-' + y.tpa; } }, { k: 'ftm', l: 'FT', num: 1, fmt: function (v, y) { return y.ftm + '-' + y.fta; } },
          { k: 'pm', l: '+/−', num: 1, fmt: function (v) { return v == null ? '' : '<span class="' + T.cls(v) + '">' + T.sg(v, 0) + '</span>'; } }, { k: 'val', l: 'PIR', num: 1, d: 0, tip: 'Performance index rating (the league\'s own box index)' }]);
      var foot = { key: null, name: 'Team', min: Math.round(tot.min), pts: tot.pts, reb: tot.reb, ast: tot.ast, stl: tot.stl, blk: tot.blk, tov: tot.tov, fgm: tot.fgm, fga: tot.fga, tpm: tot.tpm, tpa: tot.tpa, ftm: tot.ftm, fta: tot.fta, pm: null, val: null };
      return UI.section({ label: 'Box score <i>· ' + (x[0] === g.home ? 'home' : 'away') + '</i>', meta: UI.asof(g.date, 'box '), head: lead ? fit(['<b>' + esc(lead.name) + '</b> led ' + esc(x[1] ? x[1].ab : '') + (won ? ' in the win' : ' in the loss') + ' with ' + lead.pts + '; the bench scored ' + tot.bench + '.', '<b>' + esc(lead.name) + '</b> led with ' + lead.pts + '.']) : 'No box score on file.',
        right: x[1] ? tl(X.k, x[1], { px: 22, name: 'full' }) : '', body: UI.table({ rows: played, dense: true, href: function (y) { return y.key ? phref(L.players[y.key], y.key) : null; }, cols: cols, foot: [foot] }) + (dnp.length ? '<p class="note">Did not play: ' + dnp.map(function (y) { return esc(y.name); }).join(', ') + '.</p>' : '') });
    }).join('') + '<p class="note">S = starter. Minutes rounded.</p>';
  }
  function zoneOf(shots) { var z = { rim: [0, 0], paint: [0, 0], mid: [0, 0], c3: [0, 0], ab3: [0, 0] }, kk = ['rim', 'paint', 'mid', 'c3', 'ab3']; shots.forEach(function (s) { var e = z[kk[s[3]]]; if (e) { e[1]++; if (s[2]) e[0]++; } }); return z; }
  function gShots(X, el, r) {
    var L = X.L, g = r.g, sh = r.Gm.sh || [], lg = L.lg.zone;
    if (!sh.length) { el.innerHTML = UI.section({ label: 'Shot chart', meta: UI.asof(g.date), head: 'No shot data on file for this game.', body: '' }); return; }
    function draw() {
      var cards = [['A', r.a], ['H', r.h]].map(function (x) {
        var list = sh.filter(function (s) { return s[5] === x[0]; }), m = list.filter(function (s) { return s[2]; }).length, t3 = list.filter(function (s) { return s[3] >= 3; }), m3 = t3.filter(function (s) { return s[2]; }).length;
        return UI.card({ body: '<div class="cth">' + tl(X.k, x[1], { px: 22, name: 'full' }) + '<span class="s">' + m + '-' + list.length + ' FG · ' + m3 + '-' + t3.length + ' 3P</span></div>' + UI.court({ shots: list, mode: ST.gmode, lg: lg, r: 18, k: 3 }) + UI.courtLegend(ST.gmode, list.length) + UI.diet({ zone: zoneOf(list), lg: lg, table: false }) });
      });
      var rim = function (side) { var z = zoneOf(sh.filter(function (s) { return s[5] === side; })), n = 0; Object.keys(z).forEach(function (a) { n += z[a][1]; }); return n ? Math.round(z.rim[1] / n * 100) : 0; };
      el.innerHTML = UI.section({ label: 'Shot chart', meta: UI.asof(g.date, 'shot feed '), head: esc(r.a ? r.a.ab : 'Away') + ' took ' + rim('A') + '% of their shots at the rim; ' + esc(r.h ? r.h.ab : 'Home') + ' ' + rim('H') + '%.', right: UI.seg('ixgmode', ST.gmode, [['dots', 'Shots'], ['hex', 'Hex']]), body: '<div class="g2">' + cards.join('') + '</div>' }) +
        '<p class="note">FIBA court positions on the site\'s court: each shot is scaled along its direction so the FIBA three-point arc lands on the drawn arc. Shot charts follow the shot feed, which can differ slightly from the box score.</p>';
    }
    draw();
    UI.onSeg(el, 'ixgmode', function (v) { ST.gmode = v; draw(); });
  }
  function upcoming(X, g, h, a, title, sub) {
    var k = X.k, L = X.L;
    var side = function (t) {
      if (!t) return UI.card({ body: UI.empty('To be decided', '') });
      var s = t.st || {}, r = t.rt, f = formOf(k, L, t, 5);
      return UI.card({ body: '<div class="uph">' + mark(t, 48) + '<div><h3><a class="nm" href="' + tHref(k, t) + '">' + esc(t.n) + '</a></h3><div class="mu mono sm">' + (s.w != null ? s.w + '-' + s.l + (s.pos ? ' · ' + T.ordinal(s.pos) : '') : t.w + '-' + t.l) + '</div></div></div>' +
        UI.inums([{ v: T.sg(r[0], 1), l: 'rating', sub: '± ' + T.fx(r[1], 1), tone: T.cls(r[0], 0.5), tip: rtTip(L, t) }, { pre: 'Net', v: t.adv ? T.sg(t.adv.net, 1) : D }], { size: 'sm' }) + (f.length ? '<div style="margin-top:10px">' + UI.form(f) + '</div>' : '') });
    };
    X.root.innerHTML = page(k, { crumbs: [['Games', '#/' + k + '/games/' + g.date], title], title: esc(title), sub: sub }) +
      UI.section({ label: 'Scheduled', meta: UI.asof(L.meta.feed.slice(0, 10), 'schedule as of '), head: esc(a ? a.n : 'TBD') + ' at ' + esc(h ? h.n : 'TBD') + (g.utc ? ', ' + esc(tip(g.utc)) + ' ET' : '') + '.', body: '<div class="g2">' + side(a) + side(h) + '</div><p class="note">Ratings on the ' + esc(L.meta.l) + ' scale. No forecasts for international games yet.</p>' });
  }

  /* ================= player page (players whose only page is international) ================= */
  var YTABS = [['overview', 'Overview'], ['log', 'Game log'], ['shooting', 'Shooting'], ['career', 'Career']];
  var MET = [
    ['Scoring', [['pts36', 'Points / 36'], ['usg', 'Usage', 1], ['ts', 'True shooting'], ['ftr', 'FT rate', 1]]],
    ['Shooting', [['efg', 'Effective FG%'], ['fg3', '3P%'], ['ft', 'FT%'], ['tpar', '3PA rate', 1]]],
    ['Playmaking', [['ast36', 'Assists / 36'], ['ast_pct', 'Assist %'], ['tov_pct', 'Turnover %']]],
    ['Rebounding', [['reb36', 'Rebounds / 36'], ['orb_pct', 'Off. rebound %'], ['drb_pct', 'Def. rebound %']]],
    ['Defense', [['stl36', 'Steals / 36'], ['blk36', 'Blocks / 36']]]
  ];
  /* core.js hands this every HPID that has no NBA / G League page; it renders the ones whose page is international and passes
     the rest on (college pages, not found) */
  T.intlPlayer = function (root, h, tabArg, ctx) {
    var alive = true, stops = [], inner = null;
    h = String(h || '').toUpperCase();
    root.innerHTML = '<div class="skel" style="margin-top:40px"></div>';
    T.statsIntl().then(function (H) {
      if (!alive || !T.active(root)) return;
      var lgs = H && H.own && H.own[h];
      if (!lgs || !lgs.length) { inner = T.cbbPlayer ? T.cbbPlayer(root, h, tabArg, ctx) : (T.notFound ? T.notFound(h, root) : null); return; }
      var k = ST.plg[h] && lgs.indexOf(ST.plg[h]) >= 0 ? ST.plg[h] : lgs[0];
      Promise.all([T.statsIntlL(k), T.statsIntlP(k, h)]).then(function (res) {
        if (!alive || !T.active(root)) return;
        var L = res[0], S = res[1], p = L && L.players[h];
        if (!p) { if (T.notFound) T.notFound(h, root); return; }
        if (p.op && p.nb && T.hasPage(p.nb)) { location.replace(T.purl(p.nb)); return; }   // one page per person: the export marks op when another page owns him
        ctx.nav(k, k + '/players'); ctx.title(p.n);
        var X = { k: k, L: L, S: S, p: p, h: h, lgs: lgs, root: root, ctx: ctx, stops: stops, tab: T.tab(tabArg, YTABS), alive: function () { return alive && T.active(root); } };
        root.innerHTML = pHeader(X) + '<div class="lay"><aside class="side">' + pSide(X) + '</aside><div class="pmain" id="ixpm"></div></div>';
        var el = root.querySelector('#ixpm');
        try { ({ overview: pOverview, log: pLog, shooting: pShooting, career: pCareer })[X.tab](el, X); } catch (e) { el.innerHTML = UI.empty('This tab failed', esc(e.message)); console.error(e); }
        UI.onSeg(root, 'ixplg', function (v) { ST.plg[h] = v; T.rerender(); });
      });
    });
    return function () { alive = false; if (typeof inner === 'function') try { inner(); } catch (e) { } stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  };
  function cm(v) { if (!num(v) || v < 120) return ''; var inch = v / 2.54; return Math.floor(inch / 12) + '-' + Math.round(inch % 12) + ' (' + v + ' cm)'; }
  function pHeader(X) {
    var L = X.L, p = X.p, t = L.teams[p.t], tot = p.tot || [0], bits = [];
    if (t) bits.push(tl(X.k, t, { px: 22, name: 'full' }));
    bits.push('<span class="m">' + [p.pos || '', p.age ? 'age ' + T.fx(p.age, 1) : '', cm(p.ht), p.ctry || ''].filter(Boolean).map(function (x) { return esc(x).replace(/ /g, '&nbsp;'); }).join(' · ') + '</span>');
    var nums = [];
    if (tot[0]) nums.push({ v: f1(pg(tot, 'pts')), l: 'pts', tip: tot[0] + ' games, ' + f1(pg(tot, 'min')) + ' minutes a game' }, { v: f1(pg(tot, 'reb')), l: 'reb' }, { v: f1(pg(tot, 'ast')), l: 'ast' });
    if (p.bx) nums.push({ v: T.sg(p.bx[0], 1), l: 'impact', sub: '± ' + T.fx(p.bx[1], 1), rank: p.rk || null, of: L._rated.length, tone: T.cls(p.bx[0], 0.5), tip: L.meta.scale_player + ' (box-based, ' + p.bx[2] + ' minutes, as of ' + L.meta.r_asof + ')' });
    if (p.rp) nums.push({ pre: 'RAPM', v: T.sg(p.rp[0], 1), sub: '± ' + T.fx(p.rp[1], 1), tip: 'EuroLeague RAPM, multi-season, through ' + L.meta.rapm_asof });
    var it = function (lab, mk, at) { if (!tot[C[at]]) return { pre: lab, v: D, l: '0 att' }; return { pre: lab, v: f1(tot[C[mk]] / tot[C[at]] * 100) + '%', l: f1(tot[C[mk]] / tot[0]) + '-' + f1(tot[C[at]] / tot[0]) }; };
    var right = (X.lgs.length > 1 ? UI.seg('ixplg', X.k, X.lgs.map(function (x) { return [x, LGN[x] || x]; }), 'League') : '') + scaleTag(L);
    return page(X.k, { crumbs: [['Players', '#/' + X.k + '/players'], p.n], title: esc(p.n), sub: bits.join(''), lead: face(p.n, t, 104), nums: nums, nums2: tot[0] ? [it('FG', 'fgm', 'fga'), it('3P', 'tpm', 'tpa'), it('FT', 'ftm', 'fta')] : null, tc: tcol(t), tabs: YTABS, tab: X.tab, base: T.purl(X.h), right: right });
  }
  function pSide(X) {
    var L = X.L, p = X.p, P = p.pct || {}, A = p.adv || {}, groups = [];
    MET.forEach(function (g) { groups.push({ name: g[0], rows: g[1].map(function (m) { var v = A[m[0]]; return { label: m[1], value: num(v) ? f1(v) + (/36$/.test(m[0]) ? '' : '%') : D, pct: num(P[m[0]]) ? P[m[0]] : null, neu: !!m[2] }; }) }); });
    var h = p.tot && p.tot[0] ? '<div class="pst mono sm"><b>' + p.tot[0] + '</b> games · <b>' + p.tot[1] + '</b> starts · <b>' + f1(A.mpg) + '</b> min</div>' : '';
    return UI.card({ title: esc(L.meta.l) + ' percentiles', meta: asofL(L), body: h + '<div class="pgrp">' + UI.pctRows(groups) + '</div><p class="note">' + (P.mpg != null ? 'Percentiles within the ' + esc(L.meta.l) + ' (' + L.meta.qual[0] + '+ games, 15+ minutes a game).' : 'Not qualified for percentiles yet (' + L.meta.qual[0] + '+ games, 15+ minutes a game).') + '</p>', cls: 'pcard' });
  }
  function glRows(X) { return ((X.S && X.S.gl) || []).map(function (r) { return { gid: r[0], date: r[1], o: X.L.teams[r[2]], ha: r[3], wl: r[4], st: r[5], min: r[6], pts: r[7], reb: r[8], oreb: r[9], ast: r[10], stl: r[11], blk: r[12], tov: r[13], pf: r[14], fgm: r[15], fga: r[16], tpm: r[17], tpa: r[18], ftm: r[19], fta: r[20], pm: r[21], ph: r[22], val: r[23] }; }); }
  function pOverview(el, X) {
    var L = X.L, p = X.p, gl = glRows(X), last = gl.slice(-15), avg = pg(p.tot, 'pts'), l5 = gl.slice(-5), a5 = l5.length ? l5.reduce(function (s, r) { return s + r.pts; }, 0) / l5.length : null;
    var html = UI.section({ label: 'Recent games <i>· points vs season average</i>', meta: asofL(L), head: l5.length && num(avg) ? fit([(Math.abs(a5 - avg) < 1 ? 'Scoring right at his average' : 'Scoring ' + f1(Math.abs(a5 - avg)) + ' points ' + (a5 > avg ? 'above' : 'below') + ' his average') + ' over the last ' + l5.length + ' games.']) : 'No games yet.', body: '<div id="ixrg"></div>' });
    if (p.bx) html += UI.section({ label: 'Impact <i>· ' + esc(L.meta.l) + ' scale</i>', meta: UI.asof(L.meta.r_asof, 'as of '), head: p.rk ? fit(['Rates ' + T.sg(p.bx[0], 1) + ' per 100 against an average ' + esc(L.meta.l) + ' player, ' + T.ordinal(p.rk) + ' of ' + L._rated.length + ' with ' + L.meta.r_min + '+ minutes.']) : 'Rates ' + T.sg(p.bx[0], 1) + ' per 100 on ' + p.bx[2] + ' minutes: too few to rank.', right: scaleTag(L),
      body: '<div id="ixbee"></div>' + UI.inums([{ pre: 'Box impact', v: T.sg(p.bx[0], 1), sub: '± ' + T.fx(p.bx[1], 1), tone: T.cls(p.bx[0], 0.5) }].concat(p.rp ? [{ pre: 'RAPM', v: T.sg(p.rp[0], 1), sub: '± ' + T.fx(p.rp[1], 1) }, { pre: 'Off', v: T.sg(p.rp[2], 1) }, { pre: 'Def', v: T.sg(p.rp[3], 1) }] : []), { size: 'sm' }) + '<p class="note">' + esc(L.meta.scale_player) + '. Not comparable with NBA or other leagues\' ratings.</p>' });
    el.innerHTML = html;
    var rg = el.querySelector('#ixrg');
    if (rg && last.length) X.stops.push(UI.mount(rg, function (w) { return UI.vbars({ values: last.map(function (r) { return r.pts; }), labels: last.map(function (r) { return sd(r.date); }), hrefs: last.map(function (r) { return '#/' + X.k + '/game/' + r.gid; }), tips: last.map(function (r) { return r.wl + ' ' + (r.ha === 'H' ? 'vs ' : '@ ') + (r.o ? r.o.ab : '') + ' · ' + r.pts + ' pts, ' + r.min + ' min'; }), ref: avg, refLabel: 'Season average', tone: 'ref', fmt: function (v) { return String(v); }, w: w, h: 170 }); }));
    var bee = el.querySelector('#ixbee');
    if (bee && p.rk) X.stops.push(UI.mount(bee, function (w) { return UI.beeswarm({ values: L._rated.map(function (q) { return { v: q.bx[0], id: q.id, label: q.n, href: phref(q) }; }), hi: X.h, fmt: function (v) { return T.sg(v, 1); }, w: w }); }));
  }
  function pLog(el, X) {
    var L = X.L, rows = glRows(X).reverse();
    el.innerHTML = UI.section({ label: 'Game log <i>· ' + rows.length + ' games</i>', meta: asofL(L), head: rows.length ? 'High game: ' + Math.max.apply(null, rows.map(function (r) { return r.pts; })) + ' points.' : 'No games yet.',
      body: UI.table({ rows: rows, dense: true, href: function (r) { return '#/' + X.k + '/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'opp', l: 'Opp', get: function (r) { return r.o ? r.o.ab : ''; }, fmt: function (v, r) { return '<span class="ha">' + (r.ha === 'H' ? 'vs' : '@') + '</span>' + tl(X.k, r.o, { px: 18, name: false, link: false }); } },
        { k: 'wl', l: 'W/L', fmt: function (v) { return '<span class="' + (v === 'W' ? 'up' : 'dn') + '">' + v + '</span>'; } }, { k: 'min', l: 'Min', num: 1, d: 1 },
        { k: 'pts', l: 'Pts', num: 1, d: 0, cls: 'b' }, { k: 'reb', l: 'Reb', num: 1, d: 0 }, { k: 'ast', l: 'Ast', num: 1, d: 0 }, { k: 'stl', l: 'Stl', num: 1, d: 0 }, { k: 'blk', l: 'Blk', num: 1, d: 0 }, { k: 'tov', l: 'Tov', num: 1, d: 0 },
        { k: 'fgm', l: 'FG', num: 1, fmt: function (v, r) { return r.fgm + '-' + r.fga; } }, { k: 'tpm', l: '3P', num: 1, fmt: function (v, r) { return r.tpm + '-' + r.tpa; } }, { k: 'ftm', l: 'FT', num: 1, fmt: function (v, r) { return r.ftm + '-' + r.fta; } },
        { k: 'pm', l: '+/−', num: 1, fmt: function (v) { return '<span class="' + T.cls(v) + '">' + T.sg(v, 0) + '</span>'; } }, { k: 'val', l: 'PIR', num: 1, d: 0 }
      ] }) });
  }
  function pShooting(el, X) {
    var L = X.L, sh = (X.S && X.S.sh) || [], z = X.p.zone;
    if (!sh.length || !z) { el.innerHTML = UI.empty('No shots on file', ''); return; }
    function draw() {
      el.innerHTML = UI.section({ label: 'Shot chart <i>· ' + esc(L.meta.season) + '</i>', meta: asofL(L), head: 'Takes ' + share(z, ['rim']) + '% of his shots at the rim and ' + share(z, ['c3', 'ab3']) + '% from three.', right: UI.seg('ixpmode', ST.gmode, [['dots', 'Shots'], ['hex', 'Hex']]),
        body: '<div class="g2">' + UI.card({ body: UI.court({ shots: sh, mode: ST.gmode, lg: L.lg.zone, r: 16, k: 4 }) + UI.courtLegend(ST.gmode, sh.length) }) + UI.card({ body: UI.diet({ zone: z, lg: L.lg.zone }) }) + '</div>' }) +
        '<p class="note">FIBA court positions scaled onto the drawn court (the FIBA arc lands on the drawn arc). Colour = FG% against the ' + esc(L.meta.l) + ' average in that zone.</p>';
    }
    draw(); UI.onSeg(el, 'ixpmode', function (v) { ST.gmode = v; draw(); });
  }
  function pCareer(el, X) {
    /* s[10], where a box-filled season had playoffs: 6 regular-season values, then 6 playoff values */
    var rows = [], seasons = (X.S && X.S.s) || [];
    seasons.slice().reverse().forEach(function (s) {
      function row(tm, v, imp) { return { lg: s[0], s: s[1], tm: tm, gp: v[0], mpg: v[1], ppg: v[2], rpg: v[3], apg: v[4], ts: v[5], imp: imp }; }
      var sp = s[10];
      rows.push(row(s[2], sp ? sp.slice(0, 6) : s.slice(3, 9), s[9]));
      if (sp) rows.push(row('Playoffs', sp.slice(6), null));
    });
    var LN = { EL: 'EuroLeague', EC: 'EuroCup', NBA: 'NBA', GLEAGUE: 'G League', FIBA_NT: 'National team', NCAAD1: 'NCAA D1' };
    ((HUB && HUB.ladder) || []).forEach(function (r) { if (!LN[r[0]]) LN[r[0]] = r[1]; });
    el.innerHTML = UI.section({ label: 'Seasons <i>· every league on file</i>', meta: UI.asof(X.L.meta.through, 'thru '), head: seasons.length ? plural(seasons.length, 'league-season') + ' on record.' : 'No seasons on record.',
      body: UI.table({ rows: rows, dense: true, cols: [{ k: 's', l: 'Season', num: 1, fmt: function (v) { return esc(v || ''); } }, { k: 'lg', l: 'League', fmt: function (v) { return '<span class="tag">' + esc(LN[v] || v) + '</span>'; } }, { k: 'tm', l: 'Team', fmt: function (v) { return esc(v || ''); } },
        { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 }, { k: 'ppg', l: 'PTS', num: 1, d: 1 }, { k: 'rpg', l: 'REB', num: 1, d: 1 }, { k: 'apg', l: 'AST', num: 1, d: 1 }, { k: 'ts', l: 'TS%', num: 1, d: 1 },
        { k: 'imp', l: 'Impact', num: 1, fmt: function (v) { return num(v) ? T.sg(v, 1) : D; }, tip: 'Impact in league (box), on that league\'s own scale' }] }) +
        '<p class="note">EuroLeague and EuroCup rows carry box stats; other leagues show per-game numbers where box files cover the season, and otherwise games and minutes. Where such a season had playoffs, its line is the regular season and the Playoffs line follows. Impact is on each league\'s own scale, never one curve across leagues.</p>' });
  }

  function css() {
    var s = document.getElementById('css-intl') || document.head.appendChild(document.createElement('style'));
    s.id = 'css-intl';
    var V = ':is(.v-el, .v-ec, .v-intl, .v-player, #strip)', W = ':is(.v-el, .v-ec)';
    s.textContent = [
      V + ' .ixm { --c: var(--pn2); position: relative; display: inline-grid; place-items: center; flex: none; border-radius: 50%; background: color-mix(in srgb, var(--c) 70%, var(--pn)); color: #fff; font: 700 9px/1 var(--mono); letter-spacing: .02em; font-style: normal; overflow: hidden; box-sizing: border-box; }',
      V + ' .ixm img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: var(--pn); }',
      'html:not([data-theme="paper"]) ' + V + ' .ixm img { background: #e8eaee; padding: 9%; box-sizing: border-box; border-radius: 50%; }',   /* round 7c: black crests (ASVEL, Derthona, London) stay visible on Terminal */
      '.v-intl .ixc .inums .inum > i { font: 500 11px/1 var(--mono); letter-spacing: .02em; }',
      V + ' .ixt { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }',
      V + ' .sct { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--sky); border: 1px solid color-mix(in srgb, var(--sky) 50%, transparent); border-radius: 2px; padding: 3px 6px 2px; white-space: nowrap; }',
      V + ' .nbt { margin-left: 7px; font: 600 9.5px/1 var(--mono); letter-spacing: .08em; color: var(--amt); border: 1px solid color-mix(in srgb, var(--am) 50%, transparent); border-radius: 2px; padding: 2px 4px 1px; }',
      V + ' .pnm { display: inline-flex; align-items: center; gap: 8px; } ' + V + ' .pnm .s5 { font: 600 9px var(--mono); color: var(--mu); margin-left: 2px; }',
      V + ' .ha { display: inline-block; width: 22px; font: 11px var(--mono); color: var(--mu); } ' + V + ' .ps { font: 600 11px var(--mono); color: var(--tx2); }',
      '.v-intl .ixlg { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap: 12px; }',
      '.v-intl .ixc { display: grid; gap: 10px; padding: 14px 16px 12px; background: var(--pn); border: 1px solid var(--ln); border-radius: 3px; color: inherit; } .v-intl .ixc:hover { border-color: var(--ln2); background: var(--pn2); }',
      '.v-intl .ixc .hd { display: flex; align-items: baseline; gap: 10px; } .v-intl .ixc .h { font: 600 20px/1.1 var(--sans); letter-spacing: -.01em; } .v-intl .ixc .s { font: 11px var(--mono); color: var(--mu); } .v-intl .ixc .hd .s { margin-left: auto; }',
      '.v-intl .ixc .bar { display: block; height: 3px; background: var(--track); border-radius: 2px; overflow: hidden; } .v-intl .ixc .bar i { display: block; height: 100%; background: var(--am); opacity: .8; }',
      '.v-intl .ixc .in { margin: 2px 0; }',
      '.v-intl .ixw { width: 120px; height: 12px; display: block; } .v-intl .ixw .z { stroke: var(--mu); stroke-width: .6; vector-effect: non-scaling-stroke; } .v-intl .ixw .r { stroke: var(--amt); stroke-width: 2; vector-effect: non-scaling-stroke; } .v-intl .ixw .d { fill: var(--tx); }',
      /* round 6: game cards = the NBA Today card (views/today.js .gc / .tmr), scoped here */
      W + ' .ixgs { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr)); gap: 10px; align-items: start; }',
      W + ' .ixgc { display: block; border: 1px solid var(--ln); background: var(--pn); cursor: pointer; transition: border-color .12s; color: var(--tx); min-width: 0; }',
      W + ' .ixgc:hover { border-color: var(--amln); }',
      W + ' .ixgc .gch { display: flex; align-items: center; gap: 8px; font: 10.5px/1 var(--mono); color: var(--mu); padding: 9px 12px 7px; letter-spacing: .04em; } ' + W + ' .ixgc .gch .sp1 { flex: 1; }',
      W + ' .tmr { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto auto; align-items: center; gap: 0 9px; height: 36px; padding: 0 12px; background: linear-gradient(90deg, color-mix(in srgb, var(--tc) 17%, transparent) 0%, color-mix(in srgb, var(--tc) 4%, transparent) 55%, transparent 80%); }',
      'html[data-theme="paper"] ' + W + ' .tmr { background: linear-gradient(90deg, color-mix(in srgb, var(--tc) 13%, transparent) 0%, color-mix(in srgb, var(--tc) 3%, transparent) 55%, transparent 80%); }',
      W + ' .tmr + .tmr { margin-top: 2px; }',
      W + ' .tmr .nm { font: 600 14px/1.1 var(--sans); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      W + ' .tmr .rec { font: 10.5px/1 var(--mono); color: var(--mu); font-variant-numeric: tabular-nums; }',
      W + ' .tmr .pc { font: 600 14px/1 var(--mono); text-align: right; color: var(--mu); font-variant-numeric: tabular-nums; min-width: 3.2em; } ' + W + ' .tmr .pc.fav { color: var(--tx); }',
      W + ' .tmr .sc { font: 650 17px/1 var(--mono); text-align: right; color: var(--mu); font-variant-numeric: tabular-nums; min-width: 2.2em; } ' + W + ' .tmr.w .sc { color: var(--tx); } ' + W + ' .tmr.lo .nm { color: var(--tx2); }',
      W + ' .ixgc .ln { display: flex; gap: 8px; padding: 8px 12px 9px; font: 10px/1 var(--mono); letter-spacing: .08em; color: var(--mu); text-transform: uppercase; }',
      W + ' .ixgc .flow { display: block; width: calc(100% - 24px); height: 22px; margin: 7px 12px 0; }',
      W + ' .ixgc .tp { display: flex; align-items: center; gap: 8px; margin: 8px 0 0; padding: 8px 12px 9px; border-top: 1px solid var(--ln); min-width: 0; white-space: nowrap; }',
      W + ' .ixgc .tp .pl { font-weight: 550; font-size: 12.5px; color: var(--tx); } ' + W + ' .ixgc .tp .s { font: 10.5px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; }',
      /* league strip (the NBA Today ladder) */
      W + ' .ixl { position: relative; margin: 6px 0 4px; }',
      W + ' .ixl .bd { position: absolute; border-radius: 2px; background: linear-gradient(90deg, color-mix(in srgb, var(--dn) 55%, transparent), color-mix(in srgb, var(--dn) 12%, transparent) 46%, color-mix(in srgb, var(--up) 12%, transparent) 54%, color-mix(in srgb, var(--up) 55%, transparent)); }',
      W + ' .ixl .tk { position: absolute; transform: translateX(-50%); display: grid; place-items: center; font: 600 9.5px/1 var(--mono); color: var(--tx2); letter-spacing: .04em; pointer-events: none; } ' + W + ' .ixl .tk.z { color: var(--tx); }',
      W + ' .ixl .st { position: absolute; width: 1px; margin-left: -.5px; background: color-mix(in srgb, var(--tc) 60%, var(--mu)); opacity: .7; }',
      W + ' .ixl .mk { position: absolute; display: block; line-height: 0; border-radius: 50%; transition: transform .12s; } ' + W + ' .ixl .mk:hover, ' + W + ' .ixl .mk:focus-visible { transform: scale(1.18); z-index: 3; }',
      W + ' .ixl .mk .ixm { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--tc, var(--ln2)) 70%, var(--pn)); }',
      /* tables: the NBA standings wash on identity cells (rows carry --tc from the per-league style) */
      W + ' table.grid tbody td.tc { background: color-mix(in srgb, var(--tc, transparent) var(--tw, 12%), var(--bg)); }',
      W + ' table.grid tbody td.tcf { background: linear-gradient(90deg, color-mix(in srgb, var(--tc, transparent) var(--tw, 12%), transparent), transparent); }',
      'html[data-theme="paper"] ' + W + ' table.grid tbody td:is(.tc, .tcf) { --tw: 8%; }',
      W + ' table.grid tbody td.tc:first-child { box-shadow: inset 3px 0 0 color-mix(in srgb, var(--tc, transparent) 80%, transparent); }',
      W + ' table.grid tbody tr:hover td:is(.tc, .tcf) { --tw: 20%; }',
      W + ' .sd { font: 600 12px var(--mono); color: var(--mu); }',
      W + ' .ixrr { position: relative; display: block; height: 12px; min-width: 110px; } ' + W + ' .ixrr i { position: absolute; top: 0; bottom: 0; } ' + W + ' .ixrr .z { left: 50%; width: 1px; background: var(--mu); opacity: .6; }',
      W + ' .ixrr .rg { top: 4px; bottom: 4px; border-radius: 2px; background: color-mix(in srgb, var(--up) 45%, transparent); } ' + W + ' .ixrr .rg.dn { background: color-mix(in srgb, var(--dn) 45%, transparent); }',
      W + ' .ixrr .d { width: 7px; height: 7px; top: 2.5px; margin-left: -3.5px; border-radius: 50%; background: var(--tx); }',
      /* form strips in tables: wins bright, losses recede (as on the NBA standings) */
      W + ' td .fs.sm > .w { background: color-mix(in srgb, var(--up) 70%, transparent); } ' + W + ' td .fs.sm > .l { background: color-mix(in srgb, var(--dn) 40%, var(--track)); }',
      W + ' td .rk, ' + W + ' td .rk.up, ' + W + ' td .rk.dn { color: var(--tx2); opacity: .75; margin-left: 4px; }',
      W + ' .ctl { display: flex; gap: 10px 18px; flex-wrap: wrap; align-items: center; }',
      W + ' .sel { display: inline-flex; align-items: center; gap: 8px; font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }',
      W + ' .sel select { font: 13px var(--sans); color: var(--tx); background: var(--pn); border: 1px solid var(--ctl); border-radius: 3px; padding: 6px 8px; text-transform: none; letter-spacing: 0; max-width: 260px; }',
      W + ' .ixrbs { display: grid; gap: 2px; } ' + W + ' .ixrb { display: grid; grid-template-columns: 62px minmax(0, 1fr) 46px; align-items: center; gap: 12px; min-height: 22px; font: 11.5px var(--mono); color: var(--mu); }',
      W + ' .ixrb .tr { position: relative; height: 14px; } ' + W + ' .ixrb .tr::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ln2); } ' + W + ' .ixrb .tr i { position: absolute; top: 0; bottom: 0; } ' + W + ' .ixrb .z { width: 1px; background: var(--mu); opacity: .6; }',
      W + ' .ixrb .rg { top: 4px; bottom: 4px; background: color-mix(in srgb, var(--tx2) 22%, transparent); border-radius: 2px; } ' + W + ' .ixrb.c .rg { background: color-mix(in srgb, var(--am) 30%, transparent); } ' + W + ' .ixrb .d { width: 7px; height: 7px; top: 3.5px; margin-left: -3.5px; border-radius: 50%; background: var(--tx2); }',
      W + ' .ixrb.c .d { width: 11px; height: 11px; top: 1.5px; margin-left: -5.5px; background: var(--am); box-shadow: 0 0 0 2px var(--pn); } ' + W + ' .ixrb.p .d { background: transparent; border: 1.5px solid var(--mu); box-sizing: border-box; } ' + W + ' .ixrb .v { text-align: right; color: var(--tx2); font-variant-numeric: tabular-nums; } ' + W + ' .ixrb.c .l { color: var(--amt); font-weight: 600; } ' + W + ' .ixrb.c .v { color: var(--tx); font-weight: 600; }',
      /* team page: four factors (NBA dot strips), form splits, next games */
      W + ' .ffx { font: 11px/1.6 var(--mono); color: var(--mu); margin-top: 10px; display: flex; gap: 4px 16px; flex-wrap: wrap; } ' + W + ' .ffx b { color: var(--tx); font-weight: 600; }',
      W + ' .ixff h3 { margin: 14px 0 2px; font: 700 var(--t-lab) var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); display: flex; justify-content: space-between; } ' + W + ' .ixff h3:first-child { margin-top: 0; } ' + W + ' .ixff h3 span { font-weight: 500; letter-spacing: .06em; text-transform: none; }',
      W + ' .ixfr { display: grid; grid-template-columns: minmax(0, 132px) minmax(60px, 1fr) 42px 46px; gap: 12px; align-items: center; min-height: 34px; border-top: 1px solid var(--ln); }',
      W + ' .ixfr .l { font-size: 13px; line-height: 1.15; min-width: 0; } ' + W + ' .ixfr .l small { display: block; font: 10px var(--mono); color: var(--mu); margin-top: 2px; } ' + W + ' .ixfr .v { font: 600 13px var(--mono); text-align: right; font-variant-numeric: tabular-nums; } ' + W + ' .ixfr .r .rk { margin: 0; font-size: 11px; }',
      W + ' .ixfr .ixsx { position: relative; height: 20px; } ' + W + ' .ixfr .ixsx::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ln2); }',
      W + ' .ixfr .ixsx i { position: absolute; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 50%; background: var(--mu); opacity: .38; } ' + W + ' .ixfr .ixsx u { position: absolute; top: 3px; bottom: 3px; width: 1px; background: var(--tx2); opacity: .55; }',
      W + ' .ixfr .ixsx b { position: absolute; top: 50%; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: var(--am); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--am); z-index: 2; }',
      W + ' .ixfr .ixsx b.up { background: var(--up); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--up); } ' + W + ' .ixfr .ixsx b.dn { background: var(--dn); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--dn); }',
      W + ' #ixmg { margin-top: 12px; }',
      W + ' .ixnx { display: grid; } ' + W + ' .nxr { display: grid; grid-template-columns: 74px 22px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 40px; border-bottom: 1px solid var(--ln); color: inherit; padding: 0 4px; } ' + W + ' .nxr:hover { background: var(--pn2); }',
      W + ' .nxr .dt { font: 600 12px/1.2 var(--mono); color: var(--tx); display: grid; } ' + W + ' .nxr .dt small { font: 10.5px var(--mono); color: var(--mu); font-weight: 400; } ' + W + ' .nxr .tnm span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } ' + W + ' .nxr .orv { font: 600 12.5px var(--mono); text-align: right; white-space: nowrap; }',
      W + ' .nxr .orv .rk { margin-left: 4px; color: var(--tx2); opacity: .75; }',
      W + ' .tpl { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 0 18px; }',
      W + ' .tpr { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 2px; border-bottom: 1px solid var(--ln); cursor: pointer; }',
      W + ' .tpr:hover { background: var(--pn2); } ' + W + ' .tpr .nm { display: grid; min-width: 0; } ' + W + ' .tpr .nm .pl { color: var(--tx); font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } ' + W + ' .tpr .nm small { font: 11px var(--mono); color: var(--mu); } ' + W + ' .tpr .v { font: 600 15px var(--mono); }',
      W + ' .gh { --hca: var(--ln2); --hch: var(--ln2); display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 18px; padding: 18px 20px; margin: 4px 0 22px; background: linear-gradient(90deg, color-mix(in srgb, var(--hca) 12%, var(--pn)) 0%, var(--pn) 45% 55%, color-mix(in srgb, var(--hch) 12%, var(--pn)) 100%); border: 1px solid var(--ln); border-radius: 3px; }',
      W + ' .gh .sd { display: flex; align-items: center; gap: 14px; color: inherit; min-width: 0; } ' + W + ' .gh .sd.r { flex-direction: row-reverse; text-align: right; }',
      W + ' .gh .who { display: grid; min-width: 0; } ' + W + ' .gh .cty { font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); } ' + W + ' .gh .nm { font: 600 20px/1.15 var(--sans); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } ' + W + ' .gh .rec { font: 11px var(--mono); color: var(--mu); }',
      W + ' .gh .big { font: 600 44px/1 var(--mono); letter-spacing: -.04em; margin-left: auto; } ' + W + ' .gh .sd.r .big { margin-left: 0; margin-right: auto; } ' + W + ' .gh .sd.lo .big, ' + W + ' .gh .sd.lo .nm { color: var(--mu); }',
      W + ' .gh .mid { text-align: center; } ' + W + ' .gh .st { font: 600 var(--t-lab) var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx2); margin-bottom: 8px; }',
      W + ' .lsc { border-collapse: collapse; font: 12px var(--mono); font-variant-numeric: tabular-nums; margin: 0 auto; } ' + W + ' .lsc th { font: 600 var(--t-lab) var(--mono); color: var(--mu); padding: 2px 7px; } ' + W + ' .lsc td { padding: 3px 7px; text-align: right; color: var(--tx2); } ' + W + ' .lsc td:first-child { text-align: left; } ' + W + ' .lsc td.t { color: var(--tx); font-weight: 600; } ' + W + ' .lsc td.hiq { color: var(--tx); }',
      W + ' .flw svg { display: block; } ' + W + ' .flw text { font: 10px var(--mono); fill: var(--mu); }',
      W + ' .vs { display: grid; gap: 2px; } ' + W + ' .vsh { display: grid; grid-template-columns: 90px minmax(0, 1fr) 90px; padding-bottom: 6px; } ' + W + ' .vsh span:last-child { text-align: right; justify-self: end; }',
      W + ' .vsr { display: grid; grid-template-columns: 90px minmax(0, 1fr) 90px; align-items: center; gap: 10px; padding: 5px 0; border-bottom: 1px solid var(--ln); }',
      W + ' .vsr .v { font: 12.5px var(--mono); color: var(--tx2); display: grid; } ' + W + ' .vsr .v.r { text-align: right; } ' + W + ' .vsr .v.b { color: var(--tx); font-weight: 600; } ' + W + ' .vsr .v small { font-size: 10.5px; color: var(--mu); font-weight: 400; }',
      W + ' .vsr .bars { display: flex; align-items: center; gap: 6px; position: relative; height: 18px; } ' + W + ' .vsr .bars i { height: 6px; border-radius: 1px; display: block; } ' + W + ' .vsr .bars i.a { background: ' + AC + '; margin-left: auto; } ' + W + ' .vsr .bars i.h { background: ' + HC + '; margin-right: auto; }',
      W + ' .vsr .bars em { font: 600 var(--t-lab) var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); font-style: normal; white-space: nowrap; padding: 0 4px; }',
      W + ' .pfs h4 { margin: 10px 0 4px; font-weight: 400; } ' + W + ' .pfs h4:first-child { margin-top: 0; }',
      W + ' .pf { display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: center; gap: 10px; padding: 6px 2px; border-bottom: 1px solid var(--ln); cursor: pointer; } ' + W + ' .pf:hover { background: var(--pn2); } ' + W + ' .pf .nm { display: grid; min-width: 0; } ' + W + ' .pf .nm .pl { color: var(--tx); font-weight: 550; } ' + W + ' .pf small { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      W + ' .cth { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; } ' + W + ' .cth .s { font: 11px var(--mono); color: var(--mu); margin-left: auto; }',
      W + ' .uph { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; } ' + W + ' .uph h3 { margin: 0; font: 600 17px var(--sans); } ' + W + ' .uph a.nm { color: var(--tx); }',
      V + ' .ixt .snm { display: none; }',
      '@media (max-width: 760px) {',
      '  ' + V + ' .ixt .fnm { display: none; } ' + V + ' .ixt .snm { display: inline; }',
      '  ' + W + ' table.grid :is(th, td):is([data-k="f5"], [data-k="rng"], [data-k="net"], [data-k="lo"]) { display: none; }',
      '  ' + W + ' .gh { grid-template-columns: 1fr; gap: 10px; padding: 14px; } ' + W + ' .gh .sd.r { flex-direction: row; text-align: left; } ' + W + ' .gh .sd.r .big { margin-left: auto; margin-right: 0; } ' + W + ' .gh .mid { order: 3; } ' + W + ' .gh .big { font-size: 34px; }',
      '  ' + W + ' .vsh, ' + W + ' .vsr { grid-template-columns: 72px minmax(0, 1fr) 72px; }',
      '  ' + W + ' .ixrb { grid-template-columns: 58px minmax(0, 1fr) 46px; }',
      '  ' + W + ' .ixgs { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } ' + W + ' .ixgc .gch { padding: 8px 8px 6px; } ' + W + ' .ixgc .tmr { grid-template-columns: 28px minmax(0, 1fr) auto; gap: 0 6px; padding: 0 8px; height: 32px; } ' + W + ' .ixgc .tmr .rec { display: none; }',
      '  ' + W + ' .ixgc .tp { display: none; } ' + W + ' .ixgc .flow { width: calc(100% - 16px); margin: 6px 8px 8px; } ' + W + ' .ixgc .tmr .pc { min-width: 0; } ' + W + ' .ixgc .ln { padding: 7px 8px 8px; }',
      '  ' + V + ' table.grid :is(th, td):is([data-k="home"], [data-k="road"], [data-k="off"], [data-k="def"], [data-k="stl"], [data-k="blk"], [data-k="usg"], [data-k="pace"], [data-k="ph"], [data-k="pri"], [data-k="lo"], [data-k="bmin"], [data-k="clubs"], [data-k="last"], [data-k="src"], [data-k="range"]) { display: none; }',
      '}'
    ].join('\n');
  }
})();
