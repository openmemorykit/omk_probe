import type { ValueOf } from '../../shared/value-of'
import { CameraPolicy } from './step-plan'

export interface CameraReading {
  readonly context: number
  readonly view: number
}

export interface CameraHold {
  readonly sinceMs: number
  readonly memorized: CameraReading
  readonly restoreChecked: boolean
}

export const CameraAction = { None: 'none', Block: 'block', BlockAndRestore: 'blockAndRestore' } as const
export type CameraAction = ValueOf<typeof CameraAction>

export const RESTORE_AFTER_MS = 300

export function stepCamera(policy: CameraPolicy, hold: CameraHold | null, current: CameraReading, nowMs: number): { action: CameraAction; hold: CameraHold | null } {
  if (policy === CameraPolicy.None || hold === null) return { action: CameraAction.None, hold }
  if (policy === CameraPolicy.BlockWhileHeld || hold.restoreChecked || nowMs - hold.sinceMs < RESTORE_AFTER_MS) {
    return { action: CameraAction.Block, hold }
  }
  const action = needsRestore(current, hold.memorized) ? CameraAction.BlockAndRestore : CameraAction.Block
  return { action, hold: { ...hold, restoreChecked: true } }
}

function needsRestore(current: CameraReading, memorized: CameraReading): boolean {
  return current.context === memorized.context && current.view !== memorized.view
}
