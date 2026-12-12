# Weather or Not

A minimal, tactile weather app for Mac and the web.

**Web:** <https://astronomic0.github.io/weather-or-not/>
**Mac:** [latest release](https://github.com/astronomic0/weather-or-not/releases/latest)

So far: live conditions for any city, a swipeable giant number
(temperature, feels like, wind, humidity, UV, rain chance, pressure), a 48-hour
strip with a 3D scrub dial, a 7-day outlook, saved places with a grid, list and 3D globe, a rain radar with play-back, rain, rough-weather and morning alerts, themes,
click sounds, a °C/°F switch and an update button. See [`PLAN.md`](./PLAN.md) for what is coming and
[`CHANGELOG.md`](./CHANGELOG.md) for what has changed.

## Install on Mac

1. Download `Weather-or-Not-x.x.x-universal-mac.dmg` from the latest release.
2. Open it and drag **Weather or Not** into **Applications**.
3. First launch only: macOS blocks apps without a paid Apple signature.
   Try to open it once, then go to **System Settings → Privacy & Security**
   and click **Open Anyway**.

## Run from source

```sh
npm install
npm run dev       # web version
npm run desktop   # Mac app
npm test
```

## Rights

No license is granted. All rights reserved.
