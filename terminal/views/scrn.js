/* SCRN, Screener: EQS-style player screen over NBA / G League / College boards.
   State (universe, filters, sort) lives in S so coming back to the screen keeps it. */
(function () {
  'use strict';
  if (!document.getElementById('css-SCRN')) {
    var st = document.createElement('style'); st.id = 'css-SCRN';
    st.textContent = [
      '.v-SCRN .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding: 9px 10px; border-bottom: 1px solid var(--ln); }',
      '.v-SCRN .bar .fld { display: flex; align-items: center; gap: 7px; }',
      '.v-SCRN .bar .lab { white-space: nowrap; }',
      '.v-SCRN .bar input.in { height: 24px; }',
      '.v-SCRN #q { width: 170px; }',
      '.v-SCRN #ex { width: 250px; color: var(--am); }',
      '.v-SCRN #ex::placeholder, .v-SCRN #q::placeholder { color: var(--dim); }',
      '.v-SCRN #ex.bad { border-color: var(--dn); color: var(--dn); }',
      '.v-SCRN select.in { height: 24px; padding: 0 4px; }',
      '.v-SCRN .chips { display: inline-flex; gap: 3px; }',
      '.v-SCRN .chips button { font: 600 10px/20px var(--mono); letter-spacing: .06em; color: var(--mu); padding: 0 7px; border: 1px solid var(--ln2); }',
      '.v-SCRN .chips button:hover { color: var(--tx); }',
      '.v-SCRN .chips button.on { color: var(--am); border-color: var(--amln); background: var(--am2); }',
      '.v-SCRN .cnt { margin-left: auto; font: 600 12px var(--mono); color: var(--am); white-space: nowrap; }',
      '.v-SCRN .cnt span { color: var(--mu); font-weight: 400; }',
      '.v-SCRN .xnote { padding: 5px 10px; font: 10.5px var(--mono); color: var(--mu); border-bottom: 1px solid var(--ln); background: var(--bg); }',
      '.v-SCRN .xnote b { color: var(--dn); font-weight: 600; }',
      '.v-SCRN .xnote code { color: var(--am); font-family: var(--mono); }',
      '.v-SCRN .pb { overflow: visible; }',
      '.v-SCRN table.grid td { padding: 3px 8px; height: 25px; }',
      '.v-SCRN table.grid td.rk { color: var(--dim); font: 11px var(--mono); text-align: right; width: 34px; }',
      '.v-SCRN table.grid th { top: -12px; box-shadow: 0 1px 0 var(--ln2); border-bottom: 0; }',
      '.v-SCRN td.nm { font-weight: 500; overflow: hidden; text-overflow: ellipsis; }',
      '.v-SCRN td.nm a { color: var(--tx); }',
      '.v-SCRN td.nm a:hover { color: var(--am); }',
      '.v-SCRN td.tn { color: var(--mu); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; }',
      '.v-SCRN td.ps { font: 600 10.5px var(--mono); color: var(--tx2); }',
      '.v-SCRN td.dv { padding-left: 10px; }',
      '.v-SCRN td.net { font-weight: 600; }',
      '.v-SCRN td.net .pm { color: var(--dim); font-weight: 400; font-size: 10.5px; margin-left: 3px; }',
      '.v-SCRN table.grid { table-layout: fixed; width: 100%; }',
      '.v-SCRN th.c-rk { width: 44px; } .v-SCRN th.c-tm { width: 82px; } .v-SCRN th.c-ps { width: 56px; } .v-SCRN th.c-ag { width: 62px; } .v-SCRN th.c-pc { width: 70px; }',
      '.v-SCRN th.c-of, .v-SCRN th.c-df { width: 74px; } .v-SCRN th.c-nt { width: 112px; } .v-SCRN th.c-dv { width: 104px; } .v-SCRN th.c-dl { width: 66px; } .v-SCRN th.c-ro { width: 72px; }',
      '.v-SCRN th.c-ot { width: 230px; } .v-SCRN th.c-op { width: 74px; }',
      '.v-SCRN td.nu { padding-right: 14px; } .v-SCRN td.nu svg { display: block; width: 100%; height: 16px; }',
      '.v-SCRN td.dl { text-align: right; font: 11px var(--mono); }',
      '.v-SCRN th.c-nm, .v-SCRN th.c-nu { width: auto; }',
      '@container pane (max-width: 900px) { .v-SCRN th.c-ot { width: 150px; } .v-SCRN .c-nu, .v-SCRN .c-ro, .v-SCRN .c-ps, .v-SCRN .c-dv, .v-SCRN .hint { display: none; } .v-SCRN #ex { width: 180px; } .v-SCRN #q { width: 120px; } .v-SCRN .bar { gap: 6px 12px; padding: 6px 8px; } .v-SCRN table.grid td { height: 22px; padding: 2px 6px; } .v-SCRN th.c-nt { width: 96px; } .v-SCRN th.c-dv { width: 80px; } }',
      '@media (max-width: 900px) { .v-SCRN th.c-ot { width: 150px; } .v-SCRN .c-nu, .v-SCRN .c-ro, .v-SCRN .c-ps, .v-SCRN .c-dv, .v-SCRN .hint { display: none; } .v-SCRN #ex { width: 180px; } .v-SCRN #q { width: 120px; } .v-SCRN .bar { gap: 6px 12px; padding: 6px 8px; } .v-SCRN table.grid td { height: 22px; padding: 2px 6px; } .v-SCRN th.c-nt { width: 96px; } .v-SCRN th.c-dv { width: 80px; } }',
      '@container pane (max-width: 640px) { .v-SCRN .c-ag, .v-SCRN .c-pc, .v-SCRN .c-ot { display: none; } .v-SCRN th.c-rk { width: 30px; } .v-SCRN th.c-of, .v-SCRN th.c-df { width: 60px; } .v-SCRN th.c-tm { width: 64px; } .v-SCRN #posf { display: none; } }',
      '@media (max-width: 640px) { .v-SCRN .c-ag, .v-SCRN .c-pc, .v-SCRN .c-ot { display: none; } .v-SCRN th.c-rk { width: 30px; } .v-SCRN th.c-of, .v-SCRN th.c-df { width: 60px; } .v-SCRN th.c-tm { width: 64px; } .v-SCRN #posf { display: none; } }',
      '.v-SCRN .more { padding: 10px; text-align: center; font: 11px var(--mono); color: var(--mu); border-top: 1px solid var(--ln); }',
      '.v-SCRN .more button { color: var(--am); border: 1px solid var(--amln); padding: 2px 10px; margin: 0 4px; font: 600 10.5px var(--mono); }',
      '.v-SCRN .more button:hover { background: var(--am2); }',
      '.v-SCRN .hint { font: 10.5px var(--mono); color: var(--dim); margin: 8px 2px 0; }',
      '.v-SCRN .hint code { color: var(--mu); }',
    ].join('\n');
    document.head.appendChild(st);
  }

  var S = { uni: 'nba', q: '', pos: {}, min: 250, ex: '', sort: 'net', asc: false, show: 100 };   // module state, survives navigation
  var FIELDS = { net: 1, off: 1, def: 1, age: 1, poss: 1, se: 1, role: 1, o: 'off', d: 'def', n: 'net', p: 'poss', a: 'age', r: 'role' };
  var OPS = { '>': function (a, b) { return a > b; }, '<': function (a, b) { return a < b; }, '>=': function (a, b) { return a >= b; }, '<=': function (a, b) { return a <= b; }, '=': function (a, b) { return Math.abs(a - b) < 1e-9; }, '==': function (a, b) { return Math.abs(a - b) < 1e-9; }, '!=': function (a, b) { return Math.abs(a - b) >= 1e-9; } };
  var BK = ['PG', 'SG', 'SF', 'PF', 'C'];
  var ROLE_TIP = 'Offensive role from the box-score model, 1 to 5: low = lead ball handler and creator, high = low-usage finisher. Descriptive, not a rating.';
  function roleTip(v) {
    var w = v < 1.5 ? 'lead ball handler' : v < 2.5 ? 'secondary creator' : v < 3.5 ? 'balanced scorer / connector' : v < 4.5 ? 'finisher' : 'low-usage finisher';
    return 'Offensive role ' + T.fx(v, 1) + ' of 5: ' + w + '. 1 = lead creator, 5 = low-usage finisher.';
  }
  function cols(uni) {   // [label, sort key, numeric, default ascending, class, tip]
    var c = [['#', null, 0, 0, 'c-rk'], ['Player', 'name', 0, 1, 'c-nm'], ['Team', 'team', 0, 1, uni === 'nba' ? 'c-tm' : 'c-ot']];
    if (uni === 'nba') c.push(['Pos', 'pos', 0, 1, 'c-ps'], ['Age', 'age', 1, 1, 'c-ag'], ['Poss', 'poss', 1, 0, 'c-pc'], ['Off', 'off', 1, 0, 'c-of'], ['Def', 'def', 1, 0, 'c-df']);
    else c.push(['Poss', 'poss', 1, 0, 'c-op'], ['Off', 'off', 1, 0, 'c-of'], ['Def', 'def', 1, 0, 'c-df']);
    c.push(['Net ± SE', 'net', 1, 0, 'c-nt'], ['', null, 0, 0, 'c-dv']);
    if (uni === 'nba' && T.SINCE && T.dmark) c.push(['Δ Net', null, 1, 0, 'c-dl', 'Change in net since the build you last saw']);
    if (uni === 'nba') c.push(['Season', null, 0, 0, 'c-nu', 'Recent daily net rating'], ['Role', 'role', 1, 1, 'c-ro', ROLE_TIP]);
    return c;
  }
  var ASOF = {};

  function spark(a) {   // fluid sparkline: fills its cell, stroke stays 1.25px
    a = (a || []).filter(function (v) { return v != null; }); if (a.length < 2) return '';
    var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a), sp = hi - lo || 1, W = 200, H = 16, n = a.length - 1;
    var d = a.map(function (v, i) { return (i ? 'L' : 'M') + (i / n * W).toFixed(1) + ' ' + (H - 1.5 - (v - lo) / sp * (H - 3)).toFixed(1); }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="' + (a[n] >= a[0] ? 'var(--up)' : 'var(--dn)') + '" stroke-width="1.25" vector-effect="non-scaling-stroke"/></svg>';
  }

  /* parse "net>2 age<25 def>=1" into clauses; returns {cl, bad:[unparsed tokens]} */
  function parseEx(s) {
    var cl = [], bad = [], rest = s.replace(/[−–—]/g, '-').replace(/,|\band\b|&&?/gi, ' ');
    rest = rest.replace(/([a-z]+)\s*(>=|<=|==|!=|>|<|=)\s*([-+]?\d*\.?\d+)/gi, function (m, f, op, v) {
      f = f.toLowerCase(); var k = FIELDS[f]; if (k === 1) k = f;
      if (!k) { bad.push(f); return ' '; }
      cl.push({ f: k, op: op, v: parseFloat(v), fn: OPS[op] }); return ' ';
    });
    rest.trim().split(/\s+/).forEach(function (t) { if (t) bad.push(t); });
    return { cl: cl, bad: bad };
  }

  function rowsFor(uni, col) {   // normalised rows for a universe
    var out = [];
    if (uni === 'nba') {
      T.H.players.forEach(function (p) {
        if (p.poss == null) return;
        out.push({ id: p.id, name: p.n, tri: p.t, team: p.t || '', pos: p.bk || '', age: p.age || null, poss: p.poss, off: p.o, def: p.d, net: T.net(p), se: T.se(p), sp: p.sp, role: p.role, href: '#/PLYR/' + p.id, bl: p.bl });
      });
    } else {
      var src = uni === 'gl' ? (T.H.gl && T.H.gl.rows) : col;
      (src || []).forEach(function (r) {
        out.push({ id: r[0], name: r[1], team: r[2] || '', poss: r[3], off: r[4], def: r[5], net: r[4] + r[5], se: Math.sqrt(r[6] * r[6] + r[7] * r[7]), href: T.P[r[0]] ? '#/PLYR/' + r[0] : null });
      });
    }
    return out;
  }

  var ROWS = {}, FIL = [];
  function filtered(uni) {
    var q = S.q.trim().toLowerCase(), ex = parseEx(S.ex), anyPos = BK.some(function (b) { return S.pos[b]; });
    var rs = (ROWS[uni] || []).filter(function (r) {
      if (r.poss < S.min) return false;
      if (q && (r.name + ' ' + r.team).toLowerCase().indexOf(q) < 0) return false;
      if (anyPos && uni === 'nba' && !S.pos[r.pos]) return false;
      for (var i = 0; i < ex.cl.length; i++) { var c = ex.cl[i], v = r[c.f]; if (v == null || !c.fn(v, c.v)) return false; }
      return true;
    });
    var k = S.sort, dir = S.asc ? 1 : -1, num = k !== 'name' && k !== 'team' && k !== 'pos';
    rs.sort(function (a, b) {
      var x = a[k], y = b[k]; if (x == null || x === '') return y == null || y === '' ? 0 : 1; if (y == null || y === '') return -1;
      var c = num ? x - y : String(x).localeCompare(String(y)); return c ? c * dir : b.net - a.net;
    });
    return { rs: rs, ex: ex };
  }

  T.view('SCRN', {
    name: 'Screener', desc: 'Filter and sort every player: NBA, G League, college',
    render: function (el, args, ctx) {
      var alive = true, bodyEl, cntEl, noteEl, recT = 0;
      args = args || [];
      if (args[0]) {   // route: #/SCRN/<NBA|GL|COL>/<expr>
        var u = String(args[0]).toLowerCase();
        if (u === 'nba' || u === 'gl' || u === 'col') { S.uni = u; S.ex = args.slice(1).join('-'); S.show = 100; }
        else S.ex = args.join('-');   // bare expression
      }
      function rec() {   // record universe + filter in the URL without navigating
        if (!ctx || !ctx.replace) return;
        clearTimeout(recT);
        recT = setTimeout(function () {
          if (!alive) return;
          var ex = S.ex.trim();
          ctx.replace('#/SCRN/' + S.uni.toUpperCase() + (ex ? '/' + encodeURIComponent(ex).replace(/-/g, '%2D') : ''));
        }, 350);
      }
      if ((S.uni === 'gl' && !T.H.gl) || (S.uni === 'col' && !T.H.col)) S.uni = 'nba';
      if (S.uni !== 'nba' && ['age', 'pos', 'role'].indexOf(S.sort) >= 0) { S.sort = 'net'; S.asc = false; }
      var unis = [['nba', 'NBA'], ['gl', 'G LEAGUE'], ['col', 'COLLEGE']].filter(function (u) { return u[0] === 'nba' || (u[0] === 'gl' ? T.H.gl : T.H.col); });
      ROWS.nba = ROWS.nba || rowsFor('nba'); if (T.H.gl) ROWS.gl = ROWS.gl || rowsFor('gl');
      ASOF.nba = 'Ratings ' + T.dayY(T.H.meta.asof) + ' · pts per 100 poss'; if (T.H.gl) ASOF.gl = 'G League ratings ' + T.dayY(T.H.gl.asof); if (T.H.col) ASOF.col = 'College ratings ' + T.dayY(T.H.col.asof) + ' · college scale';

      el.innerHTML = T.head('Screener', 'SCRN', 'filter · sort · open', '<span class="sub" id="sc-asof"></span>') +
        '<section class="pn"><div class="bar">' +
        '<span class="fld"><span class="lab">Universe</span>' + T.seg('uni', S.uni, unis) + '</span>' +
        '<span class="fld"><span class="lab">Find</span><input class="in" id="q" placeholder="name or team" spellcheck="false" autocomplete="off" value="' + T.esc(S.q) + '"></span>' +
        '<span class="fld" id="posf"><span class="lab">Pos</span><span class="chips">' + BK.map(function (b) { return '<button type="button" data-b="' + b + '"' + (S.pos[b] ? ' class="on"' : '') + '>' + b + '</button>'; }).join('') + '</span></span>' +
        '<span class="fld"><span class="lab">Min poss</span><select class="in" id="mn">' + [0, 100, 250, 500, 1000, 2000].map(function (v) { return '<option value="' + v + '"' + (v === S.min ? ' selected' : '') + '>' + (v ? v + '+' : 'any') + '</option>'; }).join('') + '</select></span>' +
        '<span class="fld"><span class="lab">Filter</span><input class="in" id="ex" placeholder="net>2 age<25 def>1" spellcheck="false" autocomplete="off" value="' + T.esc(S.ex) + '"></span>' +
        '<span class="cnt" id="cnt"></span></div>' +
        '<div id="xn"></div><div class="pb flush" id="bd"></div></section>' +
        '<p class="hint">Filter fields <code>net off def age poss se</code> · operators <code>&gt; &lt; &gt;= &lt;= = !=</code> · clauses combine with AND · click a header to sort · <code>j</code>/<code>k</code> move, <code>↵</code> opens.</p>';
      bodyEl = el.querySelector('#bd'); cntEl = el.querySelector('#cnt'); noteEl = el.querySelector('#xn');

      function head() {
        return '<thead><tr>' + cols(S.uni).map(function (c) {
          var on = c[1] && c[1] === S.sort, cls = [c[4], c[2] ? 'n' : '', on ? 'on' + (S.asc ? ' asc' : '') : ''].join(' ').replace(/\s+/g, ' ').trim();
          return '<th' + (c[1] ? ' data-sort="' + c[1] + '" data-asc="' + (c[3] ? 1 : 0) + '"' : '') + (c[5] ? ' data-tip="' + T.esc(c[5]) + '"' : '') + ' class="' + cls + '">' + c[0] + '</th>';
        }).join('') + '</tr></thead>';
      }
      function rowHtml(r, i) {
        var nba = S.uni === 'nba';
        var tm = nba ? '<td class="c-tm">' + T.tlink(r.tri) + '</td>' : '<td class="tn c-ot" title="' + T.esc(r.team) + '">' + T.esc(r.team || T.DASH) + '</td>';
        var nm = '<td class="nm c-nm">' + (r.href ? '<a href="' + r.href + '">' + T.esc(r.name) + '</a>' : T.esc(r.name)) + '</td>';
        var tail = '<td class="n net c-nt ' + T.cls(r.net, 0.05) + '">' + T.sg(r.net) + '<span class="pm">±' + r.se.toFixed(1) + '</span></td><td class="dv c-dv">' + T.dbar(r.net, nba ? 6 : 8, 84) + '</td>';
        var s = '<tr' + (r.href ? ' data-href="' + r.href + '"' : '') + '><td class="rk c-rk">' + (i + 1) + '</td>' + nm + tm;
        var o = '<td class="n c-of ' + T.cls(r.off, 0.05) + '">' + T.sg(r.off) + '</td><td class="n c-df ' + T.cls(r.def, 0.05) + '">' + T.sg(r.def) + '</td>';
        if (nba) {
          s += '<td class="ps c-ps">' + (r.pos || T.DASH) + '</td><td class="n c-ag">' + (r.age ? r.age.toFixed(1) : T.DASH) + '</td><td class="n c-pc">' + r.poss + '</td>' + o + tail;
          if (T.SINCE && T.dmark) s += '<td class="dl c-dl">' + T.dmark('player', r.id, 'net') + '</td>';
          s += '<td class="nu c-nu">' + spark(r.sp) + '</td><td class="n c-ro"' + (r.role != null ? ' data-tip="' + T.esc(roleTip(r.role)) + '"' : '') + '>' + (r.role != null ? T.fx(r.role, 1) : T.DASH) + '</td>';
        } else s += '<td class="n c-op">' + r.poss + '</td>' + o + tail;
        return s + '</tr>';
      }
      function draw() {
        if (!alive) return;
        el.querySelector('#sc-asof').textContent = ASOF[S.uni] || '';
        el.querySelector('#posf').style.display = S.uni === 'nba' ? '' : 'none';
        if (S.uni === 'col' && !ROWS.col) { cntEl.innerHTML = '<span>loading college board…</span>'; bodyEl.innerHTML = '<div class="empty">Loading college board…</div>'; return; }
        var f = filtered(S.uni), n = f.rs.length, tot = (ROWS[S.uni] || []).length, ex = f.ex;
        cntEl.innerHTML = n.toLocaleString('en-US') + ' ' + (n === 1 ? 'match' : 'matches') + ' <span>of ' + tot.toLocaleString('en-US') + '</span>';
        var notes = [];
        if (ex.bad.length) notes.push('<b>Not understood:</b> <code>' + T.esc(ex.bad.join(' ')) + '</code> (use <code>field op number</code>)');
        if (S.uni !== 'nba' && ex.cl.some(function (c) { return c.f === 'age'; })) notes.push('<b>age</b> is not on the ' + (S.uni === 'gl' ? 'G League' : 'college') + ' board, so those rows drop out');
        noteEl.innerHTML = notes.length ? '<div class="xnote">' + notes.join(' · ') + '</div>' : '';
        el.querySelector('#ex').classList.toggle('bad', !!ex.bad.length);
        if (!n) { bodyEl.innerHTML = '<div class="empty">No players match this screen.</div>'; return; }
        var shown = Math.min(n, S.show), h = '<table class="grid dense">' + head() + '<tbody>';
        for (var i = 0; i < shown; i++) h += rowHtml(f.rs[i], i);
        h += '</tbody></table>';
        if (n > shown) h += '<div class="more">showing ' + shown + ' of ' + n + '<button type="button" data-more="100">+100</button><button type="button" data-more="all">show all</button></div>';
        bodyEl.innerHTML = h;
      }
      function reset() { S.show = 100; draw(); }

      function load(uni) {   // make sure the universe's rows exist, then draw
        S.uni = uni;
        el.querySelectorAll('[data-seg=uni] button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === uni); });
        if (uni === 'col' && !ROWS.col) {
          draw();
          T.college().then(function (c) { ROWS.col = rowsFor('col', c || []); if (alive && S.uni === 'col') draw(); }, function () { ROWS.col = []; if (alive) draw(); });
        } else draw();
      }

      el.querySelector('[data-seg=uni]').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || b.dataset.v === S.uni) return;
        S.show = 100; if (S.uni !== 'nba' && b.dataset.v === 'nba' && S.sort === 'role') S.sort = 'net';
        if (b.dataset.v !== 'nba' && ['age', 'pos', 'role'].indexOf(S.sort) >= 0) S.sort = 'net', S.asc = false;
        load(b.dataset.v); rec();
      });
      el.querySelector('#q').addEventListener('input', function (e) { S.q = e.target.value; reset(); });
      el.querySelector('#ex').addEventListener('input', function (e) { S.ex = e.target.value; reset(); rec(); });
      el.querySelector('#mn').addEventListener('change', function (e) { S.min = +e.target.value; reset(); });
      el.querySelector('#posf').addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        S.pos[b.dataset.b] = !S.pos[b.dataset.b]; b.classList.toggle('on', !!S.pos[b.dataset.b]); reset();
      });
      bodyEl.addEventListener('click', function (e) {
        var th = e.target.closest('th[data-sort]'), mo = e.target.closest('[data-more]');
        if (th) {
          var k = th.dataset.sort; if (S.sort === k) S.asc = !S.asc; else { S.sort = k; S.asc = th.dataset.asc === '1'; }
          S.show = 100; draw(); rec();
        } else if (mo) { S.show = mo.dataset.more === 'all' ? 1e9 : S.show + 100; draw(); }
      });
      load(S.uni);
      return function () { alive = false; clearTimeout(recT); };
    }
  });
})();
