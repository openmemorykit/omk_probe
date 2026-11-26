import type { ControlGroup } from '../../shared/controls'
import type { ValueOf } from '../../shared/value-of'
import { Situation, WatchedValue, type ControlRead } from '../../shared/vocabulary'

export const StepEndKind = { Timeout: 'timeout', Submit: 'submit', Presses: 'presses', AllSeen: 'allSeen' } as const
export type StepEndKind = ValueOf<typeof StepEndKind>

export type StepEnd =
  | { readonly kind: typeof StepEndKind.Timeout }
  | { readonly kind: typeof StepEndKind.Submit }
  | { readonly kind: typeof StepEndKind.Presses; readonly triggers: readonly string[]; readonly count: number; readonly settleMs: number }
  | { readonly kind: typeof StepEndKind.AllSeen; readonly triggers: readonly string[]; readonly settleMs: number }

export interface FocusSetting {
  readonly focus: boolean
  readonly cursor: boolean
  readonly keepInput: boolean
}

export interface Blocking {
  readonly allControls: boolean
  readonly pauseGroups: readonly ControlGroup[]
  readonly pauseMenuOff: boolean
  readonly enabled: readonly number[]
}

export const NO_BLOCKING: Blocking = { allControls: false, pauseGroups: [], pauseMenuOff: false, enabled: [] }

export const CameraPolicy = { None: 'none', BlockWhileHeld: 'blockWhileHeld', BlockAndRestore: 'blockAndRestore' } as const
export type CameraPolicy = ValueOf<typeof CameraPolicy>

export const GuardKind = { None: 'none', Timed: 'timed', UntilRelease: 'untilRelease' } as const
export type GuardKind = ValueOf<typeof GuardKind>

export interface ControlWatch {
  readonly read: ControlRead
  readonly group: ControlGroup
  readonly control: number
}

export interface CloseOnPress {
  readonly triggers: readonly string[]
  readonly heldControl: ControlWatch
  readonly guard: GuardKind
  readonly guardMs: number
}

export interface Watch {
  readonly controls: readonly ControlWatch[]
  readonly axes: readonly ControlWatch[]
  readonly values: readonly WatchedValue[]
}

export interface PageSetting {
  readonly showField: boolean
  readonly pollGamepad: boolean
}

export const KeepInputSwitch = { Never: 'never', OnFirstPageKey: 'onFirstPageKey' } as const
export type KeepInputSwitch = ValueOf<typeof KeepInputSwitch>

export interface StepPlan {
  readonly id: string
  readonly instruction: string
  readonly requires: Situation
  readonly maxDurationMs: number
  readonly end: StepEnd
  readonly focus: FocusSetting | null
  readonly blocking: Blocking
  readonly camera: CameraPolicy
  readonly closeOnPress: CloseOnPress | null
  readonly watch: Watch
  readonly page: PageSetting
  readonly keepInputSwitch: KeepInputSwitch
  readonly witness: string | null
}

export type StepOptions = Partial<Omit<StepPlan, 'id' | 'instruction'>>

export const DEFAULT_MAX_DURATION_MS = 20000
export const BASE_VALUES: readonly WatchedValue[] = [WatchedValue.PauseMenu, WatchedValue.NuiFocused, WatchedValue.KeepInput, WatchedValue.UsingKeyboard]

export function step(id: string, instruction: string, options: StepOptions = {}): StepPlan {
  return {
    id,
    instruction,
    requires: Situation.Any,
    maxDurationMs: DEFAULT_MAX_DURATION_MS,
    end: { kind: StepEndKind.Timeout },
    focus: null,
    blocking: NO_BLOCKING,
    camera: CameraPolicy.None,
    closeOnPress: null,
    watch: { controls: [], axes: [], values: BASE_VALUES },
    page: { showField: false, pollGamepad: false },
    keepInputSwitch: KeepInputSwitch.Never,
    witness: null,
    ...options,
  }
}

export function watchControls(read: ControlRead, group: ControlGroup, controls: readonly number[]): ControlWatch[] {
  return controls.map((control) => ({ read, group, control }))
}
