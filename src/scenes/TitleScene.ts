import Phaser from 'phaser'
import { normalizeAngle } from '../core/ball-spin'
import { CHAPTERS } from '../core/chapters'
import {
  controlLabel,
  DEFAULT_CONTROL_SCHEME,
  resolveControlScheme,
  type ControlScheme,
} from '../core/control-scheme'
import { audio } from '../fx/audio'
import { buildLabel } from '../game/build-info'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import type { PlatformService } from '../platform/types'
import {
  DEFAULT_SAVE,
  formatMeters,
  type SaveStore,
  type SaveV1,
} from '../platform/storage'
import { createBallView, type BallView } from '../ui/ball'
import { Parallax } from '../ui/parallax'

/** Botão do toggle de controle (experimento F9). */
const CONTROL_TOGGLE_WIDTH = 340
const CONTROL_TOGGLE_HEIGHT = 60
const CONTROL_TOGGLE_Y_FRAC = 0.645

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  create(): void {
    if (this.registry.get('debug') === true) {
      this.scene.launch('DebugOverlay')
      this.scene.bringToTop('DebugOverlay')
    }
    this.scene.start('Title')
  }
}

export class TitleScene extends Phaser.Scene {
  private starting = false
  private parallax?: Parallax
  /** Bola decorativa; o padrão gira devagar enquanto o brilho fica parado. */
  private ballArt?: BallView
  /**
   * Bloqueio curto de input depois de a cena nascer. A loja volta para o
   * título no `pointerup` do BACK, e o mesmo release pode cair no botão SHOP
   * que fica na mesma coordenada — o lock evita a reabertura acidental.
   */
  private inputLockUntil = 0
  /** Modo vigente no título; a run lê o save persistido ao iniciar. */
  private controlScheme: ControlScheme = DEFAULT_CONTROL_SCHEME
  private controlBg?: Phaser.GameObjects.Graphics
  private controlLabelText?: Phaser.GameObjects.Text
  private instructionText?: Phaser.GameObjects.Text
  private buildText?: Phaser.GameObjects.Text

  constructor() {
    super('Title')
  }

