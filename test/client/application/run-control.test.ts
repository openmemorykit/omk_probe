import { describe, expect, it } from 'vitest'
import { createRunControl } from '../../../src/client/application/run-control'

describe('run control', () => {
  it('refuses a second run while busy', () => {
    const control = createRunControl()
    expect(control.begin()).toBe(true)
    expect(control.begin()).toBe(false)
    control.end()
    expect(control.begin()).toBe(true)
  })

  it('consumes a skip once and clears the stop on begin', () => {
    const control = createRunControl()
    control.skip()
    expect([control.takeSkip(), control.takeSkip()]).toEqual([true, false])
    control.stop()
    expect(control.isStopped()).toBe(true)
    control.end()
    control.begin()
    expect(control.isStopped()).toBe(false)
  })

  it('forgets a skip asked before the current question started', () => {
    const control = createRunControl()
    control.begin()
    control.skip()
    control.enterQuestion()
    expect(control.takeSkip()).toBe(false)
    control.skip()
    expect(control.takeSkip()).toBe(true)
  })
})
