import { describe, expect, it } from 'vitest'
import { BASE_VALUES, CameraPolicy, DEFAULT_MAX_DURATION_MS, step, StepEndKind, watchControls } from '../../../src/client/domain/step-plan'
import { Control, ControlGroup } from '../../../src/shared/controls'
import { ControlRead, Situation } from '../../../src/shared/vocabulary'

const STEP_ID = 's2.keepOn'
const INSTRUCTION = 'Appuie sur A.'

describe('step', () => {
  it('fills the defaults', () => {
    const plan = step(STEP_ID, INSTRUCTION)
    expect(plan).toMatchObject({ requires: Situation.Any, maxDurationMs: DEFAULT_MAX_DURATION_MS, end: { kind: StepEndKind.Timeout }, focus: null, camera: CameraPolicy.None })
    expect(plan.watch.values).toEqual(BASE_VALUES)
  })

  it('keeps the given options', () => {
    expect(step(STEP_ID, INSTRUCTION, { requires: Situation.Car }).requires).toBe(Situation.Car)
  })

  it('builds control watches', () => {
    expect(watchControls(ControlRead.Normal, ControlGroup.Frontend, [Control.FrontendPause])).toEqual([
      { read: ControlRead.Normal, group: ControlGroup.Frontend, control: Control.FrontendPause },
    ])
  })
})
