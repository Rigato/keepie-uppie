import Phaser from 'phaser'
import { normalizeAngle } from '../core/ball-spin'
import { CHAPTERS, unlockedStartChapters } from '../core/chapters'
import { dailyInfoForDate } from '../core/daily'
import { rankForXp } from '../core/missions'
import { audio } from '../fx/audio'
import { BUILD_LABEL } from '../game/build-info'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import type { PlatformService } from '../platform/types'
import { formatMeters, type SaveStore, type SaveV1 } from '../platform/storage'
import { createBallView, preloadBallAssets, type BallView } from '../ui/ball'
import { setPageAtmosphere } from '../ui/page-atmosphere'
import { Parallax } from '../ui/parallax'
import { preloadPropAssets } from '../ui/props'

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  /**
   * Pré-carrega os PNGs das bolas cosméticas e dos props de cenário (caminhos
   * relativos, sem bloquear o boot; ausência de textura aciona fallback).
   */
  preload(): void {
    preloadBallAssets(this)
    preloadPropAssets(this)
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

  constructor() {
    super('Title')
  }

  create(): void {
    const { width, height } = TUNING.world
    const save = this.registry.get('save') as SaveV1
    this.starting = false
    this.inputLockUntil = this.time.now + 320
    setPageAtmosphere('golden')

    const g = this.add.graphics().setDepth(-2)
    g.fillGradientStyle(PALETTE.bgSoft, PALETTE.bgSoft, PALETTE.bg, PALETTE.bg, 1)
    g.fillRect(0, 0, width, height)

    this.parallax = new Parallax(this, -1)
    this.parallax.update(0, this.time.now)

    this.add.circle(width / 2, height * 0.24, 132, PALETTE.accent, 0.08)
    this.ballArt = createBallView(this, 58, save.equippedBall)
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

    // Desafio Diário (B4.3): card compacto com o modificador de hoje e o
    // melhor score local do mesmo dia. Clicar inicia a run diária em 0 m.
    const daily = dailyInfoForDate()
    const dailyCard = TUNING.daily.titleCard
    const dailyBest = save.dailyBest
    const dailyBestLabel =
      dailyBest && dailyBest.date === daily.dateKey
        ? `BEST ${formatMeters(dailyBest.meters)}`
        : 'BEST —'
    const dailyCardY = height * dailyCard.yRatio
    const dailyLeft = width / 2 - dailyCard.width / 2
    const dailyTop = dailyCardY - dailyCard.height / 2
    const dailyBg = this.add.graphics()
    dailyBg.fillStyle(PALETTE.bgSoft, 0.72)
    dailyBg.fillRoundedRect(dailyLeft, dailyTop, dailyCard.width, dailyCard.height, dailyCard.radius)
    dailyBg.lineStyle(2, PALETTE.accent, 0.55)
    dailyBg.strokeRoundedRect(dailyLeft, dailyTop, dailyCard.width, dailyCard.height, dailyCard.radius)
    this.add
      .text(dailyLeft + 20, dailyTop + 14, 'DAILY', {
        fontFamily: FONT_SANS,
        fontSize: '16px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setLetterSpacing(2)
    this.add
      .text(dailyLeft + 20, dailyTop + 40, daily.modifier.label, {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setLetterSpacing(1.5)
    this.add
      .text(dailyLeft + dailyCard.width - 20, dailyCardY, dailyBestLabel, {
        fontFamily: FONT_MONO,
        fontSize: '13px',
        color: CSS_PALETTE.ball,
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
      .setLetterSpacing(1)
    const dailyZone = this.add
      .zone(width / 2, dailyCardY, dailyCard.width, dailyCard.height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    dailyZone.on('pointerdown', () => this.startDailyRun())

    const tap = this.add
      .text(width / 2, height * 0.74, 'TAP TO PLAY', {
        fontFamily: FONT_SANS,
        fontSize: '22px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.tweens.add({
      targets: tap,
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
    const fallbackChapter = CHAPTERS[0]
    const chapterLabel = bestChapter
      ? `CHAPTER ${bestChapter.id} · ${bestChapter.name}${medal ? ` · ${medal.toUpperCase()}` : ''}`
      : `CHAPTER ${fallbackChapter?.id ?? 1} · ${fallbackChapter?.name ?? TUNING.chapters[0].name}`

    this.add
      .text(width / 2, height * 0.77, chapterLabel, {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.accent,
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    this.add
      .text(width / 2, height * 0.797, `BEST ${formatMeters(save.bestMeters)}`, {
        fontFamily: FONT_SANS,
        fontSize: '13px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    // COINS e RANK na mesma linha, centralizados em conjunto (sem sobrepor).
    const statsY = height * 0.826
    const statGap = 18
    const coinsText = this.add
      .text(0, statsY, `COINS ${save.totalCoins}`, {
        fontFamily: FONT_MONO,
        fontSize: '13px',
        color: CSS_PALETTE.ball,
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(2)
      .setAlpha(0.9)
    const rank = rankForXp(save.missions?.rankXp ?? 0)
    const rankText = this.add
      .text(0, statsY, `RANK ${rank}`, {
        fontFamily: FONT_MONO,
        fontSize: '13px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(2)
      .setAlpha(0.9)
    const statsWidth = coinsText.width + statGap + rankText.width
    const statsLeft = width / 2 - statsWidth / 2
    coinsText.setPosition(statsLeft, statsY)
    rankText.setPosition(statsLeft + coinsText.width + statGap, statsY)

    // Start Checkpoint (B3.3): aparece só quando C2 ou C3 estão liberados.
    // Bloqueados ficam apagados e sem ação (zona só bloqueia o toque global);
    // clicar em um liberado persiste `startChapter` sem iniciar a run.
    const unlockedStarts = unlockedStartChapters(chapters)
    if (unlockedStarts.length > 1) {
      const startY = height * 0.862
      const savedStart = save.startChapter
      let selectedStart =
        typeof savedStart === 'number' && unlockedStarts.includes(savedStart) ? savedStart : 1
      const startUnderline = this.add.graphics()
      const prefix = this.add
        .text(0, startY, 'START:', {
          fontFamily: FONT_SANS,
          fontSize: '12px',
          color: CSS_PALETTE.inkDim,
        })
        .setOrigin(0, 0.5)
        .setLetterSpacing(2)
        .setAlpha(0.75)
      const items: Phaser.GameObjects.Text[] = [prefix]
      const tokens: { id: number; text: Phaser.GameObjects.Text }[] = []
      for (const id of [1, 2, 3]) {
        if (items.length > 1) {
          items.push(
            this.add
              .text(0, startY, '·', {
                fontFamily: FONT_SANS,
                fontSize: '12px',
                color: CSS_PALETTE.inkDim,
              })
              .setOrigin(0, 0.5)
              .setAlpha(0.55),
          )
        }
        const token = this.add
          .text(0, startY, `C${id}`, {
            fontFamily: FONT_SANS,
            fontSize: '12px',
            color: CSS_PALETTE.inkDim,
          })
          .setOrigin(0, 0.5)
          .setLetterSpacing(2)
        tokens.push({ id, text: token })
        items.push(token)
      }
      const gap = 8
      const widths = items.map((item) => item.width)
      const totalWidth = widths.reduce((sum, w) => sum + w, 0) + gap * (items.length - 1)
      let cursorX = width / 2 - totalWidth / 2
      items.forEach((item, index) => {
        item.setX(cursorX)
        cursorX += (widths[index] ?? 0) + gap
      })

      const paintStart = (): void => {
        for (const token of tokens) {
          const unlocked = unlockedStarts.includes(token.id)
          const selected = unlocked && token.id === selectedStart
          token.text.setColor(selected ? CSS_PALETTE.accent : CSS_PALETTE.inkDim)
          token.text.setAlpha(unlocked ? (selected ? 1 : 0.85) : 0.3)
        }
        startUnderline.clear()
        const selectedToken = tokens.find((token) => token.id === selectedStart)
        if (selectedToken) {
          startUnderline.lineStyle(2, PALETTE.accent, 0.95)
          startUnderline.lineBetween(
            selectedToken.text.x,
            startY + 10,
            selectedToken.text.x + selectedToken.text.width,
            startY + 10,
          )
        }
      }

      // Zonas interativas em todos os tokens: liberados selecionam; bloqueados
      // só absorvem o toque para não iniciar a run por engano.
      for (const token of tokens) {
        const unlocked = unlockedStarts.includes(token.id)
        const zone = this.add
          .zone(
            token.text.x + token.text.width / 2,
            startY,
            Math.max(30, token.text.width + 12),
            34,
          )
          .setOrigin(0.5)
          .setInteractive(unlocked ? { useHandCursor: true } : undefined)
        if (unlocked) {
          zone.on('pointerdown', () => {
            if (this.starting) return
            audio.play('ui')
            this.persistStartChapter(token.id)
            selectedStart = token.id
            paintStart()
          })
        }
      }
      paintStart()
    }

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

    this.add
      .text(width / 2, 26, BUILD_LABEL, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setAlpha(0.5)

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

  private startRun(): void {
    if (this.starting || this.time.now < this.inputLockUntil) return
    this.starting = true
    void audio.unlock()
    audio.play('ui')
    // Objeto explícito: o Phaser mantém `settings.data` antigo se `data` for
    // omitido, e a run normal herdaria o payload `daily` da última run diária.
    this.scene.start('Play', {})
  }

  /** Inicia o Desafio Diário: sempre 0 m, seed e modificador determinísticos do dia. */
  private startDailyRun(): void {
    if (this.starting || this.time.now < this.inputLockUntil) return
    this.starting = true
    void audio.unlock()
    audio.play('ui')
    const daily = dailyInfoForDate()
    this.scene.start('Play', {
      daily: {
        dateKey: daily.dateKey,
        seed: daily.seed,
        modifierId: daily.modifier.id,
      },
    })
  }

  private openShop(): void {
    if (this.starting || this.time.now < this.inputLockUntil) return
    audio.play('ui')
    // `{}` explícito limpa o data antigo do Phaser: a loja sempre abre em BOOSTS.
    this.scene.start('Shop', {})
  }

  /** Persiste o capítulo inicial escolhido no título (sem iniciar a run). */
  private persistStartChapter(id: number): void {
    const save = this.registry.get('save') as SaveV1 | undefined
    if (!save) return
    const unlocked = unlockedStartChapters(save.chapters ?? {})
    if (!unlocked.includes(id)) return
    const next: SaveV1 = { ...save, startChapter: id }
    this.registry.set('save', next)
    const store = this.registry.get('saveStore') as SaveStore | undefined
    if (store) void store.save(next)
  }
}
