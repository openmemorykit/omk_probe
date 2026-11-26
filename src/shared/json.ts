import * as v from 'valibot'

export type JsonValue = string | number | boolean | null | readonly JsonValue[] | JsonObject
export interface JsonObject { readonly [key: string]: JsonValue }

const JsonScalarSchema = v.union([v.string(), v.pipe(v.number(), v.finite()), v.boolean(), v.null()])
const JsonArraySchema: v.GenericSchema<readonly JsonValue[]> = v.array(v.lazy(() => JsonSchema))
const JsonObjectSchema: v.GenericSchema<JsonObject> = v.record(v.string(), v.lazy(() => JsonSchema))

function schemaFor(input: unknown): v.GenericSchema<JsonValue> {
  if (Array.isArray(input)) return JsonArraySchema
  if (typeof input === 'object' && input !== null) return JsonObjectSchema
  return JsonScalarSchema
}

export const JsonSchema: v.GenericSchema<JsonValue> = v.lazy(schemaFor)

export function toJsonValue(value: unknown): JsonValue {
  try {
    const text = JSON.stringify(value ?? null)
    return text === undefined ? null : v.parse(JsonSchema, JSON.parse(text))
  } catch {
    return null
  }
}
