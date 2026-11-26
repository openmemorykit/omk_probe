import * as v from 'valibot'
import { JsonSchema } from './json'
import type { ValueOf } from './value-of'
import { Question, ReportKind } from './vocabulary'

export const REPORT_MAX_JSON_LENGTH = 16384
export const REPORT_MAX_DEPTH = 32
export const REPORT_MAX_NODES = REPORT_MAX_JSON_LENGTH
export const LABEL_MAX_LENGTH = 96
const OVER_BUDGET_LENGTH = REPORT_MAX_JSON_LENGTH + 1
const UNREADABLE = 'illisible'
const OMITTED = '<omis>'
const LABEL_PATTERN = /^[\p{L}\p{N}._-]+$/u

export const ReportSchema = v.object({
  question: v.nullable(v.picklist(Object.values(Question))),
  kind: v.picklist(Object.values(ReportKind)),
  label: v.pipe(v.string(), v.maxLength(LABEL_MAX_LENGTH), v.regex(LABEL_PATTERN)),
  data: v.record(v.string(), JsonSchema),
})
export type Report = v.InferOutput<typeof ReportSchema>

export const ParseStatus = { Accepted: 'accepted', TooLarge: 'tooLarge', TooDeep: 'tooDeep', Invalid: 'invalid' } as const
export type ParseStatus = ValueOf<typeof ParseStatus>

export type ParseOutcome =
  | { readonly status: typeof ParseStatus.Accepted; readonly report: Report }
  | { readonly status: typeof ParseStatus.TooLarge; readonly length: number }
  | { readonly status: typeof ParseStatus.TooDeep; readonly maxDepth: number }
  | { readonly status: typeof ParseStatus.Invalid; readonly issues: readonly string[] }

export function parseReport(raw: unknown): ParseOutcome {
  try {
    return readReport(raw)
  } catch {
    return { status: ParseStatus.Invalid, issues: [UNREADABLE] }
  }
}

function readReport(raw: unknown): ParseOutcome {
  const shape = inspectShape(raw)
  if (shape === Shape.TooDeep) return { status: ParseStatus.TooDeep, maxDepth: REPORT_MAX_DEPTH }
  if (shape === Shape.TooWide) return { status: ParseStatus.TooLarge, length: OVER_BUDGET_LENGTH }
  const length = serializedLength(raw)
  if (length > REPORT_MAX_JSON_LENGTH) return { status: ParseStatus.TooLarge, length }
  const result = v.safeParse(ReportSchema, raw)
  if (result.success) return { status: ParseStatus.Accepted, report: result.output }
  return { status: ParseStatus.Invalid, issues: result.issues.map((issue) => v.getDotPath(issue) ?? issue.message) }
}

const Shape = { Fine: 'fine', TooDeep: 'tooDeep', TooWide: 'tooWide' } as const
type Shape = ValueOf<typeof Shape>

interface Pending { readonly value: unknown; readonly depth: number }

function childrenOf(value: object, limit: number): unknown[] {
  if (Array.isArray(value)) return Array.from({ length: Math.min(value.length, limit) }, (_, index) => (value as unknown[])[index])
  const children: unknown[] = []
  for (const key in value) {
    if (children.length >= limit) break
    children.push((value as Record<string, unknown>)[key])
  }
  return children
}

function inspectShape(raw: unknown): Shape {
  const pending: Pending[] = [{ value: raw, depth: 1 }]
  let visited = 0
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    visited += 1
    if (visited > REPORT_MAX_NODES) return Shape.TooWide
    if (typeof next.value !== 'object' || next.value === null) continue
    if (next.depth > REPORT_MAX_DEPTH) return Shape.TooDeep
    const room = REPORT_MAX_NODES - visited - pending.length + 1
    childrenOf(next.value, Math.max(room, 1)).forEach((child) => pending.push({ value: child, depth: next.depth + 1 }))
  }
  return Shape.Fine
}

function keepOmitted(_key: string, value: unknown): unknown {
  return typeof value === 'function' || value === undefined ? OMITTED : value
}

function serializedLength(raw: unknown): number {
  return (JSON.stringify(raw ?? null, keepOmitted) ?? '').length
}
