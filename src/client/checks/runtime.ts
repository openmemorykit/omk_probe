import * as v from 'valibot'
import { readClock, runBenchmark, type BenchmarkPorts, type ClockProbe } from '../application/benchmark-run'
import { describeFeature } from '../domain/feature-probe'
import { BENCHMARK_SCOPE, buildPanel, ClockState, PANEL_ROW_COUNT, PanelSchema, VALIDATION_THRESHOLD_MS, type BenchmarkPlan } from '../domain/validation-benchmark'
import type { JsonObject } from '../../shared/json'
import { wait } from '../infrastructure/wait'

const BENCHMARK_PLAN: BenchmarkPlan = { minTargetBatchMs: 10, resolutionFactor: 10, maxPassesPerBatch: 8192, batches: 30 }
const CLOCK_PROBE: ClockProbe = { samples: 5, maxReads: 10000000, frozenFrames: 10 }
const NEXT_TICK_MS = 0
const ORDER_WAIT_MS = 100
const Scheduler = { Timeout: 'setTimeout', Immediate: 'setImmediate', Microtask: 'queueMicrotask', Promise: 'promise' } as const
const BENCHMARK_CLOCK = 'Date.now'

const FEATURE_PATHS: Readonly<Record<string, readonly string[]>> = {
  arrayAt: ['Array', 'prototype', 'at'],
  objectHasOwn: ['Object', 'hasOwn'],
  structuredClone: ['structuredClone'],
  arrayFindLast: ['Array', 'prototype', 'findLast'],
  pluralRules: ['Intl', 'PluralRules'],
  performanceNow: ['performance', 'now'],
  setImmediate: ['setImmediate'],
  queueMicrotask: ['queueMicrotask'],
}

async function schedulingOrder(): Promise<string[]> {
  let order: string[] = []
  const note = (name: string) => (): void => { order = [...order, name] }
  const immediate: unknown = Reflect.get(globalThis, Scheduler.Immediate)
  const microtask: unknown = Reflect.get(globalThis, Scheduler.Microtask)
  setTimeout(note(Scheduler.Timeout), 0)
  if (typeof immediate === 'function') immediate(note(Scheduler.Immediate))
  if (typeof microtask === 'function') microtask(note(Scheduler.Microtask))
  void Promise.resolve().then(note(Scheduler.Promise))
  await wait(ORDER_WAIT_MS)
  return order
}

export async function checkRuntime(): Promise<JsonObject> {
  const features = Object.fromEntries(Object.entries(FEATURE_PATHS).map(([name, path]) => [name, describeFeature(globalThis, path)]))
  const order = await schedulingOrder()
  const panel = buildPanel(PANEL_ROW_COUNT)
  const valid = v.safeParse(PanelSchema, panel).success
  const ports: BenchmarkPorts = { now: () => Date.now(), run: () => { v.safeParse(PanelSchema, panel) }, pause: () => wait(NEXT_TICK_MS) }
  const clockReading = await readClock(CLOCK_PROBE, ports)
  const benchmark = clockReading.kind === ClockState.Frozen ? null : { ...(await runBenchmark(BENCHMARK_PLAN, clockReading.resolutionMs, ports)) }
  return {
    features, order, clock: BENCHMARK_CLOCK, clockReading: { ...clockReading }, valid, benchmark,
    benchmarkScope: BENCHMARK_SCOPE, thresholdMs: VALIDATION_THRESHOLD_MS, gameBuild: GetGameBuildNumber(),
  }
}
