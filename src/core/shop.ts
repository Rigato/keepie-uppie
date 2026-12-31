import {
  CONSUMABLES,
  LOADOUT_SIZE,
  isActivatable,
  type ConsumableId,
} from './consumables'
import type { SaveV1 } from '../platform/storage'

/** Quantos itens do tipo o jogador possui no pool. */
export function ownedCount(save: SaveV1, id: ConsumableId): number {
  return save.inventory[id] ?? 0
}

/** Preço efetivo: `price` customizado (Pit-Stop) ou o preço base do catálogo. */
function resolvePrice(id: ConsumableId, price?: number): number {
  if (typeof price === 'number' && Number.isFinite(price) && price >= 0) return price
  return CONSUMABLES[id].price
}

export function canBuy(save: SaveV1, id: ConsumableId, price?: number): boolean {
  return save.totalCoins >= resolvePrice(id, price)
}

/**
 * Compra uma unidade: desconta as moedas e devolve um save novo. Sem moedas
 * suficientes, devolve o mesmo save (a loja não deve cobrar parcial).
 * `price` opcional permite o preço inflacionado do Pit-Stop.
 */
export function buy(save: SaveV1, id: ConsumableId, price?: number): SaveV1 {
  if (!canBuy(save, id, price)) return save
  return {
    ...save,
    totalCoins: save.totalCoins - resolvePrice(id, price),
    inventory: {
      ...save.inventory,
      [id]: ownedCount(save, id) + 1,
    },
  }
}

/** IDs ativáveis distintos presentes no loadout cru (ignora passivos/lixo). */
function activatableLoadout(save: SaveV1): ConsumableId[] {
  const out: ConsumableId[] = []
  for (const id of save.loadout) {
    if (!isActivatable(id) || out.includes(id)) continue
    out.push(id)
  }
  return out
}

export function isEquipped(save: SaveV1, id: ConsumableId): boolean {
  return isActivatable(id) && save.loadout.includes(id)
}

/** Equipar exige ser ativável, ter posse, não repetir e caber nos 3 slots. */
export function canEquip(save: SaveV1, id: ConsumableId): boolean {
  if (!isActivatable(id)) return false
  return (
    !isEquipped(save, id) &&
    ownedCount(save, id) > 0 &&
    activatableLoadout(save).length < LOADOUT_SIZE
  )
}

export function toggleEquip(save: SaveV1, id: ConsumableId): SaveV1 {
  if (!isActivatable(id)) return save
  if (isEquipped(save, id)) {
    return { ...save, loadout: save.loadout.filter((item) => item !== id) }
  }
  if (!canEquip(save, id)) return save
  return { ...save, loadout: [...activatableLoadout(save), id] }
}

/**
 * Ativáveis realmente disponíveis para a próxima run: equipados, ativáveis,
 * com posse e sem repetição. Passivos nunca aparecem aqui, mesmo em saves
 * antigos com `'net'` no loadout. É a fonte de verdade da cena.
 */
export function equippedIds(save: SaveV1): ConsumableId[] {
  const seen = new Set<ConsumableId>()
  const ready: ConsumableId[] = []
  for (const id of save.loadout) {
    if (!isActivatable(id)) continue
    if (seen.has(id) || ownedCount(save, id) <= 0) continue
    seen.add(id)
    ready.push(id)
    if (ready.length >= LOADOUT_SIZE) break
  }
  return ready
}

/**
 * Gasta uma unidade. Para ativáveis, quando a última unidade sai o item
 * também sai do loadout (evita slot fantasma). Para passivos, só decrementa
 * o inventário — eles nunca ocupam loadout.
 */
export function consume(save: SaveV1, id: ConsumableId): SaveV1 {
  const count = ownedCount(save, id)
  if (count <= 0) return save
  const nextCount = count - 1
  const next: SaveV1 = {
    ...save,
    inventory: { ...save.inventory, [id]: nextCount },
  }
  if (!isActivatable(id)) return next
  if (nextCount === 0) {
    return { ...next, loadout: save.loadout.filter((item) => item !== id) }
  }
  return next
}
