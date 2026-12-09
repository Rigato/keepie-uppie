import { aimOffset } from './ball-spin'
import type { Vec2 } from '../game/contracts'
import { TUNING } from '../game/tuning'
import type { KickResult } from './kick'
import { clamp } from './math'

/** Tolerância numérica para comprimento nulo e vetores degenerados. */
const EPS = 1e-9

/** Segmento desenhado na tela: A é a âncora do toque, B o endpoint do arrasto. */
export interface LineSegment {
  ax: number
  ay: number
  bx: number
  by: number
}

/** Caixa da tela em coordenadas de input (origem no canto superior esquerdo). */
export interface LineBounds {
  width: number
  height: number
}

/**
 * Contato da bola com a linha em coordenadas de tela.
 * `x`/`y` são o centro da bola no instante do toque (é essa altura que alimenta
 * a curva de força), não o ponto na superfície da linha. Como a normal é
 * perpendicular ao segmento, a projeção `along` é a mesma nos dois pontos.
 */
export interface SweepHit {
  x: number
  y: number
  /** Instante do contato ao longo do movimento da bola, 0..1. */
  t: number
  /** Distância de A até a projeção da bola na linha, em u (0..comprimento). */
  along: number
}

export interface LineHit extends SweepHit {
  /** Distância do impacto ao centro da linha, em u. */
  centerDistance: number
  centerHit: boolean
}

/** Resultado de um acerto de linha; compatível com o `KickResult` do modo toque. */
export interface LineKickResult extends KickResult {
  kind: 'kick'
  reason: null
  perfect: false
  hit: LineHit
  /** Direção normalizada da saída (já dentro do cone mínimo para cima). */
  dirX: number
  dirY: number
  centerHit: boolean
}

export interface LineKickOptions {
  /** Posição visual anterior da bola, em coordenadas de tela. */
  prev: Vec2
  /** Posição visual atual da bola, em coordenadas de tela. */
  curr: Vec2
  /** Raio visual da bola (já com o zoom de conteúdo aplicado pelo chamador). */
  radius: number
  /** Velocidade de entrada em u/s (mundo); só a magnitude alimenta o bônus. */
  incoming: Vec2
  /** Altura da tela; default `TUNING.world.height`. */
  screenHeight?: number
  /**
   * Zoom de conteúdo atual. Aceito para o chamador: a colisão já recebe
   * posições/raio em tela, então ele não entra na física nem no `power`.
   */
  zoom?: number
  /** Força fixa do Chutão; substitui a curva, o multiplicador e o bônus. */
  overrideSpeed?: number
  /** Bônus de streak: multiplica só a curva-base, nunca o override. */
  speedMultiplier?: number
  /** Comprimento mínimo para a linha colidir; default `TUNING.line.minLength`. */
  minLength?: number
  /** Janela central em fração da metade da linha; default `TUNING.line.centerWindow`. */
  centerWindow?: number
  /** Espessura da linha na colisão; default `TUNING.line.thickness`. */
  thickness?: number
}

function finite2(x: number, y: number): boolean {
  return Number.isFinite(x) && Number.isFinite(y)
}

/** Distância euclidiana entre as extremidades do segmento. */
export function lineLength(segment: LineSegment): number {
  if (!finite2(segment.ax, segment.ay) || !finite2(segment.bx, segment.by)) return 0
  return Math.hypot(segment.bx - segment.ax, segment.by - segment.ay)
}

/**
 * Limpa o arrasto: a âncora e o endpoint ficam dentro da tela e o segmento
 * nunca passa de `maxLength`. A tela é `0..width` × `0..height`; o chamador
 * passa `TUNING.world` como bounds (a linha não vive no `contentFront`).
 * Se o dedo não se moveu, devolve um segmento degenerado na âncora.
 */
export function clampLine(
  start: Vec2,
  end: Vec2,
  maxLength: number,
  bounds: LineBounds,
): LineSegment {
  const ax = finite2(start.x, start.y) ? clamp(start.x, 0, bounds.width) : 0
  const ay = finite2(start.x, start.y) ? clamp(start.y, 0, bounds.height) : 0
  let ex = finite2(end.x, end.y) ? end.x : ax
  let ey = finite2(end.x, end.y) ? end.y : ay

  // Primeiro o comprimento, depois a tela: encostar na borda só encurta o
  // segmento, então a ordem não pode devolver uma linha maior que o máximo.
  const limit = Math.max(0, Number.isFinite(maxLength) ? maxLength : 0)
  let dx = ex - ax
  let dy = ey - ay
  const length = Math.hypot(dx, dy)
  if (length > limit) {
    const scale = limit / length
    dx *= scale
    dy *= scale
    ex = ax + dx
    ey = ay + dy
  }
  if (bounds.width > 0) ex = clamp(ex, 0, bounds.width)
  if (bounds.height > 0) ey = clamp(ey, 0, bounds.height)
  return { ax, ay, bx: ex, by: ey }
}

function makeHit(x: number, y: number, t: number, along: number, length: number): SweepHit {
  return { x, y, t, along: clamp(along, 0, length) }
}

