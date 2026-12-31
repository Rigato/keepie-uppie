import { describe, expect, it } from 'vitest'
import {
  CONSUMABLES,
  CONSUMABLE_IDS,
  LOADOUT_SIZE,
  emptyInventory,
  type ConsumableId,
} from '../src/core/consumables'
import {
  buy,
  canBuy,
  canEquip,
  consume,
  equippedIds,
  isEquipped,
  ownedCount,
  toggleEquip,
} from '../src/core/shop'
import { createDefaultSave, type SaveV1 } from '../src/platform/storage'

function saveWith(overrides: Partial<SaveV1> = {}): SaveV1 {
  return { ...createDefaultSave(), ...overrides }
}

function inv(counts: Partial<Record<ConsumableId, number>> = {}): Record<ConsumableId, number> {
  return { ...emptyInventory(), ...counts }
}

describe('loja: compra', () => {
  it('desconta o preço e adiciona uma unidade ao inventário', () => {
    const save = saveWith({ totalCoins: 200 })
    const next = buy(save, 'net')
    expect(next.totalCoins).toBe(200 - CONSUMABLES.net.price)
    expect(ownedCount(next, 'net')).toBe(1)
    // Imutável: o save de entrada não muda.
    expect(save.totalCoins).toBe(200)
    expect(ownedCount(save, 'net')).toBe(0)
  })

  it('não compra sem moedas suficientes', () => {
    const save = saveWith({ totalCoins: CONSUMABLES.chutao.price - 1 })
    expect(canBuy(save, 'chutao')).toBe(false)
    expect(buy(save, 'chutao')).toBe(save)
    expect(ownedCount(buy(save, 'chutao'), 'chutao')).toBe(0)
  })

  it('permite comprar repetido e acumula no pool', () => {
    const save = saveWith({ totalCoins: CONSUMABLES.magnet.price * 2 })
    const first = buy(save, 'magnet')
    const second = buy(first, 'magnet')
    expect(ownedCount(second, 'magnet')).toBe(2)
    expect(second.totalCoins).toBe(0)
  })

  it('aceita preço customizado (Pit-Stop) sem mutar a entrada', () => {
    const save = saveWith({ totalCoins: 200 })
    expect(canBuy(save, 'fever', 175)).toBe(true)
    expect(canBuy(save, 'fever', 201)).toBe(false)

    const bought = buy(save, 'fever', 175)
    expect(bought.totalCoins).toBe(25)
    expect(ownedCount(bought, 'fever')).toBe(1)
    expect(save.totalCoins).toBe(200)

    // Sem moedas para o preço inflacionado, não compra mesmo com preço base acessível.
    const poor = saveWith({ totalCoins: 140 })
    expect(canBuy(poor, 'fever')).toBe(true)
    expect(canBuy(poor, 'fever', 175)).toBe(false)
    expect(buy(poor, 'fever', 175)).toBe(poor)

    // Preço inválido cai no preço base do catálogo.
    const fallback = buy(saveWith({ totalCoins: 200 }), 'net', Number.NaN)
    expect(fallback.totalCoins).toBe(200 - CONSUMABLES.net.price)
  })
})

