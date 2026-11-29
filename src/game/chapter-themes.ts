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
}

/**
 * Valores "neutros" do C3 (o céu clássico). Os capítulos sobrescrevem só o que
 * muda de identidade; deathLine/grid/gridStrong/streakAlpha ficam aqui para o
 * grid e a linha de morte manterem a leitura de sempre em toda a run.
 */
const BASE: ChapterTheme = {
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
}

/** Temas pelos ids dos capítulos em TUNING.chapters (1..6). */
export const CHAPTER_THEMES: Record<number, ChapterTheme> = {
  1: {
    ...BASE,
    skyTop: 0xc7dcec,
    skyBottom: 0xf1dcc0,
    stands: 0xa8bacb,
    wallAccent: 0x0b7a70,
    cloudTint: 0xfff3e2,
    cloudAlpha: 0.42,
    starAlpha: 0,
    orb: { color: 0xffd9a0, alpha: 0.16, x: 420, y: 780, radius: 90 },
    accent: 0x0b7a70,
  },
  2: {
    ...BASE,
    skyTop: 0xe8a87c,
    skyBottom: 0xf7d9b0,
    stands: 0x9c7a6a,
    wall: 0xc49a7a,
    cloudTint: 0xffe0c0,
    cloudAlpha: 0.38,
    starAlpha: 0.04,
    orb: { color: 0xff9a4d, alpha: 0.2, x: 270, y: 820, radius: 100 },
    accent: 0xd9661a,
  },
  3: { ...BASE },
  4: {
    ...BASE,
    skyTop: 0x2c3e66,
    skyBottom: 0x8a9cc0,
    stands: 0x22304d,
    wall: 0x6d7fa6,
    cloudTint: 0xc0c8e0,
    cloudAlpha: 0.2,
    starAlpha: 0.4,
    orb: { color: 0xdfe8ff, alpha: 0.14, x: 110, y: 180, radius: 46 },
    accent: 0x6d8fd6,
  },
  5: {
    ...BASE,
    skyTop: 0x080d1e,
    skyBottom: 0x1a2450,
    stands: 0x0f1730,
    wall: 0x2a3560,
    cloudTint: 0x8090c0,
    cloudAlpha: 0.08,
    starAlpha: 1,
    orb: { color: 0x6a55c8, alpha: 0.22, x: 400, y: 240, radius: 90, ring: true },
    accent: 0x8ea2ff,
  },
  6: {
    ...BASE,
    skyTop: 0x04060f,
    skyBottom: 0x0b1030,
    stands: 0x080c1c,
    wall: 0x1a2450,
    cloudTint: 0x6070a0,
    cloudAlpha: 0.04,
    starAlpha: 1.2,
    orb: { color: 0xd9661a, alpha: 0.18, x: 400, y: 240, radius: 90, ring: true },
    accent: 0xf5c542,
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

/**
 * Mistura pura: devolve um novo tema, sem tocar nos argumentos. Qualquer `t`
 * fora de 0..1 é saturado pelos helpers de `core/math`.
 */
export function blendThemes(a: ChapterTheme, b: ChapterTheme, t: number): ChapterTheme {
  const k = clamp(t, 0, 1)
  return {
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
  }
}

/**
 * Tema contínuo para a altitude atual. Fora das faixas de transição devolve o
 * próprio objeto do capítulo (sem cópia); dentro delas interpola com o mesmo
 * `t` de `chapterBlendAt`, que já usa smoothstep.
 */
export function themeAt(meters: number): ChapterTheme {
  const blend = chapterBlendAt(meters)
  const from = CHAPTER_THEMES[blend.from.id] ?? CHAPTER_THEMES[3]
  const to = CHAPTER_THEMES[blend.to.id] ?? CHAPTER_THEMES[3]
  if (blend.from.id === blend.to.id || blend.t >= 1) return to
  if (blend.t <= 0) return from
  return blendThemes(from, to, blend.t)
}
