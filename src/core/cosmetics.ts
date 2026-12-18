import { CONSUMABLES, CONSUMABLE_IDS, type ConsumableId } from './consumables'

/**
 * Catálogo puro de cosméticos da loja (Onda 4 / B4.1).
 *
 * Bolas e rastros são compras permanentes: desbloqueiam uma vez e ficam
 * disponíveis para sempre. O módulo não conhece Phaser, DOM nem storage —
 * apenas catálogo, preços e helpers de sanitização/compra.
 */

export type BallId =
  | 'classic'
  | 'street_beat'
  | 'golden_sunset'
  | 'fireball'
  | 'retro_70s'
  | 'cosmic_orb'
  | 'legend_gold'

export type TrailId = 'classic' | 'chalk' | 'sparks' | 'sunset' | 'stardust'

export interface CosmeticItem {
  id: string
  /** Nome in-game (inglês). */
  name: string
  /** Preço em moedas; 0 = item padrão grátis. */
  price: number
}

export interface BallDef extends CosmeticItem {
  id: BallId
  /** `true` = desenhada proceduralmente (sem PNG). */
  procedural: boolean
  /** Caminho relativo do PNG (`./assets/balls/<id>.png`); `null` se procedural. */
  assetPath: string | null
}

export interface TrailDef extends CosmeticItem {
  id: TrailId
}

export const DEFAULT_BALL_ID: BallId = 'classic'
export const DEFAULT_TRAIL_ID: TrailId = 'classic'

/** As 7 bolas, em ordem estável de exibição. Preços `[TESTE]`. */
export const BALLS: readonly BallDef[] = Object.freeze([
  Object.freeze({
    id: 'classic',
    name: 'CLASSIC',
    price: 0,
    procedural: true,
    assetPath: null,
  }),
  Object.freeze({
    id: 'street_beat',
    name: 'STREET BEAT',
    price: 200,
    procedural: false,
    assetPath: './assets/balls/street_beat.png',
  }),
  Object.freeze({
    id: 'golden_sunset',
    name: 'GOLDEN SUNSET',
    price: 350,
    procedural: false,
    assetPath: './assets/balls/golden_sunset.png',
  }),
  Object.freeze({
    id: 'fireball',
    name: 'FIREBALL',
    price: 500,
    procedural: false,
    assetPath: './assets/balls/fireball.png',
  }),
  Object.freeze({
    id: 'retro_70s',
    name: 'RETRO 70S',
    price: 650,
    procedural: false,
    assetPath: './assets/balls/retro_70s.png',
  }),
  Object.freeze({
    id: 'cosmic_orb',
    name: 'COSMIC ORB',
    price: 900,
    procedural: false,
    assetPath: './assets/balls/cosmic_orb.png',
  }),
  Object.freeze({
    id: 'legend_gold',
    name: 'LEGEND GOLD',
    price: 1500,
    procedural: false,
    assetPath: './assets/balls/legend_gold.png',
  }),
])

/** Os 5 rastros procedurais, em ordem estável de exibição. Preços `[TESTE]`. */
export const TRAILS: readonly TrailDef[] = Object.freeze([
  Object.freeze({ id: 'classic', name: 'CLASSIC', price: 0 }),
  Object.freeze({ id: 'chalk', name: 'CHALK DUST', price: 150 }),
  Object.freeze({ id: 'sparks', name: 'SPARKS', price: 300 }),
  Object.freeze({ id: 'sunset', name: 'SUNSET RIBBON', price: 450 }),
  Object.freeze({ id: 'stardust', name: 'STARDUST', price: 700 }),
])

function indexById<T extends { id: string }>(items: readonly T[]): Readonly<Record<string, T>> {
  const out: Record<string, T> = {}
  for (const item of items) out[item.id] = item
  return out
}

export const BALL_CATALOG: Readonly<Record<BallId, BallDef>> = indexById(BALLS) as Record<
  BallId,
  BallDef
>
export const TRAIL_CATALOG: Readonly<Record<TrailId, TrailDef>> = indexById(TRAILS) as Record<
  TrailId,
  TrailDef
>

export function getBall(id: string): BallDef | undefined {
  return Object.prototype.hasOwnProperty.call(BALL_CATALOG, id)
    ? BALL_CATALOG[id as BallId]
    : undefined
}

export function getTrail(id: string): TrailDef | undefined {
  return Object.prototype.hasOwnProperty.call(TRAIL_CATALOG, id)
    ? TRAIL_CATALOG[id as TrailId]
    : undefined
}

/** Caminho relativo do PNG da bola; `null` para a `classic` ou id desconhecido. */
export function ballAssetPath(id: string): string | null {
  return getBall(id)?.assetPath ?? null
}

/**
 * Lista de bolas desbloqueadas vinda do storage: só ids conhecidos, sem
 * duplicatas, sempre com `classic`, na ordem do catálogo.
 */
export function sanitizeUnlockedBalls(raw: unknown): string[] {
  const owned = new Set<string>()
  if (Array.isArray(raw)) {
    for (const value of raw) {
      if (typeof value === 'string' && getBall(value)) owned.add(value)
    }
  }
  owned.add(DEFAULT_BALL_ID)
  return BALLS.filter((ball) => owned.has(ball.id)).map((ball) => ball.id)
}

