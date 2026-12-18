import { chapterBlendAt } from '../core/chapters'
import { clamp, lerp } from '../core/math'

/**
 * Paleta visual de um capítulo. Pura (sem Phaser): o mesmo objeto alimenta o
 * fundo, a paralaxe e o grid animado do PlayScene. Cores são inteiros RGB no
 * formato 0xRRGGBB, alphas em 0..1 (starAlpha pode passar de 1 no Lenda).
 */
export interface ChapterOrb {
  color: number
  alpha: number
  x: number
  y: number
  radius: number
  /** Anel estilo Saturno (planetas do C5/C6). */
  ring?: boolean
}

export interface ChapterTheme {
  /** Id do capítulo (1..6) que escolhe silhuetas/props da paralaxe. */
  chapterId: number
  skyTop: number
  skyBottom: number
  stands: number
  wall: number
  wallAccent: number
  deathLine: number
  grid: number
  gridStrong: number
  cloudTint: number
  cloudAlpha: number
  starAlpha: number
  streakColor: number
  streakAlpha: number
  accent: number
  orb: ChapterOrb | null
  /** Cor do scrim superior do PlayScene: claro em C1–C3, azul-escuro em C4–C6. */
  scrimColor: number
  /** Texto principal do HUD; contraste >= 4.5:1 sobre scrimColor e hudPlate. */
  hudInk: number
  /** Texto secundário do HUD; contraste >= 3:1 sobre scrimColor (na prática > 4.5:1). */
  hudInkDim: number
  /** Acento legível do HUD/banners sobre scrim e placa. */
  hudAccent: number
  /** Fundo das placas do HUD (painéis/banners). */
  hudPlate: number
  /** Borda das placas do HUD. */
  hudPlateStroke: number
  /** Perigo/estamina: legível tanto no scrim claro quanto no escuro. */
  hudDanger: number
}

/**
 * Valores "neutros" do C3 (o céu clássico). Os capítulos sobrescrevem só o que
 * muda de identidade; deathLine/grid/gridStrong/streakAlpha ficam aqui para o
 * grid e a linha de morte manterem a leitura de sempre em toda a run.
 */
const BASE: ChapterTheme = {
  chapterId: 3,
  skyTop: 0xb7d4e8,
  skyBottom: 0xdcecf8,
  stands: 0x93b3cc,
  wall: 0xa3c2d9,
  wallAccent: 0x0b7a70,
  deathLine: 0xd64545,
  grid: 0x13233a,
  gridStrong: 0x0b7a70,
  cloudTint: 0xffffff,
  cloudAlpha: 0.42,
  starAlpha: 0,
  streakColor: 0x0b7a70,
  streakAlpha: 0.1,
  accent: 0x0b7a70,
  orb: null,
  scrimColor: 0xdcecf8,
  hudInk: 0x13233a,
  hudInkDim: 0x4a5f78,
  hudAccent: 0x096e64,
  hudPlate: 0xf4f9fd,
  hudPlateStroke: 0x7b9bb0,
  hudDanger: 0xb53232,
}

/** Temas pelos ids dos capítulos em TUNING.chapters (1..6). */
export const CHAPTER_THEMES: Record<number, ChapterTheme> = {
  1: {
    ...BASE,
    chapterId: 1,
    skyTop: 0xc7dcec,
    skyBottom: 0xf1dcc0,
    stands: 0xa8bacb,
    wallAccent: 0x0b7a70,
    cloudTint: 0xfff3e2,
    cloudAlpha: 0.42,
    starAlpha: 0,
    orb: { color: 0xffd9a0, alpha: 0.16, x: 420, y: 780, radius: 90 },
    accent: 0x0b7a70,
    scrimColor: 0xd9e8f3,
    hudInk: 0x13233a,
    hudInkDim: 0x415a72,
    hudAccent: 0x096e64,
    hudPlate: 0xf3f8fc,
    hudPlateStroke: 0x7899ad,
    hudDanger: 0xb53232,
  },
  2: {
    ...BASE,
    chapterId: 2,
    skyTop: 0xe8a87c,
    skyBottom: 0xf7d9b0,
    stands: 0x9c7a6a,
    wall: 0xc49a7a,
    cloudTint: 0xffe0c0,
    cloudAlpha: 0.38,
    starAlpha: 0.04,
    orb: { color: 0xff9a4d, alpha: 0.2, x: 270, y: 820, radius: 100 },
    accent: 0xd9661a,
    scrimColor: 0xf3dfc6,
    hudInk: 0x2a1a12,
    hudInkDim: 0x5c4033,
    hudAccent: 0x9e420c,
    hudPlate: 0xfdf2e2,
    hudPlateStroke: 0xb58a63,
    hudDanger: 0xad322a,
  },
  3: { ...BASE },
  4: {
    ...BASE,
    chapterId: 4,
    skyTop: 0x2c3e66,
    skyBottom: 0x8a9cc0,
    stands: 0x22304d,
    wall: 0x6d7fa6,
    cloudTint: 0xc0c8e0,
    cloudAlpha: 0.2,
    starAlpha: 0.4,
    orb: { color: 0xdfe8ff, alpha: 0.14, x: 110, y: 180, radius: 46 },
    accent: 0x6d8fd6,
    scrimColor: 0x1b2947,
    hudInk: 0xf2f6ff,
    hudInkDim: 0xb8c6e0,
    hudAccent: 0x9fc0ff,
    hudPlate: 0x16213a,
    hudPlateStroke: 0x5f7fc2,
    hudDanger: 0xff8a8a,
  },
  5: {
    ...BASE,
    chapterId: 5,
    skyTop: 0x080d1e,
    skyBottom: 0x1a2450,
    stands: 0x0f1730,
    wall: 0x2a3560,
    cloudTint: 0x8090c0,
    cloudAlpha: 0.08,
    starAlpha: 1,
    orb: { color: 0x6a55c8, alpha: 0.22, x: 400, y: 240, radius: 90, ring: true },
    accent: 0x8ea2ff,
    scrimColor: 0x0a1024,
    hudInk: 0xf1f5ff,
    hudInkDim: 0xb4c0e0,
    hudAccent: 0x9fb2ff,
    hudPlate: 0x121a36,
    hudPlateStroke: 0x5b6db8,
    hudDanger: 0xff858f,
  },
  6: {
    ...BASE,
    chapterId: 6,
    skyTop: 0x04060f,
    skyBottom: 0x0b1030,
    stands: 0x080c1c,
    wall: 0x1a2450,
    cloudTint: 0x6070a0,
    cloudAlpha: 0.04,
    starAlpha: 1.2,
    orb: { color: 0xd9661a, alpha: 0.18, x: 400, y: 240, radius: 90, ring: true },
    accent: 0xf5c542,
    scrimColor: 0x070b18,
    hudInk: 0xf7f8ff,
    hudInkDim: 0xc0c5da,
    hudAccent: 0xf5c542,
    hudPlate: 0x101427,
    hudPlateStroke: 0xa8892e,
    hudDanger: 0xff8a80,
  },
}

