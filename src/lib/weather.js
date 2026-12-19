// ---------------------------------------------------------------------------
// HADERA / ATMOS — data layer
// Live Open-Meteo telemetry, derived metrics and a deterministic offline demo.
// ---------------------------------------------------------------------------

export const LOCATION = {
  name: 'Hadera',
  he: 'חדרה',
  lat: 32.434,
  lon: 34.9197,
  tz: 'Asia/Jerusalem',
  country: 'Israel',
  coast: 'Mediterranean coast',
}

export const API_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=32.4340&longitude=34.9197' +
  '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m' +
  '&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,pressure_msl,visibility,evapotranspiration,uv_index' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,wind_speed_10m_max' +
  '&timezone=Asia%2FJerusalem&forecast_days=7'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const pad = (n) => String(n).padStart(2, '0')

export function localNow(tz = LOCATION.tz) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date())
  const get = (t) => parts.find((p) => p.type === t)?.value
  const y = Number(get('year'))
  const m = Number(get('month'))
  const d = Number(get('day'))
  const hh = Number(get('hour')) % 24
  const mm = Number(get('minute'))
  const ss = Number(get('second'))
  return {
    y, m, d, hh, mm, ss,
    minutes: hh * 60 + mm,
    dateKey: `${y}-${pad(m)}-${pad(d)}`,
    ts: Date.UTC(y, m - 1, d, hh, mm, ss),
  }
}

export function parseLocalISO(value) {
  if (!value) return null
  const [datePart, timePart = '00:00'] = String(value).split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  const [hh, mm] = timePart.split(':').map(Number)
  return {
    y, m, d, hh, mm,
    minutes: hh * 60 + mm,
    dateKey: datePart,
    ts: Date.UTC(y, m - 1, d, hh, mm),
  }
}

export const fmtClock = (minutes) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export const fmtHour = (minutes) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  return `${pad(h)}:00`
}

export const fmtDayName = (dateKey, opts = {}) => {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', {
    weekday: opts.long ? 'long' : 'short',
    timeZone: 'UTC',
    ...opts,
  }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}

export const fmtDate = (dateKey, opts = {}) => {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
    ...opts,
  }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}

// --- WMO weather codes ------------------------------------------------------
const WMO = {
  0: { label: 'Clear sky', short: 'Clear', icon: 'clear', tone: '#7dd3fc' },
  1: { label: 'Mainly clear', short: 'Mainly clear', icon: 'clear', tone: '#7dd3fc' },
  2: { label: 'Partly cloudy', short: 'Partly cloudy', icon: 'partly', tone: '#a5d8f3' },
  3: { label: 'Overcast', short: 'Overcast', icon: 'cloudy', tone: '#cbd5e1' },
  45: { label: 'Coastal fog', short: 'Fog', icon: 'fog', tone: '#cbd5e1' },
  48: { label: 'Rime fog', short: 'Rime fog', icon: 'fog', tone: '#e2e8f0' },
  51: { label: 'Light drizzle', short: 'Drizzle', icon: 'drizzle', tone: '#67e8f9' },
  53: { label: 'Coastal drizzle', short: 'Drizzle', icon: 'drizzle', tone: '#67e8f9' },
  55: { label: 'Dense drizzle', short: 'Drizzle', icon: 'drizzle', tone: '#22d3ee' },
  56: { label: 'Freezing drizzle', short: 'Freezing', icon: 'drizzle', tone: '#bae6fd' },
  57: { label: 'Freezing drizzle', short: 'Freezing', icon: 'drizzle', tone: '#bae6fd' },
  61: { label: 'Light rain', short: 'Light rain', icon: 'rain', tone: '#38bdf8' },
  63: { label: 'Moderate rain', short: 'Rain', icon: 'rain', tone: '#0ea5e9' },
  65: { label: 'Heavy rain', short: 'Heavy rain', icon: 'rain', tone: '#0284c7' },
  66: { label: 'Freezing rain', short: 'Ice rain', icon: 'rain', tone: '#bae6fd' },
  67: { label: 'Freezing rain', short: 'Ice rain', icon: 'rain', tone: '#bae6fd' },
  71: { label: 'Light snow', short: 'Snow', icon: 'snow', tone: '#e0f2fe' },
  73: { label: 'Snowfall', short: 'Snow', icon: 'snow', tone: '#e0f2fe' },
  75: { label: 'Heavy snow', short: 'Snow', icon: 'snow', tone: '#e0f2fe' },
  77: { label: 'Snow grains', short: 'Snow', icon: 'snow', tone: '#e0f2fe' },
  80: { label: 'Light showers', short: 'Showers', icon: 'rain', tone: '#38bdf8' },
  81: { label: 'Moderate showers', short: 'Showers', icon: 'rain', tone: '#0ea5e9' },
  82: { label: 'Violent showers', short: 'Showers', icon: 'storm', tone: '#0284c7' },
  85: { label: 'Snow showers', short: 'Snow', icon: 'snow', tone: '#e0f2fe' },
  86: { label: 'Heavy snow showers', short: 'Snow', icon: 'snow', tone: '#e0f2fe' },
  95: { label: 'Coastal thunderstorm', short: 'Thunderstorm', icon: 'storm', tone: '#fbbf24' },
  96: { label: 'Thunderstorm with hail', short: 'Hailstorm', icon: 'storm', tone: '#fbbf24' },
  99: { label: 'Severe thunderstorm', short: 'Severe storm', icon: 'storm', tone: '#fb7185' },
}

