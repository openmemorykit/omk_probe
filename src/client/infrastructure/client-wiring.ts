import * as v from 'valibot'
import { runSequence } from '../application/question-sequence'
import type { RunControl } from '../application/run-control'
import type { SignalLog } from '../application/signal-log'
import type { StepRunner } from '../application/step-runner'
import { runCheck } from '../checks/check-runner'
import { AUTOMATIC_QUESTIONS, PlanKind, QUESTION_PLANS } from '../../questions/catalog'
import { toJsonValue } from '../../shared/json'
import { GamepadButtonPayloadSchema, KeyPayloadSchema, PageCallback, PageSignal, WindowFocusPayloadSchema } from '../../shared/page-protocol'
import { PeerEvent } from '../../shared/peer-protocol'
import { ControlPayloadSchema, RunPayloadSchema, TracePayloadSchema, VehiclePayloadSchema } from '../../shared/run-payload'
import { isMemberOf } from '../../shared/value-of'
import { ControlAction, EdgeDirection, MappedCommand, NetEvent, ReportKind, RunEndReason, SignalSource, type Question, type SequenceStop } from '../../shared/vocabulary'
import { PROBE_MAPPINGS, registerMappings } from './mappings'
import { onPageCallback } from './page-bridge'
import type { Reporter } from './reporter'
import { setVehicle } from './vehicle'

export interface ClientServices {
  readonly reporter: Reporter
  readonly signals: SignalLog
  readonly runner: StepRunner
  readonly control: RunControl
}

const Label = { Config: 'boot', Busy: 'occupé', Vehicle: 'véhicule', Sequence: 'enchaînement' } as const
const LOGGED_PEER_EVENTS = [PeerEvent.FocusRead, PeerEvent.PagePingResult, PeerEvent.ExportsRegistered, PeerEvent.HijackArmed]

function relay(services: ClientServices, source: SignalSource, name: string, data: unknown = null): void {
  services.signals.add({ atMs: GetGameTimer(), source, name, data: toJsonValue(data) })
  services.runner.signal(source, name)
}

export function wirePage(services: ClientServices): void {
  onPageCallback(PageCallback.Key, (body) => { if (v.is(KeyPayloadSchema, body)) relay(services, SignalSource.PageKey, `${body.phase}:${body.code}`) })
  onPageCallback(PageCallback.Submit, () => services.runner.submit())
  onPageCallback(PageCallback.WindowFocus, (body) => {
    if (v.is(WindowFocusPayloadSchema, body)) relay(services, SignalSource.Page, body.focused ? PageSignal.Focus : PageSignal.Blur)
  })
  onPageCallback(PageCallback.GamepadButton, (body) => {
    if (!v.is(GamepadButtonPayloadSchema, body)) return
    relay(services, SignalSource.Page, `${PageSignal.Gamepad}:${body.index}:${body.pressed ? EdgeDirection.Pressed : EdgeDirection.Released}`)
  })
  onPageCallback(PageCallback.Ready, (body) => relay(services, SignalSource.Page, PageSignal.Ready, body))
  onPageCallback(PageCallback.PeerPing, (body) => relay(services, SignalSource.Page, PageSignal.PeerPing, body))
}

export function wirePeers(services: ClientServices): void {
  registerMappings(PROBE_MAPPINGS, (command) => relay(services, SignalSource.Mapping, command))
  on(PeerEvent.Mapping, (payload: { readonly command?: unknown } | null) => {
    const command = payload?.command
    if (typeof command === 'string' && isMemberOf(MappedCommand, command)) relay(services, SignalSource.Peer, command)
  })
  LOGGED_PEER_EVENTS.forEach((eventName) => on(eventName, (payload: unknown) => relay(services, SignalSource.Peer, eventName, payload)))
  onNet(PeerEvent.Invoker, (payload: unknown) => {
    const invoker: unknown = GetInvokingResource()
    relay(services, SignalSource.Peer, PeerEvent.Invoker, { payload: toJsonValue(payload), invoker: toJsonValue(invoker), invokerType: typeof invoker, source })
  })
}

async function runOne(services: ClientServices, question: Question): Promise<RunEndReason> {
  const plan = QUESTION_PLANS[question]
  if (plan.kind === PlanKind.Steps) return services.runner.run(question, plan.steps)
  return runCheck(question, { signals: services.signals, control: services.control, now: () => GetGameTimer() }, services.reporter)
}

export async function runQuestions(services: ClientServices, questions: readonly Question[], rule: SequenceStop): Promise<void> {
  if (!services.control.begin()) return services.reporter.report(null, ReportKind.Failure, Label.Busy, { questions: [...questions] })
  try {
    const outcome = await runSequence(questions, (question) => runOne(services, question), rule)
    if (questions.length <= 1) return
    services.reporter.report(null, ReportKind.Notice, Label.Sequence, { questions: [...questions], rule, ...outcome, done: [...outcome.done], failed: [...outcome.failed] })
  } finally {
    services.control.end()
  }
}

function reportConfig(services: ClientServices): void {
  services.reporter.report(null, ReportKind.Config, Label.Config, {
    resource: GetCurrentResourceName(),
    gameBuild: GetGameBuildNumber(),
    mappings: PROBE_MAPPINGS.map((mapping) => mapping.press),
    automatic: [...AUTOMATIC_QUESTIONS],
  })
}

export function wireServer(services: ClientServices): void {
  onNet(NetEvent.Trace, (payload: unknown) => {
    if (!v.is(TracePayloadSchema, payload)) return
    const firstAnswer = !services.reporter.traceKnown()
    services.reporter.setTrace(payload.on)
    if (firstAnswer) reportConfig(services)
  })
  onNet(NetEvent.Run, (payload: unknown) => { if (v.is(RunPayloadSchema, payload)) void runQuestions(services, payload.questions, payload.stop) })
  onNet(NetEvent.Control, (payload: unknown) => {
    if (!v.is(ControlPayloadSchema, payload)) return
    if (payload.action === ControlAction.Stop) { services.control.stop(); services.runner.abort() } else { services.control.skip(); services.runner.skip() }
  })
  onNet(NetEvent.Vehicle, (payload: unknown) => {
    if (!v.is(VehiclePayloadSchema, payload)) return
    void setVehicle(payload.vehicle).then((outcome) => services.reporter.report(null, ReportKind.Notice, Label.Vehicle, { vehicle: payload.vehicle, outcome }))
  })
}
