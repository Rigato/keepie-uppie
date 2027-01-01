import Phaser from 'phaser'
import { normalizeAngle } from '../core/ball-spin'
import { CHAPTERS } from '../core/chapters'
import { DAILY_COIN_MULTIPLIER, dailyInfoForDate } from '../core/daily'
import { rankForXp } from '../core/missions'
import { audio } from '../fx/audio'
import { BUILD_LABEL } from '../game/build-info'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import type { PlatformService } from '../platform/types'
import { formatMeters, type SaveV1 } from '../platform/storage'
import { createBallView, preloadBallAssets, type BallView } from '../ui/ball'
import { preloadConsumableIcons } from '../ui/consumable-icons'
import { setPageAtmosphere } from '../ui/page-atmosphere'
import { Parallax } from '../ui/parallax'
import { preloadPropAssets } from '../ui/props'
import { preloadSpriteAssets } from '../ui/sprites'

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  /**
   * Pré-carrega os PNGs das bolas cosméticas, props de cenário, ícones de
   * consumível e sprites/pickups (caminhos relativos, sem bloquear o boot;
   * ausência de textura aciona fallback).
   */
  preload(): void {
    preloadBallAssets(this)
    preloadPropAssets(this)
    preloadConsumableIcons(this)
    preloadSpriteAssets(this)
  }

  create(): void {
    if (this.registry.get('debug') === true) {
      this.scene.launch('DebugOverlay')
      this.scene.bringToTop('DebugOverlay')
    }
    this.scene.start('Title')
  }
}

/** Retângulo em coordenadas de mundo (540×1080), `x/y` no canto superior esquerdo. */
export interface TitleRect {
  x: number
  y: number
  width: number
  height: number
}

/** Layout exportado para o smoke (mesmas coordenadas usadas no desenho). */
export interface TitleLayout {
  /** Grade de 344 u centrados (x 98..442) cobrindo a altura da tela. */
  grid: TitleRect
  /** Botão primário PLAY (344×68). */
  play: TitleRect
  /** Card DAILY CHALLENGE (344×92). */
  daily: TitleRect
  /** Botão SHOP (166×54). */
  shop: TitleRect
  /** Botão GUIDE (166×54). */
  guide: TitleRect
  /** Bola decorativa: centro + raio. */
  ball: { x: number; y: number; radius: number }
  /** Caixa aproximada do logo KEEPIE/UPPIE + subtítulo. */
  logo: TitleRect
  /** Caixa das duas linhas do perfil (CHAPTER/BEST e COINS/RANK). */
  profile: TitleRect
  /** Centro do BUILD_LABEL no topo. */
  build: { x: number; y: number }
}

const WORLD_WIDTH = TUNING.world.width
const GRID_WIDTH = 344
const GRID_LEFT = (WORLD_WIDTH - GRID_WIDTH) / 2
const SIDE_BUTTON_WIDTH = 166
const SIDE_BUTTON_HEIGHT = 54
const SIDE_BUTTON_GAP = 12

const PLAY_RECT: TitleRect = { x: GRID_LEFT, y: 452, width: GRID_WIDTH, height: 68 }
const DAILY_RECT: TitleRect = { x: GRID_LEFT, y: 538, width: GRID_WIDTH, height: 92 }
const SHOP_RECT: TitleRect = {
  x: GRID_LEFT,
  y: 964,
  width: SIDE_BUTTON_WIDTH,
  height: SIDE_BUTTON_HEIGHT,
}
const GUIDE_RECT: TitleRect = {
  x: GRID_LEFT + SIDE_BUTTON_WIDTH + SIDE_BUTTON_GAP,
  y: 964,
  width: SIDE_BUTTON_WIDTH,
  height: SIDE_BUTTON_HEIGHT,
}
const BALL = { x: WORLD_WIDTH / 2, y: 120, radius: 48 }
const LOGO_RECT: TitleRect = { x: GRID_LEFT, y: 180, width: GRID_WIDTH, height: 172 }
const PROFILE_RECT: TitleRect = { x: GRID_LEFT, y: 366, width: GRID_WIDTH, height: 54 }
const BUILD_POS = { x: WORLD_WIDTH / 2, y: 24 }
const INPUT_LOCK_MS = 320

export class TitleScene extends Phaser.Scene {
  private starting = false
  private parallax?: Parallax
  /** Bola decorativa; o padrão gira devagar enquanto o brilho fica parado. */
  private ballArt?: BallView
  /**
   * Bloqueio curto de input depois de a cena nascer ou retomar (Guide). O
   * relógio global (`game.loop.time`) garante que o lock não congele junto
   * com o Clock da cena pausada.
   */
  private inputLockUntil = 0

  constructor() {
    super('Title')
  }

