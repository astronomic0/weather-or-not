# Weather or Not: plan

A minimal, tactile weather app for Mac, with a web version. Public repo at `astronomic0/weather-or-not`. Built the same way as Right on Time.

## Design

- **Giant numbers are the interface.** One screen, one thing, almost no chrome. Swipe the hero between temperature, feels-like, wind, humidity, UV, rain chance and pressure.
- **A few physical 3D controls:** the hourly scrub dial, the unit switch, the globe.
- **Everything reacts:** dials click through detents, buttons press and spring back, digits roll when the number changes, rain and snow bursts on switching conditions.
- **Navigation:** a small mode switcher, number keys, and swiping.
- **Weather-tinted themes:** the palette shifts with conditions and time of day (clear day warm, overcast grey, storm dark, night deep blue). Manual themes and a color editor stay available and override the tint.
- **Sound packs:** Mechanical, Arcade, Soft, generated in code, with volume and mute.

## Data

- **Open-Meteo** for forecast, air quality, pollen, and city search. Free, no API key, no account.
- Responses cached on the device so the app opens instantly and works offline with the last data, clearly marked as stale.
- Radar pictures from RainViewer (free, no key, last two hours), on Esri's grey canvas map. Both can see your IP address and the area you view.
- Location comes from search or, if you allow it, your device. Nothing is sent anywhere except coordinates to the weather service.

## Releases

Each stage is its own GitHub release. You try it and OK the next one before I start it.

| Version | Stage | What's in it | You check |
|---|---|---|---|
| v1.0.0 | Shell | Empty app for Mac and web, update button, release pipeline, changelog and docs | It installs, opens, and the website loads |
| v1.1.0 | Look and feel | Giant type, light and dark themes, swipeable hero with live current conditions, city search, °C/°F, Mechanical sounds | It looks and feels right; the update from v1.0.0 works |
| v1.2.0 | Forecast | Hourly strip with scrub dial, 7-day outlook, rain chance, feels-like, offline cache with stale marker | Numbers match another weather source |
| v1.3.0 | Places | Saved locations with grid, list and 3D globe, current-location button | Switching between cities, globe interaction |
| v1.4.0 | Radar | Precipitation map with play-back, zoom, and saved-location pins | Radar animates and stays smooth |
| v1.5.0 | Alerts | Rain-soon, severe weather and morning summary notifications; quiet hours | Notifications fire with the window closed |
| v1.6.0 | Make it yours | Weather-tinted themes, color editor, presets, Arcade and Soft sounds, export and import | Tint follows conditions; saving and switching presets |
| v1.7.0 | Air and body | Air quality, UV and pollen gauges | Gauges match the source data |
| v1.8.0 | Sky | Sunrise, sunset, golden hour, moon phase | Times match for your city |
| v1.9.0 | Everywhere | Menu bar temperature, screensaver faces, animation and speed polish | The whole app, start to finish |

Bug fixes between stages are patches (v1.1.1). v2.0.0 is saved for a redesign or a change that breaks saved settings.

## Repo layout (same as Right on Time)

| File | For |
|---|---|
| `CHANGELOG.md` | Everyday users: what changed in each release |
| `DETAILED_CHANGELOG.md` | The reasoning and technical detail behind each entry |
| `README.md` | What the app is and how to install it |
| `MANUAL.md` | How to use every feature |
| `ARCHITECTURE.md`, `PROJECT.md` | How it's designed and how the project is organized |
| `PRIVACY.md`, `TERMS.md`, `LICENSE`, `THIRD-PARTY-NOTICES.md` | Legal and privacy |
| `src/`, `apps/`, `tests/`, `scripts/` | Code, Mac app shell, tests, tooling |
| `.github/workflows/` | `ci`, `mac-test-build`, `release`, `deploy-pages` |

Source folders mirror the clock app: `src/hero`, `src/forecast`, `src/places`, `src/radar`, `src/alerts`, `src/air`, `src/sky`, `src/saver`, plus shared `src/theme`, `src/ui`, `src/lib`, `src/three`.

## Release routine

1. Write the changelog entry: plain language, grouped under **Added**, **Changed** and **Fixed**.
2. Tag the version. GitHub Actions tests, builds the Mac app and publishes the release.
3. That version's changelog entry becomes the release notes.
4. The website updates to the same version.

## How it's built

- TypeScript, React and Vite, shared by both versions
- Three.js for the 3D parts and weather particles, Web Audio for sound
- Electron for the Mac app; an installable, offline-capable web app on GitHub Pages
- Settings, saved places and presets stored on your device
- Reuse from Right on Time: theme system, color editor, sound engine, dial, update button, settings persistence, swipe, release pipeline

## Limits to know about

- **First launch shows a Mac security warning,** because the app isn't signed with a paid Apple account.
- **Self-updating without signing is the riskiest part.** I'll test it locally before v1.0.0 ships. If it fails, the button will open the download page instead.
- **Alerts need the app running.** Closing the window is fine; quitting is not. Web alerts only fire while the page is open.
- **Forecasts are estimates.** Open-Meteo is model data, not an official warning service, so severe weather alerts are a convenience, not a safety system.
- **Radar coverage varies** by region. The free source shows only the last two hours, stops at a fairly coarse zoom, and limits how fast pictures can be fetched.
- **Web and Mac don't sync** settings or saved places with each other.
