/* #/screener[/expr] — expression screen over every NBA player (port of the terminal's SCRN), with box, advanced,
   shooting-zone, tracking and percentile fields: `ts>60 usg>25`, `age<23 net>0 pos=G`, `p.stl36>90`.
   Round 2: NBA players only (G11: no G League or college boards; old #/screener/gl|col/<expr> links fall back to NBA),
   no SE field (P1), faces + logos (G7/G8), heat cells (G4) and a dot strip per filter clause (G1).
   Round 3: field reference folded under the filter bar, preset expressions in tips, phone column set, HX.pos3 positions.
   Route: #/screener/<expr>. Uses window.HX from today.js. */
(function () {
  'use strict';
  var esc = T.esc, DASH = '—';
  var CSS = [
    '.v-screener .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin-bottom: 10px; }',
    '.v-screener .fld { display: flex; align-items: center; gap: 8px; }',
    '.v-screener #sx { width: 380px; color: var(--am); font-family: var(--mono); }',
    '.v-screener #sx.bad { border-color: var(--dn); color: var(--dn); }',
    '.v-screener #sq { width: 170px; }',
    '.v-screener .cnt { margin-left: auto; font: 600 12px var(--mono); color: var(--am); white-space: nowrap; }',
    '.v-screener .cnt span { color: var(--mu); font-weight: 400; }',
    '.v-screener .pre { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; align-items: center; }',
    '.v-screener .pre button, .v-screener .flds button { font: 600 10px/22px var(--mono); letter-spacing: .04em; color: var(--tx2); padding: 0 8px; border: 1px solid var(--ln2); background: var(--pn); }',
    '.v-screener .pre button:hover, .v-screener .flds button:hover { color: var(--am); border-color: var(--amln); }',
    '.v-screener .pre button.on { color: var(--am); border-color: var(--amln); background: var(--am2); }',
    '.v-screener .xnote { font: 11px var(--mono); color: var(--mu); margin: -2px 0 10px; }',
    '.v-screener .xnote b { color: var(--dn); }',
    '.v-screener code { font-family: var(--mono); color: var(--am); }',
    '.v-screener table.grid th.hx { color: var(--am); }',
    '.v-screener table.grid td.hx { background: var(--am2); }',
    '.v-screener td .lg { vertical-align: -3px; margin-right: 7px; }',
    '.v-screener td .ps { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-screener .flds { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px 22px; }',
    '.v-screener .flds h4 { font: 600 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); margin: 0 0 7px; padding-bottom: 5px; border-bottom: 1px solid var(--ln); }',
    '.v-screener .flds div div { display: flex; flex-wrap: wrap; gap: 5px; }',
    '.v-screener .help { font: 11px/1.7 var(--mono); color: var(--mu); margin: 0 0 14px; }',
    '.v-screener details.ref { margin: 0 0 12px; border-top: 1px solid var(--ln); border-bottom: 1px solid var(--ln); }',
    '.v-screener details.ref > summary { display: flex; gap: 10px; cursor: pointer; list-style: none; padding: 8px 0; font: 600 10px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--tx2); }',
    '.v-screener details.ref > summary::-webkit-details-marker { display: none; }',
    '.v-screener details.ref > summary::before { content: "+"; color: var(--am); } .v-screener details.ref[open] > summary::before { content: "−"; }',
    '.v-screener details.ref > summary span { color: var(--mu); font-weight: 400; letter-spacing: .04em; text-transform: none; }',
    '.v-screener details.ref > summary:hover { color: var(--am); }',
    '.v-screener details.ref > summary:focus-visible { outline: 1px solid var(--am); outline-offset: 2px; }',
    '.v-screener details.ref[open] { padding-bottom: 14px; }',
    '.v-screener td .pnm .lg { flex: none; }',
    '.v-screener .sstw { margin: 4px 0 18px; }',
    '.v-screener .sstr { display: block; }',
    '.v-screener .sstr .sl { font: 600 10px var(--mono); letter-spacing: .08em; text-transform: uppercase; fill: var(--tx2); }',
    '.v-screener .sstr .ax { font: 9.5px var(--mono); fill: var(--mu); }',
    '.v-screener .sstr .md { stroke: var(--mu); } .v-screener .sstr .mdl { font: 9.5px var(--mono); fill: var(--mu); }',
    '.v-screener .sstr .tl { font: 600 10.5px var(--mono); fill: var(--am); }',
    '.v-screener .sstr .th { stroke: var(--am); stroke-dasharray: 3 3; }',
    '.v-screener .sstr circle.of { fill: var(--mu); opacity: .28; }',
    '.v-screener .sstr circle.on { fill: var(--am); opacity: .9; stroke: var(--bg); stroke-width: .8; cursor: pointer; }',
    '.v-screener .sstr circle.on:hover { opacity: 1; r: 4.5; }',
    '.v-screener td .pnm { display: inline-flex; align-items: center; gap: 9px; }',
    '.v-screener td a.tm { display: inline-flex; align-items: center; gap: 7px; color: var(--tx2); }',
    '.v-screener td a.tm:hover { color: var(--am); }',
    '.v-screener td .lg { margin-right: 0; vertical-align: 0; }',
    '@media (max-width: 760px) { .v-screener #sx, .v-screener #sq { width: 100%; } .v-screener .fld.w { flex: 1 1 100%; } .v-screener .cnt { margin-left: 0; } }'
  ].join('\n');
  function css() { if (document.getElementById('css-screener')) return; var s = document.createElement('style'); s.id = 'css-screener'; s.textContent = CSS; document.head.appendChild(s); }

  var OPS = { '>': function (a, b) { return a > b; }, '<': function (a, b) { return a < b; }, '>=': function (a, b) { return a >= b; }, '<=': function (a, b) { return a <= b; }, '=': function (a, b) { return Math.abs(a - b) < 1e-9; }, '==': function (a, b) { return Math.abs(a - b) < 1e-9; }, '!=': function (a, b) { return Math.abs(a - b) >= 1e-9; } };
  var ALIAS = { o: 'off', d: 'def', n: 'net', a: 'age', r: 'role', tp: 'fg3', tpp: 'fg3', fg3p: 'fg3', three: 'fg3', ftp: 'ft', fg: 'fgp', usage: 'usg', astp: 'ast_pct', tovp: 'tov_pct', orbp: 'orb_pct', drbp: 'drb_pct', min: 'mpg', mp: 'mpg', ppg: 'pts', rpg: 'reb', apg: 'ast', spg: 'stl', bpg: 'blk', tm: 'team', position: 'pos', rim: 'rim_fg', mid: 'mid_fg' };
  var PK = { pts: 'pts36', reb: 'reb36', ast: 'ast36', stl: 'stl36', blk: 'blk36', tov: 'tov36' };
  var HIDE = { se: 1 };   // P1: no SE anywhere
  var PRESETS = [['Efficient volume', 'usg>25 ts>60'], ['Young and good', 'age<23 net>0'], ['3-and-D', 'tpar>45 fg3>37 def>0.5'], ['Rim protectors', 'blk36>2 rim_dfga>4'], ['Stocks', 'stl36>1.5 blk36>1.2'],
    ['Table setters', 'ast_pct>30 tov_pct<14'], ['Glass cleaners', 'orb_pct>10'], ['Hustle', 'deflections>3 loose>0.8'], ['Elite shooters', 'p.fg3>85 tpa>5'], ['Bench sparks', 'mpg<24 pts36>22']];
  var S = { q: '', pos: '', min: 10, ex: '' };
  var G5 = { PG: 'G', SG: 'G', SF: 'F', PF: 'F', C: 'C' };
  HX.pos3 = HX.pos3 || function (r) { return r.dp ? 'GGFFC'.charAt(r.dp[0]) : r.pos5 && G5[r.pos5] ? G5[r.pos5] : r.pos; };   // same G/F/C as Players and Leaders (players.js holds the rule)
  var P5 = ['PG', 'SG', 'SF', 'PF', 'C'];
  var PHONE = '(max-width: 760px)';

  /* parse "ts>60 usg>25 pos=G p.stl36>90" -> {cl: [{f, op, v, fn, p (percentile), s (string)}], bad: [tokens]} */
  function parseEx(s) {
    var cl = [], bad = [], rest = String(s || '').replace(/[−–—]/g, '-').replace(/,|\band\b|&&?/gi, ' ');
    rest = rest.replace(/([a-z][a-z0-9_.]*)\s*(>=|<=|==|!=|>|<|=)\s*([-+]?\d*\.?\d+%?|[a-z]{1,3}\b)/gi, function (m, f, op, v) {
      f = f.toLowerCase(); var pc = false;
      if (/^p\./.test(f)) { pc = true; f = f.slice(2); }
      var k = ALIAS[f] || f;
      if (k === 'team' || k === 'pos') {
        if (op !== '=' && op !== '==' && op !== '!=') { bad.push(m.trim()); return ' '; }
        cl.push({ f: k, op: op, s: v.toUpperCase(), str: true }); return ' ';
      }
      var n = parseFloat(v);
      if (!HX.F[k] || HIDE[k] || isNaN(n)) { bad.push(m.trim()); return ' '; }
      cl.push({ f: k, op: op, v: n, fn: OPS[op], p: pc }); return ' ';
    });
    rest.trim().split(/\s+/).forEach(function (t) { if (t && !/^[a-z][a-z0-9_.]*\s*(>=|<=|==|!=|>|<|=)$/i.test(t)) bad.push(t); });   // a clause still being typed is not an error
    return { cl: cl, bad: bad };
  }
  function test(c, r) {
    if (c.str) {
      var have = c.f === 'team' ? String(r.t || '') : String(c.s.length > 1 ? (r.dp ? P5[r.dp[0]] : r.pos5 || r.bk || '') : HX.pos3(r) || '');
      var eq = have.toUpperCase() === c.s; return c.op === '!=' ? !eq : eq;
    }
    var v = c.p ? (r.pct ? r.pct[PK[c.f] || c.f] : null) : r[c.f];
    return HX.num(v) && c.fn(v, c.v);
  }
  /* dot strip (G1): one row per numeric clause, every player in view as a dot at his value; players who pass the
     whole screen are amber, the rest dim; the clause's threshold is a dashed line. Mounted with UI.mount (needs width). */
  function hash(id) { var h = 2166136261; String(id).split('').forEach(function (c) { h = Math.imul(h ^ c.charCodeAt(0), 16777619); }); return ((h >>> 0) % 1000) / 1000; }
  function strips(pool, pass, clauses, w, medMark) {
    var ml = w < 520 ? 64 : 128, mr = 16, rh = 52, H = clauses.length * rh + 4, s = '<svg width="' + w + '" height="' + H + '" viewBox="0 0 ' + w + ' ' + H + '" class="sstr">';
    clauses.forEach(function (c, ri) {
      var get = function (r) { return c.p ? (r.pct ? r.pct[PK[c.f] || c.f] : null) : r[c.f]; };
      var vs = pool.map(get).filter(HX.num).sort(function (a, b) { return a - b; });
      if (!vs.length) return;
      var q = function (f) { return vs[Math.min(vs.length - 1, Math.max(0, Math.round(f * (vs.length - 1))))]; };
      var lo = Math.min(q(0.01), c.v == null ? Infinity : c.v), hi = Math.max(q(0.99), c.v == null ? -Infinity : c.v), pad = (hi - lo) * 0.04 || 1; lo -= pad; hi += pad;
      var X = function (v) { return ml + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (w - ml - mr); }, y0 = ri * rh + 6, f = HX.F[c.f] || { l: c.f };
      var base = y0 + 34;
      s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + base + '" y2="' + base + '" stroke="var(--ln2)"/>';
      s += '<text x="0" y="' + (y0 + 21) + '" class="sl">' + T.esc((w >= 520 && c.lab) || (c.p ? 'pctile ' : '') + f.l) + '</text>';
      var dots = { off: '', on: '' };
      pool.forEach(function (r) {
        var v = get(r); if (!HX.num(v)) return;
        var on = pass[r.id], cy = y0 + 6 + hash(r.id) * 24;
        dots[on ? 'on' : 'off'] += '<circle cx="' + X(v).toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (on ? 3.1 : 2.4) + '" class="' + (on ? 'on' : 'of') + '"' + (on ? ' data-href="' + T.purl(r.id) + '" data-tip="' + T.esc('<b>' + T.esc(r.n) + '</b> · ' + f.l + ' ' + HX.fmt(c.f, v, true)) + '"' : '') + '/>';
      });
      s += dots.off + dots.on;
      if (medMark) { var mv = vs[Math.floor(vs.length / 2)], mx = X(mv); s += '<line x1="' + mx.toFixed(1) + '" x2="' + mx.toFixed(1) + '" y1="' + (y0 + 2) + '" y2="' + (base + 4) + '" class="md"/><text x="' + (mx + 5).toFixed(1) + '" y="' + (base + 13) + '" class="mdl">median ' + T.esc(HX.fmt(c.f, mv, true)) + '</text>'; }
      if (c.v != null) { var tx = X(c.v); s += '<line x1="' + tx.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y1="' + (y0 + 1) + '" y2="' + (base + 4) + '" class="th"/><text x="' + (tx + (tx > w - 90 ? -5 : 5)).toFixed(1) + '" y="' + (base + 13) + '" class="tl"' + (tx > w - 90 ? ' text-anchor="end"' : '') + '>' + T.esc(c.op.replace('>=', '≥').replace('<=', '≤') + ' ' + c.v) + '</text>'; }
      [lo + pad, hi - pad].forEach(function (v, i) { s += '<text x="' + (i ? w - mr : ml) + '" y="' + (base + 13) + '" class="ax"' + (i ? ' text-anchor="end"' : '') + '>' + T.esc(HX.fmt(c.f, v, true)) + '</text>'; });
    });
    return s + '</svg>';
  }

  function render(root, args, ctx) {
    css();
    var alive = true, recT = 0, ROWS = null, sig = '', stopStrip = null, offMq = null, mq = null;
    args = args || [];
    if (args.length) {
      var u = String(args[0]).toLowerCase();
      S.ex = (u === 'nba' || u === 'gl' || u === 'col' ? args.slice(1) : args).join(' ');   // old G League / college links fall back to the NBA board (G11)
    }
    root.innerHTML = T.page({ crumbs: ['Screener'], title: 'Screener', sub: '<span>Loading…</span>' }) + UI.skel(300);
    T.stats().catch(function () { return null; }).then(function (L) { if (alive && root.isConnected) draw(L); });

    function draw(L) {
      ROWS = HX.rows(L).filter(function (r) { return (r.stats || r.poss >= 1) && T.known(r.id); }).map(function (r) {
        var lp = L && L.players && L.players[r.id]; if (lp && lp.pos5) r.pos5 = lp.pos5; r.dp = HX.dpos ? HX.dpos(L, r.id) : null; return r;
      });
      var thru = L && L.meta ? L.meta.through : T.meta.asof;
      var groups = {}, nF = 0; HX.FIELDS.forEach(function (f) { if (!HIDE[f.k]) { (groups[f.g] = groups[f.g] || []).push(f); nF++; } });
      root.innerHTML = T.page({ crumbs: ['Screener'], title: 'Screener', sub: '<span>Filter every NBA player with plain expressions</span>' }) +
        UI.section({ label: 'Screen <i>· NBA ' + T.esc((L && L.meta && L.meta.season) || '') + '</i>', meta: UI.asof(thru, 'thru '), head: '<span id="shead"></span>', body:
          '<div class="bar"><span class="fld w"><label class="lab" for="sx">Filter</label><input class="in" id="sx" placeholder="ts>60 usg>25 age<26" aria-describedby="shelp" spellcheck="false" autocomplete="off" value="' + esc(S.ex) + '"></span>' +
          '<span class="fld w"><input class="in" id="sq" placeholder="Name or team" aria-label="Filter by name or team" spellcheck="false" autocomplete="off" value="' + esc(S.q) + '"></span>' +
          '<span class="fld"><span class="lab">Pos</span>' + UI.seg('spos', S.pos, [['', 'All'], ['G', 'G'], ['F', 'F'], ['C', 'C']]).replace('<span class="seg"', '<span class="seg" role="group" aria-label="Position"' + (HX.POSH ? ' data-tip="' + esc(HX.POSH) + '"' : '')) + '</span>' +
          '<span class="fld"><label class="lab" for="smn">Min MPG</label><select class="in" id="smn">' + [0, 10, 15, 20, 25, 30].map(function (v) { return '<option value="' + v + '"' + (v === S.min ? ' selected' : '') + '>' + (v ? v + '+' : 'any') + '</option>'; }).join('') + '</select></span>' +
          '<span class="cnt" id="scnt"></span></div>' +
          '<div class="pre"><span class="lab">Presets</span>' + PRESETS.map(function (p) { return '<button type="button" data-ex="' + esc(p[1]) + '" data-tip="' + esc('<code>' + esc(p[1]) + '</code>') + '" aria-label="' + esc(p[0] + ': ' + p[1]) + '"' + (p[1] === S.ex ? ' class="on"' : '') + '>' + esc(p[0]) + '</button>'; }).join('') + '</div>' +
          '<details class="ref" id="sref"><summary>Field reference <span>' + nF + ' fields · click one to add it</span></summary>' +
          '<p class="help" id="shelp">Write <code>field op number</code> clauses joined by spaces. Operators <code>&gt; &lt; &gt;= &lt;= = !=</code>; <code>pos=G</code> (position 1–2; F = 3–4, C = 5), <code>pos=PG</code> (rounded to 1), <code>team=DAL</code>; <code>p.ts&gt;80</code> = top 20% in true shooting (league percentile). Percentages are 0–100.</p>' +
          '<div class="flds">' + Object.keys(groups).map(function (g) { return '<div><h4>' + esc(g) + '</h4><div>' + groups[g].map(function (f) { return '<button type="button" data-f="' + f.k + '" data-tip="' + esc('<b>' + f.k + '</b> · ' + esc(f.x)) + '">' + esc(f.k) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div></details>' +
          '<div id="snote"></div><div class="sstw" id="sstrip"></div><div id="stab"></div>' });
      var ex = root.querySelector('#sx'), tabEl = root.querySelector('#stab');

      function rec() {
        clearTimeout(recT);
        recT = setTimeout(function () { if (!alive) return; var e = S.ex.trim(); ctx.replace(T.href('screener', e ? [e] : [])); }, 350);
      }
      /* heat domains come from the whole board (players with 15+ MPG), not the screened rows, so a cell's colour means
         the same thing whatever the filter: 5th / 50th / 95th percentile, centred on 0 for ratings */
      var HD = {};
      function heatOf(k) {
        if (k === 'age' || k === 'gp' || k === 'gs' || k === 'mpg' || k === 'poss' || k === 'role') return null;
        if (!HD[k]) {
          var vs = ROWS.filter(function (r) { return r.mpg >= 15; }).map(function (r) { return r[k]; }).filter(HX.num).sort(function (a, b) { return a - b; });
          if (vs.length < 10) return null;
          var q = function (f) { return vs[Math.round(f * (vs.length - 1))]; }, sym = k === 'net' || k === 'off' || k === 'def' || k === 'pm';
          var m = sym ? Math.max(Math.abs(q(0.05)), Math.abs(q(0.95))) : 0;
          HD[k] = { domain: sym ? [-m, 0, m] : [q(0.05), q(0.5), q(0.95)], inv: !!(HX.F[k] && HX.F[k].inv), max: 40 };
        }
        return HD[k];
      }
      function cols(used) {
        var ph = !!(mq && mq.matches);
        var c = [{ k: 'n', l: 'Player', st: 1, fmt: function (v, r) { return '<span class="pnm">' + UI.face({ id: r.id, n: v, t: r.t }, ph ? 22 : 26, { round: true, logo: false }) + T.plink(r.id, ph ? HX.short(v) : v) + (ph && r.t ? UI.logo(r.t, 16) : '') + '</span>'; } }];
        if (!ph) c.push({ k: 't', l: 'Team', fmt: function (v) { return v ? '<a class="ps tm" href="' + T.href('team', [v]) + '">' + UI.logo(v, 20) + esc(v) + '</a>' : DASH; } },
          { k: 'pos', l: 'Pos', num: 1, tip: HX.POSH, get: function (r) { return r.dp ? r.dp[2] : null; }, fmt: function (v, r) { return HX.posCell ? HX.posCell(r.dp) : '<span class="ps">' + (r.dp ? r.dp[2].toFixed(1) : DASH) + '</span>'; } });
        /* the screen's own fields first, then the standing columns; on phones the bio columns go so the sorted stat sits next to the name */
        var keys = ph ? [] : ['age', 'gp', 'mpg'], tail = ['net', 'pts', 'ts', 'usg', 'off', 'def'];
        used.forEach(function (k) { if (keys.indexOf(k) < 0 && tail.indexOf(k) < 0 && !HIDE[k]) keys.push(k); });
        if (ph) { keys = used.filter(function (k) { return !HIDE[k]; }).concat(keys.filter(function (k) { return used.indexOf(k) < 0; })); tail = tail.filter(function (k) { return keys.indexOf(k) < 0; }); }
        keys.concat(tail).forEach(function (k) {
          var col = HX.col(k), h = heatOf(k);
          if (h) { col.heat = h; col.cls = null; }
          if (used.indexOf(k) >= 0) col.l = '<span class="am">' + col.l + '</span>';
          c.push(col);
        });
        return c;
      }
      function paint() {
        if (!alive) return;
        root.querySelectorAll('.pre button').forEach(function (b) { b.classList.toggle('on', b.dataset.ex === S.ex.trim()); });
        var P = parseEx(S.ex), q = S.q.trim().toLowerCase();
        var pool = ROWS.filter(function (r) {
          if (q && (r.n + ' ' + (r.t || '')).toLowerCase().indexOf(q) < 0) return false;
          if (S.pos && HX.pos3(r) !== S.pos) return false; if (S.min && !(r.mpg >= S.min)) return false;
          return true;
        });
        var rs = pool.filter(function (r) { for (var i = 0; i < P.cl.length; i++) if (!test(P.cl[i], r)) return false; return true; });
        var used = []; P.cl.forEach(function (c) { if (!c.str && used.indexOf(c.f) < 0) used.push(c.f); });
        root.querySelector('#scnt').innerHTML = rs.length.toLocaleString('en-US') + ' <span>of ' + pool.length.toLocaleString('en-US') + '</span>';
        ex.classList.toggle('bad', !!P.bad.length);
        root.querySelector('#snote').innerHTML = P.bad.length ? '<div class="xnote"><b>Not understood:</b> <code>' + esc(P.bad.join('  ')) + '</code> (use <code>field op number</code>; see Field reference)</div>' : '';
        /* headline: one line */
        var h, best = rs.filter(function (r) { return HX.num(r.net) && r.poss >= 250; }).sort(function (a, b) { return b.net - a.net; })[0];
        if (!P.cl.length) h = '<b>' + pool.length.toLocaleString('en-US') + '</b> players in view; type a filter such as <code>ts&gt;60 usg&gt;25</code> or pick a preset.';
        else if (!rs.length) h = 'No player passes <code>' + esc(P.cl.map(function (c) { return (c.p ? 'p.' : '') + c.f + c.op + (c.str ? c.s : c.v); }).join(' ')) + '</code>.';
        else {
          var c0 = P.cl.filter(function (c) { return !c.str; })[0], f0 = c0 && /^>/.test(c0.op) && !c0.p && c0.f !== 'age' ? c0.f : null, top = f0 ? rs.filter(function (r) { return HX.num(r[f0]); }).sort(function (a, b) { return HX.F[f0].inv ? a[f0] - b[f0] : b[f0] - a[f0]; })[0] : null;
          h = '<b>' + rs.length + '</b> pass' + (rs.length === 1 ? 'es' : '') + (best ? '; <b>' + esc(best.n) + '</b> rates best (' + T.sg(best.net, 1) + ')' : '') +
            (top && f0 && (!best || top.id !== best.id) && (best ? best.n.length : 0) + top.n.length < 34 ? ', <b>' + esc(top.n) + '</b> leads ' + esc(HX.F[f0].l) + ' (' + HX.fmt(f0, top[f0], true) + ')' : '') + '.';
        }
        root.querySelector('#shead').innerHTML = h;
        /* dot strips */
        var num = P.cl.filter(function (c) { return !c.str; }).slice(0, 4), pass = {}; rs.forEach(function (r) { pass[r.id] = 1; });
        var stEl = root.querySelector('#sstrip'), show = num.length ? num : [{ f: 'net', op: '', v: null, lab: 'Net · top 10' }];
        /* no numeric clause yet: every player grey on the net strip, only the table's top 10 by rating in amber, plus the median */
        if (!num.length) { pass = {}; rs.filter(function (r) { return HX.num(r.net); }).sort(function (a, b) { return b.net - a.net; }).slice(0, 10).forEach(function (r) { pass[r.id] = 1; }); }
        if (stopStrip) stopStrip();
        stopStrip = UI.mount(stEl, function (w) { return strips(pool, pass, show, w, !num.length); });
        /* table */
        var cc = cols(used), s2 = used.join(',');
        if (s2 === sig && tabEl.querySelector('[data-ut="sctab"]')) UI.tableRows('sctab', rs);
        else {
          sig = s2;
          var c1 = P.cl.filter(function (c) { return !c.str; })[0], lowFirst = c1 && (/^</.test(c1.op) !== !!(HX.F[c1.f] && HX.F[c1.f].inv));
          tabEl.innerHTML = UI.table({ id: 'sctab', cols: cc, rows: rs, sort: used[0] || 'net', asc: used[0] ? lowFirst : undefined, href: function (r) { return T.phref(r.id); }, dense: true, limit: 100, empty: 'No players match this screen.' });
        }
      }
      mq = window.matchMedia ? window.matchMedia(PHONE) : null;
      paint();
      var onMq = function () { if (alive) { sig = '\u0000'; paint(); } };
      if (mq) { if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq); offMq = function () { if (mq.removeEventListener) mq.removeEventListener('change', onMq); else if (mq.removeListener) mq.removeListener(onMq); }; }
      var ref = root.querySelector('#sref');
      ex.addEventListener('focus', function () { if (!S.refSeen && !ex.value.trim() && ref && !ref.open) ref.open = true; S.refSeen = true; });   // first visit: show the fields once
      ex.addEventListener('input', function () { S.ex = ex.value; paint(); rec(); });
      root.querySelector('#sq').addEventListener('input', function (e) { S.q = e.target.value; paint(); });
      root.querySelector('#smn').addEventListener('change', function (e) { S.min = +e.target.value; paint(); });
      UI.onSeg(root, 'spos', function (v) { S.pos = v; paint(); });
      root.addEventListener('click', function (e) {
        var b = e.target.closest('.pre button[data-ex]');
        if (b) { S.ex = ex.value = b.dataset.ex === S.ex.trim() ? '' : b.dataset.ex; paint(); rec(); return; }
        var f = e.target.closest('.flds button[data-f]');
        if (f) { var v = ex.value.trim(); ex.value = S.ex = (v ? v + ' ' : '') + f.dataset.f + '>'; ex.focus(); ex.setSelectionRange(ex.value.length, ex.value.length); window.scrollTo({ top: Math.max(0, ex.getBoundingClientRect().top + window.scrollY - 140), behavior: 'smooth' }); paint(); }
      });
    }
    return function () { alive = false; clearTimeout(recT); if (stopStrip) stopStrip(); if (offMq) offMq(); };
  }

  T.view('screener', { title: 'Screener', nav: 'screener', render: render });
})();
