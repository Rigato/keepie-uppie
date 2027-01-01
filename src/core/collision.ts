import type { Vec2 } from '../game/contracts'
import { TUNING } from '../game/tuning'
import { clamp } from './math'

export interface RectLike {
  x: number
  y: number
  width: number
  height: number
}

export interface CollisionHit {
  /** Ponto de contato na superfície. */
  point: Vec2
  /** Normal apontando para fora da superfície (do obstáculo para a bola). */
  normal: Vec2
  /** Quanto empurrar a bola para fora. */
  penetration: number
}

/**
 * Colisão círculo × retângulo alinhado aos eixos.
 * Cobre o caso de centro dentro do retângulo escolhendo o eixo de menor saída.
 */
export function circleRectHit(
  cx: number,
  cy: number,
  radius: number,
  rect: RectLike,
): CollisionHit | null {
  const right = rect.x + rect.width
  const bottom = rect.y + rect.height
  const closestX = clamp(cx, rect.x, right)
  const closestY = clamp(cy, rect.y, bottom)
  const dx = cx - closestX
  const dy = cy - closestY
  const distSq = dx * dx + dy * dy

  if (distSq > radius * radius) return null

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq)
    return {
      point: { x: closestX, y: closestY },
      normal: { x: dx / dist, y: dy / dist },
      penetration: radius - dist,
    }
  }

  // Centro dentro do retângulo: sai pelo lado mais próximo.
  const toLeft = cx - rect.x
  const toRight = right - cx
  const toTop = cy - rect.y
  const toBottom = bottom - cy
  const min = Math.min(toLeft, toRight, toTop, toBottom)

  if (min === toLeft) {
    return { point: { x: rect.x, y: cy }, normal: { x: -1, y: 0 }, penetration: toLeft + radius }
  }
  if (min === toRight) {
    return { point: { x: right, y: cy }, normal: { x: 1, y: 0 }, penetration: toRight + radius }
  }
  if (min === toTop) {
    return { point: { x: cx, y: rect.y }, normal: { x: 0, y: -1 }, penetration: toTop + radius }
  }
  return { point: { x: cx, y: bottom }, normal: { x: 0, y: 1 }, penetration: toBottom + radius }
}

/** Colisão círculo × círculo. Normal aponta de B para A. */
export function circleCircleHit(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): CollisionHit | null {
  const dx = ax - bx
  const dy = ay - by
  const sum = ar + br
  const distSq = dx * dx + dy * dy
  if (distSq > sum * sum) return null

  const dist = Math.sqrt(distSq) || 0.0001
  const nx = dx / dist
  const ny = dy / dist
  return {
    point: { x: bx + nx * br, y: by + ny * br },
    normal: { x: nx, y: ny },
    penetration: sum - dist,
  }
}

/**
 * Colisão círculo × retângulo rotacionado em torno do próprio centro.
 * O retângulo é descrito pelo centro, largura, altura e ângulo (radianos).
 * A conta gira o círculo para o espaço local, usa `circleRectHit` e devolve
 * ponto e normal no espaço do mundo.
 */
export function circleRotatedRectHit(
  cx: number,
  cy: number,
  radius: number,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  angleRad: number,
): CollisionHit | null {
  const cos = Math.cos(angleRad)
  const sin = Math.sin(angleRad)
  const dx = cx - centerX
  const dy = cy - centerY
  // Rotaciona o centro da bola por -ângulo para o espaço local do retângulo.
  const localX = dx * cos + dy * sin
  const localY = -dx * sin + dy * cos

  const hit = circleRectHit(localX, localY, radius, {
    x: -width / 2,
    y: -height / 2,
    width,
    height,
  })
  if (!hit) return null

  // Ponto e normal locais voltam para o mundo com +ângulo.
  const pointX = hit.point.x * cos - hit.point.y * sin
  const pointY = hit.point.x * sin + hit.point.y * cos
  return {
    point: { x: centerX + pointX, y: centerY + pointY },
    normal: {
      x: hit.normal.x * cos - hit.normal.y * sin,
      y: hit.normal.x * sin + hit.normal.y * cos,
    },
    penetration: hit.penetration,
  }
}

/** Reflexão especular em torno da normal. */
export function reflectVelocity(
  vx: number,
  vy: number,
  normal: Vec2,
  restitution = 1,
): { vx: number; vy: number } {
  const dot = vx * normal.x + vy * normal.y
  return {
    vx: (vx - 2 * dot * normal.x) * restitution,
    vy: (vy - 2 * dot * normal.y) * restitution,
  }
}

