/**
 * Desafio Diário (Onda 4 / B4.3): módulo puro, zero backend e determinístico.
 *
 * A data local `YYYY-MM-DD` define simultaneamente o modificador do dia
 * (rotação cíclica pelos 5 modificadores) e a seed do PRNG da run. A mesma data
 * sempre produz o mesmo modificador, a mesma seed e o mesmo texto de share.
 */

export const DAILY_MODIFIER_COUNT = 5

export type DailyModifierId =
  | 'low_gravity'
  | 'glass_world'
  | 'double_goals'
  | 'mega_clutch'
  | 'turbo_falls'

export interface DailyModifier {
  id: DailyModifierId
  /** Nome in-game (inglês). */
  label: string
  /** Descrição curta in-game (inglês). */
  description: string
}

/** Ordem estável: dias consecutivos percorrem este array ciclicamente. */
export const DAILY_MODIFIERS: readonly DailyModifier[] = Object.freeze([
  Object.freeze({
    id: 'low_gravity',
    label: 'LOW GRAVITY',
    description: 'Gravity is lighter for the whole run.',
  }),
  Object.freeze({
    id: 'glass_world',
    label: 'GLASS WORLD',
    description: 'More breakables and vaults on the way up.',
  }),
  Object.freeze({
    id: 'double_goals',
    label: 'DOUBLE GOALS',
    description: 'Goal gaps are half as wide.',
  }),
  Object.freeze({
    id: 'mega_clutch',
    label: 'MEGA CLUTCH',
    description: 'Clutch Kick bonuses pay triple coins.',
  }),
  Object.freeze({
    id: 'turbo_falls',
    label: 'TURBO FALLS',
    description: 'Fall speed starts higher right from 0 m.',
  }),
])

/** Multiplicadores puros para a cena/tuning consumirem. */
export const LOW_GRAVITY_MULTIPLIER = 0.8
export const DOUBLE_GOALS_GAP_MULTIPLIER = 0.5
export const MEGA_CLUTCH_MULTIPLIER = 3
/** Bônus ×2 COINS do Desafio Diário (W9.3 / B9.3.3). [TESTE] */
export const DAILY_COIN_MULTIPLIER = 2

/** Melhor score local do desafio diário persistido no save. */
export interface DailyBest {
  /** Data local `YYYY-MM-DD`. */
  date: string
  meters: number
  modifierId: string
}

export interface DailyInfo {
  dateKey: string
  seed: number
  modifier: DailyModifier
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Data local no formato `YYYY-MM-DD` (nunca UTC). */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const d = date.getDate()
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`
}

interface ParsedDateKey {
  year: number
  month: number
  day: number
}

function parseDateKey(raw: unknown): ParsedDateKey | null {
  if (typeof raw !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) return null
  const daysInMonth = daysInMonthOf(year, month)
  if (day < 1 || day > daysInMonth) return null
  return { year, month, day }
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function daysInMonthOf(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30
  return 31
}

/** `true` se for uma data de calendário válida no formato `YYYY-MM-DD`. */
export function isValidDateKey(raw: unknown): raw is string {
  return parseDateKey(raw) !== null
}

/**
 * Dias inteiros desde 1970-01-01 para uma data de calendário (algoritmo
 * civil-from-days, puro — sem `Date.UTC` e sem limitação de ano).
 */
function daysFromCivil(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year
  const era = Math.floor(y / 400)
  const yoe = y - era * 400
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy
  return era * 146097 + doe - 719468
}

function dayIndexOfKey(dateKey: string): number {
  const parsed = parseDateKey(dateKey)
  if (!parsed) return 0
  return daysFromCivil(parsed.year, parsed.month, parsed.day)
}

/** Hash FNV-1a de 32 bits: seed determinística `uint32` a partir da data. */
export function seedForDateKey(dateKey: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** Modificador determinístico do dia: rotação cíclica estável pelos 5 ids. */
export function dailyModifierForDateKey(dateKey: string): DailyModifier {
  const dayIndex = dayIndexOfKey(dateKey)
  const index = ((dayIndex % DAILY_MODIFIER_COUNT) + DAILY_MODIFIER_COUNT) % DAILY_MODIFIER_COUNT
  return DAILY_MODIFIERS[index]!
}

export function isKnownModifierId(id: unknown): id is DailyModifierId {
  return (
    typeof id === 'string' && DAILY_MODIFIERS.some((modifier) => modifier.id === (id as string))
  )
}

export function getModifier(id: string): DailyModifier | undefined {
  return DAILY_MODIFIERS.find((modifier) => modifier.id === id)
}

/** Informações completas do dia: chave local, seed e modificador. */
export function dailyInfoForDate(date: Date = new Date()): DailyInfo {
  const dateKey = localDateKey(date)
  return {
    dateKey,
    seed: seedForDateKey(dateKey),
    modifier: dailyModifierForDateKey(dateKey),
  }
}

/**
 * Texto curto de share do desafio diário:
 * `Keepie-Uppie Daily YYYY-MM-DD · <N> m · <LABEL>`.
 */
export function formatDailyScore(dateKey: string, meters: number, modifierId: string): string {
  const safeMeters = typeof meters === 'number' && Number.isFinite(meters) ? meters : 0
  const wholeMeters = Math.max(0, Math.round(safeMeters))
  const label = getModifier(modifierId)?.label ?? modifierId
  return `Keepie-Uppie Daily ${dateKey} · ${wholeMeters} m · ${label}`
}
