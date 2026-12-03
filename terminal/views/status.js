/* named status.js, not stat.js: ad/tracker blockers block "/stat.js" URLs */
/* STAT: build status — feed freshness, model notes, source tables. Everything comes from T.H.meta. */
(function () {
  if (!document.getElementById('css-STAT')) {
    var st = document.createElement('style'); st.id = 'css-STAT';
    st.textContent = [
      '.v-STAT .keys { display: grid; grid-template-columns: auto 1fr; gap: 5px 14px; margin: 0; font-size: 12px; align-items: baseline; }',
      '.v-STAT .keys dt { margin: 0; white-space: nowrap; }',
      '.v-STAT .keys dd { margin: 0; color: var(--tx2); }',
      '.v-STAT .keys kbd { font: 600 11px var(--mono); color: var(--am); background: var(--am2); border: 1px solid var(--amln); padding: 0 5px; margin-right: 4px; }',
      '.v-STAT .keys .hd { grid-column: 1 / -1; font: 600 10px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mu); margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--ln); }',
      '.v-STAT .keys .hd:first-child { margin-top: 0; padding-top: 0; border-top: 0; }',
      '.v-STAT dl.kv { margin: 0; }',
      '.v-STAT table.grid td { white-space: normal; } .v-STAT table.grid td.n { white-space: nowrap; vertical-align: top; }',
      '.v-STAT .sv { font-size: 12px; line-height: 1.55; color: var(--tx2); margin: 10px 0 0; }',
      '@container pane (max-width: 640px) { .v-STAT .keys { grid-template-columns: 1fr; gap: 1px; } .v-STAT .keys dd { margin-bottom: 6px; } }'
    ].join('\n');
    document.head.appendChild(st);
  }
  function stamp(v) {
    if (v == null) return null;
    var d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(v);
    return isNaN(d) ? String(v).replace('T', ' ').slice(0, 16) : d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  }
  function keysPanel() {
    var k = function (a) { return a.map(function (x) { return '<kbd>' + T.esc(x) + '</kbd>'; }).join(''); };
    var rows = [
      ['Command line', null],
      [k(['/']) + k(['⌘K']), 'Open the command line, type, ↵ to run. The first result is the parsed command.'],
      [k(['DAL']) + k(['SGA']), 'A team code, or a player name or code, opens it.'],
      [k(['STND']), 'A function code opens that screen.'],
      [k(['DAL GAME']), 'That team\'s next game ticket.'],
      [k(['DAL STND']), 'Standings with the team highlighted. <b>SGA PLYR</b> opens the player.'],
      [k(['SGA CMP JOKIC']), 'Compare players (add more names to compare three or four).'],
      [k(['SCRN net>3 age<25']), 'Screener on the NBA board. <b>GL</b> and <b>COL</b> do the same on G League and college.'],
      [k(['A | B | C | D']), 'Workspace: each segment is a command, shown in its own pane (2, 3 or 4 panes).'],
      ['Workspace', null],
      [k(['#/WS']), 'Opens the last workspace, or HOME | STND | GAME | MOVR on first use.'],
      ['⌘/shift-click', 'A link in a pane navigates that pane; with ⌘ or shift it opens the full page.'],
      ['Keys', null],
      [k(['j']) + k(['k']) + k(['↵']), 'Move down / up the rows of the active pane, open the selected row.'],
      [k(['1']) + '–' + k(['9']), 'Click the numbered tab of the active pane.'],
      [k(['[']) + k([']']), 'Back and forward (Backspace also goes back).'],
      [k(['g']) + k(['h']), 'Home.'],
      [k(['s']) + k(['p']) + k(['m']) + k(['n']), 'STND, SCRN, MOVR, GAME.'],
      [k(['Esc']), 'Clear the row selection, or leave the command line.']
    ];
    return T.panel({ title: 'Workspace &amp; keys', code: 'KEYS', right: 'command grammar', body: '<dl class="keys">' + rows.map(function (r) {
      return r[1] == null ? '<div class="hd">' + r[0] + '</div>' : '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>';
    }).join('') + '</dl>' });
  }
  function sincePanel() {
    var b = T.SINCE, m = T.meta, cur = (m.built || '').replace('T', ' ').slice(0, 16), body;
    if (!b) body = '<p class="sv"><b>First visit for this build.</b> Nothing to compare against yet: once a newer build loads here, changes since this one (ratings, win chances, standings) show as small marks on the screens.</p>' +
      '<dl class="kv"><dt>This build</dt><dd>' + T.esc(cur) + '</dd></dl>';
    else body = '<dl class="kv"><dt>Baseline build</dt><dd>' + T.esc(String(b.built || '').replace('T', ' ').slice(0, 16)) + '</dd><dt>Seen</dt><dd>' + T.esc(stamp(b.seen) || T.DASH) + '</dd><dt>This build</dt><dd>' + T.esc(cur) + '</dd></dl>' +
      '<p class="sv">Marks on HOME, STND, TEAM, PLYR, GAME and SCRN show the change against the baseline build; MOVR has a SINCE window.</p>';
    return T.panel({ title: 'Since last visit', code: 'SINC', right: b ? 'build ' + T.esc(String(b.built || '').replace('T', ' ').slice(0, 16)) : 'first visit', body: body });
  }

T.view('STAT', {
  name: 'Status', desc: 'Feeds, build, model notes',
  render: function (el) {
    var m = T.meta, e = T.esc;
    var fresh = (m.fresh || []).map(function (f) {
      return '<tr><td>' + e(f.label) + '</td><td class="n">' + e(String(f.at).replace('T', ' ').replace(/:\d\dZ$|Z$/, '').slice(0, 16)) + '</td></tr>';
    }).join('');
    var kv = function (rows) { return '<dl class="kv">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + e(r[1] == null ? T.DASH : r[1]) + '</dd>'; }).join('') + '</dl>'; };
    var build = kv([['Season', m.season], ['Built', (m.built || '').replace('T', ' ')], ['Ratings as of', m.asof], ['Results through', m.wl_thru], ['Roster cutoff', m.roster_cutoff], ['Injury report', m.report], ['Last locked slate', m.last_locked], ['Run', m.run]]);
    var c = m.coef || {}, sim = m.sim || {};
    var model = kv([['Game model', (m.game_model || '').replace('Game forecasts: ', '')], ['Home court', T.fx(c.hca, 2) + ' pts'], ['Rest / day', T.fx(c.rest, 2)], ['B2B home / away', T.fx(c.b2b_h, 2) + ' / ' + T.fx(c.b2b_a, 2)], ['Margin SD', T.fx(m.sd, 2)], ['Season sims', sim.n], ['Rated players', m.blend_n]]);
    var tables = (m.tables || []).map(function (t) { return '<tr><td>' + e(t.label) + '</td><td class="n mu">' + e(t.asof || '') + '</td></tr>'; }).join('');
    var notes = ['rating_note', 'team_note', 'ledger_note'].filter(function (k) { return m[k]; }).map(function (k) { return '<p class="note" style="color:var(--tx2);font-size:12px;line-height:1.55;margin:0 0 10px">' + e(m[k]) + '</p>'; }).join('');
    el.innerHTML = T.head('Status', 'STAT', 'build ' + e((m.built || '').replace('T', ' '))) +
      '<div class="grid3">' +
      T.panel({ title: 'Feeds', code: 'FRSH', body: '<table class="grid dense"><tbody>' + fresh + '</tbody></table>', flush: true }) +
      T.panel({ title: 'Build', code: 'BLD', body: build }) +
      T.panel({ title: 'Game model', code: 'MDL', body: model }) +
      '</div><div class="grid2" style="margin-top:10px">' +
      T.panel({ title: 'Sources', code: 'SRC', body: '<table class="grid dense"><tbody>' + tables + '</tbody></table>', flush: true }) +
      T.panel({ title: 'Notes', code: 'NTE', body: notes }) + '</div>' +
      '<div class="grid2" style="margin-top:10px">' + keysPanel() + sincePanel() + '</div>' +
      '<p class="note">Private prototype. Read-only view of the Hoops Desk export; no market prices, no outside metrics, locked forecasts are never graded.</p>';
  }
});
})();
