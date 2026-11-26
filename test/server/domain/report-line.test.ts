import { describe, expect, it } from 'vitest'
import { formatReportLine } from '../../../src/server/domain/report-line'
import { Question, ReportKind } from '../../../src/shared/vocabulary'

const PLAYER = '3'
const LABEL = 's3.start.group0'
const EXPECTED = '[omk_probe] joueur 3 s3 stepStarted s3.start.group0 {"maxDurationMs":20000}'
const CONFIG_LABEL = 'boot'
const CONFIG_EXPECTED = '[omk_probe] joueur 3 - config boot {}'
const MAX_DURATION_MS = 20000
const PREFIX = '[omk_probe]'
const FORGED = `x\n${PREFIX} joueur 9 s1 stepDone forged {}\r\n${PREFIX} joueur 9`
const LINE_BREAKS = /[\n\r]/
const LINE_START_PREFIX = /^\[omk_probe\]/m
const LINE_SEPARATOR = 0x2028
const PARAGRAPH_SEPARATOR = 0x2029
const NEXT_LINE = 0x85
const SEPARATOR_CODES = [LINE_SEPARATOR, PARAGRAPH_SEPARATOR, NEXT_LINE]
const SEPARATORS = String.fromCharCode(...SEPARATOR_CODES)
const SEPARATOR_PATTERN = new RegExp(`[${SEPARATORS}]`)
const ESCAPED_SEPARATORS = '\\u2028\\u2029\\u0085'
const FORGERY_SOURCES = [{ data: { note: FORGED } }, { data: { [FORGED]: 1 } }]

describe('formatReportLine', () => {
  it('writes one line with the player, the question, the kind, the label and the data', () => {
    const report = { question: Question.S3, kind: ReportKind.StepStarted, label: LABEL, data: { maxDurationMs: MAX_DURATION_MS } }
    expect(formatReportLine(PLAYER, report)).toBe(EXPECTED)
  })

  it('writes a dash outside any question', () => {
    expect(formatReportLine(PLAYER, { question: null, kind: ReportKind.Config, label: CONFIG_LABEL, data: {} })).toBe(CONFIG_EXPECTED)
  })

  it.each(FORGERY_SOURCES)('keeps one line when the client puts line breaks and the prefix in a key or a value', ({ data }) => {
    const line = formatReportLine(PLAYER, { question: null, kind: ReportKind.Config, label: CONFIG_LABEL, data })
    expect(line).not.toMatch(LINE_BREAKS)
    expect(line.match(LINE_START_PREFIX)?.length).toBe(1)
  })

  it('escapes the Unicode line separators', () => {
    const line = formatReportLine(PLAYER, { question: null, kind: ReportKind.Config, label: CONFIG_LABEL, data: { note: SEPARATORS } })
    expect(line).not.toMatch(SEPARATOR_PATTERN)
    expect(line).toContain(ESCAPED_SEPARATORS)
  })
})
