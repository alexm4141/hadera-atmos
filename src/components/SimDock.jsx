import { CloudLightning, MoonStar, Radio, Sparkles, Sun, Sunset, Wind } from 'lucide-react'
import { MODES } from '../lib/atmosphere'

const ICONS = {
  Radio, CloudLightning, Sun, MoonStar, Sunset, Wind,
}

export default function SimDock({ mode, onChange }) {
  return (
    <nav className="sim-dock" aria-label="Atmosphere simulation controls">
      <div className="sim-dock-label">
        <b>Atmosphere sim</b>
        <span>{MODES[mode]?.hint || 'Select a coastal scenario'}</span>
      </div>
      {Object.values(MODES).map((m) => {
        const Icon = ICONS[m.icon] || Sparkles
        const active = mode === m.id
        return (
          <button
            key={m.id}
            type="button"
            className={`sim-btn ${m.id === 'live' ? 'live' : ''} ${active ? 'active' : ''}`}
            style={{ '--sim-accent': m.accent }}
            onClick={() => onChange(m.id)}
            aria-pressed={active}
            title={m.hint}
          >
            {m.id === 'live' ? <span className="sim-live-dot" /> : <Icon size={13} strokeWidth={1.8} />}
            {m.label}
          </button>
        )
      })}
    </nav>
  )
}
