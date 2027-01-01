import { describe, expect, it } from 'vitest'
import {
  BOUNCE_FLOOR_BLINK_WINDOW_MS,
  bounceFloorRemainingMs,
  bounceFloorResetY,
  bounceFloorVelocity,
  isBounceFloorBlinking,
  resolveFloorOutcome,
  type FloorState,
} from '../src/core/bounce-floor'

function state(overrides: Partial<FloorState> = {}): FloorState {
  return {
    bounceFloorActive: false,
    netReady: false,
    started: true,
    bottomTouch: false,
    pastDeathLine: false,
    ...overrides,
  }
}

describe('resolveFloorOutcome — BOUNCE FLOOR > SAFETY NET > morte', () => {
  it('bounceFloor ativo + toque + rede → bounceFloor (não gasta a rede)', () => {
    expect(
      resolveFloorOutcome(
        state({
          bounceFloorActive: true,
          bottomTouch: true,
          pastDeathLine: true,
          netReady: true,
          started: true,
        }),
      ),
    ).toBe('bounceFloor')
    expect(
      resolveFloorOutcome(
        state({ bounceFloorActive: true, bottomTouch: true, netReady: true }),
      ),
    ).toBe('bounceFloor')
  })

  it('bounceFloor ativo + toque sem rede → bounceFloor', () => {
    expect(
      resolveFloorOutcome(
        state({ bounceFloorActive: true, bottomTouch: true, netReady: false }),
      ),
    ).toBe('bounceFloor')
  })

  it('bounceFloor inativo + passou da linha + rede e run iniciada → safetyNet', () => {
    expect(
      resolveFloorOutcome(
        state({ pastDeathLine: true, netReady: true, started: true }),
      ),
    ).toBe('safetyNet')
  })

  it('bounceFloor inativo + passou da linha sem rede ou sem run iniciada → death', () => {
    expect(
      resolveFloorOutcome(
        state({ pastDeathLine: true, netReady: false, started: true }),
      ),
    ).toBe('death')
    expect(
      resolveFloorOutcome(
        state({ pastDeathLine: true, netReady: true, started: false }),
      ),
    ).toBe('death')
    expect(
      resolveFloorOutcome(
        state({ pastDeathLine: true, netReady: false, started: false }),
      ),
    ).toBe('death')
  })

  it('bounceFloor inativo + toque sem passou da linha → none (ainda no campo)', () => {
    expect(
      resolveFloorOutcome(state({ bottomTouch: true, pastDeathLine: false })),
    ).toBe('none')
    expect(
      resolveFloorOutcome(
        state({
          bottomTouch: true,
          pastDeathLine: false,
          netReady: true,
          started: true,
        }),
      ),
    ).toBe('none')
  })

  it('bounceFloor ativo mas sem toque e já passou da linha → safetyNet/death', () => {
    expect(
      resolveFloorOutcome(
        state({
          bounceFloorActive: true,
          bottomTouch: false,
          pastDeathLine: true,
          netReady: true,
        }),
      ),
    ).toBe('safetyNet')
    expect(
      resolveFloorOutcome(
        state({
          bounceFloorActive: true,
          bottomTouch: false,
          pastDeathLine: true,
          netReady: false,
        }),
      ),
    ).toBe('death')
  })

  it('bounceFloor ativo + toque sem passou da linha → bounceFloor', () => {
    expect(
      resolveFloorOutcome(
        state({
          bounceFloorActive: true,
          bottomTouch: true,
          pastDeathLine: false,
        }),
      ),
    ).toBe('bounceFloor')
  })
})

describe('geometria e lançamento do Bounce Floor', () => {
  it('bounceFloorResetY(1080, 22) === 1056', () => {
    expect(bounceFloorResetY(1080, 22)).toBe(1056)
    expect(bounceFloorResetY(1080, 22)).toBe(1080 - 22 - 2)
  })

  it('bounceFloorResetY sanitiza entradas inválidas', () => {
    expect(bounceFloorResetY(Number.NaN, 22)).toBe(-24)
    expect(bounceFloorResetY(1080, Number.NaN)).toBe(1078)
    expect(bounceFloorResetY(1080, -5)).toBe(1078)
    expect(bounceFloorResetY(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY)).toBe(-2)
  })

  it('bounceFloorVelocity devolve velocidade para cima e sanitiza', () => {
    expect(bounceFloorVelocity(1850)).toBe(-1850)
    expect(bounceFloorVelocity(-1850)).toBe(-1850)
    expect(bounceFloorVelocity(Number.NaN)).toBe(0)
    expect(bounceFloorVelocity(Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe('tempo restante e piscar do Bounce Floor', () => {
  it('bounceFloorRemainingMs cobre antes, durante e depois do fim', () => {
    expect(bounceFloorRemainingMs(8000, 0)).toBe(8000)
    expect(bounceFloorRemainingMs(8000, 3000)).toBe(5000)
    expect(bounceFloorRemainingMs(8000, 8000)).toBe(0)
    expect(bounceFloorRemainingMs(8000, 9000)).toBe(0)
    expect(bounceFloorRemainingMs(Number.NaN, 0)).toBe(0)
    expect(bounceFloorRemainingMs(8000, Number.NaN)).toBe(0)
  })

  it('isBounceFloorBlinking pisca apenas nos últimos 2000 ms ainda ativos', () => {
    expect(BOUNCE_FLOOR_BLINK_WINDOW_MS).toBe(2000)
    expect(isBounceFloorBlinking(5000)).toBe(false)
    expect(isBounceFloorBlinking(2001)).toBe(false)
    expect(isBounceFloorBlinking(2000)).toBe(true)
    expect(isBounceFloorBlinking(500)).toBe(true)
    expect(isBounceFloorBlinking(1)).toBe(true)
    expect(isBounceFloorBlinking(0)).toBe(false)
    expect(isBounceFloorBlinking(-10)).toBe(false)
    expect(isBounceFloorBlinking(Number.NaN)).toBe(false)
  })

  it('isBounceFloorBlinking aceita janela personalizada', () => {
    expect(isBounceFloorBlinking(2500, 3000)).toBe(true)
    expect(isBounceFloorBlinking(3000, 3000)).toBe(true)
    expect(isBounceFloorBlinking(3001, 3000)).toBe(false)
    expect(isBounceFloorBlinking(500, Number.NaN)).toBe(true)
  })
})
