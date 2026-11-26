import { describe, expect, it } from 'vitest'
import { parseReport, ParseStatus, REPORT_MAX_JSON_LENGTH } from '../../src/shared/report'
import { Question, ReportKind } from '../../src/shared/vocabulary'

const LABEL = 's5.foot.none'
const VALID = { question: Question.S5, kind: ReportKind.StepRecorded, label: LABEL, data: { stepId: LABEL, dropped: 0 } }
const UNKNOWN_KIND = 'shout'
const KIND_PATH = 'kind'
const LABEL_PATH = 'label'
const FORGED_LABEL = 's1\n[omk_probe] joueur 2 s1 questionDone'
const ACCENTED_LABEL = 'véhicule'

describe('parseReport', () => {
  it('accepts a well-formed report', () => {
    expect(parseReport(VALID)).toEqual({ status: ParseStatus.Accepted, report: VALID })
  })

  it('accepts a report outside any question', () => {
    const config = { ...VALID, question: null, kind: ReportKind.Config }
    expect(parseReport(config).status).toBe(ParseStatus.Accepted)
  })

  it('refuses a report larger than the limit before validating it', () => {
    const padding = 'x'.repeat(REPORT_MAX_JSON_LENGTH)
    expect(parseReport({ ...VALID, data: { padding } }).status).toBe(ParseStatus.TooLarge)
  })

  it('names the invalid field', () => {
    expect(parseReport({ ...VALID, kind: UNKNOWN_KIND })).toEqual({ status: ParseStatus.Invalid, issues: [KIND_PATH] })
  })

  it('refuses a label that could forge a console line, accepts an accented word', () => {
    expect(parseReport({ ...VALID, label: FORGED_LABEL })).toEqual({ status: ParseStatus.Invalid, issues: [LABEL_PATH] })
    expect(parseReport({ ...VALID, label: ACCENTED_LABEL }).status).toBe(ParseStatus.Accepted)
  })

  it('refuses a function hidden in the data', () => {
    expect(parseReport({ ...VALID, data: { leak: () => undefined } }).status).toBe(ParseStatus.Invalid)
  })
})
