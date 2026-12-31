import Phaser from 'phaser'
import { circleRectHit } from '../../core/collision'
import { spriteSizeForWidth, spriteTextureKey } from '../../core/sprites'
import type { BallLike } from '../../game/contracts'
import { PALETTE } from '../../game/palette'
import { TUNING } from '../../game/tuning'
import type { InteractiveContact, InteractiveFactory } from './types'

/** Altura da base escura e da placa clara; o resto é o corpo da mola. */
const BASE_HEIGHT = 4
const PLATE_HEIGHT = 5
/** Recuos laterais do zigue-zague e da placa clara. */
const COIL_INSET = 9
const PLATE_INSET = 5
/** Compressão do contato: escala mínima e metade da duração total (ida e volta). */
const COMPRESS_SCALE_Y = 0.5
const COMPRESS_HALF_MS = 80
/** Tempo do flash/linha de impulso acima da placa. */
const IMPULSE_MS = 220
/** Inclinação visual da mola diagonal (graus), no sentido do lançamento. */
const DIAGONAL_TILT_DEG = 18
/** Comprimento da seta de impulso e abertura/altura das suas penas. */
const ARROW_LENGTH = 22
const ARROW_WING = 10
const ARROW_SPREAD = 0.6
/**
 * Largura visual do PNG da mola em relação à hitbox: 70 × 1.08 = 75.6 u,
 * com a proporção nativa 2:1 preservada (altura 37.8 u, sem achatar). [TESTE]
 */
const SPRING_SPRITE_WIDTH_RATIO = 1.08

const SPRING_BASE = Phaser.Display.Color.ValueToColor(PALETTE.spring)
const LIGHT_COLOR = Phaser.Display.Color.GetColor(
  Math.min(255, SPRING_BASE.red + 40),
  Math.min(255, SPRING_BASE.green + 55),
  Math.min(255, SPRING_BASE.blue + 40),
)
const DARK_COLOR = Phaser.Display.Color.GetColor(
  Math.round(SPRING_BASE.red * 0.3),
  Math.round(SPRING_BASE.green * 0.28),
  Math.round(SPRING_BASE.blue * 0.3),
)

/**
 * Mola: plataforma rosa que lança a bola alto sem consumir chute.
 * A hitbox é o retângulo fixo `springWidth` × `springHeight` centrado em
 * (spec.x, spec.y); compressão e inclinação são apenas visuais e não alteram
 * os bounds. A variante `diagonal` inclina o visual e devolve um vetor de
 * lançamento próprio no contato; a comum mantém o impulso vertical de sempre.
 */
