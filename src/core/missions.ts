import { TUNING } from '../game/tuning'

/**
 * Missões rotativas persistentes (Onda 3 / B3.1).
 *
 * Módulo puro: sem Phaser, DOM ou `Math.random`. A seleção usa um PRNG
 * determinístico semeado por `MissionsSave.nextSeed`.
 *
 * Contrato de dados:
 * - `active` guarda exatamente `TUNING.missions.slotCount` slots `{ id, progress }`
 *   sem repetição de `id`.
 * - `progress` é o progresso persistente acumulado apenas das missões `total`
 *   (ex.: 3/5 Clutch Kicks entre runs). Para missões `run` ele é sempre 0: o
 *   progresso exibido vem das estatísticas da run atual.
 * - A avaliação ao vivo (`evaluateMissions`) soma `slot.progress` + contador da
 *   run para missões `total`, e usa só o contador da run para missões `run`.
 * - `reward` é o pagamento em moedas ao concluir; `xp` é o XP de rank e hoje é
 *   igual a `reward` (missão de +30 moedas dá +30 XP).
 * - Rank = `1 + floor(rankXp / TUNING.missions.xpPerRank)`.
 */

export type MissionMode = 'run' | 'total'

export type MissionMetric =
  | 'meters'
  | 'perfects'
  | 'maxStreak'
  | 'clutchKicks'
  | 'volleys'
  | 'bankShots'
  | 'shatters'
  | 'goals'
  | 'coins'

const MISSION_DEFS = [
  // [TESTE] Missões de altitude medem o GANHO na run (`meters - startOffset`),
  // não a altitude absoluta — ver `metersGained`. W7 / B7.1: recalibradas para
  // a nova escala de capítulos/checkpoints (400/1000/2000 m), mantendo o mesmo
  // raciocínio de recompensa (30/50/80) das antigas 200/400/750 m.
  {
    id: 'reach_400m',
    title: 'Reach 400 m in one run',
    mode: 'run',
    metric: 'meters',
    target: 400,
    reward: 30,
  },
  {
    id: 'reach_1000m',
    title: 'Reach 1000 m in one run',
    mode: 'run',
    metric: 'meters',
    target: 1000,
    reward: 50,
  },
  {
    id: 'reach_2000m',
    title: 'Reach 2000 m in one run',
    mode: 'run',
    metric: 'meters',
    target: 2000,
    reward: 80,
  },
  {
    id: 'perfects_3_run',
    title: 'Score 3 Perfects in one run',
    mode: 'run',
    metric: 'perfects',
    target: 3,
    reward: 30,
  },
  {
    id: 'perfects_8_run',
    title: 'Score 8 Perfects in one run',
    mode: 'run',
    metric: 'perfects',
    target: 8,
    reward: 60,
  },
  {
    id: 'streak_6_run',
    title: 'Hit a 6+ Streak',
    mode: 'run',
    metric: 'maxStreak',
    target: 6,
    reward: 35,
  },
  {
    id: 'streak_12_run',
    title: 'Hit a 12+ Streak',
    mode: 'run',
    metric: 'maxStreak',
    target: 12,
    reward: 70,
  },
  {
    id: 'clutch_2_run',
    title: 'Land 2 Clutch Kicks in one run',
    mode: 'run',
    metric: 'clutchKicks',
    target: 2,
    reward: 40,
  },
  {
    id: 'clutch_5_total',
    title: 'Land 5 Clutch Kicks total',
    mode: 'total',
    metric: 'clutchKicks',
    target: 5,
    reward: 55,
  },
  {
    id: 'volleys_2_run',
    title: 'Land 2 Volleys in one run',
    mode: 'run',
    metric: 'volleys',
    target: 2,
    reward: 45,
  },
  {
    id: 'bank_shots_3_total',
    title: 'Land 3 Bank Shots total',
    mode: 'total',
    metric: 'bankShots',
    target: 3,
    reward: 35,
  },
  {
    id: 'shatters_4_run',
    title: 'Shatter 4 Breakables in one run',
    mode: 'run',
    metric: 'shatters',
    target: 4,
    reward: 40,
  },
  {
    // B4.0: padronizada como `run` (ao lado de "Score 3 Goals total").
    // O id `goals_1_total` é mantido para compatibilidade com saves existentes.
    id: 'goals_1_total',
    title: 'Score 1 Goal',
    mode: 'run',
    metric: 'goals',
    target: 1,
    reward: 45,
  },
  {
    id: 'goals_3_total',
    title: 'Score 3 Goals total',
    mode: 'total',
    metric: 'goals',
    target: 3,
    reward: 80,
  },
  {
    id: 'coins_40_run',
    title: 'Collect 40 coins in one run',
    mode: 'run',
    metric: 'coins',
    target: 40,
    reward: 45,
  },
] as const

