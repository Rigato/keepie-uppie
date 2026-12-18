import { describe, expect, it } from 'vitest'
import { CoinChainPitch, kickPitchForStreak, PENTATONIC_MAJOR } from '../src/core/music-scale'
import { TUNING } from '../src/game/tuning'

const M = TUNING.music

describe('PENTATONIC_MAJOR', () => {
  it('tem a escala exata', () => {
    expect([...PENTATONIC_MAJOR]).toEqual([1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2])
  })
})

describe('CoinChainPitch', () => {
  it('a primeira coleta toca 1 e dentro da janela sobe a escala', () => {
    const chain = new CoinChainPitch()
    expect(chain.next(0)).toBe(1)
    expect(chain.next(100)).toBe(9 / 8)
    expect(chain.next(200)).toBe(5 / 4)
    expect(chain.next(300)).toBe(3 / 2)
    expect(chain.next(400)).toBe(5 / 3)
    expect(chain.next(500)).toBe(2)
  })

  it('satura em +1 oitava (2) no teto', () => {
    const chain = new CoinChainPitch()
    for (let i = 0; i < 10; i += 1) {
      expect(chain.next(i * 100)).toBe(i < 6 ? PENTATONIC_MAJOR[i] : 2)
    }
  })

  it('gap maior que a janela reseta para o primeiro degrau', () => {
    const chain = new CoinChainPitch()
    expect(chain.next(0)).toBe(1)
    expect(chain.next(100)).toBe(9 / 8)
    expect(chain.next(100 + M.coinChainWindowMs)).toBe(5 / 4)
    expect(chain.next(100 + M.coinChainWindowMs + M.coinChainWindowMs + 1)).toBe(1)
    expect(chain.next(100 + 2 * M.coinChainWindowMs + 2)).toBe(9 / 8)
  })

  it('reset zera a sequência', () => {
    const chain = new CoinChainPitch()
    chain.next(0)
    chain.next(100)
    chain.reset()
    expect(chain.next(200)).toBe(1)
  })

  it('tempos iguais, negativos e inválidos são seguros', () => {
    const chain = new CoinChainPitch()
    expect(chain.next(-200)).toBe(1)
    expect(chain.next(-200)).toBe(9 / 8)
    expect(chain.next(-150)).toBe(5 / 4)

    chain.reset()
    chain.next(500)
    expect(chain.next(499)).toBe(1)
    expect(chain.next(Number.NaN)).toBe(1)
  })
})

describe('kickPitchForStreak', () => {
  it('streak <= 0 devolve 1', () => {
    expect(kickPitchForStreak(0)).toBe(1)
    expect(kickPitchForStreak(-3)).toBe(1)
    expect(kickPitchForStreak(Number.NaN)).toBe(1)
  })

  it('sobe por passo e satura em 1 + max no onFireAt', () => {
    expect(kickPitchForStreak(1)).toBeCloseTo(1 + M.kickPitchStep, 10)
    expect(kickPitchForStreak(2)).toBeCloseTo(1 + 2 * M.kickPitchStep, 10)
    expect(kickPitchForStreak(TUNING.streak.onFireAt)).toBeCloseTo(1 + M.kickPitchMax, 10)
    expect(kickPitchForStreak(TUNING.streak.onFireAt * 5)).toBeCloseTo(1 + M.kickPitchMax, 10)
    expect(kickPitchForStreak(1000)).toBeLessThanOrEqual(1 + M.kickPitchMax)
  })

  it('respeita parâmetros próprios', () => {
    expect(kickPitchForStreak(2, 4, 0.05, 0.1)).toBeCloseTo(1.1, 10)
    expect(kickPitchForStreak(4, 4, 0.05, 0.3)).toBeCloseTo(1.2, 10)
    expect(kickPitchForStreak(10, 4, 0.05, 0.3)).toBeCloseTo(1.2, 10)
  })
})
