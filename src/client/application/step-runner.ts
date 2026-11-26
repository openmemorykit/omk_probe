import { edgeName, signalName, type FrameStamp } from '../domain/step-record'
import { CameraAction, stepCamera } from '../domain/camera-policy'
import { guardActive } from '../domain/release-guard'
import { advance, currentStep, CursorInputKind, EffectKind, RunPhase, startRun, type CursorEffect, type CursorInput, type RunState, type WaitReason } from '../domain/step-cursor'
import { CameraPolicy, KeepInputSwitch, type StepPlan } from '../domain/step-plan'
import { Control, ControlGroup } from '../../shared/controls'
import {
  ControlRead, EdgeDirection, MappedCommand, ProbeSignal, ReportKind, RunEndReason, SignalSource, type Question, type StepEndReason,
} from '../../shared/vocabulary'
import type { RunnerPorts } from './runner-ports'
import {
  cameraHeldBy, closeOnTrigger, closeSession, EMPTY_SESSION, holdCamera, noteAnswer, noteEdges, noteSignal, noteValues, releaseCamera, startSession, witnessData,
  type StepSession,
} from './step-session'

const FRAME_LABEL = 'frame'
const VIEW_EDGE = edgeName(ControlRead.Disabled, ControlGroup.Player, Control.NextCamera)
const HOLD_STARTS: readonly string[] = [MappedCommand.RadialDown, MappedCommand.AnyDown]
const HOLD_ENDS: readonly string[] = [MappedCommand.RadialUp, MappedCommand.AnyUp]

export interface StepRunner {
  run(question: Question, steps: readonly StepPlan[]): Promise<RunEndReason>
  signal(source: SignalSource, name: string): void
  submit(): void
  skip(): void
  abort(): void
  isRunning(): boolean
}

class StepRunnerRuntime implements StepRunner {
  private readonly ports: RunnerPorts
  private question: Question | null = null
  private cursor: RunState | null = null
  private session: StepSession = EMPTY_SESSION
  private resolveRun: ((reason: RunEndReason) => void) | null = null

  constructor(ports: RunnerPorts) {
    this.ports = ports
  }

  run(question: Question, steps: readonly StepPlan[]): Promise<RunEndReason> {
    if (this.cursor !== null) return Promise.resolve(RunEndReason.Aborted)
    this.question = question
    this.cursor = startRun(steps, this.ports.stamp().atMs)
    this.session = EMPTY_SESSION
    return new Promise((resolve) => {
      this.resolveRun = resolve
      this.ports.startFrameLoop(() => this.onFrame())
    })
  }

  signal(source: SignalSource, name: string): void {
    const plan = this.activePlan()
    if (plan === null) return
    const at = this.ports.stamp()
    const fullName = signalName(source, name)
    this.session = noteSignal(this.session, at, fullName)
    this.applySignalEffects(plan, source, name, at)
    this.trigger(fullName, at)
  }

  submit(): void { this.feed({ kind: CursorInputKind.PageSubmit, nowMs: this.ports.stamp().atMs }) }
  skip(): void { this.feed({ kind: CursorInputKind.Skip, nowMs: this.ports.stamp().atMs }) }
  abort(): void { this.feed({ kind: CursorInputKind.Abort, nowMs: this.ports.stamp().atMs }) }
  isRunning(): boolean { return this.cursor !== null }

  private activePlan(): StepPlan | null {
    if (this.cursor === null) return null
    return this.cursor.phase === RunPhase.Running || this.cursor.phase === RunPhase.Settling ? currentStep(this.cursor) : null
  }

  private onFrame(): void {
    const question = this.question
    try {
      this.frame()
    } catch (failure) {
      this.failFrame(question, failure)
    }
  }

  private failFrame(question: Question | null, failure: unknown): void {
    try {
      this.abort()
    } finally {
      if (question !== null) this.ports.report(question, ReportKind.Failure, FRAME_LABEL, { message: String(failure) })
    }
  }

  private frame(): void {
    const at = this.ports.stamp()
    const plan = this.activePlan()
    if (plan !== null) {
      this.enforce(plan, at)
      this.sample(plan, at)
    }
    this.feed({ kind: CursorInputKind.Tick, nowMs: at.atMs, situation: this.ports.situation(), pauseMenuOpen: this.ports.pauseMenuOpen() })
  }

  private enforce(plan: StepPlan, at: FrameStamp): void {
    if (this.session.closed === null) this.ports.applyBlocking(plan.blocking)
    else this.enforceGuard(at)
    this.enforceCamera(plan, at)
  }

  private enforceGuard(at: FrameStamp): void {
    const closed = this.session.closed
    if (closed === null) return
    if (guardActive(closed, at.atMs, this.ports.isHeld(closed.close.heldControl))) return this.ports.blockGuardControls()
    if (this.session.guardEnded) return
    this.session = { ...noteSignal(this.session, at, signalName(SignalSource.Probe, ProbeSignal.GuardEnded)), guardEnded: true }
  }