  create(): void {
    const { width, height } = TUNING.world
    const save = this.registry.get('save') as SaveV1
    this.controlScheme = resolveControlScheme(save.controlScheme)
    this.starting = false
    this.inputLockUntil = this.time.now + 320

    const g = this.add.graphics().setDepth(-2)
    g.fillGradientStyle(PALETTE.bgSoft, PALETTE.bgSoft, PALETTE.bg, PALETTE.bg, 1)
    g.fillRect(0, 0, width, height)

    this.parallax = new Parallax(this, -1)
    this.parallax.update(0, this.time.now)

    this.add.circle(width / 2, height * 0.24, 132, PALETTE.accent, 0.08)
    this.ballArt = createBallView(this, 58)
    this.ballArt.setPosition(width / 2, height * 0.24)

    this.add
      .text(width / 2, height * 0.39, 'KEEPIE', {
        fontFamily: FONT_SANS,
        fontSize: '76px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)

    this.add
      .text(width / 2, height * 0.465, 'UPPIE', {
        fontFamily: FONT_SANS,
        fontSize: '76px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)

    this.add
      .text(width / 2, height * 0.545, 'ENDLESS VERTICAL ARCADE', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(5)

    // Toggle do experimento F9: o modo atual fica explícito e a troca é um toque.
    const controlY = height * CONTROL_TOGGLE_Y_FRAC
    this.controlBg = this.add.graphics()
    this.controlLabelText = this.add
      .text(width / 2, controlY, '', {
        fontFamily: FONT_SANS,
        fontSize: '16px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
    // A zona cobre também a dica abaixo do botão, para o toque não iniciar a run.
    const controlZone = this.add
      .zone(width / 2, controlY + 20, CONTROL_TOGGLE_WIDTH, CONTROL_TOGGLE_HEIGHT + 50)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    controlZone.on('pointerup', () => this.toggleControl())
    this.add
      .text(width / 2, controlY + CONTROL_TOGGLE_HEIGHT / 2 + 12, 'TAP TO SWITCH', {
        fontFamily: FONT_SANS,
        fontSize: '10px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.instructionText = this.add
      .text(width / 2, height * 0.74, '', {
        fontFamily: FONT_SANS,
        fontSize: '22px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.tweens.add({
      targets: this.instructionText,
      alpha: { from: 1, to: 0.5 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    })

    // Progresso de capítulos (decisão B): o título mostra até onde o jogador
    // chegou, com a melhor medalha daquele capítulo.
    const chapters = save.chapters ?? {}
    let bestChapter = CHAPTERS[0]
    for (const chapter of CHAPTERS) {
      const entry = chapters[String(chapter.id)]
      if (entry && (entry.bestMeters > 0 || entry.medal)) bestChapter = chapter
    }
    const bestEntry = bestChapter ? chapters[String(bestChapter.id)] : undefined
    const medal = bestEntry?.medal
    const chapterLabel = bestChapter
      ? `CHAPTER ${bestChapter.id} · ${bestChapter.name}${medal ? ` · ${medal.toUpperCase()}` : ''}`
      : 'CHAPTER 1 · RUA'

    this.add
      .text(width / 2, height * 0.78, chapterLabel, {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.accent,
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.add
      .text(width / 2, height * 0.805, `BEST ${formatMeters(save.bestMeters)}`, {
        fontFamily: FONT_SANS,
        fontSize: '13px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.add
      .text(width / 2, height * 0.838, `COINS ${save.totalCoins}`, {
        fontFamily: FONT_MONO,
        fontSize: '13px',
        color: CSS_PALETTE.ball,
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
      .setAlpha(0.9)

    // Loja: botão próprio; tocar fora dele continua iniciando a run.
    const shopY = height * 0.905
    const shopWidth = 190
    const shopHeight = 54
    const shopBg = this.add.graphics()
    shopBg.fillStyle(PALETTE.bgSoft, 0.9)
    shopBg.fillRoundedRect(
      width / 2 - shopWidth / 2,
      shopY - shopHeight / 2,
      shopWidth,
      shopHeight,
      10,
    )
    shopBg.lineStyle(2, PALETTE.accent, 0.85)
    shopBg.strokeRoundedRect(
      width / 2 - shopWidth / 2,
      shopY - shopHeight / 2,
      shopWidth,
      shopHeight,
      10,
    )
    this.add
      .text(width / 2, shopY, 'SHOP', {
        fontFamily: FONT_SANS,
        fontSize: '18px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)
    const shopZone = this.add
      .zone(width / 2, shopY, shopWidth, shopHeight)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    shopZone.on('pointerdown', () => this.openShop())

    this.buildText = this.add
      .text(width / 2, 26, buildLabel(this.controlScheme), {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setAlpha(0.5)

    this.syncControlUi()

    const platform = this.registry.get('platform') as PlatformService
    platform.markGameReady()

    this.input.on(
      'pointerdown',
      (_pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (currentlyOver.length > 0) return
        this.startRun()
      },
    )
    this.input.keyboard?.on('keydown-SPACE', () => this.startRun())
    this.input.keyboard?.on('keydown-ENTER', () => this.startRun())
  }

  update(_time: number, deltaMs: number): void {
    this.parallax?.update(0, this.time.now)
    if (this.ballArt) {
      const dt = Math.min(deltaMs, 50) / 1000
      this.ballArt.pattern.setRotation(
        normalizeAngle(this.ballArt.pattern.rotation + TUNING.ball.titleSpin * dt),
      )
    }
  }

  /** Redesenha botão, instrução e rótulo de build para o modo vigente. */
  private syncControlUi(): void {
    const bg = this.controlBg
    if (!bg) return
    const { width, height } = TUNING.world
    const y = height * CONTROL_TOGGLE_Y_FRAC
    const left = width / 2 - CONTROL_TOGGLE_WIDTH / 2
    const top = y - CONTROL_TOGGLE_HEIGHT / 2
    const isLine = this.controlScheme === 'line'

    bg.clear()
    bg.fillStyle(PALETTE.bgSoft, 0.92)
    bg.fillRoundedRect(left, top, CONTROL_TOGGLE_WIDTH, CONTROL_TOGGLE_HEIGHT, 10)
    bg.lineStyle(2, isLine ? PALETTE.accent : PALETTE.aimed, 0.9)
    bg.strokeRoundedRect(left, top, CONTROL_TOGGLE_WIDTH, CONTROL_TOGGLE_HEIGHT, 10)

    const experiment = isLine ? ' · EXPERIMENTO' : ''
    this.controlLabelText?.setText(
      `CONTROLE: ${controlLabel(this.controlScheme)}${experiment}`,
    )
    this.instructionText?.setText(isLine ? 'DRAW A LINE TO PLAY' : 'TAP THE BALL TO PLAY')
    this.buildText?.setText(buildLabel(this.controlScheme))
  }

  /** Alterna o modo, persiste no save e atualiza a UI; a próxima run já lê o save. */
  private toggleControl(): void {
    if (this.time.now < this.inputLockUntil) return
    audio.play('ui')
    const next: ControlScheme = this.controlScheme === 'line' ? 'tap' : 'line'
    this.controlScheme = next

    const save = (this.registry.get('save') as SaveV1 | undefined) ?? DEFAULT_SAVE
    const updated: SaveV1 = { ...save, controlScheme: next }
    this.registry.set('save', updated)
    this.registry.set('controlScheme', next)
    const store = this.registry.get('saveStore') as SaveStore | undefined
    if (store) void store.save(updated)

    this.syncControlUi()
  }

  private startRun(): void {
    if (this.starting || this.time.now < this.inputLockUntil) return
    this.starting = true
    void audio.unlock()
    audio.play('ui')
    this.scene.start('Play')
  }

  private openShop(): void {
    if (this.starting || this.time.now < this.inputLockUntil) return
    audio.play('ui')
    this.scene.start('Shop')
  }
}
