import Phaser from 'phaser'
import { isBounceFloorBlinking } from '../core/bounce-floor'
import { FONT_MONO } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

type TimedIcon = 'magnet' | 'bounceFloor' | 'sweet' | 'feather' | 'coin_doubler'

interface ChipLayout {
  x: number
  y: number
  width: number
  height: number
  radius: number
}

const CHIP = {
  width: 220,
  height: 30,
  radius: 6,
  iconInsetX: 14,
  textInsetX: 30,
  barWidth: 180,
  barHeight: 3,
  barBottomInset: 5,
} as const

const LAYOUT = {
  magnet: { x: TUNING.ui.hudMargin, y: 118, ...CHIP },
  aimed: { x: TUNING.ui.hudMargin, y: 154, ...CHIP, height: 26 },
  bounceFloor: { x: TUNING.ui.hudMargin, y: 190, ...CHIP },
  sweet: { x: TUNING.ui.hudMargin, y: 226, ...CHIP },
  feather: { x: TUNING.ui.hudMargin, y: 262, ...CHIP },
  coinDoubler: { x: TUNING.ui.hudMargin, y: 298, ...CHIP },
} as const

/**
 * Piso elástico visual (B8.2.3): faixa luminosa na borda inferior, presa à
 * tela. Fica na faixa segura entre o toque da barra de consumíveis (até 1049)
 * e a linha de morte (1077–1080): barra 1062–1074, glow 1060–1076. Depth 101
 * (acima da linha de morte 9.4 e abaixo da barra de consumíveis 102), então
 * nunca cobre os slots.
 */
const FLOOR = {
  depth: 101,
  marginX: 20,
  bottomInset: 12,
  height: 12,
  radius: 6,
  glowHeight: 16,
  flashMs: 220,
} as const

/** Chip de powerup com duração: fundo, ícone, texto e barra de progresso. */
class TimedChip {
  private readonly gfx: Phaser.GameObjects.Graphics
  private readonly label: Phaser.GameObjects.Text
  private readonly color: number
  private readonly icon: TimedIcon
  private readonly layout: ChipLayout
  /** -1 força a atualização do texto na próxima ativação. */
  private lastValue = -1

