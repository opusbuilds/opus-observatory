import { seeded } from '@/lib/rng'

const GLOW = 1.32

export function paintStar(radius: number) {
  const size = Math.ceil(radius * GLOW * 2)
  const c = size / 2
  const el = document.createElement('canvas')
  el.width = size
  el.height = size
  const g = el.getContext('2d') as CanvasRenderingContext2D
  const glow = g.createRadialGradient(c, c, radius * 0.96, c, c, radius * GLOW)
  glow.addColorStop(0, 'rgba(255,214,150,0.42)')
  glow.addColorStop(0.3, 'rgba(255,196,120,0.13)')
  glow.addColorStop(1, 'rgba(255,190,110,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, size, size)
  g.save()
  g.beginPath()
  g.arc(c, c, radius, 0, 7)
  g.clip()
  g.fillStyle = '#fff3d8'
  g.fillRect(0, 0, size, size)
  const next = seeded('HAT-P-32')
  for (let i = 0; i < 2600; i++) {
    const angle = next() * Math.PI * 2
    const tilt = Math.sqrt(next())
    const s = radius * (0.012 + 0.03 * next())
    const squash = Math.sqrt(1 - tilt * tilt * 0.96)
    g.save()
    g.translate(c + Math.cos(angle) * tilt * radius, c + Math.sin(angle) * tilt * radius)
    g.rotate(angle)
    g.scale(squash, 1)
    g.fillStyle = next() > 0.5 ? 'rgba(255,255,246,0.16)' : 'rgba(240,176,92,0.10)'
    g.beginPath()
    g.arc(0, 0, s, 0, 7)
    g.fill()
    g.restore()
  }
  const limb = g.createRadialGradient(c, c, 0, c, c, radius)
  for (let i = 0; i <= 12; i++) {
    const at = i / 12
    const mu = Math.sqrt(1 - at * at)
    limb.addColorStop(at, `rgba(206,104,34,${(0.62 * (1 - mu)).toFixed(3)})`)
  }
  g.fillStyle = limb
  g.fillRect(0, 0, size, size)
  g.restore()
  return el
}
