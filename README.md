# Kitchen Timer

**A kitchen clock for a tablet.** Several countdown timers at once, big enough to read across the room, with the time,
date and temperature, over your own pictures quietly changing in the background. It runs from a folder in a
browser, with no server and no internet needed.

![Two timers running over a landscape picture, with the clock, date and temperature in the corner](docs/screenshots/timers.jpg)

> 📸 **To add:** a photo of the Kitchen Timer on the real tablet in the kitchen (`docs/screenshots/in-the-kitchen.jpg`).

## What it does

- **As many timers as you need.** Tap **+**, type the time on the keypad and press Start. Every timer gets its own
  row with pause, **+1 minute** and delete.
- **A keypad like a microwave's.** Digits fill `HH:MM:SS` from the right: `1`, `3`, `0` is a minute and a half.
- **Timers that don't drift.** Each one counts to an end time, so a dimmed or sleeping tab can't slow it down. Timers
  survive a reload or a browser restart.
- **An alarm you can't miss.** A finished timer blinks red and rings until you touch it. Pause silences it; +1 gives
  it another minute.
- **One timer? It goes big.** With a single timer running, it fills the top of the screen.
- **Your pictures behind it all.** From the app's own folder, from pictures you add on the tablet (they stay in the
  browser), or, optionally, from a [Piwigo](https://piwigo.org/) photo gallery.
- **The temperature,** from Open-Meteo for any city you pick, when there's internet. Without it, everything else
  carries on.
- **Stays awake** and goes full screen, so the tablet doesn't dim in the middle of dinner.

| Setting a timer | One timer, drawn large |
|---|---|
| ![The keypad dialog showing 00:01:30](docs/screenshots/keypad.jpg) | ![A single large timer](docs/screenshots/one-timer.jpg) |

> 📸 **To add:** a short GIF of a timer finishing: blinking red, then +1 tapped (`docs/screenshots/ringing.gif`).

## Get started

1. Download this repository (**Code › Download ZIP**) and unzip it somewhere that stays, such as
   `C:\KitchenTimer\`.
2. Open `index.html` in Chrome or Edge.
3. **Tap the screen once.** Browsers only let a page make sound, and keep the screen on, after a tap.

For a dedicated kitchen screen on Windows, a desktop shortcut can start it full screen:

```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --start-fullscreen "file:///C:/KitchenTimer/index.html"
```

(`--kiosk` instead of `--start-fullscreen` locks it full screen until Alt+F4.)

## Settings

The gear (tap the screen first if the buttons have faded away) opens Settings. Everything is saved on that device.

| | |
|---|---|
| **Pictures** | Use the pictures in the folder, pictures added on this tablet, or both; how many seconds each stays; in order or shuffled |
| **Weather** | On or off; find your city by name; °F or °C |
| **Screen** | Keep the screen on |

**Pictures in the folder:** a page opened from a file can't look inside a folder, so list them: put the files in
`pictures/` and their names in `pictures/list.js`:

```js
Screens.bundled = ["pictures/garden.jpg", "pictures/beach.jpg"];
```

**An alarm sound (optional):** put `alarm.mp3` in a `sounds/` folder and add
`Screens.alarmSound = "sounds/alarm.mp3";` to `build-info.js`. Without one, it beeps.

## How it's built

Plain HTML, CSS and JavaScript, no build step and no frameworks. The `core/` folder holds the parts it shares with
its sibling apps (the screen handling, timers, pictures and weather); `app.js` is the kitchen screen itself. Icons are
inline SVG and the font is the system's, so nothing is fetched to draw the page.

**Sibling apps:** [Timer App](https://github.com/JohnnyKITT/timer-app) (a presentation timer) ·
[WallFrames](https://github.com/JohnnyKITT/wallframes) (a photo wall) ·
[Directory Slideshow](https://github.com/JohnnyKITT/directory-slideshow) (an image review tool) ·
[Time Hacker 3000](https://github.com/JohnnyKITT/time-hacker-3000) (a world clock).

## Credits and licence

Weather data by [Open-Meteo.com](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
Screen-awake fallback by [NoSleep.js](https://github.com/richtr/NoSleep.js). Full list in [CREDITS.md](CREDITS.md).

[MIT](LICENSE) © Andy Kendrick. Written with AI help (Anthropic's Claude).