export type MissionId = (typeof MISSION_DEFS)[number]['id']

export interface MissionDef {
  id: MissionId
  /** Texto in-game (sempre em inglês). */
  title: string
  mode: MissionMode
  metric: MissionMetric
  target: number
  /** Moedas pagas ao concluir. */
  reward: number
  /** XP de rank pago ao concluir (hoje igual a `reward`). */
  xp: number
}

/** Pool completo de 15 missões, em ordem estável. */
export const MISSION_POOL: readonly MissionDef[] = Object.freeze(
  MISSION_DEFS.map((def) => Object.freeze({ ...def, xp: def.reward })),
)

const MISSION_BY_ID_BUILD: Record<MissionId, MissionDef> = {} as Record<MissionId, MissionDef>
for (const mission of MISSION_POOL) MISSION_BY_ID_BUILD[mission.id] = mission

/** Lookup direto por id estável. */
export const MISSION_BY_ID: Readonly<Record<MissionId, MissionDef>> = MISSION_BY_ID_BUILD

export function isMissionId(value: unknown): value is MissionId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(MISSION_BY_ID, value)
}

export function missionById(id: string): MissionDef | undefined {
  return isMissionId(id) ? MISSION_BY_ID[id] : undefined
}

export interface MissionSlot {
  id: string
  /** Acúmulo persistente para missões `total`; sempre 0 para `run`. */
  progress: number
}

/**
 * Save aditivo de missões. `active` tem 3 slots sem repetição; `progress` de
 * cada slot é o acumulado persistente das missões `total`.
 */
export interface MissionsSave {
  active: MissionSlot[]
  completedCount: number
  rankXp: number
  nextSeed: number
}

export interface MissionCounters {
  /** Altitude ganha na run (`metersGained(meters, startOffsetMeters)`). */
  meters: number
  perfects: number
  /** Maior streak atingido na run atual. */
  maxStreak: number
  clutchKicks: number
  volleys: number
  bankShots: number
  shatters: number
  goals: number
  coins: number
}

/**
 * Ganho de altitude dentro da run (B4.0): desconta o offset do checkpoint
 * inicial para missões de altitude não concluírem ao nascer em C2/C3.
 * Valores não finitos/negativos são tratados como 0.
 */
export function metersGained(meters: number, startOffsetMeters: number): number {
  const current = typeof meters === 'number' && Number.isFinite(meters) ? meters : 0
  const start =
    typeof startOffsetMeters === 'number' && Number.isFinite(startOffsetMeters)
      ? startOffsetMeters
      : 0
  return Math.max(0, current - start)
}

/** Contadores zerados para o início de uma run (sempre um objeto novo). */
export function emptyMissionCounters(): MissionCounters {
  return {
    meters: 0,
    perfects: 0,
    maxStreak: 0,
    clutchKicks: 0,
    volleys: 0,
    bankShots: 0,
    shatters: 0,
    goals: 0,
    coins: 0,
  }
}

export interface MissionEvaluation {
  id: string
  title: string
  mode: MissionMode
  metric: MissionMetric
  target: number
  /** Moedas pagas ao concluir. */
  reward: number
  /** XP de rank pago ao concluir (= reward). */
  xp: number
  /** Progresso ao vivo nesta run (para `total`, inclui o acumulado do slot). */
  progress: number
  /** Progresso persistido no slot antes da run (0 para `run`). */
  baseProgress: number
  completed: boolean
}

export interface MissionReward {
  id: string
  title: string
  coins: number
  xp: number
}