  constructor(
    scene: Phaser.Scene,
    layout: ChipLayout,
    icon: TimedIcon,
    color: number,
    text: string,
  ) {
    this.layout = layout
    this.icon = icon
    this.color = color
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(100).setVisible(false)
    this.label = scene.add
      .text(layout.x + CHIP.textInsetX, layout.y + 13, text, {
        fontFamily: FONT_MONO,
        fontSize: '12px',
        color: CSS_PALETTE.ink,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)
  }

  set(active: boolean, remainingMs: number, durationMs: number, prefix: string): void {
    const seconds = Math.max(0, Math.ceil(remainingMs / 1000))
    this.update(active, remainingMs, durationMs, `${prefix} ${seconds}s`, seconds)
  }

  /** Variante em metros (ex.: COIN DOUBLER até o próximo checkpoint). */
  setDistance(active: boolean, remaining: number, span: number, prefix: string): void {
    const meters = Math.max(0, Math.ceil(remaining))
    this.update(active, remaining, span, `${prefix} ${meters} m`, meters)
  }

  private update(
    active: boolean,
    remaining: number,
    duration: number,
    text: string,
    value: number,
  ): void {
    if (!active) {
      this.gfx.setVisible(false)
      this.label.setVisible(false)
      this.lastValue = -1
      return
    }

    this.gfx.setVisible(true)
    this.label.setVisible(true)

    if (value !== this.lastValue) {
      this.lastValue = value
      this.label.setText(text)
    }

    const ratio = duration > 0 ? Math.min(1, Math.max(0, remaining / duration)) : 0
    this.draw(ratio)
  }

  private draw(ratio: number): void {
    const { x, y, width, height, radius } = this.layout
    const centerY = y + 13
    const g = this.gfx

    g.clear()
    g.fillStyle(PALETTE.bg, 0.82)
    g.fillRoundedRect(x, y, width, height, radius)
    g.lineStyle(1, this.color, 0.5)
    g.strokeRoundedRect(x, y, width, height, radius)

    this.drawIcon(g, x + CHIP.iconInsetX, centerY)

    const barX = x + (width - CHIP.barWidth) / 2
    const barY = y + height - CHIP.barBottomInset - CHIP.barHeight
    g.fillStyle(PALETTE.ink, 0.14)
    g.fillRect(barX, barY, CHIP.barWidth, CHIP.barHeight)
    if (ratio > 0) {
      g.fillStyle(this.color, 1)
      g.fillRect(barX, barY, CHIP.barWidth * ratio, CHIP.barHeight)
    }
  }

  private drawIcon(g: Phaser.GameObjects.Graphics, cx: number, cy: number): void {
    if (this.icon === 'magnet') {
      const radius = 4.5
      const leg = 4.5
      const top = cy - 1
      g.lineStyle(2, this.color, 1)
      g.beginPath()
      g.arc(cx, top, radius, Math.PI, Math.PI * 2, false)
      g.moveTo(cx - radius, top)
      g.lineTo(cx - radius, top + leg)
      g.moveTo(cx + radius, top)
      g.lineTo(cx + radius, top + leg)
      g.strokePath()
      return
    }

    if (this.icon === 'bounceFloor') {
      // Piso elástico: barra de chão, arco de trampolim e seta para cima
      // (mesmo motivo do fallback do pickup).
      g.lineStyle(1.8, this.color, 1)
      g.beginPath()
      g.moveTo(cx - 6, cy + 4.5)
      g.lineTo(cx + 6, cy + 4.5)
      g.strokePath()

      g.beginPath()
      g.moveTo(cx - 5.5, cy + 2.5)
      for (let i = 1; i <= 8; i += 1) {
        const t = i / 8
        g.lineTo(cx - 5.5 + t * 11, cy + 2.5 - Math.sin(Math.PI * t) * 2.4)
      }
      g.strokePath()

      g.lineStyle(1.5, this.color, 1)
      g.beginPath()
      g.moveTo(cx, cy + 1.5)
      g.lineTo(cx, cy - 6)
      g.moveTo(cx - 2.5, cy - 3.5)
      g.lineTo(cx, cy - 6)
      g.moveTo(cx + 2.5, cy - 3.5)
      g.lineTo(cx, cy - 6)
      g.strokePath()
      return
    }

    if (this.icon === 'coin_doubler') {
      // Moeda com anel duplo (mesmo motivo do ícone PNG de Coin Doubler).
      g.lineStyle(1.8, this.color, 1)
      g.strokeCircle(cx, cy, 5.2)
      g.lineStyle(1.2, this.color, 0.9)
      g.strokeCircle(cx, cy, 2.8)
      g.fillStyle(this.color, 1)
      g.fillCircle(cx, cy, 1)
      return
    }

    if (this.icon === 'feather') {
      g.lineStyle(1.5, this.color, 1)
      g.beginPath()
      g.moveTo(cx, cy + 6)
      g.lineTo(cx, cy - 6)
      g.moveTo(cx, cy - 6)
      g.lineTo(cx - 4, cy - 1)
      g.lineTo(cx, cy + 2)
      g.lineTo(cx + 4, cy - 1)
      g.closePath()
      g.strokePath()
      return
    }

    // Ponto Doce: anel duplo com ponto central, distinto da mira do Aimed.
    g.lineStyle(1.5, this.color, 1)
    g.strokeCircle(cx, cy, 5)
    g.strokeCircle(cx, cy, 2.4)
    g.fillStyle(this.color, 1)
    g.fillCircle(cx, cy, 1.2)
  }
}

/**
 * Indicadores dos powerups ativos: Magnet, Aimed, Bounce Floor e Sweet Spot.
 * Ficam presos à tela, abaixo do HUD de altitude. O Bounce Floor também
 * desenha o piso elástico pulsante na borda inferior.
 */
export class PowerupHud {
  private readonly magnet: TimedChip
  private readonly bounceFloor: TimedChip
  private readonly sweet: TimedChip
  private readonly feather: TimedChip
  private readonly coinDoubler: TimedChip
  private readonly aimedGfx: Phaser.GameObjects.Graphics
  private readonly aimedText: Phaser.GameObjects.Text
  private readonly floorGfx: Phaser.GameObjects.Graphics
  private floorActive = false
  private floorRemainingMs = 0
  private floorNowMs = 0
  private floorFlashUntil = 0

