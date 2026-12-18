import { useEffect, useRef } from 'react'
import type { CriticalVelocityAnimationType } from '../../utils/criticalVelocityAnimation'

type RegimeId = CriticalVelocityAnimationType

type BedMode = 'stationary' | 'sliding' | 'none'

type RegimeSpec = {
  bed: number
  bedMode: BedMode
  bedCreep: number
  axialTop: number
  axialBed: number
  settling: number
  turbulence: number
  gradient: number
  hopHeight: number
  hopDur: [number, number]
  upperClear: number
  suspended: [number, number]
  saltation: [number, number]
  bedGrains: [number, number]
  streaks: [number, number]
  fluidTop: [string, string]
  fluidBottom: [string, string]
  bedColor: string
  grain: string
}

/**
 * 水平管纵剖面示意。轴向速度单位是「管长 / 秒」，自上而下递减。
 * fast 的 axialTop 必须大于 medium，避免再出现「快速更慢」。
 */
const REGIMES: Record<RegimeId, RegimeSpec> = {
  'settle-30': {
    bed: 0.3,
    bedMode: 'stationary',
    bedCreep: 0,
    axialTop: 0.5,
    axialBed: 0.04,
    settling: 0.2,
    turbulence: 0.035,
    gradient: 0.92,
    hopHeight: 0.055,
    hopDur: [0.85, 1.35],
    upperClear: 0.75,
    suspended: [16, 52],
    saltation: [12, 40],
    bedGrains: [42, 150],
    streaks: [5, 14],
    fluidTop: ['#d5e6f3', '#1e3a4c'],
    fluidBottom: ['#c6a36a', '#8a6a3e'],
    bedColor: '#7a4a22',
    grain: '#4e3118',
  },
  'settle-20': {
    bed: 0.18,
    bedMode: 'sliding',
    bedCreep: 0.07,
    axialTop: 0.58,
    axialBed: 0.12,
    settling: 0.12,
    turbulence: 0.05,
    gradient: 0.78,
    hopHeight: 0.1,
    hopDur: [0.55, 0.9],
    upperClear: 0.42,
    suspended: [24, 78],
    saltation: [14, 44],
    bedGrains: [30, 110],
    streaks: [6, 16],
    fluidTop: ['#ead7b4', '#3d3424'],
    fluidBottom: ['#c49255', '#7a5a30'],
    bedColor: '#8a5528',
    grain: '#5c3a1c',
  },
  'settle-10-flow': {
    bed: 0.08,
    bedMode: 'sliding',
    bedCreep: 0.14,
    axialTop: 0.72,
    axialBed: 0.24,
    settling: 0.055,
    turbulence: 0.06,
    gradient: 0.62,
    hopHeight: 0.055,
    hopDur: [0.45, 0.75],
    upperClear: 0.18,
    suspended: [30, 100],
    saltation: [8, 22],
    bedGrains: [16, 52],
    streaks: [6, 16],
    fluidTop: ['#efe0c2', '#3f3828'],
    fluidBottom: ['#c9a15c', '#7d6234'],
    bedColor: '#946632',
    grain: '#6a4522',
  },
  'still-flow': {
    bed: 0,
    bedMode: 'none',
    bedCreep: 0,
    axialTop: 0.4,
    axialBed: 0.32,
    settling: 0.04,
    turbulence: 0.11,
    gradient: 0.55,
    hopHeight: 0,
    hopDur: [1, 1],
    upperClear: 0.08,
    suspended: [36, 150],
    saltation: [0, 0],
    bedGrains: [0, 0],
    streaks: [6, 16],
    fluidTop: ['#dbeafe', '#1e3a5f'],
    fluidBottom: ['#60a5fa', '#1d4ed8'],
    bedColor: '#1d4ed8',
    grain: '#1e3a8a',
  },
  'medium-flow': {
    bed: 0,
    bedMode: 'none',
    bedCreep: 0,
    axialTop: 0.82,
    axialBed: 0.66,
    settling: 0.016,
    turbulence: 0.045,
    gradient: 0.28,
    hopHeight: 0,
    hopDur: [1, 1],
    upperClear: 0,
    suspended: [38, 160],
    saltation: [0, 0],
    bedGrains: [0, 0],
    streaks: [7, 18],
    fluidTop: ['#dcfce7', '#14532d'],
    fluidBottom: ['#4ade80', '#166534'],
    bedColor: '#16a34a',
    grain: '#14532d',
  },
  'fast-flow': {
    bed: 0,
    bedMode: 'none',
    bedCreep: 0,
    axialTop: 1.45,
    axialBed: 1.22,
    settling: 0.004,
    turbulence: 0.03,
    gradient: 0.08,
    hopHeight: 0,
    hopDur: [1, 1],
    upperClear: 0,
    suspended: [44, 180],
    saltation: [0, 0],
    bedGrains: [0, 0],
    streaks: [8, 20],
    fluidTop: ['#bbf7d0', '#052e16'],
    fluidBottom: ['#22c55e', '#15803d'],
    bedColor: '#15803d',
    grain: '#14532d',
  },
}

