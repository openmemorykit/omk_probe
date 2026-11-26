import * as v from 'valibot'
import { ControlAction, Question, VehicleKind } from './vocabulary'

export const RunPayloadSchema = v.object({ questions: v.array(v.picklist(Object.values(Question))) })
export type RunPayload = v.InferOutput<typeof RunPayloadSchema>

export const ControlPayloadSchema = v.object({ action: v.picklist(Object.values(ControlAction)) })
export type ControlPayload = v.InferOutput<typeof ControlPayloadSchema>

export const TracePayloadSchema = v.object({ on: v.boolean() })
export type TracePayload = v.InferOutput<typeof TracePayloadSchema>

export const VehiclePayloadSchema = v.object({ vehicle: v.picklist(Object.values(VehicleKind)) })
export type VehiclePayload = v.InferOutput<typeof VehiclePayloadSchema>
