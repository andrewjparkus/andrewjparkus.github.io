/* MTCH — H2H matchup simulator, 9-cat and points. Two rosters (up to 13 each) go through T.simWeek on the correlated draw bank:
   category win odds as paired bars, expected category score and the full distribution of categories won, swing categories,
   and the points-league win probability with both totals distributions. Rosters persist in localStorage `ft.mtch`
   (and in the route when short). The sim runs progressively (500 → 2,000 → 6,000 draws), one chunk per tick, so the UI never freezes.
   Routes: #/MTCH[/<pids,>/<pids,>][/W<i>][/PTS|9CAT]. */
(function () {
  'use strict';
  var CA = 'var(--ac)', CB = 'var(--vio)', M = T.MINUS, D = T.DASH, MAXR = 13, LEVELS = [500, 2000, 6000], KEY = 'ft.mtch';

  css();

  T.view('MTCH', {
    name: 'Matchup', desc: 'Head-to-head matchup simulator: 9-cat and points, two rosters, correlated draws',
    render: function (root, args, ctx) { return page(root, args, ctx); }
  });

  /* ---------------- helpers ---------------- */
  function alive(el) { return el && document.body.contains(el); }
  function find(q, skip) { return T.findPlayers(q, { skip: skip }); }
  function nice(x) { var e = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / e; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e; }
  function pc(p) { return p == null ? D : p > 0 && p < 0.005 ? '<1%' : p > 0.995 && p < 1 ? '>99%' : T.pct(p); }
  function num(v, n) { return v == null || v !== v ? D : T.fx(v, n == null ? 1 : n); }
  function fmtCat(c, v) { return v == null || v !== v ? D : c.pct ? v.toFixed(3).replace(/^0/, '') : v.toFixed(1); }
  function sorted(a) { return Float64Array.from(a).sort(); }
  function surv(s, x) { var lo = 0, hi = s.length; while (lo < hi) { var m = (lo + hi) >> 1; if (s[m] < x) lo = m + 1; else hi = m; } return (s.length - lo) / s.length; }
  function wkList() {
    var cw = Math.max(0, T.week()), out = [];
    T.W.forEach(function (w, i) { if (i >= cw) out.push(['w' + i, i === cw ? 'THIS WEEK' : i === cw + 1 ? 'NEXT WEEK' : '+' + (i - cw) + ' WK']); });
    return out;
  }
  function wkName(w) { var cw = Math.max(0, T.week()); return w === cw ? 'this week' : T.weekLabel(w); }
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && Array.isArray(o.a) && Array.isArray(o.b) ? o : null; } catch (e) { return null; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function clean(list) { var seen = {}; return (list || []).map(Number).filter(function (id) { if (!T.P[id] || seen[id]) return false; seen[id] = 1; return true; }); }

  /* ---------------- the page ---------------- */
  function page(root, args, ctx) {
    var cw = Math.max(0, T.week()), A = null, B = null, week = cw, mode = 'cat', lists = [], tab = null;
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
    tab = mode;

    var st = { token: 0, res: null, running: false, level: -1 }, timer = null, pasteOpen = { a: false, b: false };

    root.innerHTML = T.head('Matchup', 'MTCH', T.asof('proj') + ' ' + T.asof('draws'), '') +
      '<div class="ms-ctl"></div><div class="ms-main"><div class="ms-rosters"></div><div class="ms-res"></div></div>';
    var ctlEl = root.querySelector('.ms-ctl'), rosEl = root.querySelector('.ms-rosters'), resEl = root.querySelector('.ms-res');

    function persist() {
      save({ a: A, b: B, w: week, mode: mode, src: origin });
      var list = A.length && B.length && A.length + B.length <= 16 ? [A.join(','), B.join(',')] : [];
      ctx.replace(T.href('MTCH', list.concat(['W' + week, mode === 'pts' ? 'PTS' : '9CAT'])));
    }

    /* ---------- controls ---------- */
    function drawCtl() {
      ctlEl.innerHTML = '<div class="ms-bar">' + T.seg('wk', 'w' + week, wkList()) + T.seg('mode', mode, [['cat', '9-CAT'], ['pts', 'POINTS']]) +
        '<span class="ms-sep"></span><span class="lab">PRESET</span>' +
        '<button type="button" class="chip" data-pre="top" data-tip="Top 13 by rank (this week, expected games included) against ranks 14–26">TOP 13 v NEXT 13</button>' +
        '<button type="button" class="chip" data-pre="snake" data-tip="Ranks 1–26 dealt in snake order: nearly even teams">SNAKE 26</button>' +
        '<button type="button" class="chip" data-act="swap">SWAP A↔B</button><button type="button" class="chip" data-act="clear">CLEAR</button></div>';
    }
    function rowsFor(side) {
      var list = side === 'a' ? A : B;
      return list.map(function (id) {
        var p = T.P[id], eg = T.expGames(p, { week: week });
        return '<div class="ms-pr"><a class="ms-nm" href="#/PLYR/' + id + '">' + T.esc(p.n) + '</a><span class="ms-lg" data-tip="' + p.t + '">' + T.logo(p.t) + '</span><span class="ms-tg">' + T.stag(p) + '</span>' +
          '<span class="n" data-tip="Expected games this horizon (availability-weighted)">' + eg.toFixed(1) + 'g</span><span class="n mu">' + T.fx(p.fp, 1) + '</span>' +
          '<button type="button" data-rm="' + side + id + '" title="Remove" aria-label="Remove ' + T.esc(p.n) + '">×</button></div>';
      }).join('') || '<div class="empty">Empty. Add players, paste names or pick a preset.</div>';
    }
    function rosterPanel(side) {
      var list = side === 'a' ? A : B, c = side === 'a' ? CA : CB, tg = list.reduce(function (s, id) { return s + T.expGames(T.P[id], { week: week }); }, 0);
      return '<section class="pn ms-ros" data-side="' + side + '" style="--c:' + c + '"><header><h2 style="color:' + c + '">Team ' + side.toUpperCase() + '</h2><span class="sp"></span><span class="r">' + list.length + '/' + MAXR + ' · ' + tg.toFixed(1) + ' exp games</span></header>' +
        '<div class="pb"><div class="ms-add"><span class="ms-sb"><input class="in" type="text" autocomplete="off" spellcheck="false" ' + (list.length >= MAXR ? 'disabled placeholder="roster full"' : 'placeholder="add a player…"') + ' aria-label="Add to team ' + side.toUpperCase() + '"><div class="ms-sr" hidden></div></span>' +
        '<button type="button" class="chip" data-paste="' + side + '">' + (pasteOpen[side] ? 'CLOSE' : 'PASTE LIST') + '</button></div>' +
        (pasteOpen[side] ? '<div class="ms-paste"><textarea class="in" rows="5" spellcheck="false" placeholder="One name per line, or comma-separated. Initials work (ab = first and last initials)."></textarea><button type="button" class="chip on" data-padd="' + side + '">ADD NAMES</button></div>' : '') +
        '<div class="ms-list">' + rowsFor(side) + '</div></div></section>';
    }
    function drawRosters(focus) {
      rosEl.innerHTML = rosterPanel('a') + rosterPanel('b');
      Array.prototype.forEach.call(rosEl.querySelectorAll('.ms-ros'), function (el) { wireSearch(el); });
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
        res.innerHTML = hits.map(function (p, i) { return '<a href="#" data-i="' + i + '" class="' + (i ? '' : 'on') + '"><span>' + T.logo(p.t) + ' ' + T.esc(p.n) + '</span><span class="mu">' + p.t + ' · ' + T.fx(p.fp, 1) + ' FP</span></a>'; }).join('') || (inp.value.trim() ? '<div class="empty">No player matches.</div>' : '');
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
    function changed(focus) { origin = 'user'; drawRosters(focus); persist(); schedule(150); }

    root.addEventListener('click', function (e) {
      var t = e.target;
      var rm = t.closest('[data-rm]');
      if (rm && root.contains(rm)) { var v = rm.getAttribute('data-rm'), side = v.charAt(0), id = +v.slice(1); if (side === 'a') A = A.filter(function (x) { return x !== id; }); else B = B.filter(function (x) { return x !== id; }); changed(); return; }
      var sg = t.closest('.seg button');
      if (sg && root.contains(sg)) {
        var kind = sg.parentNode.getAttribute('data-seg'), val = sg.getAttribute('data-v');
        if (kind === 'wk' && +val.slice(1) !== week) { week = +val.slice(1); drawCtl(); drawRosters(); persist(); schedule(0); }
        else if (kind === 'mode' && val !== mode) { mode = val; tab = val; drawCtl(); persist(); paint(); }
        return;
      }
      var tb = t.closest('.tabs button');
      if (tb && root.contains(tb)) { tab = tb.getAttribute('data-tab'); paint(); return; }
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
      var tk = st.token;
      resEl.classList.add('busy');
      if (!st.res) resEl.innerHTML = '<div class="ld"><i></i><i></i><i></i><span>Loading draw banks and simulating ' + LEVELS[0].toLocaleString() + ' draws</span></div>';
      timer = setTimeout(function () { step(tk, 0); }, ms);
    }
    function step(tk, li) {
      if (tk !== st.token || !alive(root)) return;
      var wk = week, a = A.slice(), b = B.slice();
      T.simWeek(a, b, { week: wk, n: LEVELS[li], seed: 1, keepTotals: true }).then(function (r) {
        if (tk !== st.token || !alive(root)) return;
        st.res = extras(r); st.res.wk = wk; st.level = li; st.running = li < LEVELS.length - 1;
        resEl.classList.toggle('busy', st.running);
        paint();
        if (st.running) setTimeout(function () { step(tk, li + 1); }, 60);
      }).catch(function (e) { if (alive(root)) resEl.innerHTML = '<div class="empty">Simulation failed: ' + T.esc(e.message) + '</div>'; });
    }

    /* cats-won counts and points histograms from the engine's team totals (same tie rule as the engine) */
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
      var ha = new Float64Array(10), hb = new Float64Array(10);
      for (i = 0; i < n; i++) { ha[wa[i]]++; hb[wb[i]]++; }
      for (i = 0; i < 10; i++) { ha[i] /= n; hb[i] /= n; }
      r.ha = ha; r.hb = hb; r.sa = sorted(ta.fp); r.sb = sorted(tb.fp);
      return r;
    }

    /* ---------- result panels ---------- */
    function triBar(pa, pt, pb) {
      return '<span class="ms-tb"><i style="flex:' + pa.toFixed(4) + ';background:' + CA + '"></i><i style="flex:' + pt.toFixed(4) + ';background:var(--ln2)"></i><i style="flex:' + pb.toFixed(4) + ';background:' + CB + '"></i></span>';
    }
    function hero(R) {
      var cat = mode === 'cat', pa = cat ? R.pwin : R.pts.pa, pb = cat ? R.plose : 1 - R.pts.pa, pt = cat ? R.ptie : 0;
      var lead = pa >= pb ? 'A' : 'B', pl = Math.max(pa, pb);
      var sA = cat ? R.score.a : R.pts.a.mean, sB = cat ? R.score.b : R.pts.b.mean;
      var fm = function (v) { return cat ? v.toFixed(1) : Math.round(v).toLocaleString(); };
      var other = cat ? 'Points league: ' + (R.pts.pa >= 0.5 ? 'A' : 'B') + ' wins <b>' + pc(Math.max(R.pts.pa, 1 - R.pts.pa)) + '</b>' : '9-cat league: ' + (R.pwin >= R.plose ? 'A' : 'B') + ' wins <b>' + pc(Math.max(R.pwin, R.plose)) + '</b> (score ' + R.score.a.toFixed(1) + '–' + R.score.b.toFixed(1) + ')';
      var sw = R.swing.slice(0, 3).map(function (k) { var c = R.cats.filter(function (x) { return x.k === k; })[0]; return c.l + ' ' + Math.round(c.pa * 100) + '/' + Math.round(c.pb * 100); }).join(' · ');
      var body = '<div class="ms-hero"><div class="ms-sc"><span class="ms-s" style="color:' + CA + '">' + fm(sA) + '</span><span class="ms-dash">' + D + '</span><span class="ms-s" style="color:' + CB + '">' + fm(sB) + '</span></div>' +
        '<div class="ms-wp"><div class="ms-wl"><span style="color:' + CA + '"><b>' + pc(pa) + '</b> A wins</span>' + (pt > 0.004 ? '<span class="mu">' + pc(pt) + ' tie</span>' : '') + '<span style="color:' + CB + '"><b>' + pc(pb) + '</b> B wins</span></div>' + triBar(pa, pt, pb) +
        '<div class="ms-sub">' + (cat ? 'Expected categories won (ties split) and the odds of taking the week' : 'Expected ESPN points and the odds of outscoring') + ' · ' + wkName(R.wk) + ' · games A ' + R.gp.a.toFixed(1) + ' / B ' + R.gp.b.toFixed(1) + '</div></div>' +
        '<div class="ms-vd"><span class="lab">' + (pl < 0.55 ? 'TOSS-UP' : 'FAVOURITE') + '</span><span class="ms-fav" style="color:' + (lead === 'A' ? CA : CB) + '">Team ' + lead + '</span><span class="ms-sub">' + other + '</span>' + (cat && sw ? '<span class="ms-sub">Swing: ' + sw + '</span>' : '') + '</div></div>';
      return T.panel({ title: 'Projected result · ' + (cat ? '9-cat' : 'points'), code: 'MTCH', right: R.n.toLocaleString() + ' draws' + (st.running ? ' · refining…' : ''), body: body });
    }
    function catRows(R) {
      var sw = R.swing.slice(0, 3);
      var rows = R.cats.map(function (c) {
        var cd = T.cat(c.k), swing = sw.indexOf(c.k) >= 0, fa = c.pa >= c.pb;
        var tip = function (s) { return T.esc(s.q[0] == null ? '' : 'p10 ' + fmtCat(cd, s.q[0]) + ' · median ' + fmtCat(cd, s.q[1]) + ' · p90 ' + fmtCat(cd, s.q[2])); };
        return '<div class="ms-cr' + (swing ? ' sw' : '') + '"><span class="ms-cl">' + c.l + (c.inv ? '<i class="dim" data-tip="Turnovers: the lower total wins">↓</i>' : '') + '</span>' +
          '<span class="n ms-v" style="color:' + CA + '" data-tip="' + tip(c.a) + '">' + fmtCat(cd, c.a.mean) + '</span>' +
          '<span class="n ms-p' + (fa ? ' w' : '') + '" style="color:' + CA + '">' + pc(c.pa) + '</span>' + triBar(c.pa, c.pt, c.pb) +
          '<span class="n ms-p' + (!fa ? ' w' : '') + '" style="color:' + CB + '">' + pc(c.pb) + '</span>' +
          '<span class="n ms-v" style="color:' + CB + '" data-tip="' + tip(c.b) + '">' + fmtCat(cd, c.b.mean) + '</span>' +
          '<span class="ms-sw">' + (swing ? '<span class="tag am">SWING</span>' : '') + '</span></div>';
      }).join('');
      return '<div class="ms-ch"><span></span><span class="n" style="color:' + CA + '">A exp</span><span class="n" style="color:' + CA + '">P(win)</span><span></span><span class="n" style="color:' + CB + '">P(win)</span><span class="n" style="color:' + CB + '">B exp</span><span></span></div>' + rows;
    }
    function catsWonChart(R) {
      var W = 520, H = 170, L = 8, Bt = 20, T0 = 16, bw = (W - 2 * L) / 10, mx = 1e-9, i;
      for (i = 0; i < 10; i++) mx = Math.max(mx, R.ha[i], R.hb[i]);
      var s = '<svg class="ms-hist" viewBox="0 0 ' + W + ' ' + H + '">', base = H - Bt;
      for (i = 0; i < 10; i++) {
        var x = L + i * bw, ha = R.ha[i] / mx * (base - T0), hb = R.hb[i] / mx * (base - T0), g = bw * 0.1, w = (bw - g * 2) / 2;
        s += '<rect x="' + (x + g).toFixed(1) + '" y="' + (base - ha).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + ha.toFixed(1) + '" fill="' + CA + '" fill-opacity="' + (i > 4 ? .8 : .4) + '" data-tip="A wins exactly ' + i + ' categories: ' + pc(R.ha[i]) + '"/>' +
          '<rect x="' + (x + g + w).toFixed(1) + '" y="' + (base - hb).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hb.toFixed(1) + '" fill="' + CB + '" fill-opacity="' + (i > 4 ? .8 : .4) + '" data-tip="B wins exactly ' + i + ' categories: ' + pc(R.hb[i]) + '"/>';
        if (R.ha[i] > 0.02 || R.hb[i] > 0.02) {
          if (R.ha[i] >= R.hb[i]) s += '<text class="tk" x="' + (x + g + w / 2).toFixed(1) + '" y="' + (base - ha - 4).toFixed(1) + '" text-anchor="middle" fill="' + CA + '">' + Math.round(R.ha[i] * 100) + '</text>';
          else s += '<text class="tk" x="' + (x + g + w * 1.5).toFixed(1) + '" y="' + (base - hb - 4).toFixed(1) + '" text-anchor="middle" fill="' + CB + '">' + Math.round(R.hb[i] * 100) + '</text>';
        }
        s += '<text class="tk" x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + i + '</text>';
      }
      var ex = function (v) { return L + (v + 0.5) * bw; };
      s += '<line class="ax" x1="' + L + '" x2="' + (W - L) + '" y1="' + base + '" y2="' + base + '"/>' +
        '<line x1="' + ex(R.score.a).toFixed(1) + '" x2="' + ex(R.score.a).toFixed(1) + '" y1="' + T0 + '" y2="' + base + '" stroke="' + CA + '" stroke-dasharray="3 3"/>' +
        '<line x1="' + ex(R.score.b).toFixed(1) + '" x2="' + ex(R.score.b).toFixed(1) + '" y1="' + T0 + '" y2="' + base + '" stroke="' + CB + '" stroke-dasharray="3 3"/></svg>';
      return s;
    }
    function marginLine(R) {
      var k0 = R.margin.k0, pm = R.margin.p, mean = 0, i; for (i = 0; i < pm.length; i++) mean += (k0 + i) * pm[i];
      var big = 0; for (i = 0; i < pm.length; i++) if (Math.abs(k0 + i) >= 3) big += pm[i];
      return 'Mean margin <b>' + T.sg(mean, 1) + '</b> categories for A · decisive (3+ category gap) in <b>' + pc(big) + '</b> of sims.';
    }
    function ptsChart(R) {
      var lo = Math.min(R.pts.a.q[0], R.pts.b.q[0]), hi = Math.max(R.pts.a.q[2], R.pts.b.q[2]), pad = (hi - lo) * 0.35; lo -= pad; hi += pad;
      var step = nice((hi - lo) / 40), nb; lo = Math.floor(lo / step) * step; nb = Math.ceil((hi - lo) / step); hi = lo + nb * step;
      var n = R.n, hs = [R.totals.a.fp, R.totals.b.fp].map(function (arr) {
        var h = new Float64Array(nb), i; for (i = 0; i < n; i++) { var b = Math.floor((arr[i] - lo) / step); if (b >= 0 && b < nb) h[b]++; }
        var sm = new Float64Array(nb), ker = [0.06, 0.24, 0.4, 0.24, 0.06];
        for (var b2 = 0; b2 < nb; b2++) { var s2 = 0; for (var d = -2; d <= 2; d++) { var bb = b2 + d; if (bb >= 0 && bb < nb) s2 += h[bb] * ker[d + 2]; } sm[b2] = s2 / (n * step); }
        return sm;
      });
      var W = 640, Hh = 170, Lm = 10, Rm = 10, T0 = 10, plotB = Hh - 24, sp = hi - lo, X = function (v) { return Lm + (v - lo) / sp * (W - Lm - Rm); };
      var mx = 1e-9; hs.forEach(function (h) { for (var i = 0; i < h.length; i++) if (h[i] > mx) mx = h[i]; });
      var s = '<svg class="ms-hist ms-pts" viewBox="0 0 ' + W + ' ' + Hh + '" data-lo="' + lo + '" data-sp="' + sp + '">', ts = nice(sp / 7), v;
      for (v = Math.ceil(lo / ts) * ts; v <= hi + 1e-9; v += ts) s += '<line class="gl" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + T0 + '" y2="' + plotB + '"/><text class="tk" x="' + X(v).toFixed(1) + '" y="' + (plotB + 13) + '" text-anchor="middle">' + Math.round(v) + '</text>';
      s += '<line class="ax" x1="' + Lm + '" x2="' + (W - Rm) + '" y1="' + plotB + '" y2="' + plotB + '"/>';
      [[hs[0], CA, R.pts.a], [hs[1], CB, R.pts.b]].forEach(function (z) {
        var pts = [], i; for (i = 0; i < z[0].length; i++) pts.push(X(lo + (i + 0.5) * step).toFixed(1) + ' ' + (plotB - z[0][i] / mx * (plotB - T0 - 6)).toFixed(1));
        s += '<path d="M' + X(lo).toFixed(1) + ' ' + plotB + 'L' + pts.join('L') + 'L' + X(hi).toFixed(1) + ' ' + plotB + 'Z" fill="' + z[1] + '" fill-opacity=".15" stroke="' + z[1] + '" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<line x1="' + X(z[2].q[1]).toFixed(1) + '" x2="' + X(z[2].q[1]).toFixed(1) + '" y1="' + (T0 + 2) + '" y2="' + plotB + '" stroke="' + z[1] + '" stroke-dasharray="3 3"/>';
      });
      return s + '<line class="xh" x1="0" x2="0" y1="' + T0 + '" y2="' + plotB + '" style="display:none"/><rect class="hit" x="' + Lm + '" y="0" width="' + (W - Lm - Rm) + '" height="' + plotB + '" fill="transparent"/></svg>';
    }
    function wirePts(R) {
      var svg = resEl.querySelector('svg.ms-pts'); if (!svg) return;
      var vb = svg.viewBox.baseVal, xh = svg.querySelector('.xh'), lo = +svg.getAttribute('data-lo'), sp = +svg.getAttribute('data-sp'), L = 10, Rr = 10;
      svg.addEventListener('mousemove', function (e) {
        var r = svg.getBoundingClientRect(), sc = Math.min(r.width / vb.width, r.height / vb.height), offx = (r.width - vb.width * sc) / 2, px = (e.clientX - r.left - offx) / sc, v = lo + (px - L) / (vb.width - L - Rr) * sp;
        if (v < lo || v > lo + sp) { xh.style.display = 'none'; T.tip(null); return; }
        xh.style.display = ''; xh.setAttribute('x1', px); xh.setAttribute('x2', px);
        T.tip('<b>' + Math.round(v) + '+ points</b><br><span style="color:' + CA + '">■</span> Team A <b>' + pc(surv(R.sa, v)) + '</b><br><span style="color:' + CB + '">■</span> Team B <b>' + pc(surv(R.sb, v)) + '</b>', e.clientX, e.clientY);
      });
      svg.addEventListener('mouseleave', function () { xh.style.display = 'none'; T.tip(null); });
    }
    function ptsPanel(R) {
      var pa = R.pts.pa, d = R.pts.diff, row = function (nm, c, s) { return '<tr><td style="color:' + c + '" class="b">' + nm + '</td><td class="n">' + Math.round(s.mean).toLocaleString() + '</td><td class="n">' + Math.round(s.q[1]).toLocaleString() + '</td><td class="n mu">' + Math.round(s.q[0]).toLocaleString() + '–' + Math.round(s.q[2]).toLocaleString() + '</td></tr>'; };
      return T.panel({ title: 'Points league · ' + wkName(R.wk), code: 'PTS', right: 'ESPN default scoring',
        body: '<div class="ms-leg"><span style="color:' + CA + '"><i style="background:' + CA + '"></i>Team A</span><span style="color:' + CB + '"><i style="background:' + CB + '"></i>Team B</span><span class="mu">hover for P(≥ x)</span></div><div class="ms-hw">' + ptsChart(R) + '</div>' +
          '<table class="grid dense ms-pt"><thead><tr><th>Team</th><th class="n">Mean</th><th class="n">Median</th><th class="n">10–90%</th></tr></thead><tbody>' + row('Team A', CA, R.pts.a) + row('Team B', CB, R.pts.b) + '</tbody></table>' +
          '<div class="note">P(A outscores B) <b>' + pc(pa) + '</b> · median margin A−B <b>' + T.sg(d.q[1], 0) + '</b> points (10–90%: ' + T.sg(d.q[0], 0) + ' to ' + T.sg(d.q[2], 0) + '). ' +
          'Sportsbooks beat the sim on player points' + (T.meta.head && T.meta.head.books_pts_mse ? ' (MSE ' + T.fx(T.meta.head.books_pts_mse[0], 1) + ' vs ' + T.fx(T.meta.head.books_pts_mse[1], 1) + ', <span class="retro">RETRO</span>)' : '') + '; treat a points edge under about 55% as a coin flip.</div>' });
    }
    function playersPanel(R) {
      function side(list, c, nm) {
        var rows = list.map(function (id) { return { id: id, x: R.players[id] }; }).filter(function (r) { return r.x; }).sort(function (a, b) { return b.x.fp.mean - a.x.fp.mean; });
        return '<div class="ms-pcol"><div class="lab" style="color:' + c + '">' + nm + '</div>' + rows.map(function (r) {
          var p = T.P[r.id], mx = rows[0].x.fp.mean || 1;
          return '<div class="ms-pc"><span class="ms-nm2">' + T.plink(r.id, T.short(p.n)) + (r.x.approx ? ' <span class="tag am" data-tip="No draw bank: independent normals">~</span>' : '') + '</span><span class="n mu">' + r.x.eg.toFixed(1) + 'g</span><span class="n">' + Math.round(r.x.fp.mean) + '</span><i style="width:' + (r.x.fp.mean / mx * 100).toFixed(0) + '%;background:' + c + '"></i></div>';
        }).join('') + '</div>';
      }
      return T.panel({ title: 'Contribution · ' + wkName(R.wk), code: 'FP', right: 'mean ESPN points', body: '<div class="ms-pg">' + side(R.a, CA, 'Team A') + side(R.b, CB, 'Team B') + '</div>' });
    }

    function paint() {
      var R = st.res;
      if (!alive(root)) return;
      if (!A.length || !B.length) { resEl.innerHTML = '<div class="empty">Both teams need at least one player. Pick a preset above.</div>'; return; }
      if (!R) return;
      var tabs = T.tabs([['cat', '9-category'], ['pts', 'Points']], tab, 'mtab');
      var body;
      if (tab === 'cat') {
        body = T.panel({ title: 'Category win probability · ' + wkName(R.wk), code: '9CAT', right: 'bars: A wins · tie · B wins', body: '<div class="ms-cats">' + catRows(R) + '</div>' }) +
          '<div class="ms-g2">' + T.panel({ title: 'Categories won', code: 'DIST', right: 'dashed = expected', body: '<div class="ms-hw">' + catsWonChart(R) + '</div><div class="note">' + marginLine(R) + ' Ties in a category count for neither team.</div>' }) + playersPanel(R) + '</div>';
      } else body = '<div class="ms-g2">' + ptsPanel(R) + playersPanel(R) + '</div>';
      var honest = '<div class="honest"><b>Method.</b> ' + R.n.toLocaleString() + ' correlated sim draws: teammates share a simulated game (usage, pace and minutes move together), opponents in the same real game are not correlated, and each player plays with his availability probability per game (' + T.asof('inj') + '). ' +
        'Projections come from the latest sim run (through ' + T.day(T.meta.sim_thru, true) + '); lineup decisions, in-week injuries and past-game context are not modelled. FG% and FT% are team ratios of summed makes and attempts. Same rosters and week always give the same answer (fixed seed).</div>';
      resEl.innerHTML = hero(R) + tabs + body + honest;
      wirePts(R);
    }

    drawCtl(); drawRosters(); persist(); schedule(0);
    return function () { st.token++; clearTimeout(timer); T.tip(null); };
  }

  /* ---------------- presets: rank by the current scoring basis, expected games this week included ---------------- */
  function preset(kind, week, mode) {
    var r = T.rank(T.POOL, { basis: mode === 'pts' ? 'espn' : '9cat', mode: 'wk', week: week }).map(function (x) { return x.p.id; });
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
      '.v-MTCH .ms-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }',
      '.v-MTCH .ms-sep { flex: 1; min-width: 6px; }',
      '.v-MTCH .ms-bar .chip { text-decoration: none; }',
      '.v-MTCH .ms-main { display: grid; grid-template-columns: minmax(0, 560px) minmax(0, 1fr); gap: 10px; align-items: start; }',
      '.v-MTCH .ms-rosters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }',
      '.v-MTCH .ms-res { min-width: 0; display: grid; gap: 10px; transition: opacity .15s; }',
      '.v-MTCH .ms-res.busy { opacity: .92; }',
      '.v-MTCH .ms-ros > header { border-bottom-color: var(--c); }',
      '.v-MTCH .ms-add { display: flex; gap: 6px; align-items: center; margin-bottom: 8px; }',
      '.v-MTCH .ms-sb { position: relative; flex: 1; min-width: 0; }',
      '.v-MTCH .ms-sb input { width: 100%; height: 24px; }',
      '.v-MTCH .ms-sr { position: absolute; top: 26px; left: 0; z-index: 30; width: 330px; background: var(--pn); border: 1px solid var(--ln2); box-shadow: 0 18px 40px #000a; }',
      '.v-MTCH .ms-sr a { display: flex; justify-content: space-between; gap: 12px; padding: 5px 10px; font-size: 12px; border-left: 2px solid transparent; }',
      '.v-MTCH .ms-sr a span.mu { font: 10.5px var(--mono); white-space: nowrap; }',
      '.v-MTCH .ms-sr a.on, .v-MTCH .ms-sr a:hover { background: var(--pn2); border-left-color: var(--ac); color: var(--tx); }',
      '.v-MTCH .ms-paste { display: grid; gap: 6px; margin-bottom: 8px; }',
      '.v-MTCH .ms-paste textarea { height: auto; padding: 6px 8px; resize: vertical; width: 100%; line-height: 1.4; }',
      '.v-MTCH .ms-paste .chip { justify-self: start; }',
      '.v-MTCH .ms-pr { display: grid; grid-template-columns: minmax(0, 1fr) 18px 38px 30px 32px 18px; gap: 6px; align-items: center; height: 24px; border-bottom: 1px solid var(--ln); font-size: 12px; }',
      '.v-MTCH .ms-pr:hover { background: var(--pn2); }',
      '.v-MTCH .ms-pr .mu { font: 10.5px var(--mono); }',
      '.v-MTCH .ms-pr .n { text-align: right; font: 11px var(--mono); }',
      '.v-MTCH .ms-pr .tag { justify-self: start; }',
      '.v-MTCH .ms-lg { display: flex; }',
      '.v-MTCH .ms-pr .tag:empty { display: none; }',
      '.v-MTCH .ms-nm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-MTCH .ms-pr button { color: var(--dim); font: 14px/20px var(--mono); text-align: center; }',
      '.v-MTCH .ms-pr button:hover { color: var(--dn); }',
      '.v-MTCH .ms-hero { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px 28px; align-items: center; }',
      '.v-MTCH .ms-sc { display: flex; align-items: baseline; gap: 12px; }',
      '.v-MTCH .ms-s { font: 600 44px/1 var(--mono); letter-spacing: -.04em; }',
      '.v-MTCH .ms-dash { color: var(--dim); font: 28px var(--mono); }',
      '.v-MTCH .ms-wl { display: flex; justify-content: space-between; font: 12px var(--mono); margin-bottom: 5px; }',
      '.v-MTCH .ms-wl b { font-size: 18px; font-weight: 600; letter-spacing: -.02em; }',
      '.v-MTCH .ms-sub { font: 11px var(--mono); color: var(--mu); margin-top: 5px; }',
      '.v-MTCH .ms-sub b { color: var(--tx2); font-weight: 600; }',
      '.v-MTCH .ms-vd { display: grid; gap: 2px; justify-items: end; text-align: right; max-width: 300px; }',
      '.v-MTCH .ms-vd .lab { color: var(--ac); }',
      '.v-MTCH .ms-vd .ms-sub { margin-top: 2px; }',
      '.v-MTCH .ms-fav { font: 600 24px/1.1 var(--sans); letter-spacing: -.01em; }',
      '.v-MTCH .ms-tb { display: flex; height: 8px; gap: 1px; width: 100%; min-width: 80px; }',
      '.v-MTCH .ms-tb i { display: block; height: 100%; }',
      '.v-MTCH .tabs { margin: 0; }',
      '.v-MTCH .ms-cats { display: grid; gap: 0; }',
      '.v-MTCH .ms-cr, .v-MTCH .ms-ch { display: grid; grid-template-columns: 46px 52px 46px minmax(120px, 1fr) 46px 52px 60px; gap: 8px; align-items: center; height: 31px; border-bottom: 1px solid var(--ln); }',
      '.v-MTCH .ms-ch { height: 22px; font: 600 9.5px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--mu); }',
      '.v-MTCH .ms-ch span.n { text-align: right; }',
      '.v-MTCH .ms-cr.sw { background: var(--ac2); box-shadow: inset 2px 0 0 var(--ac); }',
      '.v-MTCH .ms-cl { font: 600 12.5px var(--sans); padding-left: 6px; }',
      '.v-MTCH .ms-cl i { font-style: normal; margin-left: 3px; }',
      '.v-MTCH .ms-v { text-align: right; font: 12px var(--mono); }',
      '.v-MTCH .ms-p { text-align: right; font: 12px var(--mono); opacity: .7; }',
      '.v-MTCH .ms-p.w { opacity: 1; font-weight: 600; font-size: 13px; }',
      '.v-MTCH .ms-sw { text-align: left; }',
      '.v-MTCH .ms-g2 { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 10px; align-items: start; }',
      '.v-MTCH .ms-hw { width: 100%; }',
      '.v-MTCH svg.ms-hist { width: 100%; height: auto; display: block; overflow: visible; }',
      '.v-MTCH svg.ms-hist .gl { stroke: var(--ln); shape-rendering: crispEdges; }',
      '.v-MTCH svg.ms-hist .ax { stroke: var(--ln2); }',
      '.v-MTCH svg.ms-hist .tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-MTCH svg.ms-hist .xh { stroke: var(--tx2); stroke-dasharray: 2 2; }',
      '.v-MTCH .ms-leg { display: flex; gap: 16px; font: 11.5px var(--mono); margin-bottom: 4px; }',
      '.v-MTCH .ms-leg i { display: inline-block; width: 8px; height: 8px; margin-right: 6px; }',
      '.v-MTCH .ms-pg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }',
      '.v-MTCH .ms-pcol .lab { margin-bottom: 4px; }',
      '.v-MTCH .ms-pc { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 28px 36px; gap: 4px; align-items: center; height: 22px; font-size: 11.5px; border-bottom: 1px solid var(--ln); }',
      '.v-MTCH .ms-pc .n { text-align: right; font: 11px var(--mono); }',
      '.v-MTCH .ms-nm2 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '.v-MTCH .ms-pc i { position: absolute; left: 0; bottom: 0; height: 2px; opacity: .8; }',
      '.v-MTCH .ms-pt { margin-top: 6px; }',
      '@container pane (max-width: 900px) {',
      '  .v-MTCH .ms-main { grid-template-columns: minmax(0, 1fr); }',
      '  .v-MTCH .ms-g2 { grid-template-columns: minmax(0, 1fr); }',
      '  .v-MTCH .ms-hero { grid-template-columns: minmax(0, 1fr); }',
      '  .v-MTCH .ms-vd { justify-items: start; text-align: left; }',
      '  .v-MTCH .ms-s { font-size: 32px; }',
            '  .v-MTCH .ms-cr, .v-MTCH .ms-ch { grid-template-columns: 38px 42px 40px minmax(60px, 1fr) 40px 42px 0; gap: 5px; }',
      '  .v-MTCH .ms-sw { display: none; }',
      '}',
      '@container pane (max-width: 560px) { .v-MTCH .ms-rosters { grid-template-columns: minmax(0, 1fr); } }',
      '@media (max-width: 1250px) { .v-MTCH .ms-main { grid-template-columns: minmax(0, 1fr); } .v-MTCH .ms-g2 { grid-template-columns: minmax(0, 1fr); } }'
    ].join('\n');
    document.head.appendChild(s);
  }
})();
