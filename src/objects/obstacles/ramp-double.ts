import Phaser from 'phaser'
import { circleRotatedRectHit, type CollisionHit } from '../../core/collision'
import { clamp } from '../../core/math'
import type { BallLike } from '../../game/contracts'
import { TUNING } from '../../game/tuning'
import { drawRampBar, drawRampFlash } from './ramp-visual'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Folga visual nas pontas para as barras nunca tocarem a caixa de layout. */
const BAR_LENGTH_INSET = 4
/** Flash de impacto: pico de alfa e duração até sumir. */
const FLASH_ALPHA = 0.5
const FLASH_MS = 130

interface DoubleBar {
  readonly visual: Phaser.GameObjects.Container
  readonly flash: Phaser.GameObjects.Graphics
  readonly x: number
  readonly y: number
  readonly angle: number
}

/**
 * Ramp dupla: duas barras de metal em V (padrão) ou em X (`variant: 'x'`),
 * separadas por `rampDoubleGap`. Cada barra tem sua própria hitbox rotacionada;
 * a caixa de layout (`spec.width × spec.height`) serve apenas para descarte.
 */
export const createRampDouble: ObstacleFactory = (scene, spec) => {
  const width = spec.width
  const height = spec.height
  const barHeight = TUNING.obstacle.rampHeight
  const angle = Phaser.Math.DegToRad(TUNING.obstacle.rampAngleDeg)
  const barWidth = Math.max(
    barHeight,
    (width - TUNING.obstacle.rampDoubleGap) / 2 - BAR_LENGTH_INSET,
  )
  // As pontas internas ficam a `rampDoubleGap` uma da outra.
  const offsetX = (TUNING.obstacle.rampDoubleGap + barWidth * Math.cos(angle)) / 2
  const crossed = spec.variant === 'x'

  const root = scene.add.container(spec.x, spec.y).setDepth(5)
  const bars: DoubleBar[] = []

  for (const side of [-1, 1] as const) {
    const x = spec.x + side * offsetX
    // V padrão: barra esquerda desce para o centro e direita sobe para fora.
    // Com `variant: 'x'` os sinais trocam e as barras se cruzam.
    const barAngle = side * angle * (crossed ? 1 : -1)
    // Posições dentro do root são locais; `x` acima é o centro no mundo.
    const visual = scene.add.container(side * offsetX, 0).setRotation(barAngle)
    const body = scene.add.graphics()
    drawRampBar(body, barWidth, barHeight, spec.variation + (side + 1) * 0.11)
    const flash = scene.add.graphics()
    drawRampFlash(flash, barWidth, barHeight)
    flash.setAlpha(0).setVisible(false)
    visual.add([body, flash])
    root.add(visual)
    bars.push({ visual, flash, x, y: spec.y, angle: barAngle })
  }

  // Caixa de layout: o spawner já reservou este retângulo para a peça dupla.
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - width / 2,
    spec.y - height / 2,
    width,
    height,
  )

  let lastContactAt = Number.NEGATIVE_INFINITY
  let destroyed = false

  return {
    kind: 'rampDouble',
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

      let nearest: CollisionHit | null = null
      for (const bar of bars) {
        const hit = circleRotatedRectHit(
          ball.x,
          ball.y,
          ball.r,
          bar.x,
          bar.y,
          barWidth,
          barHeight,
          bar.angle,
        )
        if (!hit) continue
        if (!nearest || hit.penetration < nearest.penetration) nearest = hit
      }
      if (!nearest) return null

      lastContactAt = now
      const speed = Math.hypot(ball.vx, ball.vy)
      return {
        result: 'reflect',
        point: nearest.point,
        normal: nearest.normal,
        penetration: nearest.penetration,
        restitution: TUNING.obstacle.rampRestitution,
        strength: clamp(speed / TUNING.kick.maxSpeed, 0, 1),
      }
    },

    react(_contact: ObstacleContact): void {
      if (destroyed) return
      for (const bar of bars) {
        scene.tweens.killTweensOf(bar.flash)
        bar.flash.setVisible(true).setAlpha(FLASH_ALPHA)
        scene.tweens.add({
          targets: bar.flash,
          alpha: 0,
          duration: FLASH_MS,
          ease: 'Quad.out',
          onComplete: () => {
            if (bar.flash.active) bar.flash.setVisible(false)
          },
        })
      }
    },

    destroy(): void {
      if (destroyed) return
      destroyed = true
      for (const bar of bars) scene.tweens.killTweensOf(bar.flash)
      root.destroy()
    },
  }
}
