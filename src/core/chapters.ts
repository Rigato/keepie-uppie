import { TUNING } from '../game/tuning'
import { clamp, lerp, smoothstep } from './math'

/**
 * Capítulos do modo endless (decisão B): faixas de altitude com nome, meta,
 * passos de spawn próprios e critérios de medalha. A run não para no fim de
 * um capítulo — a meta é um marco. Puro, sem Phaser.
 */
export interface ChapterDef {
  id: number
  name: string
  start: number
  goal: number
  /** Distância média entre obstáculos dentro do capítulo. */
  obstacleStep: number
  /** Distância média entre interativos dentro do capítulo. */
  interactiveStep: number
  /** Moedas coletadas no capítulo para a prata. */
  coinGoal: number
  /** Perfects no capítulo para o ouro. */
  perfectGoal: number
}

export type Medal = 'bronze' | 'silver' | 'gold'

export interface ChapterRunStats {
  coins: number
  perfects: number
  whiffs: number
}

export interface ChapterProgress {
  chapter: ChapterDef
  /** Próximo capítulo; null no Lenda (último). */
  next: ChapterDef | null
  /** 0..1 até a meta do capítulo; 0 no Lenda. */
  progress: number
  /** Metros que faltam para a meta; 0 no Lenda. */
  remaining: number
}

export interface ChapterBlend {
  from: ChapterDef
  to: ChapterDef
  /** 0 = from, 1 = to. */
  t: number
}

export const CHAPTERS: readonly ChapterDef[] = TUNING.chapters.map((chapter) => ({
  ...chapter,
}))

const FIRST = CHAPTERS[0] as ChapterDef
const LAST = CHAPTERS[CHAPTERS.length - 1] as ChapterDef

function chapterOrLast(index: number): ChapterDef {
  return CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, index))] ?? LAST
}

/** Índice do capítulo em `meters` (o último cujo `start` já foi alcançado). */
export function chapterIndexAt(meters: number): number {
  const value = Number.isFinite(meters) ? Math.max(0, meters) : 0
  let index = 0
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    const chapter = CHAPTERS[i]
    if (chapter && value >= chapter.start) index = i
  }
  return index
}

export function chapterAt(meters: number): ChapterDef {
  return chapterOrLast(chapterIndexAt(meters))
}

/** Progresso dentro do capítulo atual; no Lenda a barra fica vazia. */
export function chapterProgressAt(meters: number): ChapterProgress {
  const value = Number.isFinite(meters) ? Math.max(0, meters) : 0
  const index = chapterIndexAt(value)
  const chapter = chapterOrLast(index)
  const next = CHAPTERS[index + 1] ?? null

  if (!next || !Number.isFinite(chapter.goal)) {
    return { chapter, next: null, progress: 0, remaining: 0 }
  }

  const span = Math.max(1, chapter.goal - chapter.start)
  const progress = clamp((value - chapter.start) / span, 0, 1)
  return {
    chapter,
    next,
    progress,
    remaining: Math.max(0, chapter.goal - value),
  }
}

/**
 * Transição visual: devolve os dois capítulos e o `t` da mistura numa faixa
 * de `blendMeters` em torno da fronteira. Antes do primeiro capítulo, fica no
 * primeiro; depois do último, no último.
 */
export function chapterBlendAt(meters: number): ChapterBlend {
  const value = Number.isFinite(meters) ? Math.max(0, meters) : 0
  const band = Math.max(1, TUNING.chapter.blendMeters)
  const index = chapterIndexAt(value)
  const current = chapterOrLast(index)

  // Fronteira do capítulo atual: mistura o anterior com o atual.
  if (index > 0) {
    const boundary = current.start
    if (value < boundary + band) {
      const previous = chapterOrLast(index - 1)
      const t = smoothstep(boundary - band, boundary + band, value)
      return { from: previous, to: current, t }
    }
  }

  // Fronteira do próximo capítulo: começa a mistura antes de cruzar a meta.
  const next = CHAPTERS[index + 1]
  if (next && Number.isFinite(current.goal) && value > current.goal - band) {
    const t = smoothstep(current.goal - band, current.goal + band, value)
    return { from: current, to: next, t }
  }

  return { from: current, to: current, t: 1 }
}

/**
 * Passo de obstáculos dentro do capítulo: começa no passo do capítulo e
 * converge para o do próximo. C1 80 m → C5/Lenda 35 m, sem degrau.
 */
export function obstacleStepAt(meters: number): number {
  return stepAt(meters, (chapter) => chapter.obstacleStep)
}

/** Mesmo gradiente para os interativos (70 → 34 m). */
export function interactiveStepAt(meters: number): number {
  return stepAt(meters, (chapter) => chapter.interactiveStep)
}

function stepAt(meters: number, pick: (chapter: ChapterDef) => number): number {
  const value = Number.isFinite(meters) ? Math.max(0, meters) : 0
  const index = chapterIndexAt(value)
  const current = chapterOrLast(index)
  const next = CHAPTERS[index + 1]
  if (!next || !Number.isFinite(current.goal)) return pick(current)

  const span = Math.max(1, current.goal - current.start)
  const t = smoothstep(0, 1, clamp((value - current.start) / span, 0, 1))
  return lerp(pick(current), pick(next), t)
}

/**
 * Medalha do capítulo: bronze por alcançar a meta; prata com moedas; ouro com
 * moedas e perfects. Devolve null se a meta não foi alcançada.
 */
export function medalFor(
  chapter: ChapterDef,
  stats: ChapterRunStats,
  reachedGoal: boolean,
): Medal | null {
  if (!reachedGoal) return null
  if (stats.coins >= chapter.coinGoal && stats.perfects >= chapter.perfectGoal) {
    return 'gold'
  }
  if (stats.coins >= chapter.coinGoal) return 'silver'
  return 'bronze'
}

/** Ordem para comparar medalhas persistidas. */
export const MEDAL_ORDER: Record<Medal, number> = {
  bronze: 1,
  silver: 2,
  gold: 3,
}

export function betterMedal(a: Medal | null, b: Medal | null): Medal | null {
  if (!a) return b
  if (!b) return a
  return MEDAL_ORDER[a] >= MEDAL_ORDER[b] ? a : b
}

/**
 * Start checkpoints liberados por medalha (Onda 3 / B3.3):
 * C1 sempre; C2 com qualquer medalha válida no C1; C3 com qualquer medalha
 * válida no C2. Entradas ausentes/nulas/inválidas não quebram.
 */
export function unlockedStartChapters(
  chaptersSave: Record<string, { medal: Medal | null } | undefined>,
): number[] {
  const unlocked = [1]
  const hasValidMedal = (id: number): boolean => {
    if (!chaptersSave || typeof chaptersSave !== 'object') return false
    const medal = chaptersSave[String(id)]?.medal
    return medal === 'bronze' || medal === 'silver' || medal === 'gold'
  }
  if (hasValidMedal(1)) unlocked.push(2)
  if (hasValidMedal(2)) unlocked.push(3)
  return unlocked
}

/** Primeiro capítulo, exportado para título/death screen. */
export const FIRST_CHAPTER = FIRST
