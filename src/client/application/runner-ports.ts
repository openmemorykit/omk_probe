import type { JsonObject } from '../../shared/json'
import type { EdgeDirection, Question, ReportKind, Situation, WatchedValue } from '../../shared/vocabulary'
import type { CameraReading } from '../domain/camera-policy'
import type { WaitReason } from '../domain/step-cursor'
import type { Blocking, ControlWatch, FocusSetting, StepPlan } from '../domain/step-plan'
import type { FrameStamp, SampleValue } from '../domain/step-record'

export interface EdgeReading {
  readonly name: string
  readonly direction: EdgeDirection
}

export interface ValueReading {
  readonly name: string
  readonly value: SampleValue
}

export interface RunnerPorts {
  readonly stamp: () => FrameStamp
  readonly startFrameLoop: (onFrame: () => void) => void
  readonly stopFrameLoop: () => void
  readonly applyFocus: (setting: FocusSetting) => void
  readonly setKeepInput: (keepInput: boolean) => void
  readonly releaseFocus: () => void
  readonly applyBlocking: (blocking: Blocking) => void
  readonly blockGuardControls: () => void
  readonly blockCamera: () => void
  readonly readEdges: (controls: readonly ControlWatch[]) => readonly EdgeReading[]
  readonly readAxes: (axes: readonly ControlWatch[]) => readonly ValueReading[]
  readonly readValues: (values: readonly WatchedValue[]) => readonly ValueReading[]
  readonly isHeld: (control: ControlWatch) => boolean
  readonly situation: () => Situation
  readonly pauseMenuOpen: () => boolean
  readonly readCamera: () => CameraReading
  readonly restoreCamera: (reading: CameraReading) => void
  readonly showStep: (question: Question, plan: StepPlan, position: string) => void
  readonly showWaiting: (plan: StepPlan, reason: WaitReason) => void
  readonly hidePage: () => void
  readonly report: (question: Question, kind: ReportKind, label: string, data: JsonObject) => void
}
