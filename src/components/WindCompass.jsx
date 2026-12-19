import { Activity, Navigation2, Wind } from 'lucide-react'
import { AnimatedNumber, Card, CardHead, LiveDot } from './ui'
import { beaufort, windCardinal } from '../lib/weather'

function CompassRose({ dir }) {
  const ticks = []
  for (let i = 0; i < 72; i++) {
    const major = i % 9 === 0
    const mid = i % 3 === 0
    const angle = (i * 5 - 90) * (Math.PI / 180)
    const r1 = major ? 120 : mid ? 125 : 128
    const r2 = 134
    ticks.push(
      <line
        key={i}
        x1={160 + Math.cos(angle) * r1}
        y1={160 + Math.sin(angle) * r1}
        x2={160 + Math.cos(angle) * r2}
        y2={160 + Math.sin(angle) * r2}
        stroke={major ? 'rgba(94,234,212,0.55)' : mid ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.12)'}
        strokeWidth={major ? 1.4 : 0.7}
      />,
    )
  }
  const cardinals = [
    ['N', 0, 0.62], ['E', 90, 0.62], ['S', 180, 0.62], ['W', 270, 0.62],
  ]
  const inter = [
    ['NE', 45], ['SE', 135], ['SW', 225], ['NW', 315],
  ]
  const src = ((dir - 90) * Math.PI) / 180
  return (
    <svg className="compass-svg" viewBox="0 0 320 320" role="img" aria-label={`Wind direction ${dir} degrees`}>
      <defs>
        <radialGradient id="compass-core" cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="rgba(94,234,212,0.10)" />
          <stop offset="100%" stopColor="rgba(94,234,212,0)" />
        </radialGradient>
        <linearGradient id="compass-arc" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#5eead4" stopOpacity="0.8" />
          <stop offset="0.5" stopColor="#38bdf8" stopOpacity="0.25" />
          <stop offset="1" stopColor="#5eead4" stopOpacity="0" />
        </linearGradient>
      </defs>

      <circle cx="160" cy="160" r="151" fill="rgba(255,255,255,0.012)" stroke="rgba(255,255,255,0.09)" strokeWidth="0.8" />
      <circle cx="160" cy="160" r="157" fill="none" stroke="rgba(94,234,212,0.12)" strokeWidth="0.6" strokeDasharray="1 7" />
      <circle cx="160" cy="160" r="134" fill="none" stroke="rgba(255,255,255,0.055)" strokeWidth="0.8" />
      <circle cx="160" cy="160" r="111" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.8" />

      <g className="compass-rose">{ticks}</g>
      <circle cx="160" cy="160" r="119" fill="none" stroke="url(#compass-arc)" strokeWidth="1.2" strokeDasharray="56 300" strokeLinecap="round" className="compass-rose" />
      <circle cx="160" cy="160" r="90" fill="none" stroke="rgba(94,234,212,0.18)" strokeWidth="0.7" strokeDasharray="2 6" className="compass-rose-rev" />
      <circle cx="160" cy="160" r="74" fill="url(#compass-core)" />

      {cardinals.map(([label, deg]) => {
        const a = ((deg - 90) * Math.PI) / 180
        return (
          <text
            key={label}
            x={160 + Math.cos(a) * 100}
            y={160 + Math.sin(a) * 100 + 3.5}
            textAnchor="middle"
            fill={label === 'N' ? '#5eead4' : 'rgba(234,242,255,0.74)'}
            fontFamily="'JetBrains Mono', monospace"
            fontSize="12"
            fontWeight={label === 'N' ? 500 : 400}
            letterSpacing="1.5"
          >
            {label}
          </text>
        )
      })}
      {inter.map(([label, deg]) => {
        const a = ((deg - 90) * Math.PI) / 180
        return (
          <text
            key={label}
            x={160 + Math.cos(a) * 110}
            y={160 + Math.sin(a) * 110 + 2.5}
            textAnchor="middle"
            fill="rgba(234,242,255,0.4)"
            fontFamily="'JetBrains Mono', monospace"
            fontSize="7"
            letterSpacing="0.6"
          >
            {label}
          </text>
        )
      })}

      {/* source marker on the rim */}
      <circle cx={160 + Math.cos(src) * 140} cy={160 + Math.sin(src) * 140} r="9" fill="rgba(94,234,212,0.08)" />
      <circle cx={160 + Math.cos(src) * 140} cy={160 + Math.sin(src) * 140} r="3" fill="#5eead4" opacity="0.9">
        <animate attributeName="opacity" values="0.35;1;0.35" dur="2.8s" repeatCount="indefinite" />
      </circle>

      {/* central hairline cross */}
      <line x1="160" y1="126" x2="160" y2="138" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
      <line x1="160" y1="182" x2="160" y2="194" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
      <line x1="126" y1="160" x2="138" y2="160" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
      <line x1="182" y1="160" x2="194" y2="160" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
    </svg>
  )
}

export default function WindCompass({ data }) {
  const c = data.current
  const cardinal = windCardinal(c.dir)
  const bf = beaufort(c.wind)
  const onshore = c.dir >= 235 && c.dir <= 345
  const breeze = onshore && c.wind >= 8
  const gustRatio = Math.min(100, (c.gust / Math.max(1, c.wind)) * 50)
  const gustBar = Math.min(100, (c.gust / 90) * 100)

  let breezeLine
  if (breeze) breezeLine = `Onshore sea breeze · ventilating the Sharon plain`
  else if (c.wind < 4) breezeLine = 'Near-calm · glassy Mediterranean surface'
  else if (onshore) breezeLine = 'Marine air advecting inland from the coast'
  else breezeLine = 'Offshore flow · continental air draining seaward'

  return (
    <Card className="wind-card" delay={0.1} glowColor="rgba(94,234,212,0.18)">
      <CardHead
        index="02"
        title="Wind Vector / Sea Breeze"
        meta="10M ANEMOMETER · COASTAL FLOW FIELD"
        right={<LiveDot label="Vector" color="var(--cyan)" />}
      />

      <div className="compass-wrap">
        <CompassRose dir={c.dir} />
        <div className="needle-pivot" style={{ transform: `rotate(${c.dir}deg)` }} aria-hidden="true">
          <span className="wind-needle" />
          <span className="wind-needle-tail" />
        </div>
        <div className="compass-center">
          <div className="compass-speed"><AnimatedNumber value={c.wind} decimals={1} /></div>
          <div className="compass-unit">km / h</div>
          <div className="compass-dir">From <b>{cardinal}</b> · {Math.round(c.dir)}°</div>
        </div>
      </div>

      <div className="wind-facts">
        <div className="wind-fact">
          <div className="metric-label">Peak gust</div>
          <div className="metric-value"><AnimatedNumber value={c.gust} decimals={1} /><small>km/h</small></div>
          <div className="gust-track"><span style={{ width: `${gustBar}%` }} /></div>
        </div>
        <div className="wind-fact">
          <div className="metric-label">Gust factor</div>
          <div className="metric-value">×{(c.gust / Math.max(1, c.wind)).toFixed(2)}</div>
          <div className="gust-track"><span style={{ width: `${gustRatio}%`, opacity: 0.7 }} /></div>
        </div>
        <div className="wind-fact">
          <div className="metric-label">Beaufort</div>
          <div className="metric-value">{bf.force}<small>/12</small></div>
          <div className="metric-label" style={{ marginTop: 4, letterSpacing: '0.04em', whiteSpace: 'normal' }}>{bf.label}</div>
        </div>
      </div>

      <div className="wind-breeze">
        <i />
        {breezeLine}
      </div>
    </Card>
  )
}
