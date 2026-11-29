import Phaser from 'phaser'
import type { BallLike, Vec2 } from '../../game/contracts'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Apresentação dos chevrons (puramente visual). */
const CHEVRON_COUNT = 7
const CHEVRON_SPEED = 110
const CHEVRON_ALPHA = 0.75
const CHEVRON_SIZE = 7

/**
 * Wind: coluna translúcida que empurra a bola para o lado. Não há contato —
 * a cena aplica `force(ball)` como aceleração enquanto o centro da bola está
 * dentro da coluna.
 */
export const createWind: ObstacleFactory = (scene, spec) => {
  const width = spec.width
  const height = spec.height
  const halfW = width / 2
  const halfH = height / 2
  const strength = spec.forceX ?? TUNING.obstacle.windForce
  const direction: 1 | -1 = strength >= 0 ? 1 : -1

  const root = scene.add.container(spec.x, spec.y).setDepth(4)
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - halfW,
    spec.y - halfH,
    width,
    height,
  )

  const column = scene.add.graphics()
  column.fillStyle(PALETTE.accent, 0.1)
  column.fillRect(-halfW, -halfH, width, height)
  column.lineStyle(1.5, PALETTE.accent, 0.42)
  column.strokeRect(-halfW, -halfH, width, height)
  // Trilhas verticais discretas dão a direção do fluxo mesmo entre chevrons.
  column.lineStyle(1, 0xffffff, 0.16)
  for (let i = 1; i < 4; i += 1) {
    const x = -halfW + (width * i) / 4
    column.lineBetween(x, -halfH + 6, x, halfH - 6)
  }
  root.add(column)

  const chevrons: Phaser.GameObjects.Graphics[] = []
  for (let i = 0; i < CHEVRON_COUNT; i += 1) {
    const chevron = scene.add.graphics()
    chevron.lineStyle(2.5, 0xffffff, CHEVRON_ALPHA)
    chevron.beginPath()
    chevron.moveTo(-CHEVRON_SIZE * 0.5, -CHEVRON_SIZE * 0.75)
    chevron.lineTo(CHEVRON_SIZE * 0.5, 0)
    chevron.lineTo(-CHEVRON_SIZE * 0.5, CHEVRON_SIZE * 0.75)
    chevron.strokePath()
    chevron.setScale(direction, 1)
    chevron.setY(-halfH + ((i + 0.5) * height) / CHEVRON_COUNT)
    chevrons.push(chevron)
    root.add(chevron)
  }

  let elapsedMs = 0
  let destroyed = false

  return {
    kind: 'wind',
    root,
    bounds,
    spent: false,

    update(dtSeconds: number): void {
      if (destroyed) return
      elapsedMs += Math.max(0, dtSeconds) * 1000
      const seconds = elapsedMs / 1000
      const spacing = width / CHEVRON_COUNT

      for (let i = 0; i < chevrons.length; i += 1) {
        const chevron = chevrons[i]
        if (!chevron) continue
        const phase = ((seconds * CHEVRON_SPEED + i * spacing) % width + width) % width
        const progress = phase / width
        chevron.setX(direction > 0 ? -halfW + phase : halfW - phase)
        chevron.setAlpha(Math.sin(Math.PI * progress) * CHEVRON_ALPHA)
      }
    },

    force(ball: BallLike): Vec2 | null {
      if (destroyed) return null
      if (!Phaser.Geom.Rectangle.Contains(bounds, ball.x, ball.y)) return null
      return { x: strength, y: 0 }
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