  private enforceCamera(plan: StepPlan, at: FrameStamp): void {
    const result = stepCamera(plan.camera, this.session.cameraHold, this.ports.readCamera(), at.atMs)
    this.session = { ...this.session, cameraHold: result.hold }
    if (result.action === CameraAction.None) return
    this.ports.blockCamera()
    if (result.action !== CameraAction.BlockAndRestore || result.hold === null) return
    this.ports.restoreCamera(result.hold.memorized)
    this.session = noteSignal(this.session, at, signalName(SignalSource.Probe, ProbeSignal.CameraRestored))
  }

  private sample(plan: StepPlan, at: FrameStamp): void {
    const edges = this.ports.readEdges(plan.watch.controls)
    const values = [...this.ports.readAxes(plan.watch.axes), ...this.ports.readValues(plan.watch.values)]
    this.session = noteValues(noteEdges(this.session, at, edges), at, values)
    edges.filter((edge) => edge.name === VIEW_EDGE).forEach((edge) => this.followCamera(plan, edge.name, edge.direction === EdgeDirection.Pressed, at))
    this.session = { ...this.session, lastCamera: this.ports.readCamera() }
    edges.filter((edge) => edge.direction === EdgeDirection.Pressed).forEach((edge) => this.trigger(edge.name, at))
  }

  private followCamera(plan: StepPlan, trigger: string, pressed: boolean, at: FrameStamp): void {
    if (plan.camera === CameraPolicy.None) {
      if (pressed) this.session = noteSignal(this.session, at, cameraHeldBy(trigger))
      return
    }
    const before = this.session.lastCamera ?? this.ports.readCamera()
    this.session = pressed ? holdCamera(this.session, at, before, trigger) : releaseCamera(this.session)
  }

  private applySignalEffects(plan: StepPlan, source: SignalSource, name: string, at: FrameStamp): void {
    if (source === SignalSource.Mapping && HOLD_STARTS.includes(name)) this.followCamera(plan, signalName(source, name), true, at)
    if (source === SignalSource.Mapping && HOLD_ENDS.includes(name)) this.followCamera(plan, signalName(source, name), false, at)
    if (source !== SignalSource.PageKey || plan.keepInputSwitch !== KeepInputSwitch.OnFirstPageKey || this.session.keepInputSwitched) return
    this.ports.setKeepInput(false)
    this.session = { ...noteSignal(this.session, at, signalName(SignalSource.Probe, ProbeSignal.KeepInputSwitched)), keepInputSwitched: true }
  }

  private trigger(name: string, at: FrameStamp): void {
    const plan = this.activePlan()
    if (plan !== null) {
      this.session = noteAnswer(this.session, plan, name, at)
      const closed = closeOnTrigger(this.session, plan, name, at.atMs)
      if (closed !== this.session) {
        this.session = noteSignal(closed, at, signalName(SignalSource.Probe, ProbeSignal.Closed))
        this.ports.releaseFocus()
      }
    }
    this.feed({ kind: CursorInputKind.Press, nowMs: at.atMs, trigger: name })
  }

  private feed(input: CursorInput): void {
    if (this.cursor === null) return
    const result = advance(this.cursor, input)
    this.cursor = result.state
    result.effects.forEach((effect) => this.apply(effect))
  }

  private apply(effect: CursorEffect): void {
    switch (effect.kind) {
      case EffectKind.StartStep: return this.startStep(effect.step)
      case EffectKind.EndStep: return this.endStep(effect.step, effect.reason)
      case EffectKind.Waiting: return this.waiting(effect.step, effect.reason)
      case EffectKind.Finish: return this.finish(effect.reason)
    }
  }

  private startStep(plan: StepPlan): void {
    const question = this.question
    if (question === null || this.cursor === null) return
    this.session = startSession(plan, this.ports.stamp())
    if (plan.focus !== null) this.ports.applyFocus(plan.focus)
    this.ports.showStep(question, plan, `${this.cursor.index + 1}/${this.cursor.steps.length}`)
    this.ports.report(question, ReportKind.StepStarted, plan.id, { instruction: plan.instruction, maxDurationMs: plan.maxDurationMs, camera: plan.camera })
  }

  private endStep(plan: StepPlan, reason: StepEndReason): void {
    if (this.question === null) return
    if (plan.focus !== null && this.session.closed === null && this.session.record !== null) this.ports.releaseFocus()
    this.ports.report(this.question, ReportKind.StepRecorded, plan.id, closeSession(this.session, plan, this.ports.stamp(), reason))
    const witness = witnessData(this.session, plan)
    if (witness !== null) this.ports.report(this.question, ReportKind.Witness, plan.id, { ...witness })
    this.session = EMPTY_SESSION
  }

  private waiting(plan: StepPlan, reason: WaitReason): void {
    if (this.question === null) return
    this.ports.showWaiting(plan, reason)
    this.ports.report(this.question, ReportKind.Waiting, plan.id, { reason, requires: plan.requires })
  }

  private finish(reason: RunEndReason): void {
    const question = this.question
    const resolve = this.resolveRun
    try {
      this.ports.stopFrameLoop()
      this.ports.hidePage()
      if (question !== null) this.ports.report(question, ReportKind.QuestionDone, question, { reason })
    } finally {
      this.question = null
      this.cursor = null
      this.resolveRun = null
      resolve?.(reason)
    }
  }
}

export function createStepRunner(ports: RunnerPorts): StepRunner {
  return new StepRunnerRuntime(ports)
}
