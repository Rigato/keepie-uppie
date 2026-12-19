import { TUNING } from '../game/tuning'

/**
 * Catálogo puro dos sprites PNG de cenário/props (Onda 5 / B5.1).
 *
 * Os caminhos são estritamente relativos (`./assets/props/<id>.png`) para
 * funcionar em GitHub Pages e no ZIP dos portais. A UI pré-carrega cada chave
 * no `BootScene`; se a textura faltar, cada consumidor cai no fallback
 * procedural sem quebrar o boot.
 */
export type PropId =
  | 'sparrow'
  | 'kite'
  | 'water_tank'
  | 'crate'
  | 'satellite'
  | 'skyline_left'
  | 'skyline_right'

export interface PropAssetInfo {
  id: PropId
  /** Dimensões nativas do PNG (usadas para escala e checagem no smoke). */
  width: number
  height: number
}

export const PROPS: readonly PropAssetInfo[] = Object.freeze([
  Object.freeze({ id: 'sparrow', width: 160, height: 151 }),
  Object.freeze({ id: 'kite', width: 120, height: 140 }),
  Object.freeze({ id: 'water_tank', width: 160, height: 157 }),
  Object.freeze({ id: 'crate', width: 180, height: 158 }),
  Object.freeze({ id: 'satellite', width: 160, height: 128 }),
  Object.freeze({ id: 'skyline_left', width: 180, height: 844 }),
  Object.freeze({ id: 'skyline_right', width: 180, height: 801 }),
])

export const PROP_IDS: readonly PropId[] = Object.freeze(PROPS.map((prop) => prop.id))

/** Caminho relativo do PNG de um prop. */
export function propAssetPath(id: PropId): string {
  return `./assets/props/${id}.png`
}

/** Chave estável do prop no TextureManager do Phaser. */
export function propTextureKey(id: PropId): string {
  return `keepie-prop-${id}`
}

/**
 * Calcula a escala e o tamanho exibido de um sprite preservando a proporção
 * nativa até caber na caixa `maxWidth × maxHeight`. Entradas inválidas caem
 * para a caixa inteira como quadrado de lado 1.
 */
export function fitPropSize(
  texWidth: number,
  texHeight: number,
  maxWidth: number,
  maxHeight: number,
): { scale: number; width: number; height: number } {
  const tw = Number.isFinite(texWidth) && texWidth > 0 ? texWidth : 1
  const th = Number.isFinite(texHeight) && texHeight > 0 ? texHeight : 1
  const mw = Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : 1
  const mh = Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : 1
  const scale = Math.min(mw / tw, mh / th)
  return { scale, width: tw * scale, height: th * scale }
}

export interface BirdSpriteMetrics {
  /** Escala relativa ao PNG nativo. */
  scale: number
  displayWidth: number
  displayHeight: number
}

/**
 * Encaixa o PNG do pardal na hitbox `birdWidth × birdHeight` com uma folga
 * visual para as asas (`TUNING.obstacle.birdVisual`). A colisão/bounds do
 * bando continuam usando os números da hitbox, não o tamanho do sprite.
 */
export function birdSpriteMetrics(
  texWidth: number,
  texHeight: number,
  hitWidth: number = TUNING.obstacle.birdWidth,
  hitHeight: number = TUNING.obstacle.birdHeight,
): BirdSpriteMetrics {
  const v = TUNING.obstacle.birdVisual
  const fitted = fitPropSize(
    texWidth,
    texHeight,
    hitWidth * v.widthFactor,
    hitHeight * v.heightFactor,
  )
  return {
    scale: fitted.scale,
    displayWidth: fitted.width,
    displayHeight: fitted.height,
  }
}

export interface BirdFlapPose {
  /** Inclinação sutil (rad). */
  rotation: number
  /** Squash horizontal (multiplicador em torno de 1). */
  scaleX: number
  /** Squash vertical (multiplicador em torno de 1). */
  scaleY: number
  /** Deslocamento vertical sutil (u). */
  offsetY: number
}

/**
 * Batida sutil do pássaro PNG: pose determinística e periódica em
 * `TUNING.obstacle.birdVisual.flapPeriodMs`, com fase própria por pássaro.
 */
export function birdFlapPose(elapsedMs: number, phaseMs: number = 0): BirdFlapPose {
  const v = TUNING.obstacle.birdVisual
  const t = Number.isFinite(elapsedMs) ? elapsedMs : 0
  const phase = Number.isFinite(phaseMs) ? phaseMs : 0
  const angle = ((t + phase) / v.flapPeriodMs) * Math.PI * 2
  const flap = Math.sin(angle)
  const lift = Math.abs(flap)
  return {
    rotation: flap * v.flapAngleRad,
    scaleX: 1 - lift * v.flapSquashX,
    scaleY: 1 + lift * v.flapSquashY,
    offsetY: lift === 0 ? 0 : -lift * v.flapBobPx,
  }
}
