/**
 * Motor puro dos combos de 2 powerups (W9.3 / B9.3.1).
 *
 * Catálogo fechado de 8 pares, detecção determinística, duração unificada
 * (combo + buffs participantes), steering do GUIDED MISSILE, chafariz do
 * PINBALL JACKPOT, rastro do MIDAS ROCKET e descoberta persistível.
 *
 * Sem Phaser e sem DOM: a cena (L2) consome estas funções puras e aplica os
 * efeitos visuais/físicos.
 */
import { TUNING } from '../game/tuning'
import { clamp } from './math'

/** Powerups com timer (deadline em ms). `aimed` é estado armado, não timer. */
export type PowerupBuffId =
  | 'magnet'
  | 'bounceFloor'
  | 'sweet'
  | 'feather'
  | 'coinTrail'
  | 'wreckingBall'
  | 'adrenaline'
  | 'giantBall'

/** Ids que podem participar de um combo: os 8 timers + `aimed`. */
export type ComboPowerupId = PowerupBuffId | 'aimed'

export type ComboId =
  | 'goldenVacuum'
  | 'midasRocket'
  | 'bulletTime'
  | 'pinballJackpot'
  | 'sniperShot'
  | 'moonGravity'
  | 'guidedMissile'
  | 'titanSmash'

export interface ComboDef {
  readonly id: ComboId
  /** Nome in-game (100% inglês). */
  readonly name: string
  /** Par fechado de powerups que forma o combo. */
  readonly pair: readonly [ComboPowerupId, ComboPowerupId]
  /** Duração unificada do combo (e dos buffs participantes) em ms. */
  readonly durationMs: number
}

const C = TUNING.combo

/**
 * Catálogo fechado na ordem determinística de prioridade (a ordem acima é a
 * prioridade de exibição quando mais de um combo está ativo).
 */
export const COMBO_CATALOG: readonly ComboDef[] = Object.freeze([
  Object.freeze({
    id: 'goldenVacuum',
    name: 'GOLDEN VACUUM',
    pair: Object.freeze(['magnet', 'coinTrail'] as const),
    durationMs: C.durationMs,
  }),
  Object.freeze({
    id: 'midasRocket',
    name: 'MIDAS ROCKET',
    pair: Object.freeze(['aimed', 'coinTrail'] as const),
    durationMs: C.durationMs,
  }),
  Object.freeze({
    id: 'bulletTime',
    name: 'BULLET TIME',
    pair: Object.freeze(['feather', 'sweet'] as const),
    durationMs: C.durationMs,
  }),
  Object.freeze({
    id: 'pinballJackpot',
    name: 'PINBALL JACKPOT',
    pair: Object.freeze(['bounceFloor', 'magnet'] as const),
    durationMs: C.durationMs,
  }),
  Object.freeze({
    id: 'sniperShot',
    name: 'SNIPER SHOT',
    pair: Object.freeze(['aimed', 'sweet'] as const),
    durationMs: C.durationMs,
  }),
  Object.freeze({
    id: 'moonGravity',
    name: 'MOON GRAVITY',
    pair: Object.freeze(['bounceFloor', 'feather'] as const),
    durationMs: C.durationMs,
  }),
  Object.freeze({
    id: 'guidedMissile',
    name: 'GUIDED MISSILE',
    pair: Object.freeze(['aimed', 'adrenaline'] as const),
    durationMs: C.guidedMissileDurationMs,
  }),
  Object.freeze({
    id: 'titanSmash',
    name: 'TITAN SMASH',
    pair: Object.freeze(['wreckingBall', 'giantBall'] as const),
    durationMs: C.durationMs,
  }),
])

/** Alias curto e estável do catálogo (mesma ordem determinística). */
export const COMBOS = COMBO_CATALOG

export const COMBO_IDS: readonly ComboId[] = Object.freeze(
  COMBO_CATALOG.map((combo) => combo.id),
)

const COMBO_BY_ID: ReadonlyMap<ComboId, ComboDef> = new Map(
  COMBO_CATALOG.map((combo) => [combo.id, combo]),
)

export function isComboId(value: unknown): value is ComboId {
  return typeof value === 'string' && COMBO_BY_ID.has(value as ComboId)
}

export function getComboDef(id: ComboId): ComboDef | undefined {
  return COMBO_BY_ID.get(id)
}

