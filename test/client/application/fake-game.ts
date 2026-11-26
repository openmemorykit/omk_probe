import type { EdgeReading, RunnerPorts } from '../../../src/client/application/runner-ports'
import type { CameraReading } from '../../../src/client/domain/camera-policy'
import type { JsonObject } from '../../../src/shared/json'
import { ReportKind, Situation } from '../../../src/shared/vocabulary'

const START_MS = 1000
const START_FRAME = 50
export const FRAME_MS = 16
export const ON_FOOT_CONTEXT = 0
const THIRD_PERSON_VIEW = 1
export const THIRD_PERSON: CameraReading = { context: ON_FOOT_CONTEXT, view: THIRD_PERSON_VIEW }
export const Call = { Focus: 'focus', Release: 'release', Guard: 'guard', KeepOff: 'keepOff', StopLoop: 'stopLoop' } as const

export interface Reported { readonly kind: ReportKind; readonly label: string; readonly data: JsonObject }

export class FakeGame {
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
