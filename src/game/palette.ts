/** Paleta única do jogo. Formas e cores redundantes por design (legibilidade + daltonismo). */
export const PALETTE = {
  /** Céu claro: o fundo não compete com os elementos coloridos. */
  bg: 0xb7d4e8,
  bgSoft: 0xdcecf8,
  ink: 0x13233a,
  inkDim: 0x4a5f78,
  accent: 0x0b7a70,
  ball: 0xf5c542,
  ballShade: 0x9a5c0a,
  /** Bola de futebol: base clara, gomos escuros e costura. */
  ballBase: 0xf8f4e8,
  ballPatch: 0x1a2a3d,
  ballSeam: 0xd6e2ec,
  wall: 0xa3c2d9,
  /** Entorno/arquibancada fora do campo: um tom abaixo do wall, sem brigar com o céu. */
  stands: 0x93b3cc,
  danger: 0xd64545,
  /** Barreira de jogadores de falta: azul forte, short claro, dois tons de pele. */
  barrier: 0x1466c8,
  barrierShorts: 0xe8eef5,
  barrierSkinA: 0xf0c49a,
  barrierSkinB: 0xb87a55,
  barrierDark: 0x14243a,
  breakable: 0xb05a36,
  bird: 0x4f60a8,
  coin: 0xf5c542,
  /** Moeda especial: laranja quente + halo/star em dourado-claro. */
  coinSpecial: 0xf06a1f,
  coinSpecialGlow: 0xffe08a,
  ring: 0x0b7a70,
  spring: 0xd94f7a,
  magnet: 0x6a55c8,
  aimed: 0xd97a1e,
  /** Bumper (almofada radial) e Ramp (barra diagonal). */
  bumper: 0x18a0b8,
  ramp: 0x6b7f96,
  /** Powerups de proteção e precisão. */
  shield: 0x3f8ec9,
  /** Bounce Floor: azul-cobalto do medalhão/chip. */
  bounceFloor: 0x2e86de,
  sweet: 0xc0509a,
  /** Pena: queda lenta; verde-água claro para diferenciar do escudo. */
  feather: 0x4fa38a,
  /** W9.2: 4 novos powerups (cores alinhadas aos medalhões PNG). */
  coinTrail: 0xf5b335,
  wreckingBall: 0xff5a3c,
  adrenaline: 0x2fd07a,
  giantBall: 0x2fb8c6,
  /** Gol: postes claros com rede accent. */
  goal: 0xf8f4e8,
  fever: 0xd9661a,
  /** Camada cinza-azulada da exaustão: dessatura o mundo, não o HUD. */
  exhaust: 0x5c6a75,
  /** Paleta oficial "Golden Hour Pelada" (docs/direcao-de-arte.md). */
  cream: 0xfff4e0,
  gold: 0xf5c542,
  amber: 0xff9a4d,
  coral: 0xff5a4e,
  inkNavy: 0x13233a,
  teal: 0x0b7a70,
  terracotta: 0xc4654a,
  skyDeep: 0x0a1024,
  /** Fundo externo da página no clima Golden Hour (desktop 16:9). */
  pageGolden: 0xe8c49c,
} as const

export const CSS_PALETTE = {
  ink: '#13233a',
  inkDim: '#4a5f78',
  accent: '#0b7a70',
  /** Dourado de texto: o amarelo da bola é claro demais para texto no céu. */
  ball: '#9a5c0a',
  danger: '#c23a3a',
  fever: '#c25612',
  shield: '#2f6f9e',
  bounceFloor: '#2e86de',
  sweet: '#a33279',
  feather: '#2f7f6b',
  coinTrail: '#f5b335',
  wreckingBall: '#ff5a3c',
  adrenaline: '#2fd07a',
  giantBall: '#2fb8c6',
  /** Paleta oficial "Golden Hour Pelada" (docs/direcao-de-arte.md). */
  cream: '#fff4e0',
  gold: '#f5c542',
  amber: '#ff9a4d',
  coral: '#ff5a4e',
  inkNavy: '#13233a',
  teal: '#0b7a70',
  terracotta: '#c4654a',
  skyDeep: '#0a1024',
} as const
