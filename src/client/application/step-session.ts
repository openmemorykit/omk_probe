import { closeRecord, openRecord, recordEdge, recordSignal, recordValue, signalName, type FrameStamp, type StepRecord } from '../domain/step-record'
import type { CameraHold, CameraReading } from '../domain/camera-policy'
import type { ClosedBy } from '../domain/release-guard'
import type { StepPlan } from '../domain/step-plan'
import { answerFor } from '../domain/witness'
import type { JsonObject } from '../../shared/json'
import type { WitnessData } from '../../shared/report'
import { ProbeSignal, SignalSource, WitnessAnswer, type StepEndReason } from '../../shared/vocabulary'
import type { EdgeReading, ValueReading } from './runner-ports'

export interface Answered {
  readonly answer: WitnessAnswer
  readonly afterMs: number
}

export interface StepSession {
  readonly record: StepRecord | null
  readonly closed: ClosedBy | null
  readonly guardEnded: boolean
  readonly cameraHold: CameraHold | null
  readonly keepInputSwitched: boolean
  readonly lastCamera: CameraReading | null
  readonly answered: Answered | null
}

export const EMPTY_SESSION: StepSession = { record: null, closed: null, guardEnded: false, cameraHold: null, keepInputSwitched: false, lastCamera: null, answered: null }

export function startSession(plan: StepPlan, at: FrameStamp): StepSession {
  return { ...EMPTY_SESSION, record: openRecord(plan.id, at) }
}

export function noteSignal(session: StepSession, at: FrameStamp, name: string): StepSession {
  return session.record === null ? session : { ...session, record: recordSignal(session.record, at, name) }
}

export function noteEdges(session: StepSession, at: FrameStamp, edges: readonly EdgeReading[]): StepSession {
  if (session.record === null) return session
  const record = edges.reduce((current, edge) => recordEdge(current, at, edge.name, edge.direction), session.record)
  return { ...session, record }
}

export function noteValues(session: StepSession, at: FrameStamp, values: readonly ValueReading[]): StepSession {
  if (session.record === null) return session
  const record = values.reduce((current, reading) => recordValue(current, at, reading.name, reading.value), session.record)
  return { ...session, record }
}

export function closeOnTrigger(session: StepSession, plan: StepPlan, trigger: string, nowMs: number): StepSession {
  const close = plan.closeOnPress
  if (close === null || session.closed !== null || !close.triggers.includes(trigger)) return session
  return { ...session, closed: { atMs: nowMs, close } }
}

export function cameraHeldBy(trigger: string): string {
  return signalName(SignalSource.Probe, `${ProbeSignal.CameraHeld}:${trigger}`)
}

export function holdCamera(session: StepSession, at: FrameStamp, reading: CameraReading, trigger: string): StepSession {
  if (session.cameraHold !== null) return session
  const noted = noteSignal(session, at, cameraHeldBy(trigger))
  return { ...noted, cameraHold: { sinceMs: at.atMs, memorized: reading, restoreChecked: false } }
}

export function releaseCamera(session: StepSession): StepSession {
  return { ...session, cameraHold: null }
}

export function closeSession(session: StepSession, plan: StepPlan, at: FrameStamp, reason: StepEndReason): JsonObject {
  return session.record === null ? { stepId: plan.id, reason } : closeRecord(session.record, at, reason)
}

export function noteAnswer(session: StepSession, plan: StepPlan, trigger: string, at: FrameStamp): StepSession {
  const answer = answerFor(trigger)
  if (plan.witness === null || answer === null || session.answered !== null || session.record === null) return session
  return { ...session, answered: { answer, afterMs: at.atMs - session.record.start.atMs } }
}

export function witnessData(session: StepSession, plan: StepPlan): WitnessData | null {
  if (plan.witness === null) return null
  return { stepId: plan.id, question: plan.witness, answer: session.answered?.answer ?? WitnessAnswer.None, afterMs: session.answered?.afterMs ?? null }
}
