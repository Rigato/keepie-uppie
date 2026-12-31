import { describe, expect, it } from 'vitest'
import {
  effectiveMagnetSpeed,
  isWithinCaptureRadius,
  isWithinMagnetRadius,
  nextMagnetState,
} from '../src/core/magnet'
import { TUNING } from '../src/game/tuning'

const TUNING_MAGNET = {
  magnetRadius: 210,
  magnetPullSpeed: 1400,
  magnetCaptureRadius: 72,
  magnetSpeedMultiplier: 1.2,
}

describe('TUNING.powerup do Magnet', () => {
  it('usa os valores calibrados da onda 6', () => {
    expect(TUNING.powerup.magnetRadius).toBe(210)
    expect(TUNING.powerup.magnetPullSpeed).toBe(1400)
    expect(TUNING.powerup.magnetCaptureRadius).toBe(72)
    expect(TUNING.powerup.magnetSpeedMultiplier).toBe(1.2)
    // Durações e lead permanecem os mesmos.
    expect(TUNING.powerup.magnetDurationMs).toBe(15000)
    expect(TUNING.powerup.magnetLeadSeconds).toBe(0.03)
    expect(TUNING.consumable.magnetDurationMs).toBe(45000)
  })
})

describe('effectiveMagnetSpeed', () => {
  it('respeita o piso de 1400 para bola lenta', () => {
    expect(effectiveMagnetSpeed(0)).toBe(1400)
    expect(effectiveMagnetSpeed(500)).toBe(1400)
    expect(effectiveMagnetSpeed(1000)).toBe(1400)
  })

  it('acompanha a bola rápida com multiplicador 1.2', () => {
    expect(effectiveMagnetSpeed(1800)).toBeCloseTo(2160, 6)
    expect(effectiveMagnetSpeed(3000)).toBeCloseTo(3600, 6)
    expect(effectiveMagnetSpeed(4000)).toBeCloseTo(4800, 6)
  })

  it('troca de regime exatamente no cruzamento do piso', () => {
    const crossover = TUNING.powerup.magnetPullSpeed / TUNING.powerup.magnetSpeedMultiplier
    expect(effectiveMagnetSpeed(crossover - 1)).toBe(TUNING.powerup.magnetPullSpeed)
    expect(effectiveMagnetSpeed(crossover + 1)).toBeCloseTo(
      (crossover + 1) * TUNING.powerup.magnetSpeedMultiplier,
      6,
    )
    expect(effectiveMagnetSpeed(crossover)).toBeCloseTo(TUNING.powerup.magnetPullSpeed, 6)
  })

  it('sanitiza entradas inválidas ou negativas', () => {
    expect(effectiveMagnetSpeed(-500)).toBe(1400)
    expect(effectiveMagnetSpeed(Number.NaN)).toBe(1400)
    expect(effectiveMagnetSpeed(Number.POSITIVE_INFINITY)).toBe(1400)
    expect(effectiveMagnetSpeed(Number.NEGATIVE_INFINITY)).toBe(1400)
    expect(
      effectiveMagnetSpeed(3000, {
        magnetPullSpeed: Number.NaN,
        magnetSpeedMultiplier: Number.NaN,
      }),
    ).toBe(0)
    expect(
      effectiveMagnetSpeed(-3000, {
        magnetPullSpeed: -10,
        magnetSpeedMultiplier: -2,
      }),
    ).toBe(0)
  })

  it('aceita tuning customizado', () => {
    expect(effectiveMagnetSpeed(100, { magnetPullSpeed: 50, magnetSpeedMultiplier: 2 })).toBe(200)
    expect(effectiveMagnetSpeed(10, { magnetPullSpeed: 50, magnetSpeedMultiplier: 2 })).toBe(50)
  })
})

