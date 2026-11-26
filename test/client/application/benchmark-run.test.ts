import { describe, expect, it } from 'vitest'
import { readClock, runBenchmark, type BenchmarkPorts } from '../../../src/client/application/benchmark-run'
import { ClockState } from '../../../src/client/domain/validation-benchmark'

const PLAN = { minTargetBatchMs: 10, resolutionFactor: 10, maxPassesPerBatch: 8192, batches: 30 }
const PROBE = { samples: 5, maxReads: 100000, frozenFrames: 10 }
const SHORT_SPIN = 100
const PASS_COST_MS = 0.3
const CHEAP_PASS_MS = 0.05
const SMALL_CAP = 64
const READ_COST_MS = 0.01
const FRAME_MS = 16
const COARSE_STEP_MS = 16
const FINE_STEP_MS = 1
const START_MS = 1700000000000
const HALF = 0.5

class SteppedClock {
  private elapsedMs = 0
  pauses = 0
  constructor(private readonly stepMs: number, private readonly passCostMs: number) {}

  readonly ports: BenchmarkPorts = {
    now: () => {
      this.elapsedMs += READ_COST_MS
      return START_MS + Math.floor(this.elapsedMs / this.stepMs) * this.stepMs
    },
    run: () => { this.elapsedMs += this.passCostMs },
    pause: () => { this.pauses += 1; this.elapsedMs += FRAME_MS; return Promise.resolve() },
  }
}

class FrozenClock {
  reads = 0
  readonly ports: BenchmarkPorts = {
    now: () => { this.reads += 1; return START_MS },
    run: () => undefined,
    pause: () => Promise.resolve(),
  }
}

describe('readClock', () => {
  it('finds the step of a coarse clock and of a millisecond clock', async () => {
    await expect(readClock(PROBE, new SteppedClock(COARSE_STEP_MS, 0).ports)).resolves.toEqual({ kind: ClockState.Moving, resolutionMs: COARSE_STEP_MS, measured: true })
    await expect(readClock(PROBE, new SteppedClock(FINE_STEP_MS, 0).ports)).resolves.toEqual({ kind: ClockState.Moving, resolutionMs: FINE_STEP_MS, measured: true })
  })

  it('never takes a slow clock for a frozen one when the reads of one frame run out before its next step', async () => {
    const reading = await readClock({ ...PROBE, maxReads: SHORT_SPIN }, new SteppedClock(COARSE_STEP_MS, 0).ports)
    expect(reading.kind).toBe(ClockState.Moving)
    if (reading.kind !== ClockState.Moving) return
    expect(reading.measured).toBe(false)
    expect(reading.resolutionMs).toBeGreaterThanOrEqual(COARSE_STEP_MS)
    expect(reading.resolutionMs % COARSE_STEP_MS).toBe(0)
  })

  it('calls a clock frozen only when it stays still from frame to frame, without spinning on it', async () => {
    const clock = new FrozenClock()
    await expect(readClock(PROBE, clock.ports)).resolves.toEqual({ kind: ClockState.Frozen })
    expect(clock.reads).toBe(PROBE.frozenFrames + 1)
  })
})

describe('runBenchmark', () => {
  it('aims at ten clock steps per batch, reached within one step, and finds the cost within the clock resolution', async () => {
    const result = await runBenchmark(PLAN, COARSE_STEP_MS, new SteppedClock(COARSE_STEP_MS, PASS_COST_MS).ports)
    expect(result.targetBatchMs).toBe(PLAN.resolutionFactor * COARSE_STEP_MS)
    expect(result.calibrated).toBe(true)
    expect(result.passesPerBatch * PASS_COST_MS).toBeGreaterThanOrEqual(result.targetBatchMs - COARSE_STEP_MS)
    expect(result.batches).toBe(PLAN.batches)
    expect(result.passes).toBe(PLAN.batches * result.passesPerBatch)
    expect(Math.abs(result.averageMs - PASS_COST_MS)).toBeLessThanOrEqual(COARSE_STEP_MS / result.passesPerBatch)
    expect(Math.abs(result.p95Ms - PASS_COST_MS)).toBeLessThanOrEqual(COARSE_STEP_MS / result.passesPerBatch)
  })

  it('keeps the minimum target with a fine clock', async () => {
    const result = await runBenchmark(PLAN, FINE_STEP_MS, new SteppedClock(FINE_STEP_MS, PASS_COST_MS).ports)
    expect(result.targetBatchMs).toBe(PLAN.minTargetBatchMs)
    expect(result.calibrated).toBe(true)
    expect(Math.abs(result.averageMs - PASS_COST_MS)).toBeLessThanOrEqual(FINE_STEP_MS / result.passesPerBatch)
  })

  it('doubles the passes while calibrating', async () => {
    const result = await runBenchmark(PLAN, FINE_STEP_MS, new SteppedClock(FINE_STEP_MS, PASS_COST_MS).ports)
    expect(Math.log2(result.passesPerBatch) % 1).toBe(0)
    expect(result.passesPerBatch * HALF * PASS_COST_MS).toBeLessThan(result.targetBatchMs)
  })

  it('says it is not calibrated when the pass cap stops it below the target', async () => {
    const result = await runBenchmark({ ...PLAN, maxPassesPerBatch: SMALL_CAP }, FINE_STEP_MS, new SteppedClock(FINE_STEP_MS, CHEAP_PASS_MS).ports)
    expect(result.passesPerBatch).toBe(SMALL_CAP)
    expect(result.calibrated).toBe(false)
  })

  it('gives the game a frame between two timings', async () => {
    const clock = new SteppedClock(FINE_STEP_MS, PASS_COST_MS)
    const result = await runBenchmark(PLAN, FINE_STEP_MS, clock.ports)
    const calibrationRounds = Math.log2(result.passesPerBatch) + 1
    expect(clock.pauses).toBe(calibrationRounds + PLAN.batches)
  })
})
