import { NO_BLOCKING, type Blocking, type FocusSetting } from '../client/domain/step-plan'
import { signalName } from '../client/domain/step-record'
import { PageKeyPhase, SignalSource } from '../shared/vocabulary'

export const PageKeyCode = { KeyK: 'KeyK', Escape: 'Escape' } as const

export function pageKeyDown(code: string): string {
  return signalName(SignalSource.PageKey, `${PageKeyPhase.Down}:${code}`)
}

export const FOCUS_KEYBOARD_OFF: FocusSetting = { focus: true, cursor: true, keepInput: false }
export const FOCUS_KEYBOARD_ON: FocusSetting = { focus: true, cursor: true, keepInput: true }
export const FOCUS_PAD: FocusSetting = { focus: true, cursor: false, keepInput: true }
export const FOCUS_PAD_KEEP_OFF: FocusSetting = { focus: true, cursor: false, keepInput: false }
export const BLOCK_ALL: Blocking = { ...NO_BLOCKING, allControls: true }
