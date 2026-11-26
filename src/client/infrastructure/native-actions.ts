import type { CameraReading } from '../domain/camera-policy'
import type { Blocking, FocusSetting } from '../domain/step-plan'
import { Control, ControlGroup, GUARD_CONTROLS, PAUSE_CONTROLS } from '../../shared/controls'

const CamViewContext = { OnFoot: 0 } as const

export function applyFocus(setting: FocusSetting): void {
  SetNuiFocus(setting.focus, setting.cursor)
  SetNuiFocusKeepInput(setting.keepInput)
}

export function releaseFocus(): void {
  SetNuiFocus(false, false)
  SetNuiFocusKeepInput(false)
}

export function applyBlocking(blocking: Blocking): void {
  if (blocking.allControls) DisableAllControlActions(ControlGroup.Player)
  blocking.pauseGroups.forEach((group) => PAUSE_CONTROLS.forEach((control) => DisableControlAction(group, control, true)))
  if (blocking.pauseMenuOff) SetPauseMenuActive(false)
  blocking.enabled.forEach((control) => EnableControlAction(ControlGroup.Player, control, true))
}

export function blockGuardControls(): void {
  ;[ControlGroup.Player, ControlGroup.Frontend].forEach((group) => GUARD_CONTROLS.forEach((control) => DisableControlAction(group, control, true)))
}

export function blockCamera(): void {
  DisableControlAction(ControlGroup.Player, Control.NextCamera, true)
}

export function restoreCamera(reading: CameraReading): void {
  if (reading.context === CamViewContext.OnFoot) SetFollowPedCamViewMode(reading.view)
  else SetCamViewModeForContext(reading.context, reading.view)
}
