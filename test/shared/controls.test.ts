import { describe, expect, it } from 'vitest'
import { GUARD_CONTROLS, PAD_CONTROLS, PAUSE_CONTROLS } from '../../src/shared/controls'

describe('control lists', () => {
  it('lists each pad control once', () => {
    expect(new Set(PAD_CONTROLS).size).toBe(PAD_CONTROLS.length)
  })

  it('guards every pause control', () => {
    expect(PAUSE_CONTROLS.every((control) => GUARD_CONTROLS.includes(control))).toBe(true)
  })
})
