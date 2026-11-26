import { describe, expect, it } from 'vitest'
import {
  closeRecord, edgeName, EventKind, openRecord, recordEdge, recordSignal, recordValue, signalName, STEP_EVENT_CAP, type FrameStamp,
} from '../../../src/client/domain/step-record'
import { Control, ControlGroup } from '../../../src/shared/controls'
import { ControlRead, EdgeDirection, MappedCommand, SignalSource, StepEndReason, WatchedValue } from '../../../src/shared/vocabulary'

const FRAME_MS = 16
const START_FRAME = 100
const STEP_ID = 's5.foot.none'
const FIRST_VIEW = 1
const SECOND_VIEW = 2
const ACCEPT_EDGE = 'd0:201'
const RADIAL_SIGNAL = 'mapping:+omk_probe_radial'

function stampAt(frame: number): FrameStamp {
  return { frame, atMs: frame * FRAME_MS }
}

describe('step record', () => {
  it('names edges and signals', () => {
    expect(edgeName(ControlRead.Disabled, ControlGroup.Player, Control.FrontendAccept)).toBe(ACCEPT_EDGE)
    expect(signalName(SignalSource.Mapping, MappedCommand.RadialDown)).toBe(RADIAL_SIGNAL)
  })

  it('records an edge at its frame', () => {
    const record = recordEdge(openRecord(STEP_ID, stampAt(START_FRAME)), stampAt(START_FRAME + 1), ACCEPT_EDGE, EdgeDirection.Pressed)
    expect(record.events).toEqual([{ at: stampAt(START_FRAME + 1), kind: EventKind.Edge, name: ACCEPT_EDGE, value: EdgeDirection.Pressed }])
  })

  it('writes a value the first time and then only when it changes', () => {
    const opened = openRecord(STEP_ID, stampAt(START_FRAME))
    const values = [FIRST_VIEW, FIRST_VIEW, SECOND_VIEW, SECOND_VIEW]
    const record = values.reduce((current, view, offset) => recordValue(current, stampAt(START_FRAME + offset), WatchedValue.PedView, view), opened)
    expect(record.events.map((event) => event.value)).toEqual([FIRST_VIEW, SECOND_VIEW])
  })

  it('caps the events and counts the dropped ones', () => {
    const extra = 3
    const opened = openRecord(STEP_ID, stampAt(START_FRAME))
    const frames = Array.from({ length: STEP_EVENT_CAP + extra }, (_, offset) => START_FRAME + offset)
    const record = frames.reduce((current, frame) => recordSignal(current, stampAt(frame), RADIAL_SIGNAL), opened)
    expect([record.events.length, record.dropped]).toEqual([STEP_EVENT_CAP, extra])
  })

  it('keeps deduplicating values after the cap', () => {
    const opened = openRecord(STEP_ID, stampAt(START_FRAME))
    const full = Array.from({ length: STEP_EVENT_CAP }, (_, offset) => offset).reduce((current, frame) => recordSignal(current, stampAt(frame), RADIAL_SIGNAL), opened)
    const changed = recordValue(full, stampAt(START_FRAME), WatchedValue.PedView, FIRST_VIEW)
    const repeated = recordValue(changed, stampAt(START_FRAME + 1), WatchedValue.PedView, FIRST_VIEW)
    expect(repeated.dropped).toBe(1)
  })

  it('closes into offsets relative to the start', () => {
    const offsetFrames = 2
    const opened = openRecord(STEP_ID, stampAt(START_FRAME))
    const record = recordEdge(opened, stampAt(START_FRAME + offsetFrames), ACCEPT_EDGE, EdgeDirection.Released)
    expect(closeRecord(record, stampAt(START_FRAME + offsetFrames), StepEndReason.Completed)).toEqual({
      stepId: STEP_ID,
      startFrame: START_FRAME,
      durationFrames: offsetFrames,
      durationMs: offsetFrames * FRAME_MS,
      reason: StepEndReason.Completed,
      dropped: 0,
      events: [[offsetFrames, offsetFrames * FRAME_MS, EventKind.Edge, ACCEPT_EDGE, EdgeDirection.Released]],
    })
  })
})
