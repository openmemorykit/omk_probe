import { isCalibrated, summarizeBatches, type BenchmarkPlan, type BenchmarkSummary } from '../domain/validation-benchmark'

export interface BenchmarkPorts {
  readonly now: () => number
  readonly run: () => void
  readonly pause: () => Promise<void>
}

const PASS_GROWTH = 2

function timePasses(passes: number, ports: BenchmarkPorts): number {
  const startedAt = ports.now()
  Array.from({ length: passes }).forEach(() => ports.run())
  return ports.now() - startedAt
}

async function calibrate(plan: BenchmarkPlan, ports: BenchmarkPorts): Promise<number> {
  let passes = 1
  for (;;) {
    const elapsedMs = timePasses(passes, ports)
    await ports.pause()
    if (isCalibrated(passes, elapsedMs, plan)) return passes
    passes = Math.min(passes * PASS_GROWTH, plan.maxPassesPerBatch)
  }
}

export async function runBenchmark(plan: BenchmarkPlan, ports: BenchmarkPorts): Promise<BenchmarkSummary> {
  const passesPerBatch = await calibrate(plan, ports)
  let batchMs: readonly number[] = []
  while (batchMs.length < plan.batches) {
    batchMs = [...batchMs, timePasses(passesPerBatch, ports)]
    await ports.pause()
  }
  return summarizeBatches(batchMs, passesPerBatch)
}
