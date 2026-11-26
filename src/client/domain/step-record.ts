import type { ControlGroup } from '../../shared/controls'
import type { JsonObject } from '../../shared/json'
import type { ValueOf } from '../../shared/value-of'
import type { ControlRead, EdgeDirection, SignalSource, StepEndReason } from '../../shared/vocabulary'

export interface FrameStamp {
  readonly frame: number
  readonly atMs: number
}

export const EventKind = { Edge: 'edge', Value: 'value', Signal: 'signal' } as const
export type EventKind = ValueOf<typeof EventKind>

export type SampleValue = number | boolean | string

export interface StepEvent {
  readonly at: FrameStamp
  readonly kind: EventKind
  readonly name: string
  readonly value: SampleValue
}

export interface StepRecord {
  readonly stepId: string
  readonly start: FrameStamp
  readonly events: readonly StepEvent[]
  readonly lastValues: Readonly<Record<string, SampleValue>>
  readonly dropped: number
}

export const STEP_EVENT_CAP = 150

export function edgeName(read: ControlRead, group: ControlGroup, control: number): string {
  return `${read}${group}:${control}`
}

export function signalName(source: SignalSource, name: string): string {
  return `${source}:${name}`
}

export function openRecord(stepId: string, start: FrameStamp): StepRecord {
  return { stepId, start, events: [], lastValues: {}, dropped: 0 }
}

export function recordEdge(record: StepRecord, at: FrameStamp, name: string, direction: EdgeDirection): StepRecord {
  return append(record, { at, kind: EventKind.Edge, name, value: direction })
}

export function recordSignal(record: StepRecord, at: FrameStamp, name: string): StepRecord {
  return append(record, { at, kind: EventKind.Signal, name, value: true })
}

export function recordValue(record: StepRecord, at: FrameStamp, name: string, value: SampleValue): StepRecord {
  if (record.lastValues[name] === value) return record
  const remembered = { ...record, lastValues: { ...record.lastValues, [name]: value } }
  return append(remembered, { at, kind: EventKind.Value, name, value })
}

export function closeRecord(record: StepRecord, end: FrameStamp, reason: StepEndReason): JsonObject {
  return {
    stepId: record.stepId,
    startFrame: record.start.frame,
    durationFrames: end.frame - record.start.frame,
    durationMs: end.atMs - record.start.atMs,
    reason,
    dropped: record.dropped,
    events: record.events.map((event) => [
      event.at.frame - record.start.frame, event.at.atMs - record.start.atMs, event.kind, event.name, event.value,
    ]),
  }
}

function append(record: StepRecord, event: StepEvent): StepRecord {
  if (record.events.length >= STEP_EVENT_CAP) return { ...record, dropped: record.dropped + 1 }
  return { ...record, events: [...record.events, event] }
}
