/* TRDE — Trade analyzer (VIEWS-E). Route #/TRDE/<give pids,>/<get pids,>[/W<i>][/REF]  (an empty side is written 0).
   Value both ways (ESPN pts and 9-cat z, games left × availability), fairness band from the draw bank, and the shift in
   your weekly category win profile against a league-average opponent (T.simWeek). No player data lives in this file. */
(function () {
  'use strict';
  var M = T.MINUS, D = T.DASH;

  function css() {
    if (document.getElementById('css-TRDE')) return;
    var s = document.createElement('style'); s.id = 'css-TRDE';
    s.textContent = [
      '.v-TRDE .tr-top { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 10px; margin-bottom: 10px; }',
      '.v-TRDE .tr-ctl { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }',
      '.v-TRDE .tr-btn { font: 600 10px/20px var(--mono); letter-spacing: .06em; color: var(--mu); border: 1px solid var(--ln2); padding: 0 8px; }',
      '.v-TRDE .tr-btn:hover { color: var(--ac); border-color: var(--acln); }',
      '.v-TRDE table.grid td.nm { white-space: nowrap; max-width: 230px; overflow: hidden; text-overflow: ellipsis; }',
      '.v-TRDE .tr-nm { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }',
      '.v-TRDE .tr-x { color: var(--dim); font: 13px/1 var(--mono); width: 18px; text-align: center; }',
      '.v-TRDE .tr-x:hover { color: var(--dn); }',
      '.v-TRDE tr.tot td { border-top: 1px solid var(--ln2); background: var(--pn2); font-weight: 600; }',
      '.v-TRDE .tr-add { position: relative; padding: 8px 10px; border-top: 1px solid var(--ln); }',
      '.v-TRDE .tr-add .in { width: 100%; height: 26px; }',
      '.v-TRDE .tr-res { position: absolute; left: 10px; right: 10px; top: 36px; z-index: 6; background: var(--pn2); border: 1px solid var(--ln2); box-shadow: 0 14px 30px #000b; max-height: 260px; overflow: auto; }',
      '.v-TRDE .tr-res button { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; width: 100%; text-align: left; padding: 5px 8px; font: 12px var(--mono); border-left: 2px solid transparent; }',
      '.v-TRDE .tr-res button:hover, .v-TRDE .tr-res button.on { background: var(--pn); border-left-color: var(--ac); }',
      '.v-TRDE .tr-v { display: grid; grid-template-columns: minmax(230px,.8fr) minmax(0,2fr) minmax(210px,.8fr); gap: 22px; align-items: center; }',
      '.v-TRDE .tr-verdict { font: 600 25px/1.1 var(--sans); letter-spacing: -.015em; margin: 4px 0 6px; }',
      '.v-TRDE .tr-verdict.up { color: var(--up); } .v-TRDE .tr-verdict.dn { color: var(--dn); } .v-TRDE .tr-verdict.fair { color: var(--ac); }',
      '.v-TRDE .tr-vs { font: 11.5px/1.5 var(--mono); color: var(--tx2); }',
      '.v-TRDE .tr-band svg { display: block; width: 100%; overflow: visible; }',
      '.v-TRDE .tr-band .tk { font: 10px var(--mono); fill: var(--mu); }',
      '.v-TRDE .tr-cs { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 1px; background: var(--ln); border: 1px solid var(--ln); margin-bottom: 12px; }',
      '.v-TRDE .tr-cs > div { background: var(--pn); padding: 8px 12px; }',
      '.v-TRDE .tr-cs .big { font-size: 20px; margin-top: 4px; }',
      '.v-TRDE .tr-cs .big s { text-decoration: none; color: var(--dim); font-size: 13px; margin: 0 5px; }',
      '.v-TRDE .tr-cr { display: grid; grid-template-columns: 50px minmax(120px,1.25fr) 112px minmax(120px,1.25fr) 112px 56px; gap: 14px; align-items: center; padding: 5px 4px; border-bottom: 1px solid var(--ln); min-height: 34px; }',
      '.v-TRDE .tr-cr.h { min-height: 0; padding-bottom: 6px; border-bottom-color: var(--ln2); }',
      '.v-TRDE .tr-cr .mono { font-size: 11.5px; text-align: right; white-space: nowrap; }',
      '.v-TRDE .tr-cr .mono .dim { margin: 0 3px; }',
      '.v-TRDE .zb, .v-TRDE .wb { position: relative; height: 18px; }',
      '.v-TRDE .zb::before { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: var(--ln2); }',
      '.v-TRDE .wb::before { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: var(--ln2); }',
      '.v-TRDE .zb i, .v-TRDE .wb i { position: absolute; height: 7px; }',
      '.v-TRDE .zb i.a, .v-TRDE .wb i.a { top: 1px; background: var(--dim); }',
      '.v-TRDE .zb i.b, .v-TRDE .wb i.b { top: 10px; background: var(--ac); }',
      '.v-TRDE .wb i { left: 0; }',
      '.v-TRDE .tr-note { font: 11px/1.5 var(--mono); color: var(--mu); margin: 8px 2px 0; }',
      '.v-TRDE .tr-note b { color: var(--tx2); font-weight: 600; }',
      '.v-TRDE .tr-mid { margin-bottom: 10px; }',
      '@container pane (max-width: 900px) {',
      '  .v-TRDE .tr-top { grid-template-columns: minmax(0,1fr); }',
      '  .v-TRDE .tr-v { grid-template-columns: minmax(0,1fr); gap: 10px; }',
      '  .v-TRDE .tr-verdict { font-size: 20px; }',
      '  .v-TRDE .tr-cs { grid-template-columns: repeat(2, minmax(0,1fr)); }',
      '  .v-TRDE .tr-cr { grid-template-columns: 44px minmax(60px,1fr) minmax(60px,1fr) 52px; gap: 8px; }',
      '  .v-TRDE .tr-cr .zt, .v-TRDE .tr-cr .wt { display: none; }',
      '  .v-TRDE .hid-n { display: none; }',
      '}',
      '@media (max-width: 1100px) { .v-TRDE .tr-top { grid-template-columns: minmax(0,1fr); } .v-TRDE .tr-v { grid-template-columns: minmax(0,1fr); } }'
    ].join('\n');
    document.head.appendChild(s);
  }
  function alive(el) { return el && document.body.contains(el); }
  function gauss(r) { var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function ld(msg) { return '<div class="ld"><i></i><i></i><i></i><span>' + msg + '</span></div>'; }
  function ids(s) { var seen = {}; return String(s || '').split(',').map(Number).filter(function (x) { if (!x || !T.P[x] || seen[x]) return false; seen[x] = 1; return true; }); }
  function ros(p) { var r = p.ros || { g: 0, eg: 0 }; return { g: r.g, eg: r.eg, fp: p.fp * r.eg, z: p.z9 * r.eg }; }
  function sum(list, f) { return list.reduce(function (s, id) { return s + f(T.P[id]); }, 0); }
  function sgn(v, n) { return '<span class="' + T.cls(v, 1e-9) + '">' + T.sg(v, n) + '</span>'; }

  /* my roster = side A of the MTCH view's localStorage `ft.mtch` = {a: [pid…], b: [pid…], w, mode, src} (read-only).
     src 'preset' means MTCH filled demo rosters itself; that is not the user's roster, so it is ignored. */
  function readRoster() {
    var o, out = [], seen = {};
    try { o = JSON.parse(localStorage.getItem('ft.mtch') || 'null'); } catch (e) { return []; }
    if (!o || !Array.isArray(o.a) || o.src === 'preset') return [];
    o.a.forEach(function (x) { var id = +x; if (id && T.P[id] && !seen[id]) { seen[id] = 1; out.push(id); } });
    return out;
  }

  /* ---------- rest-of-season distribution of (get − give) ESPN points, from the draw bank ---------- */
  function rosTotals(pids, n, seed) {
    var rnd = T.rng(seed), td = T.today(), last = T.W[T.W.length - 1].e;
    return Promise.all(pids.map(function (id) { return T.draws(id).catch(function () { return null; }); })).then(function (ds) {
      var out = {};
      pids.forEach(function (id, k) {
        var p = T.P[id], d = ds[k], arr = new Float32Array(n), r = ros(p), win = T.pgames(p, { from: td, to: last }), pps = win.map(function (x) { return x.pp == null ? 1 : x.pp; });
        var sp = pps.reduce(function (s, v) { return s + v; }, 0), rest = Math.max(0, r.g - win.length), ar = rest ? Math.min(1, Math.max(0, (r.eg - sp) / rest)) : 0;
        var se = (p.fpsd || 0) / Math.sqrt(p.g10 || 10), fps = null, i, j, w, G, tot, dl;
        if (d) { fps = new Float32Array(d.n); for (j = 0; j < d.n; j++) fps[j] = T.score({ pts: d.pts[j], reb: d.reb[j], ast: d.ast[j], fg3: d.fg3[j], stl: d.stl[j], blk: d.blk[j], tov: d.tov[j], fgm: d.fgm[j], fga: d.fga[j], ftm: d.ftm[j], fta: d.fta[j] }); }
        for (i = 0; i < n; i++) {
          G = 0; for (w = 0; w < pps.length; w++) if (rnd() < pps[w]) G++; for (w = 0; w < rest; w++) if (rnd() < ar) G++;
          dl = se * gauss(rnd); tot = 0;
          if (fps) { for (w = 0; w < G; w++) tot += fps[(rnd() * d.n) | 0]; } else tot = G * p.fp + Math.sqrt(G) * (p.fpsd || 0) * gauss(rnd);
          arr[i] = tot + G * dl;
        }
        out[id] = { arr: arr, approx: !d };
      });
      return out;
    });
  }

  /* ---------- team construction for the weekly sim ---------- */
  function ranked() { return T.rank(T.POOL, { basis: 'espn' }); }
  function pickRanks(R, count, lo, hi, used) {
    var out = [], i, t, j;
    for (i = 0; i < count; i++) {
      t = count > 1 ? Math.round(lo + (hi - lo) * i / (count - 1)) : lo;
      for (j = t - 1; j < R.length; j++) { var id = R[j].p.id; if (!used[id]) { used[id] = 1; out.push(id); break; } }
    }
    return out;
  }
  function buildTeams(give, get, roster) {
    var R = ranked(), used = {}, notes = [], base, N, opp, i;
    give.concat(get).forEach(function (id) { used[id] = 1; });
    if (roster) { base = roster.slice(); give.forEach(function (id) { if (base.indexOf(id) < 0) base.push(id); }); base.forEach(function (id) { used[id] = 1; }); N = base.length; }
    else { N = Math.max(13, give.length + 5); }
    var oN = Math.max(8, Math.min(16, N));
    opp = pickRanks(R, oN, 40, 160, used);
    if (!roster) { base = pickRanks(R, N - give.length, 45, 155, used).concat(give); }
    var gets = get.filter(function (id) { return base.indexOf(id) < 0; });
    var after = base.filter(function (id) { return give.indexOf(id) < 0; }).concat(gets), dropped = [], added = [], x;
    while (after.length > N) {
      var cand = after.filter(function (id) { return gets.indexOf(id) < 0; }); if (!cand.length) cand = after.slice();
      cand.sort(function (a, b) { return ros(T.P[a]).fp - ros(T.P[b]).fp; }); x = cand[0]; after.splice(after.indexOf(x), 1); dropped.push(x);
    }
    var ix = 179;
    while (after.length < N && ix < R.length) { x = R[ix++].p.id; if (!used[x] && after.indexOf(x) < 0) { used[x] = 1; after.push(x); added.push(x); } }
    return { before: base, after: after, opp: opp, dropped: dropped, added: added, N: N, oN: oN };
  }
  function teamZ(list) {
    var o = {}; T.CATS9.forEach(function (c) { o[c.k] = 0; });
    list.forEach(function (id) { var p = T.P[id], f = p.ros && p.ros.g ? p.ros.eg / p.ros.g : 0; T.CATS9.forEach(function (c) { o[c.k] += (p.z[c.k] || 0) * f; }); });
    return o;
  }

  /* ---------- band graphic ---------- */
  function bandSvg(arr, q, w, h) {
    var lo = q.p01, hi = q.p99, nb = 44, st = (hi - lo) / nb || 1, hist = [], i, mx = 0, ml = 4, pw = w - 8, H = h - 22;
    for (i = 0; i < nb; i++) hist.push(0);
    for (i = 0; i < arr.length; i++) { var b = Math.floor((arr[i] - lo) / st); if (b < 0) b = 0; if (b >= nb) b = nb - 1; hist[b]++; }
    hist.forEach(function (v) { if (v > mx) mx = v; });
    var X = function (v) { return ml + Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * pw; }, s = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">';
    for (i = 0; i < nb; i++) {
      var x0 = lo + i * st, x1 = x0 + st, bh = hist[i] / mx * (H - 4), mid = (x0 + x1) / 2, inb = mid >= q.p10 && mid <= q.p90;
      s += '<rect x="' + X(x0).toFixed(1) + '" y="' + (H - bh).toFixed(1) + '" width="' + Math.max(1, X(x1) - X(x0) - 1).toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + (mid >= 0 ? 'var(--up)' : 'var(--dn)') + '" opacity="' + (inb ? 0.62 : 0.2) + '"/>';
    }
    s += '<line x1="0" x2="' + w + '" y1="' + H + '" y2="' + H + '" stroke="var(--ln2)"/>';
    if (lo < 0 && hi > 0) s += '<line x1="' + X(0).toFixed(1) + '" x2="' + X(0).toFixed(1) + '" y1="0" y2="' + (H + 5) + '" stroke="var(--tx2)" stroke-dasharray="2 3"/><text class="tk" x="' + (X(0) + 4).toFixed(1) + '" y="9">even</text>';
    s += '<line x1="' + X(q.p50).toFixed(1) + '" x2="' + X(q.p50).toFixed(1) + '" y1="0" y2="' + H + '" stroke="var(--tx)" stroke-width="1.5"/>';
    s += '<line x1="' + X(q.p10).toFixed(1) + '" x2="' + X(q.p90).toFixed(1) + '" y1="' + (H + 8) + '" y2="' + (H + 8) + '" stroke="var(--ac)" stroke-width="2"/>';
    s += '<text class="tk" x="' + X(q.p10).toFixed(1) + '" y="' + (h - 3) + '" text-anchor="end">' + T.sg(q.p10, 0) + '</text><text class="tk" x="' + X(q.p90).toFixed(1) + '" y="' + (h - 3) + '" text-anchor="start">' + T.sg(q.p90, 0) + '</text>';
    return s + '</svg>';
  }

  function verdict(pa, med, zgap) {
    var t, c, s;
    if (pa >= 0.8) { t = 'Favors you'; c = 'up'; } else if (pa >= 0.6) { t = 'Leans your way'; c = 'up'; } else if (pa > 0.4) { t = 'Fair: inside the noise'; c = 'fair'; } else if (pa > 0.2) { t = 'Leans their way'; c = 'dn'; } else { t = 'Favors them'; c = 'dn'; }
    s = 'Median rest-of-season gap ' + T.sg(med, 0) + ' ESPN pts; you come out ahead in ' + T.pct(pa) + ' of draws. ';
    if (zgap != null) { var agree = (zgap > 0) === (med > 0) || Math.abs(zgap) < 1; s += '9-cat ROS z gap ' + T.sg(zgap, 1) + (agree ? ', the same direction.' : ', the opposite direction: the two scoring systems disagree.'); }
    return { t: t, c: c, s: s };
  }

  T.view('TRDE', {
    name: 'Trade', desc: 'Rest-of-season value, category profile shift, fairness band',
    render: function (root, args, ctx) {
      css();
      var give = ids(args[0]), get = ids(args[1]).filter(function (id) { return give.indexOf(id) < 0; });
      var example = !give.length && !get.length && !args.length;
      if (example) {   // first visit: a 2-for-2 around the top-30 line, healthy players only
        var ok = T.POOL.filter(function (p) { var st = T.status(p); return !st || st.s === 'PRB' || st.s === 'DTD'; });
        give = [ok[20].id, ok[39].id]; get = [ok[27].id, ok[31].id];
      }
      var cw = Math.max(0, T.week()), wk = cw, useRef = false, left = (Date.parse(T.W[cw].e + 'T12:00:00Z') - Date.parse(T.today() + 'T12:00:00Z')) / 864e5;
      if (left < 3 && T.W[cw + 1]) wk = cw + 1;
      var dflt = wk;   // a week with 2 or fewer days left is too thin to say anything: open on the next one
      args.slice(2).forEach(function (a) { var u = String(a).toUpperCase(), m = /^W(\d)$/.exec(u); if (m && T.W[+m[1]]) wk = +m[1]; else if (u === 'REF') useRef = true; });
      var mine = readRoster(), hasRoster = mine.length >= 5, rosterOn = hasRoster && !useRef;
      var gen = {}, hrefOf = function (g, t, extra) { return T.href('TRDE', [g.length ? g.join(',') : '0', t.length ? t.join(',') : '0'].concat(extra || [])); };
      function extras() { var e = []; if (wk !== dflt) e.push('W' + wk); if (useRef) e.push('REF'); return e; }
      function nav(g, t) { ctx.go(hrefOf(g, t, extras())); }
      function rec() { if (!example) ctx.replace(hrefOf(give, get, extras())); }

      function side(key, list, other) {
        var rows = list.map(function (id) {
          var p = T.P[id], r = ros(p);
          return '<tr><td style="width:22px;padding-right:0"><button class="tr-x" data-rm="' + key + ':' + id + '" title="Remove">×</button></td>' +
            '<td class="nm"><a class="tr-nm" href="#/PLYR/' + id + '">' + T.logo(p.t) + T.esc(p.n) + '</a> <span class="mu mono sm">' + T.esc(p.pos) + '</span> ' + T.stag(p) + '</td>' +
            '<td class="n">' + T.fx(p.fp, 1) + '</td><td class="n hid-n">' + T.fx(r.eg, 0) + '<span class="dim">/' + r.g + '</span></td><td class="n b">' + T.fx(r.fp, 0) + '</td><td class="n hid-n">' + T.sg(p.z9, 1) + '</td><td class="n">' + T.sg(r.z, 0) + '</td></tr>';
        }).join('') || '<tr><td colspan="7" class="dim sm" style="height:40px;text-align:center">No players yet. Add one below.</td></tr>';
        var tf = sum(list, function (p) { return ros(p).fp; }), tz = sum(list, function (p) { return ros(p).z; });
        var tot = list.length ? '<tr class="tot"><td></td><td>' + list.length + ' player' + (list.length > 1 ? 's' : '') + '</td><td class="n">' + T.fx(sum(list, function (p) { return p.fp; }), 1) + '</td><td class="n hid-n">' + T.fx(sum(list, function (p) { return ros(p).eg; }), 0) + '</td><td class="n">' + T.fx(tf, 0) + '</td><td class="n hid-n">' + T.sg(sum(list, function (p) { return p.z9; }), 1) + '</td><td class="n">' + T.sg(tz, 0) + '</td></tr>' : '';
        return T.panel({
          title: key === 'give' ? 'You give' : 'You get', code: key === 'give' ? 'OUT' : 'IN', right: T.asof('proj'), flush: true,
          body: '<table class="grid dense"><thead><tr><th></th><th>Player</th><th class="n">FP/G</th><th class="n hid-n">G left</th><th class="n">ROS FP</th><th class="n hid-n">z/G</th><th class="n">ROS z</th></tr></thead><tbody>' + rows + tot + '</tbody></table>' +
            '<div class="tr-add"><input class="in" data-in="' + key + '" placeholder="Add to ' + (key === 'give' ? 'give' : 'get') + ' side: name, initials, team…" autocomplete="off" spellcheck="false"><div class="tr-res" hidden></div></div>'
        });
      }

      var ctl = '<span class="tr-ctl"><button class="tr-btn" data-swap type="button">⇄ SWAP SIDES</button>' + (hasRoster ? T.seg('ros', rosterOn ? 'mtch' : 'ref', [['mtch', 'MY ROSTER (MTCH)'], ['ref', 'REFERENCE']]) : '<span class="mu mono sm" data-tip="No roster saved by MTCH yet (localStorage ft.mtch). The sim uses a reference roster of fillers.">no MTCH roster</span>') + '</span>';
      root.innerHTML = T.head('Trade', 'TRDE', 'rest-of-season value, category shift, fairness', ctl + ' ' + T.asof('desk')) +
        (example ? '<div class="honest"><b>Example:</b> a 2-for-2 between healthy players ranked 21–40 in ESPN points. Edit either side below, or type <b>TRDE give / get</b> in the command line.</div>' : '') +
        '<div class="tr-top">' + side('give', give) + side('get', get) + '</div>' +
        '<div class="tr-mid" data-p="verdict"></div><div data-p="cats"></div>';

      /* ---------- events ---------- */
      function results(inp) {
        var q = inp.value.trim(), box = inp.nextElementSibling, taken = give.concat(get);
        if (!q) { box.hidden = true; box.innerHTML = ''; return; }
        var hits = T.findPlayers(q, { skip: taken, team: true });
        box.innerHTML = hits.map(function (p, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-add="' + inp.dataset.in + ':' + p.id + '"><span>' + T.logo(p.t) + ' ' + T.esc(p.n) + '</span><span class="mu">' + T.esc(p.pos) + ' ' + p.t + '</span><span class="ac">' + T.fx(p.fp, 1) + '</span></button>'; }).join('') || '<div class="empty" style="padding:10px">No match</div>';
        box.hidden = false;
      }
      function add(spec) { var a = spec.split(':'), id = +a[1]; if (a[0] === 'give') nav(give.concat([id]), get); else nav(give, get.concat([id])); }
      function onInput(e) { if (e.target.matches && e.target.matches('input[data-in]')) results(e.target); }
      function onKey(e) {
        var inp = e.target; if (!inp.matches || !inp.matches('input[data-in]')) return;
        var box = inp.nextElementSibling, bs = Array.prototype.slice.call(box.querySelectorAll('button')), cur = bs.findIndex(function (b) { return b.classList.contains('on'); });
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!bs.length) return; bs.forEach(function (b) { b.classList.remove('on'); }); bs[(cur + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].classList.add('on'); }
        else if (e.key === 'Enter') { e.preventDefault(); var b = bs[Math.max(0, cur)]; if (b) add(b.dataset.add); }
        else if (e.key === 'Escape') { inp.value = ''; box.hidden = true; }
      }
      function onClick(e) {
        var t = e.target, b;
        if ((b = t.closest('[data-add]'))) { e.preventDefault(); add(b.dataset.add); return; }
        if ((b = t.closest('[data-rm]'))) { var a = b.dataset.rm.split(':'), id = +a[1]; e.preventDefault(); if (a[0] === 'give') nav(give.filter(function (x) { return x !== id; }), get); else nav(give, get.filter(function (x) { return x !== id; })); return; }
        if (t.closest('[data-swap]')) { nav(get, give); return; }
        if ((b = t.closest('[data-seg=ros] button'))) { useRef = b.dataset.v === 'ref'; ctx.go(hrefOf(give, get, extras())); return; }
        if ((b = t.closest('[data-seg=wk] button'))) { wk = +b.dataset.v; rec(); catPanel(); return; }
        if (!t.closest('.tr-add')) root.querySelectorAll('.tr-res').forEach(function (r) { r.hidden = true; });
      }
      root.addEventListener('input', onInput); root.addEventListener('keydown', onKey); root.addEventListener('click', onClick);

      /* ---------- verdict panel ---------- */
      var vEl = root.querySelector('[data-p=verdict]'), cEl = root.querySelector('[data-p=cats]');
      function verdictPanel() {
        if (!give.length || !get.length) {
          vEl.innerHTML = T.panel({ title: 'Fairness band', code: 'ROS', right: T.asof('draws'), body: '<div class="empty" style="padding:22px">' + (!give.length && !get.length ? 'Add players to both sides to see the deal.' : 'Add at least one player to the ' + (give.length ? 'get' : 'give') + ' side.') + '</div>' });
          cEl.innerHTML = '';
          return;
        }
        var key = give.join() + '|' + get.join();
        vEl.innerHTML = T.panel({ title: 'Fairness band', code: 'ROS', right: T.asof('draws'), body: ld('Sampling the draw bank') });
        rosTotals(give.concat(get), 4000, 5).then(function (R) {
          if (!alive(root) || key !== give.join() + '|' + get.join()) return;
          var n = 4000, diff = new Float32Array(n), i, approx = false;
          give.forEach(function (id) { if (R[id].approx) approx = true; for (i = 0; i < n; i++) diff[i] -= R[id].arr[i]; });
          get.forEach(function (id) { if (R[id].approx) approx = true; for (i = 0; i < n; i++) diff[i] += R[id].arr[i]; });
          var q = T.quant(diff, [0.01, 0.1, 0.5, 0.9, 0.99]), Q = { p01: q[0], p10: q[1], p50: q[2], p90: q[3], p99: q[4] }, ahead = 0;
          if (Q.p01 > 0) Q.p01 = 0; if (Q.p99 < 0) Q.p99 = 0;
          for (i = 0; i < n; i++) if (diff[i] > 0) ahead++;
          var pa = ahead / n, zgap = sum(get, function (p) { return ros(p).z; }) - sum(give, function (p) { return ros(p).z; }), pg = sum(get, function (p) { return p.fp; }) - sum(give, function (p) { return p.fp; });
          var V = verdict(pa, Q.p50, zgap), w = Math.max(300, ((vEl.querySelector('.pb') || vEl).clientWidth || 1100) * 0.5);
          vEl.innerHTML = T.panel({
            title: 'Fairness band', code: 'ROS', right: T.asof('draws') + ' <span class="retro" style="color:var(--mu);border-color:var(--ln2)">PROJECTION</span>',
            body: '<div class="tr-v"><div><div class="lab">Verdict</div><div class="tr-verdict ' + V.c + '">' + V.t + '</div><div class="tr-vs">' + V.s + '</div></div>' +
              '<div class="tr-band"><div class="lab" style="margin-bottom:4px">ROS ESPN points, get minus give · ' + n.toLocaleString() + ' draws · bar = 10–90%</div><div class="bsv"></div></div>' +
              '<dl class="kv"><dt>Median gap</dt><dd class="b">' + sgn(Q.p50, 0) + ' pts</dd><dt>10–90% band</dt><dd>' + T.sg(Q.p10, 0) + ' to ' + T.sg(Q.p90, 0) + '</dd><dt>P(you come out ahead)</dt><dd>' + T.pct(pa) + '</dd><dt>Per-game FP gap</dt><dd>' + sgn(pg, 1) + '</dd><dt>9-cat ROS z gap</dt><dd>' + sgn(zgap, 1) + '</dd></dl></div>' +
              '<div class="tr-note"><b>How the band is made.</b> For each of ' + n.toLocaleString() + ' sims, every player plays each remaining team game with his availability (feed or Desk P(plays) inside the window, the season-long rate beyond it) and takes a random line from his sim draw bank; each player also gets a shift in his scoring level drawn from the standard error of his last-10-game sim mean (SD ÷ √games). Players are independent, so teammates swapped across the deal are not correlated. It does not model injuries beyond the availability chain, role changes, or the rest of the season being played differently from the last 10 sim games.' + (approx ? ' <b>Some players have no draw bank: those use independent normals from their mean and SD.</b>' : '') + '</div>'
          });
          var bsv = vEl.querySelector('.bsv'), lastW = 0;
          function paintBand() { var cw2 = Math.round(bsv.clientWidth); if (cw2 > 40 && cw2 !== lastW) { lastW = cw2; bsv.innerHTML = bandSvg(diff, Q, cw2, 118); } }
          paintBand(); if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (!bsv.isConnected) { ro.disconnect(); return; } paintBand(); }); ro.observe(bsv); }
          catPanel();
        }).catch(function (e) { if (alive(root)) vEl.innerHTML = T.panel({ title: 'Fairness band', code: 'ROS', body: '<div class="empty">Draw bank failed: ' + T.esc(e.message) + '</div>' }); });
      }

      /* ---------- category panel: ROS z profile + weekly win profile before / after ---------- */
      var simCache = {};
      function catPanel() {
        if (!give.length || !get.length) return;
        var tm = buildTeams(give, get, rosterOn ? mine : null), key = [give.join(), get.join(), rosterOn, wk].join('|');
        var weeks = []; for (var wi = Math.max(0, T.week()); wi < T.W.length; wi++) weeks.push([String(wi), wi === cw ? 'THIS WEEK' + (left < 3 ? ' (' + Math.max(0, Math.round(left) + 1) + 'D LEFT)' : '') : 'WEEK ' + T.weekLabel(wi).split(' – ')[0].toUpperCase()]);
        var seg = T.seg('wk', String(wk), weeks);
        cEl.innerHTML = T.panel({ title: 'Category profile and weekly win odds', code: 'CAT', right: seg + ' ' + T.asof('draws'), body: ld('Simulating the week before and after the deal') });
        var p0 = simCache[key + 'a'] || (simCache[key + 'a'] = T.simWeek(tm.before, tm.opp, { week: wk, n: 3000, seed: 21 }));
        var p1 = simCache[key + 'b'] || (simCache[key + 'b'] = T.simWeek(tm.after, tm.opp, { week: wk, n: 3000, seed: 21 }));
        Promise.all([p0, p1]).then(function (r) {
          if (!alive(root) || key !== [give.join(), get.join(), rosterOn, wk].join('|')) return;
          var A = r[0], B = r[1], z0 = teamZ(tm.before), z1 = teamZ(tm.after), zmax = 0.001;
          T.CATS9.forEach(function (c) { zmax = Math.max(zmax, Math.abs(z0[c.k]), Math.abs(z1[c.k])); });
          function wp(S, k) { var c = S.cats.filter(function (x) { return x.k === k; })[0]; return c ? c.pa + c.pt / 2 : null; }
          function zbar(a, b) {
            var f = function (v) { return (Math.abs(v) / zmax * 50).toFixed(1); };
            return '<span class="zb"><i class="a" style="' + (a >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f(a) + '%"></i><i class="b" style="' + (b >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f(b) + '%"></i></span>';
          }
          var rows = T.CATS9.map(function (c) {
            var a = wp(A, c.k), b = wp(B, c.k), d = (b - a) * 100;
            return '<div class="tr-cr"><span class="lab" style="color:var(--tx2)">' + T.esc(c.l) + '</span>' + zbar(z0[c.k], z1[c.k]) +
              '<span class="mono zt"><span class="mu">' + T.sg(z0[c.k], 1) + '</span><span class="dim">→</span><span class="' + T.cls(z1[c.k] - z0[c.k], 0.05) + '">' + T.sg(z1[c.k], 1) + '</span></span>' +
              '<span class="wb"><i class="a" style="width:' + (a * 100).toFixed(1) + '%"></i><i class="b" style="width:' + (b * 100).toFixed(1) + '%"></i></span>' +
              '<span class="mono wt"><span class="mu">' + (a * 100).toFixed(0) + '%</span><span class="dim">→</span>' + (b * 100).toFixed(0) + '%</span>' +
              '<span class="mono ' + T.cls(d, 1.65) + '">' + T.sg(d, 1) + '</span></div>';
          }).join('');
          var dpw = (B.pwin + B.ptie / 2 - A.pwin - A.ptie / 2) * 100, mc = 1.28 * Math.sqrt(2 * 0.25 / 3000) * 100;
          var sumry = '<div class="tr-cs"><div><div class="lab">Win the week</div><div class="big">' + ((A.pwin + A.ptie / 2) * 100).toFixed(0) + '%<s>→</s><span class="' + T.cls(dpw, mc) + '">' + ((B.pwin + B.ptie / 2) * 100).toFixed(0) + '%</span></div></div>' +
            '<div><div class="lab">Expected categories won (of 9)</div><div class="big">' + A.score.a.toFixed(2) + '<s>→</s><span class="' + T.cls(B.score.a - A.score.a, 0.1) + '">' + B.score.a.toFixed(2) + '</span></div></div>' +
            '<div><div class="lab">P(more ESPN points)</div><div class="big">' + (A.pts.pa * 100).toFixed(0) + '%<s>→</s><span class="' + T.cls(B.pts.pa - A.pts.pa, 0.02) + '">' + (B.pts.pa * 100).toFixed(0) + '%</span></div></div>' +
            '<div><div class="lab">Player-games in the window (yours, expected)</div><div class="big">' + A.gp.a.toFixed(1) + '<s>→</s>' + B.gp.a.toFixed(1) + '</div></div></div>';
          var nm = function (a) { return a.map(function (id) { return T.esc(T.pname(id)); }).join(', '); };
          var note = '<b>Definitions.</b> ' + (rosterOn ? 'Your team = your MTCH side-A roster (' + tm.N + ' players)' + (give.some(function (id) { return mine.indexOf(id) < 0; }) ? ' plus the players you give, who were not on it' : '') + '. ' : 'No MTCH roster in use, so your team = the players you give plus ' + (tm.N - give.length) + ' filler players spread over ranks 45 to 155 of RANK (ESPN pts). ') +
            'The opponent is a league-average team: ' + tm.oN + ' players at evenly spaced ranks 40 to 160 of RANK. "After" = your team minus the give side plus the get side' + (tm.dropped.length ? ', dropping the lowest ROS-value player' + (tm.dropped.length > 1 ? 's' : '') + ' (' + nm(tm.dropped) + ') to keep ' + tm.N + ' on the roster' : '') + (tm.added.length ? ', adding replacement-level free agents (rank ~180: ' + nm(tm.added) + ') to keep ' + tm.N : '') + '. Every rostered player counts (no lineup slots or start/sit). Sims: 3,000 per side, same seed, ' + T.weekLabel(wk) + ', games from today. ' +
            '<b>Monte Carlo noise:</b> a before/after change under about ±' + mc.toFixed(1) + ' pp (80%) is noise. ROS z bars: each roster\'s summed per-game 9-cat z times the share of remaining games he is expected to play (grey = before, cyan = after). Ties count half. Projection from the latest sim run; the teams are made of current rosters, not future moves.';
          cEl.innerHTML = T.panel({
            title: 'Category profile and weekly win odds', code: 'CAT', right: seg + ' ' + T.asof('proj') + ' ' + T.asof('draws'),
            body: sumry + '<div class="tr-cr h"><span class="lab">Cat</span><span class="lab">ROS z profile · before / after</span><span class="lab zt" style="text-align:right">z sum</span><span class="lab">P(win cat) vs league avg · before / after</span><span class="lab wt" style="text-align:right">win %</span><span class="lab" style="text-align:right">Δ pp</span></div>' + rows +
              '<div class="tr-note">' + note + '</div>'
          });
        }).catch(function (e) { if (alive(root)) cEl.innerHTML = T.panel({ title: 'Category profile and weekly win odds', code: 'CAT', body: '<div class="empty">Simulation failed: ' + T.esc(e.message) + '</div>' }); });
      }

      verdictPanel();
      return function () { root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); };
    }
  });
})();