export interface ResolveMissionsOptions {
  /**
   * Ids cujas moedas já foram pagas durante a run (ex.: no popup
   * `MISSION CLEAR!`). O resolver não devolve essas moedas em `coinsDue`.
   */
  alreadyPaidCoinIds?: Iterable<string>
  /**
   * Ids cujo XP já foi creditado no `rankXp` do save durante a run. O resolver
   * não soma esse XP de novo em `missions.rankXp`.
   */
  alreadyPaidXpIds?: Iterable<string>
}

export interface MissionResolution {
  /** Snapshot das missões da run (ordem dos slots), com progresso ao vivo. */
  evaluated: MissionEvaluation[]
  /** Missões concluídas nesta run. */
  completed: MissionEvaluation[]
  /** Missões não concluídas, com progresso ao vivo. */
  remaining: MissionEvaluation[]
  /** Novas missões sorteadas para substituir as concluídas. */
  added: MissionSlot[]
  /** Save atualizado (progresso `total`, rotação, completedCount, rankXp, seed). */
  missions: MissionsSave
  /** Recompensas de todas as concluídas nesta run. */
  rewards: MissionReward[]
  /** Total de moedas das concluídas nesta run. */
  coinsEarned: number
  /** Total de XP das concluídas nesta run. */
  xpEarned: number
  /** Moedas que ainda faltam pagar (descontando `alreadyPaidCoinIds`). */
  coinsDue: number
  /** XP que ainda falta creditar (descontando `alreadyPaidXpIds`). */
  xpDue: number
  rankBefore: number
  rankAfter: number
  completedCountBefore: number
  completedCountAfter: number
}

const UINT32_MAX = 0xffff_ffff
const COUNT_MAX = 1_000_000_000
const XP_MAX = 1_000_000_000
const SEED_STEP = 0x6d2b79f5

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function clampFinite(value: unknown, min: number, max: number, fallback = 0): number {
  return Math.min(max, Math.max(min, finiteOr(value, fallback)))
}

function normalizeSeed(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const floored = Math.floor(value)
  if (floored <= 0) return 0
  if (floored >= UINT32_MAX) return UINT32_MAX
  return floored
}

function normalizeRankXp(value: unknown): number {
  return Math.floor(clampFinite(value, 0, XP_MAX))
}

function normalizeCount(value: unknown): number {
  return Math.floor(clampFinite(value, 0, COUNT_MAX))
}

/** Um passo do mulberry32: devolve `[0, 1)` e o próximo estado do seed. */
function prngStep(seed: number): { value: number; nextSeed: number } {
  const nextSeed = (seed + SEED_STEP) >>> 0
  let t = nextSeed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const value = ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  return { value, nextSeed }
}

/**
 * Sorteia `count` ids distintos do pool, excluindo `excludedIds`. Cada pick
 * consome exatamente um passo do PRNG; `nextSeed` é o estado final.
 */
function pickMissionIds(
  count: number,
  excludedIds: readonly string[],
  seed: number,
): { ids: MissionId[]; nextSeed: number } {
  const excluded = new Set(excludedIds)
  const available: MissionId[] = MISSION_POOL.map((mission) => mission.id).filter(
    (id) => !excluded.has(id),
  )
  const ids: MissionId[] = []
  let state = seed
  while (ids.length < count && available.length > 0) {
    const step = prngStep(state)
    state = step.nextSeed
    const index = Math.min(available.length - 1, Math.floor(step.value * available.length))
    const picked = available.splice(index, 1)[0]
    if (picked) ids.push(picked)
  }
  return { ids, nextSeed: state }
}

/** Save novo determinístico: 3 missões sorteadas e zeradas. */
export function createMissionsSave(
  seed: number = TUNING.missions.defaultSeed,
): MissionsSave {
  const normalizedSeed = normalizeSeed(seed, TUNING.missions.defaultSeed)
  const picked = pickMissionIds(TUNING.missions.slotCount, [], normalizedSeed)
  return {
    active: picked.ids.map((id) => ({ id, progress: 0 })),
    completedCount: 0,
    rankXp: 0,
    nextSeed: picked.nextSeed,
  }
}