/** Duração do combo lida de `TUNING.combo` (8000; 5000 no GUIDED MISSILE). */
export function comboDurationFor(comboId: ComboId): number {
  return COMBO_BY_ID.get(comboId)?.durationMs ?? C.durationMs
}

/** `true` se o deadline do combo ainda está no futuro (inválidos = inativo). */
export function isComboActive(comboEndsAt: number, now: number): boolean {
  if (!Number.isFinite(comboEndsAt) || !Number.isFinite(now)) return false
  return comboEndsAt > now
}

export type ActiveBuffSource = ReadonlySet<PowerupBuffId> | readonly PowerupBuffId[]

/**
 * Detecta os combos cujo par está ativo agora.
 *
 * `activeBuffs` aceita Set ou array dos 8 buffs com timer; `aimedArmed`
 * cobre o Aimed Shot armado (estado, não timer). O resultado sai na ordem
 * determinística do catálogo (prioridade de exibição).
 */
export function detectActiveCombos(
  activeBuffs: ActiveBuffSource | null | undefined,
  aimedArmed: boolean,
): ComboId[] {
  const active = new Set<PowerupBuffId>()
  if (activeBuffs) {
    for (const id of activeBuffs) active.add(id)
  }
  const out: ComboId[] = []
  for (const combo of COMBO_CATALOG) {
    const [a, b] = combo.pair
    const hasA = a === 'aimed' ? aimedArmed : active.has(a)
    const hasB = b === 'aimed' ? aimedArmed : active.has(b)
    if (hasA && hasB) out.push(combo.id)
  }
  return out
}

/**
 * Combo principal a exibir: o primeiro (na ordem do catálogo) presente na
 * lista de ativos e ainda não expirado. Entrada sem deadline no mapa é
 * considerada ativa; deadline não finito ou `<= now` é descartado.
 */
export function primaryCombo(
  activeCombos: Iterable<ComboId>,
  endsAtMap: Partial<Record<ComboId, number>> = {},
  now = 0,
): ComboId | null {
  const active = new Set<ComboId>()
  for (const id of activeCombos) {
    if (isComboId(id)) active.add(id)
  }
  for (const combo of COMBO_CATALOG) {
    if (!active.has(combo.id)) continue
    const endsAt = endsAtMap[combo.id]
    if (endsAt !== undefined) {
      if (!isComboActive(endsAt, now)) continue
    }
    return combo.id
  }
  return null
}

export interface ComboDeadlinesResult {
  /** Deadline do combo: `now + durationMs` (8000; 5000 no GUIDED MISSILE). */
  comboEndsAt: number
  /**
   * Deadlines dos buffs com timer: os participantes do par sobem para
   * `max(atual, now + durationMs)` (nunca encurtam); os demais são preservados.
   */
  buffDeadlines: Partial<Record<PowerupBuffId, number>>
}

/**
 * Duração unificada ao ativar `comboId` em `now`: estende o deadline dos
 * buffs participantes do par para `now + durationMs` (sem encurtar quem já
 * termina depois) e devolve o novo `comboEndsAt`.
 */
export function extendComboDeadlines(
  now: number,
  comboId: ComboId,
  currentDeadlines: Partial<Record<PowerupBuffId, number>> = {},
): ComboDeadlinesResult {
  const buffDeadlines: Partial<Record<PowerupBuffId, number>> = { ...currentDeadlines }
  const combo = COMBO_BY_ID.get(comboId)
  if (!combo || !Number.isFinite(now)) {
    return { comboEndsAt: Number.isFinite(now) ? now : 0, buffDeadlines }
  }
  const target = now + combo.durationMs
  for (const id of combo.pair) {
    if (id === 'aimed') continue
    const existing = currentDeadlines[id]
    buffDeadlines[id] =
      typeof existing === 'number' && Number.isFinite(existing)
        ? Math.max(existing, target)
        : target
  }
  return { comboEndsAt: target, buffDeadlines }
}

export interface GuidedMissileInput {
  /** Posição atual da bola (coordenadas de mundo). */
  x: number
  y: number
  vx: number
  vy: number
  /** Posição do ponteiro no mundo (dedo/mouse pressionado). */
  pointerX: number
  pointerY: number
  /** Passo de tempo em segundos (0/ inválido = mantém a velocidade). */
  dt: number
  /** Overrides opcionais de tuning (defaults em `TUNING.combo`). */
  speed?: number
  minSpeed?: number
  maxSpeed?: number
  steerLerp?: number
  maxDownRatio?: number
  worldWidth?: number
  wallWidth?: number
  radius?: number
  /** Guarda lateral contra as paredes (default `true`). */
  clampToWalls?: boolean
}

