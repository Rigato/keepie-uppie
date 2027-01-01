import Phaser from 'phaser'
import { clamp } from '../../core/math'
import { spriteTextureKey, type SpriteId } from '../../core/sprites'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { InteractiveContact, InteractiveFactory, InteractiveKind } from './types'

/** Raio do item (também define a hitbox circular do contato). */
const PICKUP_RADIUS = TUNING.collect.pickupRadius
/** Hexágono da base: um pouco menor que o halo para o contorno respirar. */
const HEX_RADIUS = PICKUP_RADIUS - 4
/**
 * Lado visual do medalhão PNG em relação ao raio da hitbox: 21 × 2.15 =
 * 45.15 u, um pouco acima do diâmetro (42 u) para o aro respirar. [TESTE]
 */
const PICKUP_SPRITE_SCALE = 2.15
/** Amplitude da flutuação do visual; nunca desloca a hitbox. */
const FLOAT_AMPLITUDE = 6
/** Velocidade angular da flutuação e do pulso do halo (rad/ms). */
const FLOAT_SPEED = 0.0024
const HALO_SPEED = 0.0032
/** Expansão curta do item ao ser coletado. */
const REACT_MS = 220
/** Partículas de coleta: quantidade e tempo até a autolimpeza. */
const PARTICLE_COUNT = 6
const PARTICLE_MS = 320

/** Identificador do powerup devolvido no contato. */
type PickupId = NonNullable<InteractiveContact['pickup']>

/** Ponto simples para as curvas dos ícones (sem depender de Vec2 do gameplay). */
type Point = { x: number; y: number }

/** Medalhão PNG de cada powerup (catálogo de `src/core/sprites.ts`). */
const PICKUP_SPRITE_IDS: Readonly<Record<PickupId, SpriteId>> = {
  magnet: 'pickup_magnet',
  aimed: 'pickup_aimed',
  bounceFloor: 'pickup_bounce_floor',
  sweet: 'pickup_sweet',
  feather: 'pickup_feather',
  coinTrail: 'pickup_coin_trail',
  wreckingBall: 'pickup_wrecking_ball',
  adrenaline: 'pickup_adrenaline',
  giantBall: 'pickup_giant_ball',
}

/** Cor e identificador de cada kind de pickup. */
function resolvePickup(kind: InteractiveKind): { pickup: PickupId; color: number } {
  switch (kind) {
    case 'pickupAimed':
      return { pickup: 'aimed', color: PALETTE.aimed }
    case 'pickupBounceFloor':
      return { pickup: 'bounceFloor', color: PALETTE.bounceFloor }
    case 'pickupSweet':
      return { pickup: 'sweet', color: PALETTE.sweet }
    case 'pickupFeather':
      return { pickup: 'feather', color: PALETTE.feather }
    case 'pickupCoinTrail':
      return { pickup: 'coinTrail', color: PALETTE.coinTrail }
    case 'pickupWreckingBall':
      return { pickup: 'wreckingBall', color: PALETTE.wreckingBall }
    case 'pickupAdrenaline':
      return { pickup: 'adrenaline', color: PALETTE.adrenaline }
    case 'pickupGiantBall':
      return { pickup: 'giantBall', color: PALETTE.giantBall }
    case 'pickupMagnet':
    default:
      // Fallback seguro: a fábrica só é registrada para os pickups.
      return { pickup: 'magnet', color: PALETTE.magnet }
  }
}

/**
 * Pickups de powerup: ímã (Magnet), mira (Aimed Shot), piso elástico
 * (Bounce Floor), ponto doce (Sweet Spot) e pena (Feather).
 * A entidade cuida do desenho, da flutuação e do feedback de coleta;
 * o efeito no gameplay é responsabilidade da cena (F4).
 */
