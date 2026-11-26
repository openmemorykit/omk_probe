import { VehicleKind } from '../../shared/vocabulary'
import { wait } from './wait'

const VEHICLE_MODELS: Readonly<Record<VehicleKind, string | null>> = {
  [VehicleKind.Car]: 'sultan',
  [VehicleKind.Bike]: 'bati',
  [VehicleKind.Plane]: 'duster',
  [VehicleKind.Clear]: null,
}
const MODEL_TIMEOUT_MS = 5000
const MODEL_POLL_MS = 50
const DRIVER_SEAT = -1
let spawned: number | null = null
let requestCount = 0

async function loadModel(model: string): Promise<boolean> {
  RequestModel(model)
  const deadline = GetGameTimer() + MODEL_TIMEOUT_MS
  while (!HasModelLoaded(model) && GetGameTimer() < deadline) await wait(MODEL_POLL_MS)
  return HasModelLoaded(model)
}

export function removeVehicle(): void {
  if (spawned !== null && DoesEntityExist(spawned)) DeleteEntity(spawned)
  spawned = null
}

export async function setVehicle(kind: VehicleKind): Promise<string> {
  requestCount += 1
  const request = requestCount
  removeVehicle()
  const model = VEHICLE_MODELS[kind]
  if (model === null) return 'véhicule retiré'
  if (!(await loadModel(model))) return `modèle ${model} non chargé`
  if (request !== requestCount) return 'remplacé par une commande plus récente'
  const ped = PlayerPedId()
  const [x = 0, y = 0, z = 0] = GetEntityCoords(ped, true)
  spawned = CreateVehicle(model, x, y, z, GetEntityHeading(ped), true, false)
  TaskWarpPedIntoVehicle(ped, spawned, DRIVER_SEAT)
  SetModelAsNoLongerNeeded(model)
  return `${model} prêt`
}
