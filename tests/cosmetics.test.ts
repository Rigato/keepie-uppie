import { describe, expect, it } from 'vitest'
import { CONSUMABLES, CONSUMABLE_IDS, emptyInventory } from '../src/core/consumables'
import {
  BALLS,
  BALL_CATALOG,
  DEFAULT_BALL_ID,
  DEFAULT_TRAIL_ID,
  TRAILS,
  TRAIL_CATALOG,
  ballAssetPath,
  canBuyCosmetic,
  cheapestUnownedPrice,
  getBall,
  getTrail,
  isBallUnlocked,
  isTrailUnlocked,
  sanitizeEquippedBall,
  sanitizeEquippedTrail,
  sanitizeUnlockedBalls,
  sanitizeUnlockedTrails,
  unlockBall,
  unlockTrail,
} from '../src/core/cosmetics'

describe('cosméticos: catálogo de bolas', () => {
  it('tem as 7 bolas com nomes, preços e ordem exatos', () => {
    expect(
      BALLS.map((ball) => [ball.id, ball.name, ball.price]),
    ).toEqual([
      ['classic', 'CLASSIC', 0],
      ['street_beat', 'STREET BEAT', 200],
      ['golden_sunset', 'GOLDEN SUNSET', 350],
      ['fireball', 'FIREBALL', 500],
      ['retro_70s', 'RETRO 70S', 650],
      ['cosmic_orb', 'COSMIC ORB', 900],
      ['legend_gold', 'LEGEND GOLD', 1500],
    ])
    expect(BALLS).toHaveLength(7)
    expect(DEFAULT_BALL_ID).toBe('classic')
    expect(BALL_CATALOG.classic.id).toBe('classic')
    expect(getBall('fireball')).toEqual(BALL_CATALOG.fireball)
    expect(getBall('nope')).toBeUndefined()
    expect(getBall('__proto__')).toBeUndefined()
  })

  it('classic é procedural sem PNG; as 6 premium apontam para ./assets/balls/<id>.png', () => {
    expect(BALL_CATALOG.classic.procedural).toBe(true)
    expect(BALL_CATALOG.classic.assetPath).toBeNull()
    expect(ballAssetPath('classic')).toBeNull()
    expect(ballAssetPath('nope')).toBeNull()

    for (const ball of BALLS) {
      if (ball.id === 'classic') continue
      expect(ball.procedural).toBe(false)
      expect(ball.assetPath).toBe(`./assets/balls/${ball.id}.png`)
      expect(ballAssetPath(ball.id)).toBe(`./assets/balls/${ball.id}.png`)
      expect(ball.price).toBeGreaterThan(0)
    }
  })
})

describe('cosméticos: catálogo de rastros', () => {
  it('tem os 5 rastros com nomes, preços e ordem exatos', () => {
    expect(TRAILS.map((trail) => [trail.id, trail.name, trail.price])).toEqual([
      ['classic', 'CLASSIC', 0],
      ['chalk', 'CHALK DUST', 150],
      ['sparks', 'SPARKS', 300],
      ['sunset', 'SUNSET RIBBON', 450],
      ['stardust', 'STARDUST', 700],
    ])
    expect(TRAILS).toHaveLength(5)
    expect(DEFAULT_TRAIL_ID).toBe('classic')
    expect(TRAIL_CATALOG.stardust.id).toBe('stardust')
    expect(getTrail('chalk')).toEqual(TRAIL_CATALOG.chalk)
    expect(getTrail('nope')).toBeUndefined()
    expect(getTrail('toString')).toBeUndefined()
  })
})

