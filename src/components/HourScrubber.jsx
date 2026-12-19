import { useMemo, useRef, useState } from 'react'
import { Crosshair, MousePointer2, RotateCcw, Sparkles, Thermometer } from 'lucide-react'
import { AnimatedNumber, Card, CardHead, Chip, useMeasure } from './ui'
import WeatherIcon from './WeatherIcon'
import { buildScene } from '../lib/atmosphere'
import { fmtClock, fmtDayName, fmtHour } from '../lib/weather'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function smoothPath(points) {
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
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

export default function HourScrubber({ data, scrubIndex, onScrub, onReturnLive }) {
  const [shellRef, size] = useMeasure()
  const [hover, setHover] = useState(null)
  const dragging = useRef(false)
  const lastCommitted = useRef(-1)
  const hours = data.hours24
  const nowMinutes = data.now.minutes

  const skyStops = useMemo(() => {
    const stops = hours.map((h, i) => {
      const p = buildScene({ data, scrubHour: h }).palette.zenith
      return `rgb(${p[0]},${p[1]},${p[2]}) ${(i / Math.max(1, hours.length - 1)) * 100}%`
    })
    return `linear-gradient(90deg, ${stops.join(', ')})`
  }, [data, hours])

  const w = size.width || 900
  const h = size.height || 264
  const padL = 36
  const padR = 16
  const padT = 34
  const padB = 34
  const innerW = Math.max(10, w - padL - padR)
  const innerH = Math.max(10, h - padT - padB)
  const baseY = h - padB
  const step = innerW / Math.max(1, hours.length - 1)

  const temps = hours.map((x) => x.temp)
  const minT = Math.min(...temps) - 1.2
  const maxT = Math.max(...temps) + 1.2
  const xAt = (i) => padL + i * step
  const yTemp = (t) => padT + (1 - (t - minT) / (maxT - minT || 1)) * innerH
  const yUv = (uv) => padT + (1 - clamp(uv / 12, 0, 1)) * innerH
  const yProb = (p) => baseY - (p / 100) * innerH * 0.38

  const pts = hours.map((hr, i) => ({ x: xAt(i), y: yTemp(hr.temp) }))
  const line = smoothPath(pts)
  const area = `${line} L ${xAt(hours.length - 1)} ${baseY} L ${xAt(0)} ${baseY} Z`
  const hasUv = hours.some((hr) => hr.uv > 0.05)
  const uvLine = smoothPath(hours.map((hr, i) => ({ x: xAt(i), y: yUv(hr.uv) })))

  const firstTs = hours[0].ts
  const xNow = clamp(padL + ((data.now.ts - firstTs) / 3600000) * step, padL, padL + innerW)
  const activeIndex = scrubIndex != null ? scrubIndex : hover
  const active = activeIndex != null ? hours[activeIndex] : null
  const activeX = activeIndex != null ? xAt(activeIndex) : 0
  const activeY = active ? yTemp(active.temp) : 0

  const indexFromClientX = (clientX) => {
    const rect = shellRef.current?.getBoundingClientRect()
    if (!rect) return 0
    const x = ((clientX - rect.left) / rect.width) * w
    return clamp(Math.round((x - padL) / step), 0, hours.length - 1)
  }

  const commit = (i) => {
    if (i !== lastCommitted.current) {
      lastCommitted.current = i
      onScrub(i)
    }
  }

  const onPointerDown = (e) => {
    dragging.current = true
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const i = indexFromClientX(e.clientX)
    setHover(i)
    commit(i)
  }
  const onPointerMove = (e) => {
    const i = indexFromClientX(e.clientX)
    if (i !== hover) setHover(i)
    if (dragging.current) commit(i)
  }
  const onPointerUp = () => { dragging.current = false }
  const onKeyDown = (e) => {
    const base = activeIndex ?? Math.round((xNow - padL) / step)
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const i = clamp(base + (e.key === 'ArrowRight' ? 1 : -1), 0, hours.length - 1)
      setHover(i)
      commit(i)
    }
    if (e.key === 'Escape' && scrubIndex != null) onReturnLive()
    if (e.key === 'Home') { setHover(0); commit(0) }
    if (e.key === 'End') { setHover(hours.length - 1); commit(hours.length - 1) }
  }

  const labels = hours.map((hr, i) => ({ hr, i })).filter(({ i }) => i % 3 === 0)
  const tomorrowIndex = hours.findIndex((hr) => hr.dateKey !== data.now.dateKey)
  const isPreview = scrubIndex != null
  const tempTicks = [maxT, (maxT + minT) / 2, minT]

  const tooltipLeft = active ? clamp(activeX, 84, w - 84) : 0

  return (
    <Card className="chart-card" delay={0.22} glowColor="rgba(94,234,212,0.13)">
      <CardHead
        index="05"
        title="24-Hour Atmospheric Spline"
        meta={`ROLLING WINDOW · ${fmtDayName(hours[0].dateKey)} ${fmtHour(hours[0].minutes)} → ${fmtDayName(hours[hours.length - 1].dateKey)} ${fmtHour(hours[hours.length - 1].minutes)}`}
        right={<Chip tone={isPreview ? 'amber' : 'cyan'} icon={isPreview ? Crosshair : Sparkles}>{isPreview ? `Preview ${fmtClock(active.minutes)}` : 'Live scrubbing'}</Chip>}
      />

      <div className="chart-head-flex" style={{ marginBottom: 0 }}>
        <div className="chart-legend">
          <span className="legend-item"><i style={{ background: 'linear-gradient(90deg,#5eead4,#fbbf24)' }} /> Temperature °C</span>
          <span className="legend-item"><i className="bar" style={{ background: '#38bdf8' }} /> Rain probability</span>
          <span className="legend-item" style={{ color: 'rgba(251,191,36,.7)' }}><i className="dashed" /> UV index</span>
        </div>
        <span className="chart-hint"><MousePointer2 size={10} /> Drag to scrub the coastal sky</span>
      </div>

      <div
        className="chart-shell"
        ref={shellRef}
        tabIndex={0}
        role="application"
        aria-label="24-hour temperature, rain probability and UV interactive chart. Use arrow keys to scrub."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => { if (!dragging.current) setHover(null) }}
        onKeyDown={onKeyDown}
      >
        <div className="chart-sky" style={{ background: skyStops }} aria-hidden="true" />

        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="temp-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5eead4" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="temp-line" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="50%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
            <linearGradient id="prob-bar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="cursor-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(251,191,36,0)" />
              <stop offset="20%" stopColor="rgba(251,191,36,0.65)" />
              <stop offset="100%" stopColor="rgba(251,191,36,0.12)" />
            </linearGradient>
            <filter id="line-glow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="dot-glow" x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* night shading */}
          {hours.map((hr, i) => {
            if (hr.isDay) return null
            const half = step / 2
            return (
              <rect
                key={`night-${i}`}
                x={Math.max(0, xAt(i) - half)} y={padT} width={Math.min(step, w - Math.max(0, xAt(i) - half))} height={innerH}
                fill="rgba(2,5,12,0.16)"
              />
            )
          })}

          {/* horizontal grid */}
          {tempTicks.map((t, i) => {
            const y = yTemp(t)
            return (
              <g key={i}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(255,255,255,0.055)" strokeWidth="0.7" strokeDasharray="1 5" />
                <text x={padL - 8} y={y + 3} textAnchor="end" fill="rgba(234,242,255,0.3)" fontFamily="'JetBrains Mono', monospace" fontSize="6.5">{Math.round(t)}°</text>
              </g>
            )
          })}

          {/* rain probability bars */}
          {hours.map((hr, i) => {
            if (hr.precipProb < 3) return null
            const y = yProb(hr.precipProb)
            const barH = baseY - y
            return (
              <g key={`bar-${i}`}>
                <rect x={xAt(i) - 2.6} y={y} width="5.2" height={barH} rx="2.6" fill="url(#prob-bar)" opacity="0.65" />
              </g>
            )
          })}

          {/* UV */}
          {hasUv && (
            <>
              <path d={uvLine} fill="none" stroke="rgba(251,191,36,0.5)" strokeWidth="1.1" strokeDasharray="3 4" strokeLinecap="round" />
              <text x={w - padR} y={Math.min(baseY - 6, yUv(11.6))} textAnchor="end" fill="rgba(251,191,36,0.4)" fontFamily="'JetBrains Mono', monospace" fontSize="5.8" letterSpacing="0.8">UV</text>
            </>
          )}

          {/* temperature area + line */}
          <path d={area} fill="url(#temp-area)" />
          <path d={line} fill="none" stroke="url(#temp-line)" strokeWidth="2.1" strokeLinecap="round" filter="url(#line-glow)" />
          <path d={line} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.5" strokeLinecap="round" />

          {/* now marker */}
          <line x1={xNow} y1={padT} x2={xNow} y2={baseY} stroke="rgba(94,234,212,0.35)" strokeWidth="0.9" strokeDasharray="2 4" />
          <text x={xNow} y={padT - 8} textAnchor="middle" fill="rgba(94,234,212,0.75)" fontFamily="'JetBrains Mono', monospace" fontSize="6" letterSpacing="1.2">NOW</text>

          {/* tomorrow divider */}
          {tomorrowIndex > 0 && (
            <g>
              <line x1={xAt(tomorrowIndex) - step / 2} y1={padT} x2={xAt(tomorrowIndex) - step / 2} y2={baseY} stroke="rgba(255,255,255,0.09)" strokeWidth="0.7" strokeDasharray="1 4" />
              <text x={xAt(tomorrowIndex) - step / 2 + 4} y={padT + 8} fill="rgba(255,255,255,0.24)" fontFamily="'JetBrains Mono', monospace" fontSize="5.8" letterSpacing="0.9">TOMORROW</text>
            </g>
          )}

          {/* selected cursor */}
          {active && (
            <g>
              <line x1={activeX} y1={padT - 6} x2={activeX} y2={baseY + 5} stroke="url(#cursor-grad)" strokeWidth="1.4" />
              <line x1={activeX} y1={padT - 6} x2={activeX} y2={baseY + 5} stroke="rgba(251,191,36,0.35)" strokeWidth="0.5" />
              <circle cx={activeX} cy={activeY} r="8" fill="rgba(251,191,36,0.08)" />
              <circle cx={activeX} cy={activeY} r="3.6" fill="#ffe6a3" stroke="#fbbf24" strokeWidth="1" filter="url(#dot-glow)" />
              <circle cx={activeX} cy={baseY} r="2" fill="#fbbf24" opacity="0.7" />
            </g>
          )}

          {/* all temperature points, subtle */}
          {pts.map((pt, i) => (
            <circle key={i} cx={pt.x} cy={pt.y} r={i === activeIndex ? 0 : 1.3} fill="rgba(255,255,255,0.4)" />
          ))}

          {/* x labels */}
          {labels.map(({ hr, i }) => (
            <text
              key={i}
              x={xAt(i)}
              y={h - 10}
              textAnchor={i === 0 ? 'start' : 'middle'}
              fill={i === 0 ? 'rgba(94,234,212,0.8)' : 'rgba(234,242,255,0.32)'}
              fontFamily="'JetBrains Mono', monospace"
              fontSize="6.5"
              letterSpacing="0.6"
            >
              {i === 0 ? 'NOW' : fmtHour(hr.minutes)}
            </text>
          ))}
          <text x={w - padR} y={h - 10} textAnchor="end" fill="rgba(234,242,255,0.32)" fontFamily="'JetBrains Mono', monospace" fontSize="6.5" letterSpacing="0.6">+24H</text>
        </svg>

        {active && (
          <div className="chart-tooltip" style={{ left: tooltipLeft }} role="status">
            <div className="tt-time">
              <span>{active.dateKey !== data.now.dateKey ? 'TOMORROW' : isPreview ? 'PREVIEW' : 'FORECAST'}</span>
              <span>{fmtClock(active.minutes)}</span>
            </div>
            <div className="tt-temp">{active.temp.toFixed(1)}°C</div>
            <div className="tt-grid">
              <div>Feels<b>{active.feels.toFixed(1)}°C</b></div>
              <div>Rain<b>{active.precipProb}%</b></div>
              <div>UV<b>{active.uv.toFixed(1)}</b></div>
              <div>Cond.<b style={{ display: 'flex', alignItems: 'center', gap: 4 }}><WeatherIcon type={active.meta.icon} size={13} animated={false} />{active.meta.short}</b></div>
            </div>
          </div>
        )}
      </div>

      <div className="chart-foot">
        <span className="chart-hint">
          <Crosshair size={10} /> Move cursor to inspect · click or drag to lock a sky preview
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="chart-hint">
            <Thermometer size={10} /> {Math.min(...temps).toFixed(1)}° → {Math.max(...temps).toFixed(1)}°
          </span>
          {isPreview && (
            <button type="button" className="return-live" onClick={onReturnLive}>
              <RotateCcw size={10} /> Return live
            </button>
          )}
        </div>
      </div>
    </Card>
  )
}
