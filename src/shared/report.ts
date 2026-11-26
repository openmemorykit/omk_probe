import * as v from 'valibot'
import { JsonSchema } from './json'
import type { ValueOf } from './value-of'
import { Question, ReportKind } from './vocabulary'

export const REPORT_MAX_JSON_LENGTH = 16384
export const LABEL_MAX_LENGTH = 96
const LABEL_PATTERN = /^[\p{L}\p{N}._-]+$/u

export const ReportSchema = v.object({
  question: v.nullable(v.picklist(Object.values(Question))),
  kind: v.picklist(Object.values(ReportKind)),
  label: v.pipe(v.string(), v.maxLength(LABEL_MAX_LENGTH), v.regex(LABEL_PATTERN)),
  data: v.record(v.string(), JsonSchema),
})
export type Report = v.InferOutput<typeof ReportSchema>

export const ParseStatus = { Accepted: 'accepted', TooLarge: 'tooLarge', Invalid: 'invalid' } as const
export type ParseStatus = ValueOf<typeof ParseStatus>

export type ParseOutcome =
  | { readonly status: typeof ParseStatus.Accepted; readonly report: Report }
  | { readonly status: typeof ParseStatus.TooLarge; readonly length: number }
  | { readonly status: typeof ParseStatus.Invalid; readonly issues: readonly string[] }

export function parseReport(raw: unknown): ParseOutcome {
  const length = serializedLength(raw)
  if (length > REPORT_MAX_JSON_LENGTH) return { status: ParseStatus.TooLarge, length }
  const result = v.safeParse(ReportSchema, raw)
  if (result.success) return { status: ParseStatus.Accepted, report: result.output }
  return { status: ParseStatus.Invalid, issues: result.issues.map((issue) => v.getDotPath(issue) ?? issue.message) }
}

function serializedLength(raw: unknown): number {
  return (JSON.stringify(raw ?? null) ?? '').length
}