export interface GuidedMissileResult {
  vx: number
  vy: number
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback
}

function nonNegativeOr(value: number | undefined, fallback: number): number {
  const v = finiteOr(value, fallback)
  return v >= 0 ? v : fallback
}

function sanitizeUnitRoll(value: number): number {
  if (!Number.isFinite(value)) return 0.5
  return clamp(value, 0, 0.999_999)
}

/**
 * Steering puro do GUIDED MISSILE: lerp suave da velocidade em direção ao
 * ponteiro, mantendo a velocidade controlada entre `minSpeed` e `maxSpeed`,
 * limitando a componente descendente a `maxDownRatio × velocidade` e
 * impedindo saída lateral pelas paredes (`vx` zerado ao empurrar contra a
 * parede).
 *
 * - `dt <= 0` ou inválido devolve a velocidade atual sem alterar (sem NaN).
 * - `alpha = 1 - exp(-steerLerp × dt)`: suave, independente do frame rate.
 */
export function steerGuidedMissile(input: GuidedMissileInput): GuidedMissileResult {
  const currentVx = Number.isFinite(input.vx) ? input.vx : 0
  const currentVy = Number.isFinite(input.vy) ? input.vy : 0
  const dt = input.dt
  if (!Number.isFinite(dt) || !(dt > 0)) {
    return { vx: currentVx, vy: currentVy }
  }

  const worldWidth = finiteOr(input.worldWidth, TUNING.world.width)
  const wallWidth = nonNegativeOr(input.wallWidth, TUNING.world.wallWidth)
  const radius = nonNegativeOr(input.radius, TUNING.ball.radius)
  const x = Number.isFinite(input.x) ? input.x : worldWidth / 2
  const y = Number.isFinite(input.y) ? input.y : 0

  const minSpeed = nonNegativeOr(input.minSpeed, C.guidedMissileMinSpeed)
  const maxSpeed = Math.max(minSpeed, nonNegativeOr(input.maxSpeed, C.guidedMissileMaxSpeed))
  const baseSpeed = clamp(finiteOr(input.speed, C.guidedMissileSpeed), minSpeed, maxSpeed)
  const steerLerp = Math.max(0, finiteOr(input.steerLerp, C.guidedMissileSteerLerp))
  const maxDownRatio = clamp(finiteOr(input.maxDownRatio, C.guidedMissileMaxDownRatio), 0, 1)

  const pointerX = Number.isFinite(input.pointerX) ? input.pointerX : x
  const pointerY = Number.isFinite(input.pointerY) ? input.pointerY : y
  const dx = pointerX - x
  const dy = pointerY - y
  const distance = Math.hypot(dx, dy)

  let targetVx = currentVx
  let targetVy = currentVy
  if (distance > 1e-3) {
    let dirX = dx / distance
    let dirY = dy / distance
    // Limita o quanto a direção-alvo pode apontar para baixo (y+ = baixo),
    // renormando com o sinal horizontal para a velocidade-alvo manter o módulo.
    if (dirY > maxDownRatio) {
      dirY = maxDownRatio
      const horizontal = Math.sqrt(Math.max(0, 1 - dirY * dirY))
      const hSign = dx === 0 ? (currentVx < 0 ? -1 : 1) : Math.sign(dx)
      dirX = hSign * horizontal
    }
    targetVx = dirX * baseSpeed
    targetVy = dirY * baseSpeed
  } else {
    const speed = Math.hypot(currentVx, currentVy)
    if (speed > 1e-6) {
      targetVx = (currentVx / speed) * baseSpeed
      targetVy = (currentVy / speed) * baseSpeed
    }
  }

  const alpha = clamp(1 - Math.exp(-steerLerp * dt), 0, 1)
  let vx = currentVx + (targetVx - currentVx) * alpha
  let vy = currentVy + (targetVy - currentVy) * alpha

  let speed = Math.hypot(vx, vy)
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed
    vx *= scale
    vy *= scale
    speed = maxSpeed
  } else if (speed > 0 && speed < minSpeed) {
    const scale = minSpeed / speed
    vx *= scale
    vy *= scale
    speed = minSpeed
  }

  // Mesmo saindo de uma queda rápida, a componente descendente fica limitada.
  const downCap = maxDownRatio * speed
  if (vy > downCap) vy = downCap

  if (input.clampToWalls !== false) {
    const minX = wallWidth + radius
    const maxX = worldWidth - wallWidth - radius
    if (minX <= maxX) {
      if (x <= minX && vx < 0) vx = 0
      if (x >= maxX && vx > 0) vx = 0
    }
  }

  return { vx, vy }
}