/** Interpola canal por canal, arredondando para manter cores inteiras. */
function mixColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff
  const ag = (a >> 8) & 0xff
  const ab = a & 0xff
  const br = (b >> 16) & 0xff
  const bg = (b >> 8) & 0xff
  const bb = b & 0xff
  const r = Math.round(lerp(ar, br, t))
  const g = Math.round(lerp(ag, bg, t))
  const bl = Math.round(lerp(ab, bb, t))
  return (r << 16) | (g << 8) | bl
}

function mixOrb(a: ChapterOrb | null, b: ChapterOrb | null, t: number): ChapterOrb | null {
  if (!a && !b) return null
  // Um dos lados não tem astro: mantém a geometria do que existe e só apaga
  // a alpha. Assim o sol do C2 some sem "viajar" até o ponto do C3.
  if (!a && b) return { ...b, alpha: b.alpha * t }
  if (a && !b) return { ...a, alpha: a.alpha * (1 - t) }
  if (!a || !b) return null

  return {
    color: mixColor(a.color, b.color, t),
    alpha: lerp(a.alpha, b.alpha, t),
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    radius: lerp(a.radius, b.radius, t),
    // O anel é um traço discreto: troca no meio da transição, sem "meio anel".
    ring: t >= 0.5 ? b.ring : a.ring,
  }
}

const linearChannel = (channel: number): number => {
  const c = channel / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Luminância relativa WCAG 2.x de uma cor 0xRRGGBB. */
export function relativeLuminance(color: number): number {
  return (
    0.2126 * linearChannel((color >> 16) & 0xff) +
    0.7152 * linearChannel((color >> 8) & 0xff) +
    0.0722 * linearChannel(color & 0xff)
  )
}

/** Razão de contraste WCAG entre duas cores 0xRRGGBB. */
export function contrastRatio(a: number, b: number): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * Limiar de luminância do scrim que separa o regime claro do escuro na
 * transição C3↔C4. Em ~0.18 (meio cinza-azulado) tanto tinta quase preta
 * quanto tinta quase branca ainda atingem 4.5:1; abaixo disso só o texto
 * claro funciona, acima só o escuro.
 */
export const SCRIM_DARK_LUMINANCE = 0.18

/** Regime do scrim: claro (C1–C3) ou escuro (C4–C6 / cruzamento). */
export function isDarkScrim(color: number): boolean {
  return relativeLuminance(color) < SCRIM_DARK_LUMINANCE
}

/**
 * Move `color` em direção ao extremo (preto no regime claro, branco no
 * escuro) só o necessário para atingir `target` de contraste sobre `background`.
 * Usado apenas no cruzamento claro↔escuro, quando a paleta do endpoint ainda
 * não basta no ponto geométrico da mistura.
 */
function ensureContrast(color: number, background: number, target: number): number {
  if (contrastRatio(color, background) >= target) return color
  const extreme = isDarkScrim(background) ? 0xffffff : 0x000000
  let lo = 0
  let hi = 1
  let best = extreme
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2
    const candidate = mixColor(color, extreme, mid)
    if (contrastRatio(candidate, background) >= target) {
      hi = mid
      best = candidate
    } else {
      lo = mid
    }
  }
  return contrastRatio(best, background) >= target ? best : extreme
}

