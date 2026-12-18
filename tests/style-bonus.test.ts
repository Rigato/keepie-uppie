import { describe, expect, it } from 'vitest'
import { StyleBonusTracker } from '../src/core/style-bonus'
import { TUNING } from '../src/game/tuning'

const W = TUNING.style.windowMs

describe('StyleBonusTracker', () => {
  it('contato com obstáculo dentro da janela vira volley', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteObstacleContact(1000)
    expect(tracker.consumeKick(1000)).toBe('volley')
    expect(tracker.consumeKick(1500)).toBeNull()
  })

  it('quique em parede dentro da janela vira bank', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteWallBounce(1000)
    expect(tracker.consumeKick(1000 + W)).toBe('bank')
  })

  it('eventos expirados são ignorados', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteObstacleContact(1000)
    tracker.noteWallBounce(1000)
    expect(tracker.consumeKick(1000 + W + 1)).toBeNull()
  })

  it('volley tem prioridade sobre bank', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteWallBounce(1000)
    tracker.noteObstacleContact(1100)
    expect(tracker.consumeKick(1200)).toBe('volley')
  })

  it('cada rebote concede no máximo 1 bônus', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteObstacleContact(1000)
    expect(tracker.consumeKick(1100)).toBe('volley')
    expect(tracker.consumeKick(1150)).toBeNull()
    expect(tracker.consumeKick(1200)).toBeNull()

    tracker.noteWallBounce(1300)
    expect(tracker.consumeKick(1400)).toBe('bank')
    expect(tracker.consumeKick(1450)).toBeNull()
  })

  it('novo rebote re-arma', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteWallBounce(1000)
    expect(tracker.consumeKick(1100)).toBe('bank')
    tracker.noteWallBounce(1200)
    expect(tracker.consumeKick(1300)).toBe('bank')
    tracker.noteObstacleContact(1400)
    expect(tracker.consumeKick(1500)).toBe('volley')
  })

  it('reset limpa os eventos pendentes', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteObstacleContact(1000)
    tracker.noteWallBounce(1000)
    tracker.reset()
    expect(tracker.consumeKick(1050)).toBeNull()
  })

  it('aceita janela própria', () => {
    const tracker = new StyleBonusTracker(100)
    tracker.noteObstacleContact(0)
    expect(tracker.consumeKick(100)).toBe('volley')
    tracker.noteObstacleContact(200)
    expect(tracker.consumeKick(301)).toBeNull()
  })

  it('lida com tempos iguais, negativos e inválidos sem quebrar', () => {
    const tracker = new StyleBonusTracker()
    tracker.noteObstacleContact(500)
    expect(tracker.consumeKick(500)).toBe('volley')

    tracker.noteWallBounce(-100)
    expect(tracker.consumeKick(-50)).toBe('bank')

    tracker.noteObstacleContact(1000)
    expect(tracker.consumeKick(999)).toBeNull()
    tracker.reset()

    tracker.noteObstacleContact(Number.NaN)
    tracker.noteWallBounce(Number.POSITIVE_INFINITY)
    expect(tracker.consumeKick(1001)).toBeNull()
    expect(tracker.consumeKick(Number.NaN)).toBeNull()
  })
})
