# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

## 1.9.0 — 2026-12-11

- The menu bar item is an Electron `Tray` with a template cloud icon (drawn by `scripts/make-icons.mjs`, copied next to the main script at build, as in Right on Time). The page works out the text (`menuBarState`) and sends it over one IPC channel; the main process checks the payload (a string up to 12 characters and up to five short strings) before using it and only rebuilds the menu when the content changes. The temperature updates whenever the forecast does, which is every ten minutes while the app runs, including with the window closed, but not after ⌘Q. Showing it is a setting (`menuBar`, on by default) and the toggle appears only in the Mac app.
- Screensaver faces share the clock app's cover mechanism: it covers the window, asks for fullscreen where allowed, and ends on a key, a click or a mouse move of more than 40 px, swallowing that input. The Sky scene is plain CSS: particles placed by a repeatable pseudo-random function, so the scene looks the same each time, animated with transforms only. Reduced-motion settings stop the animation. Automatic start uses the same idle timer as the clock app and only fires on the Now screen with no panel open.
- The 3D dial is now a lazy chunk. Three.js (about 530 KB) used to be part of the main script; the main script is now about 297 KB (from 830 KB) and the three-using screens load on demand. The service worker still precaches every chunk, so the dial works offline.
- Not done: moon times, and a menu-bar-only mode with no Dock icon. Both would be their own change.

## 1.8.0 — 2026-12-11

- Sunrise and sunset come from the forecast request (two more daily fields, no new service). Open-Meteo gives them as local wall-clock text, so the forecast now also keeps the place's UTC offset (`utc_offset_seconds`) to turn them into real moments. Copies saved by older versions have no offset, so they are discarded once and the next fetch replaces them.
- Golden hour is not in the forecast, so it is worked out from the sun's height (the usual low-precision solar position formulas, good to a minute or two). Golden hour is taken as the sun being below 6° above the horizon, found by bisection between sunrise and solar noon and between solar noon and sunset. If the sun never gets above 6.5° that day there is no golden hour and the screen shows a dash. The Orlando case in the tests (11 Dec) gives 36 minutes either side, and the sunrise and sunset shown match the forecast data.
- The moon is computed offline from a known new moon (6 Jan 2000 18:14 UTC) and the mean synodic month of 29.53 days. It is good to about a day, which is enough for phase names, percent lit and "next full moon" dates; the real month varies by up to half a day. Percent lit is (1 − cos(2π·phase))/2. The picture is drawn as seen from the northern hemisphere (lit on the right while waxing); in the south the moon appears flipped.
- Moonrise and moonset are left out: they need a place-specific calculation and the forecast service does not provide them.

## 1.7.0 — 2026-12-11

- Air data comes from Open-Meteo's separate air quality service (`air-quality-api.open-meteo.com`), added to the content security policy. It is fetched only while the Air screen is open and again every 30 minutes; the weather forecast request is unchanged.
- The index shown is the US AQI (0–500, gauge scale to 300), not the European one, to match the "Unhealthy for sensitive groups" wording most people know. Levels follow the US EPA breakpoints.
- UV on the gauge is the current-hour value already in the forecast, so no extra request. The level names are the same as the UV measure on the Now screen.
- Pollen comes back null everywhere outside Europe (checked: Orlando all null, Paris numeric). Null kinds are dropped, zeros are kept, so "None" means measured zero and "No data here" means the model has nothing. Pollen levels (None under 1, Low under 20, Moderate under 80, High under 200, Very high above) are approximate grains/m³ cut-offs, and the screen says it is a forecast model, not a count.
- The gauge is a plain SVG half circle (bands + needle), no library. A reading of nothing greys the bands and hides the needle.

## 1.6.0 — 2026-12-11

- The tint maps the WMO weather code and day/night flag to one of seven skies (`src/theme/tint.ts`) and mixes a fixed colour into the theme: 16% into the background, 12% into the dial body, 20% into the globe ocean. Text and accent are untouched, so contrast is unchanged in practice; a test checks the Dark theme's text stays above 7:1 in every sky. The tint is applied after the theme is resolved, so everything (map choice of light or dark basemap, globe, dial) follows it. The editor works on the untinted theme so saved colors are never the tinted ones.
- Looks save only `theme, accent, pack, sound, tint, unit, hour12`. Applying one replaces those fields; it never touches places or alerts.
- Backups are a JSON file with `app`, `format: 1` and a `data` object keyed by storage name. Every section is run through the same parser the app uses when reading its own storage, so a hand-edited or foreign file cannot inject bad values. Files over 1 MB or from another app are refused with a plain message, and the user confirms before anything is overwritten. The forecast cache and sent-alert record are left out on purpose.
- Sound packs and the custom theme parser already existed from the first scaffold; this release adds the interface for them.

## 1.5.0 — 2026-12-11

- Alerts have their own forecast fetch for the current place, every 15 minutes, and look at the result every 30 seconds. They do not depend on the screens, so they keep running with the window hidden. They stop when the app is quit or the web page is closed.
- Rain soon fires when the current hour is not already likely or rainy and a later hour in the next three has at least a 60% chance. Rough weather looks twelve hours ahead for thunderstorm, heavy rain or snow, freezing rain, or wind of 60 km/h or more. Wind is the average at 10 m, so gusts are not counted.
- Each alert has a key (the event and the place, and for rough weather the kind and the day). Sent keys are kept for three days, so a restart or reload never repeats an alert, and a blocked notification is not retried every half minute.
- Quiet hours may run past midnight and apply to everything, including the morning summary, which can be sent from its time up to three hours later. The sheet warns when the summary time falls inside quiet hours.
- The Mac app shows notifications through its main process, so clicking one brings the window back. The web version uses the browser's notifications and asks permission when the first alert is switched on. The app cannot see macOS's own notification setting, so the sheet only points to System Settings.
- The Mac window no longer lets background timers slow down, so alerts and the 30-second check run on time while hidden.
- Alerts follow the place on the Now screen, not every saved place.

