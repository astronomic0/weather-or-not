# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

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
