import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react'
import Header from './components/Header'
import Hero from './components/Hero'
import WindCompass from './components/WindCompass'
import SolarArc from './components/SolarArc'
import PressureDew from './components/PressureDew'
import HourScrubber from './components/HourScrubber'
import WeekForecast from './components/WeekForecast'
import SimDock from './components/SimDock'
import SkyCanvas from './components/SkyCanvas'
import { useWeather } from './hooks/useWeather'
import { useClock, useReducedMotion } from './hooks/useClock'
import { useAmbient } from './hooks/useAmbient'
import { buildScene } from './lib/atmosphere'
import { narrative, uvCategory, windCardinal } from './lib/weather'

const pad = (n) => String(n).padStart(2, '0')

function Ticker({ data, nextRefresh, status }) {
  const items = data
    ? [
        narrative(data),
        `${data.current.meta.label} · ${data.current.temp.toFixed(1)}°C · feels ${data.current.feels.toFixed(1)}°C`,
        `Wind ${windCardinal(data.current.dir)} ${data.current.wind.toFixed(1)} km/h · gusts ${data.current.gust.toFixed(1)}`,
        `Pressure ${data.current.pressure.toFixed(1)} hPa · ${data.trend.label.toLowerCase()} ${data.trend.delta > 0 ? '+' : ''}${data.trend.delta.toFixed(1)}`,
        `UV ${data.uv.toFixed(1)} · ${uvCategory(data.uv).label}`,
        `Sunrise ${data.today.sunriseLabel} / sunset ${data.today.sunsetLabel}`,
        `Moon ${data.moon.name} · ${data.moon.illumination}% illuminated`,
        `Source Open-Meteo · ICON-EU · ${data.demo ? 'reconstructed fallback' : 'live model run'}`,
      ]
    : ['Awaiting coastal telemetry…', 'Open-Meteo · ICON-EU']
  const group = (
    <span>
      {items.map((item, i) => (
        <span key={i}><i>◆</i>{item}</span>
      ))}
    </span>
  )
  const sync = status === 'demo' ? 'CACHED' : status === 'stale' ? 'RETRY' : `T-${Math.floor(nextRefresh / 60)}:${pad(nextRefresh % 60)}`
  return (
    <div className="ticker-strip" aria-hidden="true">
      <span className="ticker-coord">SECTOR <b>07</b> · SHARON PLAIN</span>
      <div className="ticker-rail">
        <div className="ticker-track">{group}{group}</div>
      </div>
      <span className="ticker-sync">Next sync <b>{sync}</b></span>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="loading-screen">
      <div className="orbital" aria-hidden="true"><i /><i /><i /><b /></div>
      <div style={{ textAlign: 'center' }}>
        <div className="loading-title">Acquiring coastal telemetry</div>
        <div className="loading-sub">32.4340°N / 34.9197°E · ASIA/JERUSALEM<br />LINKING OPEN-METEO ICON-EU MODEL</div>
      </div>
      <div className="skeleton-grid" aria-hidden="true">
        <div className="skel-card skel-a"><div className="skel-line w40" /><div className="skel-line w90" /><div className="skel-line w70" /><div className="skel-block" /></div>
        <div className="skel-card skel-b"><div className="skel-line w40" /><div className="skel-block" style={{ height: 190 }} /><div className="skel-line w70" /></div>
        <div className="skel-card skel-c"><div className="skel-line w40" /><div className="skel-block" /></div>
        <div className="skel-card skel-d"><div className="skel-line w40" /><div className="skel-block" /></div>
      </div>
    </div>
  )
}

