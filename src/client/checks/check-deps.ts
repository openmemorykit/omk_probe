import type { RunControl } from '../application/run-control'
import type { SignalLog } from '../application/signal-log'
import type { JsonObject, JsonValue } from '../../shared/json'

export interface CheckDeps {
  readonly signals: SignalLog
  readonly control: RunControl
  readonly now: () => number
}

export type Check = (deps: CheckDeps) => Promise<JsonObject>

export function signalsSince(deps: CheckDeps, atMs: number): JsonValue[] {
  return deps.signals.since(atMs).map((entry) => ({ afterMs: entry.atMs - atMs, source: entry.source, name: entry.name, data: entry.data }))
}
