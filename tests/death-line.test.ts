import { describe, expect, it } from 'vitest'
import { clutchPulse } from '../src/core/clutch'
import { deathLineIntensity, deathLineUrgency } from '../src/core/death-line'
import { TUNING } from '../src/game/tuning'

const D = TUNING.deathLine

describe('deathLineUrgency', () => {
  it('é 0 em repouso: acima de 70% só acende com a bola em queda', () => {
    expect(deathLineUrgency(0, 100)).toBe(0)
    expect(deathLineUrgency(0.5, 100)).toBe(0)
    expect(deathLineUrgency(D.warnRatio, 100)).toBe(0)
    expect(deathLineUrgency(0.95, 0)).toBe(0)
    expect(deathLineUrgency(0.95, -10)).toBe(0)
  })

  it('cresce suavemente de 0 em 70% até 1 na linha de morte', () => {
    expect(deathLineUrgency(1, 100)).toBe(1)
    expect(deathLineUrgency(1.5, 100)).toBe(1)
    const mid = deathLineUrgency(D.warnRatio + (1 - D.warnRatio) / 2, 50)
    expect(mid).toBeCloseTo(0.5, 8)
    let previous = 0
    for (let ratio = D.warnRatio; ratio <= 1.0001; ratio += 0.025) {
      const value = deathLineUrgency(ratio, 200)
      expect(value).toBeGreaterThanOrEqual(previous - 1e-12)
      previous = value
    }
  })

  it('trata entradas inválidas como repouso', () => {
    expect(deathLineUrgency(Number.NaN, 100)).toBe(0)
    expect(deathLineUrgency(0.9, Number.NaN)).toBe(0)
    expect(deathLineUrgency(Number.POSITIVE_INFINITY, 100)).toBe(0)
  })
})

describe('deathLineIntensity', () => {
  it('em repouso usa os valores sutis de TUNING, independentes do relógio', () => {
    for (const nowMs of [0, 250, 1400]) {
      const rest = deathLineIntensity(0.5, 100, nowMs)
      expect(rest.urgency).toBe(0)
      expect(rest.lineAlpha).toBe(D.restLineAlpha)
      expect(rest.glowAlpha).toBe(D.restGlowAlpha)
      expect(rest.glowHeight).toBe(D.restGlowHeight)
    }
    const ascending = deathLineIntensity(0.95, -100, 500)
    expect(ascending.lineAlpha).toBe(D.restLineAlpha)
    expect(ascending.glowAlpha).toBe(D.restGlowAlpha)
    expect(ascending.glowHeight).toBe(D.restGlowHeight)
  })

  it('no pico do pulso (em 100% de queda) atinge os máximos', () => {
    const peakNow = 110 * (Math.PI / 2)
    expect(clutchPulse(peakNow)).toBeCloseTo(1, 10)
    const peak = deathLineIntensity(1, 300, peakNow)
    expect(peak.urgency).toBe(1)
    expect(peak.lineAlpha).toBeCloseTo(D.peakLineAlpha, 10)
    expect(peak.glowAlpha).toBeCloseTo(D.peakGlowAlpha, 10)
    expect(peak.glowHeight).toBeCloseTo(D.peakGlowHeight, 10)
  })

  it('integra o pulso de CLUTCH! na mesma frequência', () => {
    const now = 420
    const pulse = clutchPulse(now)
    const half = deathLineIntensity(D.warnRatio + (1 - D.warnRatio) / 2, 200, now)
    expect(half.urgency).toBeCloseTo(0.5, 8)
    expect(half.lineAlpha).toBeCloseTo(
      D.restLineAlpha + (D.peakLineAlpha - D.restLineAlpha) * 0.5 * pulse,
      10,
    )
    expect(half.glowAlpha).toBeCloseTo(
      D.restGlowAlpha + (D.peakGlowAlpha - D.restGlowAlpha) * 0.5 * pulse,
      10,
    )
    expect(half.glowHeight).toBeCloseTo(
      D.restGlowHeight + (D.peakGlowHeight - D.restGlowHeight) * 0.5,
      10,
    )
  })

  it('é limitada entre os valores de repouso e de pico', () => {
    for (let ratio = 0.7; ratio <= 1.05; ratio += 0.05) {
      for (const now of [0, 110, 220, 330]) {
        const out = deathLineIntensity(ratio, 100, now)
        expect(out.lineAlpha).toBeGreaterThanOrEqual(D.restLineAlpha - 1e-12)
        expect(out.lineAlpha).toBeLessThanOrEqual(D.peakLineAlpha + 1e-12)
        expect(out.glowAlpha).toBeGreaterThanOrEqual(D.restGlowAlpha - 1e-12)
        expect(out.glowAlpha).toBeLessThanOrEqual(D.peakGlowAlpha + 1e-12)
        expect(out.glowHeight).toBeGreaterThanOrEqual(D.restGlowHeight - 1e-12)
        expect(out.glowHeight).toBeLessThanOrEqual(D.peakGlowHeight + 1e-12)
      }
    }
  })

  it('clutchPulse fica na faixa declarada e tolera relógio inválido', () => {
    const min = 2 * TUNING.clutch.pulseMin - 1
    for (const now of [-1000, 0, 110, 5000, Number.NaN]) {
      const pulse = clutchPulse(now)
      expect(pulse).toBeGreaterThanOrEqual(min - 1e-9)
      expect(pulse).toBeLessThanOrEqual(1 + 1e-9)
    }
  })
})
