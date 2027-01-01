import Phaser from 'phaser'
import { audio } from '../fx/audio'
import { FONT_SANS } from '../game/config'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import { DEFAULT_SAVE, type SaveStore, type SaveV1 } from '../platform/storage'

/** Medidas fixas dos botões do menu de pausa. */
const BUTTON_WIDTH = 260
const BUTTON_HEIGHT = 56
const BUTTON_RADIUS = 10
/** Centros verticais dos 4 botões (espaçamento 84) e da dica de teclado. */
const RESUME_Y = 500
const GUIDE_Y = 584
const MUTE_Y = 668
const RESTART_Y = 752
const HINT_Y = 836

/** Retângulo em coordenadas de mundo (540×1080), `x/y` no canto superior esquerdo. */
export interface PauseRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PauseLayout {
  resume: PauseRect
  guide: PauseRect
  mute: PauseRect
  restart: PauseRect
}

function buttonRect(centerY: number): PauseRect {
  return {
    x: TUNING.world.width / 2 - BUTTON_WIDTH / 2,
    y: centerY - BUTTON_HEIGHT / 2,
    width: BUTTON_WIDTH,
    height: BUTTON_HEIGHT,
  }
}

/**
 * Botão do menu de pausa: fundo em Graphics, rótulo em Text e uma Zone
 * interativa cobrindo o botão inteiro (área de toque generosa no celular).
 */
class PauseButton {
  private readonly root: Phaser.GameObjects.Container
  private readonly bg: Phaser.GameObjects.Graphics
  private readonly label: Phaser.GameObjects.Text
  private readonly border: number
  private hovered = false

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    border: number,
    onClick: () => void,
  ) {
    this.border = border
    this.root = scene.add.container(x, y)
    this.bg = scene.add.graphics()
    this.label = scene.add
      .text(0, 0, text, {
        fontFamily: FONT_SANS,
        fontSize: '18px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)

    const hit = scene.add
      .zone(0, 0, BUTTON_WIDTH, BUTTON_HEIGHT)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })

    this.root.add([this.bg, this.label, hit])

    hit.on('pointerover', () => {
      this.hovered = true
      this.draw()
    })
    hit.on('pointerout', () => {
      this.hovered = false
      this.draw()
    })
    hit.on('pointerdown', () => {
      // Feedback de escala curto, sem atrasar a ação do botão.
      scene.tweens.add({
        targets: this.root,
        scaleX: 0.97,
        scaleY: 0.97,
        duration: 60,
        yoyo: true,
        ease: 'Quad.out',
      })
      onClick()
    })

    this.draw()
  }

  setLabel(text: string): void {
    this.label.setText(text)
  }

  private draw(): void {
    const g = this.bg
    const left = -BUTTON_WIDTH / 2
    const top = -BUTTON_HEIGHT / 2
    g.clear()

    g.fillStyle(PALETTE.bgSoft, this.hovered ? 1 : 0.9)
    g.fillRoundedRect(left, top, BUTTON_WIDTH, BUTTON_HEIGHT, BUTTON_RADIUS)

    const border = this.hovered
      ? Phaser.Display.Color.IntegerToColor(this.border).brighten(28).color
      : this.border
    g.lineStyle(2, border, this.hovered ? 1 : 0.85)
    g.strokeRoundedRect(left, top, BUTTON_WIDTH, BUTTON_HEIGHT, BUTTON_RADIUS)
  }
}

/**
 * Overlay de pausa lançado sobre a Play (que fica pausada pelo SceneManager).
 * A cena é transparente fora do retângulo de fundo; o mundo da Play continua
 * visível e estático por baixo. O botão GUIDE abre o overlay Guide por cima;
 * a Pause é pausada (não fechada) e retoma intacta quando o Guide fecha — a
 * Play segue pausada e não consome timers.
 */
export class PauseScene extends Phaser.Scene {
  private muteButton?: PauseButton
  private closing = false

  constructor() {
    super('Pause')
  }

