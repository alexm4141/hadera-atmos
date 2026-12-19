import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { useTilt } from '../hooks/useTilt'

export function Card({ children, className = '', bodyClass = '', delay = 0, glowColor }) {
  const tilt = useTilt(4.2)
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={`card-entrance ${className}`}
      initial={reduced ? false : { opacity: 0, y: 26, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <section
        ref={tilt.ref}
        className="glass-card"
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        style={glowColor ? { '--accent-glow': glowColor } : undefined}
      >
        <span className="corner tl" aria-hidden="true" />
        <span className="corner tr" aria-hidden="true" />
        <span className="corner bl" aria-hidden="true" />
        <span className="corner br" aria-hidden="true" />
        <div className="card-glare" aria-hidden="true" />
        <div className={`card-body ${bodyClass}`}>{children}</div>
      </section>
    </motion.div>
  )
}

export function CardHead({ index, title, meta, right }) {
  return (
    <header className="card-head">
      <div className="card-head-left">
        <span className="card-index">{index}</span>
        <div>
          <p className="eyebrow">{title}</p>
          {meta && <p className="card-meta">{meta}</p>}
        </div>
      </div>
      {right}
    </header>
  )
}

export function LiveDot({ label = 'Live', color = 'var(--cyan)', pulse = true }) {
  return (
    <span className="live-dot" style={{ color }}>
      <span className="live-dot-core" style={{ background: color }} />
      {pulse && <span className="live-dot-ring" style={{ borderColor: color }} />}
      <span className="live-dot-label" style={{ color }}>{label}</span>
    </span>
  )
}

export function AnimatedNumber({ value, decimals = 0, className = '', suffix = '' }) {
  const spring = useSpring(value, { stiffness: 70, damping: 16, mass: 0.9 })
  const text = useTransform(spring, (v) => `${Number(v).toFixed(decimals)}${suffix}`)
  useEffect(() => { spring.set(value) }, [value, spring])
  return <motion.span className={className}>{text}</motion.span>
}

export function Chip({ children, tone = 'default', className = '', icon: Icon }) {
  return (
    <span className={`chip chip-${tone} ${className}`}>
      {Icon && <Icon size={11} strokeWidth={1.8} />}
      {children}
    </span>
  )
}

export function Divider({ className = '' }) {
  return <div className={`divider ${className}`} aria-hidden="true" />
}

export function useMeasure() {
  const ref = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect
      if (box) setSize({ width: box.width, height: box.height })
    })
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, size]
}

export function SpringBar({ value, max = 100, color = 'var(--cyan)', height = 4, className = '' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`spring-bar ${className}`} style={{ height }}>
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: 'spring', stiffness: 80, damping: 18 }}
        style={{ background: color, boxShadow: `0 0 12px ${color}` }}
      />
    </div>
  )
}
