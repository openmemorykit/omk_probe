import { describe, expect, it } from 'vitest'
import { formatReportLine } from '../../../src/server/domain/report-line'
import { Question, ReportKind } from '../../../src/shared/vocabulary'

const PLAYER = '3'
const LABEL = 's3.start.group0'
const EXPECTED = '[omk_probe] joueur 3 s3 stepStarted s3.start.group0 {"maxDurationMs":20000}'
const CONFIG_LABEL = 'boot'
const CONFIG_EXPECTED = '[omk_probe] joueur 3 - config boot {}'
const MAX_DURATION_MS = 20000

describe('formatReportLine', () => {
  it('writes one line with the player, the question, the kind, the label and the data', () => {
    const report = { question: Question.S3, kind: ReportKind.StepStarted, label: LABEL, data: { maxDurationMs: MAX_DURATION_MS } }
    expect(formatReportLine(PLAYER, report)).toBe(EXPECTED)
  })

  it('writes a dash outside any question', () => {
    expect(formatReportLine(PLAYER, { question: null, kind: ReportKind.Config, label: CONFIG_LABEL, data: {} })).toBe(CONFIG_EXPECTED)
  })
})
