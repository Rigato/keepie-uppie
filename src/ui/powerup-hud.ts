import Phaser from 'phaser'
import { isBounceFloorBlinking } from '../core/bounce-floor'
import { FONT_MONO } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'

type TimedIcon =
  | 'combo'
  | 'magnet'
  | 'aimed'
  | 'bounceFloor'
  | 'sweet'
  | 'feather'
  | 'coinTrail'
  | 'wreckingBall'
  | 'adrenaline'
  | 'giantBall'
  | 'coin_doubler'

const CHIP = {
  width: 220,
  height: 30,
  radius: 6,
  iconInsetX: 14,
  textInsetX: 30,
  barWidth: 180,
  barHeight: 3,
  barBottomInset: 5,
  /** Centro vertical do texto/ícone dentro do chip (deixa espaço para a barra). */
  contentY: 13,
} as const

/**
 * Empilhamento dinâmico: só os chips ativos ocupam linhas, começando em
 * `top` (abaixo do HUD de altitude). Assim 2 buffs simultâneos usam só 2
 * linhas em vez de 10 slots fixos invadindo o centro da tela. Largura 220 em
 * um mundo de 540 cabe com folga em 390×844 e 1280×720.
 */
const STACK = {
  x: TUNING.ui.hudMargin,
  top: 118,
  gap: 6,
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
  private readonly height: number
  private readonly showBar: boolean
  /** Chip de combo: borda/brilho destacados para leitura imediata. */
  private readonly emphasis: boolean
  private x: number = STACK.x
  private y: number = STACK.top
  private active = false
  /** String vazia força a atualização do texto na próxima ativação. */
  private lastText = ''
  private lastRatio = 0

  constructor(
    scene: Phaser.Scene,
    icon: TimedIcon,
    color: number,
    text: string,
    options: { height?: number; showBar?: boolean; emphasis?: boolean } = {},
  ) {
    this.icon = icon
    this.color = color
    this.height = options.height ?? CHIP.height
    this.showBar = options.showBar ?? true
    this.emphasis = options.emphasis ?? false
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(100).setVisible(false)
    this.label = scene.add
      .text(STACK.x + CHIP.textInsetX, STACK.top + CHIP.contentY, text, {
        fontFamily: FONT_MONO,
        fontSize: '12px',
        // O chip de combo usa placa navy/creme para contraste no destaque.
        color: this.emphasis ? CSS_PALETTE.cream : CSS_PALETTE.ink,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)
  }

  get isActive(): boolean {
    return this.active
  }

  /** Altura ocupada no empilhamento (a aimed é mais baixa, sem barra). */
  get slotHeight(): number {
    return this.height
  }

  /** Reposiciona o chip no fluxo dinâmico; redesenha se estiver visível. */
  moveTo(x: number, y: number): void {
    if (this.x === x && this.y === y) return
    this.x = x
    this.y = y
    this.label.setPosition(x + CHIP.textInsetX, y + CHIP.contentY)
    if (this.active) this.draw(this.lastRatio)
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

  /** Chip sem duração (ex.: AIMED READY): só liga/desliga com texto fixo. */
  setReady(active: boolean, text: string): void {
    this.update(active, 0, 0, text, 0)
  }

  private update(
    active: boolean,
    remaining: number,
    duration: number,
    text: string,
    value: number,
  ): void {
    void value
    this.active = active
    if (!active) {
      this.gfx.setVisible(false)
      this.label.setVisible(false)
      this.lastText = ''
      return
    }

    this.gfx.setVisible(true)
    this.label.setVisible(true)

    if (text !== this.lastText) {
      this.lastText = text
      this.label.setText(text)
    }

    const ratio = duration > 0 ? Math.min(1, Math.max(0, remaining / duration)) : 0
    this.lastRatio = ratio
    this.draw(ratio)
  }

  private draw(ratio: number): void {
    const x = this.x
    const y = this.y
    const { width, radius, contentY } = CHIP
    const height = this.height
    const centerY = y + contentY
    const g = this.gfx

    g.clear()
    if (this.emphasis) {
      // Halo externo + placa navy com texto creme: o chip de combo se destaca
      // dos chips de powerup comuns sem sair do mesmo empilhamento.
      g.fillStyle(this.color, 0.18)
      g.fillRoundedRect(x - 4, y - 4, width + 8, height + 8, radius + 4)
      g.fillStyle(PALETTE.inkNavy, 0.86)
      g.fillRoundedRect(x, y, width, height, radius)
    } else {
      g.fillStyle(PALETTE.bg, 0.82)
      g.fillRoundedRect(x, y, width, height, radius)
    }
    g.lineStyle(this.emphasis ? 1.8 : 1, this.color, this.emphasis ? 0.95 : 0.5)
    g.strokeRoundedRect(x, y, width, height, radius)

    this.drawIcon(g, x + CHIP.iconInsetX, centerY)

    if (!this.showBar) return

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
    if (this.icon === 'combo') {
      // Estrela de 4 pontas (faísca de combo) com núcleo claro.
      const outer = 6.4
      const inner = 2.1
      g.fillStyle(this.color, 1)
      g.beginPath()
      for (let i = 0; i < 8; i += 1) {
        const r = i % 2 === 0 ? outer : inner
        const angle = -Math.PI / 2 + (i * Math.PI) / 4
        const px = cx + Math.cos(angle) * r
        const py = cy + Math.sin(angle) * r
        if (i === 0) g.moveTo(px, py)
        else g.lineTo(px, py)
      }
      g.closePath()
      g.fillPath()
      g.fillStyle(PALETTE.cream, 0.95)
      g.fillCircle(cx, cy, 1.3)
      return
    }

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

    if (this.icon === 'aimed') {
      // Mira do Aimed: anel + quatro ticks cardinais (mesmo motivo do pickup).
      const ring = 4.5
      const tickStart = ring + 1.5
      const tickEnd = ring + 4
      g.lineStyle(1.5, this.color, 1)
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

    if (this.icon === 'coinTrail') {
      // Rastro de moedas: três discos em diagonal, menores em direção à cauda.
      const coins = [
        { dx: 4.2, dy: -3.8, r: 2.5 },
        { dx: 0, dy: 0, r: 1.9 },
        { dx: -4.2, dy: 3.8, r: 1.4 },
      ] as const
      for (const coin of coins) {
        g.fillStyle(this.color, 1)
        g.fillCircle(cx + coin.dx, cy + coin.dy, coin.r)
        g.fillStyle(PALETTE.bg, 0.85)
        g.fillCircle(cx + coin.dx, cy + coin.dy, coin.r * 0.38)
      }
      return
    }

    if (this.icon === 'wreckingBall') {
      // Bola de demolição: corrente no topo, esfera e faíscas laterais.
      const ballY = cy + 1.4
      const r = 4.2
      g.lineStyle(1.7, this.color, 1)
      g.lineBetween(cx, cy - 6.5, cx, ballY - r)
      g.fillStyle(this.color, 1)
      g.fillCircle(cx, cy - 5.6, 1.05)
      g.fillCircle(cx, ballY, r)
      g.lineStyle(1.1, PALETTE.bg, 0.85)
      g.strokeCircle(cx, ballY, r * 0.62)
      g.fillStyle(PALETTE.bg, 0.85)
      g.fillCircle(cx - r * 0.3, ballY - r * 0.3, r * 0.18)
      g.lineStyle(1.4, this.color, 1)
      g.lineBetween(cx - r - 1.4, ballY - 2.4, cx - r - 0.2, ballY - 1.2)
      g.lineBetween(cx + r + 0.2, ballY - 1.2, cx + r + 1.4, ballY - 2.4)
      return
    }

    if (this.icon === 'adrenaline') {
      // Raio elétrico (mesmo motivo do medalhão de Adrenaline).
      const h = 6.2
      g.fillStyle(this.color, 1)
      g.beginPath()
      g.moveTo(cx + h * 0.14, cy - h)
      g.lineTo(cx - h * 0.46, cy + h * 0.12)
      g.lineTo(cx - h * 0.04, cy + h * 0.12)
      g.lineTo(cx - h * 0.2, cy + h)
      g.lineTo(cx + h * 0.46, cy - h * 0.16)
      g.lineTo(cx + h * 0.04, cy - h * 0.16)
      g.closePath()
      g.fillPath()
      return
    }

    if (this.icon === 'giantBall') {
      // Bola grande com quatro setas diagonais apontando para fora.
      const ballRadius = 3.3
      const arrowInner = 4.8
      const arrowOuter = 7
      g.fillStyle(this.color, 1)
      g.fillCircle(cx, cy, ballRadius)
      g.fillStyle(PALETTE.bg, 0.8)
      g.fillCircle(cx - ballRadius * 0.28, cy - ballRadius * 0.28, ballRadius * 0.26)
      g.lineStyle(1.4, this.color, 1)
      for (let i = 0; i < 4; i += 1) {
        const angle = Math.PI / 4 + (i * Math.PI) / 2
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)
        g.lineBetween(cx + cos * arrowInner, cy + sin * arrowInner, cx + cos * arrowOuter, cy + sin * arrowOuter)
        const wing = Math.PI / 5
        for (const side of [-1, 1]) {
          const wa = angle + side * wing
          g.lineBetween(
            cx + cos * arrowOuter,
            cy + sin * arrowOuter,
            cx + cos * arrowOuter - Math.cos(wa) * 2.2,
            cy + sin * arrowOuter - Math.sin(wa) * 2.2,
          )
        }
      }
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
 * Indicadores dos powerups ativos: Magnet, Aimed, Bounce Floor, Sweet Spot,
 * Feather, Coin Doubler e os 4 novos buffs da W9.2 (Coin Trail, Wrecking
 * Ball, Adrenaline, Giant Ball). Ficam presos à tela, abaixo do HUD de
 * altitude, empilhados dinamicamente apenas enquanto ativos. O Bounce Floor
 * também desenha o piso elástico pulsante na borda inferior.
 */
export class PowerupHud {
  /** Chip dedicado do combo principal (W9.3). */
  private readonly combo: TimedChip
  private readonly magnet: TimedChip
  private readonly aimed: TimedChip
  private readonly bounceFloor: TimedChip
  private readonly sweet: TimedChip
  private readonly feather: TimedChip
  private readonly coinDoubler: TimedChip
  private readonly coinTrail: TimedChip
  private readonly wreckingBall: TimedChip
  private readonly adrenaline: TimedChip
  private readonly giantBall: TimedChip
  /** Ordem canônica do empilhamento (só os ativos aparecem). */
  private readonly stack: readonly TimedChip[]
  private readonly floorGfx: Phaser.GameObjects.Graphics
  private floorActive = false
  private floorRemainingMs = 0
  private floorNowMs = 0
  private floorFlashUntil = 0

  constructor(scene: Phaser.Scene) {
    this.combo = new TimedChip(scene, 'combo', PALETTE.gold, 'COMBO 0s', {
      emphasis: true,
    })
    this.magnet = new TimedChip(scene, 'magnet', PALETTE.magnet, 'MAGNET 0s')
    this.aimed = new TimedChip(scene, 'aimed', PALETTE.aimed, 'AIMED READY', {
      height: 26,
      showBar: false,
    })
    this.bounceFloor = new TimedChip(
      scene,
      'bounceFloor',
      PALETTE.bounceFloor,
      'BOUNCE FLOOR 0s',
    )
    this.sweet = new TimedChip(scene, 'sweet', PALETTE.sweet, 'SWEET 0s')
    this.feather = new TimedChip(scene, 'feather', PALETTE.feather, 'FEATHER 0s')
    this.coinDoubler = new TimedChip(
      scene,
      'coin_doubler',
      PALETTE.gold,
      '×2 COINS · 0 m',
    )
    this.coinTrail = new TimedChip(scene, 'coinTrail', PALETTE.coinTrail, 'COIN TRAIL 0s')
    this.wreckingBall = new TimedChip(
      scene,
      'wreckingBall',
      PALETTE.wreckingBall,
      'WRECKING BALL 0s',
    )
    this.adrenaline = new TimedChip(scene, 'adrenaline', PALETTE.adrenaline, 'ADRENALINE 0s')
    this.giantBall = new TimedChip(scene, 'giantBall', PALETTE.giantBall, 'GIANT BALL 0s')
    this.stack = [
      this.combo,
      this.magnet,
      this.aimed,
      this.bounceFloor,
      this.sweet,
      this.feather,
      this.coinDoubler,
      this.coinTrail,
      this.wreckingBall,
      this.adrenaline,
      this.giantBall,
    ]

    this.floorGfx = scene.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(FLOOR.depth)
      .setVisible(false)
  }

  /** Limite inferior do último chip ativo (coordenadas de mundo). */
  get stackBottom(): number {
    let y = STACK.top
    for (const chip of this.stack) {
      if (!chip.isActive) continue
      y += chip.slotHeight + STACK.gap
    }
    return y - STACK.gap
  }

  /** Reempilha os chips ativos a partir do topo; inativos não ocupam linha. */
  private relayout(): void {
    let y = STACK.top
    for (const chip of this.stack) {
      if (!chip.isActive) continue
      chip.moveTo(STACK.x, y)
      y += chip.slotHeight + STACK.gap
    }
  }

  /**
   * Chip dedicado do combo principal. `label` é o nome in-game (ex.: `GOLDEN
   * VACUUM`); vazio cai para `COMBO`. Mostra nome + segundos + barra de tempo.
   */
  setCombo(active: boolean, remainingMs: number, durationMs: number, label?: string): void {
    const name = typeof label === 'string' && label.trim().length > 0 ? label.trim() : 'COMBO'
    this.combo.set(active, remainingMs, durationMs, name)
    this.relayout()
  }

  setMagnet(active: boolean, remainingMs: number, durationMs: number): void {
    this.magnet.set(active, remainingMs, durationMs, 'MAGNET')
    this.relayout()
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
    this.relayout()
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
    this.relayout()
  }

  setFeather(active: boolean, remainingMs: number, durationMs: number): void {
    this.feather.set(active, remainingMs, durationMs, 'FEATHER')
    this.relayout()
  }

  /** Chip discreto do passivo Coin Doubler (×2 até o próximo checkpoint). */
  setCoinDoubler(active: boolean, remainingMeters: number, intervalMeters: number): void {
    this.coinDoubler.setDistance(active, remainingMeters, intervalMeters, '×2 COINS ·')
    this.relayout()
  }

  setCoinTrail(active: boolean, remainingMs: number, durationMs: number): void {
    this.coinTrail.set(active, remainingMs, durationMs, 'COIN TRAIL')
    this.relayout()
  }

  setWreckingBall(active: boolean, remainingMs: number, durationMs: number): void {
    this.wreckingBall.set(active, remainingMs, durationMs, 'WRECKING BALL')
    this.relayout()
  }

  setAdrenaline(active: boolean, remainingMs: number, durationMs: number): void {
    this.adrenaline.set(active, remainingMs, durationMs, 'ADRENALINE')
    this.relayout()
  }

  setGiantBall(active: boolean, remainingMs: number, durationMs: number): void {
    this.giantBall.set(active, remainingMs, durationMs, 'GIANT BALL')
    this.relayout()
  }

  setAimed(armed: boolean): void {
    this.aimed.setReady(armed, 'AIMED READY')
    this.relayout()
  }
}
