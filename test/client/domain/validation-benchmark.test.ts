import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { BENCHMARK_SCOPE, buildPanel, isCalibrated, PANEL_ROW_COUNT, PanelSchema, percentile, RowKind, summarizeBatches } from '../../../src/client/domain/validation-benchmark'

const PLAN = { targetBatchMs: 10, maxPassesPerBatch: 1024, batches: 30 }
const P95 = 0.95
const MEDIAN = 0.5
const LOWEST = 1
const LOW = 2
const MIDDLE = 3
const HIGH = 4
const HIGHEST = 5
const UNSORTED = [HIGHEST, LOWEST, HIGH, LOW, MIDDLE]
const PASSES_PER_BATCH = 10
const FAST_BATCH_MS = 10
const MIDDLE_BATCH_MS = 12
const SLOW_BATCH_MS = 30
const BATCH_MS = [FAST_BATCH_MS, MIDDLE_BATCH_MS, SLOW_BATCH_MS]
const BATCH_TOTAL_MS = BATCH_MS.reduce((sum, elapsed) => sum + elapsed, 0)
const ALL_PASSES = BATCH_MS.length * PASSES_PER_BATCH
const SHORT_OF_CAP = PLAN.maxPassesPerBatch - 1

describe('validation benchmark', () => {
  it('builds a panel the schema accepts', () => {
    const panel = buildPanel(PANEL_ROW_COUNT)
    expect(panel.rows).toHaveLength(PANEL_ROW_COUNT)
    expect(v.safeParse(PanelSchema, panel).success).toBe(true)
  })

  it('takes the nearest-rank percentile', () => {
    expect(percentile(UNSORTED, P95)).toBe(HIGHEST)
    expect(percentile(UNSORTED, MEDIAN)).toBe(MIDDLE)
    expect(percentile([], P95)).toBe(0)
  })

  it('averages every pass of every batch and takes the p95 of the batch averages', () => {
    expect(summarizeBatches(BATCH_MS, PASSES_PER_BATCH)).toEqual({
      batches: BATCH_MS.length, passesPerBatch: PASSES_PER_BATCH, passes: ALL_PASSES, totalMs: BATCH_TOTAL_MS,
      averageMs: BATCH_TOTAL_MS / ALL_PASSES, p95Ms: SLOW_BATCH_MS / PASSES_PER_BATCH,
    })
  })

  it('calibrates once a batch lasts the target or reaches the pass cap', () => {
    expect(isCalibrated(SHORT_OF_CAP, PLAN.targetBatchMs - 1, PLAN)).toBe(false)
    expect(isCalibrated(SHORT_OF_CAP, PLAN.targetBatchMs, PLAN)).toBe(true)
    expect(isCalibrated(PLAN.maxPassesPerBatch, 0, PLAN)).toBe(true)
  })

  it('describes the schema it really measures', () => {
    expect(BENCHMARK_SCOPE).toContain('section 4.2')
    Object.values(RowKind).forEach((kind) => expect(BENCHMARK_SCOPE).toContain(kind))
    expect(BENCHMARK_SCOPE).not.toMatch(/Link|4\.4/)
  })
})
