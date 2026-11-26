import { describe, expect, it } from 'vitest'
import { closeOnTrigger, EMPTY_SESSION, noteSignal, startSession } from '../../../src/client/application/step-session'
import { GuardKind, step } from '../../../src/client/domain/step-plan'
import { Control, ControlGroup } from '../../../src/shared/controls'
import { ControlRead } from '../../../src/shared/vocabulary'

const STAMP = { frame: 10, atMs: 160 }
const LATER_MS = 400
const BACK = 'd0:202'
const OTHER = 'd0:201'
const SIGNAL = 'probe:closed'
const GUARD_MS = 300
const CLOSE = { triggers: [BACK], heldControl: { read: ControlRead.Disabled, group: ControlGroup.Player, control: Control.FrontendCancel }, guard: GuardKind.Timed, guardMs: GUARD_MS }
const PLAN = step('s4.test', 'Appuie sur B.', { closeOnPress: CLOSE })

describe('step session', () => {
  it('ignores a signal before the step started', () => {
    expect(noteSignal(EMPTY_SESSION, STAMP, SIGNAL)).toBe(EMPTY_SESSION)
  })

  it('closes on its trigger only, and only once', () => {
    const session = startSession(PLAN, STAMP)
    expect(closeOnTrigger(session, PLAN, OTHER, STAMP.atMs)).toBe(session)
    const closed = closeOnTrigger(session, PLAN, BACK, STAMP.atMs)
    expect(closed.closed).toEqual({ atMs: STAMP.atMs, close: CLOSE })
    expect(closeOnTrigger(closed, PLAN, BACK, LATER_MS)).toBe(closed)
  })
})
