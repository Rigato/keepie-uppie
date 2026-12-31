import { describe, expect, it } from 'vitest'
import {
  ACTIVATABLE_IDS,
  CONSUMABLES,
  CONSUMABLE_ICON_PREFIX,
  CONSUMABLE_IDS,
  LOADOUT_SIZE,
  PASSIVE_IDS,
  consumableIconAssetPath,
  consumableIconTextureKey,
  emptyInventory,
  isActivatable,
  isConsumableId,
  isPassive,
  nextMagnetEndsAt,
} from '../src/core/consumables'
import { TUNING } from '../src/game/tuning'

describe('catálogo W7: 7 consumíveis e grupos', () => {
  it('expõe os 7 ids na ordem de exibição com ids/definições coerentes', () => {
    expect(CONSUMABLE_IDS).toEqual([
      'net',
      'magnet',
      'chutao',
      'streak',
      'fever',
      'slow_fall',
      'coin_doubler',
    ])
    for (const id of CONSUMABLE_IDS) {
      const def = CONSUMABLES[id]
      expect(def.id).toBe(id)
      expect(def.price).toBeGreaterThan(0)
      expect(def.name.length).toBeGreaterThan(0)
      expect(def.description.length).toBeGreaterThan(0)
      expect(isConsumableId(id)).toBe(true)
    }
    expect(isConsumableId('nope')).toBe(false)
    expect(isConsumableId(42)).toBe(false)
  })

  it('preços, passivos e ativáveis conforme W7', () => {
    expect(CONSUMABLES.net).toMatchObject({ price: 125, passive: true })
    expect(CONSUMABLES.magnet).toMatchObject({ price: 75, passive: false })
    expect(CONSUMABLES.chutao).toMatchObject({ price: 100, passive: false })
    expect(CONSUMABLES.streak).toMatchObject({ price: 60, passive: false })
    expect(CONSUMABLES.fever).toMatchObject({ price: 140, passive: false })
    expect(CONSUMABLES.slow_fall).toMatchObject({ price: 70, passive: false })
    expect(CONSUMABLES.coin_doubler).toMatchObject({ price: 110, passive: true })

    expect(ACTIVATABLE_IDS).toEqual(['magnet', 'chutao', 'streak', 'fever', 'slow_fall'])
    expect(PASSIVE_IDS).toEqual(['net', 'coin_doubler'])
    expect(LOADOUT_SIZE).toBe(3)

    for (const id of CONSUMABLE_IDS) {
      expect(isActivatable(id)).toBe(!CONSUMABLES[id].passive)
      expect(isPassive(id)).toBe(CONSUMABLES[id].passive)
    }
  })

  it('inventário vazio tem as 7 chaves zeradas e cópia nova', () => {
    const inventory = emptyInventory()
    expect(Object.keys(inventory)).toEqual([...CONSUMABLE_IDS])
    expect(Object.values(inventory).every((count) => count === 0)).toBe(true)
    inventory.fever = 3
    expect(emptyInventory().fever).toBe(0)
  })

  it('dados de novos consumíveis batem com tuning/ícones', () => {
    expect(CONSUMABLES.fever.description).toContain('8s')
    expect(TUNING.streak.feverMs).toBe(8000)
    expect(CONSUMABLES.slow_fall.description).toContain('15s')
    expect(TUNING.consumable.slowFallDurationMs).toBe(15000)
    expect(CONSUMABLES.coin_doubler.description).toContain('1000 m')
    expect(TUNING.consumable.coinDoublerMultiplier).toBe(2)
    expect(TUNING.checkpoint.intervalMeters).toBe(1000)
  })

  it('catálogo de ícones PNG é relativo e determinístico', () => {
    expect(CONSUMABLE_ICON_PREFIX).toBe('keepie-icon-')
    for (const id of CONSUMABLE_IDS) {
      expect(consumableIconTextureKey(id)).toBe(`keepie-icon-${id}`)
      expect(consumableIconAssetPath(id)).toBe(`./assets/icons/${id}.png`)
      expect(consumableIconAssetPath(id).startsWith('./')).toBe(true)
    }
  })
})

describe('nextMagnetEndsAt', () => {
  it('ativa o Magnet quando não há efeito ativo', () => {
    expect(nextMagnetEndsAt(1000, 0, TUNING.powerup.magnetDurationMs)).toBe(16000)
  })

  it('o pickup de 15 s não encurta um consumível de 45 s ativo', () => {
    const now = 1000
    const consumableEnds = nextMagnetEndsAt(now, 0, TUNING.consumable.magnetDurationMs)
    expect(consumableEnds).toBe(46000)
    expect(nextMagnetEndsAt(now + 1000, consumableEnds, TUNING.powerup.magnetDurationMs)).toBe(
      consumableEnds,
    )
  })

  it('o consumível estende um pickup ativo', () => {
    const now = 1000
    const pickupEnds = nextMagnetEndsAt(now, 0, TUNING.powerup.magnetDurationMs)
    const extended = nextMagnetEndsAt(now + 500, pickupEnds, TUNING.consumable.magnetDurationMs)
    expect(extended).toBe(now + 500 + TUNING.consumable.magnetDurationMs)
    expect(extended).toBeGreaterThan(pickupEnds)
  })

  it('reativar a mesma fonte renova a partir de agora', () => {
    const now = 1000
    const first = nextMagnetEndsAt(now, 0, TUNING.powerup.magnetDurationMs)
    const renewed = nextMagnetEndsAt(now + 8000, first, TUNING.powerup.magnetDurationMs)
    expect(renewed).toBe(now + 8000 + TUNING.powerup.magnetDurationMs)
  })
})
