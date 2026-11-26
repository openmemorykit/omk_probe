import type { EdgeReading, ValueReading } from '../application/runner-ports'
import type { CameraReading } from '../domain/camera-policy'
import type { ControlWatch } from '../domain/step-plan'
import { edgeName, type SampleValue } from '../domain/step-record'
import { ControlGroup } from '../../shared/controls'
import { ControlRead, EdgeDirection, Situation, WatchedValue } from '../../shared/vocabulary'

const AXIS_DIVISIONS = 10
const VehicleClass = { Motorcycle: 8, Helicopter: 15, Plane: 16 } as const

const VALUE_READERS: Readonly<Record<WatchedValue, () => SampleValue>> = {
  [WatchedValue.PauseMenu]: () => IsPauseMenuActive(),
  [WatchedValue.NuiFocused]: () => IsNuiFocused(),
  [WatchedValue.KeepInput]: () => IsNuiFocusKeepingInput(),
  [WatchedValue.UsingKeyboard]: () => IsUsingKeyboard(ControlGroup.Frontend),
  [WatchedValue.PedView]: () => GetFollowPedCamViewMode(),
  [WatchedValue.VehicleView]: () => GetFollowVehicleCamViewMode(),
  [WatchedValue.CamContext]: () => GetCamActiveViewModeContext(),
  [WatchedValue.ContextView]: () => GetCamViewModeForContext(GetCamActiveViewModeContext()),
  [WatchedValue.Talking]: () => NetworkIsPlayerTalking(PlayerId()),
}

function readEdge(watch: ControlWatch): [boolean, boolean] {
  if (watch.read === ControlRead.Disabled) {
    return [IsDisabledControlJustPressed(watch.group, watch.control), IsDisabledControlJustReleased(watch.group, watch.control)]
  }
  return [IsControlJustPressed(watch.group, watch.control), IsControlJustReleased(watch.group, watch.control)]
}

export function readEdges(controls: readonly ControlWatch[]): EdgeReading[] {
  return controls.flatMap((watch) => {
    const name = edgeName(watch.read, watch.group, watch.control)
    const [pressed, released] = readEdge(watch)
    return [
      ...(pressed ? [{ name, direction: EdgeDirection.Pressed }] : []),
      ...(released ? [{ name, direction: EdgeDirection.Released }] : []),
    ]
  })
}

export function readAxes(axes: readonly ControlWatch[]): ValueReading[] {
  return axes.map((watch) => ({
    name: `axis:${watch.group}:${watch.control}`,
    value: Math.round(GetDisabledControlNormal(watch.group, watch.control) * AXIS_DIVISIONS) / AXIS_DIVISIONS,
  }))
}

export function readValues(values: readonly WatchedValue[]): ValueReading[] {
  return values.map((name) => ({ name, value: VALUE_READERS[name]() }))
}

export function isHeld(watch: ControlWatch): boolean {
  return IsDisabledControlPressed(watch.group, watch.control)
}

export function readSituation(): Situation {
  const ped = PlayerPedId()
  if (!IsPedInAnyVehicle(ped, false)) return Situation.OnFoot
  const vehicleClass = GetVehicleClass(GetVehiclePedIsIn(ped, false))
  if (vehicleClass === VehicleClass.Motorcycle) return Situation.Bike
  if (vehicleClass === VehicleClass.Plane || vehicleClass === VehicleClass.Helicopter) return Situation.Plane
  return Situation.Car
}

export function readCamera(): CameraReading {
  const context = GetCamActiveViewModeContext()
  return { context, view: GetCamViewModeForContext(context) }
}
