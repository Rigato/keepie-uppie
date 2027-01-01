/**
 * Catálogo puro dos sprites PNG de entidades/coletáveis (Onda 8.1 / B8.1.1,
 * Onda 8.2 / B8.2.1 e Onda 9.2 / B9.2.2: 6 originais + 3 breakables + 9 pickups).
 *
 * Os caminhos são estritamente relativos (`./assets/sprites/<id>.png`) para
 * funcionar em GitHub Pages e no ZIP dos portais. A UI pré-carrega cada chave
 * no `BootScene`; se a textura faltar, cada consumidor cai no fallback
 * procedural sem quebrar o boot.
 *
 * Os helpers de dimensionamento preservam a proporção nativa do PNG (nunca
 * achatam) e não dependem de Phaser/DOM.
 */
export type SpriteId =
  | 'coin'
  | 'coin_special'
  | 'barrier_player_a'
  | 'barrier_player_b'
  | 'bumper'
  | 'spring'
  | 'breakable_wood'
  | 'breakable_metal'
  | 'breakable_vault'
  | 'pickup_magnet'
  | 'pickup_aimed'
  | 'pickup_sweet'
  | 'pickup_feather'
  | 'pickup_bounce_floor'
  | 'pickup_coin_trail'
  | 'pickup_wrecking_ball'
  | 'pickup_adrenaline'
  | 'pickup_giant_ball'

export interface SpriteAssetInfo {
  id: SpriteId
  /** Dimensões nativas do PNG (usadas para escala e checagem no smoke). */
  width: number
  height: number
}

/** Prefixo estável das chaves no TextureManager do Phaser. */
export const SPRITE_TEXTURE_PREFIX = 'keepie-sprite-'

export const SPRITES: Readonly<Record<SpriteId, SpriteAssetInfo>> = Object.freeze({
  // W9.1 / B9.1.2: moedas em PNG POT 64×64 (mipmaps/trilinear).
  coin: Object.freeze({ id: 'coin', width: 64, height: 64 }),
  coin_special: Object.freeze({ id: 'coin_special', width: 64, height: 64 }),
  barrier_player_a: Object.freeze({ id: 'barrier_player_a', width: 52, height: 108 }),
  barrier_player_b: Object.freeze({ id: 'barrier_player_b', width: 52, height: 108 }),
  bumper: Object.freeze({ id: 'bumper', width: 128, height: 128 }),
  spring: Object.freeze({ id: 'spring', width: 144, height: 72 }),
  breakable_wood: Object.freeze({ id: 'breakable_wood', width: 256, height: 52 }),
  breakable_metal: Object.freeze({ id: 'breakable_metal', width: 256, height: 43 }),
  breakable_vault: Object.freeze({ id: 'breakable_vault', width: 256, height: 49 }),
  pickup_magnet: Object.freeze({ id: 'pickup_magnet', width: 128, height: 128 }),
  pickup_aimed: Object.freeze({ id: 'pickup_aimed', width: 128, height: 128 }),
  pickup_sweet: Object.freeze({ id: 'pickup_sweet', width: 128, height: 128 }),
  pickup_feather: Object.freeze({ id: 'pickup_feather', width: 128, height: 128 }),
  pickup_bounce_floor: Object.freeze({ id: 'pickup_bounce_floor', width: 128, height: 128 }),
  // W9.2 / B9.2.2: 4 novos medalhões POT 128×128.
  pickup_coin_trail: Object.freeze({ id: 'pickup_coin_trail', width: 128, height: 128 }),
  pickup_wrecking_ball: Object.freeze({ id: 'pickup_wrecking_ball', width: 128, height: 128 }),
  pickup_adrenaline: Object.freeze({ id: 'pickup_adrenaline', width: 128, height: 128 }),
  pickup_giant_ball: Object.freeze({ id: 'pickup_giant_ball', width: 128, height: 128 }),
})

