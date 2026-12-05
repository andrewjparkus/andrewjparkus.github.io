/* Hoops Terminal publish build: route every data/ and stats/ load through decryption (window.HT_LOCK from gate.js).
   Loaded after core.js and the views, before T.boot(). Works with a core that has T.src (round 2) and with one that
   only has T.load (round 1). Adds a LOCK control (footer button and the LOCK command) that forgets the stored key. */
(function () {
  'use strict';
  var L = window.HT_LOCK, T = window.T;
  if (!L || !T) return;

  function clean(p) { return String(p).split(/[?#]/)[0].replace(/^\.?\//, ''); }
  function decrypted(path) {
    return L.dec(path).then(function (b) { return L.exec(b, path); }, function (e) {
      return L.stale().then(function (st) { if (st) L.relock(); throw e; });   // redeployed with a new salt: back to the gate
    });
  }

  var orig = T.src;
  T.src = function (path) {
    var p = clean(path);
    if (/^(data|stats)\//.test(p)) return decrypted(p);   // Desk export and export_stats.py output are both ciphertext
    return orig ? orig.apply(T, arguments) : L.script(p);
  };
  if (!orig && T.load) {   // round-1 core: T.load injects plain <script src="data/…">; replace it, same caching
    var LOADS = {};
    T.load = function (f) {
      return LOADS[f] || (LOADS[f] = T.src('data/' + f).catch(function (e) { delete LOADS[f]; throw e; }));
    };
  }
  T.STAMP_URL = 'stamp.txt';

  /* ---- lock: footer button + LOCK command ---- */
  var last = location.hash;
  window.addEventListener('hashchange', function () { if (!/^#\/?LOCK\b/i.test(location.hash)) last = location.hash; });
  function lock(hash) { L.relock(hash == null ? location.hash : hash); }

  var css = document.createElement('style');
  css.textContent = '#ht-lock{font:600 9.5px/14px var(--mono);letter-spacing:.1em;color:var(--mu);border:1px solid var(--ln2);padding:0 6px;margin-left:2px;flex:none}' +
    '#ht-lock:hover{color:var(--am);border-color:var(--amln)}' +
    '.v-LOCK .lk-box{max-width:420px;margin:12vh auto 0;font:12px var(--mono);color:var(--tx2);text-align:center}.v-LOCK .lk-box button{margin-top:12px;font:600 10.5px/26px var(--mono);letter-spacing:.1em;padding:0 12px;background:var(--am);color:#08080a}';
  document.head.appendChild(css);
  var foot = document.getElementById('foot');
  if (foot) {
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'ht-lock'; b.textContent = 'LOCK';
    b.setAttribute('data-tip', 'Forget the key on this device and return to the gate');
    b.addEventListener('click', function () { lock(); });
    foot.appendChild(b);
  }
  if (T.view) T.view('LOCK', {
    name: 'Lock', desc: 'Forget the key on this device and return to the gate', nav: false,
    render: function (root, args, ctx) {
      if (ctx && ctx.pane) {   // never lock from a restored workspace pane by accident
        root.innerHTML = '<div class="lk-box">Lock this terminal and forget the key on this device?<br><button type="button">LOCK</button></div>';
        root.querySelector('button').addEventListener('click', function () { lock(); });
        return;
      }
      root.innerHTML = '<div class="lk-box">Locking…</div>';
      lock(last && !/^#\/?LOCK\b/i.test(last) ? last : '#HOME');
    }
  });
})();