export interface MidasRocketTrailInput {
  /** Posição e velocidade iniciais do disparo Aimed (u, u/s). */
  x: number
  y: number
  vx: number
  vy: number
  /** Overrides opcionais (defaults em `TUNING.combo` / física). */
  gravity?: number
  spacing?: number
  maxCoins?: number
  worldWidth?: number
  wallWidth?: number
  coinRadius?: number
}

export interface MidasTrailCoin {
  x: number
  y: number
}

/**
 * Posições de `coin_special` ao longo da subida até o ápice de uma trajetória
 * `(x, y, vx, vy)` com gravidade, espaçadas por distância de arco
 * (`midasTrailSpacing`) e limitadas por `midasTrailMaxCoins`.
 *
 * - Sem subida (`vy >= 0`) devolve `[]`.
 * - O primeiro ponto nasce a `spacing` da origem (não empilha na bola).
 * - X clampado dentro das paredes com o raio da moeda especial.
 */
export function midasRocketTrail(input: MidasRocketTrailInput): MidasTrailCoin[] {
  const gravity = nonNegativeOr(input.gravity, TUNING.physics.gravity)
  const spacing = nonNegativeOr(input.spacing, C.midasTrailSpacing)
  const maxCoins = Math.floor(
    Math.max(0, finiteOr(input.maxCoins, C.midasTrailMaxCoins)),
  )
  const x0 = Number.isFinite(input.x) ? input.x : TUNING.world.width / 2
  const y0 = Number.isFinite(input.y) ? input.y : 0
  const vx = Number.isFinite(input.vx) ? input.vx : 0
  const vy = Number.isFinite(input.vy) ? input.vy : 0
  if (!(vy < 0) || !(gravity > 0) || !(spacing > 0) || maxCoins <= 0) return []

  const apexTime = -vy / gravity
  if (!(apexTime > 0) || !Number.isFinite(apexTime)) return []

  const worldWidth = finiteOr(input.worldWidth, TUNING.world.width)
  const wallWidth = nonNegativeOr(input.wallWidth, TUNING.world.wallWidth)
  const coinRadius = nonNegativeOr(input.coinRadius, TUNING.collect.coinSpecialRadius)
  const minX = wallWidth + coinRadius
  const maxX = worldWidth - wallWidth - coinRadius

  const substeps = Math.min(2048, Math.max(64, Math.ceil(apexTime * 240)))
  const out: MidasTrailCoin[] = []
  let prevX = x0
  let prevY = y0
  let length = 0
  let nextEmit = spacing

  for (let i = 1; i <= substeps && out.length < maxCoins; i += 1) {
    const t = (apexTime * i) / substeps
    const cx = x0 + vx * t
    const cy = y0 + vy * t + 0.5 * gravity * t * t
    const segLen = Math.hypot(cx - prevX, cy - prevY)
    if (segLen > 0) {
      const startLen = length
      const endLen = length + segLen
      while (nextEmit <= endLen + 1e-9 && out.length < maxCoins) {
        const frac = (nextEmit - startLen) / segLen
        const px = prevX + (cx - prevX) * frac
        const py = prevY + (cy - prevY) * frac
        const clampedX =
          minX <= maxX ? clamp(px, minX, maxX) : worldWidth / 2
        out.push({ x: clampedX, y: py })
        nextEmit += spacing
      }
      length = endLen
    }
    prevX = cx
    prevY = cy
  }
  return out
}

export interface PinballFountainInput {
  /** Centro do quique no piso (coordenadas de mundo). */
  x: number
  /** Y do piso (linha de morte / borda inferior) em coordenadas de mundo. */
  floorY: number
  /** RNG injetado (0..1), determinístico em teste. */
  rng: () => number
  worldWidth?: number
  wallWidth?: number
  coinRadius?: number
  minCoins?: number
  maxCoins?: number
  spreadX?: number
  launchSpeed?: number
  gravity?: number
}

