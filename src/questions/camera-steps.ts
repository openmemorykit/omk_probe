import { BASE_VALUES, CameraPolicy, step, StepEndKind, watchControls, type StepPlan, type Watch } from '../client/domain/step-plan'
import { edgeName } from '../client/domain/step-record'
import { Control, ControlGroup } from '../shared/controls'
import { ControlRead, Situation, WatchedValue } from '../shared/vocabulary'
import { witnessStep } from './witness-step'

const CAMERA_MS = 40000
const SETTLE_MS = 1500
const SHORT_AND_LONG_PRESSES = 6
const LONG_PRESSES = 2
const VIEW_TRIGGER = edgeName(ControlRead.Disabled, ControlGroup.Player, Control.NextCamera)
const CAMERA_WATCH: Watch = {
  controls: watchControls(ControlRead.Disabled, ControlGroup.Player, [Control.NextCamera]),
  axes: [],
  values: [...BASE_VALUES, WatchedValue.PedView, WatchedValue.VehicleView, WatchedValue.CamContext, WatchedValue.ContextView],
}
const SHORT_AND_LONG = 'Appuie 4 fois brièvement sur View, puis 2 fois longuement (une seconde chacune).'
const LONG_ONLY = 'Appuie 2 fois longuement sur View (une seconde chacune), en regardant l\'écran.'
const FLASH = 'Témoin : pendant les appuis longs, as-tu vu un éclair (la vue qui saute un instant) ?'
const HOOD_SET = 'Témoin : la caméra du véhicule était-elle sur la vue capot pendant les appuis ?'
const HOOD = 'Règle la caméra du véhicule sur la vue capot, puis appuie 4 fois brièvement sur View et 2 fois longuement.'

function cameraStep(id: string, requires: Situation, camera: CameraPolicy, instruction: string, presses: number): StepPlan {
  return step(id, instruction, {
    requires,
    camera,
    end: { kind: StepEndKind.Presses, triggers: [VIEW_TRIGGER], count: presses, settleMs: SETTLE_MS },
    watch: CAMERA_WATCH,
    maxDurationMs: CAMERA_MS,
  })
}

export const S5_STEPS: readonly StepPlan[] = [
  cameraStep('s5.foot.none', Situation.OnFoot, CameraPolicy.None, SHORT_AND_LONG, SHORT_AND_LONG_PRESSES),
  cameraStep('s5.foot.block', Situation.OnFoot, CameraPolicy.BlockWhileHeld, SHORT_AND_LONG, SHORT_AND_LONG_PRESSES),
  cameraStep('s5.foot.restore', Situation.OnFoot, CameraPolicy.BlockAndRestore, LONG_ONLY, LONG_PRESSES),
  witnessStep('s5.foot.flash', FLASH),
  cameraStep('s5.car.none', Situation.Car, CameraPolicy.None, SHORT_AND_LONG, SHORT_AND_LONG_PRESSES),
  cameraStep('s5.car.block', Situation.Car, CameraPolicy.BlockWhileHeld, SHORT_AND_LONG, SHORT_AND_LONG_PRESSES),
  cameraStep('s5.car.restore', Situation.Car, CameraPolicy.BlockAndRestore, LONG_ONLY, LONG_PRESSES),
  witnessStep('s5.car.flash', FLASH),
  cameraStep('s5.bike.none', Situation.Bike, CameraPolicy.None, SHORT_AND_LONG, SHORT_AND_LONG_PRESSES),
  cameraStep('s5.plane.none', Situation.Plane, CameraPolicy.None, SHORT_AND_LONG, SHORT_AND_LONG_PRESSES),
  cameraStep('s5.hood.none', Situation.Car, CameraPolicy.None, HOOD, SHORT_AND_LONG_PRESSES),
  witnessStep('s5.hood.set', HOOD_SET),
]
