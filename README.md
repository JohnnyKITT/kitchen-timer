# Kitchen Timer

A kitchen clock for a tablet: several countdown timers at once, the time, the date and the temperature, over your
own pictures changing in the background. It runs from its own folder in a browser, with no server and no internet
(the temperature needs internet; everything else doesn't).

- **Timers:** tap **+**, type the time on the keypad (it fills HH:MM:SS from the right, like a microwave), Start.
  Each timer has pause, +1 minute and delete. A finished timer rings and blinks until you touch it. Timers count to
  an end time, so they never drift, and they survive a reload.
- **Pictures:** put them in `pictures/` and list them in `pictures/list.js`, or add them from Settings (they are kept
  in the browser on that device). Optionally read them from a [Piwigo](https://piwigo.org/) gallery.
- **Settings** (the gear; tap the screen first if it has hidden): pictures, how often they change, the weather place
  and units, keeping the screen on.

## Run it

Open `index.html` in Chrome (or any current browser). For a full-screen kitchen screen on Windows, a shortcut like
`chrome.exe --start-fullscreen "file:///C:/KitchenTimer/index.html"` works; tap the screen once so the alarm may sound
and the screen stays on.

An alarm sound is optional: put an `alarm.mp3` in `sounds/` and set `Screens.alarmSound = "sounds/alarm.mp3"` in
`build-info.js`; without one it beeps.

## Credits and licence

MIT, © Andy Kendrick. Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). See `CREDITS.md`.
