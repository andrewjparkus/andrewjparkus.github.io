/* College D1 men (PLAN_GL_COLLEGE.md §1–2, phase 3): one view, code 'cbb', dispatching on its args.
     #/cbb                                   Today: next slate with Elo win % and spread, latest results, top teams, conferences
     #/cbb/rankings                          365 teams on the in-house adjusted ratings, Elo, record, conference record
     #/cbb/conf[/<conf>]                     conference list; standings (conference record from the team logs) + team table
     #/cbb/team/<slug>[/schedule|roster|stats|shooting]
     #/cbb/players[/advanced]                board of every player with minutes (index rows; Advanced loads players.js)
     #/cbb/draft                             Prospects: the 2027 draft-class board (stats/draft.js, HS_DRAFT)
     #/cbb/games[/YYYY-MM-DD]                scoreboard by date (date rail); finals from the box files, the rest with Elo forecasts
     #/cbb/game/<gid>[/box|/shots]           line score by halves, flow, team stats, boxes, shot chart; upcoming: Elo forecast
   Plus T.cbbPlayer(root, hpid, tab, ctx): the college player page for #/player/<hpid> (core.js sends HPIDs that have no NBA
   or G League page here), and T.cbbSearch (the College search group).
   Data (stats/cbb/SCHEMA.md), all lazy through T.src: T.statsCBB() index.js (HS_CBB) · T.statsCBBP() players.js (HS_CBBP) ·
   T.statsCBBGames() games.js (HS_CBBGAMES) · T.statsCBBT(slug) t/<slug>.js · T.statsCBBG(gid) g/cNN.js (NN = gid % 64) ·
   T.statsDraft() stats/draft.js (HS_DRAFT).
   Rules: college ratings are on the college scale and say so; they are never translated or set beside NBA numbers. Ages only
   from bd/age. Elo forecasts are shown as made, never graded; no market numbers.
   Logos and faces (round 5, W1): a team is its ESPN logo (a.espncdn.com combiner, 500-dark on Terminal, 500 on Paper; the
   viewer's browser loads it, img.xim) over its monogram, which shows when the logo fails; colours come from stats/brand.js
   (HS_BRAND.cbb [color, alt, ui dark, ui paper, src], export_faces.py + brand_overrides.csv) and fall back to HS_CBB color/alt.
   A player is UI.face(HPID, …, {league: 'cbb'}): ESPN headshots from stats/faces.js, initials on the team colour underneath.
   Styles: a frozen copy of the G League view's round-6 card / hero rules (GLB, .v-cbb) plus the NBA pages' own parts re-scoped here
   (round 7: slate cards from today.js, four factors / ladder / next up from team.js, seed strip and colour wash from standings.js).
   Round 7 also adds #/cbb/bracket (Bracketology) and the team page's NCAA tournament block, read from team.elo (export_cbb.py). */
