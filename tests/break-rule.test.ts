import { describe, expect, it } from 'vitest'
import {
  breakThresholdFor,
  resolveBreakableVariant,
  shouldShatterBreakable,
} from '../src/core/break-rule'
import { TUNING } from '../src/game/tuning'

const { breakSpeed, vaultBreakSpeed, reinforcedBreakSpeed } = TUNING.obstacle

describe('resolveBreakableVariant', () => {
  it('mapeia variantes conhecidas e trata desconhecidas como normal', () => {
    expect(resolveBreakableVariant('reinforced')).toBe('reinforced')
    expect(resolveBreakableVariant('vault')).toBe('vault')
    expect(resolveBreakableVariant(undefined)).toBe('normal')
    expect(resolveBreakableVariant('outra')).toBe('normal')
  })
})

describe('breakThresholdFor', () => {
  it('usa o limiar de cada variante do tuning', () => {
    expect(breakThresholdFor(undefined)).toBe(breakSpeed)
    expect(breakThresholdFor('normal')).toBe(breakSpeed)
    expect(breakThresholdFor('vault')).toBe(vaultBreakSpeed)
    expect(breakThresholdFor('reinforced')).toBe(reinforcedBreakSpeed)
  })
})

describe('shouldShatterBreakable fora do Fever', () => {
  it('normal exige breakSpeed', () => {
    expect(shouldShatterBreakable(undefined, breakSpeed - 1, false)).toBe(false)
    expect(shouldShatterBreakable(undefined, breakSpeed, false)).toBe(true)
    expect(shouldShatterBreakable(undefined, breakSpeed + 1, false)).toBe(true)
  })

  it('vault exige vaultBreakSpeed', () => {
    expect(shouldShatterBreakable('vault', vaultBreakSpeed - 1, false)).toBe(false)
    expect(shouldShatterBreakable('vault', vaultBreakSpeed, false)).toBe(true)
    expect(shouldShatterBreakable('vault', vaultBreakSpeed + 1, false)).toBe(true)
  })

  it('reinforced exige reinforcedBreakSpeed', () => {
    expect(shouldShatterBreakable('reinforced', reinforcedBreakSpeed - 1, false)).toBe(false)
    expect(shouldShatterBreakable('reinforced', reinforcedBreakSpeed, false)).toBe(true)
    expect(shouldShatterBreakable('reinforced', reinforcedBreakSpeed + 1, false)).toBe(true)
  })

  it('respeita breakSpeed próprio do spec quando informado', () => {
    expect(shouldShatterBreakable('normal', 1200, false, 1000)).toBe(true)
    expect(shouldShatterBreakable('normal', 900, false, 1000)).toBe(false)
    expect(shouldShatterBreakable('vault', 1400, false, 1500)).toBe(false)
  })
})

describe('shouldShatterBreakable no Fever', () => {
  it('normal quebra com qualquer velocidade, inclusive 0', () => {
    expect(shouldShatterBreakable(undefined, 0, true)).toBe(true)
    expect(shouldShatterBreakable('normal', 0, true)).toBe(true)
    expect(shouldShatterBreakable(undefined, breakSpeed - 1, true)).toBe(true)
  })

  it('vault quebra com qualquer velocidade, inclusive 0', () => {
    expect(shouldShatterBreakable('vault', 0, true)).toBe(true)
    expect(shouldShatterBreakable('vault', vaultBreakSpeed - 1, true)).toBe(true)
  })

  it('reinforced continua exigindo 2400 no Fever', () => {
    expect(shouldShatterBreakable('reinforced', 0, true)).toBe(false)
    expect(shouldShatterBreakable('reinforced', reinforcedBreakSpeed - 1, true)).toBe(false)
    expect(shouldShatterBreakable('reinforced', reinforcedBreakSpeed, true)).toBe(true)
  })
})

describe('shouldShatterBreakable com Wrecking Ball', () => {
  const variants = [undefined, 'normal', 'vault', 'reinforced'] as const

  it('todas as variantes quebram em qualquer velocidade, inclusive 0', () => {
    for (const variant of variants) {
      for (const speed of [0, 1, 100, 900, breakSpeed, reinforcedBreakSpeed]) {
        expect(shouldShatterBreakable(variant, speed, false, undefined, true)).toBe(true)
      }
    }
  })

  it('sem wreckingBallActive, o limiar por variante continua valendo', () => {
    for (const variant of variants) {
      expect(
        shouldShatterBreakable(variant, 0, false, undefined, false),
      ).toBe(false)
    }
    expect(shouldShatterBreakable('normal', breakSpeed - 1, false, undefined, false)).toBe(false)
    expect(shouldShatterBreakable('vault', vaultBreakSpeed - 1, false, undefined, false)).toBe(false)
    expect(
      shouldShatterBreakable('reinforced', reinforcedBreakSpeed - 1, false, undefined, false),
    ).toBe(false)
  })

  it('ignora breakSpeedOverride e também vale junto com Fever', () => {
    expect(shouldShatterBreakable('reinforced', 10, false, 99999, true)).toBe(true)
    expect(shouldShatterBreakable('reinforced', 10, true, 99999, true)).toBe(true)
    expect(shouldShatterBreakable('reinforced', 10, true, 99999, false)).toBe(false)
  })
})

describe('shouldShatterBreakable com SNIPER SHOT', () => {
  const variants = [undefined, 'normal', 'vault', 'reinforced'] as const

  it('todas as variantes quebram em qualquer velocidade durante o voo do Aimed', () => {
    for (const variant of variants) {
      for (const speed of [0, 1, 100, breakSpeed - 1, reinforcedBreakSpeed - 1]) {
        expect(shouldShatterBreakable(variant, speed, false, undefined, false, true)).toBe(true)
      }
    }
  })

  it('sem sniperShotActive, o limiar por variante continua valendo', () => {
    for (const variant of variants) {
      expect(
        shouldShatterBreakable(variant, 0, false, undefined, false, false),
      ).toBe(false)
    }
    expect(shouldShatterBreakable('reinforced', reinforcedBreakSpeed, false, undefined, false, false)).toBe(true)
  })

  it('é aditivo ao Wrecking Ball (ambos forçam a quebra)', () => {
    expect(shouldShatterBreakable('reinforced', 10, false, 99999, true, true)).toBe(true)
    expect(shouldShatterBreakable('vault', 10, true, 99999, false, true)).toBe(true)
  })
})
