export interface Vec2 {
  x: number
  y: number
}

/** Bola como o gameplay enxerga: posição, velocidade e raio. */
export interface BallLike extends Vec2 {
  vx: number
  vy: number
  r: number
}

export type EntityKind =
  | 'barrier'
  | 'breakable'
  | 'bird'
  | 'bumper'
  | 'ramp'
  | 'rampDouble'
  | 'wind'
  | 'cloud'
  | 'shutter'
  | 'well'
  | 'coin'
  | 'ring'
  | 'spring'
  | 'pickupMagnet'
  | 'pickupAimed'
  | 'pickupBounceFloor'
  | 'pickupSweet'
  | 'pickupFeather'
  | 'pickupCoinTrail'
  | 'pickupWreckingBall'
  | 'pickupAdrenaline'
  | 'pickupGiantBall'
  | 'goal'

/** Obstáculos que o spawner coloca no caminho. */
export type ObstacleKind =
  | 'barrier'
  | 'breakable'
  | 'bird'
  | 'bumper'
  | 'ramp'
  | 'rampDouble'
  | 'wind'
  | 'cloud'
  | 'shutter'
  | 'well'

/** Interativos do jogo. */
export type InteractiveKind =
  | 'coin'
  | 'ring'
  | 'spring'
  | 'pickupMagnet'
  | 'pickupAimed'
  | 'pickupBounceFloor'
  | 'pickupSweet'
  | 'pickupFeather'
  | 'pickupCoinTrail'
  | 'pickupWreckingBall'
  | 'pickupAdrenaline'
  | 'pickupGiantBall'

export interface InteractiveSpawn {
  kind: InteractiveKind
  x: number
  y: number
  /** Variação visual determinística (0..1). */
  variation: number
  /** Só em moedas: vale `coinSpecialValue` e tem desenho próprio. */
  special?: boolean
  /**
   * Só em moedas: id incremental do conjunto (um padrão inteiro = um id).
   * Serve para agrupar/testar e não afeta gameplay. Incrementa apenas quando o
   * conjunto é aceito pelo layout.
   */
  setId?: number
  /** Variante de apresentação/regra (ex.: mola diagonal). */
  variant?: string
  /** Componentes do lançamento da mola diagonal (u/s). */
  launchX?: number
  launchY?: number
}

/**
 * Efeito de um contato no gameplay. Cada entidade devolve isto; a cena aplica.
 * 'none' = encostou mas nada muda; 'reflect' = quique espelhado; 'damp' = dreno;
 * 'shatter' = rompeu; 'collect' = coletou; 'launch' = mola; 'deflect' = desvio leve.
 */
export type ContactResult = 'none' | 'reflect' | 'damp' | 'shatter' | 'collect' | 'launch' | 'deflect'

export interface Contact {
  kind: EntityKind
  result: ContactResult
  point: Vec2
  /** Intensidade normalizada 0..1 para feedback (som, shake, partículas). */
  strength: number
}

export interface ObstacleSpawn {
  kind: ObstacleKind
  /** Centro do obstáculo no mundo. */
  x: number
  y: number
  width: number
  height: number
  /** Para birds: sentido da travessia (-1 esquerda, +1 direita). */
  direction: 1 | -1
  /** Variação visual determinística (0..1). */
  variation: number
  /** Variante de regra/visual: 2/3/4/5, 'reinforced', 'vault', 'dive', 'double'. */
  variant?: string
  /** Breakable: velocidade de rompimento própria (u/s). */
  breakSpeed?: number
  /** Breakable/vault: moedas entregues ao romper. */
  bonusCoins?: number
  /** Birds: tamanho do bando. */
  flockSize?: number
  /** Bumper: oscilação horizontal (u e rad/s). */
  moveAmplitude?: number
  moveSpeed?: number
  /** Wind/well: força aplicada à bola (u/s²). */
  forceX?: number
  forceY?: number
}

/** Estado visível da run consumido pelas entidades interativas. */
export interface RunContext {
  meters: number
  coins: number
  streak: number
  feverActive: boolean
  time: number
}