describe('cosméticos: sanitização', () => {
  it('unlockedBalls filtra ids, deduplica, garante classic e ordena pelo catálogo', () => {
    expect(sanitizeUnlockedBalls(['legend_gold', 'classic', 'bogus', 'fireball', 'legend_gold'])).toEqual(
      ['classic', 'fireball', 'legend_gold'],
    )
    expect(sanitizeUnlockedBalls([])).toEqual(['classic'])
    expect(sanitizeUnlockedBalls(null)).toEqual(['classic'])
    expect(sanitizeUnlockedBalls('classic')).toEqual(['classic'])
    expect(sanitizeUnlockedBalls([123, null, 'chalk'])).toEqual(['classic'])
  })

  it('unlockedTrails filtra ids, deduplica, garante classic e ordena pelo catálogo', () => {
    expect(sanitizeUnlockedTrails(['stardust', 'classic', 'street_beat', 'chalk', 'chalk'])).toEqual(
      ['classic', 'chalk', 'stardust'],
    )
    expect(sanitizeUnlockedTrails(undefined)).toEqual(['classic'])
    expect(sanitizeUnlockedTrails({ 0: 'chalk' })).toEqual(['classic'])
  })

  it('equipped cai para classic quando não desbloqueado, desconhecido ou lixo', () => {
    const unlocked = ['classic', 'fireball']
    expect(sanitizeEquippedBall('fireball', unlocked)).toBe('fireball')
    expect(sanitizeEquippedBall('classic', unlocked)).toBe('classic')
    expect(sanitizeEquippedBall('legend_gold', unlocked)).toBe('classic')
    expect(sanitizeEquippedBall('nope', unlocked)).toBe('classic')
    expect(sanitizeEquippedBall(null, unlocked)).toBe('classic')
    expect(sanitizeEquippedBall(123, unlocked)).toBe('classic')

    // Se classic não estiver na lista, usa a primeira desbloqueada válida.
    expect(sanitizeEquippedBall('legend_gold', ['fireball', 'bogus'])).toBe('fireball')
    expect(sanitizeEquippedBall('fireball', ['bogus'])).toBe('classic')

    const unlockedTrails = ['classic', 'stardust']
    expect(sanitizeEquippedTrail('stardust', unlockedTrails)).toBe('stardust')
    expect(sanitizeEquippedTrail('chalk', unlockedTrails)).toBe('classic')
    expect(sanitizeEquippedTrail('bogus', unlockedTrails)).toBe('classic')
    expect(sanitizeEquippedTrail('chalk', ['sparks'])).toBe('sparks')
    expect(sanitizeEquippedTrail('chalk', [])).toBe('classic')
  })

  it('isUnlocked e compra permanente exigem item conhecido, preço e moedas', () => {
    expect(isBallUnlocked(['classic', 'fireball'], 'fireball')).toBe(true)
    expect(isBallUnlocked(['classic'], 'fireball')).toBe(false)
    expect(isBallUnlocked(['classic', 'fireball'], 'nope')).toBe(false)
    expect(isTrailUnlocked(['classic', 'chalk'], 'chalk')).toBe(true)
    expect(isTrailUnlocked(['classic'], 'chalk')).toBe(false)

    expect(canBuyCosmetic('fireball', 500, ['classic'])).toBe(true)
    expect(canBuyCosmetic('fireball', 499.99, ['classic'])).toBe(false)
    expect(canBuyCosmetic('fireball', 999, ['classic', 'fireball'])).toBe(false)
    expect(canBuyCosmetic('chalk', 150, ['classic'])).toBe(true)
    expect(canBuyCosmetic('classic', 0, ['classic'])).toBe(false)
    expect(canBuyCosmetic('classic', 9999, [])).toBe(false)
    expect(canBuyCosmetic('nope', 9999, ['classic'])).toBe(false)
    expect(canBuyCosmetic('fireball', Number.NaN, ['classic'])).toBe(false)
  })

  it('unlock adiciona de forma imutável e em ordem de catálogo', () => {
    const base = ['classic']
    const next = unlockBall(base, 'fireball')
    expect(next).toEqual(['classic', 'fireball'])
    expect(base).toEqual(['classic'])
    expect(unlockBall(next, 'fireball')).toEqual(['classic', 'fireball'])
    expect(unlockBall(next, 'bogus')).toEqual(['classic', 'fireball'])

    const trails = unlockTrail(['classic'], 'stardust')
    expect(trails).toEqual(['classic', 'stardust'])
    expect(unlockTrail(trails, 'chalk')).toEqual(['classic', 'chalk', 'stardust'])
  })
})