/**
 * Aceita qualquer coisa vinda do storage e devolve um save de missões válido:
 * ids conhecidos, sem duplicatas, exatamente `slotCount` slots (completa com
 * novas missões usando o seed), progresso clampado (missões `run` sempre 0),
 * números inteiros não negativos e seed em 32 bits.
 */
export function sanitizeMissionsSave(raw: unknown): MissionsSave {
  const fallbackSeed = TUNING.missions.defaultSeed
  if (!raw || typeof raw !== 'object') return createMissionsSave(fallbackSeed)

  const obj = raw as Record<string, unknown>
  let seed = normalizeSeed(obj.nextSeed, fallbackSeed)
  const active: MissionSlot[] = []
  const seen = new Set<string>()

  const rawActive = Array.isArray(obj.active) ? obj.active : []
  for (const item of rawActive) {
    if (active.length >= TUNING.missions.slotCount) break
    if (!item || typeof item !== 'object') continue
    const entry = item as Record<string, unknown>
    if (!isMissionId(entry.id)) continue
    if (seen.has(entry.id)) continue
    const def = MISSION_BY_ID[entry.id]
    const progress =
      def.mode === 'total'
        ? Math.floor(clampFinite(entry.progress, 0, Math.max(0, def.target - 1)))
        : 0
    seen.add(def.id)
    active.push({ id: def.id, progress })
  }

  const missing = TUNING.missions.slotCount - active.length
  if (missing > 0) {
    const picked = pickMissionIds(missing, [...seen], seed)
    seed = picked.nextSeed
    for (const id of picked.ids) active.push({ id, progress: 0 })
  }

  return {
    active,
    completedCount: normalizeCount(obj.completedCount),
    rankXp: normalizeRankXp(obj.rankXp),
    nextSeed: seed,
  }
}

function xpPerRank(): number {
  return Math.max(1, Math.floor(TUNING.missions.xpPerRank))
}

function normalizedRankXp(rankXp: number): number {
  return Math.max(0, Math.floor(finiteOr(rankXp, 0)))
}

/** Rank do jogador: 1 + floor(rankXp / xpPerRank). */
export function rankForXp(rankXp: number): number {
  return 1 + Math.floor(normalizedRankXp(rankXp) / xpPerRank())
}

export interface RankProgress {
  rank: number
  xpInRank: number
  xpPerRank: number
  /** 0..1 do XP dentro do rank atual. */
  progress: number
}

/** Dados de rank para UI (Título/Game Over): rank, XP dentro do rank e fração. */
export function rankProgressForXp(rankXp: number): RankProgress {
  const xpTotal = normalizedRankXp(rankXp)
  const step = xpPerRank()
  const xpInRank = xpTotal % step
  return {
    rank: 1 + Math.floor(xpTotal / step),
    xpInRank,
    xpPerRank: step,
    progress: xpInRank / step,
  }
}

function counterValue(counters: MissionCounters, metric: MissionMetric): number {
  const raw = counters[metric]
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, raw) : 0
}

function slotBaseProgress(def: MissionDef, slot: MissionSlot): number {
  if (def.mode !== 'total') return 0
  const raw = typeof slot.progress === 'number' && Number.isFinite(slot.progress) ? slot.progress : 0
  return Math.max(0, Math.floor(raw))
}

/**
 * Avaliação ao vivo das missões ativas contra as estatísticas da run.
 * Para `total`, soma o `progress` persistente do slot ao contador da run;
 * para `run`, usa somente o contador da run. Nunca muta o save.
 */
export function evaluateMissions(
  active: readonly MissionSlot[],
  counters: MissionCounters,
): MissionEvaluation[] {
  const out: MissionEvaluation[] = []
  for (const slot of active) {
    const def = missionById(slot.id)
    if (!def) continue
    const runValue = counterValue(counters, def.metric)
    const baseProgress = slotBaseProgress(def, slot)
    const rawProgress = def.mode === 'total' ? baseProgress + runValue : runValue
    const progress = Math.min(def.target, Math.max(0, rawProgress))
    out.push({
      id: def.id,
      title: def.title,
      mode: def.mode,
      metric: def.metric,
      target: def.target,
      reward: def.reward,
      xp: def.xp,
      progress,
      baseProgress,
      completed: progress >= def.target,
    })
  }
  return out
}

