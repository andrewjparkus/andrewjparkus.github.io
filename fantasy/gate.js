/* Fantasy Terminal publish gate: derive the key (PBKDF2-SHA256 -> AES-256-GCM, Web Crypto), verify it against check.bin,
   keep the raw key in sessionStorage (localStorage when remembered), then decrypt the data scripts and load the app in
   the kit's index.html order (window.FT_PLAN, written by publish/build.py). lock.js routes later data loads through
   window.FT_LOCK. The hash route is never touched, so deep links survive the gate. */
(function () {
  'use strict';
  /* STORE is deliberately the Hoops Terminal's key name: both sites share one origin, password and salt, so a key kept
     by either gate is tried against this build's check.bin (and only used when salt and check.bin agree). */
  var STORE = 'ht.k', V = window.FT_V || '', PLAN = window.FT_PLAN || [];
  var gate = document.getElementById('gate'), form = document.getElementById('g-form'), pw = document.getElementById('g-pw');
  var go = document.getElementById('g-go'), rm = document.getElementById('g-rm'), msg = document.getElementById('g-msg');
  var subtle = window.crypto && crypto.subtle, enc = new TextEncoder(), KDF = null, key = null;

  function b64d(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function b64e(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function say(t, err) { msg.textContent = t || ''; msg.className = 'g-msg' + (err ? ' err' : ''); gate.classList.toggle('bad', !!err); }
  function busy(on) { gate.classList.toggle('busy', on); go.disabled = on; pw.readOnly = on; }
  function get(url, mode) { return fetch(url, { cache: mode || 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r; }); }

  /* ---- key ---- */
  function useRaw(raw) { return subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']).then(function (k) { key = k; return k; }); }
  function open(buf, aad, k) { return subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12), additionalData: enc.encode(aad) }, k || key, new Uint8Array(buf, 12)); }
  function check() { return get('check.bin').then(function (r) { return r.arrayBuffer(); }).then(function (b) { return open(b, 'check').then(function () { return true; }, function () { return false; }); }); }
  function stored() {
    var s = null;
    try { s = JSON.parse(sessionStorage.getItem(STORE) || localStorage.getItem(STORE) || 'null'); } catch (e) { }
    return s && s.s === KDF.salt && s.k ? s : null;
  }
  function keep(raw, remember) {
    var v = JSON.stringify({ s: KDF.salt, k: b64e(raw) });
    try { forget(); (remember ? localStorage : sessionStorage).setItem(STORE, v); } catch (e) { }
  }
  function forget() { try { sessionStorage.removeItem(STORE); localStorage.removeItem(STORE); } catch (e) { } }

  /* ---- loading ---- */
  function dec(path) { return get(path + '.bin').then(function (r) { return r.arrayBuffer(); }).then(function (b) { return open(b, path); }); }
  function tag(src, text) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      if (text != null) { s.text = text; document.body.appendChild(s); ok(); return; }
      s.src = src; s.async = false;
      s.onload = function () { ok(); }; s.onerror = function () { no(new Error('load ' + src)); };
      document.body.appendChild(s);
    });
  }
  function exec(buf, path) {   // decrypted JavaScript -> blob: script (runs like the plain file would)
    var url = URL.createObjectURL(new Blob([buf], { type: 'text/javascript;charset=utf-8' }));
    return tag(url).then(function () { URL.revokeObjectURL(url); }, function (e) { URL.revokeObjectURL(url); throw new Error('run ' + path); });
  }
  function script(path) { return tag(path + (V ? (path.indexOf('?') < 0 ? '?' : '&') + 'v=' + V : '')); }
  /* true when the deployed build has a different salt than the key we hold (a redeploy with a new salt) */
  function stale() { return get('kdf.json', 'no-store').then(function (r) { return r.json(); }).then(function (k) { return k.salt !== KDF.salt; }, function () { return false; }); }
  function relock(hash) {
    forget();
    if (hash != null) try { history.replaceState(null, '', location.pathname + location.search + hash); } catch (e) { }
    location.reload();
  }

  function boot() {
    window.FT_LOCK = { dec: dec, exec: exec, script: script, stale: stale, relock: relock, forget: forget, salt: KDF.salt };
    busy(true); say('Decrypting data…');
    var p = Promise.resolve(), shown = false;
    PLAN.forEach(function (x) {
      p = p.then(function () {
        if (x.d) return dec(x.d).then(function (b) { return exec(b, x.d); });
        if (x.s) return script(x.s);
        if (!shown) { shown = true; document.documentElement.classList.remove('lk'); }   // show the shell before T.boot() measures it
        return tag(null, x.i);
      });
    });
    return p.then(function () {
      if (!shown) document.documentElement.classList.remove('lk');
      gate.parentNode.removeChild(gate);
    }, function (e) {
      document.documentElement.classList.add('lk'); busy(false);
      return stale().then(function (st) {
        if (st) return relock();
        say('Could not load the app: ' + e.message + '. Reload to retry.', true);
      });
    });
  }

  /* ---- form ---- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!KDF || go.disabled) return;
    var p = pw.value;
    if (!p) { say('Enter the passphrase.', true); pw.focus(); return; }
    busy(true); say('Deriving key…');
    var raw;
    setTimeout(function () {   // let the busy state paint before PBKDF2 blocks
      subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits'])
        .then(function (base) { return subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64d(KDF.salt), iterations: KDF.iter }, base, 256); })
        .then(function (bits) { raw = bits; return useRaw(bits); })
        .then(check)
        .then(function (ok) {
          if (!ok) { key = null; busy(false); say('Wrong passphrase.', true); pw.select(); pw.focus(); return; }
          keep(raw, rm.checked); pw.value = ''; return boot();
        })
        .catch(function (err) { busy(false); say('Could not check the passphrase: ' + err.message, true); });
    }, 30);
  });
  pw.addEventListener('input', function () { if (gate.classList.contains('bad')) say(''); });

  /* ---- start ---- */
  var route = location.hash.replace(/^#\/?/, '').split(/[\/-]/).filter(Boolean).map(function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } });
  document.getElementById('g-route').textContent = route.length ? route.join(' · ').toUpperCase() : 'HOME';
  get('stamp.txt', 'no-store').then(function (r) { return r.text(); }).then(function (t) { document.getElementById('g-stamp').textContent = 'BUILT ' + t.trim().replace('T', ' '); }, function () { });

  if (!subtle) { say('This page needs HTTPS (Web Crypto is unavailable here).', true); busy(true); return; }
  gate.classList.add('wait');
  get('kdf.json', 'no-store').then(function (r) { return r.json(); }).then(function (k) {
    KDF = k;
    var s = stored();
    if (!s) return false;
    try { rm.checked = !!localStorage.getItem(STORE); } catch (e) { }
    return useRaw(b64d(s.k)).then(check).then(function (ok) { if (!ok) forget(); return ok; });
  }).then(function (ok) {
    gate.classList.remove('wait');
    if (ok) return boot();
    pw.focus();
  }).catch(function (e) { gate.classList.remove('wait'); busy(true); say('Build files missing (' + e.message + ').', true); });
})();
