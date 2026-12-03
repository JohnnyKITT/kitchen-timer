/* Screens core: weather. Open-Meteo (open-meteo.com), as Time Hacker 3000 uses it: no key, current temperature and
   weather code for a latitude and longitude, and a place search that turns a city's name into one. Andy chose it
   over OpenWeatherMap on 2026-12-03, which retires an older OpenWeatherMap key. Its free use is for non-commercial
   screens (a few thousand calls a day); the timers ask once an hour. Without internet it rejects, and the app
   leaves the temperature off and asks again later (Screens.repeat). (Claude Sonnet 5.5, 2026-12-03; DS-9) */
(function (S) {
  'use strict';
  const W = S.weather = {};

  /* {temp, code, unit} now, at lat/lon. unit 'F' or 'C'. */
  W.now = function (lat, lon, unit) {
    const q = new URLSearchParams({
      latitude: lat, longitude: lon, current: 'temperature_2m,weather_code',
      temperature_unit: unit === 'C' ? 'celsius' : 'fahrenheit', timezone: 'auto',
    });
    return fetch('https://api.open-meteo.com/v1/forecast?' + q.toString())
      .then(function (r) { if (!r.ok) throw new Error('weather ' + r.status); return r.json(); })
      .then(function (j) {
        const c = j.current || {};
        if (typeof c.temperature_2m !== 'number') throw new Error('no temperature');
        return { temp: Math.round(c.temperature_2m), code: c.weather_code, unit: unit === 'C' ? 'C' : 'F' };
      });
  };

  /* Places matching a name: [{label, lat, lon, tz}], at most 8. */
  W.findPlace = function (name) {
    const q = new URLSearchParams({ name: name, count: 8, language: 'en', format: 'json' });
    return fetch('https://geocoding-api.open-meteo.com/v1/search?' + q.toString())
      .then(function (r) { if (!r.ok) throw new Error('search ' + r.status); return r.json(); })
      .then(function (j) {
        return (j.results || []).map(function (p) {
          return { label: [p.name, p.admin1, p.country].filter(Boolean).join(', '),
            lat: p.latitude, lon: p.longitude, tz: p.timezone || '' };
        });
      });
  };
})(window.Screens = window.Screens || {});
