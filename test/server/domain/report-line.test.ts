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
const PREFIX_OCCURRENCES = 3
const DELETE = 0x7f
const CSI = 0x9b
const RIGHT_TO_LEFT_OVERRIDE = 0x202e
const LEFT_TO_RIGHT_ISOLATE = 0x2066
const NEXT_LINE = 0x85
const LINE_SEPARATOR = 0x2028
const PARAGRAPH_SEPARATOR = 0x2029
const ARABIC_LETTER_MARK = 0x061c
const LEFT_TO_RIGHT_MARK = 0x200e
const RIGHT_TO_LEFT_MARK = 0x200f
const BYTE_ORDER_MARK = 0xfeff
const HEX_RADIX = 16
const ESCAPE_DIGITS = 4
const DANGEROUS_CODES = [
  DELETE, NEXT_LINE, CSI, LINE_SEPARATOR, PARAGRAPH_SEPARATOR, RIGHT_TO_LEFT_OVERRIDE, LEFT_TO_RIGHT_ISOLATE,
  ARABIC_LETTER_MARK, LEFT_TO_RIGHT_MARK, RIGHT_TO_LEFT_MARK, BYTE_ORDER_MARK,
]
const DANGEROUS_CASES = DANGEROUS_CODES.map((code) => ({ char: String.fromCharCode(code), escaped: `\\u${code.toString(HEX_RADIX).padStart(ESCAPE_DIGITS, '0')}` }))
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
    expect(line.split(PREFIX).length - 1).toBe(PREFIX_OCCURRENCES)
    expect(line.startsWith(PREFIX)).toBe(true)
  })

  it.each(DANGEROUS_CASES)('escapes the control or direction character $escaped', ({ char, escaped }) => {
    const line = formatReportLine(PLAYER, { question: null, kind: ReportKind.Config, label: CONFIG_LABEL, data: { [`k${char}`]: `a${char}b` } })
    expect(line).not.toContain(char)
    expect(line).toContain(`a${escaped}b`)
  })
})
