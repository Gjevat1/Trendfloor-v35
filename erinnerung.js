/* Trendfloor Erinnerung: Stunden eintragen
   Mo–Fr um 18, 19 und 20 Uhr kommt eine Push-Nachricht vom eigenen Cloudflare-Server,
   solange für heute noch kein Zeiteintrag gespeichert ist.
   Nutzt dieselbe Server-Adresse und denselben Zugangscode wie der KI-Assistent. */
const TrendfloorRem = (() => {
  'use strict';
  const ZEIT_KEY = 'tf_zeit_v1', CFG_KEY = 'tf_ki_cfg_v1', ON_KEY = 'tf_rem_on';
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (_) { return {}; } };
  const pad = n => String(n).padStart(2, '0');
  const todayISO = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const cfg = () => { const c = read(CFG_KEY), url = String(c.url || '').trim(), code = String(c.code || '').trim(); return /^https:\/\//i.test(url) && code ? { url, code } : null; };
  const isOn = () => localStorage.getItem(ON_KEY) === '1';
  const hasToday = () => {
    const z = read(ZEIT_KEY), list = Array.isArray(z.entries) ? z.entries : [], t = todayISO();
    return list.some(e => e && String(e.date ?? e.datum ?? e.d ?? e.day ?? '').slice(0, 10) === t);
  };
  const b64 = s => { const raw = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };

  async function api(path, body) {
    const c = cfg(); if (!c) throw new Error('Die KI-Verbindung fehlt (Zahnrad im KI-Assistenten).');
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(new URL(path, c.url).toString(), {
        method: body ? 'POST' : 'GET', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', 'X-Trendfloor-Code': c.code },
        body: body ? JSON.stringify(body) : undefined
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) throw new Error('Der Zugangscode stimmt nicht.');
      if (!r.ok) throw new Error(j.error || ('Serverfehler ' + r.status));
      return j;
    } catch (err) {
      throw new Error(err && err.name === 'AbortError' ? 'Zeitüberschreitung beim Server.' : (err && err.message) || 'Keine Verbindung.');
    } finally { clearTimeout(timer); }
  }

  /* Dem Server melden, ob heute schon Stunden eingetragen sind (dann kommt keine Erinnerung) */
  let lastSent = '', lastAt = 0;
  async function report(force) {
    if (!isOn() || !cfg()) return;
    const date = todayISO(), done = hasToday(), key = date + ':' + done, now = Date.now();
    if (!force && key === lastSent && now - lastAt < 10 * 60000) return;
    try { await api('/push/status', { date, done }); lastSent = key; lastAt = now; } catch (_) {}
  }

  /* Hinweis in der App, wenn sie nach 18 Uhr offen ist und noch nichts eingetragen wurde */
  function banner() {
    const n = new Date(), wd = n.getDay(), el = document.getElementById('tf-rem-banner');
    const due = wd >= 1 && wd <= 5 && n.getHours() >= 18 && !hasToday() && !document.hidden && sessionStorage.getItem('tf_rem_x') !== todayISO() + ':' + n.getHours();
    if (!due) { if (el) el.remove(); return; }
    if (el) return;
    const b = document.createElement('div');
    b.id = 'tf-rem-banner';
    b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:12px;z-index:9999;background:#fff3cd;border:1px solid #e6c65c;border-radius:14px;padding:12px;box-shadow:0 4px 14px rgba(0,0,0,.25);font:inherit;color:#3d3000';
    b.innerHTML = '<b>⏰ Stunden eintragen</b><div style="margin:4px 0 8px;font-size:.92rem">Für heute ist noch nichts in der Zeiterfassung gespeichert.</div><div style="display:flex;gap:8px"><button type="button" id="tf-rem-go" style="flex:1;padding:10px;border:0;border-radius:10px;background:#0659AA;color:#fff;font:inherit;font-weight:700">Zeiterfassung öffnen</button><button type="button" id="tf-rem-x" style="padding:10px 14px;border:1px solid #c9b45c;border-radius:10px;background:#fff;font:inherit">Später</button></div>';
    document.body.appendChild(b);
    b.querySelector('#tf-rem-go').onclick = () => { b.remove(); const t = document.querySelector('[data-m="zeit"]'); if (t) t.click(); };
    b.querySelector('#tf-rem-x').onclick = () => { try { sessionStorage.setItem('tf_rem_x', todayISO() + ':' + new Date().getHours()); } catch (_) {} b.remove(); };
  }

  async function activate() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error('Dieses Gerät oder dieser Browser unterstützt keine Push-Nachrichten.');
    if (!cfg()) throw new Error('Richte zuerst die KI-Verbindung ein (Zahnrad im KI-Assistenten).');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Benachrichtigungen sind nicht erlaubt. Erlaube sie in den Browser-Einstellungen für diese Seite.');
    const reg = await navigator.serviceWorker.ready, { key } = await api('/push/key');
    const old = await reg.pushManager.getSubscription();
    if (old) { try { await old.unsubscribe(); } catch (_) {} }
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    await api('/push/subscribe', { subscription: sub.toJSON() });
    localStorage.setItem(ON_KEY, '1'); lastSent = '';
    await report(true);
  }
  async function deactivate() {
    try {
      const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      if (sub) { const ep = sub.endpoint; await sub.unsubscribe(); try { await api('/push/unsubscribe', { endpoint: ep }); } catch (_) {} }
    } catch (_) {}
    localStorage.removeItem(ON_KEY);
  }

  /* Einstellungsfenster */
  function open() {
    let box = document.getElementById('tf-rem-modal'); if (box) box.remove();
    box = document.createElement('div'); box.id = 'tf-rem-modal';
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:14px';
    document.body.appendChild(box);
    let msg = '';
    const draw = () => {
      const on = isOn(), perm = ('Notification' in window) ? Notification.permission : 'nicht verfügbar';
      box.innerHTML = '<div style="background:#fff;border-radius:16px;padding:16px;max-width:420px;width:100%;max-height:90vh;overflow:auto;font:inherit;color:#202b38">'
        + '<b style="font-size:1.1rem">🔔 Stunden-Erinnerung</b>'
        + '<div style="font-size:.92rem;margin:8px 0">Mo–Fr um <b>18, 19 und 20 Uhr</b> kommt eine Nachricht, solange für heute noch kein Zeiteintrag gespeichert ist. Sobald du Stunden einträgst, hören die Erinnerungen auf.</div>'
        + '<div style="font-size:.9rem;margin:8px 0;padding:8px;background:#f1f5fa;border-radius:10px">Status: ' + (on ? '🟢 eingeschaltet' : '⚪ aus') + '<br>Benachrichtigungen: ' + perm + '<br>Heute eingetragen: ' + (hasToday() ? 'ja' : 'nein') + '</div>'
        + (msg ? '<div style="font-size:.9rem;margin:8px 0;color:#7a3b00">' + msg.replace(/[<>&]/g, '') + '</div>' : '')
        + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'
        + (on ? '<button type="button" id="rm-test" style="flex:1;padding:11px;border:0;border-radius:10px;background:#0659AA;color:#fff;font:inherit;font-weight:700">Test-Nachricht</button><button type="button" id="rm-off" style="flex:1;padding:11px;border:1px solid #c9d3df;border-radius:10px;background:#fff;font:inherit">Ausschalten</button>'
              : '<button type="button" id="rm-on" style="flex:1;padding:11px;border:0;border-radius:10px;background:#2e8b3e;color:#fff;font:inherit;font-weight:700">Einschalten</button>')
        + '<button type="button" id="rm-close" style="padding:11px 16px;border:1px solid #c9d3df;border-radius:10px;background:#fff;font:inherit">Schließen</button></div></div>';
      const g = id => box.querySelector(id);
      g('#rm-close').onclick = () => box.remove();
      if (g('#rm-on')) g('#rm-on').onclick = async () => { msg = 'Wird eingerichtet …'; draw(); try { await activate(); msg = 'Eingeschaltet. Mit „Test-Nachricht“ kannst du es prüfen.'; } catch (e) { msg = e.message; } draw(); };
      if (g('#rm-off')) g('#rm-off').onclick = async () => { await deactivate(); msg = 'Ausgeschaltet.'; draw(); };
      if (g('#rm-test')) g('#rm-test').onclick = async () => { msg = 'Sende …'; draw(); try { const r = await api('/push/test', {}); msg = r.info || 'Gesendet. Die Nachricht sollte gleich erscheinen.'; } catch (e) { msg = e.message; } draw(); };
    };
    draw();
  }

  /* Automatik: Änderungen an den Zeiterfassungs-Daten erkennen, Status melden, Hinweis prüfen */
  try {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k) { const r = orig.apply(this, arguments); if (k === ZEIT_KEY) setTimeout(() => { report(); banner(); }, 400); return r; };
  } catch (_) {}
  const tick = () => { report(); banner(); };
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('storage', e => { if (e.key === ZEIT_KEY) tick(); });
  setInterval(() => banner(), 60000);
  setInterval(() => report(), 5 * 60000);
  setTimeout(tick, 1500);
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#remBtn'); if (t) open(); });

  return { open, hasToday, report, banner, activate, deactivate };
})();
