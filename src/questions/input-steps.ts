import { BASE_VALUES, KeepInputSwitch, step, StepEndKind, watchControls, type StepPlan, type Watch } from '../client/domain/step-plan'
import { edgeName } from '../client/domain/step-record'
import { Control, ControlGroup, MOVE_CONTROLS, PAD_AXES, PAD_CONTROLS } from '../shared/controls'
import { ControlRead } from '../shared/vocabulary'
import { BLOCK_ALL, FOCUS_KEYBOARD_OFF, FOCUS_KEYBOARD_ON, FOCUS_PAD, FOCUS_PAD_KEEP_OFF, PageKeyCode, pageKeyDown } from './settings'

const TYPING_MS = 45000
const PAD_MS = 40000
const SETTLE_MS = 800
const PAD_SETTLE_MS = 1000
const SWITCH_PRESSES = 2
const TYPING = 'Tape « zqsd » dans le champ, puis F1, puis K, puis Entrée.'
const S1_WATCH: Watch = {
  controls: watchControls(ControlRead.Disabled, ControlGroup.Player, [...MOVE_CONTROLS, Control.Jump, Control.ReplayStartStopRecording]),
  axes: [],
  values: BASE_VALUES,
}
const FIELD = { showField: true, pollGamepad: false }
const PAGE_K = [pageKeyDown(PageKeyCode.KeyK)]

export const S1_STEPS: readonly StepPlan[] = [
  step('s1.keyboard.keepOff', TYPING, { focus: FOCUS_KEYBOARD_OFF, blocking: BLOCK_ALL, end: { kind: StepEndKind.Submit }, watch: S1_WATCH, page: FIELD, maxDurationMs: TYPING_MS }),
  step('s1.keyboard.keepOn', TYPING, { focus: FOCUS_KEYBOARD_ON, blocking: BLOCK_ALL, end: { kind: StepEndKind.Submit }, watch: S1_WATCH, page: FIELD, maxDurationMs: TYPING_MS }),
  step('s1.pad.firstKey', 'Touche un bouton de la manette, puis appuie une fois sur K.', {
    focus: FOCUS_PAD, blocking: BLOCK_ALL, watch: S1_WATCH, maxDurationMs: PAD_MS,
    end: { kind: StepEndKind.Presses, triggers: PAGE_K, count: 1, settleMs: SETTLE_MS },
  }),
  step('s1.pad.switch', 'Touche un bouton de la manette, puis appuie deux fois sur K.', {
    focus: FOCUS_PAD, blocking: BLOCK_ALL, watch: S1_WATCH, maxDurationMs: PAD_MS, keepInputSwitch: KeepInputSwitch.OnFirstPageKey,
    end: { kind: StepEndKind.Presses, triggers: PAGE_K, count: SWITCH_PRESSES, settleMs: SETTLE_MS },
  }),
]

const PAD_TRIGGERS = PAD_CONTROLS.map((control) => edgeName(ControlRead.Disabled, ControlGroup.Player, control))
const S2_WATCH: Watch = {
  controls: [...watchControls(ControlRead.Disabled, ControlGroup.Player, PAD_CONTROLS), ...watchControls(ControlRead.Disabled, ControlGroup.Frontend, PAD_CONTROLS)],
  axes: watchControls(ControlRead.Disabled, ControlGroup.Player, PAD_AXES),
  values: BASE_VALUES,
}
const EVERY_BUTTON = 'Appuie une fois sur chaque bouton : croix haut, bas, gauche, droite, A, B, X, Y, LB, RB, Menu, View ; puis bouge le stick gauche. Si le menu pause s\'ouvre, ferme-le.'
const GAMEPAD_PAGE = { showField: false, pollGamepad: true }
const ALL_SEEN = { kind: StepEndKind.AllSeen, triggers: PAD_TRIGGERS, settleMs: PAD_SETTLE_MS } as const

export const S2_STEPS: readonly StepPlan[] = [
  step('s2.keepOn', EVERY_BUTTON, { focus: FOCUS_PAD, blocking: BLOCK_ALL, end: ALL_SEEN, watch: S2_WATCH, page: GAMEPAD_PAGE, maxDurationMs: PAD_MS }),
  step('s2.keepOff', EVERY_BUTTON, { focus: FOCUS_PAD_KEEP_OFF, blocking: BLOCK_ALL, end: ALL_SEEN, watch: S2_WATCH, page: GAMEPAD_PAGE, maxDurationMs: PAD_MS }),
]