export const weatherMeta = (code) =>
  WMO[code] || { label: 'Unsettled', short: 'Unsettled', icon: 'cloudy', tone: '#cbd5e1' }

export const cloudinessFromCode = (code) => {
  if (code === 0) return 4
  if (code === 1) return 18
  if (code === 2) return 45
  if (code === 3) return 88
  if (code === 45 || code === 48) return 80
  if (code >= 51 && code <= 67) return 85
  if (code >= 71 && code <= 77) return 92
  if (code >= 80 && code <= 82) return 90
  if (code >= 95) return 100
  return 55
}

// --- pressure / wind / uv helpers ------------------------------------------
export function pressureTrend(hourly, nowTs) {
  let now = null
  let future = null
  for (const h of hourly) {
    if (h.ts <= nowTs) now = h
    if (h.ts >= nowTs + 3 * 3600e3) { future = h; break }
  }
  if (!now || !future) return { delta: 0, label: 'Steady', dir: 'flat' }
  const delta = +(future.pressure - now.pressure).toFixed(1)
  if (delta >= 0.8) return { delta, label: 'Rising', dir: 'up' }
  if (delta <= -0.8) return { delta, label: 'Falling', dir: 'down' }
  return { delta, label: 'Steady', dir: 'flat' }
}

export const windCardinal = (deg) => {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  return dirs[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]
}

export function beaufort(kmh) {
  const scale = [
    [1, 'Calm', 0], [5, 'Light air', 1], [11, 'Light breeze', 2], [19, 'Gentle breeze', 3],
    [28, 'Moderate breeze', 4], [38, 'Fresh breeze', 5], [49, 'Strong breeze', 6],
    [61, 'Near gale', 7], [74, 'Gale', 8], [88, 'Strong gale', 9], [102, 'Storm', 10],
    [117, 'Violent storm', 11], [999, 'Hurricane force', 12],
  ]
  for (const [limit, label, force] of scale) if (kmh < limit) return { label, force }
  return { label: 'Hurricane force', force: 12 }
}

export function uvCategory(uv) {
  if (uv < 0.5) return { label: 'Minimal', color: '#5eead4', advice: 'No protection required' }
  if (uv < 3) return { label: 'Low', color: '#86efac', advice: 'Low exposure risk' }
  if (uv < 6) return { label: 'Moderate', color: '#fde047', advice: 'Seek shade at midday' }
  if (uv < 8) return { label: 'High', color: '#fb923c', advice: 'Sunscreen + hat advised' }
  if (uv < 11) return { label: 'Very high', color: '#fb7185', advice: 'Avoid direct midday sun' }
  return { label: 'Extreme', color: '#c084fc', advice: 'Stay indoors 10:00–16:00' }
}

export function moonPhase(date = new Date()) {
  const synodic = 29.530588853
  const known = Date.UTC(2000, 0, 6, 18, 14) // known new moon
  const days = (date.getTime() - known) / 86400000
  const phase = ((days % synodic) + synodic) % synodic
  const fraction = phase / synodic
  const illumination = Math.round((1 - Math.cos(2 * Math.PI * fraction)) * 50)
  let name = 'New moon'
  if (fraction < 0.03 || fraction > 0.97) name = 'New moon'
  else if (fraction < 0.22) name = 'Waxing crescent'
  else if (fraction < 0.28) name = 'First quarter'
  else if (fraction < 0.47) name = 'Waxing gibbous'
  else if (fraction < 0.53) name = 'Full moon'
  else if (fraction < 0.72) name = 'Waning gibbous'
  else if (fraction < 0.78) name = 'Last quarter'
  else name = 'Waning crescent'
  return { fraction, illumination, name }
}

