import {
  CONSUMABLE_IDS,
  LOADOUT_SIZE,
  emptyInventory,
  isActivatable,
  type ConsumableId,
} from '../core/consumables'
import type { Medal } from '../core/chapters'
import {
  DEFAULT_BALL_ID,
  DEFAULT_TRAIL_ID,
  sanitizeEquippedBall,
  sanitizeEquippedTrail,
  sanitizeUnlockedBalls,
  sanitizeUnlockedTrails,
} from '../core/cosmetics'
import { isValidDateKey, isKnownModifierId, type DailyBest } from '../core/daily'
import {
  createMissionsSave,
  sanitizeMissionsSave,
  type MissionsSave,
} from '../core/missions'
import { sanitizeDiscoveredCombos, type ComboId } from '../core/powerup-combos'
import type { PlatformStorage } from './types'

export const SAVE_KEY = 'save'
export const SAVE_VERSION = 1

/** Progresso persistente de um capítulo (decisão B). */
export interface ChapterSave {
  /** Maior altitude absoluta alcançada no capítulo. */
  bestMeters: number
  /** Melhor medalha já conquistada. */
  medal: Medal | null
}

export interface SaveV1 {
  version: 1
  bestMeters: number
  totalCoins: number
  muted: boolean
  /** Consumíveis comprados e ainda não gastos. */
  inventory: Record<ConsumableId, number>
  /** Consumíveis equipados para a próxima run (sem repetição). */
  loadout: ConsumableId[]
  /** Capítulos: chave = id (1..6). Ausente em saves antigos. */
  chapters: Record<string, ChapterSave>
  /** Missões rotativas persistentes (Onda 3). Ausente em saves 0.12.x antigos. */
  missions: MissionsSave
  /** Capítulo inicial escolhido (1..6). Ausente = C1 na próxima run. */
  startChapter?: number
  /** Bolas desbloqueadas permanentemente; sempre contém `classic`. */
  unlockedBalls: string[]
  /** Bola equipada; precisa estar em `unlockedBalls`. */
  equippedBall: string
  /** Rastros desbloqueados permanentemente; sempre contém `classic`. */
  unlockedTrails: string[]
  /** Rastro equipado; precisa estar em `unlockedTrails`. */
  equippedTrail: string
  /** Melhor score local do Desafio Diário (Onda 4), ou `null` se nunca jogou. */
  dailyBest: DailyBest | null
  /** Combos já formados ao menos uma vez (W9.3). Ausente em saves antigos. */
  discoveredCombos: ComboId[]
}

/** Save novo, com inventário, loadout, missões e cosméticos próprios (sem objetos compartilhados). */
export function createDefaultSave(): SaveV1 {
  return {
    version: SAVE_VERSION,
    bestMeters: 0,
    totalCoins: 0,
    muted: false,
    inventory: emptyInventory(),
    loadout: [],
    chapters: {},
    missions: createMissionsSave(),
    unlockedBalls: sanitizeUnlockedBalls([]),
    equippedBall: DEFAULT_BALL_ID,
    unlockedTrails: sanitizeUnlockedTrails([]),
    equippedTrail: DEFAULT_TRAIL_ID,
    dailyBest: null,
    discoveredCombos: [],
  }
}

export const DEFAULT_SAVE: SaveV1 = createDefaultSave()

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function sanitizeInventory(raw: unknown): Record<ConsumableId, number> {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const inventory = emptyInventory()
  for (const id of CONSUMABLE_IDS) {
    inventory[id] = Math.floor(clampNumber(source[id], 0, 999, 0))
  }
  return inventory
}

/**
 * Loadout válido: só ids ATIVÁVEIS (W7 / B7.2), sem repetição, com posse e no
 * máximo 3. Passivos ('net', 'coin_doubler') nunca entram no loadout: um save
 * antigo com `'net'` no loadout perde só essa entrada, preservando
 * `inventory.net`. Entradas inválidas/corrompidas são descartadas em silêncio.
 */
function sanitizeLoadout(
  raw: unknown,
  inventory: Record<ConsumableId, number>,
): ConsumableId[] {
  if (!Array.isArray(raw)) return []
  const loadout: ConsumableId[] = []
  for (const value of raw) {
    if (typeof value !== 'string') continue
    const id = value as ConsumableId
    if (!isActivatable(id)) continue
    if (loadout.includes(id)) continue
    if (inventory[id] <= 0) continue
    loadout.push(id)
    if (loadout.length >= LOADOUT_SIZE) break
  }
  return loadout
}

