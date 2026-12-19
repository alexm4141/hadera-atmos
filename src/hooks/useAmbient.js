import { useEffect, useRef } from 'react'

const TUNING = {
  live: { freq: 560, gain: 0.042, q: 0.6 },
  storm: { freq: 1900, gain: 0.085, q: 0.4 },
  sharav: { freq: 430, gain: 0.052, q: 0.7 },
  night: { freq: 320, gain: 0.036, q: 0.8 },
  sunset: { freq: 620, gain: 0.04, q: 0.6 },
  wind: { freq: 1050, gain: 0.075, q: 0.5 },
}

/**
 * Browser-generated coastal ambience. Filtered pink noise + a slow swell LFO.
 * Nothing is downloaded and no autoplay is attempted — audio starts on a click.
 */
export function useAmbient(enabled, mode) {
  const ctxRef = useRef(null)
  const gainRef = useRef(null)
  const filterRef = useRef(null)

  useEffect(() => {
    if (!enabled) {
      if (ctxRef.current) {
        try { ctxRef.current.close() } catch { /* noop */ }
      }
      ctxRef.current = null
      gainRef.current = null
      filterRef.current = null
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    let ctx
    try {
      ctx = new AC()
      const length = ctx.sampleRate * 4
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let last = 0
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1
        last = (last + 0.018 * white) / 1.018
        data[i] = last * 3.2
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 560
      filter.Q.value = 0.6
      const gain = ctx.createGain()
      gain.gain.value = 0.0001
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.07
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 0.012
      lfo.connect(lfoGain)
      lfoGain.connect(gain.gain)
      src.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      src.start()
      lfo.start()
      gain.gain.setTargetAtTime(0.04, ctx.currentTime, 1.4)
      ctxRef.current = ctx
      gainRef.current = gain
      filterRef.current = filter
      if (ctx.state === 'suspended') ctx.resume()
    } catch {
      ctxRef.current = null
      return
    }
    return () => {
      try { ctx?.close() } catch { /* noop */ }
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    const ctx = ctxRef.current
    const gain = gainRef.current
    const filter = filterRef.current
    if (!ctx || !gain || !filter) return
    const t = TUNING[mode] || TUNING.live
    gain.gain.setTargetAtTime(t.gain, ctx.currentTime, 0.8)
    filter.frequency.setTargetAtTime(t.freq, ctx.currentTime, 0.8)
    filter.Q.setTargetAtTime(t.q, ctx.currentTime, 0.8)
  }, [mode, enabled])
}
