import { Eye, Undo2 } from 'lucide-react'
import { Card, LiveDot, AnimatedNumber } from './ui'
import WeatherIcon from './WeatherIcon'
import { fmtClock, greeting, narrative, windCardinal } from '../lib/weather'

const pad = (n) => String(n).padStart(2, '0')

function sparkPath(points) {
  if (points.length < 2) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

function HeroSparkline({ hours, preview }) {
  const slice = hours.slice(0, 12)
  const temps = slice.map((h) => h.temp)
  const lo = Math.min(...temps) - 0.6
  const hi = Math.max(...temps) + 0.6
  const points = slice.map((hr, i) => ({
    x: 2 + (i / Math.max(1, slice.length - 1)) * 396,
    y: 35 - ((hr.temp - lo) / (hi - lo || 1)) * 29,
  }))
  const line = sparkPath(points)
  const area = `${line} L ${points[points.length - 1].x} 40 L ${points[0].x} 40 Z`
  const peak = slice.reduce((best, hr, i) => (hr.temp > slice[best].temp ? i : best), 0)
  const previewIdx = preview ? hours.findIndex((h) => h.ts === preview.ts) : -1
  return (
    <div className="hero-spark" aria-hidden="true">
      <div className="spark-head">
        <span>Next 12h temperature trace</span>
        <span>peak <b>{slice[peak].temp.toFixed(1)}°</b> · {fmtClock(slice[peak].minutes)}</span>
      </div>
      <svg viewBox="0 0 400 42" preserveAspectRatio="none">
        <defs>
          <linearGradient id="hero-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5eead4" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hero-spark-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#7dd3fc" />
          </linearGradient>
        </defs>
        {[0, 1, 2].map((i) => (
          <line key={i} x1="0" y1={4 + i * 16} x2="400" y2={4 + i * 16} stroke="rgba(255,255,255,0.055)" strokeWidth="0.5" strokeDasharray="1 4" />
        ))}
        <path d={area} fill="url(#hero-spark-fill)" />
        <path d={line} fill="none" stroke="url(#hero-spark-line)" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <circle cx={points[0].x} cy={points[0].y} r="2.4" fill="#5eead4" />
        {previewIdx >= 0 && previewIdx < 12 && previewIdx < points.length && (
          <g>
            <line x1={points[previewIdx].x} y1="2" x2={points[previewIdx].x} y2="40" stroke="rgba(251,191,36,0.5)" strokeWidth="0.8" />
            <circle cx={points[previewIdx].x} cy={points[previewIdx].y} r="2.8" fill="#fbbf24" />
          </g>
        )}
      </svg>
    </div>
  )
}

export default function Hero({ data, preview, clock, onReturnLive }) {
  const c = data.current
  const isPreview = !!preview
  const day = preview ? (data.daily.find((d) => d.date === preview.dateKey) || data.today) : data.today
  const temp = preview ? preview.temp : c.temp
  const feels = preview ? preview.feels : c.feels
  const meta = preview ? preview.meta : c.meta
  const code = preview ? preview.code : c.code
  const humidity = preview ? preview.humidity : c.humidity
  const pressure = preview ? preview.pressure : c.pressure
  const uv = preview ? preview.uv : c.uv
  const dew = preview ? preview.dew : data.dew
  const prob = preview ? preview.precipProb : data.currentHour?.precipProb ?? 0

  const line = isPreview
    ? `Projected ${meta.label.toLowerCase()} at ${fmtClock(preview.minutes)}. Drag the timeline to map the coast's next 24 hours.`
    : narrative(data)

  return (
    <Card className="hero-card" bodyClass="hero-body" delay={0.04} glowColor={`${meta.tone}30`}>
      <div className="hero-top">
        <div>
          <div className="hero-loc">
            <span className="eyebrow">01 / HADERA STATION</span>
            <span className="hero-he">חדרה</span>
            <span className="hero-coord">32.4340°N · 34.9197°E</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 11, flexWrap: 'wrap' }}>
            <LiveDot
              label={isPreview ? `Forecast ${fmtClock(preview.minutes)}` : data.demo ? 'Reconstructed obs' : 'Live observation'}
              color={isPreview ? 'var(--amber)' : data.demo ? 'var(--amber)' : 'var(--cyan)'}
              pulse={!isPreview && !data.demo}
            />
            <span className="hero-coord" style={{ opacity: 0.8 }}>{greeting(clock.minutes).toUpperCase()}</span>
          </div>
        </div>
        <div className="hero-clock">
          <div className="hero-clock-time">
            {pad(clock.hh)}:{pad(clock.mm)}<span className="sec">:{pad(clock.ss)}</span>
          </div>
          <div className="hero-clock-date">Local · Asia/Jerusalem</div>
        </div>
      </div>

      <div className="hero-main">
        <div className="hero-temp-wrap">
          <div className="hero-temp">
            <AnimatedNumber value={temp} decimals={1} />
            <span className="deg">°</span>
          </div>
          <div className="hero-temp-side">
            <div className="hero-feels">
              Feels like
              <b><AnimatedNumber value={feels} decimals={1} /><span>°C</span></b>
            </div>
            <div className="hero-coord" style={{ letterSpacing: '0.08em' }}>
              DEW {Number(dew).toFixed(1)}° · {prob}% RAIN
            </div>
          </div>
        </div>

        <div className="hero-cond">
          <div className="hero-cond-icon">
            <WeatherIcon type={meta.icon} size={98} />
          </div>
          <span className="cond-badge">
            <span className="dot" style={{ color: meta.tone }} />
            {meta.label}
          </span>
          <div className="hero-highlow">
            <span>H <b>{Math.round(day.max)}°</b></span>
            <span>L <b>{Math.round(day.min)}°</b></span>
          </div>
          <span className="cond-sub">WMO {String(code).padStart(2, '0')} · {windCardinal(c.dir)} flow</span>
        </div>
      </div>

      <p className="hero-narrative">{line}</p>

      <HeroSparkline hours={data.hours24} preview={preview} />

      {isPreview && (
        <div className="preview-banner">
          <Eye size={11} />
          Previewing {fmtClock(preview.minutes)} forecast
          <button type="button" onClick={onReturnLive}><Undo2 size={10} style={{ verticalAlign: '-1px', marginRight: 4 }} />Return live</button>
        </div>
      )}

      <div className="hero-metrics">
        <div className="hero-metric">
          <div className="metric-label">Humidity</div>
          <div className="metric-value"><AnimatedNumber value={humidity} decimals={0} /><small>%</small></div>
        </div>
        <div className="hero-metric">
          <div className="metric-label">Wind · {windCardinal(c.dir)}</div>
          <div className="metric-value"><AnimatedNumber value={c.wind} decimals={1} /><small>km/h</small></div>
        </div>
        <div className="hero-metric">
          <div className="metric-label">Pressure MSL</div>
          <div className="metric-value"><AnimatedNumber value={pressure} decimals={0} /><small>hPa</small></div>
        </div>
        <div className="hero-metric">
          <div className="metric-label">UV index</div>
          <div className="metric-value"><AnimatedNumber value={uv} decimals={1} /><small>{uv < 3 ? 'low' : uv < 6 ? 'mod' : 'high'}</small></div>
        </div>
      </div>

      <div className="hero-watermark" aria-hidden="true">ATMOS</div>
    </Card>
  )
}
