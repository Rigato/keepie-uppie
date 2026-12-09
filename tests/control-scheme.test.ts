import { describe, expect, it } from 'vitest'
import {
  controlLabel,
  CONTROL_LABELS,
  DEFAULT_CONTROL_SCHEME,
  isControlScheme,
  resolveControlScheme,
} from '../src/core/control-scheme'

describe('control-scheme', () => {
  it('o default do experimento F9 é linha', () => {
    expect(DEFAULT_CONTROL_SCHEME).toBe('line')
  })

  it('reconhece só os dois valores válidos', () => {
    expect(isControlScheme('tap')).toBe(true)
    expect(isControlScheme('line')).toBe(true)
    expect(isControlScheme('LINE')).toBe(false)
    expect(isControlScheme('')).toBe(false)
    expect(isControlScheme(null)).toBe(false)
    expect(isControlScheme(undefined)).toBe(false)
    expect(isControlScheme(1)).toBe(false)
    expect(isControlScheme({ scheme: 'line' })).toBe(false)
  })

  it('a URL válida sobrepõe a preferência salva', () => {
    expect(resolveControlScheme('tap', 'line')).toBe('line')
    expect(resolveControlScheme('line', 'tap')).toBe('tap')
  })

  it('o save vale quando a URL não traz um modo', () => {
    expect(resolveControlScheme('tap', null)).toBe('tap')
    expect(resolveControlScheme('line')).toBe('line')
    expect(resolveControlScheme('tap', '')).toBe('tap')
  })

  it('valores inválidos caem no default', () => {
    expect(resolveControlScheme(undefined)).toBe('line')
    expect(resolveControlScheme('legado')).toBe('line')
    expect(resolveControlScheme(null, 'lixo')).toBe('line')
    expect(resolveControlScheme({ scheme: 'line' }, 'lixo')).toBe('line')
  })

  it('uma URL inválida não apaga uma preferência salva válida', () => {
    expect(resolveControlScheme('tap', 'lixo')).toBe('tap')
    expect(resolveControlScheme('line', 'LINE')).toBe('line')
    expect(resolveControlScheme('lixo', 'tap')).toBe('tap')
  })

  it('expõe rótulos curtos para o build e o toggle', () => {
    expect(controlLabel('tap')).toBe('TOQUE')
    expect(controlLabel('line')).toBe('LINHA')
    expect(CONTROL_LABELS).toEqual({ tap: 'TOQUE', line: 'LINHA' })
  })
})
