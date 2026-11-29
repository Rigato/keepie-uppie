import Phaser from 'phaser'
import type { ChapterTheme } from '../game/chapter-themes'
import { TUNING } from '../game/tuning'
import { BACKDROP_BLEED } from './backdrop'

/**
 * Fundo das fases com as cores do capítulo atual. A geometria é exatamente a
 * de `drawBackdrop`; só a paleta muda. Grid, scrim do topo e conteúdo ficam
 * com o PlayScene (o grid usa theme.grid/gridStrong e é animado por ele).
 */
export class ThemeBackdrop {
  private readonly gfx: Phaser.GameObjects.Graphics

  constructor(scene: Phaser.Scene, depth = 0) {
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(depth)
  }

  update(theme: ChapterTheme): void {
    const { width, height, wallWidth } = TUNING.world
    const bleed = BACKDROP_BLEED
    const g = this.gfx
    g.clear()

    // O céu transborda a tela para o zoom out não revelar a cor do canvas.
    // Grid, paredes e linha de morte continuam nas coordenadas do mundo.
    g.fillStyle(theme.skyTop, 1)
    g.fillRect(-bleed, -bleed, width + bleed * 2, bleed)
    g.fillGradientStyle(theme.skyTop, theme.skyTop, theme.skyBottom, theme.skyBottom, 1)
    g.fillRect(-bleed, 0, width + bleed * 2, height)
    g.fillStyle(theme.skyBottom, 1)
    g.fillRect(-bleed, height, width + bleed * 2, bleed)

    // Entorno do campo revelado pelo zoom: laterais e faixa abaixo da linha
    // de morte (os cantos inferiores também são arquibancada).
    g.fillStyle(theme.stands, 1)
    g.fillRect(-bleed, 0, bleed, height + bleed)
    g.fillRect(width, 0, bleed, height + bleed)
    g.fillRect(-bleed, height, width + bleed * 2, bleed)

    g.fillStyle(theme.wall, 1)
    g.fillRect(0, 0, wallWidth, height)
    g.fillRect(width - wallWidth, 0, wallWidth, height)

    g.fillStyle(theme.wallAccent, 0.16)
    g.fillRect(wallWidth, 0, 2, height)
    g.fillRect(width - wallWidth - 2, 0, 2, height)

    g.lineStyle(2, theme.deathLine, 0.3)
    g.lineBetween(0, height - 1, width, height - 1)
  }

  destroy(): void {
    this.gfx.destroy()
  }
}