describe('loja: loadout (só ativáveis)', () => {
  it('só equipa item ativável com posse', () => {
    const save = saveWith()
    expect(canEquip(save, 'magnet')).toBe(false)
    expect(toggleEquip(save, 'magnet')).toBe(save)
    expect(isEquipped(toggleEquip(save, 'magnet'), 'magnet')).toBe(false)
  })

  it('passivos (net, coin_doubler) nunca entram no loadout', () => {
    const save = saveWith({ inventory: inv({ net: 2, coin_doubler: 1 }) })
    expect(canEquip(save, 'net')).toBe(false)
    expect(canEquip(save, 'coin_doubler')).toBe(false)
    expect(toggleEquip(save, 'net')).toBe(save)
    expect(toggleEquip(save, 'coin_doubler')).toBe(save)
    expect(isEquipped(save, 'net')).toBe(false)
    expect(save.loadout).toEqual([])

    // Mesmo com 'net' cru num save antigo, isEquipped ignora.
    const legacy = saveWith({ inventory: inv({ net: 1 }), loadout: ['net'] })
    expect(isEquipped(legacy, 'net')).toBe(false)
  })

  it('equipa e desequipa devolvendo o item ao pool', () => {
    const save = saveWith({ inventory: inv({ magnet: 1, chutao: 1 }) })
    const equipped = toggleEquip(save, 'magnet')
    expect(isEquipped(equipped, 'magnet')).toBe(true)
    expect(ownedCount(equipped, 'magnet')).toBe(1)

    const unequipped = toggleEquip(equipped, 'magnet')
    expect(isEquipped(unequipped, 'magnet')).toBe(false)
    expect(ownedCount(unequipped, 'magnet')).toBe(1)
  })

  it('não repete o mesmo item e respeita o limite de 3 slots de ativáveis', () => {
    const save = saveWith({
      inventory: inv({ magnet: 1, chutao: 1, streak: 1, fever: 1, slow_fall: 1, net: 5 }),
    })
    let next = toggleEquip(save, 'magnet')
    expect(next.loadout).toEqual(['magnet'])
    expect(canEquip(next, 'magnet')).toBe(false)
    // Equipar de novo desequipa, em vez de duplicar.
    next = toggleEquip(next, 'magnet')
    expect(next.loadout).toEqual([])

    next = toggleEquip(next, 'magnet')
    next = toggleEquip(next, 'chutao')
    next = toggleEquip(next, 'fever')
    expect(next.loadout).toHaveLength(LOADOUT_SIZE)
    expect(new Set(next.loadout).size).toBe(LOADOUT_SIZE)
    // Loadout cheio: quarto ativável não entra.
    expect(canEquip(next, 'slow_fall')).toBe(false)
    expect(toggleEquip(next, 'slow_fall')).toBe(next)
    // Passivo não ocupa nem conta slot.
    expect(canEquip(next, 'net')).toBe(false)
    expect(next.loadout).not.toContain('net')
  })

  it('equippedIds ignora passivos, item sem posse e repetição', () => {
    const save = saveWith({
      loadout: ['net', 'magnet', 'magnet', 'chutao'],
      inventory: inv({ net: 5, magnet: 1, chutao: 1 }),
    })
    expect(equippedIds(save)).toEqual(['magnet', 'chutao'])
    expect(
      equippedIds(saveWith({ loadout: ['net'], inventory: inv({ net: 5 }) })),
    ).toEqual([])
    expect(
      equippedIds(saveWith({ loadout: ['magnet'], inventory: inv({ magnet: 0 }) })),
    ).toEqual([])
    expect(
      equippedIds(
        saveWith({
          loadout: ['magnet', 'chutao', 'streak', 'fever'],
          inventory: inv({ magnet: 1, chutao: 1, streak: 1, fever: 1 }),
        }),
      ),
    ).toEqual(['magnet', 'chutao', 'streak'])
  })

  it('limita a 3 mesmo com loadout legado maior ou cheio de passivos', () => {
    const save = saveWith({
      loadout: ['net', 'coin_doubler', 'magnet', 'chutao', 'streak', 'fever'],
      inventory: inv({ net: 1, coin_doubler: 1, magnet: 1, chutao: 1, streak: 1, fever: 1 }),
    })
    expect(equippedIds(save)).toEqual(['magnet', 'chutao', 'streak'])
  })
})

describe('loja: consumo', () => {
  it('gasta uma unidade e mantém o loadout enquanto houver posse', () => {
    const save = saveWith({ inventory: inv({ magnet: 2 }), loadout: ['magnet'] })
    const once = consume(save, 'magnet')
    expect(ownedCount(once, 'magnet')).toBe(1)
    expect(once.loadout).toEqual(['magnet'])

    const twice = consume(once, 'magnet')
    expect(ownedCount(twice, 'magnet')).toBe(0)
    expect(twice.loadout).toEqual([])
  })

  it('passivo só decrementa o inventário e nunca mexe no loadout', () => {
    const save = saveWith({
      inventory: inv({ net: 2, coin_doubler: 1 }),
      loadout: ['magnet'],
    })
    const netUsed = consume(save, 'net')
    expect(ownedCount(netUsed, 'net')).toBe(1)
    expect(netUsed.loadout).toEqual(['magnet'])

    const doublerUsed = consume(netUsed, 'coin_doubler')
    expect(ownedCount(doublerUsed, 'coin_doubler')).toBe(0)
    expect(doublerUsed.loadout).toEqual(['magnet'])
  })

  it('não gasta item inexistente e não muta a entrada', () => {
    const save = saveWith({ inventory: inv({ net: 1 }), loadout: ['magnet'] })
    expect(consume(save, 'magnet')).toBe(save)
    consume(save, 'net')
    expect(ownedCount(save, 'net')).toBe(1)
    expect(save.loadout).toEqual(['magnet'])
  })
})

describe('loja: catálogo', () => {
  it('tem preços positivos e ids coerentes', () => {
    expect(CONSUMABLE_IDS).toHaveLength(7)
    for (const def of Object.values(CONSUMABLES)) {
      expect(def.price).toBeGreaterThan(0)
      expect(def.name.length).toBeGreaterThan(0)
      expect(def.description.length).toBeGreaterThan(0)
    }
  })

  it('tem o Streak Saver ativável e a Safety Net / Coin Doubler passivas', () => {
    expect(CONSUMABLES.net.passive).toBe(true)
    expect(CONSUMABLES.coin_doubler.passive).toBe(true)
    expect(CONSUMABLES.streak.passive).toBe(false)
    expect(CONSUMABLES.fever.passive).toBe(false)
    expect(CONSUMABLES.slow_fall.passive).toBe(false)
    expect(CONSUMABLE_IDS).toContain('streak')
    expect(emptyInventory().streak).toBe(0)
    expect(emptyInventory().coin_doubler).toBe(0)
  })
})