export interface PinballFountainCoin {
  x: number
  y: number
  /** Velocidade inicial sugerida (u/s) para a cena animar o arco. */
  vx: number
  vy: number
}

/**
 * Chafariz garantido do PINBALL JACKPOT: 6–8 moedas douradas saindo do piso
 * em arcos laterais (metade para cada lado, alternado), todas acima do piso
 * (`y <= floorY - raio`) e clampadas dentro das paredes.
 *
 * Determinístico para o mesmo RNG injetado. Devolve posição amostrada no arco
 * (até o ápice) + velocidade inicial coerente para a cena animar.
 */
export function pinballFountainCoins(input: PinballFountainInput): PinballFountainCoin[] {
  const rng = typeof input.rng === 'function' ? input.rng : () => 0.5
  const worldWidth = finiteOr(input.worldWidth, TUNING.world.width)
  const wallWidth = nonNegativeOr(input.wallWidth, TUNING.world.wallWidth)
  const coinRadius = nonNegativeOr(input.coinRadius, TUNING.collect.coinRadius)
  const minX = wallWidth + coinRadius
  const maxX = worldWidth - wallWidth - coinRadius
  const centerFallback = worldWidth / 2
  const rawCenterX = Number.isFinite(input.x) ? input.x : centerFallback
  const centerX =
    minX <= maxX ? clamp(rawCenterX, minX, maxX) : centerFallback
  const floorY = Number.isFinite(input.floorY) ? input.floorY : 0

  const defaultMin = C.pinballFountainMin
  const defaultMax = C.pinballFountainMax
  const rawMin = Math.floor(finiteOr(input.minCoins, defaultMin))
  const minCoins = Math.max(1, rawMin)
  const rawMax = Math.floor(finiteOr(input.maxCoins, defaultMax))
  const maxCoins = Math.max(minCoins, rawMax)

  const spreadX = nonNegativeOr(input.spreadX, C.pinballFountainSpreadX)
  const launchSpeed = nonNegativeOr(input.launchSpeed, C.pinballFountainLaunchSpeed)
  const gravity = nonNegativeOr(input.gravity, TUNING.physics.gravity) || TUNING.physics.gravity
  const minRatio = clamp(finiteOr(C.pinballFountainMinSpeedRatio, 0), 0, 1)

  const countRoll = sanitizeUnitRoll(rng())
  const count = clamp(
    minCoins + Math.floor(countRoll * (maxCoins - minCoins + 1)),
    minCoins,
    maxCoins,
  )

  const baseY = floorY - coinRadius
  const out: PinballFountainCoin[] = []
  for (let i = 0; i < count; i += 1) {
    const side = i % 2 === 0 ? -1 : 1
    const lateral = spreadX * (0.25 + 0.75 * sanitizeUnitRoll(rng()))
    const speedScale = minRatio + (1 - minRatio) * sanitizeUnitRoll(rng())
    const vy = -launchSpeed * speedScale
    const apexTime = vy < 0 && gravity > 0 ? -vy / gravity : 0
    const timeScale = 0.35 + 0.55 * sanitizeUnitRoll(rng())
    const t = apexTime * timeScale
    const vx = apexTime > 0 ? side * (lateral / apexTime) : side * lateral
    const rawX = centerX + vx * t
    const x = minX <= maxX ? clamp(rawX, minX, maxX) : centerFallback
    const rawY = baseY + vy * t + 0.5 * gravity * t * t
    const y = Math.min(rawY, baseY)
    out.push({ x, y, vx, vy })
  }
  return out
}

/** Lista válida e sem duplicatas de combos descobertos (ordem preservada). */
export function sanitizeDiscoveredCombos(raw: unknown): ComboId[] {
  if (!Array.isArray(raw)) return []
  const out: ComboId[] = []
  for (const value of raw) {
    if (!isComboId(value)) continue
    if (out.includes(value)) continue
    out.push(value)
  }
  return out
}

/**
 * Adiciona um combo descoberto de forma pura (sem mutar a lista recebida):
 * ignora id inválido e duplicata, preservando a ordem de descoberta.
 */
export function addDiscoveredCombo(
  discovered: readonly ComboId[] | null | undefined,
  id: ComboId,
): ComboId[] {
  const out = sanitizeDiscoveredCombos(discovered)
  if (isComboId(id) && !out.includes(id)) out.push(id)
  return out
}