// --- normalise the API payload ---------------------------------------------
function isDayAt(minutes, sunrise, sunset) {
  return minutes >= sunrise && minutes < sunset
}

export function normalize(raw) {
  const now = localNow()
  const sunriseMap = {}
  const sunsetMap = {}
  const daily = raw.daily.time.map((date, i) => {
    const sr = parseLocalISO(raw.daily.sunrise[i])
    const ss = parseLocalISO(raw.daily.sunset[i])
    sunriseMap[date] = sr.minutes
    sunsetMap[date] = ss.minutes
    const meta = weatherMeta(raw.daily.weather_code[i])
    return {
      date,
      index: i,
      day: fmtDayName(date),
      dayLong: fmtDayName(date, { long: true }),
      dateLabel: fmtDate(date),
      monthLabel: fmtDate(date, { month: 'long' }),
      code: raw.daily.weather_code[i],
      meta,
      max: raw.daily.temperature_2m_max[i],
      min: raw.daily.temperature_2m_min[i],
      sunrise: sr.minutes,
      sunset: ss.minutes,
      sunriseLabel: fmtClock(sr.minutes),
      sunsetLabel: fmtClock(ss.minutes),
      uvMax: raw.daily.uv_index_max[i],
      precipSum: raw.daily.precipitation_sum[i] ?? 0,
      windMax: raw.daily.wind_speed_10m_max[i],
      isToday: date === now.dateKey,
    }
  })

  const hourly = raw.hourly.time.map((time, i) => {
    const p = parseLocalISO(time)
    const sunrise = sunriseMap[p.dateKey] ?? 360
    const sunset = sunsetMap[p.dateKey] ?? 1020
    return {
      index: i,
      time,
      dateKey: p.dateKey,
      minutes: p.minutes,
      ts: p.ts,
      temp: raw.hourly.temperature_2m[i],
      feels: raw.hourly.apparent_temperature[i],
      humidity: raw.hourly.relative_humidity_2m[i],
      dew: raw.hourly.dew_point_2m[i],
      precipProb: raw.hourly.precipitation_probability[i] ?? 0,
      precip: raw.hourly.precipitation[i] ?? 0,
      code: raw.hourly.weather_code[i],
      meta: weatherMeta(raw.hourly.weather_code[i]),
      pressure: raw.hourly.pressure_msl[i],
      visibility: raw.hourly.visibility[i],
      et: raw.hourly.evapotranspiration[i],
      uv: raw.hourly.uv_index[i] ?? 0,
      isDay: isDayAt(p.minutes, sunrise, sunset),
      sunrise,
      sunset,
    }
  })

  // nearest hourly sample + linear interpolation helper
  const at = (ts, key) => {
    let a = hourly[0]
    let b = hourly[hourly.length - 1]
    for (let i = 0; i < hourly.length - 1; i++) {
      if (hourly[i].ts <= ts && hourly[i + 1].ts >= ts) { a = hourly[i]; b = hourly[i + 1]; break }
    }
    const span = b.ts - a.ts || 1
    const t = clamp((ts - a.ts) / span, 0, 1)
    const va = a[key] ?? 0
    const vb = b[key] ?? va
    return va + (vb - va) * t
  }

  const currentHour = hourly.reduce((best, h) =>
    Math.abs(h.ts - now.ts) < Math.abs(best.ts - now.ts) ? h : best, hourly[0])
  const today = daily.find((d) => d.date === now.dateKey) || daily[0]
  const cur = raw.current
  const meta = weatherMeta(cur.weather_code)
  const uv = at(now.ts, 'uv')
  const dew = at(now.ts, 'dew')
  const trend = pressureTrend(hourly, now.ts)

  const current = {
    time: cur.time,
    temp: cur.temperature_2m,
    feels: cur.apparent_temperature,
    humidity: cur.relative_humidity_2m,
    dew,
    pressure: cur.pressure_msl,
    surfacePressure: cur.surface_pressure,
    wind: cur.wind_speed_10m,
    gust: cur.wind_gusts_10m,
    dir: cur.wind_direction_10m,
    cloud: cur.cloud_cover,
    precip: cur.precipitation,
    rain: cur.rain,
    code: cur.weather_code,
    meta,
    isDay: !!cur.is_day,
    uv,
    visibility: at(now.ts, 'visibility'),
    trend,
    cardinal: windCardinal(cur.wind_direction_10m),
    beaufort: beaufort(cur.wind_speed_10m),
  }

  let start = hourly.findIndex((h) => h.ts >= now.ts - 30 * 60e3)
  if (start < 0) start = 0
  const hours24 = hourly.slice(start, start + 24)

  const daylight = today.sunset - today.sunrise
  const nextEvent = now.minutes < today.sunrise
    ? { type: 'sunrise', label: 'Sunrise', minutes: today.sunrise, in: today.sunrise - now.minutes }
    : now.minutes < today.sunset
      ? { type: 'sunset', label: 'Sunset', minutes: today.sunset, in: today.sunset - now.minutes }
      : { type: 'sunrise', label: 'Sunrise', minutes: daily[1]?.sunrise ?? today.sunrise, in: 1440 - now.minutes + (daily[1]?.sunrise ?? today.sunrise) }

  return {
    source: 'open-meteo',
    demo: false,
    fetchedAt: Date.now(),
    raw,
    now,
    current,
    today,
    daily,
    hourly,
    hours24,
    currentHour,
    uv,
    dew,
    trend,
    daylight,
    nextEvent,
    moon: moonPhase(),
  }
}

