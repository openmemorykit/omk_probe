import { describe, expect, it } from 'vitest'
import type { EdgeReading, RunnerPorts } from '../../../src/client/application/runner-ports'
import { createStepRunner } from '../../../src/client/application/step-runner'
import { cameraHeldBy } from '../../../src/client/application/step-session'
import { RESTORE_AFTER_MS, type CameraReading } from '../../../src/client/domain/camera-policy'
import { COUNTDOWN_MS } from '../../../src/client/domain/step-cursor'
import { CameraPolicy, GuardKind, KeepInputSwitch, step, StepEndKind, type StepPlan } from '../../../src/client/domain/step-plan'
import { FOCUS_PAD, PageKeyCode, pageKeyDown } from '../../../src/questions/settings'
import type { JsonObject } from '../../../src/shared/json'
import { Control, ControlGroup } from '../../../src/shared/controls'
import {
  ControlRead, EdgeDirection, MappedCommand, PageKeyPhase, ProbeSignal, Question, ReportKind, RunEndReason, Situation, SignalSource,
} from '../../../src/shared/vocabulary'

const START_MS = 1000
const START_FRAME = 50
const FRAME_MS = 16
const SETTLE_MS = 400
const GUARD_MS = 300
const STEP_MS = 2000
const INSTRUCTION = 'Appuie.'
const KEY_K = `${PageKeyPhase.Down}:${PageKeyCode.KeyK}`
const BACK = 'd0:202'
const ON_FOOT_CONTEXT = 0
const THIRD_PERSON_VIEW = 1
const FIRST_PERSON_VIEW = 4
const THIRD_PERSON: CameraReading = { context: ON_FOOT_CONTEXT, view: THIRD_PERSON_VIEW }
const FIRST_PERSON: CameraReading = { context: ON_FOOT_CONTEXT, view: FIRST_PERSON_VIEW }
const VIEW_EDGE = 'd0:0'
const Call = { Focus: 'focus', Release: 'release', Guard: 'guard', KeepOff: 'keepOff', StopLoop: 'stopLoop' } as const
const CLOSE_CALLS = [Call.Release, Call.Guard]
const SWITCH_PRESSES = 2

interface Reported { readonly kind: ReportKind; readonly label: string; readonly data: JsonObject }

class FakeGame {
  nowMs = START_MS
  frame = START_FRAME
  held = false
  nativeFailure: Error | null = null
  hideFailure: Error | null = null
  camera = THIRD_PERSON
  situation: Situation = Situation.OnFoot
  edges: readonly EdgeReading[] = []
  readonly calls: string[] = []
  readonly reports: Reported[] = []
  readonly restored: CameraReading[] = []
  private onFrame: (() => void) | null = null

  readonly ports: RunnerPorts = {
    stamp: () => ({ frame: this.frame, atMs: this.nowMs }),
    startFrameLoop: (handler) => { this.onFrame = handler },
    stopFrameLoop: () => { this.onFrame = null; this.calls.push(Call.StopLoop) },
    applyFocus: () => { this.calls.push(Call.Focus) },
    setKeepInput: (keepInput) => { if (!keepInput) this.calls.push(Call.KeepOff) },
    releaseFocus: () => { this.calls.push(Call.Release) },
    applyBlocking: () => undefined,
    blockGuardControls: () => { this.calls.push(Call.Guard) },
    blockCamera: () => undefined,
    readEdges: () => this.edges,
    readAxes: () => [],
    readValues: () => { if (this.nativeFailure !== null) throw this.nativeFailure; return [] },
    isHeld: () => this.held,
    situation: () => this.situation,
    pauseMenuOpen: () => false,
    readCamera: () => this.camera,
    restoreCamera: (reading) => { this.restored.push(reading) },
    showStep: () => undefined,
    showWaiting: () => undefined,
    hidePage: () => { if (this.hideFailure !== null) throw this.hideFailure },
    report: (_question, kind, label, data) => { this.reports.push({ kind, label, data }) },
  }

  tick(): void {
    this.nowMs += FRAME_MS
    this.frame += 1
    this.onFrame?.()
  }

  tickFor(durationMs: number): void {
    const end = this.nowMs + durationMs
    while (this.nowMs < end) this.tick()
  }

  recorded(): string {
    return JSON.stringify(this.reports.filter((reported) => reported.kind === ReportKind.StepRecorded))
  }
}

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
