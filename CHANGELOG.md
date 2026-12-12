# Changelog

User-facing release notes for Weather or Not. Brief summaries of what
changes in each release, written for people who use the app. For the
reasoning and technical detail behind each entry, see
`DETAILED_CHANGELOG.md`.

<!--
Newest release goes at the top, in this shape:

## X.Y.Z — YYYY-MM-DD

### Added

- **Short headline.** One or two plain sentences about what you can now do.

### Changed

### Fixed

Leave out any section that has nothing in it.
-->

## 1.9.0 — 2026-12-11

### Added

- **Menu bar temperature (Mac app).** The current temperature sits in the menu bar beside a small cloud, and follows your °C or °F choice. Click it for the place, conditions, feels-like, and today's high and low. Turn it off in Style.
- **Screensaver.** Press Z, or use Style, for a full-screen face. **Sky** plays the weather behind a giant temperature: rain, snow, stars at night, drifting clouds, a warm glow in the sun, lightning in storms. **Drift** moves the temperature slowly around the screen. **Week** shows seven days.
- **Start by itself.** Choose Never, or after 2, 5 or 10 minutes without input on the Now screen. Any key or click ends it.
- Your screensaver choices are included in backups.

### Changed

- The app opens faster: the 3D dial now loads only when you open the Hourly screen, so the main download is about a third of what it was.

## 1.8.0 — 2026-12-11

### Added

- **Sky screen.** Press S or click Sky at the top. A sun path for today with a dot where the sun is now, and the time left until sunset.
- **Sunrise and sunset.** Local times for the place you are looking at, shown in your 12 or 24 hour choice.
- **Golden hour.** The soft low-light time after sunrise and before sunset, marked in gold on the sun path.
- **Solar noon and daylight.** When the sun is highest and how long the day is.
- **Moon.** Today's phase drawn as a moon, how much of it is lit, and the dates of the next full and new moon.

### Changed

- Where the sun does not rise or set (near the poles in winter or summer), the screen says so.

## 1.7.0 — 2026-12-11

### Added

- **Air screen.** Press Q or click Air at the top for three gauges: air quality, UV index and pollen, for the place on your Now screen.
- **Air quality.** The US index with its level (Good to Hazardous), plus fine particles (PM2.5), coarse particles (PM10) and ozone.
- **UV.** Today's UV index right now, with its level, on a dial.
- **Pollen.** Alder, birch, grass, mugwort, olive and ragweed, with the strongest one on the gauge. This data only covers Europe, so elsewhere the screen says there is none instead of guessing.

## 1.6.0 — 2026-12-11

### Added

- **Weather-tinted themes.** The background takes a soft wash of the sky at the place you are looking at: warm for sun, deep blue for clear nights, blue for rain, icy for snow, violet for storms. It is on by default and can be turned off.
- **Style panel.** Press comma or click Style at the bottom for themes, sounds, looks and backup in one place.
- **Make your own theme.** Start from the theme you are using and pick all six colors. You get a warning if the numbers would be hard to read.
- **Looks.** Save your theme, tint, sounds, units and time format under a name and switch back with one click.
- **Sounds.** Choose Mechanical, Arcade or Soft clicks.
- **Export and import.** Save your settings, themes, looks, alerts and places to a file and bring them back on another device.

## 1.5.0 — 2026-12-11

### Added

- **Alerts.** Press B or click Alerts at the bottom to choose notifications for the place on your Now screen. All of them start off.
- **Rain soon.** A notification when rain turns likely in the next three hours.
- **Rough weather.** Storms, heavy rain or snow, freezing rain and strong wind coming in the next twelve hours. This is forecast data, not an official warning.
- **Morning summary.** Today's conditions, high, low and chance of rain, once a day at a time you pick.
- **Quiet hours.** No alerts between two times, from 10 PM to 7 AM to begin with.
- **Send a test** to check that notifications reach you.

### Changed

- **The Mac app keeps checking with its window closed.** Quit it with ⌘Q and alerts stop.

## 1.4.0 — 2026-12-11

### Added

- **Radar screen.** Press R or click Radar for a rain map centred on your place, with all your saved places marked on it.
- **Play-back.** Press Play (or Space) to watch the last two hours of rain, or drag the slider to a moment. **,** and **.** step one picture at a time.
- **Pan and zoom.** Drag the map, scroll or press + and −. **C** (or ◎) brings it back to your place.

### Changed

- **Screen names at the top** now include Radar.

## 1.3.0 — 2026-12-11

### Added

- **Places screen.** Press P or click Places. Save up to 12 cities and see them all at once.
- **Grid, List and Globe.** Grid tiles and list rows show each place's temperature, conditions, high and low, and local time. The 3D globe shows where they are with the day and night line; drag to spin it and click a tag to open that place.
- **Add and remove places.** Press A or **+ Add a place** to search. Hover a place and click × to remove it.
- **Use my location.** Adds where you are, rounded to about a kilometre. On the Mac app this may not work (see the manual); searching always does.
- **Press V** to switch between Grid, List and Globe.

### Changed

- **Clicking the place name** under the number now opens Places.
- **The city you chose before** is kept and added to your places.

## 1.2.1 — 2026-12-11

### Fixed

- **Blank window in the Mac app.** Leaving the Hourly screen could empty the whole window. Switching screens is safe again.

## 1.2.0 — 2026-12-11

### Added

- **Hourly screen.** Press H or click Hourly. A strip shows the next 48 hours with temperature and rain chance. Turn the 3D dial, use ← and →, swipe, or click an hour, and the giant number shows that hour for the measure you picked.
- **Week screen.** Press W or click Week. Seven days with conditions, rain chance, and a bar showing each day's low and high.
- **Now screen.** Press N. The measures (Temp to Pressure) now sit under the number and work on Now and Hourly.
- **12 or 24 hour.** Press K to switch how hours are shown.
- **Saved forecast.** The whole forecast is kept on your device. Offline, the app shows it, says it is out of date and how long ago it was fetched.

### Changed

- **Screen names at the top** are now Now, Hourly and Week.

## 1.1.0 — 2026-12-11

### Added

- **Live weather.** Search for a city and see its current conditions, refreshed every ten minutes.
- **Swipe the giant number.** Temp, Feels like, Wind, Humidity, UV, Rain and Pressure. Swipe sideways with two fingers, press 1 to 7, use the arrow keys, or click a name.
- **Digits that roll** when the number changes.
- **Last numbers kept.** If you are offline, the app shows the last weather it got and says it is out of date.

### Changed

- **Units follow °C/°F.** Wind is in km/h or mph and pressure in hPa or inHg.

## 1.0.0 — 2026-12-11

### Added

- **The shell.** An empty Weather or Not for Mac and the web, ready for the forecast to arrive in the next release.
- **Themes and sounds.** Press T for the next theme and M to turn click sounds on or off.
- **°C or °F.** Press U to switch. It starts in whatever your region uses.
- **Update button.** The Mac app checks for new versions and installs them when you say so. The web app offers a reload.
