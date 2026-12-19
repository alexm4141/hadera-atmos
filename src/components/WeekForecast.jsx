import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, ChevronDown, Droplets, Sunrise, Sunset, Wind } from 'lucide-react'
import { Card, CardHead, Chip } from './ui'
import WeatherIcon from './WeatherIcon'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function WeekForecast({ data }) {
  const [open, setOpen] = useState(null)
  const daily = data.daily
  const gMin = Math.min(...daily.map((d) => d.min))
  const gMax = Math.max(...daily.map((d) => d.max))
  const span = Math.max(1, gMax - gMin)

  return (
    <Card className="week-card" delay={0.26} glowColor="rgba(125,211,252,0.12)">
      <CardHead
        index="06"
        title="7-Day Coastal Forecast"
        meta="HIGH-RESOLUTION MODEL · SHARON COAST · TAP TO EXPAND"
        right={<Chip tone="cyan" icon={CalendarDays}>7 day outlook</Chip>}
      />

      <div className="week-grid">
        {daily.map((d, i) => {
          const left = ((d.min - gMin) / span) * 100
          const width = Math.max(7, ((d.max - d.min) / span) * 100)
          const isOpen = open === i
          return (
            <motion.button
              key={d.date}
              type="button"
              layout
              className={`day-card ${d.isToday ? 'today' : ''} ${isOpen ? 'expanded' : ''}`}
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              aria-label={`${d.dayLong} forecast: ${d.meta.label}, high ${Math.round(d.max)}, low ${Math.round(d.min)}. Expand for details.`}
              whileTap={{ scale: 0.985 }}
              transition={{ layout: { type: 'spring', stiffness: 260, damping: 28 } }}
            >
              <div className="day-top">
                <div>
                  <div className={`day-name ${d.isToday ? 'today' : ''}`}>{d.isToday ? 'Today' : d.day}</div>
                  <div className="day-date">{d.dateLabel.toUpperCase()}</div>
                </div>
                <ChevronDown size={11} className="day-expand-hint" />
              </div>

              <div className="day-icon">
                <WeatherIcon type={d.meta.icon} size={54} />
              </div>
              <div className="day-cond">{d.meta.short}</div>

              <div className="day-temps">
                <b>{Math.round(d.max)}°</b>
                <span>{Math.round(d.min)}°</span>
              </div>
              <div className="range-track">
                <div className="range-fill" style={{ left: `${left}%`, width: `${width}%` }} />
              </div>

              <div className="day-badges">
                {d.precipSum > 0.05 ? (
                  <span className="rain-badge"><Droplets size={7} />{d.precipSum.toFixed(1)} mm</span>
                ) : (
                  <span className="uv-badge">UV {d.uvMax.toFixed(1)}</span>
                )}
                <span className="uv-badge"><Wind size={7} style={{ verticalAlign: '-1px' }} /> {Math.round(d.windMax)}</span>
              </div>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="details"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="day-details"
                  >
                    <div className="day-details-inner">
                      <div className="day-detail-row"><span><Sunrise size={7} style={{ verticalAlign: '-1px' }} /> Sunrise</span><b>{d.sunriseLabel}</b></div>
                      <div className="day-detail-row"><span><Sunset size={7} style={{ verticalAlign: '-1px' }} /> Sunset</span><b>{d.sunsetLabel}</b></div>
                      <div className="day-detail-row"><span>Rain total</span><b>{d.precipSum.toFixed(1)} mm</b></div>
                      <div className="day-detail-row"><span>UV peak</span><b>{d.uvMax.toFixed(1)}</b></div>
                      <div className="day-detail-row"><span>Wind peak</span><b>{d.windMax.toFixed(1)} km/h</b></div>
                      <div className="day-detail-row"><span>Model</span><b>{d.meta.label}</b></div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          )
        })}
      </div>
    </Card>
  )
}
