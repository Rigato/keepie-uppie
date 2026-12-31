import { describe, expect, it } from 'vitest'
import {
  bankRunCoins,
  checkpointMultiplier,
  checkpointPrice,
  formatRunCoinMainLine,
  formatRunCoinSubLine,
  isPitStopEnabled,
  nextCheckpointMeters,
  runCoinsToSettle,
  summarizeRunCoins,
} from '../src/core/checkpoint-shop'
import { TUNING } from '../src/game/tuning'

describe('checkpoint-shop: marcos', () => {
  it('próximo checkpoint avança de 1000 em 1000 m', () => {
    expect(TUNING.checkpoint.intervalMeters).toBe(1000)
    expect(nextCheckpointMeters(0)).toBe(1000)
    expect(nextCheckpointMeters(1)).toBe(2000)
    expect(nextCheckpointMeters(2)).toBe(3000)
    expect(nextCheckpointMeters(3)).toBe(4000)
    expect(nextCheckpointMeters(4)).toBe(5000)
    expect(nextCheckpointMeters(9)).toBe(10_000)
  })

  it('aceita intervalo customizado e sanitiza entradas inválidas', () => {
    expect(nextCheckpointMeters(0, 500)).toBe(500)
    expect(nextCheckpointMeters(2, 250)).toBe(750)
    expect(nextCheckpointMeters(-3)).toBe(1000)
    expect(nextCheckpointMeters(Number.NaN)).toBe(1000)
    expect(nextCheckpointMeters(Number.POSITIVE_INFINITY)).toBe(1000)
    expect(nextCheckpointMeters(1.9)).toBe(2000)
    expect(nextCheckpointMeters(0, 0)).toBe(1000)
    expect(nextCheckpointMeters(0, -100)).toBe(1000)
    expect(nextCheckpointMeters(0, Number.NaN)).toBe(1000)
  })
})

describe('checkpoint-shop: inflação de preços', () => {
  it('multiplicador por índice: 1.0 fora da run, tabela até CP5 e linear depois', () => {
    expect(checkpointMultiplier(0)).toBe(1)
    expect(checkpointMultiplier(-1)).toBe(1)
    expect(checkpointMultiplier(Number.NaN)).toBe(1)
    expect(checkpointMultiplier(1)).toBe(1.25)
    expect(checkpointMultiplier(2)).toBe(1.5)
    expect(checkpointMultiplier(3)).toBe(1.8)
    expect(checkpointMultiplier(4)).toBe(2.1)
    expect(checkpointMultiplier(5)).toBe(2.5)
    expect(checkpointMultiplier(6)).toBeCloseTo(2.9, 10)
    expect(checkpointMultiplier(7)).toBeCloseTo(3.3, 10)
    expect(checkpointMultiplier(12)).toBeCloseTo(2.5 + 7 * 0.4, 10)
  })

  it('arredonda o preço para múltiplo de 5 (Math.round((base*mult)/5)*5)', () => {
    expect(checkpointPrice(60, 1)).toBe(75) // 60 × 1.25 = 75
    expect(checkpointPrice(125, 1)).toBe(155) // 156.25 → 155
    expect(checkpointPrice(75, 2)).toBe(115) // 112.5 → 115 (half-up)
    expect(checkpointPrice(140, 3)).toBe(250) // 252 → 250
    expect(checkpointPrice(100, 4)).toBe(210) // 210
    expect(checkpointPrice(60, 5)).toBe(150) // 150
    expect(checkpointPrice(60, 6)).toBe(175) // 174 → 175
    expect(checkpointPrice(100, 7)).toBe(330) // 330
  })

  it('índice 0 devolve o preço base; base inválida vira 0', () => {
    expect(checkpointPrice(125, 0)).toBe(125)
    expect(checkpointPrice(60, -2)).toBe(60)
    expect(checkpointPrice(60, Number.NaN)).toBe(60)
    expect(checkpointPrice(Number.NaN, 1)).toBe(0)
    expect(checkpointPrice(Number.POSITIVE_INFINITY, 1)).toBe(0)
    expect(checkpointPrice(-50, 1)).toBe(0)
  })

  it('Pit-Stop habilitado apenas em run normal (desabilitado no DAILY)', () => {
    expect(isPitStopEnabled(false)).toBe(true)
    expect(isPitStopEnabled(true)).toBe(false)
  })
})