export const SPRITE_IDS: readonly SpriteId[] = Object.freeze([
  'coin',
  'coin_special',
  'barrier_player_a',
  'barrier_player_b',
  'bumper',
  'spring',
  'breakable_wood',
  'breakable_metal',
  'breakable_vault',
  'pickup_magnet',
  'pickup_aimed',
  'pickup_sweet',
  'pickup_feather',
  'pickup_bounce_floor',
  'pickup_coin_trail',
  'pickup_wrecking_ball',
  'pickup_adrenaline',
  'pickup_giant_ball',
])

export interface SpriteSize {
  width: number
  height: number
}

/** Caminho relativo do PNG de um sprite. */
export function spriteAssetPath(id: SpriteId): string {
  return `./assets/sprites/${id}.png`
}

/** Chave estável do sprite no TextureManager do Phaser. */
export function spriteTextureKey(id: SpriteId): string {
  return `${SPRITE_TEXTURE_PREFIX}${id}`
}

/** Indica se um valor pode ser usado como dimensão alvo (finito e > 0). */
function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

/** Busca as dimensões nativas; devolve `null` para id desconhecido em runtime. */
function nativeSize(id: SpriteId): SpriteSize | null {
  const info: SpriteAssetInfo | undefined = SPRITES[id]
  if (!info || !isPositiveFinite(info.width) || !isPositiveFinite(info.height)) return null
  return { width: info.width, height: info.height }
}

const EMPTY_SIZE: Readonly<SpriteSize> = Object.freeze({ width: 0, height: 0 })

/**
 * Proporção nativa `width / height` do sprite. Ids desconhecidos em runtime
 * caem para `1` (quadrado) em vez de gerar NaN.
 */
export function spriteAspectRatio(id: SpriteId): number {
  const size = nativeSize(id)
  return size ? size.width / size.height : 1
}

/**
 * "Contain": maior tamanho que cabe na caixa `maxWidth × maxHeight`
 * preservando a proporção nativa, com `scale = min(maxW/nativeW, maxH/nativeH)`.
 *
 * A caixa é um alvo, não um teto de ampliação: se a caixa for maior que o PNG
 * nativo o sprite é ampliado proporcionalmente. Pelo menos um dos lados toca o
 * limite da caixa.
 *
 * Entradas inválidas (`<= 0`, `NaN`, `Infinity`) em `maxWidth`/`maxHeight`
 * retornam `{ width: 0, height: 0 }`.
 */
export function fitSpriteSize(id: SpriteId, maxWidth: number, maxHeight: number): SpriteSize {
  const native = nativeSize(id)
  if (!native || !isPositiveFinite(maxWidth) || !isPositiveFinite(maxHeight)) {
    return { ...EMPTY_SIZE }
  }
  const scale = Math.min(maxWidth / native.width, maxHeight / native.height)
  return {
    width: native.width * scale,
    height: native.height * scale,
  }
}

/**
 * Largura dada, altura derivada pela proporção nativa exata:
 * `height = width * nativeH / nativeW`.
 *
 * `width` inválido (`<= 0`, `NaN`, `Infinity`) retorna `{ width: 0, height: 0 }`.
 */
export function spriteSizeForWidth(id: SpriteId, width: number): SpriteSize {
  const native = nativeSize(id)
  if (!native || !isPositiveFinite(width)) return { ...EMPTY_SIZE }
  return {
    width,
    height: (width * native.height) / native.width,
  }
}

/**
 * Altura dada, largura derivada pela proporção nativa exata:
 * `width = height * nativeW / nativeH`.
 *
 * `height` inválido (`<= 0`, `NaN`, `Infinity`) retorna `{ width: 0, height: 0 }`.
 */
export function spriteSizeForHeight(id: SpriteId, height: number): SpriteSize {
  const native = nativeSize(id)
  if (!native || !isPositiveFinite(height)) return { ...EMPTY_SIZE }
  return {
    width: (height * native.width) / native.height,
    height,
  }
}
