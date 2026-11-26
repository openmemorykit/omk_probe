import { describe, expect, it } from 'vitest'
import { guardActive } from '../../../src/client/domain/release-guard'
import { GuardKind, type CloseOnPress } from '../../../src/client/domain/step-plan'
import { Control, ControlGroup } from '../../../src/shared/controls'
import { ControlRead } from '../../../src/shared/vocabulary'

const CLOSED_AT_MS = 1000
const GUARD_MS = 300
const TRIGGER = 'd0:202'

function closedWith(guard: GuardKind): { atMs: number; close: CloseOnPress } {
  return { atMs: CLOSED_AT_MS, close: { triggers: [TRIGGER], heldControl: { read: ControlRead.Disabled, group: ControlGroup.Player, control: Control.FrontendCancel }, guard, guardMs: GUARD_MS } }
}

describe('guardActive', () => {
  it('never guards without a guard', () => {
    expect(guardActive(closedWith(GuardKind.None), CLOSED_AT_MS, true)).toBe(false)
  })

  it('guards for the given time', () => {
    const closed = closedWith(GuardKind.Timed)
    expect(guardActive(closed, CLOSED_AT_MS + GUARD_MS - 1, false)).toBe(true)
    expect(guardActive(closed, CLOSED_AT_MS + GUARD_MS, false)).toBe(false)
  })

  it('guards until the release, within the cap', () => {
    const closed = closedWith(GuardKind.UntilRelease)
    expect(guardActive(closed, CLOSED_AT_MS + 1, true)).toBe(true)
    expect(guardActive(closed, CLOSED_AT_MS + 1, false)).toBe(false)
    expect(guardActive(closed, CLOSED_AT_MS + GUARD_MS, true)).toBe(false)
  })
})
