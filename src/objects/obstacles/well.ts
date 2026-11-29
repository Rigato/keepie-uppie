import Phaser from 'phaser'
import type { BallLike, Vec2 } from '../../game/contracts'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Abaixo disto a direção radial degenera; devolve força zero. */
const DEAD_ZONE = 8
/** Anéis concêntricos do poço (visual). */
const RING_RATIOS = [0.92, 0.7, 0.46] as const
const RING_WIDTH = 2
/** Braços do vórtice (visual). */
const VORTEX_ARMS = 3
const VORTEX_STEPS = 10
const VORTEX_SPIN = 1.6

/** Desenha um arco aproximado por segmentos, começando em `start`. */
function drawArc(
  graphics: Phaser.GameObjects.Graphics,
  radius: number,
  start: number,
  sweep: number,
): void {
  let previousX = Math.cos(start) * radius
  let previousY = Math.sin(start) * radius
  for (let i = 1; i <= VORTEX_STEPS; i += 1) {
    const t = i / VORTEX_STEPS
    const angle = start + sweep * t
    const r = radius * (1 - t * 0.55)
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    graphics.lineBetween(previousX, previousY, x, y)
    previousX = x
    previousY = y
  }
}

/**
 * Well: poço gravitacional do C5. Sem contato — a cena aplica `force(ball)`
 * como aceleração radial enquanto a bola está dentro do raio.
 */
export const createWell: ObstacleFactory = (scene, spec) => {
  const radius = TUNING.obstacle.wellRadius
  const root = scene.add.container(spec.x, spec.y).setDepth(4)
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - spec.width / 2,
    spec.y - spec.height / 2,
    spec.width,
    spec.height,
  )

  const body = scene.add.graphics()
  body.fillStyle(PALETTE.ink, 0.88)
  body.fillCircle(0, 0, radius)
  body.lineStyle(2, PALETTE.accent, 0.75)
  body.strokeCircle(0, 0, radius)
  for (const ratio of RING_RATIOS) {
    body.lineStyle(RING_WIDTH, PALETTE.feather, 0.3 + ratio * 0.22)
    body.strokeCircle(0, 0, radius * ratio)
  }
  body.fillStyle(PALETTE.ink, 1)
  body.fillCircle(0, 0, radius * 0.2)
  root.add(body)

  const vortex = scene.add.graphics()
  vortex.lineStyle(3, PALETTE.feather, 0.55)
  for (let i = 0; i < VORTEX_ARMS; i += 1) {
    drawArc(vortex, radius * 0.82, (i / VORTEX_ARMS) * Math.PI * 2, Math.PI * 0.85)
  }
  root.add(vortex)

  let elapsedMs = 0
  let destroyed = false

  return {
    kind: 'well',
    root,
    bounds,
    spent: false,

    update(dtSeconds: number): void {
      if (destroyed) return
      elapsedMs += Math.max(0, dtSeconds) * 1000
      vortex.setRotation((elapsedMs / 1000) * VORTEX_SPIN)
    },

    force(ball: BallLike): Vec2 | null {
      if (destroyed) return null
      const dx = spec.x - ball.x
      const dy = spec.y - ball.y
      const distance = Math.hypot(dx, dy)
      if (distance >= radius) return null
      if (distance < DEAD_ZONE) return { x: 0, y: 0 }
      const pull = TUNING.obstacle.wellPull
      return { x: (dx / distance) * pull, y: (dy / distance) * pull }
    },

    contact(_ball: BallLike): ObstacleContact | null {
      return null
    },

    react(_contact: ObstacleContact): void {
      // Zona de força: nada a reagir.
    },

    destroy(): void {
      if (destroyed) return
      destroyed = true
      root.destroy()
    },
  }
}
