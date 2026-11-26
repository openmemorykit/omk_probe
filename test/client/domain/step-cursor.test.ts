import { describe, expect, it } from 'vitest'
import { advance, COUNTDOWN_MS, CursorInputKind, EffectKind, RunPhase, startRun, WaitReason, type CursorInput, type RunState } from '../../../src/client/domain/step-cursor'
import { step, StepEndKind, type StepPlan } from '../../../src/client/domain/step-plan'
import { RunEndReason, Situation, StepEndReason } from '../../../src/shared/vocabulary'

const START_MS = 10_000
const MAX_MS = 5000
const SETTLE_MS = 800
const TRIGGER = 'd0:0'
const OTHER_TRIGGER = 'd0:201'
const INSTRUCTION = 'Appuie.'
const PRESS_COUNT = 2
const TIMEOUT_STEP_ID = 'timeout'
const PRESS_STEP_ID = 'presses'
const TIMEOUT_STEP = step(TIMEOUT_STEP_ID, INSTRUCTION, { maxDurationMs: MAX_MS })
const PRESS_STEP = step(PRESS_STEP_ID, INSTRUCTION, { maxDurationMs: MAX_MS, end: { kind: StepEndKind.Presses, triggers: [TRIGGER], count: PRESS_COUNT, settleMs: SETTLE_MS } })
const SEEN_STEP = step('seen', INSTRUCTION, { end: { kind: StepEndKind.AllSeen, triggers: [TRIGGER, OTHER_TRIGGER], settleMs: SETTLE_MS } })
const SUBMIT_STEP = step('submit', INSTRUCTION, { end: { kind: StepEndKind.Submit } })
const CAR_STEP = step('car', INSTRUCTION, { requires: Situation.Car })

function tick(nowMs: number, situation: Situation = Situation.OnFoot, pauseMenuOpen = false): CursorInput {
  return { kind: CursorInputKind.Tick, nowMs, situation, pauseMenuOpen }
}

function running(steps: readonly StepPlan[]): RunState {
  return advance(startRun(steps, START_MS), tick(START_MS + COUNTDOWN_MS)).state
}

function kinds(result: { effects: readonly { kind: string }[] }): string[] {
  return result.effects.map((effect) => effect.kind)
}

describe('step cursor', () => {
  it('starts the first step after the countdown', () => {
    const state = startRun([TIMEOUT_STEP], START_MS)
    expect(kinds(advance(state, tick(START_MS + COUNTDOWN_MS - 1)))).toEqual([])
    expect(kinds(advance(state, tick(START_MS + COUNTDOWN_MS)))).toEqual([EffectKind.StartStep])
  })

  it('waits for the required situation, says why once, then counts down again', () => {
    const waiting = advance(startRun([CAR_STEP], START_MS), tick(START_MS + COUNTDOWN_MS))
    expect(waiting.effects).toEqual([{ kind: EffectKind.Waiting, step: CAR_STEP, reason: WaitReason.Situation }])
    const still = advance(waiting.state, tick(START_MS + COUNTDOWN_MS + 1))
    expect(still.effects).toEqual([])
    const cleared = advance(still.state, tick(START_MS + COUNTDOWN_MS + 1, Situation.Car))
    expect(kinds(cleared)).toEqual([EffectKind.Waiting])
    expect(kinds(advance(cleared.state, tick(START_MS + COUNTDOWN_MS + 1 + COUNTDOWN_MS, Situation.Car)))).toEqual([EffectKind.StartStep])
  })

  it('waits while the pause menu is open', () => {
    const result = advance(startRun([TIMEOUT_STEP], START_MS), tick(START_MS + COUNTDOWN_MS, Situation.OnFoot, true))
    expect(result.effects).toEqual([{ kind: EffectKind.Waiting, step: TIMEOUT_STEP, reason: WaitReason.PauseMenu }])
  })

  it('completes a timed step at its duration and finishes the run', () => {
    const state = running([TIMEOUT_STEP])
    const result = advance(state, tick(state.phaseStartedAtMs + MAX_MS))
    expect(result.effects).toEqual([
      { kind: EffectKind.EndStep, step: TIMEOUT_STEP, reason: StepEndReason.Completed },
      { kind: EffectKind.Finish, reason: RunEndReason.Completed },
    ])
  })

  it('counts presses, settles, then moves to the next step', () => {
    const state = running([PRESS_STEP, TIMEOUT_STEP])
    const pressedAt = state.phaseStartedAtMs + 1
    const once = advance(state, { kind: CursorInputKind.Press, nowMs: pressedAt, trigger: TRIGGER })
    const ignored = advance(once.state, { kind: CursorInputKind.Press, nowMs: pressedAt, trigger: OTHER_TRIGGER })
    const twice = advance(ignored.state, { kind: CursorInputKind.Press, nowMs: pressedAt, trigger: TRIGGER })
    expect(twice.state.phase).toBe(RunPhase.Settling)
    const settled = advance(twice.state, tick(pressedAt + SETTLE_MS))
    expect(kinds(settled)).toEqual([EffectKind.EndStep])
    expect([settled.state.index, settled.state.phase]).toEqual([1, RunPhase.Countdown])
  })

  it('times out a step that never reached its end', () => {
    const state = running([PRESS_STEP])
    const result = advance(state, tick(state.phaseStartedAtMs + MAX_MS))
    expect(result.effects[0]).toEqual({ kind: EffectKind.EndStep, step: PRESS_STEP, reason: StepEndReason.Timeout })
  })

  it('settles once every trigger was seen, duplicates ignored', () => {
    const state = running([SEEN_STEP])
    const at = state.phaseStartedAtMs + 1
    const first = advance(state, { kind: CursorInputKind.Press, nowMs: at, trigger: TRIGGER })
    const again = advance(first.state, { kind: CursorInputKind.Press, nowMs: at, trigger: TRIGGER })
    expect(again.state.phase).toBe(RunPhase.Running)
    expect(advance(again.state, { kind: CursorInputKind.Press, nowMs: at, trigger: OTHER_TRIGGER }).state.phase).toBe(RunPhase.Settling)
  })

  it('completes a submit step on the page submit', () => {
    const state = running([SUBMIT_STEP])
    expect(kinds(advance(state, { kind: CursorInputKind.PageSubmit, nowMs: state.phaseStartedAtMs + 1 }))).toEqual([EffectKind.EndStep, EffectKind.Finish])
  })

  it('ignores presses during the countdown', () => {
    const state = startRun([PRESS_STEP], START_MS)
    expect(advance(state, { kind: CursorInputKind.Press, nowMs: START_MS, trigger: TRIGGER }).state).toBe(state)
  })

  it('skips the current step', () => {
    const state = running([PRESS_STEP, TIMEOUT_STEP])
    const result = advance(state, { kind: CursorInputKind.Skip, nowMs: state.phaseStartedAtMs + 1 })
    expect(result.effects).toEqual([{ kind: EffectKind.EndStep, step: PRESS_STEP, reason: StepEndReason.Skipped }])
  })

  it('aborts the run', () => {
    const state = running([PRESS_STEP, TIMEOUT_STEP])
    const result = advance(state, { kind: CursorInputKind.Abort, nowMs: state.phaseStartedAtMs + 1 })
    expect(result.effects).toEqual([
      { kind: EffectKind.EndStep, step: PRESS_STEP, reason: StepEndReason.Aborted },
      { kind: EffectKind.Finish, reason: RunEndReason.Aborted },
    ])
    expect(result.state.phase).toBe(RunPhase.Done)
  })
})
