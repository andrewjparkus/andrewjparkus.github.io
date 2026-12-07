/* STRT — Start / sit. 2–4 players, one horizon (next game or a week). Everything comes from one T.simTotals call over the
   correlated draw bank: fantasy-point distributions, P(best of the group), head-to-head P(A > B) and 9-cat category leaders
   are all read off the same simulated draws (teammates share a simulated game; opponents are not correlated).
   Routes: #/STRT/<pid>/<pid>[/<pid>/<pid>][/GAME|W<i>][/PTS|9CAT]. No args = an example trio near the top-30 line.
   Page (6 Dec, HT3 idiom): header with Points / 9-cat tabs and the horizon control; the verdict section leads (headline =
   who to start and P(best)), then the overlaid distributions (points) or the category table (9-cat), the players table,
   and folds for head to head, the other scoring view and the method. */
(function () {
  'use strict';
  var COL = ['var(--am)', 'var(--vio)', 'var(--sun)', 'var(--sky)'], D = T.DASH, N = 4000, MAXP = 4;
  var RATE = null;   // pool FG% / FT% (keyed by build), for the "makes above pool rate" category impact
  var CACHE = { key: '', A: null };   // last analysis (key includes T.meta.built), so a tab switch does not re-simulate

  css();

  T.view('STRT', {
    name: 'Start / sit', desc: 'Two to four players: outcome distributions, P(best) and head-to-head odds for the next game or a week',
    render: function (root, args, ctx) { return page(root, args, ctx); }
  });

  /* ---------------- helpers ---------------- */
  function alive(el) { return el && document.body.contains(el); }
  function rates() {
    if (RATE && RATE.k === T.meta.built) return RATE;
    var s = { fgm: 0, fga: 0, ftm: 0, fta: 0 };
    T.POOL.forEach(function (p) { if (p.rk && p.rk.z9 <= 156) for (var k in s) s[k] += p.s[k] || 0; });
    return (RATE = { k: T.meta.built, fg: s.fgm / s.fga, ft: s.ftm / s.fta });
  }
  function find(q, skip) { return T.findPlayers(q, { skip: skip }); }
  function pc(p) { return p == null || p !== p ? D : p > 0 && p < 0.005 ? '<1%' : p > 0.995 && p < 1 ? '>99%' : T.pct(p); }
  function sorted(a) { return Float64Array.from(a).sort(); }
  function surv(s, x) {   // P(X >= x) from a sorted array
    var lo = 0, hi = s.length; while (lo < hi) { var m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; }
    return (s.length - lo) / s.length;
  }
  function hzLabel(hz) {
    if (hz === 'g') return 'next game';
    var cw = Math.max(0, T.week()), i = +String(hz).slice(1); return i === cw ? 'this week' : i === cw + 1 ? 'next week' : 'week of ' + T.weekLabel(i);
  }
  function hzList() {
    var cw = Math.max(0, T.week()), out = [['g', 'Next game']];
    T.W.forEach(function (w, i) { if (i >= cw) out.push(['w' + i, i === cw ? 'This week' : i === cw + 1 ? 'Next week' : '+' + (i - cw) + ' wk']); });
    return out;
  }
  function nextGame(p) { var g = T.pgames(p, { from: T.today() })[0]; return g || null; }
  function sw(i) { return '<i class="ss-sw" style="background:' + COL[i] + '" aria-hidden="true"></i>'; }
  function nm(r) { return T.esc(r.p.n); }
  function sh(r) { return T.esc(T.short(r.p.n)); }

  /* saved roster = side A of Matchup's localStorage ft.mtch (ignored when Matchup filled a preset itself); core's
     T.myRoster() when it exists. Read-only. */
  function myRoster() {
    var r = null, o, seen = {};
    try { if (typeof T.myRoster === 'function') r = T.myRoster(); } catch (e) { r = null; }
    if (!Array.isArray(r)) {
      r = [];
      try { o = JSON.parse(localStorage.getItem('ft.mtch') || 'null'); } catch (e2) { o = null; }
      if (o && Array.isArray(o.a) && o.src !== 'preset') r = o.a;
    }
    return r.map(function (x) { return +(x && typeof x === 'object' ? (x.id || x.pid) : x); }).filter(function (id) { if (!id || !T.P[id] || seen[id]) return false; seen[id] = 1; return true; });
  }
  /* the roster's three closest calls: the run of three (sorted by median ESPN points in a game) with the smallest spread;
     players who are out are left aside when three others remain */
  function rosterTrio() {
    var r = myRoster().map(function (id) { return T.P[id]; }).filter(function (p) { return p.q && p.q[3] != null; });
    var ok = r.filter(function (p) { var s = T.status(p); return !s || (s.s !== 'OUT' && s.s !== 'SUSP'); });
    if (ok.length >= 3) r = ok;
    if (r.length < 3) return [];
    var med = function (p) { return p.q[3]; };
    r.sort(function (a, b) { return med(b) - med(a) || b.fp - a.fp; });
    var bi = 0, bs = Infinity, i, sp;
    for (i = 0; i + 2 < r.length; i++) { sp = med(r[i]) - med(r[i + 2]) + Math.abs(r[i].fp - r[i + 2].fp) / 100; if (sp < bs) { bs = sp; bi = i; } }
    return r.slice(bi, bi + 3).map(function (p) { return p.id; });
  }

  /* ---------------- the page ---------------- */
  function page(root, args, ctx) {
    var ids = [], hz = 'w' + Math.max(0, T.week()), mode = 'pts', example = false, fromRoster = false;
    args.forEach(function (a) {
      var n = +a, u = String(a).toUpperCase(), m;
      if (n && T.P[n]) { if (ids.indexOf(n) < 0 && ids.length < MAXP) ids.push(n); }
      else if (u === 'GAME' || u === 'NEXT' || u === 'G') hz = 'g';
      else if ((m = /^W(\d+)$/.exec(u)) && T.W[+m[1]]) hz = 'w' + (+m[1]);
      else if (u === 'PTS' || u === 'FP') mode = 'pts';
      else if (u === '9CAT' || u === 'CAT') mode = 'cat';
    });
    if (!ids.length) { ids = rosterTrio(); fromRoster = ids.length > 0; }
    if (!ids.length) { example = true; ids = T.POOL.slice(24).filter(function (p) { var s = T.status(p); return (!s || s.s === 'PRB' || s.s === 'DTD') && T.expGames(p, { week: Math.max(0, T.week()) }) >= 0.6; }).slice(0, 3).map(function (p) { return p.id; });
      if (!ids.length) ids = T.POOL.slice(24, 27).map(function (p) { return p.id; }); }

    var st = { token: 0 }, stops = [];
    function toks(m) { return [hz === 'g' ? 'GAME' : 'W' + hz.slice(1), (m || mode) === 'cat' ? '9CAT' : 'PTS']; }
    function href(list, m) { return T.href('STRT', list.concat(toks(m))); }
    function tabHref(m) { return example ? T.href('STRT', toks(m)) : href(ids, m); }
    function setUrl() { if (!example) ctx.replace(href(ids)); }

    root.innerHTML = '<div class="ss-head"></div><div class="ss-pick"></div><div class="ss-out"></div>';
    var headEl = root.querySelector('.ss-head'), pickEl = root.querySelector('.ss-pick'), outEl = root.querySelector('.ss-out');

    function drawHead() {
      headEl.innerHTML = T.page({
        crumbs: ['Start/Sit'], title: 'Start / sit',
        sub: T.asof('proj') + T.asof('draws') + T.asof('inj'),
        right: UI.seg('hz', hz, hzList(), 'Horizon'),
        tabs: [['pts', 'Points', tabHref('pts')], ['cat', '9-cat', tabHref('cat')]], tab: mode, base: '#/STRT'
      });
    }

    function drawPick() {
      var chips = ids.map(function (id, i) {
        var p = T.P[id];
        return '<span class="ss-chip">' + sw(i) + T.logo(p.t) + '<a href="#/PLYR/' + id + '">' + T.esc(p.n) + '</a>' + T.stag(p) +
          '<button type="button" data-rm="' + id + '" title="Remove" aria-label="Remove ' + T.esc(p.n) + '">×</button></span>';
      }).join('');
      var near = '';
      if (ids.length < 2) {   // single player: suggest the nearest-ranked players
        var p0 = T.P[ids[0]], ix = T.POOL.indexOf(p0);
        near = '<div class="ss-near"><span class="lab">Compare with</span>' + T.POOL.slice(Math.max(0, ix - 3), ix + 4).filter(function (p) { return p.id !== p0.id; }).map(function (p) {
          return '<a class="chip" href="' + href(ids.concat([p.id])) + '">' + T.esc(T.short(p.n)) + '</a>'; }).join('') + '</div>';
      }
      pickEl.innerHTML = '<div class="ss-bar">' + chips +
        '<span class="ss-add"><input class="in" type="text" autocomplete="off" spellcheck="false" ' + (ids.length >= MAXP ? 'disabled placeholder="max ' + MAXP + ' players"' : 'placeholder="Add a player…"') + ' aria-label="Add a player"><div class="ss-res" hidden></div></span></div>' + near +
        (fromRoster ? '<p class="honest"><b>From your Matchup roster:</b> its three closest calls by median ESPN points in a game. Add players with the box above, or type <b>A vs B</b> in the search box.</p>' : '') +
        (example ? '<p class="honest"><b>Example:</b> three healthy players just outside the top 25 in ESPN points. Add players with the box above, or type <b>A vs B</b> in the search box.</p>' : '');
      wireSearch();
    }
    function wireSearch() {
      var inp = pickEl.querySelector('input'), res = pickEl.querySelector('.ss-res'), hits = [], hi = 0;
      if (!inp || inp.disabled) return;
      function show() {
        hits = find(inp.value, ids.map(Number)); hi = 0;
        res.innerHTML = hits.map(function (p, i) {
          return '<a href="#" data-i="' + i + '" class="' + (i ? '' : 'on') + '"><span>' + T.logo(p.t) + ' ' + T.esc(p.n) + '</span><span class="mu">' + p.t + ' · ' + T.esc(p.pos || '') + ' · ' + T.fx(p.fp, 1) + ' FP</span></a>'; }).join('') ||
          (inp.value.trim() ? '<div class="ss-none">No player matches.</div>' : '');
        res.hidden = !inp.value.trim();
      }
      function pick(p) { if (p) ctx.go(href(ids.concat([p.id]))); }
      inp.addEventListener('input', show);
      inp.addEventListener('focus', show);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!hits.length) return; hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; Array.prototype.forEach.call(res.querySelectorAll('a'), function (a, i) { a.classList.toggle('on', i === hi); }); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(hits[hi]); }
        else if (e.key === 'Escape') { inp.value = ''; res.hidden = true; inp.blur(); }
      });
      res.addEventListener('mousedown', function (e) { var a = e.target.closest('a[data-i]'); if (!a) return; e.preventDefault(); pick(hits[+a.getAttribute('data-i')]); });
      inp.addEventListener('blur', function () { setTimeout(function () { res.hidden = true; }, 120); });
    }

    root.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm]');
      if (rm && root.contains(rm)) { e.preventDefault(); var id = +rm.getAttribute('data-rm'); ctx.go(href(ids.filter(function (x) { return x !== id; }))); return; }
      var b = e.target.closest('.seg[data-seg="hz"] button');
      if (b && root.contains(b)) {
        var v = b.getAttribute('data-v');
        if (v === hz) return;
        hz = v; example = false;
        drawHead(); drawPick(); setUrl(); compute();
      }
    });

    /* ---------- compute: one simTotals over the chosen horizon ---------- */
    function compute() {
      var tk = ++st.token, key = ids.join(',') + '|' + hz + '|' + T.meta.built;
      if (CACHE.key === key && CACHE.A) { paint(CACHE.A); return; }
      if (outEl.firstChild && !outEl.querySelector('.ld')) outEl.classList.add('busy');
      else outEl.innerHTML = '<div class="ld"><i></i><i></i><i></i><span>Simulating ' + N.toLocaleString() + ' correlated draws</span></div>';
      var o = { n: N, seed: 1 };
      if (hz === 'g') { o.games = {}; ids.forEach(function (id) { var g = nextGame(T.P[id]); o.games[id] = g ? [g.i] : []; }); o.remaining = false; }
      else o.week = +hz.slice(1);
      setTimeout(function () {
        T.simTotals(ids, o).then(function (S) {
          if (tk !== st.token || !alive(root)) return;
          var A = analyze(S); CACHE = { key: key, A: A }; paint(A);
        }).catch(function (e) { if (alive(root)) { outEl.classList.remove('busy'); outEl.innerHTML = UI.empty('Simulation stopped', T.esc(e.message)); } });
      }, 20);
    }

    function analyze(S) {
      var n = S.n, R = rates(), k = ids.length, i, j, c, rows = [];
      ids.forEach(function (id, ix) {
        var x = S.p[id], fp = x.tot.fp, q = T.quant(fp, [0.1, 0.5, 0.9, 0.005, 0.995]);
        rows.push({ id: id, p: T.P[id], ix: ix, x: x, fp: fp, sorted: sorted(fp), mean: T.mean(fp), q: q, games: x.games, eg: x.eg, approx: x.approx, jf: x.jf, none: x.games === 0 });
      });
      /* P(best) in points: ties split */
      var best = rows.map(function () { return 0; }), cnt = rows.map(function () { return new Float32Array(n); });
      for (i = 0; i < n; i++) {
        var mx = -1e9, m = 0; for (j = 0; j < k; j++) if (rows[j].fp[i] > mx) mx = rows[j].fp[i];
        for (j = 0; j < k; j++) if (rows[j].fp[i] >= mx - 1e-9) m++;
        for (j = 0; j < k; j++) if (rows[j].fp[i] >= mx - 1e-9) best[j] += 1 / m;
      }
      var h2h = rows.map(function (a, ai) { return rows.map(function (b, bi) { return ai === bi ? null : T.pgt(a.fp, b.fp); }); });
      /* 9-cat: category value per sim; counting cats = totals (TO sign-flipped), % cats = makes above the pool rate */
      var cats = T.CATS9.map(function (cd) {
        var vals = rows.map(function (r) {
          var t = r.x.tot, a = new Float64Array(n);
          for (var q = 0; q < n; q++) a[q] = cd.k === 'fgp' ? t.fgm[q] - R.fg * t.fga[q] : cd.k === 'ftp' ? t.ftm[q] - R.ft * t.fta[q] : cd.inv ? -t[cd.k][q] : t[cd.k][q];
          return a;
        });
        var pb = rows.map(function () { return 0; });
        for (i = 0; i < n; i++) {
          var mx2 = -1e9, m2 = 0; for (j = 0; j < k; j++) if (vals[j][i] > mx2) mx2 = vals[j][i];
          for (j = 0; j < k; j++) if (vals[j][i] >= mx2 - 1e-9) m2++;
          for (j = 0; j < k; j++) if (vals[j][i] >= mx2 - 1e-9) { pb[j] += 1 / m2; cnt[j][i] += 1 / m2; }
        }
        var disp = rows.map(function (r, ri) {
          var t = r.x.tot;
          if (cd.pct) { var num = T.mean(t[cd.num]), den = T.mean(t[cd.den]); return { v: den > 0 ? num / den : null, imp: T.mean(vals[ri]), num: num, den: den }; }
          return { v: T.mean(t[cd.k]), imp: null };
        });
        return { c: cd, vals: vals, pb: pb.map(function (x) { return x / n; }), disp: disp };
      });
      /* group lead counts and pairwise "wins more categories" */
      var lead = rows.map(function () { return 0; }), most = rows.map(function () { return 0; });
      for (i = 0; i < n; i++) {
        var mc = -1, mm = 0; for (j = 0; j < k; j++) if (cnt[j][i] > mc) mc = cnt[j][i];
        for (j = 0; j < k; j++) if (cnt[j][i] >= mc - 1e-9) mm++;
        for (j = 0; j < k; j++) { lead[j] += cnt[j][i]; if (cnt[j][i] >= mc - 1e-9) most[j] += 1 / mm; }
      }
      var pair = rows.map(function (a, ai) { return rows.map(function (b, bi) {
        if (ai === bi) return null;
        var w = 0, ex = 0;
        for (i = 0; i < n; i++) { var ca = 0, cb = 0; for (c = 0; c < cats.length; c++) { var x1 = cats[c].vals[ai][i], x2 = cats[c].vals[bi][i]; if (x1 > x2 + 1e-9) ca++; else if (x2 > x1 + 1e-9) cb++; }
          w += ca > cb ? 1 : ca === cb ? 0.5 : 0; ex += ca + (9 - ca - cb) / 2; }
        return { p: w / n, ex: ex / n };
      }); });
      /* histogram on the common points axis: share of sims per bin (lightly smoothed) */
      var live = rows.filter(function (r) { return !r.none; }), lo = Infinity, hi = -Infinity;
      live.forEach(function (r) { lo = Math.min(lo, r.q[3]); hi = Math.max(hi, r.q[4]); });
      if (!live.length) { lo = 0; hi = 10; }
      var step = UI.nice((hi - lo) / 34) || 1; lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step + step;
      var nb = Math.round((hi - lo) / step);
      rows.forEach(function (r) {
        var h = new Float64Array(nb); for (var q = 0; q < n; q++) { var b = Math.floor((r.fp[q] - lo) / step); if (b >= 0 && b < nb) h[b]++; }
        var sm = new Float64Array(nb), ker = [0.06, 0.24, 0.4, 0.24, 0.06];
        for (var b2 = 0; b2 < nb; b2++) { var s = 0; for (var d = -2; d <= 2; d++) { var bb = b2 + d; if (bb >= 0 && bb < nb) s += h[bb] * ker[d + 2]; } sm[b2] = s / n; }
        r.h = sm;   // fraction of sims per bin
      });
      return { n: n, S: S, rows: rows, best: best.map(function (x) { return x / n; }), h2h: h2h, cats: cats, lead: lead.map(function (x) { return x / n; }), most: most.map(function (x) { return x / n; }), pair: pair, lo: lo, hi: hi, step: step, nb: nb };
    }

    /* ---------- the call ---------- */
    function recFor(A, m) {
      var rows = A.rows, k = rows.length, pb = m === 'cat' ? A.most : A.best, order = rows.map(function (r, i) { return i; }).sort(function (a, b) { return pb[b] - pb[a] || rows[b].mean - rows[a].mean; });
      var w = order[0], r = order[1], hp = k > 1 ? (m === 'cat' ? A.pair[w][r].p : A.h2h[w][r]) : null;
      return { w: w, r: r, pb: pb[w], hp: hp, toss: k > 1 && hp < 0.55 };
    }
    function verdict(A) {
      var rows = A.rows, k = rows.length, R = recFor(A, mode), W = rows[R.w], hz2 = hzLabel(hz);
      if (rows.every(function (r) { return r.none; })) return { head: (k === 1 ? '<b>' + nm(W) + '</b> has no game ' : 'None of these players has a game ') + (hz === 'g' ? 'scheduled.' : hz2 + '.'), R: R };
      if (k < 2) return { head: '<b>' + nm(W) + '</b> projects a median ' + T.fx(W.q[1], 1) + ' FP ' + hz2 + '; add a player to compare.', R: R };
      var Rn = rows[R.r], head;
      if (mode === 'cat') {
        var pr = A.pair[R.w][R.r];
        head = (R.toss ? 'Toss-up: <b>' + nm(W) + '</b> leans, winning more categories than <b>' + nm(Rn) + '</b> in only ' : 'Start <b>' + nm(W) + '</b>: wins more categories than <b>' + nm(Rn) + '</b> in ') +
          pc(R.hp) + ' of sims (' + T.fx(pr.ex, 1) + '–' + T.fx(9 - pr.ex, 1) + ').';
      } else {
        head = R.toss ? 'Toss-up: <b>' + nm(W) + '</b> leans, outscoring <b>' + nm(Rn) + '</b> in only ' + pc(R.hp) + ' of sims.'
          : 'Start <b>' + nm(W) + '</b>: ' + (k > 2 ? 'best of the ' + k + ' in ' + pc(R.pb) + ', ' : '') + 'outscores <b>' + nm(Rn) + '</b> in ' + pc(R.hp) + ' of sims.';
      }
      return { head: head, R: R };
    }
    function verdictBody(A, V) {
      var rows = A.rows, k = rows.length, R = V.R, W = rows[R.w], O = recFor(A, mode === 'cat' ? 'pts' : 'cat'), nums = [];
      if (k > 1 && !rows.every(function (r) { return r.none; })) {
        if (k > 2) nums.push({ v: pc(R.pb), l: mode === 'cat' ? 'most category leads' : 'P(best of ' + k + ')' });
        nums.push({ v: pc(R.hp), l: (mode === 'cat' ? 'more cats than ' : 'outscores ') + sh(rows[R.r]) });
      }
      if (!W.none) nums.push({ v: T.fx(W.q[1], 1), l: 'median FP', sub: T.fx(W.q[0], 0) + '–' + T.fx(W.q[2], 0) + ' (10–90%)' });
      if (mode === 'cat' && k > 1) nums.push({ v: T.fx(A.lead[R.w], 1), l: 'of 9 category leads' });
      var notes = [];
      var out = rows.filter(function (r) { return r.none; });
      if (out.length && out.length < k) notes.push(UI.list(out.map(function (r) { return '<b>' + nm(r) + '</b>'; })) + (out.length > 1 ? ' have' : ' has') + ' no game ' + T.esc(hzLabel(hz)) + '.');
      if (R.toss) notes.push('Too close to call: decide on matchup, minutes and news.');
      if (k > 1 && O.w !== R.w && !W.none) notes.push('The <a href="' + tabHref(mode === 'cat' ? 'pts' : 'cat') + '">' + (mode === 'cat' ? 'points' : '9-cat') + ' view</a> picks <b>' + T.esc(rows[O.w].p.n) + '</b> instead (' + pc(O.hp) + ' head to head).');
      return UI.inums(nums, { size: 'lg' }) + (notes.length ? '<p class="ss-why">' + notes.join(' ') + '</p>' : '');
    }
    function honestLine() {
      var m = T.meta.head && T.meta.head.books_pts_mse;
      return '<p class="honest">Projection from latest sim run (through ' + T.day(T.meta.sim_thru) + '), not a forecast. Sportsbooks beat the sim on points props' +
        (m ? ' (MSE ' + T.fx(m[0], 1) + ' vs ' + T.fx(m[1], 1) + ', <span class="retro">RETRO</span>)' : '') + ', so treat calls under 55% as coin flips.</p>';
    }

    /* ---------- distribution overlay (SVG at pixel width; UI.mount redraws on resize) ---------- */
    function overlay(A, w) {
      var rows = A.rows, L = Math.min(150, Math.max(96, w * 0.11)), Rr = 14, T0 = 22, PH = 190, plotB = T0 + PH, LN = 17;
      var x0 = A.lo, x1 = A.lo + A.nb * A.step, sp = x1 - x0, W = Math.max(320, w);
      var X = function (v) { return L + (v - x0) / sp * (W - L - Rr); };
      var ymax = 1e-9; rows.forEach(function (r) { if (!r.none) for (var i = 0; i < r.h.length; i++) if (r.h[i] > ymax) ymax = r.h[i]; });
      var yt = UI.ticks(0, ymax * 100, 4), ytop = Math.max(ymax * 100, yt[yt.length - 1]);
      var Y = function (pct) { return plotB - pct / ytop * (PH - 4); };
      var lanesY = plotB + 58, tot = lanesY + rows.length * LN + 4;
      var s = '<svg class="ss-dist" width="' + W + '" height="' + tot + '" viewBox="0 0 ' + W + ' ' + tot + '" data-l="' + L + '" data-r="' + Rr + '" data-pb="' + plotB + '" role="img" aria-label="Simulated fantasy-point distributions, ' + T.esc(hzLabel(hz)) + '">';
      s += '<text class="at" x="' + (L - 8) + '" y="' + (T0 - 10) + '" text-anchor="end">% of sims</text>';
      yt.forEach(function (t) { var y = Y(t).toFixed(1); s += '<line class="gl" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y + '" y2="' + y + '"/><text class="tk" x="' + (L - 8) + '" y="' + (+y + 3) + '" text-anchor="end">' + (Math.round(t * 10) / 10) + '</text>'; });
      var xt = UI.ticks(x0, x1, Math.max(4, Math.min(9, Math.floor((W - L) / 90))));
      xt.forEach(function (v) { if (v < x0 - 1e-9 || v > x1 + 1e-9) return; s += '<line class="tk2" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + plotB + '" y2="' + (plotB + 4) + '"/><text class="tk" x="' + X(v).toFixed(1) + '" y="' + (plotB + 16) + '" text-anchor="middle">' + Math.round(v) + '</text>'; });
      s += '<line class="ax" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + plotB + '" y2="' + plotB + '"/>';
      s += '<text class="at" x="' + (W - Rr) + '" y="' + (plotB + 31) + '" text-anchor="end">ESPN fantasy points, ' + T.esc(hzLabel(hz)) + (hz === 'g' ? '' : ' (sum of his games)') + '</text>';
      rows.forEach(function (r, ix) {
        if (r.none) return;
        var c = COL[ix], pts = [], i;
        for (i = 0; i < r.h.length; i++) pts.push(X(x0 + (i + 0.5) * A.step).toFixed(1) + ' ' + Y(r.h[i] * 100).toFixed(1));
        s += '<path d="M' + X(x0).toFixed(1) + ' ' + plotB + 'L' + pts.join('L') + 'L' + X(x1).toFixed(1) + ' ' + plotB + 'Z" fill="' + c + '" fill-opacity=".1" stroke="none"/>' +
          '<path d="M' + pts.join('L') + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      });
      /* lanes: one per player, direct name label, 10–90% band and the median tick on the same x scale */
      s += '<text class="at" x="' + L + '" y="' + (lanesY - 12) + '">Range: bar = middle 80% of sims (10th–90th pct), tick = median</text>';
      rows.forEach(function (r, ix) {
        var y = lanesY + ix * LN + 5, c = COL[ix];
        s += '<rect x="0" y="' + (y - 4) + '" width="8" height="8" rx="1" fill="' + c + '"/><text class="ln" x="13" y="' + (y + 4) + '">' + T.esc(T.short(r.p.n)) + '</text>';
        if (r.none) { s += '<text class="tk" x="' + L + '" y="' + (y + 4) + '">no game ' + T.esc(hzLabel(hz)) + '</text>'; return; }
        s += '<line x1="' + X(r.q[0]).toFixed(1) + '" x2="' + X(r.q[2]).toFixed(1) + '" y1="' + y + '" y2="' + y + '" stroke="' + c + '" stroke-width="4" stroke-opacity=".45" stroke-linecap="round"/>' +
          '<line x1="' + X(r.q[1]).toFixed(1) + '" x2="' + X(r.q[1]).toFixed(1) + '" y1="' + (y - 6) + '" y2="' + (y + 6) + '" stroke="' + c + '" stroke-width="2.5"/>' +
          '<text class="tk mv" x="' + (X(r.q[2]) + 8).toFixed(1) + '" y="' + (y + 4) + '">' + T.fx(r.q[1], 1) + '</text>';
      });
      s += '<line class="xh" x1="0" x2="0" y1="' + T0 + '" y2="' + plotB + '" style="display:none"/></svg>';
      return s;
    }
    function wireOverlay(box, A) {
      function off() { var x = box.querySelector('.xh'); if (x) x.style.display = 'none'; T.tip(null); }
      box.addEventListener('mousemove', function (e) {
        var svg = box.querySelector('svg.ss-dist'); if (!svg) return;
        var r = svg.getBoundingClientRect(), L = +svg.getAttribute('data-l'), Rr = +svg.getAttribute('data-r'), pb = +svg.getAttribute('data-pb'), W = r.width;
        var px = e.clientX - r.left, py = e.clientY - r.top, sp = A.nb * A.step, v = A.lo + (px - L) / (W - L - Rr) * sp, xh = svg.querySelector('.xh');
        if (px < L || px > W - Rr || py > pb + 4) { off(); return; }
        xh.style.display = ''; xh.setAttribute('x1', px); xh.setAttribute('x2', px);
        var thr = Math.round(v);
        T.tip('<b>' + thr + '+ fantasy points</b><br>' + A.rows.filter(function (q) { return !q.none; }).map(function (q) { return '<span style="color:' + COL[q.ix] + '">■</span> ' + T.esc(T.short(q.p.n)) + ' <b>' + pc(surv(q.sorted, thr - 0.5)) + '</b>'; }).join('<br>'), e.clientX, e.clientY);
      });
      box.addEventListener('mouseleave', off);
    }
    function distHead(A) {
      var live = A.rows.filter(function (r) { return !r.none; });
      if (live.length < 2) return live.length ? '<b>' + nm(live[0]) + '</b>: median ' + T.fx(live[0].q[1], 1) + ', 10–90% ' + T.fx(live[0].q[0], 0) + '–' + T.fx(live[0].q[2], 0) + ' FP.' : '';
      var hiC = live.slice().sort(function (a, b) { return b.q[2] - a.q[2]; })[0], loF = live.slice().sort(function (a, b) { return b.q[0] - a.q[0]; })[0];
      var meds = live.map(function (r) { return r.q[1]; }), spread = Math.max.apply(null, meds) - Math.min.apply(null, meds);
      return 'Medians sit ' + T.fx(spread, 1) + ' FP apart; <b>' + nm(hiC) + '</b> has the highest ceiling (90th pct ' + T.fx(hiC.q[2], 0) + ')' +
        (loF !== hiC ? ', <b>' + nm(loF) + '</b> the safest floor (' + T.fx(loF.q[0], 0) + ').' : ' and the safest floor (' + T.fx(loF.q[0], 0) + ').');
    }
    function distBody(A) {
      return UI.legend(A.rows.map(function (r, i) { return [T.short(r.p.n) + (r.none ? ' (no game)' : ''), COL[i]]; })) +
        '<div class="ss-ov" aria-describedby="ss-tb-note"></div><p class="note" id="ss-tb-note">Hover for P(≥ x). Each curve is the share of ' + A.n.toLocaleString() + ' simulated draws in each ' + A.step + '-point bin (lightly smoothed); the players table below has the same numbers.</p>';
    }

    /* ---------- players table ---------- */
    function gameList(r) {
      if (hz === 'g') { var g = nextGame(r.p); return g ? (g.home ? 'vs ' : '@') + g.opp + ' <span class="mu">' + T.day(g.d).slice(4) + '</span>' : '<span class="dn">none</span>'; }
      var gs = T.pgames(r.p, { week: +hz.slice(1) });
      return gs.length ? gs.map(function (g) { return '<span class="' + (g.pp < 0.6 ? 'dn' : '') + '" data-tip="' + T.esc(T.day(g.d) + ' ' + (g.home ? 'vs ' : '@') + g.opp + ' · P(plays) ' + T.pct(g.pp) + (g.b2b ? ' · second night of a back-to-back' : '')) + '">' + (g.home ? '' : '@') + g.opp + (g.b2b ? '<sup>b2b</sup>' : '') + '</span>'; }).join(' ') : '<span class="dn">none</span>';
    }
    function playersTable(A) {
      var pb = mode === 'cat' ? A.most : A.best, k = A.rows.length;
      var rows = A.rows.map(function (r, i) { return { i: i, id: r.id, r: r, eg: r.eg, med: r.none ? null : r.q[1], p10: r.none ? null : r.q[0], p90: r.none ? null : r.q[2], pb: k > 1 ? pb[i] : null, z: r.p.z9 * r.eg }; });
      var cols = [
        { k: 'id', l: 'Player', nosort: true, fmt: function (v, x) { return sw(x.i) + T.plink(x.id) + ' ' + T.stag(x.r.p) + ' <span class="mu">' + x.r.p.t + '</span>' + (x.r.approx ? ' <span class="tag" data-tip="No draw bank for this player: independent normals from his per-game mean and SD.">approx</span>' : ''); } },
        { k: 'gm', l: hz === 'g' ? 'Game' : 'Games', nosort: true, fmt: function (v, x) { return '<span class="ss-gm">' + gameList(x.r) + '</span>'; } },
        { k: 'eg', l: 'Exp G', num: true, d: 1, tip: 'Expected games played: each scheduled game weighted by his P(plays) (' + T.esc(T.meta.inj_feed || '') + ')' },
        { k: 'med', l: 'Median', num: true, d: 1, g: 'ESPN fantasy points', cls: 'b' },
        { k: 'p10', l: '10th', num: true, d: 0, g: 'ESPN fantasy points' },
        { k: 'p90', l: '90th', num: true, d: 0, g: 'ESPN fantasy points' }
      ];
      if (k > 1) cols.push({ k: 'pb', l: mode === 'cat' ? 'Most cats' : 'P(best)', num: true, fmt: function (v) { return pc(v); }, heat: [1 / k, 1], tip: mode === 'cat' ? 'Share of sims in which he leads the most categories of the group (ties split)' : 'Share of sims in which he scores the most of the group (ties split)' });
      return UI.table({ cols: cols, rows: rows, sort: k > 1 ? 'pb' : 'med', href: function (x) { return '#/PLYR/' + x.id; }, dense: true });
    }
    function playersHead(A) {
      var live = A.rows.filter(function (r) { return !r.none; }), out = A.rows.filter(function (r) { return r.none; });
      if (!live.length) return 'No scheduled games ' + hzLabel(hz) + '.';
      if (out.length) return UI.list(out.map(function (r) { return '<b>' + nm(r) + '</b>'; })) + (out.length > 1 ? ' have' : ' has') + ' no game ' + hzLabel(hz) + ': ' + (out.length > 1 ? 'they score' : 'he scores') + ' zero in every sim.';
      var eg = live.map(function (r) { return r.eg; }), lo = Math.min.apply(null, eg), hi = Math.max.apply(null, eg);
      if (hi - lo >= 0.5) { var mx = live.filter(function (r) { return r.eg === hi; })[0]; return '<b>' + nm(mx) + '</b> has the most expected games (' + T.fx(hi, 1) + ' vs ' + T.fx(lo, 1) + ') ' + hzLabel(hz) + '.'; }
      return 'Expected games are close (' + T.fx(lo, 1) + ' to ' + T.fx(hi, 1) + '), so the call rests on per-game output.';
    }

    /* ---------- head to head ---------- */
    function h2hHtml(A) {
      var M2 = mode === 'cat' ? A.pair : A.h2h;
      var head = '<tr><th>Row beats column</th>' + A.rows.map(function (r, i) { return '<th class="n">' + sw(i) + sh(r) + '</th>'; }).join('') + '</tr>';
      var body = A.rows.map(function (r, i) {
        return '<tr><td>' + sw(i) + nm(r) + '</td>' + A.rows.map(function (q, j) {
          if (i === j) return '<td class="n mu">' + D + '</td>';
          var p = mode === 'cat' ? M2[i][j].p : M2[i][j];
          return '<td class="n ht" style="' + UI.heat(p, [0, 0.5, 1]) + '" data-tip="' + T.esc('P(' + r.p.n + (mode === 'cat' ? ' wins more categories than ' : ' outscores ') + q.p.n + ')') + '">' + pc(p) + '</td>'; }).join('') + '</tr>'; }).join('');
      return '<div class="tw"><table class="grid dense ss-h2h"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
        '<p class="note">' + (mode === 'cat' ? 'Pairwise category count over the same draws: ties count half, FG% and FT% by makes above the pool rate.' : 'Share of simulated draws in which the row player scores more than the column player (ties half).') + '</p>';
    }

    /* ---------- 9-cat table (column group per player: expected total and P(best)) ---------- */
    function catTable(A) {
      var k = A.rows.length, rows = A.cats.map(function (c) {
        var lead = 0; c.pb.forEach(function (p, i) { if (p > c.pb[lead]) lead = i; });
        var o = { cat: c.c.l, c: c, lead: c.pb[lead] > 1 / k + 0.02 && !A.rows[lead].none ? lead : -1 };
        c.disp.forEach(function (d, i) { o['v' + i] = d.v; o['m' + i] = d.imp; o['p' + i] = c.pb[i]; });
        return o;
      });
      var cols = [{ k: 'cat', l: 'Category', nosort: true, fmt: function (v, r) { return r.foot ? '<span class="b">' + v + '</span>' : '<span class="b">' + v + '</span>' + (r.c.c.pct ? ' <span class="mu" data-tip="Compared as makes above the pool rate (volume-weighted), not as a bare percentage.">impact</span>' : r.c.c.inv ? ' <span class="mu" data-tip="Turnovers: the lower total wins">lower wins</span>' : ''); } }];
      A.rows.forEach(function (r, i) {
        var g = T.short(r.p.n);
        cols.push({ k: 'v' + i, l: 'Exp', g: g, num: true, nosort: true, fmt: function (v, x) {
          if (x.foot) return x['v' + i];
          return x.c.c.pct ? (v == null ? D : v.toFixed(3).replace(/^0/, '') + ' <span class="mu">' + T.sg(x['m' + i], 1) + '</span>') : T.fx(v, 1); } });
        cols.push({ k: 'p' + i, l: 'P(best)', g: g, num: true, heat: [1 / k, 1], fmt: function (v, x) { return x.foot ? x['p' + i] : '<span' + (x.lead === i ? ' class="b"' : '') + '>' + pc(v) + '</span>'; } });
      });
      cols.push({ k: 'lead', l: 'Leader', nosort: true, fmt: function (v, x) { return x.foot ? (x.lead || '') : v >= 0 ? sw(v) + sh(A.rows[v]) + (x.c.pb[v] < 0.5 ? ' <span class="mu">lean</span>' : '') : '<span class="mu">even</span>'; } });
      var f1 = { foot: 1, cat: 'Category leads', lead: '' }, f2 = { foot: 1, cat: 'Σz × exp. games', lead: '<span class="mu">pool z, not simulated</span>' };
      A.rows.forEach(function (r, i) {
        f1['v' + i] = T.fx(A.lead[i], 1) + ' of 9'; f1['p' + i] = 'most ' + pc(A.most[i]);
        f2['v' + i] = T.sg(r.p.z9 * r.eg, 1); f2['p' + i] = '<span class="mu">' + T.sg(r.p.z9, 1) + '/g</span>';
      });
      return UI.table({ cols: cols, rows: rows, dense: true, foot: [f1, f2] }) +
        '<p class="note">Exp = mean simulated total ' + T.esc(hzLabel(hz)) + '; P(best) = share of sims in which he leads the group in that category (ties split).</p>';
    }
    function catHead(A) {
      var k = A.rows.length, R = recFor(A, 'cat'), W = A.rows[R.w], won = A.cats.filter(function (c) { var l = 0; c.pb.forEach(function (p, i) { if (p > c.pb[l]) l = i; }); return l === R.w && c.pb[l] > 1 / k + 0.02; }).map(function (c) { return c.c.l; });
      if (k < 2) return '';
      return '<b>' + nm(W) + '</b> leads ' + (won.length ? UI.list(won) : 'no category clearly') + '; ' + T.fx(A.lead[R.w], 1) + ' of 9 category leads on average.';
    }

    function methodFold(A) {
      return UI.fold({ label: 'Method', id: 'strt-method', body: '<p class="honest">' + A.n.toLocaleString() + ' correlated draws from the sim bank: teammates in one game share a simulated game; opponents in the same real game are not correlated; each player plays with his availability probability per game (' + T.asof('inj') + '). ' +
        'Projection from latest sim run (through ' + T.day(T.meta.sim_thru, true) + '), not a live model: lineup news after that is only in the availability odds. Sportsbooks beat the sim on points props' +
        (T.meta.head && T.meta.head.books_pts_mse ? ' (books-vs-sim MSE ' + T.fx(T.meta.head.books_pts_mse[0], 1) + ' vs ' + T.fx(T.meta.head.books_pts_mse[1], 1) + ', <span class="retro">RETRO</span>)' : '') + ', so treat close calls as coin flips. ' +
        'Points are ESPN default scoring summed over the horizon\'s simulated games. 9-cat leaders: counting categories by simulated totals (TO: lower wins), FG% and FT% by makes above the pool rate.' +
        (A.rows.some(function (r) { return r.jf < 0.5 && !r.approx; }) ? ' Some players have few true joint draws (see their player page).' : '') + '</p>' });
    }

    /* ---------- paint ---------- */
    function paint(A) {
      if (!A || !alive(root)) return;
      stops.forEach(function (f) { f(); }); stops = [];
      outEl.classList.remove('busy');
      var V = verdict(A), k = A.rows.length, hi = hz === 'g' ? -1 : +String(hz).slice(1), meta = A.n.toLocaleString() + ' sim draws' + (T.W[hi] ? ' ' + T.cupMeta(T.range({ week: hi }).from, T.W[hi].e) : '');
      var html = UI.section({ label: 'The call <i>· ' + (mode === 'cat' ? '9-cat' : 'points') + ' · ' + T.esc(hzLabel(hz)) + '</i>', meta: meta, head: V.head,
        body: verdictBody(A, V) + (mode === 'pts' ? distBody(A) : catTable(A)) + honestLine(), cls: 'ss-call' });
      html += UI.section({ label: 'Players <i>· ' + T.esc(hzLabel(hz)) + '</i>', meta: T.asof('inj'), head: mode === 'pts' && !A.rows.some(function (r) { return r.none; }) ? distHead(A) || playersHead(A) : playersHead(A), body: playersTable(A) });
      if (k > 1) html += UI.fold({ label: 'Head to head', meta: mode === 'cat' ? 'categories won, row beats column' : 'P(row outscores column)', id: 'strt-h2h', open: k > 2, body: h2hHtml(A) });
      if (mode === 'pts') html += UI.fold({ label: '9-cat view', meta: 'expected totals and P(best) by category', id: 'strt-9cat', body: (k > 1 ? '<p class="ss-fh">' + catHead(A) + '</p>' : '') + catTable(A) });
      else html += UI.fold({ label: 'Fantasy points distribution', meta: 'ESPN points ' + T.esc(hzLabel(hz)), id: 'strt-dist', body: '<p class="ss-fh">' + distHead(A) + '</p>' + distBody(A) });
      html += methodFold(A);
      outEl.innerHTML = html;
      var box = outEl.querySelector('.ss-ov');
      if (box) { stops.push(UI.mount(box, function (w) { return overlay(A, w); })); wireOverlay(box, A); }
    }

    drawHead(); drawPick(); compute();
    return function () { st.token++; T.tip(null); stops.forEach(function (f) { f(); }); };
  }

  /* ---------------- css ---------------- */
  function css() {
    if (document.getElementById('css-STRT')) return;
    var s = document.createElement('style'); s.id = 'css-STRT';
    s.textContent = [
      '.v-STRT .ss-sw { display: inline-block; width: 8px; height: 8px; border-radius: 1px; margin-right: 7px; vertical-align: 0; flex: none; }',
      '.v-STRT .ss-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: -6px 0 10px; }',
      '.v-STRT .ss-chip { display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 4px 0 10px; border: 1px solid var(--ln2); border-radius: 3px; font: 500 13px var(--sans); }',
      '.v-STRT .ss-chip .ss-sw { margin-right: 0; }',
      '.v-STRT .ss-chip button { width: 22px; height: 22px; color: var(--mu); font: 14px/22px var(--mono); text-align: center; border-radius: 2px; }',
      '.v-STRT .ss-chip button:hover { color: var(--tx); background: var(--pn2); }',
      '.v-STRT .ss-add { position: relative; }',
      '.v-STRT .ss-add input { width: 200px; height: 28px; }',
      '.v-STRT .ss-res { position: absolute; top: 31px; left: 0; z-index: 30; width: 340px; background: var(--pn); border: 1px solid var(--ln2); border-radius: 3px; box-shadow: var(--shadow); }',
      '.v-STRT .ss-res a { display: flex; justify-content: space-between; gap: 12px; padding: 6px 10px; font-size: 12.5px; }',
      '.v-STRT .ss-res a span.mu { font: 10.5px var(--mono); white-space: nowrap; color: var(--mu); }',
      '.v-STRT .ss-res a.on, .v-STRT .ss-res a:hover { background: var(--pn2); color: var(--tx); }',
      '.v-STRT .ss-none { padding: 8px 10px; font: 11px var(--mono); color: var(--mu); }',
      '.v-STRT .ss-near { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 0 0 12px; }',
      '.v-STRT .ss-near .lab { margin-right: 4px; }',
      '.v-STRT .ss-pick .honest { margin: 0 0 14px; }',
      '.v-STRT .ss-out { transition: opacity .15s; }',
      '.v-STRT .ss-out.busy { opacity: .55; }',
      '.v-STRT .ss-call .inums { font-size: 26px; margin: 2px 0 10px; }',
      '.v-STRT .ss-why { font-size: 13px; color: var(--tx2); margin: 0 0 12px; }',
      '.v-STRT .ss-why a { color: var(--amt); }',
      '.v-STRT .ss-call div.leg { margin: 4px 0 2px; font-size: 11px; color: var(--tx2); }',
      '.v-STRT .ss-ov { width: 100%; min-height: 120px; }',
      '.v-STRT svg.ss-dist { display: block; overflow: visible; }',
      '.v-STRT svg.ss-dist .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-STRT svg.ss-dist .ax { stroke: var(--ln2); shape-rendering: crispEdges; }',
      '.v-STRT svg.ss-dist .tk2 { stroke: var(--ln2); }',
      '.v-STRT svg.ss-dist .tk { font: 10.5px var(--mono); fill: var(--mu); }',
      '.v-STRT svg.ss-dist .tk.mv { fill: var(--tx2); }',
      '.v-STRT svg.ss-dist .at { font: 10.5px var(--mono); fill: var(--mu); }',
      '.v-STRT svg.ss-dist .ln { font: 500 12px var(--sans); fill: var(--tx2); }',
      '.v-STRT svg.ss-dist .xh { stroke: var(--tx2); stroke-width: 1; }',
      '.v-STRT .ss-gm { font: 11.5px var(--mono); color: var(--tx2); }',
      '.v-STRT .ss-gm sup { font-size: 8.5px; color: var(--mu); margin-left: 1px; }',
      '.v-STRT .ss-h2h th .ss-sw { margin-right: 5px; }',
      '.v-STRT .ss-h2h th { text-transform: none; letter-spacing: 0; font: 500 11.5px var(--sans); color: var(--tx2); }',
      '.v-STRT .ss-h2h td { min-width: 90px; }',
      '.v-STRT .ss-h2h { width: auto; min-width: 50%; }',
      '.v-STRT .ss-fh { font: 500 15px/1.35 var(--sans); margin: 4px 0 12px; }',
      '.v-STRT td .b, .v-STRT td.b { font-weight: 600; }',
      '@container pane (max-width: 900px) {',
      '  .v-STRT .ss-add input { width: 150px; }',
      '  .v-STRT .ss-call .inums { font-size: 20px; }',
      '  .v-STRT td[data-k="gm"] { white-space: normal; max-width: 120px; }',
      '}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