/** Primeiro instante em que o ponto entra no disco de centro `cx,cy`. */
function diskEntryT(
  x: number,
  y: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  radius: number,
): number | null {
  const ox = x - cx
  const oy = y - cy
  const a = dx * dx + dy * dy
  const b = 2 * (ox * dx + oy * dy)
  const c = ox * ox + oy * oy - radius * radius
  if (a <= EPS) return c <= 0 ? 0 : null
  const disc = b * b - 4 * a * c
  if (disc < 0) return null
  const root = Math.sqrt(disc)
  const t1 = (-b - root) / (2 * a)
  if (t1 >= 0) return t1
  // Já dentro do disco no início: contato imediato.
  return c <= 0 ? 0 : null
}

/**
 * Colisão contínua de um círculo em movimento com um segmento com espessura.
 * O segmento vira uma cápsula de raio `radius + thickness/2`: duas faces
 * paralelas e duas tampas circulares nas extremidades. Resolvemos o instante
 * analiticamente, então uma bola a 1200 u/s não atravessa a linha entre
 * frames. Devolve o **primeiro** contato (`t` mínimo) ou null.
 *
 * Bola parada, sobreposição inicial e segmento degenerado são tratados: se o
 * centro já está dentro da cápsula, o contato é `t = 0`.
 */
export function sweepCircleSegment(
  prev: Vec2,
  curr: Vec2,
  radius: number,
  segment: LineSegment,
  thickness: number,
): SweepHit | null {
  if (!finite2(prev.x, prev.y) || !finite2(curr.x, curr.y)) return null
  if (!finite2(segment.ax, segment.ay) || !finite2(segment.bx, segment.by)) return null

  const length = lineLength(segment)
  const r =
    (Number.isFinite(radius) ? Math.max(0, radius) : 0) +
    (Number.isFinite(thickness) ? Math.max(0, thickness) : 0) / 2
  const dx = curr.x - prev.x
  const dy = curr.y - prev.y

  // Sem comprimento, só existe a tampa de A.
  if (length <= EPS) {
    const t = diskEntryT(prev.x, prev.y, dx, dy, segment.ax, segment.ay, r)
    if (t === null) return null
    return makeHit(prev.x + dx * t, prev.y + dy * t, t, 0, 0)
  }

  const ux = (segment.bx - segment.ax) / length
  const uy = (segment.by - segment.ay) / length
  const nx = -uy
  const ny = ux
  const px = prev.x - segment.ax
  const py = prev.y - segment.ay

  // Já sobreposto no início (inclui bola parada em cima da linha).
  const u0 = px * ux + py * uy
  const near = clamp(u0, 0, length)
  const nearX = px - near * ux
  const nearY = py - near * uy
  if (nearX * nearX + nearY * nearY <= r * r) {
    return makeHit(prev.x, prev.y, 0, u0, length)
  }

  let best: SweepHit | null = null
  const consider = (t: number, onlyFace: boolean): void => {
    if (!Number.isFinite(t) || t < 0 || t > 1) return
    if (best && t >= best.t) return
    const cx = prev.x + dx * t
    const cy = prev.y + dy * t
    const along = (cx - segment.ax) * ux + (cy - segment.ay) * uy
    if (onlyFace && (along < 0 || along > length)) return
    best = makeHit(cx, cy, t, along, length)
  }

  // Faces: |(p + t·d)·n| = r. Testamos as duas soluções e a menor vence.
  const pn = px * nx + py * ny
  const dn = dx * nx + dy * ny
  if (Math.abs(dn) > EPS) {
    consider((r - pn) / dn, true)
    consider((-r - pn) / dn, true)
  }

  // Tampas: o movimento entra no disco de raio r centrado em A ou em B.
  consider(diskEntryT(prev.x, prev.y, dx, dy, segment.ax, segment.ay, r) ?? Number.NaN, false)
  consider(diskEntryT(prev.x, prev.y, dx, dy, segment.bx, segment.by, r) ?? Number.NaN, false)

  return best
}

/**
 * Resolve o acerto da linha: geometria (sweep), direção (espelho + cone) e
 * força (altura + velocidade de entrada). Números de gameplay vêm de
 * `TUNING.line` / `TUNING.kick`; nada é hardcoded aqui.
 *
 * Devolve `null` quando a linha é curta demais, a bola está subindo
 * (`vy < -apexTolerance`) ou não há contato — nesses casos a linha **não é
 * consumida**. Não existe resultado `whiff`: no modo linha todo acerto é limpo
 * (decisão 6 do plano), então ausência de resultado é simplesmente "não houve
 * acerto". O consumo da linha e o streak são do chamador.
 */
