import * as v from 'valibot'

export type JsonValue = string | number | boolean | null | readonly JsonValue[] | JsonObject
export interface JsonObject { readonly [key: string]: JsonValue }

export const JsonSchema: v.GenericSchema<JsonValue> = v.lazy(() =>
  v.union([v.string(), v.number(), v.boolean(), v.null(), v.array(JsonSchema), v.record(v.string(), JsonSchema)]),
)

export function toJsonValue(value: unknown): JsonValue {
  try {
    const text = JSON.stringify(value ?? null)
    return text === undefined ? null : v.parse(JsonSchema, JSON.parse(text))
  } catch {
    return null
  }
}
