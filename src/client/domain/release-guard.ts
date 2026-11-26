import { GuardKind, type CloseOnPress } from './step-plan'

export interface ClosedBy {
  readonly atMs: number
  readonly close: CloseOnPress
}

export function guardActive(closed: ClosedBy, nowMs: number, heldControlDown: boolean): boolean {
  const elapsed = nowMs - closed.atMs
  switch (closed.close.guard) {
    case GuardKind.None: return false
    case GuardKind.Timed: return elapsed < closed.close.guardMs
    case GuardKind.UntilRelease: return heldControlDown && elapsed < closed.close.guardMs
  }
}