/**
 * Quique em parede vertical. Devolve a velocidade horizontal com o sentido
 * trocado e amortecida por `restitution`. Com restituição < 1, quiques
 * encadeados perdem energia e a bola deixa de "pinballar" entre as bordas.
 */
export function wallBounce(
  vx: number,
  side: 'left' | 'right',
  restitution = 1,
): number {
  const magnitude = Math.abs(vx) * restitution
  return side === 'left' ? magnitude : -magnitude
}

/** Velocidade resultante de um quique da barreira. */
export interface BarrierBounce {
  vx: number
  vy: number
}

/**
 * Variação opcional do quique da barreira (W9.1 / B9.1.3). Cada campo é
 * esperado em `[-1, 1]` (0 = sem variação): valores finitos fora do intervalo
 * são clampados e `undefined`/`NaN`/`±Infinity` viram 0. Omitido, o quique é
 * 100% determinístico e idêntico ao cálculo base.
 */
export interface BarrierJitter {
  /** Fração do `barrierLiftJitter` aplicada ao lift (`lift × (1 + liftJitter × barrierLiftJitter)`). */
  lift?: number
  /** Fração do `barrierSideJitter` aplicada à saída lateral (`lateral × (1 + sideJitter × barrierSideJitter)`). */
  side?: number
}

/** Normaliza um fator de jitter para `[-1, 1]`; não-finitos/ausentes viram 0. */
function sanitizeJitterUnit(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 0
  return clamp(value, -1, 1)
}

/**
 * Quique na barreira de jogadores: a bola sempre volta para cima (vy negativo)
 * e para o lado do impacto. O lift usa a restituição sobre a velocidade de
 * entrada, com piso em `barrierMinLift`; a saída lateral soma um chute fixo a
 * uma fração do vx de entrada, com teto em `barrierMaxSide`. Entradas
 * não-finitas caem no mínimo, então a bola nunca fica sem saída.
 *
 * `jitter` (opcional, W9.1 / B9.1.3) varia sutilmente lift e saída lateral:
 * - `lift = base × (1 + clamp(jitter.lift) × barrierLiftJitter)`, aplicado
 *   depois do piso `barrierMinLift` para que um toque parado também varie;
 * - `lateral = min(barrierMaxSide, base × (1 + clamp(jitter.side) × barrierSideJitter))`
 *   — o teto continua valendo depois do fator e o resultado nunca é negativo;
 * - `direction` (lado do impacto) não muda com jitter;
 * - omitido/zerado mantém o resultado determinístico original.
 */
export function barrierBounce(
  vx: number,
  vy: number,
  side: -1 | 1,
  jitter?: BarrierJitter,
): BarrierBounce {
  const o = TUNING.obstacle
  const incomingX = Number.isFinite(vx) ? vx : 0
  const incomingY = Number.isFinite(vy) ? vy : 0
  const direction: -1 | 1 = side === -1 ? -1 : 1

  const liftFactor = 1 + sanitizeJitterUnit(jitter?.lift) * o.barrierLiftJitter
  const sideFactor = 1 + sanitizeJitterUnit(jitter?.side) * o.barrierSideJitter

  const lift =
    Math.max(o.barrierMinLift, Math.abs(incomingY) * o.barrierRestitution) * liftFactor
  const lateral = Math.min(
    o.barrierMaxSide,
    (o.barrierSideKick + Math.abs(incomingX) * o.barrierSideCarry) * sideFactor,
  )

  return { vx: direction * Math.max(0, lateral), vy: -lift }
}

/** Identificador de uma barreira (a cena usa `obstacle.root` ou outro id estável). */
export type BarrierKey = string | number

/**
 * Rastreamento puro de toques seguidos na mesma barreira (W9.1 / B9.1.3).
 * A cena mantém um estado desses (por barreira ou global com a última chave)
 * usando o mesmo relógio do cooldown da barreira (`performance.now()`).
 */
export interface BarrierRepeatState {
  /** Última barreira atingida (`null` = nenhuma válida). */
  barrierKey: BarrierKey | null
  /** Timestamp do último toque (`-Infinity` = nunca tocou). */
  lastHitAt: number
  /** Toques seguidos na mesma barreira dentro da janela (0 = nenhum). */
  repeatCount: number
}

/** Estado inicial: nenhuma barreira atingida. Não mutar — as funções devolvem novos objetos. */
export const EMPTY_BARRIER_REPEAT_STATE: BarrierRepeatState = Object.freeze({
  barrierKey: null,
  lastHitAt: Number.NEGATIVE_INFINITY,
  repeatCount: 0,
})