function sanitizeChapters(raw: unknown): Record<string, ChapterSave> {
  const out: Record<string, ChapterSave> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(key)
    if (!Number.isInteger(id) || id < 1 || id > 6) continue
    if (!value || typeof value !== 'object') continue
    const entry = value as Record<string, unknown>
    const medal =
      entry.medal === 'bronze' || entry.medal === 'silver' || entry.medal === 'gold'
        ? entry.medal
        : null
    out[String(id)] = {
      bestMeters: clampNumber(entry.bestMeters, 0, 100_000, 0),
      medal,
    }
  }
  return out
}

/** Inteiro de 1 a 6; ausente/inválido vira undefined (C1 quando consumido). */
function sanitizeStartChapter(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) return undefined
  if (raw < 1 || raw > 6) return undefined
  return raw
}

/**
 * `dailyBest` válido exige data `YYYY-MM-DD` de calendário, metros finitos
 * >= 0 (arredondados para inteiro, teto de 100 km como os demais metros) e
 * modificador conhecido. Qualquer campo inválido invalida o objeto inteiro.
 */
function sanitizeDailyBest(raw: unknown): DailyBest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const entry = raw as Record<string, unknown>
  if (!isValidDateKey(entry.date)) return null
  if (typeof entry.meters !== 'number' || !Number.isFinite(entry.meters)) return null
  if (entry.meters < 0) return null
  if (!isKnownModifierId(entry.modifierId)) return null
  return {
    date: entry.date,
    meters: Math.min(100_000, Math.round(entry.meters)),
    modifierId: entry.modifierId,
  }
}

/**
 * Aceita qualquer coisa vinda do storage e devolve um save válido.
 * Save desconhecido/corrompido não derruba o jogo: começa do zero.
 * Saves da 0.2.0 (sem inventário/loja), da 0.11.1 (sem capítulos), da
 * 0.12.2 (sem missões/startChapter), da 0.12.x (sem cosméticos/dailyBest) e
 * da W9.2 (sem discoveredCombos) viram um save com os campos aditivos novos
 * nos defaults seguros, sem perder os campos existentes.
 */
export function sanitizeSave(raw: unknown): SaveV1 {
  if (!raw || typeof raw !== 'object') return createDefaultSave()
  const obj = raw as Record<string, unknown>
  const inventory = sanitizeInventory(obj.inventory)
  const unlockedBalls = sanitizeUnlockedBalls(obj.unlockedBalls)
  const unlockedTrails = sanitizeUnlockedTrails(obj.unlockedTrails)
  const save: SaveV1 = {
    version: SAVE_VERSION,
    bestMeters: clampNumber(obj.bestMeters, 0, 100_000, 0),
    totalCoins: clampNumber(obj.totalCoins, 0, 1_000_000_000, 0),
    muted: obj.muted === true,
    inventory,
    loadout: sanitizeLoadout(obj.loadout, inventory),
    chapters: sanitizeChapters(obj.chapters),
    missions: sanitizeMissionsSave(obj.missions),
    unlockedBalls,
    equippedBall: sanitizeEquippedBall(obj.equippedBall, unlockedBalls),
    unlockedTrails,
    equippedTrail: sanitizeEquippedTrail(obj.equippedTrail, unlockedTrails),
    dailyBest: sanitizeDailyBest(obj.dailyBest),
    discoveredCombos: sanitizeDiscoveredCombos(obj.discoveredCombos),
  }
  const startChapter = sanitizeStartChapter(obj.startChapter)
  if (startChapter !== undefined) save.startChapter = startChapter
  return save
}

/** Persistência do progresso. Única porta de entrada/saída de save do jogo. */
export class SaveStore {
  constructor(private readonly storage: PlatformStorage) {}

  async load(): Promise<SaveV1> {
    try {
      const [raw] = await this.storage.get([SAVE_KEY])
      if (!raw) return createDefaultSave()
      return sanitizeSave(JSON.parse(raw))
    } catch {
      return createDefaultSave()
    }
  }

  async save(save: SaveV1): Promise<void> {
    try {
      await this.storage.set([SAVE_KEY], [JSON.stringify(save)])
    } catch (error) {
      console.warn('[save] falha ao gravar', error)
    }
  }

  async reset(): Promise<SaveV1> {
    try {
      await this.storage.remove([SAVE_KEY])
    } catch {
      // ignore
    }
    return createDefaultSave()
  }
}

/** Formata metros como o HUD exibe: inteiro. */
export function formatMeters(meters: number): string {
  return `${Math.max(0, Math.floor(meters))} m`
}
