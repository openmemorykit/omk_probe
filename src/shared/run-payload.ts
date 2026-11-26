import * as v from 'valibot'
import { ControlAction, Question, SequenceStop, VehicleKind } from './vocabulary'

export const RUN_MAX_QUESTIONS = 16

export const RunPayloadSchema = v.object({
  questions: v.pipe(v.array(v.picklist(Object.values(Question))), v.minLength(1), v.maxLength(RUN_MAX_QUESTIONS)),
  stop: v.picklist(Object.values(SequenceStop)),
})
export type RunPayload = v.InferOutput<typeof RunPayloadSchema>

export const ControlPayloadSchema = v.object({ action: v.picklist(Object.values(ControlAction)) })
export type ControlPayload = v.InferOutput<typeof ControlPayloadSchema>

export const TracePayloadSchema = v.object({ on: v.boolean() })
export type TracePayload = v.InferOutput<typeof TracePayloadSchema>

export const VehiclePayloadSchema = v.object({ vehicle: v.picklist(Object.values(VehicleKind)) })
export type VehiclePayload = v.InferOutput<typeof VehiclePayloadSchema>