type Particle = {
  x: number
  y: number
  r: number
  phase: number
  hop: number
  hopDur: number
  jitter: number
  kind: 'suspended' | 'saltation' | 'bed'
}

function hash(i: number, salt: number): number {
  const x = Math.sin((i + 1) * (salt + 12.9898)) * 43758.5453
  return x - Math.floor(x)
}

function asRegime(value: string): RegimeId {
  if (value in REGIMES) return value as RegimeId
  return 'fast-flow'
}

function sampleFlowY(u: number, gradient: number, bedTop: number): number {
  const exp = Math.max(0.28, 1 - gradient * 0.72)
  const biased = Math.pow(Math.min(1, Math.max(0, u)), exp)
  const margin = 0.04
  const span = Math.max(0.05, bedTop - margin * 2)
  return margin + biased * span
}

function axialAt(y: number, spec: RegimeSpec): number {
  const bedTop = 1 - spec.bed
  const yn = bedTop <= 0.001 ? 0 : Math.min(1, Math.max(0, y / bedTop))
  return spec.axialTop + (spec.axialBed - spec.axialTop) * yn * yn
}

function makeParticles(spec: RegimeSpec, full: boolean): Particle[] {
  const pick = (pair: [number, number]) => (full ? pair[1] : pair[0])
  const out: Particle[] = []
  const bedTop = 1 - spec.bed
  const push = (count: number, kind: Particle['kind'], salt: number) => {
    for (let i = 0; i < count; i++) {
      const u = hash(i, salt)
      const y =
        kind === 'bed'
          ? bedTop + Math.pow(hash(i, salt + 3), 0.62) * Math.max(0.02, spec.bed)
          : kind === 'saltation'
            ? bedTop - 0.03 - hash(i, salt + 4) * spec.hopHeight
            : sampleFlowY(u, spec.gradient, bedTop)
      out.push({
        x: hash(i, salt + 1),
        y,
        r: 1.6 + hash(i, salt + 2) * (full ? 2.4 : 1.5),
        phase: hash(i, salt + 5) * Math.PI * 2,
        hop: hash(i, salt + 6),
        hopDur: spec.hopDur[0] + hash(i, salt + 7) * (spec.hopDur[1] - spec.hopDur[0]),
        jitter: 0.85 + hash(i, salt + 8) * 0.3,
        kind,
      })
    }
  }
  push(pick(spec.suspended), 'suspended', 11)
  push(pick(spec.saltation), 'saltation', 29)
  push(pick(spec.bedGrains), 'bed', 47)
  return out
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

export function PipeRegimeAnimation({
  animationType,
  size,
  darkMode,
  label,
  labelClassName,
}: {
  animationType: string
  size: 'small' | 'full'
  darkMode: boolean
  label?: string
  labelClassName?: string
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const visibleRef = useRef(true)
  const particlesRef = useRef<Particle[]>([])
  const streaksRef = useRef<{ x: number; y: number; len: number; phase: number }[]>([])
  const regimeRef = useRef<RegimeId>(asRegime(animationType))

  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting
      },
      { threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const regime = asRegime(animationType)
    regimeRef.current = regime
    const spec = REGIMES[regime]
    const full = size === 'full'
    particlesRef.current = makeParticles(spec, full)
    const streakCount = full ? spec.streaks[1] : spec.streaks[0]
    streaksRef.current = Array.from({ length: streakCount }, (_, i) => ({
      x: hash(i, 71),
      y: sampleFlowY(hash(i, 73), Math.max(0.15, spec.gradient * 0.5), 1 - spec.bed),
      len: 0.05 + hash(i, 79) * 0.07,
      phase: hash(i, 83),
    }))

    let raf = 0
    let last = performance.now()
    let time = 0

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visibleRef.current) return
      time += dt

      const current = REGIMES[regimeRef.current]
      const rect = wrap.getBoundingClientRect()
      const cssW = Math.max(1, rect.width)
      const cssH = Math.max(1, rect.height)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const pxW = Math.round(cssW * dpr)
      const pxH = Math.round(cssH * dpr)
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW
        canvas.height = pxH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, cssW, cssH)

      const wall = Math.max(size === 'full' ? 10 : 5, cssH * 0.075)
      const x0 = wall * 0.35
      const y0 = wall * 0.55
      const iw = cssW - wall * 0.7
      const ih = cssH - wall * 1.15
      const bedTopNorm = 1 - current.bed
      const bedY = y0 + ih * bedTopNorm

      ctx.fillStyle = darkMode ? '#111827' : '#f3f4f6'
      roundRect(ctx, 0, 0, cssW, cssH, 10)
      ctx.fill()

      ctx.save()
      roundRect(ctx, x0, y0, iw, ih, 8)
      ctx.clip()

      const fluid = ctx.createLinearGradient(0, y0, 0, y0 + ih)
      const topColor = darkMode ? current.fluidTop[1] : current.fluidTop[0]
      const bottomColor = darkMode ? current.fluidBottom[1] : current.fluidBottom[0]
      fluid.addColorStop(0, topColor)
      fluid.addColorStop(Math.max(0.15, bedTopNorm - 0.08), topColor)
      fluid.addColorStop(1, bottomColor)
      ctx.fillStyle = fluid
      ctx.fillRect(x0, y0, iw, ih)

      if (current.upperClear > 0.2) {
        const veil = ctx.createLinearGradient(0, y0, 0, bedY)
        veil.addColorStop(0, `rgba(255,255,255,${darkMode ? 0.05 : 0.28 * current.upperClear})`)
        veil.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = veil
        ctx.fillRect(x0, y0, iw, Math.max(0, bedY - y0))
      }

      for (const streak of streaksRef.current) {
        const speed = axialAt(streak.y, current) * 1.12
        streak.x += speed * dt
        if (streak.x > 1.05) {
          streak.x = -streak.len
          streak.y = sampleFlowY(Math.random(), Math.max(0.2, current.gradient * 0.45), bedTopNorm)
        }
        const sy = y0 + streak.y * ih
        if (sy >= bedY - 2) continue
        ctx.globalAlpha = 0.22 + streak.phase * 0.18
        ctx.fillStyle = darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.75)'
        const sx = x0 + streak.x * iw
        ctx.fillRect(sx, sy, streak.len * iw, Math.max(1.5, cssH * 0.012))
      }
      ctx.globalAlpha = 1

      const stepParticle = (p: Particle) => {
        if (p.kind === 'bed') {
          if (current.bedMode === 'sliding') {
            p.x += current.bedCreep * dt * p.jitter
            if (p.x > 1) p.x -= 1
          }
          return
        }
        if (p.kind === 'saltation') {
          p.hop += dt / Math.max(0.25, p.hopDur)
          if (p.hop > 1) {
            p.hop = 0
            p.hopDur = current.hopDur[0] + Math.random() * (current.hopDur[1] - current.hopDur[0])
          }
          const arc = Math.sin(Math.PI * p.hop) * current.hopHeight
          p.y = bedTopNorm - 0.02 - arc
          p.x += (current.bedCreep + 0.09) * dt * p.jitter
        } else {
          const speed = axialAt(p.y, current) * p.jitter
          p.x += speed * dt
          p.y += current.settling * dt
          p.y += Math.sin(time * 2.4 + p.phase) * current.turbulence * dt
          if (p.y > bedTopNorm - 0.012) {
            if (current.bedMode === 'none') {
              p.y = bedTopNorm - 0.02 - Math.abs(Math.sin(time * 3 + p.phase)) * current.turbulence * 0.45
            } else {
              p.x = -0.02
              p.y = sampleFlowY(Math.random(), current.gradient, bedTopNorm)
            }
          }
          if (p.y < 0.03) p.y = 0.03
        }
        if (p.x > 1.02) {
          p.x = -0.03
          if (p.kind === 'saltation') {
            p.y = bedTopNorm - 0.03
            p.hop = 0
          } else {
            p.y = sampleFlowY(Math.random(), current.gradient, bedTopNorm)
          }
        }
      }

      const paint = (p: Particle, color: string) => {
        const px = x0 + p.x * iw
        const py = y0 + p.y * ih
        ctx.beginPath()
        ctx.fillStyle = color
        ctx.arc(px, py, p.r * (full ? 1.35 : 1), 0, Math.PI * 2)
        ctx.fill()
      }

      for (const p of particlesRef.current) {
        stepParticle(p)
        if (p.kind === 'suspended') paint(p, darkMode ? '#d6c4a4' : current.grain)
      }
      for (const p of particlesRef.current) {
        if (p.kind === 'saltation') paint(p, darkMode ? '#e7d3b0' : '#6b3f1d')
      }

      if (current.bed > 0) {
        ctx.beginPath()
        ctx.moveTo(x0, y0 + ih)
        const steps = 48
        for (let i = 0; i <= steps; i++) {
          const t = i / steps
          const wave =
            Math.sin(t * Math.PI * 6 + time * (current.bedMode === 'sliding' ? 1.6 : 0.35)) *
            ih *
            0.012
          ctx.lineTo(x0 + t * iw, bedY + wave)
        }
        ctx.lineTo(x0 + iw, y0 + ih)
        ctx.closePath()
        const bedGrad = ctx.createLinearGradient(0, bedY, 0, y0 + ih)
        bedGrad.addColorStop(0, current.bedColor)
        bedGrad.addColorStop(1, '#4a2c12')
        ctx.fillStyle = bedGrad
        ctx.fill()
        for (const p of particlesRef.current) {
          if (p.kind === 'bed') paint(p, darkMode ? '#c4a27a' : '#3f2915')
        }
      }

      ctx.restore()

      ctx.strokeStyle = darkMode ? '#94a3b8' : '#64748b'
      ctx.lineWidth = Math.max(2, wall * 0.28)
      roundRect(ctx, x0, y0, iw, ih, 8)
      ctx.stroke()

      const arrowY = y0 + ih * Math.min(0.22, bedTopNorm * 0.35)
      const arrowX = x0 + iw * (0.62 + (time * current.axialTop * 0.15) % 0.22)
      ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.8)'
      ctx.lineWidth = size === 'full' ? 2 : 1.25
      ctx.beginPath()
      ctx.moveTo(arrowX - 10, arrowY)
      ctx.lineTo(arrowX, arrowY)
      ctx.lineTo(arrowX - 4, arrowY - 3.5)
      ctx.moveTo(arrowX, arrowY)
      ctx.lineTo(arrowX - 4, arrowY + 3.5)
      ctx.stroke()
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [animationType, size, darkMode])

  return (
    <div className="flex w-full flex-col items-center">
      <div
        ref={wrapRef}
        className={
          size === 'full'
            ? 'relative aspect-[5/2] max-h-[68vh] w-full overflow-hidden rounded-xl'
            : 'relative h-24 w-full overflow-hidden rounded-lg'
        }
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      {label ? (
        <span className={`mt-2 text-xs font-medium ${labelClassName ?? ''}`}>{label}</span>
      ) : null}
    </div>
  )
}
