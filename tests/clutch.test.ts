import { describe, expect, it } from 'vitest'
import { clutchZoneAlpha, isClutchZone } from '../src/core/clutch'
import { TUNING } from '../src/game/tuning'

const C = TUNING.clutch

describe('isClutchZone', () => {
  it('é verdadeiro somente com bola em queda e ratio >= 0.80', () => {
    expect(isClutchZone(0.8, 100)).toBe(true)
    expect(isClutchZone(0.95, 1)).toBe(true)
    expect(isClutchZone(1, 500)).toBe(true)
  })

  it('limites 0.79 / 0.80', () => {
    expect(isClutchZone(0.7999, 100)).toBe(false)
    expect(isClutchZone(0.79, 100)).toBe(false)
    expect(isClutchZone(0.8, 100)).toBe(true)
  })

  it('vy <= 0 não é clutch', () => {
    expect(isClutchZone(0.9, 0)).toBe(false)
    expect(isClutchZone(0.9, -10)).toBe(false)
    expect(isClutchZone(0.9, -1)).toBe(false)
  })

  it('trata valores inválidos como false', () => {
    expect(isClutchZone(Number.NaN, 100)).toBe(false)
    expect(isClutchZone(0.9, Number.NaN)).toBe(false)
    expect(isClutchZone(0.9, Number.POSITIVE_INFINITY)).toBe(false)
  })

  it('aceita zoneRatio próprio', () => {
    expect(isClutchZone(0.6, 10, 0.6)).toBe(true)
    expect(isClutchZone(0.59, 10, 0.6)).toBe(false)
  })
})

describe('clutchZoneAlpha', () => {
  it('é 0 abaixo da zona', () => {
    expect(clutchZoneAlpha(0)).toBe(0)
    expect(clutchZoneAlpha(0.5)).toBe(0)
    expect(clutchZoneAlpha(0.7999)).toBe(0)
  })

  it('começa em 0 na zonaRatio e sobe linearmente até maxAlpha em 1.0', () => {
    expect(clutchZoneAlpha(C.zoneRatio)).toBe(0)
    expect(clutchZoneAlpha(0.9)).toBeCloseTo(C.pulseMaxAlpha * 0.5, 10)
    expect(clutchZoneAlpha(1)).toBeCloseTo(C.pulseMaxAlpha, 10)
  })

  it('é crescente e clampado a [0, maxAlpha]', () => {
    const samples = [0.8, 0.85, 0.9, 0.95, 1]
    for (let i = 1; i < samples.length; i += 1) {
      expect(clutchZoneAlpha(samples[i])).toBeGreaterThanOrEqual(clutchZoneAlpha(samples[i - 1]))
    }
    expect(clutchZoneAlpha(1.5)).toBe(C.pulseMaxAlpha)
    expect(clutchZoneAlpha(2)).toBeCloseTo(C.pulseMaxAlpha, 10)
  })

  it('aceita zoneRatio e maxAlpha próprios e ignora inválidos', () => {
    expect(clutchZoneAlpha(0.8, 0.6, 0.5)).toBeCloseTo(0.25, 10)
    expect(clutchZoneAlpha(0.5, 0.6, 0.5)).toBe(0)
    expect(clutchZoneAlpha(Number.NaN)).toBe(0)
  })
})
