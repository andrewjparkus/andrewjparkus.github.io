/* RANK — Rankings. ESPN points or 9-cat z; punt toggles re-rank live (T.rank); per game / rest of season / a week;
   10–90% rank bands from the sim's bootstrap, z heat cells, ESPN rank + ADP, sim-minus-ESPN gap. State lives in the route:
   #/RANK/9cat/punt=ft,to/ros (tokens in CONTRACT §6, plus pos=, q=, sort=). No player data in this file. */
(function () {
  'use strict';
  var CSS = [
    '.v-RANK > div { height: 100%; }',
    '.v-RANK [hidden] { display: none !important; }',
    '.v-RANK .rk { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }',
    '.v-RANK .vh { margin-bottom: 0; flex: none; }',
    '.v-RANK .ctl { flex: none; display: flex; flex-direction: column; gap: 7px; padding: 8px 10px; background: var(--pn); border: 1px solid var(--ln); }',
    '.v-RANK .cr { display: flex; align-items: center; gap: 8px 14px; flex-wrap: wrap; }',
    '.v-RANK .cg { display: inline-flex; align-items: center; gap: 7px; }',
    '.v-RANK .cg .lab { font-size: 9px; }',
    '.v-RANK .cr .sp { flex: 1; }',
    '.v-RANK .cr .in { width: 140px; }',
    '.v-RANK select.in { width: 74px; padding: 0 4px; }',
    '.v-RANK .chips .chip { min-width: 40px; text-align: center; }',
    '.v-RANK .chips.dis { opacity: .35; pointer-events: none; }',
    '.v-RANK .mini { font: 600 9.5px/20px var(--mono); letter-spacing: .06em; color: var(--mu); padding: 0 6px; border: 1px solid var(--ln2); cursor: pointer; }',
    '.v-RANK .mini:hover { color: var(--tx); }',
    '.v-RANK .cnt { font: 11px var(--mono); color: var(--mu); white-space: nowrap; }',
    '.v-RANK .cnt b { color: var(--tx); font-weight: 600; }',
    '.v-RANK .tb { flex: 1 1 0; min-height: 170px; }',
    '.v-RANK .tb > .pb { flex: 1 1 0; }',
    '.v-RANK table.grid td { padding: 1px 7px; height: 24px; }',
    '.v-RANK table.grid th { padding: 6px 7px; }',
    '.v-RANK td.rk1 { font: 600 11px var(--mono); color: var(--tx2); text-align: right; width: 34px; }',
    '.v-RANK tr.t10 td.rk1 { color: var(--ac); }',
    '.v-RANK td.pl { font-weight: 500; max-width: 210px; overflow: hidden; text-overflow: ellipsis; }',
    '.v-RANK td.pl .tag { margin-left: 6px; font-size: 8.5px; line-height: 14px; padding: 0 4px; }',
    '.v-RANK td.ps { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-RANK td.v { font: 600 12.5px var(--mono); }',
    '.v-RANK td.zt { padding: 1px 2px; }',
    '.v-RANK td.zt .zc { display: block; min-width: 0; width: 40px; margin: 0 auto; line-height: 20px; font-size: 11px; }',
    '.v-RANK td.zt.pt .zc { opacity: .22; }',
    '.v-RANK th.pt { text-decoration: line-through; color: var(--dim); }',
    '.v-RANK td.bd { padding-right: 4px; }',
    '.v-RANK .fan { display: inline-block; position: relative; width: 150px; height: 12px; vertical-align: middle; background: linear-gradient(var(--ln), var(--ln)) 0 50% / 100% 1px no-repeat; }',
    '.v-RANK .fan i { position: absolute; top: 3px; height: 6px; background: #46cfe266; }',
    '.v-RANK .fan i.m { top: 1px; height: 10px; width: 2px; margin-left: -1px; background: var(--ac); }',
    '.v-RANK .fan.ap i:not(.m) { background: repeating-linear-gradient(90deg, #46cfe255 0 2px, transparent 2px 4px); }',
    '.v-RANK .bt { font: 10.5px var(--mono); color: var(--mu); margin-left: 6px; display: inline-block; min-width: 52px; }',
    '.v-RANK table.nomv .mv { display: none; }',
    '.v-RANK td.mv { font: 600 10px var(--mono); width: 40px; }',
    '.v-RANK td.gp { width: 120px; }',
    '.v-RANK td.gp .db { width: 62px; margin-right: 6px; }',
    '.v-RANK td.gp .gn { display: inline-block; width: 34px; text-align: right; font: 11px var(--mono); }',
    '.v-RANK .nt { font: 10.5px var(--mono); color: var(--mu); flex: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 2px; }',
    '.v-RANK .nt b { color: var(--tx2); font-weight: 600; }',
    '.v-RANK tr.hl td { background: var(--ac2); }',
    '.v-RANK tr.hl td.pl { box-shadow: inset 2px 0 0 var(--ac); }',
    '@container pane (max-width: 1200px) { .v-RANK td.pb2, .v-RANK th.pb2 { display: none; } }',
    '@container pane (max-width: 900px) {',
    '  .v-RANK .zh, .v-RANK td.zt, .v-RANK th.zh, .v-RANK td.ps, .v-RANK th.ps, .v-RANK td.adp, .v-RANK th.adp, .v-RANK td.mv, .v-RANK th.mv { display: none; }',
    '  .v-RANK .fan { width: 70px; } .v-RANK .bt { min-width: 0; }',
    '  .v-RANK td.gp { width: 90px; } .v-RANK td.gp .db { width: 40px; }',
    '  .v-RANK .cr .in { width: 110px; } .v-RANK td.pl { max-width: 140px; }',
    '}',
    '@container pane (max-width: 900px) { .v-RANK .chips .chip { min-width: 0; padding: 0 5px; } .v-RANK .ctl { padding: 6px 8px; gap: 5px; } .v-RANK .cr { gap: 5px 10px; } }',
    '@container pane (max-width: 640px) { .v-RANK .nt { display: none; } .v-RANK .cg .lab { display: none; } }'
  ].join('\n');

  var KEYS = {};
  T.CATS9.forEach(function (c) { KEYS[c.k] = c.k; });
  var ALIAS = { ft: 'ftp', fg: 'fgp', to: 'tov', '3pm': 'fg3', '3p': 'fg3', '3': 'fg3', pt: 'pts', rb: 'reb', as: 'ast', st: 'stl', bl: 'blk' };
  function catKey(s) { s = String(s).toLowerCase(); return KEYS[s] || ALIAS[s] || null; }
  var POS = ['PG', 'SG', 'SF', 'PF', 'C'];

  function parseArgs(args) {
    var S = { basis: 'espn', mode: 'pg', week: null, punt: [], team: '', pos: '', q: '', sort: 'v', asc: false, pid: '' };
    (args || []).forEach(function (a) {
      var s = String(a), l = s.toLowerCase(), m;
      if (l === 'espn') S.basis = 'espn';
      else if (l === '9cat' || l === 'cat' || l === 'z') S.basis = '9cat';
      else if (l === 'pg' || l === 'wk' || l === 'ros') S.mode = l;
      else if ((m = /^w(\d)$/.exec(l))) { S.week = +m[1]; if (S.mode === 'pg') S.mode = 'wk'; }
      else if (l.indexOf('punt=') === 0) S.punt = l.slice(5).split(',').map(catKey).filter(function (k, i, a) { return k && a.indexOf(k) === i; });
      else if (l.indexOf('pos=') === 0) { S.pos = s.slice(4).toUpperCase(); if (POS.indexOf(S.pos) < 0) S.pos = ''; }
      else if (l.indexOf('q=') === 0) S.q = s.slice(2);
      else if (l.indexOf('sort=') === 0) { var v = l.slice(5).split('.'); S.sort = v[0] || 'v'; S.asc = v[1] === 'a'; }
      else if (T.TM[s.toUpperCase()] && s.length === 3) S.team = s.toUpperCase();
      else if (/^\d{5,}$/.test(s)) S.pid = s;
    });
    if (S.punt.length) S.basis = '9cat';
    var cw = Math.max(0, T.week());
    if (S.week == null || !T.W[S.week]) S.week = cw;
    return S;
  }
  function tokens(S) {
    var t = [], cw = Math.max(0, T.week());
    if (S.basis === '9cat') t.push('9cat');
    if (S.mode !== 'pg') t.push(S.mode);
    if (S.mode === 'wk' && S.week !== cw) t.push('w' + S.week);
    if (S.punt.length && S.basis === '9cat') t.push('punt=' + S.punt.join(','));
    if (S.team) t.push(S.team);
    if (S.pos) t.push('pos=' + S.pos);
    if (S.q) t.push('q=' + S.q);
    if (S.sort !== 'v' || S.asc) t.push('sort=' + S.sort + (S.asc ? '.a' : ''));
    if (S.pid) t.push(S.pid);
    return t;
  }

  /* baseline ranks (per game, no punts) per basis, keyed by the data build */
  var BASE = { built: null };
  function baseRanks(basis) {
    if (BASE.built !== T.meta.built) BASE = { built: T.meta.built };
    if (!BASE[basis]) {
      var R = T.rank(T.POOL, { basis: basis }), by = {}, vals = R.map(function (x) { return x.v; });
      R.forEach(function (x) { by[x.p.id] = x.r; });
      BASE[basis] = { by: by, vals: vals };
    }
    return BASE[basis];
  }
  function rankOf(vals, x) {   // vals sorted descending; 1 + number strictly above x
    var lo = 0, hi = vals.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (vals[mid] > x) lo = mid + 1; else hi = mid; }
    return lo + 1;
  }

  function build(S) {
    var basis = S.basis, N = T.POOL.length, nk = T.CATS9.length - S.punt.length;
    var R = T.rank(T.POOL, { basis: basis, mode: S.mode, punt: basis === '9cat' ? S.punt : [], week: S.week });
    var B = baseRanks(basis), exact = S.mode === 'pg' && !(basis === '9cat' && S.punt.length), bk = basis === '9cat' ? 'z9' : 'espn';
    var vals = R.map(function (x) { return x.v; });
    var bvals = B.vals;
    /* ESPN comparison rank */
    var er = {};
    if (basis === 'espn') {
      var L = R.filter(function (x) { return x.p.espn && x.p.espn.fp != null; }).map(function (x) { return { id: x.p.id, v: x.p.espn.fp * x.mult }; });
      L.sort(function (a, b) { return b.v - a.v; });
      // ESPN projection ranked within the same pool and mode
      L.forEach(function (o, i) { er[o.id] = i + 1; });
    }
    var gapOK = basis === 'espn' || exact;
    var rows = R.map(function (x) {
      var p = x.p, r = x.r, b = p.band && p.band[bk] || [r, r], lo, hi, ap = !exact;
      if (exact) { lo = b[0]; hi = b[1]; }
      else {
        var vlo = bvals[Math.min(N, b[1]) - 1], vhi = bvals[Math.max(1, b[0]) - 1], d = (vhi - vlo) / 2;
        d *= x.mult * (basis === '9cat' ? Math.sqrt(nk / 9) : 1);
        lo = rankOf(vals, x.v + d); hi = rankOf(vals, x.v - d) - 1;
        if (hi < r) hi = r; if (lo > r) lo = r;
      }
      var esp = basis === 'espn' ? er[p.id] : (p.espn && p.espn.rkr != null ? p.espn.rkr : null);
      var gap = gapOK && esp != null ? esp - r : null;
      var mv = basis && (S.mode !== 'pg' || (basis === '9cat' && S.punt.length)) ? B.by[p.id] - r : null;
      return { p: p, v: x.v, mult: x.mult, r: r, lo: lo, hi: hi, ap: ap, esp: esp, gap: gap, mv: mv, adp: p.espn ? p.espn.adp : null, hay: p.fn + ' ' + p.t.toLowerCase(), pos: String(p.pos || '').split('/') };
    });
    rows.forEach(function (o) { o.html = rowHtml(o, S, N); });
    return rows;
  }

  function fan(o, N) {
    var W = 150, ln = Math.log(N), x = function (r) { return Math.log(Math.max(1, r)) / ln * W; };
    var a = x(o.lo), b = Math.max(x(o.hi), a + 2);
    return '<span class="fan' + (o.ap ? ' ap' : '') + '"><i style="left:' + a.toFixed(1) + 'px;width:' + (b - a).toFixed(1) + 'px"></i><i class="m" style="left:' + x(o.r).toFixed(1) + 'px"></i></span>' +
      '<span class="bt">' + (o.lo === o.hi ? o.lo : o.lo + '–' + o.hi) + (o.ap ? '<span class="dim">≈</span>' : '') + '</span>';
  }
  function rowHtml(o, S, N) {
    var p = o.p, h = '<tr data-href="#/PLYR/' + p.id + '" data-pid="' + p.id + '"' + (o.r <= 10 ? ' class="t10"' : '') + '>';
    h += '<td class="rk1">' + o.r + '</td>';
    h += '<td class="pl">' + T.esc(p.n) + T.stag(p) + '</td>';
    h += '<td>' + T.tlink(p.t) + '</td>';
    h += '<td class="ps">' + T.esc(p.pos) + '</td>';
    if (S.mode !== 'pg') h += '<td class="n">' + o.mult.toFixed(1) + '</td>';   // games multiplier: no column per game
    h += '<td class="n v">' + (S.basis === '9cat' ? T.sg(o.v, 1) : T.fx(o.v, 1)) + '</td>';
    h += '<td class="bd">' + fan(o, N) + '</td>';
    h += '<td class="mv n ' + T.cls(o.mv) + '">' + (o.mv == null ? '' : o.mv === 0 ? '·' : (o.mv > 0 ? '▲' : '▼') + Math.abs(o.mv)) + '</td>';
    T.CATS9.forEach(function (c) { h += '<td class="zt' + (S.punt.indexOf(c.k) >= 0 && S.basis === '9cat' ? ' pt' : '') + '">' + T.zcell(p.z[c.k], { max: 3, n: 1 }) + '</td>'; });
    h += '<td class="n">' + (o.esp == null ? '<span class="dim">' + DASH + '</span>' : o.esp) + '</td>';
    h += '<td class="n adp">' + (o.adp == null ? '<span class="dim">' + DASH + '</span>' : T.fx(o.adp, 1)) + '</td>';
    h += '<td class="gp">' + (o.gap == null ? '<span class="dim">' + DASH + '</span>' : T.dbar(o.gap, 50) + '<span class="gn ' + T.cls(o.gap, 0) + '">' + (o.gap > 0 ? '+' : o.gap < 0 ? T.MINUS : '') + Math.abs(o.gap) + '</span>') + '</td>';
    return h + '</tr>';
  }
  var DASH = T.DASH;

  function sortVal(o, k) {
    switch (k) {
      case 'v': return -o.r;
      case 'n': return o.p.fn;
      case 't': return o.p.t;
      case 'g': return o.mult;
      case 'bw': return o.hi - o.lo;
      case 'mv': return o.mv == null ? -1e9 : o.mv;
      case 'esp': return o.esp == null ? 1e9 : -o.esp;
      case 'adp': return o.adp == null ? 1e9 : -o.adp;
      case 'gap': return o.gap == null ? -1e9 : o.gap;
      default: return o.p.z[k] == null ? -1e9 : o.p.z[k];
    }
  }

  function css() { if (!document.getElementById('css-RANK')) { var s = document.createElement('style'); s.id = 'css-RANK'; s.textContent = CSS; document.head.appendChild(s); } }

  T.view('RANK', {
    name: 'Rankings', desc: 'ESPN points or 9-cat z; punts; per game, this week or rest of season; rank bands',
    render: function (root, args, ctx) {
      css();
      var S = parseArgs(args), cw = Math.max(0, T.week()), rows = null, cfgKey = '', timer = 0, N = T.POOL.length;
      var teams = Object.keys(T.TM).sort();

      function tabsRow() {
        var cats = T.CATS9.map(function (c) {
          var off = S.punt.indexOf(c.k) >= 0;
          return '<button type="button" class="chip' + (off ? ' off' : '') + '" data-punt="' + c.k + '" data-tip="' + (off ? 'Punted: ' + c.l + ' excluded from the z-sum. Click to restore.' : 'Punt ' + c.l + ' (drop it from the z-sum, re-rank)') + '">' + c.l + '</button>';
        }).join('');
        var wk = [0, 1, 2, 3].filter(function (i) { return T.W[i]; }).map(function (i) { return [i, i === cw ? 'THIS' : i === cw + 1 ? 'NEXT' : T.day(T.W[i].s).slice(4).toUpperCase()]; });
        return '<div class="ctl">' +
          '<div class="cr"><span class="cg"><span class="lab">Score</span>' + T.seg('basis', S.basis, [['espn', 'ESPN PTS'], ['9cat', '9-CAT Z']]) + '</span>' +
          '<span class="cg"><span class="lab">Basis</span>' + T.seg('mode', S.mode, [['pg', 'PER GAME'], ['ros', 'REST OF SEASON'], ['wk', 'WEEK']]) + '</span>' +
          '<span class="cg wkg"' + (S.mode === 'wk' ? '' : ' hidden') + '>' + T.seg('week', S.week, wk) + '</span>' +
          '</div>' +
          '<div class="cr"><span class="cg"><span class="lab">Punt</span><span class="chips' + (S.basis === '9cat' ? '' : ' dis') + '" data-tip="' + (S.basis === '9cat' ? 'Toggle a category to punt it' : 'Punts apply to 9-cat z; switch Score to 9-CAT Z') + '">' + cats + '</span><span class="mini" data-act="clear" ' + (S.punt.length ? '' : 'hidden') + '>CLEAR</span></span>' +
          '<span class="sp"></span>' +
          '<span class="cg"><span class="lab">Team</span><select class="in" data-f="team"><option value="">ALL</option>' + teams.map(function (t) { return '<option' + (t === S.team ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></span>' +
          '<span class="cg"><span class="lab">Pos</span><select class="in" data-f="pos"><option value="">ALL</option>' + POS.map(function (x) { return '<option' + (x === S.pos ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></span>' +
          '<span class="cg"><input class="in" data-f="q" placeholder="filter name / team" autocomplete="off" spellcheck="false" value="' + T.esc(S.q) + '"></span></div></div>';
      }

      function th(k, label, cls, tip) {
        var on = k && S.sort === k;
        return '<th class="' + (cls || '') + (on ? ' on' + (S.asc ? ' asc' : '') : '') + '"' + (k ? ' data-sort="' + k + '"' : '') + (tip ? ' data-tip="' + T.esc(tip) + '"' : '') + '>' + label + '</th>';
      }
      function valLabel() {
        if (S.basis === 'espn') return S.mode === 'pg' ? 'FP/G' : 'FP';
        return S.mode === 'pg' ? 'Σz' : 'Σz×G';
      }
      function head() {
        var h = '<thead><tr>' + th('v', '#', 'n', 'Sim rank in the pool of ' + N + ' players (' + (S.basis === '9cat' ? 'sum of z over kept categories' : 'ESPN default points') + ')') + th('n', 'Player') + th('t', 'Tm') + th(null, 'Pos', 'ps') +
          (S.mode === 'pg' ? '' : th('g', 'G', 'n', S.mode === 'wk' ? 'Expected games this week (scheduled remaining × P(plays))' : 'Expected games left this season (team games left × availability)')) +
          th('v', valLabel(), 'n', 'Ranking value') + th('bw', 'Rank band', '', '10th–90th percentile rank over 200 bootstrap resamples of his last-10 sim games, log scale (1 to ' + N + '). Projection stability, not outcome noise. Dashed ≈ = scaled from the per-game band for this mode / punt set.') +
          th('mv', 'Δ', 'n mv', 'Rank move vs per game, no punts') +
          T.CATS9.map(function (c) { return th(c.k, c.l, 'n zh' + (S.punt.indexOf(c.k) >= 0 && S.basis === '9cat' ? ' pt' : ''), c.l + ' z per game (pool = top 156' + (c.inv ? '; turnovers sign-flipped' : '') + ')'); }).join('') +
          th('esp', 'ESPN#', 'n', S.basis === 'espn' ? 'ESPN\'s own season projection ranked in this pool, same mode (rank 1 = best)' : 'ESPN roto rank (their category model; not punt-aware)') + th('adp', 'ADP', 'n adp', 'ESPN average draft position') +
          th('gap', 'Sim − ESPN', '', 'ESPN rank minus sim rank: green = the sim likes him more than ESPN does' + (S.basis === '9cat' ? '. Shown only per game with no punts.' : '')) + '</tr></thead>';
        return h;
      }

      function shell() {
        root.innerHTML = '<div class="rk">' + T.head('Rankings', 'RANK', T.asof('proj') + ' ' + T.asof('espn'), '') + tabsRow() +
          T.panel({ title: 'Players', code: 'RANK', cls: 'tb', flush: true, right: '<span class="cnt"></span>', body: '<table class="grid"></table>' }) +
          '<div class="nt" data-tip="' + T.esc('Rank band: 10–90% rank over 200 bootstrap resamples of last-10 sim games (stability, not outcome noise). ESPN#: ESPN\'s own projection ranked within this pool. ' + (T.meta.head && T.meta.head.text || '')) + '"><span class="retro">RETRO</span> ' + (T.meta.head ? '2025-26: sim RMSE <b>' + T.meta.head.rmse_sim + '</b> vs ESPN <b>' + T.meta.head.rmse_espn + '</b> pts/g · sportsbook lines beat the sim on points props · ' : '') + 'bands = projection stability, not outcome noise</div></div>';
      }

      function refresh(full) {
        var key = [S.basis, S.mode, S.week, S.basis === '9cat' ? S.punt.join() : ''].join('|');
        if (key !== cfgKey || !rows) { rows = build(S); cfgKey = key; }
        var L = rows, q = S.q.trim().toLowerCase();
        if (S.team) L = L.filter(function (o) { return o.p.t === S.team; });
        if (S.pos) L = L.filter(function (o) { return o.pos.indexOf(S.pos) >= 0; });
        if (q) { var qs = q.split(/\s+/); L = L.filter(function (o) { return qs.every(function (w) { return o.hay.indexOf(w) >= 0; }); }); }
        var k = S.sort;
        if (k !== 'v' || S.asc) {
          var m = S.asc ? 1 : -1;
          L = L.slice().sort(function (a, b) { var x = sortVal(a, k), y = sortVal(b, k); return (x < y ? -1 : x > y ? 1 : 0) * m || a.r - b.r; });
        }
        var tbl = root.querySelector('table.grid');
        if (full || !tbl.firstChild) {
          tbl.innerHTML = head() + '<tbody></tbody>';
        }
        tbl.classList.toggle('nomv', S.mode === 'pg' && !(S.basis === '9cat' && S.punt.length));
        var tb = tbl.tBodies[0], parts = [], i;
        for (i = 0; i < L.length; i++) parts.push(L[i].html);
        tb.innerHTML = parts.join('') || '<tr><td colspan="19" class="empty">No players match this filter.</td></tr>';
        if (S.pid) { var hl = tb.querySelector('tr[data-pid="' + S.pid + '"]'); if (hl) { hl.classList.add('hl'); } }
        root.querySelector('.cnt').innerHTML = '<b>' + L.length + '</b> of ' + N + ' · ' + (S.mode === 'wk' ? T.weekLabel(S.week) + ' (games from ' + T.day(T.range({ week: S.week }).from).slice(4) + ')' : S.mode === 'ros' ? 'games left × availability' : 'per game, healthy');
        return L;
      }
      function sync() { ctx.replace(T.href('RANK', tokens(S))); }
      function setSeg(name, v) {
        var el = root.querySelector('[data-seg="' + name + '"]'); if (!el) return;
        Array.prototype.forEach.call(el.children, function (b) { b.classList.toggle('on', String(b.dataset.v) === String(v)); });
      }
      function syncUI() {
        setSeg('basis', S.basis); setSeg('mode', S.mode); setSeg('week', S.week);
        root.querySelector('.wkg').hidden = S.mode !== 'wk';
        var ch = root.querySelector('.chips'); ch.classList.toggle('dis', S.basis !== '9cat');
        Array.prototype.forEach.call(ch.children, function (b) { b.classList.toggle('off', S.punt.indexOf(b.dataset.punt) >= 0); });
        root.querySelector('[data-act=clear]').hidden = !S.punt.length;
      }
      function change(full) { syncUI(); refresh(full !== false); sync(); }

      shell(); refresh(true);
      if (S.pid) { var h0 = root.querySelector('tr.hl'); if (h0) h0.scrollIntoView({ block: 'center' }); }

      function onClick(e) {
        var b = e.target.closest('[data-seg] button'), t;
        if (b) {
          var n = b.parentNode.dataset.seg, v = b.dataset.v;
          if (n === 'basis') { S.basis = v; }
          else if (n === 'mode') { S.mode = v; }
          else if (n === 'week') { S.week = +v; }
          if (S.sort === 'v') S.asc = false;
          change(n === 'basis' || n === 'mode'); return;
        }
        if ((b = e.target.closest('[data-punt]'))) {
          var k = b.dataset.punt, i = S.punt.indexOf(k);
          if (i >= 0) S.punt.splice(i, 1); else S.punt.push(k);
          change(true); return;
        }
        if (e.target.closest('[data-act=clear]')) { S.punt = []; change(true); return; }
        if ((t = e.target.closest('th[data-sort]'))) {
          var sk = t.dataset.sort;
          if (S.sort === sk) S.asc = !S.asc; else { S.sort = sk; S.asc = sk === 'n' || sk === 't'; }
          change(true); return;
        }
      }
      function onInput(e) {
        var el = e.target;
        if (el.dataset.f === 'team') { S.team = el.value; change(false); }
        else if (el.dataset.f === 'pos') { S.pos = el.value; change(false); }
        else if (el.dataset.f === 'q') { clearTimeout(timer); timer = setTimeout(function () { S.q = el.value; refresh(false); sync(); }, 110); }
      }
      root.addEventListener('click', onClick);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onInput);
      return function () { clearTimeout(timer); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); };
    }
  });
})();
