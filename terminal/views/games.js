/* GAMES — scoreboard by date (#/games[/YYYY-MM-DD]). Finals from stats/ (box, line score, flow); upcoming games carry
   the model's own pick (made before tip-off and kept as made, never graded). Dates past the Desk's slate use the season
   simulation's per-game numbers (stats/odds.js `sched`). #/games/DAL jumps to that team's next game.
   Round 2: M1 title "Games" + date subtitle, M2 light date rail (UI.rail), M3 plain words, G2 no tile rows,
   G7 faces, G8 bigger logos, G9/G10 Vegas notation and the Odds toggle. */
(function () {
  'use strict';
  var D = T.DASH;

  var css = document.getElementById('css-games') || document.head.appendChild(document.createElement('style'));
  css.id = 'css-games';
  css.textContent = [
    '.v-games .drail { margin: 2px 0 26px; }',
    /* card grid */
    '.v-games .gg { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 390px), 1fr)); gap: 14px; }',
    '.v-games .gg.one { grid-template-columns: minmax(0, 640px); }',
    '.v-games .gcd { --tca: var(--ln2); --tch: var(--ln2); background: var(--pn); border: 1px solid var(--ln); border-radius: 3px; padding: 12px 15px 12px; cursor: pointer; min-width: 0; display: flex; flex-direction: column; position: relative; overflow: hidden; container-type: inline-size; }',
    '.v-games .gcd::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, var(--tca) 0 50%, var(--tch) 50% 100%); opacity: .85; }',
    '.v-games .gcd:hover { border-color: var(--ln2); background: var(--pn2); }',
    '.v-games .gch { display: flex; align-items: center; gap: 8px; font: 600 9.5px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin-bottom: 8px; min-height: 17px; }',
    '.v-games .gch .r { margin-left: auto; display: flex; gap: 6px; align-items: center; }',
    '.v-games .gch .ft { color: var(--tx2); } .v-games .gch a.ft:hover { color: var(--am); }',
    '.v-games .tr { display: grid; align-items: center; gap: 0 8px; padding: 4px 0; }',
    '.v-games .tr .tn { display: flex; align-items: center; gap: 9px; min-width: 0; color: inherit; }',
    '.v-games .tr .tn img.lg { flex: none; }',
    '.v-games .tr .tn b { font: 650 13px/1 var(--mono); color: var(--tx); letter-spacing: .02em; }',
    '.v-games .tr .tn span { font: 500 13px/1 var(--sans); color: var(--tx2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-games .tr .tn small { font: 10.5px/1 var(--mono); color: var(--mu); white-space: nowrap; flex: none; }',
    '.v-games .tr .q { font: 11px var(--mono); color: var(--mu); text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-games .tr .q.hq { color: var(--tx2); }',
    '.v-games .tr .sc { font: 600 22px/1 var(--mono); text-align: right; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }',
    '.v-games .tr.lo .sc, .v-games .tr.lo .tn b { color: var(--mu); }',
    '.v-games .tr.hd { padding: 0 0 1px; }',
    '.v-games .tr.hd .q { font-size: 9px; color: var(--mu); letter-spacing: .08em; }',
    '.v-games .tr .wp { font: 600 22px/1 var(--mono); text-align: right; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }',
    '.v-games .tr .wp small { font-size: 10px; margin-left: 1px; color: var(--mu); }',
    '.v-games .tr.lo .wp { color: var(--mu); }',
    '.v-games .fl { display: block; width: 100%; height: 30px; margin: 9px 0 3px; }',
    '.v-games .pf { margin-top: 8px; display: grid; gap: 6px; }',
    '.v-games .pf > div { display: flex; gap: 9px; align-items: center; white-space: nowrap; overflow: hidden; min-width: 0; }',
    '.v-games .pf a.pl, .v-games .pf span.pl { color: var(--tx); font-weight: 550; font-size: 12.5px; flex: none; }',
    '.v-games .pf .s { font: 11px var(--mono); color: var(--mu); overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.v-games .pf .s b { color: var(--tx2); font-weight: 600; }',
    '.v-games .lk { margin-top: auto; padding-top: 10px; }',
    '.v-games .lk > div { border-top: 1px solid var(--ln); padding-top: 8px; font: 10.5px var(--mono); color: var(--mu); display: flex; gap: 6px 10px; flex-wrap: wrap; align-items: center; }',
    '.v-games .lk .lab { font-size: 9px; }',
    '.v-games .lk .vg { font-size: 12px; color: var(--tx); }',
    '.v-games .nt { font: 10.5px/1.5 var(--mono); color: var(--mu); margin-top: 7px; display: flex; flex-wrap: wrap; gap: 2px 12px; }',
    '.v-games .nt .am { color: var(--am); }',
    '.v-games .wpb { display: flex; height: 5px; gap: 2px; margin: 9px 0 1px; }',
    '.v-games .wpb i { display: block; border-radius: 1px; }',
    '.v-games .tpt td .fc { margin-right: 8px; }',
    '.v-games .tpt td .pnm { display: inline-flex; align-items: center; }',
    '.v-games .tpt td .opp { display: inline-flex; align-items: center; gap: 6px; font: 11px var(--mono); color: var(--mu); }',
    '.v-games .tpt td .opp .lg { width: 16px; height: 16px; }',
    '.v-games .more { margin-top: 12px; font: 11px var(--mono); color: var(--mu); }',
    '.v-games .lk .vg { white-space: normal; } .v-games .gcd .vgt { display: none; }',
    '@container (max-width: 380px) { .v-games .tr .tn span { display: none; } }',
    '@media (max-width: 480px) { .v-games .tpt th:last-child { white-space: normal; } .v-games .tpt td .fc { width: 22px !important; height: 22px !important; margin-right: 6px; } .v-games .tpt td .fc .ini { font-size: 9px !important; } }',
    '@media (max-width: 760px) { .v-games .gg, .v-games .gg.one { grid-template-columns: minmax(0, 1fr); } .v-games .gcd { padding: 11px 12px; } .v-games .tpt :is(th, td):is(:nth-child(2), :nth-child(3), :nth-child(7), :nth-child(8), :nth-child(9), :nth-child(10)) { display: none; } }'
  ].join('\n');

  /* ---------- helpers ---------- */
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function longDay(d) { var x = new Date(d + 'T12:00:00Z'); return WD[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MO[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); }
  function city(tri) { var t = T.TM[tri]; return tri === 'LAC' ? 'LA Clippers' : tri === 'LAL' ? 'LA Lakers' : t && t.city ? t.city : tri; }
  function nick(tri) { var t = T.TM[tri]; return t && t.name ? t.name : tri; }
  function short(n) { var p = String(n || '').split(' '); return p.length > 1 ? p[0].charAt(0) + '. ' + p.slice(1).join(' ') : n; }
  function words(n) { return ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen'][n] || String(n); }
  function wk(d) { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d + 'T12:00:00Z').getUTCDay()]; }
  function addDays(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function col(tri) { return T.TM[tri] && T.color ? T.color(tri) : 'var(--ln2)'; }
  function gs(r) { /* simplified game score from a box row (no offensive-rebound or foul split) */
    return r.pts + 0.4 * r.fgm - 0.7 * r.fga - 0.4 * (r.fta - r.ftm) + 0.5 * r.reb + r.stl + 0.7 * r.ast + 0.7 * r.blk - r.tov;
  }
  /* the model's pick made before tip-off for a (date, home, away), if any */
  function lockOf(date, home, away) {
    var H = T.H; if (!H._lk) { H._lk = {}; (H.games || []).forEach(function (g) { H._lk[g.date + g.home + g.away] = g; }); }
    return H._lk[date + home + away] || null;
  }
  function pickTag(kind) {
    if (kind === 'lock') return '<span class="tag am" data-tip="Our pick, made before tip-off and kept as made">Our pick</span>';
    if (kind === 'sim') return '<span class="tag" data-tip="From the season simulation on today\'s ratings; the full pick is made closer to tip-off">Projection</span>';
    return '<span class="tag" data-tip="From today\'s ratings; it updates until the pick is made before tip-off">Early</span>';
  }
  /* days since each team's previous game (finals plus the slate), for back-to-back notes */
  function restMap() {
    var H = T.H, key = H.meta.built || '', R = H._rest2;
    if (R && R.key === key) return R.map;
    var ev = {}, map = {};
    function add(tri, d) { (ev[tri] = ev[tri] || {})[d] = 1; }
    (H.finals || []).forEach(function (f) { add(f[1], f[0]); add(f[2], f[0]); });
    T.slate().forEach(function (x) { add(x.g.home, x.g.date); add(x.g.away, x.g.date); });
    function gap(tri, d) {
      var prev = null; Object.keys(ev[tri] || {}).forEach(function (k) { if (k < d && (prev == null || k > prev)) prev = k; });
      return prev == null ? null : Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(prev + 'T12:00:00Z')) / 864e5);
    }
    T.slate().forEach(function (x) { map[x.g.id] = { h: gap(x.g.home, x.g.date), a: gap(x.g.away, x.g.date) }; });
    H._rest2 = { key: key, map: map };
    return map;
  }
  /* availability + rest notes for an upcoming game: their own row on the card (never on the line row) */
  function notesFor(g) {
    var note = [], mv = (T.H.moves || {})[g.id], rs = restMap()[g.id] || {};
    [[g.away, rs.a], [g.home, rs.h]].forEach(function (x) { if (x[1] === 1) note.push('<span class="am" data-tip="' + x[0] + ' also played the day before">' + x[0] + ' back-to-back</span>'); });
    if (mv && mv.players && mv.players.length) {
      var list = mv.players.map(function (p) { return { p: p, sw: Math.abs(p.play[0] - p.sit[0]) }; }).filter(function (x) { return x.sw >= 0.3; }).sort(function (a, b) { return b.sw - a.sw; }).slice(0, 2);
      list.forEach(function (x) { var p = x.p; note.push('<span data-tip="' + T.esc(p.name) + ' (' + T.esc(p.tri) + ') plays ' + T.pct(p.pi) + '; the line moves ' + x.sw.toFixed(1) + ' pts between out and in">' + T.esc(short(p.name)) + ' ' + T.pct(p.pi) + ' to play <b style="color:var(--tx2)">±' + x.sw.toFixed(1) + '</b></span>'); });
    }
    if (g.rr && g.rr.length) note.push('<span data-tip="Players who may rest; no injury report covers this game yet: ' + T.esc(g.rr.map(function (r) { return r[0] + ' ' + r[1] + '%'; }).join(', ')) + '">may rest: ' + T.esc(g.rr.map(function (r) { return short(r[0]); }).slice(0, 2).join(', ')) + '</span>');
    return note.length ? '<div class="nt">' + note.join('') + '</div>' : '';
  }
  /* team record after a given game (from the stats team log), else the current record */
  function recAfter(L, tri, gid) {
    var t = L && L.teams && L.teams[tri]; if (!t || !t.log) return '';
    var w = 0, l = 0;
    for (var i = 0; i < t.log.length; i++) { var r = t.log[i]; if (r[4] > r[5]) w++; else l++; if (r[0] === gid) return w + '–' + l; }
    return '';
  }
  function recNow(tri) { var t = T.TM[tri]; return t && t.w != null ? t.w + '–' + t.l : ''; }

  /* game-flow sparkline: home margin over time, home above (amber), away below (sky) */
  function flowSpark(flow) {
    if (!flow || flow.length < 2) return '';
    var W = 300, Hh = 30, end = flow[flow.length - 1][0] || 2880, mx = 10;
    flow.forEach(function (f) { mx = Math.max(mx, Math.abs(f[1])); });
    var X = function (t) { return (t / end * W).toFixed(1); }, Y = function (m) { return (Hh / 2 - m / mx * (Hh / 2 - 1)).toFixed(1); };
    var pos = 'M0 ' + Y(0), neg = 'M0 ' + Y(0), prev = 0;
    flow.forEach(function (f) { var x = X(f[0]); pos += 'L' + x + ' ' + Y(Math.max(prev, 0)) + 'L' + x + ' ' + Y(Math.max(f[1], 0)); neg += 'L' + x + ' ' + Y(Math.min(prev, 0)) + 'L' + x + ' ' + Y(Math.min(f[1], 0)); prev = f[1]; });
    pos += 'L' + W + ' ' + Y(Math.max(prev, 0)) + 'L' + W + ' ' + Y(0) + 'Z'; neg += 'L' + W + ' ' + Y(Math.min(prev, 0)) + 'L' + W + ' ' + Y(0) + 'Z';
    var q = '';
    for (var t = 720; t < end; t += t < 2880 ? 720 : 300) q += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="0" y2="' + Hh + '" stroke="var(--ln2)" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    return '<svg class="fl" viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none" role="img" aria-label="Game flow: home margin over time">' + q +
      '<line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--ln2)" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
      '<path d="' + pos + '" fill="var(--am)" fill-opacity=".55"/><path d="' + neg + '" fill="var(--sky)" fill-opacity=".55"/></svg>';
  }
  function boxRows(G, tri, opp, gid) {
    return ((G && G.box && G.box[tri]) || []).map(function (b) {
      var r = { pid: b[0], name: b[1], starter: b[2], min: b[3], pts: b[4], reb: b[5], ast: b[6], stl: b[7], blk: b[8], tov: b[9], fgm: b[10], fga: b[11], tpm: b[12], tpa: b[13], ftm: b[14], fta: b[15], pm: b[16], tri: tri, opp: opp, gid: gid };
      r.gs = gs(r); return r;
    }).filter(function (r) { return r.min > 0; });
  }
  function statLine(r) {
    var s = ['<b>' + r.pts + '</b> pts'];
    if (r.reb >= 5) s.push('<b>' + r.reb + '</b> reb'); if (r.ast >= 5) s.push('<b>' + r.ast + '</b> ast');
    if (s.length < 3 && r.reb < 5) s.push(r.reb + ' reb'); if (s.length < 3 && r.ast < 5) s.push(r.ast + ' ast');
    return s.slice(0, 3).join(' · ');
  }
  function teamRow(tri, grid, cls, right, rec) {
    return '<div class="tr' + (cls ? ' ' + cls : '') + '" style="' + grid + '"><a class="tn" href="#/team/' + tri + '">' + UI.logo(tri, 28) + '<b>' + tri + '</b><span>' + T.esc(nick(tri)) + '</span><small>' + rec + '</small></a>' + right + '</div>';
  }

  /* ---------- cards ---------- */
  function finalCard(f, G, L) {
    var hw = f.hs > f.as, q = G && G.q && G.q[0] && G.q[0].length ? G.q : null, nq = q ? q[0].length : 0;
    var grid = 'grid-template-columns: minmax(0,1fr)' + (q ? ' repeat(' + nq + ', 22px)' : '') + ' 48px';
    function qh(i) { return i < 4 ? String(i + 1) : nq > 5 ? 'OT' + (i - 3) : 'OT'; }
    function qs(mine, theirs) { return mine ? mine.map(function (v, i) { return '<div class="q' + (v > theirs[i] ? ' hq' : '') + '">' + v + '</div>'; }).join('') : ''; }
    var ot = nq > 4 ? (nq === 5 ? ' · OT' : ' · ' + (nq - 4) + 'OT') : '';
    var lk = lockOf(f.date, f.home, f.away), s = '';
    var lab = f.away + ' ' + f.as + ' at ' + f.home + ' ' + f.hs + ', final' + (ot ? ' in overtime' : '') + ', box score';
    s += '<div class="gcd" style="--tca:' + col(f.away) + ';--tch:' + col(f.home) + '" data-href="#/game/' + f.gid + '"><div class="gch"><a class="ft" href="#/game/' + f.gid + '" aria-label="' + T.esc(lab) + '">Final' + ot + '</a></div>';
    if (q) s += '<div class="tr hd" style="' + grid + '"><div></div>' + q[0].map(function (_, i) { return '<div class="q">' + qh(i) + '</div>'; }).join('') + '<div class="q">T</div></div>';
    s += teamRow(f.away, grid, hw ? 'lo' : '', qs(q && q[1], q && q[0]) + '<div class="sc">' + f.as + '</div>', recAfter(L, f.away, f.gid) || (f.pend ? recNow(f.away) : ''));
    s += teamRow(f.home, grid, hw ? '' : 'lo', qs(q && q[0], q && q[1]) + '<div class="sc">' + f.hs + '</div>', recAfter(L, f.home, f.gid) || (f.pend ? recNow(f.home) : ''));
    if (G && G.flow) s += flowSpark(G.flow);
    if (G && G.box) {
      s += '<div class="pf">' + [f.away, f.home].map(function (tri) {
        var r = boxRows(G, tri, tri === f.home ? f.away : f.home, f.gid).sort(function (a, b) { return b.gs - a.gs; })[0];
        return r ? '<div>' + UI.face({ id: r.pid, n: r.name, t: tri }, 26, { round: true, logo: false }) + T.plink(r.pid, short(r.name)) + '<span class="s">' + statLine(r) + '</span></div>' : '';
      }).join('') + '</div>';
    } else s += '<div class="nt">' + (f.pend ? 'Box score pending.' : 'No box score on file for this game.') + '</div>';
    if (lk) s += '<div class="lk"><div><span class="lab" data-tip="Made before tip-off and kept as made; not graded here">Our pick before tip-off</span>' + T.vegas.html({ home: lk.home, away: lk.away, m: lk.m, p: lk.p, tot: lk.fx && lk.fx.tot }) + '</div></div>';
    return s + '</div>';
  }
  /* upcoming card. x = {gid, date, home, away, p (home win), m (home margin), tot, utc, kind: 'lock'|'open'|'sim', g (Desk game, optional)} */
  /* common = the kind most cards on that date share: stated once in the section meta, tagged only on the odd ones out (round 3) */
  function upCard(x, common) {
    var p = x.p, hf = p != null && p >= 0.5, grid = 'grid-template-columns: minmax(0,1fr) 64px';
    function wp(v) { return '<div class="wp">' + (v == null ? D : Math.round(v * 100) + '<small>%</small>') + '</div>'; }
    var when = T.tipET(x.utc) ? T.tipET(x.utc) + ' ET' : 'Time TBD';
    var lab = x.away + ' at ' + x.home + ', ' + (x.date === T.H.meta.today ? 'today' : wk(x.date)) + ' ' + when + ', preview';
    var s = '<div class="gcd" style="--tca:' + col(x.away) + ';--tch:' + col(x.home) + '" data-href="#/game/' + x.gid + '"><div class="gch"><a class="ft" href="#/game/' + x.gid + '" aria-label="' + T.esc(lab) + '">' + when + '</a><span>' + (x.date === T.H.meta.today ? 'today' : wk(x.date)) + '</span>' + (x.kind !== common ? '<span class="r">' + pickTag(x.kind) + '</span>' : '') + '</div>';
    s += teamRow(x.away, grid, p != null && hf ? 'lo' : '', wp(p == null ? null : 1 - p), recNow(x.away));
    s += teamRow(x.home, grid, p != null && !hf ? 'lo' : '', wp(p), recNow(x.home));
    if (p != null) s += '<div class="wpb" data-tip="Model win chance: ' + x.away + ' ' + T.pct(1 - p) + ' · ' + x.home + ' ' + T.pct(p) + '"><i style="flex:' + (1 - p).toFixed(3) + ';background:var(--sky)"></i><i style="flex:' + p.toFixed(3) + ';background:var(--am)"></i></div>';
    if (x.g) s += notesFor(x.g);
    s += '<div class="lk"><div><span class="lab">Line</span>' + T.vegas.html({ home: x.home, away: x.away, m: x.m, p: p, tot: x.tot }, { pct: false }) + (!T.vegas.on() && x.tot != null ? '<span class="mu">· total ' + x.tot.toFixed(1) + '</span>' : '') + '</div></div>';
    return s + '</div>';
  }

  function commonKind(xs) { var n = {}, best = null; xs.forEach(function (x) { n[x.kind] = (n[x.kind] || 0) + 1; if (!best || n[x.kind] > n[best]) best = x.kind; }); return best; }
  var KIND_NOTE = { lock: 'our picks, made before tip-off', open: 'early numbers · update until tip', sim: 'season simulation' };
  function upGrid(xs) { var c = commonKind(xs); return { mixed: xs.some(function (x) { return x.kind !== c; }), html: '<div class="gg' + (xs.length === 1 ? ' one' : '') + '">' + xs.map(function (x) { return upCard(x, c); }).join('') + '</div>', note: KIND_NOTE[c] || '' }; }

  /* ---------- data assembly ---------- */
  function finalsByDate(L) {
    var by = {};
    if (L && L.games) Object.keys(L.games).forEach(function (gid) { var r = L.games[gid]; (by[r[0]] = by[r[0]] || []).push({ gid: gid, date: r[0], home: r[1], away: r[2], hs: r[3], as: r[4] }); });
    /* the Desk can be a day ahead of the box-score export: its finals after L.meta.through join as score-only cards (round 4) */
    var has = L && L.games, thru = (has && L.meta && L.meta.through) || '';
    (T.H.finals || []).forEach(function (f) {
      if (has && f[0] <= thru) return;
      var gid = T.gidFor(f[0], f[1], f[2]); if (!gid || (has && L.games[gid])) return;
      (by[f[0]] = by[f[0]] || []).push({ gid: gid, date: f[0], home: f[1], away: f[2], hs: f[3], as: f[4], pend: !!has });
    });
    return by;
  }
  /* upcoming games by date: the Desk's slate first, then the season simulation's schedule for later dates */
  function upcomingByDate(O, fin) {
    var by = {}, seen = {};
    Object.keys(fin).forEach(function (d) { fin[d].forEach(function (f) { seen[f.gid] = 1; }); });   // a final is never upcoming, whichever file knows it
    T.slate().forEach(function (x) {
      var g = x.g; if (seen[g.id]) return; seen[g.id] = 1;
      (by[g.date] = by[g.date] || []).push({ gid: g.id, date: g.date, home: g.home, away: g.away, p: x.p, m: x.m, tot: g.fx && g.fx.tot, utc: g.utc, kind: x.locked ? 'lock' : 'open', g: g });
    });
    if (O && O.sched) Object.keys(O.sched).forEach(function (tri) {
      O.sched[tri].forEach(function (r) {
        if (r[3] !== 'H' || seen[r[0]] || (fin[r[1]] && fin[r[1]].some(function (f) { return f.gid === r[0]; }))) return;
        seen[r[0]] = 1;
        (by[r[1]] = by[r[1]] || []).push({ gid: r[0], date: r[1], home: tri, away: r[2], p: r[4], m: r[5], tot: r[6], utc: r[9], kind: 'sim' });
      });
    });
    Object.keys(by).forEach(function (d) { by[d].sort(function (a, b) { return (a.utc || '') < (b.utc || '') ? -1 : (a.utc || '') > (b.utc || '') ? 1 : a.gid < b.gid ? -1 : 1; }); });
    return by;
  }

  function railDays(dates, fin, up) {
    if (!dates.length) return [];
    var out = [], d = dates[0], last = dates[dates.length - 1], n = 0;
    while (d <= last && n++ < 400) {
      var nf = (fin[d] || []).length, nu = (up[d] || []).length;
      out.push({ d: d, href: '#/games/' + d, kind: nf ? 'final' : nu ? 'next' : 'none', tip: nf || nu ? T.day(d) + ': ' + (nf ? nf + ' final' + (nf === 1 ? '' : 's') : '') + (nf && nu ? ', ' : '') + (nu ? nu + ' to play' : '') : '' });
      d = addDays(d, 1);
    }
    return out;
  }

  /* ---------- headlines (one line, about 90 characters at most) ---------- */
  function fit(list) { for (var i = 0; i < list.length; i++) { var t = String(list[i]).replace(/<[^>]+>/g, ''); if (t.length <= 90) return list[i]; } return list[list.length - 1]; }
  function resultsHead(list) {
    var n = list.length, mg = function (f) { return Math.abs(f.hs - f.as); }, win = function (f) { return f.hs > f.as ? f.home : f.away; }, los = function (f) { return f.hs > f.as ? f.away : f.home; };
    var big = list.slice().sort(function (a, b) { return mg(b) - mg(a); })[0], close = list.slice().sort(function (a, b) { return mg(a) - mg(b); })[0];
    if (n === 1) return fit(['One final: <b>' + T.esc(city(win(big))) + '</b> beat ' + T.esc(city(los(big))) + ' by ' + mg(big) + '.', 'One final: <b>' + win(big) + '</b> by ' + mg(big) + '.']);
    if (mg(big) === mg(close)) return fit([words(n) + ' finals, ' + (n === 2 ? 'both' : 'each') + ' decided by ' + mg(big) + '; <b>' + T.esc(UI.list(list.map(function (f) { return city(win(f)); }))) + '</b> won.', words(n) + ' finals, ' + (n === 2 ? 'both' : 'each') + ' decided by ' + mg(big) + (mg(big) === 1 ? ' point.' : ' points.')]);
    return fit([
      words(n) + ' finals; <b>' + T.esc(city(win(big))) + '</b> won by ' + mg(big) + ', the widest margin, and ' + T.esc(city(win(close))) + ' edged ' + T.esc(city(los(close))) + ' by ' + mg(close) + '.',
      words(n) + ' finals; <b>' + T.esc(city(win(big))) + '</b> won by ' + mg(big) + ' and the closest ended ' + mg(close) + (mg(close) === 1 ? ' point' : ' points') + ' apart.',
      words(n) + ' finals; the widest margin was ' + mg(big) + ', the closest ' + mg(close) + '.'
    ]);
  }
  function slateHead(xs) {
    var ok = xs.filter(function (x) { return x.p != null; });
    if (!ok.length) return words(xs.length) + ' game' + (xs.length === 1 ? '' : 's') + ' scheduled; no model numbers yet.';
    var fav = function (x) { return x.p >= 0.5 ? x.home : x.away; }, pf = function (x) { return Math.max(x.p, 1 - x.p); };
    var srt = ok.slice().sort(function (a, b) { return pf(b) - pf(a); }), a = srt[0], z = srt[srt.length - 1];
    var n = words(xs.length) + ' game' + (xs.length === 1 ? '' : 's');
    if (ok.length === 1) return fit([n + ': the model has <b>' + T.esc(city(fav(a))) + '</b> at ' + T.pct(pf(a)) + ', ' + T.vegas.spread(a.home, a.away, a.m) + '.', n + ': <b>' + T.esc(city(fav(a))) + '</b> ' + T.pct(pf(a)) + '.']);
    return fit([
      n + '; the surest pick is <b>' + T.esc(city(fav(a))) + '</b> at ' + T.pct(pf(a)) + ', the tightest ' + T.esc(city(fav(z))) + ' at ' + T.pct(pf(z)) + '.',
      n + '; surest <b>' + fav(a) + '</b> ' + T.pct(pf(a)) + ', tightest ' + fav(z) + ' ' + T.pct(pf(z)) + '.'
    ]);
  }
  function topHead(best) {
    var parts = [best.pts + ' points']; if (best.reb >= 8) parts.push(best.reb + ' rebounds'); if (best.ast >= 6) parts.push(best.ast + ' assists');
    if (best.stl >= 4) parts.push(best.stl + ' steals'); if (best.blk >= 4) parts.push(best.blk + ' blocks');
    var who = '<b>' + T.esc(best.name) + '</b>', vs = (best.home ? ' against ' : ' at ') + T.esc(city(best.opp));
    return fit([who + ' had the night\'s best line: ' + UI.list(parts.slice(0, 3)) + vs + '.', who + ' had the night\'s best line: ' + UI.list(parts.slice(0, 3)) + '.', who + ' had the night\'s best game.']);
  }

  function topTable(rows) {
    var gsv = rows.map(function (r) { return r.gs; }).sort(function (a, b) { return a - b; }), q = function (p) { return gsv.length ? gsv[Math.min(gsv.length - 1, Math.floor(p * gsv.length))] : 0; };
    var dom = { domain: [q(0.6), gsv[gsv.length - 1] || 1], seq: true, max: 30 };
    return '<div class="tpt">' + UI.table({
      dense: true, sort: 'gs', limit: 10, rows: rows, href: function (r) { return T.phref(r.pid); },
      cols: [
        { k: 'name', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + UI.face({ id: r.pid, n: v, t: r.tri }, 28, { round: true, logo: false }) + T.plink(r.pid, v) + '</span>'; } },
        { k: 'gid', l: 'Game', nosort: 1, fmt: function (v, r) { return T.glink(v, '<span class="opp">' + (r.home ? 'vs' : '@') + UI.logo(r.opp, 18) + r.opp + '</span>'); } },
        { k: 'min', l: 'Min', num: 1, d: 0 }, { k: 'pts', l: 'Pts', num: 1, d: 0, cls: 'b' }, { k: 'reb', l: 'Reb', num: 1, d: 0 }, { k: 'ast', l: 'Ast', num: 1, d: 0 },
        { k: 'stk', l: 'Stl+Blk', num: 1, get: function (r) { return r.stl + r.blk; }, d: 0, tip: 'Steals plus blocks' },
        { k: 'fgm', l: 'FG', num: 1, get: function (r) { return r.fga ? r.fgm / r.fga : null; }, fmt: function (v, r) { return r.fgm + '-' + r.fga; } },
        { k: 'tpm', l: '3P', num: 1, get: function (r) { return r.tpm; }, fmt: function (v, r) { return r.tpm + '-' + r.tpa; } },
        { k: 'pm', l: '+/−', num: 1, fmt: function (v) { return '<span class="' + T.cls(v) + '">' + T.sg(v, 0) + '</span>'; } },
        { k: 'gs', l: 'Game score', num: 1, d: 1, tip: 'Game score (Hollinger), simplified: no offensive-rebound or foul terms', heat: dom, cls: 'b' }
      ]
    }) + '</div>';
  }

  T.view('games', {
    title: 'Games', nav: 'games',
    render: function (root, args, ctx) {
      var a = args[0] ? String(args[0]) : '', alive = true;
      if (a && T.TM[a.toUpperCase()]) {   // #/games/DAL -> that team's next game
        var nx = T.teamGames(a.toUpperCase());
        if (nx.length) { ctx.go('#/game/' + nx[0].g.id); return; }
      }
      root.innerHTML = T.page({ crumbs: ['Games'], title: 'Games', sub: '<span>Loading the scoreboard…</span>' }) + UI.skel(44) + '<div style="height:20px"></div>' + UI.skel(320);
      Promise.all([T.stats(), T.odds ? T.odds().catch(function () { return null; }) : null]).then(function (res) {
        if (!alive) return;
        var L = res[0], O = res[1], fin = finalsByDate(L), up = upcomingByDate(O, fin);
        var dates = Object.keys(fin).concat(Object.keys(up)).filter(function (d, i, arr) { return arr.indexOf(d) === i; }).sort();
        var lastFin = Object.keys(fin).sort().pop() || dates[0];
        var on = /^\d{4}-\d{2}-\d{2}$/.test(a) ? a : lastFin;
        if (!on) { root.innerHTML = T.page({ crumbs: ['Games'], title: 'Games' }) + UI.empty('No games on file', 'Neither finals nor upcoming games are in this build.'); return; }
        var fl = (fin[on] || []).slice().sort(function (x, y) { return x.gid < y.gid ? -1 : 1; }), ul = up[on] || [];
        var nextUp = dates.filter(function (d) { return d > on && up[d] && up[d].length; })[0];
        var prevD = dates.filter(function (d) { return d < on; }).pop(), nextD = dates.filter(function (d) { return d > on; })[0];
        var sub = '<span>' + T.esc(longDay(on)) + '</span><span class="m">' + (fl.length ? fl.length + ' final' + (fl.length === 1 ? '' : 's') : '') + (fl.length && ul.length ? ' · ' : '') + (ul.length ? ul.length + ' to play' : '') + (!fl.length && !ul.length ? 'no games' : '') + '</span>';
        var right = on !== lastFin ? '<a class="tag am" href="#/games">Latest results</a>' : '';
        var rail = UI.rail({ days: railDays(dates, fin, up), on: on, today: T.H.meta.today, prev: prevD ? '#/games/' + prevD : null, next: nextD ? '#/games/' + nextD : null });
        var head = T.page({ crumbs: [['Games', '#/games'], T.day(on)], title: 'Games', sub: sub, right: right }) + rail;
        root.innerHTML = head + '<div id="gm-body">' + UI.skel(300) + '</div>';

        Promise.all(fl.map(function (f) { return f.pend ? null : T.statsG(f.gid); })).then(function (Gs) {
          if (!alive) return;
          var body = '', boxes = [];
          if (fl.length) {
            fl.forEach(function (f, i) { var G = Gs[i]; [f.home, f.away].forEach(function (tri) { boxRows(G, tri, tri === f.home ? f.away : f.home, f.gid).forEach(function (r) { r.home = tri === f.home; boxes.push(r); }); }); });
            var ots = Gs.filter(function (G) { return G && G.q && G.q[0].length > 4; }).length;
            var pts = fl.reduce(function (s, f) { return s + f.hs + f.as; }, 0) / fl.length, lgp = L && L.lg && L.lg.ppg ? L.lg.ppg * 2 : null;
            var odd = lgp && Math.abs(pts - lgp) >= 8;   /* round 3: the numbers line shows only on a notable night (overtime, or scoring 8+ off the season) */
            var nums = odd || ots ? UI.inums([
              odd ? { v: pts.toFixed(1), l: 'points a game', sub: 'season ' + lgp.toFixed(1), tone: 'am' } : null,
              ots ? { v: ots, l: 'to overtime', tone: 'am' } : null
            ], { size: 'md' }) : '';
            body += UI.section({ label: 'Results <i>· ' + T.esc(T.day(on)) + '</i>', meta: UI.asof(lastFin, 'finals thru ') + (fl.some(function (f) { return f.pend; }) ? ' · <span class="mu">box scores thru ' + T.esc(T.day(L.meta.through)) + '</span>' : ''), head: resultsHead(fl), right: UI.legend([['Home lead', 'var(--am)'], ['Away lead', 'var(--sky)']]), body: (nums ? '<div style="margin:-4px 0 14px">' + nums + '</div>' : '') + '<div class="gg' + (fl.length === 1 ? ' one' : '') + '">' + fl.map(function (f, i) { return finalCard(f, Gs[i], L); }).join('') + '</div>' });
            if (boxes.length) {
              var best = boxes.slice().sort(function (x, y) { return y.gs - x.gs; })[0];
              body += UI.section({ label: 'Top performances <i>· ' + T.esc(T.day(on)) + '</i>', meta: UI.asof(on, 'box scores '), head: topHead(best), body: topTable(boxes) });
            }
          }
          if (ul.length) {
            var sim = ul.every(function (x) { return x.kind === 'sim'; }), ug = upGrid(ul);
            body += UI.section({ label: (on === T.H.meta.today ? 'Tonight' : 'Schedule') + ' <i>· ' + T.esc(T.day(on)) + '</i>', meta: UI.asof(T.H.meta.asof, 'ratings as of ') + (ug.note ? ' · ' + ug.note : ''), head: slateHead(ul), right: T.vegas.on() ? T.vegas.tag() : '', body: ug.html + '<p class="note">' + (sim ? 'Win chance and line come from the season simulation on today\'s ratings; the full pick is made closer to tip-off.' : 'Win chance and line are the model\'s own numbers, never market prices.' + (ug.mixed ? ' "Our pick" is made before tip-off and kept as made; "Early" updates until then; "Projection" is from the season simulation.' : '')) + '</p>' });
          }
          if (nextUp && fl.length && !ul.length && on === lastFin) {
            var nu = up[nextUp], ng = upGrid(nu);
            body += UI.section({ label: 'Next up <i>· ' + T.esc(T.day(nextUp)) + '</i>', meta: UI.asof(T.H.meta.asof, 'ratings as of ') + (ng.note ? ' · ' + ng.note : ''), right: '<a class="tag" href="#/games/' + nextUp + '">' + T.esc(T.day(nextUp)) + ' ›</a>', head: slateHead(nu), body: ng.html });
          }
          if (!fl.length && !ul.length) body += UI.section({ label: 'Games <i>· ' + T.esc(T.day(on)) + '</i>', meta: UI.asof(T.H.meta.asof), head: 'No NBA games on ' + T.esc(T.dayY(on)) + '.', body: UI.empty('Off night', nextD ? 'Next games: <a class="am" href="#/games/' + nextD + '">' + T.esc(T.day(nextD)) + '</a>.' : '') });
          var el = root.querySelector('#gm-body'); if (el) el.innerHTML = body;
        });
      });
      return function () { alive = false; };
    }
  });
})();
