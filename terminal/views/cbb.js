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
   Styles reuse the G League view's rules (cloned from #css-gl with .v-gl -> .v-cbb), so the two leagues look the same. */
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
  T.statsCBB = function () { return Promise.all([idx(), br()]).then(function (r) { CB = r[0]; BR = r[1] && r[1].cbb || null; return CB; }); };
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

  /* index: lean player rows read by pcols name (columns may be added), team slugs on the records */
  function prep(B) {
    B.slugs = Object.keys(B.teams); B.nT = B.slugs.length;
    B.slugs.forEach(function (s) { var t = B.teams[s]; t.slug = s; t.full = t.n + (t.nick ? ' ' + t.nick : ''); });
    var ix = {}; (B.pcols || []).forEach(function (k, i) { ix[k] = i; });
    var g = function (r, k) { return ix[k] == null ? null : r[ix[k]]; };
    B.PL = Object.keys(B.players).map(function (h) {
      var r = B.players[h], o = { h: h }; ['e', 'n', 't', 'pos', 'ht', 'yr', 'gp', 'mpg', 'ppg', 'rpg', 'apg', 'ts', 'net', 'rk', 'pb', 'pb5'].forEach(function (k) { o[k] = g(r, k); });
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
  function posTip(o) { return num(o.pb) ? 'Position on a 1 (point guard) to 5 (center) scale: ' + T.fx(o.pb, 1) + (o.pbsd ? ' ± ' + T.fx(o.pbsd, 1) : '') : o.pos ? 'Listed position: ' + o.pos : ''; }
  /* games.js rows as objects; non-D1 codes arrived as bare ESPN ids on 6 Dec (the box files use x<id>), so both are normalised */
  function gprep(G) {
    var c = {}; G.cols.forEach(function (k, i) { c[k] = i; });
    var nx = function (s) { s = String(s == null ? '' : s); return /^\d+$/.test(s) ? 'x' + s : s; };
    G._g = G.rows.map(function (r) { return { gid: String(r[c.id]), date: r[c.date], tip: r[c.tip], home: nx(r[c.home]), away: nx(r[c.away]), st: r[c.status], hs: r[c.hs], as: r[c.as], p: r[c.p_home], sp: r[c.spread], n: !!r[c.neutral], cg: !!r[c.conf_game], note: r[c.note] || '', m5: c.m5 == null ? null : r[c.m5], tot: c.tot == null ? null : r[c.tot], poss: c.poss == null ? null : r[c.poss], ot: c.ot == null ? null : r[c.ot], top: c.top == null ? null : r[c.top] }; });
    G._id = {}; G._d = {};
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
    if (!g || !num(g.m5) || !num(g.tot)) return null;
    var hw = g.m5 >= 0, a = Math.abs(g.m5), w = Math.round((g.tot + a) / 2), l = Math.round((g.tot - a) / 2), fav = hw ? g.home : g.away;
    var sc = (w === l ? 'even ' : abbr(fav) + ' ') + w + '–' + l;
    return { fav: fav, w: w, l: l, sc: sc, tot: Math.round(g.tot), poss: num(g.poss) ? Math.round(g.poss) : null, txt: 'Model ' + sc + ' · total ' + Math.round(g.tot) + (num(g.poss) ? ' · ' + Math.round(g.poss) + ' possessions' : '') };
  }
  var MTIP = 'In-house game model, before tip: expected score from its margin and total, with expected possessions. Shown as made, never graded.';
  /* no model line because one side is not D1 (the model rates D1 teams only; no rating is invented for the other side) */
  function nd1g(g) { return !!g && !num(g.m5) && !(d1(g.home) && d1(g.away)); }
  var NDL = 'non-D1 opponent', NDTIP = 'The in-house game model rates D1 teams only, so a game with a non-D1 side has no margin or total. No rating is invented for it.';
  function mNote(g) { var md = model(g); return md ? '<p class="note cbml" data-tip="' + MTIP + '">' + esc(md.txt) + ' <span>· before tip, as made</span></p>' : nd1g(g) ? '<p class="note cbml" data-tip="' + NDTIP + '">Model: ' + NDL + '</p>' : ''; }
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
  });
  function mark(s, px) {
    var t = tm(s); px = px || 20;
    var n = px >= 40 ? 4 : px >= 22 ? 3 : 2, txt = t ? String(t.abbr || t.n).replace(/[^A-Za-z0-9&]/g, '').slice(0, n) : '';
    var fs = Math.max(7, Math.round(px * (txt.length <= 2 ? 0.4 : txt.length === 3 ? 0.33 : 0.27)));
    var c = bc(s), st = 'width:' + px + 'px;height:' + px + 'px;font-size:' + fs + 'px' + (c && rgb(c.color) ? ';background:' + c.color + ';color:' + inkOn(c) : '');
    return '<i class="cbm' + (t ? '' : ' nd') + (px >= 40 ? ' big' : '') + '" style="' + st + '" aria-hidden="true">' + esc(txt) + '</i>';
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
  function navOf(a) { var k = a[0]; return /^(rankings|players|games|draft)$/.test(k) ? 'cbb/' + k : k === 'conf' ? 'cbb/conf' : k === 'team' ? 'cbb/rankings' : k === 'game' ? 'cbb/games' : 'cbb'; }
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
      '<div id="cbnx">' + UI.skel(300) + '</div><div id="cbrs"></div><div class="g2"><div id="cbtop"></div><div id="cbcf"></div></div>';
    X.root.querySelector('#cbtop').innerHTML = topPanel(B);
    X.root.querySelector('#cbcf').innerHTML = confPanel(B);
    games(X, function (G) {
      var thru = B.meta.through, nd = nextDay(G), last = G.dates.filter(function (d) { return d <= thru; }).pop();
      X.root.querySelector('#cbnx').innerHTML = nd ? slateSec(B, G, nd, { label: 'Next up' }) : UI.section({ label: 'Next up', meta: eloAsof(B), head: 'No more games on the schedule.', body: '' });
      if (last) resultsSec(X, G, last, X.root.querySelector('#cbrs'), 12);
    });
  }
  function slateSec(B, G, d, o) {
    var list = (G._d[d] || []).filter(function (g) { return !played(g); });
    var rows = list.map(function (g) { var e = elo(g); return { g: g, gid: g.gid, tip: g.tip, fav: e ? e.fav : null, p: e ? e.p : null, sp: e ? e.sp : null, both: d1(g.home) && d1(g.away), note: g.note, md: model(g) }; });
    var close = rows.filter(function (r) { return r.both && num(r.p); }).sort(function (a, b) { return a.p - b.p; })[0];
    var head = !rows.length ? 'No games to play on ' + esc(T.day(d)) + '.' : fit([cap(word(rows.length)) + ' game' + (rows.length === 1 ? '' : 's') + ' on ' + esc(T.day(d)) + (close ? '; closest by Elo: <b>' + esc(tname(close.g.away)) + '</b> ' + (close.g.n ? 'vs' : 'at') + ' <b>' + esc(tname(close.g.home)) + '</b>, ' + pc0(close.p) + '.' : '.'), cap(word(rows.length)) + ' games on ' + esc(T.day(d)) + '.']);
    return UI.section({ label: (o.label || 'Schedule') + ' <i>· ' + esc(T.day(d)) + '</i>', meta: eloAsof(B), head: head, right: o.right != null ? o.right : '<a class="tag" href="#/cbb/games/' + d + '">' + esc(T.day(d)) + ' ›</a>',
      body: rows.length ? UI.table({ rows: rows, sort: 'tip', dense: true, limit: o.limit || 25, href: function (r) { return '#/cbb/game/' + r.gid; }, cols: [
        { k: 'tip', l: 'Tip', fmt: function (v) { return '<span class="mono">' + esc(tip(v) || 'TBA') + '</span>'; }, tip: 'Eastern time' },
        { k: 'm', l: 'Matchup', get: function (r) { return tname(r.g.away); }, fmt: function (v, r) { return '<span class="mup">' + tl(r.g.away, { px: 18, link: false }) + '<i>' + (r.g.n ? 'vs' : '@') + '</i>' + tl(r.g.home, { px: 18, link: false }) + '</span>'; } },
        { k: 'fav', l: 'Pick', get: function (r) { return r.fav ? abbr(r.fav) : ''; }, fmt: function (v, r) { return r.fav ? tl(r.fav, { px: 16, name: false, link: false }) : D; }, g: 'Elo forecast', tip: 'Elo’s favourite' },
        { k: 'p', l: 'Win %', num: 1, fmt: function (v) { return pc0(v); }, g: 'Elo forecast', tip: 'The favourite’s chance to win, before tip' },
        { k: 'sp', l: 'Margin', num: 1, fmt: spTxt, g: 'Elo forecast', tip: 'Elo’s expected margin for the favourite (negative = favoured by that many points)' },
        { k: 'msc', l: 'Score', num: 1, get: function (r) { return r.md ? Math.abs(r.g.m5) : null; }, fmt: function (v, r) { return r.md ? '<span data-tip="' + esc(r.md.txt) + '">' + esc(r.md.sc) + '</span>' : nd1g(r.g) ? '<span class="mu" data-tip="' + NDTIP + '">' + NDL + '</span>' : D; }, g: 'Game model', tip: 'In-house model’s expected score (sorts by its margin)' },
        { k: 'mtot', l: 'Total', num: 1, get: function (r) { return r.md ? r.g.tot : null; }, fmt: function (v, r) { return r.md ? String(r.md.tot) : D; }, g: 'Game model', tip: 'In-house model’s expected combined points' },
        { k: 'mposs', l: 'Poss', num: 1, get: function (r) { return r.md ? r.g.poss : null; }, fmt: function (v, r) { return r.md && r.md.poss ? String(r.md.poss) : D; }, g: 'Game model', tip: 'Expected possessions per team' },
        { k: 'note', l: 'Event', fmt: function (v, r) { return '<span class="mu">' + esc(v || (r.g.n ? 'Neutral site' : '')) + '</span>'; } }
      ] }) + '<p class="note">Elo and in-house model forecasts as made, never graded. No market numbers.</p>' : UI.empty('', '') });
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
  function card(g, top) {
    var sc = score(g), hw = sc && sc.hs > sc.as, md = model(g);
    var row = function (s, v, won) { return '<div class="tr' + (won ? '' : ' lo') + '">' + tl(s, { px: 24, link: false }) + '<span class="sc">' + (v == null ? '' : v) + '</span></div>'; };
    return '<div class="gcd" data-href="#/cbb/game/' + g.gid + '" style="--tca:' + (tcol(g.away) || 'var(--ln2)') + ';--tch:' + (tcol(g.home) || 'var(--ln2)') + '"><div class="gch"><span>' + (sc ? 'Final' + otOf(g) : 'Awaiting box score') + '</span><span class="r">' + esc(g.note || (g.n ? 'Neutral site' : '')) + '</span></div>' +
      row(g.away, sc ? sc.as : null, sc && !hw) + row(g.home, sc ? sc.hs : null, sc && hw) +
      '<div class="tp">' + (top ? pface(top.name, top.s, 22, { round: true }, top.h) + plink(top.h, top.name) + '<span class="s">' + line3(top) + '</span>' : '<span class="s">' + (sc ? 'Box score not in yet' : 'Not in the box feed') + '</span>') + '</div>' + (md ? '<div class="mdl" data-tip="' + MTIP + '">' + esc(md.txt) + '</div>' : nd1g(g) ? '<div class="mdl" data-tip="' + NDTIP + '">Model · ' + NDL + '</div>' : '') + '</div>';
  }
  function topPanel(B) {
    var top = B.slugs.map(function (s) { return B.teams[s]; }).filter(function (t) { return t.adj && t.adj.net_rk; }).sort(function (a, b) { return a.adj.net_rk - b.adj.net_rk; }).slice(0, 10);
    return UI.section({ label: 'Top ten <i>· adjusted net per 100</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: top.length ? fit(['<b>' + esc(top[0].n) + '</b> lead the in-house ratings at ' + T.sg(top[0].adj.net, 1) + ' per 100.']) : '',
      right: '<a class="tag" href="#/cbb/rankings">All ' + B.nT + ' ›</a>',
      body: UI.table({ rows: top.map(function (t) { return { s: t.slug, t: t, rk: t.adj.net_rk, net: t.adj.net, w: t.w, l: t.l, elo: t.elo && t.elo.r }; }), dense: true, href: function (r) { return tHref(r.s); }, cols: [
        { k: 'rk', l: '#', num: 1, d: 0, w: '34px', nosort: 1 }, { k: 'n', l: 'Team', nosort: 1, fmt: function (v, r) { return tl(r.s, { px: 20, link: false }); } },
        { k: 'wl', l: 'W-L', num: 1, nosort: 1, fmt: function (v, r) { return r.w + '-' + r.l; } }, { k: 'net', l: 'Net', num: 1, nosort: 1, fmt: function (v) { return T.sg(v, 1); }, tip: 'Adjusted net points per 100 possessions' },
        { k: 'elo', l: 'Elo', num: 1, d: 1, nosort: 1 }] }) + '<p class="note">Adjusted ratings: average D1 team = 0. They start from the preseason rating, which counts as about 6 games on offence and 8 on defence.</p>' });
  }
  function confStats(B) {
    return Object.keys(B.confs).map(function (c) {
      var ts = B.confs[c].teams.map(tm).filter(Boolean), nets = ts.map(function (t) { return t.adj && t.adj.net; }).filter(num);
      var best = ts.filter(function (t) { return t.adj; }).sort(function (a, b) { return a.adj.net_rk - b.adj.net_rk; })[0];
      return { c: c, n: B.confs[c].n, k: ts.length, net: nets.length ? nets.reduce(function (a, b) { return a + b; }, 0) / nets.length : null, best: best, bids: ts.reduce(function (a, t) { return a + (t.elo && num(t.elo.ncaa) ? t.elo.ncaa / 100 : 0); }, 0), elo: ts.map(function (t) { return t.elo && t.elo.r; }).filter(num).reduce(function (a, b, i, x) { return a + b / x.length; }, 0) };
    }).sort(function (a, b) { return b.net - a.net; });
  }
  function confPanel(B) {
    var cs = confStats(B), top = cs.slice(0, 10);
    return UI.section({ label: 'Conferences <i>· average adjusted net</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: fit(['The <b>' + esc(cs[0].c) + '</b> is the strongest conference so far, ' + T.sg(cs[0].net, 1) + ' per 100 on average.']),
      right: '<a class="tag" href="#/cbb/conf">All ' + cs.length + ' ›</a>',
      body: UI.hbars({ rows: top.map(function (x) { return { label: x.c, v: x.net, href: cHref(x.c), tip: x.n + ': ' + x.k + ' teams, average adjusted net ' + T.sg(x.net, 1) }; }), fmt: function (v) { return T.sg(v, 1); }, tone: 'sign' }) });
  }

  /* ================= Rankings ================= */
  function teamRow(t) {
    var a = t.adj || {}, e = t.elo || {};
    return { s: t.slug, t: t, rk: a.net_rk, n: t.n, conf: t.conf, w: t.w, l: t.l, cw: t.cw, cl: t.cl, net: a.net, o: a.o, d: a.d, te: a.t, elo: e.r, erk: e.rk, pw: e.pw, pl: e.pl, ncaa: num(e.ncaa) ? e.ncaa / 100 : null, sos: e.sos, creg: num(e.creg) ? e.creg / 100 : null };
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
      { k: 'ncaa', l: 'NCAA', num: 1, fmt: pc0, g: 'Elo', tip: 'Chance to make the NCAA tournament (Elo season sims)' }]);
  }
  function rankings(X) {
    var B = X.B, all = B.slugs.map(function (s) { return teamRow(B.teams[s]); }), confs = Object.keys(B.confs).sort();
    var filt = function () { return all.filter(function (r) { return !ST.conf || r.conf === ST.conf; }); };
    var top = all.slice().sort(function (a, b) { return a.rk - b.rk; })[0], te = all.slice().sort(function (a, b) { return a.erk - b.erk; })[0];
    var ctl = '<div class="ctl"><label class="sel"><span>Conference</span><select id="cbrc" aria-label="Conference"><option value="">All conferences</option>' + confs.map(function (c) { return '<option value="' + esc(c) + '"' + (ST.conf === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label><span id="cbrl"></span></div>';
    X.root.innerHTML = page({ crumbs: ['Rankings'], title: 'Rankings', sub: '<span>' + B.nT + ' D1 teams · ' + esc(B.meta.season) + '</span><span class="m">in-house adjusted ratings · Elo</span>' }) +
      UI.section({ label: 'Team ratings <i>· adjusted per 100 possessions</i>', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of ') + ' · ' + eloAsof(B),
        head: fit(['<b>' + esc(top.n) + '</b> top the adjusted ratings at ' + T.sg(top.net, 1) + (te && te !== top ? '; <b>' + esc(te.n) + '</b> lead Elo.' : ', and Elo too.'), '<b>' + esc(top.n) + '</b> top the adjusted ratings at ' + T.sg(top.net, 1) + '.']),
        body: ctl + '<div style="height:12px"></div>' + UI.table({ id: 'cbrank', rows: filt(), sort: 'rk', asc: true, dense: true, href: function (r) { return tHref(r.s); }, empty: 'No teams.', cols: [
          { k: 'rk', l: '#', num: 1, d: 0, w: '40px', tip: 'Rank on adjusted net rating' },
          { k: 'n', l: 'Team', st: 1, fmt: function (v, r) { return tl(r.s, { px: 20, link: false }); } },
          { k: 'conf', l: 'Conf', fmt: function (v) { return '<span class="mono sm mu">' + esc(v) + '</span>'; } },
          { k: 'wp', l: 'W-L', num: 1, get: function (r) { return r.w + r.l ? r.w / (r.w + r.l) + r.w / 1000 : 0; }, fmt: function (v, r) { return r.w + '-' + r.l; }, tip: 'All games, box-score feed' },
          { k: 'cwp', l: 'Conf', num: 1, get: function (r) { return r.cw + r.cl ? r.cw / (r.cw + r.cl) : -1; }, fmt: function (v, r) { return r.cw + '-' + r.cl; }, tip: 'Conference record from the Elo run (as of ' + String(B.meta.elo_asof || '').slice(0, 10) + ')' }
        ].concat(rkCols(B)) }) +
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
        body: UI.table({ rows: rows, sort: 'i', asc: true, dense: true, href: function (o) { return tHref(o.s); }, cols: [
          { k: 'i', l: '#', num: 1, d: 0, w: '34px', tip: 'Place on conference record' },
          { k: 'n', l: 'Team', st: 1, fmt: function (v, o) { return tl(o.s, { px: 22, link: false }); } },
          { k: 'cwp', l: 'Conf', num: 1, get: function (o) { return o.cw + o.cl ? o.cw / (o.cw + o.cl) : -1; }, fmt: function (v, o) { return o.cw + '-' + o.cl; }, tip: 'Conference record, from the box-score feed' },
          { k: 'wp', l: 'All', num: 1, get: function (o) { return o.w + o.l ? o.w / (o.w + o.l) : 0; }, fmt: function (v, o) { return o.w + '-' + o.l; }, tip: 'All games' },
          { k: 'form', l: 'Last 10', nosort: 1, fmt: function (v) { return v.length ? UI.form(v, { small: true }) : '<span class="dim">' + D + '</span>'; } }
        ].concat(rkCols(B, { proj: false })).concat([
          { k: 'pcw', l: 'Proj conf', num: 1, fmt: function (v, o) { return num(v) ? Math.round(v) + '-' + Math.round(o.pcl) : D; }, g: 'Elo', tip: 'Projected conference record (Elo season sims)' },
          { k: 'creg', l: 'Title', num: 1, fmt: pc0, g: 'Elo', tip: 'Chance to win or share the regular-season title (Elo season sims)' },
          { k: 'ncaa', l: 'NCAA', num: 1, fmt: pc0, g: 'Elo', tip: 'Chance to make the NCAA tournament (Elo season sims)' }
        ]) }) + '<p class="note">Conference records count games flagged as conference games in the schedule. Early-season adjusted ratings still lean on the preseason rating.</p>' });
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
      var sub = '<span>' + cfl(t.conf) + '</span>' + (num(e.pw) ? '<span class="m" data-tip="Projected final record from the Elo season sims">Elo projects ' + Math.round(e.pw) + '-' + Math.round(e.pl) + (num(e.ncaa) ? ' · NCAA ' + Math.round(e.ncaa) + '%' : '') + '</span>' : '') + (f10.length ? '<span>' + UI.form(f10, { small: true }) + '</span>' : '');
      var nums = [
        { v: t.w + '-' + t.l, l: t.cw + t.cl ? t.cw + '-' + t.cl + ' conf' : '', tip: 'All games' + (t.cw + t.cl ? '; conference record from the Elo run' : '') },
        { v: T.sg(a.net, 1), l: 'adj net', rank: a.net_rk, of: n, tone: T.cls(a.net, 0.5), href: '#/cbb/rankings', tip: 'In-house adjusted net per 100 possessions vs an average D1 team (0); the preseason rating counts as about 6-8 games' },
        { pre: 'Off', v: f1(a.o), rank: a.o_rk, of: n }, { pre: 'Def', v: f1(a.d), rank: a.d_rk, of: n, tip: 'Adjusted points allowed per 100 (lower is better)' }, { pre: 'Tempo', v: f1(a.t), rank: a.t_rk, of: n }
      ];
      var nums2 = [{ pre: 'Elo', v: f1(e.r), rank: e.rk, of: n, tip: 'Elo rating as of ' + String(B.meta.elo_asof || '').slice(0, 10) }, { pre: 'SOS', v: f1(e.sos), rank: e.sos_rk, of: n, tip: 'Strength of schedule (Elo)' }]
        .concat(a.tt ? [{ pre: 'Game tempo', v: T.sg(a.tt.v, 1), rank: a.tt.rk, of: n, tip: 'Game model, tempo part: possessions this team adds to a game against the D1 average (1st = fastest games)' }] : [])
        .concat(a.te ? [{ pre: 'Game scoring', v: T.sg(a.te.v, 1), rank: a.te.rk, of: n, tip: 'Game model, efficiency part: points per 100 possessions this team adds to each side of its games against the D1 average (1st = highest-scoring games)' }] : []);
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
  function tOverview(el, Y) {
    var B = Y.B, t = Y.t, Tf = Y.Tf, log = Tf.log || [], last = log.slice(-15), n = B.nT, rk = t.rank || {}, lg = B.avg;
    var mg = last.map(function (x) { return x[5] - x[6]; }), w5 = log.slice(-5).filter(function (x) { return x[4] === 'W'; }).length;
    var hist = Tf.hist || [], h0 = hist.length ? hist[0][1] : null, h1 = hist.length ? hist[hist.length - 1][1] : null;
    var html = UI.section({ label: 'Results <i>· margin, last ' + last.length + '</i>', meta: boxAsof(B), head: log.length ? fit(['Won ' + w5 + ' of the last ' + Math.min(5, log.length) + '; average margin ' + T.sg(mg.reduce(function (a, b) { return a + b; }, 0) / (mg.length || 1), 1) + ' over the last ' + last.length + '.']) : 'No games yet.', right: '<a class="tag" href="' + tHref(Y.s, 'schedule') + '">Schedule ›</a>', body: log.length ? '<div id="cbmg"></div>' : '' });
    var ff = [['efg', 'Effective FG%', 'oefg'], ['tov_pct', 'Turnover %', 'otov_pct'], ['orb_pct', 'Off. rebound %', 'oorb_pct'], ['ftr', 'FT rate', 'oftr']];
    var inv = { tov_pct: 1, oefg: 1, oorb_pct: 1, oftr: 1 };
    var bars = function (side) { return UI.hbars({ rows: ff.map(function (f) { var k = side ? f[2] : f[0], v = t.adv[k], l = lg[k], better = inv[k] ? v < l : v > l; return { label: f[1], v: v - l, txt: f1(v) + ' ' + T.rk(rk[k], n), tone: better ? 'up' : 'dn', tip: f1(v) + ' vs D1 average ' + f1(l) + (rk[k] ? '; ' + T.ordinal(rk[k]) + ' of ' + n : '') }; }), fmt: function (v) { return T.sg(v, 1); } }); };
    var strong = ff.map(function (f) { return [f[1], rk[f[0]]]; }).filter(function (x) { return x[1]; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    var sd2 = ff.map(function (f) { return [f[1], rk[f[2]]]; }).filter(function (x) { return x[1]; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    html += '<div class="g2">' + UI.section({ label: 'Offense <i>· four factors vs D1</i>', meta: boxAsof(B), head: strong ? 'Best on offense at ' + esc(strong[0].replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); })) + ' (' + T.ordinal(strong[1]) + ' of ' + n + ').' : '', body: bars(false) }) +
      UI.section({ label: 'Defense <i>· opponents vs D1</i>', meta: boxAsof(B), head: sd2 ? 'Best on defense at opponents\' ' + esc(sd2[0].replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); })) + ' (' + T.ordinal(sd2[1]) + ').' : '', body: bars(true) }) + '</div>';
    html += UI.section({ label: 'Elo rating <i>· this season</i>', meta: eloAsof(B), head: hist.length > 1 ? fit(['Elo ' + f1(h1) + ', ' + T.sg(h1 - h0, 1) + ' since ' + esc(T.day(hist[0][0])) + '; ' + T.ordinal(t.elo.rk) + ' of ' + n + '.']) : 'No Elo history yet.', body: hist.length > 1 ? '<div id="cbelo"></div>' : '' });
    var ps = tPlayers(Tf).filter(function (x) { return x.P.tot && x.P.tot[0]; }).sort(function (a, b) { return b.P.tot[2] - a.P.tot[2]; }).slice(0, 8);
    var lead = ps.filter(function (x) { return x.P.r && num(x.P.r.net); }).sort(function (a, b) { return b.P.r.net - a.P.r.net; })[0];
    html += UI.section({ label: 'Most minutes <i>· ' + SCALE + '</i>', meta: UI.asof(B.meta.r_asof, 'ratings as of '), head: lead ? '<b>' + esc(lead.P.n) + '</b> rates best among the regulars, ' + T.sg(lead.P.r.net, 1) + ' on the college scale.' : 'No ratings yet.',
      right: '<a class="tag" href="' + tHref(Y.s, 'roster') + '">Full roster ›</a>', body: '<div class="tpl">' + ps.map(function (x) { var P = x.P; return '<div class="tpr" data-href="' + T.purl(x.h) + '">' + pface(P.n, Y.s, 32, { round: true }, x.h) + '<span class="nm">' + plink(x.h, P.n) + '<small>' + f1(pg(P.tot, 'min')) + ' min · ' + f1(pg(P.tot, 'pts')) + ' pts</small></span><span class="v ' + (P.r ? T.cls(P.r.net, 0.5) : '') + '" data-tip="College scale' + (P.rk ? '; ' + T.ordinal(P.rk) + ' of ' + B.nR + ' rated' : '') + '">' + (P.r ? T.sg(P.r.net, 1) : D) + '</span></div>'; }).join('') + '</div>' });
    var adv = [['ortg', 'Offensive rating', 'Points per 100 possessions'], ['drtg', 'Defensive rating', 'Points allowed per 100 (lower is better)', 1], ['net', 'Net rating', 'Per 100 possessions'], ['pace', 'Pace', 'Possessions per 40 minutes'], ['efg', 'Effective FG%', ''], ['tov_pct', 'Turnover %', 'Lower is better', 1], ['orb_pct', 'Off. rebound %', ''], ['ftr', 'FT rate', 'Free throws per 100 FGA'], ['fg3', '3P%', ''], ['tpar', '3PA rate', 'Share of shots from three'], ['oefg', 'Opp. effective FG%', 'Lower is better', 1], ['otov_pct', 'Opp. turnover %', 'Higher is better'], ['oorb_pct', 'Opp. off. rebound %', 'Lower is better', 1], ['oftr', 'Opp. FT rate', 'Lower is better', 1]];
    var arows = adv.map(function (x) { return { k: x[0], l: x[1], v: t.adv[x[0]], rk: rk[x[0]], lg: lg[x[0]], tp: x[2], inv: x[3] }; });
    var tbl = UI.table({ rows: arows, dense: true, cols: [{ k: 'l', l: 'Stat', nosort: 1, fmt: function (v, r) { return '<span' + (r.tp ? ' data-tip="' + esc(r.tp) + '"' : '') + '>' + esc(v) + '</span>'; } }, { k: 'v', l: 'Value', num: 1, nosort: 1, d: 1 }, { k: 'rk', l: 'D1 rank', num: 1, nosort: 1, fmt: function (v) { return v ? T.ordinal(v) : D; }, heat: function (v) { return v ? UI.heat(-v, [-n, -n / 2, -1]) : ''; } }, { k: 'lg', l: 'D1 avg', num: 1, nosort: 1, d: 1 }] });
    html += UI.section({ label: 'Team stats <i>· raw, per 100 possessions</i>', meta: boxAsof(B), head: 'Raw box-score efficiency ranks ' + T.ordinal(rk.net || 0) + ' of ' + n + '; the adjusted rating ranks ' + T.ordinal(t.adj.net_rk || 0) + '.', body: UI.fold ? UI.fold({ label: 'All team stats', count: arows.length, body: tbl, id: 'cb-tstats' }) : tbl });
    el.innerHTML = html;
    var box = el.querySelector('#cbmg');
    if (box) Y.X.stops.push(UI.mount(box, function (w) { return UI.vbars({ values: mg, labels: last.map(function (x) { return sd(x[1]); }), hrefs: last.map(function (x) { return '#/cbb/game/' + x[0]; }), tips: last.map(function (x) { return x[4] + ' ' + x[5] + '–' + x[6] + (x[3] === 'A' ? ' @ ' : ' vs ') + tname(x[2]) + ' · ' + T.day(x[1]); }), tone: 'sign', fmt: function (v) { return T.sg(v, 0); }, w: w, h: 180 }); }));
    var eb = el.querySelector('#cbelo');
    if (eb) { var E0 = Date.UTC(2010, 0, 1), dn = function (d) { return Math.round((Date.parse(d + 'T00:00:00Z') - E0) / 864e5); }; T.chart(eb, { series: [{ name: 'Elo', x: hist.map(function (x) { return dn(x[0]); }), y: hist.map(function (x) { return x[1]; }), color: tcol(Y.s) && lumi(tcol(Y.s)) > 0.02 && lumi(tcol(Y.s)) < 0.8 ? tcol(Y.s) : 'var(--am)' }], xfmt: function (x) { return T.day(T.dayN(x)); }, yfmt: function (v) { return T.fx(v, 1); }, xticks: T.dayTicks, h: 200, minSpan: 6 }); }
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
        var o = { h: h, n: v('n'), t: v('t'), gp: v('gp') || 0, age: num(v('age')) ? v('age') : null, bd1: v('bd1'), q: c('q'), net: v('net'), rk: v('rk') || null, sd: c('sd'), pb: v('pb'), pb5: c('pb5'), pbsd: c('pbsd'), pos: v('pos') };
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
      if (ul.length) X.root.querySelector('#cbgu').innerHTML = slateSec(B, G, on, { label: 'Schedule', right: '', limit: 60 });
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
    var e = elo(g), fc = e ? 'Before tip, Elo gave ' + esc(tname(e.fav)) + ' ' + pc0(e.p) + (num(e.sp) ? ' (margin ' + spTxt(e.sp) + ')' : '') + '.' : '';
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
      if (!t) return UI.card({ body: '<div class="uph">' + crest(s, 48) + '<div><h3>' + esc(tname(s)) + '</h3><div class="mu mono sm">Not a D1 team</div></div></div>' });
      var a = t.adj || {}, f = Tf ? formOf(Tf.log, 5) : [];
      return UI.card({ body: '<div class="uph">' + crest(s, 48) + '<div><h3><a class="nm" href="' + tHref(s) + '">' + esc(t.full) + '</a></h3><div class="mu mono sm">' + t.w + '-' + t.l + ' · ' + esc(t.conf) + (t.elo ? ' · Elo ' + f1(t.elo.r) : '') + '</div></div></div>' +
        UI.inums([{ v: T.sg(a.net, 1), l: 'adj net', rank: a.net_rk, of: B.nT, tone: T.cls(a.net, 0.5) }, { pre: 'Off', v: f1(a.o), rank: a.o_rk, of: B.nT }, { pre: 'Def', v: f1(a.d), rank: a.d_rk, of: B.nT }], { size: 'sm' }) + (f.length ? '<div style="margin-top:10px">' + UI.form(f) + '</div>' : '') });
    };
    var fc = e ? '<div class="cbfc"><div class="fct">' + tl(e.fav, { px: 28 }) + '<span class="fp">' + pc0(e.p) + '</span><span class="mu mono sm">to win' + (num(e.sp) ? ' · expected margin ' + spTxt(e.sp) : '') + '</span></div>' +
      '<span class="pbar cbpb"><i style="flex:' + (g.p || 0.5).toFixed(3) + ';background:' + (tcol(g.home) || 'var(--am)') + '"></i><i style="flex:' + (1 - (g.p || 0.5)).toFixed(3) + ';background:' + (tcol(g.away) || 'var(--sky)') + '"></i></span>' +
      '<div class="fcl mono sm mu"><span>' + esc(abbr(g.home)) + ' ' + pc0(g.p) + '</span><span>' + esc(abbr(g.away)) + ' ' + pc0(1 - g.p) + '</span></div></div>' : UI.empty('No forecast', '');
    X.root.innerHTML = page({ crumbs: [['Games', '#/cbb/games/' + g.date], title], title: esc(tname(g.away) + (g.n ? ' vs ' : ' at ') + tname(g.home)), sub: '<span>' + esc(T.dayY(g.date)) + (tip(g.tip) ? ' · ' + esc(tip(g.tip)) + ' ET' : played(g) ? '' : ' · time TBA') + '</span>' + (g.note ? '<span class="m">' + esc(g.note) + '</span>' : g.n ? '<span class="m">Neutral site</span>' : '') }) +
      UI.section({ label: 'Elo forecast', meta: eloAsof(B), head: e ? fit(['Elo gives <b>' + esc(tname(e.fav)) + '</b> a ' + pc0(e.p) + ' chance' + (num(e.sp) ? ', expected margin ' + spTxt(e.sp).replace(MIN, '') + ' points.' : '.')]) : 'No forecast for this game.', body: fc + '<p class="note">Elo forecast as made before tip; never graded. No market numbers.</p>' }) +
      (md ? UI.section({ label: 'Game model <i>· expected score</i>', meta: UI.asof(B.meta.gm && B.meta.gm.asof, 'ratings as of '), head: esc(md.txt) + '.',
        body: UI.inums([{ v: md.w + '–' + md.l, l: 'margin ' + f1(Math.abs(g.m5)), tip: 'Expected score from the model margin and total' }, { pre: 'Total', v: f1(g.tot), tip: 'Expected combined points' }, md.poss ? { pre: 'Possessions', v: f1(g.poss), tip: 'Expected possessions per team' } : null], { size: 'sm' }) +
          '<p class="note">In-house model from today’s adjusted ratings' + (g.n ? '' : ', with home court') + '; it does not know about absences until the previous box score is in. Shown as made, never graded.</p>' }) :
        nd1g(g) ? UI.section({ label: 'Game model', head: 'No expected score: ' + NDL + '.', body: '<p class="note">' + NDTIP + '</p>' }) : '') +
      '<div id="cbup">' + UI.skel(160) + '</div>';
    Promise.all([d1(g.away) ? T.statsCBBT(g.away) : null, d1(g.home) ? T.statsCBBT(g.home) : null]).then(function (r) {
      if (!X.alive()) return;
      X.root.querySelector('#cbup').innerHTML = UI.section({ label: 'Matchup', meta: UI.asof(String(B.meta.adj || '').replace(/^\D+/, ''), 'ratings as of '), head: 'Team numbers are in-house adjusted points per 100 possessions.', body: '<div class="g2">' + side(g.away, r[0]) + side(g.home, r[1]) + '</div>' });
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

  /* ================= styles: the G League view's rules re-scoped to .v-cbb, plus college parts ================= */
  function css() {
    var s = document.getElementById('css-cbb') || document.head.appendChild(document.createElement('style'));
    s.id = 'css-cbb';
    var gl = document.getElementById('css-gl'), base = gl ? gl.textContent.replace(/\.v-gl (\.tp[lr]\b)/g, ':is(.v-cbb, .v-player) $1').replace(/\.v-gl\b/g, '.v-cbb') : '';
    var V = ':is(.v-cbb, .v-player)';
    s.textContent = base + '\n' + [
      '.cbm { display: inline-grid; place-items: center; flex: none; border-radius: 3px; font-family: var(--mono); font-weight: 700; font-style: normal; line-height: 1; letter-spacing: -.03em; overflow: hidden; white-space: nowrap; background: var(--pn2); color: var(--tx2); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tx) 16%, transparent); box-sizing: border-box; }',
      '.cbm.big { border-radius: 5px; letter-spacing: -.02em; }',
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
      '.v-cbb .cbml { margin: 10px 0 0; font-family: var(--mono); } .v-cbb .cbml span { color: var(--dim); }',
      '.v-cbb tr[data-href]:focus-visible { outline: 1px solid var(--am); outline-offset: -1px; }',
      '@media (max-width: 760px) {',
      '  .v-cbb table.grid :is(th, td):is([data-k="note"], [data-k="mposs"], [data-k="te"], [data-k="pw"], [data-k="ncaa"], [data-k="from"], [data-k="rec"], [data-k="yr"], [data-k="stl"], [data-k="blk"], [data-k="tov"], [data-k="efg"], [data-k="sd"], [data-k="pace"], [data-k="p_lot"], [data-k="val3_d"], [data-k="gs"], [data-k="elo"], [data-k="pcw"], [data-k="creg"]) { display: none; }',
      '  .v-cbb .dpk svg { width: 64px; }',
      '}'
    ].join('\n');
  }
})();
