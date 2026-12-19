import { useEffect, useMemo, useRef } from 'react'
import { buildScene } from '../lib/atmosphere'

// ---------------------------------------------------------------------------
// SkyCanvas — a hand-rolled atmospheric renderer.
// Layers: sky gradient · stars · sun/moon · clouds · coast silhouette · sea
//         reflections · sea spray · rain-on-glass · dust · lightning · fog
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

function makeRandom(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function makeCloudSprite(color, seed) {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 320
  const x = c.getContext('2d')
  const rand = makeRandom(seed)
  for (let i = 0; i < 22; i++) {
    const cx = 90 + rand() * 460
    const cy = 160 + (rand() - 0.5) * 74
    const r = 34 + rand() * 82
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, rgba(color, 0.5))
    g.addColorStop(0.55, rgba(color, 0.22))
    g.addColorStop(1, rgba(color, 0))
    x.fillStyle = g
    x.beginPath()
    x.arc(cx, cy, r, 0, TAU)
    x.fill()
  }
  // soften the underside
  const shade = x.createLinearGradient(0, 120, 0, 300)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, 'rgba(0,0,0,0.20)')
  x.globalCompositeOperation = 'source-atop'
  x.fillStyle = shade
  x.fillRect(0, 0, 640, 320)
  return c
}

function smoothPalette(current, target, t) {
  if (!current) {
    const out = {}
    for (const k in target) out[k] = [...target[k]]
    return out
  }
  for (const k in target) {
    const a = current[k]
    const b = target[k]
    if (!a) { current[k] = [...b]; continue }
    for (let i = 0; i < 3; i++) a[i] = lerp(a[i], b[i], t)
  }
  return current
}