## 1.4.0 — 2026-12-11

- The map is a small tile viewer written for this app (Web Mercator maths, drag, scroll and button zoom) rather than a map library, so it adds no dependency. Whole-number zoom from 3 to 9.
- Radar pictures come from RainViewer: the last 13 pictures, ten minutes apart. Its tiles stop at zoom 7, so closer views stretch coarser tiles. The radar layer also uses one zoom level coarser than the map, which is a quarter of the downloads and looks the same, since radar is soft.
- The free radar service answers "429" when asked for too much too fast. An early version fetched every picture for every view and hit that straight away. Now only the picture on screen is fetched. Pressing Play fetches the rest, three at a time. Tiles are cached by the browser, so seeing a picture again costs nothing.
- While playing, the previous picture stays underneath for 0.4 s, so a picture that is still loading never flashes empty.
- The map background is Esri's grey canvas (light or dark to match the theme) with its place-name layer drawn above the rain. CARTO's free tiles were tried first and now stamp "API key required" across the map, so they were dropped.
- The picture list is checked: the host must be a rainviewer.com address and each path a plain radar id. It refreshes every five minutes while the screen is open.
- Fixed in passing: the Places screen reused a class name from the search sheet, which stacked its view buttons and collapsed the globe.

## 1.3.0 — 2026-12-11

- All saved places are fetched in one request (Open-Meteo accepts a list of coordinates), only while the Places screen is open, every ten minutes. A place whose answer is unusable keeps its last numbers.
- Saved places are checked when read; duplicates (places within about a kilometre) and anything past 12 are dropped.
- The place you chose in earlier versions is added to the list on first launch, so nothing is lost.
- "Use my location" rounds to two decimals (about 1 km) before saving, and the place is simply called "My location". Open-Meteo has no reverse lookup, so it is not named after a town.
- The Mac app allows only the location permission, and only for its own page, and declares a location usage message. macOS's own location prompt and Electron's location lookup can still refuse; if so the app says so and points to search. This could not be tested without a signed build.
- The globe is the same shader as Right on Time's world clock, loaded on demand. Its ocean and land colours come back as theme colours.
- Globe tags are buttons; hidden ones (on the far side) cannot be clicked.

## 1.2.1 — 2026-12-11

- The hour strip scrolled the chosen hour into view with an effect written as an arrow expression. The Mac app's current Chromium returns a promise from `scrollIntoView`, so React took that promise for a cleanup function and threw "is not a function" when the Hourly screen closed, which removed the whole page. The effect now has a body that returns nothing. Two other one-line effects (the dial's colours and resetting the hour) got the same treatment so they cannot do the same later.
- Found by running the built app against a copy of the saved state and watching its console while switching screens.

## 1.2.0 — 2026-12-11

- One request now returns current conditions, 7 days of hourly data and daily summaries. The app keeps the 48 hours starting with the current hour (the hourly table starts at midnight, so earlier hours are dropped).
- An hour missing any of its core numbers is skipped, not shown as zero. Missing rain chance or UV count as 0; a missing day is dropped.
- Times are wall-clock times at the chosen place. They are formatted from their own numbers rather than converted through your time zone, so Tokyo's 3 PM reads 3 PM wherever you are.
- The saved copy includes hours and days, is stamped with when it was fetched and which place it is for, and is checked again when read. A copy for another place is never shown.
- The hour dial stops at the ends of the 48 hours instead of wrapping. At an end the knob can turn a little further than the number; it lines up again on the next change.
- Arrow keys and swipes move the measure on Now and the hour on Hourly. The Week screen ignores them.
- 12/24 hour starts from your locale. The dial and 3D scene are the same code as Right on Time's.

## 1.1.0 — 2026-12-11

- Data comes from Open-Meteo: one forecast request (current conditions plus today's hourly UV and rain chance) and one city search. Values are kept in metric and converted when shown, so switching °C/°F never refetches.
- UV and rain chance are for the current local hour at the place, matched by the hour in the place's own time zone.
- Search waits 300 ms after typing stops and cancels any request still in flight.
- Responses are checked field by field; anything missing is treated as an error, not shown as zero. The last good answer is saved per place and shown, marked out of date, if a refresh fails.
- Refreshes run every ten minutes, when the page becomes visible again, and when the network returns.
- Only the chosen place's coordinates are sent to Open-Meteo.
- Rain is "chance this hour", not total rainfall. Hourly and daily forecasts arrive in v1.2.0.

## 1.0.0 — 2026-12-11

- The shell reuses Right on Time's theme system, click sounds, settings storage, update button and release pipeline, so later stages start from tested parts.
- Saved settings use the `weather-or-not.` prefix, so nothing collides with Right on Time on the same origin.
- The default unit comes from the browser's locale: °F for the US, Liberia and Myanmar, °C elsewhere.
- The Mac app updates itself the same way as Right on Time (download, checksum, bundle id and version checks, swap after quit). Without a paid Apple signature it falls back to opening the download page when it cannot replace itself.
- The Content Security Policy already allows the two Open-Meteo hosts the forecast will use; nothing else.
- No tray, keep-awake or time-sync code is carried over. The menu bar arrives in v1.9.0.
