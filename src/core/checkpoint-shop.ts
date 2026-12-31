import { TUNING } from '../game/tuning'

/**
 * Checkpoints da run e Pit-Stop Shop (W7 / B7.3) — lógica 100% pura, sem
 * Phaser/DOM/`Math.random`.
 *
 * - A cada `TUNING.checkpoint.intervalMeters` (1000 m) em run normal, o
 *   jogador recebe um Pit-Stop com preços inflacionados pelo índice do
 *   checkpoint (1 = primeiro Pit-Stop a 1000 m).
 * - Fora da run / Game Over o índice é 0 → multiplicador 1.0 (preço base).
 * - No DAILY (`isDaily = true`) o Pit-Stop nunca abre.
 * - A carteira da run é sincronizada (`bankRunCoins`) e o GAME OVER liquida
 *   apenas o que falta (`runCoinsToSettle`), sem duplicar nem perder moedas.
 */

function finiteNonNegative(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0
}

function safeInterval(interval: number | undefined): number {
  if (typeof interval === 'number' && Number.isFinite(interval) && interval > 0) {
    return interval
  }
  return TUNING.checkpoint.intervalMeters
}

/**
 * Próximo marco de checkpoint em metros: `completedCheckpoints` = quantos
 * checkpoints já foram concluídos na run (0 → 1000; 1 → 2000; ...).
 * Entradas inválidas/negativas são tratadas como 0.
 */
export function nextCheckpointMeters(
  completedCheckpoints: number,
  interval: number = TUNING.checkpoint.intervalMeters,
): number {
  const completed =
    typeof completedCheckpoints === 'number' && Number.isFinite(completedCheckpoints)
      ? Math.max(0, Math.floor(completedCheckpoints))
      : 0
  return (completed + 1) * safeInterval(interval)
}

/**
 * Multiplicador de preço do checkpoint:
 * <= 0 → 1.0; 1 → 1.25; 2 → 1.5; 3 → 1.8; 4 → 2.1; 5 → 2.5;
 * 6+ → 2.5 + (cp - 5) * 0.4. Índice fracionário é truncado para baixo.
 */
export function checkpointMultiplier(checkpointIndex: number): number {
  if (typeof checkpointIndex !== 'number' || !Number.isFinite(checkpointIndex)) return 1
  const cp = Math.floor(checkpointIndex)
  if (cp <= 0) return 1
  switch (cp) {
    case 1:
      return 1.25
    case 2:
      return 1.5
    case 3:
      return 1.8
    case 4:
      return 2.1
    case 5:
      return 2.5
    default:
      return 2.5 + (cp - 5) * 0.4
  }
}

/**
 * Preço do Pit-Stop: `basePrice × checkpointMultiplier(cp)` arredondado para
 * o múltiplo de 5 mais próximo (`Math.round((base * mult) / 5) * 5`).
 * Base inválida/negativa → 0; índice 0 devolve o preço base arredondado.
 */
export function checkpointPrice(basePrice: number, checkpointIndex: number): number {
  const base = finiteNonNegative(basePrice)
  const multiplier = checkpointMultiplier(checkpointIndex)
  return Math.round((base * multiplier) / 5) * 5
}

/** Pit-Stop habilitado apenas em runs normais (nunca no DAILY). */
export function isPitStopEnabled(isDaily: boolean): boolean {
  return isDaily !== true
}

/** Estado da carteira da run após sincronizações com o Pit-Stop. */
export interface RunCoinLedger {
  /** Saldo persistido (`save.totalCoins`) com as moedas já creditadas. */
  savedTotalCoins: number
  /** Maior total de moedas da run já creditado no saldo. */
  bankedRunCoins: number
}

/**
 * Quanto ainda falta liquidar no GAME OVER: `max(0, runCoins - bankedRunCoins)`.
 * Entradas inválidas/negativas viram 0; se `bankedRunCoins > runCoins` → 0.
 */
export function runCoinsToSettle(runCoins: number, bankedRunCoins: number): number {
  return Math.max(0, finiteNonNegative(runCoins) - finiteNonNegative(bankedRunCoins))
}

/**
 * Credita no saldo apenas o delta ainda não banqueado (`runCoins -
 * bankedRunCoins`, nunca negativo) e marca o que já foi banqueado. Chamadas
 * repetidas para o mesmo `runCoins` são idempotentes: não duplicam moedas.
 */
export function bankRunCoins(
  savedTotalCoins: number,
  runCoins: number,
  bankedRunCoins: number,
): RunCoinLedger {
  const saved = finiteNonNegative(savedTotalCoins)
  const run = finiteNonNegative(runCoins)
  const banked = finiteNonNegative(bankedRunCoins)
  const delta = runCoinsToSettle(run, banked)
  return {
    savedTotalCoins: saved + delta,
    bankedRunCoins: Math.max(banked, run),
  }
}

/** Resumo financeiro da run exibido no GAME OVER (W8.1.1 / B4). */
export interface RunCoinSummary {
  /** Moedas ganhas na run (inclui bônus de missão), inteiro >= 0. */
  earned: number
  /** Moedas gastas no Pit-Stop durante a run, inteiro >= 0. */
  spent: number
  /** Saldo líquido da run (`earned - spent`), pode ser negativo. */
  net: number
  /** Banco total persistido ao fim da run, inteiro >= 0. */
  finalBank: number
}

function finiteNonNegativeInt(value: number): number {
  return Math.floor(finiteNonNegative(value))
}

/**
 * Monta o resumo financeiro da run: sanitiza `earned`, `spent` e `finalBank`
 * (floor/clamp >= 0; inválidos viram 0). `net` pode ser negativo quando o
 * jogador gastou mais no Pit-Stop do que ganhou nesta run.
 */
export function summarizeRunCoins(
  earned: number,
  spent: number,
  finalBank: number,
): RunCoinSummary {
  const safeEarned = finiteNonNegativeInt(earned)
  const safeSpent = finiteNonNegativeInt(spent)
  return {
    earned: safeEarned,
    spent: safeSpent,
    net: safeEarned - safeSpent,
    finalBank: finiteNonNegativeInt(finalBank),
  }
}

/**
 * Linha principal do resumo no GAME OVER:
 * - com gasto: `+600 EARNED · -95 SPENT`
 * - sem gasto: `+400 COINS`
 */
export function formatRunCoinMainLine(summary: RunCoinSummary): string {
  const safe = summarizeRunCoins(summary.earned, summary.spent, summary.finalBank)
  if (safe.spent > 0) {
    return `+${safe.earned} EARNED · -${safe.spent} SPENT`
  }
  return `+${safe.earned} COINS`
}

/**
 * Sublinha do resumo no GAME OVER:
 * - com gasto: `NET +505 · BANK 1605` (ou `NET -40 · BANK ...` se negativo)
 * - sem gasto: `BANK 1400`
 */
export function formatRunCoinSubLine(summary: RunCoinSummary): string {
  const safe = summarizeRunCoins(summary.earned, summary.spent, summary.finalBank)
  if (safe.spent > 0) {
    const netText = safe.net >= 0 ? `+${safe.net}` : `-${Math.abs(safe.net)}`
    return `NET ${netText} · BANK ${safe.finalBank}`
  }
  return `BANK ${safe.finalBank}`
}
