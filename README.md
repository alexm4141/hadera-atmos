# HADERA / ATMOS

A live coastal meteorological command center for **Hadera, Israel** (32.4340°N, 34.9197°E · Asia/Jerusalem), built as a single-page React dashboard over a real-time atmospheric canvas.

![Dashboard](https://img.shields.io/badge/live-Open--Meteo-5eead4) ![React](https://img.shields.io/badge/React-18-7dd3fc) ![Vite](https://img.shields.io/badge/Vite-6-a78bfa)

## What it does

- **Live telemetry** from [Open-Meteo](https://open-meteo.com/) (ICON-EU) — current conditions, 24 rolling hourly points, 7 daily forecasts — with a 10-minute auto-refresh, a countdown ring, and a manual refresh button.
- **Deterministic fallback** if the network or API is unavailable, clearly marked as `DEMO FEED` / `RECONSTRUCTED OBS` in amber. Nothing silently pretends to be live.
- **Atmospheric canvas engine** (Canvas 2D): time-of-day sky palettes, sun/moon track, stars, drifting clouds, sun glitter on the sea, a Hadera coastline silhouette (including the Orot Rabin stacks), coastal haze, rain, sea spray, dust, fog, ripples and lightning.
- **Simulation dock** — Heavy Coastal Storm, Sharav Heatwave / Dust, Clear Mediterranean Night, Vibrant Sunset, High-Wind Gusts. Simulations only change the atmosphere, never the real numbers.
- **Interactive widgets**
  - Hero telemetry with animated numbers, local clock, condition art and a 12-hour sparkline.
  - Wind vector / sea-breeze compass with a rotating needle, gust factor, Beaufort scale and onshore/offshore diagnosis.
  - Solar arc scrubber — drag the arc (or use arrow keys) to preview the sky at any daylight hour. UV gauge with a radiation-load panel.
  - Barometric dial + dew-point condensation model with a live water vessel.
  - 24-hour spline chart: temperature, rain probability and UV, with hover tooltip and click/drag to lock a sky preview.
  - 7-day forecast cards with animated icons, range bars, rain/UV badges and spring-expanding details.
- **Neo-glass UI** — gradient-orbit borders, 3D pointer tilt and glare, corner brackets, layered shadows, marquee telemetry ticker, reduced-motion support.
- **Responsive** from 1920 px down to 390 px (bento grid collapses to one column; the forecast becomes a snap-scrolling rail).
- **Optional ambient audio** — browser-generated filtered coastal noise, no downloads and no autoplay.
- **Self-contained build** — fonts, CSS and JS are inlined into a single `dist/index.html`.

## Run

```bash
./start.sh         # shortcut: installs deps if needed, starts the server, opens the browser
```

Or manually:

```bash
npm install
npm run dev        # http://localhost:5173
npm start          # same, pinned to port 5173
```

A Linux desktop shortcut is included: **`HADERA-ATMOS.desktop`** — double-click it (or copy it to your desktop) to launch the server in a terminal. If the folder is moved, update the `Exec`/`Path` lines inside it.

If port 5173 is busy:

```bash
ATMOS_PORT=5174 ./start.sh
```

Production build:

```bash
npm run build      # writes dist/index.html (fully self-contained)
npm run preview
```

## Phone home-screen shortcut (start / stop)

`atmos-control.py` is a tiny always-on control server the phone's browser can reach,
so you can tap a home-screen shortcut to start or stop the app server without a
terminal. It manages the Vite server itself (the launcher `start.sh` is spawned in
the background; stop kills the whole dev-server tree by port + pattern).

```bash
python3 atmos-control.py
```

Endpoints:

| URL                       | Action                              |
| ------------------------- | ----------------------------------- |
| `http://localhost:5179/`  | Control panel (live status + buttons) |
| `http://localhost:5179/start` | One-tap: start the app server  |
| `http://localhost:5179/stop`  | One-tap: stop the app server   |
| `http://localhost:5179/status` | JSON `{ running, url }`         |

To put it on the phone's home screen (Samsung / Chrome): open
`http://localhost:5179/` → Chrome menu **⋮ → Add to home screen** → name it
**ATMOS** → Add. That single icon opens the control panel (green = running,
red = stopped). For pure one-tap start/stop, add `…/start` and `…/stop` as two
separate shortcuts instead.

> The control server only runs while the OpenChamber container is alive. If a
> shortcut shows a connection error, restart it: `python3 atmos-control.py`.

## Data source

`src/lib/weather.js` calls:

```
https://api.open-meteo.com/v1/forecast?latitude=32.4340&longitude=34.9197
  &current=...&hourly=...&daily=...&timezone=Asia%2FJerusalem&forecast_days=7
```

No API key is required. The browser must be able to reach `api.open-meteo.com`; otherwise the app falls back after the request fails.

## Project structure

```
src/
  App.jsx                 data flow, scene, scrub/simulation state, layout
  index.css               design system, glass cards, responsive rules
  hooks/
    useClock.js           Asia/Jerusalem clock + reduced-motion
    useTilt.js            pointer 3D tilt / glare
    useWeather.js         fetch, refresh loop, stale/demo handling
    useAmbient.js         Web Audio coastal ambience
  lib/
    weather.js            API URL, normalization, WMO mapping, fallback
    atmosphere.js         palettes, solar position, simulation modes
  components/
    SkyCanvas.jsx         full-screen atmospheric canvas renderer
    Header.jsx            brand, station meta, clock, refresh, audio
    Hero.jsx              current conditions + sparkline
    WindCompass.jsx       wind rose, needle, Beaufort
    SolarArc.jsx          solar track scrubber + UV gauge
    PressureDew.jsx       barometric dial + dew vessel
    HourScrubber.jsx      24h spline chart
    WeekForecast.jsx      expandable 7-day cards
    WeatherIcon.jsx       animated SVG weather icons
    SimDock.jsx           atmosphere simulation bar
    ui.jsx                Card, CardHead, Chip, LiveDot, AnimatedNumber
```

## Notes

- Times are handled in `Asia/Jerusalem`; the clock and all labels are local.
- The canvas is deliberately drawn with Canvas 2D instead of WebGL so it stays light on mobile and works without a GPU.
- `prefers-reduced-motion` disables animation loops and card glare.
- Fonts (Space Grotesk, JetBrains Mono, Instrument Serif) are bundled locally via `@fontsource`, so the visual design also works offline.