  create(): void {
    const { width, height } = TUNING.world
    const save = this.registry.get('save') as SaveV1
    this.starting = false
    this.inputLockUntil = this.game.loop.time + INPUT_LOCK_MS
    setPageAtmosphere('golden')

    const g = this.add.graphics().setDepth(-2)
    g.fillGradientStyle(PALETTE.bgSoft, PALETTE.bgSoft, PALETTE.bg, PALETTE.bg, 1)
    g.fillRect(0, 0, width, height)

    this.parallax = new Parallax(this, -1)
    this.parallax.update(0, this.time.now)

    // 1) Topo: BUILD_LABEL discreto + bola girando + logo + subtítulo.
    this.add
      .text(BUILD_POS.x, BUILD_POS.y, BUILD_LABEL, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setAlpha(0.5)

    this.add.circle(BALL.x, BALL.y, 84, PALETTE.accent, 0.08)
    this.ballArt = createBallView(this, BALL.radius, save.equippedBall)
    this.ballArt.setPosition(BALL.x, BALL.y)

    this.add
      .text(width / 2, 220, 'KEEPIE', {
        fontFamily: FONT_SANS,
        fontSize: '64px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)

    this.add
      .text(width / 2, 286, 'UPPIE', {
        fontFamily: FONT_SANS,
        fontSize: '64px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)

    this.add
      .text(width / 2, 340, 'ENDLESS VERTICAL ARCADE', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(5)

    // 2) Perfil compacto (capítulo/BEST e COINS/RANK do save).
    const chapters = save.chapters ?? {}
    let bestChapter = CHAPTERS[0]
    for (const chapter of CHAPTERS) {
      const entry = chapters[String(chapter.id)]
      if (entry && (entry.bestMeters > 0 || entry.medal)) bestChapter = chapter
    }
    const chapterId = bestChapter?.id ?? 1
    const chapterName = bestChapter?.name ?? TUNING.chapters[0].name
    const chapterLabel = `CHAPTER ${chapterId} · ${chapterName} · BEST ${formatMeters(save.bestMeters)}`
    const rank = rankForXp(save.missions?.rankXp ?? 0)

    this.add
      .text(width / 2, 382, chapterLabel, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(1.2)

    this.add
      .text(width / 2, 406, `COINS ${save.totalCoins} · RANK ${rank}`, {
        fontFamily: FONT_MONO,
        fontSize: '12px',
        color: CSS_PALETTE.inkDim,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(1.5)

    // 3) PLAY: botão primário sólido (teal + contorno inkNavy, detalhe ouro).
    const play = PLAY_RECT
    const playBg = this.add.graphics()
    playBg.fillStyle(PALETTE.teal, 1)
    playBg.fillRoundedRect(play.x, play.y, play.width, play.height, 14)
    playBg.lineStyle(3, PALETTE.inkNavy, 1)
    playBg.strokeRoundedRect(play.x, play.y, play.width, play.height, 14)
    playBg.lineStyle(1.5, PALETTE.gold, 0.8)
    playBg.lineBetween(play.x + 24, play.y + 8, play.x + play.width - 24, play.y + 8)

    this.add
      .text(play.x + play.width / 2, play.y + 27, 'PLAY', {
        fontFamily: FONT_SANS,
        fontSize: '28px',
        color: CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)

    this.add
      .text(
        play.x + play.width / 2,
        play.y + 52,
        `NORMAL RUN · PIT STOP EVERY ${TUNING.checkpoint.intervalMeters}m`,
        {
          fontFamily: FONT_SANS,
          fontSize: '10px',
          color: CSS_PALETTE.cream,
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setLetterSpacing(1.1)
      .setAlpha(0.86)

    const playZone = this.add
      .zone(play.x + play.width / 2, play.y + play.height / 2, play.width, play.height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    playZone.on('pointerdown', () => this.startRun())

    // 4) DAILY CHALLENGE: card secundário com badge ×2 COINS e modificador do dia.
    const daily = dailyInfoForDate()
    const card = DAILY_RECT
    const cardLeft = card.x + 18
    const cardRight = card.x + card.width - 16
    const dailyBg = this.add.graphics()
    dailyBg.fillStyle(PALETTE.cream, 0.68)
    dailyBg.fillRoundedRect(card.x, card.y, card.width, card.height, 12)
    dailyBg.lineStyle(2, PALETTE.accent, 0.55)
    dailyBg.strokeRoundedRect(card.x, card.y, card.width, card.height, 12)

    this.add
      .text(cardLeft, card.y + 18, 'DAILY CHALLENGE', {
        fontFamily: FONT_SANS,
        fontSize: '15px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(1.2)

    const badge = { width: 76, height: 22 }
    const badgeX = cardRight - badge.width
    const badgeY = card.y + 7
    const badgeBg = this.add.graphics()
    badgeBg.fillStyle(PALETTE.gold, 0.92)
    badgeBg.fillRoundedRect(badgeX, badgeY, badge.width, badge.height, 11)
    badgeBg.lineStyle(1, PALETTE.inkNavy, 0.75)
    badgeBg.strokeRoundedRect(badgeX, badgeY, badge.width, badge.height, 11)
    this.add
      .text(badgeX + badge.width / 2, badgeY + badge.height / 2, `${DAILY_COIN_MULTIPLIER}× COINS`, {
        fontFamily: FONT_SANS,
        fontSize: '10px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(0.4)

    this.add
      .text(cardLeft, card.y + 38, daily.modifier.label, {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(1.2)

    const dailyBest = save.dailyBest
    const dailyBestLabel =
      dailyBest && dailyBest.date === daily.dateKey
        ? `BEST ${formatMeters(dailyBest.meters)}`
        : 'BEST —'
    this.add
      .text(cardRight, card.y + 38, dailyBestLabel, {
        fontFamily: FONT_MONO,
        fontSize: '11px',
        color: CSS_PALETTE.ball,
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
      .setLetterSpacing(0.8)

    this.add
      .text(cardLeft, card.y + 55, daily.modifier.description, {
        fontFamily: FONT_SANS,
        fontSize: '10px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0, 0.5)

    this.add
      .text(cardLeft, card.y + 78, 'Same track for all · No Pit-Stop · Share score', {
        fontFamily: FONT_SANS,
        fontSize: '9px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(0.3)
      .setAlpha(0.9)

    const dailyZone = this.add
      .zone(card.x + card.width / 2, card.y + card.height / 2, card.width, card.height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    dailyZone.on('pointerdown', () => this.startDailyRun())

    // 5) Rodapé utilitário: SHOP e GUIDE (166 + 12 + 166 = 344 u).
    this.addSideButton(SHOP_RECT, 'SHOP', () => this.openShop())
    this.addSideButton(GUIDE_RECT, '? GUIDE', () => this.openGuide())

    const platform = this.registry.get('platform') as PlatformService
    platform.markGameReady()

    // Volta do GUIDE (Title pausado): renova o lock para o mesmo toque não
    // iniciar uma run por engano.
    const onResume = (): void => {
      this.starting = false
      this.inputLockUntil = this.game.loop.time + INPUT_LOCK_MS
    }
    this.events.on(Phaser.Scenes.Events.RESUME, onResume)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onResume)
    })

    // Toque fora dos botões/zonas continua iniciando run normal.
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

  /** Layout em coordenadas de mundo (540×1080) para o smoke. */
  getTitleLayout(): TitleLayout {
    return {
      grid: { x: GRID_LEFT, y: 0, width: GRID_WIDTH, height: TUNING.world.height },
      play: { ...PLAY_RECT },
      daily: { ...DAILY_RECT },
      shop: { ...SHOP_RECT },
      guide: { ...GUIDE_RECT },
      ball: { ...BALL },
      logo: { ...LOGO_RECT },
      profile: { ...PROFILE_RECT },
      build: { ...BUILD_POS },
    }
  }

  private addSideButton(rect: TitleRect, label: string, onClick: () => void): void {
    const centerX = rect.x + rect.width / 2
    const centerY = rect.y + rect.height / 2
    const bg = this.add.graphics()
    const draw = (hovered: boolean): void => {
      bg.clear()
      bg.fillStyle(hovered ? PALETTE.cream : PALETTE.bgSoft, hovered ? 1 : 0.92)
      bg.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 10)
      bg.lineStyle(2, PALETTE.accent, hovered ? 1 : 0.85)
      bg.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 10)
    }
    draw(false)
    this.add
      .text(centerX, centerY, label, {
        fontFamily: FONT_SANS,
        fontSize: '16px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
    const zone = this.add
      .zone(centerX, centerY, rect.width, rect.height)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
    zone.on('pointerover', () => draw(true))
    zone.on('pointerout', () => draw(false))
    zone.on('pointerdown', onClick)
  }

  private startRun(): void {
    if (this.starting || this.game.loop.time < this.inputLockUntil) return
    this.starting = true
    void audio.unlock()
    audio.play('ui')
    // Objeto explícito: o Phaser mantém `settings.data` antigo se `data` for
    // omitido, e a run normal herdaria o payload `daily` da última run diária.
    this.scene.start('Play', {})
  }

  /** Inicia o Desafio Diário: sempre 0 m, seed e modificador determinísticos do dia. */
  private startDailyRun(): void {
    if (this.starting || this.game.loop.time < this.inputLockUntil) return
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
    if (this.starting || this.game.loop.time < this.inputLockUntil) return
    audio.play('ui')
    // `{}` explícito limpa o data antigo do Phaser: a loja sempre abre em BOOSTS.
    this.scene.start('Shop', {})
  }

  /** Abre o overlay GUIDE sobre o Title pausado; BACK/ESC volta ao Title. */
  private openGuide(): void {
    if (this.starting || this.game.loop.time < this.inputLockUntil) return
    if (this.scene.isActive('Guide')) return
    void audio.unlock()
    audio.play('ui')
    this.scene.launch('Guide', { from: 'title' })
    this.scene.pause()
  }
}