  constructor(scene: Phaser.Scene) {
    this.magnet = new TimedChip(scene, LAYOUT.magnet, 'magnet', PALETTE.magnet, 'MAGNET 0s')
    this.bounceFloor = new TimedChip(
      scene,
      LAYOUT.bounceFloor,
      'bounceFloor',
      PALETTE.bounceFloor,
      'BOUNCE FLOOR 0s',
    )
    this.sweet = new TimedChip(scene, LAYOUT.sweet, 'sweet', PALETTE.sweet, 'SWEET 0s')
    this.feather = new TimedChip(
      scene,
      LAYOUT.feather,
      'feather',
      PALETTE.feather,
      'FEATHER 0s',
    )
    this.coinDoubler = new TimedChip(
      scene,
      LAYOUT.coinDoubler,
      'coin_doubler',
      PALETTE.gold,
      '×2 COINS · 0 m',
    )

    this.aimedGfx = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)

    this.aimedText = scene.add
      .text(
        LAYOUT.aimed.x + CHIP.textInsetX,
        LAYOUT.aimed.y + 13,
        'AIMED READY',
        {
          fontFamily: FONT_MONO,
          fontSize: '12px',
          color: CSS_PALETTE.ink,
        },
      )
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)

    this.floorGfx = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(FLOOR.depth)
      .setVisible(false)

