import { describe, expect, it } from 'vitest'
import { createStepRunner } from '../../../src/client/application/step-runner'
import { COUNTDOWN_MS } from '../../../src/client/domain/step-cursor'
import { step } from '../../../src/client/domain/step-plan'
import { WITNESS_MS, witnessStep } from '../../../src/questions/witness-step'
import type { JsonObject } from '../../../src/shared/json'
import { PageKeyPhase, Question, ReportKind, SignalSource, StepEndReason, WitnessAnswer } from '../../../src/shared/vocabulary'
import { FakeGame, FRAME_MS } from './fake-game'

const WITNESS_ID = 's5.test.witness'
const WITNESS_QUESTION = 'As-tu vu un éclair ?'
const KEY_Y = `${PageKeyPhase.Down}:KeyY`
const KEY_U = `${PageKeyPhase.Down}:KeyU`
const KEY_N = `${PageKeyPhase.Down}:KeyN`
const ANSWER_DELAY_MS = 160
const STEP_MS = 2000
const INSTRUCTION = 'Appuie.'

function witnessReports(game: FakeGame): JsonObject[] {
  return game.reports.filter((reported) => reported.kind === ReportKind.Witness).map((reported) => reported.data)
}

function stepReason(game: FakeGame): unknown {
  return game.reports.find((reported) => reported.kind === ReportKind.StepRecorded)?.data.reason
}

function askWitness(game: FakeGame): ReturnType<typeof createStepRunner> {
  const runner = createStepRunner(game.ports)
  void runner.run(Question.S5, [witnessStep(WITNESS_ID, WITNESS_QUESTION)])
  game.tickFor(COUNTDOWN_MS)
  game.tickFor(ANSWER_DELAY_MS)
  return runner
}

describe('witness step', () => {
  it('ends a witness step on Y and reports yes with its delay', () => {
    const game = new FakeGame()
    const runner = askWitness(game)
    runner.signal(SignalSource.PageKey, KEY_Y)
    runner.signal(SignalSource.PageKey, KEY_U)
    game.tickFor(FRAME_MS)
    expect(runner.isRunning()).toBe(false)
    expect(witnessReports(game)).toEqual([{ stepId: WITNESS_ID, question: WITNESS_QUESTION, answer: WitnessAnswer.Yes, afterMs: ANSWER_DELAY_MS }])
    expect(stepReason(game)).toBe(StepEndReason.Completed)
  })

  it('reports no on U', () => {
    const game = new FakeGame()
    const runner = askWitness(game)
    runner.signal(SignalSource.PageKey, KEY_U)
    game.tickFor(FRAME_MS)
    expect(witnessReports(game).map((data) => data.answer)).toEqual([WitnessAnswer.No])
  })

  it('reports no answer when the witness step times out', () => {
    const game = new FakeGame()
    const runner = askWitness(game)
    runner.signal(SignalSource.PageKey, KEY_N)
    game.tickFor(WITNESS_MS)
    expect(runner.isRunning()).toBe(false)
    expect(witnessReports(game)).toEqual([{ stepId: WITNESS_ID, question: WITNESS_QUESTION, answer: WitnessAnswer.None, afterMs: null }])
    expect(stepReason(game)).toBe(StepEndReason.Timeout)
  })

  it('sends no witness report for an ordinary step', () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    void runner.run(Question.S1, [step('s1.test', INSTRUCTION, { maxDurationMs: STEP_MS })])
    game.tickFor(COUNTDOWN_MS)
    runner.signal(SignalSource.PageKey, KEY_Y)
    game.tickFor(STEP_MS)
    expect(witnessReports(game)).toEqual([])
  })
})
