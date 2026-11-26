import { BASE_VALUES, step, StepEndKind, watchControls, type StepPlan, type Watch } from '../client/domain/step-plan'
import { edgeName } from '../client/domain/step-record'
import { Control, ControlGroup } from '../shared/controls'
import { ControlRead, WatchedValue } from '../shared/vocabulary'
import { BLOCK_ALL, FOCUS_KEYBOARD_OFF, FOCUS_PAD, FOCUS_PAD_KEEP_OFF } from './settings'

const VIEW_PRESSES = 3
const SETTLE_MS = 800
const RIGHT_MS = 12000
const VOICE_MS = 12000

export const S8_STEPS: readonly StepPlan[] = [
  step('s8.view', 'Appuie 3 fois sur View, sans rien ouvrir.', {
    end: { kind: StepEndKind.Presses, triggers: [edgeName(ControlRead.Disabled, ControlGroup.Player, Control.NextCamera)], count: VIEW_PRESSES, settleMs: SETTLE_MS },
    watch: { controls: watchControls(ControlRead.Disabled, ControlGroup.Player, [Control.NextCamera]), axes: [], values: BASE_VALUES },
  }),
  step('s8.right', 'Appuie 3 fois sur la croix droite.', {
    maxDurationMs: RIGHT_MS,
    watch: { controls: watchControls(ControlRead.Disabled, ControlGroup.Player, [Control.Context, Control.FrontendRight]), axes: [], values: BASE_VALUES },
  }),
]

const VOICE_WATCH: Watch = {
  controls: [...watchControls(ControlRead.Disabled, ControlGroup.Player, [Control.PushToTalk]), ...watchControls(ControlRead.Normal, ControlGroup.Player, [Control.PushToTalk])],
  axes: [],
  values: [...BASE_VALUES, WatchedValue.Talking],
}
const VOICE_ENABLED = { ...BLOCK_ALL, enabled: [Control.PushToTalk] }
const TALK = 'Parle 3 secondes avec la touche de voix (N), puis 2 secondes en tenant Alt gauche.'
const TALK_FROM_PAD = 'Touche un bouton de la manette, puis parle 3 secondes avec la touche de voix (N), puis 2 secondes en tenant Alt gauche.'

export const S13_STEPS: readonly StepPlan[] = [
  step('s13.baseline', TALK, { maxDurationMs: VOICE_MS, watch: VOICE_WATCH }),
  step('s13.keyboard', TALK, { maxDurationMs: VOICE_MS, watch: VOICE_WATCH, focus: FOCUS_KEYBOARD_OFF, blocking: BLOCK_ALL }),
  step('s13.pad', TALK_FROM_PAD, { maxDurationMs: VOICE_MS, watch: VOICE_WATCH, focus: FOCUS_PAD, blocking: VOICE_ENABLED }),
]

export const S13B_STEPS: readonly StepPlan[] = [
  step('s13b.keyboard', TALK, { maxDurationMs: VOICE_MS, watch: VOICE_WATCH, focus: FOCUS_KEYBOARD_OFF, blocking: VOICE_ENABLED }),
  step('s13b.pad', TALK_FROM_PAD, { maxDurationMs: VOICE_MS, watch: VOICE_WATCH, focus: FOCUS_PAD_KEEP_OFF, blocking: VOICE_ENABLED }),
]
