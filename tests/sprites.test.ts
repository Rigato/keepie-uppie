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
  it('lista os 18 sprites com dimensões nativas conhecidas', () => {
    expect(SPRITE_IDS).toEqual([
      'coin',
      'coin_special',
      'barrier_player_a',
      'barrier_player_b',
      'bumper',
      'spring',
      'breakable_wood',
      'breakable_metal',
      'breakable_vault',
      'pickup_magnet',
      'pickup_aimed',
      'pickup_sweet',
      'pickup_feather',
      'pickup_bounce_floor',
      'pickup_coin_trail',
      'pickup_wrecking_ball',
      'pickup_adrenaline',
      'pickup_giant_ball',
    ])
    expect(Object.keys(SPRITES)).toHaveLength(18)
    expect(SPRITES.coin).toMatchObject({ id: 'coin', width: 64, height: 64 })
    expect(SPRITES.coin_special).toMatchObject({ id: 'coin_special', width: 64, height: 64 })
    expect(SPRITES.barrier_player_a).toMatchObject({
      id: 'barrier_player_a',
      width: 52,
      height: 108,
    })
    expect(SPRITES.barrier_player_b).toMatchObject({
      id: 'barrier_player_b',
      width: 52,
      height: 108,
    })
    expect(SPRITES.bumper).toMatchObject({ id: 'bumper', width: 128, height: 128 })
    expect(SPRITES.spring).toMatchObject({ id: 'spring', width: 144, height: 72 })
    expect(SPRITES.breakable_wood).toMatchObject({
      id: 'breakable_wood',
      width: 256,
      height: 52,
    })
    expect(SPRITES.breakable_metal).toMatchObject({
      id: 'breakable_metal',
      width: 256,
      height: 43,
    })
    expect(SPRITES.breakable_vault).toMatchObject({
      id: 'breakable_vault',
      width: 256,
      height: 49,
    })
    expect(SPRITES.pickup_magnet).toMatchObject({
      id: 'pickup_magnet',
      width: 128,
      height: 128,
    })
    expect(SPRITES.pickup_aimed).toMatchObject({ id: 'pickup_aimed', width: 128, height: 128 })
    expect(SPRITES.pickup_sweet).toMatchObject({ id: 'pickup_sweet', width: 128, height: 128 })
    expect(SPRITES.pickup_feather).toMatchObject({
      id: 'pickup_feather',
      width: 128,
      height: 128,
    })
    expect(SPRITES.pickup_bounce_floor).toMatchObject({
      id: 'pickup_bounce_floor',
      width: 128,
      height: 128,
    })
    expect(SPRITES.pickup_coin_trail).toMatchObject({
      id: 'pickup_coin_trail',
      width: 128,
      height: 128,
    })
    expect(SPRITES.pickup_wrecking_ball).toMatchObject({
      id: 'pickup_wrecking_ball',
      width: 128,
      height: 128,
    })
    expect(SPRITES.pickup_adrenaline).toMatchObject({
      id: 'pickup_adrenaline',
      width: 128,
      height: 128,
    })
    expect(SPRITES.pickup_giant_ball).toMatchObject({
      id: 'pickup_giant_ball',
      width: 128,
      height: 128,
    })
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
    expect(keys.size).toBe(18)
  })
})

describe('spriteAspectRatio', () => {
  it('devolve a razão largura/altura nativa', () => {
    expect(spriteAspectRatio('coin')).toBeCloseTo(1, 8)
    expect(spriteAspectRatio('coin_special')).toBeCloseTo(1, 8)
    expect(spriteAspectRatio('barrier_player_a')).toBeCloseTo(52 / 108, 8)
    expect(spriteAspectRatio('barrier_player_b')).toBeCloseTo(52 / 108, 8)
    expect(spriteAspectRatio('spring')).toBeCloseTo(2, 8)
    expect(spriteAspectRatio('bumper')).toBeCloseTo(1, 8)
    expect(spriteAspectRatio('breakable_wood')).toBeCloseTo(256 / 52, 8)
    expect(spriteAspectRatio('breakable_metal')).toBeCloseTo(256 / 43, 8)
    expect(spriteAspectRatio('breakable_vault')).toBeCloseTo(256 / 49, 8)
    for (const id of [
      'pickup_magnet',
      'pickup_aimed',
      'pickup_sweet',
      'pickup_feather',
      'pickup_bounce_floor',
      'pickup_coin_trail',
      'pickup_wrecking_ball',
      'pickup_adrenaline',
      'pickup_giant_ball',
    ] as const) {
      expect(spriteAspectRatio(id)).toBeCloseTo(1, 8)
    }
  })
})