/** Chaves vazias ou não-finitas não identificam barreira (`null`). */
function normalizeBarrierKey(key: BarrierKey | null | undefined): BarrierKey | null {
  if (typeof key === 'string') return key.length > 0 ? key : null
  if (typeof key === 'number') return Number.isFinite(key) ? key : null
  return null
}

/** Janela em ms: finita e ≥ 0; inválida/ausente cai no padrão de `TUNING.obstacle`. */
function normalizeAntiLoopWindow(windowMs: number | undefined): number {
  if (windowMs === undefined) return TUNING.obstacle.barrierAntiLoopWindowMs
  if (!Number.isFinite(windowMs) || windowMs < 0) return TUNING.obstacle.barrierAntiLoopWindowMs
  return windowMs
}

/**
 * Avança o estado de toques seguidos na barreira.
 *
 * `repeatCount` sobe (`anterior + 1`) somente quando a barreira é a **mesma**
 * do estado anterior E `now - lastHitAt` está em `[0, windowMs]` (borda exata
 * `= windowMs` conta como dentro; timestamp retroativo ou `> windowMs` zera a
 * sequência para 1). Barreira diferente ou estado vazio → `repeatCount = 1`.
 * Entradas inválidas: chave vazia/`NaN`/`±Infinity` nunca repete (`null`),
 * `now` não-finito vira `-Infinity` (sequência nova) e `repeatCount` prévio
 * não-finito/< 1 conta como 0 (resultado 1, conservador).
 */
export function nextBarrierRepeatState(
  state: BarrierRepeatState,
  barrierKey: BarrierKey,
  now: number,
  windowMs: number = TUNING.obstacle.barrierAntiLoopWindowMs,
): BarrierRepeatState {
  const key = normalizeBarrierKey(barrierKey)
  const time = Number.isFinite(now) ? now : Number.NEGATIVE_INFINITY
  const window = normalizeAntiLoopWindow(windowMs)
  const previousCount =
    Number.isFinite(state.repeatCount) && state.repeatCount >= 1 ? Math.floor(state.repeatCount) : 0
  const elapsed = time - state.lastHitAt
  const withinWindow = key !== null && state.barrierKey === key && elapsed >= 0 && elapsed <= window
  return {
    barrierKey: key,
    lastHitAt: time,
    repeatCount: withinWindow ? previousCount + 1 : 1,
  }
}

/** Regra anti-loop: 2+ toques seguidos na mesma barreira dentro da janela. */
export function isBarrierAntiLoop(repeatCount: number): boolean {
  return Number.isFinite(repeatCount) && repeatCount >= 2
}

/**
 * Lado de saída anti-loop: aponta para o centro do campo.
 * `ballX < fieldWidth / 2` → `1` (direita); caso contrário → `-1` (esquerda),
 * inclusive no centro exato. Sanitização: `ballX` não-finito vira o centro
 * (→ `-1`) e `fieldWidth` não-finito/≤ 0 vira 0 (metade = 0).
 */
export function barrierAntiLoopSide(ballX: number, fieldWidth: number): 1 | -1 {
  const width = Number.isFinite(fieldWidth) && fieldWidth > 0 ? fieldWidth : 0
  const half = width / 2
  const x = Number.isFinite(ballX) ? ballX : half
  return x < half ? 1 : -1
}

export interface BarrierAntiLoopInput {
  ballX: number
  fieldWidth: number
}

/**
 * Aplica o anti-loop a um resultado de `barrierBounce`: redireciona a saída
 * lateral para o centro do campo (`barrierAntiLoopSide`) preservando o módulo
 * da velocidade lateral (já limitada por `barrierMaxSide` no quique) e
 * aumenta o lift em `barrierAntiLoopLiftBoost` (+12%) — `vy` fica 12% mais
 * negativo. Entradas não-finitas viram 0.
 */
export function applyBarrierAntiLoop(
  bounce: BarrierBounce,
  { ballX, fieldWidth }: BarrierAntiLoopInput,
): BarrierBounce {
  const side = barrierAntiLoopSide(ballX, fieldWidth)
  const lateral = Number.isFinite(bounce.vx) ? Math.abs(bounce.vx) : 0
  const vy = Number.isFinite(bounce.vy)
    ? bounce.vy * (1 + TUNING.obstacle.barrierAntiLoopLiftBoost)
    : 0
  return { vx: side * lateral, vy }
}