// --- deterministic demo fallback -------------------------------------------
function mulberry(seed) {
  let t = seed
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function buildFallback() {
  const now = localNow()
  const rand = mulberry(0x48414445) // "HADE"
  const codes = [0, 2, 3, 61, 2, 1, 45]
  const daily = []
  const hourly = []

  for (let d = 0; d < 8; d++) {
    const date = new Date(Date.UTC(now.y, now.m - 1, now.d + d, 12))
    const dateKey = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
    const code = d === 0 ? 2 : codes[(d - 1) % codes.length]
    const meta = weatherMeta(code)
    const min = 10 + Math.round(rand() * 4)
    const max = 21 + Math.round(rand() * 6)
    const sunrise = 365 + d
    const sunset = 1002 - d
    const uvMax = +(4.4 - d * 0.08 + rand() * 0.5).toFixed(2)
    if (d < 7) {
      daily.push({
        date: dateKey,
        index: d,
        day: fmtDayName(dateKey),
        dayLong: fmtDayName(dateKey, { long: true }),
        dateLabel: fmtDate(dateKey),
        monthLabel: fmtDate(dateKey, { month: 'long' }),
        code,
        meta,
        max,
        min,
        sunrise,
        sunset,
        sunriseLabel: fmtClock(sunrise),
        sunsetLabel: fmtClock(sunset),
        uvMax: +(4.4 - d * 0.08 + rand() * 0.5).toFixed(2),
        precipSum: code === 61 ? +(1.2 + rand() * 3).toFixed(1) : 0,
        windMax: +(10 + rand() * 14).toFixed(1),
        isToday: d === 0,
      })
    }
    const dayCode = code
    for (let h = 0; h < 24; h++) {
      const ts = Date.UTC(now.y, now.m - 1, now.d + d, h, 0)
      const curve = Math.cos((2 * Math.PI * (h - 14.5)) / 24)
      const temp = +(min + (max - min) * (0.5 + 0.5 * curve) + (rand() - 0.5) * 0.6).toFixed(1)
      const day = h >= sunrise / 60 && h < sunset / 60
      const uv = day ? +(Math.max(0, Math.sin(((h - 6) / 10) * Math.PI)) * uvMax).toFixed(2) : 0
      const rain = dayCode === 61 && h >= 9 && h <= 17
      hourly.push({
        index: hourly.length,
        time: `${dateKey}T${pad(h)}:00`,
        dateKey,
        minutes: h * 60,
        ts,
        temp,
        feels: +(temp - (day ? 0.8 : 1.4) - (h > 11 && h < 16 ? 0.9 : 0)).toFixed(1),
        humidity: Math.round(clamp(62 - curve * 18 + (rain ? 22 : 0) + rand() * 4, 35, 96)),
        dew: +(temp - (9 + rand() * 5) + (rain ? 3 : 0)).toFixed(1),
        precipProb: rain ? Math.round(55 + rand() * 35) : Math.round(rand() * 12),
        precip: rain ? +(0.3 + rand() * 1.2).toFixed(2) : 0,
        code: rain ? 61 : dayCode,
        meta: weatherMeta(rain ? 61 : dayCode),
        pressure: +(1016 + Math.sin((h + d * 2) / 7) * 5 + rand()).toFixed(1),
        visibility: Math.round(16000 + rand() * 12000),
        et: +(rand() * 0.12).toFixed(3),
        uv,
        isDay: day,
        sunrise,
        sunset,
      })
    }
  }

  const raw = {
    current: {
      time: `${now.dateKey}T${pad(now.hh)}:${pad(now.mm)}`,
      temperature_2m: hourly[now.hh].temp,
      relative_humidity_2m: hourly[now.hh].humidity,
      apparent_temperature: hourly[now.hh].feels,
      is_day: hourly[now.hh].isDay ? 1 : 0,
      precipitation: hourly[now.hh].precip,
      rain: hourly[now.hh].precip,
      weather_code: hourly[now.hh].code,
      cloud_cover: cloudinessFromCode(hourly[now.hh].code),
      pressure_msl: hourly[now.hh].pressure,
      surface_pressure: +(hourly[now.hh].pressure - 5).toFixed(1),
      wind_speed_10m: +(8 + rand() * 10).toFixed(1),
      wind_direction_10m: Math.round(250 + rand() * 70),
      wind_gusts_10m: +(16 + rand() * 14).toFixed(1),
    },
    hourly: {
      time: hourly.map((h) => h.time),
      temperature_2m: hourly.map((h) => h.temp),
      relative_humidity_2m: hourly.map((h) => h.humidity),
      dew_point_2m: hourly.map((h) => h.dew),
      apparent_temperature: hourly.map((h) => h.feels),
      precipitation_probability: hourly.map((h) => h.precipProb),
      precipitation: hourly.map((h) => h.precip),
      weather_code: hourly.map((h) => h.code),
      pressure_msl: hourly.map((h) => h.pressure),
      visibility: hourly.map((h) => h.visibility),
      evapotranspiration: hourly.map((h) => h.et),
      uv_index: hourly.map((h) => h.uv),
    },
    daily: {
      time: daily.map((d) => d.date),
      weather_code: daily.map((d) => d.code),
      temperature_2m_max: daily.map((d) => d.max),
      temperature_2m_min: daily.map((d) => d.min),
      sunrise: daily.map((d) => `${d.date}T${fmtClock(d.sunrise)}`),
      sunset: daily.map((d) => `${d.date}T${fmtClock(d.sunset)}`),
      uv_index_max: daily.map((d) => d.uvMax),
      precipitation_sum: daily.map((d) => d.precipSum),
      wind_speed_10m_max: daily.map((d) => d.windMax),
    },
  }

  return { ...normalize(raw), source: 'demo', demo: true }
}

// --- fetch wrapper ----------------------------------------------------------
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export async function fetchWeather(signal) {
  const started = Date.now()
  const res = await fetch(API_URL, { signal, cache: 'no-store' })
  if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`)
  const raw = await res.json()
  if (!raw?.current || !raw?.hourly || !raw?.daily) throw new Error('Malformed telemetry payload')
  const data = normalize(raw)
  const elapsed = Date.now() - started
  if (elapsed < 650) await wait(650 - elapsed)
  return data
}

export const narrative = (data, sceneHour = null) => {
  if (!data) return ''
  const { current, today, now } = data
  const m = sceneHour ?? now.minutes
  const isDay = m >= today.sunrise && m < today.sunset
  const meta = current.meta
  if (current.code >= 95) return 'Electrical cells tracking along the coastal shelf'
  if (current.precip > 0.2) return 'Rain bands sweeping in off the Mediterranean'
  if (current.code === 45 || current.code === 48) return 'Marine haze pooling over the Sharon plain'
  if (current.wind > 38) return 'Gust front accelerating across the coastal corridor'
  if (!isDay) {
    if (now.minutes < today.sunrise) {
      const mins = today.sunrise - now.minutes
      return mins < 60 ? `First light in ${mins} min — the sea is still` : 'Night watch over the Mediterranean basin'
    }
    return 'Mediterranean night — city lights along the coast'
  }
  if (m < today.sunrise + 90) return 'Golden light spilling over the coastal ridge'
  if (m > today.sunset - 100) return 'Sun dropping toward the sea, glass water on the horizon'
  if (current.wind >= 12 && current.dir >= 240 && current.dir <= 340) return 'Onshore sea breeze ventilating the Sharon plain'
  if (current.temp >= 30) return 'Sharav conditions building east of the coast'
  if (meta.icon === 'clear') return 'High-pressure clarity across the Mediterranean'
  return 'Marine layer drifting over Hadera'
}

export const greeting = (minutes) => {
  if (minutes < 5 * 60) return 'Deep night'
  if (minutes < 8 * 60) return 'Dawn patrol'
  if (minutes < 12 * 60) return 'Morning watch'
  if (minutes < 16 * 60) return 'Afternoon watch'
  if (minutes < 19 * 60) return 'Evening watch'
  return 'Night watch'
}
