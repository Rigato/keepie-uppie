import Phaser from 'phaser'
import {
  advanceFlightZoom,
  contentAnchor,
  flightZoomTarget,
  kickZoomAmount,
  metersFromTop,
  ratchetCameraY,
  smoothCameraY,
  smoothZoom,
  type FlightZoomPhase,
} from '../core/camera'
import {
  EMPTY_BARRIER_REPEAT_STATE,
  applyBarrierAntiLoop,
  barrierBounce,
  isBarrierAntiLoop,
  nextBarrierRepeatState,
  reflectVelocity,
  wallBounce,
  type BarrierRepeatState,
} from '../core/collision'
import {
  bounceFloorRemainingMs,
  bounceFloorResetY,
  bounceFloorVelocity,
  resolveFloorOutcome,
} from '../core/bounce-floor'
import { resolveAim } from '../core/aim'
import {
  aimOffset,
  createBallSpin,
  kickSpin,
  stepBallSpin,
  type BallSpinState,
} from '../core/ball-spin'
import {
  CHAPTERS,
  betterMedal,
  chapterAt,
  chapterProgressAt,
  medalFor,
  type ChapterDef,
  type Medal,
} from '../core/chapters'
import { difficultyStageAt, fallSpeedLimitAt } from '../core/difficulty'
import { effectiveMagnetSpeed, nextMagnetState } from '../core/magnet'
import { isCoinTrailActive, nextCoinTrailSpawn } from '../core/coin-trail'
import { adrenalineStreakStep, isAdrenalineActive } from '../core/adrenaline'
import {
  clampBallToWalls,
  effectiveBallRadius,
  effectiveTouchRadius,
  effectiveVisualScale,
} from '../core/giant-ball'
import { resolveStartRun } from '../core/start-run'
import { InteractiveSpawner, interactiveRect } from '../core/interactive-spawner'
import { computeKick, isInsideBall, type KickResult } from '../core/kick'
import { rectFromBounds, type SpawnRect } from '../core/spawn-layout'
import { ObstacleSpawner, mulberry32, obstacleRect } from '../core/spawner'
import { isEmergencySave, StaminaMeter } from '../core/stamina'
import { kickBoostFor, StreakTracker, labelForCount, type StreakLabel } from '../core/streak'
import { StyleBonusTracker } from '../core/style-bonus'
import { CoinChainPitch, kickPitchForStreak } from '../core/music-scale'
import { isClutchZone } from '../core/clutch'
import { POPUP_BASE_COLORS, popColors } from '../core/pop-contrast'
import {
  emptyMissionCounters,
  evaluateMissions,
  metersGained,
  newlyCompletedMissions,
  rankProgressForXp,
  resolveMissions,
  type MissionCounters,
  type MissionEvaluation,
  type MissionResolution,
} from '../core/missions'
import { consume, equippedIds, ownedCount } from '../core/shop'
import {
  bankRunCoins,
  formatRunCoinMainLine,
  formatRunCoinSubLine,
  isPitStopEnabled,
  nextCheckpointMeters,
  runCoinsToSettle,
  summarizeRunCoins,
  type RunCoinSummary,
} from '../core/checkpoint-shop'
import {
  checkpointBannerText,
  checkpointTransitionTimeScale,
  isCheckpointTransitionComplete,
} from '../core/checkpoint-transition'
import { cheapestUnownedPrice } from '../core/cosmetics'
import {
  DAILY_COIN_MULTIPLIER,
  DOUBLE_GOALS_GAP_MULTIPLIER,
  LOW_GRAVITY_MULTIPLIER,
  MEGA_CLUTCH_MULTIPLIER,
  dailyModifierForDateKey,
  formatDailyScore,
  getModifier,
  isKnownModifierId,
  isValidDateKey,
  seedForDateKey,
  type DailyModifierId,
} from '../core/daily'
import {
  COMBO_IDS,
  addDiscoveredCombo,
  comboDurationFor,
  detectActiveCombos,
  extendComboDeadlines,
  getComboDef,
  isComboActive,
  isComboId,
  midasRocketTrail,
  pinballFountainCoins,
  primaryCombo,
  steerGuidedMissile,
  type ComboId,
  type PowerupBuffId,
} from '../core/powerup-combos'
import {
  ACTIVATABLE_IDS,
  isActivatable,
  nextMagnetEndsAt,
  type ActivatableId,
} from '../core/consumables'
import { GoalSpawner, type GoalSpawn } from '../core/goal'
import { audio } from '../fx/audio'
import { BUILD_LABEL } from '../game/build-info'
import { FONT_MONO, FONT_SANS } from '../game/config'
import { DEBUG_STATE } from '../game/debug-state'
import { FEATURES } from '../game/features'
import { gameEvents } from '../game/events'
import type { BallLike, ObstacleSpawn } from '../game/contracts'
import { CSS_PALETTE, PALETTE } from '../game/palette'
import { TUNING } from '../game/tuning'
import { createBallView, type BallView } from '../ui/ball'
import { ConsumableBar } from '../ui/consumable-bar'
import { createGoal, type GoalInstance } from '../objects/goal'
import { createObstacle, type ObstacleContact, type ObstacleInstance } from '../objects/obstacles'
import {
  createInteractive,
  type InteractiveContact,
  type InteractiveInstance,
} from '../objects/interactives'
import { formatMeters, type SaveStore, type SaveV1 } from '../platform/storage'
import { AimUi } from '../ui/aim'
import { Hud } from '../ui/hud'
import { Parallax } from '../ui/parallax'
import { PowerupHud } from '../ui/powerup-hud'
import { StaminaBar } from '../ui/stamina-bar'
import { BACKDROP_BLEED } from '../ui/backdrop'
import { isDarkScrim, themeAt, type ChapterTheme } from '../game/chapter-themes'
import { ChapterHud } from '../ui/chapter-hud'
import { ThemeBackdrop } from '../ui/theme-backdrop'
import { ClutchZoneView } from '../ui/clutch-zone'
import { DeathLineView } from '../ui/death-line'
import { setPageAtmosphere } from '../ui/page-atmosphere'
import { FeverVignette, feverAuraPulse, feverTrailTone } from '../ui/fever-fx'
import { TouchMarkView } from '../ui/touch-mark'
import { BestLine } from '../ui/best-line'
import { getTrailStyle, trailColorFor, type TrailStyle } from '../ui/trail'

type BallState = BallLike

/** Payload de navegação do Title para a run do Desafio Diário. */
export interface DailyRunPayload {
  dateKey: string
  seed?: number
  modifierId?: string
}

/** Estado normalizado da run diária (data, seed e modificador validados). */
export interface DailyRunState {
  dateKey: string
  seed: number
  modifierId: DailyModifierId
  label: string
}