/**
 * Mistura pura: devolve um novo tema, sem tocar nos argumentos. Qualquer `t`
 * fora de 0..1 é saturado pelos helpers de `core/math`.
 *
 * Todos os campos (inclusive os de UI) são interpolados linearmente. Em
 * `themeAt`, porém, transições entre regimes diferentes (claro↔escuro) não
 * usam essas cores de UI no meio do blend: lá o scrim segue suave, mas a
 * paleta de HUD troca inteira pelo regime do scrim misturado — ver `themeAt`.
 */
export function blendThemes(a: ChapterTheme, b: ChapterTheme, t: number): ChapterTheme {
  const k = clamp(t, 0, 1)
  return {
    // O cenário de um capítulo troca inteiro no meio do blend (como o anel).
    chapterId: k >= 0.5 ? b.chapterId : a.chapterId,
    skyTop: mixColor(a.skyTop, b.skyTop, k),
    skyBottom: mixColor(a.skyBottom, b.skyBottom, k),
    stands: mixColor(a.stands, b.stands, k),
    wall: mixColor(a.wall, b.wall, k),
    wallAccent: mixColor(a.wallAccent, b.wallAccent, k),
    deathLine: mixColor(a.deathLine, b.deathLine, k),
    grid: mixColor(a.grid, b.grid, k),
    gridStrong: mixColor(a.gridStrong, b.gridStrong, k),
    cloudTint: mixColor(a.cloudTint, b.cloudTint, k),
    cloudAlpha: lerp(a.cloudAlpha, b.cloudAlpha, k),
    starAlpha: lerp(a.starAlpha, b.starAlpha, k),
    streakColor: mixColor(a.streakColor, b.streakColor, k),
    streakAlpha: lerp(a.streakAlpha, b.streakAlpha, k),
    accent: mixColor(a.accent, b.accent, k),
    orb: mixOrb(a.orb, b.orb, k),
    scrimColor: mixColor(a.scrimColor, b.scrimColor, k),
    hudInk: mixColor(a.hudInk, b.hudInk, k),
    hudInkDim: mixColor(a.hudInkDim, b.hudInkDim, k),
    hudAccent: mixColor(a.hudAccent, b.hudAccent, k),
    hudPlate: mixColor(a.hudPlate, b.hudPlate, k),
    hudPlateStroke: mixColor(a.hudPlateStroke, b.hudPlateStroke, k),
    hudDanger: mixColor(a.hudDanger, b.hudDanger, k),
  }
}

/**
 * Tema contínuo para a altitude atual. Fora das faixas de transição devolve o
 * próprio objeto do capítulo (sem cópia); dentro delas interpola com o mesmo
 * `t` de `chapterBlendAt`, que já usa smoothstep.
 *
 * Transições dentro do mesmo regime (C1↔C2, C2↔C3, C4↔C5, C5↔C6) usam a
 * interpolação completa de `blendThemes`. Na travessia claro↔escuro (C3↔C4),
 * interpolar `hudInk`/scrim linearmente atravaria o HUD por um cinza sem
 * contraste (~1:1) no meio da faixa; por isso o scrim continua suave, mas a
 * UI usa a paleta inteira do regime escolhido pela luminância do scrim
 * misturado (`SCRIM_DARK_LUMINANCE`), com `ensureContrast` apenas se a cor do
 * endpoint não alcançar o alvo (4.5:1 tinta / 3:1 secundários e acentos) no
 * ponto do cruzamento. Placa e borda acompanham a mesma paleta.
 */
export function themeAt(meters: number): ChapterTheme {
  const blend = chapterBlendAt(meters)
  const from = CHAPTER_THEMES[blend.from.id] ?? CHAPTER_THEMES[3]
  const to = CHAPTER_THEMES[blend.to.id] ?? CHAPTER_THEMES[3]
  if (blend.from.id === blend.to.id || blend.t >= 1) return to
  if (blend.t <= 0) return from

  const mixed = blendThemes(from, to, blend.t)
  const fromDark = isDarkScrim(from.scrimColor)
  const toDark = isDarkScrim(to.scrimColor)
  if (fromDark === toDark) return mixed

  // Transição entre regimes: mantém o scrim interpolado e escolhe a paleta de
  // UI do lado cujo regime casa com a luminância do scrim misturado.
  const light = fromDark ? to : from
  const dark = fromDark ? from : to
  const scrim = mixed.scrimColor
  const palette = isDarkScrim(scrim) ? dark : light
  return {
    ...mixed,
    hudInk: ensureContrast(palette.hudInk, scrim, 4.5),
    hudInkDim: ensureContrast(palette.hudInkDim, scrim, 3),
    hudAccent: ensureContrast(palette.hudAccent, scrim, 3),
    hudPlate: palette.hudPlate,
    hudPlateStroke: palette.hudPlateStroke,
    hudDanger: ensureContrast(palette.hudDanger, scrim, 3),
  }
}
