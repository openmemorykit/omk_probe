import * as v from 'valibot'
import type { ValueOf } from '../../shared/value-of'

export const PANEL_ROW_COUNT = 1000
export const VALIDATION_THRESHOLD_MS = 2
const LABEL_MAX_LENGTH = 64
export const BENCHMARK_SCOPE = 'schéma simplifié : lignes action, toggle et select (id, libellé, valeur), pas le contrat complet de la section 4.2'
const PANEL_ID = 'benchmark'
const PANEL_TITLE = 'Mesure de validation'

export const RowKind = { Action: 'action', Toggle: 'toggle', Select: 'select' } as const

export const PanelSchema = v.object({
  id: v.string(),
  title: v.pipe(v.string(), v.maxLength(LABEL_MAX_LENGTH)),
  rows: v.pipe(
    v.array(v.object({
      id: v.string(),
      label: v.pipe(v.string(), v.maxLength(LABEL_MAX_LENGTH)),
      kind: v.picklist(Object.values(RowKind)),
      value: v.optional(v.number()),
    })),
    v.maxLength(PANEL_ROW_COUNT),
  ),
})
export type Panel = v.InferOutput<typeof PanelSchema>

export interface BenchmarkPlan {
  readonly minTargetBatchMs: number
  readonly resolutionFactor: number
  readonly maxPassesPerBatch: number
  readonly batches: number
}

export interface BenchmarkSummary {
  readonly batches: number
  readonly passesPerBatch: number
  readonly passes: number
  readonly totalMs: number
  readonly averageMs: number
  readonly p95Ms: number
}

export const P95_RATIO = 0.95

export const ClockState = { Frozen: 'frozen', Moving: 'moving' } as const
export type ClockState = ValueOf<typeof ClockState>

export type ClockReading =
  | { readonly kind: typeof ClockState.Frozen }
  | { readonly kind: typeof ClockState.Moving; readonly resolutionMs: number; readonly measured: boolean }

export function buildPanel(rowCount: number): Panel {
  const kinds = Object.values(RowKind)
  const rows = Array.from({ length: rowCount }, (_, index) => ({
    id: `row-${index}`,
    label: `Ligne ${index}`,
    kind: kinds[index % kinds.length] ?? RowKind.Action,
    value: index,
  }))
  return { id: PANEL_ID, title: PANEL_TITLE, rows }
}

export function targetBatchMs(plan: BenchmarkPlan, resolutionMs: number): number {
  return Math.max(plan.minTargetBatchMs, plan.resolutionFactor * resolutionMs)
}

export function calibrationDone(passes: number, elapsedMs: number, targetMs: number, plan: BenchmarkPlan): boolean {
  return elapsedMs >= targetMs || passes >= plan.maxPassesPerBatch
}

export function smallestStep(steps: readonly number[]): number | null {
  const moving = steps.filter((step) => step > 0)
  return moving.length === 0 ? null : Math.min(...moving)
}

export function percentile(values: readonly number[], ratio: number): number {
  const sorted = [...values].sort((left, right) => left - right)
  const rank = Math.max(Math.ceil(ratio * sorted.length), 1)
  return sorted[rank - 1] ?? 0
}

export function summarizeBatches(batchMs: readonly number[], passesPerBatch: number): BenchmarkSummary {
  const passes = batchMs.length * passesPerBatch
  const totalMs = batchMs.reduce((sum, elapsed) => sum + elapsed, 0)
  return {
    batches: batchMs.length,
    passesPerBatch,
    passes,
    totalMs,
    averageMs: passes === 0 ? 0 : totalMs / passes,
    p95Ms: percentile(batchMs.map((elapsed) => elapsed / passesPerBatch), P95_RATIO),
  }
}