  create(): void {
    const { width, height } = TUNING.world
    this.closing = false

    // Scrim: clareia a Play pausada sem esconder o contexto da partida.
    this.add.rectangle(width / 2, height / 2, width, height, PALETTE.bg, 0.82)

    this.add
      .text(width / 2, 330, 'PAUSED', {
        fontFamily: FONT_SANS,
        fontSize: '42px',
        color: CSS_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(5)

    new PauseButton(this, width / 2, RESUME_Y, 'RESUME', PALETTE.accent, () => this.resumeGame())
    new PauseButton(this, width / 2, GUIDE_Y, 'GUIDE', PALETTE.shield, () => this.openGuide())
    this.muteButton = new PauseButton(
      this,
      width / 2,
      MUTE_Y,
      audio.isMuted() ? 'UNMUTE' : 'MUTE',
      PALETTE.aimed,
      () => this.toggleMute(),
    )
    new PauseButton(this, width / 2, RESTART_Y, 'RESTART', PALETTE.danger, () => this.restartGame())

    this.add
      .text(width / 2, HINT_Y, 'ESC / P TO RESUME', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)
      .setAlpha(0.8)

    // Teclado também fecha a pausa; útil no desktop. Enquanto o Guide está
    // aberto esta cena está pausada, então o ESC do Guide não chega aqui.
    this.input.keyboard?.on('keydown-ESC', () => this.resumeGame())
    this.input.keyboard?.on('keydown-P', () => this.resumeGame())

    // Volta do Guide: a Pause é a mesma instância; só ressincroniza o rótulo.
    const onResume = (): void => {
      this.closing = false
      this.syncMuteLabel()
    }
    this.events.on(Phaser.Scenes.Events.RESUME, onResume)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, onResume)
    })
  }

  /** Layout dos botões em coordenadas de mundo (540×1080) para o smoke. */
  getPauseLayout(): PauseLayout {
    return {
      resume: buttonRect(RESUME_Y),
      guide: buttonRect(GUIDE_Y),
      mute: buttonRect(MUTE_Y),
      restart: buttonRect(RESTART_Y),
    }
  }

  /** Fecha o overlay e devolve o controle à Play pausada. */
  private resumeGame(): void {
    if (this.closing) return
    this.closing = true
    audio.play('ui')
    this.scene.resume('Play')
    this.scene.stop()
  }

  /** Recomeça a partida: encerra o overlay e reinicia a Play do zero. */
  private restartGame(): void {
    if (this.closing) return
    this.closing = true
    audio.play('ui')
    this.scene.stop()
    const play = this.scene.get('Play')
    play.scene.restart()
  }

  /** Abre o GUIDE por cima: pausa a Pause (e a Play segue pausada). */
  private openGuide(): void {
    if (this.closing || this.scene.isActive('Guide')) return
    audio.play('ui')
    this.scene.launch('Guide', { from: 'pause' })
    this.scene.pause()
  }

  /** Alterna o mudo, persiste no save e atualiza o rótulo do botão. */
  private toggleMute(): void {
    try {
      const nextMuted = !audio.isMuted()
      // Toca antes de mutar: o próprio gesto ainda tem resposta sonora.
      audio.play('ui')
      audio.setMuted(nextMuted)

      const save = (this.registry.get('save') as SaveV1 | undefined) ?? DEFAULT_SAVE
      const next: SaveV1 = { ...save, muted: nextMuted }
      this.registry.set('save', next)

      const store = this.registry.get('saveStore') as SaveStore | undefined
      if (store) void store.save(next)

      // Ao desmutar, um clique (agora audível) confirma a mudança.
      if (!nextMuted) audio.play('ui')
    } catch {
      // Áudio e save são acessórios: a pausa nunca deve quebrar por causa deles.
    }
    this.syncMuteLabel()
  }

  private syncMuteLabel(): void {
    this.muteButton?.setLabel(audio.isMuted() ? 'UNMUTE' : 'MUTE')
  }
}
