import Phaser from 'phaser'
import { circleRotatedRectHit } from '../../core/collision'
import { clamp } from '../../core/math'
import type { BallLike } from '../../game/contracts'
import { TUNING } from '../../game/tuning'
import { drawRampBar, drawRampFlash } from './ramp-visual'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Flash de impacto: pico de alfa e duração até sumir. */
const FLASH_ALPHA = 0.5
const FLASH_MS = 130

/**
 * Ramp: barra diagonal que reflete a bola como uma superfície inclinada.
 * A hitbox acompanha a rotação (`rampAngleDeg`) e é verificada no espaço local
 * por `circleRotatedRectHit`; o desenho é um container rotacionado.
 */
export const createRamp: ObstacleFactory = (scene, spec) => {
  const width = spec.width
  const height = spec.height
  const angle = Phaser.Math.DegToRad(TUNING.obstacle.rampAngleDeg)

  const root = scene.add.container(spec.x, spec.y).setDepth(5).setRotation(angle)

  const bar = scene.add.graphics()
  drawRampBar(bar, width, height, spec.variation)

  // Camada de flash, invisível até o primeiro contato.
  const flash = scene.add.graphics()
  drawRampFlash(flash, width, height)
  flash.setAlpha(0).setVisible(false)

  root.add([bar, flash])

  // AABB da barra rotacionada: usada para descarte e debug.
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  const boundHalfW = (width * cos + height * sin) / 2
  const boundHalfH = (width * sin + height * cos) / 2
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - boundHalfW,
    spec.y - boundHalfH,
    boundHalfW * 2,
    boundHalfH * 2,
  )

  let lastContactAt = Number.NEGATIVE_INFINITY
  let destroyed = false

  return {
    kind: 'ramp',
    root,
    bounds,
    spent: false,

    update(): void {
      // Estática: não há movimento próprio.
    },

    contact(ball: BallLike): ObstacleContact | null {
      if (destroyed) return null

      const now = performance.now()
      if (now - lastContactAt < TUNING.obstacle.contactCooldownMs) return null

      const hit = circleRotatedRectHit(
        ball.x,
        ball.y,
        ball.r,
        spec.x,
        spec.y,
        width,
        height,
        angle,
      )
      if (!hit) return null

      lastContactAt = now

      const speed = Math.hypot(ball.vx, ball.vy)
      const strength = clamp(speed / TUNING.kick.maxSpeed, 0, 1)

      return {
        result: 'reflect',
        point: hit.point,
        normal: hit.normal,
        penetration: hit.penetration,
        restitution: TUNING.obstacle.rampRestitution,
        strength,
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
