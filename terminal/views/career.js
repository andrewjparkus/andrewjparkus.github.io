/* Career tab (PLAN_GL_COLLEGE.md §2, phase 2): shared by the NBA player page (views/player.js) and the G League player page
   (views/gl.js). Not a route: T.careerTab(el, {id, hpid, stops}) fills el. Data: T.career(hpid) (stats/career/, SCHEMA.md
   "career/"). Sections:
   - Seasons: one row per league-season (college, G League, NBA, other leagues), in date order, with the draft and G League
     moves as quiet sub-rows under the season they fall in. Other leagues have games and minutes only.
   - Rating by league: one mini-panel per league on a shared date axis. Each panel is on its own league's scale and is labelled
     with it; values from different leagues are never drawn on one axis (no cross-league translation, D3). Players without a
     curve get the table only.
   - Rating curve (between the two; stats/band/, export_band.py, stats/band/SCHEMA.md): the curve model's smoothed net rating
     with a one-sd ribbon over the whole tracked career, one NBA-scale player state carried through the NBA and the G League
     (so one axis is right here), G League stretches dashed. Lazy chunk per player id; players without a curve get nothing. */
(function () {
  'use strict';
  var esc = T.esc, D = T.DASH, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LG = { N: 'NBA', G: 'G League', C: 'College', FIBA_NT: 'National team', EUROLEAGUE: 'EuroLeague', EUROCUP: 'EuroCup' };
  var SCALE = { N: 'NBA scale', G: 'G League scale', C: 'college scale' };
  var COL = { N: 'var(--am)', G: 'var(--sky)', C: 'var(--vio)' };
  var WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  var css = document.getElementById('css-career') || document.head.appendChild(document.createElement('style'));
  css.id = 'css-career';
  css.textContent = [
    '.carx .lgt { display: inline-block; font: 600 var(--t-lab)/1 var(--mono); letter-spacing: .08em; text-transform: uppercase; padding: 3px 5px 2px; border-radius: 2px; border: 1px solid var(--ln2); color: var(--mu); white-space: nowrap; }',
    '.carx .lgt.N { color: var(--amt); border-color: color-mix(in srgb, var(--am) 55%, transparent); }',
    '.carx .lgt.G { color: var(--sky); border-color: color-mix(in srgb, var(--sky) 55%, transparent); }',
    '.carx .lgt.C { color: var(--vio); border-color: color-mix(in srgb, var(--vio) 55%, transparent); }',
    '.carx .ctm { display: inline-flex; align-items: center; gap: 6px; color: var(--tx2); }',
    '.carx .ctm a { color: inherit; } .carx .ctm a:hover { color: var(--amt); }',
    '.carx .ctm .lg { width: 18px; height: 18px; }',
    '.carx td.sea { font: 12.5px var(--mono); color: var(--tx2); }',
    '.carx tr.cur td.sea { color: var(--tx); font-weight: 600; }',
    '.carx tr.ev td { height: auto; padding: 3px 10px 7px; border-bottom: 1px solid var(--ln); }',
    '.carx tr.ev:hover { background: none; }',
    '.carx tr.po td { color: var(--mu); }',
    '.carx .evs { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 11px/1.45 var(--mono); color: var(--mu); white-space: normal; }',
    '.carx .evs span b { color: var(--tx2); font-weight: 500; }',
    '.carx .evs .dr b { color: var(--amt); }',
    '.carx tr.oth td { color: var(--mu); }',
    '.carx .tlw { position: relative; }',
    '.carx svg.tl { display: block; overflow: visible; }',
    '.carx svg.tl text { font: 10px var(--mono); fill: var(--mu); }',
    '.carx svg.tl text.pn { font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; }',
    '.carx svg.tl text.ps { letter-spacing: 0; text-transform: none; font-weight: 400; }',
    '.carx svg.tl text.end { font: 600 11px var(--mono); }',
    '.carx svg.tl .hit { fill: transparent; cursor: default; }',
    '.carx svg.tl .hit:hover { fill: var(--tx); fill-opacity: .5; }',
    '.carx .cnote { margin-top: 10px; }',
    '.carx svg.tl .hs { fill: transparent; }',
    '.carx svg.tl .hs:hover { fill: var(--tx); fill-opacity: .07; }',
    '.carx .bnow { margin: 10px 0 0; font: 12.5px/1.55 var(--mono); color: var(--tx2); }',
    '.carx .bnow b { color: var(--tx); font-weight: 600; }',
    '.carx .bkey { margin-top: 8px; }',
    '@media (max-width: 760px) { .carx table.grid :is(th, td):is([data-k="reb"], [data-k="ast"]) { display: none; } }'
  ].join('\n');

  function num(v) { return v != null && !isNaN(v) && isFinite(v); }
  function lgName(k) { return LG[k] || String(k).replace(/_/g, ' '); }
  function dayIso(d) { return new Date(Date.UTC(2010, 0, 1) + d * 864e5).toISOString().slice(0, 10); }
  function dayLab(d) { var x = new Date(Date.UTC(2010, 0, 1) + d * 864e5); return x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function evLab(s) { s = String(s || ''); return s.length >= 10 ? +s.slice(8, 10) + ' ' + MON[+s.slice(5, 7) - 1] : s.length >= 7 ? MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4) : s; }
  function evSeason(d) { var y = +String(d).slice(0, 4), m = +String(d).slice(5, 7) || 7; return m >= 7 ? y : y - 1; }   /* July–June */
  function sStart(lbl) { return +String(lbl).slice(0, 4); }
  function sLab(lbl) { return /^\d{4}$/.test(String(lbl)) ? lbl + ' season' : lbl; }   /* calendar-year competitions (national teams, CEBL) */
  /* NBA rows before 2019-20 can carry NBA team ids instead of tricodes (export_career.py, 6 Dec): map them */
  var NBAID = { 37: 'ATL', 38: 'BOS', 39: 'CLE', 40: 'NOP', 41: 'CHI', 42: 'DAL', 43: 'DEN', 44: 'GSW', 45: 'HOU', 46: 'LAC', 47: 'LAL', 48: 'MIA', 49: 'MIL', 50: 'MIN', 51: 'BKN', 52: 'NYK', 53: 'ORL', 54: 'IND', 55: 'PHI', 56: 'PHX', 57: 'POR', 58: 'SAC', 59: 'SAS', 60: 'OKC', 61: 'TOR', 62: 'UTA', 63: 'MEM', 64: 'WAS', 65: 'DET', 66: 'CHA' };
  function triOf(x) { var m = /^16106127(\d\d)$/.exec(String(x)); return m && NBAID[+m[1]] || x; }

  /* team cell: NBA tricodes link to the team page, G League abbreviations to the G League team (parent club's logo) */
  function teamCell(lg, team) {
    var G = T.statsGLNow && T.statsGLNow(), parts = String(team || '').split(/\s*[\/,]\s*/).filter(Boolean);
    if (!parts.length) return '<span class="dim">' + D + '</span>';
    return '<span class="ctm">' + parts.map(function (x) {
      if (lg === 'N') x = triOf(x);
      if (lg === 'N' && T.TM[x]) return '<a href="#/team/' + esc(x) + '">' + UI.logo(x, 18, '') + esc(x) + '</a>';
      if (lg === 'G' && G && G.byA && G.byA[x]) { var t = G.teams[G.byA[x]], gp = t.par && t.par[0]; return '<a href="#/gl/team/' + encodeURIComponent(x) + '" title="' + esc(t.n) + '">' + (gp ? UI.logo(gp, 18, '') : '') + esc(x) + '</a>'; }
      return esc(x);
    }).join(' ') + '</span>';
  }
  function countLine(rows) {
    var seen = {}, order = [];
    rows.forEach(function (r) { if (!seen[r[0]]) { seen[r[0]] = {}; order.push(r[0]); } seen[r[0]][r[1]] = 1; });
    var main = order.filter(function (k) { return LG[k] && SCALE[k]; }), parts = main.map(function (k, i) {
      var n = Object.keys(seen[k]).length, w = WORD[n] || String(n), where = k === 'C' ? 'in college' : k === 'G' ? 'in the G League' : 'in the NBA';
      return i === 0 ? (w.charAt(0).toUpperCase() + w.slice(1)) + ' season' + (n === 1 ? '' : 's') + ' ' + where : w + ' ' + where;
    });
    var oth = order.filter(function (k) { return main.indexOf(k) < 0; });
    if (oth.length) parts.push((parts.length ? '' : 'Seasons in ') + (oth.length === 1 ? lgName(oth[0]) : (WORD[oth.length] || oth.length) + ' leagues abroad'));   // names stay in the table; the headline keeps under 90 chars
    return parts.length ? UI.list(parts) + '.' : 'No seasons on record.';
  }

  /* ---------- seasons table with event sub-rows ---------- */
  function table(p) {
    var s = p.s || [], ev = (p.e || []).slice().sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    var bySea = {}; ev.forEach(function (e) { var y = evSeason(e[0]); (bySea[y] = bySea[y] || []).push(e); });
    var years = {}; s.forEach(function (r) { years[sStart(r[1])] = 1; });
    var last = s.length ? sStart(s[s.length - 1][1]) : null, html = '', done = {};
    function evRow(y) {
      var list = bySea[y]; done[y] = 1; if (!list || !list.length) return '';
      var shown = list.slice(0, 8), more = list.length - shown.length;
      return '<tr class="ev"><td></td><td colspan="8"><div class="evs">' + shown.map(function (e) {
        return '<span' + (e[1] === 'draft' ? ' class="dr"' : '') + '>' + esc(evLab(e[0])) + ' <b>' + esc(e[2]) + '</b></span>';
      }).join('') + (more > 0 ? '<span data-tip="' + esc(list.slice(8).map(function (e) { return evLab(e[0]) + ' ' + e[2]; }).join('<br>')) + '">+' + more + ' more</span>' : '') + '</div></td></tr>';
    }
    /* events in seasons with no row (e.g. a draft year spent abroad) come before the next season that has one */
    var evYears = Object.keys(bySea).map(Number).sort(function (a, b) { return a - b; });
    s.forEach(function (r, i) {
      var y = sStart(r[1]);
      evYears.forEach(function (ey) { if (ey < y && !years[ey] && !done[ey]) html += evRow(ey); });
      var po = null, sp = r[9];   /* box-filled seasons with playoffs: 6 regular-season values, then 6 playoff values */
      if (sp) { po = r.slice(0, 3).concat(sp.slice(6)); r = r.slice(0, 3).concat(sp.slice(0, 6)); }
      var box = num(r[5]), cur = y === last && r[0] !== 'FIBA_NT';
      html += '<tr class="' + [box ? '' : 'oth', cur ? 'cur' : ''].join(' ').trim() + '"><td class="sea">' + esc(sLab(r[1])) + '</td><td><span class="lgt ' + esc(r[0]) + '">' + esc(lgName(r[0])) + '</span></td><td>' + teamCell(r[0], r[2]) + '</td>' +
        '<td class="n" data-k="gp">' + (num(r[3]) ? r[3] : D) + '</td><td class="n" data-k="mpg">' + (num(r[4]) ? T.fx(r[4], 1) : D) + '</td>' +
        '<td class="n" data-k="pts">' + (box ? T.fx(r[5], 1) : D) + '</td><td class="n" data-k="reb">' + (num(r[6]) ? T.fx(r[6], 1) : D) + '</td><td class="n" data-k="ast">' + (num(r[7]) ? T.fx(r[7], 1) : D) + '</td><td class="n" data-k="ts">' + (num(r[8]) ? T.fx(r[8], 1) : D) + '</td></tr>';
      if (po) html += '<tr class="po"><td></td><td></td><td>Playoffs</td>' + [['gp', 3, 0], ['mpg', 4, 1], ['pts', 5, 1], ['reb', 6, 1], ['ast', 7, 1], ['ts', 8, 1]].map(function (c) {
        var v = po[c[1]]; return '<td class="n" data-k="' + c[0] + '">' + (num(v) ? (c[2] ? T.fx(v, 1) : v) : D) + '</td>';
      }).join('') + '</tr>';
      var nx = s[i + 1]; if (!nx || sStart(nx[1]) !== y) html += evRow(y);
    });
    evYears.forEach(function (ey) { if (!done[ey]) html += evRow(ey); });
    var head = '<tr><th scope="col">Season</th><th scope="col">League</th><th scope="col">Team</th><th scope="col" class="n" data-tip="Games">GP</th><th scope="col" class="n" data-tip="Minutes a game">MPG</th><th scope="col" class="n" data-tip="Points a game">PTS</th><th scope="col" class="n" data-k="reb" data-tip="Rebounds a game">REB</th><th scope="col" class="n" data-k="ast" data-tip="Assists a game">AST</th><th scope="col" class="n" data-tip="True shooting %">TS%</th></tr>';
    return '<div class="tw"><table class="grid dense ctab"><thead>' + head + '</thead><tbody>' + html + '</tbody></table></div>';
  }

  /* ---------- rating timeline: one panel per league, shared date axis, each on its own scale ---------- */
  function panels(c) {
    var by = {}, order = [];
    c.forEach(function (r) { if (!SCALE[r[1]]) return; if (!by[r[1]]) { by[r[1]] = []; order.push(r[1]); } by[r[1]].push(r); });
    return order.sort(function (a, b) { return 'CGN'.indexOf(a) - 'CGN'.indexOf(b); }).map(function (k) {
      var pts = by[k], segs = [], cur = null;
      pts.forEach(function (r) { if (!cur || r[0] - cur[cur.length - 1][0] > 75) { cur = []; segs.push(cur); } cur.push(r); });
      return { k: k, pts: pts, segs: segs };
    });
  }
  function chart(c, w) {
    var P = panels(c); if (!P.length) return '';
    var narrow = w < 560, ml = narrow ? 34 : 44, mr = narrow ? 44 : 58, ph = narrow ? 78 : 92, top = 18, gap = 16, axis = 22;
    var x0 = c[0][0], x1 = c[c.length - 1][0]; if (x1 - x0 < 240) { x0 -= 120; x1 += 120; }
    var pad = (x1 - x0) * 0.015, X = function (d) { return ml + (d - x0 + pad) / (x1 - x0 + 2 * pad) * (w - ml - mr); };
    var H = P.length * (top + ph) + (P.length - 1) * gap + axis, s = '', y = 0;
    var desc = P.map(function (p) { var l = p.pts[p.pts.length - 1]; return lgName(p.k) + ' (' + SCALE[p.k] + ') last ' + T.sg(l[2], 1); }).join('; ');
    s += '<svg class="tl" viewBox="0 0 ' + w + ' ' + H + '" width="' + w + '" height="' + H + '" role="img" aria-label="' + esc('Rating by league, each on its own scale: ' + desc) + '">';
    /* year ticks (season boundaries would crowd; Jan 1 marks read cleanly) */
    var ya = new Date(Date.UTC(2010, 0, 1) + x0 * 864e5).getUTCFullYear() + 1, yb = new Date(Date.UTC(2010, 0, 1) + x1 * 864e5).getUTCFullYear(), step = (yb - ya) > (narrow ? 5 : 10) ? 2 : 1, ticks = [];
    for (var yr = ya; yr <= yb; yr += step) ticks.push([Math.round((Date.UTC(yr, 0, 1) - Date.UTC(2010, 0, 1)) / 864e5), yr]);
    P.forEach(function (p) {
      var py = y + top, lo = Infinity, hi = -Infinity;
      p.pts.forEach(function (r) { var se = num(r[3]) ? r[3] : 0; lo = Math.min(lo, r[2] - se); hi = Math.max(hi, r[2] + se); });
      if (hi - lo < 4) { var m = (hi + lo) / 2; lo = m - 2; hi = m + 2; }
      var span = hi - lo; lo -= span * 0.08; hi += span * 0.08;
      var Y = function (v) { return py + (1 - (v - lo) / (hi - lo)) * ph; }, col = COL[p.k];
      s += '<text class="pn" x="' + ml + '" y="' + (y + 11) + '" style="fill:' + col + '">' + esc(lgName(p.k)) + ' <tspan class="ps">· ' + esc(SCALE[p.k]) + '</tspan></text>';
      s += '<rect x="' + ml + '" y="' + py + '" width="' + (w - ml - mr) + '" height="' + ph + '" fill="var(--pn)" stroke="var(--ln)"/>';
      ticks.forEach(function (t) { var tx = X(t[0]); if (tx > ml && tx < w - mr) s += '<line x1="' + tx.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y1="' + py + '" y2="' + (py + ph) + '" stroke="var(--ln)"/>'; });
      /* the league's band: where he played in it */
      p.segs.forEach(function (sg) { var a = X(sg[0][0]) - 2, b = X(sg[sg.length - 1][0]) + 2; s += '<rect x="' + a.toFixed(1) + '" y="' + py + '" width="' + Math.max(4, b - a).toFixed(1) + '" height="' + ph + '" fill="' + col + '" fill-opacity=".07"/>'; });
      UI.ticks(lo, hi, 3).forEach(function (v) { if (v <= lo || v >= hi) return; s += '<text x="' + (ml - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + T.sg(v, 0) + '</text>'; });
      if (lo < 0 && hi > 0) s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--mu)" stroke-dasharray="2 3" stroke-opacity=".7"/>';
      p.segs.forEach(function (sg) {
        if (sg.length === 1) { var r0 = sg[0]; s += '<circle cx="' + X(r0[0]).toFixed(1) + '" cy="' + Y(r0[2]).toFixed(1) + '" r="2.6" fill="' + col + '"/>'; return; }
        var band = sg.map(function (r) { return X(r[0]).toFixed(1) + ',' + Y(r[2] + (num(r[3]) ? r[3] : 0)).toFixed(1); }).concat(sg.slice().reverse().map(function (r) { return X(r[0]).toFixed(1) + ',' + Y(r[2] - (num(r[3]) ? r[3] : 0)).toFixed(1); }));
        s += '<polygon points="' + band.join(' ') + '" fill="' + col + '" fill-opacity=".16"/>';
        s += '<polyline points="' + sg.map(function (r) { return X(r[0]).toFixed(1) + ',' + Y(r[2]).toFixed(1); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linejoin="round"/>';
      });
      var L = p.pts[p.pts.length - 1];
      s += '<circle cx="' + X(L[0]).toFixed(1) + '" cy="' + Y(L[2]).toFixed(1) + '" r="3.4" fill="' + col + '"/><text class="end" x="' + (X(L[0]) + 7).toFixed(1) + '" y="' + (Y(L[2]) + 4).toFixed(1) + '" style="fill:' + col + '">' + T.sg(L[2], 1) + '</text>';
      p.pts.forEach(function (r) {
        var tip = '<b>' + esc(lgName(p.k)) + '</b> · ' + esc(dayLab(r[0])) + '<br>' + T.sg(r[2], 1) + (num(r[3]) ? ' ± ' + T.fx(r[3], 1) : '') + ' <span class="mu">(' + esc(SCALE[p.k]) + ')</span>' + (num(r[4]) ? '<br>offense ' + T.sg(r[4], 1) + ' · defense ' + T.sg(r[5], 1) : '');
        s += '<circle class="hit" cx="' + X(r[0]).toFixed(1) + '" cy="' + Y(r[2]).toFixed(1) + '" r="5" data-tip="' + esc(tip) + '"/>';
      });
      y = py + ph + gap;
    });
    var ay = H - axis + 14;
    ticks.forEach(function (t) { var tx = X(t[0]); if (tx > ml + 8 && tx < w - mr - 8) s += '<text x="' + tx.toFixed(1) + '" y="' + ay + '" text-anchor="middle">' + t[1] + '</text>'; });
    return s + '</svg>';
  }
  function chartHead(c) {
    var P = panels(c), L = P.map(function (p) { return p.k; });
    if (L.length === 1) return 'Rated in ' + (L[0] === 'N' ? 'the NBA' : L[0] === 'G' ? 'the G League' : 'college') + ' only; the band is the uncertainty.';
    return 'Rated in ' + UI.list(L.map(function (k) { return k === 'N' ? 'the NBA' : k === 'G' ? 'the G League' : 'college'; })) + '; each panel is on its own scale.';
  }

  /* ---------- rating curve with a one-sd band (stats/band/cNN.js, NN = pid % 32, callback HS_BAND) ---------- */
  var BANDR = {}, BANDM = null, BANDL = {}, BAND = {};
  window.HS_BAND = function (k, obj) { if (obj.meta) BANDM = obj.meta; Object.keys(obj.p || {}).forEach(function (id) { BANDR[id] = obj.p[id]; }); };
  function bandSeries(sr, step) {
    var t = [], v = [], s = [], g = [], a = 0, b = 0, k = 0, i;
    sr.R.forEach(function (r) { for (i = 0; i < r[1]; i++) t.push(r[0] + i * step); });
    for (i = 0; i < t.length; i++) { a += sr.v[i]; b += sr.s[i]; if (k + 1 < sr.g.length && sr.g[k + 1][0] <= i) k++; v.push(a / 100); s.push(b / 100); g.push(sr.g[k][1]); }
    return { t: t, v: v, s: s, g: g };
  }
  /* -> {t, v, s, g, d (the daily series since opening night, or null)}: weekly points before opening night, daily after */
  function bandDecode(r) {
    var w = bandSeries(r.w, 7), d = r.d ? bandSeries(r.d, 1) : null, o = { t: [], v: [], s: [], g: [], d: d }, i;
    function push(x, j) { o.t.push(x.t[j]); o.v.push(x.v[j]); o.s.push(x.s[j]); o.g.push(x.g[j]); }
    for (i = 0; i < w.t.length; i++) if (!d || w.t[i] < d.t[0]) push(w, i);
    if (d) for (i = 0; i < d.t.length; i++) push(d, i);
    return o.t.length ? o : null;
  }
  function band(id) {
    id = parseInt(id, 10); if (isNaN(id) || !/^\d+$/.test(String(id))) return Promise.resolve(null);
    if (BAND[id] !== undefined) return Promise.resolve(BAND[id]);
    var f = 'stats/band/c' + ('0' + id % 32).slice(-2) + '.js';
    return (BANDL[f] || (BANDL[f] = T.src(f, T.rev ? T.rev() : '').then(function () { return true; }, function () { delete BANDL[f]; return false; }))).then(function (ok) {
      if (!ok) return null;
      try { return (BAND[id] = BANDR[id] ? bandDecode(BANDR[id]) : null); } catch (e) { return (BAND[id] = null); }
    });
  }
  function bandFirst(ids) {   /* the first of a person's NBA / G League ids that has a curve */
    return ids.reduce(function (pr, id) { return pr.then(function (b) { return b || band(id); }); }, Promise.resolve(null));
  }
  function monYr(d) { var x = new Date(Date.UTC(2010, 0, 1) + d * 864e5); return MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function dayShort(d) { var x = new Date(Date.UTC(2010, 0, 1) + d * 864e5); return x.getUTCDate() + ' ' + MON[x.getUTCMonth()]; }
  function dnum(y, m) { return Math.round((Date.UTC(y, m, 1) - Date.UTC(2010, 0, 1)) / 864e5); }
  var GAP = 21;   /* days without a row = out of season (or away from both leagues): the ribbon stops, the line carries faintly */
  function bandChart(b, w) {
    var n = b.t.length, narrow = w < 560, ml = narrow ? 34 : 44, mr = narrow ? 44 : 58, ph = narrow ? 170 : 230, top = 8, axis = 22, H = top + ph + axis, col = 'var(--am)';
    var x0 = b.t[0], x1 = b.t[n - 1]; if (x1 - x0 < 120) { x0 -= 60; x1 += 60; }
    var pad = (x1 - x0) * 0.012, X = function (d) { return ml + (d - x0 + pad) / (x1 - x0 + 2 * pad) * (w - ml - mr); };
    var lo = Infinity, hi = -Infinity, i;
    for (i = 0; i < n; i++) { lo = Math.min(lo, b.v[i] - b.s[i]); hi = Math.max(hi, b.v[i] + b.s[i]); }
    if (hi - lo < 4) { var mid = (hi + lo) / 2; lo = mid - 2; hi = mid + 2; }
    var span = hi - lo; lo -= span * 0.06; hi += span * 0.06;
    var Y = function (v) { return top + (1 - (v - lo) / (hi - lo)) * ph; }, P = function (d, v) { return X(d).toFixed(1) + ',' + Y(v).toFixed(1); };
    var L = n - 1, s = '<svg class="tl" viewBox="0 0 ' + w + ' ' + H + '" width="' + w + '" height="' + H + '" role="img" aria-label="' +
      esc('Rating curve from ' + monYr(b.t[0]) + ' to ' + dayLab(b.t[L]) + ': last ' + T.sg(b.v[L], 1) + ', one-sd range ' + T.sg(b.v[L] - b.s[L], 1) + ' to ' + T.sg(b.v[L] + b.s[L], 1)) + '">';
    s += '<rect x="' + ml + '" y="' + top + '" width="' + (w - ml - mr) + '" height="' + ph + '" fill="var(--pn)" stroke="var(--ln)"/>';
    /* season boundaries (1 Jul) as hairlines, seasons labelled between them */
    var y0 = new Date(Date.UTC(2010, 0, 1) + x0 * 864e5).getUTCFullYear() - 1, y1 = new Date(Date.UTC(2010, 0, 1) + x1 * 864e5).getUTCFullYear() + 1, yr, lastLab = -1e9;
    for (yr = y0; yr <= y1; yr++) {
      var bx = X(dnum(yr, 6)), nx = X(dnum(yr + 1, 6));
      if (bx > ml + 1 && bx < w - mr - 1) s += '<line x1="' + bx.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y1="' + top + '" y2="' + (top + ph + 4) + '" stroke="var(--ln2)"/>';
      var a = Math.max(bx, ml), z = Math.min(nx, w - mr), cx = (a + z) / 2;
      if (z - a >= 30 && cx - lastLab >= (narrow ? 44 : 52)) { s += '<text x="' + cx.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + (z - a >= 58 ? yr + '-' : '’' + ('0' + yr % 100).slice(-2) + '-') + ('0' + (yr + 1) % 100).slice(-2) + '</text>'; lastLab = cx; }
    }
    UI.ticks(lo, hi, narrow ? 3 : 4).forEach(function (v) { if (v <= lo || v >= hi) return; s += '<text x="' + (ml - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + T.sg(v, 0) + '</text>' + (v !== 0 ? '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--ln)" stroke-opacity=".6"/>' : ''); });
    if (lo < 0 && hi > 0) s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--mu)" stroke-dasharray="2 3" stroke-opacity=".7"/>';
    /* ribbon: one filled path per unbroken stretch */
    var runs = [], cur = null;
    for (i = 0; i < n; i++) { if (!cur || b.t[i] - b.t[i - 1] > GAP) { cur = []; runs.push(cur); } cur.push(i); }
    runs.forEach(function (r) {
      if (r.length < 2) { var j = r[0]; s += '<line x1="' + X(b.t[j]).toFixed(1) + '" x2="' + X(b.t[j]).toFixed(1) + '" y1="' + Y(b.v[j] + b.s[j]).toFixed(1) + '" y2="' + Y(b.v[j] - b.s[j]).toFixed(1) + '" stroke="' + col + '" stroke-opacity=".4" stroke-width="2"/>'; return; }
      s += '<polygon points="' + r.map(function (j) { return P(b.t[j], b.v[j] + b.s[j]); }).concat(r.slice().reverse().map(function (j) { return P(b.t[j], b.v[j] - b.s[j]); })).join(' ') + '" fill="' + col + '" fill-opacity=".2"/>';
    });
    /* line: solid in the NBA, dashed in the G League, faint across a gap; a step takes the style of the point it arrives at */
    var seg = null, kind = null, parts = [];
    for (i = 1; i < n; i++) {
      var kd = b.t[i] - b.t[i - 1] > GAP ? 'gap' : b.g[i] ? 'gl' : 'nba';
      if (kd !== kind) { seg = [i - 1]; kind = kd; parts.push([kd, seg]); }
      seg.push(i);
    }
    parts.forEach(function (q) {
      s += '<polyline points="' + q[1].map(function (j) { return P(b.t[j], b.v[j]); }).join(' ') + '" fill="none" stroke="' + col + '" stroke-linejoin="round" ' +
        (q[0] === 'gap' ? 'stroke-width="1" stroke-opacity=".4" stroke-dasharray="1 3"' : q[0] === 'gl' ? 'stroke-width="1.6" stroke-dasharray="5 3"' : 'stroke-width="1.7"') + '/>';
    });
    s += '<circle cx="' + X(b.t[L]).toFixed(1) + '" cy="' + Y(b.v[L]).toFixed(1) + '" r="3.4" fill="' + col + '"/><text class="end" x="' + (X(b.t[L]) + 7).toFixed(1) + '" y="' + (Y(b.v[L]) + 4).toFixed(1) + '" style="fill:var(--amt)">' + T.sg(b.v[L], 1) + '</text>';
    /* hover strips: one per point, edge to edge */
    for (i = 0; i < n; i++) {
      var xa = i ? (X(b.t[i - 1]) + X(b.t[i])) / 2 : ml, xb = i < L ? (X(b.t[i]) + X(b.t[i + 1])) / 2 : w - mr;
      if (i && b.t[i] - b.t[i - 1] > GAP) xa = X(b.t[i]) - 3; if (i < L && b.t[i + 1] - b.t[i] > GAP) xb = X(b.t[i]) + 3;
      var tip = '<b>' + esc(dayLab(b.t[i])) + '</b> · ' + (b.g[i] ? 'G League' : 'NBA') + '<br>' + T.sg(b.v[i], 1) + ' per 100<br><span class="mu">68% range</span> ' + T.sg(b.v[i] - b.s[i], 1) + ' to ' + T.sg(b.v[i] + b.s[i], 1);
      s += '<rect class="hs" x="' + xa.toFixed(1) + '" y="' + top + '" width="' + Math.max(1, xb - xa).toFixed(1) + '" height="' + ph + '" data-tip="' + esc(tip) + '"/>';
    }
    return s + '</svg>';
  }
  function bandHead(b) {
    var gl = b.g.indexOf(1) >= 0, nb = b.g.indexOf(0) >= 0;
    return 'Tracked since ' + monYr(b.t[0]) + (gl && nb ? ' through the NBA and the G League, on one NBA scale.' : gl ? ' in the G League, on the NBA scale.' : ' in the NBA.');
  }
  function bandNow(b, meta) {
    var L = b.t.length - 1, v = b.v[L], sd = b.s[L], live = meta && meta.asof && dayIso(b.t[L]) === meta.asof;
    var s = (live ? 'Today' : 'Last tracked ' + dayLab(b.t[L])) + ' <b>' + T.sg(v, 1) + '</b>, 68% range ' + T.sg(v - sd, 1) + ' to ' + T.sg(v + sd, 1) + ' (band <b>±' + T.fx(sd, 2) + '</b>).';
    if (live && b.d && b.d.t.length > 1) {
      var s0 = b.d.s[0], df = sd - s0, first = meta.open && dayIso(b.d.t[0]) === meta.open, since = first ? 'opening night' : dayShort(b.d.t[0]) + ', the first tracked day this season';
      s += ' ' + (Math.abs(df) < 0.005 ? 'The band is as wide as it was on ' + since + '.' : 'The band has ' + (df < 0 ? 'narrowed' : 'widened') + ' by ' + T.fx(Math.abs(df), 2) + ' since ' + since + ' (±' + T.fx(s0, 2) + ').');
    }
    return s;
  }
  function bandSection(b) {
    var gl = b.g.indexOf(1) >= 0;
    return UI.section({ label: 'Rating curve <i>· with a one-sd band</i>', meta: UI.asof(BANDM && BANDM.asof, 'curve as of '), head: bandHead(b),
      body: '<div class="tlw" id="carband"></div>' + (gl ? '<div class="bkey">' + UI.legend([['NBA', 'var(--am)'], ['G League', 'var(--am)', 'dash']]) + '</div>' : '') +
        '<p class="note cnote">Curve model’s smoothed net rating per 100 with a one-standard-deviation band; the site’s headline rating combines more than one estimate and can differ slightly.</p>' +
        '<p class="bnow">' + bandNow(b, BANDM) + '</p>' });
  }

  /* T.careerTab(el, {id, hpid, stops}) */
  T.careerTab = function (el, o) {
    var h = o.hpid || T.hpid(o.id);
    if (!h) { el.innerHTML = UI.section({ label: 'Career', head: 'No career record for this player yet.', body: UI.empty('', 'Career rows come from the identity build; this player is not in it yet.') }); return; }
    el.innerHTML = '<div class="carx">' + UI.skel(220) + '</div>';
    Promise.all([T.career(h), T.statsGL ? T.statsGL().catch(function () { return null; }) : null]).then(function (r) {
      if (!el.isConnected) return;
      var res = r[0], p = res && res.p, meta = (res && res.meta) || {};
      if (!p) { el.innerHTML = '<div class="carx">' + UI.section({ label: 'Career', head: 'No career record for this player yet.', body: UI.empty('', 'This player is not in the career file.') }) + '</div>'; return; }
      var ids = (/^\d+$/.test(String(o.id || '')) ? [String(o.id)] : []).concat((p.nba || []).map(String)).filter(function (x, i, a) { return a.indexOf(x) === i; });
      return bandFirst(ids).catch(function () { return null; }).then(function (bd) {
      if (!el.isConnected) return;
      var s = p.s || [], c = p.c || [];
      var html = UI.section({ label: 'Career <i>· by season</i>', meta: UI.asof((meta.built || '').slice(0, 10) || T.meta.asof, 'built '), head: countLine(s),
        body: s.length ? table(p) + '<p class="note cnote">College, G League and NBA rows have per-game numbers; other leagues have them where box files cover the season, and otherwise games and minutes. Where such a league season had playoffs, its line is the regular season and the playoffs sit under it. Draft and G League moves sit under their season.</p>' : UI.empty('', 'No seasons on record.') });
      if (bd) html += bandSection(bd);
      if (c.length) html += UI.section({ label: 'Rating by league <i>· each on its own scale</i>', meta: UI.asof(meta.curve_asof, 'curve as of '), head: chartHead(c),
        body: '<div class="tlw" id="cartl"></div><p class="note cnote">Points per 100 possessions against an average player in that league. The scales differ, so a college number and an NBA number are not comparable. Shaded band = uncertainty.</p>' });
      el.innerHTML = '<div class="carx">' + html + '</div>';
      var box = el.querySelector('#cartl');
      if (box) { var stop = UI.mount(box, function (w) { return chart(c, w); }); if (o.stops) o.stops.push(stop); }
      var bbox = el.querySelector('#carband');
      if (bbox) { var bstop = UI.mount(bbox, function (w) { return bandChart(bd, w); }); if (o.stops) o.stops.push(bstop); }
      });
    }, function (e) { if (el.isConnected) el.innerHTML = UI.empty('Career data failed to load', esc(e && e.message || '')); });
  };
  T.careerChart = chart;
  T.careerBand = band;      /* T.careerBand(pid) -> Promise of the decoded curve or null */   /* for the #/kit gallery */
})();
