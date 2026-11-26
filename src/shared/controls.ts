import type { ValueOf } from './value-of'

export const Control = {
  NextCamera: 0,
  Jump: 22,
  MoveUpOnly: 32,
  MoveDownOnly: 33,
  MoveLeftOnly: 34,
  MoveRightOnly: 35,
  Context: 51,
  CellphoneCancel: 177,
  FrontendDown: 187,
  FrontendUp: 188,
  FrontendLeft: 189,
  FrontendRight: 190,
  FrontendAxisX: 195,
  FrontendAxisY: 196,
  FrontendPause: 199,
  FrontendPauseAlternate: 200,
  FrontendAccept: 201,
  FrontendCancel: 202,
  FrontendX: 203,
  FrontendY: 204,
  FrontendLb: 205,
  FrontendRb: 206,
  PushToTalk: 249,
  ReplayStartStopRecording: 288,
  ReplayToggleTimeline: 322,
} as const
export type Control = ValueOf<typeof Control>

export const ControlGroup = { Player: 0, Camera: 1, Frontend: 2 } as const
export type ControlGroup = ValueOf<typeof ControlGroup>

export const PAD_CONTROLS: readonly Control[] = [
  Control.FrontendUp, Control.FrontendDown, Control.FrontendLeft, Control.FrontendRight,
  Control.FrontendAccept, Control.FrontendCancel, Control.FrontendLb, Control.FrontendRb,
  Control.FrontendX, Control.FrontendY, Control.FrontendPause, Control.NextCamera,
]
export const PAD_AXES: readonly Control[] = [Control.FrontendAxisX, Control.FrontendAxisY]
export const PAUSE_CONTROLS: readonly Control[] = [Control.FrontendPause, Control.FrontendPauseAlternate, Control.ReplayToggleTimeline]
export const GUARD_CONTROLS: readonly Control[] = [...PAUSE_CONTROLS, Control.FrontendCancel, Control.CellphoneCancel]
export const MOVE_CONTROLS: readonly Control[] = [Control.MoveUpOnly, Control.MoveDownOnly, Control.MoveLeftOnly, Control.MoveRightOnly]