export const createSpring: InteractiveFactory = (scene, spec) => {
  const width = TUNING.collect.springWidth
  const height = TUNING.collect.springHeight
  const bodyHeight = Math.max(1, height - BASE_HEIGHT - PLATE_HEIGHT)
  const plateWidth = width - PLATE_INSET * 2

  const bounds = new Phaser.Geom.Rectangle(
    spec.x - width / 2,
    spec.y - height / 2,
    width,
    height,
  )

  const diagonal = spec.variant === 'diagonal'
  // Determinístico: o sentido vem do spec; na falta dele, da variação visual.
  const fallbackSign = spec.variation < 0.5 ? -1 : 1
  const launchX = spec.launchX ?? fallbackSign * TUNING.collect.springDiagonalSpeedX
  const launchY = spec.launchY ?? -TUNING.collect.springDiagonalSpeedY
  const tiltDeg = diagonal ? Math.sign(launchX || fallbackSign) * DIAGONAL_TILT_DEG : 0
  const tiltRad = (tiltDeg * Math.PI) / 180

  const root = scene.add.container(spec.x, spec.y).setDepth(6)
  if (diagonal) root.setAngle(tiltDeg)

  // Brilho sutil: elipses largas de alfa baixo, atrás de tudo.
  const glow = scene.add.graphics()
  glow.fillStyle(PALETTE.spring, 0.07)
  glow.fillEllipse(0, 0, width * 1.32, height * 2.4)
  glow.fillStyle(PALETTE.spring, 0.11)
  glow.fillEllipse(0, 2, width * 0.94, height * 1.5)

  // Corpo da mola: PNG (base + mola + placa) quando carregado; sem a textura,
  // o conjunto vetorial antigo continua como fallback automático.
  const bodyParts: Phaser.GameObjects.GameObject[] = []
  let coilLayer: Phaser.GameObjects.Container
  const springKey = spriteTextureKey('spring')

  if (scene.textures.exists(springKey)) {
    // Sprite 144×72 (2:1) em 75.6 × 37.8 u, sem achatar. Origem (0.5, 1) na
    // linha inferior da hitbox (y = +height/2): a base coincide com o fundo
    // do retângulo e o topo fica ~19.8 u acima da superfície superior. [TESTE]
    const size = spriteSizeForWidth('spring', width * SPRING_SPRITE_WIDTH_RATIO)
    coilLayer = scene.add.container(0, height / 2)
    const sprite = scene.add
      .image(0, 0, springKey)
      .setOrigin(0.5, 1)
      .setDisplaySize(size.width, size.height)
    coilLayer.add(sprite)
    bodyParts.push(coilLayer)
  } else {
    // Base escura e fina, fixa no fundo do retângulo.
    const base = scene.add.graphics()
    base.fillStyle(DARK_COLOR, 1)
    base.fillRoundedRect(
      -width / 2,
      height / 2 - BASE_HEIGHT,
      width,
      BASE_HEIGHT,
      BASE_HEIGHT / 2,
    )
    base.lineStyle(1, PALETTE.bg, 0.55)
    base.strokeRoundedRect(
      -width / 2 + 0.5,
      height / 2 - BASE_HEIGHT + 0.5,
      width - 1,
      BASE_HEIGHT - 1,
      BASE_HEIGHT / 2,
    )
    base.lineStyle(1, LIGHT_COLOR, 0.22)
    base.lineBetween(
      -width / 2 + 4,
      height / 2 - BASE_HEIGHT + 0.5,
      width / 2 - 4,
      height / 2 - BASE_HEIGHT + 0.5,
    )
    bodyParts.push(base)

    // Corpo + placa em uma camada própria, ancorada na base: comprimir a escala
    // vertical empurra a placa para baixo sem deslocar a hitbox.
    coilLayer = scene.add.container(0, height / 2 - BASE_HEIGHT)
    const coil = scene.add.graphics()

    // Zigue-zague do corpo: 3 ou 4 voltas conforme a variação determinística.
    const turns = spec.variation < 0.5 ? 3 : 4
    const coilLeft = -width / 2 + COIL_INSET
    const coilRight = width / 2 - COIL_INSET

    const traceZigzag = (
      graphics: Phaser.GameObjects.Graphics,
      lineWidth: number,
      color: number,
      alpha: number,
    ): void => {
      graphics.lineStyle(lineWidth, color, alpha)
      graphics.beginPath()
      graphics.moveTo(coilLeft, 0)
      for (let i = 1; i <= turns; i += 1) {
        const t = i / turns
        graphics.lineTo(coilLeft + (coilRight - coilLeft) * t, -bodyHeight * t)
      }
      graphics.strokePath()
    }

    // Sombra escura sob o traço claro dá relevo ao zigue-zague.
    traceZigzag(coil, 4, DARK_COLOR, 0.85)
    traceZigzag(coil, 2, LIGHT_COLOR, 0.95)

    // Placa clara no topo: o "pise aqui" da mola.
    coil.fillStyle(LIGHT_COLOR, 1)
    coil.fillRoundedRect(
      -plateWidth / 2,
      -bodyHeight - PLATE_HEIGHT,
      plateWidth,
      PLATE_HEIGHT,
      PLATE_HEIGHT / 2,
    )
    coil.lineStyle(1, PALETTE.ink, 0.35)
    coil.strokeRoundedRect(
      -plateWidth / 2 + 0.5,
      -bodyHeight - PLATE_HEIGHT + 0.5,
      plateWidth - 1,
      PLATE_HEIGHT - 1,
      PLATE_HEIGHT / 2,
    )
    coil.lineStyle(1.5, 0xffffff, 0.6)
    coil.lineBetween(
      -plateWidth / 2 + 5,
      -bodyHeight - PLATE_HEIGHT + 1.5,
      plateWidth / 2 - 5,
      -bodyHeight - PLATE_HEIGHT + 1.5,
    )

    coilLayer.add(coil)
    bodyParts.push(coilLayer)
  }

  // Impulso: flash na placa e seta na direção do lançamento. A comum aponta
  // para cima; a diagonal é desrotacionada para compensar a inclinação do root
  // e continuar apontando para onde a bola realmente vai.
  const impulse = scene.add.graphics()
  const topY = -height / 2
  impulse.fillStyle(0xffffff, 0.65)
  impulse.fillRoundedRect(
    -plateWidth / 2 + 3,
    topY,
    plateWidth - 6,
    PLATE_HEIGHT,
    PLATE_HEIGHT / 2,
  )

  const arrowAngle = diagonal ? Math.atan2(launchY, launchX) - tiltRad : -Math.PI / 2
  const arrowDirX = Math.cos(arrowAngle)
  const arrowDirY = Math.sin(arrowAngle)
  const originX = 0
  const originY = topY - 5
  const tipX = originX + arrowDirX * ARROW_LENGTH
  const tipY = originY + arrowDirY * ARROW_LENGTH

  impulse.lineStyle(2, PALETTE.ink, 0.85)
  impulse.lineBetween(originX, originY, tipX, tipY)
  for (const side of [-1, 1]) {
    const wingAngle = arrowAngle + Math.PI + side * ARROW_SPREAD
    impulse.lineBetween(
      tipX,
      tipY,
      tipX + Math.cos(wingAngle) * ARROW_WING,
      tipY + Math.sin(wingAngle) * ARROW_WING,
    )
  }
  impulse.setAlpha(0).setVisible(false)

  root.add([glow, ...bodyParts, impulse])

  let lastContactAt = Number.NEGATIVE_INFINITY
  let destroyed = false

  function contact(ball: BallLike): InteractiveContact | null {
    if (destroyed) return null

    // A mola dispara em qualquer direção de movimento, inclusive com a bola subindo.
    const now = performance.now()
    if (now - lastContactAt < TUNING.collect.springCooldownMs) return null

    const hit = circleRectHit(ball.x, ball.y, ball.r, bounds)
    if (!hit) return null

    lastContactAt = now
    // Só a variante diagonal leva vetor próprio: a mola comum continua sendo
    // aplicada pela cena com `springLaunchSpeed` (comportamento inalterado).
    return diagonal
      ? {
          result: 'launch',
          point: hit.point,
          strength: 1,
          launch: { x: launchX, y: launchY },
        }
      : { result: 'launch', point: hit.point, strength: 1 }
  }

  function react(_feedback: InteractiveContact): void {
    if (destroyed) return

    // Compressão ancorada na base: desce e volta em ~160 ms.
    scene.tweens.killTweensOf(coilLayer)
    coilLayer.setScale(1, 1)
    scene.tweens.add({
      targets: coilLayer,
      scaleY: COMPRESS_SCALE_Y,
      duration: COMPRESS_HALF_MS,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (coilLayer.active) coilLayer.setScale(1, 1)
      },
    })

    // Flash/linha de impulso some logo em seguida.
    scene.tweens.killTweensOf(impulse)
    impulse.setVisible(true).setAlpha(0.9)
    scene.tweens.add({
      targets: impulse,
      alpha: 0,
      duration: IMPULSE_MS,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (impulse.active) impulse.setVisible(false)
      },
    })
  }

  function destroy(): void {
    if (destroyed) return
    destroyed = true

    scene.tweens.killTweensOf(coilLayer)
    scene.tweens.killTweensOf(impulse)
    scene.tweens.killTweensOf(root)
    if (root.active) root.destroy()
  }

  return {
    kind: 'spring',
    root,
    bounds,
    spent: false,
    update(): void {
      // Estática: a mola não tem movimento próprio.
    },
    contact,
    react,
    destroy,
  }
}
