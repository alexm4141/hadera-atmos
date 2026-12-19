import { useCallback, useRef } from 'react'

/**
 * Pointer-driven 3D tilt + glare. Writes CSS custom properties directly so
 * pointer movement never triggers a React re-render.
 */
export function useTilt(strength = 4.5) {
  const ref = useRef(null)
  const frame = useRef(0)

  const onPointerMove = useCallback((e) => {
    if (e.pointerType === 'touch') return
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${(0.5 - py) * strength}deg`)
      el.style.setProperty('--ry', `${(px - 0.5) * strength}deg`)
      el.style.setProperty('--mx', `${px * 100}%`)
      el.style.setProperty('--my', `${py * 100}%`)
      el.style.setProperty('--glare', '1')
    })
  }, [strength])

  const onPointerLeave = useCallback(() => {
    const el = ref.current
    if (!el) return
    cancelAnimationFrame(frame.current)
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--glare', '0')
  }, [])

  return { ref, onPointerMove, onPointerLeave }
}
