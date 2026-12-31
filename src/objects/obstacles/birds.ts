import Phaser from 'phaser'
import { circleCircleHit } from '../../core/collision'
import { clamp } from '../../core/math'
import { birdFlapPose, birdSpriteMetrics, propTextureKey } from '../../core/props'
import type { BallLike } from '../../game/contracts'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { ObstacleContact, ObstacleFactory } from './types'

/** Folga além da tela para considerar um pássaro fora de cena. */
const SCREEN_MARGIN = 100
/** Componente vertical do desvio: sobe a bola, nunca causa dano. */
const DEFLECT_LIFT = -80
/** Intensidade de feedback do toque (shake/partículas da cena). */
const CONTACT_STRENGTH = 0.25
/** Batida de asa: meia-volta do tween em ms. */
const FLAP_MS = 180
const FLAP_MIN_SCALE = 0.8
const FLAP_MAX_SCALE = 1
/** Cambalhota assustada e squash rápido do pássaro atingido. */
const HIT_SPIN_DEG = 360
const HIT_SPIN_MS = 420
const HIT_SQUASH_MS = 130
const HIT_SQUASH_WIDE = 1.25
const HIT_SQUASH_SHORT = 0.72
/** Arco curto de fuga: sobe, recua atrás do bando e cai com gravidade suave. */
const HIT_BACK_SPEED = 280
const HIT_LIFT = -260
const HIT_GRAVITY = 640
const HIT_MAX_FALL_SPEED = 900
/** Batida acelerada das asas durante a fuga. */
const HIT_FLAP_MS = 55
const HIT_FLUTTER_MS = 70
const HIT_FLUTTER_SQUASH = 0.18
/** Penas do impacto (Golden Hour Pelada): 4–6, tons quentes e contorno sutil. */
const FEATHER_MIN_COUNT = 4
const FEATHER_MAX_COUNT = 6
const FEATHER_LIFE_MS = 500
const FEATHER_FADE_MS = 320
const FEATHER_SPAWN_RADIUS = 4
const FEATHER_SPREAD_MIN = 18
const FEATHER_SPREAD_MAX = 52
const FEATHER_FALL_PX = 38
const FEATHER_SPIN_MIN = 2.2
const FEATHER_SPIN_MAX = 5.2
const FEATHER_LENGTH_MIN = 8
const FEATHER_LENGTH_MAX = 13
const FEATHER_ASPECT = 0.48
const FEATHER_OUTLINE_WIDTH = 1.2
const FEATHER_OUTLINE_ALPHA = 0.55
const FEATHER_COLORS = [
  PALETTE.terracotta,
  PALETTE.amber,
  PALETTE.cream,
] as const

interface FlockBird {
  readonly visual: Phaser.GameObjects.Container
  readonly wings: readonly Phaser.GameObjects.Line[]
  /** Sprite PNG do pardal (null = fallback procedural geométrico). */
  readonly sprite: Phaser.GameObjects.Image | null
  readonly spriteBaseScaleX: number
  readonly spriteBaseScaleY: number
  /** Fase própria da batida sutil (ms). */
  readonly flapPhaseMs: number
  x: number
  y: number
  /** Já rompeu o atraso de entrada e pode ser tocado. */
  entered: boolean
  /** Continua em cena (não atravessou a tela). */
  active: boolean
  /** Já foi atingido uma vez: não colide de novo e sai em fuga. */
  hit: boolean
  /** Velocidade da fuga (px/s) e tempo decorrido nela. */
  hitVx: number
  hitVy: number
  hitElapsedMs: number
  /** Altura de referência para encerrar a fuga ao cair bem abaixo. */
  hitStartY: number
  readonly entryDelayMs: number
  /** Zero para voo normal; >0 nos ímpares da variante `dive`. */
  readonly diveSpeed: number
  /** Teto do mergulho, medido a partir da posição de entrada. */
  readonly maxDiveY: number
}

/**
 * Birds / bando: atravessa a tela na horizontal e desvia a bola de leve.
 * A instância controla o grupo inteiro; o líder nasce em `spec.x` e os demais
 * entram escalonados, fechando a travessia dentro de `flockDurationMs`.
 */
