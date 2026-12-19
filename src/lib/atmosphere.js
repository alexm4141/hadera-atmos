// ---------------------------------------------------------------------------
// HADERA / ATMOS — atmosphere engine
// Turns telemetry + time + simulation into a living sky palette and effects.
// ---------------------------------------------------------------------------
import { cloudinessFromCode, weatherMeta } from './weather'

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a || 1), 0, 1)
  return t * t * (3 - 2 * t)
}

const rgb = (hex) => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
const desat = (c, amount = 0.5, light = 1) => {
  const g = lum(c)
  return c.map((v) => Math.round((v + (g - v) * amount) * light))
}

export const PALETTES = {
  night: {
    zenith: rgb('#02050d'), mid: rgb('#050e1e'), horizon: rgb('#0b1f34'),
    glow: rgb('#28516e'), sea: rgb('#030a14'), cloud: rgb('#1c2838'),
    sun: rgb('#e2eeff'), haze: rgb('#1e364e'),
  },
  twilight: {
    zenith: rgb('#0c122c'), mid: rgb('#22244e'), horizon: rgb('#785076'),
    glow: rgb('#c87882'), sea: rgb('#0a1022'), cloud: rgb('#32344e'),
    sun: rgb('#ffbe9a'), haze: rgb('#644e6e'),
  },
  dawn: {
    zenith: rgb('#1a3268'), mid: rgb('#5c588c'), horizon: rgb('#f6a48a'),
    glow: rgb('#ffce9e'), sea: rgb('#12223c'), cloud: rgb('#78708e'),
    sun: rgb('#ffdaae'), haze: rgb('#cd9187'),
  },
  golden: {
    zenith: rgb('#1e3870'), mid: rgb('#785682'), horizon: rgb('#ffac68'),
    glow: rgb('#ffd89c'), sea: rgb('#14223a'), cloud: rgb('#967a84'),
    sun: rgb('#ffe6b4'), haze: rgb('#eba876'),
  },
  day: {
    zenith: rgb('#0c528c'), mid: rgb('#3092c0'), horizon: rgb('#b2e2f0'),
    glow: rgb('#fff8dc'), sea: rgb('#094870'), cloud: rgb('#f4f8fc'),
    sun: rgb('#fffdf0'), haze: rgb('#a0d0e2'),
  },
  sunset: {
    zenith: rgb('#1e1444'), mid: rgb('#823264'), horizon: rgb('#ff7a58'),
    glow: rgb('#ffbc6c'), sea: rgb('#16122c'), cloud: rgb('#603858'),
    sun: rgb('#ffce92'), haze: rgb('#e47860'),
  },
  storm: {
    zenith: rgb('#03060c'), mid: rgb('#0b131c'), horizon: rgb('#2a3642'),
    glow: rgb('#526474'), sea: rgb('#04090f'), cloud: rgb('#242d38'),
    sun: rgb('#a0b8cc'), haze: rgb('#283642'),
  },
  sharav: {
    zenith: rgb('#2c1c10'), mid: rgb('#764c24'), horizon: rgb('#d09654'),
    glow: rgb('#ffd692'), sea: rgb('#261a10'), cloud: rgb('#9c7248'),
    sun: rgb('#ffeecc'), haze: rgb('#c28a52'),
  },
  fog: {
    zenith: rgb('#1e2630'), mid: rgb('#4a5662'), horizon: rgb('#929ea8'),
    glow: rgb('#c4ced6'), sea: rgb('#202a34'), cloud: rgb('#a6b0b8'),
    sun: rgb('#e2eaf0'), haze: rgb('#9aa4ae'),
  },
}

const keys = ['zenith', 'mid', 'horizon', 'glow', 'sea', 'cloud', 'sun', 'haze']

export function lerpPalette(a, b, t) {
  const out = {}
  for (const k of keys) out[k] = mix(a[k], b[k], clamp(t, 0, 1))
  return out
}

export function paletteCss(p, key, alpha = 1) {
  return css(p[key], alpha)
}

