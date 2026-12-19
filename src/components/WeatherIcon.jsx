import { useId } from 'react'

// Hand-drawn animated weather glyphs. No external icon set for the weather
// itself, so each condition can breathe independently.

const cloudPath =
  'M19 43c-5.2 0-9.4-3.9-9.4-8.7 0-4.6 3.8-8.4 8.5-8.7C19.4 19.5 24.6 15 30.8 15c6.7 0 12.1 5.1 12.5 11.7 4.2.3 7.5 3.7 7.5 7.9 0 4.4-3.6 8-8.1 8H19z'

export default function WeatherIcon({ type = 'clear', size = 64, animated = true, dim = false }) {
  const uid = useId().replace(/[:]/g, '')
  const sunId = `sun-${uid}`
  const cloudId = `cloud-${uid}`
  const rainId = `rain-${uid}`
  const stormId = `storm-${uid}`
  const cls = animated ? '' : 'wi-static'
  const opacity = dim ? 0.55 : 1

  const defs = (
    <defs>
      <radialGradient id={sunId} cx="38%" cy="34%" r="72%">
        <stop offset="0%" stopColor="#fff8d6" />
        <stop offset="45%" stopColor="#ffd166" />
        <stop offset="100%" stopColor="#f59e0b" />
      </radialGradient>
      <linearGradient id={cloudId} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0%" stopColor="#f4f8ff" />
        <stop offset="55%" stopColor="#c9d8e8" />
        <stop offset="100%" stopColor="#8fa3b8" />
      </linearGradient>
      <linearGradient id={rainId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#a5f3fc" />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
      </linearGradient>
      <linearGradient id={stormId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fef3c7" />
        <stop offset="55%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#f59e0b" />
      </linearGradient>
      <filter id={`glow-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="2.2" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
  )

  if (type === 'clear') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`wi ${cls}`} style={{ opacity }} aria-hidden="true">
        {defs}
        <g className="wi-spin" style={{ transformOrigin: '32px 32px' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <line
              key={i}
              x1="32" y1="6.5" x2="32" y2="13"
              stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round"
              transform={`rotate(${i * 45} 32 32)`}
              opacity={0.75}
            />
          ))}
        </g>
        <circle cx="32" cy="32" r="12.5" fill={`url(#${sunId})`} filter={`url(#glow-${uid})`} className="wi-pulse" style={{ transformOrigin: '32px 32px' }} />
        <circle cx="28.5" cy="28.5" r="4.5" fill="#fffbe8" opacity="0.55" />
      </svg>
    )
  }

  if (type === 'partly') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`wi ${cls}`} style={{ opacity }} aria-hidden="true">
        {defs}
        <g className="wi-spin-slow" style={{ transformOrigin: '25px 25px' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1="25" y1="6" x2="25" y2="10.5" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${i * 45} 25 25)`} opacity="0.7" />
          ))}
        </g>
        <circle cx="25" cy="25" r="9.5" fill={`url(#${sunId})`} filter={`url(#glow-${uid})`} />
        <g className="wi-drift">
          <path d={cloudPath} transform="translate(7 7) scale(0.98)" fill={`url(#${cloudId})`} opacity="0.97" />
          <path d="M23 41c-4 0-7.2-3-7.2-6.7 0-3.5 2.9-6.4 6.5-6.6C23.3 23 27.3 19.6 32 19.6" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      </svg>
    )
  }

  if (type === 'rain' || type === 'drizzle' || type === 'storm') {
    const heavy = type === 'storm'
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`wi ${cls}`} style={{ opacity }} aria-hidden="true">
        {defs}
        {heavy && (
          <g className="wi-flash" filter={`url(#glow-${uid})`}>
            <path d="M32 31l-8 13h6l-2 10 10-14h-6l4-9z" fill={`url(#${stormId})`} />
          </g>
        )}
        <g className="wi-drift">
          <path d={cloudPath} transform="translate(2 4) scale(0.94)" fill={heavy ? '#5b6b7d' : `url(#${cloudId})`} />
          {heavy && <path d={cloudPath} transform="translate(2 4) scale(0.94)" fill="none" stroke="#94a3b8" strokeWidth="0.7" opacity="0.5" />}
        </g>
        {[0, 1, 2].map((i) => (
          <line
            key={i}
            x1={23 + i * 8} y1="45" x2={21 + i * 8} y2={heavy ? '53' : '50'}
            stroke={`url(#${rainId})`} strokeWidth={heavy ? 2.2 : 1.8} strokeLinecap="round"
            className="wi-drop" style={{ animationDelay: `${i * 0.28}s`, transformOrigin: `${23 + i * 8}px 45px` }}
          />
        ))}
        {type === 'drizzle' && [0, 1, 2].map((i) => (
          <circle key={i} cx={24 + i * 8} cy={52} r="1" fill="#67e8f9" className="wi-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
      </svg>
    )
  }

  if (type === 'fog') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`wi ${cls}`} style={{ opacity }} aria-hidden="true">
        {defs}
        <g className="wi-drift" opacity="0.85">
          <path d={cloudPath} transform="translate(3 0) scale(0.9)" fill={`url(#${cloudId})`} opacity="0.8" />
        </g>
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i} x1={14 + (i % 2) * 5} y1={40 + i * 5} x2={50 - (i % 2) * 7} y2={40 + i * 5}
            stroke="#dbeafe" strokeOpacity={0.55 - i * 0.08} strokeWidth="1.8" strokeLinecap="round"
            className="wi-fog" style={{ animationDelay: `${i * 0.5}s` }}
          />
        ))}
      </svg>
    )
  }

  if (type === 'snow') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`wi ${cls}`} style={{ opacity }} aria-hidden="true">
        {defs}
        <g className="wi-drift"><path d={cloudPath} transform="translate(2 2) scale(0.92)" fill={`url(#${cloudId})`} /></g>
        {[0, 1, 2].map((i) => (
          <g key={i} className="wi-snow" style={{ animationDelay: `${i * 0.5}s`, transformOrigin: `${23 + i * 9}px ${48}px` }}>
            <circle cx={23 + i * 9} cy={49} r="1.6" fill="#e0f2fe" />
            <line x1={23 + i * 9} y1="46.5" x2={23 + i * 9} y2="51.5" stroke="#e0f2fe" strokeWidth="0.7" />
            <line x1={20.8 + i * 9} y1="47.7" x2={25.2 + i * 9} y2="50.3" stroke="#e0f2fe" strokeWidth="0.7" />
            <line x1={25.2 + i * 9} y1="47.7" x2={20.8 + i * 9} y2="50.3" stroke="#e0f2fe" strokeWidth="0.7" />
          </g>
        ))}
      </svg>
    )
  }

  // cloudy / default
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`wi ${cls}`} style={{ opacity }} aria-hidden="true">
      {defs}
      <g className="wi-drift-slow" opacity="0.5">
        <path d={cloudPath} transform="translate(10 0) scale(0.82)" fill={`url(#${cloudId})`} />
      </g>
      <g className="wi-drift">
        <path d={cloudPath} transform="translate(0 5) scale(0.96)" fill={`url(#${cloudId})`} />
        <path d="M22 45c-4.4 0-7.9-3.3-7.9-7.4 0-3.8 3.1-7 7.1-7.3C22.1 25.5 26.6 21.8 32 21.8" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    </svg>
  )
}
