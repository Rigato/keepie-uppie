import { describe, expect, it } from 'vitest'
import {
  DAILY_MODIFIERS,
  DAILY_MODIFIER_COUNT,
  DOUBLE_GOALS_GAP_MULTIPLIER,
  DAILY_COIN_MULTIPLIER,
  LOW_GRAVITY_MULTIPLIER,
  MEGA_CLUTCH_MULTIPLIER,
  dailyInfoForDate,
  dailyModifierForDateKey,
  formatDailyScore,
  getModifier,
  isKnownModifierId,
  isValidDateKey,
  localDateKey,
  seedForDateKey,
} from '../src/core/daily'

describe('diário: data local', () => {
  it('formata YYYY-MM-DD com zero-pad usando componentes locais', () => {
    expect(localDateKey(new Date(2026, 11, 18, 12, 0, 0))).toBe('2026-12-18')
    expect(localDateKey(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05')
    expect(localDateKey(new Date(2026, 8, 9, 0, 0, 1))).toBe('2026-09-09')
    expect(localDateKey(new Date(2024, 1, 29, 10, 30))).toBe('2024-02-29')
  })

  it('usa o dia local e não UTC (madrugada/noite locais)', () => {
    // 23:30 local de 18/12 não pode virar 19/12 (UTC) nem 18/12 virar 17/12.
    const lateNight = new Date(2026, 11, 18, 23, 30, 0)
    expect(localDateKey(lateNight)).toBe('2026-12-18')
    const earlyMorning = new Date(2026, 11, 18, 0, 15, 0)
    expect(localDateKey(earlyMorning)).toBe('2026-12-18')
  })

  it('valida datas de calendário reais', () => {
    expect(isValidDateKey('2026-12-18')).toBe(true)
    expect(isValidDateKey('2024-02-29')).toBe(true)
    expect(isValidDateKey('2026-02-29')).toBe(false)
    expect(isValidDateKey('2026-02-30')).toBe(false)
    expect(isValidDateKey('2026-13-01')).toBe(false)
    expect(isValidDateKey('2026-00-10')).toBe(false)
    expect(isValidDateKey('2026-04-31')).toBe(false)
    expect(isValidDateKey('2026-4-08')).toBe(false)
    expect(isValidDateKey('2026-04-8')).toBe(false)
    expect(isValidDateKey('2026-04-08 ')).toBe(false)
    expect(isValidDateKey('')).toBe(false)
    expect(isValidDateKey(20261218)).toBe(false)
    expect(isValidDateKey(null)).toBe(false)
    expect(isValidDateKey(undefined)).toBe(false)
  })
})

describe('diário: modificadores e rotação', () => {
  it('tem os 5 modificadores com ids, labels e descrições em inglês', () => {
    expect(DAILY_MODIFIER_COUNT).toBe(5)
    expect(DAILY_MODIFIERS.map((modifier) => [modifier.id, modifier.label])).toEqual([
      ['low_gravity', 'LOW GRAVITY'],
      ['glass_world', 'GLASS WORLD'],
      ['double_goals', 'DOUBLE GOALS'],
      ['mega_clutch', 'MEGA CLUTCH'],
      ['turbo_falls', 'TURBO FALLS'],
    ])
    expect(DAILY_MODIFIERS).toHaveLength(5)
    expect(new Set(DAILY_MODIFIERS.map((modifier) => modifier.id)).size).toBe(5)
    for (const modifier of DAILY_MODIFIERS) {
      expect(modifier.description.length).toBeGreaterThan(0)
      expect(isKnownModifierId(modifier.id)).toBe(true)
      expect(getModifier(modifier.id)).toEqual(modifier)
    }
    expect(isKnownModifierId('nope')).toBe(false)
    expect(isKnownModifierId(123)).toBe(false)
    expect(getModifier('nope')).toBeUndefined()
  })

  it('expõe os multiplicadores puros dos efeitos', () => {
    expect(LOW_GRAVITY_MULTIPLIER).toBe(0.8)
    expect(MEGA_CLUTCH_MULTIPLIER).toBe(3)
    expect(DOUBLE_GOALS_GAP_MULTIPLIER).toBe(0.5)
    expect(DAILY_COIN_MULTIPLIER).toBe(2)
  })

  it('rotaciona ciclicamente pelos 5 modificadores em dias consecutivos', () => {
    const keys = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']
    const ids = keys.map((key) => dailyModifierForDateKey(key).id)
    expect(new Set(ids).size).toBe(5)
    // Dia seguinte ao 5º repete o 1º.
    expect(dailyModifierForDateKey('2026-12-19').id).toBe(ids[0])
    // Mesma data sempre retorna o mesmo modificador.
    expect(dailyModifierForDateKey('2026-12-18').id).toBe(dailyModifierForDateKey('2026-12-18').id)
    // Ordem estável: dias consecutivos avançam exatamente +1 no array (com wrap).
    for (let i = 0; i < ids.length - 1; i += 1) {
      const currentIndex = DAILY_MODIFIERS.findIndex((modifier) => modifier.id === ids[i])
      const nextIndex = DAILY_MODIFIERS.findIndex((modifier) => modifier.id === ids[i + 1])
      expect(nextIndex).toBe((currentIndex + 1) % 5)
    }
  })

  it('atravessa virada de mês/ano mantendo a rotação diária', () => {
    const last = dailyModifierForDateKey('2026-12-31').id
    const first = dailyModifierForDateKey('2027-01-01').id
    const lastIndex = DAILY_MODIFIERS.findIndex((modifier) => modifier.id === last)
    const firstIndex = DAILY_MODIFIERS.findIndex((modifier) => modifier.id === first)
    expect(firstIndex).toBe((lastIndex + 1) % 5)
  })
})

describe('diário: seed determinística', () => {
  it('gera uint32 determinístico e distinto por data', () => {
    const a = seedForDateKey('2026-12-18')
    const b = seedForDateKey('2026-12-18')
    expect(a).toBe(b)
    expect(Number.isInteger(a)).toBe(true)
    expect(a).toBeGreaterThanOrEqual(0)
    expect(a).toBeLessThanOrEqual(0xffff_ffff)
    expect(seedForDateKey('2026-12-19')).not.toBe(a)
    expect(seedForDateKey('2026-12-17')).not.toBe(a)
    // FNV-1a de string vazia = offset basis (0x811c9dc5).
    expect(seedForDateKey('')).toBe(0x811c9dc5)
  })

  it('dailyInfoForDate combina chave local, seed e modificador', () => {
    const date = new Date(2026, 11, 18, 15, 0, 0)
    const info = dailyInfoForDate(date)
    const dateKey = localDateKey(date)
    expect(info.dateKey).toBe('2026-12-18')
    expect(info.seed).toBe(seedForDateKey(dateKey))
    expect(info.modifier).toEqual(dailyModifierForDateKey(dateKey))
    expect(info.modifier.label).toBe(dailyModifierForDateKey(dateKey).label)
  })
})

describe('diário: texto de share', () => {
  it('formata exatamente o exemplo do plano', () => {
    expect(formatDailyScore('2026-12-18', 640, 'glass_world')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 640 m · GLASS WORLD',
    )
  })

  it('arredonda metros finitos e trava negativos/NaN em 0', () => {
    expect(formatDailyScore('2026-12-18', 640.4, 'low_gravity')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 640 m · LOW GRAVITY',
    )
    expect(formatDailyScore('2026-12-18', 640.5, 'low_gravity')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 641 m · LOW GRAVITY',
    )
    expect(formatDailyScore('2026-12-18', -99, 'mega_clutch')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 0 m · MEGA CLUTCH',
    )
    expect(formatDailyScore('2026-12-18', Number.NaN, 'turbo_falls')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 0 m · TURBO FALLS',
    )
    expect(formatDailyScore('2026-12-18', 0, 'double_goals')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 0 m · DOUBLE GOALS',
    )
  })

  it('usa o id como fallback se o modificador for desconhecido', () => {
    expect(formatDailyScore('2026-12-18', 120, 'unknown_mod')).toBe(
      'Keepie-Uppie Daily 2026-12-18 · 120 m · unknown_mod',
    )
  })
})
