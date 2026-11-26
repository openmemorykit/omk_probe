import { describe, expect, it } from 'vitest'
import { createStepRunner } from '../../../src/client/application/step-runner'
import { cameraHeldBy } from '../../../src/client/application/step-session'
import { RESTORE_AFTER_MS, type CameraReading } from '../../../src/client/domain/camera-policy'
import { COUNTDOWN_MS } from '../../../src/client/domain/step-cursor'
import { CameraPolicy, GuardKind, KeepInputSwitch, step, StepEndKind, type StepPlan } from '../../../src/client/domain/step-plan'
import { FOCUS_PAD, PageKeyCode, pageKeyDown } from '../../../src/questions/settings'
import { Control, ControlGroup } from '../../../src/shared/controls'
import {
  ControlRead, EdgeDirection, MappedCommand, PageKeyPhase, ProbeSignal, Question, ReportKind, RunEndReason, Situation, SignalSource,
} from '../../../src/shared/vocabulary'
import { Call, FakeGame, FRAME_MS, ON_FOOT_CONTEXT, THIRD_PERSON } from './fake-game'

const SETTLE_MS = 400
const GUARD_MS = 300
const STEP_MS = 2000
const INSTRUCTION = 'Appuie.'
const KEY_K = `${PageKeyPhase.Down}:${PageKeyCode.KeyK}`
const BACK = 'd0:202'
const FIRST_PERSON_VIEW = 4
const FIRST_PERSON: CameraReading = { context: ON_FOOT_CONTEXT, view: FIRST_PERSON_VIEW }
const VIEW_EDGE = 'd0:0'
const CLOSE_CALLS = [Call.Release, Call.Guard]
const SWITCH_PRESSES = 2


function pressesOf(triggers: readonly string[], count: number): StepPlan['end'] {
  return { kind: StepEndKind.Presses, triggers, count, settleMs: SETTLE_MS }
}

