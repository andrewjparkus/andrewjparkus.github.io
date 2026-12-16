/* MTCH — H2H matchup simulator, 9-cat and points. Two rosters (up to 13 each) go through T.simWeek on the correlated draw bank.
   Page (6 Dec, HT3 idiom): header with 9-cat / Points tabs and the week control; the result section leads (win probability
   and expected score, swing categories named in the headline), then category win odds as one diverging bar list beside the
   score-margin histogram (9-cat), or the points-margin histogram beside both totals distributions (points); folds for player
   contributions, categories won and the method; the roster editors sit below. Rosters persist in localStorage `ft.mtch`
   (and in the route when short). The sim runs progressively (500 → 2,000 → 6,000 draws), one chunk per tick, so the UI
   never freezes; the last finished result is kept (keyed by build, rosters and week) so a tab switch does not re-simulate.
   Routes: #/MTCH[/<pids,>/<pids,>][/W<i>][/PTS|9CAT]. */
(function () {
  'use strict';
  var CA = 'var(--am)', CB = 'var(--vio)', CT = 'var(--bar)', D = T.DASH, MAXR = 13, LEVELS = [500, 2000, 6000], KEY = 'ft.mtch';
  var LAST = { key: '', res: null };

  css();

  T.view('MTCH', {
    name: 'Matchup', desc: 'Head-to-head matchup simulator: 9-cat and points, two rosters, correlated draws',
    render: function (root, args, ctx) { return page(root, args, ctx); }
  });

  /* ---------------- helpers ---------------- */
  function alive(el) { return el && document.body.contains(el); }
  function find(q, skip) { return T.findPlayers(q, { skip: skip }); }
  function pc(p) { return p == null || p !== p ? D : p > 0 && p < 0.005 ? '<1%' : p > 0.995 && p < 1 ? '>99%' : T.pct(p); }
  function fmtCat(c, v) { return v == null || v !== v ? D : c.pct ? v.toFixed(3).replace(/^0/, '') : v.toFixed(1); }
  function sorted(a) { return Float64Array.from(a).sort(); }
  function surv(s, x) { var lo = 0, hi = s.length; while (lo < hi) { var m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; } return (s.length - lo) / s.length; }
  function wkList() {
    var cw = Math.max(0, T.week()), out = [];
    T.W.forEach(function (w, i) { if (i >= cw) out.push(['w' + i, i === cw ? 'This week' : i === cw + 1 ? 'Next week' : '+' + (i - cw) + ' wk']); });
    return out;
  }
  function wkName(w) { var cw = Math.max(0, T.week()); return w === cw ? 'this week' : w === cw + 1 ? 'next week' : 'week of ' + T.weekLabel(w); }
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && Array.isArray(o.a) && Array.isArray(o.b) ? o : null; } catch (e) { return null; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function clean(list) { var seen = {}; return (list || []).map(Number).filter(function (id) { if (!T.P[id] || seen[id]) return false; seen[id] = 1; return true; }); }
  function sw(c) { return '<i class="ms-sw" style="background:' + c + '" aria-hidden="true"></i>'; }
  function signed(k) { return k > 0 ? '+' + k : k < 0 ? T.MINUS + Math.abs(k) : '0'; }

  /* column chart (SVG at pixel width): bins [{lab, p (share of sims), c (fill), tip}], xlab; y axis = % of sims */
  function colsSvg(o, w) {
    var bins = o.bins, n = bins.length, W = Math.max(280, w), L = 40, Rr = 8, T0 = 18, PH = o.h || 170, plotB = T0 + PH, tot = plotB + 40;
    var mx = 1e-9; bins.forEach(function (b) { if (b.p > mx) mx = b.p; });
    var yt = UI.ticks(0, mx * 100, 4), top = Math.max(mx * 100, yt[yt.length - 1]), Y = function (pct) { return plotB - pct / top * (PH - 4); };
    var slot = (W - L - Rr) / n, bw = Math.max(2, Math.min(24, slot - 3)), every = Math.max(1, Math.ceil(34 / slot));
    var s = '<svg class="ms-ch" width="' + W + '" height="' + tot + '" viewBox="0 0 ' + W + ' ' + tot + '" role="img" aria-label="' + T.esc(o.aria || o.xlab) + '">';
    s += '<text class="at" x="0" y="' + (T0 - 8) + '">% of sims</text>';
    yt.forEach(function (t) { var y = Y(t).toFixed(1); s += '<line class="gl" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y + '" y2="' + y + '"/><text class="tk" x="' + (L - 6) + '" y="' + (+y + 3) + '" text-anchor="end">' + (Math.round(t * 10) / 10) + '</text>'; });
    bins.forEach(function (b, i) {
      var x = L + slot * i + (slot - bw) / 2, h = Math.max(b.p > 0 ? 1 : 0, plotB - Y(b.p * 100));
      if (h > 0) s += '<rect x="' + x.toFixed(1) + '" y="' + (plotB - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + Math.min(2, bw / 4).toFixed(1) + '" fill="' + b.c + '"/>';
      s += '<rect class="hit" x="' + (L + slot * i).toFixed(1) + '" y="' + T0 + '" width="' + slot.toFixed(1) + '" height="' + PH + '" fill="transparent" data-tip="' + T.esc(b.tip) + '"/>';
      if (o.edges) { if (b.lab) s += '<line class="tk2" x1="' + (L + slot * i).toFixed(1) + '" x2="' + (L + slot * i).toFixed(1) + '" y1="' + plotB + '" y2="' + (plotB + 4) + '"/><text class="tk" x="' + (L + slot * i).toFixed(1) + '" y="' + (plotB + 15) + '" text-anchor="middle">' + b.lab + '</text>'; }
      else if (i % every === 0) s += '<text class="tk" x="' + (L + slot * (i + 0.5)).toFixed(1) + '" y="' + (plotB + 14) + '" text-anchor="middle">' + b.lab + '</text>';
    });
    if (o.zeroAt != null) { var zx = (L + slot * o.zeroAt).toFixed(1); s += '<line class="zl" x1="' + zx + '" x2="' + zx + '" y1="' + T0 + '" y2="' + plotB + '"/>'; }
    s += '<line class="ax" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + plotB + '" y2="' + plotB + '"/>';
    s += '<text class="at" x="' + (W - Rr) + '" y="' + (plotB + 32) + '" text-anchor="end">' + T.esc(o.xlab) + '</text></svg>';
    return s;
  }

  /* ---------------- the page ---------------- */
  function page(root, args, ctx) {
    var cw = Math.max(0, T.week()), A = null, B = null, week = cw, mode = 'cat', lists = [];
    args.forEach(function (a) {
      var u = String(a).toUpperCase(), m;
      if (/^[\d,]+$/.test(a)) lists.push(clean(String(a).split(',')));
      else if ((m = /^W(\d+)$/.exec(u)) && T.W[+m[1]] && +m[1] >= cw) week = +m[1];
      else if (u === 'PTS' || u === 'FP') mode = 'pts';
      else if (u === '9CAT' || u === 'CAT') mode = 'cat';
    });
    var stored = load();
    if (lists.length >= 2) { A = lists[0]; B = lists[1]; }
    else if (stored) { A = clean(stored.a); B = clean(stored.b); if (!args.some(function (a) { return /^W\d+$/i.test(a); }) && stored.w != null && stored.w >= cw && T.W[stored.w]) week = stored.w; if (!args.some(function (a) { return /^(PTS|9CAT|CAT|FP)$/i.test(a); }) && stored.mode) mode = stored.mode; }
    var origin = lists.length >= 2 ? 'url' : stored ? (stored.src || 'user') : 'preset';   // TRDE reads side A as 'my roster' unless origin is 'preset'
    if (!A || !B || (!A.length && !B.length)) { var pr = preset('top', week, mode); A = pr[0]; B = pr[1]; origin = 'preset'; }
    A = A.slice(0, MAXR); B = B.slice(0, MAXR);

    var st = { token: 0, res: null, running: false, level: -1 }, timer = null, pasteOpen = { a: false, b: false }, stops = [];

    root.innerHTML = '<div class="ms-head"></div><div class="ms-res"></div><div class="ms-ros"></div>';
    var headEl = root.querySelector('.ms-head'), resEl = root.querySelector('.ms-res'), rosEl = root.querySelector('.ms-ros');

    function routeArgs(m) { var list = A.length && B.length && A.length + B.length <= 16 ? [A.join(','), B.join(',')] : []; return list.concat(['W' + week, (m || mode) === 'pts' ? 'PTS' : '9CAT']); }
    function persist() { save({ a: A, b: B, w: week, mode: mode, src: origin }); ctx.replace(T.href('MTCH', routeArgs())); }
    function key() { return T.meta.built + '|' + A.join(',') + '|' + B.join(',') + '|' + week; }

    /* ---------- header: title, as-of, week control, 9-cat / points tabs ---------- */
    function drawHead() {
      headEl.innerHTML = T.page({
        crumbs: ['Matchup'], title: 'Matchup',
        sub: T.asof('proj') + T.asof('draws') + T.asof('inj'),
        right: UI.seg('wk', 'w' + week, wkList(), 'Fantasy week'),
        tabs: [['cat', '9-cat', T.href('MTCH', routeArgs('cat'))], ['pts', 'Points', T.href('MTCH', routeArgs('pts'))]], tab: mode, base: '#/MTCH'
      }) + (origin === 'preset' ? '<p class="honest"><b>Example:</b> the top 13 players this week (expected games included) against the next 13. Edit either roster under Rosters, paste names or pick a preset.</p>' : '');
    }

    /* ---------- roster editors ---------- */
    function rowsFor(side) {
      var list = side === 'a' ? A : B;
      return list.map(function (id) {
        var p = T.P[id], eg = T.expGames(p, { week: week });
        return '<div class="ms-pr"><span class="ms-lg">' + T.logo(p.t) + '</span><a class="ms-nm" href="#/PLYR/' + id + '">' + T.esc(p.n) + '</a><span class="ms-tg">' + T.stag(p) + '</span>' +
          '<span class="n" data-tip="Expected games ' + T.esc(wkName(week)) + ' (availability-weighted)">' + eg.toFixed(1) + '</span><span class="n mu" data-tip="Projection, ESPN points per game">' + T.fx(p.fp, 1) + '</span>' +
          '<button type="button" data-rm="' + side + id + '" title="Remove" aria-label="Remove ' + T.esc(p.n) + '">×</button></div>';
      }).join('') || '<div class="ms-none">Empty. Add players, paste names or pick a preset.</div>';
    }
    function rosterCol(side) {
      var list = side === 'a' ? A : B, c = side === 'a' ? CA : CB, tg = list.reduce(function (s, id) { return s + T.expGames(T.P[id], { week: week }); }, 0);
      return '<div class="ms-rc" data-side="' + side + '"><div class="ms-rh">' + sw(c) + '<b>Team ' + side.toUpperCase() + '</b><span class="mu">' + list.length + ' of ' + MAXR + ' · ' + tg.toFixed(1) + ' exp. games</span></div>' +
        '<div class="ms-add"><span class="ms-sb"><input class="in" type="text" autocomplete="off" spellcheck="false" ' + (list.length >= MAXR ? 'disabled placeholder="Roster full"' : 'placeholder="Add a player…"') + ' aria-label="Add to team ' + side.toUpperCase() + '"><div class="ms-sr" hidden></div></span>' +
        '<button type="button" class="chip" data-paste="' + side + '">' + (pasteOpen[side] ? 'Close' : 'Paste names') + '</button></div>' +
        (pasteOpen[side] ? '<div class="ms-paste"><textarea class="in" rows="5" spellcheck="false" placeholder="One name per line, or comma-separated. Initials work (ab = first and last initials)."></textarea><button type="button" class="chip on" data-padd="' + side + '">Add names</button></div>' : '') +
        '<div class="ms-lh"><span></span><span>Player</span><span></span><span class="n">Exp G</span><span class="n">FP/G</span><span></span></div>' +
        '<div class="ms-list">' + rowsFor(side) + '</div></div>';
    }
    function drawRosters(focus) {
      var ga = A.reduce(function (s, id) { return s + T.expGames(T.P[id], { week: week }); }, 0), gb = B.reduce(function (s, id) { return s + T.expGames(T.P[id], { week: week }); }, 0);
      var head = 'Team A: ' + A.length + ' players, ' + ga.toFixed(1) + ' expected games; Team B: ' + B.length + ', ' + gb.toFixed(1) + '.';
      var right = '<span class="lab">Preset</span><button type="button" class="chip" data-pre="top" data-tip="Top 13 by rank (this week, expected games included) against ranks 14–26">Top 13 v next 13</button>' +
        '<button type="button" class="chip" data-pre="snake" data-tip="Ranks 1–26 dealt in snake order: nearly even teams">Snake 26</button>' +
        '<button type="button" class="chip" data-act="swap">Swap A and B</button><button type="button" class="chip" data-act="clear">Clear</button>';
      rosEl.innerHTML = UI.section({ label: 'Rosters <i>· ' + T.esc(wkName(week)) + '</i>', right: right, head: head, body: '<div class="ms-rg">' + rosterCol('a') + rosterCol('b') + '</div>', cls: 'ms-rsx' });
      Array.prototype.forEach.call(rosEl.querySelectorAll('.ms-rc'), function (el) { wireSearch(el); });
      if (focus) { var i = rosEl.querySelector('[data-side=' + focus + '] input'); if (i && !i.disabled) i.focus(); }
    }
    function addTo(side, p, quiet) {
      var mine = side === 'a' ? A : B, other = side === 'a' ? B : A;
      if (mine.indexOf(p.id) >= 0) return false;
      if (other.indexOf(p.id) >= 0) { if (!quiet) T.toast(T.esc(p.n) + ' is already on team ' + (side === 'a' ? 'B' : 'A'), 'dn'); return false; }
      if (mine.length >= MAXR) { if (!quiet) T.toast('Team ' + side.toUpperCase() + ' is full (' + MAXR + ')', 'dn'); return false; }
      mine.push(p.id); return true;
    }
    function wireSearch(el) {
      var side = el.getAttribute('data-side'), inp = el.querySelector('input'), res = el.querySelector('.ms-sr'), hits = [], hi = 0;
      if (!inp || inp.disabled) return;
      function show() {
        hits = find(inp.value, A.concat(B)); hi = 0;
        res.innerHTML = hits.map(function (p, i) { return '<a href="#" data-i="' + i + '" class="' + (i ? '' : 'on') + '"><span>' + T.logo(p.t) + ' ' + T.esc(p.n) + '</span><span class="mu">' + p.t + ' · ' + T.fx(p.fp, 1) + ' FP</span></a>'; }).join('') || (inp.value.trim() ? '<div class="ms-none">No player matches.</div>' : '');
        res.hidden = !inp.value.trim();
      }
      function pick(p) { if (p && addTo(side, p)) changed(side); }
      inp.addEventListener('input', show); inp.addEventListener('focus', show);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!hits.length) return; hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; Array.prototype.forEach.call(res.querySelectorAll('a'), function (a, i) { a.classList.toggle('on', i === hi); }); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(hits[hi]); }
        else if (e.key === 'Escape') { inp.value = ''; res.hidden = true; inp.blur(); }
      });
      res.addEventListener('mousedown', function (e) { var a = e.target.closest('a[data-i]'); if (!a) return; e.preventDefault(); pick(hits[+a.getAttribute('data-i')]); });
      inp.addEventListener('blur', function () { setTimeout(function () { res.hidden = true; }, 120); });
    }
    function pasteNames(side, text) {
      var parts = String(text || '').split(/[\n\r,;\t]+/).map(function (s) { return s.replace(/^\s*(#?\d+[.)]\s+)/, '').trim(); }).filter(Boolean), got = 0, miss = [], full = false;
      parts.forEach(function (nm) {
        var q = T.fold(nm.toLowerCase()).replace(/[\-.'’]/g, ' ').replace(/\s+/g, ' ').trim(), hit = null;
        T.POOL.forEach(function (p) { if (!hit && p.fn === q) hit = p; });
        if (!hit) { var f = find(nm, []); hit = f[0] || null; }
        if (!hit) { miss.push(nm); return; }
        var mine = side === 'a' ? A : B;
        if (mine.length >= MAXR) { full = true; return; }
        if (addTo(side, hit, true)) got++; else if (mine.indexOf(hit.id) < 0) miss.push(nm + ' (on the other team)');
      });
      T.toast('<b>' + got + '</b> added to team ' + side.toUpperCase() + (full ? ' · roster full' : '') + (miss.length ? ' · not matched: ' + T.esc(miss.slice(0, 6).join(', ')) + (miss.length > 6 ? '…' : '') : ''), miss.length || full ? 'dn' : '');
      return got;
    }
    function changed(focus) { origin = 'user'; drawHead(); drawRosters(focus); persist(); schedule(150); }

    root.addEventListener('click', function (e) {
      var t = e.target;
      var rm = t.closest('[data-rm]');
      if (rm && root.contains(rm)) { var v = rm.getAttribute('data-rm'), side = v.charAt(0), id = +v.slice(1); if (side === 'a') A = A.filter(function (x) { return x !== id; }); else B = B.filter(function (x) { return x !== id; }); changed(); return; }
      var sg = t.closest('.seg[data-seg="wk"] button');
      if (sg && root.contains(sg)) { var val = sg.getAttribute('data-v'); if (+val.slice(1) !== week) { week = +val.slice(1); drawHead(); drawRosters(); persist(); schedule(0); } return; }
      var pre = t.closest('[data-pre]');
      if (pre && root.contains(pre)) { var pr2 = preset(pre.getAttribute('data-pre'), week, mode); A = pr2[0]; B = pr2[1]; changed(); return; }
      var act = t.closest('[data-act]');
      if (act && root.contains(act)) {
        if (act.getAttribute('data-act') === 'swap') { var x = A; A = B; B = x; changed(); }
        else if (act.getAttribute('data-act') === 'clear') { A = []; B = []; changed(); }
        return;
      }
      var ps = t.closest('[data-paste]');
      if (ps && root.contains(ps)) { var sd = ps.getAttribute('data-paste'); pasteOpen[sd] = !pasteOpen[sd]; drawRosters(); var ta = rosEl.querySelector('[data-side=' + sd + '] textarea'); if (ta) ta.focus(); return; }
      var pa = t.closest('[data-padd]');
      if (pa && root.contains(pa)) { var sd2 = pa.getAttribute('data-padd'), ta2 = rosEl.querySelector('[data-side=' + sd2 + '] textarea'); if (ta2 && pasteNames(sd2, ta2.value)) pasteOpen[sd2] = false; changed(); }
    });

    /* ---------- progressive simulation ---------- */
    function schedule(ms) {
      clearTimeout(timer); st.token++;
      if (!A.length || !B.length) { st.res = null; paint(); return; }
      if (LAST.key === key() && LAST.res) { st.res = LAST.res; st.running = false; paint(); return; }
      var tk = st.token;
      resEl.classList.add('busy');
      if (!st.res) resEl.innerHTML = '<div class="ld"><i></i><i></i><i></i><span>Loading draw banks and simulating ' + LEVELS[0].toLocaleString() + ' draws</span></div>';
      timer = setTimeout(function () { step(tk, 0); }, ms);
    }
    function step(tk, li) {
      if (tk !== st.token || !alive(root)) return;
      var wk = week, a = A.slice(), b = B.slice(), k0 = key();
      T.simWeek(a, b, { week: wk, n: LEVELS[li], seed: 1, keepTotals: true }).then(function (r) {
        if (tk !== st.token || !alive(root)) return;
        st.res = extras(r); st.res.wk = wk; st.level = li; st.running = li < LEVELS.length - 1;
        if (!st.running) LAST = { key: k0, res: st.res };
        resEl.classList.toggle('busy', st.running);
        paint();
        if (st.running) setTimeout(function () { step(tk, li + 1); }, 60);
      }).catch(function (e) { if (alive(root)) { resEl.classList.remove('busy'); resEl.innerHTML = UI.empty('Simulation stopped', T.esc(e.message)); } });
    }

    /* cats-won counts (same tie rule as the engine), sorted totals and the points margin per sim */
    function extras(r) {
      var n = r.n, ta = r.totals.a, tb = r.totals.b, wa = new Uint8Array(n), wb = new Uint8Array(n), i;
      r.cats.forEach(function (c) {
        var cd = T.cat(c.k);
        for (i = 0; i < n; i++) {
          var x = cd.pct ? (ta[cd.den][i] > 0 ? ta[cd.num][i] / ta[cd.den][i] : NaN) : ta[cd.k][i], y = cd.pct ? (tb[cd.den][i] > 0 ? tb[cd.num][i] / tb[cd.den][i] : NaN) : tb[cd.k][i];
          if (x !== x || y !== y || Math.abs(x - y) < 1e-9) continue;
          if ((x > y) !== !!cd.inv) wa[i]++; else wb[i]++;
        }
      });
      var ha = new Float64Array(10), hb = new Float64Array(10), diff = new Float64Array(n);
      for (i = 0; i < n; i++) { ha[wa[i]]++; hb[wb[i]]++; diff[i] = ta.fp[i] - tb.fp[i]; }
      for (i = 0; i < 10; i++) { ha[i] /= n; hb[i] /= n; }
      r.ha = ha; r.hb = hb; r.sa = sorted(ta.fp); r.sb = sorted(tb.fp); r.sd = diff.sort();
      return r;
    }

    /* ---------- result ---------- */
    function segBar(pa, pt, pb) {
      return '<div class="ms-seg" role="img" aria-label="A wins ' + pc(pa) + (pt > 0.004 ? ', tie ' + pc(pt) : '') + ', B wins ' + pc(pb) + '"><i style="flex:' + pa.toFixed(4) + ';background:' + CA + '"></i>' + (pt > 0.004 ? '<i style="flex:' + pt.toFixed(4) + ';background:' + CT + '"></i>' : '') + '<i style="flex:' + pb.toFixed(4) + ';background:' + CB + '"></i></div>';
    }
    function swingTxt(R, n) {
      return R.swing.slice(0, n).map(function (k) { var c = R.cats.filter(function (x) { return x.k === k; })[0]; return '<b>' + c.l + '</b> (' + Math.round(c.pa * 100) + '–' + Math.round(c.pb * 100) + ')'; });
    }
    function resultSec(R) {
      var cat = mode === 'cat', pa = cat ? R.pwin : R.pts.pa, pb = cat ? R.plose : 1 - R.pts.pa, pt = cat ? R.ptie : 0;
      var fav = pa >= pb ? 'A' : 'B', pf = Math.max(pa, pb), toss = pf < 0.55, head;
      if (cat) head = (toss ? 'Toss-up: Team ' + fav + ' edges it in ' + pc(pf) : 'Team ' + fav + ' wins the week in ' + pc(pf)) + ' of sims, ' + R.score.a.toFixed(1) + '–' + R.score.b.toFixed(1) + ' expected categories; swing: ' + UI.list(swingTxt(R, 3)) + '.';
      else head = (toss ? 'Toss-up: Team ' + fav + ' outscores Team ' + (fav === 'A' ? 'B' : 'A') + ' in only ' : 'Team ' + fav + ' outscores Team ' + (fav === 'A' ? 'B' : 'A') + ' in ') + pc(pf) + ' of sims, ' + Math.round(R.pts.a.mean).toLocaleString() + '–' + Math.round(R.pts.b.mean).toLocaleString() + ' expected points.';
      var nums = [{ v: pc(pa), l: 'A wins' }];
      if (pt > 0.004) nums.push({ v: pc(pt), l: 'tie' });
      nums.push({ v: pc(pb), l: 'B wins' });
      nums.push(cat ? { v: R.score.a.toFixed(1) + '–' + R.score.b.toFixed(1), l: 'expected categories' } : { v: Math.round(R.pts.a.mean).toLocaleString() + '–' + Math.round(R.pts.b.mean).toLocaleString(), l: 'expected ESPN points' });
      var other = cat ? 'Points league: Team ' + (R.pts.pa >= 0.5 ? 'A' : 'B') + ' wins ' + pc(Math.max(R.pts.pa, 1 - R.pts.pa)) + ' (<a href="' + T.href('MTCH', routeArgs('pts')) + '">points view</a>).'
        : '9-cat league: Team ' + (R.pwin >= R.plose ? 'A' : 'B') + ' wins ' + pc(Math.max(R.pwin, R.plose)) + ', ' + R.score.a.toFixed(1) + '–' + R.score.b.toFixed(1) + ' (<a href="' + T.href('MTCH', routeArgs('cat')) + '">9-cat view</a>).';
      var body = UI.inums(nums, { size: 'lg' }) + segBar(pa, pt, pb) + UI.legend([['Team A wins', CA]].concat(pt > 0.004 ? [['Tie', CT]] : []).concat([['Team B wins', CB]])) +
        '<p class="ms-other">' + (toss ? 'Close enough to swing on lineup choices and news. ' : '') + other + ' Expected games: A ' + R.gp.a.toFixed(1) + ', B ' + R.gp.b.toFixed(1) + '.</p>';
      if (!cat) body += booksLine();
      return UI.section({ label: 'Projected result <i>· ' + (cat ? '9-cat' : 'points') + ' · ' + T.esc(wkName(R.wk)) + '</i>', meta: R.n.toLocaleString() + ' sim draws' + (st.running ? ' · refining' : '') + (T.W[R.wk] ? ' ' + T.cupMeta(T.range({ week: R.wk }).from, T.W[R.wk].e) : ''), head: head, body: body, cls: 'ms-result' });
    }
    function booksLine() {
      var m = T.meta.head && T.meta.head.books_pts_mse;
      return '<p class="honest">Sportsbooks beat the sim on player points' + (m ? ' (MSE ' + T.fx(m[0], 1) + ' vs ' + T.fx(m[1], 1) + ', <span class="retro">RETRO</span>)' : '') + '; treat a points edge under about 55% as a coin flip.</p>';
    }

    /* ---------- 9-cat: category win odds as one diverging bar list ---------- */
    function oddsSec(R) {
      var sw3 = R.swing.slice(0, 3), favA = R.cats.filter(function (c) { return c.pa > c.pb; }).length;
      var rows = R.cats.map(function (c) {
        var cd = T.cat(c.k), d = c.pa - c.pb, isSw = sw3.indexOf(c.k) >= 0, w = Math.min(1, Math.abs(d)) * 50;
        var tip = function (s) { return T.esc(s.q[0] == null ? '' : 'p10 ' + fmtCat(cd, s.q[0]) + ' · median ' + fmtCat(cd, s.q[1]) + ' · p90 ' + fmtCat(cd, s.q[2])); };
        var bar = '<span class="ms-dt" data-tip="' + T.esc(c.l + ': A wins ' + pc(c.pa) + (c.pt > 0.004 ? ' · tie ' + pc(c.pt) : '') + ' · B wins ' + pc(c.pb)) + '"><em></em>' +
          (Math.abs(d) > 0.001 ? '<i style="' + (d > 0 ? 'right:50%' : 'left:50%') + ';width:' + w.toFixed(2) + '%;background:' + (d > 0 ? CA : CB) + '"></i>' : '') + '</span>';
        return '<div class="ms-or' + (isSw ? ' sw' : '') + '"><span class="ms-cl">' + c.l + (c.inv ? ' <span class="mu" data-tip="Turnovers: the lower total wins">low</span>' : '') + '</span>' +
          '<span class="n mu" data-tip="' + tip(c.a) + '">' + fmtCat(cd, c.a.mean) + '</span>' +
          '<span class="n' + (c.pa > c.pb ? ' w' : '') + '">' + pc(c.pa) + '</span>' + bar +
          '<span class="n' + (c.pb > c.pa ? ' w' : '') + '">' + pc(c.pb) + '</span>' +
          '<span class="n mu" data-tip="' + tip(c.b) + '">' + fmtCat(cd, c.b.mean) + '</span>' +
          '<span class="ms-swt">' + (isSw ? 'swing' : '') + '</span></div>';
      }).join('');
      var hdr = '<div class="ms-or ms-oh"><span></span><span class="n">A exp</span><span class="n">A wins</span><span class="ms-ax"><span>' + sw(CA) + 'A favoured</span><span>even</span><span>B favoured' + sw(CB) + '</span></span><span class="n">B wins</span><span class="n">B exp</span><span></span></div>';
      var head = 'Team A is favoured in ' + favA + ' of 9 categories; the closest are ' + UI.list(swingTxt(R, 3)) + '.';
      return UI.section({ label: 'Category win odds <i>· ' + T.esc(wkName(R.wk)) + '</i>', meta: 'exp = mean simulated team total', head: head,
        body: '<div class="ms-odds" role="table">' + hdr + rows + '</div><p class="note">Bar = P(A wins the category) − P(B wins it), drawn toward the favourite; full width = a sure thing. Ties count for neither team. FG% and FT% are team ratios of summed makes and attempts.</p>' });
    }
    function marginCats(R) {
      var k0 = R.margin.k0, pm = R.margin.p, i, lo = 0, hi = pm.length - 1;
      while (lo < hi && pm[lo] < 0.001) lo++; while (hi > lo && pm[hi] < 0.001) hi--;
      lo = Math.min(lo, -k0 - 1); hi = Math.max(hi, -k0 + 1);
      var bins = [], mean = 0, a3 = 0, b3 = 0;
      for (i = 0; i < pm.length; i++) { var k = k0 + i; mean += k * pm[i]; if (k >= 3) a3 += pm[i]; if (k <= -3) b3 += pm[i]; }
      for (i = lo; i <= hi; i++) { var kk = k0 + i; bins.push({ lab: signed(kk), p: pm[i], c: kk > 0 ? CA : kk < 0 ? CB : CT, tip: (kk > 0 ? 'A wins by ' + kk : kk < 0 ? 'B wins by ' + (-kk) : 'Even (a tied week)') + ': ' + pc(pm[i]) + ' of sims' }); }
      var head = 'Team A wins by 3+ categories in ' + pc(a3) + ' of sims, Team B in ' + pc(b3) + '; mean margin ' + T.sg(mean, 1) + ' for A.';
      return { html: UI.section({ label: 'Category margin <i>· A minus B</i>', meta: R.n.toLocaleString() + ' sim draws', head: head,
        body: UI.legend([['A wins the week', CA], ['Even', CT], ['B wins the week', CB]]) + '<div class="ms-cbox" data-chart="mcat"></div><p class="note">Categories won by A minus categories won by B in each simulated week (a tied category counts for neither).</p>', cls: 'ms-mg' }),
        chart: { bins: bins, xlab: 'Categories won by A minus categories won by B', aria: 'Histogram of the category margin' } };
    }

    /* ---------- points: margin histogram and both totals ---------- */
    function marginPts(R) {
      var sd = R.sd, n = sd.length, q = function (f) { return sd[Math.min(n - 1, Math.max(0, Math.floor(f * (n - 1))))]; };
      var lo = q(0.005), hi = q(0.995), step = UI.nice((hi - lo) / 30) || 1; lo = Math.floor(Math.min(lo, -step) / step) * step; hi = Math.ceil(Math.max(hi, step) / step) * step;
      var nb = Math.round((hi - lo) / step), cnt = new Float64Array(nb), i;
      for (i = 0; i < n; i++) { var b = Math.floor((sd[i] - lo) / step); if (b < 0) b = 0; if (b >= nb) b = nb - 1; cnt[b]++; }
      var bins = [], tstep = Math.max(step, UI.nice((hi - lo) / 8));
      for (i = 0; i < nb; i++) { var a = lo + i * step, z = a + step; bins.push({ lab: Math.abs(a / tstep - Math.round(a / tstep)) < 1e-6 ? signed(Math.round(a)) : '', p: cnt[i] / n, c: a >= 0 ? CA : CB, tip: (a >= 0 ? 'A by ' + Math.round(a) + ' to ' + Math.round(z) : z <= 0 ? 'B by ' + Math.round(-z) + ' to ' + Math.round(-a) : Math.round(a) + ' to ' + Math.round(z)) + ' points: ' + pc(cnt[i] / n) + ' of sims' }); }
      var d = R.pts.diff, pb = 1 - R.pts.pa;
      var head = 'Median margin ' + T.sg(d.q[1], 0) + ' points for A (10–90%: ' + T.sg(d.q[0], 0) + ' to ' + T.sg(d.q[2], 0) + '); Team B comes out ahead in ' + pc(pb) + '.';
      return { html: UI.section({ label: 'Points margin <i>· A minus B</i>', meta: R.n.toLocaleString() + ' sim draws', head: head,
        body: UI.legend([['A outscores B', CA], ['B outscores A', CB]]) + '<div class="ms-cbox" data-chart="mpts"></div><p class="note">Team A\'s ESPN points minus Team B\'s in each simulated week, in ' + step + '-point bins.</p>', cls: 'ms-mg' }),
        chart: { bins: bins, xlab: 'ESPN points, Team A minus Team B', aria: 'Histogram of the points margin', zeroAt: Math.round(-lo / step), edges: true } };
    }
    function totalsSvg(R, w) {
      var lo = Math.min(R.pts.a.q[0], R.pts.b.q[0]), hi = Math.max(R.pts.a.q[2], R.pts.b.q[2]), pad = (hi - lo) * 0.35; lo -= pad; hi += pad;
      var step = UI.nice((hi - lo) / 40), nb; lo = Math.floor(lo / step) * step; nb = Math.ceil((hi - lo) / step); hi = lo + nb * step;
      var n = R.n, hs = [R.totals.a.fp, R.totals.b.fp].map(function (arr) {
        var h = new Float64Array(nb), i; for (i = 0; i < n; i++) { var b = Math.floor((arr[i] - lo) / step); if (b >= 0 && b < nb) h[b]++; }
        var sm = new Float64Array(nb), ker = [0.06, 0.24, 0.4, 0.24, 0.06];
        for (var b2 = 0; b2 < nb; b2++) { var s2 = 0; for (var d = -2; d <= 2; d++) { var bb = b2 + d; if (bb >= 0 && bb < nb) s2 += h[bb] * ker[d + 2]; } sm[b2] = s2 / n; }
        return sm;
      });
      var W = Math.max(280, w), Lm = 64, Rm = 10, T0 = 18, PH = 150, plotB = T0 + PH, lanesY = plotB + 54, tot = lanesY + 2 * 17 + 4, sp = hi - lo, X = function (v) { return Lm + (v - lo) / sp * (W - Lm - Rm); };
      var mx = 1e-9; hs.forEach(function (h) { for (var i = 0; i < h.length; i++) if (h[i] > mx) mx = h[i]; });
      var yt = UI.ticks(0, mx * 100, 3), top = Math.max(mx * 100, yt[yt.length - 1]), Y = function (pct) { return plotB - pct / top * (PH - 4); };
      var s = '<svg class="ms-ch ms-tot" width="' + W + '" height="' + tot + '" viewBox="0 0 ' + W + ' ' + tot + '" data-lo="' + lo + '" data-sp="' + sp + '" data-l="' + Lm + '" data-r="' + Rm + '" data-pb="' + plotB + '" role="img" aria-label="Distributions of both teams\' ESPN points">';
      s += '<text class="at" x="0" y="' + (T0 - 8) + '">% of sims</text>';
      yt.forEach(function (t) { var y = Y(t).toFixed(1); s += '<line class="gl" x1="' + Lm + '" x2="' + (W - Rm) + '" y1="' + y + '" y2="' + y + '"/><text class="tk" x="' + (Lm - 6) + '" y="' + (+y + 3) + '" text-anchor="end">' + (Math.round(t * 10) / 10) + '</text>'; });
      UI.ticks(lo, hi, Math.max(3, Math.min(7, Math.floor((W - Lm) / 80)))).forEach(function (v) { if (v < lo || v > hi) return; s += '<text class="tk" x="' + X(v).toFixed(1) + '" y="' + (plotB + 15) + '" text-anchor="middle">' + Math.round(v) + '</text>'; });
      s += '<line class="ax" x1="' + Lm + '" x2="' + (W - Rm) + '" y1="' + plotB + '" y2="' + plotB + '"/><text class="at" x="' + (W - Rm) + '" y="' + (plotB + 31) + '" text-anchor="end">ESPN points, team week total</text>';
      [[hs[0], CA], [hs[1], CB]].forEach(function (z) {
        var pts = [], i; for (i = 0; i < z[0].length; i++) pts.push(X(lo + (i + 0.5) * step).toFixed(1) + ' ' + Y(z[0][i] * 100).toFixed(1));
        s += '<path d="M' + X(lo).toFixed(1) + ' ' + plotB + 'L' + pts.join('L') + 'L' + X(hi).toFixed(1) + ' ' + plotB + 'Z" fill="' + z[1] + '" fill-opacity=".1"/><path d="M' + pts.join('L') + '" fill="none" stroke="' + z[1] + '" stroke-width="2" stroke-linejoin="round"/>';
      });
      [['Team A', CA, R.pts.a], ['Team B', CB, R.pts.b]].forEach(function (z, i) {
        var y = lanesY + i * 17 + 5;
        s += '<rect x="0" y="' + (y - 4) + '" width="8" height="8" rx="1" fill="' + z[1] + '"/><text class="ln" x="13" y="' + (y + 4) + '">' + z[0] + '</text>' +
          '<line x1="' + X(z[2].q[0]).toFixed(1) + '" x2="' + X(z[2].q[2]).toFixed(1) + '" y1="' + y + '" y2="' + y + '" stroke="' + z[1] + '" stroke-width="4" stroke-opacity=".45" stroke-linecap="round"/>' +
          '<line x1="' + X(z[2].q[1]).toFixed(1) + '" x2="' + X(z[2].q[1]).toFixed(1) + '" y1="' + (y - 6) + '" y2="' + (y + 6) + '" stroke="' + z[1] + '" stroke-width="2.5"/>' +
          '<text class="tk mv" x="' + (X(z[2].q[2]) + 8).toFixed(1) + '" y="' + (y + 4) + '">' + Math.round(z[2].q[1]).toLocaleString() + '</text>';
      });
      s += '<text class="at" x="' + Lm + '" y="' + (lanesY - 12) + '">Range: bar = middle 80% of sims, tick = median</text>';
      return s + '<line class="xh" x1="0" x2="0" y1="' + T0 + '" y2="' + plotB + '" style="display:none"/></svg>';
    }
    function totalsSec(R) {
      var row = function (nm, c, s) { return '<tr><td>' + sw(c) + nm + '</td><td class="n">' + Math.round(s.mean).toLocaleString() + '</td><td class="n">' + Math.round(s.q[1]).toLocaleString() + '</td><td class="n mu">' + Math.round(s.q[0]).toLocaleString() + '–' + Math.round(s.q[2]).toLocaleString() + '</td></tr>'; };
      var head = 'Team A\'s middle 80% runs ' + Math.round(R.pts.a.q[0]) + '–' + Math.round(R.pts.a.q[2]) + ' points, Team B\'s ' + Math.round(R.pts.b.q[0]) + '–' + Math.round(R.pts.b.q[2]) + '.';
      return UI.section({ label: 'Team totals <i>· ESPN points</i>', meta: T.asof('proj'), head: head,
        body: UI.legend([['Team A', CA], ['Team B', CB]]) + '<div class="ms-cbox ms-totb"></div>' +
          '<table class="grid dense ms-pt"><thead><tr><th>Team</th><th class="n">Mean</th><th class="n">Median</th><th class="n">10–90%</th></tr></thead><tbody>' + row('Team A', CA, R.pts.a) + row('Team B', CB, R.pts.b) + '</tbody></table>' +
          '<p class="note">Hover the chart for P(≥ x). ESPN default scoring.</p>' });
    }
    function wireTotals(box, R) {
      function off() { var x = box.querySelector('.xh'); if (x) x.style.display = 'none'; T.tip(null); }
      box.addEventListener('mousemove', function (e) {
        var svg = box.querySelector('svg.ms-tot'); if (!svg) return;
        var r = svg.getBoundingClientRect(), L = +svg.getAttribute('data-l'), Rr = +svg.getAttribute('data-r'), pb = +svg.getAttribute('data-pb'), lo = +svg.getAttribute('data-lo'), sp = +svg.getAttribute('data-sp');
        var px = e.clientX - r.left, py = e.clientY - r.top, v = lo + (px - L) / (r.width - L - Rr) * sp, xh = svg.querySelector('.xh');
        if (px < L || px > r.width - Rr || py > pb + 4) { off(); return; }
        xh.style.display = ''; xh.setAttribute('x1', px); xh.setAttribute('x2', px);
        T.tip('<b>' + Math.round(v) + '+ points</b><br><span style="color:' + CA + '">■</span> Team A <b>' + pc(surv(R.sa, v)) + '</b><br><span style="color:' + CB + '">■</span> Team B <b>' + pc(surv(R.sb, v)) + '</b>', e.clientX, e.clientY);
      });
      box.addEventListener('mouseleave', off);
    }

    /* ---------- folds: player contributions, categories won, method ---------- */
    function contribFold(R) {
      var rows = [];
      [['A', R.a, CA], ['B', R.b, CB]].forEach(function (s) {
        s[1].forEach(function (id) {
          var x = R.players[id]; if (!x) return;
          rows.push({ id: id, side: s[0], c: s[2], x: x, eg: x.eg, fp: x.fp.mean, f10: x.fp.q[0], f90: x.fp.q[2], pts: x.pts, reb: x.reb, ast: x.ast, fg3: x.fg3, stl: x.stl, blk: x.blk, tov: x.tov,
            fgp: x.fga > 0 ? x.fgm / x.fga : null, ftp: x.fta > 0 ? x.ftm / x.fta : null });
        });
      });
      var pct = function (v) { return v == null || v !== v ? D : v.toFixed(3).replace(/^0/, ''); };
      var cols = [
        { k: 'side', l: 'Team', fmt: function (v, r) { return sw(r.c) + v; } },
        { k: 'id', l: 'Player', nosort: true, fmt: function (v, r) { return T.plink(r.id) + ' ' + T.stag(T.P[r.id]) + (r.x.approx ? ' <span class="tag" data-tip="No draw bank: independent normals from his per-game mean and SD">approx</span>' : ''); } },
        { k: 'eg', l: 'Exp G', num: true, d: 1 },
        { k: 'fp', l: 'Mean', num: true, d: 0, g: 'ESPN points', cls: 'b' }, { k: 'f10', l: '10th', num: true, d: 0, g: 'ESPN points' }, { k: 'f90', l: '90th', num: true, d: 0, g: 'ESPN points' },
        { k: 'fgp', l: 'FG%', num: true, fmt: pct, g: 'Week totals (mean)' }, { k: 'ftp', l: 'FT%', num: true, fmt: pct, g: 'Week totals (mean)' },
        { k: 'fg3', l: '3PM', num: true, d: 1, g: 'Week totals (mean)' }, { k: 'reb', l: 'REB', num: true, d: 1, g: 'Week totals (mean)' }, { k: 'ast', l: 'AST', num: true, d: 1, g: 'Week totals (mean)' },
        { k: 'stl', l: 'STL', num: true, d: 1, g: 'Week totals (mean)' }, { k: 'blk', l: 'BLK', num: true, d: 1, g: 'Week totals (mean)' }, { k: 'tov', l: 'TO', num: true, d: 1, g: 'Week totals (mean)' }, { k: 'pts', l: 'PTS', num: true, d: 1, g: 'Week totals (mean)' }
      ];
      return UI.fold({ label: 'Player contributions', count: rows.length, meta: 'simulated week totals per player', id: 'mtch-contrib',
        body: UI.table({ cols: cols, rows: rows, sort: 'fp', href: function (r) { return '#/PLYR/' + r.id; }, dense: true }) });
    }
    function catsWonFold(R) {
      var rows = '', i; for (i = 0; i < 10; i++) rows += '<tr><td class="n">' + i + '</td><td class="n">' + pc(R.ha[i]) + '</td><td class="n">' + pc(R.hb[i]) + '</td></tr>';
      return UI.fold({ label: 'Categories won', meta: 'P(a team wins exactly k of 9)', id: 'mtch-won',
        body: '<table class="grid dense ms-won"><thead><tr><th class="n">Categories</th><th class="n">' + sw(CA) + 'Team A</th><th class="n">' + sw(CB) + 'Team B</th></tr></thead><tbody>' + rows + '</tbody></table><p class="note">Expected: A ' + R.score.a.toFixed(1) + ', B ' + R.score.b.toFixed(1) + ' (ties split in the expected score, counted for neither here).</p>' });
    }
    function methodFold(R) {
      return UI.fold({ label: 'Method', id: 'mtch-method', body: '<p class="honest">' + R.n.toLocaleString() + ' correlated sim draws: teammates share a simulated game (usage, pace and minutes move together), opponents in the same real game are not correlated, and each player plays with his availability probability per game (' + T.asof('inj') + '). ' +
        'Projection from latest sim run (through ' + T.day(T.meta.sim_thru, true) + '), not a forecast; lineup decisions, in-week injuries and past-game context are not modelled. FG% and FT% are team ratios of summed makes and attempts. Same rosters and week always give the same answer (fixed seed). ' +
        'Sportsbooks beat the sim on player points' + (T.meta.head && T.meta.head.books_pts_mse ? ' (MSE ' + T.fx(T.meta.head.books_pts_mse[0], 1) + ' vs ' + T.fx(T.meta.head.books_pts_mse[1], 1) + ', <span class="retro">RETRO</span>)' : '') + '.</p>' });
    }

    function paint() {
      var R = st.res;
      if (!alive(root)) return;
      stops.forEach(function (f) { f(); }); stops = [];
      if (!A.length || !B.length) { resEl.classList.remove('busy'); resEl.innerHTML = UI.empty('Both teams need a player', 'Add players in Rosters below, or pick a preset there.'); return; }
      if (!R) return;
      var charts = [], html = resultSec(R);
      if (mode === 'cat') { var mc = marginCats(R); charts.push(['mcat', mc.chart]); html += '<div class="ms-g2">' + oddsSec(R) + mc.html + '</div>'; }
      else { var mp = marginPts(R); charts.push(['mpts', mp.chart]); html += '<div class="ms-g2">' + mp.html + totalsSec(R) + '</div>'; }
      html += contribFold(R) + (mode === 'cat' ? catsWonFold(R) : '') + methodFold(R);
      resEl.innerHTML = html;
      charts.forEach(function (c) { var el = resEl.querySelector('[data-chart="' + c[0] + '"]'); if (el) stops.push(UI.mount(el, function (w) { return colsSvg(c[1], w); })); });
      var tb = resEl.querySelector('.ms-totb'); if (tb) { stops.push(UI.mount(tb, function (w) { return totalsSvg(R, w); })); wireTotals(tb, R); }
    }

    drawHead(); drawRosters(); persist(); schedule(0);
    return function () { st.token++; clearTimeout(timer); T.tip(null); stops.forEach(function (f) { f(); }); };
  }

  /* ---------------- presets: rank by the current scoring basis, expected games this week included ---------------- */
  function preset(kind, week, mode) {
    var r = T.rank(T.POOL, { basis: mode === 'pts' ? 'espn' : '9cat', mode: 'wk', week: week }).filter(function (x) { return x.mult > 0; }).map(function (x) { return x.p.id; });   // a player with no games this week scores 0 and would outrank every negative-value player who plays
    var a = [], b = [];
    if (kind === 'snake') r.slice(0, 26).forEach(function (id, i) { var k = i % 4; (k === 0 || k === 3 ? a : b).push(id); });
    else { a = r.slice(0, MAXR); b = r.slice(MAXR, 2 * MAXR); }
    return [a, b];
  }

  /* ---------------- css ---------------- */
  function css() {
    if (document.getElementById('css-MTCH')) return;
    var s = document.createElement('style'); s.id = 'css-MTCH';
    s.textContent = [
      '.v-MTCH .ms-sw { display: inline-block; width: 8px; height: 8px; border-radius: 1px; margin-right: 7px; flex: none; }',
      '.v-MTCH .ms-res { transition: opacity .15s; }',
      '.v-MTCH .ms-res.busy { opacity: .6; }',
      '.v-MTCH .ms-result .inums { font-size: 30px; margin: 2px 0 12px; }',
      '.v-MTCH .ms-seg { display: flex; gap: 2px; height: 8px; max-width: 760px; margin-bottom: 8px; }',
      '.v-MTCH .ms-seg i { display: block; height: 100%; min-width: 2px; }',
      '.v-MTCH .ms-seg i:first-child { border-radius: 4px 0 0 4px; } .v-MTCH .ms-seg i:last-child { border-radius: 0 4px 4px 0; }',
      '.v-MTCH .ms-other { font-size: 13px; color: var(--tx2); margin: 10px 0 0; }',
      '.v-MTCH .ms-other a, .v-MTCH .honest a { color: var(--amt); }',
      '.v-MTCH .ms-odds { max-width: 1000px; }',
      '.v-MTCH .ms-g2 { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 0 44px; align-items: start; }',
      /* diverging odds list */
      '.v-MTCH .ms-or { display: grid; grid-template-columns: 74px 54px 50px minmax(120px, 1fr) 50px 54px 44px; gap: 10px; align-items: center; height: 32px; border-bottom: 1px solid var(--ln); font: 12.5px var(--mono); }',
      '.v-MTCH .ms-or > .n { text-align: right; font-variant-numeric: tabular-nums; }',
      '.v-MTCH .ms-or > .n.w { font-weight: 650; color: var(--tx); }',
      '.v-MTCH .ms-or.sw .ms-cl { color: var(--tx); }',
      '.v-MTCH .ms-cl { font: 600 13px var(--sans); color: var(--tx2); white-space: nowrap; }',
      '.v-MTCH .ms-cl .mu { font: 500 10px var(--mono); }',
      '.v-MTCH .ms-swt { font: 500 10px var(--mono); letter-spacing: .06em; color: var(--mu); }',
      '.v-MTCH .ms-oh { height: 26px; font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); border-bottom-color: var(--ln2); }',
      '.v-MTCH .ms-ax { display: flex; justify-content: space-between; text-transform: none; letter-spacing: 0; font: 10.5px var(--mono); }',
      '.v-MTCH .ms-ax .ms-sw { margin: 0 6px; }',
      '.v-MTCH .ms-dt { position: relative; height: 14px; display: block; }',
      '.v-MTCH .ms-dt em { position: absolute; left: 50%; top: -9px; bottom: -9px; width: 1px; background: var(--ln2); }',
      '.v-MTCH .ms-dt i { position: absolute; top: 0; bottom: 0; }',
      '.v-MTCH .ms-dt i[style*="right"] { border-radius: 3px 0 0 3px; } .v-MTCH .ms-dt i[style*="left"] { border-radius: 0 3px 3px 0; }',
      /* charts */
      '.v-MTCH .ms-cbox { width: 100%; min-height: 120px; margin-top: 6px; }',
      '.v-MTCH svg.ms-ch { display: block; overflow: visible; }',
      '.v-MTCH svg.ms-ch .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-MTCH svg.ms-ch .ax { stroke: var(--ln2); shape-rendering: crispEdges; }',
      '.v-MTCH svg.ms-ch .zl { stroke: var(--tx2); stroke-width: 1; }',
      '.v-MTCH svg.ms-ch .tk2 { stroke: var(--ln2); }',
      '.v-MTCH svg.ms-ch .tk { font: 10.5px var(--mono); fill: var(--mu); }',
      '.v-MTCH svg.ms-ch .tk.mv { fill: var(--tx2); }',
      '.v-MTCH svg.ms-ch .at { font: 10.5px var(--mono); fill: var(--mu); }',
      '.v-MTCH svg.ms-ch .ln { font: 500 12px var(--sans); fill: var(--tx2); }',
      '.v-MTCH svg.ms-ch .xh { stroke: var(--tx2); }',
      '.v-MTCH svg.ms-ch rect.hit:hover { fill: var(--am2); }',
      '.v-MTCH .ms-pt { margin-top: 10px; }',
      '.v-MTCH .ms-won { width: auto; min-width: 360px; }',
      '.v-MTCH td .b, .v-MTCH td.b { font-weight: 600; }',
      /* rosters */
      '.v-MTCH .ms-rsx { margin-top: 30px; }',
      '.v-MTCH .ms-rsx .sxr { flex-wrap: wrap; }',
      '.v-MTCH .ms-rsx .sxr .lab { margin-right: 2px; }',
      '.v-MTCH .ms-rg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 44px; }',
      '.v-MTCH .ms-rh { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 14px; }',
      '.v-MTCH .ms-rh .ms-sw { margin-right: -2px; }',
      '.v-MTCH .ms-rh .mu { font: 11px var(--mono); color: var(--mu); margin-left: auto; }',
      '.v-MTCH .ms-add { display: flex; gap: 6px; align-items: center; margin-bottom: 8px; }',
      '.v-MTCH .ms-sb { position: relative; flex: 1; min-width: 0; }',
      '.v-MTCH .ms-sb input { width: 100%; height: 26px; }',
      '.v-MTCH .ms-sr { position: absolute; top: 29px; left: 0; z-index: 30; width: 330px; max-width: 100%; background: var(--pn); border: 1px solid var(--ln2); border-radius: 3px; box-shadow: var(--shadow); }',
      '.v-MTCH .ms-sr a { display: flex; justify-content: space-between; gap: 12px; padding: 6px 10px; font-size: 12.5px; }',
      '.v-MTCH .ms-sr a span.mu { font: 10.5px var(--mono); white-space: nowrap; color: var(--mu); }',
      '.v-MTCH .ms-sr a.on, .v-MTCH .ms-sr a:hover { background: var(--pn2); color: var(--tx); }',
      '.v-MTCH .ms-none { padding: 10px 0; font: 11.5px var(--mono); color: var(--mu); }',
      '.v-MTCH .ms-paste { display: grid; gap: 6px; margin-bottom: 8px; }',
      '.v-MTCH .ms-paste textarea { height: auto; padding: 6px 8px; resize: vertical; width: 100%; line-height: 1.4; }',
      '.v-MTCH .ms-paste .chip { justify-self: start; }',
      '.v-MTCH .ms-pr, .v-MTCH .ms-lh { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto 48px 48px 22px; gap: 8px; align-items: center; height: 29px; border-bottom: 1px solid var(--ln); font-size: 13px; }',
      '.v-MTCH .ms-lh { height: 22px; font: 600 var(--t-lab) var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); border-bottom-color: var(--ln2); }',
      '.v-MTCH .ms-lh .n, .v-MTCH .ms-pr .n { text-align: right; }',
      '.v-MTCH .ms-pr:hover { background: var(--pn2); }',
      '.v-MTCH .ms-pr .n { font: 12px var(--mono); }',
      '.v-MTCH .ms-lg { display: flex; }',
      '.v-MTCH .ms-nm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-MTCH .ms-pr button { color: var(--mu); font: 14px/22px var(--mono); text-align: center; border-radius: 2px; }',
      '.v-MTCH .ms-pr button:hover { color: var(--tx); background: var(--pn); }',
      '@media (max-width: 1250px) { .v-MTCH .ms-g2 { grid-template-columns: minmax(0, 1fr); } }',
      '@container pane (max-width: 900px) {',
      '  .v-MTCH .ms-g2, .v-MTCH .ms-rg { grid-template-columns: minmax(0, 1fr); }',
      '  .v-MTCH .ms-result .inums { font-size: 22px; }',
      '  .v-MTCH .ms-or { grid-template-columns: 52px 46px 42px minmax(60px, 1fr) 42px 46px 0; gap: 6px; }',
      '  .v-MTCH .ms-swt { display: none; }',
      '}'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
