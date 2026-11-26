import type { ValueOf } from './value-of'

export const Question = {
  S1: 's1', S2: 's2', S3: 's3', S4: 's4', S5: 's5', S6: 's6', S7: 's7',
  S8: 's8', S9: 's9', S10: 's10', S11: 's11', S12: 's12', S13: 's13', S13b: 's13b', S14: 's14',
} as const
export type Question = ValueOf<typeof Question>

export const ResourceName = { Probe: 'omk_probe', Peer: 'omk_probe_b', Hijacker: 'omk_probe_c' } as const
export type ResourceName = ValueOf<typeof ResourceName>

export const NetEvent = {
  Hello: 'omk_probe:hello',
  Report: 'omk_probe:report',
  Run: 'omk_probe:run',
  Control: 'omk_probe:control',
  Trace: 'omk_probe:trace',
  Vehicle: 'omk_probe:vehicle',
  InvokerRequest: 'omk_probe:invokerRequest',
} as const
export type NetEvent = ValueOf<typeof NetEvent>

export const ReportKind = {
  Config: 'config',
  StepStarted: 'stepStarted',
  StepRecorded: 'stepRecorded',
  CheckRecorded: 'checkRecorded',
  QuestionDone: 'questionDone',
  Waiting: 'waiting',
  Notice: 'notice',
  Failure: 'failure',
  Witness: 'witness',
} as const
export type ReportKind = ValueOf<typeof ReportKind>

export const ControlAction = { Next: 'next', Stop: 'stop' } as const
export type ControlAction = ValueOf<typeof ControlAction>

export const VehicleKind = { Car: 'car', Bike: 'bike', Plane: 'plane', Clear: 'clear' } as const
export type VehicleKind = ValueOf<typeof VehicleKind>

export const Toggle = { On: 'on', Off: 'off' } as const
export type Toggle = ValueOf<typeof Toggle>

export const Situation = { Any: 'any', OnFoot: 'onFoot', Car: 'car', Bike: 'bike', Plane: 'plane' } as const
export type Situation = ValueOf<typeof Situation>

export const WatchedValue = {
  PauseMenu: 'pauseMenu',
  NuiFocused: 'nuiFocused',
  KeepInput: 'keepInput',
  UsingKeyboard: 'usingKeyboard',
  PedView: 'pedView',
  VehicleView: 'vehicleView',
  CamContext: 'camContext',
  ContextView: 'contextView',
  Talking: 'talking',
} as const
export type WatchedValue = ValueOf<typeof WatchedValue>

export const SignalSource = { Mapping: 'mapping', PageKey: 'pageKey', Page: 'page', Peer: 'peer', Probe: 'probe' } as const
export type SignalSource = ValueOf<typeof SignalSource>

export const EdgeDirection = { Pressed: 'pressed', Released: 'released' } as const
export type EdgeDirection = ValueOf<typeof EdgeDirection>

export const ControlRead = { Disabled: 'd', Normal: 'n' } as const
export type ControlRead = ValueOf<typeof ControlRead>

export const StepEndReason = { Completed: 'completed', Timeout: 'timeout', Skipped: 'skipped', Aborted: 'aborted' } as const
export type StepEndReason = ValueOf<typeof StepEndReason>

export const RunEndReason = { Completed: 'completed', Aborted: 'aborted', Failed: 'failed' } as const
export type RunEndReason = ValueOf<typeof RunEndReason>

export const SequenceStop = { OnAbort: 'onAbort', OnAbortOrFailure: 'onAbortOrFailure' } as const
export type SequenceStop = ValueOf<typeof SequenceStop>

export const MappedCommand = {
  RadialDown: '+omk_probe_radial',
  RadialUp: '-omk_probe_radial',
  InteractDown: '+omk_probe_interact',
  InteractUp: '-omk_probe_interact',
  AnyDown: '+omk_probe_any',
  AnyUp: '-omk_probe_any',
  AnyRightDown: '+omk_probe_any_right',
  AnyRightUp: '-omk_probe_any_right',
  PeerKeyDown: '+omk_probe_b_key',
  PeerKeyUp: '-omk_probe_b_key',
  PeerVoiceDown: '+omk_probe_b_voice',
  PeerVoiceUp: '-omk_probe_b_voice',
} as const
export type MappedCommand = ValueOf<typeof MappedCommand>

export const ProbeSignal = {
  Closed: 'closed',
  GuardEnded: 'guardEnded',
  CameraRestored: 'cameraRestored',
  KeepInputSwitched: 'keepInputSwitched',
  CameraHeld: 'cameraHeld',
} as const
export type ProbeSignal = ValueOf<typeof ProbeSignal>

export const WitnessAnswer = { Yes: 'yes', No: 'no', None: 'none' } as const
export type WitnessAnswer = ValueOf<typeof WitnessAnswer>

export const PageKeyPhase = { Down: 'keydown', Up: 'keyup' } as const
export type PageKeyPhase = ValueOf<typeof PageKeyPhase>

export const Convar = { Trace: 'omk_probe_trace' } as const
export type Convar = ValueOf<typeof Convar>
