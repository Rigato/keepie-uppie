import { describe, expect, it } from 'vitest'
import { audio, SFX_LEVEL } from '../src/fx/audio'

describe('SFX birdHit', () => {
  it('está registrado no barramento com volume audível', () => {
    expect(SFX_LEVEL.birdHit).toBeGreaterThan(0)
    expect(SFX_LEVEL.birdHit).toBeLessThanOrEqual(1)
  })

  it('play é seguro sem contexto de áudio e com opções extremas', () => {
    expect(() => audio.play('birdHit')).not.toThrow()
    expect(() => audio.play('birdHit', { pitch: 4, volume: 1, pan: -1 })).not.toThrow()
    expect(() => audio.play('birdHit', { pitch: Number.NaN, volume: -1 })).not.toThrow()
  })
})
