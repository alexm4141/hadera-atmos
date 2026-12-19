import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { AnimatedNumber, Card, CardHead, Chip } from './ui'

const P_MIN = 980
const P_MAX = 1040
const CENTER = 120
const R = 88

const polar = (value, r) => {
  const angle = (135 + ((value - P_MIN) / (P_MAX - P_MIN)) * 270) * (Math.PI / 180)
  return { x: CENTER + Math.cos(angle) * r, y: CENTER + Math.sin(angle) * r, angle }
}

function PressureDial({ value }) {
  const ticks = []
  for (let v = P_MIN; v <= P_MAX; v += 2) {
    const major = v % 10 === 0
    const a = polar(v, major ? 76 : 82)
    const b = polar(v, 90)
    ticks.push(
      <line
        key={v} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke={major ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.15)'}
        strokeWidth={major ? 1.2 : 0.6}
      />,
    )
  }
  const labels = [980, 1000, 1020, 1040].map((v) => {
    const pt = polar(v, 103)
    return (
      <text key={v} x={pt.x} y={pt.y + 2.5} textAnchor="middle" fill="rgba(234,242,255,0.36)" fontFamily="'JetBrains Mono', monospace" fontSize="6.5">
        {v}
      </text>
    )
  })
  const start = polar(P_MIN, R)
  const end = polar(P_MAX, R)
  const pct = Math.max(0, Math.min(1, (value - P_MIN) / (P_MAX - P_MIN)))
  const needle = polar(value, 68)
  const arc = `M ${start.x} ${start.y} A ${R} ${R} 0 1 1 ${end.x} ${end.y}`

  return (
    <div className="pressure-dial">
      <svg viewBox="0 0 240 240" role="img" aria-label={`Sea level pressure ${value.toFixed(1)} hectopascals`}>
        <defs>
          <linearGradient id="p-grad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="45%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
          <filter id="p-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <radialGradient id="p-face" cx="45%" cy="35%" r="70%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.035)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>
        <circle cx="120" cy="120" r="104" fill="url(#p-face)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
        <path d={arc} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7" strokeLinecap="round" />
        <path
          d={arc} fill="none" stroke="url(#p-grad)" strokeWidth="5" strokeLinecap="round"
          pathLength="100" strokeDasharray={`${pct * 100} 100`} filter="url(#p-glow)"
          style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(.2,.8,.2,1)' }}
        />
        <g>{ticks}{labels}</g>
        <circle cx="120" cy="120" r="58" fill="rgba(4,9,16,0.5)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" strokeDasharray="1 5" />
        <g
          style={{
            transform: `rotate(${needle.angle * 180 / Math.PI + 90}deg)`,
            transformOrigin: '120px 120px',
            transformBox: 'view-box',
            transition: 'transform 1.1s cubic-bezier(.16,1,.3,1)',
          }}
        >
          <line x1="120" y1="120" x2="120" y2="46" stroke="rgba(255,255,255,0.85)" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="120" y1="120" x2="120" y2="54" stroke="#5eead4" strokeWidth="2.4" strokeLinecap="round" opacity="0.95" filter="url(#p-glow)" />
          <polygon points="120,41 125.5,51 114.5,51" fill="#5eead4" filter="url(#p-glow)" />
          <circle cx="120" cy="120" r="7" fill="rgba(94,234,212,0.12)" />
        </g>
        <circle cx="120" cy="120" r="5.2" fill="#0a1420" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
        <circle cx="120" cy="120" r="1.8" fill="#5eead4" />
        <text x="120" y="208" textAnchor="middle" fill="rgba(234,242,255,0.28)" fontFamily="'JetBrains Mono', monospace" fontSize="6" letterSpacing="1.6">SEA LEVEL · hPa</text>
      </svg>
      <div className="pressure-center">
        <div className="pressure-value"><AnimatedNumber value={value} decimals={1} /></div>
        <div className="pressure-unit">hPa MSL</div>
      </div>
    </div>
  )
}

export default function PressureDew({ data, preview }) {
  const c = data.current
  const pressure = preview ? preview.pressure : c.pressure
  const humidity = preview ? preview.humidity : c.humidity
  const dew = preview ? preview.dew : data.dew
  const temp = preview ? preview.temp : c.temp
  const spread = Math.max(0, temp - dew)
  const trend = data.trend
  const TrendIcon = trend.dir === 'up' ? ArrowUpRight : trend.dir === 'down' ? ArrowDownRight : Minus
  const condensation = spread <= 2 ? 'High' : spread <= 5 ? 'Moderate' : 'Low'
  const condColor = spread <= 2 ? 'var(--coral)' : spread <= 5 ? 'var(--amber)' : 'var(--cyan)'
  const visibility = preview ? preview.visibility : c.visibility

  return (
    <Card className="pressure-card" delay={0.18} glowColor="rgba(125,211,252,0.15)">
      <CardHead
        index="04"
        title="Barometric / Dew Point"
        meta="PRECISION DIAL · CONDENSATION MODEL"
        right={<Chip tone={trend.dir === 'up' ? 'cyan' : trend.dir === 'down' ? 'coral' : 'default'} icon={TrendIcon}>{trend.label}</Chip>}
      />

      <div className="pressure-body-inner">
        <PressureDial value={pressure} />

        <div className="dew-panel">
          <div className="vessel" aria-hidden="true">
            <div className="vessel-water" style={{ height: `${Math.max(2, Math.min(100, humidity))}%` }} />
            <div className="vessel-mark" style={{ bottom: `${Math.max(2, Math.min(100, humidity))}%` }} />
          </div>
          <div className="dew-stats">
            <div className="dew-title">
              <span>Humidity / condensation</span>
              <span style={{ color: condColor }}>RH {Math.round(humidity)}%</span>
            </div>
            <div className="dew-big">
              <b>{dew.toFixed(1)}°</b>
              <span>dew point</span>
            </div>
            <div className="dew-grid">
              <div>Spread<b style={{ color: condColor }}>{spread.toFixed(1)}°C</b></div>
              <div>Risk<b style={{ color: condColor }}>{condensation}</b></div>
              <div>Visibility<b>{(visibility / 1000).toFixed(1)} km</b></div>
            </div>
            <div className="gust-track" style={{ marginTop: 8 }}>
              <span style={{ width: `${humidity}%`, background: `linear-gradient(90deg, #38bdf8, ${condColor})` }} />
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
