/**
 * Catálogo de consumíveis da loja. É dado de design, não de gameplay: os
 * efeitos vivem na cena e os preços são calibração (`[TESTE]`).
 *
 * W7 / B7.2: 7 itens divididos em dois grupos:
 * - Ativáveis (`magnet`, `chutao`, `streak`, `fever`, `slow_fall`): aparecem na
 *   barra da run (3 slots de loadout) e gastam uma unidade quando o jogador
 *   toca no ícone.
 * - Passivos (`net`, `coin_doubler`): nunca ocupam o loadout; entram sozinhos
 *   na run quando há posse e gastam a unidade no disparo automático.
 */
export type ConsumableId =
  | 'net'
  | 'magnet'
  | 'chutao'
  | 'streak'
  | 'fever'
  | 'slow_fall'
  | 'coin_doubler'

/** Consumíveis que o jogador ativa manualmente durante a run. */
export type ActivatableId = 'magnet' | 'chutao' | 'streak' | 'fever' | 'slow_fall'

/** Consumíveis passivos: nunca entram no loadout; o efeito dispara sozinho. */
export type PassiveId = 'net' | 'coin_doubler'

export interface ConsumableDef {
  id: ConsumableId
  /** Nome in-game (inglês, como o resto do HUD). */
  name: string
  /** Descrição curta in-game (inglês). */
  description: string
  /** Preço em moedas. [TESTE] */
  price: number
  /** Passivo = não tem ícone na barra da run; o efeito dispara sozinho. */
  passive: boolean
}

export const CONSUMABLES: Record<ConsumableId, ConsumableDef> = {
  net: {
    id: 'net',
    name: 'SAFETY NET',
    description: 'Saves the ball once when it crosses the death line.',
    price: 125,
    passive: true,
  },
  magnet: {
    id: 'magnet',
    name: 'MAGNET',
    /** 45 s = `TUNING.consumable.magnetDurationMs` (o pickup do mundo é 15 s). */
    description: 'Tap its icon in-game to attract coins for 45s.',
    price: 75,
    passive: false,
  },
  chutao: {
    id: 'chutao',
    name: 'POWER KICK',
    description: 'Tap its icon in-game; your next kick becomes a full-power Banger.',
    price: 100,
    passive: false,
  },
  streak: {
    id: 'streak',
    name: 'STREAK SAVER',
    description: 'Tap its icon in-game to protect your streak from one whiff.',
    price: 60,
    passive: false,
  },
  fever: {
    id: 'fever',
    name: 'FEVER SHOT',
    /** 8 s = `TUNING.streak.feverMs`. [TESTE] */
    description: 'Tap its icon in-game to start ON FIRE! for 8s: double coins and smash breakables.',
    price: 140,
    passive: false,
  },
  slow_fall: {
    id: 'slow_fall',
    name: 'SLOW FALL',
    /** 15 s = `TUNING.consumable.slowFallDurationMs`. [TESTE] */
    description: 'Tap its icon in-game to slow your fall speed for 15s.',
    price: 70,
    passive: false,
  },
  coin_doubler: {
    id: 'coin_doubler',
    name: 'COIN DOUBLER',
    description: 'Doubles all coins collected until the next 1000 m checkpoint.',
    price: 110,
    passive: true,
  },
}

/** Ordem de exibição na loja. */
export const CONSUMABLE_IDS: readonly ConsumableId[] = [
  'net',
  'magnet',
  'chutao',
  'streak',
  'fever',
  'slow_fall',
  'coin_doubler',
]

/** Ordem dos ícones ativáveis na barra da run (ignora os passivos). */
export const ACTIVATABLE_IDS: readonly ActivatableId[] = [
  'magnet',
  'chutao',
  'streak',
  'fever',
  'slow_fall',
]

/** Ordem dos passivos (entram sozinhos na run; nunca no loadout). */
export const PASSIVE_IDS: readonly PassiveId[] = ['net', 'coin_doubler']

/** Slots do loadout pré-run, sem repetição — exclusivo de ativáveis. */
export const LOADOUT_SIZE = 3

export function isConsumableId(value: unknown): value is ConsumableId {
  return typeof value === 'string' && (CONSUMABLE_IDS as readonly string[]).includes(value)
}

export function isActivatable(id: ConsumableId): id is ActivatableId {
  return (ACTIVATABLE_IDS as readonly string[]).includes(id)
}

export function isPassive(id: ConsumableId): id is PassiveId {
  return (PASSIVE_IDS as readonly string[]).includes(id)
}

/** Prefixo das texturas PNG dos ícones carregadas no Phaser. */
export const CONSUMABLE_ICON_PREFIX = 'keepie-icon-'

/** Chave de textura Phaser do ícone PNG do consumível. */
export function consumableIconTextureKey(id: ConsumableId): string {
  return `${CONSUMABLE_ICON_PREFIX}${id}`
}

/** Caminho estritamente relativo do PNG do ícone (W7 / B7.4). */
export function consumableIconAssetPath(id: ConsumableId): string {
  return `./assets/icons/${id}.png`
}

/** Inventário vazio, sempre uma cópia nova. */
export function emptyInventory(): Record<ConsumableId, number> {
  return { net: 0, magnet: 0, chutao: 0, streak: 0, fever: 0, slow_fall: 0, coin_doubler: 0 }
}

/**
 * Fim do Magnet depois de ativar uma fonte. Nunca encurta um efeito ativo:
 * o pickup de 15 s não derruba o consumível de 45 s, mas o consumível estende
 * o pickup. Reativar a mesma fonte renova a partir de `now`.
 */
export function nextMagnetEndsAt(
  now: number,
  currentEndsAt: number,
  durationMs: number,
): number {
  return Math.max(currentEndsAt, now + durationMs)
}