export function computeLineKick(
  segment: LineSegment,
  options: LineKickOptions,
): LineKickResult | null {
  const {
    prev,
    curr,
    incoming,
    radius = TUNING.ball.radius,
    screenHeight = TUNING.world.height,
    overrideSpeed,
    speedMultiplier = 1,
    minLength = TUNING.line.minLength,
    centerWindow = TUNING.line.centerWindow,
    thickness = TUNING.line.thickness,
  } = options

  const length = lineLength(segment)
  if (!Number.isFinite(length) || length < minLength) return null
  const ivx = Number.isFinite(incoming.x) ? incoming.x : 0
  const ivy = Number.isFinite(incoming.y) ? incoming.y : 0
  if (ivy < -TUNING.kick.apexTolerance) return null

  const sweep = sweepCircleSegment(prev, curr, radius, segment, thickness)
  if (!sweep) return null

  // Centro: a fração é da metade do comprimento, não do comprimento inteiro.
  const half = length / 2
  const centerDistance = Math.abs(sweep.along - half)
  const centerHit = centerDistance <= centerWindow * half
  const hit: LineHit = { ...sweep, centerDistance, centerHit }

  // ---- Direção: espelho da entrada em torno da linha --------------------
  const ux = (segment.bx - segment.ax) / length
  const uy = (segment.by - segment.ay) / length
  let nx = -uy
  let ny = ux

  // A normal aponta para o lado da bola. No empate, usa a velocidade de
  // entrada; se ainda empate, prefere a normal para cima (a bola vem de cima).
  const closest = clamp(sweep.along, 0, length)
  const closestX = segment.ax + ux * closest
  const closestY = segment.ay + uy * closest
  let side = (hit.x - closestX) * nx + (hit.y - closestY) * ny
  if (Math.abs(side) <= EPS) side = -(ivx * nx + ivy * ny)
  if (Math.abs(side) <= EPS) side = -ny
  if (side < 0) {
    nx = -nx
    ny = -ny
  }

  const dot = ivx * nx + ivy * ny
  let dirX = ivx - 2 * dot * nx
  let dirY = ivy - 2 * dot * ny
  let magnitude = Math.hypot(dirX, dirY)
  if (magnitude <= EPS) {
    // Bola parada ou movimento paralelo à linha: sai pela normal, para o lado
    // da bola (que é para cima na queda normal).
    dirX = nx
    dirY = ny
    magnitude = 1
  }
  dirX /= magnitude
  dirY /= magnitude

  // Cone mínimo: saída rasa ou para baixo é rotacionada para `upwardMinDeg`
  // acima da horizontal, mantendo o sinal horizontal; x = 0 vira reto acima.
  const angle = (TUNING.line.upwardMinDeg * Math.PI) / 180
  const minUp = Math.sin(angle)
  if (dirY > -minUp) {
    const horizontal = Math.cos(angle)
    if (dirX > 0) {
      dirX = horizontal
      dirY = -minUp
    } else if (dirX < 0) {
      dirX = -horizontal
      dirY = -minUp
    } else {
      dirX = 0
      dirY = -1
    }
  }

  // ---- Força: altura do impacto + bônus da velocidade de entrada --------
  const height = Number.isFinite(screenHeight) && screenHeight > 0 ? screenHeight : TUNING.world.height
  const impactFrac = clamp(hit.y / height, 0, 1)
  const deepStart = clamp(TUNING.line.deepStartFrac, EPS, 1 - EPS)
  const baseFrac = clamp(impactFrac / deepStart, 0, 1)
  const heightSpeed =
    TUNING.line.minSpeed +
    (TUNING.line.maxSpeed - TUNING.line.minSpeed) * Math.pow(baseFrac, TUNING.line.powerCurve)
  const deep = clamp((impactFrac - deepStart) / (1 - deepStart), 0, 1)
  const curve = heightSpeed + TUNING.line.deepBonus * Math.pow(deep, TUNING.line.deepPowerCurve)

  const multiplier = Number.isFinite(speedMultiplier) && speedMultiplier >= 0 ? speedMultiplier : 1
  const override = typeof overrideSpeed === 'number' && Number.isFinite(overrideSpeed) ? overrideSpeed : null
  // Chutão: substitui curva, multiplicador e bônus de entrada (plano §3.3/§4.4).
  let speed = override ?? curve * multiplier
  if (override === null) {
    const incomingFrac = clamp(Math.hypot(ivx, ivy) / TUNING.line.incomingRefSpeed, 0, 1)
    speed *= 1 + TUNING.line.incomingBonus * incomingFrac
  }
  speed = clamp(speed, 0, TUNING.line.maxSpeedCap)

  const powerMax = Math.max(EPS, TUNING.line.maxSpeed + TUNING.line.deepBonus - TUNING.line.minSpeed)
  const power = clamp((speed - TUNING.line.minSpeed) / powerMax, 0, 1)
  // Giro visual somente: mesma convenção do Aimed (`aimOffset`), derivada da
  // direção horizontal da SAÍDA — não da velocidade de entrada. Assim uma bola
  // que cai reto numa linha inclinada gira conforme o ângulo da linha, como no
  // modo toque. Não altera vx/vy/speed/power.
  const offset = aimOffset(dirX)

  return {
    kind: 'kick',
    reason: null,
    vx: dirX * speed,
    vy: dirY * speed,
    perfect: false,
    power,
    offset,
    arcTime: (2 * speed) / TUNING.physics.gravity,
    hit,
    dirX,
    dirY,
    centerHit,
  }
}
