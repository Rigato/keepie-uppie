import { describe, expect, it } from 'vitest'
import {
  SPRITES,
  SPRITE_IDS,
  SPRITE_TEXTURE_PREFIX,
  fitSpriteSize,
  spriteAspectRatio,
  spriteAssetPath,
  spriteSizeForHeight,
  spriteSizeForWidth,
  spriteTextureKey,
} from '../src/core/sprites'

describe('catálogo de sprites PNG', () => {
  it('lista os 6 sprites com dimensões nativas conhecidas', () => {
    expect(SPRITE_IDS).toEqual([
      'coin',
      'coin_special',
      'barrier_player_a',
      'barrier_player_b',
      'bumper',
      'spring',
    ])
    expect(Object.keys(SPRITES)).toHaveLength(6)
    expect(SPRITES.coin).toMatchObject({ id: 'coin', width: 96, height: 96 })
    expect(SPRITES.coin_special).toMatchObject({ id: 'coin_special', width: 96, height: 96 })
    expect(SPRITES.barrier_player_a).toMatchObject({
      id: 'barrier_player_a',
      width: 96,
      height: 112,
    })
    expect(SPRITES.barrier_player_b).toMatchObject({
      id: 'barrier_player_b',
      width: 96,
      height: 112,
    })
    expect(SPRITES.bumper).toMatchObject({ id: 'bumper', width: 128, height: 128 })
    expect(SPRITES.spring).toMatchObject({ id: 'spring', width: 144, height: 72 })
    for (const id of SPRITE_IDS) {
      expect(SPRITES[id].id).toBe(id)
    }
  })

  it('usa caminhos estritamente relativos e chaves únicas', () => {
    const keys = new Set<string>()
    for (const id of SPRITE_IDS) {
      const path = spriteAssetPath(id)
      expect(path).toBe(`./assets/sprites/${id}.png`)
      expect(path.startsWith('./')).toBe(true)
      expect(path.endsWith('.png')).toBe(true)
      expect(path.includes('//')).toBe(false)
      expect(/^https?:/i.test(path)).toBe(false)
      const key = spriteTextureKey(id)
      expect(key).toBe(`keepie-sprite-${id}`)
      expect(key.startsWith(SPRITE_TEXTURE_PREFIX)).toBe(true)
      expect(keys.has(key)).toBe(false)
      keys.add(key)
    }
    expect(keys.size).toBe(6)
  })
})

describe('spriteAspectRatio', () => {
  it('devolve a razão largura/altura nativa', () => {
    expect(spriteAspectRatio('coin')).toBeCloseTo(1, 8)
    expect(spriteAspectRatio('barrier_player_a')).toBeCloseTo(96 / 112, 8)
    expect(spriteAspectRatio('barrier_player_b')).toBeCloseTo(96 / 112, 8)
    expect(spriteAspectRatio('spring')).toBeCloseTo(2, 8)
    expect(spriteAspectRatio('bumper')).toBeCloseTo(1, 8)
  })
})

describe('dimensionamento por largura/altura', () => {
  it('spriteSizeForWidth preserva a proporção exata', () => {
    expect(spriteSizeForWidth('spring', 75.6)).toEqual({ width: 75.6, height: 37.8 })
    const barrier = spriteSizeForWidth('barrier_player_a', 40)
    expect(barrier.width).toBe(40)
    expect(barrier.height).toBeCloseTo((40 * 112) / 96, 10)
    expect(barrier.width / barrier.height).toBeCloseTo(96 / 112, 10)
  })

  it('spriteSizeForHeight preserva a proporção exata', () => {
    expect(spriteSizeForHeight('spring', 37.8)).toEqual({ width: 75.6, height: 37.8 })
    const barrier = spriteSizeForHeight('barrier_player_b', 48)
    expect(barrier.height).toBe(48)
    expect(barrier.width).toBeCloseTo((48 * 96) / 112, 10)
    expect(barrier.width / barrier.height).toBeCloseTo(96 / 112, 10)
  })

  it('trata entradas inválidas como tamanho zero', () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(spriteSizeForWidth('coin', bad)).toEqual({ width: 0, height: 0 })
      expect(spriteSizeForHeight('coin', bad)).toEqual({ width: 0, height: 0 })
    }
  })
})

describe('fitSpriteSize', () => {
  it('cabe na caixa, toca ao menos um limite e mantém a razão nativa', () => {
    const out = fitSpriteSize('barrier_player_a', 106, 21)
    expect(out.width).toBeLessThanOrEqual(106 + 1e-9)
    expect(out.height).toBeLessThanOrEqual(21 + 1e-9)
    expect(out.height).toBeCloseTo(21, 10)
    expect(out.width / out.height).toBeCloseTo(96 / 112, 10)
  })

  it('aceita a caixa nativa exata sem alterar o tamanho', () => {
    expect(fitSpriteSize('barrier_player_a', 96, 112)).toEqual({ width: 96, height: 112 })
    expect(fitSpriteSize('spring', 144, 72)).toEqual({ width: 144, height: 72 })
  })

  it('amplia proporcionalmente quando a caixa é maior que o nativo', () => {
    const out = fitSpriteSize('spring', 288, 288)
    expect(out.width).toBeCloseTo(288, 10)
    expect(out.height).toBeCloseTo(144, 10)
    expect(out.width / out.height).toBeCloseTo(2, 10)
  })

  it('limita pela altura quando a caixa é mais larga que a proporção', () => {
    const out = fitSpriteSize('barrier_player_b', 500, 56)
    expect(out.height).toBeCloseTo(56, 10)
    expect(out.width).toBeCloseTo((56 * 96) / 112, 10)
  })

  it('trata caixas inválidas como tamanho zero', () => {
    for (const bad of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(fitSpriteSize('coin', bad, 48)).toEqual({ width: 0, height: 0 })
      expect(fitSpriteSize('coin', 48, bad)).toEqual({ width: 0, height: 0 })
    }
  })
})