    this.drawAimedChip()
  }

  setMagnet(active: boolean, remainingMs: number, durationMs: number): void {
    this.magnet.set(active, remainingMs, durationMs, 'MAGNET')
  }

  /**
   * Chip + piso elástico. Sem `nowMs`, usa o último relógio conhecido (a
   * cena chama `updateBounceFloor` a cada frame para pulsar/piscar).
   */
  setBounceFloor(
    active: boolean,
    remainingMs: number,
    durationMs: number,
    nowMs?: number,
  ): void {
    this.bounceFloor.set(active, remainingMs, durationMs, 'BOUNCE FLOOR')
    this.floorActive = active
    this.floorRemainingMs = remainingMs
    if (nowMs !== undefined) this.floorNowMs = nowMs
    if (!active) {
      this.floorFlashUntil = 0
      this.floorGfx.clear().setVisible(false)
      return
    }
    this.drawBounceFloor()
  }

  /** Atualiza pulse/blink/flash do piso a cada frame enquanto o buff estiver ativo. */
  updateBounceFloor(remainingMs: number, nowMs: number): void {
    if (!this.floorActive) return
    this.floorRemainingMs = remainingMs
    this.floorNowMs = nowMs
    this.drawBounceFloor()
  }

  /** Flash curto do piso quando a bola quica nele. */
  flashBounceFloor(nowMs: number): void {
    if (!this.floorActive) return
    this.floorFlashUntil = nowMs + FLOOR.flashMs
    this.floorNowMs = nowMs
    this.drawBounceFloor()
  }

  private drawBounceFloor(): void {
    if (!this.floorActive) {
      this.floorGfx.setVisible(false)
      return
    }
    const width = TUNING.world.width
    const height = TUNING.world.height
    const { marginX, bottomInset, height: barH, radius, glowHeight, flashMs } = FLOOR
    const now = Number.isFinite(this.floorNowMs) ? this.floorNowMs : 0
    const centerY = height - bottomInset
    const barWidth = Math.max(0, width - marginX * 2)
    const pulse = 0.5 + 0.5 * Math.sin(now / 170)
    const blinking = isBounceFloorBlinking(this.floorRemainingMs)
    // Pisca alternando forte/suave nos últimos 2 s do buff.
    const blink = blinking ? (Math.floor(now / 140) % 2 === 0 ? 1 : 0.35) : 1
    const flash =
      now < this.floorFlashUntil && flashMs > 0
        ? Math.max(0, (this.floorFlashUntil - now) / flashMs)
        : 0

    const g = this.floorGfx
    g.clear()

    // Halo pulsante em cobalto (faixa 1060–1076 em 540×1080).
    g.fillStyle(PALETTE.bounceFloor, Math.min(1, (0.16 + 0.14 * pulse + 0.4 * flash) * blink))
    g.fillRoundedRect(
      marginX - 4,
      centerY - glowHeight / 2,
      barWidth + 8,
      glowHeight,
      glowHeight / 2,
    )

    // Barra principal (1062–1074 em 540×1080).
    g.fillStyle(PALETTE.bounceFloor, Math.min(1, (0.84 + 0.16 * pulse + 0.16 * flash) * blink))
    g.fillRoundedRect(marginX, centerY - barH / 2, barWidth, barH, radius)

    // Detalhe dourado: fio superior interno que acende no pulso/q bounce.
    g.fillStyle(
      PALETTE.gold,
      Math.min(1, (0.55 + 0.35 * pulse + 0.45 * flash) * blink),
    )
    g.fillRoundedRect(marginX + 14, centerY - barH / 2 + 2, Math.max(0, barWidth - 28), 2, 1)

    g.setVisible(true)
  }

  setSweet(active: boolean, remainingMs: number, durationMs: number): void {
    this.sweet.set(active, remainingMs, durationMs, 'SWEET')
  }

  setFeather(active: boolean, remainingMs: number, durationMs: number): void {
    this.feather.set(active, remainingMs, durationMs, 'FEATHER')
  }

  /** Chip discreto do passivo Coin Doubler (×2 até o próximo checkpoint). */
  setCoinDoubler(active: boolean, remainingMeters: number, intervalMeters: number): void {
    this.coinDoubler.setDistance(active, remainingMeters, intervalMeters, '×2 COINS ·')
  }

  setAimed(armed: boolean): void {
    this.aimedGfx.setVisible(armed)
    this.aimedText.setVisible(armed)
  }

  private drawAimedChip(): void {
    const { x, y, width, height, radius } = LAYOUT.aimed
    const cx = x + CHIP.iconInsetX
    const cy = y + height / 2
    const g = this.aimedGfx

    g.clear()

    g.fillStyle(PALETTE.bg, 0.82)
    g.fillRoundedRect(x, y, width, height, radius)
    g.lineStyle(1, PALETTE.aimed, 0.5)
    g.strokeRoundedRect(x, y, width, height, radius)

    const ring = 4.5
    const tickStart = ring + 1.5
    const tickEnd = ring + 4
    g.lineStyle(1.5, PALETTE.aimed, 1)
    g.strokeCircle(cx, cy, ring)
    g.beginPath()
    g.moveTo(cx, cy - tickStart)
    g.lineTo(cx, cy - tickEnd)
    g.moveTo(cx, cy + tickStart)
    g.lineTo(cx, cy + tickEnd)
    g.moveTo(cx - tickStart, cy)
    g.lineTo(cx - tickEnd, cy)
    g.moveTo(cx + tickStart, cy)
    g.lineTo(cx + tickEnd, cy)
    g.strokePath()
  }
}
