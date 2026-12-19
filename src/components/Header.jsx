import { AlertTriangle, RefreshCw, Volume2, VolumeX } from 'lucide-react'
import { fmtDate } from '../lib/weather'

const pad = (n) => String(n).padStart(2, '0')

function StationMark() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg width="25" height="25" viewBox="0 0 32 32" fill="none">
        <defs>
          <linearGradient id="brand-g" x1="3" y1="3" x2="29" y2="29" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5eead4" />
            <stop offset="1" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="11.5" stroke="url(#brand-g)" strokeWidth="0.9" opacity="0.45" />
        <circle cx="16" cy="16" r="7.2" stroke="url(#brand-g)" strokeWidth="0.9" opacity="0.25" strokeDasharray="1.5 3" />
        <path d="M4.6 19.2c3.6-4.7 5.8 1.8 10.5-2.8 4.6-4.5 7.2 1.5 12.1-3.6" stroke="url(#brand-g)" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="16" cy="16" r="2.3" fill="#5eead4" />
        <circle cx="16" cy="16" r="4.6" stroke="#5eead4" strokeWidth="0.6" opacity="0.35" />
      </svg>
    </span>
  )
}

export default function Header({ data, status, clock, refreshing, nextRefresh, refresh, soundOn, toggleSound, error }) {
  const statusMap = {
    loading: ['SYNCING', ''],
    live: ['LIVE FEED', ''],
    demo: ['DEMO FEED', 'demo'],
    stale: ['STALE LINK', 'stale'],
  }
  const [label, cls] = statusMap[status] || statusMap.loading
  const progress = Math.max(0, Math.min(100, (1 - nextRefresh / 600) * 100))
  const dateLabel = fmtDate(clock.dateKey, { weekday: 'short', day: '2-digit', month: 'short' })

  return (
    <header className="topbar shell">
      <div className="brand">
        <StationMark />
        <div>
          <div className="brand-name">HADERA<span> / </span>ATMOS</div>
          <div className="brand-sub">Coastal meteorological command</div>
        </div>
      </div>

      <div className="topbar-meta">
        <div className="meta-block">
          <span className="meta-label">Station</span>
          <span className="meta-value">HADERA, IL <span className="he">חדרה</span></span>
        </div>
        <div className="meta-block">
          <span className="meta-label">Coordinates</span>
          <span className="meta-value">32.4340° N / 34.9197° E</span>
        </div>
        <div className="meta-block">
          <span className="meta-label">Basin</span>
          <span className="meta-value">MEDITERRANEAN · SHARON</span>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="clock-block" aria-label="Current local time in Hadera">
          <div className="clock-time">
            {pad(clock.hh)}:{pad(clock.mm)}<span className="sec">:{pad(clock.ss)}</span>
          </div>
          <div className="clock-date">{dateLabel.toUpperCase()} · ASIA/JERUSALEM</div>
        </div>
        <span className={`status-chip ${cls}`}>
          <span className="live-dot" style={{ color: cls === 'demo' ? 'var(--amber)' : cls === 'stale' ? 'var(--coral)' : 'var(--cyan)' }}>
            <span className="live-dot-core" style={{ background: 'currentColor' }} />
            {status === 'live' && <span className="live-dot-ring" style={{ borderColor: 'currentColor' }} />}
          </span>
          {label}
        </span>
        <button
          type="button"
          className={`icon-btn ${refreshing ? 'refreshing' : ''}`}
          onClick={refresh}
          aria-label="Refresh telemetry"
          title={`Refresh telemetry · next sync in ${Math.max(0, nextRefresh)}s`}
        >
          <span className="ring" style={{ '--p': progress }} />
          <RefreshCw size={15} strokeWidth={1.7} />
        </button>
        <button
          type="button"
          className={`icon-btn ${soundOn ? 'on' : ''}`}
          onClick={toggleSound}
          aria-label={soundOn ? 'Mute ambient coast audio' : 'Enable ambient coast audio'}
          title="Ambient coast audio — generated live in your browser"
        >
          {soundOn ? <Volume2 size={15} strokeWidth={1.7} /> : <VolumeX size={15} strokeWidth={1.7} />}
        </button>
      </div>
      {error && status === 'stale' && (
        <span className="sr-only" role="status"><AlertTriangle size={10} /> {error}</span>
      )}
    </header>
  )
}