export default function SkyCanvas({ data, mode, scrubHour, nowMinutes, reducedMotion = false }) {
  const canvasRef = useRef(null)
  const scene = useMemo(
    () => buildScene({ data, mode, scrubHour, nowMinutes }),
    [data, mode, scrubHour, nowMinutes],
  )
  const sceneRef = useRef(scene)
  sceneRef.current = scene
  const reducedRef = useRef(reducedMotion)
  reducedRef.current = reducedMotion

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    let W = 0
    let H = 0
    let dpr = 1
    let raf = 0
    let last = performance.now()
    let elapsed = 0
    let running = true

    const rand = makeRandom(20261110)
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const paletteRef = { current: null }
    const fxRef = { current: null }
    const spriteRef = { key: '', sprites: [] }
    const cloudSeeds = [11, 29, 47]

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.8)
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    // ---- static populations -------------------------------------------------
    const stars = Array.from({ length: 190 }, () => ({
      x: rand(), y: rand() * 0.72, r: 0.4 + rand() * 1.5,
      phase: rand() * TAU, speed: 0.4 + rand() * 1.8, depth: 0.2 + rand() * 0.8,
      big: rand() > 0.9,
    }))
    const spray = Array.from({ length: 46 }, () => ({
      x: rand(), y: 0.5 + rand() * 0.5, size: 0.5 + rand() * 2.2,
      speed: 0.1 + rand() * 0.5, phase: rand() * TAU, alpha: 0.1 + rand() * 0.3,
    }))
    const dust = Array.from({ length: 90 }, () => ({
      x: rand(), y: rand() * 0.9, r: 0.6 + rand() * 2.4,
      speed: 0.2 + rand() * 0.9, phase: rand() * TAU, alpha: 0.08 + rand() * 0.3,
    }))
    const drops = Array.from({ length: 230 }, () => ({
      x: rand(), y: rand(), len: 8 + rand() * 26, speed: 0.5 + rand() * 1.4,
      alpha: 0.15 + rand() * 0.5, width: 0.5 + rand() * 1.2,
    }))
    const glassDrops = Array.from({ length: 26 }, () => ({
      x: rand(), y: rand(), r: 2 + rand() * 7, vy: 0.002 + rand() * 0.012,
      wobble: rand() * TAU, drift: (rand() - 0.5) * 0.02,
    }))
    const ripples = []
    const clouds = Array.from({ length: 8 }, (_, i) => ({
      x: rand() * 1.4 - 0.2,
      y: 0.04 + rand() * 0.36,
      scale: 0.45 + rand() * 0.95,
      depth: 0.4 + rand() * 0.6,
      speed: 0.006 + rand() * 0.016,
      alpha: 0.2 + rand() * 0.45,
      sprite: i % 3,
      drift: rand() * TAU,
    }))
    const lightning = { next: 2 + rand() * 4, flash: 0, bolt: null, boltAge: 9 }
    let shooting = { next: 6 + rand() * 14, active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 }

    // ---- helpers ------------------------------------------------------------
    const buildSprites = (color) => {
      const key = color.map((v) => Math.round(v / 10) * 10).join(',')
      if (key === spriteRef.key) return
      spriteRef.key = key
      spriteRef.sprites = cloudSeeds.map((s) => makeCloudSprite(color, s))
    }

    const drawSky = (p) => {
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.78)
      g.addColorStop(0, rgba(p.zenith))
      g.addColorStop(0.46, rgba(p.mid))
      g.addColorStop(0.8, rgba(p.horizon))
      g.addColorStop(1, rgba(p.haze))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)

      // low atmospheric bloom
      const sun = sceneRef.current.solar
      const sx = (sun.isDay ? sun.x : sun.moonX) * W
      const sy = (sun.isDay ? sun.y : sun.moonY) * H
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.6)
      glow.addColorStop(0, rgba(p.glow, 0.32))
      glow.addColorStop(0.25, rgba(p.horizon, 0.16))
      glow.addColorStop(1, rgba(p.horizon, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H * 0.85)
    }

    const drawStars = (p, fx, t) => {
      if (fx.starAlpha < 0.02) return
      const px = pointer.x * 10
      const py = pointer.y * 6
      for (const s of stars) {
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * s.speed + s.phase))
        const a = fx.starAlpha * tw * (0.35 + s.depth * 0.65)
        const x = s.x * W + px * s.depth
        const y = s.y * H + py * s.depth
        ctx.fillStyle = `rgba(225,240,255,${a})`
        ctx.beginPath()
        ctx.arc(x, y, s.r, 0, TAU)
        ctx.fill()
        if (s.big) {
          ctx.strokeStyle = `rgba(210,235,255,${a * 0.35})`
          ctx.lineWidth = 0.7
          ctx.beginPath()
          ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y)
          ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4)
          ctx.stroke()
        }
      }
      // shooting star
      if (!reducedRef.current && t > shooting.next && fx.starAlpha > 0.5) {
        shooting = {
          next: t + 9 + rand() * 20, active: true,
          x: 0.15 + rand() * 0.65, y: 0.08 + rand() * 0.25,
          vx: 0.16 + rand() * 0.12, vy: 0.055 + rand() * 0.05, life: 0,
        }
      }
      if (shooting.active) {
        shooting.life += 0.016
        shooting.x += shooting.vx * 0.016
        shooting.y += shooting.vy * 0.016
        const a = Math.max(0, 1 - shooting.life / 1.1)
        const x = shooting.x * W
        const y = shooting.y * H
        const g = ctx.createLinearGradient(x, y, x - 120, y - 44)
        g.addColorStop(0, `rgba(230,245,255,${a * 0.9})`)
        g.addColorStop(1, 'rgba(230,245,255,0)')
        ctx.strokeStyle = g
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - 120, y - 44)
        ctx.stroke()
        if (a <= 0) shooting.active = false
      }
    }

    const drawSun = (p, fx, t) => {
      const s = sceneRef.current.solar
      const glowStrength = s.isDay ? fx.sunGlow : 0.55
      if (!s.isDay) return drawMoon(p, fx, t)
      const x = s.x * W + pointer.x * 12
      const y = s.y * H + pointer.y * 8
      const r = Math.max(26, Math.min(W, H) * 0.036)
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 9)
      halo.addColorStop(0, rgba(p.sun, 0.55 * glowStrength))
      halo.addColorStop(0.12, rgba(p.glow, 0.35 * glowStrength))
      halo.addColorStop(0.45, rgba(p.glow, 0.09 * glowStrength))
      halo.addColorStop(1, rgba(p.glow, 0))
      ctx.fillStyle = halo
      ctx.fillRect(x - r * 9, y - r * 9, r * 18, r * 18)

      // long Mediterranean sun rays near the horizon
      if (s.elevation < 0.4 && fx.sunGlow > 0.2) {
        const beam = ctx.createRadialGradient(x, y, r, x, y, H * 0.95)
        beam.addColorStop(0, rgba(p.glow, 0.16 * fx.sunGlow))
        beam.addColorStop(0.5, rgba(p.glow, 0.045 * fx.sunGlow))
        beam.addColorStop(1, rgba(p.glow, 0))
        ctx.fillStyle = beam
        ctx.beginPath()
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * 0.92 + (i / 8) * Math.PI * 0.84 + Math.sin(t * 0.05 + i) * 0.015
          const spread = 0.012 + (i % 3) * 0.006
          ctx.moveTo(x, y)
          ctx.lineTo(x + Math.cos(a - spread) * H, y + Math.sin(a - spread) * H)
          ctx.lineTo(x + Math.cos(a + spread) * H, y + Math.sin(a + spread) * H)
          ctx.closePath()
        }
        ctx.fill()
      }

      if (fx.sunVisible) {
        const core = ctx.createRadialGradient(x, y, 0, x, y, r)
        core.addColorStop(0, 'rgba(255,255,250,0.98)')
        core.addColorStop(0.55, rgba(p.sun, 0.95))
        core.addColorStop(1, rgba(p.glow, 0.1))
        ctx.fillStyle = core
        ctx.beginPath()
        ctx.arc(x, y, r, 0, TAU)
        ctx.fill()
        ctx.shadowColor = rgba(p.glow, 0.8)
        ctx.shadowBlur = 40
        ctx.beginPath()
        ctx.arc(x, y, r * 0.62, 0, TAU)
        ctx.fill()
        ctx.shadowBlur = 0
      }
      ctx.restore()
    }

    const drawMoon = (p, fx, t) => {
      const s = sceneRef.current.solar
      const x = s.moonX * W + pointer.x * 10
      const y = s.moonY * H + pointer.y * 6
      const r = Math.max(18, Math.min(W, H) * 0.022)
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 8)
      halo.addColorStop(0, `rgba(205,225,255,${0.32 * fx.moonAlpha})`)
      halo.addColorStop(0.3, `rgba(150,185,235,${0.1 * fx.moonAlpha})`)
      halo.addColorStop(1, 'rgba(150,185,235,0)')
      ctx.fillStyle = halo
      ctx.fillRect(x - r * 8, y - r * 8, r * 16, r * 16)

      ctx.globalAlpha = fx.moonAlpha
      const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r)
      body.addColorStop(0, '#f4f8ff')
      body.addColorStop(0.7, '#d8e6fa')
      body.addColorStop(1, '#a9bfda')
      ctx.fillStyle = body
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.fill()

      // craters
      ctx.fillStyle = 'rgba(120,145,175,0.18)'
      const craters = [[-0.3, -0.15, 0.18], [0.18, 0.22, 0.14], [0.32, -0.3, 0.1], [-0.12, 0.38, 0.09]]
      for (const [cx, cy, cr] of craters) {
        ctx.beginPath()
        ctx.arc(x + cx * r, y + cy * r, cr * r, 0, TAU)
        ctx.fill()
      }
      // crescent shadow based on moon phase
      const phase = sceneRef.current.moon?.fraction ?? 0.5
      const shadow = ctx.createRadialGradient(x + r * (0.7 - phase * 1.4), y - r * 0.15, r * 0.2, x + r * 0.2, y, r * 1.2)
      shadow.addColorStop(0, 'rgba(6,12,24,0.55)')
      shadow.addColorStop(1, 'rgba(6,12,24,0)')
      ctx.fillStyle = shadow
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.fill()
      ctx.restore()
    }

    const drawClouds = (p, fx, t) => {
      buildSprites(p.cloud)
      const sprites = spriteRef.sprites
      if (!sprites.length) return
      const wind = fx.wind
      ctx.save()
      ctx.globalCompositeOperation = 'source-over'
      for (const c of clouds) {
        const speed = c.speed * (0.25 + wind * 2.8)
        c.x += speed * 0.016
        if (c.x > 1.35) c.x = -0.35
        const w = W * c.scale * 0.55
        const h = w * 0.5
        const x = c.x * W + pointer.x * 22 * c.depth - w * 0.5
        const y = c.y * H + pointer.y * 12 * c.depth
        const alpha = c.alpha * (0.28 + fx.cloudiness * 1.35) * (sceneRef.current.mode === 'storm' ? 1.2 : 1)
        ctx.globalAlpha = clamp(alpha, 0, 0.72)
        ctx.drawImage(sprites[c.sprite], x, y, w, h)
      }
      ctx.restore()
    }

    const drawCoast = (p, fx, t) => {
      const horizon = H * 0.7
      // distant haze line
      const hz = ctx.createLinearGradient(0, horizon - 40, 0, horizon + 16)
      hz.addColorStop(0, rgba(p.horizon, 0))
      hz.addColorStop(0.7, rgba(p.haze, 0.28))
      hz.addColorStop(1, rgba(p.horizon, 0.1))
      ctx.fillStyle = hz
      ctx.fillRect(0, horizon - 40, W, 56)

      // Hadera coastline silhouette — low city, breakwater and Orot Rabin stacks
      const dark = rgba(p.zenith, 0.5)
      ctx.fillStyle = dark
      ctx.beginPath()
      ctx.moveTo(0, horizon)
      const base = horizon
      const buildings = [
        [0.0, 4], [0.03, 7], [0.06, 4], [0.1, 6], [0.14, 3], [0.19, 5],
        [0.24, 3], [0.3, 4.5], [0.38, 2.5], [0.46, 4], [0.54, 2.5], [0.62, 3],
        [0.7, 4.5], [0.73, 3], [0.76, 6], [0.8, 3.5], [0.86, 5], [0.92, 3], [0.97, 4.5],
      ]
      for (const [bx, bh] of buildings) {
        const bw = W * 0.016
        ctx.rect(bx * W, base - bh, bw, bh)
      }
      // power station stacks
      const stackX = W * 0.815
      ctx.fillRect(stackX, base - 48, 3.5, 48)
      ctx.fillRect(stackX + 13, base - 38, 3.5, 38)
      ctx.fillRect(stackX - 12, base - 7, 42, 7)
      ctx.fill()

      // coastal haze washing over the silhouette so it recedes
      const coastHaze = ctx.createLinearGradient(0, base - 54, 0, base + 1)
      coastHaze.addColorStop(0, rgba(p.haze, 0))
      coastHaze.addColorStop(0.65, rgba(p.haze, 0.16))
      coastHaze.addColorStop(1, rgba(p.haze, 0.34))
      ctx.fillStyle = coastHaze
      ctx.fillRect(0, base - 54, W, 55)

      // aviation beacons
      const blink = Math.sin(t * 1.6) > 0.55 ? 1 : 0.18
      ctx.fillStyle = `rgba(255,80,90,${0.55 * blink})`
      ctx.beginPath(); ctx.arc(stackX + 1.7, base - 50, 1.5, 0, TAU); ctx.fill()
      ctx.beginPath(); ctx.arc(stackX + 14.7, base - 40, 1.3, 0, TAU); ctx.fill()

      // shore lights at night
      if (fx.starAlpha > 0.15) {
        for (let i = 0; i < 34; i++) {
          const lx = ((i * 0.031 + 0.012) % 1) * W
          const ly = base - 1 - (i % 4) * 2.2
          const a = (0.25 + 0.75 * Math.abs(Math.sin(t * 0.8 + i))) * fx.starAlpha * 0.8
          ctx.fillStyle = `rgba(255,196,120,${a})`
          ctx.fillRect(lx, ly, 1.4, 1.1)
        }
      }
    }

    const drawSea = (p, fx, t) => {
      const horizon = H * 0.7
      const seaH = H - horizon
      const g = ctx.createLinearGradient(0, horizon, 0, H)
      g.addColorStop(0, rgba(p.sea, 0.92))
      g.addColorStop(0.35, rgba(p.sea, 1))
      g.addColorStop(1, rgba(p.zenith, 1))
      ctx.fillStyle = g
      ctx.fillRect(0, horizon, W, seaH)

      const s = sceneRef.current.solar
      const isDay = s.isDay
      const cx = (isDay ? s.x : s.moonX) * W
      const reflectionColor = isDay ? p.glow : [190, 215, 255]
      const strength = isDay ? fx.sunGlow * (0.35 + s.elevation * 0.5) : fx.moonAlpha * 0.5

      // broad reflection column
      const refl = ctx.createLinearGradient(cx, horizon, cx, H)
      refl.addColorStop(0, rgba(reflectionColor, 0.38 * strength))
      refl.addColorStop(0.35, rgba(reflectionColor, 0.12 * strength))
      refl.addColorStop(1, rgba(reflectionColor, 0))
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.fillStyle = refl
      ctx.beginPath()
      ctx.moveTo(cx - W * 0.02, horizon)
      ctx.lineTo(cx + W * 0.02, horizon)
      ctx.lineTo(cx + W * 0.2, H)
      ctx.lineTo(cx - W * 0.2, H)
      ctx.closePath()
      ctx.fill()

      // shimmering wave strokes
      const waves = 46
      for (let i = 0; i < waves; i++) {
        const pY = i / waves
        const y = horizon + Math.pow(pY, 1.7) * seaH * 0.95
        const amp = (1 + pY * 10) * fx.sea
        const alpha = (0.03 + pY * 0.09) * (0.45 + strength * 1.6)
        const xoff = Math.sin(t * 0.7 + i * 0.6) * amp * 6
        const w = W * (0.14 + pY * 0.5)
        const grad = ctx.createLinearGradient(cx - w, y, cx + w, y)
        grad.addColorStop(0, rgba(p.horizon, 0))
        grad.addColorStop(0.5, rgba(reflectionColor, alpha))
        grad.addColorStop(1, rgba(p.horizon, 0))
        ctx.fillStyle = grad
        ctx.fillRect(cx - w + xoff, y, w * 2, Math.max(0.7, pY * 1.4))
      }
      ctx.restore()

      // sea spray trails driven by the breeze
      const dir = sceneRef.current.wind >= 0 ? 1 : 1
      for (const d of spray) {
        d.x += (0.0009 + fx.wind * 0.006) * d.speed * dir
        d.y += Math.sin(t * 0.4 + d.phase) * 0.00012
        if (d.x > 1.05) { d.x = -0.05; d.y = 0.48 + rand() * 0.5 }
        const a = d.alpha * (0.4 + fx.wind * 0.9) * (0.4 + fx.sea * 0.6)
        const x = d.x * W
        const y = d.y * H
        ctx.strokeStyle = `rgba(200,235,250,${a})`
        ctx.lineWidth = d.size * 0.6
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - (10 + d.size * 10) * (0.4 + fx.wind), y + 1.5)
        ctx.stroke()
      }
    }

    const drawDust = (p, fx, t) => {
      if (fx.dust < 0.02) return
      const haze = ctx.createLinearGradient(0, H * 0.2, 0, H * 0.8)
      haze.addColorStop(0, rgba(p.haze, 0.02 * fx.dust))
      haze.addColorStop(0.6, rgba(p.haze, 0.18 * fx.dust))
      haze.addColorStop(1, rgba(p.haze, 0.05 * fx.dust))
      ctx.fillStyle = haze
      ctx.fillRect(0, 0, W, H)
      for (const d of dust) {
        d.x += (0.002 + fx.wind * 0.012) * d.speed
        d.y += Math.sin(t * 0.5 + d.phase) * 0.00025
        if (d.x > 1.05) { d.x = -0.05; d.y = rand() }
        const a = d.alpha * fx.dust * 0.7
        ctx.fillStyle = `rgba(255,214,150,${a})`
        ctx.beginPath()
        ctx.arc(d.x * W, d.y * H, d.r, 0, TAU)
        ctx.fill()
      }
    }

    const drawFog = (p, fx, t) => {
      if (fx.fog < 0.02) return
      buildSprites(p.cloud)
      for (let i = 0; i < 4; i++) {
        const w = W * 0.9
        const h = H * 0.22
        const x = ((i * 0.28 + t * 0.004) % 1.3) * W - w * 0.5
        const y = H * 0.52 + i * H * 0.045
        ctx.globalAlpha = 0.16 * fx.fog
        ctx.drawImage(spriteRef.sprites[i % 3], x, y, w, h)
      }
      ctx.globalAlpha = 1
    }

    const spawnRipple = (x, y) => {
      if (ripples.length > 40) return
      ripples.push({ x, y, r: 1, max: 12 + rand() * 26, alpha: 0.35 + rand() * 0.3, life: 0 })
    }

    const drawRain = (p, fx, t, dt) => {
      if (fx.rain < 0.03) return
      const count = Math.floor(drops.length * fx.rain)
      const slant = 0.16 + fx.wind * 0.35
      ctx.save()
      ctx.strokeStyle = 'rgba(190,225,245,0.45)'
      for (let i = 0; i < count; i++) {
        const d = drops[i]
        d.y += d.speed * (0.55 + fx.rain) * dt * 1.35
        d.x += slant * d.speed * dt * 0.35
        if (d.y > 1.05) {
          if (fx.rain > 0.35 && rand() > 0.55) spawnRipple(d.x * W, (0.75 + rand() * 0.24) * H)
          d.y = -0.1
          d.x = rand()
        }
        if (d.x > 1.1) d.x = -0.05
        ctx.globalAlpha = d.alpha * (0.4 + fx.rain * 0.8)
        ctx.lineWidth = d.width
        ctx.beginPath()
        ctx.moveTo(d.x * W, d.y * H)
        ctx.lineTo((d.x - slant * 0.012) * W, d.y * H + d.len)
        ctx.stroke()
      }
      ctx.restore()

      // droplets on the glass
      if (fx.rain > 0.2) {
        ctx.save()
        for (const g of glassDrops) {
          g.wobble += 0.01
          g.y += g.vy * (0.4 + fx.rain)
          if (g.y > 1.02) { g.y = -0.02; g.x = rand() }
          const x = (g.x + Math.sin(g.wobble) * 0.004) * W
          const y = g.y * H
          const grad = ctx.createRadialGradient(x - g.r * 0.3, y - g.r * 0.35, 0, x, y, g.r)
          grad.addColorStop(0, `rgba(255,255,255,${0.28 * fx.rain})`)
          grad.addColorStop(0.4, `rgba(180,215,235,${0.09 * fx.rain})`)
          grad.addColorStop(1, `rgba(20,40,60,${0.18 * fx.rain})`)
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.ellipse(x, y, g.r * 0.8, g.r, 0, 0, TAU)
          ctx.fill()
          ctx.strokeStyle = `rgba(220,245,255,${0.18 * fx.rain})`
          ctx.lineWidth = 0.6
          ctx.stroke()
        }
        ctx.restore()
      }

      // ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        r.life += 0.016
        r.r += (r.max - r.r) * 0.06
        r.alpha *= 0.965
        ctx.strokeStyle = `rgba(190,230,250,${r.alpha * 0.5})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.arc(r.x, r.y, r.r, 0, TAU)
        ctx.stroke()
        if (r.alpha < 0.02) ripples.splice(i, 1)
      }
    }

    const drawLightning = (p, fx, t, dt) => {
      if (!fx.lightning) return
      lightning.next -= dt
      if (lightning.next <= 0) {
        lightning.flash = 1
        lightning.boltAge = 0
        lightning.next = 3.5 + rand() * 8
        const startX = W * (0.18 + rand() * 0.6)
        const pts = [[startX, H * 0.08]]
        let x = startX
        let y = H * 0.08
        const steps = 14 + Math.floor(rand() * 8)
        for (let i = 0; i < steps; i++) {
          x += (rand() - 0.5) * W * 0.055
          y += (H * 0.58) / steps
          pts.push([x, y])
        }
        lightning.bolt = pts
      }
      lightning.flash = Math.max(0, lightning.flash - dt * 2.2)
      lightning.boltAge += dt
      if (lightning.flash > 0.01) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.fillStyle = `rgba(180,210,255,${lightning.flash * 0.16})`
        ctx.fillRect(0, 0, W, H)
        const fg = ctx.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.3, H * 0.7)
        fg.addColorStop(0, `rgba(210,230,255,${lightning.flash * 0.22})`)
        fg.addColorStop(1, 'rgba(210,230,255,0)')
        ctx.fillStyle = fg
        ctx.fillRect(0, 0, W, H)
        ctx.restore()
      }
      if (lightning.bolt && lightning.boltAge < 0.28) {
        const a = 1 - lightning.boltAge / 0.28
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.strokeStyle = `rgba(225,240,255,${a})`
        ctx.lineWidth = 2.2
        ctx.shadowColor = 'rgba(160,200,255,0.9)'
        ctx.shadowBlur = 22
        ctx.beginPath()
        lightning.bolt.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.stroke()
        // branch
        ctx.lineWidth = 1.1
        ctx.globalAlpha = 0.6
        ctx.beginPath()
        const b = lightning.bolt[Math.floor(lightning.bolt.length * 0.55)]
        if (b) {
          ctx.moveTo(b[0], b[1])
          ctx.lineTo(b[0] - W * 0.05, b[1] + H * 0.1)
          ctx.lineTo(b[0] - W * 0.02, b[1] + H * 0.17)
        }
        ctx.stroke()
        ctx.restore()
      }
    }

    const drawFogVignette = (p, fx) => {
      // cinematic bottom + edge vignette, keeps UI legible
      const v = ctx.createRadialGradient(W * 0.5, H * 0.42, Math.min(W, H) * 0.2, W * 0.5, H * 0.5, Math.max(W, H) * 0.82)
      v.addColorStop(0, 'rgba(0,0,0,0)')
      v.addColorStop(0.72, 'rgba(2,5,10,0.12)')
      v.addColorStop(1, 'rgba(2,5,10,0.52)')
      ctx.fillStyle = v
      ctx.fillRect(0, 0, W, H)
      const bottom = ctx.createLinearGradient(0, H * 0.72, 0, H)
      bottom.addColorStop(0, 'rgba(2,4,9,0)')
      bottom.addColorStop(1, 'rgba(2,4,9,0.6)')
      ctx.fillStyle = bottom
      ctx.fillRect(0, H * 0.72, W, H * 0.28)
    }

    const render = (now) => {
      if (!running) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      elapsed += dt
      const t = elapsed

      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.2)
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.2)

      const sc = sceneRef.current
      paletteRef.current = smoothPalette(paletteRef.current, sc.palette, 1 - Math.exp(-dt * 2.4))
      if (!fxRef.current) fxRef.current = { ...sc.effects }
      else {
        const f = fxRef.current
        for (const k in sc.effects) f[k] = lerp(f[k], sc.effects[k], 1 - Math.exp(-dt * 2.2))
      }
      const p = paletteRef.current
      const fx = fxRef.current

      drawSky(p)
      drawStars(p, fx, t)
      drawSun(p, fx, t)
      drawClouds(p, fx, t)
      drawCoast(p, fx, t)
      drawSea(p, fx, t)
      drawFog(p, fx, t)
      drawDust(p, fx, t)
      drawRain(p, fx, t, dt)
      drawLightning(p, fx, t, dt)
      drawFogVignette(p, fx)

      raf = requestAnimationFrame(render)
    }

    const onPointer = (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1
    }
    const onVisibility = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else if (!running) {
        running = true
        last = performance.now()
        raf = requestAnimationFrame(render)
      }
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    raf = requestAnimationFrame(render)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="sky-canvas"
    />
  )
}
