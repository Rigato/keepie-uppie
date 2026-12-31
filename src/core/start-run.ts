import { FIRST_CHAPTER, type ChapterDef } from './chapters'

/**
 * Início de run (B6.3): toda run — normal ou Desafio Diário — começa sempre
 * em C1 STREET (0 m). Saves antigos ainda podem guardar `startChapter` e
 * medalhas de capítulo; esses dados continuam preservados no save, mas não
 * deslocam mais o ponto de partida.
 */
export interface StartRunResolution {
  chapter: ChapterDef
  chapterId: number
  startOffsetMeters: 0
}

export interface StartRunOptions {
  daily?: boolean
}

export function resolveStartRun(
  _save?: unknown,
  _options: StartRunOptions = {},
): StartRunResolution {
  return {
    chapter: FIRST_CHAPTER,
    chapterId: FIRST_CHAPTER.id,
    startOffsetMeters: 0,
  }
}
