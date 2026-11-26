import { describe, expect, it } from 'vitest'
import { runBenchmark, type BenchmarkPorts } from '../../../src/client/application/benchmark-run'

const PLAN = { targetBatchMs: 10, maxPassesPerBatch: 1024, batches: 30 }
const PASS_COST_MS = 0.3
const START_MS = 1700000000000
const HALF = 0.5

class FloorClock {
  private elapsedMs = 0
  pauses = 0
  constructor(private readonly costMs: number) {}

  readonly ports: BenchmarkPorts = {
    now: () => START_MS + Math.floor(this.elapsedMs),
    run: () => { this.elapsedMs += this.costMs },
    pause: () => { this.pauses += 1; return Promise.resolve() },
  }
}

describe('runBenchmark', () => {
  it('times batches long enough for a millisecond clock and finds the cost within its resolution', async () => {
    const clock = new FloorClock(PASS_COST_MS)
    const summary = await runBenchmark(PLAN, clock.ports)
    expect(summary.passesPerBatch * PASS_COST_MS).toBeGreaterThanOrEqual(PLAN.targetBatchMs)
    expect(summary.batches).toBe(PLAN.batches)
    expect(summary.passes).toBe(PLAN.batches * summary.passesPerBatch)
    expect(Math.abs(summary.averageMs - PASS_COST_MS)).toBeLessThanOrEqual(1 / summary.passesPerBatch)
    expect(Math.abs(summary.p95Ms - PASS_COST_MS)).toBeLessThanOrEqual(1 / summary.passesPerBatch)
  })

  it('doubles the passes while calibrating', async () => {
    const summary = await runBenchmark(PLAN, new FloorClock(PASS_COST_MS).ports)
    expect(Math.log2(summary.passesPerBatch) % 1).toBe(0)
    expect(summary.passesPerBatch * HALF * PASS_COST_MS).toBeLessThan(PLAN.targetBatchMs)
  })

  it('stops at the pass cap when the clock never moves', async () => {
    const summary = await runBenchmark(PLAN, new FloorClock(0).ports)
    expect(summary.passesPerBatch).toBe(PLAN.maxPassesPerBatch)
    expect(summary.averageMs).toBe(0)
  })

  it('gives the game a frame between two timings', async () => {
    const clock = new FloorClock(PASS_COST_MS)
    const summary = await runBenchmark(PLAN, clock.ports)
    const calibrationRounds = Math.log2(summary.passesPerBatch) + 1
    expect(clock.pauses).toBe(calibrationRounds + PLAN.batches)
  })
})
