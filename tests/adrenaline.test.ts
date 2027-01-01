import { describe, expect, it } from 'vitest'
import { adrenalineStreakStep, isAdrenalineActive } from '../src/core/adrenaline'
import { TUNING } from '../src/game/tuning'

describe('isAdrenalineActive', () => {
  it('ativo enquanto endsAt > now', () => {
    expect(isAdrenalineActive(2000, 1000)).toBe(true)
    expect(isAdrenalineActive(1000, 1000)).toBe(false)
    expect(isAdrenalineActive(999, 1000)).toBe(false)
  })

  it('tempos inválidos contam como inativo', () => {
    expect(isAdrenalineActive(Number.NaN, 1000)).toBe(false)
    expect(isAdrenalineActive(2000, Number.NaN)).toBe(false)
    expect(isAdrenalineActive(Number.POSITIVE_INFINITY, 0)).toBe(false)
    expect(isAdrenalineActive(2000, Number.POSITIVE_INFINITY)).toBe(false)
  })
})

describe('adrenalineStreakStep', () => {
  it('inativo devolve o passo base (default 1)', () => {
    expect(adrenalineStreakStep()).toBe(1)
    expect(adrenalineStreakStep(1, false)).toBe(1)
    expect(adrenalineStreakStep(3, false)).toBe(3)
  })

  it('ativo multiplica o passo base pelo passo do tuning (2)', () => {
    expect(adrenalineStreakStep(1, true)).toBe(TUNING.powerup.adrenalineStreakStep)
    expect(adrenalineStreakStep(1, true)).toBe(2)
    expect(adrenalineStreakStep(3, true)).toBe(6)
  })

  it('aceita passo ativo explícito e sanitiza entradas inválidas', () => {
    expect(adrenalineStreakStep(1, true, 3)).toBe(3)
    expect(adrenalineStreakStep(0, true)).toBe(2)
    expect(adrenalineStreakStep(-1, false)).toBe(1)
    expect(adrenalineStreakStep(Number.NaN, true)).toBe(2)
    expect(adrenalineStreakStep(1, true, Number.NaN)).toBe(
      TUNING.powerup.adrenalineStreakStep,
    )
  })
})