(function () {
  'use strict';
  var esc = T.esc, D = T.DASH, MIN = T.MINUS, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SCALE = 'college scale', HC = 'var(--am)', AC = 'var(--sky)';
  var C = { gp: 0, gs: 1, min: 2, pts: 3, reb: 4, oreb: 5, dreb: 6, ast: 7, stl: 8, blk: 9, tov: 10, pf: 11, fgm: 12, fga: 13, tpm: 14, tpa: 15, ftm: 16, fta: 17 };
  var ZK = ['rim', 'paint', 'mid', 'c3', 'ab3'];
  var AK0 = ['ts', 'efg', 'usg', 'ast_pct', 'tov_pct', 'orb_pct', 'drb_pct', 'tpar', 'ftr', 'fg3', 'ft', 'pts40', 'reb40', 'ast40', 'stl40', 'blk40', 'tov40', 'mpg'];
  var POS5 = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center' }, G3 = { PG: 'G', SG: 'G', SF: 'F', PF: 'F', C: 'C' };
  var ST = { conf: '', pconf: '', ppos: '', pmin: '10', page: 'all', pq: '', dpos: '', dp: '', gmode: 'dots', pmode: 'dots', tmode: 'dots', tply: '' };   // view state kept across pages (not in the URL)

  /* ================= loaders (lazy, cached; cleared by T.cbbReset on a data refresh) ================= */
  var CB = null, BR = null, CP = null, GM = null, DR = null, TF = {}, GC = {}, LD = {};
  window.HS_CBBT = function (slug, o) { TF[slug] = o; };
  window.HS_CBBG = function (k, o) { Object.keys(o || {}).forEach(function (g) { GC[g] = o[g]; }); };
  function ld(path) { return LD[path] || (LD[path] = T.src(path, T.rev ? T.rev() : '').then(function () { return true; }, function () { delete LD[path]; return false; })); }
  var Q = {};   // pending index-file loads by global name
  function once(name, path, prep) {
    return function () {
      if (window[name] && window[name]._ok) return Promise.resolve(window[name]);
      return Q[name] || (Q[name] = ld(path).then(function () { Q[name] = null; var v = window[name] || null; if (v && !v._ok) { if (prep) prep(v); v._ok = 1; } return v; }));
    };
  }
  T.statsCBB = function () { return Promise.all([idx(), br()]).then(function (r) { var nw = CB !== r[0]; CB = r[0]; BR = r[1] && r[1].cbb || null; if (nw) tcCss(); return CB; }); };
  var idx = once('HS_CBB', 'stats/cbb/index.js', prep);
  var br = once('HS_BRAND', 'stats/brand.js', null);   // export_faces.py: fixed team colours + theme ui colours (optional)
  T.statsCBBP = function () { return pl().then(function (v) { CP = v; return v; }); };
  var pl = once('HS_CBBP', 'stats/cbb/players.js', null);
  T.statsCBBGames = function () { return gm().then(function (v) { GM = v; return v; }); };
  var gm = once('HS_CBBGAMES', 'stats/cbb/games.js', gprep);
  T.statsDraft = function () { return dr().then(function (v) { DR = v; return v; }); };
  var dr = once('HS_DRAFT', 'stats/draft.js', null);
  T.statsCBBNow = function () { return CB; };
  /* one team file; the slug must be a D1 team (it becomes a file path) */
  T.statsCBBT = function (slug) {
    if (TF[slug]) return Promise.resolve(TF[slug]);
    return T.statsCBB().then(function (B) { if (!B || !B.teams[slug]) return null; return ld('stats/cbb/t/' + slug + '.js').then(function () { return TF[slug] || null; }); });
  };
  function chunkOf(gid) { return 'stats/cbb/g/c' + ('0' + (Number(gid) % 64)).slice(-2) + '.js'; }
  T.statsCBBG = function (gid) {
    gid = String(gid == null ? '' : gid); if (!/^\d{1,12}$/.test(gid)) return Promise.resolve(null);
    if (GC[gid]) return Promise.resolve(GC[gid]);
    return ld(chunkOf(gid)).then(function () { return GC[gid] || null; });
  };
  function loadGs(gids) { var ch = {}; gids.forEach(function (g) { if (!GC[g]) ch[chunkOf(g)] = 1; }); return Promise.all(Object.keys(ch).map(ld)); }
  T.cbbReset = function () {
    CB = CP = GM = DR = null; TF = {}; GC = {}; LD = {}; Q = {};
    window.HS_CBB = window.HS_CBBP = window.HS_CBBGAMES = window.HS_DRAFT = null;
  };
  T.cbbLive = function () { var c = T.LEAGUES.filter(function (l) { return l.k === 'cbb'; })[0]; return !!(c && c.href && !c.soon); };
  /* round 7: Bracketology joins the college nav after Conferences (the nav array lives in core.js; added here so no shared edit) */
  (function () { var c = T.LEAGUES.filter(function (l) { return l.k === 'cbb'; })[0]; if (c && c.nav && !c.nav.some(function (x) { return x[0] === 'cbb/bracket'; })) { var i = c.nav.map(function (x) { return x[0]; }).indexOf('cbb/conf'); c.nav.splice(i < 0 ? c.nav.length : i + 1, 0, ['cbb/bracket', 'Bracketology', '#/cbb/bracket']); } })();

  /* index: lean player rows read by pcols name (columns may be added), team slugs on the records */
  function prep(B) {
    B.slugs = Object.keys(B.teams); B.nT = B.slugs.length;
    B.slugs.forEach(function (s) { var t = B.teams[s]; t.slug = s; t.full = t.n + (t.nick ? ' ' + t.nick : ''); });
    var ix = {}; (B.pcols || []).forEach(function (k, i) { ix[k] = i; });
    var g = function (r, k) { return ix[k] == null ? null : r[ix[k]]; };
    B.PL = Object.keys(B.players).map(function (h) {
      var r = B.players[h], o = { h: h }; ['e', 'n', 't', 'pos', 'ht', 'yr', 'gp', 'mpg', 'ppg', 'rpg', 'apg', 'ts', 'net', 'rk', 'pb', 'pb5', 'pbp'].forEach(function (k) { o[k] = g(r, k); });
      o.p5 = pos5(o); o.g3 = o.p5 ? G3[o.p5] : posG(o.pos); return o;
    });
    B.byH = {}; B.PL.forEach(function (p) { B.byH[p.h] = p; });
    B.nR = B.PL.filter(function (p) { return num(p.net); }).length;
    var lgv = {}; ['ortg', 'drtg', 'pace', 'efg', 'tov_pct', 'orb_pct', 'ftr', 'oefg', 'otov_pct', 'oorb_pct', 'oftr', 'fg3', 'tpar', 'net'].forEach(function (k) {
      var a = B.slugs.map(function (s) { return B.teams[s].adv && B.teams[s].adv[k]; }).filter(num); lgv[k] = a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null;
    });
    B.avg = lgv;
  }
  /* position: pb5 (in-house blend, PG…C) when present, else from pb, else the CBD listing */
  function pos5(o) { if (o.pb5 && POS5[o.pb5]) return o.pb5; var b = o.pb; return num(b) ? (b < 1.5 ? 'PG' : b < 2.5 ? 'SG' : b < 3.5 ? 'SF' : b < 4.5 ? 'PF' : 'C') : null; }
  function posG(p) { p = String(p || ''); return /guard/i.test(p) ? 'G' : /forward/i.test(p) ? 'F' : /center/i.test(p) ? 'C' : ''; }
  function posS(o) { return pos5(o) || posG(o.pos) || ''; }
  function posL(o) { var p = pos5(o); return p ? POS5[p] : o.pos && !/not available/i.test(o.pos) ? o.pos : ''; }
  function posTip(o) { return num(o.pb) ? 'Position on a 1 (point guard) to 5 (center) scale: ' + T.fx(o.pb, 1) + (o.pbsd ? ' ± ' + T.fx(o.pbsd, 1) : '') + (o.pbp ? ' (estimate from ' + (o.pbp > 1 ? o.pbp + ' seasons ago' : 'last season') + ')' : '') : o.pos ? 'Listed position: ' + o.pos : ''; }
  /* games.js rows as objects; non-D1 codes arrived as bare ESPN ids on 6 Dec (the box files use x<id>), so both are normalised */
  function gprep(G) {
    var c = {}; G.cols.forEach(function (k, i) { c[k] = i; });
    var nx = function (s) { s = String(s == null ? '' : s); return /^\d+$/.test(s) ? 'x' + s : s; };
    G._g = G.rows.map(function (r) { return { gid: String(r[c.id]), date: r[c.date], tip: r[c.tip], home: nx(r[c.home]), away: nx(r[c.away]), st: r[c.status], hs: r[c.hs], as: r[c.as], p: r[c.p_home], sp: r[c.spread], n: !!r[c.neutral], cg: !!r[c.conf_game], note: r[c.note] || '', m5: c.m5 == null ? null : r[c.m5], tot: c.tot == null ? null : r[c.tot], poss: c.poss == null ? null : r[c.poss], ot: c.ot == null ? null : r[c.ot], top: c.top == null ? null : r[c.top], fl: c.fl == null ? null : r[c.fl] }; });
    G._id = {}; G._d = {};
    var wl = {};   /* round 7c: each side's record after each final (the result cards' W-L, as the NBA cards) */
    G._g.filter(function (g) { return num(g.hs) && num(g.as) && g.st === 'final'; }).sort(function (a, b) { return (a.date + (a.tip || '')).localeCompare(b.date + (b.tip || '')); }).forEach(function (g) {
      [[g.home, g.hs > g.as], [g.away, g.as > g.hs]].forEach(function (x) { var r = wl[x[0]] = wl[x[0]] || [0, 0]; r[x[1] ? 0 : 1]++; (g.rec = g.rec || {})[x[0]] = r[0] + '-' + r[1]; });
    });
    G._g.forEach(function (g) { G._id[g.gid] = g; (G._d[g.date] = G._d[g.date] || []).push(g); });
    G.dates = Object.keys(G._d).sort();
    G.nd1 = G.nd1 || {};
  }
  function fromBox(gid, x) { return { gid: String(gid), date: x.date, tip: x.tip, home: x.home, away: x.away, st: 'final', hs: x.hs, as: x.as, p: null, sp: null, n: !!x.n, cg: false, note: '' }; }

  /* ================= helpers ================= */
  function num(v) { return v != null && !isNaN(v) && isFinite(v); }
  /* age from a birth date: verified, or one source (Andrew, 6 Dec) = quiet dotted underline + tip; never estimated */
  var A1 = 'One source; not yet confirmed by a second', AGE_TIP = 'From birth dates, verified or from one source (dotted underline). Blank when there is none; never estimated.';
  function ageH(v, r) { return !num(v) ? D : r && (r.bd1 || r.a1) ? '<span class="a1" data-tip="' + A1 + '">' + T.fx(v, 1) + '</span>' : T.fx(v, 1); }
  function f1(v) { return T.fx(v, 1); }
  function pc0(p) { return num(p) ? Math.round(p * 100) + '%' : D; }
  function pcS(p) { return !num(p) ? D : p >= 0.995 ? '&gt;99%' : p < 0.005 ? '&lt;1%' : Math.round(p * 100) + '%'; }   // round 7c: win % never prints 0% or 100%
  function pg(tot, k) { return tot && tot[0] ? tot[C[k]] / tot[0] : null; }
  function sd(iso) { return iso ? +iso.slice(8, 10) + ' ' + MON[+iso.slice(5, 7) - 1] : D; }
  function tipZ(s) { s = String(s || ''); return !s ? '' : /Z$/.test(s) ? s : s.length === 16 ? s + ':00Z' : s + 'Z'; }
  function rNote(B) { var s = String(B.meta.r_status || '').replace(/^exploratory:\s*/i, ''); return 'Ratings are exploratory' + (s ? ' (' + esc(s) + ')' : '') + (B.meta.r_adj ? '; schedule-adjusted' : ''); }
  function tip(s) { var t = T.tipET(tipZ(s)); return t === '12:00am' ? '' : t; } // ponytail: midnight ET is the feed's TBD placeholder
  function word(n) { return ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function fit(list) { for (var i = 0; i < list.length; i++) if (String(list[i]).replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, 'x').length <= 90) return list[i]; return list[list.length - 1]; }
  function pctIn(s, v) { if (!num(v) || !s.length) return null; var n = 0; s.forEach(function (x) { if (x < v) n++; else if (x === v) n += 0.5; }); return n / s.length * 100; }
  function page(o) { o.league = 'cbb'; return T.page(o); }
  /* odds as the NBA standings print them (>99%, <1%, 0) and their sequential accent heat (views/standings.js ODDS_HEAT) */
  function pcO(v) { return !num(v) ? D : v >= 0.995 && v < 1 ? '&gt;99%' : v > 0 && v < 0.005 ? '&lt;1%' : v <= 0 ? '0' : v >= 1 ? '100%' : Math.round(v * 100) + '%'; }
  function oddsCol(k, l, tip, hi, g) { return { k: k, l: l, num: 1, tip: tip, g: g, fmt: pcO, heat: { domain: [0, hi || 1], seq: true, max: 34, gamma: 1.1 } }; }
  /* Elo season-sim tournament fields (export_cbb.py round 7; team.elo, 0-100) as 0-1 fractions; null when the build predates them */
  var RNDS = [['r32', 'Round of 32', 'Wins a first-round game (an Opening Round win alone does not count)'], ['s16', 'Sweet 16', ''], ['e8', 'Elite 8', ''], ['f4', 'Final Four', ''], ['fin', 'Final', 'Plays in the national final'], ['title', 'Title', 'Wins the national title']];
  function tour(t) {
    var e = t && t.elo; if (!e || !num(e.ncaa)) return null;
    var f = function (v) { return num(v) ? v / 100 : null; }, o = { ncaa: f(e.ncaa), auto: f(e.auto), atl: f(e.atl), seed: num(e.seed) && e.ncaa > 0 ? e.seed : null, sd: e.sd ? e.sd.map(f) : null, el: e.el !== 0 };
    RNDS.forEach(function (r) { o[r[0]] = f(e[r[0]]); });
    o.has = !!(o.sd && num(o.r32)); return o;
  }
  function ht(inch) { if (!num(inch) || inch < 50) return ''; var f = Math.floor(inch / 12), r = Math.round((inch - f * 12) * 4) / 4, w = Math.floor(r), q = r - w; if (w === 12) { f++; w = 0; } return f + '-' + w + (q === 0.25 ? '¼' : q === 0.5 ? '½' : q === 0.75 ? '¾' : ''); }
  function yrTip() { return 'College seasons on record, counting this one (1 = first). Not the eligibility class.'; }
  function scaleTag() { return '<span class="sct" data-tip="College player ratings are on the college scale: points per 100 possessions against an average D1 player, adjusted for schedule (each team\'s in-house adjusted rating is spread over its players, so power-conference players rate higher). They are not comparable with NBA or G League ratings.">' + SCALE + '</span>'; }
  function eloAsof(B) { return UI.asof(String(B.meta.elo_asof || '').slice(0, 10), 'Elo as of '); }
  function boxAsof(B, pre) { return UI.asof(B.meta.through, pre == null ? 'thru ' : pre); }
  function todayET() { try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  /* played = has a final, or its day is over (before today, Eastern) or inside the box feed. A played game without a score is 'awaiting box score', never a forecast. */
  function played(g) { return g.st === 'final' || g.date <= CB.meta.through || g.date < todayET(); }
  function nextDay(G) { var t = todayET(); return G.dates.filter(function (d) { return d >= t && G._d[d].some(function (g) { return !played(g); }); })[0] || null; }
  /* v5 game model (in-house): margin + total -> a score line. m5 = home margin. {txt, sc, tot, poss} or null. */
  function model(g) {
    if (g && num(g.m5) && !num(g.tot) && !(d1(g.home) && d1(g.away))) {   // a non-D1 side: margin only (no total)
      var fv = g.m5 >= 0 ? g.home : g.away, mg = Math.abs(g.m5), sm = mg < 0.5 ? 'even' : abbr(fv) + ' by ' + Math.round(mg);   // round 7c: whole points on every page (G9: never 'X by 1.8')
      return { fav: fv, mo: true, mg: mg, sc: sm, txt: 'Model ' + sm + ' · margin only, no total' };
    }
    if (!g || !num(g.m5) || !num(g.tot)) return null;
    var hw = g.m5 >= 0, a = Math.abs(g.m5), w = Math.round((g.tot + a) / 2), l = Math.round((g.tot - a) / 2), fav = hw ? g.home : g.away;
    var sc = (w === l ? 'even ' : abbr(fav) + ' ') + w + '–' + l;
    return { fav: fav, nd: !(d1(g.home) && d1(g.away)), w: w, l: l, sc: sc, tot: Math.round(g.tot), poss: num(g.poss) ? Math.round(g.poss) : null, txt: 'Model ' + sc + ' · total ' + Math.round(g.tot) + (num(g.poss) ? ' · ' + Math.round(g.poss) + ' possessions' : '') };
  }
  var MTIP = 'In-house game model, before tip: expected score from its margin and total, with expected possessions. Shown as made, never graded.';
  var NMTIP = 'Non-D1 opponent: expected margin only, on the in-house points scale. The D1 side is its in-house rating as of the game; the opponent is rated from its own games against D1 teams (started from a D2, D3 or other-division prior). No total: nothing rates a non-D1 team\u2019s pace. Shown as made, never graded.';
  var NTTIP = 'Non-D1 opponent: expected score from the in-house margin, total and possessions, before tip. The opponent is rated from its games against D1 teams and the points scored in its own games, so these run less accurate than D1 against D1 (2025-26 average miss: total 14.6 points against 13.7, possessions 4.6 against 3.7). Shown as made, never graded.';
  function mtip(md) { return md && md.mo ? NMTIP : md && md.nd ? NTTIP : MTIP; }
  /* no model line because one side is not D1 (the model rates D1 teams only; no rating is invented for the other side) */
  function nd1g(g) { return !!g && !num(g.m5) && !(d1(g.home) && d1(g.away)); }
  var NDL = 'non-D1 opponent', NDTIP = 'This non-D1 opponent has no rating yet (non-D1 teams are rated from their games against D1 teams), so there is no model margin.';
  function mNote(g) { var md = model(g); return md ? '<p class="note cbml" data-tip="' + mtip(md) + '">' + esc(md.txt) + ' <span>· before tip, as made</span></p>' : nd1g(g) ? '<p class="note cbml" data-tip="' + NDTIP + '">Model: ' + NDL + '</p>' : ''; }
  /* table rows with data-href take keyboard focus (Tab, then Enter opens: core.js keys). Re-applied when the table sorts or filters. */
  function rowKeys(root, stops) {
    var tb = root && root.querySelector('table'); if (!tb) return;
    var set = function () { tb.querySelectorAll('tr[data-href]:not([tabindex])').forEach(function (r) { r.setAttribute('tabindex', '0'); }); };
    set();
    if (window.MutationObserver) { var mo = new MutationObserver(set); mo.observe(tb, { childList: true, subtree: true }); if (stops) stops.push(function () { mo.disconnect(); }); }
  }

  /* ---------- teams: monogram in the team's colours ---------- */
  function tm(s) { return CB && CB.teams[s] || null; }
  function d1(s) { return !!tm(s); }
  function ndr(s) { return !tm(s) && GM && GM.nd1r && GM.nd1r[s] || null; }   // round 7c: [pts vs an average D1 team, division, as of]
  function ndiv(s) { var r = ndr(s); return r && /^D[23]$/.test(r[1] || '') ? r[1] : 'non-D1'; }
  var DIVN = { D2: 'Division II', D3: 'Division III' };
  function tname(s) { var t = tm(s); return t ? t.n : (GM && GM.nd1 && GM.nd1[s]) || 'Non-D1 opponent'; }
  function abbr(s) { var t = tm(s); if (t) return t.abbr; var w = tname(s).replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean); return (w.length > 1 ? w.slice(0, 3).map(function (x) { return x.charAt(0); }).join('') : (w[0] || 'ND').slice(0, 4)).toUpperCase(); }
  function tHref(s, tab) { return '#/cbb/team/' + encodeURIComponent(s) + (tab ? '/' + tab : ''); }
  function cHref(c) { return '#/cbb/conf/' + encodeURIComponent(c); }
  function rgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lumi(h) { var c = rgb(h); if (!c) return 0.5; c = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { var x = lumi(a), y = lumi(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function inkOn(t) { if (rgb(t.alt) && contrast(t.color, t.alt) >= 3) return t.alt; return contrast(t.color, '#ffffff') >= contrast(t.color, '#111111') ? '#ffffff' : '#111111'; }
  /* brand colours: {color, alt} (HS_BRAND fixes over ESPN's); tcol = the readable wash / line colour for the current theme */
  function bc(s) { var t = tm(s), b = BR && BR[s]; return b ? { color: b[0], alt: b[1] } : t ? { color: t.color, alt: t.alt } : null; }
  function tcol(s) { var b = BR && BR[s]; if (b) return T.theme() === 'paper' ? b[3] : b[2]; var t = tm(s); return t && rgb(t.color) ? t.color : null; }
  /* ESPN logo url (combiner, sized for the box) for the theme; dark = the 500-dark variant */
  function lurl(t, px, dark) { var w = px <= 24 ? 48 : px <= 48 ? 96 : px <= 96 ? 192 : 256; return 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/ncaa/' + (dark ? '500-dark' : '500') + '/' + t.id + '.png&w=' + w + '&h=' + w; }
  /* a D1 team's logo over its monogram (the monogram shows only when both logo variants fail) */
  function logo(s, px) {
    var t = tm(s); if (!t || !t.id) return mark(s, px);
    var dk = T.theme() !== 'paper', a = lurl(t, px, dk), b = lurl(t, px, !dk);
    return '<span class="cbl" style="width:' + px + 'px;height:' + px + 'px">' + mark(s, px) + '<img class="xim" loading="lazy" decoding="async" alt="" src="' + esc(a) + '" data-fb="' + esc(b) + '" data-ll="' + esc(lurl(t, px, false)) + '" data-ld="' + esc(lurl(t, px, true)) + '"></span>';
  }
  /* theme switch: re-point every college logo at the other variant (core.js swaps only data: logos) */
  document.addEventListener('themechange', function (e) {
    var dk = e.detail !== 'paper';
    document.querySelectorAll('.cbl img.xim[data-ld]').forEach(function (im) { var u = im.getAttribute(dk ? 'data-ld' : 'data-ll'); if (u && im.getAttribute('src') !== u) { im.setAttribute('data-fb', im.getAttribute(dk ? 'data-ll' : 'data-ld')); im.setAttribute('src', u); } });
    tcCss();
  });
  /* team-colour wash on table identity cells (NBA standings idiom): one --tc rule per team row, rebuilt for the theme */
  function tcCss() {
    var s = document.getElementById('css-cbb-tc') || document.head.appendChild(document.createElement('style')); s.id = 'css-cbb-tc';
    s.textContent = CB ? CB.slugs.map(function (k) { var c = tcol(k); return c ? '.v-cbb .tcw tr[data-href="' + tHref(k) + '"],.v-cbb .tcw [data-tc="' + k + '"]{--tc:' + c + '}' : ''; }).join('\n') : '';
  }
  function mark(s, px) {
    var t = tm(s); px = px || 20;
    var n = px >= 40 ? 4 : px >= 22 ? 3 : 2, txt = String(t ? t.abbr || t.n : s ? abbr(s) : '').replace(/[^A-Za-z0-9&]/g, '').slice(0, n);   // a non-D1 crest gets its initials too
    var fs = Math.max(7, Math.round(px * (txt.length <= 2 ? 0.4 : txt.length === 3 ? 0.33 : 0.27)));
    var c = bc(s), st = 'width:' + px + 'px;height:' + px + 'px;font-size:' + fs + 'px' + (c && rgb(c.color) ? ';background:' + c.color + ';color:' + inkOn(c) : '');
    return '<i class="cbm' + (t ? '' : ' nd') + (px >= 40 ? ' big' : '') + '" style="' + st + '" data-m="' + esc(txt) + '" aria-hidden="true"></i>';   // letters drawn by CSS: decorative, not a team-name text node
  }
  /* a team inline (the shared .tnm look): monogram + school; name: false -> monogram + ABBR; non-D1 opponents are plain text */
  function tl(s, o) {
    o = o || {}; var t = tm(s), px = o.px || 20;
    if (!t) return '<span class="tnm nd" title="Not a D1 team">' + mark(null, px) + '<span>' + esc(o.name === false ? abbr(s) : tname(s)) + '</span></span>';
    var inner = logo(s, px) + (o.name === false || o.code ? '<b>' + esc(t.abbr) + '</b>' : '') + (o.name === false ? '' : '<span>' + esc(o.name === 'full' ? t.full : t.n) + '</span>');
    return o.link === false ? '<span class="tnm">' + inner + '</span>' : '<a class="tnm" href="' + tHref(s) + '" title="' + esc(t.full) + '">' + inner + '</a>';
  }
  function crest(s, px) {
    var col = tcol(s) || 'var(--mu)';
    return '<span class="crest cbc" style="width:' + px + 'px;height:' + px + 'px;--tc:' + col + '">' + logo(s, Math.round(px * 0.78)) + '</span>';
  }
  /* the big faint logo behind a team header (as the NBA team page) */
  function wmark(html, s) { var t = tm(s); if (!t || !t.id) return html; var dk = T.theme() !== 'paper'; return html.replace(/^<header class="ph wash"([^>]*)>/, function (a) { return a + '<span class="cbl wmw"><img class="xim wm" alt="" src="' + esc(lurl(t, 256, dk)) + '" data-fb="' + esc(lurl(t, 256, !dk)) + '" data-ll="' + esc(lurl(t, 256, false)) + '" data-ld="' + esc(lurl(t, 256, true)) + '"></span>'; }); }
  function cfl(c) { return c ? '<a class="cfl" href="' + cHref(c) + '">' + esc(c) + '</a>' : D; }
  /* ---------- players: headshot (UI.face, ESPN via stats/faces.js) over initials on the team colour; links only for players with a page ---------- */
  function pface(name, s, px, o, h) {
    o = o || {}; var t = tm(s), dk = T.theme() !== 'paper';
    return UI.face(h ? { id: h, n: name } : { n: name }, px, { round: o.round, league: 'cbb', col: tcol(s), logo: px >= 40 && !!(t && t.id), badge: t && t.id ? lurl(t, 40, dk) : null });
  }
  function has(h) { if (!h) return false; if (CB && CB.players[h]) return true; var w = T.who && T.who(h); return !!(w && T.hasPage(w.nba[0])); }
  function phref(h, tab) { return has(h) ? T.purl(h, tab) : null; }
  function plink(h, name, tab) { return has(h) ? '<a class="pl" href="' + T.purl(h, tab) + '">' + esc(name) + '</a>' : '<span class="pl">' + esc(name) + '</span>'; }
  /* ---------- games ---------- */
  function elo(g) {   // games.js forecast, from the favourite's side: {fav, p, sp (spread magnitude, null when the spread favours the other side)}
    if (!num(g.p)) return null; var hf = g.p >= 0.5, fav = hf ? g.home : g.away, spf = num(g.sp) ? (g.sp < 0 ? g.home : g.sp > 0 ? g.away : fav) : null;
    return { fav: fav, dog: hf ? g.away : g.home, p: hf ? g.p : 1 - g.p, sp: num(g.sp) ? (spf === fav ? -Math.abs(g.sp) : Math.abs(g.sp)) : null };
  }
  function spTxt(v) { return !num(v) ? D : Math.abs(v) < 0.05 ? 'PK' : (v < 0 ? MIN : '+') + Math.abs(v).toFixed(1); }
  function gmsc(r) { return r.pts + 0.4 * r.fgm - 0.7 * r.fga - 0.4 * (r.fta - r.ftm) + 0.5 * r.reb + r.stl + 0.7 * r.ast + 0.7 * r.blk - r.tov; }
  function boxRows(Gm, s) { var b = Gm && Gm.box && Gm.box[s]; return b ? b.map(function (r, i) { var o = { i: i, h: r[0], name: r[1], st: r[2], min: r[3], pts: r[4], reb: r[5], ast: r[6], stl: r[7], blk: r[8], tov: r[9], fgm: r[10], fga: r[11], tpm: r[12], tpa: r[13], ftm: r[14], fta: r[15], s: s }; o.gs = gmsc(o); return o; }) : []; }
  function top1(Gm) { var all = []; if (!Gm || !Gm.box) return null; Object.keys(Gm.box).forEach(function (s) { all = all.concat(boxRows(Gm, s)); }); return all.sort(function (a, b) { return b.gs - a.gs; })[0] || null; }
  function line3(r) { return r.pts + ' pts · ' + r.reb + ' reb · ' + r.ast + ' ast'; }
  function otTag(q) { var n = q && q[0] ? q[0].length : 0; return n > 3 ? ' · ' + (n - 2) + 'OT' : n === 3 ? ' · OT' : ''; }
  function topOf(g) { var x = GC[g.gid]; if (x) return top1(x); var t = g.top; return t ? { s: t[0] ? g.away : g.home, h: t[1], name: t[2], pts: t[3], reb: t[4], ast: t[5], gs: t[6] } : null; }
  function otOf(g) { var x = GC[g.gid]; return x && x.q ? otTag(x.q) : g.ot > 1 ? ' · ' + g.ot + 'OT' : g.ot === 1 ? ' · OT' : ''; }
  function score(g) { var x = GC[g.gid]; return x ? { hs: x.hs, as: x.as, G: x } : g.st === 'final' && num(g.hs) ? { hs: g.hs, as: g.as, G: null } : null; }
  function quality(g) { var a = tm(g.away), h = tm(g.home); return (a && a.adj ? a.adj.net : -60) + (h && h.adj ? h.adj.net : -60); }
  function formOf(log, n) { return (log || []).slice(-(n || 10)).map(function (r) { return { won: r[4] === 'W', href: '#/cbb/game/' + r[0], tip: r[4] + ' ' + r[5] + '–' + r[6] + (r[3] === 'H' ? ' vs ' : r[3] === 'N' ? ' vs ' : ' @ ') + abbr(r[2]) + ' · ' + T.day(r[1]) }; }); }
  function zoneObj(z) { var o = {}; ZK.forEach(function (k, i) { o[k] = [z ? z[2 * i] || 0 : 0, z ? z[2 * i + 1] || 0 : 0]; }); return o; }
  function zoneOf(shots) { var z = {}; ZK.forEach(function (k) { z[k] = [0, 0]; }); shots.forEach(function (s) { var e = z[ZK[s[3]]]; if (e) { e[1]++; if (s[2]) e[0]++; } }); return z; }
  function share(z, keys) { var n = 0, m = 0; ZK.forEach(function (k) { n += (z[k] || [0, 0])[1]; }); keys.forEach(function (k) { m += (z[k] || [0, 0])[1]; }); return n ? m / n * 100 : 0; }
  /* the shot map with college lines: a 12-ft lane and the 22-ft 1¾-in arc (21-ft 7¾-in in the corners) in place of the NBA's */
  var NBA_ARC = '<path d="M-220 47.5V-89.5A237.5 237.5 0 0 1 220 -89.5V47.5"/>', NBA_LANE = '<rect x="-80" y="-142.5" width="160" height="190"/>';
  var COL_ARC = '<path d="M-216.5 47.5V-46.8A221.5 221.5 0 0 1 216.5 -46.8V47.5"/>';
  function court(o) { return UI.court(o).replace(NBA_ARC, COL_ARC).replace(NBA_LANE, ''); }

  /* ================= router ================= */
  css();
  T.view('cbb', { title: 'College', league: 'cbb', hidden: !T.cbbLive(), nav: navOf, render: render });
  /* scores strip (core.js T.stripSrc): the day's best 16 games by quality, last results day + next slate */
  T.stripSrc.cbb = function () {   // ponytail: top 16 per day; D1 days run to ~150 games, 'All games ›' has the rest
    return Promise.all([T.statsCBB(), T.statsCBBGames()]).then(function (r) {
      var B = r[0], G = r[1]; if (!B || !G) return null;
      var last = G.dates.filter(function (d) { return d <= B.meta.through; }).pop(), nd = nextDay(G), days = [];
      var gc = function (g, x) { return { href: '#/cbb/game/' + g.gid, h: abbr(g.home), a: abbr(g.away), hs: x ? null : g.hs, as: x ? null : g.as, x: x, hl: logo(g.home, 16), al: logo(g.away, 16) }; };
      var best = function (l) { return l.sort(function (a, b) { return quality(b) - quality(a); }).slice(0, 16); };
      var fl = last ? best((G._d[last] || []).filter(function (g) { return num(g.hs) && num(g.as); })) : [];
      if (fl.length) days.push({ k: 'Final', d: last, href: '#/cbb/games/' + last, g: fl.map(function (g) { return gc(g); }) });
      var ul = nd ? best((G._d[nd] || []).filter(function (g) { return !played(g); })).sort(function (a, b) { return String(a.tip || '').localeCompare(String(b.tip || '')); }) : [];
      if (ul.length) days.push({ k: 'Next', d: nd, href: '#/cbb/games/' + nd, g: ul.map(function (g) { var e = elo(g), t = tip(g.tip); return gc(g, [t, e && num(e.sp) ? esc(abbr(e.fav)) + ' ' + spTxt(e.sp) : ''].filter(Boolean).join(' · ') || 'Time TBA'); }) });
      return { label: 'NCAA', tip: 'College (D1) scores: the best games of the last results day and the next slate', all: '#/cbb/games', days: days };
    });
  };
  function navOf(a) { var k = a[0]; return /^(rankings|players|games|draft|bracket)$/.test(k) ? 'cbb/' + k : k === 'conf' ? 'cbb/conf' : k === 'team' ? 'cbb/rankings' : k === 'game' ? 'cbb/games' : 'cbb'; }
  function render(root, args, ctx) {
    var a = args || [], stops = [], alive = true;
    root.innerHTML = page({ crumbs: ['College'], title: 'College basketball', sub: '<span>Loading…</span>' }) + UI.skel(300);
    T.statsCBB().then(function (B) {
      if (!alive || !T.active(root)) return;
      if (!B) { root.innerHTML = page({ crumbs: ['College'], title: 'College basketball' }) + UI.empty('College data is not in this build', 'stats/cbb/index.js is missing.'); return; }
      var X = { B: B, root: root, ctx: ctx, stops: stops, alive: function () { return alive && T.active(root); } };
      try {
        if (!a.length) today(X);
        else if (a[0] === 'rankings') rankings(X);
        else if (a[0] === 'conf') a[1] ? conference(X, a[1]) : confList(X);
        else if (a[0] === 'team') team(X, a[1], a[2]);
        else if (a[0] === 'players') players(X, a[1]);
        else if (a[0] === 'draft') draft(X);
        else if (a[0] === 'bracket') bracket(X);
        else if (a[0] === 'games') gamesPage(X, a[1]);
        else if (a[0] === 'game') game(X, a[1], a[2]);
        else root.innerHTML = page({ crumbs: ['Not found'], title: 'Page not found' }) + UI.empty('No college page here', 'Try <a class="am" href="#/cbb">College Today</a>.');
      } catch (e) { root.innerHTML = UI.empty('This page failed', esc(e.message)); console.error(e); }
    }, function (e) { if (alive) root.innerHTML = UI.empty('College data failed to load', esc(e && e.message || '')); });
    return function () { alive = false; stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  }
  function games(X, then) {
    T.statsCBBGames().then(function (G) {
      if (!X.alive()) return;
      if (!G) { X.root.insertAdjacentHTML('beforeend', UI.empty('The schedule is not in this build', 'stats/cbb/games.js is missing.')); return; }
      try { then(G); } catch (e) { X.root.insertAdjacentHTML('beforeend', UI.empty('This page failed', esc(e.message))); console.error(e); }
    });
  }

  /* ================= Today ================= */
  function today(X) {
    var B = X.B;
    X.root.innerHTML = page({ crumbs: ['Today'], title: 'College basketball', sub: '<span>' + esc(B.meta.season) + ' · D1 men · ' + B.nT + ' teams</span><span class="m">box scores thru ' + esc(T.day(B.meta.through)) + '</span>' }) +
      '<div class="g2 cbov"><div id="cbtop"></div><div id="cbcf"></div></div><div id="cbnx">' + UI.skel(300) + '</div><div id="cbrs"></div>';
    X.root.querySelector('#cbtop').innerHTML = topPanel(B);
    X.root.querySelector('#cbcf').innerHTML = confPanel(B);
    games(X, function (G) {
      var thru = B.meta.through, nd = nextDay(G), last = G.dates.filter(function (d) { return d <= thru; }).pop();
      if (nd) slateInto(X.root.querySelector('#cbnx'), B, G, nd, { label: 'Next up', limit: 12 }); else X.root.querySelector('#cbnx').innerHTML = UI.section({ label: 'Next up', meta: eloAsof(B), head: 'No more games on the schedule.', body: '' });
      if (last) resultsSec(X, G, last, X.root.querySelector('#cbrs'), 12);
    });
  }
  /* the next slate as NBA slate cards (views/today.js .gc): the best matchups first (sum of adjusted nets), up to o.limit, in tip
     order; "Show all" draws every game of the day. Elo win % and spread, the in-house model score; any game that carries them is
     priced (the non-D1 hook: such games have Elo p_home today, a spread or m5/tot when the integrator adds one), and the
     "non-D1 opponent" label stands only where a number is missing because one side is not D1. */
  function slateInto(el, B, G, d, o) {
    var list = (G._d[d] || []).filter(function (g) { return !played(g); });
    var close = list.filter(function (g) { return d1(g.home) && d1(g.away) && num(g.p); }).sort(function (a, b) { return Math.abs(a.p - 0.5) - Math.abs(b.p - 0.5); })[0];
    var big = list.filter(function (g) { var e = elo(g); return e && num(e.sp) && d1(g.home) && d1(g.away); }).sort(function (a, b) { return elo(a).sp - elo(b).sp; })[0];
    var nG = '<b>' + list.length + '</b> game' + (list.length === 1 ? '' : 's');
    var head = !list.length ? 'No games to play on ' + esc(T.day(d)) + '.' : fit([
      nG + (close ? '; tightest <b>' + esc(tname(close.away)) + '</b> ' + (close.n ? 'vs' : 'at') + ' <b>' + esc(tname(close.home)) + '</b> (' + pc0(Math.max(close.p, 1 - close.p)) + ')' : '') + (big && big !== close ? ', biggest favourite <b>' + esc(tname(elo(big).fav)) + '</b> ' + spTxt(elo(big).sp) + '.' : '.'),
      nG + (close ? '; tightest <b>' + esc(abbr(close.away)) + '</b> at <b>' + esc(abbr(close.home)) + '</b>.' : '.')]);
    var n = o.limit || 12, byQ = list.slice().sort(function (a, b) { return quality(b) - quality(a); });
    function draw(all) {
      var show = (all ? list : byQ.slice(0, n)).slice().sort(function (a, b) { return String(a.tip || '').localeCompare(String(b.tip || '')) || quality(b) - quality(a); });
      el.innerHTML = UI.section({ label: (o.label || 'Schedule') + ' <i>· ' + esc(T.day(d)) + '</i>', meta: eloAsof(B) + (B.meta.gm ? ' · model ' + esc(T.day(B.meta.gm.asof)) : ''), head: head,
        right: o.right != null ? o.right : '<a class="tag" href="#/cbb/games/' + d + '">All ' + list.length + ' ›</a>',
        body: list.length ? '<div class="slate">' + show.map(scard).join('') + '</div>' +
          (!all && list.length > show.length ? '<button type="button" class="tag cbmore" style="margin-top:12px">Show all ' + list.length + ' games</button><span class="note cbsn">' + show.length + ' best matchups by adjusted rating</span>' : '') +
          '<p class="note">Win % and spread from Elo; model score from the in-house game model. Both as made before tip, never graded. No market numbers.</p>' : UI.empty('', '') });
      var b = el.querySelector('.cbmore'); if (b) b.addEventListener('click', function () { draw(true); });
    }
    draw(!!o.all || list.length <= n + 2);
  }
  function scard(g) {
    var e = elo(g), md = model(g), p = num(g.p) ? g.p : null, fav = e ? e.fav : md ? md.fav : null, nd = nd1g(g);
    var row = function (s, pv) {
      var t = tm(s);
      return '<div class="tmr" style="--tc:' + (tcol(s) || 'transparent') + '">' + logo(s, 26) + '<span class="tn"><span class="nf">' + esc(t ? t.short || t.n : tname(s)) + '</span><span class="na">' + esc(abbr(s)) + '</span></span><span class="rec"' + (t ? '' : ' data-tip="' + esc(tname(s) + ': ' + (DIVN[ndiv(s)] || 'not a D1 team')) + '"') + '>' + (t ? t.w + '–' + t.l : ndiv(s)) + '</span><span class="pc' + (s === fav ? ' fav' : '') + '">' + (pv == null ? D : pcS(pv)) + '</span></div>';
    };
    var pb = p != null ? '<span class="wpb"><i style="flex:' + (1 - p).toFixed(3) + ';background:' + (tcol(g.away) || 'var(--mu)') + '"></i><i style="flex:' + p.toFixed(3) + ';background:' + (tcol(g.home) || 'var(--mu)') + '"></i></span>' : '';
    var sp = e && num(e.sp) ? abbr(e.fav) + ' ' + spTxt(e.sp) : null;
    var ln = !sp && !md && nd ? '<div class="ln" data-tip="' + NDTIP + '"><span>Model</span><b class="ndl">' + NDL + '</b></div>'
      : '<div class="ln"' + (md ? ' data-tip="' + esc(md.txt + '. ' + mtip(md)) + '"' : '') + '><span>Spread</span><b>' + esc(sp || D) + '</b><span>Model</span><b>' + (md ? esc(md.sc) : nd ? '<span class="ndl" data-tip="' + NDTIP + '">' + NDL + '</span>' : D) + '</b></div>';
    var note = g.note || (g.n ? 'Neutral site' : '');
    return '<div class="gc" data-href="#/cbb/game/' + g.gid + '"><div class="gch"><span>' + esc(tip(g.tip) ? tip(g.tip) + ' ET' : 'Time TBA') + '</span>' + (g.cg ? '<span class="cgt" data-tip="Conference game">conf</span>' : '') + '<span class="sp1"></span>' + (note ? '<span class="r" title="' + esc(note) + '">' + esc(note) + '</span>' : '') + '</div>' +
      row(g.away, p == null ? null : 1 - p) + row(g.home, p) + pb + ln + '</div>';
  }
  /* finals of one day as cards, drawn from games.js alone (score, OT, top performer); box chunks load only on a game page. n cards first, the rest on request */
  function resultsSec(X, G, d, el, n) {
    var B = X.B, fl = (G._d[d] || []).filter(played).slice().sort(function (a, b) { return quality(b) - quality(a); });
    function draw(list) {
      if (!X.alive()) return;
      var tops = list.map(topOf), best = fl.map(topOf).filter(Boolean).sort(function (a, b) { return b.gs - a.gs; })[0];
      var miss = fl.filter(function (g) { return !score(g); }).length, more = fl.length - list.length;
      var head = best ? fit(['<b>' + esc(best.name) + '</b> (' + esc(abbr(best.s)) + ') had the day\'s best line: ' + line3(best) + '.', '<b>' + esc(best.name) + '</b> had the day\'s best line: ' + best.pts + ' points.']) : fl.length ? 'Box scores for these games are not in yet.' : 'No games on ' + esc(T.day(d)) + '.';
      el.innerHTML = UI.section({ label: 'Results <i>· ' + esc(T.day(d)) + '</i>', meta: boxAsof(B, 'box scores thru '), head: head,
        right: '<a class="tag" href="#/cbb/games/' + d + '">Scoreboard ›</a>',
        body: (list.length ? '<div class="ggr">' + list.map(function (g, i) { return card(g, tops[i]); }).join('') + '</div>' : UI.empty('', 'No finals on file.')) +
          (more > 0 ? '<button type="button" class="tag cbmore" style="margin-top:12px">Show all ' + fl.length + ' games</button>' : '') +
          (miss ? '<p class="note">' + plural(miss, 'game') + ' on this day ' + (miss === 1 ? 'is' : 'are') + ' awaiting a box score (not in the feed yet, or postponed).</p>' : '') +
          (list.some(model) ? '<p class="note">Model lines are the in-house forecast made before tip, shown as made and never graded.</p>' : '') });
      var b = el.querySelector('.cbmore');
      if (b) b.addEventListener('click', function () { draw(fl); });
    }
    draw(fl.slice(0, n || fl.length));
  }
  /* round 7c: home margin every 2 minutes (games.js fl) as the G League / NBA cards' flow sparkline: home lead above, away below */
  function fspark(fl) {
    if (!fl || fl.length < 3) return '';
    var W = 300, Hh = 30, n = fl.length - 1, mx = 10;
    fl.forEach(function (v) { mx = Math.max(mx, Math.abs(v)); });
    var X = function (i) { return (i / n * W).toFixed(1); }, Y = function (m) { return (Hh / 2 - m / mx * (Hh / 2 - 1)).toFixed(1); };
    var pos = 'M0 ' + Y(0), neg = 'M0 ' + Y(0), prev = 0;
    fl.forEach(function (v, i) { var x = X(i); pos += 'L' + x + ' ' + Y(Math.max(prev, 0)) + 'L' + x + ' ' + Y(Math.max(v, 0)); neg += 'L' + x + ' ' + Y(Math.min(prev, 0)) + 'L' + x + ' ' + Y(Math.min(v, 0)); prev = v; });
    pos += 'L' + W + ' ' + Y(0) + 'Z'; neg += 'L' + W + ' ' + Y(0) + 'Z';
    var half = Math.min(n, 10) / n * W;
    return '<svg class="fl" viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none" role="img" aria-label="Game flow: home margin over time">' +
      '<line x1="' + half.toFixed(1) + '" x2="' + half.toFixed(1) + '" y1="0" y2="' + Hh + '" stroke="var(--ln2)" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
      '<line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--ln2)" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
      '<path d="' + pos + '" fill="' + HC + '" fill-opacity=".55"/><path d="' + neg + '" fill="' + AC + '" fill-opacity=".55"/></svg>';
  }
  function card(g, top) {
    var sc = score(g), hw = sc && sc.hs > sc.as, md = model(g);
    var row = function (s, v, won) {
      var t = tm(s), rc = g.rec && g.rec[s];
      return '<div class="tr' + (won ? '' : ' lo') + '">' + logo(s, 24) + '<span class="tn"><span class="nf">' + esc(t ? t.short || t.n : tname(s)) + '</span><span class="na">' + esc(abbr(s)) + '</span></span>' +
        '<small class="rc"' + (t ? ' data-tip="Record after this game"' : '') + '>' + (t ? esc(rc || '') : ndiv(s)) + '</small><span class="sc">' + (v == null ? '' : v) + '</span></div>';
    };
    return '<div class="gcd" data-href="#/cbb/game/' + g.gid + '" style="--tca:' + (tcol(g.away) || 'var(--ln2)') + ';--tch:' + (tcol(g.home) || 'var(--ln2)') + '"><div class="gch"><span>' + (sc ? 'Final' + otOf(g) : 'Awaiting box score') + '</span><span class="r">' + esc(g.note || (g.n ? 'Neutral site' : '')) + '</span></div>' +
      row(g.away, sc ? sc.as : null, sc && !hw) + row(g.home, sc ? sc.hs : null, sc && hw) + (sc ? fspark(g.fl) : '') +
      '<div class="tp">' + (top ? pface(top.name, top.s, 22, { round: true }, top.h) + plink(top.h, top.name) + '<span class="s">' + line3(top) + '</span>' : '<span class="s">' + (sc ? 'Box score not in yet' : 'Not in the box feed') + '</span>') + '</div>' + (md ? '<div class="mdl" data-tip="' + mtip(md) + '">' + esc(md.txt) + '</div>' : nd1g(g) ? '<div class="mdl" data-tip="' + NDTIP + '">Model · ' + NDL + '</div>' : '') + '</div>';
  }
  function topPanel(B) {
    var top = B.slugs.map(function (s) { return B.teams[s]; }).filter(function (t) { return t.adj && t.adj.net_rk; }).sort(function (a, b) { return a.adj.net_rk - b.adj.net_rk; }).slice(0, 10);
    return UI.section({ label: 'Top ten <i>· adjusted net per 100</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: top.length ? fit(['<b>' + esc(top[0].n) + '</b> lead the in-house ratings at ' + T.sg(top[0].adj.net, 1) + ' per 100.']) : '',
      right: '<a class="tag" href="#/cbb/rankings">All ' + B.nT + ' ›</a>',
      body: '<div class="tcw">' + UI.table({ id: 'cbtop10', rows: top.map(function (t) { return { s: t.slug, t: t, rk: t.adj.net_rk, net: t.adj.net, w: t.w, l: t.l, elo: t.elo && t.elo.r }; }), dense: true, href: function (r) { return tHref(r.s); }, cols: [
        { k: 'rk', l: '#', num: 1, d: 0, w: '34px', nosort: 1 }, { k: 'n', l: 'Team', nosort: 1, fmt: function (v, r) { return tl(r.s, { px: 20, link: false }); } },
        { k: 'wl', l: 'W-L', num: 1, nosort: 1, fmt: function (v, r) { return r.w + '-' + r.l; } }, { k: 'net', l: 'Net', num: 1, nosort: 1, fmt: function (v) { return T.sg(v, 1); }, tip: 'Adjusted net points per 100 possessions' },
        { k: 'elo', l: 'Elo', num: 1, d: 1, nosort: 1 }] }) + '</div><p class="note">Adjusted ratings: average D1 team = 0. They start from the preseason rating, which counts as about 6 games on offence and 8 on defence.</p>' });
  }
  function confStats(B) {
    return Object.keys(B.confs).map(function (c) {
      var ts = B.confs[c].teams.map(tm).filter(Boolean), nets = ts.map(function (t) { return t.adj && t.adj.net; }).filter(num);
      var best = ts.filter(function (t) { return t.adj; }).sort(function (a, b) { return a.adj.net_rk - b.adj.net_rk; })[0];
      return { c: c, n: B.confs[c].n, k: ts.length, net: nets.length ? nets.reduce(function (a, b) { return a + b; }, 0) / nets.length : null, best: best, bids: ts.reduce(function (a, t) { return a + (t.elo && num(t.elo.ncaa) ? t.elo.ncaa / 100 : 0); }, 0), elo: ts.map(function (t) { return t.elo && t.elo.r; }).filter(num).reduce(function (a, b, i, x) { return a + b / x.length; }, 0) };
    }).sort(function (a, b) { return b.net - a.net; });
  }
  /* round 7c: every conference on one diverging axis (the NBA league strip's idiom: neutral track, zero line, muted up/down fills) */
  function confPanel(B) {
    var cs = confStats(B).filter(function (x) { return num(x.net); }), xr = Math.max.apply(null, cs.map(function (x) { return Math.abs(x.net); })) || 1;
    var bar = function (v) { var w = Math.abs(v) / xr * 50; return '<span class="cst"><i class="z"></i><i class="b ' + (v >= 0 ? 'u' : 'd') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(2) + '%"></i></span>'; };
    var rows = cs.map(function (x) { return '<a class="csr" href="' + cHref(x.c) + '" data-tip="' + esc(x.n + ': ' + x.k + ' teams, average adjusted net ' + T.sg(x.net, 1) + ' per 100' + (x.best ? '; best ' + x.best.n : '')) + '"><b>' + esc(x.c) + '</b>' + bar(x.net) + '<span class="v ' + T.cls(x.net, 0.05) + '">' + T.sg(x.net, 1) + '</span></a>'; }).join('');
    return UI.section({ label: 'Conferences <i>· average adjusted net</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: fit(['The <b>' + esc(cs[0].c) + '</b> is the strongest conference so far, ' + T.sg(cs[0].net, 1) + ' per 100 on average.']),
      right: '<a class="tag" href="#/cbb/conf">All ' + cs.length + ' ›</a>',
      body: '<div class="cfs">' + rows + '</div><p class="note">Average adjusted net per 100 possessions of each conference\u2019s teams; average D1 team = 0.</p>' });
  }

  /* ================= Rankings ================= */
  function teamRow(t) {
    var a = t.adj || {}, e = t.elo || {};
    return { s: t.slug, t: t, rk: a.net_rk, n: t.n, conf: t.conf, w: t.w, l: t.l, cw: t.cw, cl: t.cl, net: a.net, o: a.o, d: a.d, te: a.t, elo: e.r, erk: e.rk, pw: e.pw, pl: e.pl, ncaa: num(e.ncaa) ? e.ncaa / 100 : null, auto: num(e.auto) ? e.auto / 100 : null, seed: num(e.seed) && e.ncaa > 0.5 ? e.seed : null, sos: e.sos, creg: num(e.creg) ? e.creg / 100 : null };
  }
  function rkCols(B, o) {
    o = o || {}; var n = B.nT, rk = function (k) { return function (v, r) { return f1(v) + T.rk(r.t.adj && r.t.adj[k], n); }; };
    return [
      { k: 'net', l: 'Net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: 'Adjusted · per 100', tip: 'In-house adjusted net points per 100 possessions (offense minus defense)', ctip: function (v, r) { return r.rk ? T.ordinal(r.rk) + ' of ' + n : ''; } },
      { k: 'o', l: 'Off', num: 1, fmt: rk('o_rk'), g: 'Adjusted · per 100', tip: 'Adjusted points scored per 100 possessions' },
      { k: 'd', l: 'Def', num: 1, fmt: rk('d_rk'), g: 'Adjusted · per 100', tip: 'Adjusted points allowed per 100 possessions (lower is better)' },
      { k: 'te', l: 'Tempo', num: 1, fmt: rk('t_rk'), g: 'Adjusted · per 100', tip: 'Adjusted possessions per 40 minutes (1st = fastest)' },
      { k: 'elo', l: 'Elo', num: 1, fmt: function (v, r) { return f1(v) + T.rk(r.erk, n); }, g: 'Elo', tip: 'Elo rating (as of ' + String(B.meta.elo_asof || '').slice(0, 10) + ')' }
    ].concat(o.proj === false ? [] : [
      { k: 'pw', l: 'Proj', num: 1, fmt: function (v, r) { return num(v) ? Math.round(v) + '-' + Math.round(r.pl) : D; }, g: 'Elo', tip: 'Projected final record from the Elo season sims' },
      oddsCol('ncaa', 'NCAA', 'Chance to make the NCAA tournament (Elo season sims)', 1, 'Elo'),
      { k: 'seed', l: 'Seed', num: 1, d: 1, g: 'Elo', tip: 'Average NCAA seed when in the field (Elo season sims); blank under 0.5%' }]);
  }
  function rankings(X) {
    var B = X.B, all = B.slugs.map(function (s) { return teamRow(B.teams[s]); }), confs = Object.keys(B.confs).sort();
    var filt = function () { return all.filter(function (r) { return !ST.conf || r.conf === ST.conf; }); };
    var top = all.slice().sort(function (a, b) { return a.rk - b.rk; })[0], te = all.slice().sort(function (a, b) { return a.erk - b.erk; })[0];
    var ctl = '<div class="ctl"><label class="sel"><span>Conference</span><select id="cbrc" aria-label="Conference"><option value="">All conferences</option>' + confs.map(function (c) { return '<option value="' + esc(c) + '"' + (ST.conf === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label><span id="cbrl"></span></div>';
    X.root.innerHTML = page({ crumbs: ['Rankings'], title: 'Rankings', sub: '<span>' + B.nT + ' D1 teams · ' + esc(B.meta.season) + '</span><span class="m">in-house adjusted ratings · Elo</span>' }) +
      UI.section({ label: 'Team ratings <i>· adjusted per 100 possessions</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of ') + ' · ' + eloAsof(B),
        head: fit(['<b>' + esc(top.n) + '</b> top the adjusted ratings at ' + T.sg(top.net, 1) + (te && te !== top ? '; <b>' + esc(te.n) + '</b> lead Elo.' : ', and Elo too.'), '<b>' + esc(top.n) + '</b> top the adjusted ratings at ' + T.sg(top.net, 1) + '.']),
        body: ctl + '<div style="height:12px"></div><div class="tcw">' + UI.table({ id: 'cbrank', rows: filt(), sort: 'rk', asc: true, dense: true, href: function (r) { return tHref(r.s); }, empty: 'No teams.', cols: [
          { k: 'rk', l: '#', num: 1, d: 0, w: '40px', tip: 'Rank on adjusted net rating' },
          { k: 'n', l: 'Team', st: 1, fmt: function (v, r) { return tl(r.s, { px: 20, link: false }); } },
          { k: 'conf', l: 'Conf', fmt: function (v) { return '<span class="mono sm mu">' + esc(v) + '</span>'; } },
          { k: 'wp', l: 'W-L', num: 1, get: function (r) { return r.w + r.l ? r.w / (r.w + r.l) + r.w / 1000 : 0; }, fmt: function (v, r) { return r.w + '-' + r.l; }, tip: 'All games, box-score feed' },
          { k: 'cwp', l: 'Conf', num: 1, get: function (r) { return r.cw + r.cl ? r.cw / (r.cw + r.cl) : -1; }, fmt: function (v, r) { return r.cw + '-' + r.cl; }, tip: 'Conference record from the Elo run (as of ' + String(B.meta.elo_asof || '').slice(0, 10) + ')' }
        ].concat(rkCols(B)) }) + '</div>' +
        '<p class="note">Adjusted ratings are per 100 possessions against an average D1 team, which is 0 on net. They start from the preseason rating, which counts as about 6 games on offence and 8 on defence, so early values still move. Ranks in parentheses are out of ' + B.nT + '. Team ratings and Elo are college-only numbers.</p>' });
    function link() { var el = X.root.querySelector('#cbrl'); if (el) el.innerHTML = ST.conf ? '<a class="tag" href="' + cHref(ST.conf) + '">' + esc(ST.conf) + ' standings ›</a>' : ''; }
    link(); rowKeys(X.root, X.stops);
    var sel = X.root.querySelector('#cbrc'); if (sel) sel.addEventListener('change', function () { ST.conf = sel.value; UI.tableRows('cbrank', filt()); link(); });
  }

  /* ================= Conferences ================= */
  function confList(X) {
    var B = X.B, cs = confStats(B);
    X.root.innerHTML = page({ crumbs: ['Conferences'], title: 'Conferences', sub: '<span>' + cs.length + ' D1 conferences · ' + esc(B.meta.season) + '</span>' }) +
      UI.section({ label: 'Conferences <i>· by average adjusted net</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: fit(['The <b>' + esc(cs[0].c) + '</b> rate highest on average; Elo expects ' + f1(cs[0].bids) + ' NCAA bids from it.']),
        body: UI.table({ rows: cs, sort: 'net', dense: true, href: function (r) { return cHref(r.c); }, cols: [
          { k: 'n', l: 'Conference', st: 1, fmt: function (v, r) { return '<span class="cfn"><b>' + esc(r.c) + '</b><span>' + esc(v) + '</span></span>'; } },
          { k: 'k', l: 'Teams', num: 1, d: 0 },
          { k: 'net', l: 'Avg net', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, tip: 'Average adjusted net per 100 possessions' },
          { k: 'elo', l: 'Avg Elo', num: 1, d: 1 },
          { k: 'best', l: 'Best team', get: function (r) { return r.best ? r.best.adj.net_rk : 999; }, fmt: function (v, r) { return r.best ? tl(r.best.slug, { px: 18, link: false }) + T.rk(r.best.adj.net_rk, B.nT) : D; } },
          { k: 'bids', l: 'NCAA bids', num: 1, d: 1, tip: 'Expected NCAA tournament teams (sum of each team’s Elo chance)' }
        ] }) + '<p class="note">Early-season adjusted ratings; expect big moves.</p>' });
  }
  function conference(X, key) {
    var B = X.B, cf = B.confs[key];
    if (!cf) { X.root.innerHTML = page({ crumbs: [['Conferences', '#/cbb/conf'], 'Not found'], title: 'Conference not found' }) + UI.empty('No conference ' + esc(key), 'See <a class="am" href="#/cbb/conf">all conferences</a>.'); return; }
    var slugs = cf.teams.filter(d1), ts = slugs.map(tm);
    X.ctx.title(cf.n);
    var nets = ts.map(function (t) { return t.adj && t.adj.net; }).filter(num), cs = confStats(B), crk = cs.map(function (x) { return x.c; }).indexOf(key) + 1;
    X.root.innerHTML = page({ crumbs: [['Conferences', '#/cbb/conf'], key], title: esc(cf.n), sub: '<span>' + slugs.length + ' teams · ' + esc(B.meta.season) + '</span>',
      nums: [{ v: T.sg(nets.reduce(function (a, b) { return a + b; }, 0) / (nets.length || 1), 1), l: 'average net', rank: crk || null, of: cs.length, tip: 'Average adjusted net per 100 possessions; rank among ' + cs.length + ' conferences' }, { v: f1(cs[crk - 1] ? cs[crk - 1].bids : null), l: 'NCAA bids (Elo)' }] }) +
      '<div id="cbcs">' + UI.skel(360) + '</div>';
    Promise.all([T.statsCBBGames()].concat(slugs.map(function (s) { return T.statsCBBT(s).catch(function () { return null; }); }))).then(function (r) {
      if (!X.alive()) return;
      var G = r[0], el = X.root.querySelector('#cbcs');
      var rows = slugs.map(function (s, i) {
        var Tf = r[i + 1], t = tm(s), log = Tf ? Tf.log : [], cw = 0, cl = 0;
        log.forEach(function (x) { var g = G && G._id[x[0]], isC = g ? g.cg : tm(x[2]) && tm(x[2]).conf === key; if (isC) { if (x[4] === 'W') cw++; else cl++; } });
        var o = teamRow(t); o.cw = cw; o.cl = cl; o.form = formOf(log, 10); o.pcw = t.elo && t.elo.pcw; o.pcl = t.elo && t.elo.pcl; return o;
      }).sort(function (a, b) { var x = a.cw + a.cl ? a.cw / (a.cw + a.cl) : 0.5, y = b.cw + b.cl ? b.cw / (b.cw + b.cl) : 0.5; return (y - x) || (b.cw - a.cw) || (a.rk - b.rk); });
      rows.forEach(function (o, i) { o.i = i + 1; });
      var played = rows.some(function (o) { return o.cw + o.cl; }), lead = rows[0], fav = rows.slice().sort(function (a, b) { return (b.creg || 0) - (a.creg || 0); })[0];
      var head = played ? fit(['<b>' + esc(lead.n) + '</b> lead' + ' at ' + lead.cw + '-' + lead.cl + ' in conference play' + (fav && fav !== lead && fav.creg ? '; Elo favours <b>' + esc(fav.n) + '</b> for the title.' : '.'), '<b>' + esc(lead.n) + '</b> lead at ' + lead.cw + '-' + lead.cl + '.'])
        : fit(['Conference play has not started; Elo favours <b>' + esc(fav ? fav.n : '') + '</b> for the regular-season title (' + pc0(fav && fav.creg) + ').', 'Conference play has not started.']);
      el.innerHTML = UI.section({ label: 'Standings <i>· ' + esc(key) + '</i>', meta: boxAsof(B, 'results thru ') + ' · ' + eloAsof(B), head: head,
        body: '<div class="tcw">' + UI.table({ rows: rows, sort: 'i', asc: true, dense: true, href: function (o) { return tHref(o.s); }, cols: [
          { k: 'i', l: '#', num: 1, d: 0, w: '34px', tip: 'Place on conference record' },
          { k: 'n', l: 'Team', st: 1, fmt: function (v, o) { return tl(o.s, { px: 22, link: false }); } },
          { k: 'cwp', l: 'Conf', num: 1, get: function (o) { return o.cw + o.cl ? o.cw / (o.cw + o.cl) : -1; }, fmt: function (v, o) { return o.cw + '-' + o.cl; }, tip: 'Conference record, from the box-score feed' },
          { k: 'wp', l: 'All', num: 1, get: function (o) { return o.w + o.l ? o.w / (o.w + o.l) : 0; }, fmt: function (v, o) { return o.w + '-' + o.l; }, tip: 'All games' },
          { k: 'form', l: 'Last 10', nosort: 1, fmt: function (v) { return v.length ? UI.form(v, { small: true }) : '<span class="dim">' + D + '</span>'; } }
        ].concat(rkCols(B, { proj: false })).concat([
          { k: 'pcw', l: 'Proj conf', num: 1, fmt: function (v, o) { return num(v) ? Math.round(v) + '-' + Math.round(o.pcl) : D; }, g: 'Elo', tip: 'Projected conference record (Elo season sims)' },
          oddsCol('creg', 'Title', 'Chance to win or share the regular-season title (Elo season sims)', 1, 'Elo'),
          oddsCol('auto', 'Auto bid', 'Chance to win the conference’s automatic NCAA bid (Elo season sims)', 1, 'Elo'),
          oddsCol('ncaa', 'NCAA', 'Chance to make the NCAA tournament (Elo season sims)', 1, 'Elo')
        ]) }) + '</div><p class="note">Conference records count games flagged as conference games in the schedule. Early-season adjusted ratings still lean on the preseason rating.</p>' });
    });
  }

  /* ================= Team ================= */
  var TTABS = [['overview', 'Overview'], ['schedule', 'Schedule'], ['roster', 'Roster'], ['stats', 'Player stats'], ['shooting', 'Shooting']];
  function team(X, slug, tabArg) {
    var B = X.B, t = tm(slug);
    if (!t) { X.root.innerHTML = page({ crumbs: [['Rankings', '#/cbb/rankings'], 'Not found'], title: 'Team not found' }) + UI.empty('No D1 team ' + esc(slug || ''), 'See <a class="am" href="#/cbb/rankings">the rankings</a>.'); return; }
    var tab = T.tab(tabArg, TTABS), a = t.adj || {}, e = t.elo || {}, n = B.nT;
    X.ctx.title(t.full);
    var head = function (log) {
      var f10 = formOf(log, 10);
      var sub = '<span>' + cfl(t.conf) + '</span>' + (f10.length ? '<span>' + UI.form(f10, { small: true }) + '</span>' : '');
      var tr = tour(t);
      /* as the NBA team header: record, rating, projection, postseason odds; the parts on the quieter second line */
      var nums = [
        { v: t.w + '-' + t.l, l: t.cw + t.cl ? t.cw + '-' + t.cl + ' conf' : '', tip: 'All games' + (t.cw + t.cl ? '; conference record from the Elo run' : '') },
        { v: T.sg(a.net, 1), l: 'adj net', rank: a.net_rk, of: n, tone: T.cls(a.net, 0.5), href: '#/cbb/rankings', tip: 'In-house adjusted net per 100 possessions vs an average D1 team (0); the preseason rating counts as about 6-8 games' }
      ].concat(num(e.pw) ? [{ v: Math.round(e.pw) + '-' + Math.round(e.pl), l: 'proj.', tip: 'Projected regular-season record from the Elo season sims (10-90%: ' + e.w10 + '-' + e.w90 + ' wins)' }] : [])
        .concat(tr ? [{ v: tr.el ? pcO(tr.ncaa) : 'ineligible', l: 'NCAA', href: '#/cbb/bracket', tip: tr.el ? 'Makes the NCAA tournament in this share of simulated seasons' + (tr.seed ? '; average seed ' + f1(tr.seed) : '') : 'Not eligible for the NCAA tournament this season' }] : []);
      var nums2 = [{ pre: 'Off', v: f1(a.o), rank: a.o_rk, of: n, tip: 'Adjusted points scored per 100' }, { pre: 'Def', v: f1(a.d), rank: a.d_rk, of: n, tip: 'Adjusted points allowed per 100 (lower is better)' }, { pre: 'Tempo', v: f1(a.t), rank: a.t_rk, of: n, tip: 'Adjusted possessions per 40 minutes' },
        { pre: 'Elo', v: f1(e.r), rank: e.rk, of: n, tip: 'Elo rating as of ' + String(B.meta.elo_asof || '').slice(0, 10) }, { pre: 'SOS', v: f1(e.sos), rank: e.sos_rk, of: n, tip: 'Strength of the remaining schedule (Elo)' }];
      return wmark(page({ crumbs: [['Rankings', '#/cbb/rankings'], [t.conf, cHref(t.conf)], t.n], title: esc(t.full), sub: sub, lead: crest(slug, 92), nums: nums, nums2: nums2, tc: tcol(slug), wash: null, tabs: TTABS, tab: tab, base: tHref(slug) }), slug);
    };
    X.root.innerHTML = head([]) + '<div id="cbtm">' + UI.skel(360) + '</div>';
    Promise.all([T.statsCBBT(slug), T.statsCBBGames()]).then(function (r) {
      if (!X.alive()) return;
      var Tf = r[0], el;
      X.root.innerHTML = head(Tf ? Tf.log : []) + '<div id="cbtm"></div>';
      el = X.root.querySelector('#cbtm');
      if (!Tf) { el.innerHTML = UI.empty('Team file missing', 'stats/cbb/t/' + esc(slug) + '.js is not in this build.'); return; }
      var Y = { B: B, G: r[1], t: t, s: slug, Tf: Tf, X: X };
      ({ overview: tOverview, schedule: tSchedule, roster: tRoster, stats: tStats, shooting: tShooting })[tab](el, Y);
    });
  }
  function tPlayers(Tf) { return (Tf.keys || []).map(function (h) { var P = Tf.pl[h]; return P ? { h: h, P: P } : null; }).filter(Boolean); }
  /* Overview in the NBA team page's order and pairing: rating + tournament, rotation, form + four factors, next up, team stats */
  function tOverview(el, Y) {
    var B = Y.B, t = Y.t, Tf = Y.Tf, n = B.nT, hist = Tf.hist || [];
    var h0 = hist.length ? hist[0][1] : null, h1 = hist.length ? hist[hist.length - 1][1] : null;
    var hi = hist.reduce(function (m, x, i) { return m < 0 || x[1] > hist[m][1] ? i : m; }, -1), lo = hist.reduce(function (m, x, i) { return m < 0 || x[1] < hist[m][1] ? i : m; }, -1);
    var facts = hist.length > 1 ? '<div class="ffx"><span>High <b>' + f1(hist[hi][1]) + '</b> ' + esc(sd(hist[hi][0])) + '</span><span>Low <b>' + f1(hist[lo][1]) + '</b> ' + esc(sd(hist[lo][0])) + '</span><span>Change <b class="' + T.cls(h1 - h0, 0.05) + '">' + T.sg(h1 - h0, 1) + '</b> since ' + esc(sd(hist[0][0])) + '</span></div>' : '';
    var rating = UI.section({ label: 'Elo rating <i>· this season</i>', meta: eloAsof(B), head: hist.length > 1 ? fit(['Elo <b>' + f1(h1) + '</b> (' + T.ordinal(t.elo.rk) + ' of ' + n + '), ' + T.sg(h1 - h0, 1) + ' since ' + esc(T.day(hist[0][0])) + '.']) : 'No Elo history yet.',
      body: hist.length > 1 ? '<div id="cbelo"></div>' + facts + '<p class="note">Points above an average D1 team on a neutral court. Elo moves on results and margins only; the adjusted rating in the header also weighs the box score.</p>' : '' });
    var html = '<div class="g2">' + rating + tTour(Y) + '</div>';
    var ps = tPlayers(Tf).filter(function (x) { return x.P.tot && x.P.tot[0]; }).sort(function (a, b) { return b.P.tot[2] - a.P.tot[2]; }).slice(0, 10);
    var lead = ps.filter(function (x) { return x.P.r && num(x.P.r.net); }).sort(function (a, b) { return b.P.r.net - a.P.r.net; })[0];
    html += UI.section({ label: 'Rotation <i>· most minutes, ' + SCALE + '</i>', meta: UI.asof(B.meta.r_asof, 'ratings as of '), head: lead ? '<b>' + esc(lead.P.n) + '</b> rates best among the regulars, ' + T.sg(lead.P.r.net, 1) + ' on the college scale.' : 'No ratings yet.',
      right: '<a class="tag" href="' + tHref(Y.s, 'roster') + '">Full roster ›</a>', body: '<div class="tpl">' + ps.map(function (x) { var P = x.P; return '<div class="tpr" data-href="' + T.purl(x.h) + '">' + pface(P.n, Y.s, 32, { round: true }, x.h) + '<span class="nm">' + plink(x.h, P.n) + '<small>' + (posS(P) ? posS(P) + ' · ' : '') + f1(pg(P.tot, 'min')) + ' min · ' + f1(pg(P.tot, 'pts')) + ' pts</small></span><span class="v ' + (P.r ? T.cls(P.r.net, 0.5) : '') + '" data-tip="College scale' + (P.rk ? '; ' + T.ordinal(P.rk) + ' of ' + B.nR + ' rated' : '') + '">' + (P.r ? T.sg(P.r.net, 1) : D) + '</span></div>'; }).join('') + '</div>' });
    html += '<div class="g2">' + tForm(Y) + tFactors(Y) + '</div>';
    var nx = tNext(Y); html += nx.html;
    var rk = t.rank || {}, lg = B.avg, a = t.adj || {};
    var adv = [['ortg', 'Offensive rating', 'Points per 100 possessions'], ['drtg', 'Defensive rating', 'Points allowed per 100 (lower is better)', 1], ['net', 'Net rating', 'Per 100 possessions'], ['pace', 'Pace', 'Possessions per 40 minutes'], ['efg', 'Effective FG%', ''], ['tov_pct', 'Turnover %', 'Lower is better', 1], ['orb_pct', 'Off. rebound %', ''], ['ftr', 'FT rate', 'Free throws per 100 FGA'], ['fg3', '3P%', ''], ['tpar', '3PA rate', 'Share of shots from three'], ['oefg', 'Opp. effective FG%', 'Lower is better', 1], ['otov_pct', 'Opp. turnover %', 'Higher is better'], ['oorb_pct', 'Opp. off. rebound %', 'Lower is better', 1], ['oftr', 'Opp. FT rate', 'Lower is better', 1]];
    var arows = adv.map(function (x) { return { k: x[0], l: x[1], v: t.adv[x[0]], rk: rk[x[0]], lg: lg[x[0]], tp: x[2], inv: x[3] }; });
    var tbl = UI.table({ rows: arows, dense: true, cols: [{ k: 'l', l: 'Stat', nosort: 1, fmt: function (v, r) { return '<span' + (r.tp ? ' data-tip="' + esc(r.tp) + '"' : '') + '>' + esc(v) + '</span>'; } }, { k: 'v', l: 'Value', num: 1, nosort: 1, d: 1 }, { k: 'rk', l: 'D1 rank', num: 1, nosort: 1, fmt: function (v) { return v ? T.ordinal(v) : D; }, heat: function (v) { return v ? UI.heat(-v, [-n, -n / 2, -1]) : ''; } }, { k: 'lg', l: 'D1 avg', num: 1, nosort: 1, d: 1 }] });
    var gm = (a.tt || a.te) ? '<div class="ffx">' + (a.tt ? '<span data-tip="Game model, tempo part: possessions this team adds to a game against the D1 average (1st = fastest games)">Game tempo <b>' + T.sg(a.tt.v, 1) + '</b> ' + T.rank(a.tt.rk) + '</span>' : '') + (a.te ? '<span data-tip="Game model, efficiency part: points per 100 possessions this team adds to each side of its games against the D1 average (1st = highest-scoring games)">Game scoring <b>' + T.sg(a.te.v, 1) + '</b> ' + T.rank(a.te.rk) + '</span>' : '') + '</div>' : '';
    html += UI.section({ label: 'Team stats <i>· raw, per 100 possessions</i>', meta: boxAsof(B), head: 'Raw box-score efficiency ranks ' + T.ordinal(rk.net || 0) + ' of ' + n + '; the adjusted rating ranks ' + T.ordinal(a.net_rk || 0) + '.', body: gm + (UI.fold ? UI.fold({ label: 'All team stats', count: arows.length, body: tbl, id: 'cb-tstats' }) : tbl) });
    el.innerHTML = html;
    nx.wire(el);
    var log = Tf.log || [], last = log.slice(-15), mg = last.map(function (x) { return x[5] - x[6]; });
    var box = el.querySelector('#cbmg');
    if (box) Y.X.stops.push(UI.mount(box, function (w) { return UI.vbars({ values: mg, labels: last.map(function (x) { return sd(x[1]); }), hrefs: last.map(function (x) { return '#/cbb/game/' + x[0]; }), tips: last.map(function (x) { return x[4] + ' ' + x[5] + '–' + x[6] + (x[3] === 'A' ? ' @ ' : ' vs ') + tname(x[2]) + ' · ' + T.day(x[1]); }), tone: 'sign', fmt: function (v) { return T.sg(v, 0); }, w: w, h: 170 }); }));
    var eb = el.querySelector('#cbelo');
    if (eb) { var E0 = Date.UTC(2010, 0, 1), dn = function (d) { return Math.round((Date.parse(d + 'T00:00:00Z') - E0) / 864e5); }; T.chart(eb, { series: [{ name: 'Elo', x: hist.map(function (x) { return dn(x[0]); }), y: hist.map(function (x) { return x[1]; }), color: tcol(Y.s) && lumi(tcol(Y.s)) > 0.02 && lumi(tcol(Y.s)) < 0.8 ? tcol(Y.s) : 'var(--am)' }], xfmt: function (x) { return T.day(T.dayN(x)); }, yfmt: function (v) { return T.fx(v, 1); }, xticks: T.dayTicks, h: 220, minSpan: 6 }); }
  }
  /* NCAA tournament block: bid odds, the 1-16 seed distribution and the round-by-round ladder (Elo season sims) */
  function seedCells(o, key) {
    if (!o || !o.sd) return '<span class="dim">' + D + '</span>';
    var top = Math.max.apply(null, o.sd) || 1, a = function (p) { return p <= 0.0005 ? 0 : Math.min(100, 16 + Math.pow(p / top, 0.75) * 84); }, mx = o.sd.indexOf(top);   // round 7c: scaled to the team's own likeliest seed
    return '<span class="sxs" data-tip="' + esc(key + (o.ncaa > 0.0005 ? ' · likeliest ' + (mx === 7 || mx === 10 ? 'an ' : 'a ') + (mx + 1) + ' seed · average ' + f1(o.seed) : ' · not in the field in any simulation')) + '">' + o.sd.map(function (p, i) {
      var v = a(p || 0); return '<i' + (i === 4 || i === 8 || i === 12 ? ' class="g"' : '') + ' style="' + (v ? 'background:color-mix(in srgb, var(--am) ' + v.toFixed(0) + '%, var(--track))' : '') + '" data-tip="' + esc(key + ' · ' + (i + 1) + ' seed ' + T.fx(100 * (p || 0), 1) + '%') + '"></i>';
    }).join('') + '</span>';
  }
  function seedHead() { var s = '<span class="sxh2">'; for (var i = 1; i <= 16; i++) s += '<span' + (i === 5 || i === 9 || i === 13 ? ' class="g"' : '') + '>' + (i === 1 || i === 4 || i === 8 || i === 12 || i === 16 ? i : '') + '</span>'; return s + '</span>'; }
  function tTour(Y) {
    var B = Y.B, t = Y.t, o = tour(t), lab = 'NCAA tournament <i>· Elo season sims</i>', meta = eloAsof(B);
    if (!o || !o.has) return UI.section({ label: lab, meta: meta, head: 'No tournament simulation in this build.', body: UI.empty('', 'The tournament fields arrive with the next college export.') });
    if (!o.el) return UI.section({ label: lab, meta: meta, head: '<b>' + esc(t.n) + '</b> are not eligible for the NCAA tournament this season.', body: '<p class="note">Teams moving up from Division II, or under a postseason ban, are left out of every simulated field.</p>' });
    var mx = o.sd.indexOf(Math.max.apply(null, o.sd)), PF = projField(B), pr = PF && PF.inF[Y.s], an = function (k) { return k === 8 || k === 11 ? 'an' : 'a'; };
    var po = PF && !pr ? PF.out.indexOf(PF.out.filter(function (r) { return r.s === Y.s; })[0]) : -1;
    var lead = pr ? 'Projected <b>' + pr.line + ' seed</b>' + (pr.aq ? ' (automatic bid)' : '') + (pr.or ? ', Opening Round' : '') + ' · <a class="am" href="#/cbb/bracket">Bracketology</a>. '
      : po >= 0 && po < 8 ? '<b>' + (po < 4 ? 'First four out' : 'Next four out') + '</b> · <a class="am" href="#/cbb/bracket">Bracketology</a>. ' : '';
    if (lead && o.ncaa >= 0.005) lead = fit([lead + 'Sims: in the field ' + pcO(o.ncaa) + ', likeliest ' + an(mx + 1) + ' ' + (mx + 1) + ' seed.', lead + 'Sims: likeliest ' + an(mx + 1) + ' ' + (mx + 1) + ' seed.', lead.replace(/\. $/, '.')]);
    var head = lead ? lead : o.ncaa >= 0.005 ? fit(['In the field in <b>' + pcO(o.ncaa) + '</b> of simulated seasons; likeliest ' + (mx === 7 || mx === 10 ? 'an' : 'a') + ' <b>' + (mx + 1) + ' seed</b>' + (o.f4 >= 0.005 ? ', Final Four <b>' + pcO(o.f4) + '</b>.' : o.r32 >= 0.005 ? ', wins a game in <b>' + pcO(o.r32) + '</b>.' : '.'), 'In the field in <b>' + pcO(o.ncaa) + '</b>; likeliest ' + (mx === 7 || mx === 10 ? 'an' : 'a') + ' <b>' + (mx + 1) + ' seed</b>.'])
      : 'Under 1% to make the field' + (o.ncaa > 0 && o.auto >= o.atl ? ', mostly as conference champion.' : '.');
    var bid = UI.inums([{ v: pcO(o.ncaa), l: 'in the field', tip: 'Automatic bid or at-large' }, { pre: 'Auto bid', v: pcO(o.auto), tip: 'Wins the conference tournament (or inherits the bid)' }, { pre: 'At-large', v: pcO(o.atl), tip: 'Makes the field without the automatic bid' }].concat(o.seed ? [{ pre: 'Avg seed', v: f1(o.seed), tip: 'Average seed when in the field' }] : []), { size: 'sm' });
    var seeds = '<div class="sdw"><div class="sdl">Seed<span>brighter = likelier</span></div><div>' + seedCells(o, t.abbr) + '<div>' + seedHead() + '</div></div></div>';
    var lad = '<div class="lad" style="--tc:' + (tcol(Y.s) || 'var(--am)') + '"><span class="h">Reaches</span><span class="h"></span><span class="h" style="text-align:right">Odds</span>' +
      [['ncaa', 'Makes the field', 'Automatic bid or at-large']].concat(RNDS).map(function (r) { var v = o[r[0]] || 0; return '<span class="ll"' + (r[2] ? ' data-tip="' + esc(r[2]) + '"' : '') + '>' + r[1] + '</span><span class="lb"><i style="width:' + (Math.max(0, v) * 100).toFixed(2) + '%"></i></span><span class="lv">' + pcO(v) + '</span>'; }).join('') + '</div>';
    return UI.section({ label: lab, meta: meta, head: head, body: bid + seeds + lad + '<p class="note">' + esc(String(B.meta.elo_sims || '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')) + ' simulated seasons: conference tournaments, then a 76-team field (32 automatic bids, 44 at-large) seeded on an S-curve. Shown as made, never graded. <a class="am" href="#/cbb/bracket">Bracketology →</a></p>' });
  }
  /* form: margin by game (last 15), the W/L strip, splits */
  function tForm(Y) {
    var B = Y.B, log = Y.Tf.log || [], last = log.slice(-15);
    if (!log.length) return UI.section({ label: 'Form', meta: boxAsof(B), head: 'No games yet.', body: '' });
    var w = function (L) { return L.filter(function (x) { return x[4] === 'W'; }).length; }, rec = function (L) { return w(L) + '-' + (L.length - w(L)); };
    var l10 = log.slice(-10), sk = 0, lw = log[log.length - 1][4]; for (var i = log.length - 1; i >= 0 && log[i][4] === lw; i--) sk++;
    var mg = last.map(function (x) { return x[5] - x[6]; }), am = mg.reduce(function (a, b) { return a + b; }, 0) / (mg.length || 1);
    var sp = function (k) { return log.filter(function (x) { return x[3] === k; }); }, close = log.filter(function (x) { return Math.abs(x[5] - x[6]) <= 5; });
    var pf = log.reduce(function (a, x) { return a + x[5]; }, 0) / log.length, pa = log.reduce(function (a, x) { return a + x[6]; }, 0) / log.length;
    var facts = '<div class="ffx">' + [['Home', sp('H')], ['Away', sp('A')], ['Neutral', sp('N')]].filter(function (x) { return x[1].length; }).map(function (x) { return '<span>' + x[0] + ' <b>' + rec(x[1]) + '</b></span>'; }).join('') +
      (close.length ? '<span>Within 5 pts <b>' + rec(close) + '</b></span>' : '') + '<span><b>' + f1(pf) + '</b> scored · <b>' + f1(pa) + '</b> allowed</span></div>';
    return UI.section({ label: 'Form <i>· margin by game</i>', meta: boxAsof(B), head: fit(['Won <b>' + w(l10) + ' of the last ' + l10.length + '</b>' + (sk >= 3 ? ', ' + sk + ' straight ' + (lw === 'W' ? 'wins' : 'losses') : '') + '; average margin <b class="' + T.cls(am, 0.5) + '">' + T.sg(am, 1) + '</b> over the last ' + last.length + '.']),
      right: '<a class="tag" href="' + tHref(Y.s, 'schedule') + '">Schedule ›</a>', body: '<div class="frm">' + UI.form(formOf(log, 15)) + '</div><div id="cbmg"></div>' + facts });
  }
  /* four factors as D1 dot strips (the NBA team page's .ff8): right = better, every D1 team a faint dot, this team coloured by rank */
  var FF = [
    ['Offense', [['efg', 'Effective FG%', 'efg', 'shooting', 1], ['tov_pct', 'Turnover %', 'tov_pct', 'ball security', -1], ['orb_pct', 'Off. rebound %', 'orb_pct', 'offensive rebounding', 1], ['ftr', 'FT rate', 'ftr', 'getting to the line', 1]]],
    ['Defense', [['oefg', 'Opp. eFG%', 'oefg', 'shot defence', -1], ['otov_pct', 'Opp. turnover %', 'otov_pct', 'forcing turnovers', 1], ['oorb_pct', 'Opp. off. reb %', 'oorb_pct', 'the defensive glass', -1], ['oftr', 'Opp. FT rate', 'oftr', 'keeping teams off the line', -1]]]
  ];
  function tFactors(Y) {
    var B = Y.B, t = Y.t, n = B.nT, rk = t.rank || {}, lg = B.avg, all = [];
    if (!t.adv) return UI.section({ label: 'Four factors', meta: boxAsof(B), head: 'No box scores yet.', body: '' });
    var body = '<div class="ff8">' + FF.map(function (g, gi) {
      return '<h3>' + g[0] + (gi === 0 ? '<span>worse ← D1 → better</span>' : '') + '</h3>' + g[1].map(function (f) {
        var key = f[0], dir = f[4], v = t.adv[key], r = rk[key], vals = B.slugs.map(function (s) { var x = B.teams[s].adv; return x ? x[key] : null; }).filter(num);
        var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), X = function (x) { var p = hi === lo ? 0.5 : (x - lo) / (hi - lo); return (dir > 0 ? p : 1 - p) * 92 + 4; };
        all.push({ rk: r, name: f[3] });
        var dots = vals.map(function (x) { return '<i style="left:' + X(x).toFixed(1) + '%"></i>'; }).join('');
        var tone = r <= n / 5 ? 'up' : r > n * 4 / 5 ? 'dn' : '';
        return '<div class="ffr"><span class="l">' + f[1] + '<small>D1 ' + f1(lg[key]) + '</small></span><span class="strip">' + dots + (num(lg[key]) ? '<u style="left:' + X(lg[key]).toFixed(1) + '%"></u>' : '') +
          (num(v) ? '<b class="' + tone + '" style="left:' + X(v).toFixed(1) + '%" data-tip="' + esc(t.abbr + ' ' + f1(v) + ' ' + T.rank(r)) + '"></b>' : '') + '</span><span class="v">' + f1(v) + '</span><span class="r">' + T.rk(r, n) + '</span></div>';
      }).join('');
    }).join('') + '</div><div class="ffx"><span>Box ORtg <b>' + f1(t.adv.ortg) + '</b> ' + T.rank(rk.ortg) + '</span><span>DRtg <b>' + f1(t.adv.drtg) + '</b> ' + T.rank(rk.drtg) + '</span><span>Pace <b>' + f1(t.adv.pace) + '</b> ' + T.rank(rk.pace) + '</span></div>';
    var s = all.filter(function (x) { return x.rk; }).sort(function (a, b) { return a.rk - b.rk; }), best = s[0], worst = s[s.length - 1];
    return UI.section({ label: 'Four factors <i>· vs D1</i>', meta: boxAsof(B), head: best ? fit(['Best at <b>' + best.name + '</b> ' + T.rank(best.rk) + '; weakest at <b>' + worst.name + '</b> ' + T.rank(worst.rk) + '.']) : '', body: body });
  }
  /* next up: every remaining game as a ribbon of Elo win chances + a list, This week / This month / Rest of season (NBA team page) */
  function tNext(Y) {
    var B = Y.B, G = Y.G, s = Y.s, seen = {}, asof = todayET(), key = 'cbnx';
    (Y.Tf.log || []).forEach(function (x) { seen[x[0]] = 1; });
    var gs = G ? G._g.filter(function (g) { return (g.home === s || g.away === s) && !seen[g.gid] && !played(g); }).map(function (g) { var h = g.home === s; return { g: g, gid: g.gid, date: g.date, tip: g.tip, opp: h ? g.away : g.home, home: h, n: g.n, p: num(g.p) ? (h ? g.p : 1 - g.p) : null, sp: num(g.sp) ? (h ? g.sp : -g.sp) : null, cg: g.cg }; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }) : [];
    if (!gs.length) return { html: UI.section({ label: 'Next up', meta: eloAsof(B), head: 'No games left on the schedule.', body: '' }), wire: function () { } };
    var add = function (d, k) { return new Date(Date.parse(d + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10); };
    var END = { week: add(asof, 7), month: add(asof, 30), rest: '9999-99-99' }, LAB = { week: 'this week', month: 'in the next 30 days', rest: 'left' };
    var inR = function (g, k) { return g.date < END[k]; }, cnt = function (k) { return gs.filter(function (g) { return inR(g, k); }).length; };
    var def = cnt('week') >= 3 ? 'week' : cnt('month') ? 'month' : 'rest';
    function headFor(k) {
      var x = gs.filter(function (g) { return inR(g, k); }), fav = x.filter(function (g) { return g.p >= 0.5; }).length, ew = x.reduce(function (a, g) { return a + (g.p || 0); }, 0);
      var tough = x.filter(function (g) { return num(g.p) && tm(g.opp); }).sort(function (a, b) { return a.p - b.p; })[0];
      if (!x.length) return 'No games ' + LAB[k] + '.';
      return 'Favoured in <b>' + fav + ' of ' + x.length + '</b> ' + LAB[k] + ', about <b>' + ew.toFixed(1) + ' wins</b>' + (tough && x.length > 1 ? '; toughest ' + (tough.home ? 'vs ' : 'at ') + '<b>' + esc(tname(tough.opp)) + '</b>.' : '.');
    }
    function row(g) {
      var p = g.p, pc = num(p) ? '<s><i style="width:' + (p * 100).toFixed(1) + '%;background:' + (p >= 0.5 ? 'var(--up)' : 'var(--dn)') + '"></i></s><span class="' + (p >= 0.5 ? 'up' : '') + '">' + pcS(p) + '</span>' : D;
      var md = model(g.g), ln = num(g.sp) ? spTxt(g.sp) : nd1g(g.g) ? '' : D;
      return '<a class="nxr" href="#/cbb/game/' + g.gid + '" data-tip="' + esc((g.home ? 'vs ' : g.n ? 'vs ' : 'at ') + tname(g.opp) + (g.n ? ' (neutral site)' : '') + (num(p) ? ' · ' + pcS(p).replace('&lt;', '<').replace('&gt;', '>') + ' to win' : '') + (md ? ' · ' + md.txt : '')) + '">' +
        '<span class="nd">' + esc(sd(g.date)) + '<small>' + esc(T.day(g.date, false).slice(0, 3)) + (tip(g.tip) ? ' ' + esc(tip(g.tip)) : '') + '</small></span>' +
        '<span class="no"><span class="ha">' + (g.n ? 'n' : g.home ? 'vs' : '@') + '</span>' + logo(g.opp, 22) + '<span class="on">' + esc(tm(g.opp) ? tm(g.opp).short || tname(g.opp) : tname(g.opp)) + '</span>' + (g.cg ? '<span class="cgt">conf</span>' : '') + '</span>' +
        '<span class="np">' + pc + '</span><span class="nl">' + (ln ? esc(Y.t.abbr + ' ' + ln) : '<span class="ndl" data-tip="' + NDTIP + '">' + NDL + '</span>') + '</span></a>';
    }
    function list(k) { var x = gs.filter(function (g) { return inR(g, k); }); return x.length ? '<div class="nx">' + x.map(row).join('') + '</div>' : UI.empty('', 'No games ' + LAB[k] + '.'); }
    var lastM = '', mk = [];
    var rib = '<div class="rib" role="img" aria-label="' + esc('Elo win chance in each of the ' + gs.length + ' remaining games; the list below links every game') + '">' + gs.map(function (g, i) {
      var p = num(g.p) ? g.p : 0.5, ms = g.date.slice(0, 7) !== lastM; if (ms) { mk.push([i, MON[+g.date.slice(5, 7) - 1]]); lastM = g.date.slice(0, 7); }
      var col = p >= 0.5 ? 'color-mix(in oklab, var(--up) ' + Math.round(45 + 110 * (p - 0.5)) + '%, var(--neu))' : 'color-mix(in oklab, var(--dn) ' + Math.round(45 + 110 * (0.5 - p)) + '%, var(--neu))';
      return '<a href="#/cbb/game/' + g.gid + '" tabindex="-1" aria-hidden="true" class="' + (ms && i ? 'ms ' : '') + (inR(g, def) ? 'sel' : '') + '" data-d="' + g.date + '" data-tip="' + esc(sd(g.date) + ' · ' + (g.home ? 'vs ' : '@ ') + abbr(g.opp) + (num(g.p) ? ' · ' + pc0(g.p) : '')) + '"><i style="height:' + Math.max(4, p * 100).toFixed(1) + '%;background:' + col + (g.home ? '' : ';background-image:repeating-linear-gradient(135deg, transparent 0 3px, color-mix(in srgb, var(--pn) 40%, transparent) 3px 5px)') + '"></i></a>';
    }).join('') + '</div><div class="ribx">' + mk.map(function (x) { return '<span style="left:' + (x[0] / gs.length * 100).toFixed(2) + '%">' + x[1] + '</span>'; }).join('') + '</div>' +
      '<div class="ribk"><span>bar height = Elo chance to win · dashed line = 50%</span><span><i style="background:var(--up)"></i>favoured</span><span><i style="background:var(--dn)"></i>underdog</span><span><i style="background:var(--mu);background-image:repeating-linear-gradient(135deg, transparent 0 3px, var(--pn) 3px 5px)"></i>away or neutral</span></div>';
    var html = UI.section({ label: 'Next up <i>· ' + gs.length + ' games left</i>', meta: eloAsof(B), head: '<span data-nxh="' + key + '">' + headFor(def) + '</span>',
      right: UI.seg(key, def, [['week', 'This week'], ['month', 'This month'], ['rest', 'Rest of season']]), body: rib + '<div data-nxl="' + key + '">' + list(def) + '</div><p class="note">Elo forecasts as of ' + esc(T.day(String(B.meta.elo_asof || '').slice(0, 10))) + '; shown as made, never graded.</p>' });
    function wire(el) {
      UI.onSeg(el, key, function (k) {
        var h = el.querySelector('[data-nxh="' + key + '"]'), l = el.querySelector('[data-nxl="' + key + '"]');
        if (h) h.innerHTML = headFor(k); if (l) l.innerHTML = list(k);
        el.querySelectorAll('.rib > [data-d]').forEach(function (c) { c.classList.toggle('sel', c.dataset.d < END[k]); });
      });
    }
    return { html: html, wire: wire };
  }
  function tSchedule(el, Y) {
    var B = Y.B, G = Y.G, Tf = Y.Tf, s = Y.s, seen = {};
    var rows = (Tf.log || []).map(function (x) { seen[x[0]] = 1; return { gid: x[0], date: x[1], opp: x[2], ha: x[3], wl: x[4], us: x[5], them: x[6], mg: x[5] - x[6], ortg: x[7], drtg: x[8], pace: x[9], p: x[10] }; });
    var up = G ? G._g.filter(function (g) { return (g.home === s || g.away === s) && !seen[g.gid] && !played(g); }).map(function (g) { var h = g.home === s; return { gid: g.gid, date: g.date, tip: g.tip, opp: h ? g.away : g.home, ha: g.n ? 'N' : h ? 'H' : 'A', p: num(g.p) ? (h ? g.p : 1 - g.p) : null, sp: num(g.sp) ? (h ? g.sp : -g.sp) : null, note: g.note, cg: g.cg }; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }) : [];
    var w = rows.filter(function (r) { return r.wl === 'W'; }).length, big = rows.slice().sort(function (a, b) { return b.mg - a.mg; })[0], nx = up[0];
    var ha = function (v) { return '<span class="ha">' + (v === 'H' ? 'vs' : v === 'N' ? 'vs' : '@') + '</span>'; };
    var html = UI.section({ label: 'Results <i>· ' + rows.length + ' games</i>', meta: boxAsof(B), head: rows.length ? fit([w + '-' + (rows.length - w) + '; biggest win ' + T.sg(big.mg, 0) + ' against ' + esc(tname(big.opp)) + '.', w + '-' + (rows.length - w) + ' so far.']) : 'No games yet.',
      body: rows.length ? UI.table({ rows: rows.slice().reverse(), dense: true, href: function (r) { return '#/cbb/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'opp', l: 'Opponent', get: function (r) { return tname(r.opp); }, fmt: function (v, r) { return ha(r.ha) + tl(r.opp, { px: 20, link: false }); } },
        { k: 'mg', l: 'Result', num: 1, fmt: function (v, r) { return '<span class="' + (r.wl === 'W' ? 'up' : 'dn') + '">' + r.wl + '</span> ' + r.us + '–' + r.them; } },
        { k: 'p', l: 'Elo %', num: 1, fmt: pc0, tip: 'Elo’s pregame win probability for ' + Y.t.n + ' (as made, not graded)' },
        { k: 'ortg', l: 'Off', num: 1, d: 1, tip: 'Points per 100 possessions' }, { k: 'drtg', l: 'Def', num: 1, d: 1, tip: 'Points allowed per 100 possessions' },
        { k: 'net', l: 'Net', num: 1, get: function (r) { return r.ortg - r.drtg; }, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 } }, { k: 'pace', l: 'Pace', num: 1, d: 1, tip: 'Possessions per 40 minutes' }
      ] }) : '' });
    html += UI.section({ label: 'Still to play <i>· ' + up.length + ' games</i>', meta: eloAsof(B), head: nx ? fit(['Next: ' + (nx.ha === 'A' ? 'at ' : 'vs ') + '<b>' + esc(tname(nx.opp)) + '</b> on ' + esc(T.day(nx.date)) + (num(nx.p) ? ', Elo gives ' + esc(Y.t.n) + ' ' + pc0(nx.p) + '.' : '.')]) : 'No games left on the schedule.',
      body: up.length ? UI.table({ rows: up, dense: true, limit: 12, href: function (r) { return '#/cbb/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v, r) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'tip', l: 'Tip', fmt: function (v) { return '<span class="mono mu">' + esc(tip(v) || 'TBA') + '</span>'; } },
        { k: 'opp', l: 'Opponent', get: function (r) { return tname(r.opp); }, fmt: function (v, r) { return ha(r.ha) + tl(r.opp, { px: 20, link: false }) + (r.cg ? '<span class="cgt" data-tip="Conference game">conf</span>' : ''); } },
        { k: 'p', l: 'Win %', num: 1, fmt: pc0, g: 'Elo forecast', tip: 'Elo’s chance for ' + Y.t.n + ' to win' },
        { k: 'sp', l: 'Margin', num: 1, fmt: spTxt, g: 'Elo forecast', tip: 'Elo’s expected margin for ' + Y.t.n + ' (negative = favoured)' },
        { k: 'note', l: 'Event', fmt: function (v, r) { return '<span class="mu">' + esc(v || (r.ha === 'N' ? 'Neutral site' : '')) + '</span>'; } }
      ] }) + '<p class="note">Forecasts from Elo as of ' + esc(T.day(String(B.meta.elo_asof || '').slice(0, 10))) + '; shown as made, never graded.</p>' : '' });
    el.innerHTML = html;
  }
  function pRow(h, P, B) {
    var t = P.tot || [0], a = advOf(P).a;
    return { h: h, P: P, n: P.n, pos: posS(P), ptip: posTip(P), ht: P.ht, yr: P.yr, age: num(P.age) ? P.age : null, bd1: P.bd1, gp: t[0] || 0, gs: t[1], mpg: pg(t, 'min'), pts: pg(t, 'pts'), reb: pg(t, 'reb'), ast: pg(t, 'ast'), stl: pg(t, 'stl'), blk: pg(t, 'blk'), tov: pg(t, 'tov'),
      fg: t[C.fga] ? t[C.fgm] / t[C.fga] * 100 : null, fg3: t[C.tpa] ? t[C.tpm] / t[C.tpa] * 100 : null, tpa: t[C.tpa], ft: t[C.fta] ? t[C.ftm] / t[C.fta] * 100 : null, ts: a.ts, efg: a.efg, usg: a.usg,
      net: P.r ? P.r.net : null, rk: P.rk || null, sd: P.r ? P.r.sd : null, poss: P.r ? P.r.poss : null };
  }
  function advOf(P) { var ks = (CP && CP.adv_keys) || AK0, a = {}, p = {}; ks.forEach(function (k, i) { a[k] = P.adv ? P.adv[i] : null; p[k] = P.pct ? P.pct[i] : null; }); return { a: a, p: p }; }
  function fromTxt(f) { if (!f) return ''; return tm(f) ? tl(f, { px: 16, name: false }) : '<span class="mu">' + esc(f) + '</span>'; }
  function recTxt(r) { return r && (r.st || r.rk) ? (r.st ? r.st + '-star' : '') + (r.rk ? (r.st ? ', ' : '') + '#' + r.rk : '') + (r.yr ? ' (' + r.yr + ')' : '') : ''; }
  function tRoster(el, Y) {
    var B = Y.B, Tf = Y.Tf, rost = Tf.rost || [], seen = {};
    var rows = rost.map(function (x) { seen[x[0]] = 1; var P = Tf.pl[x[0]]; var o = P ? pRow(x[0], P, B) : { h: x[0], n: x[1], pos: posG(x[3]), ht: x[4], yr: x[5], gp: 0 }; o.jn = x[2]; o.from = P && P.from; o.rec = P && P.rec; o.n = o.n || x[1]; if (!P) { o.pos = x[3] && !/not available/i.test(x[3]) ? posG(x[3]) : ''; o.ptip = x[3] ? 'Listed position: ' + x[3] : ''; } return o; });
    tPlayers(Tf).forEach(function (x) { if (!seen[x.h]) { var o = pRow(x.h, x.P, B); o.from = x.P.from; o.rec = x.P.rec; rows.push(o); } });
    var nP = rows.filter(function (r) { return r.gp; }).length, tr = rows.filter(function (r) { return r.from; }).length;
    el.innerHTML = UI.section({ label: 'Roster <i>· ' + rows.length + ' players</i>', meta: UI.asof(B.meta.r_asof, 'ratings as of ') + ' · ' + boxAsof(B, 'box thru '),
      head: fit([rows.length + ' on the roster, ' + nP + ' with minutes' + (tr ? ', ' + tr + ' transfer' + (tr === 1 ? '' : 's') : '') + '; ratings are on the college scale.', rows.length + ' on the roster, ' + nP + ' with minutes.']), right: scaleTag(),
      body: UI.table({ rows: rows, sort: 'mpg', dense: true, href: function (r) { return phref(r.h); }, cols: [
        { k: 'jn', l: '#', num: 1, get: function (r) { return r.jn == null || r.jn === '' ? null : +r.jn; }, fmt: function (v, r) { return esc(r.jn == null ? '' : r.jn); }, w: '34px' },
        { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + pface(r.n, Y.s, 26, { round: true }, r.h) + plink(r.h, r.n) + '</span>'; } },
        { k: 'pos', l: 'Pos', fmt: function (v, r) { return v ? '<span class="ps"' + (r.ptip ? ' data-tip="' + esc(r.ptip) + '"' : '') + '>' + esc(v) + '</span>' : D; } },
        { k: 'ht', l: 'Ht', num: 1, fmt: function (v) { return ht(v) || D; } },
        { k: 'yr', l: 'Yr', num: 1, d: 0, tip: yrTip() },
        { k: 'age', l: 'Age', num: 1, fmt: ageH, tip: AGE_TIP },
        { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
        { k: 'pts', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'reb', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'ast', l: 'AST', num: 1, d: 1, g: 'Per game' },
        { k: 'net', l: 'Rating', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: SCALE, tip: 'Points per 100 possessions against an average D1 player (college scale)' },
        { k: 'rk', l: 'Rank', num: 1, fmt: function (v) { return v ? T.rk(v, B.nR) : '<span class="dim">' + D + '</span>'; }, g: SCALE, tip: 'Among ' + B.nR + ' rated D1 players' },
        { k: 'from', l: 'From', get: function (r) { return r.from || ''; }, fmt: function (v) { return v ? fromTxt(v) : ''; }, tip: 'Last season\'s team (transfers)' },
        { k: 'rec', l: 'Recruit', get: function (r) { return r.rec && r.rec.rk ? r.rec.rk : null; }, num: 1, fmt: function (v, r) { return '<span class="mu">' + esc(recTxt(r.rec)) + '</span>'; }, tip: 'Best recruiting rank (247 composite)' }
      ] }) + '<p class="note">Players without minutes this season are listed from the roster; only players with minutes have pages. Yr counts college seasons on record, not eligibility. ' + rNote(B) + '.</p>' });
  }
  function tStats(el, Y) {
    var B = Y.B, rows = tPlayers(Y.Tf).filter(function (x) { return x.P.tot && x.P.tot[0]; }).map(function (x) { return pRow(x.h, x.P, B); });
    var top = rows.slice().sort(function (a, b) { return b.pts - a.pts; })[0];
    el.innerHTML = UI.section({ label: 'Player stats <i>· per game</i>', meta: boxAsof(B), head: top ? fit(['<b>' + esc(top.n) + '</b> leads the team with ' + f1(top.pts) + ' points a game on ' + f1(top.ts) + '% true shooting.', '<b>' + esc(top.n) + '</b> leads with ' + f1(top.pts) + ' points a game.']) : 'No players with minutes yet.',
      body: UI.table({ rows: rows, sort: 'mpg', dense: true, href: function (r) { return phref(r.h); }, cols: [
        { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + pface(r.n, Y.s, 24, { round: true }, r.h) + plink(r.h, r.n) + '</span>'; } },
        { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'gs', l: 'GS', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
        { k: 'pts', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'reb', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'ast', l: 'AST', num: 1, d: 1, g: 'Per game' }, { k: 'stl', l: 'STL', num: 1, d: 1, g: 'Per game' }, { k: 'blk', l: 'BLK', num: 1, d: 1, g: 'Per game' }, { k: 'tov', l: 'TOV', num: 1, d: 1, g: 'Per game' },
        { k: 'fg', l: 'FG%', num: 1, d: 1, g: 'Shooting' }, { k: 'fg3', l: '3P%', num: 1, d: 1, g: 'Shooting', ctip: function (v, r) { return r.tpa ? r.tpa + ' attempts' : ''; } }, { k: 'ft', l: 'FT%', num: 1, d: 1, g: 'Shooting' },
        { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Shooting', heat: 'auto' }, { k: 'efg', l: 'eFG%', num: 1, d: 1, g: 'Shooting' }, { k: 'usg', l: 'USG%', num: 1, d: 1, g: 'Shooting', tip: 'Share of team plays used on the floor' },
        { k: 'net', l: 'Rating', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: SCALE, tip: 'College scale' }, { k: 'sd', l: '±', num: 1, d: 1, g: SCALE, tip: 'Uncertainty of the rating (one standard error)' }
      ] }) });
  }
  function tShooting(el, Y) {
    var B = Y.B, Tf = Y.Tf, sh = Tf.sh || [], keys = Tf.keys || [];
    if (!sh.length) { el.innerHTML = UI.section({ label: 'Shooting', meta: boxAsof(B), head: 'No shots on record this season.', body: UI.empty('', '') }); return; }
    var who = {}; sh.forEach(function (x) { who[x[4]] = (who[x[4]] || 0) + 1; });
    var opts = Object.keys(who).map(Number).filter(function (i) { return keys[i] && Tf.pl[keys[i]]; }).sort(function (a, b) { return who[b] - who[a]; });
    if (ST.tply && opts.indexOf(+ST.tply) < 0) ST.tply = '';
    function draw() {
      var list = ST.tply === '' ? sh : sh.filter(function (x) { return x[4] === +ST.tply; }), z = zoneOf(list), m = list.filter(function (x) { return x[2]; }).length;
      var nm = ST.tply === '' ? esc(Y.t.n) : esc(Tf.pl[keys[+ST.tply]].n);
      var ctl = '<label class="sel"><span>Shooter</span><select id="cbtsp" aria-label="Shooter"><option value="">Whole team</option>' + opts.map(function (i) { return '<option value="' + i + '"' + (String(i) === ST.tply ? ' selected' : '') + '>' + esc(Tf.pl[keys[i]].n) + ' (' + who[i] + ')</option>'; }).join('') + '</select></label>';
      el.innerHTML = UI.section({ label: 'Shot chart <i>· ' + list.length + ' shots</i>', meta: boxAsof(B, 'play-by-play thru '), head: fit([nm + ' take' + (ST.tply === '' ? '' : 's') + ' ' + Math.round(share(z, ['rim'])) + '% of shots at the rim (D1 ' + Math.round(share(B.lg.zone, ['rim'])) + '%) and ' + Math.round(share(z, ['c3', 'ab3'])) + '% from three (' + Math.round(share(B.lg.zone, ['c3', 'ab3'])) + '%).']),
        right: UI.seg('cbtmode', ST.tmode, [['dots', 'Shots'], ['hex', 'Hex']]),
        body: '<div class="ctl">' + ctl + '</div><div style="height:12px"></div><div class="g2">' + UI.card({ body: court({ shots: list, mode: ST.tmode, lg: B.lg.zone, r: 18, k: 3 }) + UI.courtLegend(ST.tmode, list.length) }) + UI.card({ title: 'Shot diet', meta: m + '-' + list.length + ' FG', body: UI.diet({ zone: z, lg: B.lg.zone }) }) + '</div>' +
          '<p class="note">Colour = FG% against the D1 average in that zone. Shot maps follow the play-by-play; the court is drawn to college lines.</p>' });
      var s = el.querySelector('#cbtsp'); if (s) s.addEventListener('change', function () { ST.tply = s.value; draw(); });
      UI.onSeg(el, 'cbtmode', function (v) { ST.tmode = v; draw(); });
    }
    draw();
  }

  /* ================= Players ================= */
  var PTABS = [['board', 'Board'], ['advanced', 'Advanced']];
  function players(X, sub) {
    var B = X.B, tab = T.tab(sub, PTABS), confs = Object.keys(B.confs).sort();
    X.root.innerHTML = page({ crumbs: tab === 'advanced' ? [['Players', '#/cbb/players'], 'Advanced'] : ['Players'], title: 'Players', sub: '<span>' + B.PL.filter(function (p) { return p.gp; }).length + ' D1 players with minutes · ' + esc(B.meta.season) + '</span><span class="m">' + SCALE + ' ratings</span>', tabs: PTABS, tab: tab, base: '#/cbb/players' }) + '<div id="cbpl">' + (tab === 'advanced' ? UI.skel(400) : '') + '</div>';
    var el = X.root.querySelector('#cbpl');
    var ctl = function (adv) {
      return '<div class="ctl"><label class="sel"><span>Conference</span><select id="cbpc" aria-label="Conference"><option value="">All conferences</option>' + confs.map(function (c) { return '<option value="' + esc(c) + '"' + (ST.pconf === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
        UI.seg('cbpos', ST.ppos, [['', 'All'], ['G', 'Guards'], ['F', 'Forwards'], ['C', 'Centers']], 'Position') + UI.seg('cbmin', ST.pmin, [['0', 'All'], ['10', '10+ min'], ['20', '20+ min']], 'Minutes a game') +
        (adv ? UI.seg('cbage', ST.page, [['all', 'Any age'], ['20', 'Under 20'], ['22', '20–21'], ['23', '22+']], 'Age') + UI.seg('cbq', ST.pq, [['', 'Everyone'], ['1', 'Qualified']], 'Qualified') : '') + '</div>';
    };
    var base = function (r) {
      if (ST.pconf) { var t = tm(r.t); if (!t || t.conf !== ST.pconf) return false; }
      if (ST.ppos && r.g3 !== ST.ppos) return false;
      if (+ST.pmin && !(r.mpg >= +ST.pmin)) return false;
      return true;
    };
    var posCol = { k: 'pos', l: 'Pos', get: function (r) { return r.p5 || r.g3 || ''; }, fmt: function (v, r) { return v ? '<span class="ps"' + (r.ptip ? ' data-tip="' + esc(r.ptip) + '"' : '') + '>' + esc(v) + '</span>' : D; }, tip: 'In-house position (PG…C) where we have one, else the listed position' };
    var who = function (v, r) { return '<span class="pnm">' + pface(r.n, r.t, 24, { round: true }, r.h) + plink(r.h, r.n) + '</span>'; };
    var team = function () { return { k: 'tm', l: 'Team', get: function (r) { return abbr(r.t); }, fmt: function (v, r) { return tl(r.t, { px: 18, name: false }); } }; };
    var rating = [{ k: 'net', l: 'Rating', num: 1, fmt: function (v) { return T.sg(v, 1); }, heat: { mid: 0 }, g: SCALE, tip: 'Points per 100 possessions against an average D1 player', ctip: function (v, r) { return r.rk ? T.ordinal(r.rk) + ' of ' + B.nR + ' rated' : ''; } },
      { k: 'rk', l: 'Rank', num: 1, fmt: function (v) { return v ? T.rk(v, B.nR) : '<span class="dim">' + D + '</span>'; }, g: SCALE, tip: 'Among ' + B.nR + ' rated D1 players' }];
    if (tab === 'board') {
      var all = B.PL.filter(function (p) { return p.gp > 0; }).map(function (p) { p.ptip = posTip(p); return p; });
      var filt = function () { return all.filter(base); }, rows = filt(), top = rows.filter(function (r) { return r.rk; }).sort(function (a, b) { return a.rk - b.rk; })[0];
      el.innerHTML = UI.section({ label: 'Player board <i>· ' + esc(B.meta.season) + '</i>', meta: UI.asof(B.meta.r_asof, 'ratings as of ') + ' · ' + boxAsof(B, 'box thru '), head: top ? fit(['<b>' + esc(top.n) + '</b> (' + esc(abbr(top.t)) + ') rates best: ' + T.sg(top.net, 1) + ' on the college scale.', '<b>' + esc(top.n) + '</b> rates best: ' + T.sg(top.net, 1) + '.']) : 'No rated players yet.', right: scaleTag(),
        body: ctl(false) + '<div style="height:12px"></div>' + UI.table({ id: 'cbpltab', rows: rows, sort: 'net', dense: true, limit: 60, href: function (r) { return phref(r.h); }, empty: 'No players match these filters.', cols: [
          { k: 'n', l: 'Player', st: 1, fmt: who }, team(), posCol,
          { k: 'ht', l: 'Ht', num: 1, fmt: function (v) { return ht(v) || D; } }, { k: 'yr', l: 'Yr', num: 1, d: 0, tip: yrTip() },
          { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
          { k: 'ppg', l: 'PTS', num: 1, d: 1, g: 'Per game' }, { k: 'rpg', l: 'REB', num: 1, d: 1, g: 'Per game' }, { k: 'apg', l: 'AST', num: 1, d: 1, g: 'Per game' }, { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Per game', heat: 'auto' }
        ].concat(rating) }) + '<p class="note">' + rNote(B) + ' and shrink low-minute players toward average. Yr counts college seasons on record, not eligibility. The Advanced tab adds rates, age and percentile filters.</p>' });
      wire(el, function () { UI.tableRows('cbpltab', filt()); });
      return;
    }
    T.statsCBBP().then(function (P) {
      if (!X.alive()) return;
      if (!P) { el.innerHTML = UI.empty('Advanced stats are not in this build', 'stats/cbb/players.js is missing.'); return; }
      /* players.js is lean (6 Dec r5b): per HPID only q, sd, pb5, pbsd + adv_keys; name, team, games, age, rating come from index.js */
      var ks = P.adv_keys || AK0, pc = {}, bi = {}; (P.cols || []).forEach(function (k, i) { pc[k] = i; }); (B.pcols || []).forEach(function (k, i) { bi[k] = i; });
      var all = Object.keys(P.players).filter(function (h) { return B.players[h]; }).map(function (h) {
        var x = P.players[h], b = B.players[h], c = function (k) { return pc[k] == null ? null : x[pc[k]]; }, v = function (k) { return bi[k] == null ? null : b[bi[k]]; };
        var o = { h: h, n: v('n'), t: v('t'), gp: v('gp') || 0, age: num(v('age')) ? v('age') : null, bd1: v('bd1'), q: c('q'), net: v('net'), rk: v('rk') || null, sd: c('sd'), pb: v('pb'), pbp: v('pbp'), pb5: c('pb5'), pbsd: c('pbsd'), pos: v('pos') };
        ks.forEach(function (k) { o[k] = c(k); }); o.ptip = posTip(o); o.p5 = pos5(o); o.g3 = o.p5 ? G3[o.p5] : posG(o.pos); return o;
      }).filter(function (r) { return r.gp > 0; });
      var filt = function () { return all.filter(function (r) { if (!base(r)) return false; if (ST.pq && !r.q) return false; var a = r.age; if (ST.page === '20' && !(a < 20)) return false; if (ST.page === '22' && !(a >= 20 && a < 22)) return false; if (ST.page === '23' && !(a >= 22)) return false; return true; }); };
      var nA = all.filter(function (r) { return num(r.age); }).length;
      el.innerHTML = UI.section({ label: 'Advanced <i>· rates per 40 minutes</i>', meta: boxAsof(B, 'box thru '), head: fit(['Rates for every D1 player; ages for the ' + nA + ' with a birth date on file.']), right: scaleTag(),
        body: ctl(true) + '<div style="height:12px"></div>' + UI.table({ id: 'cbpladv', rows: filt(), sort: 'net', dense: true, limit: 60, href: function (r) { return phref(r.h); }, empty: 'No players match these filters.', cols: [
          { k: 'n', l: 'Player', st: 1, fmt: who }, team(), posCol,
          { k: 'age', l: 'Age', num: 1, fmt: ageH, tip: AGE_TIP }, { k: 'gp', l: 'GP', num: 1, d: 0 }, { k: 'mpg', l: 'MPG', num: 1, d: 1 },
          { k: 'usg', l: 'USG%', num: 1, d: 1, g: 'Efficiency' }, { k: 'ts', l: 'TS%', num: 1, d: 1, g: 'Efficiency', heat: 'auto' }, { k: 'efg', l: 'eFG%', num: 1, d: 1, g: 'Efficiency' }, { k: 'fg3', l: '3P%', num: 1, d: 1, g: 'Efficiency' }, { k: 'tpar', l: '3PAr', num: 1, d: 1, g: 'Efficiency', tip: 'Share of shots from three' },
          { k: 'ast_pct', l: 'AST%', num: 1, d: 1, g: 'Rates' }, { k: 'tov_pct', l: 'TOV%', num: 1, d: 1, g: 'Rates' }, { k: 'orb_pct', l: 'ORB%', num: 1, d: 1, g: 'Rates' }, { k: 'drb_pct', l: 'DRB%', num: 1, d: 1, g: 'Rates' },
          { k: 'pts40', l: 'PTS', num: 1, d: 1, g: 'Per 40' }, { k: 'reb40', l: 'REB', num: 1, d: 1, g: 'Per 40' }, { k: 'ast40', l: 'AST', num: 1, d: 1, g: 'Per 40' }, { k: 'stl40', l: 'STL', num: 1, d: 1, g: 'Per 40' }, { k: 'blk40', l: 'BLK', num: 1, d: 1, g: 'Per 40' }
        ].concat(rating).concat([{ k: 'sd', l: '±', num: 1, d: 1, g: SCALE, tip: 'Uncertainty of the rating (one standard error)' }]) }) + '<p class="note">Qualified = ' + esc(B.meta.qual || '') + '. Age filters include one-source dates (dotted underline) and leave out players with no birth date.</p>' });
      wire(el, function () { UI.tableRows('cbpladv', filt()); });
    });
    function wire(e2, upd) {
      var s = e2.querySelector('#cbpc'); if (s) s.addEventListener('change', function () { ST.pconf = s.value; upd(); });
      UI.onSeg(e2, 'cbpos', function (v) { ST.ppos = v; upd(); }); UI.onSeg(e2, 'cbmin', function (v) { ST.pmin = v; upd(); });
      UI.onSeg(e2, 'cbage', function (v) { ST.page = v; upd(); }); UI.onSeg(e2, 'cbq', function (v) { ST.pq = v; upd(); });
    }
  }

  /* ================= Bracketology (Elo season sims; team.elo tournament fields, export_cbb.py round 7) ================= */
  /* The page only reads the sims' per-team fields. Projected field = the likeliest automatic-bid winner of each conference
     (highest p_auto) + the best remaining eligible teams by p_atlarge until the field holds round(sum p_ncaa) teams; seed lines =
     that field ordered by average seed (S-curve), each line as many teams as the sims put on it on average (sum of seed_k);
     the lowest 2 x (size - 4) teams of a line over four play in the Opening Round. A better selection model changes the fields,
     not this code. */
  function projField(B) {
    var rows = B.slugs.map(function (s) { var t = B.teams[s], o = tour(t); return o && o.has && o.el ? { s: s, t: t, o: o } : null; }).filter(Boolean);
    if (!rows.length) return null;
    var sum = function (f) { return rows.reduce(function (a, r) { return a + (f(r) || 0); }, 0); }, N = Math.round(sum(function (r) { return r.o.ncaa; }));
    var byC = {}; rows.forEach(function (r) { var c = r.t.conf; if (r.o.auto > 0 && (!byC[c] || r.o.auto > byC[c].o.auto)) byC[c] = r; });
    var autos = Object.keys(byC).map(function (c) { byC[c].aq = true; return byC[c]; });
    var rest = rows.filter(function (r) { return !r.aq; }).sort(function (a, b) { return (b.o.atl - a.o.atl) || (b.o.ncaa - a.o.ncaa); });
    var atl = rest.slice(0, Math.max(0, N - autos.length)); atl.forEach(function (r) { r.al = true; });
    var field = autos.concat(atl).sort(function (a, b) { return (a.o.seed || 17) - (b.o.seed || 17) || b.o.ncaa - a.o.ncaa; });
    var ex = []; for (var k = 0; k < 16; k++) ex.push(sum(function (r) { return r.o.sd[k]; }));
    var sz = ex.map(function (v) { return Math.max(0, Math.round(v)); }), tot = function () { return sz.reduce(function (a, b) { return a + b; }, 0); };
    while (tot() !== field.length) { var up = tot() < field.length, bi = -1; ex.forEach(function (v, i) { var d = v - sz[i]; if (!up && sz[i] <= 0) return; if (bi < 0 || (up ? d > ex[bi] - sz[bi] : d < ex[bi] - sz[bi])) bi = i; }); if (bi < 0) break; sz[bi] += up ? 1 : -1; }
    var lines = [], i0 = 0;
    sz.forEach(function (n, k) { var L = field.slice(i0, i0 + n); i0 += n; L.forEach(function (r, j) { r.line = k + 1; r.or = n > 4 && j >= n - 2 * (n - 4); }); lines.push(L); });
    field.forEach(function (r, i) { r.sc = i + 1; });
    var inF = {}; field.forEach(function (r) { inF[r.s] = r; });
    return { rows: rows, field: field, lines: lines, autos: autos, atl: atl, out: rest.slice(atl.length), N: N, inF: inF };
  }
  function bracket(X) {
    var B = X.B, PF = projField(B), sims = String(B.meta.elo_sims || '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var hdr = function (sub) { return page({ crumbs: ['Bracketology'], title: 'Bracketology', sub: sub }); };
    if (!PF) { X.root.innerHTML = hdr('<span>' + esc(B.meta.season) + '</span>') + UI.empty('No tournament simulation in this build', 'The NCAA fields arrive with the next college export (export_cbb.py).'); return; }
    var meta = eloAsof(B), ones = PF.lines[0] || [];
    X.root.innerHTML = hdr('<span>Projected NCAA field · ' + PF.field.length + ' teams</span><span class="m">' + sims + ' simulated seasons · ' + PF.autos.length + ' automatic bids · ' + PF.atl.length + ' at-large</span>') + '<div id="cbbk"></div>';
    var cs = Object.keys(B.confs).map(function (c) {
      var ts = PF.rows.filter(function (r) { return r.t.conf === c; }), fav = ts.slice().sort(function (a, b) { return b.o.auto - a.o.auto; })[0];
      return { c: c, n: B.confs[c].n, k: B.confs[c].teams.length, ex: ts.reduce(function (a, r) { return a + r.o.ncaa; }, 0), pr: PF.field.filter(function (r) { return r.t.conf === c; }).length, fav: fav, fa: fav ? fav.o.auto : null,
        mb: ts.filter(function (r) { return r.o.atl >= 0.5; }).length };
    }).sort(function (a, b) { return b.ex - a.ex; });
    var chip = function (r) {
      var o = r.o, tip = r.t.n + ' (' + r.t.conf + ') · in the field ' + T.fx(100 * o.ncaa, 1) + '% · average seed ' + f1(o.seed) + ' · automatic bid ' + T.fx(100 * o.auto, 1) + '% · at-large ' + T.fx(100 * o.atl, 1) + '%' + (r.or ? ' · projected Opening Round' : '');
      return '<a class="slc' + (r.or ? ' or' : '') + '" href="' + tHref(r.s) + '" data-tc="' + esc(r.s) + '" data-tip="' + esc(tip) + '">' + logo(r.s, 20) + '<span class="sn">' + esc(r.t.short || r.t.n) + '</span><small>' + esc(r.t.conf) + (r.aq ? ' · <b>AQ</b>' : '') + '</small>' + (r.or ? '<em>OR</em>' : '') + '</a>';
    };
    var line = function (L, k) { return '<div class="slr"><b class="sln" data-tip="' + (k + 1) + ' seeds' + (L.length > 4 ? ': ' + (L.length - 4) + ' Opening Round game' + (L.length - 4 === 1 ? '' : 's') + ' for the last ' + (L.length - 4 === 1 ? 'slot' : (L.length - 4) + ' slots') : '') + '">' + (k + 1) + '</b><div class="slt">' + L.map(chip).join('') + '</div></div>'; };
    var top = cs[0], lead = fit([ones.length ? UI.list(ones.map(function (r) { return '<b>' + esc(r.t.n) + '</b>'; })) + ' are the projected 1 seeds; the <b>' + esc(top.c) + '</b> projects the most bids (' + top.pr + ').' : '', ones.length ? UI.list(ones.map(function (r) { return '<b>' + esc(r.t.short || r.t.n) + '</b>'; })) + ' are the projected 1 seeds.' : '']);
    var html = UI.section({ label: 'Seed lines <i>· projected field</i>', meta: meta, head: lead, right: '<span class="leg">AQ = automatic bid · OR = Opening Round</span>',
      body: '<div class="tcw slg"><div>' + PF.lines.slice(0, 8).map(function (L, k) { return line(L, k); }).join('') + '</div><div>' + PF.lines.slice(8).map(function (L, k) { return line(L, k + 8); }).join('') + '</div></div>' +
        '<p class="note">Projected field: the likeliest automatic-bid winner of each conference, then the best remaining teams by at-large chance until the field holds ' + PF.N + ' teams. Lines follow the S-curve of average seed, each as large as the sims make it on average. No bracketing rules (regions, conference separation). Elo forecasts as made, never graded.</p>' });
    /* bubble: the last four at-large teams in, then the next eight out */
    var li = PF.atl.slice(-4).reverse(), fo = PF.out.slice(0, 4), no = PF.out.slice(4, 8);
    var brow = function (r, st, i) { return { s: r.s, t: r.t, n: r.t.n, st: st, sti: i, conf: r.t.conf, w: r.t.w, l: r.t.l, atl: r.o.atl, pn: r.o.ncaa, auto: r.o.auto, erk: r.t.elo && r.t.elo.rk, sor: r.t.elo && r.t.elo.sor_rk }; };
    var bub = li.map(function (r, i) { return brow(r, 'Last in', i); }).concat(fo.map(function (r, i) { return brow(r, 'First out', 4 + i); })).concat(no.map(function (r, i) { return brow(r, 'Next out', 8 + i); }));
    var bcols = [{ k: 'sti', l: '', nosort: 1, w: '74px', fmt: function (v, r) { return '<span class="bst' + (r.st === 'Last in' ? ' in' : '') + '">' + r.st + '</span>'; } },
      { k: 'n', l: 'Team', st: 1, nosort: 1, fmt: function (v, r) { return tl(r.s, { px: 20, link: false }); } },
      { k: 'conf', l: 'Conf', nosort: 1, fmt: function (v) { return '<span class="mono sm mu">' + esc(v) + '</span>'; } },
      { k: 'wp', l: 'W-L', num: 1, nosort: 1, fmt: function (v, r) { return r.w + '-' + r.l; } },
      oddsCol('atl', 'At-large', 'Chance to make the field as an at-large team', 1), oddsCol('pn', 'Field', 'Chance to make the field either way', 1),
      { k: 'erk', l: 'Elo', num: 1, nosort: 1, fmt: function (v) { return v ? T.ordinal(v) : D; }, tip: 'Elo rank of ' + B.nT }, { k: 'sor', l: 'SOR', num: 1, nosort: 1, fmt: function (v) { return v ? T.ordinal(v) : D; }, tip: 'Strength-of-record rank: wins against a bubble team’s expectation so far' }];
    var bh = li.length && fo.length ? fit(['<b>' + esc(li[0].t.n) + '</b> is the last team in (' + pcO(li[0].o.atl) + ' at-large); <b>' + esc(fo[0].t.n) + '</b> the first out (' + pcO(fo[0].o.atl) + ').']) : '';
    var bubble = UI.section({ label: 'Bubble <i>· at-large</i>', meta: meta, head: bh, body: '<div class="tcw">' + UI.table({ id: 'cbbub', rows: bub, sort: 'sti', asc: true, dense: true, href: function (r) { return tHref(r.s); }, cols: bcols }) + '</div><p class="note">Ordered by at-large chance among teams that do not hold their conference’s likeliest automatic bid.</p>' });
    var cbody = '<div class="tcw">' + UI.table({ rows: cs, sort: 'ex', dense: true, limit: 12, href: function (r) { return cHref(r.c); }, cols: [
      { k: 'c', l: 'Conference', st: 1, fmt: function (v, r) { return '<span class="cfn"><b>' + esc(v) + '</b><span>' + esc(r.n) + '</span></span>'; } },
      { k: 'ex', l: 'Expected', num: 1, d: 1, heat: { domain: [0, Math.max(4, top.ex)], seq: true, max: 34, gamma: 1.1 }, tip: 'Expected NCAA bids: the sum of each member’s chance to make the field' },
      { k: 'pr', l: 'Projected', num: 1, d: 0, tip: 'Bids in the projected field above' },
      { k: 'fa', l: 'Auto-bid favourite', fmt: function (v, r) { return r.fav ? '<span class="afv">' + tl(r.fav.s, { px: 18, link: false }) + '<span class="mono sm mu">' + pcO(v) + '</span></span>' : D; }, tip: 'Likeliest winner of the automatic bid (usually the conference tournament)' }
    ] }) + '</div>';
    var conf = UI.section({ label: 'Conference bids', meta: meta, head: fit(['The <b>' + esc(top.c) + '</b> expects ' + f1(top.ex) + ' bids; ' + cs.filter(function (c) { return c.ex >= 1.5; }).length + ' conferences expect more than one.']), body: cbody });
    /* round odds for every eligible team with a 0.5%+ chance */
    var ro = PF.rows.filter(function (r) { return r.o.ncaa >= 0.005; }).map(function (r) { var o = r.o, p = PF.inF[r.s]; return { s: r.s, t: r.t, n: r.t.n, line: p ? p.line : null, or: p && p.or, conf: r.t.conf, w: r.t.w, l: r.t.l, pn: o.ncaa, sds: o.seed || 99, o: o, r32: o.r32, s16: o.s16, e8: o.e8, f4: o.f4, fin: o.fin, title: o.title }; });
    var mx = function (k) { return Math.max.apply(null, ro.map(function (r) { return r[k] || 0; })) || 1; };
    var fav = ro.slice().sort(function (a, b) { return b.title - a.title; })[0];
    var rcols = [{ k: 'line', l: 'Seed', num: 1, w: '46px', fmt: function (v, r) { return v ? v + (r.or ? '<sup>OR</sup>' : '') : '<span class="dim">' + D + '</span>'; }, tip: 'Seed line in the projected field (blank = projected out)' },
      { k: 'n', l: 'Team', st: 1, fmt: function (v, r) { return tl(r.s, { px: 20, link: false }); } },
      { k: 'conf', l: 'Conf', fmt: function (v) { return '<span class="mono sm mu">' + esc(v) + '</span>'; } },
      { k: 'wp', l: 'W-L', num: 1, get: function (r) { return r.w + r.l ? r.w / (r.w + r.l) : 0; }, fmt: function (v, r) { return r.w + '-' + r.l; } },
      oddsCol('pn', 'Field', 'Makes the NCAA tournament', 1),
      { k: 'sds', l: seedHead(), num: false, fmt: function (v, r) { return seedCells(r.o, r.t.abbr); }, tip: 'Seed odds 1-16, brighter = likelier (sorts by average seed)' }]
      .concat(RNDS.map(function (x) { return oddsCol(x[0], { r32: 'R32', s16: 'S16', e8: 'E8', f4: 'F4', fin: 'Final', title: 'Title' }[x[0]], x[1] + (x[2] ? ': ' + x[2] : ''), mx(x[0]), 'Reaches'); }));
    var odds = UI.section({ label: 'Round by round <i>· every team with a 0.5%+ chance</i>', meta: meta, head: fav ? fit(['<b>' + esc(fav.n) + '</b> win the title in ' + pcO(fav.title) + ' of simulated seasons; ' + ro.filter(function (r) { return r.title >= 0.01; }).length + ' teams reach 1%.']) : '',
      body: '<div class="tcw">' + UI.table({ id: 'cbbro', rows: ro, sort: 'title', dense: true, limit: 40, href: function (r) { return tHref(r.s); }, cols: rcols }) + '</div><p class="note">Each column: the share of ' + sims + ' simulated seasons in which the team gets that far. Colour runs from 0 to the column’s highest value. The sims play out conference tournaments and a 76-team field (12 Opening Round games); shown as made, never graded.</p>' });
    X.root.querySelector('#cbbk').innerHTML = html + '<div class="g2">' + bubble + conf + '</div>' + odds;
    rowKeys(X.root, X.stops);
  }

  /* ================= Prospects (stats/draft.js) ================= */
  function draft(X) {
    var B = X.B;
    X.root.innerHTML = page({ crumbs: ['Prospects'], title: 'Prospects', sub: '<span>2027 NBA draft class · college players</span>' }) + '<div id="cbdr">' + UI.skel(400) + '</div>';
    T.statsDraft().then(function (Dr) {
      if (!X.alive()) return;
      var el = X.root.querySelector('#cbdr');
      if (!Dr) { el.innerHTML = UI.empty('The draft board is not in this build', 'stats/draft.js is missing.'); return; }
      var c = {}; Dr.cols.forEach(function (k, i) { c[k] = i; });
      var all = Dr.rows.map(function (r) { var o = {}; Object.keys(c).forEach(function (k) { o[k] = r[c[k]]; }); o.h = o.hpid; o.g3 = /^[GFC]$/.test(o.pos || '') ? o.pos : posG(o.pos) || (POS5[o.pos] ? G3[o.pos] : ''); return o; });
      var filt = function () { return all.filter(function (r) { if (ST.dpos && r.g3 !== ST.dpos) return false; if (ST.dp && !(r.p >= +ST.dp)) return false; return true; }); };
      var top = all[0], n50 = all.filter(function (r) { return r.p >= 0.5; }).length;
      var notes = (Dr.meta.notes || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
      var ctl = '<div class="ctl">' + UI.seg('cbdpos', ST.dpos, [['', 'All'], ['G', 'Guards'], ['F', 'Forwards'], ['C', 'Centers']], 'Position') + UI.seg('cbdp', ST.dp, [['', 'Everyone'], ['0.1', '10%+ to be drafted'], ['0.5', '50%+']], 'Chance to be drafted') + '</div>';
      el.innerHTML = UI.section({ label: 'Draft board <i>· 2027</i>', meta: UI.asof(String(Dr.meta.built || '').slice(0, 10), 'board as of '),
        head: top ? fit(['<b>' + esc(top.n) + '</b> tops the board: ' + pc0(top.p) + ' to be drafted, median pick ' + slotTxt(top.slot) + '; ' + n50 + ' players are 50%+.', '<b>' + esc(top.n) + '</b> tops the board.']) : 'No players on the board.',
        body: (notes ? '<ul class="dnotes">' + notes + '</ul>' : '') + ctl + '<div style="height:12px"></div>' + UI.table({ id: 'cbdrt', rows: filt(), sort: 'rk', asc: true, dense: true, limit: 100, href: function (r) { return phref(r.h); }, empty: 'No players match these filters.', cols: [
          { k: 'rk', l: 'Rk', num: 1, d: 0, w: '40px', tip: 'Board rank (the model’s order; more trustworthy than its percentages)' },
          { k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + pface(r.n, r.t, 24, { round: true }, r.h) + plink(r.h, r.n) + '</span>'; } },
          { k: 'tm', l: 'Team', get: function (r) { return abbr(r.t); }, fmt: function (v, r) { return tl(r.t, { px: 18, name: false }); } },
          { k: 'pos', l: 'Pos', fmt: function (v) { return v ? '<span class="ps">' + esc(v) + '</span>' : D; } },
          { k: 'age', l: 'Age', num: 1, fmt: ageH, tip: 'Age on draft day (25 Jun 2027) from a verified or one-source birth date (dotted underline). The model itself uses verified ages only.' },
          { k: 'ht', l: 'Ht', num: 1, fmt: function (v) { return ht(v) || D; } },
          { k: 'yr', l: 'Yr', num: 1, d: 0, tip: yrTip() },
          { k: 'p', l: 'Drafted', num: 1, fmt: pc0, heat: { seq: true, domain: [0, 1] }, g: 'Chance', tip: 'P(drafted), calibrated to the class total, not validated' },
          { k: 'p_lot', l: 'Lottery', num: 1, fmt: pc0, g: 'Chance', tip: 'Chance to go in the top 14' },
          { k: 'p_r1', l: '1st rd', num: 1, fmt: pc0, g: 'Chance', tip: 'Chance to go in the first round' },
          { k: 'slot', l: 'Pick if drafted', num: 1, fmt: function (v, r) { return slotBar(r); }, g: 'Projection', tip: 'Median pick if drafted, with the 50% (thick) and 90% (thin) bands; 61 = past the 60th' },
          { k: 'val3_d', l: '3-yr value', num: 1, d: 2, g: 'Projection', tip: 'Projected 3-year NBA value if drafted (in-house rating × minutes); a point estimate' },
          { k: 'rec', l: 'Recruit', num: 1, fmt: function (v) { return num(v) ? '#' + Math.round(v) : D; }, tip: 'Best recruiting rank' }
        ] }) });
      var upd = function () { UI.tableRows('cbdrt', filt()); };
      UI.onSeg(el, 'cbdpos', function (v) { ST.dpos = v; upd(); }); UI.onSeg(el, 'cbdp', function (v) { ST.dp = v; upd(); });
    });
  }
  function slotTxt(v) { return !num(v) ? D : v >= 60.5 ? '60+' : String(Math.round(v)); }
  function slotBar(r) {
    var W = 96, X = function (v) { return 2 + (Math.min(61, Math.max(1, v)) - 1) / 60 * (W - 4); };
    var tip = 'Median pick ' + slotTxt(r.slot) + '; 50% band ' + slotTxt(r.lo50) + '–' + slotTxt(r.hi50) + ', 90% band ' + slotTxt(r.lo90) + '–' + slotTxt(r.hi90);
    var s = num(r.slot) ? '<svg width="' + W + '" height="12" viewBox="0 0 ' + W + ' 12" aria-hidden="true"><line x1="2" x2="' + (W - 2) + '" y1="6" y2="6" stroke="var(--ln)"/>' +
      '<line x1="' + X(30.5).toFixed(1) + '" x2="' + X(30.5).toFixed(1) + '" y1="2" y2="10" stroke="var(--ln2)"/>' +
      (num(r.lo90) ? '<line x1="' + X(r.lo90).toFixed(1) + '" x2="' + X(r.hi90).toFixed(1) + '" y1="6" y2="6" stroke="var(--mu)" stroke-width="1.5"/>' : '') +
      (num(r.lo50) ? '<line x1="' + X(r.lo50).toFixed(1) + '" x2="' + X(r.hi50).toFixed(1) + '" y1="6" y2="6" stroke="var(--am)" stroke-width="4"/>' : '') +
      '<line x1="' + X(r.slot).toFixed(1) + '" x2="' + X(r.slot).toFixed(1) + '" y1="1" y2="11" stroke="var(--tx)" stroke-width="1.5"/></svg>' : '';
    return '<span class="dpk" data-tip="' + esc(tip) + '"><b>' + slotTxt(r.slot) + '</b>' + s + '</span>';
  }

  /* ================= Games (scoreboard) ================= */
  function gamesPage(X, dArg) {
    var B = X.B;
    X.root.innerHTML = page({ crumbs: ['Games'], title: 'Games', sub: '<span>Loading…</span>' }) + UI.skel(300);
    games(X, function (G) {
      var thru = B.meta.through, last = G.dates.filter(function (d) { return d <= thru; }).pop() || G.dates[0], tdy = todayET();
      var on = /^\d{4}-\d{2}-\d{2}$/.test(dArg || '') ? dArg : nextDay(G) || last, list = G._d[on] || [], fl = list.filter(played), ul = list.filter(function (g) { return !played(g); });
      var days = [], d = G.dates[0], end = G.dates[G.dates.length - 1], n = 0;
      while (d && d <= end && n++ < 400) { var gs = G._d[d] || []; days.push({ d: d, href: '#/cbb/games/' + d, kind: gs.length ? (d <= thru || d < tdy ? 'final' : 'next') : 'none', tip: gs.length ? T.day(d) + ': ' + plural(gs.length, 'game') : '' }); d = new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10); }
      var prevD = G.dates.filter(function (x) { return x < on; }).pop(), nextD = G.dates.filter(function (x) { return x > on; })[0];
      var sub = '<span>' + esc(T.dayY(on)) + '</span><span class="m">' + (fl.length ? plural(fl.length, 'final') : '') + (fl.length && ul.length ? ' · ' : '') + (ul.length ? ul.length + ' to play' : '') + (!list.length ? 'no games' : '') + '</span>';
      X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games'], T.day(on)], title: 'Games', sub: sub, right: on !== last ? '<a class="tag am" href="#/cbb/games/' + last + '">Latest results</a>' : '' }) +
        UI.rail({ days: days, on: on, prev: prevD ? '#/cbb/games/' + prevD : null, next: nextD ? '#/cbb/games/' + nextD : null }) + '<div id="cbgm"></div><div id="cbgu"></div>';
      if (ul.length) slateInto(X.root.querySelector('#cbgu'), B, G, on, { label: 'Schedule', right: '', limit: 24 });
      if (!list.length) X.root.querySelector('#cbgm').innerHTML = UI.section({ label: 'Games <i>· ' + esc(T.day(on)) + '</i>', meta: boxAsof(B), head: 'No D1 games on ' + esc(T.dayY(on)) + '.', body: UI.empty('Off day', nextD ? 'Next games: <a class="am" href="#/cbb/games/' + nextD + '">' + esc(T.day(nextD)) + '</a>.' : '') });
      if (fl.length) resultsSec(X, G, on, X.root.querySelector('#cbgm'), 24);
    });
  }

  /* ================= Game ================= */
  var GTABS = [['overview', 'Overview'], ['box', 'Box score'], ['shots', 'Shots']];
  function game(X, gid, tabArg) {
    var B = X.B;
    X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games'], 'Game'], title: 'Game', sub: '<span>Loading…</span>' }) + UI.skel(300);
    Promise.all([T.statsCBBGames(), T.statsCBBG(gid)]).then(function (r) {
      if (!X.alive()) return;
      var G = r[0], Gm = r[1], g = (G && G._id[gid]) || (Gm ? fromBox(gid, Gm) : null);
      if (!g) { X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games'], 'Not found'], title: 'Game not found' }) + UI.empty('No college game ' + esc(gid || ''), '<a class="am" href="#/cbb/games">Back to the scoreboard</a>'); return; }
      var title = abbr(g.away) + (g.n ? ' vs ' : ' @ ') + abbr(g.home);
      X.ctx.title(title + ' · College');
      if (!Gm && g.st !== 'final') { (played(g) ? noBox : upcoming)(X, g, title); return; }
      var tab = T.tab(tabArg, GTABS), R = { g: g, Gm: Gm, hs: Gm ? Gm.hs : g.hs, as: Gm ? Gm.as : g.as };
      X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games/' + g.date], title], title: esc(tname(g.away) + (g.n ? ' vs ' : ' at ') + tname(g.home)), sub: '<span>' + esc(T.dayY(g.date)) + '</span>' + (g.note ? '<span class="m">' + esc(g.note) + '</span>' : g.n ? '<span class="m">Neutral site</span>' : ''), tabs: Gm ? GTABS : null, tab: tab, base: '#/cbb/game/' + g.gid }) +
        hero(R) + mNote(g) + '<div id="cbgb"></div>';
      var b = X.root.querySelector('#cbgb');
      if (!Gm) { b.innerHTML = UI.section({ label: 'Box score', meta: UI.asof(g.date), head: 'The box score for this game is not on file.', body: UI.empty('', 'Final score only.') }); return; }
      if (tab === 'overview') gOverview(X, b, R); else if (tab === 'box') b.innerHTML = gBox(R); else gShots(X, b, R);
    });
  }
  function hero(R) {
    var g = R.g, hw = R.hs > R.as, q = R.Gm && R.Gm.q && R.Gm.q[0] && R.Gm.q[0].length ? R.Gm.q : null;
    var side = function (s, sc, won, right) { var t = tm(s); return '<' + (t ? 'a href="' + tHref(s) + '"' : 'span') + ' class="sd' + (right ? ' r' : '') + (won ? '' : ' lo') + '">' + crest(s, 52) + '<span class="who"><span class="cty">' + esc(t ? t.conf : 'Non-D1') + '</span><span class="nm">' + esc(tname(s)) + '</span><span class="rec">' + (t ? t.w + '-' + t.l : '') + '</span></span><span class="big">' + sc + '</span></' + (t ? 'a' : 'span') + '>'; };
    var ls = '';
    if (q) {
      var n = q[0].length, pl = function (i) { return i === 0 ? '1st' : i === 1 ? '2nd' : n > 3 ? (i - 1) + 'OT' : 'OT'; };
      ls = '<table class="lsc"><thead><tr><th></th>' + q[0].map(function (_, i) { return '<th>' + pl(i) + '</th>'; }).join('') + '<th>T</th></tr></thead><tbody>' +
        [[g.away, q[1], R.as, q[0]], [g.home, q[0], R.hs, q[1]]].map(function (x) { return '<tr><td>' + tl(x[0], { px: 16, name: false }) + '</td>' + x[1].map(function (v, i) { return '<td' + (v > x[3][i] ? ' class="hiq"' : '') + '>' + v + '</td>'; }).join('') + '<td class="t">' + x[2] + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    return '<div class="gh" style="--hca:' + (tcol(g.away) || 'var(--ln2)') + ';--hch:' + (tcol(g.home) || 'var(--ln2)') + '">' + side(g.away, R.as, !hw) + '<div class="mid"><div class="st">Final' + otTag(q) + '</div>' + ls + '</div>' + side(g.home, R.hs, hw, true) + '</div>';
  }
  function gTot(rows) { var t = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, min: 0, bench: 0 }; rows.forEach(function (x) { Object.keys(t).forEach(function (k) { if (k !== 'bench' && num(x[k])) t[k] += x[k]; }); if (!x.st) t.bench += x.pts; }); return t; }
  function gOverview(X, el, R) {
    var g = R.g, Gm = R.Gm, fl = Gm.flow || [], ra = boxRows(Gm, g.away), rh = boxRows(Gm, g.home), ta = gTot(ra), th = gTot(rh);
    var st = { ch: 0, hmax: 0, amax: 0 }, sign = 0; fl.forEach(function (f) { st.hmax = Math.max(st.hmax, f[1]); st.amax = Math.max(st.amax, -f[1]); var s = f[1] > 0 ? 1 : f[1] < 0 ? -1 : 0; if (s && sign && s !== sign) st.ch++; if (s) sign = s; });
    var hwin = R.hs > R.as, win = hwin ? g.home : g.away, lose = hwin ? g.away : g.home, wl = hwin ? st.hmax : st.amax, ll = hwin ? st.amax : st.hmax;
    var head = fl.length ? fit([esc(tname(win)) + ' won by ' + Math.abs(R.hs - R.as) + (st.ch ? ' after ' + plural(st.ch, 'lead change') : ' and never trailed') + '; biggest lead ' + wl + (ll ? ', ' + esc(tname(lose)) + ' ' + ll : '') + '.', esc(tname(win)) + ' won by ' + Math.abs(R.hs - R.as) + '.']) : 'No play-by-play on file.';
    var e = elo(g), fc = e ? 'Before tip, Elo gave ' + esc(tname(e.fav)) + ' ' + pcS(e.p) + (num(e.sp) ? ' (margin ' + spTxt(e.sp) + ')' : '') + '.' : '';
    var html = fl.length ? UI.section({ label: 'Game flow <i>· home margin</i>', meta: UI.asof(g.date, 'play-by-play '), head: head, right: UI.legend([[abbr(g.home) + ' lead', HC], [abbr(g.away) + ' lead', AC]]), body: '<div id="cbfl" class="flw"></div>' + (fc ? '<p class="note">' + fc + ' Forecasts are shown as made, never graded.</p>' : '') }) : '';
    var pc = function (m, a) { return a ? (m / a * 100).toFixed(1) + '%' : D; };
    var rows = [['Field goals', ta.fgm + '-' + ta.fga, th.fgm + '-' + th.fga, ta.fga ? ta.fgm / ta.fga : 0, th.fga ? th.fgm / th.fga : 0, pc(ta.fgm, ta.fga), pc(th.fgm, th.fga)], ['Threes', ta.tpm + '-' + ta.tpa, th.tpm + '-' + th.tpa, ta.tpm, th.tpm, pc(ta.tpm, ta.tpa), pc(th.tpm, th.tpa)], ['Free throws', ta.ftm + '-' + ta.fta, th.ftm + '-' + th.fta, ta.ftm, th.ftm, pc(ta.ftm, ta.fta), pc(th.ftm, th.fta)],
      ['Rebounds', ta.reb, th.reb, ta.reb, th.reb], ['Assists', ta.ast, th.ast, ta.ast, th.ast], ['Turnovers', ta.tov, th.tov, -ta.tov, -th.tov], ['Steals', ta.stl, th.stl, ta.stl, th.stl], ['Blocks', ta.blk, th.blk, ta.blk, th.blk], ['Bench points', ta.bench, th.bench, ta.bench, th.bench]];
    var vs = '<div class="vs"><div class="vsh"><span>' + tl(g.away, { px: 18, name: false }) + '</span><span></span><span>' + tl(g.home, { px: 18, name: false }) + '</span></div>' + rows.map(function (x) {
      var av = +x[3], hv = +x[4], mx = Math.max(Math.abs(av), Math.abs(hv)) || 1, aw = av > hv, hw2 = hv > av;
      return '<div class="vsr"><span class="v' + (aw ? ' b' : '') + '">' + x[1] + (x[5] ? '<small>' + x[5] + '</small>' : '') + '</span><span class="bars"><i class="a" style="width:' + (Math.abs(av) / mx * 50).toFixed(1) + '%"></i><em>' + esc(x[0]) + '</em><i class="h" style="width:' + (Math.abs(hv) / mx * 50).toFixed(1) + '%"></i></span><span class="v r' + (hw2 ? ' b' : '') + '">' + x[2] + (x[6] ? '<small>' + x[6] + '</small>' : '') + '</span></div>';
    }).join('') + '</div>';
    var perf = function (rs, s) { return rs.slice().sort(function (a, b) { return b.gs - a.gs; }).slice(0, 3).map(function (x) { var hr = phref(x.h); return '<div class="pf"' + (hr ? ' data-href="' + hr + '"' : '') + '>' + pface(x.name, s, 30, { round: true }, x.h) + '<span class="nm">' + plink(x.h, x.name) + '<small>' + line3(x) + ' · ' + x.fgm + '-' + x.fga + ' FG</small></span></div>'; }).join(''); };
    var bestP = ra.concat(rh).sort(function (a, b) { return b.gs - a.gs; })[0];
    html += '<div class="g2">' + UI.section({ label: 'Team stats', meta: UI.asof(g.date, 'box '), head: fit(['Shot ' + pc(ta.fgm, ta.fga) + ' vs ' + pc(th.fgm, th.fga) + ' from the field; ' + ta.tov + ' and ' + th.tov + ' turnovers.']), body: vs }) +
      UI.section({ label: 'Top performers', meta: UI.asof(g.date, 'box '), head: bestP ? fit(['<b>' + esc(bestP.name) + '</b>: ' + line3(bestP) + '.']) : '', body: '<div class="pfs"><h4>' + tl(g.away, { px: 18, link: false }) + '</h4>' + perf(ra, g.away) + '<h4>' + tl(g.home, { px: 18, link: false }) + '</h4>' + perf(rh, g.home) + '</div>' }) + '</div>';
    el.innerHTML = html;
    var box = el.querySelector('#cbfl'); if (box) X.stops.push(UI.mount(box, function (w) { return flow(fl, g, w); }));
  }
  /* home margin over time as a step chart: home lead above (amber), away lead below (sky); halves of 20 minutes, 5-minute OTs */
  function flow(fl, g, w) {
    var Hh = w < 600 ? 200 : 240, ml = 64, mr = 12, mt = 12, mb = 24, end = Math.max(2400, fl.length ? fl[fl.length - 1][0] : 2400), mx = 8;
    fl.forEach(function (f) { mx = Math.max(mx, Math.abs(f[1])); }); mx = Math.ceil((mx + 2) / 5) * 5;
    var X = function (t) { return ml + t / end * (w - ml - mr); }, Y = function (m) { return mt + (1 - (m + mx) / (2 * mx)) * (Hh - mt - mb); };
    var ha = abbr(g.home), aa = abbr(g.away), s = '<svg viewBox="0 0 ' + w + ' ' + Hh + '" width="' + w + '" height="' + Hh + '" role="img" aria-label="' + esc('Home margin over the game, ' + ha + ' above, ' + aa + ' below') + '">';
    var step = mx <= 10 ? 5 : mx <= 25 ? 10 : 15;
    for (var v = -mx + (mx % step); v <= mx; v += step) { if (!v) continue; s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--ln)"/><text x="' + (ml - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + esc(v > 0 ? ha : aa) + ' +' + Math.abs(v) + '</text>'; }
    var i = 0; for (var t = 0; t < end; t += t < 2400 ? 1200 : 300) { var t2 = Math.min(end, t + (t < 2400 ? 1200 : 300)); if (t > 0) s += '<line x1="' + X(t).toFixed(1) + '" x2="' + X(t).toFixed(1) + '" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/>'; s += '<text x="' + ((X(t) + X(t2)) / 2).toFixed(1) + '" y="' + (Hh - 7) + '" text-anchor="middle">' + (i === 0 ? '1st half' : i === 1 ? '2nd half' : 'OT' + (i > 2 || end > 2700 ? i - 1 : '')) + '</text>'; i++; }
    var pos = 'M' + X(0) + ' ' + Y(0), neg = pos, ln = pos, prev = 0;
    fl.forEach(function (f) { var x = X(f[0]).toFixed(1); pos += 'L' + x + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.max(f[1], 0)).toFixed(1); neg += 'L' + x + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.min(f[1], 0)).toFixed(1); ln += 'L' + x + ' ' + Y(prev).toFixed(1) + 'L' + x + ' ' + Y(f[1]).toFixed(1); prev = f[1]; });
    var xe = X(end).toFixed(1); pos += 'L' + xe + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; neg += 'L' + xe + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; ln += 'L' + xe + ' ' + Y(prev).toFixed(1);
    s += '<path d="' + pos + '" fill="' + HC + '" fill-opacity=".28"/><path d="' + neg + '" fill="' + AC + '" fill-opacity=".28"/><line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--mu)"/><path d="' + ln + '" fill="none" stroke="var(--tx2)" stroke-width="1.3" stroke-linejoin="round"/>';
    return s + '</svg>';
  }
  var BXC = [['min', 'Min'], ['pts', 'Pts'], ['reb', 'Reb'], ['ast', 'Ast'], ['stl', 'Stl'], ['blk', 'Blk'], ['tov', 'Tov']];
  function gBox(R) {
    var g = R.g;
    return [[g.away, R.as, R.hs], [g.home, R.hs, R.as]].map(function (x) {
      var rows = boxRows(R.Gm, x[0]), pl = rows.filter(function (y) { return y.min > 0; }), dnp = rows.filter(function (y) { return !(y.min > 0); }), tot = gTot(pl);
      var lead = pl.slice().sort(function (a, b) { return b.pts - a.pts; })[0], won = x[1] > x[2];
      var cols = [{ k: 'name', l: 'Player', st: 1, fmt: function (v, y) { return y.h === 'TEAM' ? '<b>Team</b>' : '<span class="pnm">' + pface(y.name, x[0], 26, { round: true }, y.h) + plink(y.h, y.name) + (y.st ? '<small class="s5" data-tip="Starter">S</small>' : '') + '</span>'; } }]
        .concat(BXC.map(function (c) { return { k: c[0], l: c[1], num: 1, d: 0, cls: c[0] === 'pts' ? 'b' : '' }; }))
        .concat([{ k: 'fgm', l: 'FG', num: 1, get: function (y) { return y.fga ? y.fgm / y.fga : -1; }, fmt: function (v, y) { return y.fgm + '-' + y.fga; } }, { k: 'tpm', l: '3P', num: 1, fmt: function (v, y) { return y.tpm + '-' + y.tpa; } }, { k: 'ftm', l: 'FT', num: 1, fmt: function (v, y) { return y.ftm + '-' + y.fta; } },
          { k: 'gs', l: 'GmSc', num: 1, d: 1, tip: 'Game score (Hollinger), simplified' }]);
      var foot = { h: 'TEAM', name: 'Team', min: Math.round(tot.min), pts: tot.pts, reb: tot.reb, ast: tot.ast, stl: tot.stl, blk: tot.blk, tov: tot.tov, fgm: tot.fgm, fga: tot.fga, tpm: tot.tpm, tpa: tot.tpa, ftm: tot.ftm, fta: tot.fta, gs: null };
      return UI.section({ label: 'Box score <i>· ' + (x[0] === g.home ? 'home' : 'away') + '</i>', meta: UI.asof(g.date, 'box '), head: lead ? fit(['<b>' + esc(lead.name) + '</b> led ' + esc(tname(x[0])) + (won ? ' in the win' : ' in the loss') + ' with ' + lead.pts + '; the bench scored ' + tot.bench + '.', '<b>' + esc(lead.name) + '</b> led with ' + lead.pts + '.']) : 'No box score on file.',
        right: tl(x[0], { px: 22, name: 'full' }), body: UI.table({ rows: pl, dense: true, href: function (y) { return phref(y.h); }, cols: cols, foot: [foot] }) + (dnp.length ? '<p class="note">Did not play: ' + dnp.map(function (y) { return plink(y.h, y.name); }).join(', ') + '.</p>' : '') });
    }).join('') + '<p class="note">S = starter. College box scores carry no plus-minus. Click a column to sort.</p>';
  }
  function gShots(X, el, R) {
    var g = R.g, sh = R.Gm.sh || [], lg = CB.lg.zone;
    if (!sh.length) { el.innerHTML = UI.section({ label: 'Shot chart', meta: UI.asof(g.date), head: 'No shot data on file for this game.', body: UI.empty('No shots', '') }); return; }
    function draw() {
      var cards = [[1, g.away], [0, g.home]].map(function (x) {
        var list = sh.filter(function (s) { return s[4] === x[0]; }), m = list.filter(function (s) { return s[2]; }).length, t3 = list.filter(function (s) { return s[3] >= 3; }), m3 = t3.filter(function (s) { return s[2]; }).length;
        return UI.card({ body: '<div class="cth">' + tl(x[1], { px: 22, name: 'full' }) + '<span class="s">' + m + '-' + list.length + ' FG · ' + m3 + '-' + t3.length + ' 3P</span></div>' + court({ shots: list, mode: ST.gmode, lg: lg, r: 18, k: 3 }) + UI.courtLegend(ST.gmode, list.length) + UI.diet({ zone: zoneOf(list), lg: lg, table: false }) });
      });
      var za = zoneOf(sh.filter(function (s) { return s[4] === 1; })), zh = zoneOf(sh.filter(function (s) { return s[4] === 0; }));
      el.innerHTML = UI.section({ label: 'Shot chart', meta: UI.asof(g.date, 'play-by-play '), head: fit([esc(tname(g.away)) + ' took ' + Math.round(share(za, ['rim'])) + '% of their shots at the rim; ' + esc(tname(g.home)) + ' ' + Math.round(share(zh, ['rim'])) + '%.', esc(abbr(g.away)) + ' took ' + Math.round(share(za, ['rim'])) + '% of their shots at the rim; ' + esc(abbr(g.home)) + ' ' + Math.round(share(zh, ['rim'])) + '%.']), right: UI.seg('cbgmode', ST.gmode, [['dots', 'Shots'], ['hex', 'Hex']]), body: '<div class="g2">' + cards.join('') + '</div>' }) +
        '<p class="note">Shot maps follow the play-by-play, which can differ slightly from the box score. Colour = FG% against the D1 average; college court lines.</p>';
      UI.onSeg(el, 'cbgmode', function (v) { ST.gmode = v; draw(); });
    }
    draw();
  }
  function noBox(X, g, title) {
    X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games/' + g.date], title], title: esc(tname(g.away) + (g.n ? ' vs ' : ' at ') + tname(g.home)), sub: '<span>' + esc(T.dayY(g.date)) + '</span>' }) +
      UI.section({ label: 'Result', meta: boxAsof(X.B, 'box scores thru '), head: 'Awaiting the box score for this game.', body: UI.empty('Awaiting box score', 'The feed has not caught up, or the game was postponed or cancelled.') + mNote(g) });
  }
  function upcoming(X, g, title) {
    var B = X.B, e = elo(g), md = model(g);
    var side = function (s, Tf) {
      var t = tm(s);
      if (!t) {
        var nr = ndr(s);
        return UI.card({ body: '<div class="uph">' + crest(s, 48) + '<div><h3>' + esc(tname(s)) + '</h3><div class="mu mono sm">' + esc(DIVN[ndiv(s)] || 'Not a D1 team') + (nr ? ' · rated from its games' : '') + '</div></div></div>' +
          (nr ? UI.inums([{ v: T.sg(nr[0], 1), l: 'pts vs avg D1', tone: T.cls(nr[0], 0.5), tip: 'Expected points per game against an average D1 team on a neutral floor (cbb_alldiv rating, as of ' + T.day(nr[2]) + '). Points per game, not per 100 possessions.' }], { size: 'sm' }) +
            '<p class="note">Non-D1 teams are rated from their games against every division, so this is points per game, not the D1 adjusted per-100 scale.</p>' : '<p class="note">No rating on file for this team.</p>') });
      }
      var a = t.adj || {}, f = Tf ? formOf(Tf.log, 5) : [];
      return UI.card({ body: '<div class="uph">' + crest(s, 48) + '<div><h3><a class="nm" href="' + tHref(s) + '">' + esc(t.full) + '</a></h3><div class="mu mono sm">' + t.w + '-' + t.l + ' · ' + esc(t.conf) + (t.elo ? ' · Elo ' + f1(t.elo.r) : '') + '</div></div></div>' +
        UI.inums([{ v: T.sg(a.net, 1), l: 'adj net', rank: a.net_rk, of: B.nT, tone: T.cls(a.net, 0.5) }, { pre: 'Off', v: f1(a.o), rank: a.o_rk, of: B.nT }, { pre: 'Def', v: f1(a.d), rank: a.d_rk, of: B.nT }], { size: 'sm' }) + (f.length ? '<div style="margin-top:10px">' + UI.form(f) + '</div>' : '') });
    };
    var fc = e ? '<div class="cbfc"><div class="fct">' + tl(e.fav, { px: 28 }) + '<span class="fp">' + pcS(e.p) + '</span><span class="mu mono sm">to win' + (num(e.sp) ? ' · spread ' + spTxt(e.sp) : '') + '</span></div>' +
      '<span class="pbar cbpb"><i style="flex:' + (g.p || 0.5).toFixed(3) + ';background:' + (tcol(g.home) || 'var(--am)') + '"></i><i style="flex:' + (1 - (g.p || 0.5)).toFixed(3) + ';background:' + (tcol(g.away) || 'var(--sky)') + '"></i></span>' +
      '<div class="fcl mono sm mu"><span>' + esc(abbr(g.home)) + ' ' + pcS(g.p) + '</span><span>' + esc(abbr(g.away)) + ' ' + pcS(1 - g.p) + '</span></div></div>' : UI.empty('No forecast', '');
    X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games/' + g.date], title], title: esc(tname(g.away) + (g.n ? ' vs ' : ' at ') + tname(g.home)), sub: '<span>' + esc(T.dayY(g.date)) + (tip(g.tip) ? ' · ' + esc(tip(g.tip)) + ' ET' : played(g) ? '' : ' · time TBA') + '</span>' + (g.note ? '<span class="m">' + esc(g.note) + '</span>' : g.n ? '<span class="m">Neutral site</span>' : '') }) +
      '<div class="g2 cbpv">' + UI.section({ label: 'Elo forecast', meta: eloAsof(B), head: e ? fit(['Elo gives <b>' + esc(tname(e.fav)) + '</b> a ' + pcS(e.p) + ' chance' + (num(e.sp) ? ', expected margin ' + spTxt(e.sp).replace(MIN, '') + ' points.' : '.')]) : 'No forecast for this game.', body: fc + '<p class="note">Elo forecast as made before tip; never graded. No market numbers.</p>' }) +
      (md && md.mo ? UI.section({ label: 'Game model <i>· expected margin</i>', meta: UI.asof(B.meta.gm && B.meta.gm.asof, 'ratings as of '), head: esc(tname(md.fav)) + (md.mg < 0.5 ? ': even.' : ' by ' + Math.round(md.mg) + ' points.'),
        body: '<div class="cbfc"><div class="fct">' + tl(md.fav, { px: 28 }) + '<span class="fp" data-tip="Expected margin, in-house points scale">' + (md.mg < 0.5 ? 'even' : 'by ' + Math.round(md.mg)) + '</span><span class="mu mono sm">expected margin · points</span></div></div><p class="note">' + NMTIP + '</p>' }) :
      md ? UI.section({ label: 'Game model <i>· expected score</i>', meta: UI.asof(B.meta.gm && B.meta.gm.asof, 'ratings as of '), head: esc(md.txt) + '.',
        body: '<div class="cbfc"><div class="fct">' + tl(md.fav, { px: 28 }) + '<span class="fp" data-tip="Expected score from the model margin and total">' + md.w + '–' + md.l + '</span><span class="mu mono sm">margin ' + f1(Math.abs(g.m5)) + ' · total ' + f1(g.tot) + (md.poss ? ' · ' + f1(g.poss) + ' poss' : '') + '</span></div></div>' +
          '<p class="note">' + (md.nd ? NTTIP : 'In-house model from today’s adjusted ratings' + (g.n ? '' : ', with home court') + '; it does not know about absences until the previous box score is in. Shown as made, never graded.') + '</p>' }) :
        nd1g(g) ? UI.section({ label: 'Game model', head: 'No expected score: ' + NDL + '.', body: '<p class="note">' + NDTIP + '</p>' }) : '') + '</div>' +
      '<div id="cbup">' + UI.skel(160) + '</div>';
    Promise.all([d1(g.away) ? T.statsCBBT(g.away) : null, d1(g.home) ? T.statsCBBT(g.home) : null]).then(function (r) {
      if (!X.alive()) return;
      X.root.querySelector('#cbup').innerHTML = UI.section({ label: 'Matchup', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: d1(g.away) && d1(g.home) ? 'Team numbers are in-house adjusted points per 100 possessions.' : 'D1 numbers are adjusted points per 100 possessions; the non-D1 side is points per game.', body: '<div class="g2">' + side(g.away, r[0]) + side(g.home, r[1]) + '</div>' });
    });
  }

  /* ================= College player page (T.cbbPlayer; core.js routes college HPIDs here) ================= */
  var YTABS = [['overview', 'Overview'], ['log', 'Game log'], ['shooting', 'Shooting'], ['career', 'Career']];
  var MET = [
    ['Scoring', [['pts40', 'Points / 40', 'Points per 40 minutes'], ['usg', 'Usage', 'Share of team plays used on the floor', 1], ['ts', 'True shooting', 'Points per shooting possession'], ['ftr', 'FT rate', 'Free throws per 100 field-goal attempts', 1]]],
    ['Shooting', [['efg', 'Effective FG%', 'Threes count 1.5'], ['fg3', '3P%', 'Needs 20+ attempts for a percentile'], ['ft', 'FT%', 'Needs 20+ attempts for a percentile'], ['tpar', '3PA rate', 'Share of shots from three', 1]]],
    ['Playmaking', [['ast40', 'Assists / 40', 'Assists per 40 minutes'], ['ast_pct', 'Assist %', 'Share of teammate baskets he assisted'], ['tov_pct', 'Turnover %', 'Lower is better (percentile inverted)']]],
    ['Rebounding', [['reb40', 'Rebounds / 40', ''], ['orb_pct', 'Off. rebound %', ''], ['drb_pct', 'Def. rebound %', '']]],
    ['Defense', [['stl40', 'Steals / 40', ''], ['blk40', 'Blocks / 40', '']]]
  ];
  function pcFmt(k, v) { return !num(v) ? D : /40$/.test(k) || k === 'ftr' || k === 'mpg' ? f1(v) : f1(v) + '%'; }
  T.cbbPlayer = function (root, h, tabArg, ctx) {
    var stops = [], alive = true, tab = T.tab(tabArg, YTABS);
    h = String(h || '').toUpperCase();
    root.innerHTML = '<div class="skel" style="margin-top:40px"></div>';
    T.statsCBB().then(function (B) {
      if (!alive || !T.active(root)) return;
      var row = B && B.byH[h];
      if (!row) { mini(root, h, tab, ctx, stops); return; }
      ctx.nav('cbb', 'cbb/players'); ctx.title(row.n);
      root.innerHTML = page({ crumbs: [['Players', '#/cbb/players'], row.n], title: esc(row.n), lead: pface(row.n, row.t, 104, null, h), tabs: YTABS, tab: tab, base: T.purl(h) }) + UI.skel(400);
      T.statsCBBT(row.t).then(function (Tf) {
        if (!alive || !T.active(root)) return;
        var P = Tf && Tf.pl[h];
        if (!P) { root.innerHTML = page({ crumbs: [['Players', '#/cbb/players'], row.n], title: esc(row.n) }) + UI.empty('Player file missing', 'His team file has no record for him.'); return; }
        var X = { B: B, Tf: Tf, P: P, h: h, s: row.t, root: root, ctx: ctx, stops: stops, tab: tab, alive: function () { return alive && T.active(root); } };
        root.innerHTML = pHeader(X) + '<div class="lay"><aside class="side">' + pSide(X) + '</aside><div class="pmain" id="cbpm"></div></div>';
        var el = root.querySelector('#cbpm');
        try { ({ overview: pOverview, log: pLog, shooting: pShooting, career: function (e, Y) { T.careerTab(e, { hpid: Y.h, stops: Y.stops }); } })[tab](el, X); }
        catch (e) { el.innerHTML = UI.empty('This tab failed', esc(e.message)); console.error(e); }
      });
    }, function () { if (alive && T.active(root) && T.notFound) T.notFound(h, root); });
    return function () { alive = false; stops.forEach(function (f) { try { f(); } catch (e) { } }); };
  };
  /* an HPID that is not on this season's board: a Career page if the career file knows him, else the shell's not-found page */
  function mini(root, h, tab, ctx, stops) {
    T.career(h).then(function (res) {
      if (!T.active(root)) return;
      var p = res && res.p;
      if (!p) { if (T.notFound) T.notFound(h, root); return; }
      var nm = p.n || 'Player'; ctx.nav('cbb', 'cbb/players'); ctx.title(nm);
      var tabs = [['overview', 'Overview'], ['career', 'Career']];
      root.innerHTML = page({ crumbs: [['Players', '#/cbb/players'], nm], title: esc(nm), lead: pface(nm, null, 104, null, h), tabs: tabs, tab: tab === 'career' ? 'career' : 'overview', base: T.purl(h) }) + '<div id="cbpm"></div>';
      var el = root.querySelector('#cbpm');
      if (tab === 'career') T.careerTab(el, { hpid: h, stops: stops });
      else el.innerHTML = UI.empty('No D1 minutes this season', 'He is not on this season\'s college board. His seasons on record are under <a class="am" href="' + T.purl(h, 'career') + '">Career</a>.');
    }, function () { if (T.active(root) && T.notFound) T.notFound(h, root); });
  }
  function pHeader(X) {
    var B = X.B, P = X.P, tot = P.tot || [0], s = X.s, bits = [], A = advOf(P).a;
    bits.push(tl(s, { px: 22, name: 'full' }));
    var b = [posL(P), ht(P.ht), P.wt ? P.wt + ' lb' : '', num(P.yr) ? 'Yr ' + P.yr : '', num(P.age) ? { h: 'age&nbsp;' + ageH(P.age, P) } : '', P.home || ''].filter(Boolean);
    bits.push('<span class="m">' + b.map(function (x) { return x.h || esc(x).replace(/ /g, '&nbsp;'); }).join(' · ') + '</span>');
    var rec = recTxt(P.rec); if (rec) bits.push('<span class="m" data-tip="Best recruiting rank (247 composite)">' + esc(rec.replace(/^(\d)-star/, '$1-star recruit')) + '</span>');
    if (P.from) bits.push('<span class="m">from&nbsp;' + (tm(P.from) ? tl(P.from, { px: 16 }) : esc(P.from)) + '</span>');
    var nums = [];
    if (tot[0]) {
      nums.push({ v: f1(pg(tot, 'pts')), l: 'pts', tip: tot[0] + ' games, ' + f1(pg(tot, 'min')) + ' minutes a game' }, { v: f1(pg(tot, 'reb')), l: 'reb' }, { v: f1(pg(tot, 'ast')), l: 'ast' });
      if (num(A.ts)) nums.push({ v: f1(A.ts) + '%', l: 'TS', tone: tot[C.fga] >= 20 && B.lg.ts ? (A.ts - B.lg.ts >= 3 ? 'up' : A.ts - B.lg.ts <= -3 ? 'dn' : '') : '', tip: 'True shooting; D1 average ' + f1(B.lg.ts) + '%' });
    }
    if (P.r && num(P.r.net)) nums.push({ v: T.sg(P.r.net, 1), l: 'college rating', rank: P.rk || null, of: B.nR, tone: T.cls(P.r.net, 0.5), href: '#/cbb/players', tip: 'College scale: points per 100 possessions against an average D1 player (± ' + f1(P.r.sd) + ', ' + P.r.poss + ' possessions' + (num(P.r.raw) ? '; ' + T.sg(P.r.raw, 1) + ' before the schedule adjustment' : '') + ')' + (P.rk ? '; ' + T.ordinal(P.rk) + ' of ' + B.nR + ' rated' : '') + '. Not comparable with NBA ratings.' });
    var lgfg = null; (function () { var m = 0, a = 0; B.slugs.forEach(function (k) { var t = B.teams[k].tot; if (t) { m += t[2]; a += t[3]; } }); lgfg = a ? m / a * 100 : null; })();
    var ftl = null; (function () { var m = 0, a = 0; B.slugs.forEach(function (k) { var t = B.teams[k].tot; if (t) { m += t[6]; a += t[7]; } }); ftl = a ? m / a * 100 : null; })();
    var it = function (lab, mk, at, lg) { if (!tot[C[at]]) return { pre: lab, v: D, l: '0 att' }; var v = tot[C[mk]] / tot[C[at]] * 100; return { pre: lab, v: f1(v) + '%', l: f1(tot[C[mk]] / tot[0]) + '-' + f1(tot[C[at]] / tot[0]), tone: lg != null && tot[C[at]] >= 20 ? (v - lg >= 3 ? 'up' : v - lg <= -3 ? 'dn' : '') : '', tip: tot[C[mk]] + ' of ' + tot[C[at]] + (lg != null ? '; D1 ' + f1(lg) + '%' : '') }; };
    var nums2 = tot[0] ? [it('FG', 'fgm', 'fga', lgfg), it('3P', 'tpm', 'tpa', B.lg.fg3), it('FT', 'ftm', 'fta', ftl)] : null;
    return page({ crumbs: [['Players', '#/cbb/players'], P.n], title: esc(P.n), sub: bits.join(''), lead: pface(P.n, s, 104, null, X.h), nums: nums, nums2: nums2, tc: tcol(s), tabs: YTABS, tab: X.tab, base: T.purl(X.h),
      right: '<a class="tag" href="' + tHref(s, 'roster') + '">' + esc(abbr(s)) + ' roster</a>' });
  }
  function pSide(X) {
    var B = X.B, P = X.P, ad = advOf(P), A = ad.a, Pc = ad.p, groups = [], h = '';
    if (P.tot && P.tot[0]) h += '<div class="pst mono sm"><b>' + P.tot[0] + '</b> games · <b>' + P.tot[1] + '</b> starts · <b>' + f1(A.mpg) + '</b> min</div>';
    if (P.r && num(P.r.net)) {
      var rp = P.rk ? 100 * (1 - (P.rk - 1) / Math.max(1, B.nR - 1)) : null;
      groups.push({ name: 'Rating · ' + SCALE, rows: [{ label: 'Net', value: T.sg(P.r.net, 1), pct: rp, tip: 'Percentile among ' + B.nR + ' rated D1 players (college scale)', href: '#/cbb/players' }, { label: 'Offense', value: T.sg(P.r.o, 1), pct: null }, { label: 'Defense', value: T.sg(P.r.d, 1), pct: null, tip: 'Positive = better defense' }] });
    }
    MET.forEach(function (g) { groups.push({ name: g[0], rows: g[1].map(function (m) { return { label: m[1], value: pcFmt(m[0], A[m[0]]), pct: num(Pc[m[0]]) ? Pc[m[0]] : null, tip: m[2] + (m[3] ? '. Describes his role, not good or bad' : ''), neu: !!m[3] }; }) }); });
    var note = P.q ? 'Percentiles within D1 (' + esc(B.meta.qual || '') + ').' : 'Not qualified for percentiles yet (' + esc(B.meta.qual || '') + ').';
    return UI.card({ title: 'D1 percentiles', meta: boxAsof(B), body: h + '<div class="pgrp">' + UI.pctRows(groups) + '</div><p class="note">' + note + '</p>', cls: 'pcard' });
  }
  function pGames(X) {
    var lg = {}; (X.Tf.log || []).forEach(function (r) { lg[r[0]] = r; });
    return ((X.Tf.gl && X.Tf.gl[X.h]) || []).map(function (r) { var t = lg[r[0]], tsa = 2 * (r[16] + 0.44 * r[20]); return { gid: r[0], date: r[1], opp: r[2], ha: r[3], wl: r[4], st: r[5], min: r[6], pts: r[7], reb: r[8], oreb: r[9], ast: r[10], stl: r[11], blk: r[12], tov: r[13], pf: r[14], fgm: r[15], fga: r[16], tpm: r[17], tpa: r[18], ftm: r[19], fta: r[20], us: t ? t[5] : null, them: t ? t[6] : null, ts: tsa ? r[7] / tsa * 100 : null }; });
  }
  function pOverview(el, X) {
    var B = X.B, P = X.P, gl = pGames(X), last = gl.slice(-15), avg = P.tot && P.tot[0] ? pg(P.tot, 'pts') : null, t = tm(X.s);
    var l5 = gl.slice(-5), a5 = l5.length ? l5.reduce(function (s, r) { return s + r.pts; }, 0) / l5.length : null;
    var html = UI.section({ label: 'Recent games <i>· points vs season average</i>', meta: boxAsof(B), head: l5.length && avg != null ? fit([(Math.abs(a5 - avg) < 1 ? 'Scoring right at his average' : 'Scoring ' + f1(Math.abs(a5 - avg)) + ' points ' + (a5 > avg ? 'above' : 'below') + ' his average') + ' over the last ' + l5.length + ' games (' + f1(a5) + ').']) : 'No games this season.', right: gl.length ? '<a class="am mono sm" href="' + T.purl(X.h, 'log') + '">Full game log →</a>' : '', body: gl.length ? '<div id="cbrg"></div>' : '' });
    var peers = t ? B.PL.filter(function (p) { var pt = tm(p.t); return pt && pt.conf === t.conf && num(p.net) && p.gp >= 3 && p.mpg >= 10; }) : [];
    if (P.r && num(P.r.net)) html += UI.section({ label: 'Rating <i>· ' + SCALE + '</i>', meta: UI.asof(B.meta.r_asof, 'as of '), head: P.rk ? fit(['Rates ' + T.sg(P.r.net, 1) + ' on the college scale, ' + T.ordinal(P.rk) + ' of ' + B.nR + ' rated D1 players.']) : 'Rates ' + T.sg(P.r.net, 1) + ' on the college scale.', right: scaleTag(),
      body: (peers.length > 4 ? '<div id="cbbee"></div>' : '') + UI.inums([{ pre: 'Net', v: T.sg(P.r.net, 1), sub: '± ' + f1(P.r.sd), tone: T.cls(P.r.net, 0.5) }, { pre: 'Off', v: T.sg(P.r.o, 1) }, { pre: 'Def', v: T.sg(P.r.d, 1) }, { v: P.r.poss, l: 'possessions' }], { size: 'sm' }) +
        '<p class="note">' + (peers.length > 4 ? 'Each dot is a ' + esc(t.conf) + ' player with 10+ minutes a game, on the college scale. ' : '') + rNote(B) + '; low-minute ratings are shrunk toward average. Not comparable with NBA ratings.</p>' });
    var mates = tPlayers(X.Tf).filter(function (x) { return x.h !== X.h && x.P.tot && x.P.tot[0]; }).sort(function (a, b) { return b.P.tot[2] - a.P.tot[2]; }).slice(0, 6);
    if (mates.length) html += UI.section({ label: 'Teammates <i>· most minutes</i>', meta: boxAsof(B), head: t ? fit([esc(t.full) + ' are ' + t.w + '-' + t.l + ', ' + T.ordinal(t.adj.net_rk) + ' of ' + B.nT + ' on the adjusted ratings.']) : '', right: '<a class="tag" href="' + tHref(X.s, 'roster') + '">Roster ›</a>',
      body: '<div class="tpl">' + mates.map(function (x) { var Q = x.P; return '<div class="tpr" data-href="' + T.purl(x.h) + '">' + pface(Q.n, X.s, 32, { round: true }, x.h) + '<span class="nm">' + plink(x.h, Q.n) + '<small>' + f1(pg(Q.tot, 'min')) + ' min · ' + f1(pg(Q.tot, 'pts')) + ' pts</small></span><span class="v ' + (Q.r ? T.cls(Q.r.net, 0.5) : '') + '" data-tip="College scale">' + (Q.r ? T.sg(Q.r.net, 1) : D) + '</span></div>'; }).join('') + '</div>' });
    el.innerHTML = html;
    var rg = el.querySelector('#cbrg');
    if (rg) X.stops.push(UI.mount(rg, function (w) { return UI.vbars({ values: last.map(function (r) { return r.pts; }), labels: last.map(function (r) { return sd(r.date); }), hrefs: last.map(function (r) { return '#/cbb/game/' + r.gid; }), tips: last.map(function (r) { return r.wl + ' ' + (r.ha === 'A' ? '@ ' : 'vs ') + abbr(r.opp) + ' · ' + r.pts + ' pts, ' + r.reb + ' reb, ' + r.ast + ' ast in ' + Math.round(r.min) + ' min'; }), ref: avg, refLabel: 'Season average ' + f1(avg), tone: 'ref', fmt: function (v) { return v % 1 ? f1(v) : String(v); }, w: w, h: 190 }); }));
    var bee = el.querySelector('#cbbee');
    if (bee) X.stops.push(UI.mount(bee, function (w) { return UI.beeswarm({ values: peers.map(function (q) { return { v: q.net, id: q.h, label: q.n + ' (' + abbr(q.t) + ')', href: T.purl(q.h) }; }).concat(peers.some(function (q) { return q.h === X.h; }) ? [] : [{ v: P.r.net, id: X.h, label: P.n }]), hi: X.h, fmt: function (v) { return T.sg(v, 1); }, w: w, axis: 'Net rating, ' + SCALE }); }));
  }
  function pLog(el, X) {
    var B = X.B, gl = pGames(X);
    if (!gl.length) { el.innerHTML = UI.section({ label: 'Game log', meta: boxAsof(B), head: 'No games this season.', body: UI.empty('', '') }); return; }
    var best = gl.slice().sort(function (a, b) { return b.pts - a.pts; })[0];
    el.innerHTML = UI.section({ label: 'Game log <i>· ' + gl.length + ' games</i>', meta: boxAsof(B), head: fit(['Season high ' + best.pts + ' points ' + (best.ha === 'A' ? 'at ' : 'against ') + esc(tname(best.opp)) + ' on ' + esc(T.day(best.date)) + '.']),
      body: UI.table({ rows: gl.slice().reverse(), dense: true, href: function (r) { return '#/cbb/game/' + r.gid; }, cols: [
        { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono">' + esc(T.day(v)) + '</span>'; } },
        { k: 'opp', l: 'Opp', get: function (r) { return abbr(r.opp); }, fmt: function (v, r) { return '<span class="ha">' + (r.ha === 'A' ? '@' : 'vs') + '</span>' + tl(r.opp, { px: 18, name: false, link: false }); } },
        { k: 'wl', l: 'Result', fmt: function (v, r) { return '<span class="' + (v === 'W' ? 'up' : 'dn') + '">' + esc(v) + '</span>' + (r.us != null ? ' <span class="mono">' + r.us + '–' + r.them + '</span>' : ''); } },
        { k: 'min', l: 'Min', num: 1, d: 0 }, { k: 'pts', l: 'Pts', num: 1, d: 0, cls: 'b' }, { k: 'reb', l: 'Reb', num: 1, d: 0 }, { k: 'ast', l: 'Ast', num: 1, d: 0 }, { k: 'stl', l: 'Stl', num: 1, d: 0 }, { k: 'blk', l: 'Blk', num: 1, d: 0 }, { k: 'tov', l: 'Tov', num: 1, d: 0 },
        { k: 'fgm', l: 'FG', num: 1, get: function (r) { return r.fga ? r.fgm / r.fga : -1; }, fmt: function (v, r) { return r.fgm + '-' + r.fga; } }, { k: 'tpm', l: '3P', num: 1, fmt: function (v, r) { return r.tpm + '-' + r.tpa; } }, { k: 'ftm', l: 'FT', num: 1, fmt: function (v, r) { return r.ftm + '-' + r.fta; } },
        { k: 'ts', l: 'TS%', num: 1, d: 0 }
      ] }) });
  }
  function pShooting(el, X) {
    var B = X.B, P = X.P, ki = (X.Tf.keys || []).indexOf(X.h), sh = (X.Tf.sh || []).filter(function (s) { return s[4] === ki; });
    if (!sh.length) { el.innerHTML = UI.section({ label: 'Shooting', meta: boxAsof(B), head: 'No shots on record this season.', body: UI.empty('', '') }); return; }
    function draw() {
      var z = P.zone ? zoneObj(P.zone) : zoneOf(sh), n = 0; ZK.forEach(function (k) { n += z[k][1]; });
      el.innerHTML = UI.section({ label: 'Shot chart <i>· ' + sh.length + ' shots</i>', meta: boxAsof(B, 'play-by-play thru '), head: fit(['Takes ' + Math.round(share(z, ['rim'])) + '% of his shots at the rim and ' + Math.round(share(z, ['c3', 'ab3'])) + '% from three (D1: ' + Math.round(share(B.lg.zone, ['rim'])) + '% and ' + Math.round(share(B.lg.zone, ['c3', 'ab3'])) + '%).']), right: UI.seg('cbpmode', ST.pmode, [['dots', 'Shots'], ['hex', 'Hex']]),
        body: '<div class="g2">' + UI.card({ body: court({ shots: sh, mode: ST.pmode, lg: B.lg.zone, r: 18, k: 3 }) + UI.courtLegend(ST.pmode, sh.length) }) + UI.card({ title: 'Shot diet', meta: n + ' FGA', body: UI.diet({ zone: z, lg: B.lg.zone }) }) + '</div><p class="note">Colour = FG% against the D1 average in that zone. Shot maps follow the play-by-play; the court is drawn to college lines.</p>' });
      UI.onSeg(el, 'cbpmode', function (v) { ST.pmode = v; draw(); });
    }
    draw();
  }

  /* ================= search: the College group (core.js calls it once the index is loaded) ================= */
  T.cbbSearch = function (l, out, fz, fold) {
    var B = CB; if (!B || !T.cbbLive() || l.length < 2) return;
    var best = function (a, b) { return a == null ? b : b == null ? a : Math.min(a, b); }, th = [], ph = [];
    B.slugs.forEach(function (s) {
      var t = B.teams[s]; if (t._f == null) { t._f = fold(String(t.n).toLowerCase()); t._ff = fold(String(t.full).toLowerCase()); }
      var sc = String(t.abbr).toLowerCase() === l ? 0 : best(fz(t._f, l), fz(t._ff, l)); if (sc != null && sc < 4) th.push({ s: s, t: t, sc: sc });
    });
    th.sort(function (a, b) { return a.sc - b.sc; }).slice(0, 3).forEach(function (x) { out.push({ g: 'College', t: esc(x.t.full), d: x.t.w + '–' + x.t.l + ' · ' + x.t.conf, h: tHref(x.s), ic: logo(x.s, 22) }); });
    if (l.length < 3) return;
    B.PL.forEach(function (p) {
      if (p._f == null) p._f = fold(String(p.n || '').toLowerCase()).replace(/[.']/g, '');
      var sc = fz(p._f, l); if (sc == null) { var s2 = fz(p._f.split(' ').slice(-1)[0], l); if (s2 != null && s2 < 4) sc = s2 + 0.5; }
      if (sc != null && sc < 4) ph.push({ p: p, sc: sc - Math.min(p.mpg || 0, 35) / 35 });
    });
    ph.sort(function (a, b) { return a.sc - b.sc; }).slice(0, 6).forEach(function (x) { var p = x.p; out.push({ g: 'College', t: esc(p.n), d: abbr(p.t) + (posS(p) ? ' · ' + posS(p) : '') + (p.gp ? ' · ' + f1(p.ppg) + ' ppg' : ''), h: T.purl(p.h), ic: pface(p.n, p.t, 28, { round: true }, p.h) }); });
  };

  /* ================= styles: a frozen copy of the G League view's round-6 rules (GLB), plus college parts ================= */
  /* the shared card / hero / line-score / team-list look, frozen from views/gl.js as of round 6 (6 Dec 19:59) and scoped to .v-cbb:
     the college view used to clone #css-gl at load, which broke when the G League view restyled itself (round 7) */
  function glb() { return [
    ":is(.v-cbb, .v-player) .gnl { display: inline-grid; place-items: center; border-radius: 50%; background: var(--pn2); border: 1px solid var(--ln2); font: 600 9px/1 var(--mono); color: var(--mu); font-style: normal; flex: none; box-sizing: border-box; }",
    ".v-cbb .ph.wash { position: relative; overflow: hidden; } .v-cbb .ph .crumbs, .v-cbb .ph .phr, .v-cbb .ph .ptabs { position: relative; }",
    ".v-cbb .ph .wm { position: absolute; right: -24px; top: -56px; width: 320px; height: 320px; object-fit: contain; opacity: .075; pointer-events: none; }",
    "@media (max-width: 700px) { .v-cbb .ph .wm { width: 180px; height: 180px; right: -40px; top: -30px; } }",
    ":is(.v-cbb, .v-player) .gcr { display: inline-grid; place-items: center; background: var(--pn2); font: 700 18px var(--mono); color: var(--mu); letter-spacing: .04em; }",
    ":is(.v-cbb, .v-player) .pbd { display: inline-flex; align-items: center; gap: 5px; font: 600 11px/1 var(--mono); color: var(--tx2); letter-spacing: .03em; }",
    ":is(.v-cbb, .v-player) .pbd:hover { color: var(--amt); } :is(.v-cbb, .v-player) .pbd .lg { width: 16px; height: 16px; } :is(.v-cbb, .v-player) .pbd.none { color: var(--dim); }",
    ":is(.v-cbb, .v-player) .sct { font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--sky); border: 1px solid color-mix(in srgb, var(--sky) 50%, transparent); border-radius: 2px; padding: 3px 6px 2px; white-space: nowrap; }",
    ":is(.v-cbb, .v-player) .glnote { font: 12px/1.5 var(--mono); color: var(--mu); margin: 0 0 4px; }",
    ":is(.v-cbb, .v-player) .nbt { margin-left: 7px; font: 600 9.5px/1 var(--mono); letter-spacing: .08em; color: var(--amt); border: 1px solid color-mix(in srgb, var(--am) 50%, transparent); border-radius: 2px; padding: 2px 4px 1px; }",
    ":is(.v-cbb, .v-player) .pnm { display: inline-flex; align-items: center; gap: 8px; }",
    ":is(.v-cbb, .v-player) .pnm .s5 { font: 600 9px var(--mono); color: var(--mu); margin-left: 2px; }",
    ":is(.v-cbb, .v-player) .ha { display: inline-block; width: 22px; font: 11px var(--mono); color: var(--mu); }",
    ":is(.v-cbb, .v-player) td .tnm { vertical-align: middle; }",
    ".v-cbb .ggr { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 12px; }",
    ".v-cbb .gcd { --tca: var(--ln2); --tch: var(--ln2); background: var(--pn); border: 1px solid var(--ln); border-radius: 3px; padding: 11px 14px 11px; cursor: pointer; position: relative; overflow: hidden; min-width: 0; }",
    ".v-cbb .gcd::before { content: \"\"; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, var(--tca) 0 50%, var(--tch) 50% 100%); opacity: .85; }",
    ".v-cbb .gcd:hover { border-color: var(--ln2); background: var(--pn2); }",
    ".v-cbb .gch { display: flex; font: 600 var(--t-lab) var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin-bottom: 6px; } .v-cbb .gch .r { margin-left: auto; }",
    ".v-cbb .gcd .tr { display: flex; align-items: center; gap: 8px; padding: 4px 0; min-width: 0; }",
    ".v-cbb .gcd .tr .tnm { min-width: 0; flex: 1; } .v-cbb .gcd .tr .tnm span { overflow: hidden; text-overflow: ellipsis; }",
    ".v-cbb .gcd .sc { font: 600 21px/1 var(--mono); letter-spacing: -.03em; font-variant-numeric: tabular-nums; }",
    ".v-cbb .gcd .tr.lo .sc, .v-cbb .gcd .tr.lo .tnm b { color: var(--mu); }",
    ".v-cbb .gcd .tp { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--ln); min-width: 0; white-space: nowrap; }",
    ".v-cbb .gcd .tp .pl { font-weight: 550; font-size: 12.5px; color: var(--tx); } .v-cbb .gcd .tp .s { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; }",
    ".v-cbb .gl-lo { margin-top: 4px; }",
    ".v-cbb .upl { display: grid; }",
    ".v-cbb .upr { display: grid; grid-template-columns: 62px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 4px; border-bottom: 1px solid var(--ln); color: inherit; }",
    ".v-cbb .upr:hover { background: var(--pn2); } .v-cbb .upr .tt { font: 12px var(--mono); color: var(--tx2); }",
    ".v-cbb .upr .m { display: flex; align-items: center; gap: 10px; min-width: 0; flex-wrap: wrap; } .v-cbb .upr .m i { font: 11px var(--mono); color: var(--mu); font-style: normal; }",
    ".v-cbb .upr .phs { font: 10px var(--mono); color: var(--mu); text-transform: uppercase; letter-spacing: .08em; }",
    ":is(.v-cbb, .v-player) .txl { display: grid; }",
    ":is(.v-cbb, .v-player) .tx { display: grid; grid-template-columns: 52px 110px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 6px 2px; border-bottom: 1px solid var(--ln); font-size: 13px; }",
    ":is(.v-cbb, .v-player) .tx .d { font: 11.5px var(--mono); color: var(--mu); } :is(.v-cbb, .v-player) .tx .k { font: 600 10.5px var(--mono); letter-spacing: .04em; color: var(--tx2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
    ":is(.v-cbb, .v-player) .tx .k.cu { color: var(--up); } :is(.v-cbb, .v-player) .tx .p { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } :is(.v-cbb, .v-player) .tx .p .pl { color: var(--tx); font-weight: 550; }",
    ".v-cbb .ctl { display: flex; gap: 10px 18px; flex-wrap: wrap; align-items: center; }",
    ".v-cbb .sel { display: inline-flex; align-items: center; gap: 8px; font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }",
    ".v-cbb .sel select { font: 13px var(--sans); color: var(--tx); background: var(--pn); border: 1px solid var(--ctl); border-radius: 3px; padding: 6px 8px; text-transform: none; letter-spacing: 0; max-width: 240px; }",
    ".v-cbb .lbg { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }",
    "@media (max-width: 1280px) { .v-cbb .lbg { grid-template-columns: repeat(2, minmax(0, 1fr)); } }",
    ".v-cbb .lb .ld { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding-bottom: 10px; margin-bottom: 4px; border-bottom: 1px solid var(--ln); cursor: pointer; }",
    ".v-cbb .lb .ld .nm { display: grid; min-width: 0; } .v-cbb .lb .ld .nm .pl { font-weight: 600; color: var(--tx); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .v-cbb .lb .nm small { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
    ".v-cbb .lb .ld .v { font: 600 24px/1 var(--mono); letter-spacing: -.03em; }",
    ".v-cbb .lb .lr { display: grid; grid-template-columns: 18px minmax(0, 1fr) 54px 46px; align-items: center; gap: 8px; padding: 4px 0; font-size: 12.5px; cursor: pointer; }",
    ".v-cbb .lb .lr:hover, .v-cbb .lb .ld:hover { background: var(--pn2); }",
    ".v-cbb .lb .lr .rk { font: 10.5px var(--mono); color: var(--mu); text-align: right; } .v-cbb .lb .lr .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--tx2); }",
    ".v-cbb .lb .lr .br { height: 4px; background: var(--track); border-radius: 2px; overflow: hidden; } .v-cbb .lb .lr .br i { display: block; height: 100%; background: var(--bar); }",
    ".v-cbb .lb .lr .v { font: 12px var(--mono); text-align: right; color: var(--tx2); }",
    ":is(.v-cbb, .v-player) .ps { font: 600 11px var(--mono); color: var(--tx2); letter-spacing: .02em; }",
    ":is(.v-cbb, .v-player) .tpl { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 0 18px; }",
    ":is(.v-cbb, .v-player) .tpr { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 2px; border-bottom: 1px solid var(--ln); cursor: pointer; }",
    ":is(.v-cbb, .v-player) .tpr:hover { background: var(--pn2); } :is(.v-cbb, .v-player) .tpr .nm { display: grid; min-width: 0; } :is(.v-cbb, .v-player) .tpr .nm .pl { color: var(--tx); font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
    ":is(.v-cbb, .v-player) .tpr .nm small { font: 11px var(--mono); color: var(--mu); } :is(.v-cbb, .v-player) .tpr .v { font: 600 15px var(--mono); }",
    ".v-cbb .gh { --hca: var(--ln2); --hch: var(--ln2); display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 18px; padding: 18px 20px; margin: 4px 0 22px; background: linear-gradient(90deg, color-mix(in srgb, var(--hca) 12%, var(--pn)) 0%, var(--pn) 45% 55%, color-mix(in srgb, var(--hch) 12%, var(--pn)) 100%); border: 1px solid var(--ln); border-radius: 3px; }",
    ".v-cbb .gh .sd { display: flex; align-items: center; gap: 14px; color: inherit; min-width: 0; } .v-cbb .gh .sd.r { flex-direction: row-reverse; text-align: right; }",
    ".v-cbb .gh .who { display: grid; min-width: 0; } .v-cbb .gh .cty { font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); } .v-cbb .gh .nm { font: 600 20px/1.15 var(--sans); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .v-cbb .gh .rec { font: 11px var(--mono); color: var(--mu); }",
    ".v-cbb .gh .big { font: 600 44px/1 var(--mono); letter-spacing: -.04em; margin-left: auto; } .v-cbb .gh .sd.r .big { margin-left: 0; margin-right: auto; } .v-cbb .gh .sd.lo .big, .v-cbb .gh .sd.lo .nm { color: var(--mu); }",
    ".v-cbb .gh .mid { text-align: center; } .v-cbb .gh .st { font: 600 var(--t-lab) var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx2); margin-bottom: 8px; }",
    ".v-cbb .lsc { border-collapse: collapse; font: 12px var(--mono); font-variant-numeric: tabular-nums; margin: 0 auto; } .v-cbb .lsc th { font: 600 var(--t-lab) var(--mono); color: var(--mu); padding: 2px 7px; } .v-cbb .lsc td { padding: 3px 7px; text-align: right; color: var(--tx2); } .v-cbb .lsc td:first-child { text-align: left; } .v-cbb .lsc td.t { color: var(--tx); font-weight: 600; } .v-cbb .lsc td.hiq { color: var(--tx); }",
    ".v-cbb .flw svg { display: block; } .v-cbb .flw text { font: 10px var(--mono); fill: var(--mu); }",
    ".v-cbb .vs { display: grid; gap: 2px; } .v-cbb .vsh { display: grid; grid-template-columns: 90px minmax(0, 1fr) 90px; padding-bottom: 6px; } .v-cbb .vsh span:last-child { text-align: right; justify-self: end; }",
    ".v-cbb .vsr { display: grid; grid-template-columns: 90px minmax(0, 1fr) 90px; align-items: center; gap: 10px; padding: 5px 0; border-bottom: 1px solid var(--ln); }",
    ".v-cbb .vsr .v { font: 12.5px var(--mono); color: var(--tx2); display: grid; } .v-cbb .vsr .v.r { text-align: right; } .v-cbb .vsr .v.b { color: var(--tx); font-weight: 600; } .v-cbb .vsr .v small { font-size: 10.5px; color: var(--mu); font-weight: 400; }",
    ".v-cbb .vsr .bars { display: flex; align-items: center; gap: 6px; position: relative; height: 18px; } .v-cbb .vsr .bars i { height: 6px; border-radius: 1px; display: block; } .v-cbb .vsr .bars i.a { background: var(--sky); margin-left: auto; } .v-cbb .vsr .bars i.h { background: var(--am); margin-right: auto; }",
    ".v-cbb .vsr .bars em { font: 600 var(--t-lab) var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); font-style: normal; white-space: nowrap; padding: 0 4px; }",
    ".v-cbb .pfs h4 { margin: 10px 0 4px; font-weight: 400; } .v-cbb .pfs h4:first-child { margin-top: 0; }",
    ".v-cbb .pf { display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: center; gap: 10px; padding: 6px 2px; border-bottom: 1px solid var(--ln); cursor: pointer; } .v-cbb .pf:hover { background: var(--pn2); } .v-cbb .pf .nm { display: grid; min-width: 0; } .v-cbb .pf .nm .pl { color: var(--tx); font-weight: 550; } .v-cbb .pf small { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
    ".v-cbb .cth { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; } .v-cbb .cth .s { font: 11px var(--mono); color: var(--mu); margin-left: auto; }",
    ".v-cbb .uph { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; } .v-cbb .uph h3 { margin: 0; font: 600 17px var(--sans); } .v-cbb .uph a.nm { color: var(--tx); }",
    "@media (max-width: 760px) {",
    "  .v-cbb .gh { grid-template-columns: 1fr; gap: 10px; padding: 14px; } .v-cbb .gh .sd.r { flex-direction: row; text-align: left; } .v-cbb .gh .sd.r .big { margin-left: auto; margin-right: 0; } .v-cbb .gh .mid { order: 3; } .v-cbb .gh .big { font-size: 34px; }",
    "  .v-cbb .lbg { grid-template-columns: 1fr; }",
    "  .v-cbb .vsh, .v-cbb .vsr { grid-template-columns: 72px minmax(0, 1fr) 72px; }",
    "  :is(.v-cbb, .v-player) .tx { grid-template-columns: 46px 86px minmax(0, 1fr); } :is(.v-cbb, .v-player) .tx .t { display: none; }",
    "  .v-cbb .upr { grid-template-columns: 54px minmax(0, 1fr); } .v-cbb .upr .phs { display: none; }",
    "  .v-cbb table.grid :is(th, td):is([data-k=\"par\"], [data-k=\"home\"], [data-k=\"road\"], [data-k=\"off\"], [data-k=\"def\"], [data-k=\"stl\"], [data-k=\"blk\"], [data-k=\"usg\"], [data-k=\"se\"], [data-k=\"poss\"], [data-k=\"pace\"], [data-k=\"ph\"]) { display: none; }",
    "}"
  ]; }

  function css() {
    var s = document.getElementById('css-cbb') || document.head.appendChild(document.createElement('style'));
    s.id = 'css-cbb';
    var base = glb().join('\n');
    var V = ':is(.v-cbb, .v-player)';
    s.textContent = base + '\n' + [
      '.cbm { display: inline-grid; place-items: center; flex: none; border-radius: 3px; font-family: var(--mono); font-weight: 700; font-style: normal; line-height: 1; letter-spacing: -.03em; overflow: hidden; white-space: nowrap; background: var(--pn2); color: var(--tx2); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tx) 16%, transparent); box-sizing: border-box; }',
      '.cbm.big { border-radius: 5px; letter-spacing: -.02em; } .cbm[data-m]::before { content: attr(data-m); }',
      /* round 5: ESPN logo over the monogram (img.xim; ui.js adds .ok on load, .no when every variant failed) */
      '.cbl { position: relative; display: inline-grid; place-items: center; flex: none; vertical-align: middle; }',
      '.cbl > .cbm { position: absolute; inset: 0; visibility: hidden; } .cbl.no > .cbm { visibility: visible; }',
      '.cbl > img.xim { width: 100%; height: 100%; object-fit: contain; display: block; }',
      '.crest.cbc .cbl > img.xim { filter: drop-shadow(0 1px 1px #0004); }',
      '.v-cbb .ph.wash { position: relative; overflow: hidden; } .v-cbb .ph .crumbs, .v-cbb .ph .phr, .v-cbb .ph .ptabs { position: relative; }',
      '.v-cbb .ph .wmw { position: absolute; right: -24px; top: -56px; width: 320px; height: 320px; opacity: .075; pointer-events: none; } .v-cbb .ph .wmw.no { display: none; }',
      '@media (max-width: 700px) { .v-cbb .ph .wmw { width: 180px; height: 180px; right: -40px; top: -30px; } }',
      '.cbm.nd { background: var(--pn2); color: var(--mu); box-shadow: inset 0 0 0 1px var(--ln2); }',
      '.tnm.nd span { color: var(--mu); }',
      '.crest.cbc .cbm { box-shadow: 0 1px 2px #0005, inset 0 0 0 1px color-mix(in srgb, var(--tx) 16%, transparent); }',
      V + ' td .rk { font-size: 10px; }',
      V + ' .ps { font: 600 11px var(--mono); color: var(--tx2); letter-spacing: .02em; }',
      '.v-cbb .mup { display: inline-flex; align-items: center; gap: 9px; } .v-cbb .mup > i { font: 11px var(--mono); color: var(--mu); font-style: normal; }',
      '.v-cbb .cfl { font: 600 12px var(--mono); color: var(--tx2); } .v-cbb .cfl:hover { color: var(--amt); }',
      '.v-cbb .cfn { display: inline-flex; align-items: baseline; gap: 10px; white-space: nowrap; } .v-cbb .cfn b { font: 650 12px var(--mono); color: var(--tx); } .v-cbb .cfn span { color: var(--tx2); }',
      '.v-cbb .cgt { margin-left: 8px; font: 600 9.5px/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); border: 1px solid var(--ln2); border-radius: 2px; padding: 2px 4px 1px; }',
      '.v-cbb .gch .r { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 62%; text-align: right; }',
      '.v-cbb .dnotes { margin: 0 0 14px; padding-left: 18px; font: 12.5px/1.55 var(--sans); color: var(--mu); max-width: 980px; } .v-cbb .dnotes li:first-child { color: var(--tx2); }',
      '.v-cbb .dpk { display: inline-flex; align-items: center; justify-content: flex-end; gap: 8px; } .v-cbb .dpk b { font: 600 12.5px var(--mono); min-width: 22px; text-align: right; } .v-cbb .dpk svg { display: block; flex: none; }',
      '.v-cbb .cbfc { display: grid; gap: 10px; max-width: 560px; } .v-cbb .cbfc .fct { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; } .v-cbb .cbfc .fp { font: 600 30px/1 var(--mono); letter-spacing: -.03em; }',
      '.a1 { text-decoration: underline dotted; text-decoration-color: var(--dim); text-underline-offset: 3px; cursor: help; }',
      '.v-cbb .cbpb { height: 8px; } .v-cbb .cbfc .fcl { display: flex; justify-content: space-between; }',
      '.v-cbb .gh .sd > .crest { flex: none; }',
      '.v-cbb .gcd .mdl { margin-top: 7px; padding-top: 7px; border-top: 1px solid var(--ln); font: 10.5px/1.3 var(--mono); color: var(--mu); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-cbb .cbml { margin: 10px 0 0; font-family: var(--mono); } .v-cbb .cbml span { color: var(--dim); } .v-cbb .cbml + #cbgb { margin-top: 28px; }',
      '.v-cbb tr[data-href]:focus-visible { outline: 1px solid var(--am); outline-offset: -1px; }',
      /* round 7: NBA parts re-scoped to .v-cbb (views/today.js slate cards, views/team.js four factors / ladder / next up, views/standings.js seed strip + wash) */
      '.v-cbb .slate { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; align-items: start; }',
      '.v-cbb .gc { display: block; border: 1px solid var(--ln); background: var(--pn); cursor: pointer; transition: border-color .12s; color: var(--tx); min-width: 0; }',
      '.v-cbb .gc:hover, .v-cbb .gc.sel, .v-cbb .gc:focus-visible { border-color: var(--amln); }',
      '.v-cbb .gc .gch { display: flex; align-items: center; gap: 8px; font: 10.5px/1 var(--mono); color: var(--mu); padding: 9px 12px 7px; letter-spacing: .04em; min-width: 0; }',
      '.v-cbb .gc .gch .sp1 { flex: 1; } .v-cbb .gc .gch .cgt { margin-left: 0; }',
      '.v-cbb .gc .gch .r { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 64%; }',
      '.v-cbb .gc .tmr { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto auto; align-items: center; gap: 0 9px; height: 34px; padding: 0 12px; background: linear-gradient(90deg, color-mix(in srgb, var(--tc) 17%, transparent) 0%, color-mix(in srgb, var(--tc) 4%, transparent) 55%, transparent 80%); }',
      '.v-cbb .gc .tmr + .tmr { margin-top: 2px; }',
      '.v-cbb .gc .tn { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 13.5px/1.1 var(--sans); } .v-cbb .gc .tn .na { display: none; font: 650 13.5px/1 var(--mono); letter-spacing: .02em; }',
      '.v-cbb .gc .rec { font: 10.5px/1 var(--mono); color: var(--mu); font-variant-numeric: tabular-nums; }',
      '.v-cbb .gc .pc { font: 600 15px/1 var(--mono); text-align: right; color: var(--mu); font-variant-numeric: tabular-nums; min-width: 38px; } .v-cbb .gc .pc.fav { color: var(--tx); }',
      '.v-cbb .gc .wpb { display: flex; height: 3px; margin: 8px 12px 0; gap: 2px; } .v-cbb .gc .wpb i { display: block; height: 100%; }',
      '.v-cbb .gc .ln { display: grid; grid-template-columns: auto 1fr auto auto; align-items: baseline; gap: 0 8px; padding: 9px 12px 10px; font: 10px/1 var(--mono); letter-spacing: .08em; color: var(--mu); text-transform: uppercase; }',
      '.v-cbb .gc .ln b { font: 600 12.5px/1 var(--mono); letter-spacing: 0; color: var(--tx); text-transform: none; font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '.v-cbb .ndl { font: 500 11px/1 var(--mono); color: var(--mu); letter-spacing: 0; text-transform: none; font-style: normal; } .v-cbb .gc .ln b.ndl { color: var(--mu); font-weight: 500; }',
      '.v-cbb .cbsn { margin-left: 10px; }',
      '.v-cbb .ffx { font: 11px/1.6 var(--mono); color: var(--mu); margin-top: 10px; display: flex; gap: 4px 16px; flex-wrap: wrap; } .v-cbb .ffx b { color: var(--tx); font-weight: 600; } .v-cbb .ffx b.up { color: var(--up); } .v-cbb .ffx b.dn { color: var(--dn); }',
      '.v-cbb .frm { margin: 0 0 10px; }',
      '.v-cbb .ff8 h3 { margin: 14px 0 2px; font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); display: flex; justify-content: space-between; }',
      '.v-cbb .ff8 h3:first-child { margin-top: 0; } .v-cbb .ff8 h3 span { font-weight: 500; letter-spacing: .06em; text-transform: none; color: var(--mu); }',
      '.v-cbb .ffr { display: grid; grid-template-columns: minmax(0, 132px) minmax(60px, 1fr) 42px 54px; gap: 12px; align-items: center; min-height: 34px; border-top: 1px solid var(--ln); }',
      '.v-cbb .ffr .l { font-size: 13px; line-height: 1.15; min-width: 0; } .v-cbb .ffr .l small { display: block; font: 10px var(--mono); color: var(--mu); margin-top: 2px; }',
      '.v-cbb .ffr .v { font: 600 13px var(--mono); text-align: right; font-variant-numeric: tabular-nums; } .v-cbb .ffr .r { text-align: left; } .v-cbb .ffr .r .rk { margin: 0; font-size: 11px; }',
      '.v-cbb .strip { position: relative; height: 20px; } .v-cbb .strip::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ln2); }',
      '.v-cbb .strip i { position: absolute; top: 50%; width: 5px; height: 5px; margin: -2.5px 0 0 -2.5px; border-radius: 50%; background: var(--mu); opacity: .16; }',
      '.v-cbb .strip u { position: absolute; top: 3px; bottom: 3px; width: 1px; background: var(--tx2); opacity: .55; }',
      '.v-cbb .strip b { position: absolute; top: 50%; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: var(--am); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--am); z-index: 2; }',
      '.v-cbb .strip b.up { background: var(--up); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--up); } .v-cbb .strip b.dn { background: var(--dn); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--dn); }',
      '.v-cbb .lad { display: grid; grid-template-columns: minmax(0, 150px) minmax(60px, 1fr) 60px; gap: 6px 12px; align-items: center; margin-top: 14px; }',
      '.v-cbb .lad > .h { font: 600 var(--t-lab) var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); padding-bottom: 2px; }',
      '.v-cbb .lad .ll { font-size: 13.5px; } .v-cbb .lad .lb { height: 16px; background: var(--track); border-radius: 2px; position: relative; overflow: hidden; }',
      '.v-cbb .lad .lb i { position: absolute; left: 0; top: 0; bottom: 0; background: color-mix(in srgb, var(--tc, var(--am)) 30%, var(--am)); border-radius: 2px; min-width: 2px; }',
      '.v-cbb .lad .lv { font: 650 15px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
      '.v-cbb .sdw { display: grid; grid-template-columns: minmax(0, 150px) minmax(0, 1fr); gap: 12px; align-items: start; margin-top: 14px; }',
      '.v-cbb .sdl { font-size: 13.5px; } .v-cbb .sdl span { display: block; font: 10px var(--mono); color: var(--mu); margin-top: 2px; }',
      '.v-cbb .sxs { display: inline-flex; gap: 1px; vertical-align: middle; } .v-cbb .sxs i { width: 10px; height: 16px; background: var(--track); display: block; border-radius: 1px; } .v-cbb .sxs i.g { margin-left: 4px; }',
      '.v-cbb .sxh2 { display: inline-flex; gap: 1px; font: var(--t-lab) var(--mono); color: var(--mu); } .v-cbb .sxh2 span { width: 10px; text-align: center; } .v-cbb .sxh2 span.g { margin-left: 4px; }',
      '.v-cbb .sdw .sxs i { width: 16px; height: 18px; } .v-cbb .sdw .sxh2 span { width: 16px; } .v-cbb .sdw .sxh2 { margin-top: 3px; }',
      '.v-cbb .rib { display: flex; align-items: flex-end; gap: 2px; height: 70px; position: relative; padding-bottom: 1px; border-bottom: 1px solid var(--ln2); }',
      '.v-cbb .rib::after { content: ""; position: absolute; left: 0; right: 0; bottom: 50%; border-top: 1px dashed var(--ln2); pointer-events: none; }',
      '.v-cbb .rib > * { flex: 1 1 0; min-width: 2px; height: 100%; display: flex; align-items: flex-end; position: relative; }',
      '.v-cbb .rib > * i { display: block; width: 100%; border-radius: 1px 1px 0 0; opacity: .38; transition: opacity .15s; }',
      '.v-cbb .rib > .sel i { opacity: 1; } .v-cbb .rib > *:hover i { opacity: 1; outline: 1px solid var(--tx2); }',
      '.v-cbb .rib > .ms::before { content: ""; position: absolute; left: -2px; top: 0; bottom: -1px; border-left: 1px solid var(--ln2); }',
      '.v-cbb .ribx { position: relative; height: 16px; font: 10px var(--mono); color: var(--mu); } .v-cbb .ribx span { position: absolute; top: 3px; white-space: nowrap; }',
      '.v-cbb .ribk { display: flex; gap: 14px; flex-wrap: wrap; font: 10px var(--mono); color: var(--mu); margin: 2px 0 14px; } .v-cbb .ribk i { display: inline-block; width: 9px; height: 9px; margin-right: 5px; vertical-align: -1px; border-radius: 1px; }',
      '.v-cbb .nx { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 410px), 1fr)); column-gap: 28px; }',
      '.v-cbb .nxr { display: grid; grid-template-columns: 70px minmax(0, 1fr) 84px 84px; gap: 10px; align-items: center; min-height: 40px; border-top: 1px solid var(--ln); color: var(--tx); } .v-cbb a.nxr:hover { background: var(--pn2); }',
      '.v-cbb .nxr .nd { font: 600 11.5px/1.25 var(--mono); } .v-cbb .nxr .nd small { display: block; font: 10px var(--mono); color: var(--mu); }',
      '.v-cbb .nxr .no { display: flex; align-items: center; gap: 7px; min-width: 0; font: 600 12.5px var(--sans); } .v-cbb .nxr .no .on { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; } .v-cbb .nxr .no .cgt { margin-left: 2px; }',
      '.v-cbb .nxr .ha { font: 10px var(--mono); color: var(--mu); width: 16px; flex: none; }',
      '.v-cbb .nxr .np { display: flex; align-items: center; gap: 7px; justify-content: flex-end; font: 600 12px var(--mono); font-variant-numeric: tabular-nums; }',
      '.v-cbb .nxr .np s { position: relative; width: 40px; height: 6px; background: var(--track); border-radius: 1px; flex: none; } .v-cbb .nxr .np s::after { content: ""; position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--ln2); }',
      '.v-cbb .nxr .np s i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 1px; }',
      '.v-cbb .nxr .nl { font: 500 11.5px var(--mono); color: var(--tx2); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }',
      /* Bracketology: seed lines in two columns (1-8 | 9-16), team chips washed in the team colour */
      '.v-cbb .slg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 28px; }',
      '.v-cbb .slr { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 10px; align-items: start; padding: 7px 0; border-top: 1px solid var(--ln); }',
      '.v-cbb .sln { font: 650 22px/34px var(--mono); color: var(--tx2); text-align: right; font-variant-numeric: tabular-nums; }',
      '.v-cbb .slt { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }',
      '.v-cbb .slc { position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 7px; align-items: center; padding: 5px 7px; min-height: 34px; border: 1px solid var(--ln); color: var(--tx); background: linear-gradient(90deg, color-mix(in srgb, var(--tc, transparent) 16%, var(--pn)), var(--pn) 85%); }',
      '.v-cbb .slc:hover, .v-cbb .slc:focus-visible { border-color: var(--amln); }',
      '.v-cbb .slc .cbl { grid-row: 1 / 3; } .v-cbb .slc .sn { font: 600 12.5px/1.15 var(--sans); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }',
      '.v-cbb .slc small { font: 10px/1.2 var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; } .v-cbb .slc small b { color: var(--tx2); font-weight: 600; }',
      '.v-cbb .slc.or { border-style: dashed; border-color: var(--ln2); } .v-cbb .slc em { position: absolute; right: 5px; top: 4px; font: 600 9.5px/1 var(--mono); font-style: normal; letter-spacing: .06em; color: var(--mu); }',
      '.v-cbb .bst { font: 600 10px var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--mu); white-space: nowrap; } .v-cbb .bst.in { color: var(--amt); }',
      '.v-cbb .afv { display: inline-flex; align-items: center; gap: 8px; } .v-cbb td sup { font: 600 8.5px var(--mono); color: var(--mu); margin-left: 2px; }',
      '.v-cbb th .sxh2 { vertical-align: middle; }',
      /* team-colour wash on the identity cell of team tables (views/standings.js S9); opaque so a sticky cell stays readable */
      '.v-cbb .tcw tbody tr[data-href] td[data-k="n"] { background: linear-gradient(90deg, color-mix(in srgb, var(--tc, var(--bg)) 16%, var(--bg)), var(--bg) 92%); }',
      '.v-cbb .tcw tbody tr[data-href]:hover td[data-k="n"] { background: linear-gradient(90deg, color-mix(in srgb, var(--tc, var(--pn2)) 22%, var(--pn2)), var(--pn2) 92%); }',
      /* round 7c: result cards carry the record and a flow sparkline; conference strip; preview pairs; readable unit labels */
      '.v-cbb .gcd .tr .tn { flex: 1; min-width: 0; display: flex; } .v-cbb .gcd .tr .nf { font: 500 13.5px/1.2 var(--sans); color: var(--tx); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .v-cbb .gcd .tr .na { display: none; font: 650 13px/1 var(--mono); color: var(--tx); letter-spacing: .02em; }',
      '.v-cbb .gcd .tr.lo .nf, .v-cbb .gcd .tr.lo .na { color: var(--tx2); } .v-cbb .gcd .tr .rc { flex: none; font: 10.5px/1 var(--mono); color: var(--mu); }',
      '.v-cbb .gcd .fl { display: block; width: 100%; height: 30px; margin: 8px 0 2px; }',
      '.v-cbb .cfs { display: grid; gap: 1px; } .v-cbb .csr { display: grid; grid-template-columns: minmax(0, 108px) minmax(60px, 1fr) 46px; gap: 10px; align-items: center; height: 20px; padding: 0 2px; color: var(--tx2); }',
      '.v-cbb .csr:hover { background: var(--pn2); } .v-cbb .csr b { font: 600 11.5px var(--mono); color: var(--tx); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .v-cbb .csr:hover b { color: var(--amt); }',
      '.v-cbb .csr .v { font: 600 12px var(--mono); text-align: right; font-variant-numeric: tabular-nums; } .v-cbb .csr .v.up { color: var(--up); } .v-cbb .csr .v.dn { color: var(--dn); }',
      '.v-cbb .cst { position: relative; height: 10px; background: var(--track); border-radius: 2px; } .v-cbb .cst .z { position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--ln2); }',
      '.v-cbb .cst .b { position: absolute; top: 0; bottom: 0; border-radius: 2px; } .v-cbb .cst .b.u { background: color-mix(in srgb, var(--up) 42%, var(--track)); } .v-cbb .cst .b.d { background: color-mix(in srgb, var(--dn) 42%, var(--track)); }',
      '.v-cbb .cbpv:has(> :only-child) { grid-template-columns: minmax(0, 1fr); }',
      '.v-cbb .inums.in-sm .inum > i { font: 500 11px/1 var(--mono); letter-spacing: .02em; } .v-cbb .inums.in-sm .inum > .rk, .v-cbb .inums.in-sm .inum small { font-size: 11px; }',
      '@media (max-width: 760px) {',
      '  .v-cbb .ggr { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .v-cbb .ggr .gcd { padding: 9px 9px 8px; } .v-cbb .ggr .gcd .gch .r { display: none; } .v-cbb .ggr .gcd :is(.tp, .mdl) { display: none; }',
      '  .v-cbb .ggr .gcd .tr { gap: 6px; } .v-cbb .ggr .gcd .tr .nf { display: none; } .v-cbb .ggr .gcd .tr .na { display: inline; } .v-cbb .ggr .gcd .sc { font-size: 19px; } .v-cbb .ggr .gcd .fl { height: 24px; margin: 6px 0 0; }',
      '  .v-cbb [data-ut="cbtop10"] :is(th, td):nth-child(5), .v-cbb [data-ut="cbbub"] :is(th, td):is(:nth-child(3), :nth-child(4), :nth-child(7), :nth-child(8)) { display: none; }',
      '  .v-cbb [data-ut="cbbro"] :is(th, td):is([data-k="conf"], [data-k="wp"]), .v-cbb [data-ut="cbbro"] tr.tgrp { display: none; } .v-cbb [data-ut="cbbub"] td .bst { white-space: nowrap; }',
      '  .v-cbb [data-ut="cbbro"] table.grid :is(th, td) { padding-left: 4px; padding-right: 4px; } .v-cbb [data-ut="cbbro"] td[data-k="n"] .tnm span { display: inline-block; max-width: 92px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }',
      '  .v-cbb .cfs .csr:nth-child(n+11) { display: none; } .v-cbb .csr { grid-template-columns: minmax(0, 92px) minmax(40px, 1fr) 42px; gap: 8px; }',
      '  .v-cbb table.grid :is(th, td):is([data-k="note"], [data-k="mposs"], [data-k="te"], [data-k="pw"], [data-k="ncaa"], [data-k="from"], [data-k="rec"], [data-k="yr"], [data-k="stl"], [data-k="blk"], [data-k="tov"], [data-k="efg"], [data-k="sd"], [data-k="pace"], [data-k="p_lot"], [data-k="val3_d"], [data-k="gs"], [data-k="elo"], [data-k="pcw"], [data-k="creg"], [data-k="seed"], [data-k="auto"], [data-k="sds"], [data-k="r32"], [data-k="e8"], [data-k="fin"], [data-k="sor"], [data-k="erk"]) { display: none; }',
      '  .v-cbb .dpk svg { width: 64px; }',
      '  .v-cbb .slate { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .v-cbb .gc .gch { padding: 8px 8px 6px; } .v-cbb .gc .gch .r { display: none; }',
      '  .v-cbb .gc .tmr { grid-template-columns: 24px minmax(0, 1fr) auto; gap: 0 6px; padding: 0 8px; } .v-cbb .gc .tmr .rec { display: none; } .v-cbb .gc .tn .nf { display: none; } .v-cbb .gc .tn .na { display: inline; }',
      '  .v-cbb .gc .wpb { margin: 7px 8px 0; } .v-cbb .gc .ln { grid-template-columns: auto minmax(0, 1fr); gap: 6px 8px; padding: 8px 8px 9px; } .v-cbb .gc .ln b { text-align: right; }',
      '  .v-cbb .slg { grid-template-columns: 1fr; } .v-cbb .slt { grid-template-columns: repeat(2, minmax(0, 1fr)); } .v-cbb .slr { grid-template-columns: 26px minmax(0, 1fr); gap: 8px; } .v-cbb .sln { font-size: 18px; }',
      '  .v-cbb .ffr { grid-template-columns: minmax(0, 100px) minmax(50px, 1fr) 38px 46px; gap: 8px; }',
      '  .v-cbb .nxr { grid-template-columns: 64px minmax(0, 1fr) 44px auto; gap: 6px; } .v-cbb .nxr .np s { display: none; } .v-cbb .nxr .nd small { white-space: nowrap; font-size: 9.5px; } .v-cbb .nxr .no .cgt { display: none; }',
      '  .v-cbb .lad { grid-template-columns: minmax(0, 112px) minmax(40px, 1fr) 54px; gap: 6px 8px; } .v-cbb .sdw { grid-template-columns: 1fr; gap: 6px; } .v-cbb .sdl span { display: inline; margin-left: 8px; }',
      '  .v-cbb .sdw .sxs i { width: 13px; } .v-cbb .sdw .sxh2 span { width: 13px; } .v-cbb .sdw .sxs i.g, .v-cbb .sdw .sxh2 span.g { margin-left: 3px; }',
      '}'
    ].join('\n');
  }
})();