/**
 * Missões concluídas que ainda não estão em `alreadyClearedIds`. A cena usa
 * assim: guarda os ids já anunciados/pagos; a cada atualização chama
 * `evaluateMissions` + `newlyCompletedMissions` e processa só as novas (popup
 * `MISSION CLEAR!`, SFX, pagamento de moedas) — sem pagar duas vezes.
 */
export function newlyCompletedMissions(
  evaluated: readonly MissionEvaluation[],
  alreadyClearedIds: Iterable<string>,
): MissionEvaluation[] {
  const cleared = new Set(alreadyClearedIds)
  return evaluated.filter((mission) => mission.completed && !cleared.has(mission.id))
}

/**
 * Resolução pura de fim de run:
 * - tira o snapshot das 3 missões com o progresso ao vivo;
 * - atualiza o progresso persistente apenas das `total` NÃO concluídas
 *   (soma o contador da run uma única vez; `run` continua 0);
 * - incrementa `completedCount`, soma o XP devido ao `rankXp` e calcula o rank
 *   antes/depois;
 * - substitui APENAS as concluídas por novas missões do pool, sem duplicar
 *   com as restantes nem com as recém-concluídas;
 * - devolve `coinsEarned`/`xpEarned` (total) e `coinsDue`/`xpDue` (o que ainda
 *   falta pagar). Quem já pagou moedas/XP ao vivo informa os ids em
 *   `alreadyPaidCoinIds`/`alreadyPaidXpIds` para não pagar de novo.
 */
export function resolveMissions(
  missions: MissionsSave,
  counters: MissionCounters,
  options: ResolveMissionsOptions = {},
): MissionResolution {
  const safe = sanitizeMissionsSave(missions)
  const evaluated = evaluateMissions(safe.active, counters)
  const completed = evaluated.filter((mission) => mission.completed)
  const remaining = evaluated.filter((mission) => !mission.completed)

  const paidCoins = new Set(options.alreadyPaidCoinIds ?? [])
  const paidXp = new Set(options.alreadyPaidXpIds ?? [])

  const rewards: MissionReward[] = completed.map((mission) => ({
    id: mission.id,
    title: mission.title,
    coins: mission.reward,
    xp: mission.xp,
  }))
  const coinsEarned = rewards.reduce((sum, reward) => sum + reward.coins, 0)
  const xpEarned = rewards.reduce((sum, reward) => sum + reward.xp, 0)
  const coinsDue = rewards
    .filter((reward) => !paidCoins.has(reward.id))
    .reduce((sum, reward) => sum + reward.coins, 0)
  const xpDue = rewards
    .filter((reward) => !paidXp.has(reward.id))
    .reduce((sum, reward) => sum + reward.xp, 0)

  const nextActive: MissionSlot[] = remaining.map((mission) => {
    if (mission.mode === 'run') return { id: mission.id, progress: 0 }
    const maxProgress = Math.max(0, mission.target - 1)
    return {
      id: mission.id,
      progress: Math.min(maxProgress, Math.max(0, Math.floor(mission.progress))),
    }
  })

  // Exclui todo o trio atual (restantes e concluídas) do sorteio das novas.
  let seed = safe.nextSeed
  const picked = pickMissionIds(
    completed.length,
    safe.active.map((slot) => slot.id),
    seed,
  )
  seed = picked.nextSeed
  const added: MissionSlot[] = picked.ids.map((id) => ({ id, progress: 0 }))
  nextActive.push(...added)

  const completedCountBefore = safe.completedCount
  const completedCountAfter = completedCountBefore + completed.length
  const rankXpBefore = safe.rankXp
  const rankXpAfter = Math.min(XP_MAX, rankXpBefore + xpDue)

  return {
    evaluated,
    completed,
    remaining,
    added,
    missions: {
      active: nextActive,
      completedCount: completedCountAfter,
      rankXp: rankXpAfter,
      nextSeed: seed,
    },
    rewards,
    coinsEarned,
    xpEarned,
    coinsDue,
    xpDue,
    rankBefore: rankForXp(rankXpBefore),
    rankAfter: rankForXp(rankXpAfter),
    completedCountBefore,
    completedCountAfter,
  }
}
