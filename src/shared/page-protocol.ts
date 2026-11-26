import * as v from 'valibot'
import type { ValueOf } from './value-of'
import { PageKeyPhase } from './vocabulary'

export const ToPage = { ShowStep: 'showStep', ShowWaiting: 'showWaiting', Hide: 'hide', Reload: 'reload', PeerPing: 'peerPing' } as const
export type ToPage = ValueOf<typeof ToPage>

export type ToPageMessage =
  | { readonly type: typeof ToPage.ShowStep; readonly title: string; readonly instruction: string; readonly showField: boolean; readonly pollGamepad: boolean }
  | { readonly type: typeof ToPage.ShowWaiting; readonly title: string; readonly instruction: string }
  | { readonly type: typeof ToPage.Hide }
  | { readonly type: typeof ToPage.Reload }
  | { readonly type: typeof ToPage.PeerPing }

export const PageCallback = {
  Ready: 'ready', Key: 'key', Submit: 'submit', WindowFocus: 'windowFocus',
  GamepadButton: 'gamepadButton', PeerPing: 'peerPing', FetchResult: 'fetchResult',
} as const
export type PageCallback = ValueOf<typeof PageCallback>

export const PageSignal = { Focus: 'focus', Blur: 'blur', Ready: 'ready', PeerPing: 'peerPing', Gamepad: 'gamepad' } as const
export type PageSignal = ValueOf<typeof PageSignal>

const CODE_MAX_LENGTH = 32
const GAMEPAD_BUTTON_MAX = 31

export const KeyPayloadSchema = v.object({ phase: v.picklist(Object.values(PageKeyPhase)), code: v.pipe(v.string(), v.maxLength(CODE_MAX_LENGTH)) })
export type KeyPayload = v.InferOutput<typeof KeyPayloadSchema>

export const WindowFocusPayloadSchema = v.object({ focused: v.boolean() })
export type WindowFocusPayload = v.InferOutput<typeof WindowFocusPayloadSchema>

export const GamepadButtonPayloadSchema = v.object({ index: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(GAMEPAD_BUTTON_MAX)), pressed: v.boolean() })
export type GamepadButtonPayload = v.InferOutput<typeof GamepadButtonPayloadSchema>
