/* The Kitchen Timer (DS-9), rebuilt on the Screens core from intake/KitchenTimer. Same screen: several timers across
   the top (pause/go, +1 minute, the time left, delete), a keypad that fills HH:MM:SS from the right, the clock, date
   and temperature in the bottom left, and the pictures changing behind. What changed:
   - timers count to an end time, so they never drift, and they are kept on the tablet across a reload;
   - one alarm rings while any timer has finished, until each is touched (a file in sounds/, or beeps);
   - pictures come from this folder, from pictures added on the tablet, and optionally from a Piwigo;
   - the temperature is Open-Meteo's (no key); without internet it is simply left off;
   - Settings (the gear) holds all of it, kept on the tablet; nothing is a constant in the code any more.
   It runs from a file: no modules, no server, nothing from the internet but the weather and an optional Piwigo.
   (Claude Sonnet 5.5, 2026-12-03) */
(function (S) {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const store = S.store('kitchen-timer');

  /* ---- Settings, kept on this tablet ---- */
  const DEFAULTS = {
    pictures: { bundled: true, uploads: true, piwigoUrl: '', piwigoAlbum: 0, everySec: 5, order: 'sequential' },
    weather: { on: false, label: 'no place chosen yet', lat: 0, lon: 0, unit: 'F' },
    awake: true,
  };
  function load() {
    const s = store.get('settings', {});
    return {
      pictures: Object.assign({}, DEFAULTS.pictures, s.pictures),
      weather: Object.assign({}, DEFAULTS.weather, s.weather),
      awake: s.awake === undefined ? DEFAULTS.awake : !!s.awake,
    };
  }
  let settings = load();
  function save() { store.set('settings', settings); }

  /* ---- Clock ---- */
  function tickClock() {
    const now = new Date();
    $('time').textContent = S.time.clock(now);
    $('date').textContent = S.time.dateLabel(now);
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---- Weather: hourly, and every five minutes while it fails ---- */
  let stopWeather = null;
  function startWeather() {
    if (stopWeather) stopWeather();
    const el = $('temperature');
    if (!settings.weather.on) { el.hidden = true; stopWeather = null; return; }
    const w = settings.weather;
    stopWeather = S.repeat(function () {
      return S.weather.now(w.lat, w.lon, w.unit).then(
        function (got) { el.textContent = got.temp + '°' + got.unit; el.hidden = false; },
        function (err) { el.hidden = true; throw err; });
    }, 60 * 60 * 1000, 5 * 60 * 1000);
  }

  /* ---- Pictures ---- */
  const uploads = S.pictures.uploads('kitchen-timer');
  let playlist = S.pictures.Playlist(settings.pictures.order);
  let engine = S.engines.single($('stage'), playlist, { everyMs: settings.pictures.everySec * 1000 });
  let piwigoRecords = [];
  let stopPiwigo = null;

  function gather() {
    const p = settings.pictures;
    const bundled = p.bundled ? S.pictures.bundled(S.bundled || []) : [];
    const fromUploads = p.uploads ? uploads.list().catch(function () { return []; }) : Promise.resolve([]);
    return fromUploads.then(function (up) {
      playlist.set(bundled.concat(up, piwigoRecords));
      engine.refresh();
    });
  }
  function startPiwigo() {
    if (stopPiwigo) stopPiwigo();
    stopPiwigo = null; piwigoRecords = [];
    const p = settings.pictures;
    if (!p.piwigoUrl) { gather(); return; }
    /* Re-read every 30 minutes so new pictures appear; a minute after a failure. */
    stopPiwigo = S.repeat(function () {
      return S.pictures.piwigo(p.piwigoUrl).pictures(p.piwigoAlbum).then(
        function (recs) { piwigoRecords = recs; setPiwigoStatus(recs.length + ' pictures from Piwigo.'); return gather(); },
        function (err) { setPiwigoStatus('Piwigo did not answer (' + err.message + '). Trying again in a minute.'); throw err; });
    }, 30 * 60 * 1000, 60 * 1000);
  }
  function setPiwigoStatus(text) { $('piwigo-status').textContent = text; }
  function restartPictures() {
    engine.stop();
    $('stage').textContent = '';
    playlist = S.pictures.Playlist(settings.pictures.order);
    engine = S.engines.single($('stage'), playlist, { everyMs: settings.pictures.everySec * 1000 });
    engine.start();
    startPiwigo();
  }

  /* ---- Timers ---- */
  const alarm = S.time.Alarm(S.alarmSound || null, 5000);
  const rows = new Map();  // id -> {row, go, left}
  const ICON = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>',
  };
  function iconButton(cls, label, svg, onclick) {
    const b = S.el('button', { type: 'button', class: 'control ' + cls, 'aria-label': label, onclick: onclick });
    b.innerHTML = svg;  // fixed markup from ICON above, never data
    return b;
  }
  function render(list) {
    const box = $('timers');
    const seen = new Set();
    list.forEach(function (t) {
      seen.add(t.id);
      let r = rows.get(t.id);
      if (!r) {
        const go = iconButton('go', 'Pause', ICON.pause, function () { countdowns.toggle(t.id); });
        const plus = S.el('button', { type: 'button', class: 'control plus', 'aria-label': 'Add one minute', text: '+1',
          onclick: function () { countdowns.addMs(t.id, 60000); } });
        const left = S.el('div', { class: 'left', role: 'timer' });
        const del = iconButton('delete', 'Delete', ICON.trash, function () { countdowns.remove(t.id); });
        const row = S.el('div', { class: 'timer' }, [go, plus, left, del]);
        box.appendChild(row);
        r = { row: row, go: go, left: left, state: '' };
        rows.set(t.id, r);
      }
      r.left.textContent = S.time.hms(t.leftMs);
      const state = t.ringing ? 'ringing' : (t.running ? 'running' : 'paused');
      if (state !== r.state) {
        r.state = state;
        r.row.classList.toggle('is-ringing', t.ringing);
        r.row.classList.toggle('is-paused', state === 'paused');
        r.go.innerHTML = state === 'running' ? ICON.pause : ICON.play;
        r.go.setAttribute('aria-label', state === 'running' ? 'Pause' : (t.ringing ? 'Stop the alarm' : 'Go on'));
      }
    });
    rows.forEach(function (r, id) { if (!seen.has(id)) { r.row.remove(); rows.delete(id); } });
    box.classList.toggle('one', list.length === 1);
  }
  const countdowns = S.time.Countdowns(store, render, function (ringing) {
    if (ringing) alarm.start(); else alarm.stop();
  });

  /* ---- Keypad ---- */
  let digits = S.time.keypad.clear();
  function showDigits() { $('keypad-time').textContent = S.time.keypad.show(digits); }
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Back'].forEach(function (k) {
    $('keypad-keys').appendChild(S.el('button', { type: 'button', text: k, onclick: function () {
      digits = k === 'Clear' ? S.time.keypad.clear() : k === 'Back' ? S.time.keypad.back(digits) : S.time.keypad.push(digits, k);
      showDigits();
    } }));
  });
  $('add-timer').addEventListener('click', function () { digits = S.time.keypad.clear(); showDigits(); $('keypad').showModal(); });
  $('keypad-cancel').addEventListener('click', function () { $('keypad').close(); });
  $('keypad-start').addEventListener('click', function () {
    const ms = S.time.keypad.ms(digits);
    if (ms <= 0) { $('keypad-time').animate([{ color: '#d62828' }, { color: 'inherit' }], 600); return; }
    countdowns.add(ms);
    $('keypad').close();
  });

  /* ---- Screen: stay awake and sound need a first tap; full screen ---- */
  const awake = S.stayAwake();
  function showAwake() {
    $('awake-how').textContent = !settings.awake ? 'The tablet may dim and sleep as usual.'
      : awake.how === 'wakelock' ? 'Kept on by the browser.'
      : awake.how === 'nosleep' ? 'Kept on by a silent video (this browser has no screen lock here).'
      : 'Tap the screen once to keep it on.';
  }
  function firstTap() {
    alarm.unlock();
    if (settings.awake) awake.enable().then(showAwake);
  }
  document.addEventListener('pointerdown', firstTap, { once: true });
  if (settings.awake) awake.enable().then(showAwake);  // a wake lock may be granted without a tap
  $('open-fullscreen').addEventListener('click', function () { S.toggleFullscreen(); });

  /* The switch to the Timer App, when the build carries it (build.json "include"). One way only: the Timer App has
     no way back here (Andy, 2026-12-03); Chrome's Back returns. */
  ((S.build || {}).links || []).forEach(function (link) {
    const a = $('open-timer-app');
    a.href = link.href; a.textContent = link.title; a.hidden = false;
  });
  S.idleChrome(4000);

  /* ---- Settings dialog ---- */
  function renderThumbs() {
    const box = $('pics-thumbs');
    return uploads.list().then(function (list) {
      box.textContent = '';
      list.forEach(function (r) {
        const fig = S.el('figure', {}, [S.el('img', { src: r.thumb, alt: r.title })]);
        fig.appendChild(S.el('button', { type: 'button', 'aria-label': 'Remove ' + r.title, text: '×', onclick: function () {
          uploads.remove(r.uploadId).then(renderThumbs).then(gather);
        } }));
        box.appendChild(fig);
      });
    }).catch(function () { box.textContent = 'Pictures can’t be kept in this browser.'; });
  }
  function fillSettings() {
    const p = settings.pictures, w = settings.weather;
    $('pics-bundled').checked = p.bundled;
    $('pics-bundled-n').textContent = String((S.bundled || []).length);
    $('pics-uploads').checked = p.uploads;
    $('piwigo-url').value = p.piwigoUrl;
    $('pics-every').value = p.everySec;
    $('pics-order').value = p.order;
    if (!$('piwigo-album').querySelector('option[value="' + p.piwigoAlbum + '"]')) {
      $('piwigo-album').appendChild(S.el('option', { value: String(p.piwigoAlbum), text: 'Album ' + p.piwigoAlbum }));
    }
    $('piwigo-album').value = String(p.piwigoAlbum);
    $('wx-on').checked = w.on;
    $('wx-place').textContent = w.label;
    document.querySelectorAll('input[name="wx-unit"]').forEach(function (r) { r.checked = r.value === w.unit; });
    $('awake').checked = settings.awake;
    showAwake();
    const b = S.build || {};
    $('build-info').textContent = 'Kitchen Timer' + (b.commit ? ', build ' + b.commit + ' of ' + b.built : '') + '.';
    renderThumbs();
  }
  $('open-settings').addEventListener('click', function () { fillSettings(); $('settings').showModal(); });
  $('settings-close').addEventListener('click', function () { $('settings').close(); });

  $('pics-bundled').addEventListener('change', function (e) { settings.pictures.bundled = e.target.checked; save(); gather(); });
  $('pics-uploads').addEventListener('change', function (e) { settings.pictures.uploads = e.target.checked; save(); gather(); });
  $('pics-add').addEventListener('click', function () { $('pics-file').click(); });
  $('pics-file').addEventListener('change', function (e) {
    uploads.add(e.target.files).then(function () { e.target.value = ''; return renderThumbs(); }).then(gather);
  });
  $('pics-every').addEventListener('change', function (e) {
    const n = Math.min(3600, Math.max(3, Math.round(+e.target.value || 5)));
    e.target.value = n; settings.pictures.everySec = n; save(); engine.setEvery(n * 1000);
  });
  $('pics-order').addEventListener('change', function (e) { settings.pictures.order = e.target.value; save(); restartPictures(); });
  $('piwigo-url').addEventListener('change', function (e) {
    settings.pictures.piwigoUrl = e.target.value.trim(); save();
    setPiwigoStatus(settings.pictures.piwigoUrl ? 'Reading Piwigo…' : '');
    startPiwigo();
  });
  $('piwigo-album').addEventListener('change', function (e) { settings.pictures.piwigoAlbum = +e.target.value; save(); startPiwigo(); });
  $('piwigo-find').addEventListener('click', function () {
    const url = $('piwigo-url').value.trim();
    if (!url) { setPiwigoStatus('Type the Piwigo address first.'); return; }
    setPiwigoStatus('Asking Piwigo for its albums…');
    S.pictures.piwigo(url).albums().then(function (albums) {
      const sel = $('piwigo-album');
      sel.textContent = '';
      sel.appendChild(S.el('option', { value: '0', text: 'All pictures' }));
      albums.forEach(function (a) { sel.appendChild(S.el('option', { value: String(a.id), text: a.label + ' (' + a.count + ')' })); });
      sel.value = String(settings.pictures.piwigoAlbum);
      if (sel.value !== String(settings.pictures.piwigoAlbum)) sel.value = '0';
      setPiwigoStatus(albums.length + ' albums with pictures.');
    }, function (err) {
      setPiwigoStatus('Piwigo did not answer (' + err.message + '). From a file, Piwigo must allow other pages to read it.');
    });
  });

  $('wx-on').addEventListener('change', function (e) { settings.weather.on = e.target.checked; save(); startWeather(); });
  document.querySelectorAll('input[name="wx-unit"]').forEach(function (r) {
    r.addEventListener('change', function () { settings.weather.unit = r.value; save(); startWeather(); });
  });
  function findPlace() {
    const q = $('wx-search').value.trim();
    const box = $('wx-results');
    if (q.length < 2) return;
    box.textContent = 'Searching…';
    S.weather.findPlace(q).then(function (places) {
      box.textContent = places.length ? '' : 'No place by that name.';
      places.forEach(function (pl) {
        box.appendChild(S.el('button', { type: 'button', text: pl.label, onclick: function () {
          Object.assign(settings.weather, { label: pl.label, lat: pl.lat, lon: pl.lon });
          save(); $('wx-place').textContent = pl.label; box.textContent = ''; $('wx-search').value = ''; startWeather();
        } }));
      });
    }, function () { box.textContent = 'The search needs internet.'; });
  }
  $('wx-find').addEventListener('click', findPlace);
  $('wx-search').addEventListener('keydown', function (e) { if (e.key === 'Enter') findPlace(); });
  $('awake').addEventListener('change', function (e) {
    settings.awake = e.target.checked; save();
    if (settings.awake) awake.enable().then(showAwake); else { awake.disable(); showAwake(); }
  });

  /* ---- Go ---- */
  engine.start();
  startPiwigo();   // also gathers the bundled and uploaded pictures
  startWeather();

  S.kitchen = { countdowns: countdowns, alarm: alarm, settings: function () { return settings; } };  // for tests
})(window.Screens);
