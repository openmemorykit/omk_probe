import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import {
  BENCHMARK_SCOPE, buildPanel, calibrationDone, PANEL_ROW_COUNT, PanelSchema, percentile, RowKind, smallestStep, summarizeBatches, targetBatchMs,
} from '../../../src/client/domain/validation-benchmark'

const PLAN = { minTargetBatchMs: 10, resolutionFactor: 10, maxPassesPerBatch: 8192, batches: 30 }
const TARGET_MS = 160
const FINE_STEP_MS = 1
const COARSE_STEP_MS = 16
const SHORT_STEP_MS = 15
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
    expect(calibrationDone(SHORT_OF_CAP, TARGET_MS - 1, TARGET_MS, PLAN)).toBe(false)
    expect(calibrationDone(SHORT_OF_CAP, TARGET_MS, TARGET_MS, PLAN)).toBe(true)
    expect(calibrationDone(PLAN.maxPassesPerBatch, 0, TARGET_MS, PLAN)).toBe(true)
  })

  it('aims at ten clock steps per batch, never under the minimum target', () => {
    expect(targetBatchMs(PLAN, COARSE_STEP_MS)).toBe(PLAN.resolutionFactor * COARSE_STEP_MS)
    expect(targetBatchMs(PLAN, FINE_STEP_MS)).toBe(PLAN.minTargetBatchMs)
  })

  it('takes the smallest non-zero step as the clock resolution', () => {
    expect(smallestStep([COARSE_STEP_MS, 0, SHORT_STEP_MS, COARSE_STEP_MS])).toBe(SHORT_STEP_MS)
    expect(smallestStep([0])).toBeNull()
    expect(smallestStep([])).toBeNull()
  })

  it('describes the schema it really measures', () => {
    expect(BENCHMARK_SCOPE).toContain('section 4.2')
    Object.values(RowKind).forEach((kind) => expect(BENCHMARK_SCOPE).toContain(kind))
    expect(BENCHMARK_SCOPE).not.toMatch(/Link|4\.4/)
  })
})
