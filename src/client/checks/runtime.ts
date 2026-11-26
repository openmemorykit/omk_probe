import * as v from 'valibot'
import { describeFeature } from '../domain/feature-probe'
import { buildPanel, measurePasses, PANEL_ROW_COUNT, PanelSchema, VALIDATION_THRESHOLD_MS } from '../domain/validation-benchmark'
import type { JsonObject } from '../../shared/json'
import { wait } from '../infrastructure/wait'

const BENCHMARK_PASSES = 200
const ORDER_WAIT_MS = 100
const Scheduler = { Timeout: 'setTimeout', Immediate: 'setImmediate', Microtask: 'queueMicrotask', Promise: 'promise' } as const
const ClockName = { Performance: 'performance.now', GameTimer: 'GetGameTimer' } as const
const GlobalName = { Performance: 'performance' } as const
const BENCHMARK_SCOPE = 'schéma simplifié : lignes Link seules, pas le contrat complet de 4.4'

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

function pickClock(): { readonly name: string; readonly now: () => number } {
  const performanceObject: unknown = Reflect.get(globalThis, GlobalName.Performance)
  const now: unknown = typeof performanceObject === 'object' && performanceObject !== null ? Reflect.get(performanceObject, 'now') : undefined
  if (typeof now === 'function') return { name: ClockName.Performance, now: () => Number(now.call(performanceObject)) }
  return { name: ClockName.GameTimer, now: () => GetGameTimer() }
}

export async function checkRuntime(): Promise<JsonObject> {
  const features = Object.fromEntries(Object.entries(FEATURE_PATHS).map(([name, path]) => [name, describeFeature(globalThis, path)]))
  const order = await schedulingOrder()
  const clock = pickClock()
  const panel = buildPanel(PANEL_ROW_COUNT)
  const valid = v.safeParse(PanelSchema, panel).success
  const benchmark = measurePasses(BENCHMARK_PASSES, clock.now, () => { v.safeParse(PanelSchema, panel) })
  return { features, order, clock: clock.name, valid, benchmark, benchmarkScope: BENCHMARK_SCOPE, thresholdMs: VALIDATION_THRESHOLD_MS, gameBuild: GetGameBuildNumber() }
}
