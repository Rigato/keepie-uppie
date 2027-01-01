import Phaser from 'phaser'
import { dailyInfoForDate, type DailyInfo } from '../core/daily'
import { sanitizeDiscoveredCombos, type ComboId } from '../core/powerup-combos'
import { audio } from '../fx/audio'
import { DEFAULT_SAVE, type SaveV1 } from '../platform/storage'
import { preloadConsumableIcons } from '../ui/consumable-icons'
import {
  GUIDE_TABS,
  buildGuideItemRects,
  createGuideBackButton,
  createGuideBackdrop,
  createGuideTabBar,
  createGuideTabContent,
  guideBackRect,
  guideContentRect,
  guideTabRects,
  isGuideTab,
  type GuideLayoutSnapshot,
  type GuideOrigin,
  type GuideTab,
  type GuideTabBar,
} from '../ui/guide-view'
import { preloadSpriteAssets } from '../ui/sprites'

export interface GuideSceneData {
  /** Cena de baixo que fica pausada enquanto o GUIDE está aberto. */
  from?: GuideOrigin
  /** Aba inicial (default MODES). */
  tab?: GuideTab
}

/**
 * Overlay GUIDE (W9.3 / B9.3.5): 4 abas em inglês (MODES · BOOSTS · POWERUPS ·
 * COMBOS). Lançado por cima do Title ou do Pause; a cena de baixo fica pausada
 * pelo SceneManager (o Play, quando vem do Pause, continua congelado sem
 * consumir timers). Fechar em BACK/ESC retoma exatamente a cena de origem.
 */
export class GuideScene extends Phaser.Scene {
  /** Origem do overlay (`title` ou `pause`) — define para onde voltar ao fechar. */
  origin: GuideOrigin = 'title'
  /** Aba ativa no momento (`getGuideLayout().activeTab`). */
  activeTab: GuideTab = 'MODES'

  private closing = false
  private discovered: ComboId[] = []
  private daily: DailyInfo = dailyInfoForDate()
  private tabBar?: GuideTabBar
  private contents?: Record<GuideTab, Phaser.GameObjects.Container>

  constructor() {
    super('Guide')
  }

  init(data?: GuideSceneData): void {
    this.origin = data?.from === 'pause' ? 'pause' : 'title'
    this.activeTab = isGuideTab(data?.tab) ? data.tab : 'MODES'
    this.closing = false
  }

  preload(): void {
    // Idempotente: o BootScene já carregou os PNGs; garante fallback/imagens
    // mesmo se o GUIDE for aberto por outro fluxo.
    preloadConsumableIcons(this)
    preloadSpriteAssets(this)
  }

  create(): void {
    this.closing = false
    const save = (this.registry.get('save') as SaveV1 | undefined) ?? DEFAULT_SAVE
    this.discovered = sanitizeDiscoveredCombos(save.discoveredCombos)
    this.daily = dailyInfoForDate()

    createGuideBackdrop(this)
    this.tabBar = createGuideTabBar(this, this.activeTab, (tab) => this.selectTab(tab))

    const options = { discovered: this.discovered, daily: this.daily }
    this.contents = {
      MODES: createGuideTabContent(this, 'MODES', options),
      BOOSTS: createGuideTabContent(this, 'BOOSTS', options),
      POWERUPS: createGuideTabContent(this, 'POWERUPS', options),
      COMBOS: createGuideTabContent(this, 'COMBOS', options),
    }
    this.applyTab()

    createGuideBackButton(this, () => this.closeGuide())
    this.input.keyboard?.on('keydown-ESC', () => this.closeGuide())
  }

  /**
   * Troca a aba ativa sem reiniciar a cena. Pode ser chamado pelo smoke/console.
   * Valores fora de `MODES|BOOSTS|POWERUPS|COMBOS` são ignorados.
   */
  setTab(tab: GuideTab): void {
    if (!isGuideTab(tab)) return
    this.activeTab = tab
    this.applyTab()
  }

  private selectTab(tab: GuideTab): void {
    if (this.closing || tab === this.activeTab) return
    audio.play('ui')
    this.activeTab = tab
    this.applyTab()
  }

  private applyTab(): void {
    this.tabBar?.setActive(this.activeTab)
    if (!this.contents) return
    for (const tab of GUIDE_TABS) {
      this.contents[tab]?.setVisible(tab === this.activeTab)
    }
  }

  /**
   * Fecha o GUIDE e retoma a cena de origem (Title ou Pause). O Play, vindo do
   * Pause, permanece pausado por baixo — nenhum timer é consumido.
   */
  closeGuide(): void {
    if (this.closing) return
    this.closing = true
    audio.play('ui')
    const target = this.origin === 'pause' ? 'Pause' : 'Title'
    if (this.scene.isPaused(target)) this.scene.resume(target)
    this.scene.stop()
  }

  /**
   * Snapshot para smoke/verificação: abas, BACK, área de conteúdo, itens da
   * aba ativa (rects em mundo 540×1080, `x/y` = canto superior esquerdo) e os
   * textos visíveis da aba ativa.
   */
  getGuideLayout(): GuideLayoutSnapshot {
    const activeContainer = this.contents?.[this.activeTab]
    return {
      activeTab: this.activeTab,
      origin: this.origin,
      tabs: guideTabRects(),
      back: guideBackRect(),
      content: guideContentRect(),
      items: buildGuideItemRects(this.activeTab, this.discovered),
      texts: activeContainer ? collectTexts(activeContainer) : [],
      discoveredCombos: [...this.discovered],
    }
  }
}

/** Coleta os textos de um container (incluindo containers filhos). */
function collectTexts(root: Phaser.GameObjects.Container): string[] {
  const out: string[] = []
  const walk = (obj: unknown): void => {
    if (!obj || typeof obj !== 'object') return
    const record = obj as { text?: unknown; list?: unknown }
    if (typeof record.text === 'string') out.push(record.text)
    if (Array.isArray(record.list)) {
      for (const child of record.list) walk(child)
    }
  }
  walk(root)
  return out
}
