/* TEAM — #/team/<tri>[/tab]: a team-colour header with the numbers that matter set in type (record, seed, net rating
   (rank), projected wins, playoff odds), then Overview · Roster · Game log · Shooting · Projections.
   Round 2 (ROUND2 T2–T10): gap-free daily rating chart (stats/daily.js), every remaining game with week / month / season
   toggles (stats/odds.js), a PG–C depth chart with faces, a position-grouped roster, paired-bar splits, playoff ladder
   with movement, aligned conference race. Desk data (T.TM) renders at once; stats/, odds and daily files fill in when
   loaded and every section degrades to a note when one is missing. */
(function () {
  'use strict';
  var CSS = [
    /* header */
    '.v-team .ph.wash { position: relative; overflow: hidden; }',
    '.v-team .ph .wm { position: absolute; right: -24px; top: -56px; width: 320px; height: 320px; object-fit: contain; opacity: .075; pointer-events: none; }',
    '.v-team .ph .crumbs, .v-team .ph .phr, .v-team .ph .ptabs { position: relative; }',
    '.v-team .ph .sub .fs { vertical-align: -1px; }',
    '.v-team .ph .sub .sk { font: 700 11px var(--mono); margin-left: 6px; }',
    '.v-team .smv { font: 600 11px var(--mono); vertical-align: 1px; margin-left: 5px; letter-spacing: 0; }',
    '.v-team .smv.up { color: var(--up); } .v-team .smv.dn { color: var(--dn); }',
    '.v-team .riv { display: flex; gap: 6px; align-items: center; } .v-team .riv a { display: inline-flex; padding: 2px; border-radius: 2px; opacity: .78; transition: opacity .12s; } .v-team .riv a:hover, .v-team .riv a:focus-visible { opacity: 1; background: var(--pn2); }',
    '.v-team .riv .rvl { font: 600 9px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin-right: 2px; }',
    /* generic */
    '.v-team .ha { display: inline-block; width: 20px; color: var(--mu); font: 11px var(--mono); }',
    '.v-team .ctl { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }',
    '.v-team .ffx { font: 11px/1.6 var(--mono); color: var(--mu); margin-top: 10px; display: flex; gap: 4px 16px; flex-wrap: wrap; }',
    '.v-team .ffx b { color: var(--tx); font-weight: 600; }',
    '.v-team .sxh { flex-wrap: wrap; row-gap: 8px; } .v-team .sxr { max-width: 100%; overflow-x: auto; }',
    '.v-team .res { font: 700 10px/16px var(--mono); padding: 0 5px; display: inline-block; border-radius: 1px; margin-right: 6px; }',
    '.v-team .res.w { background: var(--up2); color: var(--up); } .v-team .res.l { background: var(--dn2); color: var(--dn); }',
    '.v-team .mgb { display: inline-block; position: relative; width: 64px; height: 8px; background: var(--track); vertical-align: middle; margin-left: 8px; border-radius: 1px; }',
    '.v-team .mgb::after { content: ""; position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--ln2); }',
    '.v-team .mgb i { position: absolute; top: 0; bottom: 0; } .v-team .mgb i.up { background: var(--up); } .v-team .mgb i.dn { background: var(--dn); }',
    '.v-team .mapw { max-width: 560px; margin: 0 auto; }',
    /* four factors: league dot strips */
    '.v-team .ff8 h3 { margin: 14px 0 2px; font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); display: flex; justify-content: space-between; }',
    '.v-team .ff8 h3:first-child { margin-top: 0; } .v-team .ff8 h3 span { font-weight: 500; letter-spacing: .06em; text-transform: none; color: var(--mu); }',
    '.v-team .fr { display: grid; grid-template-columns: minmax(0, 132px) minmax(60px, 1fr) 42px 46px; gap: 12px; align-items: center; min-height: 34px; border-top: 1px solid var(--ln); }',
    '.v-team .fr .l { font-size: 13px; line-height: 1.15; min-width: 0; } .v-team .fr .l small { display: block; font: 10px var(--mono); color: var(--mu); margin-top: 2px; }',
    '.v-team .fr .v { font: 600 13px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-team .fr .r { text-align: left; } .v-team .fr .r .rk { margin: 0; font-size: 11px; }',
    '.v-team .strip { position: relative; height: 20px; }',
    '.v-team .strip::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ln2); }',
    '.v-team .strip i { position: absolute; top: 50%; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 50%; background: var(--mu); opacity: .38; }',
    '.v-team .strip u { position: absolute; top: 3px; bottom: 3px; width: 1px; background: var(--tx2); opacity: .55; }',
    '.v-team .strip b { position: absolute; top: 50%; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: var(--am); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--am); z-index: 2; }',
    '.v-team .strip b.up { background: var(--up); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--up); } .v-team .strip b.dn { background: var(--dn); box-shadow: 0 0 0 2px var(--pn), 0 0 0 3px var(--dn); }',
    /* schedule ribbon + game rows */
    '.v-team .rib { display: flex; align-items: flex-end; gap: 2px; height: 70px; position: relative; padding-bottom: 1px; border-bottom: 1px solid var(--ln2); }',
    '.v-team .rib::after { content: ""; position: absolute; left: 0; right: 0; bottom: 50%; border-top: 1px dashed var(--ln2); pointer-events: none; }',
    '.v-team .rib > * { flex: 1 1 0; min-width: 2px; height: 100%; display: flex; align-items: flex-end; position: relative; }',
    '.v-team .rib > * i { display: block; width: 100%; border-radius: 1px 1px 0 0; opacity: .38; transition: opacity .15s; }',
    '.v-team .rib > .sel i { opacity: 1; } .v-team .rib > *:hover i { opacity: 1; outline: 1px solid var(--tx2); }',
    '.v-team .rib > .ms::before { content: ""; position: absolute; left: -2px; top: 0; bottom: -1px; border-left: 1px solid var(--ln2); }',
    '.v-team .ribx { position: relative; height: 16px; font: 10px var(--mono); color: var(--mu); }',
    '.v-team .ribx span { position: absolute; top: 3px; white-space: nowrap; }',
    '.v-team .ribk { display: flex; gap: 14px; flex-wrap: wrap; font: 10px var(--mono); color: var(--mu); margin: 2px 0 14px; }',
    '.v-team .ribk i { display: inline-block; width: 9px; height: 9px; margin-right: 5px; vertical-align: -1px; border-radius: 1px; }',
    '.v-team .nx { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); column-gap: 28px; }',
    '.v-team .nxr { display: grid; grid-template-columns: 76px minmax(0, 1fr) 92px 86px; gap: 10px; align-items: center; min-height: 40px; border-top: 1px solid var(--ln); color: var(--tx); }',
    '.v-team a.nxr:hover { background: var(--pn2); }',
    '.v-team .nxr .nd { font: 600 11.5px/1.25 var(--mono); } .v-team .nxr .nd small { display: block; font: 10px var(--mono); color: var(--mu); }',
    '.v-team .nxr .no { display: flex; align-items: center; gap: 7px; min-width: 0; font: 600 12.5px var(--mono); }',
    '.v-team .nxr .np { display: flex; align-items: center; gap: 7px; justify-content: flex-end; font: 600 12px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-team .nxr .np s { position: relative; width: 40px; height: 6px; background: var(--track); border-radius: 1px; flex: none; }',
    '.v-team .nxr .np s::after { content: ""; position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--ln2); }',
    '.v-team .nxr .np s i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 1px; }',
    '.v-team .nxr .nl { font: 500 11.5px var(--mono); color: var(--tx2); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }',
    '.v-team .nxr .nl small { display: block; color: var(--mu); font-size: 10px; }',
    /* playoff ladder */
    '.v-team .lad { display: grid; grid-template-columns: minmax(0, 150px) minmax(60px, 1fr) 56px 54px; gap: 6px 12px; align-items: center; }',
    '.v-team .lad > .h { font: 600 9px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); padding-bottom: 2px; }',
    '.v-team .lad .ll { font-size: 13.5px; } .v-team .lad .lb { height: 16px; background: var(--track); border-radius: 2px; position: relative; overflow: hidden; }',
    '.v-team .lad .lb i { position: absolute; left: 0; top: 0; bottom: 0; background: color-mix(in srgb, var(--tc, var(--am)) 30%, var(--am)); border-radius: 2px; min-width: 2px; }',
    '.v-team .lad .lv { font: 650 15px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-team .lad .ld { font: 600 11px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    /* depth chart */
    '.v-team .dc { display: grid; grid-template-columns: 74px repeat(5, minmax(0, 1fr)); }',
    '.v-team .dc .c0 { grid-column: 1; } .v-team .dc .c1 { grid-column: 2; } .v-team .dc .c2 { grid-column: 3; } .v-team .dc .c3 { grid-column: 4; } .v-team .dc .c4 { grid-column: 5; } .v-team .dc .c5 { grid-column: 6; }',
    '.v-team .dc .r0 { grid-row: 1; } .v-team .dc .r1 { grid-row: 2; } .v-team .dc .r2 { grid-row: 3; } .v-team .dc .r3 { grid-row: 4; }',
    '.v-team .dc .ph5 { padding: 0 10px 8px; border-bottom: 1px solid var(--ln2); }',
    '.v-team .dc .ph5 b { font: 700 18px/1 var(--mono); letter-spacing: -.02em; } .v-team .dc .ph5 span { display: block; font: 10px var(--mono); color: var(--mu); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.v-team .dc .rl { font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); padding: 14px 8px 0 0; border-top: 1px solid var(--ln); }',
    '.v-team .dc .rl small { display: block; font-weight: 500; letter-spacing: .02em; text-transform: none; color: var(--mu); margin-top: 3px; }',
    '.v-team .dc .cell { padding: 8px 6px; border-top: 1px solid var(--ln); border-left: 1px solid var(--ln); display: flex; flex-direction: column; gap: 6px; min-width: 0; }',
    '.v-team .dc .cell.r1 { background: linear-gradient(180deg, color-mix(in srgb, var(--tc) 11%, transparent), transparent); border-top: 2px solid color-mix(in srgb, var(--tc) 55%, var(--ln2)); }',
    '.v-team .dp { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 9px; align-items: center; padding: 3px 4px; border-radius: 3px; color: var(--tx); }',
    '.v-team a.dp:hover { background: var(--pn2); }',
    '.v-team .dp .fc { grid-row: 1 / 3; }',
    '.v-team .dp .nm { font: 600 13px/1.2 var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.v-team .dp .nm .tag { font-size: 8.5px; line-height: 13px; padding: 0 3px; margin-left: 4px; vertical-align: 1px; }',
    '.v-team .dp .mt { display: flex; align-items: center; gap: 7px; font: 10.5px var(--mono); color: var(--mu); white-space: nowrap; min-width: 0; font-variant-numeric: tabular-nums; }',
    '.v-team .dp .mb { position: relative; flex: 1 1 auto; min-width: 24px; max-width: 90px; height: 5px; background: var(--track); border-radius: 1px; }',
    '.v-team .dp .mb s { position: absolute; left: 0; top: 0; bottom: 0; background: color-mix(in srgb, var(--tc) 55%, var(--am)); border-radius: 1px; }',
    '.v-team .dp .mb u { position: absolute; top: -2px; bottom: -2px; width: 1.5px; background: var(--tx2); }',
    '.v-team .dp.out .fc { opacity: .5; } .v-team .dp.out .nm { color: var(--tx2); } .v-team .dp.out .mb s { background: var(--dn); }',
    '.v-team .dp .mt .z { color: var(--mu); }',
    /* deep bench fold */
    '.v-team .dcd { border-top: 1px solid var(--ln); }',
    '.v-team .dcd > summary { cursor: pointer; list-style: none; display: flex; gap: 10px; align-items: baseline; padding: 10px 0; font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); }',
    '.v-team .dcd > summary::-webkit-details-marker { display: none; }',
    '.v-team .dcd > summary::before { content: "+"; display: inline-block; width: 10px; font-weight: 500; color: var(--tx2); }',
    '.v-team .dcd[open] > summary::before { content: "\\2212"; }',
    '.v-team .dcd > summary span { font-weight: 500; letter-spacing: .02em; text-transform: none; font-size: 11px; color: var(--tx2); }',
    '.v-team .dcd > summary:hover, .v-team .dcd > summary:focus-visible { color: var(--tx); }',
    '.v-team .dcd .dc .cell, .v-team .dcd .dc .rl { border-top: 0; } .v-team .dcd .dc .rl { padding-top: 8px; } .v-team .dcd .ph5 { display: none; }',
    '.v-team .dcd .dp .fc { opacity: .85; }',
    '.v-team .dp .nm .px { font: 500 10px/13px var(--mono); font-style: normal; color: var(--mu); margin-left: 6px; font-variant-numeric: tabular-nums; cursor: help; }',
    /* roster grouped */
    '.v-team .rg td { vertical-align: middle; }',
    '.v-team .rg tr.gh td { padding: 16px 10px 6px; border-bottom: 1px solid var(--ln2); background: none; }',
    '.v-team .rg tr.gh b { font: 700 13px var(--mono); letter-spacing: .04em; margin-right: 8px; } .v-team .rg tr.gh span { font: 10.5px var(--mono); color: var(--mu); }',
    '.v-team .rg .pl2 { display: flex; align-items: center; gap: 10px; min-width: 190px; }',
    '.v-team .rg .pl2 small { display: block; font: 10.5px var(--mono); color: var(--mu); margin-top: 2px; white-space: nowrap; }',
    '.v-team .rg td.ht { font: 600 12.5px var(--mono); }',
    '.v-team .mnb { display: inline-block; position: relative; width: 58px; height: 6px; background: var(--track); vertical-align: middle; margin-left: 8px; border-radius: 1px; }',
    '.v-team .mnb i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--am); border-radius: 1px; } .v-team .mnb u { position: absolute; top: -3px; bottom: -3px; width: 1.5px; background: var(--tx2); }',
    '.v-team .rtb { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; font: 600 12.5px var(--mono); }',
    '.v-team .rtb s { position: relative; width: 56px; height: 8px; background: var(--track); border-radius: 1px; }',
    '.v-team .rtb s::after { content: ""; position: absolute; left: 50%; top: -2px; bottom: -2px; width: 1px; background: var(--ln2); }',
    '.v-team .rtb s i { position: absolute; top: 0; bottom: 0; } .v-team .rtb s i.up { background: var(--up); } .v-team .rtb s i.dn { background: var(--dn); }',
    '.v-team .rtb .rk { font-weight: 500; margin-left: 0; min-width: 44px; }',
    '.v-team .rtb > span:not(.rk) { min-width: 40px; text-align: right; font-variant-numeric: tabular-nums; }',
    /* rotation build-up + slim injury list */
    '.v-team .bld .hb > .v { display: flex; gap: 10px; justify-content: flex-end; align-items: baseline; } .v-team .bld .bx { font: 10.5px var(--mono); color: var(--mu); min-width: 74px; text-align: right; }',
    '.v-team .bld { max-width: 1080px; } .v-team .bld .hb > .l { max-width: 240px; } .v-team .bsum { justify-content: flex-end; border-top: 1px solid var(--ln2); padding-top: 8px; }',
    '.v-team .injh { display: flex; gap: 12px; align-items: baseline; margin: 22px 0 4px; font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); }',
    '.v-team .injh span { font-weight: 500; letter-spacing: .02em; text-transform: none; font-size: 10.5px; }',
    '.v-team .inj2 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); column-gap: 28px; }',
    '.v-team .ir2 { display: grid; grid-template-columns: 22px minmax(0, 1fr) auto 76px; gap: 10px; align-items: center; min-height: 34px; border-top: 1px solid var(--ln); font-size: 13px; }',
    '.v-team .ir2 .inm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .v-team .ir2 .ip, .v-team .ir2 .iret { font: 11px var(--mono); color: var(--tx2); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; } .v-team .ir2 .ip.dn { color: var(--dn); } .v-team .ir2 .iret { color: var(--mu); }',
    '.v-team .rmore { font: 600 10.5px var(--mono); letter-spacing: .04em; color: var(--tx2); background: none; border: 1px solid var(--ln2); border-radius: 2px; padding: 4px 10px; cursor: pointer; } .v-team .rmore:hover, .v-team .rmore:focus-visible { color: var(--tx); border-color: var(--mu); }',
    /* splits */
    '.v-team .spl { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap: 22px 36px; }',
    '.v-team .opc { display: inline-flex; align-items: center; gap: 2px; }',
    '.v-team .spb h3 { margin: 0 0 4px; font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--mu); display: grid; grid-template-columns: minmax(0, 1fr) 44px 92px 120px; gap: 10px; }',
    '.v-team .spb h3 span { font-weight: 500; letter-spacing: .08em; color: var(--mu); text-align: center; } .v-team .spb h3 span:nth-child(2) { text-align: right; }',
    '.v-team .spr { display: grid; grid-template-columns: minmax(0, 1fr) 44px 92px 120px; gap: 10px; align-items: center; min-height: 30px; border-top: 1px solid var(--ln); font-size: 13px; }',
    '.v-team .spr .sl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .v-team .spr .sl small { font: 10px var(--mono); color: var(--mu); margin-left: 6px; }',
    '.v-team .spr .sw { font: 600 12px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-team .spr .sb { position: relative; height: 10px; background: var(--track); border-radius: 1px; }',
    '.v-team .spr .sb i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--am); border-radius: 1px; opacity: .85; }',
    '.v-team .spr .sb::after { content: ""; position: absolute; left: 50%; top: -3px; bottom: -3px; width: 1px; background: var(--tx2); opacity: .5; }',
    '.v-team .spr .sm2 { display: grid; grid-template-columns: minmax(0, 1fr) 40px; gap: 6px; align-items: center; }',
    '.v-team .spr .sm2 s { position: relative; height: 10px; background: var(--track); border-radius: 1px; }',
    '.v-team .spr .sm2 s::after { content: ""; position: absolute; left: 50%; top: -3px; bottom: -3px; width: 1px; background: var(--ln2); }',
    '.v-team .spr .sm2 s i { position: absolute; top: 0; bottom: 0; } .v-team .spr .sm2 s i.up { background: var(--up); } .v-team .spr .sm2 s i.dn { background: var(--dn); }',
    '.v-team .spr .sm2 b { font: 600 11.5px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-team .spr.ref { color: var(--mu); } .v-team .spr.ref .sb i { background: var(--tx2); opacity: .5; }',
    /* conference race */
    /* shot zones: own | allowed paired grid */
    '.v-team .zg { display: grid; grid-template-columns: 112px minmax(70px, 1fr) 56px 132px minmax(70px, 1fr) 62px 132px; column-gap: 14px; align-items: center; font-size: 13px; }',
    '.v-team .zg > span { min-height: 34px; display: flex; align-items: center; border-top: 1px solid var(--ln); min-width: 0; }',
    '.v-team .zg > .zh { min-height: 0; border-top: 0; padding-bottom: 4px; font: 700 9.5px var(--mono); letter-spacing: .13em; text-transform: uppercase; color: var(--tx2); border-bottom: 1px solid var(--ln2); }',
    '.v-team .zg > .zg1 { grid-column: 2 / 5; } .v-team .zg > .zg2 { grid-column: 5 / 8; }',
    '.v-team .zg > .zc { min-height: 0; border-top: 0; padding: 6px 0 4px; font: 500 9px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--mu); }',
    '.v-team .zg > .zc.r { justify-content: flex-end; } .v-team .zg > .zc.c { justify-content: center; }',
    '.v-team .zg > .za { border-left: 1px solid var(--ln2); padding-left: 14px; margin-left: -8px; }',
    '.v-team .zg .zs { gap: 8px; } .v-team .zs s { flex: 1 1 auto; height: 10px; position: relative; background: var(--track); border-radius: 1px; } .v-team .zs s i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--bar); border-radius: 1px; }',
    '.v-team .zs b { font: 600 12px var(--mono); width: 34px; text-align: right; font-variant-numeric: tabular-nums; }',
    '.v-team .zg .zf { justify-content: flex-end; font: 600 12.5px var(--mono); font-variant-numeric: tabular-nums; }',
    '.v-team .zg .zd { display: grid; grid-template-columns: minmax(0, 1fr) 40px; gap: 6px; }',
    '.v-team .zd s { position: relative; height: 10px; background: var(--track); border-radius: 1px; } .v-team .zd s::after { content: ""; position: absolute; left: 50%; top: -3px; bottom: -3px; width: 1px; background: var(--ln2); }',
    '.v-team .zd s i { position: absolute; top: 0; bottom: 0; } .v-team .zd s i.up { background: var(--up); } .v-team .zd s i.dn { background: var(--dn); }',
    '.v-team .zd b { font: 600 11.5px var(--mono); text-align: right; font-variant-numeric: tabular-nums; }',
    /* who shoots: share bars filled by TS% vs league */
    '.v-team .ws .hb > .t > i { background: var(--bar); }',
    '.v-team .ws .hb > .v { min-width: 118px; } .v-team .ws .hb > .v small { color: var(--mu); font-size: 11px; }',
    /* shot distance: own filled, allowed outlined, side by side */
    '.v-team .dpr { display: flex; height: 150px; border-bottom: 1px solid var(--ln2); padding-top: 16px; }',
    '.v-team .dpr > .c { flex: 1 1 0; display: flex; align-items: flex-end; justify-content: center; gap: 3px; position: relative; }',
    '.v-team .dpr i, .v-team .dpr u { display: block; width: 34%; max-width: 22px; border-radius: 1px 1px 0 0; position: relative; }',
    '.v-team .dpr i { background: var(--bar); } .v-team .dpr u { box-shadow: inset 0 0 0 1px var(--tx2); }',
    '.v-team .dpr i em { position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); padding-bottom: 3px; font: 600 10px/1 var(--mono); font-style: normal; color: var(--tx2); white-space: nowrap; }',
    '.v-team .dprx { display: flex; } .v-team .dprx span { flex: 1 1 0; text-align: center; font: 10px var(--mono); color: var(--mu); margin-top: 6px; white-space: nowrap; }',
    '.v-team .dprk { display: flex; gap: 14px; font: 10.5px var(--mono); color: var(--mu); margin-top: 8px; } .v-team .dprk i { display: inline-block; width: 10px; height: 8px; margin-right: 5px; background: var(--bar); } .v-team .dprk u { display: inline-block; width: 10px; height: 8px; margin-right: 5px; box-shadow: inset 0 0 0 1px var(--tx2); }',
    '.v-team .race { display: grid; grid-template-columns: 34px minmax(0, 162px) minmax(40px, 1fr) 56px 58px 66px; column-gap: 0; align-items: center; }',
    '.v-team .race > .h, .v-team .race > .rr > * { padding-left: 6px; padding-right: 6px; }',
    '.v-team .race > .h { font: 600 9px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); padding-top: 0; padding-bottom: 6px; text-align: right; border-bottom: 1px solid var(--ln2); }',
    '.v-team .race > .h.l { text-align: left; }',
    '.v-team .race > .rr { display: contents; }',
    '.v-team .race > .rr > * { min-height: 29px; display: flex; align-items: center; border-top: 1px solid var(--ln); font-variant-numeric: tabular-nums; }',
    '.v-team .race > .rr.cut > * { border-top: 1px dashed var(--mu); }',
    '.v-team .race > .rr.me > * { background: var(--am2); }',
    '.v-team .race .rn { font: 600 11px var(--mono); color: var(--mu); justify-content: flex-end; padding-right: 10px !important; }', '.v-team .race > .rr.me .rn { color: var(--am); box-shadow: inset 2px 0 0 var(--am); }',
    '.v-team .race .rw, .v-team .race .rc, .v-team .race .rp { font: 600 12.5px var(--mono); justify-content: flex-end; }',
    '.v-team .race .rc { color: var(--tx2); font-weight: 500; } .v-team .race > .h:last-child, .v-team .race .rp { padding-right: 8px; }',
    '.v-team .race .rb { position: relative; } .v-team .race .rb s { position: relative; display: block; width: 100%; height: 9px; background: var(--track); border-radius: 1px; }',
    '.v-team .race .rb s i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--bar); border-radius: 1px; } .v-team .race > .rr.me .rb s i { background: var(--am); }',
    '.v-team .sdh .hg .c:nth-child(n+7):nth-child(-n+10) .bin > i { background: color-mix(in srgb, var(--am) 38%, var(--bar)); }',
    '.v-team .wdh { position: relative; } .v-team .w41 { position: absolute; top: 0; bottom: 19px; width: 0; border-left: 1px dashed var(--mu); pointer-events: none; }',
    '.v-team .w41 em { position: absolute; top: -14px; left: -12px; font: 9.5px var(--mono); font-style: normal; color: var(--mu); }',
    '.v-team .race .rb s u { position: absolute; top: -4px; bottom: -4px; width: 1px; background: var(--tx2); }',
    '.v-team .race .rt .tnm span { font-size: 13px; }',
    '@media (max-width: 1100px) { .v-team .nxr { grid-template-columns: 70px minmax(0, 1fr) 84px 84px; } }',
    '@media (max-width: 760px) {',
    '  .v-team .ph .sub .m { display: none; } .v-team .riv { display: none; } .v-team .sxm .zm { display: none; }',
    '  .v-team .ph .wm { width: 180px; height: 180px; right: -40px; top: -30px; } .v-team .ph .phl { align-items: flex-start; }',
    '  .v-team .ph .crest { width: 56px !important; height: 56px !important; } .v-team .ph .crest .lg { width: 44px !important; height: 44px !important; }',
    '  .v-team .dc { grid-template-columns: 38px repeat(2, minmax(0, 1fr)); }',
    '  .v-team .dcd > summary { display: block; } .v-team .dcd > summary span { display: block; margin: 4px 0 0 10px; line-height: 1.45; }',
    '  .v-team .dc .r0 { grid-column: 1; } .v-team .dc .r1 { grid-column: 2; } .v-team .dc .r2 { grid-column: 3; } .v-team .dc .r3 { grid-column: 4; }',
    '  .v-team .dc .c0 { grid-row: 1; } .v-team .dc .c1 { grid-row: 2; } .v-team .dc .c2 { grid-row: 3; } .v-team .dc .c3 { grid-row: 4; } .v-team .dc .c4 { grid-row: 5; } .v-team .dc .c5 { grid-row: 6; }',
    '  .v-team .dc .ph5 { padding: 10px 4px 0 0; border-bottom: 0; border-top: 1px solid var(--ln); } .v-team .dc .ph5 b { font-size: 13px; } .v-team .dc .ph5 span { display: none; }',
    '  .v-team .dc .rl { padding: 0 4px 6px; border-top: 0; border-bottom: 1px solid var(--ln2); font-size: 8.5px; } .v-team .dc .rl small { display: none; }',
    '  .v-team .dcd .dc { grid-template-columns: 38px minmax(0, 1fr); } .v-team .dcd .dc .r3 { grid-column: 2; } .v-team .dcd .ph5 { display: block; } .v-team .dcd .dc .rl { display: none; }',
    '  .v-team .dc .cell { padding: 6px 2px; gap: 4px; } .v-team .dc .cell.r1 { border-top-width: 1px; }',
    '  .v-team .dp { grid-template-columns: minmax(0, 1fr); padding: 2px; } .v-team .dp .fc { display: none; } .v-team .dp .nm { font-size: 11.5px; } .v-team .dp .mt { font-size: 9.5px; gap: 4px; } .v-team .dp .mb { display: none; }',
    '  .v-team .fr { grid-template-columns: minmax(0, 104px) minmax(50px, 1fr) 38px 40px; gap: 8px; }',
    '  .v-team .nxr { grid-template-columns: 64px minmax(0, 1fr) 44px auto; gap: 6px; } .v-team .nxr .np s { display: none; } .v-team .nxr .nd small { white-space: nowrap; font-size: 9.5px; }',
    '  .v-team .rg .pl2 { min-width: 150px; gap: 8px; } .v-team .rg .pl2 .fc { width: 26px !important; height: 26px !important; } .v-team .rg th:nth-child(4), .v-team .rg td:nth-child(4) { display: none; } .v-team .rg td:first-child { position: sticky; left: 0; background: var(--bg); z-index: 1; } .v-team .rg tr.gh td { position: static; }',
    '  .v-team .zg { grid-template-columns: 62px minmax(0, 1fr) 40px 40px minmax(0, 1fr) 40px 40px; column-gap: 6px; font-size: 11.5px; } .v-team .zg > .za { padding-left: 6px; margin-left: 0; } .v-team .zs s { display: none; } .v-team .zs b { width: auto; } .v-team .zd { grid-template-columns: 1fr !important; } .v-team .zd s { display: none; } .v-team .zg > .zc { font-size: 8px; letter-spacing: .04em; }',
    '  .v-team .lad { grid-template-columns: minmax(0, 112px) minmax(40px, 1fr) 50px 46px; gap: 6px 8px; }',
    '  .v-team .spb h3, .v-team .spr { grid-template-columns: minmax(0, 1fr) 40px 64px 96px; gap: 6px; }',
    '  .v-team .race { grid-template-columns: 28px minmax(0, 1fr) minmax(30px, .7fr) 44px 46px 50px; column-gap: 0; } .v-team .race > .h, .v-team .race > .rr > * { padding-left: 4px; padding-right: 4px; } .v-team .race .rn { padding-right: 7px !important; } .v-team .race .rt .tnm span { display: none; }',
    '}'
  ].join('\n');
  function css() { if (document.getElementById('css-team')) return; var s = document.createElement('style'); s.id = 'css-team'; s.textContent = CSS; document.head.appendChild(s); }

  var DIVS = { Atlantic: ['BOS', 'BKN', 'NYK', 'PHI', 'TOR'], Central: ['CHI', 'CLE', 'DET', 'IND', 'MIL'], Southeast: ['ATL', 'CHA', 'MIA', 'ORL', 'WAS'],
    Northwest: ['DEN', 'MIN', 'OKC', 'POR', 'UTA'], Pacific: ['GSW', 'LAC', 'LAL', 'PHX', 'SAC'], Southwest: ['DAL', 'HOU', 'MEM', 'NOP', 'SAS'] };
  var TABS = [['overview', 'Overview'], ['roster', 'Roster'], ['log', 'Game log'], ['shooting', 'Shooting'], ['quality', 'Shot quality'], ['projections', 'Projections']];
  var STATUS = { 1: 'Out', 2: 'Doubtful', 3: 'Questionable', 4: 'Probable' };
  var C = { gp: 0, gs: 1, min: 2, pts: 3, reb: 4, oreb: 5, dreb: 6, ast: 7, stl: 8, blk: 9, tov: 10, pf: 11, fgm: 12, fga: 13, tpm: 14, tpa: 15, ftm: 16, fta: 17, pm: 18 };
  var POS = ['PG', 'SG', 'SF', 'PF', 'C'], POSN = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center' }, HT = [75, 77, 79, 81, 83];
  var esc = function (s) { return T.esc(s); }, DASH = T.DASH, MINUS = T.MINUS || '−';

  /* ---------- helpers ---------- */
  function num(v) { return v != null && !isNaN(v); }
  function divOf(tri) { for (var k in DIVS) if (DIVS[k].indexOf(tri) >= 0) return k; return ''; }
  function confName(c) { return c === 'E' ? 'East' : 'West'; }
  function wpct(t) { return t.w == null || t.w + t.l === 0 ? null : t.w / (t.w + t.l); }
  function seeds() {
    var out = {};
    ['E', 'W'].forEach(function (c) {
      T.H.teams.filter(function (t) { return t.conf === c; }).sort(function (a, b) {
        return ((wpct(b) || 0) - (wpct(a) || 0)) || ((b.w || 0) - (a.w || 0)) || ((b.r ? b.r[0] : -99) - (a.r ? a.r[0] : -99));
      }).forEach(function (t, i) { out[t.tri] = i + 1; });
    });
    return out;
  }
  function dn(d) { return Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(2010, 0, 1)) / 864e5); }
  function addDays(d, k) { return T.dayN(dn(d) + k); }
  function sd(d) { return T.day(d, false).slice(4); }
  function mon(d) { return T.day(d.slice(0, 7) + '-15', false).slice(-3); }
  function results(tri) { return (T.H.finals || []).filter(function (f) { return f[1] === tri || f[2] === tri; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }).map(function (f) { return T.result(f, tri); }); }
  function streak(rs) { if (!rs.length) return null; var last = rs[rs.length - 1].won, k = 0; for (var i = rs.length - 1; i >= 0 && rs[i].won === last; i--) k++; return { won: last, k: k }; }
  function roll(a, k) { return a.map(function (_, i) { if (i < k - 1) return null; var s = 0; for (var j = i - k + 1; j <= i; j++) s += a[j]; return s / k; }); }
  function mean(a) { a = a.filter(num); return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function q(a, p) { a = a.filter(num).sort(function (x, y) { return x - y; }); return a.length ? a[Math.round(p * (a.length - 1))] : null; }
  function pctS(p) { return p == null ? DASH : p >= 0.995 && p < 1 ? '&gt;99%' : p > 0 && p < 0.005 ? '&lt;1%' : T.pct(p); }
  /* odds: one decimal under 10%, '<0.1%' for long shots */
  function pctO(p) { if (p == null || isNaN(p)) return DASH; if (p >= 0.995 && p < 1) return '&gt;99%'; if (p <= 0) return '0%'; if (p < 0.001) return '&lt;0.1%'; return p < 0.1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%'; }
  function ppMove(now, prev) {
    if (!num(now) || !num(prev)) return '<span class="dim">' + DASH + '</span>';
    var d = (now - prev) * 100; if (Math.abs(d) < 0.05) return '<span class="dim">' + DASH + '</span>';
    return '<span class="' + (d > 0 ? 'up' : 'dn') + '" data-tip="Change since before the last game day, percentage points">' + (d > 0 ? '▲' : '▼') + Math.abs(d).toFixed(1) + '</span>';
  }
  function injOf(t, pid, st) {
    var x = t.inj && t.inj[pid], lab = x ? x[0] : st && STATUS[st];
    if (!lab) return null;
    return { lab: lab, ret: x && x[1], p: x && x[2] != null ? x[2] : null, cls: /out|doubt/i.test(lab) ? 'dn' : /quest|day/i.test(lab) ? 'am' : /prob/i.test(lab) ? 'up' : '' };
  }
  function injShort(lab) { return /out/i.test(lab) ? 'OUT' : /doubt/i.test(lab) ? 'D' : /day/i.test(lab) ? 'DTD' : /quest/i.test(lab) ? 'Q' : /prob/i.test(lab) ? 'P' : lab; }
  function injTag(t, pid, st, short) {
    var x = injOf(t, pid, st); if (!x) return '';
    var tip = x.lab + (x.ret ? ' · est. return ' + T.dayY(x.ret) : '') + (x.p != null ? ' · chance he plays next game ' + T.pct(x.p) : '');
    return ' <span class="tag ' + x.cls + '" data-tip="' + esc(tip) + '">' + esc(short ? injShort(x.lab) : x.lab.replace('Day-to-day', 'DTD')) + '</span>';
  }
  function wdQ(t, qq) { if (!t.wd) return null; var lo = t.wd[0], c = t.wd.slice(1), n = c.reduce(function (a, b) { return a + b; }, 0), s = 0; for (var i = 0; i < c.length; i++) { s += c[i]; if (s >= qq * n) return lo + i; } return lo + c.length - 1; }
  function zshare(z, keys) { if (!z) return null; var tot = 0, k = 0; Object.keys(z).forEach(function (x) { tot += z[x][1]; if (keys.indexOf(x) >= 0) k += z[x][1]; }); return tot ? k / tot : null; }
  function rankOf(vals, tri, hiBest) { var ks = Object.keys(vals).filter(function (k) { return num(vals[k]); }).sort(function (a, b) { return hiBest ? vals[b] - vals[a] : vals[a] - vals[b]; }); var i = ks.indexOf(tri); return i < 0 ? null : i + 1; }
  function nameOf(pid) { return T.P[pid] ? T.P[pid].n : T.pname(pid); }
  function aOf(t, L) { return L && L.teams && L.teams[t.tri] || null; }
  function asofL(L) { return L ? UI.asof(L.meta.through, 'thru ') : UI.asof(T.meta.asof); }
  function needStats(L, what) { return UI.empty('No box-score data', 'stats/ is not loaded, so ' + what + ' cannot be shown. Run export_stats.py.'); }
  function oddsT(tri) { var O = T.oddsNow && T.oddsNow(); return O && O.teams && O.teams[tri] || null; }
  function cum(a) { var v = 0; return T.unpack(a).map(function (x) { return (v += x) / 100; }); }
  function teamDaily(tri) {
    var D = T.dailyNow && T.dailyNow(), x = D && D.teams && D.teams[tri];
    if (!x) return null;
    if (!x._net) { x._o = cum(x.o); x._d = cum(x.d); x._net = x._o.map(function (v, i) { return v + x._d[i]; }); }
    var d0 = dn(D.meta.d0);
    return { xs: x._net.map(function (_, i) { return d0 + i; }), net: x._net, o: x._o, d: x._d, adj: x.adj || [0, 0], asof: D.meta.asof };
  }
  var PDC = {};
  function playerDaily(pid) {
    var D = T.dailyNow && T.dailyNow(), x = D && D.players && D.players[pid];
    if (!x) return null;
    if (PDC[pid] && PDC[pid].src === x) return PDC[pid].v;
    var o = cum(x[1]), d = cum(x[2]), v = o.map(function (a, i) { return a + d[i]; });
    PDC[pid] = { src: x, v: v }; return v;
  }
  function pos5(pid, L) {
    var s = L && L.players[pid], p = T.P[pid];
    if (s && POS.indexOf(s.pos5) >= 0) return s.pos5;
    if (p && num(p.pos) && p.pos > 0) return POS[Math.max(0, Math.min(4, Math.round(p.pos) - 1))];
    if (p && POS.indexOf(p.bk) >= 0) return p.bk;
    if (s && s.pos) return s.pos === 'G' ? 'SG' : s.pos === 'C' ? 'C' : 'SF';
    return 'SF';
  }
  var LGMIN = {};
  function lgMinute() {
    var key = T.meta.built; if (LGMIN[key] != null) return LGMIN[key];
    var tot = 0, n = 0;
    (T.H.teams || []).forEach(function (x) { var tm = T.TM[x.tri]; if (!tm || !tm.roster || !tm.roster.length) return; n++; tm.roster.forEach(function (r) { var p = T.P[r[0]]; if (p && num(T.net(p)) && num(r[1])) tot += r[1] * T.net(p); }); });
    return (LGMIN[key] = n ? tot / n / 5 : 0);
  }
  function htStr(h) { return num(h) && h > 0 ? Math.floor(h / 12) + '′' + (h % 12) + '″' : ''; }

  /* game log rows from the stats log (preferred, has game ids) or the Desk finals */
  function logRows(t, L) {
    var A = aOf(t, L), w = 0, l = 0, out;
    if (A && A.log && A.log.length) out = A.log.map(function (g, i) {
      var won = g[4] > g[5]; if (won) w++; else l++;
      return { i: i + 1, gid: g[0], date: g[1], opp: g[2], home: g[3] === 'H', pts: g[4], opp_pts: g[5], mg: g[4] - g[5], won: won, rec: w + '-' + l, ortg: g[6], drtg: g[7], pace: g[8], net: num(g[6]) && num(g[7]) ? g[6] - g[7] : null, top: null };
    });
    else out = results(t.tri).map(function (r, i) {
      if (r.won) w++; else l++;
      return { i: i + 1, gid: T.gidFor(r.date, r.home ? t.tri : r.opp, r.home ? r.opp : t.tri), date: r.date, opp: r.opp, home: r.home, pts: r.us, opp_pts: r.them, mg: r.us - r.them, won: r.won, rec: w + '-' + l, ortg: null, drtg: null, pace: null, net: null, top: null };
    });
    out.forEach(function (r, i) { r.rest = i ? dn(r.date) - dn(out[i - 1].date) - 1 : null; });
    return out;
  }
  function agg(rows) {
    var o = { gp: rows.length, w: 0, l: 0, pf: 0, pa: 0, po: 0, oo: 0, od: 0 };
    rows.forEach(function (r) { if (r.won) o.w++; else o.l++; o.pf += r.pts; o.pa += r.opp_pts; if (num(r.ortg) && num(r.pace)) { o.po += r.pace; o.oo += r.ortg * r.pace; o.od += r.drtg * r.pace; } });
    o.wl = o.w + '-' + o.l; o.ppg = o.gp ? o.pf / o.gp : null; o.opg = o.gp ? o.pa / o.gp : null; o.mg = o.gp ? (o.pf - o.pa) / o.gp : null;
    o.ortg = o.po ? o.oo / o.po : null; o.drtg = o.po ? o.od / o.po : null; o.net = o.po ? o.ortg - o.drtg : null; o.pace = o.po ? o.po / o.gp : null;
    return o;
  }
  function mgBar(v, max) { var f = Math.min(1, Math.abs(v) / (max || 30)) * 50; return '<span class="mgb"><i class="' + (v >= 0 ? 'up' : 'dn') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f.toFixed(1) + '%"></i></span>'; }
  function divBar(v, max) { if (!num(v)) return '<s></s>'; var f = Math.min(1, Math.abs(v) / max) * 50; return '<s><i class="' + (v >= 0 ? 'up' : 'dn') + '" style="' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + f.toFixed(1) + '%"></i></s>'; }

  /* every remaining game for tri: odds.js schedule (all of them) or the Desk's near games */
  function schedule(t) {
    var O = T.oddsNow && T.oddsNow(), rows = O && O.sched && O.sched[t.tri], asof = T.meta.asof;
    if (rows && rows.length) return rows.filter(function (r) { return r[1] >= asof; }).map(function (r) {
      return { gid: r[0], date: r[1], opp: r[2], home: r[3] === 'H', p: r[4], m: r[5], tot: r[6], neutral: !!r[8], utc: r[9] };
    });
    return T.teamGames(t.tri).map(function (x) { return { gid: x.g.id, date: x.g.date, opp: x.opp, home: x.home, p: x.p, m: x.m, tot: x.g.fx && x.g.fx.tot, utc: x.g.utc }; });
  }
  function gHome(t, g) { return g.home ? t.tri : g.opp; }
  function gAway(t, g) { return g.home ? g.opp : t.tri; }
  function gLine(t, g) { if (!num(g.m)) return DASH; return T.vegas.line(gHome(t, g), gAway(t, g), g.home ? g.m : -g.m); }

  /* ---------- header (T6) ---------- */
  function header(t, tab) {
    var m = T.meta, rs = results(t.tri), f10 = rs.slice(-10), sk = streak(rs), r = t.r || [], OT = oddsT(t.tri), od = T.seedOdds(t);
    var seed = OT && OT.rank ? OT.rank.seed : seeds()[t.tri], mv = OT && OT.rank && OT.rank_prev ? OT.rank_prev.seed - OT.rank.seed : 0;
    var proj = T.href('team', [t.tri, 'projections']);
    var nums = [
      { v: t.w == null ? DASH : t.w + '-' + t.l, l: seed ? T.ordinal(seed) + ' in the ' + confName(t.conf) + (mv ? '<span class="smv ' + (mv > 0 ? 'up' : 'dn') + '" data-tip="Seed ' + (mv > 0 ? 'up ' : 'down ') + Math.abs(mv) + ' since the last game day">' + (mv > 0 ? '▲' : '▼') + Math.abs(mv) + '</span>' : '') : '', tip: 'Record through ' + T.day(m.wl_thru) + (mv ? ' · seed ' + (mv > 0 ? 'up ' : 'down ') + Math.abs(mv) + ' since the last game day' : '') },
      { v: T.sg(r[0], 1), l: 'net', rank: t.rank, of: 30, tone: T.cls(r[0]), tip: 'Rating: points per 100 possessions better than an average team, with the players expected to play next' },
      { v: T.fx(t.pw, 1), l: 'proj. wins', href: proj, tip: 'Mean of the simulated seasons' + (wdQ(t, 0.1) != null ? '; 80% range ' + wdQ(t, 0.1) + '–' + wdQ(t, 0.9) : '') },
      OT ? { v: pctO(OT.now.po), l: 'playoffs', href: proj, tone: OT.now.po >= 0.5 ? 'up' : OT.now.po < 0.2 ? 'dn' : '', tip: 'Top six or through the play-in, simulated seasons' }
        : od ? { v: pctS(od.top6), l: 'top six', href: proj } : null
    ];
    var sub = '<span>' + (t.conf === 'E' ? 'Eastern' : 'Western') + ' Conference · ' + divOf(t.tri) + '</span>' +
      '<span class="m">OFF ' + T.sg(r[1], 1) + T.rk(t.orank, 30) + '</span><span class="m">DEF ' + T.sg(r[2], 1) + T.rk(t.drank, 30) + '</span>' +
      (f10.length ? '<span>' + UI.form(f10, { tri: t.tri, small: true }) + (sk && sk.k >= 2 ? '<b class="sk ' + (sk.won ? 'up' : 'dn') + '">' + (sk.won ? 'W' : 'L') + sk.k + '</b>' : '') + '</span>' : '');
    /* sideways navigation: the division rivals (the breadcrumb and top nav already reach Standings and All teams) */
    var dv = divOf(t.tri), riv = (DIVS[dv] || []).filter(function (k) { return k !== t.tri && T.TM[k]; });
    var right = riv.length ? '<nav class="riv" aria-label="' + esc(dv) + ' division rivals"><span class="rvl">' + esc(dv) + '</span>' + riv.map(function (k) { var x = T.TM[k]; return '<a href="#/team/' + k + '" title="' + esc(x.city + ' ' + x.name) + '" aria-label="' + esc(x.city + ' ' + x.name) + '">' + UI.logo(k, 28) + '</a>'; }).join('') + '</nav>' : '';
    var html = T.page({ crumbs: [['Teams', '#/teams'], t.city + ' ' + t.name], title: esc(t.city + ' ' + t.name), sub: sub, lead: UI.crest(t.tri, 92), nums: nums, wash: t.tri, tabs: TABS, tab: tab, base: '#/team/' + t.tri,
      right: right });
    if (T.LOGO[t.tri]) html = html.replace(/^<header class="ph wash"([^>]*)>/, function (a) { return a + '<img class="wm" src="' + T.lsrc(t.tri) + '" alt="">'; });
    return html;
  }

  /* ---------- Overview ---------- */
  /* T2: gap-free daily rating (stats/daily.js); falls back to the Desk's ten-game history */
  function trendSection(t) {
    var D = teamDaily(t.tri), m = T.meta, xs = [], ys = [], asof;
    if (D) { xs = D.xs; ys = D.net.slice(); asof = D.asof; if (t.r && num(t.r[0]) && D.asof === T.meta.asof) ys[ys.length - 1] = t.r[0]; }
    else { var ds = T.H.team_dates || []; (t.h || []).forEach(function (v, i) { if (v != null && ds[i]) { xs.push(dn(ds[i])); ys.push(v / 10); } }); asof = ds[ds.length - 1] || m.asof; }
    if (!ys.length) return { html: UI.section({ label: 'Rating', meta: UI.asof(m.asof), body: UI.empty('', 'No rating history in this build.') }), draw: function () { } };
    var now = ys[ys.length - 1], k = 0; while (k < xs.length && xs[xs.length - 1] - xs[k] > 14) k++;
    var d14 = now - ys[k];
    var head = 'Net rating <b class="' + T.cls(now) + '">' + T.sg(now, 1) + '</b>' + (t.rank ? ' ' + T.rank(t.rank) : '') + ', ' + (Math.abs(d14) < 0.3 ? 'level' : (d14 > 0 ? 'up ' : 'down ') + '<b>' + Math.abs(d14).toFixed(1) + '</b>') + ' since ' + sd(T.dayN(xs[k])) + '.';
    var hi = 0, lo = 0, up = 0; ys.forEach(function (v, i) { if (v > ys[hi]) hi = i; if (v < ys[lo]) lo = i; if (v > 0) up++; });
    var dd = function (i) { return sd(T.dayN(xs[i])); };
    var adjN = D ? (D.adj[0] || 0) + (D.adj[1] || 0) : 0;
    var facts = '<div class="ffx"><span>High <b class="' + T.cls(ys[hi]) + '">' + T.sg(ys[hi], 1) + '</b> ' + dd(hi) + '</span><span>Low <b class="' + T.cls(ys[lo]) + '">' + T.sg(ys[lo], 1) + '</b> ' + dd(lo) + '</span><span>Above average on <b>' + up + ' of ' + ys.length + '</b> days</span>' +
      (D && Math.abs(adjN) >= 0.05 ? '<span data-tip="Today\u2019s point uses the lineup expected next game; the last ten games alone give ' + esc(T.sg(now - adjN, 1)) + '">Lineup next game <b class="' + T.cls(adjN) + '">' + T.sg(adjN, 1) + '</b> vs recent</span>' : '') + '</div>';
    var note = D ? 'Each day: the ratings of the players who were on the floor over the previous ten games; today uses the lineup expected next game.' : 'Each day: the ratings of the players who were on the floor over the previous ten games.';
    var html = UI.section({ label: 'Rating <i>· per 100, daily</i>', meta: UI.asof(asof), head: head, right: D ? UI.seg('tmtr', 'net', [['net', 'Net'], ['od', 'Off · Def']]) : '', body: '<div id="tm-ch"></div>' + facts + '<p class="note">' + note + '</p>' });
    function draw(el, mode) {
      var ch = el.querySelector('#tm-ch'); if (!ch) return;
      var xf = function (x) { return T.day(T.dayN(x)); }, series;
      if (mode === 'od' && D) series = [{ name: 'Offense', x: xs, y: D.o, color: 'var(--sky)' }, { name: 'Defense', x: xs, y: D.d, color: 'var(--vio)' }];
      else {
        /* D1/T2: one Net line ending on the header number; no area fill (it closed to the plot floor, not to 0), the 0 line carries the reference */
        series = [{ name: 'Net', x: xs, y: ys }];
      }
      UI.line(ch, { series: series, area: false, xfmt: xf, yfmt: function (v) { return T.sg(v, 1); }, xticks: T.dayTicks, h: 236, refs: [{ y: 0, label: 'league avg' }] });
    }
    return { html: html, draw: draw };
  }

  /* four factors as league dot strips: right = better, this team's dot coloured by rank */
  var FF = [
    ['Offense', [['efg', 'Effective FG%', 'efg', 'shooting', 1], ['tov_pct', 'Turnover %', 'tov_pct', 'ball security', -1], ['orb_pct', 'Off. rebound %', 'orb_pct', 'offensive rebounding', 1], ['ftr', 'FT rate', 'ftr', 'getting to the line', 1]]],
    ['Defense', [['oefg', 'Opp. eFG%', 'efg', 'shot defence', -1], ['otov_pct', 'Opp. turnover %', 'tov_pct', 'forcing turnovers', 1], ['oorb_pct', 'Opp. off. reb %', 'orb_pct', 'the defensive glass', -1], ['oftr', 'Opp. FT rate', 'ftr', 'keeping teams off the line', -1]]]
  ];
  function fourFactors(t, L) {
    var A = aOf(t, L);
    if (!A) return UI.section({ label: 'Four factors', meta: asofL(L), body: needStats(L, 'four factors') });
    var all = [], tris = Object.keys(L.teams);
    var body = '<div class="ff8">' + FF.map(function (g, gi) {
      return '<h3>' + g[0] + (gi === 0 ? '<span>worse ← league → better</span>' : '') + '</h3>' + g[1].map(function (f) {
        var key = f[0], dir = f[4], v = A.adv[key], rk = A.rank[key], lg = L.lg[f[2]];
        var vals = tris.map(function (k) { return L.teams[k].adv[key]; }).filter(num), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
        var X = function (x) { var p = hi === lo ? 0.5 : (x - lo) / (hi - lo); return (dir > 0 ? p : 1 - p) * 92 + 4; };
        all.push({ rk: rk, name: f[3] });
        var dots = tris.filter(function (k) { return k !== t.tri && num(L.teams[k].adv[key]); }).map(function (k) { return '<i style="left:' + X(L.teams[k].adv[key]).toFixed(1) + '%" data-tip="' + k + ' ' + T.fx(L.teams[k].adv[key], 1) + '"></i>'; }).join('');
        var tone = rk <= 10 ? 'up' : rk > 20 ? 'dn' : '';
        return '<div class="fr"><span class="l">' + f[1] + '<small>league ' + T.fx(lg, 1) + '</small></span><span class="strip">' + dots + (num(lg) ? '<u style="left:' + X(lg).toFixed(1) + '%"></u>' : '') +
          (num(v) ? '<b class="' + tone + '" style="left:' + X(v).toFixed(1) + '%" data-tip="' + t.tri + ' ' + T.fx(v, 1) + ' ' + T.rank(rk) + '"></b>' : '') + '</span><span class="v">' + T.fx(v, 1) + '</span><span class="r">' + T.rk(rk, 30) + '</span></div>';
      }).join('');
    }).join('') + '</div>' +
      '<div class="ffx"><span>Box ORtg <b>' + T.fx(A.adv.ortg, 1) + '</b> ' + T.rank(A.rank.ortg) + '</span><span>DRtg <b>' + T.fx(A.adv.drtg, 1) + '</b> ' + T.rank(A.rank.drtg) + '</span><span>Pace <b>' + T.fx(A.adv.pace, 1) + '</b> ' + T.rank(A.rank.pace) + '</span></div>';
    var s = all.filter(function (x) { return x.rk; }).sort(function (a, b) { return a.rk - b.rk; }), best = s[0], worst = s[s.length - 1];
    var head = best ? 'Best at <b>' + best.name + '</b> ' + T.rank(best.rk) + '; weakest at <b>' + worst.name + '</b> ' + T.rank(worst.rk) + '.' : '';
    return UI.section({ label: 'Four factors <i>· vs the league</i>', meta: asofL(L), head: head, body: body });
  }

  /* T3: every remaining game, ribbon of win chances + list, toggles This week / This month / Rest of season */
  function nextUp(t, def, key) {
    var gs = schedule(t), asof = T.meta.asof, O = T.oddsNow && T.oddsNow();
    if (!gs.length) return { html: UI.section({ label: 'Next up', meta: UI.asof(asof), body: UI.empty('', 'No games left on the schedule in this build.') }), wire: function () { } };
    var END = { week: addDays(asof, 7), month: addDays(asof, 30), rest: '9999-99-99' }, LAB = { week: 'this week', month: 'in the next 30 days', rest: 'left' };
    var inR = function (g, k) { return g.date < END[k]; };
    var cnt = function (k) { return gs.filter(function (g) { return inR(g, k); }).length; };
    if (def === 'week' && cnt('week') < 3) def = cnt('month') ? 'month' : 'rest';
    function headFor(k) {
      var x = gs.filter(function (g) { return inR(g, k); }), fav = x.filter(function (g) { return g.p >= 0.5; }).length, ew = x.reduce(function (a, g) { return a + (g.p || 0); }, 0);
      var tough = x.filter(function (g) { return num(g.p); }).sort(function (a, b) { return a.p - b.p; })[0];
      if (!x.length) return 'No games ' + LAB[k] + '.';
      return 'Favoured in <b>' + fav + ' of ' + x.length + '</b> ' + LAB[k] + ', about <b>' + ew.toFixed(1) + ' wins</b>' + (tough && x.length > 1 ? '; toughest ' + (tough.home ? 'vs ' : 'at ') + '<b>' + tough.opp + '</b>.' : '.');
    }
    function row(g) {
      var href = T.GID[g.gid] ? T.href('game', [g.gid]) : null, p = g.p, on = T.vegas.on();
      var pc = num(p) ? '<s><i style="width:' + (p * 100).toFixed(1) + '%;background:' + (p >= 0.5 ? 'var(--up)' : 'var(--dn)') + '"></i></s><span class="' + (p >= 0.5 ? 'up' : '') + '">' + (on ? T.vegas.american(p) : T.pct(p)) + '</span>' : DASH;
      var tag = href ? 'a' : 'div';
      return '<' + tag + ' class="nxr"' + (href ? ' href="' + esc(href) + '"' : '') + ' data-tip="' + esc((g.home ? 'vs ' : 'at ') + (T.TM[g.opp] ? T.TM[g.opp].city + ' ' + T.TM[g.opp].name : g.opp) + (g.neutral ? ' (neutral site)' : '') + (num(p) ? ' · ' + T.pct(p) + ' to win' : '')) + '">' +
        '<span class="nd">' + esc(sd(g.date)) + '<small>' + esc(T.day(g.date, false).slice(0, 3)) + (g.utc ? ' ' + esc(T.tipET(g.utc)) : '') + '</small></span>' +
        '<span class="no"><span class="ha">' + (g.neutral ? 'n' : g.home ? 'vs' : '@') + '</span>' + UI.logo(g.opp, 24) + esc(g.opp) + '</span>' +
        '<span class="np">' + pc + '</span>' +
        '<span class="nl">' + lineCell(g, on) + '</span></' + tag + '>';
    }
    function lineCell(g, on) {
      if (!on || !num(g.m)) return esc(gLine(t, g));
      var h = T.vegas.half(gHome(t, g), gAway(t, g), g.home ? g.m : -g.m), L = -h.line;
      return esc(h.fav + ' ' + (L ? MINUS + (L % 1 ? L.toFixed(1) : String(L)) : 'PK')) + '<small>' + esc(h.price) + (num(g.tot) ? ' · ' + esc(T.vegas.total(g.tot)) : '') + '</small>';
    }
    function list(k) { var x = gs.filter(function (g) { return inR(g, k); }); return x.length ? '<div class="nx">' + x.map(row).join('') + '</div>' : UI.empty('', 'No games ' + LAB[k] + '.'); }
    /* ribbon */
    var lastM = '', mk = [];
    var rib = '<div class="rib" role="img" aria-label="' + esc('Win chance in each of the ' + gs.length + ' remaining games; the list below links every game') + '">' + gs.map(function (g, i) {
      var p = num(g.p) ? g.p : 0.5, ms = g.date.slice(0, 7) !== lastM; if (ms) { mk.push([i, mon(g.date)]); lastM = g.date.slice(0, 7); }
      var col = p >= 0.5 ? 'color-mix(in oklab, var(--up) ' + Math.round(45 + 110 * (p - 0.5)) + '%, var(--neu))' : 'color-mix(in oklab, var(--dn) ' + Math.round(45 + 110 * (0.5 - p)) + '%, var(--neu))';
      var href = T.GID[g.gid] ? T.href('game', [g.gid]) : null, tag = href ? 'a' : 'span';
      return '<' + tag + (href ? ' href="' + esc(href) + '" tabindex="-1"' : '') + ' aria-hidden="true" class="' + (ms && i ? 'ms ' : '') + (inR(g, def) ? 'sel' : '') + '" data-d="' + g.date + '" data-tip="' + esc(sd(g.date) + ' · ' + (g.home ? 'vs ' : '@ ') + g.opp + (num(g.p) ? ' · ' + T.pct(g.p) + ' · ' + gLine(t, g) : '')) + '"><i style="height:' + Math.max(4, p * 100).toFixed(1) + '%;background:' + col + (g.home ? '' : ';background-image:repeating-linear-gradient(135deg, transparent 0 3px, color-mix(in srgb, var(--pn) 40%, transparent) 3px 5px)') + '"></i></' + tag + '>';
    }).join('') + '</div><div class="ribx">' + mk.map(function (x) { return '<span style="left:' + (x[0] / gs.length * 100).toFixed(2) + '%">' + x[1] + '</span>'; }).join('') + '</div>' +
      '<div class="ribk"><span>bar height = chance to win · dashed line = 50%</span><span><i style="background:var(--up)"></i>favoured</span><span><i style="background:var(--dn)"></i>underdog</span><span><i style="background:var(--mu);background-image:repeating-linear-gradient(135deg, transparent 0 3px, var(--pn) 3px 5px)"></i>away</span>' + (T.vegas.on() ? '<span>' + T.vegas.tag() + ' moneyline · spread · total</span>' : '') + '</div>';
    var html = UI.section({ label: 'Next up <i>· ' + gs.length + ' games left</i>', meta: UI.asof(O && O.meta ? O.meta.asof : asof, 'model '), head: '<span data-nxh="' + key + '">' + headFor(def) + '</span>',
      right: UI.seg(key, def, [['week', 'This week'], ['month', 'This month'], ['rest', 'Rest of season']]), body: rib + '<div data-nxl="' + key + '">' + list(def) + '</div>' });
    function wire(el) {
      UI.onSeg(el, key, function (k) {
        var h = el.querySelector('[data-nxh="' + key + '"]'), l = el.querySelector('[data-nxl="' + key + '"]');
        if (h) h.innerHTML = headFor(k); if (l) l.innerHTML = list(k);
        el.querySelectorAll('.rib > [data-d]').forEach(function (c) { c.classList.toggle('sel', c.dataset.d < END[k]); });
      });
    }
    return { html: html, wire: wire };
  }

  /* playoff ladder from odds.js (with movement), else the Desk's seed odds */
  function ladder(t) {
    var OT = oddsT(t.tri), od = T.seedOdds(t);
    var rows = OT ? [['po', 'Playoffs', 'top six or through the play-in'], ['r2', 'Second round', 'wins a first-round series'], ['cf', 'Conference finals', ''], ['fin', 'Finals', ''], ['title', 'Title', '']].map(function (x) { return { l: x[1], tip: x[2], v: OT.now[x[0]], p: OT.prev ? OT.prev[x[0]] : null }; })
      : od ? [{ l: 'Top six', v: od.top6 }, { l: 'Play-in (7–10)', v: od.playin }, { l: 'Lottery (11–15)', v: od.out }] : [];
    if (!rows.length) return '';
    return '<div class="lad" style="--tc:' + T.color(t.tri) + '"><span class="h">Reaches</span><span class="h"></span><span class="h" style="text-align:right">Odds</span><span class="h" style="text-align:right">' + (OT ? 'Move' : '') + '</span>' + rows.map(function (r) {
      return '<span class="ll"' + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '>' + r.l + '</span><span class="lb"><i style="width:' + (Math.max(0, r.v) * 100).toFixed(2) + '%"></i></span><span class="lv">' + pctO(r.v) + '</span><span class="ld">' + (OT ? ppMove(r.v, r.p) : '') + '</span>';
    }).join('') + '</div>';
  }
  function oddsSection(t, big) {
    var OT = oddsT(t.tri), O = T.oddsNow && T.oddsNow(), od = T.seedOdds(t);
    if (!OT && !od) return UI.section({ label: 'Playoff odds', meta: UI.asof(T.meta.asof), body: UI.empty('', 'No season simulation in this build.') });
    var mode = 0, sp = OT ? OT.now.seeds.map(function (x) { return x / 1000; }) : od.p; sp.forEach(function (p, i) { if (p > sp[mode]) mode = i; });
    var head = OT ? 'Playoffs in <b>' + pctO(OT.now.po) + '</b> of simulated seasons; likeliest seed <b>' + T.ordinal(mode + 1) + '</b>, title <b>' + pctO(OT.now.title) + '</b>.'
      : 'Top six in <b>' + pctS(od.top6) + '</b> of simulated seasons; likeliest seed <b>' + T.ordinal(od.mode) + '</b>.';
    return UI.section({ label: 'Playoff odds', meta: UI.asof(O && O.meta ? O.meta.through : T.meta.asof, O ? 'results thru ' : 'sim '), head: head,
      body: ladder(t) + (OT ? '<p class="note">Move = change since before the last game day (' + esc(sd(O.meta.through)) + '), same simulations. ' + (big ? '' : '<a class="am" href="' + T.href('team', [t.tri, 'projections']) + '">Projections →</a>') + '</p>' : '') });
  }

  /* T4: depth chart — five position columns, Starters / Bench / Deep rows */
  /* Round 3 "fully healthy" minutes: a coach-style tight rotation (Andrew, 6 Dec). Players are ranked by their minutes
     when healthy (injured: roster r[4], his share when he plays; others: the largest of next-game share r[1], r[3] x r[4] and
     r[4] capped at his season MPG),
     then get the real rotation shape for their rank (L.lg.rot: every 2026-27 team-game's minutes sorted and scaled to 240,
     ~35 · 33 · 31 · 29 · 26 · 23 · 20 · 17 · 13 · 8 · 3 …) blended 3:1 with their own share for the top ten, and
     the top ten rescaled so the team sums to 240 (none above 44). The Desk's proportional refill (fillm) spreads healthy
     minutes over ~15 players, which no coach does. */
  var ROT0 = [35.3, 33.1, 31.0, 28.8, 26.3, 22.8, 19.7, 16.5, 13.1, 7.7, 3.1, 1.6, 0.8, 0.2, 0];
  var HCACHE = {};
  function isInj(t, r) { return !!((t.inj && t.inj[r[0]]) || r[5] === 1 || r[5] === 2); }
  function healthyMins(t) {
    var L = T.statsNow && T.statsNow(), rot = L && L.lg && L.lg.rot || ROT0;
    var key = t.tri + '|' + T.meta.built + '|' + (L && L.lg && L.lg.rot ? 'L' : '0'); if (HCACHE[key]) return HCACHE[key];
    var R = t.roster.map(function (r) {
      /* healthy but held out (low r[3], not on the injury report, e.g. Edey): his minutes if he plays, capped at this season's MPG (5+ games) */
      var p = L && L.players && L.players[r[0]], mpg = p && p.tot && p.tot[0] >= 5 ? p.tot[2] / p.tot[0] / 48 : 0;
      var inj = isInj(t, r), own = Math.min(1, Math.max(0, inj ? r[4] || 0 : Math.max(r[1] || 0, (r[3] || 0) * (r[4] || 0), Math.min(r[4] || 0, mpg))));
      return { pid: r[0], own: own * 48 };
    });
    R.sort(function (a, b) { return b.own - a.own; });
    R.forEach(function (x, k) { var tk = rot[k] || 0; x.m = k < 10 ? 0.75 * tk + 0.25 * Math.min(44, x.own) : tk; });
    for (var it = 0; it < 8; it++) {
      var top = R.slice(0, 10), tail = R.slice(10).reduce(function (a, x) { return a + x.m; }, 0), free = top.filter(function (x) { return x.m < 44; });
      var fix = top.reduce(function (a, x) { return a + (x.m >= 44 ? x.m : 0); }, 0), fs = free.reduce(function (a, x) { return a + x.m; }, 0);
      if (!fs) break; var f = (240 - tail - fix) / fs; if (Math.abs(f - 1) < 1e-6) break;
      free.forEach(function (x) { x.m = Math.min(44, x.m * f); });
    }
    var out = {}; R.forEach(function (x) { out[x.pid] = x.m; });
    return (HCACHE[key] = out);
  }
  function depthRows(t, L) {
    var seen = {}, out = [], HM = healthyMins(t);
    function add(pid, r) {
      if (seen[pid]) return; seen[pid] = 1;
      var p = T.P[pid], s = L && L.players[pid], x = injOf(t, pid, r ? r[5] : null);
      out.push({ pid: +pid, n: (r && r[8]) || nameOf(pid), min: r ? r[1] * 48 : 0, hmin: HM[pid] || 0, play: r ? r[3] : null, st: r ? r[5] : null, net: p ? T.net(p) : null, rk: p ? p.rank : null,
        pos: pos5(pid, L), ht: s && s.ht ? s.ht : null, inj: x, out: !!(x && /out|doubt/i.test(x.lab)) || (r && r[3] != null && r[3] < 0.35) });
    }
    t.roster.forEach(function (r) { add(r[0], r); });
    Object.keys(t.inj || {}).forEach(function (pid) { add(pid, null); });
    return out;
  }
  function permutations(n) { var out = []; (function go(a, rest) { if (!rest.length) { out.push(a); return; } rest.forEach(function (x, i) { go(a.concat([x]), rest.slice(0, i).concat(rest.slice(i + 1))); }); })([], Array.from({ length: n }, function (_, i) { return i; })); return out; }
  var PERM5 = null;
  /* Round 3: balance the columns. Each non-starter may sit at his listed spot or an adjacent one the export marks as
     eligible (L.dpos: [primary, [eligible], x], from size, the BPM position estimate and NBA.com's multi-position
     listing). Local search on  sum (slot - x)^2 + 0.3 off his listed spot  +  LAMBDA * sum over columns of n^2.
     ponytail: greedy single moves, fine for 25 players; swaps would only matter for much larger rosters. */
  var LAMBDA = 0.25;
  function posInfo(r, L) {
    var d = L && L.dpos && L.dpos[r.pid], p0 = POS.indexOf(r.pos);
    r.p0 = d ? d[0] : p0; r.el = d ? d[1].slice() : [p0]; r.x = d ? d[2] : p0 + 1; r.pc = d ? d[3] : null;
    if (r.el.indexOf(r.p0) < 0) r.el.push(r.p0);
  }
  /* the tooltip that shows how a player's 1.0-5.0 position is computed (export_stats.py depth_positions) */
  function posTip(r) {
    var c = r.pc, parts = [];
    if (!c) return 'Position ' + r.x.toFixed(1) + ' (1 = PG … 5 = C), from his listed position';
    if (c[1] != null) parts.push('Basketball-Reference ' + c[0] + ' = ' + c[1].toFixed(1) + ' (counted twice)');
    if (c[2] != null) parts.push('BPM 2.0 estimate ' + c[2].toFixed(1));
    if (c[3]) parts.push('height ' + Math.floor(c[3] / 12) + '-' + (c[3] % 12) + ' = ' + c[4].toFixed(1));
    if (c[1] == null && c[5]) parts.push('NBA.com ' + c[5]);
    return 'Position ' + r.x.toFixed(1) + ' (1 = PG … 5 = C) = weighted mean of ' + parts.join(', ') + '. Shown at ' + POS[r.slot] + '.';
  }
  function balance(starters, rest, L) {
    var cnt = [0, 0, 0, 0, 0];
    starters.forEach(function (s) { cnt[s.slot]++; });
    rest.forEach(function (r) { posInfo(r, L); r.slot = r.p0; cnt[r.slot]++; });
    function c(r, j) { var e = j + 1 - r.x; return e * e + (j === r.p0 ? 0 : 0.3); }
    for (var it = 0; it < 60; it++) {
      var moved = false;
      rest.forEach(function (r) {
        r.el.forEach(function (j) {
          if (j === r.slot) return;
          if (c(r, j) - c(r, r.slot) + LAMBDA * 2 * (cnt[j] - cnt[r.slot] + 1) < -1e-9) { cnt[r.slot]--; cnt[j]++; r.slot = j; moved = true; }
        });
      });
      if (!moved) break;
    }
  }
  var DEEPOPEN = /[?&]deep=1/.test(location.search);   // ?deep=1 opens the deep bench fold (screenshots)
  /* the data date, plus the game the minutes are for when that is a later day (t.asof is the next game's date) */
  function dcMeta(t) { var m = T.meta.asof; return UI.asof(m) + (t.asof && t.asof !== m ? ' <span class="asof">· for ' + esc(T.day(t.asof)) + '</span>' : ''); }
  var DCMODE = /[?&]dc=healthy/.test(location.search) ? 'healthy' : 'next';   // ?dc=healthy opens the healthy view (screenshots, links)
  function depth(t, L, mode) {
    mode = mode || DCMODE;
    var hl = mode === 'healthy';
    var all = depthRows(t, L);
    if (!all.length) return UI.section({ label: 'Depth chart', meta: UI.asof(t.asof || T.meta.asof), body: UI.empty('', 'No roster in this build.') });
    all.forEach(function (r) { r.m = hl ? r.hmin : r.min; r.gone = hl ? false : r.out; });
    all.sort(function (a, b) { return b.m - a.m || b.hmin - a.hmin || b.min - a.min; });
    var starters = all.filter(function (r) { return r.m >= 1 && !r.gone; }).slice(0, 5), rest = all.filter(function (r) { return starters.indexOf(r) < 0; });
    /* starters into five distinct slots: least minutes-weighted squared position distance (the bigger role keeps his spot, the smaller one flexes) */
    var cols = [[], [], [], [], []], bench = [[], [], [], [], []], deep = [[], [], [], [], []];
    if (starters.length === 5) {
      PERM5 = PERM5 || permutations(5);
      var best = null, bc = Infinity;
      starters.forEach(function (s) { posInfo(s, L); });
      PERM5.forEach(function (pm) { var c = 0; starters.forEach(function (s, i) { var d = s.x - 1 - pm[i]; c += s.m * d * d; }); if (c < bc) { bc = c; best = pm; } });
      starters.forEach(function (s, i) { s.slot = best[i]; cols[best[i]].push(s); });
    } else starters.forEach(function (s) { posInfo(s, L); s.slot = s.p0; cols[s.slot].push(s); });
    balance(starters, rest, L);
    rest.forEach(function (r) { (r.m >= 8 && !r.gone ? bench : deep)[r.slot].push(r); });
    bench.forEach(function (c) { c.sort(function (a, b) { return b.m - a.m; }); });
    deep.forEach(function (c) { c.sort(function (a, b) { return (a.gone - b.gone) || (b.m - a.m) || (b.hmin - a.hmin); }); });
    function card(r) {
      var href = T.phref(r.pid), tag = href ? 'a' : 'div', mf = Math.min(100, r.m / 48 * 100), hf = Math.min(100, r.hmin / 48 * 100);
      var tip = r.n + ' · ' + POSN[POS[r.slot]] + ' (position ' + r.x.toFixed(1) + ')' + (hl ? ' · ' + r.hmin.toFixed(1) + ' min when healthy' : ' · expected ' + r.min.toFixed(1) + ' min next game, ' + r.hmin.toFixed(1) + ' when healthy') + (num(r.net) ? ' · rating ' + T.sg(r.net, 1) : '') + (r.inj ? ' · ' + r.inj.lab + (r.inj.ret ? ', est. return ' + T.dayY(r.inj.ret) : '') : '');
      /* round 3: only players on the injury report read 'out' (and dim); healthy players outside the rotation keep their minutes */
      var hurt = r.gone && !!r.inj;
      var none = r.m < 0.5 && (hurt ? r.hmin < 0.5 : true);
      var lab = hurt ? (r.inj.ret ? 'back ~' + esc(sd(r.inj.ret)) : 'out') : none ? '<span class="z">&lt;1′</span>' : r.m.toFixed(0) + '′';
      return '<' + tag + ' class="dp' + (hurt ? ' out' : '') + '"' + (href ? ' href="' + esc(href) + '"' : '') + ' data-tip="' + esc(tip) + '">' + UI.face({ id: r.pid, n: r.n, t: t.tri }, 34, { logo: false, photo: true }) +
        '<span class="nm">' + esc(r.n) + (r.inj ? injTag(t, r.pid, r.st, true) : '') + '<i class="px" data-tip="' + esc(posTip(r)) + '">' + r.x.toFixed(1) + '</i>' + '</span>' +
        '<span class="mt"><span>' + lab + '</span>' + (none ? '' : '<span class="mb"><s style="width:' + mf.toFixed(1) + '%"></s>' + (!hl && hf > mf + 2 ? '<u style="left:' + hf.toFixed(1) + '%"></u>' : '') + '</span>') +
        (num(r.net) ? '<span class="' + T.cls(r.net) + '">' + T.sg(r.net, 1) + '</span>' : '') + '</span></' + tag + '>';
    }
    var g = '<div class="dc" style="--tc:' + T.color(t.tri) + '"><div class="c0 r0"></div>' + POS.map(function (p, i) { return '<div class="ph5 c' + (i + 1) + ' r0"><b>' + p + '</b><span>' + POSN[p] + '</span></div>'; }).join('');
    function rowH(row, ri) {
      var h = '<div class="rl c0 r' + (ri + 1) + '">' + row[0] + '<small>' + row[1] + '</small></div>';
      row[2].forEach(function (c, ci) { h += '<div class="cell c' + (ci + 1) + ' r' + (ri + 1) + '">' + c.map(card).join('') + '</div>'; });
      return h;
    }
    g += rowH(['Starters', hl ? 'healthy' : 'next game', cols], 0) + rowH(['Bench', '8+ min', bench], 1) + '</div>';
    /* round 3: the deep bench folds (DARKO style); its summary names whoever is injured so nobody important hides */
    var dAll = deep.reduce(function (a, c) { return a.concat(c); }, []), dHurt = dAll.filter(function (r) { return r.inj && /out|doubt/i.test(r.inj.lab); });
    if (dAll.length) g += '<details class="dcd"' + (DEEPOPEN ? ' open' : '') + '><summary>Deep bench · ' + dAll.length + (dHurt.length ? '<span>' + dHurt.length + ' injured: ' + esc(UI.list(dHurt.map(function (r) { return r.n; }))) + '</span>' : '<span>' + (hl ? 'under 8 min when healthy' : 'spot minutes') + '</span>') + '</summary>' +
      '<div class="dc" style="--tc:' + T.color(t.tri) + '">' + POS.map(function (p, i) { return '<div class="ph5 c' + (i + 1) + ' r0"><b>' + p + '</b></div>'; }).join('') + rowH(['Deep', hl ? 'under 8 min' : 'spot / out', deep], 2) + '</div></details>';
    var sMin = starters.reduce(function (a, r) { return a + r.m; }, 0);
    var isHurt = function (r) { return !!(r.inj && /out|doubt/i.test(r.inj.lab)); }, hurtN = all.filter(isHurt).length, idleN = all.filter(function (r) { return r.out && !isHurt(r); }).length;
    var back = starters.concat(bench.reduce(function (a, c) { return a.concat(c); }, [])).filter(function (r) { return r.out && r.inj; });
    var head = hl ? (back.length ? '<b>' + back.length + '</b> injured ' + (back.length === 1 ? 'player returns' : 'players return') + ' to the rotation; starters take <b>' + Math.round(sMin / 240 * 100) + '%</b> of the minutes.' : 'Nobody injured would crack the rotation; starters take <b>' + Math.round(sMin / 240 * 100) + '%</b> of the minutes.')
      : 'Starters take <b>' + Math.round(sMin / 240 * 100) + '%</b> of the minutes; ' + (hurtN ? '<b>' + hurtN + '</b> injured' : 'nobody injured') + (idleN ? ', <b>' + idleN + '</b> more outside the rotation.' : '.');
    return UI.section({ label: 'Depth chart <i>· ' + (hl ? 'fully healthy' : 'next game') + '</i>', meta: dcMeta(t), head: head,
      right: UI.seg('tmdc', mode, [['next', 'Next game'], ['healthy', 'Fully healthy']]),
      body: g + '<p class="note">' + (hl ? 'Bar = minutes in a tight healthy rotation: ranked by minutes when healthy, shaped like this season’s real rotations (about 35′ for the top player, 8′ for the tenth). ' : 'Bar = expected minutes next game (tick = minutes in the healthy rotation). ') + 'Number by each name = position from 1.0 (PG) to 5.0 (C), from Basketball-Reference’s listing, the BPM estimate and height (hover for the sum); players sit at any spot within one of it, placed to balance the columns. <a class="am" href="' + T.href('team', [t.tri, 'roster']) + '">Full roster →</a></p>' });
  }

  function overview(el, t, L, stops) {
    var m = T.meta, rs = logRows(t, L);
    var tr = trendSection(t);
    /* form */
    var f10 = rs.slice(-10), sk = streak(rs), w10 = f10.filter(function (r) { return r.won; }).length;
    var home = agg(rs.filter(function (r) { return r.home; })), away = agg(rs.filter(function (r) { return !r.home; })), close = agg(rs.filter(function (r) { return Math.abs(r.mg) <= 5; })), all = agg(rs), l10 = agg(f10);
    var fh = rs.length ? 'Won <b>' + w10 + ' of the last ' + f10.length + '</b>' + (sk && sk.k >= 2 ? ', ' + (sk.won ? 'won' : 'lost') + ' <b>' + sk.k + ' straight</b>' : '') + '; margin <b class="' + T.cls(l10.mg) + '">' + T.sg(l10.mg, 1) + '</b> in that run.' : 'No games played yet.';
    var formBody = rs.length ? UI.form(f10.map(function (r) { return { won: r.won, us: r.pts, them: r.opp_pts, home: r.home, opp: r.opp, date: r.date, href: r.gid ? T.href('game', [r.gid]) : null }; })) +
      '<div class="ffx"><span>Home <b>' + home.wl + '</b> <span class="' + T.cls(home.mg) + '">' + T.sg(home.mg, 1) + '</span></span><span>Away <b>' + away.wl + '</b> <span class="' + T.cls(away.mg) + '">' + T.sg(away.mg, 1) + '</span></span><span>Within 5 pts <b>' + close.wl + '</b></span><span><b>' + T.fx(all.ppg, 1) + '</b> scored · <b>' + T.fx(all.opg, 1) + '</b> allowed</span></div>' +
      '<div id="tm-mg" style="margin-top:14px"></div>' + UI.legend([['Margin by game', 'var(--up)'], ['5-game average', 'var(--am)']]) : UI.empty('', 'No results yet.');
    var form = UI.section({ label: 'Form <i>· margin by game</i>', meta: UI.asof(rs.length ? rs[rs.length - 1].date : m.wl_thru, 'thru '), head: fh, body: formBody });
    var nx = nextUp(t, 'week', 'tmnx');
    /* round 3: rating and outlook, then who plays, then how they play, then the schedule (DARKO / Dunks & Threes order) */
    el.innerHTML = '<div class="g2">' + tr.html + oddsSection(t, false) + '</div><div id="tm-dc">' + depth(t, L) + '</div><div class="g2">' + form + fourFactors(t, L) + '</div>' + nx.html;
    UI.onSeg(el, 'tmdc', function (v) { DCMODE = v; var box = el.querySelector('#tm-dc'); if (box) box.innerHTML = depth(t, L, v); });
    el.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('dcd')) DEEPOPEN = e.target.open; }, true);
    var mode = 'net';
    tr.draw(el, mode);
    UI.onSeg(el, 'tmtr', function (v) { mode = v; tr.draw(el, mode); });
    nx.wire(el);
    var mgel = el.querySelector('#tm-mg');
    if (mgel) stops.push(UI.mount(mgel, function (w) {
      return UI.vbars({ values: rs.map(function (r) { return r.mg; }), labels: rs.map(function (r) { return r.opp; }), hrefs: rs.map(function (r) { return r.gid ? T.href('game', [r.gid]) : null; }),
        tips: rs.map(function (r) { return (r.won ? 'W ' : 'L ') + r.pts + '–' + r.opp_pts + (r.home ? ' vs ' : ' @ ') + r.opp + ' · ' + sd(r.date); }), avg: roll(rs.map(function (r) { return r.mg; }), 5), tone: 'sign', fmt: function (v) { return T.sg(v, 0); }, w: w, h: 140 });
    }));
  }

  /* ---------- Roster (T5) ---------- */
  function roster(el, t, L, stops) {
    var m = T.meta, A = aOf(t, L), seen = {}, rows = [], HM = healthyMins(t);
    t.roster.forEach(function (r) { seen[r[0]] = 1; rows.push(row(r[0], r[8] || nameOf(r[0]), T.P[r[0]], L && L.players[r[0]], r)); });
    if (L) Object.keys(L.players).forEach(function (pid) { var s = L.players[pid]; if (s.t === t.tri && !seen[pid]) { seen[pid] = 1; rows.push(row(+pid, s.n, T.P[pid], s, null)); } });
    Object.keys(t.inj || {}).forEach(function (pid) { if (!seen[pid]) { seen[pid] = 1; rows.push(row(+pid, nameOf(pid), T.P[pid], L && L.players[pid], null)); } });
    rows = rows.filter(function (r) { return T.known(r.pid) || r.min; });
    function row(pid, n, p, s, r) {
      var gp = s ? s.tot[C.gp] : 0, pg = function (k) { return gp ? s.tot[C[k]] / gp : null; };
      return { pid: pid, n: n, pos: pos5(pid, L), age: p && p.age ? p.age : null, ht: s && s.ht ? s.ht : null, min: r ? r[1] * 48 : null, hmin: r ? HM[pid] || 0 : null, play: r ? r[3] : null, st: r ? r[5] : null,
        net: p ? T.net(p) : null, rk: p ? p.rank : null,
        gp: gp || null, mpg: pg('min'), ppg: pg('pts'), rpg: pg('reb'), apg: pg('ast'), ts: s && s.tot[C.fga] >= 20 ? s.adv.ts : null, fg3: s && s.tot[C.tpa] >= 15 ? s.adv.fg3 : null,
        pts: s ? s.tot[C.pts] : 0, fga: s ? s.tot[C.fga] : 0, other: s && s.t !== t.tri };
    }
    /* round 3: where the rating comes from (DARKO-style build-up): each rotation player's expected share of the floor
       next game x his rating; the sum is close to the team's net rating. Expected minutes themselves live in the roster's
       Next game column and on the depth chart. */
    var rot = rows.filter(function (r) { return r.min != null && r.min >= 1; }).sort(function (a, b) { return (b.min || 0) - (a.min || 0); });
    /* the Desk's team rating is sum(share x rating) centred on the league mean, so each minute is valued against the
       league's average minute (lgMin): the bars then add up to the team's net rating */
    var lgMin = lgMinute();
    rot.forEach(function (r) { r.ctb = num(r.net) ? r.min / 48 * (r.net - lgMin) : null; });
    var ctbS = rot.reduce(function (a, r) { return a + (r.ctb || 0); }, 0), bench5 = rot.slice(5).reduce(function (a, r) { return a + (r.ctb || 0); }, 0);
    var topC = rot.filter(function (r) { return num(r.ctb); }).sort(function (a, b) { return b.ctb - a.ctb; })[0];
    var head1 = topC ? '<b>' + esc(topC.n) + '</b> adds the most (' + T.sg(topC.ctb, 1) + ')' + (rot.length > 5 ? '; the bench nets <b class="' + T.cls(bench5) + '">' + T.sg(bench5, 1) + '</b>.' : '.') : 'No rated rotation in this build.';
    var mxC = Math.max(1.5, Math.max.apply(null, rot.map(function (r) { return num(r.ctb) ? Math.abs(r.ctb) : 0; })));
    var build = rot.length ? UI.hbars({ rows: rot.map(function (r) {
      return { label: r.n, lead: UI.face({ id: r.pid, n: r.n, t: t.tri }, 22, { logo: false }), href: T.phref(r.pid), v: r.ctb,
        txt: num(r.ctb) ? '<span class="' + T.cls(r.ctb) + '">' + T.sg(r.ctb, 1) + '</span><span class="bx">' + r.min.toFixed(0) + '′ · ' + T.sg(r.net, 1) + '</span>' : '<span class="dim">' + DASH + '</span><span class="bx">' + r.min.toFixed(0) + '′ · no rating</span>',
        tip: r.n + ': ' + r.min.toFixed(1) + ' expected minutes next game ÷ 48 × (rating ' + (num(r.net) ? T.sg(r.net, 1) : DASH) + ' − league average minute ' + T.sg(lgMin, 1) + ')' + (r.hmin > r.min + 1 ? ' · ' + r.hmin.toFixed(1) + ' min when healthy' : '') };
    }), tone: 'sign', min: -mxC, max: mxC }) +
      '<div class="ffx bsum"><span>Sum <b class="' + T.cls(ctbS) + '">' + T.sg(ctbS, 1) + '</b></span>' + (t.r && num(t.r[0]) ? '<span>team net <b class="' + T.cls(t.r[0]) + '">' + T.sg(t.r[0], 1) + '</b> ' + T.rank(t.rank) + '</span>' : '') + '</div>' +
      '<p class="note">Each bar: expected minutes next game ÷ 48 × his rating above the league’s average minute (' + T.sg(lgMin, 1) + ' per 100); the bars add up to the team rating. Text: minutes · rating.</p>' : UI.empty('', 'No rotation in this build.');
    /* injuries: one slim line each, under the build-up */
    var injs = Object.keys(t.inj || {}).map(function (pid) { var r = rows.filter(function (x) { return String(x.pid) === pid; })[0]; var x = injOf(t, pid); return { pid: pid, n: r ? r.n : nameOf(pid), x: x, lost: r && r.hmin != null ? Math.max(0, r.hmin - (r.min || 0)) : 0, net: r ? r.net : null }; }).sort(function (a, b) { return b.lost - a.lost; });
    var lost = injs.reduce(function (a, b) { return a + b.lost; }, 0);
    var injBody = injs.length ? '<h3 class="injh">Injury report<span>' + injs.length + ' listed · about ' + Math.round(lost) + ' healthy minutes missing' + (m.report ? ' · report ' + esc(m.report) : '') + '</span></h3><div class="inj2">' + injs.map(function (j) {
      return '<div class="ir2">' + UI.face({ id: +j.pid, n: j.n, t: t.tri }, 22, { logo: false }) + '<span class="inm">' + T.plink(j.pid, j.n) + ' <span class="tag ' + j.x.cls + '" data-tip="' + esc(j.x.lab) + '">' + esc(injShort(j.x.lab)) + '</span></span>' +
        '<span class="ip ' + (j.x.p != null && j.x.p < 0.5 ? 'dn' : '') + '">' + (j.x.p != null ? T.pct(j.x.p) + ' to play' : '') + '</span><span class="iret">' + (j.x.ret ? 'back ~' + esc(sd(j.x.ret)) : 'no date') + '</span></div>';
    }).join('') + '</div>' : '<p class="note">Nobody on the injury report.</p>';
    var s1 = UI.section({ label: 'Rotation <i>· where the rating comes from</i>', meta: dcMeta(t), head: head1, body: '<div class="bld">' + build + '</div>' + injBody });
    /* grouped roster: league heat domains from qualified players */
    var Q = L ? Object.keys(L.players).map(function (k) { return L.players[k]; }).filter(function (s) { return s.tot[C.gp] >= 10 && s.tot[C.min] / s.tot[C.gp] >= 15; }) : [];
    var dom = function (f) { var a = Q.map(f); return [q(a, 0.05), q(a, 0.5), q(a, 0.95)]; };
    var DM = Q.length ? { ppg: dom(function (s) { return s.tot[C.pts] / s.tot[C.gp]; }), rpg: dom(function (s) { return s.tot[C.reb] / s.tot[C.gp]; }), apg: dom(function (s) { return s.tot[C.ast] / s.tot[C.gp]; }), ts: dom(function (s) { return s.adv.ts; }), fg3: dom(function (s) { return s.tot[C.tpa] >= 40 ? s.adv.fg3 : null; }) } : {};
    var nP = (T.H.players || []).length || 500;
    var SEQ = { ppg: 1, rpg: 1, apg: 1 };
    function hc(k, v, d) { var dm = DM[k], st = dm && num(v) ? (SEQ[k] ? UI.heat(v, [0, dm[2]], { max: 34 }) : UI.heat(v, dm, { max: 34 })) : ''; return '<td class="n ht" style="' + st + '">' + (num(v) ? T.fx(v, d == null ? 1 : d) : '<span class="dim">' + DASH + '</span>') + '</td>'; }
    function line(r, rest) {
      /* round 3: a trend line only with 10+ daily points of his own (no flat lines drawn from priors) */
      var href = T.phref(r.pid), sp = playerDaily(r.pid), spark = sp && sp.length >= 10 && r.gp ? T.spark(sp.slice(-30), { w: 64, h: 16, base: 0 }) : '<span class="dim">' + DASH + '</span>';
      var meta = [r.age ? T.fx(r.age, 1) + ' yrs' : '', htStr(r.ht), r.gp ? r.gp + ' GP' : 'no games', rest ? r.pos : ''].filter(Boolean).join(' · ');
      var mn = r.min == null || r.min < 1 ? '<span class="dim">' + DASH + '</span>' : r.min.toFixed(1) + '<span class="mnb"><i style="width:' + Math.min(100, r.min / 48 * 100).toFixed(1) + '%"></i>' + (r.hmin && r.hmin > r.min + 1 ? '<u style="left:' + Math.min(100, r.hmin / 48 * 100).toFixed(1) + '%"></u>' : '') + '</span>';
      var rt = num(r.net) ? '<span class="rtb">' + divBar(r.net, 6) + '<span class="' + T.cls(r.net, 0.05) + '">' + T.sg(r.net, 1) + '</span>' + T.rk(r.rk, nP) + '</span>' : '<span class="dim">' + DASH + '</span>';
      return '<tr' + (href ? ' data-href="' + esc(href) + '"' : '') + '><td><span class="pl2">' + UI.face({ id: r.pid, n: r.n, t: t.tri }, 34, { logo: false }) + '<span>' + T.plink(r.pid, r.n) + injTag(t, r.pid, r.st) + (r.other ? ' <span class="mu sm" data-tip="Season numbers include another team">*</span>' : '') + '<small>' + esc(meta) + '</small></span></span></td>' +
        '<td class="n">' + mn + '</td><td>' + rt + '</td><td>' + spark + '</td>' + hc('ppg', r.ppg) + hc('rpg', r.rpg) + hc('apg', r.apg) + hc('ts', r.ts) + hc('fg3', r.fg3) + '</tr>';
    }
    /* round 3: players without NBA minutes (no games, under a minute next game) fold below the position groups */
    var active = rows.filter(function (r) { return r.gp || (r.min != null && r.min >= 1); }), idle = rows.filter(function (r) { return active.indexOf(r) < 0; });
    idle.sort(function (a, b) { return POS.indexOf(a.pos) - POS.indexOf(b.pos) || (b.hmin || 0) - (a.hmin || 0); });
    var body = '<div class="tw"><table class="grid rg"><thead><tr><th>Player</th><th class="n" data-tip="Expected minutes next game; tick = minutes when healthy">Next game</th><th data-tip="Points per 100 possessions vs average; rank among all rated players">Rating</th><th data-tip="Daily rating, last 30 days">Trend</th><th class="n">PTS</th><th class="n">REB</th><th class="n">AST</th><th class="n">TS%</th><th class="n">3P%</th></tr></thead><tbody>' +
      POS.map(function (p) {
        var g = active.filter(function (r) { return r.pos === p; }).sort(function (a, b) { return (b.min || 0) - (a.min || 0) || (b.mpg || 0) - (a.mpg || 0); });
        if (!g.length) return '';
        var mins = g.reduce(function (a, r) { return a + (r.min || 0); }, 0);
        return '<tr class="gh"><td colspan="9"><b>' + p + '</b><span>' + POSN[p] + 's · ' + g.length + ' · ' + Math.round(mins) + ' min next game</span></td></tr>' + g.map(function (r) { return line(r); }).join('');
      }).join('') + '</tbody>' +
      (idle.length ? '<tbody><tr class="gh"><td colspan="9"><button type="button" class="rmore" aria-expanded="false" aria-controls="tm-idle">Show ' + idle.length + ' more without NBA minutes</button></td></tr></tbody><tbody id="tm-idle" hidden>' + idle.map(function (r) { return line(r, true); }).join('') + '</tbody>' : '') +
      '</table></div>';
    var rated = rows.filter(function (r) { return num(r.net) && r.min >= 10; }), avgNet = mean(rated.map(function (r) { return r.net; }));
    var topS = rows.filter(function (r) { return r.gp >= 5; }).sort(function (a, b) { return (b.ppg || 0) - (a.ppg || 0); })[0];
    var head2 = topS ? '<b>' + esc(topS.n) + '</b> leads with <b>' + T.fx(topS.ppg, 1) + '</b> points a game' + (avgNet != null ? '; regulars average <b class="' + T.cls(avgNet) + '">' + T.sg(avgNet, 1) + '</b>.' : '.') : 'No box scores yet.';
    var s2 = UI.section({ label: 'Roster <i>· ' + rows.length + ' players by position</i>', meta: UI.asof(m.asof, 'ratings ') + (L ? ' · ' + asofL(L) : ''), head: head2,
      body: body + '<div class="ffx" style="margin-top:12px"><span>Per game, 2026-27' + (L ? '' : ' (stats/ not loaded)') + '.</span>' + (DM.ppg ? '<span>PTS · REB · AST ' + UI.heatLegend([0, 1], { max: 34 }, function (v) { return v ? 'league top' : '0'; }) + '</span><span>TS% · 3P% ' + UI.heatLegend([-1, 0, 1], { max: 34 }, function (v) { return v < 0 ? 'below' : 'above league'; }) + '</span>' : '') + '</div>' });
    el.innerHTML = s1 + s2;
    var more = el.querySelector('.rmore'), idleB = el.querySelector('#tm-idle');
    if (more && idleB) more.addEventListener('click', function () { var open = idleB.hidden; idleB.hidden = !open; more.setAttribute('aria-expanded', String(open)); more.textContent = open ? 'Hide the ' + idle.length + ' without NBA minutes' : 'Show ' + idle.length + ' more without NBA minutes'; });
  }

  /* ---------- Game log ---------- */
  var STATS = [['mg', 'Margin'], ['pts', 'Points'], ['opp_pts', 'Allowed'], ['ortg', 'ORtg'], ['drtg', 'DRtg'], ['net', 'Net'], ['pace', 'Pace']];
  /* T7: splits as grouped paired bars (win % | margin) */
  function splits(t, rs, L) {
    var opp = function (r) { return T.TM[r.opp]; };
    var B = [
      ['Venue', [['Home', rs.filter(function (r) { return r.home; }), 'at home'], ['Away', rs.filter(function (r) { return !r.home; }), 'on the road']]],
      ['Opponent', [['vs .500 or better', rs.filter(function (r) { var o = opp(r); return o && wpct(o) >= 0.5; }), 'vs winning teams'], ['vs losing teams', rs.filter(function (r) { var o = opp(r); return o && wpct(o) != null && wpct(o) < 0.5; }), 'vs losing teams']]],
      ['Rest', [['Back-to-back', rs.filter(function (r) { return r.rest === 0; }), 'on back-to-backs'], ['One day off', rs.filter(function (r) { return r.rest === 1; }), 'on one day of rest'], ['Two+ days off', rs.filter(function (r) { return r.rest >= 2; }), 'on two+ days of rest']]],
      ['Conference', [['vs East', rs.filter(function (r) { var o = opp(r); return o && o.conf === 'E'; })], ['vs West', rs.filter(function (r) { var o = opp(r); return o && o.conf === 'W'; })]]],
      ['Finish', [['Within 5 points', rs.filter(function (r) { return Math.abs(r.mg) <= 5; })], ['Decided by 6–14', rs.filter(function (r) { return Math.abs(r.mg) > 5 && Math.abs(r.mg) < 15; })], ['By 15 or more', rs.filter(function (r) { return Math.abs(r.mg) >= 15; })]]]
    ];
    var months = {}; rs.forEach(function (r) { var k = r.date.slice(0, 7); (months[k] = months[k] || []).push(r); });
    B.push(['Month', Object.keys(months).sort().map(function (k) { return [mon(k + '-01'), months[k], 'in ' + mon(k + '-01')]; }).concat([['Last 10', rs.slice(-10)]])]);
    var allA = agg(rs), cand = [], mx = 6;
    B.forEach(function (b) { b[1].forEach(function (x) { x.a = agg(x[1]); if (x.a.gp && Math.abs(x.a.mg) > mx) mx = Math.abs(x.a.mg); if (x.a.gp >= 4 && b[0] !== 'Finish' && x[0] !== 'Last 10') cand.push({ lab: x[2] || x[0], a: x.a }); }); });
    mx = Math.min(20, Math.ceil(mx));
    cand.sort(function (a, b) { return b.a.mg - a.a.mg; });
    var b0 = cand[0], b1 = cand[cand.length - 1];
    var head = b0 && b1 && b0 !== b1 ? 'Best <b>' + b0.lab + '</b> (' + b0.a.wl + ', ' + T.sg(b0.a.mg, 1) + '); worst <b>' + b1.lab + '</b> (' + b1.a.wl + ', ' + T.sg(b1.a.mg, 1) + ').' : '';
    var body = '<div class="spl">' + B.map(function (b) {
      return '<div class="spb"><h3>' + b[0] + '<span>W-L</span><span>Win %</span><span>Margin / game</span></h3>' + b[1].map(function (x) {
        var a = x.a, wp = a.gp ? a.w / a.gp : null;
        var tip = x[0] + ': ' + a.wl + (a.gp ? ' · ' + T.fx(a.ppg, 1) + '–' + T.fx(a.opg, 1) + (num(a.net) ? ' · ORtg ' + T.fx(a.ortg, 1) + ', DRtg ' + T.fx(a.drtg, 1) : '') : '');
        return '<div class="spr' + (x[0] === 'Last 10' ? ' ref' : '') + '" data-tip="' + esc(tip) + '"><span class="sl">' + esc(x[0]) + '<small>' + a.gp + ' gp</small></span><span class="sw">' + (a.gp ? a.wl : DASH) + '</span>' +
          '<span class="sb">' + (wp != null ? '<i style="width:' + (wp * 100).toFixed(1) + '%"></i>' : '') + '</span>' +
          '<span class="sm2">' + (a.gp ? divBar(a.mg, mx) + '<b class="' + T.cls(a.mg) + '">' + T.sg(a.mg, 1) + '</b>' : '<s></s><b class="dim">' + DASH + '</b>') + '</span></div>';
      }).join('') + '</div>';
    }).join('') + '</div><p class="note">Win % bar: tick = .500. Margin bars run ±' + mx + ' points. Season: ' + allA.wl + ', ' + T.sg(allA.mg, 1) + ' a game. Rest = days off before the game.</p>';
    return UI.section({ label: 'Splits', meta: asofL(L), head: head, body: body });
  }
  function gamelog(el, t, L, stops, ctx) {
    var rs = logRows(t, L), m = T.meta;
    if (!rs.length) { el.innerHTML = UI.section({ label: 'Game log', meta: UI.asof(m.wl_thru, 'thru '), body: UI.empty('No games yet', 'This team has not played a 2026-27 game in this build.') }); return; }
    var all = agg(rs), l5 = agg(rs.slice(-5)), hasR = rs.some(function (r) { return num(r.ortg); });
    var head = (all.mg >= 0 ? 'Outscores opponents by <b class="up">' : 'Outscored by <b class="dn">') + T.fx(Math.abs(all.mg), 1) + '</b> a game' + (rs.length >= 8 ? '; the last five average <b class="' + T.cls(l5.mg) + '">' + T.sg(l5.mg, 1) + '</b>.' : '.');
    var ST = { k: 'mg', ha: 'all', wl: 'all', n: 'all' };
    var chartS = UI.section({ label: 'Results <i>· by game</i>', meta: UI.asof(rs[rs.length - 1].date, 'thru '), head: head,
      right: UI.seg('tmstat', 'mg', STATS.filter(function (s) { return hasR || ['mg', 'pts', 'opp_pts'].indexOf(s[0]) >= 0; })), body: '<div id="tm-vb"></div>' + UI.legend([['5-game average', 'var(--am)'], ['Season average', 'var(--tx2)', 'dash']]) });
    function filt() {
      var x = rs.filter(function (r) { return (ST.ha === 'all' || (ST.ha === 'h') === r.home) && (ST.wl === 'all' || (ST.wl === 'w') === r.won); });
      return ST.n === 'all' ? x : x.slice(-+ST.n);
    }
    var mx = Math.max.apply(null, rs.map(function (r) { return Math.abs(r.mg); }).concat([10]));
    var cols = [
      { k: 'i', l: 'G', num: true, d: 0, cls: 'mu' },
      { k: 'date', l: 'Date', fmt: function (v) { return '<span class="mono sm">' + esc(sd(v)) + '</span>'; } },
      { k: 'opp', l: 'Opponent', fmt: function (v, r) { return '<span class="opc"><span class="ha">' + (r.home ? 'vs' : '@') + '</span>' + UI.team(v, { px: 20, name: false }) + '</span>'; } },
      { k: 'won', l: 'Result', get: function (r) { return r.mg; }, fmt: function (v, r) { return '<span class="res ' + (r.won ? 'w' : 'l') + '">' + (r.won ? 'W' : 'L') + '</span><span class="mono">' + r.pts + '–' + r.opp_pts + '</span>'; } },
      { k: 'mg', l: 'Margin', num: true, fmt: function (v) { return '<span class="' + T.cls(v) + '">' + T.sg(v, 0) + '</span>' + mgBar(v, mx); } },
      { k: 'rec', l: 'Record', cls: 'mono mu', nosort: true }
    ];
    if (hasR) cols = cols.concat([{ k: 'ortg', l: 'ORtg', num: true, heat: { mid: L ? L.lg.ortg : null, max: 22 }, tip: 'Points scored per 100 possessions' }, { k: 'drtg', l: 'DRtg', num: true, heat: { mid: L ? L.lg.ortg : null, inv: true, max: 22 }, tip: 'Points allowed per 100 possessions (lower is better)' }, { k: 'pace', l: 'Pace', num: true }]);
    cols.push({ k: 'top', l: 'Top scorer', nosort: true, fmt: function (v) { return v ? T.plink(v[0], v[1]) + ' <span class="mono mu">' + v[2] + '</span>' : '<span class="dim">' + DASH + '</span>'; } });
    var tblS = UI.section({ label: 'Game log <i>· ' + rs.length + ' games</i>', meta: asofL(L), head: 'Record <b>' + all.wl + '</b>' + (hasR ? '; <b>' + T.fx(all.ortg, 1) + '</b> scored and <b>' + T.fx(all.drtg, 1) + '</b> allowed per 100.' : '.'),
      right: '<span class="ctl">' + UI.seg('tmha', 'all', [['all', 'All'], ['h', 'Home'], ['a', 'Away']]) + UI.seg('tmwl', 'all', [['all', 'All'], ['w', 'W'], ['l', 'L']]) + UI.seg('tmn', 'all', [['all', 'Season'], ['10', 'L10'], ['5', 'L5']]) + '</span>',
      body: UI.table({ id: 'tm-log', cols: cols, rows: rs.slice(), sort: 'i', asc: false, href: function (r) { return r.gid ? T.href('game', [r.gid]) : null; } }) });
    el.innerHTML = chartS + tblS + splits(t, rs, L);
    var vb = el.querySelector('#tm-vb'), stopV = null;
    function drawV() {
      if (stopV) stopV();
      var k = ST.k, vals = rs.map(function (r) { return r[k]; }), avg = mean(vals), lab = STATS.filter(function (s) { return s[0] === k; })[0][1];
      var tone = k === 'mg' || k === 'net' ? 'sign' : k === 'pts' || k === 'ortg' ? 'ref' : '';
      stopV = UI.mount(vb, function (w) {
        return UI.vbars({ values: vals, labels: rs.map(function (r) { return sd(r.date); }), hrefs: rs.map(function (r) { return r.gid ? T.href('game', [r.gid]) : null; }),
          tips: rs.map(function (r) { return lab + ' ' + (k === 'mg' || k === 'net' ? T.sg(r[k], 1) : T.fx(r[k], k === 'pts' || k === 'opp_pts' ? 0 : 1)) + ' · ' + (r.won ? 'W ' : 'L ') + r.pts + '–' + r.opp_pts + (r.home ? ' vs ' : ' @ ') + r.opp + ' · ' + sd(r.date); }),
          avg: roll(vals.map(function (v) { return num(v) ? v : 0; }), 5), ref: avg, refLabel: 'AVG ' + (k === 'mg' || k === 'net' ? T.sg(avg, 1) : T.fx(avg, 1)), tone: tone,
          fmt: function (v) { return k === 'mg' || k === 'net' ? T.sg(v, 0) : T.fx(v, 0); }, w: w, h: 220 });
      });
    }
    drawV(); stops.push(function () { if (stopV) stopV(); });
    UI.onSeg(el, 'tmstat', function (v) { ST.k = v; drawV(); });
    UI.onSeg(el, 'tmha', function (v) { ST.ha = v; UI.tableRows('tm-log', filt()); });
    UI.onSeg(el, 'tmwl', function (v) { ST.wl = v; UI.tableRows('tm-log', filt()); });
    UI.onSeg(el, 'tmn', function (v) { ST.n = v; UI.tableRows('tm-log', filt()); });
    var withG = rs.filter(function (r) { return r.gid; });
    if (withG.length) Promise.all(withG.map(function (r) { return T.statsG(r.gid).catch(function () { return null; }); })).then(function (gs) {
      if (!T.active(el)) return;
      gs.forEach(function (g, i) { var b = g && g.box && g.box[t.tri]; if (!b || !b.length) return; var top = b.slice().sort(function (x, y) { return y[4] - x[4]; })[0]; withG[i].top = [top[0], top[1], top[4]]; });
      UI.tableRows('tm-log', filt());
    });
  }

  /* ---------- Shooting ---------- */
  var DBINS = [[0, 3, '0–3'], [3, 6, '3–6'], [6, 10, '6–10'], [10, 14, '10–14'], [14, 18, '14–18'], [18, 22, '18–22'], [22, 25, '22–25'], [25, 28, '25–28'], [28, 99, '28+']];
  /* round 3: one paired grid per zone (own | allowed): share of FGA as a bar, FG%, and FG% vs league as a diverging bar
     (allowed side inverted: green = opponents held below league). Replaces the diet strips and the chip row (G2). */
  function zoneGrid(A, lg) {
    var zo = UI.zones(A.zone, lg), za = UI.zones(A.ozone, lg);
    var to = zo.reduce(function (a, z) { return a + z.fga; }, 0) || 1, ta = za.reduce(function (a, z) { return a + z.fga; }, 0) || 1;
    var mx = Math.max.apply(null, zo.map(function (z) { return z.fga / to; }).concat(za.map(function (z) { return z.fga / ta; })));
    function side(z, tot, inv) {
      var sh = z.fga / tot, fg = z.fga ? z.fgm / z.fga : null, d = fg != null && num(z.lg) ? (fg - z.lg) * 100 : null, g = d == null ? null : inv ? -d : d;
      var tip = z.label + ' · ' + (inv ? 'opponents ' : '') + z.fgm + '/' + z.fga + ' (' + T.pct(sh) + ' of ' + (inv ? 'shots allowed' : 'its shots') + ')' + (num(z.lg) ? ' · league ' + T.pct(z.lg, 1) : '');
      return '<span class="zs' + (inv ? ' za' : '') + '" data-tip="' + esc(tip) + '"><s><i style="width:' + (sh / mx * 100).toFixed(1) + '%"></i></s><b>' + Math.round(sh * 100) + '%</b></span>' +
        '<span class="zf">' + (fg == null ? DASH : T.pct(fg, 1)) + '</span>' +
        '<span class="zd">' + (g == null ? '<s></s><b class="dim">' + DASH + '</b>' : '<s><i class="' + (g >= 0 ? 'up' : 'dn') + '" style="' + (d >= 0 ? 'left:50%' : 'right:50%') + ';width:' + (Math.min(1, Math.abs(d) / 10) * 50).toFixed(1) + '%"></i></s><b class="' + T.cls(g, 0.05) + '">' + T.sg(d, 1) + '</b>') + '</span>';
    }
    return '<div class="zg"><span class="zh"></span><span class="zh zg1">Own shots</span><span class="zh zg2">Allowed</span>' +
      '<span class="zc">Zone</span><span class="zc">Share</span><span class="zc r">FG%</span><span class="zc c">vs league</span><span class="zc za">Share</span><span class="zc r">Opp FG%</span><span class="zc c">vs league</span>' +
      zo.map(function (z, i) { return '<span class="zl">' + esc(z.label.replace('Above-break 3', 'Above break 3')) + '</span>' + side(z, to, false) + side(za[i], ta, true); }).join('') + '</div>';
  }
  function distPairs(dO, dD) {
    var mx = Math.max.apply(null, dO.concat(dD).concat([1])), H = function (v) { return (v / mx * 100).toFixed(1) + '%'; };
    return '<div class="dpr">' + DBINS.map(function (b, j) {
      return '<div class="c" data-tip="' + esc(b[2] + ' ft · own ' + dO[j].toFixed(1) + '% · allowed ' + dD[j].toFixed(1) + '% (' + T.sg(dO[j] - dD[j], 1) + ' pts)') + '"><i style="height:' + H(dO[j]) + '"><em>' + Math.round(dO[j]) + '%</em></i><u style="height:' + H(dD[j]) + '"></u></div>';
    }).join('') + '</div><div class="dprx">' + DBINS.map(function (b) { return '<span>' + b[2] + '</span>'; }).join('') + '</div>' +
      '<div class="dprk"><span><i></i>Own shots (share of FGA)</span><span><u></u>Allowed</span><span>feet from the rim</span></div>';
  }
  function shooting(el, t, L, stops) {
    var A = aOf(t, L);
    if (!A) { el.innerHTML = UI.section({ label: 'Shooting', meta: asofL(L), body: needStats(L, 'shot data') }); return; }
    var lg = L.lg.zone, rimp = function (z) { return zshare(z, ['rim', 'paint']); }, three = function (z) { return zshare(z, ['c3', 'ab3']); };
    var own = {}, alw = {}, own3 = {}, alw3 = {};
    Object.keys(L.teams).forEach(function (k) { var x = L.teams[k]; own[k] = rimp(x.zone); alw[k] = rimp(x.ozone); own3[k] = three(x.zone); alw3[k] = three(x.ozone); });
    var rpRank = rankOf(own, t.tri, true), t3Rank = rankOf(own3, t.tri, true);
    var head1 = '<b>' + T.pct(rimp(A.zone)) + '</b> of its shots come in the paint ' + T.rank(rpRank) + ' and <b>' + T.pct(three(A.zone)) + '</b> from three ' + T.rank(t3Rank) + '.';
    var diet = UI.section({ label: 'Shot diet <i>· own vs allowed</i>', meta: '<span class="asof zm" data-tip="Opponent eFG% ' + T.fx(A.adv.oefg, 1) + ' ' + esc(T.rank(A.rank.oefg)) + '; 3P% ' + T.fx(A.adv.fg3, 1) + ' ' + esc(T.rank(A.rank.fg3)) + '">' + A.tot[3] + ' FGA · ' + A.opp[3] + ' allowed · opp eFG ' + T.fx(A.adv.oefg, 1) + '% ' + T.rank(A.rank.oefg) + ' · </span>' + asofL(L), head: head1,
      body: zoneGrid(A, lg) + '<p class="note">Share bars use one scale for both sides. vs league = FG% minus the league’s FG% from that zone, ±10 points; on the allowed side green = opponents held below league.</p>' });
    el.innerHTML = diet + '<div id="tm-shx">' + UI.section({ label: 'Shot maps', meta: asofL(L), body: UI.skel(420) }) + '</div>';
    var gids = (A.log || []).map(function (g) { return g[0]; });
    Promise.all(gids.map(function (g) { return T.statsG(g).catch(function () { return null; }); })).then(function (gs) {
      var box = el.querySelector('#tm-shx'); if (!box || !T.active(box)) return;
      var O = [], D = [], names = {}, ng = gs.length;
      gs.forEach(function (g, i) {
        if (!g || !g.sh) return;
        var side = g.home === t.tri ? 'H' : 'A';
        g.sh.forEach(function (s) { var x = [s[0], s[1], s[2], s[3], s[4], i]; if (s[5] === side) O.push(x); else D.push(x); });
        ((g.box && g.box[t.tri]) || []).forEach(function (b) { names[b[0]] = b[1]; });
      });
      if (!O.length) { box.innerHTML = UI.section({ label: 'Shot maps', meta: asofL(L), body: UI.empty('No shot locations', 'Play-by-play shots are missing for this team’s games.') }); return; }
      var ST = { mode: 'hex', n: 'all' };
      var rim = function (a) { var s = a.filter(function (x) { return x[3] === 0; }); return s.length ? s.filter(function (x) { return x[2]; }).length / s.length : null; };
      var lgRim = lg.rim[0] / lg.rim[1], oR = rim(O), dR = rim(D);
      var hm = 'Shoots <b>' + T.pct(oR, 1) + '</b> at the rim (' + T.sg((oR - lgRim) * 100, 1) + ' vs league); opponents shoot <b>' + T.pct(dR, 1) + '</b> there.';
      var dist = function (a) { var c = DBINS.map(function () { return 0; }); a.forEach(function (s) { var d = Math.sqrt(s[0] * s[0] + s[1] * s[1]) / 10; for (var j = 0; j < DBINS.length; j++) if (d < DBINS[j][1]) { c[j]++; break; } }); return c.map(function (x) { return x / (a.length || 1) * 100; }); };
      var dO = dist(O), dD = dist(D), long = dO.slice(6).reduce(function (a, b) { return a + b; }, 0), longD = dD.slice(6).reduce(function (a, b) { return a + b; }, 0);
      var by = {}; O.forEach(function (s) { var b = by[s[4]] || (by[s[4]] = { pid: s[4], n: 0, m: 0, t3: 0 }); b.n++; b.m += s[2]; if (s[3] >= 3) b.t3++; });
      var sh = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
      /* round 3: one chart for volume and efficiency (the Roster tab's usage cards folded in): bar = share of FGA, fill = TS% vs league */
      var tsOf = function (pid) { var x = L.players[pid]; return x && x.tot[C.fga] >= 20 && num(x.adv.ts) ? x.adv.ts : null; };
      var shMax = Math.max(25, sh.length ? sh[0].n / O.length * 100 : 0);
      var whoBars = '<div class="hb">' + sh.map(function (b) {
        var nm = names[b.pid] || nameOf(b.pid), href = T.phref(b.pid, 'shooting'), v = b.n / O.length * 100, ts = tsOf(b.pid), col = num(ts) ? UI.heatColor(ts - L.lg.ts, [-8, 0, 8], { max: 85 }) : null;
        var lab = UI.face({ id: b.pid, n: nm, t: t.tri }, 22, { logo: false }) + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(nm) + '</span>';
        return (href ? '<a class="l" href="' + esc(href) + '">' + lab + '</a>' : '<span class="l">' + lab + '</span>') +
          '<span class="t" data-tip="' + esc(b.n + ' FGA · ' + b.m + ' made (' + T.pct(b.m / b.n) + ') · ' + T.pct(b.t3 / b.n) + ' from three' + (num(ts) ? ' · TS ' + T.fx(ts, 1) + '% (' + T.sg(ts - L.lg.ts, 1) + ' vs league)' : '')) + '"><i style="left:0;width:' + Math.min(100, v / shMax * 100).toFixed(2) + '%' + (col ? ';background:linear-gradient(' + col + ',' + col + '),var(--bar)' : '') + '"></i></span>' +
          '<span class="v">' + T.fx(v, 1) + '%<small> · TS ' + (num(ts) ? T.fx(ts, 1) : DASH) + '</small></span>';
      }).join('') + '</div>';
      var eff = sh.filter(function (b) { return num(tsOf(b.pid)) && b.n >= 100; }).sort(function (a, b) { return tsOf(b.pid) - tsOf(a.pid); })[0];
      var whoHead = sh.length ? '<b>' + esc(names[sh[0].pid] || nameOf(sh[0].pid)) + '</b> takes <b>' + T.pct(sh[0].n / O.length) + '</b> of the shots' + (eff ? '; most efficient <b>' + esc(names[eff.pid] || nameOf(eff.pid)) + '</b> (TS ' + T.fx(tsOf(eff.pid), 1) + ').' : '.') : '';
      box.innerHTML = UI.section({ label: 'Shot maps <i>· ' + ng + ' games</i>', meta: asofL(L), head: hm,
        right: '<span class="ctl">' + UI.seg('tmmode', 'hex', [['hex', 'Hex'], ['dots', 'Dots']]) + UI.seg('tmsn', 'all', [['all', 'Season'], ['10', 'L10'], ['5', 'L5']]) + '</span>',
        body: '<div class="g2">' + UI.card({ title: 'Own shots', meta: '<span id="tm-on"></span>', body: '<div class="mapw" id="tm-om"></div>' }) + UI.card({ title: 'Allowed', meta: '<span id="tm-dn"></span>', body: '<div class="mapw" id="tm-dm"></div>' }) + '</div><div id="tm-lg"></div>' }) +
        '<div class="g2">' + UI.section({ label: 'Shot distance', meta: asofL(L), head: '<b>' + Math.round(long) + '%</b> of its shots come from 22+ feet; <b>' + Math.round(longD) + '%</b> of the shots it allows.', body: distPairs(dO, dD) }) +
        UI.section({ label: 'Who shoots <i>· share of FGA, coloured by TS%</i>', meta: '<span class="asof">shot logs · TS% from box scores</span>', head: whoHead, body: '<div class="ws">' + whoBars + '</div>' + '<div class="ffx"><span>Fill: TS% vs league ' + T.fx(L.lg.ts, 1) + ' ' + UI.heatLegend([-8, 0, 8], { max: 85 }, function (v) { return v < 0 ? '−8' : '+8'; }) + '</span></div>' }) + '</div>';
      function draw() {
        var lo = ST.n === 'all' ? 0 : Math.max(0, ng - +ST.n), o = O.filter(function (s) { return s[5] >= lo; }), d = D.filter(function (s) { return s[5] >= lo; });
        var dot = function (n) { return n > 1500 ? 1.9 : null; };
        box.querySelector('#tm-om').innerHTML = UI.court({ shots: o, mode: ST.mode, lg: lg, r: o.length > 900 ? 13 : 15, k: 20, minN: 3, dot: dot(o.length) });
        box.querySelector('#tm-dm').innerHTML = UI.court({ shots: d, mode: ST.mode, lg: lg, r: d.length > 900 ? 13 : 15, k: 20, minN: 3, invert: true, dot: dot(d.length) });
        box.querySelector('#tm-on').textContent = o.length + ' FGA · ' + T.pct(o.filter(function (s) { return s[2]; }).length / (o.length || 1), 1);
        box.querySelector('#tm-dn').textContent = d.length + ' FGA · ' + T.pct(d.filter(function (s) { return s[2]; }).length / (d.length || 1), 1);
        box.querySelector('#tm-lg').innerHTML = UI.courtLegend(ST.mode) + (ST.mode === 'hex' ? '<p class="note">Spots with fewer than three attempts are left out and colour is pulled toward league average until a spot has about 20 attempts. Allowed map: colour is reversed, so green = opponents shot below league from there.</p>' : '');
      }
      draw();
      UI.onSeg(box, 'tmmode', function (v) { ST.mode = v; draw(); });
      UI.onSeg(box, 'tmsn', function (v) { ST.n = v; draw(); });
    });
  }

  /* ---------- Projections (T9, T10) ---------- */
  function projections(el, t, L, stops) {
    var m = T.meta, O = T.oddsNow && T.oddsNow(), OT = oddsT(t.tri), od = T.seedOdds(t);
    if (!t.wd && !od && !OT) { el.innerHTML = UI.section({ label: 'Projections', meta: UI.asof(m.asof), body: UI.empty('No simulation', 'This build has no season simulation for ' + esc(t.tri) + '.') }); return; }
    var lo = wdQ(t, 0.1), hi = wdQ(t, 0.9);
    var wd = '';
    if (t.wd) {
      var w0 = t.wd[0], c = t.wd.slice(1), n = c.reduce(function (a, b) { return a + b; }, 0) || 1, mi = Math.round(t.pw) - w0, lab = {};
      /* value labels on the mean bar and the 10th / 90th percentile bars only (keyed by value: UI.hist's fmt sees values) */
      [mi, lo - w0, hi - w0].forEach(function (i) { if (i >= 0 && i < c.length && c[i]) lab[c[i] / n * 100] = Math.round(c[i] / n * 100) ? Math.round(c[i] / n * 100) + '%' : (c[i] / n * 100).toFixed(1) + '%'; });
      wd = UI.section({ label: 'Win distribution', meta: UI.asof(m.asof, 'sim '), head: 'Projects to <b>' + T.fx(t.pw, 1) + ' wins</b>; 80% of seasons land between <b>' + lo + '</b> and <b>' + hi + '</b>.',
        body: '<div class="wdh">' + UI.hist({ bins: c.map(function (x, i) { var w = w0 + i; return { label: w % 5 === 0 ? String(w) : '', n: x / n * 100, hi: i === mi, tip: w + ' wins · ' + (x / n * 100).toFixed(1) + '% of seasons' }; }), fmt: function (v) { return lab[v] ? lab[v] : ''; }, h: 170 }) +
          (41 >= w0 && 41 < w0 + c.length ? '<span class="w41" style="left:' + ((41 - w0 + 0.5) / c.length * 100).toFixed(2) + '%"><em>.500</em></span>' : '') + '</div>' +
          '<p class="note">Share of simulated seasons ending on each win total; amber = the projected mean; labels on the mean and the 10th and 90th percentiles' + (t.w != null ? '. Now ' + t.w + '-' + t.l : '') + '.</p>' });
    }
    var sp = OT ? OT.now.seeds.map(function (x) { return x / 1000; }) : od ? od.p : null, mode = 0;
    if (sp) sp.forEach(function (p, i) { if (p > sp[mode]) mode = i; });
    var top6 = sp ? sp.slice(0, 6).reduce(function (a, b) { return a + b; }, 0) : 0, pin = sp ? sp.slice(6, 10).reduce(function (a, b) { return a + b; }, 0) : 0;
    var sdS = sp ? UI.section({ label: 'Seed odds <i>· ' + confName(t.conf) + ' 1–15</i>', meta: UI.asof(O && O.meta ? O.meta.through : m.asof, O ? 'results thru ' : 'sim '), head: 'Likeliest seed <b>' + T.ordinal(mode + 1) + '</b> (' + T.pct(sp[mode]) + '); top six <b>' + pctS(top6) + '</b>, play-in <b>' + pctS(pin) + '</b>.',
      body: '<div class="sdh">' + UI.hist({ bins: sp.map(function (p, i) { return { label: String(i + 1), n: p * 100, hi: i < 6, tip: T.ordinal(i + 1) + ' seed · ' + (p * 100).toFixed(1) + '%' }; }), fmt: function (v) { return v >= 0.5 ? Math.round(v) + '%' : ''; }, h: 170 }) + '</div>' +
        '<p class="note">Amber = seeds 1–6 (straight into the playoffs); light amber = 7–10 (play-in); grey = lottery.</p>' }) : '';
    /* conference race: aligned columns, cut lines after 6th and 10th */
    var cf = T.H.teams.filter(function (x) { return x.conf === t.conf && x.pw != null; }).sort(function (a, b) { return b.pw - a.pw; }), me = cf.map(function (x) { return x.tri; }).indexOf(t.tri), six = cf[5];
    var rh = me >= 0 ? 'Projected <b>' + T.ordinal(me + 1) + '</b> in the ' + confName(t.conf) + (me >= 6 && six ? ', <b>' + (six.pw - t.pw).toFixed(1) + ' wins</b> behind sixth-place <b>' + six.tri + '</b>.' : me < 6 && cf[6] ? ', <b>' + (t.pw - cf[6].pw).toFixed(1) + ' wins</b> clear of seventh-place <b>' + cf[6].tri + '</b>.' : '.') : '';
    var minW = Math.floor(Math.min.apply(null, cf.map(function (x) { return x.pw; })) / 5) * 5 - 5, maxW = Math.ceil(Math.max.apply(null, cf.map(function (x) { return x.pw; })) / 5) * 5 + 2;
    var P = function (v) { return Math.max(0, Math.min(100, (v - minW) / (maxW - minW) * 100)); };
    var race = '<div class="race"><span class="h"></span><span class="h l">Team</span><span class="h l">Projected wins <span class="mu" style="letter-spacing:0;text-transform:none">· tick = 41</span></span><span class="h">Wins</span><span class="h">Now</span><span class="h">' + (O ? 'Playoffs' : 'Top 6') + '</span>' +
      cf.map(function (x, i) {
        var xo = O && O.teams[x.tri], po = xo ? xo.now.po : T.seedOdds(x) ? T.seedOdds(x).top6 : null;
        return '<a class="rr' + (x.tri === t.tri ? ' me' : '') + (i === 6 || i === 10 ? ' cut' : '') + '" href="' + T.href('team', [x.tri, 'projections']) + '" style="--tc:' + T.color(x.tri) + '"><span class="rn">' + (i + 1) + '</span><span class="rt">' + UI.team(x.tri, { px: 22, link: false }) + '</span>' +
          '<span class="rb"><s><i style="width:' + P(x.pw).toFixed(1) + '%"></i><u style="left:' + P(41).toFixed(1) + '%"></u></s></span><span class="rw">' + T.fx(x.pw, 1) + '</span><span class="rc">' + (x.w != null ? x.w + '-' + x.l : DASH) + '</span>' +
          '<span class="rp" style="' + (num(po) ? UI.heat(po, [0, 1], { max: 40 }) : '') + '">' + pctO(po) + '</span></a>';
      }).join('') + '</div><p class="note">Dashed lines: after 6th (straight in) and 10th (last play-in spot).</p>';
    var raceS = UI.section({ label: 'Conference race <i>· projected wins</i>', meta: UI.asof(m.asof, 'sim '), head: rh, body: race });
    var nx = nextUp(t, 'month', 'tmnx2');
    el.innerHTML = '<div class="g2">' + oddsSection(t, true) + wd + '</div><div class="g2">' + sdS + raceS + '</div>' + nx.html;
    nx.wire(el);
  }

  var RENDER = { overview: overview, roster: roster, log: gamelog, shooting: shooting, projections: projections,
    quality: function (el, t, L, stops) { return HX.sq ? HX.sq.team(el, t, L, stops) : (el.innerHTML = UI.empty('Shot quality unavailable', 'views/shotq.js did not load.')); } };   // quality: views/shotq.js

  T.view('team', {
    title: 'Team', nav: 'teams',
    render: function (root, args, ctx) {
      css();
      var tri = String(args[0] || '').toUpperCase(), t = T.TM[tri];
      if (!t) {
        root.innerHTML = T.page({ crumbs: [['Teams', '#/teams'], tri || 'Team'], title: 'No team ' + esc(tri) }) +
          UI.section({ label: 'Pick a team', body: '<div class="row">' + Object.keys(T.TM).sort().map(function (k) { return '<a class="tag" href="#/team/' + k + '">' + UI.logo(k, 20) + ' ' + k + '</a>'; }).join('') + '</div>' });
        return;
      }
      var tab = T.tab(args[1], TABS), dead = false, stops = [], hadOdds = !!(T.oddsNow && T.oddsNow());
      root.innerHTML = '<div class="tmhd">' + header(t, tab) + '</div><div class="tmb">' + UI.skel(360) + '</div>';
      var body = root.querySelector('.tmb');
      var safe = function (p) { return p && p.then ? p.then(null, function () { return null; }) : Promise.resolve(null); };
      Promise.all([safe(T.stats()), safe(T.odds && T.odds()), safe(T.daily && T.daily())]).then(function (r) {
        if (dead || !T.active(body)) return;
        if (!hadOdds && r[1]) { var hd = root.querySelector('.tmhd'); if (hd) hd.innerHTML = header(t, tab); }
        try { RENDER[tab](body, t, r[0] || null, stops, ctx); } catch (e) { body.innerHTML = UI.empty('Could not draw this tab', esc(e.message)); if (window.console) console.error(e); }
      });
      return function () { dead = true; stops.forEach(function (f) { try { f(); } catch (e) { } }); };
    }
  });
})();