describe('dimensionamento por largura/altura', () => {
  it('spriteSizeForWidth preserva a proporção exata', () => {
    expect(spriteSizeForWidth('spring', 75.6)).toEqual({ width: 75.6, height: 37.8 })
    const barrier = spriteSizeForWidth('barrier_player_a', 38)
    expect(barrier.width).toBe(38)
    expect(barrier.height).toBeCloseTo((38 * 108) / 52, 10)
    expect(barrier.width / barrier.height).toBeCloseTo(52 / 108, 10)

    const wood = spriteSizeForWidth('breakable_wood', 106 * 1.04)
    expect(wood.width).toBeCloseTo(110.24, 10)
    expect(wood.height).toBeCloseTo((110.24 * 52) / 256, 10)

    const metal = spriteSizeForWidth('breakable_metal', 106 * 1.04)
    expect(metal.width).toBeCloseTo(110.24, 10)
    expect(metal.height).toBeCloseTo((110.24 * 43) / 256, 10)

    const vault = spriteSizeForWidth('breakable_vault', 106 * 1.04)
    expect(vault.width).toBeCloseTo(110.24, 10)
    expect(vault.height).toBeCloseTo((110.24 * 49) / 256, 10)

    const magnet = spriteSizeForWidth('pickup_magnet', 64)
    expect(magnet.width).toBe(64)
    expect(magnet.height).toBeCloseTo(64, 10)

    const coin = spriteSizeForWidth('coin', 32)
    expect(coin).toEqual({ width: 32, height: 32 })
  })

  it('spriteSizeForHeight preserva a proporção exata', () => {
    expect(spriteSizeForHeight('spring', 37.8)).toEqual({ width: 75.6, height: 37.8 })
    const barrier = spriteSizeForHeight('barrier_player_b', 78)
    expect(barrier.height).toBe(78)
    expect(barrier.width).toBeCloseTo((78 * 52) / 108, 10)
    expect(barrier.width / barrier.height).toBeCloseTo(52 / 108, 10)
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
    const out = fitSpriteSize('barrier_player_a', 26, 100)
    expect(out.width).toBeLessThanOrEqual(26 + 1e-9)
    expect(out.height).toBeLessThanOrEqual(100 + 1e-9)
    expect(out.width).toBeCloseTo(26, 10)
    expect(out.width / out.height).toBeCloseTo(52 / 108, 10)
  })

  it('aceita a caixa nativa exata sem alterar o tamanho', () => {
    expect(fitSpriteSize('barrier_player_a', 52, 108)).toEqual({ width: 52, height: 108 })
    expect(fitSpriteSize('spring', 144, 72)).toEqual({ width: 144, height: 72 })
    expect(fitSpriteSize('breakable_wood', 256, 52)).toEqual({ width: 256, height: 52 })
    expect(fitSpriteSize('breakable_metal', 256, 43)).toEqual({ width: 256, height: 43 })
    expect(fitSpriteSize('breakable_vault', 256, 49)).toEqual({ width: 256, height: 49 })
    expect(fitSpriteSize('pickup_bounce_floor', 128, 128)).toEqual({ width: 128, height: 128 })
    expect(fitSpriteSize('pickup_coin_trail', 128, 128)).toEqual({ width: 128, height: 128 })
    expect(fitSpriteSize('pickup_wrecking_ball', 128, 128)).toEqual({ width: 128, height: 128 })
    expect(fitSpriteSize('pickup_adrenaline', 128, 128)).toEqual({ width: 128, height: 128 })
    expect(fitSpriteSize('pickup_giant_ball', 128, 128)).toEqual({ width: 128, height: 128 })
    expect(fitSpriteSize('coin', 64, 64)).toEqual({ width: 64, height: 64 })
    expect(fitSpriteSize('coin_special', 64, 64)).toEqual({ width: 64, height: 64 })
  })

  it('pickups quadrados cabem em caixas não quadradas mantendo proporção 1', () => {
    for (const id of [
      'pickup_magnet',
      'pickup_aimed',
      'pickup_sweet',
      'pickup_feather',
      'pickup_bounce_floor',
      'pickup_coin_trail',
      'pickup_wrecking_ball',
      'pickup_adrenaline',
      'pickup_giant_ball',
    ] as const) {
      const out = fitSpriteSize(id, 40, 80)
      expect(out.width).toBeCloseTo(40, 10)
      expect(out.height).toBeCloseTo(40, 10)
      const wide = fitSpriteSize(id, 80, 40)
      expect(wide.width).toBeCloseTo(40, 10)
      expect(wide.height).toBeCloseTo(40, 10)
    }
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
    expect(out.width).toBeCloseTo((56 * 52) / 108, 10)
  })

  it('trata caixas inválidas como tamanho zero', () => {
    for (const bad of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(fitSpriteSize('coin', bad, 48)).toEqual({ width: 0, height: 0 })
      expect(fitSpriteSize('coin', 48, bad)).toEqual({ width: 0, height: 0 })
    }
  })
})
