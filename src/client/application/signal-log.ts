import type { JsonValue } from '../../shared/json'
import type { SignalSource } from '../../shared/vocabulary'

export interface SignalEntry {
  readonly atMs: number
  readonly source: SignalSource
  readonly name: string
  readonly data: JsonValue
}

export interface SignalLog {
  add(entry: SignalEntry): void
  since(atMs: number): readonly SignalEntry[]
}

export const SIGNAL_LOG_CAP = 200

export function createSignalLog(cap: number = SIGNAL_LOG_CAP): SignalLog {
  let entries: readonly SignalEntry[] = []
  return {
    add(entry) {
      entries = [...entries, entry].slice(-cap)
    },
    since(atMs) {
      return entries.filter((entry) => entry.atMs >= atMs)
    },
  }
}