export default function App() {
  const { data, status, error, refreshing, nextRefresh, refresh } = useWeather()
  const clock = useClock()
  const reduced = useReducedMotion()
  const [mode, setMode] = useState('live')
  const [scrubIndex, setScrubIndex] = useState(null)
  const [soundOn, setSoundOn] = useState(false)
  useAmbient(soundOn, mode)

  const previewHour = data && scrubIndex != null ? data.hours24[scrubIndex] : null
  const scrubHour = mode === 'live' ? previewHour : null

  const scene = useMemo(
    () => buildScene({ data, mode, scrubHour, nowMinutes: clock.minutes }),
    [data, mode, scrubHour, clock.minutes],
  )

  useEffect(() => {
    if (data && scrubIndex != null && scrubIndex >= data.hours24.length) setScrubIndex(null)
  }, [data, scrubIndex])

  const handleMode = useCallback((next) => {
    setMode(next)
    setScrubIndex(null)
  }, [])

  const handleScrub = useCallback((index) => {
    if (!data) return
    setMode('live')
    setScrubIndex(Math.max(0, Math.min(data.hours24.length - 1, index)))
  }, [data])

  const scrubToMinutes = useCallback((minutes) => {
    if (!data) return
    let best = 0
    let diff = Infinity
    data.hours24.forEach((hr, i) => {
      const direct = Math.abs(hr.minutes - minutes)
      const d = Math.min(direct, 1440 - direct)
      if (d < diff) { diff = d; best = i }
    })
    setMode('live')
    setScrubIndex(best)
  }, [data])

  const returnLive = useCallback(() => {
    setScrubIndex(null)
    setMode('live')
  }, [])

  return (
    <div className="app">
      <SkyCanvas data={data} mode={mode} scrubHour={scrubHour} nowMinutes={clock.minutes} reducedMotion={reduced} />
      <div className="atmos-grain" aria-hidden="true" />
      <div className="atmos-scan" aria-hidden="true" />

      <Header
        data={data}
        status={status}
        clock={clock}
        refreshing={refreshing}
        nextRefresh={nextRefresh}
        refresh={refresh}
        soundOn={soundOn}
        toggleSound={() => setSoundOn((s) => !s)}
        error={error}
      />

      <div className="shell">
        <Ticker data={data} nextRefresh={nextRefresh} status={status} />

        {error && (
          <div className="error-banner" role="alert" style={{ marginTop: 14 }}>
            <AlertTriangle size={14} />
            <span>
              <b>{status === 'demo' ? 'Telemetry link unavailable.' : 'Coastal link interrupted.'}</b>{' '}
              {status === 'demo' ? 'Showing a deterministic reconstruction of the Hadera coast.' : 'Last verified observation retained.'}
            </span>
            <button type="button" onClick={refresh}><RefreshCw size={9} style={{ verticalAlign: '-1px', marginRight: 4 }} />Retry link</button>
          </div>
        )}

        {!data ? (
          <LoadingState />
        ) : (
          <>
            <main className="bento">
              <Hero data={data} preview={previewHour} clock={clock} onReturnLive={returnLive} />
              <WindCompass data={data} />
              <SolarArc
                data={data}
                preview={previewHour}
                sceneLabel={scene.label}
                onScrubTime={scrubToMinutes}
              />
              <PressureDew data={data} preview={previewHour} />
              <HourScrubber data={data} scrubIndex={scrubIndex} onScrub={handleScrub} onReturnLive={returnLive} />
              <WeekForecast data={data} />
            </main>

            <footer className="footer-strip">
              <span><b>HADERA / ATMOS</b> · 32.4340°N 34.9197°E</span>
              <span><Sparkles size={9} style={{ verticalAlign: '-1px', color: 'var(--cyan)' }} /> LIVE COASTAL TELEMETRY<span className="footer-dot">·</span>OPEN-METEO</span>
              <span>ASIA/JERUSALEM<span className="footer-dot">·</span>{data.demo ? 'RECONSTRUCTED FEED' : 'VERIFIED MODEL RUN'}</span>
            </footer>
          </>
        )}
      </div>

      {data && <SimDock mode={mode} onChange={handleMode} />}
    </div>
  )
}