export const createPickup: InteractiveFactory = (scene, spec) => {
  const { pickup, color } = resolvePickup(spec.kind)
  // Fase determinística: itens iguais não flutuam nem pulsam em sincronia.
  const phase = clamp(spec.variation, 0, 1) * Math.PI * 2

  // O root fica parado em (spec.x, spec.y); só o visual interno flutua.
  const root = scene.add.container(spec.x, spec.y).setDepth(6)
  const bounds = new Phaser.Geom.Rectangle(
    spec.x - PICKUP_RADIUS,
    spec.y - PICKUP_RADIUS,
    PICKUP_RADIUS * 2,
    PICKUP_RADIUS * 2,
  )

  // Halo de leitura do raio de coleta; pulsa por escala/alpha no update.
  const halo = scene.add.circle(0, 0, PICKUP_RADIUS, color, 0.18)
  halo.setStrokeStyle(1.5, color, 0.55)

  // Container do visual flutuante (medalhão PNG ou base + ícone de fallback).
  const visual = scene.add.container(0, 0)

  /** Traça o hexágono de raio `radius` no caminho atual do Graphics. */
  function traceHex(graphics: Phaser.GameObjects.Graphics, radius: number): void {
    graphics.beginPath()
    for (let i = 0; i < 6; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 3
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      if (i === 0) graphics.moveTo(x, y)
      else graphics.lineTo(x, y)
    }
    graphics.closePath()
  }

  /** Base geométrica comum: hexágono colorido, contorno claro e painel interno. */
  function makeBase(): Phaser.GameObjects.Graphics {
    const base = scene.add.graphics()

    base.fillStyle(color, 0.92)
    base.lineStyle(1.5, PALETTE.ink, 0.9)
    traceHex(base, HEX_RADIUS)
    base.fillPath()
    base.strokePath()

    // Painel claro separa o ícone escuro do hexágono colorido.
    base.fillStyle(PALETTE.bg, 0.42)
    traceHex(base, HEX_RADIUS * 0.68)
    base.fillPath()

    return base
  }

  /** Ícone de ímã em U: duas hastes verticais ligadas por um arco inferior. */
  function makeMagnetIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const legX = HEX_RADIUS * 0.32
    const topY = -HEX_RADIUS * 0.4
    const bendY = HEX_RADIUS * 0.04

    icon.lineStyle(4, PALETTE.ink, 1)
    icon.beginPath()
    icon.moveTo(-legX, topY)
    icon.lineTo(-legX, bendY)
    // Arco da base passando por baixo (π → 0 no sentido anti-horário).
    icon.arc(0, bendY, legX, Math.PI, 0, true)
    icon.lineTo(legX, topY)
    icon.strokePath()

    return icon
  }

  /** Ícone de mira: círculo, ponto central e quatro ticks cardinais. */
  function makeAimedIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const ringRadius = HEX_RADIUS * 0.43
    const tickInner = HEX_RADIUS * 0.56
    const tickOuter = HEX_RADIUS * 0.78

    icon.lineStyle(2.2, PALETTE.ink, 1)
    icon.strokeCircle(0, 0, ringRadius)
    icon.fillStyle(PALETTE.ink, 1)
    icon.fillCircle(0, 0, 2.4)

    icon.lineStyle(2.2, PALETTE.ink, 1)
    icon.lineBetween(0, -tickInner, 0, -tickOuter)
    icon.lineBetween(0, tickInner, 0, tickOuter)
    icon.lineBetween(-tickInner, 0, -tickOuter, 0)
    icon.lineBetween(tickInner, 0, tickOuter, 0)

    return icon
  }

  /**
   * Ícone de piso elástico (Bounce Floor): barra de chão, arco de trampolim
   * ancorado nas pontas e seta para cima — o quique devolve a bola.
   */
  function makeBounceFloorIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const halfWidth = HEX_RADIUS * 0.56
    const baseY = HEX_RADIUS * 0.52
    const deckY = HEX_RADIUS * 0.24
    const lift = HEX_RADIUS * 0.3
    const barHeight = HEX_RADIUS * 0.17
    const steps = 10

    // Piso: barra horizontal sólida com pontas arredondadas.
    icon.fillStyle(PALETTE.ink, 1)
    icon.fillRoundedRect(-halfWidth, baseY, halfWidth * 2, barHeight, barHeight / 2)

    // Trampolim: arco elástico preso às pontas, elevado no centro.
    icon.lineStyle(HEX_RADIUS * 0.16, PALETTE.ink, 1)
    icon.beginPath()
    icon.moveTo(-halfWidth, deckY)
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps
      icon.lineTo(
        -halfWidth + t * halfWidth * 2,
        deckY - Math.sin(Math.PI * t) * lift,
      )
    }
    icon.strokePath()

    // Hastes curtas ligando as pontas do arco ao piso.
    icon.lineStyle(HEX_RADIUS * 0.12, PALETTE.ink, 1)
    icon.lineBetween(-halfWidth, deckY, -halfWidth, baseY)
    icon.lineBetween(halfWidth, deckY, halfWidth, baseY)

    // Seta para cima: o quique devolve a bola.
    const arrowTipY = -HEX_RADIUS * 0.62
    const arrowBaseY = deckY - lift - HEX_RADIUS * 0.08
    const wing = HEX_RADIUS * 0.26
    icon.lineStyle(HEX_RADIUS * 0.15, PALETTE.ink, 1)
    icon.beginPath()
    icon.moveTo(0, arrowBaseY)
    icon.lineTo(0, arrowTipY)
    icon.moveTo(-wing, arrowTipY + wing * 0.9)
    icon.lineTo(0, arrowTipY)
    icon.lineTo(wing, arrowTipY + wing * 0.9)
    icon.strokePath()

    return icon
  }

  /**
   * Ícone de ponto doce: anel duplo e ponto central grande, com quatro ticks
   * diagonais — deliberadamente distinto da mira, que usa ticks cardinais.
   */
  function makeSweetIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const outerRadius = HEX_RADIUS * 0.6
    const innerRadius = HEX_RADIUS * 0.33
    const dotRadius = HEX_RADIUS * 0.24
    const tickInner = HEX_RADIUS * 0.7
    const tickOuter = HEX_RADIUS * 0.86

    icon.lineStyle(2.4, PALETTE.ink, 1)
    icon.strokeCircle(0, 0, outerRadius)
    icon.lineStyle(1.6, PALETTE.ink, 0.9)
    icon.strokeCircle(0, 0, innerRadius)
    icon.fillStyle(PALETTE.ink, 1)
    icon.fillCircle(0, 0, dotRadius)

    icon.lineStyle(2.4, PALETTE.ink, 1)
    for (let i = 0; i < 4; i += 1) {
      const angle = Math.PI / 4 + (i * Math.PI) / 2
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      icon.lineBetween(cos * tickInner, sin * tickInner, cos * tickOuter, sin * tickOuter)
    }

    return icon
  }

  /**
   * Pena: lâmina curva com nervura central e farpas curtas. O Graphics do
   * Phaser só desenha segmentos retos, então as curvas são amostradas — a
   * silhueta orgânica fica legível e distinta do bounce floor e do sweet.
   */
  function makeFeatherIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const h = HEX_RADIUS * 0.78
    const steps = 14

    // Nervura: curva quadrática do pé (à direita) até a ponta (à esquerda).
    const base: Point = { x: h * 0.28, y: h * 0.9 }
    const control: Point = { x: -h * 0.26, y: h * 0.18 }
    const tip: Point = { x: -h * 0.06, y: -h }

    const at = (t: number): Point => {
      const inv = 1 - t
      return {
        x: inv * inv * base.x + 2 * inv * t * control.x + t * t * tip.x,
        y: inv * inv * base.y + 2 * inv * t * control.y + t * t * tip.y,
      }
    }
    const tangentAt = (t: number): Point => {
      const inv = 1 - t
      return {
        x: 2 * inv * (control.x - base.x) + 2 * t * (tip.x - control.x),
        y: 2 * inv * (control.y - base.y) + 2 * t * (tip.y - control.y),
      }
    }
    /** Normal unitária à nervura; aponta para o lado "esquerdo" da pena. */
    const normalAt = (t: number): Point => {
      const tangent = tangentAt(t)
      const length = Math.hypot(tangent.x, tangent.y) || 1
      return { x: -tangent.y / length, y: tangent.x / length }
    }
    /** Meia-largura da lâmina: nula nas extremidades, cheia no meio. */
    const halfWidthAt = (t: number): number => h * 0.34 * Math.sin(Math.PI * t) ** 0.8

    // Lâmina preenchida: sobe pela borda esquerda e desce pela direita.
    icon.fillStyle(color, 0.55)
    icon.lineStyle(1.6, PALETTE.ink, 1)
    icon.beginPath()
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps
      const center = at(t)
      const normal = normalAt(t)
      const width = halfWidthAt(t)
      if (i === 0) icon.moveTo(center.x + normal.x * width, center.y + normal.y * width)
      else icon.lineTo(center.x + normal.x * width, center.y + normal.y * width)
    }
    for (let i = steps; i >= 0; i -= 1) {
      const t = i / steps
      const center = at(t)
      const normal = normalAt(t)
      const width = halfWidthAt(t)
      icon.lineTo(center.x - normal.x * width, center.y - normal.y * width)
    }
    icon.closePath()
    icon.fillPath()
    icon.strokePath()

    // Nervura central, do pé à ponta.
    icon.lineStyle(2.2, PALETTE.ink, 1)
    icon.beginPath()
    for (let i = 0; i <= steps; i += 1) {
      const point = at(i / steps)
      if (i === 0) icon.moveTo(point.x, point.y)
      else icon.lineTo(point.x, point.y)
    }
    icon.strokePath()

    // Farpas: marcas curtas inclinadas que saem da nervura para as duas bordas.
    icon.lineStyle(1, PALETTE.ink, 0.75)
    for (const t of [0.3, 0.45, 0.6, 0.75]) {
      const center = at(t)
      const normal = normalAt(t)
      const tangent = tangentAt(t)
      const tangentLength = Math.hypot(tangent.x, tangent.y) || 1
      const tx = tangent.x / tangentLength
      const ty = tangent.y / tangentLength
      const width = halfWidthAt(t)
      for (const side of [-1, 1]) {
        icon.lineBetween(
          center.x,
          center.y,
          center.x + normal.x * width * side * 0.8 + tx * width * 0.25,
          center.y + normal.y * width * side * 0.8 + ty * width * 0.25,
        )
      }
    }

    return icon
  }

  /**
   * Coin Trail: três moedas em rastro diagonal ascendente, diminuindo em
   * direção à cauda — a bola vai semeando moedas atrás de si.
   */
  function makeCoinTrailIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const coins: ReadonlyArray<{ x: number; y: number; r: number }> = [
      { x: HEX_RADIUS * 0.34, y: -HEX_RADIUS * 0.44, r: HEX_RADIUS * 0.24 },
      { x: 0, y: 0, r: HEX_RADIUS * 0.19 },
      { x: -HEX_RADIUS * 0.34, y: HEX_RADIUS * 0.44, r: HEX_RADIUS * 0.14 },
    ]
    for (const coin of coins) {
      icon.fillStyle(PALETTE.ink, 1)
      icon.fillCircle(coin.x, coin.y, coin.r)
      icon.fillStyle(color, 1)
      icon.fillCircle(coin.x, coin.y, coin.r * 0.45)
    }
    return icon
  }

  /** Wrecking Ball: corrente vertical no topo e esfera pesada com faixa de impacto. */
  function makeWreckingBallIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const ballY = HEX_RADIUS * 0.22
    const ballRadius = HEX_RADIUS * 0.42
    const chainTop = -HEX_RADIUS * 0.78

    // Corrente: elos curtos acima da esfera.
    icon.lineStyle(3, PALETTE.ink, 1)
    icon.lineBetween(0, chainTop, 0, ballY - ballRadius)
    icon.fillStyle(PALETTE.ink, 1)
    for (const y of [chainTop + HEX_RADIUS * 0.08, chainTop + HEX_RADIUS * 0.3]) {
      icon.fillCircle(0, y, HEX_RADIUS * 0.07)
    }

    // Esfera de demolição com aro e reflexo.
    icon.fillStyle(PALETTE.ink, 1)
    icon.fillCircle(0, ballY, ballRadius)
    icon.lineStyle(1.6, PALETTE.bg, 0.9)
    icon.strokeCircle(0, ballY, ballRadius * 0.66)
    icon.fillStyle(PALETTE.bg, 0.9)
    icon.fillCircle(-ballRadius * 0.32, ballY - ballRadius * 0.32, ballRadius * 0.16)

    // Faíscas de impacto laterais.
    icon.lineStyle(1.8, PALETTE.ink, 1)
    icon.lineBetween(-ballRadius * 1.35, ballY - ballRadius * 0.4, -ballRadius * 1.05, ballY - ballRadius * 0.15)
    icon.lineBetween(ballRadius * 1.05, ballY - ballRadius * 0.15, ballRadius * 1.35, ballY - ballRadius * 0.4)
    return icon
  }

  /** Adrenaline: raio elétrico sólido no centro do hexágono. */
  function makeAdrenalineIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const h = HEX_RADIUS * 0.82
    icon.fillStyle(PALETTE.ink, 1)
    icon.beginPath()
    icon.moveTo(h * 0.14, -h)
    icon.lineTo(-h * 0.46, h * 0.12)
    icon.lineTo(-h * 0.04, h * 0.12)
    icon.lineTo(-h * 0.2, h)
    icon.lineTo(h * 0.46, -h * 0.16)
    icon.lineTo(h * 0.04, -h * 0.16)
    icon.closePath()
    icon.fillPath()
    return icon
  }

  /** Giant Ball: bola grande com quatro setas diagonais apontando para fora. */
  function makeGiantBallIcon(): Phaser.GameObjects.Graphics {
    const icon = scene.add.graphics()
    const ballRadius = HEX_RADIUS * 0.36
    const arrowInner = HEX_RADIUS * 0.56
    const arrowOuter = HEX_RADIUS * 0.82

    icon.fillStyle(PALETTE.ink, 1)
    icon.fillCircle(0, 0, ballRadius)
    icon.fillStyle(color, 0.9)
    icon.fillCircle(-ballRadius * 0.28, -ballRadius * 0.28, ballRadius * 0.26)

    icon.lineStyle(2, PALETTE.ink, 1)
    for (let i = 0; i < 4; i += 1) {
      const angle = Math.PI / 4 + (i * Math.PI) / 2
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      icon.lineBetween(cos * arrowInner, sin * arrowInner, cos * arrowOuter, sin * arrowOuter)
      // Ponta da seta (duas asas curtas para trás).
      const wingAngle = Math.PI / 5
      for (const side of [-1, 1]) {
        const wa = angle + side * wingAngle
        icon.lineBetween(
          cos * arrowOuter,
          sin * arrowOuter,
          cos * arrowOuter - Math.cos(wa) * HEX_RADIUS * 0.2,
          sin * arrowOuter - Math.sin(wa) * HEX_RADIUS * 0.2,
        )
      }
    }
    return icon
  }

  /** Escolhe o desenho pelo powerup; todos compartilham a mesma base. */
  function makeIcon(id: PickupId): Phaser.GameObjects.Graphics {
    switch (id) {
      case 'aimed':
        return makeAimedIcon()
      case 'bounceFloor':
        return makeBounceFloorIcon()
      case 'sweet':
        return makeSweetIcon()
      case 'feather':
        return makeFeatherIcon()
      case 'coinTrail':
        return makeCoinTrailIcon()
      case 'wreckingBall':
        return makeWreckingBallIcon()
      case 'adrenaline':
        return makeAdrenalineIcon()
      case 'giantBall':
        return makeGiantBallIcon()
      case 'magnet':
        return makeMagnetIcon()
    }
  }

  // Corpo: medalhão PNG quando carregado; sem a textura, hexágono + ícone
  // vetorial continua como fallback procedural automático.
  const spriteKey = spriteTextureKey(PICKUP_SPRITE_IDS[pickup])
  if (scene.textures.exists(spriteKey)) {
    const display = PICKUP_RADIUS * PICKUP_SPRITE_SCALE
    visual.add(
      scene.add.image(0, 0, spriteKey).setOrigin(0.5, 0.5).setDisplaySize(display, display),
    )
  } else {
    visual.add([makeBase(), makeIcon(pickup)])
  }
  root.add([halo, visual])

  let spent = false
  let destroyed = false
  let flashRing: Phaser.GameObjects.Arc | null = null
  const particles: Phaser.GameObjects.Arc[] = []

  /** Remove uma partícula da lista e da cena, com segurança para tweens. */
  function removeParticle(particle: Phaser.GameObjects.Arc): void {
    const index = particles.indexOf(particle)
    if (index >= 0) particles.splice(index, 1)
    scene.tweens.killTweensOf(particle)
    if (particle.active) particle.destroy()
  }

  /** Limpa o anel de flash anterior antes de criar um novo. */
  function clearFlash(): void {
    if (!flashRing) return
    const ring = flashRing
    flashRing = null
    scene.tweens.killTweensOf(ring)
    if (ring.active) ring.destroy()
  }

  /** Seis faíscas na cor do powerup, todas autolimpando em ~PARTICLE_MS. */
  function spawnParticles(): void {
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + phase
      const distance = 18 + (i % 3) * 4
      const particle = scene.add
        .circle(spec.x + Math.cos(angle) * 6, spec.y + Math.sin(angle) * 6, 2.4, color, 1)
        .setDepth(7)

      particles.push(particle)
      scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scaleX: 0.35,
        scaleY: 0.35,
        duration: PARTICLE_MS,
        ease: 'Quad.easeOut',
        onComplete: () => removeParticle(particle),
      })
    }
  }

  function update(dtSeconds: number, timeMs: number): void {
    if (destroyed || spent) return

    // Flutuação só no visual: root e bounds permanecem em spec.x/spec.y.
    const floatT = timeMs * FLOAT_SPEED + phase
    visual.setY(Math.sin(floatT) * FLOAT_AMPLITUDE)

    const pulse = 0.5 + 0.5 * Math.sin(timeMs * HALO_SPEED + phase)
    halo.setScale(1 + pulse * 0.1)
    halo.setAlpha(0.55 + pulse * 0.35)
  }

  function contact(ball: { x: number; y: number; r: number }): InteractiveContact | null {
    if (destroyed || spent) return null

    const distance = Math.hypot(ball.x - spec.x, ball.y - spec.y)
    if (distance > PICKUP_RADIUS + ball.r) return null

    spent = true
    return {
      result: 'pickup',
      pickup,
      point: { x: spec.x, y: spec.y },
      strength: 1,
    }
  }

  function react(_contact: InteractiveContact): void {
    if (destroyed) return

    // Flash: o item expande e some enquanto o halo abre e apaga.
    scene.tweens.killTweensOf(visual)
    scene.tweens.killTweensOf(halo)
    visual.setScale(1)
    scene.tweens.add({
      targets: visual,
      scaleX: 1.35,
      scaleY: 1.35,
      alpha: 0,
      duration: REACT_MS,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (visual.active) visual.setVisible(false)
      },
    })
    scene.tweens.add({
      targets: halo,
      scaleX: 1.45,
      scaleY: 1.45,
      alpha: 0,
      duration: REACT_MS,
      ease: 'Quad.easeOut',
    })

    // Anel de choque curto, filho do root para herdar a posição do item.
    clearFlash()
    const ring = scene.add.circle(0, 0, PICKUP_RADIUS * 0.45, color, 0.5)
    ring.setStrokeStyle(2, PALETTE.ink, 0.95)
    root.add(ring)
    flashRing = ring
    scene.tweens.add({
      targets: ring,
      scaleX: 1.9,
      scaleY: 1.9,
      alpha: 0,
      duration: REACT_MS,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (flashRing === ring) flashRing = null
        if (ring.active) ring.destroy()
      },
    })

    spawnParticles()
  }

  function destroy(): void {
    if (destroyed) return
    destroyed = true

    scene.tweens.killTweensOf(visual)
    scene.tweens.killTweensOf(halo)
    scene.tweens.killTweensOf(root)
    clearFlash()
    for (const particle of [...particles]) removeParticle(particle)
    particles.length = 0

    if (root.active) root.destroy(true)
  }

  return {
    kind: spec.kind,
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
