import { calibrationDone, smallestStep, summarizeBatches, targetBatchMs, type BenchmarkPlan, type BenchmarkSummary } from '../domain/validation-benchmark'

export interface BenchmarkPorts {
  readonly now: () => number
  readonly run: () => void
  readonly pause: () => Promise<void>
}

export interface ClockProbe {
  readonly samples: number
  readonly maxReads: number
}

export interface BenchmarkResult extends BenchmarkSummary {
  readonly targetBatchMs: number
  readonly calibrated: boolean
}

interface Calibration {
  readonly passes: number
  readonly reachedTarget: boolean
}

const PASS_GROWTH = 2

function timePasses(passes: number, ports: BenchmarkPorts): number {
  const startedAt = ports.now()
  for (let pass = 0; pass < passes; pass += 1) ports.run()
  return ports.now() - startedAt
}

function nextReading(from: number, probe: ClockProbe, ports: BenchmarkPorts): number | null {
  for (let read = 0; read < probe.maxReads; read += 1) {
    const reading = ports.now()
    if (reading !== from) return reading
  }
  return null
}

async function sampleStep(probe: ClockProbe, ports: BenchmarkPorts): Promise<number | null> {
  await ports.pause()
  const first = nextReading(ports.now(), probe, ports)
  const second = first === null ? null : nextReading(first, probe, ports)
  return first === null || second === null ? null : second - first
}

export async function measureResolution(probe: ClockProbe, ports: BenchmarkPorts, steps: readonly number[] = []): Promise<number | null> {
  if (steps.length >= probe.samples) return smallestStep(steps)
  const step = await sampleStep(probe, ports)
  return step === null ? null : measureResolution(probe, ports, [...steps, step])
}

async function calibrate(plan: BenchmarkPlan, targetMs: number, ports: BenchmarkPorts, passes = 1): Promise<Calibration> {
  const elapsedMs = timePasses(passes, ports)
  await ports.pause()
  if (calibrationDone(passes, elapsedMs, targetMs, plan)) return { passes, reachedTarget: elapsedMs >= targetMs }
  return calibrate(plan, targetMs, ports, Math.min(passes * PASS_GROWTH, plan.maxPassesPerBatch))
}

async function timeBatches(count: number, passesPerBatch: number, ports: BenchmarkPorts, batchMs: readonly number[] = []): Promise<readonly number[]> {
  if (batchMs.length >= count) return batchMs
  const elapsedMs = timePasses(passesPerBatch, ports)
  await ports.pause()
  return timeBatches(count, passesPerBatch, ports, [...batchMs, elapsedMs])
}

export async function runBenchmark(plan: BenchmarkPlan, resolutionMs: number, ports: BenchmarkPorts): Promise<BenchmarkResult> {
  const targetMs = targetBatchMs(plan, resolutionMs)
  const calibration = await calibrate(plan, targetMs, ports)
  const batchMs = await timeBatches(plan.batches, calibration.passes, ports)
  return { ...summarizeBatches(batchMs, calibration.passes), targetBatchMs: targetMs, calibrated: calibration.reachedTarget }
}
