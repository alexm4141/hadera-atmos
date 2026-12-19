import { useEffect, useState } from 'react'
import { localNow } from '../lib/weather'

export function useClock() {
  const [now, setNow] = useState(() => localNow())
  useEffect(() => {
    const id = setInterval(() => setNow(localNow()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])
  return reduced
}