describe('cosméticos: badge da loja (menor item não possuído)', () => {
  it('save novo: menor preço é 60 (STREAK SAVER)', () => {
    expect(
      cheapestUnownedPrice({
        inventory: emptyInventory(),
        loadout: [],
        unlockedBalls: ['classic'],
        unlockedTrails: ['classic'],
      }),
    ).toBe(CONSUMABLES.streak.price)
    expect(cheapestUnownedPrice({})).toBe(60)
    expect(cheapestUnownedPrice(null)).toBe(60)
    // Preserva o limiar do smoke: 59 → off, 60 → on.
    const threshold = cheapestUnownedPrice({ inventory: emptyInventory() })
    expect(threshold).toBe(60)
    expect(59 >= (threshold ?? Infinity)).toBe(false)
    expect(60 >= (threshold ?? Infinity)).toBe(true)
  })

  it('com todos os 7 consumíveis possuídos, cai para o cosmético mais barato (chalk 150)', () => {
    const inventory = {
      ...emptyInventory(),
      net: 1,
      magnet: 1,
      chutao: 1,
      streak: 1,
      fever: 1,
      slow_fall: 1,
      coin_doubler: 1,
    }
    expect(Object.keys(inventory)).toHaveLength(7)
    expect(cheapestUnownedPrice({ inventory, unlockedBalls: ['classic'], unlockedTrails: ['classic'] })).toBe(150)
    // Mesmo valor com loadout cheio/parcial: posse é pelo inventário.
    expect(
      cheapestUnownedPrice({
        inventory,
        loadout: ['magnet', 'chutao', 'streak'],
        unlockedBalls: ['classic'],
        unlockedTrails: ['classic'],
      }),
    ).toBe(150)
  })

  it('entre os novos consumíveis, slow_fall (70) é o mais barato não possuído acima do streak (60)', () => {
    const inventory = { ...emptyInventory(), streak: 1 }
    // Só o streak está possuído; sobram slow_fall 70, magnet 75, chutao 100...
    expect(cheapestUnownedPrice({ inventory })).toBe(CONSUMABLES.slow_fall.price)
    expect(CONSUMABLES.slow_fall.price).toBe(70)
    // Se só o fever (140) falta com todos os outros possuídos, ele vence chalk 150.
    const missingFever = { ...emptyInventory(), net: 1, magnet: 1, chutao: 1, streak: 1, slow_fall: 1, coin_doubler: 1, fever: 0 }
    expect(cheapestUnownedPrice({ inventory: missingFever })).toBe(CONSUMABLES.fever.price)
  })

  it('retorna null quando tudo já foi possuído', () => {
    expect(
      cheapestUnownedPrice({
        inventory: {
          ...emptyInventory(),
          net: 1,
          magnet: 1,
          chutao: 1,
          streak: 1,
          fever: 1,
          slow_fall: 1,
          coin_doubler: 1,
        },
        unlockedBalls: BALLS.map((ball) => ball.id),
        unlockedTrails: TRAILS.map((trail) => trail.id),
      }),
    ).toBeNull()
  })

  it('ignora valores inválidos no inventário e listas parciais', () => {
    expect(
      cheapestUnownedPrice({
        inventory: {
          net: Number.NaN,
          magnet: -2,
          chutao: 0,
          streak: 1,
          fever: Number.POSITIVE_INFINITY,
          slow_fall: 0,
          coin_doubler: 0,
        },
        unlockedBalls: ['classic', 'street_beat', 'golden_sunset'],
        unlockedTrails: ['classic', 'chalk', 'sparks'],
      }),
    ).toBe(CONSUMABLES.slow_fall.price)
  })

  it('todos os consumíveis com posse e só street_beat faltando → 200', () => {
    expect(
      cheapestUnownedPrice({
        inventory: Object.fromEntries(CONSUMABLE_IDS.map((id) => [id, 1])),
        unlockedBalls: ['classic', 'golden_sunset'],
        unlockedTrails: TRAILS.map((trail) => trail.id),
      }),
    ).toBe(200)
  })
})
