/* STRT — Start / sit. 2–4 players, one horizon (next game or a week). Everything comes from one T.simTotals call over the
   correlated draw bank: fantasy-point distributions, P(best of the group), head-to-head P(A > B) and 9-cat category leaders
   are all read off the same simulated draws (teammates share a simulated game; opponents are not correlated).
   Routes: #/STRT/<pid>/<pid>[/<pid>/<pid>][/GAME|W<i>][/PTS|9CAT]. No args = an example trio near the top-30 line. */
(function () {
  'use strict';
  var COL = ['var(--ac)', 'var(--vio)', 'var(--sun)', 'var(--sky)'], M = T.MINUS, D = T.DASH, N = 4000, MAXP = 4;
  var RATE = null;   // pool FG% / FT% (keyed by build), for the "makes above pool rate" category impact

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
  function nice(x) { var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / e; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e; }
  function pc(p) { return p == null ? D : p > 0 && p < 0.005 ? '<1%' : p > 0.995 && p < 1 ? '>99%' : T.pct(p); }
  function sorted(a) { return Float64Array.from(a).sort(); }
  function surv(s, x) {   // P(X >= x) from a sorted array
    var lo = 0, hi = s.length; while (lo < hi) { var m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; }
    return (s.length - lo) / s.length;
  }
  function hzLabel(hz) {
    if (hz === 'g') return 'next game';
    var cw = Math.max(0, T.week()), i = +String(hz).slice(1); return i === cw ? 'this week' : T.weekLabel(i);
  }
  function hzList() {
    var cw = Math.max(0, T.week()), out = [['g', 'NEXT GAME']];
    T.W.forEach(function (w, i) { if (i >= cw) out.push(['w' + i, i === cw ? 'THIS WEEK' : i === cw + 1 ? 'NEXT WEEK' : '+' + (i - cw) + ' WK']); });
    return out;
  }
  function nextGame(p) { var g = T.pgames(p, { from: T.today() })[0]; return g || null; }

  /* ---------------- the page ---------------- */
  function page(root, args, ctx) {
    var ids = [], hz = 'w' + Math.max(0, T.week()), mode = 'pts', example = false;
    args.forEach(function (a) {
      var n = +a, u = String(a).toUpperCase(), m;
      if (n && T.P[n]) { if (ids.indexOf(n) < 0 && ids.length < MAXP) ids.push(n); }
      else if (u === 'GAME' || u === 'NEXT' || u === 'G') hz = 'g';
      else if ((m = /^W(\d+)$/.exec(u)) && T.W[+m[1]]) hz = 'w' + (+m[1]);
      else if (u === 'PTS' || u === 'FP') mode = 'pts';
      else if (u === '9CAT' || u === 'CAT') mode = 'cat';
    });
    if (!ids.length) { example = true; ids = T.POOL.slice(24).filter(function (p) { var s = T.status(p); return (!s || s.s === 'PRB' || s.s === 'DTD') && T.expGames(p, { week: Math.max(0, T.week()) }) >= 0.6; }).slice(0, 3).map(function (p) { return p.id; });
      if (!ids.length) ids = T.POOL.slice(24, 27).map(function (p) { return p.id; }); }

    var st = { token: 0, cache: null, key: '' }, cleanups = [];
    function toks() { return [hz === 'g' ? 'GAME' : 'W' + hz.slice(1), mode === 'cat' ? '9CAT' : 'PTS']; }
    function href(list) { return T.href('STRT', list.concat(toks())); }
    function setUrl() { if (!example) ctx.replace(href(ids)); }

    root.innerHTML = T.head('Start / sit', 'STRT', T.asof('proj') + ' ' + T.asof('draws'), '') +
      '<div class="ss-pick"></div><div class="ss-out"></div>';
    var pickEl = root.querySelector('.ss-pick'), outEl = root.querySelector('.ss-out');

    function drawPick() {
      var chips = ids.map(function (id, i) {
        var p = T.P[id];
        return '<span class="ss-chip" style="--c:' + COL[i] + '"><i></i>' + T.logo(p.t) + '<a href="#/PLYR/' + id + '">' + T.esc(p.n) + '</a>' + T.stag(p) +
          '<button type="button" data-rm="' + id + '" title="Remove" aria-label="Remove ' + T.esc(p.n) + '">×</button></span>';
      }).join('');
      var near = '';
      if (ids.length < 2) {   // single player: suggest the nearest-ranked players
        var p0 = T.P[ids[0]], ix = T.POOL.indexOf(p0);
        near = '<div class="ss-near"><span class="lab">COMPARE WITH</span>' + T.POOL.slice(Math.max(0, ix - 3), ix + 4).filter(function (p) { return p.id !== p0.id; }).map(function (p) {
          return '<a class="chip" href="' + href(ids.concat([p.id])) + '">' + T.esc(T.short(p.n)) + '</a>'; }).join('') + '</div>';
      }
      pickEl.innerHTML = '<div class="ss-bar"><div class="ss-chips">' + chips +
        '<span class="ss-add"><input class="in" type="text" autocomplete="off" spellcheck="false" ' + (ids.length >= MAXP ? 'disabled placeholder="max ' + MAXP + ' players"' : 'placeholder="add a player…"') + ' aria-label="Add a player"><div class="ss-res" hidden></div></span></div>' +
        '<div class="ss-ctl">' + T.seg('hz', hz, hzList()) + T.seg('mode', mode, [['pts', 'POINTS'], ['cat', '9-CAT']]) + '</div></div>' + near +
        (example ? '<div class="honest"><b>Example:</b> three healthy players just outside the top 25 in ESPN points. Add players with the box above, or type <b>A vs B</b> in the command line.</div>' : '');
      wireSearch();
    }
    function wireSearch() {
      var inp = pickEl.querySelector('input'), res = pickEl.querySelector('.ss-res'), hits = [], hi = 0;
      if (!inp || inp.disabled) return;
      function show() {
        hits = find(inp.value, ids.map(Number)); hi = 0;
        res.innerHTML = hits.map(function (p, i) {
          return '<a href="#" data-i="' + i + '" class="' + (i ? '' : 'on') + '"><span>' + T.logo(p.t) + ' ' + T.esc(p.n) + '</span><span class="mu">' + p.t + ' · ' + T.esc(p.pos || '') + ' · ' + T.fx(p.fp, 1) + ' FP</span></a>'; }).join('') ||
          (inp.value.trim() ? '<div class="empty">No player matches.</div>' : '');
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
      var b = e.target.closest('.seg button');
      if (b && root.contains(b)) {
        var kind = b.parentNode.getAttribute('data-seg'), v = b.getAttribute('data-v');
        if (kind === 'hz' && v !== hz) { hz = v; example = false; }
        else if (kind === 'mode' && v !== mode) mode = v;
        else return;
        Array.prototype.forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); });
        setUrl(); compute();
      }
    });

    /* ---------- compute: one simTotals over the chosen horizon ---------- */
    function compute() {
      var tk = ++st.token, key = ids.join(',') + '|' + hz + '|' + T.meta.built;
      if (st.cache && st.key === key) { paint(); return; }
      outEl.innerHTML = '<div class="ld"><i></i><i></i><i></i><span>Simulating ' + N.toLocaleString() + ' correlated draws</span></div>';
      var o = { n: N, seed: 1 };
      if (hz === 'g') { o.games = {}; ids.forEach(function (id) { var g = nextGame(T.P[id]); o.games[id] = g ? [g.i] : []; }); o.remaining = false; }
      else o.week = +hz.slice(1);
      setTimeout(function () {
        T.simTotals(ids, o).then(function (S) {
          if (tk !== st.token || !alive(root)) return;
          st.cache = analyze(S); st.key = key; paint();
        }).catch(function (e) { if (alive(root)) outEl.innerHTML = '<div class="empty">Simulation failed: ' + T.esc(e.message) + '</div>'; });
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
      /* histogram on the common points axis */
      var live = rows.filter(function (r) { return !r.none; }), lo = Infinity, hi = -Infinity;
      live.forEach(function (r) { lo = Math.min(lo, r.q[3]); hi = Math.max(hi, r.q[4]); });
      if (!live.length) { lo = 0; hi = 10; }
      var step = nice((hi - lo) / 34) || 1; lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step + step;
      var nb = Math.round((hi - lo) / step);
      rows.forEach(function (r) {
        var h = new Float64Array(nb); for (var q = 0; q < n; q++) { var b = Math.floor((r.fp[q] - lo) / step); if (b >= 0 && b < nb) h[b]++; }
        var sm = new Float64Array(nb), ker = [0.06, 0.24, 0.4, 0.24, 0.06];   // smooth, then to a density (area 1)
        for (var b2 = 0; b2 < nb; b2++) { var s = 0; for (var d = -2; d <= 2; d++) { var bb = b2 + d; if (bb >= 0 && bb < nb) s += h[bb] * ker[d + 2]; } sm[b2] = s / (n * step); }
        r.h = sm;
      });
      return { n: n, S: S, rows: rows, best: best.map(function (x) { return x / n; }), h2h: h2h, cats: cats, lead: lead.map(function (x) { return x / n; }), most: most.map(function (x) { return x / n; }), pair: pair, lo: lo, hi: hi, step: step, nb: nb };
    }

    /* ---------- recommendation ---------- */
    function recFor(A, m) {
      var rows = A.rows, k = rows.length, pb = m === 'cat' ? A.most : A.best, order = rows.map(function (r, i) { return i; }).sort(function (a, b) { return pb[b] - pb[a] || rows[b].mean - rows[a].mean; });
      var w = order[0], r = order[1], hp = k > 1 ? (m === 'cat' ? A.pair[w][r].p : A.h2h[w][r]) : null;
      return { w: w, r: r, pb: pb[w], hp: hp, toss: k > 1 && hp < 0.55 };
    }
    function recHtml(A) {
      var rows = A.rows, k = rows.length, R = recFor(A, mode), O = recFor(A, mode === 'cat' ? 'pts' : 'cat'), W = rows[R.w];
      if (k < 2) return T.panel({ title: 'Recommendation', code: 'STRT', right: T.asof('proj'), body: '<div class="ss-rec"><div class="ss-big" style="color:' + COL[0] + '">' + T.esc(W.p.n) + '</div><div class="ss-why">Add a second player to compare. Median ' + T.fx(W.q[1], 1) + ' fantasy points over ' + hzLabel(hz) + ' (10–90%: ' + T.fx(W.q[0], 0) + ' to ' + T.fx(W.q[2], 0) + ').</div></div>' });
      var Rn = rows[R.r], txt, pairTxt;
      if (mode === 'cat') {
        var pr = A.pair[R.w][R.r];
        pairTxt = 'Wins more 9-cat categories than ' + T.esc(T.short(Rn.p.n)) + ' in <b>' + pc(R.hp) + '</b> of sims (expected ' + T.fx(pr.ex, 1) + '–' + T.fx(9 - pr.ex, 1) + ' categories)' + (k > 2 ? '; has the most category leads of all ' + k + ' in ' + pc(R.pb) : '') + '.';
      } else {
        pairTxt = 'Outscores ' + T.esc(T.short(Rn.p.n)) + ' in <b>' + pc(R.hp) + '</b> of sims' + (k > 2 ? ' and is the best of all ' + k + ' in ' + pc(R.pb) : '') + '. Median ' + T.fx(W.q[1], 1) + ' vs ' + T.fx(Rn.q[1], 1) + ' (' + T.sg(W.q[1] - Rn.q[1], 1) + ').';
      }
      var allNone = rows.every(function (r) { return r.none; });
      var verdict = allNone ? 'NO GAMES' : R.toss ? 'TOSS-UP' : 'START';
      var alt = O.w !== R.w && !allNone ? '<div class="ss-alt">The ' + (mode === 'cat' ? 'points' : '9-cat') + ' view picks <b style="color:' + COL[O.w] + '">' + T.esc(T.short(rows[O.w].p.n)) + '</b> instead (' + pc(O.hp) + ' head-to-head). The two scoring views disagree.</div>' : '';
      txt = '<div class="ss-rec"><div class="ss-v"><span class="lab">' + verdict + '</span><span class="ss-big" style="color:' + COL[R.w] + '">' + T.esc(W.p.n) + '</span>' +
        '<span class="ss-pp"><b>' + pc(R.hp) + '</b><span class="lab">' + (mode === 'cat' ? 'WINS MORE CATS' : 'OUTSCORES') + ' ' + T.esc(T.short(Rn.p.n).toUpperCase()) + '</span></span></div>' +
        '<div class="ss-why">' + (allNone ? 'None of these players has a scheduled game in this horizon.' : (R.toss ? 'Too close to call: <b>' + T.esc(T.short(W.p.n)) + '</b> leans, but only ' + pc(R.hp) + ' head-to-head. Decide on matchup, minutes and news. ' : '') + pairTxt) + '</div>' + alt + '</div>';
      return T.panel({ title: 'Recommendation · ' + hzLabel(hz), code: mode === 'cat' ? '9-CAT' : 'POINTS', right: T.asof('proj'), body: txt });
    }

    /* ---------- distribution overlay ---------- */
    function overlay(A) {
      var W = 760, H = 190, L = 10, Rr = 10, T0 = 12, B = 22 + A.rows.length * 14, ph = H - T0 - 22 + 22, x0 = A.lo, x1 = A.lo + A.nb * A.step, sp = x1 - x0;
      var X = function (v) { return L + (v - x0) / sp * (W - L - Rr); };
      var plotB = T0 + 150, tot = plotB + 22 + A.rows.length * 14 + 6;
      var mxd = 1e-9; A.rows.forEach(function (r) { if (!r.none) for (var i = 0; i < r.h.length; i++) if (r.h[i] > mxd) mxd = r.h[i]; });
      var s = '<svg class="ss-dist" viewBox="0 0 ' + W + ' ' + tot + '" preserveAspectRatio="xMidYMid meet">', ts = nice(sp / 7), v;
      for (v = Math.ceil(x0 / ts) * ts; v <= x1 + 1e-9; v += ts) s += '<line class="gl" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + T0 + '" y2="' + plotB + '"/><text class="tk" x="' + X(v).toFixed(1) + '" y="' + (plotB + 13) + '" text-anchor="middle">' + (Math.round(v * 10) / 10) + '</text>';
      s += '<line class="ax" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + plotB + '" y2="' + plotB + '"/>';
      A.rows.forEach(function (r, ix) {
        var c = COL[ix];
        if (r.none) return;
        var pts = [], i; for (i = 0; i < r.h.length; i++) pts.push(X(x0 + (i + 0.5) * A.step).toFixed(1) + ' ' + (plotB - r.h[i] / mxd * (plotB - T0 - 6)).toFixed(1));
        s += '<path d="M' + X(x0).toFixed(1) + ' ' + plotB + 'L' + pts.join('L') + 'L' + X(x1).toFixed(1) + ' ' + plotB + 'Z" fill="' + c + '" fill-opacity=".14" stroke="' + c + '" stroke-width="1.5" stroke-linejoin="round"/>';
        s += '<line x1="' + X(r.q[1]).toFixed(1) + '" x2="' + X(r.q[1]).toFixed(1) + '" y1="' + (T0 + 4) + '" y2="' + plotB + '" stroke="' + c + '" stroke-dasharray="3 3" stroke-opacity=".8"/>';
      });
      /* lanes: 10–90% band + median tick, same x scale */
      A.rows.forEach(function (r, ix) {
        var y = plotB + 24 + ix * 14, c = COL[ix];
        if (r.none) { s += '<text class="tk" x="' + L + '" y="' + (y + 3) + '">' + T.esc(T.short(r.p.n)) + ': no games in this horizon</text>'; return; }
        s += '<line x1="' + X(r.q[0]).toFixed(1) + '" x2="' + X(r.q[2]).toFixed(1) + '" y1="' + y + '" y2="' + y + '" stroke="' + c + '" stroke-width="4" stroke-opacity=".5"/>' +
          '<line x1="' + X(r.q[1]).toFixed(1) + '" x2="' + X(r.q[1]).toFixed(1) + '" y1="' + (y - 5) + '" y2="' + (y + 5) + '" stroke="' + c + '" stroke-width="2"/>';
      });
      s += '<line class="xh" x1="0" x2="0" y1="' + T0 + '" y2="' + plotB + '" style="display:none"/><rect class="hit" x="' + L + '" y="0" width="' + (W - L - Rr) + '" height="' + plotB + '" fill="transparent"/></svg>';
      return s;
    }
    function wireOverlay(el, A) {
      var svg = el.querySelector('svg.ss-dist'); if (!svg) return;
      var vb = svg.viewBox.baseVal, xh = svg.querySelector('.xh'), L = 10, Rr = 10, sp = A.nb * A.step;
      svg.addEventListener('mousemove', function (e) {
        var r = svg.getBoundingClientRect(), sc = Math.min(r.width / vb.width, r.height / vb.height), offx = (r.width - vb.width * sc) / 2;
        var px = (e.clientX - r.left - offx) / sc, v = A.lo + (px - L) / (vb.width - L - Rr) * sp;
        if (v < A.lo || v > A.lo + sp) { xh.style.display = 'none'; T.tip(null); return; }
        xh.style.display = ''; xh.setAttribute('x1', px); xh.setAttribute('x2', px);
        var thr = Math.round(v);
        T.tip('<b>' + thr + '+ fantasy points</b><br>' + A.rows.filter(function (q) { return !q.none; }).map(function (q) { return '<span style="color:' + COL[q.ix] + '">■</span> ' + T.esc(T.short(q.p.n)) + ' <b>' + pc(surv(q.sorted, thr - 0.5)) + '</b>'; }).join('<br>'), e.clientX, e.clientY);
      });
      svg.addEventListener('mouseleave', function () { xh.style.display = 'none'; T.tip(null); });
    }

    /* ---------- player table ---------- */
    function gameList(r) {
      if (hz === 'g') { var g = nextGame(r.p); return g ? (g.home ? 'vs ' : '@') + g.opp + ' <span class="dim">' + T.day(g.d).slice(4) + '</span>' : '<span class="dn">none</span>'; }
      var gs = T.pgames(r.p, { week: +hz.slice(1) });
      return gs.length ? gs.map(function (g) { return '<span class="' + (g.pp < 0.6 ? 'dn' : g.b2b ? 'sun' : '') + '" data-tip="' + T.esc(T.day(g.d) + ' ' + (g.home ? 'vs ' : '@') + g.opp + ' · P(plays) ' + T.pct(g.pp) + (g.b2b ? ' · second night of a back-to-back' : '')) + '">' + (g.home ? '' : '@') + g.opp + '</span>'; }).join(' ') : '<span class="dn">none</span>';
    }
    function playersHtml(A) {
      var pb = mode === 'cat' ? A.most : A.best;
      var tb = '<table class="grid dense ss-tb"><thead><tr><th>Player</th><th>Games</th><th class="n">Exp G</th><th class="n">Median</th><th class="n">10–90%</th><th class="n">' + (mode === 'cat' ? 'Most cats' : 'P(best)') + '</th></tr></thead><tbody>' +
        A.rows.map(function (r, i) {
          return '<tr><td><i class="ss-dot" style="background:' + COL[i] + '"></i>' + T.plink(r.id) + ' ' + T.stag(r.p) + ' <span class="mu">' + r.p.t + '</span>' + (r.approx ? ' <span class="tag am" data-tip="No draw bank for this player: independent normals from his per-game mean and SD.">APPROX</span>' : '') + '</td>' +
            '<td class="ss-gm">' + gameList(r) + '</td><td class="n">' + T.fx(r.eg, 1) + '</td><td class="n b">' + T.fx(r.q[1], 1) + '</td><td class="n mu">' + T.fx(r.q[0], 0) + '–' + T.fx(r.q[2], 0) + '</td>' +
            '<td class="n"><span class="ss-pbv">' + pc(pb[i]) + '</span><i class="ss-pbb" style="width:' + (pb[i] * 100).toFixed(0) + '%;background:' + COL[i] + '"></i></td></tr>'; }).join('') + '</tbody></table>';
      return T.panel({ title: 'Players · ' + hzLabel(hz), code: 'PTS', right: '<span data-tip="Fantasy points under ESPN default scoring, summed over the horizon\'s simulated games.">ESPN pts</span>', body: tb, flush: true });
    }
    function h2hHtml(A) {
      var k = A.rows.length; if (k < 2) return '';
      var M2 = mode === 'cat' ? A.pair : A.h2h;
      var head = '<tr><th></th>' + A.rows.map(function (r, i) { return '<th class="n" style="color:' + COL[i] + '">' + T.esc(T.short(r.p.n).split(' ').slice(-1)[0]) + '</th>'; }).join('') + '</tr>';
      var body = A.rows.map(function (r, i) {
        return '<tr><th style="color:' + COL[i] + '">' + T.esc(T.short(r.p.n)) + '</th>' + A.rows.map(function (q, j) {
          if (i === j) return '<td class="n dim">' + D + '</td>';
          var p = mode === 'cat' ? M2[i][j].p : M2[i][j];
          return '<td class="n" style="' + T.heat(p - 0.5, 0.5) + '" data-tip="' + T.esc('P(' + r.p.n + (mode === 'cat' ? ' wins more categories than ' : ' outscores ') + q.p.n + ')') + '">' + pc(p) + '</td>'; }).join('') + '</tr>'; }).join('');
      return T.panel({ title: 'Head to head', code: mode === 'cat' ? 'CAT' : 'PTS', right: 'row beats column', body: '<table class="grid dense ss-h2h"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>' +
        '<div class="note">' + (mode === 'cat' ? 'Pairwise category count over the same draws: ties count half, FG% and FT% by makes above the pool rate.' : 'Share of simulated draws in which the row player scores more than the column player (ties half).') + '</div>', flush: true });
    }

    /* ---------- 9-cat panel ---------- */
    function catsHtml(A) {
      var k = A.rows.length, head1 = '<tr><th rowspan="2">Category</th>' + A.rows.map(function (r, i) { return '<th colspan="2" class="ss-cph" style="color:' + COL[i] + ';border-color:' + COL[i] + '">' + T.esc(T.short(r.p.n)) + '</th>'; }).join('') + '<th rowspan="2">Leader</th></tr>';
      var head2 = '<tr>' + A.rows.map(function () { return '<th class="n">Exp</th><th class="n">P(best)</th>'; }).join('') + '</tr>';
      var body = A.cats.map(function (c) {
        var lead = 0; c.pb.forEach(function (p, i) { if (p > c.pb[lead]) lead = i; });
        var sure = c.pb[lead] >= 0.5 + (k > 2 ? 0 : 0.0);
        return '<tr><td class="b">' + c.c.l + (c.c.pct ? ' <span class="dim" data-tip="Compared as makes above the pool rate (volume-weighted), not as a bare percentage.">impact</span>' : '') + '</td>' + c.disp.map(function (d, i) {
          var val = c.c.pct ? (d.v == null ? D : d.v.toFixed(3).replace(/^0/, '') + ' <span class="mu">' + T.sg(d.imp, 1) + '</span>') : T.fx(d.v, c.c.k === 'tov' || c.c.k === 'pts' || c.c.k === 'reb' || c.c.k === 'ast' ? 1 : 1);
          var isL = i === lead && A.rows[i] && !A.rows[i].none && c.pb[i] > 1 / k + 0.02;
          return '<td class="n' + (isL ? ' b' : '') + '">' + val + '</td><td class="n ss-pc' + (isL ? ' lead' : '') + '" style="--w:' + (c.pb[i] * 100).toFixed(0) + '%;--c:' + COL[i] + '">' + pc(c.pb[i]) + '</td>'; }).join('') +
          '<td>' + (c.pb[lead] > 1 / k + 0.02 ? '<span style="color:' + COL[lead] + '">' + T.esc(T.short(A.rows[lead].p.n)) + '</span> <span class="mu">' + (sure ? '' : 'lean') + '</span>' : '<span class="dim">even</span>') + '</td></tr>'; }).join('');
      var foot = '<tr class="ss-ft"><td class="b">Category leads</td>' + A.rows.map(function (r, i) { return '<td class="n b" colspan="2" style="color:' + COL[i] + '">' + T.fx(A.lead[i], 1) + ' of 9 · most in ' + pc(A.most[i]) + '</td>'; }).join('') + '<td></td></tr>';
      var zrow = '<tr class="ss-ft"><td class="b">Σz × exp. games</td>' + A.rows.map(function (r, i) { var wk = r.p.z9 * r.eg; return '<td class="n" colspan="2">' + T.sg(wk, 1) + ' <span class="mu">(' + T.sg(r.p.z9, 1) + '/g)</span></td>'; }).join('') + '<td class="mu">pool z, not simulated</td></tr>';
      return T.panel({ title: '9-cat view · ' + hzLabel(hz), code: '9CAT', right: 'exp = mean simulated total · TO: lower wins',
        body: '<div class="ss-scroll"><table class="grid dense ss-cat"><thead>' + head1 + head2 + '</thead><tbody>' + body + foot + zrow + '</tbody></table></div>', flush: true });
    }

    /* ---------- paint ---------- */
    function paint() {
      var A = st.cache; if (!A || !alive(root)) return;
      var leg = A.rows.map(function (r, i) { return '<span style="color:' + COL[i] + '"><i style="background:' + COL[i] + '"></i>' + T.esc(T.short(r.p.n)) + ' <b>' + (r.none ? 'no games' : T.fx(r.q[1], 1)) + '</b></span>'; }).join('');
      var dist = T.panel({ title: 'Fantasy points · ' + hzLabel(hz), code: 'DIST', right: A.n.toLocaleString() + ' draws · hover for P(≥ x)',
        body: '<div class="ss-leg">' + leg + '</div><div class="ss-ov">' + overlay(A) + '</div><div class="note ss-n">Curves: simulated distribution of ESPN fantasy points (equal-area density). Dashed line and lane tick = median; lane bar = 10–90% band.</div>' });
      var honest = '<div class="honest"><b>Method.</b> ' + A.n.toLocaleString() + ' correlated draws from the sim bank: teammates in one game share a simulated game; opponents in the same real game are not correlated; each player plays with his availability probability per game (' + T.asof('inj') + '). ' +
        '<b>Projections come from the latest sim run (through ' + T.day(T.meta.sim_thru, true) + ')</b>, not a live model: lineup news after that is only in the availability odds. Sportsbooks beat the sim on points props (books-vs-sim MSE ' + (T.meta.head && T.meta.head.books_pts_mse ? T.fx(T.meta.head.books_pts_mse[0], 1) + ' vs ' + T.fx(T.meta.head.books_pts_mse[1], 1) + ', <span class="retro">RETRO</span>' : 'see CALB') + '), so treat close calls as coin flips.' +
        (A.rows.some(function (r) { return r.jf < 0.5 && !r.approx; }) ? ' Some players have few true joint draws (see PLYR).' : '') + '</div>';
      outEl.innerHTML = recHtml(A) + '<div class="ss-g ss-g1">' + dist + '<div class="ss-col">' + playersHtml(A) + h2hHtml(A) + '</div></div>' + catsHtml(A) + honest;
      wireOverlay(outEl, A);
    }

    drawPick(); compute();
    return function () { st.token++; T.tip(null); };
  }

  /* ---------------- css ---------------- */
  function css() {
    if (document.getElementById('css-STRT')) return;
    var s = document.createElement('style'); s.id = 'css-STRT';
    s.textContent = [
      '.v-STRT .ss-bar { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 10px; }',
      '.v-STRT .ss-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; flex: 1 1 420px; }',
      '.v-STRT .ss-chip { display: inline-flex; align-items: center; gap: 7px; height: 26px; padding: 0 4px 0 9px; border: 1px solid var(--ln2); background: var(--pn); font: 600 12px var(--sans); }',
      '.v-STRT .ss-chip > i { width: 8px; height: 8px; background: var(--c); }',
      '.v-STRT .ss-chip button { width: 20px; height: 20px; color: var(--mu); font: 14px/20px var(--mono); text-align: center; }',
      '.v-STRT .ss-chip button:hover { color: var(--dn); background: var(--pn2); }',
      '.v-STRT .ss-add { position: relative; }',
      '.v-STRT .ss-add input { width: 190px; height: 26px; }',
      '.v-STRT .ss-res { position: absolute; top: 28px; left: 0; z-index: 30; width: 340px; background: var(--pn); border: 1px solid var(--ln2); box-shadow: 0 18px 40px #000a; }',
      '.v-STRT .ss-res a { display: flex; justify-content: space-between; gap: 12px; padding: 5px 10px; font-size: 12px; border-left: 2px solid transparent; }',
      '.v-STRT .ss-res a span.mu { font: 10.5px var(--mono); white-space: nowrap; }',
      '.v-STRT .ss-res a.on, .v-STRT .ss-res a:hover { background: var(--pn2); border-left-color: var(--ac); color: var(--tx); }',
      '.v-STRT .ss-ctl { display: flex; gap: 10px; flex-wrap: wrap; }',
      '.v-STRT .ss-near { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: -2px 0 10px; }',
      '.v-STRT .ss-near .chip { text-decoration: none; }',
      '.v-STRT .ss-near .chip:hover { color: var(--bg); background: var(--ac); }',
      '.v-STRT .ss-rec { display: grid; gap: 6px; }',
      '.v-STRT .ss-v { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; }',
      '.v-STRT .ss-v .lab { color: var(--ac); }',
      '.v-STRT .ss-big { font: 600 30px/1.05 var(--sans); letter-spacing: -.02em; }',
      '.v-STRT .ss-pp { margin-left: auto; display: flex; align-items: baseline; gap: 8px; }',
      '.v-STRT .ss-pp b { font: 600 30px/1 var(--mono); letter-spacing: -.03em; }',
      '.v-STRT .ss-why { font-size: 13px; color: var(--tx2); max-width: 980px; }',
      '.v-STRT .ss-why b { color: var(--tx); }',
      '.v-STRT .ss-alt { font: 11.5px var(--mono); color: var(--sun); }',
      '.v-STRT .pn { margin-bottom: 10px; }',
      '.v-STRT .ss-g { display: grid; gap: 10px; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); align-items: start; }',
      '.v-STRT .ss-g > .pn, .v-STRT .ss-col > .pn { margin-bottom: 0; }',
      '.v-STRT .ss-g { margin-bottom: 10px; }',
      '.v-STRT .ss-col { display: grid; gap: 10px; min-width: 0; }',
      '.v-STRT .ss-leg { display: flex; gap: 18px; flex-wrap: wrap; font: 11.5px var(--mono); margin-bottom: 6px; }',
      '.v-STRT .ss-leg i { display: inline-block; width: 8px; height: 8px; margin-right: 6px; }',
      '.v-STRT .ss-leg b { color: var(--tx); font-weight: 600; margin-left: 4px; }',
      '.v-STRT .ss-ov { width: 100%; }',
      '.v-STRT svg.ss-dist { max-height: 300px; }',
      '.v-STRT svg.ss-dist { width: 100%; height: auto; display: block; overflow: visible; }',
      '.v-STRT svg.ss-dist .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-STRT svg.ss-dist .ax { stroke: var(--ln2); }',
      '.v-STRT svg.ss-dist .tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-STRT svg.ss-dist .xh { stroke: var(--tx2); stroke-dasharray: 2 2; }',
      '.v-STRT .ss-n { margin-bottom: 0; }',
      '.v-STRT .ss-dot { display: inline-block; width: 7px; height: 7px; margin-right: 7px; }',
      '.v-STRT .ss-gm { font: 11px var(--mono); max-width: 190px; overflow: hidden; text-overflow: ellipsis; color: var(--tx2); }',
      '.v-STRT .ss-tb td:last-child { position: relative; min-width: 84px; }',
      '.v-STRT .ss-pbv { position: relative; z-index: 1; }',
      '.v-STRT .ss-pbb { position: absolute; left: 8px; bottom: 3px; height: 2px; max-width: calc(100% - 16px); opacity: .85; }',
      '.v-STRT .ss-h2h th { text-transform: none; letter-spacing: 0; font: 600 11px var(--mono); }',
      '.v-STRT .ss-h2h td { height: 28px; }',
      '.v-STRT .ss-col .note { padding: 0 10px 8px; }',
      '.v-STRT .ss-scroll { overflow-x: auto; }',
      '.v-STRT table.ss-cat th { text-transform: none; letter-spacing: 0; }',
      '.v-STRT table.ss-cat th.ss-cph { text-align: center; font: 600 11.5px var(--sans); border-bottom: 2px solid; }',
      '.v-STRT table.ss-cat td.ss-pc { position: relative; min-width: 62px; z-index: 0; }',
      '.v-STRT table.ss-cat td.ss-pc::before { content: ""; position: absolute; left: 0; bottom: 0; height: 100%; width: var(--w); background: var(--c); opacity: .13; z-index: -1; }',
      '.v-STRT table.ss-cat td.ss-pc.lead { color: var(--tx); font-weight: 600; }',
      '.v-STRT table.ss-cat td.ss-pc.lead::before { opacity: .3; }',
      '.v-STRT table.ss-cat tr.ss-ft td { background: var(--bg); border-top: 1px solid var(--ln2); font: 12px var(--mono); }',
      '.v-STRT table.ss-cat tr.ss-ft td.b:first-child { font-family: var(--sans); font-size: 12px; }',
      '@container pane (max-width: 900px) {',
      '  .v-STRT .ss-g { grid-template-columns: minmax(0, 1fr); }',
      '  .v-STRT .ss-big { font-size: 22px; }',
      '  .v-STRT .ss-pp b { font-size: 22px; }',
      '  .v-STRT .ss-add input { width: 150px; }',
      '  .v-STRT .ss-gm { max-width: 120px; }',
      '}',
      '@media (max-width: 1100px) { .v-STRT .ss-g { grid-template-columns: minmax(0, 1fr); } }'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
