import { describe, expect, it } from 'vitest'
import { CameraAction, RESTORE_AFTER_MS, stepCamera, type CameraHold } from '../../../src/client/domain/camera-policy'
import { CameraPolicy } from '../../../src/client/domain/step-plan'

const ON_FOOT = 0
const THIRD_PERSON = 1
const FIRST_PERSON = 4
const HELD_AT_MS = 2000
const HOLD: CameraHold = { sinceMs: HELD_AT_MS, memorized: { context: ON_FOOT, view: THIRD_PERSON }, restoreChecked: false }
const CHANGED = { context: ON_FOOT, view: FIRST_PERSON }
const SAME = { context: ON_FOOT, view: THIRD_PERSON }

describe('stepCamera', () => {
  it('does nothing without a policy or a hold', () => {
    expect(stepCamera(CameraPolicy.None, HOLD, CHANGED, HELD_AT_MS).action).toBe(CameraAction.None)
    expect(stepCamera(CameraPolicy.BlockWhileHeld, null, CHANGED, HELD_AT_MS).action).toBe(CameraAction.None)
  })

  it('blocks while held', () => {
    expect(stepCamera(CameraPolicy.BlockWhileHeld, HOLD, CHANGED, HELD_AT_MS + RESTORE_AFTER_MS).action).toBe(CameraAction.Block)
  })

  it('restores a changed view once the hold reaches the threshold, and only once', () => {
    expect(stepCamera(CameraPolicy.BlockAndRestore, HOLD, CHANGED, HELD_AT_MS + RESTORE_AFTER_MS - 1).action).toBe(CameraAction.Block)
    const restored = stepCamera(CameraPolicy.BlockAndRestore, HOLD, CHANGED, HELD_AT_MS + RESTORE_AFTER_MS)
    expect(restored.action).toBe(CameraAction.BlockAndRestore)
    expect(stepCamera(CameraPolicy.BlockAndRestore, restored.hold, CHANGED, HELD_AT_MS + RESTORE_AFTER_MS + 1).action).toBe(CameraAction.Block)
  })

  it('does not restore a view that did not change', () => {
    expect(stepCamera(CameraPolicy.BlockAndRestore, HOLD, SAME, HELD_AT_MS + RESTORE_AFTER_MS).action).toBe(CameraAction.Block)
  })
})