export const createBirds: ObstacleFactory = (scene, spec) => {
  const o = TUNING.obstacle
  const direction = spec.direction
  const variation = clamp(spec.variation, 0, 1)
  const flockSize = Math.max(1, Math.round(spec.flockSize ?? o.flockSize))
  const dive = spec.variant === 'dive'
  const maxDiveY = spec.y + o.diveSpeed * (o.flockDurationMs / 1000)
  const width = o.birdWidth
  const height = o.birdHeight

  // Pardal PNG (B5.1): escala cabe na hitbox com leve folga para as asas. Sem
  // a textura, o desenho geométrico antigo continua como fallback automático.
  const sparrowKey = scene.textures.exists(propTextureKey('sparrow'))
    ? propTextureKey('sparrow')
    : null
  let sparrowSize = { width: 160, height: 151 }
  if (sparrowKey) {
    const source = scene.textures.get(sparrowKey).getSourceImage() as
      | { width?: number; height?: number }
      | undefined
    if (
      source &&
      typeof source.width === 'number' &&
      typeof source.height === 'number' &&
      source.width > 0 &&
      source.height > 0
    ) {
      sparrowSize = { width: source.width, height: source.height }
    }
  }
  const spriteMetrics = birdSpriteMetrics(sparrowSize.width, sparrowSize.height, width, height)

  // O evento do bando dura ~flockDurationMs: a travessia de um pássaro consome
  // a maior parte desse tempo e a sobra vira atraso escalonado de entrada.
  const exitX = direction === 1 ? TUNING.world.width + SCREEN_MARGIN : -SCREEN_MARGIN
  const travelDistance = Math.abs(exitX - spec.x)
  const travelMs = o.birdSpeed > 0 ? (travelDistance / o.birdSpeed) * 1000 : 0
  const entryWindowMs = Math.max(0, o.flockDurationMs - travelMs)
  const entryStepMs = entryWindowMs / Math.max(1, flockSize - 1)

  // Formação compacta em V invertido: líder à frente, companheiros atrás em ±y.
  const rowSpread = height * (0.46 + variation * 0.12)
  const rowStep = width * (0.36 + variation * 0.08)
  const mirror = variation < 0.5 ? -1 : 1

  const root = scene.add.container(0, 0).setDepth(5)
  const bounds = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  const birds: FlockBird[] = []
  const feathers: Phaser.GameObjects.Ellipse[] = []
  let hitCount = 0

  /** Silhueta: diamante com cauda entalhada, contorno escuro e olho. */
  function makeBody(): Phaser.GameObjects.Graphics {
    const body = scene.add.graphics()
    body.fillStyle(PALETTE.bird, 1)
    body.lineStyle(1.5, PALETTE.ink, 0.7)
    body.beginPath()
    body.moveTo(width * 0.5, 0)
    body.lineTo(width * 0.02, -height * 0.34)
    body.lineTo(-width * 0.44, -height * 0.15)
    body.lineTo(-width * 0.28, 0)
    body.lineTo(-width * 0.44, height * 0.15)
    body.lineTo(width * 0.02, height * 0.34)
    body.closePath()
    body.fillPath()
    body.strokePath()
    body.fillStyle(PALETTE.bg, 1)
    body.fillCircle(width * 0.2, -height * 0.06, 1.6)
    return body
  }

  /** Asa como linha; `sign` escolhe o lado do corpo (cima/baixo). */
  function makeWing(sign: 1 | -1): Phaser.GameObjects.Line {
    const wing = scene.add.line(
      0,
      0,
      0,
      sign * height * 0.1,
      -width * 0.32,
      sign * height * 0.62,
      PALETTE.ink,
      0.85,
    )
    wing.setOrigin(0, 0)
    wing.setLineWidth(2)
    return wing
  }

  /** Batida contínua: encolhe em Y e volta, com fase própria por asa. */
  function addFlap(wing: Phaser.GameObjects.Line, delay: number): void {
    wing.setScale(1, FLAP_MIN_SCALE)
    scene.tweens.add({
      targets: wing,
      scaleY: FLAP_MAX_SCALE,
      duration: FLAP_MS,
      delay,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
  }

  for (let i = 0; i < flockSize; i += 1) {
    const row = Math.ceil(i / 2)
    const arm = i === 0 ? 0 : i % 2 === 1 ? -1 : 1
    const jitter = i === 0 ? 0 : Math.sin((i + 1) * 2.3 + variation * 7.1) * 2.5
    const x = spec.x - direction * row * rowStep
    const y = spec.y + arm * row * rowSpread * mirror + jitter

    // Cada pássaro é um Container em coordenadas de mundo; o root fica em (0, 0).
    const flapDelay = variation * 150 + i * 47
    const visual = scene.add.container(x, y)
    let sprite: Phaser.GameObjects.Image | null = null
    let spriteBaseScaleX = 1
    let spriteBaseScaleY = 1
    let wings: Phaser.GameObjects.Line[] = []

    if (sparrowKey) {
      // O PNG do pardal olha para a direita; flipX acompanha a direção. O
      // container não é espelhado para a batida (rotação/squash) e o tremor
      // de contato funcionarem igualmente nos dois sentidos.
      sprite = scene.add.image(0, 0, sparrowKey).setOrigin(0.5, 0.5)
      sprite.setDisplaySize(spriteMetrics.displayWidth, spriteMetrics.displayHeight)
      sprite.setFlipX(direction < 0)
      spriteBaseScaleX = sprite.scaleX
      spriteBaseScaleY = sprite.scaleY
      visual.add(sprite)
    } else {
      visual.setScale(direction, 1)
      const upper = makeWing(-1)
      const lower = makeWing(1)
      visual.add([upper, lower, makeBody()])
      wings = [upper, lower]
      addFlap(upper, flapDelay)
      addFlap(lower, flapDelay + 40)
    }
    root.add(visual)

    const active = i === 0
    visual.setVisible(active)

    birds.push({
      visual,
      wings,
      sprite,
      spriteBaseScaleX,
      spriteBaseScaleY,
      flapPhaseMs: flapDelay,
      x,
      y,
      entered: active,
      active,
      hit: false,
      hitVx: 0,
      hitVy: 0,
      hitElapsedMs: 0,
      hitStartY: y,
      entryDelayMs: i * entryStepMs,
      // Ímpares mergulham enquanto cruzam; o teto evita descida sem fim.
      diveSpeed: dive && i % 2 === 1 ? o.diveSpeed : 0,
      maxDiveY,
    })
  }

  /** União dos pássaros ativos; a cena usa para descarte e debug. */
  function syncBounds(): void {
    let left = Number.POSITIVE_INFINITY
    let top = Number.POSITIVE_INFINITY
    let right = Number.NEGATIVE_INFINITY
    let bottom = Number.NEGATIVE_INFINITY

    for (const bird of birds) {
      if (!bird.active) continue
      const halfW = width / 2 + 2
      const halfH = height / 2 + 6
      left = Math.min(left, bird.x - halfW)
      right = Math.max(right, bird.x + halfW)
      top = Math.min(top, bird.y - halfH)
      bottom = Math.max(bottom, bird.y + halfH)
    }

    if (!Number.isFinite(left)) {
      bounds.setTo(0, 0, 0, 0)
      return
    }

    bounds.setTo(left, top, right - left, bottom - top)
  }

  let elapsedMs = 0
  let spent = false
  let destroyed = false
  let lastContactAt = Number.NEGATIVE_INFINITY
  let lastHit: FlockBird | null = null

  /** Penas estilizadas no ponto de impacto; somem com fade e são limpas no destroy. */
  function spawnFeathers(x: number, y: number): void {
    const count =
      FEATHER_MIN_COUNT + (hitCount % (FEATHER_MAX_COUNT - FEATHER_MIN_COUNT + 1))
    hitCount += 1

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6
      const startX = x + Math.cos(angle) * FEATHER_SPAWN_RADIUS
      const startY = y + Math.sin(angle) * FEATHER_SPAWN_RADIUS * 0.6
      const spread =
        FEATHER_SPREAD_MIN + Math.random() * (FEATHER_SPREAD_MAX - FEATHER_SPREAD_MIN)
      const length =
        FEATHER_LENGTH_MIN + Math.random() * (FEATHER_LENGTH_MAX - FEATHER_LENGTH_MIN)
      const color = FEATHER_COLORS[i % FEATHER_COLORS.length] ?? PALETTE.terracotta
      const spinSign = Math.random() < 0.5 ? -1 : 1
      const spin =
        spinSign * (FEATHER_SPIN_MIN + Math.random() * (FEATHER_SPIN_MAX - FEATHER_SPIN_MIN))

      const feather = scene.add.ellipse(startX, startY, length * FEATHER_ASPECT, length, color, 1)
      feather.setStrokeStyle(FEATHER_OUTLINE_WIDTH, PALETTE.inkNavy, FEATHER_OUTLINE_ALPHA)
      feather.setRotation(angle)
      root.add(feather)
      feathers.push(feather)

      scene.tweens.add({
        targets: feather,
        x: startX + Math.cos(angle) * spread,
        y: startY + Math.sin(angle) * spread * 0.55 + FEATHER_FALL_PX,
        rotation: feather.rotation + spin,
        duration: FEATHER_LIFE_MS,
        ease: 'Sine.easeOut',
      })
      scene.tweens.add({
        targets: feather,
        alpha: 0,
        delay: FEATHER_LIFE_MS - FEATHER_FADE_MS,
        duration: FEATHER_FADE_MS,
        ease: 'Quad.easeIn',
        onComplete: () => {
          const index = feathers.indexOf(feather)
          if (index >= 0) feathers.splice(index, 1)
          if (feather.active) feather.destroy()
        },
      })
    }
  }

  /** Limpeza das penas restantes (fim do bando ou destroy prematuro). */
  function destroyFeathers(): void {
    for (const feather of feathers) {
      scene.tweens.killTweensOf(feather)
      if (feather.active) feather.destroy()
    }
    feathers.length = 0
  }

  syncBounds()

  /** Fuga do pássaro atingido: arco curto com giro, flutter e saída de cena. */
  function updateHitBird(bird: FlockBird, dt: number): void {
    bird.hitElapsedMs += dt * 1000
    bird.hitVy += HIT_GRAVITY * dt
    const vy = Math.min(bird.hitVy, HIT_MAX_FALL_SPEED)
    bird.x += bird.hitVx * dt
    bird.y += vy * dt
    bird.visual.setPosition(bird.x, bird.y)

    if (bird.sprite) {
      // Batida acelerada: a asa pulsa em ciclo curto; giro fica no container.
      const flutter = Math.sin((bird.hitElapsedMs / HIT_FLUTTER_MS) * Math.PI * 2)
      bird.sprite.setScale(
        bird.spriteBaseScaleX,
        bird.spriteBaseScaleY * (1 + HIT_FLUTTER_SQUASH * flutter),
      )
      bird.sprite.setRotation(0)
      bird.sprite.y = 0
    }

    const outX = bird.x < -SCREEN_MARGIN || bird.x > TUNING.world.width + SCREEN_MARGIN
    const outY = bird.y > bird.hitStartY + TUNING.world.height
    if (outX || outY) {
      bird.active = false
      bird.visual.setVisible(false)
      scene.tweens.killTweensOf(bird.visual)
      for (const wing of bird.wings) scene.tweens.killTweensOf(wing)
    }
  }

  function update(dtSeconds: number): void {
    if (destroyed || spent) return

    const dt = Math.max(0, dtSeconds)
    elapsedMs += dt * 1000

    for (const bird of birds) {
      if (!bird.entered) {
        if (elapsedMs < bird.entryDelayMs) continue
        bird.entered = true
        bird.active = true
        bird.visual.setVisible(true)
      }

      if (!bird.active) continue

      if (bird.hit) {
        updateHitBird(bird, dt)
        continue
      }

      bird.x += direction * o.birdSpeed * dt
      if (bird.diveSpeed > 0 && bird.y < bird.maxDiveY) {
        bird.y = Math.min(bird.y + bird.diveSpeed * dt, bird.maxDiveY)
      }
      bird.visual.setPosition(bird.x, bird.y)
      if (bird.sprite) {
        // Batida sutil: inclinação/squash por pose pura, espelhada pela direção.
        const pose = birdFlapPose(elapsedMs, bird.flapPhaseMs)
        bird.sprite
          .setScale(
            bird.spriteBaseScaleX * pose.scaleX,
            bird.spriteBaseScaleY * pose.scaleY,
          )
          .setRotation(pose.rotation * direction)
        bird.sprite.y = pose.offsetY
      }

      if (bird.x < -SCREEN_MARGIN || bird.x > TUNING.world.width + SCREEN_MARGIN) {
        bird.active = false
        bird.visual.setVisible(false)
      }
    }

    syncBounds()

    if (birds.every((bird) => bird.entered && !bird.active)) spent = true
  }

  function contact(ball: BallLike): ObstacleContact | null {
    if (destroyed || spent) return null

    const now = performance.now()
    if (now - lastContactAt < o.contactCooldownMs) return null

    for (const bird of birds) {
      if (!bird.active || bird.hit) continue

      const hit = circleCircleHit(ball.x, ball.y, ball.r, bird.x, bird.y, o.birdRadius)
      if (!hit) continue

      lastContactAt = now
      lastHit = bird

      return {
        result: 'deflect',
        point: hit.point,
        impulse: { x: direction * o.birdDeflect, y: DEFLECT_LIFT },
        strength: CONTACT_STRENGTH,
      }
    }

    return null
  }

  function react(contact: ObstacleContact): void {
    if (destroyed) return

    const bird = lastHit
    if (!bird || !bird.active || bird.hit) return

    // O atingido vira "hit": não colide de novo e sai em fuga do bando.
    bird.hit = true
    bird.hitVx = -direction * HIT_BACK_SPEED
    bird.hitVy = HIT_LIFT
    bird.hitElapsedMs = 0
    bird.hitStartY = bird.y

    // No fallback o container é espelhado por `direction`; preserva o sinal.
    const baseScaleX = bird.sprite ? 1 : direction
    scene.tweens.killTweensOf(bird.visual)
    bird.visual.setVisible(true).setAngle(0).setAlpha(1).setScale(baseScaleX, 1)

    scene.tweens.add({
      targets: bird.visual,
      angle: HIT_SPIN_DEG * direction,
      duration: HIT_SPIN_MS,
      ease: 'Cubic.easeOut',
    })
    scene.tweens.add({
      targets: bird.visual,
      scaleX: { from: baseScaleX * HIT_SQUASH_WIDE, to: baseScaleX },
      scaleY: { from: HIT_SQUASH_SHORT, to: 1 },
      duration: HIT_SQUASH_MS,
      ease: 'Back.easeOut',
    })

    if (!bird.sprite) {
      // Fallback procedural: acelera a batida das asas na fuga.
      for (const wing of bird.wings) {
        scene.tweens.killTweensOf(wing)
        wing.setScale(1, FLAP_MIN_SCALE)
        scene.tweens.add({
          targets: wing,
          scaleY: FLAP_MAX_SCALE,
          duration: HIT_FLAP_MS,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      }
    } else {
      bird.sprite.setRotation(0)
      bird.sprite.y = 0
    }

    const point = contact.point
    const fx = Number.isFinite(point?.x) ? point.x : bird.x
    const fy = Number.isFinite(point?.y) ? point.y : bird.y
    spawnFeathers(fx, fy)
  }

  function destroy(): void {
    if (destroyed) return
    destroyed = true

    for (const bird of birds) {
      for (const wing of bird.wings) scene.tweens.killTweensOf(wing)
      scene.tweens.killTweensOf(bird.visual)
      bird.active = false
    }
    destroyFeathers()

    if (root.active) root.destroy(true)
  }

  return {
    kind: 'bird',
    root,
    bounds,
    get spent(): boolean {
      return spent
    },
    update,
    contact,
    react,
    destroy,
  }
}
