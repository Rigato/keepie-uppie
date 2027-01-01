import { describe, expect, it } from 'vitest'
import {
  clampBallToWalls,
  effectiveBallRadius,
  effectiveTouchRadius,
  effectiveVisualScale,
} from '../src/core/giant-ball'
import { TUNING } from '../src/game/tuning'

const P = TUNING.powerup

describe('effectiveBallRadius', () => {
  it('inativo mantém o raio base; ativo escala por giantBallScale', () => {
    expect(effectiveBallRadius()).toBe(TUNING.ball.radius)
    expect(effectiveBallRadius(TUNING.ball.radius, false)).toBe(TUNING.ball.radius)
    expect(effectiveBallRadius(TUNING.ball.radius, true)).toBeCloseTo(
      TUNING.ball.radius * P.giantBallScale,
      10,
    )
    expect(effectiveBallRadius(20, true, 1.5)).toBeCloseTo(30, 10)
  })

  it('sanitiza base e escala inválidas sem encolher a bola', () => {
    expect(effectiveBallRadius(0, true)).toBe(TUNING.ball.radius * P.giantBallScale)
    expect(effectiveBallRadius(Number.NaN, true)).toBe(
      TUNING.ball.radius * P.giantBallScale,
    )
    // Escala < 1 ou não finita não encolhe: cai para 1.
    expect(effectiveBallRadius(30, true, 0.5)).toBe(30)
    expect(effectiveBallRadius(30, true, Number.NaN)).toBe(30)
  })
})

describe('effectiveTouchRadius', () => {
  it('inativo mantém a área de toque; ativo escala junto com a bola', () => {
    expect(effectiveTouchRadius()).toBe(TUNING.kick.touchRadius)
    expect(effectiveTouchRadius(TUNING.kick.touchRadius, false)).toBe(
      TUNING.kick.touchRadius,
    )
    expect(effectiveTouchRadius(TUNING.kick.touchRadius, true)).toBeCloseTo(
      TUNING.kick.touchRadius * P.giantBallScale,
      10,
    )
    expect(effectiveTouchRadius(75, true, 2)).toBe(150)
  })
})

describe('effectiveVisualScale', () => {
  it('1 inativo e giantBallScale ativo; sanitiza escala inválida', () => {
    expect(effectiveVisualScale()).toBe(1)
    expect(effectiveVisualScale(false)).toBe(1)
    expect(effectiveVisualScale(true)).toBe(P.giantBallScale)
    expect(effectiveVisualScale(true, 2)).toBe(2)
    expect(effectiveVisualScale(true, 0.4)).toBe(1)
    expect(effectiveVisualScale(true, Number.NaN)).toBe(1)
  })
})

describe('clampBallToWalls', () => {
  it('prende o centro entre as paredes com o raio informado', () => {
    const r = effectiveBallRadius(TUNING.ball.radius, true)
    expect(clampBallToWalls(0, TUNING.world.width, TUNING.world.wallWidth, r)).toBe(
      TUNING.world.wallWidth + r,
    )
    expect(
      clampBallToWalls(TUNING.world.width, TUNING.world.width, TUNING.world.wallWidth, r),
    ).toBe(TUNING.world.width - TUNING.world.wallWidth - r)
    expect(clampBallToWalls(270, TUNING.world.width, TUNING.world.wallWidth, r)).toBe(270)
  })

  it('bola maior fica mais afastada da parede que a bola normal', () => {
    const normalRadius = effectiveBallRadius(TUNING.ball.radius, false)
    const giantRadius = effectiveBallRadius(TUNING.ball.radius, true)
    const normalEdge = clampBallToWalls(
      0,
      TUNING.world.width,
      TUNING.world.wallWidth,
      normalRadius,
    )
    const giantEdge = clampBallToWalls(
      0,
      TUNING.world.width,
      TUNING.world.wallWidth,
      giantRadius,
    )
    expect(giantEdge).toBeGreaterThan(normalEdge)
    expect(giantEdge - normalEdge).toBeCloseTo(giantRadius - normalRadius, 10)
  })

  it('campo estreito demais devolve o centro; entradas inválidas caem nos defaults', () => {
    expect(clampBallToWalls(10, 100, 20, 40)).toBe(50)
    expect(clampBallToWalls(Number.NaN, 540, 14, 30)).toBe(270)
    expect(clampBallToWalls(0)).toBe(TUNING.world.wallWidth + TUNING.ball.radius)
  })
})
