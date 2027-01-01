import { describe, expect, it } from 'vitest'
import { emptyInventory } from '../src/core/consumables'
import { createMissionsSave } from '../src/core/missions'
import type { PlatformStorage } from '../src/platform/types'
import {
  DEFAULT_SAVE,
  SAVE_KEY,
  SaveStore,
  createDefaultSave,
  sanitizeSave,
  type SaveV1,
} from '../src/platform/storage'

class MemoryStorage implements PlatformStorage {
  readonly data = new Map<string, string>()

  async get(keys: string[]): Promise<(string | null)[]> {
    return keys.map((key) => this.data.get(key) ?? null)
  }

  async set(keys: string[], values: string[]): Promise<void> {
    keys.forEach((key, i) => this.data.set(key, values[i] ?? ''))
  }

  async remove(keys: string[]): Promise<void> {
    keys.forEach((key) => this.data.delete(key))
  }
}

describe('SaveStore', () => {
  it('começa do zero quando não há save', async () => {
    const store = new SaveStore(new MemoryStorage())
    await expect(store.load()).resolves.toEqual(DEFAULT_SAVE)
  })

  it('faz roundtrip do save com loja', async () => {
    const storage = new MemoryStorage()
    const store = new SaveStore(storage)
    const save = {
      ...createDefaultSave(),
      bestMeters: 123,
      totalCoins: 42,
      muted: true,
      inventory: { ...emptyInventory(), net: 2, magnet: 1, chutao: 1, streak: 1 },
      loadout: ['magnet', 'chutao'] as const,
    }
    await store.save({ ...save, loadout: [...save.loadout] })
    expect(await store.load()).toEqual({ ...save, loadout: [...save.loadout] })
  })

  it('ignora save corrompido e começa do zero', async () => {
    const storage = new MemoryStorage()
    await storage.set([SAVE_KEY], ['{oops'])
    const store = new SaveStore(storage)
    expect(await store.load()).toEqual(DEFAULT_SAVE)
  })

  it('reset apaga o save e devolve os defaults', async () => {
    const storage = new MemoryStorage()
    const store = new SaveStore(storage)
    await store.save({
      ...createDefaultSave(),
      bestMeters: 900,
      totalCoins: 12,
      muted: true,
    })
    expect(await store.reset()).toEqual(DEFAULT_SAVE)
    expect(await store.load()).toEqual(DEFAULT_SAVE)
  })

  it('não lança quando o storage falha', async () => {
    const broken: PlatformStorage = {
      get: () => Promise.reject(new Error('blocked')),
      set: () => Promise.reject(new Error('blocked')),
      remove: () => Promise.reject(new Error('blocked')),
    }
    const store = new SaveStore(broken)
    expect(await store.load()).toEqual(DEFAULT_SAVE)
    await expect(store.save(DEFAULT_SAVE)).resolves.toBeUndefined()
  })

  it('faz roundtrip de cosméticos e dailyBest', async () => {
    const storage = new MemoryStorage()
    const store = new SaveStore(storage)
    const save: SaveV1 = {
      ...createDefaultSave(),
      totalCoins: 250,
      unlockedBalls: ['classic', 'golden_sunset'],
      equippedBall: 'golden_sunset',
      unlockedTrails: ['classic', 'sparks'],
      equippedTrail: 'sparks',
      dailyBest: { date: '2026-12-18', meters: 640, modifierId: 'glass_world' },
    }
    await store.save(save)
    expect(await store.load()).toEqual(save)
  })

  it('faz roundtrip de missões e startChapter', async () => {
    const storage = new MemoryStorage()
    const store = new SaveStore(storage)
    const save: SaveV1 = {
      ...createDefaultSave(),
      missions: {
        active: [
          { id: 'clutch_5_total', progress: 3 },
          { id: 'reach_400m', progress: 0 },
          { id: 'goals_3_total', progress: 2 },
        ],
        completedCount: 4,
        rankXp: 230,
        nextSeed: 4242,
      },
      startChapter: 2,
    }
    await store.save(save)
    expect(await store.load()).toEqual(save)
  })

  it('faz roundtrip de discoveredCombos (W9.3)', async () => {
    const storage = new MemoryStorage()
    const store = new SaveStore(storage)
    const save: SaveV1 = {
      ...createDefaultSave(),
      discoveredCombos: ['goldenVacuum', 'guidedMissile', 'titanSmash'],
    }
    await store.save(save)
    const loaded = await store.load()
    expect(loaded.discoveredCombos).toEqual(['goldenVacuum', 'guidedMissile', 'titanSmash'])
    expect(loaded).toEqual(save)
  })
})