describe('checkpoint-shop: contabilidade de moedas', () => {
  it('credita no Pit-Stop apenas o delta ainda não banqueado', () => {
    const first = bankRunCoins(1000, 600, 0)
    expect(first).toEqual({ savedTotalCoins: 1600, bankedRunCoins: 600 })

    const second = bankRunCoins(first.savedTotalCoins, 1100, first.bankedRunCoins)
    expect(second).toEqual({ savedTotalCoins: 2100, bankedRunCoins: 1100 })
  })

  it('GAME OVER liquida só o que falta e nunca duplica após Pit-Stop', () => {
    const afterShop1 = bankRunCoins(1000, 600, 0)
    // O jogador continua e chega a 1100 moedas; segundo Pit-Stop.
    const afterShop2 = bankRunCoins(afterShop1.savedTotalCoins, 1100, afterShop1.bankedRunCoins)
    // GAME OVER com o mesmo total já banqueado: nada a somar.
    expect(runCoinsToSettle(1100, afterShop2.bankedRunCoins)).toBe(0)
    expect(afterShop2.savedTotalCoins + runCoinsToSettle(1100, 1100)).toBe(1000 + 1100)

    // Sem Pit-Stop: o GAME OVER soma toda a run.
    expect(runCoinsToSettle(400, 0)).toBe(400)
    expect(1000 + runCoinsToSettle(400, 0)).toBe(1400)

    // Pit-Stop em 600 e fim de run em 900: só os 300 restantes entram.
    const mid = bankRunCoins(1000, 600, 0)
    expect(mid.savedTotalCoins).toBe(1600)
    expect(runCoinsToSettle(900, mid.bankedRunCoins)).toBe(300)
    expect(mid.savedTotalCoins + runCoinsToSettle(900, mid.bankedRunCoins)).toBe(1000 + 900)
  })

  it('é idempotente e nunca perde moedas em bordas inválidas', () => {
    const once = bankRunCoins(500, 250, 0)
    const twice = bankRunCoins(once.savedTotalCoins, 250, once.bankedRunCoins)
    expect(twice).toEqual({ savedTotalCoins: 750, bankedRunCoins: 250 })

    // banked > run: nada a creditar e o banco não regride.
    expect(runCoinsToSettle(100, 300)).toBe(0)
    expect(bankRunCoins(800, 100, 300)).toEqual({
      savedTotalCoins: 800,
      bankedRunCoins: 300,
    })

    // Entradas inválidas/negativas tratadas como 0.
    expect(runCoinsToSettle(Number.NaN, 100)).toBe(0)
    expect(runCoinsToSettle(100, -50)).toBe(100)
    expect(bankRunCoins(-10, -5, -1)).toEqual({ savedTotalCoins: 0, bankedRunCoins: 0 })
  })
})

describe('checkpoint-shop: resumo financeiro da run (B4)', () => {
  it('sem gasto: net = earned e finalBank preservado', () => {
    expect(summarizeRunCoins(400, 0, 1400)).toEqual({
      earned: 400,
      spent: 0,
      net: 400,
      finalBank: 1400,
    })
    expect(summarizeRunCoins(0, 0, 0)).toEqual({
      earned: 0,
      spent: 0,
      net: 0,
      finalBank: 0,
    })
  })

  it('com gasto: net = earned - spent, inclusive negativo', () => {
    expect(summarizeRunCoins(600, 95, 1605)).toEqual({
      earned: 600,
      spent: 95,
      net: 505,
      finalBank: 1605,
    })
    expect(summarizeRunCoins(100, 250, 750)).toEqual({
      earned: 100,
      spent: 250,
      net: -150,
      finalBank: 750,
    })
    expect(summarizeRunCoins(95, 95, 1000)).toEqual({
      earned: 95,
      spent: 95,
      net: 0,
      finalBank: 1000,
    })
  })

  it('sanitiza entradas inválidas/negativas (floor/clamp >= 0)', () => {
    expect(summarizeRunCoins(-50, -10, -5)).toEqual({
      earned: 0,
      spent: 0,
      net: 0,
      finalBank: 0,
    })
    expect(
      summarizeRunCoins(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
    ).toEqual({ earned: 0, spent: 0, net: 0, finalBank: 0 })
    expect(summarizeRunCoins(120.9, 20.7, 300.4)).toEqual({
      earned: 120,
      spent: 20,
      net: 100,
      finalBank: 300,
    })
  })

  it('formata linha principal e sublinha em inglês', () => {
    const spent = summarizeRunCoins(600, 95, 1605)
    expect(formatRunCoinMainLine(spent)).toBe('+600 EARNED · -95 SPENT')
    expect(formatRunCoinSubLine(spent)).toBe('NET +505 · BANK 1605')

    const noSpent = summarizeRunCoins(400, 0, 1400)
    expect(formatRunCoinMainLine(noSpent)).toBe('+400 COINS')
    expect(formatRunCoinSubLine(noSpent)).toBe('BANK 1400')

    const negative = summarizeRunCoins(60, 95, 965)
    expect(formatRunCoinMainLine(negative)).toBe('+60 EARNED · -95 SPENT')
    expect(formatRunCoinSubLine(negative)).toBe('NET -35 · BANK 965')

    const zero = summarizeRunCoins(0, 0, 0)
    expect(formatRunCoinMainLine(zero)).toBe('+0 COINS')
    expect(formatRunCoinSubLine(zero)).toBe('BANK 0')

    const netZero = summarizeRunCoins(95, 95, 1000)
    expect(formatRunCoinMainLine(netZero)).toBe('+95 EARNED · -95 SPENT')
    expect(formatRunCoinSubLine(netZero)).toBe('NET +0 · BANK 1000')
  })
})
