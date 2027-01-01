import { describe, expect, it } from 'vitest'
import { isEmergencySave, StaminaMeter } from '../src/core/stamina'
import { TUNING } from '../src/game/tuning'

const S = TUNING.stamina

describe('isEmergencySave', () => {
  it('ativa a partir do threshold (0.70 por default)', () => {
    expect(isEmergencySave(0.7)).toBe(true)
    expect(isEmergencySave(0.8)).toBe(true)
    expect(isEmergencySave(1)).toBe(true)
    expect(isEmergencySave(0.69)).toBe(false)
  })

  it('trata NaN, negativos e threshold inválido como false', () => {
    expect(isEmergencySave(Number.NaN)).toBe(false)
    expect(isEmergencySave(-0.5)).toBe(false)
    expect(isEmergencySave(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isEmergencySave(0.9, Number.NaN)).toBe(false)
  })

  it('aceita threshold próprio', () => {
    expect(isEmergencySave(0.5, 0.5)).toBe(true)
    expect(isEmergencySave(0.49, 0.5)).toBe(false)
  })
})

describe('StaminaMeter', () => {
  it('começa cheia', () => {
    const meter = new StaminaMeter()
    expect(meter.value).toBe(S.max)
    expect(meter.ratio).toBe(1)
    expect(meter.exhausted).toBe(false)
  })

  it('o custo é aplicado com saldo parcial: o 4º chute esgota', () => {
    const meter = new StaminaMeter()
    // 100 → 70 → 40 → 10 → 0 (10 − 30 zera; o chute ainda conta).
    for (let i = 0; i < 3; i += 1) {
      expect(meter.spendKick()).toEqual({
        blocked: false,
        justExhausted: false,
        emergencySave: false,
      })
      expect(meter.value).toBe(S.max - (i + 1) * S.kickCost)
    }
    expect(meter.value).toBe(10)
    expect(meter.spendKick()).toEqual({
      blocked: false,
      justExhausted: true,
      emergencySave: false,
    })
    expect(meter.value).toBe(0)
    expect(meter.ratio).toBe(0)
    expect(meter.exhausted).toBe(true)
  })

  it('chute durante exaustão é bloqueado e não mexe na barra', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    meter.update(0.3) // 300 ms de 1200 ms → 25% da barra
    expect(meter.value).toBeCloseTo(S.max * 0.25, 5)

    expect(meter.spendKick()).toEqual({
      blocked: true,
      justExhausted: false,
      emergencySave: false,
    })
    expect(meter.value).toBeCloseTo(S.max * 0.25, 5)
    expect(meter.exhausted).toBe(true)
  })

  it('safeguard: exausto com ratio >= 0.70 libera o chute sem resetar a recuperação', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    meter.update(0.3) // 25% da barra, ainda exausto
    const valueBefore = meter.value

    expect(meter.spendKick(S.emergencySaveRatio)).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: true,
    })
    expect(meter.value).toBe(valueBefore)
    expect(meter.exhausted).toBe(true)

    // Recuperação continua de onde estava (300 ms + 300 ms = 600 ms = 50%).
    meter.update(0.3)
    expect(meter.value).toBeCloseTo(S.max * 0.5, 5)
    expect(meter.exhausted).toBe(true)

    // Chute de emergência repetido não altera a barra nem trava a recuperação.
    expect(meter.spendKick(0.9)).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: true,
    })
    expect(meter.value).toBeCloseTo(S.max * 0.5, 5)

    meter.update(0.6)
    expect(meter.value).toBe(S.max)
    expect(meter.exhausted).toBe(false)
  })

  it('safeguard: ratio exatamente 0.70 libera e abaixo de 0.70 continua bloqueado', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()

    expect(meter.spendKick(0.69).blocked).toBe(true)
    expect(meter.spendKick(0.699).blocked).toBe(true)
    expect(meter.spendKick(0.7)).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: true,
    })
    expect(meter.exhausted).toBe(true)
  })

  it('safeguard: fora da exaustão não interfere no gasto normal', () => {
    const meter = new StaminaMeter()
    // Mesmo com ratio de tela alto, o chute normal gasta a barra.
    expect(meter.spendKick(0.95)).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: false,
    })
    expect(meter.value).toBe(S.max - S.kickCost)
  })

  it('default sem argumento não é emergência', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    const spent = meter.spendKick()
    expect(spent).toEqual({ blocked: true, justExhausted: false, emergencySave: false })
    expect(spent.emergencySave).toBe(false)
    expect(meter.exhausted).toBe(true)
  })

  it('fora da exaustão recarrega e satura no máximo', () => {
    const meter = new StaminaMeter()
    meter.spendKick() // 70
    meter.update(0.5) // +24 * 0.5 = +12 → 82
    expect(meter.value).toBeCloseTo(82, 5)

    meter.update(10) // delta grande: satura, sem passar do teto
    expect(meter.value).toBe(S.max)
    expect(meter.ratio).toBe(1)
    expect(meter.exhausted).toBe(false)
  })

  it('durante a exaustão a barra sobe linearmente e termina cheia', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    const half = S.recoverMs / 1000 / 2

    meter.update(half)
    expect(meter.value).toBeCloseTo(S.max / 2, 5)
    expect(meter.exhausted).toBe(true)

    meter.update(half)
    expect(meter.value).toBe(S.max)
    expect(meter.exhausted).toBe(false)
    expect(meter.spendKick()).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: false,
    })
  })

  it('recarregar menos que recoverMs mantém o bloqueio', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()

    meter.update((S.recoverMs - 1) / 1000)
    expect(meter.exhausted).toBe(true)
    expect(meter.value).toBeCloseTo(S.max * ((S.recoverMs - 1) / S.recoverMs), 5)
    expect(meter.spendKick().blocked).toBe(true)
  })

  it('reset limpa valor, exaustão e contador de recarga', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    meter.update(0.2)
    expect(meter.exhausted).toBe(true)

    meter.reset()
    expect(meter.value).toBe(S.max)
    expect(meter.ratio).toBe(1)
    expect(meter.exhausted).toBe(false)
    expect(meter.spendKick()).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: false,
    })
  })

  it('ignora dt inválido e nunca sai de 0..max', () => {
    const meter = new StaminaMeter()
    meter.spendKick() // 70
    for (const dt of [-1, 0, Number.NaN, Number.POSITIVE_INFINITY]) {
      meter.update(dt)
      expect(meter.value).toBe(S.max - S.kickCost)
    }

    for (let i = 0; i < 50; i += 1) {
      meter.update(0.05)
      meter.spendKick()
      expect(meter.value).toBeGreaterThanOrEqual(0)
      expect(meter.value).toBeLessThanOrEqual(S.max)
    }
  })

  it('Adrenaline ativo: não gasta, fica em 100 e limpa a exaustão', () => {
    const meter = new StaminaMeter()
    // Esgota e entra em exaustão antes de ativar.
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    meter.update(0.1)
    expect(meter.exhausted).toBe(true)
    expect(meter.value).toBeLessThan(S.max)

    meter.setAdrenalineActive(true)
    expect(meter.adrenaline).toBe(true)
    expect(meter.value).toBe(S.max)
    expect(meter.exhausted).toBe(false)

    // Chutes repetidos (até na faixa sem safeguard) não custam nada.
    for (let i = 0; i < 10; i += 1) {
      expect(meter.spendKick()).toEqual({
        blocked: false,
        justExhausted: false,
        emergencySave: false,
      })
      expect(meter.value).toBe(S.max)
      expect(meter.exhausted).toBe(false)
    }

    // update mantém a barra cheia mesmo com delta inválido.
    meter.update(0.5)
    expect(meter.value).toBe(S.max)
    meter.update(Number.NaN)
    expect(meter.value).toBe(S.max)

    // Ao desligar, o fluxo normal volta a partir da barra cheia.
    meter.setAdrenalineActive(false)
    expect(meter.adrenaline).toBe(false)
    expect(meter.spendKick()).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: false,
    })
    expect(meter.value).toBe(S.max - S.kickCost)
  })

  it('Adrenaline ativado com a barra zerada recupera na hora e bloqueia exaustão', () => {
    const meter = new StaminaMeter()
    for (let i = 0; i < 4; i += 1) meter.spendKick()
    expect(meter.exhausted).toBe(true)
    meter.setAdrenalineActive(true)
    expect(meter.ratio).toBe(1)
    expect(meter.exhausted).toBe(false)
  })

  it('reset limpa o estado de Adrenaline', () => {
    const meter = new StaminaMeter()
    meter.setAdrenalineActive(true)
    expect(meter.adrenaline).toBe(true)
    meter.reset()
    expect(meter.adrenaline).toBe(false)
    expect(meter.value).toBe(S.max)
    expect(meter.exhausted).toBe(false)
    meter.spendKick()
    expect(meter.value).toBe(S.max - S.kickCost)
  })

  it('aceita configuração própria, sem depender do tuning global', () => {
    const meter = new StaminaMeter({
      max: 10,
      kickCost: 5,
      regenPerSecond: 10,
      recoverMs: 500,
    })
    expect(meter.max).toBe(10)
    expect(meter.spendKick()).toEqual({
      blocked: false,
      justExhausted: false,
      emergencySave: false,
    })
    expect(meter.spendKick()).toEqual({
      blocked: false,
      justExhausted: true,
      emergencySave: false,
    })
    meter.update(0.25)
    expect(meter.value).toBeCloseTo(5, 5)
  })
})
