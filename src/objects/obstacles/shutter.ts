import Phaser from 'phaser'
import { circleRectHit } from '../../core/collision'
import { clamp } from '../../core/math'
import type { BallLike } from '../../game/contracts'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Listras de alerta (visual). */
const STRIPE_STEP = 17
const STRIPE_SLANT = 10
const STRIPE_WIDTH = 6
const BAR_RADIUS = 3
/** Flash de impacto: pico de alfa e duração até sumir. */
const FLASH_ALPHA = 0.5
const FLASH_MS = 130

/**
 * Shutter: portão rítmico que sobe e desce em seno, sem teleportar. A barra é
 * a hitbox; o movimento atualiza `root.y` e `bounds.y` juntos.
 */
export const createShutter: ObstacleFactory = (scene, spec) => {
  const width = spec.width
  const height = spec.height
  const halfW = width / 2
  const halfH = height / 2

  const root = scene.add.container(spec.x, spec.y).setDepth(5)
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - halfW,
    spec.y - halfH,
    width,
    height,
  )

  const bar = scene.add.graphics()
  bar.fillStyle(PALETTE.ink, 0.95)
  bar.fillRoundedRect(-halfW, -halfH, width, height, BAR_RADIUS)
  bar.lineStyle(STRIPE_WIDTH, PALETTE.ball, 0.9)
  for (let x = -halfW - STRIPE_STEP; x < halfW + STRIPE_STEP; x += STRIPE_STEP) {
    const px1 = Math.max(-halfW, x)
    const px2 = Math.min(halfW, x + STRIPE_SLANT)
    if (px2 <= px1) continue
    const y1 = -halfH + ((px1 - x) / STRIPE_SLANT) * height
    const y2 = -halfH + ((px2 - x) / STRIPE_SLANT) * height
    bar.lineBetween(px1, y1, px2, y2)
  }
  bar.lineStyle(1.5, PALETTE.ink, 0.9)
  bar.strokeRoundedRect(-halfW + 0.5, -halfH + 0.5, width - 1, height - 1, BAR_RADIUS)
  bar.lineStyle(1, 0xffffff, 0.45)
  bar.lineBetween(-halfW + BAR_RADIUS, -halfH + 1.5, halfW - BAR_RADIUS, -halfH + 1.5)

  const flash = scene.add.graphics()
  flash.fillStyle(0xffffff, 1)
  flash.fillRoundedRect(-halfW, -halfH, width, height, BAR_RADIUS)
  flash.setAlpha(0).setVisible(false)

  root.add([bar, flash])

  let elapsedMs = 0
  let lastContactAt = Number.NEGATIVE_INFINITY
  let destroyed = false

  return {
    kind: 'shutter',
    root,
    bounds,
    spent: false,

    update(dtSeconds: number): void {
      if (destroyed) return
      elapsedMs += Math.max(0, dtSeconds) * 1000
      const cycles = (elapsedMs / TUNING.obstacle.shutterPeriodMs) * Math.PI * 2
      // Seno começa em zero: a barra nasce no meio do curso e nunca teleporta.
      const offsetY = Math.sin(cycles) * TUNING.obstacle.shutterTravel
      root.y = spec.y + offsetY
      bounds.y = spec.y - halfH + offsetY
    },

    contact(ball: BallLike): ObstacleContact | null {
      if (destroyed) return null

      const now = performance.now()
      if (now - lastContactAt < TUNING.obstacle.contactCooldownMs) return null

      const hit = circleRectHit(ball.x, ball.y, ball.r, bounds)
      if (!hit) return null
      lastContactAt = now

      const speed = Math.hypot(ball.vx, ball.vy)
      return {
        result: 'reflect',
        point: hit.point,
        normal: hit.normal,
        penetration: hit.penetration,
        restitution: TUNING.obstacle.rampRestitution,
        strength: clamp(speed / TUNING.kick.maxSpeed, 0, 1),
      }
    },

    react(_contact: ObstacleContact): void {
      if (destroyed) return
      scene.tweens.killTweensOf(flash)
      flash.setVisible(true).setAlpha(FLASH_ALPHA)
      scene.tweens.add({
        targets: flash,
        alpha: 0,
        duration: FLASH_MS,
        ease: 'Quad.out',
        onComplete: () => {
          if (flash.active) flash.setVisible(false)
        },
      })
    },

    destroy(): void {
      if (destroyed) return
      destroyed = true
      scene.tweens.killTweensOf(flash)
      root.destroy()
    },
  }
}
