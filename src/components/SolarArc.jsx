import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Card, CardHead, Chip } from './ui'
import { fmtClock, uvCategory } from '../lib/weather'

const ARC = { left: 30, right: 570, cy: 218, rx: 270, ry: 168, width: 600, height: 288 }

function pointAt(p) {
  const a = Math.PI * p
  return {
    x: ARC.left + p * (ARC.right - ARC.left),
    y: ARC.cy - Math.sin(a) * ARC.ry,
  }
}

function UvGauge({ uv, max }) {
  const cat = uvCategory(uv)
  const pct = Math.min(1, Math.max(0, uv / 12))
  const r = 78
  const center = 100
  const dotAngle = ((135 + pct * 270) * Math.PI) / 180

  const ticks = []
  for (let i = 0; i <= 12; i++) {
    const a = ((135 + (i / 12) * 270) * Math.PI) / 180
    const active = i <= uv + 0.001
    ticks.push(
      <line
        key={i}
        x1={center + Math.cos(a) * 92}
        y1={center + Math.sin(a) * 92}
        x2={center + Math.cos(a) * (i % 3 === 0 ? 104 : 98)}
        y2={center + Math.sin(a) * (i % 3 === 0 ? 104 : 98)}
        stroke={active ? cat.color : 'rgba(255,255,255,0.14)'}
        strokeWidth={i % 3 === 0 ? 1.6 : 0.8}
        opacity={active ? 0.85 : 1}
      />,
    )
  }

  return (
    <div className="uv-gauge">
      <svg viewBox="0 0 200 200" role="img" aria-label={`UV index ${uv.toFixed(1)}, ${cat.label}`}>
        <defs>
          <linearGradient id="uv-progress" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="35%" stopColor="#fde047" />
            <stop offset="65%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#fb7185" />
          </linearGradient>
          <filter id="uv-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <circle cx="100" cy="100" r="78" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
        <circle
          cx="100" cy="100" r="78" fill="none"
          stroke="url(#uv-progress)" strokeWidth="7" strokeLinecap="round"
          pathLength="100" strokeDasharray={`${Math.max(1, pct * 100)} 100`}
          transform="rotate(135 100 100)"
          filter="url(#uv-glow)"
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.2,0.8,0.2,1)' }}
        />
        <g>{ticks}</g>
        <circle cx={center + Math.cos(dotAngle) * r} cy={center + Math.sin(dotAngle) * r} r="3.2" fill="#fff" filter="url(#uv-glow)" />
        <circle cx="100" cy="100" r="55" fill="rgba(4,9,16,0.4)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" strokeDasharray="1 5" />
      </svg>
      <div className="uv-center">
        <div className="uv-value" style={{ color: cat.color, textShadow: `0 0 30px ${cat.color}44` }}>{uv.toFixed(1)}</div>
        <div className="uv-label">UV index</div>
        <div className="uv-cat" style={{ color: cat.color }}>{cat.label}</div>
      </div>
    </div>
  )
}