describe('isWithinMagnetRadius / isWithinCaptureRadius', () => {
  it('inclui a borda exata e rejeita fora', () => {
    expect(isWithinMagnetRadius(0)).toBe(true)
    expect(isWithinMagnetRadius(210)).toBe(true)
    expect(isWithinMagnetRadius(210.01)).toBe(false)
    expect(isWithinCaptureRadius(72)).toBe(true)
    expect(isWithinCaptureRadius(72.01)).toBe(false)
  })

  it('sanitiza distância/raio inválidos', () => {
    expect(isWithinMagnetRadius(-1)).toBe(false)
    expect(isWithinMagnetRadius(Number.NaN)).toBe(false)
    expect(isWithinMagnetRadius(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isWithinMagnetRadius(10, -5)).toBe(false)
    expect(isWithinMagnetRadius(10, Number.NaN)).toBe(false)
    expect(isWithinCaptureRadius(-1)).toBe(false)
    expect(isWithinCaptureRadius(Number.NaN, 72)).toBe(false)
  })

  it('usa a tuning como default e aceita raio customizado', () => {
    expect(isWithinMagnetRadius(TUNING.powerup.magnetRadius)).toBe(true)
    expect(isWithinMagnetRadius(TUNING.powerup.magnetRadius + 1)).toBe(false)
    expect(isWithinCaptureRadius(TUNING.powerup.magnetCaptureRadius)).toBe(true)
    expect(isWithinMagnetRadius(100, 50)).toBe(false)
    expect(isWithinCaptureRadius(30, 50)).toBe(true)
  })
})

describe('nextMagnetState', () => {
  it('fisga moeda dentro do raio com Magnet ativo', () => {
    expect(nextMagnetState({ active: true, latched: false, distance: 0 })).toEqual({
      latched: true,
      captured: true,
    })
    expect(nextMagnetState({ active: true, latched: false, distance: 100 })).toEqual({
      latched: true,
      captured: false,
    })
    expect(nextMagnetState({ active: true, latched: false, distance: 210 })).toEqual({
      latched: true,
      captured: false,
    })
  })

  it('não fisga moeda fora do raio com Magnet ativo', () => {
    expect(nextMagnetState({ active: true, latched: false, distance: 211 })).toEqual({
      latched: false,
      captured: false,
    })
    expect(nextMagnetState({ active: true, latched: false, distance: 500 })).toEqual({
      latched: false,
      captured: false,
    })
  })

  it('mantém fisgada a moeda que a bola deixou para trás enquanto ativo', () => {
    expect(nextMagnetState({ active: true, latched: true, distance: 500 })).toEqual({
      latched: true,
      captured: false,
    })
    expect(nextMagnetState({ active: true, latched: true, distance: 1000 })).toEqual({
      latched: true,
      captured: false,
    })
  })

  it('limpa o latch quando o Magnet expira', () => {
    expect(nextMagnetState({ active: false, latched: true, distance: 100 })).toEqual({
      latched: false,
      captured: false,
    })
    expect(nextMagnetState({ active: false, latched: true, distance: 10 })).toEqual({
      latched: false,
      captured: false,
    })
    expect(nextMagnetState({ active: false, latched: false, distance: 10 })).toEqual({
      latched: false,
      captured: false,
    })
  })

  it('sinaliza captura dentro do raio de captura (72) com Magnet ativo', () => {
    expect(nextMagnetState({ active: true, latched: true, distance: 72 })).toEqual({
      latched: true,
      captured: true,
    })
    expect(nextMagnetState({ active: true, latched: true, distance: 73 })).toEqual({
      latched: true,
      captured: false,
    })
    expect(nextMagnetState({ active: true, latched: true, distance: 0 })).toEqual({
      latched: true,
      captured: true,
    })
  })

  it('sanitiza distância inválida', () => {
    expect(nextMagnetState({ active: true, latched: false, distance: Number.NaN })).toEqual({
      latched: false,
      captured: false,
    })
    expect(nextMagnetState({ active: true, latched: true, distance: Number.NaN })).toEqual({
      latched: true,
      captured: false,
    })
    expect(nextMagnetState({ active: true, latched: false, distance: -10 })).toEqual({
      latched: false,
      captured: false,
    })
    expect(
      nextMagnetState({ active: true, latched: false, distance: Number.POSITIVE_INFINITY }),
    ).toEqual({ latched: false, captured: false })
  })

  it('aceita tuning customizado', () => {
    expect(
      nextMagnetState(
        { active: true, latched: false, distance: 500 },
        { ...TUNING_MAGNET, magnetRadius: 600 },
      ),
    ).toEqual({ latched: true, captured: false })
    expect(
      nextMagnetState(
        { active: true, latched: true, distance: 100 },
        { ...TUNING_MAGNET, magnetCaptureRadius: 120 },
      ),
    ).toEqual({ latched: true, captured: true })
  })

  it('é puro: mesma entrada devolve o mesmo resultado', () => {
    const input = { active: true, latched: false, distance: 150 }
    const first = nextMagnetState(input)
    const second = nextMagnetState(input)
    expect(first).toEqual(second)
    expect(input).toEqual({ active: true, latched: false, distance: 150 })
  })
})
