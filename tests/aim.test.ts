import { describe, expect, it } from 'vitest'
import { resolveAim } from '../src/core/aim'
import { TUNING } from '../src/game/tuning'

const ball = { x: 270, y: 500 }
const maxSpeed = TUNING.powerup.aimMaxSpeed

describe('resolveAim', () => {
  it('tap curto dispara em força máxima com tiro reto para cima', () => {
    const aim = resolveAim(ball, { x: 275, y: 505 })
    expect(aim.dir).toEqual({ x: 0, y: -1 })
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
  })

  it('puxão máximo para baixo dá força máxima e tiro reto para cima', () => {
    const aim = resolveAim(ball, { x: 270, y: 500 + TUNING.powerup.aimMaxDrag })
    expect(aim.dir).toEqual({ x: 0, y: -1 })
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBeCloseTo(maxSpeed, 5)
  })

  it('arrasto curto além do deadzone já dispara em força máxima', () => {
    const aim = resolveAim(ball, { x: 270, y: 500 + 35 }, false)
    expect(aim.dir).toEqual({ x: 0, y: -1 })
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
  })

  it('arrasto curto na diagonal mantém a direção estilingue', () => {
    const aim = resolveAim(ball, { x: 270 + 25, y: 500 + 25 }, false)
    expect(aim.dir.x).toBeLessThan(-0.6)
    expect(aim.dir.y).toBeLessThan(-0.6)
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
  })

  it('puxar para baixo e à direita lança para cima e à esquerda', () => {
    const aim = resolveAim(ball, { x: 270 + 150, y: 500 + 150 })
    expect(aim.dir.x).toBeLessThan(-0.6)
    expect(aim.dir.y).toBeLessThan(-0.6)
  })

  it('puxar para a direita lança para a esquerda', () => {
    const aim = resolveAim(ball, { x: 270 + 150, y: 500 })
    expect(aim.dir.x).toBeLessThan(-0.9)
    expect(aim.dir.y).toBeLessThan(0)
  })

  it('puxar para a esquerda lança para a direita', () => {
    const aim = resolveAim(ball, { x: 270 - 150, y: 500 })
    expect(aim.dir.x).toBeGreaterThan(0.9)
    expect(aim.dir.y).toBeLessThan(0)
  })

  it('nunca mira para baixo, mesmo puxando para cima', () => {
    const aim = resolveAim(ball, { x: 270, y: 200 })
    expect(aim.dir.y).toBeLessThan(0)
    expect(Math.abs(aim.dir.y)).toBeCloseTo(0.12, 5)
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
  })

  it('timeout com arrasto curto mantém força máxima', () => {
    const aim = resolveAim(ball, { x: 270, y: 500 + 30 }, true)
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
    expect(aim.dir.y).toBeLessThan(0)
  })

  it('timeout sem arrasto mantém força máxima e tiro reto para cima', () => {
    const aim = resolveAim(ball, { x: 270, y: 500 }, true)
    expect(aim.dir).toEqual({ x: 0, y: -1 })
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
  })

  it('satura a força acima do arrasto máximo e normaliza a direção', () => {
    const aim = resolveAim(ball, { x: 270, y: 500 + 600 })
    expect(aim.ratio).toBe(1)
    expect(aim.speed).toBe(maxSpeed)
    expect(Math.hypot(aim.dir.x, aim.dir.y)).toBeCloseTo(1, 5)
  })
})