export default function SolarArc({ data, preview, sceneLabel, onScrubTime }) {
  const [hover, setHover] = useState(null)
  const [drag, setDrag] = useState(false)
  const sr = preview?.sunrise ?? data.today.sunrise
  const ss = preview?.sunset ?? data.today.sunset
  const minutes = preview ? preview.minutes : data.now.minutes
  const isDay = minutes >= sr && minutes < ss
  const nightLength = 1440 - (ss - sr)
  const progress = isDay
    ? (minutes - sr) / (ss - sr)
    : (((minutes - ss + 1440) % 1440) / nightLength)
  const p = Math.max(0, Math.min(1, progress))
  const pos = pointAt(p)
  const hoverPos = hover != null ? pointAt(hover) : null
  const uv = preview ? preview.uv : data.uv
  const uvMax = preview ? (data.daily.find((d) => d.date === preview.dateKey)?.uvMax ?? data.today.uvMax) : data.today.uvMax
  const daylight = ss - sr
  const dayLengthLabel = `${Math.floor(daylight / 60)}h ${String(daylight % 60).padStart(2, '0')}m`

  const updateFromEvent = (e, commit) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const pp = Math.max(0, Math.min(1, (ratio - ARC.left / ARC.width) / ((ARC.right - ARC.left) / ARC.width)))
    setHover(pp)
    if (commit && onScrubTime) onScrubTime(sr + pp * (ss - sr))
  }

  const onKeyDown = (e) => {
    if (!onScrubTime) return
    const step = e.shiftKey ? 60 : 15
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const current = hover ?? p
      const pp = Math.max(0, Math.min(1, current + (e.key === 'ArrowRight' ? step : -step) / (ss - sr)))
      setHover(pp)
      onScrubTime(sr + pp * (ss - sr))
    }
  }

  return (
    <Card className="solar-card" delay={0.14} glowColor="rgba(251,191,36,0.16)">
      <CardHead
        index="03"
        title="Solar Arc / UV Radiation"
        meta={`SUNRISE ${fmtClock(sr)} · SUNSET ${fmtClock(ss)} · HADERA HORIZON`}
        right={<Chip tone={isDay ? 'amber' : 'violet'} icon={isDay ? Sun : Moon}>{sceneLabel || (isDay ? 'Solar track' : 'Lunar track')}</Chip>}
      />

      <div className="solar-layout">
        <div className="solar-arc-wrap">
          <svg
            className="solar-svg"
            viewBox={`0 0 ${ARC.width} ${ARC.height}`}
            role="slider"
            tabIndex={0}
            aria-label="Solar time scrubber"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(p * 100)}
            onKeyDown={onKeyDown}
            onPointerDown={(e) => { setDrag(true); e.currentTarget.setPointerCapture?.(e.pointerId); updateFromEvent(e, true) }}
            onPointerMove={(e) => updateFromEvent(e, drag)}
            onPointerUp={() => setDrag(false)}
            onPointerLeave={() => { if (!drag) setHover(null) }}
            style={{ cursor: 'ew-resize', outline: 'none' }}
          >
            <defs>
              <linearGradient id="solar-arc-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.2" />
                <stop offset="18%" stopColor="#fbbf24" stopOpacity="0.75" />
                <stop offset="50%" stopColor="#fde68a" stopOpacity="0.9" />
                <stop offset="82%" stopColor="#fb923c" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#c084fc" stopOpacity="0.35" />
              </linearGradient>
              <linearGradient id="horizon-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <stop offset="20%" stopColor="rgba(255,255,255,0.2)" />
                <stop offset="80%" stopColor="rgba(255,255,255,0.2)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>
              <radialGradient id="sun-core" cx="40%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#fffdf2" />
                <stop offset="55%" stopColor="#ffe29a" />
                <stop offset="100%" stopColor="#f59e0b" />
              </radialGradient>
              <filter id="sun-glow" x="-300%" y="-300%" width="700%" height="700%">
                <feGaussianBlur stdDeviation="7" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              <linearGradient id="arc-wash" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(251,191,36,0.06)" />
                <stop offset="100%" stopColor="rgba(251,191,36,0)" />
              </linearGradient>
            </defs>

            {/* horizon fill */}
            <rect x="0" y={ARC.cy} width={ARC.width} height={ARC.height - ARC.cy} fill="url(#arc-wash)" />
            <line x1="0" y1={ARC.cy} x2={ARC.width} y2={ARC.cy} stroke="url(#horizon-grad)" strokeWidth="1" />
            {[0.18, 0.32, 0.46, 0.6, 0.74, 0.88].map((f, i) => (
              <line key={i} x1={f * ARC.width} y1={ARC.cy + 8} x2={f * ARC.width} y2={ARC.cy + 8 + (i % 2 ? 7 : 12)} stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
            ))}

            <path d={`M ${ARC.left} ${ARC.cy} A ${ARC.rx} ${ARC.ry} 0 0 1 ${ARC.right} ${ARC.cy}`} fill="none" stroke="rgba(251,191,36,0.12)" strokeWidth="7" strokeLinecap="round" />
            <path d={`M ${ARC.left} ${ARC.cy} A ${ARC.rx} ${ARC.ry} 0 0 1 ${ARC.right} ${ARC.cy}`} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.3" strokeDasharray="2 5" />
            <path
              d={`M ${ARC.left} ${ARC.cy} A ${ARC.rx} ${ARC.ry} 0 0 1 ${ARC.right} ${ARC.cy}`}
              fill="none" stroke="url(#solar-arc-grad)" strokeWidth="2.6" strokeLinecap="round"
              pathLength="1" strokeDasharray={`${Math.max(0.01, p)} 1`}
            />

            {/* cardinal markers on the arc */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const pt = pointAt(f)
              return <circle key={f} cx={pt.x} cy={pt.y} r={f === 0 || f === 1 ? 1.8 : 1.1} fill="rgba(255,255,255,0.28)" />
            })}
            <line x1={pointAt(0.5).x} y1={pointAt(0.5).y} x2={pointAt(0.5).x} y2={ARC.cy} stroke="rgba(255,255,255,0.08)" strokeDasharray="1 4" />

            {/* traveled / remaining fill markers */}
            <text x={ARC.left} y={ARC.cy + 34} fill="rgba(234,242,255,0.52)" fontFamily="'JetBrains Mono', monospace" fontSize="9" letterSpacing="1">{fmtClock(sr)}</text>
            <text x={ARC.left} y={ARC.cy + 46} fill="rgba(234,242,255,0.28)" fontFamily="'JetBrains Mono', monospace" fontSize="6" letterSpacing="1.2">SUNRISE</text>
            <text x={ARC.right} y={ARC.cy + 34} textAnchor="end" fill="rgba(234,242,255,0.52)" fontFamily="'JetBrains Mono', monospace" fontSize="9" letterSpacing="1">{fmtClock(ss)}</text>
            <text x={ARC.right} y={ARC.cy + 46} textAnchor="end" fill="rgba(234,242,255,0.28)" fontFamily="'JetBrains Mono', monospace" fontSize="6" letterSpacing="1.2">SUNSET</text>
            <text x={(ARC.left + ARC.right) / 2} y={ARC.cy + 34} textAnchor="middle" fill="rgba(234,242,255,0.28)" fontFamily="'JetBrains Mono', monospace" fontSize="6" letterSpacing="1.2">SOLAR NOON</text>

            {/* hover ghost */}
            {hoverPos && (
              <g pointerEvents="none">
                <line x1={hoverPos.x} y1={hoverPos.y} x2={hoverPos.x} y2={ARC.cy} stroke="rgba(251,191,36,0.35)" strokeWidth="0.8" strokeDasharray="2 3" />
                <circle cx={hoverPos.x} cy={hoverPos.y} r="3" fill="none" stroke="rgba(251,191,36,0.7)" strokeWidth="1" />
                <rect x={Math.min(ARC.width - 42, Math.max(0, hoverPos.x - 21))} y={hoverPos.y - 24} width="42" height="15" rx="3" fill="rgba(4,9,16,0.82)" stroke="rgba(251,191,36,0.28)" strokeWidth="0.6" />
                <text x={Math.min(ARC.width - 21, Math.max(21, hoverPos.x))} y={hoverPos.y - 13.5} textAnchor="middle" fill="#fde68a" fontFamily="'JetBrains Mono', monospace" fontSize="7">{fmtClock(sr + hover * (ss - sr))}</text>
              </g>
            )}

            {/* current sun / moon */}
            <g filter="url(#sun-glow)">
              <circle cx={pos.x} cy={pos.y} r="13" fill={isDay ? 'rgba(251,191,36,0.12)' : 'rgba(190,215,255,0.12)'} />
            </g>
            {isDay ? (
              <g transform={`translate(${pos.x} ${pos.y})`}>
                <g style={{ animation: 'spin 46s linear infinite', transformOrigin: '0px 0px' }}>
                  {Array.from({ length: 8 }).map((_, i) => {
                    const a = (i / 8) * Math.PI * 2
                    return (
                      <line key={i} x1={Math.cos(a) * 12} y1={Math.sin(a) * 12} x2={Math.cos(a) * 18} y2={Math.sin(a) * 18} stroke="rgba(253,230,138,0.5)" strokeWidth="1.2" strokeLinecap="round" />
                    )
                  })}
                </g>
                <circle r="6.4" fill="url(#sun-core)" />
                <circle r="3.2" fill="#fffdf2" opacity="0.8" />
                <title>{`Sun position · ${fmtClock(minutes)}`}</title>
              </g>
            ) : (
              <g transform={`translate(${pos.x} ${pos.y})`}>
                <circle r="7" fill="#dbeafe" />
                <circle cx="2.8" cy="-1.5" r="6.2" fill="#0a1322" opacity="0.92" />
                <title>{`Moon position · ${fmtClock(minutes)}`}</title>
              </g>
            )}
            <line x1={pos.x} y1={pos.y + 14} x2={pos.x} y2={ARC.cy} stroke={isDay ? 'rgba(251,191,36,0.22)' : 'rgba(190,215,255,0.18)'} strokeWidth="0.7" strokeDasharray="1 4" />
            <text x={pos.x} y={Math.max(14, pos.y - 20)} textAnchor="middle" fill={isDay ? '#fde68a' : '#c7ddff'} fontFamily="'JetBrains Mono', monospace" fontSize="7.5" letterSpacing="1">
              {isDay ? 'SUN' : 'MOON'} · {fmtClock(minutes)}
            </text>
          </svg>

          <div className="solar-hint">
            <span><i /> Drag the arc to preview the sky at any hour</span>
            <span>{preview ? 'Forecast arc' : 'Live solar position'}</span>
          </div>

          <div className="solar-meta">
            <div>
              <div className="metric-label">Sunrise</div>
              <div className="metric-value">{fmtClock(sr)}</div>
            </div>
            <div>
              <div className="metric-label">Solar noon</div>
              <div className="metric-value">{fmtClock(Math.round((sr + ss) / 2))}</div>
            </div>
            <div>
              <div className="metric-label">Daylight</div>
              <div className="metric-value">{dayLengthLabel}</div>
            </div>
          </div>
        </div>

        <div className="uv-panel">
          <UvGauge uv={uv} max={uvMax} />
          <div className="uv-panel-right">
            <div className="metric-label" style={{ textAlign: 'center' }}>Radiation load</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(234,242,255,.6)', textAlign: 'center', marginTop: 4 }}>
              {isDay ? 'Solar exposure active' : 'No solar load'} · max {uvMax.toFixed(1)}
            </div>
            <div className="uv-scale" aria-hidden="true">
              <i style={{ background: '#5eead4' }} /><i style={{ background: '#86efac' }} /><i style={{ background: '#fde047' }} />
              <i style={{ background: '#fb923c' }} /><i style={{ background: '#fb7185' }} /><i style={{ background: '#c084fc' }} />
            </div>
            <div className="uv-advice">{uvCategory(uv).advice}</div>
          </div>
        </div>
      </div>
    </Card>
  )
}