describe('sanitizeSave', () => {
  it('defaults dos cosméticos e dailyBest em save novo', () => {
    const save = createDefaultSave()
    expect(save.unlockedBalls).toEqual(['classic'])
    expect(save.equippedBall).toBe('classic')
    expect(save.unlockedTrails).toEqual(['classic'])
    expect(save.equippedTrail).toBe('classic')
    expect(save.dailyBest).toBeNull()
    expect(save.discoveredCombos).toEqual([])
    expect(DEFAULT_SAVE.unlockedBalls).toEqual(['classic'])
    expect(DEFAULT_SAVE.dailyBest).toBeNull()
    expect(DEFAULT_SAVE.discoveredCombos).toEqual([])
  })

  it('save 0.12.x sem cosméticos/dailyBest migra sem perder o resto', () => {
    const save = sanitizeSave({
      version: 1,
      bestMeters: 820,
      totalCoins: 140,
      muted: true,
      inventory: { net: 1, magnet: 0, chutao: 1, streak: 0 },
      loadout: ['net', 'chutao'],
      chapters: { '2': { bestMeters: 320, medal: 'silver' } },
      missions: {
        active: [
          { id: 'clutch_5_total', progress: 3 },
          { id: 'reach_400m', progress: 0 },
          { id: 'goals_3_total', progress: 2 },
        ],
        completedCount: 4,
        rankXp: 230,
        nextSeed: 4242,
      },
      startChapter: 2,
    })
    expect(save.unlockedBalls).toEqual(['classic'])
    expect(save.equippedBall).toBe('classic')
    expect(save.unlockedTrails).toEqual(['classic'])
    expect(save.equippedTrail).toBe('classic')
    expect(save.dailyBest).toBeNull()
    expect(save.discoveredCombos).toEqual([])
    expect(save.chapters).toEqual({ '2': { bestMeters: 320, medal: 'silver' } })
    expect(save.missions.rankXp).toBe(230)
    expect(save.startChapter).toBe(2)
    expect(save.totalCoins).toBe(140)
    // W7: 'net' sai do loadout, mas inventory.net é preservado.
    expect(save.inventory).toEqual({ ...emptyInventory(), net: 1, chutao: 1 })
    expect(save.loadout).toEqual(['chutao'])
  })

  it('sanitiza inválidos/duplicados em unlocked e clampa equipados não desbloqueados', () => {
    const save = sanitizeSave({
      unlockedBalls: ['legend_gold', 'bogus', 'legend_gold', 'classic', 42],
      equippedBall: 'fireball',
      unlockedTrails: ['chalk', 'chalk', 'street_beat', 'classic'],
      equippedTrail: 'chalk',
    })
    expect(save.unlockedBalls).toEqual(['classic', 'legend_gold'])
    expect(save.equippedBall).toBe('classic')
    expect(save.unlockedTrails).toEqual(['classic', 'chalk'])
    expect(save.equippedTrail).toBe('chalk')

    const equipValid = sanitizeSave({
      unlockedBalls: ['classic', 'fireball'],
      equippedBall: 'fireball',
      unlockedTrails: ['classic', 'chalk'],
      equippedTrail: 'chalk',
    })
    expect(equipValid.equippedBall).toBe('fireball')
    expect(equipValid.equippedTrail).toBe('chalk')

    const corruptLists = sanitizeSave({
      unlockedBalls: 'classic',
      equippedBall: 'fireball',
      unlockedTrails: { 0: 'chalk' },
      equippedTrail: 'chalk',
    })
    expect(corruptLists.unlockedBalls).toEqual(['classic'])
    expect(corruptLists.equippedBall).toBe('classic')
    expect(corruptLists.unlockedTrails).toEqual(['classic'])
    expect(corruptLists.equippedTrail).toBe('classic')
  })

  it('não compartilha listas de cosméticos entre saves', () => {
    const first = createDefaultSave()
    const second = createDefaultSave()
    first.unlockedBalls.push('legend_gold')
    first.unlockedTrails.push('stardust')
    expect(second.unlockedBalls).toEqual(['classic'])
    expect(second.unlockedTrails).toEqual(['classic'])
    expect(DEFAULT_SAVE.unlockedBalls).toEqual(['classic'])
    expect(DEFAULT_SAVE.unlockedTrails).toEqual(['classic'])
  })

  it('sanitiza discoveredCombos: filtra inválidos, deduplica e aceita saves antigos', () => {
    expect(sanitizeSave({}).discoveredCombos).toEqual([])
    expect(sanitizeSave({ discoveredCombos: 'goldenVacuum' }).discoveredCombos).toEqual([])
    expect(
      sanitizeSave({
        discoveredCombos: [
          'titanSmash',
          'goldenVacuum',
          'bogus',
          'titanSmash',
          42,
          null,
          'guidedMissile',
        ],
      }).discoveredCombos,
    ).toEqual(['titanSmash', 'goldenVacuum', 'guidedMissile'])
    const first = sanitizeSave(null)
    const second = sanitizeSave(null)
    first.discoveredCombos.push('titanSmash')
    expect(second.discoveredCombos).toEqual([])
    expect(DEFAULT_SAVE.discoveredCombos).toEqual([])
  })

  it('aceita dailyBest válido e arredonda metros', () => {
    expect(
      sanitizeSave({
        dailyBest: { date: '2026-12-18', meters: 640.4, modifierId: 'glass_world' },
      }).dailyBest,
    ).toEqual({ date: '2026-12-18', meters: 640, modifierId: 'glass_world' })
    expect(
      sanitizeSave({
        dailyBest: { date: '2024-02-29', meters: 0, modifierId: 'low_gravity' },
      }).dailyBest,
    ).toEqual({ date: '2024-02-29', meters: 0, modifierId: 'low_gravity' })
    expect(
      sanitizeSave({
        dailyBest: { date: '2026-12-18', meters: 999_999, modifierId: 'turbo_falls' },
      }).dailyBest,
    ).toEqual({ date: '2026-12-18', meters: 100_000, modifierId: 'turbo_falls' })
  })

  it('rejeita dailyBest inválido, parcial ou com lixo', () => {
    const invalidEntries: unknown[] = [
      null,
      undefined,
      'x',
      123,
      [],
      { date: '2026-02-30', meters: 100, modifierId: 'low_gravity' },
      { date: '2026-12-18', meters: -1, modifierId: 'low_gravity' },
      { date: '2026-12-18', meters: Number.NaN, modifierId: 'low_gravity' },
      { date: '2026-12-18', meters: Infinity, modifierId: 'low_gravity' },
      { date: '2026-12-18', meters: '640', modifierId: 'low_gravity' },
      { date: '2026-12-18', meters: 640, modifierId: 'nope' },
      { date: '2026-12-18', meters: 640 },
      { date: '2026-12-18', modifierId: 'low_gravity' },
      { meters: 640, modifierId: 'low_gravity' },
    ]
    for (const dailyBest of invalidEntries) {
      expect(sanitizeSave({ dailyBest }).dailyBest).toBeNull()
    }
  })

  it('limita números inválidos e negativos', () => {
    const save = sanitizeSave({ bestMeters: -50, totalCoins: Number.NaN })
    expect(save.bestMeters).toBe(0)
    expect(save.totalCoins).toBe(0)
  })

  it('aceita campos desconhecidos e força a versão atual', () => {
    const save = sanitizeSave({
      version: 99,
      bestMeters: 12.9,
      totalCoins: 3,
      muted: 'yes',
      extra: 1,
    })
    expect(save).toEqual({
      ...createDefaultSave(),
      bestMeters: 12.9,
      totalCoins: 3,
      muted: false,
    })
  })

  it('não aceita lixo', () => {
    expect(sanitizeSave(null)).toEqual(DEFAULT_SAVE)
    expect(sanitizeSave('x')).toEqual(DEFAULT_SAVE)
    expect(sanitizeSave([])).toEqual(DEFAULT_SAVE)
  })

  it('save antigo sem loja ganha inventário e loadout vazios', () => {
    const save = sanitizeSave({ version: 1, bestMeters: 500, totalCoins: 20, muted: false })
    expect(save.inventory).toEqual(emptyInventory())
    expect(save.loadout).toEqual([])
  })

  it('clampa o inventário e limpa o loadout inválido', () => {
    const save = sanitizeSave({
      inventory: { net: -3, magnet: 2.9, chutao: 1_000_000, hacked: 5 },
      loadout: ['chutao', 'chutao', 'net', 'magnet', 'unknown', 'hacked'],
    })
    expect(save.inventory).toEqual({
      ...emptyInventory(),
      net: 0,
      magnet: 2,
      chutao: 999,
    })
    // chutao tem posse e entra; net é passivo (e foi clampado para 0) e sai;
    // magnet entra; 'unknown'/'hacked' e a repetição de chutao são descartados.
    expect(save.loadout).toEqual(['chutao', 'magnet'])
  })

  it('W7: migra loadout antigo com net para só ativáveis sem perder inventory.net', () => {
    const save = sanitizeSave({
      version: 1,
      totalCoins: 500,
      inventory: { net: 3, magnet: 2, chutao: 1, streak: 1 },
      loadout: ['net', 'magnet', 'chutao'],
    })
    expect(save.loadout).toEqual(['magnet', 'chutao'])
    expect(save.inventory).toEqual({
      ...emptyInventory(),
      net: 3,
      magnet: 2,
      chutao: 1,
      streak: 1,
    })
    expect(save.totalCoins).toBe(500)
  })

  it('W7: passivos coin_doubler/net nunca entram no loadout sanitizado', () => {
    const save = sanitizeSave({
      inventory: { ...emptyInventory(), net: 1, coin_doubler: 2, fever: 1, slow_fall: 1 },
      loadout: ['coin_doubler', 'fever', 'net', 'slow_fall', 'magnet'],
    })
    expect(save.loadout).toEqual(['fever', 'slow_fall'])
    expect(save.inventory.net).toBe(1)
    expect(save.inventory.coin_doubler).toBe(2)
  })

  it('W7: inventário antigo sem chaves novas ganha 0 e preserva as existentes', () => {
    const save = sanitizeSave({
      inventory: { net: 2, magnet: 1, chutao: 0, streak: 4 },
    })
    expect(save.inventory).toEqual({
      ...emptyInventory(),
      net: 2,
      magnet: 1,
      streak: 4,
    })
    expect(save.inventory.fever).toBe(0)
    expect(save.inventory.slow_fall).toBe(0)
    expect(save.inventory.coin_doubler).toBe(0)
  })

  it('não compartilha o inventário do DEFAULT_SAVE entre saves', () => {
    const first = sanitizeSave(null)
    const second = sanitizeSave(null)
    first.inventory.net = 9
    expect(second.inventory.net).toBe(0)
    expect(DEFAULT_SAVE.inventory.net).toBe(0)
  })

  it('não compartilha missões nem arrays entre saves', () => {
    const first = sanitizeSave(null)
    const second = sanitizeSave(null)
    expect(second.missions).toEqual(createMissionsSave())
    expect(DEFAULT_SAVE.missions).toEqual(createMissionsSave())
    first.missions.active[0]!.progress = 4
    first.missions.active.pop()
    expect(second.missions.active).toHaveLength(3)
    expect(second.missions.active[0]!.progress).toBe(0)
    expect(DEFAULT_SAVE.missions.active).toHaveLength(3)
    expect(DEFAULT_SAVE.missions.active[0]!.progress).toBe(0)
  })

  it('save antigo 0.12.x sem missões/startChapter carrega com defaults seguros e preserva o resto', () => {
    const save = sanitizeSave({
      version: 1,
      bestMeters: 820,
      totalCoins: 140,
      muted: true,
      inventory: { net: 1, magnet: 0, chutao: 1, streak: 0 },
      loadout: ['net', 'chutao'],
      chapters: {
        '1': { bestMeters: 250, medal: 'gold' },
        '2': { bestMeters: 320, medal: 'bronze' },
      },
    })
    expect(save.version).toBe(1)
    expect(save.bestMeters).toBe(820)
    expect(save.totalCoins).toBe(140)
    expect(save.muted).toBe(true)
    expect(save.inventory).toEqual({ ...emptyInventory(), net: 1, chutao: 1 })
    expect(save.loadout).toEqual(['chutao'])
    expect(save.chapters).toEqual({
      '1': { bestMeters: 250, medal: 'gold' },
      '2': { bestMeters: 320, medal: 'bronze' },
    })
    expect(save.missions).toEqual(createMissionsSave())
    expect(save.missions.completedCount).toBe(0)
    expect(save.missions.rankXp).toBe(0)
    expect(save.startChapter).toBeUndefined()
    expect('startChapter' in save).toBe(false)
  })

  it('sanitiza missões inválidas e startChapter fora de 1..6', () => {
    const save = sanitizeSave({
      missions: {
        active: [
          { id: 'reach_400m', progress: 50 },
          { id: 'reach_400m', progress: 0 },
          { id: 'bogus', progress: 2 },
          { id: 'clutch_5_total', progress: 99 },
        ],
        completedCount: -5,
        rankXp: -10,
        nextSeed: 'oxe',
      },
      startChapter: 9,
    })
    expect(save.startChapter).toBeUndefined()
    expect(save.missions.active).toHaveLength(3)
    expect(new Set(save.missions.active.map((slot) => slot.id)).size).toBe(3)
    expect(save.missions.active.find((slot) => slot.id === 'reach_400m')?.progress).toBe(0)
    expect(save.missions.active.find((slot) => slot.id === 'clutch_5_total')?.progress).toBe(4)
    expect(save.missions.completedCount).toBe(0)
    expect(save.missions.rankXp).toBe(0)
    expect(Number.isInteger(save.missions.nextSeed)).toBe(true)
    expect(save.missions.nextSeed).toBeGreaterThanOrEqual(0)
  })

  it('aceita startChapter inteiro de 1 a 6 e rejeita inválidos', () => {
    for (let chapter = 1; chapter <= 6; chapter += 1) {
      expect(sanitizeSave({ startChapter: chapter }).startChapter).toBe(chapter)
    }
    for (const invalid of [0, 7, -1, 2.5, '2', null, undefined, Number.NaN, Infinity]) {
      const save = sanitizeSave({ startChapter: invalid })
      expect(save.startChapter).toBeUndefined()
      expect('startChapter' in save).toBe(false)
    }
  })

  it('faz roundtrip das missões persistidas válidas sem trocar ids nem progresso', () => {
    const missions = {
      active: [
        { id: 'clutch_5_total', progress: 3 },
        { id: 'reach_400m', progress: 0 },
        { id: 'goals_3_total', progress: 2 },
      ],
      completedCount: 4,
      rankXp: 230,
      nextSeed: 4242,
    }
    const save = sanitizeSave({ missions, startChapter: 3 })
    expect(save.missions).toEqual(missions)
    expect(save.startChapter).toBe(3)
  })
})
