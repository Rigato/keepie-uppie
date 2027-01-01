/**
 * Transição de checkpoint (W9.1 / B9.1.1) — lógica 100% pura, sem Phaser/DOM.
 *
 * A PlayScene desacelera a simulação por `transitionMs` (padrão 550 ms) quando
 * a run cruza um marco de checkpoint, até `transitionMinTimeScale` (padrão
 * 0.18), e só então abre o Pit-Stop. Estes helpers centralizam o progresso, a
 * curva de desaceleração, o critério de conclusão e o texto do banner.
 */
import { TUNING } from '../game/tuning'

export interface CheckpointTransitionTuning {
  transitionMs: number
  transitionMinTimeScale: number
}

/** Sanitiza a duração: inválida (NaN, Infinity, <= 0) → 1 (transição instantânea). */
function progressFor(elapsedMs: number, durationMs: number): number {
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs <= 0) {
    return 1
  }
  if (typeof elapsedMs !== 'number' || Number.isNaN(elapsedMs) || elapsedMs <= 0) {
    return 0
  }
  if (elapsedMs >= durationMs) {
    return 1
  }
  return elapsedMs / durationMs
}

/**
 * Progresso linear da transição, clampado em `[0, 1]`.
 * Duração inválida (`<= 0`, NaN, Infinity) → 1; `elapsed <= 0` ou NaN → 0;
 * `elapsed >= duration` → 1.
 */
export function checkpointTransitionProgress(
  elapsedMs: number,
  durationMs: number = TUNING.checkpoint.transitionMs,
): number {
  return progressFor(elapsedMs, durationMs)
}

function sanitizeMinScale(minScale: number | undefined): number {
  const fallback = Math.min(1, Math.max(0.01, TUNING.checkpoint.transitionMinTimeScale))
  if (typeof minScale !== 'number' || !Number.isFinite(minScale)) return fallback
  if (minScale <= 0) return fallback
  return Math.min(1, minScale)
}

/**
 * Curva de desaceleração progressiva: `1 - (1 - minScale) · easeOutCubic(p)`,
 * com `easeOutCubic(p) = 1 - (1 - p)³` e `p` o progresso linear.
 *
 * Vai de exatamente `1` em `p = 0` até `minScale` em `p = 1`, é monotônica
 * decrescente (quando `minScale < 1`) e chega ao piso com derivada zero —
 * desacelera forte no começo e assenta suave no fim, sem saltos.
 * `minScale` é sanitizado para `(0, 1]` (inválido/<= 0 usa o default do tuning).
 */
export function checkpointTransitionTimeScale(
  elapsedMs: number,
  durationMs: number = TUNING.checkpoint.transitionMs,
  minScale: number = TUNING.checkpoint.transitionMinTimeScale,
): number {
  const progress = progressFor(elapsedMs, durationMs)
  const floor = sanitizeMinScale(minScale)
  const easeOutCubic = 1 - Math.pow(1 - progress, 3)
  const scale = 1 - (1 - floor) * easeOutCubic
  return Math.min(1, Math.max(floor, scale))
}

/** `true` quando `elapsed >= duration` (duração inválida conta como concluída). */
export function isCheckpointTransitionComplete(
  elapsedMs: number,
  durationMs: number = TUNING.checkpoint.transitionMs,
): boolean {
  return progressFor(elapsedMs, durationMs) >= 1
}

/**
 * Texto do banner in-game (inglês): `CHECKPOINT <N>m · PIT STOP`.
 * Entradas inválidas/negativas viram 0; metros são arredondados.
 */
export function checkpointBannerText(meters: number): string {
  const safe = typeof meters === 'number' && Number.isFinite(meters) ? Math.max(0, meters) : 0
  return `CHECKPOINT ${Math.round(safe)}m · PIT STOP`
}
