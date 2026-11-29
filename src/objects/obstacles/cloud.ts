import Phaser from 'phaser'
import { circleRectHit } from '../../core/collision'
import type { BallLike } from '../../game/contracts'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Intensidade do toque macio (feedback de som/partículas). */
const CONTACT_STRENGTH = 0.3
/** Flutuação decorativa (visual). */
const FLOAT_AMPLITUDE = 6
const FLOAT_SPEED = 1.1
/** Puff do contato (visual). */
const PUFF_MS = 220
const PUFF_SCALE = 1.28
const PUFF_ALPHA = 0.7

interface PuffBlob {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly alpha: number
  readonly color: number
}

/** Lóbulos sobrepostos, em fração da caixa de layout. */
const BLOBS: readonly PuffBlob[] = [
  { x: -0.3, y: 0.06, width: 0.42, height: 0.72, alpha: 0.72, color: PALETTE.bgSoft },
  { x: -0.05, y: -0.12, width: 0.5, height: 0.92, alpha: 0.85, color: 0xffffff },
  { x: 0.23, y: 0.02, width: 0.44, height: 0.76, alpha: 0.78, color: PALETTE.bgSoft },
  { x: 0.38, y: 0.12, width: 0.28, height: 0.52, alpha: 0.66, color: 0xffffff },
  { x: -0.08, y: 0.16, width: 0.66, height: 0.5, alpha: 0.6, color: PALETTE.bg },
]

/**
 * Cloud: nuvem macia que drena a velocidade lateral da bola e dá um
 * empurrãozinho para cima. Não destrói nem quica: a cena aplica `dampFactor`
 * e `impulse` quando recebe o contato `damp`.
 */
export const createCloud: ObstacleFactory = (scene, spec) => {
  const width = spec.width
  const height = spec.height
  const root = scene.add.container(spec.x, spec.y).setDepth(5)
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - width / 2,
    spec.y - height / 2,
    width,
    height,
  )

  for (const blob of BLOBS) {
    root.add(
      scene.add
        .ellipse(
          blob.x * width,
          blob.y * height,
          blob.width * width,
          blob.height * height,
          blob.color,
          blob.alpha,
        )
        .setStrokeStyle(1.5, PALETTE.wall, 0.42),
    )
  }

  const puff = scene.add
    .ellipse(0, 0, width * 0.85, height * 0.9, 0xffffff, PUFF_ALPHA)
    .setScale(1)
    .setAlpha(0)
  root.add(puff)

  let elapsedMs = 0
  let lastContactAt = Number.NEGATIVE_INFINITY
  let destroyed = false

  return {
    kind: 'cloud',
    root,
    bounds,
    spent: false,

    update(dtSeconds: number): void {
      if (destroyed) return
      elapsedMs += Math.max(0, dtSeconds) * 1000
      const offsetY = Math.sin((elapsedMs / 1000) * FLOAT_SPEED) * FLOAT_AMPLITUDE
      root.y = spec.y + offsetY
      bounds.y = spec.y - height / 2 + offsetY
    },

    contact(ball: BallLike): ObstacleContact | null {
      if (destroyed) return null

      const now = performance.now()
      if (now - lastContactAt < TUNING.obstacle.contactCooldownMs) return null

      const hit = circleRectHit(ball.x, ball.y, ball.r, bounds)
      if (!hit) return null
      lastContactAt = now

      return {
        result: 'damp',
        point: hit.point,
        strength: CONTACT_STRENGTH,
        dampFactor: TUNING.obstacle.cloudDampFactor,
        impulse: { x: 0, y: TUNING.obstacle.cloudLift },
      }
    },

    react(_contact: ObstacleContact): void {
      if (destroyed) return
      scene.tweens.killTweensOf(puff)
      puff.setScale(1).setAlpha(PUFF_ALPHA)
      scene.tweens.add({
        targets: puff,
        scaleX: PUFF_SCALE,
        scaleY: PUFF_SCALE,
        alpha: 0,
        duration: PUFF_MS,
        ease: 'Quad.out',
      })
    },

    destroy(): void {
      if (destroyed) return
      destroyed = true
      scene.tweens.killTweensOf(puff)
      root.destroy()
    },
  }
}
