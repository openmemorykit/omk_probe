import { BASE_VALUES, GuardKind, step, StepEndKind, watchControls, type FocusSetting, type StepPlan, type Watch } from '../client/domain/step-plan'
import { edgeName } from '../client/domain/step-record'
import { Control, ControlGroup, GUARD_CONTROLS, PAUSE_CONTROLS } from '../shared/controls'
import { ControlRead } from '../shared/vocabulary'
import { BLOCK_ALL, FOCUS_KEYBOARD_OFF, FOCUS_KEYBOARD_ON, FOCUS_PAD, PageKeyCode, pageKeyDown } from './settings'

const SETTLE_MS = 1500
const HOLD_SETTLE_MS = 2500
const GUARD_MS = 300
const ESCAPE_TRIGGERS = [
  pageKeyDown(PageKeyCode.Escape),
  edgeName(ControlRead.Disabled, ControlGroup.Player, Control.FrontendPauseAlternate),
  edgeName(ControlRead.Disabled, ControlGroup.Player, Control.ReplayToggleTimeline),
]
const START_TRIGGERS = [edgeName(ControlRead.Disabled, ControlGroup.Player, Control.FrontendPause)]
const BACK_TRIGGERS = [edgeName(ControlRead.Disabled, ControlGroup.Player, Control.FrontendCancel)]
const bothGroups = (read: ControlRead, controls: readonly number[]): Watch['controls'] =>
  [...watchControls(read, ControlGroup.Player, controls), ...watchControls(read, ControlGroup.Frontend, controls)]
const receivedAndPressed = (controls: readonly number[]): Watch['controls'] =>
  [...bothGroups(ControlRead.Normal, controls), ...watchControls(ControlRead.Disabled, ControlGroup.Player, controls)]
const PAUSE_WATCH: Watch = { controls: receivedAndPressed(PAUSE_CONTROLS), axes: [], values: BASE_VALUES }
const GUARD_WATCH: Watch = { controls: receivedAndPressed(GUARD_CONTROLS), axes: [], values: BASE_VALUES }
const PRESS_ESCAPE = 'Appuie une fois sur Échap. Si le menu pause s\'ouvre, ferme-le.'
const PRESS_START = 'Appuie une fois sur Menu. Si le menu pause s\'ouvre, ferme-le.'
const onePress = (triggers: readonly string[]): StepPlan['end'] => ({ kind: StepEndKind.Presses, triggers, count: 1, settleMs: SETTLE_MS })
const GROUP_02 = { ...BLOCK_ALL, pauseGroups: [ControlGroup.Frontend] }

export const S3_STEPS: readonly StepPlan[] = [
  step('s3.esc.keepOff', PRESS_ESCAPE, { focus: FOCUS_KEYBOARD_OFF, blocking: BLOCK_ALL, end: onePress(ESCAPE_TRIGGERS), watch: PAUSE_WATCH }),
  step('s3.esc.keepOn', PRESS_ESCAPE, { focus: FOCUS_KEYBOARD_ON, blocking: BLOCK_ALL, end: onePress(ESCAPE_TRIGGERS), watch: PAUSE_WATCH }),
  step('s3.start.group0', PRESS_START, { focus: FOCUS_PAD, blocking: BLOCK_ALL, end: onePress(START_TRIGGERS), watch: PAUSE_WATCH }),
  step('s3.start.group02', PRESS_START, { focus: FOCUS_PAD, blocking: GROUP_02, end: onePress(START_TRIGGERS), watch: PAUSE_WATCH }),
  step('s3.start.pauseOff', PRESS_START, { focus: FOCUS_PAD, blocking: { ...GROUP_02, pauseMenuOff: true }, end: onePress(START_TRIGGERS), watch: PAUSE_WATCH }),
]

interface Closer {
  readonly name: string
  readonly label: string
  readonly focus: FocusSetting
  readonly triggers: readonly string[]
  readonly held: number
}

const ESC_CLOSER: Closer = { name: 'esc', label: 'Échap', focus: FOCUS_KEYBOARD_OFF, triggers: ESCAPE_TRIGGERS, held: Control.FrontendPauseAlternate }
const BACK_CLOSER: Closer = { name: 'back', label: 'B', focus: FOCUS_PAD, triggers: BACK_TRIGGERS, held: Control.FrontendCancel }
const START_CLOSER: Closer = { name: 'start', label: 'Menu', focus: FOCUS_PAD, triggers: START_TRIGGERS, held: Control.FrontendPause }

function closeStep(id: string, instruction: string, closer: Closer, guard: GuardKind, settleMs: number): StepPlan {
  const heldControl = { read: ControlRead.Disabled, group: ControlGroup.Player, control: closer.held }
  return step(id, instruction, {
    focus: closer.focus,
    blocking: BLOCK_ALL,
    closeOnPress: { triggers: closer.triggers, heldControl, guard, guardMs: GUARD_MS },
    end: { kind: StepEndKind.Presses, triggers: closer.triggers, count: 1, settleMs },
    watch: GUARD_WATCH,
  })
}

const briefly = (closer: Closer): string => `Appuie brièvement sur ${closer.label}. Si le menu pause s'ouvre, ferme-le.`
const holding = (closer: Closer): string => `Maintiens ${closer.label} une seconde, puis relâche. Si le menu pause s'ouvre, ferme-le.`
const GUARDS = [GuardKind.None, GuardKind.Timed, GuardKind.UntilRelease]

function stepsFor(closer: Closer, withHold: boolean): StepPlan[] {
  const brief = GUARDS.map((guard) => closeStep(`s4.${closer.name}.${guard}`, briefly(closer), closer, guard, SETTLE_MS))
  const hold = closeStep(`s4.${closer.name}.hold`, holding(closer), closer, GuardKind.UntilRelease, HOLD_SETTLE_MS)
  return withHold ? [...brief, hold] : brief
}

export const S4_STEPS: readonly StepPlan[] = [...stepsFor(ESC_CLOSER, true), ...stepsFor(BACK_CLOSER, true), ...stepsFor(START_CLOSER, false)]