describe('step runner', () => {
  it('runs a step from the countdown to its report, then resolves', async () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    const done = runner.run(Question.S1, [step('s1.test', INSTRUCTION, { focus: FOCUS_PAD, end: pressesOf([pageKeyDown(PageKeyCode.KeyK)], 1) })])
    game.tickFor(COUNTDOWN_MS)
    runner.signal(SignalSource.PageKey, KEY_K)
    game.tickFor(SETTLE_MS + FRAME_MS)
    await expect(done).resolves.toBe(RunEndReason.Completed)
    expect(game.reports.map((reported) => reported.kind)).toEqual([ReportKind.StepStarted, ReportKind.StepRecorded, ReportKind.QuestionDone])
    expect(game.calls).toEqual([Call.Focus, Call.Release, Call.StopLoop])
    expect(game.recorded()).toContain(pageKeyDown(PageKeyCode.KeyK))
  })

  it('releases the focus on the closing press and guards until the release', () => {
    const game = new FakeGame()
    const heldControl = { read: ControlRead.Disabled, group: ControlGroup.Player, control: Control.FrontendCancel }
    const closeOnPress = { triggers: [BACK], heldControl, guard: GuardKind.UntilRelease, guardMs: GUARD_MS }
    void createStepRunner(game.ports).run(Question.S4, [step('s4.test', INSTRUCTION, { focus: FOCUS_PAD, closeOnPress, end: pressesOf([BACK], 1) })])
    game.tickFor(COUNTDOWN_MS)
    game.held = true
    game.edges = [{ name: BACK, direction: EdgeDirection.Pressed }]
    game.tick()
    game.edges = []
    game.tick()
    game.held = false
    game.tickFor(SETTLE_MS + FRAME_MS)
    expect(game.calls.slice(1, 1 + CLOSE_CALLS.length)).toEqual(CLOSE_CALLS)
    expect(game.calls.filter((call) => call === Call.Release)).toHaveLength(1)
    expect(game.recorded()).toContain(ProbeSignal.Closed)
    expect(game.recorded()).toContain(ProbeSignal.GuardEnded)
  })

  it('restores the memorized view once the hold passes the threshold', () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    void runner.run(Question.S5, [step('s5.test', INSTRUCTION, { camera: CameraPolicy.BlockAndRestore, maxDurationMs: STEP_MS })])
    game.tickFor(COUNTDOWN_MS)
    runner.signal(SignalSource.Mapping, MappedCommand.RadialDown)
    game.camera = FIRST_PERSON
    game.tickFor(RESTORE_AFTER_MS + FRAME_MS)
    expect(game.restored).toEqual([THIRD_PERSON])
  })

  it('starts the hold on the View edge alone, names its trigger and keeps the first memorized view', () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    void runner.run(Question.S5, [step('s5.test', INSTRUCTION, { camera: CameraPolicy.BlockAndRestore, maxDurationMs: STEP_MS })])
    game.tickFor(COUNTDOWN_MS)
    game.edges = [{ name: VIEW_EDGE, direction: EdgeDirection.Pressed }]
    game.tick()
    game.edges = []
    game.camera = FIRST_PERSON
    runner.signal(SignalSource.Mapping, MappedCommand.RadialDown)
    game.tickFor(RESTORE_AFTER_MS + FRAME_MS)
    expect(game.restored).toEqual([THIRD_PERSON])
    game.tickFor(STEP_MS)
    expect(game.recorded()).toContain(cameraHeldBy(VIEW_EDGE))
  })

  it('memorizes the view of the frame before the press, even when the view changes in the press frame', () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    void runner.run(Question.S5, [step('s5.test', INSTRUCTION, { camera: CameraPolicy.BlockAndRestore, maxDurationMs: STEP_MS })])
    game.tickFor(COUNTDOWN_MS)
    game.tick()
    game.camera = FIRST_PERSON
    game.edges = [{ name: VIEW_EDGE, direction: EdgeDirection.Pressed }]
    game.tick()
    game.edges = []
    game.tickFor(RESTORE_AFTER_MS + FRAME_MS)
    expect(game.restored).toEqual([THIRD_PERSON])
  })

  it('names the View trigger without holding the camera when the policy is none', () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    void runner.run(Question.S5, [step('s5.test', INSTRUCTION, { camera: CameraPolicy.None, maxDurationMs: STEP_MS })])
    game.tickFor(COUNTDOWN_MS)
    game.edges = [{ name: VIEW_EDGE, direction: EdgeDirection.Pressed }]
    game.tick()
    game.edges = []
    game.camera = FIRST_PERSON
    game.tickFor(STEP_MS)
    expect(game.restored).toEqual([])
    expect(game.recorded()).toContain(cameraHeldBy(VIEW_EDGE))
  })

  it('switches keepInput off on the first page key only', () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    const end = pressesOf([pageKeyDown(PageKeyCode.KeyK)], SWITCH_PRESSES)
    void runner.run(Question.S1, [step('s1.test', INSTRUCTION, { focus: FOCUS_PAD, keepInputSwitch: KeepInputSwitch.OnFirstPageKey, end })])
    game.tickFor(COUNTDOWN_MS)
    runner.signal(SignalSource.PageKey, KEY_K)
    runner.signal(SignalSource.PageKey, KEY_K)
    expect(game.calls.filter((call) => call === Call.KeepOff)).toHaveLength(1)
  })

  it('aborts, releases the focus and resolves as aborted', async () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    const done = runner.run(Question.S1, [step('s1.test', INSTRUCTION, { focus: FOCUS_PAD })])
    game.tickFor(COUNTDOWN_MS)
    runner.abort()
    await expect(done).resolves.toBe(RunEndReason.Aborted)
    expect(game.calls).toContain(Call.Release)
    expect(runner.isRunning()).toBe(false)
  })

  it('aborts on the first native failure, gives the focus back and logs one failure line', async () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    const done = runner.run(Question.S1, [step('s1.test', INSTRUCTION, { focus: FOCUS_PAD })])
    game.tickFor(COUNTDOWN_MS)
    game.nativeFailure = new Error('native cassée')
    game.tick()
    await expect(done).resolves.toBe(RunEndReason.Aborted)
    expect(game.calls).toEqual([Call.Focus, Call.Release, Call.StopLoop])
    expect(runner.isRunning()).toBe(false)
    const failures = game.reports.filter((reported) => reported.kind === ReportKind.Failure)
    expect(failures).toHaveLength(1)
    expect(JSON.stringify(failures[0]?.data)).toContain('native cassée')
    game.tick()
    expect(game.reports.filter((reported) => reported.kind === ReportKind.Failure)).toHaveLength(1)
  })

  it('is free again when finishing throws', async () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    const done = runner.run(Question.S1, [step('s1.test', INSTRUCTION, { focus: FOCUS_PAD })])
    game.tickFor(COUNTDOWN_MS)
    game.hideFailure = new Error('page absente')
    expect(() => runner.abort()).toThrow('page absente')
    await expect(done).resolves.toBe(RunEndReason.Aborted)
    expect(runner.isRunning()).toBe(false)
  })

  it('logs the failure once when finishing throws inside a frame', async () => {
    const game = new FakeGame()
    const runner = createStepRunner(game.ports)
    const done = runner.run(Question.S1, [step('s1.test', INSTRUCTION, { focus: FOCUS_PAD, end: pressesOf([pageKeyDown(PageKeyCode.KeyK)], 1) })])
    game.tickFor(COUNTDOWN_MS)
    runner.signal(SignalSource.PageKey, KEY_K)
    game.hideFailure = new Error('page absente')
    game.tickFor(SETTLE_MS + FRAME_MS)
    await expect(done).resolves.toBe(RunEndReason.Completed)
    const failures = game.reports.filter((reported) => reported.kind === ReportKind.Failure)
    expect(failures).toHaveLength(1)
    expect(JSON.stringify(failures[0]?.data)).toContain('page absente')
    expect(runner.isRunning()).toBe(false)
  })

  it('reports why it waits', () => {
    const game = new FakeGame()
    void createStepRunner(game.ports).run(Question.S5, [step('s5.test', INSTRUCTION, { requires: Situation.Car })])
    game.tickFor(COUNTDOWN_MS)
    expect(game.reports.map((reported) => reported.kind)).toEqual([ReportKind.Waiting])
  })
})
