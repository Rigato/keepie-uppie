import { describe, expect, it } from 'vitest'
import { StreakTracker, kickBoostFor, labelForCount } from '../src/core/streak'
import { TUNING } from '../src/game/tuning'

describe('labelForCount', () => {
  it('respeita os marcos do tuning', () => {
    expect(labelForCount(TUNING.streak.niceAt - 1)).toBeNull()
    expect(labelForCount(TUNING.streak.niceAt)).toBe('NICE')
    expect(labelForCount(TUNING.streak.greatAt)).toBe('GREAT')
    expect(labelForCount(TUNING.streak.onFireAt)).toBe('ON FIRE')
    expect(labelForCount(TUNING.streak.onFireAt + 50)).toBe('ON FIRE')
  })
})

describe('kickBoostFor', () => {
  it('cresce 0,5% por chute até o teto de 5%', () => {
    expect(kickBoostFor(0)).toBeCloseTo(0, 10)
    expect(kickBoostFor(3)).toBeCloseTo(0.015, 10)
    expect(kickBoostFor(6)).toBeCloseTo(0.03, 10)
    expect(kickBoostFor(10)).toBeCloseTo(0.05, 10)
    expect(kickBoostFor(50)).toBeCloseTo(0.05, 10)
  })

  it('trata contagem negativa como zero', () => {
    expect(kickBoostFor(-1)).toBeCloseTo(0, 10)
    expect(kickBoostFor(-50)).toBeCloseTo(0, 10)
  })
})

describe('StreakTracker', () => {
  it('sobe um por chute limpo e anuncia só o marco cruzado', () => {
    const tracker = new StreakTracker()
    const labels: Array<string | null> = []
    for (let i = 0; i < TUNING.streak.onFireAt; i += 1) {
      labels.push(tracker.registerKick().label)
    }
    expect(tracker.count).toBe(TUNING.streak.onFireAt)
    expect(labels.filter(Boolean)).toEqual(['NICE', 'GREAT', 'ON FIRE'])
  })

  it('quebra para zero no whiff', () => {
    const tracker = new StreakTracker()
    tracker.registerKick()
    tracker.registerKick()
    tracker.registerWhiff()
    expect(tracker.count).toBe(0)
    expect(tracker.registerKick().count).toBe(1)
  })

  it('passo 2 (Adrenaline) cruza marcos em vez de exigir igualdade', () => {
    const tracker = new StreakTracker()
    const { niceAt, greatAt, onFireAt } = TUNING.streak
    expect(onFireAt).toBeGreaterThan(greatAt)
    expect(greatAt).toBeGreaterThan(niceAt)

    // 2 → 4 cruza NICE (3); 4 → 6 cruza GREAT (6).
    expect(tracker.registerKick(2)).toEqual({ count: 2, label: null, feverStarted: false })
    expect(tracker.registerKick(2)).toEqual({ count: 4, label: 'NICE', feverStarted: false })
    expect(tracker.registerKick(2)).toEqual({ count: 6, label: 'GREAT', feverStarted: false })
    expect(tracker.registerKick(2)).toEqual({ count: 8, label: null, feverStarted: false })
    // 8 → 10 cruza ON FIRE (10) e inicia a febre.
    expect(tracker.registerKick(2)).toEqual({ count: 10, label: 'ON FIRE', feverStarted: true })
    // Kicks seguintes acima do marco não re-disparam label nem febre.
    expect(tracker.registerKick(2)).toEqual({ count: 12, label: null, feverStarted: false })
    expect(tracker.registerKick(2)).toEqual({ count: 14, label: null, feverStarted: false })
  })

  it('passo 2 cruzando um marco ímpar (9 → 11) dispara o marco sem re-disparar depois', () => {
    const tracker = new StreakTracker()
    for (const _ of Array(9)) tracker.registerKick()
    expect(tracker.count).toBe(9)
    expect(tracker.registerKick(2)).toEqual({
      count: 11,
      label: 'ON FIRE',
      feverStarted: true,
    })
    expect(tracker.registerKick(2)).toEqual({ count: 13, label: null, feverStarted: false })
  })

  it('passo 2 renova a febre ao cruzar o próximo múltiplo de ON FIRE', () => {
    const tracker = new StreakTracker()
    const { onFireAt } = TUNING.streak
    for (let i = 0; i < onFireAt * 2 - 1; i += 1) tracker.registerKick()
    expect(tracker.count).toBe(onFireAt * 2 - 1)
    expect(tracker.registerKick(2)).toEqual({
      count: onFireAt * 2 + 1,
      label: null,
      feverStarted: true,
    })
  })

  it('passo inválido ou ≤ 0 cai para 1', () => {
    const tracker = new StreakTracker()
    expect(tracker.registerKick(0).count).toBe(1)
    expect(tracker.registerKick(-3).count).toBe(2)
    expect(tracker.registerKick(Number.NaN).count).toBe(3)
    expect(tracker.registerKick(3).count).toBe(6)
  })

  it('inicia febre no ON FIRE e renova nos múltiplos', () => {
    const tracker = new StreakTracker()
    for (let i = 0; i < TUNING.streak.onFireAt - 1; i += 1) {
      expect(tracker.registerKick().feverStarted).toBe(false)
    }
    expect(tracker.registerKick().feverStarted).toBe(true)

    for (let i = TUNING.streak.onFireAt + 1; i < TUNING.streak.onFireAt * 2; i += 1) {
      expect(tracker.registerKick().feverStarted).toBe(false)
    }
    expect(tracker.registerKick().feverStarted).toBe(true)
  })
})