/** Mesma sanitização para rastros: sempre inclui `classic`. */
export function sanitizeUnlockedTrails(raw: unknown): string[] {
  const owned = new Set<string>()
  if (Array.isArray(raw)) {
    for (const value of raw) {
      if (typeof value === 'string' && getTrail(value)) owned.add(value)
    }
  }
  owned.add(DEFAULT_TRAIL_ID)
  return TRAILS.filter((trail) => owned.has(trail.id)).map((trail) => trail.id)
}

function sanitizeEquipped(
  raw: unknown,
  unlocked: readonly string[],
  catalog: readonly { id: string }[],
  fallback: string,
): string {
  // Só considera desbloqueadas válidas de verdade (ignora lixo em `unlocked`).
  const valid = new Set(
    unlocked.filter(
      (id): id is string => typeof id === 'string' && catalog.some((item) => item.id === id),
    ),
  )
  if (typeof raw === 'string' && valid.has(raw)) return raw
  if (valid.has(fallback)) return fallback
  const first = catalog.find((item) => valid.has(item.id))
  return first ? first.id : fallback
}

/** Bola equipada deve estar desbloqueada; senão cai para `classic` (ou primeira válida). */
export function sanitizeEquippedBall(raw: unknown, unlocked: readonly string[]): string {
  return sanitizeEquipped(raw, unlocked, BALLS, DEFAULT_BALL_ID)
}

/** Rastro equipado deve estar desbloqueado; senão cai para `classic` (ou primeiro válido). */
export function sanitizeEquippedTrail(raw: unknown, unlocked: readonly string[]): string {
  return sanitizeEquipped(raw, unlocked, TRAILS, DEFAULT_TRAIL_ID)
}

export function isBallUnlocked(unlocked: readonly string[], id: string): boolean {
  return getBall(id) !== undefined && unlocked.includes(id)
}

export function isTrailUnlocked(unlocked: readonly string[], id: string): boolean {
  return getTrail(id) !== undefined && unlocked.includes(id)
}

function cosmeticDef(id: string): CosmeticItem | undefined {
  return getBall(id) ?? getTrail(id)
}

/**
 * Compra permanente: item conhecido, ainda não desbloqueado, com preço > 0 e
 * moedas suficientes. O gasto fica na cena/save; aqui é só a regra.
 */
export function canBuyCosmetic(
  id: string,
  totalCoins: number,
  unlocked: readonly string[],
): boolean {
  const def = cosmeticDef(id)
  if (!def || def.price <= 0) return false
  if (unlocked.includes(id)) return false
  return typeof totalCoins === 'number' && Number.isFinite(totalCoins) && totalCoins >= def.price
}

/** Devolve uma lista nova de bolas desbloqueadas com `id` incluído (se conhecido). */
export function unlockBall(unlocked: readonly string[], id: string): string[] {
  return sanitizeUnlockedBalls([...unlocked, id])
}

/** Devolve uma lista nova de rastros desbloqueados com `id` incluído (se conhecido). */
export function unlockTrail(unlocked: readonly string[], id: string): string[] {
  return sanitizeUnlockedTrails([...unlocked, id])
}

/**
 * Retrato mínimo do save para o cálculo do badge da loja. Estruturalmente
 * compatível com `SaveV1`, sem criar dependência de `platform/` em `core/`.
 */
export interface ShopOwnershipSnapshot {
  /** Unidades de consumíveis no inventário (`> 0` = possuído). */
  inventory?: Partial<Record<ConsumableId, number>> | null
  /** Equipados na próxima run (não altera a posse). */
  loadout?: readonly unknown[] | null
  unlockedBalls?: readonly unknown[] | null
  unlockedTrails?: readonly unknown[] | null
}

/**
 * Menor preço entre itens ainda não possuídos (consumíveis zerados no
 * inventário + bolas/rastros não desbloqueados). `null` quando tudo já foi
 * comprado. O badge `!` do SHOP aparece se `cheapest !== null && totalCoins >=
 * cheapest`.
 *
 * Nota: consumível é considerado possuído com pelo menos 1 unidade no
 * inventário — é a mesma regra de `ownedCount`/`canEquip` em `shop.ts`.
 */
export function cheapestUnownedPrice(
  snapshot: ShopOwnershipSnapshot | null | undefined,
): number | null {
  let cheapest: number | null = null
  const consider = (price: number): void => {
    if (!Number.isFinite(price) || price <= 0) return
    if (cheapest === null || price < cheapest) cheapest = price
  }

  const inventory = snapshot?.inventory ?? {}
  for (const id of CONSUMABLE_IDS) {
    const raw = inventory[id]
    const count = typeof raw === 'number' && Number.isFinite(raw) ? Math.floor(raw) : 0
    if (count <= 0) consider(CONSUMABLES[id].price)
  }

  const unlockedBalls = sanitizeUnlockedBalls(snapshot?.unlockedBalls)
  for (const ball of BALLS) {
    if (ball.price > 0 && !unlockedBalls.includes(ball.id)) consider(ball.price)
  }

  const unlockedTrails = sanitizeUnlockedTrails(snapshot?.unlockedTrails)
  for (const trail of TRAILS) {
    if (trail.price > 0 && !unlockedTrails.includes(trail.id)) consider(trail.price)
  }

  return cheapest
}