export const MODES = {
  live: {
    id: 'live', label: 'Live feed', icon: 'Radio',
    hint: 'Real-time coastal telemetry', accent: '#5eead4',
  },
  storm: {
    id: 'storm', label: 'Coastal storm', icon: 'CloudLightning',
    hint: 'Electrical cells · 94 km/h gusts', accent: '#93c5fd',
    hour: 16.55, code: 95, cloud: 100, precip: 9, prob: 100, wind: 62, gust: 94, visibility: 4200,
  },
  sharav: {
    id: 'sharav', label: 'Sharav heatwave', icon: 'Sun',
    hint: 'Dust haze · 38°C inland', accent: '#fbbf24',
    hour: 13.2, code: 0, cloud: 20, precip: 0, prob: 0, wind: 26, gust: 44, visibility: 9000,
  },
  night: {
    id: 'night', label: 'Mediterranean night', icon: 'MoonStar',
    hint: 'Clear sky · phosphorescent sea', accent: '#a5b4fc',
    hour: 23.35, code: 0, cloud: 5, precip: 0, prob: 0, wind: 9, gust: 16, visibility: 24000,
  },
  sunset: {
    id: 'sunset', label: 'Vibrant sunset', icon: 'Sunset',
    hint: 'Golden hour · mirror sea', accent: '#fb923c',
    hour: 16.62, code: 1, cloud: 34, precip: 0, prob: 0, wind: 13, gust: 22, visibility: 26000,
  },
  wind: {
    id: 'wind', label: 'High-wind gusts', icon: 'Wind',
    hint: 'Gust front · 96 km/h', accent: '#67e8f9',
    hour: 11.2, code: 2, cloud: 52, precip: 0, prob: 4, wind: 68, gust: 96, visibility: 19000,
  },
}

function solar(minutes, sunrise, sunset) {
  const dayLength = Math.max(1, sunset - sunrise)
  const isDay = minutes >= sunrise && minutes < sunset
  if (isDay) {
    const p = (minutes - sunrise) / dayLength
    return {
      isDay: true,
      progress: p,
      elevation: Math.sin(p * Math.PI),
      x: 0.08 + p * 0.84,
      y: 0.7 - Math.sin(p * Math.PI) * 0.52,
      moonProgress: 0,
      moonElevation: 0,
      moonX: 0.5,
      moonY: 0.2,
    }
  }
  const nightLength = Math.max(1, 1440 - dayLength)
  const t = (minutes - sunset + 1440) % 1440
  const p = t / nightLength
  return {
    isDay: false,
    progress: p,
    elevation: -Math.sin(p * Math.PI) * 0.72,
    x: 0.08 + p * 0.84,
    y: 0.7 + Math.sin(p * Math.PI) * 0.1,
    moonProgress: p,
    moonElevation: Math.sin(p * Math.PI) * 0.8,
    moonX: 0.1 + p * 0.8,
    moonY: 0.68 - Math.sin(p * Math.PI) * 0.5,
  }
}

function basePalette(elevation, isMorning, code, cloud, precip, visibility) {
  let base
  if (elevation >= 0.38) base = PALETTES.day
  else if (elevation >= 0.12) base = lerpPalette(PALETTES.golden, PALETTES.day, smoothstep(0.12, 0.38, elevation))
  else if (elevation >= -0.02) base = lerpPalette(isMorning ? PALETTES.dawn : PALETTES.sunset, PALETTES.golden, smoothstep(-0.02, 0.12, elevation))
  else if (elevation >= -0.22) base = lerpPalette(PALETTES.night, isMorning ? PALETTES.dawn : PALETTES.twilight, smoothstep(-0.22, -0.02, elevation))
  else base = PALETTES.night

  const cloudiness = clamp(cloud / 100, 0, 1)
  if (cloudiness > 0.05) {
    const overcast = {}
    for (const k of keys) overcast[k] = desat(base[k], 0.62, 0.84)
    base = lerpPalette(base, overcast, cloudiness * 0.55)
  }
  if (code >= 95) base = lerpPalette(base, PALETTES.storm, 0.9)
  else if (code >= 80) base = lerpPalette(base, PALETTES.storm, 0.45)
  else if (precip > 0.1) base = lerpPalette(base, PALETTES.storm, 0.28)
  if (code === 45 || code === 48) base = lerpPalette(base, PALETTES.fog, 0.72)

  const haze = clamp((20000 - (visibility ?? 24000)) / 22000, 0, 0.65)
  if (haze > 0) {
    const hazed = {}
    for (const k of keys) hazed[k] = mix(base[k], base.haze, haze * 0.6)
    base = hazed
  }
  return base
}

export function phaseLabel(scene) {
  if (scene.mode === 'storm') return 'Storm cell overhead'
  if (scene.mode === 'sharav') return 'Sharav dust haze'
  if (scene.mode === 'wind') return 'Gust front'
  if (scene.mode === 'night') return 'Astronomical night'
  if (scene.mode === 'sunset') return 'Golden hour'
  const e = scene.solar.elevation
  if (e > 0.55) return 'High sun'
  if (e > 0.18) return 'Daylight'
  if (e > 0.04) return scene.solar.isDay ? 'Golden hour' : 'Civil twilight'
  if (e > -0.1) return scene.solar.isDay ? 'Low sun' : 'Nautical twilight'
  if (e > -0.3) return 'Blue hour'
  return 'Night watch'
}

