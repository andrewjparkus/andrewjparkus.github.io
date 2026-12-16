/* GAME — one game (#/game/<gid>[/tab]). Finals: header score + line score, game flow, team stats, top performers,
   both box scores, game shot chart, season matchup and (if one was locked) the pre-game forecast, shown as made and never
   graded. Upcoming: the forecast ticket, line build-up, what moves the line, simulated lines, projections, matchup.
   Ported pieces from the terminal's views/game.js: waterfall, moves, lines, projections, rating trend, key players.
   #/game/DAL opens that team's next game. Own components (local to this file): flowChart, vsBars, lineScore. */
(function () {
  'use strict';
  var M = T.MINUS, D = T.DASH, STATUS = { 1: 'Out', 2: 'Doubtful', 3: 'Questionable', 4: 'Probable', 5: 'Available' };
  var HC = 'var(--am)', AC = 'var(--sky)';   // home = amber, away = sky in every two-team chart on this page

  var css = document.getElementById('css-game') || document.head.appendChild(document.createElement('style'));
  css.id = 'css-game';
  css.textContent = [
    /* hero */
    '.v-game .gh { display: grid; grid-template-columns: minmax(0,1fr) minmax(260px, 420px) minmax(0,1fr); gap: 20px; align-items: center; padding: 20px 24px 18px; background: var(--pn); border: 1px solid var(--ln); border-radius: 3px; position: relative; overflow: hidden; }',
    '.v-game .gh::before { content: ""; position: absolute; inset: 0 50% 0 0; background: linear-gradient(90deg, color-mix(in srgb, var(--hca) 14%, transparent), transparent 70%); pointer-events: none; }',
    '.v-game .gh::after { content: ""; position: absolute; inset: 0 0 0 50%; background: linear-gradient(270deg, color-mix(in srgb, var(--hch) 14%, transparent), transparent 70%); pointer-events: none; }',
    '.v-game .gh > * { position: relative; z-index: 1; }',
    '.v-game .sd { display: flex; align-items: center; gap: 14px; min-width: 0; color: var(--tx); }',
    '.v-game .sd.r { flex-direction: row-reverse; text-align: right; }',
    '.v-game .sd img.lg { width: 76px; height: 76px; flex: none; }',
    '.v-game .sd .who { min-width: 0; }',
    '.v-game .sd .cty { font: 600 9.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); }',
    '.v-game .sd .nm { font: 650 22px/1.1 var(--sans); letter-spacing: -.015em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-game .sd .rec { font: 11px var(--mono); color: var(--mu); margin-top: 4px; }',
    '.v-game .sd .who { padding: 0 4px; }',
    '.v-game .sd .big { font: 600 54px/1 var(--mono); letter-spacing: -.045em; margin-left: auto; }',
    '.v-game .sd.r .big { margin-left: 0; margin-right: auto; }',
    '.v-game .sd .big small { font-size: .38em; letter-spacing: 0; margin-left: 2px; }',
    '.v-game .sd.lo .big { color: var(--mu); }',
    '.v-game .sd .wm { width: 0; height: 0; border: 6px solid transparent; flex: none; }',
    '.v-game .sd .wm.l { border-right-color: var(--am); margin-left: -6px; } .v-game .sd .wm.r { border-left-color: var(--am); margin-right: -6px; }',
    '.v-game .mid { text-align: center; min-width: 0; }',
    '.v-game .mid .st { font: 600 10px var(--mono); letter-spacing: .16em; text-transform: uppercase; color: var(--tx2); margin-bottom: 10px; }',
    '.v-game .mid .ln1 { font: 600 30px/1 var(--mono); color: var(--am); letter-spacing: -.02em; }',
    '.v-game .mid .ln2 { font: 11px var(--mono); color: var(--mu); margin: 8px 0 12px; }',
    '.v-game .mid .tags { margin-top: 12px; display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }',
    '.v-game .wpb { display: flex; height: 8px; gap: 1px; }',
    '.v-game .wpb i { display: block; }',
    '.v-game .lsc { width: 100%; border-collapse: collapse; font: 12px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-game .lsc th { font: 600 9px var(--mono); letter-spacing: .1em; color: var(--mu); padding: 0 6px 4px; text-align: right; }',
    '.v-game .lsc th:first-child, .v-game .lsc td:first-child { text-align: left; }',
    '.v-game .lsc td { padding: 4px 6px; text-align: right; border-top: 1px solid var(--ln); color: var(--tx2); }',
    '.v-game .lsc td.t { font-weight: 700; color: var(--tx); }',
    '.v-game .pfh a { color: inherit; display: inline-flex; align-items: center; gap: inherit; } .v-game .pfh a:hover { color: var(--am); }',
    '.v-game .lsc td a.tm, .v-game .vs .hd a.tm, .v-game .cth a.tm { color: inherit; font: inherit; } .v-game .lsc td a.tm:hover, .v-game .vs .hd a.tm:hover, .v-game .cth a.tm:hover { color: var(--am); }',
    '.v-game .lsc td .lg { width: 18px; height: 18px; vertical-align: -4px; margin-right: 6px; }',
    '.v-game .lsc td.hiq { color: var(--tx); font-weight: 600; }',
    '.v-game .lkc { margin-top: 12px; font: 10.5px var(--mono); color: var(--mu); display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; align-items: center; }',
    '.v-game .lkc b { color: var(--tx2); }',
    '.v-game .herow { margin-bottom: 30px; }',
    '.v-game .gnote { margin: 9px 2px 0; font: 11px var(--mono); color: var(--mu); }',
    '.v-game .lkc .vg { color: var(--tx); }',
    '.v-game .tag.wip { border-color: var(--amln); color: var(--am); border-style: dashed; margin-left: 6px; font-size: 8.5px; line-height: 15px; }',
    /* box score (M4) */
    '.v-game .bx { --tc: var(--ln2); border-top: 3px solid var(--tc); background: linear-gradient(180deg, color-mix(in srgb, var(--tc) 9%, transparent), transparent 120px); border-radius: 2px; }',
    '.v-game .bxh { display: flex; align-items: center; gap: 14px; padding: 12px 12px 10px; flex-wrap: wrap; }',
    '.v-game .bxh .nm { font: 650 19px/1.1 var(--sans); letter-spacing: -.015em; color: var(--tx); }',
    '.v-game .bxh .nm:hover { color: var(--am); }',
    '.v-game .bxh .rs { font: 10.5px var(--mono); color: var(--mu); text-transform: uppercase; letter-spacing: .1em; margin-top: 4px; }',
    '.v-game .bxw { overflow-x: auto; }',
    '.v-game table.bxt { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }',
    '.v-game .bxt th { font: 600 9.5px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); text-align: right; padding: 7px 8px; border-bottom: 1px solid var(--ln2); white-space: nowrap; cursor: pointer; user-select: none; }',
    '.v-game .bxt th .thb { all: unset; cursor: pointer; font: inherit; letter-spacing: inherit; color: inherit; }',
    '.v-game .bxt th .thb:focus-visible { outline: 1px solid var(--am); outline-offset: 2px; }',
    '.v-game .bxt th:hover { color: var(--tx); } .v-game .bxt th.on { color: var(--am); } .v-game .bxt th.on .thb::after { content: " ▾"; } .v-game .bxt th.on.asc .thb::after { content: " ▴"; }',
    '.v-game .bxt th.pl, .v-game .bxt td.pl { text-align: left; position: sticky; left: 0; z-index: 1; background: var(--bg); }',
    '.v-game .bxt td { padding: 4px 8px; text-align: right; border-bottom: 1px solid var(--ln); white-space: nowrap; font: 12.5px var(--mono); color: var(--tx2); height: 40px; }',
    '.v-game .bxt tbody tr:hover td { background: var(--pn2); }',
    '.v-game .bxt tr[data-href] { cursor: pointer; }',
    '.v-game .bxt td.pl { font: 13px var(--sans); color: var(--tx); min-width: 190px; }',
    '.v-game .bxt td.pl > span { display: inline-flex; align-items: center; gap: 9px; vertical-align: middle; }',
    '.v-game .bxt td.pl a.pl { color: var(--tx); font-weight: 550; } .v-game .bxt td.pl a.pl:hover { color: var(--am); }',
    '.v-game .bxt td.pl small { font: 10px var(--mono); color: var(--mu); letter-spacing: .04em; }',
    '.v-game .bxt td.pl .dd { font: 700 8.5px/14px var(--mono); letter-spacing: .08em; color: var(--am); border: 1px solid var(--amln); padding: 0 3px; border-radius: 2px; }',
    '.v-game .bxt td.pts { color: var(--tx); font-weight: 600; }',
    '.v-game .bxt td.bst { color: var(--tx); font-weight: 700; box-shadow: inset 0 -2px 0 var(--am); }',
    '.v-game .bxt td .mb { display: inline-block; width: 34px; height: 4px; background: var(--track); margin-right: 8px; vertical-align: 2px; border-radius: 1px; overflow: hidden; }',
    '.v-game .bxt td .mb i { display: block; height: 100%; background: color-mix(in srgb, var(--tc) 70%, var(--tx2)); }',
    '.v-game .bxt tr.grp td { height: 26px; padding-top: 14px; font: 700 9.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); text-align: left; border-bottom: 1px solid var(--ln2); background: transparent !important; }',
    '.v-game .bxt tfoot td { border-top: 1px solid var(--ln2); border-bottom: 0; color: var(--tx); font-weight: 600; height: 34px; }',
    '.v-game .bxt td.up { color: var(--up); } .v-game .bxt td.dn { color: var(--dn); }',
    '.v-game .bxs + .bxs { margin-top: 34px; }',
    /* pregame simulation (round 4): expected values under the actual ones, the margin strip, surprises */
    '.v-game .bxt td .xp { display: block; font: 10.5px/1.15 var(--mono); font-weight: 400; color: var(--mu); }',
    '.v-game .bxt td.sp .tag { vertical-align: 0; }',
    '.v-game .sms svg { display: block; width: 100%; } .v-game .sms text { font: 10px var(--mono); fill: var(--mu); } .v-game .sms text.fm { font-weight: 600; fill: var(--tx); }',
    '.v-game .pfr .gsc.up { color: var(--up); } .v-game .pfr .gsc.dn { color: var(--dn); }',
    /* matchup paired bars (M5) */
    '.v-game .mx { display: grid; grid-template-columns: minmax(96px, auto) minmax(0, 1fr) 128px minmax(0, 1fr) minmax(96px, auto); align-items: center; gap: 7px 12px; font: 12.5px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-game .mx .gl { grid-column: 1 / -1; font: 700 9.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--mu); border-bottom: 1px solid var(--ln); padding: 14px 0 5px; text-align: center; }',
    '.v-game .mx .hdr { font: 600 12px var(--mono); display: flex; align-items: center; gap: 8px; }',
    '.v-game .mx .hdr.a { justify-content: flex-end; }',
    '.v-game .mx .lbl { text-align: center; font: 500 12px var(--sans); color: var(--tx2); white-space: nowrap; }',
    '.v-game .mx .vl { text-align: right; white-space: nowrap; color: var(--mu); } .v-game .mx .vr { white-space: nowrap; color: var(--mu); }',
    '.v-game .mx .vl.w, .v-game .mx .vr.w { color: var(--tx); font-weight: 600; }',
    '.v-game .mx .ba, .v-game .mx .bh { height: 10px; display: flex; background: color-mix(in srgb, var(--track) 70%, transparent); border-radius: 1px; }',
    '.v-game .mx .ba { justify-content: flex-end; }',
    '.v-game .mx .ba i, .v-game .mx .bh i { display: block; height: 100%; opacity: .35; border-radius: 1px; }',
    '.v-game .mx .ba i.w, .v-game .mx .bh i.w { opacity: 1; }',
    '.v-game .mx .nt i { opacity: .55 !important; }',
    /* flow chart */
    '.v-game .flw { position: relative; }',
    '.v-game .flw svg { display: block; width: 100%; }',
    '.v-game .flw text { font: 10px var(--mono); fill: var(--mu); }',
    '.v-game .flw .pl { font-weight: 600; fill: var(--tx2); letter-spacing: .08em; }',
    '.v-game .flw .hv { position: absolute; top: 6px; left: 0; pointer-events: none; font: 600 11px var(--mono); color: var(--tx); background: var(--pn2); border: 1px solid var(--ln2); padding: 3px 7px; border-radius: 2px; white-space: nowrap; display: none; }',
    '.v-game .fstats { display: flex; flex-wrap: wrap; gap: 6px 22px; font: 11px var(--mono); color: var(--mu); margin-top: 10px; }',
    '.v-game .fstats b { color: var(--tx); font-weight: 600; }',
    /* versus bars */
    '.v-game .vs { display: grid; grid-template-columns: 64px minmax(0,1fr) 112px minmax(0,1fr) 64px; align-items: center; gap: 6px 10px; font: 12px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-game .vs .lbl { text-align: center; font: 600 9.5px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }',
    '.v-game .vs .vl { text-align: right; } .v-game .vs .vr { text-align: left; }',
    '.v-game .vs .vl, .v-game .vs .vr { color: var(--mu); white-space: nowrap; }',
    '.v-game .vs .w { color: var(--tx); font-weight: 600; }',
    '.v-game .vs .vl small, .v-game .vs .vr small { display: block; font-size: 10px; font-weight: 400; color: var(--mu); line-height: 1.2; }',
    '.v-game .vs .lbl small { display: block; font: 400 9.5px var(--mono); letter-spacing: 0; text-transform: none; color: var(--mu); margin-top: 2px; white-space: nowrap; }',
    '.v-game .vs .ba, .v-game .vs .bh { height: 8px; background: var(--track); display: flex; }',
    '.v-game .vs .ba { justify-content: flex-end; }',
    '.v-game .vs .ba i, .v-game .vs .bh i { display: block; height: 100%; opacity: .45; }',
    '.v-game .vs .ba i.w, .v-game .vs .bh i.w { opacity: 1; }',
    '.v-game .vs .nt i { background: var(--mu) !important; opacity: .55; }',
    '.v-game .vs .hd { font: 600 11px var(--mono); color: var(--tx); display: flex; align-items: center; gap: 6px; }',
    '.v-game .vs .hd.a { justify-content: flex-end; }',
    /* performers */
    '.v-game .pfl { display: grid; gap: 0; }',
    '.v-game .pfr { display: grid; grid-template-columns: 40px minmax(0,1fr) auto; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid var(--ln); }',
    '.v-game .pfr:first-child { border-top: 0; }',
    '.v-game .pfr .nm { font-weight: 600; font-size: 13px; }',
    '.v-game .pfr .sl { font: 11px var(--mono); color: var(--mu); margin-top: 2px; }',
    '.v-game .pfr .gsc { font: 600 18px var(--mono); text-align: right; }',
    '.v-game .pfr .gsc small { display: block; font: 600 8.5px var(--mono); letter-spacing: .1em; color: var(--mu); }',
    '.v-game .pfh { font: 600 10px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); display: flex; align-items: center; gap: 7px; margin: 0 0 4px; }',
    /* courts */
    '.v-game .cth { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }',
    '.v-game .cth .t { font: 600 13px var(--mono); display: flex; align-items: center; gap: 7px; }',
    '.v-game .cth .s { font: 11px var(--mono); color: var(--mu); }',
    '.v-game .cth select { margin-left: auto; background: var(--pn2); color: var(--tx); border: 1px solid var(--ln2); border-radius: 2px; font: 11px var(--mono); padding: 3px 6px; max-width: 190px; }',
    '.v-game .court { width: 100%; max-height: 520px; display: block; }',
    '.v-game .dietw { margin-top: 12px; }',
    /* waterfall + misc (ported) */
    '.v-game .wf { width: 100%; max-height: 300px; display: block; }',
    '.v-game .wf text { font-family: var(--mono); }',
    '.v-game .wf .lb { font-size: 10px; fill: var(--mu); }',
    '.v-game .wf .vl { font-size: 11px; font-weight: 600; fill: var(--tx); }',
    '.v-game .wf rect.b { shape-rendering: crispEdges; }',
    '.v-game .cap { font: 11px/1.5 var(--mono); color: var(--mu); margin: 10px 0 0; }',
    '.v-game .cap b { color: var(--tx2); font-weight: 600; }',
    '.v-game .cap .warn { color: var(--am); }',
    '.v-game tr.ctr td { background: var(--am2); }',
    '.v-game .pb2 { display: inline-flex; width: 64px; height: 6px; background: var(--track); vertical-align: middle; }',
    '.v-game .pb2 i { display: block; height: 100%; }',
    '.v-game .mt td.rk { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-game .mt td.rk.up { color: var(--up); } .v-game .mt td.rk.dn { color: var(--dn); }',
    '.v-game .mt td.mid { text-align: center; font: 600 9.5px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }',
    '.v-game .mt td.w { color: var(--tx); font-weight: 600; }',
    '.v-game .mt td.l { color: var(--mu); }',
    '.v-game .frm { display: grid; grid-template-columns: auto 1fr auto; gap: 10px 14px; align-items: center; font: 12px var(--mono); }',
    '.v-game .mtg { margin-top: 14px; }',
    '.v-game .dlab { font: 600 10px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); margin: 4px 0 6px; display: flex; align-items: center; gap: 6px; }',
    '.v-game .dlab + .dlab, .v-game .diet + .dlab { margin-top: 14px; }',
    '.v-game .bench td { color: var(--tx2); }',
    '.v-game .ov2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px 32px; }',
    '.v-game .pf2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 24px; }',
    '.v-game h3.pfh, .v-game h3.bxn { margin: 0; font-weight: inherit; } .v-game h3.pfh { font: 600 10px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin: 0 0 4px; }',
    /* compact hero on sub-tabs */
    '.v-game .gh.cmp { grid-template-columns: auto auto minmax(0, 1fr); gap: 18px; padding: 10px 16px; }',
    '.v-game .gh.cmp .cs { display: flex; align-items: center; gap: 10px; font: 600 13px var(--mono); color: var(--tx); letter-spacing: .02em; white-space: nowrap; }',
    '.v-game .gh.cmp .cs a { display: inline-flex; align-items: center; gap: 8px; color: inherit; } .v-game .gh.cmp .cs a:hover { color: var(--am); }',
    '.v-game .gh.cmp .cs .sn { font: 600 22px/1 var(--mono); letter-spacing: -.03em; font-variant-numeric: tabular-nums; } .v-game .gh.cmp .cs .lo { color: var(--mu); }',
    '.v-game .gh.cmp .cs .dsh { color: var(--mu); font-weight: 400; }',
    '.v-game .gh.cmp .cst { font: 600 10px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--tx2); white-space: nowrap; }',
    '.v-game .gh.cmp .cpk { justify-self: end; font: 10.5px var(--mono); color: var(--mu); display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }',
    '.v-game .gnote.pk { display: none; }',
    /* folds for secondary sections */
    '.v-game details.more { margin: 0 0 34px; }',
    '.v-game details.more > summary { list-style: none; cursor: pointer; border-top: 2px solid var(--rule); padding: 8px 0 0; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }',
    '.v-game details.more > summary::-webkit-details-marker { display: none; }',
    '.v-game details.more > summary .sxl::before { content: "▸ "; color: var(--am); } .v-game details.more[open] > summary .sxl::before { content: "▾ "; }',
    '.v-game details.more > summary .sm2 { font: 11px var(--mono); color: var(--mu); }',
    '.v-game details.more > summary:hover .sxl { color: var(--am); }',
    '.v-game details.more[open] > summary { margin-bottom: 22px; }',
    '.v-game details.zt { margin-top: 10px; } .v-game details.zt > summary { cursor: pointer; font: 600 9.5px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); } .v-game details.zt > summary:hover { color: var(--tx); }',
    '.v-game details.zt .diet .segs { display: none; } .v-game details.zt[open] > summary { margin-bottom: 6px; }',
    /* this game vs season */
    '.v-game .tvs .dlab { margin-top: 0; }',
    /* neutral columns: 3PA rate (style, not good or bad) and any |change| under 0.05 ('no change' is not a loss) */
    '.v-game .tvs .dv .c.nt .half > i { background: var(--mu); } .v-game .tvs .dv .c.nt .cv { color: var(--mu); }',
    '@media (max-width: 1300px) { .v-game .ov2 { grid-template-columns: minmax(0, 1fr); } }',
    '@media (max-width: 1100px) { .v-game .mid { max-width: 460px; width: 100%; justify-self: center; } .v-game .gh { grid-template-columns: 1fr; gap: 14px; } .v-game .sd.r { flex-direction: row; text-align: left; } .v-game .sd.r .big { margin-left: auto; margin-right: 0; } .v-game .mid { order: 3; } .v-game .sd.r { order: 2; } }',
    '@media (max-width: 760px) { .v-game .gh { padding: 14px; } .v-game .sd img.lg { width: 44px; height: 44px; } .v-game .sd .nm { font-size: 17px; } .v-game .sd .big { font-size: 40px; } .v-game .vs { grid-template-columns: 52px minmax(0,1fr) 78px minmax(0,1fr) 52px; gap: 6px; font-size: 11px; } .v-game .mx { grid-template-columns: minmax(58px, auto) minmax(0,1fr) 84px minmax(0,1fr) minmax(58px, auto); gap: 6px 6px; font-size: 11px; } .v-game .mx .lbl { font-size: 11px; white-space: normal; line-height: 1.15; } .v-game .mx .rk { display: none; } .v-game .bxh .nm { font-size: 16px; } .v-game .bxt td .mb { display: none; } .v-game .bxt td.pl small { display: none; } .v-game .bxt td.pl { min-width: 0; max-width: 132px; overflow: hidden; text-overflow: ellipsis; } .v-game .bxt td.pl > span { gap: 6px; } .v-game .bxt td { padding: 4px 6px; height: 34px; } .v-game .bxt td.pl .fc { width: 22px !important; height: 22px !important; } .v-game .bxt td.pl .fc .ini { font-size: 9px !important; } .v-game .lsc th:last-child, .v-game .lsc td.t { display: none; } .v-game .gh:not(.cmp) .lkc { display: none; } .v-game .gnote.pk { display: flex; justify-content: flex-start; } .v-game .gh.cmp { grid-template-columns: auto minmax(0, 1fr); gap: 6px 14px; } .v-game .gh.cmp .cpk { display: none; } .v-game .gh.cmp .cs .sn { font-size: 19px; } }',
    /* phones: the key-players name cell ellipsises like the box score, and the model-views bar shrinks so Line fits */
    '@media (max-width: 760px) { .v-game .kpl td:first-child { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .v-game .mvw .pb2 { width: 64px !important; } }',
    '@media (max-width: 480px) { .v-game .mvw :is(th, td):nth-child(3) { display: none; } }',
    '@media (max-width: 600px) { .v-game .pf2 { grid-template-columns: minmax(0, 1fr); } .v-game .pf2 > div + div { margin-top: 14px; } }',
  ].join('\n');

  /* ---------- small helpers ---------- */
  function Phi(x) { var t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }
  function line(m, home, away) { return T.vegas.line(home, away, m); }   /* Vegas notation, favourite negative; the Odds toggle adds the half point + price (G9/G10) */
  function etDT(iso) { if (!iso) return ''; try { var d = new Date(iso); return d.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' }) + ', ' + T.tipET(iso) + ' ET'; } catch (e) { return ''; } }
  function etDay(iso) { if (!iso) return ''; try { return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); } catch (e) { return String(iso).slice(0, 10); } }   /* the pick's date in ET (an evening pick is still that day) */
  function dayNum(iso) { return Math.round((Date.parse(iso + 'T12:00:00Z') - Date.UTC(2010, 0, 1)) / 864e5); }
  function tag(locked) { return locked ? '<span class="tag am" data-tip="Made before tip-off and kept as made; never graded">Our pick</span>' : '<span class="tag" data-tip="From today\'s ratings; it updates until the pick is made before tip-off">Early</span>'; }
  function wip() { return ' <span class="tag wip" data-tip="Work in progress: this forecast section is still being built">WIP</span>'; }
  function city(tri) { var t = T.TM[tri]; return tri === 'LAC' ? 'LA Clippers' : tri === 'LAL' ? 'LA Lakers' : t && t.city ? t.city : tri; }
  function nick(tri) { var t = T.TM[tri]; return t && t.name ? t.name : tri; }
  function full(tri) { var t = T.TM[tri]; return t && t.city ? t.city + ' ' + t.name : tri; }
  function short(n) { var p = String(n || '').split(' '); return p.length > 1 ? p[0].charAt(0) + '. ' + p.slice(1).join(' ') : n; }
  function pc(m, a, n) { return a ? (100 * m / a).toFixed(n == null ? 0 : n) + '%' : D; }
  function ord(n) { return T.ordinal ? T.ordinal(n) : n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th'); }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function perOf(t) { /* elapsed seconds -> {p: 'Q3'|'OT1', clock} */
    var e = Math.max(0, t - 0.001);
    if (e < 2880) { var q = Math.floor(e / 720); return { p: 'Q' + (q + 1), clock: mmss(720 * (q + 1) - t) }; }
    var o = Math.floor((e - 2880) / 300); return { p: 'OT' + (o + 1), clock: mmss(2880 + 300 * (o + 1) - t) };
  }
  function perLabel(i, n) { return i < 4 ? 'Q' + (i + 1) : n > 5 ? 'OT' + (i - 3) : 'OT'; }
  function gscore(r) { return r.pts + 0.4 * r.fgm - 0.7 * r.fga - 0.4 * (r.fta - r.ftm) + 0.5 * r.reb + r.stl + 0.7 * r.ast + 0.7 * r.blk - r.tov; }
  function words(n) { return ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n); }
  /* G3: first candidate whose visible text is ≤ 90 characters (else the last, which is the shortest) */
  function fit() { var a = arguments; for (var i = 0; i < a.length; i++) if (String(a[i]).replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/g, 'x').length <= 90) return a[i]; return a[a.length - 1]; }
  function times(n) { return n === 0 ? 'never' : n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; }

  /* ---------- the game record: the model's forecast + stats final ---------- */
  function lockOf(date, home, away) {
    var H = T.H; if (!H._lk) { H._lk = {}; (H.games || []).forEach(function (g) { H._lk[g.date + g.home + g.away] = g; }); }
    return H._lk[date + home + away] || null;
  }
  function info(gid, L, G) {
    var H = T.H, dk = T.GID[gid] || null, locked = false, i;
    for (i = 0; dk && i < (H.games || []).length; i++) if (H.games[i].id === gid) { locked = true; break; }
    var fl = L && L.games && L.games[gid], r = { gid: gid, G: G, dk: dk, locked: locked };
    r.date = (G && G.date) || (fl && fl[0]) || (dk && dk.date);
    r.home = (G && G.home) || (fl && fl[1]) || (dk && dk.home);
    r.away = (G && G.away) || (fl && fl[2]) || (dk && dk.away);
    if (!r.home) return null;
    if (!dk) { dk = lockOf(r.date, r.home, r.away); if (dk) { r.dk = dk; r.locked = true; } }
    var f = T.FIDX[r.date + r.home + r.away];
    r.hs = G ? G.hs : fl ? fl[3] : f ? f[3] : null; r.as = G ? G.as : fl ? fl[4] : f ? f[4] : null;
    r.final = r.hs != null;
    if (r.dk) { r.p = r.locked ? r.dk.p : r.dk.ip; r.m = r.locked ? r.dk.m : r.dk.im; r.utc = r.dk.utc; r.tot = r.dk.fx && r.dk.fx.tot; }
    return r;
  }
  /* a game the Desk has no forecast for yet: the season simulation's numbers (stats/odds.js sched) */
  function simInfo(gid, O) {
    if (!O || !O.sched) return null;
    var tris = Object.keys(O.sched);
    for (var i = 0; i < tris.length; i++) {
      var rows = O.sched[tris[i]];
      for (var j = 0; j < rows.length; j++) {
        var x = rows[j]; if (x[0] !== gid || x[3] !== 'H') continue;
        return { gid: gid, date: x[1], home: tris[i], away: x[2], p: x[4], m: x[5], tot: x[6], utc: x[9], sim: true, final: false, locked: false, dk: null };
      }
    }
    return null;
  }
  function boxRows(G, tri) {
    return ((G && G.box && G.box[tri]) || []).map(function (b) {
      var r = { pid: b[0], name: b[1], starter: b[2], min: b[3], pts: b[4], reb: b[5], ast: b[6], stl: b[7], blk: b[8], tov: b[9], fgm: b[10], fga: b[11], tpm: b[12], tpa: b[13], ftm: b[14], fta: b[15], pm: b[16], tri: tri };
      r.gs = gscore(r); r.ts = r.fga + r.fta ? 100 * r.pts / (2 * (r.fga + 0.44 * r.fta)) : null; return r;
    });
  }
  function teamTot(rows) {
    var t = { name: 'Team', min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, pm: null, bench: 0 };
    rows.forEach(function (r) { ['min', 'pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta'].forEach(function (k) { t[k] += r[k] || 0; }); if (!r.starter) t.bench += r.pts; });
    t.ts = t.fga + t.fta ? 100 * t.pts / (2 * (t.fga + 0.44 * t.fta)) : null; t.efg = t.fga ? 100 * (t.fgm + 0.5 * t.tpm) / t.fga : null;
    return t;
  }
  function zoneOf(shots) { var z = { rim: [0, 0], paint: [0, 0], mid: [0, 0], c3: [0, 0], ab3: [0, 0] }, k = ['rim', 'paint', 'mid', 'c3', 'ab3']; shots.forEach(function (s) { var e = z[k[s[3]]]; if (e) { e[1]++; if (s[2]) e[0]++; } }); return z; }
  function recAfter(L, tri, gid) {
    var t = L && L.teams && L.teams[tri]; if (!t || !t.log) return '';
    var w = 0, l = 0;
    for (var i = 0; i < t.log.length; i++) { var r = t.log[i]; if (r[4] > r[5]) w++; else l++; if (r[0] === gid) return w + '–' + l; }
    return '';
  }
  function recNow(tri) { var t = T.TM[tri]; return t && t.w != null ? t.w + '–' + t.l : ''; }

  /* ---------- hero ---------- */
  function heroSide(tri, big, lo, right, rec, winMark) {
    return '<a class="sd' + (right ? ' r' : '') + (lo ? ' lo' : '') + '" href="#/team/' + tri + '">' + T.logo(tri) + '<div class="who"><div class="cty">' + T.esc(city(tri)) + '</div><div class="nm">' + T.esc(nick(tri)) + '</div><div class="rec">' + rec + '</div></div><div class="big">' + big + '</div>' + (winMark ? '<i class="wm ' + (right ? 'r' : 'l') + '"></i>' : '') + '</a>';
  }
  function lineScore(r) {
    var q = r.G && r.G.q && r.G.q[0] && r.G.q[0].length ? r.G.q : null;
    if (!q) return '';
    var n = q[0].length, s = '<table class="lsc"><thead><tr><th></th>' + q[0].map(function (_, i) { return '<th>' + perLabel(i, n) + '</th>'; }).join('') + '<th>T</th></tr></thead><tbody>';
    [[r.away, q[1], r.as, q[0]], [r.home, q[0], r.hs, q[1]]].forEach(function (x) { s += '<tr><td>' + T.tlink(x[0]) + '</td>' + x[1].map(function (v, i) { return '<td' + (v > x[3][i] ? ' class="hiq"' : '') + '>' + v + '</td>'; }).join('') + '<td class="t">' + x[2] + '</td></tr>'; });
    return s + '</tbody></table>';
  }
  function otLabel(r) { var n = r.G && r.G.q && r.G.q[0] ? r.G.q[0].length : 4; return n > 4 ? (n === 5 ? ' · OT' : ' · ' + (n - 4) + 'OT') : ''; }
  /* compact hero (round 3): one ~52px row on the Box, Shots, Matchup and Forecast tabs, so the tab's content starts near the top */
  function heroCompact(r, vars) {
    var side = function (tri, sc, lo, right) { var a = '<a href="#/team/' + tri + '">' + UI.logo(tri, 28) + tri + '</a>', n = sc == null ? '' : '<span class="sn' + (lo ? ' lo' : '') + '">' + sc + '</span>'; return right ? n + a : a + n; };
    var mid, pk = '';
    if (r.final) {
      var hw = r.hs > r.as;
      mid = '<span class="cs">' + side(r.away, r.as, hw) + '<span class="dsh">–</span>' + side(r.home, r.hs, !hw, true) + '</span><span class="cst">Final' + otLabel(r) + '</span>';
      if (r.dk && r.locked) pk = '<span class="lab">Our pick before tip-off</span>' + T.vegas.html({ home: r.home, away: r.away, m: r.m, p: r.p, tot: r.dk.fx && r.dk.fx.tot });
    } else {
      mid = '<span class="cs">' + side(r.away, null) + '<span class="dsh">at</span>' + side(r.home, null, false, true) + '</span><span class="cst">' + (r.utc ? T.esc(T.day(r.date)) + ' · ' + T.tipET(r.utc) + ' ET' : T.esc(T.day(r.date))) + '</span>';
      if (r.m != null) pk = T.vegas.html({ home: r.home, away: r.away, m: r.m, p: r.p, tot: r.tot });
    }
    return '<div class="herow"><div class="gh cmp"' + vars + '>' + mid + '<span class="cpk">' + pk + '</span></div></div>';
  }
  function hero(r, L, compact) {
    var hw, s, extra = '';
    var vars = ' style="--hca:' + T.color(r.away) + ';--hch:' + T.color(r.home) + '"';
    if (compact) return heroCompact(r, vars);
    if (r.final) {
      hw = r.hs > r.as;
      var mid = '<div class="st">Final' + otLabel(r) + '</div>' + (lineScore(r) || '<div class="mu sm">No line score on file.</div>');
      if (r.dk && r.locked) { var pkl = '<span class="lab" data-tip="Made before tip-off and kept as made; not graded here">Our pick before tip-off</span>' + T.vegas.html({ home: r.home, away: r.away, m: r.m, p: r.p, tot: r.dk.fx && r.dk.fx.tot }) + '<a class="am" href="#/game/' + r.gid + '/forecast">details ›</a>'; mid += '<div class="lkc">' + pkl + '</div>'; extra = '<div class="gnote pk lkc">' + pkl + '</div>'; }   /* phones: the pick moves under the card */
      s = heroSide(r.away, r.as, hw, false, (recAfter(L, r.away, r.gid) || recNow(r.away)) + ' · away', !hw) + '<div class="mid">' + mid + '</div>' + heroSide(r.home, r.hs, !hw, true, (recAfter(L, r.home, r.gid) || recNow(r.home)) + ' · home', hw);
    } else {
      var p = r.p, has = p != null, hf = has && p >= 0.5, fx = (r.dk && r.dk.fx) || {}, tot = fx.tot != null ? fx.tot : r.tot;
      var pct = function (v) { return has ? Math.round(v * 100) + '<small>%</small>' : D; };
      var m2 = '<div class="st">' + (r.utc ? T.esc(T.day(r.date)) + ' · ' + T.tipET(r.utc) + ' ET' : T.esc(T.day(r.date))) + '</div>' +
        '<div class="ln1">' + T.esc(T.vegas.line(r.home, r.away, r.m)) + '</div><div class="ln2">' + (T.vegas.on() && has ? 'ML ' + (hf ? r.home : r.away) + ' ' + T.vegas.american(Math.max(p, 1 - p)) + ' · ' : '') + (tot != null ? (T.vegas.on() ? T.vegas.total(tot) : 'total ' + tot.toFixed(1)) : 'model line') + (T.vegas.on() ? ' ' + T.vegas.tag() : '') + '</div>' +
        (has ? '<div class="wpb" data-tip="Model win chance"><i style="flex:' + (1 - p).toFixed(3) + ';background:' + AC + '"></i><i style="flex:' + p.toFixed(3) + ';background:' + HC + '"></i></div>' : '') +
        '<div class="tags">' + (r.dk ? tag(r.locked) : r.sim ? '<span class="tag" data-tip="From the season simulation on today\'s ratings">Projection</span>' : '<span class="tag">No forecast yet</span>') + '</div>';
      s = heroSide(r.away, pct(1 - p), has && hf, false, recNow(r.away) + ' · away', false) + '<div class="mid">' + m2 + '</div>' + heroSide(r.home, pct(p), has && !hf, true, recNow(r.home) + ' · home', false);
      if (r.dk) {
        var rs = restOf(r), rd = function (x) { return x == null ? D : x === 1 ? 'back-to-back' : (x - 1) + ' day' + (x === 2 ? '' : 's') + ' rest'; };
        extra = '<p class="gnote">' + [
          r.locked ? 'Pick made ' + T.esc(etDT(r.dk.made)) : 'Early numbers from today\'s ratings; the pick is made before tip-off',
          r.away + ' ' + rd(rs.a), r.home + ' ' + rd(rs.h)
        ].join(' <span class="dim">·</span> ') + '</p>';
      }
    }
    return '<div class="herow"><div class="gh"' + vars + '>' + s + '</div>' + extra + '</div>';
  }
  function restOf(r) {
    var prev = function (tri) { var best = null; (T.H.finals || []).forEach(function (f) { if ((f[1] === tri || f[2] === tri) && f[0] < r.date && (!best || f[0] > best)) best = f[0]; }); T.slate().forEach(function (x) { var g = x.g; if ((g.home === tri || g.away === tri) && g.date < r.date && (!best || g.date > best)) best = g.date; }); return best; };
    var gap = function (d) { return d ? Math.round((Date.parse(r.date + 'T12:00:00Z') - Date.parse(d + 'T12:00:00Z')) / 864e5) : null; };
    return { a: gap(prev(r.away)), h: gap(prev(r.home)) };
  }

  /* ---------- game flow (own component): home margin over time, step line, home lead amber above, away lead sky below ---------- */
  function flowStats(flow, end) {
    var st = { ch: 0, ties: 0, hmax: 0, amax: 0, ht: 0, at: 0, hmaxT: 0, amaxT: 0 }, sign = 0, prevT = 0, prevM = 0;
    flow.forEach(function (f, i) {
      var dt = f[0] - prevT; if (prevM > 0) st.ht += dt; else if (prevM < 0) st.at += dt;
      prevT = f[0]; prevM = f[1];
      if (f[1] > st.hmax) { st.hmax = f[1]; st.hmaxT = f[0]; } if (-f[1] > st.amax) { st.amax = -f[1]; st.amaxT = f[0]; }
      if (i && f[1] === 0 && flow[i - 1][1] !== 0) st.ties++;
      var sg = f[1] > 0 ? 1 : f[1] < 0 ? -1 : 0; if (sg && sign && sg !== sign) st.ch++; if (sg) sign = sg;
    });
    if (end > prevT) { if (prevM > 0) st.ht += end - prevT; else if (prevM < 0) st.at += end - prevT; }
    return st;
  }
  /* win-chance mode (round 3): P(home wins) from the margin so far and the pre-game line m0, with the game's remaining
     share f of 48 minutes: Phi((margin + m0 f) / (sd sqrt f)). Our own pre-game number; nothing is graded. */
  function wpAt(t, m, m0, end) {
    var rem = t < 2880 ? 2880 - t : Math.max(0, (2880 + 300 * Math.ceil((t - 2880 + 1e-6) / 300)) - t), f = Math.max(rem / 2880, 1e-3);
    if (t >= end - 1e-6) return m > 0 ? 1 : m < 0 ? 0 : 0.5;
    return T.vegas.Phi((m + m0 * f) / (T.vegas.sd() * Math.sqrt(f)));
  }
  function wpSeries(flow, m0, end) {   /* [[t, p(home)]], with a point just before each score change so steps stay steps */
    var out = [[0, wpAt(0, 0, m0, end)]], prev = 0;
    flow.forEach(function (f) { out.push([f[0], wpAt(f[0], prev, m0, end)]); out.push([f[0], wpAt(f[0], f[1], m0, end)]); prev = f[1]; });
    for (var t = 60; t < end; t += 60) out.push([t, wpAt(t, marginAt(flow, t), m0, end)]);
    out.sort(function (a, b) { return a[0] - b[0]; });
    out.push([end, wpAt(end, prev, m0, end)]);
    return out;
  }
  function marginAt(flow, t) { var m = 0; for (var i = 0; i < flow.length && flow[i][0] <= t; i++) m = flow[i][1]; return m; }
  function flowChart(flow, r, w, mode, m0, label) {
    var Hh = w < 600 ? 220 : 270, ml = 54, mr = 12, mt = 14, mb = 26, end = flow[flow.length - 1][0] || 2880, mx = 8, wp = mode === 'wp';
    flow.forEach(function (f) { mx = Math.max(mx, Math.abs(f[1])); });
    mx = wp ? 50 : Math.ceil((mx + 2) / 5) * 5;
    var X = function (t) { return ml + t / end * (w - ml - mr); }, Y = function (m) { return mt + (1 - (m + mx) / (2 * mx)) * (Hh - mt - mb); };
    var s = '<svg viewBox="0 0 ' + w + ' ' + Hh + '" width="' + w + '" height="' + Hh + '" role="img" aria-label="' + T.esc(String(label || '').replace(/<[^>]*>/g, '')) + '">';
    var step = wp ? 25 : mx <= 10 ? 5 : mx <= 25 ? 10 : 15, v;
    for (v = -mx + (mx % step); v <= mx; v += step) {
      if (v === 0 && !wp) continue;
      s += (v ? '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--ln)"/>' : '') + '<text x="' + (ml - 6) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + (wp ? (v === 0 ? '50%' : (v > 0 ? r.home : r.away) + ' ' + (50 + Math.abs(v)) + '%') : (v > 0 ? r.home : r.away) + ' +' + Math.abs(v)) + '</text>';
    }
    var t, i = 0;
    for (t = 0; t < end; t += t < 2880 ? 720 : 300) {
      var t2 = Math.min(end, t + (t < 2880 ? 720 : 300));
      if (t > 0) s += '<line x1="' + X(t).toFixed(1) + '" x2="' + X(t).toFixed(1) + '" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/>';
      s += '<text class="pl" x="' + ((X(t) + X(t2)) / 2).toFixed(1) + '" y="' + (Hh - 8) + '" text-anchor="middle">' + perLabel(i, Math.max(4, 4 + Math.ceil((end - 2880) / 300))) + '</text>';
      i++;
    }
    var pos = 'M' + X(0) + ' ' + Y(0), neg = pos, ln = 'M' + X(0) + ' ' + Y(0), prev = 0;
    if (wp) {   /* win chance as home-side points above 50 (v = 100 p − 50), drawn as a line through each step */
      var ws = wpSeries(flow, m0, end), v0 = 100 * ws[0][1] - 50;
      ln = 'M' + X(0).toFixed(1) + ' ' + Y(v0).toFixed(1); pos = 'M' + X(0).toFixed(1) + ' ' + Y(0).toFixed(1) + 'L' + X(0).toFixed(1) + ' ' + Y(Math.max(v0, 0)).toFixed(1); neg = 'M' + X(0).toFixed(1) + ' ' + Y(0).toFixed(1) + 'L' + X(0).toFixed(1) + ' ' + Y(Math.min(v0, 0)).toFixed(1);
      ws.forEach(function (q) { var x = X(q[0]).toFixed(1), vv = 100 * q[1] - 50; ln += 'L' + x + ' ' + Y(vv).toFixed(1); pos += 'L' + x + ' ' + Y(Math.max(vv, 0)).toFixed(1); neg += 'L' + x + ' ' + Y(Math.min(vv, 0)).toFixed(1); prev = vv; });
    } else flow.forEach(function (f) {
      var x = X(f[0]).toFixed(1);
      pos += 'L' + x + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.max(f[1], 0)).toFixed(1);
      neg += 'L' + x + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + x + ' ' + Y(Math.min(f[1], 0)).toFixed(1);
      ln += 'L' + x + ' ' + Y(prev).toFixed(1) + 'L' + x + ' ' + Y(f[1]).toFixed(1); prev = f[1];
    });
    var xe = X(end).toFixed(1);
    pos += 'L' + xe + ' ' + Y(Math.max(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; neg += 'L' + xe + ' ' + Y(Math.min(prev, 0)).toFixed(1) + 'L' + xe + ' ' + Y(0).toFixed(1) + 'Z'; ln += 'L' + xe + ' ' + Y(prev).toFixed(1);
    s += '<path d="' + pos + '" fill="' + HC + '" fill-opacity=".28"/><path d="' + neg + '" fill="' + AC + '" fill-opacity=".28"/>';
    s += '<line x1="' + ml + '" x2="' + (w - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--mu)"/>';
    s += '<path d="' + ln + '" fill="none" stroke="var(--tx2)" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<line class="xh" x1="0" x2="0" y1="' + mt + '" y2="' + (Hh - mb) + '" stroke="var(--tx2)" visibility="hidden"/><circle class="xd" r="3.5" fill="var(--tx)" visibility="hidden"/>';
    s += '<rect class="ov" x="' + ml + '" y="' + mt + '" width="' + (w - ml - mr) + '" height="' + (Hh - mt - mb) + '" fill="transparent" data-geo="' + [ml, mr, mt, mb, end, mx, w, Hh, wp ? 1 : 0, m0 || 0].join(',') + '"/>';
    return s + '</svg><div class="hv"></div>';
  }
  function wireFlow(box, flow, r) {
    box.addEventListener('mousemove', function (e) {
      var ov = box.querySelector('.ov'); if (!ov) return;
      var g = ov.getAttribute('data-geo').split(',').map(Number), ml = g[0], mr = g[1], mt = g[2], mb = g[3], end = g[4], mx = g[5], w = g[6], Hh = g[7], wp = g[8] === 1;
      var b = box.querySelector('svg').getBoundingClientRect(), x = (e.clientX - b.left) * w / b.width;
      if (x < ml || x > w - mr) return;
      var t = (x - ml) / (w - ml - mr) * end, m = marginAt(flow, t), p = wp ? wpAt(t, m, g[9], end) : null, yv = wp ? 100 * p - 50 : m;
      var y = mt + (1 - (yv + mx) / (2 * mx)) * (Hh - mt - mb), xh = box.querySelector('.xh'), xd = box.querySelector('.xd'), hv = box.querySelector('.hv');
      xh.setAttribute('x1', x); xh.setAttribute('x2', x); xh.setAttribute('visibility', 'visible'); xd.setAttribute('cx', x); xd.setAttribute('cy', y); xd.setAttribute('visibility', 'visible');
      var pp = perOf(t);
      hv.innerHTML = pp.p + ' ' + pp.clock + ' · ' + (m === 0 ? 'tied' : (m > 0 ? r.home : r.away) + ' +' + Math.abs(m)) + (wp ? ' · ' + (p >= 0.5 ? r.home : r.away) + ' ' + Math.round(100 * Math.max(p, 1 - p)) + '%' : '');
      hv.style.display = 'block'; var px = x * b.width / w; hv.style.left = Math.min(b.width - hv.offsetWidth, Math.max(0, px + 10)) + 'px';
    });
    box.addEventListener('mouseleave', function () { var a = box.querySelectorAll('.xh,.xd'); a.forEach(function (n) { n.setAttribute('visibility', 'hidden'); }); var hv = box.querySelector('.hv'); if (hv) hv.style.display = 'none'; });
  }
  function flowHead(r, st, end) {
    var hw = r.hs > r.as, W = hw ? r.home : r.away, Lo = hw ? r.away : r.home, wLead = hw ? st.ht : st.at, lMax = hw ? st.amax : st.hmax, wMax = hw ? st.hmax : st.amax, mins = Math.round(end / 60);
    var s = '<b>' + T.esc(city(W)) + '</b> ';
    var lm = Math.round(wLead / 60);
    if (!lMax) return s + 'never trailed and led by as many as ' + wMax + '.';
    if (lMax >= 10) return fit(s + 'came back from ' + lMax + ' down; the lead changed hands ' + times(st.ch) + '.', s + 'came back from ' + lMax + ' points down.');
    return fit(s + 'led for ' + lm + ' of ' + mins + ' minutes, by as many as ' + wMax + '; ' + T.esc(city(Lo)) + ' never led by more than ' + lMax + '.', s + 'led for ' + lm + ' of ' + mins + ' minutes, by as many as ' + wMax + '.');
  }

  function wpHead(r, flow, m0, end) {
    var hw = r.hs > r.as, ws = wpSeries(flow, m0, end), W = hw ? r.home : r.away, lo = 1, lo2 = 1, i;
    for (i = 0; i < ws.length; i++) { var pw = hw ? ws[i][1] : 1 - ws[i][1]; if (ws[i][0] < end) lo = Math.min(lo, pw); if (ws[i][0] >= 1440 && ws[i][0] < end) lo2 = Math.min(lo2, pw); }
    var pc0 = function (p) { return Math.round(p * 100) + '%'; }, b = '<b>' + T.esc(city(W)) + '</b>';
    if (lo < 0.5) return fit(b + '\'s win chance fell as low as ' + pc0(lo) + (lo2 > lo + 0.005 ? ', and to ' + pc0(lo2) + ' after halftime.' : '.'), b + '\'s win chance fell as low as ' + pc0(lo) + '.');
    return fit(b + '\'s win chance never fell below ' + pc0(lo) + (lo2 > lo + 0.005 ? ', or below ' + pc0(lo2) + ' after halftime.' : '.'), b + '\'s win chance never fell below ' + pc0(lo) + '.');
  }

  /* ---------- versus bars (own component): away value | bar ← label → bar | home value ---------- */
  function vsBars(r, rows) {
    var s = '<div class="vs"><div></div><div class="hd a">' + T.tlink(r.away) + '</div><div></div><div class="hd">' + T.tlink(r.home) + '</div><div></div>';
    rows.forEach(function (x) {
      var a = x.a, h = x.h, sh = a + h > 0 ? a / (a + h) : 0.5, aw = x.low ? a < h : a > h, hw2 = x.low ? h < a : h > a;
      var wa = Math.max(4, Math.min(100, 50 + (sh - 0.5) * 250)), wh = Math.max(4, Math.min(100, 50 - (sh - 0.5) * 250));
      s += '<div class="vl' + (aw ? ' w' : '') + '">' + x.at + '</div><div class="ba"><i class="' + (aw ? 'w' : '') + '" style="width:' + wa.toFixed(1) + '%;background:' + AC + '"></i></div><div class="lbl"' + (x.tip ? ' data-tip="' + T.esc(x.tip) + '"' : '') + '>' + x.l + '</div><div class="bh"><i class="' + (hw2 ? 'w' : '') + '" style="width:' + wh.toFixed(1) + '%;background:' + HC + '"></i></div><div class="vr' + (hw2 ? ' w' : '') + '">' + x.ht + '</div>';
    });
    return s + '</div>';
  }
  function logRow(L, tri, gid) { var t = L && L.teams && L.teams[tri], i; if (!t || !t.log) return null; for (i = 0; i < t.log.length; i++) if (t.log[i][0] === gid) return t.log[i]; return null; }
  function teamStatRows(r, A, Hm, za, zh, L) {
    var paint = function (z) { return 2 * (z.rim[0] + z.paint[0]); };
    var ma = function (m, a) { return a ? (100 * m / a).toFixed(1) : D; };   // G5: one-decimal numbers, no % sign, so every value shares one edge
    var lm = function (l, am, aa, hm, ha) { return l + '<small>' + am + '-' + aa + ' · ' + hm + '-' + ha + '</small>'; };   // makes-attempts under the label
    var la = logRow(L, r.away, r.gid), lh = logRow(L, r.home, r.gid), pace = lh ? lh[8] : la ? la[8] : null;
    var p100 = la && lh ? [{ l: 'Pts / 100' + (pace != null ? '<small>pace ' + pace.toFixed(1) + '</small>' : ''), a: la[6], h: lh[6], at: la[6].toFixed(1), ht: lh[6].toFixed(1), tip: 'Points per 100 possessions; pace = possessions per 48 minutes, the same for both teams' }] : [];
    return p100.concat([
      { l: lm('FG%', A.fgm, A.fga, Hm.fgm, Hm.fga), a: A.fga ? A.fgm / A.fga : 0, h: Hm.fga ? Hm.fgm / Hm.fga : 0, at: ma(A.fgm, A.fga), ht: ma(Hm.fgm, Hm.fga) },
      { l: lm('3P%', A.tpm, A.tpa, Hm.tpm, Hm.tpa), a: A.tpa ? A.tpm / A.tpa : 0, h: Hm.tpa ? Hm.tpm / Hm.tpa : 0, at: ma(A.tpm, A.tpa), ht: ma(Hm.tpm, Hm.tpa) },
      { l: lm('FT%', A.ftm, A.fta, Hm.ftm, Hm.fta), a: A.fta ? A.ftm / A.fta : 0, h: Hm.fta ? Hm.ftm / Hm.fta : 0, at: ma(A.ftm, A.fta), ht: ma(Hm.ftm, Hm.fta) },
      { l: 'eFG%', a: A.efg || 0, h: Hm.efg || 0, at: T.fx(A.efg, 1), ht: T.fx(Hm.efg, 1) },
      { l: 'Paint pts', a: paint(za), h: paint(zh), at: paint(za), ht: paint(zh) },
      { l: 'Rebounds', a: A.reb, h: Hm.reb, at: A.reb, ht: Hm.reb },
      { l: 'Assists', a: A.ast, h: Hm.ast, at: A.ast, ht: Hm.ast },
      { l: 'Turnovers', a: A.tov, h: Hm.tov, at: A.tov, ht: Hm.tov, low: 1 },
      { l: 'Bench pts', a: A.bench, h: Hm.bench, at: A.bench, ht: Hm.bench }
    ]);
  }
  function statsHead(r, A, Hm) {
    var hw = r.hs > r.as, W = hw ? Hm : A, Lo = hw ? A : Hm, wn = city(hw ? r.home : r.away), won = [], lost = [];
    function cmp(lab, a, b, low, fmt) { var good = low ? a < b : a > b; if (a === b) return; (good ? won : lost).push({ l: lab, t: lab + ' (' + fmt(a) + ' to ' + fmt(b) + ')' }); }
    cmp('effective shooting', W.efg, Lo.efg, 0, function (v) { return v.toFixed(1) + '%'; });
    cmp('the glass', W.reb, Lo.reb, 0, String);
    cmp('the turnover battle', W.tov, Lo.tov, 1, String);
    cmp('the bench', W.bench, Lo.bench, 0, String);
    var b = '<b>' + T.esc(wn) + '</b> ';
    if (!won.length) return fit(b + 'won despite losing ' + lost[0].t + (lost[1] ? ' and ' + lost[1].l : '') + '.', b + 'won despite losing ' + lost[0].l + '.');
    return fit(b + 'won ' + won[0].t + (won[1] ? ' and ' + won[1].l : '') + '.', b + 'won ' + won[0].t + '.', b + 'won ' + won[0].l + '.');
  }

  /* ---------- performers + box ---------- */
  function performers(r, tri, rows) {
    var top = rows.slice().sort(function (a, b) { return b.gs - a.gs; }).slice(0, 3);
    return '<h3 class="pfh"><a href="#/team/' + tri + '">' + T.logo(tri) + T.esc(full(tri)) + '</a></h3><div class="pfl">' + top.map(function (p) {
      return '<div class="pfr"' + (T.phref(p.pid) ? ' data-href="' + T.phref(p.pid) + '"' : '') + '>' + UI.face({ id: p.pid, n: p.name, t: tri }, 40, { round: true, logo: false }) + '<div style="min-width:0"><div class="nm">' + T.plink(p.pid, p.name) + '</div><div class="sl">' + p.pts + ' PTS · ' + p.reb + ' REB · ' + p.ast + ' AST' + (p.stl >= 2 ? ' · ' + p.stl + ' STL' : '') + (p.blk >= 2 ? ' · ' + p.blk + ' BLK' : '') + '</div><div class="sl">' + p.fgm + '/' + p.fga + ' FG · ' + p.tpm + '/' + p.tpa + ' 3P · ' + Math.round(p.min) + ' min · ' + T.sg(p.pm, 0) + '</div></div><div class="gsc">' + p.gs.toFixed(1) + '<small>GMSC</small></div></div>';
    }).join('') + '</div>';
  }
  /* ---------- pregame simulation (round 4; stats/sim/, schema in stats/sim/SCHEMA.md) ----------
     Loaded only when a finished game's page opens: games.js once (index + margin distributions), then the game's chunk.
     A game with no simulation resolves null and the page renders exactly as before. Described, never graded. */
  var SIMC = {}, SIMX = null, SIML = {}, BXE = /[?&]exp=1\b/.test(location.search);   // BXE: the Box tab's Expected toggle (kept for the session; ?exp=1 opens with it on)
  window.HS_SIMC = function (k, obj) { Object.keys(obj).forEach(function (id) { SIMC[id] = obj[id]; }); };
  function simLoad(gid) {
    var n = parseInt(gid, 10); if (isNaN(n) || !T.src) return Promise.resolve(null);
    var rev = T.rev ? T.rev() : '';
    SIMX = SIMX || T.src('stats/sim/games.js', rev).then(function () { return window.HS_SIM || null; }, function () { SIMX = null; return null; });
    return SIMX.then(function (X) {
      var g = X && X.games && X.games[gid]; if (!g) return null;
      var path = 'stats/sim/c' + ('0' + n % 32).slice(-2) + '.js';
      SIML[path] = SIML[path] || T.src(path, rev).then(function () { return true; }, function () { delete SIML[path]; return false; });
      return SIML[path].then(function () { var p = SIMC[gid]; return p ? { g: g, p: p, meta: X.meta || {} } : null; });
    }).catch(function () { return null; });
  }
  /* compact cumulative histogram -> c[i] (0..S); see SCHEMA.md */
  function simCdf(str) {
    var out = [], c = 0, i = 0, v, k = function (ch) { var x = ch.charCodeAt(0); return x - 40 - (x > 92 ? 1 : 0); };
    while (i < str.length) { if (str.charAt(i) === '~') { v = 85 * k(str.charAt(i + 1)) + k(str.charAt(i + 2)); i += 3; } else { v = k(str.charAt(i)); i++; } c += v; out.push(c); }
    return out;
  }
  /* share of simulations (0-100) at or below value v; first = the value of the first step */
  function simPct(str, S, v, first) { var c = simCdf(str || ''); if (!c.length || v == null) return null; var i = Math.round(v) - (first || 0); return i < 0 ? 0 : i >= c.length ? 100 : 100 * c[i] / S; }
  function pctTxt(p) { return p == null ? D : p > 99.5 ? '>99th' : p < 0.5 ? '<1st' : ord(Math.round(p)); }
  function simLabel(S) { return (S && S.meta && S.meta.label) || 'pregame simulation, 50,000 runs, box stats only'; }
  function simRuns(S) { var n = S && S.meta && S.meta.nsim; return n ? n.toLocaleString('en-US') : '50,000'; }
  /* rotation players of both teams with a simulation row and >= 10 expected minutes: actual points against the simulation */
  function simRows(r, S) {
    var out = [];
    [r.away, r.home].forEach(function (tri) {
      boxRows(r.G, tri).forEach(function (x) {
        var s = S.p[x.pid]; if (!s || !(x.min > 0) || s[0] < 100) return;
        var hi = simPct(s[13], 1000, x.pts), lo = x.pts > 0 ? simPct(s[13], 1000, x.pts - 1) : 0; if (hi == null) return;
        out.push({ x: x, s: s, pct: hi, lo: lo, mid: (hi + lo) / 2 });
      });
    });
    return out;
  }
  function simSurprises(r, S) {
    var all = simRows(r, S), over = all.slice().sort(function (a, b) { return b.mid - a.mid || b.x.pts - a.x.pts; }).slice(0, 3);
    var under = all.filter(function (a) { return over.indexOf(a) < 0; }).sort(function (a, b) { return a.mid - b.mid || a.x.pts - b.x.pts; }).slice(0, 3);
    return { over: over, under: under };
  }
  function simSurpList(title, list, tone) {
    return '<div><h3 class="pfh">' + title + '</h3><div class="pfl">' + list.map(function (a) {
      var p = a.x, href = T.phref(p.pid);
      return '<div class="pfr"' + (href ? ' data-href="' + href + '"' : '') + '>' + UI.face({ id: p.pid, n: p.name, t: p.tri }, 40, { round: true, logo: false }) + '<div style="min-width:0"><div class="nm">' + T.plink(p.pid, p.name) + '</div><div class="sl">' + p.pts + ' PTS · expected ' + (a.s[1] / 10).toFixed(1) + '</div><div class="sl">' + Math.round(p.min) + ' min · expected ' + (a.s[0] / 10).toFixed(0) + '</div></div><div class="gsc ' + tone + '" data-tip="Share of simulations in which he scored ' + p.pts + ' or fewer: ' + a.pct.toFixed(1) + '%">' + pctTxt(a.pct) + '<small>PCTILE</small></div></div>';
    }).join('') + '</div></div>';
  }
  /* simulated home-margin distribution in five-point bins, the actual final margin marked */
  function simStrip(S, r, w) {
    var b = S.g[7], n = b.length, am = Math.max(-72, Math.min(72, r.hs - r.as)), ab = Math.max(0, Math.min(n - 1, Math.round(am / 5) + 14)), lo = 0, hi = n - 1, k, s = '';
    while (lo < ab && b[lo] < 15) lo++; while (hi > ab && b[hi] < 15) hi--;   /* drop empty tails (under 0.15% a bin) */
    var Hh = 92, top = 22, base = 72, pl = 1, bw = (w - 2) / (hi - lo + 1), mx = Math.max.apply(null, b) || 1;
    var X = function (m) { return pl + ((m + 72.5) / 5 - lo) * bw; };
    for (k = lo; k <= hi; k++) {
      var c = 5 * k - 70, h = Math.max(b[k] ? 1 : 0, (base - top) * b[k] / mx);
      s += '<rect x="' + (pl + (k - lo) * bw + 0.5).toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + Math.max(1, bw - 1).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (c > 0 ? HC : c < 0 ? AC : 'var(--mu)') + '" opacity="' + (k === ab ? 1 : 0.5) + '"><title>' + (c === 0 ? 'Within 2 points either way' : (c > 0 ? r.home : r.away) + ' wins, margin ' + (Math.abs(c) - 2) + ' to ' + (Math.abs(c) + 2)) + ': ' + (b[k] / 100).toFixed(1) + '% of simulations</title></rect>';
      if (c % 10 === 0 && (bw >= 14 || c % 20 === 0)) s += '<text x="' + X(c).toFixed(1) + '" y="' + (base + 13) + '" text-anchor="middle">' + Math.abs(c) + '</text>';
    }
    var xm = X(S.g[0] / 10), xa = X(am), right = xa > w / 2;
    s += '<line x1="0" x2="' + w + '" y1="' + (base + 0.5) + '" y2="' + (base + 0.5) + '" stroke="var(--ln2)"/>';
    if (xm > 0 && xm < w) s += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="' + top + '" y2="' + base + '" stroke="var(--mu)" stroke-dasharray="2 3"><title>Simulation average: ' + r.home + ' ' + T.sg(S.g[0] / 10, 1) + '</title></line>';
    s += '<line x1="' + xa.toFixed(1) + '" x2="' + xa.toFixed(1) + '" y1="14" y2="' + base + '" stroke="var(--tx)" stroke-width="1.5"/>' +
      '<text class="fm" x="' + (xa + (right ? -5 : 5)).toFixed(1) + '" y="11" text-anchor="' + (right ? 'end' : 'start') + '">FINAL ' + (am > 0 ? r.home : r.away) + ' +' + Math.abs(r.hs - r.as) + '</text>';
    return '<svg viewBox="0 0 ' + w + ' ' + Hh + '" height="' + Hh + '" role="img" aria-label="Simulated margin distribution with the final margin marked">' + s + '</svg>';
  }
  function simSection(r, S) {
    var out = { html: '', mount: null }; if (!S || !r.G) return out;
    var su = simSurprises(r, S), am = r.hs - r.as, mp = simPct(S.g[8], 1000, Math.max(-70, Math.min(70, am)), -70), q = r.G.q && r.G.q[0] && r.G.q[0].length >= 2 && r.G.q[1] && r.G.q[1].length >= 2 ? r.G.q : null;
    var wentOT = q && q[0].length > 4, h1 = q ? q[0][0] + q[0][1] - q[1][0] - q[1][1] : null;
    var stats = '<div class="fstats"><span>Simulation average <b>' + r.home + ' ' + T.sg(S.g[0] / 10, 1) + '</b></span><span>Overtime chance <b>' + (S.g[4] / 10).toFixed(1) + '%</b>' + (wentOT ? ' (it went to overtime)' : '') + '</span>' +
      (h1 != null ? '<span>First half: expected <b>' + r.home + ' ' + T.sg(S.g[5] / 10, 1) + '</b>, actual <b>' + r.home + ' ' + T.sg(h1, 0) + '</b></span>' : '') + '</div>';
    var mcard = UI.card({ title: 'Simulated margin', meta: simRuns(S) + ' runs', cls: 'simc', body: '<div class="sms"></div>' +
      '<p class="cap"><b>' + r.home + '\'s final margin ' + T.sg(am, 0) + ': ' + pctTxt(mp) + ' percentile of simulations</b> (the share that ended at or below it). Bars are five-point bins; the dashed line is the simulation average.</p>' + stats +
      '<div style="margin-top:10px">' + UI.legend([[r.home + ' wins', HC], [r.away + ' wins', AC]]) + '</div>' });
    var scard = su.over.length ? UI.card({ title: 'Biggest surprises', meta: 'points · 10+ expected minutes', cls: 'simc', body: '<div class="pf2">' + simSurpList('Over', su.over, 'up') + simSurpList('Under', su.under, 'dn') + '</div>' }) : '';
    var o = su.over[0], u = su.under[0], head;
    var ot = (o && o.lo > 99.5 ? 'over 99' : o ? Math.round(o.lo) : 0) + '% of simulations';
    head = o ? fit('<b>' + T.esc(o.x.name) + '</b>\'s ' + o.x.pts + ' points topped ' + ot + '; the margin sat at the ' + pctTxt(mp) + ' percentile.', '<b>' + T.esc(short(o.x.name)) + '</b>\'s ' + o.x.pts + ' points topped ' + ot + '; the margin sat at the ' + pctTxt(mp) + ' percentile.', '<b>' + T.esc(o.x.name) + '</b>\'s ' + o.x.pts + ' points topped ' + ot + '.') : 'The final margin landed at the ' + pctTxt(mp) + ' percentile of simulations.';
    out.html = UI.section({ label: 'Pregame simulation <i>· ' + simRuns(S) + ' runs, box stats only</i>', meta: UI.asof(r.date, 'before tip-off '), head: head,
      body: '<div class="ov2">' + scard + mcard + '</div><p class="cap">From the ' + T.esc(simLabel(S)) + ': each run plays the game out from the ratings and expected minutes as they stood before tip-off. Percentile = share of runs at or below what happened. A description of the night, not a grade.</p>' });
    out.mount = function (root) { var el = root.querySelector('.sms'); return el ? UI.mount(el, function (w) { return simStrip(S, r, w); }) : null; };
    return out;
  }

  /* ---------- box score (M4): faces, starters / bench, minutes bars, team bests, sortable, team colour ---------- */
  var BXC = [
    ['min', 'Min'], ['pts', 'Pts', 1], ['reb', 'Reb', 1], ['ast', 'Ast', 1], ['stl', 'Stl'], ['blk', 'Blk'], ['tov', 'Tov'],
    ['fgm', 'FG'], ['tpm', '3P'], ['ftm', 'FT'], ['ts', 'TS%'], ['pm', '+/−'], ['gs', 'GmSc', 1]   /* third field: underline the team's single best (round 3: four columns, no ties) */
  ];
  var BXS = {};   // sort state per team: {k, asc}
  var BXX = { min: 0, pts: 1, reb: 2, ast: 3, tpm: 4 }, BXP = ['sp', 'Pts pct'];   // Expected mode: sim row index per column; the points-percentile column
  function bxVal(k, x) { return k === 'fgm' ? x.fgm + x.fga / 1000 : k === 'ftm' ? x.ftm + x.fta / 1000 : k === 'tpm' ? x.tpm + x.tpa / 1000 : x[k]; }
  function bxCell(k, x, best) {
    var v = x[k], cls = [k === 'pts' ? 'pts' : ''], t;
    if (best && best[k] != null && v === best[k] && v > 0 && best['n_' + k] === 1) cls.push('bst');
    if (k === 'min') t = '<span class="mb"><i style="width:' + Math.min(100, (x.min || 0) / 48 * 100).toFixed(0) + '%"></i></span>' + Math.round(x.min || 0);
    else if (k === 'fgm') t = x.fgm + '-' + x.fga;
    else if (k === 'tpm') t = x.tpm + '-' + x.tpa;
    else if (k === 'ftm') t = x.ftm + '-' + x.fta;
    else if (k === 'ts') t = v == null ? '<span class="dim">' + D + '</span>' : v.toFixed(0);
    else if (k === 'pm') { t = v == null ? '' : T.sg(v, 0); cls.push(T.cls(v)); }
    else if (k === 'gs') t = v == null ? '' : v.toFixed(1);
    else if (k === 'sp') { t = v == null ? '<span class="dim">' + D + '</span>' : '<span class="tag' + (v >= 90 ? ' up' : v <= 10 ? ' dn' : '') + '">' + pctTxt(v) + '</span>'; cls.push('sp'); }
    else t = v == null ? '' : String(v);
    if (x.sx !== undefined && BXX[k] != null) t += '<span class="xp">' + (x.sx ? (x.sx[BXX[k]] / 10).toFixed(1) : D) + '</span>';   /* Expected: the simulation's pregame mean under the actual */
    cls = cls.filter(Boolean);
    return '<td' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + '>' + t + '</td>';
  }
  function boxRowHtml(x, best, pos, cols) {
    var dd = ['pts', 'reb', 'ast', 'stl', 'blk'].filter(function (k) { return x[k] >= 10; }).length;
    var badge = dd >= 3 ? '<span class="dd" data-tip="Triple-double">TD</span>' : dd === 2 ? '<span class="dd" data-tip="Double-double">DD</span>' : '';
    var href = T.phref(x.pid);
    return '<tr' + (href ? ' data-href="' + href + '"' : '') + '><td class="pl"><span>' + UI.face({ id: x.pid, n: x.name, t: x.tri }, 30, { round: true, logo: false }) + T.plink(x.pid, x.name) + (pos ? '<small>' + pos + '</small>' : '') + badge + '</span></td>' +
      (cols || BXC).map(function (c) { return bxCell(c[0], x, best); }).join('') + '</tr>';
  }
  function boxTable(r, tri, rows) {
    var played = rows.filter(function (x) { return x.min > 0; }), dnp = rows.filter(function (x) { return !(x.min > 0); }), tot = teamTot(played);
    var L = T.statsNow(), pos = function (x) { var p = L && L.players && L.players[x.pid]; return p ? p.pos5 || p.pos || '' : ''; };
    var best = {}; BXC.forEach(function (c) { if (!c[2]) return; var k = c[0]; played.forEach(function (x) { var v = x[k]; if (v == null) return; if (best[k] == null || v > best[k]) { best[k] = v; best['n_' + k] = 1; } else if (v === best[k]) best['n_' + k]++; }); });
    var S = BXE && r.S ? r.S : null, cols = S ? BXC.slice(0, 2).concat([BXP], BXC.slice(2)) : BXC;
    if (S) played.forEach(function (x) { x.sx = S.p[x.pid] || null; x.sp = x.sx ? simPct(x.sx[13], 1000, x.pts) : null; });
    var st = BXS[r.gid + tri], body = ''; if (st && st.k === 'sp' && !S) st = null;
    if (st) {
      var srt = played.slice().sort(function (a, b) { var va = bxVal(st.k, a), vb = bxVal(st.k, b); va = va == null ? -1e9 : va; vb = vb == null ? -1e9 : vb; return st.asc ? va - vb : vb - va; });
      body = srt.map(function (x) { return boxRowHtml(x, best, pos(x), cols); }).join('');
    } else {
      var grp = function (lab, list) { return list.length ? '<tr class="grp"><td class="pl">' + lab + '</td><td colspan="' + cols.length + '"></td></tr>' + list.map(function (x) { return boxRowHtml(x, best, pos(x), cols); }).join('') : ''; };
      body = grp('Starters', played.filter(function (x) { return x.starter; })) + grp('Bench', played.filter(function (x) { return !x.starter; }).sort(function (a, b) { return b.min - a.min; }));
    }
    /* sortable headers are buttons (keyboard + aria-sort); Player restores starters / bench */
    var head = '<tr><th scope="col" class="pl' + (st ? '' : ' on') + '" data-tip="Starters, then bench by minutes"><button type="button" class="thb" data-bk="" data-tri="' + tri + '">Player</button></th>' + cols.map(function (c) { var on = st && st.k === c[0]; return '<th scope="col" aria-sort="' + (on ? (st.asc ? 'ascending' : 'descending') : 'none') + '"' + (on ? ' class="on' + (st.asc ? ' asc' : '') + '"' : '') + (c[0] === 'sp' ? ' data-tip="Share of the pregame simulations in which he scored this many points or fewer"' : c[0] === 'gs' ? ' data-tip="Game score (Hollinger), simplified: no offensive-rebound or foul terms"' : c[0] === 'ts' ? ' data-tip="True shooting %"' : '') + '><button type="button" class="thb" data-bk="' + c[0] + '" data-tri="' + tri + '">' + c[1] + '</button></th>'; }).join('') + '</tr>';
    var foot = '<tr><td class="pl">Team</td>' + cols.map(function (c) { var k = c[0]; return '<td>' + (k === 'min' ? Math.round(tot.min) : k === 'fgm' ? tot.fgm + '-' + tot.fga : k === 'tpm' ? tot.tpm + '-' + tot.tpa : k === 'ftm' ? tot.ftm + '-' + tot.fta : k === 'ts' ? (tot.ts == null ? D : tot.ts.toFixed(1)) : k === 'pm' || k === 'gs' || k === 'sp' ? '' : tot[k]) + '</td>'; }).join('') + '</tr>';
    return '<div class="bxw"><table class="bxt"><thead>' + head + '</thead><tbody>' + body + '</tbody><tfoot>' + foot + '</tfoot></table></div>' +
      (dnp.length ? '<p class="note">Did not play: ' + dnp.map(function (x) { return T.plink(x.pid, x.name); }).join(', ') + '.</p>' : '');
  }
  function boxHead(r, tri, rows) {
    var played = rows.filter(function (x) { return x.min > 0; }), s = played.slice().sort(function (a, b) { return b.pts - a.pts; }), tot = teamTot(played);
    if (!s.length) return 'No box score on file.';
    var a = s[0], b = s[1], won = tri === (r.hs > r.as ? r.home : r.away);
    var lead = '<b>' + T.esc(a.name) + '</b> (' + a.pts + ')' + (b ? ' and ' + T.esc(b.name) + ' (' + b.pts + ')' : '') + ' led ' + T.esc(city(tri)) + (won ? '\'s win' : ' in the loss');
    return fit(lead + '; the bench scored ' + tot.bench + '.', lead + '.', '<b>' + T.esc(a.name) + '</b> (' + a.pts + ') led ' + T.esc(city(tri)) + (won ? '\'s win.' : ' in the loss.'));
  }

  /* ---------- shots ---------- */
  function shotsHead(r, za, zh, lg) {
    var K = UI.ZONES, part = function (tri, z) {
      var n = 0, k, best = null, bd = -1, ln = 0; K.forEach(function (x) { n += z[x[0]][1]; ln += lg[x[0]] ? lg[x[0]][1] : 0; });
      if (!n) return null;
      K.forEach(function (x) { var sh = z[x[0]][1] / n, ls = lg[x[0]] && ln ? lg[x[0]][1] / ln : 0, d = sh - ls; if (d > bd) { bd = d; best = { z: x[0], k: x[1], sh: sh, ls: ls, m: z[x[0]][0], a: z[x[0]][1] }; } });
      k = best; return { d: bd, t: function (full) { return (full ? '<b>' + T.esc(city(tri)) + '</b> leaned on ' : T.esc(city(tri)) + ' on ') + ({ rim: 'shots at the rim', paint: 'paint shots', mid: 'mid-range', c3: 'corner 3s', ab3: 'above-break 3s' }[k.z] || k.k.toLowerCase()) + ' (' + Math.round(k.sh * 100) + '% vs ' + Math.round(k.ls * 100) + '%' + (full ? ' league' : '') + ')'; } };
    };
    var a = part(r.away, za), h = part(r.home, zh);
    if (!a || !h) return 'No shot data on file for this game.';
    var big = a.d >= h.d ? a : h, sm = big === a ? h : a;
    return fit(big.t(true) + '; ' + sm.t(false) + '.', big.t(true) + '.');
  }

  /* ---------- forecast pieces (ported from the terminal) ---------- */
  function waterfall(steps) {
    var W = 560, Hh = 236, ml = 14, mr = 14, mt = 24, mb = 40, n = steps.length, run = 0, lv = [];
    steps.forEach(function (st) { if (st.total) { lv.push([0, st.v]); run = st.v; } else { lv.push([run, run + st.v]); run += st.v; } });
    var hi = Math.max.apply(null, [0].concat(lv.map(function (x) { return Math.max(x[0], x[1]); }))), lo = Math.min.apply(null, [0].concat(lv.map(function (x) { return Math.min(x[0], x[1]); })));
    var pad = (hi - lo) * 0.14 || 1; hi += pad; lo -= (lo < 0 ? pad : 0);
    var Y = function (v) { return mt + (1 - (v - lo) / (hi - lo)) * (Hh - mt - mb); }, bw = (W - ml - mr) / n, w = Math.min(60, bw * 0.58);
    var s = '<svg class="wf" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Line build-up">';
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="var(--ln2)" stroke-dasharray="2 3"/>';
    steps.forEach(function (st, i) {
      var cx = ml + bw * (i + 0.5), a = lv[i][0], b = lv[i][1], top = Y(Math.max(a, b)), h = Math.max(1.5, Math.abs(Y(a) - Y(b))), up = b >= a;
      var col = st.total ? 'var(--am)' : up ? 'var(--up)' : 'var(--dn)';
      if (i < n - 1) { var nx = ml + bw * (i + 1.5), yy = Y(b); s += '<line x1="' + (cx + w / 2) + '" x2="' + (nx - w / 2) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="var(--dim)" stroke-dasharray="2 2"/>'; }
      s += '<rect class="b" data-tip="' + T.esc('<b>' + st.label.replace('\n', ' ') + '</b><br>' + st.tip) + '" x="' + (cx - w / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + col + '" fill-opacity="' + (st.total ? 1 : 0.85) + '"/>';
      var ly = (st.total ? b >= 0 : up) ? top - 6 : top + h + 13;
      s += '<text class="vl" x="' + cx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle"' + (st.total ? ' style="fill:var(--am)"' : '') + '>' + T.sg(st.v, st.total ? 1 : 2) + '</text>';
      st.label.split('\n').forEach(function (ln, k) { s += '<text class="lb" x="' + cx.toFixed(1) + '" y="' + (Hh - mb + 18 + k * 12) + '" text-anchor="middle">' + T.esc(ln) + '</text>'; });
    });
    return s + '</svg>';
  }
  function buildSection(r) {
    var g = r.dk, fx = g.fx, asof = r.locked ? etDay(g.made) || T.H.meta.asof : T.H.meta.asof;
    if ((!fx || fx.base == null) && r.locked) {   /* a locked pick made without the player-rating build (e.g. Team Elo only): no build will come */
      return UI.section({ label: 'How the line is built' + wip(), meta: UI.asof(asof, 'pick made '), head: 'Our pick, <b>' + T.vegas.spread(r.home, r.away, r.m) + '</b>, was made without a step-by-step build' + (g.k === 'elo' ? ' (Team Elo only)' : '') + '.', body: UI.empty('No build for this pick', 'This pick came from a simpler model view; see Other model views.') });
    }
    if (!fx || fx.base == null) {
      return UI.section({ label: 'How the line is built' + wip(), meta: UI.asof(T.H.meta.asof, 'ratings as of '), head: 'Early line from today\'s ratings: <b>' + T.vegas.spread(r.home, r.away, r.m) + '</b>; the step-by-step build comes with the pick.', body: UI.empty('Not built yet', 'The pick and its build are made before tip-off.') });
    }
    var steps = [{ label: 'Ratings ×\nminutes', v: fx.base, tip: 'Player ratings times expected minutes, plus home court and rest.', total: 1 }];
    steps.push({ label: 'Team\nform', v: fx.mem || 0, tip: 'How each team has played against its ratings this season.' });
    if (fx.late) steps.push({ label: 'Late\nseason', v: fx.late, tip: 'Late-season adjustment.' });
    steps.push({ label: 'Minutes', v: fx.edit || 0, tip: 'Adjustment to who plays how much.' });
    steps.push({ label: 'Season-\nlong', v: fx.season_blend || 0, tip: 'A pull toward each team\'s season-long strength.' });
    var sum = steps.slice(1).reduce(function (a, s) { return a + s.v; }, fx.base), rest = r.m - sum;
    if (Math.abs(rest) > 0.03) steps.push({ label: 'Other', v: rest, tip: 'Remaining difference to the final line.' });
    steps.push({ label: 'Our\nline', v: r.m, tip: 'Final home margin of the pick.', total: 1 });
    var adj = r.m - fx.base, big = steps.slice(1, -1).reduce(function (b, s) { return !b || Math.abs(s.v) > Math.abs(b.v) ? s : b; }, null);
    var head = 'Ratings alone say <b>' + T.vegas.spread(r.home, r.away, fx.base) + '</b>; the adjustments move it ' + Math.abs(adj).toFixed(1) + ' to <b>' + T.vegas.spread(r.home, r.away, r.m) + '</b>' + (big && Math.abs(big.v) >= 0.1 ? ', mostly ' + big.label.replace('\n', ' ').replace('- ', '-').toLowerCase() : '') + '.';
    return UI.section({ label: 'How the line is built <i>· ' + r.home + ' margin</i>' + wip(), meta: UI.asof(asof, r.locked ? 'pick made ' : 'as of '), head: head, body: waterfall(steps) +
      '<p class="cap"><b>' + r.home + '</b> margin ' + T.sg(fx.base, 2) + ' from ratings' + (fx.mem ? ', ' + T.sg(fx.mem, 2) + ' team form' : '') + ', ' + T.sg(fx.edit || 0, 2) + ' minutes, ' + T.sg(fx.season_blend || 0, 2) + ' season-long = <b>' + T.sg(r.m, 2) + '</b>.' + (r.locked ? ' Made ' + etDT(g.made) + (g.cutoff ? ' on games through ' + T.day(g.cutoff) : '') + (g.age ? ', injury report ' + Math.round(Math.max(g.age[0], g.age[1])) + 'h old at tip' : '') + '.' : '') + '</p>' });
  }
  function movesSection(r) {
    var g = r.dk, mv = (T.H.moves || {})[g.id];
    var bm = g.k === 'fs' ? (g.fx && g.fx.roster_memory_src !== 'lock' && g.f && g.f.v2 ? g.f.v2[1] : null) : g.k === 'v2' && g.f && g.f.v2 ? g.m : null;
    var rr = restCap(r);
    if (!mv || !mv.players || !mv.players.length) return '';   /* no swings computed: say nothing rather than claim nobody is uncertain (the may-rest note goes under the line build) */
    var list = mv.players.map(function (p) { var sw = (p.play[0] - p.sit[0]) * (p.tri === g.home ? 1 : -1); return { p: p, sw: sw }; }).sort(function (a, b) { return Math.abs(b.sw) - Math.abs(a.sw); });
    var mx = Math.max.apply(null, list.map(function (x) { return Math.abs(x.sw); })) || 1, off = bm == null || Math.abs(mv.mu - bm) >= 0.06, b = list[0];
    var head = '<b>' + T.esc(b.p.name) + '</b> is the biggest swing: ' + Math.abs(b.sw).toFixed(1) + ' points between sitting and playing (' + T.pct(b.p.pi) + ' to play).';
    var tbl = UI.table({
      dense: true, rows: list, cols: [
        { k: 'n', l: 'Player', get: function (x) { return x.p.name; }, fmt: function (v, x) { var p = x.p; return UI.face({ id: p.pid, n: p.name, t: p.tri }, 26, { round: true, logo: false }) + ' ' + T.plink(p.pid, p.name) + (p.st && p.st < 5 ? ' <span class="tag">' + STATUS[p.st].slice(0, 1) + '</span>' : ''); } },
        { k: 'pi', l: 'Plays', num: 1, get: function (x) { return x.p.pi; }, fmt: function (v) { return '<span class="mu">' + T.pct(v) + '</span>'; }, tip: 'Chance he plays' },
        { k: 'min', l: 'Min', num: 1, d: 0, get: function (x) { return x.p.min; } },
        { k: 'sit', l: 'Sits', num: 1, get: function (x) { return x.p.sit[0]; }, fmt: function (v, x) { return T.sg(v, 1) + ' <span class="mu">' + T.pct(x.p.sit[1]) + '</span>'; }, tip: r.home + ' margin and win chance if he sits' },
        { k: 'play', l: 'Plays', num: 1, get: function (x) { return x.p.play[0]; }, fmt: function (v, x) { return T.sg(v, 1) + ' <span class="mu">' + T.pct(x.p.play[1]) + '</span>'; }, tip: r.home + ' margin and win chance if he plays' },
        { k: 'sw', l: 'His team', num: 1, fmt: function (v) { return '<span class="' + T.cls(v) + '">' + T.sg(v, 1) + '</span> ' + T.dbar(v, mx, 60); }, tip: 'Change in his own team\'s margin when he plays versus sits' }
      ]
    });
    return UI.section({ label: 'What moves the line' + wip(), meta: UI.asof(T.H.meta.asof), head: head, body: tbl + '<p class="cap">One player forced out or in, his minutes shared out; recomputed, not part of the pick. ' + r.home + ' margin before any change ' + T.sg(mv.mu, 2) + (off ? ' <span class="warn">(not the same as the pick, so read the swing, not the level)</span>' : '') + '.</p>' + rr });
  }
  function hasMoves(r) { var mv = r.dk && (T.H.moves || {})[r.dk.id]; return !!(mv && mv.players && mv.players.length); }
  function restCap(r) { var g = r.dk; return g && g.rr && g.rr.length ? '<p class="cap"><b>May rest</b> (no injury report covers this game yet): ' + g.rr.map(function (x) { return T.esc(x[0]) + ' ' + x[1] + '%'; }).join(' · ') + '</p>' : ''; }
  /* secondary sections fold away, closed by default (round 3): summary styled as a section rule + label */
  function fold(label, sub, inner) { return inner ? '<details class="more"><summary><span class="sxl">' + label + '</span><span class="sm2">' + sub + '</span></summary>' + inner + '</details>' : ''; }
  function linesSection(r) {
    var g = r.dk, L = g.ln; if (!L || !L.lm) return '';
    var PER = ['Q1', 'Q2', 'Q3', 'Q4', '1st half', '2nd half'];
    var t1 = '<table class="grid dense"><thead><tr><th></th><th class="n">' + r.home + ' margin</th><th class="n">Total</th></tr></thead><tbody><tr><td><b>Game</b></td><td class="n">' + T.sg(L.m, 1) + '</td><td class="n">' + T.fx(L.t, 1) + '</td></tr>' +
      L.per.map(function (x, i) { return '<tr><td class="mu">' + PER[i] + '</td><td class="n">' + T.sg(x[0], 1) + '</td><td class="n">' + T.fx(x[1], 1) + '</td></tr>'; }).join('') + '</tbody></table>';
    var n = L.lm[1].length, mid = (n - 1) / 2, rows = '';
    var bar = function (p, c) { return '<span class="pb2"><i style="width:' + (p * 100).toFixed(1) + '%;background:' + c + '"></i></span>'; };
    for (var k = -5; k <= 5; k++) {
      var i = mid + k, pm = L.lm[1][i], pt = L.lt[1][i];
      if (pm == null || pt == null) continue;
      rows += '<tr' + (k === 0 ? ' class="ctr"' : '') + '><td class="n">' + T.sg(L.lm[0] + k, 1) + '</td><td class="n">' + T.pct(pm) + '</td><td>' + bar(pm, HC) + '</td><td class="n">' + T.fx(L.lt[0] + k, 1) + '</td><td class="n">' + T.pct(pt) + '</td><td>' + bar(pt, 'var(--vio)') + '</td></tr>';
    }
    var t2 = '<table class="grid dense"><thead><tr><th class="n">' + r.home + ' margin over</th><th class="n">Chance</th><th></th><th class="n">Total over</th><th class="n">Chance</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>';
    var head = 'In ' + (L.n || 0).toLocaleString('en-US') + ' simulated games ' + T.esc(city(L.p >= 0.5 ? r.home : r.away)) + ' wins ' + T.pct(Math.max(L.p, 1 - L.p)) + ', with a median total of ' + T.fx(L.t, 1) + '.';
    return UI.section({ label: 'Simulated lines' + wip(), meta: UI.asof((L.at || '').slice(0, 10), 'simulated '), head: head, body: '<div class="g2"><div class="tw">' + t1 + '</div><div class="tw">' + t2 + '</div></div><p class="cap">The model\'s own simulation; no outside prices.</p>' });
  }
  function propsSection(r) {
    var g = r.dk, L = g.ln; if (!L || !L.pl || !L.pl.length) return '';
    var rows = L.pl.map(function (x) { return { pid: x[0], name: x[1], tri: x[2] === 0 ? r.home : r.away, min: x[3], pts: x[4], reb: x[5], ast: x[6], tpm: x[7], pra: x[8] }; });
    var top = rows.slice().sort(function (a, b) { return (b.pts ? b.pts[0] : 0) - (a.pts ? a.pts[0] : 0); })[0];
    var cell = function (k) { return { k: k, l: k === 'tpm' ? '3PM' : k.toUpperCase(), num: 1, get: function (x) { return x[k] ? x[k][0] : null; }, fmt: function (v, x) { var c = x[k]; return c ? '<span data-tip="Median ' + c[0] + '; chance of more than ' + c[1] + ' if he plays: ' + T.pct(c[2]) + '">' + c[0] + '</span>' : D; } }; };
    var tbl = UI.table({ dense: true, rows: rows, sort: 'min', href: function (x) { return T.P[x.pid] ? T.phref(x.pid) : null; }, cols: [
      { k: 'name', l: 'Player', st: 1, fmt: function (v, x) { return UI.face({ id: x.pid, n: v, t: x.tri }, 26, { round: true, logo: false }) + ' ' + T.plink(x.pid, v); } },
      { k: 'min', l: 'Min', num: 1, d: 0 }, cell('pts'), cell('reb'), cell('ast'), cell('tpm'), cell('pra')
    ] });
    return UI.section({ label: 'Player projections' + wip(), meta: UI.asof((L.pat || L.at || '').slice(0, 10), 'simulated '), head: top && top.pts ? '<b>' + T.esc(top.name) + '</b> projects highest: a median of ' + top.pts[0] + ' points in ' + Math.round(top.min) + ' minutes.' : 'Median projections for players expected to play 15+ minutes.', body: tbl + '<p class="cap">Medians from the game simulation if he plays (15+ expected minutes); hover for the chance of beating the half-point mark.</p>' });
  }
  function variantsSection(r) {
    var g = r.dk, f = g && g.f; if (!f) return '';
    var NAMES = { elo: ['Team Elo', 'Team Elo rating with home court'], prior: ['Preseason', 'Preseason team expectations only'], v2: ['Player ratings', 'Player ratings times expected minutes'], pg: ['Per-game model', 'An earlier per-game version of the model'], fs: ['Our line', 'The published line: player ratings plus team form and adjustments'] };
    var rows = Object.keys(f).filter(function (k) { return f[k] && f[k].length === 2; }).map(function (k) { return { k: k, name: (NAMES[k] || [k])[0], tip: (NAMES[k] || [k, k])[1], p: f[k][0], m: f[k][1], used: k === g.k }; });
    if (!rows.length) return '';
    var favs = rows.map(function (x) { return x.p >= 0.5 ? r.home : r.away; }), same = favs.every(function (t) { return t === favs[0]; });
    var ps = rows.map(function (x) { return favs[0] === r.home ? x.p : 1 - x.p; }), lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    var head = rows.length === 1 ? 'Only ' + T.esc(rows[0].name) + ' was computed for this pick: <b>' + T.esc(city(favs[0])) + '</b> at ' + T.pct(hi) + '.' : same ? 'All ' + words(rows.length) + ' model views favoured <b>' + T.esc(city(favs[0])) + '</b>, from ' + T.pct(lo) + ' to ' + T.pct(hi) + '.' : fit('The model views split: ' + UI.list(rows.map(function (x) { return x.name + ' ' + (x.p >= 0.5 ? r.home : r.away); })) + '.', (function () { var nh = favs.filter(function (t) { return t === r.home; }).length, na = favs.length - nh; return 'The model views split: ' + Math.max(nh, na) + ' favour <b>' + T.esc(city(nh >= na ? r.home : r.away)) + '</b>, ' + Math.min(nh, na) + ' ' + T.esc(city(nh >= na ? r.away : r.home)) + '.'; })());
    var tbl = UI.table({ dense: true, rows: rows, cols: [
      { k: 'name', l: 'Variant', fmt: function (v, x) { return '<span data-tip="' + T.esc(x.tip) + '">' + T.esc(v) + '</span>' + (x.used ? ' <span class="tag am">published</span>' : ''); } },
      { k: 'p', l: r.home + ' win', num: 1, fmt: function (v) { return T.pct(v, 1); } },
      { k: 'bar', l: '', nosort: 1, get: function (x) { return x.p; }, fmt: function (v) { return '<span class="pb2" style="width:120px"><i style="width:' + ((1 - v) * 100).toFixed(1) + '%;background:' + AC + '"></i><i style="width:' + (v * 100).toFixed(1) + '%;background:' + HC + '"></i></span>'; } },
      { k: 'm', l: 'Line', num: 1, fmt: function (v) { return line(v, r.home, r.away); } }
    ] });
    return UI.section({ label: 'Other model views' + wip(), meta: UI.asof(etDay(g.made) || T.H.meta.asof, r.locked ? 'pick made ' : 'as of '), head: head, body: '<div class="mvw">' + tbl + '</div><p class="cap">Simpler versions of the model, computed for every pick; the one marked published is our line.</p>' });
  }
  /* team rating trend from stats/daily.js (D1: gap-free, opening night to the as-of date; last point = the header value) */
  function trendSection(r) {
    return {
      html: UI.section({ label: 'Team rating trend <i>· net per 100</i>', meta: '<span class="trm"></span>', head: '<span class="trh">Loading the daily ratings…</span>', body: '<div class="trend">' + UI.skel(220) + '</div>' }),
      mount: function (root) {
        var alive = true;
        (T.daily ? T.daily() : Promise.resolve(null)).catch(function () { return null; }).then(function (DY) {
          var c = root.querySelector('.trend'); if (!alive || !c) return;
          var cum = function (a) { var v = 0; return T.unpack(a).map(function (x) { v += x; return v / 100; }); };
          var d0 = DY && DY.meta && DY.meta.d0, n0 = d0 ? dayNum(d0) : 0;
          var ser = function (tri, col) { var t = DY && DY.teams && DY.teams[tri]; if (!t) return null; var o = cum(t.o), d = cum(t.d), x = [], y = []; o.forEach(function (v, i) { x.push(n0 + i); y.push(+(v + d[i]).toFixed(2)); }); return { name: tri, x: x, y: y, color: col, w: 1.9 }; };
          var la = ser(r.away, AC), lh = ser(r.home, HC);
          if (!la || !lh) { c.innerHTML = UI.empty('No daily ratings', 'stats/daily.js is not in this build.'); root.querySelector('.trh').textContent = 'Team ratings over the season.'; return; }
          var va = la.y[la.y.length - 1], vh = lh.y[lh.y.length - 1], hi = vh >= va ? r.home : r.away;
          root.querySelector('.trh').innerHTML = '<b>' + T.esc(city(hi)) + '</b> rates ' + Math.abs(vh - va).toFixed(1) + ' per 100 better today (' + T.sg(Math.max(va, vh), 1) + ' to ' + T.sg(Math.min(va, vh), 1) + ').';
          root.querySelector('.trm').innerHTML = UI.asof(DY.meta.asof);
          UI.line(c, { series: [la, lh], h: 230, zero: true, xfmt: function (x) { return T.day(T.dayN(Math.round(x))); }, xticks: T.dayTicks, yfmt: function (v) { return T.sg(v, 1); } });
        });
        return function () { alive = false; };
      }
    };
  }
  function playersSection(tri) {
    var t = T.TM[tri]; if (!t) return '';
    var rs = t.roster.filter(function (x) { return x[1] > 0.02; }).slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 9);
    var outs = Object.keys(t.inj || {}).filter(function (k) { return /out/i.test(t.inj[k][0]); }).map(function (k) { return T.pname(k); });
    var rows = rs.map(function (x) { var p = T.P[x[0]], inj = t.inj && t.inj[x[0]]; return { pid: x[0], name: x[8] || T.pname(x[0]), min: x[1] * 48, plays: x[3], st: inj ? inj[0] : (x[5] && x[5] < 5 ? STATUS[x[5]] : ''), net: p ? T.net(p) : null, has: !!p }; });
    var tbl = UI.table({ dense: true, rows: rows, href: function (x) { return x.has ? T.phref(x.pid) : null; }, cols: [
      { k: 'name', l: 'Player', fmt: function (v, x) { return UI.face({ id: x.pid, n: v, t: tri }, 26, { round: true, logo: false }) + ' ' + T.plink(x.pid, v) + (x.st ? ' <span class="tag ' + (/out/i.test(x.st) ? 'dn' : '') + '">' + T.esc(x.st) + '</span>' : ''); } },
      { k: 'min', l: 'Min', num: 1, d: 0, tip: 'Expected minutes at the next game' },
      { k: 'plays', l: 'Plays', num: 1, fmt: function (v) { return '<span class="mu">' + T.pct(v) + '</span>'; } },
      { k: 'net', l: 'Rating', num: 1, fmt: function (v) { return v == null ? D : '<span class="' + T.cls(v, 0.05) + '">' + T.sg(v, 1) + '</span> ' + T.dbar(v, 4, 50); }, tip: 'Net rating: points per 100 possessions vs average' }
    ] });
    return UI.section({ label: UI.logo(tri, 18) + ' ' + tri + ' <i>· key players</i>', meta: UI.asof(t.asof || T.H.meta.asof), head: outs.length ? T.esc(city(tri)) + ' lists ' + words(outs.length) + ' out: ' + T.esc(outs.length > 3 ? outs.slice(0, 3).map(short).join(', ') + ' and more' : UI.list(outs.map(short))) + '.' : T.esc(city(tri)) + ' has nobody listed out.', body: '<div class="kpl">' + tbl + '</div>' });
  }

  /* ---------- matchup (season to date, stats/) ---------- */
  function matchup(r, L) {
    var A = L && L.teams && L.teams[r.away], Hm = L && L.teams && L.teams[r.home];
    if (!A || !Hm) return { html: UI.section({ label: 'Matchup', head: 'Season numbers are not on file for these teams.', body: UI.empty('No season data', '') }) };
    var TA = T.TM[r.away] || {}, TH = T.TM[r.home] || {}, thru = L.meta.through;
    var sg1 = function (v) { return T.sg(v, 1); }, f1 = function (v) { return T.fx(v, 1); };
    /* [label, away value, home value, away rank, home rank, fmt, neutral (no better side), tip] — rank 1 = best */
    var groups = [
      ['Model rating · per 100', [
        ['Net rating', TA.r ? TA.r[0] : null, TH.r ? TH.r[0] : null, TA.rank, TH.rank, sg1, 0, 'Our rating: points per 100 possessions better than an average team, with today\'s roster'],
        ['Offense', TA.r ? TA.r[1] : null, TH.r ? TH.r[1] : null, TA.orank, TH.orank, sg1],
        ['Defense', TA.r ? TA.r[2] : null, TH.r ? TH.r[2] : null, TA.drank, TH.drank, sg1]]],
      ['Results so far', [
        ['Net rtg', A.adv.net, Hm.adv.net, A.rank.net, Hm.rank.net, sg1, 0, 'Points scored minus allowed per 100 possessions'],
        ['Off rtg', A.adv.ortg, Hm.adv.ortg, A.rank.ortg, Hm.rank.ortg, f1],
        ['Def rtg', A.adv.drtg, Hm.adv.drtg, A.rank.drtg, Hm.rank.drtg, f1, 0, 'Points allowed per 100 (lower is better)'],
        ['Pace', A.adv.pace, Hm.adv.pace, A.rank.pace, Hm.rank.pace, f1, 1, 'Possessions per 48 minutes (ranked fast to slow, not good or bad)']]],
      ['Four factors · offense', [
        ['eFG%', A.adv.efg, Hm.adv.efg, A.rank.efg, Hm.rank.efg, f1],
        ['Turnover %', A.adv.tov_pct, Hm.adv.tov_pct, A.rank.tov_pct, Hm.rank.tov_pct, f1, 0, 'Lower is better'],
        ['Off. rebound %', A.adv.orb_pct, Hm.adv.orb_pct, A.rank.orb_pct, Hm.rank.orb_pct, f1],
        ['FT rate', A.adv.ftr, Hm.adv.ftr, A.rank.ftr, Hm.rank.ftr, f1]]],
      ['Four factors · defense', [
        ['Opp eFG%', A.adv.oefg, Hm.adv.oefg, A.rank.oefg, Hm.rank.oefg, f1, 0, 'Lower is better'],
        ['Forced TO %', A.adv.otov_pct, Hm.adv.otov_pct, A.rank.otov_pct, Hm.rank.otov_pct, f1],
        ['Opp off. reb %', A.adv.oorb_pct, Hm.adv.oorb_pct, A.rank.oorb_pct, Hm.rank.oorb_pct, f1, 0, 'Lower is better']]],
      ['Shooting', [
        ['3P%', A.adv.fg3, Hm.adv.fg3, A.rank.fg3, Hm.rank.fg3, f1],
        ['3PA rate', A.adv.tpar, Hm.adv.tpar, A.rank.tpar, Hm.rank.tpar, f1, 1, 'Share of shots from three (style, not good or bad)']]]
    ];
    var tb = '<div class="mx"><div class="hdr a">' + UI.team(r.away, { px: 26, name: false }) + '</div><div></div><div></div><div></div><div class="hdr">' + UI.team(r.home, { px: 26, name: false }) + '</div>';
    groups.forEach(function (g) {
      tb += '<div class="gl">' + g[0] + '</div>';
      g[1].forEach(function (x) {
        var ra = x[3], rh = x[4], neu = x[6], aw = !neu && ra != null && rh != null && ra < rh, hw = !neu && ra != null && rh != null && rh < ra;
        var len = function (rk) { return rk == null ? 0 : (31 - rk) / 30 * 100; };
        var bar = function (rk, w, c) { return '<i class="' + (w ? 'w' : '') + '" style="width:' + Math.max(3, len(rk)).toFixed(1) + '%;background:' + (neu ? 'var(--mu)' : c) + '"></i>'; };
        tb += '<div class="vl' + (aw ? ' w' : '') + '">' + (x[1] == null ? D : x[5](x[1])) + (ra != null ? T.rk(ra, neu ? null : 30) : '') + '</div>' +
          '<div class="ba' + (neu ? ' nt' : '') + '">' + bar(ra, aw, AC) + '</div><div class="lbl"' + (x[7] ? ' data-tip="' + T.esc(x[7]) + '"' : '') + '>' + x[0] + '</div><div class="bh' + (neu ? ' nt' : '') + '">' + bar(rh, hw, HC) + '</div>' +
          '<div class="vr' + (hw ? ' w' : '') + '">' + (x[2] == null ? D : x[5](x[2])) + (rh != null ? T.rk(rh, neu ? null : 30) : '') + '</div>';
      });
    });
    tb += '</div>';
    var e1 = Hm.rank.drtg - A.rank.ortg, e2 = A.rank.drtg - Hm.rank.ortg, mh;
    var edge = function (o, ot, d, dt) { return '<b>' + T.esc(city(o)) + '</b>\'s offense (' + ord(ot) + ') meets ' + T.esc(city(d)) + '\'s defense (' + ord(dt) + '): the sharpest edge here.'; };
    mh = Math.abs(e1) >= Math.abs(e2) ? edge(r.away, A.rank.ortg, r.home, Hm.rank.drtg) : edge(r.home, Hm.rank.ortg, r.away, A.rank.drtg);
    var html = vsSeason(r, L) + UI.section({ label: 'Season profile <i>· ranks of 30</i>', meta: UI.asof(thru, 'thru '), head: mh, body: tb + '<p class="note">Bar length = league rank (longer is better); the better side is solid. Model rating as of ' + T.esc(T.day(T.H.meta.asof)) + '; the rest from box scores. Pace and 3PA rate are style, not good or bad.</p>' });

    /* form + meetings */
    var fa = T.form(r.away, 10), fh = T.form(r.home, 10);
    var meet = Object.keys(L.games).filter(function (k) { var g = L.games[k]; return (g[1] === r.home && g[2] === r.away) || (g[1] === r.away && g[2] === r.home); }).sort(function (a, b) { return L.games[a][0] < L.games[b][0] ? -1 : 1; });
    var prior = meet.filter(function (k) { return k !== r.gid && L.games[k][0] <= r.date; });
    var wins = function (tri) { return prior.filter(function (k) { var g = L.games[k]; return (g[1] === tri) === (g[3] > g[4]); }).length; };
    var f0 = '<b>' + T.esc(city(r.away)) + '</b> is ' + fa.w + '–' + fa.l + ' in its last ' + fa.games.length + ', ' + T.esc(city(r.home)) + ' ' + fh.w + '–' + fh.l, wa = wins(r.away), wh = wins(r.home);
    var fhd = fit(f0 + '; ' + (prior.length ? (wa === wh ? 'season series ' + wa + '–' + wh : (wa > wh ? r.away : r.home) + ' leads the series ' + Math.max(wa, wh) + '–' + Math.min(wa, wh)) : 'first meeting this season') + '.', f0 + '.');
    var mrows = meet.map(function (k) { var g = L.games[k], hw = g[3] > g[4]; return '<tr data-href="#/game/' + k + '"' + (k === r.gid ? ' class="hi"' : '') + '><td class="mu mono">' + T.esc(T.day(g[0])) + '</td><td>' + T.glink(k, T.logo(g[2]) + ' ' + (hw ? '' : '<b>') + g[2] + ' ' + g[4] + (hw ? '' : '</b>') + ' <span class="dim">@</span> ' + T.logo(g[1]) + ' ' + (hw ? '<b>' : '') + g[1] + ' ' + g[3] + (hw ? '</b>' : '')) + '</td><td class="n mu">' + (hw ? g[1] : g[2]) + ' by ' + Math.abs(g[3] - g[4]) + (k === r.gid ? ' · this game' : '') + '</td></tr>'; }).join('');
    var fbody = '<div class="frm">' + [[r.away, fa], [r.home, fh]].map(function (x) { return '<span>' + T.tlink(x[0]) + '</span>' + UI.form(x[1].games, { tri: x[0] }) + '<span class="mu">' + x[1].w + '–' + x[1].l + '</span>'; }).join('') + '</div>' +
      '<div class="mtg"><div class="dlab">Meetings this season</div>' + (meet.length ? '<div class="tw"><table class="grid dense"><tbody>' + mrows + '</tbody></table></div>' : '<p class="note">None yet.</p>') + '</div>';
    html += '<div class="g2">' + UI.section({ label: 'Form <i>· last 10</i>', meta: UI.asof(T.H.meta.wl_thru, 'finals thru '), head: fhd, body: fbody });

    /* shot diets: each offense against the other's defense */
    var lgz = L.lg.zone, share = function (z, k) { var n = 0; UI.ZONES.forEach(function (x) { n += z[x[0]][1]; }); return n ? z[k][1] / n : 0; };
    var rimA = share(A.zone, 'rim'), rimAllowH = share(Hm.ozone, 'rim'), rimH = share(Hm.zone, 'rim'), rimAllowA = share(A.ozone, 'rim');
    var dh = fit('<b>' + T.esc(city(r.away)) + '</b> takes ' + Math.round(rimA * 100) + '% of its shots at the rim; ' + T.esc(city(r.home)) + ' allows ' + Math.round(rimAllowH * 100) + '% there.');
    var dbody = '<div class="dlab">' + T.logo(r.away) + r.away + ' offense</div>' + UI.diet({ zone: A.zone, lg: lgz, table: false }) + '<div class="dlab">' + T.logo(r.home) + r.home + ' defense allows</div>' + UI.diet({ zone: Hm.ozone, lg: lgz, table: false }) +
      '<div class="dlab">' + T.logo(r.home) + r.home + ' offense</div>' + UI.diet({ zone: Hm.zone, lg: lgz, table: false }) + '<div class="dlab">' + T.logo(r.away) + r.away + ' defense allows</div>' + UI.diet({ zone: A.ozone, lg: lgz, table: false });
    html += UI.section({ label: 'Shot diets <i>· offense vs defense</i>', meta: UI.asof(thru, 'thru '), head: dh, body: dbody }) + '</div>';
    return { html: html };
  }

  /* ---------- this game vs season (finals, Matchup tab; round 3): each team's game minus its season-to-date norm ---------- */
  function vsSeason(r, L) {
    if (!r.final || !r.G || !r.G.box) return '';
    var one = function (tri) {
      var t = L.teams[tri], lg = logRow(L, tri, r.gid); if (!t || !t.adv || !lg) return null;
      var x = teamTot(boxRows(r.G, tri).filter(function (b) { return b.min > 0; })), a = t.adv; if (!x.fga) return null;
      var tov = 100 * x.tov / (x.fga + 0.44 * x.fta + x.tov);
      return { tri: tri, pace: lg[8], space: a.pace, rows: [
        { label: 'Off rtg', g: lg[6], s: a.ortg, tip: 'Points per 100 possessions' },
        { label: 'eFG%', g: x.efg, s: a.efg },
        { label: '3P%', g: x.tpa ? 100 * x.tpm / x.tpa : null, s: a.fg3, tip: x.tpm + '-' + x.tpa + ' from three' },
        { label: 'Fewer TOV', short: 'TOV', g: tov, s: a.tov_pct, inv: 1 },
        { label: 'FT rate', g: 100 * x.fta / x.fga, s: a.ftr, tip: 'Free-throw attempts per 100 field-goal attempts' },
        { label: '3PA rate', g: 100 * x.tpa / x.fga, s: a.tpar, style: 1, tip: 'Share of shots from three: style, not good or bad' }
      ] };
    };
    var A = one(r.away), Hm = one(r.home); if (!A || !Hm) return '';
    var mx = 0; [A, Hm].forEach(function (z) { z.rows.forEach(function (x) { if (x.g != null) mx = Math.max(mx, Math.abs(x.g - x.s)); }); });
    var chart = function (z) {
      var nt = [];   // columns drawn neutral: style (3PA rate) or no real change
      var bars = UI.devbars({ h: 120, max: Math.max(2, mx), rows: z.rows.map(function (x) {
        var d = x.g == null ? null : x.g - x.s, v = d == null ? null : x.inv ? -d : d, zero = v != null && Math.abs(v) < 0.05;
        nt.push(!!(x.style || zero)); if (zero) v = 0;
        /* TOV% is drawn inverted (fewer turnovers = up), so its label is turnovers saved per 100 plays, signed the way the bar points */
        var tip = x.label + ': ' + (x.g == null ? D : x.g.toFixed(1)) + ' this game, ' + x.s.toFixed(1) + ' season';
        if (x.inv) tip = 'TOV%: ' + (x.g == null ? D : x.g.toFixed(1)) + ' turnovers per 100 plays this game, ' + x.s.toFixed(1) + ' season' + (zero || d == null ? '' : ' · ' + Math.abs(d).toFixed(1) + (d < 0 ? ' fewer' : ' more') + ' than usual');
        else if (x.tip) tip += ' · ' + x.tip;
        return { label: x.label, short: x.short, v: v, txt: v == null ? D : zero ? '0.0' : T.sg(v, 1), tip: tip };
      }) }), i = -1;
      bars = bars.replace(/<(div|a) class="c"/g, function (m, tg) { i++; return nt[i] ? '<' + tg + ' class="c nt"' : m; });
      return '<div><div class="dlab"><a style="color:inherit;font:inherit;display:inline-flex;align-items:center;gap:6px" href="#/team/' + z.tri + '">' + T.logo(z.tri) + T.esc(full(z.tri)) + '</a> <span style="font-weight:400;letter-spacing:0;text-transform:none">· pace ' + z.pace.toFixed(1) + ' (season ' + z.space.toFixed(1) + ')</span></div>' + bars + '</div>';
    };
    var ea = A.rows[1].g - A.rows[1].s, eh = Hm.rows[1].g - Hm.rows[1].s, big = Math.abs(ea) >= Math.abs(eh) ? [A, ea, Hm, eh] : [Hm, eh, A, ea];
    var dir = function (v) { return Math.abs(v) < 0.05 ? 'right at' : Math.abs(v).toFixed(1) + (v >= 0 ? ' above' : ' below'); };
    var head = fit('<b>' + T.esc(city(big[0].tri)) + '</b> shot ' + dir(big[1]) + ' its eFG% norm; ' + T.esc(city(big[2].tri)) + ' ' + dir(big[3]) + (Math.abs(big[3]) < 0.05 ? ' its own.' : '.'), '<b>' + T.esc(city(big[0].tri)) + '</b> shot ' + dir(big[1]) + ' its usual eFG%.');
    return UI.section({ cls: 'tvs', label: 'This game vs season <i>· points off each team\'s norm</i>', meta: UI.asof(L.meta.through, 'season thru '), head: head, body: '<div class="g2">' + chart(A) + chart(Hm) + '</div><p class="note">Each bar is this game minus the team\'s season to date (this game included). Up = better than usual; the turnover bar counts turnovers saved per 100 plays. Grey: 3PA rate (style, not good or bad) and no change.</p>' });
  }

  /* ---------- tabs ---------- */
  function tabOverview(r, L, fmode) {
    var G = r.G, out = { html: '', mount: [] };
    if (!G) { out.html = UI.section({ label: 'Box score', meta: UI.asof(r.date), head: 'Final: ' + T.esc(city(r.away)) + ' ' + r.as + ', ' + T.esc(city(r.home)) + ' ' + r.hs + '.', body: UI.empty('Box score pending', 'The final score is in. The box score, game flow and shot chart arrive with the next stats refresh.' + (r.dk && r.locked ? ' Our pick before tip-off is shown above as made.' : '')) }); return out; }
    var end = G.flow && G.flow.length ? G.flow[G.flow.length - 1][0] : 2880;
    if (G.flow && G.flow.length > 1) {
      var st = flowStats(G.flow, end);
      var fs = '<div class="fstats"><span>Lead changes <b>' + st.ch + '</b></span><span>Ties <b>' + st.ties + '</b></span><span>' + r.home + ' largest lead <b>' + st.hmax + '</b>' + (st.hmax ? ' ' + perOf(st.hmaxT).p + ' ' + perOf(st.hmaxT).clock : '') + '</span><span>' + r.away + ' largest lead <b>' + st.amax + '</b>' + (st.amax ? ' ' + perOf(st.amaxT).p + ' ' + perOf(st.amaxT).clock : '') + '</span><span>Time ahead <b>' + r.home + ' ' + mmss(st.ht) + '</b> · <b>' + r.away + ' ' + mmss(st.at) + '</b></span></div>';
      var m0 = r.m != null && !isNaN(r.m) ? r.m : null, wp = fmode === 'wp' && m0 != null;
      var fh = wp ? wpHead(r, G.flow, m0, end) : flowHead(r, st, end);
      var fr = (m0 != null ? UI.seg('fmode', wp ? 'wp' : 'm', [['m', 'Margin'], ['wp', 'Win chance']]) + ' ' : '') + UI.legend(wp ? [[r.home + ' favoured', HC], [r.away + ' favoured', AC]] : [[r.home + ' ahead', HC], [r.away + ' ahead', AC]]);
      out.html += UI.section({ label: 'Game flow <i>· ' + (wp ? r.home + ' win chance' : r.home + ' margin') + '</i>', meta: UI.asof(r.date, 'play-by-play '), head: fh, right: fr, body: '<div class="flw"></div>' + fs + (wp ? '<p class="cap">From the score, the time left and our pre-game line (' + T.esc(T.vegas.spread(r.home, r.away, m0)) + '), with a ' + T.vegas.sd().toFixed(1) + '-point spread of outcomes over a full game. Not graded.</p>' : '') });
      out.mount.push(function (root) { var el = root.querySelector('.flw'); if (!el) return null; var stop = UI.mount(el, function (w) { return flowChart(G.flow, r, w, wp ? 'wp' : 'm', m0, fh); }); wireFlow(el, G.flow, r); return stop; });
    }
    var ra = boxRows(G, r.away).filter(function (x) { return x.min > 0; }), rh = boxRows(G, r.home).filter(function (x) { return x.min > 0; }), A = teamTot(ra), Hm = teamTot(rh);
    var za = zoneOf((G.sh || []).filter(function (s) { return s[5] === 'A'; })), zh = zoneOf((G.sh || []).filter(function (s) { return s[5] === 'H'; }));
    out.html += '<div class="ov2">' + UI.section({ label: 'Team stats', meta: UI.asof(r.date, 'box '), head: statsHead(r, A, Hm), body: vsBars(r, teamStatRows(r, A, Hm, za, zh, L)) }) +
      UI.section({ label: 'Top performers <i>· by game score</i>', meta: UI.asof(r.date, 'box '), head: topHead(r, ra, rh), body: '<div class="pf2">' + '<div>' + performers(r, r.away, ra) + '</div><div>' + performers(r, r.home, rh) + '</div></div>' }) + '</div>';
    var sm = simSection(r, r.S); if (sm.html) { out.html += sm.html; out.mount.push(sm.mount); }
    return out;
  }
  function topHead(r, ra, rh) {
    var all = ra.concat(rh).sort(function (a, b) { return b.gs - a.gs; }), b = all[0]; if (!b) return '';
    var parts = [b.pts + ' points']; if (b.reb >= 8) parts.push(b.reb + ' rebounds'); if (b.ast >= 6) parts.push(b.ast + ' assists'); if (b.stl >= 3) parts.push(b.stl + ' steals'); if (b.blk >= 3) parts.push(b.blk + ' blocks');
    var bn = '<b>' + T.esc(b.name) + '</b> had the best game: ';
    return fit(bn + UI.list(parts) + ' on ' + b.fgm + '-of-' + b.fga + ' shooting.', bn + UI.list(parts) + '.', bn + parts.slice(0, 2).join(' and ') + '.', bn + parts[0] + '.');
  }
  function tabBox(r) {
    var html = '';
    [r.away, r.home].forEach(function (tri) {
      var rows = boxRows(r.G, tri), sc = tri === r.home ? r.hs : r.as, won = sc > (tri === r.home ? r.as : r.hs);
      var top = '<div class="bxh">' + UI.crest(tri, 44) + '<div><h3 class="bxn"><a class="nm" href="#/team/' + tri + '">' + T.esc(full(tri)) + '</a></h3><div class="rs">' + (tri === r.home ? 'home' : 'away') + ' · ' + (won ? 'won' : 'lost') + ' ' + sc + '–' + (tri === r.home ? r.as : r.hs) + ' · ' + (recAfter(T.statsNow(), tri, r.gid) || recNow(tri)) + '</div></div></div>';   /* round 3: the big score lives in the hero only */
      html += '<div class="bxs" data-bxs="' + tri + '">' + UI.section({ label: 'Box score <i>· ' + (tri === r.home ? 'home' : 'away') + '</i>', meta: UI.asof(r.date, 'box '), head: boxHead(r, tri, rows), right: r.S ? UI.seg('bxe', BXE ? 'e' : 'a', [['a', 'Actual'], ['e', 'Expected']], 'Box score columns') : '', body: '<div class="bx" style="--tc:' + T.color(tri) + '">' + top + '<div class="bxb">' + boxTable(r, tri, rows) + '</div></div>' }) + '</div>';
    });
    return { html: html + '<p class="note">Underlined = the team\'s best in points, rebounds, assists and game score. Click a column to sort; click Player for starters and bench.</p>' +
      (r.S ? '<p class="note simn"' + (BXE ? '' : ' hidden') + '>Expected: the small number under minutes, points, rebounds, assists and threes is the average from the ' + T.esc(simLabel(r.S)) + ' (over the runs in which he played). Pts pct = share of runs in which he scored that many or fewer. A dash = not in the simulation.</p>' : ''), box: true };
  }
  function tabShots(r, L, mode, pick) {
    var G = r.G, sh = (G && G.sh) || [], lg = L.lg.zone;
    if (!sh.length) return { html: UI.section({ label: 'Shot chart', meta: UI.asof(r.date), head: 'No shot data on file for this game.', body: UI.empty('No shots', '') }) };
    var side = function (s) { return s[5] === 'H' ? r.home : r.away; }, za = zoneOf(sh.filter(function (s) { return s[5] === 'A'; })), zh = zoneOf(sh.filter(function (s) { return s[5] === 'H'; }));
    var names = {}; [r.away, r.home].forEach(function (tri) { boxRows(G, tri).forEach(function (x) { names[x.pid] = x.name; }); });
    var cards = [r.away, r.home].map(function (tri) {
      var all = sh.filter(function (s) { return side(s) === tri; }), pid = pick[tri], list = pid ? all.filter(function (s) { return String(s[4]) === String(pid); }) : all;
      var m = list.filter(function (s) { return s[2]; }).length, t3 = list.filter(function (s) { return s[3] >= 3; }), m3 = t3.filter(function (s) { return s[2]; }).length;
      var who = {}; all.forEach(function (s) { who[s[4]] = (who[s[4]] || 0) + 1; });
      var opts = '<option value="">All players</option>' + Object.keys(who).sort(function (a, b) { return who[b] - who[a]; }).map(function (id) { return '<option value="' + id + '"' + (String(pid) === id ? ' selected' : '') + '>' + T.esc(names[id] || T.pname(id)) + ' (' + who[id] + ')</option>'; }).join('');
      var z = zoneOf(list);
      return UI.card({ body: '<div class="cth"><span class="t">' + T.tlink(tri) + '</span><span class="s">' + m + '-' + list.length + ' FG · ' + m3 + '-' + t3.length + ' 3P</span><select data-tri="' + tri + '" aria-label="Filter ' + tri + ' shots by player">' + opts + '</select></div>' + UI.court({ shots: list, mode: mode, lg: lg, r: 18, k: 3 }) + UI.courtLegend(mode, list.length) + '<div class="dietw">' + UI.diet({ zone: z, lg: lg, table: false }) + '<details class="zt"><summary>Zone table <span style="font-weight:400;letter-spacing:0;text-transform:none">· colour = FG% vs league in that zone</span></summary>' + UI.diet({ zone: z, lg: lg }) + '</details></div>' });
    });
    return { html: UI.section({ label: 'Shot chart', meta: UI.asof(r.date, 'play-by-play '), head: shotsHead(r, za, zh, lg), right: UI.seg('gmode', mode, [['dots', 'Shots'], ['hex', 'Hex']]), body: '<div class="g2">' + cards.join('') + '</div>' }) };
  }
  function tabForecast(r) {
    var g = r.dk, out = { html: '', mount: [] };
    if (!g) { out.html = UI.section({ label: 'Forecast', head: 'No model forecast on file for this game.', body: UI.empty('No forecast', 'Picks made before tip-off exist from 18 Nov 2026 on.') }); return out; }
    var fx = g.fx || {}, hf = r.p >= 0.5, fav = hf ? r.home : r.away;
    var nums = UI.inums([
      { v: Math.round(Math.max(r.p, 1 - r.p) * 100) + '%', pre: fav, tone: 'am', tip: 'Model win chance' },
      { v: T.esc(line(r.m, r.home, r.away)), l: T.vegas.on() ? 'spread' : 'line' },
      T.vegas.on() ? { v: fav + ' ' + T.vegas.american(Math.max(r.p, 1 - r.p)), l: 'moneyline' } : null,
      fx.tot != null ? { v: T.vegas.on() ? T.vegas.total(fx.tot) : fx.tot.toFixed(1), l: T.vegas.on() ? '' : 'total' } : null
    ], { size: 'lg' });
    out.html += UI.section({ label: 'Our pick before tip-off' + wip(), meta: UI.asof(etDay(g.made) || T.H.meta.asof, r.locked ? 'pick made ' : 'as of '), right: T.vegas.on() ? T.vegas.tag() : '', head: fit('Before tip-off the model had <b>' + T.esc(city(fav)) + '</b> at ' + T.pct(Math.max(r.p, 1 - r.p)) + ', ' + T.esc(line(r.m, r.home, r.away)) + '.', 'Before tip-off the model had <b>' + T.esc(city(fav)) + '</b> at ' + T.pct(Math.max(r.p, 1 - r.p)) + '.'), body: nums + '<p class="cap">' + (r.locked ? 'Made ' + T.esc(etDT(g.made)) + '. ' : '') + 'Shown as made, not graded.</p>' });
    var vs = variantsSection(r), pair = vs || movesSection(r);
    out.html += pair ? '<div class="g2">' + buildSection(r) + pair + '</div>' : buildSection(r);
    if (vs && hasMoves(r)) out.html += movesSection(r);
    if (!hasMoves(r)) out.html += restCap(r);
    var ln = linesSection(r), pp = propsSection(r);
    out.html += fold('Simulations' + wip(), [ln ? 'simulated lines' : '', pp ? 'player projections' : ''].filter(Boolean).join(' · '), ln + pp);
    return out;
  }
  function tabPreview(r) {
    var out = { html: '', mount: [] };
    if (!r.dk) {
      out.html = UI.section({ label: 'Preview' + wip(), meta: UI.asof(T.H.meta.asof, 'ratings as of '), head: r.sim ? 'The season simulation has <b>' + T.esc(city(r.p >= 0.5 ? r.home : r.away)) + '</b> at ' + T.pct(Math.max(r.p, 1 - r.p)) + ', ' + T.esc(line(r.m, r.home, r.away)) + '.' : 'No forecast on file for this game yet.', body: '<p class="cap">The full pick, with its build and what moves the line, is made closer to tip-off.</p>' });
    }
    /* round 3: who is out and the rating trend first; the WIP model internals after, the deepest of them folded */
    out.html += '<div class="g2">' + playersSection(r.away) + playersSection(r.home) + '</div>';
    var tr = trendSection(r);
    out.html += tr.html; out.mount.push(function (root) { return tr.mount(root); });
    if (r.dk) {
      var mv = hasMoves(r), vs = variantsSection(r), pair = mv ? movesSection(r) : vs;
      out.html += pair ? '<div class="g2">' + buildSection(r) + pair + '</div>' : buildSection(r);
      if (!mv) out.html += restCap(r);
      var ln = linesSection(r), pp = propsSection(r), fv = mv ? vs : '';
      out.html += fold('More model detail' + wip(), [fv ? 'other model views' : '', ln ? 'simulated lines' : '', pp ? 'player projections' : ''].filter(Boolean).join(' · '), fv + ln + pp);
    }
    return out;
  }

  function nextGame(tri) { var l = T.teamGames(tri); return l.length ? l[0].g.id : null; }

  T.view('game', {
    title: 'Game', nav: 'games',
    render: function (root, args, ctx) {
      var gid = args[0] ? String(args[0]) : '', alive = true, stops = [], onChange = null, onClick = null;
      if (!gid) { ctx.go('#/games'); return; }
      if (T.TM[gid.toUpperCase()]) {
        var nx = nextGame(gid.toUpperCase());
        if (nx) { ctx.go('#/game/' + nx); return; }
        root.innerHTML = T.page({ crumbs: [['Games', '#/games'], gid.toUpperCase()], title: T.esc(gid.toUpperCase()) + ' next game' }) + UI.empty('No unplayed game on file', '<a class="am" href="#/games">Back to the scoreboard</a>');
        return;
      }
      root.innerHTML = T.page({ crumbs: [['Games', '#/games'], 'Game'], title: 'Game', sub: '<span>Loading…</span>' }) + UI.skel(150) + '<div style="height:20px"></div>' + UI.skel(300);
      Promise.all([T.stats(), T.statsG(gid), T.odds ? T.odds().catch(function () { return null; }) : null]).then(function (x) {
        if (!alive) return;
        var L = x[0], G = x[1], r = info(gid, L, G);
        if ((!r || (!r.final && !r.dk)) && x[2]) r = simInfo(gid, x[2]) || r;
        if (!r) {
          root.innerHTML = T.page({ crumbs: [['Games', '#/games'], 'Game'], title: 'Game not found' }) + UI.empty('This game is not in this build', '<a class="am" href="#/games">Back to the scoreboard</a>');
          return;
        }
        /* a final the Desk has but stats/ does not yet (score in T.H.finals, no box): score + the locked pick as made, 'box score pending' */
        var tabs = r.final ? [['overview', 'Overview']].concat(G ? [['box', 'Box score'], ['shots', 'Shot chart']] : [], [['matchup', 'Matchup']], r.dk ? [['forecast', 'Forecast']] : []) : [['preview', 'Preview'], ['matchup', 'Matchup']];
        var tab = T.tab(args[1], tabs), name = r.away + ' @ ' + r.home;
        ctx.title(name + (r.final ? ' ' + r.as + '–' + r.hs : ''));
        var sub = '<span>' + T.esc(T.dayY(r.date)) + '</span><span class="m">' + (r.final ? 'Final' + otLabel(r) : r.utc ? 'Tip ' + T.tipET(r.utc) + ' ET' : 'Scheduled') + '</span>';
        /* round 3: no right block; the crumb links the scoreboard, the hero sides link the teams */
        var head = T.page({ crumbs: [['Games', '#/games'], [T.day(r.date), '#/games/' + r.date], name], title: T.esc(city(r.away)) + ' <span class="dim">at</span> ' + T.esc(city(r.home)), sub: sub, tabs: tabs, tab: tab, base: '#/game/' + gid });
        var pick = {}, mode = 'dots', fmode = /[?&]flow=wp\b/.test(location.search) ? 'wp' : 'm';   // ?flow=wp opens the win-chance view
        function draw() {
          stops.forEach(function (f) { if (f) f(); }); stops = [];
          var out = tab === 'overview' ? tabOverview(r, L, fmode) : tab === 'box' ? tabBox(r) : tab === 'shots' ? tabShots(r, L, mode, pick) : tab === 'matchup' ? matchup(r, L) : tab === 'forecast' ? tabForecast(r) : tabPreview(r);
          root.innerHTML = head + hero(r, L, tab !== 'overview' && tab !== 'preview') + out.html;
          (out.mount || []).forEach(function (f) { stops.push(f(root)); });
        }
        draw();
        /* pregame simulation: fetched only for a final with a box, only on the tabs that show it; no data -> nothing changes */
        if (r.final && G && (tab === 'overview' || tab === 'box')) simLoad(gid).then(function (S) { if (!alive || !S) return; r.S = S; draw(); });
        if (tab === 'box') {
          UI.onSeg(root, 'bxe', function (v) { if (!alive) return; BXE = v === 'e'; draw(); var fb = root.querySelector('[data-seg="bxe"] button.on'); if (fb) fb.focus(); });
          onClick = function (e) {
            var th = alive && e.target.closest && e.target.closest('button[data-bk]'); if (!th) return;
            var tri = th.dataset.tri, k = th.dataset.bk, key = gid + tri, cur = BXS[key];
            if (!k) delete BXS[key]; else BXS[key] = cur && cur.k === k ? { k: k, asc: !cur.asc } : { k: k, asc: k === 'tov' };
            var el = root.querySelector('[data-bxs="' + tri + '"] .bxb'); if (el) { el.innerHTML = boxTable(r, tri, boxRows(r.G, tri)); var fb = el.querySelector('button[data-bk="' + k + '"]'); if (fb) fb.focus(); }
          };
          root.addEventListener('click', onClick);
        }
        if (tab === 'overview') UI.onSeg(root, 'fmode', function (v) { if (!alive) return; fmode = v; draw(); });
        if (tab === 'shots') {
          UI.onSeg(root, 'gmode', function (v) { if (!alive) return; mode = v; draw(); });
          onChange = function (e) { var s = alive && e.target.closest && e.target.closest('select[data-tri]'); if (!s) return; pick[s.dataset.tri] = s.value; draw(); };
          root.addEventListener('change', onChange);
        }
      });
      return function () { alive = false; stops.forEach(function (f) { if (f) f(); }); if (onChange) root.removeEventListener('change', onChange); if (onClick) root.removeEventListener('click', onClick); };
    }
  });
})();
