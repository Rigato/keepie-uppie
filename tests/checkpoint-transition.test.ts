import { describe, expect, it } from 'vitest'
import {
  checkpointBannerText,
  checkpointTransitionProgress,
  checkpointTransitionTimeScale,
  isCheckpointTransitionComplete,
} from '../src/core/checkpoint-transition'
import { TUNING } from '../src/game/tuning'

describe('checkpointTransitionProgress', () => {
  it('vai de 0 a 1 e clampa além do fim', () => {
    expect(checkpointTransitionProgress(0, 550)).toBe(0)
    expect(checkpointTransitionProgress(275, 550)).toBeCloseTo(0.5, 6)
    expect(checkpointTransitionProgress(550, 550)).toBe(1)
    expect(checkpointTransitionProgress(1000, 550)).toBe(1)
  })

  it('usa a duração default do tuning', () => {
    expect(checkpointTransitionProgress(0)).toBe(0)
    expect(checkpointTransitionProgress(TUNING.checkpoint.transitionMs)).toBe(1)
    expect(checkpointTransitionProgress(TUNING.checkpoint.transitionMs / 2)).toBeCloseTo(0.5, 6)
  })

  it('sanitiza entradas inválidas', () => {
    expect(checkpointTransitionProgress(-10, 550)).toBe(0)
    expect(checkpointTransitionProgress(Number.NaN, 550)).toBe(0)
    expect(checkpointTransitionProgress(100, 0)).toBe(1)
    expect(checkpointTransitionProgress(100, -5)).toBe(1)
    expect(checkpointTransitionProgress(100, Number.NaN)).toBe(1)
    expect(checkpointTransitionProgress(100, Number.POSITIVE_INFINITY)).toBe(1)
    expect(checkpointTransitionProgress(Number.POSITIVE_INFINITY, 550)).toBe(1)
    expect(checkpointTransitionProgress(Number.NaN, Number.NaN)).toBe(1)
  })
})

describe('checkpointTransitionTimeScale', () => {
  it('começa em 1 e termina em minScale', () => {
    expect(checkpointTransitionTimeScale(0, 550, 0.18)).toBe(1)
    expect(checkpointTransitionTimeScale(550, 550, 0.18)).toBeCloseTo(0.18, 6)
    expect(checkpointTransitionTimeScale(1000, 550, 0.18)).toBeCloseTo(0.18, 6)
  })

  it('usa os defaults do tuning', () => {
    const duration = TUNING.checkpoint.transitionMs
    const minScale = TUNING.checkpoint.transitionMinTimeScale
    expect(checkpointTransitionTimeScale(0)).toBe(1)
    expect(checkpointTransitionTimeScale(duration)).toBeCloseTo(minScale, 6)
    expect(checkpointTransitionTimeScale(duration / 2)).toBeGreaterThan(minScale)
    expect(checkpointTransitionTimeScale(duration / 2)).toBeLessThan(1)
  })

  it('é monotônica decrescente e fica em [minScale, 1]', () => {
    const duration = 550
    const minScale = 0.18
    let previous = Number.POSITIVE_INFINITY
    for (let i = 0; i <= 22; i++) {
      const value = checkpointTransitionTimeScale((duration * i) / 22, duration, minScale)
      expect(value).toBeGreaterThanOrEqual(minScale - 1e-9)
      expect(value).toBeLessThanOrEqual(1)
      expect(value).toBeLessThanOrEqual(previous + 1e-9)
      previous = value
    }
  })

  it('sanitiza minScale fora de (0, 1] e inválidos', () => {
    expect(checkpointTransitionTimeScale(550, 550, 2)).toBe(1)
    expect(checkpointTransitionTimeScale(275, 550, 0)).toBeGreaterThan(0)
    expect(checkpointTransitionTimeScale(550, 550, -1)).toBeCloseTo(
      TUNING.checkpoint.transitionMinTimeScale,
      6,
    )
    expect(checkpointTransitionTimeScale(550, 550, Number.NaN)).toBeCloseTo(
      TUNING.checkpoint.transitionMinTimeScale,
      6,
    )
  })
})

describe('isCheckpointTransitionComplete', () => {
  it('completa em elapsed >= duration', () => {
    expect(isCheckpointTransitionComplete(0, 550)).toBe(false)
    expect(isCheckpointTransitionComplete(549.9, 550)).toBe(false)
    expect(isCheckpointTransitionComplete(550, 550)).toBe(true)
    expect(isCheckpointTransitionComplete(600, 550)).toBe(true)
  })

  it('usa o default do tuning e sanitiza inválidos', () => {
    expect(isCheckpointTransitionComplete(TUNING.checkpoint.transitionMs)).toBe(true)
    expect(isCheckpointTransitionComplete(TUNING.checkpoint.transitionMs - 1)).toBe(false)
    expect(isCheckpointTransitionComplete(0, 0)).toBe(true)
    expect(isCheckpointTransitionComplete(0, Number.NaN)).toBe(true)
    expect(isCheckpointTransitionComplete(Number.NaN, 550)).toBe(false)
  })
})

describe('checkpointBannerText', () => {
  it('formata o banner exato em inglês', () => {
    expect(checkpointBannerText(1000)).toBe('CHECKPOINT 1000m · PIT STOP')
    expect(checkpointBannerText(2000)).toBe('CHECKPOINT 2000m · PIT STOP')
  })

  it('arredonda e sanitiza inválidos para 0', () => {
    expect(checkpointBannerText(1999.6)).toBe('CHECKPOINT 2000m · PIT STOP')
    expect(checkpointBannerText(-50)).toBe('CHECKPOINT 0m · PIT STOP')
    expect(checkpointBannerText(Number.NaN)).toBe('CHECKPOINT 0m · PIT STOP')
    expect(checkpointBannerText(Number.POSITIVE_INFINITY)).toBe('CHECKPOINT 0m · PIT STOP')
  })
})
