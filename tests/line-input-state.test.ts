import { describe, expect, it } from 'vitest'
import { LineInputState } from '../src/core/line-input-state'
import { lineLength } from '../src/core/line-kick'
import { TUNING } from '../src/game/tuning'

const L = TUNING.line
const W = TUNING.world
const bounds = { width: W.width, height: W.height }
const at = (x: number, y: number) => ({ x, y })

/** Linha horizontal já armada, com dono 1. */
function armed(length = 100, y = 500, pointerId = 1): LineInputState {
  const state = new LineInputState(bounds)
  state.begin(pointerId, at(100, y))
  state.move(pointerId, at(100 + length, y))
  return state
}

describe('LineInputState — dono e substituição', () => {
  it('novo begin apaga a linha anterior e troca o dono', () => {
    const state = armed()
    const before = state.getSegment()
    expect(before).toEqual({ ax: 100, ay: 500, bx: 200, by: 500 })

    state.begin(2, at(300, 800))
    expect(state.getSegment()).toEqual({ ax: 300, ay: 800, bx: 300, by: 800 })
    expect(state.isOwner(1)).toBe(false)
    expect(state.isOwner(2)).toBe(true)
    expect(state.isDrawing()).toBe(true)
    expect(state.isActive()).toBe(false)
  })

  it('move só responde ao dono', () => {
    const state = armed()
    state.move(2, at(400, 500))
    expect(state.getSegment()?.bx).toBe(200)

    state.move(1, at(250, 500))
    expect(state.getSegment()?.bx).toBe(250)
  })

  it('end de outro ponteiro é ignorado; o do dono mantém a linha armada', () => {
    const state = armed()
    state.end(2)
    expect(state.isDrawing()).toBe(true)
    expect(state.isOwner(1)).toBe(true)

    state.end(1)
    expect(state.hasLine()).toBe(true)
    expect(state.isActive()).toBe(true)
    expect(state.isDrawing()).toBe(false)
    expect(state.isOwner(1)).toBe(false)
    expect(state.getSegment()).toEqual({ ax: 100, ay: 500, bx: 200, by: 500 })

    // Depois de soltar, moves do antigo dono não mexem mais na linha.
    state.move(1, at(400, 500))
    expect(state.getSegment()?.bx).toBe(200)
  })
})

describe('LineInputState — comprimento e limites', () => {
  it('só fica ativa a partir do comprimento mínimo', () => {
    const state = new LineInputState(bounds)
    state.begin(1, at(100, 500))

    state.move(1, at(100 + L.minLength - 1, 500))
    expect(lineLength(state.getSegment()!)).toBeLessThan(L.minLength)
    expect(state.isActive()).toBe(false)

    state.move(1, at(100 + L.minLength, 500))
    expect(lineLength(state.getSegment()!)).toBeCloseTo(L.minLength, 5)
    expect(state.isActive()).toBe(true)
  })

  it('corta o arrasto no comprimento máximo sem passar dele', () => {
    const state = armed()
    state.move(1, at(100 + L.maxLength * 3, 500))
    const segment = state.getSegment()!
    expect(lineLength(segment)).toBeCloseTo(L.maxLength, 5)
    expect(segment.ax).toBe(100)
    expect(segment.bx).toBeCloseTo(100 + L.maxLength, 5)
    expect(segment.by).toBeCloseTo(500, 5)
  })

  it('mantém âncora e endpoint dentro da tela', () => {
    const state = new LineInputState(bounds)
    state.begin(1, at(-30, -20))
    expect(state.getSegment()).toEqual({ ax: 0, ay: 0, bx: 0, by: 0 })

    state.move(1, at(900, 2000))
    const segment = state.getSegment()!
    expect(segment.bx).toBeLessThanOrEqual(bounds.width)
    expect(segment.by).toBeLessThanOrEqual(bounds.height)
    expect(lineLength(segment)).toBeLessThanOrEqual(L.maxLength)
  })

  it('setBounds troca a caixa usada pelo clamp', () => {
    const state = new LineInputState({ width: 200, height: 100 })
    state.begin(1, at(150, 80))
    state.move(1, at(900, 900))
    expect(state.getSegment()).toEqual({ ax: 150, ay: 80, bx: 200, by: 100 })

    state.setBounds(bounds)
    state.begin(2, at(400, 1000))
    state.move(2, at(450, 1100))
    expect(state.getSegment()).toEqual({ ax: 400, ay: 1000, bx: 450, by: 1080 })
  })

  it('dedo parado gera linha degenerada: existe, mas não está ativa', () => {
    const state = new LineInputState(bounds)
    state.begin(1, at(270, 600))
    expect(state.hasLine()).toBe(true)
    expect(state.isDrawing()).toBe(true)
    expect(state.isActive()).toBe(false)
    expect(state.getSegment()).toEqual({ ax: 270, ay: 600, bx: 270, by: 600 })

    state.end(1)
    expect(state.hasLine()).toBe(true)
    expect(state.isActive()).toBe(false)
  })
})

describe('LineInputState — ciclo de vida, enabled e exhausted', () => {
  it('clear apaga segmento e dono sem alterar enabled/exhausted', () => {
    const state = armed()
    state.setEnabled(false)
    state.setExhausted(true)
    state.clear()

    expect(state.hasLine()).toBe(false)
    expect(state.isDrawing()).toBe(false)
    expect(state.isActive()).toBe(false)
    expect(state.isOwner(1)).toBe(false)
    expect(state.getSegment()).toBeNull()
    expect(state.isEnabled()).toBe(false)
    expect(state.isExhausted()).toBe(true)
  })

  it('desabilitado ignora input novo e preserva a linha armada', () => {
    const state = armed()
    state.setEnabled(false)
    expect(state.isEnabled()).toBe(false)
    expect(state.hasLine()).toBe(true)

    state.begin(2, at(400, 700))
    state.move(1, at(400, 700))
    expect(state.getSegment()).toEqual({ ax: 100, ay: 500, bx: 200, by: 500 })
    expect(state.isDrawing()).toBe(false)

    state.setEnabled(true)
    expect(state.hasLine()).toBe(true)
    expect(state.isActive()).toBe(true)
    // O arrasto antigo não volta a valer depois de reabilitar.
    state.move(1, at(400, 700))
    expect(state.getSegment()?.bx).toBe(200)
  })

  it('exaustão é só estado visual: não desativa, não consome nem bloqueia', () => {
    const state = armed()
    state.setExhausted(true)
    expect(state.isExhausted()).toBe(true)
    expect(state.hasLine()).toBe(true)
    expect(state.isActive()).toBe(true)

    state.begin(2, at(50, 60))
    expect(state.isExhausted()).toBe(true)
    expect(state.getSegment()).toEqual({ ax: 50, ay: 60, bx: 50, by: 60 })

    state.setExhausted(false)
    expect(state.isExhausted()).toBe(false)
  })

  it('getSegment devolve cópia: o chamador não altera o estado', () => {
    const state = armed()
    const segment = state.getSegment()!
    segment.bx = 999
    expect(state.getSegment()?.bx).toBe(200)
  })
})