export function buildScene({ data, mode = 'live', scrubHour = null, nowMinutes = null }) {
  const sim = mode !== 'live' ? MODES[mode] : null
  const today = data?.today
  const live = data?.current
  const hour = scrubHour || null

  const minute = sim ? sim.hour * 60
    : hour ? hour.minutes
      : (nowMinutes ?? data?.now?.minutes ?? 360)
  const code = sim ? sim.code : hour ? hour.code : live?.code ?? 0
  const precip = sim ? sim.precip : hour ? hour.precip : live?.precip ?? 0
  const prob = sim ? sim.prob : hour ? hour.precipProb : data?.currentHour?.precipProb ?? 0
  const wind = sim ? sim.wind : hour ? (data?.current?.wind ?? 10) : live?.wind ?? 10
  const gust = sim ? sim.gust : hour ? (data?.current?.gust ?? 18) : live?.gust ?? 18
  const cloud = sim ? sim.cloud : hour ? cloudinessFromCode(code) : live?.cloud ?? 20
  const visibility = sim ? sim.visibility : hour ? hour.visibility : live?.visibility ?? 24000
  const humidity = sim ? (mode === 'storm' ? 94 : mode === 'sharav' ? 22 : 68) : hour ? hour.humidity : live?.humidity ?? 60
  const temp = sim ? (mode === 'storm' ? 16 : mode === 'sharav' ? 37 : mode === 'night' ? 14 : mode === 'sunset' ? 21 : 23)
    : hour ? hour.temp : live?.temp ?? 20

  const sunrise = hour?.sunrise ?? today?.sunrise ?? 365
  const sunset = hour?.sunset ?? today?.sunset ?? 1002
  const s = solar(minute, sunrise, sunset)

  let palette
  if (mode === 'storm') {
    palette = lerpPalette(PALETTES.storm, PALETTES.twilight, 0.08)
  } else if (mode === 'sharav') {
    palette = lerpPalette(PALETTES.sharav, PALETTES.golden, 0.12)
  } else if (mode === 'night') {
    palette = PALETTES.night
  } else if (mode === 'sunset') {
    palette = lerpPalette(PALETTES.sunset, PALETTES.golden, 0.22)
  } else {
    palette = basePalette(s.elevation, minute < (sunrise + sunset) / 2, code, cloud, precip, visibility)
    if (mode === 'wind') {
      const overcast = {}
      for (const k of keys) overcast[k] = desat(palette[k], 0.35, 0.9)
      palette = lerpPalette(palette, overcast, 0.3)
    }
  }

  const meta = weatherMeta(code)
  const storm = mode === 'storm' || code >= 95
  const rain = storm
    ? 1
    : clamp(Math.max(precip / 5, prob > 55 ? (prob - 55) / 100 : 0), 0, 1)
  const cloudiness = clamp(cloud / 100, 0, 1)
  const nightFactor = clamp((-s.elevation + 0.05) / 0.35, 0, 1)
  const starAlpha = mode === 'night' ? 1 : mode === 'storm' ? 0 : nightFactor * (1 - cloudiness * 0.9)
  const moonAlpha = s.isDay || mode === 'storm' ? 0 : clamp(1 - cloudiness * 0.9, 0, 1)
  const dust = mode === 'sharav' ? 1 : 0
  const fog = code === 45 || code === 48 ? 1 : 0
  const lightning = storm
  const windiness = clamp(wind / 70, 0, 1)
  const seaState = clamp(wind / 55, 0.15, 1)
  const sunVisible = s.isDay && cloudiness < 0.92 && mode !== 'storm'

  return {
    mode,
    minute,
    code,
    meta,
    temp,
    precip,
    prob,
    wind,
    gust,
    cloud,
    visibility,
    humidity,
    sunrise,
    sunset,
    solar: s,
    palette,
    accent: meta.tone,
    moon: data?.moon ?? null,
    effects: {
      rain, cloudiness, starAlpha, moonAlpha, dust, fog, lightning,
      wind: windiness, sea: seaState, sunVisible,
      sunGlow: clamp(1 - cloudiness * 0.85, 0, 1),
      lightningChance: lightning ? 0.35 : 0,
    },
    label: phaseLabel({ mode, solar: s }),
  }
}