function toCss(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`
}

function toCssRgba(color: number, alpha: number): string {
  const r = (color >> 16) & 0xff
  const g = (color >> 8) & 0xff
  const b = color & 0xff
  return `rgba(${r},${g},${b},${alpha})`
}

/** Estatísticas em memória da run (base para a Onda 3; não altera o Game Over). */
export interface RunStats {
  maxStreak: number
  perfects: number
  clutchKicks: number
  volleys: number
  bankShots: number
  shatters: number
  goals: number
}

function emptyRunStats(): RunStats {
  return {
    maxStreak: 0,
    perfects: 0,
    clutchKicks: 0,
    volleys: 0,
    bankShots: 0,
    shatters: 0,
    goals: 0,
  }
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

/**
 * Banner `COMBO! <NOME>` (W9.3): centro-superior abaixo do banner diário
 * (`y≈116`) e dos chips empilhados a partir de `y=118`, sem cobrir o HUD.
 */
const COMBO_BANNER = {
  y: 246,
  holdMs: 1100,
  fadeMs: 180,
  depth: 108,
} as const

/** Faixa superior do HUD (banner diário até ~127) intocada pelo míssil. */
const MISSILE_HUD_TOP = 130

/** Cor temática de destaque de cada combo (borda/brilho do banner e burst). */
function comboAccentColor(comboId: ComboId): number {
  switch (comboId) {
    case 'goldenVacuum':
      return PALETTE.coinTrail
    case 'midasRocket':
      return PALETTE.amber
    case 'bulletTime':
      return PALETTE.sweet
    case 'pinballJackpot':
      return PALETTE.bounceFloor
    case 'sniperShot':
      return PALETTE.aimed
    case 'moonGravity':
      return PALETTE.feather
    case 'guidedMissile':
      return PALETTE.coral
    case 'titanSmash':
      return PALETTE.wreckingBall
  }
}

/**
 * Reduz a fonte em passos de 1px até o texto caber em `maxWidth` (sem cortar
 * números do resumo financeiro). Nunca aumenta a fonte original.
 */
function fitDeathText(text: Phaser.GameObjects.Text, maxWidth: number): void {
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) return
  let size = Number.parseFloat(String(text.style.fontSize)) || 0
  if (!(size > 0)) return
  while (text.width > maxWidth && size > 12) {
    size -= 1
    text.setFontSize(size)
  }
}

/** Snapshot leve exibido/inspecionado no GAME OVER (smoke e verificação visual). */
export interface DeathSummary {
  title: string
  altitude: string
  delta: string
  isBest: boolean
  /** Linha principal de moedas (`+N COINS` ou `+N EARNED · -M SPENT`). */
  coins: string
  /** Sublinha (`BANK N` ou `NET ±N · BANK N`). */
  coinSubline: string
  /** Valores brutos do resumo financeiro da run. */
  coinSummary: RunCoinSummary
  missionBonus: string
  stats: { maxStreak: number; perfects: number; clutch: number }
  progress: { label: string; value: string; ratio: number }
  missions: {
    id: string
    title: string
    progress: number
    target: number
    reward: number
    completed: boolean
  }[]
  playAgainLabel: string
  shopLabel: string
  badgeVisible: boolean
  /** Run diária: botão COPY SCORE, feedback e rótulo de share. */
  daily: boolean
  copyLabel: string
  copyResult: string
}

/**
 * F1 — core loop: chute, catraca, paredes, morte e retry.
 * A física é integrada aqui (passo fixo por delta) e a regra de chute vive em core/kick.ts.
 */
export class PlayScene extends Phaser.Scene {
  private ball: BallState = { x: 0, y: 0, vx: 0, vy: 0, r: TUNING.ball.radius }
  private ballView!: Phaser.GameObjects.Container
  /** Arte da bola: container externo (glow/marcador) fica parado; só o padrão gira. */
  private ballArt!: BallView
  private ballSpin: BallSpinState = createBallSpin()
  private hud!: Hud
  private grid!: Phaser.GameObjects.Graphics
  private scrim!: Phaser.GameObjects.Graphics
  private themeBackdrop!: ThemeBackdrop
  private lastTheme: ChapterTheme | null = null
  private themeSignature = ''
  private parallax!: Parallax
  private chapterHud!: ChapterHud
  private hint?: Phaser.GameObjects.Text
  private pauseZone!: Phaser.GameObjects.Zone
  private pauseIcon!: Phaser.GameObjects.Container
  private buildLabel!: Phaser.GameObjects.Text

  private started = false
  private dead = false
  private retryReady = false
  private startY = 0
  private minY = 0
  private meters = 0
  private coins = 0
  private cameraY = 0
  /** Zoom contínuo da câmera (1 = normal; <1 = afastada no voo). */
  private zoom = 1
  /** Fase do recuo: abre no chute, fecha no ápice da bola. */
  private zoomPhase: FlightZoomPhase = 'idle'
  /** Recuo do último chute forte, aplicado enquanto a fase estiver `open`. */
  private shotWide = 0
  /** Teto de queda do estágio atual; sobe a cada `difficulty.stageMeters` de pico. */
  private fallSpeedLimit: number = TUNING.physics.maxFallSpeed
  /** Último estágio aplicado, para o aviso de ritmo disparar uma vez por degrau. */
  private difficultyStage = 0
  /** Ponto mais alto da trajetória desde o último chute: base da força do toque. */
  private arcApexY = 0
  private lastWholeMeters = -1
  private wasBest = false
  private spawner = new ObstacleSpawner()
  private obstacles: ObstacleInstance[] = []
  private interactiveSpawner = new InteractiveSpawner()
  private interactives: InteractiveInstance[] = []
  private powerupHud!: PowerupHud
  private aimUi!: AimUi
  private magnetAura!: Phaser.GameObjects.Arc
  private aimedArmed = false
  private magnetEndsAt = 0
  private magnetHudAt = 0
  /** Duração ativa do Magnet (15 s no pickup do mundo, 45 s no consumível). */
  private magnetDurationMs: number = TUNING.powerup.magnetDurationMs
  /** W9.2: timers dos 4 novos buffs (deadlines em ms do relógio da cena). */
  private coinTrailUntil = 0
  private coinTrailHudAt = 0
  private coinTrailDurationMs: number = TUNING.powerup.coinTrailDurationMs
  private coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
  private coinTrailRng: () => number = Math.random
  /** W9.3: deadline absoluto de cada combo ativo (ms do relógio da cena). */
  private comboEndsAt: Partial<Record<ComboId, number>> = {}
  /** Combos ativos no último frame (ordem determinística do catálogo). */
  private activeCombos: ComboId[] = []
  private comboBanner: Phaser.GameObjects.Container | null = null
  private comboHudAt = 0
  private comboHudCombo: ComboId | null = null
  /** GUIDED MISSILE: ponteiro pressionado teleguiando a bola. */
  private guidedMissileSteering = false
  private guidedMissilePointer = { x: 0, y: 0 }
  private guidedMissileTrailAt = 0
  /** SNIPER SHOT: voo do Aimed marcado e bônus do primeiro breakable. */
  private sniperFlightActive = false
  private sniperFlightBonusClaimed = false
  /** GOLDEN VACUUM: multiplicador ×2 das moedas nascidas do Coin Trail. */
  private goldenVacuumCoins = new WeakMap<object, number>()
  /** TITAN SMASH: último bônus por obstáculo (respeita cooldown de contato). */
  private titanBonusAt = new WeakMap<object, number>()
  /** PINBALL JACKPOT: RNG determinístico do chafariz + guarda por quique. */
  private pinballRng: () => number = Math.random
  private lastPinballBounceAt = Number.NEGATIVE_INFINITY
  private wreckingBallUntil = 0
  private wreckingBallHudAt = 0
  private wreckingBallDurationMs: number = TUNING.powerup.wreckingBallDurationMs
  private adrenalineUntil = 0
  private adrenalineHudAt = 0
  private adrenalineDurationMs: number = TUNING.powerup.adrenalineDurationMs
  private giantBallUntil = 0
  private giantBallHudAt = 0
  private giantBallDurationMs: number = TUNING.powerup.giantBallDurationMs
  /** Estado lógico do tween de escala da bola (evita reiniciar o tween a cada frame). */
  private giantBallVisualActive = false
  private coinTrailAura!: Phaser.GameObjects.Arc
  private wreckingBallAura!: Phaser.GameObjects.Arc
  private adrenalineAura!: Phaser.GameObjects.Arc
  private giantBallAura!: Phaser.GameObjects.Arc
  /** Relógio global em que o menu Pause abriu; desloca deadlines ao retomar. */
  private pauseStartedAt = 0
  private aiming = false
  private aimEndsAt = 0
  private aimTimerStarted = false
  private aimStart = { x: 0, y: 0 }
  private aimPointer = { x: 0, y: 0 }
  private streak = new StreakTracker()
  /** Estamina: cada chute normal válido custa uma fatia; a exaustão bloqueia toques. */
  private stamina = new StaminaMeter()
  private staminaBar!: StaminaBar
  /** Camada cinza da exaustão: cobre o mundo (depth ≤ 11), não o HUD (100). */
  private exhaustOverlay!: Phaser.GameObjects.Rectangle
  /** Transição da exaustão: evita empilhar tween, som e aviso por toque bloqueado. */
  private exhaustionOverlayActive = false
  private exhaustionAnnounced = false
  private feverUntil = 0
  /** Capítulo atual e estatísticas da run dentro dele (decisão B). */
  private currentChapterId = 1
  private chapterStats = { coins: 0, perfects: 0, whiffs: 0 }
  private chapterMedalsThisRun: Partial<Record<number, Medal>> = {}
  /** Estatísticas da run (Onda 2; base da Onda 3). */
  private runStats: RunStats = emptyRunStats()
  /** Bônus de estilo: VOLLEY! (contato com obstáculo) e BANK! (parede lateral). */
  private styleBonus = new StyleBonusTracker()
  /** Pitch musical das moedas em sequência (escala pentatônica). */
  private coinChain = new CoinChainPitch()
  private feverAura!: Phaser.GameObjects.Arc
  private feverAuraInner!: Phaser.GameObjects.Arc
  private feverVignette!: FeverVignette
  private clutchZone!: ClutchZoneView
  private deathLine!: DeathLineView
  private clutchInZone = false
  private touchMark!: TouchMarkView
  private bestLine!: BestLine
  /** Recorde no início da run (linha BEST e popup NEW BEST! 1× por run). */
  private bestAtRunStart = 0
  private newBestShown = false
  /** Altitude inicial do checkpoint desta run (0 em C1; chapter.start em C2/C3). */
  private startOffsetMeters = 0
  /** Run diária atual (null = run normal). */
  private daily: DailyRunState | null = null
  /** Banner discreto com o modificador diário no HUD. */
  private dailyBanner?: Phaser.GameObjects.Container
  private dailyBannerText?: Phaser.GameObjects.Text
  /** RNG determinístico do GLASS WORLD (derivado da seed diária). */
  private glassRng: (() => number) | null = null
  /** Missões: ids já anunciados e pagos ao vivo nesta run (evita pagar 2×). */
  private clearedMissionIds = new Set<string>()
  /** Total de moedas de bônus de missão creditadas nesta run. */
  private missionBonusCoins = 0
  /** Snapshot das 3 missões da run (ordem dos slots antes da rotação) p/ GAME OVER. */
  deathMissionResults: MissionEvaluation[] = []
  /** Resolução completa das missões no fim da run (rotação/XP/rank/recompensas). */
  deathMissionResolution: MissionResolution | null = null
  /** Overlay do GAME OVER enquanto está na tela (null fora da morte). */
  deathOverlay: Phaser.GameObjects.Container | null = null
  /** Dados exibidos no GAME OVER (estável para smoke/verificação). */
  deathSummary: DeathSummary | null = null
  /** Badge `!` do botão SHOP visível quando totalCoins >= preço mínimo da loja. */
  deathBadgeVisible = false
  /** Área do botão PLAY AGAIN na tela de morte, em coordenadas de tela. */
  deathPlayAgainRect = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  /** Área do botão SHOP na tela de morte, em coordenadas de tela. */
  deathShopRect = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  /** Área do botão COPY SCORE (só em run diária; zerada fora dela). */
  deathCopyRect = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  /** Feedback visual do último COPY SCORE ('COPIED!' / 'COPY FAILED'). */
  deathCopyResult = ''
  private deathCopyLabelText: Phaser.GameObjects.Text | null = null
  /** Guarda contra reentrada/cascata do pagamento de missões (addCoins → avaliação). */
  private checkingMissions = false
  /** Popups ativos recentes para empilhar sem sobrepor no mesmo chute. */
  private popupStack: {
    offsetY: number
    height: number
    at: number
    duration: number
  }[] = []
  private streakText!: Phaser.GameObjects.Text
  private streakBar!: Phaser.GameObjects.Graphics
  private feverText!: Phaser.GameObjects.Text
  /** Aviso curto quando o ritmo da queda sobe um degrau. */
  private paceText!: Phaser.GameObjects.Text
  private feverHudAt = 0
  private hitStopUntil = 0
  private trail: Phaser.GameObjects.Arc[] = []
  private trailIndex = 0
  private trailAt = 0
  /** Estilo do rastro equipado (classic/chalk/sparks/sunset/stardust). */
  private trailStyle: TrailStyle = getTrailStyle('classic')
  /** Próximo preenchimento de densidade permitido (evita spam). */
  private fillerAt = 0
  private pauseRect = new Phaser.Geom.Rectangle(0, 0, 0, 0)
  private kickRing!: Phaser.GameObjects.Container
  /** Toque que chegou um pouco antes do ápice; dispara quando a bola fica chutável. */
  private bufferedTap: { x: number; y: number; until: number; aimed: boolean } | null = null
  /** Ativáveis equipados e ainda com carga nesta run (passivos ficam fora). */
  private runItems = new Set<ActivatableId>()
  /** Barra de ativáveis na tela; só os que o jogador trouxe. */
  private consumableBar!: ConsumableBar
  /** Pit-Stop (W7 / B7.3): pausa segura, compras e retomada em modo saque. */
  pitStopOpen = false
  completedCheckpoints = 0
  bankedRunCoins = 0
  /** Moedas gastas no Pit-Stop nesta run (soma dos deltas de cada visita). */
  pitStopSpentCoins = 0
  coinDoublerActive = false
  pitStopMilestone = 0
  pitStopCheckpointIndex = 0
  /** Total bancado disponível no momento em que o Pit-Stop abriu (base do delta de gasto). */
  private pitStopBankedTotal = 0
  /** Banco total persistido no fim da run (usado no resumo do GAME OVER). */
  private finalBankCoins = 0
  private pitStopPausedAt = 0
  private pitStopInputLockUntil = 0
  /**
   * Transição suave de checkpoint (W9.1 / B9.1.1): ativa entre cruzar o marco
   * e abrir o Pit-Stop (~550 ms). Null fora da transição. Público para o smoke.
   */
  checkpointTransition: { milestone: number; startedAt: number } | null = null
  /** Banner celebratório da transição de checkpoint (destruído ao terminar). */
  private checkpointBanner: Phaser.GameObjects.Container | null = null
  /**
   * Estado do anti-loop da barreira (W9.1 / B9.1.3). Rastreia toques seguidos
   * na mesma barreira dentro de `barrierAntiLoopWindowMs` (relógio
   * `performance.now()`). Público para smoke/verificação.
   */
  barrierRepeatState: BarrierRepeatState = EMPTY_BARRIER_REPEAT_STATE
  /** Id incremental por `obstacle.root` para identificar a barreira no anti-loop. */
  private barrierKeyIds = new WeakMap<object, number>()
  private nextBarrierKeyId = 0
  /** Saque após o Pit-Stop: gravidade suave e queda segura até o 1º toque. */
  private serveMode = false
  private serveHint?: Phaser.GameObjects.Text
  /** Duração ativa do Slow Fall (5 s pickup / 15 s consumível) para o chip. */
  private slowFallDurationMs: number = TUNING.powerup.featherDurationMs
  private coinDoublerHudAt = 0
  /** Chutão: ativado, o próximo chute válido vira um chute de 3025 u/s. */
  private chutaoArmed = false
  /** Streak Saver: ativado, o próximo whiff não zera o streak. */
  private streakSaverArmed = false
  /** Rede de proteção: salva a bola uma vez ao cruzar a linha de morte. */
  private netReady = false
  /** Bounce Floor: piso elástico na borda inferior que quica a bola sem gastar a rede. */
  private bounceFloorUntil = 0
  private bounceFloorHudAt = 0
  /** Ponto Doce: janela com Perfect ampliado e bônus maior. */
  private sweetUntil = 0
  private sweetMarker!: Phaser.GameObjects.Container
  private sweetHudAt = 0
  /** Pena: queda mais lenta (mais tempo de leitura), sem mudar a força. */
  private slowFallUntil = 0
  private featherHudAt = 0
  private goalSpawner = new GoalSpawner()
  private goals: GoalInstance[] = []
  /** Conteúdo de gameplay atrás do scrim: gols (4), obstáculos (5) e itens (6). */
  private contentBack!: Phaser.GameObjects.Container
  /** Conteúdo de gameplay à frente do scrim: auras, rastro, anel e bola. */
  private contentFront!: Phaser.GameObjects.Container

  constructor() {
    super('Play')
  }

  init(data?: { daily?: DailyRunPayload }): void {
    this.daily = null
    const raw = data?.daily
    if (raw && typeof raw.dateKey === 'string' && isValidDateKey(raw.dateKey)) {
      const dateKey = raw.dateKey
      const seed =
        typeof raw.seed === 'number' && Number.isFinite(raw.seed)
          ? raw.seed >>> 0
          : seedForDateKey(dateKey)
      const modifierId = isKnownModifierId(raw.modifierId)
        ? raw.modifierId
        : dailyModifierForDateKey(dateKey).id
      const label = getModifier(modifierId)?.label ?? modifierId
      this.daily = { dateKey, seed, modifierId, label }
    }
  }

  create(): void {
    const { width } = TUNING.world
    const save = this.registry.get('save') as SaveV1
    const daily = this.daily

    // B6.3: toda run (normal ou diária) começa em C1 STREET (0 m). O
    // `save.startChapter` e as medalhas continuam persistidos, mas não
    // deslocam mais o início.
    const start = resolveStartRun(save, { daily: Boolean(daily) })
    const startChapter = start.chapter
    const startOffsetMeters = start.startOffsetMeters
    this.startOffsetMeters = startOffsetMeters
    const spawnY = TUNING.run.spawnY
    const startWorldY = spawnY + startOffsetMeters * TUNING.physics.pxPerMeter

    this.ball = { x: width / 2, y: spawnY, vx: 0, vy: 0, r: TUNING.ball.radius }
    this.started = false
    this.dead = false
    this.retryReady = false
    // O zero virtual de metros já carrega o offset do checkpoint: antes do
    // primeiro chute `meters` fica no início do capítulo e, no chute, o zero é
    // recalibrado em `markStarted` mantendo o mesmo offset.
    this.startY = startWorldY
    this.minY = spawnY
    this.arcApexY = spawnY
    this.meters = startOffsetMeters
    this.coins = 0
    this.cameraY = 0
    this.fallSpeedLimit = this.fallLimitAtForRun(startOffsetMeters)
    this.difficultyStage = difficultyStageAt(startOffsetMeters)
    this.lastWholeMeters = Math.floor(startOffsetMeters)
    // Run normal sorteia a seed; a diária usa a seed determinística da data.
    const seed = daily ? daily.seed : (Math.random() * 0xffffffff) >>> 0
    this.glassRng =
      daily && daily.modifierId === 'glass_world'
        ? mulberry32((daily.seed ^ 0x51ed270b) >>> 0)
        : null
    this.spawner.reset(seed)
    this.coinTrailRng = mulberry32((seed ^ 0x6a09e667) >>> 0)
    this.pinballRng = mulberry32((seed ^ 0x3c6ef372) >>> 0)
    this.comboEndsAt = {}
    this.activeCombos = []
    this.comboBanner = null
    this.comboHudAt = 0
    this.comboHudCombo = null
    this.guidedMissileSteering = false
    this.guidedMissilePointer = { x: 0, y: 0 }
    this.guidedMissileTrailAt = 0
    this.sniperFlightActive = false
    this.sniperFlightBonusClaimed = false
    this.goldenVacuumCoins = new WeakMap<object, number>()
    this.titanBonusAt = new WeakMap<object, number>()
    this.lastPinballBounceAt = Number.NEGATIVE_INFINITY
    this.obstacles = []
    this.interactiveSpawner.reset(seed ^ 0x9e3779b9)
    this.interactives = []
    this.goalSpawner.reset(seed ^ 0x85ebca6b)
    this.goals = []
    this.alignSpawnersToCheckpoint(startOffsetMeters)
    this.aimedArmed = false
    this.magnetEndsAt = 0
    this.magnetHudAt = 0
    this.magnetDurationMs = TUNING.powerup.magnetDurationMs
    this.coinTrailUntil = 0
    this.coinTrailHudAt = 0
    this.coinTrailDurationMs = TUNING.powerup.coinTrailDurationMs
    this.coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
    this.wreckingBallUntil = 0
    this.wreckingBallHudAt = 0
    this.wreckingBallDurationMs = TUNING.powerup.wreckingBallDurationMs
    this.adrenalineUntil = 0
    this.adrenalineHudAt = 0
    this.adrenalineDurationMs = TUNING.powerup.adrenalineDurationMs
    this.giantBallUntil = 0
    this.giantBallHudAt = 0
    this.giantBallDurationMs = TUNING.powerup.giantBallDurationMs
    this.giantBallVisualActive = false
    this.pauseStartedAt = 0
    this.aiming = false
    this.aimEndsAt = 0
    this.aimTimerStarted = false
    this.streak.reset()
    this.currentChapterId = startChapter.id
    this.chapterStats = { coins: 0, perfects: 0, whiffs: 0 }
    this.chapterMedalsThisRun = {}
    this.runStats = emptyRunStats()
    this.styleBonus.reset()
    this.coinChain.reset()
    this.clutchInZone = false
    this.bestAtRunStart = save.bestMeters
    this.newBestShown = false
    this.clearedMissionIds = new Set<string>()
    this.missionBonusCoins = 0
    this.deathMissionResults = []
    this.deathMissionResolution = null
    this.deathOverlay = null
    this.deathSummary = null
    this.deathBadgeVisible = false
    this.deathPlayAgainRect.setTo(0, 0, 0, 0)
    this.deathShopRect.setTo(0, 0, 0, 0)
    this.deathCopyRect.setTo(0, 0, 0, 0)
    this.deathCopyResult = ''
    this.deathCopyLabelText = null
    this.checkingMissions = false
    this.popupStack = []
    this.stamina.reset()
    this.exhaustionOverlayActive = false
    this.exhaustionAnnounced = false
    this.feverUntil = 0
    this.feverHudAt = 0
    this.hitStopUntil = 0
    this.trail = []
    this.trailIndex = 0
    this.trailAt = 0
    this.trailStyle = getTrailStyle(save.equippedTrail)
    this.dailyBanner = undefined
    this.dailyBannerText = undefined
    this.fillerAt = 0
    this.bufferedTap = null
    const equipped = equippedIds(save).filter(isActivatable)
    this.runItems = new Set<ActivatableId>(equipped)
    this.chutaoArmed = false
    this.streakSaverArmed = false
    // Passivos (net/coin_doubler) entram sozinhos pelo inventário, nunca pelo loadout.
    this.netReady = ownedCount(save, 'net') > 0
    this.coinDoublerActive = false
    this.coinDoublerHudAt = 0
    this.completedCheckpoints = 0
    this.bankedRunCoins = 0
    this.pitStopSpentCoins = 0
    this.pitStopBankedTotal = 0
    this.finalBankCoins = 0
    this.pitStopOpen = false
    this.pitStopMilestone = 0
    this.pitStopCheckpointIndex = 0
    this.pitStopPausedAt = 0
    this.pitStopInputLockUntil = 0
    this.checkpointTransition = null
    this.checkpointBanner = null
    this.barrierRepeatState = EMPTY_BARRIER_REPEAT_STATE
    this.barrierKeyIds = new WeakMap<object, number>()
    this.nextBarrierKeyId = 0
    this.serveMode = false
    this.slowFallDurationMs = TUNING.powerup.featherDurationMs
    this.bounceFloorUntil = 0
    this.bounceFloorHudAt = 0
    this.sweetUntil = 0
    this.sweetHudAt = 0
    this.slowFallUntil = 0
    this.featherHudAt = 0
    this.ballSpin = createBallSpin()
    DEBUG_STATE.powerup = '—'
    DEBUG_STATE.coinTrailRemaining = 0
    DEBUG_STATE.wreckingBallRemaining = 0
    DEBUG_STATE.adrenalineRemaining = 0
    DEBUG_STATE.giantBallRemaining = 0
    DEBUG_STATE.ballRadius = TUNING.ball.radius
    DEBUG_STATE.ballScale = 1
    DEBUG_STATE.combo = '—'
    DEBUG_STATE.comboRemaining = 0
    DEBUG_STATE.guidedMissile = false
    DEBUG_STATE.dailyCoinMultiplier = daily ? DAILY_COIN_MULTIPLIER : 1

    this.cameras.main.setScroll(0, 0)
    // Retry/create sempre recomeçam em zoom 1, sem resíduo de chute anterior.
    this.zoom = 1
    this.zoomPhase = 'idle'
    this.shotWide = 0

    this.themeBackdrop = new ThemeBackdrop(this, 0)
    this.lastTheme = themeAt(startOffsetMeters)
    this.themeSignature = ''
    this.themeBackdrop.update(this.lastTheme)
    this.grid = this.add.graphics().setDepth(1)
    this.parallax = new Parallax(this)
    this.parallax.update(0, this.time.now, this.lastTheme)

    // Só o conteúdo de gameplay escala; a câmera fica em 1 para sempre, então
    // campo, paredes, grid, parallax e HUD não saem do lugar nem revelam a
    // arquibancada. `contentBack` fica atrás do scrim (8) e `contentFront`,
    // à frente — a ordem relativa de depths de antes é preservada dentro deles.
    this.contentBack = this.add.container(0, 0).setDepth(6.9)
    this.contentFront = this.add.container(0, 0).setDepth(9)

    // Linha física do recorde BEST (mundo, atrás dos obstáculos no contentBack).
    // Só aparece se o recorde estiver acima do início do checkpoint; um recorde
    // abaixo/igual ao ponto de partida (save inconsistente) não vira linha nem
    // dispara NEW BEST! grátis no primeiro frame.
    this.bestLine = new BestLine(this, this.contentBack)
    if (this.bestAtRunStart > startOffsetMeters) {
      this.bestLine.setBest(this.bestAtRunStart, TUNING.physics.pxPerMeter, this.startY)
      this.bestLine.setVisible(true)
    } else {
      this.bestLine.setVisible(false)
    }

    // Faixa CLUTCH! (9.5), vinheta de Fever (9.6) e linha de morte (9.4):
    // screen-space, sem scroll; a linha/glow fica abaixo da barra de itens (102).
    this.clutchZone = new ClutchZoneView(this)
    this.deathLine = new DeathLineView(this)
    this.deathLine.update(this.screenYRatio(), this.ball.vy, this.time.now)
    this.feverVignette = new FeverVignette(this)

    // Scrim do topo: obstáculos somem atrás do HUD em vez de competir com ele.
    // Fica abaixo da bola e do rastro para o ápice em `camera.maxTop` não
    // escurecer o que o jogador precisa ver (o HUD continua acima, no depth 100).
    // A cor acompanha o tema do capítulo (clara em C1–C3, escura em C4–C6).
    this.scrim = this.add.graphics().setScrollFactor(0).setDepth(8)
    this.drawScrim(this.lastTheme)

    // Bola de futebol: textura gerada (icosaedro truncado) + halo dourado que
    // mantém a leitura da bola contra o céu claro.
    this.ballView = this.add.container(this.ball.x, this.ball.y).setDepth(10)
    const glow = this.add.circle(0, 0, TUNING.ball.radius + 18, PALETTE.ball, 0.09)
    this.sweetMarker = this.add
      .container(0, 0, [
        this.add.circle(0, 0, 12).setStrokeStyle(2, PALETTE.sweet, 0.9),
        this.add.circle(0, 0, 5, PALETTE.sweet, 1),
      ])
      .setVisible(false)
    this.ballArt = createBallView(this, TUNING.ball.radius, save.equippedBall)
    this.ballView.add([glow, this.ballArt, this.sweetMarker])
    this.contentFront.add(this.ballView)

    // Área de chute: anel de pontos opcional (tuning com `?ring=1`).
    const kickDots: Phaser.GameObjects.Arc[] = []
    if (FEATURES.kickRing) {
      for (let i = 0; i < 10; i += 1) {
        const angle = (i / 10) * Math.PI * 2
        kickDots.push(
          this.add.circle(
            Math.cos(angle) * TUNING.kick.ringRadius,
            Math.sin(angle) * TUNING.kick.ringRadius,
            3,
            PALETTE.accent,
            0.6,
          ),
        )
      }
    }
    this.kickRing = this.add.container(0, 0, kickDots).setDepth(9).setVisible(false)
    this.contentFront.add(this.kickRing)

    this.hud = new Hud(this, save.bestMeters)
    this.hud.setMeters(Math.floor(startOffsetMeters))
    this.hud.setCoins(0)

    this.chapterHud = new ChapterHud(this)
    this.chapterHud.setChapter(startChapter, chapterProgressAt(startOffsetMeters))

    // Estamina no topo direito; o cinza fica acima do mundo e abaixo do HUD.
    this.staminaBar = new StaminaBar(this)
    this.exhaustOverlay = this.add
      .rectangle(
        TUNING.world.width / 2,
        TUNING.world.height / 2,
        TUNING.world.width + BACKDROP_BLEED * 2,
        TUNING.world.height + BACKDROP_BLEED * 2,
        PALETTE.exhaust,
        1,
      )
      .setAlpha(0)
      .setScrollFactor(0)
      .setDepth(90)
      .setVisible(false)

    this.powerupHud = new PowerupHud(this)
    this.aimUi = new AimUi(this)
    this.consumableBar = new ConsumableBar(
      this,
      ACTIVATABLE_IDS.filter((id) => this.runItems.has(id)),
      (id) => this.activateConsumable(id),
    )

    // Coin Doubler passivo: consome 1 unidade no início da run e vale até o
    // próximo marco de 1000 m.
    if (ownedCount(save, 'coin_doubler') > 0 && this.consumePassive('coin_doubler')) {
      this.coinDoublerActive = true
    }
    this.refreshCoinDoublerChip(true)

    this.magnetAura = this.add
      .circle(0, 0, TUNING.powerup.magnetRadius, PALETTE.magnet, 0.09)
      .setStrokeStyle(3, PALETTE.magnet, 0.5)
      .setDepth(9)
      .setVisible(false)
    this.contentFront.add(this.magnetAura)

    // W9.2: auras dos 4 novos buffs, presas à bola (depth 9, atrás da bola 10).
    this.coinTrailAura = this.add
      .circle(0, 0, TUNING.ball.radius + 24, PALETTE.coinTrail, 0.1)
      .setStrokeStyle(2, PALETTE.coinTrail, 0.55)
      .setDepth(9)
      .setVisible(false)
    this.contentFront.add(this.coinTrailAura)
    this.wreckingBallAura = this.add
      .circle(0, 0, TUNING.ball.radius + 16, PALETTE.wreckingBall, 0.16)
      .setStrokeStyle(3, PALETTE.amber, 0.65)
      .setDepth(9)
      .setVisible(false)
    this.contentFront.add(this.wreckingBallAura)
    this.adrenalineAura = this.add
      .circle(0, 0, TUNING.ball.radius + 12, PALETTE.adrenaline, 0.1)
      .setStrokeStyle(2, PALETTE.adrenaline, 0.75)
      .setDepth(9)
      .setVisible(false)
    this.contentFront.add(this.adrenalineAura)
    this.giantBallAura = this.add
      .circle(
        0,
        0,
        TUNING.ball.radius * TUNING.powerup.giantBallScale + 10,
        PALETTE.giantBall,
        0.08,
      )
      .setStrokeStyle(2, PALETTE.giantBall, 0.5)
      .setDepth(9)
      .setVisible(false)
    this.contentFront.add(this.giantBallAura)

    this.feverAura = this.add
      .circle(0, 0, TUNING.streak.feverAuraRadius, PALETTE.amber, 1)
      .setStrokeStyle(2.5, PALETTE.coral, 1)
      .setDepth(8)
      .setAlpha(0)
      .setVisible(false)
    this.contentFront.add(this.feverAura)

    // Aura interna quente: o pulso duplo vem de feverAuraPulse(now) no updateFever.
    this.feverAuraInner = this.add
      .circle(0, 0, TUNING.streak.feverAuraRadius * 0.62, PALETTE.gold, 1)
      .setStrokeStyle(1.5, PALETTE.cream, 1)
      .setDepth(8.5)
      .setAlpha(0)
      .setVisible(false)
    this.contentFront.add(this.feverAuraInner)

    this.streakText = this.add
      .text(width / 2, 64, '', {
        fontFamily: FONT_MONO,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100)

    // Barra de progresso do streak: 10 pips, com marcos em 3/6/10.
    this.streakBar = this.add.graphics().setScrollFactor(0).setDepth(100)

    this.feverText = this.add
      .text(width / 2, 92, '', {
        fontFamily: FONT_MONO,
        fontSize: '12px',
        color: CSS_PALETTE.fever,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false)

    // Aviso de ritmo: fica abaixo do streak/febre, longe da bola.
    this.paceText = this.add
      .text(width / 2, 112, '', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)
      .setScrollFactor(0)
      .setDepth(100)
      .setAlpha(0)

    // Banner discreto do modificador na run diária (canto superior esquerdo,
    // abaixo do BEST, longe do pause e do HUD central).
    if (daily) {
      const margin = TUNING.ui.hudMargin
      const banner = this.add
        .container(margin, TUNING.daily.bannerY)
        .setScrollFactor(0)
        .setDepth(100)
      const text = this.add
        .text(8, 0, `DAILY · ${daily.label}`, {
          fontFamily: FONT_SANS,
          fontSize: '11px',
          color: CSS_PALETTE.accent,
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5)
        .setLetterSpacing(1.6)
      // W9.3 / B9.3.3: selo `2× COINS` legível ao lado do modificador.
      const badgeGap = 8
      const badgePadX = 6
      const badgeText = this.add
        .text(0, 0, '2× COINS', {
          fontFamily: FONT_SANS,
          fontSize: '10px',
          color: CSS_PALETTE.inkNavy,
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5)
        .setLetterSpacing(0.8)
      const badgeX = 8 + text.width + badgeGap
      const badgeWidth = badgeText.width + badgePadX * 2
      badgeText.setPosition(badgeX + badgePadX, 0)
      const badgePlate = this.add.graphics()
      badgePlate.fillStyle(PALETTE.gold, 0.96)
      badgePlate.fillRoundedRect(badgeX, -8, badgeWidth, 16, 5)
      const plateWidth = badgeX + badgeWidth + 8
      const plate = this.add.graphics()
      plate.fillStyle(PALETTE.bgSoft, 0.72)
      plate.fillRoundedRect(0, -11, plateWidth, 22, 7)
      plate.lineStyle(1, PALETTE.accent, 0.35)
      plate.strokeRoundedRect(0, -11, plateWidth, 22, 7)
      banner.add([plate, text, badgePlate, badgeText])
      banner.setAlpha(0)
      this.dailyBanner = banner
      this.dailyBannerText = text
      this.tweens.add({
        targets: banner,
        alpha: TUNING.daily.bannerAlpha,
        duration: TUNING.daily.bannerFadeMs,
        ease: 'Quad.out',
      })
    }

    // Rastro curto: leitura de velocidade sem custo por frame.
    for (let i = 0; i < TUNING.trail.ghostCount; i += 1) {
      const ghost = this.add
        .circle(
          0,
          0,
          TUNING.ball.radius * TUNING.trail.ghostRadiusFactor,
          PALETTE.ballPatch,
          0,
        )
        .setDepth(9)
      this.contentFront.add(ghost)
      this.trail.push(ghost)
    }
    // Marca de "onde bati" na bola (acima da bola 10; dentro do zoom).
    this.touchMark = new TouchMarkView(this, this.contentFront)
    // A ordem interna segue os depths de antes: febre (8) atrás do rastro/anel/
    // magnet (9), bola (10) e marca de toque (12) na frente.
    this.contentFront.sort('depth')

    // Pausa: alvo fixo no canto superior direito, abaixo das moedas.
    this.pauseRect.setTo(width - 70, 72, 64, 64)
    this.pauseZone = this.add
      .zone(width - 38, 104, 64, 64)
      .setScrollFactor(0)
      .setDepth(101)
      .setInteractive({ useHandCursor: true })
    this.pauseIcon = this.add.container(width - 38, 104).setScrollFactor(0).setDepth(101)
    this.pauseIcon.add([
      this.add.circle(0, 0, 18, PALETTE.bg, 0.45).setStrokeStyle(1, PALETTE.inkDim, 0.45),
      this.add.rectangle(-5, 0, 4, 14, PALETTE.ink).setAlpha(0.85),
      this.add.rectangle(5, 0, 4, 14, PALETTE.ink).setAlpha(0.85),
    ])
    this.pauseZone.on('pointerup', () => this.openPause())

    const onVisibility = (): void => {
      if (
        document.hidden &&
        this.scene.isActive() &&
        !this.dead &&
        !this.aiming &&
        !this.pitStopOpen &&
        !this.checkpointTransition
      ) {
        this.openPause()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    // Pausa pelo menu congela a cena, mas o Clock salta pelo tempo pausado
    // ao retomar; desloca os deadlines para o timer não consumir a pausa.
    const onResume = (): void => {
      if (this.pauseStartedAt <= 0) return
      const pausedDelta = Math.max(0, this.game.loop.time - this.pauseStartedAt)
      this.pauseStartedAt = 0
      this.shiftDeadlines(pausedDelta)
    }
    this.events.on(Phaser.Scenes.Events.RESUME, onResume)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', onVisibility)
      this.events.off(Phaser.Scenes.Events.RESUME, onResume)
    })

    this.hint = this.add
      .text(width / 2, 560, 'TAP THE BALL', {
        fontFamily: FONT_SANS,
        fontSize: '14px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)
      .setScrollFactor(0)
      .setDepth(20)

    this.serveHint = this.add
      .text(width / 2, 196, 'TAP TO RESUME', {
        fontFamily: FONT_SANS,
        fontSize: '14px',
        color: CSS_PALETTE.inkDim,
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)
      .setScrollFactor(0)
      .setDepth(20)
      .setVisible(false)

    // Rodapé: o topo agora é do HUD de capítulo/streak.
    this.buildLabel = this.add
      .text(width / 2, TUNING.world.height - 16, BUILD_LABEL, {
        fontFamily: FONT_SANS,
        fontSize: '11px',
        color: CSS_PALETTE.inkDim,
        backgroundColor: 'rgba(245,248,252,0.72)',
      })
      .setOrigin(0.5)
      .setPadding(4, 1, 4, 1)
      .setAlpha(0.7)
      .setScrollFactor(0)
      .setDepth(100)

    this.syncTheme()

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.handlePointerDown(pointer.worldX, pointer.worldY)
    })
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.guidedMissileActive()) {
        if (pointer.isDown) {
          const screenX = pointer.worldX
          const screenY = pointer.worldY - this.cameraY
          if (this.isMissilePointerAllowed(screenX, screenY)) {
            this.guidedMissileSteering = true
            this.guidedMissilePointer.x = pointer.worldX
            this.guidedMissilePointer.y = pointer.worldY
          }
        }
        return
      }
      if (!this.aiming) return
      this.aimPointer.x = pointer.worldX
      this.aimPointer.y = pointer.worldY

      // Dois estágios: o primeiro toque só arma; o timer de 3 s começa no
      // primeiro arrasto de verdade, nunca no release.
      if (!this.aimTimerStarted) {
        const dx = pointer.worldX - this.aimStart.x
        const dy = pointer.worldY - this.aimStart.y
        if (Math.hypot(dx, dy) >= 6) {
          this.aimTimerStarted = true
          this.aimEndsAt = this.time.now + TUNING.powerup.aimWindowMs
        }
      }
    })
    this.input.on('pointerup', () => {
      // Soltar não dispara o Aimed; no GUIDED MISSILE apenas encerra o steering.
      this.guidedMissileSteering = false
    })
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (this.guidedMissileActive()) return
      if (this.aiming) this.fireAim(false)
      else if (this.aimedArmed) this.beginAim(this.ball.x, this.ball.y - 180)
      else this.handleTap(this.ball.x, this.ball.y)
    })
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.dead && this.retryReady) this.retry()
    })

    // Create/retry começam com o conteúdo em escala 1 e posição 0.
    this.applyContentZoom()
    gameEvents.emit('runStart', {})
  }

  update(_time: number, deltaMs: number): void {
    if (this.dead || this.pitStopOpen) return

    const slow = (this.registry.get('timeScale') as number | undefined) ?? 1
    const dt = (Math.min(deltaMs, 50) / 1000) * slow

    // W9.2: raio efetivo do Giant Ball e clamp lateral valem já antes da física
    // (inclusive em Aimed/hitstop/transição).
    this.syncBallRadius(this.time.now)

    // W9.1 / B9.1.1: transição de checkpoint desacelera a cena e abre o
    // Pit-Stop ao final; enquanto ativa não há input de chute, dano ou spawn.
    if (this.checkpointTransition) {
      this.updateCheckpointTransition(dt)
      return
    }

    // A barra recarrega também durante Aimed/hitstop: a exaustão é curta e o
    // jogador precisa ver a recarga ao mirar, sem depender da física da bola.
    // W9.2: Adrenaline re-sincronizado por frame (reset/Pit-Stop limpa o flag).
    this.stamina.setAdrenalineActive(this.adrenalineActive())
    this.stamina.update(dt)
    this.updateStaminaUi()

    // W9.3: detecta pares ativos, ativa/expira combos e estende os timers
    // participantes antes da física (ex.: MOON GRAVITY vale já neste frame).
    this.updateCombos(this.time.now)

    if (this.aiming) {
      this.updateAim()
      this.updateClutchZone()
      this.syncView()
      return
    }

    if (this.time.now < this.hitStopUntil) {
      this.updateClutchZone()
      this.syncView()
      return
    }

    this.stepPhysics(dt)
    // `die()` roda dentro de stepPhysics: não deixa o resto do frame reexibir
    // HUD/barra/anel de chute por cima do instante real da morte.
    if (this.dead) return
    this.resolveBufferedTap()
    this.updateCamera(dt)
    this.updateAltitude()
    if (this.checkCheckpoint()) {
      this.syncView()
      return
    }
    const theme = this.lastTheme ?? themeAt(this.meters)
    this.parallax.update(this.cameraY, this.time.now, theme)
    this.updateObstacles(dt)
    this.updateInteractives(dt)
    this.updateGoals(dt)
    this.updateDensityFloor()
    this.updateMagnet(dt)
    this.updateTimedPowerups()
    this.updateCoinTrail(this.time.now)
    this.updateMissileTrail(this.time.now)
    this.updateFever()
    this.updateClutchZone()
    this.updateKickRing()
    this.updateTrail()
    this.updateBallSpin(dt)
    this.drawGrid(theme)
    this.syncView()
  }

  /**
   * W9.1 / B9.1.1: frame da transição de checkpoint. O relógio da cena
   * (`this.time.now`) comanda os ~550 ms mesmo com `deltaMs` limitado a 50 ms;
   * a física desacelera em `checkpointTransitionTimeScale` (1 → 0.18) e o mundo
   * é animado sem spawn, contatos, coleta, gol ou morte.
   */
  private updateCheckpointTransition(dt: number): void {
    const transition = this.checkpointTransition
    if (!transition) return
    const elapsed = Math.max(0, this.time.now - transition.startedAt)
    const factor = checkpointTransitionTimeScale(
      elapsed,
      TUNING.checkpoint.transitionMs,
      TUNING.checkpoint.transitionMinTimeScale,
    )
    const dtScaled = dt * factor

    this.stepPhysics(dtScaled)
    if (this.dead) return
    this.updateCamera(dtScaled)
    this.updateAltitude()
    const theme = this.lastTheme ?? themeAt(this.meters)
    this.parallax.update(this.cameraY, this.time.now, theme)
    this.animateTransitionWorld(dtScaled)
    this.updateBallSpin(dtScaled)
    this.drawGrid(theme)
    this.syncView()

    if (isCheckpointTransitionComplete(elapsed, TUNING.checkpoint.transitionMs)) {
      this.finishCheckpointTransition()
    }
  }

  /**
   * Mantém obstáculos/interativos/gols apenas animados (sem contato, força,
   * coleta ou spawn) durante a transição — o mundo continua vivo e suave até o
   * Pit-Stop, sem risco de dano/score fora do lugar.
   */
  private animateTransitionWorld(dt: number): void {
    const time = this.time.now
    for (const obstacle of this.obstacles) obstacle.update(dt, time)
    for (const item of this.interactives) item.update(dt, time)
    for (const goal of this.goals) goal.update(dt, time)
  }

  /** Conclui a transição: limpa banner/estado e abre o Pit-Stop (banking/pause). */
  private finishCheckpointTransition(): void {
    const transition = this.checkpointTransition
    if (!transition) return
    this.clearCheckpointTransition()
    this.openPitStop(transition.milestone)
  }

  /** Some com o banner e zera o estado da transição (idempotente). */
  private clearCheckpointTransition(): void {
    this.clearCheckpointBanner()
    this.checkpointTransition = null
  }

  private clearCheckpointBanner(): void {
    const banner = this.checkpointBanner
    if (!banner) return
    this.tweens.killTweensOf(banner)
    banner.destroy()
    this.checkpointBanner = null
  }

  /** Fração vertical da bola na tela (0 = topo, 1 = base), base do CLUTCH!/safeguard. */
  private screenYRatio(): number {
    return (this.ball.y - this.cameraY) / TUNING.world.height
  }

  private stepPhysics(dt: number): void {
    const b = this.ball
    const now = this.time.now
    // Raio efetivo (Giant Ball) e largura real da parede (sem hardcode).
    const r = this.syncBallRadius(now)
    const wall = TUNING.world.wallWidth

    const slowFall = this.slowFallUntil > now ? TUNING.powerup.featherFallScale : 1
    // MOON GRAVITY (W9.3): 0.72× na gravidade e no teto de queda já no ar;
    // o slow fall do feather continua sendo um fator próprio (multiplicativo).
    const moonGravity = this.comboActive('moonGravity', now)
      ? TUNING.combo.moonGravityScale
      : 1
    // Saque: run nova e retomada pós-Pit-Stop usam gravidade suave. A retomada
    // também limita a velocidade de queda para dar tempo de sobra ao 1º toque.
    const serveCap = this.serveMode ? TUNING.run.serveGravityScale : 1
    b.vy = Math.min(
      b.vy + this.trajectoryGravity(now) * dt,
      this.fallSpeedLimit * slowFall * serveCap * moonGravity,
    )

    // GUIDED MISSILE (W9.3): steering suave em direção ao ponteiro pressionado,
    // aplicado por frame antes da integração e limitado pelas paredes (raio efetivo).
    if (this.guidedMissileActive(now) && this.guidedMissileSteering) {
      const steered = steerGuidedMissile({
        x: b.x,
        y: b.y,
        vx: b.vx,
        vy: b.vy,
        pointerX: this.guidedMissilePointer.x,
        pointerY: this.guidedMissilePointer.y,
        dt,
        radius: r,
      })
      b.vx = steered.vx
      b.vy = steered.vy
    }

    b.x += b.vx * dt
    b.y += b.vy * dt
    if (b.y < this.arcApexY) this.arcApexY = b.y

    if (b.x - r < wall) {
      b.x = clampBallToWalls(b.x, TUNING.world.width, wall, r)
      b.vx = wallBounce(b.vx, 'left', TUNING.physics.wallRestitution)
      this.styleBonus.noteWallBounce(this.time.now)
      audio.play('wall', { pitch: 0.9 })
    } else if (b.x + r > TUNING.world.width - wall) {
      b.x = clampBallToWalls(b.x, TUNING.world.width, wall, r)
      b.vx = wallBounce(b.vx, 'right', TUNING.physics.wallRestitution)
      this.styleBonus.noteWallBounce(this.time.now)
      audio.play('wall', { pitch: 1.1 })
    }

    // Saque seguro: durante o modo saque a bola quica suavemente no piso da
    // zona segura em vez de cair até a linha de morte enquanto o jogador decide.
    if (this.serveMode && b.vy > 0) {
      const serveFloor = this.cameraY + TUNING.world.height * 0.62
      if (b.y >= serveFloor) {
        b.y = serveFloor
        b.vy = -TUNING.kick.minSpeed
        this.arcApexY = b.y
      }
    }

    // Borda inferior: BOUNCE FLOOR > SAFETY NET > morte. O quique no piso
    // elástico tem prioridade e mantém o buff ativo (não gasta a rede); sem
    // ele, o fluxo normal de rede/morte continua em `die()`.
    const bottom = this.cameraY + TUNING.world.height
    const outcome = resolveFloorOutcome({
      bounceFloorActive: this.bounceFloorUntil > this.time.now,
      netReady: this.netReady,
      started: this.started,
      bottomTouch: b.y + r >= bottom,
      pastDeathLine: b.y - r > bottom,
    })
    if (outcome === 'bounceFloor') {
      b.y = bounceFloorResetY(bottom, r)
      // MOON GRAVITY: o quique sobe de 1850 para 2300 u/s.
      const moonBounce = this.comboActive('moonGravity', now)
      b.vy = bounceFloorVelocity(
        moonBounce
          ? TUNING.combo.moonGravityBounceSpeed
          : TUNING.powerup.bounceFloorLaunchSpeed,
      )
      this.arcApexY = b.y
      this.bufferedTap = null
      audio.play('spring')
      this.popLabel('BOUNCE!', CSS_PALETTE.bounceFloor, true, 92)
      this.powerupHud.flashBounceFloor(now)
      // PINBALL JACKPOT: fisga todas as moedas visíveis e solta o chafariz.
      if (this.comboActive('pinballJackpot', now)) {
        this.triggerPinballJackpot(bottom, now)
      }
    } else if (outcome === 'safetyNet' || outcome === 'death') {
      this.die()
    }
  }

  /**
   * Aceleração gravitacional efetiva (u/s²) do frame: base + LOW GRAVITY +
   * saque + Feather (slow fall) + MOON GRAVITY. Fonte única para a física e
   * para prever a trajetória do MIDAS ROCKET.
   */
  private trajectoryGravity(now: number): number {
    const slowFall = this.slowFallUntil > now ? TUNING.powerup.featherFallScale : 1
    const dailyGravity =
      this.daily?.modifierId === 'low_gravity' ? LOW_GRAVITY_MULTIPLIER : 1
    const serving = !this.started || this.serveMode
    const serveGravity = serving ? TUNING.run.serveGravityScale : 1
    const moonGravity = this.comboActive('moonGravity', now)
      ? TUNING.combo.moonGravityScale
      : 1
    return (
      TUNING.physics.gravity * dailyGravity * serveGravity * slowFall * moonGravity
    )
  }

  private updateCamera(dt: number): void {
    const height = TUNING.world.height
    if (!this.started) {
      this.zoom = 1
      this.applyContentZoom()
      return
    }

    const targetScroll = ratchetCameraY(this.cameraY, this.ball.y, height)
    this.cameraY = smoothCameraY(this.cameraY, targetScroll, dt, TUNING.camera.followSpeed)

    // Atrás da bola por um instante, mas nunca deixa a bola sair pelo topo.
    const maxTop = this.ball.y - height * TUNING.camera.maxTop
    this.cameraY = Math.min(this.cameraY, maxTop)

    this.cameras.main.setScroll(0, this.cameraY)

    // Zoom de transmissão: o chute abre rápido e proporcional à força; no ápice
    // (vy >= 0) a fase passa a `closing` e o recuo volta a 1 sem esperar a bola
    // descer. O alvo sempre parte do zoom atual — um chute novo nunca pisca.
    this.zoomPhase = advanceFlightZoom(this.zoomPhase, this.ball.vy)
    const zoomTarget = flightZoomTarget(this.zoomPhase, this.shotWide)
    const speed =
      zoomTarget < this.zoom ? TUNING.camera.zoomOpenSpeed : TUNING.camera.zoomCloseSpeed
    this.zoom = smoothZoom(this.zoom, zoomTarget, dt, speed)
    this.applyContentZoom()
  }

  /** Recuo do próximo voo, proporcional à força do chute. */
  private noteKick(power: number): void {
    this.shotWide = kickZoomAmount(power)
    // Chute fraco não mexe na câmera; qualquer recuo redefine a fase de abertura,
    // inclusive no meio de um fechamento (sem reset do zoom atual).
    if (this.shotWide > 0) this.zoomPhase = 'open'
  }

  /**
   * Encolhe só o conteúdo de gameplay em torno do centro da tela. A câmera
   * nunca muda de zoom: o campo inteiro fica parado e obstáculos, moedas e a
   * bola se abrem radialmente, simetricamente — nenhum desliza de lado junto
   * com a bola (que era o artefato do recorte anterior).
   */
  private applyContentZoom(): void {
    const s = this.zoom
    const anchor = contentAnchor(this.cameraY, s)
    this.contentBack.setScale(s).setPosition(anchor.x, anchor.y)
    this.contentFront.setScale(s).setPosition(anchor.x, anchor.y)
    this.updateBestLineFade()
  }

  /**
   * B3.0: calcula a posição REAL de tela do centro da placa `BEST` considerando
   * o container de conteúdo (escala do zoom + âncora `contentAnchor`) e o
   * scroll da câmera; repassa ao BestLine para esmaecer sob o scrim superior.
   */
  private updateBestLineFade(): void {
    if (!this.bestLine) return
    const anchor = contentAnchor(this.cameraY, this.zoom)
    const screenY = anchor.y + this.bestLine.getTagCenterY() * this.zoom - this.cameraY
    this.bestLine.updateScreenFade(screenY)
  }

  /**
   * Checkpoint (B3.3): os spawners têm marcos absolutos de altitude (ex.: 28 m
   * no primeiro obstáculo). Ao começar em C2/C3, descarta os lotes já vencidos
   * com `occupied` vazio (sempre há espaço livre) para o próximo obstáculo/
   * interativo nascer alguns metros à frente, sem despejar uma fila nos
   * primeiros frames. O `GoalSpawner` já é relativo ao marco atual e não
   * acumula lotes; fica como está.
   */
  private alignSpawnersToCheckpoint(meters: number): void {
    if (!Number.isFinite(meters) || meters <= 0) return
    const centerX = TUNING.world.width / 2
    const occupied: SpawnRect[] = []
    let guard = 0
    while (
      guard < 128 &&
      this.spawner.update({ cameraTop: 0, meters, ballX: centerX }, occupied).length > 0
    ) {
      guard += 1
    }
    guard = 0
    while (
      guard < 128 &&
      this.interactiveSpawner.update({ cameraTop: 0, meters }, occupied).length > 0
    ) {
      guard += 1
    }
  }

  private drawScrim(theme: ChapterTheme): void {
    const { width } = TUNING.world
    const g = this.scrim
    const color = theme.scrimColor
    g.clear()
    // Faixa sólida acima de y=0: cobre o transbordo do fundo com a mesma cor
    // do início do gradiente, sem deixar costura no topo.
    g.fillStyle(color, 0.9)
    g.fillRect(-BACKDROP_BLEED, -BACKDROP_BLEED, width + BACKDROP_BLEED * 2, BACKDROP_BLEED)
    g.fillGradientStyle(color, color, color, color, 0.9, 0.9, 0, 0)
    // Só a largura transborda, cobrindo as bordas; a altura e o fade ficam
    // dentro do campo, exatamente como antes.
    g.fillRect(-BACKDROP_BLEED, 0, width + BACKDROP_BLEED * 2, 170)
  }

  private currentTheme(): ChapterTheme {
    return this.lastTheme ?? themeAt(this.meters)
  }

  /** Detecta mudança real de cores do tema (inclusive durante blends de 60 m). */
  private syncTheme(): void {
    const theme = themeAt(this.meters)
    const signature = [
      theme.chapterId,
      theme.skyTop,
      theme.skyBottom,
      theme.stands,
      theme.wall,
      theme.wallAccent,
      theme.deathLine,
      theme.scrimColor,
      theme.hudInk,
      theme.hudInkDim,
      theme.hudAccent,
      theme.hudPlate,
      theme.hudPlateStroke,
      theme.hudDanger,
    ].join(':')
    if (signature === this.themeSignature) return

    this.themeSignature = signature
    this.lastTheme = theme
    this.themeBackdrop.update(theme)
    this.drawScrim(theme)
    this.hud.applyTheme(theme)
    this.chapterHud.applyTheme(theme)
    this.staminaBar.applyTheme(theme)
    this.applySceneTheme(theme)
  }

  private applySceneTheme(theme: ChapterTheme): void {
    const dark = isDarkScrim(theme.scrimColor)
    // Desktop 16:9: o fundo externo acompanha o Golden Hour (C1–C3) e escurece
    // em C4–C6. O GAME OVER também força `night` em `showDeath`.
    setPageAtmosphere(dark ? 'night' : 'golden')
    const accent = toCss(theme.hudAccent)
    this.feverText.setColor(dark ? '#ffb05c' : CSS_PALETTE.fever)
    this.paceText.setColor(accent)
    this.buildLabel.setColor(toCss(theme.hudInkDim))
    this.buildLabel.setBackgroundColor(toCssRgba(theme.hudPlate, 0.82))
    if (this.hint) this.hint.setColor(toCss(theme.hudInkDim))
    if (this.serveHint) this.serveHint.setColor(toCss(theme.hudInkDim))
    if (this.dailyBannerText) this.dailyBannerText.setColor(toCss(theme.hudAccent))
    if (this.streak.count > 0) this.updateStreakHud()
    else this.streakText.setColor(toCss(theme.hudInkDim))
  }

  private updateAltitude(): void {
    this.minY = Math.min(this.minY, this.ball.y)
    // Antes do primeiro chute `startY`/`minY` já embutem o offset do checkpoint.
    this.meters = metersFromTop(this.startY, this.minY)
    const whole = Math.floor(this.meters)
    if (whole !== this.lastWholeMeters) {
      this.lastWholeMeters = whole
      this.hud.setMeters(whole)
    }
    // NEW BEST! no mundo: 1× por run, cruzando a linha BEST que precisa estar
    // acima do início do checkpoint. Se o recorde antigo já está abaixo/igual
    // ao ponto de partida (save inconsistente com o checkpoint), não há linha
    // nem popup grátis no primeiro frame; o Game Over ainda compara a altitude
    // alcançada (`wasBest`) e persiste o recorde normalmente.
    const crossedBest =
      this.bestAtRunStart > this.startOffsetMeters && this.meters >= this.bestAtRunStart
    if (!this.newBestShown && this.started && crossedBest) {
      this.newBestShown = true
      this.popLabel('NEW BEST!', POPUP_BASE_COLORS.newBest, true, 228)
      this.burst(this.ball.x, this.ball.y, PALETTE.gold, 12)
      this.burst(this.ball.x, this.ball.y, PALETTE.cream, 6)
      audio.play('newBest')
    }
    this.syncTheme()
    this.updateChapter()
    this.updateDifficulty()
    this.checkMissions()
  }

  /**
   * Capítulos B: a run não para na meta; ao cruzar o goal, fecha o capítulo
   * anterior com a medalha, zera as estatísticas e segue no próximo.
   */
  private updateChapter(): void {
    const progress = chapterProgressAt(this.meters)
    if (progress.chapter.id !== this.currentChapterId) {
      const previous = CHAPTERS.find((chapter) => chapter.id === this.currentChapterId)
      if (previous) {
        const medal = medalFor(previous, this.chapterStats, true)
        const best = betterMedal(this.chapterMedalsThisRun[previous.id] ?? null, medal)
        if (best) this.chapterMedalsThisRun[previous.id] = best
        this.onChapterComplete(previous, medal)
      }
      this.currentChapterId = progress.chapter.id
      this.chapterStats = { coins: 0, perfects: 0, whiffs: 0 }
      this.onChapterEnter(progress.chapter)
    }
    this.chapterHud.update(progress)
  }

  private onChapterComplete(chapter: ChapterDef, medal: Medal | null): void {
    this.chapterHud.flashComplete(chapter, medal)
    this.popLabel(
      medal ? `${medal.toUpperCase()}!` : 'CHAPTER COMPLETE',
      medal ? this.medalLabelColor(medal) : toCss(this.currentTheme().hudAccent),
      true,
      150,
    )
    audio.play('fever', { pitch: 1.15, volume: 0.6 })
  }

  /** Mantém a identidade bronze/prata/ouro legível nos dois regimes de céu. */
  private medalLabelColor(medal: Medal): string {
    const dark = isDarkScrim(this.currentTheme().scrimColor)
    if (medal === 'gold') return dark ? '#ffd66b' : '#9a6a06'
    if (medal === 'silver') return dark ? '#dbe6f7' : '#5f7188'
    return dark ? '#f0a06a' : '#9c5220'
  }

  private onChapterEnter(chapter: ChapterDef): void {
    this.chapterHud.setChapter(chapter, chapterProgressAt(this.meters))
    this.chapterHud.flashChapter(chapter)
    audio.play('ui', { pitch: 1.1, volume: 0.5 })
  }

  /** Aplica o degrau de ritmo quando o pico da run cruza um múltiplo de 500 m. */
  private updateDifficulty(): void {
    const stage = difficultyStageAt(this.meters)
    if (stage === this.difficultyStage) return

    const limit = this.fallLimitAtForRun(this.meters)
    const increased = limit > this.fallSpeedLimit
    this.difficultyStage = stage
    this.fallSpeedLimit = limit
    if (increased) this.showPaceStep()
  }

  /**
   * Teto de queda do estágio. TURBO FALLS eleva o teto BASE desde 0 m e
   * mantém os degraus normais (1050 → 1125 → 1200 no teto global). [TESTE]
   */
  private fallLimitAtForRun(meters: number): number {
    if (this.daily?.modifierId !== 'turbo_falls') return fallSpeedLimitAt(meters)
    const stage = difficultyStageAt(meters)
    return Math.min(
      TUNING.daily.turboFallSpeedLimit + stage * TUNING.difficulty.fallSpeedStep,
      TUNING.difficulty.fallSpeedLimit,
    )
  }

  private showPaceStep(): void {
    this.paceText.setText('FASTER FALLS').setAlpha(0)
    this.tweens.killTweensOf(this.paceText)
    this.tweens.add({
      targets: this.paceText,
      alpha: { from: 0, to: 1 },
      duration: 160,
      hold: 900,
      yoyo: true,
      ease: 'Quad.out',
    })
  }

  /**
   * Rects ocupados pelas entidades vivas (spent não colide mais). Alimenta os
   * três spawners na ordem obstáculos → interativos → gols; cada lote acrescenta
   * o que aceitou para os lotes seguintes verem.
   */
  private collectOccupied(): SpawnRect[] {
    const out: SpawnRect[] = []
    const add = (bounds: Phaser.Geom.Rectangle): void => {
      if (bounds.width > 0 && bounds.height > 0) out.push(rectFromBounds(bounds))
    }
    for (const obstacle of this.obstacles) if (!obstacle.spent) add(obstacle.bounds)
    for (const item of this.interactives) if (!item.spent) add(item.bounds)
    for (const goal of this.goals) add(goal.bounds)
    return out
  }

  private updateObstacles(dt: number): void {
    const time = this.time.now
    const occupied = this.collectOccupied()
    const specs = this.spawner.update(
      {
        cameraTop: this.cameraY,
        meters: this.meters,
        ballX: this.ball.x,
      },
      occupied,
    )

    for (const rawSpec of specs) {
      const spec = this.applyDailyObstacle(rawSpec)
      occupied.push(obstacleRect(spec))
      const obstacle = createObstacle(this, spec)
      if (obstacle) {
        this.contentBack.add(obstacle.root)
        this.contentBack.sort('depth')
        this.obstacles.push(obstacle)
      }
    }

    for (let i = 0; i < this.obstacles.length; i += 1) {
      const obstacle = this.obstacles[i]
      if (!obstacle) continue
      obstacle.update(dt, time)
      const force = obstacle.force?.(this.ball)
      if (force) {
        this.ball.vx += force.x * dt
        this.ball.vy += force.y * dt
      }
      const contact = obstacle.contact(this.ball, {
        feverActive: this.isFever(),
        wreckingBallActive: this.wreckingBallActive(),
        sniperShotActive: this.sniperShotActive(time),
      })
      if (contact) this.applyObstacleContact(obstacle, contact)
    }

    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = this.obstacles[i]
      if (!obstacle) continue
      const belowScreen =
        obstacle.bounds.y - this.cameraY >
        TUNING.world.height + TUNING.obstacle.despawnMargin
      const birdGone = obstacle.kind === 'bird' && obstacle.spent
      if (belowScreen || birdGone) {
        obstacle.destroy()
        this.obstacles.splice(i, 1)
      }
    }
  }

  /**
   * GLASS WORLD: aumenta o peso efetivo de breakables/vaults convertendo
   * obstáculos comuns em breakable (e promovendo breakables a vault), com
   * sorteio determinístico pela seed diária. Birds ficam como estão porque
   * nascem fora da tela e atravessam em bando.
   */
  private applyDailyObstacle(spec: ObstacleSpawn): ObstacleSpawn {
    if (this.daily?.modifierId !== 'glass_world' || !this.glassRng) return spec
    const { glassWorldConvertChance, glassWorldVaultChance } = TUNING.daily

    if (spec.kind === 'breakable') {
      if (spec.variant === 'reinforced') return spec
      if (this.glassRng() >= glassWorldVaultChance) return spec
      return {
        ...spec,
        variant: 'vault',
        breakSpeed: TUNING.obstacle.vaultBreakSpeed,
        bonusCoins: TUNING.obstacle.vaultCoins,
      }
    }
    if (spec.kind === 'bird') return spec
    if (this.glassRng() >= glassWorldConvertChance) return spec

    const vault = this.glassRng() < glassWorldVaultChance
    return {
      ...spec,
      kind: 'breakable',
      width: TUNING.obstacle.breakableWidth,
      height: TUNING.obstacle.breakableHeight,
      direction: 1,
      variant: vault ? 'vault' : undefined,
      breakSpeed: vault ? TUNING.obstacle.vaultBreakSpeed : undefined,
      bonusCoins: vault ? TUNING.obstacle.vaultCoins : undefined,
      flockSize: undefined,
      moveAmplitude: undefined,
      moveSpeed: undefined,
      forceX: undefined,
      forceY: undefined,
    }
  }

  /** DOUBLE GOALS: reduz o vão do gol pela metade, mantendo centro e postes. */
  private applyDailyGoal(spec: GoalSpawn): GoalSpawn {
    if (this.daily?.modifierId !== 'double_goals') return spec
    const gapWidth = (spec.gapWidth ?? TUNING.goal.gapWidth) * DOUBLE_GOALS_GAP_MULTIPLIER
    return {
      ...spec,
      gapWidth,
      width: gapWidth + TUNING.goal.postThickness * 2,
    }
  }

  private applyObstacleContact(obstacle: ObstacleInstance, contact: ObstacleContact): void {
    // W9.2: Wrecking Ball atravessa barreiras/pássaros sem refletir nem perder
    // velocidade, mantendo o feedback visual/sonoro do impacto.
    const wrecking = this.wreckingBallActive()
    switch (contact.result) {
      case 'reflect': {
        if (contact.normal) {
          const reflected = reflectVelocity(
            this.ball.vx,
            this.ball.vy,
            contact.normal,
            contact.restitution ?? TUNING.physics.wallRestitution,
          )
          this.ball.vx = reflected.vx
          this.ball.vy = reflected.vy
          const push = (contact.penetration ?? 0) + 1
          this.ball.x += contact.normal.x * push
          this.ball.y += contact.normal.y * push
        }
        audio.play('wall', { pitch: 0.62, volume: 0.9 })
        this.cameras.main.shake(70, TUNING.fx.shakeHard * contact.strength)
        this.styleBonus.noteObstacleContact(this.time.now)
        break
      }
      case 'bounce': {
        if (wrecking) {
          // Bola de demolição: atravessa a barreira mantendo a velocidade; o
          // tremular/poeira (react) e o som de impacto continuam.
          audio.play('damp', { pitch: 0.9, volume: 0.85 })
          this.cameras.main.shake(40, TUNING.fx.shakeHard * contact.strength * 0.4)
          this.burst(contact.point.x, contact.point.y, PALETTE.wreckingBall, 4)
          this.grantTitanBonus(obstacle, contact.point.x, contact.point.y)
          break
        }
        // A barreira nunca drena: devolve a bola para cima e para o lado, e
        // empurra para fora da hitbox para não deixá-la presa no grupo.
        // W9.1 / B9.1.3: jitter sutil a cada toque + anti-loop quando a mesma
        // barreira é atingida 2+ vezes seguidas dentro da janela.
        const key = this.barrierKeyFor(obstacle)
        const repeat = nextBarrierRepeatState(
          this.barrierRepeatState,
          key,
          performance.now(),
          TUNING.obstacle.barrierAntiLoopWindowMs,
        )
        this.barrierRepeatState = repeat
        let bounced = barrierBounce(this.ball.vx, this.ball.vy, contact.side ?? 1, {
          lift: Math.random() * 2 - 1,
          side: Math.random() * 2 - 1,
        })
        if (isBarrierAntiLoop(repeat.repeatCount)) {
          bounced = applyBarrierAntiLoop(bounced, {
            ballX: this.ball.x,
            fieldWidth: TUNING.world.width,
          })
        }
        this.ball.vx = bounced.vx
        this.ball.vy = bounced.vy
        if (contact.normal) {
          const push = (contact.penetration ?? 0) + 2
          this.ball.x += contact.normal.x * push
          this.ball.y += contact.normal.y * push
        }
        audio.play('damp', { pitch: 1.05 })
        this.cameras.main.shake(60, TUNING.fx.shakeHard * contact.strength * 0.6)
        this.styleBonus.noteObstacleContact(this.time.now)
        break
      }
      case 'shatter': {
        audio.play('shatter')
        this.cameras.main.shake(90, TUNING.fx.shakeShatter * contact.strength)
        this.runStats.shatters += 1
        const bonus = contact.coins ?? 0
        if (bonus > 0) {
          const value = this.addCoins(bonus)
          this.popLabel(`+${value}`, CSS_PALETTE.ball, false, 58)
          audio.play('coin', { pitch: 0.8 })
          this.burst(this.ball.x, this.ball.y, PALETTE.coin, 6)
        }
        if (obstacle.kind === 'breakable') {
          // TITAN SMASH: cada breakable destruído solta +3 moedas.
          this.grantTitanBonus(obstacle, contact.point.x, contact.point.y)
          // SNIPER SHOT: +10 moedas no primeiro breakable do voo do Aimed.
          if (this.sniperShotActive() && !this.sniperFlightBonusClaimed) {
            this.sniperFlightBonusClaimed = true
            const sniperValue = this.addCoins(TUNING.combo.sniperBonusCoins)
            this.popLabel(`+${sniperValue}`, CSS_PALETTE.ball, false, 96)
            this.burst(contact.point.x, contact.point.y, PALETTE.gold, 6)
          }
        }
        this.checkMissions()
        break
      }
      case 'damp': {
        // Nuvem macia: a bola atravessa, perde lateral e ganha um leve alívio.
        this.ball.vx *= contact.dampFactor ?? 0.6
        this.ball.vy *= 0.88
        if (contact.impulse) {
          this.ball.vx += contact.impulse.x
          this.ball.vy += contact.impulse.y
        }
        audio.play('damp', { pitch: 0.8, volume: 0.6 })
        this.cameras.main.shake(40, 0.0015)
        break
      }
      case 'deflect': {
        // Wrecking Ball: sem impulso/desvio; o pássaro ainda reage (penas,
        // giro e fuga em `react`) e o som de impacto continua.
        if (contact.impulse && !wrecking) {
          this.ball.vx += contact.impulse.x
          this.ball.vy += contact.impulse.y
        }
        if (obstacle.kind === 'bird') {
          audio.play('birdHit', { pitch: wrecking ? 0.9 : 1.05, volume: 0.9 })
          if (wrecking) {
            this.burst(contact.point.x, contact.point.y, PALETTE.wreckingBall, 5)
            this.grantTitanBonus(obstacle, contact.point.x, contact.point.y)
          }
        } else {
          audio.play('wall', { pitch: wrecking ? 1.1 : 1.7, volume: 0.5 })
        }
        this.styleBonus.noteObstacleContact(this.time.now)
        break
      }
    }

    obstacle.react(contact)
    gameEvents.emit('obstacleContact', {
      x: contact.point.x,
      y: contact.point.y,
      kind: obstacle.kind,
      result: contact.result,
      strength: contact.strength,
    })
  }

  /**
   * TITAN SMASH: +3 moedas por obstáculo destruído/atravessado. O cooldown de
   * contato do obstáculo (o mesmo já aplicado pela entidade) impede farm por
   * frame; quebra (spent) e pássaro atingido só acontecem uma vez.
   */
  private grantTitanBonus(obstacle: ObstacleInstance, x: number, y: number): void {
    if (!this.comboActive('titanSmash')) return
    const now = this.time.now
    const last = this.titanBonusAt.get(obstacle.root)
    if (last !== undefined && now - last < TUNING.obstacle.contactCooldownMs) return
    this.titanBonusAt.set(obstacle.root, now)
    const value = this.addCoins(TUNING.combo.titanBonusCoins)
    this.burst(x, y, PALETTE.gold, 4)
    this.popLabel(`+${value}`, CSS_PALETTE.ball, false, 70)
  }

  /** Id estável por obstáculo (`root`) para o rastreamento anti-loop da barreira. */
  private barrierKeyFor(obstacle: ObstacleInstance): number {
    const root = obstacle.root
    let id = this.barrierKeyIds.get(root)
    if (id === undefined) {
      this.nextBarrierKeyId += 1
      id = this.nextBarrierKeyId
      this.barrierKeyIds.set(root, id)
    }
    return id
  }

  private updateInteractives(dt: number): void {
    const occupied = this.collectOccupied()
    const specs = this.interactiveSpawner.update(
      {
        cameraTop: this.cameraY,
        meters: this.meters,
      },
      occupied,
    )

    for (const spec of specs) {
      occupied.push(interactiveRect(spec))
      const item = createInteractive(this, spec)
      if (item) {
        this.contentBack.add(item.root)
        this.contentBack.sort('depth')
        this.interactives.push(item)
      }
    }

    for (let i = this.interactives.length - 1; i >= 0; i -= 1) {
      const item = this.interactives[i]
      if (!item) continue

      item.update(dt, this.time.now)
      const contact = item.contact(this.ball)
      if (contact) {
        this.applyInteractiveContact(item, contact)
        if (item.spent && item.kind !== 'spring') {
          item.destroy()
          this.interactives.splice(i, 1)
          continue
        }
      }

      const belowScreen =
        item.bounds.y - this.cameraY >
        TUNING.world.height + TUNING.obstacle.despawnMargin
      if (belowScreen) {
        item.destroy()
        this.interactives.splice(i, 1)
      }
    }
  }

  /**
   * Piso de densidade: se a faixa visível não tem obstáculo, interativo nem
   * gol, injeta uma trilha de moedas logo acima do topo. Corrige o "pior
   * momento" do playtest (tela vazia) sem depender só do passo do spawner.
   */
  private updateDensityFloor(): void {
    if (!this.started || this.time.now < this.fillerAt) return
    const top = this.cameraY
    const bottom = this.cameraY + TUNING.world.height
    const inBand = (bounds: Phaser.Geom.Rectangle): boolean =>
      bounds.bottom >= top && bounds.top <= bottom

    const hasContent =
      this.obstacles.some((obstacle) => !obstacle.spent && inBand(obstacle.bounds)) ||
      this.interactives.some((item) => !item.spent && inBand(item.bounds)) ||
      this.goals.some((goal) => inBand(goal.bounds))
    if (hasContent) return

    this.fillerAt = this.time.now + 1100
    this.spawnFillerCoins()
  }

  private spawnFillerCoins(): void {
    const count = 5
    const spacing = 44
    const center = TUNING.world.width / 2
    // Dentro da faixa visível: se a tela está vazia, a trilha aparece já.
    const baseY = this.cameraY + TUNING.world.height * 0.18
    const seed = this.time.now * 0.001

    for (let i = 0; i < count; i += 1) {
      const offset = i - (count - 1) / 2
      const spec = {
        kind: 'coin' as const,
        x: center + offset * spacing,
        y: baseY - Math.abs(offset) * 8,
        variation: (seed + i * 0.17) % 1,
      }
      const item = createInteractive(this, spec)
      if (!item) continue
      this.contentBack.add(item.root)
      this.contentBack.sort('depth')
      this.interactives.push(item)
    }
  }

  /** Seta curta no sentido do chute: feedback do toque, nunca preview. */
  private showKickDirection(vx: number, vy: number): void {
    const speed = Math.hypot(vx, vy)
    if (speed < 1) return
    const dx = vx / speed
    const dy = vy / speed
    const length = 64
    const x = this.ball.x
    const y = this.ball.y
    const g = this.add.graphics()
    this.contentFront.add(g)
    g.setDepth(9)
    g.lineStyle(3, PALETTE.accent, 0.75)
    g.lineBetween(x, y, x + dx * length, y + dy * length)

    const angle = Math.atan2(dy, dx)
    const head = 10
    const spread = 0.45
    g.lineStyle(3, PALETTE.accent, 0.75)
    g.lineBetween(
      x + dx * length,
      y + dy * length,
      x + dx * length - Math.cos(angle - spread) * head,
      y + dy * length - Math.sin(angle - spread) * head,
    )
    g.lineBetween(
      x + dx * length,
      y + dy * length,
      x + dx * length - Math.cos(angle + spread) * head,
      y + dy * length - Math.sin(angle + spread) * head,
    )

    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: 170,
      ease: 'Quad.out',
      onComplete: () => g.destroy(),
    })
  }

  private updateGoals(dt: number): void {
    const occupied = this.collectOccupied()
    const spec = this.goalSpawner.update(
      {
        cameraTop: this.cameraY,
        meters: this.meters,
        ballX: this.ball.x,
      },
      occupied,
    )
    if (spec) {
      const goalSpec = this.applyDailyGoal(spec)
      occupied.push({
        cx: goalSpec.x,
        cy: goalSpec.y,
        width: goalSpec.width,
        height: goalSpec.height,
      })
      const goal = createGoal(this, goalSpec)
      this.contentBack.add(goal.root)
      this.contentBack.sort('depth')
      this.goals.push(goal)
    }

    for (let i = this.goals.length - 1; i >= 0; i -= 1) {
      const goal = this.goals[i]
      if (!goal) continue
      goal.update(dt, this.time.now)

      if (goal.tryScore(this.ball)) this.scoreGoal(goal)

      const contact = goal.contact(this.ball)
      if (contact) {
        if (contact.normal) {
          const reflected = reflectVelocity(
            this.ball.vx,
            this.ball.vy,
            contact.normal,
            contact.restitution ?? TUNING.physics.wallRestitution,
          )
          this.ball.vx = reflected.vx
          this.ball.vy = reflected.vy
          const push = (contact.penetration ?? 0) + 1
          this.ball.x += contact.normal.x * push
          this.ball.y += contact.normal.y * push
        }
        goal.react(contact)
        audio.play('wall', { pitch: 0.72, volume: 0.85 })
        this.cameras.main.shake(60, TUNING.fx.shakeHard * contact.strength)
        this.styleBonus.noteObstacleContact(this.time.now)
        gameEvents.emit('obstacleContact', {
          x: contact.point.x,
          y: contact.point.y,
          kind: 'goal',
          result: 'reflect',
          strength: contact.strength,
        })
      }

      const belowScreen =
        goal.bounds.y - this.cameraY >
        TUNING.world.height + TUNING.obstacle.despawnMargin
      if (belowScreen) {
        goal.destroy()
        this.goals.splice(i, 1)
      }
    }
  }

  private scoreGoal(goal: GoalInstance): void {
    this.runStats.goals += 1
    const value = this.addCoins(TUNING.goal.coinBonus + goal.bonusCoins)
    this.popLabel('GOAL!', CSS_PALETTE.accent, true, 120)
    audio.play('fever', { pitch: 1.25, volume: 0.8 })
    this.cameras.main.flash(120, 255, 245, 210)
    this.burst(goal.root.x, goal.root.y, PALETTE.goal, 12)
    this.burst(goal.root.x, goal.root.y, PALETTE.accent, 6)
    gameEvents.emit('goal', { x: goal.root.x, y: goal.root.y, coins: value })
    this.checkMissions()
  }

  private applyInteractiveContact(item: InteractiveInstance, contact: InteractiveContact): void {
    switch (contact.result) {
      case 'collect': {
        const fever = this.isFever()
        // GOLDEN VACUUM: moedas nascidas do Coin Trail valem ×2 já na base
        // (Fever, Coin Doubler e DAILY continuam multiplicando depois).
        const baseCoins = contact.coins ?? TUNING.collect.coinValue
        const comboMultiplier = this.goldenVacuumCoins.get(item) ?? 1
        const value = this.addCoins(baseCoins * comboMultiplier)
        // A cadeia avança sempre (mesmo que o áudio seja throttled).
        const pitch = this.coinChain.next(this.time.now)
        audio.play('coin', { pitch })
        gameEvents.emit('coin', {
          x: contact.point.x,
          y: contact.point.y,
          value,
          fever,
        })
        break
      }
      case 'ring': {
        this.addCoins(contact.coins ?? TUNING.collect.ringCoinBurst)
        audio.play('ring')
        this.cameras.main.flash(140, 77, 226, 197)
        gameEvents.emit('ring', { x: contact.point.x, y: contact.point.y })
        break
      }
      case 'launch': {
        if (contact.launch) {
          this.ball.vx = contact.launch.x
          this.ball.vy = contact.launch.y
        } else {
          this.ball.vy = -TUNING.collect.springLaunchSpeed
          this.ball.vx *= 0.85
        }
        this.arcApexY = this.ball.y
        audio.play('spring')
        this.cameras.main.shake(90, 0.004)
        gameEvents.emit('spring', { x: contact.point.x, y: contact.point.y })
        break
      }
      case 'pickup': {
        audio.play('pickup')
        if (contact.pickup === 'magnet') {
          this.activateMagnet()
        } else if (contact.pickup === 'aimed') {
          this.aimedArmed = true
          this.powerupHud.setAimed(true)
        } else if (contact.pickup === 'bounceFloor') {
          this.activateBounceFloor()
        } else if (contact.pickup === 'sweet') {
          this.activateSweet()
        } else if (contact.pickup === 'feather') {
          this.activateFeather()
        } else if (contact.pickup === 'coinTrail') {
          this.activateCoinTrail()
        } else if (contact.pickup === 'wreckingBall') {
          this.activateWreckingBall()
        } else if (contact.pickup === 'adrenaline') {
          this.activateAdrenaline()
        } else if (contact.pickup === 'giantBall') {
          this.activateGiantBall()
        }
        if (contact.pickup) {
          gameEvents.emit('pickup', {
            x: contact.point.x,
            y: contact.point.y,
            kind: contact.pickup,
          })
        }
        break
      }
    }

    item.react(contact)
  }

  /** Contadores das missões montados ao vivo do estado da run atual. */
  private missionCounters(): MissionCounters {
    const counters = emptyMissionCounters()
    counters.meters = metersGained(this.meters, this.startOffsetMeters)
    counters.perfects = this.runStats.perfects
    counters.maxStreak = Math.max(this.runStats.maxStreak, this.streak.count)
    counters.clutchKicks = this.runStats.clutchKicks
    counters.volleys = this.runStats.volleys
    counters.bankShots = this.runStats.bankShots
    counters.shatters = this.runStats.shatters
    counters.goals = this.runStats.goals
    counters.coins = this.coins
    return counters
  }

  /**
   * Avalia as 3 missões ativas ao vivo; cada conclusão nova é marcada em
   * `clearedMissionIds`, paga UMA vez em moedas (via `addCoins`, sem o
   * multiplicador de Fever para o bônus ser o `reward` fixo) e anuncia
   * `MISSION CLEAR!` + SFX. A guarda de reentrada + passes limitados evitam
   * cascata infinita quando o próprio pagamento cruza uma missão de moedas.
   */
  private checkMissions(): void {
    if (!this.started || this.dead || this.checkingMissions) return
    const save = this.registry.get('save') as SaveV1 | undefined
    const active = save?.missions?.active
    if (!active || active.length === 0) return

    this.checkingMissions = true
    try {
      const maxPasses = TUNING.missions.slotCount + 1
      for (let pass = 0; pass < maxPasses; pass += 1) {
        const evaluated = evaluateMissions(active, this.missionCounters())
        const fresh = newlyCompletedMissions(evaluated, this.clearedMissionIds)
        if (fresh.length === 0) break
        for (const mission of fresh) {
          if (this.clearedMissionIds.has(mission.id)) continue
          this.clearedMissionIds.add(mission.id)
          const paid = this.addCoins(mission.reward, false)
          this.missionBonusCoins += paid
          this.popLabel(
            'MISSION CLEAR!',
            POPUP_BASE_COLORS.missionClear,
            true,
            164,
            TUNING.missions.clearPopupMs,
          )
          audio.play('newBest', { pitch: 1.08, volume: 0.85 })
        }
      }
    } finally {
      this.checkingMissions = false
    }
  }

  /**
   * Moedas de gameplay: Fever (×2), Coin Doubler (×2) e DAILY (×2) são
   * multiplicativos entre si. `applyBonuses = false` (recompensas/bônus de
   * missão) paga o valor fixo, sem nenhum multiplicador.
   */
  private addCoins(amount: number, applyBonuses = true): number {
    if (!Number.isFinite(amount) || amount <= 0) return 0
    const feverMultiplier =
      applyBonuses && this.isFever() ? TUNING.streak.coinMultiplier : 1
    const doublerMultiplier =
      applyBonuses && this.coinDoublerActive ? TUNING.consumable.coinDoublerMultiplier : 1
    const dailyMultiplier = applyBonuses && this.daily ? DAILY_COIN_MULTIPLIER : 1
    const value = Math.max(
      1,
      Math.round(amount * feverMultiplier * doublerMultiplier * dailyMultiplier),
    )
    this.coins += value
    this.chapterStats.coins += value
    this.hud.setCoins(this.coins)
    DEBUG_STATE.coins = this.coins
    this.checkMissions()
    return value
  }

  private updateMagnet(dt: number): void {
    const now = this.time.now

    if (this.magnetEndsAt > now) {
      // Pulso discreto para ler o raio ativo sem poluir o centro da tela.
      const pulse = 0.86 + 0.14 * Math.sin(now / 220)
      this.magnetAura.setVisible(true).setPosition(this.ball.x, this.ball.y).setAlpha(pulse)

      const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy)
      const speed = effectiveMagnetSpeed(ballSpeed)
      // Lead: a moeda persegue onde a bola vai estar, não onde ela estava.
      const target = {
        x: this.ball.x + this.ball.vx * TUNING.powerup.magnetLeadSeconds,
        y: this.ball.y + this.ball.vy * TUNING.powerup.magnetLeadSeconds,
      }
      const captured: { item: InteractiveInstance; contact: InteractiveContact }[] = []

      for (const item of this.interactives) {
        if (item.kind !== 'coin' || item.spent) continue
        const distance = Math.hypot(this.ball.x - item.root.x, this.ball.y - item.root.y)
        const wasLatched = item.isLatched?.() ?? false
        const state = nextMagnetState({ active: true, latched: wasLatched, distance })
        item.setLatched?.(state.latched)
        if (state.latched) item.attract?.(target, dt, speed)

        // Coleta garantida: a bola rápida não deixa a moeda para trás.
        if (state.captured) {
          const contact = item.contact({ x: item.root.x, y: item.root.y, r: 0 })
          if (contact) captured.push({ item, contact })
        }
      }

      for (const { item, contact } of captured) {
        this.applyInteractiveContact(item, contact)
        item.destroy()
        const index = this.interactives.indexOf(item)
        if (index >= 0) this.interactives.splice(index, 1)
      }

      if (now >= this.magnetHudAt) {
        this.magnetHudAt = now + 100
        this.powerupHud.setMagnet(true, this.magnetEndsAt - now, this.magnetDurationMs)
      }
      return
    }

    if (this.magnetEndsAt !== 0) {
      this.magnetEndsAt = 0
      this.magnetAura.setVisible(false)
      this.powerupHud.setMagnet(false, 0, this.magnetDurationMs)
      this.clearMagnetLatches()
    }
  }

  /** Magnet expirou: moedas fisgadas voltam ao estado normal. */
  private clearMagnetLatches(): void {
    for (const item of this.interactives) {
      if (item.kind !== 'coin' || item.spent) continue
      item.setLatched?.(false)
    }
  }

  private handlePointerDown(x: number, y: number): void {
    // A câmera está sempre em zoom 1: o ponteiro de mundo já é o da tela,
    // basta descontar o scroll vertical para testar as zonas fixas do HUD.
    const screenX = x
    const screenY = y - this.cameraY

    // Pit-Stop aberto (cena pausada), transição de checkpoint ou lock curto
    // pós-CONTINUE: ignora o toque.
    if (this.pitStopOpen) return
    if (this.checkpointTransition) return
    if (this.game.loop.time < this.pitStopInputLockUntil) return

    if (this.dead) {
      if (this.retryReady) {
        if (Phaser.Geom.Rectangle.Contains(this.deathShopRect, screenX, screenY)) return
        if (Phaser.Geom.Rectangle.Contains(this.deathCopyRect, screenX, screenY)) return
        this.retry()
      }
      return
    }
    // GUIDED MISSILE (W9.3): ponteiro pressionado vira steering (pausa e a
    // barra de consumíveis continuam funcionando); sem estilingue/chute.
    if (this.guidedMissileActive()) {
      if (this.consumableBar.contains(screenX, screenY)) return
      if (Phaser.Geom.Rectangle.Contains(this.pauseRect, screenX, screenY)) {
        this.openPause()
        return
      }
      if (!this.isMissilePointerAllowed(screenX, screenY)) return
      this.guidedMissileSteering = true
      this.guidedMissilePointer.x = x
      this.guidedMissilePointer.y = y
      return
    }
    if (this.aiming) {
      if (this.aimUi.containsFire(screenX, screenY)) this.fireAim(false)
      return
    }
    if (this.consumableBar.contains(screenX, screenY)) return
    if (Phaser.Geom.Rectangle.Contains(this.pauseRect, screenX, screenY)) {
      this.openPause()
      return
    }

    if (this.serveMode) {
      this.handleServeTap(x, y)
      return
    }

    if (this.aimedArmed) {
      const touch = { ...this.ball, r: this.touchRadius() }
      if (isInsideBall(touch, { x, y })) {
        if (this.ball.vy >= -TUNING.kick.apexTolerance) {
          this.beginAim(x, y)
        } else {
          this.bufferTap(x, y, true)
        }
        return
      }
    }

    this.handleTap(x, y)
  }

  private beginAim(x: number, y: number): void {
    if (this.checkpointTransition || this.guidedMissileActive()) return
    this.aiming = true
    this.bufferedTap = null
    this.aimedArmed = false
    this.powerupHud.setAimed(false)
    this.aimTimerStarted = false
    this.aimEndsAt = 0
    this.aimStart = { x, y }
    this.aimPointer = { x, y }
    this.kickRing.setVisible(false)
    this.aimUi.show(this.ball.x, this.ball.y - this.cameraY)
    audio.play('ui', { pitch: 1.5, volume: 0.8 })
  }

  private updateAim(): void {
    const now = this.time.now
    const started = this.aimTimerStarted
    const remaining = started ? Math.max(0, this.aimEndsAt - now) : 0
    const aim = resolveAim(this.ball, this.aimPointer, false)

    const ballScreenX = this.ball.x
    const ballScreenY = this.ball.y - this.cameraY

    this.aimUi.update(ballScreenX, ballScreenY, {
      pointerX: this.aimPointer.x,
      pointerY: this.aimPointer.y - this.cameraY,
      launchDirX: aim.dir.x,
      launchDirY: aim.dir.y,
      ratio: aim.ratio,
      started,
      remainingMs: remaining,
      windowMs: TUNING.powerup.aimWindowMs,
      maxDrag: TUNING.powerup.aimMaxDrag,
    })

    if (started && remaining <= 0) this.fireAim(true)
  }

  private fireAim(timedOut: boolean): void {
    if (!this.aiming) return

    // Aimed Shot é powerup: permitido na exaustão e sem gasto de estamina —
    // não chama applyKick, então não passa pelo custo nem pelo bloqueio.
    const shot = resolveAim(this.ball, this.aimPointer, timedOut)
    this.aiming = false
    this.aimTimerStarted = false
    this.aimEndsAt = 0
    this.aimUi.hide()

    this.ball.vx = shot.dir.x * shot.speed
    this.ball.vy = shot.dir.y * shot.speed
    this.showKickDirection(this.ball.vx, this.ball.vy)
    this.touchMark.show(this.ball.x, this.ball.y, this.aimPointer.x, this.aimPointer.y, this.ball.r)
    this.noteKick(shot.ratio)
    this.ballSpin.residual = kickSpin(aimOffset(shot.dir.x), shot.ratio)
    this.arcApexY = this.ball.y
    this.lastArc((2 * shot.speed) / TUNING.physics.gravity, shot.ratio)
    this.markStarted()
    this.registerCleanKick(false)

    // W9.3: efeitos de combo no voo do Aimed Shot.
    const now = this.time.now
    this.sniperFlightActive = this.comboActive('sniperShot', now)
    this.sniperFlightBonusClaimed = false
    if (this.comboActive('midasRocket', now)) this.spawnMidasRocketTrail(now)

    audio.play('perfect', { pitch: 0.9, volume: 0.9 })
    this.cameras.main.shake(90, 0.005)
    this.tweens.add({
      targets: this.ballView,
      scaleX: 1.24,
      scaleY: 0.76,
      duration: 85,
      yoyo: true,
      ease: 'Quad.out',
    })
  }

  private markStarted(): void {
    if (this.started) return
    this.started = true
    // Recalibra o zero no ponto do primeiro chute, preservando o offset do
    // checkpoint (C1 = 0 reproduz exatamente o comportamento anterior).
    this.startY = this.ball.y + this.startOffsetMeters * TUNING.physics.pxPerMeter
    this.minY = this.ball.y
    if (this.bestAtRunStart > this.startOffsetMeters) {
      this.bestLine.setBest(this.bestAtRunStart, TUNING.physics.pxPerMeter, this.startY)
      this.bestLine.setVisible(true)
      this.updateBestLineFade()
    }
    this.hint?.setVisible(false)
    this.hint = undefined
  }

  private activateMagnet(duration: number = TUNING.powerup.magnetDurationMs): void {
    const endsAt = nextMagnetEndsAt(this.time.now, this.magnetEndsAt, duration)
    if (endsAt === this.magnetEndsAt) return
    this.magnetDurationMs = duration
    this.magnetEndsAt = endsAt
    this.magnetHudAt = 0
    this.magnetAura.setVisible(true)
    this.powerupHud.setMagnet(true, duration, duration)
  }

  private activateBounceFloor(): void {
    const now = this.time.now
    const duration = TUNING.powerup.bounceFloorDurationMs
    this.bounceFloorUntil = now + duration
    this.bounceFloorHudAt = 0
    this.powerupHud.setBounceFloor(true, duration, duration, now)
    this.popLabel('BOUNCE FLOOR!', CSS_PALETTE.bounceFloor, true, 92)
    this.cameras.main.flash(100, 168, 214, 255)
    this.burst(this.ball.x, this.ball.y, PALETTE.bounceFloor, 8)
  }

  private activateSweet(): void {
    this.sweetUntil = this.time.now + TUNING.powerup.sweetDurationMs
    this.sweetHudAt = 0
    this.sweetMarker.setVisible(true)
    this.powerupHud.setSweet(
      true,
      TUNING.powerup.sweetDurationMs,
      TUNING.powerup.sweetDurationMs,
    )
    this.popLabel('SWEET SPOT!', CSS_PALETTE.sweet, true, 92)
    this.cameras.main.flash(90, 255, 220, 244)
    this.burst(this.ball.x, this.ball.y, PALETTE.sweet, 8)
  }

  private activateFeather(): void {
    const now = this.time.now
    this.slowFallUntil = Math.max(
      this.slowFallUntil,
      now + TUNING.powerup.featherDurationMs,
    )
    this.slowFallDurationMs = Math.max(
      TUNING.powerup.featherDurationMs,
      this.slowFallUntil - now,
    )
    this.featherHudAt = 0
    this.powerupHud.setFeather(
      true,
      this.slowFallUntil - now,
      this.slowFallDurationMs,
    )
    this.popLabel('FEATHER!', CSS_PALETTE.feather, true, 92)
    this.cameras.main.flash(90, 210, 240, 228)
    this.burst(this.ball.x, this.ball.y, PALETTE.feather, 8)
  }

  /** W9.2: Coin Trail — moedas extras à frente da bola por alguns segundos. */
  private activateCoinTrail(): void {
    const now = this.time.now
    const duration = TUNING.powerup.coinTrailDurationMs
    const wasActive = isCoinTrailActive(this.coinTrailUntil, now)
    this.coinTrailUntil = Math.max(this.coinTrailUntil, now + duration)
    this.coinTrailDurationMs = Math.max(duration, this.coinTrailUntil - now)
    if (!wasActive) this.coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
    this.coinTrailHudAt = 0
    this.coinTrailAura.setVisible(true)
    this.powerupHud.setCoinTrail(
      true,
      this.coinTrailUntil - now,
      this.coinTrailDurationMs,
    )
    this.popLabel('COIN TRAIL!', POPUP_BASE_COLORS.coinTrail, true, 92)
    this.cameras.main.flash(90, 245, 179, 53)
    this.burst(this.ball.x, this.ball.y, PALETTE.coinTrail, 8)
  }

  /** W9.2: Wrecking Ball — estilhaça breakables e atravessa barreiras/pássaros. */
  private activateWreckingBall(): void {
    const now = this.time.now
    const duration = TUNING.powerup.wreckingBallDurationMs
    this.wreckingBallUntil = Math.max(this.wreckingBallUntil, now + duration)
    this.wreckingBallDurationMs = Math.max(duration, this.wreckingBallUntil - now)
    this.wreckingBallHudAt = 0
    this.wreckingBallAura.setVisible(true)
    this.powerupHud.setWreckingBall(
      true,
      this.wreckingBallUntil - now,
      this.wreckingBallDurationMs,
    )
    this.popLabel('WRECKING BALL!', POPUP_BASE_COLORS.wreckingBall, true, 92)
    this.cameras.main.flash(90, 255, 90, 60)
    this.burst(this.ball.x, this.ball.y, PALETTE.wreckingBall, 8)
  }

  /** W9.2: Adrenaline — estamina cheia/travada e cada chute soma +2 no streak. */
  private activateAdrenaline(): void {
    const now = this.time.now
    const duration = TUNING.powerup.adrenalineDurationMs
    this.adrenalineUntil = Math.max(this.adrenalineUntil, now + duration)
    this.adrenalineDurationMs = Math.max(duration, this.adrenalineUntil - now)
    this.adrenalineHudAt = 0
    this.adrenalineAura.setVisible(true)
    this.stamina.setAdrenalineActive(true)
    this.updateStaminaUi()
    this.powerupHud.setAdrenaline(
      true,
      this.adrenalineUntil - now,
      this.adrenalineDurationMs,
    )
    this.popLabel('ADRENALINE!', POPUP_BASE_COLORS.adrenaline, true, 92)
    this.cameras.main.flash(90, 47, 208, 122)
    this.burst(this.ball.x, this.ball.y, PALETTE.adrenaline, 8)
  }

  /** W9.2: Giant Ball — raio efetivo/visual ×1.35 com tween e clamp nas paredes. */
  private activateGiantBall(): void {
    const now = this.time.now
    const duration = TUNING.powerup.giantBallDurationMs
    this.giantBallUntil = Math.max(this.giantBallUntil, now + duration)
    this.giantBallDurationMs = Math.max(duration, this.giantBallUntil - now)
    this.giantBallHudAt = 0
    this.giantBallAura.setVisible(true)
    this.syncBallRadius(now)
    this.setGiantBallVisual(true)
    this.powerupHud.setGiantBall(
      true,
      this.giantBallUntil - now,
      this.giantBallDurationMs,
    )
    this.popLabel('GIANT BALL!', POPUP_BASE_COLORS.giantBall, true, 92)
    this.cameras.main.flash(90, 47, 184, 198)
    this.burst(this.ball.x, this.ball.y, PALETTE.giantBall, 8)
  }

  /** Tween de escala visual da bola ao entrar/sair do Giant Ball. */
  private setGiantBallVisual(active: boolean): void {
    if (this.giantBallVisualActive === active) return
    this.giantBallVisualActive = active
    const target = effectiveVisualScale(active)
    this.tweens.killTweensOf(this.ballArt)
    this.tweens.add({
      targets: this.ballArt,
      scaleX: target,
      scaleY: target,
      duration: active ? 200 : 180,
      ease: active ? 'Back.out' : 'Quad.out',
    })
  }

  /**
   * Raio efetivo (Giant Ball) no modelo lógico e clamp lateral entre as
   * paredes — crescer não pode prender a bola na parede nem jogá-la fora.
   */
  private syncBallRadius(now: number): number {
    const r = effectiveBallRadius(TUNING.ball.radius, this.giantBallUntil > now)
    this.ball.r = r
    const clamped = clampBallToWalls(
      this.ball.x,
      TUNING.world.width,
      TUNING.world.wallWidth,
      r,
    )
    if (clamped !== this.ball.x) this.ball.x = clamped
    return r
  }

  private wreckingBallActive(): boolean {
    return this.wreckingBallUntil > this.time.now
  }

  private adrenalineActive(): boolean {
    return isAdrenalineActive(this.adrenalineUntil, this.time.now)
  }

  /** Área de toque efetiva (Giant Ball amplia junto com o raio da bola). */
  private touchRadius(): number {
    return effectiveTouchRadius(
      TUNING.kick.touchRadius,
      this.giantBallUntil > this.time.now,
    )
  }

  /**
   * W9.2: Coin Trail — usa o gerador determinístico da run e registra a moeda
   * na mesma lista de interativos (score, Fever, Coin Doubler e Magnet valem).
   */
  private updateCoinTrail(now: number): void {
    if (!isCoinTrailActive(this.coinTrailUntil, now)) return
    const result = nextCoinTrailSpawn({
      x: this.ball.x,
      y: this.ball.y,
      vx: this.ball.vx,
      vy: this.ball.vy,
      now,
      lastSpawnAt: this.coinTrailLastSpawnAt,
      rng: this.coinTrailRng,
      topY: this.cameraY,
      bottomY: this.cameraY + TUNING.world.height,
    })
    this.coinTrailLastSpawnAt = result.lastSpawnAt
    if (!result.spawned) return

    const item = createInteractive(this, {
      kind: 'coin',
      x: result.x,
      y: result.y,
      variation: (((now * 0.001) % 1) + 1) % 1,
      special: result.special,
    })
    if (!item) return
    this.contentBack.add(item.root)
    this.contentBack.sort('depth')
    this.interactives.push(item)
    // GOLDEN VACUUM: a moeda do Coin Trail já nasce fisgada pelo ímã e ×2.
    if (this.comboActive('goldenVacuum', now)) {
      item.setLatched?.(true)
      this.goldenVacuumCoins.set(item, TUNING.combo.goldenVacuumCoinMultiplier)
    }
    this.burst(result.x, result.y, PALETTE.coinTrail, 2)
  }

  /** Slow Fall do consumível ativável: 15 s de queda lenta (não encurta o ativo). */
  private activateSlowFallConsumable(): void {
    const now = this.time.now
    this.slowFallUntil = Math.max(
      this.slowFallUntil,
      now + TUNING.consumable.slowFallDurationMs,
    )
    this.slowFallDurationMs = Math.max(
      TUNING.consumable.slowFallDurationMs,
      this.slowFallUntil - now,
    )
    this.featherHudAt = 0
    this.powerupHud.setFeather(true, this.slowFallUntil - now, this.slowFallDurationMs)
    this.popLabel('SLOW FALL!', CSS_PALETTE.feather, true, 92)
    audio.play('pickup', { pitch: 0.8 })
    this.cameras.main.flash(90, 210, 240, 228)
    this.burst(this.ball.x, this.ball.y, PALETTE.feather, 8)
  }

  /** Mantém os chips de piso elástico/ponto doce e o visual do piso. */
  private updateTimedPowerups(): void {
    const now = this.time.now

    if (this.bounceFloorUntil > now) {
      const remaining = bounceFloorRemainingMs(this.bounceFloorUntil, now)
      const duration = TUNING.powerup.bounceFloorDurationMs
      this.powerupHud.updateBounceFloor(remaining, now)
      if (now >= this.bounceFloorHudAt) {
        this.bounceFloorHudAt = now + 100
        this.powerupHud.setBounceFloor(true, remaining, duration, now)
      }
    } else if (this.bounceFloorUntil !== 0) {
      this.bounceFloorUntil = 0
      this.bounceFloorHudAt = 0
      this.powerupHud.setBounceFloor(false, 0, TUNING.powerup.bounceFloorDurationMs)
    }

    if (this.sweetUntil > now) {
      this.sweetMarker.setVisible(true)
      const pulse = 1 + 0.14 * Math.sin(now / 120)
      this.sweetMarker.setScale(pulse)
      if (now >= this.sweetHudAt) {
        this.sweetHudAt = now + 100
        this.powerupHud.setSweet(
          true,
          this.sweetUntil - now,
          TUNING.powerup.sweetDurationMs,
        )
      }
    } else if (this.sweetUntil !== 0) {
      this.sweetUntil = 0
      this.sweetMarker.setVisible(false)
      this.powerupHud.setSweet(false, 0, TUNING.powerup.sweetDurationMs)
    }

    if (this.slowFallUntil > now) {
      if (now >= this.featherHudAt) {
        this.featherHudAt = now + 100
        this.powerupHud.setFeather(
          true,
          this.slowFallUntil - now,
          this.slowFallDurationMs,
        )
      }
    } else if (this.slowFallUntil !== 0) {
      this.slowFallUntil = 0
      this.slowFallDurationMs = TUNING.powerup.featherDurationMs
      this.powerupHud.setFeather(false, 0, TUNING.powerup.featherDurationMs)
    }

    this.updateNewBuffs(now)
    this.refreshCoinDoublerChip()
  }

  /** W9.2: chips, auras e expiração dos 4 novos buffs (relógio da cena). */
  private updateNewBuffs(now: number): void {
    // Coin Trail: aura dourada pulsante.
    if (isCoinTrailActive(this.coinTrailUntil, now)) {
      const pulse = 0.8 + 0.2 * Math.sin(now / 160)
      this.coinTrailAura
        .setVisible(true)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(pulse)
        .setScale(0.94 + 0.08 * pulse)
      if (now >= this.coinTrailHudAt) {
        this.coinTrailHudAt = now + 100
        this.powerupHud.setCoinTrail(
          true,
          this.coinTrailUntil - now,
          this.coinTrailDurationMs,
        )
      }
    } else if (this.coinTrailUntil !== 0) {
      this.coinTrailUntil = 0
      this.coinTrailHudAt = 0
      this.coinTrailDurationMs = TUNING.powerup.coinTrailDurationMs
      this.coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
      this.coinTrailAura.setVisible(false)
      this.powerupHud.setCoinTrail(false, 0, TUNING.powerup.coinTrailDurationMs)
    }

    // Wrecking Ball: aura incandescente vermelha-laranja com flicker.
    if (this.wreckingBallActive()) {
      const flicker = 0.75 + 0.25 * Math.abs(Math.sin(now / 85))
      this.wreckingBallAura
        .setVisible(true)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(flicker)
        .setScale(0.96 + 0.07 * flicker)
      if (now >= this.wreckingBallHudAt) {
        this.wreckingBallHudAt = now + 100
        this.powerupHud.setWreckingBall(
          true,
          this.wreckingBallUntil - now,
          this.wreckingBallDurationMs,
        )
      }
    } else if (this.wreckingBallUntil !== 0) {
      this.wreckingBallUntil = 0
      this.wreckingBallHudAt = 0
      this.wreckingBallDurationMs = TUNING.powerup.wreckingBallDurationMs
      this.wreckingBallAura.setVisible(false)
      this.powerupHud.setWreckingBall(false, 0, TUNING.powerup.wreckingBallDurationMs)
    }

    // Adrenaline: brilho elétrico verde (flicker rápido).
    if (this.adrenalineActive()) {
      const flicker = 0.55 + 0.45 * Math.abs(Math.sin(now / 45))
      this.adrenalineAura
        .setVisible(true)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(flicker)
        .setScale(0.97 + 0.05 * flicker)
      if (now >= this.adrenalineHudAt) {
        this.adrenalineHudAt = now + 100
        this.powerupHud.setAdrenaline(
          true,
          this.adrenalineUntil - now,
          this.adrenalineDurationMs,
        )
      }
    } else if (this.adrenalineUntil !== 0) {
      this.adrenalineUntil = 0
      this.adrenalineHudAt = 0
      this.adrenalineDurationMs = TUNING.powerup.adrenalineDurationMs
      this.adrenalineAura.setVisible(false)
      this.stamina.setAdrenalineActive(false)
      this.powerupHud.setAdrenaline(false, 0, TUNING.powerup.adrenalineDurationMs)
    }

    // Giant Ball: aura ciano + expiração devolve o raio base com tween.
    if (this.giantBallUntil > now) {
      const pulse = 0.7 + 0.3 * Math.sin(now / 180)
      this.giantBallAura
        .setVisible(true)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(pulse)
      if (now >= this.giantBallHudAt) {
        this.giantBallHudAt = now + 100
        this.powerupHud.setGiantBall(
          true,
          this.giantBallUntil - now,
          this.giantBallDurationMs,
        )
      }
    } else if (this.giantBallUntil !== 0) {
      this.giantBallUntil = 0
      this.giantBallHudAt = 0
      this.giantBallDurationMs = TUNING.powerup.giantBallDurationMs
      this.giantBallAura.setVisible(false)
      this.setGiantBallVisual(false)
      this.syncBallRadius(now)
      this.powerupHud.setGiantBall(false, 0, TUNING.powerup.giantBallDurationMs)
    }
  }

  /**
   * W9.3: `true` se o deadline do combo ainda está no futuro (`isComboActive`).
   * Fonte única para aplicar o efeito de cada combo no ponto de uso.
   */
  private comboActive(comboId: ComboId, now = this.time.now): boolean {
    return isComboActive(this.comboEndsAt[comboId] ?? 0, now)
  }

  private guidedMissileActive(now = this.time.now): boolean {
    return this.comboActive('guidedMissile', now)
  }

  /** Voo do Aimed Shot marcado pelo SNIPER SHOT (só enquanto o combo vale). */
  private sniperShotActive(now = this.time.now): boolean {
    return this.sniperFlightActive && this.comboActive('sniperShot', now)
  }

  /** Buffs com timer ativos agora, no formato de `detectActiveCombos`. */
  private activeBuffList(now: number): PowerupBuffId[] {
    const buffs: PowerupBuffId[] = []
    if (this.magnetEndsAt > now) buffs.push('magnet')
    if (this.bounceFloorUntil > now) buffs.push('bounceFloor')
    if (this.sweetUntil > now) buffs.push('sweet')
    if (this.slowFallUntil > now) buffs.push('feather')
    if (this.coinTrailUntil > now) buffs.push('coinTrail')
    if (this.wreckingBallUntil > now) buffs.push('wreckingBall')
    if (this.adrenalineUntil > now) buffs.push('adrenaline')
    if (this.giantBallUntil > now) buffs.push('giantBall')
    return buffs
  }

  /** Deadlines atuais dos 8 buffs com timer (entrada de `extendComboDeadlines`). */
  private currentBuffDeadlines(): Partial<Record<PowerupBuffId, number>> {
    return {
      magnet: this.magnetEndsAt,
      bounceFloor: this.bounceFloorUntil,
      sweet: this.sweetUntil,
      feather: this.slowFallUntil,
      coinTrail: this.coinTrailUntil,
      wreckingBall: this.wreckingBallUntil,
      adrenaline: this.adrenalineUntil,
      giantBall: this.giantBallUntil,
    }
  }

  /**
   * Motor de combos (W9.3 / B9.3.2): expira deadlines vencidos, detecta pares
   * ativos (`detectActiveCombos`), ativa cada combo novo uma vez (esticando os
   * timers participantes sem encurtar) e mantém o chip do combo principal.
   */
  private updateCombos(now: number): void {
    for (const id of COMBO_IDS) {
      const endsAt = this.comboEndsAt[id]
      if (endsAt === undefined) continue
      if (!isComboActive(endsAt, now)) {
        delete this.comboEndsAt[id]
        if (id === 'guidedMissile') this.endGuidedMissile()
      }
    }

    const detected = detectActiveCombos(this.activeBuffList(now), this.aimedArmed)
    for (const id of detected) {
      if (isComboActive(this.comboEndsAt[id] ?? 0, now)) continue
      this.activateCombo(id, now)
    }

    this.activeCombos = COMBO_IDS.filter((id) =>
      isComboActive(this.comboEndsAt[id] ?? 0, now),
    )
    this.refreshComboHud(now)
  }

  /** Ativa `comboId` em `now`: timers unificados, descoberta, banner e feedback. */
  private activateCombo(comboId: ComboId, now: number): void {
    const combo = getComboDef(comboId)
    if (!combo) return
    const { comboEndsAt, buffDeadlines } = extendComboDeadlines(
      now,
      comboId,
      this.currentBuffDeadlines(),
    )
    for (const buff of Object.keys(buffDeadlines) as PowerupBuffId[]) {
      const until = buffDeadlines[buff]
      if (until !== undefined && Number.isFinite(until)) {
        this.applyBuffDeadline(buff, until, now)
      }
    }
    this.comboEndsAt[comboId] = comboEndsAt
    if (comboId === 'guidedMissile') this.beginGuidedMissile()

    this.recordDiscoveredCombo(comboId)
    this.activeCombos = COMBO_IDS.filter((id) =>
      isComboActive(this.comboEndsAt[id] ?? 0, now),
    )
    this.refreshComboHud(now, true)
    this.showComboBanner(comboId, combo.name)
    audio.play('fever', { pitch: 1.24, volume: 0.9 })
    this.cameras.main.flash(140, 255, 220, 140)
    this.burst(this.ball.x, this.ball.y, comboAccentColor(comboId), 10)
    this.burst(this.ball.x, this.ball.y, PALETTE.cream, 6)
  }

  /**
   * Estende o timer de um buff participante do combo (nunca encurta) e
   * reabre o HUD/aura correspondente sem repetir popup/SFX de ativação.
   */
  private applyBuffDeadline(buff: PowerupBuffId, until: number, now: number): void {
    switch (buff) {
      case 'magnet':
        this.magnetEndsAt = Math.max(this.magnetEndsAt, until)
        this.magnetDurationMs = Math.max(this.magnetDurationMs, this.magnetEndsAt - now)
        this.magnetHudAt = 0
        this.magnetAura.setVisible(true)
        break
      case 'bounceFloor':
        this.bounceFloorUntil = Math.max(this.bounceFloorUntil, until)
        this.bounceFloorHudAt = 0
        break
      case 'sweet':
        this.sweetUntil = Math.max(this.sweetUntil, until)
        this.sweetHudAt = 0
        this.sweetMarker.setVisible(true)
        break
      case 'feather':
        this.slowFallUntil = Math.max(this.slowFallUntil, until)
        this.slowFallDurationMs = Math.max(this.slowFallDurationMs, this.slowFallUntil - now)
        this.featherHudAt = 0
        break
      case 'coinTrail': {
        const wasActive = isCoinTrailActive(this.coinTrailUntil, now)
        this.coinTrailUntil = Math.max(this.coinTrailUntil, until)
        this.coinTrailDurationMs = Math.max(this.coinTrailDurationMs, this.coinTrailUntil - now)
        if (!wasActive) this.coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
        this.coinTrailHudAt = 0
        this.coinTrailAura.setVisible(true)
        break
      }
      case 'wreckingBall':
        this.wreckingBallUntil = Math.max(this.wreckingBallUntil, until)
        this.wreckingBallDurationMs = Math.max(
          this.wreckingBallDurationMs,
          this.wreckingBallUntil - now,
        )
        this.wreckingBallHudAt = 0
        this.wreckingBallAura.setVisible(true)
        break
      case 'adrenaline':
        this.adrenalineUntil = Math.max(this.adrenalineUntil, until)
        this.adrenalineDurationMs = Math.max(
          this.adrenalineDurationMs,
          this.adrenalineUntil - now,
        )
        this.adrenalineHudAt = 0
        this.adrenalineAura.setVisible(true)
        this.stamina.setAdrenalineActive(true)
        this.updateStaminaUi()
        break
      case 'giantBall':
        this.giantBallUntil = Math.max(this.giantBallUntil, until)
        this.giantBallDurationMs = Math.max(
          this.giantBallDurationMs,
          this.giantBallUntil - now,
        )
        this.giantBallHudAt = 0
        this.giantBallAura.setVisible(true)
        this.syncBallRadius(now)
        this.setGiantBallVisual(true)
        break
    }
  }

  /**
   * GUIDED MISSILE: consome o Aimed armado e entra em modo míssil sem exigir
   * o freeze do estilingue (cancela mira em andamento, se houver).
   */
  private beginGuidedMissile(): void {
    this.aimedArmed = false
    this.powerupHud.setAimed(false)
    if (this.aiming) {
      this.aiming = false
      this.aimTimerStarted = false
      this.aimEndsAt = 0
      this.aimUi.hide()
      this.kickRing.setVisible(false)
    }
    this.bufferedTap = null
    this.guidedMissileSteering = false
    this.guidedMissileTrailAt = 0
  }

  private endGuidedMissile(): void {
    this.guidedMissileSteering = false
    this.guidedMissileTrailAt = 0
  }

  /** Persiste o combo recém-descoberto no save (sem sobrescrever outras fontes). */
  private recordDiscoveredCombo(comboId: ComboId): void {
    const save = this.registry.get('save') as SaveV1 | undefined
    if (!save) return
    const current = save.discoveredCombos ?? []
    if (current.includes(comboId)) return
    const next = addDiscoveredCombo(current, comboId)
    this.persistSave({ ...save, discoveredCombos: next })
  }

  /** Restante do combo limitado à duração configurada (evita epsilon de float). */
  private remainingComboMs(comboId: ComboId, now: number): number {
    const duration = comboDurationFor(comboId)
    return Math.min(duration, Math.max(0, (this.comboEndsAt[comboId] ?? now) - now))
  }

  /** Atualiza o chip do combo principal (nome + barra + segundos). */
  private refreshComboHud(now: number, force = false): void {
    const primary = primaryCombo(this.activeCombos, this.comboEndsAt, now)
    if (!primary) {
      if (this.comboHudCombo !== null || force) {
        this.comboHudCombo = null
        this.comboHudAt = 0
        this.powerupHud.setCombo(false, 0, TUNING.combo.durationMs)
      }
      return
    }
    if (!force && now < this.comboHudAt && this.comboHudCombo === primary) return
    this.comboHudAt = now + 100
    this.comboHudCombo = primary
    const remaining = this.remainingComboMs(primary, now)
    this.powerupHud.setCombo(
      true,
      remaining,
      comboDurationFor(primary),
      getComboDef(primary)?.name,
    )
  }

  /** Banner `COMBO! <NOME>` com destaque temático abaixo do HUD do topo. */
  private showComboBanner(comboId: ComboId, name: string): void {
    this.clearComboBanner()
    const { width } = TUNING.world
    const accent = comboAccentColor(comboId)
    /** Desce o banner se a pilha de chips crescer (5+ buffs), sem cobrir o HUD. */
    const bannerY = Math.min(500, Math.max(COMBO_BANNER.y, this.powerupHud.stackBottom + 28))
    const container = this.add
      .container(width / 2, bannerY)
      .setScrollFactor(0)
      .setDepth(COMBO_BANNER.depth)
      .setAlpha(0)
      .setScale(0.86)
    const text = this.add
      .text(0, 0, `COMBO! ${name}`, {
        fontFamily: FONT_SANS,
        fontSize: '22px',
        color: CSS_PALETTE.gold,
        fontStyle: 'bold',
        stroke: CSS_PALETTE.inkNavy,
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
    const plateWidth = Math.min(width - 48, text.width + 48)
    const plate = this.add.graphics()
    plate.fillStyle(PALETTE.inkNavy, 0.84)
    plate.fillRoundedRect(-plateWidth / 2, -26, plateWidth, 52, 12)
    plate.lineStyle(2, accent, 0.95)
    plate.strokeRoundedRect(-plateWidth / 2, -26, plateWidth, 52, 12)
    plate.lineStyle(1, PALETTE.cream, 0.3)
    plate.strokeRoundedRect(-plateWidth / 2 + 5, -21, plateWidth - 10, 42, 9)
    container.add([plate, text])
    this.comboBanner = container
    this.tweens.add({
      targets: container,
      alpha: 1,
      scale: 1,
      duration: TUNING.checkpoint.fadeInMs,
      ease: 'Back.out',
    })
    this.tweens.add({
      targets: container,
      alpha: 0,
      y: bannerY - 22,
      delay: TUNING.checkpoint.fadeInMs + COMBO_BANNER.holdMs,
      duration: COMBO_BANNER.fadeMs,
      ease: 'Quad.out',
      onComplete: () => {
        if (this.comboBanner === container) this.comboBanner = null
        container.destroy()
      },
    })
  }

  private clearComboBanner(): void {
    const banner = this.comboBanner
    if (!banner) return
    this.tweens.killTweensOf(banner)
    banner.destroy()
    this.comboBanner = null
  }

  /** Rastro de foguete do GUIDED MISSILE (puff atrás da bola a cada intervalo). */
  private updateMissileTrail(now: number): void {
    if (!this.guidedMissileActive(now)) return
    if (now < this.guidedMissileTrailAt) return
    this.guidedMissileTrailAt = now + TUNING.combo.guidedMissileTrailIntervalMs
    const speed = Math.hypot(this.ball.vx, this.ball.vy)
    const backX = speed > 1 ? -this.ball.vx / speed : 0
    const backY = speed > 1 ? -this.ball.vy / speed : 0
    const x = this.ball.x + backX * this.ball.r
    const y = this.ball.y + backY * this.ball.r
    const puff = this.add
      .circle(x, y, 8, PALETTE.coral, 0.8)
      .setStrokeStyle(2, PALETTE.amber, 0.75)
      .setDepth(9)
    this.contentFront.add(puff)
    this.tweens.add({
      targets: puff,
      x: x + backX * 30,
      y: y + backY * 30,
      alpha: 0,
      scale: 0.25,
      duration: 280,
      ease: 'Quad.out',
      onComplete: () => puff.destroy(),
    })
  }

  /**
   * MIDAS ROCKET: rastro denso de `coin_special` ao longo da subida do Aimed
   * Shot até o ápice (posições puras de `midasRocketTrail`).
   */
  private spawnMidasRocketTrail(now: number): void {
    const points = midasRocketTrail({
      x: this.ball.x,
      y: this.ball.y,
      vx: this.ball.vx,
      vy: this.ball.vy,
      gravity: this.trajectoryGravity(now),
    })
    for (let i = 0; i < points.length; i += 1) {
      const point = points[i]
      if (!point) continue
      const item = createInteractive(this, {
        kind: 'coin',
        x: point.x,
        y: point.y,
        variation: ((i * 0.137) % 1 + 1) % 1,
        special: true,
      })
      if (!item) continue
      this.contentBack.add(item.root)
      this.contentBack.sort('depth')
      this.interactives.push(item)
    }
    if (points.length > 0) this.burst(this.ball.x, this.ball.y, PALETTE.amber, 6)
  }

  /**
   * PINBALL JACKPOT: fisga todas as moedas visíveis na tela e solta o
   * chafariz garantido de 6–8 moedas douradas do piso (RNG determinístico).
   */
  private triggerPinballJackpot(floorY: number, now: number): void {
    const top = this.cameraY
    const bottom = this.cameraY + TUNING.world.height
    for (const item of this.interactives) {
      if (item.kind !== 'coin' || item.spent) continue
      if (item.bounds.bottom < top || item.bounds.top > bottom) continue
      item.setLatched?.(true)
    }
    // Um único disparo por quique (guarda contra duplicação no mesmo frame).
    if (now - this.lastPinballBounceAt < TUNING.obstacle.contactCooldownMs) return
    this.lastPinballBounceAt = now
    const coins = pinballFountainCoins({
      x: this.ball.x,
      floorY,
      rng: this.pinballRng,
    })
    for (let i = 0; i < coins.length; i += 1) {
      const coin = coins[i]
      if (!coin) continue
      const item = createInteractive(this, {
        kind: 'coin',
        x: coin.x,
        y: coin.y,
        variation: ((i * 0.173) % 1 + 1) % 1,
      })
      if (!item) continue
      this.contentBack.add(item.root)
      this.contentBack.sort('depth')
      this.interactives.push(item)
    }
    this.burst(this.ball.x, floorY - 14, PALETTE.gold, 10)
    this.burst(this.ball.x, floorY - 14, PALETTE.cream, 5)
  }

  /** Pontos de tela permitidos para o steering do míssil (fora de HUD/pausa). */
  private isMissilePointerAllowed(screenX: number, screenY: number): boolean {
    if (this.consumableBar.contains(screenX, screenY)) return false
    if (Phaser.Geom.Rectangle.Contains(this.pauseRect, screenX, screenY)) return false
    if (screenY < MISSILE_HUD_TOP) return false
    return true
  }

  /** Itens que a barra deve mostrar: cargas não usadas + armados aguardando efeito. */
  private barItems(): ActivatableId[] {
    const visible = new Set<ActivatableId>()
    for (const id of ACTIVATABLE_IDS) {
      if (this.runItems.has(id)) visible.add(id)
    }
    if (this.chutaoArmed) visible.add('chutao')
    if (this.streakSaverArmed) visible.add('streak')
    return ACTIVATABLE_IDS.filter((id) => visible.has(id))
  }

  /**
   * Toque no ícone da barra: gasta a unidade e aplica o efeito. Chutão e
   * Streak Saver ficam "armados" até o próximo chute/whiff; o ícone permanece
   * na barra com anel pulsante até o efeito disparar.
   */
  private activateConsumable(id: ActivatableId): void {
    if (this.dead || this.aiming || this.pitStopOpen) return
    if (!this.runItems.has(id)) return

    if (id === 'chutao') this.chutaoArmed = true
    if (id === 'streak') this.streakSaverArmed = true
    this.consumeRunItem(id)
    this.consumableBar.refresh(this.barItems())

    switch (id) {
      case 'magnet':
        this.activateMagnet(TUNING.consumable.magnetDurationMs)
        this.popLabel('MAGNET!', CSS_PALETTE.inkDim, true, 92)
        audio.play('pickup')
        break
      case 'chutao':
        this.consumableBar.setArmed('chutao', true)
        this.popLabel('POWER KICK READY', CSS_PALETTE.accent, false, 84)
        audio.play('ui', { pitch: 1.4 })
        break
      case 'streak':
        this.consumableBar.setArmed('streak', true)
        this.popLabel('STREAK SAFE READY', CSS_PALETTE.fever, false, 84)
        audio.play('ui', { pitch: 1.2 })
        break
      case 'fever':
        // Já em Fever estende a partir do fim atual (não desperdiça tempo).
        this.startFever(true)
        break
      case 'slow_fall':
        this.activateSlowFallConsumable()
        break
    }
    // O mapa de eventos mantém o contrato anterior (3 ids); o payload leva o id real.
    if (id === 'magnet' || id === 'chutao' || id === 'streak') {
      gameEvents.emit('consumable', { id })
    }
  }

  /** Gasta uma unidade de ativável equipado e persiste. O item sai do pool desta run. */
  private consumeRunItem(id: ActivatableId): void {
    if (!this.runItems.delete(id)) return
    const save = this.registry.get('save') as SaveV1
    const next = consume(save, id)
    if (next === save) return
    this.persistSave(next)
  }

  /** Gasta uma unidade de passivo (net/coin_doubler) direto do inventário. */
  private consumePassive(id: 'net' | 'coin_doubler'): boolean {
    const save = this.registry.get('save') as SaveV1
    if (ownedCount(save, id) <= 0) return false
    const next = consume(save, id)
    if (next === save) return false
    this.persistSave(next)
    return true
  }

  private persistSave(next: SaveV1): void {
    this.registry.set('save', next)
    const store = this.registry.get('saveStore') as SaveStore | undefined
    if (store) void store.save(next)
  }

  private refreshCoinDoublerChip(force = false): void {
    if (!this.coinDoublerActive) {
      if (force) this.powerupHud.setCoinDoubler(false, 0, TUNING.checkpoint.intervalMeters)
      return
    }
    const now = this.time.now
    if (!force && now < this.coinDoublerHudAt) return
    this.coinDoublerHudAt = now + 100
    const remaining = Math.max(
      0,
      nextCheckpointMeters(this.completedCheckpoints) - this.meters,
    )
    this.powerupHud.setCoinDoubler(true, remaining, TUNING.checkpoint.intervalMeters)
  }

  private deactivateCoinDoubler(): void {
    if (!this.coinDoublerActive) return
    this.coinDoublerActive = false
    this.coinDoublerHudAt = 0
    this.powerupHud.setCoinDoubler(false, 0, TUNING.checkpoint.intervalMeters)
  }

  /**
   * Chutão: depois de ativado, o próximo chute válido usa `chutaoSpeed`,
   * mantendo o ângulo do ponto de toque. Whiff e toque antes do ápice não
   * gastam a carga; só um chute de verdade dispara.
   */
  private computeTapKick(x: number, y: number): KickResult {
    const chutao = this.chutaoArmed
    const sweet = this.sweetUntil > this.time.now
    const bulletTime = sweet && this.comboActive('bulletTime', this.time.now)
    const result = computeKick(this.ball, { x, y }, {
      fallDistance: this.fallDistance(),
      overrideSpeed: chutao ? TUNING.consumable.chutaoSpeed : undefined,
      // Streak ANTES do chute atual; o Chutão ignora o multiplicador e o
      // AimedShot não passa por aqui (usa a própria curva de mira).
      speedMultiplier: 1 + kickBoostFor(this.streak.count),
      touchRadius: this.touchRadius(),
      perfectWindow: sweet
        ? TUNING.kick.perfectWindow * TUNING.powerup.sweetWindowScale
        : undefined,
      // BULLET TIME (W9.3): Perfect vale +150 u/s em vez de +90.
      perfectBonus: sweet
        ? bulletTime
          ? TUNING.combo.bulletTimePerfectBonus
          : TUNING.perfect.speedBonus * TUNING.powerup.sweetBonusScale
        : undefined,
    })
    if (result.kind === 'kick' && chutao) {
      this.chutaoArmed = false
      this.consumableBar.refresh(this.barItems())
      this.consumableBar.setArmed('chutao', false)
      this.showChutao()
    }
    return result
  }

  private showChutao(): void {
    this.popLabel('BANGER!', CSS_PALETTE.accent, true, 100)
    audio.play('perfect', { pitch: 0.8, volume: 1 })
    this.cameras.main.shake(120, 0.007)
    this.cameras.main.flash(90, 255, 245, 210)
  }

  /**
   * Avança a rotação visual da bola a partir do `vx` atual e do residual do
   * chute. Só a camada de padrão gira: o glow e o marcador de Ponto Doce são
   * irmãos no container externo e continuam parados (e o squash usa o
   * container externo, não esta rotação).
   */
  private updateBallSpin(dt: number): void {
    stepBallSpin(this.ballSpin, this.ball.vx, dt)
    this.ballArt.pattern.setRotation(this.ballSpin.angle)
  }

  private syncView(): void {
    this.ballView.setPosition(this.ball.x, this.ball.y)
    this.updateBestLineFade()

    DEBUG_STATE.ballX = this.ball.x
    DEBUG_STATE.ballY = this.ball.y
    DEBUG_STATE.ballVx = this.ball.vx
    DEBUG_STATE.ballVy = this.ball.vy
    DEBUG_STATE.meters = this.meters
    DEBUG_STATE.coins = this.coins
    DEBUG_STATE.streak = this.streak.count
    DEBUG_STATE.stamina = this.stamina.ratio * 100
    DEBUG_STATE.staminaExhausted = this.stamina.exhausted
    DEBUG_STATE.kickBoost = kickBoostFor(this.streak.count) * 100
    DEBUG_STATE.fallSpeedLimit = this.fallSpeedLimit
    DEBUG_STATE.difficultyStage = this.difficultyStage
    const now = this.time.now
    const coinTrailRemaining = Math.max(0, this.coinTrailUntil - now)
    const wreckingRemaining = Math.max(0, this.wreckingBallUntil - now)
    const adrenalineRemaining = Math.max(0, this.adrenalineUntil - now)
    const giantRemaining = Math.max(0, this.giantBallUntil - now)
    DEBUG_STATE.coinTrailRemaining = coinTrailRemaining
    DEBUG_STATE.wreckingBallRemaining = wreckingRemaining
    DEBUG_STATE.adrenalineRemaining = adrenalineRemaining
    DEBUG_STATE.giantBallRemaining = giantRemaining
    DEBUG_STATE.ballRadius = this.ball.r
    DEBUG_STATE.ballScale = this.ballArt ? this.ballArt.scaleX : 1
    const activeComboList = COMBO_IDS.filter((id) =>
      isComboActive(this.comboEndsAt[id] ?? 0, now),
    )
    const primary = primaryCombo(activeComboList, this.comboEndsAt, now)
    const primaryDef = primary ? getComboDef(primary) : undefined
    const comboRemaining = primary ? this.remainingComboMs(primary, now) : 0
    const missileActive = this.guidedMissileActive(now)
    DEBUG_STATE.combo = primaryDef?.name ?? '—'
    DEBUG_STATE.comboRemaining = comboRemaining
    DEBUG_STATE.guidedMissile = missileActive
    DEBUG_STATE.dailyCoinMultiplier = this.daily ? DAILY_COIN_MULTIPLIER : 1
    DEBUG_STATE.powerup = this.aiming
      ? 'aiming'
      : missileActive
        ? 'guidedMissile'
        : this.magnetEndsAt > now
          ? 'magnet'
          : this.aimedArmed
            ? 'aimed'
            : this.bounceFloorUntil > now
              ? 'bounceFloor'
              : this.sweetUntil > now
                ? 'sweet'
                : coinTrailRemaining > 0
                  ? 'coinTrail'
                  : wreckingRemaining > 0
                    ? 'wreckingBall'
                    : adrenalineRemaining > 0
                      ? 'adrenaline'
                      : giantRemaining > 0
                        ? 'giantBall'
                        : '—'
    const buffSummary = [
      coinTrailRemaining > 0 ? `ct ${Math.ceil(coinTrailRemaining / 1000)}s` : '',
      wreckingRemaining > 0 ? `wb ${Math.ceil(wreckingRemaining / 1000)}s` : '',
      adrenalineRemaining > 0 ? `ad ${Math.ceil(adrenalineRemaining / 1000)}s` : '',
      giantRemaining > 0 ? `gb ${Math.ceil(giantRemaining / 1000)}s` : '',
    ]
      .filter((entry) => entry.length > 0)
      .join(' ')
    const comboSummary = primary
      ? ` · combo ${primaryDef?.name ?? primary} ${Math.ceil(comboRemaining / 1000)}s`
      : ''
    const dailyTag = this.daily ? ` daily×${DAILY_COIN_MULTIPLIER}` : ''
    DEBUG_STATE.extra = `obs ${this.obstacles.length} · itv ${this.interactives.length} · goal ${this.goals.length} · items ${[...this.runItems].join(',') || '—'} · cp ${this.completedCheckpoints}${this.pitStopOpen ? ' PIT' : ''}${this.coinDoublerActive ? ' ×2' : ''}${buffSummary ? ` · buffs ${buffSummary}` : ''}${comboSummary}${missileActive ? ' MISSILE' : ''}${dailyTag}`
  }

  private handleTap(x: number, y: number): void {
    if (this.checkpointTransition) return
    if (this.dead) {
      if (this.retryReady) this.retry()
      return
    }
    // No GUIDED MISSILE o toque pressionado é steering, nunca chute/estilingue.
    if (this.guidedMissileActive()) return
    if (this.serveMode) {
      this.handleServeTap(x, y)
      return
    }
    // O Aimed Shot é powerup: beginAim/fireAim não passam por aqui e seguem
    // disponíveis na exaustão, sem gastar estamina. Aqui só há chute normal.
    // Safeguard (Opção B): na faixa de emergência (>=70%) a exaustão não bloqueia.
    if (this.stamina.exhausted && !isEmergencySave(this.screenYRatio())) {
      this.onBlockedTap()
      return
    }
    this.bufferedTap = null

    const result = this.computeTapKick(x, y)
    if (result.kind === 'whiff') {
      if (result.reason === 'miss') {
        audio.play('whiff')
        this.registerWhiff()
        this.showMiss(x, y)
      } else {
        // Toque um pouco antes do ápice: guarda por um instante em vez de perder.
        this.bufferTap(x, y, false)
      }
      return
    }

    this.applyKick(result, x, y)
  }

  /**
   * Toque normal durante a exaustão: não compute chute, não registra whiff,
   * não quebra streak e não gasta Chutão. Só feedback — a própria barra já
   * mostra `EXHAUSTED` e a tela está cinza.
   */
  private onBlockedTap(): void {
    this.staminaBar.bump()
    this.updateStaminaUi()
    this.announceExhausted()
    audio.play('ui', { pitch: 0.4, volume: 0.5 })
  }

  /** Guarda o toque para disparar no instante em que a bola fica chutável. */
  private bufferTap(x: number, y: number, aimed: boolean): void {
    this.bufferedTap = {
      x,
      y,
      until: this.time.now + TUNING.kick.apexBufferMs,
      aimed,
    }
    audio.play('ui', { pitch: 0.7, volume: 0.22 })
  }

  private resolveBufferedTap(): void {
    if (this.checkpointTransition) return
    if (this.guidedMissileActive()) {
      this.bufferedTap = null
      return
    }
    const buffered = this.bufferedTap
    if (!buffered) return

    if (this.time.now > buffered.until) {
      this.bufferedTap = null
      return
    }

    // O toque guardado era para abrir a mira: não passa pela curva de chute
    // (nem consome Chutão) antes de armar o estilingue.
    if (buffered.aimed && this.aimedArmed) {
      const touch = { ...this.ball, r: this.touchRadius() }
      if (!isInsideBall(touch, { x: buffered.x, y: buffered.y })) {
        this.bufferedTap = null
        return
      }
      if (this.ball.vy < -TUNING.kick.apexTolerance) return
      this.bufferedTap = null
      this.beginAim(buffered.x, buffered.y)
      return
    }

    // Exaustão descarta o toque guardado antes de qualquer compute (logo, sem
    // whiff, sem quebra de streak e sem consumo de Chutão) — exceto na faixa
    // de emergência do safeguard, onde o chute é liberado.
    if (this.stamina.exhausted && !isEmergencySave(this.screenYRatio())) {
      this.bufferedTap = null
      this.onBlockedTap()
      return
    }

    const result = this.computeTapKick(buffered.x, buffered.y)
    if (result.kind !== 'kick') {
      // Se a bola se afastou do toque guardado, desiste em vez de chutar longe.
      if (result.reason === 'miss') this.bufferedTap = null
      return
    }

    this.bufferedTap = null
    this.applyKick(result, buffered.x, buffered.y)
  }

  /** Queda desde o ápice; alimenta a curva de força do próximo chute. */
  private fallDistance(): number {
    return Math.max(0, this.ball.y - this.arcApexY)
  }

  private applyKick(result: KickResult, tapX: number, tapY: number): void {
    const now = this.time.now
    const screenYRatio = this.screenYRatio()
    // CLUTCH!: avaliado no instante do toque, com a bola ainda em queda (antes
    // de o chute inverter `vy`).
    const clutchKick = isClutchZone(screenYRatio, this.ball.vy)
    // Última barreira: handleTap/resolveBufferedTap já checam a exaustão antes
    // do compute, então um blocked aqui não pode ter gasto o Chutão.
    const spend = this.stamina.spendKick(screenYRatio)
    if (spend.blocked) {
      this.staminaBar.bump()
      this.updateStaminaUi()
      return
    }
    this.updateStaminaUi()
    // O chute que zerou a barra ainda é aplicado; a exaustão começa depois.
    if (spend.justExhausted) this.startExhaustion()

    // Um chute normal encerra o "voo do Aimed" do SNIPER SHOT.
    this.sniperFlightActive = false
    this.sniperFlightBonusClaimed = false
    this.ball.vx = result.vx
    this.ball.vy = result.vy
    this.showKickDirection(this.ball.vx, this.ball.vy)
    // Marca visual de "onde bati": usa o ponto do toque que originou o chute.
    this.touchMark.show(this.ball.x, this.ball.y, tapX, tapY, this.ball.r)
    this.noteKick(result.power)
    this.ballSpin.residual = kickSpin(result.offset, result.power)
    this.arcApexY = this.ball.y
    this.lastArc(result.arcTime, result.power)

    if (!this.started) this.markStarted()
    this.registerCleanKick(result.perfect)

    const power = result.power
    const streakPitch = kickPitchForStreak(this.streak.count)
    if (spend.emergencySave) {
      // Safeguard: `save` (chute abafado/distinto) substitui o som principal
      // do chute; no PERFECT o brilho de `perfect` ainda entra por cima, mais
      // baixo, para não perder a leitura de precisão.
      audio.play('save', { pitch: streakPitch, volume: 0.9 })
      if (result.perfect) audio.play('perfect', { pitch: streakPitch, volume: 0.55 })
      this.popLabel('SAVE!', POPUP_BASE_COLORS.save, true, 108)
    } else {
      audio.play(result.perfect ? 'perfect' : 'kick', {
        pitch: (result.perfect ? 1 : 0.9 + power * 0.16) * streakPitch,
        volume: 0.7 + power * 0.3,
      })
    }

    // Bônus de estilo (VOLLEY! tem prioridade sobre BANK!; consumo único).
    const style = this.styleBonus.consumeKick(now)
    if (style === 'volley') {
      this.runStats.volleys += 1
      this.addCoins(TUNING.style.volleyCoins)
      this.popLabel('VOLLEY!', POPUP_BASE_COLORS.volley, true, 192)
      audio.play('volley')
    } else if (style === 'bank') {
      this.runStats.bankShots += 1
      this.addCoins(TUNING.style.bankCoins)
      this.popLabel('BANK!', POPUP_BASE_COLORS.bank, true, 192)
      audio.play('bank')
    }

    // CLUTCH!: zona de risco nos últimos 20% da tela, com a bola em queda.
    if (clutchKick) {
      this.runStats.clutchKicks += 1
      const clutchMultiplier =
        this.daily?.modifierId === 'mega_clutch' ? MEGA_CLUTCH_MULTIPLIER : 1
      this.addCoins(TUNING.clutch.bonusCoins * clutchMultiplier)
      // Hit-stop extra somado ao do PERFECT (se houver neste mesmo chute).
      this.hitStopUntil = Math.max(this.hitStopUntil, now) + TUNING.clutch.extraHitStopMs
      this.popLabel('CLUTCH!', POPUP_BASE_COLORS.clutch, true, 150)
      this.burst(this.ball.x, this.ball.y, PALETTE.gold, 8)
      this.burst(this.ball.x, this.ball.y, PALETTE.cream, 5)
    }

    this.cameras.main.shake(50 + 40 * power, TUNING.fx.shakeKick * (0.5 + power))
    this.tweens.add({
      targets: this.ballView,
      scaleX: 1.1 + 0.12 * power,
      scaleY: 0.9 - 0.12 * power,
      duration: 60 + 30 * power,
      yoyo: true,
      ease: 'Quad.out',
    })
    this.checkMissions()
  }

  /** Um aviso por exaustão, nunca um `EXHAUSTED` a cada toque bloqueado. */
  private announceExhausted(): void {
    if (this.exhaustionAnnounced) return
    this.exhaustionAnnounced = true
    this.popLabel('EXHAUSTED', CSS_PALETTE.danger, false, 46)
  }

  private startExhaustion(): void {
    this.announceExhausted()
    if (this.exhaustionOverlayActive) return
    this.exhaustionOverlayActive = true
    this.tweens.killTweensOf(this.exhaustOverlay)
    this.exhaustOverlay.setVisible(true)
    this.tweens.add({
      targets: this.exhaustOverlay,
      alpha: { from: this.exhaustOverlay.alpha, to: 0.36 },
      duration: 180,
      ease: 'Quad.out',
    })
    audio.play('damp', { pitch: 0.7, volume: 0.6 })
  }

  private endExhaustion(): void {
    this.exhaustionOverlayActive = false
    this.exhaustionAnnounced = false
    this.tweens.killTweensOf(this.exhaustOverlay)
    this.tweens.add({
      targets: this.exhaustOverlay,
      alpha: 0,
      duration: 220,
      ease: 'Quad.out',
      onComplete: () => this.exhaustOverlay.setVisible(false),
    })
  }

  /** Reflete a recarga mesmo durante Aimed/hitstop e detecta as transições. */
  private updateStaminaUi(): void {
    this.staminaBar.set(this.stamina.ratio, this.stamina.exhausted, this.time.now)
    if (this.stamina.exhausted && !this.exhaustionOverlayActive) this.startExhaustion()
    else if (!this.stamina.exhausted && this.exhaustionOverlayActive) this.endExhaustion()
  }

  private lastArc(arcTime: number, power: number): void {
    DEBUG_STATE.lastKickArc = arcTime
    DEBUG_STATE.lastKickPower = power * 100
  }

  private registerCleanKick(perfect: boolean): void {
    // W9.2: Adrenaline soma +2 no streak por chute limpo.
    const kick = this.streak.registerKick(
      adrenalineStreakStep(1, this.adrenalineActive()),
    )
    this.runStats.maxStreak = Math.max(this.runStats.maxStreak, this.streak.count)
    if (perfect) {
      this.chapterStats.perfects += 1
      this.runStats.perfects += 1
      // BULLET TIME (W9.3): cada Perfect no combo rende +2 moedas extras.
      if (this.comboActive('bulletTime')) {
        const bonus = this.addCoins(TUNING.combo.bulletTimeBonusCoins)
        if (bonus > 0) this.burst(this.ball.x, this.ball.y, PALETTE.amber, 5)
      }
    }
    this.updateStreakHud()

    if (kick.label) {
      this.popLabel(kick.label, this.labelColor(kick.label), kick.label === 'ON FIRE', 92)
      audio.play(kick.label === 'ON FIRE' ? 'fever' : 'streakUp')
    }
    if (kick.feverStarted) this.startFever()
    if (perfect) {
      this.hitStopUntil = this.time.now + TUNING.fx.hitStopMs
      this.showPerfect()
    }
    this.checkMissions()
  }

  private registerWhiff(): void {
    this.chapterStats.whiffs += 1
    if (this.streak.count === 0) return
    if (this.streakSaverArmed) {
      this.streakSaverArmed = false
      this.consumableBar.refresh(this.barItems())
      this.consumableBar.setArmed('streak', false)
      this.popLabel('STREAK SAFE', CSS_PALETTE.fever, false, 62)
      audio.play('fever', { pitch: 1.4, volume: 0.5 })
      this.burst(this.ball.x, this.ball.y, PALETTE.fever, 6)
      return
    }
    this.streak.registerWhiff()
    this.updateStreakHud()
  }

  private updateStreakHud(): void {
    const count = this.streak.count
    if (count === 0) {
      this.streakText.setText('')
      this.streakBar.clear()
      return
    }
    const tier = labelForCount(count)
    const boost = kickBoostFor(count) * 100
    this.streakText.setColor(tier ? this.labelColor(tier) : toCss(this.currentTheme().hudInkDim))
    this.streakText.setText(
      tier
        ? `STREAK ${count} · ${tier} · +${boost.toFixed(1)}%`
        : `STREAK ${count} · +${boost.toFixed(1)}%`,
    )
    this.drawStreakBar(count, tier)
  }

  /** Dez pips contínuos, preenchidos até o streak; marcos em 3/6/10. */
  private drawStreakBar(count: number, tier: StreakLabel | null): void {
    const g = this.streakBar
    const theme = this.currentTheme()
    const dark = isDarkScrim(theme.scrimColor)
    const width = 160
    const x = (TUNING.world.width - width) / 2
    const y = 76
    const color = tier
      ? tier === 'ON FIRE'
        ? dark
          ? 0xffb05c
          : 0xd9661a
        : theme.hudAccent
      : theme.hudInkDim
    const filled = Math.min(10, Math.max(0, count))

    g.clear()
    g.fillStyle(theme.hudInk, 0.12)
    g.fillRoundedRect(x, y, width, 4, 2)
    if (filled > 0) {
      g.fillStyle(color, 0.95)
      g.fillRoundedRect(x, y, (width * filled) / 10, 4, 2)
    }
    g.lineStyle(1, theme.hudInk, 0.2)
    for (const mark of [3, 6, 10]) {
      const tickX = x + (width * mark) / 10
      g.lineBetween(tickX, y - 2, tickX, y + 6)
    }
  }

  private labelColor(label: StreakLabel): string {
    const theme = this.currentTheme()
    const dark = isDarkScrim(theme.scrimColor)
    if (label === 'ON FIRE') return dark ? '#ffb05c' : CSS_PALETTE.fever
    if (label === 'GREAT') return dark ? '#ffd66b' : CSS_PALETTE.ball
    return toCss(theme.hudAccent)
  }

  private showPerfect(): void {
    this.popLabel('PERFECT', CSS_PALETTE.accent, false, 56)
    this.cameras.main.flash(70, 232, 238, 252)
    this.burst(this.ball.x, this.ball.y, PALETTE.accent, 8)
  }

  /**
   * Inicia o Fever por `streak.feverMs`. `extend = true` (FEVER SHOT já ativo)
   * soma a duração a partir do fim atual em vez de encurtar o tempo restante.
   */
  private startFever(extend = false): void {
    const now = this.time.now
    const base = extend ? Math.max(now, this.feverUntil) : now
    this.feverUntil = base + TUNING.streak.feverMs
    this.feverHudAt = 0
    this.feverAura.setVisible(true)
    this.feverAuraInner.setVisible(true)
    this.feverVignette.setActive(true)
    this.feverText.setVisible(true)
    this.popLabel('FEVER!', CSS_PALETTE.fever, true, 132)
    this.cameras.main.flash(120, 255, 159, 67)
    audio.play('fever')
  }

  private updateFever(): void {
    const now = this.time.now
    const active = this.feverUntil > now
    this.feverVignette.update(active, now)

    if (active) {
      const pulse = feverAuraPulse(now)
      this.feverAura
        .setVisible(true)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(pulse.outerAlpha)
        .setScale(pulse.scale)
      this.feverAuraInner
        .setVisible(true)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(pulse.innerAlpha)
        .setScale(pulse.scale)
      if (now >= this.feverHudAt) {
        this.feverHudAt = now + 100
        const seconds = Math.ceil((this.feverUntil - now) / 1000)
        this.feverText.setText(`FEVER x${TUNING.streak.coinMultiplier} ${seconds}s`)
      }
      return
    }

    if (this.feverUntil !== 0) {
      this.feverUntil = 0
      this.feverAura.setVisible(false)
      this.feverAuraInner.setVisible(false)
      this.feverText.setVisible(false)
    }
  }

  /**
   * Faixa CLUTCH! na borda inferior + SFX de tensão único ao entrar na zona
   * (reseta quando a bola sobe ou sai dos 80%, sem spam).
   */
  private updateClutchZone(): void {
    if (this.dead) return
    const ratio = this.screenYRatio()
    const inZone = isClutchZone(ratio, this.ball.vy)
    if (inZone && !this.clutchInZone) {
      this.clutchInZone = true
      audio.play('clutchZone')
    } else if (!inZone) {
      this.clutchInZone = false
    }
    this.clutchZone.update(ratio, this.ball.vy, this.time.now)
    this.deathLine.update(ratio, this.ball.vy, this.time.now)
  }

  private isFever(): boolean {
    return this.feverUntil > this.time.now
  }

  private updateKickRing(): void {
    if (!FEATURES.kickRing) return

    const kickable = this.ball.vy >= -TUNING.kick.apexTolerance
    if (!kickable) {
      this.kickRing.setVisible(false)
      return
    }
    this.kickRing
      .setVisible(true)
      .setPosition(this.ball.x, this.ball.y)
      .setRotation(this.time.now / 2200)
      .setAlpha(0.55 + 0.35 * Math.sin(this.time.now / 180))
  }

  private updateTrail(): void {
    const speed = Math.hypot(this.ball.vx, this.ball.vy)
    const now = this.time.now
    if (speed < TUNING.trail.spawnMinSpeed || now < this.trailAt) return

    this.trailAt = now + TUNING.trail.spawnIntervalMs
    const ghostIndex = this.trailIndex
    const ghost = this.trail[ghostIndex]
    this.trailIndex = (this.trailIndex + 1) % this.trail.length
    if (!ghost) return

    // Fever: rastro em tons quentes (creme → ouro → âmbar → coral) se sobrepõe
    // ao estilo normal. Fora do Fever, o rastro equipado define cor, raio,
    // alpha, escala e duração; cada disparo reseta o fantasma reutilizado.
    const fever = this.isFever()
    const baseRadius = TUNING.ball.radius * TUNING.trail.ghostRadiusFactor
    this.tweens.killTweensOf(ghost)
    if (fever) {
      const f = TUNING.trail.fever
      ghost
        .setFillStyle(feverTrailTone(ghostIndex), 1)
        .setRadius(baseRadius * f.radiusFactor)
        .setPosition(this.ball.x, this.ball.y)
        .setAlpha(f.alpha)
        .setScale(f.startScale)
        .setVisible(true)
      this.tweens.add({
        targets: ghost,
        alpha: 0,
        scale: f.endScale,
        duration: f.durationMs,
        ease: 'Quad.out',
      })
      return
    }

    const style = this.trailStyle
    ghost
      .setFillStyle(trailColorFor(style, ghostIndex), 1)
      .setRadius(baseRadius * style.radiusFactor)
      .setPosition(this.ball.x, this.ball.y)
      .setAlpha(style.alpha)
      .setScale(style.startScale)
      .setVisible(true)
    this.tweens.add({
      targets: ghost,
      alpha: 0,
      scale: style.endScale,
      duration: style.durationMs,
      ease: 'Quad.out',
    })
  }

  private openPause(): void {
    if (this.dead || this.pitStopOpen || this.checkpointTransition) return
    if (this.scene.isActive('Pause')) return
    if (this.scene.isActive('PitStop')) return
    this.bufferedTap = null
    audio.play('ui')
    // Relógio global: ao retomar, o Clock da cena salta pelo tempo pausado;
    // o handler de RESUME desloca os deadlines para o timer não ser consumido.
    this.pauseStartedAt = this.game.loop.time
    this.scene.launch('Pause')
    this.scene.pause()
  }

  /** Saque pós-Pit-Stop: o 1º toque na bola solta um chute normal (sem whiff). */
  private handleServeTap(x: number, y: number): void {
    if (!this.serveMode || this.dead || this.checkpointTransition) return
    const touch = { ...this.ball, r: this.touchRadius() }
    if (!isInsideBall(touch, { x, y })) return
    // Se a bola estiver subindo no quique do saque, normaliza para a regra
    // normal de chute funcionar; o saque nunca vira whiff.
    if (this.ball.vy < 0) this.ball.vy = 0
    const result = this.computeTapKick(x, y)
    if (result.kind !== 'kick') return
    this.serveMode = false
    this.serveHint?.setVisible(false)
    this.bufferedTap = null
    this.applyKick(result, x, y)
  }

  /**
   * Verifica o próximo marco de 1000 m (B7.3). Em run normal abre o Pit-Stop;
   * no DAILY não abre loja: só fecha a etapa e encerra o Coin Doubler.
   */
  private checkCheckpoint(): boolean {
    if (!this.started || this.dead || this.pitStopOpen) return false
    if (this.checkpointTransition) return false
    const milestone = nextCheckpointMeters(this.completedCheckpoints)
    if (this.meters < milestone) return false
    if (!isPitStopEnabled(this.daily !== null)) {
      this.completedCheckpoints += 1
      this.deactivateCoinDoubler()
      return false
    }
    this.startCheckpointTransition(milestone)
    return true
  }

  /**
   * W9.1 / B9.1.1: inicia a transição suave até o Pit-Stop. Bloqueia novo
   * input de chute/mira e morte, mostra o banner celebratório com flash
   * dourado sutil e um SFX leve de marco; o update desacelera a cena e chama
   * `openPitStop` ao final dos ~550 ms.
   */
  private startCheckpointTransition(milestone: number): void {
    this.checkpointTransition = { milestone, startedAt: this.time.now }
    // Mesma limpeza de input de `openPitStop`, para nenhum chute entrar no meio.
    this.bufferedTap = null
    this.aiming = false
    this.aimTimerStarted = false
    this.aimEndsAt = 0
    this.aimUi.hide()
    this.kickRing.setVisible(false)

    this.showCheckpointBanner(milestone)
    this.cameras.main.flash(180, 255, 206, 120, false)
    audio.play('ring', { pitch: 1.15, volume: 0.55 })
  }

  /** Banner `CHECKPOINT <N>m · PIT STOP` centralizado, com entrada sutil. */
  private showCheckpointBanner(milestone: number): void {
    this.clearCheckpointBanner()
    const { width, height } = TUNING.world
    const container = this.add
      .container(width / 2, height * 0.42)
      .setScrollFactor(0)
      .setDepth(111)
      .setAlpha(0)
      .setScale(0.86)
    const text = this.add
      .text(0, 0, checkpointBannerText(milestone), {
        fontFamily: FONT_SANS,
        fontSize: '22px',
        color: CSS_PALETTE.gold,
        fontStyle: 'bold',
        stroke: CSS_PALETTE.inkNavy,
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
    const plateWidth = Math.min(width - 48, text.width + 48)
    const plate = this.add.graphics()
    plate.fillStyle(PALETTE.inkNavy, 0.82)
    plate.fillRoundedRect(-plateWidth / 2, -26, plateWidth, 52, 12)
    plate.lineStyle(2, PALETTE.gold, 0.85)
    plate.strokeRoundedRect(-plateWidth / 2, -26, plateWidth, 52, 12)
    container.add([plate, text])
    this.checkpointBanner = container
    this.tweens.add({
      targets: container,
      alpha: 1,
      scale: 1,
      duration: TUNING.checkpoint.fadeInMs,
      ease: 'Back.out',
    })
  }

  /** Pausa a Play e abre o Pit-Stop Shop com a carteira já sincronizada. */
  openPitStop(milestone: number): void {
    if (this.pitStopOpen || this.dead) return
    // Chamada direta durante a transição: cancela a transição e segue o fluxo.
    if (this.checkpointTransition) this.clearCheckpointTransition()
    this.pitStopOpen = true
    this.pitStopMilestone = milestone
    this.pitStopCheckpointIndex = this.completedCheckpoints + 1
    this.bufferedTap = null
    this.aiming = false
    this.aimTimerStarted = false
    this.aimEndsAt = 0
    this.aimUi.hide()
    this.kickRing.setVisible(false)
    // A etapa terminou: o Coin Doubler expira junto com o checkpoint.
    this.deactivateCoinDoubler()

    const save = this.registry.get('save') as SaveV1
    const ledger = bankRunCoins(save.totalCoins, this.coins, this.bankedRunCoins)
    this.bankedRunCoins = ledger.bankedRunCoins
    // Base para medir quanto o jogador gastar na loja antes de retomar.
    this.pitStopBankedTotal = ledger.savedTotalCoins
    const nextSave: SaveV1 = { ...save, totalCoins: ledger.savedTotalCoins }
    this.persistSave(nextSave)

    // Relógio global: a cena é pausada, então o delta de pausa é medido em
    // `game.loop.time` ao retomar (o clock da cena congela).
    this.pitStopPausedAt = this.game.loop.time
    audio.play('ui')
    this.scene.launch('PitStop', {
      milestone,
      checkpointIndex: this.pitStopCheckpointIndex,
      save: nextSave,
    })
    this.scene.pause()
  }

  /** Chamado pela PitStopScene ao tocar CONTINUE; devolve o controle à Play. */
  resumeFromPitStop(result?: { save?: SaveV1 }): void {
    if (!this.pitStopOpen) return
    this.pitStopOpen = false
    this.completedCheckpoints += 1

    const registrySave = this.registry.get('save') as SaveV1 | undefined
    const save = result?.save ?? registrySave
    if (save && registrySave !== save) this.persistSave(save)

    // Gasto da visita: só compras reduzem `totalCoins`; equip/swap mantêm o
    // saldo e resultam em delta 0. Acumula entre múltiplos Pit-Stops da run e
    // não toca em `bankedRunCoins` (a liquidação do GAME OVER segue intacta).
    if (save) {
      const finalTotal = Number.isFinite(save.totalCoins) ? save.totalCoins : 0
      const deltaSpent = Math.max(0, this.pitStopBankedTotal - finalTotal)
      this.pitStopSpentCoins += deltaSpent
    }
    this.pitStopBankedTotal = 0

    // Repõe a barra com os ativáveis equipados no save atualizado.
    if (save) {
      const equipped = equippedIds(save).filter(isActivatable)
      this.runItems = new Set<ActivatableId>(equipped)
      if (this.chutaoArmed && !this.runItems.has('chutao')) this.chutaoArmed = false
      if (this.streakSaverArmed && !this.runItems.has('streak')) {
        this.streakSaverArmed = false
      }
    }
    this.consumableBar.refresh(this.barItems())
    this.consumableBar.setArmed('chutao', this.chutaoArmed)
    this.consumableBar.setArmed('streak', this.streakSaverArmed)

    // Passivos reavaliados: net vale enquanto houver unidade; coin doubler
    // consome 1 unidade para a próxima etapa (ou desliga se não houver).
    this.netReady = save ? ownedCount(save, 'net') > 0 : false
    this.coinDoublerActive = false
    this.coinDoublerHudAt = 0
    if (
      save &&
      ownedCount(save, 'coin_doubler') > 0 &&
      this.consumePassive('coin_doubler')
    ) {
      this.coinDoublerActive = true
    }
    this.refreshCoinDoublerChip(true)

    // Timers absolutos: desloca todos os deadlines pelo tempo pausado.
    const pausedDelta = Math.max(0, this.game.loop.time - this.pitStopPausedAt)
    this.shiftDeadlines(pausedDelta)
    this.pitStopPausedAt = 0

    // Zera resíduos de chute/mira; a câmera continua coerente (sem pulo).
    this.bufferedTap = null
    this.aiming = false
    this.aimTimerStarted = false
    this.aimEndsAt = 0
    this.aimUi.hide()
    this.kickRing.setVisible(false)
    this.zoom = 1
    this.zoomPhase = 'idle'
    this.shotWide = 0
    this.applyContentZoom()

    // Retomada segura: limpa obstáculos visíveis e coloca a bola na zona alta
    // central em modo saque, com gravidade suave até o primeiro toque.
    this.clearResumeObstacles()
    this.ball.x = TUNING.world.width / 2
    this.ball.y = this.cameraY + 260
    this.ball.vx = 0
    this.ball.vy = 0
    this.arcApexY = this.ball.y
    this.serveMode = true
    this.serveHint?.setVisible(true)

    // A loja é uma pausa: recarrega a estamina para o saque nunca travar.
    this.stamina.reset()
    // `reset()` limpa o flag de Adrenaline; re-sincroniza se o buff continua ativo.
    this.stamina.setAdrenalineActive(this.adrenalineActive())
    this.updateStaminaUi()

    // O mesmo toque do CONTINUE não pode virar chute na Play.
    this.pitStopInputLockUntil = this.game.loop.time + 180
    this.lastWholeMeters = Math.floor(this.meters)
    this.hud.setMeters(this.lastWholeMeters)
    this.syncView()
  }

  /** Desloca deadlines absolutos de buffs/powerups pelo tempo que a Play passou pausada. */
  private shiftDeadlines(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return
    const shift = (value: number): number => (value > 0 ? value + deltaMs : value)
    this.magnetEndsAt = shift(this.magnetEndsAt)
    this.feverUntil = shift(this.feverUntil)
    this.bounceFloorUntil = shift(this.bounceFloorUntil)
    this.sweetUntil = shift(this.sweetUntil)
    this.slowFallUntil = shift(this.slowFallUntil)
    this.coinTrailUntil = shift(this.coinTrailUntil)
    this.wreckingBallUntil = shift(this.wreckingBallUntil)
    this.adrenalineUntil = shift(this.adrenalineUntil)
    this.giantBallUntil = shift(this.giantBallUntil)
    this.aimEndsAt = shift(this.aimEndsAt)
    this.hitStopUntil = shift(this.hitStopUntil)
    this.magnetHudAt = shift(this.magnetHudAt)
    this.bounceFloorHudAt = shift(this.bounceFloorHudAt)
    this.sweetHudAt = shift(this.sweetHudAt)
    this.featherHudAt = shift(this.featherHudAt)
    this.feverHudAt = shift(this.feverHudAt)
    this.coinDoublerHudAt = shift(this.coinDoublerHudAt)
    this.coinTrailHudAt = shift(this.coinTrailHudAt)
    this.wreckingBallHudAt = shift(this.wreckingBallHudAt)
    this.adrenalineHudAt = shift(this.adrenalineHudAt)
    this.giantBallHudAt = shift(this.giantBallHudAt)
    // W9.3: deadlines dos combos e estado temporal do míssil/trail pausam junto.
    for (const id of COMBO_IDS) {
      const endsAt = this.comboEndsAt[id]
      if (endsAt !== undefined) this.comboEndsAt[id] = shift(endsAt)
    }
    this.comboHudAt = shift(this.comboHudAt)
    this.guidedMissileTrailAt = shift(this.guidedMissileTrailAt)
    this.lastPinballBounceAt = shift(this.lastPinballBounceAt)
    this.trailAt = shift(this.trailAt)
    this.fillerAt = shift(this.fillerAt)
    // Último spawn do Coin Trail usa o mesmo relógio da cena.
    if (Number.isFinite(this.coinTrailLastSpawnAt)) {
      this.coinTrailLastSpawnAt += deltaMs
    }
    if (this.bufferedTap) this.bufferedTap.until = shift(this.bufferedTap.until)
  }

  /** Remove obstáculos da área visível/abaixo para o saque não morrer de surpresa. */
  private clearResumeObstacles(): void {
    const clearBelow = this.cameraY - TUNING.obstacle.despawnMargin
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = this.obstacles[i]
      if (!obstacle) continue
      if (obstacle.bounds.bottom >= clearBelow) {
        obstacle.destroy()
        this.obstacles.splice(i, 1)
      }
    }
  }

  /** True durante a transição de checkpoint (W9.1 / B9.1.1); observável por smoke. */
  get checkpointTransitionActive(): boolean {
    return this.checkpointTransition !== null
  }

  /** Snapshot estável do estado do Pit-Stop para smoke/verificação. */
  getPitStopSnapshot(): {
    pitStopOpen: boolean
    completedCheckpoints: number
    bankedRunCoins: number
    coinDoublerActive: boolean
    pitStopMilestone: number
    pitStopCheckpointIndex: number
    pitStopSpentCoins: number
    nextMilestone: number
    serveMode: boolean
    meters: number
    coins: number
  } {
    return {
      pitStopOpen: this.pitStopOpen,
      completedCheckpoints: this.completedCheckpoints,
      bankedRunCoins: this.bankedRunCoins,
      coinDoublerActive: this.coinDoublerActive,
      pitStopMilestone: this.pitStopMilestone,
      pitStopCheckpointIndex: this.pitStopCheckpointIndex,
      pitStopSpentCoins: this.pitStopSpentCoins,
      nextMilestone: nextCheckpointMeters(this.completedCheckpoints),
      serveMode: this.serveMode,
      meters: this.meters,
      coins: this.coins,
    }
  }

  /**
   * Snapshot estável dos buffs + estado de combos (W9.3) + raio/escala
   * efetivos da bola, para o smoke/verificação. `now` é o relógio da cena
   * usado nos remainingMs.
   */
  getPowerupSnapshot(): {
    now: number
    coinTrail: boolean
    coinTrailRemainingMs: number
    wreckingBall: boolean
    wreckingBallRemainingMs: number
    adrenaline: boolean
    adrenalineRemainingMs: number
    giantBall: boolean
    giantBallRemainingMs: number
    ballRadius: number
    ballBaseRadius: number
    ballVisualScale: number
    ballTargetScale: number
    staminaRatio: number
    staminaExhausted: boolean
    staminaAdrenaline: boolean
    streak: number
    /** W9.3: id do combo principal (ordem do catálogo) ou null. */
    combo: ComboId | null
    /** W9.3: nome in-game do combo principal (ex.: `GOLDEN VACUUM`) ou null. */
    comboName: string | null
    comboRemainingMs: number
    comboDurationMs: number
    /** W9.3: todos os combos ativos (deadline > now), na ordem do catálogo. */
    activeCombos: ComboId[]
    guidedMissile: boolean
    guidedMissileRemainingMs: number
    guidedMissileSteering: boolean
    /** SNIPER SHOT: voo do Aimed marcado (combo ativo) ainda em curso. */
    sniperFlight: boolean
    /** W9.3 / B9.3.3: ×2 em runs DAILY, 1 fora delas. */
    dailyCoinMultiplier: number
    discoveredCombos: ComboId[]
  } {
    const now = this.time.now
    const coinTrailRemainingMs = Math.max(0, this.coinTrailUntil - now)
    const wreckingBallRemainingMs = Math.max(0, this.wreckingBallUntil - now)
    const adrenalineRemainingMs = Math.max(0, this.adrenalineUntil - now)
    const giantBallRemainingMs = Math.max(0, this.giantBallUntil - now)
    const activeComboList = COMBO_IDS.filter((id) =>
      isComboActive(this.comboEndsAt[id] ?? 0, now),
    )
    const primary = primaryCombo(activeComboList, this.comboEndsAt, now)
    const primaryDef = primary ? getComboDef(primary) : undefined
    const comboRemainingMs = primary ? this.remainingComboMs(primary, now) : 0
    const guidedMissile = this.guidedMissileActive(now)
    const guidedMissileRemainingMs = guidedMissile
      ? this.remainingComboMs('guidedMissile', now)
      : 0
    const save = this.registry.get('save') as SaveV1 | undefined
    return {
      now,
      coinTrail: coinTrailRemainingMs > 0,
      coinTrailRemainingMs,
      wreckingBall: wreckingBallRemainingMs > 0,
      wreckingBallRemainingMs,
      adrenaline: adrenalineRemainingMs > 0,
      adrenalineRemainingMs,
      giantBall: giantBallRemainingMs > 0,
      giantBallRemainingMs,
      ballRadius: this.ball.r,
      ballBaseRadius: TUNING.ball.radius,
      ballVisualScale: this.ballArt ? this.ballArt.scaleX : 1,
      ballTargetScale: effectiveVisualScale(giantBallRemainingMs > 0),
      staminaRatio: this.stamina.ratio,
      staminaExhausted: this.stamina.exhausted,
      staminaAdrenaline: this.stamina.adrenaline,
      streak: this.streak.count,
      combo: primary,
      comboName: primaryDef?.name ?? null,
      comboRemainingMs,
      comboDurationMs: primary ? comboDurationFor(primary) : 0,
      activeCombos: activeComboList,
      guidedMissile,
      guidedMissileRemainingMs,
      guidedMissileSteering: guidedMissile && this.guidedMissileSteering,
      sniperFlight: this.sniperShotActive(now),
      dailyCoinMultiplier: this.daily ? DAILY_COIN_MULTIPLIER : 1,
      discoveredCombos: [...(save?.discoveredCombos ?? [])],
    }
  }

  /**
   * Atalho de debug/smoke: ativa um dos 4 buffs pelo mesmo fluxo do pickup
   * (renovação, popup, aura, HUD e timers). Devolve false fora desses kinds.
   */
  debugActivatePowerup(
    kind: 'coinTrail' | 'wreckingBall' | 'adrenaline' | 'giantBall',
  ): boolean {
    if (kind === 'coinTrail') {
      this.activateCoinTrail()
      return true
    }
    if (kind === 'wreckingBall') {
      this.activateWreckingBall()
      return true
    }
    if (kind === 'adrenaline') {
      this.activateAdrenaline()
      return true
    }
    if (kind === 'giantBall') {
      this.activateGiantBall()
      return true
    }
    return false
  }

  /**
   * Atalho de debug/smoke (W9.3): ativa os dois participantes do par pelo
   * fluxo normal (pickup) e roda o motor de combos no mesmo tick, devolvendo
   * `true` se o combo ficou ativo. `GUIDED MISSILE` consome o Aimed armado e
   * entra em modo míssil por 5 s. Devolve false para id inválido ou run morta.
   */
  debugActivateCombo(comboId: ComboId): boolean {
    if (this.dead || !isComboId(comboId)) return false
    const combo = getComboDef(comboId)
    if (!combo) return false

    for (const participant of combo.pair) {
      switch (participant) {
        case 'aimed':
          this.aimedArmed = true
          this.powerupHud.setAimed(true)
          break
        case 'magnet':
          this.activateMagnet()
          break
        case 'bounceFloor':
          this.activateBounceFloor()
          break
        case 'sweet':
          this.activateSweet()
          break
        case 'feather':
          this.activateFeather()
          break
        case 'coinTrail':
          this.activateCoinTrail()
          break
        case 'wreckingBall':
          this.activateWreckingBall()
          break
        case 'adrenaline':
          this.activateAdrenaline()
          break
        case 'giantBall':
          this.activateGiantBall()
          break
      }
    }
    const now = this.time.now
    this.updateCombos(now)
    return isComboActive(this.comboEndsAt[comboId] ?? 0, now)
  }

  private debugResetBuffs(): void {
    DEBUG_STATE.coinTrailRemaining = 0
    DEBUG_STATE.wreckingBallRemaining = 0
    DEBUG_STATE.adrenalineRemaining = 0
    DEBUG_STATE.giantBallRemaining = 0
    DEBUG_STATE.ballRadius = TUNING.ball.radius
    DEBUG_STATE.ballScale = 1
    DEBUG_STATE.combo = '—'
    DEBUG_STATE.comboRemaining = 0
    DEBUG_STATE.guidedMissile = false
  }

  /** Ajusta cor e contorno do popup para o regime claro/escuro de `themeAt(meters)`. */
  private preparePopColors(color: string): { fill: string; stroke: string } {
    const dark = isDarkScrim(themeAt(this.meters).scrimColor)
    return popColors(color, dark)
  }

  private popLabel(
    text: string,
    color: string,
    big: boolean,
    offsetY: number,
    durationMs = 900,
  ): void {
    const { fill, stroke } = this.preparePopColors(color)
    const label = this.add
      .text(this.ball.x, this.ball.y - offsetY, text, {
        fontFamily: FONT_SANS,
        fontSize: big ? '30px' : '20px',
        color: fill,
        fontStyle: 'bold',
        stroke,
        strokeThickness: big ? 5 : 4,
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)
      .setDepth(110)

    // Popups do mesmo chute (PERFECT/SAVE!/CLUTCH!/VOLLEY!/BANK!) empilham
    // acima uns dos outros em vez de se sobrepor.
    const now = this.time.now
    const duration = Number.isFinite(durationMs) ? Math.max(1, durationMs) : 900
    this.popupStack = this.popupStack.filter((entry) => now - entry.at < entry.duration)
    const height = label.height
    let stackedOffset = offsetY
    let collided = true
    while (collided) {
      collided = false
      for (const entry of this.popupStack) {
        const minGap = (height + entry.height) / 2 + 8
        if (Math.abs(stackedOffset - entry.offsetY) < minGap) {
          stackedOffset = entry.offsetY + minGap
          collided = true
        }
      }
    }
    label.setPosition(this.ball.x, this.ball.y - stackedOffset)
    this.popupStack.push({ offsetY: stackedOffset, height, at: now, duration })

    this.tweens.add({
      targets: label,
      y: label.y - 70,
      alpha: 0,
      scale: 1.12,
      duration,
      ease: 'Quad.out',
      onComplete: () => label.destroy(),
    })
  }

  private showMiss(x: number, y: number): void {
    const ring = this.add
      .circle(x, y, 16, PALETTE.danger, 0)
      .setStrokeStyle(2, PALETTE.danger, 0.6)
      .setDepth(110)
    this.tweens.add({
      targets: ring,
      scale: 2.4,
      alpha: 0,
      duration: 280,
      ease: 'Quad.out',
      onComplete: () => ring.destroy(),
    })
  }

  private burst(x: number, y: number, color: number, count: number): void {    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2
      const piece = this.add.circle(x, y, 3, color, 0.9).setDepth(110)
      this.tweens.add({
        targets: piece,
        x: x + Math.cos(angle) * 74,
        y: y + Math.sin(angle) * 74,
        alpha: 0,
        scale: 0.4,
        duration: 430,
        ease: 'Quad.out',
        onComplete: () => piece.destroy(),
      })
    }
  }

  private die(): void {
    if (this.dead) return
    // W9.1 / B9.1.1: durante a transição de checkpoint a morte é bloqueada
    // (o Pit-Stop precisa abrir com a run intacta).
    if (this.checkpointTransition) return
    this.clearCheckpointTransition()
    this.barrierRepeatState = EMPTY_BARRIER_REPEAT_STATE
    // Rede de proteção: só vale depois de a run ter começado. Se o jogador
    // nunca tocou, não gasta o consumível.
    if (this.netReady && this.started) {
      this.saveWithNet()
      return
    }
    this.dead = true
    // B2.0: some com a bola, o rastro e todos os marcadores no instante da morte
    // (zero halo preso na borda inferior durante os 900 ms até o GAME OVER).
    this.tweens.killTweensOf(this.ballView)
    this.ballView.setVisible(false)
    for (const ghost of this.trail) {
      this.tweens.killTweensOf(ghost)
      ghost.setVisible(false).setAlpha(0)
    }
    this.touchMark.destroy()
    this.clutchInZone = false
    this.clutchZone.setVisible(false)
    this.deathLine.setVisible(false)
    this.feverVignette.setActive(false)
    this.bestLine.setVisible(false)
    // Morte/retry não herdam zoom nem fase do chute anterior.
    this.zoom = 1
    this.zoomPhase = 'idle'
    this.shotWide = 0
    this.applyContentZoom()
    this.aiming = false
    this.bufferedTap = null
    this.serveMode = false
    this.serveHint?.setVisible(false)
    this.pitStopOpen = false
    this.aimedArmed = false
    this.magnetEndsAt = 0
    this.clearMagnetLatches()
    this.aimUi.hide()
    this.powerupHud.setAimed(false)
    this.powerupHud.setMagnet(false, 0, this.magnetDurationMs)
    this.powerupHud.setBounceFloor(false, 0, TUNING.powerup.bounceFloorDurationMs)
    this.powerupHud.setSweet(false, 0, TUNING.powerup.sweetDurationMs)
    this.powerupHud.setFeather(false, 0, TUNING.powerup.featherDurationMs)
    this.powerupHud.setCoinDoubler(false, 0, TUNING.checkpoint.intervalMeters)
    this.powerupHud.setCoinTrail(false, 0, TUNING.powerup.coinTrailDurationMs)
    this.powerupHud.setWreckingBall(false, 0, TUNING.powerup.wreckingBallDurationMs)
    this.powerupHud.setAdrenaline(false, 0, TUNING.powerup.adrenalineDurationMs)
    this.powerupHud.setGiantBall(false, 0, TUNING.powerup.giantBallDurationMs)
    this.powerupHud.setCombo(false, 0, TUNING.combo.durationMs)
    this.comboEndsAt = {}
    this.activeCombos = []
    this.clearComboBanner()
    this.guidedMissileSteering = false
    this.guidedMissileTrailAt = 0
    this.sniperFlightActive = false
    this.sniperFlightBonusClaimed = false
    this.goldenVacuumCoins = new WeakMap<object, number>()
    this.titanBonusAt = new WeakMap<object, number>()
    this.comboHudAt = 0
    this.comboHudCombo = null
    this.lastPinballBounceAt = Number.NEGATIVE_INFINITY
    this.coinDoublerActive = false
    this.coinDoublerHudAt = 0
    this.magnetAura.setVisible(false)
    this.bounceFloorUntil = 0
    this.bounceFloorHudAt = 0
    this.sweetUntil = 0
    this.slowFallUntil = 0
    this.coinTrailUntil = 0
    this.coinTrailHudAt = 0
    this.coinTrailLastSpawnAt = Number.NEGATIVE_INFINITY
    this.wreckingBallUntil = 0
    this.wreckingBallHudAt = 0
    this.adrenalineUntil = 0
    this.adrenalineHudAt = 0
    this.giantBallUntil = 0
    this.giantBallHudAt = 0
    this.coinTrailAura.setVisible(false)
    this.wreckingBallAura.setVisible(false)
    this.adrenalineAura.setVisible(false)
    this.giantBallAura.setVisible(false)
    this.tweens.killTweensOf(this.ballArt)
    this.ballArt.setScale(1)
    this.giantBallVisualActive = false
    this.ball.r = TUNING.ball.radius
    this.debugResetBuffs()
    this.sweetMarker.setVisible(false)
    this.consumableBar.refresh([])
    this.chutaoArmed = false
    this.streakSaverArmed = false
    this.feverUntil = 0
    this.feverAura.setVisible(false)
    this.feverAuraInner.setVisible(false)
    this.feverText.setVisible(false)
    this.hitStopUntil = 0
    this.streakText.setVisible(false)
    this.streakBar.clear()
    this.chapterHud.hide()
    this.hud.setVisible(false)
    this.tweens.killTweensOf(this.paceText)
    this.paceText.setVisible(false).setAlpha(0)
    if (this.dailyBanner) {
      this.tweens.killTweensOf(this.dailyBanner)
      this.dailyBanner.setVisible(false).setAlpha(0)
    }
    this.pauseZone.setVisible(false)
    this.pauseZone.disableInteractive()
    this.pauseIcon.setVisible(false)
    this.buildLabel.setVisible(false)
    this.hint?.setVisible(false)
    this.hint = undefined
    this.kickRing.setVisible(false)
    // Exaustão não acompanha a bola morta; o retry reconstrói a cena.
    this.staminaBar.setVisible(false)
    this.tweens.killTweensOf(this.exhaustOverlay)
    this.exhaustOverlay.setVisible(false).setAlpha(0)
    this.exhaustionOverlayActive = false
    this.exhaustionAnnounced = false
    this.stamina.reset()
    audio.play('death')
    this.cameras.main.shake(180, 0.006)
    const save = this.registry.get('save') as SaveV1
    if (!this.started) {
      // Morte sem primeiro chute: o delta do GAME OVER compara com o best salvo.
      this.bestAtRunStart = Number.isFinite(save.bestMeters) ? Math.max(0, save.bestMeters) : 0
    }
    const previousBest = Number.isFinite(this.bestAtRunStart)
      ? Math.max(0, this.bestAtRunStart)
      : 0
    this.wasBest = this.started && this.meters > previousBest
    this.persistBest()
    this.time.delayedCall(TUNING.run.deathDelayMs, () => this.showDeath())
  }

  private saveWithNet(): void {
    this.netReady = false
    this.consumePassive('net')
    this.ball.x = TUNING.world.width / 2
    this.ball.y = this.cameraY + TUNING.world.height - TUNING.consumable.netRescueY
    this.ball.vx = 0
    this.ball.vy = -TUNING.consumable.netLaunchSpeed
    this.arcApexY = this.ball.y
    this.bufferedTap = null
    this.popLabel('SAVED!', CSS_PALETTE.accent, true, 90)
    audio.play('fever', { pitch: 1.1, volume: 0.8 })
    this.cameras.main.flash(140, 232, 238, 252)
  }

  private persistBest(): void {
    const save = this.registry.get('save') as SaveV1
    if (!this.started) {
      this.finalBankCoins = save.totalCoins
      return
    }
    const whole = Math.floor(this.meters)

    // Missões (B3.1): resolve o fim da run com os contadores finais. Moedas já
    // pagas ao vivo (`clearedMissionIds`) não são repetidas; `coinsDue` cobre
    // qualquer conclusão ainda não paga. O XP entra em `missions.rankXp` aqui
    // (uma única vez, sem `alreadyPaidXpIds`).
    const resolution = resolveMissions(save.missions, this.missionCounters(), {
      alreadyPaidCoinIds: this.clearedMissionIds,
    })
    this.deathMissionResolution = resolution
    this.deathMissionResults = resolution.evaluated.map((mission) => ({ ...mission }))
    if (resolution.coinsDue > 0) this.addCoins(resolution.coinsDue, false)
    this.missionBonusCoins = resolution.coinsEarned

    const bestMeters = Math.max(save.bestMeters, whole)
    // Carteira sincronizada no Pit-Stop: liquida só o delta ainda não banqueado
    // (sem Pit-Stop, banked = 0 e o delta é a run inteira).
    const totalCoins = save.totalCoins + runCoinsToSettle(this.coins, this.bankedRunCoins)
    this.bankedRunCoins = Math.max(this.bankedRunCoins, this.coins)
    this.finalBankCoins = totalCoins

    // Capítulos: o melhor de cada faixa é o ponto mais alto atingido nela
    // (limitado pelo goal), e a medalha da run é mesclada com a persistida.
    // Checkpoint: capítulos anteriores ao inicial ficam intactos (nenhum best
    // ou medalha é gravado de graça por começar em C2/C3).
    const chapters = { ...(save.chapters ?? {}) }
    for (const chapter of CHAPTERS) {
      if (chapter.start < this.startOffsetMeters) continue
      if (whole < chapter.start) break
      const key = String(chapter.id)
      const previous = chapters[key] ?? { bestMeters: 0, medal: null }
      const reached = Number.isFinite(chapter.goal)
        ? Math.min(whole, chapter.goal)
        : whole
      const medal = betterMedal(
        previous.medal,
        this.chapterMedalsThisRun[chapter.id] ?? null,
      )
      chapters[key] = {
        bestMeters: Math.max(previous.bestMeters, reached),
        medal,
      }
    }

    // Desafio Diário: guarda o melhor score local do dia (nunca sobrescreve
    // com score menor do mesmo dia). A run diária mantém o fluxo normal de
    // best/missões/capítulos desta run; só o início em 0 m e a seed mudam.
    let dailyBest = save.dailyBest ?? null
    if (this.daily) {
      // Mesmo arredondamento de `formatDailyScore`/`sanitizeDailyBest` (inteiro
      // mais próximo) para o BEST do Title bater com o texto compartilhado.
      const score = Number.isFinite(this.meters)
        ? Math.max(0, Math.round(this.meters))
        : 0
      const previousDaily = dailyBest
      const sameDay = previousDaily !== null && previousDaily.date === this.daily.dateKey
      if (!sameDay || previousDaily === null || score > previousDaily.meters) {
        dailyBest = {
          date: this.daily.dateKey,
          meters: score,
          modifierId: this.daily.modifierId,
        }
      }
    }

    const next: SaveV1 = {
      ...save,
      bestMeters,
      totalCoins,
      chapters,
      missions: resolution.missions,
      dailyBest,
    }
    this.registry.set('save', next)
    if (bestMeters > save.bestMeters) this.hud.setBest(bestMeters)
    const store = this.registry.get('saveStore') as SaveStore | undefined
    if (store) void store.save(next)
  }

  /** Próxima conquista da barra: missão pendente mais próxima ou medalha do capítulo. */
  private deathNextGoal(save: SaveV1): { label: string; value: string; ratio: number } {
    const pending = this.deathMissionResults.filter(
      (mission) => !mission.completed && mission.target > 0,
    )
    let chosen: MissionEvaluation | null = null
    let chosenRatio = -1
    for (const mission of pending) {
      const ratio = clamp01(mission.progress / mission.target)
      // Empate mantém a ordem dos slots (o primeiro encontrado vence).
      if (ratio > chosenRatio) {
        chosenRatio = ratio
        chosen = mission
      }
    }
    if (chosen) {
      const shown = Math.min(chosen.target, Math.max(0, Math.floor(chosen.progress)))
      return {
        label: `NEXT GOAL · ${chosen.title}`,
        value: `${shown}/${chosen.target}`,
        ratio: chosenRatio,
      }
    }

    const chapter = chapterAt(this.meters)
    const stats = this.chapterStats
    const medal = this.chapterMedalsThisRun[chapter.id] ?? null
    const finiteGoal = Number.isFinite(chapter.goal) && chapter.goal > chapter.start
    if (finiteGoal) {
      if (!medal) {
        const span = Math.max(1, chapter.goal - chapter.start)
        return {
          label: `NEXT GOAL · C${chapter.id} ${chapter.name} BRONZE`,
          value: `${Math.max(0, Math.floor(this.meters))}/${chapter.goal} m`,
          ratio: clamp01((this.meters - chapter.start) / span),
        }
      }
      const coinGoal = Number.isFinite(chapter.coinGoal) ? Math.max(0, chapter.coinGoal) : 0
      const perfectGoal = Number.isFinite(chapter.perfectGoal)
        ? Math.max(0, chapter.perfectGoal)
        : 0
      if (medal !== 'gold') {
        if (medal === 'bronze' && coinGoal > 0 && stats.coins < coinGoal) {
          return {
            label: `NEXT GOAL · C${chapter.id} ${chapter.name} SILVER`,
            value: `${Math.max(0, Math.floor(stats.coins))}/${coinGoal} coins`,
            ratio: clamp01(stats.coins / coinGoal),
          }
        }
        if (perfectGoal > 0 && stats.perfects < perfectGoal) {
          return {
            label: `NEXT GOAL · C${chapter.id} ${chapter.name} GOLD`,
            value: `${Math.max(0, Math.floor(stats.perfects))}/${perfectGoal} perfects`,
            ratio: clamp01(stats.perfects / perfectGoal),
          }
        }
      }
      return {
        label: `C${chapter.id} ${chapter.name} · GOLD MEDAL`,
        value: 'GOLD',
        ratio: 1,
      }
    }

    const rank = rankProgressForXp(save.missions?.rankXp ?? 0)
    return {
      label: `NEXT GOAL · RANK ${rank.rank}`,
      value: `${rank.xpInRank}/${rank.xpPerRank} XP`,
      ratio: clamp01(rank.progress),
    }
  }

  /** Encurta um texto com reticências para caber em `maxWidth` sem vazar o card. */
  private fitTextWidth(text: Phaser.GameObjects.Text, maxWidth: number): void {
    if (!Number.isFinite(maxWidth) || maxWidth <= 0) return
    if (text.width <= maxWidth) return
    let value = text.text
    while (value.length > 1 && text.width > maxWidth) {
      value = value.slice(0, -1)
      text.setText(`${value.trimEnd()}…`)
    }
  }

  private showDeath(): void {
    if (!this.scene.isActive() || this.deathOverlay) return
    setPageAtmosphere('night')
    const { width, height } = TUNING.world
    const save = this.registry.get('save') as SaveV1
    const layout = TUNING.gameOver.layout
    const isBest = this.wasBest && this.started
    const previousBest = Number.isFinite(this.bestAtRunStart)
      ? Math.max(0, this.bestAtRunStart)
      : 0

    const titleText = isBest ? 'NEW BEST!' : 'GAME OVER'
    const altitudeText = formatMeters(this.meters)
    let deltaText: string
    if (isBest) {
      const gain = Math.max(1, Math.floor(this.meters - previousBest))
      deltaText = `NEW BEST! +${gain} m`
    } else {
      const gap = Math.max(0, Math.ceil(previousBest - this.meters))
      deltaText = `${gap} m from your best!`
    }
    // Resumo financeiro da run (B4): ganho bruto inclui bônus de missão já
    // creditado em `this.coins`; gasto vem do delta de cada Pit-Stop visitado.
    const coinSummary = summarizeRunCoins(this.coins, this.pitStopSpentCoins, this.finalBankCoins)
    const coinsText = formatRunCoinMainLine(coinSummary)
    const coinSublineText = formatRunCoinSubLine(coinSummary)
    const missionBonusText =
      this.missionBonusCoins > 0 ? `+${this.missionBonusCoins} mission bonus` : ''
    const stats = {
      maxStreak: Math.max(
        0,
        Math.floor(Math.max(this.runStats.maxStreak, this.streak.count)),
      ),
      perfects: Math.max(0, Math.floor(this.runStats.perfects)),
      clutch: Math.max(0, Math.floor(this.runStats.clutchKicks)),
    }
    const progress = this.deathNextGoal(save)
    const doneCount = this.deathMissionResults.filter((mission) => mission.completed).length
    const cheapest = cheapestUnownedPrice(save)
    const badgeVisible = cheapest !== null && save.totalCoins >= cheapest
    const isDaily = this.daily !== null
    this.deathCopyResult = ''
    this.deathCopyLabelText = null

    const overlay = this.add.container(0, 0).setDepth(120).setScrollFactor(0)
    this.deathOverlay = overlay
    const dim = this.add
      .rectangle(0, 0, width, height, PALETTE.skyDeep, 1)
      .setOrigin(0)
      .setScrollFactor(0)

    // Brilho quente de fim de tarde no fundo, só decorativo (nada do HUD vaza).
    const decor = this.add.graphics().setScrollFactor(0)
    decor.fillStyle(PALETTE.amber, 0.08)
    decor.fillCircle(width / 2, height + 80, 380)
    decor.fillStyle(PALETTE.gold, 0.05)
    decor.fillCircle(width - 40, 40, 190)
    decor.fillStyle(PALETTE.coral, 0.05)
    decor.fillCircle(20, height - 160, 150)

    const ui = this.add.graphics().setScrollFactor(0)

    // 1) Título + 2) altitude e delta emocional.
    const title = this.add
      .text(width / 2, layout.titleY, titleText, {
        fontFamily: FONT_SANS,
        fontSize: '44px',
        color: isBest ? CSS_PALETTE.gold : CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)
      .setScrollFactor(0)
    const altitude = this.add
      .text(width / 2, layout.altitudeY, altitudeText, {
        fontFamily: FONT_MONO,
        fontSize: '72px',
        color: CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
    const delta = this.add
      .text(width / 2, layout.deltaY, deltaText, {
        fontFamily: FONT_SANS,
        fontSize: '19px',
        color: isBest ? CSS_PALETTE.gold : CSS_PALETTE.amber,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(1.5)
      .setScrollFactor(0)

    // 3) Moedas, resumo do banco, bônus de missão e 3 micro-estatísticas da run.
    const hasSpent = coinSummary.spent > 0
    const coins = this.add
      .text(width / 2, layout.coinsY, coinsText, {
        fontFamily: FONT_MONO,
        fontSize: hasSpent ? '24px' : '28px',
        color: CSS_PALETTE.gold,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(1)
      .setScrollFactor(0)
    fitDeathText(coins, width - layout.marginX * 2)
    const coinSubline = this.add
      .text(width / 2, layout.bankY, coinSublineText, {
        fontFamily: FONT_MONO,
        fontSize: '16px',
        color: hasSpent && coinSummary.net < 0 ? CSS_PALETTE.coral : CSS_PALETTE.amber,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(1)
      .setAlpha(hasSpent ? 1 : 0.8)
      .setScrollFactor(0)
    fitDeathText(coinSubline, width - layout.marginX * 2)
    const bonus = missionBonusText
      ? this.add
          .text(width / 2, layout.bonusY, missionBonusText, {
            fontFamily: FONT_MONO,
            fontSize: '16px',
            color: CSS_PALETTE.amber,
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setLetterSpacing(1)
          .setScrollFactor(0)
      : null

    const statTotal = layout.statWidth * 3 + layout.statGap * 2
    const statLeft = (width - statTotal) / 2
    const statDefs = [
      { label: 'MAX STREAK', value: String(stats.maxStreak) },
      { label: 'PERFECTS', value: String(stats.perfects) },
      { label: 'CLUTCH', value: String(stats.clutch) },
    ]
    const statTexts: Phaser.GameObjects.Text[] = []
    statDefs.forEach((stat, index) => {
      const centerX = statLeft + index * (layout.statWidth + layout.statGap) + layout.statWidth / 2
      statTexts.push(
        this.add
          .text(centerX, layout.statTop + 21, stat.label, {
            fontFamily: FONT_SANS,
            fontSize: '11px',
            color: CSS_PALETTE.cream,
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setLetterSpacing(1.5)
          .setAlpha(0.72)
          .setScrollFactor(0),
        this.add
          .text(centerX, layout.statTop + 44, stat.value, {
            fontFamily: FONT_MONO,
            fontSize: '26px',
            color: CSS_PALETTE.gold,
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setScrollFactor(0),
      )
    })

    // 4) Barra de progresso da próxima conquista.
    const progressLabel = this.add
      .text(layout.marginX, layout.progressLabelY, progress.label, {
        fontFamily: FONT_SANS,
        fontSize: '15px',
        color: CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(1)
      .setScrollFactor(0)
    const progressValue = this.add
      .text(width - layout.marginX, layout.progressLabelY, progress.value, {
        fontFamily: FONT_MONO,
        fontSize: '14px',
        color: CSS_PALETTE.gold,
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
    const progressMaxLabel = width - layout.marginX * 2 - progressValue.width - 16
    this.fitTextWidth(progressLabel, progressMaxLabel)

    // 5) Mini-lista compacta das 3 missões da run.
    const missionsHeader = this.add
      .text(layout.marginX, layout.missionHeaderY, 'MISSIONS', {
        fontFamily: FONT_SANS,
        fontSize: '12px',
        color: CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setLetterSpacing(3)
      .setAlpha(0.72)
      .setScrollFactor(0)
    const missionsDone =
      this.deathMissionResults.length > 0
        ? this.add
            .text(
              width - layout.marginX,
              layout.missionHeaderY,
              `${doneCount}/${this.deathMissionResults.length} DONE`,
              {
                fontFamily: FONT_SANS,
                fontSize: '12px',
                color: doneCount > 0 ? CSS_PALETTE.gold : CSS_PALETTE.cream,
                fontStyle: 'bold',
              },
            )
            .setOrigin(1, 0.5)
            .setLetterSpacing(1.5)
            .setAlpha(doneCount > 0 ? 1 : 0.45)
            .setScrollFactor(0)
        : null

    const missionLeft = layout.marginX
    const missionWidth = width - layout.marginX * 2
    const missionRewardRight = missionLeft + missionWidth - 14
    const missionProgressRight = missionRewardRight - 58
    const missionTitleLeft = missionLeft + 44
    const missionTexts: Phaser.GameObjects.Text[] = []
    const missionRows: {
      completed: boolean
      iconX: number
      centerY: number
      coinX: number
    }[] = []
    const missionView: DeathSummary['missions'] = []
    const emptyMissionText =
      this.deathMissionResults.length === 0
        ? this.add
            .text(width / 2, layout.missionTop + layout.missionHeight / 2, 'NO MISSIONS', {
              fontFamily: FONT_SANS,
              fontSize: '13px',
              color: CSS_PALETTE.cream,
              fontStyle: 'bold',
            })
            .setOrigin(0.5)
            .setLetterSpacing(2)
            .setAlpha(0.65)
            .setScrollFactor(0)
        : null

    this.deathMissionResults.forEach((mission, index) => {
      const rowTop = layout.missionTop + index * (layout.missionHeight + layout.missionGap)
      const centerY = rowTop + layout.missionHeight / 2
      const rewardText = this.add
        .text(missionRewardRight, centerY, `+${mission.reward}`, {
          fontFamily: FONT_MONO,
          fontSize: '14px',
          color: mission.completed ? CSS_PALETTE.gold : CSS_PALETTE.cream,
          fontStyle: 'bold',
        })
        .setOrigin(1, 0.5)
        .setAlpha(mission.completed ? 1 : 0.55)
        .setScrollFactor(0)
      const coinX = missionRewardRight - rewardText.width - 9
      const progressShown = Math.min(mission.target, Math.max(0, Math.floor(mission.progress)))
      const progressText = this.add
        .text(missionProgressRight, centerY, `${progressShown}/${mission.target}`, {
          fontFamily: FONT_MONO,
          fontSize: '13px',
          color: mission.completed ? CSS_PALETTE.gold : CSS_PALETTE.cream,
          fontStyle: 'bold',
        })
        .setOrigin(1, 0.5)
        .setAlpha(mission.completed ? 0.95 : 0.55)
        .setScrollFactor(0)
      // Título não invade o progresso X/Y nem o custo em moedas à direita.
      const titleMaxWidth = Math.max(
        80,
        missionProgressRight - progressText.width - 12 - missionTitleLeft,
      )
      const title = this.add
        .text(missionTitleLeft, centerY, mission.title, {
          fontFamily: FONT_SANS,
          fontSize: '15px',
          color: CSS_PALETTE.cream,
          fontStyle: mission.completed ? 'bold' : 'normal',
        })
        .setOrigin(0, 0.5)
        .setAlpha(mission.completed ? 1 : 0.72)
        .setScrollFactor(0)
      this.fitTextWidth(title, titleMaxWidth)

      const iconX = missionLeft + 23
      missionRows.push({
        completed: mission.completed,
        iconX,
        centerY,
        coinX,
      })
      missionTexts.push(title, progressText, rewardText)
      missionView.push({
        id: mission.id,
        title: mission.title,
        progress: progressShown,
        target: mission.target,
        reward: mission.reward,
        completed: mission.completed,
      })
    })

    // 6) Botões PLAY AGAIN (primário) e SHOP (secundário + badge).
    const playX = width / 2 - layout.playAgainWidth / 2
    const playY = layout.playAgainY - layout.playAgainHeight / 2
    const shopX = width / 2 - layout.shopWidth / 2
    const shopY = layout.shopY - layout.shopHeight / 2
    const playAgainText = this.add
      .text(width / 2, layout.playAgainY, 'PLAY AGAIN', {
        fontFamily: FONT_SANS,
        fontSize: '26px',
        color: CSS_PALETTE.inkNavy,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(2)
      .setScrollFactor(0)
    const shopText = this.add
      .text(width / 2, layout.shopY, 'SHOP', {
        fontFamily: FONT_SANS,
        fontSize: '19px',
        color: CSS_PALETTE.cream,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setLetterSpacing(3)
      .setScrollFactor(0)
    const badgeX = width / 2 + layout.shopWidth / 2 - 6
    const badgeY = layout.shopY - layout.shopHeight / 2 + 4
    const badgeText = badgeVisible
      ? this.add
          .text(badgeX, badgeY - 1, '!', {
            fontFamily: FONT_SANS,
            fontSize: '16px',
            color: CSS_PALETTE.inkNavy,
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setScrollFactor(0)
      : null
    const copyLabelText = isDaily
      ? this.add
          .text(width / 2, layout.copyScoreY, 'COPY SCORE', {
            fontFamily: FONT_SANS,
            fontSize: '14px',
            color: CSS_PALETTE.cream,
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setLetterSpacing(2)
          .setScrollFactor(0)
      : null
    this.deathCopyLabelText = copyLabelText

    // Cards das micro-estatísticas.
    for (let i = 0; i < 3; i += 1) {
      const x = statLeft + i * (layout.statWidth + layout.statGap)
      ui.fillStyle(PALETTE.inkNavy, 0.95)
      ui.fillRoundedRect(x, layout.statTop, layout.statWidth, layout.statHeight, 12)
      ui.lineStyle(1.5, PALETTE.cream, 0.12)
      ui.strokeRoundedRect(x, layout.statTop, layout.statWidth, layout.statHeight, 12)
    }

    // Barra: trilha inkNavy + preenchimento dourado.
    const barX = layout.marginX
    const barY = layout.progressBarY
    const barWidth = width - layout.marginX * 2
    const barHeight = layout.progressBarHeight
    const barRadius = barHeight / 2
    ui.fillStyle(PALETTE.inkNavy, 1)
    ui.fillRoundedRect(barX, barY, barWidth, barHeight, barRadius)
    const ratio = clamp01(progress.ratio)
    if (ratio > 0) {
      const fillWidth = Math.max(barHeight, Math.min(barWidth, ratio * barWidth))
      ui.fillStyle(PALETTE.gold, 1)
      ui.fillRoundedRect(barX, barY, fillWidth, barHeight, Math.min(barRadius, fillWidth / 2))
    }
    ui.lineStyle(1.5, PALETTE.cream, 0.26)
    ui.strokeRoundedRect(barX, barY, barWidth, barHeight, barRadius)

    // Cards das missões + checks procedurais (sem depender de glifo da fonte).
    if (missionRows.length === 0) {
      ui.fillStyle(PALETTE.inkNavy, 0.92)
      ui.fillRoundedRect(missionLeft, layout.missionTop, missionWidth, layout.missionHeight, 10)
      ui.lineStyle(1.2, PALETTE.cream, 0.14)
      ui.strokeRoundedRect(missionLeft, layout.missionTop, missionWidth, layout.missionHeight, 10)
    }
    for (const row of missionRows) {
      const rowTop = row.centerY - layout.missionHeight / 2
      ui.fillStyle(row.completed ? PALETTE.gold : PALETTE.inkNavy, row.completed ? 0.14 : 0.92)
      ui.fillRoundedRect(missionLeft, rowTop, missionWidth, layout.missionHeight, 10)
      ui.lineStyle(
        row.completed ? 1.5 : 1.2,
        row.completed ? PALETTE.gold : PALETTE.cream,
        row.completed ? 0.78 : 0.14,
      )
      ui.strokeRoundedRect(missionLeft, rowTop, missionWidth, layout.missionHeight, 10)
      if (row.completed) {
        ui.fillStyle(PALETTE.gold, 1)
        ui.fillCircle(row.iconX, row.centerY, 9)
        ui.lineStyle(2.4, PALETTE.inkNavy, 1)
        ui.lineBetween(row.iconX - 4, row.centerY, row.iconX - 0.8, row.centerY + 3.2)
        ui.lineBetween(row.iconX - 0.8, row.centerY + 3.2, row.iconX + 4.4, row.centerY - 3.4)
      } else {
        ui.lineStyle(1.6, PALETTE.cream, 0.36)
        ui.strokeCircle(row.iconX, row.centerY, 8)
      }
      ui.fillStyle(PALETTE.gold, row.completed ? 0.95 : 0.5)
      ui.fillCircle(row.coinX, row.centerY, 3.5)
    }

    // Botão primário PLAY AGAIN (placa gold/amber + texto inkNavy).
    ui.fillStyle(PALETTE.amber, 0.55)
    ui.fillRoundedRect(playX, playY + 5, layout.playAgainWidth, layout.playAgainHeight, 18)
    ui.fillStyle(PALETTE.gold, 1)
    ui.fillRoundedRect(playX, playY, layout.playAgainWidth, layout.playAgainHeight, 18)
    ui.lineStyle(2, PALETTE.cream, 0.85)
    ui.strokeRoundedRect(playX, playY, layout.playAgainWidth, layout.playAgainHeight, 18)

    // Botão secundário SHOP (placa teal + badge coral/dourado).
    ui.fillStyle(PALETTE.inkNavy, 0.9)
    ui.fillRoundedRect(shopX, shopY + 4, layout.shopWidth, layout.shopHeight, 14)
    ui.fillStyle(PALETTE.teal, 1)
    ui.fillRoundedRect(shopX, shopY, layout.shopWidth, layout.shopHeight, 14)
    ui.lineStyle(2, PALETTE.cream, 0.6)
    ui.strokeRoundedRect(shopX, shopY, layout.shopWidth, layout.shopHeight, 14)
    if (badgeVisible) {
      ui.fillStyle(PALETTE.coral, 1)
      ui.fillCircle(badgeX, badgeY, layout.badgeRadius)
      ui.lineStyle(2.5, PALETTE.gold, 1)
      ui.strokeCircle(badgeX, badgeY, layout.badgeRadius)
    }

    // Botão COPY SCORE (somente run diária), abaixo do SHOP sem sobrepor.
    const copyX = width / 2 - layout.copyScoreWidth / 2
    const copyY = layout.copyScoreY - layout.copyScoreHeight / 2
    if (copyLabelText) {
      ui.fillStyle(PALETTE.skyDeep, 0.7)
      ui.fillRoundedRect(copyX, copyY + 3, layout.copyScoreWidth, layout.copyScoreHeight, 12)
      ui.fillStyle(PALETTE.inkNavy, 1)
      ui.fillRoundedRect(copyX, copyY, layout.copyScoreWidth, layout.copyScoreHeight, 12)
      ui.lineStyle(2, PALETTE.cream, 0.42)
      ui.strokeRoundedRect(copyX, copyY, layout.copyScoreWidth, layout.copyScoreHeight, 12)
    }

    const allTexts: Phaser.GameObjects.Text[] = [
      title,
      altitude,
      delta,
      coins,
      coinSubline,
      ...(bonus ? [bonus] : []),
      ...statTexts,
      progressLabel,
      progressValue,
      missionsHeader,
      ...(missionsDone ? [missionsDone] : []),
      ...(emptyMissionText ? [emptyMissionText] : []),
      ...missionTexts,
      playAgainText,
      shopText,
      ...(badgeText ? [badgeText] : []),
      ...(copyLabelText ? [copyLabelText] : []),
    ]
    overlay.add([dim, decor, ui, ...allTexts])

    // Zonas de toque: PLAY AGAIN reinicia; SHOP abre a loja. O toque global
    // fora da zona do SHOP continua reiniciando (compatibilidade do smoke).
    const playZone = this.add
      .zone(width / 2, layout.playAgainY, layout.playAgainWidth, layout.playAgainHeight)
      .setScrollFactor(0)
      .setDepth(121)
      .setInteractive({ useHandCursor: true })
    playZone.on('pointerdown', () => {
      if (!this.dead || !this.retryReady) return
      audio.play('ui')
      this.retry()
    })
    const shopZone = this.add
      .zone(width / 2, layout.shopY, layout.shopWidth, layout.shopHeight)
      .setScrollFactor(0)
      .setDepth(121)
      .setInteractive({ useHandCursor: true })
    shopZone.on('pointerup', () => {
      if (!this.retryReady) return
      audio.play('ui')
      this.scene.start('Shop', {})
    })
    if (copyLabelText) {
      const copyZone = this.add
        .zone(width / 2, layout.copyScoreY, layout.copyScoreWidth, layout.copyScoreHeight)
        .setScrollFactor(0)
        .setDepth(121)
        .setInteractive({ useHandCursor: true })
      copyZone.on('pointerup', () => {
        if (!this.dead || !this.retryReady) return
        audio.play('ui')
        void this.copyDailyScore()
      })
    }

    this.deathPlayAgainRect.setTo(
      playX,
      playY,
      layout.playAgainWidth,
      layout.playAgainHeight,
    )
    this.deathShopRect.setTo(shopX, shopY, layout.shopWidth, layout.shopHeight)
    if (copyLabelText) {
      this.deathCopyRect.setTo(
        copyX,
        copyY,
        layout.copyScoreWidth,
        layout.copyScoreHeight,
      )
    } else {
      this.deathCopyRect.setTo(0, 0, 0, 0)
    }
    this.deathBadgeVisible = badgeVisible
    this.deathSummary = {
      title: titleText,
      altitude: altitudeText,
      delta: deltaText,
      isBest,
      coins: coinsText,
      coinSubline: coinSublineText,
      coinSummary,
      missionBonus: missionBonusText,
      stats,
      progress: {
        label: progressLabel.text,
        value: progress.value,
        ratio,
      },
      missions: missionView,
      playAgainLabel: 'PLAY AGAIN',
      shopLabel: 'SHOP',
      badgeVisible,
      daily: isDaily,
      copyLabel: copyLabelText?.text ?? '',
      copyResult: '',
    }
    this.retryReady = true

    if (isBest) {
      this.time.delayedCall(250, () => audio.play('fever', { pitch: 1.2, volume: 0.7 }))
    }
  }

  /** Copia o texto de share da run diária com fallback seguro (sem lançar). */
  private async copyDailyScore(): Promise<boolean> {
    if (!this.daily) return false
    const text = formatDailyScore(this.daily.dateKey, this.meters, this.daily.modifierId)
    let ok = false
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) ok = this.copyTextFallback(text)
    this.deathCopyResult = ok ? 'COPIED!' : 'COPY FAILED'
    this.deathCopyLabelText?.setText(this.deathCopyResult)
    if (this.deathSummary) {
      this.deathSummary.copyLabel = this.deathCopyResult
      this.deathSummary.copyResult = this.deathCopyResult
    }
    return ok
  }

  /** Fallback de clipboard: textarea temporário + execCommand('copy'). */
  private copyTextFallback(text: string): boolean {
    try {
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
        return false
      }
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.top = '0'
      textarea.style.left = '0'
      textarea.style.opacity = '0'
      textarea.style.pointerEvents = 'none'
      document.body.appendChild(textarea)
      try {
        textarea.select()
        textarea.setSelectionRange(0, textarea.value.length)
        return document.execCommand('copy')
      } finally {
        if (textarea.parentNode) textarea.parentNode.removeChild(textarea)
      }
    } catch {
      return false
    }
  }

  private retry(): void {
    if (!this.retryReady) return
    this.retryReady = false
    const daily = this.daily
    this.scene.restart(
      daily
        ? { daily: { dateKey: daily.dateKey, seed: daily.seed, modifierId: daily.modifierId } }
        : {},
    )
  }

  private drawGrid(theme: ChapterTheme): void {
    const { width, height } = TUNING.world
    const spacing = 120
    const strongSpacing = 600
    const g = this.grid
    g.clear()

    const offset = ((this.cameraY % spacing) + spacing) % spacing
    g.lineStyle(1, theme.grid, 0.03)
    for (let y = offset - spacing; y < height; y += spacing) {
      if (y >= 0) g.lineBetween(0, y, width, y)
    }

    const strong = ((this.cameraY % strongSpacing) + strongSpacing) % strongSpacing
    g.lineStyle(1, theme.gridStrong, 0.06)
    for (let y = strong - strongSpacing; y < height; y += strongSpacing) {
      if (y >= 0) g.lineBetween(0, y, width, y)
    }
  }
}
